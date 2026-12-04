/**
 * Media group: shared audio UI (export controls, play buttons, the audio-effect tool factory).
 */
import type { ToolMount } from '../types';
import {
  h,
  stack,
  panel,
  row,
  button,
  busy,
  notice,
  statGrid,
  dropzone,
  downloadBlob,
  toast,
  setChildren,
  progressBar,
  formatBytes,
  baseName,
  segmented,
  select,
  persisted,
  icon,
  debounce,
  type Child,
  type Stat,
} from '../../lib/ui';
import { renderOptions, type OptionSpec, type OptionValues } from '../../lib/options';
import {
  AUDIO_ACCEPT,
  BufferPlayer,
  decodeAudioFile,
  describeBuffer,
  encodeMp3,
  encodeOpus,
  encodeWav,
  canEncodeOpus,
  hasWebAudio,
  releaseAudioOn,
  fmtTime,
  type EncodeApi,
} from './_audio';
import { Waveform } from './_wave';
import { ensureStyle } from './_style';

// ---------------------------------------------------------------------------
// Export controls
// ---------------------------------------------------------------------------
export type AudioFormat = 'wav' | 'mp3' | 'opus';
export interface ExportSettings {
  format: AudioFormat;
  kbps: number;
  bitDepth: 16 | 24 | 32;
}
export const FORMAT_LABEL: Record<AudioFormat, string> = { wav: 'WAV', mp3: 'MP3', opus: 'Opus' };
export const FORMAT_EXT: Record<AudioFormat, string> = { wav: 'wav', mp3: 'mp3', opus: 'opus' };

export async function encodeAudio(b: AudioBuffer, s: ExportSettings, api: EncodeApi = {}): Promise<Blob> {
  if (s.format === 'mp3') return encodeMp3(b, s.kbps, api);
  if (s.format === 'opus') return encodeOpus(b, Math.min(256, s.kbps), api);
  api.onProgress?.(1);
  return encodeWav(b, s.bitDepth);
}

/** Format + quality picker. Opus appears only when WebCodecs can encode it. */
export function exportControls(o: { formats?: AudioFormat[]; default?: AudioFormat; key?: string; bitDepth?: boolean; onChange?: () => void } = {}) {
  const store = persisted<Partial<ExportSettings>>('media-export:' + (o.key ?? 'default'), {});
  const saved = store.get();
  const formats = o.formats ?? ['wav', 'mp3', 'opus'];
  const settings: ExportSettings = {
    format: (saved.format && formats.includes(saved.format) ? saved.format : o.default ?? formats[0]) as AudioFormat,
    kbps: saved.kbps ?? 192,
    bitDepth: (saved.bitDepth ?? 16) as 16 | 24 | 32,
  };
  const segHost = h('div');
  const kbps = select(
    [64, 96, 128, 160, 192, 256, 320].map((k) => ({ value: String(k), label: `${k} kbps${k === 128 ? ' (smaller)' : k === 192 ? ' (good)' : k === 320 ? ' (best)' : ''}` })),
    { value: String(settings.kbps), onChange: (v) => { settings.kbps = Number(v); save(); } },
  );
  const depth = select(
    [
      { value: '16', label: '16-bit PCM (standard)' },
      { value: '24', label: '24-bit PCM' },
      { value: '32', label: '32-bit float' },
    ],
    { value: String(settings.bitDepth), onChange: (v) => { settings.bitDepth = Number(v) as 16 | 24 | 32; save(); } },
  );
  const kbpsField = h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Bitrate'), kbps);
  const depthField = h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Bit depth'), depth);
  const note = h('div', { class: 'tk-hint' });
  function save() {
    store.set({ ...settings });
    sync();
    o.onChange?.();
  }
  function sync() {
    kbpsField.hidden = settings.format === 'wav';
    depthField.hidden = settings.format !== 'wav' || !o.bitDepth;
    note.textContent =
      settings.format === 'wav'
        ? 'Lossless, plays everywhere, larger files.'
        : settings.format === 'mp3'
          ? 'Compressed, plays everywhere.'
          : 'Modern codec: very good quality at small sizes (.opus file).';
  }
  function buildSeg(list: AudioFormat[]) {
    if (!list.includes(settings.format)) settings.format = list[0];
    const seg = segmented(list.map((f) => ({ value: f, label: FORMAT_LABEL[f] })), {
      value: settings.format,
      onChange: (v) => {
        settings.format = v as AudioFormat;
        save();
      },
    });
    setChildren(segHost, seg);
    sync();
  }
  const base = formats.filter((f) => f !== 'opus');
  buildSeg(base);
  if (formats.includes('opus'))
    canEncodeOpus().then((ok) => {
      if (ok) buildSeg(formats);
    });
  const el = h(
    'div',
    { class: 'tk-options stack' },
    h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Format'), segHost),
    kbpsField,
    depthField,
    note,
  );
  return { el, settings, ext: () => FORMAT_EXT[settings.format] };
}

