# Network Automation Toolkit

A fast, local-first web toolkit for network engineers to parse, validate, transform, and test data in one place.

Built for day-to-day workflows like CLI parsing, XML/JSON querying, template rendering, and quick Python experimentation.

## Why This Project

When you are troubleshooting automation logic, you often need multiple tools open at once: parser playgrounds, JSON query testers, schema validators, and quick Python scratchpads. This project brings those utilities into a single local app with practical defaults and ready-to-run examples.

## Feature Set

- `J2 Renderer` (Jinja2 template rendering, with an optional NetBox mode, a variables check that finds typos and unused variables, and hover help on variables, filters and block tags)
- `Regex Tester` (Python `re`, with a token-by-token explanation, hover highlighting on the pattern, flags, named groups, replace preview, and a portability check for `grep -E`/`grep -P` and Cisco IOS/IOS-XE)
- `TextFSM Parser` for structured extraction from CLI output: load any template from the ntc-templates library by platform and command (abbreviations like `sh ip int br` work), results as a table, a template check (unused Values, unreachable states, rules that never matched, records dropped by `Required`), and two-way hover between template, input and results
- `Data Format Converter` (`JSON <-> XML <-> YAML`)
- `JMESPath Validator` for JSON filtering and selection
- `Python Playground` with session state and terminal-style prompt
- `TTP Parser` for semi-structured text parsing
- `XPath Tester` for XML/NETCONF queries
- `JSON Schema Validator` for payload contract checks
- `Data Model Workbench` to infer JSON Schema/Pydantic models and validate payloads
- `Base64 Utility`
- `HTTP Payload Tester` to trigger a webhook or API URL with an optional JSON payload: the payload is
  checked as you type, and a matching curl command with notes updates live
- Theme selector with `Sand`, `Solarized`, `Light`, and `Dark` palettes (saved in browser)
- `Ctrl+Enter` runs the current tool, a `Copy` button on every output, searchable cheatsheets, and the last-used tab is remembered
- Hover tooltips: J2 output highlights text that came from a variable and shows the exact `{{ expression }}` and template line; the Variables box marks keys the template uses or never uses; TextFSM input shows the matching rule and captured Values; JSON Schema underlines every error in the data; JMESPath and XPath data show the path to the hovered value

## Python Playground Highlights

- Interactive session with persistent state
- Variables available in session:
  - `value` (alias of `var1`)
  - `var1`, `var2`, `var3`
- `Check Vars` detects type and warns when input falls back to plain string
- `Code Pad` for multiline blocks (functions, loops, imports)
- Prompt for quick one-liners
- `Load Code Pad`, `Clear Screen`, and session controls

## Data Model Workbench Highlights

- Generate a first-pass model from real sample payloads (`json_schema` or `pydantic`)
- Validate new payloads against inferred schema before they reach automation code
- Catch data drift early (missing fields, type mismatches, structural changes)
- Speed up model design when integrating new APIs, telemetry, or inventory sources

## Regex Tester: Which Engine?

Matches and highlights come from Python's `re` module, which is also what Ansible (`regex_search`,
`regex_replace`), TextFSM, TTP and Netmiko use. Under the text, a portability check shows whether the
same pattern works in:

- `grep -P` and `grep -E` / `sed -E` / `awk`: tested with the real `grep` when it is installed
- Cisco IOS/IOS-XE (`| include`, `show ip bgp regexp`, AS-path and community lists): rule-based, with
  hints such as `\d` -> `[0-9]` and what `_` means in BGP regexes

Each pattern runs in a separate process with a 2-second limit, so a runaway pattern such as `(a+)+$`
is stopped instead of hanging the app.

## J2 Renderer: NetBox Mode

The **NetBox mode** checkbox in the J2 Renderer is off by default; with it off, the renderer works as before.

Ticking it:

- loads a NetBox-style sample: a device with interfaces, IP addresses, VLANs and prefixes, shaped like
  NetBox REST API data (`/api/dcim/...`, `/api/ipam/...`), in JSON or YAML
- renders the way a NetBox 4.7.4 config template does with no `environment_params`: sandboxed,
  autoescape off, no `trim_blocks`/`lstrip_blocks`, missing variables render empty (`Undefined`, not
  `StrictUndefined`), a stub `env` filter, CRLF converted to LF
- shows the template line number in errors

If you have edited the template or variables, you are asked before they are replaced. NetBox models
(`dcim.Device`, `ipam.Prefix`, ...) are not available, so templates must read their data from variables.

## HTTP Payload Tester

