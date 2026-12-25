/** Text-heavy documents that flow over several pages: resume, cover letter, letterhead, meeting minutes. */
import type { ToolMount } from '../types';
import type { FormItem, RenderCtx, V, Theme } from './_docs-studio';
import { studio, paperOption, paperOf, linesOf, safeName, fmtDate, isoToday } from './_docs-studio';
import {
  type Surf, type Flow, type Font, type Txt, flowText, paginate, drawFlow, space, tw, lineH, wrap, pack, packFit, wordFit, tint, shade, mix, on, PT,
} from './_docs-draw';

export const THEMES: [string, string, string, string][] = [
  ['Ink', '#1f2a44', '#c08a3e', '#f4f1ec'],
  ['Forest', '#1f4d3f', '#b98b4a', '#eff4f0'],
  ['Plum', '#54264f', '#c2708a', '#f7f0f5'],
  ['Ocean', '#0f4c75', '#2a9d8f', '#eef5f8'],
  ['Brick', '#8c2f27', '#d49a5b', '#faf3ee'],
  ['Graphite', '#26282c', '#7d8288', '#f3f3f4'],
];
const INK = '#23262d';
const MUTE = '#626873';

// ---------------------------------------------------------------------------
// Resume
// ---------------------------------------------------------------------------
interface St {
  f: Font;
  z: number;
  head: string;
  ink: string;
  mute: string;
  accent: string;
  sec: 'rule' | 'bar' | 'center' | 'plain';
  /** width of a separate date column */
  dc?: number;
  dots?: boolean;
}
const split = (t: any) => String(t ?? '').split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
const skillOf = (t: string) => {
  const m = /^(.*?)\s*[:=]\s*(\d{1,3})\s*%?$/.exec(t);
  return m ? { name: m[1], level: Math.min(100, +m[2]) } : { name: t, level: NaN };
};

function section(title: string, w: number, st: St): Flow[] {
  const z = st.z * 1.18;
  const T = title.toUpperCase();
  return [
    space(4.6),
    {
      h: z * PT * 1.5 + 2.2,
      keep: true,
      d: (s, x, y) => {
        const b = y + z * PT * 1.1;
        const o: Txt = { f: st.f, z, b: true, c: st.head, ls: 0.35 };
        if (st.sec === 'center') {
          s.text(T, x + w / 2, b, { ...o, al: 'c' });
          const half = tw(T, o) / 2 + 3;
          s.line(x, b - z * PT * 0.35, x + w / 2 - half, b - z * PT * 0.35, st.accent, 0.25);
          s.line(x + w / 2 + half, b - z * PT * 0.35, x + w, b - z * PT * 0.35, st.accent, 0.25);
        } else if (st.sec === 'bar') {
          s.rect(x, y + 0.6, 1.1, z * PT * 1.05, { fill: st.accent });
          s.text(T, x + 3.2, b, o);
        } else {
          s.text(T, x, b, o);
          if (st.sec === 'rule') s.line(x, b + 1.6, x + w, b + 1.6, st.accent, 0.35);
        }
      },
    },
  ];
}
function entry(e: { a?: string; b?: string; date?: string; body?: string }, w: number, st: St): Flow[] {
  const x0 = st.dc ?? 0;
  const base: Txt = { f: st.f, z: st.z, c: st.ink, lh: 1.38 };
  const dateO: Txt = { ...base, z: st.z * 0.92, c: st.mute };
  const dw = x0 ? 0 : tw(e.date ?? '', dateO) + 3;
  const out: Flow[] = [];
  const head = e.a || e.b || '';
  const heads = wrap(head, w - x0 - dw, { ...base, b: true, z: st.z * 1.06 });
  const more = !!(e.a && e.b) || !!e.body;
  heads.forEach((l, i) =>
    out.push({
      h: lineH({ ...base, z: st.z * 1.06 }),
      keep: more,
      d: (s, x, y) => {
        const b = y + lineH(base) * 0.78;
        if (!i && e.date) x0 ? s.text(e.date, x, b, { ...dateO, max: x0 - (st.dots ? 9 : 3) }) : s.text(e.date, x + w, b, { ...dateO, al: 'r' });
        if (!i && st.dots) s.circle(x + x0 - 4, b - 1.1, 1, { fill: st.accent });
        s.text(l, x + x0, b, { ...base, b: true, z: st.z * 1.06 });
      },
    }),
  );
  if (e.a && e.b) out.push(...flowText(e.b, w, { ...base, x: x0, c: st.accent === st.head ? st.mute : shade(st.accent, 0.15), i: st.f === 'serif', b: st.f !== 'serif' }).map((f) => ({ ...f, keep: !!e.body })));
  for (const l of linesOf(e.body)) out.push(...flowText(l.replace(/^[-•*]\s*/, ''), w, { ...base, x: x0 + 4, bullet: st.accent }));
  if (st.dots) {
    for (const f of out) {
      const d = f.d!;
      f.d = (s, x, y) => (s.line(x + x0 - 4, y, x + x0 - 4, y + f.h, tint(st.accent, 0.6), 0.25), d(s, x, y));
    }
  }
  out.push(space(st.z * 0.16));
  return out;
}
/** Skills etc. as wrapped pills. */
function pills(list: string[], w: number, st: St, x0 = 0, dark = false): Flow[] {
  const o: Txt = { f: st.f, z: st.z * 0.93, c: dark ? '#ffffff' : st.ink };
  const H = st.z * PT * 1.75;
  const rows: { t: string; x: number; w: number }[][] = [[]];
  let x = 0;
  for (const t of list) {
    const pw = Math.min(w - x0, tw(t, o) + 4.4);
    if (x && x + pw > w - x0) {
      rows.push([]);
      x = 0;
    }
    rows[rows.length - 1].push({ t, x, w: pw });
    x += pw + 1.8;
  }
  return rows.map((r) => ({
    h: H + 1.5,
    d: (s, X, y) =>
      r.forEach((p) => {
        s.rect(X + x0 + p.x, y, p.w, H, { fill: dark ? undefined : tint(st.accent, 0.84), stroke: dark ? '#ffffff' : undefined, lw: 0.2, alpha: dark ? 0.55 : 1, r: 1.1 });
        s.text(p.t, X + x0 + p.x + p.w / 2, y + H * 0.68, { ...o, al: 'c', max: p.w - 2 });
      }),
  }));
}
function bars(list: string[], w: number, st: St, track: string): Flow[] {
  return list.map(skillOf).flatMap((k): Flow[] =>
    Number.isFinite(k.level)
      ? [{
          h: st.z * PT * 1.4 + 3,
          d: (s, x, y) => {
            s.text(k.name, x, y + st.z * PT, { f: st.f, z: st.z, c: st.ink, max: w });
            s.rect(x, y + st.z * PT * 1.4, w, 1, { fill: track, r: 0.5 });
            if (k.level > 0) s.rect(x, y + st.z * PT * 1.4, (w * k.level) / 100, 1, { fill: st.accent, r: 0.5 });
          },
        }]
      : flowText(k.name, w, { f: st.f, z: st.z, c: st.ink, x: 3.4, bullet: st.accent }),
  );
}

