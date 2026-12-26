/** The question paper as a Word file, written part by part: real fractions, tabs for the marks, columns, page numbers. */
import { parseRich, type Node } from './_exampack-qp-math';
import { OPT, ROMAN, answerOf, arrange, paperMarks, type Item, type Paper } from './_exampack-qp-core';
import { both, optText, PAGE, secNote, secSum, SETS, words } from './_exampack-qp-doc';

const xml = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const mm = (v: number) => Math.round((v / 25.4) * 1440);
const emu = (v: number) => Math.round(v * 36000);
type Fmt = { b?: boolean; z?: number };
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

const rpr = (f: Fmt, extra = '') => {
  const t = `${f.b ? '<w:b/><w:bCs/>' : ''}${f.z ? `<w:sz w:val="${Math.round(f.z * 2)}"/><w:szCs w:val="${Math.round(f.z * 2)}"/>` : ''}${extra}`;
  return t ? `<w:rPr>${t}</w:rPr>` : '';
};
const run = (t: string, f: Fmt, extra = '') => t.split('\n').map((l, i) => `<w:r>${rpr(f, extra)}${i ? '<w:br/>' : ''}<w:t xml:space="preserve">${xml(l)}</w:t></w:r>`).join('');
/** Inside a fraction Word wants its own kind of runs: upright letters, as typed. */
const mrun = (t: string) => `<m:r><m:rPr><m:nor/></m:rPr><w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/></w:rPr><m:t xml:space="preserve">${xml(t)}</m:t></m:r>`;
/** Equations have no raised letters, so a power is written with the sign it belongs to. */
const maths = (n: Node[]): string => {
  let out = '';
  let prev = ''; // text that a power may still belong to
  const tail = () => {
    const base = /(?:[0-9A-Za-z.\u0900-\u097F]+|[^])$/.exec(prev)?.[0] ?? '';
    const head = prev.slice(0, prev.length - base.length);
    prev = '';
    return (head ? mrun(head) : '') + '\u0001' + `<m:e>${base ? mrun(base) : ''}</m:e>`;
  };
  const flush = () => {
    if (prev) out += mrun(prev);
    prev = '';
  };
  for (let i = 0; i < n.length; i++) {
    const x = n[i];
    if (x.k === 't' && x.v) {
      const y = n[i + 1];
      const [head, e] = tail().split('\u0001');
      const two = y?.k === 't' && y.v && y.v !== x.v ? y : null;
      if (two) {
        const [sub, sup] = x.v === 'sub' ? [x, two] : [two, x];
        out += `${head}<m:sSubSup>${e}<m:sub>${mrun(sub.s)}</m:sub><m:sup>${mrun(sup.s)}</m:sup></m:sSubSup>`;
        i++;
      } else out += x.v === 'sup' ? `${head}<m:sSup>${e}<m:sup>${mrun(x.s)}</m:sup></m:sSup>` : `${head}<m:sSub>${e}<m:sub>${mrun(x.s)}</m:sub></m:sSub>`;
    } else if (x.k === 't') prev += x.s;
    else {
      flush();
      out += x.k === 'frac' ? `<m:f><m:num>${maths(x.a)}</m:num><m:den>${maths(x.d)}</m:den></m:f>` : `<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>${maths(x.a)}</m:e></m:rad>`;
    }
  }
  flush();
  return out;
};
const rich = (t: string, f: Fmt = {}): string => parseRich(t, !!f.b).map((x) => (x.k === 't'
  ? run(x.s, { ...f, b: x.b }, x.v ? `<w:vertAlign w:val="${x.v === 'sup' ? 'superscript' : 'subscript'}"/>` : '')
  : `<m:oMath>${maths([x])}</m:oMath>`)).join('');