/** Panel with export controls, a Download button and progress. */
export function exportPanel(o: {
  getBuffer: () => AudioBuffer | null | Promise<AudioBuffer | null>;
  getName: () => string;
  key?: string;
  formats?: AudioFormat[];
  default?: AudioFormat;
  title?: string;
  label?: string;
  bitDepth?: boolean;
  signal?: AbortSignal;
  extra?: Child;
}) {
  const ctl = exportControls({ formats: o.formats, default: o.default, key: o.key, bitDepth: o.bitDepth ?? true });
  const prog = progressBar();
  const progWrap = h('div', { hidden: true }, prog);
  const info = h('div', { class: 'tk-hint' });
  const btn = button(o.label ?? 'Download', {
    variant: 'primary',
    icon: 'download',
    onClick: () =>
      busy(btn, async () => {
        const b = await o.getBuffer();
        if (!b) return toast('Nothing to export yet', 'error');
        progWrap.hidden = false;
        prog.set(0);
        try {
          const blob = await encodeAudio(b, ctl.settings, { onProgress: (f) => prog.set(f), signal: o.signal });
          const name = `${o.getName()}.${ctl.ext()}`;
          downloadBlob(blob, name);
          info.textContent = `Saved ${name} · ${formatBytes(blob.size)} · ${fmtTime(b.duration)}`;
        } catch (e: any) {
          if (e?.name !== 'AbortError') toast(e?.message ?? String(e), 'error', 5000);
        } finally {
          progWrap.hidden = true;
        }
      }, 'Encoding…'),
  });
  const el = panel(o.title ?? 'Export', ctl.el, o.extra ?? null, h('div', { style: 'margin-top:12px' }, row(btn)), progWrap, info);
  progWrap.style.marginTop = '10px';
  info.style.marginTop = '8px';
  return { el, button: btn, controls: ctl };
}

// ---------------------------------------------------------------------------
// Play button bound to a BufferPlayer
// ---------------------------------------------------------------------------
export function playButton(player: BufferPlayer, o: { label?: string; range?: () => [number, number] | null; size?: 'sm' | 'md' | 'lg'; variant?: 'primary' | 'secondary' | 'ghost' } = {}) {
  const label = o.label ?? 'Play';
  const b = button(label, { icon: 'play', size: o.size ?? 'sm', variant: o.variant });
  const prev = player.onState;
  const set = (p: boolean) => setChildren(b, icon(p ? 'pause' : 'play'), h('span', null, p ? 'Pause' : label));
  player.onState = (p) => {
    prev?.(p);
    set(p);
  };
  b.addEventListener('click', () => {
    if (player.playing) return player.pause();
    const r = o.range?.();
    if (r) {
      const pos = player.currentTime;
      const from = pos >= r[0] && pos < r[1] - 0.02 ? pos : r[0];
      player.play(from, r[1]);
    } else player.play();
  });
  return b;
}

/** Waveform + player pair with click-to-seek. */
export function wavePlayer(signal: AbortSignal, o: { height?: number; zoomable?: boolean; split?: boolean; emptyText?: string } = {}) {
  const player = new BufferPlayer(signal);
  const wave = new Waveform({ ...o, signal, onSeek: (t) => player.seek(t) });
  player.onTime = (t) => wave.setPlayhead(t);
  return { player, wave };
}

export function unsupportedAudioNotice(): HTMLElement {
  return notice('Your browser does not support the Web Audio API, which this tool needs. Please use a recent version of Chrome, Edge, Firefox or Safari.', 'error');
}

