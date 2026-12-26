/** Flowchart maker: charts written as a plain list, Mermaid in and out, and the ready examples. */
import { blank, tidy, uid, BRANCH, MAX_LINES, MAX_NODES, type Chart, type Kind, type Ln, type Nd, type Type } from './_flow-core';

interface Item {
  t: string;
  no: number;
  kids: Item[];
}
/** Lines and their indentation as a tree. */
function outline(text: string): Item[] {
  const top: Item[] = [];
  const open: { indent: number; kids: Item[] }[] = [{ indent: -1, kids: top }];
  text.replace(/\r/g, '').split('\n').forEach((raw, i) => {
    const m = /^([ \t]*)(?:[-*•]\s+)?(.*)$/.exec(raw)!;
    const t = m[2].trim();
    if (!t || t.startsWith('//')) return;
    const indent = m[1].replace(/\t/g, '    ').length;
    while (open[open.length - 1].indent >= indent) open.pop();
    const it: Item = { t, no: i + 1, kids: [] };
    open[open.length - 1].kids.push(it);
    open.push({ indent, kids: it.kids });
  });
  return top;
}
const START = /^(start|begin|शुरू|शुरु|शुरुआत|आरंभ|प्रारंभ)[\s.।]*$/i;
const END = /^(end|stop|finish|done|अंत|समाप्त|समाप्ति|ख़त्म|खत्म)[\s.।]*$/i;
const DATA = /^(input|output|read|print|इनपुट|आउटपुट|पढ़ें|पढ़ें|छापें)(?=[\s:]|$)/i;
const PREFIX: [RegExp, Kind][] = [
  [/^(?:start|शुरू)\s*:\s*(.+)$/i, 'start'],
  [/^(?:end|stop|अंत|समाप्त)\s*:\s*(.+)$/i, 'start'],
  [/^(?:step|कदम)\s*:\s*(.+)$/i, 'step'],
  [/^(?:question|decision|सवाल)\s*:\s*(.+)$/i, 'choice'],
  [/^(?:document|doc|दस्तावेज़|दस्तावेज़|काग़ज़|कागज़)\s*:\s*(.+)$/i, 'doc'],
];
const NOTE = /^(?:note|नोट)\s*:\s*(.+)$/i;
const plain = (s: string) => s.toLowerCase().replace(/[\s|?.।]+/g, ' ').trim();
/** "|" starts a new line inside a shape. */
const words = (s: string) => s.split('|').map((x) => x.trim()).filter(Boolean).join('\n');

function read(t: string): { k: Kind; t: string } {
  if (START.test(t) || END.test(t)) return { k: 'start', t };
  for (const [re, k] of PREFIX) {
    const m = re.exec(t);
    if (m) return { k, t: words(m[1]) };
  }
  if (/[?？]$/.test(t)) return { k: 'choice', t: words(t) };
  return { k: DATA.test(t) ? 'data' : 'step', t: words(t) };
}

/**
 * One line = one shape, joined to the line before. A line that ends with "?" is a decision; the lines below it
 * that are moved in are its answers ("Yes: Pay the fee"). "-> Name" goes to a shape that exists already.
 */
