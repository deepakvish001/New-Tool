import type { ToolMount } from '../types';
import { sheetTool, page, txt, ln, rc, wrapText, fitSize, textWidth, header, rng, A4, SANS, HINDI, xml, INK, type Page } from './_study-sheet';
import { lines } from './_study-ui';

const FONTS = [{ value: 'plain', label: 'Plain letters' }, { value: 'round', label: 'Friendly rounded' }, { value: 'cursive', label: 'Joined (cursive)' }];
const FAMILY: Record<string, string> = { plain: SANS, round: "'Comic Sans MS', 'Comic Neue', 'Chalkboard SE', 'Marker Felt', Arial, sans-serif", cursive: "'Segoe Script', 'Snell Roundhand', 'Brush Script MT', 'Apple Chancery', cursive" };
const isHindi = (s: string) => /[\u0900-\u097f]/.test(s);
const fontFor = (s: string, f: string) => (isHindi(s) ? HINDI : FAMILY[f] ?? SANS);
const STYLES = [{ value: 'dotted', label: 'Dotted' }, { value: 'light', label: 'Light grey' }, { value: 'outline', label: 'Outline' }];
let mc: CanvasRenderingContext2D | null = null;
function metrics(sample: string, size: number, font: string) {
  mc ??= document.createElement('canvas').getContext('2d');
  if (!mc) return { up: size * 0.7, down: size * 0.2 };
  mc.font = `${size}px ${font}`;
  const m = mc.measureText(sample);
  return { up: m.actualBoundingBoxAscent || size * 0.7, down: m.actualBoundingBoxDescent || 0 };
}
function trace(x: number, y: number, s: string, size: number, font: string, style: string, anchor: 'start' | 'middle' = 'start') {
  const base = `<text xml:space="preserve" x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="${xml(font)}" font-size="${size}" text-anchor="${anchor}"`;
  const w = Math.max(1.2, size / 40);
  if (style === 'solid') return `${base} fill="${INK}">${xml(s)}</text>`;
  if (style === 'light') return `${base} fill="#cfcfd8">${xml(s)}</text>`;
  if (style === 'outline') return `${base} fill="#fff" stroke="#9a9aa6" stroke-width="${w.toFixed(2)}">${xml(s)}</text>`;
  return `${base} fill="#f4f4f7" stroke="#6a6a7c" stroke-width="${w.toFixed(2)}" stroke-linecap="round" stroke-dasharray="0.1 ${(w * 2.4).toFixed(2)}">${xml(s)}</text>`;
}
/** Writing guide lines around a baseline. */
function guides(x1: number, x2: number, base: number, size: number, font: string, hindi: boolean) {
  if (hindi) {
    const { up } = metrics('क', size, font);
    return ln(x1, base - up, x2, base - up, '#e88', 1.2) + ln(x1, base, x2, base, '#8ab4e8', 1.2) + ln(x1, base - up * 1.45, x2, base - up * 1.45, '#ddd', 0.8) + ln(x1, base + up * 0.45, x2, base + up * 0.45, '#ddd', 0.8);
  }
  const cap = metrics('H', size, font).up, ex = metrics('x', size, font).up, d = metrics('p', size, font).down;
  return ln(x1, base - cap, x2, base - cap, '#8ab4e8', 1) + ln(x1, base - ex, x2, base - ex, '#b9b9c6', 0.9, '6 5') + ln(x1, base, x2, base, '#e88', 1.2) + ln(x1, base + d, x2, base + d, '#c9d9ee', 0.8);
}

