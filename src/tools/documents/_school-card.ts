/** Draws an ID card of 85.6 x 54 mm, lying or upright, in five looks, with its back side. */
import { CanvasSurf, lineH, on, qr, shade, tint, tw, wrap, type Surf, type Txt } from './_docs-draw';
import { onGround, noPhoto, photo, sampleFace } from './_school-draw';
import { className, showDate, type Kind, type Profile, type Student, type TextKey } from './_school-core';

export type CardLang = 'en' | 'hi';
export const CARD = { long: 85.6, short: 54 };
export const LOOKS = [{ id: 'band', label: 'Colour band' }, { id: 'curve', label: 'Curve' }, { id: 'side', label: 'Side strip' }, { id: 'corner', label: 'Corners' }, { id: 'plain', label: 'Little ink' }];
export interface CardStyle {
  look: string;
  upright: boolean;
  colour: string;
  lang: CardLang;
  code: 'none' | 'bar' | 'qr';
  fields: TextKey[];
  title: string;
  valid: string;
  rules: string;
  /** Address and phone of the student on the back. */
  home: boolean;
  signer: string;
}
export interface CardArt {
  logo?: HTMLImageElement;
  sign?: HTMLImageElement;
  photo?: HTMLImageElement;
  /** Number of the drawn face used in the sample; -1 = an empty place. */
  face: number;
  /** The bars of a Code 128, "1" = black. */
  bars?: string | null;
  qr?: { size: number; data: ArrayLike<number> } | null;
}
const W: Record<string, [string, string]> = {
  roll: ['Roll no.', 'रोल नं.'], adm: ['Adm. no.', 'प्रवेश सं.'], cls: ['Class', 'कक्षा'], father: ['Father', 'पिता'], mother: ['Mother', 'माता'], dob: ['Birth date', 'जन्म तिथि'], phone: ['Phone', 'फ़ोन'], blood: ['Blood group', 'ब्लड ग्रुप'], address: ['Address', 'पता'],
  t_adm: ['Emp. no.', 'कर्म. सं.'], t_cls: ['Post', 'पद'], t_sec: ['Department', 'विभाग'],
  photo: ['Photo', 'फ़ोटो'], valid: ['Valid until', 'मान्य'], session: ['Session', 'सत्र'], sign: ['Signature', 'हस्ताक्षर'],
  s: ['Student identity card', 'छात्र पहचान पत्र'], t: ['Staff identity card', 'कर्मचारी पहचान पत्र'],
  rules: ['Rules', 'नियम'], found: ['If found, please return to', 'मिलने पर कृपया यहाँ लौटाएँ'],
};
export const cardWord = (k: string, lang: CardLang) => W[k][lang === 'hi' ? 1 : 0];
export const defaultRules = (hi: boolean, kind: Kind) =>
  kind === 't'
    ? hi ? 'ड्यूटी के समय यह कार्ड पहनें।\nकार्ड किसी और को न दें।\nखो जाने पर कार्यालय को तुरंत बताएँ।\nनौकरी छोड़ने पर कार्ड लौटाएँ।' : 'Wear this card while on duty.\nDo not lend it to anyone.\nTell the office at once if it is lost.\nReturn it when you leave the job.'
    : hi ? 'यह कार्ड रोज़ स्कूल में पहनें।\nकार्ड किसी और को न दें।\nखो जाने पर कार्यालय को तुरंत बताएँ।\nस्कूल छोड़ने पर कार्ड लौटाएँ।' : 'Wear this card at school every day.\nDo not lend it to anyone.\nTell the office at once if it is lost.\nReturn it when you leave the school.';

interface Box { x: number; y: number; w: number; h: number }
interface Plan {
  paint(s: Surf): void;
  head: Box & { ink: string; ground: string; al: 'l' | 'c'; soft: string };
  title: Box & { ink: string; ground: string; al: 'l' | 'c' };
  photo: Box & { round?: number | 'circle'; ring?: string };
  body: Box & { al: 'l' | 'c' };
  foot: Box;
}
const INK = '#1b1b21';

