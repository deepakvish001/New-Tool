/** Videos assembled from several inputs: merge clips, image slideshow, reversed clip. */
import { fileTool } from '../../lib/factories';
import { baseName, canvasToBlob, createCanvas, loadImage, matchesAccept } from '../../lib/ui';
import { AUDIO_ACCEPT, VIDEO_ACCEPT, decodeAudioFile, fmtTime, makeBuffer, sliceBuffer } from './_audio';
import { disposeVideo, even, loadVideo, seekTo } from './_video';
import { REALTIME_NOTE } from './_video-ui';
import { ensureStyle } from './_style';
import { attachHidden, bitrateFor, drawBlurFill, drawFit, drawTextBlock, formatOption, pickFormat, playClip, recordScene, runClock, throwIfAborted, videoElement } from './_vid-render';
import type { ToolMount } from '../types';

const SIZE_OPTIONS = [
  { value: '1280x720', label: 'Landscape 1280×720' },
  { value: '1920x1080', label: 'Landscape 1920×1080' },
  { value: '720x1280', label: 'Portrait 720×1280' },
  { value: '1080x1920', label: 'Portrait 1080×1920' },
  { value: '1080x1080', label: 'Square 1080×1080' },
];
const parseSize = (s: string) => {
  const [w, h] = s.split('x').map(Number);
  return { w, h };
};
const FIT_OPTIONS = [
  { value: 'blur', label: 'Fit, blurred background' },
  { value: 'contain', label: 'Fit, solid background' },
  { value: 'cover', label: 'Fill the frame (crop edges)' },
];
const styled = (m: ToolMount): ToolMount => (root, ctx) => {
  ensureStyle();
  return m(root, ctx);
};

function drawInto(g: CanvasRenderingContext2D, src: CanvasImageSource, sw: number, sh: number, W: number, H: number, fit: string, bg: string, zoom = 1, dx = 0, dy = 0) {
  if (fit === 'blur' && Math.abs(sw / sh - W / H) > 0.01) drawBlurFill(g, src, sw, sh, W, H, 24, 0.25);
  else {
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
  }
  drawFit(g, src, sw, sh, W, H, fit === 'cover' ? 'cover' : 'contain', zoom, dx, dy);
}

