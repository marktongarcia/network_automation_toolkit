const tools = [
  {
    id: 'jinja2',
    title: 'J2 Renderer',
    description: 'Render Jinja2 templates with JSON/YAML variables.',
    useCase: 'Use case: preview generated configs locally before pushing to devices or committing templates.',
    chooser: 'Best for: deterministic text generation from structured vars. Alternative: Python Playground when output is non-template logic.',
    endpoint: '/api/jinja2',
    fields: [
      { key: 'template', label: 'Template', type: 'code-editor', mode: 'jinja2', rows: 14, value: 'hostname {{ hostname }}\n!\ninterface Loopback0\n ip address {{ loopback.ip }} {{ loopback.mask }}\n description Router-ID\n!\n{% for intf in interfaces %}interface {{ intf.name }}\n description {{ intf.description }}\n ip address {{ intf.ip }} {{ intf.mask }}\n{% if intf.shutdown %} shutdown\n{% else %} no shutdown\n{% endif %}!\n{% endfor %}' },
      { key: 'variables_format', label: 'Variables Format', type: 'select', options: ['json', 'yaml'], value: 'json' },
      { key: 'variables', label: 'Variables', type: 'textarea', value: '{\n  "hostname": "R1-EDGE",\n  "loopback": {\n    "ip": "192.168.255.1",\n    "mask": "255.255.255.255"\n  },\n  "interfaces": [\n    {\n      "name": "GigabitEthernet0/0",\n      "description": "WAN_TO_ISP",\n      "ip": "10.10.10.1",\n      "mask": "255.255.255.252",\n      "shutdown": false\n    },\n    {\n      "name": "GigabitEthernet0/1",\n      "description": "LAN_USERS",\n      "ip": "172.16.20.1",\n      "mask": "255.255.255.0",\n      "shutdown": false\n    }\n  ]\n}' }
    ]
  },
  {
    id: 'regex',
    title: 'Regex Tester',
    description: 'Match regular expressions against text.',
    useCase: 'Use case: iterate on regex patterns for parsing interfaces, IPs, and tags from raw text.',
    chooser: 'Best for: token extraction from strings. Alternative: TextFSM/TTP when you need complete record parsing.',
    endpoint: '/api/regex',
    fields: [
      { key: 'pattern', label: 'Pattern', type: 'regex-editor', value: '(?ms)^interface\\s+(\\S+)\\n\\s+ip address\\s+(\\d+\\.\\d+\\.\\d+\\.\\d+)\\s+(\\d+\\.\\d+\\.\\d+\\.\\d+)\\n\\s+description\\s+(.+?)\\n!' },
      { key: 'text', label: 'Text', type: 'textarea', value: 'interface GigabitEthernet0/0\n ip address 10.10.10.1 255.255.255.0\n description WAN_LINK_TO_ISP\n!\ninterface GigabitEthernet0/1\n ip address 172.16.20.1 255.255.255.0\n description LAN_USERS_VLAN20\n!\ninterface Loopback0\n ip address 192.168.255.1 255.255.255.255\n description ROUTER_ID\n!' }
    ]
  },
  {
    id: 'textfsm',
    title: 'TextFSM Parser',
    description: 'Parse CLI output with a TextFSM template.',
    useCase: 'Use case: turn repeated show-command output into structured rows you can loop over in automation.',
    chooser: 'Best for: stable line-oriented CLI formats. Alternative: use TTP when output shape varies a lot.',
    endpoint: '/api/textfsm',
    fields: [
      { key: 'template', label: 'Template', type: 'code-editor', mode: 'textfsm', rows: 10, value: 'Value INTERFACE (\\S+)\nValue IP_ADDRESS (\\S+)\nValue STATUS (up|down|administratively down)\nValue PROTOCOL (up|down)\n\nStart\n  ^${INTERFACE}\\s+${IP_ADDRESS}\\s+YES\\s+\\S+\\s+${STATUS}\\s+${PROTOCOL} -> Record' },
      { key: 'text', label: 'Raw Text', type: 'textarea', value: 'Interface              IP-Address      OK? Method Status                Protocol\nGigabitEthernet0/0     10.10.10.1      YES manual up                    up\nGigabitEthernet0/1     172.16.20.1     YES manual up                    up\nGigabitEthernet0/2     unassigned      YES unset  administratively down down\nLoopback0              192.168.255.1   YES manual up                    up' }
    ]
  },
  {
    id: 'convert',
    title: 'Data Format Converter',
    description: 'Convert between JSON, XML, and YAML.',
    useCase: 'Use case: normalize data formats between systems, such as YAML vars to JSON APIs or XML exports to JSON.',
    chooser: 'Best for: fast format translation. Alternative: keep source format and use XPath/JMESPath directly when conversion is unnecessary.',
    endpoint: '/api/convert',
    fields: [
      { key: 'source_format', label: 'Source Format', type: 'select', options: ['json', 'xml', 'yaml'], value: 'json' },
      { key: 'target_format', label: 'Target Format', type: 'select', options: ['json', 'xml', 'yaml'], value: 'yaml' },
      { key: 'content', label: 'Content', type: 'textarea', value: '{\n  "device": {\n    "hostname": "R1-EDGE",\n    "site": "NYC1",\n    "asn": 65001,\n    "interfaces": [\n      {"name": "GigabitEthernet0/0", "ip": "10.10.10.1/30"},\n      {"name": "GigabitEthernet0/1", "ip": "172.16.20.1/24"}\n    ]\n  }\n}' }
    ]
  },
  {
    id: 'jmespath',
    title: 'JMESPath Validator',
    description: 'Evaluate JMESPath expressions on JSON.',
    useCase: 'Use case: filter large JSON responses (facts, telemetry, API output) to only what your playbook needs.',
    chooser: 'Best for: querying/filtering JSON. Alternative: use Python Playground when query logic becomes procedural.',
    endpoint: '/api/jmespath',
    fields: [
      { key: 'data', label: 'Data (JSON)', type: 'textarea', value: '{\n  "hostname": "R1-EDGE",\n  "interfaces": [\n    {"name": "GigabitEthernet0/0", "enabled": true, "counters": {"in_errors": 0, "out_errors": 2}},\n    {"name": "GigabitEthernet0/1", "enabled": true, "counters": {"in_errors": 4, "out_errors": 1}},\n    {"name": "GigabitEthernet0/2", "enabled": false, "counters": {"in_errors": 0, "out_errors": 0}}\n  ]\n}' },
      { key: 'expression', label: 'JMESPath', type: 'code-editor', mode: 'jmespath', rows: 3, value: 'interfaces[?enabled && counters.in_errors > `0`].{name:name,in_errors:counters.in_errors}' }
    ]
  },
  {
    id: 'python-playground',
    title: 'Python Playground',
    description: 'Session-based Python REPL with value preloaded for quick experiments.',
    useCase: 'Use case: rapidly test imports, expressions, and data transforms on value before moving code into your project.',
    chooser: 'Best for: ad-hoc Python logic and exploratory testing. Alternative: JMESPath/Jinja2 for simpler declarative transforms.',
    endpoint: '/api/python-playground',
    fields: [
      { key: 'var1', label: 'var1', type: 'textarea', value: '{\n  "hostname": "R1-EDGE",\n  "interfaces": [\n    {"name": "GigabitEthernet0/0", "in_util": 72.5},\n    {"name": "GigabitEthernet0/1", "in_util": 28.0},\n    {"name": "GigabitEthernet0/2", "in_util": 4.2}\n  ]\n}' },
      { key: 'var2', label: 'var2', type: 'textarea', value: '{"threshold": 50, "ticket_prefix": "NOC"}' },
      { key: 'var3', label: 'var3', type: 'textarea', value: '["GigabitEthernet0/0", "GigabitEthernet0/1"]' },
      { key: 'code_pad', label: 'Code Pad (multiline)', type: 'code-editor', mode: 'python', rows: 12, value: 'def hot_interfaces():\n    t = var2["threshold"]\n    return [i["name"] for i in value["interfaces"] if i["in_util"] > t]\n\nprint("Hot interfaces:", hot_interfaces())' },
      { key: 'note', label: 'Note', type: 'note', value: 'Interactive mode: start a session, load multiline code from Code Pad, then run quick commands in prompt below. value is an alias for var1. var2 and var3 are also available.' }
    ]
  },
  {
    id: 'ttp',
    title: 'TTP Parser',
    description: 'Parse text data with TTP template.',
    useCase: 'Use case: parse semi-structured CLI output into named fields when TextFSM is not the best fit.',
    chooser: 'Best for: hierarchical or less rigid CLI output. Alternative: TextFSM for highly regular command output.',
    endpoint: '/api/ttp',
    fields: [
      { key: 'template', label: 'TTP Template', type: 'code-editor', mode: 'ttp', rows: 10, value: '<group name=\"interfaces\">\ninterface {{ name }}\n description {{ description | ORPHRASE }}\n ip address {{ ip }} {{ mask }}\n {{ state | ORPHRASE }}\n!</group>' },
      { key: 'data', label: 'Data', type: 'textarea', value: 'interface GigabitEthernet0/0\n description WAN_TO_ISP\n ip address 10.10.10.1 255.255.255.252\n no shutdown\n!\ninterface GigabitEthernet0/1\n description LAN_USERS\n ip address 172.16.20.1 255.255.255.0\n no shutdown\n!\ninterface GigabitEthernet0/2\n description UNUSED_PORT\n ip address 0.0.0.0 0.0.0.0\n shutdown\n!' }
    ]
  },
  {
    id: 'xpath',
    title: 'XPath Tester',
    description: 'Run XPath expressions on XML.',
    useCase: 'Use case: quickly extract specific values from NETCONF/XML payloads without writing full scripts.',
    chooser: 'Best for: XML/NETCONF trees. Alternative: convert to JSON first, then use JMESPath for JSON-centric workflows.',
    endpoint: '/api/xpath',
    fields: [
      { key: 'xml', label: 'XML', type: 'textarea', value: '<rpc-reply>\n  <data>\n    <interfaces>\n      <interface>\n        <name>GigabitEthernet0/0</name>\n        <enabled>true</enabled>\n        <ipv4>\n          <address>\n            <ip>10.10.10.1</ip>\n            <prefix-length>30</prefix-length>\n          </address>\n        </ipv4>\n      </interface>\n      <interface>\n        <name>Loopback0</name>\n        <enabled>true</enabled>\n        <ipv4>\n          <address>\n            <ip>192.168.255.1</ip>\n            <prefix-length>32</prefix-length>\n          </address>\n        </ipv4>\n      </interface>\n    </interfaces>\n  </data>\n</rpc-reply>' },
      { key: 'xpath', label: 'XPath', type: 'code-editor', mode: 'xpath', rows: 3, value: '//interface[enabled=\"true\"]/name/text()' }
    ]
  },
  {
    id: 'json-schema',
    title: 'JSON Schema Validator',
    description: 'Validate JSON data against JSON Schema.',
    useCase: 'Use case: enforce data contracts before sending inventory, intent, or API payloads to downstream tools.',
    chooser: 'Best for: validating structure and required fields. Alternative: use Python Playground for custom business-rule checks.',
    endpoint: '/api/json-schema',
    fields: [
      { key: 'schema', label: 'Schema (JSON)', type: 'code-editor', mode: 'json-schema', rows: 16, value: '{\n  "$schema": "https://json-schema.org/draft/2020-12/schema",\n  "type": "object",\n  "required": ["hostname", "mgmt_ip", "role", "interfaces"],\n  "properties": {\n    "hostname": {"type": "string", "minLength": 3},\n    "mgmt_ip": {"type": "string", "pattern": "^\\\\d+\\\\.\\\\d+\\\\.\\\\d+\\\\.\\\\d+$"},\n    "role": {"type": "string", "enum": ["edge", "core", "access"]},\n    "interfaces": {\n      "type": "array",\n      "minItems": 1,\n      "items": {\n        "type": "object",\n        "required": ["name", "enabled"],\n        "properties": {\n          "name": {"type": "string"},\n          "enabled": {"type": "boolean"},\n          "description": {"type": "string"}\n        }\n      }\n    }\n  }\n}' },
      { key: 'data', label: 'Data (JSON)', type: 'textarea', value: '{\n  "hostname": "R1-EDGE",\n  "mgmt_ip": "10.0.0.10",\n  "role": "edge",\n  "interfaces": [\n    {\n      "name": "GigabitEthernet0/0",\n      "enabled": true,\n      "description": "WAN_TO_ISP"\n    },\n    {\n      "name": "GigabitEthernet0/1",\n      "enabled": true,\n      "description": "LAN_USERS"\n    }\n  ]\n}' }
    ]
  },
  {
    id: 'data-model',
    title: 'Data Model Workbench',
    description: 'Infer a model from sample data and validate payloads against it.',
    useCase: 'Use case: bootstrap JSON Schema or Pydantic models from real payloads, then test new data before coding.',
    chooser: 'Best for: designing/validating data contracts quickly. Alternative: Python Playground for fully custom validation logic.',
    endpoint: '/api/data-model',
    fields: [
      { key: 'sample_format', label: 'Sample Format', type: 'select', options: ['json', 'yaml'], value: 'json' },
      { key: 'model_type', label: 'Generate', type: 'select', options: ['json_schema', 'pydantic'], value: 'json_schema' },
      { key: 'validate_format', label: 'Validate Data Format', type: 'select', options: ['json', 'yaml'], value: 'json' },
      { key: 'sample_data', label: 'Sample Data', type: 'textarea', value: '{\n  "hostname": "R1-EDGE",\n  "site": "NYC1",\n  "asn": 65001,\n  "interfaces": [\n    {\n      "name": "GigabitEthernet0/0",\n      "enabled": true,\n      "ip": "10.10.10.1/30"\n    },\n    {\n      "name": "GigabitEthernet0/1",\n      "enabled": true,\n      "ip": "172.16.20.1/24"\n    }\n  ]\n}' },
      { key: 'validate_data', label: 'Validate Data (Optional)', type: 'textarea', value: '{\n  "hostname": "R2-EDGE",\n  "site": "SFO1",\n  "asn": 65010,\n  "interfaces": [\n    {\n      "name": "GigabitEthernet0/0",\n      "enabled": true,\n      "ip": "10.20.30.1/30"\n    }\n  ]\n}' }
    ]
  },
  {
    id: 'base64',
    title: 'Base64 Utility',
    description: 'Encode/decode Base64 quickly.',
    useCase: 'Use case: inspect encoded secrets/tokens and prepare payload fields that require Base64.',
    chooser: 'Best for: simple encode/decode operations. Alternative: Python Playground if you need chained transforms around Base64 data.',
    endpoint: '/api/base64',
    fields: [
      { key: 'mode', label: 'Mode', type: 'select', options: ['encode', 'decode'], value: 'encode' },
      { key: 'text', label: 'Text', type: 'textarea', value: '{\"token\":\"noc-automation\",\"scope\":\"read:interfaces\",\"expires\":\"2026-12-31T23:59:59Z\"}' }
    ]
  },
  {
    id: 'http',
    title: 'HTTP Payload Tester',
    description: 'Send a request to a webhook or API URL, with an optional JSON payload, and see the response.',
    useCase: 'Use case: trigger a webhook (Event-Driven Ansible, AWX, Slack/Teams alerts, ChatOps bots) by hand and check what it answers before wiring it to a real event.',
    chooser: 'Best for: one-off webhook and REST calls with a JSON body. Alternative: the curl command below for scripts, cron jobs and runbooks; JSON Schema Validator to check a payload against a contract first.',
    endpoint: '/api/http-request',
    fields: [
      { key: 'method', label: 'Method', type: 'select', options: ['POST', 'GET', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'], value: 'POST' },
      { key: 'url', label: 'URL', type: 'text', value: '' },
      { key: 'headers', label: 'Headers (optional, one "Name: value" per line, # skips a line)', type: 'textarea', value: 'X-Source: network-automation-toolkit\n# Authorization: Bearer <token>' },
      { key: 'payload', label: 'Payload (optional, JSON)', type: 'textarea', value: '{\n  "event": "interface_down",\n  "severity": "major",\n  "device": {\n    "hostname": "R1-EDGE",\n    "mgmt_ip": "10.0.0.10",\n    "site": "NYC1"\n  },\n  "interface": "GigabitEthernet0/0",\n  "description": "WAN_TO_ISP",\n  "timestamp": "2026-12-03T09:15:00Z"\n}' }
    ]
  }
];

const tabRoot = document.getElementById('tabs');
const panelRoot = document.getElementById('panels');
const panelTemplate = document.getElementById('panel-template');
const themeSelect = document.getElementById('theme-select');
let pythonPlaygroundSessionId = null;
let pythonPlaygroundVarTypes = { var1: '?', var2: '?', var3: '?' };
const j2FallbackVars = {
  json: '{\n  "hostname": "R1-EDGE",\n  "loopback": {\n    "ip": "192.168.255.1",\n    "mask": "255.255.255.255"\n  },\n  "interfaces": [\n    {\n      "name": "GigabitEthernet0/0",\n      "description": "WAN_TO_ISP",\n      "ip": "10.10.10.1",\n      "mask": "255.255.255.252",\n      "shutdown": false\n    },\n    {\n      "name": "GigabitEthernet0/1",\n      "description": "LAN_USERS",\n      "ip": "172.16.20.1",\n      "mask": "255.255.255.0",\n      "shutdown": false\n    }\n  ]\n}',
  yaml: 'hostname: R1-EDGE\nloopback:\n  ip: 192.168.255.1\n  mask: 255.255.255.255\ninterfaces:\n  - name: GigabitEthernet0/0\n    description: WAN_TO_ISP\n    ip: 10.10.10.1\n    mask: 255.255.255.252\n    shutdown: false\n  - name: GigabitEthernet0/1\n    description: LAN_USERS\n    ip: 172.16.20.1\n    mask: 255.255.255.0\n    shutdown: false\n'
};
// Sample used by the J2 Renderer when Render as: NetBox is chosen. Variables are shaped like NetBox REST API data.
const j2NetboxSample = {
  template: "{#- NetBox sample. Variables are shaped like NetBox REST API data (dcim + ipam). -#}\nhostname {{ device.name }}\n! {{ device.device_type.manufacturer.name }} {{ device.device_type.model }} | site {{ device.site.name }} | role {{ device.role.name }} | {{ device.status.label }}\n!\n{%- for vlan in vlans %}\nvlan {{ vlan.vid }}\n   name {{ vlan.name }}\n{%- endfor %}\n!\n{%- for intf in interfaces %}\ninterface {{ intf.name }}\n{%- if intf.description %}\n   description {{ intf.description }}\n{%- endif %}\n{%- if intf.mode and intf.mode.value == \"access\" %}\n   switchport access vlan {{ intf.untagged_vlan.vid }}\n{%- endif %}\n{%- for ip in ip_addresses if ip.assigned_object.name == intf.name %}\n   ip address {{ ip.address }}\n{%- endfor %}\n   {{ \"no shutdown\" if intf.enabled else \"shutdown\" }}\n!\n{%- endfor %}\n{%- for p in prefixes %}\nip prefix-list {{ device.site.slug | upper }}-LOCAL seq {{ loop.index * 10 }} permit {{ p.prefix }}\n{%- endfor %}\n!\nsnmp-server location {{ device.custom_fields.snmp_location | default(\"unknown\", true) }}\n",
  json: "{\n  \"device\": {\n    \"id\": 101,\n    \"name\": \"lab-leaf-01\",\n    \"device_type\": {\n      \"manufacturer\": {\n        \"name\": \"Arista\",\n        \"slug\": \"arista\"\n      },\n      \"model\": \"DCS-7050SX3-48YC8\"\n    },\n    \"role\": {\n      \"name\": \"Leaf\",\n      \"slug\": \"leaf\"\n    },\n    \"platform\": {\n      \"name\": \"EOS\",\n      \"slug\": \"eos\"\n    },\n    \"site\": {\n      \"name\": \"Lab DC1\",\n      \"slug\": \"lab-dc1\"\n    },\n    \"status\": {\n      \"value\": \"active\",\n      \"label\": \"Active\"\n    },\n    \"primary_ip4\": {\n      \"address\": \"10.255.0.11/32\"\n    },\n    \"custom_fields\": {\n      \"snmp_location\": \"Lab DC1, Row A, Rack 3\"\n    }\n  },\n  \"interfaces\": [\n    {\n      \"name\": \"Ethernet1\",\n      \"description\": \"uplink to lab-spine-01\",\n      \"enabled\": true,\n      \"mode\": null\n    },\n    {\n      \"name\": \"Ethernet2\",\n      \"description\": \"server01\",\n      \"enabled\": true,\n      \"mode\": {\n        \"value\": \"access\",\n        \"label\": \"Access\"\n      },\n      \"untagged_vlan\": {\n        \"vid\": 110,\n        \"name\": \"SERVERS\"\n      }\n    },\n    {\n      \"name\": \"Ethernet3\",\n      \"description\": \"\",\n      \"enabled\": false,\n      \"mode\": null\n    },\n    {\n      \"name\": \"Loopback0\",\n      \"description\": \"router-id\",\n      \"enabled\": true,\n      \"mode\": null\n    }\n  ],\n  \"ip_addresses\": [\n    {\n      \"address\": \"10.0.1.1/31\",\n      \"assigned_object\": {\n        \"name\": \"Ethernet1\"\n      }\n    },\n    {\n      \"address\": \"10.255.0.11/32\",\n      \"assigned_object\": {\n        \"name\": \"Loopback0\"\n      }\n    }\n  ],\n  \"vlans\": [\n    {\n      \"vid\": 110,\n      \"name\": \"SERVERS\"\n    },\n    {\n      \"vid\": 120,\n      \"name\": \"STORAGE\"\n    }\n  ],\n  \"prefixes\": [\n    {\n      \"prefix\": \"10.110.0.0/24\",\n      \"vlan\": {\n        \"vid\": 110\n      },\n      \"status\": {\n        \"value\": \"active\"\n      }\n    },\n    {\n      \"prefix\": \"10.120.0.0/24\",\n      \"vlan\": {\n        \"vid\": 120\n      },\n      \"status\": {\n        \"value\": \"active\"\n      }\n    }\n  ]\n}",
  yaml: "# Shaped like NetBox REST API objects: /api/dcim/devices/, /api/dcim/interfaces/,\n# /api/ipam/ip-addresses/, /api/ipam/vlans/, /api/ipam/prefixes/ (trimmed to useful fields).\ndevice:\n  id: 101\n  name: lab-leaf-01\n  device_type:\n    manufacturer: {name: Arista, slug: arista}\n    model: DCS-7050SX3-48YC8\n  role: {name: Leaf, slug: leaf}\n  platform: {name: EOS, slug: eos}\n  site: {name: Lab DC1, slug: lab-dc1}\n  status: {value: active, label: Active}\n  primary_ip4: {address: 10.255.0.11/32}\n  custom_fields:\n    snmp_location: Lab DC1, Row A, Rack 3\ninterfaces:\n  - name: Ethernet1\n    description: uplink to lab-spine-01\n    enabled: true\n    mode: null\n  - name: Ethernet2\n    description: server01\n    enabled: true\n    mode: {value: access, label: Access}\n    untagged_vlan: {vid: 110, name: SERVERS}\n  - name: Ethernet3\n    description: \"\"\n    enabled: false\n    mode: null\n  - name: Loopback0\n    description: router-id\n    enabled: true\n    mode: null\nip_addresses:\n  - address: 10.0.1.1/31\n    assigned_object: {name: Ethernet1}\n  - address: 10.255.0.11/32\n    assigned_object: {name: Loopback0}\nvlans:\n  - {vid: 110, name: SERVERS}\n  - {vid: 120, name: STORAGE}\nprefixes:\n  - {prefix: 10.110.0.0/24, vlan: {vid: 110}, status: {value: active}}\n  - {prefix: 10.120.0.0/24, vlan: {vid: 120}, status: {value: active}}\n"
};
const dataModelFallback = {
  sample: {
    json: '{\n  "hostname": "R1-EDGE",\n  "site": "NYC1",\n  "asn": 65001,\n  "interfaces": [\n    {\n      "name": "GigabitEthernet0/0",\n      "enabled": true,\n      "ip": "10.10.10.1/30"\n    },\n    {\n      "name": "GigabitEthernet0/1",\n      "enabled": true,\n      "ip": "172.16.20.1/24"\n    }\n  ]\n}',
    yaml: 'hostname: R1-EDGE\nsite: NYC1\nasn: 65001\ninterfaces:\n  - name: GigabitEthernet0/0\n    enabled: true\n    ip: 10.10.10.1/30\n  - name: GigabitEthernet0/1\n    enabled: true\n    ip: 172.16.20.1/24\n'
  },
  validate: {
    json: '{\n  "hostname": "R2-EDGE",\n  "site": "SFO1",\n  "asn": 65010,\n  "interfaces": [\n    {\n      "name": "GigabitEthernet0/0",\n      "enabled": true,\n      "ip": "10.20.30.1/30"\n    }\n  ]\n}',
    yaml: 'hostname: R2-EDGE\nsite: SFO1\nasn: 65010\ninterfaces:\n  - name: GigabitEthernet0/0\n    enabled: true\n    ip: 10.20.30.1/30\n'
  }
};

function currentTimeStamp() {
  return new Date().toLocaleTimeString([], { hour12: false });
}

function appendTerminalEntry(outputEl, message, options = {}) {
  const { spacer = false } = options;
  const prefix = `[${currentTimeStamp()}] `;
  const normalized = String(message ?? '').replace(/\r\n/g, '\n').replace(/\n$/, '');
  const lines = normalized ? normalized.split('\n') : [''];
  if (spacer && outputEl.textContent) {
    outputEl.textContent += '\n';
  }
  lines.forEach((line, index) => {
    const pad = index === 0 ? prefix : ' '.repeat(prefix.length);
    outputEl.textContent += `${pad}${line}\n`;
  });
  outputEl.scrollTop = outputEl.scrollHeight;
}

function parseVarTypesFromSessionSummary(summary) {
  const parsed = { var1: '?', var2: '?', var3: '?' };
  const text = String(summary || '');
  const regex = /var([123]) type:\s*([^\n]+)/g;
  let match = regex.exec(text);
  while (match) {
    parsed[`var${match[1]}`] = match[2].trim();
    match = regex.exec(text);
  }
  return parsed;
}

function renderPythonSessionStatus(statusEl) {
  const state = pythonPlaygroundSessionId ? `active (${pythonPlaygroundSessionId.slice(0, 8)}...)` : 'inactive';
  statusEl.textContent = `Session: ${state} | var1:${pythonPlaygroundVarTypes.var1} var2:${pythonPlaygroundVarTypes.var2} var3:${pythonPlaygroundVarTypes.var3} | Shortcuts: Enter run prompt, Ctrl+Enter run Code Pad, Ctrl+L clear output`;
}

function isEnterPress(event) {
  return event.key === 'Enter' || event.code === 'Enter' || event.code === 'NumpadEnter';
}

function isCodePadRunShortcut(event) {
  return isEnterPress(event) && (event.ctrlKey || event.metaKey);
}

async function execPythonPlayground(tool, inputs, outputEl, codeText, options = {}) {
  const focusPrompt = () => {
    if (inputs.__py_command) {
      inputs.__py_command.focus();
      inputs.__py_command.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };
  const { prefix = '>>> ', clearPrompt = false } = options;
  const code = (codeText || '').trim();

  if (!pythonPlaygroundSessionId) {
    appendTerminalEntry(outputEl, '[error] No active session. Click Start Session first.', { spacer: true });
    focusPrompt();
    return;
  }
  if (!code) {
    appendTerminalEntry(outputEl, '[error] Code input is empty.', { spacer: true });
    focusPrompt();
    return;
  }

  const payload = {
    action: 'exec',
    session_id: pythonPlaygroundSessionId,
    function_code: codeText
  };

  appendTerminalEntry(outputEl, `${prefix}${code}`, { spacer: true });
  appendTerminalEntry(outputEl, '... running ...');

  try {
    const res = await fetch(tool.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!data.ok) {
      appendTerminalEntry(outputEl, `[error] ${data.error}`);
    } else {
      const out = data.result || {};
      if (out.stdout) appendTerminalEntry(outputEl, out.stdout);
      if (Object.prototype.hasOwnProperty.call(out, 'result')) {
        appendTerminalEntry(outputEl, `[result] ${pretty(out.result)}`);
      }
      if (out.stderr) appendTerminalEntry(outputEl, `[stderr]\n${out.stderr}`);
    }
    if (clearPrompt && inputs.__py_command) {
      inputs.__py_command.value = '';
    }
    focusPrompt();
  } catch (err) {
    appendTerminalEntry(outputEl, `[error] Request failed: ${err}`);
    focusPrompt();
  }
}

function pretty(value) {
  if (typeof value === 'string') return value;
  return JSON.stringify(value, null, 2);
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function highlightRegexPattern(pattern) {
  const lookaroundPrefixes = ['(?<=', '(?<!', '(?=', '(?!', '(?:', '(?P<', '(?<'];
  let i = 0;
  let html = '';

  while (i < pattern.length) {
    const char = pattern[i];
    const rest = pattern.slice(i);

    if (char === '\\') {
      const token = pattern.slice(i, Math.min(i + 2, pattern.length));
      html += `<span class="rgx-esc">${escapeHtml(token)}</span>`;
      i += token.length;
      continue;
    }

    if (char === '[') {
      let j = i + 1;
      while (j < pattern.length) {
        if (pattern[j] === '\\') {
          j += 2;
          continue;
        }
        if (pattern[j] === ']') {
          j += 1;
          break;
        }
        j += 1;
      }
      const token = pattern.slice(i, j);
      html += `<span class="rgx-class">${escapeHtml(token)}</span>`;
      i = j;
      continue;
    }

    const quantifier = rest.match(/^\{\d+(,\d*)?\}\??/);
    if (quantifier) {
      html += `<span class="rgx-quant">${escapeHtml(quantifier[0])}</span>`;
      i += quantifier[0].length;
      continue;
    }

    if (char === '(') {
      const prefix = lookaroundPrefixes.find((candidate) => rest.startsWith(candidate));
      if (prefix) {
        html += `<span class="rgx-group">${escapeHtml(prefix)}</span>`;
        i += prefix.length;
      } else {
        html += '<span class="rgx-group">(</span>';
        i += 1;
      }
      continue;
    }

    if (char === ')') {
      html += '<span class="rgx-group">)</span>';
      i += 1;
      continue;
    }

    if (char === '^' || char === '$') {
      html += `<span class="rgx-anchor">${char}</span>`;
      i += 1;
      continue;
    }

    if (char === '*' || char === '+' || char === '?') {
      html += `<span class="rgx-quant">${char}</span>`;
      i += 1;
      continue;
    }

    if (char === '|') {
      html += '<span class="rgx-op">|</span>';
      i += 1;
      continue;
    }

    if (char === '.') {
      html += '<span class="rgx-op">.</span>';
      i += 1;
      continue;
    }

    html += escapeHtml(char);
    i += 1;
  }

  return html;
}

// Regex quick reference (Python re). Each row's example is checked by tests/test_regex_cheatsheet.py:
// test.text must contain a match equal to test.expect, or for substitution rows
// re.sub(test.pattern, example, test.text) must equal test.expect.
const REGEX_REFERENCE = [
  { section: 'Character classes' },
  { tokens: ['.'], meaning: 'Any character except a newline (any character at all with the s flag)', example: 'desc.+', test: { text: 'description WAN', expect: 'description WAN' } },
  { tokens: ['\\d', '\\D'], meaning: 'A digit / anything that is not a digit', example: 'VLAN\\d+', test: { text: 'name VLAN110', expect: 'VLAN110' } },
  { tokens: ['\\w', '\\W'], meaning: 'A word character (letter, digit, _) / anything else', example: '\\w+_ID', test: { text: 'set SITE_ID 4', expect: 'SITE_ID' } },
  { tokens: ['\\s', '\\S'], meaning: 'Whitespace (space, tab, newline) / anything else', example: 'ip\\s+address', test: { text: ' ip  address 10.0.0.1', expect: 'ip  address' } },
  { tokens: ['[abc]'], meaning: 'One of the listed characters', example: '[GT]i\\S+', test: { text: 'Te1/1 Gi0/1', expect: 'Gi0/1' } },
  { tokens: ['[a-z]'], meaning: 'A character in a range', example: '[0-9a-f]{4}', test: { text: 'mac 00a1.b2c3', expect: '00a1' } },
  { tokens: ['[^abc]'], meaning: 'Any character NOT listed', example: '[^\\s,]+', test: { text: 'Gi0/1, Gi0/2', expect: 'Gi0/1' } },
  { tokens: ['[\\d.]'], meaning: 'Classes and characters combine; inside [ ] a . is a literal dot', example: '[\\d.]+', test: { text: 'ip 10.1.2.3 up', expect: '10.1.2.3' } },

  { section: 'Anchors and boundaries' },
  { tokens: ['^'], meaning: 'Start of the string; start of every line with the m flag', example: '(?m)^interface', test: { text: 'hostname r1\ninterface Gi0', expect: 'interface' } },
  { tokens: ['$'], meaning: 'End of the string; end of every line with the m flag', example: '(?m)up$', test: { text: 'Gi0 up\nGi1 down', expect: 'up' } },
  { tokens: ['\\A', '\\Z'], meaning: 'Start / end of the whole string, even with the m flag', example: '\\Ahostname', test: { text: 'hostname r1', expect: 'hostname' } },
  { tokens: ['\\b', '\\B'], meaning: 'A word boundary / not a word boundary', example: '\\bip\\b', test: { text: 'description ship ip', expect: 'ip' } },

  { section: 'Quantifiers' },
  { tokens: ['*'], meaning: '0 or more times', example: 'Gi\\d*', test: { text: 'Gi', expect: 'Gi' } },
  { tokens: ['+'], meaning: '1 or more times', example: '\\d+', test: { text: 'vlan 110', expect: '110' } },
  { tokens: ['?'], meaning: '0 or 1 time (optional)', example: 'https?://', test: { text: 'http://x', expect: 'http://' } },
  { tokens: ['{n}'], meaning: 'Exactly n times', example: '[0-9a-f]{4}', test: { text: 'aabb.ccdd', expect: 'aabb' } },
  { tokens: ['{n,}'], meaning: 'n or more times', example: '\\d{3,}', test: { text: 'as 65001', expect: '65001' } },
  { tokens: ['{n,m}'], meaning: 'Between n and m times', example: '\\d{1,3}', test: { text: '255', expect: '255' } },
  { tokens: ['*?', '+?', '??'], meaning: 'Lazy: as few times as possible', example: 'description (.+?)!', test: { text: 'description a!b!', expect: 'description a!' } },
  { tokens: ['*+', '++', '(?>...)'], meaning: 'Possessive / atomic: never gives back (Python 3.11+)', example: '\\d++', test: { text: 'vlan 110', expect: '110' } },

  { section: 'Groups and references' },
  { tokens: ['(...)'], meaning: 'Capturing group (numbered 1, 2, ... by its opening parenthesis)', example: '(Gi\\d+/\\d+)', test: { text: 'interface Gi0/1', expect: 'Gi0/1' } },
  { tokens: ['(?:...)'], meaning: 'Non-capturing group', example: '(?:up|down)', test: { text: 'is down', expect: 'down' } },
  { tokens: ['(?P<name>...)'], meaning: 'Named capturing group (Python syntax)', example: '(?P<intf>Gi\\S+)', test: { text: 'interface Gi0/1', expect: 'Gi0/1' } },
  { tokens: ['\\1'], meaning: 'Backreference: the same text group 1 matched', example: '\\b(\\w+) \\1\\b', test: { text: 'the the end', expect: 'the the' } },
  { tokens: ['(?P=name)'], meaning: 'Backreference by group name', example: '(?P<as>\\d+) (?P=as)', test: { text: '65001 65001 65002', expect: '65001 65001' } },
  { tokens: ['a|b'], meaning: 'Alternation: either side (lowest precedence: wrap it in a group)', example: 'admin (?:up|down)', test: { text: 'admin down', expect: 'admin down' } },
  { tokens: ['(?(1)yes|no)'], meaning: 'Conditional: "yes" if group 1 matched, otherwise "no"', example: '(<)?\\w+(?(1)>)', test: { text: '<core>', expect: '<core>' } },
  { tokens: ['(?#...)'], meaning: 'Comment, ignored', example: '\\d+(?#vlan id)', test: { text: 'vlan 20', expect: '20' } },

  { section: 'Lookarounds (match without consuming)' },
  { tokens: ['(?=...)'], meaning: 'Positive lookahead: followed by ...', example: '\\d+(?=Mbps)', test: { text: 'speed 100Mbps', expect: '100' } },
  { tokens: ['(?!...)'], meaning: 'Negative lookahead: NOT followed by ...', example: 'interface (?!Loopback)\\S+', test: { text: 'interface Loopback0\ninterface Gi0/1', expect: 'interface Gi0/1' } },
  { tokens: ['(?<=...)'], meaning: 'Positive lookbehind: preceded by ... (fixed width)', example: '(?<=ip address )\\S+', test: { text: ' ip address 10.0.0.1', expect: '10.0.0.1' } },
  { tokens: ['(?<!...)'], meaning: 'Negative lookbehind: NOT preceded by ...', example: '(?<!admin )down', test: { text: 'admin down, line down', expect: 'down' } },

  { section: 'Flags (also available as checkboxes)' },
  { tokens: ['(?i)'], meaning: 'Ignore case', example: '(?i)gigabit', test: { text: 'GigabitEthernet', expect: 'Gigabit' } },
  { tokens: ['(?m)'], meaning: 'Multiline: ^ and $ match at every line', example: '(?m)^!$', test: { text: 'a\n!\nb', expect: '!' } },
  { tokens: ['(?s)'], meaning: 'Dot-all: . also matches newlines', example: '(?s)interface.+?!', test: { text: 'interface Gi0\n desc x\n!', expect: 'interface Gi0\n desc x\n!' } },
  { tokens: ['(?x)'], meaning: 'Verbose: spaces and # comments in the pattern are ignored', example: '(?x) \\d+ \\. \\d+  # major.minor', test: { text: 'version 17.9', expect: '17.9' } },
  { tokens: ['(?i:...)'], meaning: 'Flags for one part of the pattern only', example: '(?i:gi)\\d', test: { text: 'GI0', expect: 'GI0' } },
  { tokens: ['(?a)'], meaning: 'ASCII-only \\w \\d \\s (no Unicode letters or digits)', example: '(?a)\\w+', test: { text: 'r1-core', expect: 'r1' } },

  { section: 'Escapes and special characters' },
  { tokens: ['\\.', '\\(', '\\['], meaning: 'Escape any of . ^ $ * + ? { } [ ] \\ | ( ) to match it literally', example: '10\\.0\\.0\\.1', test: { text: 'ping 10.0.0.1', expect: '10.0.0.1' } },
  { tokens: ['\\t', '\\n', '\\r'], meaning: 'Tab, newline, carriage return', example: 'up\\r?\\n', test: { text: 'Gi0 up\r\n', expect: 'up\r\n' } },
  { tokens: ['\\xhh', '\\uhhhh'], meaning: 'A character by its hex code', example: '\\x2d+', test: { text: 'a---b', expect: '---' } },

  { section: 'Substitution (Replace with)' },
  { tokens: ['\\1'], meaning: 'Insert what group 1 captured', example: 'Gi\\1', test: { pattern: 'GigabitEthernet(\\S+)', text: 'GigabitEthernet0/1', expect: 'Gi0/1' } },
  { tokens: ['\\g<name>'], meaning: 'Insert a named group', example: '\\g<ip>', test: { pattern: 'ip address (?P<ip>\\S+) \\S+', text: 'ip address 10.0.0.1 255.0.0.0', expect: '10.0.0.1' } },
  { tokens: ['\\g<0>'], meaning: 'Insert the whole match', example: '[\\g<0>]', test: { pattern: 'Gi\\S+', text: 'port Gi0/1', expect: 'port [Gi0/1]' } },
  { tokens: ['\\g<1>0'], meaning: 'Group 1 followed by a digit (\\10 would mean group 10)', example: '\\g<1>0', test: { pattern: '(\\d+)', text: 'vlan 11', expect: 'vlan 110' } },

  { section: 'Network recipes' },
  { tokens: ['IPv4'], meaning: 'Dotted IPv4 address (does not check 0-255)', example: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b', test: { text: 'peer 192.0.2.10 up', expect: '192.0.2.10' } },
  { tokens: ['Prefix'], meaning: 'IPv4 prefix with mask length', example: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}/\\d{1,2}\\b', test: { text: 'route 10.1.0.0/16 via x', expect: '10.1.0.0/16' } },
  { tokens: ['MAC (Cisco)'], meaning: 'MAC address in Cisco dotted format', example: '\\b[0-9a-f]{4}\\.[0-9a-f]{4}\\.[0-9a-f]{4}\\b', test: { text: 'mac 0050.56ab.cdef Gi0/1', expect: '0050.56ab.cdef' } },
  { tokens: ['MAC (colon)'], meaning: 'MAC address with colons, any case', example: '(?i)\\b(?:[0-9a-f]{2}:){5}[0-9a-f]{2}\\b', test: { text: 'hw 00:50:56:AB:CD:EF', expect: '00:50:56:AB:CD:EF' } },
  { tokens: ['Interface'], meaning: 'Interface name from a config line', example: '(?m)^interface (\\S+)', test: { text: '!\ninterface TenGigabitEthernet1/0/1', expect: 'interface TenGigabitEthernet1/0/1' } },
  { tokens: ['Block'], meaning: 'One whole config block, from interface to !', example: '(?ms)^interface Gi0/1$.*?^!', test: { text: 'interface Gi0/1\n desc x\n!\ninterface Gi0/2\n!', expect: 'interface Gi0/1\n desc x\n!' } }
];

function createRegexCheatsheet(patternInput) {
  const wrap = document.createElement('details');
  wrap.className = 'regex-cheatsheet';

  const summary = document.createElement('summary');
  summary.textContent = 'Regex quick reference';
  wrap.appendChild(summary);

  const content = document.createElement('div');
  content.className = 'regex-cheatsheet-content';
  const rows = REGEX_REFERENCE.map((r) => {
    if (r.section) return `<tr class="section-row"><td colspan="3">${escapeHtml(r.section)}</td></tr>`;
    const tokens = r.tokens.map((t) => `<code class="cs-insert" data-insert="${escapeHtml(t)}" title="Insert into the pattern">${escapeHtml(t)}</code>`).join(' ');
    return `<tr><td>${tokens}</td><td>${escapeHtml(r.meaning)}</td><td><code>${escapeHtml(r.example)}</code></td></tr>`;
  }).join('');
  content.innerHTML = `
    <input type="search" class="cs-filter" placeholder="Search the reference, e.g. lazy, named, mac, \\b" aria-label="Search the regex reference">
    <div class="regex-cheatsheet-table-wrap">
      <table class="regex-cheatsheet-table">
        <thead><tr><th>Token</th><th>Meaning</th><th>Example</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <p class="regex-tip">Click a token to insert it at the cursor in the Pattern box. Examples use Python re syntax, the same as Ansible, TextFSM and TTP.</p>
  `;
  wrap.appendChild(content);
  attachCheatsheetFilter(content);

  if (patternInput) {
    let caret = null;
    const remember = () => {
      caret = [patternInput.selectionStart, patternInput.selectionEnd];
    };
    ['keyup', 'click', 'select', 'blur'].forEach((evt) => patternInput.addEventListener(evt, remember));
    content.addEventListener('click', (event) => {
      const el = event.target.closest && event.target.closest('.cs-insert');
      if (!el) return;
      const token = el.dataset.insert;
      const [start, end] = caret || [patternInput.value.length, patternInput.value.length];
      patternInput.value = patternInput.value.slice(0, start) + token + patternInput.value.slice(end);
      const pos = start + token.length;
      patternInput.focus();
      patternInput.setSelectionRange(pos, pos);
      caret = [pos, pos];
      patternInput.dispatchEvent(new Event('input'));
    });
  }
  return wrap;
}

// Live search over a cheatsheet table: hides non-matching rows and empty sections.
function attachCheatsheetFilter(content) {
  const input = content.querySelector('.cs-filter');
  if (!input) return;
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    let section = null;
    let sectionHasMatch = false;
    const finishSection = () => {
      if (section) section.hidden = !sectionHasMatch;
    };
    content.querySelectorAll('tbody tr').forEach((tr) => {
      if (tr.classList.contains('section-row')) {
        finishSection();
        section = tr;
        sectionHasMatch = false;
        return;
      }
      const hit = !q || tr.textContent.toLowerCase().includes(q) || (section && section.textContent.toLowerCase().includes(q));
      tr.hidden = !hit;
      if (hit) sectionHasMatch = true;
    });
    finishSection();
  });
}

function buildMatchInnerHtml(text, matchStart, matchEnd, groups, matchId) {
  const innerGroups = (groups || [])
    .filter((g) => Number.isInteger(g.start) && Number.isInteger(g.end) && g.start >= matchStart && g.end <= matchEnd && g.end > g.start)
    .sort((a, b) => a.start - b.start || b.end - a.end);

  const nonOverlapping = [];
  let cursor = matchStart;
  innerGroups.forEach((g) => {
    if (g.start < cursor) return;
    nonOverlapping.push(g);
    cursor = g.end;
  });

  let html = '';
  cursor = matchStart;
  nonOverlapping.forEach((g) => {
    html += escapeHtml(text.slice(cursor, g.start));
    const groupClass = `rgx-group-hit rgx-group-p${(g.group - 1) % 10}`;
    const part = escapeHtml(text.slice(g.start, g.end)) || ' ';
    html += `<span class="${groupClass}" data-mid="${matchId}" data-gid="${g.group}">${part}</span>`;
    cursor = g.end;
  });
  html += escapeHtml(text.slice(cursor, matchEnd));
  return html;
}

// Python reports positions in code points; JavaScript strings index UTF-16 units (they differ for emoji).
function codePointToUnitMapper(text) {
  if (!/[\uD800-\uDFFF]/.test(text)) return (i) => i;
  const map = [];
  let unit = 0;
  for (const ch of text) {
    map.push(unit);
    unit += ch.length;
  }
  map.push(unit);
  return (i) => map[Math.min(i, map.length - 1)];
}

// Build the highlight layer from the /api/regex result, so what you see is exactly what Python matched.
function buildRegexHighlightsFromResult(text, data) {
  const toUnit = codePointToUnitMapper(text);
  const names = data.group_names || {};
  const matches = (data.matches || []).map((m, id) => ({
    id,
    start: toUnit(m.start),
    end: toUnit(m.end),
    value: m.match,
    groups: (m.groups || []).map((value, i) => {
      const span = (m.spans || [])[i];
      return {
        group: i + 1,
        name: names[String(i + 1)] || null,
        value,
        start: span ? toUnit(span[0]) : null,
        end: span ? toUnit(span[1]) : null
      };
    })
  }));

  if (!matches.length) {
    return { html: escapeHtml(text), meta: [], groupCount: 0 };
  }

  const segments = [];
  let nextStart = 0;
  let groupCount = 0;
  matches.forEach((matchInfo, idx) => {
    if (matchInfo.start < nextStart || matchInfo.end > text.length) return;
    segments.push(escapeHtml(text.slice(nextStart, matchInfo.start)));
    const matchClass = `rgx-hit rgx-hit-p${idx % 10}`;
    const inner = buildMatchInnerHtml(text, matchInfo.start, matchInfo.end, matchInfo.groups, matchInfo.id);
    segments.push(`<span class="${matchClass}" data-mid="${matchInfo.id}">${inner || ' '}</span>`);
    nextStart = matchInfo.end;
    groupCount += matchInfo.groups.filter((g) => g.value !== undefined && g.value !== null).length;
  });
  segments.push(escapeHtml(text.slice(nextStart)));
  return { html: segments.join(''), meta: matches, groupCount };
}

// Portability report: does this pattern behave the same in grep and on Cisco IOS?
function renderRegexPortability(container, report) {
  container.innerHTML = '';
  if (!report || !report.length) {
    container.hidden = true;
    return;
  }
  container.hidden = false;
  const icons = { ok: '\u2713', warn: '!', error: '\u2717' };
  const title = document.createElement('div');
  title.className = 'rp-title';
  title.textContent = 'Will this pattern work elsewhere?';
  container.appendChild(title);
  const list = document.createElement('ul');
  list.className = 'rp-list';
  report.forEach((r) => {
    const li = document.createElement('li');
    li.className = `rp-item rp-${r.level}`;
    const hints = (r.hints || []).map((h) => `<li>${escapeHtml(h)}</li>`).join('');
    li.innerHTML = `
      <span class="rp-icon" aria-hidden="true">${icons[r.level] || '?'}</span>
      <div class="rp-body">
        <div><strong>${escapeHtml(r.label)}</strong> <span class="rp-engine">${r.engine === 'tested' ? 'tested' : 'rules'}</span></div>
        <div class="rp-summary">${escapeHtml(r.summary || '')}</div>
        ${hints ? `<ul class="rp-hints">${hints}</ul>` : ''}
      </div>`;
    list.appendChild(li);
  });
  container.appendChild(list);
}

// --- Regex Copy as (pure; tests/test_regex_copy_as.py runs it with Node) ----------------------

// Capturing groups in a Python pattern: ( not escaped, not in [...], and not (?: (?= (?! (?<= (?<!
// (?P<name> counts; so does a plain (.
function regexCaptureCount(pattern) {
  let count = 0;
  let inClass = false;
  for (let i = 0; i < pattern.length; i += 1) {
    const c = pattern[i];
    if (c === '\\') {
      i += 1;
    } else if (inClass) {
      if (c === ']') inClass = false;
    } else if (c === '[') {
      inClass = true;
      if (pattern[i + 1] === '^') i += 1;
      if (pattern[i + 1] === ']') i += 1; // a ] right after [ or [^ is a literal
    } else if (c === '(') {
      if (pattern[i + 1] !== '?') count += 1;
      else if (pattern.slice(i + 1, i + 4) === '?P<') count += 1;
    }
  }
  return count;
}

// A Python string literal: r'...' when possible, else r"...", else a normal string with escapes.
function pyStringLiteral(s) {
  const oddTrailing = (s.match(/\\+$/) || [''])[0].length % 2 === 1;
  const multiLine = /[\r\n]/.test(s);
  if (!oddTrailing && !multiLine && !s.includes("'")) return `r'${s}'`;
  if (!oddTrailing && !multiLine && !s.includes('"')) return `r"${s}"`;
  return `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t')}'`;
}

// A double-quoted Jinja string (Jinja decodes it with Python's unicode-escape rules).
function jinjaStringLiteral(s) {
  return `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t')}"`;
}

const PY_FLAG_NAMES = { i: 're.I', m: 're.M', s: 're.S', x: 're.X' };

// A double-quoted SPL string. SPL turns \\ into \ and \" into ", and keeps other escapes such
// as \d as they are (Splunk's own rex examples write "\d+" inside quotes). So only a regex \\
// (a literal backslash) needs doubling, and every " needs a backslash.
function splStringLiteral(s) {
  let out = '';
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (c === '\\') {
      const next = s[i + 1];
      if (next === '\\') out += '\\\\\\\\';
      else if (next === '"') out += '\\"';
      else if (next === undefined) out += '\\\\';
      else if (next === '\n') out += '\\n';
      else out += `\\${next}`;
      if (next !== undefined) i += 1;
    } else if (c === '"') out += '\\"';
    else if (c === '\n') out += '\\n';
    else if (c === '\r') out += '\\r';
    else if (c === '\t') out += '\\t';
    else out += c;
  }
  return `"${out}"`;
}

// Escape the sed delimiter: every / that is not already escaped becomes \/.
function sedEscapeSlash(s) {
  let out = '';
  for (let i = 0; i < s.length; i += 1) {
    if (s[i] === '\\' && i + 1 < s.length) {
      out += s[i] + s[i + 1];
      i += 1;
    } else out += s[i] === '/' ? '\\/' : s[i];
  }
  return out;
}

// The pattern as Python, Ansible, TextFSM and grep. opts: {pattern, flags, replace, replacement,
// grepPcre (true when only grep -P matches like Python)}. Returns [{id, label, code, notes}].
function regexCopyAs(opts) {
  const pattern = opts.pattern || '';
  const flags = (opts.flags || '').split('').filter((f) => PY_FLAG_NAMES[f]);
  const replace = !!opts.replace;
  const replacement = opts.replacement || '';
  const groups = regexCaptureCount(pattern);
  const out = [];

  // Python
  const pyFlags = flags.length ? `, flags=${flags.map((f) => PY_FLAG_NAMES[f]).join(' | ')}` : '';
  const pyNotes = [];
  let pyCode;
  if (replace) {
    pyCode = `import re\n\nresult = re.sub(${pyStringLiteral(pattern)}, ${pyStringLiteral(replacement)}, text${pyFlags})`;
  } else {
    pyCode = `import re\n\nmatches = re.findall(${pyStringLiteral(pattern)}, text${pyFlags})`;
    if (groups === 1) pyNotes.push('With one group, findall returns that group\'s text, not the whole match.');
    if (groups > 1) pyNotes.push(`With ${groups} groups, findall returns tuples of the groups. Use re.finditer(...) and m.group(0) for whole matches.`);
  }
  out.push({ id: 'python', label: 'Python', code: pyCode, notes: pyNotes });

  // Ansible: the regex in a double-quoted Jinja string, the expression in a single-quoted YAML scalar.
  // regex_* only read ignorecase and multiline, so s and x go into the pattern as (?s) / (?x).
  const inline = flags.filter((f) => f === 's' || f === 'x').join('');
  const ansiblePattern = inline ? `(?${inline})${pattern}` : pattern;
  const kw = [];
  if (flags.includes('i')) kw.push('ignorecase=true');
  if (flags.includes('m')) kw.push('multiline=true');
  const args = [jinjaStringLiteral(ansiblePattern)];
  if (replace) args.push(jinjaStringLiteral(replacement));
  args.push(...kw);
  const expr = `{{ text | ${replace ? 'regex_replace' : 'regex_search'}(${args.join(', ')}) }}`;
  const ansibleNotes = replace ? [] : ['regex_search gives the first match only (None when nothing matches); regex_findall gives every match.'];
  if (inline) ansibleNotes.push(`regex_search and regex_replace only take ignorecase and multiline, so (?${inline}) was added to the pattern.`);
  out.push({ id: 'ansible', label: 'Ansible', code: `msg: '${expr.replace(/'/g, "''")}'`, notes: ansibleNotes });

  // TextFSM
  const fsmNotes = [];
  if (groups) fsmNotes.push(`The pattern has ${groups} capturing group${groups === 1 ? '' : 's'} of its own. In a Value, use (?:...) inside, or TextFSM captures the wrong text.`);
  if (flags.length) fsmNotes.push('TextFSM has no flags: write them into the pattern (for example [Gg]i instead of the i flag).');
  if (replace) fsmNotes.push('TextFSM only captures; it does not replace.');
  out.push({ id: 'textfsm', label: 'TextFSM', code: `Value NAME (${pattern})`, notes: fsmNotes });

  // Splunk SPL: PCRE, no flag options (inline flags instead), whole events (multi-line) by default.
  const splFlags = flags.join('');
  const splPattern = splFlags ? `(?${splFlags})${pattern}` : pattern;
  const named = (pattern.match(/\(\?P?<(?![=!])/g) || []).length;
  const splNotes = splFlags ? [`SPL has no flag options, so (?${splFlags}) was added to the pattern.`] : [];
  if (replace) {
    const sedNotes = [...splNotes];
    let sedReplacement = replacement.replace(/\\g<(\d)>/g, '\\$1');
    if (/\\g<\D/.test(sedReplacement)) sedNotes.push('sed mode has no named backreferences (\\g<name>): use \\1 to \\9.');
    if (/\\(?:[1-9]\d|g<\d\d)/.test(replacement)) sedNotes.push('sed mode only has \\1 to \\9 (one digit).');
    if (replacement.includes('&')) sedNotes.push('In sed, & may stand for the whole match: write \\& for a literal &.');
    sedNotes.push('Replaces in the event text at search time; /g replaces every match (a number instead replaces only that match).');
    out.push({ id: 'splunk_sed', label: 'Splunk (rex mode=sed)', code: `| rex field=_raw mode=sed ${splStringLiteral(`s/${sedEscapeSlash(splPattern)}/${sedEscapeSlash(sedReplacement)}/g`)}`, notes: sedNotes });
  } else {
    const rexNotes = [...splNotes];
    if (!named) rexNotes.push('rex makes fields only from named groups, e.g. (?<intf>Gi\\S+): this pattern has none.');
    else if (groups > named) rexNotes.push('Unnamed groups do not become fields; use (?:...) for groups you do not need.');
    rexNotes.push('rex takes the first match in each event; add max_match=0 for every match (multivalue fields).');
    out.push({ id: 'splunk_rex', label: 'Splunk (rex: extract fields)', code: `| rex field=_raw ${splStringLiteral(splPattern)}`, notes: rexNotes });
    out.push({ id: 'splunk_regex', label: 'Splunk (regex: keep matching events)', code: `| regex _raw=${splStringLiteral(splPattern)}`, notes: ['Use _raw!="..." to drop the matching events instead.'] });
  }

  // grep
  const grepNotes = [];
  const grepFlags = [opts.grepPcre ? '-P' : '-E'];
  if (flags.includes('i')) grepFlags.push('-i');
  if (opts.grepPcre) grepNotes.push('Uses -P (PCRE): the portability check says grep -E does not match like Python.');
  if (flags.includes('s') || flags.includes('x')) grepNotes.push('grep matches line by line and has no s or x flag (grep -P accepts (?x) in the pattern).');
  if (/[\r\n]/.test(pattern)) grepNotes.push('grep reads each line of a multi-line pattern as a separate pattern.');
  if (replace) grepNotes.push('grep only finds lines; to replace, use sed -E (with \\1 for groups).');
  out.push({ id: 'grep', label: 'grep', code: `grep ${grepFlags.join(' ')} ${shellQuote(pattern)} file.txt`, notes: grepNotes });
  return out;
}

// --- end Regex Copy as

// ---- Regex explanation (Python re syntax) -----------------------------------------------

const RX_ESCAPES = {
  d: 'A digit (0-9, plus other Unicode digits unless the a flag is set)',
  D: 'Any character that is not a digit',
  w: 'A word character: letter, digit or underscore',
  W: 'Any character that is not a word character',
  s: 'A whitespace character (space, tab, newline, ...)',
  S: 'Any character that is not whitespace',
  b: 'A word boundary: between a word character and a non-word character (or the start/end)',
  B: 'Not a word boundary',
  A: 'The start of the string (only there, even with the m flag)',
  Z: 'The end of the string (only there, even with the m flag)',
  n: 'A newline (line feed)',
  t: 'A tab',
  r: 'A carriage return',
  f: 'A form feed',
  v: 'A vertical tab',
  a: 'The bell character (BEL)'
};

const RX_FLAG_NAMES = {
  a: 'a (ASCII-only \\w \\d \\s)',
  i: 'i (ignore case)',
  L: 'L (locale)',
  m: 'm (^ and $ per line)',
  s: 's (dot matches newline)',
  u: 'u (Unicode)',
  x: 'x (verbose)'
};

function showChar(c) {
  if (c === ' ') return 'a space';
  if (c === '\t') return 'a tab';
  if (c === '\n') return 'a newline';
  return `"${c}"`;
}

/**
 * Parse a Python regex into a tree of nodes {type, start, end, desc, children, quant?, group?}.
 * Best effort: on a syntax problem it records an error and keeps going, so the explanation
 * still covers the rest of the pattern.
 */
function explainRegex(pattern, flagString) {
  const p = pattern;
  let i = 0;
  let groupNo = 0;
  const groupNames = {};
  const errors = [];
  const flags = new Set((flagString || '').split(''));
  const lead = p.match(/^\(\?([aiLmsux]+)\)/);
  if (lead) lead[1].split('').forEach((f) => flags.add(f));

  const mk = (type, start, end, desc, extra = {}) => ({ type, start, end, desc, children: [], ...extra });
  const fail = (message, start, end) => {
    errors.push({ message, start, end });
    return mk('error', start, end, message, { error: true });
  };
  const caseNote = () => (flags.has('i') ? ' (case-insensitive)' : ' (case-sensitive)');
  const nodeEnd = (n) => (n.quant ? n.quant.end : n.end);

  function parseEscape(inClass) {
    const start = i;
    const c = p[i + 1];
    if (c === undefined) {
      i += 1;
      return fail('The pattern ends with a backslash: nothing to escape', start, i);
    }
    if (c === '0' || (inClass && /[0-7]/.test(c)) || (/[0-7]/.test(c) && /^[0-7]{3}/.test(p.slice(i + 1)))) {
      const m = p.slice(i + 1).match(/^[0-7]{1,3}/)[0];
      i += 1 + m.length;
      const ch = String.fromCharCode(parseInt(m, 8));
      return mk('literal', start, i, '', { value: ch, label: `Octal escape: the character with code ${parseInt(m, 8)}` });
    }
    if (/[1-9]/.test(c) && !inClass) {
      const m = p.slice(i + 1).match(/^[0-9]{1,2}/)[0];
      i += 1 + m.length;
      const n = Number(m);
      if (n > groupNo) return fail(`Backreference \\${n} refers to group ${n}, which does not exist (yet)`, start, i);
      return mk('backref', start, i, `Backreference: matches exactly the text that group ${n} matched`, { refGroup: n });
    }
    const hex = { x: 2, u: 4, U: 8 }[c];
    if (hex) {
      const m = p.slice(i + 2, i + 2 + hex);
      i += 2 + hex;
      if (!new RegExp(`^[0-9a-fA-F]{${hex}}$`).test(m)) return fail(`\\${c} needs exactly ${hex} hex digits`, start, i);
      const code = parseInt(m, 16);
      const ch = code <= 0x10ffff ? String.fromCodePoint(code) : '?';
      return mk('literal', start, i, '', { value: ch, label: `Hex escape: the character U+${code.toString(16).toUpperCase().padStart(4, '0')}` });
    }
    if (c === 'N' && p[i + 2] === '{') {
      const close = p.indexOf('}', i + 3);
      i = close === -1 ? p.length : close + 1;
      return mk('literal', start, i, `A character by its Unicode name: ${p.slice(start + 3, i - 1)}`, { value: '?' });
    }
    i += 2;
    if (inClass && c === 'b') return mk('literal', start, i, '', { value: '\b', label: 'A backspace character' });
    if (inClass && 'ABZ'.includes(c)) return fail(`\\${c} is not allowed inside a character set`, start, i);
    if (RX_ESCAPES[c]) {
      const charLike = 'ntrfva'.includes(c);
      if (charLike) return mk('literal', start, i, '', { value: { n: '\n', t: '\t', r: '\r', f: '\f', v: '\v', a: '\x07' }[c], label: RX_ESCAPES[c] });
      const zeroWidth = 'bBAZ'.includes(c);
      return mk(zeroWidth ? 'anchor' : 'set', start, i, RX_ESCAPES[c]);
    }
    if (/[A-Za-z]/.test(c)) return fail(`Bad escape \\${c}: Python rejects unknown letter escapes`, start, i);
    return mk('literal', start, i, '', { value: c, label: `The character ${showChar(c)}, escaped so it is matched literally` });
  }

  function parseClass() {
    const start = i;
    i += 1;
    const negated = p[i] === '^';
    if (negated) i += 1;
    const items = [];
    let first = true;
    let posixWarning = false;
    while (i < p.length && (p[i] !== ']' || first)) {
      first = false;
      if (p.startsWith('[:', i)) posixWarning = true;
      const s = i;
      let left;
      if (p[i] === '\\') {
        left = parseEscape(true);
      } else {
        left = mk('literal', s, i + 1, '', { value: p[i] });
        i += 1;
      }
      if (left.type === 'literal' && p[i] === '-' && p[i + 1] !== undefined && p[i + 1] !== ']') {
        i += 1;
        let right;
        if (p[i] === '\\') {
          right = parseEscape(true);
        } else {
          right = mk('literal', i, i + 1, '', { value: p[i] });
          i += 1;
        }
        if (right.type !== 'literal') {
          items.push(fail('A range needs a single character on both sides', s, i));
        } else if (right.value.codePointAt(0) < left.value.codePointAt(0)) {
          items.push(fail(`Bad range: "${left.value}" comes after "${right.value}"`, s, i));
        } else {
          items.push(mk('range', s, i, `A character in the range ${showChar(left.value)} to ${showChar(right.value)}${caseNote()}`));
        }
        continue;
      }
      if (left.type === 'literal') left.desc = left.label || `The character ${showChar(left.value)}`;
      items.push(left);
    }
    let end;
    if (i >= p.length) {
      end = p.length;
      errors.push({ message: 'Missing ] to close the character set', start, end: start + 1 });
    } else {
      i += 1;
      end = i;
    }
    const node = mk('class', start, end, negated
      ? 'Character set (negated): any single character that is NOT listed below'
      : 'Character set: any single character listed below');
    node.children = items;
    if (posixWarning) {
      node.children.unshift(mk('warn', start, end, 'Python does not support POSIX classes like [:digit:]: this is read as individual characters (Python warns "possible nested set"). Use \\d or [0-9].', { warn: true }));
    }
    return node;
  }

  function parseGroup() {
    const start = i;
    i += 1;
    let node;
    const saved = new Set(flags);
    if (p[i] === '?') {
      const rest = p.slice(i);
      let m;
      if (rest.startsWith('?:')) {
        i += 2;
        node = mk('group', start, start, 'Non-capturing group: groups the pattern without capturing it');
      } else if ((m = rest.match(/^\?P<([^>]*)>/))) {
        i += m[0].length;
        groupNo += 1;
        groupNames[m[1]] = groupNo;
        node = mk('group', start, start, `Named capturing group "${m[1]}" (group ${groupNo})`, { group: groupNo });
      } else if ((m = rest.match(/^\?P=([^)]*)\)/))) {
        i += m[0].length;
        if (!(m[1] in groupNames)) return fail(`Backreference to unknown group name "${m[1]}"`, start, i);
        return mk('backref', start, i, `Backreference: matches exactly the text that group "${m[1]}" matched`, { refGroup: groupNames[m[1]] });
      } else if (rest.startsWith('?=') || rest.startsWith('?!')) {
        const neg = rest[1] === '!';
        i += 2;
        node = mk('look', start, start, neg
          ? 'Negative lookahead: the text that follows must NOT match this (nothing is consumed)'
          : 'Positive lookahead: the text that follows must match this (nothing is consumed)');
      } else if (rest.startsWith('?<=') || rest.startsWith('?<!')) {
        const neg = rest[2] === '!';
        i += 3;
        node = mk('look', start, start, neg
          ? 'Negative lookbehind: the text just before must NOT match this (fixed width only)'
          : 'Positive lookbehind: the text just before must match this (fixed width only)');
      } else if ((m = rest.match(/^\?<([A-Za-z_]\w*)>/))) {
        i += m[0].length;
        groupNo += 1;
        groupNames[m[1]] = groupNo;
        errors.push({ message: 'Python does not support (?<name>...): use (?P<name>...)', start, end: i });
        node = mk('group', start, start, `Named group "${m[1]}" in .NET/JavaScript/PCRE syntax: Python needs (?P<${m[1]}>...)`, { group: groupNo, error: true });
      } else if (rest.startsWith('?#')) {
        const close = p.indexOf(')', i);
        i = close === -1 ? p.length : close + 1;
        return mk('comment', start, i, 'Comment: ignored');
      } else if (rest.startsWith('?>')) {
        i += 2;
        node = mk('group', start, start, 'Atomic group: once it has matched, the engine never backtracks into it (Python 3.11+)');
      } else if ((m = rest.match(/^\?\(([^)]*)\)/))) {
        i += m[0].length;
        const ref = /^\d+$/.test(m[1]) ? `group ${m[1]}` : `group "${m[1]}"`;
        node = mk('cond', start, start, `Conditional: if ${ref} matched, match the first alternative, otherwise the second`);
      } else if ((m = rest.match(/^\?([aiLmsux]*)(?:-([imsx]*))?(:|\))/))) {
        i += m[0].length;
        const on = m[1].split('').filter(Boolean).map((f) => RX_FLAG_NAMES[f] || f);
        const off = (m[2] || '').split('').filter(Boolean).map((f) => RX_FLAG_NAMES[f] || f);
        if (m[3] === ')') {
          if (start !== 0) return fail('Global inline flags like (?i) must be at the very start of the pattern (Python 3.11+)', start, i);
          return mk('flags', start, i, `Inline flags for the whole pattern: ${on.join(', ')}`);
        }
        m[1].split('').forEach((f) => flags.add(f));
        (m[2] || '').split('').forEach((f) => flags.delete(f));
        node = mk('group', start, start, `Group with flags for this part only:${on.length ? ` on ${on.join(', ')}` : ''}${off.length ? `; off ${off.join(', ')}` : ''}`);
      } else {
        i += 1;
        return fail('Unknown group type after (?', start, i);
      }
    } else {
      groupNo += 1;
      node = mk('group', start, start, `Capturing group ${groupNo}`, { group: groupNo });
    }
    node.children = parseAlternation(1);
    if (p[i] === ')') {
      i += 1;
    } else {
      errors.push({ message: 'Missing ) to close this group', start, end: start + 1 });
    }
    node.end = i;
    flags.clear();
    saved.forEach((f) => flags.add(f));
    return node;
  }

  function parseQuantifier() {
    const start = i;
    const m = p.slice(i).match(/^(?:\*|\+|\?|\{(\d*)(,?)(\d*)\})/);
    if (!m) return null;
    if (m[0][0] === '{' && m[1] === '' && m[3] === '' && m[2] === '') return null;
    i += m[0].length;
    let count;
    if (m[0] === '*') count = 'zero or more times';
    else if (m[0] === '+') count = 'one or more times';
    else if (m[0] === '?') count = 'zero or one time (optional)';
    else if (!m[2]) count = `exactly ${m[1]} time${m[1] === '1' ? '' : 's'}`;
    else if (m[3] === '') count = `${m[1] || 0} or more times`;
    else count = `between ${m[1] || 0} and ${m[3]} times`;
    let mode = 'as many times as possible, giving back as needed (greedy)';
    if (p[i] === '?') {
      mode = 'as few times as possible, expanding as needed (lazy)';
      i += 1;
    } else if (p[i] === '+') {
      mode = 'as many times as possible, without giving back (possessive, Python 3.11+)';
      i += 1;
    }
    if (m[1] && m[3] && Number(m[1]) > Number(m[3])) return fail(`Bad repeat {${m[1]},${m[3]}}: the minimum is larger than the maximum`, start, i);
    const exact = m[0][0] === '{' && !m[2];
    return mk('quant', start, i, `Quantifier: the previous token ${count}${exact ? '' : `, ${mode}`}`);
  }

  function parseAtom() {
    const start = i;
    const c = p[i];
    if (flags.has('x')) {
      if (/\s/.test(c)) {
        i += 1;
        return null;
      }
      if (c === '#') {
        const nl = p.indexOf('\n', i);
        i = nl === -1 ? p.length : nl;
        return mk('comment', start, i, 'Comment: ignored (verbose mode)');
      }
    }
    if (c === '(') return parseGroup();
    if (c === '[') return parseClass();
    if (c === '\\') return parseEscape(false);
    i += 1;
    if (c === '.') return mk('set', start, i, flags.has('s') ? 'Any character, including a newline (s flag)' : 'Any character except a newline');
    if (c === '^') return mk('anchor', start, i, flags.has('m') ? 'The start of a line (m flag)' : 'The start of the string');
    if (c === '$') return mk('anchor', start, i, flags.has('m') ? 'The end of a line (m flag)' : 'The end of the string (or just before a newline at the very end)');
    if ('*+?'.includes(c)) return fail(`Nothing to repeat: the quantifier ${c} needs a token before it`, start, i);
    if (c === '{' && /^\{\d*,?\d*\}/.test(p.slice(start)) && p.slice(start, start + 2) !== '{}') {
      i = start;
      parseQuantifier();
      return fail('Nothing to repeat: this {} quantifier needs a token before it', start, i);
    }
    return mk('literal', start, i, '', { value: c });
  }

  function parseSequence(depth) {
    const items = [];
    while (i < p.length && p[i] !== '|' && !(p[i] === ')' && depth > 0)) {
      if (p[i] === ')') {
        items.push(fail('Unbalanced parenthesis: this ) has no matching (', i, i + 1));
        i += 1;
        continue;
      }
      const atom = parseAtom();
      if (!atom) continue;
      if (!['comment', 'flags', 'error'].includes(atom.type)) {
        const q = parseQuantifier();
        if (q) atom.quant = q;
      }
      const prev = items[items.length - 1];
      if (atom.type === 'literal' && !atom.quant && !atom.label && prev && prev.type === 'literal' && !prev.quant && !prev.label) {
        prev.value += atom.value;
        prev.end = atom.end;
        continue;
      }
      items.push(atom);
    }
    items.forEach((n) => {
      if (n.type === 'literal') {
        n.desc = n.label || (n.value.length > 1
          ? `Matches the text "${n.value}" literally${caseNote()}`
          : `Matches ${showChar(n.value)} literally${caseNote()}`);
      }
    });
    return items;
  }

  function parseAlternation(depth) {
    const start = i;
    const branches = [parseSequence(depth)];
    const bars = [];
    while (p[i] === '|') {
      bars.push(i);
      i += 1;
      branches.push(parseSequence(depth));
    }
    if (branches.length === 1) return branches[0];
    const alt = mk('alt', start, i, `Alternation: matches one of ${branches.length} alternatives, tried left to right`);
    alt.children = branches.map((items, k) => {
      const s = items.length ? items[0].start : (k === 0 ? start : bars[k - 1] + 1);
      const e = items.length ? nodeEnd(items[items.length - 1]) : s;
      const b = mk('branch', s, e, items.length ? `Alternative ${k + 1}` : `Alternative ${k + 1}: empty (always matches)`);
      b.children = items;
      return b;
    });
    return [alt];
  }

  const tree = parseAlternation(0);
  return { tree, errors, groupCount: groupNo, flags: Array.from(flags).join('') };
}

