/** Whisper based tools: speech to text and a subtitle generator. */
import {
  h,
  stack,
  panel,
  row,
  field,
  select,
  segmented,
  numberInput,
  input,
  button,
  notice,
  statGrid,
  setChildren,
  dropzone,
  outputArea,
  copyButton,
  downloadButton,
  baseName,
  formatBytes,
} from '../../lib/ui';
import type { ToolContext, ToolMount } from '../types';
import { AUDIO_OR_VIDEO_ACCEPT, decodeAudioFile, mixDown, resampleBuffer } from '../media/_audio';
import { createAi, type AiRunner, type ModelSpec } from './_ai-runtime';

const RATE = 16000;
type Seg = { start: number; end: number; text: string };

const whisper = (size: string, label: string, mb: number, gpuMb: number): ModelSpec => ({
  task: 'automatic-speech-recognition',
  id: `onnx-community/whisper-${size}`,
  name: `Whisper ${label}`,
  dtype: 'q8',
  mb,
  gpu: { dtype: { encoder_model: 'fp32', decoder_model_merged: 'q4' }, mb: gpuMb },
});
const MODELS: Record<string, ModelSpec> = {
  tiny: whisper('tiny', 'Tiny', 43, 122),
  base: whisper('base', 'Base', 80, 208),
  small: whisper('small', 'Small', 252, 588),
};
const MODEL_OPTIONS = [
  { value: 'tiny', label: 'Fast (Whisper Tiny)' },
  { value: 'base', label: 'Better (Whisper Base)' },
  { value: 'small', label: 'Best (Whisper Small, slow)' },
];
// Bengali, Marathi, Gujarati, Punjabi, Telugu, Kannada, Malayalam and Nepali are left out on purpose:
// even Whisper Small returned repeated letters or wrong words for real recordings.
const LANGS: [string, string][] = [
  ['english', 'English'],
  ['hindi', 'Hindi'],
  ['urdu', 'Urdu'],
  ['tamil', 'Tamil'],
  ['spanish', 'Spanish'],
  ['french', 'French'],
  ['german', 'German'],
  ['italian', 'Italian'],
  ['portuguese', 'Portuguese'],
  ['dutch', 'Dutch'],
  ['polish', 'Polish'],
  ['russian', 'Russian'],
  ['ukrainian', 'Ukrainian'],
  ['turkish', 'Turkish'],
  ['arabic', 'Arabic'],
  ['persian', 'Persian'],
  ['indonesian', 'Indonesian'],
  ['vietnamese', 'Vietnamese'],
  ['thai', 'Thai'],
  ['chinese', 'Chinese'],
  ['japanese', 'Japanese'],
  ['korean', 'Korean'],
];

/** Only the largest model writes these languages in a usable way (checked with real recordings). */
const NEEDS_BEST = new Set(['hindi', 'urdu', 'tamil', 'persian']);

/** Whisper can get stuck and write one word or letter over and over. Keep the first two copies. */
function unloop(text: string): { text: string; stuck: boolean } {
  let stuck = false;
  const out = text.replace(/(\S.{0,40}?)(?:[\s,.]*\1){7,}/gu, (all, unit) => {
    // Numbers like 1,000,000,000 and dotted lines are not loops.
    if (!/\p{L}/u.test(unit)) return all;
    stuck = true;
    return `${unit.trim()} ${unit.trim()}`;
  });
  return { text: stuck ? out.replace(/\uFFFD+/g, '').trim() : out, stuck };
}

