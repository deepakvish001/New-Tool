/** Printables for work and shops: certificates, cards, badges, labels, tags, tickets, menus. */
import type { ToolMount } from '../types';
import type { OptionSpec } from '../../lib/options';
import { studio, paperOption, paperOf, linesOf, safeName, fmtDate, sheets, isoToday, type Doc, type RenderCtx, type V } from './_docs-studio';
import {
  type Blk, type Surf, type Txt, type Font, type Flow, vstack, ornament, rule, lrule, guilloche, notchFrame, seal, mandala, corners, star, leaf, qr, rays,
  tint, shade, mix, on, lum, tw, wrap, lineH, paginate, drawFlow, space, flowText, PT, graphemes, packFit,
} from './_docs-draw';

type C4 = [string, string, string, string][];
const THEMES: C4 = [
  ['Navy and gold', '#1c2c54', '#c39a45', '#fbf8f1'],
  ['Teal', '#0f5257', '#e08e45', '#f3f8f7'],
  ['Burgundy', '#6e1a2e', '#c89b52', '#fcf6f3'],
  ['Forest', '#24513a', '#c2a14d', '#f6f8f2'],
  ['Charcoal', '#25272c', '#e2614a', '#f6f5f3'],
  ['Violet', '#46318f', '#f0a13c', '#f8f6fd'],
];
const INK = '#2a2c33';
const MUTE = '#666b75';
const safe = (c: string, bg: string) => {
  let out = c;
  for (let i = 0; i < 10; i++) {
    const [a, b] = [lum(out), lum(bg)];
    if ((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4) break;
    out = mix(out, b > 0.35 ? '#000000' : '#ffffff', 0.16);
  }
  return out;
};
const cells = (l: string) => l.split('|').map((x) => x.trim());
const initials = (n: string) => String(n ?? '').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => graphemes(x)[0]).join('').toUpperCase();
/** Logo, or a monogram when there is none. */
function mark(s: Surf, c: RenderCtx, name: string, x: number, y: number, z: number, bg: string, al: 'l' | 'c' | 'r' = 'c') {
  if (c.img.logo) return s.img(c.img.logo, x, y, z, z, { fit: 'contain', al });
  const t = initials(name);
  if (!t) return;
  s.rect(x, y, z, z, { fill: bg, r: z * 0.2 });
  s.text(t, x + z / 2, y + z * 0.65, { b: true, z: (z * 0.42) / PT, c: on(bg), al: 'c', max: z * 0.8 });
}
const need = <T,>(list: T[], msg: string) => {
  if (!list.length) throw new Error(msg);
  if (list.length > 1000) throw new Error('That is more than 1,000 items. Split the list into smaller batches.');
  return list;
};
const logoItem = { image: 'logo', label: 'Logo (optional)' };
const a4or: OptionSpec = paperOption(['a4', 'letter'], 'a4', 'Sheet');

// ---------------------------------------------------------------------------
// Certificate
// ---------------------------------------------------------------------------
function certificate(v: V, c: RenderCtx): Doc {
  const [w, h] = paperOf(v, true);
  const t = c.t;
  const people = need(linesOf(v.names).map(cells), 'Add at least one name.');
  const u = Math.min(w / 297, h / 210);
  const fill = (x: string, p: string[], i: number) =>
    String(x ?? '').replace(/\{name\}/gi, p[0] ?? '').replace(/\{detail\}/gi, p[1] ?? '').replace(/\{date\}/gi, fmtDate(v.date)).replace(/\{no\}/gi, no(i));
  const no = (i: number) => (v.prefix?.trim() ? v.prefix.trim() + String((Number.isFinite(v.start) ? Math.round(v.start) : 1) + i).padStart(3, '0') : '');
  const page = (p: string[], i: number) => (s: Surf) => {
    const serif: Font = c.tpl === 'modern' || c.tpl === 'minimal' ? 'sans' : 'serif';
    const bg = t.bg;
    const head = safe(t.m, bg);
    const acc = safe(t.a, bg);
    s.bg(bg);
    let box = { x: 38 * u, y: 24 * u, w: s.w - 76 * u, h: s.h - 78 * u };
    let al: 'l' | 'c' = 'c';
    let sx = [54 * u, s.w - 54 * u];
    if (c.tpl === 'classic') {
      guilloche(s, 8 * u, 11 * u, t.m);
      s.rect(21 * u, 21 * u, s.w - 42 * u, s.h - 42 * u, { stroke: t.a, lw: 0.5 * u });
      box = { x: 40 * u, y: 27 * u, w: s.w - 80 * u, h: s.h - 82 * u };
      sx = [70 * u, s.w - 70 * u];
    } else if (c.tpl === 'modern') {
      s.poly([[0, 0], [78 * u, 0], [0, 78 * u]], { fill: t.m });
      s.poly([[78 * u, 0], [92 * u, 0], [0, 92 * u], [0, 78 * u]], { fill: t.a });
      s.poly([[s.w, s.h], [s.w - 78 * u, s.h], [s.w, s.h - 78 * u]], { fill: t.m });
      s.poly([[s.w - 78 * u, s.h], [s.w - 92 * u, s.h], [s.w, s.h - 92 * u], [s.w, s.h - 78 * u]], { fill: t.a });
      s.rect(9 * u, 9 * u, s.w - 18 * u, s.h - 18 * u, { stroke: tint(t.m, 0.55), lw: 0.3 * u });
      box = { x: 48 * u, y: 24 * u, w: s.w - 96 * u, h: s.h - 78 * u };
      sx = [84 * u, s.w - 96 * u];
    } else if (c.tpl === 'elegant') {
      mandala(s, s.w / 2, s.h / 2, 82 * u, t.a, 0.13, 0.3);
      notchFrame(s, 9 * u, t.a, { n: 13 * u, lw: 1.1 * u });
      for (const [x, y] of [[13, 13], [s.w / u - 13, 13], [13, s.h / u - 13], [s.w / u - 13, s.h / u - 13]]) for (let k = 0; k < 8; k++) leaf(s, x * u, y * u, 6 * u, (k * Math.PI) / 4, { fill: k % 2 ? t.a : t.m }, 0.3);
    } else {
      s.rect(0, 0, 14 * u, s.h, { fill: t.m });
      s.rect(14 * u, 0, 2 * u, s.h, { fill: t.a });
      al = 'l';
      box = { x: 34 * u, y: 24 * u, w: s.w - 90 * u, h: s.h - 78 * u };
      sx = [64 * u, 138 * u];
    }
    if (c.img.logo) s.img(c.img.logo, al === 'c' ? s.w / 2 - 20 * u : s.w - 52 * u, 24 * u, al === 'c' ? 40 * u : 32 * u, 18 * u, { fit: 'contain', al: al === 'c' ? 'c' : 'r' });
    if (v.seal && al === 'c') box = { ...box, h: box.h - 12 * u };
    if (c.img.logo && al === 'c') box = { ...box, y: 44 * u, h: box.h - (44 * u - box.y) };
    vstack(s, [
      { t: v.org, f: serif, b: true, z: 13, ls: 0.3, c: acc },
      { t: serif === 'serif' ? v.title : v.title?.toUpperCase(), f: serif, b: true, z: serif === 'serif' ? 40 : 33, ls: serif === 'serif' ? 0.4 : 1.1, c: head, gap: 3, lh: 1.1, one: true },
      al === 'c' ? (serif === 'serif' ? ornament(t.a, { w: 40, gap: 3 }) : rule(t.a, 30, 1, 5)) : lrule(t.a, 30, 1.2, 5),
      { t: v.lead, f: serif, i: serif === 'serif', z: 14, c: MUTE, gap: 5 },
      { t: p[0], f: v.script ? 'script' : serif, b: true, i: serif === 'serif' && !v.script, z: v.script ? 48 : 36, c: head, gap: 3, lh: 1.15, one: true },
      al === 'c' && { h: 0.3, gap: 1, draw: (z: Surf, x: number, y: number, W: number, k: number) => z.line(x + W / 2 - 62 * k, y, x + W / 2 + 62 * k, y, tint(t.a, 0.3), 0.35 * k) },
      { t: fill(v.body, p, i), f: serif, z: 14.5, c: INK, gap: 5, lh: 1.42 },
    ], box, { al, grow: u, fill: 1.24 });
    const y = s.h - 36 * u;
    ([[v.sign1, v.role1, 'sig1'], [v.sign2, v.role2, 'sig2']] as string[][]).forEach(([n, r, k], j) => {
      if (!n?.trim() && !r?.trim()) return;
      s.img(c.img[k], sx[j] - 22 * u, y - 17 * u, 44 * u, 15 * u, { fit: 'contain' });
      s.line(sx[j] - 28 * u, y, sx[j] + 28 * u, y, MUTE, 0.3 * u);
      const O: Txt & { max: number } = { f: serif, b: true, z: 11.5 * u, c: INK, al: 'c', max: 56 * u };
      const drop = tw(n ?? '', O) > O.max / 0.72 ? 1.6 * u : 0;
      twoDown(s, n, sx[j], y + (drop ? 4.6 : 6) * u, O);
      s.text(r, sx[j], y + 11 * u + drop, { f: serif, z: 10 * u, c: MUTE, al: 'c', max: 58 * u });
    });
    if (v.seal) seal(s, al === 'c' ? s.w / 2 : s.w - 38 * u, s.h - (al === 'c' ? 54 : 56) * u, (al === 'c' ? 11 : 17) * u, t.a);
    const foot = [no(i) && `No. ${no(i)}`, v.date && fmtDate(v.date)].filter(Boolean).join('   ·   ');
    s.text(foot, al === 'c' ? s.w / 2 : 34 * u, s.h - (c.tpl === 'classic' ? 23.2 : 17) * u, { f: serif, z: 9 * u, c: MUTE, al: al === 'c' ? 'c' : 'l' });
  };
  return {
    w, h, file: people.length > 1 ? 'Certificates' : `Certificate-${safeName(people[0][0], 'name')}`,
    pages: people.map(page), names: people.map((p, i) => `${no(i) ? no(i) + '-' : ''}${p[0]}`),
    note: people.length > 1 ? `${people.length} certificates` : undefined,
  };
}
const certificateTool = studio({
  id: 'certificate',
  themes: THEMES,
  templates: [{ id: 'classic', label: 'Classic border' }, { id: 'modern', label: 'Modern corners' }, { id: 'elegant', label: 'Elegant frame' }, { id: 'minimal', label: 'Minimal' }],
  presets: {
    label: 'Certificate type',
    options: [
      { value: 'ach', label: 'Achievement', set: { title: 'Certificate of Achievement', lead: 'This certificate is proudly presented to', body: 'for securing {detail} in the Inter-School Science Quiz held on {date}.', names: 'Ananya Sharma | first place\nImran Khan | second place\nMeera Joshi | third place' } },
      { value: 'par', label: 'Participation', set: { title: 'Certificate of Participation', lead: 'This is to certify that', body: 'took part in {detail} on {date} with enthusiasm and good spirit.', names: 'Ananya Sharma | the Annual Art Workshop' } },
      { value: 'com', label: 'Course completion', set: { title: 'Certificate of Completion', lead: 'This is to certify that', body: 'has successfully completed the course “{detail}” on {date}.', names: 'Ananya Sharma | Basics of Photography' } },
      { value: 'app', label: 'Appreciation', set: { title: 'Certificate of Appreciation', lead: 'With sincere thanks to', body: 'for {detail}. Your effort made a real difference to our team.', names: 'Ananya Sharma | volunteering at the community food drive' } },
      { value: 'hi', label: 'हिन्दी प्रमाण पत्र', set: { title: 'प्रमाण पत्र', lead: 'प्रमाणित किया जाता है कि', body: 'ने वार्षिक विज्ञान प्रतियोगिता में {detail} प्राप्त किया। हम उनके उज्ज्वल भविष्य की कामना करते हैं।', names: 'अनन्या शर्मा | प्रथम स्थान' } },
    ],
  },
  groups: [
    {
      title: 'Names',
      items: [{ key: 'names', label: 'One person per line. Optional detail after a "|"', type: 'textarea', rows: 6, width: 'full', default: 'Ananya Sharma | first place\nImran Khan | second place\nMeera Joshi | third place', hint: 'Paste a whole class here: every line becomes its own certificate.' }],
    },
    {
      title: 'Text',
      items: [
        { key: 'org', label: 'Organisation', type: 'text', width: 'full', default: 'City Public School' },
        { key: 'title', label: 'Title', type: 'text', width: 'full', default: 'Certificate of Achievement' },
        { key: 'lead', label: 'Line above the name', type: 'text', width: 'full', default: 'This certificate is proudly presented to' },
        { key: 'body', label: 'Text below the name', type: 'textarea', rows: 3, width: 'full', default: 'for securing {detail} in the Inter-School Science Quiz held on {date}.', hint: 'Use {name}, {detail}, {date} and {no}.' },
        { key: 'date', label: 'Date', type: 'date', default: isoToday() },
        { key: 'prefix', label: 'Number prefix (optional)', type: 'text', placeholder: 'CPS-2026-' },
        { key: 'start', label: 'First number', type: 'number', default: 1, min: 0, showIf: (v) => !!v.prefix },
      ],
    },
    {
      title: 'Signatures and logo', closed: true,
      items: [
        logoItem,
        { key: 'sign1', label: 'Left name', type: 'text', default: 'Kavita Rao' }, { key: 'role1', label: 'Left title', type: 'text', default: 'Principal' }, { image: 'sig1', label: 'Left signature image' },
        { key: 'sign2', label: 'Right name', type: 'text', default: 'Arun Mehta' }, { key: 'role2', label: 'Right title', type: 'text', default: 'Coordinator' }, { image: 'sig2', label: 'Right signature image' },
        { key: 'seal', label: 'Show award seal', type: 'checkbox', default: true }, { key: 'script', label: 'Handwritten style name', type: 'checkbox', default: false }, a4or,
      ],
    },
  ],
  render: certificate,
});

