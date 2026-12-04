/**
 * App Icon Generator: iOS / Android / macOS / web icon sets from one image, as a ZIP.
 */
import type { ToolMount } from '../types';
import { renderOptions } from '../../lib/options';
import { h, stack, panel, button, busy, dropzone, toast, createCanvas, downloadZip, progressBar, setChildren, debounce, baseName } from '../../lib/ui';
import { roundRectPath, canvasPngBytes } from './_fx-core';
import { IconSource } from './_fx-iconsrc';

type Kind = 'ios' | 'square' | 'legacy' | 'round' | 'fg' | 'mac' | 'maskable';

function sampleIcon(): HTMLCanvasElement {
  const s = 1024;
  const c = createCanvas(s, s);
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(s / 2, s / 2, s * 0.36, 0, Math.PI * 2);
  g.fill();
  const gr = g.createLinearGradient(s * 0.3, s * 0.3, s * 0.7, s * 0.7);
  gr.addColorStop(0, '#7b6cff');
  gr.addColorStop(1, '#ff6fb1');
  g.fillStyle = gr;
  g.beginPath();
  g.arc(s / 2, s / 2, s * 0.24, 0, Math.PI * 2);
  g.fill();
  return c;
}

const IOS: [number, string, number, string][] = [
  // [points, idiom, scale, size label]
  [20, 'iphone', 2, '20x20'],
  [20, 'iphone', 3, '20x20'],
  [29, 'iphone', 2, '29x29'],
  [29, 'iphone', 3, '29x29'],
  [40, 'iphone', 2, '40x40'],
  [40, 'iphone', 3, '40x40'],
  [60, 'iphone', 2, '60x60'],
  [60, 'iphone', 3, '60x60'],
  [20, 'ipad', 1, '20x20'],
  [20, 'ipad', 2, '20x20'],
  [29, 'ipad', 1, '29x29'],
  [29, 'ipad', 2, '29x29'],
  [40, 'ipad', 1, '40x40'],
  [40, 'ipad', 2, '40x40'],
  [76, 'ipad', 1, '76x76'],
  [76, 'ipad', 2, '76x76'],
  [83.5, 'ipad', 2, '83.5x83.5'],
  [1024, 'ios-marketing', 1, '1024x1024'],
];
const ANDROID: [string, number][] = [
  ['mdpi', 48],
  ['hdpi', 72],
  ['xhdpi', 96],
  ['xxhdpi', 144],
  ['xxxhdpi', 192],
];
const MAC: [number, number][] = [
  [16, 1], [16, 2], [32, 1], [32, 2], [128, 1], [128, 2], [256, 1], [256, 2], [512, 1], [512, 2],
];

