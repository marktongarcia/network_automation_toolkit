"""Endpoint tests for the toolkit. Run with: pytest"""
import json

import pytest

from app import app


@pytest.fixture()
def client():
    app.config["TESTING"] = True
    return app.test_client()


def post(client, endpoint, **payload):
    return client.post(endpoint, json=payload).get_json()


def records(data):
    """TextFSM records, built from headers + rows the way the page does."""
    return [dict(zip(data["headers"], row)) for row in data["rows"]]


# --- Page ---------------------------------------------------------------------

def test_index_page_loads(client):
    res = client.get("/")
    assert res.status_code == 200
    assert b"/static/app.js" in res.data


def test_static_assets_served(client):
    assert client.get("/static/app.js").status_code == 200
    assert client.get("/static/style.css").status_code == 200


# --- TextFSM / TTP / XPath / JMESPath / Regex ----------------------------------

def test_textfsm(client):
    template = "Value NAME (\\S+)\nValue IP (\\S+)\n\nStart\n  ^interface ${NAME}\n  ^ ip address ${IP} -> Record\n"
    text = "interface Gi0/0\n ip address 10.0.0.1\ninterface Gi0/1\n ip address 10.0.0.2\n"
    data = post(client, "/api/textfsm", template=template, text=text)
    assert data["ok"] is True
    assert data["headers"] == ["NAME", "IP"]
    assert records(data) == [{"NAME": "Gi0/0", "IP": "10.0.0.1"}, {"NAME": "Gi0/1", "IP": "10.0.0.2"}]


def test_textfsm_requires_input(client):
    assert post(client, "/api/textfsm", template="", text="x")["ok"] is False


def test_ttp(client):
    template = "<group name=\"interfaces\">\ninterface {{ name }}\n ip address {{ ip }} {{ mask }}\n</group>"
    data = post(client, "/api/ttp", template=template, data="interface Gi0/0\n ip address 10.0.0.1 255.255.255.0\n")
    assert data["ok"] is True
    assert "Gi0/0" in json.dumps(data["result"])


def test_xpath(client):
    xml = "<r><i><n>a</n><e>true</e></i><i><n>b</n><e>false</e></i></r>"
    data = post(client, "/api/xpath", xml=xml, xpath="//i[e='true']/n/text()")
    assert (data["ok"], data["count"], data["results"]) == (True, 1, ["a"])


def test_xpath_invalid_xml(client):
    assert post(client, "/api/xpath", xml="<r>", xpath="//r")["ok"] is False


def test_jmespath(client):
    data = post(client, "/api/jmespath", data='{"a": [{"b": 1}, {"b": 2}]}', expression="a[].b")
    assert data == {"ok": True, "result": [1, 2]}


def test_regex(client):
    data = post(client, "/api/regex", pattern=r"Gi(\d+)/(\d+)", text="Gi0/1 Gi0/2")
    assert data["ok"] is True
    assert data["count"] == 2
    assert data["matches"][0]["groups"] == ["0", "1"]


def test_regex_invalid_pattern(client):
    assert post(client, "/api/regex", pattern="(", text="x")["ok"] is False


# --- Validation / conversion / models ------------------------------------------

def test_json_schema_valid_and_invalid(client):
    schema = '{"type": "object", "required": ["hostname"]}'
    assert post(client, "/api/json-schema", schema=schema, data='{"hostname": "r1"}')["valid"] is True
    bad = post(client, "/api/json-schema", schema=schema, data="{}")
    assert bad["ok"] is True and bad["valid"] is False


@pytest.mark.parametrize("source,target,content,check", [
    ("json", "yaml", '{"a": 1}', "a: 1"),
    ("yaml", "json", "a: 1", '"a": 1'),
    ("json", "xml", '{"root": {"a": "1"}}', "<a>1</a>"),
])
def test_convert(client, source, target, content, check):
    data = post(client, "/api/convert", source_format=source, target_format=target, content=content)
    assert data["ok"] is True
    assert check in data["result"]


def test_data_model_json_schema_and_pydantic(client):
    sample = '{"hostname": "r1", "asn": 65001}'
    js = post(client, "/api/data-model", sample_format="json", model_type="json_schema", sample_data=sample)
    assert js["ok"] is True and js["result"]["validation"]["valid"] is True
    py = post(client, "/api/data-model", sample_format="json", model_type="pydantic", sample_data=sample)
    assert py["ok"] is True and "BaseModel" in py["result"]["generated_model"]
    drift = post(client, "/api/data-model", sample_format="json", model_type="json_schema",
                 sample_data=sample, validate_data='{"hostname": "r2", "asn": "x"}')
    assert drift["result"]["validation"]["valid"] is False


