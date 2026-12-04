/**
 * Microphone Test: level meter, oscilloscope, device list, track settings, record-and-play test.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, button, notice, checkbox, kv, setChildren, icon, badge, busy, sleep } from '../../lib/ui';
import { audioCtx, hasMediaRecorder, releaseAudioOn, supportedMime, AUDIO_RECORDER_MIMES } from './_audio';
import { LevelMeter, Recorder, deviceSelect, hasGetUserMedia, mediaError, stopStream, unsupportedNotice } from './_rec';
import { ensureStyle, themeColor } from './_style';

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasGetUserMedia()) return void root.append(stack(unsupportedNotice('microphone access (getUserMedia)')));
  releaseAudioOn(ctx.signal);
  let stream: MediaStream | null = null;
  const meter = new LevelMeter();
  const dev = deviceSelect('audioinput', () => stream && void start());
  const ec = checkbox('Echo cancellation', { checked: true, onChange: () => stream && void start() });
  const ns = checkbox('Noise suppression', { checked: true, onChange: () => stream && void start() });
  const agc = checkbox('Automatic gain', { checked: true, onChange: () => stream && void start() });
  const err = h('div');
  const verdict = h('div', { class: 'tk-big-result', style: 'font-size:1.4rem' }, 'Not started');
  const verdictHint = h('div', { class: 'mx-sub' }, 'Click "Test my microphone" and allow access when asked.');
  const settingsBox = h('div');
  const devicesBox = h('div');
  const scope = h('canvas', { style: 'width:100%;height:120px;display:block;border-radius:10px;background:var(--surface-2);border:1px solid var(--border)' });
  let analyser: AnalyserNode | null = null;
  let src: MediaStreamAudioSourceNode | null = null;
  let raf = 0;
  let heardAt = 0;
  let startedAt = 0;

  function drawScope() {
    if (!analyser) return;
    const r = scope.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (scope.width !== Math.round(r.width * dpr)) scope.width = Math.round(r.width * dpr);
    if (scope.height !== Math.round(r.height * dpr)) scope.height = Math.round(r.height * dpr);
    const g = scope.getContext('2d')!;
    const W = scope.width,
      H = scope.height;
    const buf = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(buf);
    g.clearRect(0, 0, W, H);
    g.strokeStyle = themeColor('--border-strong', '#ccc');
    g.beginPath();
    g.moveTo(0, H / 2);
    g.lineTo(W, H / 2);
    g.stroke();
    g.strokeStyle = themeColor('--accent', '#6d5efc');
    g.lineWidth = 2 * dpr;
    g.beginPath();
    for (let i = 0; i < buf.length; i++) {
      const x = (i / buf.length) * W;
      const y = H / 2 - Math.max(-1, Math.min(1, buf[i] * 3)) * (H / 2) * 0.9;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    // verdict
    const pk = meter.peakDb;
    if (pk > -45) heardAt = performance.now();
    const since = performance.now() - startedAt;
    if (heardAt) {
      verdict.textContent = pk > -3 ? 'Working — very loud' : 'Working — we can hear you';
      verdict.style.color = 'var(--success)';
      verdictHint.textContent = pk > -3 ? 'Your level is close to clipping. Move away from the mic or lower its input volume.' : 'Speak normally: the bar should move into the green, staying out of the red.';
    } else if (since > 4000) {
      verdict.textContent = 'Very quiet or silent';
      verdict.style.color = 'var(--warning)';
      verdictHint.textContent = 'Say something. If nothing moves, check the mute switch, the input device and your system input volume.';
    } else {
      verdict.textContent = 'Listening…';
      verdict.style.color = '';
      verdictHint.textContent = 'Say something or clap your hands.';
    }
    raf = requestAnimationFrame(drawScope);
  }

  async function listDevices() {
    const list = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput');
    setChildren(devicesBox, list.length ? h('ul', { style: 'margin:0;padding-left:18px' }, list.map((d, i) => h('li', null, d.label || `Microphone ${i + 1}`, d.deviceId === 'default' ? ' (system default)' : ''))) : h('div', { class: 'tk-hint' }, 'No microphones found.'));
  }

  async function start() {
    setChildren(err);
    stop();
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { deviceId: dev.value() ? { exact: dev.value() } : undefined, echoCancellation: ec.input.checked, noiseSuppression: ns.input.checked, autoGainControl: agc.input.checked },
      });
    } catch (e) {
      verdict.textContent = 'Not working';
      verdict.style.color = 'var(--danger)';
      verdictHint.textContent = '';
      setChildren(err, notice(mediaError(e, 'microphone'), 'error'));
      return;
    }
    void dev.refresh();
    void listDevices();
    meter.reset();
    meter.attach(stream);
    const ac = audioCtx();
    src = ac.createMediaStreamSource(stream);
    analyser = ac.createAnalyser();
    analyser.fftSize = 2048;
    src.connect(analyser);
    heardAt = 0;
    startedAt = performance.now();
    const t = stream.getAudioTracks()[0];
    const s: any = t.getSettings();
    setChildren(
      settingsBox,
      kv([
        ['Device', t.label || '—'],
        ['Sample rate', s.sampleRate ? `${s.sampleRate} Hz` : `${ac.sampleRate} Hz (audio system)`],
        ['Channels', s.channelCount ? String(s.channelCount) : '—'],
        ['Echo cancellation', s.echoCancellation === undefined ? '—' : badge(s.echoCancellation ? 'On' : 'Off', s.echoCancellation ? 'ok' : '')],
        ['Noise suppression', s.noiseSuppression === undefined ? '—' : badge(s.noiseSuppression ? 'On' : 'Off', s.noiseSuppression ? 'ok' : '')],
        ['Auto gain', s.autoGainControl === undefined ? '—' : badge(s.autoGainControl ? 'On' : 'Off', s.autoGainControl ? 'ok' : '')],
        ['Latency', s.latency ? `${Math.round(s.latency * 1000)} ms` : '—'],
      ]),
    );
    cancelAnimationFrame(raf);
    drawScope();
    sync();
  }
  function stop() {
    cancelAnimationFrame(raf);
    src?.disconnect();
    src = null;
    analyser = null;
    meter.detach();
    stopStream(stream);
    stream = null;
    sync();
  }
  ctx.signal.addEventListener('abort', stop);

  const startBtn = button('Test my microphone', { variant: 'primary', size: 'lg', icon: 'mic', onClick: () => (stream ? stop() : void start()) });
  const playback = h('div');
  const recBtn = button('Record 5 seconds and play back', {
    icon: 'circle-dot',
    onClick: () =>
      busy(recBtn, async () => {
        if (!hasMediaRecorder()) return void setChildren(playback, notice('Recording is not supported in this browser.', 'warn'));
        if (!stream) await start();
        if (!stream) return;
        const r = new Recorder();
        r.start(stream, supportedMime(AUDIO_RECORDER_MIMES));
        for (let i = 5; i > 0; i--) {
          setChildren(recBtn, h('span', { class: 'mx-rec-dot' }), h('span', null, `Recording… ${i}`));
          await sleep(1000);
        }
        const out = await r.stop();
        if (!out) return;
        const url = URL.createObjectURL(out.blob);
        ctx.signal.addEventListener('abort', () => URL.revokeObjectURL(url));
        const a = h('audio', { controls: true, src: url, style: 'width:100%' }) as HTMLAudioElement;
        setChildren(playback, h('div', { class: 'tk-hint', style: 'margin-bottom:6px' }, 'This is how you sound:'), a);
        void a.play().catch(() => {});
      }, 'Recording…'),
  });
  const sync = () => setChildren(startBtn, icon(stream ? 'square' : 'mic'), h('span', null, stream ? 'Stop test' : 'Test my microphone'));

  root.append(
    stack(
      h(
        'div',
        { class: 'tk-side', style: 'grid-template-columns:minmax(0,1fr) minmax(260px,360px)' },
        panel(null, h('div', { class: 'tk-row between', style: 'margin-bottom:14px' }, h('div', null, verdict, verdictHint), startBtn), scope, h('div', { style: 'margin-top:12px' }, meter.el), err, h('div', { style: 'margin-top:14px' }, recBtn), h('div', { style: 'margin-top:10px' }, playback)),
        h('div', { class: 'tk-col' }, panel('Input', h('div', { class: 'tk-col' }, h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Microphone'), dev.el), ec, ns, agc)), panel('Track settings', settingsBox, h('div', { class: 'tk-hint' }, 'Shown after the test starts.')), panel('Microphones found', devicesBox)),
      ),
      notice('Nothing is recorded or sent anywhere unless you use the playback test, and even then the audio stays in this tab.', 'info'),
    ),
  );
  sync();
};
export default mount;
