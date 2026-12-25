import { h, stack, panel, button, setChildren, copyText, toast, textarea, downloadText, progressBar, statGrid, notice, select, checkbox, createCanvas, baseName, busy } from '../../lib/ui';
import type { ToolMount } from '../types';
import { singleImageShell } from './_a-single';
import { decodedToCanvas } from './_a-decode';
import { ctx2d, toCanvas } from './_a-img';
import { fieldRow } from './_a-ui';
import { OCR_LANGS as LANGS, OcrStopped, Reader, type OcrWord } from '../pdf/_ocr';

/** Scripts whose data loses numbers and English words when it reads alone. */
const INDIAN = /^(hin|ben|mar|tam|tel|guj|kan|mal|pan|ori|asm|san|urd)$/;

const mount: ToolMount = (root, ctx) => {
  let full: HTMLCanvasElement | null = null;
  let fileName = 'image';
  const reader = new Reader();
  let words: OcrWord[] = [];
  let scaleUsed = 1;
  const lang1 = select(LANGS.map(([value, label]) => ({ value, label })), { value: (navigator.language || '').startsWith('hi') || document.documentElement.lang === 'hi' ? 'hin' : 'eng' });
  const lang2 = select([{ value: '', label: 'None' }, ...LANGS.map(([value, label]) => ({ value, label }))], { value: lang1.value === 'hin' ? 'eng' : '' });
  const psm = select(
    [
      { value: '3', label: 'Automatic (pages, documents)' },
      { value: '6', label: 'A single block of text' },
      { value: '4', label: 'A single column of varied sizes' },
      { value: '7', label: 'A single line' },
      { value: '11', label: 'Sparse text (screenshots, signs)' },
    ],
    { value: '3' },
  );
  const clean = checkbox('Straighten and clean the picture first', { checked: true });
  const joinLines = checkbox('Join lines into paragraphs', { checked: false, onChange: () => fillText() });
  const showBoxes = checkbox('Show recognized words on the image', { checked: true, onChange: () => drawBoxes() });
  const out = textarea({ rows: 14, placeholder: 'Recognized text appears here' });
  const prog = progressBar();
  const progLabel = h('div', { class: 'tk-hint' });
  const progWrap = h('div', { class: 'tk-col', style: 'gap:6px' }, prog, progLabel);
  progWrap.hidden = true;
  const stats = statGrid();
  const err = h('div');
  const view = createCanvas(1, 1);
  view.style.maxWidth = '100%';
  let rawText = '';

  /** Small text is read better when it is larger; huge pictures are slow. */
  function prep(): HTMLCanvasElement {
    const longSide = Math.max(full!.width, full!.height);
    scaleUsed = longSide < 1000 ? Math.min(2.5, 1600 / longSide) : longSide > 4000 ? 4000 / longSide : 1;
    return toCanvas(full!, full!.width * scaleUsed, full!.height * scaleUsed);
  }
  reader.onProgress = (part, loading) => {
    prog.set(part);
    progLabel.textContent = `${loading ? 'Loading OCR engine and language data (first time only)' : 'Recognizing text'}${part !== null ? ` · ${Math.round(part * 100)}%` : '…'}`;
  };
  ctx.signal.addEventListener('abort', () => reader.stop());

  let round = 0;
  async function run() {
    if (!full) return;
    // A new picture or language while the last one is still being read: stop that and start again.
    const mine = ++round;
    if (mine > 1) reader.stop();
    setChildren(err);
    progWrap.hidden = false;
    prog.set(null);
    progLabel.textContent = 'Starting…';
    try {
      await reader.open([lang1.value, lang2.value].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join('+'));
      reader.layout = psm.value;
      const c = prep();
      const page = await reader.page(c, clean.input.checked);
      c.width = c.height = 0;
      if (mine !== round) return;
      rawText = page.text.replace(/\n{3,}/g, '\n\n').trim();
      words = page.words;
      fillText();
      const wc = rawText ? rawText.split(/\s+/).filter(Boolean).length : 0;
      stats.update([
        { label: 'Confidence', value: `${Math.round(page.conf)}%` },
        { label: 'Words', value: wc },
        { label: 'Lines', value: rawText ? rawText.split('\n').filter((x: string) => x.trim()).length : 0 },
        { label: 'Characters', value: rawText.length },
      ]);
      if (!rawText) setChildren(err, notice('No text was found. Try another language, the "Sparse text" layout, or the clean-up option.', 'warn'));
      drawBoxes();
    } catch (e: any) {
      if (e instanceof OcrStopped || mine !== round) return;
      console.warn(e);
      setChildren(err, notice(String(e?.message ?? e), 'error'));
    } finally {
      if (mine === round) progWrap.hidden = true;
    }
  }
  function fillText() {
    out.value = joinLines.input.checked ? rawText.split(/\n{2,}/).map((p) => p.replace(/\s*\n\s*/g, ' ')).join('\n\n') : rawText;
  }
  function drawBoxes() {
    if (!full) return;
    const s = Math.min(1, 900 / Math.max(full.width, full.height));
    view.width = Math.round(full.width * s);
    view.height = Math.round(full.height * s);
    const g = ctx2d(view);
    g.drawImage(full, 0, 0, view.width, view.height);
    if (!showBoxes.input.checked) return;
    g.lineWidth = 1.5;
    for (const w of words) {
      const col = w.conf >= 80 ? '34,197,94' : w.conf >= 55 ? '234,179,8' : '239,68,68';
      g.strokeStyle = `rgba(${col},.9)`;
      g.fillStyle = `rgba(${col},.15)`;
      // The place is given as a baseline, which can be slanted.
      const k = s / scaleUsed;
      const long = Math.hypot(w.x2 - w.x, w.y2 - w.y) || 1;
      const [ux, uy] = [(w.y2 - w.y) / long, -(w.x2 - w.x) / long];
      const at = (x: number, y: number, up: number): [number, number] => [(x + ux * up) * k, (y + uy * up) * k];
      g.beginPath();
      g.moveTo(...at(w.x, w.y, -0.22 * w.size));
      g.lineTo(...at(w.x2, w.y2, -0.22 * w.size));
      g.lineTo(...at(w.x2, w.y2, 0.78 * w.size));
      g.lineTo(...at(w.x, w.y, 0.78 * w.size));
      g.closePath();
      g.fill();
      g.stroke();
    }
  }

  const runBtn = button('Extract text', { variant: 'primary', icon: 'scan-text', onClick: () => busy(runBtn, run, 'Reading…') });
  const outActions = [
    button('Copy', {
      size: 'sm',
      icon: 'copy',
      onClick: async () => {
        if (!out.value) return toast('Nothing to copy');
        await copyText(out.value);
        toast('Copied to clipboard');
      },
    }),
    button('Download .txt', { size: 'sm', icon: 'download', onClick: () => out.value && downloadText(out.value, `${baseName(fileName)}-text.txt`) }),
  ];
  const side = h(
    'div',
    { class: 'tk-col' },
    panel(
      'Settings',
      h('div', { class: 'tk-col', style: 'gap:10px' }, fieldRow('Language', lang1), fieldRow('Second language (optional)', lang2, 'For mixed text. Keep English here for Hindi pages, or numbers are read wrong.'), fieldRow('Layout', psm), clean, runBtn, progWrap),
    ),
    panel('Image', h('div', { class: 'ia-view', style: 'min-height:140px' }, view), showBoxes, h('div', { class: 'tk-hint' }, 'Green = confident, yellow = unsure, red = probably wrong. Always check numbers.')),
  );
  const main = h('div', { class: 'tk-col' }, panel({ title: 'Text', actions: outActions }, out, joinLines, err), stats, notice('Privacy: your image is processed in this browser tab. The OCR engine and language data (about 2–15 MB per language) are downloaded once from a public CDN and then cached.', 'info'));
  const shell = singleImageShell(ctx, {
    label: 'Drop an image or screenshot with text',
    hint: 'Photos of documents, screenshots, scans · Paste with Ctrl+V · Your image never leaves your device',
    workspace: [h('div', { class: 'tk-side' }, side, main)],
    onLoad: (dec, f) => {
      fileName = f.name;
      full = decodedToCanvas(dec);
      words = [];
      rawText = '';
      out.value = '';
      stats.update([]);
      drawBoxes();
      void busy(runBtn, run, 'Reading…');
    },
  });
  lang1.addEventListener('change', () => {
    // Numbers and English words in an Indian-language page need the English data as well.
    if (INDIAN.test(lang1.value) && !lang2.value) lang2.value = 'eng';
    else if (lang1.value === 'eng' && lang2.value === 'eng') lang2.value = '';
    if (full) void busy(runBtn, run, 'Reading…');
  });
  lang2.addEventListener('change', () => full && busy(runBtn, run, 'Reading…'));
  root.append(stack(shell.drop, shell.workspace));
};

export default mount;
