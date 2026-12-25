// Home page, English and Hindi: search with ready-made jobs, file drop, own tools, living tiles, tabs, install button.
import { act } from './app';
import { hindiJob, jobHtml, loadIndex, resultHtml, search, type IndexTool } from './search';
import { installButton } from './install';
import { getFavorites, getRecent, saveHandoff, takeHandoff } from '../lib/storage';
import { kindOf } from '../lib/kinds';
import { presetQuery } from '../lib/preset';
import { cancelMissed, missedSearch } from './metrics';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const lang = root.lang === 'hi' ? 'hi' : 'en';
const prefix = lang === 'hi' ? '/hi/tools/' : '/tools/';
const W = {
  en: {
    none: (q: string) => `Nothing matches “${q}”. Try a shorter word, like pdf or loan.`, ask: 'Request this tool', files: (n: number) => `${n} files`,
    open: (f: string, n: number) => (n ? `${f}: ${n} tools can open this` : `${f}: no tool opens this file type yet`), tax: (t: string) => `with ${t} GST`,
    examples: ['photo to 50 KB', 'merge pdf', '18% gst on 2500', 'kg to lbs', 'photo ko 20 kb karo', '10 lakh loan 8.5% 20 saal', 'ssc photo'],
  },
  hi: {
    none: (q: string) => `“${q}” हिन्दी टूलों में नहीं मिला। छोटा शब्द लिखकर देखें, जैसे फ़ोटो या लोन।`, ask: 'यह टूल माँगें', files: (n: number) => `${n} फ़ाइलें`,
    open: (f: string, n: number) => (n ? `${f}: इसे ${n} टूल खोल सकते हैं` : `${f}: ऐसी फ़ाइल खोलने वाला टूल अभी हिन्दी में नहीं है`), tax: (t: string) => `इसमें ${t} GST`,
    examples: ['फ़ोटो को 50 KB करो', 'pdf jodo', '2500 पर 18% gst', 'photo ko 20 kb karo', 'शादी का बायोडाटा', '10 लाख का लोन 8.5% 20 साल', 'ssc photo'],
  },
}[lang];
const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const $$ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
/** Parts that can wait start one by one, each in its own short task. */
const waiting: (() => void)[] = [];
const later = (f: () => void) => {
  waiting.push(f);
  if (waiting.length === 1)
    setTimeout(function next() {
      waiting[0]();
      waiting.shift();
      if (waiting.length) setTimeout(next);
    });
};

// ---- Own tools. The room for them is held by the script in the page's head. ----
const own = [...new Set([...getFavorites(), ...getRecent()])];
if (own.length)
  loadIndex(lang).then((idx) => {
    const tools = own.map((s) => idx.bySlug[s]).filter(Boolean).slice(0, 6);
    if (!tools.length) return void delete root.dataset.own;
    $('[data-mine-list]').innerHTML = tools.slice(0, innerWidth <= 700 ? 4 : innerWidth <= 1240 ? 4 : 6).map((t) => `<a class="quick-link" href="${prefix}${t.slug}/" data-c="${t.cat}"><span class="tile">${idx.cats[t.cat].svg}</span><span></span></a>`).join('');
    $$('[data-mine-list] .quick-link > span:last-child').forEach((el, i) => (el.textContent = tools[i].name));
  });

// ---- Search ----
const box = $('[data-udrop]');
const find = $<HTMLInputElement>('[data-find]');
const input = $<HTMLInputElement>('[data-ud-input]');
const results = $('[data-ud-results]');
let pending: File[] = [];

function note(text: string) {
  const p = document.createElement('p');
  p.className = 'note';
  p.textContent = text;
  return p;
}
/** Categories that hold a result light up in the menu, tiles of other kinds step back. */
function light(cats: Set<string> | null) {
  root.toggleAttribute('data-finding', !!cats?.size);
  $$('.menu-row.cat, .living').forEach((el) => el.classList.toggle('on', !!cats?.has(el.dataset.c!)));
}
const catsOf = (list: IndexTool[]) => new Set(list.map((t) => t.cat));
function close() {
  results.hidden = true;
  light(null);
}