// ---------------------------------------------------------------------------
// audioEffectTool: audio file in -> processed audio out (with preview + export)
// ---------------------------------------------------------------------------
export interface ProcApi {
  progress(fraction: number | null, label?: string): void;
  signal: AbortSignal;
}
export interface AudioEffectConfig {
  options?: OptionSpec[];
  process: (input: AudioBuffer, o: OptionValues, api: ProcApi) => AudioBuffer | Promise<AudioBuffer>;
  /** Added to the output file name, e.g. "-louder". */
  suffix: string | ((o: OptionValues) => string);
  /** Re-process on every option change (default true). False shows an Apply button. */
  live?: boolean;
  applyLabel?: string;
  intro?: Child;
  presets?: { label: string; values: OptionValues }[];
  stats?: (input: AudioBuffer, output: AudioBuffer, o: OptionValues) => Stat[];
  /** Return a warning shown above the result (e.g. "this file is mono"). */
  warn?: (input: AudioBuffer, o: OptionValues) => string | null;
  /** Draw extra info on the input waveform (regions, markers). */
  decorate?: (inputWave: Waveform, input: AudioBuffer, o: OptionValues, output: AudioBuffer | null) => void;
  formats?: AudioFormat[];
  defaultFormat?: AudioFormat;
  accept?: string;
  /** Show channels in separate lanes. */
  split?: boolean;
  /** Extra element under the settings (e.g. an EQ curve). Called with the option values. */
  settingsExtra?: (o: OptionValues) => Child;
  /** Persist option values under this key. */
  persistKey?: string;
}

