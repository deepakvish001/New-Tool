/** PDF inspectors: metadata editor/remover, size analyzer, structure, page counter/dimensions, version, fonts, attachments, colour. */
import { fileTool } from '../../lib/factories';
import { h, kv, badge, table, panel, notice, statGrid, input, button, busy, setChildren, formatBytes, fmt, downloadText, codeBlock, baseName, type Child } from '../../lib/ui';
import { PdfSource, saveLib, PL } from './_doc';
import { features, listFonts, colorUsage, colorFamily, sizeBreakdown, isStandard14, headerVersion, lookup, dictOf, decodeStream, N, textOf } from './_inspect';
import { PDF_ACCEPT, resultPanel, outName, plural, paperName, ptToMm } from './_ui';
import { pdfjs } from './_pdfjs';

const yesNo = (v: boolean, good: 'yes' | 'no' | 'none' = 'none') => badge(v ? 'Yes' : 'No', good === 'none' ? '' : (v ? good === 'yes' : good === 'no') ? 'ok' : 'warn');

function csvButton(name: string, headers: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  return button('Download CSV', { size: 'sm', icon: 'download', onClick: () => downloadText([headers, ...rows].map((r) => r.map(esc).join(',')).join('\n'), name, 'text/csv') });
}

const fmtDate = (d?: Date) => (d && !isNaN(d.getTime()) ? d.toLocaleString() : '—');
const toLocalInput = (d?: Date) => {
  if (!d || isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

// ---------------------------------------------------------------------------
// Metadata editor
// ---------------------------------------------------------------------------
const inspector = fileTool({
  accept: PDF_ACCEPT,
  auto: true,
  label: 'Drop a PDF to view and edit its properties',
  run: async (files) => {
    const src = await PdfSource.open(files[0]);
    const doc = await src.lib();
    const xmpBytes = decodeStream(lookup(doc, doc.catalog.get(N('Metadata'))));
    const xmp = xmpBytes ? new TextDecoder().decode(xmpBytes) : '';
    const f = features(doc, src.bytes);
    const fields = {
      title: input({ value: doc.getTitle() ?? '' }),
      author: input({ value: doc.getAuthor() ?? '' }),
      subject: input({ value: doc.getSubject() ?? '' }),
      keywords: input({ value: doc.getKeywords() ?? '', placeholder: 'Comma separated' }),
      creator: input({ value: doc.getCreator() ?? '' }),
      producer: input({ value: doc.getProducer() ?? '' }),
      created: input({ type: 'datetime-local', value: toLocalInput(doc.getCreationDate()) }),
      modified: input({ type: 'datetime-local', value: toLocalInput(doc.getModificationDate()) }),
      lang: input({ value: f.lang, placeholder: 'e.g. en-US' }),
    };
    const labels: Record<keyof typeof fields, string> = {
      title: 'Title',
      author: 'Author',
      subject: 'Subject',
      keywords: 'Keywords',
      creator: 'Application (Creator)',
      producer: 'PDF producer',
      created: 'Created',
      modified: 'Modified',
      lang: 'Language',
    };
    const dropXmp = h('input', { type: 'checkbox', checked: !!xmp });
    const out = h('div', { class: 'tk-col' });
    const saveBtn = button('Save PDF with new properties', {
      variant: 'primary',
      icon: 'save',
      onClick: () =>
        busy(saveBtn, async () => {
          const d = await src.lib();
          d.setTitle(fields.title.value, { showInWindowTitleBar: !!fields.title.value });
          d.setAuthor(fields.author.value);
          d.setSubject(fields.subject.value);
          d.setKeywords(fields.keywords.value.split(/[,;]/).map((s) => s.trim()).filter(Boolean));
          d.setCreator(fields.creator.value);
          d.setProducer(fields.producer.value);
          if (fields.created.value) d.setCreationDate(new Date(fields.created.value));
          d.setModificationDate(fields.modified.value ? new Date(fields.modified.value) : new Date());
          if (fields.lang.value.trim()) d.setLanguage(fields.lang.value.trim());
          if (dropXmp.checked) d.catalog.delete(N('Metadata'));
          const blob = await saveLib(d);
          setChildren(out, resultPanel({ files: [{ name: outName(files[0].name, '-edited'), blob }], message: 'Properties updated.' }));
        }, 'Saving…'),
    });
    return {
      element: h(
        'div',
        { class: 'tk-col' },
        statGrid([
          { label: 'Pages', value: src.pageCount },
          { label: 'PDF version', value: f.catalogVersion && f.catalogVersion > f.header ? f.catalogVersion : f.header },
          { label: 'File size', value: formatBytes(src.size) },
          { label: 'Encrypted', value: src.encrypted ? 'Yes' : 'No' },
        ]),
        panel(
          'Document properties',
          h(
            'div',
            { class: 'tk-grid-2' },
            (Object.keys(fields) as (keyof typeof fields)[]).map((k) => h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, labels[k]), fields[k])),
          ),
          xmp ? h('label', { class: 'tk-check', style: 'margin-top:8px' }, dropXmp, h('span', null, 'Remove the old XMP metadata so all readers show the new values')) : null,
          h('div', { class: 'tk-row', style: 'margin-top:12px' }, saveBtn),
        ),
        out,
        xmp ? panel('XMP metadata (read-only)', codeBlock(xmp.trim().slice(0, 20000))) : null,
      ),
    };
  },
});

