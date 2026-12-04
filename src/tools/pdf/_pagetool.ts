/**
 * Shell for tools that work on the pages of one PDF with a thumbnail grid
 * (organize, reorder, rotate, delete, duplicate, extract...).
 */
import type { ToolContext } from '../types';
import { h, stack, panel, dropzone, button, setChildren, formatBytes, row, icon, busy, notice, type Child } from '../../lib/ui';
import { PdfSource, saveLib } from './_doc';
import { pageGrid, pagesOf, selectionBar, zoomControl, type PageGrid, type GridOptions } from './_thumbs';
import { PDF_ACCEPT, resultPanel, showError, plural, type OutFile } from './_ui';
import type { Stat } from '../../lib/ui';

export interface PageToolApi {
  src: PdfSource;
  grid: PageGrid;
  /** Re-render info line (page count etc.). */
  refresh(): void;
  root: HTMLElement;
}

export interface PageToolResult {
  files: OutFile[];
  message?: string;
  stats?: Stat[];
  zipName?: string;
  extra?: Child;
}

export interface PageToolConfig {
  intro?: string;
  dropLabel?: string;
  grid?: Partial<GridOptions>;
  /** Show the Select: All/None/... bar. */
  selectionBar?: boolean;
  /** Called once the PDF is loaded; returns option controls and the run action. */
  setup(api: PageToolApi): {
    controls?: Child;
    /** Extra buttons in the grid panel title. */
    gridActions?: Child[];
    hint?: string;
    runLabel: string;
    runIcon?: string;
    run(): Promise<PageToolResult>;
    /** Optional live summary under the run button. */
    summary?: () => string;
  };
}

export function pageTool(cfg: PageToolConfig) {
  return (root: HTMLElement, ctx: ToolContext) => {
    const work = h('div', { class: 'tk-col' });
    const out = h('div', { class: 'tk-col' });
    let src: PdfSource | null = null;

    const drop = dropzone({
      accept: PDF_ACCEPT,
      ctx,
      label: cfg.dropLabel ?? 'Drop a PDF here or click to choose',
      onFiles: (f) => load(f[0]),
    });

    async function load(file: File) {
      setChildren(out);
      setChildren(work, h('div', { class: 'tk-row' }, h('div', { class: 'pdfx-spin' }), h('span', { class: 'tk-hint' }, `Opening ${file.name}…`)));
      drop.hidden = true;
      try {
        src?.destroy();
        src = await PdfSource.open(file);
        build(src);
      } catch (e) {
        drop.hidden = false;
        showError(work, e);
      }
    }

    function build(s: PdfSource) {
      const info = h('span', { class: 'tk-file-size' });
      const summary = h('div', { class: 'tk-hint' });
      let ui: ReturnType<PageToolConfig['setup']>;
      const grid = pageGrid({
        pages: pagesOf(s),
        size: 132,
        ...cfg.grid,
        onChange: () => {
          refresh();
          cfg.grid?.onChange?.();
        },
        onSelect: () => {
          refresh();
          cfg.grid?.onSelect?.();
        },
      });
      const api: PageToolApi = { src: s, grid, refresh, root };
      function refresh() {
        info.textContent = `${plural(s.pageCount, 'page')} · ${formatBytes(s.size)}${s.encrypted ? ' · protected' : ''}`;
        summary.textContent = ui?.summary?.() ?? '';
      }
      ui = cfg.setup(api);
      refresh();
      const runBtn = button(ui.runLabel, {
        variant: 'primary',
        size: 'lg',
        icon: ui.runIcon ?? 'download',
        onClick: () =>
          busy(runBtn, async () => {
            setChildren(out);
            try {
              const r = await ui.run();
              setChildren(out, resultPanel({ files: r.files, message: r.message, stats: r.stats, zipName: r.zipName, extra: r.extra }));
              out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            } catch (e) {
              showError(out, e);
            }
          }, 'Working…'),
      });
      const header = h(
        'div',
        { class: 'tk-file' },
        icon('file-text'),
        h('span', { class: 'tk-file-name', title: s.name }, s.name),
        info,
        button('Change file', {
          size: 'sm',
          variant: 'ghost',
          icon: 'refresh-cw',
          onClick: () => {
            setChildren(work);
            setChildren(out);
            drop.hidden = false;
            drop.click();
          },
        }),
      );
      const gridTools: Child[] = [...(ui.gridActions ?? [])];
      setChildren(
        work,
        header,
        cfg.intro ? notice(cfg.intro, 'info') : null,
        ui.controls ? panel('Options', ui.controls) : null,
        panel(
          { title: 'Pages', actions: [zoomControl(grid)] },
          gridTools.length || cfg.selectionBar
            ? h('div', { class: 'tk-row between', style: 'margin-bottom:12px' }, cfg.selectionBar ? selectionBar(grid) : h('span'), row(...gridTools))
            : null,
          ui.hint ? h('div', { class: 'tk-hint', style: 'margin-bottom:10px' }, ui.hint) : null,
          grid.el,
        ),
        h('div', { class: 'tk-row' }, runBtn, summary),
      );
    }

    root.append(stack(drop, work, out));
    return () => src?.destroy();
  };
}

/** Save a pdf-lib document as an output file. */
export async function toFile(doc: Awaited<ReturnType<PdfSource['lib']>>, name: string): Promise<OutFile> {
  return { name, blob: await saveLib(doc) };
}
