/**
 * Reading the letters of a page picture with tesseract.js, on the device. The engine and the data of a language
 * come once from a public CDN. PDF to Text (scans) and Image to Text use this; the page itself never leaves the browser.
 */
import { createCanvas } from '../../lib/ui';

/** Also the list of Image to Text (src/tools/images/image-to-text.ts). */
export const OCR_LANGS: [string, string][] = [
  ['eng', 'English'],
  ['hin', 'Hindi (हिन्दी)'],
  ['ben', 'Bengali (বাংলা)'],
  ['mar', 'Marathi (मराठी)'],
  ['tam', 'Tamil (தமிழ்)'],
  ['tel', 'Telugu (తెలుగు)'],
  ['guj', 'Gujarati (ગુજરાતી)'],
  ['kan', 'Kannada (ಕನ್ನಡ)'],
  ['mal', 'Malayalam (മലയാളം)'],
  ['pan', 'Punjabi (ਪੰਜਾਬੀ)'],
  ['ori', 'Odia (ଓଡ଼ିଆ)'],
  ['asm', 'Assamese (অসমীয়া)'],
  ['urd', 'Urdu (اردو)'],
  ['san', 'Sanskrit (संस्कृतम्)'],
  ['spa', 'Spanish'],
  ['fra', 'French'],
  ['deu', 'German'],
  ['por', 'Portuguese'],
  ['ita', 'Italian'],
  ['nld', 'Dutch'],
  ['pol', 'Polish'],
  ['tur', 'Turkish'],
  ['rus', 'Russian'],
  ['ukr', 'Ukrainian'],
  ['ara', 'Arabic'],
  ['chi_sim', 'Chinese (Simplified)'],
  ['chi_tra', 'Chinese (Traditional)'],
  ['jpn', 'Japanese'],
  ['kor', 'Korean'],
  ['vie', 'Vietnamese'],
  ['ind', 'Indonesian'],
  ['tha', 'Thai'],
];

export interface OcrWord {
  text: string;
  conf: number;
  /** Start and end on the baseline, in pixels of the page picture that was handed in. */
  x: number;
  y: number;
  x2: number;
  y2: number;
  /** Height of the line in the same pixels. */
  size: number;
}
export interface OcrPage {
  words: OcrWord[];
  text: string;
  /** Mean certainty, 0 to 100, weighted by word length. */
  conf: number;
  /** Quarter turns that made the page readable: 0, 90, 180 or 270. */
  turn: number;
}

export class OcrStopped extends Error {}

const DOWNLOAD_FAILED = 'Could not download the reading engine or the language data. Check your internet connection and try again. Only these files are downloaded, your pages stay on your device.';

/** One tesseract worker that can be stopped in the middle of a page. */
export class Reader {
  private worker: any = null;
  private langs = '';
  /** Goes up at every stop, so that an engine that starts too late is closed again. */
  private round = 0;
  private fail: ((e: Error) => void) | null = null;
  onProgress: (part: number | null, loading: boolean) => void = () => {};
  /** How the text lies on the page, in the numbers of tesseract. 3 finds out by itself. */
  layout = '3';

  /** Runs a job of the worker; stop() ends the wait at once. (A stopped worker never answers.) */
  private guard<T>(job: () => Promise<T>): Promise<T> {
    return new Promise<T>((res, rej) => {
      this.fail = rej;
      job().then(res, rej);
    }).finally(() => (this.fail = null));
  }

  async open(langs: string) {
    if (this.worker && this.langs === langs) return;
    await this.close();
    const round = this.round;
    const T: any = await import('tesseract.js').catch(() => {
      throw new Error(DOWNLOAD_FAILED);
    });
    if (round !== this.round) throw new OcrStopped();
    const createWorker = T.createWorker ?? T.default?.createWorker;
    this.worker = await this.guard<any>(
      () =>
        new Promise((res, rej) => {
          createWorker(langs, 1, {
            logger: (m: any) => {
              const p = typeof m.progress === 'number' ? m.progress : null;
              this.onProgress(p, !/recogniz/i.test(String(m.status ?? '')));
            },
            // Without this a language file that can not be fetched leaves the promise open for ever.
            errorHandler: (e: any) => rej(new Error(/fetch|network|load|import/i.test(String(e?.message ?? e)) ? DOWNLOAD_FAILED : String(e?.message ?? e))),
          }).then(
            (w: any) => (round === this.round ? res(w) : void w.terminate()),
            () => rej(new Error(DOWNLOAD_FAILED)),
          );
        }),
    );
    this.langs = langs;
  }

