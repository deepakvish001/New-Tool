/** Shared helpers for the "words" pack: an input + live result layout, highlighting and small text utilities. */
import type { ToolMount } from '../types';
import {
  h,
  stack,
  panel,
  button,
  textarea,
  notice,
  setChildren,
  debounce,
  readText,
  type Child,
} from '../../lib/ui';
import { renderOptions, type OptionSpec, type OptionValues } from '../../lib/options';

export const linesOf = (t: string): string[] => t.replace(/\r\n?/g, '\n').split('\n');

/** User-perceived characters, so emoji and accents stay in one piece. */
let segmenter: any;
export function graphemesOf(t: string): string[] {
  if (/^[\x20-\x7e\n\t]*$/.test(t)) return t.split('');
  const S = (Intl as any).Segmenter;
  if (!S) return [...t];
  segmenter ??= new S(undefined, { granularity: 'grapheme' });
  return [...segmenter.segment(t)].map((x: any) => x.segment as string);
}

export const stripMarks = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Uniform random integer in [0, n) from the browser's secure generator. */
export function randInt(n: number): number {
  if (n <= 1) return 0;
  const limit = Math.floor(0x100000000 / n) * n;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % n;
}

export const ACCEPT_TEXT = '.txt,.md,.csv,.tsv,.log,.json,.html,.xml,text/*';

export interface CheckToolConfig {
  /** Text shown on first load, so the result is visible immediately. */
  sample: string;
  options?: OptionSpec[];
  render: (text: string, opts: OptionValues) => Child;
  inputLabel?: string;
  outputLabel?: string;
  placeholder?: string;
  rows?: number;
  mono?: boolean;
  side?: boolean;
  empty?: string;
}

/** Text in, any custom result element out (live). */
export function checkTool(cfg: CheckToolConfig): ToolMount {
  return (root, ctx) => {
    const box = h('div', { class: 'tk-col' });
    const inp = textarea({ rows: cfg.rows ?? 8, mono: cfg.mono, value: cfg.sample, placeholder: cfg.placeholder ?? 'Type or paste text here' });
    const run = () => {
      try {
        setChildren(
          box,
          inp.value.trim() ? cfg.render(inp.value, opts?.values ?? {}) : notice(cfg.empty ?? 'Enter some text to see the result.', 'info'),
        );
      } catch (e: any) {
        setChildren(box, notice(e?.message ?? String(e), 'error'));
      }
    };
    const later = debounce(run, 120);
    const opts = cfg.options?.length ? renderOptions(cfg.options, later) : null;
    inp.addEventListener('input', later);
    const load = async (f: File) => {
      inp.value = await readText(f);
      run();
    };
    const fi = h('input', { type: 'file', accept: ACCEPT_TEXT, style: 'display:none' });
    fi.addEventListener('change', () => {
      const f = fi.files?.[0];
      if (f) void load(f);
      fi.value = '';
    });
    const actions = [
      button('Sample', { size: 'sm', variant: 'ghost', onClick: () => ((inp.value = cfg.sample), run()) }),
      fi,
      button('Open', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: () => fi.click() }),
      button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => ((inp.value = ''), run(), inp.focus()) }),
    ];
    const inPanel = panel({ title: cfg.inputLabel ?? 'Your text', actions }, inp);
    const outPanel = panel(cfg.outputLabel ?? 'Result', box);
    root.append(
      stack(
        opts ? panel('Options', opts.el) : null,
        ...(cfg.side ? [h('div', { class: 'tk-grid-2' }, inPanel, outPanel)] : [inPanel, outPanel]),
      ),
    );
    if (ctx.handoff.length) void load(ctx.handoff.splice(0)[0]);
    else run();
  };
}

export interface Mark {
  start: number;
  end: number;
  kind: 'accent' | 'warning' | 'danger' | 'success' | 'info';
  title?: string;
}

