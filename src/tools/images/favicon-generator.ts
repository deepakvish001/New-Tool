/**
 * Favicon Generator: one image in, a complete favicon package out
 * (favicon.ico, PNGs, apple-touch-icon, Android icons, webmanifest, HTML snippet).
 */
import type { ToolMount } from '../types';
import { renderOptions } from '../../lib/options';
import {
  h,
  stack,
  panel,
  button,
  busy,
  dropzone,
  loadImage,
  toast,
  createCanvas,
  downloadBlob,
  downloadZip,
  progressBar,
  debounce,
  baseName,
} from '../../lib/ui';
import { scaleSmooth, roundRectPath, canvasPngBytes } from './_fx-core';
import { buildIco } from './_fx-ico';
import { buildFaviconFiles, faviconPreview, codePanels, type IconVariant, type PackageCfg } from './_fx-favicon';

function sampleLogo(): HTMLCanvasElement {
  const s = 512;
  const c = createCanvas(s, s);
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, s, s);
  gr.addColorStop(0, '#7b6cff');
  gr.addColorStop(1, '#ff6fb1');
  g.fillStyle = gr;
  roundRectPath(g, 0, 0, s, s, s * 0.22);
  g.fill();
  g.fillStyle = '#fff';
  g.beginPath();
  g.moveTo(s * 0.5, s * 0.2);
  g.lineTo(s * 0.8, s * 0.74);
  g.lineTo(s * 0.2, s * 0.74);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.55)';
  g.beginPath();
  g.arc(s * 0.5, s * 0.6, s * 0.11, 0, Math.PI * 2);
  g.fill();
  return c;
}