const handwriting = sheetTool({
  filename: 'handwriting-worksheet',
  options: [
    { key: 'text', label: 'Text to trace, one line per row', type: 'textarea', rows: 6, default: 'My name is Maya.\nI like to read books.\nThe quick brown fox jumps\nover the lazy dog.\nमेरा नाम माया है।\nकमल का फूल' },
    { key: 'title', label: 'Title', type: 'text', default: 'Handwriting practice' },
    { key: 'size', label: 'Letter size', type: 'range', min: 24, max: 90, default: 44, unit: 'px' },
    { key: 'style', label: 'Tracing style', type: 'select', options: STYLES, default: 'dotted' },
    { key: 'font', label: 'Letter style', type: 'select', options: FONTS, default: 'plain', hint: 'Uses fonts on your device. Hindi always uses a Devanagari font.' },
    { key: 'model', label: 'First row in solid letters', type: 'checkbox', default: false },
    { key: 'rep', label: 'Tracing rows per line', type: 'range', min: 1, max: 8, default: 1 },
    { key: 'blank', label: 'Empty rows after each line', type: 'range', min: 0, max: 5, default: 1 },
    { key: 'rule', label: 'Show guide lines', type: 'checkbox', default: true },
  ],
  build: (o) => {
    const src = lines(o.text).slice(0, 200);
    if (!src.length) throw new Error('Type some text to trace.');
    const pages: Page[] = [], size = o.size, gap = size * 1.75;
    let s = header(o.title), y = 130 + size * 1.1;
    const row = (t: string, style: string, hin: boolean) => {
      if (y > 1085 - size * 0.3) { pages.push(page(s)); s = ''; y = 40 + size * 1.2; }
      const f = fontFor(hin ? 'क' : 'a', o.font);
      if (o.rule) s += guides(50, A4.w - 50, y, size, f, hin);
      if (t) s += trace(56, y, t, size, f, style);
      y += gap;
    };
    for (const l of src) {
      const hin = isHindi(l), f = fontFor(l, o.font);
      for (const w of wrapText(l, A4.w - 115, size, 400, f)) {
        for (let i = 0; i < o.rep; i++) row(w, o.model && i === 0 ? 'solid' : o.style, hin);
        for (let i = 0; i < o.blank; i++) row('', '', hin);
      }
    }
    pages.push(page(s));
    return { pages, stats: [{ label: 'Pages', value: pages.length }] };
  },
});

