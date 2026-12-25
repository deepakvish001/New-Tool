/** Subtitle text tools: SRT to VTT, VTT to SRT, time shift, plain text, and the subtitle editor. */
import { textTool } from '../../lib/factories';
import { h, stack, panel, row, button, input, notice, dropzone, setChildren, textarea, baseName, downloadText, statGrid, toast, pickFiles } from '../../lib/ui';
import { AUDIO_OR_VIDEO_ACCEPT, fmtTime, parseTime } from './_audio';
import { ensureStyle } from './_style';
import { SAMPLE_SRT, SAMPLE_VTT, cueAt, fmtStamp, isVtt, vttHeader, parseSubtitles, plainText, readSubtitleFile, requireCues, toSrt, toVtt, type Cue } from './_vid-subs';
import type { ToolMount } from '../types';

const ACCEPT = '.srt,.vtt,.txt,text/vtt,application/x-subrip,text/plain';
const cueStats = (inp: string) => {
  const c = parseSubtitles(inp);
  if (!c.length) return [];
  return [
    { label: 'Subtitles', value: c.length },
    { label: 'First', value: fmtStamp(Math.min(...c.map((x) => x.start)), '.') },
    { label: 'Last ends', value: fmtStamp(c.reduce((a, x) => Math.max(a, x.end), 0), '.') },
  ];
};

const srtToVtt = textTool({
  sample: SAMPLE_SRT,
  initial: SAMPLE_SRT,
  mono: true,
  acceptFile: ACCEPT,
  inputLabel: 'SRT subtitles',
  outputLabel: 'WebVTT',
  rows: 16,
  placeholder: 'Paste SRT subtitles or open an .srt file',
  downloadName: 'subtitles.vtt',
  downloadMime: 'text/vtt;charset=utf-8',
  options: [{ key: 'numbers', label: 'Keep cue numbers', type: 'checkbox', default: false }],
  transform: (s, o) => (s.trim() ? toVtt(requireCues(s), o.numbers) : ''),
  stats: cueStats,
});

const vttToSrt = textTool({
  sample: SAMPLE_VTT,
  initial: SAMPLE_VTT,
  mono: true,
  acceptFile: ACCEPT,
  inputLabel: 'WebVTT captions',
  outputLabel: 'SRT',
  rows: 16,
  placeholder: 'Paste WebVTT captions or open a .vtt file',
  downloadName: 'subtitles.srt',
  downloadMime: 'application/x-subrip;charset=utf-8',
  options: [{ key: 'strip', label: 'Remove all formatting tags (<i>, <b>…)', type: 'checkbox', default: false }],
  transform: (s, o) => {
    if (!s.trim()) return '';
    const c = requireCues(s);
    return toSrt(o.strip ? c.map((x) => ({ ...x, text: plainText(x.text).replace(/&/g, '&amp;').replace(/</g, '&lt;') })) : c);
  },
  stats: cueStats,
});