// ---------------------------------------------------------------------------
// Remove metadata
// ---------------------------------------------------------------------------
const removeMeta = fileTool({
  accept: PDF_ACCEPT,
  multiple: true,
  label: 'Drop PDFs to clean',
  runLabel: 'Remove metadata',
  options: [
    { key: 'attach', label: 'Remove embedded attachments', type: 'checkbox', default: false },
    { key: 'js', label: 'Remove JavaScript and auto-run actions', type: 'checkbox', default: true },
    { key: 'private', label: 'Remove thumbnails and private application data', type: 'checkbox', default: true },
    { key: 'annots', label: 'Remove comments and annotations (keeps links and form fields)', type: 'checkbox', default: false },
  ],
  run: async (files, o, api) => {
    const outFiles: { name: string; blob: Blob }[] = [];
    const rows: (string | number)[][] = [];
    for (let i = 0; i < files.length; i++) {
      api.progress(i / files.length, `Cleaning ${files[i].name}…`);
      const src = await PdfSource.open(files[i]);
      const doc = await src.lib();
      const ctx = doc.context;
      const removed: string[] = [];
      const info = dictOf(doc, ctx.trailerInfo.Info);
      if (info && info.entries().length) removed.push(`Document info (${info.entries().map(([k]) => k.decodeText()).join(', ')})`);
      delete (ctx.trailerInfo as any).Info;
      let xmpCount = 0;
      if (doc.catalog.get(N('Metadata'))) xmpCount++;
      doc.catalog.delete(N('Metadata'));
      for (const [, obj] of ctx.enumerateIndirectObjects()) {
        const d = obj instanceof PL.PDFDict ? obj : obj instanceof PL.PDFStream ? obj.dict : null;
        if (d && d.get(N('Metadata')) && d !== doc.catalog) {
          d.delete(N('Metadata'));
          xmpCount++;
        }
      }
      if (xmpCount) removed.push(`XMP metadata (${xmpCount})`);
      const names = dictOf(doc, doc.catalog.get(N('Names')));
      if (o.js) {
        let js = 0;
        if (names?.get(N('JavaScript'))) (names.delete(N('JavaScript')), js++);
        if (doc.catalog.get(N('OpenAction'))) (doc.catalog.delete(N('OpenAction')), js++);
        if (doc.catalog.get(N('AA'))) (doc.catalog.delete(N('AA')), js++);
        for (const p of doc.getPages()) if (p.node.get(N('AA'))) (p.node.delete(N('AA')), js++);
        if (js) removed.push(`Scripts and actions (${js})`);
      }
      if (o.attach && names?.get(N('EmbeddedFiles'))) {
        names.delete(N('EmbeddedFiles'));
        removed.push('Attachments');
      }
      if (o.private) {
        let n = 0;
        for (const p of doc.getPages())
          for (const k of ['Thumb', 'PieceInfo']) if (p.node.get(N(k))) (p.node.delete(N(k)), n++);
        if (doc.catalog.get(N('PieceInfo'))) (doc.catalog.delete(N('PieceInfo')), n++);
        if (n) removed.push(`Thumbnails / private data (${n})`);
      }
      if (o.annots) {
        let n = 0;
        for (const p of doc.getPages()) {
          const an = lookup(doc, p.node.get(N('Annots')));
          if (!(an instanceof PL.PDFArray)) continue;
          const keep = an.asArray().filter((a) => {
            const st = textOf(dictOf(doc, a)?.get(N('Subtype')));
            const k = st === 'Link' || st === 'Widget';
            if (!k) n++;
            return k;
          });
          p.node.set(N('Annots'), ctx.obj(keep));
        }
        if (n) removed.push(`Annotations (${n})`);
      }
      // Avoid pdf-lib writing its own producer.
      const { collectGarbage } = await import('./_build');
      collectGarbage(doc);
      const blob = await saveLib(doc);
      outFiles.push({ name: outName(files[i].name, '-clean'), blob });
      rows.push([files[i].name, removed.length ? removed.join('; ') : 'Nothing found', formatBytes(blob.size)]);
      src.destroy();
    }
    return {
      element: resultPanel({
        files: outFiles,
        zipName: 'clean-pdfs.zip',
        message: 'Metadata removed. Note: text and images inside the pages are not changed.',
        extra: table(['File', 'Removed', 'New size'], rows),
      }),
    };
  },
});

