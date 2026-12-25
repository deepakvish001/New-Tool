import type { ToolModuleDefault, ToolMount } from '../types';
import { textTool } from '../../lib/factories';
import { h, copyButton, downloadButton, downloadBlob, button, notice, panel, setChildren, stack, textarea, createCanvas, canvasToBlob } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { styles } from './_web-common';

// ---------------------------------------------------------------------------
// Banner font: 5 rows, own design. "#" = filled.
// ---------------------------------------------------------------------------
const FONT: Record<string, string> = {
  A: '.##./#..#/####/#..#/#..#', B: '###./#..#/###./#..#/###.', C: '.###/#.../#.../#.../.###', D: '###./#..#/#..#/#..#/###.', E: '####/#.../###./#.../####', F: '####/#.../###./#.../#...',
  G: '.###/#.../#.##/#..#/.###', H: '#..#/#..#/####/#..#/#..#', I: '###/.#./.#./.#./###', J: '..##/...#/...#/#..#/.##.', K: '#..#/#.#./##../#.#./#..#', L: '#.../#.../#.../#.../####',
  M: '#...#/##.##/#.#.#/#...#/#...#', N: '#...#/##..#/#.#.#/#..##/#...#', O: '.##./#..#/#..#/#..#/.##.', P: '###./#..#/###./#.../#...', Q: '.##../#..#./#..#./#.##./.####', R: '###./#..#/###./#.#./#..#',
  S: '.###/#.../.##./...#/###.', T: '#####/..#../..#../..#../..#..', U: '#..#/#..#/#..#/#..#/.##.', V: '#...#/#...#/#...#/.#.#./..#..', W: '#...#/#...#/#.#.#/##.##/#...#', X: '#...#/.#.#./..#../.#.#./#...#', Y: '#...#/.#.#./..#../..#../..#..', Z: '####/...#/.##./#.../####',
  '0': '.##./#..#/#..#/#..#/.##.', '1': '.#./##./.#./.#./###', '2': '###./...#/.##./#.../####', '3': '###./...#/.##./...#/###.', '4': '#..#/#..#/####/...#/...#', '5': '####/#.../###./...#/###.', '6': '.##./#.../###./#..#/.##.', '7': '####/...#/..#./.#../.#..', '8': '.##./#..#/.##./#..#/.##.', '9': '.##./#..#/.###/...#/.##.',
  ' ': '../../../../..', '.': './././.' + '/#', ',': '../../../.#/#.', '!': '#/#/#/./#', '?': '###./...#/.##./..../.#..', ':': './#/./#/.', ';': '../.#/../.#/#.', '-': '.../.../###/.../...', _: '..../..../..../..../####', '+': '.../.#./###/.#./...', '=': '.../###/.../###/...', '/': '...#/..#./..#./.#../#...', '\\': '#.../.#../.#../..#./...#',
  '(': '.#/#./#./#./.#', ')': '#./.#/.#/.#/#.', '[': '##/#./#./#./##', ']': '##/.#/.#/.#/##', '#': '.#.#./#####/.#.#./#####/.#.#.', '@': '.###./#.#.#/#.###/#..../.###.', '&': '.##../#..#./.##.#/#..#./.##.#', '%': '#...#/...#./..#../.#.../#...#', '*': '#.#/.#./#.#/.../...', "'": '#/#/././.', '"': '#.#/#.#/.../.../...', '<': '..#/.#./#../.#./..#', '>': '#../.#./..#/.#./#..', $: '.####/#.#../.###./..#.#/####.', '^': '.#./#.#/.../.../...', '|': '#/#/#/#/#', '~': '...../.##.#/#.##./...../.....',
  '♥': '.#.#./#####/#####/.###./..#..', '€': '.###/#.../###./#.../.###',
};
type Grid = { on: boolean; ch: string }[][];
function layout(line: string, gap: number, missing: Set<string>): Grid {
  const rows: Grid = [[], [], [], [], []];
  const chars = [...line.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()];
  chars.forEach((c, i) => {
    if (!FONT[c]) missing.add(c);
    const glyph = (FONT[c] ?? FONT['?']).split('/');
    rows.forEach((r, y) => {
      for (const p of glyph[y]) r.push({ on: p === '#', ch: c });
      if (i < chars.length - 1) for (let k = 0; k < gap; k++) r.push({ on: false, ch: ' ' });
    });
  });
  return rows;
}
const BOX = [' ', '╵', '╶', '└', '╷', '│', '┌', '├', '╴', '┘', '─', '┴', '┐', '┤', '┬', '┼'];
function draw(g: Grid, style: string, ch: string): string[] {
  const W = g[0].length, H = g.length;
  const on = (x: number, y: number) => y >= 0 && y < H && x >= 0 && x < W && g[y][x].on;
  switch (style) {
    case 'char': return g.map((r) => r.map((p) => (p.on ? ch : ' ')).join(''));
    case 'letters': return g.map((r) => r.map((p) => (p.on ? p.ch : ' ')).join(''));
    case 'slant': return g.map((r, y) => ' '.repeat(H - 1 - y) + r.map((p) => (p.on ? '//' : '  ')).join(''));
    case 'half': {
      const out: string[] = [];
      for (let y = 0; y < H; y += 2) out.push(Array.from({ length: W }, (_, x) => [' ', '▀', '▄', '█'][(on(x, y) ? 1 : 0) + (on(x, y + 1) ? 2 : 0)]).join(''));
      return out;
    }
    case 'shadow': return Array.from({ length: H + 1 }, (_, y) => Array.from({ length: W * 2 + 1 }, (_, x) => (on(x >> 1, y) ? '█' : x > 0 && on((x - 1) >> 1, y - 1) ? '░' : ' ')).join(''));
    case 'outline': {
      const out: string[] = [];
      for (let y = 0; y <= H; y++) {
        let s = '';
        for (let x = 0; x <= W; x++) {
          const a = on(x - 1, y - 1), b = on(x, y - 1), c = on(x - 1, y), d = on(x, y);
          const up = a !== b, right = b !== d, down = c !== d, left = a !== c;
          s += BOX[(up ? 1 : 0) + (right ? 2 : 0) + (down ? 4 : 0) + (left ? 8 : 0)] + (x < W ? (right ? '─' : ' ') : '');
        }
        out.push(s);
      }
      return out;
    }
    default: return g.map((r) => r.map((p) => (p.on ? '██' : '  ')).join(''));
  }
}
const COMMENT: Record<string, (l: string[]) => string[]> = {
  none: (l) => l, slash: (l) => l.map((x) => ('// ' + x).trimEnd()), hash: (l) => l.map((x) => ('# ' + x).trimEnd()), dash: (l) => l.map((x) => ('-- ' + x).trimEnd()),
  block: (l) => ['/*', ...l.map((x) => (' * ' + x).trimEnd()), ' */'], html: (l) => ['<!--', ...l, '-->'],
};
const COMMENT_OPTS = [{ value: 'none', label: 'None' }, { value: 'slash', label: '// JavaScript, C, Go' }, { value: 'hash', label: '# Shell, Python, YAML' }, { value: 'dash', label: '-- SQL, Lua' }, { value: 'block', label: '/* Block */' }, { value: 'html', label: '<!-- HTML -->' }];
const banner: ToolMount = (root) => {
  styles();
  const out = h('pre', { class: 'wb-pre', style: 'line-height:1.15', 'aria-label': 'Banner' });
  const msg = h('div');
  let text = '';
  const run = () => {
    const o = opts.values;
    const missing = new Set<string>();
    const src = inp.value.slice(0, 400).split('\n');
    const ch = [...String(o.ch)][0] ?? '#';
    const blocks = src.map((l) => draw(layout(l, o.gap, missing), o.style, ch));
    const width = Math.max(0, ...blocks.flat().map((x) => x.length));
    const lines = blocks.flatMap((b, i) => {
      const w = Math.max(0, ...b.map((x) => x.length));
      const pad = o.align === 'center' ? Math.floor((width - w) / 2) : o.align === 'right' ? width - w : 0;
      return [...(i ? [''] : []), ...b.map((x) => (' '.repeat(pad) + x).trimEnd())];
    });
    text = COMMENT[o.comment](lines).join('\n');
    out.textContent = text;
    setChildren(msg, missing.size ? notice(`No glyph for: ${[...missing].join(' ')}. A question mark is shown instead.`, 'warn') : null, width > 100 ? notice(`The banner is ${width} characters wide. Terminals are often 80 wide: break it into two lines or use the compact style.`, 'info') : null);
  };
  const inp = textarea({ rows: 2, value: 'TULOZA', placeholder: 'Type a word', onInput: () => run(), attrs: { 'aria-label': 'Banner text' } });
  inp.style.minHeight = '0';
  const opts = renderOptions([
    { key: 'style', label: 'Style', type: 'select', default: 'shadow', options: [{ value: 'solid', label: 'Solid blocks' }, { value: 'shadow', label: 'Blocks with shadow' }, { value: 'outline', label: 'Outline' }, { value: 'half', label: 'Compact (3 lines)' }, { value: 'char', label: 'Your character' }, { value: 'letters', label: 'Made of its own letters' }, { value: 'slant', label: 'Slanted' }] },
    { key: 'ch', label: 'Character', type: 'text', default: '#', width: 'sm', showIf: (v) => v.style === 'char' },
    { key: 'gap', label: 'Letter spacing', type: 'range', min: 1, max: 4, default: 1 },
    { key: 'align', label: 'Align lines', type: 'segmented', options: ['left', 'center', 'right'], default: 'left' },
    { key: 'comment', label: 'Comment style', type: 'select', options: COMMENT_OPTS, default: 'none' },
  ], () => run());
  const png = async () => {
    const lines = text.split('\n'), fs = 24;
    const c = createCanvas(10, 10), g = c.getContext('2d')!;
    const font = `${fs}px ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace`;
    g.font = font;
    const cw = g.measureText('█').width;
    c.width = Math.ceil(Math.max(...lines.map((l) => l.length)) * cw + 48);
    c.height = Math.ceil(lines.length * fs * 1.15 + 48);
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, c.width, c.height);
    g.font = font;
    g.fillStyle = '#f8fafc';
    g.textBaseline = 'top';
    lines.forEach((l, i) => g.fillText(l, 24, 24 + i * fs * 1.15));
    downloadBlob(await canvasToBlob(c), 'ascii-banner.png');
  };
  root.append(stack(panel('Text', inp, h('div', { style: 'margin-top:12px' }, opts.el)), panel({ title: 'Banner', actions: [copyButton(() => text), downloadButton('TXT', () => text, 'ascii-banner.txt'), button('PNG', { icon: 'download', size: 'sm', onClick: () => void png() })] }, out, msg)));
  run();
};

