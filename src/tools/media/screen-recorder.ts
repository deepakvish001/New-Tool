/**
 * Screen Recorder: getDisplayMedia + optional microphone mix + optional webcam bubble,
 * countdown, pause/resume, takes list.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, button, notice, checkbox, select, setChildren, icon, persisted, sleep } from '../../lib/ui';
import { audioCtx, hasMediaRecorder, releaseAudioOn } from './_audio';
import { videoFormats, defaultFormat } from './_video';
import { LevelMeter, Recorder, deviceSelect, hasDisplayMedia, mediaError, recTimer, stopStream, takesList, unsupportedNotice } from './_rec';
import { ensureStyle } from './_style';

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasDisplayMedia() || !hasMediaRecorder()) return void root.append(stack(unsupportedNotice('screen recording (getDisplayMedia and MediaRecorder)')));
  releaseAudioOn(ctx.signal);
  const formats = videoFormats(true);
  if (!formats.length) return void root.append(stack(unsupportedNotice('video recording in a supported format')));
  const store = persisted('media-screen', { sys: true, mic: false, cam: false, camPos: 'br', countdown: '3', fps: '30', quality: '5000000', format: '' });
  const st = store.get();
  const sys = checkbox('Record tab / system audio', { checked: st.sys, onChange: () => save() });
  const mic = checkbox('Record my microphone', { checked: st.mic, onChange: () => { save(); syncOpts(); } });
  const cam = checkbox('Show my webcam in a bubble', { checked: st.cam, onChange: () => { save(); syncOpts(); } });
  const micDev = deviceSelect('audioinput');
  const camDev = deviceSelect('videoinput');
  const camPos = select(
    [
      { value: 'br', label: 'Bottom right' },
      { value: 'bl', label: 'Bottom left' },
      { value: 'tr', label: 'Top right' },
      { value: 'tl', label: 'Top left' },
    ],
    { value: st.camPos, onChange: () => save() },
  );
  const countdown = select(
    [
      { value: '0', label: 'No countdown' },
      { value: '3', label: '3 seconds' },
      { value: '5', label: '5 seconds' },
    ],
    { value: st.countdown, onChange: () => save() },
  );
  const fps = select(['15', '24', '30', '60'].map((v) => ({ value: v, label: `${v} fps` })), { value: st.fps, onChange: () => save() });
  const quality = select(
    [
      { value: '1500000', label: 'Small file (1.5 Mbps)' },
      { value: '5000000', label: 'Good (5 Mbps)' },
      { value: '10000000', label: 'High (10 Mbps)' },
      { value: '20000000', label: 'Very high (20 Mbps)' },
    ],
    { value: st.quality, onChange: () => save() },
  );
  const fmtSel = select(formats.map((f) => ({ value: f.id, label: f.label })), { value: (formats.find((f) => f.id === st.format) ?? defaultFormat(formats))!.id, onChange: () => save() });
  const save = () => store.set({ sys: sys.input.checked, mic: mic.input.checked, cam: cam.input.checked, camPos: camPos.value, countdown: countdown.value, fps: fps.value, quality: quality.value, format: fmtSel.value });
  const micField = h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Microphone'), micDev.el);
  const camFields = h('div', { class: 'tk-col' }, h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Camera'), camDev.el), h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Bubble position'), camPos));
  const syncOpts = () => {
    micField.hidden = !mic.input.checked;
    camFields.hidden = !cam.input.checked;
  };
  syncOpts();

  // ---------------------------------------------------------------- state
  const rec = new Recorder();
  const meter = new LevelMeter({ history: false });
  const timer = recTimer();
  const takes = takesList({ kind: 'video', baseName: 'screen-recording', signal: ctx.signal, empty: 'Your screen recordings will appear here.' });
  const err = h('div');
  const preview = h('video', { muted: true, playsInline: true, autoplay: true, style: 'max-width:100%;max-height:52vh;display:block' }) as HTMLVideoElement;
  preview.muted = true;
  const countEl = h('div', { class: 'mx-count', hidden: true });
  const placeholder = h('div', { class: 'mx-center', style: 'color:#aaa;padding:40px 20px' }, icon('monitor'), h('div', null, 'Your screen preview appears here while recording.'));
  const stage = h('div', { class: 'mx-stage' }, placeholder, preview, countEl);
  preview.hidden = true;
  let streams: MediaStream[] = [];
  let ac: AudioContext | null = null;
  let clock: Worker | null = null;
  let tick: ReturnType<typeof setInterval> | undefined;
  let starting = false;

  const startBtn = button('Start recording', { variant: 'primary', size: 'lg', icon: 'circle-dot', onClick: () => void start() });
  const pauseBtn = button('Pause', { size: 'lg', icon: 'pause', onClick: () => togglePause() });
  const stopBtn = button('Stop', { size: 'lg', variant: 'danger', icon: 'square', onClick: () => void stop() });
  function sync() {
    const s = rec.state;
    startBtn.hidden = s !== 'idle';
    startBtn.disabled = starting;
    pauseBtn.hidden = stopBtn.hidden = s === 'idle';
    setChildren(pauseBtn, icon(s === 'paused' ? 'play' : 'pause'), h('span', null, s === 'paused' ? 'Resume' : 'Pause'));
    for (const c of [sys.input, mic.input, cam.input, micDev.el, camDev.el, camPos, countdown, fps, quality, fmtSel]) (c as HTMLInputElement).disabled = s !== 'idle' || starting;
    timer.set(rec.elapsed, s);
  }

  function cleanup() {
    clearInterval(tick);
    clock?.terminate();
    clock = null;
    streams.forEach(stopStream);
    streams = [];
    meter.detach();
    if (ac) {
      void ac.close().catch(() => {});
      ac = null;
    }
    preview.srcObject = null;
    preview.hidden = true;
    placeholder.hidden = false;
  }

  async function start() {
    setChildren(err);
    starting = true;
    sync();
    try {
      const frameRate = Number(fps.value);
      let display: MediaStream;
      try {
        display = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: frameRate } }, audio: sys.input.checked ? { echoCancellation: false, noiseSuppression: false, autoGainControl: false } as any : false } as any);
      } catch (e) {
        setChildren(err, notice(mediaError(e, 'screen'), 'warn'));
        return;
      }
      streams.push(display);
      let micStream: MediaStream | null = null;
      if (mic.input.checked) {
        try {
          micStream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: micDev.value() ? { exact: micDev.value() } : undefined, echoCancellation: true, noiseSuppression: true } });
          streams.push(micStream);
        } catch (e) {
          setChildren(err, notice(mediaError(e, 'microphone') + ' Recording continues without the microphone.', 'warn'));
        }
      }
      let camStream: MediaStream | null = null;
      if (cam.input.checked) {
        try {
          camStream = await navigator.mediaDevices.getUserMedia({ video: { deviceId: camDev.value() ? { exact: camDev.value() } : undefined, width: { ideal: 640 }, height: { ideal: 480 } } });
          streams.push(camStream);
        } catch (e) {
          setChildren(err, notice(mediaError(e, 'camera') + ' Recording continues without the webcam bubble.', 'warn'));
        }
      }
      void micDev.refresh();
      void camDev.refresh();
      // ---- audio mix
      const audioTracks: MediaStreamTrack[] = [];
      const sources = [display, micStream].filter((s): s is MediaStream => !!s && s.getAudioTracks().length > 0);
      if (sources.length === 1 && sources[0] === display) audioTracks.push(...display.getAudioTracks());
      else if (sources.length) {
        ac = new AudioContext();
        await ac.resume().catch(() => {});
        const dest = ac.createMediaStreamDestination();
        for (const s of sources) ac.createMediaStreamSource(s).connect(dest);
        audioTracks.push(...dest.stream.getAudioTracks());
      }
      if (sys.input.checked && !display.getAudioTracks().length)
        err.append(notice('No tab or system audio was shared. In Chrome/Edge, tick "Share audio" in the sharing dialog (available for tabs, and for the entire screen on Windows).', 'info'));
      // ---- video: direct track, or composite with webcam bubble
      const screenTrack = display.getVideoTracks()[0];
      let videoTrack: MediaStreamTrack = screenTrack;
      if (camStream) {
        const sv = h('video', { muted: true, playsInline: true }) as HTMLVideoElement;
        const cv = h('video', { muted: true, playsInline: true }) as HTMLVideoElement;
        sv.muted = cv.muted = true;
        sv.srcObject = display;
        cv.srcObject = camStream;
        await Promise.all([sv.play(), cv.play()]).catch(() => {});
        const set = screenTrack.getSettings();
        const W = set.width || sv.videoWidth || 1280;
        const H = set.height || sv.videoHeight || 720;
        const canvas = h('canvas', { width: W, height: H });
        const g = canvas.getContext('2d')!;
        const draw = () => {
          const cw = canvas.width === sv.videoWidth || !sv.videoWidth ? canvas.width : (canvas.width = sv.videoWidth);
          const ch = canvas.height === sv.videoHeight || !sv.videoHeight ? canvas.height : (canvas.height = sv.videoHeight);
          g.drawImage(sv, 0, 0, cw, ch);
          const d = Math.round(Math.min(cw, ch) * 0.26);
          const m = Math.round(d * 0.12);
          const pos = camPos.value;
          const x = pos.endsWith('r') ? cw - d - m : m;
          const y = pos.startsWith('b') ? ch - d - m : m;
          const vw = cv.videoWidth || 4;
          const vh = cv.videoHeight || 3;
          const s = Math.min(vw, vh);
          g.save();
          g.beginPath();
          g.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2);
          g.closePath();
          g.clip();
          g.translate(x + d, y);
          g.scale(-1, 1);
          g.drawImage(cv, (vw - s) / 2, (vh - s) / 2, s, s, 0, 0, d, d);
          g.restore();
          g.lineWidth = Math.max(3, d * 0.03);
          g.strokeStyle = 'rgba(255,255,255,.9)';
          g.beginPath();
          g.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2);
          g.stroke();
        };
        // worker clock keeps drawing when this tab is in the background
        const url = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${Math.round(1000 / frameRate)})`], { type: 'text/javascript' }));
        clock = new Worker(url);
        URL.revokeObjectURL(url);
        clock.onmessage = draw;
        draw();
        videoTrack = (canvas as any).captureStream(frameRate).getVideoTracks()[0];
      }
      const outStream = new MediaStream([videoTrack, ...audioTracks]);
      preview.srcObject = camStream ? outStream : display;
      preview.hidden = false;
      placeholder.hidden = true;
      void preview.play().catch(() => {});
      if (audioTracks.length) meter.attach(new MediaStream(audioTracks));
      screenTrack.addEventListener('ended', () => void stop());
      // countdown
      const n = Number(countdown.value);
      for (let i = n; i > 0; i--) {
        countEl.hidden = false;
        countEl.textContent = String(i);
        await sleep(1000);
        if (!streams.length) return;
      }
      countEl.hidden = true;
      const f = formats.find((x) => x.id === fmtSel.value) ?? formats[0];
      rec.start(outStream, audioTracks.length ? f.mime : f.mime.replace(/,\s*(opus|mp4a[^"]*)/, ''), { videoBitsPerSecond: Number(quality.value), audioBitsPerSecond: 128000 });
      tick = setInterval(() => timer.set(rec.elapsed, rec.state), 100);
    } catch (e: any) {
      setChildren(err, notice(`Recording could not start: ${e?.message ?? e}`, 'error'));
      cleanup();
    } finally {
      starting = false;
      sync();
    }
  }
  function togglePause() {
    if (rec.state === 'recording') rec.pause();
    else rec.resume();
    sync();
  }
  async function stop() {
    if (rec.state === 'idle') {
      countEl.hidden = true;
      cleanup();
      return sync();
    }
    const r = await rec.stop();
    cleanup();
    if (r && r.blob.size) takes.add(r.blob, r.seconds);
    sync();
    timer.set(0, 'idle');
  }
  ctx.signal.addEventListener('abort', () => {
    void rec.stop();
    cleanup();
  });

  root.append(
    stack(
      h(
        'div',
        { class: 'tk-side', style: 'grid-template-columns:minmax(0,1fr) minmax(260px,340px)' },
        panel(null, h('div', { class: 'tk-row between', style: 'margin-bottom:12px' }, timer.el, h('div', { class: 'mx-transport' }, startBtn, pauseBtn, stopBtn)), stage, h('div', { style: 'margin-top:12px' }, meter.el), err),
        panel(
          'Settings',
          h(
            'div',
            { class: 'tk-col' },
            sys,
            mic,
            micField,
            cam,
            camFields,
            h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Countdown'), countdown),
            h('div', { class: 'tk-grid-2' }, h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Frame rate'), fps), h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Format'), fmtSel)),
            h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Quality'), quality),
          ),
        ),
      ),
      panel('Recordings', takes.el, h('div', { class: 'tk-hint', style: 'margin-top:10px' }, 'Recordings stay in this tab only and are never uploaded. Download the ones you want to keep.')),
    ),
  );
  sync();
  void audioCtx;
};
export default mount;