// ---------------------------------------------------------------------------
// Video merger
// ---------------------------------------------------------------------------
const merger = fileTool({
  accept: VIDEO_ACCEPT,
  multiple: true,
  minFiles: 2,
  reorder: true,
  label: 'Drop two or more videos here or click to choose',
  hint: 'MP4, WebM, MOV… · Drag the list to change the order',
  runLabel: 'Merge videos',
  options: [
    { key: 'size', label: 'Output size', type: 'select', default: 'first', options: [{ value: 'first', label: 'Same as the first video' }, ...SIZE_OPTIONS] },
    { key: 'fit', label: 'Clips with another shape', type: 'select', default: 'contain', options: FIT_OPTIONS },
    { key: 'trans', label: 'Between clips', type: 'select', default: 'cut', options: [{ value: 'cut', label: 'Straight cut' }, { value: 'fade', label: 'Fade through black' }] },
    formatOption(),
    { key: 'q', label: 'Quality', type: 'select', default: '1', options: [{ value: '0.5', label: 'Smaller file' }, { value: '1', label: 'Balanced' }, { value: '2', label: 'High quality' }] },
    { key: 'sound', label: 'Keep the sound', type: 'checkbox', default: true, hint: REALTIME_NOTE },
  ],
  async run(files, o, api) {
    const f = pickFormat(o.format);
    // Check every clip first so a bad file is reported before minutes of encoding.
    const durations: number[] = [];
    let size = { w: 1280, h: 720 };
    for (let i = 0; i < files.length; i++) {
      api.progress(null, `Checking ${files[i].name}…`);
      let v: HTMLVideoElement;
      try {
        v = await loadVideo(files[i]);
      } catch (e: any) {
        throw new Error(`${files[i].name}: ${e?.message ?? e}`);
      }
      durations.push(v.duration);
      if (i === 0) size = { w: v.videoWidth, h: v.videoHeight };
      disposeVideo(v);
      throwIfAborted(api.signal);
    }
    if (o.size !== 'first') size = parseSize(o.size);
    const total = durations.reduce((a, b) => a + b, 0);
    const T = o.trans === 'fade' ? 0.4 : 0;
    const blob = await recordScene({
      width: size.w,
      height: size.h,
      format: f,
      audio: !!o.sound,
      videoBitsPerSecond: bitrateFor(size.w, size.h, 30, Number(o.q)),
      signal: api.signal,
      run: async (s) => {
        let before = 0;
        for (let i = 0; i < files.length; i++) {
          s.pause();
          const v = await loadVideo(files[i], { muted: !o.sound });
          attachHidden(v);
          try {
            const dur = v.duration;
            let gain: GainNode | null = null;
            if (s.ac && s.dest) {
              gain = s.ac.createGain();
              s.ac.createMediaElementSource(v).connect(gain).connect(s.dest);
            }
            await seekTo(v, 0);
            const t0 = Math.min(T, dur / 3);
            const draw = (t: number) => {
              drawInto(s.g, v, v.videoWidth, v.videoHeight, s.W, s.H, o.fit, '#000');
              let k = 1;
              if (t0) {
                if (i > 0) k = Math.min(k, t / t0);
                if (i < files.length - 1) k = Math.min(k, (dur - t) / t0);
                k = Math.max(0, k);
                if (k < 1) {
                  s.g.fillStyle = `rgba(0,0,0,${1 - k})`;
                  s.g.fillRect(0, 0, s.W, s.H);
                }
              }
              if (gain) gain.gain.value = k;
              const at = before + t;
              api.progress(Math.min(1, at / total), `Encoding clip ${i + 1} of ${files.length} · ${fmtTime(Math.max(0, total - at), 0)} left`);
            };
            draw(0);
            s.resume();
            await playClip(v, dur, draw, api.signal);
            before += dur;
          } finally {
            v.remove();
            disposeVideo(v);
          }
        }
      },
    });
    return {
      message: `Done! ${files.length} videos joined into one.`,
      files: [{ name: `merged-video.${f.ext}`, blob }],
      stats: [
        { label: 'Length', value: fmtTime(total, 1) },
        { label: 'Size', value: `${even(size.w)}×${even(size.h)}` },
        { label: 'Format', value: f.label },
      ],
      element: videoElement(blob, api.ctx.signal),
    };
  },
});

// ---------------------------------------------------------------------------
// Slideshow
// ---------------------------------------------------------------------------
interface Slide {
  c: HTMLCanvasElement;
  name: string;
}
const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

