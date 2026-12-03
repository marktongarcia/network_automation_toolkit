"""
Regex Tester "Copy as" (static/app.js), built with Node and checked with the real tools:

- Python: the snippet's string literals are exactly the pattern and replacement, with the flags;
- Ansible: the YAML, loaded with yaml.safe_load and rendered with the Ansible filter subset, gives
  what Python's re gives;
- TextFSM: the Value line, and a warning when the pattern has its own capturing groups;
- grep: the command, run by bash, matches the same lines as Python.
"""
import ast
import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest
import yaml

import j2_tools

APP_JS = Path(__file__).resolve().parent.parent / "static" / "app.js"

RUNNER = r"""
const fs = require('fs');
const src = fs.readFileSync(process.argv[1], 'utf8');
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b)).replace(/^const /gm, 'var ');
eval(cut('// --- HTTP Payload Tester', 'function curlCommandHtml'));
eval(cut('// --- Regex Copy as', '// --- end Regex Copy as'));
const input = JSON.parse(fs.readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify({
  cases: input.cases.map((c) => Object.fromEntries(regexCopyAs(c).map((x) => [x.id, x]))),
  counts: input.count_patterns.map((p) => regexCaptureCount(p)),
}));
"""

TEXT = "interface Gi0/1\n description it's an UPLINK\nGI1/10 up\nip 10.0.0.1\n\"quoted\" and \\ back\n"

CASES = [
    {"pattern": r"Gi[0-9]+/[0-9]+", "flags": ""},
    {"pattern": r"[0-9]+/[0-9]+", "flags": "i"},
    {"pattern": r"it's \w+", "flags": "i"},
    {"pattern": r"^(\w+) (\S+)$", "flags": "m"},
    {"pattern": r"(\d+)\.(\d+)", "flags": "", "replace": True, "replacement": r"\2.\1"},
    {"pattern": r'"quoted" and \\ back', "flags": "s"},
    {"pattern": "(?P<n>G i) # a comment", "flags": "ix"},
    {"pattern": r"(?<=Gi)\d+", "flags": "", "grepPcre": True},
    {"pattern": r"up$", "flags": "m", "replace": True, "replacement": "UP $1"},
]

COUNT_PATTERNS = [
    r"a", r"(a)", r"(?:a)(b)", r"(?P<x>a)(?P=x)(b)", r"(?<=a)(?<!b)(?=c)(?!d)", r"[(]\(", r"[^]()](x)",
    r"\\(a)", r"((a)(b))", r"(?i)(a)", r"(?#c)(a)",
]

pytestmark = pytest.mark.skipif(shutil.which("node") is None, reason="node is not installed")


@pytest.fixture(scope="module")
def built():
    payload = {"cases": CASES, "count_patterns": COUNT_PATTERNS}
    proc = subprocess.run(["node", "-e", RUNNER, str(APP_JS)], input=json.dumps(payload),
                          capture_output=True, text=True, timeout=30)
    assert proc.returncode == 0, proc.stderr
    return json.loads(proc.stdout)


def py_flags(flags):
    bits = 0
    for f in flags:
        bits |= {"i": re.I, "m": re.M, "s": re.S, "x": re.X}[f]
    return bits


def test_capture_count_matches_python(built):
    assert built["counts"] == [re.compile(p).groups for p in COUNT_PATTERNS]


@pytest.mark.parametrize("n", range(len(CASES)))
def test_python_snippet(built, n):
    case = CASES[n]
    code = built["cases"][n]["python"]["code"]
    call = next(node for node in ast.walk(ast.parse(code)) if isinstance(node, ast.Call))
    assert call.func.attr == ("sub" if case.get("replace") else "findall")
    assert ast.literal_eval(call.args[0]) == case["pattern"]
    if case.get("replace"):
        assert ast.literal_eval(call.args[1]) == case["replacement"]
    scope = {"text": TEXT}
    exec(code, scope)
    if case.get("replace"):
        assert scope["result"] == re.sub(case["pattern"], case["replacement"], TEXT, flags=py_flags(case["flags"]))
    else:
        assert scope["matches"] == re.findall(case["pattern"], TEXT, py_flags(case["flags"]))


@pytest.mark.parametrize("n", range(len(CASES)))
def test_ansible_snippet(built, n):
    case = CASES[n]
    msg = yaml.safe_load(built["cases"][n]["ansible"]["code"])["msg"]
    env = j2_tools.build_environment("ansible")
    rendered = env.from_string(msg).render(text=TEXT)
    if case.get("replace"):
        expected = re.sub(case["pattern"], case["replacement"], TEXT, flags=py_flags(case["flags"]))
    else:
        m = re.search(case["pattern"], TEXT, py_flags(case["flags"]))
        expected = m.group() if m else "None"
    assert rendered == expected


@pytest.mark.parametrize("n", range(len(CASES)))
def test_textfsm_snippet(built, n):
    item = built["cases"][n]["textfsm"]
    assert item["code"] == f"Value NAME ({CASES[n]['pattern']})"
    groups = re.compile(CASES[n]["pattern"]).groups
    assert any("capturing group" in note for note in item["notes"]) == bool(groups)


GREP_CASES = [n for n, c in enumerate(CASES) if not set(c["flags"]) & set("msx") and not c.get("replace")]


