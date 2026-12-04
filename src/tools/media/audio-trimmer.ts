/**
 * Audio Trimmer (and Ringtone Maker): waveform selection with handles, zoom, loop preview,
 * fades, keep/remove selection, export WAV/MP3/Opus.
 */
import type { ToolMount, ToolContext } from '../types';
import {
  h,
  stack,
  panel,
  row,
  grid2,
  button,
  notice,
  dropzone,
  setChildren,
  formatBytes,
  baseName,
  input,
  segmented,
  checkbox,
  select,
  icon,
  toast,
} from '../../lib/ui';
import {
  AUDIO_ACCEPT,
  BufferPlayer,
  applyFades,
  concatBuffers,
  decodeAudioFile,
  describeBuffer,
  fmtTime,
  hasWebAudio,
  makeBuffer,
  parseTime,
  releaseAudioOn,
  sliceBuffer,
  type FadeCurve,
} from './_audio';
import { Waveform } from './_wave';
import { exportPanel, unsupportedAudioNotice } from './_audio-ui';
import { ensureStyle } from './_style';
import { ffmpegNotice, runFfmpeg } from './_ffmpeg';

interface TrimConfig {
  ringtone?: boolean;
}

function makeTool(cfg: TrimConfig): ToolMount {
  return (root: HTMLElement, ctx: ToolContext) => {
    ensureStyle();
    if (!hasWebAudio()) return void root.append(stack(unsupportedAudioNotice()));
    releaseAudioOn(ctx.signal);
    const maxLen = cfg.ringtone ? 40 : Infinity;
    let file: File | null = null;
    let buf: AudioBuffer | null = null;
    let mode: 'keep' | 'remove' = 'keep';

    const player = new BufferPlayer(ctx.signal);
    const preview = new BufferPlayer(ctx.signal);
    let previewMap: ((t: number) => number) | null = null;

    const wave = new Waveform({
      height: 190,
      selectable: true,
      zoomable: true,
      dimOutside: true,
      signal: ctx.signal,
      emptyText: 'Load a file to see its waveform',
      onSelect: (s, e, done) => {
        if (cfg.ringtone && e - s > maxLen) {
          wave.setSelection(s, s + maxLen);
          if (done) toast(`Ringtones can be at most ${maxLen} seconds`, 'info');
        }
        syncInputs();
        if (done && player.playing && loop.input.checked) playSelection();
      },
      onSeek: (t) => {
        preview.stop();
        player.seek(t);
        if (!player.playing) wave.setPlayhead(t);
        syncTime();
      },
    });
    player.onTime = (t) => {
      wave.setPlayhead(t);
      syncTime();
    };
    preview.onTime = (t) => {
      if (previewMap) wave.setPlayhead(previewMap(t));
      syncTime(previewMap ? previewMap(t) : t);
    };

    // --- transport -----------------------------------------------------------
    const timeEl = h('span', { class: 'mx-time' }, '0:00.00');
    const durEl = h('span', { class: 'mx-sub' }, ' / 0:00.00');
    const playBtn = button('Play', { icon: 'play', onClick: () => togglePlay() });
    const selBtn = button('Play selection', { icon: 'play', variant: 'primary', onClick: () => playSelection() });
    const prevBtn = button('Preview result', { icon: 'headphones', onClick: () => playResult() });
    const loop = checkbox('Loop', { checked: false, onChange: (v) => (player.loop = v) });
    const setStart = button('Start here', { icon: 'arrow-right', size: 'sm', variant: 'ghost', title: 'Set selection start at the playhead (I)', onClick: () => markAt('start') });
    const setEnd = button('End here', { icon: 'arrow-left', size: 'sm', variant: 'ghost', title: 'Set selection end at the playhead (O)', onClick: () => markAt('end') });
    const selAll = button('Select all', { icon: 'maximize', size: 'sm', variant: 'ghost', onClick: () => { if (buf) { wave.setSelection(0, Math.min(buf.duration, maxLen)); syncInputs(); } } });
    const stateIcons = (b: HTMLButtonElement, playing: boolean, label: string) => setChildren(b, icon(playing ? 'pause' : 'play'), h('span', null, playing ? 'Pause' : label));
    player.onState = (p) => {
      stateIcons(playBtn, p && !rangePlay, 'Play');
      stateIcons(selBtn, p && rangePlay, 'Play selection');
    };
    preview.onState = (p) => setChildren(prevBtn, icon(p ? 'pause' : 'headphones'), h('span', null, p ? 'Stop preview' : 'Preview result'));
    let rangePlay = false;

    function togglePlay() {
      preview.stop();
      if (player.playing) return player.pause();
      rangePlay = false;
      player.loop = false;
      player.play(player.currentTime >= (buf?.duration ?? 0) - 0.01 ? 0 : player.currentTime);
    }
    function playSelection() {
      if (!buf || !wave.sel) return;
      preview.stop();
      if (player.playing && rangePlay) return player.pause();
      rangePlay = true;
      player.loop = loop.input.checked;
      const { start, end } = wave.sel;
      if (mode === 'keep') player.play(start, end);
      else {
        // remove mode: play a few seconds around the cut
        player.loop = false;
        rangePlay = false;
        playResult(Math.max(0, start - 3));
      }
    }
    function playResult(fromOriginal?: number) {
      if (!buf || !wave.sel) return;
      if (preview.playing) return preview.stop();
      player.pause();
      const out = build();
      const { start, end } = wave.sel;
      const cut = end - start;
      previewMap = mode === 'keep' ? (t) => t + start : (t) => (t < start ? t : t + cut);
      preview.setBuffer(out);
      preview.play(fromOriginal !== undefined ? Math.min(fromOriginal, out.duration - 0.05) : 0);
    }
    function markAt(which: 'start' | 'end') {
      if (!buf) return;
      const t = player.currentTime;
      const s = wave.sel ?? { start: 0, end: buf.duration };
      if (which === 'start') wave.setSelection(Math.min(t, s.end - 0.01), s.end);
      else wave.setSelection(s.start, Math.max(t, s.start + 0.01));
      syncInputs();
    }
    function syncTime(t = player.currentTime) {
      timeEl.textContent = fmtTime(t);
    }

    // --- selection inputs ----------------------------------------------------
    const startIn = input({ mono: true, attrs: { 'aria-label': 'Start time', inputmode: 'decimal' } });
    const endIn = input({ mono: true, attrs: { 'aria-label': 'End time', inputmode: 'decimal' } });
    const lenEl = h('div', { class: 'tk-big-result', style: 'font-size:1.5rem' }, '—');
    const lenHint = h('div', { class: 'tk-hint' });
    const commit = () => {
      if (!buf) return;
      const s = parseTime(startIn.value);
      const e = parseTime(endIn.value);
      if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) {
        toast('Enter times like 1:05.5 or 65.5 (end after start)', 'error');
        return syncInputs();
      }
      wave.setSelection(s, cfg.ringtone ? Math.min(e, s + maxLen) : e);
      syncInputs();
      const span = wave.viewEnd - wave.viewStart;
      if (wave.sel && (wave.sel.start < wave.viewStart || wave.sel.end > wave.viewEnd) && span < buf.duration) wave.setView(wave.sel.start - span * 0.1, wave.sel.start + span * 0.9);
    };
    for (const el of [startIn, endIn]) {
      el.addEventListener('change', commit);
      el.addEventListener('keydown', (e) => e.key === 'Enter' && commit());
    }
    function syncInputs() {
      if (!buf || !wave.sel) return;
      startIn.value = fmtTime(wave.sel.start, 3);
      endIn.value = fmtTime(wave.sel.end, 3);
      const out = outLength();
      lenEl.textContent = fmtTime(out, 2);
      lenHint.textContent = mode === 'keep' ? `Selection: ${fmtTime(wave.sel.end - wave.sel.start)} of ${fmtTime(buf.duration)}` : `Removing ${fmtTime(wave.sel.end - wave.sel.start)} from ${fmtTime(buf.duration)}`;
      ringWarn.hidden = !(cfg.ringtone && out > 30);
    }
    const outLength = () => (!buf || !wave.sel ? 0 : mode === 'keep' ? wave.sel.end - wave.sel.start : buf.duration - (wave.sel.end - wave.sel.start));
    const modeSeg = segmented(
      [
        { value: 'keep', label: 'Keep selection' },
        { value: 'remove', label: 'Remove selection' },
      ],
      { value: 'keep', onChange: (v) => { mode = v as 'keep' | 'remove'; syncInputs(); } },
    );
    const ringWarn = h('div', { hidden: true }, notice('Longer than 30 s: fine for iPhone ringtones (max 40 s), but iPhone text/alert tones must be 30 s or less.', 'warn'));
    const lengthPills = cfg.ringtone
      ? h(
          'div',
          { class: 'mx-pills' },
          [15, 20, 25, 30, 40].map((n) =>
            h('button', { type: 'button', onClick: () => { if (!buf) return; const s = wave.sel?.start ?? 0; const st = Math.max(0, Math.min(s, buf.duration - n)); wave.setSelection(st, Math.min(buf.duration, st + n)); syncInputs(); } }, `${n} s`),
          ),
          h('button', { type: 'button', title: 'Select the loudest part (often the chorus)', onClick: () => autoPick() }, '✦ Loudest part'),
        )
      : null;

    function autoPick(len = 30) {
      if (!buf) return;
      const L = Math.min(len, buf.duration);
      const sr = buf.sampleRate;
      const step = Math.round(sr * 0.5);
      const d = buf.getChannelData(0);
      const blocks: number[] = [];
      for (let i = 0; i < buf.length; i += step) {
        let s = 0;
        const z = Math.min(buf.length, i + step);
        for (let k = i; k < z; k += 4) s += d[k] * d[k];
        blocks.push(s);
      }
      const win = Math.max(1, Math.round(L / 0.5));
      let best = 0;
      let bestSum = -1;
      let sum = 0;
      for (let i = 0; i < blocks.length; i++) {
        sum += blocks[i];
        if (i >= win) sum -= blocks[i - win];
        if (i >= win - 1 && sum > bestSum) {
          bestSum = sum;
          best = i - win + 1;
        }
      }
      const st = Math.min(best * 0.5, Math.max(0, buf.duration - L));
      wave.setSelection(st, st + L);
      syncInputs();
    }

    // --- fades ---------------------------------------------------------------
    const fadeIn = h('input', { type: 'range', class: 'tk-range', min: 0, max: 10, step: 0.1, value: cfg.ringtone ? 1 : 0 });
    const fadeOut = h('input', { type: 'range', class: 'tk-range', min: 0, max: 10, step: 0.1, value: cfg.ringtone ? 2 : 0 });
    const fiVal = h('span', { class: 'tk-val' });
    const foVal = h('span', { class: 'tk-val' });
    const curve = select(
      [
        { value: 'scurve', label: 'S-curve (smooth)' },
        { value: 'linear', label: 'Linear' },
        { value: 'exponential', label: 'Exponential' },
        { value: 'logarithmic', label: 'Logarithmic' },
      ],
      { value: 'scurve' },
    );
    const syncFades = () => {
      fiVal.textContent = `${Number(fadeIn.value).toFixed(1)} s`;
      foVal.textContent = `${Number(fadeOut.value).toFixed(1)} s`;
    };
    fadeIn.addEventListener('input', syncFades);
    fadeOut.addEventListener('input', syncFades);
    syncFades();

    function build(): AudioBuffer {
      const b = buf!;
      const s = wave.sel ?? { start: 0, end: b.duration };
      let out: AudioBuffer;
      if (mode === 'keep') out = sliceBuffer(b, s.start, s.end);
      else {
        const parts: AudioBuffer[] = [];
        if (s.start > 0.001) parts.push(sliceBuffer(b, 0, s.start));
        if (s.end < b.duration - 0.001) parts.push(sliceBuffer(b, s.end, b.duration));
        if (!parts.length) throw new Error('Nothing would be left. Make the selection smaller.');
        out = parts.length === 1 ? parts[0] : concatBuffers(parts, 0.01);
      }
      const ch = Array.from({ length: out.numberOfChannels }, (_, i) => out.getChannelData(i).slice());
      let fi = Number(fadeIn.value);
      let fo = Number(fadeOut.value);
      if (fi + fo > out.duration) {
        const k = out.duration / (fi + fo);
        fi *= k;
        fo *= k;
      }
      applyFades(ch, out.sampleRate, fi, fo, curve.value as FadeCurve);
      return makeBuffer(ch, out.sampleRate);
    }

    // --- export ----------------------------------------------------------------
    const m4rBtn = cfg.ringtone
      ? button('Make iPhone .m4r (ffmpeg)', {
          icon: 'smartphone',
          size: 'sm',
          onClick: async () => {
            if (!buf) return;
            const out = build();
            const { encodeWav } = await import('./_audio');
            const name = `${baseName(file?.name ?? 'ringtone')}-ringtone`;
            await runFfmpeg({
              button: m4rBtn!,
              signal: ctx.signal,
              input: { name: 'in.wav', data: encodeWav(out) },
              args: ['-i', 'in.wav', '-c:a', 'aac', '-b:a', '192k', '-f', 'ipod', 'out.m4r'],
              output: 'out.m4r',
              downloadName: name + '.m4r',
              mime: 'audio/mp4',
            });
          },
        })
      : null;
    const exp = exportPanel({
      getBuffer: () => (buf ? build() : null),
      getName: () => `${baseName(file?.name ?? 'audio')}${cfg.ringtone ? '-ringtone' : '-trimmed'}`,
      key: cfg.ringtone ? 'ringtone' : 'trimmer',
      default: cfg.ringtone ? 'mp3' : 'wav',
      signal: ctx.signal,
      extra: cfg.ringtone
        ? h(
            'div',
            { class: 'tk-col', style: 'margin-top:12px;gap:8px' },
            h('div', { class: 'tk-hint' }, 'Android: save as MP3 and copy it to the Ringtones folder (or open it and choose "Set as ringtone"). iPhone: ringtones are AAC .m4r files — import the MP3 with GarageBand, or make an .m4r here with the optional ffmpeg encoder.'),
            row(m4rBtn!),
            ffmpegNotice(),
          )
        : null,
    });

    // --- layout --------------------------------------------------------------
    const titleEl = h('span', null, 'Audio');
    const infoEl = h('div', { class: 'mx-sub', style: 'margin:-6px 0 10px' });
    const editor = panel(
      null,
      h('div', { class: 'tk-panel-title' }, titleEl),
      infoEl,
      wave.el,
      h(
        'div',
        { class: 'tk-row between', style: 'margin-top:12px' },
        h('div', { class: 'mx-transport' }, selBtn, playBtn, prevBtn, loop),
        h('div', null, timeEl, durEl),
      ),
      h('div', { class: 'tk-row', style: 'margin-top:8px' }, setStart, setEnd, selAll),
      h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'Drag across the waveform to select, drag the purple handles to adjust. Ctrl + scroll to zoom. Keys: Space play/pause, I / O set start / end at the playhead.'),
    );
    const selPanel = panel(
      cfg.ringtone ? 'Ringtone length' : 'Selection',
      h('div', { class: 'tk-col' }, cfg.ringtone ? null : modeSeg, lengthPills, h('div', { class: 'tk-grid-2' }, h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Start'), startIn), h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'End'), endIn)), h('div', null, h('div', { class: 'tk-label' }, 'Result length'), lenEl, lenHint), ringWarn),
    );
    const fadePanel = panel(
      'Fades',
      h(
        'div',
        { class: 'tk-options stack' },
        h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Fade in', fiVal), fadeIn),
        h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Fade out', foVal), fadeOut),
        h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Curve'), curve),
      ),
    );
    const workspace = h('div', { class: 'tk-col', hidden: true }, editor, grid2(selPanel, h('div', { class: 'tk-col' }, fadePanel)), exp.el);
    const status = h('div');
    const drop = dropzone({
      accept: AUDIO_ACCEPT,
      ctx,
      label: cfg.ringtone ? 'Drop a song here or click to choose' : 'Drop an audio file here or click to choose',
      hint: 'MP3, WAV, M4A, OGG, FLAC, WebM… · Stays on your device',
      onFiles: (f) => void load(f[0]),
    });

    async function load(f: File) {
      setChildren(status, notice('Decoding audio…', 'info'));
      player.stop();
      preview.stop();
      try {
        const b = await decodeAudioFile(f, f.name);
        file = f;
        buf = b;
        player.setBuffer(b);
        wave.setBuffer(b);
        titleEl.textContent = f.name;
        infoEl.textContent = `${describeBuffer(b)} · ${formatBytes(f.size)}`;
        durEl.textContent = ' / ' + fmtTime(b.duration);
        workspace.hidden = false;
        drop.classList.add('compact');
        setChildren(status);
        if (cfg.ringtone) autoPick(Math.min(30, b.duration));
        else wave.setSelection(b.duration * 0.1, b.duration * 0.9);
        syncInputs();
        syncTime(0);
      } catch (e: any) {
        setChildren(status, notice(e?.message ?? String(e), 'error'));
      }
    }

    const onKey = (e: KeyboardEvent) => {
      if (!buf || workspace.hidden) return;
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Space') {
        if (t && t.tagName === 'BUTTON') return;
        e.preventDefault();
        if (rangePlay || mode === 'keep') playSelection();
        else togglePlay();
      } else if (e.key === 'i' || e.key === 'I') markAt('start');
      else if (e.key === 'o' || e.key === 'O') markAt('end');
    };
    document.addEventListener('keydown', onKey);
    ctx.signal.addEventListener('abort', () => document.removeEventListener('keydown', onKey));

    root.append(stack(drop, status, workspace));
  };
}

const map: Record<string, ToolMount> = {
  'audio-trimmer': makeTool({}),
  'ringtone-maker': makeTool({ ringtone: true }),
};
export default map;
