/**
 * Cutting a video into parts with the ffmpeg engine of _ffmpeg.ts. The file is read from where it is and not copied
 * into memory, and the work can be stopped at any moment.
 */
import { loadFfmpeg } from './_ffmpeg';

const CORE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm';
const DIR = '/clip';
const IN = `${DIR}/in`;

export interface Info {
  duration: number;
  /** Size as people see it, after turning. */
  width: number;
  height: number;
  video: string;
  audio: string;
}
export interface Part {
  start: number;
  end: number;
}

/** Told how far the download is. Kept here, so that somebody who stops and starts again still sees it move. */
let hear: ((part: number) => void) | null = null;

export class Cutter {
  private ff: any = null;
  private log: string[] = [];
  private stopped = false;
  /** Ends the wait for the engine. */
  private quit: (() => void) | null = null;
  private onTime: ((sec: number) => void) | null = null;

  /** Load the engine and look at the file. */
  async open(file: File, onLoad: (part: number) => void): Promise<Info> {
    this.stopped = false;
    hear = onLoad;
    const engine = (async () => {
      const ff = await loadFfmpeg((f) => hear?.(f));
      if (!ff.loaded) {
        // It was stopped before. The files are still in the store of the browser.
        const { toBlobURL } = await import('@ffmpeg/util');
        const [coreURL, wasmURL] = await Promise.all([toBlobURL(`${CORE}/ffmpeg-core.js`, 'text/javascript'), toBlobURL(`${CORE}/ffmpeg-core.wasm`, 'application/wasm')]);
        if (!ff.loaded) await ff.load({ coreURL, wasmURL });
      }
      return ff;
    })();
    engine.catch(() => {});
    try {
      // On a slow line the download takes minutes: "Stop" must not have to wait for it.
      this.ff = await Promise.race([engine, new Promise((_, no) => (this.quit = () => no(new DOMException('Stopped', 'AbortError'))))]);
    } catch (e: any) {
      if (e?.name === 'AbortError' || /WebAssembly/.test(e?.message ?? '')) throw e;
      console.warn(e);
      throw new Error('Could not download the cutting engine. Check your internet connection and try again.');
    } finally {
      this.quit = null;
      hear = null;
    }
    this.check();
    this.ff.on('log', this.onLog);
    this.ff.on('progress', this.onProgress);
    await this.ff.createDir(DIR).catch(() => {});
    await this.ff.unmount(DIR).catch(() => {});
    await this.ff.mount('WORKERFS', { blobs: [{ name: 'in', data: file }] }, DIR);
    await this.ask(['-show_entries', 'stream=codec_type,codec_name,width,height,duration,sample_aspect_ratio:stream_disposition=attached_pic:stream_side_data=rotation:format=duration', '-of', 'json']);
    let j: any = {};
    try {
      j = JSON.parse(await this.text('ask.txt'));
    } catch {
      /* told below */
    }
    const v = (j.streams ?? []).find((s: any) => s.codec_type === 'video' && !s.disposition?.attached_pic);
    const a = (j.streams ?? []).find((s: any) => s.codec_type === 'audio');
    const duration = Number(v?.duration) || Number(j.format?.duration) || 0;
    if (!v) throw new Error('There is no video in this file, or it is damaged.');
    const turn = Math.abs(Number((v.side_data_list ?? []).find((s: any) => s.rotation !== undefined)?.rotation ?? 0)) % 180;
    // Recordings of some cameras have points that are not square: the picture is shown wider than it is stored.
    const [a1, a2] = String(v.sample_aspect_ratio ?? '').split(':').map(Number);
    const wide = a1 > 0 && a2 > 0 ? Math.round((v.width * a1) / a2) : v.width;
    return { duration, width: turn === 90 ? v.height : wide, height: turn === 90 ? wide : v.height, video: v.codec_name ?? '', audio: a?.codec_name ?? '' };
  }

  private onLog = ({ message }: { message: string }) => {
    this.log.push(message);
    if (this.log.length > 60) this.log.shift();
  };
  private onProgress = ({ time }: { time: number }) => {
    if (time >= 0 && Number.isFinite(time)) this.onTime?.(time / 1e6);
  };
  private check() {
    if (this.stopped) throw new DOMException('Stopped', 'AbortError');
  }
  private async ask(args: string[]) {
    this.check();
    await this.ff.deleteFile('ask.txt').catch(() => {});
    await this.ff.ffprobe(['-v', 'error', ...args, IN, '-o', 'ask.txt']);
    this.check();
  }
  private async text(name: string) {
    return new TextDecoder().decode(await this.ff.readFile(name));
  }

  /** Seconds at which the picture is stored whole. Only there a video can be cut without encoding it again. */
  async keyframes(): Promise<number[]> {
    await this.ask(['-select_streams', 'v:0', '-show_entries', 'packet=pts_time,flags:format=start_time', '-of', 'csv=p=0']);
    const lines = (await this.text('ask.txt')).trim().split('\n');
    const zero = Number(lines[lines.length - 1].split(',')[0]) || 0;
    const out = lines.filter((l) => /,K/.test(l)).map((l) => Number(l.split(',')[0]) - zero);
    return out.filter(Number.isFinite).sort((a, b) => a - b);
  }