// ---------------------------------------------------------------------------
// Size analyzer
// ---------------------------------------------------------------------------
const KIND_COLORS: Record<string, string> = {
  Images: '#f97316',
  Fonts: '#6366f1',
  'Page content': '#10b981',
  'Forms & graphics': '#0ea5e9',
  Attachments: '#ec4899',
  Metadata: '#a855f7',
  'Color profiles': '#eab308',
  'Annotations & forms': '#14b8a6',
  Structure: '#64748b',
  'Other streams': '#94a3b8',
  'Other objects': '#cbd5e1',
};

const sizeAnalyzer = fileTool({
  accept: PDF_ACCEPT,
  auto: true,
  label: 'Drop a PDF to see what makes it large',
  run: async (files, _o, api) => {
    api.progress(null, 'Analysing…');
    const src = await PdfSource.open(files[0]);
    const doc = await src.lib();
    const items = sizeBreakdown(doc);
    const total = items.reduce((a, b) => a + b.bytes, 0) || 1;
    const byKind = new Map<string, number>();
    for (const it of items) byKind.set(it.kind, (byKind.get(it.kind) ?? 0) + it.bytes);
    const kinds = [...byKind].sort((a, b) => b[1] - a[1]);
    const bar = h(
      'div',
      { style: 'display:flex;height:22px;border-radius:8px;overflow:hidden;border:1px solid var(--border)' },
      kinds.map(([k, v]) => h('div', { title: `${k}: ${formatBytes(v)}`, style: { width: `${(v / total) * 100}%`, background: KIND_COLORS[k] ?? '#999' } })),
    );
    const legend = table(
      ['Type', 'Size', 'Share'],
      kinds.map(([k, v]) => [h('span', { class: 'tk-row', style: 'gap:6px;flex-wrap:nowrap' }, h('span', { style: { width: '10px', height: '10px', borderRadius: '3px', background: KIND_COLORS[k] ?? '#999', display: 'inline-block' } }), k) as unknown as string, formatBytes(v), `${((v / total) * 100).toFixed(1)}%`]),
    );
    const largest = [...items].sort((a, b) => b.bytes - a.bytes).slice(0, 25);
    // Per page: content + images used
    const perPage: (string | number)[][] = [];
    const pages = doc.getPages();
    for (let i = 0; i < pages.length && i < 500; i++) {
      let content = 0;
      const c = lookup(doc, pages[i].node.get(N('Contents')));
      for (const s of c instanceof PL.PDFArray ? c.asArray().map((x) => lookup(doc, x)) : [c]) if (s instanceof PL.PDFRawStream) content += s.contents.length;
      let img = 0;
      let imgCount = 0;
      const xo = dictOf(doc, dictOf(doc, pages[i].node.Resources())?.get(N('XObject')));
      if (xo)
        for (const [, v] of xo.entries()) {
          const s = lookup(doc, v);
          if (s instanceof PL.PDFRawStream && s.dict.get(N('Subtype')) === N('Image')) {
            img += s.contents.length;
            imgCount++;
          }
        }
      perPage.push([i + 1, formatBytes(content), imgCount, formatBytes(img), formatBytes(content + img)]);
    }
    const tips: string[] = [];
    if ((byKind.get('Images') ?? 0) / total > 0.5) tips.push('Images take most of the space. Compress PDF in Balanced mode can shrink them while keeping text sharp.');
    if ((byKind.get('Fonts') ?? 0) / total > 0.3) tips.push('Embedded fonts are large. Fully embedded (not subset) fonts are a common cause.');
    if ((byKind.get('Attachments') ?? 0) / total > 0.2) tips.push('Attachments add a lot. Remove them with Remove PDF Metadata if they are not needed.');
    if ((byKind.get('Color profiles') ?? 0) / total > 0.1) tips.push('Colour profiles are repeated; lossless compression may remove unused copies.');
    src.destroy();
    return {
      element: h(
        'div',
        { class: 'tk-col' },
        statGrid([
          { label: 'File size', value: formatBytes(src.size), big: true },
          { label: 'Pages', value: src.pageCount },
          { label: 'Average per page', value: formatBytes(src.size / Math.max(1, src.pageCount)) },
          { label: 'Objects', value: fmt(items.length) },
        ]),
        panel('Where the bytes go', bar, h('div', { style: 'margin-top:12px' }, legend)),
        tips.length ? notice(h('div', null, tips.map((t) => h('div', null, '• ' + t))), 'info') : null,
        panel('Largest objects', table(['Object', 'Type', 'Details', 'Size'], largest.map((it) => [it.ref, it.kind, it.detail, formatBytes(it.bytes)]))),
        panel(`Per page${pages.length > 500 ? ' (first 500)' : ''}`, table(['Page', 'Content', 'Images', 'Image data', 'Total'], perPage)),
      ),
    };
  },
});

