import type { ToolMount } from '../types';
import { h, panel, stack, setChildren, input, textarea, select, checkbox, field, range, notice, persisted } from '../../lib/ui';
import { ensureStyles, codePanel } from './_css';

type Kind = 'serif' | 'sans' | 'display' | 'condensed' | 'mono' | 'slab' | 'script';
interface Font {
  name: string;
  kind: Kind;
  google: boolean;
  weights?: string;
}
interface Pair {
  head: Font;
  body: Font;
  mood: string;
  note: string;
  headWeight: number;
}
const G = (name: string, kind: Kind, weights = '400;700'): Font => ({ name, kind, google: true, weights });
const S = (name: string, kind: Kind): Font => ({ name, kind, google: false });

const FALLBACK: Record<Kind, string> = {
  serif: "Georgia, 'Times New Roman', serif",
  slab: "Rockwell, 'Roboto Slab', Georgia, serif",
  sans: "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif",
  display: "'Arial Black', Impact, system-ui, sans-serif",
  condensed: "'Arial Narrow', 'Roboto Condensed', Impact, sans-serif",
  mono: "ui-monospace, Menlo, Consolas, 'Liberation Mono', monospace",
  script: "'Brush Script MT', cursive",
};

const PAIRS: Pair[] = [
  { head: G('Playfair Display', 'serif', '400;700;900'), body: G('Source Sans 3', 'sans'), mood: 'Elegant', note: 'High-contrast serif headlines with a calm, readable sans body.', headWeight: 700 },
  { head: G('Montserrat', 'sans', '400;600;800'), body: G('Merriweather', 'serif'), mood: 'Classic', note: 'Geometric sans headings over a sturdy screen serif. Great for blogs.', headWeight: 800 },
  { head: G('Oswald', 'condensed', '400;600'), body: G('Open Sans', 'sans'), mood: 'Bold', note: 'Tall condensed headlines that save space; neutral body text.', headWeight: 600 },
  { head: G('Lora', 'serif', '400;700'), body: G('Roboto', 'sans'), mood: 'Editorial', note: 'Warm, calligraphic serif paired with a familiar UI sans.', headWeight: 700 },
  { head: G('Poppins', 'sans', '400;600;700'), body: G('Inter', 'sans'), mood: 'Modern', note: 'Friendly geometric headings and a workhorse interface font.', headWeight: 700 },
  { head: G('Space Grotesk', 'sans', '400;700'), body: G('Inter', 'sans'), mood: 'Tech', note: 'Quirky grotesk headlines for products and developer tools.', headWeight: 700 },
  { head: G('DM Serif Display', 'serif', '400'), body: G('DM Sans', 'sans'), mood: 'Elegant', note: 'A matched family: expressive display serif with its sans sibling.', headWeight: 400 },
  { head: G('Fraunces', 'serif', '400;700;900'), body: G('Inter', 'sans'), mood: 'Friendly', note: 'Soft, "wonky" old-style serif with a crisp modern body.', headWeight: 700 },
  { head: G('Bebas Neue', 'condensed', '400'), body: G('Roboto', 'sans'), mood: 'Bold', note: 'All-caps poster headlines for sports, events and promos.', headWeight: 400 },
  { head: G('Abril Fatface', 'display', '400'), body: G('Lato', 'sans'), mood: 'Editorial', note: 'Magazine-style heavy display serif with a humanist sans.', headWeight: 400 },
  { head: G('Archivo Black', 'display', '400'), body: G('Work Sans', 'sans'), mood: 'Bold', note: 'Chunky grotesque headings with an open, friendly body.', headWeight: 400 },
  { head: G('Cormorant Garamond', 'serif', '400;600;700'), body: G('Proza Libre', 'sans'), mood: 'Elegant', note: 'Refined Garamond display for luxury, weddings and portfolios.', headWeight: 600 },
  { head: G('IBM Plex Sans', 'sans', '400;600'), body: G('IBM Plex Serif', 'serif'), mood: 'Tech', note: 'A superfamily pairing: engineered sans with a matching serif.', headWeight: 600 },
  { head: G('JetBrains Mono', 'mono', '400;700'), body: G('Inter', 'sans'), mood: 'Tech', note: 'Monospace headings signal "built for developers".', headWeight: 700 },
  { head: G('Rubik', 'sans', '400;700'), body: G('Karla', 'sans'), mood: 'Friendly', note: 'Slightly rounded headings with a quirky grotesque body.', headWeight: 700 },
  { head: G('EB Garamond', 'serif', '400;700'), body: G('Lato', 'sans'), mood: 'Classic', note: 'Timeless book typography with a warm sans companion.', headWeight: 700 },
  { head: G('Syne', 'display', '400;700;800'), body: G('Inter', 'sans'), mood: 'Modern', note: 'Art-gallery attitude for agencies and creative studios.', headWeight: 800 },
  { head: G('Sora', 'sans', '400;700'), body: G('Manrope', 'sans'), mood: 'Modern', note: 'Clean startup look with two contemporary sans fonts.', headWeight: 700 },
  { head: G('Josefin Sans', 'sans', '400;700'), body: G('Lato', 'sans'), mood: 'Friendly', note: 'Vintage geometric headings with a balanced, readable body.', headWeight: 700 },
  { head: G('Roboto Slab', 'slab', '400;700'), body: G('Roboto', 'sans'), mood: 'Classic', note: 'Sturdy slab headings from the same family as the body.', headWeight: 700 },
  { head: G('Nunito', 'sans', '400;800'), body: G('Nunito Sans', 'sans'), mood: 'Friendly', note: 'Rounded and approachable: apps for kids, health or education.', headWeight: 800 },
  { head: G('Libre Baskerville', 'serif', '400;700'), body: G('Source Sans 3', 'sans'), mood: 'Classic', note: 'Trustworthy Baskerville for law, finance and publishing.', headWeight: 700 },
  { head: S('Georgia', 'serif'), body: S('Verdana', 'sans'), mood: 'Web-safe', note: 'No downloads: both fonts ship with almost every computer.', headWeight: 700 },
  { head: S('Helvetica Neue', 'sans'), body: S('Georgia', 'serif'), mood: 'Web-safe', note: 'Swiss-style headings over a reliable screen serif. No downloads.', headWeight: 700 },
  { head: S('system-ui', 'sans'), body: S('system-ui', 'sans'), mood: 'Web-safe', note: 'Native OS font everywhere (San Francisco, Segoe UI, Roboto). Fastest option.', headWeight: 700 },
  { head: S('Palatino', 'serif'), body: S('Trebuchet MS', 'sans'), mood: 'Web-safe', note: 'Humanist classic pairing that works without web fonts.', headWeight: 700 },
];

