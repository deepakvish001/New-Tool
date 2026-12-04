import type { ToolMount } from '../types';
import { h, panel, stack, setChildren, input, textarea, field, notice, copyButton, button, copyText, toast, numberInput, debounce } from '../../lib/ui';
import { ensureStyles, valueRow } from '../design/_css';
import { youtubeId, parseTime, formatTime, urlTime } from './_youtube';

const CHAPTERS = `0:00 Intro
1:25 Setting up the project
4:10 Building the layout
9:42 Adding animations
14:05 Wrapping up`;

const mount: ToolMount = (root) => {
  ensureStyles({
    id: 'ytts',
    css: `.yt-time{display:grid;grid-template-columns:repeat(3,minmax(0,90px)) 1fr;gap:8px;align-items:end}
.yt-ch{display:flex;flex-direction:column;gap:6px}
.yt-chr{display:grid;grid-template-columns:70px minmax(0,1fr) auto;gap:10px;align-items:center;padding:6px 8px 6px 12px;border:1px solid var(--border);border-radius:10px;font-size:.86rem}
.yt-chr code{font-family:var(--mono);font-weight:700;color:var(--accent)}
.yt-chr a{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`,
  });
  const url = input({ placeholder: 'Paste a YouTube link, e.g. https://www.youtube.com/watch?v=…', mono: true });
  const hh = numberInput({ value: 0, min: 0, step: 1 });
  const mm = numberInput({ value: 1, min: 0, max: 59, step: 1 });
  const ss = numberInput({ value: 30, min: 0, max: 59, step: 1 });
  const timeText = input({ placeholder: 'or type 1:30, 90 or 1m30s' });
  const out = h('div', { class: 'ds-rowlist' });
  const err = h('div');
  const chapters = textarea({ rows: 7, value: CHAPTERS, placeholder: '0:00 Intro\n1:25 Topic one…' });
  const chOut = h('div', { class: 'yt-ch' });

  const seconds = () => {
    const t = parseTime(timeText.value);
    if (timeText.value.trim()) return t;
    const v = [hh, mm, ss].map((i) => Math.max(0, Math.floor(Number(i.value) || 0)));
    return v[0] * 3600 + v[1] * 60 + v[2];
  };
  function update() {
    const id = youtubeId(url.value);
    const sec = seconds();
    if (!url.value.trim()) {
      setChildren(err, notice('Paste a YouTube video link to get started.', 'info'));
      setChildren(out);
    } else if (!id) {
      setChildren(err, notice('That doesn’t look like a YouTube video link. Links like youtube.com/watch?v=…, youtu.be/…, /shorts/… and /live/… work.', 'warn'));
      setChildren(out);
    } else if (sec === null) {
      setChildren(err, notice('Enter the time as 1:30, 1:02:03, 90 or 1m30s.', 'warn'));
      setChildren(out);
    } else {
      setChildren(err);
      setChildren(
        out,
        valueRow('Short', `https://youtu.be/${id}?t=${sec}`),
        valueRow('Full', `https://www.youtube.com/watch?v=${id}&t=${sec}s`),
        valueRow('Embed', `https://www.youtube.com/embed/${id}?start=${sec}`),
        valueRow('Iframe', `<iframe width="560" height="315" src="https://www.youtube.com/embed/${id}?start=${sec}" title="YouTube video" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`),
        h('div', { class: 'tk-hint' }, `Starts at ${formatTime(sec)} (${sec} seconds).`),
      );
    }
    // chapters
    const lines = chapters.value.split('\n').map((l) => l.trim()).filter(Boolean);
    const rows = lines
      .map((l) => {
        const m = /^(?:[-*•]\s*)?\(?((?:\d+:)?\d{1,2}:\d{2})\)?\s*[-–—:|]?\s*(.*)$/.exec(l) ?? /^(.*?)\s*[-–—|]\s*\(?((?:\d+:)?\d{1,2}:\d{2})\)?$/.exec(l);
        if (!m) return null;
        const [time, title] = /\d:\d/.test(m[1]) ? [m[1], m[2]] : [m[2], m[1]];
        const s = parseTime(time);
        return s === null ? null : { s, time, title: title || formatTime(s) };
      })
      .filter(Boolean) as { s: number; time: string; title: string }[];
    if (!id) setChildren(chOut, h('div', { class: 'tk-hint' }, 'Add a video link above to turn chapters into links.'));
    else if (!rows.length) setChildren(chOut, h('div', { class: 'tk-hint' }, 'Write one chapter per line, like “1:25 Setting up”.'));
    else
      setChildren(
        chOut,
        rows.map((r) => {
          const link = `https://youtu.be/${id}?t=${r.s}`;
          return h('div', { class: 'yt-chr' }, h('code', null, r.time), h('a', { href: link, target: '_blank', rel: 'noopener noreferrer' }, r.title), button('', { size: 'sm', icon: 'copy', title: 'Copy link', onClick: async () => (await copyText(link), toast('Copied link')) }));
        }),
      );
    chOut.dataset.text = rows.map((r) => `${r.time} ${r.title} — https://youtu.be/${id}?t=${r.s}`).join('\n');
    chOut.dataset.md = rows.map((r) => `- [${r.time} ${r.title}](https://youtu.be/${id}?t=${r.s})`).join('\n');
  }
  url.addEventListener('input', () => {
    const t = urlTime(url.value);
    if (t !== null && !timeText.value) {
      hh.value = String(Math.floor(t / 3600));
      mm.value = String(Math.floor((t % 3600) / 60));
      ss.value = String(t % 60);
    }
    update();
  });
  for (const el of [hh, mm, ss, timeText, chapters]) el.addEventListener('input', debounce(update, 60));
  root.append(
    stack(
      panel(
        'Video and start time',
        h('div', { class: 'tk-col' }, field('YouTube link', url), h('div', { class: 'yt-time' }, field('Hours', hh), field('Minutes', mm), field('Seconds', ss), field('Or type a time', timeText)), err),
      ),
      panel('Links that start at this time', out),
      panel(
        { title: 'Chapters → links', actions: [copyButton(() => chOut.dataset.text ?? '', 'Copy list'), copyButton(() => chOut.dataset.md ?? '', 'Copy Markdown')] },
        h('div', { class: 'tk-grid-2' }, h('div', { class: 'tk-col', style: 'gap:6px' }, h('span', { class: 'tk-label' }, 'Timestamps (one per line)'), chapters), h('div', { class: 'tk-col', style: 'gap:6px' }, h('span', { class: 'tk-label' }, 'Links'), chOut)),
      ),
    ),
  );
  update();
};

export default mount;
