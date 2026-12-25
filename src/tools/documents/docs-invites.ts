/** Cards for occasions: marriage biodata, wedding / birthday / event invitations, thank-you cards. */
import type { ToolMount } from '../types';
import type { OptionSpec } from '../../lib/options';
import { studio, paperOption, paperOf, linesOf, safeName, fmtDate, localeFor, sheets, isoToday, type Doc, type RenderCtx, type Theme, type V } from './_docs-studio';
import {
  type Blk, type Surf, type Font, type Txt, vstack, ornament, rule, corners, wreath, mandala, toran, diya, archPath, notchFrame, star, balloon, confetti, bunting, rays, flower, leaf,
  tint, shade, mix, on, lum, wrap, tw, lineH, rng, PT, graphemes,
} from './_docs-draw';

type Box = { x: number; y: number; w: number; h: number };
const inset = (s: { w: number; h: number }, x: number, y = x, b = y): Box => ({ x, y, w: s.w - 2 * x, h: s.h - y - b });
/** Text colour that stays readable on a background. */
const readable = (c: string, bg: string) => {
  const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  let out = c;
  for (let i = 0; i < 10 && ratio(lum(out), lum(bg)) < 4; i++) out = mix(out, lum(bg) > 0.35 ? '#000000' : '#ffffff', 0.16);
  return out;
};
const sheetOption: OptionSpec = {
  key: 'layout', label: 'Print layout', type: 'segmented', options: [{ value: 'single', label: 'One card' }, { value: 'sheet', label: 'Fill an A4 sheet' }],
};
function deliver(v: V, w: number, h: number, file: string, draw: (s: Surf) => void): Doc {
  if (v.layout !== 'sheet') return { w, h, file, pages: [draw] };
  // Prefer a printable margin, but use the full sheet when that fits more cards (A6 on A4).
  const options = ([[210, 297], [297, 210]] as [number, number][]).flatMap((page) =>
    [6, 0].map((m) => ({ page, m, n: Math.floor((page[0] - 2 * m + 0.01) / w) * Math.floor((page[1] - 2 * m + 0.01) / h) })),
  );
  const best = options.reduce((x, y) => (y.n > x.n ? y : x));
  if (best.n < 2) throw new Error('Only one card of this size fits on an A4 sheet. Choose "One card" or a smaller size.');
  const { page } = best;
  const { pages, per } = sheets(best.n, w, h, page, draw, { margin: best.m, outline: true });
  return { w: page[0], h: page[1], file: file + '-sheet', pages, note: `${per} per sheet` };
}
const CARDS = ['5x7', 'a5', 'a6', '4x6', 'square', 'story', 'a4'];

