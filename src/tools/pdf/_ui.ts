/** Small UI helpers shared by the PDF tools. */
import {
  h,
  button,
  input,
  notice,
  panel,
  setChildren,
  downloadBlob,
  downloadZip,
  formatBytes,
  icon,
  busy,
  row,
  statGrid,
  type Stat,
  type Child,
} from '../../lib/ui';

export const PDF_ACCEPT = '.pdf,application/pdf';

// ---------------------------------------------------------------------------
// Modal dialog
// ---------------------------------------------------------------------------
const DIALOG_CSS = `
.pdfx-dialog{border:1px solid var(--border);border-radius:var(--radius-lg);background:var(--surface);color:var(--text);padding:0;max-width:min(440px,calc(100vw - 32px));width:100%;box-shadow:var(--shadow-lg)}
.pdfx-dialog::backdrop{background:rgba(10,10,20,.45)}
.pdfx-dialog form{display:flex;flex-direction:column;gap:12px;padding:20px}
.pdfx-dialog h3{margin:0;font-size:1.05rem}
.pdfx-dialog p{margin:0;color:var(--text-2);font-size:.9rem}
`;
export function injectCss(id: string, css: string) {
  if (document.getElementById(id)) return;
  document.head.append(h('style', { id }, css));
}

/** Ask for a password. Resolves null when cancelled. */
export function askPassword(fileName: string, wrong = false): Promise<string | null> {
  injectCss('pdfx-dialog-css', DIALOG_CSS);
  return new Promise((resolve) => {
    const pw = input({ type: 'password', placeholder: 'Password', attrs: { autocomplete: 'off', 'aria-label': 'Password' } });
    const show = h('input', { type: 'checkbox' });
    show.addEventListener('change', () => (pw.type = show.checked ? 'text' : 'password'));
    const dlg = h('dialog', { class: 'pdfx-dialog', 'aria-label': 'Password required' });
    let done = false;
    const finish = (v: string | null) => {
      if (done) return;
      done = true;
      dlg.close();
      dlg.remove();
      resolve(v);
    };
    const form = h(
      'form',
      {
        method: 'dialog',
        onSubmit: (e: Event) => {
          e.preventDefault();
          finish(pw.value);
        },
      },
      h('h3', null, icon('lock'), ' Password required'),
      h('p', null, h('strong', null, fileName), h('br'), 'This file is protected. Enter its password to open it. The password never leaves your device.'),
      wrong ? notice('That password is not correct. Try again.', 'error') : null,
      pw,
      h('label', { class: 'tk-check' }, show, h('span', null, 'Show password')),
      row(
        button('Cancel', { variant: 'ghost', onClick: () => finish(null) }),
        h('button', { type: 'submit', class: 'tk-btn primary' }, 'Open'),
      ),
    );
    dlg.append(form);
    dlg.addEventListener('cancel', (e) => {
      e.preventDefault();
      finish(null);
    });
    document.body.append(dlg);
    dlg.showModal();
    pw.focus();
  });
}

// ---------------------------------------------------------------------------
// Page ranges
// ---------------------------------------------------------------------------
/**
 * Parse "1-3, 5, 8-, odd, even, last, 2-last, -4" into 0-based page indexes (in order, duplicates kept).
 * Throws a readable error for invalid input.
 */
export function parsePages(spec: string, count: number, o: { allowEmpty?: boolean; unique?: boolean } = {}): number[] {
  const s = spec.trim().toLowerCase();
  if (!s) {
    if (o.allowEmpty) return [];
    throw new Error('Enter the pages, for example 1-3, 5.');
  }
  const out: number[] = [];
  const num = (t: string) => {
    t = t.trim();
    if (t === 'last' || t === 'end' || t === 'n') return count;
    if (!/^\d+$/.test(t)) throw new Error(`"${t}" is not a page number.`);
    return Number(t);
  };
  for (const raw of s.split(/[,;\s]+/).filter(Boolean)) {
    if (raw === 'all') {
      for (let i = 0; i < count; i++) out.push(i);
      continue;
    }
    if (raw === 'odd' || raw === 'even') {
      for (let i = raw === 'odd' ? 0 : 1; i < count; i += 2) out.push(i);
      continue;
    }
    const m = /^(.*?)-(.*)$/.exec(raw);
    if (m) {
      const a = m[1] ? num(m[1]) : 1;
      const b = m[2] ? num(m[2]) : count;
      check(a, count, raw);
      check(b, count, raw);
      if (a <= b) for (let i = a; i <= b; i++) out.push(i - 1);
      else for (let i = a; i >= b; i--) out.push(i - 1);
    } else {
      const a = num(raw);
      check(a, count, raw);
      out.push(a - 1);
    }
  }
  if (o.unique) return [...new Set(out)];
  return out;
}
function check(p: number, count: number, raw: string) {
  if (p < 1 || p > count) throw new Error(`Page ${p} in "${raw}" is out of range (the PDF has ${count} page${count === 1 ? '' : 's'}).`);
}

