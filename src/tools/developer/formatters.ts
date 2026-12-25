// YAML formatter, XML formatter/minifier and XML validator.
import { textTool, tools } from '../../lib/factories';
import type { ToolMount } from '../types';
import { h, stack, panel, textarea, notice, setChildren, debounce, statGrid, readText, button } from '../../lib/ui';
import { ensureStyles, injectStyle } from './_dev';

// ---------------------------------------------------------------------------
// YAML
// ---------------------------------------------------------------------------
const yamlMain = textTool({
  options: [
    { key: 'indent', label: 'Indent', type: 'select', options: ['2', '4'], default: '2' },
    { key: 'sortKeys', label: 'Sort keys A→Z', type: 'checkbox' },
    { key: 'quoteStyle', label: 'Quotes (when needed)', type: 'select', options: [{ value: 'single', label: "Single 'x'" }, { value: 'double', label: 'Double "x"' }], default: 'single' },
    { key: 'forceQuotes', label: 'Quote all strings', type: 'checkbox' },
    { key: 'lineWidth', label: 'Line width', type: 'select', options: [{ value: '80', label: '80' }, { value: '120', label: '120' }, { value: '-1', label: 'Unlimited' }], default: '80' },
    { key: 'flow', label: 'Collections', type: 'select', options: [{ value: '-1', label: 'Block (one item per line)' }, { value: '1', label: 'Flow after level 1' }, { value: '2', label: 'Flow after level 2' }, { value: '0', label: 'All flow {…}' }], default: '-1' },
    { key: 'seqNoIndent', label: 'Do not indent lists', type: 'checkbox' },
  ],
  transform: async (s, o) => {
    if (!s.trim()) return '';
    const yaml = await import('js-yaml');
    try {
      yaml.loadAll(s);
    } catch (e: any) {
      const m = e?.mark;
      const where = m ? ` (line ${m.line + 1}, column ${m.column + 1})` : '';
      const snippet = m?.snippet ? `\n\n${m.snippet}` : '';
      throw new Error(`Invalid YAML${where}: ${e.reason ?? e.message}${snippet}`);
    }
    // Lay out the parsed text itself, not JavaScript values: 0123, 1.0, long IDs, anchors and << stay as written.
    const schema = yaml.DUMP_SCHEMA;
    const docs = yaml.eventsToAst(yaml.parseEvents(s, {}), { source: s, schema });
    const flow = Number(o.flow);
    yaml.visit(docs, (node, ctx) => {
      if (node.kind === 'scalar') {
        if (node.style === yaml.SCALAR_STYLE.SINGLE_QUOTED || node.style === yaml.SCALAR_STYLE.DOUBLE_QUOTED) node.style = yaml.SCALAR_STYLE.PLAIN;
      } else if (node.kind !== 'alias') {
        node.style = flow >= 0 && ctx.depth >= flow ? yaml.COLLECTION_STYLE.FLOW : yaml.COLLECTION_STYLE.BLOCK;
        const key = (n: any): string => (n.kind === 'scalar' ? n.value : '');
        if (o.sortKeys && node.kind === 'mapping') node.items.sort((a, b) => (key(a.key) < key(b.key) ? -1 : key(a.key) > key(b.key) ? 1 : 0));
      }
    });
    const out = yaml.present(docs, {
      schema,
      indent: Number(o.indent),
      quoteStyle: o.quoteStyle,
      forceQuotes: o.forceQuotes,
      lineWidth: Number(o.lineWidth),
      seqNoIndent: o.seqNoIndent,
    });
    if (o.sortKeys) {
      try {
        yaml.loadAll(out);
      } catch {
        throw new Error('Sorting would put an alias (*name) above the anchor (&name) it points to. Untick "Sort keys" for this file.');
      }
    }
    return out;
  },
  initial: `# Service configuration
name:   tuloza-api
version: "2.4"
replicas: 3
env: {NODE_ENV: production, LOG_LEVEL: info}
ports:
- 80
- 443
database:
    host: db.internal
    port: 5432
    pool: {min: 2, max: 10}
features: [search, uploads,   "dark-mode"]`,
  sample: `defaults: &defaults
  adapter: postgres
  host: localhost
development:
  <<: *defaults
  database: dev_db
---
second: document`,
  mono: true,
  swap: true,
  downloadName: 'formatted.yaml',
  acceptFile: '.yaml,.yml,.txt,text/*',
  extra: () => h('p', { class: 'tk-hint', style: 'margin:8px 0 0' }, 'Valid YAML is re-emitted in a consistent style. Comments are not kept, because YAML parsers discard them.'),
});

