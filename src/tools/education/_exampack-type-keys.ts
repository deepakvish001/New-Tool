/**
 * Hindi keyboards of the typing exams, worked out in the page so that nothing has to be installed:
 * Remington Gail (Mangal, Unicode), InScript, and the keys of Kruti Dev 010. Remington Gail follows the table of the
 * open Keyman keyboard "Remington GAIL" by SIL, but in the order of Hindi Indic Input 3 and of the old typewriters:
 * ि before the letter, reph after it.
 */
import { krutiToUnicode, unicodeToKruti } from '../india/_indialang-kruti';

export type LayoutId = 'gail' | 'inscript' | 'kruti' | 'system';
/** [KeyboardEvent.code, normal, with Shift, name of the key] */
export type Key = [string, string, string, string];

const CODES: [string, string, string][][] = [
  [['Backquote', '`', '~'], ['Digit1', '1', '!'], ['Digit2', '2', '@'], ['Digit3', '3', '#'], ['Digit4', '4', '$'], ['Digit5', '5', '%'], ['Digit6', '6', '^'], ['Digit7', '7', '&'], ['Digit8', '8', '*'], ['Digit9', '9', '('], ['Digit0', '0', ')'], ['Minus', '-', '_'], ['Equal', '=', '+']],
  [['KeyQ', 'q', 'Q'], ['KeyW', 'w', 'W'], ['KeyE', 'e', 'E'], ['KeyR', 'r', 'R'], ['KeyT', 't', 'T'], ['KeyY', 'y', 'Y'], ['KeyU', 'u', 'U'], ['KeyI', 'i', 'I'], ['KeyO', 'o', 'O'], ['KeyP', 'p', 'P'], ['BracketLeft', '[', '{'], ['BracketRight', ']', '}'], ['Backslash', '\\', '|']],
  [['KeyA', 'a', 'A'], ['KeyS', 's', 'S'], ['KeyD', 'd', 'D'], ['KeyF', 'f', 'F'], ['KeyG', 'g', 'G'], ['KeyH', 'h', 'H'], ['KeyJ', 'j', 'J'], ['KeyK', 'k', 'K'], ['KeyL', 'l', 'L'], ['Semicolon', ';', ':'], ['Quote', "'", '"']],
  [['KeyZ', 'z', 'Z'], ['KeyX', 'x', 'X'], ['KeyC', 'c', 'C'], ['KeyV', 'v', 'V'], ['KeyB', 'b', 'B'], ['KeyN', 'n', 'N'], ['KeyM', 'm', 'M'], ['Comma', ',', '<'], ['Period', '.', '>'], ['Slash', '/', '?']],
];
/** Remington Gail: what every character of the US keyboard gives. Half letters end in ्. */
const GAIL: Record<string, string> = {
  '`': '़', '~': 'द्य', '!': '।', '@': '/', '#': 'ः', $: '*', '%': '-', '^': '‘', '&': '’', '*': 'द्ध', '(': 'त्र', ')': 'ऋ', '-': ';', _: '.', '=': 'ृ', '+': '्',
  q: 'ु', Q: 'फ', w: 'ू', W: 'ॅ', e: 'म', E: 'म्', r: 'त', R: 'त्', t: 'ज', T: 'ज्', y: 'ल', Y: 'ल्', u: 'न', U: 'न्', i: 'प', I: 'प्', o: 'व', O: 'व्', p: 'च', P: 'च्', '[': 'ख्', '{': 'क्ष्', ']': ',', '}': 'द्व', '\\': '(', '|': ')',
  a: 'ं', A: 'ा', s: 'े', S: 'ै', d: 'क', D: 'क्', f: 'ि', F: 'थ्', g: 'ह', G: 'ळ', h: 'ी', H: 'भ्', j: 'र', J: 'श्र', k: 'ा', K: 'ज्ञ', l: 'स', L: 'स्', ';': 'य', ':': 'रू', "'": 'श्', '"': 'ष्',
  z: '्र', Z: 'R', x: 'ग', X: 'ग्', c: 'ब', C: 'ब्', v: 'अ', V: 'ट', b: 'इ', B: 'ठ', n: 'द', N: 'छ', m: 'उ', M: 'ड', ',': 'ए', '<': 'ढ', '.': 'ण्', '>': 'झ', '/': 'ध्', '?': 'घ्',
};
/** InScript, the standard layout of the government. */
const INSCRIPT: Record<string, string> = {
  '`': 'ॊ', '~': 'ऒ', '!': 'ऍ', '@': 'ॅ', '#': '्र', $: 'र्', '%': 'ज्ञ', '^': 'त्र', '&': 'क्ष', '*': 'श्र', '(': '(', ')': ')', '-': '-', _: 'ः', '=': 'ृ', '+': 'ऋ',
  q: 'ौ', Q: 'औ', w: 'ै', W: 'ऐ', e: 'ा', E: 'आ', r: 'ी', R: 'ई', t: 'ू', T: 'ऊ', y: 'ब', Y: 'भ', u: 'ह', U: 'ङ', i: 'ग', I: 'घ', o: 'द', O: 'ध', p: 'ज', P: 'झ', '[': 'ड', '{': 'ढ', ']': '़', '}': 'ञ', '\\': 'ॉ', '|': 'ऑ',
  a: 'ो', A: 'ओ', s: 'े', S: 'ए', d: '्', D: 'अ', f: 'ि', F: 'इ', g: 'ु', G: 'उ', h: 'प', H: 'फ', j: 'र', J: 'ऱ', k: 'क', K: 'ख', l: 'त', L: 'थ', ';': 'च', ':': 'छ', "'": 'ट', '"': 'ठ',
  z: 'ॆ', Z: 'ऎ', x: 'ं', X: 'ँ', c: 'म', C: 'ण', v: 'न', V: 'ऩ', b: 'व', B: 'ऴ', n: 'ल', N: 'ळ', m: 'स', M: 'श', ',': ',', '<': 'ष', '.': '.', '>': '।', '/': 'य', '?': 'य़',
};
const H = '्';
const NUK = '़';
const C = `[क-हऩऱऴ]${NUK}?`;
const CLUSTER = `${C}(?:${H}${C})*`;
export const norm = (s: string) => s.normalize('NFC').replace(/[\u200b-\u200d\ufeff]/g, '').replace(/़्/g, '़्').replace(/[‘’`´]/g, "'").replace(/[“”]/g, '"').replace(/[–—−]/g, '-').replace(/\|/g, '।').replace(/\u00a0/g, ' ');

/** Typewriter order to Unicode for one word typed on Remington Gail. */
function gailWord(tokens: string): string {
  let out = '';
  for (const t of tokens) out += GAIL[t] ?? t;
  // Half letter + ा = full letter; vowels put together from parts.
  out = out.replace(/्ा/g, '').replace(/ॅं|ंॅ/g, 'ँ').replace(/ाे/g, 'ो').replace(/ाै/g, 'ौ').replace(/ाॅ/g, 'ॉ').replace(/अा/g, 'आ').replace(/आे|अो/g, 'ओ').replace(/आै|अौ/g, 'औ').replace(/आॅ|अॉ/g, 'ऑ').replace(/एे/g, 'ऐ').replace(/एॅ/g, 'ऍ').replace(/उु/g, 'ऊ').replace(/इR/g, 'ई')
    .replace(/।।/g, '॥').replace(/‘‘/g, '“').replace(/’’/g, '”');
  out = out.replace(/ृृ/g, 'ॄ');
  // ि goes behind the letters it was typed before; a half letter waits for the next one.
  out = out.replace(new RegExp(`ि(${CLUSTER})(?!${H})`, 'g'), '$1ि');
  out = out.replace(/ि((?:[क-ह]़?्)+)$/, '$1ि');
  // Reph was typed after the syllable.
  out = out.replace(new RegExp(`(${CLUSTER})([ािीुूृेैोौॅॉ]*)([ंँः]*)R`, 'g'), `र${H}$1$2$3`).replace(/R/g, `र${H}`);
  return out.replace(/([ंँ])([ािीुूृेैोौॅॉ]+)/g, '$2$1');
}
export function compose(layout: LayoutId, tokens: string): string {
  if (layout === 'gail') return gailWord(tokens);
  if (layout === 'inscript') return [...tokens].map((t) => INSCRIPT[t] ?? t).join('').replace(/़्र/g, '़्र');
  if (layout === 'kruti') {
    // ऊ and ँ have no key of their own; both are put together as on the typewriter.
    // A reph ends its syllable, so an ि that follows it belongs to the next one.
    return tokens.replace(/mq/g, 'Å').replace(/Wa|aW/g, '¡').split(/(?<=Z[a]?)(?=f)/).map((t, i, all) => krutiToUnicode(t, { smartColon: i === all.length - 1 })).join('');
  }
  return tokens;
}

// ---------------------------------------------------------------------------
// Unicode back to keys: for the key hint and the count of key strokes
// ---------------------------------------------------------------------------
const reverse = (m: Record<string, string>) => {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(m)) if (!(v in out)) out[v] = k;
  return out;
};
const G = reverse(GAIL);
const I = reverse(INSCRIPT);
const VOWEL: Record<string, string> = { आ: 'vk', ई: 'bZ', ऊ: 'mq', ऐ: ',s', ओ: 'vks', औ: 'vkS', ऑ: 'vkW', ऍ: ',W', 'ो': 'ks', 'ौ': 'kS', 'ॉ': 'kW', 'ँ': 'Wa', '"': '^^', "'": '^', '॥': '!!', '।': '!', 'ा': 'k' };
function gailKeys(word: string): string | null {
  const re = new RegExp(`(${CLUSTER})(${H}?)([ािीुूृेैोौॅॉ]?)([ंँः]*)|([\\s\\S])`, 'g');
  let out = '';
  const sign = (c: string): string | null => VOWEL[c] ?? G[c] ?? (/[0-9]/.test(c) ? c : null);
  const letter = (c: string, half: boolean): string | null => {
    // Letters that exist only as a half form get ा to become full, letters that exist only full get the halant.
    const nuk = c.endsWith(NUK);
    const b = nuk ? c[0] : c;
    let k: string | null = null;
    if (half) k = !nuk && G[b + H] ? G[b + H] : null;
    else k = G[b] ?? (G[b + H] ? G[b + H] + 'k' : null);
    if (half && k === null) {
      const full = G[b] ?? (G[b + H] ? G[b + H] + 'k' : null);
      k = full === null ? null : full + (nuk ? '`' : '') + '+';
    } else if (k !== null && nuk) k += '`';
    return k;
  };
  for (const m of word.matchAll(re)) {
    if (m[5] !== undefined) {
      const k = sign(m[5]);
      if (k === null) return null;
      out += k;
      continue;
    }
    let cons = m[1].split(H);
    let reph = '';
    if (cons.length > 1 && cons[0] === 'र') {
      reph = 'Z';
      cons = cons.slice(1);
    }
    let body = '';
    let matra = m[3];
    if (!m[2] && cons.length === 1 && cons[0] === 'र' && matra === 'ू') {
      body = ':';
      matra = '';
    } else for (let i = 0; i < cons.length; i++) {
      const lastOne = i === cons.length - 1;
      const half = !lastOne || !!m[2];
      const two = cons.slice(i, i + 2).join(H);
      const twoFull = i + 2 === cons.length && !m[2];
      if (cons.length - i >= 2 && twoFull && G[two]) {
        body += G[two];
        i++;
      } else if (cons.length - i >= 2 && G[two + H]) {
        body += G[two + H] + (twoFull ? 'k' : '');
        i++;
      } else if (i && cons[i] === 'र' && !half) body += 'z';
      else {
        // Before र the letter stays full, because the key for ्र brings the halant.
        const k = letter(cons[i], half && !(cons[i + 1] === 'र' && i + 2 === cons.length && !m[2]));
        if (k === null) return null;
        body += k;
      }
    }
    const signs: (string | null)[] = [...m[4]].map((c) => sign(c));
    if (signs.includes(null)) return null;
    const mk = matra && matra !== 'ि' ? sign(matra) : '';
    if (mk === null) return null;
    out += (matra === 'ि' ? 'f' : '') + body + mk + reph + signs.join('');
  }
  return out;
}
/** Key characters (US keyboard) that type this word, or null when a sign has no key. */
export function keysFor(layout: LayoutId, word: string): string | null {
  const w = norm(word);
  if (layout === 'system') return w;
  if (layout === 'inscript') {
    let out = '';
    for (const c of w) {
      const k = I[c] ?? (/[0-9]/.test(c) ? c : c === '?' ? '?' : null);
      if (k === null) return null;
      out += k;
    }
    return out;
  }
  if (layout === 'kruti') {
    const EASY: Record<string, string> = { ç: 'iz', Ø: 'dz', æ: 'nz', Ý: 'Qz', Ù: 'RR', '¶': 'Q~', í: 'n~n', é: 'Uu', à: 'g~u', á: 'g~;', ã: 'g~e', ê: 'V~V', ë: 'V~B', ì: 'M~M', ï: 'M~<', '–': 'n`', Ñ: 'd`', â: 'g`', ª: '~j', î: '~;', Å: 'mq', '¡': 'Wa', '·': '·' };
    const k = [...unicodeToKruti(w).replace(/Ùk/g, 'Rr')].map((c) => EASY[c] ?? c).join('');
    return norm(compose('kruti', k)) === w ? k : unicodeToKruti(w);
  }
  const k = gailKeys(w);
  return k !== null && norm(compose('gail', k)) === w ? k : null;
}

