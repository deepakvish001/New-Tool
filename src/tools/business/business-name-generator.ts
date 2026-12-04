/** Business name ideas from your keywords (prefix/suffix combos, blends, industry words). */
import { generatorTool } from '../../lib/factories';
import { h, copyText, toast } from '../../lib/ui';
import { injectStyle } from '../utilities/_kit';

injectStyle(
  'bizname',
  `
.ub-names{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px}
.ub-name{all:unset;cursor:pointer;padding:12px 14px;border:1px solid var(--border);border-radius:12px;background:var(--surface);font-weight:700;font-size:1.02rem;display:flex;flex-direction:column;gap:2px}
.ub-name small{font-weight:500;font-size:.72rem;color:var(--text-3)}
.ub-name:hover{border-color:var(--accent);box-shadow:var(--shadow-sm)}
`,
);

const rnd = (n: number) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const pick = <T,>(a: T[]) => a[rnd(a.length)];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

const INDUSTRY: Record<string, { label: string; words: string[] }> = {
  general: { label: 'Any industry', words: ['Co', 'Group', 'Studio', 'Works', 'Collective', 'Partners', 'House'] },
  tech: { label: 'Technology & software', words: ['Labs', 'Systems', 'Tech', 'Digital', 'Cloud', 'Logic', 'Stack', 'AI', 'Data', 'Soft'] },
  food: { label: 'Food & drink', words: ['Kitchen', 'Bites', 'Eatery', 'Bakery', 'Table', 'Pantry', 'Grill', 'Café', 'Spoon'] },
  retail: { label: 'Retail & e-commerce', words: ['Shop', 'Store', 'Market', 'Goods', 'Supply', 'Boutique', 'Outlet', 'Trading'] },
  consulting: { label: 'Consulting & services', words: ['Advisors', 'Consulting', 'Partners', 'Strategy', 'Associates', 'Solutions'] },
  creative: { label: 'Creative & design', words: ['Studio', 'Creative', 'Design', 'Media', 'Agency', 'Works', 'Ink', 'Pixel'] },
  health: { label: 'Health & wellness', words: ['Health', 'Wellness', 'Care', 'Clinic', 'Vitality', 'Life', 'Balance'] },
  fitness: { label: 'Fitness & sport', words: ['Fitness', 'Athletics', 'Gym', 'Fit', 'Training', 'Performance', 'Strength'] },
  beauty: { label: 'Beauty & fashion', words: ['Beauty', 'Glow', 'Studio', 'Atelier', 'Style', 'Salon', 'Wear', 'Label'] },
  finance: { label: 'Finance & accounting', words: ['Capital', 'Finance', 'Wealth', 'Ledger', 'Advisory', 'Funds', 'Accounts'] },
  education: { label: 'Education & coaching', words: ['Academy', 'Learning', 'Tutors', 'Institute', 'School', 'Mentors', 'Classroom'] },
  travel: { label: 'Travel & hospitality', words: ['Travel', 'Journeys', 'Trips', 'Stays', 'Voyages', 'Tours', 'Escapes'] },
  home: { label: 'Home & construction', words: ['Builders', 'Homes', 'Interiors', 'Living', 'Renovations', 'Craft', 'Spaces'] },
  green: { label: 'Eco & sustainability', words: ['Earth', 'Green', 'Eco', 'Leaf', 'Roots', 'Renew', 'Planet'] },
};
const PREFIX: Record<string, string[]> = {
  modern: ['Nova', 'Zen', 'Peak', 'Flux', 'Vivid', 'Aero', 'Echo', 'Lumen', 'Pulse', 'Orbit', 'Nimbus', 'Vertex', 'Kinetic', 'Prism'],
  classic: ['Royal', 'Heritage', 'Golden', 'Crown', 'Oak', 'Sterling', 'Union', 'Liberty', 'Summit', 'Pioneer', 'Noble', 'Grand'],
  playful: ['Happy', 'Bright', 'Sunny', 'Jolly', 'Funky', 'Bubbly', 'Cheeky', 'Zippy', 'Lucky', 'Snappy', 'Merry', 'Cosy'],
  bold: ['Bold', 'Iron', 'Rocket', 'Titan', 'Apex', 'Thunder', 'Atlas', 'Blaze', 'Rebel', 'Maverick', 'Alpha', 'Fierce'],
};
const SUFFIX: Record<string, string[]> = {
  modern: ['ly', 'ify', 'io', 'hub', 'lab', 'verse', 'flow', 'base', 'wise', 'nest', 'sync', 'mint', 'loop'],
  classic: [' & Co', ' Brothers', ' and Sons', ' Guild', ' Trust', ' House', ' Works'],
  playful: ['oo', 'zy', 'ster', 'pop', 'bee', 'bug', 'doodle', 'jam', 'sprout'],
  bold: ['force', 'forge', 'craft', 'core', 'ridge', 'strike', 'works', 'point'],
};
const NOUNS = ['Spark', 'Path', 'Harbor', 'Field', 'Bridge', 'Beacon', 'Compass', 'Canvas', 'Anchor', 'Lantern', 'Meadow', 'Arrow', 'Harvest', 'Signal', 'Willow', 'Ember'];

