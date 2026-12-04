import type { ToolMount } from '../types';
import { h, panel, stack, setChildren, input, field, notice, button, busy, downloadBlob, toast, copyButton, debounce } from '../../lib/ui';
import { ensureStyles } from '../design/_css';
import { youtubeId } from './_youtube';

const SIZES: { key: string; label: string; w: number; h: number }[] = [
  { key: 'maxresdefault', label: 'Full HD (max resolution)', w: 1280, h: 720 },
  { key: 'sddefault', label: 'Standard', w: 640, h: 480 },
  { key: 'hqdefault', label: 'High quality', w: 480, h: 360 },
  { key: 'mqdefault', label: 'Medium (16:9)', w: 320, h: 180 },
  { key: 'default', label: 'Small', w: 120, h: 90 },
];

const mount: ToolMount = (root) => {
  ensureStyles({
    id: 'ytthumb',
    css: `.yt-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px}
.yt-card{border:1px solid var(--border);border-radius:14px;overflow:hidden;background:var(--surface);display:flex;flex-direction:column}
.yt-card .yt-img{aspect-ratio:16/9;background:var(--surface-2);display:grid;place-items:center;overflow:hidden}
.yt-card img{width:100%;height:100%;object-fit:cover;display:block}
.yt-card .yt-body{padding:10px 12px;display:flex;flex-direction:column;gap:8px}
.yt-card .yt-body b{font-size:.9rem}
.yt-card .yt-body span{font-size:.78rem;color:var(--text-3)}
.yt-card.missing{opacity:.6}`,
  });
  const url = input({ placeholder: 'Paste a YouTube video link, e.g. https://youtu.be/…', mono: true });
  const status = h('div');
  const grid = h('div', { class: 'yt-grid' });

  async function save(src: string, name: string, btn: HTMLButtonElement) {
    await busy(btn, async () => {
      try {
        const res = await fetch(src, { mode: 'cors' });
        if (!res.ok) throw new Error(String(res.status));
        downloadBlob(await res.blob(), name);
      } catch {
        // The image server may not allow scripted downloads; open it so the user can save it.
        window.open(src, '_blank', 'noopener');
        toast('Opened the image in a new tab. Right-click it and choose “Save image as…”.', 'info', 4500);
      }
    });
  }

  function update() {
    const raw = url.value.trim();
    if (!raw) {
      setChildren(status, notice('Paste a link to a YouTube video or Short. Thumbnails load directly from YouTube’s image server; nothing is uploaded.', 'info'));
      setChildren(grid);
      return;
    }
    const id = youtubeId(raw);
    if (!id) {
      setChildren(status, notice('That doesn’t look like a YouTube video link.', 'warn'));
      setChildren(grid);
      return;
    }
    setChildren(status, h('div', { class: 'tk-row' }, h('span', { class: 'tk-hint' }, `Video ID: ${id}`), copyButton(() => id, 'Copy ID')));
    setChildren(
      grid,
      SIZES.map((s) => {
        const src = `https://img.youtube.com/vi/${id}/${s.key}.jpg`;
        const img = h('img', { src, alt: `${s.label} thumbnail`, loading: 'lazy', referrerpolicy: 'no-referrer' }) as HTMLImageElement;
        const dims = h('span', null, `${s.w} × ${s.h} · ${s.key}.jpg`);
        const btn = button('Download', { size: 'sm', icon: 'download', variant: s.key === 'maxresdefault' ? 'primary' : 'secondary' });
        btn.addEventListener('click', () => save(src, `${id}-${s.key}.jpg`, btn));
        const card = h('div', { class: 'yt-card' }, h('div', { class: 'yt-img' }, img), h('div', { class: 'yt-body' }, h('b', null, s.label), dims, h('div', { class: 'tk-row' }, btn, h('a', { href: src, target: '_blank', rel: 'noopener noreferrer', class: 'tk-btn sm ghost' }, 'Open'))));
        img.addEventListener('load', () => {
          // YouTube serves a 120×90 grey placeholder when a size doesn't exist.
          if (img.naturalWidth === 120 && s.key !== 'default') {
            card.classList.add('missing');
            dims.textContent = 'Not available for this video';
            btn.disabled = true;
          } else dims.textContent = `${img.naturalWidth} × ${img.naturalHeight} · ${s.key}.jpg`;
        });
        img.addEventListener('error', () => {
          card.classList.add('missing');
          dims.textContent = 'Not available for this video';
          btn.disabled = true;
        });
        return card;
      }),
    );
  }
  url.addEventListener('input', debounce(update, 250));
  const example = button('Try an example', { size: 'sm', variant: 'ghost', icon: 'sparkles', onClick: () => ((url.value = 'https://www.youtube.com/watch?v=aqz-KE-bpKQ'), update()) });
  root.append(stack(panel({ title: 'Video', actions: [example] }, field('YouTube link', url), h('div', { style: 'margin-top:10px' }, status)), grid, h('div', { class: 'tk-hint' }, 'Thumbnails belong to their creators. Use them for reference, previews or with permission.')));
  update();
};

export default mount;