function flattenRegexTree(nodes, out = []) {
  nodes.forEach((n) => {
    out.push(n);
    flattenRegexTree(n.children || [], out);
    if (n.quant) out.push(n.quant);
  });
  return out;
}

// The smallest token under the cursor.
function regexNodeAt(flat, index) {
  let best = null;
  flat.forEach((n) => {
    if (n.type === 'warn') return;
    if (index >= n.start && index < n.end && (!best || n.end - n.start < best.end - best.start)) best = n;
  });
  return best;
}

function renderRegexExplanation(container, pattern, result) {
  const rows = [];
  const tokenText = (n) => {
    const t = pattern.slice(n.start, n.end);
    return t.length > 48 ? `${t.slice(0, 47)}…` : t;
  };
  const addRows = (nodes, depth) => {
    nodes.forEach((n) => {
      const cls = ['rx-row'];
      if (n.error) cls.push('rx-error');
      if (n.warn) cls.push('rx-warn');
      const chip = n.group ? ` rx-gchip rgx-group-p${(n.group - 1) % 10}` : '';
      rows.push(`<div class="${cls.join(' ')}" data-s="${n.start}" data-e="${n.end}"${n.group ? ` data-group="${n.group}"` : ''} style="padding-left:${0.35 + depth * 1.1}rem">`
        + `${n.type === 'warn' ? '<span class="rx-token rx-token-note">note</span>' : `<code class="rx-token${chip}">${escapeHtml(tokenText(n)) || '&nbsp;'}</code>`}`
        + `<span class="rx-desc">${escapeHtml(n.desc)}</span></div>`);
      addRows(n.children || [], depth + 1);
      if (n.quant) {
        const q = n.quant;
        rows.push(`<div class="rx-row" data-s="${q.start}" data-e="${q.end}" style="padding-left:${0.35 + (depth + 1) * 1.1}rem">`
          + `<code class="rx-token">${escapeHtml(tokenText(q))}</code><span class="rx-desc">${escapeHtml(q.desc)}</span></div>`);
      }
    });
  };
  if (!pattern) {
    container.innerHTML = '<div class="rx-empty">Type a pattern to see it explained token by token.</div>';
    return;
  }
  addRows(result.tree, 0);
  const flagNote = result.flags ? ` · flags: ${result.flags.split('').map((f) => RX_FLAG_NAMES[f] || f).join(', ')}` : '';
  const groupNote = `${result.groupCount} capturing group${result.groupCount === 1 ? '' : 's'}`;
  const errorNote = result.errors.length
    ? `<div class="rx-problems">${result.errors.map((e) => `<div>✗ ${escapeHtml(e.message)} (at position ${e.start})</div>`).join('')}</div>`
    : '';
  container.innerHTML = `<div class="rx-summary">Python re · ${groupNote}${escapeHtml(flagNote)}</div>${errorNote}${rows.join('')}`;
}