// ---------------------------------------------------------------------------
// Business card
// ---------------------------------------------------------------------------
/** Centred text that uses a second line below when it is too long for one. */
function twoDown(s: Surf, t: string, x: number, y: number, o: Txt & { max: number }) {
  const long = tw(t ?? '', o) > o.max / 0.72;
  s.text(t, x, long ? y + (o.z ?? 10) * PT : y, { ...o, two: true });
}
const CARD: Record<string, [number, number]> = { us: [88.9, 50.8], eu: [85, 55], in: [90, 54], sq: [64, 64] };
function businessCard(v: V, c: RenderCtx): Doc {
  const [w, h] = CARD[v.size] ?? CARD.us;
  const t = c.t;
  const info = [v.phone, v.email, v.web, ...linesOf(v.address)].filter((x: string) => x?.trim());
  const code = v.qr?.trim() ? c.qr(v.qr) : null;
  const front = (s: Surf) => {
    const list = (x: number, y: number, W: number, col: string, dot: string, o: Txt = {}) => {
      const lh = Math.min(4, (s.h - y - 3.5) / Math.max(1, info.length));
      // One size for every line, so a long email does not look out of place.
      const z0 = Math.min(7.6, lh / PT / 1.25);
      const z = Math.max(4.6, z0 * Math.min(1, ...info.map((q) => (W - 2.6) / tw(q, { z: z0 }))));
      info.forEach((q, i) => {
        s.rect(x, y + i * lh - z * PT * 0.68, 0.8, z * PT * 0.68, { fill: dot });
        s.text(q, x + 2.6, y + i * lh, { z, c: col, max: W - 2.6, ...o });
      });
    };
    if (c.tpl === 'split') {
      const L = s.w * 0.36;
      s.bg('#ffffff');
      s.rect(0, 0, L, s.h, { fill: t.m });
      s.rect(L, 0, 1, s.h, { fill: t.a });
      const z = Math.min(20, L * 0.6);
      if (code) qr(s, code, L / 2 - z / 2, s.h / 2 - z / 2 - 3, z, '#111111');
      else mark(s, c, v.company || v.name, L / 2 - z / 2, s.h / 2 - z / 2 - 3, z, mix(t.m, on(t.m), 0.14));
      twoDown(s, v.company, L / 2, s.h / 2 + z / 2 + 3, { b: true, z: 7.6, c: on(t.m), al: 'c', max: L - 5 });
      s.text(v.name, L + 6, 12.5, { b: true, z: 14, c: safe(t.m, '#ffffff'), max: s.w - L - 10, two: true });
      s.text(v.role, L + 6, 17.4, { z: 8.4, c: safe(t.a, '#ffffff'), max: s.w - L - 10 });
      list(L + 6, 26.5, s.w - L - 10, INK, t.a);
    } else if (c.tpl === 'minimal') {
      s.bg(t.bg);
      s.text(v.name, s.w / 2, s.h * 0.34, { f: 'serif', z: 17, c: safe(t.m, t.bg), al: 'c', ls: 0.35, max: s.w - 14, two: true });
      s.text(v.role?.toUpperCase(), s.w / 2, s.h * 0.34 + 5.4, { z: 6.4, ls: 0.45, c: safe(t.a, t.bg), al: 'c', max: s.w - 14 });
      s.line(s.w / 2 - 8, s.h * 0.34 + 9.5, s.w / 2 + 8, s.h * 0.34 + 9.5, t.a, 0.35);
      const { lines: L, z } = packFit(info, '   ·   ', s.w - 14, { z: 7.4 }, 4);
      L.forEach((q, i) => s.text(q, s.w / 2, s.h - 6 - (L.length - 1 - i) * 3.9, { z, c: INK, al: 'c' }));
      s.rect(3, 3, s.w - 6, s.h - 6, { stroke: tint(t.a, 0.25), lw: 0.25 });
    } else if (c.tpl === 'corner') {
      s.bg('#ffffff');
      s.poly([[s.w, 0], [s.w - 34, 0], [s.w, 34]], { fill: t.m });
      s.poly([[s.w - 34, 0], [s.w - 40, 0], [s.w, 40], [s.w, 34]], { fill: t.a });
      s.poly([[0, s.h], [9, s.h], [0, s.h - 9]], { fill: tint(t.m, 0.8) });
      if (code) qr(s, code, s.w - 21, s.h - 21, 17, '#111111');
      else mark(s, c, v.company || v.name, s.w - 17, s.h - 17, 12, t.m);
      s.text(v.name, 7, 14, { b: true, z: 15, c: safe(t.m, '#ffffff'), max: s.w - 41, two: true });
      s.text(v.role, 7, 18.8, { z: 8.4, c: MUTE, max: s.w - 40 });
      s.text(v.company, 7, 23.4, { z: 8.4, b: true, c: safe(t.a, '#ffffff'), max: s.w - 38 });
      list(7, 31, s.w - 30, INK, t.a);
    } else {
      const bg = shade(t.m, 0.35);
      s.bg(bg);
      s.circle(s.w - 6, -4, 26, { stroke: t.a, lw: 0.3 });
      s.circle(s.w - 6, -4, 20, { stroke: t.a, lw: 0.3, alpha: 0.7 });
      s.circle(s.w - 6, -4, 14, { stroke: t.a, lw: 0.3, alpha: 0.5 });
      const g = safe(t.a, bg);
      s.text(v.name, 7, 14, { b: true, z: 15, c: '#ffffff', max: s.w - 40, two: true });
      s.text(v.role, 7, 18.8, { z: 8.4, c: g, max: s.w - 38 });
      s.text(v.company, 7, 23.4, { z: 8.4, b: true, c: '#ffffff', max: s.w - 36 });
      if (code) {
        qr(s, code, s.w - 22, s.h - 22, 17, '#111111');
        list(7, 31, s.w - 34, '#e9e9ef', t.a);
      } else {
        mark(s, c, v.company || v.name, s.w - 18, s.h - 18, 12, mix(bg, '#ffffff', 0.14));
        list(7, 31, s.w - 30, '#e9e9ef', t.a);
      }
    }
  };
  const back = (s: Surf) => {
    const bg = c.tpl === 'minimal' ? t.bg : c.tpl === 'dark' ? shade(t.m, 0.35) : t.m;
    s.bg(bg);
    const z = s.h * 0.3;
    mark(s, c, v.company || v.name, s.w / 2 - z / 2, s.h * 0.22, z, t.a);
    s.text(v.company || v.name, s.w / 2, s.h * 0.68, { b: c.tpl !== 'minimal', f: c.tpl === 'minimal' ? 'serif' : 'sans', z: 13, c: on(bg), al: 'c', max: s.w - 14 });
    s.text(v.tagline, s.w / 2, s.h * 0.68 + 5.5, { z: 7.8, c: mix(on(bg), bg, 0.2), al: 'c', max: s.w - 14 });
    s.rect(0, s.h - 1.4, s.w, 1.4, { fill: t.a });
  };
  const file = safeName(v.name, 'business') + '-Business-Card';
  if (v.layout === 'single') return { w, h, file, pages: v.back ? [front, back] : [front] };
  const p = paperOf(v);
  const per = sheets(1, w, h, p, front).per;
  return {
    w: p[0], h: p[1], file: file + '-sheet', note: `${per} cards per sheet`,
    pages: [...sheets(per, w, h, p, front).pages, ...(v.back ? sheets(per, w, h, p, back).pages : [])],
  };
}
const businessCardTool = studio({
  id: 'business-card',
  themes: THEMES,
  templates: [{ id: 'split', label: 'Split' }, { id: 'corner', label: 'Corner' }, { id: 'minimal', label: 'Minimal serif' }, { id: 'dark', label: 'Dark rings' }],
  groups: [
    {
      title: 'Card details',
      items: [
        { key: 'name', label: 'Name', type: 'text', default: 'Ananya Sharma' }, { key: 'role', label: 'Job title', type: 'text', default: 'Interior Designer' },
        { key: 'company', label: 'Company', type: 'text', default: 'Bluefern Interiors' }, { key: 'tagline', label: 'Tagline (back side)', type: 'text', default: 'Homes made to be lived in' },
        { key: 'phone', label: 'Phone', type: 'text', default: '+91 98765 43210' }, { key: 'email', label: 'Email', type: 'text', default: 'ananya@bluefern.example' },
        { key: 'web', label: 'Website', type: 'text', default: 'www.bluefern.example' }, { key: 'address', label: 'Address', type: 'textarea', rows: 2, width: 'full', default: '14 Lake Road, Pune 411001' },
        { key: 'qr', label: 'QR code text or link (optional)', type: 'text', width: 'full', hint: 'Shown in the Split, Corner and Dark templates.' }, logoItem,
      ],
    },
    {
      title: 'Print',
      items: [
        { key: 'layout', label: 'Layout', type: 'segmented', options: [{ value: 'sheet', label: 'Print sheet' }, { value: 'single', label: 'Single card' }] },
        { key: 'size', label: 'Card size', type: 'select', options: [{ value: 'us', label: '89 × 51 mm (3.5 × 2 in)' }, { value: 'in', label: '90 × 54 mm' }, { value: 'eu', label: '85 × 55 mm' }, { value: 'sq', label: '64 × 64 mm square' }] },
        { key: 'back', label: 'Add a back side', type: 'checkbox', default: true }, a4or,
      ],
    },
  ],
  render: businessCard,
});

