/**
 * Video edits built on videoEditTool: crop, compress, resize, mute, rotate/flip, speed, convert.
 */
import type { ToolMount } from '../types';
import { notice } from '../../lib/ui';
import { videoEditTool, REALTIME_NOTE, type EditPlan } from './_video-ui';
import { mp4WithoutAudio } from './_container';
import { transformedSize } from './_video';

const intro = (extra?: string) => notice(extra ? `${extra} ${REALTIME_NOTE}` : REALTIME_NOTE, 'info');
const scaleTo = (w: number, hh: number, maxH: number) => (hh > maxH ? { width: (w * maxH) / hh, height: maxH } : { width: w, height: hh });
const ASPECTS = [
  { value: 'free', label: 'Free' },
  { value: '1:1', label: '1:1 Square' },
  { value: '9:16', label: '9:16 Stories / Reels' },
  { value: '4:5', label: '4:5 Portrait post' },
  { value: '16:9', label: '16:9 Widescreen' },
  { value: '4:3', label: '4:3' },
  { value: '3:4', label: '3:4' },
];

const crop = videoEditTool({
  suffix: '-cropped',
  runLabel: 'Crop video',
  cropOverlay: true,
  intro: intro('Drag the frame or its corners over the video to choose the area to keep.'),
  options: [
    { key: 'aspect', label: 'Aspect ratio', type: 'select', default: '1:1', options: ASPECTS },
    { key: 'maxh', label: 'Output size', type: 'select', default: '1080', options: [{ value: '99999', label: 'Same as cropped area' }, { value: '1080', label: 'At most 1080 px tall' }, { value: '720', label: 'At most 720 px tall' }, { value: '480', label: 'At most 480 px tall' }] },
    { key: 'audio', label: 'Keep sound', type: 'checkbox', default: true },
  ],
  plan: (v, o, x) => {
    const c = x.crop ?? { x: 0, y: 0, w: v.videoWidth, h: v.videoHeight };
    return { crop: c, ...scaleTo(c.w, c.h, Number(o.maxh)), audio: o.audio };
  },
  describe: (p) => `Crop ${p.crop!.w}×${p.crop!.h} at (${p.crop!.x}, ${p.crop!.y})`,
});

const compress = videoEditTool({
  suffix: '-compressed',
  runLabel: 'Compress video',
  quality: false,
  intro: intro(),
  options: [
    { key: 'res', label: 'Resolution', type: 'select', default: '720', options: [{ value: 'keep', label: 'Keep original' }, { value: '1080', label: '1080p' }, { value: '720', label: '720p' }, { value: '480', label: '480p' }, { value: '360', label: '360p' }] },
    { key: 'mode', label: 'Compression', type: 'segmented', default: 'level', options: [{ value: 'level', label: 'Quality level' }, { value: 'size', label: 'Target size' }] },
    { key: 'level', label: 'Quality', type: 'select', default: 'medium', options: [{ value: 'high', label: 'High (light compression)' }, { value: 'medium', label: 'Medium (recommended)' }, { value: 'low', label: 'Low (smallest file)' }], showIf: (v) => v.mode === 'level' },
    { key: 'mb', label: 'Target size (MB)', type: 'number', default: 8, min: 0.5, max: 4000, showIf: (v) => v.mode === 'size', hint: 'Approximate. WhatsApp ≈ 16 MB, Discord ≈ 10 MB, email ≈ 20 MB.' },
    { key: 'fps', label: 'Frame rate', type: 'select', default: '30', options: [{ value: '30', label: '30 fps' }, { value: '24', label: '24 fps' }, { value: '15', label: '15 fps (smaller)' }] },
    { key: 'audio', label: 'Keep sound', type: 'checkbox', default: true },
  ],
  plan: (v, o) => {
    const size = o.res === 'keep' ? { width: v.videoWidth, height: v.videoHeight } : scaleTo(v.videoWidth, v.videoHeight, Number(o.res));
    const fps = Number(o.fps);
    let bitrate: number;
    if (o.mode === 'size') {
      const mb = Number(o.mb);
      if (!Number.isFinite(mb) || mb <= 0) throw new Error('Enter a target size in MB.');
      bitrate = Math.max(80_000, (mb * 8 * 1024 * 1024 * 0.95) / v.duration - (o.audio ? 96_000 : 0));
    } else {
      const k = o.level === 'high' ? 0.1 : o.level === 'medium' ? 0.05 : 0.025;
      bitrate = Math.max(150_000, size.width * size.height * fps * k);
    }
    return { ...size, fps, bitrate, audio: o.audio, audioBitsPerSecond: 96000 } as EditPlan;
  },
  describe: (p) => `${Math.round((p.bitrate ?? 0) / 1000)} kbps video`,
});

