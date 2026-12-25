/**
 * Favicon package builder + previews shared by Favicon Generator and Letter/Emoji Favicon.
 */
import { h, setChildren, codeBlock, copyButton, panel } from '../../lib/ui';
import { canvasPngBytes } from './_fx-core';
import { buildIco } from './_fx-ico';

export type IconVariant = 'plain' | 'apple' | 'maskable';
export type IconRenderer = (size: number, variant: IconVariant) => HTMLCanvasElement;

export interface PackageCfg {
  name: string;
  shortName: string;
  themeColor: string;
  bgColor: string;
  prefix: string;
  maskable: boolean;
  extraSizes: boolean;
  /** Optional SVG favicon content. */
  svg?: string | Blob | null;
}

const EXTRA = [64, 96, 128, 256, 384];

function cleanPrefix(p: string) {
  let s = (p || '/').trim();
  if (!s) s = '/';
  if (!s.endsWith('/')) s += '/';
  return s;
}

export function manifestJson(cfg: PackageCfg): string {
  const p = cleanPrefix(cfg.prefix);
  const icons: any[] = [
    { src: `${p}android-chrome-192x192.png`, sizes: '192x192', type: 'image/png' },
    { src: `${p}android-chrome-512x512.png`, sizes: '512x512', type: 'image/png' },
  ];
  if (cfg.maskable) icons.push({ src: `${p}maskable-icon-512x512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' });
  return JSON.stringify(
    {
      name: cfg.name || 'My Website',
      short_name: cfg.shortName || cfg.name || 'Website',
      icons,
      theme_color: cfg.themeColor,
      background_color: cfg.bgColor,
      display: 'standalone',
      start_url: p,
    },
    null,
    2,
  );
}

export function faviconSnippet(cfg: PackageCfg): string {
  const p = cleanPrefix(cfg.prefix);
  return [
    `<link rel="icon" href="${p}favicon.ico" sizes="48x48">`,
    cfg.svg ? `<link rel="icon" href="${p}favicon.svg" type="image/svg+xml">` : null,
    `<link rel="icon" type="image/png" sizes="32x32" href="${p}favicon-32x32.png">`,
    `<link rel="icon" type="image/png" sizes="16x16" href="${p}favicon-16x16.png">`,
    `<link rel="apple-touch-icon" sizes="180x180" href="${p}apple-touch-icon.png">`,
    `<link rel="manifest" href="${p}site.webmanifest">`,
    `<meta name="theme-color" content="${cfg.themeColor}">`,
  ]
    .filter(Boolean)
    .join('\n');
}

/** All files of a favicon package. */
export async function buildFaviconFiles(render: IconRenderer, cfg: PackageCfg, progress?: (f: number) => void) {
  const files: { name: string; data: Uint8Array | string | Blob }[] = [];
  const ico = await buildIco([16, 32, 48].map((s) => render(s, 'plain')));
  files.push({ name: 'favicon.ico', data: ico });
  progress?.(0.2);
  for (const s of [16, 32, 48]) files.push({ name: `favicon-${s}x${s}.png`, data: await canvasPngBytes(render(s, 'plain')) });
  files.push({ name: 'apple-touch-icon.png', data: await canvasPngBytes(render(180, 'apple')) });
  progress?.(0.45);
  files.push({ name: 'android-chrome-192x192.png', data: await canvasPngBytes(render(192, 'plain')) });
  files.push({ name: 'android-chrome-512x512.png', data: await canvasPngBytes(render(512, 'plain')) });
  progress?.(0.7);
  if (cfg.maskable) files.push({ name: 'maskable-icon-512x512.png', data: await canvasPngBytes(render(512, 'maskable')) });
  if (cfg.extraSizes) for (const s of EXTRA) files.push({ name: `favicon-${s}x${s}.png`, data: await canvasPngBytes(render(s, 'plain')) });
  if (cfg.svg) files.push({ name: 'favicon.svg', data: cfg.svg });
  files.push({ name: 'site.webmanifest', data: manifestJson(cfg) });
  files.push({ name: 'favicon-snippet.html', data: faviconSnippet(cfg) + '\n' });
  progress?.(1);
  return files;
}

/** Live previews: browser tabs (light/dark), home-screen icons and actual-size icons. */
export function faviconPreview() {
  const el = h('div', { class: 'tk-col' });
  const tabsHost = h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px' });
  const homeHost = h('div');
  const sizesHost = h('div', { style: 'display:flex;flex-wrap:wrap;align-items:flex-end;gap:16px;padding:14px;border-radius:var(--radius);border:1px solid var(--border);background:var(--checker)' });
  el.append(
    h('div', { class: 'tk-label' }, 'In a browser tab'),
    tabsHost,
    h('div', { class: 'tk-label', style: 'margin-top:6px' }, 'On a phone home screen'),
    homeHost,
    h('div', { class: 'tk-label', style: 'margin-top:6px' }, 'Actual pixel sizes'),
    sizesHost,
  );
  const cssSize = (c: HTMLCanvasElement, px: number) => {
    c.style.width = px + 'px';
    c.style.height = px + 'px';
    c.style.flex = '0 0 auto';
    return c;
  };
  function tab(dark: boolean, icon: HTMLCanvasElement, title: string) {
    const c = dark
      ? { strip: '#202124', tab: '#35363a', text: '#e8eaed', pill: '#202124', sub: '#9aa0a6' }
      : { strip: '#dee1e6', tab: '#ffffff', text: '#202124', pill: '#f1f3f4', sub: '#5f6368' };
    return h(
      'div',
      { style: `background:${c.strip};border-radius:12px;padding:8px 8px 0;overflow:hidden;border:1px solid var(--border)` },
      h(
        'div',
        { style: 'display:flex;gap:6px;align-items:flex-end' },
        h(
          'div',
          { style: `display:flex;align-items:center;gap:8px;background:${c.tab};color:${c.text};border-radius:9px 9px 0 0;padding:8px 12px;font:500 13.5px/1.2 system-ui,sans-serif;min-width:0;flex:0 1 200px` },
          cssSize(icon, 16),
          h('span', { style: 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1' }, title || 'My Website'),
          h('span', { style: `color:${c.sub};font-size:14px` }, '×'),
        ),
        h('span', { style: `color:${c.sub};padding:0 4px 8px;font:14px system-ui` }, '+'),
      ),
      h(
        'div',
        { style: `background:${c.tab};padding:7px 10px;display:flex;align-items:center;gap:10px;color:${c.sub};font:13.5px system-ui` },
        h('span', null, '←  →  ⟳'),
        h('span', { style: `flex:1;background:${c.pill};border-radius:999px;padding:5px 12px;color:${c.text}` }, 'example.com'),
      ),
    );
  }
  function homeIcon(icon: HTMLCanvasElement, label: string, shape: 'ios' | 'circle') {
    cssSize(icon, 60);
    icon.style.borderRadius = shape === 'ios' ? '14px' : '50%';
    icon.style.boxShadow = '0 4px 10px rgba(0,0,0,.25)';
    return h(
      'div',
      { style: 'display:flex;flex-direction:column;align-items:center;gap:6px;width:76px' },
      icon,
      h('span', { style: 'color:#fff;font:500 12.5px system-ui;text-shadow:0 1px 2px rgba(0,0,0,.5);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:76px' }, label),
    );
  }
  return {
    el,
    update(render: IconRenderer, title: string, shortName: string, maskable: boolean) {
      setChildren(tabsHost, tab(false, render(32, 'plain'), title), tab(true, render(32, 'plain'), title));
      setChildren(
        homeHost,
        h(
          'div',
          {
            style:
              'display:flex;gap:18px;flex-wrap:wrap;padding:20px 22px;border-radius:var(--radius);background:linear-gradient(135deg,#355c7d,#6c5b7b 50%,#c06c84)',
          },
          homeIcon(render(180, 'apple'), (shortName || title || 'Website') + ' (iOS)', 'ios'),
          homeIcon(render(192, maskable ? 'maskable' : 'plain'), (shortName || title || 'Website') + ' (Android)', 'circle'),
        ),
      );
      setChildren(
        sizesHost,
        [16, 32, 48, 64, 180].map((s) => {
          const c = render(s, s === 180 ? 'apple' : 'plain');
          c.style.width = s + 'px';
          c.style.height = s + 'px';
          return h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:6px' }, c, h('span', { class: 'tk-hint' }, `${s}px`));
        }),
      );
    },
  };
}

/** Code panels for the HTML snippet and manifest. */
export function codePanels() {
  const snippet = codeBlock('');
  const manifest = codeBlock('');
  const el = h(
    'div',
    { class: 'tk-grid-2' },
    panel({ title: 'HTML (put in <head>)', actions: [copyButton(() => snippet.textContent ?? '')] }, snippet),
    panel({ title: 'site.webmanifest', actions: [copyButton(() => manifest.textContent ?? '')] }, manifest),
  );
  return {
    el,
    update(cfg: PackageCfg) {
      snippet.textContent = faviconSnippet(cfg);
      manifest.textContent = manifestJson(cfg);
    },
  };
}
