"""
A standard-library subset of Ansible's Jinja filters and tests, for the J2 Renderer's
"Render as: Ansible" mode.

Behaviour follows ansible-core's lib/ansible/plugins/filter/core.py, plugins/test/core.py and
utils/vars.py (merge_hash) on the devel branch, read 2026-12-03. The ipaddr family is a
documented subset of ansible.utils.ipaddr, built on the `ipaddress` module instead of netaddr.

FILTERS and TESTS map names (short and fully qualified) to functions.
"""
import base64
import ipaddress
import json
import re
from collections.abc import Mapping, MutableMapping, MutableSequence

import yaml
from jinja2 import Undefined


class AnsibleFilterError(Exception):
    """Raised for the same conditions where Ansible raises AnsibleFilterError."""


def _text(value):
    return value if isinstance(value, str) else str(value)


# --- JSON / YAML ---------------------------------------------------------------------------

def to_json(a, **kwargs):
    """The value as JSON (json.dumps; keyword arguments are passed on)."""
    return json.dumps(a, **kwargs)


def to_nice_json(a, indent=4, sort_keys=True, **kwargs):
    """The value as indented JSON with sorted keys."""
    kwargs.pop("separators", None)
    return to_json(a, indent=indent, sort_keys=sort_keys, separators=(",", ": "), **kwargs)


def from_json(a, **kwargs):
    """Parse a JSON string."""
    return json.loads(a, **kwargs)


def to_yaml(a, *_args, default_flow_style=None, **kwargs):
    """The value as YAML (innermost collections in flow style, like {a: 1})."""
    return yaml.dump(a, Dumper=yaml.SafeDumper, allow_unicode=True, default_flow_style=default_flow_style, **kwargs)


def to_nice_yaml(a, indent=4, *_args, default_flow_style=False, **kwargs):
    """The value as block-style YAML, indented by 4."""
    return to_yaml(a, indent=indent, default_flow_style=default_flow_style, **kwargs)


def from_yaml(data):
    """Parse a YAML string (other values are returned unchanged)."""
    if data is None:
        return None
    if isinstance(data, str):
        return yaml.safe_load(data)
    return data


# --- Regex ---------------------------------------------------------------------------------

def _flags(ignorecase=False, multiline=False):
    return (re.I if ignorecase else 0) | (re.M if multiline else 0)


def regex_search(value, regex, *args, **kwargs):
    """Search value with regex. Returns the match, a list of the groups named by '\\1' or
    '\\g<name>' arguments, or None when nothing matches."""
    value = _text(value)
    groups = []
    for arg in args:
        if arg.startswith("\\g"):
            groups.append(re.match(r"\\g<(\S+)>", arg).group(1))
        elif arg.startswith("\\"):
            groups.append(int(re.match(r"\\(\d+)", arg).group(1)))
        else:
            raise AnsibleFilterError("Unknown argument")
    match = re.search(regex, value, _flags(kwargs.get("ignorecase"), kwargs.get("multiline")))
    if match:
        return match.group() if not groups else [match.group(g) for g in groups]
    return None


def regex_findall(value, regex, multiline=False, ignorecase=False):
    """Every match of regex in value (re.findall)."""
    return re.findall(regex, _text(value), _flags(ignorecase, multiline))


def regex_replace(value="", pattern="", replacement="", ignorecase=False, multiline=False, count=0, mandatory_count=0):
    """Replace matches of pattern with replacement (backreferences are \\1 or \\g<name>)."""
    compiled = re.compile(pattern, _flags(ignorecase, multiline))
    output, subs = compiled.subn(replacement, _text(value), count=count)
    if mandatory_count and mandatory_count != subs:
        raise AnsibleFilterError(
            f"'{pattern}' should match {mandatory_count} times, but matches {subs} times in '{value}'"
        )
    return output


def regex_escape(string, re_type="python"):
    """Escape regex special characters ('python', 'posix_basic' or 'posix_extended')."""
    string = _text(string)
    if re_type == "python":
        return re.escape(string)
    if re_type == "posix_basic":
        return regex_replace(string, r"([].[^$*\\])", r"\\\1")
    if re_type == "posix_extended":
        return regex_replace(string, r"([\^\$\.\*\+\?\[\]\|\(\)\{\}\\])", r"\\\1")
    raise AnsibleFilterError(f"Invalid regex type ({re_type})")


# --- Data ----------------------------------------------------------------------------------

_LIST_MERGE = ("replace", "keep", "append", "prepend", "append_rp", "prepend_rp")