export function rowsOf(layout: LayoutId): Key[][] {
  const show = (c: string) => {
    if (layout === 'system') return /[a-z]/.test(c) ? c : c;
    if (layout === 'kruti') {
      if (c === 'Z') return 'र्';
      if (c === 'f') return 'ि';
      if (c === 'z') return '्र';
      if (c === '~') return H;
      return /[0-9]/.test(c) ? c : krutiToUnicode(c, { smartColon: false });
    }
    const v = (layout === 'gail' ? GAIL : INSCRIPT)[c] ?? c;
    return v === 'R' ? 'र्' : v;
  };
  return CODES.map((r) => r.map(([code, a, b]) => [code, show(a), show(b), a] as Key));
}
const BY_CHAR = new Map<string, { code: string; shift: boolean }>();
for (const [code, a, b] of CODES.flat()) BY_CHAR.set(a, { code, shift: false }).set(b, { code, shift: true });
export const keyOf = (c: string) => (c === ' ' ? { code: 'Space', shift: false } : BY_CHAR.get(c));
const US = new Map(CODES.flat().map(([code, a, b]) => [code, [a, b] as const]));

// ---------------------------------------------------------------------------
// Typing into a text box with one of these keyboards
// ---------------------------------------------------------------------------
export interface Typer {
  layout: LayoutId;
  /** Key characters of the word being typed. */
  word(): string;
  /** Type one key character from the keyboard on the screen. */
  press(c: string): void;
  back(): void;
  reset(): void;
  /** Keys pressed so far, corrections included. */
  presses: number;
  backs: number;
  destroy(): void;
}
export function typer(ta: HTMLTextAreaElement, layout: LayoutId, o: { back: () => boolean; change: () => void }): Typer {
  let tokens = '';
  let start = 0;
  let shown = '';
  const fresh = () => {
    tokens = '';
    shown = '';
    start = ta.selectionStart;
  };
  // The word under the caret is rewritten as long as the caret has not been moved.
  const at = () => ta.selectionStart === ta.selectionEnd && ta.selectionStart === start + shown.length && ta.value.slice(start, start + shown.length) === shown;
  const put = (text: string) => {
    ta.setRangeText(text, start, start + shown.length, 'end');
    shown = text;
    const p = start + text.length;
    ta.setSelectionRange(p, p);
  };
  const t: Typer = {
    layout, presses: 0, backs: 0,
    word: () => tokens,
    press(c) {
      if (ta.readOnly || ta.disabled) return;
      t.presses++;
      if (!at()) {
        if (ta.selectionStart !== ta.selectionEnd) ta.setRangeText('', ta.selectionStart, ta.selectionEnd, 'end');
        fresh();
      }
      if (c === ' ' || c === '\n') {
        fresh();
        ta.setRangeText(c, start, start, 'end');
        fresh();
      } else {
        tokens += c;
        put(compose(layout, tokens));
      }
      o.change();
    },
    back() {
      if (ta.readOnly || ta.disabled || !o.back()) return;
      t.backs++;
      if (tokens && at()) {
        tokens = tokens.slice(0, -1);
        put(compose(layout, tokens));
      } else {
        const a = ta.selectionStart;
        if (a !== ta.selectionEnd) ta.setRangeText('', a, ta.selectionEnd, 'end');
        else if (a > 0) ta.setRangeText('', a - 1, a, 'end');
        fresh();
      }
      o.change();
    },
    reset: () => {
      fresh();
      t.presses = t.backs = 0;
    },
    destroy: () => {
      ta.removeEventListener('keydown', down);
      ta.removeEventListener('beforeinput', extra);
    },
  };
  const down = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.isComposing) return;
    if (e.key === 'Backspace') {
      e.preventDefault();
      return t.back();
    }
    if (layout === 'system' || e.altKey) return;
    if (e.key === 'Enter') return e.preventDefault(), t.press('\n');
    if (e.code === 'Space') return e.preventDefault(), t.press(' ');
    const u = US.get(e.code);
    if (!u) return;
    e.preventDefault();
    const caps = /^Key/.test(e.code) && e.getModifierState('CapsLock');
    t.press(u[Number(e.shiftKey !== caps)]);
  };
  // Characters typed with Alt and the number pad (Kruti Dev), or by a phone keyboard that sends no key codes.
  const extra = (e: InputEvent) => {
    if (e.inputType !== 'insertText' || !e.data || [...e.data].length !== 1 || !e.cancelable) return;
    e.preventDefault();
    t.press(e.data);
  };
  if (layout !== 'system') {
    ta.addEventListener('keydown', down);
    ta.addEventListener('beforeinput', extra);
  }
  return t;
}
