/**
 * Video Metadata Viewer: container + track details from MP4/MOV/WebM/MKV/AVI headers,
 * plus what the browser reports (playability, measured frame rate) and a poster frame.
 */
import { fileTool } from '../../lib/factories';
import { h, panel, kv, badge, notice, copyButton, row, formatBytes } from '../../lib/ui';
import { VIDEO_ACCEPT, fmtTime, describeChannels } from './_audio';
import { probeContainer, type TrackInfo, type ContainerInfo } from './_container';
import { disposeVideo, loadVideo, measureFps, seekTo } from './_video';
import { ensureStyle } from './_style';

const fmtBps = (b?: number) => (b ? (b >= 1e6 ? `${(b / 1e6).toFixed(2)} Mbps` : `${Math.round(b / 1000)} kbps`) : '—');
function trackPairs(t: TrackInfo): [string, string][] {
  const p: [string, string][] = [['Codec', `${t.codecName}${t.codec && t.codec !== t.codecName ? ` (${t.codec})` : ''}`]];
  if (t.profile) p.push(['Profile', t.profile]);
  if (t.kind === 'video') {
    if (t.width) p.push(['Coded size', `${t.width} × ${t.height}`]);
    if (t.displayWidth && (t.displayWidth !== t.width || t.displayHeight !== t.height)) p.push(['Display size', `${Math.round(t.displayWidth)} × ${Math.round(t.displayHeight ?? 0)}`]);
    if (t.fps) p.push(['Frame rate', `${t.fps.toFixed(3).replace(/\.?0+$/, '')} fps${t.variableFps ? ' (variable)' : ''}`]);
    if (t.frames) p.push(['Frames', t.frames.toLocaleString()]);
    if (t.keyframes) p.push(['Keyframes', t.keyframes.toLocaleString()]);
    if (t.rotation) p.push(['Rotation', `${t.rotation}°`]);
    if (t.colour) p.push(['Color', t.colour]);
  }
  if (t.kind === 'audio') {
    if (t.sampleRate) p.push(['Sample rate', `${Math.round(t.sampleRate).toLocaleString()} Hz`]);
    if (t.channels) p.push(['Channels', describeChannels(t.channels)]);
    if (t.bitDepth) p.push(['Bit depth', `${t.bitDepth}-bit`]);
  }
  if (t.bitrate) p.push(['Bitrate', fmtBps(t.bitrate)]);
  if (t.duration) p.push(['Duration', fmtTime(t.duration, 3)]);
  if (t.language) p.push(['Language', t.language]);
  if (t.name) p.push(['Name', t.name]);
  if (t.enabled === false) p.push(['Enabled', 'No']);
  if (t.id !== undefined) p.push(['Track ID', String(t.id)]);
  return p;
}

export default fileTool({
  accept: VIDEO_ACCEPT,
  multiple: true,
  auto: true,
  label: 'Drop video files to inspect',
  hint: 'MP4, MOV, M4V, WebM, MKV, AVI, 3GP · Read on your device, never uploaded',
  run: async (files, _o, api) => {
    ensureStyle();
    const blocks: HTMLElement[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      api.progress(i / files.length, `Reading ${f.name}…`);
      let info: ContainerInfo | null = null;
      let parseErr = '';
      try {
        info = await probeContainer(f);
      } catch (e: any) {
        parseErr = e?.message ?? String(e);
      }
      // browser view
      let v: HTMLVideoElement | null = null;
      let playable = false;
      let fps: number | null = null;
      let poster: HTMLCanvasElement | null = null;
      try {
        v = await loadVideo(f);
        playable = true;
        await seekTo(v, Math.min(v.duration * 0.1, 3));
        const pw = Math.min(480, v.videoWidth);
        poster = h('canvas', { width: pw, height: Math.round((pw * v.videoHeight) / v.videoWidth), style: 'width:100%;max-width:360px;border-radius:10px;display:block' });
        poster.getContext('2d')!.drawImage(v, 0, 0, poster.width, poster.height);
        if (!info?.tracks.some((t) => t.kind === 'video' && t.fps)) fps = await measureFps(v);
      } catch {
        /* not playable */
      }
      const dur = info?.duration ?? (v && Number.isFinite(v.duration) ? v.duration : undefined);
      const general: [string, any][] = [
        ['File name', f.name],
        ['File size', `${formatBytes(f.size)} (${f.size.toLocaleString()} bytes)`],
        ['MIME type', f.type || '—'],
        ['Container', info?.format ?? (parseErr ? 'Could not read' : 'Unknown format')],
        ['Duration', dur ? fmtTime(dur, 3) : '—'],
        ['Overall bitrate', dur ? fmtBps((f.size * 8) / dur) : '—'],
        ['Resolution (as shown)', v ? `${v.videoWidth} × ${v.videoHeight}` : '—'],
        ['Plays in this browser', playable ? badge('Yes', 'ok') : badge('No', 'bad')],
      ];
      if (fps) general.push(['Frame rate (measured)', `≈ ${fps.toFixed(2)} fps`]);
      if (info?.created) general.push(['Created', info.created.toLocaleString()]);
      if (info?.modified && info.modified.getTime() !== info.created?.getTime()) general.push(['Modified', info.modified.toLocaleString()]);
      if (info?.location) general.push(['GPS location', info.location]);
      for (const [k, val] of info?.tags ?? []) general.push([k, val]);
      for (const n of info?.notes ?? []) general.push(['Note', n]);
      disposeVideo(v);
      const tracks = (info?.tracks ?? []).map((t, k) =>
        h('div', { class: 'tk-col', style: 'gap:6px' }, h('div', { class: 'tk-label' }, `${t.kind === 'video' ? 'Video' : t.kind === 'audio' ? 'Audio' : t.kind === 'subtitle' ? 'Subtitles' : 'Other'} track ${k + 1}`), kv(trackPairs(t))),
      );
      const text = [...general.map(([k, val]) => `${k}: ${typeof val === 'string' ? val : (val as HTMLElement).textContent}`), ...(info?.tracks ?? []).flatMap((t, k) => [`\n[Track ${k + 1}: ${t.kind}]`, ...trackPairs(t).map(([a, b]) => `${a}: ${b}`)])].join('\n');
      blocks.push(
        panel(
          { title: f.name, actions: [row(copyButton(() => text, 'Copy as text'))] },
          h('div', { class: poster ? 'tk-side' : '', style: poster ? 'grid-template-columns:minmax(0,1fr) minmax(200px,360px)' : '' }, kv(general), poster),
          tracks.length ? h('div', { class: 'tk-grid-2', style: 'margin-top:14px' }, tracks) : h('div', { style: 'margin-top:12px' }, notice(parseErr || 'No track details could be read from this file. The browser information above may still help.', 'info')),
        ),
      );
    }
    return { element: h('div', { class: 'tk-col' }, blocks) };
  },
});