let shiftedVtt = false;
const shifter = textTool({
  sample: SAMPLE_SRT,
  initial: SAMPLE_SRT,
  mono: true,
  acceptFile: ACCEPT,
  inputLabel: 'Subtitles (SRT or VTT)',
  outputLabel: 'Shifted subtitles',
  rows: 16,
  downloadName: () => (shiftedVtt ? 'subtitles-shifted.vtt' : 'subtitles-shifted.srt'),
  options: [
    { key: 'mode', label: 'Adjust', type: 'segmented', default: 'shift', options: [{ value: 'shift', label: 'Shift all' }, { value: 'fps', label: 'Fix frame rate' }, { value: 'two', label: 'Match two points' }] },
    { key: 'by', label: 'Shift by (seconds)', type: 'number', default: 1.5, step: 0.1, hint: 'Positive = later, negative = earlier.', showIf: (v) => v.mode === 'shift' },
    { key: 'after', label: 'Only subtitles after', type: 'text', placeholder: '0:00', hint: 'Optional, e.g. 12:30', width: 'sm', showIf: (v) => v.mode === 'shift' },
    { key: 'a', label: 'Subtitle frame rate', type: 'select', default: '25', options: ['23.976', '24', '25', '29.97', '30'], showIf: (v) => v.mode === 'fps' },
    { key: 'b', label: 'Video frame rate', type: 'select', default: '23.976', options: ['23.976', '24', '25', '29.97', '30'], showIf: (v) => v.mode === 'fps' },
    { key: 't1', label: 'First subtitle should start at', type: 'text', default: '0:02', width: 'sm', showIf: (v) => v.mode === 'two' },
    { key: 't2', label: 'Last subtitle should start at', type: 'text', default: '0:10', width: 'sm', showIf: (v) => v.mode === 'two' },
  ],
  transform(s, o) {
    if (!s.trim()) return '';
    const cues = requireCues(s);
    let map: (t: number) => number;
    let from = -1;
    if (o.mode === 'shift') {
      if (!Number.isFinite(o.by)) throw new Error('Enter the number of seconds to shift by.');
      if (String(o.after ?? '').trim()) {
        from = parseTime(String(o.after));
        if (!Number.isFinite(from)) throw new Error('Write the time as 12:30 or 1:05:20.');
      }
      map = (t) => t + o.by;
    } else if (o.mode === 'fps') {
      const r = Number(o.a) / Number(o.b);
      map = (t) => t * r;
    } else {
      const t1 = parseTime(String(o.t1));
      const t2 = parseTime(String(o.t2));
      if (!Number.isFinite(t1) || !Number.isFinite(t2)) throw new Error('Write both times as 0:02 or 1:05:20.5.');
      const a = cues[0].start;
      const b = cues[cues.length - 1].start;
      if (b <= a) throw new Error('Matching two points needs at least two subtitles with different start times.');
      if (t2 <= t1) throw new Error('The last subtitle must start after the first one.');
      const k = (t2 - t1) / (b - a);
      map = (t) => t1 + (t - a) * k;
    }
    const out = cues
      .map((c) => (c.start >= from ? { ...c, start: map(c.start), end: map(c.end) } : c))
      // Cues that end before 0 can never be shown.
      .filter((c) => c.end > 0)
      .map((c) => ({ ...c, start: Math.max(0, c.start) }));
    if (!out.length) throw new Error('Every subtitle would end before the video starts. Use a smaller shift.');
    shiftedVtt = isVtt(s);
    return shiftedVtt ? toVtt(out, false, vttHeader(s)) : toSrt(out);
  },
  stats: (_i, out) => cueStats(out),
});

const toText = textTool({
  sample: SAMPLE_SRT,
  initial: SAMPLE_SRT,
  mono: true,
  acceptFile: ACCEPT,
  inputLabel: 'Subtitles (SRT or VTT)',
  outputLabel: 'Transcript',
  rows: 16,
  downloadName: 'transcript.txt',
  options: [
    { key: 'layout', label: 'Layout', type: 'segmented', default: 'para', options: [{ value: 'para', label: 'Paragraphs' }, { value: 'lines', label: 'One line per subtitle' }] },
    { key: 'gap', label: 'New paragraph after a pause of', type: 'range', min: 0.5, max: 10, step: 0.5, default: 2, unit: ' s', showIf: (v) => v.layout === 'para' },
    { key: 'times', label: 'Add timestamps', type: 'checkbox', default: false },
    { key: 'sounds', label: 'Remove sound descriptions like [music] or (laughs)', type: 'checkbox', default: false },
    { key: 'dupes', label: 'Remove repeated lines (automatic captions)', type: 'checkbox', default: true },
  ],
  transform(s, o) {
    if (!s.trim()) return '';
    const cues = requireCues(s).sort((a, b) => a.start - b.start);
    const items: { start: number; end: number; text: string }[] = [];
    let lastLine = '';
    for (const c of cues) {
      const lines = plainText(c.text)
        .split('\n')
        .map((l) => (o.sounds ? l.replace(/\[[^\]]*\]|\([^)]*\)|♪/g, '') : l).replace(/\s+/g, ' ').trim())
        .filter(Boolean)
        .filter((l) => {
          if (o.dupes && l === lastLine) return false;
          lastLine = l;
          return true;
        });
      if (lines.length) items.push({ start: c.start, end: c.end, text: lines.join(' ') });
    }
    const stamp = (t: number) => (o.times ? `[${fmtTime(Math.floor(t + 1e-6), 0)}] ` : '');
    if (o.layout === 'lines') return items.map((i) => stamp(i.start) + i.text).join('\n');
    const paras: string[] = [];
    let cur = '';
    let end = 0;
    for (const i of items) {
      if (cur && i.start - end > o.gap) {
        paras.push(cur);
        cur = '';
      }
      cur = cur ? `${cur} ${i.text}` : stamp(i.start) + i.text;
      end = i.end;
    }
    if (cur) paras.push(cur);
    return paras.join('\n\n');
  },
  stats: (_i, out) => [
    { label: 'Words', value: (out.match(/\S+/g) ?? []).length },
    { label: 'Characters', value: out.length },
  ],
});

