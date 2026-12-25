// Loads and mounts the tool implementation for the current page.
import type { ToolContext, ToolMount, ToolMeta } from '../tools/types';
import { takeHandoff } from '../lib/storage';

// Every tool module: src/tools/<category>/<module>.ts (files starting with "_" are helpers).
const loaders = import.meta.glob<{ default: ToolMount | Record<string, ToolMount> }>([
  '../tools/*/*.ts',
  '!../tools/*/meta.ts',
  '!../tools/*/meta.*.ts',
  '!../tools/*/_*.ts',
]);

function errorBox(root: HTMLElement, message: string) {
  root.innerHTML = '';
  const box = document.createElement('div');
  box.className = 'tk-error-box';
  box.setAttribute('data-tool-error', '1');
  const h = document.createElement('strong');
  h.textContent = 'This tool could not start.';
  const p = document.createElement('p');
  p.style.margin = '6px 0 0';
  p.textContent = message;
  const b = document.createElement('button');
  b.className = 'tk-btn';
  b.style.marginTop = '12px';
  b.textContent = 'Reload page';
  b.onclick = () => location.reload();
  box.append(h, p, b);
  root.append(box);
}

/** Ties a control to the words above it where a tool only put them side by side, so screen readers say them. */
let named = 0;
function nameControls(root: HTMLElement) {
  for (const el of root.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input:not([type=hidden]), select, textarea')) {
    if (el.labels?.length || el.matches('[aria-label], [aria-labelledby], [title]')) continue;
    const near = [el.closest('.tk-field')?.querySelector('.tk-label'), el.closest('.tk-panel')?.querySelector('.tk-panel-title > span')];
    const name = near.find((x) => x?.textContent) ?? document.querySelector('h1')!;
    name.id ||= `control-name-${++named}`;
    el.setAttribute('aria-labelledby', name.id);
  }
}

export async function mountTool(root: HTMLElement) {
  const slug = root.dataset.slug!;
  const mod = root.dataset.module!;
  const load = loaders[`../tools/${mod}.ts`];
  if (!load) {
    errorBox(root, `Implementation not found (${mod}).`);
    return;
  }
  try {
    const m = await load();
    const def = m.default;
    const mount: ToolMount | undefined = typeof def === 'function' ? def : def?.[slug];
    if (typeof mount !== 'function') throw new Error(`Module ${mod} does not export a tool for "${slug}".`);
    const handoff = new URLSearchParams(location.search).has('handoff') ? await takeHandoff() : [];
    if (handoff.length) history.replaceState(null, '', location.pathname);
    const controller = new AbortController();
    const meta = { slug, name: document.querySelector('h1')?.textContent ?? slug } as ToolMeta;
    const ctx: ToolContext = { meta, handoff, signal: controller.signal };
    root.innerHTML = '';
    const cleanup = await mount(root, ctx);
    root.dataset.ready = '1';
    nameControls(root);
    root.addEventListener('focusin', () => nameControls(root)); // parts that a tool adds later
    addEventListener('pagehide', (e) => {
      // Kept in memory: Back brings the page back as it was, so the tool must stay alive.
      if (e.persisted) return;
      controller.abort();
      if (typeof cleanup === 'function') cleanup();
    });
  } catch (e: any) {
    console.error(e);
    errorBox(root, e?.message ?? String(e));
  }
}
