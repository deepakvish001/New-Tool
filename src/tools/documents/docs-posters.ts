/** Posters, flyers and notices. */
import type { ToolMount } from '../types';
import { studio, paperOption, paperOf, linesOf, safeName, fmtDate, localeFor, isoToday, type Doc, type RenderCtx, type V } from './_docs-studio';
import { type Blk, type Surf, type Font, vstack, lrule, rule, rays, star, notchFrame, qr, confetti, tint, shade, mix, on, lum, deva } from './_docs-draw';

const THEMES: [string, string, string, string][] = [
  ['Ink and tangerine', '#1b1f3b', '#ff7a3d', '#fff6ec'],
  ['Pine and lemon', '#0f4a42', '#f5c23e', '#f4f8f1'],
  ['Tomato and cream', '#c8321f', '#ffce73', '#fff8ea'],
  ['Violet pop', '#43289b', '#ff6fa3', '#f8f4ff'],
  ['Cobalt', '#174ea6', '#ffb400', '#f1f6ff'],
  ['Black and gold', '#18181b', '#d9ae52', '#f7f5ef'],
];
const INK = '#2a2c33';
const safe = (c: string, bg: string) => {
  let out = c;
  for (let i = 0; i < 10; i++) {
    const [a, b] = [lum(out), lum(bg)];
    if ((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4) break;
    out = mix(out, b > 0.35 ? '#000000' : '#ffffff', 0.16);
  }
  return out;
};
const when = (v: V) => [fmtDate(v.date, localeFor(v.title), { weekday: 'short', day: 'numeric', month: 'long' }), v.time].filter((x) => x?.trim()).join('  ·  ');
/** Rounded call-to-action block. */
const cta = (t: string, bg: string, al: 'l' | 'c', gap = 5): Blk | false => !!t?.trim() && {
  gap, h: 11,
  draw: (s, x, y, w, k) => {
    const z = 13 * k;
    const tw = Math.min(w - 10 * k, s.w);
    const W = Math.min(w, [...t].length * z * 0.21 + 14 * k, tw + 10 * k);
    const X = al === 'c' ? x + (w - W) / 2 : x;
    s.rect(X, y, W, 11 * k, { fill: bg, r: 5.5 * k });
    s.text(t, X + W / 2, y + 7.2 * k, { b: true, z, c: on(bg), al: 'c', max: W - 8 * k });
  },
};

function poster(v: V, c: RenderCtx): Doc {
  const [w, h] = paperOf(v, v.orient === 'l' && !['square', 'story'].includes(v.paper));
  const t = c.t;
  const u = Math.min(w / 210, h / 297) * (w > h ? 1.25 : 1);
  const ph = c.img.photo;
  const code = v.link?.trim() ? c.qr(v.link) : null;
  const wide = w > h * 1.05;
  const draw = (s: Surf) => {
    const M = 16 * u;
    if (c.tpl === 'blocks') {
      s.bg(t.bg);
      const [px, py, pw, phh] = wide ? [s.w * 0.56, 0, s.w * 0.44, s.h] : [0, 0, s.w, s.h * 0.42];
      if (ph) s.img(ph, px, py, pw, phh);
      else s.sub(px, py, pw, phh, (z) => {
        z.bg(t.m);
        const q = Math.max(z.w, z.h) / 5;
        for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
          const k = (i * 7 + j * 5) % 6;
          const [x, y] = [i * q, j * q];
          const col = [t.a, mix(t.m, on(t.m), 0.14), tint(t.a, 0.45)][(i + j) % 3];
          if (k === 0) z.circle(x + q / 2, y + q / 2, q / 2, { fill: col });
          else if (k === 1) z.poly([[x, y], [x + q, y], [x, y + q]], { fill: col });
          else if (k === 2) z.path([['M', x, y + q], ['C', x, y + q * 0.45, x + q * 0.45, y, x + q, y], ['L', x + q, y + q], ['Z']], { fill: col });
          else if (k === 3) for (let n = 0; n < 3; n++) z.rect(x, y + (n * q) / 3, q, q / 6, { fill: col });
        }
      });
      s.rect(wide ? px - 4 * u : 0, wide ? 0 : phh, wide ? 4 * u : s.w, wide ? s.h : 4 * u, { fill: t.a });
      const b = wide ? { x: M, y: M, w: px - 2 * M - 4 * u, h: s.h - 2 * M } : { x: M, y: phh + 13 * u, w: s.w - 2 * M - (code ? 40 * u : 0), h: s.h - phh - 25 * u };
      const head = safe(t.m, t.bg);
      vstack(s, [
        { t: v.kicker?.toUpperCase(), z: 15, b: true, ls: 0.8, c: safe(t.a, t.bg) },
        { t: v.title, z: 50, b: true, c: head, lh: 1.02, gap: 3 },
        { t: v.sub, z: 18, c: INK, gap: 4, lh: 1.32 },
        { t: when(v), z: 20, b: true, c: head, gap: 7 }, { t: v.place, z: 16, c: INK, gap: 1.5, lh: 1.3 }, cta(v.cta, t.a, 'l', 7),
      ], b, { al: 'l', grow: u });
      if (code) qr(s, code, s.w - M - (wide ? 0 : 34 * u) - (wide ? 32 * u : 0), s.h - M - 34 * u, 34 * u);
    } else if (c.tpl === 'burst') {
      s.bg(t.m);
      rays(s, s.w / 2, s.h * 0.44, Math.hypot(s.w, s.h), 40, mix(t.m, on(t.m), 0.1));
      const R = Math.min(s.w * 0.43, s.h * 0.31);
      const cy = s.h * (wide ? 0.42 : 0.4);
      const pts: number[][] = [];
      for (let i = 0; i < 56; i++) pts.push([s.w / 2 + Math.cos((i / 28) * Math.PI) * R * (i % 2 ? 1.08 : 1), cy + Math.sin((i / 28) * Math.PI) * R * (i % 2 ? 1.08 : 1)]);
      s.poly(pts, { fill: t.a });
      s.circle(s.w / 2, cy, R * 0.94, { fill: t.bg });
      if (ph) s.img(ph, s.w / 2 - R * 0.9, cy - R * 0.9, R * 1.8, R * 1.8, { round: 'circle', alpha: 0.28 });
      vstack(s, [
        { t: v.kicker?.toUpperCase(), z: 14, b: true, ls: 0.7, c: safe(t.a, t.bg) },
        { t: v.title, z: 46, b: true, c: safe(t.m, t.bg), lh: 1.02, gap: 2.5 },
        { t: v.sub, z: 15, c: INK, gap: 3, lh: 1.3 },
      ], { x: s.w / 2 - R * 0.72, y: cy - R * 0.62, w: R * 1.44, h: R * 1.24 }, { grow: u });
      const y = cy + R * 1.12;
      vstack(s, [{ t: when(v), z: 25, b: true, c: on(t.m) }, { t: v.place, z: 17, c: mix(on(t.m), t.m, 0.12), gap: 2, lh: 1.3 }, cta(v.cta, t.a, 'c', 6)],
        { x: M + (code ? 34 * u : 0), y, w: s.w - 2 * M - (code ? 68 * u : 0), h: s.h - y - M }, { grow: u });
      if (code) qr(s, code, s.w - M - 30 * u, s.h - M - 30 * u, 30 * u);
      for (const [x, q, r] of [[0.1, 0.07, 6], [0.9, 0.09, 8], [0.07, 0.68, 5], [0.93, 0.7, 5]]) star(s, x * s.w, q * s.h, r * u, t.a, 5);
    } else if (c.tpl === 'swiss') {
      s.bg(t.bg);
      const head = safe(t.m, t.bg);
      const R = Math.min(s.w * 0.36, s.h * 0.26);
      s.circle(s.w * 0.8, s.h * 0.72, R, { fill: t.a });
      if (ph) s.img(ph, s.w * 0.8 - R * 0.84, s.h * 0.72 - R * 0.84, R * 1.68, R * 1.68, { round: 'circle' });
      s.rect(M, M, s.w - 2 * M, 1.6 * u, { fill: head });
      const third = (s.w - 2 * M) / 3;
      [v.kicker, fmtDate(v.date, localeFor(v.title), { day: 'numeric', month: 'long', year: 'numeric' }), v.time].forEach((q, i) => s.para(q, M + i * third, M + 4 * u, third - 4 * u, { z: 13 * u, b: true, c: head, lh: 1.2 }, 3));
      vstack(s, [{ t: v.title, z: 66, b: true, c: head, lh: 0.98 }, { t: v.sub, z: 18, c: INK, gap: 6, lh: 1.32 }], { x: M, y: M + 24 * u, w: s.w - 2 * M, h: s.h * 0.72 - R - M - 28 * u }, { al: 'l', v: 't', grow: u });
      vstack(s, [code ? { h: 30, draw: (z, x, y, _w, k) => qr(z, code, x, y, 30 * k) } : null, { t: v.place, z: 16, b: true, c: head, gap: 4, lh: 1.25 }, { t: v.cta, z: 14, c: safe(t.a, t.bg), b: true, gap: 2 }], { x: M, y: s.h * 0.62, w: s.w * 0.36, h: s.h * 0.38 - M }, { al: 'l', v: 'b', grow: u });
    } else if (c.tpl === 'photo') {
      const bg = shade(t.m, 0.45);
      s.bg(bg);
      if (ph) {
        s.img(ph, 0, 0, s.w, s.h);
        // Layered veil: darkens towards the bottom so the text stays readable on any photo.
        for (let i = 0; i < 28; i++) s.rect(0, s.h * (0.25 + i * 0.02), s.w, s.h * (0.75 - i * 0.02), { fill: bg, alpha: 0.08 });
      } else {
        for (let i = 0; i < 10; i++) s.circle(s.w * 0.7, s.h * 0.24, s.w * (0.95 - i * 0.09), { fill: mix(bg, t.a, i * 0.1) });
        const n = 5;
        for (let i = 0; i < n; i++) s.path([['M', 0, s.h * (0.36 + i * 0.045)], ['C', s.w * 0.3, s.h * (0.3 + i * 0.05), s.w * 0.6, s.h * (0.45 + i * 0.03), s.w, s.h * (0.34 + i * 0.05)], ['L', s.w, s.h], ['L', 0, s.h], ['Z']], { fill: mix(t.m, bg, i / (n - 1)) });
      }
      const g = safe(t.a, bg);
      vstack(s, [
        { t: v.kicker?.toUpperCase(), z: 15, b: true, ls: 0.8, c: g }, { t: v.title, z: 54, b: true, c: '#ffffff', lh: 1.02, gap: 3 }, { t: v.sub, z: 18, c: '#ececf1', gap: 4, lh: 1.32 },
        lrule(t.a, 34, 1.4, 7), { t: when(v), z: 20, b: true, c: '#ffffff', gap: 6 }, { t: v.place, z: 16, c: '#ececf1', gap: 1.5, lh: 1.3 }, cta(v.cta, t.a, 'l', 7),
      ], { x: M, y: s.h * (wide ? 0.2 : 0.42), w: (s.w - 2 * M) * (wide ? 0.7 : 1) - (code && !wide ? 38 * u : 0), h: s.h * (wide ? 0.8 : 0.58) - M }, { al: 'l', v: 'b', grow: u });
      if (code) qr(s, code, s.w - M - 32 * u, s.h - M - 32 * u, 32 * u);
    } else {
      s.bg(t.bg);
      const inner = 9 * u;
      s.rect(inner, inner, s.w - 2 * inner, s.h - 2 * inner, { fill: t.m });
      s.sub(inner, inner, s.w - 2 * inner, s.h - 2 * inner, (z) => {
        rays(z, z.w / 2, z.h, Math.hypot(z.w, z.h), 30, mix(t.m, t.a, 0.28), undefined, Math.PI, Math.PI * 2);
        z.circle(z.w / 2, z.h, Math.min(z.w, z.h) * 0.3, { fill: t.a });
        z.circle(z.w / 2, z.h, Math.min(z.w, z.h) * 0.24, { fill: t.bg });
      });
      s.rect(inner + 3 * u, inner + 3 * u, s.w - 2 * inner - 6 * u, s.h - 2 * inner - 6 * u, { stroke: t.a, lw: 0.8 * u });
      const f: Font = 'serif';
      if (ph) s.img(ph, s.w / 2 - 36 * u, inner + 12 * u, 72 * u, 72 * u, { round: 'circle' });
      const y = inner + (ph ? 88 : 14) * u;
      vstack(s, [
        { t: v.kicker, f, i: true, z: 19, c: t.a }, rule(t.a, 30, 0.7, 4), { t: v.title?.toUpperCase(), f, b: true, z: 48, ls: 0.8, c: on(t.m), lh: 1.06, gap: 5 }, { t: v.sub, f, i: true, z: 19, c: mix(on(t.m), t.a, 0.25), gap: 4, lh: 1.3 },
        { t: when(v), f, b: true, z: 23, c: on(t.m), gap: 8 }, { t: v.place, f, z: 17, c: on(t.m), gap: 2, lh: 1.3 },
      ], { x: inner + 12 * u, y, w: s.w - 2 * inner - 24 * u, h: s.h - y - inner - Math.min(s.w, s.h) * 0.33 }, { grow: u });
      const r = (Math.min(s.w, s.h) - 2 * inner) * 0.24;
      if (code) qr(s, code, s.w / 2 - r * 0.42, s.h - inner - r * 0.88, r * 0.84, '#111111', t.bg);
      else vstack(s, [{ t: v.cta, f, b: true, z: 16, c: safe(t.m, t.bg) }], { x: s.w / 2 - r * 0.75, y: s.h - inner - r * 0.72, w: r * 1.5, h: r * 0.6 }, { grow: u });
    }
  };
  return { w, h, pages: [draw], file: safeName(v.title, 'poster') + '-Poster' };
}
const posterTool = studio({
  id: 'poster',
  dpi: 200,
  themes: THEMES,
  templates: [{ id: 'blocks', label: 'Colour blocks' }, { id: 'burst', label: 'Sunburst' }, { id: 'swiss', label: 'Swiss grid' }, { id: 'photo', label: 'Full photo' }, { id: 'retro', label: 'Retro' }],
  presets: {
    label: 'Start from an idea',
    options: [
      { value: 'music', label: 'Music night', set: { kicker: 'Live on the lawn', title: 'Monsoon Music Night', sub: 'Folk, indie and good tea. Bring a mat and a friend.', cta: 'Free entry' } },
      { value: 'sale', label: 'Shop sale', set: { kicker: 'This week only', title: 'End of Season Sale', sub: 'Up to 50% off on kurtas, scarves and home linen.', cta: 'Open 10 am to 9 pm' } },
      { value: 'class', label: 'Classes and coaching', set: { kicker: 'Admissions open', title: 'Weekend Art Classes', sub: 'Drawing, painting and clay for ages 6 to 14. Small batches of ten.', cta: 'Book a free trial' } },
      { value: 'clean', label: 'Community drive', set: { kicker: 'Join your neighbours', title: 'Lake Clean-up Day', sub: 'Gloves and bags provided. Please bring your own water bottle.', cta: 'Everyone is welcome' } },
      { value: 'hi', label: 'हिन्दी', set: { kicker: 'आप सभी आमंत्रित हैं', title: 'रक्तदान शिविर', time: 'प्रातः 9 बजे से', place: 'सामुदायिक भवन, लेक रोड, पुणे', sub: 'आपका एक कदम किसी का जीवन बचा सकता है।', cta: 'पंजीकरण निःशुल्क' } },
    ],
  },
  groups: [
    {
      title: 'Poster text',
      items: [
        { key: 'kicker', label: 'Small line', type: 'text', default: 'Live on the lawn' }, { key: 'title', label: 'Headline', type: 'text', width: 'lg', default: 'Monsoon Music Night' },
        { key: 'sub', label: 'Description', type: 'textarea', rows: 3, width: 'full', default: 'Folk, indie and good tea. Bring a mat and a friend.' },
        { key: 'date', label: 'Date (optional)', type: 'date', default: isoToday(30) }, { key: 'time', label: 'Time', type: 'text', default: '7 pm onwards' },
        { key: 'place', label: 'Place', type: 'textarea', rows: 2, width: 'full', default: 'City Lawn, Lake Road, Pune' }, { key: 'cta', label: 'Call to action', type: 'text', default: 'Free entry' },
        { key: 'link', label: 'Link for a QR code (optional)', type: 'text' }, { image: 'photo', label: 'Photo (optional)' },
      ],
    },
    { title: 'Size', items: [paperOption(['a4', 'a3', 'letter', 'square', 'story'], 'a4'), { key: 'orient', label: 'Orientation', type: 'segmented', options: [{ value: 'p', label: 'Portrait' }, { value: 'l', label: 'Landscape' }] }] },
  ],
  render: poster,
});