def test_base64_round_trip(client):
    enc = post(client, "/api/base64", mode="encode", text="hello")["result"]
    assert post(client, "/api/base64", mode="decode", text=enc)["result"] == "hello"


# --- J2 Renderer: default mode (must not change) ---------------------------------

def test_jinja2_default_trims_blocks(client):
    template = "{{ a }}\n{% if true %}\nx\n{% endif %}\n"
    data = post(client, "/api/jinja2", template=template, variables='{"a": 1}')
    assert (data["ok"], data["result"]) == (True, "1\nx\n")


def test_jinja2_default_is_strict(client):
    data = post(client, "/api/jinja2", template="{{ missing }}", variables="{}")
    assert data["ok"] is False
    assert "'missing' is undefined" in data["error"]


def test_jinja2_default_yaml_variables(client):
    data = post(client, "/api/jinja2", template="{{ h }}", variables="h: r1", variables_format="yaml")
    assert data["result"] == "r1"


@pytest.mark.parametrize("flag", [False, "false", "", None])
def test_jinja2_netbox_flag_off_keeps_default(client, flag):
    data = post(client, "/api/jinja2", template="{{ missing }}", variables="{}", netbox_mode=flag)
    assert data["ok"] is False


# --- J2 Renderer: NetBox mode ----------------------------------------------------

def nb(client, template, variables="{}", **extra):
    return post(client, "/api/jinja2", template=template, variables=variables, netbox_mode=True, **extra)


def test_netbox_mode_keeps_whitespace(client):
    data = nb(client, "{{ a }}\n{% if true %}\nx\n{% endif %}\n", '{"a": 1}')
    assert data["result"] == "1\n\nx\n"


def test_netbox_mode_undefined_renders_empty(client):
    assert nb(client, "[{{ missing }}]")["result"] == "[]"


def test_netbox_mode_is_sandboxed(client):
    data = nb(client, "{{ ''.__class__.__mro__ }}")
    assert data["ok"] is False
    assert "SecurityError" in data["error"]


def test_netbox_mode_env_filter(client):
    assert nb(client, "{{ 'HOME' | env }}")["result"] == "None"


def test_netbox_mode_crlf_to_lf(client):
    assert nb(client, "a\r\nb")["result"] == "a\nb"


def test_netbox_mode_error_line_numbers(client):
    assert nb(client, "a\n\n{% for x in %}")["error"].startswith("Line 3:")
    assert nb(client, "a\n\n\n{{ x.y.z }}", '{"x": {}}')["error"].startswith("Line 4:")


def test_netbox_mode_model_namespace_hint(client):
    error = nb(client, "{% for p in ipam.Prefix.objects.all() %}{% endfor %}")["error"]
    assert "'ipam' is undefined" in error
    assert "NetBox model namespace" in error


def test_netbox_mode_requires_mapping(client):
    assert nb(client, "a", "[1]")["error"] == "Variables must be key: value pairs at the top level; got a list."


# --- Python Playground --------------------------------------------------------------

def test_python_playground_session(client):
    init = post(client, "/api/python-playground", action="init", var1='{"a": 2}', var2="", var3="")
    assert init["ok"] is True
    sid = init["session_id"]
    out = post(client, "/api/python-playground", action="exec", session_id=sid, function_code="value['a'] * 21")
    assert out["result"]["result"] == 42
    printed = post(client, "/api/python-playground", action="exec", session_id=sid, function_code="print('hi')")
    assert printed["result"]["stdout"] == "hi\n"
    post(client, "/api/python-playground", action="reset", session_id=sid)
    gone = post(client, "/api/python-playground", action="exec", session_id=sid, function_code="1")
    assert gone["ok"] is False


def test_python_playground_lint(client):
    bad = post(client, "/api/python-playground", action="lint", function_code="def f(:\n  pass", var1="", var2="", var3="")
    assert bad["result"]["syntax"]["valid"] is False
    assert bad["result"]["syntax"]["line"] == 1


# --- Regex Tester: Python engine, flags, replace, timeout, portability ---------------