// ---------------------------------------------------------------------------
// XML tokenizer, pretty printer and minifier
// ---------------------------------------------------------------------------
interface XTok {
  t: 'pi' | 'comment' | 'cdata' | 'doctype' | 'open' | 'close' | 'self' | 'text';
  v: string;
  name?: string;
}
export function xmlTokens(xml: string): XTok[] {
  const out: XTok[] = [];
  let i = 0;
  const n = xml.length;
  while (i < n) {
    if (xml[i] !== '<') {
      const j = xml.indexOf('<', i);
      const end = j < 0 ? n : j;
      out.push({ t: 'text', v: xml.slice(i, end) });
      i = end;
      continue;
    }
    const rest = xml.startsWith.bind(xml);
    if (rest('<?', i)) {
      const j = xml.indexOf('?>', i);
      const end = j < 0 ? n : j + 2;
      out.push({ t: 'pi', v: xml.slice(i, end) });
      i = end;
    } else if (rest('<!--', i)) {
      const j = xml.indexOf('-->', i + 4);
      const end = j < 0 ? n : j + 3;
      out.push({ t: 'comment', v: xml.slice(i, end) });
      i = end;
    } else if (rest('<![CDATA[', i)) {
      const j = xml.indexOf(']]>', i);
      const end = j < 0 ? n : j + 3;
      out.push({ t: 'cdata', v: xml.slice(i, end) });
      i = end;
    } else if (rest('<!', i)) {
      let depth = 0;
      let j = i + 2;
      for (; j < n; j++) {
        if (xml[j] === '[') depth++;
        else if (xml[j] === ']') depth--;
        else if (xml[j] === '>' && depth <= 0) break;
      }
      out.push({ t: 'doctype', v: xml.slice(i, j + 1) });
      i = j + 1;
    } else {
      let j = i + 1;
      let q = '';
      for (; j < n; j++) {
        const c = xml[j];
        if (q) {
          if (c === q) q = '';
        } else if (c === '"' || c === "'") q = c;
        else if (c === '>') break;
      }
      const raw = xml.slice(i, j + 1);
      const name = /^<\/?\s*([^\s/>]+)/.exec(raw)?.[1] ?? '';
      if (raw.startsWith('</')) out.push({ t: 'close', v: raw, name });
      else if (/\/\s*>$/.test(raw)) out.push({ t: 'self', v: raw, name });
      else out.push({ t: 'open', v: raw, name });
      i = j + 1;
    }
  }
  return out;
}