/** Text with highlighted ranges. Ranges must not overlap (later overlaps are skipped). */
export function highlight(text: string, marks: Mark[], mono = false): HTMLElement {
  const el = h('div', {
    style: `white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.7;padding:14px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface-2);max-height:420px;overflow:auto;${mono ? 'font-family:var(--mono);font-size:13px' : ''}`,
  });
  let pos = 0;
  for (const m of [...marks].sort((a, b) => a.start - b.start || b.end - a.end)) {
    if (m.start < pos || m.end <= m.start) continue;
    el.append(text.slice(pos, m.start));
    el.append(
      h(
        'mark',
        {
          title: m.title,
          style: `background:var(--${m.kind === 'accent' ? 'accent-soft-2' : m.kind + '-soft'});color:var(--text);border-bottom:2px solid var(--${m.kind});border-radius:3px;padding:0 1px`,
        },
        text.slice(m.start, m.end),
      ),
    );
    pos = m.end;
  }
  el.append(text.slice(pos));
  return el;
}

/** A labelled horizontal bar (share 0..1). */
export function bar(label: string, share: number, value: string): HTMLElement {
  return h(
    'div',
    { style: 'display:grid;grid-template-columns:minmax(28px,auto) 1fr auto;gap:10px;align-items:center;font-size:14px' },
    h('span', { style: 'font-weight:600' }, label),
    h(
      'div',
      { style: 'height:10px;border-radius:6px;background:var(--surface-3);overflow:hidden' },
      h('div', { style: `height:100%;border-radius:6px;background:var(--accent);width:${Math.max(0, Math.min(100, share * 100)).toFixed(1)}%` }),
    ),
    h('span', { style: 'color:var(--text-2);font-variant-numeric:tabular-nums' }, value),
  );
}

const ABBR = /(?:^|[\s("'“‘])(?:Rs|Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|Rev|Gen|Col|Lt|Sgt|Capt|Hon|Gov|Sen|Rep|vs|etc|approx|dept|est|fig|vol|pp|ed|al|Inc|Ltd|Co|Corp|Pvt|Mt|Ave|Blvd|Rd|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|e\.g|i\.e|a\.m|p\.m|U\.S|U\.K|Ph\.D|M\.D|[A-Z])\.$/;
const NUM_ABBR = /(?:^|[\s(])(?:Nos?|pp?|Ch|Sec|Art)\.$/i;

export interface Span {
  start: number;
  end: number;
  text: string;
}
/** Sentence ranges. Handles common abbreviations, initials, decimals, ellipses and closing quotes. */
export function sentenceSpans(t: string): Span[] {
  const out: Span[] = [];
  let start = 0;
  const push = (end: number) => {
    const raw = t.slice(start, end);
    const lead = raw.length - raw.trimStart().length;
    const body = raw.trim();
    if (/[\p{L}\p{N}]/u.test(body)) out.push({ start: start + lead, end: start + lead + body.length, text: body });
    start = end;
  };
  const re = /[.!?…]+["'”’)\]]*(?=\s|$)|[।。！？]+|\n[ \t]*\n+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t))) {
    const end = m.index + m[0].length;
    if (m[0][0] === '.' && m[0].length === 1) {
      if (ABBR.test(t.slice(start, end))) {
        // "at 5 p.m. The" may end a sentence, but a wrong merge is less harmful than "Dr." on its own.
        const next = t.slice(end).trimStart()[0] ?? '';
        if (next) continue;
      }
      if (/^\s*\p{Ll}/u.test(t.slice(end, end + 6))) continue;
      if (/^\s*\d/.test(t.slice(end, end + 6)) && NUM_ABBR.test(t.slice(start, end))) continue; // "No. 5"
      if (/^\s*\d+\.$/.test(t.slice(start, end))) continue; // "1." list number
    }
    if (m[0][0] === '…' || /^\.\.+$/.test(m[0])) if (/^\s*[a-z]/.test(t.slice(end, end + 6))) continue;
    push(end);
  }
  push(t.length);
  return out;
}