import shutil

import regex_engine

needs_grep = pytest.mark.skipif(shutil.which("grep") is None, reason="grep not installed")


def levels(data):
    return {p["id"]: p["level"] for p in data["portability"]}


def test_regex_spans_and_named_groups(client):
    data = post(client, "/api/regex", pattern=r"(?P<intf>Gi\S+) (\d+)?", text="Gi0/1 x")
    m = data["matches"][0]
    assert m["groups"] == ["Gi0/1", None]
    assert m["spans"] == [[0, 5], None]
    assert m["named"] == {"intf": "Gi0/1"}
    assert data["group_names"] == {"1": "intf"}


def test_regex_flags(client):
    assert post(client, "/api/regex", pattern="gi", text="Gi0/1")["count"] == 0
    assert post(client, "/api/regex", pattern="gi", text="Gi0/1", flags="i")["count"] == 1
    assert post(client, "/api/regex", pattern="^b", text="a\nb", flags="m")["count"] == 1
    assert post(client, "/api/regex", pattern="a.b", text="a\nb", flags="s")["count"] == 1


def test_regex_replace(client):
    data = post(client, "/api/regex", pattern=r"Gi(\d+)/(\d+)", text="Gi0/1 Gi0/2",
                replace_enabled=True, replacement=r"GigabitEthernet\1/\2")
    assert data["replaced"] == "GigabitEthernet0/1 GigabitEthernet0/2"
    assert data["replace_count"] == 2
    deleted = post(client, "/api/regex", pattern=r"\s+", text="a b", replace_enabled=True, replacement="")
    assert deleted["replaced"] == "ab"
    off = post(client, "/api/regex", pattern="a", text="a", replace_enabled=False, replacement="x")
    assert "replaced" not in off


def test_regex_timeout_stops_catastrophic_pattern(client, monkeypatch):
    monkeypatch.setattr(regex_engine, "TIMEOUT_SECONDS", 0.5)
    data = post(client, "/api/regex", pattern=r"(a+)+$", text="a" * 40 + "b")
    assert data["ok"] is False and data["timeout"] is True
    # The server keeps working afterwards.
    assert post(client, "/api/regex", pattern=r"\d", text="a1")["count"] == 1


def test_regex_pattern_error_still_reports_portability(client):
    data = post(client, "/api/regex", pattern=r"(?<name>x)", text="x")
    assert data["ok"] is False
    assert levels(data)["python"] == "error"


def test_regex_cisco_rules(client):
    digits = post(client, "/api/regex", pattern=r"\d+", text="65001")
    assert levels(digits)["cisco"] == "error"
    as_path = post(client, "/api/regex", pattern=r"^65001_[0-9]+$", text="65001_65002")
    assert levels(as_path)["cisco"] == "ok"
    cisco = next(p for p in as_path["portability"] if p["id"] == "cisco")
    assert any("separator" in h for h in cisco["hints"])


@needs_grep
def test_regex_grep_real_engine(client):
    digits = post(client, "/api/regex", pattern=r"\d+", text="abc 123\nxyz")
    assert levels(digits)["grep_p"] == "ok"
    assert levels(digits)["grep_e"] == "error"
    lazy = post(client, "/api/regex", pattern=r"a+?", text="aa\nb")
    assert levels(lazy)["grep_e"] == "error"
    plain = post(client, "/api/regex", pattern=r"[0-9]+", text="abc 123\nxyz")
    assert levels(plain)["grep_e"] == "ok"


def test_regex_features_detection():
    f = regex_engine.features
    assert {"digit", "lazy"} <= f(r"\d+?")
    assert "lookaround" in f(r"(?=x)a")
    assert "named_group" in f(r"(?P<a>x)")
    assert "noncapture" in f(r"(?:x)")
    assert "backref" in f(r"(a)\1")
    assert "interval" in f(r"a{2,3}")
    assert "interval" not in f(r"a+b*c?")
    assert "posix_class" in f(r"[[:digit:]]")
    assert "underscore" in f(r"_65001_")


def test_regex_line_anchor_note(client):
    data = post(client, "/api/regex", pattern=r"^65001_[0-9]+$", text="65001_65002\n65002_65001")
    python = next(p for p in data["portability"] if p["id"] == "python")
    assert any("multiline" in h for h in python["hints"])
    assert python["level"] == "ok"
    with_m = post(client, "/api/regex", pattern=r"^65001_[0-9]+$", text="65001_65002\n65002_65001", flags="m")
    assert with_m["count"] == 1
    assert not next(p for p in with_m["portability"] if p["id"] == "python")["hints"]