interface P {
  al?: 'left' | 'center' | 'right';
  before?: number;
  after?: number;
  left?: number;
  hang?: number;
  tabs?: [string, number][];
  keep?: boolean;
  border?: boolean;
  /** One of several ruled lines below each other. */
  ruled?: boolean;
}
const para = (inner: string, o: P = {}) =>
  `<w:p><w:pPr>${o.keep ? '<w:keepNext/>' : ''}<w:keepLines/>${o.border ? '<w:pBdr><w:bottom w:val="single" w:sz="8" w:space="4" w:color="auto"/></w:pBdr>' : ''}${o.ruled ? '<w:pBdr><w:bottom w:val="single" w:sz="4" w:space="1" w:color="9A9AA2"/><w:between w:val="single" w:sz="4" w:space="1" w:color="9A9AA2"/></w:pBdr>' : ''}${o.tabs?.length ? `<w:tabs>${o.tabs.map(([k, v]) => `<w:tab w:val="${k}" w:pos="${mm(v)}"/>`).join('')}</w:tabs>` : ''}<w:spacing w:before="${Math.round((o.before ?? 0) * 20)}" w:after="${Math.round((o.after ?? 2) * 20)}"/>${o.left !== undefined ? `<w:ind w:left="${mm(o.left)}"${o.hang ? ` w:hanging="${mm(o.hang)}"` : ''}/>` : ''}<w:jc w:val="${o.al ?? 'left'}"/></w:pPr>${inner}</w:p>`;
