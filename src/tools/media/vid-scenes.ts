/**
 * Single-video effect tools built on sceneTool: add music, watermark, text overlay, WebM converter,
 * burn subtitles, loop, colour adjustments and blurred background.
 */
import { loadImage } from '../../lib/ui';
import type { OptionSpec, OptionValues } from '../../lib/options';
import { AUDIO_ACCEPT, decodeAudioFile, fmtTime } from './_audio';
import { defaultFormat, videoFormats } from './_video';
import { FONTS, NO_ENCODER, bitrateFor, canFilter, drawBlurFill, drawFit, drawTextBlock, sceneTool, type TextStyle } from './_vid-render';
import { cueAt, plainText, readSubtitleFile, requireCues, type Cue } from './_vid-subs';

const num = (v: any, d: number) => (Number.isFinite(Number(v)) && v !== '' && v !== null ? Number(v) : d);
const plain = (g: CanvasRenderingContext2D, v: HTMLVideoElement, W: number, H: number) => g.drawImage(v, 0, 0, W, H);

// ---------------------------------------------------------------------------
// Add music
// ---------------------------------------------------------------------------
const addMusic = sceneTool({
  suffix: '-music',
  runLabel: 'Add music',
  extras: [{ key: 'music', label: 'Choose the music file', hint: 'MP3, WAV, M4A, OGG…', accept: AUDIO_ACCEPT, load: (f) => decodeAudioFile(f, f.name), describe: (b: AudioBuffer) => fmtTime(b.duration) }],
  options: [
    { key: 'music', label: 'Music volume', type: 'range', min: 0, max: 200, default: 60, unit: '%' },
    { key: 'orig', label: 'Original video sound', type: 'range', min: 0, max: 200, default: 100, unit: '%', hint: 'Set to 0% to replace the sound completely.' },
    { key: 'offset', label: 'Start the song at (seconds)', type: 'number', default: 0, min: 0, step: 0.5 },
    { key: 'fadeIn', label: 'Fade in', type: 'range', min: 0, max: 10, step: 0.5, default: 1, unit: ' s' },
    { key: 'fadeOut', label: 'Fade out', type: 'range', min: 0, max: 10, step: 0.5, default: 2, unit: ' s' },
    { key: 'loop', label: 'Repeat the music if it is shorter than the video', type: 'checkbox', default: true },
  ],
  check: (_o, st) => {
    if (!st.music) throw new Error('Choose a music file first.');
  },
  draw: plain,
  audio(ac, src, out, o0, st, total) {
    let o = o0;
    const orig = ac.createGain();
    const music = ac.createGain();
    const fade = ac.createGain();
    src.connect(orig).connect(out);
    music.connect(fade).connect(out);
    let node: AudioBufferSourceNode | null = null;
    const update = (n: OptionValues) => {
      o = n;
      orig.gain.value = num(o.orig, 100) / 100;
      music.gain.value = num(o.music, 60) / 100;
    };
    update(o);
    const stop = () => {
      try {
        node?.stop();
      } catch {
        /* not started */
      }
      node?.disconnect();
      node = null;
    };
    return {
      update,
      stop,
      start(at) {
        stop();
        const b = st.music as AudioBuffer | undefined;
        if (!b) return;
        const offset = Math.max(0, Math.min(num(o.offset, 0), Math.max(0, b.duration - 0.1)));
        const span = b.duration - offset;
        if (!o.loop && at >= span) return;
        node = ac.createBufferSource();
        node.buffer = b;
        if (o.loop) {
          node.loop = true;
          node.loopStart = offset;
          node.loopEnd = b.duration;
        }
        node.connect(music);
        node.start(0, offset + (at % span));
        const now = ac.currentTime;
        const len = o.loop ? total : Math.min(total, span);
        const fi = Math.min(num(o.fadeIn, 0), len / 2);
        const fo = Math.min(num(o.fadeOut, 0), len / 2);
        const level = (t: number) => Math.max(0, Math.min(1, fi > 0 ? t / fi : 1, fo > 0 ? (len - t) / fo : 1));
        const p = fade.gain;
        p.cancelScheduledValues(now);
        p.setValueAtTime(level(at), now);
        if (at < fi) p.linearRampToValueAtTime(1, now + fi - at);
        if (fo > 0) {
          if (at < len - fo) p.setValueAtTime(1, now + (len - fo - at));
          p.linearRampToValueAtTime(0, now + Math.max(0.01, len - at));
        }
      },
    };
  },
});