# --- Hover tooltip data ---------------------------------------------------------------

def test_jinja2_segments_map_output_to_template_lines(client):
    template = "hostname {{ h }}\n!\n{% for i in ifs %}interface {{ i }}\n{% if loop.first %} uplink\n{% else %} access\n{% endif %}{% endfor %}"
    for netbox in (False, True):
        data = post(client, "/api/jinja2", template=template, variables='{"h": "r1", "ifs": ["a", "b"]}', netbox_mode=netbox)
        segments = data["segments"]
        assert "".join(text for _, text, _ in segments) == data["result"]
        by_text = {text.strip(): line for line, text, _ in segments if text.strip()}
        assert by_text["!"] == 2
        assert by_text["uplink"] == 4
        assert by_text["access"] == 5  # the else branch, not the if line


def test_jinja2_segments_skip_captured_blocks(client):
    template = "{% set b %}abc{% endset %}{{ b | length }}\n{% macro m() %}x{% endmacro %}{{ m() }}"
    data = post(client, "/api/jinja2", template=template, variables="{}")
    assert data["result"] == "3\nx"  # markers must not leak into captured values
    assert data["segments"] is not None


def test_textfsm_trace(client):
    template = "Value NAME (\\S+)\nValue IP (\\S+)\n\nStart\n  ^interface ${NAME}\n  ^ ip address ${IP} -> Record\n"
    text = "interface Gi0/0\n ip address 10.0.0.1\nnoise\ninterface Gi0/1\n ip address 10.0.0.2\n"
    data = post(client, "/api/textfsm", template=template, text=text)
    trace = {t["line"]: t for t in data["trace"]}
    assert 2 not in trace  # "noise" matched no rule
    assert trace[0]["values"]["NAME"] == [10, 15, "Gi0/0"]
    assert trace[0]["state"] == "Start" and trace[0]["rule_line"] == 5
    assert trace[1]["action"] == "Record" and trace[1]["record"] == 0
    assert trace[4]["record"] == 1


def test_json_schema_reports_all_errors(client):
    schema = '{"type": "object", "properties": {"devices": {"type": "array", "items": {"type": "object", "required": ["name"], "properties": {"asn": {"type": "integer"}}}}}}'
    data = post(client, "/api/json-schema", schema=schema, data='{"devices": [{"name": "r1", "asn": "x"}, {"asn": 1}]}')
    assert data["valid"] is False
    paths = sorted((tuple(e["path"]), e["validator"]) for e in data["errors"])
    assert paths == [(("devices", 0, "asn"), "type"), (("devices", 1), "required")]


def test_xpath_nodes_for_highlighting(client):
    xml = "<r><i><n>a</n></i><i><n>b</n></i></r>"
    data = post(client, "/api/xpath", xml=xml, xpath="//i")
    assert data["nodes"] == [{"element": 1, "kind": "element"}, {"element": 3, "kind": "element"}]
    counted = post(client, "/api/xpath", xml=xml, xpath="count(//i)")
    assert counted["results"] == ["2.0"] and counted["nodes"] == []


# --- J2 variables check and reference -----------------------------------------------------

def test_jinja2_variables_check(client):
    template = (
        "hostname {{ hostname }}\n"
        "{% for i in interfaces %}\n"
        " description {{ i.descripton }}\n"        # typo: reported with its line
        "{% if i.shutdown %} shutdown{% endif %}\n"  # optional: not reported
        "{% endfor %}\n"
        "{{ snmp }}{{ banner | default('none') }}{% if extra is defined %}x{% endif %}"
    )
    variables = '{"hostname": "r1", "interfaces": [{"description": "a"}], "unused_var": 1}'
    for netbox in (False, True):
        data = post(client, "/api/jinja2", template=template, variables=variables, netbox_mode=netbox)
        check = data["inspect"]
        messages = {(m["line"], m["message"]) for m in check["missing"]}
        assert (3, "'dict object' has no attribute 'descripton'") in messages
        assert (6, "'snmp' is undefined") in messages
        assert len(messages) == 2
        assert check["not_provided"] == ["banner", "extra"]
        assert check["unused"] == ["unused_var"]
        assert data["context"]["hostname"] == "r1"
    # Default mode still fails on the first undefined value, but the check lists them all.
    strict = post(client, "/api/jinja2", template=template, variables=variables)
    assert strict["ok"] is False and len(strict["inspect"]["missing"]) == 2