// ---------------------------------------------------------------------------
// Time formats
// ---------------------------------------------------------------------------
function stamp(sec: number, sep: ',' | '.') {
  const ms = Math.max(0, Math.round(sec * 1000));
  const p = (n: number, l = 2) => String(n).padStart(l, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)}${sep}${p(ms % 1000, 3)}`;
}
const clock = (sec: number) => {
  const s = Math.floor(sec);
  const hh = Math.floor(s / 3600);
  return (hh ? hh + ':' : '') + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
};
const toSrt = (list: Seg[]) => list.map((c, i) => `${i + 1}\r\n${stamp(c.start, ',')} --> ${stamp(c.end, ',')}\r\n${c.text.replace(/\n/g, '\r\n')}\r\n`).join('\r\n');
const toVtt = (list: Seg[]) => 'WEBVTT\n\n' + list.map((c) => `${stamp(c.start, '.')} --> ${stamp(c.end, '.')}\n${c.text.replace(/-->/g, '→')}\n`).join('\n');

/** Break long segments into subtitle cues; time is shared out by text length. */
function toCues(segs: Seg[], maxChars: number, maxLines: number): Seg[] {
  const out: Seg[] = [];
  for (const s of segs) {
    const spaced = /\s/.test(s.text);
    const units = spaced ? s.text.split(/\s+/) : [...s.text];
    const glue = spaced ? ' ' : '';
    const lines: string[] = [];
    let line = '';
    for (const u of units) {
      if (line && (line + glue + u).length > maxChars) {
        lines.push(line);
        line = u;
      } else line = line ? line + glue + u : u;
    }
    if (line) lines.push(line);
    const cues: string[] = [];
    for (let i = 0; i < lines.length; i += maxLines) cues.push(lines.slice(i, i + maxLines).join('\n'));
    const total = cues.reduce((n, c) => n + c.length, 0) || 1;
    let t = s.start;
    for (const c of cues) {
      const d = ((s.end - s.start) * c.length) / total;
      out.push({ start: t, end: t + d, text: c });
      t += d;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Transcription
// ---------------------------------------------------------------------------
/** Cut audio into windows of at most 28 s, at the quietest moment, so words are not split. */
function windows(pcm: Float32Array): [number, number][] {
  const max = 28 * RATE;
  const min = 18 * RATE;
  const step = Math.round(0.1 * RATE);
  const out: [number, number][] = [];
  let a = 0;
  while (pcm.length - a > max) {
    let best = a + max;
    let low = Infinity;
    for (let p = a + min; p + 2 * step <= a + max; p += step) {
      let e = 0;
      for (let i = p; i < p + 2 * step; i += 4) e += pcm[i] * pcm[i];
      if (e < low) {
        low = e;
        best = p + step;
      }
    }
    out.push([a, best]);
    a = best;
  }
  if (pcm.length - a > RATE * 0.1) out.push([a, pcm.length]);
  return out;
}

async function load16k(file: Blob, name: string): Promise<Float32Array> {
  const buf = await decodeAudioFile(file, name);
  if (buf.duration > 4 * 3600) throw new Error('This recording is longer than 4 hours. Please split it into parts first.');
  // Mix by hand first: resampling a mono buffer needs half the memory of stereo.
  if (buf.sampleRate === RATE) return mixDown(buf);
  const re = await resampleBuffer(buf, RATE, 1);
  return mixDown(re);
}

async function transcribe(
  ai: AiRunner,
  spec: ModelSpec,
  pcm: Float32Array,
  o: { language: string; task: string },
  onUpdate: (segs: Seg[], partial: string) => void,
  onStuck: (at: number) => void,
): Promise<Seg[]> {
  let peak = 0;
  for (let i = 0; i < pcm.length; i++) peak = Math.max(peak, Math.abs(pcm[i]));
  if (peak < 0.003) throw new Error('This recording is silent. Check that the right microphone or audio track was used.');
  // Quiet recordings are lifted to a normal level.
  const gain = Math.min(20, 0.9 / peak);
  const wins = windows(pcm);
  const segs: Seg[] = [];
  let t0 = 0;
  for (const [i, [a, b]] of wins.entries()) {
    const part = pcm.slice(a, b);
    let energy = 0;
    for (let j = 0; j < part.length; j++) {
      if (gain > 1.5) part[j] *= gain;
      energy += part[j] * part[j];
    }
    const base = a / RATE;
    const len = (b - a) / RATE;
    // Whisper invents text for silence, so silent windows are skipped.
    if (Math.sqrt(energy / part.length) > 0.0015) {
      let partial = '';
      const r = await ai.run(spec, [part], {
        options: { return_timestamps: true, language: o.language, task: o.task },
        onPartial: (t) => {
          partial += t;
          onUpdate(segs, partial);
        },
      });
      const res = Array.isArray(r) ? r[0] : r;
      const chunks: any[] = res.chunks?.length ? res.chunks : [{ timestamp: [0, len], text: res.text }];
      let prev = 0;
      for (const c of chunks) {
        const { text, stuck } = unloop(String(c.text ?? '').trim());
        if (stuck) onStuck(base);
        const s = Math.min(len, Math.max(prev, Number(c.timestamp?.[0]) || 0));
        const rawEnd = c.timestamp?.[1];
        let e = rawEnd === null || rawEnd === undefined || !Number.isFinite(rawEnd) ? len : Math.min(len, rawEnd);
        if (e - s < 0.3) e = Math.min(len, s + 0.5);
        if (text && e > s && !/^[[(♪].{0,24}[\])♪]$/.test(text)) segs.push({ start: base + s, end: base + e, text });
        prev = Math.max(prev, e);
      }
    }
    if (!t0) t0 = performance.now();
    const left = i > 0 ? ((performance.now() - t0) / i) * (wins.length - i - 1) : NaN;
    ai.progress(
      (i + 1) / wins.length,
      `${clock(b / RATE)} of ${clock(pcm.length / RATE)} done` + (Number.isFinite(left) && left > 1000 ? `, about ${left > 90000 ? Math.round(left / 60000) + ' min' : Math.ceil(left / 1000) + ' s'} left` : ''),
    );
    onUpdate(segs, '');
  }
  return segs;
}

// ---------------------------------------------------------------------------
// Microphone recorder
// ---------------------------------------------------------------------------
function micRecorder(ctx: ToolContext, onDone: (b: Blob) => void, onError: (m: string) => void) {
  let rec: MediaRecorder | null = null;
  let stream: MediaStream | null = null;
  let timer = 0;
  const time = h('span', { class: 'tk-hint', 'aria-live': 'off' });
  const free = () => {
    clearInterval(timer);
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    rec = null;
    time.textContent = '';
    setChildren(btn, 'Record from microphone');
    btn.classList.remove('danger');
  };
  const btn = button('Record from microphone', {
    icon: 'mic',
    onClick: async () => {
      if (rec) return rec.stop();
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined')
        return onError('This browser cannot record from the microphone. Choose a file instead.');
      btn.disabled = true;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (ctx.signal.aborted) return free();
        const parts: Blob[] = [];
        const r = new MediaRecorder(stream);
        rec = r;
        r.ondataavailable = (e) => e.data.size && parts.push(e.data);
        r.onstop = () => {
          const type = r.mimeType || 'audio/webm';
          free();
          if (!ctx.signal.aborted && parts.length) onDone(new Blob(parts, { type }));
        };
        r.start(1000);
        const t0 = Date.now();
        timer = window.setInterval(() => (time.textContent = 'Recording ' + clock((Date.now() - t0) / 1000)), 250);
        setChildren(btn, 'Stop recording');
        btn.classList.add('danger');
      } catch (e: any) {
        free();
        onError(e?.name === 'NotAllowedError' ? 'Microphone access was blocked. Allow it in the address bar and try again.' : 'No microphone could be opened.');
      } finally {
        btn.disabled = false;
      }
    },
  });
  ctx.signal.addEventListener('abort', () => (rec ? rec.stop() : free()));
  return row(btn, time);
}

// ---------------------------------------------------------------------------
// Tools
// ---------------------------------------------------------------------------
function speechTool(kind: 'text' | 'subs'): ToolMount {
  return (root, ctx) => {
    let model = 'base';
    let file: Blob | null = null;
    let name = 'recording';
    let url = '';
    let segs: Seg[] = [];
    let cues: Seg[] = [];
    let view = 'plain';

    const ai = createAi(ctx, { models: () => [MODELS[model]], keeps: 'your recording' });
    const langHint = h('div', { class: 'tk-hint', 'aria-live': 'polite' });
    const quality = select(MODEL_OPTIONS, {
      value: model,
      onChange: (v) => {
        model = v;
        ai.refresh();
        hint();
      },
    });
    const hint = () => {
      const need = NEEDS_BEST.has(lang.value);
      langHint.hidden = !need;
      const label = LANGS.find((l) => l[0] === lang.value)?.[1];
      langHint.textContent =
        model === 'small'
          ? `${label} needs the Best model. Expect some spelling mistakes, so read the text through.`
          : `Fast and Better do not work for ${label}: they mostly write wrong or repeated words. Choose Best.`;
    };
    const lang = select(LANGS.map(([value, label]) => ({ value, label })), {
      value: 'english',
      onChange: (v) => {
        if (NEEDS_BEST.has(v)) {
          model = 'small';
          quality.value = model;
          ai.refresh();
        }
        hint();
      },
    });
    const task = select([
      { value: 'transcribe', label: 'Same language' },
      { value: 'translate', label: 'Translate to English' },
    ]);
    const player = h('div');
    const err = h('div');
    const out = h('div', { class: 'tk-col' });
    const runBtn = button(kind === 'subs' ? 'Generate subtitles' : 'Transcribe', { variant: 'primary', size: 'lg', icon: 'play', onClick: () => go() });
    const chars = numberInput({ value: 42, min: 10, max: 100, onInput: () => rebuild() });
    const lines = select([{ value: '1', label: '1 line' }, { value: '2', label: '2 lines' }], { value: '2', onChange: () => rebuild() });
    const controls = panel(
      'Options',
      h(
        'div',
        { class: 'tk-options' },
        field('Spoken language', lang),
        field('Output', task),
        field('Quality', quality),
        kind === 'subs' ? [field('Letters per line', chars), field('Lines per subtitle', lines)] : null,
      ),
      langHint,
      row(runBtn),
    );
    controls.hidden = true;
    hint();

    let trackUrl = '';
    function setFile(b: Blob, n: string) {
      if (ai.running) return;
      if (url) URL.revokeObjectURL(url);
      file = b;
      name = n;
      url = URL.createObjectURL(b);
      segs = [];
      cues = [];
      const video = b.type.startsWith('video/') && b instanceof File;
      const el = h(video ? 'video' : 'audio', { controls: true, src: url, style: 'width:100%;max-height:50vh;border-radius:var(--radius)' });
      setChildren(player, panel({ title: `${n} (${formatBytes(b.size)})` }, el));
      setChildren(err);
      setChildren(out);
      controls.hidden = false;
    }

    function plainText() {
      // A pause longer than 1.5 s starts a new paragraph.
      let t = '';
      segs.forEach((s, i) => {
        const gap = i ? s.start - segs[i - 1].end : 0;
        t += (i ? (gap > 1.5 ? '\n\n' : ' ') : '') + s.text;
      });
      return t;
    }
    const timed = () => segs.map((s) => `[${clock(s.start)}] ${s.text}`).join('\n');

    function showText() {
      const box = outputArea({ title: 'Transcript', rows: 14, filename: `${name}.txt` });
      const upd = () => box.set(view === 'plain' ? plainText() : timed());
      upd();
      box.textarea.readOnly = false;
      const words = plainText().split(/\s+/).filter(Boolean).length;
      setChildren(
        out,
        row(
          segmented(
            [
              { value: 'plain', label: 'Plain text' },
              { value: 'timed', label: 'With times' },
            ],
            { value: view, onChange: (v) => ((view = v), upd()) },
          ),
          downloadButton('SRT', () => toSrt(toCues(segs, 42, 2)), () => `${name}.srt`, 'application/x-subrip;charset=utf-8'),
          downloadButton('VTT', () => toVtt(toCues(segs, 42, 2)), () => `${name}.vtt`, 'text/vtt;charset=utf-8'),
        ),
        box.el,
        statGrid([
          { label: 'Words', value: words },
          { label: 'Speech until', value: clock(segs[segs.length - 1].end) },
          { label: 'Segments', value: segs.length },
        ]),
      );
    }

    function rebuild() {
      if (!segs.length) return;
      const n = Number(chars.value);
      cues = toCues(segs, Number.isFinite(n) && n >= 10 ? Math.min(100, n) : 42, Number(lines.value));
      showSubs();
    }
    let attachTimer = 0;
    function attach() {
      clearTimeout(attachTimer);
      attachTimer = window.setTimeout(() => {
        const v = player.querySelector('video');
        if (!v) return;
        v.querySelectorAll('track').forEach((t) => t.remove());
        if (trackUrl) URL.revokeObjectURL(trackUrl);
        trackUrl = URL.createObjectURL(new Blob([toVtt(cues)], { type: 'text/vtt' }));
        const tr = h('track', { kind: 'subtitles', label: 'Generated', src: trackUrl, default: 'default' }) as HTMLTrackElement;
        v.append(tr);
        tr.track.mode = 'showing';
      }, 300);
    }
    function showSubs() {
      attach();
      const media = player.querySelector('video,audio') as HTMLMediaElement | null;
      const list = cues.slice(0, 400).map((c) =>
        h(
          'div',
          { style: 'display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;align-items:center' },
          button(clock(c.start), {
            size: 'sm',
            variant: 'ghost',
            icon: 'play',
            onClick: () => {
              if (!media) return;
              media.currentTime = c.start;
              void media.play().catch(() => {});
            },
          }),
          input({
            value: c.text.replace(/\n/g, ' / '),
            attrs: { 'aria-label': `Subtitle at ${clock(c.start)}` },
            onInput: (v: string) => {
              c.text = v.split(/\s*\/\s+/).join('\n').trim();
              attach();
            },
          } as any),
        ),
      );
      setChildren(
        out,
        panel(
          {
            title: 'Subtitles',
            actions: [
              downloadButton('SRT', () => toSrt(cues.filter((c) => c.text)), () => `${name}.srt`, 'application/x-subrip;charset=utf-8', 'primary'),
              downloadButton('VTT', () => toVtt(cues.filter((c) => c.text)), () => `${name}.vtt`, 'text/vtt;charset=utf-8'),
              copyButton(() => toSrt(cues.filter((c) => c.text)), 'Copy SRT'),
            ],
          },
          h('div', { class: 'tk-hint' }, 'Fix any wrong words here. A " / " marks a line break. Click a time to play from there. Changing the line settings restarts from the original text.'),
          h('div', { class: 'tk-col', style: 'gap:6px;max-height:60vh;overflow:auto' }, list),
          cues.length > 400 ? notice(`Only the first 400 of ${cues.length} subtitles can be edited here. The download has all of them.`, 'info') : null,
        ),
        statGrid([
          { label: 'Subtitles', value: cues.length },
          { label: 'Last one ends', value: clock(cues[cues.length - 1].end) },
        ]),
      );
    }

    function go() {
      if (!file) return;
      const f = file;
      void ai.job(runBtn, async () => {
        ai.progress(null, 'Reading the audio…');
        const pcm = await load16k(f, name);
        const live = h('div', { style: 'white-space:pre-wrap;max-height:240px;overflow:auto' });
        setChildren(out, panel('Live text', live));
        const stuck = new Set<string>();
        const result = await transcribe(ai, MODELS[model], pcm, { language: lang.value, task: task.value }, (list, partial) => {
          live.textContent = [...list.map((s) => s.text), partial.trim()].join(' ');
          live.scrollTop = live.scrollHeight;
        }, (at) => stuck.add(clock(at))).catch((e) => {
          setChildren(out);
          throw e;
        });
        segs = result;
        if (!segs.length) return setChildren(out, notice('No speech was recognised. Check the language setting and that the voice is clear.', 'warn'));
        if (kind === 'subs') rebuild();
        else showText();
        setChildren(
          err,
          stuck.size
            ? notice(`The model got stuck and repeated itself near ${[...stuck].slice(0, 5).join(', ')}. The text there is not reliable. Check the spoken language, or choose a better quality.`, 'warn')
            : null,
        );
      });
    }

    root.append(
      stack(
        dropzone({
          accept: AUDIO_OR_VIDEO_ACCEPT,
          ctx,
          label: kind === 'subs' ? 'Drop a video or audio file here' : 'Drop an audio or video file here',
          hint: 'MP3, WAV, M4A, OGG, MP4, WebM and more. The file stays on your device.',
          onFiles: ([f]) => f && setFile(f, baseName(f.name)),
        }),
        kind === 'text' ? micRecorder(ctx, (b) => setFile(b, 'recording'), (m) => setChildren(err, notice(m, 'error'))) : null,
        err,
        ai.el,
        player,
        controls,
        out,
      ),
    );
    return () => {
      if (url) URL.revokeObjectURL(url);
      if (trackUrl) URL.revokeObjectURL(trackUrl);
    };
  };
}

export default {
  'ai-speech-to-text': speechTool('text'),
  'ai-subtitle-generator': speechTool('subs'),
} as Record<string, ToolMount>;