// ---------------------------------------------------------------------------
// Wedding
// ---------------------------------------------------------------------------
const T_WED: Record<string, Record<string, string>> = {
  en: { weds: 'weds', when: 'Date', time: 'Time', venue: 'Venue', rsvp: 'RSVP' },
  hi: { weds: 'संग', when: 'दिनांक', time: 'समय', venue: 'स्थान', rsvp: 'दर्शनाभिलाषी' },
};
const wedBlocks = (v: V, c: { h: string; ink: string; acc: string }, nameFont: Font, part = 1): (Blk | false)[] => {
  const L = T_WED[v.lang] ?? T_WED.en;
  const loc = v.lang === 'hi' ? 'hi-IN' : 'en-GB';
  const parents = (t: string): Blk => ({ t, f: 'serif', i: true, z: 9.5, c: c.ink, gap: 0.6 });
  const name = (t: string, gap: number): Blk => ({ t, f: nameFont, b: true, i: nameFont === 'serif', z: 30, c: c.h, gap, lh: 1.1, one: true });
  return [
    { t: v.bless, f: 'serif', b: true, z: 11, c: c.acc },
    { t: v.intro, f: 'serif', z: 10.5, c: c.ink, gap: 3, lh: 1.35, part },
    name(v.a, 5),
    parents(v.aParents),
    { t: L.weds, f: nameFont, i: true, z: 15, c: c.acc, gap: 2.4 },
    name(v.b, 2.4),
    parents(v.bParents),
    ornament(c.acc, { gap: 4 }),
    { t: fmtDate(v.date, loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), f: 'serif', b: true, z: 13.5, c: c.h, gap: 3 },
    { t: v.time, f: 'serif', z: 11, c: c.ink, gap: 1 },
    { t: v.venue, f: 'serif', z: 11, c: c.ink, gap: 3, lh: 1.35 },
    ...linesOf(v.events).map((x, i): Blk => ({ t: x.replace(/\s*\|\s*/g, '  ·  '), f: 'serif', z: 9.5, c: c.ink, gap: i ? 0.6 : 4 })),
    !!v.rsvp?.trim() && { t: `${L.rsvp}: ${v.rsvp}`, f: 'serif', z: 9.5, b: true, c: c.acc, gap: 4 },
  ];
};
function wedding(v: V, c: RenderCtx): Doc {
  const [w, h] = paperOf(v);
  const t = c.t;
  const u = Math.min(w / 127, h / 178);
  const draw = (s: Surf) => {
    if (c.tpl === 'arch') {
      s.bg(t.m);
      mandala(s, 0, 0, 34 * u, t.a, 0.4, 0.2);
      mandala(s, s.w, 0, 34 * u, t.a, 0.4, 0.2);
      mandala(s, s.w / 2, s.h, 40 * u, t.a, 0.3, 0.2);
      const m = 11 * u;
      s.path(archPath(m, m, s.w - 2 * m, s.h - 2 * m), { fill: t.bg, stroke: t.a, lw: 1.1 * u });
      s.path(archPath(m + 2.4 * u, m + 3.2 * u, s.w - 2 * m - 4.8 * u, s.h - 2 * m - 5.6 * u), { stroke: t.a, lw: 0.3 * u });
      const lampY = m + 17 * u;
      s.line(s.w / 2, m + 5 * u, s.w / 2, lampY - 4 * u, t.a, 0.3 * u);
      diya(s, s.w / 2, lampY + 2 * u, 3.2 * u, t.a, mix(t.a, '#ff9a1f', 0.5));
      vstack(s, wedBlocks(v, { h: readable(t.m, t.bg), ink: readable('#4a3a34', t.bg), acc: readable(t.a, t.bg) }, 'serif', 0.78), { x: m + 6.5 * u, y: m + 25 * u, w: s.w - 2 * m - 13 * u, h: s.h - 2 * m - 33 * u }, { grow: u, fill: 1.15 });
    } else if (c.tpl === 'floral') {
      s.bg(t.bg);
      corners(s, -3 * u, 58 * u, { flower: t.m, leaf: mix(t.a, '#5d7a55', 0.75), centre: tint(t.a, 0.2) }, 'tl br');
      corners(s, -3 * u, 32 * u, { flower: tint(t.m, 0.25), leaf: mix(t.a, '#5d7a55', 0.6), centre: tint(t.a, 0.2) }, 'tr bl');
      s.rect(6 * u, 6 * u, s.w - 12 * u, s.h - 12 * u, { stroke: t.a, lw: 0.3 * u });
      vstack(s, wedBlocks(v, { h: readable(t.m, t.bg), ink: readable('#45484a', t.bg), acc: readable(t.a, t.bg) }, 'script'), inset(s, 18 * u, 33 * u), { grow: u, fill: 1.15 });
    } else if (c.tpl === 'toran') {
      s.bg(t.bg);
      mandala(s, s.w / 2, s.h * 0.52, s.w * 0.44, t.a, 0.16, 0.25);
      s.rect(0, 0, s.w, 4 * u, { fill: t.m });
      toran(s, 5 * u, mix(t.a, '#ff8c00', 0.65), mix(t.a, '#ffc400', 0.7), '#3f7d3a', Math.max(4, Math.round(s.w / (24 * u))));
      s.rect(0, s.h - 13 * u, s.w, 13 * u, { fill: t.m });
      const n = Math.round(s.w / (9 * u));
      for (let i = 0; i < n; i++) leaf(s, ((i + 0.5) * s.w) / n, s.h - 13 * u, 5.4 * u, -Math.PI / 2, { fill: t.m }, 0.42);
      for (let i = 0; i < 5; i++) diya(s, ((i + 0.5) * s.w) / 5, s.h - 5 * u, 3 * u, tint(t.a, 0.1), '#ffb52e');
      vstack(s, wedBlocks(v, { h: readable(t.m, t.bg), ink: readable('#4a3a34', t.bg), acc: readable(shade(t.a, 0.25), t.bg) }, 'serif'), inset(s, 13 * u, 34 * u, 21 * u), { grow: u, fill: 1.15 });
    } else {
      s.bg(t.bg);
      const ini = [v.a, v.b].map((x: string) => graphemes(x?.trim() || ' ')[0]);
      s.rect(9 * u, 9 * u, s.w - 18 * u, s.h - 18 * u, { stroke: t.m, lw: 0.35 * u });
      s.rect(s.w / 2 - 15 * u, 8 * u, 30 * u, 2 * u, { fill: t.bg });
      s.circle(s.w / 2, 19 * u, 10.5 * u, { fill: t.bg, stroke: t.a, lw: 0.5 * u });
      s.text(ini.join(' & '), s.w / 2, 21.6 * u, { f: 'serif', z: 19 * u, c: readable(t.m, t.bg), al: 'c', max: 17 * u });
      vstack(s, wedBlocks(v, { h: readable(t.m, t.bg), ink: readable('#4b4f55', t.bg), acc: readable(t.a, t.bg) }, 'serif'), inset(s, 17 * u, 34 * u, 15 * u), { grow: u, fill: 1.15 });
    }
  };
  return deliver(v, w, h, `${safeName(v.a, 'wedding')}-${safeName(v.b, 'invitation')}-Wedding`, draw);
}
const WED_THEMES: [string, string, string, string][] = [
  ['Maroon and gold', '#7a1626', '#c79a3b', '#fdf6e9'],
  ['Emerald', '#0f4d43', '#c9a24a', '#f8f5ea'],
  ['Blush', '#b0506a', '#c79f6b', '#fff7f5'],
  ['Royal blue', '#1d2f66', '#c8a255', '#f6f5f0'],
  ['Plum', '#5b2150', '#cf9a5b', '#fbf4f6'],
  ['Sage', '#4a6350', '#b48a5a', '#f7f7f0'],
];
const weddingTool = studio({
  id: 'wedding',
  themes: WED_THEMES,
  templates: [{ id: 'arch', label: 'Royal arch' }, { id: 'floral', label: 'Floral' }, { id: 'toran', label: 'Marigold toran' }, { id: 'minimal', label: 'Monogram' }],
  presets: {
    label: 'Wording',
    options: [
      { value: 'en', label: 'English', set: { lang: 'en', bless: 'With the blessings of our families', intro: 'We request the pleasure of your company at the wedding of', a: 'Aarav', b: 'Diya', aParents: 'Son of Mrs Sunita and Mr Rajesh Kapoor', bParents: 'Daughter of Mrs Kavita and Mr Anil Verma', time: '7:00 pm onwards', venue: 'Lakeview Gardens, MG Road, Jaipur', events: 'Haldi | the day before, 10 am\nSangeet | the day before, 7 pm', rsvp: 'Kapoor family, 98765 43210' } },
      { value: 'hi', label: 'हिन्दी', set: { lang: 'hi', bless: '॥ श्री गणेशाय नमः ॥', intro: 'आपको सपरिवार सादर आमंत्रित करते हैं। शुभ विवाह के मंगल अवसर पर पधारकर वर-वधू को आशीर्वाद दें।', a: 'आरव', b: 'दिया', aParents: 'सुपुत्र श्रीमती सुनीता एवं श्री राजेश कपूर', bParents: 'सुपुत्री श्रीमती कविता एवं श्री अनिल वर्मा', time: 'सायं 7:00 बजे से', venue: 'लेकव्यू गार्डन, एम.जी. रोड, जयपुर', events: 'हल्दी | एक दिन पहले, प्रातः 10 बजे\nसंगीत | एक दिन पहले, सायं 7 बजे', rsvp: 'समस्त कपूर परिवार' } },
    ],
  },
  groups: [
    {
      title: 'Couple',
      items: [
        { key: 'a', label: 'First name', type: 'text', default: 'Aarav' },
        { key: 'b', label: 'Second name', type: 'text', default: 'Diya' },
        { key: 'aParents', label: 'First person, parents', type: 'text', width: 'full', default: 'Son of Mrs Sunita and Mr Rajesh Kapoor' },
        { key: 'bParents', label: 'Second person, parents', type: 'text', width: 'full', default: 'Daughter of Mrs Kavita and Mr Anil Verma' },
      ],
    },
    {
      title: 'Invitation',
      items: [
        { key: 'bless', label: 'Top line', type: 'text', width: 'full', default: 'With the blessings of our families' },
        { key: 'intro', label: 'Invitation text', type: 'textarea', rows: 2, width: 'full', default: 'We request the pleasure of your company at the wedding of' },
        { key: 'date', label: 'Wedding date', type: 'date', default: isoToday(60) },
        { key: 'time', label: 'Time', type: 'text', default: '7:00 pm onwards' },
        { key: 'venue', label: 'Venue', type: 'textarea', rows: 2, width: 'full', default: 'Lakeview Gardens, MG Road, Jaipur' },
        { key: 'events', label: 'Other functions (one per line, "Name | when")', type: 'textarea', rows: 3, width: 'full', default: 'Haldi | the day before, 10 am\nSangeet | the day before, 7 pm' },
        { key: 'rsvp', label: 'RSVP / hosts', type: 'text', width: 'full', default: 'Kapoor family, 98765 43210' },
        { key: 'lang', label: 'Labels and date', type: 'segmented', options: [{ value: 'en', label: 'English' }, { value: 'hi', label: 'हिन्दी' }] },
      ],
    },
    { title: 'Size', items: [paperOption(CARDS), sheetOption] },
  ],
  render: wedding,
});