// Per-tool callbacks that receive each API result (from Run or auto preview).
const toolResultHooks = {};
// Tools that send their own request and draw their own result (Run button and Ctrl+Enter).
const toolRunners = {};

// ---- Hover tooltips shared by several tools ---------------------------------------------

const sharedTip = (() => {
  let el = null;
  const ensure = () => {
    if (!el) {
      el = document.createElement('div');
      el.className = 'regex-hover-tip';
      el.hidden = true;
      document.body.appendChild(el);
    }
    return el;
  };
  return {
    show(x, y, html) {
      const tip = ensure();
      tip.innerHTML = html;
      tip.hidden = false;
      const margin = 14;
      const rect = tip.getBoundingClientRect();
      tip.style.left = `${Math.max(8, Math.min(x + margin, window.innerWidth - rect.width - 8))}px`;
      tip.style.top = `${Math.max(8, Math.min(y + margin, window.innerHeight - rect.height - 8))}px`;
    },
    hide() {
      if (el) el.hidden = true;
    }
  };
})();

// Put a highlight layer behind a textarea's text (same technique as the Regex Tester).
function attachOverlay(textarea) {
  const editor = document.createElement('div');
  editor.className = 'overlay-editor';
  const layer = document.createElement('pre');
  layer.className = 'overlay-layer';
  layer.setAttribute('aria-hidden', 'true');
  textarea.classList.add('overlay-input');
  textarea.wrap = 'off';
  textarea.spellcheck = false;
  textarea.parentNode.insertBefore(editor, textarea);
  editor.append(layer, textarea);
  const sync = () => {
    layer.scrollTop = textarea.scrollTop;
    layer.scrollLeft = textarea.scrollLeft;
  };
  textarea.addEventListener('scroll', sync);
  const render = (html) => {
    layer.innerHTML = html + (textarea.value.endsWith('\n') ? '' : '\n');
    sync();
  };
  const plain = () => render(escapeHtml(textarea.value));
  textarea.addEventListener('input', plain); // positions are stale once the text changes
  plain();
  return { render, plain };
}

// Ranges [{start, end, cls}] to highlight HTML; overlapping ranges are skipped.
function rangesToHtml(text, ranges) {
  let html = '';
  let pos = 0;
  ranges.slice().sort((a, b) => a.start - b.start || b.end - a.end).forEach((r) => {
    if (r.start < pos || r.end <= r.start) return;
    html += escapeHtml(text.slice(pos, r.start));
    html += `<span class="${r.cls}">${escapeHtml(text.slice(r.start, r.end))}</span>`;
    pos = r.end;
  });
  return html + escapeHtml(text.slice(pos));
}

// Show a tooltip while the mouse moves over a textarea; describe(index) returns HTML or null.
function attachTextareaHover(textarea, describe) {
  textarea.addEventListener('mousemove', (event) => {
    const html = describe(indexFromMouseInTextarea(event, textarea), event);
    if (html) sharedTip.show(event.clientX, event.clientY, html);
    else sharedTip.hide();
  });
  ['mouseleave', 'blur', 'scroll', 'input'].forEach((evt) => textarea.addEventListener(evt, () => sharedTip.hide()));
}

function lineStarts(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '\n') starts.push(i + 1);
  }
  return starts;
}

function lineOfIndex(starts, index) {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= index) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

function tipPreview(value, max = 90) {
  const s = String(value ?? '');
  return s.length > max ? `${s.slice(0, max)}…` : s;
}

// Positions of every value (and its key) in a JSON text: [{path, start, end, key: [s, e] | null, type}].
function jsonNodePositions(text) {
  const found = [];
  let i = 0;
  const fail = () => {
    throw new Error('invalid JSON');
  };
  const ws = () => {
    while (i < text.length && ' \t\r\n'.includes(text[i])) i += 1;
  };
  const str = () => {
    const s = i;
    i += 1;
    while (i < text.length && text[i] !== '"') {
      if (text[i] === '\\') i += 1;
      i += 1;
    }
    if (i >= text.length) fail();
    i += 1;
    return [s, i];
  };
  const value = (path, keySpan) => {
    ws();
    const start = i;
    const ch = text[i];
    if (ch === '{' || ch === '[') {
      const isObject = ch === '{';
      const node = { path, start, end: start, key: keySpan, type: isObject ? 'object' : 'array' };
      found.push(node);
      i += 1;
      ws();
      if (text[i] === (isObject ? '}' : ']')) {
        i += 1;
      } else {
        for (let n = 0; ; n += 1) {
          ws();
          if (isObject) {
            if (text[i] !== '"') fail();
            const [ks, ke] = str();
            const key = JSON.parse(text.slice(ks, ke));
            ws();
            if (text[i] !== ':') fail();
            i += 1;
            value([...path, key], [ks, ke]);
          } else {
            value([...path, n], null);
          }
          ws();
          if (text[i] === ',') {
            i += 1;
          } else if (text[i] === (isObject ? '}' : ']')) {
            i += 1;
            break;
          } else {
            fail();
          }
        }
      }
      node.end = i;
      return;
    }
    if (ch === '"') {
      str();
    } else {
      while (i < text.length && !',]}\n\r\t '.includes(text[i])) i += 1;
      if (i === start) fail();
    }
    found.push({ path, start, end: i, key: keySpan, type: 'scalar' });
  };
  try {
    value([], null);
    return { ok: true, nodes: found };
  } catch (err) {
    return { ok: false, nodes: found };
  }
}

// The deepest JSON node under the cursor (on its key or its value).
function jsonNodeAt(nodes, index) {
  let best = null;
  nodes.forEach((n) => {
    const onKey = n.key && index >= n.key[0] && index < n.key[1];
    const onValue = index >= n.start && index < n.end;
    if ((onKey || onValue) && (!best || n.path.length > best.path.length)) best = n;
  });
  return best;
}

function jsonPathDisplay(path) {
  return '$' + path.map((p) => (typeof p === 'number' ? `[${p}]` : /^[A-Za-z_][A-Za-z0-9_]*$/.test(p) ? `.${p}` : `[${JSON.stringify(p)}]`)).join('');
}

function jmespathOf(path) {
  if (!path.length) return '@';
  let out = '';
  path.forEach((p) => {
    if (typeof p === 'number') {
      out += `[${p}]`;
    } else {
      const ident = /^[A-Za-z_][A-Za-z0-9_]*$/.test(p) ? p : JSON.stringify(p);
      out += out ? `.${ident}` : ident;
    }
  });
  return out;
}

// Elements of an XML text in document order, with positions and an lxml-style XPath.
function xmlElementPositions(text) {
  const els = [];
  const stack = [];
  let i = 0;
  while (i < text.length) {
    const lt = text.indexOf('<', i);
    if (lt === -1) break;
    const skipTo = (marker, from) => {
      const e = text.indexOf(marker, from);
      return e === -1 ? text.length : e + marker.length;
    };
    if (text.startsWith('<!--', lt)) { i = skipTo('-->', lt + 4); continue; }
    if (text.startsWith('<![CDATA[', lt)) { i = skipTo(']]>', lt); continue; }
    if (text.startsWith('<?', lt)) { i = skipTo('?>', lt); continue; }
    if (text.startsWith('<!', lt)) { i = skipTo('>', lt); continue; }
    let j = lt + 1;
    let quote = null;
    while (j < text.length) {
      const c = text[j];
      if (quote) {
        if (c === quote) quote = null;
      } else if (c === '"' || c === "'") {
        quote = c;
      } else if (c === '>') {
        break;
      }
      j += 1;
    }
    if (j >= text.length) break;
    const raw = text.slice(lt, j + 1);
    if (raw[1] === '/') {
      const el = stack.pop();
      if (el) {
        el.end = j + 1;
        el.innerEnd = lt;
      }
      i = j + 1;
      continue;
    }
    const name = (raw.match(/^<\s*([^\s/>]+)/) || [])[1] || '?';
    const parent = stack.length ? stack[stack.length - 1] : null;
    const el = {
      index: els.length,
      name,
      start: lt,
      tagEnd: j + 1,
      end: j + 1,
      innerStart: j + 1,
      innerEnd: j + 1,
      parent,
      children: [],
      raw,
      defaultNs: /\sxmlns\s*=/.test(raw) || (parent ? parent.defaultNs : false)
    };
    if (parent) parent.children.push(el);
    els.push(el);
    if (!/\/\s*>$/.test(raw)) stack.push(el);
    i = j + 1;
  }
  els.forEach((el) => {
    const siblings = el.parent ? el.parent.children : els.filter((e) => !e.parent);
    const same = siblings.filter((s) => s.name === el.name);
    const step = same.length > 1 ? `${el.name}[${same.indexOf(el) + 1}]` : el.name;
    el.path = `${el.parent ? el.parent.path : ''}/${step}`;
  });
  return els;
}

function xmlAttributeAt(el, index) {
  const re = /([^\s=/<>"']+)\s*=\s*("[^"]*"|'[^']*')/g;
  let m;
  while ((m = re.exec(el.raw)) !== null) {
    const start = el.start + m.index;
    const end = start + m[0].length;
    if (m.index > 0 && index >= start && index < end) return { name: m[1], start, end };
  }
  return null;
}

// ---- J2 template inspector: hover tooltips and block matching -------------------------

let jinjaReferencePromise = null;
function loadJinjaReference() {
  if (!jinjaReferencePromise) {
    jinjaReferencePromise = fetch('/api/jinja2/reference')
      .then((res) => res.json())
      .catch(() => ({ filters: {}, tests: {} }));
  }
  return jinjaReferencePromise;
}

const JINJA_WORDS = new Set([
  'and', 'or', 'not', 'in', 'is', 'if', 'else', 'elif', 'true', 'false', 'none', 'True', 'False', 'None',
  'for', 'recursive', 'with', 'without', 'context', 'ignore', 'missing', 'import', 'from', 'as', 'set',
  'endset', 'endfor', 'endif', 'macro', 'endmacro', 'call', 'endcall', 'filter', 'endfilter', 'block',
  'endblock', 'extends', 'include', 'raw', 'endraw', 'autoescape', 'endautoescape', 'do', 'break',
  'continue', 'scoped', 'required', 'endwith'
]);
const JINJA_OPENERS = new Set(['for', 'if', 'macro', 'call', 'filter', 'with', 'block', 'autoescape']);
const JINJA_LOOP_HELP = {
  index: 'Current iteration, counting from 1',
  index0: 'Current iteration, counting from 0',
  revindex: 'Iterations left until the end (1 on the last item)',
  revindex0: 'Iterations left until the end (0 on the last item)',
  first: 'True on the first iteration',
  last: 'True on the last iteration (handy for JSON commas)',
  length: 'Number of items in the loop',
  cycle: 'loop.cycle("a", "b") cycles through the values, one per iteration',
  depth: 'Nesting level in a recursive loop, from 1',
  depth0: 'Nesting level in a recursive loop, from 0',
  previtem: 'The item of the previous iteration (undefined on the first)',
  nextitem: 'The item of the next iteration (undefined on the last)',
  changed: 'loop.changed(value) is True when value differs from the previous iteration'
};

// Find the end of a {{ }} / {% %} / {# #} construct, skipping quoted strings.
function findJinjaClose(text, from, close) {
  let quote = null;
  for (let i = from; i < text.length; i += 1) {
    const c = text[i];
    if (quote) {
      if (c === '\\') i += 1;
      else if (c === quote) quote = null;
    } else if (close !== '#}' && (c === '"' || c === "'")) {
      quote = c;
    } else if (text.startsWith(close, i)) {
      return i;
    }
  }
  return -1;
}

/**
 * Scan a Jinja template: its tags, the variables/filters/tests used inside them, block
 * structure (for/if/... with their else/end tags) and loop/set/macro scopes. Best effort,
 * for tooltips only; rendering always uses the real Jinja.
 */
function scanJinjaTemplate(text) {
  const tags = [];
  const tokens = [];
  let i = 0;
  let inRaw = false;
  while (i < text.length) {
    const open = text.indexOf('{', i);
    if (open === -1 || open + 1 >= text.length) break;
    const kind = { '{': 'expr', '%': 'tag', '#': 'comment' }[text[open + 1]];
    if (!kind || (inRaw && kind !== 'tag')) {
      i = open + 1;
      continue;
    }
    const close = { expr: '}}', tag: '%}', comment: '#}' }[kind];
    const end = findJinjaClose(text, open + 2, close);
    if (end === -1) break;
    let innerStart = open + 2;
    let innerEnd = end;
    if ('-+'.includes(text[innerStart])) innerStart += 1;
    if ('-+'.includes(text[innerEnd - 1])) innerEnd -= 1;
    const inner = text.slice(innerStart, innerEnd);
    const keyword = kind === 'tag' ? (inner.match(/^\s*([A-Za-z_]\w*)/) || [])[1] || '' : '';
    if (inRaw) {
      if (keyword === 'endraw') {
        inRaw = false;
        tags.push({ kind, start: open, end: end + 2, innerStart, innerEnd, keyword });
      }
      i = end + 2;
      continue;
    }
    const tag = { kind, start: open, end: end + 2, innerStart, innerEnd, keyword };
    tags.push(tag);
    if (keyword === 'raw') inRaw = true;
    if (kind !== 'comment') tokenizeJinjaInner(text, innerStart, innerEnd, tag, tokens);
    i = end + 2;
  }

  // Block structure: link each opener with its else/elif and end tags.
  const groups = [];
  const stack = [];
  tags.forEach((tag) => {
    const kw = tag.keyword;
    if (!kw) return;
    const isBlockSet = kw === 'set' && !/=/.test(text.slice(tag.innerStart, tag.innerEnd));
    if (JINJA_OPENERS.has(kw) || isBlockSet || kw === 'raw') {
      const group = { keyword: kw, members: [tag], closed: false };
      tag.group = group;
      groups.push(group);
      stack.push(group);
    } else if (kw === 'elif' || kw === 'else') {
      const top = stack[stack.length - 1];
      if (top) {
        top.members.push(tag);
        tag.group = top;
      } else {
        const group = { keyword: kw, members: [tag], closed: false, stray: true };
        tag.group = group;
        groups.push(group);
      }
    } else if (kw.startsWith('end')) {
      const want = kw.slice(3);
      const top = stack[stack.length - 1];
      if (top && top.keyword === want) {
        top.members.push(tag);
        top.closed = true;
        tag.group = top;
        stack.pop();
      } else {
        const group = { keyword: kw, members: [tag], closed: false, stray: true, expected: top ? top.keyword : null };
        tag.group = group;
        groups.push(group);
      }
    }
  });

  // Scopes: loop variables, {% set %} names and macro parameters.
  const loops = [];
  const sets = [];
  const params = [];
  groups.forEach((g) => {
    const opener = g.members[0];
    const body = { start: opener.end, end: g.closed ? g.members[g.members.length - 1].start : text.length };
    const inner = text.slice(opener.innerStart, opener.innerEnd);
    if (g.keyword === 'for') {
      const m = inner.match(/^\s*for\s+(.+?)\s+in\s+(.+?)(?:\s+if\s+.+?)?(?:\s+recursive)?\s*$/s);
      // The loop variable is also in scope inside the for tag itself ("... if intf.enabled").
      if (m) loops.push({ targets: m[1].split(',').map((t) => t.trim()), iter: m[2].trim(), opener, body: { start: opener.start + 1, end: body.end } });
    } else if (g.keyword === 'macro') {
      const m = inner.match(/^\s*macro\s+\w+\s*\(([^)]*)\)/s);
      if (m) params.push({ names: m[1].split(',').map((p) => p.split('=')[0].trim()).filter(Boolean), opener, body });
    }
  });
  tags.forEach((tag) => {
    if (tag.keyword !== 'set') return;
    const m = text.slice(tag.innerStart, tag.innerEnd).match(/^\s*set\s+([\w\s,.]+?)\s*(=|$)/s);
    if (m) m[1].split(',').forEach((n) => sets.push({ name: n.trim().split('.')[0], tag }));
  });
  return { tags, tokens, groups, loops, sets, params };
}

function tokenizeJinjaInner(text, start, end, tag, tokens) {
  const re = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\d+(?:\.\d+)?)|([A-Za-z_]\w*)|(==|!=|<=|>=|\*\*|\/\/|[|.\[\](),=:~+\-*\/%<>{}])/g;
  re.lastIndex = 0;
  const src = text.slice(start, end);
  const lex = [];
  let m;
  while ((m = re.exec(src)) !== null) {
    lex.push({ s: start + m.index, e: start + m.index + m[0].length, str: m[1], num: m[2], id: m[3], op: m[4] });
  }
  let depth = 0;
  let lastVar = null;
  const defining = tag.keyword === 'for' ? 'for' : tag.keyword === 'set' ? 'set' : tag.keyword === 'macro' ? 'macro' : null;
  let seenIn = false;
  let seenEq = false;
  lex.forEach((t, k) => {
    const prev = lex[k - 1];
    const prev2 = lex[k - 2];
    const next = lex[k + 1];
    if (t.op === '(' || t.op === '[') depth += 1;
    if (t.op === ')' || t.op === ']') depth -= 1;
    if (t.id === 'in' && defining === 'for') seenIn = true;
    if (t.op === '=' && defining === 'set' && depth === 0) seenEq = true;
    if (!t.id) {
      if (t.op !== '.') lastVar = t.op === '.' ? lastVar : (t.op === '[' || t.op === ']' ? lastVar : null);
      return;
    }
    if (k === 0 && tag.kind === 'tag') return; // the tag keyword itself
    if (prev && prev.op === '|') {
      tokens.push({ type: 'filter', name: t.id, start: t.s, end: t.e });
      lastVar = null;
      return;
    }
    if (prev && (prev.id === 'is' || (prev.id === 'not' && prev2 && prev2.id === 'is'))) {
      tokens.push({ type: 'test', name: t.id, start: t.s, end: t.e });
      return;
    }
    if (prev && prev.op === '.' && lastVar && lastVar.end === prev.s) {
      lastVar.path.push(t.id);
      lastVar.end = t.e;
      return;
    }
    if (next && next.op === '=' && depth > 0) return; // keyword argument name
    if (JINJA_WORDS.has(t.id)) {
      lastVar = null;
      return;
    }
    if ((defining === 'for' && !seenIn) || (defining === 'set' && !seenEq) || (defining === 'macro' && (k === 1 || depth > 0))) {
      tokens.push({ type: 'def', name: t.id, start: t.s, end: t.e });
      lastVar = null;
      return;
    }
    lastVar = { type: 'var', path: [t.id], start: t.s, end: t.e };
    tokens.push(lastVar);
  });
}

function jinjaValuePreview(v) {
  if (v === undefined) return '(not found)';
  if (Array.isArray(v)) return `list of ${v.length}: ${tipPreview(JSON.stringify(v), 140)}`;
  if (v && typeof v === 'object') {
    const keys = Object.keys(v);
    return `dict with ${keys.length} key${keys.length === 1 ? '' : 's'}: ${tipPreview(keys.join(', '), 120)}`;
  }
  return tipPreview(JSON.stringify(v), 160);
}

function walkPath(value, path) {
  let v = value;
  for (const p of path) {
    if (v === null || v === undefined) return undefined;
    if (Array.isArray(v) && /^\d+$/.test(p)) v = v[Number(p)];
    else if (typeof v === 'object' && p in v) v = v[p];
    else return undefined;
  }
  return v;
}