export function audioEffectTool(cfg: AudioEffectConfig): ToolMount {
  return (root, ctx) => {
    ensureStyle();
    if (!hasWebAudio()) {
      root.append(stack(unsupportedAudioNotice()));
      return;
    }
    releaseAudioOn(ctx.signal);
    const live = cfg.live !== false;
    let file: File | null = null;
    let input: AudioBuffer | null = null;
    let output: AudioBuffer | null = null;
    let seq = 0;
    let jobAbort: AbortController | null = null;

    const store = cfg.persistKey ? persisted<OptionValues>('media-fx:' + cfg.persistKey, {}) : null;
    const opts = cfg.options?.length
      ? renderOptions(cfg.options, (v) => {
          store?.set({ ...v });
          onOptions();
        }, { stack: true, initial: store?.get() })
      : null;
    const extraHost = h('div');
    const presets = cfg.presets?.length
      ? h(
          'div',
          { class: 'mx-pills', style: 'margin-bottom:12px' },
          cfg.presets.map((p) =>
            h(
              'button',
              {
                type: 'button',
                onClick: () => {
                  for (const [k, v] of Object.entries(p.values)) opts?.set(k, v);
                  store?.set({ ...opts!.values });
                  onOptions();
                },
              },
              p.label,
            ),
          ),
        )
      : null;
    const applyBtn = live ? null : button(cfg.applyLabel ?? 'Apply', { variant: 'primary', icon: 'play', onClick: () => runProcess() });
    const staleNote = h('div', { class: 'tk-hint', hidden: true }, 'Settings changed. Click Apply to update the result.');

    const orig = wavePlayer(ctx.signal, { height: 110, split: cfg.split, zoomable: true });
    const res = wavePlayer(ctx.signal, { height: 110, split: cfg.split, zoomable: true, emptyText: 'Result appears here' });
    const origInfo = h('div', { class: 'mx-sub', style: 'margin-bottom:8px' });
    const resInfo = h('div', { class: 'mx-sub', style: 'margin-bottom:8px' });
    const stats = statGrid();
    stats.style.marginTop = '12px';
    const msg = h('div', { class: 'tk-col', style: 'margin-top:10px' });
    const prog = progressBar();
    const progLabel = h('div', { class: 'tk-hint' });
    const progWrap = h('div', { class: 'tk-col', style: 'gap:6px;margin-bottom:10px', hidden: true }, prog, progLabel);

    const exp = exportPanel({
      getBuffer: () => (stale && !live ? runProcess().then(() => output) : output),
      getName: () => `${baseName(file?.name ?? 'audio')}${typeof cfg.suffix === 'function' ? cfg.suffix(opts?.values ?? {}) : cfg.suffix}`,
      key: cfg.persistKey ?? 'fx',
      formats: cfg.formats,
      default: cfg.defaultFormat,
      signal: ctx.signal,
    });
    let stale = false;

    const origTitle = h('span', null, 'Original');
    const origPanel = panel(
      { title: undefined, actions: [] },
      h('div', { class: 'tk-panel-title' }, origTitle, row(playButton(orig.player, { label: 'Play original' }))),
      origInfo,
      orig.wave.el,
    );
    const resPanel = panel(
      { title: undefined },
      h('div', { class: 'tk-panel-title' }, h('span', null, 'Result'), row(playButton(res.player, { label: 'Play result', variant: 'primary' }))),
      progWrap,
      resInfo,
      res.wave.el,
      stats,
      msg,
    );
    const settingsPanel =
      opts || presets
        ? panel('Settings', presets, opts?.el ?? null, extraHost, applyBtn ? h('div', { style: 'margin-top:14px' }, row(applyBtn), staleNote) : null)
        : null;
    const workspace = h('div', { class: 'tk-side', hidden: true }, h('div', { class: 'tk-col' }, settingsPanel, exp.el), h('div', { class: 'tk-col' }, origPanel, resPanel));
    const loading = h('div', { hidden: true }, notice('Decoding audio…', 'info'));
    const errBox = h('div');
    const drop = dropzone({
      accept: cfg.accept ?? AUDIO_ACCEPT,
      ctx,
      label: 'Drop an audio file here or click to choose',
      hint: 'MP3, WAV, M4A, OGG, FLAC, WebM, AAC… · Processed on your device, never uploaded',
      onFiles: (f) => void load(f[0]),
    });

    async function load(f: File) {
      setChildren(errBox);
      loading.hidden = false;
      orig.player.stop();
      res.player.stop();
      try {
        const b = await decodeAudioFile(f, f.name);
        file = f;
        input = b;
        origTitle.textContent = f.name;
        origInfo.textContent = `${describeBuffer(b)} · ${formatBytes(f.size)}`;
        orig.player.setBuffer(b);
        orig.wave.setBuffer(b);
        workspace.hidden = false;
        drop.classList.add('compact');
        output = null;
        res.wave.setBuffer(null);
        res.player.setBuffer(null);
        await runProcess();
      } catch (e: any) {
        setChildren(errBox, notice(e?.message ?? String(e), 'error'));
      } finally {
        loading.hidden = true;
      }
    }

    const debounced = debounce(() => void runProcess(), 220);
    function onOptions() {
      if (cfg.settingsExtra) setChildren(extraHost, cfg.settingsExtra(opts?.values ?? {}));
      if (!input) return;
      if (live) debounced();
      else {
        stale = true;
        staleNote.hidden = false;
        if (cfg.decorate) cfg.decorate(orig.wave, input, opts?.values ?? {}, null);
      }
    }

    async function runProcess(): Promise<void> {
      if (!input) return;
      const my = ++seq;
      jobAbort?.abort();
      jobAbort = new AbortController();
      const signal = jobAbort.signal;
      const values = { ...(opts?.values ?? {}) };
      const t0 = performance.now();
      const showTimer = setTimeout(() => {
        if (my === seq) progWrap.hidden = false;
      }, 150);
      prog.set(null);
      progLabel.textContent = 'Processing…';
      if (applyBtn) applyBtn.disabled = true;
      setChildren(msg);
      try {
        const out = await cfg.process(input, values, {
          progress: (f, label) => {
            prog.set(f);
            if (label) progLabel.textContent = label;
          },
          signal,
        });
        if (my !== seq) return;
        output = out;
        stale = false;
        staleNote.hidden = true;
        const wasPlaying = res.player.playing;
        const pos = res.player.currentTime;
        res.player.setBuffer(out);
        res.wave.setBuffer(out, true);
        if (wasPlaying) res.player.play(Math.min(pos, out.duration - 0.05));
        resInfo.textContent = describeBuffer(out) + ` · processed in ${Math.max(1, Math.round(performance.now() - t0))} ms`;
        stats.update(cfg.stats ? cfg.stats(input, out, values) : []);
        const w = cfg.warn?.(input, values);
        if (w) msg.append(notice(w, 'warn'));
        cfg.decorate?.(orig.wave, input, values, out);
      } catch (e: any) {
        if (my !== seq || e?.name === 'AbortError') return;
        console.warn(e);
        setChildren(msg, notice(e?.message ?? String(e), 'error'));
      } finally {
        clearTimeout(showTimer);
        if (my === seq) {
          progWrap.hidden = true;
          if (applyBtn) applyBtn.disabled = false;
        }
      }
    }

    if (cfg.settingsExtra) setChildren(extraHost, cfg.settingsExtra(opts?.values ?? {}));
    root.append(stack(cfg.intro ?? null, drop, loading, errBox, workspace));
  };
}
