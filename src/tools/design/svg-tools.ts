import type { ToolMount } from '../types';
import { h, panel, stack, setChildren, notice, button, range, numberInput, field, kv, downloadBlob, canvasToBlob, busy, toast, sideLayout, segmented, baseName } from '../../lib/ui';
import { ensureStyles, codePanel, n3 } from './_css';
import { svgInput, sanitizeSvg, parseSvg, svgBlobUrl, svgToCanvas, toDataUri, bytes, formatBytes } from './_svg';

const mount: ToolMount = (root, ctx) => {
  ensureStyles({
    id: 'svgview',
    css: `.sv-view{position:relative;min-height:380px;max-height:640px;overflow:auto;border-radius:var(--radius);border:1px solid var(--border);display:grid;place-items:center;padding:24px}
.sv-view[data-bg=checker]{background:var(--checker)}.sv-view[data-bg=white]{background:#fff}.sv-view[data-bg=black]{background:#111}.sv-view[data-bg=grid]{background:var(--surface-2);background-image:linear-gradient(color-mix(in srgb,var(--text) 7%,transparent) 1px,transparent 1px),linear-gradient(90deg,color-mix(in srgb,var(--text) 7%,transparent) 1px,transparent 1px);background-size:16px 16px}
.sv-view img{display:block;max-width:none;image-rendering:auto}`,
  });
  let svg = '';
  let name = 'image.svg';
  let info: ReturnType<typeof parseSvg> | null = null;
  let url = '';
  const view = h('div', { class: 'sv-view', dataset: { bg: 'checker' } });
  const img = h('img', { alt: 'SVG preview' });
  const zoomLbl = h('span', { class: 'tk-val' }, '100%');
  const zoom = range({ min: 10, max: 800, step: 5, value: 100, onInput: () => applyZoom() });
  const fit = button('Fit', { size: 'sm', variant: 'ghost', onClick: () => fitZoom() });
  const bg = segmented(
    [
      { value: 'checker', label: 'Transparent' },
      { value: 'white', label: 'White' },
      { value: 'black', label: 'Black' },
      { value: 'grid', label: 'Grid' },
    ],
    { value: 'checker', onChange: (v) => (view.dataset.bg = v) },
  );
  const facts = h('div');
  const warn = h('div');
  const code = codePanel('Code');
  const scaleIn = numberInput({ value: 2, min: 0.1, max: 16, step: 0.5 });
  const pngInfo = h('span', { class: 'tk-hint' });
  const pngBtn = button('Download PNG', {
    variant: 'primary',
    icon: 'download',
    onClick: () =>
      busy(pngBtn, async () => {
        if (!info) return;
        const s = Number(scaleIn.value);
        if (!(s > 0)) return toast('Enter a scale above 0', 'error');
        const w = Math.round(info.width * s);
        const hh = Math.round(info.height * s);
        if (w * hh > 120e6) return toast('That size is too large; lower the scale', 'error');
        const c = await svgToCanvas(svg, w, hh);
        downloadBlob(await canvasToBlob(c), `${baseName(name)}.png`);
      }),
  });
  scaleIn.addEventListener('input', () => updatePngInfo());
  const work = h('div', { class: 'tk-col' });
  work.hidden = true;

  function updatePngInfo() {
    if (!info) return;
    const s = Number(scaleIn.value);
    pngInfo.textContent = s > 0 ? `${Math.round(info.width * s)} × ${Math.round(info.height * s)} px` : '';
  }
  function applyZoom() {
    if (!info) return;
    const z = Number(zoom.value) / 100;
    zoomLbl.textContent = Math.round(z * 100) + '%';
    img.style.width = info.width * z + 'px';
    img.style.height = info.height * z + 'px';
  }
  function fitZoom() {
    if (!info) return;
    const avail = Math.max(200, view.clientWidth - 48);
    const z = Math.min(4, Math.max(0.1, Math.min(avail / info.width, 560 / info.height)));
    zoom.value = String(Math.round(z * 100));
    applyZoom();
  }

  async function load(text: string, n: string) {
    try {
      const s = await sanitizeSvg(text);
      info = parseSvg(s.svg);
      svg = s.svg;
      name = n;
      if (url) URL.revokeObjectURL(url);
      url = svgBlobUrl(svg);
      img.src = url;
      setChildren(view, img);
      work.hidden = false;
      const count = info.doc.getElementsByTagName('*').length;
      setChildren(
        facts,
        kv([
          ['File', n],
          ['Size', `${formatBytes(bytes(text))}${bytes(text) !== bytes(svg) ? ` (sanitized: ${formatBytes(bytes(svg))})` : ''}`],
          ['Rendered size', `${n3(info.width, 2)} × ${n3(info.height, 2)} px`],
          ['width / height', `${info.widthAttr ?? '—'} / ${info.heightAttr ?? '—'}`],
          ['viewBox', info.viewBox ? info.viewBox.join(' ') : 'none (scaling may not work as expected)'],
          ['Elements', String(count)],
        ]),
      );
      setChildren(
        warn,
        s.removed.length
          ? notice(`For your safety, ${s.removed.length} potentially unsafe item${s.removed.length > 1 ? 's were' : ' was'} removed before display (${[...new Set(s.removed)].slice(0, 6).join(', ')}). The preview is shown as an image, so no code from the file can run.`, 'warn')
          : notice('No scripts or unsafe content found. The preview is shown as an image.', 'success'),
      );
      code.update([
        { label: 'Sanitized SVG', code: svg, filename: `${baseName(n)}.svg`, plain: true, wrap: true },
        { label: 'Data URI', code: toDataUri(svg), filename: '', plain: true, wrap: true },
        { label: 'Base64', code: toDataUri(svg, true), filename: '', plain: true, wrap: true },
        { label: 'CSS background', code: `.icon {\n  background-image: url("${toDataUri(svg)}");\n  background-repeat: no-repeat;\n  background-size: contain;\n}`, filename: 'icon.css', wrap: true },
        { label: '<img> tag', code: `<img src="${toDataUri(svg)}" width="${Math.round(info.width)}" height="${Math.round(info.height)}" alt="">`, filename: '', plain: true, wrap: true },
      ]);
      updatePngInfo();
      requestAnimationFrame(fitZoom);
    } catch (e: any) {
      work.hidden = true;
      toast(e?.message ?? String(e), 'error', 4500);
    }
  }

  const input = svgInput({ ctx, onSvg: (items) => load(items[0].text, items[0].name) });
  root.append(
    stack(
      panel(null, input.el),
      work,
    ),
  );
  setChildren(
    work,
    sideLayout(
      h('div', { class: 'tk-col' }, panel('Details', facts), warn, panel('Export PNG', h('div', { class: 'tk-row', style: 'align-items:flex-end' }, h('div', { style: 'width:120px' }, field('Scale', scaleIn)), pngInfo), h('div', { class: 'tk-row', style: 'margin-top:10px' }, pngBtn))),
      h(
        'div',
        { class: 'tk-col' },
        panel({ title: 'Preview', actions: [bg] }, view, h('div', { class: 'tk-row', style: 'margin-top:10px;flex-wrap:nowrap' }, h('span', { class: 'tk-hint' }, 'Zoom'), zoom, zoomLbl, fit)),
        code.el,
      ),
    ),
  );
  return () => url && URL.revokeObjectURL(url);
};

export default mount;