// ---------------------------------------------------------------------------
// Editor
// ---------------------------------------------------------------------------
const editor: ToolMount = (root, ctx) => {
  ensureStyle();
  let cues: Cue[] = parseSubtitles(SAMPLE_SRT);
  let name = 'subtitles';
  let selected = 0;
  let url = '';
  const undo: Cue[][] = [];
  const snapshot = () => {
    undo.push(cues.map((c) => ({ ...c })));
    if (undo.length > 100) undo.shift();
  };

  const video = h('video', { controls: true, playsInline: true, class: 'mx-video', hidden: true }) as HTMLVideoElement;
  const caption = h('div', {
    style: 'position:absolute;left:4%;right:4%;bottom:14%;text-align:center;color:#fff;font:700 clamp(14px,2.6vw,24px)/1.3 var(--font);text-shadow:0 0 4px #000,0 0 4px #000,0 2px 6px #000;white-space:pre-line;pointer-events:none',
  });
  const stage = h('div', { class: 'mx-stage', hidden: true }, video, caption);
  const vDrop = dropzone({
    accept: AUDIO_OR_VIDEO_ACCEPT,
    label: 'Open the video to preview (optional)',
    hint: 'It stays on your device',
    compact: true,
    paste: false,
    onFiles: (f) => {
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(f[0]);
      video.src = url;
      video.hidden = false;
      stage.hidden = false;
      sync();
    },
  });
  video.addEventListener('error', () => {
    if (video.src) toast('Your browser cannot play this video. Try MP4 (H.264) or WebM.', 'error', 4000);
  });
  ctx.signal.addEventListener('abort', () => url && URL.revokeObjectURL(url));

  const list = h('div', { class: 'mx-list', style: 'max-height:62vh;overflow:auto;padding:2px' });
  const stats = statGrid();
  const issuesEl = h('div', { class: 'tk-col', style: 'gap:6px;margin-top:10px' });
  let rows: HTMLElement[] = [];

  function sync() {
    const t = video.currentTime || 0;
    const now = cueAt(cues, t);
    caption.textContent = now.map((c) => plainText(c.text)).join('\n');
    rows.forEach((r, i) => (r.style.borderColor = now.includes(cues[i]) ? 'var(--accent)' : i === selected ? 'var(--border-strong)' : 'var(--border)'));
  }
  video.addEventListener('timeupdate', sync);
  video.addEventListener('seeked', sync);

  function check() {
    const issues: string[] = [];
    cues.forEach((c, i) => {
      const nx = cues[i + 1];
      const len = plainText(c.text).replace(/\s+/g, ' ').length;
      if (c.end <= c.start) issues.push(`#${i + 1} ends before it starts.`);
      else if (len / (c.end - c.start) > 21) issues.push(`#${i + 1} may be too fast to read (${Math.round(len / (c.end - c.start))} characters per second).`);
      if (nx && c.end > nx.start + 0.001) issues.push(`#${i + 1} overlaps #${i + 2}.`);
      if (!c.text.trim()) issues.push(`#${i + 1} has no text.`);
    });
    stats.update([
      { label: 'Subtitles', value: cues.length },
      { label: 'Ends at', value: cues.length ? fmtStamp(cues.reduce((a, c) => Math.max(a, c.end), 0), '.') : '—' },
      { label: 'Words', value: cues.reduce((a, c) => a + (plainText(c.text).match(/\S+/g) ?? []).length, 0) },
      { label: 'Warnings', value: issues.length },
    ]);
    setChildren(issuesEl, issues.length ? notice(issues.slice(0, 6).join(' ') + (issues.length > 6 ? ` And ${issues.length - 6} more.` : ''), 'warn') : null);
  }

  function render() {
    rows = cues.map((c, i) => {
      const time = (key: 'start' | 'end') => {
        const el = input({
          mono: true,
          value: fmtStamp(c[key], '.'),
          attrs: { 'aria-label': `${key === 'start' ? 'Start' : 'End'} of subtitle ${i + 1}`, style: 'width:128px' },
          onChange: (v) => {
            const t = parseTime(v);
            if (!Number.isFinite(t)) {
              el.value = fmtStamp(c[key], '.');
              return toast('Write the time as 00:01:05.250', 'error');
            }
            snapshot();
            c[key] = t;
            el.value = fmtStamp(t, '.');
            if (key === 'start') resort(c);
            check();
            sync();
          },
        });
        return el;
      };
      const set = (key: 'start' | 'end') =>
        button(key === 'start' ? 'Set in' : 'Set out', {
          size: 'sm',
          variant: 'ghost',
          title: `Use the current video time as the ${key}`,
          onClick: () => {
            if (stage.hidden) return toast('Open the video first', 'error');
            snapshot();
            c[key] = Math.round(video.currentTime * 1000) / 1000;
            if (key === 'start' && c.end <= c.start) c.end = c.start + 2;
            if (key === 'start') resort(c);
            else render();
          },
        });
      const ta = textarea({ rows: Math.min(4, Math.max(2, c.text.split('\n').length)), value: c.text, attrs: { 'aria-label': `Text of subtitle ${i + 1}` } });
      let edited = false;
      ta.addEventListener('focus', () => {
        edited = false;
        selected = i;
        sync();
      });
      ta.addEventListener('input', () => {
        if (!edited) snapshot(); // one undo step per visit to the field
        edited = true;
        c.text = ta.value.replace(/\n{2,}/g, '\n');
        check();
        sync();
      });
      return h(
        'div',
        { class: 'mx-li', style: 'flex-direction:column;align-items:stretch;gap:8px' },
        h(
          'div',
          { class: 'tk-row', style: 'gap:6px;flex-wrap:wrap' },
          button(String(i + 1), { size: 'sm', title: 'Jump the video to this subtitle', onClick: () => { selected = i; if (!stage.hidden) video.currentTime = c.start + 0.01; sync(); } }),
          time('start'),
          h('span', { class: 'mx-sub' }, 'to'),
          time('end'),
          set('start'),
          set('end'),
        ),
        ta,
        h(
          'div',
          { class: 'tk-row', style: 'gap:6px;flex-wrap:wrap' },
          button('Add after', { size: 'sm', variant: 'ghost', icon: 'plus', onClick: () => add(i) }),
          button('Split', { size: 'sm', variant: 'ghost', icon: 'scissors', onClick: () => split(i) }),
          i < cues.length - 1 ? button('Merge with next', { size: 'sm', variant: 'ghost', icon: 'link', onClick: () => merge(i) }) : null,
          button('Delete', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => { snapshot(); cues.splice(i, 1); render(); } }),
        ),
      );
    });
    setChildren(list, rows.length ? rows : notice('No subtitles yet. Click "Add subtitle" to write the first one.', 'info'));
    check();
    sync();
  }
  function resort(c: Cue) {
    cues.sort((a, b) => a.start - b.start);
    selected = cues.indexOf(c);
    render();
  }
  function add(after: number) {
    snapshot();
    const p = cues[after];
    const nx = cues[after + 1];
    const start = !stage.hidden && after === cues.length - 1 && video.currentTime > (p?.end ?? 0) ? video.currentTime : p ? p.end + 0.1 : video.currentTime || 0;
    const end = nx && nx.start - start > 0.5 ? Math.min(start + 2, nx.start - 0.05) : start + 2;
    const c: Cue = { start, end, text: 'New subtitle' };
    cues.splice(after + 1, 0, c);
    selected = after + 1;
    render();
    rows[selected]?.scrollIntoView({ block: 'nearest' });
    rows[selected]?.querySelector('textarea')?.select();
  }
  function split(i: number) {
    const c = cues[i];
    const parts = c.text.includes('\n') ? [c.text.slice(0, c.text.indexOf('\n')), c.text.slice(c.text.indexOf('\n') + 1)] : null;
    let a: string;
    let b: string;
    if (parts) [a, b] = parts;
    else {
      const words = c.text.split(' ');
      if (words.length < 2) return toast('This subtitle is too short to split', 'error');
      const m = Math.ceil(words.length / 2);
      a = words.slice(0, m).join(' ');
      b = words.slice(m).join(' ');
    }
    snapshot();
    const mid = c.start + (c.end - c.start) * (a.length / Math.max(1, a.length + b.length));
    cues.splice(i, 1, { ...c, end: mid, text: a }, { ...c, start: mid, text: b });
    render();
  }
  function merge(i: number) {
    snapshot();
    const [a, b] = [cues[i], cues[i + 1]];
    cues.splice(i, 2, { ...a, end: Math.max(a.end, b.end), text: `${a.text}\n${b.text}` });
    render();
  }

  async function open(f: File) {
    const c = parseSubtitles(await readSubtitleFile(f));
    if (!c.length) return toast('No subtitles found in this file', 'error', 4000);
    snapshot();
    cues = c.sort((x, y) => x.start - y.start);
    name = baseName(f.name);
    selected = 0;
    render();
  }
  const shift = input({ type: 'number', value: '0.5', attrs: { step: 0.1, 'aria-label': 'Seconds', style: 'width:90px' } });
  const move = (k: number) => {
    const d = Number(shift.value) * k;
    if (!Number.isFinite(d)) return toast('Enter the seconds to shift by', 'error');
    snapshot();
    for (const c of cues) {
      c.start = Math.max(0, c.start + d);
      c.end = Math.max(0, c.end + d);
    }
    render();
  };
  const save = (kind: 'srt' | 'vtt') => {
    if (!cues.length) return toast('Add a subtitle first', 'error');
    if (kind === 'srt') downloadText(toSrt(cues), `${name}.srt`, 'application/x-subrip;charset=utf-8');
    else downloadText(toVtt(cues), `${name}.vtt`, 'text/vtt;charset=utf-8');
  };
  const handed = ctx.handoff?.find((f) => /\.(srt|vtt)$/i.test(f.name));
  if (handed) void open(handed);

  root.append(
    stack(
      h(
        'div',
        { class: 'tk-grid-2', style: 'align-items:start' },
        h(
          'div',
          { class: 'tk-col' },
          panel('Video preview', vDrop, h('div', { style: 'margin-top:10px' }, stage)),
          panel(
            'File',
            row(
              button('Open SRT / VTT', { icon: 'folder-open', onClick: () => void pickFiles(ACCEPT).then((f) => { if (f[0]) void open(f[0]); }) }),
              button('Save SRT', { icon: 'download', variant: 'primary', onClick: () => save('srt') }),
              button('Save VTT', { icon: 'download', onClick: () => save('vtt') }),
            ),
            h('div', { style: 'margin-top:12px' }, row(h('span', { class: 'tk-label' }, 'Shift all by'), shift, h('span', { class: 'mx-sub' }, 'seconds'), button('Earlier', { size: 'sm', onClick: () => move(-1) }), button('Later', { size: 'sm', onClick: () => move(1) }))),
            h('div', { style: 'margin-top:12px' }, stats),
            issuesEl,
          ),
        ),
        panel(
          {
            title: 'Subtitles',
            actions: [
              button('Undo', { size: 'sm', variant: 'ghost', icon: 'undo-2', onClick: () => { const p = undo.pop(); if (!p) return toast('Nothing to undo'); cues = p; render(); } }),
              button('Clear', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => { snapshot(); cues = []; render(); } }),
              button('Add subtitle', { size: 'sm', icon: 'plus', onClick: () => add(cues.length - 1) }),
            ],
          },
          list,
        ),
      ),
    ),
  );
  render();
};

export default {
  'srt-to-vtt': srtToVtt,
  'vtt-to-srt': vttToSrt,
  'subtitle-shifter': shifter,
  'subtitle-to-text': toText,
  'subtitle-editor': editor,
};