export function resume(v: V, c: RenderCtx) {
  const [W, H] = paperOf(v);
  const z = Number.isFinite(v.size) ? v.size : 10;
  const t = c.t;
  const contacts = [v.phone, v.email, v.city, v.link, v.link2].map((x: string) => x?.trim()).filter(Boolean) as string[];
  const file = safeName(v.name, 'resume') + '-Resume';

  const L: Record<string, string> =
    v.lang === 'hi'
      ? { sum: 'परिचय', exp: 'कार्य अनुभव', edu: 'शिक्षा', proj: 'परियोजनाएँ', skills: 'कौशल', langs: 'भाषाएँ', cert: 'प्रमाणपत्र और उपलब्धियाँ', hob: 'रुचियाँ', contact: 'संपर्क' }
      : { sum: 'Profile', exp: 'Experience', edu: 'Education', proj: 'Projects', skills: 'Skills', langs: 'Languages', cert: 'Certificates & awards', hob: 'Interests', contact: 'Contact' };

  const secs = (st: St, w: number) => {
    const x = st.dc ?? 0;
    const has = (rows: Record<string, string>[]) => (rows ?? []).filter((r) => Object.values(r).some((q) => q?.trim()));
    const para = (txt: string) => flowText(txt, w, { f: st.f, z: st.z, c: st.ink, x, lh: 1.42 });
    const bul = (txt: string) => linesOf(txt).flatMap((l) => flowText(l, w, { f: st.f, z: st.z, c: st.ink, x: x + 4, bullet: st.accent }));
    const mk = (title: string, body: Flow[]) => (body.length ? [...section(title, w, st), ...body] : []);
    return {
      sum: mk(L.sum, para(v.summary)),
      exp: mk(L.exp, has(v.exp).flatMap((e) => entry({ a: e.role, b: [e.org, e.place].filter((q) => q?.trim()).join(', '), date: e.dates, body: e.points }, w, st))),
      edu: mk(L.edu, has(v.edu).flatMap((e) => entry({ a: e.degree, b: e.school, date: e.dates, body: e.note }, w, st))),
      proj: mk(L.proj, has(v.projects).flatMap((e) => entry({ a: e.name, b: e.link, body: e.points }, w, st))),
      skills: mk(L.skills, pills(split(v.skills).map((q) => skillOf(q).name), w, st, x)),
      skillLine: mk(L.skills, para(split(v.skills).map((q) => skillOf(q).name).join('  •  '))),
      skillBars: mk(L.skills, bars(split(v.skills), w, st, tint(st.accent, 0.75))),
      langs: mk(L.langs, para(split(v.langs).join(', '))),
      langList: mk(L.langs, split(v.langs).flatMap((q) => flowText(q, w, { f: st.f, z: st.z, c: st.ink, x: 3.4, bullet: st.accent }))),
      cert: mk(L.cert, bul(v.certs)),
      hob: mk(L.hob, para(v.hobbies)),
    };
  };
  const order = (s: ReturnType<typeof secs>) => (v.eduFirst ? [...s.edu, ...s.proj, ...s.exp] : [...s.exp, ...s.proj, ...s.edu]);

  if (c.tpl === 'sidebar') {
    const SW = W * 0.33;
    const bg = t.m;
    const fg = on(bg);
    const side: St = { f: 'sans', z: z * 0.94, head: fg, ink: mix(fg, bg, 0.08), mute: mix(fg, bg, 0.3), accent: t.a, sec: 'plain' };
    const main: St = { f: 'sans', z, head: t.m, ink: INK, mute: MUTE, accent: t.a, sec: 'bar' };
    const sw = SW - 16;
    const a = secs(side, sw);
    const m = secs(main, W - SW - 24);
    const contact = contacts.length ? [...section(L.contact, sw, side), ...contacts.flatMap((q) => [...flowText(q, sw, { z: side.z, c: side.ink }), space(1)])] : [];
    const ph = c.img.photo;
    const top = ph ? 60 : 14;
    const sp = paginate([...contact, ...a.skillBars, ...a.langList, ...a.hob], top, 14, H - 12);
    const nz = wordFit(v.name || 'Your Name', W - SW - 24, { b: true, z: 26 });
    const nameLines = wrap(v.name || 'Your Name', W - SW - 24, { b: true, z: nz });
    const headH = 16 + nameLines.length * 10.5 + 9;
    const mp = paginate([...m.sum, ...order(m), ...m.cert], headH, 14, H - 12);
    return {
      w: W, h: H, file,
      pages: Array.from({ length: Math.max(sp.length, mp.length) }, (_, i) => (s: Surf) => {
        s.rect(0, 0, SW, H, { fill: bg });
        if (!i) {
          if (ph) {
            s.circle(SW / 2, 34, 21.2, { fill: t.a });
            s.img(ph, SW / 2 - 20, 14, 40, 40, { round: 'circle' });
          }
          nameLines.forEach((l, j) => s.text(l, SW + 12, 24 + j * 10.5, { b: true, z: nz, c: t.m }));
          s.text(v.role, SW + 12, 24 + (nameLines.length - 1) * 10.5 + 7, { z: 12.5, c: shade(t.a, 0.12), max: W - SW - 24 });
        }
        drawFlow(s, sp[i], 8);
        drawFlow(s, mp[i], SW + 12);
      }),
    };
  }
  if (c.tpl === 'band') {
    const st: St = { f: 'sans', z, head: t.m, ink: INK, mute: MUTE, accent: t.a, sec: 'rule' };
    const mw = W * 0.6 - 14;
    const sx = 14 + mw + 9;
    const rw = W - sx - 14;
    const m = secs(st, mw);
    const a = secs({ ...st, z: z * 0.95 }, rw);
    const ph = c.img.photo;
    const tx = ph ? 52 : 14;
    const band = 46;
    const fg = on(t.m);
    const mp = paginate([...m.sum, ...order(m)], band + 6, 14, H - 12);
    const sp = paginate([...a.skillBars, ...a.langList, ...a.cert, ...a.hob], band + 6, 14, H - 12);
    return {
      w: W, h: H, file,
      pages: Array.from({ length: Math.max(sp.length, mp.length) }, (_, i) => (s: Surf) => {
        if (!i) {
          s.rect(0, 0, W, band, { fill: t.m });
          s.poly([[W - 62, 0], [W, 0], [W, band]], { fill: mix(t.m, fg, 0.1) });
          s.rect(0, band, W, 1.3, { fill: t.a });
          if (ph) s.img(ph, 14, 8, 30, 30, { round: 3 });
          s.text(v.name || 'Your Name', tx, 20, { b: true, z: 27, c: fg, max: W - tx - 14, two: true });
          s.text(v.role, tx, 27.5, { z: 12.5, c: mix(fg, t.a, 0.35), max: W - tx - 14 });
          const cf = packFit(contacts, '   |   ', W - tx - 14, { z: 9 }, 2);
          cf.lines.forEach((l, j) => s.text(l, tx, 34.4 + j * 4.4, { z: cf.z, c: mix(fg, t.m, 0.12) }));
        }
        if (sp[i]?.length) s.line(sx - 4.5, i ? 14 : band + 10, sx - 4.5, H - 14, tint(t.m, 0.8), 0.25);
        drawFlow(s, mp[i], 14);
        drawFlow(s, sp[i], sx);
      }),
    };
  }
  if (c.tpl === 'timeline') {
    const st: St = { f: 'sans', z, head: t.m, ink: INK, mute: MUTE, accent: t.a, sec: 'plain', dc: 40, dots: true };
    const M = 18;
    const m = secs(st, W - 2 * M);
    const ph = c.img.photo;
    const pw = ph ? 32 : 0;
    const p = paginate([...m.sum, ...order(m), ...m.skills, ...m.cert, ...m.langs, ...m.hob], 46, 16, H - 14);
    return {
      w: W, h: H, file,
      pages: p.map((pg, i) => (s: Surf) => {
        if (!i) {
          s.text(v.name || 'Your Name', M, 25, { z: 28, c: t.m, max: W - 2 * M - pw, two: true });
          s.text(v.role, M, 32.5, { z: 12, b: true, c: shade(t.a, 0.1), max: W - 2 * M - pw });
          const cf = packFit(contacts, '   ·   ', W - 2 * M - pw, { z: 9 }, 2);
          cf.lines.forEach((l, j) => s.text(l, M, 38.2 + j * 4.2, { z: cf.z, c: MUTE }));
          s.img(ph, W - M - 27, 12, 27, 30, { round: 2 });
        }
        s.rect(0, 0, W, 3, { fill: t.m });
        drawFlow(s, pg, M);
      }),
    };
  }
  // Classic: single column, plain structure that applicant tracking systems read well.
  const st: St = { f: 'serif', z: z + 0.8, head: t.m, ink: INK, mute: MUTE, accent: t.a, sec: 'center' };
  const M = 19;
  const m = secs(st, W - 2 * M);
  const cl = pack(contacts, '  |  ', W - 2 * M, { f: 'serif', z: 10 });
  const ph = c.img.photo;
  const p = paginate([...m.sum, ...order(m), ...m.skillLine, ...m.cert, ...m.langs, ...m.hob], (ph ? 42 : 38) + cl.length * 5, 17, H - 15);
  return {
    w: W, h: H, file,
    pages: p.map((pg, i) => (s: Surf) => {
      if (!i) {
        s.text((v.name || 'Your Name').toUpperCase(), W / 2, 23, { f: 'serif', b: true, z: 24, c: t.m, al: 'c', ls: 0.9, max: W - 2 * M - (ph ? 56 : 0), two: true });
        s.text(v.role, W / 2, 30, { f: 'serif', i: true, z: 13, c: MUTE, al: 'c', max: W - 2 * M - (ph ? 56 : 0) });
        cl.forEach((l, j) => s.text(l, W / 2, (ph ? 40 : 36.5) + j * 5, { f: 'serif', z: 10, c: INK, al: 'c' }));
        s.img(ph, W - M - 22, 10, 22, 26);
      } else s.text(`${v.name || ''}  ·  ${i + 1}`, W - M, 11, { f: 'serif', z: 8.5, c: MUTE, al: 'r' });
      drawFlow(s, pg, M);
    }),
  };
}