// ---------------------------------------------------------------------------
// Flyer
// ---------------------------------------------------------------------------
function flyer(v: V, c: RenderCtx): Doc {
  const [w, h] = paperOf(v);
  const t = c.t;
  const u = Math.min(w / 148, h / 210);
  const pts = linesOf(v.points).slice(0, 8);
  const ph = c.img.photo;
  const code = v.link?.trim() ? c.qr(v.link) : null;
  const contact = [v.phone, v.web].filter((x: string) => x?.trim());
  const tick = (s: Surf, x: number, y: number, r: number, bg: string) => {
    s.circle(x, y, r, { fill: bg });
    s.path([['M', x - r * 0.45, y + r * 0.02], ['L', x - r * 0.1, y + r * 0.38], ['L', x + r * 0.5, y - r * 0.35]], { stroke: on(bg), lw: r * 0.24 });
  };
  const list = (ink: string, dot: string, cols = 1): Blk | false => {
    const rows = Math.ceil(pts.length / cols);
    return !!pts.length && { gap: 5, h: rows * 8, draw: (s, x, y, W, k) => pts.forEach((p, i) => {
      const [cx, cy] = [x + (i % cols) * (W / cols), y + Math.floor(i / cols) * 8 * k];
      tick(s, cx + 2.6 * k, cy + 3.4 * k, 2.4 * k, dot);
      s.text(p, cx + 8 * k, cy + 4.9 * k, { z: 12 * k, c: ink, max: W / cols - 11 * k });
    }) };
  };
  const badge = (s: Surf, x: number, y: number, r: number) => {
    if (!v.offer?.trim()) return;
    star(s, x, y, r * 1.12, t.a, 18, 0.88);
    vstack(s, [{ t: v.offer, z: 21, b: true, c: on(t.a), lh: 1.02 }], { x: x - r * 0.72, y: y - r * 0.6, w: r * 1.44, h: r * 1.2 }, { grow: u });
  };
  const mark = (s: Surf, x: number, y: number, W: number, H: number, col: string, al: 'l' | 'c') => {
    if (c.img.logo) s.img(c.img.logo, x, y, W, H, { fit: 'contain', al });
    else s.text(v.brand, al === 'c' ? x + W / 2 : x, y + H * 0.7, { b: true, z: 16 * u, c: col, al, max: W });
  };
  const draw = (s: Surf) => {
    const M = 11 * u;
    if (c.tpl === 'diagonal') {
      s.bg('#ffffff');
      const H = s.h * 0.47;
      if (ph) {
        s.img(ph, 0, 0, s.w, H + 14 * u);
        s.rect(0, 0, s.w, H + 14 * u, { fill: t.m, alpha: 0.62 });
        s.poly([[0, H], [s.w, H - 24 * u], [s.w, H + 15 * u], [0, H + 15 * u]], { fill: '#ffffff' });
      } else s.poly([[0, 0], [s.w, 0], [s.w, H - 24 * u], [0, H]], { fill: t.m });
      s.poly([[0, H], [s.w, H - 24 * u], [s.w, H - 20 * u], [0, H + 4 * u]], { fill: t.a });
      const fg = ph ? '#ffffff' : on(t.m);
      mark(s, M, 8 * u, 60 * u, 11 * u, fg, 'l');
      vstack(s, [{ t: v.title, z: 36, b: true, c: fg, lh: 1.03 }, { t: v.sub, z: 13, c: mix(fg, t.m, 0.1), gap: 3, lh: 1.32 }], { x: M, y: 23 * u, w: s.w - 2 * M, h: H - 52 * u }, { al: 'l', grow: u });
      badge(s, s.w - 27 * u, H + 1 * u, 17 * u);
      vstack(s, [{ t: v.lead, z: 14, b: true, c: safe(t.m, '#ffffff') }, list(INK, t.a)], { x: M, y: H + 12 * u, w: s.w - 2 * M - 34 * u, h: s.h - H - 42 * u }, { al: 'l', v: 't', grow: u });
      s.rect(0, s.h - 25 * u, s.w, 25 * u, { fill: t.m });
      vstack(s, [{ t: contact.join('   |   '), z: 15, b: true, c: on(t.m) }, { t: v.address, z: 10.5, c: mix(on(t.m), t.m, 0.15), gap: 1 }], { x: M, y: s.h - 23 * u, w: s.w - 2 * M - (code ? 30 * u : 0), h: 21 * u }, { al: 'l', grow: u });
      if (code) qr(s, code, s.w - M - 28 * u, s.h - 37 * u, 29 * u);
    } else if (c.tpl === 'cards') {
      s.bg(t.bg);
      const head = safe(t.m, t.bg);
      mark(s, s.w / 2 - 35 * u, 7 * u, 70 * u, 11 * u, head, 'c');
      let y = 23 * u;
      if (ph) {
        s.img(ph, M, y, s.w - 2 * M, 52 * u, { round: 5 * u });
        badge(s, s.w - M - 17 * u, y + 33 * u, 14 * u);
        y += 57 * u;
      }
      y = vstack(s, [{ t: v.title, z: 33, b: true, c: head, lh: 1.05 }, { t: v.sub, z: 13, c: INK, gap: 2.5, lh: 1.32 }], { x: M, y, w: s.w - 2 * M, h: (ph ? 40 : 66) * u }, { v: 't', grow: u }) + 6 * u;
      if (!ph) {
        badge(s, s.w / 2, y + 18 * u, 18 * u);
        if (v.offer?.trim()) y += 41 * u;
      }
      const rows = Math.ceil(pts.length / 2);
      const foot = 30 * u;
      const ch = Math.min(17 * u, (s.h - y - foot - 6 * u) / Math.max(1, rows) - 3 * u);
      const cw = (s.w - 2 * M - 4 * u) / 2;
      pts.forEach((p, i) => {
        const [x, yy] = [M + (i % 2) * (cw + 4 * u), y + Math.floor(i / 2) * (ch + 3 * u)];
        s.rect(x, yy, cw, ch, { fill: '#ffffff', r: 2.5 * u });
        s.rect(x, yy, 1.6 * u, ch, { fill: t.a });
        vstack(s, [{ t: p, z: 11.5, b: true, c: safe(t.m, '#ffffff'), lh: 1.2 }], { x: x + 5 * u, y: yy + 1, w: cw - 8 * u, h: ch - 2 }, { al: 'l', grow: u });
      });
      s.rect(M, s.h - foot, s.w - 2 * M, foot - 7 * u, { fill: t.m, r: 4 * u });
      vstack(s, [{ t: contact.join('   |   '), z: 14, b: true, c: on(t.m) }, { t: v.address, z: 10, c: mix(on(t.m), t.m, 0.15), gap: 0.8 }], { x: M + 6 * u, y: s.h - foot + 2 * u, w: s.w - 2 * M - 12 * u - (code ? 22 * u : 0), h: foot - 11 * u }, { al: code ? 'l' : 'c', grow: u });
      if (code) qr(s, code, s.w - M - 22 * u, s.h - foot + 1.5 * u, 20 * u);
    } else if (c.tpl === 'split') {
      const L = s.w * 0.4;
      s.bg(t.bg);
      s.rect(0, 0, L, s.h, { fill: t.m });
      if (ph) s.img(ph, 0, 0, L, s.h * 0.46);
      else s.sub(0, 0, L, s.h * 0.46, (z) => {
        for (let i = 0; i < 6; i++) z.circle(0, z.h, z.w * (1.35 - i * 0.22), { fill: i % 2 ? t.m : mix(t.m, t.a, 0.75 - i * 0.05) });
      });
      s.rect(L, 0, 2 * u, s.h, { fill: t.a });
      vstack(s, [{ t: contact.join('\n'), z: 13, b: true, c: on(t.m), lh: 1.4 }, { t: v.address, z: 10.5, c: mix(on(t.m), t.m, 0.12), gap: 3, lh: 1.35 }, code ? { h: 32, gap: 6, draw: (z, x, y, _w, k) => qr(z, code, x, y, 32 * k) } : null], { x: 8 * u, y: s.h * 0.5, w: L - 15 * u, h: s.h * 0.5 - 10 * u }, { al: 'l', v: 'b', grow: u });
      const x = L + 10 * u;
      const W = s.w - x - 9 * u;
      mark(s, x, 9 * u, W, 12 * u, safe(t.m, t.bg), 'l');
      vstack(s, [
        { t: v.title, z: 32, b: true, c: safe(t.m, t.bg), lh: 1.05 }, lrule(t.a, 22, 1.4, 5), { t: v.sub, z: 12.5, c: INK, gap: 5, lh: 1.38 }, { t: v.lead, z: 13, b: true, c: safe(t.m, t.bg), gap: 7 }, list(INK, t.a),
        !!v.offer?.trim() && { h: 17, gap: 6, draw: (z: Surf, X: number, y: number, bw: number, k: number) => { z.rect(X, y, bw, 17 * k, { fill: t.a, r: 3 * k }); z.text(v.offer, X + bw / 2, y + 11 * k, { b: true, z: 21 * k, c: on(t.a), al: 'c', max: bw - 8 * k }); } },
      ], { x, y: 27 * u, w: W, h: s.h - 37 * u }, { al: 'l', grow: u });
    } else {
      s.bg(t.m);
      confetti(s, 240, [t.a, mix(t.m, on(t.m), 0.3), tint(t.a, 0.4)], 21, (x, y) => (y < s.h * 0.11 || y > s.h * 0.89) && (x < s.w * 0.14 || x > s.w * 0.86));
      const m = 9 * u;
      s.rect(m, s.h * 0.11, s.w - 2 * m, s.h * 0.78, { fill: '#ffffff', r: 6 * u });
      mark(s, s.w / 2 - 40 * u, 5 * u, 80 * u, 12 * u, on(t.m), 'c');
      const hh = ph ? 44 * u : 0;
      if (ph) s.img(ph, m, s.h * 0.11, s.w - 2 * m, hh, { round: 6 * u });
      vstack(s, [
        { t: v.title, z: 32, b: true, c: safe(t.m, '#ffffff'), lh: 1.05 }, { t: v.sub, z: 12.5, c: INK, gap: 2.5, lh: 1.32 },
        !!v.offer?.trim() && { h: 20, gap: 5, draw: (z: Surf, X: number, y: number, bw: number, k: number) => { z.rect(X, y, bw, 20 * k, { fill: tint(t.a, 0.8), stroke: t.a, lw: 0.6 * k, dash: [2, 1.4], r: 3 * k }); z.text(v.offer, X + bw / 2, y + 13.2 * k, { b: true, z: 27 * k, c: safe(t.m, tint(t.a, 0.8)), al: 'c', max: bw - 10 * k }); } },
        { t: v.lead, z: 13, b: true, c: safe(t.a, '#ffffff'), gap: 5 }, list(INK, t.m, pts.length > 4 ? 2 : 1), code ? { h: 27, gap: 5, draw: (z, X, y, bw, k) => qr(z, code, X + bw / 2 - 13.5 * k, y, 27 * k) } : null,
      ], { x: m + 9 * u, y: s.h * 0.11 + hh + 7 * u, w: s.w - 2 * m - 18 * u, h: s.h * 0.78 - hh - 14 * u }, { grow: u });
      vstack(s, [{ t: contact.join('   |   '), z: 14, b: true, c: on(t.m) }, { t: v.address, z: 10, c: mix(on(t.m), t.m, 0.12), gap: 0.8 }], { x: m, y: s.h * 0.9, w: s.w - 2 * m, h: s.h * 0.085 }, { grow: u });
    }
  };
  return { w, h, pages: [draw], file: safeName(v.title, 'flyer') + '-Flyer' };
}
const flyerTool = studio({
  id: 'flyer',
  themes: THEMES,
  templates: [{ id: 'diagonal', label: 'Diagonal' }, { id: 'cards', label: 'Feature cards' }, { id: 'split', label: 'Split column' }, { id: 'coupon', label: 'Coupon' }],
  presets: {
    label: 'Start from a business',
    options: [
      { value: 'clean', label: 'Home cleaning', set: { brand: 'FreshNest', title: 'A clean home without the weekend work', sub: 'Trained staff, safe products and a fixed price you know in advance.', offer: '20% OFF', lead: 'What we do', points: 'Kitchen deep cleaning\nBathroom scrubbing\nSofa and carpet care\nMove-in cleaning' } },
      { value: 'tuition', label: 'Tuition classes', set: { brand: 'Bright Steps', title: 'Maths and Science tuition', sub: 'Classes 6 to 10, small batches, weekly tests and parent updates.', offer: 'Free demo class', lead: 'Why parents choose us', points: 'Batches of 12 students\nDoubt session every Saturday\nNotes included\nOnline backup classes' } },
      { value: 'gym', label: 'Gym', set: { brand: 'Iron Yard', title: 'Get stronger this season', sub: 'Certified coaches, honest plans and no crowding.', offer: '3 months for 2', lead: 'Included', points: 'Personal programme\nStrength and cardio floor\nWomen-only hours\nDiet guidance' } },
      { value: 'cafe', label: 'Café opening', set: { brand: 'Corner Cup', title: 'A new café on your street', sub: 'Filter coffee, fresh bakes and a quiet table for your laptop.', offer: 'Buy 1 get 1', lead: 'On the menu', points: 'South Indian filter coffee\nSourdough toasts\nEggless cakes\nFree Wi-Fi' } },
    ],
  },
  groups: [
    {
      title: 'Flyer text',
      items: [
        { key: 'brand', label: 'Business name', type: 'text', default: 'FreshNest' }, { image: 'logo', label: 'Logo (optional)' },
        { key: 'title', label: 'Headline', type: 'text', width: 'full', default: 'A clean home without the weekend work' },
        { key: 'sub', label: 'Description', type: 'textarea', rows: 2, width: 'full', default: 'Trained staff, safe products and a fixed price you know in advance.' },
        { key: 'offer', label: 'Offer', type: 'text', default: '20% OFF' }, { key: 'lead', label: 'List heading', type: 'text', default: 'What we do' },
        { key: 'points', label: 'Services or features (one per line, up to 8)', type: 'textarea', rows: 5, width: 'full', default: 'Kitchen deep cleaning\nBathroom scrubbing\nSofa and carpet care\nMove-in cleaning' },
        { image: 'photo', label: 'Photo (optional)' },
      ],
    },
    {
      title: 'Contact and size',
      items: [
        { key: 'phone', label: 'Phone', type: 'text', default: '98765 43210' }, { key: 'web', label: 'Website', type: 'text', default: 'freshnest.example' }, { key: 'address', label: 'Address', type: 'text', width: 'full', default: 'Serving Baner, Aundh and Kothrud, Pune' },
        { key: 'link', label: 'Link for a QR code (optional)', type: 'text', width: 'full', default: 'https://freshnest.example/book' }, paperOption(['a5', 'a4', 'a6', 'letter', 'story'], 'a5'),
      ],
    },
  ],
  render: flyer,
});

