/** WhatsApp chat to PDF: opens an exported chat, shows it as bubbles and saves it as a PDF, text or table. All on the device. */
import type { ToolMount } from '../types';
import {
  h, stack, panel, button, dropzone, setChildren, notice, select, checkbox, input, field, segmented, progressBar, statGrid, table,
  downloadBlob, downloadText, busy, baseName, formatBytes, fmt, icon, toast,
} from '../../lib/ui';
import { wakeLock } from '../health/_health-timer';
import { entryBlob, readZip, type ZipEntry } from '../files/_zip';
import { dayNumber, hidePhones, isPhone, parseChat, ymd, type Chat, type MediaKind, type Msg, type Order } from './_chat-parse';
import { chatPdf, type Row } from './_chat-pdf';

const CSS = `
.wc-out{scroll-margin:calc(var(--header-h) + 12px) 0 80px}
.wc-out:empty{display:none}
.wc-chat{display:flex;flex-direction:column;gap:3px;height:min(68vh,640px);padding:12px;border-radius:16px;background:var(--field);overflow-y:auto;overscroll-behavior:contain}
.wc-day,.wc-note{align-self:center;max-width:86%;margin:10px 0 6px;padding:4px 13px;border-radius:12px;background:var(--surface-3);color:var(--text-2);font-size:.88rem;line-height:1.4;text-align:center;overflow-wrap:anywhere}
.wc-day{font-weight:600}
.wc-note{background:var(--warning-soft);font-size:.84rem}
.wc-b{align-self:flex-start;max-width:min(84%,560px);padding:6px 11px 5px;border-radius:14px;background:var(--surface);line-height:1.42}
.wc-b.me{align-self:flex-end;background:var(--accent-soft)}
.wc-b.first{margin-top:7px}
.wc-n{font-weight:600;font-size:.9rem}
.wc-t{white-space:pre-wrap;overflow-wrap:anywhere}
.wc-q{color:var(--text-2);font-size:.92rem}
.wc-h{float:right;margin:7px 0 0 12px;color:var(--text-3);font-size:.76rem;font-variant-numeric:tabular-nums}
.wc-b canvas{display:block;max-width:100%;margin:3px 0 5px;border-radius:10px}
.wc-ph{display:grid;place-items:center;width:210px;max-width:100%;height:150px;margin:3px 0 5px;border-radius:10px;background:var(--surface-3);color:var(--text-3);font-size:26px}
.wc-people{display:flex;flex-direction:column;max-height:264px;overflow:auto}
.wc-people .tk-check{justify-content:flex-start}
.wc-people b{margin-left:auto;padding-left:10px;color:var(--text-2);font-weight:400;font-variant-numeric:tabular-nums}
.wc-people .tk-check span{overflow-wrap:anywhere;min-width:0}
`;
/** Name colours that can be read on a light bubble. In the dark theme the page mixes them with the text colour. */
const COLORS = ['#0a7355', '#a3341f', '#2458b0', '#7a3fa0', '#8a4a04', '#0b6b7f', '#a02560', '#4f6312'];

const WORDS = {
  en: {
    photo: 'Photo', video: 'Video', audio: 'Voice message or audio', sticker: 'Sticker', gif: 'GIF', document: 'Document', contact: 'Contact card', media: 'Photo or file',
    missing: 'not in the export', deleted: 'This message was deleted', edited: 'edited', person: 'Person', page: 'Page', messages: (n: string) => `${n} messages`, chat: 'Chat',
    head: ['Date', 'Time', 'Name', 'Message', 'Photo or file'],
  },
  hi: {
    photo: 'फ़ोटो', video: 'वीडियो', audio: 'वॉइस मैसेज या ऑडियो', sticker: 'स्टिकर', gif: 'GIF', document: 'डॉक्यूमेंट', contact: 'कॉन्टैक्ट कार्ड', media: 'फ़ोटो या फ़ाइल',
    missing: 'एक्सपोर्ट में नहीं है', deleted: 'यह मैसेज डिलीट कर दिया गया था', edited: 'बदला हुआ', person: 'व्यक्ति', page: 'पेज', messages: (n: string) => `${n} मैसेज`, chat: 'चैट',
    head: ['तारीख', 'समय', 'नाम', 'मैसेज', 'फ़ोटो या फ़ाइल'],
  },
};