const resumeTool = studio({
  id: 'resume',
  themes: THEMES,
  templates: [
    { id: 'classic', label: 'Classic (ATS)' },
    { id: 'sidebar', label: 'Sidebar' },
    { id: 'band', label: 'Header band' },
    { id: 'timeline', label: 'Timeline' },
  ],
  groups: [
    {
      title: 'Personal details',
      items: [
        { key: 'name', label: 'Full name', type: 'text', default: 'Ananya Sharma' },
        { key: 'role', label: 'Job title', type: 'text', default: 'Digital Marketing Executive' },
        { key: 'phone', label: 'Phone', type: 'text', default: '+91 98765 43210' },
        { key: 'email', label: 'Email', type: 'text', default: 'ananya@example.com' },
        { key: 'city', label: 'City', type: 'text', default: 'Pune, India' },
        { key: 'link', label: 'Website or profile link', type: 'text', default: 'ananya.example.com' },
        { key: 'link2', label: 'Second link', type: 'text' },
        { image: 'photo', label: 'Photo (optional)' },
        { key: 'summary', label: 'Profile summary', type: 'textarea', rows: 4, width: 'full', default: 'Marketing executive with 4 years of experience running search, email and social campaigns for retail brands. Comfortable owning budgets, writing copy and explaining results in plain numbers.' },
      ],
    },
    {
      title: 'Experience',
      items: [
        {
          list: 'exp', label: 'Newest job first', add: 'Add job',
          fields: [
            { key: 'role', label: 'Role', half: true }, { key: 'org', label: 'Company', half: true },
            { key: 'place', label: 'Location', half: true }, { key: 'dates', label: 'Dates', half: true, placeholder: 'Jan 2022 – Present' },
            { key: 'points', label: 'What you did (one point per line)', type: 'textarea' },
          ],
          default: [
            { role: 'Digital Marketing Executive', org: 'Bluefern Retail', place: 'Pune', dates: 'Apr 2023 – Present', points: 'Manage a monthly ad budget of Rs 6 lakh across search and social\nCut cost per order by 28% in a year by rebuilding landing pages\nTrain two junior team members on reporting' },
            { role: 'Marketing Associate', org: 'Kitewave Studio', place: 'Mumbai', dates: 'Jul 2021 – Mar 2023', points: 'Planned email campaigns for 12 clients, average open rate 31%\nWrote and scheduled 40+ posts a month' },
          ],
        },
      ],
    },
    {
      title: 'Education',
      items: [
        {
          list: 'edu', label: 'Highest qualification first', add: 'Add education',
          fields: [{ key: 'degree', label: 'Degree or class', half: true }, { key: 'school', label: 'School or college', half: true }, { key: 'dates', label: 'Years', half: true }, { key: 'note', label: 'Marks or notes', half: true }],
          default: [{ degree: 'BBA, Marketing', school: 'Fergusson College, Pune', dates: '2018 – 2021', note: '' }, { degree: 'Class XII, Commerce', school: 'City Public School', dates: '2018', note: '' }],
        },
        { key: 'eduFirst', label: 'Show education before experience (freshers)', type: 'checkbox', default: false },
      ],
    },
    {
      title: 'Projects', closed: true,
      items: [{
        list: 'projects', label: 'Projects', add: 'Add project',
        fields: [{ key: 'name', label: 'Project', half: true }, { key: 'link', label: 'Link or role', half: true }, { key: 'points', label: 'Details (one point per line)', type: 'textarea' }],
        default: [],
      }],
    },
    {
      title: 'Skills and more',
      items: [
        { key: 'skills', label: 'Skills (comma separated)', type: 'textarea', rows: 3, width: 'full', hint: 'Add a level like "Excel: 80" to show a bar in the Sidebar and Header band templates.', default: 'Google Ads: 90, SEO: 80, Email marketing: 85, Excel: 75, Copywriting: 80, Canva: 70' },
        { key: 'langs', label: 'Languages', type: 'text', width: 'full', default: 'English, Hindi, Marathi' },
        { key: 'certs', label: 'Certificates and awards (one per line)', type: 'textarea', rows: 3, width: 'full', default: 'Search Advertising Certificate, 2024\nBest Campaign Award, Bluefern Retail, 2024' },
        { key: 'hobbies', label: 'Interests', type: 'text', width: 'full', default: 'Trail running, food photography' },
      ],
    },
    {
      title: 'Page',
      items: [
        paperOption(['a4', 'letter'], 'a4', 'Paper'),
        { key: 'size', label: 'Text size', type: 'range', min: 8, max: 12, step: 0.5, default: 10, unit: ' pt' },
        { key: 'lang', label: 'Section headings', type: 'segmented', options: [{ value: 'en', label: 'English' }, { value: 'hi', label: 'हिन्दी' }] },
      ],
    },
  ],
  render: resume,
});

