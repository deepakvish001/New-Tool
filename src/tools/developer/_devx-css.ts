// Tiny CSS reader shared by the CSS converters and the JSX converter.
export interface Decl {
  prop: string;
  value: string;
  important: boolean;
}
export interface Rule {
  selector: string;
  /** Enclosing at-rules, outermost first, e.g. "@media (min-width: 640px)". */
  at: string[];
  decls: Decl[];
}

/** Split on a separator, ignoring quotes and brackets. */
export function splitTop(s: string, sep: string | RegExp): string[] {
  const out: string[] = [];
  let depth = 0;
  let quote = '';
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quote) {
      cur += c;
      if (c === '\\' && i + 1 < s.length) cur += s[++i];
      else if (c === quote) quote = '';
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    if (c === '(' || c === '[') depth++;
    if (c === ')' || c === ']') depth = Math.max(0, depth - 1);
    if (!depth && (typeof sep === 'string' ? c === sep : sep.test(c))) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out;
}

const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, ' ');

export function parseDecls(body: string): Decl[] {
  return splitTop(strip(body), ';').flatMap((d) => {
    const at = d.indexOf(':');
    if (at < 1) return [];
    const prop = d.slice(0, at).trim();
    let value = d.slice(at + 1).trim().replace(/\s+/g, ' ');
    if (!prop || !value) return [];
    const important = /!\s*important$/i.test(value);
    if (important) value = value.replace(/\s*!\s*important$/i, '');
    return [{ prop: prop.startsWith('--') ? prop : prop.toLowerCase(), value, important }];
  });
}

/** Parse CSS rules. Plain declarations without a selector give one rule with an empty selector. */
export function parseCss(input: string): Rule[] {
  const css = strip(input);
  if (!css.includes('{')) {
    if (css.includes('}')) throw new Error('There is a closing "}" without an opening "{".');
    const decls = parseDecls(css);
    return decls.length ? [{ selector: '', at: [], decls }] : [];
  }
  const rules: Rule[] = [];
  let i = 0;
  const block = (at: string[], sel: string, top: boolean, depth: number) => {
    if (depth > 50) throw new Error('This CSS is nested too deeply.');
    let buf = '';
    let own = '';
    let quote = '';
    let paren = 0;
    const slot = sel ? rules.push({ selector: sel, at, decls: [] }) - 1 : -1;
    for (; i < css.length; i++) {
      const c = css[i];
      if (quote) {
        buf += c;
        if (c === '\\' && i + 1 < css.length) buf += css[++i];
        else if (c === quote) quote = '';
        continue;
      }
      if (c === '"' || c === "'") quote = c;
      if (c === '(') paren++;
      if (c === ')') paren = Math.max(0, paren - 1);
      if (c === ';' && !paren) {
        own += buf + ';';
        buf = '';
      } else if (c === '{') {
        i++;
        const head = buf.trim().replace(/\s+/g, ' ');
        buf = '';
        if (/^@(media|supports|layer|container|scope)/i.test(head)) block([...at, head], sel, false, depth + 1);
        else if (head[0] === '@') block([...at, head], head, false, depth + 1);
        else {
          const full = !sel || sel[0] === '@' ? head : head.includes('&') ? head.replace(/&/g, sel) : `${sel} ${head}`;
          block(at, full, false, depth + 1);
        }
      } else if (c === '}') {
        if (top) throw new Error('There is an extra "}" in the CSS.');
        own += buf;
        if (slot >= 0) rules[slot].decls = parseDecls(own);
        return;
      } else buf += c;
    }
    if (!top) throw new Error(`The block "${sel || at[at.length - 1]}" is missing its closing "}".`);
  };
  block([], '', true, 0);
  return rules.filter((r) => r.decls.length);
}

const UNITLESS = new Set('animation-iteration-count aspect-ratio border-image-outset border-image-slice border-image-width column-count columns fill-opacity flex flex-grow flex-shrink flood-opacity font-weight grid-area grid-column grid-column-end grid-column-start grid-row grid-row-end grid-row-start line-clamp -webkit-line-clamp line-height opacity order orphans scale stop-opacity stroke-dashoffset stroke-miterlimit stroke-opacity tab-size widows z-index zoom'.split(' '));

export const camelProp = (p: string) => (p.startsWith('--') ? p : p.replace(/^-ms-/, 'ms-').replace(/-([a-z])/g, (_, c) => c.toUpperCase()));

/** Value for a React style object: numbers where React keeps the meaning. */
export function styleValue(d: Decl, px: boolean): string | number {
  if (d.prop.startsWith('--')) return d.value;
  if (/^-?(\d+\.?\d*|\.\d+)$/.test(d.value) && (UNITLESS.has(d.prop) || Number(d.value) === 0)) return Number(d.value);
  if (px && !UNITLESS.has(d.prop) && /^-?(\d+\.?\d*|\.\d+)px$/.test(d.value)) return parseFloat(d.value);
  return d.value;
}
export const jsStr = (s: string, q = "'") => q + s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\r/g, '\\r').split(q).join('\\' + q) + q;
export const jsKey = (k: string, q = "'") => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : jsStr(k, q));