async function runSearch() {
  const q = find.value.trim();
  pending = [];
  if (!q) return close();
  const idx = await loadIndex(lang);
  if (find.value.trim() !== q) return;
  const list = search(idx, q, 8);
  const intent = await import('../lib/intent').catch(() => null); // not there offline: plain search still works
  if (find.value.trim() !== q) return;
  const jobs = (intent?.understand(q) ?? []).filter((j) => lang === 'hi' || idx.bySlug[j.slug]).slice(0, 2);
  const rows = list.filter((t) => !jobs.some((j) => j.slug === t.slug));
  light(catsOf([...jobs.map((j) => idx.bySlug[j.slug]).filter(Boolean), ...rows]));
  results.hidden = false;
  if (rows.length || jobs.length) {
    // "photo to 50 KB": a first row that opens the tool already set up.
    results.innerHTML =
      jobs.map((j, i) => jobHtml(lang === 'hi' ? hindiJob(j, idx, presetQuery(j.set)) : { title: j.title, href: `/tools/${j.slug}/${presetQuery(j.set)}`, sub: idx.bySlug[j.slug].name, cat: idx.bySlug[j.slug].cat }, idx.cats, i)).join('') +
      rows.slice(0, 7).map((t, i) => resultHtml(t, idx.cats, i + jobs.length, prefix)).join('');
    cancelMissed();
  } else {
    const ask = document.createElement('button');
    ask.type = 'button';
    ask.className = 'btn';
    ask.dataset.requestTool = q;
    ask.textContent = W.ask;
    const n = note(W.none(q));
    n.append(document.createElement('br'), ask);
    results.replaceChildren(n);
    missedSearch(q, lang === 'hi' ? 'hindi' : 'home');
  }
}

/** Which tools can open these files. */
async function show(files: File[]) {
  if (!files.length) return;
  const idx = await loadIndex(lang);
  pending = files;
  find.value = '';
  const kinds = new Set(files.flatMap(kindOf));
  const primary = kindOf(files[0])[0];
  const matches = idx.tools
    .filter((t) => t.accepts.some((a) => kinds.has(a)))
    .sort((a, b) => {
      const pa = a.accepts.includes(primary) ? 0 : 1;
      const pb = b.accepts.includes(primary) ? 0 : 1;
      return pa - pb || (a.rank || 999) - (b.rank || 999) || a.name.localeCompare(b.name);
    });
  light(catsOf(matches));
  const label = files.length === 1 ? files[0].name : W.files(files.length);
  results.hidden = false;
  results.innerHTML = matches.slice(0, 40).map((t, i) => resultHtml(t, idx.cats, Math.min(i, 8), prefix)).join('');
  results.prepend(note(W.open(label, matches.length)));
  if (scrollY > 200) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
}

results.addEventListener('click', async (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a.hit');
  if (!a || !pending.length) return;
  e.preventDefault();
  await saveHandoff(pending).catch(() => {}); // no storage: the tool still opens, without the file
  location.href = a.getAttribute('href') + '?handoff=1';
});
find.addEventListener('input', runSearch);
find.addEventListener('focus', () => {
  loadIndex(lang);
  import('../lib/intent').catch(() => {});
  if (find.value) runSearch();
});
box.addEventListener('keydown', (e) => {
  const hits = $$<HTMLAnchorElement>('a.hit', results);
  const at = hits.indexOf(document.activeElement as HTMLAnchorElement);
  if (e.key === 'ArrowDown' && hits.length && !results.hidden) {
    e.preventDefault();
    hits[Math.min(at + 1, hits.length - 1)].focus();
  } else if (e.key === 'ArrowUp' && at >= 0) {
    e.preventDefault();
    if (at) hits[at - 1].focus();
    else find.focus();
  } else if (e.key === 'Enter' && document.activeElement === find && !results.hidden) hits[0]?.click();
  else if (e.key === 'Escape' && !results.hidden) {
    find.value = '';
    pending = [];
    close();
    find.focus();
  }
});
document.addEventListener('pointerdown', (e) => {
  if (!results.hidden && !pending.length && !(e.target as HTMLElement).closest('[data-udrop], dialog, [data-open-search]')) close();
});
$('[data-ud-pick]').addEventListener('click', () => input.click());
input.addEventListener('change', () => {
  show([...(input.files ?? [])]);
  input.value = '';
});
// The whole page accepts a dropped or pasted file.
document.addEventListener('dragover', (e) => {
  e.preventDefault();
  box.classList.add('dragover');
});
document.addEventListener('dragleave', (e) => {
  if (!e.relatedTarget) box.classList.remove('dragover');
});
document.addEventListener('drop', (e) => {
  e.preventDefault();
  box.classList.remove('dragover');
  show([...(e.dataTransfer?.files ?? [])]);
});
document.addEventListener('paste', (e) => {
  const files = [...(e.clipboardData?.files ?? [])];
  if (files.length) show(files);
});