const mount: ToolMount = (root, ctx) => {
  const source = new IconSource(sampleIcon());
  let usingSample = true;
  const platforms = renderOptions(
    [
      { key: 'ios', label: 'iOS / iPadOS (AppIcon.appiconset)', type: 'checkbox', default: true },
      { key: 'android', label: 'Android (mipmaps + adaptive icon)', type: 'checkbox', default: true },
      { key: 'mac', label: 'macOS (AppIcon.appiconset)', type: 'checkbox', default: false },
      { key: 'web', label: 'Web / PWA (192, 512, maskable)', type: 'checkbox', default: true },
    ],
    () => refresh(),
    { stack: true },
  );
  const opts = renderOptions(
    [
      { key: 'bg', label: 'Background colour', type: 'color', default: '#1f1b3a', hint: 'iOS and store icons must be opaque; transparent areas are filled with this colour.' },
      { key: 'padding', label: 'Padding', type: 'range', min: 0, max: 35, default: 10, unit: '%' },
      { key: 'fit', label: 'Fit', type: 'segmented', default: 'contain', options: [{ value: 'contain', label: 'Fit inside' }, { value: 'cover', label: 'Fill (crop)' }] },
      { key: 'legacyShape', label: 'Android legacy icon shape', type: 'segmented', default: 'rounded', options: [{ value: 'square', label: 'Square' }, { value: 'rounded', label: 'Rounded' }, { value: 'circle', label: 'Circle' }] },
      { key: 'fgScale', label: 'Android adaptive foreground size', type: 'range', min: 40, max: 100, default: 72, unit: '%', hint: 'Keep the logo inside the safe zone so launchers can crop to any shape.' },
      { key: 'macShape', label: 'macOS: draw rounded-square template', type: 'checkbox', default: true },
    ],
    () => refresh(),
    { stack: true },
  );

  function render(size: number, kind: Kind): HTMLCanvasElement {
    const v = opts.values;
    const c = createCanvas(size, size);
    const g = c.getContext('2d')!;
    const pad = (v.padding / 100) * size;
    const content = (x: number, y: number, s: number, p: number) => source.draw(g, x + p, y + p, s - 2 * p, s - 2 * p, v.fit);
    if (kind === 'ios' || kind === 'square') {
      g.fillStyle = v.bg;
      g.fillRect(0, 0, size, size);
      content(0, 0, size, pad);
    } else if (kind === 'legacy' || kind === 'round') {
      const shape = kind === 'round' ? 'circle' : v.legacyShape;
      const inset = size * 0.04;
      const s = size - 2 * inset;
      g.save();
      if (shape === 'circle') {
        g.beginPath();
        g.arc(size / 2, size / 2, s / 2, 0, Math.PI * 2);
      } else roundRectPath(g, inset, inset, s, s, shape === 'rounded' ? s * 0.18 : s * 0.04);
      g.fillStyle = v.bg;
      g.fill();
      g.clip();
      content(inset, inset, s, (v.padding / 100) * s + (shape === 'circle' ? s * 0.06 : 0));
      g.restore();
    } else if (kind === 'fg') {
      // 108dp canvas; the safe zone is the central 66dp circle.
      const box = size * (66 / 108) * (v.fgScale / 100) * 1.08;
      content((size - box) / 2, (size - box) / 2, box, 0);
    } else if (kind === 'maskable') {
      g.fillStyle = v.bg;
      g.fillRect(0, 0, size, size);
      content(0, 0, size, size * 0.1 + pad * 0.8);
    } else if (kind === 'mac') {
      if (v.macShape) {
        const s = size * (824 / 1024);
        const o = (size - s) / 2;
        g.save();
        g.shadowColor = 'rgba(0,0,0,0.3)';
        g.shadowBlur = size * 0.02;
        g.shadowOffsetY = size * 0.01;
        roundRectPath(g, o, o, s, s, size * (185 / 1024));
        g.fillStyle = v.bg;
        g.fill();
        g.restore();
        g.save();
        roundRectPath(g, o, o, s, s, size * (185 / 1024));
        g.clip();
        content(o, o, s, (v.padding / 100) * s);
        g.restore();
      } else {
        content(0, 0, size, pad);
      }
    }
    return c;
  }

  async function buildFiles(progress: (f: number) => void) {
    const p = platforms.values;
    const v = opts.values;
    const files: { name: string; data: Uint8Array | string }[] = [];
    const png = async (s: number, k: Kind) => canvasPngBytes(render(s, k));
    let step = 0;
    const total = (p.ios ? IOS.length : 0) + (p.android ? 16 : 0) + (p.mac ? MAC.length : 0) + (p.web ? 3 : 0);
    const tick = () => progress(++step / Math.max(1, total));
    if (p.ios) {
      const images: any[] = [];
      const written = new Set<string>();
      for (const [pt, idiom, scale, label] of IOS) {
        const px = Math.round(pt * scale);
        const filename = idiom === 'ios-marketing' ? 'Icon-App-1024x1024@1x.png' : `Icon-App-${label}@${scale}x.png`;
        if (!written.has(filename)) {
          files.push({ name: `ios/AppIcon.appiconset/${filename}`, data: await png(px, 'ios') });
          written.add(filename);
        }
        images.push({ size: label, idiom, filename, scale: `${scale}x` });
        tick();
      }
      files.push({ name: 'ios/AppIcon.appiconset/Contents.json', data: JSON.stringify({ images, info: { version: 1, author: 'xcode' } }, null, 2) });
    }
    if (p.android) {
      for (const [d, s] of ANDROID) {
        files.push({ name: `android/res/mipmap-${d}/ic_launcher.png`, data: await png(s, 'legacy') });
        files.push({ name: `android/res/mipmap-${d}/ic_launcher_round.png`, data: await png(s, 'round') });
        files.push({ name: `android/res/mipmap-${d}/ic_launcher_foreground.png`, data: await png(Math.round((s * 108) / 48), 'fg') });
        tick();
        tick();
        tick();
      }
      const xml = `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n`;
      files.push({ name: 'android/res/mipmap-anydpi-v26/ic_launcher.xml', data: xml });
      files.push({ name: 'android/res/mipmap-anydpi-v26/ic_launcher_round.xml', data: xml });
      files.push({ name: 'android/res/values/ic_launcher_background.xml', data: `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${String(v.bg).toUpperCase()}</color>\n</resources>\n` });
      files.push({ name: 'android/playstore-icon.png', data: await png(512, 'square') });
      tick();
    }
    if (p.mac) {
      const images: any[] = [];
      for (const [pt, scale] of MAC) {
        const filename = `icon_${pt}x${pt}${scale === 2 ? '@2x' : ''}.png`;
        files.push({ name: `macos/AppIcon.appiconset/${filename}`, data: await png(pt * scale, 'mac') });
        images.push({ size: `${pt}x${pt}`, idiom: 'mac', filename, scale: `${scale}x` });
        tick();
      }
      files.push({ name: 'macos/AppIcon.appiconset/Contents.json', data: JSON.stringify({ images, info: { version: 1, author: 'xcode' } }, null, 2) });
    }
    if (p.web) {
      files.push({ name: 'web/icon-192.png', data: await png(192, 'square') });
      tick();
      files.push({ name: 'web/icon-512.png', data: await png(512, 'square') });
      tick();
      files.push({ name: 'web/icon-maskable-512.png', data: await png(512, 'maskable') });
      tick();
    }
    files.push({ name: 'README.txt', data: readme(p) });
    return files;
  }
  function readme(p: Record<string, any>) {
    const lines = ['App icons generated with ToolNest (all processing done in your browser).', ''];
    if (p.ios) lines.push('ios/AppIcon.appiconset  -> drag into Assets.xcassets in Xcode (replace the existing AppIcon).');
    if (p.android) lines.push('android/res              -> copy the folders into app/src/main/res of your Android project.', 'android/playstore-icon.png -> 512 x 512 icon for the Google Play listing.');
    if (p.mac) lines.push('macos/AppIcon.appiconset -> drag into Assets.xcassets of your macOS target.');
    if (p.web) lines.push('web/                     -> reference icon-192.png, icon-512.png and icon-maskable-512.png in your web app manifest.');
    return lines.join('\n') + '\n';
  }

  const previewHost = h('div', {
    style: 'display:flex;flex-wrap:wrap;gap:22px;padding:22px;border-radius:var(--radius);background:linear-gradient(135deg,#2b5876,#4e4376);align-items:flex-end',
  });
  const status = h('div', { class: 'tk-hint' });
  const label = (t: string) => h('span', { style: 'color:#fff;font:500 11px system-ui;text-shadow:0 1px 2px rgba(0,0,0,.4)' }, t);
  const tile = (c: HTMLCanvasElement, px: number, css: string, t: string) => {
    c.style.width = px + 'px';
    c.style.height = px + 'px';
    c.style.cssText += css;
    return h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:6px' }, c, label(t));
  };
  const refresh = debounce(() => {
    const p = platforms.values;
    const items: HTMLElement[] = [];
    if (p.ios) items.push(tile(render(180, 'ios'), 64, 'border-radius:14px;box-shadow:0 4px 12px rgba(0,0,0,.3)', 'iOS'));
    if (p.android) {
      items.push(tile(render(192, 'legacy'), 64, '', 'Android'));
      items.push(tile(render(192, 'round'), 64, '', 'Round'));
      // adaptive preview: foreground over background, masked as a squircle
      const a = createCanvas(216, 216);
      const g = a.getContext('2d')!;
      g.fillStyle = opts.values.bg;
      g.fillRect(0, 0, 216, 216);
      g.drawImage(render(216, 'fg'), 0, 0);
      items.push(tile(a, 64, 'border-radius:32%;box-shadow:0 4px 12px rgba(0,0,0,.3)', 'Adaptive'));
    }
    if (p.mac) items.push(tile(render(256, 'mac'), 80, '', 'macOS'));
    if (p.web) items.push(tile(render(192, 'maskable'), 64, 'border-radius:50%;box-shadow:0 4px 12px rgba(0,0,0,.3)', 'PWA maskable'));
    setChildren(previewHost, items.length ? items : label('Choose at least one platform.'));
    status.textContent = usingSample
      ? 'Showing a sample icon. Add your own square image (1024 × 1024 px recommended).'
      : `${source.w} × ${source.h}px source${source.w < 1024 && !source.isSvg ? ' · 1024 px or larger is recommended for sharp store icons' : ''}`;
  }, 40);

  const prog = progressBar();
  prog.hidden = true;
  const dl = button('Download icon set (ZIP)', {
    variant: 'primary',
    icon: 'file-archive',
    size: 'lg',
    onClick: () =>
      busy(dl, async () => {
        const p = platforms.values;
        if (!p.ios && !p.android && !p.mac && !p.web) return toast('Choose at least one platform', 'error');
        prog.hidden = false;
        try {
          const files = await buildFiles((f) => prog.set(f));
          await downloadZip(files, `${baseName(source.file?.name ?? 'app')}-icons.zip`);
          toast(`ZIP with ${files.length} files downloaded`);
        } finally {
          prog.hidden = true;
        }
      }, 'Building…'),
  });
  const drop = dropzone({
    accept: 'image/*,.svg',
    ctx,
    label: 'Drop your app icon artwork here, or click to choose',
    hint: 'PNG or SVG, 1024 × 1024 px recommended · stays on your device',
    onFiles: async (f) => {
      try {
        await source.load(f[0]);
        usingSample = false;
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
        h('div', { class: 'tk-col' }, panel('Platforms', platforms.el), panel('Icon options', opts.el)),
        h(
          'div',
          { class: 'tk-col' },
          panel('Preview', previewHost, h('div', { style: 'margin-top:8px' }, status)),
          panel(
            'Download',
            dl,
            prog,
            h('p', { class: 'tk-hint', style: 'margin:10px 0 0' }, 'Includes every size Xcode and Android Studio expect, Contents.json files, adaptive-icon XML, a Play Store 512 px icon and a README explaining where each folder goes.'),
          ),
        ),
      ),
    ),
  );
  refresh();
};

export default mount;
