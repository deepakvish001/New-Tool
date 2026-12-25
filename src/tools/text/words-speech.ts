/** Speech notes: dictation with the browser's SpeechRecognition, started only by the user. */
import { h, stack, panel, row, field, select, checkbox, button, textarea, notice, statGrid, copyButton, downloadButton, persisted, setChildren, icon, fmt } from '../../lib/ui';
import type { ToolMount } from '../types';
import { words } from './_text';

const LANGS = [
  ['en-IN', 'English (India)'], ['en-US', 'English (US)'], ['en-GB', 'English (UK)'], ['en-AU', 'English (Australia)'], ['hi-IN', 'Hindi · हिन्दी'], ['bn-IN', 'Bengali · বাংলা'], ['ta-IN', 'Tamil · தமிழ்'], ['te-IN', 'Telugu · తెలుగు'], ['mr-IN', 'Marathi · मराठी'], ['gu-IN', 'Gujarati · ગુજરાતી'], ['kn-IN', 'Kannada · ಕನ್ನಡ'], ['ml-IN', 'Malayalam · മലയാളം'], ['pa-Guru-IN', 'Punjabi · ਪੰਜਾਬੀ'], ['ur-IN', 'Urdu · اردو'], ['es-ES', 'Spanish'], ['es-MX', 'Spanish (Mexico)'], ['fr-FR', 'French'], ['de-DE', 'German'], ['it-IT', 'Italian'], ['pt-BR', 'Portuguese (Brazil)'], ['nl-NL', 'Dutch'], ['ru-RU', 'Russian'], ['tr-TR', 'Turkish'], ['ar-SA', 'Arabic'], ['id-ID', 'Indonesian'], ['ja-JP', 'Japanese'], ['ko-KR', 'Korean'], ['zh-CN', 'Chinese (Mandarin)'],
].map(([value, label]) => ({ value, label }));

const ERRORS: Record<string, string> = {
  'not-allowed': 'The microphone is blocked. Allow it in the browser address bar, then press Start again.',
  'service-not-allowed': 'This browser does not allow its speech service on this page.',
  'audio-capture': 'No microphone was found.',
  network: 'The speech service could not be reached. Most browsers need an internet connection for dictation.',
  'language-not-supported': 'This browser does not support the selected language.',
};
/** Spoken punctuation, English only. */
const COMMANDS: [RegExp, string][] = [
  [/\s*\b(?:new|next) paragraph\b[ ]*/gi, '\n\n'], [/\s*\b(?:new|next) line\b[ ]*/gi, '\n'], [/\s*\bfull stop\b/gi, '.'], [/\s*\bquestion mark\b/gi, '?'], [/\s*\bexclamation (?:mark|point)\b/gi, '!'], [/\s*\bcomma\b/gi, ','], [/\s*\bsemicolon\b/gi, ';'],
];