// ---------------------------------------------------------------------------
// Letters
// ---------------------------------------------------------------------------
function letterFlow(v: V, w: number, o: Txt, t: Theme): Flow[] {
  const out: Flow[] = [];
  const add = (x: string, extra: Txt = {}, gap = 0) => {
    if (!x?.trim()) return;
    out.push(...flowText(x, w, { ...o, ...extra }));
    if (gap) out.push(space(gap));
  };
  add(fmtDate(v.date), {}, 6);
  add(v.to, {}, 6);
  if (v.subject?.trim()) add(v.subject, { b: true, c: t.m }, 5);
  for (const p of String(v.body ?? '').split(/\n\s*\n/)) add(p, {}, 3.6);
  out.push(space(3));
  add(v.closing, {}, 0);
  return out;
}
const dateItem: FormItem = { key: 'date', label: 'Date', type: 'date', default: isoToday() };

export function cover(v: V, c: RenderCtx) {
  const [W, H] = paperOf(v);
  const t = c.t;
  const contacts = [v.phone, v.email, v.city, v.link].filter((x: string) => x?.trim());
  const serif = c.tpl === 'classic';
  const o: Txt = { f: serif ? 'serif' : 'sans', z: (v.size || 11) + (serif ? 0.8 : 0), c: INK, lh: 1.5 };
  const left = c.tpl === 'side' ? 66 : 24;
  const right = c.tpl === 'side' ? 18 : 24;
  const w = W - left - right;
  const top = c.tpl === 'side' ? 24 : c.tpl === 'band' ? 54 : 50;
  const sig: Flow = {
    h: 22, keep: true,
    d: (s, x, y) => {
      if (c.img.sign) s.img(c.img.sign, x, y, 45, 14, { fit: 'contain', al: 'l' });
      s.text(v.name, x, y + (c.img.sign ? 19 : 12), { ...o, b: true, c: t.m });
    },
  };
  const p = paginate([...letterFlow(v, w, o, t), sig], top, 24, H - 20);
  return {
    w: W, h: H, file: safeName(v.name, 'cover-letter') + '-Cover-Letter',
    pages: p.map((pg, i) => (s: Surf) => {
      if (c.tpl === 'side') {
        s.rect(0, 0, 54, H, { fill: t.bg });
        s.rect(54, 0, 0.7, H, { fill: t.a });
        if (!i) {
          let y = s.para(v.name, 8, 22, 40, { b: true, z: wordFit(v.name, 40, { b: true, z: 20 }), c: t.m, lh: 1.15 });
          y = s.para(v.role, 8, y + 2, 40, { z: 10.5, c: shade(t.a, 0.2) });
          s.rect(8, y + 5, 14, 0.8, { fill: t.a });
          y += 11;
          for (const x of contacts) y = s.para(x, 8, y, 40, { z: 9, c: INK }) + 2.5;
        }
      } else if (c.tpl === 'band') {
        if (!i) {
          s.rect(0, 0, W, 40, { fill: t.m });
          s.rect(0, 40, W, 1.4, { fill: t.a });
          s.text(v.name, left, 19, { b: true, z: 25, c: on(t.m), max: w, two: true });
          s.text(v.role, left, 26, { z: 11.5, c: mix(on(t.m), t.a, 0.35), max: w });
          s.text(contacts.join('   |   '), left, 33.5, { z: 9, c: mix(on(t.m), t.m, 0.12), max: w });
        }
      } else if (!i) {
        s.text(v.name, W / 2, 23, { f: 'serif', b: true, z: 24, c: t.m, al: 'c', ls: 0.5, max: w, two: true });
        s.text(v.role, W / 2, 30, { f: 'serif', i: true, z: 12, c: MUTE, al: 'c', max: w });
        s.text(contacts.join('  |  '), W / 2, 36.5, { f: 'serif', z: 10, c: INK, al: 'c', max: w });
        s.line(left, 41, W - right, 41, t.a, 0.4);
      }
      drawFlow(s, pg, left);
    }),
  };
}
const coverBodies = {
  job: 'Dear Hiring Manager,\n\nI am writing to apply for the Marketing Manager role advertised on your website. For the past four years I have run paid search and email campaigns for retail brands, and in my current job I reduced the cost per order by 28% while growing monthly orders.\n\nWhat draws me to your team is the way you test ideas in public and share what you learn. I would bring the same habit: clear goals, small experiments and honest reporting.\n\nMy resume is attached. I would be glad to talk through how I could help with your plans for the coming year.',
  fresher: 'Dear Hiring Manager,\n\nI recently completed my BBA in Marketing and would like to apply for the trainee position in your team. During my degree I led a four-person project that raised 60% more donations for a local charity than the year before.\n\nI learn quickly, I write clearly, and I am comfortable with spreadsheets and basic design tools. I would welcome the chance to learn from your team while taking routine work off their hands.\n\nThank you for reading my application. I am available for an interview on any weekday.',
  change: 'Dear Hiring Manager,\n\nAfter six years in teaching I am moving into customer training, and your opening for a Training Specialist is a close match for what I do best: turning complicated topics into lessons people remember.\n\nIn my school I designed a digital skills course now used by 14 colleagues, and I ran evening workshops for parents. I would bring the same patience and structure to your customers.\n\nI would be happy to run a short sample session as part of the selection process.',
};
const coverTool = studio({
  id: 'cover-letter',
  themes: THEMES,
  templates: [{ id: 'classic', label: 'Classic' }, { id: 'band', label: 'Header band' }, { id: 'side', label: 'Side column' }],
  presets: {
    label: 'Start from an example',
    options: [
      { value: 'job', label: 'Experienced applicant', set: { body: coverBodies.job, subject: 'Application for Marketing Manager' } },
      { value: 'fresher', label: 'Fresher / first job', set: { body: coverBodies.fresher, subject: 'Application for Marketing Trainee' } },
      { value: 'change', label: 'Career change', set: { body: coverBodies.change, subject: 'Application for Training Specialist' } },
    ],
  },
  groups: [
    {
      title: 'Your details',
      items: [
        { key: 'name', label: 'Full name', type: 'text', default: 'Ananya Sharma' },
        { key: 'role', label: 'Job title', type: 'text', default: 'Digital Marketing Executive' },
        { key: 'phone', label: 'Phone', type: 'text', default: '+91 98765 43210' },
        { key: 'email', label: 'Email', type: 'text', default: 'ananya@example.com' },
        { key: 'city', label: 'City', type: 'text', default: 'Pune, India' },
        { key: 'link', label: 'Link', type: 'text' },
      ],
    },
    {
      title: 'Letter',
      items: [
        dateItem,
        { key: 'subject', label: 'Subject', type: 'text', width: 'lg', default: 'Application for Marketing Manager' },
        { key: 'to', label: 'Recipient', type: 'textarea', rows: 3, width: 'full', default: 'The Hiring Manager\nNorthwind Foods\nBengaluru' },
        { key: 'body', label: 'Letter (leave an empty line between paragraphs)', type: 'textarea', rows: 12, width: 'full', default: coverBodies.job },
        { key: 'closing', label: 'Closing', type: 'text', default: 'Yours sincerely,' },
        { image: 'sign', label: 'Signature image (optional)' },
      ],
    },
    { title: 'Page', items: [paperOption(['a4', 'letter'], 'a4', 'Paper'), { key: 'size', label: 'Text size', type: 'range', min: 9, max: 13, step: 0.5, default: 11, unit: ' pt' }] },
  ],
  render: cover,
});