// ---------------------------------------------------------------------------
// Structure inspector
// ---------------------------------------------------------------------------
const structure = fileTool({
  accept: PDF_ACCEPT,
  auto: true,
  label: 'Drop a PDF to inspect its structure',
  run: async (files, _o, api) => {
    api.progress(null, 'Inspecting…');
    const src = await PdfSource.open(files[0]);
    const doc = await src.lib();
    const f = features(doc, src.bytes);
    const fonts = listFonts(doc);
    const colors = colorUsage(doc);
    const js = await src.pdfjs();
    const outline = await js.getOutline().catch(() => null);
    const attachments = await js.getAttachments().catch(() => null);
    const perms = await js.getPermissions().catch(() => null);
    const sizes = new Map<string, number>();
    for (let i = 0; i < src.pageCount; i++) {
      const inf = await src.pageInfo(i);
      const k = `${paperName(inf.width, inf.height)} ${inf.width > inf.height ? 'landscape' : 'portrait'}`;
      sizes.set(k, (sizes.get(k) ?? 0) + 1);
    }
    const outlineItems: Child[] = [];
    const walk = (items: any[] | null, depth: number) => {
      for (const it of items ?? []) {
        if (outlineItems.length > 200) return;
        outlineItems.push(h('div', { style: { paddingLeft: `${depth * 16}px`, fontSize: '.86rem' } }, '• ' + it.title));
        walk(it.items, depth + 1);
      }
    };
    walk(outline, 0);
    const F = pdfjs.PermissionFlag;
    const has = (fl: number) => (perms ? ((perms as any).has ? (perms as any).has(fl) : (perms as any).includes(fl)) : true);
    src.destroy();
    return {
      element: h(
        'div',
        { class: 'tk-col' },
        statGrid([
          { label: 'Pages', value: f.pages },
          { label: 'PDF version', value: f.catalogVersion && f.catalogVersion > f.header ? `${f.catalogVersion} (header ${f.header})` : f.header },
          { label: 'File size', value: formatBytes(src.size) },
          { label: 'Fonts', value: fonts.length },
          { label: 'Images', value: colors.images.length },
          { label: 'Annotations', value: f.annotations },
        ]),
        panel(
          'Document',
          kv([
            ['Title', doc.getTitle() || '—'],
            ['Author', doc.getAuthor() || '—'],
            ['Producer', doc.getProducer() || '—'],
            ['Creator', doc.getCreator() || '—'],
            ['Created', fmtDate(doc.getCreationDate())],
            ['Modified', fmtDate(doc.getModificationDate())],
            ['Language', f.lang || '—'],
            ['Page sizes', [...sizes].map(([k, v]) => `${k} × ${v}`).join(', ')],
          ]),
        ),
        panel(
          'Features',
          kv([
            ['Encrypted', src.encrypted ? badge(src.password ? 'Yes, password to open' : 'Yes, permissions only', 'warn') : badge('No', 'ok')],
            ['Permissions', perms ? `${has(F.PRINT) ? 'print' : 'no print'}, ${has(F.COPY) ? 'copy' : 'no copy'}, ${has(F.MODIFY_CONTENTS) ? 'edit' : 'no edit'}` : 'No restrictions'],
            ['Tagged (accessible)', yesNo(f.tagged, 'yes')],
            ['PDF/A archive', f.pdfa || 'No'],
            ['Linearized (fast web view)', yesNo(f.linearized)],
            ['Object streams', yesNo(f.objectStreams)],
            ['Form fields', f.forms ? `${f.forms}${f.xfa ? ' (XFA form)' : ''}` : 'None'],
            ['Digital signatures', f.signatures ? String(f.signatures) : 'None'],
            ['JavaScript', yesNo(f.javascript, 'no')],
            ['Attachments', attachments ? String(attachments instanceof Map ? attachments.size : Object.keys(attachments).length) || 'None' : 'None'],
            ['Bookmarks', f.outlines ? `${outlineItems.length}${outlineItems.length > 200 ? '+' : ''}` : 'None'],
            ['Layers (optional content)', yesNo(f.layers)],
            ['Transparency', yesNo(f.transparency)],
            ['Page labels', yesNo(f.pageLabels)],
          ]),
        ),
        fonts.length
          ? panel(
              'Fonts',
              table(
                ['Font', 'Type', 'Embedded', 'Pages'],
                fonts.slice(0, 200).map((x) => [x.name.replace(/^[A-Z]{6}\+/, ''), x.type, x.embedded ? (x.subset ? 'Subset' : 'Full') : isStandard14(x.name) ? 'Standard font' : 'Not embedded', pageList(x.pages)]),
              ),
            )
          : null,
        colors.spaces.size ? panel('Colour spaces', table(['Colour space', 'Pages'], [...colors.spaces].map(([k, v]) => [k, pageList(v)]))) : null,
        outlineItems.length ? panel('Bookmarks', h('div', { class: 'tk-col', style: 'gap:2px;max-height:360px;overflow:auto' }, outlineItems)) : null,
      ),
    };
  },
});