// ---------------------------------------------------------------------------
// Birthday
// ---------------------------------------------------------------------------
const ordinal = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'));
function birthday(v: V, c: RenderCtx): Doc {
  const [w, h] = paperOf(v);
  const t = c.t;
  const u = Math.min(w / 127, h / 178);
  const age = Number.isFinite(v.age) && v.age > 0 ? Math.round(v.age) : 0;
  const party = [t.m, t.a, mix(t.m, '#ffd166', 0.7), tint(t.a, 0.45), tint(t.m, 0.4)];
  const when = [fmtDate(v.date, localeFor(v.title, v.kicker), { weekday: 'long', day: 'numeric', month: 'long' }), v.time].filter(Boolean).join(', ');
  const details = (ink: string, head: string, f: Font = 'sans'): (Blk | false)[] => [
    { t: when, f, b: true, z: 13, c: head, gap: 5 },
    { t: v.venue, f, z: 11, c: ink, gap: 1.5, lh: 1.35 },
    { t: v.note, f, i: f === 'serif', z: 10.5, c: ink, gap: 3.5, lh: 1.35 },
    !!v.rsvp?.trim() && { t: `${localeFor(v.title, v.kicker) === 'hi-IN' ? 'संपर्क' : 'RSVP'}: ${v.rsvp}`, f, b: true, z: 10, c: head, gap: 3.5 },
  ];
  const draw = (s: Surf) => {
    const ph = c.img.photo;
    const photo = (d: number, ring: string): Blk | false => !!ph && { h: d, gap: 3, draw: (z, x, y, W, k) => {
      z.circle(x + W / 2, y + (d * k) / 2, (d * k) / 2 + 1 * k, { fill: ring });
      z.img(ph, x + W / 2 - (d * k) / 2, y, d * k, d * k, { round: 'circle' });
    } };
    if (c.tpl === 'balloons') {
      s.bg(t.bg);
      s.circle(s.w * 0.5, s.h * 1.02, s.w * 0.62, { fill: tint(t.a, 0.78) });
      const B = [[0.1, 0.13, 10], [0.24, 0.07, 8], [0.9, 0.12, 11], [0.77, 0.06, 8], [0.06, 0.32, 7], [0.95, 0.33, 7], [0.39, 0.04, 6], [0.62, 0.045, 6]];
      B.forEach(([x, y, r], i) => balloon(s, x * s.w, y * s.h, r * u, party[i % party.length], 3));
      const head = readable(t.m, t.bg);
      vstack(s, [
        { t: v.kicker, z: 12, b: true, c: readable(t.a, t.bg), ls: 0.3 },
        photo(38, t.a),
        { t: v.name, f: 'script', z: 46, c: head, gap: 2, lh: 1.05, one: true },
        age ? { t: `turns ${age}`, z: 20, b: true, c: readable(t.a, t.bg), gap: 1 } : { t: v.title, z: 15, b: true, c: readable(t.a, t.bg), gap: 1 },
        ...details('#4c4c55', head),
      ], inset(s, 15 * u, 38 * u, 14 * u), { grow: u });
    } else if (c.tpl === 'confetti') {
      s.bg(t.m);
      const box = inset(s, 16 * u, 24 * u);
      confetti(s, 190, [t.a, '#ffffff', tint(t.a, 0.5), mix(t.m, '#ffffff', 0.45), '#ffd166'], 11, (x, y) => x < box.x || x > box.x + box.w || y < box.y || y > box.y + box.h);
      s.rect(box.x, box.y, box.w, box.h, { fill: t.bg, r: 5 * u });
      const head = readable(t.m, t.bg);
      vstack(s, [
        { t: v.kicker?.toUpperCase(), z: 10.5, b: true, c: readable(t.a, t.bg), ls: 0.6 },
        photo(36, t.a),
        { t: v.name, z: 34, b: true, c: head, gap: 3, lh: 1.05, one: true },
        { t: age ? `${ordinal(age)} ${v.title}` : v.title, z: 14, c: '#4c4c55', gap: 1.5 },
        rule(t.a, 18, 1, 4),
        ...details('#4c4c55', head),
      ], { x: box.x + 8 * u, y: box.y + 8 * u, w: box.w - 16 * u, h: box.h - 16 * u }, { grow: u });
    } else if (c.tpl === 'milestone') {
      const bg = shade(t.m, 0.35);
      s.bg(bg);
      rays(s, s.w / 2, s.h * 0.34, Math.max(s.w, s.h), 48, t.m, 0.55);
      notchFrame(s, 6 * u, t.a, { n: 8 * u, lw: 0.7 * u });
      const gold = readable(t.a, bg);
      const r = rng(4);
      for (let i = 0; i < 26; i++) star(s, (0.1 + r() * 0.8) * s.w, (0.08 + r() * 0.3) * s.h, (0.6 + r() * 1.1) * u, gold, 4, 0.3, 0, 0.8);
      vstack(s, [
        { t: v.kicker, f: 'serif', i: true, z: 13, c: '#f5efe2' },
        photo(34, t.a),
        { t: age ? String(age) : v.title, f: 'serif', b: true, z: age ? 92 : 30, c: gold, gap: 1, lh: 1, one: true },
        { t: v.name, f: 'serif', i: true, z: 28, c: '#ffffff', gap: 1, one: true },
        ornament(gold, { gap: 4 }),
        ...details('#f0eadd', gold, 'serif'),
      ], inset(s, 17 * u, 16 * u), { grow: u });
    } else {
      s.bg(t.bg);
      bunting(s, 5 * u, party, 9, 0.09);
      const n = 6;
      for (let i = 0; i < n; i++) s.circle(((i + 0.5) * s.w) / n, s.h + 2 * u, s.w / n / 1.55, { fill: party[i % party.length], alpha: 0.9 });
      confetti(s, 70, party, 5, (x, y) => y < s.h * 0.86 && y > s.h * 0.24 && (x < 13 * u || x > s.w - 13 * u));
      const head = readable(t.m, t.bg);
      const cake: Blk = { h: 24, gap: 0, draw: (z, x, y, W, k) => {
        const cx = x + W / 2;
        const tier = (W2: number, y1: number, H: number, col: string, ic: string) => {
          z.rect(cx - W2 / 2, y1, W2, H, { fill: col, r: 1.2 * k });
          const m = 6;
          for (let i = 0; i < m; i++) z.circle(cx - W2 / 2 + ((i + 0.5) * W2) / m, y1 + 1.4 * k, W2 / m / 1.9, { fill: ic });
        };
        tier(30 * k, y + 14 * k, 10 * k, t.a, tint(t.a, 0.75));
        tier(20 * k, y + 6.5 * k, 8 * k, t.m, tint(t.m, 0.75));
        const nC = Math.min(5, age || 3);
        for (let i = 0; i < nC; i++) {
          const X = cx + (i - (nC - 1) / 2) * 3.4 * k;
          z.rect(X - 0.5 * k, y + 2.4 * k, 1 * k, 3.6 * k, { fill: party[(i + 2) % 5] });
          leaf(z, X, y + 2.4 * k, 2.4 * k, -Math.PI / 2, { fill: '#ffab2e' }, 0.34);
        }
        z.rect(cx - 19 * k, y + 23.6 * k, 38 * k, 0.9 * k, { fill: head, r: 0.4 * k });
      } };
      vstack(s, [
        ph ? photo(40, t.a) : cake,
        { t: v.kicker, z: 12, b: true, c: readable(t.a, t.bg), gap: 5 },
        { t: `${v.name}${age ? ` is turning ${age}` : ''}`, z: 27, b: true, c: head, gap: 1.5, lh: 1.1 },
        ...details('#4c4c55', head),
      ], inset(s, 16 * u, 34 * u, 20 * u), { grow: u });
    }
  };
  return deliver(v, w, h, `${safeName(v.name, 'birthday')}-Birthday-Invitation`, draw);
}
const birthdayTool = studio({
  id: 'birthday',
  themes: [
    ['Party', '#6c3fc5', '#ef6f6c', '#fff9f2'],
    ['Sky', '#1f6fb2', '#f49d37', '#f3f9fd'],
    ['Mint', '#17766a', '#ff7f6b', '#f1fbf7'],
    ['Berry', '#b3205c', '#f2a63b', '#fff5f7'],
    ['Midnight gold', '#22305c', '#d9b158', '#faf7ef'],
    ['Leaf', '#3b7a3f', '#e98a3a', '#f8fbef'],
  ],
  templates: [{ id: 'balloons', label: 'Balloons' }, { id: 'confetti', label: 'Confetti' }, { id: 'milestone', label: 'Golden milestone' }, { id: 'cake', label: 'Cake and bunting' }],
  presets: {
    label: 'Wording',
    options: [
      { value: 'kid', label: 'Child’s party', set: { kicker: 'You are invited!', title: 'Birthday party', name: 'Kabir', age: 6, note: 'Games, cake and lots of balloons. Parents are welcome to stay.' } },
      { value: 'adult', label: 'Milestone (30, 40, 50…)', set: { kicker: 'Please join us to celebrate', title: 'Birthday dinner', name: 'Neha', age: 40, note: 'Dinner and music. Your presence is the best present.' } },
      { value: 'hi', label: 'हिन्दी', set: { kicker: 'आप सादर आमंत्रित हैं', title: 'जन्मदिन समारोह', name: 'कबीर', age: NaN, time: 'सायं 5 से 8 बजे', venue: 'फ़्लैट 402, ग्रीन पार्क सोसायटी\nबाणेर, पुणे', rsvp: 'नेहा, 98765 43210', note: 'केक, खेल और ढेर सारी मस्ती। आपके आने से हमारी खुशी दोगुनी होगी।' } },
    ],
  },
  groups: [
    {
      title: 'Party details',
      items: [
        { key: 'name', label: 'Whose birthday', type: 'text', default: 'Kabir' },
        { key: 'age', label: 'Age (optional)', type: 'number', min: 1, max: 120, default: 6, width: 'sm' },
        { key: 'kicker', label: 'Top line', type: 'text', default: 'You are invited!' },
        { key: 'title', label: 'Event title', type: 'text', default: 'Birthday party' },
        { key: 'date', label: 'Date', type: 'date', default: isoToday(21) },
        { key: 'time', label: 'Time', type: 'text', default: '5 pm to 8 pm' },
        { key: 'venue', label: 'Venue', type: 'textarea', rows: 2, width: 'full', default: 'Flat 402, Green Park Society\nBaner, Pune' },
        { key: 'note', label: 'Message', type: 'textarea', rows: 2, width: 'full', default: 'Games, cake and lots of balloons. Parents are welcome to stay.' },
        { key: 'rsvp', label: 'RSVP', type: 'text', default: 'Neha, 98765 43210' },
        { image: 'photo', label: 'Photo (optional)' },
      ],
    },
    { title: 'Size', items: [paperOption(CARDS), sheetOption] },
  ],
  render: birthday,
});

