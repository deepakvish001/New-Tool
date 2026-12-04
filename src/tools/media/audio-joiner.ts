/**
 * Audio Joiner: concatenate files in a chosen order with crossfade or gap.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, row, button, busy, notice, dropzone, setChildren, toast, icon } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import {
  AUDIO_ACCEPT,
  BufferPlayer,
  channelsOf,
  concatBuffers,
  decodeAudioFile,
  describeBuffer,
  fmtTime,
  fromDb,
  hasWebAudio,
  makeBuffer,
  releaseAudioOn,
  resampleBuffer,
  scaleChannels,
  silence,
  toChannels,
  applyFades,
} from './_audio';
import { integratedLoudness, limit } from './_dsp';
import { Waveform, miniWave } from './_wave';
import { exportPanel, playButton, unsupportedAudioNotice } from './_audio-ui';
import { ensureStyle } from './_style';

interface Clip {
  id: number;
  file: File;
  buf: AudioBuffer;
}

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasWebAudio()) return void root.append(stack(unsupportedAudioNotice()));
  releaseAudioOn(ctx.signal);
  let clips: Clip[] = [];
  let nextId = 1;
  let joined: AudioBuffer | null = null;
  let dirty = true;
  const clipPlayer = new BufferPlayer(ctx.signal);
  let playingId = -1;
  clipPlayer.onState = (p) => {
    if (!p) playingId = -1;
    renderList();
  };

  const opts = renderOptions(
    [
      { key: 'xfade', label: 'Crossfade', type: 'range', min: 0, max: 8, step: 0.1, default: 0, unit: ' s', hint: 'Blend the end of each file into the next.' },
      { key: 'gap', label: 'Silence between files', type: 'range', min: 0, max: 5, step: 0.1, default: 0, unit: ' s', showIf: (v) => !v.xfade },
      { key: 'level', label: 'Match loudness of all files', type: 'checkbox', default: false, hint: 'Brings every file to the same loudness (−16 LUFS) before joining.' },
      { key: 'fin', label: 'Fade in at start', type: 'range', min: 0, max: 10, step: 0.1, default: 0, unit: ' s' },
      { key: 'fout', label: 'Fade out at end', type: 'range', min: 0, max: 10, step: 0.1, default: 0, unit: ' s' },
    ],
    () => markDirty(),
    { stack: true },
  );

  const list = h('div', { class: 'mx-list' });
  const summary = h('div', { class: 'tk-hint', style: 'margin-top:8px' });
  let dragFrom = -1;
  function renderList() {
    setChildren(
      list,
      clips.map((c, i) => {
        const item = h(
          'div',
          { class: 'mx-li', draggable: 'true' },
          icon('grip-vertical'),
          h('span', { style: 'font:700 .8rem var(--mono);color:var(--text-3);width:22px' }, String(i + 1)),
          miniWave(c.buf, 120, 32),
          h('span', { class: 'mx-li-name', title: c.file.name }, c.file.name),
          h('span', { class: 'tk-file-size' }, fmtTime(c.buf.duration, 1)),
          button('', {
            size: 'sm',
            variant: 'ghost',
            icon: playingId === c.id ? 'pause' : 'play',
            title: 'Listen',
            onClick: () => {
              if (playingId === c.id) return clipPlayer.stop();
              clipPlayer.setBuffer(c.buf);
              playingId = c.id;
              clipPlayer.play(0);
              renderList();
            },
          }),
          button('', { size: 'sm', variant: 'ghost', icon: 'arrow-up', title: 'Move up', disabled: i === 0, onClick: () => move(i, i - 1) }),
          button('', { size: 'sm', variant: 'ghost', icon: 'arrow-down', title: 'Move down', disabled: i === clips.length - 1, onClick: () => move(i, i + 1) }),
          button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Remove', onClick: () => { clips.splice(i, 1); changed(); } }),
        );
        item.addEventListener('dragstart', () => {
          dragFrom = i;
          item.classList.add('dragging');
        });
        item.addEventListener('dragend', () => item.classList.remove('dragging'));
        item.addEventListener('dragover', (e) => e.preventDefault());
        item.addEventListener('drop', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (dragFrom >= 0) move(dragFrom, i);
        });
        return item;
      }),
    );
    const total = clips.reduce((t, c) => t + c.buf.duration, 0);
    summary.textContent = clips.length ? `${clips.length} file${clips.length > 1 ? 's' : ''} · ${fmtTime(total)} before crossfades/gaps` : '';
  }
  function move(a: number, b: number) {
    if (b < 0 || b >= clips.length || a === b) return;
    const [x] = clips.splice(a, 1);
    clips.splice(b, 0, x);
    changed();
  }
  function changed() {
    workspace.hidden = clips.length === 0;
    drop.classList.toggle('compact', clips.length > 0);
    renderList();
    markDirty();
  }
  function markDirty() {
    dirty = true;
    joined = null;
    resPlayer.stop();
    wave.setBuffer(null);
    wave.setMarkers([]);
    resInfo.textContent = clips.length < 2 ? 'Add at least two files.' : 'Click "Join files" to build the result.';
  }

  async function build(): Promise<AudioBuffer | null> {
    if (clips.length < 1) return null;
    if (!dirty && joined) return joined;
    const v = opts.values;
    const rate = Math.max(...clips.map((c) => c.buf.sampleRate));
    const nch = Math.max(...clips.map((c) => Math.min(2, c.buf.numberOfChannels))) as 1 | 2;
    const parts: AudioBuffer[] = [];
    for (const c of clips) {
      let b = await resampleBuffer(c.buf, rate);
      b = toChannels(b, nch);
      if (v.level) {
        const ch = channelsOf(b);
        const l = integratedLoudness(ch, rate);
        if (Number.isFinite(l)) scaleChannels(ch, fromDb(-16 - l));
        b = makeBuffer(ch, rate);
      }
      parts.push(b);
    }
    let out = v.xfade > 0 ? concatBuffers(parts, v.xfade) : v.gap > 0 ? concatBuffers(parts.flatMap((p, i) => (i ? [silence(v.gap, rate, nch), p] : [p]))) : concatBuffers(parts);
    const ch = channelsOf(out);
    applyFades(ch, rate, Math.min(v.fin, out.duration / 2), Math.min(v.fout, out.duration / 2), 'scurve');
    if (v.level) limit(ch, rate, fromDb(-1));
    out = makeBuffer(ch, rate);
    // boundaries for display
    const marks: number[] = [];
    let t = 0;
    parts.slice(0, -1).forEach((p) => {
      t += p.duration + (v.xfade > 0 ? -Math.min(v.xfade, p.duration) : v.gap);
      marks.push(t);
    });
    wave.setBuffer(out);
    wave.setMarkers(marks);
    resPlayer.setBuffer(out);
    resInfo.textContent = describeBuffer(out);
    joined = out;
    dirty = false;
    return out;
  }

  const resPlayer = new BufferPlayer(ctx.signal);
  const wave = new Waveform({ height: 120, zoomable: true, signal: ctx.signal, emptyText: 'Joined audio appears here', onSeek: (t) => resPlayer.seek(t) });
  resPlayer.onTime = (t) => wave.setPlayhead(t);
  const resInfo = h('div', { class: 'mx-sub', style: 'margin-bottom:8px' });
  const joinBtn = button('Join files', {
    variant: 'primary',
    icon: 'layers',
    onClick: () =>
      busy(joinBtn, async () => {
        if (clips.length < 2) return toast('Add at least two files', 'error');
        try {
          dirty = true;
          await build();
        } catch (e: any) {
          toast(e?.message ?? String(e), 'error', 5000);
        }
      }, 'Joining…'),
  });
  const resPlay = playButton(resPlayer, { label: 'Play', size: 'md' });
  // build first when the result is out of date
  resPlay.addEventListener(
    'click',
    (e) => {
      if (resPlayer.playing || (!dirty && joined)) return;
      e.stopImmediatePropagation();
      if (clips.length < 2) return toast('Add at least two files', 'error');
      void build().then((b) => b && resPlayer.play(0));
    },
    true,
  );
  const exp = exportPanel({
    getBuffer: async () => {
      if (clips.length < 2) {
        toast('Add at least two files', 'error');
        return null;
      }
      return build();
    },
    getName: () => 'joined-audio',
    key: 'joiner',
    signal: ctx.signal,
  });
  const status = h('div');
  const drop = dropzone({
    accept: AUDIO_ACCEPT,
    multiple: true,
    ctx,
    label: 'Drop audio files here or click to choose (add as many as you like)',
    hint: 'MP3, WAV, M4A, OGG, FLAC… · Mixed formats and sample rates are fine · Never uploaded',
    onFiles: (f) => void add(f),
  });
  async function add(files: File[]) {
    for (const f of files) {
      setChildren(status, notice(`Decoding ${f.name}…`, 'info'));
      try {
        clips.push({ id: nextId++, file: f, buf: await decodeAudioFile(f, f.name) });
        changed();
      } catch (e: any) {
        toast(e?.message ?? String(e), 'error', 5000);
      }
    }
    setChildren(status);
  }
  const workspace = h(
    'div',
    { class: 'tk-side', hidden: true },
    h('div', { class: 'tk-col' }, panel('Options', opts.el), exp.el),
    h(
      'div',
      { class: 'tk-col' },
      panel({ title: 'Order', actions: [button('Clear', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => { clips = []; changed(); } })] }, list, summary, h('div', { class: 'tk-hint', style: 'margin-top:4px' }, 'Drag rows or use the arrows to change the order.')),
      panel(
        null,
        h('div', { class: 'tk-panel-title' }, h('span', null, 'Result'), row(joinBtn, resPlay)),
        resInfo,
        wave.el,
      ),
    ),
  );
  root.append(stack(drop, status, workspace));
};
export default mount;