  private async read(c: HTMLCanvasElement, mode: string, only = '') {
    const w = this.worker;
    if (!w) throw new OcrStopped();
    return this.guard<any>(async () => {
      // A fresh start of the engine forgets these, so they go along every time.
      await w.setParameters({ tessedit_pageseg_mode: mode, user_defined_dpi: '300', tessedit_char_whitelist: only });
      return (await w.recognize(c, {}, { text: false, blocks: true })).data;
    });
  }

  /**
   * Read one page. `tidy` straightens and cleans a copy first; the places of the words are given back for the
   * picture as it was handed in. `turn` is the first guess, usually what the page before needed.
   */
  async page(src: HTMLCanvasElement, tidy: boolean, turn = 0): Promise<OcrPage> {
    if (!tidy) return this.once(src, turn, 0, false);
    const look = examine(src);
    if (look.blank) return { words: [], text: '', conf: 0, turn: 0 };
    let best = await this.once(src, turn, look.skew, true, look.light);
    if (poor(best)) {
      // Letters that make no sense are usually upside down or sideways. Try the other ways round and keep the best.
      for (const t of [(turn + 180) % 360, (turn + 90) % 360, (turn + 270) % 360]) {
        const other = await this.once(src, t, look.skew, true, look.light);
        if (score(other) > score(best)) best = other;
        if (!poor(best)) break;
      }
    }
    return best;
  }

  private async once(src: HTMLCanvasElement, turn: number, skew: number, tidy: boolean, light?: Light, turned = false): Promise<OcrPage> {
    const { canvas, back } = prepare(src, turn, skew, tidy ? light : undefined);
    try {
      let data = await this.read(canvas, this.layout);
      if (!data?.blocks?.some((b: any) => b.paragraphs?.length)) data = await this.read(canvas, '11');
      // Tesseract reads lines that run up or down as well, but then it mixes up their order: turn the page and read again.
      const way = tidy && !turned ? mainWay(data) : 0;
      if (way) return this.once(src, (turn + (way > 0 ? 270 : 90)) % 360, skew, tidy, light, true);
      const page = collect(data, back, turn);
      // Not worth it on a page that came out as nonsense because it is upside down.
      if (poor(page) || !(await this.secondLook(canvas, data))) return page;
      return collect(data, back, turn);
    } finally {
      canvas.width = canvas.height = 0;
    }
  }