// ---------------------------------------------------------------------------
// Event
// ---------------------------------------------------------------------------
function eventCard(v: V, c: RenderCtx): Doc {
  const [w, h] = paperOf(v);
  const t = c.t;
  const u = Math.min(w / 127, h / 178);
  const date = fmtDate(v.date, localeFor(v.title), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const code = v.link?.trim() ? c.qr(v.link) : null;
  const draw = (s: Surf) => {
    const qrBlk = (dark: string): Blk | false => !!code && { h: 20, gap: 4, draw: (z, x, y, W, k) => drawQr(z, code, vAl === 'l' ? x : x + W / 2 - 10 * k, y, 20 * k, dark) };
    let vAl: 'l' | 'c' = 'c';
    if (c.tpl === 'geo') {
      vAl = 'l';
      s.bg(t.bg);
      const q = s.w / 4;
      const tile = (x: number, y: number, kind: number, a: string, b: string) => {
        s.rect(x, y, q + 0.05, q + 0.05, { fill: b });
        const K = q * 0.5523;
        if (kind === 0) s.path([['M', x, y], ['L', x + q, y], ['C', x + q, y + K, x + K, y + q, x, y + q], ['Z']], { fill: a });
        if (kind === 1) s.circle(x + q / 2, y + q / 2, q * 0.36, { fill: a });
        if (kind === 2) s.poly([[x, y + q], [x + q, y], [x + q, y + q]], { fill: a });
        if (kind === 3) for (let i = 0; i < 4; i++) s.rect(x, y + (i * q) / 4, q, q / 8, { fill: a });
      };
      const C = [t.m, t.a, tint(t.a, 0.6), tint(t.m, 0.75)];
      const rows = s.h / s.w > 1.2 ? 2 : 1;
      const K = [0, 1, 2, 3, 2, 3, 0, 1];
      for (let r = 0; r < rows; r++) for (let i = 0; i < 4; i++) tile(i * q, r * q, K[r * 4 + i], C[(i + r) % 4], C[(i + r + 2) % 4]);
      const head = readable(t.m, t.bg);
      vstack(s, [
        { t: v.kicker?.toUpperCase(), z: 9.5, b: true, ls: 0.5, c: readable(t.a, t.bg) },
        { t: v.title, z: 27, b: true, c: head, gap: 2.5, lh: 1.08 },
        { t: v.about, z: 10.5, c: '#4a4d55', gap: 3, lh: 1.4 },
        { t: date, z: 12, b: true, c: head, gap: 5 },
        { t: v.time, z: 11, c: '#4a4d55', gap: 0.8 },
        { t: v.venue, z: 11, c: '#4a4d55', gap: 0.8, lh: 1.35 },
        qrBlk(head),
        !!v.rsvp?.trim() && { t: v.rsvp, z: 9.5, b: true, c: readable(t.a, t.bg), gap: 4 },
      ], { x: 11 * u, y: rows * q + 8 * u, w: s.w - 22 * u, h: s.h - rows * q - 17 * u }, { al: 'l', grow: u });
    } else if (c.tpl === 'deco') {
      const bg = shade(t.m, 0.3);
      s.bg(bg);
      const g = readable(t.a, bg);
      rays(s, s.w / 2, s.h + 4 * u, Math.min(s.w * 0.36, s.h * 0.27), 34, g, 0.55, Math.PI, Math.PI * 2);
      s.circle(s.w / 2, s.h + 4 * u, 18 * u, { fill: bg, stroke: g, lw: 0.6 * u });
      for (let i = 0; i < 3; i++) {
        const m = (6 + i * 1.8) * u;
        const k = (13 - i * 3.4) * u;
        s.poly([[m + k, m], [s.w - m - k, m], [s.w - m - k, m + k / 2], [s.w - m - k / 2, m + k / 2], [s.w - m - k / 2, m + k], [s.w - m, m + k], [s.w - m, s.h - m], [m, s.h - m], [m, m + k], [m + k / 2, m + k], [m + k / 2, m + k / 2], [m + k, m + k / 2]], { stroke: g, lw: (i ? 0.25 : 0.6) * u });
      }
      vstack(s, [
        { t: v.kicker?.toUpperCase(), f: 'serif', z: 10.5, ls: 0.9, c: '#efe8d8' },
        ornament(g, { gap: 3 }),
        { t: v.title?.toUpperCase(), f: 'serif', b: true, z: 25, ls: 0.6, c: g, gap: 3, lh: 1.15 },
        { t: v.about, f: 'serif', i: true, z: 11, c: '#efe8d8', gap: 4, lh: 1.4 },
        rule(g, 26, 0.4, 5),
        { t: date, f: 'serif', b: true, z: 13, c: '#ffffff', gap: 4 },
        { t: v.time, f: 'serif', z: 11, c: '#efe8d8', gap: 1 },
        { t: v.venue, f: 'serif', z: 11, c: '#efe8d8', gap: 1, lh: 1.35 },
        qrBlk('#111111'),
        { t: v.rsvp, f: 'serif', z: 10, c: g, gap: 4 },
      ], { x: 18 * u, y: 20 * u, w: s.w - 36 * u, h: s.h - 20 * u - Math.min(s.w * 0.36, s.h * 0.27) }, { grow: u });
    } else if (c.tpl === 'botanical') {
      s.bg(t.bg);
      wreath(s, s.w / 2, s.h / 2, Math.min(s.w * 0.42, s.h * 0.42), { flower: t.a, leaf: t.m, centre: tint(t.a, 0.6) });
      const head = readable(t.m, t.bg);
      if (s.h > s.w * 1.15) {
        const r = Math.min(s.w, s.h) * 0.28;
        vstack(s, [
          { t: v.kicker, f: 'serif', i: true, z: 10, c: '#4d5450' },
          { t: v.title, f: 'serif', b: true, z: 19, c: head, gap: 2, lh: 1.12 },
          rule(t.a, 14, 0.5, 3),
          { t: date, f: 'serif', z: 11, b: true, c: head, gap: 3 },
          { t: v.time, f: 'serif', z: 10, c: '#4d5450', gap: 0.6 },
        ], { x: s.w / 2 - r, y: s.h / 2 - r, w: r * 2, h: r * 2 }, { grow: u });
        const gap = (s.h - s.w) / 2 + s.w * 0.05 - 9 * u;
        vstack(s, [{ t: v.about, f: 'serif', i: true, z: 10.5, c: '#4d5450', lh: 1.4 }], { x: 14 * u, y: 6 * u, w: s.w - 28 * u, h: gap - 3 * u }, { grow: u });
        vstack(s, [
          { t: v.venue, f: 'serif', z: 10.5, c: '#4d5450', lh: 1.35 },
          { t: v.rsvp, f: 'serif', b: true, z: 9.5, c: head, gap: 1.5 },
        ], { x: 14 * u, y: s.h - gap - 3 * u, w: s.w - 28 * u - (code ? 22 * u : 0), h: gap - 3 * u }, { grow: u });
        if (code) drawQr(s, code, s.w - 31 * u, s.h - 25 * u, 20 * u, head);
      } else {
        const r = Math.min(s.w, s.h) * 0.29;
        vstack(s, [
          { t: v.kicker, f: 'serif', i: true, z: 10, c: '#4d5450' },
          { t: v.title, f: 'serif', b: true, z: 18, c: head, gap: 2, lh: 1.12 },
          { t: v.about, f: 'serif', i: true, z: 9.5, c: '#4d5450', gap: 2, lh: 1.35 },
          { t: date, f: 'serif', z: 11, b: true, c: head, gap: 3 },
          { t: v.time, f: 'serif', z: 10, c: '#4d5450', gap: 0.6 },
          { t: v.venue, f: 'serif', z: 10, c: '#4d5450', gap: 2 },
          { t: v.rsvp, f: 'serif', b: true, z: 9, c: head, gap: 2 },
          qrBlk(head),
        ], { x: s.w / 2 - r, y: s.h / 2 - r, w: r * 2, h: r * 2 }, { grow: u });
      }
    } else {
      // Spotlight: photo or gradient-like bands on top, details below.
      const ph = c.img.photo;
      const top = s.h * 0.42;
      s.bg(shade(t.m, 0.45));
      if (ph) s.img(ph, 0, 0, s.w, top);
      else {
        for (let i = 0; i < 9; i++) s.circle(s.w * 0.78, top * 0.3, s.w * (1.05 - i * 0.11), { fill: mix(shade(t.m, 0.35), t.a, i * 0.105) });
      }
      s.path([['M', 0, top - 12 * u], ['C', s.w * 0.3, top + 6 * u, s.w * 0.65, top - 22 * u, s.w, top - 6 * u], ['L', s.w, s.h], ['L', 0, s.h], ['Z']], { fill: shade(t.m, 0.45) });
      vAl = 'l';
      const g = readable(t.a, shade(t.m, 0.45));
      vstack(s, [
        { t: v.kicker?.toUpperCase(), z: 9.5, b: true, ls: 0.6, c: g },
        { t: v.title, z: 26, b: true, c: '#ffffff', gap: 2.5, lh: 1.08 },
        { t: v.about, z: 10.5, c: '#d9d9e2', gap: 3, lh: 1.4 },
        { t: date, z: 12, b: true, c: '#ffffff', gap: 5 },
        { t: [v.time, v.venue].filter((x: string) => x?.trim()).join('\n'), z: 10.5, c: '#d9d9e2', gap: 1, lh: 1.4 },
        qrBlk('#111111'),
        { t: v.rsvp, z: 9.5, b: true, c: g, gap: 4 },
      ], { x: 11 * u, y: top + 3 * u, w: s.w - 22 * u, h: s.h - top - 12 * u }, { al: 'l', grow: u });
    }
  };
  return deliver(v, w, h, `${safeName(v.title, 'event')}-Invitation`, draw);
}
function drawQr(s: Surf, m: { size: number; data: ArrayLike<number> }, x: number, y: number, size: number, dark: string) {
  const u = size / (m.size + 8);
  s.rect(x, y, size, size, { fill: '#ffffff', r: size * 0.03 });
  for (let r = 0; r < m.size; r++)
    for (let c = 0; c < m.size; c++) {
      let n = 0;
      while (c + n < m.size && m.data[r * m.size + c + n]) n++;
      if (n) s.rect(x + (c + 4) * u, y + (r + 4) * u, n * u, u * 1.02, { fill: dark });
      c += n;
    }
}
const eventTool = studio({
  id: 'event',
  themes: [
    ['Navy and coral', '#1e2f55', '#ef7b5f', '#fbf7f1'],
    ['Teal and mustard', '#13525a', '#e0a63a', '#f7f6ee'],
    ['Aubergine', '#43224f', '#d6a354', '#faf5f7'],
    ['Olive', '#4b5a34', '#c97f4e', '#f9f8ef'],
    ['Charcoal', '#26282e', '#d8b25a', '#f5f4f1'],
    ['Crimson', '#8a1c33', '#e2a04e', '#fdf6f1'],
  ],
  templates: [{ id: 'geo', label: 'Geometric' }, { id: 'deco', label: 'Art deco' }, { id: 'botanical', label: 'Botanical' }, { id: 'spot', label: 'Spotlight' }],
  presets: {
    label: 'Start from an occasion',
    options: [
      { value: 'house', label: 'Housewarming', set: { kicker: 'New home', title: 'Housewarming Lunch', about: 'We have moved, and the first thing we want in our new home is good company.' } },
      { value: 'conf', label: 'Business event', set: { kicker: 'You are invited', title: 'Annual Partner Meet', about: 'An evening of short talks, product demos and dinner with the people who build with us.' } },
      { value: 'naming', label: 'Naming ceremony', set: { kicker: 'With love', title: 'Naming Ceremony', about: 'Join us as we welcome our little one and share the name we have chosen.' } },
      { value: 'puja', label: 'पूजा / कथा', set: { kicker: 'सादर आमंत्रण', title: 'सत्यनारायण कथा', time: 'प्रातः 10 बजे से', venue: 'फ़्लैट 402, ग्रीन पार्क सोसायटी, पुणे', rsvp: 'संपर्क: 98765 43210', about: 'आप सपरिवार पधारकर प्रसाद ग्रहण करें और हमें अनुगृहीत करें।' } },
      { value: 'school', label: 'School function', set: { kicker: 'Annual day', title: 'An Evening of Music and Drama', about: 'Our students have been rehearsing for weeks. Please come and cheer for them.' } },
    ],
  },
  groups: [
    {
      title: 'Event details',
      items: [
        { key: 'kicker', label: 'Top line', type: 'text', default: 'You are invited' },
        { key: 'title', label: 'Event name', type: 'text', width: 'lg', default: 'Annual Partner Meet' },
        { key: 'about', label: 'Description', type: 'textarea', rows: 3, width: 'full', default: 'An evening of short talks, product demos and dinner with the people who build with us.' },
        { key: 'date', label: 'Date', type: 'date', default: isoToday(30) },
        { key: 'time', label: 'Time', type: 'text', default: '6:30 pm onwards' },
        { key: 'venue', label: 'Venue', type: 'textarea', rows: 2, width: 'full', default: 'Terrace Hall, Harbour House, Mumbai' },
        { key: 'rsvp', label: 'RSVP line', type: 'text', width: 'full', default: 'RSVP by phone: 98765 43210' },
        { key: 'link', label: 'Link for a QR code (map or registration, optional)', type: 'text', width: 'full' },
        { image: 'photo', label: 'Photo (used by the Spotlight template)' },
      ],
    },
    { title: 'Size', items: [paperOption(CARDS), sheetOption] },
  ],
  render: eventCard,
});

// ---------------------------------------------------------------------------
// Thank-you card
// ---------------------------------------------------------------------------
function thanks(v: V, c: RenderCtx): Doc {
  const [w, h] = paperOf(v, v.orient === 'l');
  const t = c.t;
  const u = Math.min(w, h) / 105;
  const draw = (s: Surf) => {
    const dark = c.tpl === 'bold';
    const bg = dark ? t.m : t.bg;
    s.bg(bg);
    const head = dark ? on(t.m) : readable(t.m, t.bg);
    const ink = dark ? mix(on(t.m), t.m, 0.15) : '#4a4d52';
    const body = (f: Font): (Blk | false)[] => [
      { t: v.to, f, b: true, z: 11.5, c: head, gap: 4 },
      { t: v.msg, f, z: 11, c: ink, gap: 2, lh: 1.45 },
      { t: v.from, f: 'script', z: 19, c: dark ? readable(t.a, bg) : readable(t.a, bg), gap: 4 },
    ];
    if (c.tpl === 'botanical') {
      corners(s, -2 * u, 42 * u, { flower: t.a, leaf: t.m, centre: tint(t.a, 0.6) }, 'tl br');
      vstack(s, [{ t: v.title, f: 'script', z: 44, c: head, lh: 1.05 }, ...body('serif')], inset(s, 17 * u, 22 * u), { grow: u });
    } else if (c.tpl === 'bold') {
      s.circle(s.w, 0, 42 * u, { fill: t.a });
      s.circle(s.w, 0, 28 * u, { fill: mix(t.a, t.m, 0.35) });
      s.circle(0, s.h, 30 * u, { fill: mix(t.m, on(t.m), 0.13) });
      for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) s.circle(s.w - (8 + i * 3) * u, s.h - (8 + j * 3) * u, 0.5 * u, { fill: t.a });
      vstack(s, [{ t: v.title, z: 36, b: true, c: head, lh: 1.02 }, { h: 1.2, gap: 4, draw: (z, x, y, _w, k) => z.rect(x, y, 18 * k, 1.2 * k, { fill: t.a }) }, ...body('sans')], { x: 11 * u, y: 14 * u, w: s.w - 30 * u, h: s.h - 26 * u }, { al: 'l', grow: u });
    } else if (c.tpl === 'frame') {
      notchFrame(s, 6 * u, t.a, { n: 7 * u, lw: 0.6 * u });
      vstack(s, [{ t: v.title?.toUpperCase(), f: 'serif', z: 23, ls: 1.4, c: head, lh: 1.15 }, ornament(t.a, { gap: 3 }), ...body('serif')], inset(s, 17 * u, 15 * u), { grow: u });
    } else {
      const r = rng(9);
      const cols = [t.m, t.a, tint(t.a, 0.45), tint(t.m, 0.45)];
      const N = Math.round(s.w / (9 * u));
      for (let i = 0; i <= N; i++) {
        const H = (12 + r() * 17) * u;
        const x = (i * s.w) / N + (r() - 0.5) * 4 * u;
        s.path([['M', x, s.h], ['C', x, s.h - H * 0.5, x + 2 * u, s.h - H * 0.7, x, s.h - H]], { stroke: '#6b8f62', lw: 0.5 * u });
        leaf(s, x, s.h - H * 0.35, 7 * u, -0.7, { fill: '#7fa274' }, 0.22);
        leaf(s, x, s.h - H * 0.25, 7 * u, -2.45, { fill: '#6b8f62' }, 0.22);
        flower(s, x, s.h - H, (3.2 + r() * 2.2) * u, cols[i % 4], '#f2c14e', 6 + (i % 3), r());
      }
      vstack(s, [{ t: v.title, f: 'script', z: 44, c: head, lh: 1.05 }, ...body('sans')], { x: 13 * u, y: 9 * u, w: s.w - 26 * u, h: s.h - 44 * u }, { grow: u });
    }
  };
  return deliver(v, w, h, 'Thank-You-Card', draw);
}
const thanksTool = studio({
  id: 'thanks',
  themes: [
    ['Garden', '#3f6b52', '#d9736b', '#fdfaf4'],
    ['Blue hour', '#234a7c', '#e79a4d', '#f6f8fb'],
    ['Rose', '#9b3d5b', '#c99655', '#fff7f7'],
    ['Lilac', '#5a4690', '#e08fb0', '#faf7fd'],
    ['Terracotta', '#a34a2e', '#3f7f7a', '#fdf6ef'],
  ],
  templates: [{ id: 'meadow', label: 'Meadow' }, { id: 'botanical', label: 'Floral corners' }, { id: 'frame', label: 'Classic frame' }, { id: 'bold', label: 'Bold shapes' }],
  presets: {
    label: 'Message ideas',
    options: [
      { value: 'gift', label: 'For a gift', set: { msg: 'Your gift was such a thoughtful surprise. It already has a favourite place in our home, and we will think of you every time we use it.' } },
      { value: 'guest', label: 'Wedding guests', set: { msg: 'Thank you for celebrating with us. Having you there made the day complete, and your good wishes mean more than we can say.' } },
      { value: 'customer', label: 'Customers', set: { to: 'Dear customer,', from: 'Team Bluefern', msg: 'Thank you for your order. We are a small team and every purchase matters to us. If anything is not right, write to us and we will fix it.' } },
      { value: 'teacher', label: 'Teacher', set: { to: 'Dear teacher,', msg: 'Thank you for your patience, your stories and for believing in us on the difficult days. We will carry your lessons with us.' } },
      { value: 'hi', label: 'हिन्दी', set: { title: 'धन्यवाद', to: 'प्रिय मित्र,', from: 'आपके अपने', msg: 'आपके स्नेह और शुभकामनाओं के लिए हम हृदय से आभारी हैं। आपका साथ हमारे लिए बहुत मायने रखता है।' } },
    ],
  },
  groups: [
    {
      title: 'Message',
      items: [
        { key: 'title', label: 'Heading', type: 'text', default: 'Thank you' },
        { key: 'to', label: 'To', type: 'text', default: 'Dear Meera and Arjun,' },
        { key: 'msg', label: 'Message', type: 'textarea', rows: 4, width: 'full', default: 'Your gift was such a thoughtful surprise. It already has a favourite place in our home, and we will think of you every time we use it.' },
        { key: 'from', label: 'From', type: 'text', default: 'Riya & Dev' },
      ],
    },
    { title: 'Size', items: [paperOption(['a6', '4x6', '5x7', 'a5', 'square', 'story']), { key: 'orient', label: 'Orientation', type: 'segmented', options: [{ value: 'p', label: 'Portrait' }, { value: 'l', label: 'Landscape' }], default: 'l' }, sheetOption] },
  ],
  render: thanks,
});