function pageList(s: Set<number>): string {
  const arr = [...s].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < arr.length; i++) {
    let j = i;
    while (j + 1 < arr.length && arr[j + 1] === arr[j] + 1) j++;
    parts.push(j > i ? `${arr[i] + 1}-${arr[j] + 1}` : `${arr[i] + 1}`);
    i = j;
  }
  const t = parts.join(', ');
  return t.length > 60 ? t.slice(0, 57) + '…' : t;
}

// ---------------------------------------------------------------------------
// Page counter (batch)
// ---------------------------------------------------------------------------
const pageCounter = fileTool({
  accept: PDF_ACCEPT,
  multiple: true,
  auto: true,
  label: 'Drop one or many PDFs to count their pages',
  run: async (files, _o, api) => {
    const rows: (string | number)[][] = [];
    let total = 0;
    let errors = 0;
    for (let i = 0; i < files.length; i++) {
      api.progress(i / files.length, `Reading ${files[i].name}…`);
      try {
        const src = await PdfSource.open(files[i]);
        const sizes = new Map<string, number>();
        let portrait = 0;
        let landscape = 0;
        for (let p = 0; p < src.pageCount; p++) {
          const inf = await src.pageInfo(p);
          const name = paperName(inf.width, inf.height);
          sizes.set(name, (sizes.get(name) ?? 0) + 1);
          if (inf.width > inf.height) landscape++;
          else portrait++;
        }
        total += src.pageCount;
        rows.push([files[i].name, src.pageCount, [...sizes].sort((a, b) => b[1] - a[1]).map(([k, v]) => (sizes.size > 1 ? `${k} (${v})` : k)).join(', '), landscape && portrait ? `${portrait} portrait, ${landscape} landscape` : landscape ? 'Landscape' : 'Portrait', formatBytes(src.size)]);
        src.destroy();
      } catch (e: any) {
        errors++;
        rows.push([files[i].name, 'Error', e.message, '', formatBytes(files[i].size)]);
      }
    }
    const headers = ['File', 'Pages', 'Paper size', 'Orientation', 'Size'];
    return {
      element: h(
        'div',
        { class: 'tk-col' },
        statGrid([
          { label: 'Total pages', value: fmt(total), big: true },
          { label: 'Files', value: files.length },
          { label: 'Average pages per file', value: fmt(total / Math.max(1, files.length - errors), 1) },
        ]),
        panel({ title: 'Files', actions: [csvButton('page-count.csv', headers, rows)] }, table(headers, rows)),
      ),
    };
  },
});