// Resolve a variable path at a template position: top-level variables, loop variables (shown
// with the first item as an example), {% set %} names and macro parameters.
function resolveJinjaPath(scan, context, path, index, depth = 0) {
  const root = path[0];
  const loop = scan.loops.filter((l) => index >= l.body.start && index < l.body.end && l.targets.includes(root)).pop();
  if (loop && depth < 8) {
    const iterPath = loop.iter.match(/^[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*$/) ? loop.iter.split('.') : null;
    const iterable = iterPath ? resolveJinjaPath(scan, context, iterPath, loop.opener.start, depth + 1).value : undefined;
    let first;
    if (Array.isArray(iterable)) first = iterable[0];
    else if (iterable && typeof iterable === 'object') first = Object.keys(iterable)[0];
    const count = Array.isArray(iterable) ? iterable.length : iterable && typeof iterable === 'object' ? Object.keys(iterable).length : null;
    const unpacked = loop.targets.length > 1 && Array.isArray(first) ? first[loop.targets.indexOf(root)] : first;
    return {
      kind: 'loop',
      loop,
      count,
      value: first === undefined ? undefined : walkPath(unpacked, path.slice(1))
    };
  }
  if (root === 'loop' && scan.loops.some((l) => index >= l.body.start && index < l.body.end)) return { kind: 'loophelper' };
  const set = scan.sets.filter((s) => s.tag.start < index && s.name === root).pop();
  if (set) return { kind: 'set', set };
  const param = scan.params.find((p) => index >= p.body.start && index < p.body.end && p.names.includes(root));
  if (param) return { kind: 'param' };
  if (context && typeof context === 'object' && root in context) return { kind: 'context', value: walkPath(context, path) };
  return { kind: 'unknown' };
}

// ---- TextFSM template scanner and help texts ---------------------------------------------

const TEXTFSM_OPTION_HELP = {
  Filldown: 'Keeps its last value in the following records instead of being cleared after each Record. Only Clearall clears it.',
  Key: 'Marks the Value as part of the record’s unique key (used by tools such as clitable to merge results). No effect on parsing.',
  Required: 'A record is only saved if this Value has a value; otherwise the whole record is discarded.',
  List: 'Collects every match into a list instead of keeping only the last one.',
  Fillup: 'Copies its value upward into earlier records that have it empty, until it reaches one that already has a value.'
};
const TEXTFSM_ACTION_HELP = {
  Next: 'Default. Done with this input line: read the next line and start again at the first rule of the state.',
  Continue: 'Keep checking the same input line against the following rules. Cannot be combined with a state change.',
  Record: 'Save the current Values as a record, then clear them (except Filldown Values).',
  NoRecord: 'Default. Do not save a record.',
  Clear: 'Clear the current Values, except Filldown ones.',
  Clearall: 'Clear all current Values, including Filldown ones.',
  Error: 'Stop parsing with an error and return no records. An optional message can follow in quotes.'
};
const TEXTFSM_STATE_HELP = {
  Start: 'Parsing begins in this state.',
  End: 'Stops parsing immediately; no implicit record is added at the end of the input.',
  EOF: 'Runs at the end of the input. By default it saves a final record; declaring an empty EOF state turns that off.'
};

// Find Values, states, rules, ${VALUE} references and actions (with positions) in a TextFSM template.
function scanTextfsmTemplate(text) {
  const tokens = [];
  const values = {};
  const states = {};
  const rules = [];
  const starts = lineStarts(text);
  let inValues = true;
  let current = null;
  text.split('\n').forEach((ln, i) => {
    const base = starts[i];
    const line = i + 1;
    if (/^\s*#/.test(ln)) return;
    if (inValues) {
      const m = ln.match(/^Value\s+(?:([A-Za-z]+(?:,[A-Za-z]+)*)\s+)?(\S+)\s+(\(.*\))\s*$/);
      if (m) {
        let pos = ln.indexOf(' ') + 1;
        const options = [];
        if (m[1]) {
          pos = ln.indexOf(m[1], pos);
          let p = pos;
          m[1].split(',').forEach((opt) => {
            options.push(opt);
            tokens.push({ type: 'option', word: opt, start: base + p, end: base + p + opt.length, line });
            p += opt.length + 1;
          });
          pos += m[1].length;
        }
        const nameAt = ln.indexOf(m[2], pos);
        const regexAt = ln.indexOf(m[3], nameAt + m[2].length);
        values[m[2]] = { line, options, regex: m[3], start: base + nameAt, end: base + nameAt + m[2].length };
        tokens.push({ type: 'value', name: m[2], start: base + nameAt, end: base + nameAt + m[2].length, line });
        tokens.push({ type: 'valueregex', name: m[2], start: base + regexAt, end: base + regexAt + m[3].length, line });
        return;
      }
      if (!ln.trim()) return;
      inValues = false;
    }
    const header = ln.match(/^(\w+)\s*$/);
    if (header) {
      current = header[1];
      states[current] = { line, start: base, end: base + current.length };
      tokens.push({ type: 'state', name: current, start: base, end: base + current.length, line });
      return;
    }
    const caret = ln.search(/^\s+\^/) === 0 ? ln.indexOf('^') : -1;
    if (caret === -1) return;
    const arrow = ln.lastIndexOf(' ->');
    const regexEnd = arrow > caret ? arrow : ln.replace(/\s+$/, '').length;
    rules.push({ line, state: current, start: base + caret, end: base + regexEnd });
    tokens.push({ type: 'rule', line, state: current, start: base + caret, end: base + regexEnd });
    const refRe = /\$\$|\$\{(\w+)\}|\$(\w+)/g;
    const regexText = ln.slice(caret, regexEnd);
    let r;
    while ((r = refRe.exec(regexText)) !== null) {
      const name = r[1] || r[2];
      if (name) tokens.push({ type: 'ref', name, start: base + caret + r.index, end: base + caret + r.index + r[0].length, line });
    }
    if (arrow > caret) {
      const actionText = ln.slice(arrow + 3);
      const wordRe = /[A-Za-z_]\w*/g;
      let w;
      while ((w = wordRe.exec(actionText)) !== null) {
        const word = w[0];
        const start = base + arrow + 3 + w.index;
        const isOp = word in TEXTFSM_ACTION_HELP;
        if (isOp) {
          tokens.push({ type: 'action', word, start, end: start + word.length, line });
          if (word === 'Error') break; // the rest is the error message
        } else {
          tokens.push({ type: 'statelink', name: word, start, end: start + word.length, line });
        }
      }
    }
  });
  return { tokens, values, states, rules };
}

// Wire the hover tooltips for one tool.
function attachHoverFeatures(tool, inputs, outputEl) {
  if (tool.id === 'jinja2') {
    // Output -> the template line that produced it.
    let active = null;
    const clearActive = () => {
      if (active) outputEl.querySelectorAll(`.tl-seg[data-tl="${active}"]`).forEach((s) => s.classList.remove('tl-active'));
      active = null;
    };
    // Template -> variable values, filter/test docs and matching block tags; plus a variables check.
    const panel = outputEl.closest('.panel');
    const template = inputs.template;
    const stage = template.parentElement;
    const blockLayer = document.createElement('pre');
    blockLayer.className = 'regex-hover-layer';
    blockLayer.setAttribute('aria-hidden', 'true');
    stage.insertBefore(blockLayer, stage.firstChild);
    template.addEventListener('scroll', () => {
      blockLayer.scrollTop = template.scrollTop;
      blockLayer.scrollLeft = template.scrollLeft;
    });
    const checkBox = document.createElement('div');
    checkBox.className = 'regex-portability j2-check';
    checkBox.hidden = true;
    panel.querySelector('.grid').after(checkBox);

    let lastContext = null;
    let reference = { filters: {}, tests: {} };
    loadJinjaReference().then((ref) => {
      reference = ref;
    });
    let scanCache = { text: null, scan: null };
    const scanFor = () => {
      if (scanCache.text !== template.value) scanCache = { text: template.value, scan: scanJinjaTemplate(template.value) };
      return scanCache.scan;
    };
    const contextNow = () => {
      if (lastContext) return lastContext;
      if (inputs.variables_format.value === 'json') {
        try {
          return JSON.parse(inputs.variables.value);
        } catch (err) {
          return null;
        }
      }
      return null;
    };
    const lineAt = (index) => template.value.slice(0, index).split('\n').length;

    // The k-th {{ expression }} on a template line, skipping output captured by macro/set/call/filter blocks
    // (the server numbers expressions the same way).
    const outputExpression = (line, ordinal) => {
      const scan = scanFor();
      const captured = scan.groups
        .filter((g) => g.closed && (['macro', 'call', 'filter'].includes(g.keyword) || (g.keyword === 'set')))
        .map((g) => [g.members[0].end, g.members[g.members.length - 1].start]);
      const exprs = scan.tags.filter((t) => t.kind === 'expr' && lineAt(t.start) === line
        && !captured.some(([a, b]) => t.start >= a && t.start < b));
      const tag = exprs[ordinal];
      return tag ? template.value.slice(tag.start, tag.end) : null;
    };

    // Variables box: keys the template uses (blue) or never uses (amber).
    const varsOverlay = attachOverlay(inputs.variables);
    let usageKeys = [];
    const renderUsage = (usage) => {
      const text = inputs.variables.value;
      if (!usage || !Array.isArray(usage.keys)) {
        usageKeys = [];
        varsOverlay.plain();
        return;
      }
      const toUnit = codePointToUnitMapper(text);
      usageKeys = usage.keys.map((k) => ({ ...k, start: toUnit(k.start), end: toUnit(k.end) }));
      varsOverlay.render(rangesToHtml(text, usageKeys.map((k) => ({ start: k.start, end: k.end, cls: k.used ? 'var-used' : 'var-unused' }))));
    };
    // Live check of the Variables box: a JSON error is marked as you type; a YAML error is
    // marked from the server's variables_error after each preview. Valid again -> used/unused marks.
    const varsMsg = document.createElement('div');
    varsMsg.className = 'http-json-status j2-vars-status';
    varsMsg.hidden = true;
    inputs.variables.closest('.overlay-editor').after(varsMsg);
    const showVarsError = (err) => {
      if (!err) {
        varsMsg.hidden = true;
        return false;
      }
      varsMsg.hidden = false;
      varsMsg.className = 'http-json-status invalid j2-vars-status';
      varsMsg.textContent = `\u2717 Line ${err.line}, column ${err.col}: ${err.message}`;
      varsOverlay.render(rangesToHtml(inputs.variables.value, [{ start: err.start, end: Math.max(err.end, err.start + 1), cls: 'ov-error' }]));
      return true;
    };
    const liveVarsCheck = () => {
      const result = j2VariablesCheck(inputs.variables.value, inputs.variables_format.value);
      if (result.state === 'invalid') return showVarsError(result);
      if (result.state === 'valid') varsMsg.hidden = true;
      return false;
    };
    inputs.variables.addEventListener('input', () => {
      usageKeys = [];
      liveVarsCheck();
    });
    inputs.variables_format.addEventListener('change', liveVarsCheck);
    attachTextareaHover(inputs.variables, (index) => {
      const key = usageKeys.find((k) => index >= k.start && index < k.end);
      if (!key) return null;
      const path = key.path.map((p, n) => (typeof p === 'number' ? `[${p}]` : n ? `.${p}` : p)).join('');
      return `<div class="regex-tip-title"><code>${escapeTip(path)}</code></div>`
        + (key.used
          ? `<div>Used by the template${key.lines.length ? ` on line${key.lines.length > 1 ? 's' : ''} ${escapeTip(key.lines.join(', '))}` : ''}.</div>`
          : '<div class="tip-warn">Not used by the template.</div>');
    });
    const clearBlocks = () => {
      blockLayer.innerHTML = '';
    };
    const showBlocks = (ranges) => {
      blockLayer.innerHTML = rangesToHtml(template.value, ranges.map((r) => ({ ...r, cls: 'rx-hover' }))) + '\n';
      blockLayer.scrollTop = template.scrollTop;
      blockLayer.scrollLeft = template.scrollLeft;
    };
    const jumpToLine = (line) => {
      const lines = template.value.split('\n');
      const start = lines.slice(0, line - 1).reduce((n, l) => n + l.length + 1, 0);
      template.focus();
      template.setSelectionRange(start, start + (lines[line - 1] || '').length);
      const lh = Number.parseFloat(getComputedStyle(template).lineHeight) || 20;
      template.scrollTop = Math.max(0, (line - 3) * lh);
    };

    const describeBlock = (tag) => {
      const g = tag.group;
      const kw = g.keyword;
      const lines = g.members.map((m) => `${m.keyword} line ${lineAt(m.start)}`).join(' \u2192 ');
      if (g.stray) {
        return `<div class="regex-tip-title tip-error">{% ${escapeTip(kw)} %} has no matching opening tag</div>`
          + (g.expected ? `<div class="tip-note">The innermost open block here is {% ${escapeTip(g.expected)} %}.</div>` : '');
      }
      const head = { for: 'for loop', if: 'if block', macro: 'macro', call: 'call block', filter: 'filter block', set: 'set block (captures the text)', with: 'with block', block: 'block', autoescape: 'autoescape block', raw: 'raw block (not rendered as Jinja)' }[kw] || kw;
      let extra = '';
      if (kw === 'for') {
        const loop = scanFor().loops.find((l) => l.opener === g.members[0]);
        extra = loop ? `<div>Loops over <code>${escapeTip(loop.iter)}</code> as <code>${escapeTip(loop.targets.join(', '))}</code>; <code>loop.index</code>, <code>loop.first</code>, <code>loop.last</code> \u2026 are available inside.</div>` : '';
      }
      return `<div class="regex-tip-title">${escapeTip(head)}</div><div>${escapeTip(lines)}</div>${extra}`
        + (g.closed ? '' : `<div class="tip-error">No matching {% end${escapeTip(kw)} %} found.</div>`);
    };

    const describeVar = (token, index) => {
      const scan = scanFor();
      const path = token.path.join('.');
      const r = resolveJinjaPath(scan, contextNow(), token.path, index);
      let body = '';
      if (r.kind === 'context') {
        body = `<div>From your variables: <code>${escapeTip(jinjaValuePreview(r.value))}</code></div>`;
        if (r.value === undefined) body = '<div class="tip-error">Not found in your variables (fails with StrictUndefined and in Ansible; renders empty in NetBox and with Undefined).</div>';
      } else if (r.kind === 'loop') {
        const line = lineAt(r.loop.opener.start);
        const example = r.value === undefined
          ? (r.count === 0 ? '<div class="tip-note">The list is empty, so the loop body never runs.</div>' : '<div class="tip-note">No value on the first item.</div>')
          : `<div>First item: <code>${escapeTip(jinjaValuePreview(r.value))}</code></div>`;
        body = `<div>Loop variable from line ${line}: <code>for ${escapeTip(r.loop.targets.join(', '))} in ${escapeTip(r.loop.iter)}</code>${r.count !== null ? ` (${r.count} item${r.count === 1 ? '' : 's'})` : ''}</div>${example}`;
      } else if (r.kind === 'loophelper') {
        const help = JINJA_LOOP_HELP[token.path[1]];
        body = `<div>${escapeTip(help || 'The loop helper inside a for loop: loop.index, loop.first, loop.last, loop.length, ...')}</div>`;
      } else if (r.kind === 'set') {
        body = `<div>Set by <code>{% set %}</code> on line ${lineAt(r.set.tag.start)}.</div>`;
      } else if (r.kind === 'param') {
        body = '<div>A macro parameter.</div>';
      } else {
        const netbox = j2Mode(inputs) === 'netbox' && ['circuits', 'core', 'dcim', 'extras', 'ipam', 'tenancy', 'users', 'virtualization', 'vpn', 'wireless', 'device', 'virtualmachine'].includes(token.path[0]);
        body = netbox
          ? '<div class="tip-note">Supplied by NetBox when the template renders there; not available in this tool.</div>'
          : '<div class="tip-error">Not in your variables.</div>';
      }
      return `<div class="regex-tip-title"><code>${escapeTip(path)}</code></div>${body}`;
    };

    const describeFilterOrTest = (token) => {
      const isFilter = token.type === 'filter';
      const info = (isFilter ? reference.filters : reference.tests)[token.name];
      if (!info) {
        return `<div class="regex-tip-title"><code>${escapeTip(token.name)}</code></div><div class="tip-error">Unknown ${isFilter ? 'filter' : 'test'}: Jinja will fail with "No ${isFilter ? 'filter' : 'test'} named '${escapeTip(token.name)}'".</div>`;
      }
      const ansibleNote = info.ansible && j2Mode(inputs) !== 'ansible'
        ? `<div class="tip-error">Ansible only: choose Render as: Ansible to use it (plain Jinja2 fails with "No ${isFilter ? 'filter' : 'test'} named").</div>`
        : '';
      return `<div class="regex-tip-title"><code>${isFilter ? '| ' : 'is '}${escapeTip(token.name)}${escapeTip(info.signature)}</code></div><div>${escapeTip(info.doc)}</div>${ansibleNote}`;
    };

    attachTextareaHover(template, (index) => {
      const scan = scanFor();
      const token = scan.tokens.filter((t) => index >= t.start && index < t.end).pop();
      if (token && token.type !== 'def') {
        const tag = scan.tags.find((t) => index >= t.start && index < t.end);
        if (tag && tag.group) showBlocks(tag.group.members);
        else clearBlocks();
        return token.type === 'var' ? describeVar(token, index) : describeFilterOrTest(token);
      }
      const tag = scan.tags.find((t) => index >= t.start && index < t.end);
      if (tag && tag.group) {
        showBlocks(tag.group.members);
        return describeBlock(tag);
      }
      clearBlocks();
      return null;
    });
    template.addEventListener('mouseleave', clearBlocks);
    template.addEventListener('input', clearBlocks);

    const renderCheck = (check) => {
      if (!check) {
        checkBox.hidden = true;
        return;
      }
      const items = [];
      (check.missing || []).forEach((m) => items.push({ level: 'error', line: m.line, text: `${m.line ? `Line ${m.line}: ` : ''}${m.message}${m.kind === 'loop' ? ' (looped over)' : ''}` }));
      if (check.probe_error && !(check.missing || []).length) items.push({ level: 'error', line: check.probe_error.line, text: `${check.probe_error.line ? `Line ${check.probe_error.line}: ` : ''}${check.probe_error.message}` });
      if ((check.netbox || []).length) items.push({ level: 'warn', text: `Supplied by NetBox when rendered there (not available here): ${check.netbox.join(', ')}` });
      const unused = (usageNow && usageNow.unused) || check.unused || [];
      if (unused.length) items.push({ level: 'warn', text: `Provided but not used by the template: ${unused.join(', ')}` });
      if ((check.not_provided || []).length) items.push({ level: 'ok', text: `Not provided, and handled by the template (if / default / is defined): ${check.not_provided.join(', ')}` });
      if (!items.some((i) => i.level !== 'ok')) items.unshift({ level: 'ok', text: 'Every variable the template uses is provided.' });
      const icons = { ok: '\u2713', warn: '!', error: '\u2717' };
      checkBox.hidden = false;
      const legend = '<span class="j2-legend"><span class="var-used">used</span> <span class="var-unused">not used</span> in Variables \u00b7 <span class="tl-expr">from a variable</span> in the output</span>';
      checkBox.innerHTML = `<div class="rp-title">Variables check ${legend}</div><ul class="rp-list">${items.map((it) => `
        <li class="rp-item rp-${it.level}${it.line ? ' j2-jump' : ''}"${it.line ? ` data-line="${it.line}" title="Show line ${it.line} in the template"` : ''}>
          <span class="rp-icon" aria-hidden="true">${icons[it.level]}</span>
          <div class="rp-body">${escapeHtml(it.text)}${it.line ? `<div class="rp-summary"><code>${escapeHtml(tipPreview((template.value.split('\n')[it.line - 1] || '').trim(), 120))}</code></div>` : ''}</div>
        </li>`).join('')}</ul>`;
    };
    checkBox.addEventListener('click', (event) => {
      const item = event.target.closest && event.target.closest('.j2-jump');
      if (item) jumpToLine(Number(item.dataset.line));
    });

    let usageNow = null;
    toolResultHooks.jinja2 = (data) => {
      clearActive();
      lastContext = data && data.context && typeof data.context === 'object' ? data.context : null;
      usageNow = data && data.usage;
      renderUsage(usageNow);
      const varsError = data && data.variables_error;
      // JSON: the browser's own check (with its hints) wins; YAML is only checked by the server.
      if (varsError && inputs.variables_format.value !== 'json') {
        const text = inputs.variables.value;
        const start = j2IndexOf(text, varsError.line, varsError.col);
        showVarsError({ ...varsError, start, end: start + 1 });
      } else if (!liveVarsCheck()) {
        varsMsg.hidden = true;
      }
      if (data && !data.ok && !data.inspect && data.error_line) {
        // Compile errors: no variables check, but the error line is still one click away.
        renderCheck({ missing: [], probe_error: { line: data.error_line, message: String(data.error || '').split('\n')[0].replace(/^Line \d+: /, '') } });
      } else {
        renderCheck(data && data.inspect);
      }
      if (!data || !data.ok || !Array.isArray(data.segments)) return;
      outputEl.innerHTML = data.segments
        .map(([line, text, ordinal]) => {
          if (!line) return escapeHtml(text);
          const expr = ordinal !== null && ordinal !== undefined;
          return `<span class="tl-seg${expr ? ' tl-expr' : ''}" data-tl="${line}"${expr ? ` data-ord="${ordinal}"` : ''}>${escapeHtml(text)}</span>`;
        })
        .join('');
    };
    outputEl.addEventListener('mousemove', (event) => {
      const seg = event.target.closest && event.target.closest('.tl-seg');
      if (!seg) {
        clearActive();
        sharedTip.hide();
        return;
      }
      const line = seg.dataset.tl;
      if (line !== active) {
        clearActive();
        active = line;
        outputEl.querySelectorAll(`.tl-seg[data-tl="${line}"]`).forEach((s) => s.classList.add('tl-active'));
      }
      const source = (inputs.template.value.split('\n')[Number(line) - 1] || '').trim();
      const expr = seg.dataset.ord !== undefined ? outputExpression(Number(line), Number(seg.dataset.ord)) : null;
      sharedTip.show(event.clientX, event.clientY, expr
        ? `<div class="regex-tip-title">From <code>${escapeTip(tipPreview(expr, 100))}</code></div>
           <div>Template line ${escapeTip(line)}: <code>${escapeTip(tipPreview(source, 100))}</code></div>
           <div class="tip-note">Text from an expression or variable is highlighted in the output.</div>`
        : `<div class="regex-tip-title">Template line ${escapeTip(line)}</div>
           <div><code>${escapeTip(tipPreview(source, 120))}</code></div>
           <div class="tip-note">Literal template text. Everything highlighted came from this line.</div>`);
    });
    outputEl.addEventListener('mouseleave', () => {
      clearActive();
      sharedTip.hide();
    });
    return;
  }

  if (tool.id === 'textfsm' && inputs.text) {
    const panel = outputEl.closest('.panel');
    const template = inputs.template;
    const textBox = inputs.text;

    // --- ntc-templates loader --------------------------------------------------------
    const ntcRow = document.createElement('div');
    ntcRow.className = 'live-preview-controls ntc-controls';
    ntcRow.innerHTML = `
      <span class="ntc-label">ntc-templates</span>
      <select class="ntc-platform" aria-label="Platform"><option value="">Platform…</option></select>
      <input class="ntc-command" type="text" list="ntc-commands" placeholder="Command as you type it, e.g. sh ip int br" aria-label="Command" spellcheck="false">
      <datalist id="ntc-commands"></datalist>
      <button type="button" class="run secondary ntc-load">Load template</button>
      <span class="live-preview-status ntc-status">Loading the template list…</span>`;
    panel.querySelector('.grid').before(ntcRow);
    const platformSel = ntcRow.querySelector('.ntc-platform');
    const commandIn = ntcRow.querySelector('.ntc-command');
    const commandList = ntcRow.querySelector('#ntc-commands');
    const ntcStatus = ntcRow.querySelector('.ntc-status');
    const defaultTemplate = template.value;
    let lastLoaded = null;
    let ntcIndex = {};
    const fillCommands = () => {
      commandList.innerHTML = (ntcIndex[platformSel.value] || []).map((e) => `<option value="${escapeHtml(e.command)}"></option>`).join('');
    };
    fetch('/api/textfsm/ntc').then((r) => r.json()).then((data) => {
      if (!data.ok) {
        ntcStatus.textContent = data.error;
        ntcStatus.classList.add('error');
        ntcRow.querySelectorAll('select, input, button').forEach((el) => { el.disabled = true; });
        return;
      }
      ntcIndex = data.platforms;
      const count = Object.values(ntcIndex).reduce((n, list) => n + list.length, 0);
      platformSel.insertAdjacentHTML('beforeend', Object.keys(ntcIndex).map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join(''));
      let saved = null;
      try {
        saved = localStorage.getItem('nat_ntc_platform');
      } catch (err) {
        saved = null;
      }
      platformSel.value = saved && ntcIndex[saved] ? saved : (ntcIndex.cisco_ios ? 'cisco_ios' : '');
      fillCommands();
      ntcStatus.textContent = `${count} templates for ${Object.keys(ntcIndex).length} platforms (ntc-templates ${data.version || ''}).`;
    }).catch(() => {
      ntcStatus.textContent = 'Could not load the ntc-templates list.';
      ntcStatus.classList.add('error');
    });
    platformSel.addEventListener('change', () => {
      fillCommands();
      try {
        localStorage.setItem('nat_ntc_platform', platformSel.value);
      } catch (err) {
        // Storage unavailable: the platform is just not remembered.
      }
    });
    const loadTemplate = async () => {
      ntcStatus.classList.remove('error');
      if (!platformSel.value || !commandIn.value.trim()) {
        ntcStatus.textContent = 'Pick a platform and type a command.';
        ntcStatus.classList.add('error');
        return;
      }
      ntcStatus.textContent = 'Looking up…';
      try {
        const res = await fetch('/api/textfsm/ntc/find', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ platform: platformSel.value, command: commandIn.value })
        });
        const data = await res.json();
        if (!data.ok) {
          ntcStatus.textContent = data.error;
          ntcStatus.classList.add('error');
          return;
        }
        const edited = template.value.trim() && template.value !== defaultTemplate && template.value !== lastLoaded;
        if (edited && !window.confirm(`Replace the template with ${data.template}? Your edits will be lost.`)) {
          ntcStatus.textContent = 'Kept your template.';
          return;
        }
        template.value = data.text;
        lastLoaded = data.text;
        template.dispatchEvent(new Event('input'));
        ntcStatus.textContent = `Loaded ${data.template}${data.templates.length > 1 ? ` (this command uses ${data.templates.length} templates; showing the first)` : ''}. Paste the device output into Text.`;
      } catch (err) {
        ntcStatus.textContent = `Lookup failed: ${err}`;
        ntcStatus.classList.add('error');
      }
    };
    ntcRow.querySelector('.ntc-load').addEventListener('click', loadTemplate);
    commandIn.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        loadTemplate();
      }
    });

    // --- Results view: table or JSON -----------------------------------------------------
    let view = 'table';
    try {
      view = localStorage.getItem('nat_textfsm_view') === 'json' ? 'json' : 'table';
    } catch (err) {
      view = 'table';
    }
    const viewRow = document.createElement('div');
    viewRow.className = 'tfsm-view';
    viewRow.innerHTML = '<span>Results:</span><button type="button" data-view="table">Table</button><button type="button" data-view="json">JSON</button>';
    outputEl.before(viewRow);
    const syncViewButtons = () => viewRow.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
    syncViewButtons();

    // --- State shared by the hovers --------------------------------------------------------
    let last = null; // last API result
    let byLine = new Map(); // input line -> trace entries
    let starts = [];
    const overlay = attachOverlay(textBox);
    const tmplStage = template.parentElement;
    const tmplLayer = document.createElement('pre');
    tmplLayer.className = 'regex-hover-layer';
    tmplLayer.setAttribute('aria-hidden', 'true');
    tmplStage.insertBefore(tmplLayer, tmplStage.firstChild);
    template.addEventListener('scroll', () => {
      tmplLayer.scrollTop = template.scrollTop;
      tmplLayer.scrollLeft = template.scrollLeft;
    });
    let scanCache = { text: null, scan: null };
    const scanFor = () => {
      if (scanCache.text !== template.value) scanCache = { text: template.value, scan: scanTextfsmTemplate(template.value) };
      return scanCache.scan;
    };
    const valueNames = () => (last && last.headers) || [];
    const ruleRegex = (line) => {
      const r = last && last.template_info && last.template_info.rules.find((x) => x.line === line);
      return r ? r.regex : null;
    };

    // Draw the Text box layer: captured Values coloured, unmatched lines greyed, and an optional focus.
    const renderInput = (focus = {}) => {
      const text = textBox.value;
      if (last && !last.ok && Number.isInteger(last.input_index)) {
        // -> Error: mark the input line where the template stopped.
        const lines = text.split('\n');
        overlay.render(lines.map((l, idx) => (idx === last.input_index ? `<span class="ov-error">${escapeHtml(l) || ' '}</span>` : escapeHtml(l))).join('\n'));
        return;
      }
      if (!last || !last.ok) {
        overlay.plain();
        return;
      }
      const lines = text.split('\n');
      const names = valueNames();
      const html = lines.map((lineText, idx) => {
        const entries = byLine.get(idx) || [];
        const toUnit = codePointToUnitMapper(lineText);
        const ranges = [];
        entries.forEach((t) => Object.entries(t.values || {}).forEach(([name, [s0, e0]]) => {
          const k = Math.max(0, names.indexOf(name));
          // With a line focus (a hovered table row), only outline the Value on those lines.
          const inFocus = !focus.lines || focus.lines.has(idx);
          const focused = focus.value === name && inFocus ? ' tfsm-focus-value' : '';
          ranges.push({ start: toUnit(s0), end: toUnit(e0), cls: `rgx-hit rgx-hit-p${k % 10}${focused}` });
        }));
        const inner = rangesToHtml(lineText, ranges);
        if (focus.lines && focus.lines.has(idx)) return `<span class="tfsm-focus-line">${inner || ' '}</span>`;
        if (!entries.length && lineText.trim()) return `<span class="tfsm-unmatched">${inner}</span>`;
        return inner;
      }).join('\n');
      overlay.render(html);
    };
    const showTemplateRanges = (ranges) => {
      tmplLayer.innerHTML = rangesToHtml(template.value, ranges.map((r) => ({ ...r, cls: 'rx-hover' }))) + '\n';
      tmplLayer.scrollTop = template.scrollTop;
      tmplLayer.scrollLeft = template.scrollLeft;
    };
    const clearFocus = () => {
      tmplLayer.innerHTML = '';
      renderInput();
      outputEl.querySelectorAll('.tfsm-row-active').forEach((r) => r.classList.remove('tfsm-row-active'));
    };
    const jumpToLine = (line) => {
      const lines = template.value.split('\n');
      const start = lines.slice(0, line - 1).reduce((n, l) => n + l.length + 1, 0);
      template.focus();
      template.setSelectionRange(start, start + (lines[line - 1] || '').length);
      const lh = Number.parseFloat(getComputedStyle(template).lineHeight) || 20;
      template.scrollTop = Math.max(0, (line - 3) * lh);
    };

    // --- Results table -----------------------------------------------------------------
    const renderTable = (data) => {
      const headers = data.headers || [];
      const rows = data.rows || [];
      const cell = (v) => (Array.isArray(v) ? v.map((x) => escapeHtml(x)).join('<br>') : escapeHtml(v));
      outputEl.innerHTML = rows.length
        ? `<table class="tfsm-table"><thead><tr><th>#</th>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>`
          + `<tbody>${rows.map((r, i) => `<tr data-rec="${i}"><td class="tfsm-num">${i + 1}</td>${r.map((v, k) => `<td data-val="${escapeHtml(headers[k])}">${cell(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
          + `<div class="tfsm-count">${rows.length} record${rows.length === 1 ? '' : 's'} · hover a row to see the input lines it came from</div>`
        : '<div class="tfsm-count">No records.</div>';
      outputEl.dataset.copy = [headers.join('\t'), ...rows.map((r) => r.map((v) => (Array.isArray(v) ? v.join(', ') : v)).join('\t'))].join('\n');
    };
    const renderResults = () => {
      if (!last) return;
      if (!last.ok || view === 'json') {
        showOutput(outputEl, formatAutoPreviewOutput('textfsm', last), !last.ok);
      } else {
        showOutput(outputEl, '');
        renderTable(last);
      }
    };
    viewRow.addEventListener('click', (event) => {
      const btn = event.target.closest && event.target.closest('button[data-view]');
      if (!btn) return;
      view = btn.dataset.view;
      try {
        localStorage.setItem('nat_textfsm_view', view);
      } catch (err) {
        // Storage unavailable: the view is just not remembered.
      }
      syncViewButtons();
      renderResults();
    });
    outputEl.addEventListener('mousemove', (event) => {
      const row = event.target.closest && event.target.closest('tr[data-rec]');
      if (!row || !last) {
        sharedTip.hide();
        return;
      }
      const rec = Number(row.dataset.rec);
      const lines = new Set((last.trace || []).filter((t) => t.record === rec && Object.keys(t.values || {}).length).map((t) => t.line));
      const td = event.target.closest('td[data-val]');
      outputEl.querySelectorAll('.tfsm-row-active').forEach((r) => r.classList.remove('tfsm-row-active'));
      row.classList.add('tfsm-row-active');
      renderInput({ lines, value: td ? td.dataset.val : null });
      const list = Array.from(lines).sort((x, y) => x - y).map((l) => l + 1);
      sharedTip.show(event.clientX, event.clientY, `<div class="regex-tip-title">Record ${rec + 1}</div>`
        + `<div>${list.length ? `Built from input line${list.length > 1 ? 's' : ''} ${escapeTip(list.join(', '))} (highlighted in Text).` : 'Its values came from Filldown/Fillup, not from new lines.'}</div>`);
    });
    outputEl.addEventListener('mouseleave', () => {
      sharedTip.hide();
      clearFocus();
    });

    // --- Check panel -------------------------------------------------------------------
    const checkBox = document.createElement('div');
    checkBox.className = 'regex-portability j2-check';
    checkBox.hidden = true;
    panel.querySelector('.grid').after(checkBox);
    const renderCheck = () => {
      const items = [];
      if (last && !last.ok) {
        items.push({ level: 'error', line: last.error_line, text: last.error });
      } else if (last && last.check) {
        const c = last.check;
        if ((c.no_records || []).length) {
          items.push({ level: 'warn', text: `No records. ${c.no_records.join(' ')}` });
        }
        if (c.unused_values.length) items.push({ level: 'warn', line: (scanFor().values[c.unused_values[0]] || {}).line, text: `Values declared but used in no rule: ${c.unused_values.join(', ')}` });
        if (c.unreachable_states.length) items.push({ level: 'warn', line: (scanFor().states[c.unreachable_states[0]] || {}).line, text: `States no rule ever jumps to: ${c.unreachable_states.join(', ')}` });
        if (c.unmatched_rules.length) {
          const lines = c.unmatched_rules.map((r) => r.line);
          items.push({
            level: 'ok',
            line: lines[0],
            text: `${lines.length} rule${lines.length === 1 ? '' : 's'} matched no input line (template line${lines.length === 1 ? '' : 's'} ${lines.slice(0, 12).join(', ')}${lines.length > 12 ? ', \u2026' : ''}). Fine if they handle other output variants; otherwise check the regex.`
          });
        }
        if (c.dropped_records.length) {
          const req = Array.from(new Set(c.dropped_records.flatMap((d) => d.required))).join(', ');
          const at = c.dropped_records.slice(0, 5).map((d) => d.line + 1).join(', ');
          items.push({ level: 'warn', text: `${c.dropped_records.length} record${c.dropped_records.length === 1 ? '' : 's'} dropped because Required ${req} was empty (at input line ${at}).` });
        }
        const limit = last.trace_truncated ? last.trace_limit : Infinity;
        const unmatched = textBox.value.split('\n').filter((l, i) => i < limit && l.trim() && !byLine.has(i)).length;
        if (last.trace_truncated) items.push({ level: 'warn', text: `Large input: hover, highlights and this check cover the first ${Number(last.trace_limit).toLocaleString()} input lines only. All lines were parsed.` });
        if (unmatched) items.push({ level: 'ok', text: `${unmatched} input line${unmatched === 1 ? '' : 's'} matched no rule (greyed in the Text box). Usually headers or lines you don't need.` });
        if (!items.some((i) => i.level !== 'ok')) {
          items.unshift({ level: 'ok', text: c.unmatched_rules.length
            ? 'Template looks consistent: every Value is used and every state is reachable.'
            : 'Template looks consistent: every Value is used, every state is reachable, every rule matched.' });
        }
      }
      if (!items.length) {
        checkBox.hidden = true;
        return;
      }
      const icons = { ok: '✓', warn: '!', error: '✗' };
      checkBox.hidden = false;
      checkBox.innerHTML = `<div class="rp-title">Template check</div><ul class="rp-list">${items.map((it) => `
        <li class="rp-item rp-${it.level}${it.line ? ' j2-jump' : ''}"${it.line ? ` data-line="${it.line}" title="Show line ${it.line} in the template"` : ''}>
          <span class="rp-icon" aria-hidden="true">${icons[it.level]}</span><div class="rp-body">${escapeHtml(it.text)}</div></li>`).join('')}</ul>`;
    };
    checkBox.addEventListener('click', (event) => {
      const item = event.target.closest && event.target.closest('.j2-jump');
      if (item) jumpToLine(Number(item.dataset.line));
    });

    toolResultHooks.textfsm = (data) => {
      last = data;
      byLine = new Map();
      starts = lineStarts(textBox.value);
      ((data && data.trace) || []).forEach((t) => {
        if (!byLine.has(t.line)) byLine.set(t.line, []);
        byLine.get(t.line).push(t);
      });
      renderInput();
      renderResults();
      renderCheck();
    };

    // --- Hover: Text box (input -> rule and Values) ---------------------------------------
    attachTextareaHover(textBox, (index) => {
      if (!starts.length || !last || !last.ok) return null;
      const line = lineOfIndex(starts, index);
      const entries = byLine.get(line);
      const lineText = textBox.value.split('\n')[line] || '';
      if (!entries) {
        return lineText.trim() ? `<div class="regex-tip-title">Line ${line + 1}</div><div class="tip-note">No rule matched this line.</div>` : null;
      }
      const toUnit = codePointToUnitMapper(lineText);
      const col = index - starts[line];
      const blocks = entries.map((t) => {
        const values = Object.entries(t.values || {}).map(([name, [s0, e0, v]]) => {
          const hovered = col >= toUnit(s0) && col < toUnit(e0) ? ' <strong>(hovered)</strong>' : '';
          return `<li><code>${escapeTip(name)}</code>${hovered} = <code>${escapeTip(v)}</code></li>`;
        }).join('');
        return `
          <div>State <code>${escapeTip(t.state)}</code> · rule on template line ${escapeTip(t.rule_line)}</div>
          <div><code>${escapeTip(t.rule)}</code>${t.action ? ` <code>${escapeTip(t.action)}</code>` : ''}</div>
          ${values ? `<div class="regex-tip-groups-label">Captured into record ${t.record + 1}</div><ul class="regex-tip-groups">${values}</ul>` : '<div class="tip-note">No Values captured on this line.</div>'}`;
      }).join('<hr class="tip-sep">');
      return `<div class="regex-tip-title">Line ${line + 1}</div>${blocks}`;
    });

    // --- Hover: template (Values, rules, actions, states) -> two-way highlights ----------
    attachTextareaHover(template, (index) => {
      const scan = scanFor();
      const token = scan.tokens.filter((t) => index >= t.start && index < t.end)
        .sort((x, y) => (x.end - x.start) - (y.end - y.start))[0];
      if (!token) {
        clearFocus();
        return null;
      }
      const trace = (last && last.ok && last.trace) || [];
      if (token.type === 'value' || token.type === 'ref' || token.type === 'valueregex') {
        const v = scan.values[token.name];
        const refs = scan.tokens.filter((t) => t.type === 'ref' && t.name === token.name);
        showTemplateRanges([...(v ? [{ start: v.start, end: v.end }] : []), ...refs]);
        renderInput({ value: token.name });
        const captures = trace.filter((t) => t.values && t.values[token.name]).length;
        if (!v) return `<div class="regex-tip-title"><code>${escapeTip(token.name)}</code></div><div class="tip-error">No Value with this name is declared.</div>`;
        const opts = v.options.map((o) => `<li><code>${escapeTip(o)}</code>: ${escapeTip(TEXTFSM_OPTION_HELP[o] || 'Unknown option.')}</li>`).join('');
        return `<div class="regex-tip-title">Value <code>${escapeTip(token.name)}</code> <code>${escapeTip(v.regex)}</code></div>`
          + (opts ? `<ul class="regex-tip-groups">${opts}</ul>` : '')
          + `<div>Used in ${refs.length} rule${refs.length === 1 ? '' : 's'}${refs.length ? ` (line ${escapeTip(Array.from(new Set(refs.map((r) => r.line))).join(', '))})` : ''}; captured on ${captures} input line${captures === 1 ? '' : 's'} (outlined in Text).</div>`;
      }
      if (token.type === 'option') {
        showTemplateRanges([token]);
        renderInput();
        return `<div class="regex-tip-title"><code>${escapeTip(token.word)}</code></div><div>${escapeTip(TEXTFSM_OPTION_HELP[token.word] || 'Unknown option: TextFSM will reject the template.')}</div>`;
      }
      if (token.type === 'rule') {
        const lines = new Set(trace.filter((t) => t.rule_line === token.line).map((t) => t.line));
        showTemplateRanges([token]);
        renderInput({ lines });
        const regex = ruleRegex(token.line);
        return `<div class="regex-tip-title">Rule on line ${token.line} (state ${escapeTip(token.state || '?')})</div>`
          + (regex ? `<div>Regex TextFSM runs: <code>${escapeTip(regex)}</code></div>` : '')
          + `<div>${lines.size ? `Matched ${lines.size} input line${lines.size === 1 ? '' : 's'} (highlighted in Text).` : '<span class="tip-warn">Matched no input line.</span>'}</div>`;
      }
      if (token.type === 'action') {
        showTemplateRanges([token]);
        renderInput();
        return `<div class="regex-tip-title"><code>${escapeTip(token.word)}</code></div><div>${escapeTip(TEXTFSM_ACTION_HELP[token.word])}</div>`;
      }
      if (token.type === 'state' || token.type === 'statelink') {
        const st = scan.states[token.name];
        const links = scan.tokens.filter((t) => t.type === 'statelink' && t.name === token.name);
        const stateRules = scan.rules.filter((r) => r.state === token.name);
        showTemplateRanges([...(st ? [{ start: st.start, end: st.end }] : []), ...links]);
        renderInput({ lines: new Set(trace.filter((t) => t.state === token.name).map((t) => t.line)) });
        const help = TEXTFSM_STATE_HELP[token.name] ? `<div>${escapeTip(TEXTFSM_STATE_HELP[token.name])}</div>` : '';
        if (!st && !TEXTFSM_STATE_HELP[token.name]) return `<div class="regex-tip-title">State <code>${escapeTip(token.name)}</code></div><div class="tip-error">This state is not defined.</div>`;
        return `<div class="regex-tip-title">State <code>${escapeTip(token.name)}</code></div>${help}`
          + (st ? `<div>Defined on line ${st.line} with ${stateRules.length} rule${stateRules.length === 1 ? '' : 's'}.</div>` : '')
          + `<div>${links.length ? `Entered from line${links.length > 1 ? 's' : ''} ${escapeTip(links.map((l) => l.line).join(', '))}.` : (token.name === 'Start' ? 'Parsing starts here.' : '<span class="tip-warn">No rule jumps here.</span>')}</div>`;
      }
      return null;
    });
    template.addEventListener('mouseleave', clearFocus);
    template.addEventListener('input', () => {
      tmplLayer.innerHTML = '';
    });
    return;
  }

  if (tool.id === 'json-schema' && inputs.data) {
    // Data -> JSON path, and every schema error underlined where it happens.
    const overlay = attachOverlay(inputs.data);
    let errors = [];
    let cache = { text: null, nodes: [] };
    const nodesFor = (text) => {
      if (cache.text !== text) cache = { text, nodes: jsonNodePositions(text).nodes };
      return cache.nodes;
    };
    const samePath = (a, b) => a.length === b.length && a.every((p, k) => p === b[k]);
    toolResultHooks['json-schema'] = (data) => {
      errors = (data && data.ok && data.errors) || [];
      const text = inputs.data.value;
      const nodes = nodesFor(text);
      const ranges = [];
      errors.forEach((e) => {
        const node = nodes.find((n) => samePath(n.path, e.path));
        if (!node) return;
        const useKey = node.key && node.type !== 'scalar';
        const [start, end] = useKey ? node.key : node.type === 'scalar' ? [node.start, node.end] : [node.start, node.start + 1];
        ranges.push({ start, end, cls: 'ov-error' });
      });
      overlay.render(rangesToHtml(text, ranges));
    };
    attachTextareaHover(inputs.data, (index) => {
      const node = jsonNodeAt(nodesFor(inputs.data.value), index);
      if (!node) return null;
      const here = errors.filter((e) => samePath(e.path, node.path));
      const errorHtml = here.map((e) => `<li>${escapeTip(e.message)} <span class="tip-note">(${escapeTip(e.validator)})</span></li>`).join('');
      return `
        <div class="regex-tip-title"><code>${escapeTip(jsonPathDisplay(node.path))}</code></div>
        ${errorHtml ? `<div class="regex-tip-groups-label tip-error">Schema error${here.length > 1 ? 's' : ''}</div><ul class="regex-tip-groups">${errorHtml}</ul>` : '<div class="tip-note">No schema errors here.</div>'}`;
    });
    return;
  }

  if (tool.id === 'jmespath' && inputs.data) {
    // Data -> the JMESPath expression that selects the hovered value.
    attachOverlay(inputs.data);
    let cache = { text: null, nodes: [] };
    attachTextareaHover(inputs.data, (index) => {
      const text = inputs.data.value;
      if (cache.text !== text) cache = { text, nodes: jsonNodePositions(text).nodes };
      const node = jsonNodeAt(cache.nodes, index);
      if (!node) return null;
      const value = node.type === 'scalar' ? text.slice(node.start, node.end) : node.type === 'object' ? '{ … }' : '[ … ]';
      return `
        <div class="regex-tip-title">JMESPath</div>
        <div><code>${escapeTip(jmespathOf(node.path))}</code></div>
        <div>Value <code>${escapeTip(tipPreview(value))}</code></div>
        <div class="tip-note">Type it in the Expression box to select this value. Use [*] instead of [${'n'}] to select it from every item.</div>`;
    });
    return;
  }

  if (tool.id === 'xpath' && inputs.xml) {
    // XML -> the element's XPath, and highlights for the nodes the expression matched.
    const overlay = attachOverlay(inputs.xml);
    let cache = { text: null, els: [] };
    let matched = new Map();
    const elsFor = (text) => {
      if (cache.text !== text) cache = { text, els: xmlElementPositions(text) };
      return cache.els;
    };
    toolResultHooks.xpath = (data) => {
      matched = new Map();
      const text = inputs.xml.value;
      if (!data || !data.ok || !Array.isArray(data.nodes)) {
        overlay.plain();
        return;
      }
      const els = elsFor(text);
      const ranges = [];
      data.nodes.forEach((n) => {
        const el = els[n.element];
        if (!el) return;
        matched.set(el.index, n.kind);
        if (n.kind === 'text') {
          ranges.push({ start: el.innerStart, end: el.innerEnd, cls: 'ov-match' });
        } else if (n.kind === 'attribute' && n.name) {
          const local = n.name.replace(/^\{[^}]*\}/, '');
          const attr = (el.raw.match(new RegExp(`\\s((?:[\\w.-]+:)?${local.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})\\s*=`)) || [])[1];
          const at = attr ? el.raw.indexOf(attr) : -1;
          if (at > 0) ranges.push({ start: el.start + at, end: el.start + at + attr.length, cls: 'ov-match' });
        } else {
          ranges.push({ start: el.start, end: el.end, cls: 'ov-match' });
        }
      });
      overlay.render(rangesToHtml(text, ranges));
    };
    attachTextareaHover(inputs.xml, (index) => {
      const els = elsFor(inputs.xml.value);
      let el = null;
      els.forEach((e) => {
        if (index >= e.start && index < e.end) el = e;
      });
      if (!el) return null;
      const attr = index < el.tagEnd ? xmlAttributeAt(el, index) : null;
      const path = attr ? `${el.path}/@${attr.name}` : el.path;
      const hit = matched.get(el.index);
      return `
        <div class="regex-tip-title">XPath</div>
        <div><code>${escapeTip(path)}</code></div>
        ${hit ? `<div class="tip-match">Matched by your expression (${escapeTip(hit)}).</div>` : ''}
        ${el.defaultNs ? `<div class="tip-note">This element is in a default namespace (xmlns), so a plain path will not match. Use //*[local-name()='${escapeTip(el.name)}'] or register a prefix.</div>` : ''}`;
    });
  }
}

