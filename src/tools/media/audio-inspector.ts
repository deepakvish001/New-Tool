/**
 * Audio File Inspector: container/codec details, tags, cover art, levels and waveform.
 */
import { fileTool } from '../../lib/factories';
import { h, panel, kv, statGrid, row, button, notice, copyButton, downloadBlob, formatBytes, baseName, type Stat } from '../../lib/ui';
import { AUDIO_ACCEPT, BufferPlayer, channelsOf, dB, decodeAudioFile, describeChannels, fmtDb, fmtTime, hasWebAudio, peakOf, rmsOf } from './_audio';
import { integratedLoudness } from './_dsp';
import { probeAudio } from './_tags';
import { Waveform } from './_wave';
import { playButton } from './_audio-ui';
import { ensureStyle } from './_style';

function silenceAt(b: AudioBuffer, fromEnd: boolean): number {
  const thr = Math.pow(10, -60 / 20);
  const chans = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i));
  const n = b.length;
  for (let k = 0; k < n; k++) {
    const i = fromEnd ? n - 1 - k : k;
    for (const c of chans) if (Math.abs(c[i]) > thr) return k / b.sampleRate;
  }
  return b.duration;
}

export default fileTool({
  accept: AUDIO_ACCEPT,
  multiple: true,
  auto: true,
  label: 'Drop audio files to inspect',
  hint: 'MP3, WAV, FLAC, M4A, OGG, Opus, AIFF, WebM… · Read on your device, never uploaded',
  run: async (files, _o, api) => {
    ensureStyle();
    const blocks: HTMLElement[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      api.progress(i / files.length, `Reading ${f.name}…`);
      let meta;
      try {
        meta = await probeAudio(f);
      } catch (e) {
        meta = { container: 'Unknown', tags: [] as [string, string][], notes: [String(e)] } as any;
      }
      let buf: AudioBuffer | null = null;
      let decodeErr = '';
      if (hasWebAudio()) {
        try {
          buf = await decodeAudioFile(f, f.name);
        } catch (e: any) {
          decodeErr = e?.message ?? String(e);
        }
      }
      const fmtPairs: [string, string][] = [
        ['File name', f.name],
        ['File size', `${formatBytes(f.size)} (${f.size.toLocaleString()} bytes)`],
        ['MIME type', f.type || '—'],
        ['Container', meta.container],
        ['Codec', meta.codec ?? '—'],
        ['Duration', meta.duration ? fmtTime(meta.duration, 3) : buf ? fmtTime(buf.duration, 3) : '—'],
        ['Sample rate', meta.sampleRate ? `${meta.sampleRate.toLocaleString()} Hz` : buf ? `${buf.sampleRate.toLocaleString()} Hz (decoded)` : '—'],
        ['Channels', meta.channels ? describeChannels(meta.channels) : buf ? describeChannels(buf.numberOfChannels) : '—'],
        ['Bit depth', meta.bitDepth ? `${meta.bitDepth}-bit` : '—'],
        ['Bitrate', meta.bitrate ? `${Math.round(meta.bitrate / 1000).toLocaleString()} kbps${meta.bitrateMode ? ' · ' + meta.bitrateMode : ''}` : buf ? `≈ ${Math.round((f.size * 8) / buf.duration / 1000)} kbps (whole file, estimated)` : '—'],
      ];
      if (meta.encoder) fmtPairs.push(['Encoder', meta.encoder]);
      for (const n of meta.notes) fmtPairs.push(['Note', n]);
      const parts: (HTMLElement | null)[] = [];
      const coverEl = meta.cover
        ? (() => {
            const url = URL.createObjectURL(meta.cover);
            api.signal.addEventListener('abort', () => URL.revokeObjectURL(url));
            return h(
              'div',
              { class: 'tk-col', style: 'align-items:flex-start' },
              h('img', { src: url, alt: 'Cover art', style: 'width:180px;max-width:100%;border-radius:12px;border:1px solid var(--border)' }),
              button('Save cover', { size: 'sm', icon: 'download', onClick: () => downloadBlob(meta.cover!, `${baseName(f.name)}-cover.${meta.cover!.type.includes('png') ? 'png' : 'jpg'}`) }),
            );
          })()
        : null;
      parts.push(h('div', { class: coverEl ? 'tk-side' : '', style: coverEl ? 'grid-template-columns:minmax(0,1fr) auto' : '' }, kv(fmtPairs), coverEl));
      if (buf) {
        const ch = channelsOf(buf);
        const lufs = integratedLoudness(ch, buf.sampleRate);
        let clipped = 0;
        let dc = 0;
        for (const c of ch) {
          let s = 0;
          for (let k = 0; k < c.length; k++) {
            if (c[k] >= 0.9999 || c[k] <= -0.9999) clipped++;
            s += c[k];
          }
          dc += s / c.length / ch.length;
        }
        const stats: Stat[] = [
          { label: 'Peak level', value: fmtDb(dB(peakOf(ch))) },
          { label: 'RMS level', value: fmtDb(dB(rmsOf(ch))) },
          { label: 'Loudness', value: Number.isFinite(lufs) ? `${lufs.toFixed(1)} LUFS` : '—' },
          { label: 'Clipped samples', value: clipped.toLocaleString() },
          { label: 'Silence at start', value: fmtTime(silenceAt(buf, false)) },
          { label: 'Silence at end', value: fmtTime(silenceAt(buf, true)) },
          { label: 'DC offset', value: `${(dc * 100).toFixed(3)}%` },
        ];
        const player = new BufferPlayer(api.signal);
        player.setBuffer(buf);
        const wave = new Waveform({ height: 100, zoomable: true, split: buf.numberOfChannels === 2, signal: api.signal, onSeek: (t) => player.seek(t) });
        player.onTime = (t) => wave.setPlayhead(t);
        wave.setBuffer(buf);
        parts.push(h('div', { style: 'margin-top:12px' }, statGrid(stats)));
        parts.push(h('div', { style: 'margin-top:12px' }, wave.el, h('div', { style: 'margin-top:8px' }, row(playButton(player, { label: 'Play' })))));
      } else if (decodeErr) parts.push(h('div', { style: 'margin-top:12px' }, notice(decodeErr, 'warn')));
      if (meta.tags.length) {
        const text = meta.tags.map(([k, v]: [string, string]) => `${k}: ${v}`).join('\n');
        parts.push(h('div', { style: 'margin-top:12px' }, h('div', { class: 'tk-panel-title' }, h('span', null, 'Tags'), row(copyButton(() => text, 'Copy tags'))), kv(meta.tags)));
      } else parts.push(h('div', { class: 'tk-hint', style: 'margin-top:12px' }, 'No tags (title, artist…) found in this file.'));
      blocks.push(panel(`${f.name}`, ...parts));
    }
    return { element: h('div', { class: 'tk-col' }, blocks) };
  },
});