// ---------------------------------------------------------------------------
// Marriage biodata
// ---------------------------------------------------------------------------
const BIO_EN = {
  title: 'Marriage Biodata', bless: 'With divine blessings', name: 'Ananya Sharma',
  h1: 'Personal details', h2: 'Education and work', h3: 'Family details', h4: 'Contact',
  personal: 'Date of birth: 14 August 1997\nTime of birth: 6:45 am\nPlace of birth: Pune\nHeight: 5 ft 4 in\nReligion: Hindu\nMother tongue: Hindi\nDiet: Vegetarian',
  work: 'Education: MBA (Finance), Pune University\nOccupation: Financial analyst\nWorks at: Pune',
  family: 'Father: Mr Rajesh Sharma, bank manager\nMother: Mrs Sunita Sharma, teacher\nSiblings: One younger brother, studying engineering\nNative place: Indore',
  contact: 'Phone: +91 98765 43210\nAddress: Kothrud, Pune 411038',
};
const BIO_HI = {
  title: 'विवाह परिचय पत्र', bless: '॥ श्री गणेशाय नमः ॥', name: 'अनन्या शर्मा',
  h1: 'व्यक्तिगत विवरण', h2: 'शिक्षा एवं व्यवसाय', h3: 'पारिवारिक विवरण', h4: 'संपर्क',
  personal: 'जन्म तिथि: 14 अगस्त 1997\nजन्म समय: प्रातः 6:45\nजन्म स्थान: पुणे\nऊँचाई: 5 फ़ीट 4 इंच\nधर्म: हिन्दू\nराशि: कर्क\nखान-पान: शाकाहारी',
  work: 'शिक्षा: एम.बी.ए. (वित्त), पुणे विश्वविद्यालय\nव्यवसाय: वित्तीय विश्लेषक\nकार्य स्थान: पुणे',
  family: 'पिता: श्री राजेश शर्मा, बैंक प्रबंधक\nमाता: श्रीमती सुनीता शर्मा, शिक्षिका\nभाई-बहन: एक छोटा भाई, अध्ययनरत\nमूल निवास: इंदौर',
  contact: 'फ़ोन: +91 98765 43210\nपता: कोथरूड, पुणे 411038',
};
type BioRow = { k: string; q: string };
function biodata(v: V, c: RenderCtx): Doc {
  const [w, h] = paperOf(v);
  const t = c.t;
  const secs = [[v.h1, v.personal], [v.h2, v.work], [v.h3, v.family], [v.h4, v.contact], [v.h5, v.extra]]
    .map(([title, body]) => ({ title: String(title ?? ''), rows: linesOf(body).map((l): BioRow => {
      const i = l.indexOf(':');
      return i > 0 ? { k: l.slice(0, i).trim(), q: l.slice(i + 1).trim() } : { k: '', q: l };
    }) }))
    .filter((x) => x.rows.length);
  if (!secs.length) throw new Error('Add at least one line of details.');
  const f: Font = c.tpl === 'modern' ? 'sans' : 'serif';

  /** Draw the detail list into a box at the largest size that fits. */
  const details = (s: Surf, b: Box, o: { head: string; ink: string; mute: string; style: 'center' | 'left' | 'pill'; photo?: Box }) => {
    const g = Math.max(0.6, Math.min(1, w / 210));
    const run = (z: number, paint: boolean, extra = 0) => {
      const lab: Txt = { f, z, c: o.mute, lh: 1.42 };
      const val: Txt = { f, z, b: true, c: o.ink, lh: 1.42 };
      const kw = Math.min(b.w * 0.36, Math.max(...secs.flatMap((x) => x.rows.map((r) => tw(r.k, lab)))) + 5);
      let y = b.y;
      secs.forEach((sec, i) => {
        if (i) y += z * 0.42 + extra;
        const hz = z * 1.22;
        const H = hz * PT * 1.75;
        const lim = (yy: number) => (o.photo && yy < o.photo.y + o.photo.h + 2 ? o.photo.x - b.x - 5 : b.w);
        if (sec.title.trim()) {
          if (paint) {
            const base = y + H * 0.64;
            const W = lim(y);
            const ho: Txt = { f, z: hz, b: true, c: o.head, max: W };
            if (o.style === 'center') {
              const half = tw(sec.title, ho) / 2 + 3;
              s.text(sec.title, b.x + W / 2, base, { ...ho, al: 'c' });
              for (const d of [-1, 1]) {
                const x1 = b.x + W / 2 + d * half;
                s.line(x1, base - hz * PT * 0.32, x1 + d * 18 * g, base - hz * PT * 0.32, t.a, 0.3);
                s.circle(x1, base - hz * PT * 0.32, 0.6 * g, { fill: t.a });
              }
            } else if (o.style === 'pill') {
              s.rect(b.x, y, tw(sec.title, ho) + 8, H, { fill: t.m, r: H / 2 });
              s.text(sec.title, b.x + 4, y + H * 0.68, { ...ho, c: on(t.m) });
            } else {
              s.text(sec.title, b.x, base, ho);
              s.line(b.x, y + H * 0.95, b.x + W, y + H * 0.95, t.a, 0.35);
            }
          }
          y += H + z * 0.13;
        }
        for (const r of sec.rows) {
          const W = lim(y);
          if (!r.k) {
            y = paint ? s.para(r.q, b.x, y, W, { ...val, b: false }) : y + wrap(r.q, W, { ...val, b: false }).length * lineH(val);
            continue;
          }
          const lines = wrap(r.k, kw - 3, lab).length;
          const n = Math.max(lines, wrap(r.q, W - kw, val).length, 1);
          if (paint) {
            s.para(r.k, b.x, y, kw - 3, lab);
            s.text(':', b.x + kw - 3, y + lineH(lab) * 0.76, lab);
            s.para(r.q, b.x + kw, y, W - kw, val);
          }
          y += n * lineH(val) + z * 0.05;
        }
      });
      return y - b.y;
    };
    let z = 15 * Math.max(0.72, g);
    while (z > 5 && run(z, false) > b.h) z -= 0.25;
    // Share out what is left between the sections, so the page looks filled.
    const left = Math.max(0, b.h - run(z, false));
    run(z, true, secs.length > 1 ? Math.min(9 * g, left / (secs.length - 1)) : 0);
  };

  const u = w / 210;
  const draw = (s: Surf) => {
    const ph = c.img.photo;
    /** Will this name need two lines? */
    const long = (z: number, max: number) => tw(v.name ?? '', { f, i: true, b: true, z: z * u }) > (max * u) / 0.72;
    s.bg(t.bg);
    const head = readable(t.m, t.bg);
    const ink = '#2f2a2a';
    const mute = '#6a5f5c';
    if (c.tpl === 'royal') {
      notchFrame(s, 8 * u, t.a, { n: 11 * u, lw: 1 * u });
      mandala(s, s.w / 2, s.h * 0.58, 62 * u, t.a, 0.13, 0.3);
      for (const [x, y] of [[8, 8], [202, 8], [8, s.h / u - 8], [202, s.h / u - 8]]) {
        mandala(s, x * u, y * u, 9 * u, t.m, 1, 0.22);
      }
      s.text(v.bless, s.w / 2, 25 * u, { f, b: true, z: 13 * u, c: readable(t.a, t.bg), al: 'c', max: 150 * u });
      s.text(v.title, s.w / 2, 36 * u, { f, b: true, z: 23 * u, c: head, al: 'c', max: 160 * u });
      ornament(t.a, { w: 34 }).draw!(s, 0, 39 * u, s.w, u);
      const pb = ph ? { x: s.w - 66 * u, y: 53 * u, w: 44 * u, h: 56 * u } : undefined;
      if (pb) {
        s.rect(pb.x - 1.6, pb.y - 1.6, pb.w + 3.2, pb.h + 3.2, { fill: '#ffffff', stroke: t.a, lw: 0.5 });
        s.img(ph, pb.x, pb.y, pb.w, pb.h);
      }
      s.text(v.name, pb ? 24 * u : s.w / 2, 57 * u, { f, i: true, b: true, z: 20 * u, c: head, al: pb ? 'l' : 'c', max: (pb ? 112 : 160) * u, two: true });
      details(s, { x: 24 * u, y: 64 * u, w: s.w - 48 * u, h: s.h - 64 * u - 22 * u }, { head, ink, mute, style: ph ? 'left' : 'center', photo: pb });
    } else if (c.tpl === 'floral') {
      const cc = { flower: t.m, leaf: mix(t.a, '#5d7a55', 0.75), centre: tint(t.a, 0.3) };
      corners(s, -4 * u, 72 * u, cc, 'tl br');
      corners(s, -4 * u, 38 * u, { ...cc, flower: tint(t.m, 0.3) }, 'tr bl');
      s.rect(7 * u, 7 * u, s.w - 14 * u, s.h - 14 * u, { stroke: t.a, lw: 0.35 });
      let y = 26 * u;
      s.text(v.bless, s.w / 2, y, { f, i: true, z: 12 * u, c: readable(t.a, t.bg), al: 'c', max: 90 * u });
      s.text(v.title, s.w / 2, (y += 11 * u), { f, b: true, z: 21 * u, c: head, al: 'c', max: 100 * u });
      if (ph) {
        s.circle(s.w / 2, y + 28 * u, 22.4 * u, { fill: t.a });
        s.img(ph, s.w / 2 - 21.4 * u, y + 6.6 * u, 42.8 * u, 42.8 * u, { round: 'circle' });
        y += 50 * u;
      } else y += 2 * u;
      s.text(v.name, s.w / 2, (y += (ph && long(21, 130) ? 18 : 12) * u), { f, i: true, b: true, z: 21 * u, c: head, al: 'c', max: 130 * u, two: true });
      details(s, { x: 34 * u, y: y + 6 * u, w: s.w - 68 * u, h: s.h - y - 34 * u }, { head, ink, mute, style: 'center' });
    } else if (c.tpl === 'toran') {
      s.rect(0, 0, s.w, 5 * u, { fill: t.m });
      toran(s, 6 * u, mix(t.a, '#ff8c00', 0.65), mix(t.a, '#ffc400', 0.7), '#3f7d3a', 8);
      s.rect(0, s.h - 9 * u, s.w, 9 * u, { fill: t.m });
      for (let i = 0; i < 21; i++) leaf(s, ((i + 0.5) * s.w) / 21, s.h - 9 * u, 6 * u, -Math.PI / 2, { fill: i % 2 ? t.a : t.m }, 0.42);
      diya(s, 22 * u, s.h - 23 * u, 5 * u, t.m, '#ffb52e');
      diya(s, s.w - 22 * u, s.h - 23 * u, 5 * u, t.m, '#ffb52e');
      s.text(v.bless, s.w / 2, 43 * u, { f, b: true, z: 13 * u, c: readable(shade(t.a, 0.2), t.bg), al: 'c', max: 150 * u });
      s.text(v.title, s.w / 2, 54 * u, { f, b: true, z: 23 * u, c: head, al: 'c', max: 160 * u });
      const pb = ph ? { x: s.w - 64 * u, y: 63 * u, w: 44 * u, h: 56 * u } : undefined;
      if (pb) {
        s.rect(pb.x - 1.4, pb.y - 1.4, pb.w + 2.8, pb.h + 2.8, { fill: t.m, r: 3 });
        s.img(ph, pb.x, pb.y, pb.w, pb.h, { round: 2.2 });
      }
      const dn = long(20, pb ? 114 : 160) ? 3.5 * u : 0;
      s.text(v.name, 22 * u, 69 * u + dn, { f, i: true, b: true, z: 20 * u, c: head, max: (pb ? 114 : 160) * u, two: true });
      details(s, { x: 22 * u, y: 75 * u + dn, w: s.w - 44 * u, h: s.h - 75 * u - dn - 37 * u }, { head, ink, mute, style: 'pill', photo: pb });
    } else {
      s.rect(0, 0, s.w, 58 * u, { fill: t.m });
      s.circle(s.w - 12 * u, 6 * u, 38 * u, { fill: mix(t.m, on(t.m), 0.08) });
      s.rect(0, 58 * u, s.w, 1.6 * u, { fill: t.a });
      const x = ph ? 74 * u : 20 * u;
      if (ph) {
        s.rect(18.8 * u, 16.8 * u, 46.4 * u, 58.4 * u, { fill: '#ffffff', r: 3 * u });
        s.img(ph, 20 * u, 18 * u, 44 * u, 56 * u, { round: 2.4 * u });
      }
      s.text(v.bless, x, 20 * u, { f, z: 11 * u, c: mix(on(t.m), t.a, 0.45), max: s.w - x - 16 * u });
      s.text(v.name, x, 36 * u, { f, b: true, z: 27 * u, c: on(t.m), max: s.w - x - 16 * u, two: true });
      s.text(v.title, x, 46 * u, { f, z: 13 * u, c: mix(on(t.m), t.m, 0.15), max: s.w - x - 16 * u });
      const y = (ph ? 83 : 70) * u;
      details(s, { x: 20 * u, y, w: s.w - 40 * u, h: s.h - y - 16 * u }, { head, ink, mute, style: 'left' });
    }
  };
  return { w, h, pages: [draw], file: safeName(v.name, 'marriage') + '-Biodata' };
}
const biodataTool = studio({
  id: 'biodata',
  themes: WED_THEMES,
  templates: [{ id: 'royal', label: 'Royal frame' }, { id: 'floral', label: 'Floral' }, { id: 'toran', label: 'Marigold toran' }, { id: 'modern', label: 'Modern' }],
  presets: { label: 'Language', options: [{ value: 'en', label: 'English sample', set: BIO_EN }, { value: 'hi', label: 'हिन्दी नमूना', set: BIO_HI }] },
  groups: [
    {
      title: 'Heading',
      items: [
        { key: 'name', label: 'Full name', type: 'text', default: BIO_EN.name },
        { key: 'title', label: 'Title', type: 'text', default: BIO_EN.title },
        { key: 'bless', label: 'Top line', type: 'text', width: 'full', default: BIO_EN.bless },
        { image: 'photo', label: 'Photo (optional)' },
      ],
    },
    {
      title: 'Details',
      items: [
        { key: 'h1', label: 'Section 1 heading', type: 'text', width: 'full', default: BIO_EN.h1 },
        { key: 'personal', label: 'One "Label: value" per line', type: 'textarea', rows: 7, width: 'full', default: BIO_EN.personal, hint: 'Add, remove or rename lines freely.' },
        { key: 'h2', label: 'Section 2 heading', type: 'text', width: 'full', default: BIO_EN.h2 },
        { key: 'work', label: 'Lines', type: 'textarea', rows: 3, width: 'full', default: BIO_EN.work },
        { key: 'h3', label: 'Section 3 heading', type: 'text', width: 'full', default: BIO_EN.h3 },
        { key: 'family', label: 'Lines', type: 'textarea', rows: 4, width: 'full', default: BIO_EN.family },
        { key: 'h4', label: 'Section 4 heading', type: 'text', width: 'full', default: BIO_EN.h4 },
        { key: 'contact', label: 'Lines', type: 'textarea', rows: 3, width: 'full', default: BIO_EN.contact },
        { key: 'h5', label: 'Extra section heading (optional)', type: 'text', width: 'full' },
        { key: 'extra', label: 'Lines', type: 'textarea', rows: 3, width: 'full' },
      ],
    },
    { title: 'Page', items: [paperOption(['a4', 'letter', 'story'], 'a4')] },
  ],
  render: biodata,
});

const tools: Record<string, ToolMount> = {
  'wedding-invitation-maker': weddingTool,
  'birthday-invitation-maker': birthdayTool,
  'event-invitation-maker': eventTool,
  'thank-you-card-maker': thanksTool,
  'marriage-biodata-maker': biodataTool,
};
export default tools;