// Files shared from a phone app, or opened with the installed app
if (new URLSearchParams(location.search).has('shared')) {
  history.replaceState(null, '', location.pathname);
  takeHandoff('shared').then((f) => show(f));
}
(window as any).launchQueue?.setConsumer(async (p: any) => {
  if (p.files?.length) show(await Promise.all(p.files.map((f: any) => f.getFile())));
});

// Examples type themselves until the box is used.
if (!calm)
  later(() => {
    // Whole letters, so a Hindi vowel sign never stands without its letter. English does without: it takes long to load.
    const cut = lang === 'hi' && 'Segmenter' in Intl ? new Intl.Segmenter() : null;
    const examples = W.examples.map((x) => (cut ? [...cut.segment(x)].map((p) => p.segment) : [...x]));
    let w = 0;
    let n = examples[0].length;
    let dir = -1;
    let hold = 40;
    const timer = setInterval(() => {
      if (document.hidden || find.value) return;
      if (document.activeElement === find || w > examples.length) {
        clearInterval(timer);
        find.placeholder = W.examples[0];
        return;
      }
      if (hold-- > 0) return;
      n += dir;
      if (n <= 0) {
        dir = 1;
        w++;
      }
      const word = examples[w % examples.length];
      if (dir === 1 && n >= word.length) {
        dir = -1;
        hold = 24;
      }
      find.placeholder = word.slice(0, Math.max(0, n)).join('') || ' ';
    }, 70);
  });

