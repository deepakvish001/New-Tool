/**
 * Batch audio conversion: Audio Converter, Audio to MP3, Video to MP3.
 */
import type { ToolMount } from '../types';
import { fileTool, type OptionSpec } from '../../lib/factories';
import { h, notice, formatBytes, baseName } from '../../lib/ui';
import {
  AUDIO_ACCEPT,
  VIDEO_ACCEPT,
  canEncodeOpus,
  decodeAudioFile,
  encodeMp3,
  encodeOpus,
  encodeWav,
  fmtTime,
  hasWebAudio,
  resampleBuffer,
  toChannels,
} from './_audio';
import { runFfmpeg, ffmpegNotice } from './_ffmpeg';

type Fmt = 'mp3' | 'wav' | 'opus' | 'm4a' | 'flac' | 'ogg';
const FF: Record<string, { ext: string; args: string[]; mime: string }> = {
  m4a: { ext: 'm4a', args: ['-c:a', 'aac'], mime: 'audio/mp4' },
  flac: { ext: 'flac', args: ['-c:a', 'flac'], mime: 'audio/flac' },
  ogg: { ext: 'ogg', args: ['-c:a', 'libvorbis'], mime: 'audio/ogg' },
};

interface ConvCfg {
  accept: string;
  label: string;
  hint: string;
  formats: Fmt[];
  advanced: boolean;
  intro?: HTMLElement;
}

