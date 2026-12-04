/** Excel / CSV to PDF: each sheet becomes a paginated table with repeating headers. */
import type { ToolMount } from '../types';
import { h, stack, panel, dropzone, button, setChildren, select, segmented, checkbox, busy, formatBytes, icon, baseName } from '../../lib/ui';
import { useUnicodeFont, needsUnicode } from './_typeset';
import { openPdfjs, renderPage } from './_pdfjs';
import { resultPanel, showError, group, plural, PAPER } from './_ui';

interface Sheet {
  name: string;
  rows: string[][];
}

function trim(rows: string[][]): string[][] {
  let r = rows.map((x) => x.map((c) => (c ?? '').toString()));
  r = r.filter((row) => row.some((c) => c.trim() !== ''));
  if (!r.length) return r;
  const cols = Math.max(...r.map((x) => x.length));
  const keep: number[] = [];
  for (let c = 0; c < cols; c++) if (r.some((row) => (row[c] ?? '').trim() !== '')) keep.push(c);
  return r.map((row) => keep.map((c) => row[c] ?? ''));
}

const mount: ToolMount = (root, ctx) => {
  const work = h('div', { class: 'tk-col' });
  const out = h('div', { class: 'tk-col' });
  let sheets: Sheet[] = [];
  let fileName = 'spreadsheet';
  const drop = dropzone({
    accept: '.xlsx,.xls,.xlsm,.ods,.csv,.tsv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel',
    ctx,
    label: 'Drop an Excel, ODS or CSV file',
    onFiles: (f) => load(f[0]),
  });

  async function load(f: File) {
    setChildren(out);
    setChildren(work, h('div', { class: 'tk-row' }, h('div', { class: 'pdfx-spin' }), h('span', { class: 'tk-hint' }, 'Reading spreadsheet…')));
    try {
      const XLSX: any = await import('xlsx');
      const isText = /\.(csv|tsv)$/i.test(f.name);
      const wb = isText ? XLSX.read(await f.text(), { type: 'string', raw: false }) : XLSX.read(new Uint8Array(await f.arrayBuffer()), { type: 'array', cellDates: true });
      sheets = wb.SheetNames.map((n: string) => ({ name: n, rows: trim(XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: '', blankrows: false }) as string[][]) })).filter((s: Sheet) => s.rows.length);
      if (!sheets.length) throw new Error('The spreadsheet is empty.');
      fileName = baseName(f.name);
      drop.classList.add('compact');
      build(f);
    } catch (e: any) {
      showError(work, /Unsupported file|zip|signature/i.test(e?.message ?? '') ? new Error('This file could not be read as a spreadsheet.') : e);
    }
  }

  function build(f: File) {
    const checks = sheets.map((s) => checkbox(`${s.name} (${plural(s.rows.length, 'row')} × ${Math.max(...s.rows.map((r) => r.length))} columns)`, { checked: true }));
    const size = select(['A4', 'Letter', 'Legal', 'A3'], { value: 'A4' });
    const orient = segmented([{ value: 'auto', label: 'Auto' }, { value: 'p', label: 'Portrait' }, { value: 'l', label: 'Landscape' }], { value: 'auto' });
    const fontSize = select([{ value: 'auto', label: 'Auto' }, ...['6', '7', '8', '9', '10', '11'].map((v) => ({ value: v, label: `${v} pt` }))], { value: 'auto' });
    const wide = segmented([{ value: 'shrink', label: 'Shrink to fit' }, { value: 'split', label: 'Split across pages' }], { value: 'shrink' });
    const theme = select([{ value: 'grid', label: 'Grid' }, { value: 'striped', label: 'Striped' }, { value: 'plain', label: 'Plain' }], { value: 'grid' });
    const header = checkbox('First row is a header (repeat on every page)', { checked: true });
    const titles = checkbox('Print the sheet name above each table', { checked: true });
    const nums = checkbox('Page numbers', { checked: true });
    const prev = h('div', { style: 'display:flex;justify-content:center' });

    const btn = button('Convert to PDF', {
      variant: 'primary',
      size: 'lg',
      icon: 'file-text',
      onClick: () =>
        busy(btn, async () => {
          setChildren(out);
          try {
            const chosen = sheets.filter((_, i) => checks[i].input.checked);
            if (!chosen.length) throw new Error('Select at least one sheet.');
            const { jsPDF } = await import('jspdf');
            const { default: autoTable } = await import('jspdf-autotable');
            const maxCols = Math.max(...chosen.map((s) => Math.max(...s.rows.map((r) => r.length))));
            const landscape = orient.value === 'l' || (orient.value === 'auto' && maxCols > 6);
            let [W, H] = PAPER[size.value];
            if (landscape) [W, H] = [H, W];
            const doc = new jsPDF({ unit: 'pt', format: [W, H], orientation: landscape ? 'landscape' : 'portrait', compress: true });
            const all = chosen.map((s) => s.rows.flat().join(' ')).join(' ');
            const font = needsUnicode(all) ? await useUnicodeFont(doc) : 'helvetica';
            doc.setProperties({ title: fileName });
            const M = 30;
            chosen.forEach((s, si) => {
              if (si) doc.addPage([W, H], landscape ? 'landscape' : 'portrait');
              let startY = M;
              if (titles.input.checked) {
                doc.setFont(font, 'bold');
                doc.setFontSize(13);
                doc.setTextColor(20, 20, 30);
                doc.text(s.name, M, M + 10);
                startY = M + 22;
              }
              const cols = Math.max(...s.rows.map((r) => r.length));
              const rows = s.rows.map((r) => Array.from({ length: cols }, (_, i) => r[i] ?? ''));
              const fs = fontSize.value === 'auto' ? Math.max(5.5, Math.min(10, ((W - 2 * M) / Math.max(1, cols)) / 9)) : Number(fontSize.value);
              const useHead = header.input.checked && rows.length > 1;
              autoTable(doc as any, {
                head: useHead ? [rows[0]] : undefined,
                body: useHead ? rows.slice(1) : rows,
                startY,
                margin: { left: M, right: M, top: M, bottom: M + 10 },
                theme: theme.value as any,
                styles: { font, fontSize: fs, cellPadding: Math.max(2, fs * 0.35), overflow: 'linebreak', lineColor: [210, 210, 220], lineWidth: theme.value === 'plain' ? 0 : 0.5, textColor: [25, 25, 35] },
                headStyles: { fillColor: [238, 238, 246], textColor: [15, 15, 25], fontStyle: 'bold' },
                alternateRowStyles: theme.value === 'striped' ? { fillColor: [248, 248, 252] } : undefined,
                horizontalPageBreak: wide.value === 'split',
                horizontalPageBreakRepeat: wide.value === 'split' ? 0 : undefined,
                tableWidth: wide.value === 'split' ? 'wrap' : 'auto',
              } as any);
            });
            if (nums.input.checked) {
              const n = doc.getNumberOfPages();
              for (let i = 1; i <= n; i++) {
                doc.setPage(i);
                doc.setFont(font, 'normal');
                doc.setFontSize(8);
                doc.setTextColor(120, 120, 130);
                const t = `${fileName} · ${i} / ${n}`;
                doc.text(t, W - M - doc.getTextWidth(t), H - 14);
              }
            }
            const blob = doc.output('blob');
            setChildren(out, resultPanel({ files: [{ name: `${fileName}.pdf`, blob }], message: `Converted ${plural(chosen.length, 'sheet')} into ${plural(doc.getNumberOfPages(), 'page')}.`, extra: panel('Preview (page 1)', prev) }));
            const js = await openPdfjs(new Uint8Array(await blob.arrayBuffer()));
            const c = await renderPage(await js.getPage(1), { width: 800 });
            c.style.maxWidth = '100%';
            c.style.boxShadow = '0 2px 12px rgba(0,0,0,.16)';
            setChildren(prev, c);
            js.loadingTask.destroy();
          } catch (e) {
            showError(out, e);
          }
        }, 'Converting…'),
    });
    setChildren(
      work,
      h('div', { class: 'tk-file' }, icon('table'), h('span', { class: 'tk-file-name' }, f.name), h('span', { class: 'tk-file-size' }, `${plural(sheets.length, 'sheet')} · ${formatBytes(f.size)}`)),
      panel('Sheets', h('div', { class: 'tk-col', style: 'gap:2px' }, checks)),
      panel(
        'Layout',
        h('div', { class: 'tk-options' }, group('Page size', size), group('Orientation', orient), group('Font size', fontSize), group('Wide tables', wide), group('Style', theme)),
        h('div', { class: 'tk-col', style: 'gap:2px;margin-top:8px' }, header, titles, nums),
      ),
      h('div', { class: 'tk-row' }, btn),
    );
  }
  root.append(stack(drop, work, out));
};

export default mount;
