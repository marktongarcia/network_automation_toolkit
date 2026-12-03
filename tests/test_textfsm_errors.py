"""TextFSM Parser: error lines, hints, zero-records reasons and response size (handoff task 7)."""
import json

import pytest

from app import app


@pytest.fixture()
def client():
    app.config["TESTING"] = True
    return app.test_client()


def parse(client, template, text="x\nfoo\n"):
    res = client.post("/api/textfsm", json={"template": template, "text": text})
    return res.status_code, res.get_json()


def test_error_action_gives_rule_and_input_line(client):
    status, data = parse(client, 'Value A (\\S+)\n\nStart\n  ^x -> Next\n  ^foo -> Error "bad line"\n')
    assert status == 400
    assert data["error_line"] == 5 and data["input_index"] == 1
    assert data["error"].startswith("The template stopped at input line 2 with -> Error (template line 5)")
    assert '"bad line"' in data["error"]


def test_error_action_without_message(client):
    data = parse(client, "Value A (\\S+)\n\nStart\n  ^foo -> Error\n")[1]
    assert data["error_line"] == 4 and data["input_index"] == 1


def test_missing_state_points_at_the_rule(client):
    status, data = parse(client, "Value A (\\S+)\n\nStart\n  ^${A} -> Record Detail\n")
    assert status == 400
    assert "State 'Detail' not found" in data["error"]
    assert data["error_line"] == 4
    assert "Add a state named Detail" in data["error"]


def test_value_without_parentheses_hint(client):
    data = parse(client, "Value IP \\S+\n\nStart\n  ^${IP}\n")[1]
    assert data["error_line"] == 1
    assert "Value lines look like: Value [Options] NAME (regex) — the regex must be inside ( )." in data["error"]


def test_no_records_with_eof_state(client):
    data = parse(client, "Value A (\\S+)\n\nStart\n  ^${A}\n\nEOF\n")[1]
    assert data["ok"] is True and data["rows"] == []
    reasons = " ".join(data["check"]["no_records"])
    assert "EOF state" in reasons and "no rule has Record" in reasons


def test_no_records_when_nothing_matches(client):
    data = parse(client, "Value A (\\d+)\n\nStart\n  ^num ${A} -> Record\n")[1]
    assert "No rule matched any input line" in data["check"]["no_records"][0]


def test_no_records_because_required_was_empty(client):
    template = "Value Required A (\\d+)\nValue B (\\w+)\n\nStart\n  ^${B} -> Record\n"
    data = parse(client, template, "x\nfoo\n")[1]
    assert any("Required A was empty" in r for r in data["check"]["no_records"])


def test_records_present_means_no_hint(client):
    data = parse(client, "Value A (\\S+)\n\nStart\n  ^${A} -> Record\n")[1]
    assert len(data["rows"]) == 2 and "no_records" not in data["check"]
    assert "records" not in data  # the page builds records from headers + rows


def test_big_input_response_size(client):
    template = "Value NAME (\\S+)\nValue IP (\\S+)\n\nStart\n  ^interface ${NAME}\n  ^ ip address ${IP} -> Record\n"
    text = "".join(f"interface Gi0/{i}\n ip address 10.0.{i // 256 % 256}.{i % 256}\n" for i in range(25_000))
    res = client.post("/api/textfsm", json={"template": template, "text": text})
    data = res.get_json()
    assert len(data["rows"]) == 25_000
    assert data["trace_truncated"] is True and max(t["line"] for t in data["trace"]) == 19_999
    assert len(res.data) < 4_000_000, len(res.data)
    small = parse(client, template, "interface a\n ip address b\n")[1]
    assert small["trace_truncated"] is False
    assert json.dumps(small)  # still a normal response