const mount: ToolMount = (root, ctx) => {
  const SR = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
  const draft = persisted<string>('speech-notes:draft', '');
  const lang0 = persisted<string>('speech-notes:lang', LANGS.some((l) => l.value === navigator.language) ? navigator.language : 'en-IN');
  const privacy = notice(
    'Privacy: this tool uses the speech recognition built into your browser. Chrome and some other browsers may send your audio to the browser vendor (for example Google) to turn it into text. This site never receives the audio. Nothing is recorded until you press Start.',
    'warn',
  );
  const text = textarea({ rows: 14, value: typeof draft.get() === 'string' ? draft.get() : '', placeholder: 'Your words appear here. You can also type and correct the text.' });
  const live = h('div', { 'aria-live': 'polite', style: 'min-height:26px;color:var(--text-2);font-style:italic' });
  const msg = h('div');
  const stats = statGrid();
  let rec: any = null;
  let want = false;
  let secs = 0;
  let tick: ReturnType<typeof setInterval> | undefined;
  let fastEnds = 0;
  let startedAt = 0;

  const lang = select(LANGS, { value: lang0.get(), onChange: (v) => { lang0.set(v); if (want) { stop(); start(); } } });
  if (!lang.value) lang.value = 'en-IN';
  const cont = checkbox('Keep listening after pauses', { checked: true });
  const cmd = checkbox('Spoken punctuation in English ("comma", "full stop", "new line")', { checked: true });
  const btn = button('Start dictation', { variant: 'primary', size: 'lg', icon: 'mic', onClick: () => (want ? stop() : start()) });
  const update = () => {
    draft.set(text.value);
    stats.update([
      { label: 'Words', value: fmt(words(text.value).length) },
      { label: 'Characters', value: fmt([...text.value].length) },
      { label: 'Listening time', value: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}` },
    ]);
  };
  const paint = () => {
    btn.classList.toggle('danger', want);
    btn.classList.toggle('primary', !want);
    setChildren(btn, icon(want ? 'square' : 'mic'), h('span', null, want ? 'Stop' : 'Start dictation'));
    live.textContent = want ? 'Listening… speak now.' : '';
  };
  const insert = (raw: string) => {
    let t = raw.trim();
    if (cmd.input.checked && lang.value.startsWith('en')) for (const [re, r] of COMMANDS) t = t.replace(re, r);
    t = t.replace(/([.!?]\s+|\n)(\p{Ll})/gu, (_m, a: string, b: string) => a + b.toUpperCase());
    if (!t) return;
    const at = document.activeElement === text ? text.selectionStart : text.value.length;
    const end = document.activeElement === text ? text.selectionEnd : at;
    const before = text.value.slice(0, at);
    if (/(?:^|[.!?।]\s*|\n)$/.test(before) && /^\p{Ll}/u.test(t)) t = t[0].toUpperCase() + t.slice(1);
    const gap = before && !/\s$/.test(before) && !/^[\s.,;!?]/.test(t) ? ' ' : '';
    text.setRangeText(gap + t, at, end, 'end');
    text.scrollTop = text.scrollHeight;
    update();
  };
  function begin() {
    const r = new SR();
    rec = r;
    r.lang = lang.value;
    r.continuous = cont.input.checked;
    r.interimResults = true;
    r.onresult = (e: any) => {
      if (rec !== r) return;
      let part = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) insert(e.results[i][0].transcript);
        else part += e.results[i][0].transcript;
      }
      live.textContent = part || 'Listening…';
    };
    r.onerror = (e: any) => {
      if (rec !== r || e.error === 'no-speech' || e.error === 'aborted') return;
      setChildren(msg, notice(ERRORS[e.error] ?? `Speech recognition stopped (${e.error}).`, 'error'));
      stop();
    };
    r.onend = () => {
      if (rec !== r) return;
      if (!want || !cont.input.checked) return stop();
      fastEnds = Date.now() - startedAt < 1000 ? fastEnds + 1 : 0;
      if (fastEnds > 4) {
        setChildren(msg, notice('The browser keeps ending the session. Check the microphone and press Start again.', 'warn'));
        return stop();
      }
      setTimeout(() => { if (want && rec === r) begin(); }, 250);
    };
    startedAt = Date.now();
    try {
      r.start();
    } catch (e: any) {
      setChildren(msg, notice(e?.message ?? 'Could not start speech recognition.', 'error'));
      stop();
    }
  }
  function start() {
    if (!SR) return;
    setChildren(msg);
    want = true;
    fastEnds = 0;
    clearInterval(tick);
    tick = setInterval(() => { secs++; update(); }, 1000);
    paint();
    begin();
  }
  function stop() {
    want = false;
    clearInterval(tick);
    const r = rec;
    // Keep the handler for a moment: stop() still delivers the last final result.
    try { r?.stop(); } catch { /* already stopped */ }
    paint();
    update();
  }
  if (!SR) {
    btn.disabled = true;
    setChildren(msg, notice('This browser has no speech recognition. Try a recent version of Chrome, Edge, Safari or desktop Firefox. You can still type notes here.', 'warn'));
  }
  text.addEventListener('input', update);
  root.append(
    stack(
      privacy,
      panel('Dictation', field('Language you will speak', lang), cont, cmd, row(btn), live, msg),
      panel({ title: 'Notes', actions: [copyButton(() => text.value), downloadButton('Download', () => text.value, 'speech-notes.txt'), button('', { size: 'sm', variant: 'ghost', icon: 'trash', title: 'Clear notes', onClick: () => { if (text.value && !confirm('Clear all notes?')) return; text.value = ''; secs = 0; update(); } })] }, text, stats),
    ),
  );
  update();
  const kill = () => { want = false; clearInterval(tick); const r = rec; rec = null; try { r?.abort(); } catch { /* ignore */ } };
  ctx.signal.addEventListener('abort', kill);
  return kill;
};
export default mount;