def _merge_hash(x, y, recursive=True, list_merge="replace"):
    if list_merge not in _LIST_MERGE:
        raise AnsibleFilterError(
            "merge_hash: 'list_merge' argument can only be equal to 'replace', 'keep', 'append', "
            "'prepend', 'append_rp' or 'prepend_rp'"
        )
    if not (isinstance(x, MutableMapping) and isinstance(y, MutableMapping)):
        raise AnsibleFilterError(
            f"failed to combine variables, expected dicts but got a '{type(x).__name__}' and a '{type(y).__name__}'."
        )
    if x == {} or x == y:
        return y.copy()
    if y == {}:
        return x
    x = x.copy()
    if not recursive and list_merge == "replace":
        x.update(y)
        return x
    for key, y_value in y.items():
        if key not in x:
            x[key] = y_value
            continue
        x_value = x[key]
        if isinstance(x_value, MutableMapping) and isinstance(y_value, MutableMapping):
            x[key] = _merge_hash(x_value, y_value, recursive, list_merge) if recursive else y_value
            continue
        if isinstance(x_value, MutableSequence) and isinstance(y_value, MutableSequence):
            if list_merge == "replace":
                x[key] = y_value
            elif list_merge == "append":
                x[key] = x_value + y_value
            elif list_merge == "prepend":
                x[key] = y_value + x_value
            elif list_merge == "append_rp":
                x[key] = [z for z in x_value if z not in y_value] + y_value
            elif list_merge == "prepend_rp":
                x[key] = y_value + [z for z in x_value if z not in y_value]
            continue  # 'keep' leaves x's list
        x[key] = y_value
    return x


def combine(*terms, **kwargs):
    """Merge dicts; later ones win. Options: recursive=False, list_merge='replace'."""
    recursive = kwargs.pop("recursive", False)
    list_merge = kwargs.pop("list_merge", "replace")
    if kwargs:
        raise AnsibleFilterError("'recursive' and 'list_merge' are the only valid keyword arguments")
    dictionaries = flatten(terms, levels=1)
    if not dictionaries:
        return {}
    if len(dictionaries) == 1:
        return dictionaries[0]
    remaining = list(reversed(dictionaries))
    result = remaining[0]
    for dictionary in remaining[1:]:
        result = _merge_hash(dictionary, result, recursive, list_merge)
    return result


def _is_sequence(value):
    return isinstance(value, (list, tuple)) or (
        not isinstance(value, (str, bytes, Mapping)) and hasattr(value, "__iter__") and hasattr(value, "__getitem__")
    )


def flatten(mylist, levels=None, skip_nulls=True):
    """Flatten nested lists (levels=None: all the way). Skips None, 'None' and 'null' items."""
    ret = []
    for element in mylist:
        if skip_nulls and not isinstance(element, (Mapping, list)) and element in (None, "None", "null"):
            continue
        if _is_sequence(element):
            if levels is None:
                ret.extend(flatten(element, skip_nulls=skip_nulls))
            elif levels >= 1:
                ret.extend(flatten(element, levels=int(levels) - 1, skip_nulls=skip_nulls))
            else:
                ret.append(element)
        else:
            ret.append(element)
    return ret


def dict2items(mydict, key_name="key", value_name="value"):
    """A dict as a list of {key: ..., value: ...} items."""
    if not isinstance(mydict, Mapping):
        raise AnsibleFilterError(f"dict2items requires a dictionary, got {type(mydict).__name__} instead.")
    return [{key_name: k, value_name: v} for k, v in mydict.items()]


def items2dict(mylist, key_name="key", value_name="value"):
    """A list of {key: ..., value: ...} items as a dict."""
    if not isinstance(mylist, (list, tuple)):
        raise AnsibleFilterError(f"items2dict requires a list, got {type(mylist).__name__} instead.")
    try:
        return {item[key_name]: item[value_name] for item in mylist}
    except KeyError:
        raise AnsibleFilterError(
            f"items2dict requires each dictionary in the list to contain the keys '{key_name}' and '{value_name}'"
        )
    except TypeError:
        raise AnsibleFilterError("items2dict requires a list of dictionaries")


# --- Logic and types -----------------------------------------------------------------------

_BOOL_TRUE = {"yes", "on", "true", "1"}
_BOOL_FALSE = {"no", "off", "false", "0"}


def to_bool(value):
    """yes/on/true/1 give True, no/off/false/0 give False (any case); anything else is value == 1."""
    if isinstance(value, str):
        check = value.lower()
    elif isinstance(value, int):
        check = str(value).lower()
    else:
        check = value
    try:
        if check in _BOOL_TRUE:
            return True
        if check in _BOOL_FALSE:
            return False
        return check == 1
    except TypeError:
        return False


def ternary(value, true_val, false_val, none_val=None):
    """true_val if value is truthy, else false_val (none_val when value is None and none_val is given)."""
    if value is None and none_val is not None:
        return none_val
    return true_val if value else false_val


def mandatory(a, msg=None):
    """Fail when the value is undefined (with msg, if given)."""
    if isinstance(a, Undefined):
        if msg is not None:
            raise AnsibleFilterError(str(msg))
        name = getattr(a, "_undefined_name", None)
        raise AnsibleFilterError(f"Mandatory variable {name!r} not defined." if name else "Mandatory variable not defined.")
    return a