const stack1 = (f: Font) => (f.name === 'system-ui' ? FALLBACK.sans : `'${f.name}', ${FALLBACK[f.kind]}`);
const googleUrl = (fonts: Font[]) =>
  'https://fonts.googleapis.com/css2?' +
  fonts
    .filter((f) => f.google)
    .map((f) => `family=${encodeURIComponent(f.name).replace(/%20/g, '+')}:wght@${f.weights ?? '400;700'}`)
    .join('&') +
  '&display=swap';

const mount: ToolMount = (root, ctx) => {
  ensureStyles({
    id: 'fontpair',
    css: `.fp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px}
.fp-card{display:flex;flex-direction:column;gap:10px;padding:18px;border:1px solid var(--border);border-radius:var(--radius-lg);background:var(--surface);cursor:pointer;text-align:left;font:inherit;color:var(--text);transition:border-color .15s,box-shadow .15s}
.fp-card:hover{border-color:var(--border-strong)}
.fp-card[aria-pressed=true]{border-color:var(--accent);box-shadow:var(--ring)}
.fp-h{line-height:1.15;overflow-wrap:anywhere}
.fp-b{color:var(--text-2);line-height:1.6;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.fp-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:.75rem;color:var(--text-3);border-top:1px solid var(--border);padding-top:10px}
.fp-meta b{color:var(--text-2);font-weight:650}
.fp-big{padding:26px;border-radius:var(--radius-lg);background:var(--surface-2);border:1px solid var(--border)}`,
  });
  const allowGoogle = persisted<boolean>('fontpair:google', false);
  const headText = input({ value: 'Design is how it works' });
  const bodyText = textarea({ rows: 3, value: 'Good typography makes reading effortless. Pair a distinctive heading font with a calm, readable body font, and keep sizes and spacing consistent across your pages.' });
  const mood = select(['All', 'Modern', 'Classic', 'Elegant', 'Editorial', 'Bold', 'Friendly', 'Tech', 'Web-safe'], { value: 'All', onChange: () => render() });
  const hSize = range({ min: 20, max: 64, value: 34, onInput: () => render() });
  const bSize = range({ min: 12, max: 22, value: 16, onInput: () => render() });
  const google = checkbox('Load the real fonts from Google Fonts for an exact preview', { checked: allowGoogle.get(), onChange: (v) => (allowGoogle.set(v), loadFonts(), render()) });
  headText.addEventListener('input', () => render());
  bodyText.addEventListener('input', () => render());
  const grid = h('div', { class: 'fp-grid' });
  const detail = h('div');
  const code = codePanel('Use this pairing');
  let sel = 0;
  let linkEl: HTMLLinkElement | null = null;
  const status = h('div');

  function loadFonts() {
    if (!google.input.checked || linkEl) {
      setChildren(status, google.input.checked ? notice('Fonts are loaded from fonts.googleapis.com. Only the font files are requested; your text is never sent.', 'info') : notice('Previews use similar fonts already on your device. Turn on the option above to download the real fonts from Google Fonts.', 'info'));
      return;
    }
    const fonts = PAIRS.flatMap((p) => [p.head, p.body]).filter((f, i, a) => f.google && a.findIndex((x) => x.name === f.name) === i);
    // Google Fonts limits URL length; split into chunks.
    for (let i = 0; i < fonts.length; i += 12) {
      const l = h('link', { rel: 'stylesheet', href: googleUrl(fonts.slice(i, i + 12)), 'data-ds': 'fontpair' }) as HTMLLinkElement;
      document.head.append(l);
      linkEl = l;
    }
    ctx.signal.addEventListener('abort', () => document.head.querySelectorAll('link[data-ds="fontpair"]').forEach((x) => x.remove()));
    setChildren(status, notice('Fonts are loaded from fonts.googleapis.com. Only the font files are requested; your text is never sent.', 'info'));
  }

  function render() {
    const list = PAIRS.map((p, i) => ({ p, i })).filter(({ p }) => mood.value === 'All' || p.mood === mood.value);
    setChildren(
      grid,
      list.map(({ p, i }) =>
        h(
          'button',
          { type: 'button', class: 'fp-card', 'aria-pressed': String(i === sel), onClick: () => ((sel = i), render()) },
          h('div', { class: 'fp-h', style: { fontFamily: stack1(p.head), fontWeight: String(p.headWeight), fontSize: Number(hSize.value) * 0.8 + 'px' } }, headText.value || 'Heading'),
          h('div', { class: 'fp-b', style: { fontFamily: stack1(p.body), fontSize: bSize.value + 'px' } }, bodyText.value || 'Body text'),
          h('div', { class: 'fp-meta' }, h('b', null, p.head.name), '+', h('b', null, p.body.name), h('span', { class: 'tk-badge' }, p.mood)),
        ),
      ),
    );
    const p = PAIRS[sel];
    setChildren(
      detail,
      h(
        'div',
        { class: 'fp-big' },
        h('div', { class: 'fp-h', style: { fontFamily: stack1(p.head), fontWeight: String(p.headWeight), fontSize: hSize.value + 'px', marginBottom: '12px' } }, headText.value || 'Heading'),
        h('div', { style: { fontFamily: stack1(p.body), fontSize: bSize.value + 'px', lineHeight: '1.65', color: 'var(--text-2)' } }, bodyText.value || 'Body text'),
      ),
      h('p', { class: 'tk-hint', style: 'margin:8px 0 0' }, `${p.head.name} + ${p.body.name}: ${p.note}`),
    );
    const fonts = [p.head, p.body].filter((f, i, a) => a.findIndex((x) => x.name === f.name) === i);
    const css = `h1, h2, h3 {\n  font-family: ${stack1(p.head)};\n  font-weight: ${p.headWeight};\n}\n\nbody {\n  font-family: ${stack1(p.body)};\n}`;
    const tabsList = [{ label: 'CSS', code: css, filename: 'fonts.css' }];
    if (fonts.some((f) => f.google)) {
      tabsList.unshift({ label: 'HTML <link>', code: `<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="${googleUrl(fonts)}" rel="stylesheet">`, filename: '' } as any);
      tabsList.push({ label: 'CSS @import', code: `@import url('${googleUrl(fonts)}');\n\n${css}`, filename: 'fonts.css' });
    }
    code.update(tabsList);
  }
  root.append(
    stack(
      panel(
        'Preview text',
        h(
          'div',
          { class: 'tk-col' },
          h('div', { class: 'tk-grid-2' }, field('Heading', headText), field('Style', mood)),
          field('Body text', bodyText),
          h('div', { class: 'tk-grid-2' }, h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Heading size'), hSize), h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Body size'), bSize)),
          google,
          status,
        ),
      ),
      h('div', { class: 'tk-grid-2' }, panel('Selected pairing', detail), code.el),
      panel('Pairings', grid),
    ),
  );
  loadFonts();
  render();
};

export default mount;