function normTag(raw: string, o: { attrPerLine: boolean; pad: string; level: number }) {
  // Collapse whitespace between attributes (outside quotes).
  let out = '';
  let q = '';
  for (const c of raw) {
    if (q) {
      out += c;
      if (c === q) q = '';
    } else if (c === '"' || c === "'") {
      q = c;
      out += c;
    } else if (/\s/.test(c)) {
      if (!out.endsWith(' ')) out += ' ';
    } else out += c;
  }
  out = out.replace(/\s+(\/?>)$/, '$1').replace(/^<\s+/, '<');
  if (o.attrPerLine) {
    const m = /^(<[^\s>]+)\s+(.*?)(\/?>)$/s.exec(out);
    if (m) {
      const attrs = m[2].match(/[^\s=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?/g) ?? [];
      if (attrs.length > 1) return `${m[1]}\n${attrs.map((a) => o.pad.repeat(o.level + 1) + a).join('\n')}${m[3] === '/>' ? ' />' : m[3]}`;
    }
  }
  return out;
}

export function prettyXml(xml: string, o: { indent: string; attrPerLine?: boolean; keepComments?: boolean; collapseEmpty?: boolean }): string {
  const toks = xmlTokens(xml);
  const spaced = spacedElements(toks);
  const lines: string[] = [];
  let level = 0;
  const pad = o.indent;
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k];
    const ind = pad.repeat(level);
    switch (t.t) {
      case 'text': {
        const s = t.v.trim();
        if (s) lines.push(ind + s.replace(/\s*\n\s*/g, ' '));
        break;
      }
      case 'comment':
        if (o.keepComments !== false) lines.push(ind + t.v.trim());
        break;
      case 'pi':
      case 'doctype':
      case 'cdata':
        lines.push(ind + t.v);
        break;
      case 'self':
        lines.push(ind + normTag(t.v, { attrPerLine: !!o.attrPerLine, pad, level }));
        break;
      case 'open': {
        const next = toks[k + 1];
        const next2 = toks[k + 2];
        const tag = normTag(t.v, { attrPerLine: !!o.attrPerLine, pad, level });
        if (spaced.has(t) || PRESERVE.test(t.v)) {
          // Text with tags inside it stays on one line, because new spaces would show between the words.
          let depth = 1;
          let end = k + 1;
          for (; end < toks.length; end++) {
            if (toks[end].t === 'open') depth++;
            else if (toks[end].t === 'close' && !--depth) break;
          }
          const inside = toks.slice(k, end + 1).map((x) => x.v).join('');
          lines.push(ind + (PRESERVE.test(t.v) ? inside : minifyXml(inside, o.keepComments !== false)));
          k = end;
        } else if (next?.t === 'close' && next.name === t.name) {
          lines.push(ind + (o.collapseEmpty ? tag.replace(/>$/, '/>') : tag + next.v));
          k += 1;
        } else if (next?.t === 'text' && next2?.t === 'close' && next2.name === t.name && !next.v.includes('\n')) {
          lines.push(ind + tag + next.v.trim() + next2.v);
          k += 2;
        } else if (next?.t === 'cdata' && next2?.t === 'close' && next2.name === t.name) {
          lines.push(ind + tag + next.v + next2.v);
          k += 2;
        } else {
          lines.push(ind + tag);
          level++;
        }
        break;
      }
      case 'close':
        level = Math.max(0, level - 1);
        lines.push(pad.repeat(level) + t.v.replace(/\s+>$/, '>'));
        break;
    }
  }
  return lines.join('\n');
}