// ---------------------------------------------------------------------------
// Name badges
// ---------------------------------------------------------------------------
const BADGE: Record<string, [number, number]> = { l: [90, 60], s: [86, 54], p: [70, 100], xl: [100, 70] };
function badges(v: V, c: RenderCtx): Doc {
  const [w, h] = BADGE[v.size] ?? BADGE.l;
  const t = c.t;
  const people = need(linesOf(v.names).map(cells), 'Add at least one name.');
  const tall = h > w;
  const draw = (s: Surf, i: number) => {
    const [name, role, org] = people[i];
    const u = Math.min(s.w / 90, s.h / 60);
    const body = (box: { x: number; y: number; w: number; h: number }, head: string, al: 'l' | 'c') =>
      vstack(s, [
        !!v.hello?.trim() && { t: v.hello, z: 9, c: MUTE },
        { t: name, z: 25, b: true, c: head, lh: 1.08, gap: 1 },
        { t: role, z: 11, c: INK, gap: 1.6 },
        { t: org, z: 10, b: true, c: safe(t.a, '#ffffff'), gap: 0.8 },
      ], box, { al, grow: u });
    s.bg('#ffffff');
    if (c.tpl === 'band') {
      const H = s.h * (tall ? 0.2 : 0.26);
      s.rect(0, 0, s.w, H, { fill: t.m });
      s.rect(0, H, s.w, 0.9, { fill: t.a });
      if (c.img.logo) s.img(c.img.logo, 4, 2.5, H - 5, H - 5, { fit: 'contain' });
      s.text(v.event, c.img.logo ? H + 2 : s.w / 2, H * 0.62, { b: true, z: 12 * u, c: on(t.m), al: c.img.logo ? 'l' : 'c', max: s.w - (c.img.logo ? H + 6 : 10) });
      body({ x: 6, y: H + 3, w: s.w - 12, h: s.h - H - 7 }, safe(t.m, '#ffffff'), 'c');
      s.rect(0, s.h - 1.6, s.w, 1.6, { fill: t.m });
    } else if (c.tpl === 'side') {
      const L = tall ? 12 : 16;
      s.rect(0, 0, L, s.h, { fill: t.m });
      s.text(v.event, L / 2 + 1.5, s.h / 2, { b: true, z: 10.5 * u, c: on(t.m), al: 'c', ang: 90, max: s.h - 8 });
      s.circle(s.w, s.h, 13 * u, { fill: tint(t.a, 0.55) });
      s.circle(s.w, s.h, 8 * u, { fill: t.a });
      if (c.img.logo) s.img(c.img.logo, s.w - 24, 4, 20, 9, { fit: 'contain', al: 'r' });
      body({ x: L + 6, y: 8, w: s.w - L - 14, h: s.h - 16 }, safe(t.m, '#ffffff'), 'l');
    } else {
      s.rect(3, 3, s.w - 6, s.h - 6, { stroke: t.m, lw: 0.5, r: 3 });
      const z = 15 * u;
      s.circle(s.w / 2, tall ? 20 : 14 * u, z / 2 + 1, { fill: tint(t.a, 0.5) });
      if (c.img.logo) s.img(c.img.logo, s.w / 2 - z / 2, (tall ? 20 : 14 * u) - z / 2, z, z, { fit: 'contain' });
      else s.text(initials(name), s.w / 2, (tall ? 20 : 14 * u) + 2.3 * u, { b: true, z: 17 * u, c: safe(t.m, tint(t.a, 0.5)), al: 'c' });
      body({ x: 7, y: (tall ? 30 : 23) * (tall ? 1 : u), w: s.w - 14, h: s.h - (tall ? 44 : 33 * u) }, safe(t.m, '#ffffff'), 'c');
      s.text(v.event, s.w / 2, s.h - 5.6, { z: 8, b: true, c: MUTE, al: 'c', max: s.w - 14 });
    }
    if (v.slot) s.rect(s.w / 2 - 7, 2.4, 14, 3, { stroke: '#8f8f98', lw: 0.2, r: 1.5, fill: '#ffffff' });
  };
  const p = paperOf(v);
  const { pages, per } = sheets(people.length, w, h, p, draw, { outline: v.outline });
  return { w: p[0], h: p[1], pages, file: 'Name-Badges', note: `${people.length} badges, ${per} per sheet` };
}
const badgeTool = studio({
  id: 'badge',
  themes: THEMES,
  templates: [{ id: 'band', label: 'Top band' }, { id: 'side', label: 'Side strip' }, { id: 'round', label: 'Initials' }],
  groups: [
    {
      title: 'People',
      items: [
        { key: 'names', label: 'One person per line: Name | Role | Company', type: 'textarea', rows: 7, width: 'full', default: 'Ananya Sharma | Designer | Bluefern\nImran Khan | Engineer | Kitewave\nMeera Joshi | Speaker\nRohan Das | Volunteer\nSara Thomas | Student | City College\nVikram Singh | Organiser' },
        { key: 'event', label: 'Event name', type: 'text', default: 'Pune Makers Meet' }, { key: 'hello', label: 'Small line above the name', type: 'text', placeholder: 'Hello, my name is' }, logoItem,
      ],
    },
    {
      title: 'Print',
      items: [
        { key: 'size', label: 'Badge size', type: 'select', options: [{ value: 'l', label: '90 × 60 mm' }, { value: 's', label: '86 × 54 mm (ID card)' }, { value: 'xl', label: '100 × 70 mm' }, { value: 'p', label: '70 × 100 mm (portrait)' }] },
        a4or, { key: 'slot', label: 'Mark a lanyard slot', type: 'checkbox', default: false }, { key: 'outline', label: 'Dashed cutting outline', type: 'checkbox', default: true },
      ],
    },
  ],
  render: badges,
});

