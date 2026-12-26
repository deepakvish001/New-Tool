/**
 * Data that a tool keeps on the device: saved in localStorage, followed across tabs, checked on every read,
 * with a backup file out and in. Used by the vaccination list, the group expenses and the staff attendance.
 */
import { button, downloadText, h, input, notice, persisted, pickFiles, row, setChildren, toast, type Child } from '../../lib/ui';
import { injectStyle } from './_kit';

injectStyle(
  'family',
  `
.fm{display:flex;flex-direction:column;gap:12px}
.fm [hidden]{display:none!important}
.fm :is(.tk-col,.tk-panel)>div:empty,.fm>div:empty{display:none}
.fm-items{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;scroll-snap-type:x proximity}
.fm-items::-webkit-scrollbar{display:none}
.fm-items button{flex:none;display:flex;flex-direction:column;justify-content:center;min-height:56px;max-width:230px;padding:7px 16px;border:0;border-radius:17px;background:var(--surface);color:var(--text);font:600 1.03rem/1.25 var(--font);text-align:left;cursor:pointer;scroll-snap-align:start}
.fm-items button>*{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fm-items button small{font-weight:400;font-size:.9rem;color:var(--text-2);font-variant-numeric:tabular-nums}
.fm-items button[aria-pressed=true]{background:var(--pick);color:var(--pick-ink)}
.fm-items button[aria-pressed=true] small{color:inherit}
.fm-items .add{flex-direction:row;align-items:center;gap:7px;color:var(--ink)}
.fm-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px;align-items:start}
.fm-list{display:flex;flex-direction:column}
.fm-list>div{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:2px 10px;align-items:center;min-height:48px;padding:6px 0;border-bottom:1px solid var(--border);overflow-wrap:anywhere}
.fm-list>div:last-child{border-bottom:0}
.fm-list b{font-weight:600;font-variant-numeric:tabular-nums}
.fm-main{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:12px;align-items:start}
.fm-main>*{min-width:0}
.fm-chips{display:flex;flex-wrap:wrap;gap:7px}
.fm-chips button{min-height:44px;padding:6px 15px;border:0;border-radius:99px;background:var(--card);color:var(--text);font:600 .98rem/1.2 var(--font);cursor:pointer}
.fm-chips button[aria-pressed=true]{background:var(--pick);color:var(--pick-ink)}
.fm-sum>div{display:flex;justify-content:space-between;gap:14px;padding:7px 0;border-bottom:1px solid var(--border);line-height:1.4}
.fm-sum>div:last-child{border-bottom:0}
.fm-sum>div>:last-child{font-variant-numeric:tabular-nums;white-space:nowrap}
.fm-sum .strong{font-weight:600}
.fm-sum .note{color:var(--text-2);font-size:.93rem}
.fm-total{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:13px 16px;border-radius:16px;background:var(--tint);color:var(--ink);font-weight:600}
.fm-total b{font:600 clamp(1.7rem,1.4rem + 1.3vw,2.3rem)/1.1 var(--display);font-variant-numeric:tabular-nums}
.fm .tk-textarea{min-height:0}
.fm a:not(.tk-btn){color:var(--ink);font-weight:600;text-decoration:underline;text-underline-offset:3px}
@media(max-width:900px){.fm-main{grid-template-columns:minmax(0,1fr);gap:8px}.fm{gap:8px}}
@media(max-width:700px){.fm .tk-btn{min-height:44px}.fm .tk-btn.icon-only{min-width:44px}}
`,
);

export type Lang = 'en' | 'hi';
export const pageLang = (): Lang => (document.documentElement.lang === 'hi' ? 'hi' : 'en');
export const raw = (t: Child, cls?: string) => h('span', { 'data-no-translate': '', class: cls }, t);
/** Link to another tool, in the language of this page when that tool has a Hindi page. */
export const toolLink = (slug: string, text: string, hindi = true) => h('a', { href: `${hindi && pageLang() === 'hi' ? '/hi' : ''}/tools/${slug}/` }, text);
export const isoDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** A real date between the years 1950 and 2100. */
export const okDate = (s: unknown): s is string => typeof s === 'string' && /^(19[5-9]\d|20\d\d|2100)-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
export const newId = () => [...crypto.getRandomValues(new Uint8Array(8))].map((x) => x.toString(36).padStart(2, '0')).join('');
/** Hindi keyboards write ० to ९: read them as numbers too. */
export const digits = (s: string) => s.replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x966));
/** Cut to a length, but never through the middle of an emoji: half of one breaks links and QR codes. */
export const cut = (s: string, max: number) => s.slice(0, max).replace(/[\ud800-\udbff]$/, '');
export const str = (v: unknown, max = 60) => (typeof v === 'string' ? cut(v, max) : '');
export const int = (v: unknown, max: number, min = 0) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? Math.round(v) : 0);
export const okId = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{1,40}$/.test(v) && !['__proto__', 'constructor', 'prototype'].includes(v);
/** Own entries of a stored map, never what sits on its prototype. */
export const entries = (v: unknown): [string, any][] => (v && typeof v === 'object' && !Array.isArray(v) ? Object.entries(v) : []);
export const niceDate = (d: string, l: Lang, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: l === 'hi' ? 'long' : 'short', year: 'numeric' }) => new Date(`${d}T00:00:00Z`).toLocaleDateString(l === 'hi' ? 'hi-IN' : 'en-GB', { ...o, timeZone: 'UTC' });
/** A date as an Excel cell: a whole day number, so no time zone can move it. */
export const excelDay = (d: string) => ({ t: 'n', v: Date.parse(`${d}T00:00:00Z`) / 864e5 + 25569, z: 'dd-mm-yyyy' });
export const textInput = (value: string, onInput: (s: string) => void, o: { placeholder?: string; mode?: string; max?: number; label?: string } = {}) =>
  input({ value, placeholder: o.placeholder, onInput, attrs: { maxlength: o.max ?? 60, autocomplete: 'off', inputmode: o.mode, 'aria-label': o.label } });

