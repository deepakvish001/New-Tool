// Fancy Unicode text: the all-styles generator, single-purpose generators, fancy → plain, invisible characters.
import type { ToolMount } from '../types';
import { textTool, tools } from '../../lib/factories';
import { h, stack, panel, button, textarea, input, debounce, readText, tabs, copyText, toast, fmt, notice, setChildren } from '../../lib/ui';
import { copyCard, injectCss } from '../data/_kit';
import { STYLES, styleById, toPlain, INVISIBLES, type Style } from './_unicode';

injectCss(
  'fancy',
  `
.ft-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}
.ft-cards .dt-card-body{font-size:1.15rem;line-height:1.5;font-family:var(--font),'Segoe UI Symbol','Noto Sans Symbols 2','Noto Sans Math','Apple Symbols',sans-serif}
.ft-input{font-size:1.05rem;min-height:84px !important}
.ft-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}
.ft-bar .tk-tabs{border-bottom:0}
.inv-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}
.inv-sample{font-family:var(--mono);font-size:.8rem;color:var(--text-3)}
.inv-sample mark{background:var(--accent-soft);color:var(--accent);border-radius:3px;padding:0 2px}
`,
);

const GROUPS = [
  { id: 'all', label: 'All styles' },
  { id: 'bold', label: 'Bold' },
  { id: 'italic', label: 'Italic' },
  { id: 'script', label: 'Cursive & gothic' },
  { id: 'bubble', label: 'Bubbles & boxes' },
  { id: 'small', label: 'Small & tiny' },
  { id: 'lines', label: 'Lines & glitch' },
  { id: 'flip', label: 'Flipped' },
  { id: 'deco', label: 'Decorated' },
  { id: 'other', label: 'Other' },
];

function fancyTool(o: { styles: Style[]; sample: string; groups?: boolean; note?: string }): ToolMount {
  return (root, ctx) => {
    const ta = textarea({ rows: 3, value: o.sample, placeholder: 'Type your text…', attrs: { class: 'tk-textarea ft-input' } });
    ta.classList.add('ft-input');
    let group = 'all';
    let filter = '';
    const cards = o.styles.map((s) => ({ s, card: copyCard(s.name, '') }));
    const grid = h('div', { class: 'ft-cards' }, cards.map((c) => c.card));
    const empty = h('div', { class: 'dt-empty' }, 'No styles match.');
    function update() {
      const v = ta.value;
      let shown = 0;
      for (const { s, card } of cards) {
        card.set(s.fn(v));
        const vis = (group === 'all' || s.group === group) && (!filter || s.name.toLowerCase().includes(filter));
        card.hidden = !vis;
        if (vis) shown++;
      }
      empty.hidden = shown > 0;
    }
    ta.addEventListener('input', debounce(update, 40));
    const search = input({ placeholder: 'Filter styles…', attrs: { type: 'search', style: 'max-width:220px' } });
    search.addEventListener('input', () => ((filter = search.value.trim().toLowerCase()), update()));
    const bar = o.groups
      ? h('div', { class: 'ft-bar' }, tabs(GROUPS, { onChange: (id) => ((group = id), update()) }), search)
      : null;
    root.append(
      stack(
        panel({ title: 'Your text', actions: [button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => ((ta.value = ''), update(), ta.focus()) })] }, ta),
        panel(
          null,
          h('div', { class: 'tk-col' }, bar, h('div', { class: 'tk-hint' }, o.note ?? 'Click any style to copy it, then paste it into Instagram, WhatsApp, X, YouTube, Discord or anywhere else.'), grid, empty),
        ),
      ),
    );
    if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((t) => ((ta.value = t.slice(0, 2000)), update()));
    update();
  };
}
const pick = (...ids: string[]) => ids.map(styleById);

