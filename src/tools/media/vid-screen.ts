/** Video screenshot tool and teleprompter. */
import type { ToolMount } from '../types';
import { h, stack, panel, row, button, notice, dropzone, setChildren, baseName, formatBytes, downloadBlob, downloadZip, canvasToBlob, createCanvas, textarea, statGrid, toast, icon, persisted, clamp } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { VIDEO_ACCEPT, fmtTime } from './_audio';
import { disposeVideo, loadVideo, measureFps, seekTo } from './_video';
import { ensureStyle } from './_style';

// ---------------------------------------------------------------------------
// Screenshot
// ---------------------------------------------------------------------------
const screenshot: ToolMount = (root, ctx) => {
  ensureStyle();
  let file: File | null = null;
  let url = '';
  let fps = 30;
  const urls: string[] = [];
  const shots: { name: string; blob: Blob }[] = [];
  ctx.signal.addEventListener('abort', () => {
    if (url) URL.revokeObjectURL(url);
    urls.forEach((u) => URL.revokeObjectURL(u));
  });
  const video = h('video', { controls: true, playsInline: true, preload: 'auto', class: 'mx-video' }) as HTMLVideoElement;
  const time = h('span', { class: 'mx-time' }, '0:00.00');
  const info = h('div', { class: 'mx-sub', style: 'margin-top:8px' });
  const show = () => (time.textContent = fmtTime(video.currentTime));
  video.addEventListener('timeupdate', show);
  video.addEventListener('seeking', show);
  const opts = renderOptions(
    [
      { key: 'type', label: 'Format', type: 'segmented', default: 'image/png', options: [{ value: 'image/png', label: 'PNG' }, { value: 'image/jpeg', label: 'JPG' }, { value: 'image/webp', label: 'WebP' }] },
      { key: 'q', label: 'Quality', type: 'range', min: 40, max: 100, default: 92, unit: '%', showIf: (v) => v.type !== 'image/png' },
      { key: 'size', label: 'Size', type: 'select', default: '1', options: [{ value: '1', label: 'Full video resolution' }, { value: '0.5', label: 'Half size' }, { value: '2', label: 'Double size' }] },
    ],
    () => {},
  );
  const step = (d: number) => {
    video.pause();
    void seekTo(video, clamp(video.currentTime + d, 0, video.duration || 0)).then(show);
  };
  const gallery = h('div', { class: 'mx-grid-frames' });
  const empty = h('div', { class: 'tk-hint' }, 'Your screenshots appear here.');
  const zip = button('Download all (ZIP)', { icon: 'file-archive', size: 'sm', disabled: true, onClick: () => void downloadZip(shots.map((s) => ({ name: s.name, data: s.blob })), `${baseName(file?.name ?? 'video')}-screenshots.zip`) });

  async function grab(): Promise<Blob | null> {
    if (!video.videoWidth || video.readyState < 2) {
      toast('Wait until the video has loaded', 'error');
      return null;
    }
    const k = Number(opts.values.size) || 1;
    const c = createCanvas(Math.round(video.videoWidth * k), Math.round(video.videoHeight * k));
    const g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(video, 0, 0, c.width, c.height);
    return canvasToBlob(c, opts.values.type, opts.values.q / 100);
  }
  async function capture() {
    try {
      const at = video.currentTime;
      const blob = await grab();
      if (!blob) return;
      const ext = blob.type === 'image/jpeg' ? 'jpg' : blob.type.split('/')[1];
      let name = `${baseName(file?.name ?? 'video')}-${fmtTime(at).replace(/[:.]/g, '-')}.${ext}`;
      for (let i = 2; shots.some((s) => s.name === name); i++) name = name.replace(/(\(\d+\))?\.(\w+)$/, `(${i}).$2`);
      const shot = { name, blob };
      shots.push(shot);
      const u = URL.createObjectURL(blob);
      urls.push(u);
      const card = h(
        'div',
        { class: 'mx-frame' },
        h('img', { src: u, alt: `Frame at ${fmtTime(at)}` }),
        h(
          'div',
          null,
          h('span', null, `${fmtTime(at)} · ${formatBytes(blob.size)}`),
          h('span', { style: 'display:flex;gap:2px' }, button('', { size: 'sm', variant: 'ghost', icon: 'download', title: 'Download', onClick: () => downloadBlob(blob, name) }), button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Remove', onClick: () => { shots.splice(shots.indexOf(shot), 1); card.remove(); empty.hidden = shots.length > 0; zip.disabled = !shots.length; } })),
        ),
      );
      gallery.prepend(card);
      empty.hidden = true;
      zip.disabled = false;
    } catch (e: any) {
      toast(e?.message ?? 'The screenshot could not be saved', 'error', 4000);
    }
  }
  async function copy() {
    try {
      const k = createCanvas(video.videoWidth || 1, video.videoHeight || 1);
      k.getContext('2d')!.drawImage(video, 0, 0);
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': canvasToBlob(k, 'image/png') })]);
      toast('Frame copied to the clipboard');
    } catch {
      toast('Your browser did not allow copying images', 'error');
    }
  }
  const workspace = h(
    'div',
    { class: 'tk-col', hidden: true },
    panel(
      null,
      h('div', { class: 'mx-stage' }, video),
      h(
        'div',
        { class: 'mx-transport', style: 'margin-top:12px' },
        button('-1 s', { size: 'sm', onClick: () => step(-1) }),
        button('Previous frame', { size: 'sm', icon: 'chevron-left', onClick: () => step(-1 / fps) }),
        time,
        button('Next frame', { size: 'sm', icon: 'chevron-right', onClick: () => step(1 / fps) }),
        button('+1 s', { size: 'sm', onClick: () => step(1) }),
      ),
      h('div', { style: 'margin-top:12px' }, opts.el),
      h('div', { style: 'margin-top:12px' }, row(button('Take screenshot', { variant: 'primary', size: 'lg', icon: 'camera', onClick: () => void capture() }), button('Copy frame', { icon: 'copy', onClick: () => void copy() }))),
      info,
      h('div', { class: 'tk-hint' }, 'Keyboard: S takes a screenshot, comma and full stop step one frame.'),
    ),
    panel({ title: 'Screenshots', actions: [zip] }, empty, gallery),
  );
  document.addEventListener(
    'keydown',
    (e) => {
      const t = e.target as HTMLElement;
      if (workspace.hidden || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.key === 's' || e.key === 'S') void capture();
      else if (e.key === ',') step(-1 / fps);
      else if (e.key === '.') step(1 / fps);
      else return;
      e.preventDefault();
    },
    { signal: ctx.signal },
  );
  const status = h('div');
  const drop = dropzone({
    accept: VIDEO_ACCEPT,
    ctx,
    label: 'Drop a video here or click to choose',
    hint: 'MP4, WebM, MOV… · Never uploaded',
    onFiles: async (f) => {
      setChildren(status, notice('Opening video…', 'info'));
      try {
        const m = await loadVideo(f[0]);
        file = f[0];
        if (url) URL.revokeObjectURL(url);
        url = URL.createObjectURL(f[0]);
        video.src = url;
        info.textContent = `${f[0].name} · ${m.videoWidth}×${m.videoHeight} · ${fmtTime(m.duration)}`;
        workspace.hidden = false;
        drop.classList.add('compact');
        setChildren(status);
        fps = clamp((await measureFps(m, 0.8)) ?? 30, 5, 120);
        info.textContent += ` · about ${Math.round(fps * 100) / 100} fps`;
        disposeVideo(m);
      } catch (e: any) {
        setChildren(status, notice(e?.message ?? String(e), 'error'));
      }
    },
  });
  root.append(stack(drop, status, workspace));
};

// ---------------------------------------------------------------------------
// Teleprompter
// ---------------------------------------------------------------------------
const SAMPLE = `Hello and welcome!

Paste your script here, press Start and read at your own pace.

The line in the middle shows where to look. Change the reading speed while you talk with the up and down arrow keys, and press the space bar to pause.

Tip: place this screen as close to the camera lens as you can, so your eyes stay on the viewer.

That is all. Good luck with your recording!`;

const teleprompter: ToolMount = (root, ctx) => {
  ensureStyle();
  const store = persisted<{ text: string; o: Record<string, any> }>('vid-teleprompter', { text: SAMPLE, o: {} });
  const saved = store.get();
  const script = textarea({ rows: 9, value: saved.text ?? SAMPLE, placeholder: 'Paste or type your script', onInput: () => update() });
  const opts = renderOptions(
    [
      { key: 'wpm', label: 'Reading speed', type: 'range', min: 40, max: 300, step: 5, default: 130, unit: ' words/min' },
      { key: 'size', label: 'Text size', type: 'range', min: 20, max: 140, step: 2, default: 52, unit: ' px' },
      { key: 'margin', label: 'Side margins', type: 'range', min: 0, max: 35, default: 8, unit: '%' },
      { key: 'theme', label: 'Colors', type: 'select', default: 'dark', options: [{ value: 'dark', label: 'White on black' }, { value: 'yellow', label: 'Yellow on black' }, { value: 'light', label: 'Black on white' }] },
      { key: 'align', label: 'Alignment', type: 'segmented', default: 'left', options: [{ value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }] },
      { key: 'count', label: 'Countdown', type: 'select', default: '3', options: [{ value: '0', label: 'None' }, { value: '3', label: '3 seconds' }, { value: '5', label: '5 seconds' }, { value: '10', label: '10 seconds' }] },
      { key: 'mirror', label: 'Mirror for a glass teleprompter', type: 'checkbox', default: false },
      { key: 'flip', label: 'Flip upside down', type: 'checkbox', default: false },
      { key: 'guide', label: 'Show the reading line', type: 'checkbox', default: true },
      { key: 'loop', label: 'Start again at the end', type: 'checkbox', default: false },
    ],
    () => update(),
    { stack: true, initial: saved.o },
  );
  const text = h('div', { style: 'white-space:pre-wrap;overflow-wrap:break-word;font-weight:650;line-height:1.45;will-change:transform' });
  const flipper = h('div', { style: 'position:absolute;inset:0;overflow:hidden' }, text);
  const guide = h('div', { style: 'position:absolute;left:0;right:0;top:38%;height:0;border-top:2px solid rgba(255,80,80,.75);pointer-events:none' });
  const count = h('div', { class: 'mx-count', hidden: true });
  const fsStart = button('Start', { icon: 'play', size: 'sm', onClick: () => toggle() });
  const bar = h(
    'div',
    { style: 'position:absolute;left:10px;right:10px;bottom:10px;display:flex;gap:6px;align-items:center;flex-wrap:wrap;opacity:.9' },
    fsStart,
    button('', { icon: 'minus', size: 'sm', title: 'Slower', onClick: () => speed(-10) }),
    button('', { icon: 'plus', size: 'sm', title: 'Faster', onClick: () => speed(10) }),
    button('', { icon: 'rotate-ccw', size: 'sm', title: 'Back to the start', onClick: () => reset() }),
    button('', { icon: 'maximize', size: 'sm', title: 'Full screen', onClick: () => full() }),
  );
  // Hand the keyboard back to the view, so the space bar starts the text instead of pressing the last button again.
  bar.addEventListener('click', () => view.focus({ preventScroll: true }));
  const view = h('div', { tabindex: 0, 'aria-label': 'Teleprompter view', style: 'position:relative;height:min(62vh,520px);border-radius:var(--radius);overflow:hidden;touch-action:none;cursor:grab;border:1px solid var(--border)' }, flipper, guide, count, bar);
  const stats = statGrid();
  const words = () => (script.value.match(/\S+/g) ?? []).length;

  let pos = 0; // pixels scrolled
  let playing = false;
  let raf = 0;
  let last = 0;
  let countdown = 0;
  let lock: any = null;
  const pxPerSec = () => {
    const w = words();
    return w ? text.offsetHeight / ((w / opts.values.wpm) * 60) : 0;
  };
  function place() {
    text.style.transform = `translateY(${view.clientHeight * 0.38 - pos}px)`;
  }
  function update() {
    const o = opts.values;
    const colors: Record<string, [string, string]> = { dark: ['#000', '#fff'], yellow: ['#000', '#ffe14d'], light: ['#fff', '#000'] };
    const [bg, fg] = colors[o.theme] ?? colors.dark;
    view.style.background = bg;
    view.style.color = fg;
    count.style.color = fg;
    count.style.background = bg;
    // Keep the same reading position when the size changes.
    const part = text.offsetHeight ? pos / text.offsetHeight : 0;
    text.textContent = script.value || 'Your script is empty.';
    text.style.fontSize = o.size + 'px';
    text.style.padding = `0 ${o.margin}%`;
    text.style.textAlign = o.align;
    flipper.style.transform = `scale(${o.mirror ? -1 : 1},${o.flip ? -1 : 1})`;
    guide.style.top = o.flip ? '62%' : '38%';
    guide.hidden = !o.guide;
    pos = part * text.offsetHeight;
    place();
    const secs = (words() / o.wpm) * 60;
    stats.update([
      { label: 'Words', value: words() },
      { label: 'Reading time', value: fmtTime(Math.round(secs), 0) },
      { label: 'Speed', value: `${o.wpm} wpm` },
    ]);
    store.set({ text: script.value, o: { ...o } });
  }
  function setPlaying(p: boolean) {
    playing = p;
    setChildren(fsStart, icon(p ? 'pause' : 'play'), h('span', null, p ? 'Pause' : 'Start'));
    cancelAnimationFrame(raf);
    if (p) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
      void (navigator as any).wakeLock?.request('screen').then((l: any) => (playing ? (lock = l) : l.release())).catch(() => {});
    } else {
      void lock?.release?.();
      lock = null;
    }
  }
  function tick(now: number) {
    if (!playing) return;
    pos += (pxPerSec() * Math.min(0.25, (now - last) / 1000));
    last = now;
    if (pos >= text.offsetHeight) {
      if (opts.values.loop) pos = 0;
      else {
        pos = text.offsetHeight;
        place();
        return setPlaying(false);
      }
    }
    place();
    raf = requestAnimationFrame(tick);
  }
  function stopCount() {
    clearInterval(countdown);
    countdown = 0;
    count.hidden = true;
  }
  function toggle() {
    if (countdown) return stopCount();
    if (playing) return setPlaying(false);
    if (!words()) return toast('Type or paste a script first', 'error');
    if (pos >= text.offsetHeight - 2) pos = 0;
    let n = pos < 2 ? Number(opts.values.count) : 0;
    if (!n) return setPlaying(true);
    count.hidden = false;
    count.textContent = String(n);
    countdown = window.setInterval(() => {
      n--;
      if (n > 0) return void (count.textContent = String(n));
      stopCount();
      setPlaying(true);
    }, 1000);
  }
  function reset() {
    stopCount();
    setPlaying(false);
    pos = 0;
    place();
  }
  function speed(d: number) {
    opts.set('wpm', clamp(opts.values.wpm + d, 40, 300));
    update();
  }
  function full() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (view.requestFullscreen) void view.requestFullscreen().catch(() => toast('Full screen is not available here', 'error'));
    else toast('Full screen is not available in this browser', 'error');
  }
  let drag: { y: number; pos: number } | null = null;
  view.addEventListener('pointerdown', (e) => {
    if (bar.contains(e.target as Node)) return;
    drag = { y: e.clientY, pos };
    view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove', (e) => {
    if (!drag) return;
    pos = clamp(drag.pos - (e.clientY - drag.y) * (opts.values.flip ? -1 : 1), 0, text.offsetHeight);
    drag.pos = pos;
    drag.y = e.clientY;
    place();
  });
  view.addEventListener('pointerup', () => (drag = null));
  view.addEventListener('pointercancel', () => (drag = null));
  view.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      pos = clamp(pos + e.deltaY, 0, text.offsetHeight);
      place();
    },
    { passive: false },
  );
  view.addEventListener('keydown', (e) => {
    if ((e.target as HTMLElement).tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
    const k = e.key;
    if (k === ' ') toggle();
    else if (k === 'ArrowUp') speed(5);
    else if (k === 'ArrowDown') speed(-5);
    else if (k === 'ArrowLeft') (pos = clamp(pos - opts.values.size * 1.45, 0, text.offsetHeight)), place();
    else if (k === 'ArrowRight') (pos = clamp(pos + opts.values.size * 1.45, 0, text.offsetHeight)), place();
    else if (k === 'Home') reset();
    else if (k === 'f' || k === 'F') full();
    else return;
    e.preventDefault();
  });
  document.addEventListener('fullscreenchange', () => requestAnimationFrame(update), { signal: ctx.signal });
  const ro = new ResizeObserver(() => place());
  ro.observe(view);
  ctx.signal.addEventListener('abort', () => {
    ro.disconnect();
    stopCount();
    setPlaying(false);
  });
  root.append(
    stack(
      h(
        'div',
        { class: 'tk-side' },
        h('div', { class: 'tk-col' }, panel('Settings', opts.el)),
        h(
          'div',
          { class: 'tk-col' },
          panel(null, view, h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Click the view, then: space = start or pause, up / down = speed, left / right = one line, F = full screen. Drag or scroll to move.')),
          panel({ title: 'Script', actions: [button('Clear', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => { script.value = ''; reset(); update(); script.focus(); } })] }, script, h('div', { style: 'margin-top:10px' }, stats)),
        ),
      ),
    ),
  );
  update();
};

export default { 'video-screenshot': screenshot, teleprompter };