const WORDS: Record<string, string> = Object.fromEntries('Apple Ball Cat Dog Egg Fish Goat Hat Igloo Jug Kite Lion Moon Nest Orange Parrot Queen Rabbit Sun Tree Umbrella Van Water Xylophone Yak Zebra'.split(' ').map((w) => [w[0], w]));
const HWORDS: Record<string, string> = { अ: 'अनार', आ: 'आम', इ: 'इमली', ई: 'ईख', उ: 'उल्लू', ऊ: 'ऊन', ऋ: 'ऋषि', ए: 'एड़ी', ऐ: 'ऐनक', ओ: 'ओखली', औ: 'औरत', अं: 'अंगूर', क: 'कमल', ख: 'खरगोश', ग: 'गमला', घ: 'घर', च: 'चम्मच', छ: 'छाता', ज: 'जहाज', झ: 'झंडा', ट: 'टमाटर', ठ: 'ठेला', ड: 'डमरू', ढ: 'ढोलक', त: 'तरबूज', थ: 'थैला', द: 'दरवाजा', ध: 'धनुष', न: 'नल', प: 'पतंग', फ: 'फल', ब: 'बतख', भ: 'भालू', म: 'मछली', य: 'यज्ञ', र: 'रथ', ल: 'लट्टू', व: 'वन', श: 'शलजम', ष: 'षट्कोण', स: 'सेब', ह: 'हाथी', क्ष: 'क्षत्रिय', त्र: 'त्रिशूल', ज्ञ: 'ज्ञानी' };
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const SETS: Record<string, string[]> = {
  upper: AZ, lower: AZ.map((x) => x.toLowerCase()), both: AZ.map((x) => x + x.toLowerCase()), num: [...Array(10).keys()].map(String).concat('10'),
  hv: 'अ आ इ ई उ ऊ ऋ ए ऐ ओ औ अं अः'.split(' '), hc: 'क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह क्ष त्र ज्ञ'.split(' '),
};
const NUMW = 'Zero One Two Three Four Five Six Seven Eight Nine Ten'.split(' ');
const alphabet = sheetTool({
  filename: 'alphabet-tracing',
  options: [
    { key: 'set', label: 'Letters', type: 'select', default: 'both', options: [{ value: 'both', label: 'Aa to Zz' }, { value: 'upper', label: 'Capital A to Z' }, { value: 'lower', label: 'Small a to z' }, { value: 'num', label: 'Numbers 0 to 10' }, { value: 'hv', label: 'Hindi vowels (स्वर)' }, { value: 'hc', label: 'Hindi consonants (व्यंजन)' }, { value: 'own', label: 'My own letters' }] },
    { key: 'own', label: 'Letters, separated by spaces', type: 'text', default: 'A B C', showIf: (v) => v.set === 'own' },
    { key: 'layout', label: 'Layout', type: 'segmented', default: 'rows', options: [{ value: 'rows', label: 'One row each' }, { value: 'big', label: 'One page each' }] },
    { key: 'style', label: 'Tracing style', type: 'select', options: STYLES, default: 'dotted' },
    { key: 'font', label: 'Letter style', type: 'select', options: FONTS.slice(0, 2), default: 'plain' },
    { key: 'word', label: 'Show an example word', type: 'checkbox', default: true },
    { key: 'free', label: 'Leave the last spaces empty', type: 'checkbox', default: true },
  ],
  build: (o) => {
    const set = o.set === 'own' ? String(o.own).trim().split(/\s+/).filter(Boolean).slice(0, 60) : SETS[o.set];
    if (!set.length) throw new Error('Type at least one letter.');
    const pages: Page[] = [];
    const word = (c: string) => (/^\d+$/.test(c) ? NUMW[+c] ?? '' : HWORDS[c] ?? WORDS[c[0]?.toUpperCase()] ?? '');
    const line = (c: string, y: number, size: number, model: boolean) => {
      const f = fontFor(c, o.font), hin = isHindi(c), step = Math.max(textWidth(c, size, 400, f) + size * 0.45, size * 1.05), n = Math.max(1, Math.floor((A4.w - 100) / step));
      let s = guides(50, A4.w - 50, y, size, f, hin);
      for (let i = 0; i < n; i++) { if (o.free && i >= Math.ceil(n * 0.7) && n > 2) break; s += trace(50 + step * (i + 0.5), y, c, size, f, model && !i ? 'solid' : o.style, 'middle'); }
      return s;
    };
    if (o.layout === 'big') {
      for (const c of set) {
        const f = fontFor(c, o.font), w = o.word ? word(c) : '';
        let s = header('Trace and write', A4.w), big = fitSize(c, 560, 300, 400, f);
        s += trace(A4.w / 2, 430, c, big, f, o.style, 'middle');
        if (w) { const wf = fontFor(w, o.font); s += trace(A4.w / 2, 560, w, 54, wf, 'solid', 'middle'); }
        for (let i = 0; i < 4; i++) s += line(c, 690 + i * 115, 62, i === 0);
        pages.push(page(s));
      }
    } else {
      const per = 8;
      for (let i = 0; i < set.length; i += per) {
        let s = header('Trace the letters', A4.w);
        set.slice(i, i + per).forEach((c, k) => {
          const y = 205 + k * 118, w = o.word ? word(c) : '';
          s += line(c, y, 56, true);
          if (w) s += txt(A4.w - 50, y + 32, w, { size: 13, anchor: 'end', fill: '#777', font: fontFor(w, o.font) });
        });
        pages.push(page(s));
      }
    }
    return { pages, stats: [{ label: 'Letters', value: set.length }, { label: 'Pages', value: pages.length }] };
  },
});