def type_debug(obj):
    """The Python type name of the value."""
    return type(obj).__name__


def b64encode(string, encoding="utf-8", urlsafe=False):
    """Base64-encode text."""
    func = base64.urlsafe_b64encode if urlsafe else base64.b64encode
    return func(_text(string).encode(encoding)).decode("ascii")


def b64decode(string, encoding="utf-8", urlsafe=False):
    """Base64-decode to text."""
    func = base64.urlsafe_b64decode if urlsafe else base64.b64decode
    return func(_text(string).encode("utf-8")).decode(encoding)


# --- ipaddr subset -------------------------------------------------------------------------

IPADDR_QUERIES = ("address", "network", "netmask", "prefix", "broadcast")


def _ipaddr_one(value, query, version):
    try:
        iface = ipaddress.ip_interface(_text(value).strip())
    except ValueError:
        return False
    if version and iface.version != version:
        return False
    net = iface.network
    if query == "":
        return value
    if query == "address":
        if net.prefixlen == net.max_prefixlen or iface.ip != net.network_address:
            return str(iface.ip)
        return False
    if query == "network":
        return str(net.network_address)
    if query == "netmask":
        return str(net.netmask)
    if query == "prefix":
        return net.prefixlen
    if query == "broadcast":
        if iface.version == 4 and net.num_addresses > 2:
            return str(net.broadcast_address)
        return False
    raise AnsibleFilterError(
        f"ipaddr: the query '{query}' is not supported here. Supported: no query, "
        + ", ".join(f"'{q}'" for q in IPADDR_QUERIES)
        + ". The full filter is in the ansible.utils collection (needs netaddr)."
    )


def _ipaddr_filter(value, query, version):
    query = "" if query is None else str(query)
    if query and query not in IPADDR_QUERIES:
        _ipaddr_one("0.0.0.0", query, 0)  # raises the "not supported" error
    if isinstance(value, (list, tuple)):
        results = [_ipaddr_one(v, query, version) for v in value]
        return [r for r in results if r is not False]
    return _ipaddr_one(value, query, version)


def ipaddr(value, query=""):
    """Subset of ansible.utils.ipaddr: the value if it is an IP address or network (else False),
    or one of the queries 'address', 'network', 'netmask', 'prefix', 'broadcast'. Lists are filtered."""
    return _ipaddr_filter(value, query, 0)


def ipv4(value, query=""):
    """ipaddr, IPv4 only."""
    return _ipaddr_filter(value, query, 4)


def ipv6(value, query=""):
    """ipaddr, IPv6 only."""
    return _ipaddr_filter(value, query, 6)


# --- Tests ---------------------------------------------------------------------------------

def regex(value="", pattern="", ignorecase=False, multiline=False, match_type="search"):
    """True if the regex matches (match_type: 'search', 'match' or 'fullmatch')."""
    valid = ("search", "match", "fullmatch")
    if match_type not in valid:
        raise AnsibleFilterError(f"Invalid match_type specified. Expected one of: {', '.join(valid)}.")
    compiled = re.compile(pattern, _flags(ignorecase, multiline))
    return bool(getattr(compiled, match_type)(_text(value)))


def match(value, pattern="", ignorecase=False, multiline=False):
    """True if the regex matches at the start of the value (re.match)."""
    return regex(value, pattern, ignorecase, multiline, "match")


def search(value, pattern="", ignorecase=False, multiline=False):
    """True if the regex matches anywhere in the value (re.search)."""
    return regex(value, pattern, ignorecase, multiline, "search")


_CORE_FILTERS = {
    "to_json": to_json, "to_nice_json": to_nice_json, "from_json": from_json,
    "to_yaml": to_yaml, "to_nice_yaml": to_nice_yaml, "from_yaml": from_yaml,
    "regex_search": regex_search, "regex_findall": regex_findall,
    "regex_replace": regex_replace, "regex_escape": regex_escape,
    "combine": combine, "dict2items": dict2items, "items2dict": items2dict, "flatten": flatten,
    "ternary": ternary, "bool": to_bool, "b64encode": b64encode, "b64decode": b64decode,
    "mandatory": mandatory, "type_debug": type_debug,
}
_UTILS_FILTERS = {"ipaddr": ipaddr, "ipv4": ipv4, "ipv6": ipv6}

FILTERS = {
    **_CORE_FILTERS,
    **{f"ansible.builtin.{name}": f for name, f in _CORE_FILTERS.items()},
    **_UTILS_FILTERS,
    **{f"ansible.utils.{name}": f for name, f in _UTILS_FILTERS.items()},
}

_CORE_TESTS = {"match": match, "search": search, "regex": regex}
TESTS = {**_CORE_TESTS, **{f"ansible.builtin.{name}": f for name, f in _CORE_TESTS.items()}}