  private async run(args: string[], onTime: (sec: number) => void) {
    this.check();
    this.log = [];
    this.onTime = onTime;
    try {
      const code = await this.ff.exec(['-hide_banner', '-y', ...args]);
      this.check();
      if (code !== 0) {
        console.warn(this.log.slice(-8).join('\n'));
        if (/memory|allocate/i.test(this.log.slice(-8).join(' '))) throw new Error('out of memory');
        throw new Error('This video could not be cut. It may be damaged, or in a format that the engine does not know.');
      }
    } catch (e: any) {
      if (this.stopped) throw new DOMException('Stopped', 'AbortError');
      // The engine does not work any more after this: the next try gets a new one.
      this.ff.terminate();
      if (/memory|out of bounds|RuntimeError|unreachable|abort/i.test(String(e?.message ?? e))) throw new Error('This device ran out of memory. Choose the smaller picture, or split a shorter video.');
      throw e instanceof Error ? e : new Error(String(e));
    } finally {
      this.onTime = null;
    }
  }
  private async take(name: string): Promise<Blob> {
    const data = await this.ff.readFile(name);
    await this.ff.deleteFile(name).catch(() => {});
    return new Blob([data], { type: 'video/mp4' });
  }

  /** All parts in one go, without encoding the picture again. The cuts have to be on keyframes. */
  async fast(parts: Part[], info: Info, onTime: (sec: number) => void): Promise<Blob[]> {
    const cuts = parts.slice(1).map((p) => (p.start - 0.004).toFixed(3));
    const sound = !info.audio ? [] : /^(aac|mp3)$/.test(info.audio) ? ['-map', '0:a:0', '-c:a', 'copy'] : ['-map', '0:a:0', '-c:a', 'aac', '-b:a', '128k'];
    const tag = info.video === 'hevc' ? ['-tag:v', 'hvc1'] : [];
    const how = parts.length > 1 ? ['-f', 'segment', '-segment_times', cuts.join(','), '-segment_format', 'mp4', '-segment_format_options', 'movflags=+faststart', '-reset_timestamps', '1', 'p%04d.mp4'] : ['-movflags', '+faststart', 'p0000.mp4'];
    await this.run(['-i', IN, '-map', '0:v:0', '-c:v', 'copy', ...tag, ...sound, ...how], onTime);
    const out: Blob[] = [];
    for (let i = 0; i < parts.length; i++) out.push(await this.take(`p${String(i).padStart(4, '0')}.mp4`));
    return out;
  }

  /** One part, encoded again, so that it begins and ends exactly where it should. `badge` is a PNG for the top right corner. */
  async exact(part: Part, last: boolean, size: { w: number; h: number }, sound: boolean, badge: Uint8Array | null, onTime: (sec: number) => void): Promise<Blob> {
    const args = ['-ss', part.start.toFixed(6), '-i', IN];
    if (badge) {
      await this.ff.writeFile('badge.png', badge);
      args.push('-i', 'badge.png');
    }
    // The last part runs to the end of the file, so that no picture is lost to rounding.
    if (!last) args.push('-t', (part.end - part.start).toFixed(6));
    args.push('-filter_complex', `[0:v:0]scale=${size.w}:${size.h},setsar=1${badge ? `[a];[a][1:v]overlay=W-w-${Math.round(size.w * 0.03)}:${Math.round(size.w * 0.03)}` : ''},format=yuv420p[v]`, '-map', '[v]');
    if (sound) args.push('-map', '0:a:0', '-c:a', 'aac', '-b:a', '128k', '-ac', '2');
    // Every picture keeps its own moment. Without this one is shown twice at a seam that falls between two pictures, and
    // videos of phones, whose speed goes up and down, lose some.
    args.push('-vsync', 'vfr', '-enc_time_base', '1:90000');
    args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '23', '-movflags', '+faststart', 'part.mp4');
    await this.run(args, onTime);
    return this.take('part.mp4');
  }

  /** Ends at once what is going on. */
  stop() {
    this.stopped = true;
    this.release();
    this.quit?.();
    this.ff?.terminate?.();
  }
  release() {
    this.ff?.off?.('log', this.onLog);
    this.ff?.off?.('progress', this.onProgress);
    if (!this.stopped) void this.ff?.unmount?.(DIR).catch(() => {});
  }
}

/** Equal parts of `len` seconds; `even` makes all of them the same length, so that the last one is not a leftover. */
export function plan(duration: number, len: number, even: boolean): Part[] {
  // A leftover shorter than a tenth of a second is no part of its own.
  const n = Math.max(1, Math.ceil((duration - 0.1) / len));
  const step = even ? duration / n : len;
  return Array.from({ length: n }, (_, i) => ({ start: i * step, end: i === n - 1 ? duration : (i + 1) * step }));
}

/** The same with cuts on keyframes. No part is longer than `len`, unless there is no keyframe in time (then null). */
export function planOnKeys(duration: number, len: number, even: boolean, keys: number[]): Part[] | null {
  const n = Math.max(1, Math.ceil((duration - 0.1) / len));
  const step = even ? duration / n : len;
  const cuts = [0];
  while (duration - cuts[cuts.length - 1] > len + 0.1) {
    const at = cuts[cuts.length - 1];
    const goal = Math.min(at + len, even ? at + step + 0.35 * (len - step) : at + len);
    let best = -1;
    for (const k of keys) {
      if (k <= at + 0.5) continue;
      if (k <= goal + 0.02) best = k;
      else if (best < 0 && k <= at + len + 0.02) best = k;
      else break;
    }
    if (best < 0) return null;
    cuts.push(best);
  }
  return cuts.map((c, i) => ({ start: c, end: cuts[i + 1] ?? duration }));
}