@pytest.mark.skipif(shutil.which("grep") is None or shutil.which("bash") is None, reason="needs grep and bash")
@pytest.mark.parametrize("n", GREP_CASES)
def test_grep_snippet(built, n, tmp_path):
    case = CASES[n]
    (tmp_path / "file.txt").write_text(TEXT)
    proc = subprocess.run(["bash", "-c", built["cases"][n]["grep"]["code"]], cwd=tmp_path,
                          capture_output=True, text=True, timeout=10)
    assert proc.returncode in (0, 1), proc.stderr
    expected = [line for line in TEXT.split("\n")[:-1] if re.search(case["pattern"], line, py_flags(case["flags"]))]
    assert proc.stdout.split("\n")[:-1] == expected


def test_notes(built):
    assert "(?s)" in built["cases"][5]["ansible"]["code"]
    assert "-P" in built["cases"][7]["grep"]["code"]
    assert any("findall returns tuples" in note for note in built["cases"][3]["python"]["notes"])


# --- Splunk SPL ---------------------------------------------------------------------------------

def spl_unquote(literal):
    """Read a double-quoted SPL string: \\\\ -> \\, \\" -> ", other escapes kept as they are."""
    assert literal[0] == '"' and literal[-1] == '"', literal
    body, out, i = literal[1:-1], [], 0
    while i < len(body):
        if body[i] == "\\" and i + 1 < len(body) and body[i + 1] in '\\"':
            out.append(body[i + 1])
            i += 2
        else:
            assert body[i] != '"', "unescaped quote inside the SPL string"
            out.append(body[i])
            i += 1
    return "".join(out)


def sed_split(expr):
    """s/<regex>/<replacement>/g -> (regex, replacement), with \\/ turned back into /."""
    parts, cur, i = [], [], 2
    assert expr.startswith("s/") and expr.endswith("/g"), expr
    body = expr[2:-1]
    while i - 2 < len(body):
        c = body[i - 2]
        if c == "\\" and i - 1 < len(body):
            nxt = body[i - 1]
            cur.append("/" if nxt == "/" else c + nxt)
            i += 2
        elif c == "/":
            parts.append("".join(cur))
            cur = []
            i += 1
        else:
            cur.append(c)
            i += 1
    return parts[0], parts[1]


SPLUNK_CASES = [
    {"pattern": r"(?P<intf>Gi\S+) is (?P<state>up|down)", "flags": ""},
    {"pattern": r'"quoted" and \\ back', "flags": "i"},
    {"pattern": r"^(?P<word>\w+)$", "flags": "m"},
    {"pattern": r"(\d+)/(\d+)", "flags": "", "replace": True, "replacement": r"\g<2>/\1"},
    {"pattern": r"10\.0\.0\.(\d+)", "flags": "i", "replace": True, "replacement": r"host-\1"},
]


@pytest.fixture(scope="module")
def splunk_built():
    payload = {"cases": SPLUNK_CASES, "count_patterns": []}
    proc = subprocess.run(["node", "-e", RUNNER, str(APP_JS)], input=json.dumps(payload),
                          capture_output=True, text=True, timeout=30)
    assert proc.returncode == 0, proc.stderr
    return json.loads(proc.stdout)["cases"]


def splunk_pattern(case):
    return (f"(?{case['flags']})" if case["flags"] else "") + case["pattern"]


@pytest.mark.parametrize("n", range(len(SPLUNK_CASES)))
def test_splunk_snippets_carry_the_same_regex(splunk_built, n):
    case, items = SPLUNK_CASES[n], splunk_built[n]
    if case.get("replace"):
        code = items["splunk_sed"]["code"]
        assert code.startswith("| rex field=_raw mode=sed ")
        regex, replacement = sed_split(spl_unquote(code[len("| rex field=_raw mode=sed "):]))
        assert regex == splunk_pattern(case)
        # \g<2> becomes \2 for sed; the substitution result is the same in Python.
        assert re.sub(regex, replacement, TEXT) == re.sub(case["pattern"], case["replacement"], TEXT,
                                                          flags=py_flags(case["flags"]))
    else:
        rex = items["splunk_rex"]["code"]
        assert rex.startswith("| rex field=_raw ")
        assert spl_unquote(rex[len("| rex field=_raw "):]) == splunk_pattern(case)
        regex_cmd = items["splunk_regex"]["code"]
        assert spl_unquote(regex_cmd[len("| regex _raw="):]) == splunk_pattern(case)


@pytest.mark.skipif(shutil.which("grep") is None, reason="needs grep")
@pytest.mark.parametrize("n", [n for n, c in enumerate(SPLUNK_CASES) if not c.get("replace")])
def test_splunk_pattern_runs_in_pcre_like_python(n, tmp_path):
    # Splunk uses PCRE on whole events; grep -Pz reads the whole text as one record.
    pattern = splunk_pattern(SPLUNK_CASES[n])
    proc = subprocess.run(["grep", "-Pzc", "--", pattern], input=TEXT, capture_output=True, text=True, timeout=10)
    assert proc.returncode in (0, 1), proc.stderr
    assert (proc.stdout.strip() == "1") == bool(re.search(pattern, TEXT))


def test_splunk_notes(splunk_built):
    assert not any("named groups" in n for n in splunk_built[0]["splunk_rex"]["notes"])
    assert any("max_match=0" in n for n in splunk_built[0]["splunk_rex"]["notes"])
    assert any("(?i) was added" in n for n in splunk_built[1]["splunk_rex"]["notes"])
    assert any("only from named groups" in n for n in splunk_built[1]["splunk_rex"]["notes"])
    assert "splunk_rex" not in splunk_built[3] and "splunk_sed" in splunk_built[3]