Send one request (POST, GET, PUT, PATCH, DELETE, HEAD or OPTIONS) to a webhook or API URL, for example
an Event-Driven Ansible webhook source, an AWX job template, or a Slack or Teams alert channel.

- **Payload check as you type.** An empty box sends no body. Invalid JSON shows the line, the column
  and the cause (trailing comma, single or curly quotes, `True`/`None`, unquoted names, a missing
  comma, ...), marks the spot in the text, and disables Send. `Format` and `Minify` keep numbers and
  keys exactly as typed.
- **curl equivalent, live.** The command is rebuilt on every change. Notes explain what it does: the
  added `Content-Type: application/json`, `-X GET` when a GET carries a body, how `'` is quoted for
  bash, `-k`, and an `Authorization` header sent over plain `http://`. The command sends the same
  bytes as Send (checked in the tests).
- **The request is sent by the toolkit's server**, not the browser, so CORS does not block it. Redirects
  are not followed (like curl without `-L`). The response shows its status, time, headers and body.
  Bodies over 1 MB are cut off.
- **Built-in echo receiver.** The default URL is `/api/http-echo` on the toolkit itself, which answers
  with the method, headers and body it received. Add `?status=500` to get an error response.

Headers go one per line as `Name: value`; a line starting with `#` is skipped. Proxies set in
`http_proxy`/`https_proxy`/`no_proxy` are used, as curl does.

## Quick Start

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
./app.py
```

Open: `http://127.0.0.1:5000`

Optional debug mode:

```bash
FLASK_DEBUG=1 ./app.py
```

## Running Tests

```bash
pip install -r requirements-dev.txt
pytest
```

The tests call every API endpoint through Flask's test client (no server needed); the HTTP Payload
Tester tests also start small servers on 127.0.0.1, and its curl tests need `curl` and `node`. They also run on
GitHub Actions for every push and pull request (`.github/workflows/tests.yml`).

## Screenshots

### Overview

![Toolkit Overview (XPath Tester)](images/toolkit-overview-xpath-tester.png)

### Python Playground

![Python Playground Session](images/python-playground-session.png)

### Regex Tester

![Regex Tester Sample](images/regex-tester-sample.png)

### J2 Renderer

![J2 Renderer Sample](images/j2-renderer-sample.png)

### Data Format Converter

![Data Format Converter Sample](images/data-format-converter-sample.png)

### TextFSM Parser

![TextFSM Parser Sample](images/textfsm-parser-sample.png)

## Project Structure

```text
.
├── app.py                  # Flask app and all API endpoints
├── regex_engine.py         # Regex Tester: time-limited matching and portability rules
├── hover_trace.py          # Data for hover tooltips (J2 line mapping, TextFSM rule trace)
├── textfsm_tools.py        # TextFSM template info/check and ntc-templates lookup
├── http_tools.py           # HTTP Payload Tester: header/payload checks and sending the request
├── templates/
│   └── index.html          # Page shell
├── static/
│   ├── app.js              # Tool definitions, editors, live preview, cheatsheets
│   └── style.css           # Layout and themes
├── tests/
│   ├── test_app.py         # Endpoint tests (pytest)
│   ├── test_http_tester.py # HTTP Payload Tester endpoints against local servers (no internet needed)
│   ├── test_http_payload_check.py  # Payload check and curl command (JS) against Python and real curl (needs node)
│   ├── test_regex_explain.py     # Regex explanation (JS) checked against Python's compiler (needs node)
│   └── test_regex_cheatsheet.py  # Every regex quick-reference example runs in Python (needs node)
├── images/                 # Screenshots used in this README
├── docs/images/            # Earlier screenshots kept for reference
├── requirements.txt
├── requirements-dev.txt    # requirements.txt + pytest
└── pytest.ini
```

## Security Notes

- Python Playground executes Python code locally in your app process.
- HTTP Payload Tester sends requests from the app's machine to any URL you enter, including hosts on
  your internal network.
- Use only trusted input and run on your own machine/network.
- This project is intended for local development and lab workflows.

## Contributing

Issues and PRs are welcome.

Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a PR.

Issue templates are included for:
- Bug reports
- Feature requests

## Acknowledgment

Built with the help of AI to move faster, iterate smarter, and deliver a better developer experience.

Inspired by tools and workflows from Nebula by Packet Coders:
https://nebula.packetcoders.io/textfsm-parser/

## Roadmap Ideas

- Import/export saved sessions and snippets
- More converters (CSV, TOML)
- Diff view for rendered templates
- Plugin-style custom tools

## License

This project is licensed under the MIT License. See [LICENSE](./LICENSE).