def test_jinja2_variables_check_netbox_names(client):
    data = post(client, "/api/jinja2", template="{{ device.name }}{% for p in ipam.Prefix.objects.all() %}{% endfor %}",
                variables="{}", netbox_mode=True)
    assert data["inspect"]["netbox"] == ["device", "ipam"]


def test_jinja2_reference(client):
    ref = client.get("/api/jinja2/reference").get_json()
    assert ref["filters"]["default"]["signature"] == "(default_value='', boolean=False)"
    assert "undefined" in ref["filters"]["default"]["doc"]
    assert "env" in ref["filters"] and "defined" in ref["tests"]


def test_jinja2_segments_mark_expressions(client):
    template = "host {{ h }}-{{ s | upper }}\n{% if x %}{{ a }}{% else %}{{ b }}{% endif %}"
    data = post(client, "/api/jinja2", template=template, variables='{"h": "r1", "s": "lab", "x": false, "b": "B"}', netbox_mode=True)
    assert data["segments"] == [[1, "host ", None], [1, "r1", 0], [1, "-", None], [1, "LAB", 1], [1, "\n", None], [2, "B", 1]]


def test_jinja2_variable_usage(client):
    template = "{{ hostname }}\n{% for i in interfaces %}{{ i.name }}{% endfor %}\n{{ interfaces | map(attribute='ip') | join }}"
    variables = '{"hostname": "r1", "spare": 1, "interfaces": [{"name": "Gi0", "ip": "x", "description": "d"}]}'
    for netbox in (False, True):
        usage = post(client, "/api/jinja2", template=template, variables=variables, netbox_mode=netbox)["usage"]
        status = {".".join(map(str, k["path"])): (k["used"], k["lines"]) for k in usage["keys"]}
        assert status["hostname"] == (True, [1])
        assert status["spare"] == (False, [])
        assert status["interfaces.0.name"] == (True, [2])
        assert status["interfaces.0.ip"] == (True, [3])
        assert status["interfaces.0.description"] == (False, [])
        assert usage["unused"] == ["spare", "interfaces[].description"]
        k = next(k for k in usage["keys"] if k["path"] == ["spare"])
        assert variables[k["start"]:k["end"]] == '"spare"'
    yaml_usage = post(client, "/api/jinja2", template="{{ a.b }}", variables="a:\n  b: 1\n  c: 2\n", variables_format="yaml")["usage"]
    assert [(k["path"], k["used"]) for k in yaml_usage["keys"]] == [(["a"], True), (["a", "b"], True), (["a", "c"], False)]


# --- TextFSM: template info, check, ntc-templates ----------------------------------------

TEXTFSM_TEMPLATE = """Value Filldown,Required VRF (\\S+)
Value Required NAME (\\S+)
Value List IPS (\\S+)
Value UNUSED (\\d+)

Start
  ^VRF ${VRF} -> Detail
  ^never matches$$

Detail
  ^ intf ${NAME}
  ^ ip ${IPS}
  ^! -> Record Start

Orphan
  ^x
"""


def test_textfsm_template_info_and_check(client):
    text = "VRF blue\n intf Gi0\n ip 10.0.0.1\n ip 10.0.0.2\n!\nVRF red\n ip 10.9.9.9\n!\n"
    data = post(client, "/api/textfsm", template=TEXTFSM_TEMPLATE, text=text)
    assert records(data) == [{"VRF": "blue", "NAME": "Gi0", "IPS": ["10.0.0.1", "10.0.0.2"], "UNUSED": ""}]
    info = data["template_info"]
    assert [v["options"] for v in info["values"]][:3] == [["Filldown", "Required"], ["Required"], ["List"]]
    rule = next(r for r in info["rules"] if r["line"] == 7)
    assert rule["regex"] == "^VRF (?P<VRF>\\S+)" and rule["new_state"] == "Detail"
    check = data["check"]
    assert check["unused_values"] == ["UNUSED"]
    assert check["unreachable_states"] == ["Orphan"]
    assert [r["line"] for r in check["unmatched_rules"]] == [8]  # Orphan is never entered, so not listed
    assert len(check["dropped_records"]) == 1  # the red VRF block had no NAME (Required)
    assert check["dropped_records"][0]["required"] == ["NAME"]