// --- invisible characters --------------------------------------------------------------------------
const invisible: ToolMount = (root) => {
  const count = input({ type: 'number', value: '1', attrs: { min: 1, max: 1000, style: 'max-width:110px' } });
  const list = h(
    'div',
    { class: 'inv-list' },
    INVISIBLES.map((c) => {
      const ch = String.fromCodePoint(c.cp);
      const card = copyCard(`${c.name}`, ch, { note: c.note, mono: true, extra: h('span', { class: 'tk-badge' }, 'U+' + c.cp.toString(16).toUpperCase().padStart(4, '0')) });
      const body = card.querySelector('.dt-card-body') as HTMLElement;
      body.replaceChildren(h('span', { class: 'inv-sample' }, 'before', h('mark', null, ch), 'after'));
      card.addEventListener(
        'click',
        (e) => {
          e.stopImmediatePropagation();
          const n = Math.max(1, Math.min(1000, Number(count.value) || 1));
          copyText(ch.repeat(n)).then(() => toast(`Copied ${n} × ${c.name}`));
        },
        { capture: true },
      );
      return card;
    }),
  );
  // detector
  const ta = textarea({ rows: 4, placeholder: 'Paste text here to find hidden or invisible characters…' });
  const report = h('div');
  const KNOWN = new Map(INVISIBLES.map((c) => [c.cp, c.name]));
  const detect = () => {
    const found = new Map<number, number>();
    for (const c of ta.value) {
      const cpv = c.codePointAt(0)!;
      if (KNOWN.has(cpv) || (cpv >= 0x200b && cpv <= 0x200f) || (cpv >= 0x2028 && cpv <= 0x202e) || (cpv >= 0x2060 && cpv <= 0x206f) || cpv === 0xad || (cpv >= 0xfe00 && cpv <= 0xfe0f) || (cpv >= 0xe0000 && cpv <= 0xe007f)) found.set(cpv, (found.get(cpv) ?? 0) + 1);
    }
    if (!ta.value) return setChildren(report);
    if (!found.size) return setChildren(report, notice('No invisible characters found.', 'success'));
    const cleaned = [...ta.value].filter((c) => !found.has(c.codePointAt(0)!) || c === '\u00a0').join('').replace(/\u00a0/g, ' ');
    setChildren(
      report,
      notice(`Found ${fmt([...found.values()].reduce((a, b) => a + b, 0))} invisible character(s): ` + [...found].map(([k, n]) => `${KNOWN.get(k) ?? 'U+' + k.toString(16).toUpperCase().padStart(4, '0')} × ${n}`).join(', '), 'warn'),
      h('div', { class: 'tk-row', style: 'margin-top:8px' }, button('Copy text without them', { size: 'sm', icon: 'copy', onClick: () => copyText(cleaned).then(() => toast('Copied cleaned text')) })),
    );
  };
  ta.addEventListener('input', debounce(detect, 150));
  root.append(
    stack(
      panel({ title: 'Invisible & blank characters · click to copy', actions: [h('label', { class: 'tk-row', style: 'gap:6px;font-size:.82rem;color:var(--text-2)' }, 'Copies', count)] }, list),
      panel('Find hidden characters in text', ta, h('div', { style: 'margin-top:8px' }, report)),
      h('div', { class: 'tk-hint' }, 'Some apps strip or block certain blank characters; if one does not work, try another (Hangul Filler and Braille Blank work in most places).'),
    ),
  );
};

export default tools({
  'fancy-text-generator': fancyTool({ styles: STYLES, sample: 'ToolNest Fancy Text 2025', groups: true }),
  'bold-text-generator': fancyTool({ styles: pick('bold', 'sansBold', 'boldItalic', 'sansBoldItalic', 'boldScript', 'boldFraktur', 'double', 'negSquared'), sample: 'Bold text for your bio' }),
  'italic-text-generator': fancyTool({ styles: pick('italic', 'sansItalic', 'boldItalic', 'sansBoldItalic', 'script'), sample: 'Italic text anywhere' }),
  'cursive-text-generator': fancyTool({ styles: pick('script', 'boldScript', 'fraktur', 'boldFraktur', 'wings', 'stars', 'italic'), sample: 'Beautiful cursive text' }),
  'strikethrough-text': fancyTool({ styles: pick('strike', 'slash', 'underline', 'dunderline', 'overline', 'wavy'), sample: 'Cross this out', note: 'Click a style to copy. Combining lines work in most apps; a few fonts draw them slightly offset.' }),
  'upside-down-text': fancyTool({ styles: [styleById('upside'), { id: 'flipOnly', name: 'Upside down (not reversed)', group: 'flip', fn: (s) => [...styleById('upside').fn(s)].reverse().join('') }, styleById('mirror')], sample: 'Hello world, how are you?' }),
  'small-caps-text': fancyTool({ styles: pick('smallCaps', 'superscript', 'subscript', 'butterfly'), sample: 'Small caps look classy' }),
  'bubble-text': fancyTool({ styles: pick('circled', 'negCircled', 'squared', 'negSquared', 'paren', 'regional'), sample: 'Bubble text 123' }),
  'fancy-to-plain-text': textTool({
    options: [
      { key: 'upsideDown', label: 'The text is upside down', type: 'checkbox', default: false },
      { key: 'marks', label: 'Remove lines & glitch marks', type: 'checkbox', default: true },
    ],
    transform: (s, o) => toPlain(s, o),
    sample: '𝐁𝐨𝐥𝐝 𝘪𝘵𝘢𝘭𝘪𝘤 𝓈𝒸𝓇𝒾𝓅𝓉 Ⓑⓤⓑⓑⓛⓔ 🅱🅻🅰🅲🅺 ꜱᴍᴀʟʟ ᴄᴀᴘꜱ Ｗｉｄｅ s\u0336t\u0336r\u0336i\u0336k\u0336e\u0336 𝔊𝔬𝔱𝔥𝔦𝔠',
    swap: true,
    inputLabel: 'Fancy text',
    outputLabel: 'Plain text',
    stats: (i, o) => [{ label: 'Characters changed', value: fmt([...i].filter((c, k) => c !== [...o][k]).length) }],
  }),
  'invisible-character': invisible,
});
