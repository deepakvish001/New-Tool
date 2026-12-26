import { decode, EXT } from './engine.js';
import { known, linksTo, MORE, toolsFor } from './others.js';
import { helper } from './rpc.js';

const { ask: work } = helper('worker.js');
/** The PDF part is large, so it is loaded with the first PDF. */
const pdf = () => import('./pdf.js');

const t = (k, ...a) => chrome.i18n.getMessage(k, a.map(String));
const $ = (id) => document.getElementById(id);
document.documentElement.lang = chrome.i18n.getUILanguage();
document.querySelectorAll('[data-t]').forEach((el) => (el.textContent = t(el.dataset.t)));

// ---- Settings ---------------------------------------------------------------
const settings = { kb: 50, sizeKb: 200, joinKb: 0, jpgKb: 0, fmt: 'jpeg', dims: 'keep', max: 1200, w: 600, h: 600, paper: 'a4', split: 'one' };
Object.assign(settings, (await chrome.storage.local.get('settings')).settings);
/** What to do with PDFs, for one file and for several. Not remembered: every file starts fresh. */
const chosen = { one: 'size', many: 'join' };

/** @type {{ id: number, kind: 'pic' | 'pdf', name: string, size: number, el: HTMLElement, [k: string]: any }[]} */
let items = [];
const pics = () => items.filter((i) => i.kind === 'pic');
const pdfs = () => items.filter((i) => i.kind === 'pdf');
/** The job for the files that are here: '' means every picture is changed at once, on its own. */
function task() {
  if (!pdfs().length) return settings.fmt === 'pdf' ? 'join' : '';
  if (pics().length) return 'join';
  return pdfs().length > 1 ? chosen.many : chosen.one;
}
const PIC_KB = [20, 50, 100, 200, 500, 0];
const PDF_KB = [200, 300, 500, 1024, 2048, 0];
/** Which limit belongs to a job: its place in the settings, its choices and its title. */
const LIMITS = {
  '': ['kb', PIC_KB, 'fileSize'],
  size: ['sizeKb', [100, 200, 300, 500, 1024, 2048], 'fileSize'],
  join: ['joinKb', PDF_KB, 'fileSize'],
  pages: ['joinKb', PDF_KB, 'fileSize'],
  jpg: ['jpgKb', PIC_KB, 'eachSize'],
};
const kbKey = () => LIMITS[task()][0];
const kbName = (n) => (n ? (n % 1024 ? `${n} KB` : `${n / 1024} MB`) : t('noLimit'));

function choices(box, name, list, pick) {
  box.replaceChildren(
    ...list.map(([value, label]) => {
      const l = document.createElement('label');
      const i = document.createElement('input');
      const s = document.createElement('span');
      Object.assign(i, { type: 'radio', name, value });
      s.textContent = label;
      i.addEventListener('change', () => pick(value));
      l.append(i, s);
      return l;
    }),
  );
}
const set = (change) => {
  const before = task();
  Object.assign(settings, change);
  chrome.storage.local.set({ settings });
  clearOut();
  if (task() !== before) refresh();
  else {
    show();
    if (!task()) redoSoon();
  }
};
choices($('tasks'), 'task', [['size', t('taskSize')], ['join', t('taskJoin')], ['pages', t('taskPages')], ['jpg', t('taskJpg')]], (v) => {
  chosen[pdfs().length > 1 ? 'many' : 'one'] = v;
  clearOut();
  refresh();
});
choices($('fmts'), 'fmt', [['jpeg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP'], ['pdf', 'PDF']], (fmt) => set({ fmt }));
choices($('dims'), 'dims', [['keep', t('keep')], ['max', t('fit')], ['exact', t('exact')]], (dims) => set({ dims }));
choices($('papers'), 'paper', [['a4', 'A4'], ['same', t('paperSame')]], (paper) => set({ paper }));
choices($('splits'), 'split', [['one', t('oneFile')], ['each', t('fileEach')]], (split) => set({ split }));
for (const id of ['kb', 'max', 'w', 'h'])
  $(id).addEventListener('input', (e) => {
    const n = Math.round(Number(e.target.value));
    if (n >= Number(e.target.min) && n <= Number(e.target.max)) set({ [id === 'kb' ? kbKey() : id]: n });
  });

