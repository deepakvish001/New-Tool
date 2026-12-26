/** Dictation for shorthand practice: an exact speed, then a timed transcription and the mistakes. */
import type { ToolMount } from '../types';
import { h, stack, panel, button, field, select, segmented, checkbox, numberInput, textarea, setChildren, notice, toast, statGrid, table, debounce, fmt, dropzone, progressBar } from '../../lib/ui';
import { compare, wordsOf } from './_exampack-compare';
import { browserVoice, countWords, cutAt, pacer, phrasesOf, type Pacer, type Phrase } from './_exampack-pace';
import { ENGLISH } from './_exampack-passages-en';
import { HINDI, type Passage } from './_exampack-passages-hi';
import { STENO_EN, STENO_HI } from './_exampack-passages-steno';
import { board, clock, graph, kinds, review, typeStyle, type Board } from './_exampack-type-ui';
import { typer, type LayoutId, type Typer } from './_exampack-type-keys';
import { list, num, one, store, str } from './_exampack-store';

type Lang = 'hi' | 'en';
interface Entry {
  at: number;
  lang: Lang;
  wpm: number;
  words: number;
  err: number;
  full: number;
  half: number;
}
interface Saved {
  lang: Lang;
  wpm: number;
  /** Minutes, 0 = the whole passage once. */
  len: number;
  pass: string;
  own: string;
  voice: Record<Lang, string>;
  layout: LayoutId;
  show: boolean;
  /** Minutes for writing, 0 = by the usual table. */
  write: number;
  log: Entry[];
  /** A transcription that is not checked yet: closing the page must not lose an hour of typing. */
  open: Draft | null;
}
interface Draft {
  lang: Lang;
  master: string;
  spoken: number;
  /** Seconds of writing time: all, and used so far. */
  all: number;
  used: number;
  text: string;
}
/** Transcription minutes of the SSC stenographer test for 10 minutes of dictation. */
const WRITE: Record<Lang, [number, number]> = { en: [50, 40], hi: [65, 55] };
const usual = (lang: Lang, wpm: number, minutes: number) => Math.max(3, Math.round((WRITE[lang][wpm >= 100 ? 1 : 0] * minutes) / 10));
const touch = () => matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
const SPEEDS = [60, 70, 80, 90, 100, 110, 120, 130, 140];