// ---------------------------------------------------------------------------
// Notice
// ---------------------------------------------------------------------------
function noticeDoc(v: V, c: RenderCtx): Doc {
  const [w, h] = paperOf(v, v.orient === 'l');
  const t = c.t;
  const u = Math.min(w / 210, h / 297) * (w > h ? 1.3 : 1);
  const f: Font = c.tpl === 'formal' ? 'serif' : 'sans';
  const M = 22 * u;
  const loc = v.lang === 'hi' ? 'hi-IN' : 'en-GB';
  const date = v.date ? `${v.lang === 'hi' ? 'दिनांक' : 'Date'}: ${fmtDate(v.date, loc)}` : '';
  const ref = v.ref?.trim() ? `${v.lang === 'hi' ? 'क्रमांक' : 'Ref'}: ${v.ref}` : '';
  /** Body at the largest size that fits, up to the chosen size. */
  const body = (s: Surf, x: number, y: number, W: number, H: number, ink: string) => {
    const paras = String(v.body ?? '').split('\n');
    vstack(s, [
      { t: v.subject, f, b: true, z: v.size * 1.18, c: safe(t.m, '#ffffff'), lh: 1.3 },
      ...paras.map((p): Blk | false => !!p.trim() && { t: p.trim(), f, z: v.size, c: ink, gap: 3.4, lh: 1.5 }),
    ], { x, y, w: W, h: H }, { al: v.align, v: 't', grow: u });
  };
  const sign = (s: Surf, y: number) => {
    const lines = linesOf(v.sign);
    if (c.img.sig) s.img(c.img.sig, s.w - M - 52 * u, y - 16 * u, 52 * u, 15 * u, { fit: 'contain', al: 'r' });
    lines.slice(0, 3).forEach((l, i) => s.text(l, s.w - M, y + (4 + i * 6) * u, { f, b: !i, z: 13 * u, c: INK, al: 'r', max: s.w / 2 }));
    linesOf(v.copy).slice(0, 3).forEach((l, i) => s.text(l, M, y + (4 + i * 5) * u, { f, z: 9.5 * u, c: '#6b6f78', max: s.w * 0.4 }));
  };
  const draw = (s: Surf) => {
    s.bg('#ffffff');
    const signY = s.h - 44 * u;
    if (c.tpl === 'formal') {
      notchFrame(s, 9 * u, t.m, { n: 7 * u, lw: 0.8 * u });
      if (c.img.logo) s.img(c.img.logo, M, 17 * u, 24 * u, 22 * u, { fit: 'contain', al: 'l' });
      s.text(v.org, s.w / 2, 28 * u, { f, b: true, z: 23 * u, c: safe(t.m, '#ffffff'), al: 'c', max: s.w - 2 * M - (c.img.logo ? 52 * u : 0) });
      s.text(v.address, s.w / 2, 35.5 * u, { f, z: 11.5 * u, c: INK, al: 'c', max: s.w - 2 * M - (c.img.logo ? 52 * u : 0) });
      s.line(M, 41 * u, s.w - M, 41 * u, t.a, 0.6 * u);
      s.text(ref, M, 49 * u, { f, z: 11.5 * u, c: INK, max: s.w / 2 - M });
      s.text(date, s.w - M, 49 * u, { f, z: 11.5 * u, c: INK, al: 'r', max: s.w / 2 - M });
      const W = s.text(v.title, s.w / 2, 63 * u, { f, b: true, z: 27 * u, ls: 1 * u, c: safe(t.m, '#ffffff'), al: 'c', max: s.w - 2 * M });
      const uy = (deva.test(v.title ?? '') ? 69.5 : 66) * u;
      s.line(s.w / 2 - W / 2, uy, s.w / 2 + W / 2, uy, safe(t.m, '#ffffff'), 0.6 * u);
      body(s, M, 74 * u, s.w - 2 * M, signY - 92 * u, INK);
      sign(s, signY);
    } else if (c.tpl === 'alert') {
      s.bg(t.a);
      const st = 9 * u;
      s.sub(0, 0, s.w, s.h, (z) => {
        for (let x = -st * 2; x < z.w + st * 2; x += st * 2) for (const y of [0, z.h - st]) z.poly([[x, y + st], [x + st, y + st], [x + st * 1.8, y], [x + st * 0.8, y]], { fill: t.m });
      });
      s.rect(9 * u, 14 * u, s.w - 18 * u, s.h - 28 * u, { fill: '#ffffff', r: 3 * u });
      s.rect(9 * u, 14 * u, s.w - 18 * u, 40 * u, { fill: t.m, r: 3 * u });
      s.rect(9 * u, 48 * u, s.w - 18 * u, 6 * u, { fill: t.m });
      const cx = M + 11 * u;
      s.poly([[cx, 22 * u], [cx + 13 * u, 45 * u], [cx - 13 * u, 45 * u]], { fill: t.a });
      s.text('!', cx, 42.5 * u, { b: true, z: 44 * u, c: on(t.a), al: 'c' });
      s.text(v.title, M + 31 * u, 42.5 * u, { b: true, z: 60 * u, c: on(t.m), max: s.w - 2 * M - 31 * u });
      s.text([v.org, date, ref].filter((x) => x?.trim()).join('   ·   '), M, 63 * u, { b: true, z: 11.5 * u, c: '#6b6f78', max: s.w - 2 * M });
      body(s, M, 70 * u, s.w - 2 * M, signY - 92 * u, INK);
      sign(s, signY);
    } else {
      s.rect(0, 0, s.w, 6 * u, { fill: t.m });
      s.rect(0, 6 * u, s.w * 0.3, 1.6 * u, { fill: t.a });
      if (c.img.logo) s.img(c.img.logo, s.w - M - 34 * u, 15 * u, 34 * u, 20 * u, { fit: 'contain', al: 'r' });
      s.text(v.org, M, 24 * u, { b: true, z: 14 * u, c: safe(t.a, '#ffffff'), max: s.w - 2 * M - (c.img.logo ? 40 * u : 0) });
      s.text(v.address, M, 30 * u, { z: 10 * u, c: '#6b6f78', max: s.w - 2 * M - (c.img.logo ? 40 * u : 0) });
      s.text(v.title, M, (deva.test(v.title ?? '') ? 50.5 : 54) * u, { b: true, z: (deva.test(v.title ?? '') ? 40 : 46) * u, c: safe(t.m, '#ffffff'), max: s.w - 2 * M });
      s.text([date, ref].filter(Boolean).join('     '), M, 63 * u, { z: 12 * u, c: '#6b6f78', max: s.w - 2 * M });
      s.rect(M, 69 * u, s.w - 2 * M, 0.4 * u, { fill: tint(t.m, 0.7) });
      body(s, M, 76 * u, s.w - 2 * M, signY - 94 * u, INK);
      sign(s, signY);
      s.rect(0, s.h - 6 * u, s.w, 6 * u, { fill: t.m });
    }
  };
  return { w, h, pages: [draw], file: safeName(v.subject, 'notice') + '-Notice' };
}
const noticeTool = studio({
  id: 'notice',
  themes: [['Navy', '#1d2f5c', '#e3a83c', '#ffffff'], ['Red alert', '#a81e24', '#ffc83d', '#ffffff'], ['Green', '#1f5a40', '#d9a441', '#ffffff'], ['Black', '#1b1b1f', '#f0b429', '#ffffff'], ['Teal', '#0f5257', '#ee8a4a', '#ffffff']],
  templates: [{ id: 'formal', label: 'Formal border' }, { id: 'modern', label: 'Modern' }, { id: 'alert', label: 'Attention' }],
  presets: {
    label: 'Start from a notice',
    options: [
      { value: 'soc', label: 'Society meeting', set: { lang: 'en', title: 'NOTICE', subject: 'General body meeting', body: 'All members are informed that the annual general body meeting will be held on Sunday at 11:00 am in the society hall.\nThe agenda includes the annual accounts, lift maintenance and parking.\nPlease attend on time. If you cannot come, send a written proxy to the office by Saturday.' } },
      { value: 'water', label: 'Water supply', set: { lang: 'en', title: 'NOTICE', subject: 'Water supply will be off on Tuesday', body: 'The overhead tank will be cleaned on Tuesday between 10:00 am and 4:00 pm. There will be no water supply during this time.\nPlease store enough water in advance.\nWe regret the inconvenience.' } },
      { value: 'holiday', label: 'Holiday / closed', set: { lang: 'en', title: 'NOTICE', subject: 'We are closed on Monday', body: 'Our office will remain closed on Monday on account of the public holiday.\nRegular working hours will resume on Tuesday at 9:30 am.\nFor anything urgent, please call the number above.' } },
      { value: 'hi', label: 'हिन्दी सूचना', set: { lang: 'hi', title: 'सूचना', org: 'ग्रीन पार्क सहकारी आवास समिति', address: 'बाणेर रोड, पुणे 411045', subject: 'वार्षिक आम सभा', body: 'सभी सदस्यों को सूचित किया जाता है कि वार्षिक आम सभा रविवार को प्रातः 11:00 बजे समिति भवन में आयोजित की जाएगी।\nसभी सदस्यों से समय पर उपस्थित रहने का अनुरोध है।', sign: 'सचिव\nग्रीन पार्क समिति' } },
    ],
  },
  groups: [{
    title: 'Notice',
    items: [
      { key: 'org', label: 'Organisation', type: 'text', width: 'full', default: 'Green Park Co-operative Housing Society' }, { key: 'address', label: 'Address or contact', type: 'text', width: 'full', default: 'Baner Road, Pune 411045' }, { image: 'logo', label: 'Logo (optional)' },
      { key: 'title', label: 'Heading', type: 'text', default: 'NOTICE' }, { key: 'date', label: 'Date', type: 'date', default: isoToday() }, { key: 'ref', label: 'Reference number', type: 'text', default: 'GP/12' },
      { key: 'subject', label: 'Subject', type: 'text', width: 'full', default: 'General body meeting' },
      { key: 'body', label: 'Message', type: 'textarea', rows: 7, width: 'full', default: 'All members are informed that the annual general body meeting will be held on Sunday at 11:00 am in the society hall.\nThe agenda includes the annual accounts, lift maintenance and parking.\nPlease attend on time. If you cannot come, send a written proxy to the office by Saturday.' },
      { key: 'sign', label: 'Signed by (up to three lines)', type: 'textarea', rows: 2, width: 'full', default: 'Meera Joshi\nSecretary' }, { image: 'sig', label: 'Signature image (optional)' },
      { key: 'copy', label: 'Copy to (optional)', type: 'textarea', rows: 2, width: 'full' },
    ],
  }, {
    title: 'Page',
    items: [paperOption(['a4', 'letter', 'a3', 'a5'], 'a4', 'Paper'), { key: 'orient', label: 'Orientation', type: 'segmented', options: [{ value: 'p', label: 'Portrait' }, { value: 'l', label: 'Landscape' }] }, { key: 'size', label: 'Text size', type: 'range', min: 10, max: 40, default: 16, unit: ' pt' }, { key: 'align', label: 'Align', type: 'segmented', options: [{ value: 'l', label: 'Left' }, { value: 'c', label: 'Centre' }] }, { key: 'lang', label: 'Labels', type: 'segmented', options: [{ value: 'en', label: 'English' }, { value: 'hi', label: 'हिन्दी' }] }],
  }],
  render: noticeDoc,
});

const tools: Record<string, ToolMount> = { 'poster-maker': posterTool, 'flyer-maker': flyerTool, 'notice-maker': noticeTool };
export default tools;
