// Text to Speech with the browser's built-in voices (speechSynthesis), live word highlighting.
import type { ToolMount } from '../types';
import { h, stack, panel, button, textarea, select, range, notice, setChildren, readText, persisted, fmt } from '../../lib/ui';
import { injectCss } from '../data/_kit';

injectCss(
  'tts',
  `.tts-read{font-size:1.02rem;line-height:1.8;white-space:pre-wrap;word-break:break-word;max-height:300px;overflow:auto;padding:12px 14px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface-2)}
.tts-read mark{background:color-mix(in srgb,var(--accent) 30%,transparent);color:inherit;border-radius:3px}
.tts-ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:center}`,
);

const SAMPLES: Record<string, string> = {
  en: 'Welcome to ToolNest. This text is spoken by your device, so nothing is sent to any server. Try changing the voice, speed and pitch.',
  hi: 'टूलनेस्ट में आपका स्वागत है। यह आवाज़ आपके डिवाइस पर ही बनती है, इसलिए कोई डेटा कहीं नहीं भेजा जाता।',
};

const mount: ToolMount = (root, ctx) => {
  const synth: SpeechSynthesis | undefined = (window as any).speechSynthesis;
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
    root.append(stack(notice('Your browser does not support speech synthesis. Try a recent Chrome, Edge, Safari or Firefox.', 'error')));
    return;
  }
  const prefs = persisted('tts', { voice: '', rate: 1, pitch: 1, volume: 1 });
  const p = prefs.get();
  const ta = textarea({ rows: 8, value: SAMPLES.en, placeholder: 'Type or paste text to read aloud…' });
  const voiceSel = select([], { onChange: () => save() });
  const langFilter = select([{ value: '', label: 'All languages' }], { onChange: () => fillVoices() });
  const val = (n: number, unit = '×') => `${fmt(n, 2)}${unit}`;
  const rateLbl = h('span', { class: 'tk-val' }, val(p.rate));
  const pitchLbl = h('span', { class: 'tk-val' }, fmt(p.pitch, 2));
  const volLbl = h('span', { class: 'tk-val' }, `${Math.round(p.volume * 100)}%`);
  const rate = range({ min: 0.5, max: 2, step: 0.05, value: p.rate, onInput: (v) => ((rateLbl.textContent = val(v)), save()) });
  const pitch = range({ min: 0, max: 2, step: 0.05, value: p.pitch, onInput: (v) => ((pitchLbl.textContent = fmt(v, 2)), save()) });
  const vol = range({ min: 0, max: 1, step: 0.05, value: p.volume, onInput: (v) => ((volLbl.textContent = `${Math.round(v * 100)}%`), save()) });
  const reader = h('div', { class: 'tts-read', 'aria-live': 'off' });
  const status = h('div', { class: 'tk-hint' });
  const voiceInfo = h('div');
  let voices: SpeechSynthesisVoice[] = [];
  function save() {
    prefs.set({ voice: voiceSel.value, rate: Number(rate.value), pitch: Number(pitch.value), volume: Number(vol.value) });
  }
  function fillVoices() {
    voices = synth!.getVoices();
    const langs = [...new Set(voices.map((v) => v.lang))].sort();
    const curLang = langFilter.value;
    langFilter.replaceChildren(h('option', { value: '' }, 'All languages'), ...langs.map((l) => h('option', { value: l }, langName(l))));
    langFilter.value = langs.includes(curLang) ? curLang : '';
    const list = voices.filter((v) => !langFilter.value || v.lang === langFilter.value);
    const prev = voiceSel.value || prefs.get().voice;
    voiceSel.replaceChildren(...list.map((v) => h('option', { value: v.voiceURI }, `${v.name} — ${langName(v.lang)}${v.localService ? '' : ' (online)'}${v.default ? ' ★' : ''}`)));
    if (list.some((v) => v.voiceURI === prev)) voiceSel.value = prev;
    else {
      const nav = navigator.language || 'en-US';
      const best = list.find((v) => v.lang === nav) ?? list.find((v) => v.lang.startsWith(nav.slice(0, 2))) ?? list.find((v) => v.default) ?? list[0];
      if (best) voiceSel.value = best.voiceURI;
    }
    const hasHindi = voices.some((v) => v.lang.toLowerCase().startsWith('hi'));
    setChildren(
      voiceInfo,
      !voices.length
        ? notice('No voices are available yet. Some browsers load voices after a moment, or need speech packs installed in your operating system settings.', 'warn')
        : h('div', { class: 'tk-hint' }, `${voices.length} voice(s) on this device${hasHindi ? ', including Hindi' : '. No Hindi voice found; you can add one in your operating system language settings'}. Voices marked "(online)" are provided by your browser vendor and may send text to their service.`),
    );
  }
  fillVoices();
  synth.addEventListener?.('voiceschanged', fillVoices);
  setTimeout(fillVoices, 600);

  let utter: SpeechSynthesisUtterance | null = null;
  function renderReader(text: string, from = -1, len = 0) {
    if (from < 0) return setChildren(reader, text);
    setChildren(reader, text.slice(0, from), h('mark', null, text.slice(from, from + len)), text.slice(from + len));
    reader.querySelector('mark')?.scrollIntoView({ block: 'nearest' });
  }
  function speak() {
    const text = ta.value.trim();
    if (!text) return;
    synth!.cancel();
    // Chrome stops long utterances after ~15 s: speak in sentence-sized chunks.
    const chunks = text.match(/[^.!?।\n]+[.!?।]*\s*|\n+/g)?.filter((c) => c.trim()) ?? [text];
    let offset = 0;
    const starts: number[] = [];
    let pos = 0;
    for (const c of chunks) {
      const i = text.indexOf(c, pos);
      starts.push(i < 0 ? pos : i);
      pos = (i < 0 ? pos : i) + c.length;
    }
    const voice = voices.find((v) => v.voiceURI === voiceSel.value);
    chunks.forEach((c, k) => {
      const u = new SpeechSynthesisUtterance(c);
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
      }
      u.rate = Number(rate.value);
      u.pitch = Number(pitch.value);
      u.volume = Number(vol.value);
      u.onstart = () => {
        offset = starts[k];
        status.textContent = `Speaking… ${k + 1}/${chunks.length}`;
        renderReader(text, offset, c.length);
      };
      u.onboundary = (e) => {
        if (e.name && e.name !== 'word') return;
        const len = e.charLength || (c.slice(e.charIndex).match(/^\S+/)?.[0].length ?? 1);
        renderReader(text, offset + e.charIndex, len);
      };
      u.onend = () => {
        if (k === chunks.length - 1) {
          status.textContent = 'Finished.';
          renderReader(text);
        }
      };
      u.onerror = (e) => {
        if (e.error !== 'interrupted' && e.error !== 'canceled') status.textContent = 'Speech error: ' + e.error;
      };
      utter = u;
      synth!.speak(u);
    });
  }
  const playBtn = button('Speak', { variant: 'primary', icon: 'play', size: 'lg', onClick: () => speak() });
  const pauseBtn = button('Pause', { icon: 'pause', onClick: () => (synth.paused ? (synth.resume(), (pauseBtn.querySelector('span')!.textContent = 'Pause')) : (synth.pause(), (pauseBtn.querySelector('span')!.textContent = 'Resume'))) });
  const stopBtn = button('Stop', { icon: 'square', onClick: () => (synth.cancel(), (status.textContent = 'Stopped.'), renderReader(ta.value)) });
  ta.addEventListener('input', () => !synth.speaking && renderReader(ta.value));
  const f = (l: Node | string, c: HTMLElement) => h('div', { class: 'tk-field' }, h('label', { class: 'tk-label' }, l), c);
  root.append(
    stack(
      panel(
        { title: 'Text', actions: [button('English sample', { size: 'sm', variant: 'ghost', onClick: () => ((ta.value = SAMPLES.en), renderReader(ta.value)) }), button('हिंदी sample', { size: 'sm', variant: 'ghost', onClick: () => { ta.value = SAMPLES.hi; renderReader(ta.value); const hi = voices.find((v) => v.lang.toLowerCase().startsWith('hi')); if (hi) voiceSel.value = hi.voiceURI; } })] },
        ta,
      ),
      panel(
        'Voice',
        h('div', { class: 'tk-options' }, f('Language', langFilter), h('div', { class: 'tk-field w-lg' }, h('label', { class: 'tk-label' }, 'Voice'), voiceSel)),
        h('div', { class: 'tk-options', style: 'margin-top:12px' }, f(h('span', null, 'Speed ', rateLbl), rate), f(h('span', null, 'Pitch ', pitchLbl), pitch), f(h('span', null, 'Volume ', volLbl), vol)),
        h('div', { style: 'margin-top:10px' }, voiceInfo),
      ),
      h('div', { class: 'tts-ctl' }, playBtn, pauseBtn, stopBtn, status),
      panel('Now reading', reader),
      notice('Speech is generated by your device or browser. Saving the audio as a file is not possible with the browser speech engine.', 'info'),
    ),
  );
  renderReader(ta.value);
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((t) => ((ta.value = t), renderReader(t)));
  void utter;
  return () => synth.cancel();
};

function langName(code: string): string {
  try {
    const dn = new Intl.DisplayNames([navigator.language || 'en'], { type: 'language' });
    return `${dn.of(code) ?? code} (${code})`;
  } catch {
    return code;
  }
}
export default mount;