// "Where it's used" panel per tool: what it is, where you meet it in practice, typical tasks, docs.
const toolAbout = {
  jinja2: {
    what: 'Jinja2 is a text template engine: plain text with {{ variables }}, {% loops %} and {% if %} blocks, filled in from structured data.',
    usedIn: [
      'Python scripts: jinja2.Environment(...).from_string(...).render(...), Nornir (nornir_jinja2), Salt (Render as: Python)',
      'Ansible: the template module, and every {{ }} expression in playbooks and inventories (Render as: Ansible)',
      'NetBox: config templates and export templates (Render as: NetBox)',
      'Network vendors’ and DevOps tools that generate configs or reports from data'
    ],
    tasks: [
      'Generate device configs (interfaces, VLANs, BGP, ACLs) from YAML or JSON variables',
      'Check a template’s output before it goes into Ansible or NetBox',
      'Build change-request snippets or documentation from inventory data'
    ],
    docs: 'https://jinja.palletsprojects.com/en/stable/templates/'
  },
  regex: {
    what: 'Regular expressions describe text patterns. This tester matches with Python’s re module (the same engine as Ansible, TextFSM and TTP), and checks whether the pattern also works in grep and on Cisco IOS/IOS-XE.',
    usedIn: [
      'Python scripts (re module), and every parser below: TextFSM Value definitions are regexes',
      'Ansible filters: regex_search, regex_replace, regex_findall',
      'Device CLI: "show run | include", BGP AS-path access-lists and community lists (Cisco IOS regex is simpler than Python’s: see the portability check)',
      'Linux: grep, sed and awk (POSIX flavours; grep -P is close to Python)',
      'Splunk SPL: rex (extract fields with named groups), regex (filter events), eval match() and replace(): PCRE, see the portability check and Copy as',
      'Log tools (syslog filters, Graylog) and editors’ search and replace'
    ],
    tasks: [
      'Pull interface names, IPs, MACs or serials out of CLI output',
      'Build and debug the patterns used inside TextFSM templates',
      'Match log lines or validate input formats (hostnames, VLAN ranges)'
    ],
    docs: 'https://docs.python.org/3/library/re.html'
  },
  textfsm: {
    what: 'TextFSM (from Google) turns semi-structured CLI output into a table, using a template of regex Values and state rules.',
    usedIn: [
      'ntc-templates: a large community library of ready-made templates for show commands',
      'Netmiko: send_command(..., use_textfsm=True) returns parsed data',
      'Ansible: ansible.utils.cli_parse (textfsm / ntc_templates parsers)',
      'Nornir and many Python network scripts'
    ],
    tasks: [
      'Parse "show ip interface brief", "show version", "show cdp neighbors" into rows',
      'Write or fix a template when ntc-templates has none for your command or platform',
      'Feed parsed output into checks, reports or a source of truth'
    ],
    docs: 'https://github.com/google/textfsm/wiki/TextFSM'
  },
  convert: {
    what: 'Converts the same data between JSON, YAML and XML.',
    usedIn: [
      'Ansible vars and inventories are YAML; REST APIs (NetBox, Meraki, controllers) speak JSON',
      'NETCONF and some device outputs are XML (Junos "| display xml", NX-OS "| xml")',
      'NetBox config contexts and Kubernetes manifests (JSON vs YAML)'
    ],
    tasks: [
      'Turn an API JSON response into YAML vars for Ansible or the J2 Renderer',
      'Turn XML from NETCONF or a device into JSON to query it with JMESPath',
      'Check that a YAML file parses the way you expect'
    ],
    docs: 'https://yaml.org/spec/1.2.2/'
  },
  jmespath: {
    what: 'JMESPath is a query language for JSON: pick fields, filter lists and reshape data with one expression.',
    usedIn: [
      'AWS CLI and Azure CLI: the --query option',
      'Ansible: the json_query filter (community.general collection)',
      'Python: the jmespath library, used to filter REST API responses (NetBox, Meraki, DNA Center, RESTCONF)'
    ],
    tasks: [
      'Get just the names and IPs out of a long API response',
      'Filter a list, e.g. interfaces where enabled is true',
      'Prototype the json_query expression for an Ansible playbook'
    ],
    docs: 'https://jmespath.org/tutorial.html'
  },
  'python-playground': {
    what: 'A persistent Python session with var1-var3 preloaded, for quick experiments.',
    usedIn: [
      'Prototyping the logic of a script, Nornir task or Ansible custom filter before writing it properly',
      'Standard modules ready to use: ipaddress, json, re, collections, itertools'
    ],
    tasks: [
      'Subnet maths with ipaddress (hosts in a /26, does an IP belong to a prefix)',
      'Transform parsed or API data (sort, group, filter) before it goes into a template',
      'Try a regex or a comprehension against real sample data'
    ],
    docs: 'https://docs.python.org/3/library/ipaddress.html'
  },
  ttp: {
    what: 'TTP (Template Text Parser) parses text with templates that look like the text itself, with {{ placeholders }} where values go.',
    usedIn: [
      'Netmiko: send_command(..., use_ttp=True, ttp_template=...)',
      'Ansible: ansible.utils.cli_parse (ttp parser)',
      'Nornir (nornir_salt) and Python scripts'
    ],
    tasks: [
      'Parse running-config sections (interfaces, BGP neighbours) into nested data',
      'Parse output that is too irregular for a TextFSM table',
      'Turn existing configs into structured data for a source of truth'
    ],
    docs: 'https://ttp.readthedocs.io/'
  },
  xpath: {
    what: 'XPath selects nodes in an XML document by path and condition.',
    usedIn: [
      'NETCONF: XPath filters in get / get-config (where the device supports the :xpath capability), e.g. with ncclient',
      'YANG models: "when" and "must" statements are XPath expressions',
      'XML device output (Junos "| display xml", NX-OS "| xml") and Python lxml'
    ],
    tasks: [
      'Find enabled interfaces or specific leaves in a NETCONF reply',
      'Write the filter expression before putting it into a script',
      'Extract values from XML exports'
    ],
    docs: 'https://developer.mozilla.org/en-US/docs/Web/XPath'
  },
  'json-schema': {
    what: 'JSON Schema describes the expected shape of JSON data (required keys, types, allowed values), so data can be validated automatically.',
    usedIn: [
      'Ansible: ansible.utils.validate with the jsonschema engine',
      'OpenAPI specs (e.g. the NetBox REST API schema) describe payloads with JSON Schema',
      'CI pipelines that check inventory or source-of-truth data before a deployment'
    ],
    tasks: [
      'Make sure every device in your vars has a hostname, mgmt IP and a valid role',
      'Catch typos and wrong types in YAML/JSON before they reach a template',
      'Document what an automation expects as input'
    ],
    docs: 'https://json-schema.org/learn/getting-started-step-by-step'
  },
  'data-model': {
    what: 'Generates a starting JSON Schema or Pydantic model from sample data, then validates other data against it.',
    usedIn: [
      'Pydantic models in Python tools and APIs (e.g. FastAPI) to type and validate data',
      'JSON Schema for the validation uses listed under JSON Schema Validator'
    ],
    tasks: [
      'Bootstrap a model from a real API response instead of writing it by hand',
      'Detect drift: does today’s payload still match yesterday’s shape?',
      'Start typed code for scripts that consume API data'
    ],
    docs: 'https://docs.pydantic.dev/latest/concepts/models/'
  },
  base64: {
    what: 'Base64 encodes binary or text data as plain ASCII. It is an encoding, not encryption: anyone can decode it.',
    usedIn: [
      'HTTP Basic authentication: the Authorization header carries base64(user:password)',
      'Certificates and keys: the body of a PEM file is base64',
      'Kubernetes secrets, cloud-init user-data, and APIs that return file contents (e.g. GitHub)'
    ],
    tasks: [
      'Decode a Basic auth header or a Kubernetes secret while troubleshooting',
      'Encode a small config or script for an API that expects base64',
      'Check what an opaque base64 string in a payload actually contains'
    ],
    docs: 'https://developer.mozilla.org/en-US/docs/Glossary/Base64'
  },
  http: {
    what: 'A webhook is a URL that starts something when it receives an HTTP request, usually a POST with a JSON body. This tab sends the request from the toolkit’s server, so any URL the server can reach works (no browser CORS limits), and it shows the curl command for the same request.',
    usedIn: [
      'Event-Driven Ansible: the ansible.eda.webhook source turns a POSTed JSON payload into an event for a rulebook',
      'AWX / Ansible Automation Platform: webhook-enabled job templates, and the REST API that launches jobs',
      'Alerting and ChatOps: Slack incoming webhooks, Microsoft Teams (Workflows), Alertmanager and Grafana webhook receivers',
      'NetBox event rules and webhooks: test the receiver before NetBox calls it'
    ],
    tasks: [
      'Trigger a webhook by hand to test a pipeline before wiring it to a real event',
      'See how a receiver answers a good and a broken payload (status, headers, body)',
      'Get a ready-to-paste curl command for a script, cron job or runbook'
    ],
    docs: 'https://curl.se/docs/manpage.html'
  }
};

function createToolAbout(toolId) {
  const about = toolAbout[toolId];
  if (!about) return null;

  const wrap = document.createElement('details');
  wrap.className = 'regex-cheatsheet tool-about';

  const summary = document.createElement('summary');
  summary.textContent = 'Where it’s used';
  wrap.appendChild(summary);

  const list = (items) => `<ul>${items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`;
  const content = document.createElement('div');
  content.className = 'regex-cheatsheet-content tool-about-content';
  content.innerHTML = `
    <p>${escapeHtml(about.what)}</p>
    <div class="tool-about-cols">
      <div><h4>You’ll meet it in</h4>${list(about.usedIn)}</div>
      <div><h4>Typical tasks</h4>${list(about.tasks)}</div>
    </div>
    <p class="tool-about-docs">Docs: <a href="${escapeHtml(about.docs)}" target="_blank" rel="noopener noreferrer">${escapeHtml(about.docs)}</a></p>
  `;
  wrap.appendChild(content);
  return wrap;
}

const toolCheatsheetRows = {
  xpath: [
    ['Path Basics', '//node', 'Search anywhere in document', '//interface/name'],
    ['Path Basics', '/root/node', 'Absolute path from root', '/rpc-reply/data/interfaces'],
    ['Filters', "[name='Lo0']", 'Predicate filter by value', "//interface[name='Loopback0']"],
    ['Filters', '[@attr="x"]', 'Filter by attribute', '//entry[@name="mgmt"]'],
    ['Functions', 'text()', 'Extract text node', '//name/text()'],
    ['Functions', 'contains(a,b)', 'Substring check', "//description[contains(.,'WAN')]"],
    ['Functions', 'starts-with(a,b)', 'Prefix match', "//name[starts-with(.,'Gig')]"],
    ['Indexes', '[1]', 'First element (XPath is 1-based)', '//interface[1]']
  ],
  jmespath: [
    ['Selections', 'interfaces[*].name', 'Project list field', 'interfaces[*].name'],
    ['Filters', '[?enabled==`true`]', 'Filter array values', 'interfaces[?enabled==`true`]'],
    ['Objects', '{n:name,e:enabled}', 'Create mapped object', 'interfaces[].{n:name,e:enabled}'],
    ['Pipe', 'expr | expr', 'Chain expressions', 'interfaces | length(@)'],
    ['Functions', 'length(@)', 'Count items/characters', 'length(interfaces)'],
    ['Functions', 'sort_by(arr,&key)', 'Sort by key', 'sort_by(interfaces,&name)'],
    ['Contains', 'contains(arr,x)', 'Membership test', "contains(tags, 'edge')"],
    ['Literals', '`123` / `true`', 'Literal numeric/bool', 'errors > `0`']
  ],
  'json-schema': [
    ['Core', '"type"', 'Defines allowed type', '"type": "object"'],
    ['Core', '"properties"', 'Defines object keys', '"properties": { ... }'],
    ['Core', '"required"', 'Mandatory fields', '"required": ["hostname"]'],
    ['Arrays', '"items"', 'Schema for each array item', '"items": { "type":"object" }'],
    ['Validation', '"enum"', 'Allowed values only', '"enum": ["edge","core"]'],
    ['Validation', '"pattern"', 'Regex validation for strings', '"pattern":"^\\\\d+\\\\.\\\\d+..."'],
    ['Validation', '"minLength"/"maxLength"', 'String size constraints', '"minLength": 3'],
    ['Control', '"additionalProperties"', 'Allow or block unknown keys', '"additionalProperties": false']
  ],
  textfsm: [
    ["Values", "Value NAME (regex)", "Declare a field; the regex must be in parentheses", "Value INTERFACE (\\S+)"],
    ["Values", "Value Filldown NAME (...)", "Keep the value in following records (only Clearall clears it)", "Value Filldown VRF (\\S+)"],
    ["Values", "Value Required NAME (...)", "Only save a record if this Value has a value", "Value Required NAME (\\S+)"],
    ["Values", "Value List NAME (...)", "Collect every match into a list", "Value List IPS (\\S+)"],
    ["Values", "Value Key NAME (...)", "Part of the record's unique key (for clitable merges)", "Value Key INTERFACE (\\S+)"],
    ["Values", "Value Fillup NAME (...)", "Copy the value upward into earlier records that lack it", "Value Fillup VLAN (\\d+)"],
    ["Values", "Value Filldown,Required ...", "Combine options with commas, no spaces", "Value Filldown,Required VRF (\\S+)"],
    ["States", "Start", "Parsing begins here (required); a blank line separates Values from states", "Start"],
    ["States", "EOF", "Runs at end of input and saves a final record; an empty EOF state turns that off", "EOF"],
    ["States", "End", "Stop parsing; no final record", "^Total -> End"],
    ["Rules", "  ^regex", "A rule: indented, starts with ^, matched against each input line", "  ^interface ${INTERFACE}"],
    ["Rules", "${NAME} / $NAME", "Insert a Value's regex as a named group", "  ^ ip address ${IP}"],
    ["Rules", "$$", "End of line ($ alone would start a Value name)", "  ^!$$"],
    ["Actions", "-> Next", "Default: done with this line, read the next one", "  ^foo -> Next"],
    ["Actions", "-> Continue", "Try the following rules on the SAME line (no state change allowed)", "  ^ intf ${NAME} -> Continue"],
    ["Actions", "-> Record", "Save the current Values as a record, then clear them (not Filldown)", "  ^! -> Record"],
    ["Actions", "-> Clear / -> Clearall", "Clear Values except Filldown / clear all Values", "  ^VRF -> Clearall"],
    ["Actions", "-> Next.Record", "Line action and record action combined", "  ^$$ -> Next.Record"],
    ["Actions", "-> Record NewState", "Record, then move to another state", "  ^! -> Record Start"],
    ["Actions", "-> Error \"message\"", "Stop with an error (no records returned)", "  ^% Invalid -> Error \"bad command\""],
    ["Other", "# comment", "Comment line (Values section or states)", "# show ip int brief"],
    ["Templates", "ntc-templates", "Use the loader above the editors, or browse the library online", "https://github.com/networktocode/ntc-templates/tree/master/ntc_templates/templates"]
  ],
  ttp: [
    ['Groups', '<group name="x">', 'Define capture section', '<group name="interfaces">'],
    ['Variables', '{{ var }}', 'Capture value token', 'interface {{ name }}'],
    ['Filters', '{{ desc | ORPHRASE }}', 'Apply built-in extractor', '{{ ip | PHRASE }}'],
    ['Hierarchy', '<group name="a.b">', 'Nested output keys', '<group name="ifaces.core">'],
    ['Literals', 'plain text', 'Must match text literally', 'ip address'],
    ['End', '</group>', 'Close group section', '</group>']
  ],
  jinja2: [
    ["Output", "{{ var }}", "Print a variable", "{{ hostname }}"],
    ["Output", "obj.key / obj[\"key\"]", "Dict key or attribute; brackets for keys with dashes or spaces", "{{ device[\"serial-number\"] }}"],
    ["Output", "list[0] / list[-1]", "Index into a list; negative counts from the end", "{{ ntp_servers[-1] }}"],
    ["Output", "a ~ b", "Join into one string (converts numbers)", "{{ \"Vlan\" ~ vlans[0].id }}"],
    ["Output", "x if cond else y", "Inline if", "{{ \"no shutdown\" if interfaces[0].enabled else \"shutdown\" }}"],
    ["Comment", "{# ... #}", "Comment; never appears in the output", "{# TODO: add QoS #}"],
    ["Loop", "{% for x in xs %}...{% endfor %}", "Loop over a list", "{% for i in interfaces %}interface {{ i.name }}\n{% endfor %}"],
    ["Loop", "{% for x in xs if cond %}", "Loop over matching items only", "{% for i in interfaces if i.enabled %}{{ i.name }} {% endfor %}"],
    ["Loop", "{% for ... %}{% else %}", "else runs when the list is empty", "{% for s in [] %}ntp server {{ s }}{% else %}! no NTP{% endfor %}"],
    ["Loop", "{% for k, v in d.items() %}", "Loop over a dict", "{% for name, vid in vlan_map.items() %}vlan {{ vid }} name {{ name }}\n{% endfor %}"],
    ["Loop", "loop.index / loop.index0", "Position, 1-based / 0-based", "{% for p in prefixes %}seq {{ loop.index * 10 }} permit {{ p }}\n{% endfor %}"],
    ["Loop", "loop.first / loop.last / loop.length", "First / last item, item count (e.g. JSON commas)", "[{% for s in ntp_servers %}\"{{ s }}\"{{ \",\" if not loop.last }}{% endfor %}]"],
    ["Condition", "{% if %}{% elif %}{% else %}{% endif %}", "Conditional block", "{% if interfaces[1].mode == \"access\" %}access{% elif interfaces[1].mode == \"trunk\" %}trunk{% else %}routed{% endif %}"],
    ["Tests", "x is defined / is not defined", "Variable exists?", "{% if snmp is defined %}snmp-server community {{ snmp.community }}{% endif %}"],
    ["Tests", "x is none", "Value is null / None", "{{ \"no IP\" if interfaces[2].ip is none }}"],
    ["Tests", "x in list / string / dict", "Membership", "{{ \"yes\" if \"10.0.0.1\" in ntp_servers }}"],
    ["Variables", "{% set x = value %}", "Assign a variable", "{% set mgmt_vlan = 99 %}vlan {{ mgmt_vlan }}"],
    ["Variables", "namespace(...)", "Keep a value changed inside a loop (a plain set inside a loop is lost)", "{% set ns = namespace(up=0) %}{% for i in interfaces if i.enabled %}{% set ns.up = ns.up + 1 %}{% endfor %}{{ ns.up }} up"],
    ["Variables", "{% set x %}...{% endset %}", "Capture rendered text into a variable", "{% set banner %}Managed by automation{% endset %}{{ banner | upper }}"],
    ["Text", "v | default(\"x\", true)", "Fallback when undefined; with true also when empty or None", "{{ interfaces[2].description | default(\"unused\", true) }}"],
    ["Text", "upper / lower / title / trim", "Change case, strip spaces", "{{ hostname | upper }}"],
    ["Text", "replace(\"a\", \"b\")", "Replace text", "{{ interfaces[0].name | replace(\"GigabitEthernet\", \"Gi\") }}"],
    ["Text", "x.split(\"/\")[0]", "Python string methods work (split, startswith, ...)", "{{ interfaces[0].ip.split(\"/\")[0] }}"],
    ["Text", "\"%-12s %s\" | format(a, b)", "printf-style formatting, e.g. padded columns", "{{ \"%-22s %s\" | format(interfaces[0].name, interfaces[0].description) }}"],
    ["Text", "indent(n) / indent(n, first=true)", "Indent every line after the first (or all lines)", "{{ \"a\\nb\" | indent(2, first=true) }}"],
    ["Lists", "join(\", \")", "List to string", "{{ ntp_servers | join(\", \") }}"],
    ["Lists", "length / first / last", "Count, first / last item", "{{ interfaces | length }}"],
    ["Lists", "selectattr / rejectattr", "Keep / drop items by attribute test", "{{ interfaces | selectattr(\"enabled\") | map(attribute=\"name\") | list }}"],
    ["Lists", "selectattr(\"k\", \"eq\", v)", "Keep items where an attribute equals a value", "{{ interfaces | selectattr(\"mode\", \"eq\", \"access\") | map(attribute=\"name\") | join(\",\") }}"],
    ["Lists", "map(attribute=\"k\")", "Pick one attribute from every item", "{{ vlans | map(attribute=\"id\") | join(\",\") }}"],
    ["Lists", "sort(attribute=\"k\") / unique", "Sort, remove duplicates", "{{ vlans | sort(attribute=\"id\", reverse=true) | map(attribute=\"name\") | join(\" \") }}"],
    ["Lists", "groupby(\"k\")", "Group items by an attribute", "{% for mode, items in interfaces | groupby(\"mode\") %}{{ mode }}: {{ items | length }}\n{% endfor %}"],
    ["Lists", "sum(attribute=\"k\")", "Add up a numeric attribute", "{{ interfaces | sum(attribute=\"speed\") }}"],
    ["Convert", "int / float / string / list", "Change type", "{{ \"100\" | int + 1 }}"],
    ["Convert", "tojson", "Value as JSON (quotes, lists, null); escapes ' as \\u0027", "{{ ntp_servers | tojson }}"],
    ["Macro", "{% macro f(a) %}...{% endmacro %}", "Reusable block; call it like a function", "{% macro desc(t) %}description {{ t | upper }}{% endmacro %}{{ desc(\"uplink\") }}"],
    ["Whitespace", "{%- ... -%} / {{- ... -}}", "Remove whitespace and newlines before / after the tag", "{%- for x in y -%}"],
    ["Whitespace", "trim_blocks", "Drops the newline after a block tag. On by default in Python mode and Ansible; off in NetBox", "{% if x %}\\n...{% endif %}"],
    ["Whitespace", "lstrip_blocks", "Strips spaces before a block tag on its line. On by default in Python mode; off in Ansible and NetBox", "  {% if x %}"],
    ["Python", "Environment(trim_blocks=True, ...)", "Render as: Python shows the Python code for the options you pick", "env.from_string(text).render(**variables)"],
    ["Python", "undefined=StrictUndefined", "A missing variable is an error (default here). Undefined renders it empty", "{{ missing }}"],
    ["Python", "{% do l.append(x) %}", "Needs the 'do' extension (Python options: ext do)", "{% set l = [] %}{% do l.append(1) %}{{ l }}"],
    ["Python", "{% break %} / {% continue %}", "Needs the 'loopcontrols' extension", "{% for i in interfaces %}{% if not i.enabled %}{% break %}{% endif %}{{ i.name }} {% endfor %}"],
    ["Ansible", "foo.bar | default(x)", "Works even when foo is missing (Render as: Ansible)", "{{ snmp.community | default(\"public\") }}"],
    ["Ansible", "to_nice_yaml / to_nice_json", "Data as YAML / JSON (indent 4; JSON keys sorted)", "{{ interfaces[0] | to_nice_yaml }}"],
    ["Ansible", "regex_replace(\"re\", \"\\\\1\")", "Regex replace; backreferences are \\1, not $1", "{{ interfaces[0].name | regex_replace(\"GigabitEthernet\", \"Gi\") }}"],
    ["Ansible", "regex_search / regex_findall", "First match (None if none) / every match", "{{ interfaces[0].name | regex_search(\"[0-9/]+\") }}"],
    ["Ansible", "combine(d, recursive=true)", "Merge dicts; later ones win", "{{ {\"a\": 1} | combine({\"b\": 2}) }}"],
    ["Ansible", "dict2items / items2dict", "Dict to [{key, value}] and back", "{{ {\"a\": 1} | dict2items }}"],
    ["Ansible", "ipaddr(\"network\") ...", "Subset: address, network, netmask, prefix, broadcast; ipv4 / ipv6", "{{ \"10.1.2.3/24\" | ipaddr(\"network\") }}"],
    ["Raw", "{% raw %}...{% endraw %}", "Output Jinja syntax literally", "{% raw %}{{ not rendered }}{% endraw %}"],
    ["NetBox", "\"NAME\" | env", "Environment variable, only if allowed by JINJA_ENVIRONMENT_PARAMS (None here)", "{{ \"SITE_CODE\" | env }}"],
    ["NetBox", "device / virtualmachine", "Set by NetBox when rendering a device / VM config: the real object, not a dict", "{{ device.name }}"],
    ["NetBox", "ipam.Prefix.objects.filter(...)", "Database query: works only inside NetBox. Never name your own variables ipam, dcim, ...", "{% for p in ipam.Prefix.objects.filter(status=\"active\") %}"]
  ],
  'python-playground': [
    ['Flow', 'for / if / def', 'Core control structures', 'for i in value["interfaces"]'],
    ['Collections', 'list/dict comprehensions', 'Compact transforms', '[i["name"] for i in ...]'],
    ['Debug', 'print(...)', 'Inspect intermediate values', 'print(type(value))'],
    ['Safety', '.get("key")', 'Avoid KeyError on optional keys', 'value.get("hostname")'],
    ['Sorting', 'sorted(data,key=...)', 'Deterministic ordering', 'sorted(intfs, key=lambda x: x["name"])'],
    ['JSON', 'json.dumps(x,indent=2)', 'Pretty print objects', 'json.dumps(value, indent=2)']
  ],
  http: [
    ['Method', '-X METHOD', 'Set the method. --data-raw alone already means POST', 'curl -X PUT URL'],
    ['Body', "--data-raw '...'", 'Send the text as it is (an @ is not read as a file)', "--data-raw '{\"event\":\"test\"}'"],
    ['Body', '--data-binary @file', 'Send a file byte for byte', '--data-binary @payload.json'],
    ['Body', '-d @file', 'Send a file, but with its line breaks removed', '-d @payload.json'],
    ['Body', "--json '...'", 'curl 7.82+: body plus Content-Type and Accept: application/json', "curl --json '{\"a\":1}' URL"],
    ['Headers', "-H 'Name: value'", 'Add a header', "-H 'Authorization: Bearer TOKEN'"],
    ['Headers', "-H 'Name:'", 'Remove a header curl adds by default', "-H 'User-Agent:'"],
    ['Auth', '-u user:pass', 'HTTP Basic authentication', 'curl -u admin:secret URL'],
    ['TLS', '-k / --insecure', 'Skip the certificate check (lab, self-signed)', 'curl -k https://10.0.0.1/api'],
    ['TLS', '--cacert file', 'Trust a private CA instead of using -k', '--cacert lab-ca.pem'],
    ['Redirects', '-L', 'Follow 301/302/307/308 redirects', 'curl -L URL'],
    ['Output', '-i', 'Show the response headers with the body', 'curl -i URL'],
    ['Output', '-v', 'Show the request and response headers (debug)', 'curl -v URL'],
    ['Output', "-w '%{http_code}'", 'Print the status code (with -s -o /dev/null for only that)', "curl -s -o /dev/null -w '%{http_code}\\n' URL"],
    ['Scripts', '--fail-with-body', 'curl 7.76+: exit code 22 on 4xx/5xx, body still printed', 'curl --fail-with-body -sS URL'],
    ['Scripts', '-sS', 'No progress bar, but still show errors', 'curl -sS URL'],
    ['Timeouts', '--max-time N', 'Give up after N seconds in total', '--max-time 10 --connect-timeout 5'],
    ['Proxy', '-x URL / --noproxy', 'Use a proxy, or skip it for some hosts', "--noproxy '*'"],
    ['Windows', 'curl.exe', 'In Windows PowerShell 5, curl is Invoke-WebRequest', 'curl.exe -X POST URL']
  ]
};