function blend(a: string, b: string): string {
  const x = a.slice(0, Math.max(2, Math.ceil(a.length * 0.6)));
  const y = b.slice(Math.floor(b.length * 0.4));
  return cap(x + y);
}

export default generatorTool({
  options: [
    { key: 'kw', label: 'Keywords (comma separated)', type: 'text', default: 'coffee, bloom', placeholder: 'e.g. coffee, green, swift' },
    { key: 'industry', label: 'Industry', type: 'select', options: Object.entries(INDUSTRY).map(([k, v]) => ({ value: k, label: v.label })), default: 'food' },
    { key: 'style', label: 'Style', type: 'segmented', options: [{ value: 'modern', label: 'Modern' }, { value: 'classic', label: 'Classic' }, { value: 'playful', label: 'Playful' }, { value: 'bold', label: 'Bold' }], default: 'modern' },
    { key: 'count', label: 'How many ideas', type: 'number', default: 30, min: 5, max: 120 },
  ],
  regenerate: true,
  filename: 'business-names.txt',
  generate: (o) => {
    const kws = String(o.kw)
      .split(/[,;\n]+/)
      .map((s) => s.trim().replace(/[^\p{L}\p{N}' -]/gu, ''))
      .filter(Boolean)
      .map((s) => s.split(/\s+/).map(cap).join(''));
    if (!kws.length) throw new Error('Enter at least one keyword that describes your business.');
    const ind = INDUSTRY[o.industry] ?? INDUSTRY.general;
    const style = o.style as keyof typeof PREFIX;
    const n = Math.max(5, Math.min(120, Math.floor(o.count) || 30));
    const makers: [string, () => string][] = [
      ['keyword + industry', () => `${pick(kws)} ${pick(ind.words)}`],
      ['prefix + keyword', () => `${pick(PREFIX[style])}${pick(kws)}`],
      ['keyword + suffix', () => {
        const s = pick(SUFFIX[style]);
        const k = pick(kws);
        return s.startsWith(' ') ? `${k}${s}` : k.replace(/[aeiouy]$/i, '') + s;
      }],
      ['two keywords', () => (kws.length > 1 ? `${pick(kws)}${pick(kws)}` : `${pick(kws)}${pick(NOUNS)}`)],
      ['blend', () => blend(pick(kws), kws.length > 1 ? pick(kws) : pick([...NOUNS, ...PREFIX[style]]))],
      ['keyword + noun', () => `${pick(kws)} ${pick(NOUNS)}`],
      ['the …', () => `The ${pick(kws)} ${pick([...ind.words, ...NOUNS])}`],
      ['alliteration', () => {
        const k = pick(kws);
        const all = [...PREFIX.modern, ...PREFIX.classic, ...PREFIX.playful, ...PREFIX.bold, ...NOUNS].filter((w) => w[0].toLowerCase() === k[0].toLowerCase());
        return all.length ? `${pick(all)} ${k}` : `${k} ${pick(ind.words)}`;
      }],
      ['noun + keyword', () => `${pick(NOUNS)}${pick(kws)}`],
    ];
    const seen = new Set<string>();
    const out: { name: string; how: string }[] = [];
    let guard = 0;
    while (out.length < n && guard++ < n * 40) {
      const [how, fn] = pick(makers);
      const name = fn().replace(/\s+/g, ' ').trim();
      const key = name.toLowerCase();
      if (name.length < 3 || name.length > 32 || seen.has(key)) continue;
      seen.add(key);
      out.push({ name, how });
    }
    const grid = h(
      'div',
      { class: 'ub-names' },
      out.map((x) =>
        h(
          'button',
          { type: 'button', class: 'ub-name', title: 'Click to copy', onClick: async () => (await copyText(x.name), toast(`Copied "${x.name}"`)) },
          x.name,
          h('small', null, x.how),
        ),
      ),
    );
    const note = h('div', { class: 'tk-hint', style: 'margin-top:10px' }, 'Ideas only: before you choose a name, check trademarks, company registries and domain availability yourself. Nothing is looked up online.');
    return { text: out.map((x) => x.name).join('\n'), element: h('div', null, grid, note) };
  },
});
