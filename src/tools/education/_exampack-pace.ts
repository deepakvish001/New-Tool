/**
 * Keeps a dictation at an exact speed. The voice of a browser has no words-a-minute setting, so the text is spoken in
 * short phrases, each with its own starting time. The rate of every phrase is chosen from how long this voice really
 * took for the phrases before, and a phrase that ends early is followed by a short silence. Small errors never add up.
 */
export interface Phrase {
  text: string;
  words: number;
  /** Words before this phrase. */
  at: number;
}
export function phrasesOf(text: string, size = 7): Phrase[] {
  const out: Phrase[] = [];
  let at = 0;
  let part: string[] = [];
  const push = () => {
    if (!part.length) return;
    out.push({ text: part.join(' '), words: part.length, at });
    at += part.length;
    part = [];
  };
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  words.forEach((w, i) => {
    // A lone dash or danda is not a word: it belongs to the word before it.
    if (part.length && /^[-–—।॥.,;:!?]+$/.test(w)) return void (part[part.length - 1] += w);
    part.push(w);
    const left = words.length - i - 1;
    if (/[.!?।॥;:]$/.test(w) || (/,$/.test(w) && part.length >= 4) || (part.length >= size && left > 2)) push();
  });
  push();
  return out;
}
/** Phrases from the start up to a number of words. */
export function cutAt(all: Phrase[], words: number): Phrase[] {
  const i = all.findIndex((p) => p.at + p.words >= words);
  return i < 0 ? all : all.slice(0, i + 1);
}
export const countWords = (p: Phrase[]) => (p.length ? p[p.length - 1].at + p[p.length - 1].words : 0);

export interface Voice {
  /** Speak now. `end` is called once when it is over; `start` when the sound begins. */
  speak(text: string, rate: number, start: () => void, end: (error?: string) => void): void;
  cancel(): void;
}
export interface PaceState {
  /** Phrase that is spoken now. */
  i: number;
  /** Seconds of the plan that are over, and all seconds. */
  sec: number;
  total: number;
  /** Real speed so far, words a minute. */
  wpm: number;
}
export interface Pacer {
  start(): void;
  pause(): void;
  resume(): void;
  stop(): void;
  state(): PaceState;
}
const MIN = 0.5;
const MAX = 2.2;
export function pacer(list: Phrase[], wpm: number, voice: Voice, o: { chars?: number; phrase?: (i: number) => void; done: (r: { wpm: number; seconds: number; late: boolean }) => void; fail: (message: string) => void }): Pacer {
  const ms = (words: number) => (words / wpm) * 60000;
  /** Milliseconds a character takes at rate 1, learned while speaking. */
  let perChar = o.chars ?? 68;
  let zero = 0; // time of word 0 in the plan
  let i = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let run = 0;
  let paused = 0;
  let live = false;
  let lateCount = 0;
  let overAt = 0;
  let fails = 0;
  let spoken = 0;
  const chars = list.reduce((n, p) => n + p.text.length, 0);
  const now = () => performance.now();
  const say = () => {
    if (!live) return;
    if (i >= list.length) {
      live = false;
      const sec = (overAt - zero) / 1000;
      return o.done({ wpm: (countWords(list) / sec) * 60, seconds: sec, late: lateCount > list.length * 0.2 });
    }
    const p = list[i];
    const due = zero + ms(p.at);
    const wait = due - now();
    if (wait > 4) return void (timer = setTimeout(say, wait));
    const my = ++run;
    const end = zero + ms(p.at + p.words);
    // A little silence stays at the end of a sentence, as when a person dictates.
    const pause = /[.!?।]$/.test(p.text) ? Math.min(260, ms(p.words) * 0.1) : 50;
    const room = Math.max(250, end - now() - pause);
    const want = (p.text.length * perChar + 120) / room;
    // Close to the usual rate of this dictation, so the voice does not drag or rush: the rest is silence.
    const usual = (chars * perChar) / (ms(countWords(list)) * 0.95);
    const rate = Math.max(MIN, Math.min(MAX, Math.max(usual * 0.8, Math.min(usual * 1.45, want))));
    if (want > MAX * 1.08) lateCount++;
    const began = now();
    let sound = began;
    let over = false;
    o.phrase?.(i);
    const finish = (error?: string) => {
      if (over || my !== run || !live) return;
      over = true;
      clearTimeout(guard);
      if (error) {
        if (++fails > 2) {
          live = false;
          return o.fail(error);
        }
      } else {
        fails = 0;
        const took = now() - sound;
        if (took > 120) {
          const seen = (took * rate - 100) / Math.max(4, p.text.length);
          if (seen > 15 && seen < 260) {
            perChar += (seen - perChar) * (spoken < 3 ? 0.6 : 0.3);
            spoken++;
          }
        }
      }
      overAt = Math.max(now(), Math.min(end, now() + pause));
      i++;
      say();
    };
    // Some browsers forget to tell that a phrase is over.
    const guard = setTimeout(() => {
      voice.cancel();
      finish();
    }, ((p.text.length * perChar) / rate) * 2.5 + 4000);
    voice.speak(p.text, Math.round(rate * 100) / 100, () => (sound = now()), finish);
  };
  return {
    start() {
      i = 0;
      zero = now();
      live = true;
      say();
    },
    pause() {
      if (!live || paused) return;
      paused = now();
      run++;
      live = false;
      clearTimeout(timer);
      voice.cancel();
    },
    resume() {
      if (!paused) return;
      paused = 0;
      live = true;
      // The phrase that was cut off is said again from its beginning.
      zero = now() - ms(list[Math.min(i, list.length - 1)].at);
      say();
    },
    stop() {
      live = false;
      run++;
      clearTimeout(timer);
      voice.cancel();
    },
    state() {
      const t = paused ? ms(list[Math.min(i, list.length - 1)].at) : live ? now() - zero : 0;
      const p = list[Math.min(i, list.length - 1)];
      return { i, sec: Math.max(0, t) / 1000, total: ms(countWords(list)) / 1000, wpm: t > 3000 && p ? (p.at / Math.max(1, t)) * 60000 : 0 };
    },
  };
}

/** The voice of the browser. */
export function browserVoice(v: SpeechSynthesisVoice | null, lang: string): Voice {
  const s = window.speechSynthesis;
  let keep: SpeechSynthesisUtterance | null = null; // Chrome drops the events of a phrase nobody holds
  return {
    speak(text, rate, start, end) {
      const u = new SpeechSynthesisUtterance(text);
      keep = u;
      if (v) u.voice = v;
      u.lang = v?.lang ?? lang;
      u.rate = rate;
      u.onstart = start;
      u.onend = () => end();
      u.onerror = (e) => {
        if (e.error === 'interrupted' || e.error === 'canceled') return;
        end(e.error === 'not-allowed' ? 'The browser did not allow the voice. Press "Start" again.' : 'The voice of this browser stopped. Choose another voice, or use an audio file.');
      };
      s.speak(u);
      void keep;
    },
    cancel: () => s.cancel(),
  };
}