const slideshow = fileTool({
  accept: 'image/*,' + AUDIO_ACCEPT,
  multiple: true,
  reorder: true,
  label: 'Drop your photos (and one music file, if you like) here',
  hint: 'JPG, PNG, WebP + optional MP3, WAV, M4A · Drag the list to change the order',
  runLabel: 'Create slideshow video',
  options: [
    { key: 'secs', label: 'Time per photo', type: 'range', min: 1, max: 15, step: 0.5, default: 3, unit: ' s' },
    { key: 'trans', label: 'Transition', type: 'select', default: 'fade', options: [{ value: 'fade', label: 'Crossfade' }, { value: 'slide', label: 'Slide' }, { value: 'wipe', label: 'Wipe' }, { value: 'zoom', label: 'Zoom' }, { value: 'black', label: 'Fade through black' }, { value: 'none', label: 'None (straight cut)' }] },
    { key: 'tsec', label: 'Transition length', type: 'range', min: 0.2, max: 2, step: 0.1, default: 0.8, unit: ' s', showIf: (v) => v.trans !== 'none' },
    { key: 'kb', label: 'Slow zoom on every photo', type: 'checkbox', default: true },
    { key: 'size', label: 'Video size', type: 'select', default: '1280x720', options: SIZE_OPTIONS },
    { key: 'fit', label: 'Photo fit', type: 'select', default: 'blur', options: FIT_OPTIONS },
    { key: 'bg', label: 'Background', type: 'color', default: '#000000', showIf: (v) => v.fit === 'contain' },
    { key: 'caption', label: 'Show file names as captions', type: 'checkbox', default: false },
    { key: 'title', label: 'Title on the first photo (optional)', type: 'text', placeholder: 'Our trip to Goa' },
    formatOption(),
  ],
  async run(files, o, api) {
    const isAudio = (x: File) => x.type.startsWith('audio/') || (!x.type.startsWith('image/') && matchesAccept(x, AUDIO_ACCEPT));
    const images = files.filter((x) => !isAudio(x));
    const songs = files.filter(isAudio);
    if (!images.length) throw new Error('Add at least one photo.');
    if (songs.length > 1) throw new Error('Use only one music file. Remove the others from the list.');
    if (images.length > 200) throw new Error('Please use 200 photos or fewer.');
    const f = pickFormat(o.format);
    const { w: W, h: H } = parseSize(o.size);
    const slides: Slide[] = [];
    for (let i = 0; i < images.length; i++) {
      api.progress(i / images.length, `Reading photo ${i + 1} of ${images.length}…`);
      let img: HTMLImageElement;
      try {
        img = await loadImage(images[i]);
      } catch {
        throw new Error(`${images[i].name} could not be opened. Convert it to JPG or PNG first.`);
      }
      const iw = img.naturalWidth || 1000;
      const ih = img.naturalHeight || 1000;
      const k = Math.min(1, (Math.max(W, H) * 1.25) / Math.max(iw, ih));
      const c = createCanvas(Math.max(1, Math.round(iw * k)), Math.max(1, Math.round(ih * k)));
      const cg = c.getContext('2d')!;
      cg.imageSmoothingQuality = 'high';
      cg.drawImage(img, 0, 0, c.width, c.height);
      slides.push({ c, name: baseName(images[i].name) });
    }
    api.progress(null, songs.length ? 'Decoding music…' : 'Starting…');
    const music = songs[0] ? await decodeAudioFile(songs[0], songs[0].name) : null;
    const D = Number(o.secs) || 3;
    const T = o.trans === 'none' || slides.length < 2 ? 0 : Math.min(Number(o.tsec) || 0.8, D * 0.7);
    const total = slides.length * D;
    const blob = await recordScene({
      width: W,
      height: H,
      format: f,
      audio: !!music,
      videoBitsPerSecond: bitrateFor(W, H),
      signal: api.signal,
      run: async (s) => {
        const g = s.g;
        // The incoming photo is composed off-screen so a crossfade never dips towards the background.
        const layer = createCanvas(W, H);
        const lg = layer.getContext('2d', { alpha: false })!;
        lg.imageSmoothingQuality = 'high';
        const paint = (i: number, t: number, g = s.g) => {
          const sl = slides[i];
          const p = (t - i * D) / (D + T);
          // Alternate zoom in / out so consecutive photos feel different.
          const z = o.kb ? 1 + 0.08 * (i % 2 ? 1 - p : p) : 1;
          drawInto(g, sl.c, sl.c.width, sl.c.height, W, H, o.fit, o.bg, z);
          const st = { font: 'Inter Variable, Inter, system-ui, sans-serif', bold: true, color: '#ffffff', background: 'shadow' as const, bgColor: '#000000', bgOpacity: 0.6 };
          if (o.caption) drawTextBlock(g, sl.name, W / 2, H * 0.95, W * 0.86, { ...st, size: Math.min(W, H) * 0.045 }, 'bottom');
          if (i === 0 && String(o.title ?? '').trim()) drawTextBlock(g, String(o.title), W / 2, H / 2, W * 0.86, { ...st, size: Math.min(W, H) * 0.1 });
        };
        const draw = (t: number) => {
          const i = Math.min(slides.length - 1, Math.floor(t / D));
          const local = t - i * D;
          g.globalAlpha = 1;
          if (i > 0 && T > 0 && local < T) {
            const x = local / T;
            const e = ease(x);
            g.save();
            if (o.trans === 'black') {
              paint(x < 0.5 ? i - 1 : i, t);
              g.fillStyle = `rgba(0,0,0,${1 - Math.abs(x - 0.5) * 2})`;
              g.fillRect(0, 0, W, H);
            } else if (o.trans === 'slide') {
              g.translate(-W * e, 0);
              paint(i - 1, t);
              g.translate(W, 0);
              g.beginPath();
              g.rect(0, 0, W, H);
              g.clip();
              paint(i, t);
            } else {
              paint(i - 1, t);
              if (o.trans === 'wipe') {
                g.beginPath();
                g.rect(0, 0, W * e, H);
                g.clip();
              } else {
                g.globalAlpha = e;
                if (o.trans === 'zoom') {
                  const k = 1.4 - 0.4 * e;
                  g.translate(W / 2, H / 2);
                  g.scale(k, k);
                  g.translate(-W / 2, -H / 2);
                }
              }
              paint(i, t, lg);
              g.drawImage(layer, 0, 0);
            }
            g.restore();
          } else paint(i, t);
          api.progress(t / total, `Recording ${Math.round((t / total) * 100)}% · ${fmtTime(total - t, 0)} left (keep this tab visible)`);
        };
        draw(0);
        s.resume();
        if (music && s.ac && s.dest) {
          const n = s.ac.createBufferSource();
          n.buffer = music;
          n.loop = music.duration < total;
          const gain = s.ac.createGain();
          const now = s.ac.currentTime;
          const fade = Math.min(2, total / 3);
          gain.gain.setValueAtTime(1, now);
          gain.gain.setValueAtTime(1, now + total - fade);
          gain.gain.linearRampToValueAtTime(0, now + total);
          n.connect(gain).connect(s.dest);
          n.start();
        }
        await runClock(total, draw, api.signal);
      },
    });
    return {
      message: `Your slideshow with ${slides.length} photo${slides.length === 1 ? '' : 's'} is ready.`,
      files: [{ name: `slideshow.${f.ext}`, blob }],
      stats: [
        { label: 'Length', value: fmtTime(total, 1) },
        { label: 'Size', value: `${W}×${H}` },
        { label: 'Music', value: music ? songs[0].name : 'None' },
      ],
      element: videoElement(blob, api.ctx.signal),
    };
  },
});