const bingo = sheetTool({
  filename: 'bingo-cards',
  regenerate: 'New cards',
  options: [
    { key: 'type', label: 'Game', type: 'select', default: '75', options: [{ value: '75', label: 'Bingo 1 to 75 (5 × 5)' }, { value: '90', label: 'Tambola / Housie 1 to 90' }, { value: 'words', label: 'My own words' }] },
    { key: 'title', label: 'Title', type: 'text', default: 'Bingo night' },
    { key: 'words', label: 'Words, one per line', type: 'textarea', rows: 8, showIf: (v) => v.type === 'words', default: 'Apple\nMango\nBanana\nGrapes\nOrange\nPapaya\nGuava\nKiwi\nPeach\nPear\nPlum\nCherry\nLemon\nMelon\nFig\nDate\nLychee\nPineapple\nCoconut\nBerry\nApricot\nLime\nOlive\nPomegranate\nJackfruit\nStrawberry\nBlueberry\nRaspberry' },
    { key: 'grid', label: 'Card size', type: 'select', default: '5', options: [{ value: '3', label: '3 × 3' }, { value: '4', label: '4 × 4' }, { value: '5', label: '5 × 5' }], showIf: (v) => v.type === 'words' },
    { key: 'free', label: 'Free space in the middle', type: 'checkbox', default: true, showIf: (v) => v.type === '75' || (v.type === 'words' && v.grid !== '4') },
    { key: 'n', label: 'Number of cards', type: 'number', default: 8, min: 1, max: 100, step: 1 },
    { key: 'per', label: 'Cards per page', type: 'select', default: '2', options: ['1', '2', '4', '6'] },
    { key: 'call', label: "Add a caller's sheet", type: 'checkbox', default: true },
  ],
  build: (o, seed) => {
    if (!Number.isInteger(o.n) || o.n < 1 || o.n > 100) throw new Error('Choose between 1 and 100 cards.');
    const R = rng(seed), rowsN = o.type === '90' ? 3 : o.type === '75' ? 5 : +o.grid, colsN = o.type === '90' ? 9 : rowsN;
    const pool = [...new Set(lines(o.words))], free = o.free && o.type !== '90' && rowsN % 2 === 1, need = rowsN * colsN - (free ? 1 : 0);
    if (o.type === 'words' && pool.length < need) throw new Error(`This card needs at least ${need} different words. You have ${pool.length}.`);
    const nums = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i));
    const mk = (): string[][] => {
      const g: string[][] = Array.from({ length: rowsN }, () => Array(colsN).fill(''));
      if (o.type === '75') for (let c = 0; c < 5; c++) R.shuffle(nums(c * 15 + 1, c * 15 + 15)).slice(0, 5).forEach((v, r) => (g[r][c] = v));
      else if (o.type === '90') {
        const cnt = Array(9).fill(1); for (let k = 0; k < 6;) { const c = R.int(9); if (cnt[c] < 3) { cnt[c]++; k++; } }
        const cap = [5, 5, 5];
        for (const c of R.shuffle([...cnt.keys()]).sort((a, b) => cnt[b] - cnt[a])) {
          const rs = R.shuffle([0, 1, 2]).sort((a, b) => cap[b] - cap[a]).slice(0, cnt[c]).sort((a, b) => a - b);
          const v = R.shuffle(nums(c ? c * 10 : 1, c === 8 ? 90 : c * 10 + 9)).slice(0, cnt[c]).sort((a, b) => +a - +b);
          rs.forEach((r, i) => { g[r][c] = v[i]; cap[r]--; });
        }
      } else { const w = R.shuffle(pool); let k = 0; for (let r = 0; r < rowsN; r++) for (let c = 0; c < colsN; c++) if (!(free && r === (rowsN - 1) / 2 && c === r)) g[r][c] = w[k++]; }
      if (free) g[(rowsN - 1) / 2][(colsN - 1) / 2] = 'FREE';
      return g;
    };
    const cards: string[][][] = [], seen = new Set<string>();
    for (let t = 0; cards.length < o.n && t < o.n * 50; t++) { const g = mk(), k = g.join('|'); if (!seen.has(k)) { seen.add(k); cards.push(g); } }
    const [pc, pr] = ({ '1': [1, 1], '2': [1, 2], '4': o.type === '90' ? [1, 4] : [2, 2], '6': o.type === '90' ? [1, 6] : [2, 3] } as Record<string, number[]>)[o.per];
    const cw = (A4.w - 60) / pc, ch = (A4.h - 60) / pr, pages: Page[] = [], head = o.type === '75' ? 1 : 0;
    for (let i = 0; i < cards.length; i += pc * pr) {
      let s = '';
      cards.slice(i, i + pc * pr).forEach((g, k) => {
        const X = 30 + (k % pc) * cw, Y = 30 + Math.floor(k / pc) * ch, w = Math.min(cw - 36, 620), th = Math.min(46, ch * 0.13), cell = Math.min(w / colsN, (ch - th - 30) / (rowsN + head * 0.8), 118), gw = cell * colsN, x0 = X + (cw - gw) / 2, y0 = Y + th + 4;
        s += txt(X + cw / 2, Y + th * 0.72, o.title || 'Bingo', { size: fitSize(o.title || 'Bingo', gw, th * 0.62, 700), weight: 700, anchor: 'middle' });
        const hh = head * cell * 0.8;
        if (head) 'BINGO'.split('').forEach((l, c) => (s += rc(x0 + c * cell, y0, cell, hh, '#2b2b3a') + txt(x0 + (c + 0.5) * cell, y0 + hh * 0.72, l, { size: cell * 0.55, weight: 700, fill: '#fff', anchor: 'middle' })));
        g.forEach((r, ri) => r.forEach((v, ci) => {
          const x = x0 + ci * cell, y = y0 + hh + ri * cell, isF = v === 'FREE' && free;
          s += rc(x, y, cell, cell, isF ? '#fdf3c4' : !v ? '#ececf2' : '#fff', '#333', 1.4);
          if (!v) return;
          const longest = v.split(/\s+/).reduce((a, b) => (a.length > b.length ? a : b)), size = o.type === 'words' || isF ? fitSize(longest, cell - 8, cell * 0.24, 600) : cell * 0.42;
          const l = o.type === 'words' ? wrapText(v, cell - 6, size, 600).slice(0, 3) : [v];
          l.forEach((q, n) => (s += txt(x + cell / 2, y + cell / 2 + size * 0.36 + (n - (l.length - 1) / 2) * size * 1.15, q, { size: Math.round(size * 10) / 10, weight: 600, anchor: 'middle' })));
        }));
        s += txt(x0 + gw, y0 + hh + rowsN * cell + 14, `Card ${i + k + 1}`, { size: 10, anchor: 'end', fill: '#888' });
      });
      pages.push(page(s));
    }
    if (o.call) {
      const all = R.shuffle(o.type === '75' ? nums(1, 75) : o.type === '90' ? nums(1, 90) : pool), cols = o.type === 'words' ? 4 : 9, cwid = (A4.w - 120) / cols, chh = o.type === 'words' ? 26 : 50, maxR = Math.floor((A4.h - 170) / chh);
      for (let i = 0; i < all.length; i += cols * maxR) {
        let s = txt(A4.w / 2, 62, "Caller's sheet", { size: 24, weight: 700, anchor: 'middle' }) + txt(A4.w / 2, 88, 'Read from left to right, already in random order. Tick each one after you call it.', { size: 12.5, anchor: 'middle', fill: '#666' });
        all.slice(i, i + cols * maxR).forEach((v, k) => { const x = 60 + (k % cols) * cwid, y = 120 + Math.floor(k / cols) * chh; s += rc(x, y, cwid, chh, '#fff', '#aaa', 0.8) + txt(x + cwid / 2, y + chh / 2 + 5, v, { size: fitSize(v, cwid - 10, o.type === 'words' ? 13 : 18, 600), weight: 600, anchor: 'middle' }); });
        pages.push(page(s));
      }
    }
    return { pages, stats: [{ label: 'Cards', value: cards.length }, { label: 'Pages', value: pages.length }], warn: cards.length < o.n ? `Only ${cards.length} different cards are possible.` : undefined };
  },
});

