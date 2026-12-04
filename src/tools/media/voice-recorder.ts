/**
 * Voice Recorder: microphone recording with level meter, pause/resume, takes list with WAV/MP3 export.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, row, button, notice, checkbox, select, setChildren, icon, persisted } from '../../lib/ui';
import { AUDIO_RECORDER_MIMES, hasMediaRecorder, supportedMime, releaseAudioOn } from './_audio';
import { LevelMeter, Recorder, deviceSelect, hasGetUserMedia, mediaError, recTimer, stopStream, takesList, unsupportedNotice } from './_rec';
import { ensureStyle } from './_style';

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasGetUserMedia() || !hasMediaRecorder()) return void root.append(stack(unsupportedNotice('microphone recording (getUserMedia and MediaRecorder)')));
  releaseAudioOn(ctx.signal);
  const store = persisted('media-voice', { ec: true, ns: true, agc: true, kbps: '128' });
  const st = store.get();
  let stream: MediaStream | null = null;
  const rec = new Recorder();
  const meter = new LevelMeter();
  const timer = recTimer();
  const takes = takesList({ kind: 'audio', baseName: 'voice', signal: ctx.signal });
  const err = h('div');
  const mime = supportedMime(AUDIO_RECORDER_MIMES);
  const dev = deviceSelect('audioinput');
  const ec = checkbox('Echo cancellation', { checked: st.ec, onChange: () => save() });
  const ns = checkbox('Noise suppression', { checked: st.ns, onChange: () => save() });
  const agc = checkbox('Automatic gain', { checked: st.agc, onChange: () => save() });
  const kbps = select(
    [
      { value: '64', label: '64 kbps (voice notes)' },
      { value: '128', label: '128 kbps (good)' },
      { value: '256', label: '256 kbps (music)' },
    ],
    { value: st.kbps, onChange: () => save() },
  );
  const save = () => store.set({ ec: ec.input.checked, ns: ns.input.checked, agc: agc.input.checked, kbps: kbps.value });
  let tick: ReturnType<typeof setInterval> | undefined;

  const startBtn = button('Start recording', { variant: 'primary', size: 'lg', icon: 'mic', onClick: () => void start() });
  const pauseBtn = button('Pause', { size: 'lg', icon: 'pause', onClick: () => togglePause() });
  const stopBtn = button('Stop', { size: 'lg', variant: 'danger', icon: 'square', onClick: () => void stop() });
  function sync() {
    const s = rec.state;
    startBtn.hidden = s !== 'idle';
    pauseBtn.hidden = stopBtn.hidden = s === 'idle';
    setChildren(pauseBtn, icon(s === 'paused' ? 'play' : 'pause'), h('span', null, s === 'paused' ? 'Resume' : 'Pause'));
    for (const c of [dev.el, ec.input, ns.input, agc.input, kbps]) (c as HTMLInputElement).disabled = s !== 'idle';
    timer.set(rec.elapsed, s);
  }
  async function start() {
    setChildren(err);
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: dev.value() ? { exact: dev.value() } : undefined,
          echoCancellation: ec.input.checked,
          noiseSuppression: ns.input.checked,
          autoGainControl: agc.input.checked,
          channelCount: { ideal: 2 },
        },
      });
    } catch (e) {
      setChildren(err, notice(mediaError(e, 'microphone'), 'error'));
      return;
    }
    void dev.refresh();
    meter.reset();
    meter.attach(stream);
    try {
      rec.start(stream, mime, { audioBitsPerSecond: Number(kbps.value) * 1000 });
    } catch (e: any) {
      stopStream(stream);
      setChildren(err, notice(`Recording could not start: ${e?.message ?? e}`, 'error'));
      return;
    }
    stream.getAudioTracks()[0]?.addEventListener('ended', () => void stop());
    clearInterval(tick);
    tick = setInterval(() => timer.set(rec.elapsed, rec.state), 100);
    sync();
  }
  function togglePause() {
    if (rec.state === 'recording') rec.pause();
    else rec.resume();
    sync();
  }
  async function stop() {
    clearInterval(tick);
    const r = await rec.stop();
    meter.detach();
    stopStream(stream);
    stream = null;
    if (r && r.blob.size) takes.add(r.blob, r.seconds);
    sync();
    timer.set(0, 'idle');
  }
  ctx.signal.addEventListener('abort', () => {
    clearInterval(tick);
    void rec.stop();
    meter.detach();
    stopStream(stream);
  });
  const onKey = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t && /INPUT|TEXTAREA|SELECT|BUTTON/.test(t.tagName)) return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (rec.state === 'idle') void start();
      else togglePause();
    }
  };
  document.addEventListener('keydown', onKey);
  ctx.signal.addEventListener('abort', () => document.removeEventListener('keydown', onKey));

  root.append(
    stack(
      h(
        'div',
        { class: 'tk-side', style: 'grid-template-columns:minmax(0,1fr) minmax(260px,340px)' },
        panel(
          'Recorder',
          h('div', { class: 'tk-col', style: 'gap:14px' }, timer.el, meter.el, h('div', { class: 'mx-transport' }, startBtn, pauseBtn, stopBtn), err, h('div', { class: 'tk-hint' }, `Recording format: ${mime ? mime.split(';')[0].replace('audio/', '').toUpperCase() : 'browser default'}. Each take can also be saved as WAV or MP3. Space starts / pauses.`)),
        ),
        panel('Microphone', h('div', { class: 'tk-col' }, h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Input device'), dev.el), ec, ns, agc, h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Quality'), kbps), h('div', { class: 'tk-hint' }, 'Turn the three filters off for music; keep them on for speech in noisy rooms.'))),
      ),
      panel('Recordings', takes.el, h('div', { class: 'tk-hint', style: 'margin-top:10px' }, 'Recordings stay in this tab only. Download the ones you want to keep before leaving the page.')),
    ),
  );
  sync();
  void row;
};
export default mount;
