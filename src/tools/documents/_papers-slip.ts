/** Draws a salary slip in three looks, with labels in English, Hindi or both. */
import type { Doc } from './_docs-studio';
import { safeName } from './_docs-studio';
import { CanvasSurf, PT, deva, on, shade, tint, tw, wrap, type Surf, type Txt } from './_docs-draw';
import { rupeesInWords } from '../india/_words';
import { daysIn, type Person, type Slip } from './_papers-pay';

export type SlipLang = 'en' | 'hi' | 'both';
export interface Firm {
  company: string;
  address: string;
  logo?: HTMLImageElement;
  sign?: HTMLImageElement;
  /** "2026-11" */
  month: string;
  mode: string;
  paidOn: string;
  ref: string;
  end: string;
  employer: boolean;
  esiEmp: number;
}
const W: Record<string, [string, string]> = {
  title: ['Salary slip', 'वेतन पर्ची'], name: ['Name', 'नाम'], code: ['Employee no.', 'कर्मचारी संख्या'], post: ['Post', 'पद'], joined: ['Joined on', 'नियुक्ति'], uan: ['UAN', 'UAN'], esino: ['ESI no.', 'ESI संख्या'], pan: ['PAN', 'PAN'], acct: ['Bank account', 'बैंक खाता'],
  days: ['Days in month', 'महीने के दिन'], count: ['Days counted', 'गिने गए दिन'], paid: ['Days paid', 'वेतन के दिन'], lop: ['Days without pay', 'बिना वेतन के दिन'],
  earnings: ['Earnings', 'कमाई'], cuts: ['Deductions', 'कटौती'], full: ['Full month', 'पूरा महीना'], amount: ['Amount', 'राशि'],
  basic: ['Basic pay', 'मूल वेतन'], hra: ['House rent allowance', 'मकान किराया भत्ता'], conv: ['Conveyance', 'यात्रा भत्ता'], special: ['Special allowance', 'विशेष भत्ता'], ot: ['Overtime', 'ओवरटाइम'], bonus: ['Bonus', 'बोनस'],
  pf: ['Provident fund (PF)', 'भविष्य निधि (PF)'], esi: ['ESI', 'ESI'], pt: ['Professional tax', 'व्यवसाय कर'], tds: ['Income tax (TDS)', 'आयकर (TDS)'], adv: ['Advance', 'अग्रिम'], other: ['Other deduction', 'अन्य कटौती'], more: ['Other pay', 'अन्य भुगतान'], less: ['Other deduction', 'अन्य कटौती'],
  gross: ['Total earnings', 'कुल कमाई'], total: ['Total deductions', 'कुल कटौती'], net: ['Net pay', 'हाथ में वेतन'],
  employer: ['Paid by the employer in addition', 'नियोक्ता का अलग से योगदान'], paidBy: ['Paid by', 'भुगतान'], on: ['on', 'तारीख'],
  sign: ['Signature of the employer', 'नियोक्ता के हस्ताक्षर'], got: ['Signature of the employee', 'कर्मचारी के हस्ताक्षर'], auto: ['This slip was made on a computer and is not signed.', 'यह पर्ची कंप्यूटर से बनी है, इस पर हस्ताक्षर नहीं हैं।'],
  bank: ['Bank transfer', 'बैंक ट्रांसफ़र'], upi: ['UPI', 'UPI'], cash: ['Cash', 'नकद'], cheque: ['Cheque', 'चेक'],
};
const INK = '#1b1b21';
const GREY = '#60606b';
export const inr = (n: number) => n.toLocaleString('en-IN', Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dayNo = (n: number) => String(+n.toFixed(2));
const monthName = (m: string, hi: boolean) => {
  const x = /^(\d{4})-(\d{2})$/.exec(m ?? '');
  return x ? new Date(+x[1], +x[2] - 1, 1).toLocaleDateString(hi ? 'hi-IN-u-nu-latn' : 'en-GB', { month: 'long', year: 'numeric' }) : '';
};
const date = (iso: string) => /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '')?.slice(1).reverse().join('-') ?? '';

/**
 * Light Hindi letters on a dark ground. A transparent picture gets dark edges in many PDF viewers,
 * so the letters are drawn together with the ground.
 */
function onGround(s: Surf, t: string, x: number, y: number, o: Txt, ground: string) {
  let z = o.z ?? 10;
  if (o.max) z *= Math.min(1, o.max / Math.max(0.01, tw(t, o)));
  const p: Txt = { ...o, z, max: undefined, al: 'l' };
  const [w, up, h] = [tw(t, p) + 0.8, z * PT * 1.25, z * PT * 1.85];
  const k = Math.min(14, 2000 / w);
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * k);
  c.height = Math.ceil(h * k);
  const g = new CanvasSurf(c.getContext('2d')!, w, h, k);
  g.bg(ground);
  g.text(t, 0.4, up, p);
  s.img(c, (o.al === 'r' ? x - w + 0.4 : x - 0.4), y - up, w, h);
}