function highlightByRules(text, rules) {
  let i = 0;
  let html = '';
  while (i < text.length) {
    const rest = text.slice(i);
    let found = false;
    for (const rule of rules) {
      const match = rest.match(rule.regex);
      if (!match) continue;
      html += `<span class="${rule.className}">${escapeHtml(match[0])}</span>`;
      i += match[0].length;
      found = true;
      break;
    }
    if (!found) {
      html += escapeHtml(text[i]);
      i += 1;
    }
  }
  return html;
}

function highlightJsonLike(text, schemaMode = false) {
  const schemaKeys = new Set(['$schema', 'type', 'properties', 'required', 'items', 'enum', 'pattern', 'additionalProperties', 'minLength', 'maxLength', 'minimum', 'maximum']);
  let i = 0;
  let html = '';
  while (i < text.length) {
    const rest = text.slice(i);
    const stringMatch = rest.match(/^"(?:\\.|[^"\\])*"/);
    if (stringMatch) {
      const token = stringMatch[0];
      let className = 'syn-string';
      const keyName = token.slice(1, -1);
      const after = text.slice(i + token.length).match(/^\s*:/);
      if (schemaMode && after && schemaKeys.has(keyName)) className = 'syn-keyword';
      html += `<span class="${className}">${escapeHtml(token)}</span>`;
      i += token.length;
      continue;
    }
    const numberMatch = rest.match(/^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/);
    if (numberMatch) {
      html += `<span class="syn-number">${escapeHtml(numberMatch[0])}</span>`;
      i += numberMatch[0].length;
      continue;
    }
    const boolNull = rest.match(/^(true|false|null)\b/);
    if (boolNull) {
      html += `<span class="syn-keyword">${boolNull[1]}</span>`;
      i += boolNull[1].length;
      continue;
    }
    const punct = rest.match(/^[\[\]{}:,]/);
    if (punct) {
      html += `<span class="syn-operator">${punct[0]}</span>`;
      i += 1;
      continue;
    }
    html += escapeHtml(text[i]);
    i += 1;
  }
  return html;
}

function getSyntaxHighlightHtml(mode, text) {
  if (mode === 'regex') return highlightRegexPattern(text);
  if (mode === 'json-schema') return highlightJsonLike(text, true);
  if (mode === 'json') return highlightJsonLike(text, false);

  const rulesByMode = {
    xpath: [
      { regex: /^"(?:\\.|[^"\\])*"|^'(?:\\.|[^'\\])*'/, className: 'syn-string' },
      { regex: /^\/{1,2}|^\.\.|^::|^\*|^@|^\[|^\]|^\(|^\)|^\|/, className: 'syn-operator' },
      { regex: /^(?:text|contains|starts-with|name|normalize-space|count)(?=\()/, className: 'syn-keyword' },
      { regex: /^-?\d+(?:\.\d+)?/, className: 'syn-number' },
      { regex: /^[a-zA-Z_][\w:-]*/, className: 'syn-name' }
    ],
    jmespath: [
      { regex: /^"(?:\\.|[^"\\])*"|^'(?:\\.|[^'\\])*'|^`[^`]*`/, className: 'syn-string' },
      { regex: /^(?:\[\?\]|\[\*\]|\[\]|\{|\}|\[|\]|\(|\)|\|\||\||&&|==|!=|>=|<=|>|<|:|,|\.)/, className: 'syn-operator' },
      { regex: /^(?:length|sort_by|contains|starts_with|to_string|to_number)(?=\()/, className: 'syn-keyword' },
      { regex: /^-?\d+(?:\.\d+)?/, className: 'syn-number' },
      { regex: /^[a-zA-Z_][\w-]*/, className: 'syn-name' }
    ],
    textfsm: [
      { regex: /^\$\{[A-Z0-9_]+\}/, className: 'syn-variable' },
      { regex: /^(?:Value|Start|End|EOF|Record|Clear|Continue)\b/, className: 'syn-keyword' },
      { regex: /^->\s*\w+/, className: 'syn-keyword' },
      { regex: /^(?:\^|\$|\\[wsdS]|[(){}|+*?])/, className: 'syn-operator' },
      { regex: /^"(?:\\.|[^"\\])*"|^'(?:\\.|[^'\\])*'/, className: 'syn-string' },
      { regex: /^[A-Z_][A-Z0-9_]*/, className: 'syn-name' }
    ],
    ttp: [
      { regex: /^<\/?group(?:\s+[^>]*)?>/, className: 'syn-keyword' },
      { regex: /^\{\{[^}]+\}\}/, className: 'syn-variable' },
      { regex: /^\|/, className: 'syn-operator' },
      { regex: /^"(?:\\.|[^"\\])*"|^'(?:\\.|[^'\\])*'/, className: 'syn-string' }
    ],
    jinja2: [
      { regex: /^\{#[\s\S]*?#\}/, className: 'syn-comment' },
      { regex: /^\{\%[\s\S]*?\%\}/, className: 'syn-keyword' },
      { regex: /^\{\{[\s\S]*?\}\}/, className: 'syn-variable' },
      { regex: /^"(?:\\.|[^"\\])*"|^'(?:\\.|[^'\\])*'/, className: 'syn-string' },
      { regex: /^\b(?:for|in|if|else|elif|endif|endfor|set|block|extends|include|macro)\b/, className: 'syn-keyword' },
      { regex: /^\|/, className: 'syn-operator' }
    ],
    python: [
      { regex: /^#.*$/, className: 'syn-comment' },
      { regex: /^"""[\s\S]*?"""|^'''[\s\S]*?'''/, className: 'syn-string' },
      { regex: /^"(?:\\.|[^"\\])*"|^'(?:\\.|[^'\\])*'/, className: 'syn-string' },
      { regex: /^\b(?:def|for|if|elif|else|return|import|from|in|not|and|or|while|try|except|with|as|lambda|True|False|None|class)\b/, className: 'syn-keyword' },
      { regex: /^-?\d+(?:\.\d+)?/, className: 'syn-number' },
      { regex: /^(?:==|!=|>=|<=|\+|-|\*|\/|%|=|:|\(|\)|\[|\]|\{|\}|,|\.)/, className: 'syn-operator' }
    ]
  };
  const rules = rulesByMode[mode];
  return rules ? highlightByRules(text, rules) : escapeHtml(text);
}

function createCodeEditor(field, inputs) {
  const editor = document.createElement('div');
  editor.className = 'live-code-editor';
  editor.dataset.mode = field.mode || 'plain';
  const rows = field.rows || 6;
  const minHeightPx = Math.max(rows * 22, 120);
  editor.style.minHeight = `${minHeightPx}px`;

  const gutter = document.createElement('pre');
  gutter.className = 'live-code-gutter';
  gutter.setAttribute('aria-hidden', 'true');

  const stage = document.createElement('div');
  stage.className = 'live-code-stage';

  const highlightLayer = document.createElement('pre');
  highlightLayer.className = 'live-code-highlight';
  highlightLayer.setAttribute('aria-hidden', 'true');

  const input = document.createElement('textarea');
  input.className = 'live-code-input';
  input.value = field.value || '';
  input.rows = rows;
  input.spellcheck = false;
  input.wrap = 'off';
  highlightLayer.style.minHeight = `${minHeightPx}px`;
  gutter.style.minHeight = `${minHeightPx}px`;

  const syncGutter = () => {
    const lineCount = input.value.split('\n').length;
    let numbers = '';
    for (let i = 1; i <= lineCount; i += 1) {
      numbers += `${i}\n`;
    }
    gutter.textContent = numbers || '1\n';
  };

  const syncHighlight = () => {
    highlightLayer.innerHTML = getSyntaxHighlightHtml(field.mode || 'plain', input.value);
    if (!input.value.endsWith('\n')) {
      highlightLayer.innerHTML += '\n';
    }
    syncGutter();
  };

  input.addEventListener('input', syncHighlight);
  input.addEventListener('scroll', () => {
    highlightLayer.scrollTop = input.scrollTop;
    highlightLayer.scrollLeft = input.scrollLeft;
    gutter.scrollTop = input.scrollTop;
  });
  syncHighlight();

  stage.appendChild(highlightLayer);
  stage.appendChild(input);
  editor.appendChild(gutter);
  editor.appendChild(stage);
  inputs[field.key] = input;
  return editor;
}

function createToolCheatsheet(toolId) {
  const rows = toolCheatsheetRows[toolId];
  if (!rows) return null;

  const wrap = document.createElement('details');
  wrap.className = 'regex-cheatsheet';

  const summary = document.createElement('summary');
  summary.textContent = 'Quick help / cheatsheet';
  wrap.appendChild(summary);

  const content = document.createElement('div');
  content.className = 'regex-cheatsheet-content';
  const body = rows.map((r) => `<tr><td>${escapeHtml(r[0])}</td><td><code>${escapeHtml(r[1])}</code></td><td>${escapeHtml(r[2])}</td><td><code>${escapeHtml(r[3])}</code></td></tr>`).join('');
  content.innerHTML = `
    <input type="search" class="cs-filter" placeholder="Search the cheatsheet" aria-label="Search the cheatsheet">
    <div class="regex-cheatsheet-table-wrap">
      <table class="regex-cheatsheet-table tool-cheatsheet-table">
        <thead>
          <tr>
            <th>Group</th>
            <th>Syntax</th>
            <th>Meaning</th>
            <th>Example</th>
          </tr>
        </thead>
        <tbody>${body}</tbody>
      </table>
    </div>
  `;
  wrap.appendChild(content);
  attachCheatsheetFilter(content);
  return wrap;
}

function initTheme() {
  if (!themeSelect) return;

  const allowedThemes = new Set(['sand', 'solarized', 'light', 'dark']);
  const savedTheme = localStorage.getItem('nat_theme');
  const initialTheme = allowedThemes.has(savedTheme) ? savedTheme : 'sand';
  document.body.dataset.theme = initialTheme;
  themeSelect.value = initialTheme;

  themeSelect.addEventListener('change', () => {
    const selected = themeSelect.value;
    const nextTheme = allowedThemes.has(selected) ? selected : 'sand';
    document.body.dataset.theme = nextTheme;
    localStorage.setItem('nat_theme', nextTheme);
  });
}

function createField(field, inputs) {
  const wrap = document.createElement('div');
  wrap.className = 'field';
  if (field.key) {
    wrap.dataset.key = field.key;
  }

  if (field.type === 'note') {
    const p = document.createElement('p');
    p.className = 'note';
    p.textContent = field.value;
    wrap.appendChild(p);
    return wrap;
  }

  const label = document.createElement('label');
  label.textContent = field.label;
  wrap.appendChild(label);

  let input;
  if (field.type === 'textarea') {
    input = document.createElement('textarea');
    input.value = field.value || '';
  } else if (field.type === 'code-editor') {
    wrap.appendChild(createCodeEditor(field, inputs));
    return wrap;
  } else if (field.type === 'regex-editor') {
    const editor = document.createElement('div');
    editor.className = 'regex-pattern-editor';

    const highlightLayer = document.createElement('pre');
    highlightLayer.className = 'regex-highlight';
    highlightLayer.setAttribute('aria-hidden', 'true');

    input = document.createElement('textarea');
    input.className = 'regex-pattern-input';
    input.value = field.value || '';
    input.spellcheck = false;
    input.rows = 4;
    input.wrap = 'off';

    const syncHighlight = () => {
      highlightLayer.innerHTML = highlightRegexPattern(input.value);
      if (!input.value.endsWith('\n')) {
        highlightLayer.innerHTML += '\n';
      }
    };

    input.addEventListener('input', syncHighlight);
    input.addEventListener('scroll', () => {
      highlightLayer.scrollTop = input.scrollTop;
      highlightLayer.scrollLeft = input.scrollLeft;
    });
    syncHighlight();

    editor.appendChild(highlightLayer);
    editor.appendChild(input);
    wrap.appendChild(editor);
    inputs[field.key] = input;
    return wrap;
  } else if (field.type === 'select') {
    input = document.createElement('select');
    (field.options || []).forEach((opt) => {
      const o = document.createElement('option');
      o.value = opt;
      o.textContent = opt;
      if (opt === field.value) o.selected = true;
      input.appendChild(o);
    });
  } else {
    input = document.createElement('input');
    input.value = field.value || '';
  }

  wrap.appendChild(input);
  inputs[field.key] = input;
  return wrap;
}

function debounce(fn, waitMs) {
  let timer = null;
  return (...args) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), waitMs);
  };
}

function collectPayload(inputs, extras = {}) {
  const payload = {};
  Object.entries(inputs).forEach(([key, el]) => {
    if (key.startsWith('__')) return;
    payload[key] = inputValue(el);
  });
  return { ...payload, ...extras };
}

// Checkboxes send true/false; every other input sends its text value.
function inputValue(el) {
  return el.type === 'checkbox' ? el.checked : el.value;
}

// --- J2 Renderer helpers (pure; tests/test_j2_frontend.py runs them with Node) ---------------

// Python options with the defaults this tool uses (they match the old behaviour).
const J2_PYTHON_DEFAULTS = { trim_blocks: true, lstrip_blocks: true, keep_trailing_newline: false, undefined: 'strict', extensions: [] };
const J2_UNDEFINED_CLASSES = { strict: 'StrictUndefined', default: null, chainable: 'ChainableUndefined' };
const J2_EXTENSION_PATHS = { do: 'jinja2.ext.do', loopcontrols: 'jinja2.ext.loopcontrols' };

// The Python code that renders the same way: only arguments that differ from Environment()'s
// own defaults are listed.
function j2PythonSnippet(options) {
  const opts = { ...J2_PYTHON_DEFAULTS, ...(options || {}) };
  const imports = ['Environment'];
  const args = [];
  if (opts.trim_blocks) args.push('trim_blocks=True');
  if (opts.lstrip_blocks) args.push('lstrip_blocks=True');
  if (opts.keep_trailing_newline) args.push('keep_trailing_newline=True');
  const undefinedClass = J2_UNDEFINED_CLASSES[opts.undefined];
  if (undefinedClass) {
    imports.push(undefinedClass);
    args.push(`undefined=${undefinedClass}`);
  }
  const exts = (opts.extensions || []).filter((e) => J2_EXTENSION_PATHS[e]).map((e) => `"${J2_EXTENSION_PATHS[e]}"`);
  if (exts.length) args.push(`extensions=[${exts.join(', ')}]`);
  const env = args.length ? `env = Environment(\n${args.map((a) => `    ${a},`).join('\n')}\n)` : 'env = Environment()';
  return `from jinja2 import ${imports.join(', ')}\n\n${env}\noutput = env.from_string(template_text).render(**variables)\n`;
}

// Live check of the Variables box. JSON is checked here (no server call); YAML is checked by the
// server, which returns variables_error {line, col, message}.
function j2VariablesCheck(text, format) {
  if (format !== 'json') return { state: 'unchecked' };
  const json = checkJsonPayload(text);
  if (json.state === 'empty') return { state: 'valid' };
  if (json.state === 'invalid') return { state: 'invalid', start: json.start, end: json.end, line: json.line, col: json.col, message: `${json.message}${json.hint ? ` ${json.hint}` : ''}` };
  const v = json.value;
  if (v === null || typeof v !== 'object' || Array.isArray(v)) {
    const kind = Array.isArray(v) ? 'a list' : v === null ? 'null' : typeof v === 'string' ? 'a string' : typeof v === 'number' ? 'a number' : 'true/false';
    if (v === null) return { state: 'valid' };
    return { state: 'invalid', start: 0, end: Math.max(1, text.trimEnd().length), line: 1, col: 1, message: `Variables must be key: value pairs at the top level; got ${kind}.` };
  }
  return { state: 'valid' };
}

// Index of line/column (1-based) in text, for marking a server-reported YAML error.
function j2IndexOf(text, line, col) {
  const lines = text.split('\n');
  let index = 0;
  for (let i = 0; i < line - 1 && i < lines.length; i += 1) index += lines[i].length + 1;
  return Math.min(text.length, index + Math.max(0, col - 1));
}

// --- end J2 Renderer helpers

// J2 Renderer: "Render as" Python (default), Ansible or NetBox. Choosing NetBox swaps in the NetBox
// sample (device + IPAM data); leaving it restores the default sample. Edited content is only
// replaced after confirmation. Python options and the Python-equivalent box show in Python mode.
function j2Mode(inputs) {
  return (inputs.render_mode && inputs.render_mode.value) || 'python';
}

function j2SampleVars(inputs, format) {
  return j2Mode(inputs) === 'netbox' ? j2NetboxSample[format] : j2FallbackVars[format];
}

function j2CurrentOptions(inputs) {
  return {
    trim_blocks: inputs.trim_blocks.checked,
    lstrip_blocks: inputs.lstrip_blocks.checked,
    keep_trailing_newline: inputs.keep_trailing_newline.checked,
    undefined: inputs.undefined.value,
    extensions: ['do', 'loopcontrols'].filter((e) => inputs[`ext_${e}`].checked)
  };
}

const J2_MODE_HINTS = {
  python: 'Renders like jinja2 in a Python script, with the options below. The matching Python code is under the output.',
  ansible: 'Renders like ansible.builtin.template: trim_blocks on, lstrip_blocks off, trailing newline kept, Ansible filters (subset).',
  netbox: 'NetBox sample loaded; rendering like NetBox 4.7.4 (sandboxed, no whitespace trimming, missing variables render empty).'
};

function attachJ2ModeControls(tool, inputs, panel) {
  const row = document.createElement('div');
  row.className = 'live-preview-controls j2-mode-controls';
  const modeLabel = document.createElement('label');
  modeLabel.className = 'j2-mode-label';
  modeLabel.innerHTML = '<span>Render as</span>';
  const select = document.createElement('select');
  select.className = 'j2-mode-select';
  [['python', 'Python (Jinja2)'], ['ansible', 'Ansible'], ['netbox', 'NetBox']].forEach(([value, text]) => {
    const opt = document.createElement('option');
    opt.value = value;
    opt.textContent = text;
    select.appendChild(opt);
  });
  modeLabel.appendChild(select);
  inputs.render_mode = select;
  const hint = document.createElement('span');
  hint.className = 'live-preview-status';
  row.append(modeLabel, hint);

  // Python options (sent in every mode; the server only uses them in Python mode).
  const optionsRow = document.createElement('div');
  optionsRow.className = 'live-preview-controls j2-python-options';
  const addCheck = (key, text, checked, title) => {
    const label = document.createElement('label');
    label.className = 'live-preview-toggle';
    label.title = title;
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = checked;
    const span = document.createElement('span');
    span.innerHTML = text;
    label.append(box, span);
    optionsRow.appendChild(label);
    inputs[key] = box;
  };
  addCheck('trim_blocks', '<code>trim_blocks</code>', true, 'Remove the first newline after a block tag ({% ... %}).');
  addCheck('lstrip_blocks', '<code>lstrip_blocks</code>', true, 'Strip spaces and tabs from the start of a line up to a block tag.');
  addCheck('keep_trailing_newline', '<code>keep_trailing_newline</code>', false, 'Keep the newline at the end of the template (Jinja removes one by default).');
  const undefinedLabel = document.createElement('label');
  undefinedLabel.className = 'j2-mode-label';
  undefinedLabel.title = 'What a missing variable does: strict = error, default = renders empty, chainable = a.b.c of a missing a renders empty.';
  undefinedLabel.innerHTML = '<span><code>undefined</code></span>';
  const undefinedSelect = document.createElement('select');
  [['strict', 'StrictUndefined'], ['default', 'Undefined (empty)'], ['chainable', 'ChainableUndefined']].forEach(([value, text]) => {
    const opt = document.createElement('option');
    opt.value = value;
    opt.textContent = text;
    undefinedSelect.appendChild(opt);
  });
  undefinedLabel.appendChild(undefinedSelect);
  optionsRow.appendChild(undefinedLabel);
  inputs.undefined = undefinedSelect;
  addCheck('ext_do', 'ext <code>do</code>', false, 'jinja2.ext.do: {% do list.append(x) %}');
  addCheck('ext_loopcontrols', 'ext <code>loopcontrols</code>', false, 'jinja2.ext.loopcontrols: {% break %} and {% continue %}');

  // Python equivalent / mode notes (same design as the HTTP tester's curl box).
  const codeBox = document.createElement('div');
  codeBox.className = 'http-curl j2-python-code';
  codeBox.innerHTML = `
    <div class="http-curl-head">
      <h3>Python equivalent</h3>
      <span class="http-curl-sub">updates with the options</span>
      <button type="button" class="http-mini-btn http-curl-copy" title="Copy the Python code">Copy</button>
    </div>
    <pre class="http-curl-cmd"></pre>
    <p class="http-curl-foot"></p>`;
  const codeTitle = codeBox.querySelector('h3');
  const codeSub = codeBox.querySelector('.http-curl-sub');
  const codePre = codeBox.querySelector('pre');
  const codeFoot = codeBox.querySelector('.http-curl-foot');
  const copyBtn = codeBox.querySelector('.http-curl-copy');
  copyBtn.addEventListener('click', () => copyWithFeedback(copyBtn, codePre.textContent));

  const refresh = () => {
    const mode = j2Mode(inputs);
    hint.textContent = J2_MODE_HINTS[mode];
    optionsRow.hidden = mode !== 'python';
    codeBox.hidden = mode === 'netbox';
    if (mode === 'python') {
      codeTitle.textContent = 'Python equivalent';
      codeSub.textContent = 'updates with the options';
      copyBtn.hidden = false;
      codePre.hidden = false;
      codePre.textContent = j2PythonSnippet(j2CurrentOptions(inputs));
      codeFoot.textContent = 'range() over 100,000 items is refused here (sandbox); a plain Environment in your script allows it.';
    } else if (mode === 'ansible') {
      codeTitle.textContent = 'Ansible';
      codeSub.textContent = 'ansible.builtin.template';
      copyBtn.hidden = true;
      codePre.hidden = true;
      codeFoot.innerHTML = '<code>ansible.builtin.template</code> renders with <code>trim_blocks: true</code>, <code>lstrip_blocks: false</code>, and <code>foo.bar | default(x)</code> works when <code>foo</code> is missing. Filters available here: Jinja2\'s, plus a subset of Ansible\'s (to_nice_yaml, to_nice_json, regex_*, combine, dict2items, ipaddr, ...).';
    }
  };

  const defaultTemplate = (tool.fields.find((f) => f.key === 'template') || {}).value || '';
  const knownTemplates = [defaultTemplate, j2NetboxSample.template];
  const knownVars = [j2FallbackVars.json, j2FallbackVars.yaml, j2NetboxSample.json, j2NetboxSample.yaml,
    (tool.fields.find((f) => f.key === 'variables') || {}).value || ''];
  const isPristine = () => {
    const tpl = inputs.template.value;
    const vars = inputs.variables.value;
    return (!tpl.trim() || knownTemplates.includes(tpl)) && (!vars.trim() || knownVars.includes(vars));
  };

  let previousMode = select.value;
  select.addEventListener('change', () => {
    const mode = select.value;
    const wasNetbox = previousMode === 'netbox';
    previousMode = mode;
    refresh();
    if ((mode === 'netbox') === wasNetbox) return; // only NetBox has its own sample
    if (!isPristine() && !window.confirm('Replace the template and variables with the ' + (mode === 'netbox' ? 'NetBox' : 'default') + ' sample? Your edits will be lost.')) {
      return;
    }
    inputs.template.value = mode === 'netbox' ? j2NetboxSample.template : defaultTemplate;
    inputs.variables.value = j2SampleVars(inputs, inputs.variables_format.value);
    inputs.template.dispatchEvent(new Event('input'));
    inputs.variables.dispatchEvent(new Event('input'));
  });
  optionsRow.addEventListener('change', refresh);

  refresh();
  const grid = panel.querySelector('.grid');
  grid.before(row);
  grid.before(optionsRow);
  panel.appendChild(codeBox);
}

const autoPreviewConfigs = {
  xpath: { delayMs: 250, required: ['xml', 'xpath'] },
  jmespath: { delayMs: 250, required: ['data', 'expression'] },
  'json-schema': { delayMs: 650, required: ['schema', 'data'] },
  jinja2: { delayMs: 700, required: ['template'] },
  textfsm: { delayMs: 900, required: ['template', 'text'] },
  ttp: { delayMs: 900, required: ['template', 'data'] },
  regex: { delayMs: 220, required: ['pattern'] }
};

// Show an error as readable text (line breaks kept) instead of a JSON blob.
function showOutput(outputEl, text, isError = false) {
  delete outputEl.dataset.copy;
  outputEl.textContent = text;
  outputEl.classList.toggle('is-error', isError);
}

function errorText(data) {
  return data && data.error ? `Error: ${data.error}` : pretty(data);
}