export interface Keeper<T> {
  data: T;
  /** Write now. The warning box shows when the browser refuses. */
  save(): void;
  warn: HTMLElement;
  backup(): HTMLElement;
  end(): void;
}
export function keeper<T>(o: {
  key: string;
  app: string;
  file: string;
  empty: () => T;
  /** Rebuilds the data field by field from anything. */
  clean: (j: any) => T;
  count: (d: T) => number;
  /** The data was replaced from outside: draw everything again. */
  changed: () => void;
}): Keeper<T> {
  const full = 'tn:tool:' + o.key;
  const saved = persisted<string>(`${o.key}-backup`, '');
  const read = (): T => {
    try {
      const t = localStorage.getItem(full);
      return t === null ? o.empty() : o.clean(JSON.parse(t));
    } catch {
      return o.empty();
    }
  };
  let last = '';
  let failed = false;
  const k: Keeper<T> = {
    data: read(),
    warn: h('div'),
    save() {
      const t = JSON.stringify(k.data);
      try {
        localStorage.setItem(full, t);
        last = t;
        failed = false;
      } catch {
        failed = true;
      }
      setChildren(k.warn, failed && notice('This browser did not save the change. Private windows and full storage do that. Save a backup file now.', 'error'));
      if (!failed) void navigator.storage?.persist?.().catch(() => undefined);
    },
    backup,
    end() {
      removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onShow);
    },
  };
  /** The same data can be open in another tab: take what is saved there. */
  const follow = () => {
    if (failed) return;
    let t: string | null = null;
    try {
      t = localStorage.getItem(full);
    } catch {
      return;
    }
    if (t === null || t === last) return;
    last = t;
    const next = read();
    if (JSON.stringify(next) === JSON.stringify(k.data)) return;
    k.data = next;
    o.changed();
  };
  const onStorage = (e: StorageEvent) => e.key === full && follow();
  const onShow = () => document.hidden || follow();
  addEventListener('storage', onStorage);
  document.addEventListener('visibilitychange', onShow);

  function backup(): HTMLElement {
    const box = h('div');
    const l = pageLang();
    const when = (s: string) => raw(new Date(s).toLocaleDateString(l === 'hi' ? 'hi-IN' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }));
    const body = h('div', { class: 'tk-col' });
    const draw = () =>
      setChildren(
        body,
        h('div', { class: 'tk-hint' }, 'Everything is kept only in this browser. It is lost when the browser data is cleared or the phone is changed, so save a backup file now and then.'),
        Date.parse(saved.get()) ? h('div', { class: 'tk-hint' }, h('span', null, 'Last backup:'), ' ', when(saved.get())) : null,
        row(
          button('Save backup file', {
            icon: 'download',
            onClick: () => {
              if (!o.count(k.data)) return toast('There is nothing to save yet');
              downloadText(JSON.stringify({ app: o.app, version: 1, savedAt: new Date().toISOString(), data: k.data }), `${o.file}-${isoDay()}.json`, 'application/json');
              saved.set(new Date().toISOString());
              draw();
            },
          }),
          button('Open backup file', {
            icon: 'folder-open',
            onClick: async () => {
              const [f] = await pickFiles('.json,application/json');
              if (!f) return;
              try {
                const j = await readJson(f);
                if (j?.app !== o.app) throw new Error('This file is not a backup of this tool.');
                if (j.version !== 1) throw new Error('This backup comes from a newer version of this tool. Reload the page and try again.');
                const next = o.clean(j.data);
                const put = () => {
                  k.data = next;
                  k.save();
                  o.changed();
                  toast('Backup opened');
                };
                if (!o.count(k.data)) return put();
                setChildren(
                  box,
                  notice(
                    h('div', { class: 'tk-col', style: 'gap:8px' }, h('div', null, 'Opening the backup removes what is on this device now.'), Date.parse(j.savedAt) ? h('div', null, h('span', null, 'Saved on:'), ' ', when(j.savedAt)) : null, row(button('Replace with the backup', { variant: 'primary', onClick: put }), button('Cancel', { variant: 'ghost', onClick: () => setChildren(box) }))),
                    'warn',
                  ),
                );
              } catch (e: any) {
                setChildren(box, notice(e?.message ?? 'This file could not be read.', 'error'));
              }
            },
          }),
        ),
        box,
      );
    draw();
    return body;
  }
  return k;
}
export async function readJson(f: File): Promise<any> {
  if (f.size > 30e6) throw new Error('This file is too large to be a file of this tool.');
  try {
    return JSON.parse(await f.text());
  } catch {
    throw new Error('This file could not be read.');
  }
}