export function slipDoc(list: { p: Person; s: Slip }[], f: Firm, o: { look: string; lang: SlipLang; colour: string; paper: string; file: string }): Doc {
  const [PW, PH] = o.paper === 'half' ? [210, 148.5] : [210, 297];
  const t = (k: string) => (o.lang === 'en' ? W[k][0] : o.lang === 'hi' ? W[k][1] : W[k][0] === W[k][1] ? W[k][0] : `${W[k][0]} / ${W[k][1]}`);
  const month = o.lang === 'both' ? `${monthName(f.month, false)} / ${monthName(f.month, true)}` : monthName(f.month, o.lang === 'hi');
  const c = o.colour;

  const page = ({ p, s: d }: { p: Person; s: Slip }) => (s: Surf) => {
    const M = 14;
    const w = PW - 2 * M;
    const info: [string, string][] = [
      [t('name'), p.name], [t('code'), p.code ?? ''], [t('post'), p.post ?? ''], [t('joined'), p.joined ?? ''], [t('uan'), p.uan ?? ''], [t('esino'), p.esino ?? ''], [t('pan'), p.pan ?? ''], [t('acct'), p.acct ?? ''],
    ].filter((x) => x[1].trim()) as [string, string][];
    info.push([t(d.days === daysIn(f.month) ? 'days' : 'count'), dayNo(d.days)], [t('paid'), dayNo(d.paid)]);
    if (d.lop) info.push([t('lop'), dayNo(d.lop)]);
    const rows = Math.max(d.earn.length, d.cut.length, 3);
    const words = [o.lang !== 'hi' && rupeesInWords(d.net.toFixed(2)), o.lang !== 'en' && rupeesInWords(d.net.toFixed(2), { lang: 'hi' })].filter(Boolean) as string[];
    const extra = f.employer && (d.erPf || d.erEsi);
    const signed = f.end !== 'auto';

    // Everything is laid out at full size and then made smaller together if the page is short.
    const paint = (S: Surf | null, k: number): number => {
      const X = M;
      const tx = (v: string, x: number, y: number, e: Txt, ground?: string) => {
        const q = { c: INK, ...e, z: (e.z ?? 10) * k };
        if (S && ground && deva.test(v)) onGround(S, v, x, y, q, ground);
        else S?.text(v, x, y, q);
      };
      let y = 0;
      const band = o.look === 'band';
      const dark = band ? c : undefined;
      // ---- head
      if (o.look === 'classic') {
        y = 12;
        if (f.logo) S?.img(f.logo, X, y, 20 * k, 16 * k, { fit: 'contain', al: 'l' });
        tx(f.company, PW / 2, y + 6.5 * k, { b: true, z: 16, al: 'c', max: w - 46 * k });
        let ay = y + 12 * k;
        if (f.address.trim()) for (const l of wrap(f.address.replace(/\s*\n\s*/g, ', '), w - 46 * k, { z: 9 * k }).slice(0, 2)) tx(l, PW / 2, ay, { z: 9, c: GREY, al: 'c' }), (ay += 4.2 * k);
        y = Math.max(ay, y + 17 * k) + 1.5 * k;
        S?.rect(X, y, w, 8 * k, { fill: tint(c, 0.86), stroke: c, lw: 0.3 });
        tx(`${t('title')}: ${month}`, PW / 2, y + 5.6 * k, { b: true, z: 11.5, al: 'c', c: shade(c, 0.25), max: w - 6 });
        y += 8 * k;
      } else {
        const hh = 30 * k;
        if (band) S?.rect(0, 0, PW, hh, { fill: c });
        const ink = band ? on(c) : INK;
        const top = band ? 0 : 4;
        let tx0 = X;
        if (f.logo) {
          if (band) S?.rect(X, 6 * k, 18 * k, 18 * k, { fill: '#ffffff', r: 2 * k });
          S?.img(f.logo, X + 1 * k, 7 * k + top, 16 * k, 16 * k, { fit: 'contain', al: band ? 'c' : 'l' });
          tx0 = X + 22 * k;
        }
        const rightW = 66 * k;
        tx(f.company, tx0, top + 14 * k, { b: true, z: 16, c: band ? ink : c, max: PW - M - rightW - tx0 - 4 }, dark);
        if (f.address.trim()) wrap(f.address.replace(/\s*\n\s*/g, ', '), PW - M - rightW - tx0 - 4, { z: 9 * k }).slice(0, 2).forEach((l, i) => tx(l, tx0, top + (19.5 + i * 4.2) * k, { z: 9, c: band ? ink : GREY }, dark));
        tx(t('title'), PW - M, top + 13 * k, { b: true, z: 13, al: 'r', c: ink, max: rightW }, dark);
        tx(month, PW - M, top + 19.5 * k, { z: 10.5, al: 'r', c: ink, max: rightW }, dark);
        y = hh + top;
        if (!band) S?.rect(X, y - 1.5 * k, w, 0.6, { fill: c });
        y += 3 * k;
      }
      // ---- who
      const rh = 6.2 * k;
      const half = Math.ceil(info.length / 2);
      if (o.look === 'classic') S?.rect(X, y, w, half * rh + 3 * k, { stroke: '#9a9aa4', lw: 0.25 });
      info.forEach(([a, b], i) => {
        const x = X + (i < half ? 0 : w / 2) + (o.look === 'classic' ? 3 : 0);
        const yy = y + 1.5 * k + (i % half) * rh + 4.3 * k;
        const lw = o.lang === 'both' ? 0.52 : 0.4;
        tx(a, x, yy, { z: 9, c: GREY, max: (w / 2) * lw - 3 });
        tx(b, x + (w / 2) * lw, yy, { z: 10, b: i === 0, max: (w / 2) * (1 - lw) - 5 });
      });
      y += half * rh + 3 * k + (o.look === 'classic' ? 0 : 3 * k);
      // ---- earnings and deductions
      const lop = d.lop > 0;
      const eW = w * (lop ? 0.58 : 0.5);
      const col = { full: X + eW - 27 * k, eAmt: X + eW - 3, d: X + eW, dAmt: X + w - 3 };
      const head = 7.4 * k;
      const row = 6.6 * k;
      const fill = band ? tint(c, 0.86) : o.look === 'classic' ? '#f1f1f4' : '';
      if (fill) S?.rect(X, y, w, head, { fill });
      const h1: Txt = { b: true, z: 9.5, c: o.look === 'clean' ? c : INK };
      tx(t('earnings'), X + 3, y + 5.1 * k, { ...h1, max: eW - (lop ? 56 * k : 32 * k) });
      if (lop) tx(t('full'), col.full, y + 5.1 * k, { ...h1, al: 'r', max: 24 * k });
      tx(t('amount'), col.eAmt, y + 5.1 * k, { ...h1, al: 'r', max: 23 * k });
      tx(t('cuts'), col.d + 3, y + 5.1 * k, { ...h1, max: w - eW - 32 * k });
      tx(t('amount'), col.dAmt, y + 5.1 * k, { ...h1, al: 'r', max: 23 * k });
      const y0 = y;
      y += head;
      if (!fill) S?.line(X, y, X + w, y, c, 0.4);
      const put = (x: number, right: number, l: { key: string; name?: string; full: number; amt: number } | undefined, yy: number, room: number, withFull: boolean) => {
        if (!l) return;
        tx(l.name || t(l.key), x + 3, yy, { z: 9.8, max: room });
        if (withFull) tx(inr(l.full), col.full, yy, { z: 9.8, al: 'r', c: GREY });
        tx(inr(l.amt), right, yy, { z: 9.8, al: 'r' });
      };
      for (let i = 0; i < rows; i++) {
        const yy = y + 4.7 * k;
        put(X, col.eAmt, d.earn[i], yy, eW - (lop ? 54 * k : 30 * k), lop);
        put(col.d, col.dAmt, d.cut[i], yy, w - eW - 30 * k, false);
        y += row;
        if (o.look !== 'classic') S?.line(X, y, X + w, y, '#e4e4ea', 0.2);
      }
      if (o.look === 'classic') S?.line(X, y, X + w, y, '#9a9aa4', 0.25);
      const tot = 7.4 * k;
      if (fill) S?.rect(X, y, w, tot, { fill });
      tx(t('gross'), X + 3, y + 5.1 * k, { b: true, z: 10, max: eW - (lop ? 54 * k : 30 * k) });
      if (lop) tx(inr(d.fullGross), col.full, y + 5.1 * k, { z: 10, al: 'r', c: GREY });
      tx(inr(d.gross), col.eAmt, y + 5.1 * k, { b: true, z: 10, al: 'r' });
      tx(t('total'), col.d + 3, y + 5.1 * k, { b: true, z: 10, max: w - eW - 30 * k });
      tx(inr(d.deductions), col.dAmt, y + 5.1 * k, { b: true, z: 10, al: 'r' });
      y += tot;
      if (o.look === 'classic') {
        S?.rect(X, y0, w, y - y0, { stroke: '#9a9aa4', lw: 0.25 });
        S?.line(col.d, y0, col.d, y, '#9a9aa4', 0.25);
      } else S?.line(X, y, X + w, y, c, 0.4);
      y += o.look === 'classic' ? 0 : 4 * k;
      // ---- net pay
      const wl = words.flatMap((q) => wrap(q, w - 72 * k, { z: 9.5 * k }));
      const nh = Math.max(13 * k, (wl.length * 4.8 + 5.5) * k);
      if (o.look === 'clean') S?.rect(X, y, w, nh, { fill: tint(c, 0.9), r: 2.5 * k });
      else S?.rect(X, y, w, nh, band ? { fill: c } : { stroke: '#9a9aa4', lw: 0.25 });
      const nInk = band ? on(c) : INK;
      tx(t('net'), X + 3.5, y + 5.4 * k, { z: 9.5, c: nInk, max: 62 * k }, dark);
      tx(`Rs ${inr(d.net)}`, X + 3.5, y + 11 * k, { b: true, z: 15, c: nInk, max: 62 * k });
      wl.forEach((l, i) => tx(l, X + 69 * k, y + (nh - wl.length * 4.8 * k) / 2 + (i * 4.8 + 3.5) * k, { z: 9.5, c: nInk }, dark));
      y += nh + 6 * k;
      // ---- the rest
      if (extra) {
        const parts = [d.erPf && `PF Rs ${inr(d.erPf)}`, d.erEsi && `ESI Rs ${inr(d.erEsi)}`].filter(Boolean).join(', ');
        tx(`${t('employer')}: ${parts}`, X, y, { z: 9.2, c: GREY, max: w });
        y += 5.4 * k;
      }
      if (f.mode !== 'none' || f.paidOn) {
        const pay = [f.mode !== 'none' && t(f.mode), date(f.paidOn), f.ref.trim()].filter(Boolean).join(', ');
        tx(`${t('paidBy')}: ${pay}`, X, y, { z: 9.2, c: GREY, max: w });
        y += 5.4 * k;
      }
      if (signed) {
        y += 13 * k;
        if (f.sign) S?.img(f.sign, X + w - 55 * k, y - 13 * k, 50 * k, 12 * k, { fit: 'contain', al: 'r' });
        S?.line(X + w - 62 * k, y, X + w, y, GREY, 0.25);
        S?.line(X, y, X + 62 * k, y, GREY, 0.25);
        tx(t('got'), X, y + 4.6 * k, { z: 9, c: GREY, max: 62 * k });
        tx(t('sign'), X + w, y + 4.6 * k, { z: 9, c: GREY, al: 'r', max: 62 * k });
        y += 7 * k;
      } else {
        y += 4 * k;
        tx(t('auto'), PW / 2, y, { z: 8.6, c: GREY, al: 'c', max: w });
        y += 3 * k;
      }
      return y;
    };
    let k = 1;
    while (paint(null, k) > PH - 8 && k > 0.45) k -= 0.03;
    paint(s, k);
  };
  return { w: PW, h: PH, file: o.file, names: list.map((x, i) => `${safeName(x.p.name, `employee-${i + 1}`)}-${f.month || 'slip'}`), pages: list.map(page) };
}
/** The slip as text, for the Copy button. */
export function slipText(list: { p: Person; s: Slip }[], f: Firm, lang: SlipLang): string {
  const t = (k: string) => (lang === 'hi' ? W[k][1] : lang === 'en' || W[k][0] === W[k][1] ? W[k][0] : `${W[k][0]} / ${W[k][1]}`);
  const month = lang === 'both' ? `${monthName(f.month, false)} / ${monthName(f.month, true)}` : monthName(f.month, lang === 'hi');
  return list.map(({ p, s }) => [
    f.company, `${t('title')}: ${month}`, `${t('name')}: ${p.name}`, `${t('paid')}: ${dayNo(s.paid)} / ${dayNo(s.days)}`, '',
    ...s.earn.map((x) => `${x.name || t(x.key)}: ${inr(x.amt)}`), `${t('gross')}: ${inr(s.gross)}`, '', ...s.cut.map((x) => `${x.name || t(x.key)}: ${inr(x.amt)}`), `${t('total')}: ${inr(s.deductions)}`, '', `${t('net')}: Rs ${inr(s.net)}`, rupeesInWords(s.net.toFixed(2), { lang: lang === 'hi' ? 'hi' : 'en' }),
  ].join('\n')).join('\n\n');
}
