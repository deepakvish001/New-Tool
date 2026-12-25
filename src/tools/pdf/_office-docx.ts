/** Writes a Word file (.docx) by hand from the page flow. Lengths come in points; Word wants twentieths and EMU. */
import JSZip from 'jszip';
import { cellBox, type Cell } from './_office-tables';
import { allRuns, natural, PAGE_MARK, type Block, type Column, type PageFlow, type Para, type Pic, type Run, type TableBlock } from './_office-flow';

export interface PagePicture {
  w: number;
  h: number;
  bytes: Uint8Array;
  ext: 'png' | 'jpeg';
}
/** A page is either text flow or one picture. */
export type OutPage = { flow: PageFlow; picture?: PagePicture } | { flow?: undefined; picture: PagePicture };

export interface HeadFoot {
  header: Para[];
  footer: Para[];
  /** Distance of the header from the top and of the footer from the bottom, in points. */
  top: number;
  bottom: number;
  notOnFirst: boolean;
  start?: number;
}
export interface DocxInput {
  pages: OutPage[];
  title: string;
  body: number;
  pageBreaks: boolean;
  headFoot?: HeadFoot;
}

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
export const esc = (s: string) =>
  s
    .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, (m) => (m.length === 2 ? m : ''))
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const tw = (pt: number) => Math.round(pt * 20);
const emu = (pt: number) => Math.max(1, Math.round(pt * 12700));
const hexOf = (c: string) => c.replace('#', '').toUpperCase();

// ---------------------------------------------------------------------------
// Fonts
// ---------------------------------------------------------------------------
const INDIC = /[\u0900-\u0DFF\u1CD0-\u1CFF\uA8E0-\uA8FF]/;
export const DEVA_FONT = 'Nirmala UI';
const KNOWN: [RegExp, string][] = [
  [/^(arial ?narrow)/i, 'Arial Narrow'],
  [/^(arial|helvetica|liberation ?sans|nimbus ?sans|arimo|freesans|foxitsans)/i, 'Arial'],
  [/^(times|liberation ?serif|nimbus ?rom|tinos|freeserif|foxitserif)/i, 'Times New Roman'],
  [/^(courier|liberation ?mono|nimbus ?mono|cousine|freemono|foxitfixed)/i, 'Courier New'],
  [/^(calibri|carlito)/i, 'Calibri'],
  [/^(cambria|caladea)/i, 'Cambria'],
  [/^(symbolmt|symbol)$/i, 'Symbol'],
  [/^segoe ?ui/i, 'Segoe UI'],
  [/^trebuchet/i, 'Trebuchet MS'],
  [/^bookman/i, 'Bookman Old Style'],
  [/^comicsans/i, 'Comic Sans MS'],
  [/^palatino/i, 'Palatino Linotype'],
  [/^nirmala/i, 'Nirmala UI'],
];
/** "BookAntiqua-Bold" -> "Book Antiqua". */
export function fontName(raw: string): string {
  const base = raw.replace(/^[A-Z]{6}\+/, '').split(',')[0];
  for (const [re, name] of KNOWN) if (re.test(base)) return name;
  const clean = base
    .replace(/[-_ ]?(regular|roman|book|medium|bold|black|heavy|semibold|demibold|demi|light|thin|extra|ultra|italic|oblique|condensed|ps|mt|it|bd)+$/gi, '')
    .replace(/[-_ ]?(regular|bold|italic|oblique|medium|light)$/gi, '')
    .replace(/(PS)?MT$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([a-z])(\d)/gi, '$1 $2')
    .trim();
  return /^[\w .]{3,40}$/.test(clean) && !/^(F|TT|C|T|G|CID|Type)? ?\d+/i.test(clean) ? clean : 'Arial';
}
const SERIF = /times|serif|roman|georgia|cambria|garamond|book|palatino|minion|century|caslon|tiempos|merriweather|playfair/i;
const MONO = /courier|mono|consol|code|typewriter/i;

