/** Notes pad and text snippets, both saved only in this browser. */
import { tools } from '../../lib/factories';
import { h, stack, sideLayout, panel, col, row, field, input, textarea, button, statGrid, notice, copyButton, downloadText, downloadButton, pickFiles, readText, setChildren, debounce, toast, table, fmt } from '../../lib/ui';
import type { ToolMount } from '../types';
import { words } from './_text';

function load<T>(key: string, fallback: T, valid: (v: any) => boolean): T {
  try {
    const v = JSON.parse(localStorage.getItem('tn:tool:' + key) ?? 'null');
    return v !== null && valid(v) ? v : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, v: unknown): boolean {
  try {
    localStorage.setItem('tn:tool:' + key, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''));
const stamp = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

interface Note { id: string; text: string; at: number }
const isNote = (n: any): n is Note => !!n && typeof n.id === 'string' && typeof n.text === 'string' && Number.isFinite(n.at);

const notesPad: ToolMount = (root, ctx) => {
  const KEY = 'notes-pad';
  let notes = load<Note[]>(KEY, [], Array.isArray).filter(isNote);
  if (!notes.length) notes = [{ id: uid(), text: 'My first note\n\nStart typing. Everything is saved in this browser as you go.', at: Date.now() }];
  notes.sort((a, b) => b.at - a.at);
  let cur = notes[0];
  const status = h('span', { class: 'tk-hint', 'aria-live': 'polite' }, 'Saved in this browser');
  const warn = h('div');
  const stats = statGrid();
  const listEl = h('div', { style: 'display:flex;flex-direction:column;gap:6px;max-height:460px;overflow:auto' });
  const search = input({ type: 'search', placeholder: 'Search notes', onInput: () => drawList() });
  const area = textarea({ rows: 18, placeholder: 'Write here…', attrs: { 'aria-label': 'Note text' } });
  const titleOf = (n: Note) => n.text.split('\n').find((l) => l.trim())?.trim().slice(0, 60) || 'Empty note';
  let dirty = false;
  const persist = () => {
    dirty = false;
    const ok = save(KEY, notes);
    status.textContent = ok ? `Saved ${new Date().toLocaleTimeString()}` : 'Not saved';
    setChildren(warn, ok ? null : notice('This browser refused to save the notes (storage is full or blocked). Download them so nothing is lost.', 'error'));
  };
  const persistSoon = debounce(persist, 400);
  const drawStats = () => {
    const w = words(area.value).length;
    stats.update([{ label: 'Words', value: fmt(w) }, { label: 'Characters', value: fmt([...area.value].length) }, { label: 'Notes', value: notes.length }]);
  };
  function drawList() {
    const q = search.value.trim().toLowerCase();
    const l = notes.filter((n) => !q || n.text.toLowerCase().includes(q));
    setChildren(
      listEl,
      l.length
        ? l.map((n) =>
            h(
              'button',
              {
                type: 'button',
                'aria-current': n === cur ? 'true' : undefined,
                style: `text-align:left;padding:10px 12px;border-radius:var(--radius-sm);border:1px solid var(--${n === cur ? 'accent' : 'border'});background:var(--${n === cur ? 'accent-soft' : 'surface'});color:var(--text);cursor:pointer;font:inherit`,
                onClick: () => open(n),
              },
              h('div', { style: 'font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, titleOf(n)),
              h('div', { class: 'tk-hint' }, new Date(n.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })),
            ),
          )
        : h('div', { class: 'tk-hint' }, 'No note matches.'),
    );
  }
  function open(n: Note) {
    cur = n;
    area.value = n.text;
    drawList();
    drawStats();
  }
  const add = (text = '') => {
    const n = { id: uid(), text, at: Date.now() };
    notes.unshift(n);
    search.value = '';
    open(n);
    persist();
    area.focus();
  };
  const drawListSoon = debounce(drawList, 250);
  area.addEventListener('input', () => {
    dirty = true;
    cur.text = area.value;
    cur.at = Date.now();
    notes.sort((a, b) => b.at - a.at);
    status.textContent = 'Saving…';
    persistSoon();
    drawStats();
    drawListSoon();
  });
  // Write only unsaved typing: an idle tab must not overwrite notes saved from another tab.
  const flush = () => { if (dirty) persist(); };
  window.addEventListener('storage', (e) => {
    if (e.key !== 'tn:tool:' + KEY || dirty) return;
    const next = load<Note[]>(KEY, [], Array.isArray).filter(isNote);
    if (!next.length) return;
    notes = next.sort((a, b) => b.at - a.at);
    const same = notes.find((n) => n.id === cur.id) ?? notes[0];
    if (same.text !== area.value) open(same);
    else { cur = same; drawList(); drawStats(); }
  }, { signal: ctx.signal });
  window.addEventListener('pagehide', flush, { signal: ctx.signal });
  const delBtn = button('Delete', {
    size: 'sm',
    variant: 'ghost',
    icon: 'trash',
    onClick: () => {
      if (cur.text.trim() && !confirm(`Delete "${titleOf(cur)}"? This cannot be undone.`)) return;
      notes = notes.filter((n) => n !== cur);
      if (!notes.length) notes = [{ id: uid(), text: '', at: Date.now() }];
      open(notes[0]);
      persist();
    },
  });
  const fileName = () => (titleOf(cur).replace(/[^\p{L}\p{N}\p{M} _-]+/gu, '').trim().replace(/\s+/g, '-').slice(0, 40) || 'note') + '.txt';
  const restore = async () => {
    const [f] = await pickFiles('.json,.txt,.md,text/*,application/json');
    if (!f) return;
    const t = await readText(f);
    if (/\.json$/i.test(f.name)) {
      try {
        const v = JSON.parse(t);
        const list = (Array.isArray(v) ? v : v?.notes) as unknown;
        if (!Array.isArray(list)) throw 0;
        const have = new Map(notes.map((n) => [n.id, n]));
        let c = 0;
        for (const n of list.filter(isNote)) {
          const old = have.get(n.id);
          if (!old) { notes.push({ id: n.id, text: n.text, at: n.at }); c++; }
          else if (n.at > old.at) { old.text = n.text; old.at = n.at; c++; }
        }
        notes.sort((a, b) => b.at - a.at);
        open(notes[0]);
        persist();
        toast(`${c} note(s) restored`);
      } catch {
        toast('This file is not a notes backup', 'error');
      }
    } else add(t);
  };
  root.append(
    stack(
      warn,
      sideLayout(
        panel({ title: 'Notes', actions: [button('New', { size: 'sm', icon: 'plus', variant: 'primary', onClick: () => add() })] }, search, listEl, row(button('Back up all', { size: 'sm', icon: 'download', onClick: () => downloadText(JSON.stringify({ app: 'notes-pad', notes }, null, 2), `notes-backup-${stamp()}.json`, 'application/json') }), button('Restore', { size: 'sm', icon: 'upload', onClick: () => void restore() }))),
        panel({ title: 'Note', actions: [copyButton(() => area.value), downloadButton('Text file', () => area.value, fileName), delBtn] }, area, status, stats),
      ),
      notice('Notes stay in this browser on this device. Clearing site data, or closing a private window, deletes them. Do not store passwords here, and download a backup of anything important.', 'info'),
    ),
  );
  open(cur);
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((t) => add(t));
  return () => flush();
};

// ---------------------------------------------------------------- snippets
interface Snip { key: string; text: string }
const isSnip = (s: any): s is Snip => !!s && typeof s.key === 'string' && typeof s.text === 'string' && !!s.key;
const DEFAULTS: Snip[] = [
  { key: '/ty', text: 'Thank you for your message. I will get back to you by {tomorrow}.' },
  { key: '/addr', text: '12 Lake Road\nPune 411001' },
  { key: '/date', text: '{date}' },
  { key: '/meet', text: 'Hi {cursor},\n\nCould we meet on {tomorrow} at 11:00 am?\n\nKind regards,\nAsha' },
];
const fmtDate = (d: Date) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
function fillSnip(t: string): { text: string; cursor: number } {
  const now = new Date();
  const tom = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  let s = t
    .replace(/\{date\}/gi, () => fmtDate(now))
    .replace(/\{tomorrow\}/gi, () => fmtDate(tom))
    .replace(/\{time\}/gi, () => now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }))
    .replace(/\{day\}/gi, () => now.toLocaleDateString(undefined, { weekday: 'long' }))
    .replace(/\{year\}/gi, () => String(now.getFullYear()));
  const c = s.search(/\{cursor\}/i);
  s = s.replace(/\{cursor\}/gi, '');
  return { text: s, cursor: c < 0 ? s.length : c };
}
const snippets: ToolMount = (root) => {
  const KEY = 'text-snippets';
  let list = load<Snip[]>(KEY, DEFAULTS, Array.isArray).filter(isSnip).map((s) => ({ key: s.key, text: s.text }));
  const area = textarea({ rows: 11, value: 'Type a shortcut such as /ty and press Space:\n', attrs: { 'aria-label': 'Writing area' } });
  const box = h('div');
  const warn = h('div');
  const key = input({ placeholder: '/sig', mono: true, attrs: { maxlength: 40 } });
  const text = textarea({ rows: 4, placeholder: 'The full text' });
  const store = () => setChildren(warn, save(KEY, list) ? null : notice('This browser refused to save the snippets (storage is full or blocked).', 'error'));
  const insert = (s: Snip, from: number, to: number, tail = '') => {
    const f = fillSnip(s.text);
    area.setRangeText(f.text + tail, from, to, 'end');
    const at = from + f.cursor + (f.cursor === f.text.length ? tail.length : 0);
    area.focus();
    area.setSelectionRange(at, at);
  };
  const byLength = () => [...list].sort((a, b) => b.key.length - a.key.length);
  const matchBefore = (pos: number): Snip | undefined => {
    const before = area.value.slice(0, pos);
    return byLength().find((s) => before.endsWith(s.key) && (pos === s.key.length || /[\s([{"'“‘]/.test(before[pos - s.key.length - 1])));
  };
  area.addEventListener('keydown', (e) => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || !['Tab', ' ', 'Enter'].includes(e.key)) return;
    const pos = area.selectionStart;
    if (pos !== area.selectionEnd) return;
    const s = matchBefore(pos);
    if (!s) return;
    e.preventDefault();
    insert(s, pos - s.key.length, pos, e.key === ' ' ? ' ' : e.key === 'Enter' ? '\n' : '');
  });
  // On-screen keyboards often do not send keydown for Space, so also check after the input event.
  area.addEventListener('input', (e) => {
    const ie = e as InputEvent;
    if (ie.isComposing || (ie.data !== ' ' && ie.inputType !== 'insertLineBreak')) return;
    const pos = area.selectionStart;
    const s = matchBefore(pos - 1);
    if (s) insert(s, pos - 1 - s.key.length, pos, area.value[pos - 1]);
  });
  function draw() {
    setChildren(
      box,
      list.length
        ? table(
            ['Shortcut', 'Text', ''],
            list.map((s) => [
              h('code', { style: 'font-family:var(--mono)' }, s.key),
              h('div', { style: 'white-space:pre-wrap;overflow-wrap:anywhere;max-height:90px;overflow:auto' }, s.text),
              h('div', { style: 'display:flex;gap:4px' },
                button('', { size: 'sm', icon: 'plus', title: 'Insert into the text', onClick: () => insert(s, area.selectionStart, area.selectionEnd) }),
                copyButton(() => fillSnip(s.text).text, ''),
                button('', { size: 'sm', icon: 'pen', title: 'Edit', onClick: () => { key.value = s.key; text.value = s.text; text.focus(); } }),
                button('', { size: 'sm', icon: 'trash', variant: 'ghost', title: 'Delete', onClick: () => { if (!confirm(`Delete the snippet ${s.key}?`)) return; list = list.filter((x) => x !== s); store(); draw(); } }),
              ),
            ]),
          )
        : h('div', { class: 'tk-hint' }, 'No snippets yet. Add one above.'),
    );
  }
  const addSnip = () => {
    const k = key.value.trim();
    if (!k || /\s/.test(k)) return toast('The shortcut must be one word without spaces', 'error');
    if (k.length < 2) return toast('Use at least 2 characters for the shortcut', 'error');
    if (!text.value) return toast('Type the text for this shortcut', 'error');
    const old = list.find((s) => s.key === k);
    if (old) old.text = text.value;
    else list.push({ key: k, text: text.value });
    store();
    draw();
    key.value = '';
    text.value = '';
    toast(old ? 'Snippet updated' : 'Snippet added');
  };
  const restore = async () => {
    const [f] = await pickFiles('.json,application/json');
    if (!f) return;
    try {
      const v = JSON.parse(await readText(f));
      const inc = (Array.isArray(v) ? v : v.snippets).filter(isSnip);
      if (!inc.length) throw 0;
      for (const s of inc) {
        const old = list.find((x) => x.key === s.key);
        if (old) old.text = s.text;
        else list.push({ key: s.key, text: s.text });
      }
      store();
      draw();
      toast(`${inc.length} snippet(s) loaded`);
    } catch {
      toast('This file has no snippets in it', 'error');
    }
  };
  root.append(
    stack(
      warn,
      sideLayout(
        col(panel('Add or edit a snippet', field('Shortcut', key), field('Replace it with', text, 'You can use {date}, {tomorrow}, {time}, {day}, {year} and {cursor}.'), row(button('Save snippet', { variant: 'primary', icon: 'save', onClick: addSnip })))),
        panel({ title: 'Write here', actions: [copyButton(() => area.value), downloadButton('Download', () => area.value, 'text.txt')] }, area, h('div', { class: 'tk-hint' }, 'Shortcuts expand when you press Space, Enter or Tab.')),
      ),
      panel({ title: 'Your snippets', actions: [button('Export', { size: 'sm', icon: 'download', onClick: () => downloadText(JSON.stringify({ app: 'text-snippets', snippets: list }, null, 2), 'snippets.json', 'application/json') }), button('Import', { size: 'sm', icon: 'upload', onClick: () => void restore() })] }, box),
      notice('Shortcuts work in the box on this page only. A web page cannot type into other apps, so write here and copy the result. Snippets are saved in this browser.', 'info'),
    ),
  );
  draw();
};

export default tools({ 'notes-pad': notesPad, 'text-expander-snippets': snippets });