function converter(cfg: ConvCfg): ToolMount {
  const options: OptionSpec[] = [];
  if (cfg.formats.length > 1)
    options.push({
      key: 'format',
      label: 'Convert to',
      type: 'select',
      default: 'mp3',
      options: [
        { value: 'mp3', label: 'MP3' },
        { value: 'wav', label: 'WAV (lossless)' },
        { value: 'opus', label: 'Opus (.opus, modern browsers)' },
        { value: 'm4a', label: 'M4A / AAC (ffmpeg engine)', group: 'More formats (downloads ffmpeg, ~31 MB once)' },
        { value: 'flac', label: 'FLAC (ffmpeg engine)', group: 'More formats (downloads ffmpeg, ~31 MB once)' },
        { value: 'ogg', label: 'OGG Vorbis (ffmpeg engine)', group: 'More formats (downloads ffmpeg, ~31 MB once)' },
      ].filter((o) => cfg.formats.includes(o.value as Fmt)),
    });
  options.push(
    {
      key: 'kbps',
      label: 'Bitrate',
      type: 'select',
      default: '192',
      options: ['64', '96', '128', '160', '192', '256', '320'].map((k) => ({ value: k, label: `${k} kbps` })),
      showIf: (v) => cfg.formats.length === 1 || ['mp3', 'opus', 'm4a', 'ogg'].includes(v.format),
    },
    {
      key: 'depth',
      label: 'Bit depth',
      type: 'select',
      default: '16',
      options: [
        { value: '16', label: '16-bit' },
        { value: '24', label: '24-bit' },
        { value: '32', label: '32-bit float' },
      ],
      showIf: (v) => v.format === 'wav',
    },
    {
      key: 'rate',
      label: 'Sample rate',
      type: 'select',
      default: 'keep',
      options: [
        { value: 'keep', label: 'Keep original' },
        { value: '8000', label: '8 kHz (phone)' },
        { value: '16000', label: '16 kHz (speech)' },
        { value: '22050', label: '22.05 kHz' },
        { value: '32000', label: '32 kHz' },
        { value: '44100', label: '44.1 kHz (CD)' },
        { value: '48000', label: '48 kHz (video)' },
        { value: '96000', label: '96 kHz' },
      ],
    },
    {
      key: 'channels',
      label: 'Channels',
      type: 'select',
      default: 'keep',
      options: [
        { value: 'keep', label: 'Keep original' },
        { value: '1', label: 'Mono' },
        { value: '2', label: 'Stereo' },
      ],
    },
  );
  return fileTool({
    accept: cfg.accept,
    multiple: true,
    label: cfg.label,
    hint: cfg.hint,
    runLabel: 'Convert',
    options,
    intro: cfg.intro,
    run: async (files, o, api) => {
      if (!hasWebAudio()) throw new Error('Your browser does not support the Web Audio API, which this tool needs.');
      const fmt: Fmt = cfg.formats.length === 1 ? cfg.formats[0] : o.format;
      if (fmt === 'opus' && !(await canEncodeOpus())) throw new Error('Your browser cannot encode Opus (it needs the WebCodecs API, available in Chrome, Edge and Firefox). Choose MP3 or WAV instead.');
      const kbps = Number(o.kbps) || 192;
      const out: { name: string; blob: Blob }[] = [];
      const failed: string[] = [];
      let inBytes = 0;
      let outBytes = 0;
      let seconds = 0;
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const part = (x: number, label: string) => api.progress((i + x) / files.length, `${files.length > 1 ? `${i + 1}/${files.length} · ` : ''}${label} ${f.name}`);
        try {
          part(0, 'Decoding');
          let b = await decodeAudioFile(f, f.name);
          if (api.signal.aborted) return;
          if (o.channels !== 'keep') b = toChannels(b, Number(o.channels) as 1 | 2);
          if (o.rate !== 'keep') b = await resampleBuffer(b, Number(o.rate));
          let blob: Blob;
          let ext: string;
          if (fmt === 'mp3') {
            blob = await encodeMp3(b, kbps, { onProgress: (x) => part(0.1 + x * 0.9, 'Encoding'), signal: api.signal });
            ext = 'mp3';
          } else if (fmt === 'opus') {
            blob = await encodeOpus(b, Math.min(256, kbps), { onProgress: (x) => part(0.1 + x * 0.9, 'Encoding'), signal: api.signal });
            ext = 'opus';
          } else if (fmt === 'wav') {
            blob = encodeWav(b, Number(o.depth) as 16 | 24 | 32);
            ext = 'wav';
          } else {
            const spec = FF[fmt];
            const args = ['-i', 'in.wav', ...spec.args];
            if (fmt !== 'flac') args.push('-b:a', `${kbps}k`);
            args.push('out.' + spec.ext);
            const r = await runFfmpeg({
              input: { name: 'in.wav', data: encodeWav(b, fmt === 'flac' ? 24 : 16) },
              args,
              output: 'out.' + spec.ext,
              mime: spec.mime,
              throwOnError: true,
              signal: api.signal,
              onLabel: (t) => api.progress(null, `${t} (${f.name})`),
            });
            if (!r) throw new Error('ffmpeg failed');
            blob = r;
            ext = spec.ext;
          }
          out.push({ name: `${baseName(f.name)}.${ext}`, blob });
          inBytes += f.size;
          outBytes += blob.size;
          seconds += b.duration;
        } catch (e: any) {
          if (e?.name === 'AbortError') return;
          failed.push(`${f.name}: ${e?.message ?? e}`);
        }
      }
      if (!out.length) throw new Error(failed.join('\n'));
      return {
        files: out,
        zipName: 'converted-audio.zip',
        stats: [
          { label: 'Files', value: `${out.length} of ${files.length}` },
          { label: 'Total length', value: fmtTime(seconds, 1) },
          { label: 'Size', value: `${formatBytes(inBytes)} → ${formatBytes(outBytes)}` },
        ],
        element: failed.length ? notice(h('div', null, 'Some files could not be converted:', h('ul', null, failed.map((x) => h('li', null, x)))), 'warn') : undefined,
      };
    },
  });
}

const map: Record<string, ToolMount> = {
  'audio-converter': converter({
    accept: AUDIO_ACCEPT + ',' + VIDEO_ACCEPT,
    label: 'Drop audio files here or click to choose',
    hint: 'MP3, WAV, M4A, AAC, OGG, Opus, FLAC, WebM, AIFF (and videos) · Converted on your device',
    formats: ['mp3', 'wav', 'opus', 'm4a', 'flac', 'ogg'],
    advanced: true,
    intro: h('div', null, ffmpegNotice()),
  }),
  'audio-to-mp3': converter({
    accept: AUDIO_ACCEPT,
    label: 'Drop audio files here or click to choose',
    hint: 'WAV, M4A, AAC, OGG, Opus, FLAC, WebM, AIFF · Many files at once · Never uploaded',
    formats: ['mp3'],
    advanced: false,
  }),
  'video-to-mp3': converter({
    accept: VIDEO_ACCEPT,
    label: 'Drop video files here or click to choose',
    hint: 'MP4, WebM, MOV, MKV · The soundtrack is extracted on your device',
    formats: ['mp3'],
    advanced: false,
  }),
};
export default map;