const SIZES: Record<string, [number, number] | null> = {
  '1080p': [1920, 1080],
  '720p': [1280, 720],
  '480p': [854, 480],
  '360p': [640, 360],
  story: [1080, 1920],
  square: [1080, 1080],
  portrait: [1080, 1350],
};
const resize = videoEditTool({
  suffix: '-resized',
  runLabel: 'Resize video',
  intro: intro(),
  options: [
    {
      key: 'size',
      label: 'New size',
      type: 'select',
      default: 'scale-720',
      options: [
        { value: 'scale-1080', label: 'Height 1080 (keep shape)', group: 'Scale' },
        { value: 'scale-720', label: 'Height 720 (keep shape)', group: 'Scale' },
        { value: 'scale-480', label: 'Height 480 (keep shape)', group: 'Scale' },
        { value: 'scale-360', label: 'Height 360 (keep shape)', group: 'Scale' },
        { value: 'pct-50', label: '50%', group: 'Scale' },
        { value: '1080p', label: '1920×1080 (16:9)', group: 'Exact size' },
        { value: '720p', label: '1280×720 (16:9)', group: 'Exact size' },
        { value: 'story', label: '1080×1920 (9:16 story)', group: 'Exact size' },
        { value: 'square', label: '1080×1080 (square)', group: 'Exact size' },
        { value: 'portrait', label: '1080×1350 (4:5)', group: 'Exact size' },
        { value: 'custom', label: 'Custom…', group: 'Exact size' },
      ],
    },
    { key: 'w', label: 'Width (px)', type: 'number', default: 1280, min: 16, max: 7680, showIf: (v) => v.size === 'custom', width: 'sm' },
    { key: 'h', label: 'Height (px)', type: 'number', default: 720, min: 16, max: 4320, showIf: (v) => v.size === 'custom', width: 'sm' },
    { key: 'fit', label: 'If the shape differs', type: 'select', default: 'contain', options: [{ value: 'contain', label: 'Fit inside (add bars)' }, { value: 'cover', label: 'Fill (crop edges)' }, { value: 'stretch', label: 'Stretch' }], showIf: (v) => !String(v.size).startsWith('scale') && !String(v.size).startsWith('pct') },
    { key: 'bg', label: 'Bar color', type: 'color', default: '#000000', showIf: (v) => v.fit === 'contain' && !String(v.size).startsWith('scale') && !String(v.size).startsWith('pct') },
    { key: 'audio', label: 'Keep sound', type: 'checkbox', default: true },
  ],
  plan: (v, o) => {
    const s = String(o.size);
    let w: number, hh: number;
    if (s.startsWith('scale-')) ({ width: w, height: hh } = { width: (v.videoWidth * Number(s.slice(6))) / v.videoHeight, height: Number(s.slice(6)) });
    else if (s.startsWith('pct-')) [w, hh] = [(v.videoWidth * Number(s.slice(4))) / 100, (v.videoHeight * Number(s.slice(4))) / 100];
    else if (s === 'custom') {
      w = Number(o.w);
      hh = Number(o.h);
      if (!(w >= 16 && hh >= 16)) throw new Error('Enter a width and height of at least 16 px.');
    } else [w, hh] = SIZES[s]!;
    const exact = !s.startsWith('scale') && !s.startsWith('pct');
    return { width: w, height: hh, fit: exact ? o.fit : 'stretch', background: o.bg, audio: o.audio };
  },
  describe: (_p, v) => `From ${v.videoWidth}×${v.videoHeight}`,
});

const mute = videoEditTool({
  suffix: '-muted',
  runLabel: 'Remove audio',
  quality: true,
  intro: notice('MP4 and MOV files are muted instantly without re-encoding. Other formats are re-encoded in real time (a 1-minute video takes about a minute).', 'info'),
  plan: (v) => ({ width: v.videoWidth, height: v.videoHeight, audio: false }),
  fastPath: async (file) => {
    const b = await mp4WithoutAudio(file).catch(() => null);
    if (!b) return null;
    const ext = /\.mov$/i.test(file.name) ? 'mov' : 'mp4';
    return { blob: b.type ? b : new Blob([b], { type: 'video/mp4' }), ext };
  },
  ffmpeg: (_o, inName, ext) => ({ args: ['-i', inName, '-c', 'copy', '-an', `out.${ext}`], out: `out.${ext}`, mime: ext === 'webm' ? 'video/webm' : 'video/mp4' }),
  ffmpegLabel: 'Use the ffmpeg engine (lossless for any format; downloads ~31 MB once)',
});