export function fromList(text: string, type: Type, name = ''): Chart {
  const c = blank(name);
  c.type = type;
  const items = outline(text);
  if (!items.length) throw new Error('Write one step on each line.');
  const add = (k: Kind, t: string, col?: string): Nd => {
    if (c.nodes.length >= MAX_NODES) throw new Error(`A chart can have up to ${MAX_NODES} shapes.`);
    const n: Nd = { id: uid(), k, x: 0, y: 0, t: t.slice(0, 500), ...(col ? { c: col } : {}) };
    c.nodes.push(n);
    return n;
  };
  const join = (a: string, b: string, t = '', o: Partial<Ln> = {}) => {
    if (a !== b && c.lines.length < MAX_LINES) c.lines.push({ id: uid(), a, b, ...(t ? { t } : {}), ...o });
  };
  if (type !== 'flow') {
    c.route = type === 'mind' ? 'curve' : 'elbow';
    let branch = 0;
    const put = (it: Item, from: Nd | null, depth: number, col: string) => {
      const colour = depth === 0 ? (type === 'mind' ? 'violet' : 'green') : depth === 1 && type === 'mind' ? BRANCH.filter((x) => x !== 'violet')[branch++ % 5] : type === 'mind' ? col : depth === 1 ? 'blue' : 'white';
      const n = add('round', words(it.t), colour);
      if (from) join(from.id, n.id);
      it.kids.forEach((x) => put(x, n, depth + 1, colour));
    };
    items.forEach((it) => put(it, null, 0, ''));
    tidy(c);
    return c;
  }

  type Port = { id: string; t: string };
  const jumps: { from: Port; to: string; no: number }[] = [];
  let last: Nd | null = null;
  const seq = (list: Item[], ports: Port[]): Port[] => {
    for (const it of list) ports = one(it, it.t, ports);
    return ports;
  };
  const one = (it: Item, raw: string, ports: Port[]): Port[] => {
    const note = NOTE.exec(raw);
    if (note) {
      const at = last;
      const n = add('note', words(note[1]));
      if (at) join(at.id, n.id, '', { dash: true, ar: 0 });
      return seq(it.kids, ports);
    }
    const arrow = /^(.*?)\s*(?:->|→|=>)\s*(.+)$/.exec(raw);
    const text_ = arrow ? arrow[1].trim() : raw;
    if (text_) {
      const r = read(text_);
      const n = add(r.k, r.t);
      for (const p of ports) join(p.id, n.id, p.t);
      last = n;
      ports = [{ id: n.id, t: '' }];
      if (r.k === 'choice' && it.kids.length && !arrow) {
        const out: Port[] = [];
        let now: Port[] | null = null;
        let named = 0;
        for (const kid of it.kids) {
          const m = /^([^:]{1,30}?)\s*:\s*(.*)$/.exec(kid.t);
          // "Note: ..." and "Document: ..." are shapes, not answers.
          if (m && !NOTE.test(kid.t) && !PREFIX.some(([re]) => re.test(kid.t)) && !DATA.test(kid.t)) {
            if (now) out.push(...now);
            named++;
            now = [{ id: n.id, t: m[1].trim() }];
            now = m[2].trim() ? one(kid, m[2].trim(), now) : seq(kid.kids, now);
          } else now = one(kid, kid.t, now ?? [{ id: n.id, t: '' }]);
        }
        if (now) out.push(...now);
        if (named < 2) out.push({ id: n.id, t: '' });
        return out;
      }
    }
    if (arrow) {
      for (const p of ports) jumps.push({ from: p, to: arrow[2].trim(), no: it.no });
      ports = [];
    }
    return seq(it.kids, ports);
  };
  seq(items, []);
  if (!c.nodes.length) throw new Error('Write one step on each line.');
  for (const j of jumps) {
    const want = plain(j.to);
    const to = c.nodes.find((n) => plain(n.t) === want) ?? c.nodes.find((n) => plain(n.t).startsWith(want));
    if (!to) throw new Error(`Line ${j.no}: there is no shape with the words "${j.to}".`);
    join(j.from.id, to.id, j.from.t);
  }
  tidy(c);
  return c;
}

