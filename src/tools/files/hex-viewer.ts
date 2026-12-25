import type { ToolMount } from '../types';
import { h, stack, panel, dropzone, setChildren, notice, button, input, select, kv, formatBytes, progressBar, segmented, toast, copyText } from '../../lib/ui';
import { detectFile } from './_magic';

const ROW_H = 22;
const MAX_SCROLL_PX = 8_000_000;
const BLOCK = 64 * 1024;

const esc = (c: number) => (c === 38 ? '&amp;' : c === 60 ? '&lt;' : c === 62 ? '&gt;' : c === 34 ? '&quot;' : String.fromCharCode(c));
const HEX = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0').toUpperCase());

function parseOffset(s: string): number {
  const t = s.trim().toLowerCase().replace(/[_\s]/g, '');
  if (!t) return NaN;
  if (/^0x[0-9a-f]+$/.test(t)) return parseInt(t.slice(2), 16);
  if (/^[0-9a-f]*[a-f][0-9a-f]*h?$/.test(t)) return parseInt(t.replace(/h$/, ''), 16);
  if (/^\d+h$/.test(t)) return parseInt(t.slice(0, -1), 16);
  if (/^\d+$/.test(t)) return parseInt(t, 10);
  return NaN;
}

function inspect(bytes: Uint8Array): [string, string][] {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const n = bytes.length;
  const rows: [string, string][] = [];
  if (n >= 1) rows.push(['Binary', bytes[0].toString(2).padStart(8, '0')], ['Int8 / UInt8', `${dv.getInt8(0)} / ${dv.getUint8(0)}`]);
  if (n >= 2) rows.push(['Int16 LE / BE', `${dv.getInt16(0, true)} / ${dv.getInt16(0)}`], ['UInt16 LE / BE', `${dv.getUint16(0, true)} / ${dv.getUint16(0)}`]);
  if (n >= 4) {
    rows.push(['Int32 LE / BE', `${dv.getInt32(0, true)} / ${dv.getInt32(0)}`], ['UInt32 LE / BE', `${dv.getUint32(0, true)} / ${dv.getUint32(0)}`]);
    rows.push(['Float32 LE / BE', `${+dv.getFloat32(0, true).toPrecision(7)} / ${+dv.getFloat32(0).toPrecision(7)}`]);
    const ts = dv.getUint32(0, true);
    if (ts > 315532800 && ts < 4102444800) rows.push(['Unix time (UInt32 LE)', new Date(ts * 1000).toISOString()]);
  }
  if (n >= 8) {
    rows.push(['Int64 LE', dv.getBigInt64(0, true).toString()], ['UInt64 LE', dv.getBigUint64(0, true).toString()], ['Float64 LE / BE', `${+dv.getFloat64(0, true).toPrecision(15)} / ${+dv.getFloat64(0).toPrecision(15)}`]);
  }
  try {
    const ch = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, Math.min(4, n)));
    const first = [...ch][0];
    if (first) rows.push(['UTF-8 character', `${JSON.stringify(first)} (U+${first.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')})`]);
  } catch {
    /* not UTF-8 */
  }
  return rows;
}