// ---------------------------------------------------------------------------
// Address labels
// ---------------------------------------------------------------------------
interface Lay { p: [number, number]; w: number; h: number; nx: number; ny: number; x: number; y: number; dx: number; dy: number; label: string }
const LAYS: Record<string, Lay> = {
  a21: { p: [210, 297], w: 63.5, h: 38.1, nx: 3, ny: 7, x: 7.25, y: 15.15, dx: 66, dy: 38.1, label: 'A4, 21 labels (63.5 × 38.1 mm)' },
  a24: { p: [210, 297], w: 63.5, h: 33.9, nx: 3, ny: 8, x: 7.25, y: 12.9, dx: 66, dy: 33.9, label: 'A4, 24 labels (63.5 × 33.9 mm)' },
  a14: { p: [210, 297], w: 99.1, h: 38.1, nx: 2, ny: 7, x: 4.65, y: 15.15, dx: 101.6, dy: 38.1, label: 'A4, 14 labels (99.1 × 38.1 mm)' },
  a8: { p: [210, 297], w: 99.1, h: 67.7, nx: 2, ny: 4, x: 4.65, y: 13.1, dx: 101.6, dy: 67.7, label: 'A4, 8 labels (99.1 × 67.7 mm)' },
  l30: { p: [215.9, 279.4], w: 66.675, h: 25.4, nx: 3, ny: 10, x: 4.76, y: 12.7, dx: 69.85, dy: 25.4, label: 'Letter, 30 labels (2⅝ × 1 in)' },
  l10: { p: [215.9, 279.4], w: 101.6, h: 50.8, nx: 2, ny: 5, x: 3.97, y: 12.7, dx: 106.36, dy: 50.8, label: 'Letter, 10 labels (4 × 2 in)' },
};
function labels(v: V, c: RenderCtx): Doc {
  const L = LAYS[v.sheet] ?? LAYS.a21;
  const t = c.t;
  const list = String(v.list ?? '').split(/\n\s*\n/).map((x) => linesOf(x)).filter((x) => x.length);
  need(list, 'Add at least one address.');
  const per = L.nx * L.ny;
  const skip = Math.min(per - 1, Math.max(0, Number.isFinite(v.skip) ? Math.round(v.skip) : 0));
  const copies = Math.min(500, Math.max(1, Number.isFinite(v.copies) ? Math.round(v.copies) : 1));
  const all = need(list.flatMap((a) => Array.from({ length: copies }, () => a)), '');
  const draw = (s: Surf, a: string[]) => {
    const m = Math.min(4.5, s.h * 0.13);
    let box = { x: m, y: m, w: s.w - 2 * m, h: s.h - 2 * m };
    if (c.tpl === 'accent') {
      s.rect(0, 0, 2.2, s.h, { fill: t.m });
      s.rect(2.2, 0, 0.7, s.h, { fill: t.a });
      box = { ...box, x: m + 3, w: box.w - 3 };
    } else if (c.tpl === 'frame') {
      s.rect(2, 2, s.w - 4, s.h - 4, { stroke: t.m, lw: 0.3, r: 2 });
      s.rect(2.8, 2.8, s.w - 5.6, s.h - 5.6, { stroke: t.a, lw: 0.2, r: 1.5 });
      box = { x: m + 1.6, y: m + 0.6, w: box.w - 3.2, h: box.h - 1.2 };
    } else if (c.tpl === 'floral') {
      s.sub(0, 0, s.w, s.h, (z) => corners(z, -1.5, Math.min(16, s.h * 0.42), { flower: t.m, leaf: mix(t.a, '#5d7a55', 0.7), centre: t.a }, 'tr bl'));
    }
    const from = v.from?.trim();
    vstack(s, [
      !!v.kicker?.trim() && { t: v.kicker, z: 7.5, b: true, c: safe(t.a, '#ffffff') },
      ...a.map((x, i): Blk => ({ t: x, z: i ? 9.6 : 11, b: !i, c: i ? INK : safe(t.m, '#ffffff'), gap: i ? 0.3 : 0.6 })),
      !!from && { t: `From: ${linesOf(from).join(', ')}`, z: 6.6, c: MUTE, gap: 1.6 },
    ], box, { al: v.align === 'c' ? 'c' : 'l' });
  };
  const n = Math.ceil((all.length + skip) / per);
  return {
    w: L.p[0], h: L.p[1], file: 'Address-Labels', note: `${all.length} labels`,
    pages: Array.from({ length: n }, (_, p) => (s: Surf) => {
      for (let k = 0; k < per; k++) {
        const x = L.x + (k % L.nx) * L.dx;
        const y = L.y + Math.floor(k / L.nx) * L.dy;
        const a = all[p * per + k - skip];
        if (a) s.sub(x, y, L.w, L.h, (z) => draw(z, a));
        if (v.outline) s.rect(x, y, L.w, L.h, { stroke: '#c4c4cc', lw: 0.12, dash: [1, 1] });
      }
    }),
  };
}
const labelTool = studio({
  id: 'labels',
  themes: THEMES,
  templates: [{ id: 'plain', label: 'Plain' }, { id: 'accent', label: 'Accent edge' }, { id: 'frame', label: 'Framed' }, { id: 'floral', label: 'Floral' }],
  groups: [
    {
      title: 'Addresses',
      items: [
        { key: 'list', label: 'Leave an empty line between addresses', type: 'textarea', rows: 10, width: 'full', default: 'Ananya Sharma\n14 Lake Road\nPune 411001\n\nImran Khan\nFlat 7, Rose Apartments\nBandra West, Mumbai 400050\n\nMeera Joshi\n22 Temple Street\nMysuru 570001' },
        { key: 'copies', label: 'Copies of each', type: 'number', min: 1, max: 500, default: 7, width: 'sm' },
        { key: 'kicker', label: 'Small heading (optional)', type: 'text', placeholder: 'Deliver to' },
        { key: 'from', label: 'Sender line (optional)', type: 'text', width: 'full' },
      ],
    },
    {
      title: 'Sheet',
      items: [
        { key: 'sheet', label: 'Label sheet', type: 'select', width: 'full', options: Object.entries(LAYS).map(([value, l]) => ({ value, label: l.label })) },
        { key: 'skip', label: 'Labels already used', type: 'number', min: 0, max: 29, default: 0, hint: 'Start printing after this many labels.' },
        { key: 'align', label: 'Align', type: 'segmented', options: [{ value: 'l', label: 'Left' }, { value: 'c', label: 'Centre' }] },
        { key: 'outline', label: 'Print label outlines (test on plain paper)', type: 'checkbox', default: false },
      ],
    },
  ],
  render: labels,
});