// ---------------------------------------------------------------------------
// Reverse
// ---------------------------------------------------------------------------
const MAX_FRAMES = 1800;
const reverse = fileTool({
  accept: VIDEO_ACCEPT,
  label: 'Drop a short video here or click to choose',
  hint: 'Best for clips up to about a minute · Never uploaded',
  runLabel: 'Reverse video',
  options: [
    { key: 'from', label: 'Start (seconds)', type: 'number', default: 0, min: 0, step: 0.1, width: 'sm' },
    { key: 'to', label: 'End (seconds)', type: 'number', min: 0, step: 0.1, width: 'sm', placeholder: 'End of video', hint: 'Leave empty for the whole clip.' },
    { key: 'fps', label: 'Frame rate', type: 'select', default: '24', options: ['12', '15', '24', '30'].map((v) => ({ value: v, label: `${v} fps` })) },
    { key: 'max', label: 'Resolution', type: 'select', default: '1280', options: [{ value: '1920', label: 'Up to 1920 px' }, { value: '1280', label: 'Up to 1280 px' }, { value: '854', label: 'Up to 854 px' }] },
    { key: 'sound', label: 'Sound', type: 'select', default: 'reverse', options: [{ value: 'reverse', label: 'Reversed' }, { value: 'normal', label: 'Normal direction' }, { value: 'none', label: 'No sound' }] },
    formatOption(),
  ],
  async run([file], o, api) {
    const f = pickFormat(o.format);
    const fps = Number(o.fps) || 24;
    const v = await loadVideo(file);
    const frames: Blob[] = [];
    let W: number;
    let H: number;
    let from: number;
    let to: number;
    try {
      from = Number.isFinite(o.from) ? Math.max(0, o.from) : 0;
      to = Number.isFinite(o.to) ? Math.min(v.duration, o.to) : v.duration;
      if (to - from < 0.1) throw new Error(`Choose an end time after the start time. This video is ${fmtTime(v.duration, 1)} long.`);
      const n = Math.max(1, Math.round((to - from) * fps));
      if (n > MAX_FRAMES)
        throw new Error(`That is ${n} frames, which could exhaust your device's memory. Reverse at most ${Math.floor(MAX_FRAMES / fps)} seconds at ${fps} fps: set a start and end time or lower the frame rate.`);
      const k = Math.min(1, Number(o.max) / Math.max(v.videoWidth, v.videoHeight));
      W = even(v.videoWidth * k);
      H = even(v.videoHeight * k);
      const c = createCanvas(W, H);
      const g = c.getContext('2d')!;
      attachHidden(v);
      for (let i = 0; i < n; i++) {
        throwIfAborted(api.signal);
        await seekTo(v, Math.min(to - 0.001, from + (i + 0.5) / fps), 4000);
        g.drawImage(v, 0, 0, W, H);
        frames.push(await canvasToBlob(c, 'image/jpeg', 0.92));
        api.progress(((i + 1) / n) * 0.5, `Reading frame ${i + 1} of ${n}…`);
      }
    } finally {
      v.remove();
      disposeVideo(v);
    }
    let sound: AudioBuffer | null = null;
    let soundNote = '';
    if (o.sound !== 'none') {
      try {
        const b = sliceBuffer(await decodeAudioFile(file, file.name), from, to);
        sound = o.sound === 'normal' ? b : makeBuffer(Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i).slice().reverse()), b.sampleRate);
      } catch {
        soundNote = ' No readable sound track was found, so the result is silent.';
      }
    }
    const n = frames.length;
    const total = n / fps;
    const blob = await recordScene({
      width: W,
      height: H,
      fps,
      format: f,
      audio: !!sound,
      videoBitsPerSecond: bitrateFor(W, H),
      signal: api.signal,
      run: async (s) => {
        const ready = new Map<number, ImageBitmap>();
        const pending = new Set<number>();
        const want = (i: number) => {
          if (i >= n || ready.has(i) || pending.has(i)) return null;
          pending.add(i);
          return createImageBitmap(frames[n - 1 - i]).then(
            (b) => {
              pending.delete(i);
              ready.set(i, b);
            },
            () => void pending.delete(i),
          );
        };
        await Promise.all(Array.from({ length: Math.min(10, n) }, (_, i) => want(i)));
        const draw = (t: number) => {
          const i = Math.min(n - 1, Math.floor(t * fps));
          let best = -1;
          for (const k of ready.keys()) if (k <= i && k > best) best = k;
          if (best >= 0) {
            s.g.drawImage(ready.get(best)!, 0, 0, s.W, s.H);
            for (const [k, b] of ready)
              if (k < best) {
                b.close();
                ready.delete(k);
              }
          }
          for (let k = i + 1; k < i + 11; k++) want(k);
          api.progress(0.5 + (t / total) * 0.5, `Recording backwards · ${fmtTime(total - t, 0)} left`);
        };
        draw(0);
        s.resume();
        if (sound && s.ac && s.dest) {
          const node = s.ac.createBufferSource();
          node.buffer = sound;
          node.connect(s.dest);
          node.start();
        }
        await runClock(total, draw, api.signal);
        for (const b of ready.values()) b.close();
      },
    });
    return {
      message: 'Your video now plays backwards.' + soundNote,
      files: [{ name: `${baseName(file.name)}-reversed.${f.ext}`, blob }],
      stats: [
        { label: 'Length', value: fmtTime(total, 1) },
        { label: 'Frames', value: n },
        { label: 'Size', value: `${W}×${H}` },
      ],
      element: videoElement(blob, api.ctx.signal),
    };
  },
});

export default {
  'video-merger': styled(merger),
  'image-slideshow-maker': styled(slideshow),
  'video-reverse': styled(reverse),
};