// ---------------------------------------------------------------------------
// Page dimensions
// ---------------------------------------------------------------------------
const dimensions = fileTool({
  accept: PDF_ACCEPT,
  auto: true,
  label: 'Drop a PDF to measure its pages',
  options: [{ key: 'unit', label: 'Units', type: 'segmented', options: [{ value: 'mm', label: 'mm' }, { value: 'in', label: 'inches' }, { value: 'pt', label: 'points' }, { value: 'cm', label: 'cm' }], default: 'mm' }],
  run: async (files, o) => {
    const src = await PdfSource.open(files[0]);
    const doc = await src.lib();
    const conv = (pt: number) => (o.unit === 'in' ? pt / 72 : o.unit === 'pt' ? pt : o.unit === 'cm' ? ptToMm(pt) / 10 : ptToMm(pt));
    const dec = o.unit === 'pt' ? 1 : o.unit === 'in' ? 2 : 1;
    const f = (pt: number) => fmt(conv(pt), dec);
    const box = (b: { x: number; y: number; width: number; height: number }) => `${f(b.width)} × ${f(b.height)}`;
    const rows: (string | number)[][] = [];
    const sizes = new Map<string, number>();
    doc.getPages().forEach((p, i) => {
      const m = p.getMediaBox();
      const c = p.getCropBox();
      const rot = p.getRotation().angle;
      const turned = rot % 180 !== 0;
      const w = turned ? c.height : c.width;
      const hh = turned ? c.width : c.height;
      const paper = paperName(w, hh);
      sizes.set(`${paper} · ${f(w)} × ${f(hh)} ${o.unit}`, (sizes.get(`${paper} · ${f(w)} × ${f(hh)} ${o.unit}`) ?? 0) + 1);
      const differs = (b: { x: number; y: number; width: number; height: number }) => Math.abs(b.width - c.width) > 0.5 || Math.abs(b.height - c.height) > 0.5;
      const bleed = p.getBleedBox();
      const trim = p.getTrimBox();
      const art = p.getArtBox();
      rows.push([
        i + 1,
        `${f(w)} × ${f(hh)}`,
        paper,
        w > hh ? 'Landscape' : w < hh ? 'Portrait' : 'Square',
        rot ? `${rot}°` : '—',
        box(m),
        differs(m) ? box(c) : 'same',
        differs(trim) ? box(trim) : 'same',
        differs(bleed) ? box(bleed) : 'same',
        differs(art) ? box(art) : 'same',
      ]);
    });
    src.destroy();
    const headers = ['Page', `Size (${o.unit})`, 'Paper', 'Orientation', 'Rotation', 'MediaBox', 'CropBox', 'TrimBox', 'BleedBox', 'ArtBox'];
    return {
      element: h(
        'div',
        { class: 'tk-col' },
        panel('Summary', table(['Page size', 'Pages'], [...sizes].map(([k, v]) => [k, v]))),
        panel({ title: 'Every page', actions: [csvButton(`${baseName(files[0].name)}-page-sizes.csv`, headers, rows)] }, table(headers, rows)),
        h('div', { class: 'tk-hint' }, 'Size is the visible page (CropBox) as displayed, after rotation. 1 inch = 72 points = 25.4 mm.'),
      ),
    };
  },
});