// ---------------------------------------------------------------------------
// Price tags
// ---------------------------------------------------------------------------
const TAG: Record<string, [number, number]> = { s: [40, 60], m: [50, 80], shelf: [90, 40], xs: [50, 30], big: [90, 130] };
// The first number in the text: "Rs. 1,299" is 1299, not .1299.
const priceNum = (x: string) => parseFloat((/\d[\d,]*(\.\d+)?/.exec(String(x ?? ''))?.[0] ?? '').replace(/,/g, ''));
function tags(v: V, c: RenderCtx): Doc {
  const [w, h] = TAG[v.size] ?? TAG.m;
  const t = c.t;
  const copies = Math.min(200, Math.max(1, Number.isFinite(v.copies) ? Math.round(v.copies) : 1));
  const all = need(linesOf(v.items).map(cells).flatMap((x) => Array.from({ length: copies }, () => x)), 'Add at least one item.');
  const wide = w > h;
  const money = (x?: string) => (x?.trim() ? (/^[\d.,\s]+$/.test(x) ? `${v.cur ?? ''}${x.trim()}` : x) : '');
  const draw = (s: Surf, i: number) => {
    const [name, price, old, code] = all[i];
    const [p, o] = [priceNum(price), priceNum(old)];
    const off = p > 0 && o > p ? Math.round(((o - p) / o) * 100) : 0;
    const hole = v.hole && !wide;
    const strike = (al: 'l' | 'c', col: string, z = 9): Blk | false => !!old?.trim() && {
      gap: 0.6, h: z * PT * 1.3,
      draw: (q, x, y, W, k) => {
        const txt = `${v.oldLabel ? v.oldLabel + ' ' : ''}${money(old)}`;
        const O: Txt = { z: z * k, c: col, max: W };
        const tw2 = Math.min(W, tw(txt, O));
        const X = al === 'c' ? x + W / 2 - tw2 / 2 : x;
        s.text(txt, X, y + z * PT * k, O);
        const pre = v.oldLabel ? (tw(v.oldLabel + ' ', O) / tw(txt, O)) * tw2 : 0;
        q.line(X + pre, y + z * PT * k * 0.68, X + tw2, y + z * PT * k * 0.68, col, 0.25);
      },
    };
    const g = Math.min(1.6, wide ? s.h / 40 : s.w / 50);
    if (c.tpl === 'sale') {
      s.bg(t.a);
      rays(s, s.w / 2, s.h * 0.4, Math.hypot(s.w, s.h), 32, mix(t.a, '#ffffff', 0.14));
      const m = 2.5;
      const top = wide ? 0 : s.h * (hole ? 0.27 : 0.2);
      if (!wide) s.text(off ? `${off}% OFF` : v.shop || 'SALE', s.w / 2, top - 2.6, { b: true, z: 17 * g, c: on(t.a), al: 'c', max: s.w - 8 });
      s.rect(m, top + (wide ? m : 0), s.w - 2 * m - (wide ? s.w * 0.26 : 0), s.h - top - m - (wide ? m : 0), { fill: '#ffffff', r: 2 });
      if (wide) s.text(off ? `-${off}%` : 'SALE', s.w * 0.87, s.h / 2 + 2.4 * g, { b: true, z: 17 * g, c: on(t.a), al: 'c', max: s.w * 0.22 });
      vstack(s, [{ t: name, z: 10, b: true, c: INK, lh: 1.15 }, { t: money(price), z: 26, b: true, c: safe(t.m, '#ffffff'), gap: 1, one: true, lh: 1.1 }, strike('c', MUTE), { t: code, f: 'mono', z: 6.5, c: MUTE, gap: 1 }],
        { x: m + 2, y: top + (wide ? m : 0) + 1.5, w: s.w - 2 * m - 4 - (wide ? s.w * 0.26 : 0), h: s.h - top - m - 3 - (wide ? m : 0) }, { grow: g });
    } else if (c.tpl === 'boutique') {
      s.bg(t.bg);
      s.rect(2, 2, s.w - 4, s.h - 4, { stroke: t.a, lw: 0.35 });
      s.rect(2.9, 2.9, s.w - 5.8, s.h - 5.8, { stroke: t.a, lw: 0.15 });
      vstack(s, [{ t: v.shop, f: 'serif', i: true, z: 12, c: safe(t.a, t.bg) }, !wide && ornament(t.a, { w: 12, gap: 1 }), { t: name, f: 'serif', b: true, z: 11.5, c: safe(t.m, t.bg), gap: 1.5, lh: 1.15 }, { t: money(price), f: 'serif', z: 22, b: true, c: safe(t.m, t.bg), gap: 1.5, one: true }, strike('c', MUTE, 8.5), { t: code, f: 'mono', z: 6.5, c: MUTE, gap: 1.2 }],
        { x: 5, y: hole ? 12 * g : 4.5, w: s.w - 10, h: s.h - (hole ? 12 * g : 4.5) - 4.5 }, { grow: g });
    } else {
      s.bg('#ffffff');
      const B = wide ? 0 : s.h * (hole ? 0.3 : 0.22);
      if (wide) s.rect(0, 0, 3.5, s.h, { fill: t.m });
      else {
        s.rect(0, 0, s.w, B, { fill: t.m });
        s.rect(0, B, s.w, 0.9, { fill: t.a });
        s.text(v.shop, s.w / 2, B - 3.4, { b: true, z: 11 * g, c: on(t.m), al: 'c', max: s.w - 6 });
      }
      const L = wide ? 7 : 4;
      vstack(s, [{ t: name, z: 11, b: true, c: INK, lh: 1.15 }, { t: money(price), z: 29, b: true, c: safe(t.m, '#ffffff'), gap: 1.4, one: true, lh: 1.1 }, strike('l', MUTE), { t: [off ? `Save ${off}%` : '', code].filter(Boolean).join('  ·  '), z: 7.5, b: true, c: safe(t.a, '#ffffff'), gap: 1.4 }],
        { x: L, y: B + 3, w: s.w - L - 4, h: s.h - B - 6 }, { al: 'l', grow: g });
    }
    if (hole) s.circle(s.w / 2, 6 * g, 2.2 * g, { fill: '#ffffff', stroke: '#6f6f78', lw: 0.25 });
  };
  const p = paperOf(v);
  const { pages, per } = sheets(all.length, w, h, p, draw, { outline: true });
  return { w: p[0], h: p[1], pages, file: 'Price-Tags', note: `${all.length} tags, ${per} per sheet` };
}
const tagTool = studio({
  id: 'price-tag',
  themes: THEMES,
  templates: [{ id: 'clean', label: 'Clean' }, { id: 'sale', label: 'Sale burst' }, { id: 'boutique', label: 'Boutique' }],
  groups: [
    {
      title: 'Items',
      items: [
        { key: 'items', label: 'One per line: Item | Price | Old price | Code', type: 'textarea', rows: 7, width: 'full', default: 'Cotton kurta | 899 | 1299 | KU-104\nBlock print scarf | 349 | 499 | SC-021\nCanvas tote | 249 | | TB-007\nBrass lamp | 1150 | 1400 | HL-090' },
        { key: 'cur', label: 'Currency', type: 'text', default: '₹', width: 'sm' }, { key: 'oldLabel', label: 'Old price label', type: 'text', default: 'MRP', width: 'sm' },
        { key: 'shop', label: 'Shop name', type: 'text', default: 'Bluefern' }, { key: 'copies', label: 'Copies of each', type: 'number', min: 1, max: 200, default: 2, width: 'sm' },
      ],
    },
    {
      title: 'Print',
      items: [
        { key: 'size', label: 'Tag size', type: 'select', default: 'm', options: [{ value: 'm', label: '50 × 80 mm hang tag' }, { value: 's', label: '40 × 60 mm hang tag' }, { value: 'shelf', label: '90 × 40 mm shelf label' }, { value: 'xs', label: '50 × 30 mm small label' }, { value: 'big', label: '90 × 130 mm display card' }] },
        a4or, { key: 'hole', label: 'Mark a string hole', type: 'checkbox', default: true },
      ],
    },
  ],
  render: tags,
});