  /**
   * The data for Hindi and other Indian scripts often loses the digit 1 ("18500" becomes "8500") because it looks like
   * a danda, and it can be quite sure of the wrong number. So all numbers, and words it is not sure of, are read once
   * more, alone and with the English data only, which knows numbers well.
   */
  private async secondLook(canvas: HTMLCanvasElement, data: any): Promise<boolean> {
    const langs = this.langs;
    if (!langs.split('+').includes('eng')) return false;
    const mixed = langs !== 'eng';
    const signs: { line: any; word: any; end: number; x1: number }[] = [];
    const jobs: { line: any; from: number; to: number; x0: number; x1: number; y0: number; y1: number }[] = [];
    for (const b of data.blocks ?? [])
      for (const p of b.paragraphs ?? [])
        for (const line of p.lines ?? []) {
          const w = line.words ?? [];
          if (wayOf(line)) continue;
          if (signs.length < 150) this.lostMoney(canvas, line);
          w.forEach((x: any, i: number) => {
            if (signs.length > 150 || !(/\d/.test(x.text) || (x.text.length < 5 && (x.confidence < 40 || /^[₹¥£€%र]/.test(x.text))))) return;
            const x1 = Math.min(canvas.width, w[i + 1] ? w[i + 1].bbox.x0 - 2 : x.bbox.x1 + 3);
            const end = rupeeEnd(canvas, x.bbox.x0 - 3, Math.max(x.bbox.x1, x1), line.bbox.y0, line.bbox.y1);
            if (end) signs.push({ line, word: x, end, x1: Math.max(x.bbox.x1, x1) });
          });
          const number = (x: any) => mixed && /^[!-~₹]*\d[!-~]*$/.test(x.text);
          const money = (x: any) => signs.some((r) => r.word === x);
          const doubt = (x: any) => !money(x) && (x.confidence < 72 || /^[।|]$/.test(x.text) || number(x));
          if (!w.some((x: any) => !doubt(x) || number(x))) continue;
          for (let i = 0; i < w.length; i++) {
            if (!doubt(w[i])) continue;
            let j = i;
            const own = (x: any) => number(x) && x.confidence >= 72;
            while (!own(w[i]) && j + 1 < w.length && doubt(w[j + 1]) && !own(w[j + 1])) j++;
            const h = line.bbox.y1 - line.bbox.y0;
            const x0 = Math.max(0, i ? w[i - 1].bbox.x1 + 2 : 0, w[i].bbox.x0 - h * 1.5);
            const x1 = Math.min(canvas.width, w[j + 1] ? w[j + 1].bbox.x0 - 2 : canvas.width, w[j].bbox.x1 + h * 1.5);
            const pad = h * 0.25;
            if (x1 - x0 > 4 && h > 6) jobs.push({ line, from: i, to: j, x0, x1, y0: Math.max(0, line.bbox.y0 - pad), y1: Math.min(canvas.height, line.bbox.y1 + pad) });
            i = j;
          }
        }
    if (!jobs.length && !signs.length) return false;
    let changed = signs.length > 0;
    const w = this.worker;
    if (!w) throw new OcrStopped();
    if (mixed) await this.guard(() => w.reinitialize('eng', 1));
    await this.rupees(canvas, signs);
    // From the end of a line to its start, so that the places in the list stay right.
    const unsure = (j: (typeof jobs)[0]) => j.line.words.slice(j.from, j.to + 1).some((x: any) => x.confidence < 72 || x.text.length < 2);
    let spare = 80;
    let numbers = 240;
    for (const job of jobs.filter((j) => (unsure(j) ? spare-- : numbers--) > 0).reverse()) {
      const words = (d: any) => (d?.blocks ?? []).flatMap((b: any) => (b.paragraphs ?? []).flatMap((p: any) => (p.lines ?? []).flatMap((l: any) => l.words ?? [])));
      // English letters are only believed next to other English words: a Hindi or Urdu word can look like "Sul".
      const near = [job.line.words[job.from - 1], job.line.words[job.to + 1]].some((x: any) => x && /^[!-~]*[A-Za-z]{2}[!-~]*$/.test(x.text));
      const before = job.line.words.slice(job.from, job.to + 1);
      // "Class 10 B": a capital on its own must not become an 8.
      const lone = before.length === 1 && !/^[A-Z]$/.test(before[0].text) && (before[0].confidence < 60 || /\d/.test(before[0].text));
      let found: any[] = [];
      let sure = false;
      const edge = 14;
      let k = 1;
      const figures = /^[₹\d][\d.,/:%-]*$/;
      // A number does not turn into a word, but the 8 in "Class 10 8" can be a B.
      const wasNumber = before.every((x: any) => figures.test(x.text));
      // "7S" was very likely 75: it counts as a first reading when the next one says the same.
      let last = lone && /\d/.test(before[0].text) ? before[0].text.replace(/[Oo]/g, '0').replace(/[Il|]/g, '1').replace(/[Ss]/g, '5').replace(/B/g, '8').replace(/T/g, '7') : '';
      const tall = job.y1 - job.y0;
      // Short numbers such as 71 are easily misread, and clear when they are a little softer or larger: so try again.
      for (const [size, soft, only] of [[1, 0, ''], [1.3, 0, ''], [1.5, 0.75, ''], [1, 0.55, ''], [0.75, 0, ''], [1.2, 0.6, '0123456789.,/-:%']] as [number, number, string][]) {
        if (only && !lone) break;
        k = Math.min(3, Math.max(1, 48 / tall)) * size;
        const c = createCanvas((job.x1 - job.x0) * k + edge * 2, tall * k + edge * 2);
        const g = c.getContext('2d')!;
        // The rim has the colour of the paper: a visible frame around the word would be read as strokes.
        g.fillStyle = paper(canvas, job);
        g.fillRect(0, 0, c.width, c.height);
        g.imageSmoothingQuality = 'high';
        if (soft) {
          // Smaller and back again: a light blur that every browser can do.
          const f = Math.min(1, soft * Math.max(1, 48 / tall));
          const s = createCanvas((job.x1 - job.x0) * f, tall * f);
          const q = s.getContext('2d')!;
          q.imageSmoothingQuality = 'high';
          q.drawImage(canvas, job.x0, job.y0, job.x1 - job.x0, tall, 0, 0, s.width, s.height);
          g.drawImage(s, edge, edge, c.width - edge * 2, c.height - edge * 2);
          s.width = s.height = 0;
        } else g.drawImage(canvas, job.x0, job.y0, job.x1 - job.x0, tall, edge, edge, c.width - edge * 2, c.height - edge * 2);
        const got = words(await this.read(c, '7', only));
        c.width = c.height = 0;
        const text = got.map((x: any) => x.text).join(' ');
        const plain = got.length > 0 && got.every((x: any) => /^[!-~₹]+$/.test(x.text)) && /[A-Za-z0-9]/.test(text) && (!/[A-Za-z]/.test(text) || (wasNumber ? near && got.every((x: any) => figures.test(x.text) || /^[A-Z][.,:;)]?$/.test(x.text)) : !mixed || near));
        const number = got.length === 1 && figures.test(text);
        found = got;
        sure = only ? number && got[0].confidence >= 85 : plain && got.every((x: any) => x.confidence >= 78);
        // The same number at two sizes is as good as one certain reading.
        if (!sure && number && text === last && got[0].confidence >= 45) sure = true;
        if (number && got[0].confidence >= 45) last = text;
        // More sizes only help with numbers.
        if (sure || (!lone && !/\d/.test(text + before.map((x: any) => x.text).join('')))) break;
      }
      if (!sure) {
        // No reading of this number is certain: leave the first and mark it.
        for (const x of before) if (/\d/.test(x.text)) (x.confidence = Math.min(x.confidence, 60)), (changed = true);
        continue;
      }
      const at = (v: number, from: number) => (v - edge) / k + from;
      for (const x of found) x.bbox = { x0: at(x.bbox.x0, job.x0), x1: at(x.bbox.x1, job.x0), y0: at(x.bbox.y0, job.y0), y1: at(x.bbox.y1, job.y0) };
      job.line.words.splice(job.from, job.to - job.from + 1, ...found);
      changed = true;
    }
    // Also with English alone: without a fresh start the places of the words on the next page come out wrong.
    await this.guard(() => w.reinitialize(langs, 1));
    return changed;
  }

  /**
   * "₹11" can be left out of a line altogether, and "₹18,500" can start at the 8. Where an amount stands in the space
   * between two words, a word is put back there.
   */
  private lostMoney(canvas: HTMLCanvasElement, line: any) {
    const w = line.words ?? [];
    const { y0, y1 } = line.bbox;
    const tall = y1 - y0;
    for (let i = w.length; i > 0; i--) {
      const from = w[i - 1].bbox.x1 + 2;
      const to = w[i] ? w[i].bbox.x0 - 1 : Math.min(canvas.width, line.bbox.x1);
      if (to - from < tall * 0.45) continue;
      const end = rupeeEnd(canvas, from, to, y0, y1);
      if (!end) continue;
      const runs = inkRuns(canvas, end, to, y0, y1);
      const last = runs.length ? runs[runs.length - 1][1] : end;
      const x0 = Math.max(from, end - tall * 0.8);
      if (w[i] && /^\d/.test(w[i].text) && to - last < tall * 0.25) w[i].bbox = { ...w[i].bbox, x0 };
      else w.splice(i, 0, { text: '₹', confidence: 50, bbox: { x0, x1: last + 1, y0, y1 } });
    }
  }

  /**
   * The rupee sign is not in the data of tesseract: "₹18,500" comes out as "318,500" or "र8,500". So the sign is found
   * by its shape (rupeeEnd), covered, and the number behind it is read alone.
   */
  private async rupees(canvas: HTMLCanvasElement, list: { line: any; word: any; end: number; x1: number }[]) {
    for (const { line, word, end, x1 } of list) {
      word.text = '₹';
      word.confidence = 80;
      if (x1 - end < 3) continue;
      const tall = line.bbox.y1 - line.bbox.y0;
      const [y0, h, w] = [line.bbox.y0 - tall * 0.15, tall * 1.3, x1 - end];
      const reads: string[] = [];
      const letters = inkRuns(canvas, end + 1, x1, line.bbox.y0, line.bbox.y1).length;
      for (const more of [1, 1.4, 0.8, 1.8, 0.6]) {
        const k = Math.min(3, Math.max(1, 48 / h)) * more;
        const c = createCanvas(w * k + 28, h * k + 28);
        const g = c.getContext('2d')!;
        g.fillStyle = paper(canvas, { x0: end, x1, y0: Math.max(0, y0), y1: y0 + h });
        g.fillRect(0, 0, c.width, c.height);
        g.imageSmoothingQuality = 'high';
        g.drawImage(canvas, end, y0, w, h, 14, 14, w * k, h * k);
        const d = await this.read(c, '7', '0123456789.,/-');
        c.width = c.height = 0;
        const text = (d?.blocks ?? []).flatMap((b: any) => (b.paragraphs ?? []).flatMap((p: any) => (p.lines ?? []).flatMap((l: any) => (l.words ?? []).map((v: any) => v.text)))).join('').trim();
        // Two readings agree, and no letter was left out: "11" likes to become "1".
        if (text && text.length >= letters && reads.includes(text)) {
          word.text = `₹${text}`;
          break;
        }
        reads.push(text);
      }
      if (word.text !== '₹') continue;
      // No two readings agree: take the first and mark it.
      word.text = `₹${reads.reduce((a, b) => (b.length > a.length ? b : a), '')}`;
      word.confidence = 50;
    }
  }

  /** Stop at once, also in the middle of a page. */
  stop() {
    const fail = this.fail;
    void this.close();
    fail?.(new OcrStopped());
  }
  async close() {
    const w = this.worker;
    this.round++;
    this.worker = null;
    this.langs = '';
    await w?.terminate?.().catch(() => {});
  }
}

