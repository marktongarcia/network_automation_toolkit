"""J2 Renderer: errors, limits, render modes and options, variables errors (handoff tasks 1-3, 5)."""
import time

import pytest

from app import app


@pytest.fixture()
def client():
    app.config["TESTING"] = True
    return app.test_client()


def render(client, template, variables="{}", **extra):
    res = client.post("/api/jinja2", json={"template": template, "variables": variables, **extra})
    return res.status_code, res.get_json()


# --- Task 1: compile errors are 400, not 500 ---------------------------------------------

@pytest.mark.parametrize("extra", [{}, {"netbox_mode": True}, {"render_mode": "netbox"}, {"render_mode": "ansible"}])
@pytest.mark.parametrize("template, name", [
    ("{{ x | to_nice_yaml_x }}", "to_nice_yaml_x"),
    ("{% if x is ip %}y{% endif %}", "ip"),
])
def test_unknown_filter_or_test_is_an_error(client, extra, template, name):
    status, data = render(client, template, '{"x": 1}', **extra)
    assert status == 400 and data["ok"] is False
    assert name in data["error"] and data["error"].startswith("Line 1:")
    assert "<introspection>" not in data["error"]
    assert data["error_line"] == 1


def test_syntax_error_line(client):
    status, data = render(client, "a\nb\n{% for x in %}")
    assert status == 400 and data["error_line"] == 3


def test_unknown_filter_hint_per_mode(client):
    assert "env.filters['to_nice_yaml']" in render(client, "{{ 1 | to_nice_yaml }}")[1]["error"]
    assert "Render as: Ansible" in render(client, "{{ 1 | to_nice_yaml }}")[1]["error"]
    assert "Ansible filters are not available" in render(client, "{{ 1 | to_nice_yaml }}", render_mode="netbox")[1]["error"]
    assert render(client, "{{ 1 | to_nice_yaml }}", render_mode="ansible")[1]["ok"] is True


# --- Task 2: sandbox, limits, speed ------------------------------------------------------

@pytest.mark.parametrize("mode", ["python", "ansible", "netbox"])
def test_sandbox_in_every_mode(client, mode):
    data = render(client, "{% for i in range(100001) %}{% endfor %}", render_mode=mode)[1]
    assert data["ok"] is False and "Range too big" in data["error"]
    data = render(client, "{{ ''.__class__.__mro__ }}", render_mode=mode)[1]
    assert data["ok"] is False and "unsafe" in data["error"]


def test_output_cap(client):
    status, data = render(client, "{% for i in range(100000) %}{{ 'x' * 60 }}{% endfor %}")
    assert status == 400
    assert data["error"] == "Output is larger than 5 MB, so rendering was stopped. Check loops and range() calls."


def test_huge_repeat_is_refused(client):
    data = render(client, "{{ 'x' * 100000000 }}")[1]
    assert data["ok"] is False and "Repeat too big" in data["error"]


def test_big_loop_is_fast(client):
    start = time.monotonic()
    data = render(client, "{% for i in range(100000) %}{{ 'x' * 9 }}\n{% endfor %}")[1]
    assert data["ok"] is True and len(data["result"]) == 1_000_000
    assert time.monotonic() - start < 5


def test_no_segments_over_1mb(client):
    data = render(client, "{% for i in range(100000) %}{{ 'x' * 11 }}{% endfor %}")[1]
    assert data["ok"] is True and data["segments"] is None


def test_render_error_still_runs_the_check(client):
    data = render(client, "{{ a }}\n{{ b }}")[1]
    assert data["ok"] is False and data["error_line"] == 1
    assert len(data["inspect"]["missing"]) == 2


# --- Task 3: render modes and Python options --------------------------------------------

LSTRIP_TEMPLATE = "interface X\n  {% if y %}\n  shutdown\n  {% endif %}\n!"


def test_lstrip_blocks_option(client):
    off = render(client, LSTRIP_TEMPLATE, '{"y": true}', lstrip_blocks=False)[1]
    assert off["result"] == "interface X\n    shutdown\n  !"
    on = render(client, LSTRIP_TEMPLATE, '{"y": true}', lstrip_blocks=True)[1]
    assert on["result"] == "interface X\n  shutdown\n!"


