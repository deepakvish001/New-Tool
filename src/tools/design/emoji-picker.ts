import type { ToolMount } from '../types';
import { h, panel, stack, setChildren, input, copyText, toast, persisted, button, textarea, copyButton, checkbox } from '../../lib/ui';
import { ensureStyles } from './_css';
import { EMOJI_GROUPS } from './_emoji';

interface E {
  e: string;
  name: string;
  kw: string;
  sub: string;
  tone: boolean;
  group: number;
}
let cache: E[] | null = null;
function all(): E[] {
  if (cache) return cache;
  const out: E[] = [];
  EMOJI_GROUPS.forEach((g, gi) => {
    let sub = '';
    for (const line of g.data.split('\n')) {
      if (line.startsWith('@')) {
        sub = line.slice(1);
        continue;
      }
      const [em, name, kw = ''] = line.split('\t');
      const tone = em.endsWith('*');
      out.push({ e: tone ? em.slice(0, -1) : em, name, kw: kw.replace(/,/g, ' '), sub: sub.replace(/-/g, ' '), tone, group: gi });
    }
  });
  return (cache = out);
}

const TONES = [
  { mod: '', label: 'Default', sw: '#ffcc22' },
  { mod: '\u{1F3FB}', label: 'Light', sw: '#f7dece' },
  { mod: '\u{1F3FC}', label: 'Medium-light', sw: '#f3d2a2' },
  { mod: '\u{1F3FD}', label: 'Medium', sw: '#d5ab88' },
  { mod: '\u{1F3FE}', label: 'Medium-dark', sw: '#af7e57' },
  { mod: '\u{1F3FF}', label: 'Dark', sw: '#7c533e' },
];
const MOD_BASE = /\p{Emoji_Modifier_Base}/u;
function applyTone(e: string, mod: string): string {
  if (!mod) return e;
  const cps = [...e];
  let out = '';
  for (let i = 0; i < cps.length; i++) {
    out += cps[i];
    if (MOD_BASE.test(cps[i])) {
      out += mod;
      if (cps[i + 1] === '️') i++;
    }
  }
  return out;
}