// ---------------------------------------------------------------------------
export async function makeDocx(o: DocxInput): Promise<Blob> {
  const files = new JSZip();
  // Folder entries in the archive trouble some cloud editors.
  const zip = { file: (name: string, data: string | Uint8Array, opt: object = {}) => files.file(name, data as any, { ...opt, createFolders: false }) };
  const rels: string[] = [];
  const links = new Map<string, string>();
  const fonts = new Set<string>(['Arial', DEVA_FONT]);
  let nextRel = 1;
  let nextId = 1;
  const rel = (type: string, target: string, external = false) => {
    const id = `rId${nextRel++}`;
    rels.push(`<Relationship Id="${id}" Type="${REL}/${type}" Target="${esc(target)}"${external ? ' TargetMode="External"' : ''}/>`);
    return id;
  };
  rel('styles', 'styles.xml');
  rel('settings', 'settings.xml');
  rel('fontTable', 'fontTable.xml');
  rel('numbering', 'numbering.xml');
  let media = 0;
  const addImage = (bytes: Uint8Array, ext: 'png' | 'jpeg') => {
    const name = `image${++media}.${ext}`;
    zip.file(`word/media/${name}`, bytes, { compression: 'STORE' });
    return rel('image', `media/${name}`);
  };

  // The font most of the text has goes into the default style.
  const use = new Map<string, number>();
  for (const p of o.pages) if (p.flow) for (const q of p.flow.parts) for (const c of q.cols) allRuns(c.blocks, (r) => INDIC.test(r.t) || use.set(fontName(r.font), (use.get(fontName(r.font)) ?? 0) + r.t.length));
  const base = [...use].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Calibri';
  const bodySize = Math.min(40, Math.max(6, o.body || 11));

  // ---- Runs ----
  function rPr(r: Run, extra = ''): string {
    const f = fontName(r.font);
    fonts.add(f);
    const indic = INDIC.test(r.t);
    const cs = indic ? DEVA_FONT : f;
    const sz = Math.max(2, Math.round(r.size * 2));
    return (
      '<w:rPr>' + (r.link ? '<w:rStyle w:val="Hyperlink"/>' : '') +
      `<w:rFonts w:ascii="${esc(indic ? DEVA_FONT : f)}" w:hAnsi="${esc(indic ? DEVA_FONT : f)}" w:cs="${esc(cs)}"/>` +
      (r.bold ? '<w:b/><w:bCs/>' : '<w:b w:val="0"/><w:bCs w:val="0"/>') +
      (r.italic ? '<w:i/><w:iCs/>' : '') +
      (r.strike ? '<w:strike/>' : '') +
      `<w:color w:val="${hexOf(r.color)}"/>` +
      `<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>` +
      (r.under ? '<w:u w:val="single"/>' : r.link ? '<w:u w:val="none"/>' : '') +
      (r.shade && r.shade !== '#ffffff' ? `<w:shd w:val="clear" w:color="auto" w:fill="${hexOf(r.shade)}"/>` : '') +
      (r.up ? `<w:vertAlign w:val="${r.up}"/>` : '') +
      (r.rtl ? '<w:rtl/>' : '') + extra +
      (indic ? '<w:lang w:bidi="hi-IN"/>' : '') +
      '</w:rPr>'
    );
  }
  const text = (t: string) =>
    t
      .split(/(\t|\n)/)
      .filter(Boolean)
      .map((s) => (s === '\t' ? '<w:tab/>' : s === '\n' ? '<w:br/>' : `<w:t xml:space="preserve">${esc(s)}</w:t>`))
      .join('');
  function runXml(r: Run): string {
    // Raised text is stored at the size it has in the PDF; Word makes it smaller by itself.
    const q = r.up ? { ...r, size: r.size / 0.65 } : r;
    if (r.t === PAGE_MARK) return `<w:fldSimple w:instr=" PAGE "><w:r>${rPr(q)}<w:t>1</w:t></w:r></w:fldSimple>`;
    // Hindi and Latin parts of one run each get their own font.
    const parts = r.t.match(/[^\u0900-\u0DFF\u200C\u200D]+|[\u0900-\u0DFF\u200C\u200D]+(?:[\s.,:;()\-0-9]+(?=[\u0900-\u0DFF]))?(?:[\u0900-\u0DFF\u200C\u200D]+[\s.,:;()\-0-9]*(?=[\u0900-\u0DFF]|$))*/g) ?? [r.t];
    const xml = parts.map((t) => `<w:r>${rPr({ ...q, t })}${text(t)}</w:r>`).join('');
    if (!r.link) return xml;
    let id = links.get(r.link);
    if (!id) links.set(r.link, (id = rel('hyperlink', r.link, true)));
    return `<w:hyperlink r:id="${id}" w:history="1">${xml}</w:hyperlink>`;
  }

  // ---- Lists ----
  const abstracts: string[] = [];
  const nums: string[] = [];
  const kinds = new Map<string, number>();
  const live = new Map<string, { num: number; n: number }>();
  let bulletNum = new Map<string, number>();
  function numPr(p: Para): string {
    const m = p.mark!;
    const [fmt, style] = m.style?.includes('|') ? m.style.split('|') : ['bullet', ''];
    let ch = m.text;
    if (fmt === 'bullet') ch = /^[\uF000-\uF0FF●∙·o§]$/.test(ch) ? (ch === 'o' ? '◦' : ch === '§' || ch === '\uF0A7' ? '▪' : ch === '\uF0FC' ? '✓' : ch === '\uF0D8' || ch === '\uF076' ? '➢' : '•') : ch;
    const key = fmt === 'bullet' ? 'b' + ch : m.style!;
    let abs = kinds.get(key);
    if (abs === undefined) {
      abs = abstracts.length;
      kinds.set(key, abs);
      const f = /[➢✓❖▪◦]/.test(ch) ? 'Segoe UI Symbol' : 'Arial';
      const lvls = Array.from({ length: 9 }, (_, i) => `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/><w:lvlText w:val="${esc(fmt === 'bullet' ? ch : style.replace('%', `%${i + 1}`))}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${360 * (i + 1)}" w:hanging="360"/></w:pPr>${fmt === 'bullet' ? `<w:rPr><w:rFonts w:ascii="${f}" w:hAnsi="${f}" w:cs="${f}" w:hint="default"/></w:rPr>` : ''}</w:lvl>`).join('');
      abstracts.push(`<w:abstractNum w:abstractNumId="${abs}"><w:multiLevelType w:val="hybridMultilevel"/>${lvls}</w:abstractNum>`);
    }
    let num: number;
    if (fmt === 'bullet') {
      num = bulletNum.get(key) ?? 0;
      if (!num) {
        nums.push(`<w:num w:numId="${nums.length + 1}"><w:abstractNumId w:val="${abs}"/></w:num>`);
        bulletNum.set(key, (num = nums.length));
      }
    } else {
      const l = live.get(key);
      if (l && l.n + 1 === m.n) (num = l.num), (l.n = m.n!);
      else {
        nums.push(`<w:num w:numId="${nums.length + 1}"><w:abstractNumId w:val="${abs}"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="${m.n}"/></w:lvlOverride></w:num>`);
        num = nums.length;
        live.set(key, { num, n: m.n! });
      }
    }
    return `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${num}"/></w:numPr>`;
  }

  // ---- Paragraphs ----
  type Env = { l: number; r: number; cell?: boolean };
  function para(p: Para, e: Env, x: { page?: boolean; column?: boolean; sect?: string; before?: number; lead?: string } = {}): string {
    const rtl = !!p.runs.length && p.runs.every((r) => r.rtl);
    const before = tw(Math.max(0, x.before ?? p.before));
    const left = p.align === 'center' ? 0 : p.align === 'right' ? 0 : Math.max(0, p.left - e.l);
    const right = p.align === 'both' || p.align === 'right' ? Math.max(0, e.r - p.right) : 0;
    const first = p.align === 'center' || p.align === 'right' ? 0 : Math.max(-left, p.first - p.left);
    const line = p.pitch ? Math.round(Math.min(3, Math.max(0.8, p.pitch / (p.size * natural(p)))) * 240) : 240;
    const small = !p.runs.length;
    let pPr = '';
    if (p.heading) pPr += `<w:pStyle w:val="Heading${p.heading}"/>`;
    else if (p.mark) pPr += '<w:pStyle w:val="ListParagraph"/>';
    if (x.page) pPr += '<w:pageBreakBefore/>';
    if (p.mark) pPr += numPr(p);
    if (p.line) pPr += `<w:pBdr><w:bottom w:val="single" w:sz="${Math.min(48, Math.max(4, Math.round(p.line.w * 8)))}" w:space="1" w:color="${hexOf(p.line.color)}"/></w:pBdr>`;
    if (p.shade && p.shade !== '#ffffff') pPr += `<w:shd w:val="clear" w:color="auto" w:fill="${hexOf(p.shade)}"/>`;
    if (p.tabs) pPr += `<w:tabs>${p.tabs.map((t) => `<w:tab w:val="${t.right ? 'right' : 'left'}"${t.dots ? ' w:leader="dot"' : ''} w:pos="${tw(t.at - e.l)}"/>`).join('')}</w:tabs>`;
    if (rtl) pPr += '<w:bidi/>';
    pPr += small ? `<w:spacing w:before="${before}" w:after="0" w:line="60" w:lineRule="exact"/>` : `<w:spacing w:before="${before}" w:after="0" w:line="${line}" w:lineRule="auto"/>`;
    pPr += `<w:ind w:left="${tw(left)}" w:right="${tw(right)}"${first < -0.3 ? ` w:hanging="${tw(-first)}"` : first > 0.3 ? ` w:firstLine="${tw(first)}"` : ' w:firstLine="0"'}/>`;
    const jc = rtl ? (p.align === 'left' ? 'right' : p.align) : p.align;
    if (jc !== 'left') pPr += `<w:jc w:val="${rtl && jc === 'right' ? 'left' : jc}"/>`;
    if (p.mark) pPr += rPr({ ...p.mark.run, link: undefined });
    if (x.sect) pPr += x.sect;
    return `<w:p><w:pPr>${pPr}</w:pPr>${x.column ? '<w:r><w:br w:type="column"/></w:r>' : ''}${x.lead ?? ''}${p.runs.map(runXml).join('')}</w:p>`;
  }
  /** An almost invisible line: a gap, a place for pictures that float, or the end of a section. */
  const gap = (h: number, x: { page?: boolean; column?: boolean; sect?: string; lead?: string } = {}) =>
    `<w:p><w:pPr>${x.page ? '<w:pageBreakBefore/>' : ''}<w:spacing w:before="0" w:after="0" w:line="${tw(Math.max(1, Math.min(1500, h)))}" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr>${x.sect ?? ''}</w:pPr>${x.column ? '<w:r><w:br w:type="column"/></w:r>' : ''}${x.lead ?? ''}</w:p>`;

  // ---- Pictures ----
  const graphic = (id: string, n: number, w: number, h: number) =>
    `<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="Picture ${n}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>`;
  function inline(p: Pic, max: number): string {
    if (!p.data) return '';
    const k = Math.min(1, max / (p.x1 - p.x0));
    const [w, h] = [(p.x1 - p.x0) * k, (p.y1 - p.y0) * k];
    const n = nextId++;
    return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${emu(w)}" cy="${emu(h)}"/><wp:docPr id="${n}" name="Picture ${n}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>${graphic(addImage(p.data.bytes, p.data.ext), n, w, h)}</wp:inline></w:drawing></w:r>`;
  }
  function anchor(b: { x0: number; y0: number; x1: number; y1: number }, data: { bytes: Uint8Array; ext: 'png' | 'jpeg' }, behind: boolean, wrap: boolean): string {
    const n = nextId++;
    const [w, h] = [b.x1 - b.x0, b.y1 - b.y0];
    return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="${wrap ? 57150 : 0}" distR="${wrap ? 57150 : 0}" simplePos="0" relativeHeight="${n}" behindDoc="${behind ? 1 : 0}" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>${Math.round(b.x0 * 12700)}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>${Math.round(b.y0 * 12700)}</wp:posOffset></wp:positionV><wp:extent cx="${emu(w)}" cy="${emu(h)}"/><wp:effectExtent l="0" t="0" r="0" b="0"/>${wrap ? '<wp:wrapSquare wrapText="bothSides"/>' : '<wp:wrapNone/>'}<wp:docPr id="${n}" name="Picture ${n}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>${graphic(addImage(data.bytes, data.ext), n, w, h)}</wp:anchor></w:drawing></w:r>`;
  }
  function picPara(p: Pic, e: Env, x: { page?: boolean; column?: boolean; sect?: string; before?: number; lead?: string } = {}): string {
    const w = p.x1 - p.x0;
    const mid = Math.abs((p.x0 + p.x1) / 2 - (e.l + e.r) / 2) < 4;
    const right = !mid && e.r - p.x1 < 3 && p.x0 - e.l > 20;
    return `<w:p><w:pPr>${x.page ? '<w:pageBreakBefore/>' : ''}<w:spacing w:before="${tw(x.before ?? p.before)}" w:after="0" w:line="240" w:lineRule="auto"/>${!mid && !right ? `<w:ind w:left="${tw(Math.max(0, Math.min(p.x0 - e.l, e.r - e.l - w)))}"/>` : ''}${mid ? '<w:jc w:val="center"/>' : right ? '<w:jc w:val="right"/>' : ''}${x.sect ?? ''}</w:pPr>${x.column ? '<w:r><w:br w:type="column"/></w:r>' : ''}${x.lead ?? ''}${inline(p, e.r - e.l)}</w:p>`;
  }

  // ---- Tables ----
  /** How much the rows of a table shrink on a page that is printed to its very edge, so that Word does not need a second page. */
  const shrink = new Map<Block, number>();
  function tableXml(b: TableBlock, e: Env): string {
    const k = shrink.get(b) ?? 1;
    const t = b.t;
    const nc = t.xs.length - 1;
    const nr = t.ys.length - 1;
    // Tight tables have no room for padding.
    const PAD = t.gaps?.some((g) => g[1] - g[0] < 6) ? 0 : 2;
    const noWrap = (c: Cell) => !t.ruled && c.lines.length === 1;
    const cols = t.xs.slice(1).map((x, i) => Math.max(20, tw(x) - tw(t.xs[i])));
    const line = (side: string, c?: string) => (c ? `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="${hexOf(c)}"/>` : `<w:${side} w:val="nil"/>`);
    let rows = '';
    for (let r = 0; r < nr; r++) {
      let tcs = '';
      // Cells whose first lines stand on one height are set to the top, with the space above them.
      const row = t.cells.filter((q) => q.r === r && q.rs === 1 && q.lines.length);
      const first = Math.min(...row.map((q) => q.lines[0].y0));
      const flush = row.length > 1 && row.some((q) => q.lines.length > 1) && row.every((q) => q.lines[0].y0 - first < 1.6);
      for (let c = 0; c < nc; ) {
        const cell = t.cells.find((q) => r >= q.r && r < q.r + q.rs && c >= q.c && c < q.c + q.cs);
        if (!cell) {
          tcs += `<w:tc><w:tcPr><w:tcW w:w="${cols[c]}" w:type="dxa"/></w:tcPr><w:p/></w:tc>`;
          c++;
          continue;
        }
        const w = cols.slice(cell.c, cell.c + cell.cs).reduce((a, q) => a + q, 0);
        const box = cellBox(t, cell);
        const start = cell.r === r;
        const inner = start ? cellBlocks(b.content.get(cell) ?? [], cell, { l: box.x0 + PAD, r: box.x1 - PAD, cell: true }, flush ? Math.min(14, Math.max(0, first - box.y0 - 1)) : 0) : '<w:p/>';
        const top = Math.min(...cell.lines.map((l) => l.y0));
        const low = box.y1 - Math.max(...cell.lines.map((l) => l.y1));
        const room = top - box.y0;
        const v = !cell.lines.length || !t.ruled || (flush && cell.rs === 1) ? '' : Math.abs(room - low) < Math.max(3, (box.y1 - box.y0) * 0.12) ? '<w:vAlign w:val="center"/>' : room > low + 6 ? '<w:vAlign w:val="bottom"/>' : '';
        tcs +=
          `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>` +
          (cell.cs > 1 ? `<w:gridSpan w:val="${cell.cs}"/>` : '') +
          (cell.rs > 1 ? (start ? '<w:vMerge w:val="restart"/>' : '<w:vMerge/>') : '') +
          `<w:tcBorders>${line('top', cell.top)}${line('left', cell.left)}${line('bottom', cell.bottom)}${line('right', cell.right)}</w:tcBorders>` +
          (cell.fill && cell.fill !== '#ffffff' ? `<w:shd w:val="clear" w:color="auto" w:fill="${hexOf(cell.fill)}"/>` : '') +
          `${noWrap(cell) ? '<w:noWrap/>' : ''}${v}</w:tcPr>${inner}</w:tc>`;
        c = cell.c + cell.cs;
      }
      const h = (t.ys[r + 1] - t.ys[r]) * k;
      rows += `<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${tw(Math.max(4, h - (t.ruled ? 0.5 : 0)))}" w:hRule="atLeast"/></w:trPr>${tcs}</w:tr>`;
    }
    return `<w:tbl><w:tblPr><w:tblW w:w="${cols.reduce((a, q) => a + q, 0)}" w:type="dxa"/><w:tblInd w:w="${tw(t.x0 - e.l)}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="${tw(PAD)}" w:type="dxa"/><w:right w:w="${tw(PAD)}" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cols.map((q) => `<w:gridCol w:w="${q}"/>`).join('')}</w:tblGrid>${rows}</w:tbl>`;
  }
  function cellBlocks(blocks: Block[], cell: Cell, e: Env, above: number): string {
    if (!blocks.length) return '<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr></w:p>';
    let out = '';
    blocks.forEach((b, i) => {
      if (b.kind === 'p') out += para(b, e, { before: i ? b.before : above });
      else if (b.kind === 'pic') out += picPara(b, e, { before: i ? b.before : 0 });
      else out += (i ? gap(b.before) : '') + tableXml(b, e);
    });
    if (blocks[blocks.length - 1].kind === 'table') out += gap(1);
    return out;
  }

  // ---- Sections ----
  interface Sec {
    w: number;
    h: number;
    cols: { x0: number; x1: number }[];
    start: 'nextPage' | 'continuous';
    top: number;
    bottom: number;
    blocks: { b: Block | null; col?: boolean; page?: boolean; before?: number; lead?: string }[];
    pic?: boolean;
    first?: boolean;
  }
  const flows = o.pages.filter((p) => p.flow && !p.picture).map((p) => p.flow!);
  const same = (a: { w: number; h: number }, b: { w: number; h: number }) => Math.abs(a.w - b.w) < 2 && Math.abs(a.h - b.h) < 2;
  // Margins shared by all pages of one size, so that they form one section.
  const marginsOf = (w: number, h: number) => {
    const ps = flows.filter((f) => same(f.data, { w, h }));
    const edges = (list: Column[]): [number, number] => [Math.min(...list.flatMap((c) => c.blocks.map(leftOf))), Math.max(...list.flatMap((c) => c.blocks.map(rightOf)))];
    const cols = ps.flatMap((f) => f.parts.flatMap((q) => q.cols));
    let [l, r] = edges(cols);
    // Columns of text on the page reach to its margins.
    for (const f of ps) for (const q of f.parts) if (q.cols.length > 1) (l = Math.min(l, q.cols[0].x0)), (r = Math.max(r, q.cols[q.cols.length - 1].x1 + 2));
    if (!Number.isFinite(l)) [l, r] = [w * 0.1, w * 0.9];
    l = Math.max(0, Math.min(l, w * 0.45));
    r = Math.min(w, Math.max(r, w - l, l + w * 0.3));
    const tops = ps.map((f) => Math.min(...f.parts.map((q) => q.y0)));
    const ends = ps.map((f) => Math.max(...f.parts.map((q) => q.y1)));
    return { l, r, top: Math.max(4, Math.min(h * 0.4, ...tops) - 1), bottom: Math.max(8, h - Math.max(h * 0.3, ...ends) - 26) };
  };
  const cache: { w: number; h: number; m: ReturnType<typeof marginsOf> }[] = [];
  const margins = (w: number, h: number) => {
    let c = cache.find((q) => same(q, { w, h }));
    if (!c) cache.push((c = { w, h, m: marginsOf(w, h) }));
    return c.m;
  };

  const secs: Sec[] = [];
  o.pages.forEach((pg, i) => {
    const flow = pg.flow;
    const w = flow?.data.w ?? pg.picture!.w;
    const h = flow?.data.h ?? pg.picture!.h;
    const m = margins(w, h);
    const prev = secs[secs.length - 1];
    const joinable = (cols: number) => prev && prev.cols.length === 1 && cols === 1 && same(prev, { w, h });
    if (pg.picture) {
      const lead = anchor({ x0: 0, y0: 0, x1: w, y1: h }, pg.picture, false, false);
      if (joinable(1)) prev.blocks.push({ b: null, page: true, lead });
      else secs.push({ w, h, cols: [{ x0: m.l, x1: m.r }], start: 'nextPage', top: m.top, bottom: m.bottom, blocks: [{ b: null, lead }], first: !i });
      return;
    }
    const f = flow!;
    if (!f.parts.length) {
      // An empty page stays an empty page.
      if (!o.pageBreaks) return;
      if (joinable(1)) prev.blocks.push({ b: null, page: true });
      else secs.push({ w, h, cols: [{ x0: m.l, x1: m.r }], start: 'nextPage', top: m.top, bottom: m.bottom, blocks: [{ b: null }], first: !i });
      return;
    }
    let lead = f.floats.filter((q) => q.data).map((q) => anchor(q, q.data!, q.how === 'behind', q.how === 'float' && !q.loose)).join('');
    const used = Math.max(...f.parts.map((q) => q.y1)) - m.top;
    const room = h - m.top - m.bottom - 14;
    if (used > room) for (const q of f.parts) for (const c of q.cols) for (const b of c.blocks) if (b.kind === 'table') shrink.set(b, Math.max(0.8, (room - 30) / used));
    f.parts.forEach((part, k) => {
      const newPage = !k && (o.pageBreaks || !prev);
      const first = !k ? part.y0 - m.top : Math.max(0, part.y0 - f.parts[k - 1].y1 - 2);
      const cur = secs[secs.length - 1];
      const one = part.cols.length === 1;
      let sec: Sec;
      const list: Sec['blocks'] = [];
      if (!one && k && cur) cur.blocks.push({ b: null, before: first });
      part.cols.forEach((c, ci) => {
        const least = Math.min(...c.blocks.map((b) => b.y0));
        c.blocks.forEach((b, bi) => list.push({ b, col: ci > 0 && !bi, before: bi ? undefined : Math.max(0, (one ? first : (k ? 0 : first) + Math.max(0, least - part.y0 - 4))) }));
      });
      if (!list.length) return;
      if (lead) {
        if (list[0].b!.kind === 'table') list.unshift({ b: null });
        list[0].lead = lead;
        lead = '';
      }
      if (one && cur && cur.cols.length === 1 && same(cur, { w, h }) && (!k || !newPage)) {
        if (newPage) list[0].page = true;
        else if (!k && list[0].before !== undefined) list[0].before = list[0].b && list[0].b.kind === 'p' ? list[0].b.size * 0.4 : 6;
        cur.blocks.push(...list);
        return;
      }
      const cols = one ? [{ x0: m.l, x1: m.r }] : part.cols.map((c) => ({ x0: Math.min(c.x0, ...c.blocks.map(leftOf)), x1: Math.max(c.x1, ...c.blocks.map(rightOf)) }));
      if (!one) cols.forEach((c, ci) => (c.x1 = ci + 1 < cols.length ? Math.min(c.x1 + 2, cols[ci + 1].x0 - 3) : Math.min(w, c.x1 + 2)));
      sec = { w, h, cols, start: k || (!newPage && cur) ? 'continuous' : 'nextPage', top: m.top, bottom: m.bottom, blocks: list, first: !secs.length };
      secs.push(sec);
    });
  });

  // ---- Header and footer ----
  let refs = '';
  const hf = o.headFoot;
  const wide = secs[0] ? margins(secs[0].w, secs[0].h) : null;
  const extra: string[] = [];
  const partRels: string[] = [];
  if (hf && wide) {
    for (const [kind, list] of [['header', hf.header], ['footer', hf.footer]] as const) {
      if (!list.length) continue;
      const n = rels.length;
      const body = list.map((p) => para(p, { l: wide.l, r: wide.r })).join('');
      // Links in a header have a list of their own.
      const own = rels.splice(n);
      if (own.length) zip.file(`word/_rels/${kind}1.xml.rels`, `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${own.join('')}</Relationships>`);
      links.clear();
      const tag = kind === 'header' ? 'hdr' : 'ftr';
      zip.file(`word/${kind}1.xml`, `${HEAD}<w:${tag} ${NS}>${body}</w:${tag}>`);
      partRels.push(`<Override PartName="/word/${kind}1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${kind}+xml"/>`);
      refs += `<w:${kind}Reference w:type="default" r:id="${rel(kind, `${kind}1.xml`)}"/>`;
    }
  }
  const sectPr = (s: Sec) => {
    const left = Math.max(0, s.cols[0].x0);
    const right = Math.max(0, s.w - s.cols[s.cols.length - 1].x1);
    const cols =
      s.cols.length > 1
        ? `<w:cols w:num="${s.cols.length}" w:equalWidth="0">${s.cols.map((c, i) => `<w:col w:w="${tw(c.x1) - tw(c.x0)}"${i + 1 < s.cols.length ? ` w:space="${tw(s.cols[i + 1].x0) - tw(c.x1)}"` : ''}/>`).join('')}</w:cols>`
        : '<w:cols w:space="720"/>';
    return (
      `<w:sectPr>${s === secs[0] ? refs : ''}<w:type w:val="${s.start}"/><w:pgSz w:w="${tw(s.w)}" w:h="${tw(s.h)}"${s.w > s.h ? ' w:orient="landscape"' : ''}/>` +
      `<w:pgMar w:top="${tw(s.top)}" w:right="${tw(right)}" w:bottom="${tw(s.bottom)}" w:left="${tw(left)}" w:header="${tw(hf?.header.length ? hf.top : 20)}" w:footer="${tw(hf?.footer.length ? hf.bottom : 20)}" w:gutter="0"/>` +
      `${hf?.start !== undefined && s === secs[0] ? `<w:pgNumType w:start="${hf.start}"/>` : ''}${cols}${hf?.notOnFirst && s === secs[0] ? '<w:titlePg/>' : ''}</w:sectPr>`
    );
  };

  let body = '';
  secs.forEach((s, si) => {
    const last = si === secs.length - 1;
    let col = 0;
    s.blocks.forEach((q, i) => {
      if (q.col) col++;
      const e: Env = { l: s.cols[Math.min(col, s.cols.length - 1)].x0, r: s.cols[Math.min(col, s.cols.length - 1)].x1 };
      const end = i === s.blocks.length - 1 && !last ? sectPr(s) : undefined;
      const x = { page: q.page, column: q.col, sect: end, before: q.before, lead: q.lead };
      const b = q.b;
      if (!b) body += end && (q.before ?? 1) > 1 ? gap(q.before!, { ...x, sect: undefined }) + gap(1, { sect: end }) : gap(q.before ?? 1, x);
      else if (b.kind === 'p') body += para(b, e, x);
      else if (b.kind === 'pic') body += picPara(b, e, x);
      else {
        const before = q.before ?? b.before;
        const prevTable = s.blocks[i - 1]?.b?.kind === 'table';
        if (before > 2 || q.page || q.col || q.lead || prevTable || !body) body += gap(before, { page: q.page, column: q.col, lead: q.lead });
        body += tableXml(b, e);
        if (end || i === s.blocks.length - 1) body += gap(1, { sect: end });
      }
    });
  });
  if (!body) body = '<w:p/>';
  const document = `${HEAD}<w:document ${NS}><w:body>${body}${secs.length ? sectPr(secs[secs.length - 1]) : '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr>'}</w:body></w:document>`;

  // ---- The other parts ----
  fonts.add(base);
  const hs = [1.7, 1.35, 1.15].map((k) => Math.round(bodySize * k * 2));
  const heading = (n: number) =>
    `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="9"/><w:qFormat/><w:pPr><w:keepNext/><w:keepLines/><w:outlineLvl w:val="${n - 1}"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="${hs[n - 1]}"/><w:szCs w:val="${hs[n - 1]}"/></w:rPr></w:style>`;
  const styles =
    `${HEAD}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${esc(base)}" w:hAnsi="${esc(base)}" w:eastAsia="${esc(base)}" w:cs="${DEVA_FONT}"/><w:sz w:val="${Math.round(bodySize * 2)}"/><w:szCs w:val="${Math.round(bodySize * 2)}"/><w:lang w:val="en-IN" w:eastAsia="en-US" w:bidi="hi-IN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>` +
    '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
    '<w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont"><w:name w:val="Default Paragraph Font"/><w:uiPriority w:val="1"/><w:semiHidden/></w:style>' +
    '<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>' +
    [1, 2, 3].map(heading).join('') +
    '<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:uiPriority w:val="34"/><w:qFormat/></w:style>' +
    '<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:uiPriority w:val="99"/><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr></w:style></w:styles>';
  const table = [...fonts].map((f) => {
    const alt = f === DEVA_FONT ? 'Mangal' : KNOWN.some((k) => k[1] === f) ? '' : MONO.test(f) ? 'Courier New' : SERIF.test(f) ? 'Times New Roman' : 'Arial';
    return `<w:font w:name="${esc(f)}">${alt ? `<w:altName w:val="${alt}"/>` : ''}<w:charset w:val="00"/><w:family w:val="${MONO.test(f) ? 'modern' : SERIF.test(f) ? 'roman' : 'swiss'}"/><w:pitch w:val="${MONO.test(f) ? 'fixed' : 'variable'}"/></w:font>`;
  });
  const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  zip.file('[Content_Types].xml', `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/fontTable.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.fontTable+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>${partRels.join('')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`);
  zip.file('_rels/.rels', `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="${REL}/extended-properties" Target="docProps/app.xml"/></Relationships>`);
  zip.file('word/document.xml', document);
  zip.file('word/_rels/document.xml.rels', `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.join('')}</Relationships>`);
  zip.file('word/styles.xml', styles);
  zip.file('word/settings.xml', `${HEAD}<w:settings ${NS}><w:zoom w:percent="100"/><w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat><w:themeFontLang w:val="en-IN" w:bidi="hi-IN"/></w:settings>`);
  zip.file('word/fontTable.xml', `${HEAD}<w:fonts ${NS}>${table.join('')}</w:fonts>`);
  zip.file('word/numbering.xml', `${HEAD}<w:numbering ${NS}>${abstracts.join('')}${nums.join('')}</w:numbering>`);
  zip.file('docProps/core.xml', `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(o.title)}</dc:title><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`);
  zip.file('docProps/app.xml', `${HEAD}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Tuloza</Application></Properties>`);
  return files.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

/** Left and right edge that a block needs. */
function leftOf(b: Block): number {
  return b.kind === 'p' ? (b.align === 'center' || b.align === 'right' ? Infinity : Math.min(b.left, b.first)) : b.x0;
}
function rightOf(b: Block): number {
  return b.kind === 'p' ? (b.align === 'left' || b.align === 'center' ? -Infinity : b.right) : b.x1;
}