function formatAutoPreviewOutput(toolId, data) {
  if (!data || data.ok !== true) {
    return errorText(data);
  }
  if (toolId === 'xpath') {
    return pretty({ count: data.count, results: data.results });
  }
  if (toolId === 'jmespath') {
    return pretty(data.result);
  }
  if (toolId === 'json-schema') {
    return pretty({
      valid: data.valid,
      message: data.message,
      path: data.path || []
    });
  }
  if (toolId === 'jinja2') {
    return `${data.result || ''}`;
  }
  if (toolId === 'textfsm') {
    // The server sends headers + rows only; records are built here (smaller responses).
    const headers = data.headers || [];
    const records = (data.rows || []).map((row) => Object.fromEntries(headers.map((h, i) => [h, row[i]])));
    return pretty({ headers, record_count: records.length, records });
  }
  if (toolId === 'ttp') {
    return pretty(data.result);
  }
  if (toolId === 'regex') {
    const matches = (data.matches || []).map((m) => {
      const item = { match: m.match, start: m.start, end: m.end, groups: m.groups };
      if (m.named) item.named = m.named;
      return item;
    });
    const summary = pretty({ count: data.count, truncated: data.truncated || undefined, matches });
    const note = data.replacement_hint ? `Note: ${data.replacement_hint}\n\n` : '';
    if (typeof data.replaced === 'string') {
      return `${note}Replaced text (${data.replace_count} substitution${data.replace_count === 1 ? '' : 's'}):\n${data.replaced}\n\nMatches:\n${summary}`;
    }
    return summary;
  }
  return pretty(data);
}

function attachAutoPreview(tool, inputs, outputEl, panel) {
  const config = autoPreviewConfigs[tool.id];
  if (!config) return;

  const controls = document.createElement('div');
  controls.className = 'live-preview-controls';

  const label = document.createElement('label');
  label.className = 'live-preview-toggle';
  const toggle = document.createElement('input');
  toggle.type = 'checkbox';
  toggle.checked = true;
  const labelText = document.createElement('span');
  labelText.textContent = 'Auto preview';
  label.appendChild(toggle);
  label.appendChild(labelText);

  const status = document.createElement('span');
  status.className = 'live-preview-status';
  status.textContent = 'Auto preview is on.';

  controls.appendChild(label);
  controls.appendChild(status);
  panel.querySelector('.actions').appendChild(controls);

  let activeRequestId = 0;
  const runPreview = async () => {
    if (!toggle.checked) {
      status.textContent = 'Auto preview paused.';
      status.classList.remove('error');
      return;
    }

    const missing = (config.required || []).find((key) => !inputs[key] || !inputs[key].value.trim());
    if (missing) {
      status.textContent = `Waiting for ${missing}...`;
      status.classList.remove('error');
      return;
    }

    const reqId = ++activeRequestId;
    status.textContent = 'Previewing...';
    status.classList.remove('error');
    try {
      const res = await fetch(tool.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(collectPayload(inputs))
      });
      const data = await res.json();
      if (reqId !== activeRequestId) return;

      showOutput(outputEl, formatAutoPreviewOutput(tool.id, data), !data.ok);
      if (toolResultHooks[tool.id]) toolResultHooks[tool.id](data);
      if (data.ok) {
        status.textContent = 'Preview updated.';
        status.title = '';
        status.classList.remove('error');
      } else {
        status.textContent = (data.error || 'Preview error.').split('\n')[0];
        status.title = data.error || '';
        status.classList.add('error');
      }
    } catch (err) {
      if (reqId !== activeRequestId) return;
      status.textContent = `Preview failed: ${err}`;
      status.classList.add('error');
      showOutput(outputEl, `Preview failed: ${err}`, true); // never leave the last good render showing
    }
  };

  const schedulePreview = debounce(runPreview, config.delayMs || 500);
  const syncPanelFlag = () => {
    panel.dataset.autoPreview = toggle.checked ? 'on' : 'off';
  };
  syncPanelFlag();
  toggle.addEventListener('change', syncPanelFlag);
  Object.entries(inputs).forEach(([key, el]) => {
    if (key.startsWith('__')) return;
    const evt = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(evt, schedulePreview);
  });
  toggle.addEventListener('change', () => {
    if (toggle.checked) {
      runPreview();
    } else {
      status.textContent = 'Auto preview paused.';
      status.classList.remove('error');
    }
  });

  runPreview();
}

function attachPythonLintPreview(tool, inputs, panel) {
  if (tool.id !== 'python-playground' || !inputs.code_pad) return;

  const controls = document.createElement('div');
  controls.className = 'live-preview-controls';

  const label = document.createElement('label');
  label.className = 'live-preview-toggle';
  const toggle = document.createElement('input');
  toggle.type = 'checkbox';
  toggle.checked = true;
  const labelText = document.createElement('span');
  labelText.textContent = 'Live lint';
  label.appendChild(toggle);
  label.appendChild(labelText);

  const status = document.createElement('span');
  status.className = 'live-preview-status';
  status.textContent = 'Live lint is on.';

  controls.appendChild(label);
  controls.appendChild(status);
  panel.querySelector('.actions').appendChild(controls);

  let activeLintId = 0;
  const runLint = async () => {
    if (!toggle.checked) {
      status.textContent = 'Live lint paused.';
      status.classList.remove('error');
      return;
    }

    const reqId = ++activeLintId;
    try {
      const res = await fetch(tool.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'lint',
          function_code: inputs.code_pad.value,
          var1: inputs.var1?.value || '',
          var2: inputs.var2?.value || '',
          var3: inputs.var3?.value || ''
        })
      });
      const data = await res.json();
      if (reqId !== activeLintId) return;

      if (!data.ok) {
        status.textContent = data.error || 'Lint failed.';
        status.classList.add('error');
        return;
      }

      const lint = data.result || {};
      const syntax = lint.syntax || {};
      const var1 = lint.var1 || {};
      const var2 = lint.var2 || {};
      const var3 = lint.var3 || {};
      const message = syntax.valid
        ? `Python syntax OK | var1:${var1.type || '?'} var2:${var2.type || '?'} var3:${var3.type || '?'}`
        : `Syntax error line ${syntax.line || '?'}: ${syntax.message || 'invalid syntax'}`;
      status.textContent = message;
      status.classList.toggle('error', !syntax.valid);
    } catch (err) {
      if (reqId !== activeLintId) return;
      status.textContent = `Lint failed: ${err}`;
      status.classList.add('error');
    }
  };

  const scheduleLint = debounce(runLint, 350);
  [inputs.code_pad, inputs.var1, inputs.var2, inputs.var3].forEach((el) => {
    if (!el) return;
    el.addEventListener('input', scheduleLint);
  });
  toggle.addEventListener('change', () => {
    if (toggle.checked) runLint();
    else {
      status.textContent = 'Live lint paused.';
      status.classList.remove('error');
    }
  });

  runLint();
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getTextareaMetrics(textarea) {
  const style = getComputedStyle(textarea);
  const font = style.font || `${style.fontSize} ${style.fontFamily}`;
  const lineHeight = Number.parseFloat(style.lineHeight) || (Number.parseFloat(style.fontSize) || 16) * 1.45;
  const paddingLeft = Number.parseFloat(style.paddingLeft) || 0;
  const paddingTop = Number.parseFloat(style.paddingTop) || 0;
  const probe = document.createElement('span');
  probe.textContent = 'M';
  probe.style.position = 'absolute';
  probe.style.visibility = 'hidden';
  probe.style.whiteSpace = 'pre';
  probe.style.font = font;
  document.body.appendChild(probe);
  const charWidth = probe.getBoundingClientRect().width || 8;
  probe.remove();
  return { lineHeight, charWidth, paddingLeft, paddingTop };
}

function indexFromMouseInTextarea(event, textarea) {
  const rect = textarea.getBoundingClientRect();
  const metrics = getTextareaMetrics(textarea);
  const x = event.clientX - rect.left + textarea.scrollLeft - metrics.paddingLeft;
  const y = event.clientY - rect.top + textarea.scrollTop - metrics.paddingTop;

  const col = Math.max(0, Math.floor(x / metrics.charWidth));
  const row = Math.max(0, Math.floor(y / metrics.lineHeight));
  const lines = textarea.value.split('\n');
  const safeRow = clamp(row, 0, Math.max(lines.length - 1, 0));

  let idx = 0;
  for (let i = 0; i < safeRow; i += 1) {
    idx += lines[i].length + 1;
  }
  idx += clamp(col, 0, lines[safeRow].length);
  return idx;
}

function escapeTip(value) {
  return escapeHtml(String(value ?? ''));
}

function buildRegexHoverHtml(matchInfo, hoveredGroupId = null) {
  if (!matchInfo) return '';

  const groupRows = (matchInfo.groups || []).map((g) => {
    const hasPos = Number.isInteger(g.start) && Number.isInteger(g.end);
    const pos = hasPos ? `[${g.start}, ${g.end})` : '[?, ?)';
    const mark = hoveredGroupId === g.group ? ' <strong>(hovered)</strong>' : '';
    const val = g.value === undefined || g.value === null ? '(no capture)' : g.value;
    const label = g.name ? `Group ${g.group} (${g.name})` : `Group ${g.group}`;
    return `<li><code>${escapeTip(label)}</code>${mark} ${escapeTip(pos)} = <code>${escapeTip(val)}</code></li>`;
  }).join('');

  return `
    <div class="regex-tip-title">Match ${matchInfo.id + 1}</div>
    <div><code>Range</code> ${escapeTip(`[${matchInfo.start}, ${matchInfo.end})`)}</div>
    <div><code>Text</code> <code>${escapeTip(matchInfo.value)}</code></div>
    <div class="regex-tip-groups-label">Groups</div>
    <ul class="regex-tip-groups">${groupRows || '<li><code>(none)</code></li>'}</ul>
  `;
}

async function runTool(tool, inputs, outputEl) {
  if (toolRunners[tool.id]) {
    await toolRunners[tool.id]();
    return;
  }
  if (tool.id === 'python-playground') {
    await execPythonPlayground(tool, inputs, outputEl, inputs.__py_command?.value || '', { clearPrompt: true });
    return;
  }

  const payload = {};
  Object.entries(inputs).forEach(([key, el]) => {
    payload[key] = inputValue(el);
  });

  showOutput(outputEl, 'Running...');

  try {
    const res = await fetch(tool.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (autoPreviewConfigs[tool.id]) {
      // Plain output first, then the tool's hook may replace it with a richer view.
      showOutput(outputEl, formatAutoPreviewOutput(tool.id, data), !(data && data.ok));
      if (toolResultHooks[tool.id]) toolResultHooks[tool.id](data);
      return;
    }
    if (toolResultHooks[tool.id]) toolResultHooks[tool.id](data);
    if (data && data.ok === true) {
      if (Object.prototype.hasOwnProperty.call(data, 'result')) {
        showOutput(outputEl, pretty(data.result));
      } else {
        showOutput(outputEl, pretty(data));
      }
      return;
    }
    showOutput(outputEl, errorText(data), true);
  } catch (err) {
    showOutput(outputEl, `Request failed: ${err}`, true);
  }
}

// Copy button shown on hover in the top-right corner of an output box.
function attachCopyButton(outputEl) {
  const wrap = document.createElement('div');
  wrap.className = 'output-wrap';
  outputEl.before(wrap);
  wrap.appendChild(outputEl);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'copy-output';
  btn.textContent = 'Copy';
  btn.title = 'Copy output to clipboard';
  btn.addEventListener('click', () => copyWithFeedback(btn, outputEl.dataset.copy || outputEl.textContent || ''));
  wrap.appendChild(btn);
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (err) {
    // Fallback for browsers that block the async clipboard API (e.g. plain http on a LAN address).
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
}

async function copyWithFeedback(btn, text) {
  await copyToClipboard(text);
  btn.textContent = 'Copied';
  btn.classList.add('copied');
  setTimeout(() => {
    btn.textContent = 'Copy';
    btn.classList.remove('copied');
  }, 1200);
}

// --- HTTP Payload Tester ----------------------------------------------------------------------
// The payload is checked as you type (JSON.parse decides; locateJsonError() explains where and why),
// and the curl command plus notes about it are rebuilt on every change. Send goes through the
// server (/api/http-request), because browsers block most cross-site webhook calls (CORS).

const HTTP_HEADER_NAME = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;

function httpLineCol(text, index) {
  const before = text.slice(0, index);
  return { line: before.split('\n').length, col: index - before.lastIndexOf('\n') };
}

function formatByteCount(n) {
  if (n < 1024) return `${n} byte${n === 1 ? '' : 's'}`;
  return n < 1024 * 1024 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1024 / 1024).toFixed(2)} MB`;
}

// Where a JSON text breaks, with a plain-language message: {start, end, message, hint} or null.
function locateJsonError(text) {
  const n = text.length;
  const open = []; // positions of { and [ still waiting for their closing bracket
  const WORD = /[A-Za-z_$][\w$-]*/y;
  const NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
  let i = 0;
  const fail = (message, start = i, end = start + 1, hint = '') => {
    throw { jsonError: true, start, end: Math.max(end, start + 1), message, hint };
  };
  const ws = () => {
    while (i < n && ' \t\r\n'.includes(text[i])) i += 1;
  };
  const wordAt = (at) => {
    WORD.lastIndex = at;
    const m = WORD.exec(text);
    return m ? m[0] : '';
  };
  const unexpected = (expected) => {
    const c = text[i];
    if (c === undefined) {
      if (open.length) {
        const at = open[open.length - 1];
        const { line, col } = httpLineCol(text, at);
        fail(`The text ends before the ${text[at]} on line ${line}, column ${col} is closed.`, at, at + 1,
          `Add the closing ${text[at] === '{' ? '}' : ']'}.`);
      }
      const last = text.trimEnd().length - 1;
      fail(`The text ends where ${expected} should be.`, Math.max(0, last), Math.max(1, last + 1));
    }
    if (c === "'") fail(`Single quotes are not valid in JSON: expected ${expected}.`, i, i + 1, 'Use double quotes, like "name".');
    if ('\u201c\u201d\u2018\u2019'.includes(c)) {
      fail('Curly quotes are not valid in JSON (often pasted from chat, mail or Word).', i, i + 1, 'Replace them with straight double quotes ".');
    }
    if (c === '\ufeff') fail('Invisible byte order mark (BOM) here, often added by Windows Notepad.', i, i + 1, 'Delete it, or save the file as UTF-8 without BOM.');
    if (c === '\u00a0') fail('Non-breaking space (often pasted from a web page or chat).', i, i + 1, 'Replace it with a normal space.');
    if (c === '/' && (text[i + 1] === '/' || text[i + 1] === '*')) {
      fail('Comments are not allowed in JSON.', i, i + 2, 'Remove the comment, or move the text into a "comment" property.');
    }
    fail(`Unexpected '${c}': expected ${expected}.`);
  };
  const string = () => {
    const start = i;
    i += 1;
    for (;;) {
      if (i >= n) fail('This string is never closed: missing ".', start, start + 1, 'Add the closing double quote.');
      const c = text[i];
      if (c === '"') {
        i += 1;
        return;
      }
      if (c === '\\') {
        const e = text[i + 1];
        if (e === 'u') {
          if (!/^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6))) fail('\\u needs 4 hex digits, like \\u00e9.', i, i + 2);
          i += 6;
          continue;
        }
        if (e === undefined || !'"\\/bfnrt'.includes(e)) {
          fail(`\\${e || ''} is not a valid escape in a JSON string.`, i, i + 2,
            'Valid escapes: \\" \\\\ \\/ \\b \\f \\n \\r \\t \\uXXXX. A backslash itself (Windows paths, regexes) is written \\\\.');
        }
        i += 2;
        continue;
      }
      if (c === '\n' || c === '\r') {
        fail('Line break inside a string: the closing " is probably missing.', start, i,
          'Close the string with " on the same line, or write the line break as \\n.');
      }
      if (c < ' ') fail('Tab or control character inside a string.', i, i + 1, 'Write a tab as \\t.');
      i += 1;
    }
  };
  const number = () => {
    NUMBER.lastIndex = i;
    const m = NUMBER.exec(text);
    if (!m) fail("'-' must be followed by a digit.");
    const end = i + m[0].length;
    const next = text[end] || '';
    if (/[0-9]/.test(next) && /^-?0$/.test(m[0])) {
      fail('Numbers cannot start with 0 (like 010).', i, end + 1, 'Write 10, or "010" as a string if the zero matters.');
    }
    if (next === '.') fail('A number needs digits after the decimal point.', i, end + 1);
    if (next === 'e' || next === 'E') fail('An exponent needs digits, like 1e3.', i, end + 1);
    i = end;
  };
  const literal = () => {
    for (const w of ['true', 'false', 'null']) {
      if (text.startsWith(w, i) && !/[\w$-]/.test(text[i + w.length] || '')) {
        i += w.length;
        return;
      }
    }
    const w = wordAt(i);
    if (w) {
      const fix = {
        True: 'true', False: 'false', None: 'null', TRUE: 'true', FALSE: 'false',
        NULL: 'null', Null: 'null', undefined: 'null', NaN: 'null or a string', Infinity: 'a number or a string'
      }[w];
      if (fix) fail(`${w} is not valid JSON: use ${fix}.`, i, i + w.length);
      fail(`${w} is not a JSON value: text needs double quotes.`, i, i + w.length, `Write "${w}".`);
    }
    unexpected('a value');
  };
  const container = (openCh, closeCh) => {
    const isObject = openCh === '{';
    open.push(i);
    i += 1;
    ws();
    if (text[i] === closeCh) {
      i += 1;
      open.pop();
      return;
    }
    for (;;) {
      ws();
      if (isObject) {
        if (text[i] !== '"') {
          const w = /[A-Za-z_$]/.test(text[i] || '') ? wordAt(i) : '';
          if (w) fail('Property names need double quotes.', i, i + w.length, `Write "${w}".`);
          unexpected('a property name in double quotes');
        }
        string();
        ws();
        if (text[i] !== ':') unexpected("':' after the property name");
        i += 1;
      }
      // eslint-disable-next-line no-use-before-define
      value();
      ws();
      if (text[i] === ',') {
        const comma = i;
        i += 1;
        ws();
        if (text[i] === closeCh) {
          fail(`Trailing comma: JSON does not allow a comma before ${closeCh}.`, comma, comma + 1, 'Remove this comma.');
        }
        continue;
      }
      if (text[i] === closeCh) {
        i += 1;
        open.pop();
        return;
      }
      if (text[i] === (isObject ? ']' : '}')) {
        const { line } = httpLineCol(text, open[open.length - 1]);
        fail(`'${text[i]}' does not match the ${openCh} opened on line ${line}: expected ${closeCh}.`);
      }
      if (/["{[0-9-]/.test(text[i] || '')) {
        fail(`Missing comma before this ${isObject ? 'property' : 'item'}.`, i, i + 1, 'Add a comma after the previous one.');
      }
      unexpected(`',' or '${closeCh}'`);
    }
  };
  const value = () => {
    ws();
    const c = text[i];
    if (c === '{') return container('{', '}');
    if (c === '[') return container('[', ']');
    if (c === '"') return string();
    if (c === '-' || (c >= '0' && c <= '9')) return number();
    if (c === '.') fail('A number needs a digit before the decimal point, like 0.5.');
    if (c === '+') fail('Numbers cannot start with +.', i, i + 1, 'Remove the +.');
    return literal();
  };
  try {
    value();
    ws();
    if (i < n) fail('Extra text after the JSON value.', i, i + 1, 'A payload is one value: put several objects inside [ ], separated by commas.');
    return null;
  } catch (err) {
    if (err && err.jsonError) return err;
    throw err;
  }
}

function checkJsonPayload(text) {
  if (!text.trim()) return { state: 'empty' };
  try {
    const value = JSON.parse(text);
    return { state: 'valid', value, bytes: new TextEncoder().encode(text).length };
  } catch (parseErr) {
    const found = locateJsonError(text) || { start: 0, end: 1, message: String(parseErr.message || parseErr), hint: '' };
    return { state: 'invalid', ...found, ...httpLineCol(text, found.start) };
  }
}

function describeJsonValue(value) {
  if (Array.isArray(value)) return `array of ${value.length} item${value.length === 1 ? '' : 's'}`;
  if (value === null) return 'null';
  if (typeof value === 'object') {
    const keys = Object.keys(value).length;
    return `object with ${keys} key${keys === 1 ? '' : 's'}`;
  }
  return `a ${typeof value}`;
}

// Re-indent (indent = '  ') or minify (indent = '') valid JSON without parsing values, so large
// numbers and duplicate keys stay exactly as typed.
function reformatJson(text, indent) {
  let out = '';
  let depth = 0;
  const nl = () => (indent ? `\n${indent.repeat(depth)}` : '');
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (c === '"') {
      let j = i + 1;
      while (j < text.length && text[j] !== '"') j += text[j] === '\\' ? 2 : 1;
      out += text.slice(i, j + 1);
      i = j;
    } else if (c === '{' || c === '[') {
      let j = i + 1;
      while (j < text.length && ' \t\r\n'.includes(text[j])) j += 1;
      if (text[j] === (c === '{' ? '}' : ']')) {
        out += c + text[j];
        i = j;
      } else {
        depth += 1;
        out += c + nl();
      }
    } else if (c === '}' || c === ']') {
      depth -= 1;
      out += nl() + c;
    } else if (c === ',') {
      out += `,${nl()}`;
    } else if (c === ':') {
      out += indent ? ': ' : ':';
    } else if (!' \t\r\n'.includes(c)) {
      out += c;
    }
  }
  return out;
}

function parseHttpHeaders(text) {
  const headers = [];
  const problems = [];
  text.split('\n').forEach((raw, idx) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    const colon = line.indexOf(':');
    const name = colon >= 0 ? line.slice(0, colon).trim() : '';
    const value = colon >= 0 ? line.slice(colon + 1).trim() : '';
    if (!name) {
      problems.push(`Header line ${idx + 1} is not "Name: value".`);
    } else if (!HTTP_HEADER_NAME.test(name)) {
      problems.push(`Header line ${idx + 1}: "${name}" is not a valid header name (letters, digits and - only, no spaces).`);
    } else if (/[^\x00-\xff]/.test(value)) {
      problems.push(`Header line ${idx + 1}: ${name} has characters a header value cannot carry. Put non-ASCII text in the payload.`);
    } else {
      headers.push({ name, value });
    }
  });
  return { headers, problems };
}

function checkHttpUrl(text) {
  const url = text.trim();
  if (!url) return { error: 'Enter the URL to send to.' };
  if (!/^https?:\/\//i.test(url)) return { error: 'The URL must start with http:// or https://.' };
  if (/\s/.test(url)) return { error: 'The URL contains a space: write it as %20.' };
  try {
    return { url, parsed: new URL(url) };
  } catch (err) {
    return { error: 'This URL is not valid (check the host name and port).' };
  }
}

function shellQuote(value) {
  return `'${value.replace(/'/g, "'\\''")}'`;
}

// Everything the curl box and the Send button need, from the current form values.
function buildHttpRequestPlan(form) {
  const method = form.method;
  const urlCheck = checkHttpUrl(form.url);
  const { headers, problems } = parseHttpHeaders(form.headers);
  const json = checkJsonPayload(form.payload);
  const sendsBody = json.state !== 'empty' && method !== 'HEAD';
  const contentType = headers.find((h) => h.name.toLowerCase() === 'content-type');
  const notes = [];
  const blockers = [];

  if (urlCheck.error) {
    notes.push({ level: 'error', text: urlCheck.error });
    blockers.push(urlCheck.error);
  }
  problems.forEach((p) => {
    notes.push({ level: 'error', text: p });
    blockers.push(p);
  });

  // The command: method, TLS and URL on the first line, then one header or option per line.
  const first = ['curl'];
  if (method === 'HEAD') first.push('--head');
  else if (!(method === 'GET' && !sendsBody) && !(method === 'POST' && sendsBody)) first.push(`-X ${method}`);
  if (form.insecure) first.push('-k');
  first.push(shellQuote(form.url.trim() || 'URL'));
  const lines = [first];
  headers.forEach((h) => lines.push(['-H', shellQuote(`${h.name}: ${h.value}`)]));
  if (sendsBody && !contentType) lines.push(['-H', shellQuote('Content-Type: application/json')]);
  if (sendsBody) lines.push(['--data-raw', shellQuote(form.payload)]);
  const command = lines.map((parts) => parts.join(' ')).join(' \\\n  ');

  // What the command does with the payload, and anything worth knowing about it.
  if (json.state === 'empty') {
    const why = method === 'POST' ? ' -X POST is written out because nothing else tells curl to use POST.' : '';
    notes.push({ level: 'info', text: `No payload: no --data-raw, so the request has no body.${why}` });
  } else if (method === 'HEAD') {
    notes.push({ level: 'warn', text: 'HEAD requests have no body: the payload is left out (curl --head cannot send one).' });
  } else if (json.state === 'invalid') {
    const text = `Payload is not valid JSON (line ${json.line}, column ${json.col}): ${json.message} Send is disabled. This curl command would send the text as it is, and most receivers would answer 400 Bad Request.`;
    notes.push({ level: 'error', text });
    blockers.push(`fix the payload JSON (line ${json.line}, column ${json.col})`);
  } else {
    notes.push({ level: 'ok', text: `Valid JSON (${describeJsonValue(json.value)}, ${formatByteCount(json.bytes)}): curl sends it with --data-raw exactly as typed, the same bytes Send uses.` });
    if (json.value === null || typeof json.value !== 'object') {
      notes.push({ level: 'info', text: `The payload is ${describeJsonValue(json.value)}; most webhooks expect a JSON object { ... }.` });
    }
    if (method === 'GET') {
      notes.push({ level: 'warn', text: 'GET with a body: -X GET keeps curl on GET (--data-raw alone switches it to POST). Many servers and proxies ignore or reject a GET body; webhooks usually expect POST.' });
    } else if (method === 'DELETE' || method === 'OPTIONS') {
      notes.push({ level: 'info', text: `Some servers ignore a body on ${method} requests.` });
    }
    if (!contentType) {
      notes.push({ level: 'info', text: "-H 'Content-Type: application/json' is added: --data-raw alone would label the body application/x-www-form-urlencoded." });
    } else if (!/json/i.test(contentType.value)) {
      notes.push({ level: 'warn', text: `Your Content-Type (${contentType.value || 'empty'}) replaces application/json: a receiver that checks it may not read the body as JSON.` });
    }
  }
  if (sendsBody && form.payload.includes("'")) {
    notes.push({ level: 'info', text: "Each ' in the payload is written as '\\'' : bash closes the quoted string, adds an escaped quote, and reopens it." });
  }
  if (form.insecure) {
    notes.push({ level: 'warn', text: '-k skips the TLS certificate check: fine for a lab device with a self-signed certificate, not for production.' });
  }
  if (urlCheck.parsed) {
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(urlCheck.parsed.hostname);
    const secret = headers.find((h) => /^(authorization|x-api-key|api-key|x-auth-token|private-token)$/i.test(h.name));
    if (urlCheck.parsed.protocol === 'http:' && secret && !local) {
      notes.push({ level: 'warn', text: `Plain http://: the ${secret.name} header crosses the network unencrypted. Use https:// if the receiver supports it.` });
    }
    if (urlCheck.parsed.protocol === 'http:' && form.insecure) {
      notes.push({ level: 'info', text: '-k only matters for https:// URLs.' });
    }
    if (urlCheck.parsed.pathname.endsWith('/api/http-echo')) {
      notes.push({ level: 'info', text: "This URL is the toolkit's echo receiver: the response shows exactly what arrived (method, headers, body). Add ?status=500 to get an error response." });
    }
  }

  return { method, json, sendsBody, command, lines, notes, blockers, url: form.url.trim() };
}

function curlCommandHtml(lines) {
  const part = (p) => {
    if (p.startsWith("'")) return `<span class="curl-str">${escapeHtml(p)}</span>`;
    if (p.startsWith('-')) {
      const [flag, ...rest] = p.split(' ');
      return `<span class="curl-flag">${escapeHtml(flag)}</span>${rest.length ? ` <span class="curl-word">${escapeHtml(rest.join(' '))}</span>` : ''}`;
    }
    return `<span class="curl-cmd">${escapeHtml(p)}</span>`;
  };
  return lines.map((parts) => parts.map(part).join(' ')).join(' \\\n  ');
}

