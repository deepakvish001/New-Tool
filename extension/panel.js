import { decode, EXT } from './engine.js';

const worker = new Worker('worker.js', { type: 'module' });
const calls = new Map();
let callId = 0;
worker.onmessage = ({ data }) => {
  const c = calls.get(data.call);
  calls.delete(data.call);
  if (data.error) c.reject(new Error(data.error));
  else c.resolve(data.out);
};
const work = (message, give = []) =>
  new Promise((resolve, reject) => {
    calls.set(++callId, { resolve, reject });
    worker.postMessage({ call: callId, ...message }, give);
  });

const t = (k, ...a) => chrome.i18n.getMessage(k, a.map(String));
const $ = (id) => document.getElementById(id);
document.documentElement.lang = chrome.i18n.getUILanguage();
document.querySelectorAll('[data-t]').forEach((el) => (el.textContent = t(el.dataset.t)));

// ---- Settings ---------------------------------------------------------------
const PRESETS = [20, 50, 100, 200, 500, 0];
const settings = { kb: 50, fmt: 'jpeg', dims: 'keep', max: 1200, w: 600, h: 600 };
Object.assign(settings, (await chrome.storage.local.get('settings')).settings);

function choices(box, name, list, pick) {
  box.append(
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
  Object.assign(settings, change);
  show();
  chrome.storage.local.set({ settings });
  redoSoon();
};
choices($('kbs'), 'kb', PRESETS.map((n) => [n, n ? `${n} KB` : t('noLimit')]), (kb) => set({ kb }));
choices($('fmts'), 'fmt', [['jpeg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP']], (fmt) => set({ fmt }));
choices($('dims'), 'dims', [['keep', t('keep')], ['max', t('fit')], ['exact', t('exact')]], (dims) => set({ dims }));
for (const [id, key] of [['kb', 'kb'], ['max', 'max'], ['w', 'w'], ['h', 'h']])
  $(id).addEventListener('input', (e) => {
    const n = Math.round(Number(e.target.value));
    if (n >= Number(e.target.min) && n <= Number(e.target.max)) set({ [key]: n });
  });
$('form').addEventListener('submit', (e) => e.preventDefault());

function show() {
  const mark = (name, value) => document.querySelectorAll(`input[name=${name}]`).forEach((i) => (i.checked = i.value === String(value)));
  mark('kb', settings.kb);
  mark('fmt', settings.fmt);
  mark('dims', settings.dims);
  const fill = (id, v) => document.activeElement !== $(id) && ($(id).value = v || '');
  fill('kb', settings.kb);
  fill('max', settings.max);
  fill('w', settings.w);
  fill('h', settings.h);
  $('max-row').hidden = settings.dims !== 'max';
  $('exact-row').hidden = settings.dims !== 'exact';
}
show();

// ---- Pictures ---------------------------------------------------------------
/** @type {{ id: number, name: string, size: number, out?: any, url?: string, el: HTMLElement }[]} */
let items = [];
let next = 1;
const size = (b) => (b < 1024 * 1024 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(2)} MB`);
const fileName = (it) => `${it.name}.${EXT[it.fmt]}`;
const say = (text) => (($('msg').textContent = text), ($('msg').hidden = !text));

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

async function add(blob, name) {
  let img;
  try {
    img = await decode(blob);
  } catch {
    say(t('notPicture', name));
    return null;
  }
  const it = { id: next++, name: name.replace(/\.[^.]{1,5}$/, '').slice(0, 80) || 'picture', size: blob.size, el: el('article', 'item') };
  work({ op: 'load', id: it.id, img }, [img]);
  items.push(it);
  $('list').append(it.el);
  layout();
  await redo(it);
  return it;
}
function layout() {
  document.body.classList.toggle('busy', items.length > 0);
  items.forEach((it) => it.el.classList.toggle('one', items.length === 1));
  $('all').hidden = items.length < 2;
  $('all').textContent = t('downloadAll', items.length);
}

async function redo(it) {
  const turn = (it.turn = (it.turn ?? 0) + 1);
  const s = { ...settings };
  if (!it.out) it.el.replaceChildren(el('p', 'sub', t('working')));
  it.el.classList.add('working');
  const out = await work({ op: 'convert', id: it.id, settings: s });
  if (it.turn !== turn || !items.includes(it)) return; // a newer setting is already on its way
  it.el.classList.remove('working');
  if (it.url) URL.revokeObjectURL(it.url);
  Object.assign(it, { out, fmt: s.fmt, url: URL.createObjectURL(out.blob) });
  const pic = el('div', 'pic');
  const im = el('img');
  im.src = it.url;
  im.alt = '';
  pic.append(im);
  const num = el('p', 'num', size(out.blob.size));
  if (out.blob.size < it.size) num.append(el('s', '', size(it.size)));
  const row = el('div', 'row');
  row.append(
    btn('sun', t('download'), () => save(it)),
    btn('plain', t('copy'), (b) => copy(it, b)),
  );
  const x = btn('x', '×', () => remove(it));
  x.title = t('remove');
  x.setAttribute('aria-label', `${t('remove')}: ${fileName(it)}`);
  const body = el('div');
  body.append(el('p', 'name', fileName(it)), num, el('p', 'sub', `${out.width} × ${out.height} px`));
  if (!out.fits) body.append(el('p', 'sub bad', t('tooBig')));
  body.append(row);
  it.el.replaceChildren(pic, body, x);
}
let timer = 0;
function redoSoon() {
  clearTimeout(timer);
  timer = setTimeout(() => items.forEach(redo), 220);
}
function save(it) {
  const a = el('a');
  a.href = it.url;
  a.download = fileName(it);
  a.click();
}
async function copy(it, b) {
  // The clipboard takes PNG only.
  const png = it.fmt === 'png' ? it.out.blob : (await work({ op: 'once', img: await createImageBitmap(it.out.blob), settings: { fmt: 'png', kb: 0, dims: 'keep' } })).blob;
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
  b.textContent = t('copied');
  setTimeout(() => (b.textContent = t('copy')), 1600);
}
function remove(it) {
  if (it.url) URL.revokeObjectURL(it.url);
  work({ op: 'drop', id: it.id });
  it.el.remove();
  items = items.filter((x) => x !== it);
  layout();
}
$('all').addEventListener('click', async () => {
  for (const it of items) {
    if (it.url) save(it);
    await new Promise((r) => setTimeout(r, 250));
  }
});

// ---- Files: choose, drop, paste ----------------------------------------------
async function addFiles(files) {
  say('');
  for (const f of files) await add(f, f.name || 'picture');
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
  const files = [...e.clipboardData.files].filter((f) => f.type.startsWith('image/'));
  if (files.length) addFiles(files);
});

// ---- Pictures from web pages --------------------------------------------------
const nameOf = (src) => {
  if (!/^https?:/.test(src)) return 'picture';
  try {
    return decodeURIComponent(new URL(src).pathname.split('/').pop()).replace(/[\\/:*?"<>|]+/g, '-') || 'picture';
  } catch {
    return 'picture';
  }
};
/** Runs inside the page that shows the picture; it may read its own pictures. */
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
const get = async (src) => {
  const r = await fetch(src, { credentials: 'omit' });
  if (!r.ok) throw new Error(String(r.status));
  return r.blob();
};
async function fetchPicture(job) {
  if (/^data:/.test(job.src)) return get(job.src);
  const pattern = /^https?:/.test(job.src) ? new URL(job.src).origin + '/*' : null;
  if (pattern && (await chrome.permissions.contains({ origins: [pattern] }))) return get(job.src);
  if (job.tabId >= 0) {
    const [r] = await chrome.scripting.executeScript({ target: { tabId: job.tabId, frameIds: [job.frameId ?? 0] }, func: readInPage, args: [job.src] }).catch(() => []);
    if (r?.result) return get(r.result);
  }
  if (pattern) return get(job.src).catch(() => null); // open to everyone, or null: ask first
  throw new Error('unreadable');
}

let waiting = null;
async function open(job) {
  say('');
  $('ask').hidden = true;
  let blob;
  try {
    blob = await fetchPicture(job);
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
  const it = await add(blob, nameOf(job.src));
  if (it && /^(kb|fmt):/.test(job.action ?? '')) save(it);
}
$('allow').addEventListener('click', async () => {
  const job = waiting;
  const ok = await chrome.permissions.request({ origins: [new URL(job.src).origin + '/*'] });
  if (!ok) return;
  $('ask').hidden = true;
  open(job);
});
$('skip').addEventListener('click', () => ($('ask').hidden = true));

let last = '';
function take(job) {
  if (!job || job.id === last || Date.now() - job.at > 60_000) return;
  last = job.id;
  chrome.storage.session.remove('job');
  const [kind, value] = job.action.split(':');
  // A choice from the menu is for this picture; it shows in the panel but is not remembered.
  if (kind === 'kb') Object.assign(settings, { kb: Number(value), fmt: 'jpeg', dims: 'keep' });
  if (kind === 'fmt') Object.assign(settings, { kb: 0, fmt: value, dims: 'keep' });
  show();
  items.slice().forEach(remove);
  open(job);
}
chrome.storage.session.onChanged.addListener((c) => take(c.job?.newValue));
take((await chrome.storage.session.get('job')).job);
document.documentElement.dataset.ready = '1';