/** The separate letters in this box: runs of columns with ink, from the left. */
function inkRuns(c: HTMLCanvasElement, x0: number, x1: number, y0: number, y1: number): [number, number][] {
  x0 = Math.floor(x0);
  const W = Math.floor(Math.min(x1, c.width)) - x0;
  const H = Math.floor(Math.min(y1, c.height) - y0);
  if (W < 2 || H < 4) return [];
  const d = c.getContext('2d', { willReadFrequently: true })!.getImageData(x0, Math.floor(y0), W, H).data;
  const runs: [number, number][] = [];
  let before = false;
  for (let x = 0; x < W; x++) {
    let ink = 0;
    for (let y = 0; y < H; y++) if (d[(y * W + x) * 4 + 1] < 130) ink++;
    const now = ink > H * 0.06;
    if (now && !before) runs.push([x0 + x, x0 + x]);
    if (now) runs[runs.length - 1][1] = x0 + x;
    before = now;
  }
  return runs;
}

/**
 * Does the word in this box start with a rupee sign? Gives the place where the sign ends, or 0. The sign has two bars
 * over its whole width near the top, nothing at the lower left, and a leg that ends at the lower right.
 */
function rupeeEnd(c: HTMLCanvasElement, x0: number, x1: number, y0: number, y1: number): number {
  x0 = Math.max(0, Math.floor(x0));
  y0 = Math.max(0, Math.floor(y0));
  const tall = y1 - y0;
  const W = Math.min(c.width - x0, Math.ceil(Math.min(x1 - x0, tall * 1.6)));
  const H = Math.min(c.height - y0, Math.ceil(tall));
  if (W < 6 || H < 12) return 0;
  const d = c.getContext('2d', { willReadFrequently: true })!.getImageData(x0, y0, W, H).data;
  const lum = new Uint8Array(W * H);
  let lo = 255;
  let hi = 0;
  for (let i = 0; i < lum.length; i++) {
    lum[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
    if (lum[i] < lo) lo = lum[i];
    if (lum[i] > hi) hi = lum[i];
  }
  if (hi - lo < 60) return 0;
  const cut = lo + (hi - lo) * 0.55;
  const ink = (x: number, y: number) => lum[y * W + x] < cut;
  // The first letter: a run of columns with ink.
  const full = (x: number) => {
    for (let y = 0; y < H; y++) if (ink(x, y)) return true;
    return false;
  };
  let a = 0;
  // A bit of the word before may stand at the edge.
  for (;;) {
    while (a < W && !full(a)) a++;
    let e = a;
    while (e < W && full(e)) e++;
    if (e >= W && a === 0) return 0;
    if (e - a >= tall * 0.12) {
      // The sign can touch the figure behind it: cut where the ink is thinnest.
      if (e - a > tall * 0.72) {
        const inkAt = (x: number) => {
          let n = 0;
          for (let y = 0; y < H; y++) if (ink(x, y)) n++;
          return n;
        };
        let best = -1;
        for (let x = a + Math.floor(tall * 0.4); x < Math.min(e, a + tall * 0.8); x++) if (best < 0 || inkAt(x) < inkAt(best)) best = x;
        if (best > 0 && inkAt(best) < tall * 0.16) e = best;
      }
      let t = 0;
      let b = H - 1;
      const row = (y: number) => {
        let n = 0;
        for (let x = a; x < e; x++) if (ink(x, y)) n++;
        return n / (e - a);
      };
      while (t < b && !row(t)) t++;
      while (b > t && !row(b)) b--;
      const h = b - t + 1;
      const w = e - a;
      if (h < 10 || w / h < 0.42 || w / h > 1.05) return 0;
      const rows = Array.from({ length: h }, (_, i) => row(t + i));
      const most = (from: number, to: number) => Math.max(...rows.slice(Math.floor(h * from), Math.max(Math.floor(h * from) + 1, Math.ceil(h * to))));
      // Two bars with a gap between them.
      let gap = Math.floor(h * 0.06);
      for (let i = gap; i < Math.ceil(h * 0.32); i++) if (rows[i] < rows[gap]) gap = i;
      const under = Math.max(0, ...rows.slice(gap + 1, Math.ceil(h * 0.45)));
      const part = (fx: number, tx: number, fy: number, ty: number) => {
        let n = 0;
        let all = 0;
        for (let y = t + Math.floor(h * fy); y < t + Math.ceil(h * ty); y++) for (let x = a + Math.floor(w * fx); x < a + Math.ceil(w * tx); x++) (all++, ink(x, y) && n++);
        return n / Math.max(1, all);
      };
      const sign = most(0, 0.14) > 0.8 && under > 0.8 && rows[gap] < 0.62 && part(0, 0.28, 0.78, 1) < 0.12 && part(0.5, 1, 0.85, 1) > 0.07;
      return sign ? x0 + e : 0;
    }
    if (e >= W) return 0;
    a = e;
  }
}

/** Which way a line runs in the picture: 0 is left to right (or right to left), 1 is down, -1 is up. */
function wayOf(l: any): -1 | 0 | 1 {
  const w = l.words ?? [];
  if (!w.length) return 0;
  const box = l.bbox;
  if (box.y1 - box.y0 < 1.6 * (box.x1 - box.x0)) return 0;
  if (w.length < 2) return String(w[0].text).length > 2 ? 1 : 0;
  return w[w.length - 1].bbox.y0 + w[w.length - 1].bbox.y1 > w[0].bbox.y0 + w[0].bbox.y1 ? 1 : -1;
}
/** The same for the page: 0 unless most of the text runs up or down. */
function mainWay(data: any): number {
  let sum = 0;
  let all = 0;
  for (const b of data?.blocks ?? [])
    for (const p of b.paragraphs ?? [])
      for (const l of p.lines ?? []) {
        const n = letters((l.words ?? []).map((w: any) => w.text).join(''));
        all += n;
        if ((l.words ?? []).length > 1) sum += wayOf(l) * n;
      }
  return Math.abs(sum) > all * 0.5 ? sum : 0;
}

/** The colour of the paper around a word: the bright end of the grey values. */
function paper(c: HTMLCanvasElement, r: { x0: number; x1: number; y0: number; y1: number }): string {
  const d = c.getContext('2d', { willReadFrequently: true })!.getImageData(r.x0, r.y0, Math.max(1, r.x1 - r.x0), Math.max(1, r.y1 - r.y0)).data;
  const v: number[] = [];
  for (let i = 0; i < d.length; i += 28) v.push(d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11);
  v.sort((a, b) => a - b);
  const p = Math.round(v[Math.floor(v.length * 0.7)] ?? 255);
  return `rgb(${p},${p},${p})`;
}

const letters = (s: string) => (s.match(/[\p{L}\p{N}]/gu) ?? []).length;
const score = (p: OcrPage) => p.words.reduce((a, w) => a + Math.max(0, w.conf - 50) * letters(w.text), 0);
const poor = (p: OcrPage) => p.words.length >= 3 && p.conf < 62;

// ---------------------------------------------------------------------------
// Getting a page ready for reading
// ---------------------------------------------------------------------------
interface Light {
  /** Brightness of the paper in blocks, to take out shadows and grey paper. */
  map: Float32Array;
  w: number;
  h: number;
}

/** Look at a small copy: is there anything on the page, how crooked is it, where are the shadows. */
function examine(src: HTMLCanvasElement): { blank: boolean; skew: number; light: Light } {
  const k = Math.min(1, 1100 / Math.max(src.width, src.height));
  const c = createCanvas(src.width * k, src.height * k);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, c.width, c.height);
  const { width: W, height: H } = c;
  const d = g.getImageData(0, 0, W, H).data;
  c.width = c.height = 0;
  const lum = new Float32Array(W * H);
  for (let i = 0; i < lum.length; i++) lum[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];

  // Paper brightness: the bright end of every block, smoothed with its neighbours.
  const B = 22;
  const lw = Math.max(1, Math.ceil(W / B));
  const lh = Math.max(1, Math.ceil(H / B));
  const raw = new Float32Array(lw * lh);
  const vals: number[] = [];
  for (let by = 0; by < lh; by++)
    for (let bx = 0; bx < lw; bx++) {
      vals.length = 0;
      for (let y = by * B; y < Math.min(H, by * B + B); y += 2) for (let x = bx * B; x < Math.min(W, bx * B + B); x += 2) vals.push(lum[y * W + x]);
      vals.sort((a, b) => a - b);
      raw[by * lw + bx] = vals[Math.floor(vals.length * 0.85)] ?? 255;
    }
  const map = new Float32Array(lw * lh);
  for (let y = 0; y < lh; y++)
    for (let x = 0; x < lw; x++) {
      let s = 0;
      let n = 0;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const v = raw[(y + j) * lw + x + i];
          if (y + j < 0 || y + j >= lh || x + i < 0 || x + i >= lw) continue;
          s += v;
          n++;
        }
      map[y * lw + x] = s / n;
    }

  // Dark points, compared with the paper around them.
  const xs: number[] = [];
  const ys: number[] = [];
  let dark = 0;
  const cell = new Uint16Array(lw * lh);
  for (let y = 2; y < H - 2; y++)
    for (let x = 2; x < W - 2; x++) {
      const paper = map[Math.min(lh - 1, (y / B) | 0) * lw + Math.min(lw - 1, (x / B) | 0)];
      if (lum[y * W + x] < paper * 0.72 - 6) {
        dark++;
        xs.push(x);
        ys.push(y);
        cell[((y / B) | 0) * lw + ((x / B) | 0)]++;
      }
    }
  const light = { map, w: lw, h: lh };
  // A photo on the page says nothing about the lines: leave out blocks that are mostly dark.
  let kept = 0;
  for (let i = 0; i < xs.length; i++) {
    if (cell[((ys[i] / B) | 0) * lw + ((xs[i] / B) | 0)] > B * B * 0.4) continue;
    xs[kept] = xs[i];
    ys[kept++] = ys[i];
  }
  if (kept > 200) xs.length = ys.length = kept;
  if (dark < 40) return { blank: true, skew: 0, light };
  const step = Math.max(1, Math.floor(xs.length / 60000));
  /** How clearly the points fall into separate rows when the page is turned by `deg`. */
  const rows = (deg: number, up: boolean) => {
    const a = (deg * Math.PI) / 180;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const size = W + H + 4;
    const hist = new Float32Array(size * 2);
    for (let i = 0; i < xs.length; i += step) {
      const p = up ? xs[i] * cos + ys[i] * sin : ys[i] * cos - xs[i] * sin;
      hist[Math.round(p) + size]++;
    }
    let s = 0;
    for (let i = 1; i < hist.length; i++) s += (hist[i] - hist[i - 1]) ** 2;
    return s;
  };
  const find = (up: boolean) => {
    let best = 0;
    let top = rows(0, up) * 1.01;
    const go = (from: number, to: number, by: number) => {
      for (let t = from; t <= to + 1e-6; t += by) {
        const s = rows(t, up);
        if (s > top) {
          top = s;
          best = t;
        }
      }
    };
    go(-12, 12, 1);
    const near = best;
    go(near - 0.8, near + 0.8, 0.2);
    return { deg: Math.round(best * 10) / 10, top };
  };
  const flat = find(false);
  const upright = find(true);
  // Lines that run up or down are crooked by the same angle.
  return { blank: false, skew: upright.top > flat.top * 1.4 ? upright.deg : flat.deg, light };
}