// ---------------------------------------------------------------------------
// Boxes
// ---------------------------------------------------------------------------
/** Columns a string takes in a terminal (wide CJK and emoji count as 2). */
export function cols(s: string): number {
  let n = 0;
  for (const { segment: c } of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)) {
    const p = c.codePointAt(0)!;
    if (p < 32 || p === 0x200b) continue;
    n += /\p{Emoji_Presentation}|\ufe0f/u.test(c) || (p >= 0x1100 && p <= 0x115f) || (p >= 0x2e80 && p <= 0xa4cf) || (p >= 0xac00 && p <= 0xd7a3) || (p >= 0xf900 && p <= 0xfaff) || (p >= 0xff00 && p <= 0xff60) || (p >= 0x20000 && p <= 0x3fffd) ? 2 : 1;
  }
  return n;
}
// top-left, top, top-right, left, right, bottom-left, bottom, bottom-right, divider-left, divider, divider-right
const BOXES: Record<string, string> = { single: '┌─┐││└─┘├─┤', rounded: '╭─╮││╰─╯├─┤', double: '╔═╗║║╚═╝╠═╣', bold: '┏━┓┃┃┗━┛┣━┫', ascii: '+-+||+-++-+', stars: '***********', hash: '###########', dots: '...::......', dashed: '┌╌┐╎╎└╌┘├╌┤' };
const wrapText = (line: string, w: number) => {
  if (cols(line) <= w) return [line];
  const out: string[] = [];
  let cur = '';
  for (let word of line.split(' ')) {
    while (cols(word) > w) {
      if (cur) { out.push(cur); cur = ''; }
      let k = 0, part = '';
      const cs = [...word];
      while (k < cs.length && cols(part + cs[k]) <= w) part += cs[k++];
      if (!part) part = cs[k++] ?? '';
      out.push(part);
      word = cs.slice(k).join('');
    }
    if (cur && cols(cur + ' ' + word) > w) { out.push(cur); cur = word; }
    else cur = cur ? cur + ' ' + word : word;
  }
  out.push(cur);
  return out;
};
const box = textTool({
  mono: true, inputLabel: 'Text', outputLabel: 'Box', downloadName: 'ascii-box.txt',
  initial: 'Deploy checklist\n---\n1. Run the tests\n2. Update the changelog\n3. Tag the release', sample: 'Hello, world!',
  options: [
    { key: 'style', label: 'Border', type: 'select', default: 'rounded', options: [{ value: 'single', label: 'Single ┌─┐' }, { value: 'rounded', label: 'Rounded ╭─╮' }, { value: 'double', label: 'Double ╔═╗' }, { value: 'bold', label: 'Bold ┏━┓' }, { value: 'dashed', label: 'Dashed ┌╌┐' }, { value: 'ascii', label: 'ASCII +-+' }, { value: 'stars', label: 'Stars ***' }, { value: 'hash', label: 'Hashes ###' }, { value: 'dots', label: 'Dots .:' }] },
    { key: 'title', label: 'Title (optional)', type: 'text', default: '' },
    { key: 'align', label: 'Align', type: 'segmented', options: ['left', 'center', 'right'], default: 'left' },
    { key: 'pad', label: 'Side padding', type: 'range', min: 0, max: 8, default: 2 },
    { key: 'vpad', label: 'Top and bottom padding', type: 'range', min: 0, max: 3, default: 0 },
    { key: 'width', label: 'Wrap text at (characters)', type: 'number', min: 5, max: 200, placeholder: 'No wrap' },
    { key: 'comment', label: 'Comment style', type: 'select', options: COMMENT_OPTS, default: 'none' },
  ],
  transform: (s, o) => {
    const b = [...BOXES[o.style]];
    const max = Number.isFinite(o.width) ? Math.max(5, Math.floor(o.width)) : Infinity;
    const rows = s.replace(/\t/g, '    ').replace(/\r/g, '').split('\n').flatMap((l) => (/^\s*-{3,}\s*$/.test(l) ? ['\u0000'] : wrapText(l.trimEnd(), max)));
    const title = String(o.title).trim();
    const w = Math.max(...rows.map((r) => (r === '\u0000' ? 0 : cols(r))), title ? cols(title) + 4 - o.pad * 2 : 0, 1);
    const inner = w + o.pad * 2;
    const p = ' '.repeat(o.pad);
    const line = (t: string) => {
      const gap = w - cols(t), left = o.align === 'center' ? Math.floor(gap / 2) : o.align === 'right' ? gap : 0;
      return b[3] + p + ' '.repeat(left) + t + ' '.repeat(gap - left) + p + b[4];
    };
    const top = title ? b[0] + b[1] + ` ${title} ` + b[1].repeat(Math.max(0, inner - cols(title) - 3)) + b[2] : b[0] + b[1].repeat(inner) + b[2];
    const blank = Array.from({ length: o.vpad }, () => line(''));
    return COMMENT[o.comment]([top, ...blank, ...rows.map((r) => (r === '\u0000' ? b[8] + b[9].repeat(inner) + b[10] : line(r))), ...blank, b[5] + b[6].repeat(inner) + b[7]]).join('\n');
  },
});

