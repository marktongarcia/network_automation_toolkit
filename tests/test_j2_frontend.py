"""
J2 Renderer browser logic (static/app.js), run with Node:

- the "Python equivalent" snippet, run by real Python on the same template and variables, gives
  the same output as the endpoint, for each option combination;
- the live Variables check marks JSON errors where they are and rejects non-mapping variables.
"""
import json
import shutil
import subprocess
from pathlib import Path

import pytest

from app import app

APP_JS = Path(__file__).resolve().parent.parent / "static" / "app.js"

RUNNER = r"""
const fs = require('fs');
const src = fs.readFileSync(process.argv[1], 'utf8');
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b)).replace(/^const /gm, 'var ');
eval(cut('// --- HTTP Payload Tester', 'function curlCommandHtml'));
eval(cut('// --- J2 Renderer helpers', '// --- end J2 Renderer helpers'));
const input = JSON.parse(fs.readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify({
  snippets: input.options.map((o) => j2PythonSnippet(o)),
  checks: input.vars.map(([text, fmt]) => j2VariablesCheck(text, fmt)),
  index: j2IndexOf('ab\ncde\nf', 2, 3),
}));
"""

OPTIONS = [
    {},
    {"trim_blocks": False, "lstrip_blocks": False},
    {"trim_blocks": True, "lstrip_blocks": False, "keep_trailing_newline": True},
    {"undefined": "default"},
    {"undefined": "chainable", "extensions": ["do", "loopcontrols"]},
]
TEMPLATE = (
    "interface X\n  {% if y %}\n  shutdown\n  {% endif %}\n!\n"
    "{% for i in [1, 2, 3] %}{{ i }}{% endfor %}\n"
    "[{{ missing | default('d') }}]\n"
)
VARIABLES = {"y": True}

pytestmark = pytest.mark.skipif(shutil.which("node") is None, reason="node is not installed")


@pytest.fixture(scope="module")
def node_result():
    payload = {"options": OPTIONS, "vars": [
        ['{"a": 1,}', "json"], ['[1, 2]', "json"], ['{"a": 1}', "json"], ["", "json"], ["a: [", "yaml"],
        ['{\n  "a": 1\n  "b": 2\n}', "json"],
    ]}
    proc = subprocess.run(["node", "-e", RUNNER, str(APP_JS)], input=json.dumps(payload),
                          capture_output=True, text=True, timeout=30)
    assert proc.returncode == 0, proc.stderr
    return json.loads(proc.stdout)


def test_default_snippet_matches_the_handoff_example(node_result):
    assert node_result["snippets"][0] == (
        "from jinja2 import Environment, StrictUndefined\n\n"
        "env = Environment(\n    trim_blocks=True,\n    lstrip_blocks=True,\n    undefined=StrictUndefined,\n)\n"
        "output = env.from_string(template_text).render(**variables)\n"
    )
    assert "env = Environment(\n    undefined=StrictUndefined,\n)" in node_result["snippets"][1]


@pytest.mark.parametrize("index", range(len(OPTIONS)))
def test_python_snippet_renders_like_the_endpoint(node_result, index):
    options = OPTIONS[index]
    template = TEMPLATE
    if "do" in options.get("extensions", []):
        template += "{% set l = [] %}{% do l.append(1) %}{{ l }}{% for i in [1, 2] %}{% break %}{% endfor %}\n"
    scope = {"template_text": template, "variables": VARIABLES}
    exec(node_result["snippets"][index], scope)
    app.config["TESTING"] = True
    payload = {"template": template, "variables": json.dumps(VARIABLES), **options}
    data = app.test_client().post("/api/jinja2", json=payload).get_json()
    assert data["ok"] is True, data.get("error")
    assert scope["output"] == data["result"]


def test_variables_check(node_result):
    trailing, listed, ok, empty, yaml_box, missing_comma = node_result["checks"]
    assert (trailing["state"], trailing["line"], trailing["col"]) == ("invalid", 1, 8)
    assert listed["message"] == "Variables must be key: value pairs at the top level; got a list."
    assert ok["state"] == "valid" and empty["state"] == "valid"
    assert yaml_box["state"] == "unchecked"  # YAML is checked by the server
    assert (missing_comma["state"], missing_comma["line"]) == ("invalid", 3)


def test_index_of_line_and_column(node_result):
    assert node_result["index"] == 5  # line 2, column 3 of "ab\ncde\nf" is "e"
