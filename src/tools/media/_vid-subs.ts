/** "vid" pack: SRT / WebVTT parsing and writing. */
export interface Cue {
  start: number;
  end: number;
  text: string;
  /** Raw WebVTT cue settings, e.g. "line:0 align:start". */
  settings?: string;
}

const TIME = String.raw`(?:(\d{1,3}):)?(\d{1,2}):(\d{1,2})(?:[.,](\d{1,3}))?`;
const ARROW = new RegExp(String.raw`^\s*${TIME}\s*-{1,2}>\s*${TIME}(.*)$`);

const toSec = (hh?: string, m?: string, s?: string, ms?: string) => Number(hh ?? 0) * 3600 + Number(m) * 60 + Number(s) + (ms ? Number(ms.padEnd(3, '0')) / 1000 : 0);

/** Decode a subtitle file: UTF-8, UTF-16 (BOM) or Windows-1252 as a fallback. */
export async function readSubtitleFile(f: Blob): Promise<string> {
  const b = new Uint8Array(await f.arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(b);
  } catch {
    return new TextDecoder('windows-1252').decode(b);
  }
}

/** Keep real WebVTT settings only (SRT files may carry "X1:… Y1:…" coordinates here). */
const cueSettings = (s = '') =>
  s
    .trim()
    .split(/\s+/)
    .filter((x) => /^(vertical|line|position|size|align|region):\S+$/.test(x))
    .join(' ') || undefined;

export const isVtt = (s: string) => /^\uFEFF?WEBVTT/.test(s.trimStart());

export function parseSubtitles(input: string): Cue[] {
  const lines = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
  const vtt = isVtt(input);
  const cues: Cue[] = [];
  for (let i = 0; i < lines.length; i++) {
    const m = ARROW.exec(lines[i]);
    if (!m) continue;
    const start = toSec(m[1], m[2], m[3], m[4]);
    const end = toSec(m[5], m[6], m[7], m[8]);
    const text: string[] = [];
    let j = i + 1;
    for (; j < lines.length; j++) {
      if (ARROW.test(lines[j])) {
        // Missing blank line between cues: drop the counter that belongs to the next cue.
        if (text.length && /^\d+\s*$/.test(text[text.length - 1])) text.pop();
        break;
      }
      if (!lines[j].trim()) {
        // Only a truly empty line ends a WebVTT cue. Automatic captions often contain lines with one space.
        if (lines[j] && (vtt || !text.length)) continue;
        break;
      }
      text.push(lines[j].trimEnd());
    }
    cues.push({ start, end, text: text.join('\n'), settings: cueSettings(m[9]) });
    i = j - 1;
  }
  return cues;
}

export function requireCues(input: string): Cue[] {
  const c = parseSubtitles(input);
  if (!c.length) throw new Error('No subtitles found. Each cue needs a time line such as 00:00:01,000 --> 00:00:03,500.');
  return c;
}

export function fmtStamp(sec: number, sep: ',' | '.' = ',') {
  const ms = Math.max(0, Math.round(sec * 1000));
  const p = (n: number, l = 2) => String(n).padStart(l, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)}${sep}${p(ms % 1000, 3)}`;
}

/** A blank line would end the cue, so it cannot be part of the text. */
const noBlankLines = (s: string) => s.split('\n').filter((l) => l.trim()).join('\n');

/** Everything in front of the first cue of a WebVTT file: header text, STYLE, REGION and NOTE blocks. */
export function vttHeader(input: string): string {
  const lines = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trimStart().split('\n');
  let end = lines.findIndex((l) => ARROW.test(l));
  if (end > 0 && lines[end - 1].trim()) end--; // cue identifier
  return lines.slice(0, Math.max(1, end)).join('\n').trimEnd();
}

/** Remove markup: <i>, <c.color>, <00:00:01.000>, {\an8}. */
export const plainText = (s: string) =>
  s
    .replace(/\{\\[^}]*\}/g, '')
    .replace(/<\/?[a-zA-Z][^>]*>|<\d[\d:.]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

export function toSrt(cues: Cue[]): string {
  return (
    cues
      .map((c, i) => {
        // SRT players understand <b>, <i>, <u> and <font>; drop the WebVTT-only tags.
        const t = noBlankLines(c.text).replace(/<([biu])[.\s][^>]*>/gi, '<$1>').replace(/<\/?(?!\/?(?:b|i|u|font)\b)[a-zA-Z][^>]*>|<\d[\d:.]*>/gi, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
        return `${i + 1}\n${fmtStamp(c.start)} --> ${fmtStamp(c.end)}\n${t}`;
      })
      .join('\n\n') + '\n'
  );
}

export function toVtt(cues: Cue[], numbers = false, header = 'WEBVTT'): string {
  return (
    header +
    '\n\n' +
    cues
      .map((c, i) => {
        const t = noBlankLines(c.text)
          .replace(/\{\\[^}]*\}/g, '')
          .replace(/<\/?font[^>]*>/gi, '')
          .replace(/&(?!amp;|lt;|gt;|nbsp;|lrm;|rlm;|#)/g, '&amp;')
          // A "<" that does not open a WebVTT tag would hide the text after it.
          .replace(/<(?!\/?(?:b|i|u|c|v|lang|ruby|rt)[\s.>]|\d[\d:.]*>)/g, '&lt;');
        return `${numbers ? i + 1 + '\n' : ''}${fmtStamp(c.start, '.')} --> ${fmtStamp(c.end, '.')}${c.settings ? ' ' + c.settings : ''}\n${t}`;
      })
      .join('\n\n') +
    '\n'
  );
}

export const cueAt = (cues: Cue[], t: number) => cues.filter((c) => t >= c.start && t < c.end);

export const SAMPLE_SRT = `1
00:00:01,000 --> 00:00:03,500
Welcome to the channel!

2
00:00:04,000 --> 00:00:07,200
Today we are making <i>fresh lemonade</i>
with only three ingredients.

3
00:00:07,800 --> 00:00:10,000
Let's get started.
`;
export const SAMPLE_VTT = `WEBVTT

NOTE Example captions

intro
00:01.000 --> 00:03.500 align:center
Welcome to the channel!

00:04.000 --> 00:07.200
<v Asha>Today we are making <i>fresh lemonade</i>
with only three ingredients.

00:07.800 --> 00:10.000
Let's get started.
`;