// ---------------------------------------------------------------------------
// Event tickets
// ---------------------------------------------------------------------------
function tickets(v: V, c: RenderCtx): Doc {
  const t = c.t;
  const n = Math.round(v.count);
  if (!Number.isFinite(n) || n < 1 || n > 1000) throw new Error('Enter how many tickets you need, from 1 to 1,000.');
  const start = Number.isFinite(v.start) ? Math.max(0, Math.round(v.start)) : 1;
  const digits = Math.max(3, String(start + n - 1).length);
  const W = 180;
  const H = 62;
  const stub = 46;
  const draw = (s: Surf, i: number) => {
    const no = `${v.prefix ?? ''}${String(start + i).padStart(digits, '0')}`;
    const X = s.w - stub;
    const night = c.tpl === 'night';
    const vint = c.tpl === 'vintage';
    const bg = night ? shade(t.m, 0.4) : vint ? t.bg : '#ffffff';
    s.bg(bg);
    const head = night ? '#ffffff' : safe(t.m, bg);
    const acc = safe(t.a, bg);
    const ink = night ? '#dcdce6' : INK;
    const f: Font = vint ? 'serif' : 'sans';
    let x = 9;
    if (night) {
      for (let k = 0; k < 7; k++) s.circle(X - 18, -6, 62 - k * 8, { stroke: t.a, lw: 0.35, alpha: 0.18 + k * 0.08 });
      s.rect(X, 0, stub, s.h, { fill: t.a });
    } else if (vint) {
      s.sub(0, 0, X, s.h, (z) => notchFrame(z, 3, t.m, { n: 6, lw: 0.6 }));
      s.sub(X, 0, stub, s.h, (z) => notchFrame(z, 3, t.m, { n: 5, lw: 0.6 }));
      x = 13;
    } else {
      s.rect(0, 0, 14, s.h, { fill: t.m });
      s.rect(14, 0, 1.2, s.h, { fill: t.a });
      s.text(v.kicker?.toUpperCase(), 9, s.h / 2, { b: true, z: 11, ls: 0.6, c: on(t.m), ang: 90, al: 'c', max: s.h - 8 });
      s.rect(X, 0, stub, s.h, { fill: t.bg });
      x = 21;
    }
    const w = X - x - 7;
    vstack(s, [
      (night || vint) && { t: v.kicker?.toUpperCase(), f, z: 8, b: true, ls: 0.6, c: acc },
      { t: v.event, f, b: true, z: 21, c: head, gap: 1, lh: 1.08 },
      { t: v.sub, f, i: vint, z: 10, c: ink, gap: 1 },
    ], { x, y: 6, w, h: 28 }, { al: 'l', v: 't' });
    const cols: [string, string][] = [['Date', fmtDate(v.date, 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })], ['Time', v.time], ['Price', v.price]].filter((q) => q[1]?.trim()) as [string, string][];
    cols.forEach(([k, q], j) => {
      const cx = x + (j * w) / 3;
      s.text(k.toUpperCase(), cx, 41, { f, z: 6.5, b: true, ls: 0.25, c: acc });
      s.text(q, cx, 46, { f, z: 11, b: true, c: head, max: w / 3 - 3 });
    });
    s.text(v.venue, x, 53.5, { f, z: 9, c: ink, max: w });
    s.line(X, 1.5, X, s.h - 1.5, night ? '#ffffff' : '#7a7a84', 0.35, [1.4, 1.2]);
    const sc = night ? on(t.a) : head;
    const code = v.qr ? c.qr(`${v.event ?? ''} ${no}`.trim()) : null;
    const mid = X + stub / 2;
    if (code) qr(s, code, mid - 13, 8, 26, '#111111', vint ? t.bg : '#ffffff');
    else {
      s.text(v.admit, mid, 20, { f, b: true, z: 13, c: sc, al: 'c', max: stub - 12 });
      star(s, mid, 29, 4, sc, 5);
    }
    s.text(`No. ${no}`, mid, 43, { f: 'mono', b: true, z: 12, c: sc, al: 'c', max: stub - 10 });
    s.text(code ? v.admit : v.event, mid, 49, { f, z: 7.5, c: sc, al: 'c', max: stub - 10 });
    s.text(fmtDate(v.date, 'en-GB', { day: 'numeric', month: 'short' }), mid, 54, { f, z: 7.5, c: sc, al: 'c' });
  };
  const p = paperOf(v);
  const { pages, per } = sheets(n, W, H, p, draw, { outline: true });
  return { w: p[0], h: p[1], pages, file: safeName(v.event, 'event') + '-Tickets', note: `${n} tickets, ${per} per sheet` };
}
const ticketTool = studio({
  id: 'ticket',
  themes: THEMES,
  templates: [{ id: 'clean', label: 'Clean' }, { id: 'night', label: 'Night show' }, { id: 'vintage', label: 'Vintage' }],
  groups: [
    {
      title: 'Event',
      items: [
        { key: 'event', label: 'Event name', type: 'text', width: 'full', default: 'Monsoon Music Night' }, { key: 'sub', label: 'Second line', type: 'text', width: 'full', default: 'An evening of folk and indie, live on the lawn' },
        { key: 'kicker', label: 'Label', type: 'text', default: 'Entry ticket' }, { key: 'admit', label: 'Stub text', type: 'text', default: 'Admit one' },
        { key: 'date', label: 'Date', type: 'date', default: isoToday(30) }, { key: 'time', label: 'Time', type: 'text', default: '7:00 pm' }, { key: 'price', label: 'Price', type: 'text', default: '₹250' },
        { key: 'venue', label: 'Venue', type: 'text', width: 'full', default: 'City Lawn, Lake Road, Pune' },
      ],
    },
    {
      title: 'Numbering',
      items: [
        { key: 'count', label: 'How many tickets', type: 'number', min: 1, max: 1000, default: 8 }, { key: 'start', label: 'First number', type: 'number', min: 0, default: 1 }, { key: 'prefix', label: 'Prefix', type: 'text', default: 'MN-' },
        { key: 'qr', label: 'QR code with the ticket number on the stub', type: 'checkbox', default: true }, a4or,
      ],
    },
  ],
  render: tickets,
});

