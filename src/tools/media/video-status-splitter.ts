/** Status video splitter: cuts a long video into equal parts for a status or a story, in order and ready to share. */
import type { ToolMount } from '../types';
import {
  h, stack, panel, button, notice, dropzone, setChildren, formatBytes, baseName, numberInput, checkbox, segmented, select, field,
  progressBar, downloadBlob, downloadZip, busy, icon, toast, createCanvas, canvasToBlob, persisted,
} from '../../lib/ui';
import { wakeLock } from '../health/_health-timer';
import { VIDEO_ACCEPT, fmtTime } from './_audio';
import { disposeVideo, loadVideo } from './_video';
import { ensureStyle } from './_style';
import { Cutter, plan, planOnKeys, type Info, type Part } from './_status-engine';

const CSS = `
.vs-out:empty{display:none}
.vs-bar{display:flex;gap:3px;height:34px}
.vs-bar>i{display:grid;place-items:center;flex-basis:0;min-width:3px;border-radius:7px;background:var(--tint);color:var(--ink);font:600 .84rem/1 var(--font);overflow:hidden}
.vs-bar>i.done{background:var(--cat);color:var(--surface)}
.vs-parts{display:flex;flex-direction:column;gap:6px}
.vs-part{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:8px 10px;border-radius:14px;background:var(--surface-2)}
.vs-part.on{box-shadow:inset 0 0 0 2px var(--cat)}
.vs-no{display:grid;flex:none;place-items:center;width:38px;height:38px;border-radius:12px;background:var(--tint);color:var(--ink);font:600 1.05rem/1 var(--display)}
.vs-what{flex:1 1 84px;min-width:0;line-height:1.35}
.vs-what b{display:block;font-weight:600}
.vs-what span{color:var(--text-2);font-size:.9rem;font-variant-numeric:tabular-nums}
.vs-acts{display:flex;gap:6px}
@media(max-width:700px){.vs-acts .tk-btn{min-width:44px;min-height:44px}}
`;
interface Done extends Part {
  file: File;
}
const MOST = 150;

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!document.getElementById('vs-css')) document.head.append(h('style', { id: 'vs-css' }, CSS));
  let file: File | null = null;
  let meta: HTMLVideoElement | null = null;
  let url = '';
  let info: Info | null = null;
  let done: Done[] = [];
  let total = 0;
  let working = false;
  let partUrl = '';
  let zip: HTMLButtonElement;
  const cutter = new Cutter();
  const awake = wakeLock();
  ctx.signal.addEventListener('abort', () => {
    if (url) URL.revokeObjectURL(url);
    if (partUrl) URL.revokeObjectURL(partUrl);
    disposeVideo(meta);
    if (working) cutter.stop();
    awake.off();
  });
  // A long encoding should not be lost to a wrong tap on "back" or "reload".
  addEventListener('beforeunload', (e) => working && e.preventDefault(), { signal: ctx.signal });

  // ---- Settings ----
  const saved = persisted('status-splitter:len', '30');
  const len = segmented(
    [{ value: '30', label: '30 s' }, { value: '60', label: '60 s' }, { value: '90', label: '90 s' }, { value: 'own', label: 'Own length' }],
    { value: ['30', '60', '90', 'own'].includes(saved.get()) ? saved.get() : '30', onChange: (v) => (saved.set(v), sync()) },
  );
  const own = numberInput({ value: 15, min: 2, max: 3600, step: 1, onInput: () => sync() });
  const ownField = field('Seconds for each part', own);
  const even = checkbox('Make all parts equally long', { checked: false, onChange: () => sync() });
  const mode = segmented([{ value: 'fast', label: 'Fast' }, { value: 'exact', label: 'Exact' }], { value: 'fast', onChange: () => sync() });
  const modeHint = h('div', { class: 'tk-hint' });
  const size = select([{ value: '720', label: 'Smaller, 720 pixels (good for a status)' }, { value: 'same', label: 'As in the video' }], { value: '720', onChange: () => sync() });
  const sizeField = field('Picture size', size);
  const number = checkbox('Write the number in the corner, such as 1/5', { checked: false });
  const exactBox = h('div', { class: 'tk-col' }, sizeField, number);
  const bar = h('div', { class: 'vs-bar', 'aria-hidden': 'true' });
  const planLine = h('div', { style: 'font-weight:600' });
  const runBtn = button('Split the video', { variant: 'primary', icon: 'scissors', onClick: () => void run() });

  const seconds = () => (len.value === 'own' ? Math.round(own.valueAsNumber * 100) / 100 : Number(len.value));
  function sync() {
    ownField.hidden = len.value !== 'own';
    const exact = mode.value === 'exact';
    exactBox.hidden = !exact;
    const w = info?.width ?? meta?.videoWidth ?? 0;
    const hh = info?.height ?? meta?.videoHeight ?? 0;
    sizeField.hidden = Math.min(w, hh) <= 720;
    modeHint.textContent = exact
      ? 'Every part has exactly the length you chose. The picture is encoded again, which can take several times as long as the video itself, longest on a phone.'
      : 'Ready in seconds and with the full quality. The cuts are where the video allows it, so parts can be a few seconds shorter than you chose, never longer. Nothing is lost or repeated.';
    const n = seconds();
    const dur = info?.duration || meta?.duration || 0;
    runBtn.disabled = working || !file;
    if (!(n >= 2)) {
      planLine.textContent = 'Enter 2 seconds or more.';
      bar.replaceChildren();
      runBtn.disabled = true;
      return;
    }
    if (!dur || !Number.isFinite(dur)) {
      planLine.textContent = '';
      bar.replaceChildren();
      return;
    }
    const parts = plan(dur, n, even.input.checked);
    const last = parts[parts.length - 1];
    const tail = last.end - last.start;
    const s = (v: number) => String(Math.round(v * 10) / 10);
    if (parts.length > MOST) {
      planLine.textContent = `That would be ${parts.length} parts. Choose a longer length, ${MOST} parts is the limit.`;
      bar.replaceChildren();
      runBtn.disabled = true;
      return;
    }
    planLine.textContent =
      parts.length === 1
        ? 'The video is not longer than one part, so there is nothing to split.'
        : exact
          ? even.input.checked || Math.abs(tail - n) < 0.05
            ? `${parts.length} parts of ${s(parts[0].end)} seconds`
            : `${parts.length - 1} × ${s(n)} seconds and a last part of ${s(tail)} seconds`
          : `About ${parts.length} parts, at most ${s(n)} seconds each`;
    if (parts.length === 1) runBtn.disabled = true;
    if (!done.length) strip(parts, 0);
  }
  function strip(parts: Part[], ready: number) {
    setChildren(bar, parts.map((p, i) => h('i', { class: i < ready ? 'done' : undefined, style: { flexGrow: String(Math.max(0.01, p.end - p.start)) } }, parts.length <= 24 ? String(i + 1) : '')));
  }

  // ---- Progress ----
  const label = h('div', { style: 'font-weight:600' });
  const sub = h('div', { class: 'tk-hint' });
  const prog = progressBar();
  const stopBtn = button('Stop', { icon: 'square', onClick: () => cutter.stop() });
  const progress = h('div', { class: 'tk-col', hidden: true, style: 'gap:8px' }, h('div', { class: 'tk-row between' }, h('div', null, label, sub), stopBtn), prog);
  const err = h('div', { class: 'vs-out' });

  // ---- Result ----
  const player = h('video', { controls: true, playsInline: true, preload: 'metadata' }) as HTMLVideoElement;
  const stage = h('div', { class: 'mx-stage' }, player);
  const rows = h('div', { class: 'vs-parts' });
  const partsTitle = h('span');
  const note = h('div', { class: 'vs-out' });
  const shareAll = button('Share all', { icon: 'share-2', onClick: () => void share(done.map((d) => d.file)) });
  zip = button('Download all (ZIP)', { variant: 'primary', icon: 'file-archive', onClick: () => void busy(zip, () => downloadZip(done.map((d) => ({ name: d.file.name, data: d.file })), `${baseName(file!.name)}-parts.zip`), 'Packing…') });
  const result = panel(null, h('div', { class: 'tk-panel-title' }, partsTitle), h('div', { class: 'tk-col' }, note, stage, h('div', { class: 'tk-row' }, zip, shareAll), rows, h('div', { class: 'tk-hint' }, 'Post the parts in order, one after the other. Some apps make a video smaller again when you post it.')));
  result.hidden = true;
  result.style.scrollMarginTop = 'calc(var(--header-h) + 12px)';

  async function share(files: File[]) {
    try {
      await navigator.share({ files });
    } catch (e: any) {
      if (e?.name !== 'AbortError') toast('Sharing did not work here. Download the part instead.', 'error', 4000);
    }
  }
  const canShare = (files: File[]) => {
    try {
      return !!navigator.canShare?.({ files });
    } catch {
      return false;
    }
  };
  function play(i: number, start = true) {
    if (partUrl) URL.revokeObjectURL(partUrl);
    partUrl = URL.createObjectURL(done[i].file);
    player.src = partUrl;
    if (start) void player.play().catch(() => {});
    rows.querySelectorAll('.vs-part').forEach((r, k) => r.classList.toggle('on', k === i));
  }
  function addRow(i: number) {
    const d = done[i];
    rows.append(
      h(
        'div',
        { class: 'vs-part' },
        h('div', { class: 'vs-no' }, String(i + 1)),
        h('div', { class: 'vs-what' }, h('b', null, `${fmtTime(d.start, 0)} to ${fmtTime(d.end, 0)}`), h('span', null, `${(d.end - d.start).toFixed(1)} s, ${formatBytes(d.file.size)}`)),
        h(
          'div',
          { class: 'vs-acts' },
          button('', { icon: 'play', title: `Play part ${i + 1}`, onClick: () => (play(i), stage.scrollIntoView({ behavior: 'smooth', block: 'nearest' })) }),
          button('', { icon: 'download', title: `Download part ${i + 1}`, onClick: () => downloadBlob(d.file, d.file.name) }),
          canShare([d.file]) ? button('', { icon: 'share-2', title: `Share part ${i + 1}`, onClick: () => void share([d.file]) }) : null,
        ),
      ),
    );
    if (i === 0) play(0, false);
    result.hidden = false;
  }
  function keep(p: Part, blob: Blob) {
    const i = done.length;
    const pad = (v: number) => String(v).padStart(String(total).length < 2 ? 1 : String(total).length, '0');
    done.push({ ...p, file: new File([blob], `${baseName(file!.name)}-${pad(i + 1)}-of-${pad(total)}.mp4`, { type: 'video/mp4' }) });
    addRow(i);
    partsTitle.textContent = `${done.length} of ${total} parts ready`;
  }

  async function badge(text: string, width: number): Promise<Uint8Array> {
    const px = Math.max(16, Math.round(width * 0.05));
    const c = createCanvas(10, 10);
    const g = c.getContext('2d')!;
    const font = `600 ${px}px Mukta, system-ui, sans-serif`;
    g.font = font;
    c.width = Math.ceil(g.measureText(text).width + px * 1.1);
    c.height = Math.round(px * 1.6);
    g.font = font;
    g.fillStyle = 'rgba(0,0,0,.55)';
    if (g.roundRect) {
      g.beginPath();
      g.roundRect(0, 0, c.width, c.height, c.height / 2);
      g.fill();
    } else g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, c.width / 2, c.height / 2 + px * 0.05);
    return new Uint8Array(await (await canvasToBlob(c)).arrayBuffer());
  }

  async function run() {
    const n = seconds();
    if (!file || working || !(n >= 2)) return;
    working = true;
    runBtn.disabled = true;
    done = [];
    total = 0;
    setChildren(err);
    setChildren(note);
    setChildren(rows);
    result.hidden = true;
    player.removeAttribute('src');
    progress.hidden = false;
    prog.set(0);
    label.textContent = 'Getting the cutting engine ready';
    sub.textContent = '';
    stopBtn.disabled = false;
    void awake.on();
    let parts: Part[] = [];
    try {
      info = await cutter.open(file, (f) => {
        prog.set(f);
        sub.textContent = `Downloading, ${Math.round(f * 100)}%`;
      });
      const dur = info.duration || meta?.duration || 0;
      if (!dur) throw new Error('The length of this video could not be read. The file may be damaged.');
      info.duration = dur;
      let fast = mode.value === 'fast';
      const remarks: string[] = [];
      parts = plan(dur, n, even.input.checked);
      if (parts.length > MOST) throw new Error(`That would be ${parts.length} parts. Choose a longer length, ${MOST} parts is the limit.`);
      if (fast && !/^(h264|hevc|mpeg4)$/.test(info.video)) {
        fast = false;
        remarks.push('This video is not in a format that a status takes, so the parts were made in the exact way, as MP4.');
      }
      if (fast) {
        label.textContent = 'Looking for the places to cut';
        sub.textContent = '';
        prog.set(null);
        const at = planOnKeys(dur, n, even.input.checked, await cutter.keyframes());
        if (!at) {
          fast = false;
          remarks.push('This video has too few places for a fast cut, so the parts were made in the exact way.');
        } else {
          parts = at;
          const short = Math.min(...parts.slice(0, -1).map((p) => p.end - p.start), n);
          if (parts.length > 1 && short < n * 0.75 && !even.input.checked) remarks.push('The parts are uneven, because this video has few places where a fast cut is possible. Choose "Exact" for equal parts.');
        }
      }
      if (parts.length < 2) throw new Error('The video is not longer than one part, so there is nothing to split.');
      total = parts.length;
      strip(parts, 0);
      sub.textContent = 'Keep this tab open while it works.';
      if (fast) {
        label.textContent = 'Cutting';
        const blobs = await cutter.fast(parts, info, (t) => prog.set(t / dur));
        blobs.forEach((b, i) => keep(parts[i], b));
      } else {
        const k = size.value === '720' ? Math.min(1, 720 / Math.min(info.width, info.height)) : 1;
        const dims = { w: Math.max(2, Math.round((info.width * k) / 2) * 2), h: Math.max(2, Math.round((info.height * k) / 2) * 2) };
        const t0 = performance.now();
        for (let i = 0; i < parts.length; i++) {
          const p = parts[i];
          label.textContent = `Part ${i + 1} of ${total}`;
          const png = number.input.checked && mode.value === 'exact' ? await badge(`${i + 1}/${total}`, Math.min(dims.w, dims.h)) : null;
          const blob = await cutter.exact(p, i === parts.length - 1, dims, !!info.audio, png, (t) => {
            const f = Math.min(1, (p.start + Math.min(t, p.end - p.start)) / dur);
            prog.set(f);
            const left = f > 0.02 ? Math.ceil((((performance.now() - t0) / f) * (1 - f)) / 60000) : 0;
            sub.textContent = left ? `About ${left} min left. Keep this tab open.` : 'Keep this tab open while it works.';
          });
          keep(p, blob);
          strip(parts, i + 1);
        }
      }
      strip(parts, total);
      partsTitle.textContent = `${total} parts are ready`;
      preview.pause();
      previewStage.hidden = true;
      if (remarks.length) setChildren(note, notice(remarks.join(' '), 'info'));
    } catch (e: any) {
      if (ctx.signal.aborted) return;
      if (e?.name === 'AbortError' || /terminate/i.test(String(e?.message ?? e))) {
        if (done.length) setChildren(note, notice(`Stopped. ${done.length} of ${total} parts ready, the rest is missing.`, 'warn'));
        else setChildren(err, notice('Stopped. No part was finished.', 'info'));
      } else {
        console.warn(e);
        setChildren(err, notice(e?.message ?? String(e), 'error'));
        if (done.length) setChildren(note, notice(`Only ${done.length} of ${total} parts ready.`, 'warn'));
      }
    } finally {
      working = false;
      cutter.release();
      awake.off();
      progress.hidden = true;
      shareAll.hidden = done.length < 2 || !canShare(done.map((d) => d.file));
      sync();
      if (done.length && !ctx.signal.aborted) result.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // ---- File ----
  const preview = h('video', { controls: true, playsInline: true, preload: 'metadata' }) as HTMLVideoElement;
  const previewStage = h('div', { class: 'mx-stage' }, preview);
  const name = h('div', { class: 'tk-file' });
  const noView = h('div', { class: 'vs-out' });
  async function load(f: File) {
    if (working) return toast('Stop the splitting first', 'error');
    setChildren(err, notice('Opening the video…', 'info'));
    result.hidden = true;
    done = [];
    info = null;
    let m: HTMLVideoElement | null = null;
    try {
      m = await loadVideo(f);
      if (!Number.isFinite(m.duration)) {
        // Recordings of a browser do not say how long they are until the end is looked at.
        const v = m;
        await new Promise<void>((res) => {
          const t = setTimeout(res, 4000);
          v.addEventListener('durationchange', () => Number.isFinite(v.duration) && (clearTimeout(t), res()));
          v.currentTime = 1e8;
        });
      }
    } catch {
      m = null;
    }
    disposeVideo(meta);
    meta = m;
    file = f;
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(f);
    preview.src = url;
    previewStage.hidden = !m;
    setChildren(noView, m ? null : notice('This browser can not show this video, but it can probably still be split.', 'info'));
    setChildren(name, icon('file-video-camera'), h('span', { class: 'tk-file-name', title: f.name, 'data-no-translate': true }, f.name), h('span', { class: 'tk-file-size' }, m && Number.isFinite(m.duration) ? `${fmtTime(m.duration, 0)}, ${formatBytes(f.size)}` : formatBytes(f.size)));
    setChildren(err);
    work.hidden = false;
    drop.classList.add('compact');
    strip([], 0);
    sync();
  }
  const settings = panel(
    'Split into parts',
    h(
      'div',
      { class: 'tk-col' },
      field('Length of a part', len),
      ownField,
      h('div', null, even, h('div', { class: 'tk-hint' }, 'Otherwise the last part is what is left over.')),
      field('How to cut', mode),
      modeHint,
      exactBox,
      planLine,
      bar,
      h('div', { class: 'tk-row' }, runBtn),
      progress,
      err,
      h('div', { class: 'tk-hint' }, 'The first time, the cutting engine is downloaded (about 31 MB). Your video is not uploaded.'),
    ),
  );
  const main = h('div', { class: 'tk-col' }, panel(null, h('div', { class: 'tk-col' }, name, noView, previewStage)), result);
  const work = h('div', { class: 'tk-side', hidden: true }, settings, main);
  const drop = dropzone({
    accept: VIDEO_ACCEPT,
    ctx,
    label: 'Drop a long video here or click to choose',
    hint: 'MP4, MOV, 3GP, WebM, MKV. The video stays on your device',
    onFiles: (f) => void load(f[0]),
  });
  root.append(stack(drop, work));
  sync();
};
export default mount;