function letterhead(v: V, c: RenderCtx) {
  const [W, H] = paperOf(v);
  const t = c.t;
  const M = 20;
  const bits = [v.phone, v.email, v.web].filter((x: string) => x?.trim());
  const logo = c.img.logo;
  const initials = String(v.company ?? '').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => [...x][0]).join('').toUpperCase();
  const mark = (s: Surf, x: number, y: number, z: number, bg: string) => {
    if (logo) return s.img(logo, x, y, z, z, { fit: 'contain' });
    if (!initials) return;
    s.rect(x, y, z, z, { fill: bg, r: z * 0.18 });
    s.text(initials, x + z / 2, y + z * 0.65, { b: true, z: (z * 0.42) / PT, c: on(bg), al: 'c', max: z * 0.8 });
  };
  const topY = c.tpl === 'centre' ? 58 : 50;
  const p = v.body?.trim() || v.withLetter ? paginate([...(v.withLetter ? letterFlow(v, W - 2 * M - (c.tpl === 'edge' ? 6 : 0), { z: 11, c: INK, lh: 1.5 }, t) : [])], topY, topY, H - 34) : [[]];
  return {
    w: W, h: H, file: safeName(v.company, 'letterhead') + '-Letterhead',
    pages: p.map((pg) => (s: Surf) => {
      const x = c.tpl === 'edge' ? M + 6 : M;
      if (c.tpl === 'wave') {
        s.path([['M', 0, 0], ['L', W, 0], ['L', W, 16], ['C', W * 0.72, 40, W * 0.4, 6, 0, 26], ['Z']], { fill: tint(t.a, 0.35) });
        s.path([['M', 0, 0], ['L', W, 0], ['L', W, 9], ['C', W * 0.7, 33, W * 0.42, 2, 0, 19], ['Z']], { fill: t.m });
        mark(s, x, 25, 16, t.m);
        s.text(v.company, x + 20, 32, { b: true, z: 18, c: t.m, max: 80, two: true });
        s.text(v.tagline, x + 20, 38, { z: 9.5, c: MUTE, max: 80 });
        [...bits, ...linesOf(v.address)].slice(0, 5).forEach((b, i) => s.text(b, W - M, 29 + i * 4.3, { z: 8.5, c: INK, al: 'r', max: 70 }));
        s.path([['M', 0, H], ['L', 0, H - 7], ['C', W * 0.3, H - 22, W * 0.65, H - 1, W, H - 13], ['L', W, H], ['Z']], { fill: t.m });
      } else if (c.tpl === 'centre') {
        mark(s, W / 2 - 8, 10, 16, t.m);
        s.text(v.company?.toUpperCase(), W / 2, 34, { f: 'serif', b: true, z: 19, c: t.m, al: 'c', ls: 0.8, max: W - 2 * M });
        s.text(v.tagline, W / 2, 39.5, { f: 'serif', i: true, z: 10.5, c: shade(t.a, 0.15), al: 'c', max: W - 2 * M });
        s.line(M, 45, W / 2 - 4, 45, t.a, 0.35);
        s.line(W / 2 + 4, 45, W - M, 45, t.a, 0.35);
        s.poly([[W / 2, 43.4], [W / 2 + 1.6, 45], [W / 2, 46.6], [W / 2 - 1.6, 45]], { fill: t.a });
        s.line(M, H - 24, W - M, H - 24, t.a, 0.35);
        s.text(linesOf(v.address).join(', '), W / 2, H - 18.5, { f: 'serif', z: 9.5, c: INK, al: 'c', max: W - 2 * M });
        s.text(bits.join('  |  '), W / 2, H - 13.5, { f: 'serif', z: 9.5, c: INK, al: 'c', max: W - 2 * M });
      } else if (c.tpl === 'edge') {
        s.rect(0, 0, 8, H, { fill: t.m });
        s.rect(8, 0, 1.2, H, { fill: t.a });
        s.text(v.company, x, 24, { b: true, z: 21, c: t.m, max: 110, two: true });
        s.text(v.tagline, x, 30.5, { z: 10, c: MUTE, max: 110 });
        mark(s, W - M - 18, 13, 18, t.m);
        s.line(x, H - 23, W - M, H - 23, tint(t.m, 0.75), 0.25);
        s.text([...linesOf(v.address)].join(', '), x, H - 17.5, { z: 8.5, c: MUTE, max: W - x - M });
        s.text(bits.join('   ·   '), x, H - 13, { z: 8.5, c: t.m, b: true, max: W - x - M });
      } else {
        mark(s, x, 13, 17, t.m);
        s.text(v.company, x + 21, 21, { b: true, z: 18, c: t.m, max: W - 2 * M - 21 });
        s.text(v.tagline, x + 21, 27, { z: 9.5, c: MUTE, max: W - 2 * M - 21 });
        s.rect(x, 36, W - 2 * M, 0.35, { fill: tint(t.m, 0.7) });
        s.rect(x, 35.7, 26, 1, { fill: t.a });
        s.rect(0, H - 17, W, 17, { fill: t.bg });
        const cols = [linesOf(v.address).join(', '), ...bits];
        const cw = (W - 2 * M) / Math.max(1, cols.length);
        cols.forEach((b, i) => s.para(b, x + i * cw, H - 13.5, cw - 4, { z: 8, c: t.m, lh: 1.25 }, 3));
      }
      drawFlow(s, pg, x);
    }),
  };
}
const letterheadTool = studio({
  id: 'letterhead',
  themes: THEMES,
  templates: [{ id: 'clean', label: 'Clean' }, { id: 'wave', label: 'Wave' }, { id: 'centre', label: 'Centred serif' }, { id: 'edge', label: 'Side edge' }],
  groups: [
    {
      title: 'Company',
      items: [
        { key: 'company', label: 'Name', type: 'text', default: 'Bluefern Interiors' },
        { key: 'tagline', label: 'Tagline', type: 'text', default: 'Homes made to be lived in' },
        { image: 'logo', label: 'Logo (optional, initials are used otherwise)' },
        { key: 'phone', label: 'Phone', type: 'text', default: '+91 98765 43210' },
        { key: 'email', label: 'Email', type: 'text', default: 'hello@bluefern.example' },
        { key: 'web', label: 'Website', type: 'text', default: 'www.bluefern.example' },
        { key: 'address', label: 'Address', type: 'textarea', rows: 2, width: 'full', default: '14 Lake Road, Koregaon Park\nPune 411001' },
      ],
    },
    {
      title: 'Letter text',
      items: [
        { key: 'withLetter', label: 'Print a letter on the letterhead', type: 'checkbox', default: false },
        { ...(dateItem as any), showIf: (v: V) => v.withLetter },
        { key: 'subject', label: 'Subject', type: 'text', width: 'lg', default: 'Quotation for living room work', showIf: (v) => v.withLetter },
        { key: 'to', label: 'Recipient', type: 'textarea', rows: 3, width: 'full', default: 'Mr R. Mehta\nBaner, Pune', showIf: (v) => v.withLetter },
        { key: 'body', label: 'Letter', type: 'textarea', rows: 8, width: 'full', default: 'Dear Mr Mehta,\n\nThank you for meeting us last week. As discussed, please find our quotation attached. The work can start within ten days of your approval.\n\nDo call me if you would like to change any part of the plan.', showIf: (v) => v.withLetter },
        { key: 'closing', label: 'Closing', type: 'textarea', rows: 2, width: 'full', default: 'With regards,\nBluefern Interiors', showIf: (v) => v.withLetter },
      ],
    },
    { title: 'Page', items: [paperOption(['a4', 'letter'], 'a4', 'Paper')] },
  ],
  render: letterhead,
});