export const toRoman = (n: number) => { let s = ''; for (const [v, r] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']] as [number, string][]) while (n >= v) { s += r; n -= v; } return s; };
const roman = sheetTool({
  filename: 'roman-numbers-chart',
  options: [
    { key: 'a', label: 'From', type: 'number', default: 1, min: 1, max: 3999, step: 1 }, { key: 'b', label: 'To', type: 'number', default: 100, min: 1, max: 3999, step: 1 }, { key: 'step', label: 'Count by', type: 'number', default: 1, min: 1, step: 1 },
    { key: 'cols', label: 'Columns', type: 'range', min: 2, max: 10, default: 5 },
    { key: 'order', label: 'Reading order', type: 'segmented', options: [{ value: 'down', label: 'Down' }, { value: 'across', label: 'Across' }], default: 'down' },
    { key: 'quiz', label: 'Worksheet: leave some blanks', type: 'checkbox', default: false }, { key: 'key', label: 'Show the symbol key', type: 'checkbox', default: true },
  ],
  build: (o) => {
    const { a, b, step } = o;
    if (![a, b, step].every(Number.isInteger) || a < 1 || b > 3999 || b < a || step < 1) throw new Error('Use whole numbers from 1 to 3999, with "To" larger than "From".');
    const list: number[] = []; for (let n = a; n <= b; n += step) list.push(n);
    if (list.length > 1000) throw new Error('That is more than 1,000 numbers. Use a larger step or a smaller range.');
    const per = Math.min(Math.ceil(list.length / o.cols), 36), pages: Page[] = [], w = (A4.w - 90) / o.cols;
    for (let i = 0; i < list.length; i += per * o.cols) {
      const part = list.slice(i, i + per * o.cols), top = o.key ? 142 : 100, rows = Math.ceil(part.length / o.cols), hh = Math.min(42, (A4.h - top - 50) / rows);
      let s = txt(A4.w / 2, 58, `Roman numbers ${part[0]} to ${part[part.length - 1]}`, { size: 26, weight: 700, anchor: 'middle' });
      if (o.key) s += rc(45, 80, A4.w - 90, 38, '#eef0ff', '#c9cdf5', 1, 6) + txt(A4.w / 2, 105, 'I = 1     V = 5     X = 10     L = 50     C = 100     D = 500     M = 1000', { size: 16, weight: 700, anchor: 'middle', extra: 'xml:space="preserve"' });
      // one blank type for a third of the cells each, in a mixed but fixed order
      const hideOf = rng(a * 7919 + i + 1).shuffle(part.map((_, k) => k % 3));
      part.forEach((n, k) => {
        const c = o.order === 'down' ? Math.floor(k / rows) : k % o.cols, r = o.order === 'down' ? k % rows : Math.floor(k / o.cols), x = 45 + c * w, y = top + r * hh, size = Math.min(16, hh * 0.5), rm = toRoman(n), hide = o.quiz ? hideOf[k] : 0;
        s += rc(x, y, w, hh, (o.order === 'down' ? r : r + c) % 2 ? '#fff' : '#f6f6fa', '#d4d4dd', 0.8) + (hide === 1 ? ln(x + 8, y + hh * 0.72, x + w * 0.32, y + hh * 0.72, '#999') : txt(x + w * 0.2, y + hh / 2 + size * 0.36, String(n), { size: fitSize(String(n), w * 0.34, size), anchor: 'middle' })) + (hide === 2 ? ln(x + w * 0.44, y + hh * 0.72, x + w - 8, y + hh * 0.72, '#999') : txt(x + w * 0.68, y + hh / 2 + size * 0.36, rm, { size: fitSize(rm, w * 0.58, size, 700), weight: 700, anchor: 'middle' }));
      });
      pages.push(page(s));
    }
    return { pages, stats: [{ label: 'Numbers', value: list.length }, { label: 'Pages', value: pages.length }] };
  },
});

const cornell = sheetTool({
  filename: 'cornell-notes',
  options: [
    { key: 'topic', label: 'Topic (optional)', type: 'text', default: '' }, { key: 'subject', label: 'Subject (optional)', type: 'text', default: '' },
    { key: 'rule', label: 'Paper', type: 'select', default: 'lines', options: [{ value: 'lines', label: 'Lined' }, { value: 'grid', label: 'Squared' }, { value: 'dots', label: 'Dotted' }, { value: 'none', label: 'Plain' }] },
    { key: 'gap', label: 'Line spacing', type: 'range', min: 5, max: 12, step: 0.5, default: 8, unit: ' mm' },
    { key: 'cue', label: 'Cue column width', type: 'range', min: 40, max: 80, default: 60, unit: ' mm' }, { key: 'sum', label: 'Summary height', type: 'range', min: 25, max: 80, default: 50, unit: ' mm' },
    { key: 'tips', label: 'Show short hints in each box', type: 'checkbox', default: true }, { key: 'color', label: 'Line colour', type: 'color', default: '#b8c4dc' }, { key: 'pages', label: 'Pages', type: 'range', min: 1, max: 20, default: 1 },
  ],
  build: (o) => {
    const mm = A4.w / 210, x1 = 38, x2 = A4.w - 38, top = 112, bot = A4.h - 38, cx = x1 + o.cue * mm, sy = bot - o.sum * mm, g = o.gap * mm, col = /^#[0-9a-f]{3,8}$/i.test(o.color) ? o.color : '#b8c4dc', pages: Page[] = [];
    for (let p = 1; p <= o.pages; p++) {
      let s = '';
      const area = (ax: number, ay: number, bx: number, by: number) => {
        if (o.rule === 'lines' || o.rule === 'grid') for (let y = ay + g; y < by - 2; y += g) s += ln(ax, y, bx, y, col, 0.8);
        if (o.rule === 'grid') for (let x = ax + g; x < bx - 2; x += g) s += ln(x, ay, x, by, col, 0.8);
        if (o.rule === 'dots') for (let y = ay + g; y < by - 2; y += g) for (let x = ax + g; x < bx - 2; x += g) s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.1" fill="${col}"/>`;
      };
      const head = 26;
      area(cx, top + head, x2, sy); area(x1, sy + head, x2, bot);
      s += rc(x1, top, x2 - x1, bot - top, 'none', INK, 1.5) + ln(cx, top, cx, sy, INK, 1.5) + ln(x1, sy, x2, sy, INK, 1.5);
      s += txt(x1 + 8, top + 18, 'Cues and questions', { size: 12, weight: 700 }) + txt(cx + 8, top + 18, 'Notes', { size: 12, weight: 700 }) + txt(x1 + 8, sy + 18, 'Summary', { size: 12, weight: 700 });
      if (o.tips) { wrapText('After class: write key words and questions that the notes answer.', cx - x1 - 16, 10).forEach((l, i) => (s += txt(x1 + 8, top + 38 + i * 13, l, { size: 10, fill: '#888' }))); s += txt(x2 - 8, top + 18, 'During class: main ideas, short sentences', { size: 10, fill: '#888', anchor: 'end' }) + txt(x2 - 8, sy + 18, 'Later: the page in two or three sentences', { size: 10, fill: '#888', anchor: 'end' }); }
      const f = (x: number, w: number, y: number, label: string, v: string) => { const lw = textWidth(label, 13, 700) + 8; s += txt(x, y, label, { size: 13, weight: 700 }) + ln(x + lw, y + 4, x + w, y + 4, '#999') + (v ? txt(x + lw + 4, y, v, { size: fitSize(v, w - lw - 6, 14) }) : ''); };
      f(x1, 450, 52, 'Topic:', o.topic.trim()); f(x1 + 480, x2 - x1 - 480, 52, 'Date:', ''); f(x1, 450, 88, 'Subject:', o.subject.trim()); f(x1 + 480, x2 - x1 - 480, 88, 'Page:', o.pages > 1 ? String(p) : '');
      pages.push(page(s));
    }
    return { pages };
  },
});

const splitChars = (s: string) => ('Segmenter' in Intl ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map((x) => x.segment) : [...s]);
const clean = (s: string) => s.toLocaleUpperCase().replace(/[^\p{L}\p{M}\p{N}\u200d]/gu, '');
const wordsearch = sheetTool({
  filename: 'word-search',
  regenerate: 'New puzzle',
  options: [
    { key: 'title', label: 'Title', type: 'text', default: 'Space word search' },
    { key: 'words', label: 'Words, one per line', type: 'textarea', rows: 9, default: 'Planet\nGalaxy\nComet\nOrbit\nRocket\nAstronaut\nMoon\nSaturn\nMeteor\nTelescope\nGravity\nEclipse' },
    { key: 'size', label: 'Grid size', type: 'range', min: 8, max: 26, default: 14, format: (v) => `${v} × ${v}` },
    { key: 'level', label: 'Difficulty', type: 'select', default: 'm', options: [{ value: 'e', label: 'Easy: across and down' }, { value: 'm', label: 'Medium: also diagonal' }, { value: 'h', label: 'Hard: also backwards' }] },
    { key: 'list', label: 'Show the word list', type: 'checkbox', default: true }, { key: 'ans', label: 'Add an answer page', type: 'checkbox', default: true },
  ],
  build: (o, seed) => {
    const seen = new Set<string>(), words = lines(o.words).map((w) => ({ w, c: splitChars(clean(w)) })).filter((x) => { const k = x.c.join(''); return x.c.length > 1 && !seen.has(k) && !!seen.add(k); }).slice(0, 60);
    if (!words.length) throw new Error('Enter at least one word with two or more letters.');
    const longest = Math.max(...words.map((x) => x.c.length));
    if (longest > 30) throw new Error('The longest word has more than 30 letters. Use shorter words.');
    const dirs = [[1, 0], [0, 1], ...(o.level !== 'e' ? [[1, 1], [1, -1]] : []), ...(o.level === 'h' ? [[-1, 0], [0, -1], [-1, -1], [-1, 1]] : [])];
    const R = rng(seed);
    let n = Math.max(o.size, longest), grid: string[][] = [], placed: { x: number; y: number; dx: number; dy: number; l: number }[] = [], done = false;
    for (; !done && n <= 45; n++) for (let t = 0; t < 12 && !done; t++) {
      grid = Array.from({ length: n }, () => Array(n).fill('')); placed = []; done = true;
      for (const { c } of [...words].sort((a, b) => b.c.length - a.c.length)) {
        let okk = false;
        for (let k = 0; k < 400 && !okk; k++) {
          const [dx, dy] = dirs[R.int(dirs.length)], x = R.int(n), y = R.int(n), ex = x + dx * (c.length - 1), ey = y + dy * (c.length - 1);
          if (ex < 0 || ey < 0 || ex >= n || ey >= n || !c.every((ch, i) => { const g = grid[y + dy * i][x + dx * i]; return !g || g === ch; })) continue;
          c.forEach((ch, i) => (grid[y + dy * i][x + dx * i] = ch)); placed.push({ x, y, dx, dy, l: c.length }); okk = true;
        }
        if (!okk) { done = false; break; }
      }
    }
    if (!done) throw new Error('These words do not fit. Use fewer words.');
    n = grid.length;
    const latin = words.every((x) => /^[A-Z0-9]+$/.test(x.c.join(''))), pool = latin ? AZ : words.flatMap((x) => x.c);
    const filled = grid.map((r) => r.map((c) => c || pool[R.int(pool.length)]));
    const per = Math.max(3, Math.min(5, Math.floor(690 / (Math.max(...words.map((x) => textWidth(x.w, 13))) + 24)))) , rows = Math.ceil(words.length / per);
    const listH = o.list ? rows * 21 + 30 : 0, cell = Math.min(690 / n, (A4.h - 180 - listH) / n), x0 = (A4.w - cell * n) / 2, y0 = 138;
    const draw = (ans: boolean) => {
      let s = header(o.title || 'Word search', A4.w, ans ? 'Answers' : `Find ${words.length} words`, !ans);
      s += rc(x0, y0, cell * n, cell * n, 'none', INK, 1.5);
      if (ans) for (const p of placed) s += `<line x1="${(x0 + (p.x + 0.5) * cell).toFixed(1)}" y1="${(y0 + (p.y + 0.5) * cell).toFixed(1)}" x2="${(x0 + (p.x + p.dx * (p.l - 1) + 0.5) * cell).toFixed(1)}" y2="${(y0 + (p.y + p.dy * (p.l - 1) + 0.5) * cell).toFixed(1)}" stroke="#ffd257" stroke-opacity=".75" stroke-width="${(cell * 0.72).toFixed(1)}" stroke-linecap="round"/>`;
      filled.forEach((r, y) => r.forEach((c, x) => (s += txt(x0 + (x + 0.5) * cell, y0 + (y + 0.5) * cell + cell * 0.21, c, { size: Math.round(cell * 0.58 * 10) / 10, anchor: 'middle', weight: 600, fill: ans && !grid[y][x] ? '#b5b5bd' : INK, font: isHindi(c) ? HINDI : SANS }))));
      if (o.list) words.forEach((w, i) => (s += txt(60 + (i % per) * (690 / per), y0 + cell * n + 34 + Math.floor(i / per) * 21, w.w, { size: fitSize(w.w, 690 / per - 12, 13.5, 600), weight: 600, font: isHindi(w.w) ? HINDI : SANS })));
      return page(s);
    };
    return { pages: o.ans ? [draw(false), draw(true)] : [draw(false)], stats: [{ label: 'Words', value: words.length }, { label: 'Grid', value: `${n} × ${n}` }], warn: n > o.size ? `The grid was made larger (${n} × ${n}) so that every word fits.` : undefined };
  },
});

export default { 'handwriting-worksheet': handwriting, 'alphabet-tracing': alphabet, 'bingo-card-maker': bingo, 'roman-number-chart': roman, 'cornell-notes-template': cornell, 'word-search-maker': wordsearch } as Record<string, ToolMount>;