// ---------------------------------------------------------------------------
// Version checker
// ---------------------------------------------------------------------------
const version = fileTool({
  accept: PDF_ACCEPT,
  multiple: true,
  auto: true,
  label: 'Drop PDFs to check their version',
  run: async (files, _o, api) => {
    const rows: (string | number | Node)[][] = [];
    for (let i = 0; i < files.length; i++) {
      api.progress(i / files.length, `Reading ${files[i].name}…`);
      try {
        const src = await PdfSource.open(files[i]);
        const doc = await src.lib();
        const ft = features(doc, src.bytes);
        const eff = ft.catalogVersion && ft.catalogVersion > ft.header ? ft.catalogVersion : ft.header;
        const uses: string[] = [];
        if (ft.transparency) uses.push('transparency (1.4)');
        if (ft.objectStreams) uses.push('object streams (1.5)');
        if (ft.layers) uses.push('layers (1.5)');
        if (src.encrypted) uses.push('encryption');
        if (ft.attachments) uses.push('attachments (1.3)');
        if (ft.tagged) uses.push('tags (1.4)');
        rows.push([files[i].name, eff, ft.header + (ft.catalogVersion ? ` / catalog ${ft.catalogVersion}` : ''), ft.pdfa || '—', uses.join(', ') || '—']);
        src.destroy();
      } catch (e: any) {
        const bytes = new Uint8Array(await files[i].slice(0, 1024).arrayBuffer());
        rows.push([files[i].name, headerVersion(bytes), 'Could not open fully', '—', e.message]);
      }
    }
    return {
      element: h(
        'div',
        { class: 'tk-col' },
        table(['File', 'Version', 'Declared in', 'PDF/A', 'Uses'], rows as any),
        h('div', { class: 'tk-hint' }, 'PDF 1.4 = Acrobat 5 (2001), 1.5 = Acrobat 6, 1.6 = Acrobat 7, 1.7 = ISO 32000-1 (2008), 2.0 = ISO 32000-2 (2017). A newer version in the catalog overrides the file header.'),
      ),
    };
  },
});

// ---------------------------------------------------------------------------
// Fonts
// ---------------------------------------------------------------------------
const fontsTool = fileTool({
  accept: PDF_ACCEPT,
  auto: true,
  label: 'Drop a PDF to list its fonts',
  run: async (files) => {
    const src = await PdfSource.open(files[0]);
    const doc = await src.lib();
    const fonts = listFonts(doc);
    src.destroy();
    if (!fonts.length) return { element: notice('This PDF uses no fonts. It may contain only images (for example a scan).', 'info') };
    const missing = fonts.filter((f) => !f.embedded && !isStandard14(f.name));
    const std = fonts.filter((f) => !f.embedded && isStandard14(f.name));
    return {
      element: h(
        'div',
        { class: 'tk-col' },
        statGrid([
          { label: 'Fonts', value: fonts.length },
          { label: 'Embedded', value: fonts.filter((f) => f.embedded).length },
          { label: 'Subset', value: fonts.filter((f) => f.subset).length },
          { label: 'Not embedded', value: missing.length + std.length },
        ]),
        missing.length
          ? notice(`${plural(missing.length, 'font')} not embedded: ${missing.map((f) => f.name).join(', ')}. Other computers may substitute a different font, and print shops may reject the file.`, 'warn')
          : notice(std.length ? 'All fonts are embedded, apart from standard PDF fonts (Helvetica, Times, Courier…) that every reader provides.' : 'All fonts are embedded.', 'success'),
        table(
          ['Font', 'Type', 'Encoding', 'Embedded', 'Size', 'Pages'],
          fonts.map((f) => [
            f.name.replace(/^[A-Z]{6}\+/, ''),
            f.type,
            f.encoding,
            (f.embedded ? badge(f.subset ? 'Subset' : 'Full', 'ok') : isStandard14(f.name) ? badge('Standard', '') : badge('Missing', 'bad')) as any,
            f.embeddedSize ? formatBytes(f.embeddedSize) : '—',
            pageList(f.pages),
          ]),
        ),
      ),
    };
  },
});