/** A copy that is turned, straightened and cleaned, and the way back to the places on the original. */
function prepare(src: HTMLCanvasElement, turn: number, skew: number, light?: Light): { canvas: HTMLCanvasElement; back: DOMMatrix } {
  const angle = turn - (Math.abs(skew) >= 0.3 ? skew : 0);
  const r = (angle * Math.PI) / 180;
  const w = Math.abs(src.width * Math.cos(r)) + Math.abs(src.height * Math.sin(r));
  const h = Math.abs(src.width * Math.sin(r)) + Math.abs(src.height * Math.cos(r));
  const canvas = createCanvas(w, h);
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  const m = new DOMMatrix().translate(canvas.width / 2, canvas.height / 2).rotate(angle).translate(-src.width / 2, -src.height / 2);
  g.imageSmoothingQuality = 'high';
  let from = src;
  if (light) {
    from = createCanvas(src.width, src.height);
    const t = from.getContext('2d', { willReadFrequently: true })!;
    t.drawImage(src, 0, 0);
    clean(t, light);
  }
  g.setTransform(m);
  g.drawImage(from, 0, 0);
  if (from !== src) from.width = from.height = 0;
  return { canvas, back: m.inverse() };
}

/** Grey, with the paper made even: shadows, yellow paper and a dark edge disappear. Works in strips to save memory. */
function clean(g: CanvasRenderingContext2D, light: Light) {
  const { width: W, height: H } = g.canvas;
  const cols = new Float32Array(light.w);
  for (let top = 0; top < H; top += 256) {
    const img = g.getImageData(0, top, W, Math.min(256, H - top));
    const d = img.data;
    for (let y = 0, i = 0; y < img.height; y++) {
      const fy = Math.max(0, Math.min(light.h - 1, ((top + y) / H) * light.h - 0.5));
      const y0 = Math.floor(fy);
      const y1 = Math.min(light.h - 1, y0 + 1);
      for (let x = 0; x < light.w; x++) cols[x] = light.map[y0 * light.w + x] * (1 - fy + y0) + light.map[y1 * light.w + x] * (fy - y0);
      for (let x = 0; x < W; x++, i += 4) {
        const fx = Math.max(0, Math.min(light.w - 1, (x / W) * light.w - 0.5));
        const x0 = Math.floor(fx);
        const paper = cols[x0] * (1 - fx + x0) + cols[Math.min(light.w - 1, x0 + 1)] * (fx - x0);
        // A dark heading with white letters stays dark: paper is never taken to be darker than this.
        const v = Math.min(255, ((0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) * 250) / Math.max(130, paper));
        d[i] = d[i + 1] = d[i + 2] = v;
      }
    }
    g.putImageData(img, 0, top);
  }
}

