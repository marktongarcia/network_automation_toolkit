# Handoff: J2 Renderer, Regex Tester and TextFSM Parser improvements

Written 2026-12-03, at commit `9a627aa` (all 275 tests passing). Everything under "Verified facts"
was tested in this venv or read from the source on that date, so do not re-research it. The one
open point is marked **(not verified)**.

## Status

Update this table at the end of each session (task done, commit hash, anything left over).

| Task | Area | Status |
| --- | --- | --- |
| 1 | J2: unknown filter or test returns an error, not a 500 | Done 2026-12-03 (not committed) |
| 2 | J2: speed and limits | Done 2026-12-03 (not committed) |
| 3 | J2: "Render as" selector, Python options, Python equivalent | Done 2026-12-03 (not committed) |
| 4 | J2: Ansible filters | Done 2026-12-03 (not committed) |
| 5 | J2: clearer errors, live Variables check | Done 2026-12-03 (not committed) |
| 6 | Regex: "Copy as" snippets, replacement hints | Done 2026-12-03 (not committed) |
| 7 | TextFSM: errors, zero-records hints, response size | Done 2026-12-03 (not committed) |
| 8 | Regex: cache `grep -V` | Done 2026-12-03 (not committed) |

All eight tasks were done in one session (409 tests passing). Differences from the plan:

- New code lives in [j2_tools.py](../j2_tools.py) and [ansible_filters.py](../ansible_filters.py);
  the NetBox helpers moved from `app.py` to `j2_tools.py`. Tests: `tests/test_j2_modes.py`,
  `test_ansible_filters.py`, `test_j2_frontend.py`, `test_regex_copy_as.py`,
  `test_textfsm_errors.py`.
- The page sends the extension checkboxes as `ext_do` / `ext_loopcontrols`; the server also accepts
  `extensions` as a list or a comma-separated string.
- Error messages start with `Line N:` in every mode (the NetBox test that expected
  `Template line N:` was updated).
- `/api/textfsm` no longer returns `records` (the page and tests build them from `headers` +
  `rows`).
- Extra: the sandbox also refuses `'x' * n` results over 10,000,000 items and `**` exponents over
  10,000, which would otherwise use all memory before the 5 MB output cap.
- Open: a loop that produces **no output** (for example two nested `range(100000)` loops) is not
  stopped by the output cap and can keep a server thread busy. A render time limit would need a
  subprocess or a per-iteration counter.

## How to use this document

Do **one task per session**, in order. Each task lists the files and lines to change, the approach,
and the tests that prove it works. Line numbers are from commit `9a627aa`: confirm them with
`grep -n` before editing, because earlier tasks shift them.

Starter prompt for each session:

> Read `docs/handoff-j2-regex-textfsm.md`. Do Task N only. Run the checks it lists. Do not commit
> or push until I say so.

## Project basics

- Flask app: [app.py](../app.py) (routes), helper modules [hover_trace.py](../hover_trace.py),
  [regex_engine.py](../regex_engine.py), [textfsm_tools.py](../textfsm_tools.py),
  [http_tools.py](../http_tools.py). The whole frontend is one file, [static/app.js](../static/app.js),
  plus [static/style.css](../static/style.css). Every tab is an entry in the `tools` array at the top
  of `app.js`; `init()` at the bottom wires each tab up.
- Tests: `.venv/bin/python -m pytest -q`. Some tests run `static/app.js` code with Node
  ([tests/test_regex_explain.py](../tests/test_regex_explain.py),
  [tests/test_http_payload_check.py](../tests/test_http_payload_check.py)): copy that pattern to test
  frontend logic.
- After JS edits: `node --check static/app.js`.
- Manual check in a browser: start a separate server (the user's own `./app.py` on port 5000 has
  no auto-reload):
  ```bash
  .venv/bin/python -c "from werkzeug.serving import make_server; from app import app; make_server('127.0.0.1', 5077, app, threaded=True).serve_forever()"
  ```
  Stop it by PID (`pgrep -af make_server`, then `kill <pid>`). Do **not** use `pkill -f` with a
  pattern that also matches your own shell's command line: it kills your shell.