// ---------------------------------------------------------------------------
// Attachments
// ---------------------------------------------------------------------------
const attachments = fileTool({
  accept: PDF_ACCEPT,
  auto: true,
  label: 'Drop a PDF to find attached files',
  run: async (files) => {
    const src = await PdfSource.open(files[0]);
    const js = await src.pdfjs();
    const found: { name: string; blob: Blob; where: string; desc: string }[] = [];
    const att = (await js.getAttachments().catch(() => null)) as Map<string, any> | Record<string, any> | null;
    const entries: [string, any][] = att instanceof Map ? [...att.entries()] : Object.entries(att ?? {});
    const content = async (id: string | null | undefined, inline?: Uint8Array | null) => inline ?? (id ? await (js as any).getAttachmentContent(id).catch(() => null) : null);
    for (const [id, a] of entries) {
      const data: Uint8Array | null = await content(id, a?.content);
      if (data) found.push({ name: a.filename || id || 'attachment', blob: new Blob([data as BlobPart]), where: 'Document', desc: a.description ?? '' });
    }
    for (let i = 0; i < src.pageCount; i++) {
      const page = await src.page(i);
      const annots = await page.getAnnotations().catch(() => []);
      for (const an of annots as any[]) {
        if (an.annotationType !== pdfjs.AnnotationType.FILEATTACHMENT) continue;
        const data: Uint8Array | null = await content(an.fileId, an.file?.content);
        if (data) found.push({ name: an.file?.filename || 'attachment', blob: new Blob([data as BlobPart]), where: `Page ${i + 1}`, desc: an.file?.description ?? '' });
      }
    }
    src.destroy();
    if (!found.length) return { element: notice('No attachments found in this PDF.', 'info') };
    return {
      element: resultPanel({
        files: found.map((f) => ({ name: f.name, blob: f.blob })),
        title: `${plural(found.length, 'attachment')} found`,
        zipName: outName(files[0].name, '-attachments', 'zip'),
        extra: table(['File', 'Size', 'Location', 'Description'], found.map((f) => [f.name, formatBytes(f.blob.size), f.where, f.desc || '—'])),
      }),
    };
  },
});

// ---------------------------------------------------------------------------
// Colour space inspector
// ---------------------------------------------------------------------------
const colorSpace = fileTool({
  accept: PDF_ACCEPT,
  auto: true,
  label: 'Drop a PDF to check its colours',
  run: async (files) => {
    const src = await PdfSource.open(files[0]);
    const doc = await src.lib();
    const u = colorUsage(doc);
    src.destroy();
    const fam = new Map<string, Set<number>>();
    for (const [k, pages] of u.spaces) {
      const f = colorFamily(k);
      if (!fam.has(f)) fam.set(f, new Set());
      for (const p of pages) fam.get(f)!.add(p);
    }
    const has = (f: string) => fam.has(f);
    const verdict = has('CMYK') && !has('RGB') ? notice('Print-ready colours: this PDF uses CMYK (and/or grayscale) and no RGB.', 'success') : has('RGB') && has('CMYK') ? notice('Mixed: the PDF uses both RGB and CMYK. Print shops may convert the RGB parts, which can shift colours.', 'warn') : has('RGB') ? notice('This PDF uses RGB colours (screen colours). For professional printing, a CMYK version may be requested.', 'info') : notice('Only grayscale (or no colour operators) found.', 'info');
    return {
      element: h(
        'div',
        { class: 'tk-col' },
        statGrid(['RGB', 'CMYK', 'Gray', 'Spot'].map((f) => ({ label: f, value: fam.has(f) ? `${plural(fam.get(f)!.size, 'page')}` : '—' }))),
        verdict,
        panel('Colour spaces used', table(['Colour space', 'Family', 'Pages'], [...u.spaces].map(([k, v]) => [k, colorFamily(k), pageList(v)]))),
        u.images.length ? panel(`Images (${u.images.length})`, table(['Page', 'Image', 'Colour space', 'Size', 'Bits'], u.images.slice(0, 300).map((im) => [im.page + 1, im.name, im.space, `${im.w}×${im.h}`, im.bpc || '—']))) : null,
        h('div', { class: 'tk-hint' }, 'Detected from page drawing commands, colour space resources and images. Colours inside embedded graphics on later pages are included.'),
      ),
    };
  },
});

export default {
  'pdf-inspector': inspector,
  'pdf-remove-metadata': removeMeta,
  'pdf-size-analyzer': sizeAnalyzer,
  'pdf-structure': structure,
  'pdf-page-counter': pageCounter,
  'pdf-page-dimensions': dimensions,
  'pdf-version': version,
  'pdf-fonts': fontsTool,
  'pdf-attachments': attachments,
  'pdf-color-space': colorSpace,
};

