import type { ToolMount } from '../types';
import { h, panel, stack, setChildren, notice, button, statGrid, downloadText, downloadZip, sideLayout, grid2, baseName, debounce, busy, pct } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { ensureStyles, codePanel } from './_css';
import { svgInput, sanitizeSvg, svgBlobUrl, toDataUri, bytes, formatBytes } from './_svg';

interface Item {
  name: string;
  input: string;
  output?: string;
  error?: string;
}

const mount: ToolMount = (root, ctx) => {
  ensureStyles({
    id: 'svgo',
    css: `.so-prev{display:grid;place-items:center;min-height:220px;border-radius:var(--radius);border:1px solid var(--border);background:var(--checker);padding:16px}
.so-prev img{max-width:100%;max-height:260px}
.so-lab{font-size:.78rem;font-weight:700;color:var(--text-3);margin-bottom:6px;display:flex;justify-content:space-between}`,
  });
  let items: Item[] = [];
  let urls: string[] = [];
  const opts = renderOptions(
    [
      { key: 'multipass', label: 'Multipass (smaller, a bit slower)', type: 'checkbox', default: true },
      { key: 'precision', label: 'Number precision', type: 'range', min: 0, max: 6, default: 3, format: (v) => `${v} decimals`, hint: 'Lower = smaller files, but shapes can shift.' },
      { key: 'ids', label: 'Clean up and shorten IDs', type: 'checkbox', default: true, hint: 'Turn off if CSS or JavaScript targets IDs inside the SVG.' },
      { key: 'dims', label: 'Remove width/height (keep viewBox)', type: 'checkbox', default: false, hint: 'Makes the SVG scale to its container.' },
      { key: 'title', label: 'Remove <title>', type: 'checkbox', default: false, hint: 'Titles help screen readers; keep them for meaningful icons.' },
      { key: 'xlink', label: 'Modernize xlink:href', type: 'checkbox', default: true },
      { key: 'scripts', label: 'Remove scripts and event handlers', type: 'checkbox', default: true },
      { key: 'shapes', label: 'Convert shapes to paths', type: 'checkbox', default: true },
      { key: 'sort', label: 'Sort attributes (better gzip)', type: 'checkbox', default: false },
      { key: 'pretty', label: 'Pretty print output', type: 'checkbox', default: false },
    ],
    debounce(() => run(), 150),
    { stack: true },
  );
  const out = h('div', { class: 'tk-col' });
  const code = codePanel('Optimized SVG');
  const stats = statGrid();
  const work = h('div');
  work.hidden = true;

  async function optimizeOne(text: string): Promise<string> {
    const { optimize } = await import('svgo/browser');
    const v = opts.values;
    const overrides: Record<string, false> = {};
    if (!v.ids) overrides.cleanupIds = false;
    if (!v.shapes) overrides.convertShapeToPath = false;
    const plugins: any[] = [{ name: 'preset-default', params: { overrides } }];
    if (v.dims) plugins.push('removeDimensions');
    if (v.title) plugins.push('removeTitle');
    if (v.xlink) plugins.push('removeXlink');
    if (v.scripts) plugins.push('removeScripts');
    if (v.sort) plugins.push('sortAttrs');
    const res = optimize(text, { multipass: v.multipass, floatPrecision: v.precision, js2svg: { pretty: v.pretty, indent: 2 }, plugins } as any);
    return res.data;
  }

  async function run() {
    if (!items.length) return;
    for (const it of items) {
      try {
        it.output = await optimizeOne(it.input);
        it.error = undefined;
      } catch (e: any) {
        it.output = undefined;
        it.error = (e?.message ?? String(e)).split('\n')[0];
      }
    }
    await render();
  }

  async function render() {
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls = [];
    work.hidden = !items.length;
    const ok = items.filter((i) => i.output);
    const before = ok.reduce((s, i) => s + bytes(i.input), 0);
    const after = ok.reduce((s, i) => s + bytes(i.output!), 0);
    stats.update([
      { label: 'Saved', value: before ? pct((1 - after / before) * 100, 1) : '—', big: true },
      { label: 'Original', value: formatBytes(before) },
      { label: 'Optimized', value: formatBytes(after) },
      { label: 'Files', value: String(items.length) },
    ]);
    if (items.length === 1) {
      const it = items[0];
      if (it.error || !it.output) {
        setChildren(out, notice(`Could not optimize: ${it.error}`, 'error'));
        code.update([]);
        return;
      }
      const [a, b] = await Promise.all([sanitizeSvg(it.input), sanitizeSvg(it.output)]);
      const ua = svgBlobUrl(a.svg);
      const ub = svgBlobUrl(b.svg);
      urls.push(ua, ub);
      setChildren(
        out,
        grid2(
          h('div', null, h('div', { class: 'so-lab' }, h('span', null, 'Before'), h('span', null, formatBytes(bytes(it.input)))), h('div', { class: 'so-prev' }, h('img', { src: ua, alt: 'Original' }))),
          h('div', null, h('div', { class: 'so-lab' }, h('span', null, 'After'), h('span', null, formatBytes(bytes(it.output)))), h('div', { class: 'so-prev' }, h('img', { src: ub, alt: 'Optimized' }))),
        ),
        h('div', { class: 'tk-row' }, button('Download SVG', { variant: 'primary', icon: 'download', onClick: () => downloadText(it.output!, `${baseName(it.name)}.min.svg`, 'image/svg+xml') })),
      );
      code.el.hidden = false;
      code.update([
        { label: 'SVG', code: it.output, filename: `${baseName(it.name)}.min.svg`, plain: true, wrap: !opts.values.pretty },
        { label: 'Data URI', code: toDataUri(it.output), filename: '', plain: true, wrap: true },
      ]);
    } else {
      code.el.hidden = true;
      const zipBtn = button('Download all (ZIP)', { variant: 'primary', icon: 'file-archive' });
      zipBtn.addEventListener('click', () => busy(zipBtn, () => downloadZip(ok.map((i) => ({ name: `${baseName(i.name)}.min.svg`, data: i.output! })), 'optimized-svgs.zip')));
      setChildren(
        out,
        h(
          'div',
          { class: 'tk-files' },
          items.map((it) =>
            h(
              'div',
              { class: 'tk-file' },
              h('span', { class: 'tk-file-name', title: it.name }, it.name),
              it.output
                ? h('span', { class: 'tk-file-size' }, `${formatBytes(bytes(it.input))} → ${formatBytes(bytes(it.output))} (−${pct((1 - bytes(it.output) / bytes(it.input)) * 100, 0)})`)
                : h('span', { class: 'tk-badge bad' }, it.error ?? 'failed'),
              it.output ? button('', { size: 'sm', icon: 'download', title: 'Download', onClick: () => downloadText(it.output!, `${baseName(it.name)}.min.svg`, 'image/svg+xml') }) : null,
            ),
          ),
        ),
        h('div', { class: 'tk-row' }, zipBtn),
      );
    }
  }

  const input = svgInput({
    ctx,
    multiple: true,
    onSvg: (list) => {
      items = list.map((l) => ({ name: l.name, input: l.text }));
      run();
    },
  });
  setChildren(work, sideLayout(panel('Options', opts.el), h('div', { class: 'tk-col' }, panel('Result', stats, h('div', { style: 'margin-top:12px' }, out)), code.el)));
  root.append(stack(panel(null, input.el), work));
  return () => urls.forEach((u) => URL.revokeObjectURL(u));
};

export default mount;