const mount: ToolMount = (root, ctx) => {
  let src: HTMLImageElement | HTMLCanvasElement = sampleLogo();
  let isSvg = false;
  let svgBlob: Blob | null = null;
  let fileName = 'favicon';
  let usingSample = true;
  const scaledCache = new Map<string, HTMLCanvasElement>();

  const iconOpts = renderOptions(
    [
      { key: 'fit', label: 'Fit', type: 'segmented', default: 'contain', options: [{ value: 'contain', label: 'Fit inside' }, { value: 'cover', label: 'Fill (crop)' }] },
      { key: 'padding', label: 'Padding', type: 'range', min: 0, max: 30, default: 0, unit: '%' },
      { key: 'bg', label: 'Background', type: 'segmented', default: 'transparent', options: [{ value: 'transparent', label: 'Transparent' }, { value: 'solid', label: 'Colour' }] },
      { key: 'bgColor', label: 'Background colour', type: 'color', default: '#ffffff', showIf: (v) => v.bg === 'solid' },
      { key: 'shape', label: 'Shape', type: 'segmented', default: 'square', options: [{ value: 'square', label: 'Square' }, { value: 'rounded', label: 'Rounded' }, { value: 'circle', label: 'Circle' }] },
      { key: 'radius', label: 'Corner radius', type: 'range', min: 4, max: 45, default: 20, unit: '%', showIf: (v) => v.shape === 'rounded' },
      { key: 'appleBg', label: 'Background for Apple / maskable icons', type: 'color', default: '#ffffff', hint: 'iOS fills transparent areas with black, so home-screen icons need a solid background.', showIf: (v) => v.bg !== 'solid' },
    ],
    () => refresh(),
    { stack: true },
  );
  const siteOpts = renderOptions(
    [
      { key: 'name', label: 'Site / app name', type: 'text', default: 'My Website' },
      { key: 'shortName', label: 'Short name (home screen)', type: 'text', default: 'Website' },
      { key: 'themeColor', label: 'Theme colour', type: 'color', default: '#6d5efc' },
      { key: 'bgColor', label: 'Splash background', type: 'color', default: '#ffffff' },
      { key: 'prefix', label: 'Path on your site', type: 'text', default: '/', placeholder: '/', hint: 'Where you will upload the files, e.g. / or /assets/icons/' },
      { key: 'maskable', label: 'Include Android maskable icon', type: 'checkbox', default: true },
      { key: 'extra', label: 'Extra PNG sizes (64–384 px)', type: 'checkbox', default: false },
    ],
    () => refresh(),
    { stack: true },
  );

  function scaled(w: number, h2: number) {
    const key = `${w}x${h2}`;
    let c = scaledCache.get(key);
    if (!c) {
      c = scaleSmooth(src, w, h2);
      if (scaledCache.size > 40) scaledCache.clear();
      scaledCache.set(key, c);
    }
    return c;
  }

  function render(size: number, variant: IconVariant): HTMLCanvasElement {
    const v = iconOpts.values;
    const c = createCanvas(size, size);
    const g = c.getContext('2d')!;
    const opaque = variant !== 'plain';
    const bg = v.bg === 'solid' ? v.bgColor : opaque ? v.appleBg : null;
    const shape = opaque ? 'square' : v.shape;
    const path = () => {
      if (shape === 'circle') {
        g.beginPath();
        g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
      } else if (shape === 'rounded') roundRectPath(g, 0, 0, size, size, (size * v.radius) / 100);
      else {
        g.beginPath();
        g.rect(0, 0, size, size);
      }
    };
    if (bg) {
      path();
      g.fillStyle = bg;
      g.fill();
    }
    g.save();
    path();
    g.clip();
    let pad = (v.padding / 100) * size;
    if (variant === 'maskable') pad = size * 0.1 + pad * 0.8;
    const box = size - 2 * pad;
    const iw = (src as HTMLImageElement).naturalWidth || src.width || 512;
    const ih = (src as HTMLImageElement).naturalHeight || src.height || 512;
    const k = v.fit === 'cover' ? Math.max(box / iw, box / ih) : Math.min(box / iw, box / ih);
    const dw = Math.max(1, Math.round(iw * k)), dh = Math.max(1, Math.round(ih * k));
    const dx = (size - dw) / 2, dy = (size - dh) / 2;
    g.imageSmoothingQuality = 'high';
    if (isSvg) g.drawImage(src, dx, dy, dw, dh);
    else g.drawImage(dw < iw / 1.5 ? scaled(dw, dh) : src, dx, dy, dw, dh);
    g.restore();
    return c;
  }

  const pkgCfg = (): PackageCfg => ({
    name: siteOpts.values.name,
    shortName: siteOpts.values.shortName,
    themeColor: siteOpts.values.themeColor,
    bgColor: siteOpts.values.bgColor,
    prefix: siteOpts.values.prefix,
    maskable: siteOpts.values.maskable,
    extraSizes: siteOpts.values.extra,
    svg: isSvg ? svgBlob : null,
  });

  const prev = faviconPreview();
  const code = codePanels();
  const status = h('div', { class: 'tk-hint' });
  const refresh = debounce(() => {
    prev.update(render, siteOpts.values.name, siteOpts.values.shortName, siteOpts.values.maskable);
    code.update(pkgCfg());
    status.textContent = usingSample ? 'Showing a sample logo. Add your own image above (a square PNG or SVG of 512 px or more works best).' : '';
  }, 60);

  const prog = progressBar();
  prog.hidden = true;
  const zipBtn = button('Download favicon package (ZIP)', {
    variant: 'primary',
    icon: 'file-archive',
    size: 'lg',
    onClick: () =>
      busy(zipBtn, async () => {
        prog.hidden = false;
        try {
          const files = await buildFaviconFiles(render, pkgCfg(), (f) => prog.set(f));
          await downloadZip(files, `${fileName}-favicons.zip`);
          toast(`ZIP with ${files.length} files downloaded`);
        } catch (e: any) {
          toast(e?.message ?? String(e), 'error', 4000);
        } finally {
          prog.hidden = true;
        }
      }, 'Building…'),
  });
  const icoBtn = button('favicon.ico only', {
    icon: 'download',
    onClick: () =>
      busy(icoBtn, async () => {
        const ico = await buildIco([16, 32, 48].map((s) => render(s, 'plain')));
        downloadBlob(new Blob([ico as BlobPart], { type: 'image/x-icon' }), 'favicon.ico');
      }),
  });
  const pngBtn = button('PNG 512 px', {
    icon: 'download',
    onClick: () => busy(pngBtn, async () => downloadBlob(new Blob([(await canvasPngBytes(render(512, 'plain'))) as BlobPart], { type: 'image/png' }), `${fileName}-512.png`)),
  });

  const drop = dropzone({
    accept: 'image/*,.svg',
    ctx,
    label: 'Drop your logo or image here, or click to choose',
    hint: 'PNG, SVG, JPEG, WebP · square images of 512 px or more work best · stays on your device',
    onFiles: async (files) => {
      const f = files[0];
      try {
        const img = await loadImage(f);
        if (src instanceof HTMLImageElement) URL.revokeObjectURL(src.src);
        isSvg = f.type === 'image/svg+xml' || /\.svg$/i.test(f.name);
        svgBlob = isSvg ? f : null;
        if (isSvg && !img.naturalWidth) {
          img.width = 512;
          img.height = 512;
        }
        src = img;
        scaledCache.clear();
        usingSample = false;
        fileName = baseName(f.name) || 'favicon';
        drop.classList.add('compact');
        refresh();
      } catch (e: any) {
        toast(e.message, 'error', 4000);
      }
    },
  });

  root.append(
    stack(
      drop,
      h(
        'div',
        { class: 'tk-side' },
        h(
          'div',
          { class: 'tk-col' },
          panel('Icon', iconOpts.el),
          panel('Site details', siteOpts.el),
        ),
        h(
          'div',
          { class: 'tk-col' },
          panel({ title: 'Preview' }, status, prev.el),
          panel(
            'Download',
            h('div', { class: 'tk-row' }, zipBtn, icoBtn, pngBtn),
            prog,
            h(
              'p',
              { class: 'tk-hint', style: 'margin:10px 0 0' },
              'The ZIP contains favicon.ico (16, 32, 48 px), favicon PNGs, apple-touch-icon.png (180 px), Android icons (192 and 512 px), an optional maskable icon, site.webmanifest and the HTML snippet below.',
            ),
          ),
        ),
      ),
      code.el,
    ),
  );
  refresh();
};

export default mount;
