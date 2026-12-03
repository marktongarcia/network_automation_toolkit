"""Ansible filter subset (handoff task 4). Expected values follow ansible-core's filter/core.py,
test/core.py and utils/vars.py (devel, read 2026-12-03) and the ansible.utils ipaddr docs."""
import pytest

import ansible_filters as af
from app import app


def test_to_json():
    assert af.to_json({"b": 1, "a": [1, 2]}) == '{"b": 1, "a": [1, 2]}'


def test_to_nice_json_sorts_and_indents_4():
    assert af.to_nice_json({"b": 1, "a": 2}) == '{\n    "a": 2,\n    "b": 1\n}'
    assert af.to_nice_json({"a": 1}, separators=(";", "=")) == '{\n    "a": 1\n}'  # separators dropped


def test_from_json():
    assert af.from_json('{"a": [1]}') == {"a": [1]}


def test_to_yaml_flow_style_for_leaves():
    assert af.to_yaml({"a": 1}) == "{a: 1}\n"
    assert af.to_yaml({"a": {"b": [1, 2]}}) == "a:\n  b: [1, 2]\n"


def test_to_nice_yaml_indent_4():
    assert af.to_nice_yaml({"a": {"b": 1}, "c": [1]}) == "a:\n    b: 1\nc:\n- 1\n"


def test_from_yaml():
    assert af.from_yaml("a: [1, 2]") == {"a": [1, 2]}
    assert af.from_yaml(None) is None
    assert af.from_yaml({"x": 1}) == {"x": 1}


def test_regex_search():
    assert af.regex_search("Gi0/1 up", r"\d+/\d+") == "0/1"
    assert af.regex_search("Gi0/1", r"Te") is None
    assert af.regex_search("Gi0/1", r"(\w+)(\d)/(\d)", "\\1", "\\3") == ["Gi", "1"]
    assert af.regex_search("Gi0/1", r"(?P<t>[A-Za-z]+)", "\\g<t>") == ["Gi"]
    assert af.regex_search("GI0", "gi", ignorecase=True) == "GI"
    assert af.regex_search("a\nb", "^b", multiline=True) == "b"
    with pytest.raises(af.AnsibleFilterError, match="Unknown argument"):
        af.regex_search("x", "x", "1")


def test_regex_findall():
    assert af.regex_findall("a1 b2 c3", r"\d") == ["1", "2", "3"]
    assert af.regex_findall("A\na", "^a", multiline=True, ignorecase=True) == ["A", "a"]


def test_regex_replace():
    assert af.regex_replace("Gi0/1", r"Gi(\d)", r"GigabitEthernet\1") == "GigabitEthernet0/1"
    assert af.regex_replace("aaa", "a", "b", count=2) == "bba"
    with pytest.raises(af.AnsibleFilterError, match="should match 1 times"):
        af.regex_replace("aa", "a", "b", mandatory_count=1)


def test_regex_escape():
    assert af.regex_escape("1.1.1.1") == r"1\.1\.1\.1"
    assert af.regex_escape("a.b*c", re_type="posix_basic") == r"a\.b\*c"
    assert af.regex_escape("a+b", re_type="posix_extended") == r"a\+b"
    with pytest.raises(af.AnsibleFilterError, match=r"Invalid regex type \(perl\)"):
        af.regex_escape("x", re_type="perl")


def test_combine():
    assert af.combine({"a": 1, "b": {"x": 1}}, {"b": {"y": 2}}) == {"a": 1, "b": {"y": 2}}
    assert af.combine({"a": 1, "b": {"x": 1}}, {"b": {"y": 2}}, recursive=True) == {"a": 1, "b": {"x": 1, "y": 2}}
    assert af.combine([{"a": 1}, {"a": 2}]) == {"a": 2}
    assert af.combine() == {}
    assert af.combine({"l": [1, 2]}, {"l": [2, 3]}, list_merge="append") == {"l": [1, 2, 2, 3]}
    assert af.combine({"l": [1, 2]}, {"l": [2, 3]}, list_merge="append_rp") == {"l": [1, 2, 3]}
    assert af.combine({"l": [1, 2]}, {"l": [2, 3]}, list_merge="prepend_rp") == {"l": [2, 3, 1]}
    assert af.combine({"l": [1]}, {"l": [2]}, list_merge="keep") == {"l": [1]}
    with pytest.raises(af.AnsibleFilterError, match="only valid keyword arguments"):
        af.combine({"a": 1}, {"b": 2}, deep=True)
    with pytest.raises(af.AnsibleFilterError, match="list_merge"):
        af.combine({"a": 1}, {"b": 2}, list_merge="merge")