const mount: ToolMount = (root, ctx) => {
  typeStyle();
  const L = ['gail', 'inscript', 'kruti', 'system'] as const;
  const db = store<Saved>('steno', (x) => ({
    lang: one(x?.lang, ['hi', 'en'] as const, document.documentElement.lang.startsWith('hi') ? 'hi' : 'en'), wpm: num(x?.wpm, 40, 200, 80), len: num(x?.len, 0, 15, 0), pass: str(x?.pass, 20), own: str(x?.own, 60000),
    voice: { hi: str(x?.voice?.hi, 300), en: str(x?.voice?.en, 300) }, layout: one(x?.layout, L, 'system'), show: !!x?.show, write: num(x?.write, 0, 180, 0),
    log: list(x?.log).slice(-500).filter((e) => Number.isFinite(e?.at) && Number.isFinite(e?.err)).map((e): Entry => ({ at: e.at, lang: one(e.lang, ['hi', 'en'] as const, 'hi'), wpm: num(e.wpm, 0, 400, 0), words: num(e.words, 0, 20000, 0), err: num(e.err, 0, 1000, 0), full: num(e.full, 0, 9999, 0), half: num(e.half, 0, 9999, 0) })),
    open: x?.open && str(x.open.text, 100000).trim() ? { lang: one(x.open.lang, ['hi', 'en'] as const, 'hi'), master: str(x.open.master, 100000), spoken: num(x.open.spoken, 0, 400, 0), all: num(x.open.all, 60, 10800, 1800), used: num(x.open.used, 0, 10800, 0), text: str(x.open.text, 100000) } : null,
  }));
  const s = () => db.value;
  const save = debounce(() => db.save(), 300);
  const synth: SpeechSynthesis | undefined = window.speechSynthesis;
  const groups = (): { steno: Passage[]; more: Passage[] } => (s().lang === 'hi' ? { steno: STENO_HI, more: HINDI } : { steno: STENO_EN, more: ENGLISH });
  const all = () => [...groups().steno, ...groups().more];

  // ---- what is dictated
  let source: 'voice' | 'file' = 'voice';
  function plan(): Phrase[] {
    const v = s();
    if (v.pass === 'own') {
      const p = phrasesOf(v.own);
      return v.len ? cutAt(p, v.len * v.wpm) : p;
    }
    const list = all();
    const i = Math.max(0, list.findIndex((p) => p.id === v.pass));
    if (!v.len) return phrasesOf(list[i].text);
    // Long dictations go on with the next passages.
    const text: string[] = [];
    for (let k = 0, n = 0; k < list.length && n < v.len * v.wpm; k++) {
      const t = list[(i + k) % list.length].text;
      text.push(t);
      n += t.split(' ').length;
    }
    return cutAt(phrasesOf(text.join(' ')), v.len * v.wpm);
  }

  // ---- voices
  const voices = () => (synth?.getVoices() ?? []).filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(s().lang));
  /** Voices on the device come first, then Indian English. */
  const ranked = () => voices().sort((a, b) => Number(b.localService) - Number(a.localService) || Number(/IN$/i.test(b.lang)) - Number(/IN$/i.test(a.lang)) || a.name.localeCompare(b.name));
  const voice = () => {
    const l = ranked();
    return l.find((v) => v.voiceURI === s().voice[s().lang]) ?? l[0] ?? null;
  };

  // ---- parts of the page
  const setup = h('div', { class: 'tk-panel' });
  const voiceBox = h('div', { class: 'tk-col', style: 'gap:10px' });
  const play = h('div', { class: 'tk-panel' });
  const write = h('div');
  const out = h('div', { class: 'tk-col', style: 'gap:12px' });
  const logBox = h('div');

  let pace: Pacer | null = null;
  let mode: 'idle' | 'count' | 'run' | 'pause' = 'idle';
  let timer = 0;
  let master = '';
  let words = 0;
  let spoken = 0;

  // ---- own audio
  const audio = h('audio', { preload: 'auto' });
  let audioName = '';
  let audioUrl = '';
  let audioWords = 0;
  let audioText = '';
  const natural = () => (audioWords && Number.isFinite(audio.duration) && audio.duration > 0 ? (audioWords / audio.duration) * 60 : 0);
  let audioRate = 1;
  audio.addEventListener('loadedmetadata', () => paintSetup());
  audio.addEventListener('error', () => {
    if (!audioUrl) return;
    audioName = '';
    paintSetup();
    toast('This audio file could not be opened. Use MP3, M4A or WAV.', 'error', 4000);
  });
  audio.addEventListener('ended', () => mode === 'run' && ended(natural() ? natural() * audio.playbackRate : 0, false));

  const wake = { lock: null as any };
  const awake = async (on: boolean) => {
    try {
      if (on) wake.lock = await (navigator as any).wakeLock?.request('screen');
      else await wake.lock?.release();
    } catch {
      /* the screen may go dark, nothing else */
    }
  };

  // ---- dictation
  const bigClock = h('div', { class: 'xt-clock', role: 'timer' });
  const bar = progressBar();
  const info = h('div', { class: 'tk-hint' });
  const line = h('div', { class: 'xt-text', 'data-no-translate': '', style: 'min-height:4.2em' });
  const goBtn = button('Start', { icon: 'play', variant: 'primary', onClick: () => (mode === 'idle' ? begin() : mode === 'pause' ? resume() : hold()) });
  const stopBtn = button('Stop', { icon: 'square', onClick: () => stop(true) });
  const msg = h('div');
  const buttons = () => {
    const [ic, t] = mode === 'idle' ? ['play', 'Start'] : mode === 'pause' ? ['play', 'Go on'] : ['pause', 'Pause'];
    const b = button(t, { icon: ic, variant: 'primary' });
    goBtn.replaceChildren(...b.childNodes);
    goBtn.disabled = mode === 'count' || (source === 'file' && !audioName);
    stopBtn.disabled = mode === 'idle';
  };
  function paintPlay() {
    const p = source === 'voice' ? plan() : [];
    const sec = source === 'voice' ? (countWords(p) / s().wpm) * 60 : Number.isFinite(audio.duration) ? audio.duration / audioRate : 0;
    if (mode === 'idle') {
      bigClock.textContent = clock(sec);
      bar.set(0);
      info.textContent = source === 'voice' ? `${countWords(p)} words at ${s().wpm} words a minute` : '';
    }
    line.hidden = !s().show || source === 'file' || mode === 'idle';
    line.lang = s().lang;
    setChildren(play, h('div', { class: 'xt-top' }, bigClock, h('div', { class: 'tk-row' }, goBtn, stopBtn), info), bar, line, msg,
      h('div', { class: 'tk-hint' }, 'Take the dictation on paper. When it is over, the box for your transcription opens.'));
    buttons();
  }
  function count(from: number, then: () => void) {
    mode = 'count';
    paintPlay();
    let n = from;
    const tick = () => {
      if (mode !== 'count') return;
      if (!n) return then();
      bigClock.textContent = String(n);
      info.textContent = 'Get ready';
      beep(n === 1 ? 880 : 620);
      n--;
      timer = window.setTimeout(tick, 1000);
    };
    tick();
  }
  let ac: AudioContext | null = null;
  function beep(f: number) {
    try {
      ac ??= new AudioContext();
      void ac.resume();
      const g = ac.createGain();
      const w = ac.createOscillator();
      w.frequency.value = f;
      g.gain.setValueAtTime(0.12, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.16);
      w.connect(g).connect(ac.destination);
      w.start();
      w.stop(ac.currentTime + 0.17);
    } catch {
      /* no sound, the number is on the screen */
    }
  }
  function begin() {
    if (writing() && !confirm('Leave the transcription you are typing and start a new dictation?')) return;
    setChildren(msg);
    setChildren(out);
    setChildren(write);
    closeWrite();
    if (source === 'file') {
      if (!audioName) return;
      master = audioText;
      words = audioWords;
      void awake(true);
      return count(3, () => {
        audio.currentTime = 0;
        audio.playbackRate = audioRate;
        audio.play().then(() => {
          mode = 'run';
          paintPlay();
          follow();
        }, () => {
          mode = 'idle';
          paintPlay();
          setChildren(msg, notice('The browser did not allow the sound. Press "Start" again.', 'error'));
        });
      });
    }
    const p = plan();
    if (countWords(p) < 5) return void setChildren(msg, notice('Type or paste a passage with at least 5 words.', 'error'));
    if (!synth) return void setChildren(msg, notice('This browser can not speak. Use Chrome, Edge or Safari, or play an audio file.', 'error'));
    const v = voice();
    if (!v && voices().length === 0 && synth.getVoices().length) return void setChildren(msg, notice('There is no voice for this language on this device. See the help above, or play an audio file.', 'error'));
    master = p.map((x) => x.text).join(' ');
    words = countWords(p);
    synth.cancel();
    pace = pacer(p, s().wpm, browserVoice(v, s().lang === 'hi' ? 'hi-IN' : 'en-IN'), {
      chars: s().lang === 'hi' ? 78 : 64,
      phrase: (i) => {
        line.replaceChildren(...p.slice(Math.max(0, i - 2), i + 1).map((x, k, a) => h('span', { class: k === a.length - 1 ? '' : 'ok' }, x.text + ' ')));
      },
      done: (r) => ended(r.wpm, r.late),
      fail: (m) => {
        stop(false);
        setChildren(msg, notice(m, 'error'));
      },
    });
    void awake(true);
    // The first phrase must be asked for soon after the tap, or phones stay silent: an empty one opens the voice.
    synth.speak(new SpeechSynthesisUtterance(''));
    count(3, () => {
      mode = 'run';
      pace!.start();
      paintPlay();
      follow();
    });
  }
  function follow() {
    clearInterval(timer);
    timer = window.setInterval(() => {
      if (mode !== 'run') return;
      if (source === 'file') {
        const d = audio.duration || 1;
        bigClock.textContent = clock((d - audio.currentTime) / audio.playbackRate);
        bar.set(audio.currentTime / d);
        info.textContent = natural() ? `${fmt(natural() * audio.playbackRate, 0)} words a minute` : `${fmt(audio.playbackRate, 2)} times the speed of the recording`;
        return;
      }
      const st = pace!.state();
      bigClock.textContent = clock(st.total - st.sec);
      bar.set(st.sec / st.total);
      info.textContent = st.wpm ? `Speed so far: ${fmt(st.wpm, 0)} words a minute` : '';
    }, 250);
  }
  function hold() {
    if (mode !== 'run') return;
    mode = 'pause';
    if (source === 'file') audio.pause();
    else pace?.pause();
    info.textContent = 'Paused';
    buttons();
  }
  function resume() {
    mode = 'run';
    if (source === 'file') void audio.play();
    else pace?.resume();
    buttons();
  }
  function stop(ask: boolean) {
    const was = mode;
    clearInterval(timer);
    clearTimeout(timer);
    pace?.stop();
    audio.pause();
    pace = null;
    mode = 'idle';
    void awake(false);
    paintPlay();
    if (ask && was !== 'count' && was !== 'idle') setChildren(msg, notice('Stopped. Start again for the whole dictation.', 'info'));
  }
  function ended(wpm: number, late: boolean) {
    clearInterval(timer);
    pace = null;
    mode = 'idle';
    spoken = wpm;
    void awake(false);
    beep(520);
    paintPlay();
    setChildren(msg, wpm ? notice(`The dictation is over. Measured speed: ${fmt(wpm, 1)} words a minute.`, 'success') : notice('The dictation is over.', 'success'),
      late ? h('div', { style: 'margin-top:8px' }, notice('This voice could not keep the speed everywhere. Choose another voice or a lower speed.', 'warn')) : null);
    openWrite();
  }

  // ---- transcription
  let t: Typer | null = null;
  let kb: Board | null = null;
  let wTimer = 0;
  let box: HTMLTextAreaElement | null = null;
  const writing = () => !!box && !box.readOnly && !!box.value.trim();
  let keep = () => {};
  /** `leaving`: the page closes, so an unfinished transcription stays saved. */
  const closeWrite = (leaving = false) => {
    clearInterval(wTimer);
    if (leaving) keep();
    else s().open = null;
    keep = () => {};
    box = null;
    t?.destroy();
    kb?.destroy();
    t = kb = null;
  };
  function openWrite(draft?: Draft) {
    closeWrite();
    const v = s();
    const lang = draft?.lang ?? v.lang;
    const all = draft?.all ?? 60 * (v.write || usual(lang, source === 'voice' ? v.wpm : spoken || v.wpm, words ? words / (spoken || v.wpm) : (audio.duration || 300) / 60));
    const before = draft?.used ?? 0;
    const ta = textarea({ rows: 9, attrs: { autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', 'data-gramm': 'false', lang, 'aria-label': 'Your transcription' }, placeholder: 'Type your transcription here' });
    ta.className = 'tk-textarea xt-in';
    ta.value = draft?.text ?? '';
    box = ta;
    ta.addEventListener('paste', (e) => {
      e.preventDefault();
      toast('Pasting is switched off in the test.');
    });
    const time = h('div', { class: 'xt-clock', role: 'timer', 'aria-label': 'Time left' }, clock(all - before));
    const began = performance.now();
    const used = () => before + (performance.now() - began) / 1000;
    let kept = ta.value;
    keep = () => {
      if (!ta.readOnly) s().open = ta.value.trim() ? { lang, master, spoken, all, used: used(), text: ta.value } : null;
    };
    const kbBox = h('div');
    const layout = (): LayoutId => (lang === 'en' ? 'system' : v.layout);
    const lay = () => {
      t?.destroy();
      kb?.destroy();
      kb = null;
      t = typer(ta, layout(), { back: () => true, change: () => undefined });
      ta.inputMode = layout() !== 'system' && touch() ? 'none' : 'text';
      if (layout() !== 'system') kb = board(layout(), { press: (c) => t!.press(c), back: () => t!.back() });
      setChildren(kbBox, kb?.el);
    };
    const finish = (over: boolean) => {
      clearInterval(wTimer);
      ta.readOnly = true;
      kb?.destroy();
      kb = null;
      setChildren(kbBox);
      s().open = null;
      result(ta.value, used(), over, lang);
    };
    wTimer = window.setInterval(() => {
      const left = all - used();
      time.textContent = clock(left);
      if (left <= 0) return finish(true);
      if (ta.value !== kept) {
        kept = ta.value;
        keep();
        save();
      }
    }, 500);
    setChildren(write, panel('Your transcription',
      h('div', { class: 'xt-top' }, time, h('div', { class: 'tk-row' }, button('Check now', { icon: 'check', variant: 'primary', onClick: (e) => {
        if (!ta.value.trim()) return toast('Type your transcription first.');
        (e.currentTarget as HTMLButtonElement).disabled = true;
        finish(false);
      } }))),
      draft ? notice('This is the transcription you had not finished. The clock goes on from where you left.', 'info') : null,
      lang === 'hi' ? field('Keyboard', select([{ value: 'system', label: 'Keyboard of my phone or computer' }, { value: 'gail', label: 'Remington Gail (Mangal font)' }, { value: 'inscript', label: 'InScript (Mangal font)' }, { value: 'kruti', label: 'Kruti Dev keys (Remington typewriter)' }], { value: v.layout, onChange: (x) => {
        v.layout = x as LayoutId;
        save();
        lay();
        ta.focus();
      } })) : null, ta, kbBox));
    lay();
    if (draft) return;
    write.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    ta.focus({ preventScroll: true });
  }
  function result(typed: string, sec: number, over: boolean, lang: Lang) {
    if (!wordsOf(typed).length) return void setChildren(out, notice('Nothing was typed.', 'warn'));
    if (!master.trim()) {
      return void setChildren(out, panel('Result', notice('There is no text of this recording, so the transcription can not be checked. Paste the text in the settings before you start.', 'info')));
    }
    const c = compare(master, typed, false);
    const total = wordsOf(master).length;
    const err = (c.sum / total) * 100;
    const v = s();
    v.log.push({ at: Date.now(), lang, wpm: spoken || v.wpm, words: total, err, full: c.full, half: c.half });
    v.log = v.log.slice(-500);
    if (!db.save()) toast('This browser did not save the result.', 'error', 4000);
    setChildren(out,
      panel('Result', over ? notice('The time for writing is over.', 'info') : null,
        statGrid([
          { label: 'Mistakes', value: `${fmt(err, 2)}%`, big: true, hint: `${c.full} full, ${c.half} half` },
          { label: 'Words dictated', value: total },
          { label: 'Words typed', value: c.typed },
          { label: 'Right words', value: c.right },
          { label: 'Speed of the dictation', value: `${fmt(spoken || v.wpm, 1)} wpm` },
          { label: 'Time for writing', value: clock(sec) },
        ]),
        h('div', { class: 'tk-hint' }, `Mistakes in percent = (${c.full} full + ${c.half} half ÷ 2) × 100 ÷ ${total} words of the passage`),
        h('div', { class: 'tk-hint' }, 'Words left out at the end count as full mistakes. The percentage that is allowed stands in the notice of your exam.')),
      panel('Your mistakes', c.sum ? [kinds(c), review(c, lang)] : notice('No mistakes.', 'success')));
    paintLog();
    out.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // ---- settings
  function change(fn: () => void) {
    if (mode !== 'idle') stop(false);
    fn();
    save();
    paintSetup();
    paintPlay();
  }
  function paintVoice() {
    const l = ranked();
    const v = voice();
    const none = !synth ? 'This browser can not speak. Use Chrome, Edge or Safari, or play an audio file.' : !synth.getVoices().length ? 'The voices are still loading. If none appears, this browser has no voice: play an audio file instead.' : '';
    setChildren(voiceBox,
      none ? notice(none, 'warn') : null,
      l.length ? field('Voice', h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, h('div', { style: 'flex:1;min-width:0' }, select(l.map((x) => ({ value: x.voiceURI, label: `${x.name} (${x.lang.replace('_', '-')})${x.localService ? '' : ' *'}` })), { value: v?.voiceURI, attrs: { 'aria-label': 'Voice', 'data-no-translate': '' }, onChange: (x) => change(() => (s().voice[s().lang] = x)) })),
        button('Hear it', { icon: 'volume-2', onClick: () => {
          synth!.cancel();
          const u = new SpeechSynthesisUtterance(s().lang === 'hi' ? 'सभापति महोदय, मैं आपका आभारी हूँ।' : 'Mr. Speaker, Sir, I am thankful to you.');
          if (v) u.voice = v;
          u.lang = v?.lang ?? '';
          synth!.speak(u);
        } }))) : null,
      v && !v.localService ? notice('Voices with * are made on the server of the browser maker, so the passage is sent there while it is spoken. Choose a voice without * to keep everything on your device.', 'warn') : null,
      !none && !l.length ? notice(h('div', { class: 'tk-col', style: 'gap:6px' },
        h('b', null, s().lang === 'hi' ? 'No Hindi voice was found on this device.' : 'No English voice was found on this device.'),
        h('span', null, 'Android: open Settings, search for "Text-to-speech", open the settings of the Google engine and install the voice data for Hindi.'),
        h('span', null, 'Windows: open Settings, Time and language, Language, add Hindi and include text-to-speech. Then restart the browser.'),
        h('span', null, 'iPhone: open Settings, Accessibility, search for the spoken voices and download a Hindi voice.'),
        h('span', null, 'Without a voice you can play your own audio file below.')), 'warn') : null);
  }
  function paintSetup() {
    const v = s();
    const p = v.pass === 'own' ? null : all().find((x) => x.id === v.pass) ?? all()[0];
    if (p) v.pass = p.id;
    const own = textarea({ rows: 6, value: v.own, placeholder: 'Paste or type the passage here', attrs: { 'aria-label': 'Your own passage', lang: v.lang } });
    own.addEventListener('change', () => change(() => (v.own = own.value.slice(0, 60000))));
    const g = groups();
    const speed = field('Speed (words a minute)', h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, numberInput({ value: v.wpm, min: 40, max: 200, step: 1, onChange: (x) => {
      const n = Number(x);
      if (n >= 40 && n <= 200) change(() => (v.wpm = n));
    }, attrs: { 'aria-label': 'Speed (words a minute)', list: 'steno-speeds' } })), 'Usual steps: 60, 80, 100, 120, 140');
    const audioPart = () => {
      const nat = natural();
      const txt = textarea({ rows: 4, value: audioText, placeholder: 'Paste the text of the recording here', attrs: { 'aria-label': 'Text of the recording' } });
      txt.addEventListener('change', () => change(() => {
        audioText = txt.value;
        if (audioText.trim()) audioWords = audioText.trim().split(/\s+/).length;
        setRate();
      }));
      return [
        dropzone({ accept: 'audio/*,video/mp4,.mp3,.m4a,.wav,.ogg,.opus,.aac', compact: true, label: audioName ? 'Choose another audio file' : 'Choose an audio file with a dictation', hint: 'MP3, M4A, WAV or OGG. The file stays on your device.', onFiles: ([f]) => change(() => {
          if (audioUrl) URL.revokeObjectURL(audioUrl);
          audioUrl = URL.createObjectURL(f);
          audioName = f.name;
          audio.src = audioUrl;
        }) }),
        audioName ? h('div', { class: 'tk-hint' }, h('b', { 'data-no-translate': '' }, audioName), Number.isFinite(audio.duration) ? ` ${clock(audio.duration)}` : '') : null,
        audioName ? field('Text of the recording (needed for checking)', txt) : null,
        audioName ? h('div', { class: 'tk-grid-2' },
          field('Words in the recording', numberInput({ value: audioWords || '', min: 0, max: 20000, onChange: (x) => change(() => {
            audioWords = Math.max(0, Math.round(Number(x) || 0));
            setRate();
          }) }), nat ? `Recorded at ${fmt(nat, 0)} words a minute` : 'With this number the speed can be set in words a minute.'),
          nat ? field('Play at (words a minute)', numberInput({ value: Math.round(nat * audioRate), min: 20, max: 300, onChange: (x) => change(() => (audioRate = Math.max(0.5, Math.min(2, Number(x) / nat || 1)))) }), 'From half to twice the speed of the recording. The pitch stays.')
            : field('Play at', select(['0.5', '0.6', '0.7', '0.75', '0.8', '0.9', '1', '1.1', '1.2', '1.25', '1.3', '1.4', '1.5', '1.75', '2'].map((x) => ({ value: x, label: `${x} times` })), { value: String(audioRate), onChange: (x) => change(() => (audioRate = Number(x))) }), 'From half to twice the speed of the recording. The pitch stays.')) : null,
      ];
    };
    setChildren(setup,
      h('div', { class: 'tk-grid-2' },
        field('Language', segmented([{ value: 'hi', label: 'हिन्दी' }, { value: 'en', label: 'English' }], { value: v.lang, onChange: (x) => change(() => {
          v.lang = x as Lang;
          if (v.pass !== 'own') v.pass = '';
          paintLog();
        }) })),
        field('Who dictates?', segmented([{ value: 'voice', label: 'Voice of the browser' }, { value: 'file', label: 'My audio file' }], { value: source, onChange: (x) => change(() => (source = x as 'voice' | 'file')) }))),
      source === 'voice' ? [
        h('div', { class: 'tk-grid-2' }, speed,
          field('Length', select([{ value: '0', label: 'The passage once' }, ...[1, 2, 3, 5, 7, 10, 15].map((n) => ({ value: String(n), label: `${n} minutes` }))], { value: String(v.len), onChange: (x) => change(() => (v.len = Number(x))) }), 'Long dictations go on with the next passages.'),
          field('Passage', select([...g.steno.map((x) => ({ value: x.id, label: x.title, group: 'Speeches and letters' })), ...g.more.map((x) => ({ value: x.id, label: x.title, group: 'General' })), { value: 'own', label: 'My own passage', group: 'Own' }], { value: v.pass, onChange: (x) => change(() => (v.pass = x)) }))),
        v.pass === 'own' ? field('Your own passage', own, 'It is kept only in this browser.') : null,
        h('div', { class: 'tk-row' }, SPEEDS.map((n) => button(String(n), { size: 'sm', variant: n === v.wpm ? 'primary' : 'secondary', onClick: () => change(() => (v.wpm = n)) }))),
        voiceBox,
        checkbox('Show the words while they are spoken', { checked: v.show, onChange: (x) => change(() => (v.show = x)) }),
      ] : audioPart(),
      field('Minutes for writing', numberInput({ value: v.write || '', min: 0, max: 180, placeholder: 'Automatic', onChange: (x) => change(() => (v.write = Math.min(180, Math.max(0, Number(x) || 0)))) }), 'Empty: by the usual table of the SSC test. For 10 minutes at 80 words that is 50 minutes in English and 65 in Hindi, at 100 words 40 and 55. Shorter dictations get less in proportion.'));
    if (source === 'voice') paintVoice();
  }
  const setRate = () => {
    // A new text changes what "words a minute" means; begin at the speed of the recording.
    audioRate = 1;
  };
  function paintLog() {
    const v = s();
    const mine = v.log.filter((e) => e.lang === v.lang);
    const day = (at: number) => new Date(at).toLocaleString(document.documentElement.lang.startsWith('hi') ? 'hi-IN' : 'en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    setChildren(logBox, panel('Your dictations',
      mine.length ? [
        h('div', { class: 'tk-hint' }, 'Mistakes in percent. Lower is better.'),
        graph(mine.map((e) => ({ at: e.at, v: e.err, e: e.wpm })), 0, 'Mistakes in percent'),
        table(['Day', 'Speed', 'Words', 'Mistakes', 'Full', 'Half'], [...mine].reverse().slice(0, 30).map((e) => [h('span', { 'data-no-translate': '' }, day(e.at)), `${fmt(e.wpm, 0)} wpm`, e.words, `${fmt(e.err, 2)}%`, e.full, e.half])),
      ] : h('div', { class: 'tk-hint' }, 'Checked transcriptions appear here.'),
      h('div', { class: 'tk-row' }, db.buttons({ file: 'steno-backup.json', confirmText: 'Replace your results and settings with the backup?', onOpen: () => {
        paintSetup();
        paintPlay();
        paintLog();
      } }), v.log.length ? button('Delete all results', { icon: 'trash', size: 'sm', variant: 'ghost', onClick: () => {
        if (!confirm('Delete all saved results?')) return;
        v.log = [];
        db.save();
        paintLog();
      } }) : null)));
  }

  root.append(h('div', { class: 'xt' }, stack(setup, play, write, out, logBox)));
  paintSetup();
  paintPlay();
  paintLog();
  const draft = s().open;
  if (draft) {
    ({ master, spoken } = draft);
    words = wordsOf(master).length;
    openWrite(draft);
  }
  synth?.addEventListener?.('voiceschanged', () => mode === 'idle' && source === 'voice' && paintVoice(), { signal: ctx.signal });
  const leave = () => {
    clearInterval(timer);
    clearTimeout(timer);
    pace?.stop();
    synth?.cancel();
    audio.pause();
    closeWrite(true);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    void ac?.close();
    ac = null;
    db.save();
  };
  addEventListener('pagehide', () => {
    synth?.cancel();
    keep();
    db.save();
  }, { signal: ctx.signal });
  return leave;
};
export default mount;