def test_trim_and_trailing_newline_options(client):
    assert render(client, "{% if 1 %}\na{% endif %}", trim_blocks="false")[1]["result"] == "\na"
    assert render(client, "a\n", keep_trailing_newline="true")[1]["result"] == "a\n"
    assert render(client, "a\n")[1]["result"] == "a"


def test_undefined_option(client):
    assert render(client, "[{{ missing }}]", undefined="default")[1]["result"] == "[]"
    assert render(client, "[{{ missing }}]", undefined="strict")[1]["ok"] is False
    assert render(client, "[{{ a.b.c }}]", undefined="chainable")[1]["result"] == "[]"


@pytest.mark.parametrize("extensions", ["do", ["do"], "do,loopcontrols"])
def test_do_extension(client, extensions):
    template = "{% set l = [] %}{% do l.append(1) %}{{ l }}"
    assert render(client, template, extensions=extensions)[1]["result"] == "[1]"


def test_do_without_extension(client):
    data = render(client, "{% set l = [] %}{% do l.append(1) %}{{ l }}")[1]
    assert data["ok"] is False and "unknown tag 'do'" in data["error"]
    assert "Python options" in data["error"]


def test_loopcontrols_extension(client):
    template = "{% for i in [1, 2, 3] %}{% if i == 2 %}{% break %}{% endif %}{{ i }}{% endfor %}"
    assert render(client, template, extensions="loopcontrols")[1]["result"] == "1"


def test_ansible_mode(client):
    data = render(client, "{{ a.b | default(1) }}|{{ a.b.c | default('x') }}", render_mode="ansible")[1]
    assert data["result"] == "1|x" and data["render_mode"] == "ansible"
    error = render(client, "{{ a.b }}", render_mode="ansible")[1]
    assert error["ok"] is False and "'a' is undefined" in error["error"]
    # trim_blocks on, lstrip_blocks off, trailing newline kept
    assert render(client, LSTRIP_TEMPLATE + "\n", '{"y": true}', render_mode="ansible")[1]["result"] == \
        "interface X\n    shutdown\n  !\n"


def test_ansible_mode_check_allows_chained_default(client):
    data = render(client, "{{ a.b | default(1) }}", render_mode="ansible")[1]
    assert data["inspect"]["probe_error"] is None and data["inspect"]["missing"] == []


def test_response_reports_mode_and_options(client):
    data = render(client, "x", lstrip_blocks=False)[1]
    assert data["render_mode"] == "python" and data["options"]["lstrip_blocks"] is False
    assert render(client, "x", netbox_mode="on")[1]["render_mode"] == "netbox"
    assert render(client, "x", render_mode="netbox")[1]["options"] is None


def test_reference_includes_ansible_filters(client):
    ref = client.get("/api/jinja2/reference").get_json()
    assert ref["filters"]["to_nice_yaml"]["ansible"] is True
    assert ref["filters"]["to_nice_yaml"]["doc"].startswith("Ansible:")
    assert "ansible" not in ref["filters"]["default"]
    assert ref["tests"]["match"]["ansible"] is True


# --- Task 5: variables errors ------------------------------------------------------------

@pytest.mark.parametrize("mode", ["python", "ansible", "netbox"])
def test_variables_must_be_a_mapping(client, mode):
    data = render(client, "x", "[1, 2]", render_mode=mode)[1]
    assert data["error"] == "Variables must be key: value pairs at the top level; got a list."


def test_yaml_variables_error_location(client):
    data = render(client, "x", "a: 1\nb: [1\nc: 2", variables_format="yaml")[1]
    assert data["error"].startswith("Variables (yaml): line 3")
    assert data["variables_error"]["line"] == 3 and data["variables_error"]["col"] >= 1


def test_json_variables_error_location(client):
    data = render(client, "x", '{\n  "a": 1,\n}')[1]
    assert data["error"].startswith("Variables (json): line 3")
    assert data["variables_error"] == {"line": 3, "col": 1, "message": "Expecting property name enclosed in double quotes"}


def test_runtime_error_has_line(client):
    data = render(client, "a\n\n{{ missing }}")[1]
    assert data["error"].startswith("Line 3: UndefinedError:") and data["error_line"] == 3
