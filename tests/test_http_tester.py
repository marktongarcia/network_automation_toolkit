"""HTTP Payload Tester: /api/http-request, the /api/http-echo receiver and http_tools helpers.

Requests go to servers started on 127.0.0.1 inside the test run, so no internet is needed.
"""
import json
import socket
import threading

import pytest
from werkzeug.serving import make_server

import http_tools
from app import app


@pytest.fixture()
def client():
    app.config["TESTING"] = True
    return app.test_client()


def serve(wsgi_app):
    server = make_server("127.0.0.1", 0, wsgi_app, threaded=True)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


@pytest.fixture(scope="module")
def toolkit_url():
    """The toolkit itself on a real port, so /api/http-request can call /api/http-echo."""
    server = serve(app)
    yield f"http://127.0.0.1:{server.server_port}"
    server.shutdown()


@pytest.fixture(scope="module")
def redirect_url():
    def redirect_app(environ, start_response):
        start_response("302 Found", [("Location", "/moved/here"), ("Content-Length", "0")])
        return [b""]

    server = serve(redirect_app)
    yield f"http://127.0.0.1:{server.server_port}/old"
    server.shutdown()


def send(client, **payload):
    res = client.post("/api/http-request", json=payload)
    return res.status_code, res.get_json()


# --- Sending -------------------------------------------------------------------------------------

def test_post_json_payload_round_trip(client, toolkit_url):
    code, data = send(client, method="POST", url=f"{toolkit_url}/api/http-echo",
                      headers="X-Api-Key: abc123\n# X-Skipped: yes\n\nX-Time: 10:00",
                      payload='{"event": "interface_down", "device": "R1-EDGE"}')
    assert code == 200 and data["ok"] is True
    assert data["status"] == 200 and data["is_json"] is True
    echo = json.loads(data["body"])
    assert echo["method"] == "POST"
    assert echo["json"] == {"event": "interface_down", "device": "R1-EDGE"}
    assert echo["body"] == '{"event": "interface_down", "device": "R1-EDGE"}'  # bytes as typed
    assert echo["headers"]["X-Api-Key"] == "abc123"
    assert echo["headers"]["X-Time"] == "10:00"  # only the first colon splits name and value
    assert "X-Skipped" not in echo["headers"]
    assert echo["headers"]["Content-Type"] == "application/json"  # added for a JSON body
    assert data["request"]["body_bytes"] == len(echo["body"])


def test_own_content_type_is_kept(client, toolkit_url):
    _, data = send(client, method="PUT", url=f"{toolkit_url}/api/http-echo",
                   headers="Content-Type: application/vnd.api+json", payload="[1, 2]")
    echo = json.loads(data["body"])
    assert echo["method"] == "PUT"
    assert echo["headers"]["Content-Type"] == "application/vnd.api+json"


def test_no_payload_sends_no_body(client, toolkit_url):
    _, data = send(client, method="POST", url=f"{toolkit_url}/api/http-echo?x=1", payload="  \n")
    echo = json.loads(data["body"])
    assert echo["body"] == "" and echo["json"] is None
    assert "Content-Type" not in echo["headers"]
    assert echo["query"] == {"x": ["1"]}


def test_error_status_is_a_response_not_a_failure(client, toolkit_url):
    code, data = send(client, method="POST", url=f"{toolkit_url}/api/http-echo?status=503", payload="{}")
    assert code == 200 and data["ok"] is True
    assert data["status"] == 503


def test_head_has_no_body(client, toolkit_url):
    _, data = send(client, method="HEAD", url=f"{toolkit_url}/api/http-echo")
    assert data["ok"] is True and data["status"] == 200 and data["body"] == ""


def test_redirect_is_not_followed(client, redirect_url):
    _, data = send(client, method="POST", url=redirect_url, payload="{}")
    assert data["ok"] is True and data["status"] == 302
    assert data["location"] == redirect_url.replace("/old", "/moved/here")


def test_connection_failure_is_reported(client):
    with socket.socket() as sock:  # a port that was free a moment ago: nothing listens there
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    code, data = send(client, method="POST", url=f"http://127.0.0.1:{port}/hook", timeout=2)
    assert code == 502 and data["ok"] is False
    assert f"127.0.0.1:{port}" in data["error"]


# --- Input checks --------------------------------------------------------------------------------

@pytest.mark.parametrize("payload, expected", [
    ('{"a": 1,}', "line 1, column 9"),
    ("{'a': 1}", "double quotes"),
    ('{"a": NaN}', "NaN"),
    ('{"a": 1}\n{"b": 2}', "line 2"),
])
def test_invalid_json_payload_is_refused(client, payload, expected):
    code, data = send(client, method="POST", url="http://127.0.0.1:9/hook", payload=payload)
    assert code == 400 and data["ok"] is False
    assert data["error"].startswith("Payload is not valid JSON") and expected in data["error"]


@pytest.mark.parametrize("url, expected", [
    ("", "URL is required"),
    ("ftp://example.com/x", "http:// or https://"),
    ("example.com/hook", "http:// or https://"),
    ("http:///hook", "no host"),
    ("http://example.com:99999/", "port"),
    ("http://example.com/a b", "space"),
])
def test_bad_url_is_refused(client, url, expected):
    code, data = send(client, method="POST", url=url)
    assert code == 400 and expected in data["error"]


def test_bad_method_and_header_are_refused(client):
    assert send(client, method="FETCH", url="http://127.0.0.1:9/")[1]["error"].startswith("Method must be")
    _, data = send(client, method="GET", url="http://127.0.0.1:9/", headers="Bad Name: x")
    assert "not a valid header name" in data["error"]
    _, data = send(client, method="GET", url="http://127.0.0.1:9/", headers="no colon here")
    assert "expected 'Name: value'" in data["error"]


def test_parse_headers_skips_blank_and_comment_lines():
    assert http_tools.parse_headers("\n# Authorization: x\nA: 1\n  B:2  \n") == [("A", "1"), ("B", "2")]
    with pytest.raises(http_tools.RequestError, match="Latin-1"):
        http_tools.parse_headers("X-Note: ✓")


def test_url_non_ascii_path_is_percent_encoded():
    assert http_tools.check_url("http://example.com/café?q=ü") == "http://example.com/caf%C3%A9?q=%C3%BC"


def test_timeout_is_clamped():
    assert http_tools.check_timeout("abc") == http_tools.DEFAULT_TIMEOUT
    assert http_tools.check_timeout(-1) == http_tools.DEFAULT_TIMEOUT
    assert http_tools.check_timeout(10_000) == http_tools.MAX_TIMEOUT
    assert http_tools.check_timeout("2.5") == 2.5


# --- Echo receiver -------------------------------------------------------------------------------

def test_echo_returns_what_it_received(client):
    res = client.post("/api/http-echo?status=418", data='{"a": [1]}', content_type="application/json")
    assert res.status_code == 418
    echo = res.get_json()
    assert echo["echo"] is True and echo["method"] == "POST"
    assert echo["json"] == {"a": [1]} and echo["body_bytes"] == 10


def test_echo_ignores_unusable_status(client):
    assert client.get("/api/http-echo?status=204").status_code == 200
    assert client.get("/api/http-echo?status=abc").status_code == 200
    assert client.delete("/api/http-echo").get_json()["method"] == "DELETE"