// ---------------------------------------------------------------------------
// Trees
// ---------------------------------------------------------------------------
type Node = { name: string; note: string; kids: Node[] };
const CH: Record<string, [string, string, string, string]> = { line: ['├── ', '└── ', '│   ', '    '], round: ['├── ', '╰── ', '│   ', '    '], short: ['├─ ', '└─ ', '│  ', '   '], ascii: ['|-- ', '`-- ', '|   ', '    '], plus: ['+-- ', '\\-- ', '|   ', '    '] };
function parseTree(s: string, mode: string): Node[] {
  const rows = s.replace(/\r/g, '').split('\n').filter((l) => l.trim());
  const split = (t: string) => {
    const m = /^(.*?)\s+(#\s.*)$/.exec(t);
    return m ? { name: m[1], note: m[2] } : { name: t, note: '' };
  };
  const root: Node = { name: '', note: '', kids: [] };
  const paths = mode === 'paths' || (mode === 'auto' && rows.every((r) => !/^\s/.test(r)) && rows.some((r) => /[\\/]./.test(r.trim())));
  if (paths) {
    for (const r of rows) {
      const { name, note } = split(r.trim());
      const dir = /[\\/]$/.test(name);
      const parts = name.replace(/^\.?[\\/]/, '').split(/[\\/]+/).filter(Boolean);
      let cur = root;
      parts.forEach((p, i) => {
        const label = p + (i < parts.length - 1 || dir ? '/' : '');
        let k = cur.kids.find((x) => x.name.replace(/\/$/, '') === p);
        if (!k) cur.kids.push((k = { name: label, note: '', kids: [] }));
        else if (label.endsWith('/')) k.name = label;
        if (i === parts.length - 1 && note) k.note = note;
        cur = k;
      });
    }
  } else {
    const st: { ind: number; n: Node }[] = [{ ind: -1, n: root }];
    for (const r of rows) {
      const lead = /^[ \t]*/.exec(r)![0].replace(/\t/g, '    ').length;
      const n: Node = { ...split(r.trim().replace(/^[-*•]\s+/, '')), kids: [] };
      while (st[st.length - 1].ind >= lead) st.pop();
      st[st.length - 1].n.kids.push(n);
      st.push({ ind: lead, n });
    }
  }
  return root.kids;
}
const tree = textTool({
  mono: true, inputLabel: 'Indented list or file paths', outputLabel: 'Tree', downloadName: 'tree.txt',
  initial: 'my-app/\n  src/\n    components/\n      Button.tsx\n      Card.tsx\n    index.ts  # entry point\n  public/\n    favicon.svg\n  package.json\n  README.md',
  sample: 'src/index.ts\nsrc/lib/dates.ts\nsrc/lib/money.ts\ntests/dates.test.ts\npackage.json',
  options: [
    { key: 'mode', label: 'Input', type: 'select', options: [{ value: 'auto', label: 'Detect' }, { value: 'indent', label: 'Indented list' }, { value: 'paths', label: 'File paths' }], default: 'auto' },
    { key: 'style', label: 'Lines', type: 'select', options: [{ value: 'line', label: '├── └──' }, { value: 'round', label: '├── ╰──' }, { value: 'short', label: '├─ └─' }, { value: 'ascii', label: '|-- `--' }, { value: 'plus', label: '+-- \\--' }], default: 'line' },
    { key: 'sort', label: 'Sort (folders first)', type: 'checkbox', default: false },
    { key: 'root', label: 'Root name', type: 'text', default: '', placeholder: 'project/' },
    { key: 'align', label: 'Line up # comments', type: 'checkbox', default: true },
  ],
  transform: (s, o) => {
    if (!s.trim()) return '';
    let kids = parseTree(s, o.mode);
    const c = CH[o.style];
    const sort = (l: Node[]) => {
      const dir = (n: Node) => (n.kids.length || n.name.endsWith('/') ? 0 : 1);
      l.sort((a, b) => dir(a) - dir(b) || a.name.localeCompare(b.name, undefined, { numeric: true }));
      l.forEach((n) => sort(n.kids));
    };
    if (o.sort) sort(kids);
    const out: [string, string][] = [];
    const root = String(o.root).trim();
    if (root) out.push([root, '']);
    else if (kids.length === 1) {
      out.push([kids[0].name, kids[0].note]);
      kids = kids[0].kids;
    } else out.push(['.', '']);
    const walk = (l: Node[], pre: string) => l.forEach((n, i) => {
      const last = i === l.length - 1;
      out.push([pre + (last ? c[1] : c[0]) + n.name, n.note]);
      walk(n.kids, pre + (last ? c[3] : c[2]));
    });
    walk(kids, '');
    const w = o.align ? Math.max(0, ...out.filter((x) => x[1]).map((x) => cols(x[0]))) : 0;
    return out.map(([a, n]) => (n ? a + ' '.repeat(Math.max(0, w - cols(a)) + 2) + n : a)).join('\n');
  },
  stats: (_, out) => [{ label: 'Lines', value: out ? out.split('\n').length : 0 }],
});

export default { 'ascii-banner': banner, 'ascii-box-generator': box, 'ascii-tree-generator': tree } satisfies ToolModuleDefault;
