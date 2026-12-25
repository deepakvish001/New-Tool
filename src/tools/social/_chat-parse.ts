/**
 * Reads the text file that WhatsApp makes with "Export chat", from Android and iPhone, in the date and time styles of
 * different phones. Nothing here touches the page, so it can be tested on its own.
 */
export type Order = 'dmy' | 'mdy' | 'ymd';
export type MediaKind = 'photo' | 'video' | 'audio' | 'sticker' | 'gif' | 'document' | 'contact' | 'media';

export interface Msg {
  /** The three numbers of the date, as they stand in the file. */
  d: [number, number, number];
  h: number;
  min: number;
  s: number;
  /** Null for notes such as "Ravi joined". */
  from: string | null;
  text: string;
  media?: { kind: MediaKind; /** File name in the ZIP; empty when it was left out of the export. */ file: string };
  deleted?: boolean;
  edited?: boolean;
}

export interface Chat {
  messages: Msg[];
  order: Order;
  /** The dates themselves show the order (a 25 can not be a month). */
  sure: boolean;
}

// ---------------------------------------------------------------------------
const MARKS = /[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
const bare = (s: string) => s.replace(MARKS, '');

/** Phones set to Marathi, Bengali or Arabic can write the date with their own figures. */
const ZEROS = [0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0x660, 0x6f0];
const figures = (s: string) =>
  /[\u0660-\u0669\u06f0-\u06f9\u0966-\u0d6f]/.test(s)
    ? s.replace(/[\u0660-\u0669\u06f0-\u06f9\u0966-\u0d6f]/g, (c) => {
        const v = c.charCodeAt(0);
        const z = ZEROS.find((q) => v >= q && v < q + 10);
        return z === undefined ? c : String(v - z);
      })
    : s;

const HEAD = /^(\[)?(\d{1,4})([./-])(\d{1,2})\3(\d{1,4})\.?([,،]\s*|\s+)(?:à |at |को )?(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?(?:\s*([^\d\]\-–[:,/]{1,16}?))?\s*(?:(\])\s?|\s[-–]\s?)(.*)$/s;

/** Afternoon or morning, in the words of Indian phone languages. Null: a 24-hour clock. */
function half(mark: string | undefined): 'am' | 'pm' | null {
  const t = (mark ?? '').toLowerCase().replace(/[\s.]/g, '');
  if (!t) return null;
  if (/^(pm|p|अपराह्न|अप|मउ|दोपहर|शाम|रात|পিএম|অপরাহ্ণ|பிற்பகல்|మ|ಅಪರಾಹ್ನ|ਬਾਦੁ|م|مساءً?)$/.test(t)) return 'pm';
  if (/^(am|a|पूर्वाह्न|पू|मपू|सुबह|এএম|পূর্বাহ্ণ|முற்பகல்|ಪೂರ್ವಾಹ್ನ|ਪੂਦੁ|ص|صباحًا?)$/.test(t)) return 'am';
  return null;
}

const DELETED = /^(this message was deleted( by admin .*)?|you deleted this message( as admin)?|this message was deleted\.?|यह (मैसेज|संदेश) (डिलीट|हटा).*|आपने (यह|इस) (मैसेज|संदेश).*(डिलीट|हटा).*|(इस )?(मैसेज|संदेश) (को )?(डिलीट|हटा).*)\.?$/i;
const EDITED = /\s*<(this message was edited|[^<>]*(एडिट|संपादित|बदला गया)[^<>]*)>\s*$/i;
const SECURE = /end-to-end encrypted|एंड-टू-एंड एन्क्रिप्टेड|एंड-टू-एंड एन्क्रिप्शन/i;
const EVENT = /\b(changed|created|added|removed|joined|left|pinned|started|turned)\b/i;
const OMITTED = /^(?:(.+?) • .*?)?(image|photo|video|video note|audio|sticker|gif|document|contact card) omitted$/i;
const OMITTED_TAG = /^<[^<>]*(omitted|left out|media|médi|medien|multimedia|मीडिया|मिडिया|মিডিয়া|மீடியா|మీడియా|મીડિયા|ಮಾಧ್ಯಮ|ಮೀಡಿಯಾ|മീഡിയ|മാധ്യമ|ਮੀਡੀਆ|ମିଡିଆ|میڈیا|وسائط)[^<>]*>$/i;
const WA_FILE = /^(IMG|VID|PTT|AUD|STK|DOC)-\d{8}-WA\d+\.\w{2,5}$/i;

export function kindOf(file: string): MediaKind {
  const ext = /\.(\w+)$/.exec(file)?.[1].toLowerCase() ?? '';
  if (/^STK-|STICKER/i.test(file)) return 'sticker';
  if (ext === 'gif' || /-GIF-/i.test(file)) return 'gif';
  if (/^(jpe?g|png|webp|heic|heif|avif|bmp)$/.test(ext)) return 'photo';
  if (/^(mp4|3gp|mov|mkv|webm|avi)$/.test(ext)) return 'video';
  if (/^(opus|ogg|m4a|aac|mp3|amr|wav)$/.test(ext)) return 'audio';
  if (ext === 'vcf') return 'contact';
  return 'document';
}

/** Finds photos and files, deleted and edited messages in the text of one message. */
function understand(m: Msg, has: (file: string) => boolean) {
  let text = m.text;
  if (EDITED.test(text)) {
    text = text.replace(EDITED, '');
    m.edited = true;
  }
  const nl = text.indexOf('\n');
  const first = (nl < 0 ? text : text.slice(0, nl)).trim();
  const rest = nl < 0 ? '' : text.slice(nl + 1).trim();
  m.text = text.trim();
  if (DELETED.test(m.text)) {
    m.deleted = true;
    m.text = '';
    return;
  }
  // iPhone: "<attached: 00000012-PHOTO-2025-03-01.jpg>", with words before or after it.
  const tag = /<[^<>:]{2,30}: ?([^<>]+\.\w{2,5})>/.exec(first);
  if (tag) {
    m.media = { kind: kindOf(tag[1]), file: tag[1].trim() };
    const around = `${first.slice(0, tag.index)} ${first.slice(tag.index + tag[0].length)}`.trim();
    // "report.pdf • 3 pages" in front of a document says nothing new.
    m.text = [/ • /.test(around) ? '' : around, rest].filter(Boolean).join('\n');
    return;
  }
  // Android: "IMG-20250301-WA0001.jpg (file attached)", with the caption on the next line.
  const file = /^(.+\.\w{2,5}) \(([^()]+)\)$/.exec(first);
  if (file && (WA_FILE.test(file[1]) || has(file[1]) || /attach|फ़ाइल|फाइल|संलग्न|अटैच/i.test(file[2]))) {
    m.media = { kind: kindOf(file[1]), file: file[1] };
    m.text = rest;
    return;
  }
  if (WA_FILE.test(first)) {
    m.media = { kind: kindOf(first), file: first };
    m.text = rest;
    return;
  }
  const out = OMITTED.exec(first);
  if (out) {
    const k = out[2].toLowerCase();
    m.media = { kind: k === 'image' ? 'photo' : k === 'video note' ? 'video' : k === 'contact card' ? 'contact' : (k as MediaKind), file: '' };
    m.text = [out[1], rest].filter(Boolean).join('\n');
    return;
  }
  // "<Media omitted>", also in other languages.
  if (OMITTED_TAG.test(first)) {
    m.media = { kind: 'media', file: '' };
    m.text = rest;
  }
}

/** Day first or month first? Certain when a number is above 12, otherwise the order in which the days run on. */
export function findOrder(list: { d: [number, number, number] }[]): { order: Order; sure: boolean } {
  if (list.some((m) => m.d[0] > 31)) return { order: 'ymd', sure: true };
  let a = 0;
  let b = 0;
  for (const m of list) {
    if (m.d[0] > 12) a++;
    if (m.d[1] > 12) b++;
  }
  if (a !== b) return { order: a > b ? 'dmy' : 'mdy', sure: true };
  // A chat runs forward in time: count the steps back and add up the days that pass in both readings.
  const cost = (order: Order) => {
    let back = 0;
    let days = 0;
    let last = NaN;
    for (const m of list) {
      const t = dayNumber(m.d, order);
      if (t < last) back++;
      if (t > last) days += t - last;
      last = t;
    }
    return back * 10000 + days;
  };
  const dmy = cost('dmy');
  const mdy = cost('mdy');
  return { order: mdy < dmy * 0.6 ? 'mdy' : 'dmy', sure: false };
}

/** Year, month and day of a message. */
export function ymd(d: [number, number, number], order: Order): [number, number, number] {
  let [y, m, day] = order === 'dmy' ? [d[2], d[1], d[0]] : order === 'mdy' ? [d[2], d[0], d[1]] : [d[0], d[1], d[2]];
  if (m > 12 && day <= 12) [m, day] = [day, m];
  if (y < 100) y += 2000;
  return [y, m, day];
}
/** Days since 1970, without time zones. */
export const dayNumber = (d: [number, number, number], order: Order) => {
  const [y, m, day] = ymd(d, order);
  return Math.floor(Date.UTC(y, m - 1, day) / 86400000);
};

const wait = () => new Promise((r) => setTimeout(r, 0));

/** `has` says whether a file with this name came along. Returns null when the text is not a chat. */
export async function parseChat(raw: string, has: (file: string) => boolean = () => false): Promise<Chat | null> {
  const lines = raw.split(/\r\n|\n|\r/);
  const messages: Msg[] = [];
  const noted: boolean[] = [];
  let style: string | null = null;
  let cur: Msg | null = null;
  let body: string[] = [];
  const close = () => {
    if (cur) cur.text = body.join('\n').replace(/\s+$/, '');
  };
  for (let i = 0; i < lines.length; i++) {
    if (i % 20000 === 19999) await wait();
    const line = lines[i];
    const plain = line.replace(/^[\u200e\u200f\ufeff\s]+/, '');
    const c = plain.charCodeAt(0);
    // Only a line that begins with a figure or a bracket can start a message.
    // An Arabic or Urdu phone puts hidden marks between the figures of the date.
    const m = c === 91 || (c >= 48 && c <= 57) || c > 0x65f ? HEAD.exec(figures(plain.slice(0, 48)).replace(/^(\[?\d+)[\u200e\u200f]*([./-])[\u200e\u200f]*(\d+)[\u200e\u200f]*([./-])[\u200e\u200f]*(?=\d)/, '$1$2$3$4') + plain.slice(48)) : null;
    const ok = m && !!m[1] === !!m[11] && (style === null || style === styleOf(m)) && plausible(m);
    if (!ok) {
      if (cur) body.push(bare(line));
      continue;
    }
    close();
    style ??= styleOf(m);
    let h = Number(m[7]);
    const p = half(m[10]);
    if (p === 'pm' && h < 12) h += 12;
    if (p === 'am' && h === 12) h = 0;
    const rest = m[12];
    const said = /^([^\n]{1,120}?):(?: (.*)|)$/s.exec(rest);
    let from = said ? bare(said[1]).replace(/^~\s*/, '').trim() : null;
    let text = said ? (said[2] ?? '') : rest;
    // 'Ravi changed the subject to "Trip: Goa"' is a note, not a message from somebody with a very long name.
    if (from !== null && (!from || (/["“”]/.test(from) && EVENT.test(from)))) {
      from = null;
      text = rest;
    }
    cur = { d: [Number(m[2]), Number(m[4]), Number(m[5])], h, min: Number(m[8]), s: Number(m[9] ?? 0), from, text: '' };
    messages.push(cur);
    noted.push(text.startsWith('\u200e'));
    body = [bare(text)];
  }
  close();
  if (!messages.length) return null;

  // iPhone groups: notes come "from" the name of the group, and every one of them starts with a hidden mark.
  const people = new Map<string, boolean>();
  messages.forEach((m, i) => {
    if (m.from === null) return;
    const note = noted[i] && !/omitted$|<[^<>]+:|deleted|missed|voice call|video call/i.test(m.text);
    people.set(m.from, (people.get(m.from) ?? true) && note);
  });
  for (const m of messages) {
    if (m.from !== null && (people.get(m.from) || SECURE.test(m.text))) m.from = null;
    if (m.from !== null) understand(m, has);
  }
  const { order, sure } = findOrder(messages);
  return { messages, order, sure };
}

/** All messages of one export are written alike. A line such as "10/10/2024 10:30 - 11:30 meeting" in a message is not one. */
const styleOf = (m: RegExpExecArray) => `${m[1] ?? ''}${m[3]}${m[6].trim()}`;

function plausible(m: RegExpExecArray): boolean {
  const [a, b, c] = [Number(m[2]), Number(m[4]), Number(m[5])];
  if (Number(m[7]) > 24 || Number(m[8]) > 59 || !a || !b) return false;
  if (a > 31) return b <= 12 && c >= 1 && c <= 31;
  return a <= 31 && b <= 31 && (a <= 12 || b <= 12) && m[5].length !== 1 && m[5].length !== 3;
}

/** Phone numbers in a text: Indian mobile and landline numbers, numbers with a country code, and mentions such as @1415... */
const GAP = '[\\s\\-\\u2010-\\u2015]';
const PHONE = new RegExp(
  `(^|[^\\d]|\\d[,/;])(${[
    `\\+91${GAP}?\\d{5}${GAP}?\\d{5}`,
    `\\+\\d(?:(?:${GAP}|[()]){0,3}\\d){7,14}`,
    `(?:\\+?91${GAP}?|0${GAP}?)?[6-9](?:\\d{4}${GAP}?\\d{5}|\\d{2}${GAP}\\d{3}${GAP}\\d{4}|\\d{3}${GAP}\\d{3}${GAP}\\d{3}|\\d(?:${GAP}\\d{2}){4})`,
    `\\(?0\\d{2,4}\\)?${GAP}?\\d{3,4}${GAP}?\\d{3,4}`,
  ].join('|')})(?!\\d)`,
  'g',
);
const DOTS = '••••••••••';
export function hidePhones(s: string): string {
  if (!/[\d\u0966-\u0d6f]/.test(s)) return s;
  const plain = figures(s);
  let out = '';
  let at = 0;
  // Every find starts right after the last one, so numbers that stand side by side are all found.
  PHONE.lastIndex = 0;
  for (let m = PHONE.exec(plain); m; m = PHONE.exec(plain)) {
    const from = m.index + m[1].length;
    const digits = m[2].replace(/\D/g, '').length;
    // 12.9876543210 is a number with decimals; a landline has eleven figures with its zero.
    const no = (m[1] === '.' && /\d/.test(plain[m.index - 1] ?? '')) || (/^\(?0/.test(m[2]) && digits !== 11 && !/^0\D?[6-9]/.test(m[2]));
    PHONE.lastIndex = no ? from + 1 : from + m[2].length;
    if (no) continue;
    out += s.slice(at, from) + DOTS;
    at = from + m[2].length;
  }
  return (out + s.slice(at)).replace(/((?:@|wa\.me\/)\+?)\d{8,15}(?!\d)/g, `$1${DOTS}`);
}
export const isPhone = (name: string) => /^\+?[\d\s()\-\u2010-\u2015]{8,}$/.test(name) && (name.match(/\d/g)?.length ?? 0) >= 8;