const PRESERVE = /\sxml:space\s*=\s*["']preserve/;
/** Opening tags of elements that hold text next to other tags. */
function spacedElements(toks: XTok[]): Set<XTok | undefined> {
  const out = new Set<XTok | undefined>();
  const open: { tok: XTok; text: boolean; other: boolean }[] = [];
  for (const t of toks) {
    const at = open[open.length - 1];
    if (t.t === 'close') open.pop();
    else if (at && t.t === 'text') at.text ||= !!t.v.trim();
    else if (at) at.other = true;
    if (at?.text && at.other) out.add(at.tok);
    if (t.t === 'open') open.push({ tok: t, text: false, other: false });
  }
  return out;
}

export function minifyXml(xml: string, keepComments: boolean): string {
  const toks = xmlTokens(xml);
  const spaced = spacedElements(toks);
  const open: XTok[] = [];
  return toks
    .map((t) => {
      if (t.t === 'close') open.pop();
      if (t.t === 'text' && open.some((p) => PRESERVE.test(p.v))) return t.v;
      if (t.t === 'text' && spaced.has(open[open.length - 1])) return t.v.replace(/\s+/g, ' ');
      if (t.t === 'open') open.push(t);
      if (t.t === 'text') return t.v.trim() ? t.v.replace(/\s+/g, ' ').trim() : '';
      if (t.t === 'comment') return keepComments ? t.v : '';
      if (t.t === 'open' || t.t === 'self' || t.t === 'close') return normTag(t.v, { attrPerLine: false, pad: '', level: 0 });
      return t.v;
    })
    .join('');
}

async function validateXml(xml: string): Promise<{ ok: true } | { ok: false; msg: string; line: number; col: number; code: string }> {
  const { XMLValidator } = await import('fast-xml-parser');
  const r = XMLValidator.validate(xml, { allowBooleanAttributes: true });
  if (r === true) {
    // The library lets text and a second root through next to a self-closing root, as in <a/><b/>.
    let depth = 0;
    let roots = 0;
    let at = 0;
    for (const t of xmlTokens(xml)) {
      const second = !depth && (t.t === 'open' || t.t === 'self') && ++roots > 1;
      if (second || (!depth && t.t === 'text' && t.v.trim())) {
        const before = xml.slice(0, at + t.v.search(/\S/)).split('\n');
        const msg = second ? `Only one root element is allowed. <${t.name}> starts a second one.` : 'Text is not allowed outside the root element.';
        return { ok: false, msg, line: before.length, col: before[before.length - 1].length + 1, code: second ? 'MultipleRoots' : 'TextOutsideRoot' };
      }
      if (t.t === 'open') depth++;
      else if (t.t === 'close') depth--;
      at += t.v.length;
    }
    return { ok: true };
  }
  return { ok: false, msg: r.err.msg, line: r.err.line, col: r.err.col, code: r.err.code };
}

const xmlFormatter = textTool({
  options: [
    { key: 'mode', label: 'Mode', type: 'segmented', options: [{ value: 'pretty', label: 'Beautify' }, { value: 'minify', label: 'Minify' }], default: 'pretty' },
    { key: 'indent', label: 'Indent', type: 'select', options: [{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }, { value: 'tab', label: 'Tabs' }], default: '2', showIf: (v) => v.mode === 'pretty' },
    { key: 'attrPerLine', label: 'One attribute per line', type: 'checkbox', showIf: (v) => v.mode === 'pretty' },
    { key: 'collapseEmpty', label: 'Self-close empty elements', type: 'checkbox', showIf: (v) => v.mode === 'pretty' },
    { key: 'keepComments', label: 'Keep comments', type: 'checkbox', default: true },
    { key: 'validate', label: 'Stop on invalid XML', type: 'checkbox', default: true },
  ],
  transform: async (s, o) => {
    if (!s.trim()) return '';
    if (o.validate) {
      const v = await validateXml(s);
      if (!v.ok) throw new Error(`Invalid XML at line ${v.line}, column ${v.col}: ${v.msg}`);
    }
    if (o.mode === 'minify') return minifyXml(s, o.keepComments);
    return prettyXml(s, { indent: o.indent === 'tab' ? '\t' : ' '.repeat(Number(o.indent)), attrPerLine: o.attrPerLine, keepComments: o.keepComments, collapseEmpty: o.collapseEmpty });
  },
  initial: '<?xml version="1.0" encoding="UTF-8"?><catalog xmlns:dc="http://purl.org/dc/elements/1.1/"><!-- Books in stock --><book id="bk101" lang="en"><dc:title>XML Developer\'s Guide</dc:title><author>Gambardella, Matthew</author><price currency="USD">44.95</price><tags/><description><![CDATA[An in-depth look at <XML> & friends.]]></description></book><book id="bk102"><dc:title>Midnight Rain</dc:title><author>Ralls, Kim</author><price currency="EUR">5.95</price></book></catalog>',
  mono: true,
  swap: true,
  downloadName: 'formatted.xml',
  acceptFile: '.xml,.svg,.xsd,.xsl,.rss,.atom,.plist,.config,.txt,text/*,application/xml',
  stats: (i, out) => [
    { label: 'Input', value: `${i.length.toLocaleString('en-US')} chars` },
    { label: 'Output', value: `${out.length.toLocaleString('en-US')} chars` },
  ],
});

const xmlValidator: ToolMount = (root, ctx) => {
  ensureStyles();
  injectStyle('dv-xmlv', `.dv-ctx{font-family:var(--mono);font-size:12.5px;line-height:1.6;white-space:pre;overflow:auto;background:var(--surface-2);border:1px solid var(--border);border-radius:8px;padding:8px 0}
.dv-ctx div{padding:0 10px}.dv-ctx .bad{background:var(--danger-soft);color:var(--danger)}.dv-ctx .caret{color:var(--danger)}`);
  const inp = textarea({ rows: 14, mono: true, value: '<?xml version="1.0"?>\n<note priority="high">\n  <to>Asha</to>\n  <from>Ben</from>\n  <heading>Reminder</heading>\n  <body>Standup moved to 10:30 &amp; bring the <b>slides</b></body>\n</note>' });
  const out = h('div', { class: 'tk-col' });
  async function run() {
    const s = inp.value;
    if (!s.trim()) return setChildren(out, h('div', { class: 'tk-hint' }, 'Paste XML to check it.'));
    const v = await validateXml(s);
    if (!v.ok) {
      const lines = s.split('\n');
      const from = Math.max(0, v.line - 3);
      const to = Math.min(lines.length, v.line + 2);
      const ctxLines: HTMLElement[] = [];
      for (let i = from; i < to; i++) {
        ctxLines.push(h('div', { class: i === v.line - 1 ? 'bad' : '' }, `${String(i + 1).padStart(4)} | ${lines[i]}`));
        if (i === v.line - 1) ctxLines.push(h('div', { class: 'caret' }, `       ${' '.repeat(Math.max(0, v.col - 1))}^`));
      }
      setChildren(out, notice(h('div', null, h('strong', null, `Not well-formed: line ${v.line}, column ${v.col}. `), v.msg, h('span', { class: 'tk-hint' }, ` (${v.code})`)), 'error'), h('div', { class: 'dv-ctx' }, ctxLines));
      return;
    }
    const toks = xmlTokens(s);
    let depth = 0;
    let maxDepth = 0;
    let elements = 0;
    let attrs = 0;
    const ns = new Set<string>();
    let rootName = '';
    for (const t of toks) {
      if (t.t === 'open' || t.t === 'self') {
        elements++;
        if (!rootName) rootName = t.name ?? '';
        const a = t.v.match(/\s[^\s=/>]+\s*=/g) ?? [];
        attrs += a.length;
        for (const m of t.v.matchAll(/xmlns(?::([\w.-]+))?\s*=\s*["']([^"']*)["']/g)) ns.add(m[1] ? `${m[1]} → ${m[2]}` : `default → ${m[2]}`);
        if (t.t === 'open') {
          depth++;
          maxDepth = Math.max(maxDepth, depth);
        } else maxDepth = Math.max(maxDepth, depth + 1);
      } else if (t.t === 'close') depth--;
    }
    setChildren(
      out,
      notice('Well-formed XML. Every tag is properly nested and closed, attributes are quoted and there is a single root element.', 'success'),
      statGrid([
        { label: 'Root element', value: rootName || '—' },
        { label: 'Elements', value: elements },
        { label: 'Attributes', value: attrs },
        { label: 'Max depth', value: maxDepth },
        { label: 'Comments', value: toks.filter((t) => t.t === 'comment').length },
        { label: 'Namespaces', value: ns.size },
      ]),
      ns.size ? h('div', { class: 'tk-hint' }, 'Namespaces: ' + [...ns].join(' · ')) : null,
    );
  }
  inp.addEventListener('input', debounce(() => void run(), 200));
  const fi = h('input', { type: 'file', accept: '.xml,.svg,.xsd,.xsl,.rss,.plist,.config,text/*,application/xml', style: 'display:none' });
  fi.addEventListener('change', async () => {
    const f = fi.files?.[0];
    if (f) {
      inp.value = await readText(f);
      void run();
    }
    fi.value = '';
  });
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((t) => { inp.value = t; void run(); });
  root.append(
    stack(
      panel(
        {
          title: 'XML',
          actions: [
            button('Broken example', { size: 'sm', variant: 'ghost', onClick: () => { inp.value = '<order id="7">\n  <item qty=2>Pen</item>\n  <note>Fish & chips</note>\n</orders>'; void run(); } }),
            fi,
            button('Open', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: () => fi.click() }),
          ],
        },
        inp,
      ),
      panel('Result', out, h('p', { class: 'tk-hint', style: 'margin:10px 0 0' }, 'Checks well-formedness (syntax). Validation against a DTD or XSD schema is not performed.')),
    ),
  );
  void run();
};

export default tools({
  'yaml-formatter': yamlMain,
  'xml-formatter': xmlFormatter,
  'xml-validator': xmlValidator,
});