/** Words, places and text from what tesseract found. */
function collect(data: any, back: DOMMatrix, turn: number): OcrPage {
  const words: OcrWord[] = [];
  const paras: string[] = [];
  for (const b of data?.blocks ?? [])
    for (const p of b.paragraphs ?? []) {
      const lines: string[] = [];
      for (const l of p.lines ?? []) {
        const base = l.baseline;
        // Now and then tesseract gives a baseline that is far off. Then the bottom of the line does.
        const run = base ? (base.y1 - base.y0) / (base.x1 - base.x0) : NaN;
        const low = l.bbox.y1 - (l.rowAttributes?.descenders ?? 0);
        const usable = Math.abs(run) < 0.2 && [base.x0, base.x1].every((x: number) => Math.abs(base.y0 + (x - base.x0) * run - low) < 1.2 * (l.bbox.y1 - l.bbox.y0));
        const baseAt = (x: number) => (usable ? base.y0 + (x - base.x0) * run : low);
        const way = wayOf(l);
        const thick = way ? l.bbox.x1 - l.bbox.x0 : 0;
        /** Start and end of a word on its baseline. */
        const ends = (w: any): [DOMPoint, DOMPoint] => {
          const { x0, y0, x1, y1 } = w.bbox;
          if (way > 0) return [new DOMPoint(l.bbox.x0 + thick * 0.22, y0), new DOMPoint(l.bbox.x0 + thick * 0.22, y1)];
          if (way < 0) return [new DOMPoint(l.bbox.x1 - thick * 0.22, y1), new DOMPoint(l.bbox.x1 - thick * 0.22, y0)];
          return [new DOMPoint(x0, baseAt(x0)), new DOMPoint(x1, baseAt(x1))];
        };
        const good: string[] = [];
        // In a line that reads well, a doubtful word is kept and marked. Leaving out an amount would be worse.
        const sum = (l.words ?? []).reduce((a: number, w: any) => a + w.confidence * String(w.text).length, 0);
        const fine = sum / Math.max(1, (l.words ?? []).reduce((a: number, w: any) => a + String(w.text).length, 0)) > 65;
        for (const w of l.words ?? []) {
          const text = String(w.text ?? '').replace(/[\u200e\u200f\u202a-\u202e]/g, '').trim();
          // Specks and lines in a picture come out as lone signs with little certainty.
          const n = letters(text);
          if (!text || (n ? !fine && (w.confidence < 15 || (w.confidence < 45 && n < 2)) : w.confidence < 70)) continue;
          good.push(text);
          const [a, z] = ends(w).map((q) => back.transformPoint(q));
          const tall = thick || l.rowAttributes?.rowHeight || l.bbox.y1 - l.bbox.y0;
          words.push({ text, conf: w.confidence, x: a.x, y: a.y, x2: z.x, y2: z.y, size: tall });
        }
        if (good.length) lines.push(good.join(' '));
      }
      if (lines.length) paras.push(lines.join('\n'));
    }
  let sum = 0;
  let of = 0;
  for (const w of words) {
    const n = Math.max(1, letters(w.text));
    sum += w.conf * n;
    of += n;
  }
  return { words, text: paras.join('\n\n'), conf: of ? sum / of : 0, turn };
}
