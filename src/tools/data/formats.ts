// Format converters: YAML ⇄ JSON, XML ⇄ JSON, TOML ⇄ JSON.
import { textTool, tools } from '../../lib/factories';
import { parseJson, type JsonError } from './_json';
import { toYaml, fromYaml, toXml, fromXml, toToml, fromToml } from './_convert';

const SAMPLE_YAML = `# Service configuration
name: toolnest-api
version: 2.3.1
enabled: true
replicas: 3
owner:
  team: Platform
  email: platform@example.com
regions:
  - ap-south-1
  - eu-west-1
limits:
  cpu: "500m"
  memory: 512Mi
features: { csv: true, pdf: false }
notes: |
  Multi-line text
  is kept as is.
`;
const SAMPLE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<library city="Mumbai">
  <book id="b1" available="true">
    <title>Wings of Fire</title>
    <author>A. P. J. Abdul Kalam</author>
    <year>1999</year>
    <price currency="INR">350</price>
  </book>
  <book id="b2" available="false">
    <title>The Guide</title>
    <author>R. K. Narayan</author>
    <year>1958</year>
    <price currency="INR">299</price>
  </book>
</library>`;
const SAMPLE_TOML = `# App settings
title = "ToolNest"
debug = false
max_upload_mb = 250

[owner]
name = "Asha Rao"
since = 2021-04-01

[database]
host = "localhost"
ports = [ 5432, 5433 ]
timeout_s = 2.5

[[plugins]]
name = "csv"
enabled = true

[[plugins]]
name = "pdf"
enabled = false
`;
const SAMPLE_JSON_CFG = `{
  "title": "ToolNest",
  "debug": false,
  "owner": { "name": "Asha Rao", "team": "Platform" },
  "database": { "host": "localhost", "ports": [5432, 5433], "timeout_s": 2.5 },
  "plugins": [
    { "name": "csv", "enabled": true },
    { "name": "pdf", "enabled": false }
  ]
}`;

function json(s: string): unknown {
  try {
    return parseJson(s, true);
  } catch (e: any) {
    throw new Error('Invalid JSON: ' + (e as JsonError).message);
  }
}
const indentOpt = { key: 'indent', label: 'Indent', type: 'select' as const, options: [{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }], default: '2' };

export default tools({
  'yaml-json': textTool({
    options: [
      { key: 'dir', label: 'Direction', type: 'segmented', options: [{ value: 'auto', label: 'Auto-detect' }, { value: 'y2j', label: 'YAML → JSON' }, { value: 'j2y', label: 'JSON → YAML' }], default: 'auto' },
      indentOpt,
      { key: 'sort', label: 'Sort keys', type: 'checkbox', default: false },
    ],
    transform: async (s, o) => {
      if (!s.trim()) return '';
      let dir = o.dir;
      if (dir === 'auto') dir = /^\s*[[{]/.test(s) ? 'j2y' : 'y2j';
      const ind = Number(o.indent);
      if (dir === 'j2y') return toYaml(json(s), ind, { sortKeys: o.sort });
      const v = await fromYaml(s);
      const sortDeep = (x: any): any => (Array.isArray(x) ? x.map(sortDeep) : x && typeof x === 'object' && !(x instanceof Date) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sortDeep(x[k])])) : x);
      return JSON.stringify(o.sort ? sortDeep(v) : v, (_k, val) => (val instanceof Date ? val.toISOString() : val), ind);
    },
    mono: true,
    swap: true,
    sample: SAMPLE_YAML,
    downloadName: (o) => (o.dir === 'j2y' ? 'data.yaml' : 'data.json'),
    inputLabel: 'YAML or JSON',
    outputLabel: 'Result',
    placeholder: 'Paste YAML (or JSON to convert the other way)…',
  }),
  'xml-to-json': textTool({
    options: [
      { key: 'attrs', label: 'Keep attributes', type: 'checkbox', default: true },
      { key: 'prefix', label: 'Attribute prefix', type: 'text', default: '@_', width: 'sm', showIf: (v) => v.attrs },
      { key: 'numbers', label: 'Convert numbers & booleans', type: 'checkbox', default: true },
      { key: 'arrays', label: 'Always use arrays', type: 'checkbox', default: false },
      indentOpt,
    ],
    transform: async (s, o) => {
      if (!s.trim()) return '';
      const v = await fromXml(s, { ignoreAttrs: !o.attrs, attrPrefix: o.prefix ?? '@_', parseNumbers: o.numbers, alwaysArray: o.arrays });
      return JSON.stringify(v, null, Number(o.indent));
    },
    mono: true,
    sample: SAMPLE_XML,
    downloadName: 'data.json',
    inputLabel: 'XML',
    outputLabel: 'JSON',
  }),
  'json-to-xml': textTool({
    options: [
      { key: 'root', label: 'Root element', type: 'text', default: '', placeholder: 'auto', width: 'sm' },
      { key: 'prefix', label: 'Attribute prefix', type: 'text', default: '@_', width: 'sm', hint: 'Keys starting with it become attributes' },
      indentOpt,
      { key: 'decl', label: 'XML declaration', type: 'checkbox', default: true },
    ],
    transform: async (s, o) => (s.trim() ? toXml(json(s), { root: o.root.trim() || undefined, indent: Number(o.indent), attrPrefix: o.prefix || '@_', declaration: o.decl }) : ''),
    mono: true,
    sample: `{\n  "library": {\n    "@_city": "Mumbai",\n    "book": [\n      { "@_id": "b1", "title": "Wings of Fire", "year": 1999 },\n      { "@_id": "b2", "title": "The Guide", "year": 1958 }\n    ]\n  }\n}`,
    downloadName: 'data.xml',
    inputLabel: 'JSON',
    outputLabel: 'XML',
  }),
  'toml-to-json': textTool({
    options: [indentOpt],
    transform: async (s, o) => (s.trim() ? JSON.stringify(await fromToml(s), null, Number(o.indent)) : ''),
    mono: true,
    sample: SAMPLE_TOML,
    downloadName: 'data.json',
    inputLabel: 'TOML',
    outputLabel: 'JSON',
  }),
  'json-to-toml': textTool({
    transform: async (s) => (s.trim() ? toToml(json(s)) : ''),
    mono: true,
    sample: SAMPLE_JSON_CFG,
    downloadName: 'config.toml',
    inputLabel: 'JSON',
    outputLabel: 'TOML',
  }),
});