// ---------------------------------------------------------------------------
// Meeting minutes
// ---------------------------------------------------------------------------
function tableFlow(head: string[], rows: string[][], cols: number[], t: Theme, o: Txt, grid: boolean): Flow[] {
  const pad = 2;
  const W = cols.reduce((a, b) => a + b, 0);
  const line = (cells: string[], header: boolean, idx: number): Flow => {
    const st: Txt = header ? { ...o, b: true, c: on(t.m), z: (o.z ?? 10) * 0.95 } : o;
    const H = Math.max(...cells.map((x, i) => wrap(x, cols[i] - 2 * pad, st).length), 1) * lineH(st) + 2 * pad;
    return {
      h: H, keep: header || undefined,
      d: (s, x, y) => {
        if (header) s.rect(x, y, W, H, { fill: t.m });
        else if (!grid && idx % 2) s.rect(x, y, W, H, { fill: t.bg });
        let cx = x;
        cells.forEach((q, i) => {
          s.para(q, cx + pad, y + pad, cols[i] - 2 * pad, st);
          if (grid) s.rect(cx, y, cols[i], H, { stroke: tint(t.m, 0.6), lw: 0.2 });
          cx += cols[i];
        });
        if (!grid) s.line(x, y + H, x + W, y + H, tint(t.m, 0.8), 0.2);
      },
    };
  };
  return [line(head, true, 0), ...rows.map((r, i) => line(r, false, i))];
}
function minutes(v: V, c: RenderCtx) {
  const [W, H] = paperOf(v);
  const t = c.t;
  const M = 19;
  const w = W - 2 * M;
  const formal = c.tpl === 'formal';
  const f: Font = formal ? 'serif' : 'sans';
  const o: Txt = { f, z: formal ? 11 : 10, c: INK, lh: 1.42 };
  const st: St = { f, z: formal ? 11 : 10, head: t.m, ink: INK, mute: MUTE, accent: t.a, sec: formal ? 'plain' : c.tpl === 'boxed' ? 'bar' : 'rule' };
  const has = (r: Record<string, string>) => Object.values(r).some((x) => x?.trim());
  const meta: [string, string][] = ([['Date', fmtDate(v.date, 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })], ['Time', v.time], ['Place', v.place], ['Chair', v.chair], ['Notes by', v.notes]] as [string, string][]).filter((x) => x[1]?.trim());
  const b: Flow[] = [];
  if (formal) {
    b.push(...flowText(`Minutes of the ${v.title} held${v.date ? ` on ${meta[0][1]}` : ''}${v.time ? ` at ${v.time}` : ''}${v.place ? `, ${v.place}` : ''}.${v.chair ? ` ${v.chair} was in the chair.` : ''}${v.notes ? ` Minutes were recorded by ${v.notes}.` : ''}`, w, o));
  } else {
    const cw = w / 2;
    for (let i = 0; i < meta.length; i += 2)
      b.push({
        h: 6.4,
        d: (s, x, y) => meta.slice(i, i + 2).forEach(([k, q], j) => {
          s.text(k, x + j * cw, y + 4.4, { ...o, c: MUTE, z: 9 });
          s.text(q, x + j * cw + 20, y + 4.4, { ...o, b: true, max: cw - 23 });
        }),
      });
  }
  const people = (title: string, x: string) => {
    if (linesOf(x).length) b.push(...section(title, w, st), ...flowText(linesOf(x).join(', '), w, o));
  };
  people('Present', v.present);
  people('Apologies', v.absent);
  const agenda = linesOf(v.agenda);
  if (agenda.length) b.push(...section('Agenda', w, st), ...agenda.flatMap((a, i) => flowText(`${i + 1}.  ${a}`, w, o)));
  const topics = (v.topics as Record<string, string>[]).filter(has);
  if (topics.length) {
    b.push(...section('Discussion', w, st));
    topics.forEach((x, i) => {
      b.push(...flowText(`${i + 1}. ${x.topic || 'Item'}`, w, { ...o, b: true, keep: true }));
      for (const l of linesOf(x.notes)) b.push(...flowText(l, w, { ...o, x: 5, bullet: t.a }));
      if (x.decision?.trim()) b.push(...flowText(`${formal ? 'Resolved' : 'Decision'}: ${x.decision}`, w, { ...o, x: 5, b: true, c: t.m }));
      b.push(space(2));
    });
  }
  const acts = (v.actions as Record<string, string>[]).filter(has);
  if (acts.length) b.push(...section('Action items', w, st), space(0.5), ...tableFlow(['#', 'Task', 'Owner', 'Due'], acts.map((a, i) => [String(i + 1), a.task ?? '', a.owner ?? '', a.due ?? '']), [9, w - 74, 38, 27], t, o, c.tpl !== 'clean'));
  if (v.next?.trim()) b.push(...section('Next meeting', w, st), ...flowText(v.next, w, o));
  if (v.sign) b.push({ h: 26, d: (s, x, y) => {
    for (const [i, q] of [[0, v.chair || 'Chair'], [1, v.notes || 'Secretary']] as [number, string][]) {
      const X = i ? x + w - 58 : x;
      s.line(X, y + 19, X + 58, y + 19, MUTE, 0.25);
      s.text(q, X, y + 23.5, { ...o, z: 9, c: MUTE, max: 58 });
    }
  } });
  const p = paginate(b, 46, 18, H - 18);
  return {
    w: W, h: H, file: safeName(v.title, 'meeting') + '-Minutes',
    pages: p.map((pg, i) => (s: Surf) => {
      if (!i) {
        if (c.tpl === 'boxed') {
          s.rect(0, 0, W, 37, { fill: t.m });
          s.text('MEETING MINUTES', M, 16, { z: 9.5, b: true, ls: 0.7, c: mix(on(t.m), t.a, 0.4) });
          s.text(v.title, M, 26, { z: 21, b: true, c: on(t.m), max: w });
          s.text(v.org, M, 32, { z: 10, c: mix(on(t.m), t.m, 0.2), max: w });
        } else if (formal) {
          s.text(v.org?.toUpperCase(), W / 2, 20, { f, b: true, z: 16, c: t.m, al: 'c', ls: 0.6, max: w });
          s.text('Minutes of Meeting', W / 2, 28, { f, i: true, z: 14, c: INK, al: 'c' });
          s.line(W / 2 - 22, 33, W / 2 + 22, 33, t.a, 0.5);
        } else {
          s.text(v.org, M, 17, { z: 10, c: shade(t.a, 0.15), b: true, max: w });
          s.text(v.title, M, 27, { z: 23, b: true, c: t.m, max: w });
          s.text('Meeting minutes', M, 34, { z: 11, c: MUTE });
        }
      }
      drawFlow(s, pg, M);
      s.text(`Page ${i + 1} of ${p.length}`, W - M, H - 9, { ...o, z: 8, c: MUTE, al: 'r' });
    }),
  };
}
const minutesTool = studio({
  id: 'minutes',
  themes: THEMES,
  templates: [{ id: 'clean', label: 'Clean' }, { id: 'boxed', label: 'Bold header' }, { id: 'formal', label: 'Formal / society' }],
  groups: [
    {
      title: 'Meeting',
      items: [
        { key: 'title', label: 'Meeting title', type: 'text', width: 'lg', default: 'Quarterly Planning Meeting' },
        { key: 'org', label: 'Organisation', type: 'text', default: 'Bluefern Retail' },
        dateItem,
        { key: 'time', label: 'Time', type: 'text', default: '11:00 am to 12:15 pm' },
        { key: 'place', label: 'Place or link', type: 'text', default: 'Board room, Pune office' },
        { key: 'chair', label: 'Chaired by', type: 'text', default: 'Meera Joshi' },
        { key: 'notes', label: 'Notes taken by', type: 'text', default: 'Rohan Das' },
        { key: 'present', label: 'Present (one per line)', type: 'textarea', rows: 4, width: 'full', default: 'Meera Joshi\nRohan Das\nAnanya Sharma\nImran Khan' },
        { key: 'absent', label: 'Apologies (one per line)', type: 'textarea', rows: 2, width: 'full', default: 'Leena Paul' },
        { key: 'agenda', label: 'Agenda (one per line)', type: 'textarea', rows: 3, width: 'full', default: 'Review of last quarter\nFestival campaign\nHiring' },
      ],
    },
    {
      title: 'Discussion',
      items: [{
        list: 'topics', label: 'Topics', add: 'Add topic',
        fields: [{ key: 'topic', label: 'Topic' }, { key: 'notes', label: 'Points discussed (one per line)', type: 'textarea' }, { key: 'decision', label: 'Decision' }],
        default: [
          { topic: 'Review of last quarter', notes: 'Sales grew 14% over the previous quarter\nReturns are still high in the footwear range', decision: 'Update the size guide before the next stock arrives' },
          { topic: 'Festival campaign', notes: 'Budget proposal of Rs 8 lakh presented\nStores asked for posters two weeks earlier than last year', decision: 'Budget approved' },
        ],
      }],
    },
    {
      title: 'Action items',
      items: [
        {
          list: 'actions', label: 'Who does what by when', add: 'Add action',
          fields: [{ key: 'task', label: 'Task' }, { key: 'owner', label: 'Owner', half: true }, { key: 'due', label: 'Due', half: true }],
          default: [{ task: 'Publish the new size guide', owner: 'Ananya', due: '15 Jan' }, { task: 'Send poster artwork to stores', owner: 'Imran', due: '20 Jan' }],
        },
        { key: 'next', label: 'Next meeting', type: 'text', width: 'full', default: 'First Monday of next month, 11:00 am, same place' },
        { key: 'sign', label: 'Add signature lines', type: 'checkbox', default: true },
        paperOption(['a4', 'letter'], 'a4', 'Paper'),
      ],
    },
  ],
  render: minutes,
});

const tools: Record<string, ToolMount> = {
  'resume-builder': resumeTool,
  'cover-letter-builder': coverTool,
  'letterhead-maker': letterheadTool,
  'meeting-minutes-maker': minutesTool,
};
export default tools;
