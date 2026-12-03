"""
J2 Renderer helpers: render modes, environments, a size-capped render and error messages.

Render modes:
- python (default): jinja2 in a Python script. Options: trim_blocks, lstrip_blocks,
  keep_trailing_newline, undefined (strict/default/chainable), extensions (do, loopcontrols).
- ansible: the ansible.builtin.template module (trim_blocks on, lstrip_blocks off, the template's
  trailing newline kept, foo.bar | default(x) works when foo is missing) with ansible_filters.
- netbox: NetBox 4.7.4 config templates (see render_netbox_mode in app.py).

Every environment is sandboxed, so a template cannot reach Python internals and range() is
capped at 100,000 items. Python's own Environment allows both; the page says so.
"""
import json
import operator
import re
import traceback

import yaml
from jinja2 import (BaseLoader, ChainableUndefined, StrictUndefined, TemplateSyntaxError,
                    Undefined)
from jinja2.sandbox import SandboxedEnvironment

import ansible_filters

MODES = ("python", "ansible", "netbox")
MAX_OUTPUT = 5_000_000  # characters; rendering stops above this
MAX_SEGMENTS_OUTPUT = 1_000_000  # above this, no hover mapping (it renders the template again)
MAX_REPEAT = 10_000_000  # 'x' * n and [..] * n results larger than this are refused

UNDEFINED_CHOICES = {"strict": StrictUndefined, "default": Undefined, "chainable": ChainableUndefined}
EXTENSIONS = {"do": "jinja2.ext.do", "loopcontrols": "jinja2.ext.loopcontrols"}
PYTHON_DEFAULTS = {
    "trim_blocks": True,
    "lstrip_blocks": True,
    "keep_trailing_newline": False,
    "undefined": "strict",
    "extensions": [],
}

NETBOX_APP_LABELS = {
    "circuits", "core", "dcim", "extras", "ipam", "tenancy", "users", "virtualization", "vpn", "wireless",
}
NETBOX_NAMES = NETBOX_APP_LABELS | {"device", "virtualmachine"}


class StrictChainableUndefined(ChainableUndefined, StrictUndefined):
    """Ansible's undefined: a.b on a missing a is still undefined (so | default works),
    but printing or looping over it is an error."""
    __slots__ = ()


class OutputTooLarge(Exception):
    pass


class VariablesError(ValueError):
    """Variables could not be parsed or are not a mapping. .location is {line, col, message} or None."""

    def __init__(self, message, location=None):
        super().__init__(message)
        self.location = location


class ToolSandbox(SandboxedEnvironment):
    """SandboxedEnvironment that also refuses huge 'x' * n repeats and huge powers, which
    would otherwise use all the server's memory or CPU before the output cap is reached."""

    intercepted_binops = frozenset(["*", "**"])

    def call_binop(self, context, operator_name, left, right):
        if operator_name == "*":
            for seq, n in ((left, right), (right, left)):
                if isinstance(seq, (str, list, tuple)) and isinstance(n, int) and len(seq) * n > MAX_REPEAT:
                    raise OverflowError(f"Repeat too big: the result would have more than {MAX_REPEAT:,} items.")
            return operator.mul(left, right)
        if operator_name == "**":
            if isinstance(left, int) and isinstance(right, int) and abs(left) > 1 and right > 10_000:
                raise OverflowError("Power too big: the exponent is limited to 10,000 here.")
            return operator.pow(left, right)
        return super().call_binop(context, operator_name, left, right)


def netbox_env_filter(name):
    """Stand-in for NetBox's `env` filter: no JINJA_ENVIRONMENT_PARAMS are allowed here, so it returns None."""
    return None


# --- Payload -------------------------------------------------------------------------------

def _truthy(value):
    return value in (True, "true", "True", "on", "1", 1)


def read_mode(payload):
    mode = str(payload.get("render_mode") or "").lower()
    if mode in MODES:
        return mode
    if _truthy(payload.get("netbox_mode")):
        return "netbox"
    return "python"


def read_options(payload):
    """Python-mode options from the payload, with defaults that keep the old behaviour."""
    options = dict(PYTHON_DEFAULTS)
    for key in ("trim_blocks", "lstrip_blocks", "keep_trailing_newline"):
        if key in payload and payload[key] is not None:
            value = payload[key]
            options[key] = value if isinstance(value, bool) else _truthy(value)
    undefined = str(payload.get("undefined") or "strict").lower()
    options["undefined"] = undefined if undefined in UNDEFINED_CHOICES else "strict"
    raw = payload.get("extensions") or []
    if isinstance(raw, str):
        raw = raw.split(",")
    names = [str(x).strip() for x in raw if isinstance(x, (str, int))]
    # The page sends one checkbox per extension: ext_do, ext_loopcontrols.
    names += [name for name in EXTENSIONS if _truthy(payload.get(f"ext_{name}"))]
    options["extensions"] = [name for name in EXTENSIONS if name in names]
    return options


# --- Environments --------------------------------------------------------------------------

