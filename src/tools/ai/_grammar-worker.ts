/** Worker of the grammar checker: loads the Harper engine once and checks text off the main thread. */
import { LocalLinter, createBinaryModuleFromUrl } from 'harper.js';
import { slimBinary } from 'harper.js/slimBinary';
import { findMistakes, indianWords } from './_grammar-india';

const scope = self as any;
/** Size of the engine after unpacking. Servers send it compressed, so the length header does not help. */
const ENGINE_BYTES = 20317998;

export interface Finding {
  start: number;
  end: number;
  text: string;
  kind: string;
  rule: string;
  message: string;
  fixes: string[];
}

let linter: any = null;
/** Results per paragraph, so that typing in one paragraph does not check the whole text again. */
let done = new Map<string, Finding[]>();

/** Rules that disturb more than they help in everyday text. */
const OFF = ['NumericRangeEnDash', 'ExpandMemoryShorthands', 'ExpandTimeShorthands', 'OxfordComma', 'NoOxfordComma'];

async function load() {
  const res = await fetch(slimBinary.url);
  if (!res.ok || !res.body) throw new Error(`download HTTP ${res.status}`);
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let n = 0;
  const reader = res.body.getReader();
  for (;;) {
    const { done: end, value } = await reader.read();
    if (end) break;
    parts.push(value);
    n += value.length;
    scope.postMessage({ type: 'load', done: Math.min(1, n / ENGINE_BYTES) });
  }
  const url = URL.createObjectURL(new Blob(parts, { type: 'application/wasm' }));
  try {
    linter = new LocalLinter({ binary: createBinaryModuleFromUrl(url, 'slim'), dialect: 4 });
    await linter.setup();
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function configure(dialect: number, words: string[]) {
  done = new Map();
  await linter.setDialect(dialect);
  await linter.clearWords();
  await linter.importWords([...indianWords(), ...words.flatMap((w) => [w, w[0].toUpperCase() + w.slice(1)])]);
  const config = await linter.getLintConfig();
  for (const k of OFF) if (k in config) config[k] = false;
  await linter.setLintConfig(config);
}

/** Renamed cities keep the old name in names such as IIT Bombay and Madras High Court. */
const OLD_NAME = /(?:IIT|IIT-|University of) $/;
const OLD_NAME_NEXT = /^ (?:High Court|Stock|University|Presidency|Christian|Medical|Gymkhana|Hospital|Talkies|Pak|Dasara|Palace|Club)/;

async function lintPart(text: string, markdown: boolean): Promise<Finding[]> {
  // A "word" of thousands of letters (pasted data) stops the engine. It sees digits in its place.
  const safe = text.replace(/[\p{L}\p{M}]{120,}/gu, (w) => '1'.repeat(w.length));
  const groups: Record<string, any[]> = await linter.organizedLints(safe, { language: markdown ? 'markdown' : 'plaintext' });
  // JavaScript counts an emoji as two characters. The engine may count it as one: then the place is looked up here.
  let map: number[] | null = null;
  if (/[\ud800-\udbff]/.test(text)) {
    map = [];
    let at = 0;
    for (const c of text) {
      map.push(at);
      at += c.length;
    }
    map.push(at);
  }
  const capitals = !/\p{Ll}/u.test(text);
  const out: Finding[] = [];
  for (const [rule, list] of Object.entries(groups))
    for (const l of list) {
      const s = l.span();
      const said = l.get_problem_text();
      const own = !map || text.slice(s.start, s.end) === said;
      const start = own ? s.start : map![s.start];
      const end = own ? s.end : map![s.end];
      const problem = text.slice(start, end);
      if (problem !== said) continue; // better no mark than one in the wrong place
      const kind = l.lint_kind();
      const fixes: string[] = l.suggestions().map((x: any) => (x.kind() === 1 ? '' : x.kind() === 2 ? problem + x.get_replacement_text() : x.get_replacement_text()));
      if (/^[ap]$/i.test(problem) && /^[ap]\.\s?m\b/i.test(text.slice(start, start + 5))) continue; // the a in "10 a.m."
      if (/officially known as/.test(l.message()) && (OLD_NAME.test(text.slice(0, start)) || OLD_NAME_NEXT.test(text.slice(end)))) continue;
      if (problem === 'TVS') continue;
      const message = l.message().replace(/`([^`]*)`/g, '"$1"');
      l.free?.();
      if (kind === 'Spelling') {
        // Initials such as the B in "B.Com", and codes with digits, are not misspelled words.
        if (/^\p{L}\.?$/u.test(problem) || /\d/.test(problem)) continue;
        // Short forms such as JAC or NHAI. In a text in capitals only they can not be told apart.
        if (!capitals && /^\p{Lu}{2,6}s?$/u.test(problem)) continue;
        const near = (f: string) => (f.toLowerCase() === problem.toLowerCase() ? 0 : 1);
        // For unknown names the word list can offer something rude.
        for (let i = fixes.length - 1; i >= 0; i--) if (/^(wank|fuck|shit|cunt|bitch|bastard|slut|whore|dick|cock|penis|arse|ass(es)?$|tits?$|porn|nigg|fag)/i.test(fixes[i])) fixes.splice(i, 1);
        fixes.sort((a, b) => near(a) - near(b));
      }
      out.push({ start, end, text: problem, kind, rule, message, fixes: [...new Set(fixes)].slice(0, 4) });
    }
  for (const x of findMistakes(text)) if (!out.some((o) => o.start < x.end && o.end > x.start)) out.push({ start: x.start, end: x.end, text: x.text, kind: x.kind, rule: 'own:' + x.note.slice(0, 20), message: x.note, fixes: x.fixes });
  return out;
}

async function lint(text: string, markdown: boolean): Promise<Finding[]> {
  if (markdown) return lintPart(text, true);
  const out: Finding[] = [];
  const kept = new Map<string, Finding[]>();
  for (const m of text.matchAll(/[^\n]+/g)) {
    if (!m[0].trim()) continue;
    const list = done.get(m[0]) ?? kept.get(m[0]) ?? (await lintPart(m[0], false));
    kept.set(m[0], list);
    for (const f of list) out.push({ ...f, start: f.start + m.index, end: f.end + m.index });
  }
  done = kept;
  return out;
}

scope.onmessage = async (e: MessageEvent<any>) => {
  const m = e.data;
  try {
    if (m.op === 'setup') {
      if (!linter) await load();
      await configure(m.dialect, m.words);
      scope.postMessage({ type: 'ready' });
    } else if (m.op === 'lint') {
      const findings = await lint(m.text, m.markdown);
      const english = await linter.isLikelyEnglish(m.text);
      scope.postMessage({ type: 'done', id: m.id, findings, english });
    }
  } catch (err: any) {
    scope.postMessage({ type: 'error', id: m.id, message: String(err?.message ?? err) });
  }
};

export {};
