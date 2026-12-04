/**
 * Webcam Recorder: camera + microphone recording with device/resolution choice, mirror preview, takes list.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, button, notice, checkbox, select, setChildren, icon, persisted } from '../../lib/ui';
import { hasMediaRecorder, releaseAudioOn } from './_audio';
import { videoFormats, defaultFormat } from './_video';
import { LevelMeter, Recorder, deviceSelect, hasGetUserMedia, mediaError, recTimer, stopStream, takesList, unsupportedNotice } from './_rec';
import { ensureStyle } from './_style';

const RES: Record<string, [number, number]> = { '480': [640, 480], '720': [1280, 720], '1080': [1920, 1080] };

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasGetUserMedia() || !hasMediaRecorder()) return void root.append(stack(unsupportedNotice('camera recording (getUserMedia and MediaRecorder)')));
  releaseAudioOn(ctx.signal);
  const formats = videoFormats(true);
  if (!formats.length) return void root.append(stack(unsupportedNotice('video recording in a supported format')));
  const store = persisted('media-webcam-rec', { res: '720', mirror: true, audio: true, quality: '4000000', format: '' });
  const st = store.get();
  const camDev = deviceSelect('videoinput', () => stream && void openCamera());
  const micDev = deviceSelect('audioinput', () => stream && void openCamera());
  const res = select(
    [
      { value: '480', label: '480p (640×480)' },
      { value: '720', label: '720p HD' },
      { value: '1080', label: '1080p Full HD' },
    ],
    { value: st.res, onChange: () => { save(); if (stream) void openCamera(); } },
  );
  const mirror = checkbox('Mirror preview', { checked: st.mirror, onChange: () => { save(); applyMirror(); } });
  const audio = checkbox('Record sound', { checked: st.audio, onChange: () => { save(); if (stream) void openCamera(); } });
  const quality = select(
    [
      { value: '1500000', label: 'Small file (1.5 Mbps)' },
      { value: '4000000', label: 'Good (4 Mbps)' },
      { value: '8000000', label: 'High (8 Mbps)' },
    ],
    { value: st.quality, onChange: () => save() },
  );
  const fmtSel = select(formats.map((f) => ({ value: f.id, label: f.label })), { value: (formats.find((f) => f.id === st.format) ?? defaultFormat(formats))!.id, onChange: () => save() });
  const save = () => store.set({ res: res.value, mirror: mirror.input.checked, audio: audio.input.checked, quality: quality.value, format: fmtSel.value });

  let stream: MediaStream | null = null;
  const rec = new Recorder();
  const meter = new LevelMeter({ history: false });
  const timer = recTimer();
  const takes = takesList({ kind: 'video', baseName: 'webcam', signal: ctx.signal, empty: 'Your webcam recordings will appear here.' });
  const err = h('div');
  const video = h('video', { muted: true, playsInline: true, autoplay: true, style: 'max-width:100%;max-height:56vh;display:block' }) as HTMLVideoElement;
  video.muted = true;
  const placeholder = h('div', { class: 'mx-center', style: 'color:#aaa;padding:50px 20px' }, icon('webcam'), h('div', null, 'Click "Turn on camera" to see the preview.'));
  const badge = h('div', { class: 'mx-badge-live', hidden: true }, h('span', { class: 'mx-rec-dot' }), 'REC');
  const stage = h('div', { class: 'mx-stage' }, placeholder, video, badge);
  video.hidden = true;
  const info = h('div', { class: 'mx-sub' });
  const applyMirror = () => (video.style.transform = mirror.input.checked ? 'scaleX(-1)' : '');
  applyMirror();
  let tick: ReturnType<typeof setInterval> | undefined;

  async function openCamera() {
    setChildren(err);
    stopStream(stream);
    meter.detach();
    const [w, hh] = RES[res.value];
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: camDev.value() ? { exact: camDev.value() } : undefined, width: { ideal: w }, height: { ideal: hh } },
        audio: audio.input.checked ? { deviceId: micDev.value() ? { exact: micDev.value() } : undefined } : false,
      });
    } catch (e) {
      stream = null;
      setChildren(err, notice(mediaError(e, audio.input.checked ? 'camera and microphone' : 'camera'), 'error'));
      sync();
      return false;
    }
    void camDev.refresh();
    void micDev.refresh();
    video.srcObject = stream;
    video.hidden = false;
    placeholder.hidden = true;
    void video.play().catch(() => {});
    if (stream.getAudioTracks().length) meter.attach(stream);
    const s = stream.getVideoTracks()[0]?.getSettings() ?? {};
    info.textContent = `Camera: ${s.width ?? '?'}×${s.height ?? '?'}${s.frameRate ? ` @ ${Math.round(s.frameRate)} fps` : ''}`;
    sync();
    return true;
  }
  function closeCamera() {
    stopStream(stream);
    stream = null;
    meter.detach();
    video.srcObject = null;
    video.hidden = true;
    placeholder.hidden = false;
    info.textContent = '';
    sync();
  }
  const camBtn = button('Turn on camera', { icon: 'webcam', onClick: () => (stream ? closeCamera() : void openCamera()) });
  const startBtn = button('Start recording', { variant: 'primary', size: 'lg', icon: 'circle-dot', onClick: () => void start() });
  const pauseBtn = button('Pause', { size: 'lg', icon: 'pause', onClick: () => { rec.state === 'recording' ? rec.pause() : rec.resume(); sync(); } });
  const stopBtn = button('Stop', { size: 'lg', variant: 'danger', icon: 'square', onClick: () => void stop() });
  function sync() {
    const s = rec.state;
    startBtn.hidden = s !== 'idle';
    pauseBtn.hidden = stopBtn.hidden = s === 'idle';
    camBtn.hidden = s !== 'idle';
    setChildren(camBtn, icon('webcam'), h('span', null, stream ? 'Turn off camera' : 'Turn on camera'));
    setChildren(pauseBtn, icon(s === 'paused' ? 'play' : 'pause'), h('span', null, s === 'paused' ? 'Resume' : 'Pause'));
    badge.hidden = s !== 'recording';
    for (const c of [camDev.el, micDev.el, res, audio.input, quality, fmtSel]) (c as HTMLInputElement).disabled = s !== 'idle';
    timer.set(rec.elapsed, s);
  }
  async function start() {
    if (!stream && !(await openCamera())) return;
    const f = formats.find((x) => x.id === fmtSel.value) ?? formats[0];
    const hasAudio = stream!.getAudioTracks().length > 0;
    try {
      rec.start(stream!, hasAudio ? f.mime : f.mime.replace(/,\s*(opus|mp4a[^"]*)/, ''), { videoBitsPerSecond: Number(quality.value), audioBitsPerSecond: 128000 });
    } catch (e: any) {
      setChildren(err, notice(`Recording could not start: ${e?.message ?? e}`, 'error'));
      return;
    }
    stream!.getVideoTracks()[0]?.addEventListener('ended', () => void stop());
    clearInterval(tick);
    tick = setInterval(() => timer.set(rec.elapsed, rec.state), 100);
    sync();
  }
  async function stop() {
    clearInterval(tick);
    const r = await rec.stop();
    if (r && r.blob.size) takes.add(r.blob, r.seconds);
    sync();
    timer.set(0, 'idle');
  }
  ctx.signal.addEventListener('abort', () => {
    clearInterval(tick);
    void rec.stop();
    stopStream(stream);
    meter.detach();
  });

  root.append(
    stack(
      h(
        'div',
        { class: 'tk-side', style: 'grid-template-columns:minmax(0,1fr) minmax(260px,340px)' },
        panel(null, h('div', { class: 'tk-row between', style: 'margin-bottom:12px' }, timer.el, h('div', { class: 'mx-transport' }, camBtn, startBtn, pauseBtn, stopBtn)), stage, h('div', { class: 'tk-row between', style: 'margin-top:10px' }, info), h('div', { style: 'margin-top:8px' }, meter.el), err),
        panel(
          'Settings',
          h(
            'div',
            { class: 'tk-col' },
            h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Camera'), camDev.el),
            h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Microphone'), micDev.el),
            h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Resolution'), res),
            audio,
            mirror,
            h('div', { class: 'tk-hint', style: 'margin-top:-6px' }, 'Mirroring only affects the preview; the recording looks the way others see you.'),
            h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Format'), fmtSel),
            h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Quality'), quality),
          ),
        ),
      ),
      panel('Recordings', takes.el),
    ),
  );
  sync();
};
export default mount;