// ---------------------------------------------------------------------------
// QR menu card
// ---------------------------------------------------------------------------
function qrCard(v: V, c: RenderCtx): Doc {
  const [w, h] = paperOf(v);
  const t = c.t;
  if (!v.url?.trim()) throw new Error('Add the link to your menu.');
  const code = c.qr(v.url);
  if (!code) throw new Error('This link is too long for a QR code. Use a shorter link.');
  const u = Math.min(w / 105, h / 148);
  const draw = (s: Surf) => {
    const dark = c.tpl === 'chalk';
    const bg = dark ? '#23282a' : t.bg;
    s.bg(bg);
    const f: Font = c.tpl === 'round' ? 'sans' : 'serif';
    const head = safe(t.m, bg);
    const acc = safe(t.a, bg);
    const ink = dark ? '#e4e2da' : INK;
    const Q = 50;
    const code1 = (gap: number): Blk => ({ h: Q + 6, gap, draw: (z, x, y, W, k) => {
      const q = (Q + 6) * k;
      z.rect(x + W / 2 - q / 2, y, q, q, { fill: '#ffffff', stroke: t.a, lw: 0.8 * k, r: 3 * k });
      qr(z, code, x + W / 2 - (Q / 2) * k, y + 3 * k, Q * k, dark ? '#16191a' : shade(t.m, 0.25));
    } });
    if (c.tpl === 'round') {
      s.circle(s.w / 2, -8 * u, 62 * u, { fill: t.m });
      s.circle(0, s.h, 20 * u, { fill: tint(t.a, 0.4) });
      s.circle(s.w, s.h, 13 * u, { fill: t.a });
      const lb = { x: s.w / 2 - 34 * u, y: 9 * u, w: 68 * u, h: 36 * u };
      if (c.img.logo) s.img(c.img.logo, s.w / 2 - 14 * u, 7 * u, 28 * u, 15 * u, { fit: 'contain' });
      vstack(s, [{ t: v.name, z: 20, b: true, c: on(t.m), lh: 1.1 }, { t: v.tag, z: 9.5, c: mix(on(t.m), t.m, 0.15), gap: 1.2 }], c.img.logo ? { ...lb, y: 24 * u, h: 21 * u } : lb, { grow: u });
      vstack(s, [code1(0), { t: v.head, z: 16, b: true, c: head, gap: 4 }, { t: v.sub, z: 9.5, c: ink, gap: 1, lh: 1.35 }, !!v.wifi?.trim() && { t: `Wi-Fi: ${v.wifi}`, z: 9, b: true, c: acc, gap: 2.5 }], { x: 12 * u, y: 58 * u, w: s.w - 24 * u, h: s.h - 66 * u }, { grow: u });
    } else {
      if (dark) {
        s.rect(5 * u, 5 * u, s.w - 10 * u, s.h - 10 * u, { stroke: '#d8d4c6', lw: 0.6 * u, r: 2 * u });
        s.rect(6.6 * u, 6.6 * u, s.w - 13.2 * u, s.h - 13.2 * u, { stroke: '#d8d4c6', lw: 0.2 * u, r: 1.4 * u, dash: [1.4, 1] });
        for (const [x, d] of [[14, 1], [s.w / u - 14, -1]]) for (let k = 0; k < 5; k++) leaf(s, x * u, (15 + k * 3.4) * u, 6 * u, d > 0 ? 0.6 : Math.PI - 0.6, { stroke: acc, lw: 0.3 * u }, 0.28);
      } else {
        corners(s, -2 * u, 32 * u, { flower: t.a, leaf: t.m, centre: tint(t.a, 0.6) }, 'tl br');
        s.rect(5 * u, 5 * u, s.w - 10 * u, s.h - 10 * u, { stroke: t.a, lw: 0.35 * u });
      }
      if (c.img.logo) s.img(c.img.logo, s.w / 2 - 15 * u, 10 * u, 30 * u, 15 * u, { fit: 'contain' });
      const y = (c.img.logo ? 27 : 13) * u;
      vstack(s, [
        { t: v.name, f: dark ? 'script' : f, b: true, z: dark ? 34 : 22, c: dark ? '#ffffff' : head, lh: 1.1 },
        { t: v.tag, f, i: true, z: 10, c: acc, gap: 1 }, ornament(t.a, { w: 20, gap: 2.5 }), code1(3),
        { t: v.head, f, b: true, z: 16, c: dark ? '#ffffff' : head, gap: 4 }, { t: v.sub, f, z: 10, c: ink, gap: 1, lh: 1.35 },
        !!v.wifi?.trim() && { t: `Wi-Fi: ${v.wifi}`, f, z: 9.5, b: true, c: acc, gap: 2.5 },
      ], { x: (dark ? 21 : 13) * u, y, w: s.w - (dark ? 42 : 26) * u, h: s.h - y - 12 * u }, { grow: u });
    }
  };
  const file = safeName(v.name, 'menu') + '-QR-Menu';
  if (v.layout !== 'sheet') return { w, h, pages: [draw], file };
  const count = Math.max(1, Math.min(200, Number.isFinite(v.copies) ? Math.round(v.copies) : 4));
  if (w > 198 || h > 285) throw new Error('This size fills the whole sheet. Choose "One card" or a smaller card.');
  // A6 fits four to an A4 sheet only without a margin, so use the full page.
  const nx = Math.floor(210.5 / w);
  const ny = Math.floor(297.5 / h);
  const per = nx * ny;
  const [x0, y0] = [(210 - nx * w) / 2, (297 - ny * h) / 2];
  return {
    w: 210, h: 297, file: file + '-sheet', note: `${per} per sheet`,
    pages: Array.from({ length: Math.ceil(count / per) }, (_, p) => (s: Surf) => {
      for (let k = 0; k < per && p * per + k < count; k++) {
        const [x, y] = [x0 + (k % nx) * w, y0 + Math.floor(k / nx) * h];
        s.sub(x, y, w, h, draw);
        s.rect(x, y, w, h, { stroke: '#b9b9c0', lw: 0.1, dash: [1, 1] });
      }
    }),
  };
}
const qrCardTool = studio({
  id: 'qr-menu',
  themes: [['Basil', '#2f5d3a', '#d08a3c', '#fbf8ef'], ...THEMES],
  templates: [{ id: 'round', label: 'Modern' }, { id: 'garden', label: 'Garden' }, { id: 'chalk', label: 'Chalkboard' }],
  groups: [
    {
      title: 'Card',
      items: [
        { key: 'url', label: 'Link to your menu', type: 'text', width: 'full', default: 'https://example.com/menu' },
        { key: 'name', label: 'Restaurant name', type: 'text', default: 'The Basil Room' }, { key: 'tag', label: 'Tagline', type: 'text', default: 'Fresh food, slow evenings' },
        { key: 'head', label: 'Heading', type: 'text', default: 'Scan for our menu' }, { key: 'sub', label: 'Instruction', type: 'text', width: 'full', default: 'Open your phone camera and point it at the code' },
        { key: 'wifi', label: 'Wi-Fi details (optional)', type: 'text', width: 'full', placeholder: 'BasilGuest / password' }, logoItem,
      ],
    },
    {
      title: 'Print',
      items: [paperOption(['a6', '4x6', 'a5', '5x7', 'a4'], 'a6', 'Card size'), { key: 'layout', label: 'Layout', type: 'segmented', options: [{ value: 'single', label: 'One card' }, { value: 'sheet', label: 'A4 sheet' }] }, { key: 'copies', label: 'Number of cards', type: 'number', min: 1, max: 200, default: 4, showIf: (v) => v.layout === 'sheet' }],
    },
  ],
  render: qrCard,
});

