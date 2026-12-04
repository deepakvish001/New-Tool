import { h, stack, panel, button, setChildren, copyText, toast, textarea, downloadText, progressBar, statGrid, notice, select, checkbox, createCanvas, baseName, busy } from '../../lib/ui';
import type { ToolMount } from '../types';
import { singleImageShell } from './_a-single';
import { decodedToCanvas } from './_a-decode';
import { ctx2d, toCanvas } from './_a-img';
import { fieldRow } from './_a-ui';

const LANGS: [string, string][] = [
  ['eng', 'English'],
  ['hin', 'Hindi (हिन्दी)'],
  ['ben', 'Bengali (বাংলা)'],
  ['mar', 'Marathi (मराठी)'],
  ['tam', 'Tamil (தமிழ்)'],
  ['tel', 'Telugu (తెలుగు)'],
  ['guj', 'Gujarati (ગુજરાતી)'],
  ['kan', 'Kannada (ಕನ್ನಡ)'],
  ['mal', 'Malayalam (മലയാളം)'],
  ['pan', 'Punjabi (ਪੰਜਾਬੀ)'],
  ['urd', 'Urdu (اردو)'],
  ['san', 'Sanskrit (संस्कृतम्)'],
  ['spa', 'Spanish'],
  ['fra', 'French'],
  ['deu', 'German'],
  ['por', 'Portuguese'],
  ['ita', 'Italian'],
  ['nld', 'Dutch'],
  ['pol', 'Polish'],
  ['tur', 'Turkish'],
  ['rus', 'Russian'],
  ['ukr', 'Ukrainian'],
  ['ara', 'Arabic'],
  ['chi_sim', 'Chinese (Simplified)'],
  ['chi_tra', 'Chinese (Traditional)'],
  ['jpn', 'Japanese'],
  ['kor', 'Korean'],
  ['vie', 'Vietnamese'],
  ['ind', 'Indonesian'],
  ['tha', 'Thai'],
];

interface Word {
  text: string;
  conf: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const mount: ToolMount = (root, ctx) => {
  let full: HTMLCanvasElement | null = null;
  let fileName = 'image';
  let worker: any = null;
  let workerLangs = '';
  let words: Word[] = [];
  let scaleUsed = 1;
  const lang1 = select(LANGS.map(([value, label]) => ({ value, label })), { value: (navigator.language || '').startsWith('hi') ? 'hin' : 'eng' });
  const lang2 = select([{ value: '', label: 'None' }, ...LANGS.map(([value, label]) => ({ value, label }))], { value: '' });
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
  const clean = checkbox('Clean up image first (grayscale + contrast)', { checked: false });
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

  function prep(): HTMLCanvasElement {
    let c = full!;
    // Small text recognizes better when enlarged a little; huge images are slow.
    const longSide = Math.max(c.width, c.height);
    scaleUsed = longSide < 1000 ? Math.min(2.5, 1600 / longSide) : longSide > 4000 ? 4000 / longSide : 1;
    c = toCanvas(c, c.width * scaleUsed, c.height * scaleUsed);
    if (clean.input.checked) {
      const g = ctx2d(c, true);
      const img = g.getImageData(0, 0, c.width, c.height);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        let l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        l = Math.max(0, Math.min(255, (l - 128) * 1.6 + 140));
        d[i] = d[i + 1] = d[i + 2] = l;
      }
      g.putImageData(img, 0, 0);
    }
    return c;
  }

  async function getWorker(langs: string) {
    if (worker && workerLangs === langs) return worker;
    if (worker) await worker.terminate().catch(() => {});
    worker = null;
    const T: any = await import('tesseract.js');
    const createWorker = T.createWorker ?? T.default?.createWorker;
    worker = await createWorker(langs, 1, {
      logger: (m: any) => {
        const pct = typeof m.progress === 'number' ? m.progress : null;
        const status = String(m.status || '');
        const label = /recogniz/i.test(status) ? 'Recognizing text' : /load|download|initializ/i.test(status) ? 'Loading OCR engine and language data (first time only)' : status;
        prog.set(pct);
        progLabel.textContent = `${label}${pct !== null ? ` · ${Math.round(pct * 100)}%` : '…'}`;
      },
      errorHandler: () => {},
    });
    workerLangs = langs;
    return worker;
  }
  ctx.signal.addEventListener('abort', () => worker?.terminate?.());

  async function run() {
    if (!full) return;
    setChildren(err);
    progWrap.hidden = false;
    prog.set(null);
    progLabel.textContent = 'Starting…';
    try {
      const langs = [lang1.value, lang2.value].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join('+');
      const w = await getWorker(langs);
      await w.setParameters({ tessedit_pageseg_mode: psm.value, preserve_interword_spaces: '1', user_defined_dpi: '300' });
      const c = prep();
      const res = await w.recognize(c, {}, { text: true, blocks: true });
      const data = res.data;
      rawText = (data.text || '').replace(/\n{3,}/g, '\n\n').trim();
      words = [];
      for (const b of data.blocks ?? [])
        for (const p of b.paragraphs ?? [])
          for (const l of p.lines ?? [])
            for (const wd of l.words ?? []) words.push({ text: wd.text, conf: wd.confidence, x0: wd.bbox.x0 / scaleUsed, y0: wd.bbox.y0 / scaleUsed, x1: wd.bbox.x1 / scaleUsed, y1: wd.bbox.y1 / scaleUsed });
      fillText();
      const wc = rawText ? rawText.split(/\s+/).filter(Boolean).length : 0;
      stats.update([
        { label: 'Confidence', value: `${Math.round(data.confidence ?? 0)}%` },
        { label: 'Words', value: wc },
        { label: 'Lines', value: rawText ? rawText.split('\n').filter((x: string) => x.trim()).length : 0 },
        { label: 'Characters', value: rawText.length },
      ]);
      if (!rawText) setChildren(err, notice('No text was found. Try another language, the "Sparse text" layout, or the clean-up option.', 'warn'));
      drawBoxes();
    } catch (e: any) {
      console.warn(e);
      const msg = String(e?.message ?? e);
      setChildren(err, notice(/fetch|network|load/i.test(msg) ? 'Could not download the OCR engine or language data. Check your internet connection and try again (only the OCR files are downloaded; your image stays on your device).' : msg, 'error'));
    } finally {
      progWrap.hidden = true;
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
      g.fillRect(w.x0 * s, w.y0 * s, (w.x1 - w.x0) * s, (w.y1 - w.y0) * s);
      g.strokeRect(w.x0 * s, w.y0 * s, (w.x1 - w.x0) * s, (w.y1 - w.y0) * s);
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
      h('div', { class: 'tk-col', style: 'gap:10px' }, fieldRow('Language', lang1), fieldRow('Second language (optional)', lang2, 'Use for mixed text, e.g. English + Hindi.'), fieldRow('Layout', psm), clean, runBtn, progWrap),
    ),
    panel('Image', h('div', { class: 'ia-view', style: 'min-height:140px' }, view), showBoxes, h('div', { class: 'tk-hint' }, 'Green = confident, yellow = unsure, red = probably wrong.')),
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
  lang1.addEventListener('change', () => full && busy(runBtn, run, 'Reading…'));
  lang2.addEventListener('change', () => full && busy(runBtn, run, 'Reading…'));
  root.append(stack(shell.drop, shell.workspace));
};

export default mount;