function plan(look: string, up: boolean, c: string): Plan {
  const w = up ? CARD.short : CARD.long;
  const h = up ? CARD.long : CARD.short;
  const ink = on(c);
  const deep = shade(c, 0.28);
  // Colour on white must stay readable.
  const word = ink === '#ffffff' ? c : shade(c, 0.5);
  if (look === 'curve') {
    return up
      ? {
          paint: (s) => {
            s.bg('#ffffff');
            s.path([['M', -1, -1], ['L', w + 1, -1], ['L', w + 1, 27], ['C', w * 0.72, 37, w * 0.28, 37, -1, 27], ['Z']], { fill: tint(c, 0.55) });
            s.path([['M', -1, -1], ['L', w + 1, -1], ['L', w + 1, 24], ['C', w * 0.72, 34, w * 0.28, 34, -1, 24], ['Z']], { fill: c });
            s.rect(-1, h - 2.4, w + 2, 4, { fill: c });
          },
          head: { x: 3, y: 2.5, w: w - 6, h: 16.5, ink, ground: c, soft: ink, al: 'c' },
          photo: { x: w / 2 - 12, y: 20, w: 24, h: 24, round: 'circle', ring: '#ffffff' },
          title: { x: 3, y: 45, w: w - 6, h: 3.6, ink: word, ground: '#ffffff', al: 'c' },
          body: { x: 4, y: 49.2, w: w - 8, h: 21.3, al: 'c' },
          foot: { x: 4, y: 71.5, w: w - 8, h: 11 },
        }
      : {
          paint: (s) => {
            s.bg('#ffffff');
            s.path([['M', -1, -1], ['L', w + 1, -1], ['L', w + 1, 9], ['C', w * 0.68, 20.5, w * 0.36, 16, -1, 18], ['Z']], { fill: tint(c, 0.55) });
            s.path([['M', -1, -1], ['L', w + 1, -1], ['L', w + 1, 7.4], ['C', w * 0.68, 18.2, w * 0.36, 13.6, -1, 15.6], ['Z']], { fill: c });
            s.rect(-1, h - 1.6, w + 2, 3, { fill: c });
          },
          head: { x: 4, y: 1.5, w: w - 14, h: 11.2, ink, ground: c, soft: ink, al: 'l' },
          photo: { x: w - 27, y: 14.4, w: 22, h: 22, round: 'circle', ring: c },
          title: { x: 4, y: 18, w: 50, h: 3.6, ink: word, ground: '#ffffff', al: 'l' },
          body: { x: 4, y: 21.6, w: w - 34, h: 18.4, al: 'l' },
          foot: { x: 4, y: 40.6, w: w - 8, h: 11 },
        };
  }
  if (look === 'side') {
    return up
      ? {
          paint: (s) => {
            s.bg('#ffffff');
            s.rect(-1, -1, 12, h + 2, { fill: c });
            s.rect(11, -1, 0.9, h + 2, { fill: tint(c, 0.5) });
          },
          head: { x: 14, y: 2.5, w: w - 17, h: 15, ink: word, ground: '#ffffff', soft: '#55555f', al: 'l' },
          photo: { x: 14, y: 19, w: 22, h: 27, round: 1.4 },
          title: { x: 0, y: 0, w: 11, h, ink, ground: c, al: 'c' },
          body: { x: 14, y: 48, w: w - 17, h: 23, al: 'l' },
          foot: { x: 14, y: 72, w: w - 17, h: 11 },
        }
      : {
          paint: (s) => {
            s.bg('#ffffff');
            s.rect(-1, -1, 28.5, h + 2, { fill: c });
            s.rect(27.5, -1, 0.9, h + 2, { fill: tint(c, 0.5) });
          },
          head: { x: 31, y: 2.6, w: w - 34, h: 10.4, ink: word, ground: '#ffffff', soft: '#55555f', al: 'l' },
          photo: { x: 3.6, y: 5, w: 20.3, h: 25.4, round: 1.4 },
          title: { x: 1.8, y: 33.4, w: 24, h: 8, ink, ground: c, al: 'c' },
          body: { x: 31, y: 14.6, w: w - 34, h: 24.8, al: 'l' },
          foot: { x: 31, y: 40.4, w: w - 34, h: 11 },
        };
  }
  if (look === 'corner') {
    const paint = (s: Surf) => {
      s.bg('#ffffff');
      const k = up ? 1 : 0.9;
      s.poly([[w + 1, -1], [w + 1, 25 * k], [w - 25 * k, -1]], { fill: tint(c, 0.6) });
      s.poly([[w + 1, -1], [w + 1, 18 * k], [w - 18 * k, -1]], { fill: c });
      s.poly([[-1, h + 1], [-1, h - 17 * k], [17 * k, h + 1]], { fill: tint(c, 0.6) });
      s.poly([[-1, h + 1], [-1, h - 11 * k], [11 * k, h + 1]], { fill: c });
    };
    return up
      ? {
          paint,
          head: { x: 3.5, y: 3, w: w - 18, h: 16, ink: word, ground: '#ffffff', soft: '#55555f', al: 'l' },
          photo: { x: w / 2 - 11, y: 21, w: 22, h: 26, round: 2.4, ring: c },
          title: { x: 4, y: 48.4, w: w - 8, h: 3.4, ink: word, ground: '#ffffff', al: 'c' },
          body: { x: 5, y: 52, w: w - 10, h: 18.6, al: 'c' },
          foot: { x: 14, y: 72, w: w - 18, h: 11 },
        }
      : {
          paint,
          head: { x: 4, y: 2.6, w: w - 21, h: 10.8, ink: word, ground: '#ffffff', soft: '#55555f', al: 'l' },
          photo: { x: w - 25, y: 15, w: 20, h: 25, round: 2.4, ring: c },
          title: { x: 4, y: 14.4, w: 50, h: 3.6, ink: word, ground: '#ffffff', al: 'l' },
          body: { x: 4, y: 18.4, w: w - 32, h: 21.4, al: 'l' },
          foot: { x: 13, y: 41, w: w - 18, h: 10.6 },
        };
  }
  if (look === 'plain') {
    const paint = (s: Surf) => {
      s.bg('#ffffff');
      s.rect(1.4, 1.4, w - 2.8, h - 2.8, { stroke: c, lw: 0.45, r: 2 });
      if (up) s.line(4, 20.4, w - 4, 20.4, c, 0.3);
      else s.line(4, 14.6, w - 4, 14.6, c, 0.3);
    };
    return up
      ? {
          paint,
          head: { x: 3.6, y: 3, w: w - 7.2, h: 16.4, ink: word, ground: '#ffffff', soft: '#55555f', al: 'c' },
          title: { x: 4, y: 21.2, w: w - 8, h: 3.6, ink: INK, ground: '#ffffff', al: 'c' },
          photo: { x: w / 2 - 10.5, y: 25.6, w: 21, h: 25 },
          body: { x: 4, y: 51.6, w: w - 8, h: 19, al: 'c' },
          foot: { x: 4, y: 71.4, w: w - 8, h: 11 },
        }
      : {
          paint,
          head: { x: 4, y: 2.8, w: w - 8, h: 11, ink: word, ground: '#ffffff', soft: '#55555f', al: 'l' },
          photo: { x: 4, y: 16.2, w: 19, h: 23.8 },
          title: { x: 26, y: 15.6, w: w - 30, h: 3.6, ink: INK, ground: '#ffffff', al: 'l' },
          body: { x: 26, y: 19.4, w: w - 30, h: 20.6, al: 'l' },
          foot: { x: 4, y: 41, w: w - 8, h: 10.4 },
        };
  }
  return up
    ? {
        paint: (s) => {
          s.bg('#ffffff');
          s.rect(-1, -1, w + 2, 21, { fill: c });
          s.rect(-1, 20, w + 2, 0.9, { fill: tint(c, 0.5) });
          s.rect(-1, h - 2.2, w + 2, 4, { fill: c });
        },
        head: { x: 3, y: 1.8, w: w - 6, h: 16.8, ink, ground: c, soft: ink, al: 'c' },
        title: { x: 3, y: 21.8, w: w - 6, h: 3.6, ink: word, ground: '#ffffff', al: 'c' },
        photo: { x: w / 2 - 10.8, y: 26, w: 21.6, h: 25.2, round: 1.4, ring: tint(c, 0.4) },
        body: { x: 4, y: 52.2, w: w - 8, h: 18.8, al: 'c' },
        foot: { x: 4, y: 71.8, w: w - 8, h: 11 },
      }
    : {
        paint: (s) => {
          s.bg('#ffffff');
          s.rect(-1, -1, w + 2, 14.2, { fill: c });
          s.rect(-1, 13.2, w + 2, 0.8, { fill: tint(c, 0.5) });
          s.rect(-1, h - 1.6, w + 2, 3, { fill: deep });
        },
        head: { x: 4, y: 1.2, w: w - 8, h: 11, ink, ground: c, soft: ink, al: 'l' },
        title: { x: 27, y: 14.8, w: w - 31, h: 3.6, ink: word, ground: '#ffffff', al: 'l' },
        photo: { x: 4, y: 16, w: 19.6, h: 24, round: 1.4, ring: tint(c, 0.4) },
        body: { x: 27, y: 18.6, w: w - 31, h: 21.2, al: 'l' },
        foot: { x: 4, y: 40.8, w: w - 8, h: 11 },
      };
}

