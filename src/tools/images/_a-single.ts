/** Shared shell for single-image tools: drop zone (compact once loaded) + decode + workspace toggle. */
import { dropzone, toast, h, type Child } from '../../lib/ui';
import type { ToolContext } from '../types';
import { decodeImage, IMAGE_ACCEPT, type Decoded } from './_a-decode';
import { ensureStyles } from './_a-ui';

export interface SingleShell {
  drop: HTMLElement;
  workspace: HTMLElement;
  current(): { dec: Decoded; file: File } | null;
}

export function singleImageShell(
  ctx: ToolContext,
  o: { onLoad: (dec: Decoded, file: File) => void | Promise<void>; accept?: string; label?: string; hint?: string; workspace: Child[] },
): SingleShell {
  ensureStyles();
  let cur: { dec: Decoded; file: File } | null = null;
  const workspace = h('div', { class: 'tk-col' }, ...o.workspace);
  workspace.hidden = true;
  const drop = dropzone({
    accept: o.accept ?? IMAGE_ACCEPT,
    ctx,
    label: o.label ?? 'Drop an image here or click to choose',
    hint: o.hint ?? 'JPG, PNG, WebP, AVIF, GIF, BMP, SVG, HEIC · Paste with Ctrl+V · Your image never leaves your device',
    onFiles: async (files) => {
      const f = files[0];
      try {
        const dec = await decodeImage(f);
        cur?.dec.release();
        cur = { dec, file: f };
        workspace.hidden = false;
        drop.classList.add('compact');
        await o.onLoad(dec, f);
      } catch (e: any) {
        toast(`${f.name}: ${e?.message ?? e}`, 'error', 4500);
      }
    },
  });
  ctx.signal.addEventListener('abort', () => cur?.dec.release());
  return { drop, workspace, current: () => cur };
}

/** Same shell, but hands over the raw File (for formats decoded by the tool itself, e.g. GIF frames, ICO). */
export function singleImageShellRaw(
  ctx: ToolContext,
  o: { onFile: (file: File) => void | Promise<void>; accept: string; label?: string; hint?: string; multiple?: boolean; onFiles?: (files: File[]) => void | Promise<void>; workspace: Child[] },
): { drop: HTMLElement; workspace: HTMLElement } {
  ensureStyles();
  const workspace = h('div', { class: 'tk-col' }, ...o.workspace);
  workspace.hidden = true;
  const drop = dropzone({
    accept: o.accept,
    multiple: !!o.multiple,
    ctx,
    label: o.label ?? 'Drop a file here or click to choose',
    hint: o.hint,
    onFiles: async (files) => {
      try {
        if (o.onFiles) await o.onFiles(files);
        else await o.onFile(files[0]);
        workspace.hidden = false;
        drop.classList.add('compact');
      } catch (e: any) {
        toast(`${files[0]?.name ?? 'File'}: ${e?.message ?? e}`, 'error', 5000);
      }
    },
  });
  return { drop, workspace };
}