def test_dict2items_items2dict():
    assert af.dict2items({"a": 1}) == [{"key": "a", "value": 1}]
    assert af.dict2items({"a": 1}, key_name="k", value_name="v") == [{"k": "a", "v": 1}]
    assert af.items2dict([{"key": "a", "value": 1}]) == {"a": 1}
    with pytest.raises(af.AnsibleFilterError):
        af.dict2items([1])
    with pytest.raises(af.AnsibleFilterError):
        af.items2dict([{"name": "a"}])


def test_flatten():
    assert af.flatten([1, [2, [3, None, "null"]]]) == [1, 2, 3]
    assert af.flatten([1, [2, [3]]], levels=1) == [1, 2, [3]]
    assert af.flatten([None, [None]], skip_nulls=False) == [None, None]


@pytest.mark.parametrize("value, expected", [
    ("yes", True), ("ON", True), ("true", True), ("1", True), (1, True), (True, True),
    ("no", False), ("off", False), ("False", False), ("0", False), (0, False),
    ("maybe", False), (1.0, True), (None, False), ([1], False),
])
def test_bool(value, expected):
    assert af.to_bool(value) is expected


def test_ternary():
    assert af.ternary(True, "a", "b") == "a"
    assert af.ternary(0, "a", "b") == "b"
    assert af.ternary(None, "a", "b") == "b"
    assert af.ternary(None, "a", "b", "n") == "n"


def test_b64():
    assert af.b64encode("héllo") == "aMOpbGxv"
    assert af.b64decode("aMOpbGxv") == "héllo"
    assert af.b64encode("\xff\xfe", urlsafe=True) == "w7_Dvg=="


def test_type_debug():
    assert af.type_debug({}) == "dict" and af.type_debug("x") == "str"


@pytest.mark.parametrize("value, query, expected", [
    ("192.0.2.5", "", "192.0.2.5"),
    ("192.0.2.0/24", "", "192.0.2.0/24"),
    ("nonsense", "", False),
    ("192.0.2.5/24", "address", "192.0.2.5"),
    ("192.0.2.0/24", "address", False),
    ("192.0.2.5/24", "network", "192.0.2.0"),
    ("192.0.2.5/24", "netmask", "255.255.255.0"),
    ("192.0.2.5/24", "prefix", 24),
    ("192.0.2.5/24", "broadcast", "192.0.2.255"),
    ("192.0.2.5/31", "broadcast", False),
    ("2001:db8::1/64", "network", "2001:db8::"),
])
def test_ipaddr(value, query, expected):
    assert af.ipaddr(value, query) == expected


def test_ipaddr_lists_and_versions():
    assert af.ipaddr(["192.0.2.1", "x", "2001:db8::1"]) == ["192.0.2.1", "2001:db8::1"]
    assert af.ipv4(["192.0.2.1", "2001:db8::1"]) == ["192.0.2.1"]
    assert af.ipv6("192.0.2.1") is False
    with pytest.raises(af.AnsibleFilterError, match="Supported"):
        af.ipaddr("192.0.2.1", "size")


def test_tests():
    assert af.match("Gi0/1", "Gi") and not af.match("xGi", "Gi")
    assert af.search("xGi", "gi", ignorecase=True)
    assert af.regex("Gi0/1", r"Gi\d/\d", match_type="fullmatch")
    with pytest.raises(af.AnsibleFilterError, match="match_type"):
        af.regex("x", "x", match_type="find")


def test_filters_through_the_endpoint():
    app.config["TESTING"] = True
    client = app.test_client()
    template = (
        "{{ x | ansible.builtin.to_nice_json }}|{{ '10.1.2.3/16' | ansible.utils.ipaddr('network') }}|"
        "{{ 'yes' | bool }}|{{ 'Gi1' is match('Gi') }}|{{ v | mandatory }}"
    )
    data = client.post("/api/jinja2", json={"template": template, "variables": '{"x": {"a": 1}, "v": 3}',
                                            "render_mode": "ansible"}).get_json()
    assert data["result"] == '{\n    "a": 1\n}|10.1.0.0|True|True|3'
    missing = client.post("/api/jinja2", json={"template": "{{ v | mandatory('need v') }}", "variables": "{}",
                                               "render_mode": "ansible"}).get_json()
    assert missing["ok"] is False and "need v" in missing["error"]