// ---- Living tiles ----
// 12,34,567 without the browser's number tables, which take long to load on a slow phone.
const group = (n: number) => String(Math.round(n)).replace(/(\d)(?=(\d\d)+\d$)/g, '$1,');
const inr = (n: number) => '₹' + group(n);
const FORMAT: Record<string, (n: number) => string> = { kb: (n) => (n > 1000 ? (n / 1000).toFixed(1) + ' MB' : Math.round(n / 10) * 10 + ' KB'), int: group, inr };
const turnOf = new WeakMap<Element, number>();
/** Runs a figure from a to b. */
function count(el: HTMLElement, a: number, b: number, format: string, ms = 900, delay = 0) {
  const id = (turnOf.get(el) ?? 0) + 1;
  turnOf.set(el, id);
  const f = FORMAT[format];
  if (calm) return void (el.textContent = f(b));
  const t0 = performance.now() + delay;
  el.textContent = f(a);
  const step = (t: number) => {
    if (turnOf.get(el) !== id) return;
    const p = Math.min(1, Math.max(0, (t - t0) / ms));
    el.textContent = f(a + (b - a) * (1 - (1 - p) ** 3));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function scramble(el: HTMLElement) {
  const word = (el.dataset.word ??= el.textContent!);
  const abc = 'abcdefghkmnpqrstuvwxyzABCDEFGHKMNPQRSTUVWXYZ23456789#%&@';
  let i = 0;
  const timer = setInterval(() => {
    i++;
    const done = i / 1.6;
    el.textContent = done > word.length ? word : [...word].map((c, k) => (k < done ? c : abc[(Math.random() * abc.length) | 0])).join('');
    if (done > word.length) clearInterval(timer);
  }, 38);
}

const gst = $('[data-gst]');
let showGst = (_from?: number) => {};
later(() => {
  const amount = $<HTMLInputElement>('input', gst);
  const rates = $$('.gst-rates button', gst);
  let last = 2950;
  showGst = (from?: number) => {
    const v = +amount.value.replace(/[^\d.]/g, '') || 0;
    const r = parseFloat(rates.find((b) => b.getAttribute('aria-pressed') === 'true')!.textContent!);
    const total = v * (1 + r / 100);
    count($('[data-total]', gst), from === undefined ? last : v, total, 'inr', 600, from === undefined ? 0 : 250);
    last = total;
    $('.gst-bar', gst).style.setProperty('--t', String(r / 100));
    $('[data-tax]', gst).textContent = W.tax(inr((v * r) / 100));
    $<HTMLAnchorElement>('[data-gst-more]', gst).href = `${prefix}gst-calculator/` + (v ? presetQuery({ amount: v, mode: 'add', rate: r }) : '');
  };
  rates.forEach((b) =>
    b.addEventListener('click', () => {
      rates.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      showGst();
    }),
  );
  amount.addEventListener('input', () => showGst());
  if (amount.value !== amount.defaultValue) showGst();
});

const tiles = $$('[data-living]');
const busyTiles = new WeakSet<Element>();
/** Runs a tile's scene once. */
function play(tile: HTMLElement) {
  if (calm || busyTiles.has(tile) || document.hidden) return;
  busyTiles.add(tile);
  const art = tile.querySelector('.art');
  art?.classList.add('playing');
  tile.classList.add('acting');
  $$('[data-count]', tile).forEach((el) => {
    const [a, b, f] = el.dataset.count!.split(',');
    count(el, +a, +b, f, f === 'kb' ? 1400 : 900, f === 'kb' ? 150 : 0);
  });
  $$('[data-scramble]', tile).forEach(scramble);
  if (tile === gst && !tile.contains(document.activeElement)) showGst(0);
  setTimeout(() => {
    art?.classList.remove('playing');
    tile.classList.remove('acting');
    busyTiles.delete(tile);
  }, 2500);
}
if (!calm)
  later(() => {
    let moved = 0;
    addEventListener('scroll', () => (moved = performance.now()), { passive: true });
    tiles.forEach((t) => {
      t.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && play(t));
      if (t !== gst) t.addEventListener('focusin', () => play(t));
    });
    // One tile at a time, only while it can be seen, and after two rounds the wall rests.
    const inView = new Set<HTMLElement>();
    const seen = new IntersectionObserver((list) => list.forEach((x) => (x.isIntersecting ? inView.add(x.target as HTMLElement) : inView.delete(x.target as HTMLElement))), { threshold: 0.55 });
    tiles.forEach((t) => seen.observe(t));
    const runs = new Map(tiles.map((t) => [t, 0]));
    const next = () => {
      const left = tiles.filter((t) => runs.get(t)! < 2);
      if (!left.length) return;
      const quiet = performance.now() - moved > 180 && !document.hidden && document.activeElement !== find;
      const t = quiet ? left.filter((x) => inView.has(x)).sort((a, b) => runs.get(a)! - runs.get(b)!)[0] : undefined;
      if (t) {
        play(t);
        runs.set(t, runs.get(t)! + 1);
      }
      setTimeout(next, !t ? 400 : runs.get(t)! > 1 ? 2600 : 720);
    };
    setTimeout(next, 900);
  });

// ---- Tabs: a green copy of the row is uncovered over the chosen tab ----
later(() =>
  $$('[data-tabs]').forEach((bar) => {
    const row = $('[role=tablist]', bar);
    const tabs = $$('[role=tab]', bar);
    const cover = document.createElement('div');
    cover.className = 'tabs-cover';
    cover.setAttribute('aria-hidden', 'true');
    cover.append(...tabs.map((t) => Object.assign(document.createElement('span'), { textContent: t.textContent })));
    bar.append(cover);
    bar.classList.add('sliding');
    const place = (t: HTMLElement) => {
      const left = t.getBoundingClientRect().left - row.getBoundingClientRect().left;
      cover.style.clipPath = `inset(0 ${row.offsetWidth - left - t.offsetWidth}px 0 ${left}px round 99px)`;
    };
    const choose = (t: HTMLElement) => {
      for (const x of tabs) {
        const on = x === t;
        x.setAttribute('aria-selected', String(on));
        x.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(x.getAttribute('aria-controls')!)!;
        panel.hidden = !on;
        if (!on) continue;
        $$('.tool-row', panel).forEach((r, i) => r.style.setProperty('--n', String(i)));
        panel.classList.add('arrive');
        act(panel.querySelector('.art'));
      }
      place(t);
      bar.scrollTo({ left: t.offsetLeft - bar.clientWidth / 2 + t.offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => choose(t));
      t.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        const to = tabs[(i + d + tabs.length) % tabs.length];
        to.focus();
        choose(to);
      });
    });
    new ResizeObserver(() => place(tabs.find((t) => t.getAttribute('aria-selected') === 'true')!)).observe(row);
  }),
);

installButton();
