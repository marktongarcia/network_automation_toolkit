"""
The HTTP Payload Tester checks the payload and builds the curl command in the browser (static/app.js).
These tests run that JavaScript with Node and check that:

- the browser's JSON verdict agrees with the server's (Python json, NaN/Infinity rejected), and every
  broken payload gets a located, explained error;
- Format and Minify keep the same data;
- the curl command, run by bash, sends the same method, body and Content-Type that Send does.
"""
import json
import re
import shutil
import subprocess
import threading
from pathlib import Path

import pytest
from werkzeug.serving import make_server

import http_tools
from app import app

APP_JS = Path(__file__).resolve().parent.parent / "static" / "app.js"

PAYLOADS = [
    '{}', '[]', '42', '"text"', 'null', '{"a": [1, 2.5e-3, -0, true, false, null]}',
    '{"big": 12345678901234567890123}', '{"s": "it\'s $HOME `x` !x \\\\ \\u00e9 \\n"}',
    '{\n  "event": "interface_down",\n  "device": {"hostname": "R1-EDGE"}\n}',
    '{"a": {"b": {"c": [[], {}, [{}]]}}}', '  {"padded": true}  \n',
    # broken
    '{"a": 1,}', '[1, 2,]', "{'a': 1}", '{a: 1}', '{"a": True}', '{"a": None}', '{"a" 1}',
    '{"a": 1 "b": 2}', '[1 2]', '{"a": [1, 2}', '{"a": 1', '[{"a": 1}', '{"a": "x\n"}',
    '{"a": "unterminated}', '{"a": 01}', '{"a": 1.}', '{"a": .5}', '{"a": +1}', '{"a": "C:\\path"}',
    '// note\n{}', '{"a": 1} {"b": 2}', '{\u201ca\u201d: 1}', '{"a":\u00a01}', '{"a": NaN}',
    '{"a": Infinity}', '{"a": -}', '{"a": 1e}', '{"a": tru}', '{"a": "\\u12"}', '{"a": R1-EDGE}',
    '{"a"}', '{"a":}', ',', '}', '"abc', '{"a": 1}}', '[1,,2]', '{,}', '{"a": [}', '\ufeff{}', '{"a":"\t"}',
]

RUNNER = r"""
const fs = require('fs');
const src = fs.readFileSync(process.argv[1], 'utf8');
const start = src.indexOf('// --- HTTP Payload Tester');
const end = src.indexOf('function curlCommandHtml');
eval(src.slice(start, end).replace(/^const /gm, 'var '));
const input = JSON.parse(fs.readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify({
  checks: input.payloads.map((t) => {
    const r = checkJsonPayload(t);
    const out = { state: r.state, located: r.state === 'invalid' ? locateJsonError(t) !== null : null };
    if (r.state === 'invalid') Object.assign(out, { line: r.line, col: r.col, message: r.message });
    if (r.state === 'valid') Object.assign(out, { pretty: reformatJson(t, '  '), mini: reformatJson(t, '') });
    return out;
  }),
  plans: input.forms.map((f) => buildHttpRequestPlan(f)).map((p) => ({ command: p.command, blockers: p.blockers })),
}));
"""


def python_verdict(text):
    if not text.strip():
        return "empty"
    try:
        http_tools.check_payload(text)
    except http_tools.RequestError:
        return "invalid"
    return "valid"


def run_js(payloads, forms=()):
    node = shutil.which("node")
    if not node:
        pytest.skip("node not installed")
    proc = subprocess.run([node, "-e", RUNNER, str(APP_JS)],
                          input=json.dumps({"payloads": payloads, "forms": list(forms)}),
                          capture_output=True, text=True, timeout=60)
    assert proc.returncode == 0, proc.stderr
    return json.loads(proc.stdout)


@pytest.fixture(scope="module")
def checks():
    return dict(zip(PAYLOADS, run_js(PAYLOADS)["checks"]))


@pytest.mark.parametrize("payload", PAYLOADS)
def test_browser_and_server_agree(checks, payload):
    result = checks[payload]
    assert result["state"] == python_verdict(payload)
    if result["state"] == "invalid":
        assert result["located"], "JSON.parse rejects it, but locateJsonError found nothing to point at"
        assert result["line"] >= 1 and result["col"] >= 1 and result["message"]


def test_error_points_at_the_cause():
    # The stray comma itself, not the bracket after it (where Python's message points).
    for payload, line, col in [('{"a": 1,}', 1, 8), ('{\n  "a": 1\n  "b": 2\n}', 3, 3), ('[1,\n 2,\n]', 2, 3)]:
        result = run_js([payload])["checks"][0]
        assert (result["line"], result["col"]) == (line, col), (payload, result)


@pytest.mark.parametrize("payload", [p for p in PAYLOADS if python_verdict(p) == "valid"])
def test_format_and_minify_keep_the_data(checks, payload):
    result = checks[payload]
    original = json.loads(payload)
    assert json.loads(result["pretty"]) == original
    assert json.loads(result["mini"]) == original
    # Minify removes whitespace between tokens only; strings and numbers stay as typed.
    outside_strings = re.sub(r'"(?:\\.|[^"\\])*"', '""', result["mini"])
    assert not re.search(r"\s", outside_strings)
    if "12345678901234567890123" in payload:
        assert "12345678901234567890123" in result["pretty"]


# --- The curl command does what Send does --------------------------------------------------------

@pytest.fixture(scope="module")
def echo_url():
    server = make_server("127.0.0.1", 0, app, threaded=True)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{server.server_port}/api/http-echo"
    server.shutdown()


CURL_FORMS = [
    ("POST", "X-Source: toolkit\n# Authorization: Bearer x", '{\n  "msg": "it\'s down",\n  "cost": "$5 `id` !!",\n  "path": "C:\\\\x"\n}'),
    ("PUT", "", '{"caf\u00e9": "\u2713"}'),
    ("GET", "X-Q: 1", '{"q": 1}'),
    ("POST", "", ""),
    ("DELETE", "Content-Type: application/vnd.api+json", "[1, 2]"),
]


@pytest.mark.parametrize("method, headers, payload", CURL_FORMS)
def test_curl_command_matches_send(echo_url, method, headers, payload):
    if not shutil.which("curl") or not shutil.which("bash"):
        pytest.skip("curl or bash not installed")
    form = {"method": method, "url": echo_url, "headers": headers, "payload": payload, "insecure": False}
    plan = run_js([], [form])["plans"][0]
    assert plan["blockers"] == []

    proc = subprocess.run(["bash", "-c", plan["command"] + " -sS"], capture_output=True, timeout=30)
    assert proc.returncode == 0, proc.stderr
    via_curl = json.loads(proc.stdout)
    via_send = json.loads(http_tools.send(method, echo_url, headers, payload)["body"])

    assert via_curl["method"] == via_send["method"] == method
    assert via_curl["body"] == via_send["body"] == payload
    assert via_curl["headers"].get("Content-Type") == via_send["headers"].get("Content-Type")
    for line in headers.splitlines():
        if line and not line.startswith("#"):
            name, value = line.split(":", 1)
            assert via_curl["headers"][name] == via_send["headers"][name] == value.strip()