// ---------------------------------------------------------------------------
// Watermark
// ---------------------------------------------------------------------------
const POS: Record<string, [number, number]> = { tl: [0, 0], tr: [1, 0], bl: [0, 1], br: [1, 1], c: [0.5, 0.5] };
const watermark = sceneTool({
  suffix: '-watermarked',
  runLabel: 'Add watermark',
  drag: true,
  extras: [{ key: 'logo', label: 'Logo image (for a logo watermark)', hint: 'PNG with transparency works best', accept: 'image/*', load: (f) => loadImage(f), describe: (i: HTMLImageElement) => `${i.naturalWidth}×${i.naturalHeight}` }],
  options: [
    { key: 'kind', label: 'Watermark type', type: 'segmented', default: 'text', options: [{ value: 'text', label: 'Text' }, { value: 'logo', label: 'Logo' }] },
    { key: 'text', label: 'Text', type: 'text', default: '© Your name', showIf: (v) => v.kind === 'text' },
    { key: 'color', label: 'Text color', type: 'color', default: '#ffffff', showIf: (v) => v.kind === 'text' },
    { key: 'font', label: 'Font', type: 'select', options: FONTS, showIf: (v) => v.kind === 'text' },
    { key: 'size', label: 'Size (% of the video width)', type: 'range', min: 4, max: 80, default: 22, unit: '%' },
    { key: 'opacity', label: 'Opacity', type: 'range', min: 5, max: 100, default: 65, unit: '%' },
    { key: 'pos', label: 'Position', type: 'select', default: 'br', options: [{ value: 'br', label: 'Bottom right' }, { value: 'bl', label: 'Bottom left' }, { value: 'tr', label: 'Top right' }, { value: 'tl', label: 'Top left' }, { value: 'c', label: 'Centre' }, { value: 'tile', label: 'Tiled across the video' }, { value: 'custom', label: 'Custom (drag on the preview)' }] },
    { key: 'rotate', label: 'Rotation', type: 'range', min: -90, max: 90, default: 0, unit: '°' },
    { key: 'x', label: 'Horizontal', type: 'range', min: 0, max: 100, default: 50, unit: '%', showIf: (v) => v.pos === 'custom' },
    { key: 'y', label: 'Vertical', type: 'range', min: 0, max: 100, default: 50, unit: '%', showIf: (v) => v.pos === 'custom' },
  ],
  check: (o, st) => {
    if (o.kind === 'logo' && !st.logo) throw new Error('Choose a logo image first, or switch to a text watermark.');
    if (o.kind === 'text' && !String(o.text).trim()) throw new Error('Type the watermark text first.');
  },
  draw(g, v, W, H, _t, o, st) {
    g.drawImage(v, 0, 0, W, H);
    const target = (W * num(o.size, 22)) / 100;
    let mw = target;
    let mh = 0;
    let paint: () => void;
    if (o.kind === 'logo') {
      const img = st.logo as HTMLImageElement | undefined;
      if (!img) return;
      mh = (target * img.naturalHeight) / img.naturalWidth;
      paint = () => g.drawImage(img, -mw / 2, -mh / 2, mw, mh);
    } else {
      const text = String(o.text ?? '').trim();
      if (!text) return;
      g.font = `700 100px ${o.font}`;
      const fs = Math.min(H * 0.6, (target / Math.max(1, g.measureText(text).width)) * 100);
      mh = fs * 1.1;
      mw = (g.measureText(text).width * fs) / 100;
      paint = () => {
        g.font = `700 ${fs}px ${o.font}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.shadowColor = 'rgba(0,0,0,.55)';
        g.shadowBlur = fs * 0.12;
        g.fillStyle = o.color;
        g.fillText(text, 0, 0);
      };
    }
    const at = (x: number, y: number) => {
      g.save();
      g.globalAlpha = num(o.opacity, 65) / 100;
      g.translate(x, y);
      g.rotate((num(o.rotate, 0) * Math.PI) / 180);
      paint();
      g.restore();
    };
    if (o.pos === 'tile') {
      const gx = mw * 1.5;
      const gy = Math.max(mh * 3, H / 8);
      let r = 0;
      for (let y = gy / 2; y < H + gy; y += gy, r++) for (let x = r % 2 ? 0 : gx / 2; x < W + gx; x += gx) at(x, y);
      return;
    }
    if (o.pos === 'custom') return at((W * num(o.x, 50)) / 100, (H * num(o.y, 50)) / 100);
    const m = Math.min(W, H) * 0.035;
    const a = (Math.abs(num(o.rotate, 0)) * Math.PI) / 180;
    const bw = mw * Math.cos(a) + mh * Math.sin(a);
    const bh = mw * Math.sin(a) + mh * Math.cos(a);
    const [px, py] = POS[o.pos] ?? POS.br;
    at(m + bw / 2 + (W - 2 * m - bw) * px, m + bh / 2 + (H - 2 * m - bh) * py);
  },
});

// ---------------------------------------------------------------------------
// Text overlay
// ---------------------------------------------------------------------------
const textStyleOptions = (size: number, bg: TextStyle['background']): OptionSpec[] => [
  { key: 'font', label: 'Font', type: 'select', options: FONTS },
  { key: 'size', label: 'Text size (% of the video height)', type: 'range', min: 2, max: 25, step: 0.5, default: size, unit: '%' },
  { key: 'bold', label: 'Bold', type: 'checkbox', default: true },
  { key: 'color', label: 'Text color', type: 'color', default: '#ffffff' },
  { key: 'background', label: 'Background', type: 'segmented', default: bg, options: [{ value: 'outline', label: 'Outline' }, { value: 'box', label: 'Box' }, { value: 'shadow', label: 'Shadow' }, { value: 'none', label: 'None' }] },
  { key: 'bgColor', label: 'Outline / box color', type: 'color', default: '#000000', showIf: (v) => v.background === 'box' || v.background === 'outline' },
  { key: 'bgOpacity', label: 'Box opacity', type: 'range', min: 10, max: 100, default: 65, unit: '%', showIf: (v) => v.background === 'box' },
];
const styleOf = (o: OptionValues, W: number, H: number): TextStyle => ({
  font: o.font,
  size: (Math.min(H, W * 1.2) * num(o.size, 6)) / 100,
  bold: !!o.bold,
  color: o.color,
  background: o.background,
  bgColor: o.bgColor,
  bgOpacity: num(o.bgOpacity, 65) / 100,
});

const textOverlay = sceneTool({
  suffix: '-text',
  runLabel: 'Add text to video',
  drag: true,
  options: [
    { key: 'text', label: 'Text', type: 'textarea', rows: 3, default: 'Your title here' },
    ...textStyleOptions(8, 'shadow'),
    { key: 'x', label: 'Horizontal position', type: 'range', min: 0, max: 100, default: 50, unit: '%' },
    { key: 'y', label: 'Vertical position', type: 'range', min: 0, max: 100, default: 80, unit: '%' },
    { key: 'from', label: 'Show from (seconds)', type: 'number', default: 0, min: 0, step: 0.1, width: 'sm' },
    { key: 'to', label: 'Show until (seconds)', type: 'number', min: 0, step: 0.1, width: 'sm', placeholder: 'End of video', hint: 'Leave empty for the whole video.' },
    { key: 'anim', label: 'Animation', type: 'select', default: 'fade', options: [{ value: 'none', label: 'None' }, { value: 'fade', label: 'Fade in and out' }, { value: 'slide', label: 'Slide up' }, { value: 'type', label: 'Typewriter' }] },
  ],
  check: (o) => {
    if (!String(o.text).trim()) throw new Error('Type the text to show on the video first.');
    if (Number.isFinite(o.to) && o.to <= num(o.from, 0)) throw new Error('The end time must be later than the start time.');
  },
  draw(g, v, W, H, t, o) {
    g.drawImage(v, 0, 0, W, H);
    const from = Math.max(0, num(o.from, 0));
    const to = Number.isFinite(o.to) ? Number(o.to) : v.duration + 1;
    if (t < from || t > to) return;
    let text = String(o.text ?? '');
    if (!text.trim()) return;
    const s = styleOf(o, W, H);
    const d = 0.5;
    const inn = Math.min(1, (t - from) / d);
    const outt = Math.min(1, Math.max(0, (to - t) / d));
    let dy = 0;
    g.save();
    if (o.anim === 'fade' || o.anim === 'slide') g.globalAlpha = Math.min(inn, outt);
    if (o.anim === 'slide') dy = (1 - (1 - Math.pow(1 - inn, 3))) * s.size * 1.5;
    if (o.anim === 'type') text = text.slice(0, Math.max(1, Math.floor((t - from) * 18)));
    drawTextBlock(g, text, (W * num(o.x, 50)) / 100, (H * num(o.y, 80)) / 100 + dy, W * 0.92, s);
    g.restore();
  },
});

// ---------------------------------------------------------------------------
// Burn subtitles
// ---------------------------------------------------------------------------
const burn = sceneTool({
  suffix: '-subtitled',
  runLabel: 'Burn subtitles',
  extras: [
    {
      key: 'cues',
      label: 'Choose the subtitle file',
      hint: 'SRT or VTT',
      accept: '.srt,.vtt,.txt,text/vtt,application/x-subrip,text/plain',
      load: async (f) => requireCues(await readSubtitleFile(f)),
      describe: (c: Cue[]) => `${c.length} subtitles, first at ${fmtTime(c[0].start, 1)}`,
    },
  ],
  options: [
    ...textStyleOptions(5.5, 'outline'),
    { key: 'place', label: 'Position', type: 'segmented', default: 'bottom', options: [{ value: 'bottom', label: 'Bottom' }, { value: 'middle', label: 'Middle' }, { value: 'top', label: 'Top' }] },
    { key: 'margin', label: 'Distance from the edge', type: 'range', min: 0, max: 30, default: 6, unit: '%', showIf: (v) => v.place !== 'middle' },
    { key: 'shift', label: 'Shift subtitles (seconds)', type: 'number', default: 0, step: 0.1, hint: 'Positive = later, negative = earlier.' },
    { key: 'upper', label: 'ALL CAPS', type: 'checkbox', default: false },
  ],
  check: (_o, st) => {
    if (!st.cues) throw new Error('Choose an SRT or VTT subtitle file first.');
  },
  draw(g, v, W, H, t, o, st, preview) {
    g.drawImage(v, 0, 0, W, H);
    let text = '';
    if (st.cues) text = cueAt(st.cues as Cue[], t - num(o.shift, 0)).map((c) => plainText(c.text)).join('\n');
    // Before a file is chosen, show how the style looks.
    else if (preview) text = 'Subtitle style preview';
    if (!text.trim()) return;
    if (o.upper) text = text.toUpperCase();
    const m = (H * num(o.margin, 6)) / 100;
    const s = styleOf(o, W, H);
    if (o.place === 'top') drawTextBlock(g, text, W / 2, m, W * 0.88, s, 'top');
    else if (o.place === 'middle') drawTextBlock(g, text, W / 2, H / 2, W * 0.88, s);
    else drawTextBlock(g, text, W / 2, H - m, W * 0.88, s, 'bottom');
  },
});

// ---------------------------------------------------------------------------
// Video to WebM
// ---------------------------------------------------------------------------
const webmFormats = () => videoFormats(true).filter((f) => f.ext === 'webm');
const toWebm = sceneTool({
  suffix: '',
  runLabel: 'Convert to WebM',
  options: () => {
    const f = webmFormats();
    return [
      { key: 'codec', label: 'Codec', type: 'select', options: f.length ? f.map((x) => ({ value: x.id, label: x.label })) : [{ value: '', label: 'WebM is not supported here' }], default: defaultFormat(f)?.id ?? '', hint: 'VP9 is a good default. VP8 plays in the oldest browsers.' },
      { key: 'height', label: 'Resolution', type: 'select', default: '0', options: [{ value: '0', label: 'Same as the original' }, { value: '1080', label: 'Up to 1080p' }, { value: '720', label: 'Up to 720p' }, { value: '480', label: 'Up to 480p' }, { value: '360', label: 'Up to 360p' }] },
      { key: 'fps', label: 'Maximum frame rate', type: 'select', default: '30', options: ['15', '24', '30', '60'].map((v) => ({ value: v, label: `${v} fps` })) },
      { key: 'q', label: 'Quality', type: 'select', default: '1', options: [{ value: '0.4', label: 'Small file' }, { value: '1', label: 'Balanced' }, { value: '2', label: 'High quality' }] },
      { key: 'sound', label: 'Keep the sound', type: 'checkbox', default: true },
    ];
  },
  size: (v, o) => {
    const max = Number(o.height);
    const short = Math.min(v.videoWidth, v.videoHeight);
    const k = max && short > max ? max / short : 1;
    return { w: v.videoWidth * k, h: v.videoHeight * k };
  },
  format: (o) => {
    const f = webmFormats();
    const x = f.find((y) => y.id === o.codec) ?? defaultFormat(f);
    if (!x) throw new Error(videoFormats().length ? 'This browser cannot record WebM. Chrome, Edge and Firefox can.' : NO_ENCODER);
    return x;
  },
  bitrate: (o, w, hh) => bitrateFor(w, hh, 30, num(o.q, 1)),
  fps: (o) => num(o.fps, 30),
  withAudio: (o) => !!o.sound,
  draw: plain,
});

// ---------------------------------------------------------------------------
// Loop
// ---------------------------------------------------------------------------
const loop = sceneTool({
  suffix: '-loop',
  runLabel: 'Loop video',
  options: [
    { key: 'mode', label: 'Loop by', type: 'segmented', default: 'count', options: [{ value: 'count', label: 'Number of plays' }, { value: 'time', label: 'Target length' }] },
    { key: 'count', label: 'Play it', type: 'range', min: 2, max: 30, default: 3, unit: ' times', showIf: (v) => v.mode === 'count' },
    { key: 'secs', label: 'At least this long (seconds)', type: 'number', default: 60, min: 1, max: 3600, showIf: (v) => v.mode === 'time', hint: 'Whole plays only, so the last one is never cut off.' },
    { key: 'sound', label: 'Keep the sound', type: 'checkbox', default: true },
  ],
  loops: (o, dur) => (o.mode === 'time' ? Math.ceil(num(o.secs, 60) / Math.max(0.1, dur) - 1e-6) : num(o.count, 3)),
  withAudio: (o) => !!o.sound,
  draw: plain,
});

// ---------------------------------------------------------------------------
// Brightness / contrast / saturation
// ---------------------------------------------------------------------------
let work: HTMLCanvasElement | null = null;
function adjustPixels(d: Uint8ClampedArray, b: number, c: number, s: number) {
  for (let i = 0; i < d.length; i += 4) {
    let r = (d[i] * b - 127.5) * c + 127.5;
    let g = (d[i + 1] * b - 127.5) * c + 127.5;
    let bl = (d[i + 2] * b - 127.5) * c + 127.5;
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * bl;
    d[i] = l + (r - l) * s;
    d[i + 1] = l + (g - l) * s;
    d[i + 2] = l + (bl - l) * s;
  }
}
const brightness = sceneTool({
  suffix: '-adjusted',
  runLabel: 'Save adjusted video',
  options: [
    { key: 'b', label: 'Brightness', type: 'range', min: 20, max: 250, default: 115, unit: '%' },
    { key: 'c', label: 'Contrast', type: 'range', min: 20, max: 250, default: 105, unit: '%' },
    { key: 's', label: 'Saturation', type: 'range', min: 0, max: 300, default: 110, unit: '%', hint: '0% makes the video black and white.' },
    { key: 'compare', label: 'Show the original on the left half of the preview', type: 'checkbox', default: true },
  ],
  draw(g, v, W, H, _t, o, _st, preview) {
    const b = num(o.b, 100) / 100;
    const c = num(o.c, 100) / 100;
    const s = num(o.s, 100) / 100;
    if (canFilter()) {
      g.filter = `brightness(${b}) contrast(${c}) saturate(${s})`;
      g.drawImage(v, 0, 0, W, H);
      g.filter = 'none';
    } else {
      const k = preview ? Math.min(1, 640 / Math.max(W, H)) : 1;
      const w = Math.round(W * k);
      const hh = Math.round(H * k);
      const cv = (work ??= document.createElement('canvas'));
      if (cv.width !== w || cv.height !== hh) {
        cv.width = w;
        cv.height = hh;
      }
      const x = cv.getContext('2d', { willReadFrequently: true })!;
      x.drawImage(v, 0, 0, w, hh);
      const img = x.getImageData(0, 0, w, hh);
      adjustPixels(img.data, b, c, s);
      x.putImageData(img, 0, 0);
      g.drawImage(cv, 0, 0, W, H);
    }
    if (preview && o.compare) {
      g.drawImage(v, 0, 0, v.videoWidth / 2, v.videoHeight, 0, 0, W / 2, H);
      g.fillStyle = '#fff';
      g.fillRect(W / 2 - Math.max(1, W / 640), 0, Math.max(2, W / 320), H);
    }
  },
});

// ---------------------------------------------------------------------------
// Blurred background
// ---------------------------------------------------------------------------
const SIZES: Record<string, [number, number]> = { '16:9': [16, 9], '9:16': [9, 16], '1:1': [1, 1], '4:5': [4, 5], '4:3': [4, 3], '21:9': [21, 9] };
const blurBg = sceneTool({
  suffix: '-blurred-bg',
  runLabel: 'Create video',
  options: [
    { key: 'ratio', label: 'New shape', type: 'select', default: '16:9', options: [{ value: '16:9', label: '16:9 landscape' }, { value: '9:16', label: '9:16 portrait (stories, shorts)' }, { value: '1:1', label: '1:1 square' }, { value: '4:5', label: '4:5 feed post' }, { value: '4:3', label: '4:3' }, { value: '21:9', label: '21:9 wide' }] },
    { key: 'res', label: 'Resolution (short side)', type: 'select', default: '720', options: ['480', '720', '1080'].map((v) => ({ value: v, label: `${v} px` })) },
    { key: 'fill', label: 'Background', type: 'segmented', default: 'blur', options: [{ value: 'blur', label: 'Blurred video' }, { value: 'color', label: 'Solid color' }] },
    { key: 'blur', label: 'Blur strength', type: 'range', min: 4, max: 60, default: 24, showIf: (v) => v.fill === 'blur' },
    { key: 'dim', label: 'Darken background', type: 'range', min: 0, max: 80, default: 20, unit: '%', showIf: (v) => v.fill === 'blur' },
    { key: 'color', label: 'Background color', type: 'color', default: '#111827', showIf: (v) => v.fill === 'color' },
    { key: 'scale', label: 'Video size', type: 'range', min: 50, max: 150, default: 100, unit: '%' },
  ],
  size: (_v, o) => {
    const [a, b] = SIZES[o.ratio] ?? SIZES['16:9'];
    const s = num(o.res, 720) / Math.min(a, b);
    return { w: a * s, h: b * s };
  },
  draw(g, v, W, H, _t, o) {
    if (o.fill === 'blur') drawBlurFill(g, v, v.videoWidth, v.videoHeight, W, H, num(o.blur, 24), num(o.dim, 20) / 100);
    else {
      g.fillStyle = o.color;
      g.fillRect(0, 0, W, H);
    }
    drawFit(g, v, v.videoWidth, v.videoHeight, W, H, 'contain', num(o.scale, 100) / 100);
  },
});

export default {
  'add-music-to-video': addMusic,
  'video-watermark': watermark,
  'video-text-overlay': textOverlay,
  'burn-subtitles': burn,
  'video-to-webm': toWebm,
  'video-loop': loop,
  'video-brightness': brightness,
  'video-blur-background': blurBg,
};