let kbShown = null;
function show() {
  const job = task();
  const [key, list, title] = LIMITS[job];
  if (kbShown !== list) choices($('kbs'), 'kb', (kbShown = list).map((n) => [n, kbName(n)]), (kb) => set({ [kbKey()]: kb }));
  $('kb-title').textContent = t(job === 'pages' && settings.split === 'each' ? 'eachSize' : title);
  const mark = (name, value) => document.querySelectorAll(`input[name=${name}]`).forEach((i) => (i.checked = i.value === String(value)));
  mark('kb', settings[key]);
  for (const n of ['fmt', 'dims', 'paper', 'split']) mark(n, settings[n]);
  mark('task', job);
  const fill = (id, v) => document.activeElement !== $(id) && ($(id).value = v || '');
  fill('kb', settings[key]);
  for (const id of ['max', 'w', 'h']) fill(id, settings[id]);
  $('max-row').hidden = settings.dims !== 'max';
  $('exact-row').hidden = settings.dims !== 'exact';

  const hasPdf = pdfs().length > 0;
  $('intro').hidden = items.length > 0;
  $('form').hidden = !items.length;
  $('f-task').hidden = !hasPdf || pics().length > 0;
  document.querySelector('input[name=task][value=pages]').parentElement.hidden = pdfs().length > 1;
  $('f-pages').hidden = job !== 'pages';
  $('f-fmt').hidden = hasPdf;
  $('f-paper').hidden = job !== 'join' || !pics().length;
  $('f-dims').hidden = job !== '';
  $('go-row').hidden = job === '';
  $('go').textContent = job && t({ size: 'goSize', join: 'goJoin', pages: 'goPages', jpg: 'goJpg' }[job]);
  const need = pdfs().some((i) => !i.doc) ? 'needOpen' : job === 'join' && hasPdf && items.length < 2 ? 'needMore' : job === 'pages' && !pdfs()[0].picked.size ? 'needPages' : '';
  $('go').disabled = !!need;
  $('go-hint').hidden = !need;
  $('go-hint').textContent = need && t(need);
  $('all').hidden = job !== '' || items.length < 2;
  $('all').textContent = t('downloadAll', items.length);
  const kind = hasPdf ? 'pdf' : 'pic';
  $('more').hidden = !items.length;
  if ($('more').dataset.kind !== kind) {
    $('more').dataset.kind = kind;
    $('more-links').replaceChildren(...linksTo(MORE[kind]).map(outside));
  }
}
/** A link to a tool on the website. */
function outside({ text, href }) {
  const a = el('a', '', text);
  Object.assign(a, { href, target: '_blank', rel: 'noopener' });
  return a;
}