// ---------------------------------------------------------------------------
// Mermaid
// ---------------------------------------------------------------------------
const SHAPE: Record<Kind, [string, string]> = { start: ['([', '])'], step: ['[', ']'], choice: ['{', '}'], data: ['[/', '/]'], doc: ['[[', ']]'], note: ['>', ']'], round: ['(', ')'] };
const quote = (s: string) => `"${s.replace(/&/g, '#amp;').replace(/"/g, '#quot;').replace(/</g, '#lt;').replace(/>/g, '#gt;').replace(/`/g, '#96;').replace(/\n/g, '<br/>')}"`;
export function toMermaid(c: Chart): string {
  const id = new Map(c.nodes.map((n, i) => [n.id, `n${i + 1}`]));
  const out = [`flowchart ${c.dir === 'LR' || c.type === 'mind' ? 'LR' : 'TD'}`];
  for (const n of c.nodes) out.push(`  ${id.get(n.id)}${SHAPE[n.k][0]}${quote(n.t.trim() || ' ')}${SHAPE[n.k][1]}`);
  for (const l of c.lines) {
    const ar = l.ar ?? (c.type === 'flow' ? 1 : 0);
    const line = l.dash ? (ar ? '-.->' : '-.-') : ar ? '-->' : '---';
    out.push(`  ${id.get(l.a)} ${ar === 2 ? '<' : ''}${line}${l.t?.trim() ? `|${quote(l.t.trim())}|` : ''} ${id.get(l.b)}`);
  }
  return out.join('\n') + '\n';
}
const TYPES: Record<string, Kind> = {
  stadium: 'start', circle: 'start', doublecircle: 'start', round: 'step', ellipse: 'start', diamond: 'choice', hexagon: 'choice', lean_right: 'data', lean_left: 'data', trapezoid: 'data', inv_trapezoid: 'data', subroutine: 'doc', cylinder: 'doc', odd: 'note',
  // Names of the newer "@{ shape: ... }" form
  terminal: 'start', pill: 'start', circ: 'start', 'sm-circ': 'start', 'dbl-circ': 'start', 'fr-circ': 'start', diam: 'choice', decision: 'choice', question: 'choice', hex: 'choice', 'lean-r': 'data', 'lean-l': 'data', 'in-out': 'data', 'out-in': 'data', doc: 'doc', document: 'doc', docs: 'doc', 'lin-doc': 'doc', 'tag-doc': 'doc', cyl: 'doc', 'fr-rect': 'doc', 'notch-rect': 'note', comment: 'note', brace: 'note', text: 'note', rounded: 'step', event: 'step',
};
/** Words only: line breaks stay, tags go, coded letters become letters. */
function bare(s: unknown): string {
  const t = String(s ?? '')
    .replace(/<br\s*\/?>|\\n/gi, '\n')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/ﬂ°°(\d+)¶ß/g, (_, n) => String.fromCodePoint(Math.min(0x10ffff, Number(n))))
    .replace(/#(\d{1,6});/g, (_, n) => String.fromCodePoint(Math.min(0x10ffff, Number(n))))
    .replace(/(?:ﬂ°|#|&)(quot|amp|lt|gt|nbsp)(?:¶ß|;)/g, (_, n: string) => ({ quot: '"', amp: '&', lt: '<', gt: '>', nbsp: ' ' })[n]!)
    .replace(/^`|`$/g, '');
  return t.split('\n').map((x) => x.trim()).join('\n').trim().slice(0, 500);
}
/** Turns a parsed Mermaid flowchart into a drawing. `db` is what Mermaid read from the text. */
export function fromMermaid(db: any): { chart: Chart; left: string[] } {
  const c = blank();
  const left: string[] = [];
  const list: any[] = [...(db.getVertices?.()?.values?.() ?? [])];
  const edges: any[] = db.getEdges?.() ?? [];
  if (!list.length) throw new Error('There are no shapes in this text.');
  if (list.length > MAX_NODES || edges.length > MAX_LINES) throw new Error(`A drawing can have up to ${MAX_NODES} shapes and ${MAX_LINES} lines.`);
  const dir = String(db.getDirection?.() ?? 'TB');
  c.dir = /LR|RL/.test(dir) ? 'LR' : 'TB';
  const ids = new Map<string, string>();
  for (const v of list) {
    const id = uid();
    ids.set(v.id, id);
    c.nodes.push({ id, k: TYPES[v.type] ?? 'step', x: 0, y: 0, t: bare(v.text ?? v.id) });
  }
  let lost = 0;
  for (const e of edges) {
    const a = ids.get(e.start);
    const b = ids.get(e.end);
    if (!a || !b || a === b) {
      lost++;
      continue;
    }
    const t = bare(e.text).slice(0, 200);
    c.lines.push({ id: uid(), a, b, ...(t ? { t } : {}), ...(e.stroke === 'dotted' ? { dash: true } : {}), ar: /^double/.test(e.type) ? 2 : /open/.test(e.type) ? 0 : 1 });
  }
  if (lost) left.push('Lines from a shape to itself or to a group were left out.');
  if (db.getSubGraphs?.()?.length) left.push('Groups (subgraph) were left out, their shapes are there.');
  if (db.getClasses?.()?.size || list.some((v) => v.styles?.length)) left.push('Colours from the text were left out.');
  tidy(c);
  return { chart: c, left };
}

// ---------------------------------------------------------------------------
// Ready examples, written as lists
// ---------------------------------------------------------------------------
export interface Example {
  id: string;
  type: Type;
  en: [string, string];
  hi: [string, string];
}
export const EXAMPLES: Example[] = [
  {
    id: 'admission', type: 'flow',
    en: ['Admission process', `Start: Parent asks for admission
Fill in the admission form
Document: Birth certificate, photos and last report card
All papers complete?
  No: Ask for the missing papers -> Fill in the admission form
  Yes: Meeting with the teacher
Seat free in the class?
  No: Put the name on the waiting list
  Yes: Pay the fee
    Give the receipt and roll number
End: Tell the parents`],
    hi: ['एडमिशन की प्रक्रिया', `शुरू: माता-पिता एडमिशन के लिए आए
एडमिशन फ़ॉर्म भरें
दस्तावेज़: जन्म प्रमाण पत्र, फ़ोटो और पिछली रिपोर्ट कार्ड
सारे कागज़ पूरे हैं?
  नहीं: जो कागज़ नहीं हैं, वे माँगें -> एडमिशन फ़ॉर्म भरें
  हाँ: टीचर से मुलाकात
क्लास में सीट खाली है?
  नहीं: नाम वेटिंग लिस्ट में लिखें
  हाँ: फ़ीस जमा करें
    रसीद और रोल नंबर दें
अंत: माता-पिता को बताएँ`],
  },
  {
    id: 'order', type: 'flow',
    en: ['Order process', `Start: Order comes in
Item in stock?
  No: Tell the customer the new date
    Order it from the supplier
  Yes: Pack the item
Paid online?
  No: Mark as cash on delivery
  Yes: Make the bill
Hand over to the courier
Send the tracking number
End: Delivered`],
    hi: ['ऑर्डर की प्रक्रिया', `शुरू: ऑर्डर आया
सामान स्टॉक में है?
  नहीं: ग्राहक को नई तारीख बताएँ
    सप्लायर से मँगाएँ
  हाँ: सामान पैक करें
ऑनलाइन पेमेंट हो गया?
  नहीं: कैश ऑन डिलीवरी लिखें
  हाँ: बिल बनाएँ
कूरियर को दें
ट्रैकिंग नंबर भेजें
अंत: सामान पहुँच गया`],
  },
  {
    id: 'login', type: 'flow',
    en: ['Login', `Start
Input: mobile number and password
Correct?
  Yes: Open the account
  No: Less than 3 tries?
    Yes: Show an error -> Input: mobile number and password
    No: Block for 15 minutes
End`],
    hi: ['लॉगिन', `शुरू
इनपुट: मोबाइल नंबर और पासवर्ड
सही है?
  हाँ: अकाउंट खोलें
  नहीं: 3 से कम कोशिश हुई?
    हाँ: गलती दिखाएँ -> इनपुट: मोबाइल नंबर और पासवर्ड
    नहीं: 15 मिनट के लिए रोकें
अंत`],
  },
  {
    id: 'largest', type: 'flow',
    en: ['Largest of three numbers', `Start
Read A, B, C
Is A > B?
  Yes: Is A > C?
    Yes: Print A
    No: Print C
  No: Is B > C?
    Yes: Print B
    No: -> Print C
Stop`],
    hi: ['तीन संख्याओं में सबसे बड़ी', `शुरू
इनपुट A, B, C
क्या A > B है?
  हाँ: क्या A > C है?
    हाँ: छापें A
    नहीं: छापें C
  नहीं: क्या B > C है?
    हाँ: छापें B
    नहीं: -> छापें C
समाप्त`],
  },
  {
    id: 'org', type: 'org',
    en: ['Org chart', `Asha Verma | Principal
  Ravi Kumar | Vice principal
    Primary teachers
    Senior teachers
    Sports teacher
  Neha Singh | Office
    Accounts
    Admissions
  Imran Ali | Building
    Security
    Cleaning`],
    hi: ['संगठन चार्ट', `आशा वर्मा | प्रिंसिपल
  रवि कुमार | वाइस प्रिंसिपल
    प्राइमरी टीचर
    सीनियर टीचर
    खेल टीचर
  नेहा सिंह | ऑफ़िस
    हिसाब
    एडमिशन
  इमरान अली | बिल्डिंग
    सुरक्षा
    सफ़ाई`],
  },
  {
    id: 'mind', type: 'mind',
    en: ['Mind map', `Water
  Sources
    Rain
    Rivers
    Groundwater
  Uses
    Drinking
    Farming
    Factories
  Problems
    Pollution
    Falling water table
  Saving water
    Rainwater harvesting
    Repair leaking taps
    Drip irrigation`],
    hi: ['माइंड मैप', `पानी
  स्रोत
    बारिश
    नदियाँ
    भूजल
  उपयोग
    पीना
    खेती
    कारखाने
  समस्याएँ
    प्रदूषण
    नीचे जाता जलस्तर
  पानी की बचत
    वर्षा जल संचयन
    टपकते नल ठीक करना
    ड्रिप सिंचाई`],
  },
];