- When done, tell the user to restart `./app.py` and hard-refresh (Ctrl+Shift+R).
- Commit style (only when the user asks): a title line naming the tab, then `- ` bullets saying what
  changed for the user, then the attribution line your harness gives you. See `git log -3`.
  Pushing over SSH is explained in the user's `~/.claude/CLAUDE.md` (find the agent socket that
  has the key).

## Priorities (from the user)

J2 templates are used **most from Python**, then Ansible, then NetBox. Python behaviour is the
default; Ansible and NetBox are options.

## Verified facts

**Jinja2 3.1.6 (installed; tested in this venv)**
- `Environment()` defaults: `trim_blocks=False`, `lstrip_blocks=False`, `keep_trailing_newline=False`,
  `undefined=Undefined` (renders empty), `autoescape=False`.
- `jinja2.sandbox.SandboxedEnvironment`: `range()` over `MAX_RANGE` (100000) items raises
  `OverflowError: Range too big...`; `''.__class__` raises `SecurityError`; `list.append` still works.
- Strict + chainable undefined, Ansible style:
  ```python
  class StrictChainableUndefined(ChainableUndefined, StrictUndefined):
      __slots__ = ()
  ```
  With it: `{{ a.b | default(1) }}` gives `1`, `{{ a.b.c | default('x') }}` gives `x`, `a.b is defined`
  is false, while `{{ a.b }}` and `{% for i in a.b %}` raise `UndefinedError: 'a' is undefined`.
- `template.generate()` yields output in chunks, so output can be capped (stop after 5 MB).
- An unknown filter raises `TemplateAssertionError` (a subclass of `TemplateSyntaxError`) when the
  template is **compiled**, with `.lineno` and `.message` (`No filter named 'to_nice_yaml'.`).
  `str(exc)` can include a stray `File "<introspection>", line 1`, so use `exc.message`.

**Ansible (read from docs.ansible.com and the ansible-core source on 2026-12-03)**
- `ansible.builtin.template` defaults: `trim_blocks: true`, `lstrip_blocks: false`,
  `newline_sequence: "\n"` (template module docs, and `plugins/action/template.py` on devel).
- Since Ansible 2.8, reading an attribute of an undefined value returns another undefined, so
  `{{ foo.bar.baz | default('DEFAULT') }}` works (playbook filters guide). Output of an undefined
  value is still an error.
- `jinja2_extensions` (`DEFAULT_JINJA2_EXTENSIONS`) defaults to `[]`, so no `do`/`loopcontrols`
  by default.
- Documented filters include `to_json`, `to_nice_json`, `to_yaml`, `to_nice_yaml`, `from_json`,
  `from_yaml`, `combine`, `dict2items`, `items2dict`, `flatten`, `zip`, `regex_search`,
  `regex_findall`, `regex_replace`, `regex_escape`, `ternary`, `bool`, `b64encode`, `b64decode`,
  `mandatory`, `type_debug`.
- Template module defaults (`plugins/action/template.py` and
  `plugins/doc_fragments/template_common.py`): `trim_blocks` True, `lstrip_blocks` False,
  `newline_sequence` `"\n"`, `output_encoding` `utf-8`.
- **Trailing newline:** Ansible does **not** set Jinja's `keep_trailing_newline` (it stays False).
  Instead `_internal/_templating/_engine.py` has `TemplateOptions.preserve_trailing_newlines = True`,
  and `_post_render_mutation` appends `newline_sequence * (newlines at end of source - newlines at
  end of result)`. For a whole template this gives the same output as `keep_trailing_newline=True`,
  so use that in Ansible mode, with a code comment naming `_post_render_mutation`.

**Ansible filter signatures (read from `plugins/filter/core.py` on devel, 2026-12-03)**

Mirror these in Task 4. `FilterModule.filters()` maps `dict2items` to
`dict_to_list_of_dict_key_value_elements`, `items2dict` to `list_of_dict_key_value_elements_to_dict`
and `bool` to `to_bool`.
- `to_json(a, **kwargs)`: plain `json.dumps(a, **kwargs)` (no indent, no sort).
- `to_nice_json(a, indent=4, sort_keys=True, **kwargs)`: drops any `separators` the caller gives and
  uses `(',', ': ')`.