/** The largest size, down to a limit, at which the text needs no more than these lines. */
function lines(t: string, w: number, o: Txt, max: number, min: number): { L: string[]; z: number } {
  let z = o.z ?? 8;
  let L = wrap(t, w, { ...o, z });
  while ((L.length > max || L.some((l) => tw(l, { ...o, z }) > w)) && z > min) L = wrap(t, w, { ...o, z: (z -= 0.2) });
  return { L: L.length > max ? [...L.slice(0, max - 1), L.slice(max - 1).join(' ')] : L, z };
}

export function front(s: Surf, p: Student, f: Profile, st: CardStyle, art: CardArt) {
  const pl = plan(st.look, st.upright, st.colour);
  const word = (k: string) => cardWord(p.kind === 't' && `t_${k}` in W ? `t_${k}` : k, st.lang);
  pl.paint(s);

  // ---- school
  const H = pl.head;
  const centre = H.al === 'c';
  const stacked = centre && st.upright;
  const ls = art.logo ? (stacked ? Math.min(8, H.h * 0.48) : Math.min(H.h - 0.6, 11)) : 0;
  const tx = stacked || !ls ? H.x : H.x + ls + 2;
  const twid = stacked || !ls ? H.w : H.w - ls - 2;
  const room = stacked && ls ? H.h - ls - 0.6 : H.h;
  let nz = st.upright ? 10 : 12;
  let az = st.upright ? 5.6 : 6.4;
  // A narrow place gives the name of the school a third line.
  const most = twid < 34 ? 3 : 2;
  let name = lines(f.name, twid, { b: true, z: nz }, most, 5);
  // The phone number goes on a line of its own rather than being split.
  const contact = (z: number) => {
    const [a, b] = [f.address.replace(/\s*\n\s*/g, ', ').trim(), f.phone.trim()];
    const both = [a, b].filter(Boolean).join(', ');
    if (!a || !b || tw(both, { z }) <= twid) return lines(both, twid, { z }, 1, 4.2);
    const x = lines(a, twid, { z }, 2, 4.2);
    return { L: [...x.L, b], z: x.z };
  };
  let adr = contact(az);
  const high = () => name.L.length * lineH({ z: name.z, lh: 1.2 }) + adr.L.length * lineH({ z: adr.z, lh: 1.25 });
  while (high() > room && nz > 5) {
    name = lines(f.name, twid, { b: true, z: (nz -= 0.3) }, most, 5);
    adr = contact((az = Math.max(4.2, Math.min(az - 0.1, name.z * 0.85))));
  }
  let y = H.y + (stacked && ls ? ls + 0.6 : 0) + Math.max(0, (room - high()) / 2);
  if (art.logo) {
    const lx = stacked ? H.x + H.w / 2 - ls / 2 : H.x;
    const ly = stacked ? H.y : H.y + (H.h - ls) / 2;
    if (H.ground !== '#ffffff') s.rect(lx - 0.4, ly - 0.4, ls + 0.8, ls + 0.8, { fill: '#ffffff', r: 1.2 });
    s.img(art.logo, lx, ly, ls, ls, { fit: 'contain' });
  }
  const px = centre ? tx + twid / 2 : tx;
  const al = centre ? 'c' : 'l';
  for (const l of name.L) onGround(s, l, px, y + lineH({ z: name.z, lh: 1.2 }) * 0.8, { b: true, z: name.z, c: H.ink, al, max: twid }, H.ground), (y += lineH({ z: name.z, lh: 1.2 }));
  for (const l of adr.L) onGround(s, l, px, y + lineH({ z: adr.z, lh: 1.25 }) * 0.8, { z: adr.z, c: H.soft, al, max: twid }, H.ground), (y += lineH({ z: adr.z, lh: 1.25 }));

  // ---- title
  const T = pl.title;
  const title = (st.title.trim() || word(p.kind)) + (f.session.trim() ? ` ${f.session.trim()}` : '');
  if (st.look === 'side' && st.upright) {
    // Along the strip, read from the bottom to the top.
    const o: Txt = { b: true, z: 11, c: T.ink };
    const z = 11 * Math.min(1, 74 / tw(title, o));
    const w = tw(title, { ...o, z });
    const c = document.createElement('canvas');
    const k = 14;
    c.width = Math.ceil(9 * k);
    c.height = Math.ceil((w + 2) * k);
    const g = c.getContext('2d')!;
    const q = new CanvasSurf(g, 9, w + 2, k);
    q.bg(T.ground);
    q.text(title, 6, w + 1, { ...o, z, ang: 90 });
    s.img(c, 1, (s.h - w) / 2 - 1, 9, w + 2);
  } else if (st.look === 'side') {
    const t = lines(title, T.w, { b: true, z: 8 }, 3, 5);
    t.L.forEach((l, i) => onGround(s, l, T.x + T.w / 2, T.y + (i + 0.8) * lineH({ z: t.z, lh: 1.25 }), { b: true, z: t.z, c: T.ink, al: 'c', max: T.w }, T.ground));
  } else s.text(title, T.al === 'c' ? T.x + T.w / 2 : T.x, T.y + 2.7, { b: true, z: 6.6, c: T.ink, al: T.al, max: T.w });

  // ---- photo
  const P = pl.photo;
  const im = art.photo ?? (art.face >= 0 ? sampleFace(art.face) : undefined);
  if (P.ring) {
    if (P.round === 'circle') s.circle(P.x + P.w / 2, P.y + P.h / 2, P.w / 2 + 0.8, { fill: P.ring });
    else s.rect(P.x - 0.5, P.y - 0.5, P.w + 1, P.h + 1, { fill: P.ring, r: (typeof P.round === 'number' ? P.round : 0) + 0.4 });
  }
  if (im) photo(s, im, p.crop, P.x, P.y, P.w, P.h, P.round);
  else if (P.round === 'circle') {
    s.circle(P.x + P.w / 2, P.y + P.h / 2, P.w / 2, { fill: '#ffffff', stroke: tint(st.colour, 0.45), lw: 0.2, dash: [1, 0.8] });
    s.text(word('photo'), P.x + P.w / 2, P.y + P.h / 2 + 0.8, { z: 7, al: 'c', c: '#8a8a94' });
  } else noPhoto(s, P.x, P.y, P.w, P.h, word('photo'), st.colour);

  // ---- name and details
  const B = pl.body;
  const rows: [string, string, number][] = [];
  for (const k of st.fields) {
    const v = k === 'cls' && p.kind === 's' ? className(p) : k === 'dob' ? showDate(p.dob) : p[k];
    if (k !== 'name' && !(k === 'sec' && p.kind === 's') && v.trim()) rows.push([word(k), v.trim(), k === 'address' ? 2 : 1]);
  }
  let k = 1;
  const measure = () => {
    const o: Txt = { b: true, z: 10.5 * k };
    const n = tw(p.name, { ...o, z: 8.4 * k }) <= B.w ? lines(p.name, B.w, o, 1, 8.3 * k) : lines(p.name, B.w, { ...o, z: 9 * k }, 2, 6.5 * k);
    const z = 7.2 * k;
    const lab = Math.min(B.w * 0.42, Math.max(0, ...rows.map((r) => tw(r[0], { z })))) + 1.6;
    const vals = rows.map((r) => lines(r[1], B.w - lab, { z, b: true }, r[2], r[2] > 1 ? 5.4 * k : 4.6 * k));
    const lh = lineH({ z, lh: 1.32 });
    return { n, z, lab, vals, lh, h: n.L.length * lineH({ z: n.z, lh: 1.22 }) + 0.8 * k + vals.reduce((a, v) => a + v.L.length, 0) * lh };
  };
  let m = measure();
  while (m.h > B.h && k > 0.5) (k -= 0.02), (m = measure());
  y = B.y;
  const nlh = lineH({ z: m.n.z, lh: 1.22 });
  for (const l of m.n.L) s.text(l, B.al === 'c' ? B.x + B.w / 2 : B.x, y + nlh * 0.8, { b: true, z: m.n.z, c: INK, al: B.al, max: B.w }), (y += nlh);
  y += 0.8 * k;
  // With a centred name, the details stand as a block in the middle.
  const wide = m.lab + Math.max(0, ...m.vals.map((v) => Math.max(...v.L.map((l) => tw(l, { z: v.z, b: true })))));
  const x0 = B.al === 'c' ? B.x + Math.max(0, (B.w - wide) / 2) : B.x;
  rows.forEach((r, i) => {
    s.text(r[0], x0, y + m.lh * 0.76, { z: m.z, c: '#5c5c67', max: m.lab - 1.2 });
    for (const l of m.vals[i].L) s.text(l, x0 + m.lab, y + m.lh * 0.76, { z: m.vals[i].z, b: true, c: INK, max: B.w - m.lab }), (y += m.lh);
  });

  // ---- code and signature
  const F = pl.foot;
  const sw = st.upright ? 15 : 24;
  const qs = Math.min(F.h, 11);
  if (st.code === 'bar' && art.bars) {
    const bw = barWidth(st);
    s.rect(F.x, F.y, bw, F.h, { fill: '#ffffff' });
    const u = bw / (art.bars.length + 20);
    for (const r of art.bars.matchAll(/1+/g)) s.rect(F.x + (10 + r.index!) * u, F.y + 0.6, r[0].length * u, F.h - 3.6, { fill: '#000000' });
    s.text(p.adm || p.roll, F.x + bw / 2, F.y + F.h - 0.8, { z: 5.4, al: 'c', c: INK, max: bw });
  } else if (st.code === 'qr' && art.qr) qr(s, art.qr, F.x, F.y + (F.h - qs) / 2, qs);
  const sx = F.x + F.w - sw;
  if (art.sign) s.img(art.sign, sx, F.y + 0.6, sw, F.h - 4.2, { fit: 'contain' });
  s.line(sx, F.y + F.h - 3.2, sx + sw, F.y + F.h - 3.2, '#8a8a94', 0.15);
  s.text(st.signer.trim() || word('sign'), sx + sw / 2, F.y + F.h - 0.8, { z: 5.4, al: 'c', c: '#44444e', max: sw });
}
/** Room for the bars, quiet zones included. */
export const barWidth = (st: Pick<CardStyle, 'look' | 'upright'>) => {
  const F = plan(st.look, st.upright, '#000000').foot;
  return F.w - (st.upright ? 15 : 24) - 1.5;
};