/** Parse "1-3, 4-6, 7-" into groups (for split). */
export function parseGroups(spec: string, count: number): number[][] {
  const parts = spec
    .split(/[,;\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);
  if (!parts.length) throw new Error('Enter at least one range, for example 1-3, 4-10.');
  return parts.map((p) => parsePages(p, count));
}

/** Compact "1-3, 5, 7-9" from 0-based indexes. */
export function formatPages(idx: number[]): string {
  const s = [...new Set(idx)].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) {
    let j = i;
    while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++;
    parts.push(j > i ? `${s[i] + 1}-${s[j] + 1}` : `${s[i] + 1}`);
    i = j;
  }
  return parts.join(', ');
}

// ---------------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------------
export interface OutFile {
  name: string;
  blob: Blob;
}

/** Download list with per-file buttons and a ZIP button when there are several files. */
export function resultPanel(o: {
  files: OutFile[];
  message?: string;
  stats?: Stat[];
  zipName?: string;
  extra?: Child;
  title?: string;
}): HTMLElement {
  const rows = o.files.map((f) =>
    h(
      'div',
      { class: 'tk-file' },
      icon(/\.pdf$/i.test(f.name) ? 'file-text' : /\.(png|jpe?g|webp|gif|avif)$/i.test(f.name) ? 'file-image' : 'file'),
      h('span', { class: 'tk-file-name', title: f.name }, f.name),
      h('span', { class: 'tk-file-size' }, formatBytes(f.blob.size)),
      button('Download', {
        size: 'sm',
        variant: o.files.length === 1 ? 'primary' : 'secondary',
        icon: 'download',
        onClick: () => downloadBlob(f.blob, f.name),
      }),
    ),
  );
  const zip =
    o.files.length > 1
      ? button(`Download all (${o.files.length}) as ZIP`, {
          variant: 'primary',
          icon: 'file-archive',
          onClick: (e) =>
            busy(e.currentTarget as HTMLButtonElement, () =>
              downloadZip(
                o.files.map((f) => ({ name: f.name, data: f.blob })),
                o.zipName ?? 'files.zip',
              ),
            ),
        })
      : null;
  return h(
    'div',
    { class: 'tk-col pdfx-result' },
    o.message ? notice(o.message, 'success') : null,
    o.stats?.length ? statGrid(o.stats) : null,
    panel(
      { title: o.title ?? (o.files.length > 1 ? `${o.files.length} files ready` : 'Your file is ready'), actions: zip ? [zip] : [] },
      h('div', { class: 'tk-files', style: o.files.length > 8 ? 'max-height:360px;overflow:auto' : '' }, rows),
    ),
    o.extra ?? null,
  );
}

export function sizeChange(before: number, after: number): Stat[] {
  const pct = before ? ((before - after) / before) * 100 : 0;
  return [
    { label: 'Original size', value: formatBytes(before) },
    { label: 'New size', value: formatBytes(after) },
    {
      label: pct >= 0 ? 'Saved' : 'Grew by',
      value: `${Math.abs(pct).toFixed(1)}%`,
      hint: pct >= 0 ? formatBytes(before - after) : formatBytes(after - before),
    },
  ];
}

/** Show an error notice inside a container. */
export function showError(el: HTMLElement, e: any) {
  console.warn(e);
  setChildren(el, notice(e?.message ?? String(e), 'error'));
}

/** "report.pdf" + "-merged" -> "report-merged.pdf" */
export function outName(base: string, suffix: string, ext = 'pdf') {
  const b = base.replace(/\.pdf$/i, '') || 'document';
  return `${b}${suffix}.${ext}`;
}

/** Inline "chip" list summary for files. */
export function fileChip(name: string, detail: string): HTMLElement {
  return h(
    'div',
    { class: 'tk-file' },
    icon('file-text'),
    h('span', { class: 'tk-file-name', title: name }, name),
    h('span', { class: 'tk-file-size' }, detail),
  );
}

export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** Paper sizes in PDF points. */
export const PAPER: Record<string, [number, number]> = {
  A3: [841.89, 1190.55],
  A4: [595.28, 841.89],
  A5: [419.53, 595.28],
  A6: [297.64, 419.53],
  B5: [498.9, 708.66],
  Letter: [612, 792],
  Legal: [612, 1008],
  Tabloid: [792, 1224],
  Executive: [521.86, 756],
};
export const mmToPt = (mm: number) => (mm * 72) / 25.4;
export const ptToMm = (pt: number) => (pt * 25.4) / 72;

/** Name the closest standard paper size for a page (in points). */
export function paperName(w: number, hgt: number): string {
  const [a, b] = w < hgt ? [w, hgt] : [hgt, w];
  for (const [name, [pw, ph]] of Object.entries(PAPER)) {
    if (Math.abs(a - pw) < 3 && Math.abs(b - ph) < 3) return name;
  }
  return 'Custom';
}

export const paperOptions = () =>
  Object.entries(PAPER).map(([k, [w, hh]]) => ({ value: k, label: `${k} (${Math.round(ptToMm(w))} × ${Math.round(ptToMm(hh))} mm)` }));

/**
 * Like field() but uses a <div> instead of <label>, for composite controls (segmented buttons, rows)
 * where a wrapping <label> would forward clicks to the first button.
 */
export function group(labelText: string, control: Child, hint?: string): HTMLElement {
  return h(
    'div',
    { class: 'tk-field', role: 'group', 'aria-label': labelText },
    h('span', { class: 'tk-label' }, labelText),
    control,
    hint ? h('span', { class: 'tk-hint' }, hint) : null,
  );
}