- `to_yaml(a, default_flow_style=None, **kwargs)`: `yaml.dump(a, allow_unicode=True,
  default_flow_style=default_flow_style, **kwargs)`, so PyYAML's own defaults apply otherwise
  (`sort_keys=True`, `width=80`). PyYAML 6.0.2 is in this venv.
- `to_nice_yaml(a, indent=4, default_flow_style=False, **kwargs)`: calls `to_yaml`.
- `from_json(a, **kwargs)` is `json.loads`. `from_yaml(data)`: `None` gives `None`, a string is
  loaded, any other type is returned unchanged. Use `yaml.safe_load`.
- `regex_search(value, regex, *args, **kwargs)`: with no match it returns `None`. With no extra
  args it returns `match.group()`. Each extra arg must be `'\\N'` (group number) or `'\\g<name>'`;
  then it returns a **list** of those groups. Any other arg raises `Unknown argument`. Only the
  kwargs `ignorecase` and `multiline` are read; others are ignored silently.
- `regex_findall(value, regex, multiline=False, ignorecase=False)`: `re.findall`.
- `regex_replace(value='', pattern='', replacement='', ignorecase=False, multiline=False, count=0,
  mandatory_count=0)`: `re.subn`; when `mandatory_count` is set and differs from the number of
  substitutions, it raises an error.