const TAB = '<w:r><w:tab/></w:r>';
function tableOf(cells: string[][], widths: number[], indent: number): string {
  const p = (t: string, keep: boolean) => `<w:p><w:pPr>${keep ? '<w:keepNext/>' : ''}<w:spacing w:before="0" w:after="20"/></w:pPr>${t}</w:p>`;
  return `<w:tbl><w:tblPr><w:tblW w:w="${mm(widths.reduce((a, b) => a + b, 0))}" w:type="dxa"/><w:tblInd w:w="${mm(indent)}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map((x) => `<w:gridCol w:w="${mm(x)}"/>`).join('')}</w:tblGrid>${cells.map((r, k) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${r.map((c, i) => `<w:tc><w:tcPr><w:tcW w:w="${mm(widths[i])}" w:type="dxa"/></w:tcPr>${p(c, k < cells.length - 1)}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>`;
}

interface Media {
  id: number;
  data: Uint8Array;
  ext: 'png' | 'jpeg';
  ratio: number;
}
async function media(url: string, id: number): Promise<Media | null> {
  const m = /^data:image\/(png|jpeg);base64,(.+)$/.exec(url);
  if (!m) return null;
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
  } catch {
    return null;
  }
  return { id, data: Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0)), ext: m[1] as 'png' | 'jpeg', ratio: img.naturalHeight / img.naturalWidth };
}
const picture = (m: Media, w: number, h = w * m.ratio) =>
  `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${emu(w)}" cy="${emu(h)}"/><wp:docPr id="${m.id}" name="Picture ${m.id}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${m.id}" name="Picture ${m.id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="img${m.id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;

/** `set` -1 writes the answer keys of all sets. */
export async function paperWord(p: Paper, set: number): Promise<Blob> {
  const { default: JSZip } = await import('jszip');
  const [W, H] = PAGE[p.paper];
  const m = 16;
  const w = W - 2 * m;
  const W0 = words(p);
  const cols = set < 0 ? 1 : p.cols;
  const cw = cols === 2 ? (w - 8) / 2 : w;
  const pics = new Map<string, Media>();
  const load = async (u: string) => {
    if (u && !pics.has(u)) {
      const x = await media(u, pics.size + 1);
      if (x) pics.set(u, x);
    }
  };
  await load(p.logo);
  if (set >= 0) for (const s of p.secs) for (const q of s.qs) await load(q.img);

  const pair = (k: string, v: string) => (v.trim() ? `${k}: ${v.trim()}` : '');
  const head = (s: number, key: boolean): string => {
    const logo = p.logo && pics.get(p.logo);
    const out: string[] = [];
    if (logo) out.push(para(picture(logo, Math.min(18, 18 / logo.ratio)), { al: 'center', keep: true }));
    if (p.school.trim()) out.push(para(run(p.school.trim(), { b: true, z: 17 }), { al: 'center', keep: true }));
    if (p.exam.trim()) out.push(para(run(p.exam.trim(), { b: true, z: 12.5 }), { al: 'center', keep: true }));
    if (key) out.push(para(run(W0.key, { b: true, z: 12 }), { al: 'center', keep: true }));
    if (p.sets > 1) out.push(para(run(`${W0.set.split(' / ')[0]} ${SETS[s]}`, { b: true, z: 13 }), { al: 'right', keep: true }));
    const row = (a: string, b: string, c = '') => (a || b || c ? out.push(para([a ? run(a, { b: true }) : '', c ? TAB + run(c, { b: true }) : '', b ? TAB + run(b, { b: true }) : ''].join(''), { tabs: c ? [['center', w / 2], ['right', w]] : [['right', w]], keep: true })) : 0);
    row(pair(W0.cls, p.cls), pair(W0.subject, p.subject));
    if (!key) {
      row(pair(W0.time, p.time), pair(W0.max, String(p.max || paperMarks(p) || '')), pair(W0.date, p.date));
      if (p.rollBox) out.push(para(run(`${W0.roll}: ____________________`, {}), { before: 4, keep: true }));
    }
    out.push(para('', { border: true, after: 6 }));
    if (!key && p.rules.trim()) {
      out.push(para(run(W0.rules, { b: true }), { keep: true }));
      const L = p.rules.trim().split('\n');
      L.forEach((r, i) => out.push(para(rich(`${L.length > 1 && !/^\s*(?:\d|[०-९]|\(|•|-)/.test(r) ? `${i + 1}. ` : ''}${r.trim()}`))));
      out.push(para('', { after: 2 }));
    }
    return out.join('');
  };
  const num = 9;
  const question = (it: Item): string => {
    const { q } = it;
    const out: string[] = [];
    const lines = (both(p, q.t, q.t2) + (q.k === 'tf' ? ` (${W0.tf})` : '')).split('\n');
    const more = (i: number) => i < lines.length - 1 || !!q.opts.length || !!q.left.length || !!q.img || !!q.or.trim();
    lines.forEach((l, i) => out.push(para(`${i ? '' : run(`${it.n}.`, {}) + TAB}${rich(l)}${!i && q.marks ? TAB + run(`[${q.marks}]`, {}) : ''}`, { left: num, hang: i ? 0 : num, tabs: [['left', num], ['right', cw]], before: i ? 0 : 5, keep: more(i) })));
    const im = q.img && pics.get(q.img);
    if (im) out.push(para(picture(im, ((cw - num - 10) * q.iw) / 100), { left: num, keep: !!q.opts.length }));
    if (q.k === 'mcq') {
      const texts = it.opts.map((i, k) => ({ l: OPT[p.opt][k], t: optText(p, q, i) }));
      const long = Math.max(...texts.map((x) => x.t.length + 4)) * p.z * 0.19;
      const n = q.cols || (texts.length <= 4 && long < (cw - num) / 4 ? 4 : long < (cw - num) / 2 ? 2 : 1);
      const width = (cw - num) / n;
      const rows: string[][] = [];
      for (let r = 0; r < texts.length; r += n) rows.push(Array.from({ length: n }, (_, k) => (texts[r + k] ? `${run(`(${texts[r + k].l}) `, {})}${rich(texts[r + k].t)}` : '')));
      out.push(tableOf(rows, Array(n).fill(width), num));
    } else if (q.k === 'match') {
      const names = OPT[p.opt === '1' ? 'a' : p.opt];
      const rows = [[run(W0.colA, { b: true }), run(W0.colB, { b: true })]];
      for (let r = 0; r < Math.max(q.left.length, q.right.length); r++) {
        const a = q.left[r]?.trim();
        const b = q.right[it.right[r]]?.trim();
        rows.push([a ? run(`(${ROMAN[r]}) `, {}) + rich(a) : '', b ? run(`(${names[r] ?? r + 1}) `, {}) + rich(b) : '']);
      }
      out.push(tableOf(rows, [(cw - num) / 2, (cw - num) / 2], num), para('', { after: 0 }));
    }
    const or = both(p, q.or, q.or2);
    if (or) out.push(para(run(W0.or, { b: true }), { al: 'center', keep: true }), ...or.split('\n').map((l) => para(rich(l), { left: num })));
    for (let i = 0; i < q.lines; i++) out.push(para('', { left: num, before: 9, after: 0, ruled: true }));
    return out.join('');
  };

  const sect = (n: number, type: string, foot: boolean) => `<w:sectPr>${foot ? '<w:footerReference w:type="default" r:id="rId2"/>' : ''}<w:type w:val="${type}"/><w:pgSz w:w="${mm(W)}" w:h="${mm(H)}"/><w:pgMar w:top="${mm(m)}" w:right="${mm(m)}" w:bottom="${mm(m)}" w:left="${mm(m)}" w:header="560" w:footer="480" w:gutter="0"/>${n > 1 ? `<w:cols w:num="${n}" w:sep="1" w:space="${mm(8)}"/>` : '<w:cols w:space="708"/>'}</w:sectPr>`;
  let body = '';
  if (set >= 0) {
    body = head(set, false);
    if (cols > 1) body += `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>${sect(1, 'nextPage', true)}</w:pPr></w:p>`;
    for (const a of arrange(p, set)) {
      if (!a.items.length) continue;
      const sum = secSum(a);
      if (a.s.title.trim() || sum) body += para(TAB + run(a.s.title.trim(), { b: true, z: p.z * 1.1 }) + (sum ? TAB + run(`(${sum})`, { b: true }) : ''), { tabs: [['center', cw / 2], ['right', cw]], before: 8, after: 3, keep: true });
      const note = secNote(p, a);
      if (note) body += para(rich(note), { keep: true });
      body += a.items.map(question).join('');
    }
    if (body.endsWith('</w:tbl>')) body += para('', { after: 0 });
    body += sect(cols, 'continuous', cols === 1);
  } else {
    for (let s = 0; s < p.sets; s++) {
      if (s) body += '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      body += head(s, true);
      for (const a of arrange(p, s)) {
        if (a.s.title.trim() && a.items.length) body += para(run(a.s.title.trim(), { b: true }), { before: 6, keep: true });
        for (const it of a.items) body += (answerOf(p, it) || '-').split('\n').map((l, i) => para((i ? '' : run(`${it.n}.`, {}) + TAB) + rich(l), { left: num, hang: i ? 0 : num, tabs: [['left', num]] })).join('');
      }
    }
    body += sect(1, 'nextPage', true);
  }
  const fld = (f: string) => `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${f} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`;
  const latin = p.font === 'serif' ? 'Times New Roman' : 'Arial';
  const type = 'application/vnd.openxmlformats-officedocument.wordprocessingml';
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const zip = new JSZip();
  const file = (name: string, data: string | Uint8Array) => void zip.file(name, data, { createFolders: false });
  file('[Content_Types].xml', `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="${type}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${type}.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="${type}.footer+xml"/></Types>`);
  file('_rels/.rels', `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="word/document.xml"/></Relationships>`);
  file('word/_rels/document.xml.rels', `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${rel}/footer" Target="footer1.xml"/>${[...pics.values()].map((x) => `<Relationship Id="img${x.id}" Type="${rel}/image" Target="media/image${x.id}.${x.ext}"/>`).join('')}</Relationships>`);
  for (const x of pics.values()) file(`word/media/image${x.id}.${x.ext}`, x.data);
  file('word/styles.xml', `${HEAD}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${latin}" w:hAnsi="${latin}" w:eastAsia="${latin}" w:cs="Nirmala UI"/><w:sz w:val="${Math.round(p.z * 2)}"/><w:szCs w:val="${Math.round(p.z * 2)}"/><w:lang w:val="en-IN" w:bidi="hi-IN"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`);
  file('word/footer1.xml', `${HEAD}<w:ftr ${NS}><w:p><w:pPr><w:jc w:val="center"/></w:pPr>${fld('PAGE')}<w:r><w:t xml:space="preserve"> / </w:t></w:r>${fld('NUMPAGES')}</w:p></w:ftr>`);
  file('word/document.xml', `${HEAD}<w:document ${NS}><w:body>${body}</w:body></w:document>`);
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