const mount: ToolMount = (root) => {
  ensureStyles({
    id: 'emoji',
    css: `.em-bar{display:flex;flex-wrap:wrap;gap:4px}
.em-cat{width:40px;height:40px;border-radius:10px;border:1px solid transparent;background:transparent;font-size:1.35rem;cursor:pointer;display:grid;place-items:center}
.em-cat:hover{background:var(--surface-2)}
.em-cat[aria-pressed=true]{background:var(--accent-soft);border-color:var(--accent-soft-2)}
.em-tones{display:flex;gap:4px;align-items:center}
.em-tone{width:22px;height:22px;border-radius:50%;border:2px solid transparent;cursor:pointer;padding:0}
.em-tone[aria-pressed=true]{border-color:var(--text);box-shadow:0 0 0 2px var(--surface)}
.em-scroll{max-height:560px;overflow-y:auto;padding-right:4px;scroll-behavior:smooth}
.em-sec h3{position:sticky;top:0;z-index:1;margin:0;padding:8px 2px;font-size:.78rem;font-weight:700;color:var(--text-3);text-transform:uppercase;letter-spacing:.06em;background:var(--surface)}
.em-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(46px,1fr));gap:2px;margin-bottom:10px}
.em-btn{height:46px;border-radius:10px;border:0;background:transparent;font-size:1.75rem;line-height:1;cursor:pointer;font-family:'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif;transition:transform .08s}
.em-btn:hover,.em-btn:focus-visible{background:var(--surface-2);transform:scale(1.15);outline:none}
.em-info{display:flex;align-items:center;gap:12px;min-height:56px;padding:8px 12px;border-radius:12px;background:var(--surface-2);border:1px solid var(--border)}
.em-info .em-big{font-size:2.2rem;font-family:'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif}
.em-info b{text-transform:capitalize}
.em-info span{font-size:.76rem;color:var(--text-3);font-family:var(--mono)}`,
  });
  const list = all();
  const recent = persisted<string[]>('emoji:recent', []);
  const toneP = persisted<number>('emoji:tone', 0);
  let tone = toneP.get();
  let group = -1; // -1 = all
  const search = input({ placeholder: `Search ${list.length.toLocaleString()} emoji… (try “heart”, “party”, “cat”)` });
  search.setAttribute('aria-label', 'Search emoji');
  const catBar = h('div', { class: 'em-bar' });
  const tonesEl = h('div', { class: 'em-tones', title: 'Skin tone' });
  const scroll = h('div', { class: 'em-scroll' });
  const info = h('div', { class: 'em-info' }, h('span', { class: 'tk-hint' }, 'Hover an emoji to see its name. Click to copy.'));
  const collect = checkbox('Add to text box instead of copying', { checked: false });
  const bag = textarea({ rows: 3, placeholder: 'Collected emoji appear here…' });
  bag.style.fontSize = '1.4rem';

  const show = (it: E, em: string) =>
    setChildren(
      info,
      h('span', { class: 'em-big' }, em),
      h('div', { class: 'tk-col', style: 'gap:2px' }, h('b', null, it.name), h('span', null, [...em].map((c) => 'U+' + c.codePointAt(0)!.toString(16).toUpperCase()).join(' '))),
    );
  function btn(it: E) {
    const em = it.tone ? applyTone(it.e, TONES[tone].mod) : it.e;
    const b = h('button', { type: 'button', class: 'em-btn', title: it.name, 'aria-label': it.name }, em);
    b.addEventListener('mouseenter', () => show(it, em));
    b.addEventListener('focus', () => show(it, em));
    b.addEventListener('click', async () => {
      if (collect.input.checked) {
        bag.value += em;
      } else {
        await copyText(em);
        toast(`Copied ${em}`);
      }
      const r = [em, ...recent.get().filter((x) => x !== em)].slice(0, 32);
      recent.set(r);
    });
    return b;
  }
  function renderCats() {
    const cats = [{ icon: '🕘', name: 'Recently used', i: -2 }, { icon: '✨', name: 'All', i: -1 }, ...EMOJI_GROUPS.map((g, i) => ({ icon: g.icon, name: g.name, i }))];
    setChildren(
      catBar,
      cats.map((c) =>
        h('button', { type: 'button', class: 'em-cat', title: c.name, 'aria-label': c.name, 'aria-pressed': String(group === c.i), onClick: () => ((group = c.i), (search.value = ''), render(), renderCats()) }, c.icon),
      ),
    );
    setChildren(
      tonesEl,
      TONES.map((t, i) =>
        h('button', { type: 'button', class: 'em-tone', title: `${t.label} skin tone`, 'aria-label': `${t.label} skin tone`, 'aria-pressed': String(i === tone), style: { background: t.sw }, onClick: () => ((tone = i), toneP.set(i), renderCats(), render()) }),
      ),
    );
  }
  function render() {
    const q = search.value.trim().toLowerCase();
    if (q) {
      const words = q.split(/\s+/);
      const scored = list
        .map((it) => {
          const hay = `${it.name} ${it.kw} ${it.sub}`.toLowerCase();
          if (!words.every((w) => hay.includes(w))) return null;
          const s = it.name.toLowerCase() === q ? 0 : it.name.toLowerCase().startsWith(q) ? 1 : it.name.toLowerCase().includes(q) ? 2 : 3;
          return { it, s };
        })
        .filter(Boolean) as { it: E; s: number }[];
      scored.sort((a, b) => a.s - b.s);
      setChildren(
        scroll,
        scored.length
          ? h('section', { class: 'em-sec' }, h('h3', null, `${scored.length} result${scored.length === 1 ? '' : 's'}`), h('div', { class: 'em-grid' }, scored.slice(0, 400).map((x) => btn(x.it))))
          : h('div', { class: 'tk-hint', style: 'padding:20px;text-align:center' }, 'No emoji found. Try a simpler word.'),
      );
      return;
    }
    if (group === -2) {
      const r = recent.get();
      setChildren(
        scroll,
        r.length
          ? h('section', { class: 'em-sec' }, h('h3', null, 'Recently used'), h('div', { class: 'em-grid' }, r.map((em) => btn({ e: em, name: 'recently used', kw: '', sub: '', tone: false, group: -2 }))))
          : h('div', { class: 'tk-hint', style: 'padding:20px;text-align:center' }, 'Emoji you copy will show up here.'),
      );
      return;
    }
    const groups = group === -1 ? EMOJI_GROUPS.map((_, i) => i) : [group];
    setChildren(
      scroll,
      groups.map((gi) => h('section', { class: 'em-sec' }, h('h3', null, EMOJI_GROUPS[gi].name), h('div', { class: 'em-grid' }, list.filter((it) => it.group === gi).map(btn)))),
    );
    scroll.scrollTop = 0;
  }
  let t: ReturnType<typeof setTimeout>;
  search.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(render, 90);
  });
  root.append(
    stack(
      panel(null, h('div', { class: 'tk-col' }, search, h('div', { class: 'tk-row between' }, catBar, tonesEl))),
      panel(null, scroll, h('div', { style: 'margin-top:10px' }, info)),
      panel({ title: 'Text box', actions: [copyButton(() => bag.value), button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => (bag.value = '') })] }, collect, h('div', { style: 'margin-top:8px' }, bag)),
    ),
  );
  renderCats();
  render();
  search.focus({ preventScroll: true });
};

export default mount;