- `regex_escape(string, re_type='python')`: `re.escape`; `'posix_basic'` escapes `[].[^$*\`,
  `'posix_extended'` escapes `^$.*+?[]|(){}\`; any other `re_type` raises `Invalid regex type (X)`.
- `to_bool` (`bool` filter): strings are lowercased; true is `yes`, `on`, `true`, `1`; false is `no`,
  `off`, `false`, `0`; ints and bools go through `str(value).lower()`. Any other value gives
  `value == 1` (so `"maybe"` gives `False`, with a deprecation warning in Ansible).
- `combine(*terms, recursive=False, list_merge='replace')`: any other keyword raises
  `'recursive' and 'list_merge' are the only valid keyword arguments`. No terms give `{}`; later
  dicts win. The `list_merge` values live in `ansible.utils.vars.merge_hash`, which was **not
  read**. **(not verified)** The Ansible docs list `replace`, `keep`, `append`, `prepend`,
  `append_rp`, `prepend_rp`: read `lib/ansible/utils/vars.py` (`def merge_hash`) before supporting
  anything beyond `replace`, or support only `replace` and say so in the error.
- `ternary(value, true_val, false_val, none_val=None)`: `none_val` when the value is `None` and
  `none_val` is given, else by truthiness.
- `mandatory(a, msg=None)`: raises `msg`, or `Mandatory variable ... not defined.`, when `a` is
  undefined.
- `type_debug(obj)`: the Python type name.
- `b64encode(string, encoding='utf-8', urlsafe=False)` and `b64decode(...)` (same arguments;
  `encoding` applies to the decoded text).
- `flatten(mylist, levels=None, skip_nulls=True)`: skips `None`, `'None'` and `'null'` when
  `skip_nulls`; `levels=None` flattens fully.
- `dict2items(mydict, key_name='key', value_name='value')` and
  `items2dict(mylist, key_name='key', value_name='value')`: a non-mapping or a missing key raises a
  type error.

**Bugs reproduced in this repo (the tasks below fix them)**
- `POST /api/jinja2` with template `{{ x | to_nice_yaml }}` (any unknown filter) returns **HTTP
  500**. In the page, the status line shows a JSON parse error and the output box keeps the
  **last good render**. NetBox mode returns 400, but with the `<introspection>` noise.
- `{% for i in range(3000000) %}x{% endfor %}` takes **69 s**: rendering takes 0.01 s, and
  `hover_trace.jinja_segments` takes the rest because `last[1] += text`
  ([hover_trace.py:72](../hover_trace.py)) copies the whole output for every piece (quadratic:
  300k lines take 0.9 s).
- In the default mode, `''.__class__.__mro__[1].__subclasses__()` works (no sandbox).
- Default-mode errors have no line number (`'foo' is undefined`), although the check box under the
  output shows the line from `inspect.probe_error`.
- Variables given as a JSON list give `...render() argument after ** must be a mapping, not list`.
- TextFSM: `-> Error` gives `Error: "msg". Rule Line: 5. Input Line: foo.` with no `error_line`;
  `State 'Detail' not found, referenced in state 'Start'` has no line; `Value IP \S+` (regex
  without parentheses) gives `Unknown option "IP" Line 2`; a template with an `EOF` state returns
  zero records with no explanation; 50,000 input lines produce an **11 MB** response.
- Regex replacement `$1` silently outputs `$1` (Python uses `\1`). A missing group in the
  replacement gives a raw `re.error: invalid group reference 2 at position 1`.

## Code map (J2)

- Backend: `jinja2_renderer()` in [app.py](../app.py) (around line 512). `default_environment()` is at
  line 490: `Environment(undefined=StrictUndefined, trim_blocks=True, lstrip_blocks=True)`.
  NetBox: `render_netbox_mode()`, `netbox_environment()`, `netbox_template_line()`, `NETBOX_APP_LABELS`
  (lines 450-487). The default mode builds a separate `lenient = Environment(trim_blocks=True,
  lstrip_blocks=True)` for the variables check.
- Each request does: parse variables → `hover_trace.inspect_template()` (a test render that records
  undefined values) → `hover_trace.variable_usage()` (another render) → the real render →
  `hover_trace.jinja_segments()` (a marked render for hover). The response holds
  `result, segments, inspect, usage, context`.
- `hover_trace.inspect_template` calls `meta.find_undeclared_variables(ast)` at line 176 and
  `variable_usage` does the same at line 385; both are **outside any try**, which causes the 500.
- Frontend:
  - `j2FallbackVars` and `j2NetboxSample` (app.js line 164 and 169): sample data.
  - J2 hover and check box: `attachHoverFeatures()` (line 1725). `varsOverlay` (line 1787) marks used
    and unused variables in the Variables box. `toolResultHooks.jinja2` (line 1934) draws the output
    with `segments`; when `segments` is null, the plain output stays.
  - Line 1869 reads `inputs.netbox_mode.checked`.
  - `j2SampleVars()` (line 3148) and `attachNetboxControls()` (line 3152) hold the NetBox checkbox
    and the "replace your edits?" confirm. They are called from `init()` (around line 4471), **before**
    `attachAutoPreview()`. Auto preview only listens to inputs that exist in `inputs` when it is
    attached, and `collectPayload()` sends every `inputs` entry (a checkbox as true/false).
  - The J2 cheatsheet rows are at line 2738; the "Where it's used" text is at line 2476.
- Reusable from the HTTP Payload Tester (same file):
  - `locateJsonError()` and `checkJsonPayload()` (around line 3618): live JSON check with line,
    column and cause.
  - `attachOverlay()`, `rangesToHtml()` and `attachTextareaHover()`: mark text in a textarea.
  - `copyWithFeedback(btn, text)`: Copy button.
  - The `.http-curl*` and `.http-notes` CSS: the "curl equivalent" box design.
- Tests: [tests/test_app.py](../tests/test_app.py) lines 118-185 (default and NetBox mode) and
  lines 305-400 (segments, variables check, reference). They send `netbox_mode=True`: **keep that
  working**.

## Code map (Regex)

- Route: `regex_tester()` in [app.py](../app.py) (line 754). Payload: `pattern`, `text`, `flags`
  (letters from `imsx`), `replace_enabled`, `replacement`, `portability`. A pattern error returns
  400 with `Pattern error: ...`; a replacement error currently falls into the generic
  `except Exception` branch (that is the raw `invalid group reference` message Task 6 fixes).
- Engine: [regex_engine.py](../regex_engine.py). `analyze()` (line 79) compiles in-process for quick
  syntax errors, then runs `_analyze()` (line 43) in a subprocess with a 2 s timeout;
  `_analyze` does the `subn` for the replacement. `FLAG_MAP` (line 27) maps flag letters.
  `portability()` (line 285) uses `_grep_binary()` (252), `_grep_version()` (256, Task 8) and
  `_run_grep()` (264).
- Frontend (all in `init()`, the `if (tool.id === 'regex')` block from line 4563): pattern input,
  match highlight layer and hover, `portabilityBox` (line 4642, drawn by
  `renderRegexPortability()`, line 620), `toolResultHooks.regex` (line 4662), flags input (4696),
  replace toggle and input (4739-4749, registered as `inputs.replace_enabled` and
  `inputs.replacement`), and the explanation from `explainRegex()` (line 693, called at 4797).
  Auto preview settings: line 3210. Put the "Copy as" box (Task 6) next to `portabilityBox`.
- Quick reference: `createRegexCheatsheet()` (line 463), rows checked by
  [tests/test_regex_cheatsheet.py](../tests/test_regex_cheatsheet.py). "Where it's used": line 2491.
- `shellQuote()` (line 3885) comes from the HTTP tester.

## Code map (TextFSM)

- Route: `textfsm_parser()` in [app.py](../app.py) (line 230). Template errors (line 241) return
  `error_line` from `textfsm_tools.error_line()`; parse errors (line 246, Task 7) return only
  `error` and `template_info`. Success returns `headers`, `rows`, `records`, `trace`,
  `template_info`, `check`.
- Tracer: `TracingTextFSM` in [hover_trace.py](../hover_trace.py) (line 100). `self.trace` (one
  entry per matched input line: `line`, `rule_line`, `state`, `values`, `record`) and
  `self.dropped` (records lost to an empty `Required` Value, capped at 50).
- Helpers: [textfsm_tools.py](../textfsm_tools.py). `error_line()` (line 18) reads `Line:? N` from a
  message; `template_info()` (23); `template_check()` (43) returns `unused_values`,
  `unreachable_states`, `unmatched_rules`, `dropped_records` (add `no_records` here, Task 7).
- Frontend: TextFSM hover and check box in `attachHoverFeatures()` (from line 1979); results table
  uses `data.rows` (line 2166); `toolResultHooks.textfsm` (line 2266) reads `data.trace`;
  `formatAutoPreviewOutput()` (line 3224) reads `data.records` (lines 3247-3248). The `EOF` hover
  text is at line 1643 and the cheatsheet rows start at line 2706.
- There is no TextFSM test file yet: add tests to `tests/test_app.py` or a new
  `tests/test_textfsm.py`.

---

## Task 1: J2 — an unknown filter or test returns an error, not a 500

1. In `jinja2_renderer()` (both modes), compile first: `template = env.from_string(template_text)`
   inside `try/except TemplateSyntaxError as exc` (this also catches `TemplateAssertionError`).
   Return `{"ok": False, "error": f"Line {exc.lineno}: {exc.message}", "error_line": exc.lineno}`
   with status 400, before any inspection.
2. As a second safety net, wrap `meta.find_undeclared_variables` in `hover_trace.inspect_template`
   and `hover_trace.variable_usage` in `try/except Exception` (return `None` / skip).
3. NetBox mode: use `exc.message` for `TemplateSyntaxError`, so the `File "<introspection>"` text is
   gone.
4. Frontend: the output box must not keep a stale render when a request fails. In
   `attachAutoPreview()` (`catch (err)` branch), also call `showOutput(outputEl, \`Preview failed:
   ${err}\`, true)`. Check that `runTool()` already does this.

Tests (add to `tests/test_app.py`): `{{ x | to_nice_yaml }}` → 400, `ok` false,
`"to_nice_yaml"` and `"Line 1"` in the error, in both modes, and no `<introspection>`. The same for an
unknown test (`{% if x is ip %}`). A broken template on line 3 reports `error_line == 3`.

## Task 2: J2 — speed and limits

1. **Quadratic fix** in `hover_trace.jinja_segments` (`add()`, line 66-74): keep each segment's text
   as a list of parts and `"".join` once at the end. Do the same in `_emit` if it concatenates.
2. **Sandbox in every mode:** build the default and the lenient environments with
   `SandboxedEnvironment` (same options as now). NetBox already does this.
3. **Output cap:** render with `template.generate()`, counting characters. Above 5,000,000, stop and
   return 400 with: `Output is larger than 5 MB, so rendering was stopped. Check loops and range() calls.`
   When the cap is hit, skip `inspect_template`, `variable_usage` and `jinja_segments`. They render
   the template again.
4. Skip `jinja_segments` (return `segments: None`) when the output is over 1 MB. The page then shows
   plain text without hover.
5. Order inside `jinja2_renderer()`: parse variables → compile (Task 1) → capped render → the
   checks. On a render error (not the cap), still run `inspect_template`, because the check box needs
   `probe_error`.

Tests: `{% for i in range(100001) %}{% endfor %}` → `ok` false with "Range too big".
`''.__class__` → `ok` false with "unsafe". A template that writes 6 MB (for example
`{% for i in range(100000) %}{{ 'x' * 60 }}{% endfor %}`) → the 5 MB message. A template that writes
1,000,000 characters through 100,000 loop iterations succeeds in under 5 s (it was quadratic).
Existing tests still pass.

## Task 3: J2 — "Render as" selector, Python options and Python equivalent

**Backend** (new module `j2_tools.py`; keep `app.py` thin):
- New payload field `render_mode`: `"python"` (default), `"ansible"` or `"netbox"`. The old
  `netbox_mode` true values (`True, "true", "on", "1"`) still mean `netbox`.
- Python options (payload fields, used only in Python mode):
  - `trim_blocks` (default `true`), `lstrip_blocks` (default `true`), `keep_trailing_newline`
    (default `false`). These defaults keep today's behaviour.
  - `undefined`: `"strict"` (default, `StrictUndefined`), `"default"` (`Undefined`) or
    `"chainable"` (`ChainableUndefined`).
  - `extensions`: a list taken only from `["do", "loopcontrols"]`, mapped to `jinja2.ext.do` and
    `jinja2.ext.loopcontrols`.
- Ansible mode: `trim_blocks=True`, `lstrip_blocks=False`, `keep_trailing_newline=True` (matches
  Ansible's `preserve_trailing_newlines`; see "Verified facts"), `undefined=StrictChainableUndefined`,
  no extensions, plus the filters from Task 4 (until Task 4 is done, none).
- NetBox mode: unchanged (`render_netbox_mode`).
- One function builds the environment for every use (render, lenient check, segments):
  `build_environment(mode, options, lenient=False)`. All environments are `SandboxedEnvironment`
  (Task 2).
- Return `"render_mode"` and the options used in the response.

**Frontend:**
- Replace the NetBox checkbox (`attachNetboxControls`) with a row: `Render as [Python (Jinja2) ▾ |
  Ansible | NetBox]`, registered as `inputs.render_mode` (a `<select>`).
- Switching to NetBox loads the NetBox sample; switching away restores the default sample. Keep
  the existing `isPristine()` + `confirm()` logic.
- Update every `inputs.netbox_mode` use (lines 1869 and 3149) to
  `inputs.render_mode.value === 'netbox'`.
- Python options row, shown only in Python mode:
  - checkboxes `trim_blocks`, `lstrip_blocks`, `keep_trailing_newline`, `do`, `loopcontrols`
  - a select for `undefined`
  - Register them in `inputs` before `attachAutoPreview()` runs. Send `extensions` as a
    comma-separated string or build it in a payload hook, and accept both on the server.
- **Python equivalent** box (copy the `.http-curl` design and use `copyWithFeedback`), updated on
  every option change. List only non-default arguments, for example:
  ```python
  from jinja2 import Environment, StrictUndefined

  env = Environment(
      trim_blocks=True,
      lstrip_blocks=True,
      undefined=StrictUndefined,
  )
  output = env.from_string(template_text).render(**variables)
  ```
  Add a note under it: `range() over 100,000 items is refused here (sandbox); a plain Environment
  in your script allows it.`
- In Ansible mode, show instead: `ansible.builtin.template` renders with `trim_blocks: true`,
  `lstrip_blocks: false`, and `foo.bar | default(x)` works when `foo` is missing. In NetBox mode,
  keep today's hint text.
- Update the J2 cheatsheet rows and "Where it's used" (Python first), and the README "J2 Renderer:
  NetBox Mode" section (rename it to cover the three modes).

Tests:
- Python mode with `lstrip_blocks=false` gives `interface X\n    shutdown\n  !` for
  `interface X\n  {% if y %}\n  shutdown\n  {% endif %}\n!` and `y=true`. With `true`, it gives
  `interface X\n  shutdown\n!`.
- `undefined="default"` renders a missing value empty; `"strict"` errors.
- The `do` extension: `{% set l = [] %}{% do l.append(1) %}{{ l }}` gives `[1]`, and without it, an
  "unknown tag" error.
- Ansible mode: `{{ a.b | default(1) }}` gives `1`, and `{{ a.b }}` errors.
- `netbox_mode=True` still works (existing tests).
- Add a Node test (pattern of `tests/test_http_payload_check.py`) that the Python-equivalent
  snippet, run with real Python on the same template and variables, gives the same output as the
  endpoint.

## Task 4: J2 — Ansible filters (new module `ansible_filters.py`)

Use the standard library plus PyYAML (already installed; no `netaddr`, no `ansible-core`). Mirror
the signatures and defaults listed under "Ansible filter signatures" in "Verified facts".
- `to_json`, `to_nice_json`, `to_yaml`, `to_nice_yaml`, `from_json`, `from_yaml`
- `regex_search`, `regex_findall`, `regex_replace`, `regex_escape`
- `combine` (with `recursive`), `dict2items`, `items2dict`, `flatten`
- `ternary`, `bool`, `b64encode`, `b64decode`, `mandatory`, `type_debug`
- Ansible tests if cheap: `match`, `search`, `regex`
- `ipaddr` family, a documented **subset** using the `ipaddress` module: `ipaddr` with no argument
  (the value if it is a valid address/network, else `False`), `'address'`, `'network'`, `'netmask'`,
  `'prefix'`, `'broadcast'`, plus `ipv4`/`ipv6`. Reference:
  `https://docs.ansible.com/ansible/latest/collections/ansible/utils/docsite/filters_ipaddr.html`.
  An unsupported query raises a clear error naming the supported ones.
- Register them only in Ansible mode. In Python mode, an unknown filter's error adds: `Jinja2 has no
  filter named 'X'. In Python, register it with env.filters['X'] = your_function. If it is an Ansible
  filter, choose Render as: Ansible.` Show a similar, mode-specific hint in NetBox mode.
- Hover help: `/api/jinja2/reference` (`hover_trace.jinja_reference`) lists filters from an env.
  Include the Ansible filters (marked "Ansible") so hovering them works.

Tests: one test per filter, using a known input and output, with the expected values taken from
the signatures above and the ipaddr docs. Include: `to_nice_json` sorts keys with indent 4;
`regex_search` with no match; `regex_search('(\d+)', '\\1')` returns a list; `bool('maybe')` is
`False`; `combine` with an unknown keyword errors.

## Task 5: J2 — clearer errors and a live check of the Variables box

- Every error message starts with `Line N:` when the line is known (generalise
  `netbox_template_line()` to all modes) and the response has `error_line`.
- Variables that are not a mapping (a list or a scalar): `Variables must be key: value pairs at the
  top level; got a list.` in every mode.
- Variables parse errors: prefix `Variables (json):` / `Variables (yaml):`, and return
  `variables_error: {line, col, message}`. For YAML, use `exc.problem_mark.line + 1` and
  `.column + 1`.
- Frontend, JSON format: run `checkJsonPayload()` live on the Variables box (no server call), mark
  the spot with `rangesToHtml(... 'ov-error')` through the existing `varsOverlay`, and show the
  message under the box. When the variables are valid again, go back to the used/unused marks.
  YAML format: mark from `variables_error` after each preview.

Tests: a list of variables gives the new message; a broken YAML variables box gives
`variables_error.line`; a Node test that the Variables check marks `{"a": 1,}` at line 1, column 8.

---

## Task 6: Regex — "Copy as" snippets and replacement hints

- Under the pattern, add a "Copy as" box (same design as the curl box) with, in this order:
  1. **Python:** `re.findall(r'...', text, re.M)` (or `re.sub` when Replace is on). Use a raw
     string unless the pattern contains `'` or ends with an odd number of backslashes; then use
     a normal string with escapes. Flags map to `re.I | re.M | re.S | re.X`.
  2. **Ansible:** `"{{ text | regex_search('...') }}"` / `regex_replace`. Escaping that works: put
     the regex in a **double-quoted Jinja string** (escape `\` as `\\` and `"` as `\"`), and wrap
     the whole expression in a **single-quoted YAML scalar** (double any `'`):
     `msg: '{{ text | regex_search("Gi\\d+") }}'`. Flags: `ignorecase=true`, `multiline=true`.
     `regex_search` ignores any other flag, so for `s` and `x` put `(?s)` / `(?x)` at the start of
     the pattern. Note under the box that `regex_search` returns the first match only (use
     `regex_findall` for all) and gives `None` when nothing matches.
  3. **TextFSM:** `Value NAME (pattern)` (warn when the pattern has its own capturing groups:
     TextFSM Values should use `(?:...)` inside).
  4. **grep:** `grep -E '...'` (or `-P` when the portability check says only PCRE works), quoted
     with `shellQuote()` from the HTTP tester.
- Replacement: when it contains `$1`/`$2`, add the hint `Python uses \1 or \g<1>, not $1`. Turn
  `invalid group reference N` into `Replacement: group N does not exist (the pattern has K groups).`
- Tests: Node builds each snippet. Python then checks that the Python snippet compiles to the
  same pattern; that the Ansible YAML, loaded with `yaml.safe_load` and rendered through the
  Task 4 `regex_search`, uses the same regex; and that the grep command runs in bash
  (`shutil.which('grep')`).

## Task 7: TextFSM — errors, zero-records hints and response size

- `-> Error` failures: parse `Rule Line: (\d+)` into `error_line`, and the input line from
  `Input Line: (.*)` (or from the length of `parser.trace`), so the page can jump to the rule and
  highlight the input line. The route is in `app.py` around lines 229-256. The parse-error branch
  is at line 246.
- `State 'X' not found`: find the rule line that has `-> X` and return it as `error_line`.
- `Unknown option "NAME"` on a `Value` line whose regex has no parentheses: add `Value lines look
  like: Value [Options] NAME (regex) — the regex must be inside ( ).`
- Zero records: add to `template_check` a `no_records` hint when `records` is empty. Say why: no
  rule has `Record`, or an `EOF` state is defined (which turns off the automatic record at the end),
  or a `Required` Value was empty (`dropped_records`). Show it in the check box.
- Response size: the frontend uses `data.rows` (app.js line 2166) and `data.records`
  (`formatAutoPreviewOutput`). Send only `rows` and build `records` in the browser. Cap `trace`
  at 20,000 input lines, with a `trace_truncated` flag, and say in the page that hover stops after
  that.

Tests: each message above, and that 50,000 input lines give a response under 4 MB.

## Task 8: Regex — small speed-up

`regex_engine._grep_version()` runs `grep -V` on every request: cache it with
`functools.lru_cache(maxsize=4)`. Test: two calls run the process once (monkeypatch
`subprocess.run`).

## Gotchas (learned the hard way)

- Editing `static/app.js` through a Python heredoc mangles `\"` and `\u` escapes. Use the Edit tool,
  and run `node --check static/app.js` after each change.
- `attachAutoPreview()` only listens to inputs registered before it runs.
- `runTool()` checks `toolRunners[tool.id]` first (the HTTP tester uses it). The J2 tab goes through
  the normal path: plain output first, then `toolResultHooks.jinja2` redraws it with `segments`.
- `inspect_template` deliberately renders with a lenient undefined so it lists every problem, not
  just the first. Keep that in every mode.
- In Claude's sandboxed shell, connecting to a closed local port can time out instead of being
  refused. That comes from the sandbox, not from the code.