const mount: ToolMount = (root, ctx) => {
  let file: File | null = null;
  let bpr = 16;
  let decOffsets = false;
  let sel = 0;
  let selLen = 1;
  const cache = new Map<number, Uint8Array>();
  const pending = new Map<number, Promise<Uint8Array>>();

  const scroller = h('div', { class: 'hx-scroll', tabindex: 0, 'aria-label': 'Hex view' });
  const inner = h('div', { class: 'hx-inner' });
  const viewport = h('div', { class: 'hx-view' });
  inner.append(viewport);
  scroller.append(inner);
  const status = h('div', { class: 'tk-hint' });
  const info = h('div');
  const inspector = h('div');

  const totalRows = () => (file ? Math.max(1, Math.ceil(file.size / bpr)) : 0);
  const visibleRows = () => Math.max(1, Math.ceil(scroller.clientHeight / ROW_H));
  const scrollH = () => Math.min(totalRows() * ROW_H, MAX_SCROLL_PX);
  const scaled = () => totalRows() * ROW_H > MAX_SCROLL_PX;

  function firstRow(): number {
    const tr = totalRows();
    const vr = visibleRows();
    if (!scaled()) return Math.floor(scroller.scrollTop / ROW_H);
    const maxTop = Math.max(1, scrollH() - scroller.clientHeight);
    return Math.round((scroller.scrollTop / maxTop) * Math.max(0, tr - vr));
  }
  function scrollToRow(row: number) {
    const tr = totalRows();
    const vr = visibleRows();
    const r = Math.max(0, Math.min(row, Math.max(0, tr - vr)));
    if (!scaled()) scroller.scrollTop = r * ROW_H;
    else scroller.scrollTop = (r / Math.max(1, tr - vr)) * Math.max(1, scrollH() - scroller.clientHeight);
    render();
  }

  function getBlock(i: number): Promise<Uint8Array> | Uint8Array {
    const c = cache.get(i);
    if (c) {
      cache.delete(i);
      cache.set(i, c);
      return c;
    }
    let p = pending.get(i);
    if (!p) {
      const f = file!;
      p = f
        .slice(i * BLOCK, Math.min(f.size, (i + 1) * BLOCK))
        .arrayBuffer()
        .then((b) => {
          const u = new Uint8Array(b);
          if (f === file) {
            cache.set(i, u);
            while (cache.size > 96) cache.delete(cache.keys().next().value!);
          }
          pending.delete(i);
          return u;
        });
      pending.set(i, p);
    }
    return p;
  }
  async function readRange(start: number, end: number): Promise<Uint8Array> {
    const out = new Uint8Array(Math.max(0, end - start));
    for (let b = Math.floor(start / BLOCK); b * BLOCK < end; b++) {
      const blk = await getBlock(b);
      const bs = b * BLOCK;
      const from = Math.max(start, bs);
      const to = Math.min(end, bs + blk.length);
      out.set(blk.subarray(from - bs, to - bs), from - start);
    }
    return out;
  }

  let seq = 0;
  async function render() {
    if (!file) return;
    inner.style.height = `${scrollH()}px`;
    viewport.style.height = `${scroller.clientHeight}px`;
    const my = ++seq;
    const fr = firstRow();
    const vr = visibleRows() + 1;
    const start = fr * bpr;
    const end = Math.min(file.size, (fr + vr) * bpr);
    const data = await readRange(start, end);
    if (my !== seq) return;
    const offW = Math.max(8, file.size.toString(16).length);
    let html = '';
    for (let r = 0; r < vr; r++) {
      const off = start + r * bpr;
      if (off >= file.size && !(file.size === 0 && r === 0)) break;
      let hx = '';
      let as = '';
      for (let k = 0; k < bpr; k++) {
        const o = off + k;
        if (o >= file.size) {
          hx += `<span class="e">  </span>`;
          continue;
        }
        const v = data[o - start];
        const s = o >= sel && o < sel + selLen ? ' s' : '';
        const z = v === 0 ? ' z' : '';
        hx += `<span class="b${s}${z}" data-o="${o}">${HEX[v]}</span>`;
        as += `<span class="b${s}${z}" data-o="${o}">${v >= 32 && v < 127 ? esc(v) : '.'}</span>`;
      }
      const label = decOffsets ? String(off).padStart(10, '0') : off.toString(16).toUpperCase().padStart(offW, '0');
      html += `<div class="hx-row" style="--bpr:${bpr}"><span class="hx-off">${label}</span><span class="hx-hex">${hx}</span><span class="hx-asc">${as}</span></div>`;
    }
    viewport.innerHTML = html;
    status.textContent = `Rows ${fr * 1 + 1}–${Math.min(totalRows(), fr + vr)} of ${totalRows().toLocaleString('en-US')} · offset 0x${start.toString(16).toUpperCase()}`;
  }

  async function selectByte(o: number, len = 1) {
    if (!file) return;
    sel = Math.max(0, Math.min(o, file.size - 1));
    selLen = Math.max(1, len);
    const row = Math.floor(sel / bpr);
    const fr = firstRow();
    if (row < fr || row >= fr + visibleRows() - 1) scrollToRow(row - Math.floor(visibleRows() / 3));
    else render();
    const bytes = await readRange(sel, Math.min(file.size, sel + 8));
    setChildren(
      inspector,
      kv([
        ['Offset', `0x${sel.toString(16).toUpperCase()} (${sel.toLocaleString('en-US')})`],
        ['Value', bytes.length ? `0x${HEX[bytes[0]]} (${bytes[0]})` : '—'],
        ...inspect(bytes),
      ]),
    );
  }

  viewport.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest('[data-o]') as HTMLElement | null;
    if (t) void selectByte(Number(t.dataset.o));
  });
  scroller.addEventListener('scroll', () => void render(), { passive: true });
  scroller.addEventListener('keydown', (e) => {
    if (!file) return;
    const map: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: bpr, ArrowUp: -bpr, PageDown: bpr * (visibleRows() - 1), PageUp: -bpr * (visibleRows() - 1) };
    if (e.key in map) {
      e.preventDefault();
      void selectByte(sel + map[e.key]);
    } else if (e.key === 'Home' && e.ctrlKey) {
      e.preventDefault();
      void selectByte(0);
    } else if (e.key === 'End' && e.ctrlKey) {
      e.preventDefault();
      void selectByte(file.size - 1);
    }
  });
  const ro = new ResizeObserver(() => void render());
  ro.observe(scroller);
  ctx.signal.addEventListener('abort', () => ro.disconnect());

  // Toolbar
  const bprSel = segmented(['8', '16', '32'], { value: '16', onChange: (v) => { const keep = sel; bpr = Number(v); void selectByte(keep, selLen); } });
  const baseSel = segmented([{ value: 'hex', label: 'Hex offsets' }, { value: 'dec', label: 'Decimal' }], { value: 'hex', onChange: (v) => { decOffsets = v === 'dec'; void render(); } });
  const gotoIn = input({ placeholder: '0x1F40 or 8000', mono: true, attrs: { style: 'width:150px' } });
  const gotoBtn = button('Go', { size: 'sm', onClick: () => {
    const o = parseOffset(gotoIn.value);
    if (!file) return;
    if (!Number.isFinite(o) || o < 0 || o >= file.size) return toast(`Enter an offset between 0 and ${file.size - 1} (hex with 0x)`, 'error');
    void selectByte(o);
  } });
  gotoIn.addEventListener('keydown', (e) => e.key === 'Enter' && gotoBtn.click());

  const findIn = input({ placeholder: 'Search text or hex', attrs: { style: 'width:200px' } });
  const findMode = select([{ value: 'text', label: 'Text (UTF-8)' }, { value: 'itext', label: 'Text, ignore case' }, { value: 'hex', label: 'Hex bytes' }], { value: 'text' });
  const prog = progressBar();
  prog.hidden = true;
  let searchAbort: AbortController | null = null;

  function pattern(): Uint8Array {
    const v = findIn.value;
    if (findMode.value === 'hex') {
      const t = v.replace(/0x/gi, '').replace(/[\s,:-]/g, '');
      if (!t || t.length % 2 || /[^0-9a-f]/i.test(t)) throw new Error('Enter hex bytes like "50 4B 03 04".');
      return new Uint8Array(t.match(/../g)!.map((x) => parseInt(x, 16)));
    }
    if (!v) throw new Error('Enter something to search for.');
    const b = new TextEncoder().encode(v);
    return findMode.value === 'itext' ? b.map((x) => (x >= 65 && x <= 90 ? x + 32 : x)) : b;
  }

  async function find(dir: 1 | -1) {
    if (!file) return;
    let pat: Uint8Array;
    try {
      pat = pattern();
    } catch (e: any) {
      return toast(e.message, 'error');
    }
    searchAbort?.abort();
    const ac = new AbortController();
    searchAbort = ac;
    const lower = findMode.value === 'itext';
    const CH = 4 * 1024 * 1024;
    const size = file.size;
    const from = dir === 1 ? sel + 1 : sel - 1;
    prog.hidden = false;
    prog.set(0);
    const matchAt = (buf: Uint8Array, i: number) => {
      for (let k = 1; k < pat.length; k++) if (buf[i + k] !== pat[k]) return false;
      return true;
    };
    try {
      let scanned = 0;
      if (dir === 1) {
        for (let pass = 0; pass < 2; pass++) {
          const s0 = pass === 0 ? Math.max(0, from) : 0;
          const s1 = pass === 0 ? size : Math.min(size, from + pat.length - 1);
          for (let off = s0; off < s1; off += CH) {
            if (ac.signal.aborted) return;
            let buf = new Uint8Array(await file.slice(off, Math.min(size, off + CH + pat.length - 1)).arrayBuffer());
            if (lower) buf = buf.map((x) => (x >= 65 && x <= 90 ? x + 32 : x));
            let i = buf.indexOf(pat[0]);
            while (i >= 0 && i < CH && off + i < s1) {
              if (i + pat.length <= buf.length && matchAt(buf, i)) {
                await selectByte(off + i, pat.length);
                return;
              }
              i = buf.indexOf(pat[0], i + 1);
            }
            scanned += CH;
            prog.set(Math.min(1, scanned / size));
          }
        }
      } else {
        for (let pass = 0; pass < 2; pass++) {
          const hi = pass === 0 ? from : size - 1;
          const lo = pass === 0 ? 0 : Math.max(0, from);
          for (let end = hi + 1; end > lo; end -= CH) {
            if (ac.signal.aborted) return;
            const off = Math.max(lo, end - CH);
            let buf = new Uint8Array(await file.slice(off, Math.min(size, end + pat.length - 1)).arrayBuffer());
            if (lower) buf = buf.map((x) => (x >= 65 && x <= 90 ? x + 32 : x));
            let i = buf.lastIndexOf(pat[0], end - off - 1);
            while (i >= 0) {
              if (i + pat.length <= buf.length && matchAt(buf, i)) {
                await selectByte(off + i, pat.length);
                return;
              }
              i = i > 0 ? buf.lastIndexOf(pat[0], i - 1) : -1;
            }
            scanned += CH;
            prog.set(Math.min(1, scanned / size));
          }
        }
      }
      toast('Not found');
    } finally {
      if (searchAbort === ac) prog.hidden = true;
    }
  }
  findIn.addEventListener('keydown', (e) => e.key === 'Enter' && void find(e.shiftKey ? -1 : 1));

  const copySel = button('Copy bytes', { size: 'sm', icon: 'copy', onClick: async () => {
    if (!file) return;
    const n = Math.min(selLen, 1 << 20);
    const b = await readRange(sel, Math.min(file.size, sel + n));
    await copyText(Array.from(b, (x) => HEX[x]).join(' '));
    toast(`Copied ${b.length} byte${b.length === 1 ? '' : 's'} as hex`);
  } });

  const style = h('style', null, `
    .hx-scroll{height:min(62vh,620px);overflow:auto;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);outline:none;position:relative}
    .hx-scroll:focus-visible{box-shadow:var(--ring)}
    .hx-inner{position:relative}
    .hx-view{position:sticky;top:0;overflow-x:visible;overflow-y:clip;width:max-content;min-width:100%;box-sizing:border-box;font-family:var(--mono);font-size:13px;line-height:${ROW_H}px;padding:0 12px;white-space:pre}
    .hx-row{display:flex;gap:18px;height:${ROW_H}px}
    .hx-off{color:var(--text-3);-webkit-user-select:none;user-select:none}
    .hx-hex{display:grid;grid-template-columns:repeat(var(--bpr),2ch);column-gap:.6ch}
    .hx-hex .b:nth-child(8n+1):not(:first-child){margin-left:.6ch}
    .hx-asc{display:grid;grid-template-columns:repeat(var(--bpr),1ch);color:var(--text-2)}
    .hx-view .b{cursor:pointer;border-radius:3px}
    .hx-view .b:hover{background:var(--accent-soft)}
    .hx-view .b.z{color:var(--text-3)}
    .hx-view .b.s{background:var(--accent);color:var(--accent-ink)}
  `);

  const workspace = h(
    'div',
    { class: 'tk-col' },
    info,
    panel(
      null,
      h('div', { class: 'tk-row', style: 'gap:10px;margin-bottom:10px' },
        h('span', { class: 'tk-hint' }, 'Bytes/row'), bprSel, baseSel,
        h('span', { style: 'flex:1' }),
        gotoIn, gotoBtn,
      ),
      h('div', { class: 'tk-row', style: 'gap:8px;margin-bottom:10px' },
        findIn, findMode,
        button('Find next', { size: 'sm', icon: 'search', onClick: () => void find(1) }),
        button('Previous', { size: 'sm', icon: 'arrow-up', onClick: () => void find(-1) }),
        copySel,
      ),
      prog,
      scroller,
      h('div', { style: 'margin-top:6px' }, status),
    ),
    panel('Data inspector (selected byte)', inspector),
  );
  workspace.hidden = true;

  const drop = dropzone({
    accept: '*',
    ctx,
    label: 'Drop any file to view its bytes',
    hint: 'Works with very large files — only the visible part is read · stays on your device',
    onFiles: async ([f]) => {
      file = f;
      cache.clear();
      pending.clear();
      sel = 0;
      selLen = 1;
      drop.classList.add('compact');
      workspace.hidden = false;
      const d = await detectFile(f);
      setChildren(info, notice(`${f.name} · ${formatBytes(f.size)} (${f.size.toLocaleString('en-US')} bytes) · detected: ${d.name}`, 'info'));
      if (f.size === 0) {
        viewport.innerHTML = '';
        status.textContent = 'This file is empty.';
        setChildren(inspector);
        return;
      }
      scroller.scrollTop = 0;
      await render();
      await selectByte(0);
      scroller.focus();
    },
  });

  root.append(stack(style, drop, workspace));
};

export default mount;