const rotate = videoEditTool({
  suffix: '-rotated',
  runLabel: 'Rotate video',
  intro: intro(),
  options: [
    { key: 'rot', label: 'Rotate', type: 'segmented', default: '90', options: [{ value: '0', label: 'None' }, { value: '90', label: '90° ↻' }, { value: '180', label: '180°' }, { value: '270', label: '90° ↺' }] },
    { key: 'fh', label: 'Flip horizontally (mirror)', type: 'checkbox', default: false },
    { key: 'fv', label: 'Flip vertically', type: 'checkbox', default: false },
    { key: 'audio', label: 'Keep sound', type: 'checkbox', default: true },
  ],
  // Same order as the export: turn first, then flip.
  previewStyle: (o) => `scale(${o.fh ? -1 : 1}, ${o.fv ? -1 : 1}) rotate(${o.rot}deg)${o.rot === '90' || o.rot === '270' ? ' scale(.6)' : ''}`,
  plan: (v, o) => {
    const t = { rotate: Number(o.rot) as 0 | 90 | 180 | 270, flipH: o.fh, flipV: o.fv };
    if (!t.rotate && !t.flipH && !t.flipV) throw new Error('Choose a rotation or flip.');
    const s = transformedSize(v, t);
    return { ...t, width: s.w, height: s.h, audio: o.audio };
  },
});

const speed = videoEditTool({
  suffix: '-speed',
  runLabel: 'Change speed',
  intro: intro('Speeding up also makes encoding faster; slowing down makes it slower.'),
  options: [
    { key: 'speed', label: 'Speed', type: 'range', min: 0.25, max: 4, step: 0.05, default: 2, format: (v) => `${v.toFixed(2)}×` },
    { key: 'audio', label: 'Sound', type: 'select', default: 'pitch', options: [{ value: 'pitch', label: 'Keep, natural pitch' }, { value: 'chip', label: 'Keep, pitch follows speed' }, { value: 'none', label: 'Remove sound' }] },
  ],
  plan: (v, o) => ({ width: v.videoWidth, height: v.videoHeight, speed: o.speed, audio: o.audio !== 'none', preservePitch: o.audio === 'pitch' }) as EditPlan,
  describe: (p, v) => `${(p.speed ?? 1).toFixed(2)}× · ${Math.round(v.duration)} s → ${Math.round(v.duration / (p.speed ?? 1))} s`,
});

const FF_TARGETS: Record<string, { args: string[]; mime: string }> = {
  mp4: { args: ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart'], mime: 'video/mp4' },
  webm: { args: ['-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '33', '-deadline', 'realtime', '-cpu-used', '8', '-c:a', 'libopus', '-b:a', '128k'], mime: 'video/webm' },
  mov: { args: ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k'], mime: 'video/quicktime' },
  mkv: { args: ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-c:a', 'aac', '-b:a', '160k'], mime: 'video/x-matroska' },
  avi: { args: ['-c:v', 'mpeg4', '-q:v', '4', '-c:a', 'libmp3lame', '-b:a', '192k'], mime: 'video/x-msvideo' },
};
const converter = videoEditTool({
  suffix: '-converted',
  runLabel: 'Convert video',
  options: [
    { key: 'engine', label: 'Engine', type: 'segmented', default: 'native', options: [{ value: 'native', label: 'Browser (built in)' }, { value: 'ffmpeg', label: 'ffmpeg (more formats)' }], hint: 'The browser engine records WebM (and MP4 in some browsers) in real time. ffmpeg converts to MP4 (H.264), MOV, MKV, AVI and WebM but downloads ~31 MB once and can be slow.' },
    { key: 'target', label: 'Convert to', type: 'select', default: 'mp4', options: [{ value: 'mp4', label: 'MP4 (H.264 + AAC)' }, { value: 'webm', label: 'WebM (VP9 + Opus)' }, { value: 'mov', label: 'MOV (H.264)' }, { value: 'mkv', label: 'MKV (H.264)' }, { value: 'avi', label: 'AVI (MPEG-4)' }], showIf: (v) => v.engine === 'ffmpeg' },
    { key: 'audio', label: 'Keep sound', type: 'checkbox', default: true, showIf: (v) => v.engine === 'native' },
  ],
  ffmpegWhen: (o) => o.engine === 'ffmpeg',
  ffmpeg: (o, inName) => {
    const t = FF_TARGETS[o.target] ?? FF_TARGETS.mp4;
    return { args: ['-i', inName, ...t.args, `out.${o.target}`], out: `out.${o.target}`, mime: t.mime };
  },
  plan: (v, o) => ({ width: v.videoWidth, height: v.videoHeight, audio: o.audio !== false }),
  intro: intro(),
});

const map: Record<string, ToolMount> = {
  'video-crop': crop,
  'video-compress': compress,
  'video-resize': resize,
  'mute-video': mute,
  'video-rotate': rotate,
  'video-speed': speed,
  'video-converter': converter,
};
export default map;