// ---------------------------------------------------------------------------
// Restaurant menu
// ---------------------------------------------------------------------------
interface Dish { name: string; desc: string; price: string; veg?: 'v' | 'n' }
function parseMenu(src: string) {
  const out: { title: string; note: string; dishes: Dish[] }[] = [];
  for (const l of linesOf(src)) {
    if (l.startsWith('#')) {
      const [title, note] = cells(l.replace(/^#+\s*/, ''));
      out.push({ title, note: note ?? '', dishes: [] });
      continue;
    }
    if (!out.length) out.push({ title: '', note: '', dishes: [] });
    const p = cells(l);
    const m = /\s*\[(v|n)\]\s*$/i.exec(p[0]);
    out[out.length - 1].dishes.push({
      name: p[0].replace(/\s*\[(v|n)\]\s*$/i, ''), veg: m ? (m[1].toLowerCase() as 'v' | 'n') : undefined,
      desc: p.length > 2 ? p[1] : '', price: p.length > 1 ? p[p.length - 1] : '',
    });
  }
  return out.filter((x) => x.dishes.length || x.title);
}
function menu(v: V, c: RenderCtx): Doc {
  const [W, H] = paperOf(v);
  const t = c.t;
  const cats = parseMenu(v.menu);
  if (!cats.length) throw new Error('Add at least one dish.');
  const chalk = c.tpl === 'chalk';
  const bg = chalk ? '#22282a' : t.bg;
  const f: Font = c.tpl === 'modern' ? 'sans' : 'serif';
  const head = chalk ? '#ffffff' : safe(t.m, bg);
  const acc = safe(t.a, bg);
  const ink = chalk ? '#efece2' : INK;
  const mute = chalk ? '#b9b7ad' : MUTE;
  const u = W / 210;
  const z = (v.size || 11) * Math.max(0.72, u);
  const M = 18 * u;
  const cols = v.cols === '2' ? 2 : 1;
  const gap = 10 * u;
  const cw = (W - 2 * M - (cols - 1) * gap) / cols;
  const centre = c.tpl === 'elegant';
  const price = (p: string) => (/^[\d.,/\s]+$/.test(p) && p.trim() ? `${v.cur ?? ''}${p.trim()}` : p);
  const blocks: Flow[] = [];
  cats.forEach((cat, ci) => {
    if (ci) blocks.push(space(z * 0.42));
    if (cat.title) {
      const hz = z * 1.55;
      blocks.push({
        h: hz * PT * 1.55 + 1.5, keep: true,
        d: (s, x, y) => {
          const b = y + hz * PT * 1.05;
          if (c.tpl === 'modern') {
            s.rect(x, y, cw, hz * PT * 1.5, { fill: t.m, r: 1.2 });
            s.text(cat.title.toUpperCase(), x + 3.5, b, { b: true, z: hz * 0.82, ls: 0.35, c: on(t.m), max: cw - 7 });
          } else if (centre) {
            s.text(cat.title, x + cw / 2, b, { f, i: true, b: true, z: hz, c: head, al: 'c', max: cw });
          } else {
            const o: Txt = { f: chalk ? 'script' : f, b: true, z: chalk ? hz * 1.15 : hz, c: chalk ? acc : head, max: cw };
            const tw1 = Math.min(cw, tw(cat.title, o));
            s.text(cat.title, x, b, o);
            if (tw1 + 4 < cw) s.line(x + tw1 + 3, b - hz * PT * 0.28, x + cw, b - hz * PT * 0.28, t.a, 0.35, chalk ? [1.2, 1] : undefined);
          }
        },
      });
      if (cat.note) blocks.push(...flowText(cat.note, cw, { f, i: true, z: z * 0.88, c: mute, al: centre ? 'c' : 'l', keep: true }));
      blocks.push({ h: 1.2, keep: true });
    }
    for (const d of cat.dishes) {
      const no: Txt = { f, b: true, z, c: ink, lh: 1.3 };
      const po: Txt = { ...no, c: chalk ? acc : head };
      const ptx = price(d.price);
      const pw = ptx ? tw(ptx, po) + 3 : 0;
      const mk = d.veg ? z * PT * 1.05 : 0;
      const veg = (s: Surf, x: number, y: number) => {
        const col = d.veg === 'v' ? '#1f8a3b' : '#a3372a';
        const q = z * PT * 0.78;
        s.rect(x, y, q, q, { stroke: col, lw: 0.28, fill: '#ffffff' });
        if (d.veg === 'v') s.circle(x + q / 2, y + q / 2, q * 0.27, { fill: col });
        else s.poly([[x + q / 2, y + q * 0.2], [x + q * 0.8, y + q * 0.76], [x + q * 0.2, y + q * 0.76]], { fill: col });
      };
      const lines = wrap(d.name, cw - (centre ? 0 : pw) - mk, no);
      lines.forEach((l, i) =>
        blocks.push({
          h: lineH(no), keep: i < lines.length - 1 || !!d.desc || (centre && !!ptx),
          d: (s, x, y) => {
            const b = y + lineH(no) * 0.76;
            const lw = tw(l, no);
            const X = centre ? x + (cw - lw - (i ? 0 : mk)) / 2 : x;
            if (!i && d.veg) veg(s, X, b - z * PT * 0.76);
            s.text(l, X + (i ? 0 : mk), b, no);
            if (!centre && !i && ptx) {
              s.text(ptx, x + cw, b, { ...po, al: 'r' });
              const [a, e] = [X + mk + lw + 2, x + cw - pw];
              if (c.tpl !== 'modern' && e - a > 3) s.line(a, b - 0.3, e, b - 0.3, mute, 0.25, [0.3, 1.1]);
            }
          },
        }),
      );
      if (d.desc) blocks.push(...flowText(d.desc, cw - (centre ? 0 : pw), { f, i: f === 'serif', z: z * 0.86, c: mute, al: centre ? 'c' : 'l', x: centre ? 0 : mk, lh: 1.3 }).map((b) => ({ ...b, keep: centre && !!ptx })));
      if (centre && ptx) blocks.push(...flowText(ptx, cw, { ...po, al: 'c', z: z * 0.95 }));
      blocks.push(space(z * 0.17));
    }
  });
  const top = 50 * u;
  const bottom = H - 22 * u;
  // Fill columns one after another; every group of `cols` columns is a page.
  const colsOut: { b: Flow; y: number }[][] = [];
  const flows = paginate(blocks, top, top, bottom);
  // Balance a single two-column page by lowering the column height.
  if (cols === 2 && flows.length <= 2) {
    let lim = bottom;
    const total = blocks.reduce((a, b) => a + b.h, 0);
    for (let y = top + total / 2; y < bottom; y += 3) {
      if (paginate(blocks, top, top, y).length <= 2) {
        lim = y;
        break;
      }
    }
    colsOut.push(...paginate(blocks, top, top, lim));
  } else colsOut.push(...flows);
  const n = Math.ceil(colsOut.length / cols);
  return {
    w: W, h: H, file: safeName(v.name, 'restaurant') + '-Menu',
    pages: Array.from({ length: n }, (_, p) => (s: Surf) => {
      s.bg(bg);
      if (c.tpl === 'modern') {
        s.rect(0, 0, W, 40 * u, { fill: t.m });
        s.circle(W - 12 * u, 4 * u, 30 * u, { fill: t.a });
        s.circle(W - 40 * u, 38 * u, 9 * u, { fill: mix(t.m, on(t.m), 0.12) });
      } else if (chalk) {
        s.rect(6 * u, 6 * u, W - 12 * u, H - 12 * u, { stroke: '#d8d4c6', lw: 0.7, r: 2 });
        s.rect(8 * u, 8 * u, W - 16 * u, H - 16 * u, { stroke: '#d8d4c6', lw: 0.25, r: 1.5 });
      } else if (centre) notchFrame(s, 7 * u, t.a, { n: 10 * u, lw: 0.7 });
      else {
        s.rect(0, 0, W, 4 * u, { fill: t.m });
        s.rect(0, 5 * u, W, 0.8 * u, { fill: t.a });
        s.rect(0, H - 4 * u, W, 4 * u, { fill: t.m });
      }
      const lg = c.img.logo;
      if (c.tpl === 'modern') {
        s.img(lg, M, 9 * u, 24 * u, 22 * u, { fit: 'contain', al: 'l' });
        const x = lg ? M + 29 * u : M;
        s.text(v.name, x, 22 * u, { b: true, z: 27 * u, c: on(t.m), max: W - x - 50 * u });
        s.text(v.tag, x, 30 * u, { z: 11 * u, c: mix(on(t.m), t.a, 0.4), max: W - x - 50 * u });
      } else {
        s.img(lg, M + 2 * u, 14 * u, 26 * u, 22 * u, { fit: 'contain', al: 'l' });
        s.text(v.name, W / 2, 26 * u, { f: chalk ? 'script' : f, b: true, z: (chalk ? 40 : 29) * u, c: head, al: 'c', ls: chalk ? 0 : 0.4, max: W - 2 * M - (lg ? 56 * u : 0) });
        s.text(v.tag, W / 2, 34 * u, { f, i: true, z: 12 * u, c: acc, al: 'c', max: W - 2 * M - (lg ? 56 * u : 0) });
        ornament(t.a, { w: 30 }).draw!(s, 0, 38 * u, W, u);
      }
      for (let k = 0; k < cols; k++) drawFlow(s, colsOut[p * cols + k], M + k * (cw + gap));
      if (cols === 2) s.line(W / 2, top, W / 2, bottom - 2, mix(bg, t.a, 0.55), 0.25);
      s.text(v.foot, W / 2, H - 14 * u, { f, z: 9 * u, c: mute, al: 'c', max: W - 2 * M });
    }),
  };
}
const menuTool = studio({
  id: 'menu',
  themes: [['Basil', '#2f5d3a', '#c8843a', '#fcfaf3'], ['Paprika', '#8f2d1f', '#d99a3e', '#fdf7ef'], ...THEMES],
  templates: [{ id: 'bistro', label: 'Bistro' }, { id: 'modern', label: 'Modern' }, { id: 'elegant', label: 'Elegant' }, { id: 'chalk', label: 'Chalkboard' }],
  groups: [
    {
      title: 'Restaurant',
      items: [
        { key: 'name', label: 'Name', type: 'text', default: 'The Basil Room' }, { key: 'tag', label: 'Tagline', type: 'text', default: 'Fresh food, slow evenings' }, logoItem,
        { key: 'cur', label: 'Currency', type: 'text', default: '₹', width: 'sm' },
        { key: 'foot', label: 'Footer note', type: 'text', width: 'full', default: 'Taxes extra. Please tell us about any allergies.' },
      ],
    },
    {
      title: 'Menu',
      items: [{
        key: 'menu', label: 'Dishes', type: 'textarea', rows: 18, width: 'full',
        hint: 'Start a section with "# Starters". Then one dish per line: Name | Description | Price. Add [v] or [n] after the name for the veg / non-veg mark.',
        default: '# Starters\nTomato basil soup [v] | Slow-roasted tomatoes, garlic toast | 180\nPaneer tikka [v] | Smoky cottage cheese, mint chutney | 260\nChicken wings [n] | Honey chilli glaze | 320\n# Mains\nMushroom risotto [v] | Arborio rice, thyme, parmesan | 390\nDal makhani [v] | Black lentils simmered overnight | 280\nGrilled fish [n] | Lemon butter, seasonal greens | 520\nButter chicken [n] | Tomato gravy, fenugreek | 420\n# Breads and rice\nGarlic naan [v] | 70\nJeera rice [v] | 150\n# Desserts\nGulab jamun [v] | Warm, with vanilla ice cream | 160\nChocolate mousse [n] | Dark chocolate, sea salt | 220\n# Drinks\nFresh lime soda | 90\nMasala chai | 60\nCold coffee | 140',
      }],
    },
    {
      title: 'Page',
      items: [paperOption(['a4', 'a5', 'letter', 'a3'], 'a4', 'Paper'), { key: 'cols', label: 'Columns', type: 'segmented', options: ['1', '2'], default: '2' }, { key: 'size', label: 'Text size', type: 'range', min: 8, max: 16, step: 0.5, default: 11.5, unit: ' pt' }],
    },
  ],
  render: menu,
});

const tools: Record<string, ToolMount> = {
  'certificate-maker': certificateTool,
  'business-card-maker': businessCardTool,
  'name-badge-maker': badgeTool,
  'address-label-maker': labelTool,
  'price-tag-maker': tagTool,
  'event-ticket-maker': ticketTool,
  'qr-menu-card': qrCardTool,
  'restaurant-menu-maker': menuTool,
};
export default tools;