// ---- Files on the list ---------------------------------------------------------
let next = 1;
const size = (b) => (b < 1024 * 1024 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(2)} MB`);
const base = (name, other) => name.replace(/[\p{Cc}\u2028\u2029]+/gu, ' ').replace(/\.[^.]{1,5}$/, '').trim().slice(0, 80) || other;
const fileName = (it) => `${it.name}.${EXT[it.fmt]}`;
/** Adds a line to the red box; an empty text clears it. */
const say = (text) => {
  $('msg').textContent = text && [$('msg').textContent, text].filter(Boolean).join('\n');
  $('msg').hidden = !text;
};

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
const btn = (cls, text, run) => {
  const b = el('button', `btn ${cls}`, text);
  b.type = 'button';
  b.addEventListener('click', () => run(b));
  return b;
};
const named = (b, label) => {
  b.title = label;
  b.setAttribute('aria-label', label);
  return b;
};

async function addPicture(blob, name) {
  let img;
  try {
    img = await decode(blob);
  } catch {
    say(t('notPicture', name));
    return null;
  }
  const it = { id: next++, kind: 'pic', name: base(name, 'picture'), blob, size: blob.size, px: `${img.width} × ${img.height} px`, el: el('article') };
  work({ op: 'load', id: it.id, img }, [img]);
  await put(it);
  return it;
}
async function addPdf(blob, name) {
  const it = { id: next++, kind: 'pdf', name: base(name, 'document'), size: blob.size, bytes: new Uint8Array(await blob.arrayBuffer()), picked: new Set(), el: el('article') };
  const opened = await unlock(it);
  if (opened === false) {
    say(t('badPdf', name));
    return other(name, linksTo(MORE.bad));
  }
  await put(it);
  return it;
}
/** Opens the file: true, 'new' or 'wrong' when a password is missing or not right, false when it is broken. */
async function unlock(it, password) {
  const { openPdf, drawPage } = await pdf();
  try {
    const { doc, pages, encrypted } = await openPdf(it.bytes, password);
    Object.assign(it, { doc, pages, encrypted, password });
  } catch (e) {
    return e.locked || false;
  }
  it.thumb = await drawPage(it.doc, 1, { fit: 340 }).then((p) => p.canvas, () => null);
  return true;
}
async function put(it) {
  stopRun();
  clearOut();
  items.push(it);
  $('list').append(it.el);
  await refresh();
}
/** Shows every file the way the job needs it, then the settings that go with it. */
async function refresh() {
  document.body.classList.toggle('busy', items.length > 0);
  show();
  drawThumbs();
  const job = task();
  await Promise.all(
    items.map((it) => {
      it.el.className = job || it.kind === 'pdf' ? `item small${job === 'join' && items.length > 1 ? ' move' : ''}` : `item${items.length === 1 ? ' one' : ''}`;
      if (job) return row(it);
      if (it.view === 'done') return null;
      return redo(it);
    }),
  );
}
const cross = (it, name) => named(btn('x', '×', () => remove(it)), `${t('remove')}: ${name}`);

/** A file that waits for the button: small picture, name, size, and its place in the order. */
function row(it) {
  // Files that arrive later draw this card again: keep what is being typed.
  const typing = it.form?.contains(document.activeElement) && document.activeElement;
  it.view = 'row';
  it.turn = (it.turn ?? 0) + 1;
  const pic = el('div', 'pic');
  if (it.kind === 'pic') {
    const im = el('img');
    im.src = it.src ??= URL.createObjectURL(it.blob);
    im.alt = '';
    pic.append(im);
  } else if (it.thumb) {
    const c = el('canvas');
    c.width = it.thumb.width;
    c.height = it.thumb.height;
    c.getContext('2d').drawImage(it.thumb, 0, 0);
    pic.append(c);
  } else pic.append(el('b', '', 'PDF'));
  const name = it.kind === 'pdf' ? `${it.name}.pdf` : it.name;
  const body = el('div');
  body.append(el('p', 'name', name), el('p', 'sub', [size(it.size), it.kind === 'pic' ? it.px : it.pages && (it.pages === 1 ? t('pages1') : t('pagesN', it.pages))].filter(Boolean).join(', ')));
  it.el.replaceChildren(pic, body);
  if (task() === 'join' && items.length > 1) {
    const at = items.indexOf(it);
    const moves = el('div', 'moves');
    const step = (sign, key, by, off) => {
      const b = named(btn('', sign, () => move(it, by)), `${t(key)}: ${name}`);
      b.disabled = off;
      moves.append(b);
    };
    step('↑', 'up', -1, at === 0);
    step('↓', 'down', 1, at === items.length - 1);
    it.el.append(moves);
  }
  if (it.kind === 'pdf' && !it.doc) it.el.append((it.form ??= passwordForm(it)));
  it.el.append(cross(it, name));
  if (typing && !it.doc) typing.focus();
}
function move(it, by) {
  stopRun();
  const at = items.indexOf(it);
  items.splice(at, 1);
  items.splice(at + by, 0, it);
  $('list').append(...items.map((i) => i.el));
  clearOut();
  refresh();
  const [up, down] = it.el.querySelectorAll('.moves button');
  (by < 0 ? (up.disabled ? down : up) : down.disabled ? up : down).focus();
}
function passwordForm(it) {
  const f = el('form', 'lock');
  const note = el('p', '', t(it.wrong ? 'wrongPassword' : 'locked'));
  const field = named(Object.assign(el('input'), { type: 'password', autocomplete: 'off', placeholder: t('password') }), t('password'));
  const go = el('button', 'btn sun', t('unlock'));
  f.append(note, field, go);
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    go.disabled = true;
    it.wrong = (await unlock(it, field.value)) !== true;
    it.form = null;
    await refresh();
    if (it.wrong) it.el.querySelector('input')?.focus();
  });
  return f;
}

/** A picture changed at once, with its result. */
async function redo(it) {
  const turn = (it.turn = (it.turn ?? 0) + 1);
  const s = { ...settings };
  if (it.view !== 'done') it.el.replaceChildren(el('p', 'sub', t('working')));
  it.view = 'done';
  it.el.classList.add('working');
  const out = await work({ op: 'convert', id: it.id, settings: s }).catch(() => null);
  if (!out && it.turn === turn && items.includes(it)) {
    say(t('notPicture', it.name));
    return remove(it);
  }
  if (it.turn !== turn || !items.includes(it)) return; // a newer setting is already on its way
  it.el.classList.remove('working');
  if (it.url) URL.revokeObjectURL(it.url);
  Object.assign(it, { old: false, out, fmt: s.fmt, url: URL.createObjectURL(out.blob) });
  const pic = el('div', 'pic');
  const im = el('img');
  im.src = it.url;
  im.alt = '';
  pic.append(im);
  const num = el('p', 'num', size(out.blob.size));
  if (out.blob.size < it.size) num.append(el('s', '', size(it.size)));
  const acts = el('div', 'row');
  acts.append(
    btn('sun', t('download'), () => save(it)),
    btn('plain', t('copy'), (b) => copy(it, b)),
  );
  const body = el('div');
  body.append(el('p', 'name', fileName(it)), num, el('p', 'sub', `${out.width} × ${out.height} px`));
  if (!out.fits) body.append(el('p', 'sub bad', t('tooBig')));
  body.append(acts);
  it.el.replaceChildren(pic, body, cross(it, fileName(it)));
}
let timer = 0;
function redoSoon() {
  // From this moment the files on the cards no longer match the settings.
  for (const it of items) {
    it.old = true;
    it.el.classList.add('working');
  }
  clearTimeout(timer);
  timer = setTimeout(() => !task() && items.forEach(redo), 220);
}
function download(url, name) {
  const a = el('a');
  a.href = url;
  a.download = name;
  a.click();
}
const save = (it) => download(it.url, fileName(it));
async function copy(it, b) {
  // The clipboard takes PNG only.
  const png = it.fmt === 'png' ? it.out.blob : (await work({ op: 'once', img: await createImageBitmap(it.out.blob), settings: { fmt: 'png', kb: 0, dims: 'keep' } })).blob;
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
  b.textContent = t('copied');
  setTimeout(() => (b.textContent = t('copy')), 1600);
}
function remove(it) {
  stopRun();
  for (const u of [it.url, it.src]) if (u) URL.revokeObjectURL(u);
  if (it.kind === 'pic') work({ op: 'drop', id: it.id });
  else if (it.doc) pdf().then((p) => p.closePdf(it.doc));
  it.el.remove();
  items = items.filter((x) => x !== it);
  clearOut();
  refresh();
}
$('all').addEventListener('click', async () => {
  for (const it of items.slice()) {
    while (items.includes(it) && !task() && (!it.url || it.old)) await new Promise((r) => setTimeout(r, 50));
    if (task()) return;
    if (items.includes(it)) save(it);
    await new Promise((r) => setTimeout(r, 250));
  }
});

// ---- Choosing pages --------------------------------------------------------------
/** "1-3, 5" for a set of page numbers, and back. */
const toText = (set) => {
  const parts = [];
  for (const n of [...set].sort((a, b) => a - b)) {
    const p = parts.at(-1);
    if (p && n === p[1] + 1) p[1] = n;
    else parts.push([n, n]);
  }
  return parts.map(([a, b]) => (a === b ? a : `${a}-${b}`)).join(', ');
};
const toSet = (text, most) => {
  const out = new Set();
  for (const [, a, b] of text.matchAll(/(\d+)(?:\s*[-–]\s*(\d+))?/g)) {
    const [lo, hi] = [+a, +(b ?? a)].sort((x, y) => x - y);
    for (let n = Math.max(1, lo); n <= Math.min(most, hi); n++) out.add(n);
  }
  return out;
};
let thumbsOf = null;
const seen = new IntersectionObserver(
  (list) => {
    for (const e of list)
      if (e.isIntersecting) {
        seen.unobserve(e.target);
        const it = thumbsOf;
        queue = queue.then(async () => {
          if (thumbsOf !== it || !it?.doc) return;
          const { canvas } = await (await pdf()).drawPage(it.doc, Number(e.target.value), { fit: 180 });
          e.target.prepend(canvas);
        }).catch(() => {}); // a page that cannot be drawn keeps its number
      }
  },
  { root: $('thumbs'), rootMargin: '120px' },
);
let queue = Promise.resolve();
function drawThumbs() {
  const it = task() === 'pages' ? pdfs()[0] : null;
  if (it === thumbsOf && (!it || $('thumbs').childElementCount === (it.pages ?? 0))) return;
  thumbsOf = it;
  seen.disconnect();
  $('thumbs').replaceChildren();
  if (!it?.doc) return;
  for (let n = 1; n <= it.pages; n++) {
    const b = el('button');
    Object.assign(b, { type: 'button', value: n });
    b.append(el('span', '', n));
    b.addEventListener('click', () => {
      it.picked.has(n) ? it.picked.delete(n) : it.picked.add(n);
      $('range').value = toText(it.picked);
      markPages();
    });
    $('thumbs').append(b);
    seen.observe(b);
  }
  $('range').value = toText(it.picked);
  markPages();
}
function markPages() {
  for (const b of $('thumbs').children) b.setAttribute('aria-pressed', thumbsOf.picked.has(Number(b.value)));
  clearOut();
  show();
}
$('range').addEventListener('input', (e) => {
  if (!thumbsOf) return;
  thumbsOf.picked = toSet(e.target.value, thumbsOf.pages);
  markPages();
});

// ---- The button --------------------------------------------------------------------
let running = null;
function stopRun() {
  if (!running) return;
  running.stopped = true;
  running = null;
  pdf().then((p) => p.stop());
  busy(false);
}
function busy(on) {
  $('go').hidden = on;
  $('run').hidden = !on;
  for (const f of $('form').querySelectorAll('fieldset')) f.disabled = on;
  $('run-text').textContent = t('working');
  $('bar').removeAttribute('value');
}
$('cancel').addEventListener('click', stopRun);
$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (running || $('go').disabled || !task()) return;
  const me = (running = { stopped: false });
  say('');
  clearOut();
  busy(true);
  const tell = (share, text) => {
    if (me.stopped) throw new Error('stopped');
    $('bar').value = share;
    $('run-text').textContent = text;
  };
  try {
    const files = await JOBS[task()](tell);
    if (me.stopped) return;
    await results(files, me);
  } catch (err) {
    if (!me.stopped) {
      console.warn(err);
      say(t('failed'));
    }
  } finally {
    if (running === me) {
      running = null;
      busy(false);
    }
  }
});

const limit = () => (settings[kbKey()] || 0) * 1024;
/** Brings a new PDF under the limit when there is one. */
async function fitted(blob, max, tell) {
  if (!max || blob.size <= max) return { blob, fits: true };
  const { openPdf, closePdf, shrink } = await pdf();
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const { doc, pages } = await openPdf(bytes);
  try {
    return await shrink({ bytes, doc }, max, (s, n) => tell(s, t('onPage', n, pages)));
  } finally {
    closePdf(doc);
  }
}
const JOBS = {
  async size(tell) {
    const { shrink } = await pdf();
    const list = pdfs();
    const out = [];
    for (const [i, it] of list.entries()) {
      const r = await shrink(it, limit(), (s, n) => tell((i + s) / list.length, `${list.length > 1 ? `${it.name}: ` : ''}${t('onPage', n, it.pages)}`));
      tell((i + 1) / list.length, t('working'));
      out.push({ ...r, password: it.password, open: !!it.password && r.how !== 'same', name: r.how === 'same' ? `${it.name}.pdf` : `${it.name}-${kbName(settings.sizeKb).replace(' ', '')}.pdf`, was: it.size });
    }
    return out;
  },
  async join(tell) {
    const max = limit();
    const half = max ? 0.5 : 1;
    const { paper } = settings;
    const parts = items.map((it) => async () => (it.kind === 'pdf' ? it : { bitmap: await decode(it.blob), paper }));
    const r = await (await pdf()).join(parts, (s, n) => tell(s * half, t('onFile', n, parts.length)));
    const f = await fitted(r.blob, max, (s, text) => tell(0.5 + s / 2, text));
    return [{ ...f, signed: r.signed, open: items.some((i) => i.password), name: `${items[0].name}${items.length > 1 ? '-joined' : ''}.pdf`, was: 0 }];
  },
  async pages(tell) {
    const it = pdfs()[0];
    const { pick } = await pdf();
    const max = limit();
    const all = [...it.picked].sort((a, b) => a - b);
    const sets = settings.split === 'each' ? all.map((n) => [n]) : [all];
    const out = [];
    for (const [i, set] of sets.entries()) {
      const step = (s, text) => tell((i + s) / sets.length, text);
      step(0, sets.length > 1 ? t('onPage', i + 1, sets.length) : t('working'));
      const r = await pick(it, set.map((n) => n - 1));
      const f = await fitted(r.blob, max, step);
      const tag = set.length === 1 ? `page-${String(set[0]).padStart(String(it.pages).length, '0')}` : 'pages';
      out.push({ ...f, signed: r.signed, open: !!it.password, name: `${it.name}-${tag}.pdf`, was: 0 });
    }
    return out;
  },
  async jpg(tell) {
    const { pagePicture } = await pdf();
    const list = pdfs();
    const total = list.reduce((n, it) => n + it.pages, 0);
    const out = [];
    for (const it of list)
      for (let n = 1; n <= it.pages; n++) {
        tell(out.length / total, t('onPage', out.length + 1, total));
        const img = await pagePicture(it.doc, n);
        const r = await work({ op: 'once', img, settings: { fmt: 'jpeg', kb: settings.jpgKb, dims: 'keep' } }, [img]);
        out.push({ blob: r.blob, fits: r.fits, name: `${it.name}${it.pages > 1 ? `-page-${String(n).padStart(String(it.pages).length, '0')}` : ''}.jpg`, was: 0 });
      }
    return out;
  },
};

// ---- Finished files -------------------------------------------------------------------
let made = [];
function clearOut() {
  made.forEach((f) => URL.revokeObjectURL(f.url));
  made = [];
  $('out').replaceChildren();
}
/** The same name twice would overwrite one in the ZIP: "name (2).pdf". */
function rename(files) {
  const used = new Set();
  for (const f of files) {
    const [, stem, ext] = /^(.*)(\.[a-z]+)$/s.exec(f.name);
    for (let n = 2; used.has(f.name.toLowerCase()); n++) f.name = `${stem} (${n})${ext}`;
    used.add(f.name.toLowerCase());
  }
}
const NOTES = { same: 'howSame', packed: 'howPacked', pictures: 'howPictures', pages: 'howPages' };
async function results(files, me) {
  rename(files);
  const cards = [];
  for (const f of files) {
    const isPdf = f.name.endsWith('.pdf');
    let head = null;
    let pages = 0;
    if (isPdf) {
      // Opening the new file again proves that it works, and gives its first page.
      const { openPdf, drawPage, closePdf } = await pdf();
      const o = await openPdf(new Uint8Array(await f.blob.arrayBuffer()), f.password);
      pages = o.pages;
      if (files.length <= 4) head = (await drawPage(o.doc, 1, { fit: 700 })).canvas;
      closePdf(o.doc);
    }
    f.url = URL.createObjectURL(f.blob);
    if (!isPdf) {
      head = el('img');
      head.src = f.url;
      head.alt = '';
    }
    const card = el('article', `item${files.length === 1 ? ' one' : ''}`);
    const pic = el('div', 'pic');
    pic.append(head ?? el('b', '', 'PDF'));
    const body = el('div');
    const num = el('p', 'num', size(f.blob.size));
    if (f.was > f.blob.size) num.append(el('s', '', size(f.was)));
    body.append(el('p', 'name', f.name), num, el('p', 'sub', pages ? (pages === 1 ? t('pages1') : t('pagesN', pages)) : ''));
    if (!f.fits) body.append(el('p', 'note bad', t(isPdf ? 'notFit' : 'tooBig')));
    if (f.how) body.append(el('p', 'note', t(NOTES[f.how]) + (f.dpi && f.dpi < 115 ? ` ${t('checkText')}` : '')));
    if (f.signed && f.how !== 'same') body.append(el('p', 'note bad', t('wasSigned')));
    if (f.open) body.append(el('p', 'note bad', t('noPassword')));
    const acts = el('div', 'row');
    const view = el('a', 'btn plain link', t('view'));
    Object.assign(view, { href: f.url, target: '_blank' });
    acts.append(btn('sun', t('download'), () => download(f.url, f.name)), view);
    body.append(acts);
    card.append(pic, body);
    cards.push(card);
  }
  if (me.stopped) return files.forEach((f) => URL.revokeObjectURL(f.url));
  made = files;
  const top = files.length > 1 ? [btn('sun wide', t('downloadZip', files.length), zipAll)] : [];
  $('out').replaceChildren(...top, ...cards);
  $('out').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}
async function zipAll(b) {
  b.disabled = true;
  const { zip } = await import('./zip.js');
  const url = URL.createObjectURL(await zip(made));
  download(url, `${made[0].name.replace(/(-page-\d+)?\.[a-z]+$/, '')}.zip`);
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  b.disabled = false;
}

// ---- Files: choose, drop, paste ----------------------------------------------
/** Looks at the file itself first: downloads often carry a wrong name. */
async function add(blob, name) {
  const start = new TextDecoder('latin1').decode(await blob.slice(0, 1024).arrayBuffer());
  if (start.includes('%PDF-')) return addPdf(blob, name);
  if (known(name) || !(blob.type.startsWith('image/') || /\.(jpe?g|jfif|png|webp|gif|bmp|svg|avif|ico)$/i.test(name))) return other(name);
  return addPicture(blob, name);
}
function other(name, tools = toolsFor(name)) {
  const card = el('article', 'other');
  const links = el('div', 'links');
  links.append(...tools.map(outside));
  card.append(el('p', 'name', name), el('p', 'sub', t('onSite')), links, named(btn('x', '×', () => card.remove()), `${t('remove')}: ${name}`));
  $('others').prepend(card);
  return null;
}
async function addFiles(files) {
  say('');
  for (const f of files) {
    // A folder looks like a file until it is read.
    await add(f, f.name || 'picture').catch(() => say(t('unreadable', f.name)));
  }
}
$('drop').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', (e) => {
  addFiles([...e.target.files]);
  e.target.value = '';
});
addEventListener('dragover', (e) => {
  e.preventDefault();
  document.body.classList.add('over');
});
addEventListener('dragleave', (e) => !e.relatedTarget && document.body.classList.remove('over'));
addEventListener('drop', (e) => {
  e.preventDefault();
  document.body.classList.remove('over');
  const files = [...e.dataTransfer.files];
  if (files.length) return addFiles(files);
  // A picture dragged out of a web page arrives as an address.
  const src = new DOMParser().parseFromString(e.dataTransfer.getData('text/html'), 'text/html').querySelector('img')?.src || e.dataTransfer.getData('text/uri-list').split('\n')[0];
  if (src) open({ src, tabId: -1 });
});
addEventListener('paste', (e) => {
  const files = [...e.clipboardData.files];
  if (files.length) addFiles(files);
});

// ---- Files from web pages --------------------------------------------------
const nameOf = (src) => {
  if (!/^https?:/.test(src)) return 'picture';
  try {
    return decodeURIComponent(new URL(src).pathname.split('/').pop()).replace(/[\\/:*?"<>|]+/g, '-') || 'picture';
  } catch {
    return 'picture';
  }
};
/** Runs inside the page the click was on; a page may read its own files. */
const readInPage = async (src) => {
  try {
    const r = await fetch(src);
    if (!r.ok) return null;
    const b = await r.blob();
    return await new Promise((done) => {
      const f = new FileReader();
      f.onload = () => done(f.result);
      f.onerror = () => done(null);
      f.readAsDataURL(b);
    });
  } catch {
    return null;
  }
};
const get = async (src, credentials = 'omit') => {
  const r = await fetch(src, { credentials });
  if (!r.ok) throw new Error(String(r.status));
  return r.blob();
};
async function fetchFile(job) {
  if (/^data:/.test(job.src)) return get(job.src);
  const pattern = /^https?:/.test(job.src) ? new URL(job.src).origin + '/*' : null;
  if (pattern && (await chrome.permissions.contains({ origins: [pattern] }))) return get(job.src, 'include'); // allowed: also files behind the user's own login
  if (job.tabId >= 0) {
    const [r] = await chrome.scripting.executeScript({ target: { tabId: job.tabId, frameIds: [job.frameId ?? 0] }, func: readInPage, args: [job.src] }).catch(() => []);
    if (r?.result) return get(r.result);
  }
  if (pattern) return get(job.src).catch(() => null); // open to everyone, or null: ask first
  throw new Error('unreadable');
}

let waiting = null;
let line = Promise.resolve();
async function open(job) {
  say('');
  $('ask').hidden = true;
  let blob;
  try {
    blob = await fetchFile(job);
  } catch {
    return say(t('cannotOpen'));
  }
  if (!blob) {
    waiting = job;
    $('ask-text').textContent = t('askSite', new URL(job.src).hostname);
    $('ask').hidden = false;
    $('allow').focus();
    return;
  }
  // Files may load side by side, but each one is changed and saved before the next one starts.
  line = line.catch(() => {}).then(async () => {
    const [kind, value] = (job.action ?? '').split(':');
    // A choice from the menu is for this picture; it shows in the panel but is not remembered.
    if (kind === 'kb') Object.assign(settings, { kb: Number(value), fmt: 'jpeg', dims: 'keep' });
    if (kind === 'fmt') Object.assign(settings, { kb: 0, fmt: value, dims: 'keep' });
    if (kind) clearItems();
    const it = await add(blob, nameOf(job.src));
    if (it?.url && value) save(it);
  });
}
$('allow').addEventListener('click', async () => {
  const job = waiting;
  const ok = await chrome.permissions.request({ origins: [new URL(job.src).origin + '/*'] });
  if (!ok) return;
  $('ask').hidden = true;
  open(job);
});
$('skip').addEventListener('click', () => ($('ask').hidden = true));

function clearItems() {
  items.slice().forEach(remove);
  $('others').replaceChildren();
}
let last = '';
const here = (await chrome.windows.getCurrent()).id;
function take(job) {
  if (job?.windowId && job.windowId !== here) return; // the panel of another window does it
  if (!job || job.id === last || Date.now() - job.at > 60_000) return;
  last = job.id;
  chrome.storage.session.remove('job');
  open(job);
}
chrome.storage.session.onChanged.addListener((c) => take(c.job?.newValue));
take((await chrome.storage.session.get('job')).job);
show();
document.documentElement.dataset.ready = '1';