function renderHttpResponse(box, outputEl, data, method) {
  box.innerHTML = '';
  if (!data || data.ok !== true) {
    box.hidden = true;
    showOutput(outputEl, errorText(data), true);
    return;
  }
  box.hidden = false;
  const status = Number(data.status) || 0;
  const meta = [`${data.elapsed_ms} ms`, formatByteCount(data.body_bytes || 0)];
  if (data.content_type) meta.push(data.content_type);
  const summary = document.createElement('div');
  summary.className = 'http-response-summary';
  summary.innerHTML = `
    <span class="http-status s${Math.floor(status / 100)}">${status} ${escapeHtml(data.reason || '')}</span>
    <span class="http-response-meta">${meta.map(escapeHtml).join(' · ')}</span>`;
  box.appendChild(summary);

  const extra = [];
  if (data.location) {
    extra.push(`Redirects to <code>${escapeHtml(data.location)}</code>. Not followed, like curl without -L: send to that URL if it is where the webhook lives now.`);
  }
  if (data.truncated) extra.push('The body is longer than 1 MB: only the first 1 MB is shown.');
  if (status >= 400 && data.is_json === false && /<html/i.test(data.body || '')) {
    extra.push('The error page is HTML: often a proxy, load balancer or wrong path, not the webhook itself.');
  }
  extra.forEach((html) => {
    const p = document.createElement('p');
    p.className = 'http-response-note';
    p.innerHTML = html;
    box.appendChild(p);
  });

  const details = (title, rows) => {
    const d = document.createElement('details');
    d.className = 'http-response-details';
    d.innerHTML = `<summary>${escapeHtml(title)}</summary><table>${rows.map(([k, v]) => `<tr><th>${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`).join('')}</table>`;
    return d;
  };
  const respHeaders = data.headers || [];
  box.appendChild(details(`Response headers (${respHeaders.length})`, respHeaders));
  const sent = data.request || {};
  const sentRows = [['Request', `${sent.method} ${sent.url}`], ...(sent.headers || []), ['Body', sent.body_bytes ? formatByteCount(sent.body_bytes) : 'none']];
  box.appendChild(details('Request sent', sentRows));

  let body;
  if (method === 'HEAD') body = '(HEAD: the response has no body)';
  else if (!data.body) body = '(empty body)';
  else body = data.is_json ? reformatJson(data.body, '  ') : data.body;
  showOutput(outputEl, body, status >= 400);
}

function attachHttpTester(tool, inputs, panel, outputEl, runBtn) {
  runBtn.textContent = 'Send';
  inputs.url.value = `${window.location.origin}/api/http-echo`;
  inputs.url.placeholder = 'https://hooks.example.com/...';
  inputs.url.spellcheck = false;
  inputs.headers.spellcheck = false;
  inputs.headers.rows = 4;

  // Payload: live JSON check under the box, with the broken spot marked in the text.
  const payloadField = panel.querySelector('.field[data-key="payload"]');
  const overlay = attachOverlay(inputs.payload);
  const jsonBar = document.createElement('div');
  jsonBar.className = 'http-json-bar';
  const jsonStatus = document.createElement('p');
  jsonStatus.className = 'http-json-status';
  jsonStatus.setAttribute('aria-live', 'polite');
  const formatBtn = document.createElement('button');
  formatBtn.type = 'button';
  formatBtn.className = 'http-mini-btn';
  formatBtn.textContent = 'Format';
  formatBtn.title = 'Indent the JSON (2 spaces)';
  const minifyBtn = document.createElement('button');
  minifyBtn.type = 'button';
  minifyBtn.className = 'http-mini-btn';
  minifyBtn.textContent = 'Minify';
  minifyBtn.title = 'Remove all whitespace (one line)';
  jsonBar.append(jsonStatus, formatBtn, minifyBtn);
  payloadField.appendChild(jsonBar);

  // Send options next to the button.
  const actions = panel.querySelector('.actions');
  const timeoutLabel = document.createElement('label');
  timeoutLabel.className = 'http-option';
  timeoutLabel.textContent = 'Timeout ';
  const timeoutInput = document.createElement('input');
  timeoutInput.type = 'number';
  timeoutInput.min = '1';
  timeoutInput.max = '120';
  timeoutInput.value = '10';
  timeoutInput.className = 'http-timeout';
  timeoutLabel.append(timeoutInput, document.createTextNode(' s'));
  const tlsLabel = document.createElement('label');
  tlsLabel.className = 'http-option';
  const tlsInput = document.createElement('input');
  tlsInput.type = 'checkbox';
  tlsLabel.append(tlsInput, document.createTextNode(' Skip TLS verification (-k)'));
  const sendStatus = document.createElement('span');
  sendStatus.className = 'live-preview-status http-send-status';
  actions.append(timeoutLabel, tlsLabel, sendStatus);
  inputs.timeout = timeoutInput;
  inputs.insecure = tlsInput;

  // The curl box, between the inputs and the Send button.
  const curlBox = document.createElement('section');
  curlBox.className = 'http-curl';
  curlBox.innerHTML = `
    <div class="http-curl-head">
      <h3>curl equivalent</h3>
      <span class="http-curl-sub">updates as you type</span>
      <button type="button" class="http-mini-btn http-curl-copy" title="Copy the curl command">Copy</button>
    </div>
    <pre class="http-curl-cmd"></pre>
    <ul class="http-notes"></ul>
    <p class="http-curl-foot">Quoting is for bash and zsh (Linux, macOS, WSL). In Windows PowerShell 5, run curl.exe: plain curl there is Invoke-WebRequest. Like Send, curl does not follow redirects unless you add -L.</p>`;
  actions.before(curlBox);
  const curlCmd = curlBox.querySelector('.http-curl-cmd');
  const notesList = curlBox.querySelector('.http-notes');
  const copyBtn = curlBox.querySelector('.http-curl-copy');

  const responseBox = document.createElement('div');
  responseBox.className = 'http-response';
  responseBox.hidden = true;
  outputEl.before(responseBox);
  showOutput(outputEl, 'Press Send (Ctrl+Enter) and the response body appears here.');

  let plan = null;
  let sending = false;
  const form = () => ({
    method: inputs.method.value,
    url: inputs.url.value,
    headers: inputs.headers.value,
    payload: inputs.payload.value,
    insecure: tlsInput.checked
  });

  const refresh = () => {
    plan = buildHttpRequestPlan(form());
    const { json } = plan;

    jsonStatus.className = `http-json-status ${json.state}`;
    if (json.state === 'empty') {
      jsonStatus.textContent = 'No payload: the request is sent without a body.';
      overlay.plain();
    } else if (json.state === 'valid') {
      jsonStatus.textContent = `✓ Valid JSON: ${describeJsonValue(json.value)}, ${formatByteCount(json.bytes)}`;
      overlay.plain();
    } else {
      jsonStatus.textContent = `✗ Line ${json.line}, column ${json.col}: ${json.message}${json.hint ? ` ${json.hint}` : ''}`;
      overlay.render(rangesToHtml(inputs.payload.value, [{ start: json.start, end: json.end, cls: 'ov-error' }]));
    }
    formatBtn.disabled = json.state !== 'valid';
    minifyBtn.disabled = json.state !== 'valid';

    curlCmd.innerHTML = curlCommandHtml(plan.lines);
    curlCmd.classList.toggle('is-invalid', json.state === 'invalid' && plan.method !== 'HEAD');
    const icons = { ok: '✓', info: 'i', warn: '!', error: '✗' };
    notesList.innerHTML = plan.notes
      .map((note) => `<li class="${note.level}"><span class="http-note-icon" aria-hidden="true">${icons[note.level]}</span><span>${escapeHtml(note.text)}</span></li>`)
      .join('');

    runBtn.disabled = sending || plan.blockers.length > 0;
    if (!sending) {
      sendStatus.classList.toggle('error', plan.blockers.length > 0);
      const reason = plan.blockers.length ? plan.blockers[0].replace(/\.$/, '') : '';
      sendStatus.textContent = reason ? `Send is disabled: ${reason[0].toLowerCase()}${reason.slice(1)}.` : '';
      sendStatus.title = sendStatus.textContent;
    }
  };

  // Hovering the marked spot repeats the error next to it.
  attachTextareaHover(inputs.payload, (index) => {
    const { json } = plan;
    if (json.state !== 'invalid') return null;
    const { line } = httpLineCol(inputs.payload.value, index);
    if (line !== json.line && !(index >= json.start && index < json.end)) return null;
    return `<div class="regex-tip-title tip-error">Line ${json.line}, column ${json.col}</div>
      <div>${escapeTip(json.message)}</div>${json.hint ? `<div class="tip-note">${escapeTip(json.hint)}</div>` : ''}`;
  });

  [inputs.url, inputs.headers, inputs.payload].forEach((el) => el.addEventListener('input', refresh));
  [inputs.method, tlsInput].forEach((el) => el.addEventListener('change', refresh));
  const reformat = (indent) => {
    if (plan.json.state !== 'valid') return;
    inputs.payload.value = reformatJson(inputs.payload.value, indent);
    inputs.payload.dispatchEvent(new Event('input'));
  };
  formatBtn.addEventListener('click', () => reformat('  '));
  minifyBtn.addEventListener('click', () => reformat(''));
  copyBtn.addEventListener('click', () => copyWithFeedback(copyBtn, plan.command));

  toolRunners[tool.id] = async () => {
    refresh();
    if (sending) return;
    if (plan.blockers.length) {
      sendStatus.classList.add('error');
      return;
    }
    const { method } = plan;
    sending = true;
    runBtn.disabled = true;
    sendStatus.classList.remove('error');
    sendStatus.textContent = `Sending ${method} ...`;
    showOutput(outputEl, 'Waiting for the response...');
    try {
      const res = await fetch(tool.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method,
          url: plan.url,
          headers: inputs.headers.value,
          payload: plan.sendsBody ? inputs.payload.value : '',
          timeout: Number(timeoutInput.value) || 10,
          insecure: tlsInput.checked
        })
      });
      const data = await res.json();
      renderHttpResponse(responseBox, outputEl, data, method);
      sendStatus.textContent = data.ok ? `HTTP ${data.status} in ${data.elapsed_ms} ms` : 'The request failed (details below).';
      sendStatus.classList.toggle('error', !data.ok);
    } catch (err) {
      responseBox.hidden = true;
      showOutput(outputEl, `Request failed: ${err}`, true);
      sendStatus.textContent = 'The toolkit server did not answer. Is app.py running?';
      sendStatus.classList.add('error');
    } finally {
      sending = false;
      sendStatus.title = sendStatus.textContent;
      runBtn.disabled = plan.blockers.length > 0;
    }
  };

  refresh();
}

const ACTIVE_TAB_KEY = 'nat_active_tab';

function setActive(id) {
  document.querySelectorAll('#tabs button').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === id);
  });

  document.querySelectorAll('.panel').forEach((panel) => {
    panel.hidden = panel.dataset.panel !== id;
  });
  try {
    localStorage.setItem(ACTIVE_TAB_KEY, id);
  } catch (err) {
    // Storage unavailable (private mode): the tab just isn't remembered.
  }
}

function init() {
  tools.forEach((tool, idx) => {
    const tab = document.createElement('button');
    tab.textContent = tool.title;
    tab.dataset.tab = tool.id;
    tab.addEventListener('click', () => setActive(tool.id));
    tabRoot.appendChild(tab);

    const panel = panelTemplate.content.firstElementChild.cloneNode(true);
    panel.dataset.panel = tool.id;
    panel.querySelector('h2').textContent = tool.title;
    panel.querySelector('.desc').textContent = tool.description;
    panel.querySelector('.usecase').textContent = tool.useCase || '';
    panel.querySelector('.chooser').textContent = tool.chooser || '';
    const about = createToolAbout(tool.id);
    if (about) {
      panel.querySelector('.chooser').after(about);
    }

    const inputs = {};
    const grid = panel.querySelector('.grid');
    tool.fields.forEach((field) => {
      grid.appendChild(createField(field, inputs));
    });

    const outputEl = panel.querySelector('.output');
    const runBtn = panel.querySelector('.run');
    if (tool.id === 'python-playground') {
      runBtn.remove();

      const terminalTools = document.createElement('div');
      terminalTools.className = 'terminal-tools';

      const clearBtn = document.createElement('button');
      clearBtn.textContent = 'Clear Screen';
      clearBtn.type = 'button';
      clearBtn.className = 'run ghost';
      clearBtn.addEventListener('click', () => {
        outputEl.textContent = '';
        appendTerminalEntry(outputEl, 'Terminal cleared. Session state unchanged.');
      });

      const focusPromptBtn = document.createElement('button');
      focusPromptBtn.textContent = 'Focus Prompt';
      focusPromptBtn.type = 'button';
      focusPromptBtn.className = 'run secondary';
      focusPromptBtn.addEventListener('click', () => {
        commandInput.focus();
        commandInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });

      const loadPadBtn = document.createElement('button');
      loadPadBtn.textContent = 'Load Code Pad';
      loadPadBtn.type = 'button';
      loadPadBtn.className = 'run';
      loadPadBtn.addEventListener('click', async () => {
        await execPythonPlayground(tool, inputs, outputEl, inputs.code_pad?.value || '', { prefix: '[pad] ' });
      });

      terminalTools.appendChild(clearBtn);
      terminalTools.appendChild(focusPromptBtn);
      terminalTools.appendChild(loadPadBtn);

      const commandWrap = document.createElement('div');
      commandWrap.className = 'terminal-input-wrap';
      const commandLabel = document.createElement('label');
      commandLabel.textContent = 'Command Prompt';
      const commandInput = document.createElement('input');
      commandInput.type = 'text';
      commandInput.className = 'terminal-input';
      commandInput.placeholder = 'Type Python and press Enter (Ctrl+L clears output)';
      commandInput.addEventListener('keydown', (event) => {
        if (event.key.toLowerCase() === 'l' && event.ctrlKey) {
          event.preventDefault();
          outputEl.textContent = '';
          appendTerminalEntry(outputEl, 'Terminal cleared. Session state unchanged.');
          return;
        }
        if (isEnterPress(event)) {
          event.preventDefault();
          runTool(tool, inputs, outputEl);
        }
      });
      if (inputs.code_pad) {
        inputs.code_pad.addEventListener('keydown', async (event) => {
          if (isCodePadRunShortcut(event)) {
            event.preventDefault();
            await execPythonPlayground(tool, inputs, outputEl, inputs.code_pad.value, { prefix: '[pad] ' });
          }
        });
      }
      commandWrap.appendChild(commandLabel);
      commandWrap.appendChild(commandInput);
      panel.appendChild(terminalTools);
      panel.appendChild(commandWrap);
      inputs.__py_command = commandInput;

      const sessionStatus = document.createElement('p');
      sessionStatus.className = 'python-session-status';
      panel.appendChild(sessionStatus);
      renderPythonSessionStatus(sessionStatus);

      const startBtn = document.createElement('button');
      startBtn.textContent = 'Start Session';
      startBtn.type = 'button';
      startBtn.className = 'run secondary';
      startBtn.addEventListener('click', async () => {
        const focusPrompt = () => {
          if (inputs.__py_command) {
            inputs.__py_command.focus();
            inputs.__py_command.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        };
        const payload = {
          action: 'init',
          var1: inputs.var1.value,
          var2: inputs.var2.value,
          var3: inputs.var3.value
        };
        try {
          const res = await fetch(tool.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const data = await res.json();
          if (data.ok) {
            pythonPlaygroundSessionId = data.session_id;
            pythonPlaygroundVarTypes = parseVarTypesFromSessionSummary(data.result);
            renderPythonSessionStatus(sessionStatus);
            outputEl.textContent = '';
            appendTerminalEntry(outputEl, `Session: ${pythonPlaygroundSessionId}`);
            appendTerminalEntry(outputEl, data.result);
            focusPrompt();
          } else {
            appendTerminalEntry(outputEl, `[error] ${data.error}`, { spacer: true });
            focusPrompt();
          }
        } catch (err) {
          appendTerminalEntry(outputEl, `[error] Request failed: ${err}`, { spacer: true });
          focusPrompt();
        }
      });

      const checkVarsBtn = document.createElement('button');
      checkVarsBtn.textContent = 'Check Vars';
      checkVarsBtn.type = 'button';
      checkVarsBtn.className = 'run secondary';
      checkVarsBtn.addEventListener('click', async () => {
        const focusPrompt = () => {
          if (inputs.__py_command) {
            inputs.__py_command.focus();
            inputs.__py_command.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        };
        const payload = {
          action: 'inspect',
          var1: inputs.var1.value,
          var2: inputs.var2.value,
          var3: inputs.var3.value
        };
        try {
          const res = await fetch(tool.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const data = await res.json();
          if (!data.ok) {
            outputEl.textContent += `\n[error] ${data.error}\n`;
            focusPrompt();
            return;
          }
          const info = data.result || {};
          const v1 = info.var1 || {};
          const v2 = info.var2 || {};
          const v3 = info.var3 || {};
          pythonPlaygroundVarTypes = {
            var1: v1.type || 'unknown',
            var2: v2.type || 'unknown',
            var3: v3.type || 'unknown'
          };
          renderPythonSessionStatus(sessionStatus);
          appendTerminalEntry(outputEl, `[var check] var1: ${v1.type || 'unknown'}${v1.warning ? ` | warning: ${v1.warning}` : ''}`, { spacer: true });
          appendTerminalEntry(outputEl, `[var check] var2: ${v2.type || 'unknown'}${v2.warning ? ` | warning: ${v2.warning}` : ''}`);
          appendTerminalEntry(outputEl, `[var check] var3: ${v3.type || 'unknown'}${v3.warning ? ` | warning: ${v3.warning}` : ''}`);
          focusPrompt();
        } catch (err) {
          appendTerminalEntry(outputEl, `[error] Request failed: ${err}`, { spacer: true });
          focusPrompt();
        }
      });

      const resetBtn = document.createElement('button');
      resetBtn.textContent = 'Reset Session';
      resetBtn.type = 'button';
      resetBtn.className = 'run ghost';
      resetBtn.addEventListener('click', async () => {
        const focusPrompt = () => {
          if (inputs.__py_command) {
            inputs.__py_command.focus();
            inputs.__py_command.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        };
        if (!pythonPlaygroundSessionId) {
          appendTerminalEntry(outputEl, 'No active session.', { spacer: true });
          focusPrompt();
          return;
        }
        const payload = { action: 'reset', session_id: pythonPlaygroundSessionId };
        try {
          const res = await fetch(tool.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const data = await res.json();
          pythonPlaygroundSessionId = null;
          pythonPlaygroundVarTypes = { var1: '?', var2: '?', var3: '?' };
          renderPythonSessionStatus(sessionStatus);
          appendTerminalEntry(outputEl, data.result || 'Session reset.', { spacer: true });
          focusPrompt();
        } catch (err) {
          appendTerminalEntry(outputEl, `[error] Request failed: ${err}`, { spacer: true });
          focusPrompt();
        }
      });

      panel.querySelector('.actions').prepend(startBtn);
      panel.querySelector('.actions').appendChild(checkVarsBtn);
      panel.querySelector('.actions').appendChild(resetBtn);
      outputEl.textContent = '';
      appendTerminalEntry(outputEl, 'Start Session to load `value`, then use Command Prompt below.');
      attachPythonLintPreview(tool, inputs, panel);
    }
    if (tool.id === 'jinja2') {
      attachJ2ModeControls(tool, inputs, panel);
      const fmtSelect = inputs.variables_format;
      const varsInput = inputs.variables;
      fmtSelect.dataset.prevFormat = fmtSelect.value;
      fmtSelect.addEventListener('change', async () => {
        const sourceFormat = fmtSelect.dataset.prevFormat || 'json';
        const targetFormat = fmtSelect.value;
        const currentContent = varsInput.value;

        if (!currentContent.trim()) {
          varsInput.value = j2SampleVars(inputs, targetFormat);
          fmtSelect.dataset.prevFormat = targetFormat;
          return;
        }

        try {
          const res = await fetch('/api/convert', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              source_format: sourceFormat,
              target_format: targetFormat,
              content: currentContent
            })
          });
          const data = await res.json();
          if (data.ok && data.result) {
            varsInput.value = data.result;
          } else {
            varsInput.value = j2SampleVars(inputs, targetFormat);
          }
        } catch (err) {
          varsInput.value = j2SampleVars(inputs, targetFormat);
        }
        fmtSelect.dataset.prevFormat = targetFormat;
      });
    }
    if (tool.id === 'data-model') {
      const convertFieldByFormat = async (formatSelect, contentInput, fallbackSet) => {
        const sourceFormat = formatSelect.dataset.prevFormat || 'json';
        const targetFormat = formatSelect.value;
        const currentContent = contentInput.value;

        if (!currentContent.trim()) {
          contentInput.value = fallbackSet[targetFormat];
          formatSelect.dataset.prevFormat = targetFormat;
          return;
        }

        try {
          const res = await fetch('/api/convert', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              source_format: sourceFormat,
              target_format: targetFormat,
              content: currentContent
            })
          });
          const data = await res.json();
          if (data.ok && data.result) {
            contentInput.value = data.result;
          } else {
            contentInput.value = fallbackSet[targetFormat];
          }
        } catch (err) {
          contentInput.value = fallbackSet[targetFormat];
        }
        formatSelect.dataset.prevFormat = targetFormat;
      };

      const sampleFmt = inputs.sample_format;
      const sampleInput = inputs.sample_data;
      sampleFmt.dataset.prevFormat = sampleFmt.value;
      sampleFmt.addEventListener('change', async () => {
        await convertFieldByFormat(sampleFmt, sampleInput, dataModelFallback.sample);
      });

      const validateFmt = inputs.validate_format;
      const validateInput = inputs.validate_data;
      validateFmt.dataset.prevFormat = validateFmt.value;
      validateFmt.addEventListener('change', async () => {
        await convertFieldByFormat(validateFmt, validateInput, dataModelFallback.validate);
      });
    }
    if (toolCheatsheetRows[tool.id]) {
      const cheatsheet = createToolCheatsheet(tool.id);
      if (cheatsheet) {
        panel.querySelector('.grid').after(cheatsheet);
      }
    }
    if (tool.id === 'regex') {
      const patternInput = inputs.pattern;
      const textInput = inputs.text;
      const textField = panel.querySelector('.field[data-key="text"]');

      if (patternInput && textInput && textField) {
        let latestMatchMeta = [];
        const editor = document.createElement('div');
        editor.className = 'regex-text-editor';

        const highlightLayer = document.createElement('pre');
        highlightLayer.className = 'regex-text-highlight';
        highlightLayer.setAttribute('aria-hidden', 'true');

        textInput.classList.add('regex-text-input');
        textInput.spellcheck = false;
        textInput.wrap = 'off';

        textInput.parentNode.insertBefore(editor, textInput);
        editor.appendChild(highlightLayer);
        editor.appendChild(textInput);

        const status = document.createElement('p');
        status.className = 'regex-live-status';
        textField.appendChild(status);

        const hoverTip = document.createElement('div');
        hoverTip.className = 'regex-hover-tip';
        hoverTip.hidden = true;
        document.body.appendChild(hoverTip);

        const hideTip = () => {
          hoverTip.hidden = true;
        };

        const showTipAt = (x, y, html) => {
          hoverTip.innerHTML = html;
          hoverTip.hidden = false;
          const margin = 14;
          const rect = hoverTip.getBoundingClientRect();
          const left = Math.min(x + margin, window.innerWidth - rect.width - 8);
          const top = Math.min(y + margin, window.innerHeight - rect.height - 8);
          hoverTip.style.left = `${Math.max(8, left)}px`;
          hoverTip.style.top = `${Math.max(8, top)}px`;
        };

        const findHoverTarget = (index) => {
          for (const m of latestMatchMeta) {
            if (index >= m.start && index < m.end) {
              let hoveredGroupId = null;
              for (const g of (m.groups || [])) {
                if (Number.isInteger(g.start) && Number.isInteger(g.end) && index >= g.start && index < g.end) {
                  hoveredGroupId = g.group;
                  break;
                }
              }
              return { match: m, groupId: hoveredGroupId };
            }
          }
          return null;
        };

        textInput.addEventListener('mousemove', (event) => {
          if (!latestMatchMeta.length) {
            hideTip();
            return;
          }
          const idx = indexFromMouseInTextarea(event, textInput);
          const target = findHoverTarget(idx);
          if (!target) {
            hideTip();
            return;
          }
          showTipAt(event.clientX, event.clientY, buildRegexHoverHtml(target.match, target.groupId));
        });
        textInput.addEventListener('mouseleave', hideTip);
        textInput.addEventListener('blur', hideTip);
        textInput.addEventListener('scroll', hideTip);

        const portabilityBox = document.createElement('div');
        portabilityBox.className = 'regex-portability';
        portabilityBox.hidden = true;
        textField.appendChild(portabilityBox);

        const renderPlain = () => {
          highlightLayer.innerHTML = escapeHtml(textInput.value) + (textInput.value.endsWith('\n') ? '' : '\n');
          latestMatchMeta = [];
          hideTip();
        };

        // While typing, show the plain text (so the layer stays aligned) until the next result arrives.
        const onEdit = () => {
          renderPlain();
          status.classList.remove('error');
          status.textContent = panel.dataset.autoPreview === 'off'
            ? 'Auto preview is paused: press Run to update the highlights.'
            : 'Updating...';
        };

        toolResultHooks.regex = (data) => {
          if (!data || data.ok !== true) {
            renderPlain();
            status.textContent = ((data && data.error) || 'Pattern error.').split('\n')[0];
            status.classList.add('error');
            renderRegexPortability(portabilityBox, data && data.portability);
            return;
          }
          const result = buildRegexHighlightsFromResult(textInput.value, data);
          highlightLayer.innerHTML = result.html + (textInput.value.endsWith('\n') ? '' : '\n');
          latestMatchMeta = result.meta;
          const n = data.count || 0;
          status.classList.remove('error');
          status.textContent = n
            ? `${n}${data.truncated ? '+' : ''} match${n === 1 ? '' : 'es'} and ${result.groupCount} group${result.groupCount === 1 ? '' : 's'} highlighted (Python re).`
            : 'No matches.';
          renderRegexPortability(portabilityBox, data.portability);
        };

        textInput.addEventListener('scroll', () => {
          highlightLayer.scrollTop = textInput.scrollTop;
          highlightLayer.scrollLeft = textInput.scrollLeft;
        });
        textInput.addEventListener('input', onEdit);
        patternInput.addEventListener('input', () => {
          status.classList.remove('error');
          status.textContent = panel.dataset.autoPreview === 'off' ? 'Auto preview is paused: press Run.' : 'Updating...';
        });
        renderPlain();
      }

      // Flags and replace mode, between the Pattern and Text fields.
      const optionsRow = document.createElement('div');
      optionsRow.className = 'field regex-options';
      const flagsInput = document.createElement('input');
      flagsInput.type = 'hidden';
      flagsInput.value = '';
      inputs.flags = flagsInput;
      const flagDefs = [
        ['i', 'ignore case'],
        ['m', 'multiline (^ $ per line)'],
        ['s', 'dot matches newline'],
        ['x', 'verbose (spaces and # comments ignored)']
      ];
      const flagBoxes = [];
      const flagGroup = document.createElement('div');
      flagGroup.className = 'regex-flag-group';
      const flagLabel = document.createElement('span');
      flagLabel.className = 'regex-options-label';
      flagLabel.textContent = 'Flags';
      flagGroup.appendChild(flagLabel);
      flagDefs.forEach(([flag, text]) => {
        const label = document.createElement('label');
        label.className = 'live-preview-toggle regex-flag';
        label.title = `Python re.${{ i: 'IGNORECASE', m: 'MULTILINE', s: 'DOTALL', x: 'VERBOSE' }[flag]} (same as (?${flag}) in the pattern)`;
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.addEventListener('change', () => {
          flagsInput.value = flagBoxes.filter(([, b]) => b.checked).map(([f]) => f).join('');
          flagsInput.dispatchEvent(new Event('input'));
        });
        flagBoxes.push([flag, box]);
        const code = document.createElement('code');
        code.textContent = flag;
        const span = document.createElement('span');
        span.textContent = text;
        label.append(box, code, span);
        flagGroup.appendChild(label);
      });

      const replaceGroup = document.createElement('div');
      replaceGroup.className = 'regex-replace-group';
      const replaceLabel = document.createElement('label');
      replaceLabel.className = 'live-preview-toggle';
      replaceLabel.title = 'Preview re.sub / Ansible regex_replace. Use \\1 or \\g<name> for groups.';
      const replaceToggle = document.createElement('input');
      replaceToggle.type = 'checkbox';
      inputs.replace_enabled = replaceToggle;
      const replaceText = document.createElement('span');
      replaceText.textContent = 'Replace with';
      replaceLabel.append(replaceToggle, replaceText);
      const replaceInput = document.createElement('input');
      replaceInput.type = 'text';
      replaceInput.className = 'regex-replace-input';
      replaceInput.placeholder = 'e.g. \\1 or \\g<name> (empty = delete matches)';
      replaceInput.disabled = true;
      replaceInput.spellcheck = false;
      inputs.replacement = replaceInput;
      replaceToggle.addEventListener('change', () => {
        replaceInput.disabled = !replaceToggle.checked;
        if (replaceToggle.checked) replaceInput.focus();
      });
      replaceGroup.append(replaceLabel, replaceInput);

      optionsRow.append(flagGroup, replaceGroup);
      const patternField = panel.querySelector('.field[data-key="pattern"]');
      if (patternField) patternField.after(optionsRow);

      // Explanation of the pattern, token by token, plus hover highlighting on the pattern.
      const explainBox = document.createElement('details');
      explainBox.className = 'regex-explain';
      let explainOpen = true;
      try {
        explainOpen = localStorage.getItem('nat_regex_explain') !== 'closed';
      } catch (err) {
        explainOpen = true;
      }
      explainBox.open = explainOpen;
      const explainSummary = document.createElement('summary');
      explainSummary.textContent = 'Explanation';
      const explainRows = document.createElement('div');
      explainRows.className = 'rx-rows';
      explainBox.append(explainSummary, explainRows);
      explainBox.addEventListener('toggle', () => {
        try {
          localStorage.setItem('nat_regex_explain', explainBox.open ? 'open' : 'closed');
        } catch (err) {
          // Storage unavailable: the box just opens by default next time.
        }
      });
      optionsRow.after(explainBox);

      // "Copy as": the pattern for Python, Ansible, TextFSM and grep (same design as the curl box).
      const copyBox = document.createElement('div');
      copyBox.className = 'http-curl regex-copy-as';
      copyBox.innerHTML = `
        <div class="http-curl-head">
          <h3>Copy as</h3>
          <span class="http-curl-sub">updates as you type</span>
        </div>
        <div class="rx-copy-rows"></div>`;
      const copyRows = copyBox.querySelector('.rx-copy-rows');
      panel.querySelector('.actions').before(copyBox); // after the quick reference, before Run
      let lastPortability = null;
      let copyItems = [];
      const refreshCopyAs = () => {
        if (!patternInput.value) {
          copyBox.hidden = true;
          return;
        }
        copyBox.hidden = false;
        const grepE = (lastPortability || []).find((r) => r.id === 'grep_e');
        const grepP = (lastPortability || []).find((r) => r.id === 'grep_p');
        copyItems = regexCopyAs({
          pattern: patternInput.value,
          flags: flagsInput.value,
          replace: replaceToggle.checked,
          replacement: replaceInput.value,
          grepPcre: !!(grepE && grepE.level === 'error' && grepP && grepP.level !== 'error')
        });
        copyRows.innerHTML = copyItems.map((item, n) => `
          <div class="rx-copy-row">
            <div class="rx-copy-head"><strong>${escapeHtml(item.label)}</strong>
              <button type="button" class="http-mini-btn rx-copy-btn" data-n="${n}" title="Copy the ${escapeHtml(item.label)} version">Copy</button></div>
            <pre class="http-curl-cmd">${escapeHtml(item.code)}</pre>
            ${item.notes.length ? `<ul class="http-notes">${item.notes.map((t) => `<li class="info"><span class="http-note-icon" aria-hidden="true">i</span><span>${escapeHtml(t)}</span></li>`).join('')}</ul>` : ''}
          </div>`).join('');
      };
      copyRows.addEventListener('click', (event) => {
        const btn = event.target.closest && event.target.closest('.rx-copy-btn');
        if (btn) copyWithFeedback(btn, copyItems[Number(btn.dataset.n)].code);
      });
      [patternInput, flagsInput, replaceInput].forEach((el) => el.addEventListener('input', refreshCopyAs));
      replaceToggle.addEventListener('change', refreshCopyAs);
      const previousRegexHook = toolResultHooks.regex;
      toolResultHooks.regex = (data) => {
        if (previousRegexHook) previousRegexHook(data);
        lastPortability = (data && data.portability) || lastPortability;
        refreshCopyAs();
      };
      refreshCopyAs();

      const patternEditor = patternInput.parentElement;
      const hoverLayer = document.createElement('pre');
      hoverLayer.className = 'regex-hover-layer';
      hoverLayer.setAttribute('aria-hidden', 'true');
      patternEditor.insertBefore(hoverLayer, patternEditor.firstChild);
      patternInput.addEventListener('scroll', () => {
        hoverLayer.scrollTop = patternInput.scrollTop;
        hoverLayer.scrollLeft = patternInput.scrollLeft;
      });

      let explained = { tree: [], errors: [], groupCount: 0, flags: '' };
      let flat = [];
      const refreshExplanation = () => {
        explained = explainRegex(patternInput.value, flagsInput.value);
        flat = flattenRegexTree(explained.tree);
        renderRegexExplanation(explainRows, patternInput.value, explained);
        clearFocus();
      };

      const textLayer = () => panel.querySelector('.regex-text-highlight');
      const clearFocus = () => {
        hoverLayer.innerHTML = '';
        explainRows.querySelectorAll('.rx-active').forEach((r) => r.classList.remove('rx-active'));
        const layer = textLayer();
        if (layer) layer.querySelectorAll('.rgx-group-focus').forEach((g) => g.classList.remove('rgx-group-focus'));
      };
      const focusRange = (start, end, group, fromRows) => {
        clearFocus();
        const value = patternInput.value;
        hoverLayer.innerHTML = `${escapeHtml(value.slice(0, start))}<span class="rx-hover">${escapeHtml(value.slice(start, end))}</span>${escapeHtml(value.slice(end))}\n`;
        hoverLayer.scrollTop = patternInput.scrollTop;
        hoverLayer.scrollLeft = patternInput.scrollLeft;
        const row = explainRows.querySelector(`.rx-row[data-s="${start}"][data-e="${end}"]`);
        if (row) {
          row.classList.add('rx-active');
          if (!fromRows) {
            const top = row.offsetTop - explainRows.offsetTop;
            if (top < explainRows.scrollTop || top > explainRows.scrollTop + explainRows.clientHeight - row.offsetHeight) {
              explainRows.scrollTop = Math.max(0, top - explainRows.clientHeight / 2);
            }
          }
        }
        const layer = textLayer();
        if (group && layer) layer.querySelectorAll(`[data-gid="${group}"]`).forEach((g) => g.classList.add('rgx-group-focus'));
      };

      attachTextareaHover(patternInput, (index) => {
        const node = regexNodeAt(flat, index);
        if (!node) {
          clearFocus();
          return null;
        }
        focusRange(node.start, node.end, node.group || node.refGroup, false);
        const token = patternInput.value.slice(node.start, node.end);
        const groupLine = node.group
          ? '<div class="tip-note">Its captures are outlined in the Text box.</div>'
          : node.refGroup ? `<div class="tip-note">Group ${node.refGroup}\u2019s captures are outlined in the Text box.</div>` : '';
        return `
          <div class="regex-tip-title"><code>${escapeTip(token.length > 60 ? `${token.slice(0, 59)}\u2026` : token)}</code></div>
          <div class="${node.error ? 'tip-error' : ''}">${escapeTip(node.desc)}</div>${groupLine}`;
      });
      patternInput.addEventListener('mouseleave', clearFocus);

      explainRows.addEventListener('mouseover', (event) => {
        const row = event.target.closest && event.target.closest('.rx-row');
        if (!row) return;
        focusRange(Number(row.dataset.s), Number(row.dataset.e), Number(row.dataset.group) || null, true);
      });
      explainRows.addEventListener('mouseleave', clearFocus);

      patternInput.addEventListener('input', refreshExplanation);
      flagsInput.addEventListener('input', refreshExplanation);
      refreshExplanation();

      panel.querySelector('.grid').after(createRegexCheatsheet(inputs.pattern));
    }
    if (tool.id === 'http') {
      attachHttpTester(tool, inputs, panel, outputEl, runBtn);
    }
    attachHoverFeatures(tool, inputs, outputEl);
    attachAutoPreview(tool, inputs, outputEl, panel);
    if (tool.id !== 'python-playground') {
      runBtn.addEventListener('click', () => runTool(tool, inputs, outputEl));
      runBtn.title = 'Run (Ctrl+Enter)';
      panel.addEventListener('keydown', (event) => {
        if (isCodePadRunShortcut(event)) {
          event.preventDefault();
          runTool(tool, inputs, outputEl);
        }
      });
    }
    attachCopyButton(outputEl);

    panelRoot.appendChild(panel);
  });

  let savedTab = null;
  try {
    savedTab = localStorage.getItem(ACTIVE_TAB_KEY);
  } catch (err) {
    savedTab = null;
  }
  setActive(tools.some((t) => t.id === savedTab) ? savedTab : tools[0].id);
}

initTheme();
init();