export function back(s: Surf, p: Student, f: Profile, st: CardStyle) {
  const { w, h } = s;
  const c = st.colour;
  const word = (k: string) => cardWord(k, st.lang);
  const ink = on(c);
  s.bg('#ffffff');
  const M = 4;
  const bh = st.look === 'plain' ? 0 : st.upright ? 3 : 2.4;
  if (bh) {
    s.rect(-1, -1, w + 2, bh + 1, { fill: c });
    s.rect(-1, h - bh, w + 2, bh + 1, { fill: c });
  } else s.rect(1.4, 1.4, w - 2.8, h - 2.8, { stroke: c, lw: 0.45, r: 2 });
  const own = st.home ? ([[word('phone'), p.phone], [word('address'), p.address], [word('blood'), st.fields.includes('blood') ? '' : p.blood]].filter((r) => r[1].trim()) as [string, string][]) : [];
  const rules = st.rules.split('\n').map((x) => x.trim()).filter(Boolean);
  const head: Txt = { b: true, z: 7, c: ink === '#ffffff' ? c : shade(c, 0.5) };
  const run = (S: Surf | null, k: number): number => {
    let y = Math.max(bh, 2.4) + 1.6;
    const put = (t: string, x: number, o: Txt, wid = w - M - x) => {
      const q = { ...o, z: (o.z ?? 6.6) * k, lh: 1.32 };
      for (const l of wrap(t, wid, q)) S?.text(l, o.al === 'c' ? x + wid / 2 : x, y + lineH(q) * 0.76, q), (y += lineH(q));
    };
    for (const [a, b] of own) {
      const lw = Math.max(...own.map((r) => tw(r[0], { z: 6.6 * k }))) + 1.6;
      S?.text(a, M, y + lineH({ z: 6.6 * k, lh: 1.32 }) * 0.76, { z: 6.6 * k, c: '#5c5c67' });
      put(b, M + lw, { b: true, c: INK });
    }
    if (own.length) y += 1.4 * k;
    if (rules.length) {
      put(word('rules'), M, head);
      rules.forEach((r, i) => {
        S?.text(`${i + 1}.`, M, y + lineH({ z: 6.6 * k, lh: 1.32 }) * 0.76, { z: 6.6 * k, c: INK });
        put(r, M + 3.4 * k, { c: INK });
      });
      y += 1.4 * k;
    }
    put(word('found') + ':', M, head);
    put(f.name, M, { b: true, c: INK });
    if (f.address.trim()) put(f.address.replace(/\s*\n\s*/g, ', '), M, { c: INK });
    if (f.phone.trim()) put(`${word('phone')}: ${f.phone}`, M, { c: INK });
    if (f.web.trim()) put(f.web, M, { c: INK });
    if (st.valid.trim()) {
      y += 1.2 * k;
      put(st.lang === 'hi' ? `${showDate(st.valid.trim())} तक ${word('valid')}` : `${word('valid')} ${showDate(st.valid.trim())}`, M, { b: true, c: INK });
    }
    return y;
  };
  let k = 1.12;
  while (run(null, k) > h - Math.max(bh, 2.4) - 1.2 && k > 0.5) k -= 0.02;
  run(s, k);
}
