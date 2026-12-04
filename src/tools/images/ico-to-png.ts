import { h, stack, panel, button, busy, setChildren, downloadBlob, downloadZip, toast, baseName, canvasToBlob, formatBytes, table } from '../../lib/ui';
import type { ToolMount } from '../types';
import { singleImageShellRaw } from './_a-single';
import { parseIco } from './_a-ico';

interface Out {
  name: string;
  blob: Blob;
  w: number;
  h: number;
  bpp: number;
  kind: string;
  url: string;
  source: string;
}

const mount: ToolMount = (root, ctx) => {
  let outs: Out[] = [];
  const list = h('div', { class: 'tk-col' });
  const summary = h('div', { class: 'tk-hint' });
  const zip = button('Download all as ZIP', {
    variant: 'primary',
    icon: 'file-archive',
    onClick: () => busy(zip, () => downloadZip(outs.map((o) => ({ name: o.name, data: o.blob })), 'icons-png.zip')),
  });
  const largest = button('Download largest of each', {
    icon: 'download',
    onClick: () =>
      busy(largest, async () => {
        const by = new Map<string, Out>();
        for (const o of outs) {
          const b = by.get(o.source);
          if (!b || o.w * o.h > b.w * b.h || (o.w * o.h === b.w * b.h && o.bpp > b.bpp)) by.set(o.source, o);
        }
        const arr = [...by.values()];
        if (arr.length === 1) downloadBlob(arr[0].blob, arr[0].name);
        else await downloadZip(arr.map((o) => ({ name: o.name, data: o.blob })), 'icons-largest.zip');
      }),
  });
  function render() {
    outs.forEach((o) => URL.revokeObjectURL(o.url));
    const groups = new Map<string, Out[]>();
    for (const o of outs) groups.set(o.source, [...(groups.get(o.source) ?? []), o]);
    setChildren(
      list,
      [...groups.entries()].map(([src, arr]) =>
        panel(
          `${src} · ${arr.length} image${arr.length === 1 ? '' : 's'}`,
          table(
            ['Preview', 'Size', 'Color depth', 'Stored as', 'PNG size', ''],
            arr.map((o) => {
              o.url = URL.createObjectURL(o.blob);
              return [
                h('img', { src: o.url, alt: '', style: `width:${Math.min(64, o.w)}px;height:${Math.min(64, o.h)}px;image-rendering:${o.w <= 32 ? 'pixelated' : 'auto'};background:var(--checker);border-radius:4px` }),
                `${o.w} × ${o.h}`,
                `${o.bpp}-bit`,
                o.kind === 'png' ? 'PNG' : 'Bitmap',
                formatBytes(o.blob.size),
                button('PNG', { size: 'sm', icon: 'download', onClick: () => downloadBlob(o.blob, o.name) }),
              ];
            }),
          ),
        ),
      ),
    );
    summary.textContent = `${outs.length} image${outs.length === 1 ? '' : 's'} extracted from ${groups.size} file${groups.size === 1 ? '' : 's'}.`;
  }
  const shell = singleImageShellRaw(ctx, {
    accept: '.ico,.cur,image/x-icon,image/vnd.microsoft.icon',
    multiple: true,
    label: 'Drop .ico or .cur files here or click to choose',
    hint: 'Every size inside the icon is extracted · Nothing is uploaded',
    onFile: () => {},
    onFiles: async (files) => {
      const add: Out[] = [];
      for (const f of files) {
        try {
          const entries = parseIco(await f.arrayBuffer());
          for (const e of entries) {
            const c = await e.decode();
            add.push({ name: `${baseName(f.name)}-${c.width}x${c.height}${entries.filter((x) => x.width === e.width && x.height === e.height).length > 1 ? `-${e.bpp}bit` : ''}.png`, blob: await canvasToBlob(c), w: c.width, h: c.height, bpp: e.bpp, kind: e.kind, url: '', source: f.name });
          }
        } catch (err: any) {
          toast(`${f.name}: ${err?.message ?? err}`, 'error', 4500);
        }
      }
      if (!add.length) throw new Error('No icon images could be read.');
      outs = [...outs, ...add];
      render();
    },
    workspace: [
      panel(
        {
          title: 'Extracted images',
          actions: [
            button('Clear', {
              size: 'sm',
              variant: 'ghost',
              icon: 'trash',
              onClick: () => {
                outs.forEach((o) => URL.revokeObjectURL(o.url));
                outs = [];
                render();
              },
            }),
          ],
        },
        h('div', { class: 'tk-row' }, zip, largest),
        summary,
      ),
      list,
    ],
  });
  root.append(stack(shell.drop, shell.workspace));
};

export default mount;