def test_textfsm_template_error_line(client):
    data = post(client, "/api/textfsm", template="Value A (x)\n\nStart\n  ^${B} -> Record\n", text="x")
    assert data["ok"] is False and data["error_line"] == 4


def test_ntc_index_and_find(client):
    index = client.get("/api/textfsm/ntc").get_json()
    assert index["ok"] and "cisco_ios" in index["platforms"]
    commands = {e["command"] for e in index["platforms"]["cisco_ios"]}
    assert "show ip interface brief" in commands
    found = post(client, "/api/textfsm/ntc/find", platform="cisco_ios", command="sh ip int br")
    assert found["template"] == "cisco_ios_show_ip_interface_brief.textfsm"
    assert found["text"].startswith("Value")
    missing = post(client, "/api/textfsm/ntc/find", platform="cisco_ios", command="show nonsense")
    assert missing["ok"] is False


def test_ntc_template_parses_real_output(client):
    found = post(client, "/api/textfsm/ntc/find", platform="cisco_ios", command="show ip interface brief")
    output = ("Interface              IP-Address      OK? Method Status                Protocol\n"
              "GigabitEthernet0/0     10.10.10.1      YES manual up                    up\n"
              "Loopback0              192.168.255.1   YES manual up                    up\n")
    data = post(client, "/api/textfsm", template=found["text"], text=output)
    assert [r["INTERFACE"] for r in records(data)] == ["GigabitEthernet0/0", "Loopback0"]


def test_ntc_read_rejects_paths():
    import textfsm_tools
    assert textfsm_tools.ntc_read("../index") is None
    assert textfsm_tools.ntc_read("/etc/passwd") is None


# --- Regex: replacement hints ------------------------------------------------------------------

def regex_replace(client, pattern, replacement):
    return post(client, "/api/regex", pattern=pattern, text="a1", replace_enabled=True,
                replacement=replacement, portability=False)


def test_regex_replacement_dollar_hint(client):
    data = regex_replace(client, r"(a)", "$1")
    assert data["ok"] is True and data["replaced"] == "$11"
    assert data["replacement_hint"] == "Python uses \\1 or \\g<1>, not $1 (a $ is copied as it is)."
    assert "replacement_hint" not in regex_replace(client, r"(a)", r"\1")


def test_regex_replacement_missing_group(client):
    data = regex_replace(client, r"(a)", r"\2")
    assert data["ok"] is False
    assert data["error"] == "Replacement: group 2 does not exist (the pattern has 1 group)."
    named = regex_replace(client, r"(?P<n>a)", r"\g<x>")
    assert named["error"] == "Replacement: there is no group named 'x' (named groups: n)."


def test_grep_version_is_cached(monkeypatch):
    import subprocess

    import regex_engine

    calls = []

    class Done:
        stdout = "grep (GNU grep) 9.9\n"

    def fake_run(*args, **kwargs):
        calls.append(args)
        return Done()

    regex_engine._grep_version.cache_clear()
    monkeypatch.setattr(subprocess, "run", fake_run)
    try:
        assert regex_engine._grep_version("/fake/grep") == "grep (GNU grep) 9.9"
        assert regex_engine._grep_version("/fake/grep") == "grep (GNU grep) 9.9"
        assert len(calls) == 1
    finally:
        regex_engine._grep_version.cache_clear()


def test_regex_portability_splunk(client):
    def splunk(pattern, text, flags=""):
        data = post(client, "/api/regex", pattern=pattern, text=text, flags=flags)
        return next(p for p in data["portability"] if p["id"] == "splunk")

    named = splunk(r"(?P<intf>Gi\S+) is up", "Gi0/1 is up")
    assert named["level"] == "ok" and not any("named groups" in h for h in named["hints"])
    assert any("only from named groups" in h for h in splunk(r"Gi\S+", "Gi0/1")["hints"])
    assert splunk(r"a\nb", "a\nb")["level"] == "ok"  # multi-line events: matches like Python
    assert splunk(r"x\Z", "x\n")["level"] == "warn"  # PCRE \Z also matches before a final newline
    assert any("(?i)" in h for h in splunk("gi", "GI", flags="i")["hints"])