const mount: ToolMount = (root, ctx) => {
  if (!document.getElementById('wc-css')) document.head.append(h('style', { id: 'wc-css' }, CSS));
  const hindi = document.documentElement.lang.startsWith('hi');
  // Words inside the chat and the PDF. They are not translated by the page, so that a message is never changed.
  const T = hindi ? WORDS.hi : WORDS.en;
  const dayName = new Intl.DateTimeFormat(hindi ? 'hi-IN' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const shortDay = new Intl.DateTimeFormat(hindi ? 'hi-IN' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const monthName = new Intl.DateTimeFormat(hindi ? 'hi-IN' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const at = (day: number) => new Date(day * 86400000);
  const iso = (day: number) => at(day).toISOString().slice(0, 10);

  let chat: Chat | null = null;
  let order: Order = 'dmy';
  let days: Int32Array = new Int32Array(0);
  let files = new Map<string, () => Promise<Blob>>();
  let base = 'chat';
  let names: [string, number][] = [];
  let colors = new Map<string, string>();
  let alias = new Map<string, string>();
  let off = new Set<string>();
  let list: number[] = [];
  let making: AbortController | null = null;
  const awake = wakeLock();
  ctx.signal.addEventListener('abort', () => {
    making?.abort();
    awake.off();
  });

  // ---- Settings ----
  const me = select([{ value: '', label: 'Nobody, all on the left' }], { onChange: () => refresh() });
  const from = input({ type: 'date', onChange: () => refresh() });
  const until = input({ type: 'date', onChange: () => refresh() });
  const title = input({ value: '', onInput: () => outdated() });
  const people = h('div', { class: 'wc-people' });
  const peopleBox = h('details', null, h('summary', { style: 'font-weight:600' }, 'People in the PDF'), people);
  const photos = checkbox('Show photos', { checked: true, onChange: () => refresh() });
  const photoHint = h('div', { class: 'tk-hint' });
  const hide = checkbox('Hide phone numbers', { checked: false, onChange: () => refresh() });
  const orderSeg = segmented([{ value: 'dmy', label: 'Day first' }, { value: 'mdy', label: 'Month first' }], { onChange: (v) => setOrder(v as Order) });
  const orderHint = h('div', { class: 'tk-hint' });
  const orderBox = field('Dates in the file', orderSeg);
  orderBox.append(orderHint);
  const size = segmented([{ value: '8.5', label: 'Small' }, { value: '10', label: 'Normal' }, { value: '12.5', label: 'Large' }], { value: '10', onChange: () => outdated() });
  const pdfBtn = button('Make the PDF', { variant: 'primary', icon: 'file-text', onClick: () => void make() });
  const txtBtn = button('Save as text (.txt)', { icon: 'download', onClick: () => void busy(txtBtn, saveText) });
  const csvBtn = button('Save as table (.csv)', { icon: 'download', onClick: () => void busy(csvBtn, saveCsv) });

  // ---- Progress and results ----
  const label = h('div', { style: 'font-weight:600' });
  const bar = progressBar();
  const stopBtn = button('Stop', { icon: 'square', size: 'sm', onClick: () => making?.abort() });
  const progress = panel(null, h('div', { class: 'tk-col', style: 'gap:10px' }, h('div', { class: 'tk-row between' }, label, stopBtn), bar));
  progress.hidden = true;
  const result = h('div', { class: 'wc-out' });
  const err = h('div', { class: 'wc-out' });

  const settings = panel(
    'Your PDF',
    h(
      'div',
      { class: 'tk-col' },
      field('Which one are you?', me, 'Your messages stand on the right.'),
      h('div', { class: 'tk-grid-2' }, field('From', from), field('Until', until)),
      h('div', null, photos, photoHint),
      hide,
      peopleBox,
      orderBox,
      field('Text size in the PDF', size),
      field('Title on the first page', title),
      h('div', { class: 'tk-row' }, pdfBtn),
      h('div', { class: 'tk-row' }, txtBtn, csvBtn),
    ),
  );
  const view = h('div', { class: 'wc-chat', 'data-no-translate': true, tabindex: 0, role: 'region', 'aria-label': 'Chat' });
  const count = h('div', { class: 'tk-hint' });
  const stats = statGrid();
  const perPerson = h('div');
  const main = h(
    'div',
    { class: 'tk-col' },
    progress,
    result,
    panel('Chat', view, count),
    panel('Count', h('div', { class: 'tk-col' }, stats, perPerson)),
  );
  const drop = dropzone({
    accept: '.txt,.zip,text/plain,application/zip,application/x-zip-compressed,image/*,.mp4,.opus',
    multiple: true,
    ctx,
    label: 'Drop the exported chat (.zip or .txt)',
    hint: 'Private: the chat is opened on this device and is not uploaded',
    onFiles: (f) => void open(f),
  });
  const side = h('div', { class: 'tk-side', hidden: true }, settings, main);
  root.append(stack(drop, err, side));

  // ---- Opening ----
  async function open(given: File[]) {
    if (making) return toast('Stop the PDF first', 'error');
    setChildren(err, notice('Opening the chat…', 'info'));
    side.hidden = true;
    setChildren(result);
    try {
      const got = new Map<string, () => Promise<Blob>>();
      const texts: { name: string; read: () => Promise<Blob> }[] = [];
      for (const f of given) {
        const head = new Uint8Array(await f.slice(0, 4).arrayBuffer());
        if (head[0] === 0x50 && head[1] === 0x4b) {
          const zip = await readZip(f);
          for (const e of zip.entries as ZipEntry[]) {
            if (e.dir || /__MACOSX|\/\./.test(e.name)) continue;
            const name = e.name.split('/').pop()!;
            got.set(name.toLowerCase(), () => entryBlob(f, e));
            if (/\.txt$/i.test(name)) texts.push({ name: /^_chat\.txt$/i.test(name) ? f.name : name, read: () => entryBlob(f, e) });
          }
        } else if (/\.txt$/i.test(f.name) || f.type === 'text/plain') texts.push({ name: f.name, read: async () => f });
        else got.set(f.name.toLowerCase(), async () => f);
      }
      if (!texts.length) throw new Error('There is no chat text in this file. Export the chat from WhatsApp again and drop the .zip or .txt here.');
      // A document that was sent in the chat can be a .txt too: the one with the most messages is the chat.
      let best: Chat | null = null;
      let name = '';
      for (const t of texts.slice(0, 12)) {
        const c = await parseChat(await decode(await t.read()), (x) => got.has(x.toLowerCase()));
        if (c && c.messages.length > (best?.messages.length ?? 0)) [best, name] = [c, t.name];
      }
      if (!best) throw new Error('No chat messages were found in this file. It has to be the file that WhatsApp makes with "Export chat".');
      chat = best;
      files = got;
      base = baseName(name).replace(/^_chat$/i, '') || T.chat;
      setChildren(err);
    } catch (e: any) {
      chat = null;
      console.warn(e);
      setChildren(err, notice(e?.message ?? String(e), 'error'));
      return;
    }
    start();
  }
  async function decode(b: Blob): Promise<string> {
    const head = new Uint8Array(await b.slice(0, 2).arrayBuffer());
    if (head[0] === 0xff && head[1] === 0xfe) return new TextDecoder('utf-16le').decode(await b.arrayBuffer());
    if (head[0] === 0xfe && head[1] === 0xff) return new TextDecoder('utf-16be').decode(await b.arrayBuffer());
    return b.text();
  }

  function start() {
    const c = chat!;
    const n = new Map<string, number>();
    for (const m of c.messages) if (m.from !== null) n.set(m.from, (n.get(m.from) ?? 0) + 1);
    names = [...n].sort((a, b) => b[1] - a[1]);
    colors = new Map([...n.keys()].map((k, i) => [k, COLORS[i % COLORS.length]]));
    alias = new Map([...n.keys()].filter(isPhone).map((k, i) => [k, `${T.person} ${i + 1}`]));
    off = new Set();
    // "WhatsApp Chat with Ravi": in a chat of two, the other one is you.
    const other = base.replace(/^whats\s?app[ _]chat( with|[ _]with| -)?[ _]?/i, '').replace(/ \(\d+\)$/, '').trim();
    title.value = other || base;
    const mine = names.length === 2 ? names.find(([k]) => k.toLowerCase() !== other.toLowerCase()) : undefined;
    const known = names.length === 2 && names.some(([k]) => k.toLowerCase() === other.toLowerCase());
    setChildren(me, h('option', { value: '' }, 'Nobody, all on the left'), names.map(([k]) => h('option', { value: k, 'data-no-translate': true }, k)));
    me.value = known && mine ? mine[0] : '';
    setChildren(
      people,
      names.length > 3
        ? h(
            'div',
            { class: 'tk-row' },
            button('All', { size: 'sm', onClick: () => pick(true) }),
            button('None', { size: 'sm', onClick: () => pick(false) }),
          )
        : null,
      names.slice(0, 600).map(([k, v]) => {
        const box = h('input', { type: 'checkbox', checked: true, onChange: () => (box.checked ? off.delete(k) : off.add(k), refresh()) });
        return h('label', { class: 'tk-check' }, box, h('span', { 'data-no-translate': true, dataset: { who: k } }, k), h('b', null, fmt(v)));
      }),
    );
    peopleBox.hidden = names.length < 2;
    const pics = c.messages.filter((m) => m.media && files.has(m.media.file.toLowerCase()) && drawable(m.media.kind)).length;
    photos.input.checked = pics > 0;
    photos.input.disabled = !pics;
    photoHint.textContent = pics
      ? `${pics} photo${pics === 1 ? '' : 's'} in this file`
      : c.messages.some((m) => m.media)
        ? 'The photos are not in this file. To have them, export the chat again and choose "Include media".'
        : '';
    side.hidden = false;
    drop.classList.add('compact');
    orderSeg.hidden = c.order === 'ymd';
    orderBox.hidden = c.order === 'ymd';
    orderSeg.value = c.order;
    orderSeg.querySelectorAll('button').forEach((b) => (b.disabled = c.sure && b.dataset.value !== c.order));
    orderHint.textContent = c.sure ? 'The file itself shows the order.' : 'Both are possible in this file. Change it if the dates look wrong.';
    setOrder(c.order);
  }
  function pick(all: boolean) {
    off = all ? new Set() : new Set(names.map(([k]) => k));
    people.querySelectorAll<HTMLInputElement>('input').forEach((b) => (b.checked = all));
    refresh();
  }
  function setOrder(o: Order) {
    order = o;
    days = Int32Array.from(chat!.messages, (m) => dayNumber(m.d, o));
    let lo = Infinity;
    let hi = -Infinity;
    for (const d of days) {
      if (d < lo) lo = d;
      if (d > hi) hi = d;
    }
    from.min = until.min = iso(lo);
    from.max = until.max = iso(hi);
    from.value = iso(lo);
    until.value = iso(hi);
    refresh();
  }

  // ---- What is shown ----
  const drawable = (k: MediaKind) => k === 'photo' || k === 'sticker' || k === 'gif';
  const clock = (m: Msg) => `${String(m.h).padStart(2, '0')}:${String(m.min).padStart(2, '0')}`;
  const nameOf = (k: string) => (hide.input.checked ? (alias.get(k) ?? hidePhones(k)) : k);
  const clean = (s: string) => (hide.input.checked ? hidePhones(s) : s);
  const picture = (m: Msg) => (photos.input.checked && m.media && drawable(m.media.kind) ? files.get(m.media.file.toLowerCase()) : undefined);
  function mediaLabel(m: Msg): string {
    if (!m.media) return '';
    const { kind, file } = m.media;
    if (!file) return `${T[kind]} (${T.missing})`;
    return `${T[kind]}: ${clean(file)}`;
  }
  async function bitmap(m: Msg, get: () => Promise<Blob>, wide: number) {
    const blob = new Blob([await get()], { type: /\.png$/i.test(m.media!.file) ? 'image/png' : /\.webp$/i.test(m.media!.file) ? 'image/webp' : '' });
    return createImageBitmap(blob, { resizeWidth: wide, resizeQuality: 'medium' }).catch(() => createImageBitmap(blob));
  }
  /** Rows for the bubbles, for the messages list[a..b]. */
  function* rows(a: number, b: number): Generator<Row & { index: number }> {
    const ms = chat!.messages;
    const group = names.length > 2 || !me.value;
    for (let k = a; k < b; k++) {
      const i = list[k];
      const m = ms[i];
      const before = k ? list[k - 1] : -1;
      const newDay = before < 0 || days[before] !== days[i];
      if (newDay) {
        const month = before < 0 || iso(days[before]).slice(0, 7) !== iso(days[i]).slice(0, 7);
        yield { index: i, kind: 'day', text: dayName.format(at(days[i])), mark: month ? monthName.format(at(days[i])) : undefined };
      }
      if (m.from === null) {
        yield { index: i, kind: 'note', text: clean(m.text) };
        continue;
      }
      const mine = m.from === me.value;
      const first = newDay || before < 0 || ms[before].from !== m.from;
      const pic = picture(m);
      yield {
        index: i,
        kind: 'msg',
        mine,
        name: first && !mine && group ? nameOf(m.from) : undefined,
        color: colors.get(m.from),
        time: clock(m) + (m.edited ? `, ${T.edited}` : ''),
        text: m.deleted ? T.deleted : clean(m.text),
        quiet: m.deleted,
        label: pic ? undefined : mediaLabel(m) || undefined,
        alt: pic ? mediaLabel(m) : undefined,
        sticker: m.media?.kind === 'sticker',
        photo: pic ? () => bitmap(m, pic, m.media!.kind === 'sticker' ? 320 : 640) : undefined,
      };
    }
  }

  /** A PDF that was made, or is being made, with other settings must not be taken for the one that was asked for. */
  function outdated() {
    making?.abort();
    setChildren(result);
  }
  function refresh() {
    if (!chat) return;
    outdated();
    const lo = from.value ? Math.floor(Date.parse(from.value) / 86400000) : -Infinity;
    const hi = until.value ? Math.floor(Date.parse(until.value) / 86400000) : Infinity;
    list = [];
    chat.messages.forEach((m, i) => {
      if (days[i] < lo || days[i] > hi) return;
      if (m.from !== null ? off.has(m.from) : off.size > 0) return;
      list.push(i);
    });
    const hidden = hide.input.checked;
    people.querySelectorAll<HTMLElement>('[data-who]').forEach((s) => (s.textContent = nameOf(s.dataset.who!)));
    [...me.options].forEach((o) => o.value && (o.textContent = nameOf(o.value)));
    if (hidden) title.value = isPhone(title.value) ? T.chat : hidePhones(title.value);
    pdfBtn.disabled = txtBtn.disabled = csvBtn.disabled = !list.length;
    paint();
    figures();
  }

  // The chat is put on the page in pieces, as far as somebody scrolls.
  let painted = 0;
  const more = h('div', { style: 'flex:none;height:1px' });
  const watch = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && add(), { root: view, rootMargin: '600px' });
  const watchPhotos = new IntersectionObserver(
    (list) => {
      for (const e of list) {
        if (!e.isIntersecting) continue;
        watchPhotos.unobserve(e.target);
        void loads.get(e.target)?.();
      }
    },
    { root: view, rootMargin: '300px' },
  );
  const loads = new WeakMap<Element, () => Promise<void>>();
  ctx.signal.addEventListener('abort', () => {
    watch.disconnect();
    watchPhotos.disconnect();
  });
  const dark = () => document.documentElement.dataset.theme === 'dark';
  function add() {
    if (painted >= list.length) return watch.unobserve(more);
    const end = Math.min(list.length, painted + 60);
    const out: HTMLElement[] = [];
    for (const r of rows(painted, end)) out.push(bubble(r));
    more.before(...out);
    painted = end;
    if (painted >= list.length) watch.unobserve(more);
    else {
      // Ask again: the mark can still be in view after one piece.
      watch.unobserve(more);
      watch.observe(more);
    }
  }
  function paint() {
    painted = 0;
    watchPhotos.disconnect();
    setChildren(view, more);
    if (!list.length) return setChildren(view, h('div', { class: 'wc-note' }, hindi ? 'इस चुनाव में कोई मैसेज नहीं है' : 'No messages in this choice'));
    view.scrollTop = 0;
    add();
    count.textContent = `${fmt(list.length)} of ${fmt(chat!.messages.length)} entries are chosen. They go into the PDF, the text and the table.`;
  }
  function bubble(r: Row): HTMLElement {
    if (r.kind !== 'msg') return h('div', { class: r.kind === 'day' ? 'wc-day' : 'wc-note', dir: 'auto' }, r.text);
    let pic: HTMLElement | null = null;
    if (r.photo) {
      const holder = (pic = h('div', { class: 'wc-ph' }, icon('image')));
      loads.set(holder, async () => {
        const b = await r.photo!().catch(() => null);
        if (!b) return holder.replaceWith(h('div', { class: 'wc-q' }, r.alt ?? ''));
        const k = Math.min(1, (r.sticker ? 130 : 260) / b.width, 300 / b.height);
        const s = Math.min(2, devicePixelRatio || 1);
        const c = h('canvas', { width: Math.round(b.width * k * s), height: Math.round(b.height * k * s), style: `width:${Math.round(b.width * k)}px`, role: 'img', 'aria-label': r.alt ?? '' });
        c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height);
        (b as ImageBitmap).close?.();
        holder.replaceWith(c);
      });
      watchPhotos.observe(holder);
    }
    return h(
      'div',
      { class: `wc-b${r.mine ? ' me' : ''}${r.name ? ' first' : ''}` },
      r.name ? h('div', { class: 'wc-n', style: `color:${dark() ? `color-mix(in srgb, ${r.color} 45%, var(--text))` : r.color}` }, r.name) : null,
      pic,
      r.label ? h('div', { class: 'wc-q' }, r.label) : null,
      h('div', { class: `wc-t${r.quiet ? ' wc-q' : ''}`, dir: 'auto' }, r.text, h('span', { class: 'wc-h' }, r.time ?? '')),
    );
  }

  function figures() {
    const ms = chat!.messages;
    const per = new Map<string, number>();
    const byDay = new Map<number, number>();
    let all = 0;
    let media = 0;
    for (const i of list) {
      const m = ms[i];
      if (m.from === null) continue;
      all++;
      if (m.media) media++;
      per.set(m.from, (per.get(m.from) ?? 0) + 1);
      byDay.set(days[i], (byDay.get(days[i]) ?? 0) + 1);
    }
    let top: [number, number] = [0, 0];
    for (const e of byDay) if (e[1] > top[1]) top = e;
    stats.update([
      { label: 'Messages', value: fmt(all) },
      { label: 'Days with messages', value: fmt(byDay.size) },
      { label: 'Photos and files', value: fmt(media) },
      ...(top[1] ? [{ label: 'Busiest day', value: shortDay.format(at(top[0])), hint: `${fmt(top[1])} message${top[1] === 1 ? '' : 's'}` }] : []),
    ]);
    const t = table(['Name', 'Messages', 'Share'], [...per].sort((a, b) => b[1] - a[1]).map(([k, v]) => [h('span', { 'data-no-translate': true }, nameOf(k)), v, `${((v / all) * 100).toFixed(1)}%`]), { maxRows: 300 });
    setChildren(perPerson, per.size ? t : null);
  }

  // ---- Saving ----
  const fileName = (ext: string) => `${(title.value.trim() || T.chat).replace(/[\\/:*?"<>|\u0000-\u001f\u2022]+/g, ' ').trim().slice(0, 60) || 'chat'}.${ext}`;
  const span = () => `${T.messages(fmt(list.filter((i) => chat!.messages[i].from !== null).length))}, ${shortDay.format(at(days[list[0]]))}${hindi ? ' से ' : ' to '}${shortDay.format(at(days[list[list.length - 1]]))}${hindi ? ' तक' : ''}`;

  async function make() {
    if (!chat || !list.length || making) return;
    making = new AbortController();
    const { signal } = making;
    pdfBtn.disabled = true;
    progress.hidden = false;
    label.textContent = 'Drawing the pages';
    bar.set(0);
    setChildren(result);
    progress.scrollIntoView({ behavior: 'smooth', block: 'center' });
    void awake.on();
    try {
      const all = [...rows(0, list.length)];
      const blob = await chatPdf(
        all,
        { title: title.value.trim() || T.chat, about: span(), page: T.page, size: Number(size.value), paper: [595.28, 841.89] },
        (done, pages) => {
          bar.set(done / all.length);
          label.textContent = `Drawing page ${pages + 1}`;
        },
        signal,
      );
      const name = fileName('pdf');
      const share = new File([blob], name, { type: 'application/pdf' });
      setChildren(
        result,
        panel(
          { title: 'Your PDF is ready' },
          h(
            'div',
            { class: 'tk-col' },
            h('div', { class: 'tk-file' }, icon('file-text'), h('span', { class: 'tk-file-name', title: name, 'data-no-translate': true }, name), h('span', { class: 'tk-file-size' }, formatBytes(blob.size))),
            h(
              'div',
              { class: 'tk-row' },
              button('Download PDF', { variant: 'primary', icon: 'download', onClick: () => downloadBlob(blob, name) }),
              navigator.canShare?.({ files: [share] }) ? button('Share the PDF', { icon: 'share-2', onClick: () => void navigator.share({ files: [share] }).catch(() => {}) }) : null,
            ),
            h('div', { class: 'tk-hint' }, 'You can search the PDF and copy from it. The letters are drawn as shapes, so that Hindi looks right everywhere, and the text can not be edited.'),
          ),
        ),
      );
      progress.hidden = true;
      result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (e: any) {
      if (e?.name === 'AbortError') toast('Stopped');
      else {
        console.warn(e);
        setChildren(result, notice(e?.message || 'The PDF could not be made. Choose a shorter time and try again.', 'error'));
      }
    } finally {
      making = null;
      awake.off();
      progress.hidden = true;
      pdfBtn.disabled = !list.length;
    }
  }
  const lineText = (m: Msg) => (m.deleted ? T.deleted : [mediaLabel(m), clean(m.text)].filter(Boolean).join('\n'));
  const dateText = (i: number) => {
    const [y, mo, d] = ymd(chat!.messages[i].d, order);
    return `${String(d).padStart(2, '0')}/${String(mo).padStart(2, '0')}/${y}`;
  };
  async function saveText() {
    const out = list.map((i) => {
      const m = chat!.messages[i];
      return `${dateText(i)}, ${clock(m)} - ${m.from === null ? clean(m.text) : `${nameOf(m.from)}: ${lineText(m)}`}`;
    });
    downloadText(`${title.value.trim() || T.chat}\n${span()}\n\n${out.join('\n')}\n`, fileName('txt'));
  }
  async function saveCsv() {
    const { default: Papa } = await import('papaparse');
    const csv = Papa.unparse(
      {
        fields: T.head,
        data: list.map((i) => {
          const m = chat!.messages[i];
          return [iso(days[i]), clock(m), m.from === null ? '' : nameOf(m.from), m.deleted ? T.deleted : clean(m.text), mediaLabel(m)];
        }),
      },
      // A message that begins with = or + must not run as a formula in Excel. Plain phone numbers may stay.
      { escapeFormulae: /^[=@\t\r]|^[+-](?![\d\s()-]+$)/, newline: '\r\n' },
    );
    downloadText('\ufeff' + csv, fileName('csv'), 'text/csv;charset=utf-8');
  }
};
export default mount;