def build_environment(mode, options=None, lenient=False):
    """
    The environment for a render mode. lenient=True gives the same settings with an undefined
    that renders empty (chainable where the mode is), for the variables check, which must list
    every problem instead of stopping at the first.
    """
    options = options or PYTHON_DEFAULTS
    if mode == "netbox":
        env = ToolSandbox(loader=BaseLoader())
        env.filters["env"] = netbox_env_filter
        return env
    if mode == "ansible":
        # Ansible does not set keep_trailing_newline; it puts the template's trailing newlines
        # back after rendering (TemplateOptions.preserve_trailing_newlines and
        # _post_render_mutation in ansible/_internal/_templating/_engine.py). For a whole
        # template that gives the same output as keep_trailing_newline=True.
        env = ToolSandbox(
            trim_blocks=True,
            lstrip_blocks=False,
            keep_trailing_newline=True,
            undefined=ChainableUndefined if lenient else StrictChainableUndefined,
        )
        env.filters.update(ansible_filters.FILTERS)
        env.tests.update(ansible_filters.TESTS)
        return env
    undefined = UNDEFINED_CHOICES[options["undefined"]]
    if lenient:
        undefined = ChainableUndefined if issubclass(undefined, ChainableUndefined) else Undefined
    return ToolSandbox(
        trim_blocks=options["trim_blocks"],
        lstrip_blocks=options["lstrip_blocks"],
        keep_trailing_newline=options["keep_trailing_newline"],
        undefined=undefined,
        extensions=[EXTENSIONS[name] for name in options["extensions"]],
    )


def postprocess(mode):
    """NetBox turns CRLF into LF after rendering."""
    if mode == "netbox":
        return lambda out: out.replace("\r\n", "\n")
    return None


def render_capped(template, variables, limit=MAX_OUTPUT):
    """Render in chunks and stop once the output passes `limit` characters."""
    parts = []
    size = 0
    for chunk in template.generate(**variables):
        size += len(chunk)
        if size > limit:
            raise OutputTooLarge(
                f"Output is larger than {limit // 1_000_000} MB, so rendering was stopped. "
                "Check loops and range() calls."
            )
        parts.append(chunk)
    return "".join(parts)


# --- Variables -----------------------------------------------------------------------------

def parse_variables(fmt, text):
    """Parse the Variables box. Raises VariablesError with a line/column when known."""
    fmt = (fmt or "json").lower()
    label = "yaml" if fmt in ("yaml", "yml") else fmt
    try:
        if fmt == "json":
            variables = json.loads(text) if text.strip() else {}
        elif fmt in ("yaml", "yml"):
            variables = yaml.safe_load(text)
        else:
            raise VariablesError(f"Variables: unsupported format '{fmt}'.")
    except json.JSONDecodeError as exc:
        raise VariablesError(f"Variables ({label}): line {exc.lineno}, column {exc.colno}: {exc.msg}",
                             {"line": exc.lineno, "col": exc.colno, "message": exc.msg})
    except yaml.YAMLError as exc:
        mark = getattr(exc, "problem_mark", None)
        problem = getattr(exc, "problem", None) or str(exc)
        if mark is not None:
            location = {"line": mark.line + 1, "col": mark.column + 1, "message": problem}
            raise VariablesError(f"Variables ({label}): line {mark.line + 1}, column {mark.column + 1}: {problem}",
                                 location)
        raise VariablesError(f"Variables ({label}): {problem}")
    if variables is None:
        return {}
    if not isinstance(variables, dict):
        kind = {list: "a list", str: "a string", int: "a number", float: "a number", bool: "true/false"}.get(
            type(variables), type(variables).__name__)
        raise VariablesError(f"Variables must be key: value pairs at the top level; got {kind}.")
    return variables


# --- Errors --------------------------------------------------------------------------------

def template_line(exc):
    """The template line of a Jinja2 error, or None."""
    if isinstance(exc, TemplateSyntaxError):
        return exc.lineno
    lines = [f.lineno for f in traceback.extract_tb(exc.__traceback__) if f.filename == "<template>"]
    return lines[-1] if lines else None


def _unknown_hint(mode, kind, name, options):
    if kind == "tag":
        ext = {"do": "do", "break": "loopcontrols", "continue": "loopcontrols"}.get(name)
        if ext and mode == "python":
            return f"{{% {name} %}} needs the '{ext}' extension: tick '{ext}' in the Python options."
        if ext and mode == "ansible":
            return f"Ansible does not enable the '{ext}' extension by default (jinja2_extensions in ansible.cfg)."
        if ext and mode == "netbox":
            return f"NetBox does not enable the '{ext}' extension."
        return ""
    plural = "filters" if kind == "filter" else "tests"
    if mode == "python":
        return (f"Jinja2 has no {kind} named '{name}'. In Python, register it with "
                f"env.{plural}['{name}'] = your_function. If it is an Ansible {kind}, choose Render as: Ansible.")
    if mode == "ansible":
        return (f"'{name}' is not a Jinja2 {kind} and not in this tool's Ansible subset "
                "(ansible.builtin core filters and an ipaddr subset). It may come from a collection "
                "such as ansible.utils or ansible.netcommon that is not emulated here.")
    return (f"NetBox has no {kind} named '{name}'. NetBox only has Jinja2's built-in {plural} plus its own; "
            "Ansible filters are not available there.")


def error_message(exc, mode, options=None):
    """'Line N: ...' text for a compile or render error, with a hint when one helps."""
    line = template_line(exc)
    if isinstance(exc, TemplateSyntaxError):
        text = exc.message or str(exc)
    else:
        text = f"{type(exc).__name__}: {exc}"
    hint = ""
    m = re.search(r"No (filter|test) named '([^']+)'", text)
    if m:
        hint = _unknown_hint(mode, m.group(1), m.group(2), options)
    m = re.search(r"Encountered unknown tag '(\w+)'", text)
    if m:
        hint = _unknown_hint(mode, "tag", m.group(1), options)
    if mode == "netbox":
        label = re.search(r"'(\w+)' is undefined", text)
        if label and label.group(1) in NETBOX_APP_LABELS:
            hint = (
                f"'{label.group(1)}' is a NetBox model namespace (e.g. ipam.Prefix.objects...). "
                "The template queries the NetBox database, which is not available here. "
                "Pass the data in as variables instead, or test this template inside NetBox."
            )
    message = f"Line {line}: {text}" if line else text
    if hint:
        message += f"\n\nHint: {hint}"
    return message, line
