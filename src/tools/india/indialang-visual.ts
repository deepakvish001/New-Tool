import type { ToolMount } from '../types';
import { generatorTool, tools } from '../../lib/factories';
import {
  h, stack, panel, textarea, button, copyButton, downloadButton, tabs, table, setChildren, createCanvas, canvasToBlob, downloadBlob, copyText, toast, input, kv, notice, clamp, checkbox, statGrid, debounce,
} from '../../lib/ui';
import { aksharas } from './_indialang-scripts';
import { parseAmount, groupIndian, toDevanagariDigits, intToWords } from './_words';

const SANS = '"Noto Sans Devanagari", "Kohinoor Devanagari", "Nirmala UI", Mangal, "Lohit Devanagari", sans-serif';
const SERIF = '"Noto Serif Devanagari", "ITF Devanagari", "Devanagari MT", Kokila, "Tiro Devanagari Hindi", serif';

// --- Text to image -------------------------------------------------------------------------
const THEMES: Record<string, { label: string; stops: string[]; ink: string; accent: string }> = {
  saffron: { label: 'Saffron dawn', stops: ['#ff9f43', '#ee5253'], ink: '#fffdf8', accent: '#ffe3b3' },
  night: { label: 'Night sky', stops: ['#141e30', '#35577d'], ink: '#f5f8ff', accent: '#8ec5ff' },
  forest: { label: 'Forest', stops: ['#0f3d2e', '#2d6a4f'], ink: '#f3fff8', accent: '#b7e4c7' },
  plum: { label: 'Plum', stops: ['#42275a', '#8f4a7f'], ink: '#fff7fd', accent: '#f3c4e8' },
  paper: { label: 'Paper', stops: ['#fbf5e6', '#efe3c6'], ink: '#3b2a1a', accent: '#a0522d' },
  mint: { label: 'Mint', stops: ['#e0f7ef', '#b8e6d9'], ink: '#12403a', accent: '#1f8a78' },
};
const SIZES: Record<string, [number, number]> = { square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920], wide: [1600, 900] };

function wrapLines(g: CanvasRenderingContext2D, text: string, max: number): string[] {
  const lines: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (let word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (g.measureText(next).width <= max) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      // A single word wider than the picture is split between whole letters, never inside one.
      while (g.measureText(word).width > max) {
        let part = '';
        for (const a of aksharas(word)) {
          if (part && g.measureText(part + a).width > max) break;
          part += a;
        }
        if (!part || part.length >= word.length) break;
        lines.push(part);
        word = word.slice(part.length);
      }
      line = word;
    }
    lines.push(line);
  }
  return lines;
}

const textToImage = generatorTool({
  outputLabel: 'Your picture',
  options: [
    { key: 'text', label: 'Your text', type: 'textarea', rows: 5, default: 'धीरे-धीरे ही सही,\nपर हर दिन एक कदम आगे।', placeholder: 'अपना सुविचार, शायरी या संदेश लिखें' },
    { key: 'by', label: 'Name or source (optional)', type: 'text', default: '', placeholder: 'आपका नाम' },
    { key: 'size', label: 'Shape', type: 'select', options: [{ value: 'square', label: 'Square 1080 × 1080' }, { value: 'portrait', label: 'Portrait 1080 × 1350' }, { value: 'story', label: 'Story / status 1080 × 1920' }, { value: 'wide', label: 'Wide 1600 × 900' }], default: 'square' },
    { key: 'theme', label: 'Background', type: 'select', options: [...Object.entries(THEMES).map(([value, t]) => ({ value, label: t.label })), { value: 'custom', label: 'My own colours' }], default: 'saffron' },
    { key: 'bg', label: 'Background colour', type: 'color', default: '#1d3557', showIf: (v) => v.theme === 'custom' },
    { key: 'ink', label: 'Text colour', type: 'color', default: '#ffffff', showIf: (v) => v.theme === 'custom' },
    { key: 'font', label: 'Lettering', type: 'segmented', options: [{ value: 'sans', label: 'Modern' }, { value: 'serif', label: 'Classic' }], default: 'sans' },
    { key: 'bold', label: 'Bold', type: 'checkbox', default: true },
    { key: 'align', label: 'Align', type: 'segmented', options: [{ value: 'left', label: 'Left' }, { value: 'center', label: 'Centre' }], default: 'center' },
    { key: 'scale', label: 'Text size', type: 'range', min: 40, max: 100, step: 5, default: 100, unit: '%' },
    { key: 'frame', label: 'Thin frame', type: 'checkbox', default: true },
  ],
  generate: async (o) => {
    const text = String(o.text ?? '').trim();
    if (!text) throw new Error('Type the text you want on the picture.');
    if (text.length > 1500) throw new Error('That is too long for one picture. Keep it under 1,500 characters.');
    const [W, H] = SIZES[o.size] ?? SIZES.square;
    const t = THEMES[o.theme] ?? { stops: [o.bg, o.bg], ink: o.ink, accent: o.ink };
    const c = createCanvas(W, H);
    const g = c.getContext('2d')!;
    const grad = g.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, t.stops[0]);
    grad.addColorStop(1, t.stops[1]);
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    const m = Math.round(Math.min(W, H) * 0.05);
    if (o.frame) {
      g.strokeStyle = t.accent;
      g.globalAlpha = 0.6;
      g.lineWidth = 3;
      g.strokeRect(m, m, W - 2 * m, H - 2 * m);
      g.globalAlpha = 1;
    }
    const family = o.font === 'serif' ? SERIF : SANS;
    const weight = o.bold ? 700 : 500;
    const by = String(o.by ?? '').trim();
    const pad = Math.round(Math.min(W, H) * 0.12);
    const boxW = W - pad * 2;
    const boxH = H - pad * 2 - (by ? 90 : 0);
    const LH = 1.55; // room for matras above and below
    let lo = 18;
    let hi = Math.round(Math.min(W, H) * 0.14);
    let lines: string[] = [];
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      g.font = `${weight} ${mid}px ${family}`;
      const l = wrapLines(g, text, boxW);
      if (l.length * mid * LH <= boxH && l.every((x) => g.measureText(x).width <= boxW)) lo = mid;
      else hi = mid - 1;
    }
    const size = clamp(Math.round((lo * o.scale) / 100), 14, lo);
    g.font = `${weight} ${size}px ${family}`;
    lines = wrapLines(g, text, boxW);
    const total = lines.length * size * LH;
    g.textAlign = o.align === 'left' ? 'left' : 'center';
    g.textBaseline = 'middle';
    g.fillStyle = t.ink;
    const x = o.align === 'left' ? pad : W / 2;
    const top = (H - total - (by ? 70 : 0)) / 2;
    lines.forEach((l, i) => g.fillText(l, x, top + (i + 0.5) * size * LH));
    if (by) {
      let bs = Math.round(Math.min(W, H) * 0.034);
      g.font = `500 ${bs}px ${family}`;
      const w = g.measureText(`— ${by}`).width;
      if (w > boxW) g.font = `500 ${(bs = Math.floor((bs * boxW) / w))}px ${family}`;
      g.fillStyle = t.accent;
      g.fillText(`— ${by}`, x, Math.min(top + total + 50, H - pad + 10));
    }
    return { canvas: c, filename: `hindi-quote-${o.size}.png`, stats: [{ label: 'Size', value: `${W} × ${H}` }, { label: 'Lines', value: lines.length }] };
  },
});

// --- Speech helper -------------------------------------------------------------------------
function speaker(signal: AbortSignal) {
  const ok = 'speechSynthesis' in window;
  const stop = () => ok && speechSynthesis.cancel();
  signal.addEventListener('abort', stop);
  const voice = () => (ok ? speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-').toLowerCase().startsWith('hi')) : undefined);
  return {
    ok,
    stop,
    voice,
    say(t: string) {
      if (!ok) return toast('This browser has no speech support.', 'error');
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(t);
      u.lang = 'hi-IN';
      u.rate = 0.8;
      const v = voice();
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    },
  };
}

// --- Alphabet chart ------------------------------------------------------------------------
type Letter = [letter: string, roman: string, word: string, meaning: string];
const SWAR: Letter[] = [
  ['अ', 'a', 'अनार', 'pomegranate'], ['आ', 'aa', 'आम', 'mango'], ['इ', 'i', 'इमली', 'tamarind'], ['ई', 'ee', 'ईख', 'sugarcane'], ['उ', 'u', 'उल्लू', 'owl'], ['ऊ', 'oo', 'ऊन', 'wool'], ['ऋ', 'ri', 'ऋषि', 'sage'],
  ['ए', 'e', 'एड़ी', 'heel'], ['ऐ', 'ai', 'ऐनक', 'spectacles'], ['ओ', 'o', 'ओखली', 'mortar'], ['औ', 'au', 'औरत', 'woman'], ['अं', 'an', 'अंगूर', 'grapes'], ['अः', 'ah', 'अतः', 'therefore'],
];
const VYANJAN: Letter[] = [
  ['क', 'ka', 'कमल', 'lotus'], ['ख', 'kha', 'खरगोश', 'rabbit'], ['ग', 'ga', 'गमला', 'flowerpot'], ['घ', 'gha', 'घर', 'house'], ['ङ', 'nga', 'वाङ्मय', 'literature'],
  ['च', 'cha', 'चम्मच', 'spoon'], ['छ', 'chha', 'छाता', 'umbrella'], ['ज', 'ja', 'जहाज़', 'ship'], ['झ', 'jha', 'झंडा', 'flag'], ['ञ', 'nya', 'चञ्चल', 'restless'],
  ['ट', 'ta (hard)', 'टमाटर', 'tomato'], ['ठ', 'tha (hard)', 'ठेला', 'cart'], ['ड', 'da (hard)', 'डमरू', 'small drum'], ['ढ', 'dha (hard)', 'ढोलक', 'drum'], ['ण', 'na (hard)', 'बाण', 'arrow'],
  ['त', 'ta', 'तरबूज़', 'watermelon'], ['थ', 'tha', 'थाली', 'plate'], ['द', 'da', 'दवात', 'inkpot'], ['ध', 'dha', 'धनुष', 'bow'], ['न', 'na', 'नल', 'tap'],
  ['प', 'pa', 'पतंग', 'kite'], ['फ', 'pha', 'फल', 'fruit'], ['ब', 'ba', 'बकरी', 'goat'], ['भ', 'bha', 'भालू', 'bear'], ['म', 'ma', 'मछली', 'fish'],
  ['य', 'ya', 'यज्ञ', 'fire ritual'], ['र', 'ra', 'रथ', 'chariot'], ['ल', 'la', 'लट्टू', 'spinning top'], ['व', 'va', 'वन', 'forest'],
  ['श', 'sha', 'शेर', 'lion'], ['ष', 'sha (hard)', 'षट्कोण', 'hexagon'], ['स', 'sa', 'सेब', 'apple'], ['ह', 'ha', 'हाथी', 'elephant'],
];
const SANYUKT: Letter[] = [
  ['क्ष', 'ksha', 'क्षमा', 'forgiveness'], ['त्र', 'tra', 'त्रिशूल', 'trident'], ['ज्ञ', 'gya', 'ज्ञान', 'knowledge'], ['श्र', 'shra', 'श्रमिक', 'worker'], ['ड़', 'ra (flap)', 'सड़क', 'road'], ['ढ़', 'rha (flap)', 'सीढ़ी', 'ladder'],
];
const MATRAS: [string, string, string][] = [
  ['', 'अ', 'a'], ['ा', 'आ', 'aa'], ['ि', 'इ', 'i'], ['ी', 'ई', 'ee'], ['ु', 'उ', 'u'], ['ू', 'ऊ', 'oo'], ['े', 'ए', 'e'], ['ै', 'ऐ', 'ai'], ['ो', 'ओ', 'o'], ['ौ', 'औ', 'au'], ['ं', 'अं', 'an'], ['ः', 'अः', 'ah'],
];
const GROUPS: { id: string; label: string; title: string; list: Letter[]; cols: number }[] = [
  { id: 'swar', label: 'Vowels (स्वर)', title: 'स्वर', list: SWAR, cols: 5 },
  { id: 'vyanjan', label: 'Consonants (व्यंजन)', title: 'व्यंजन', list: VYANJAN, cols: 5 },
  { id: 'sanyukt', label: 'Conjuncts (संयुक्त)', title: 'संयुक्त और अन्य', list: SANYUKT, cols: 3 },
];

const alphabetChart: ToolMount = (root, ctx) => {
  const sp = speaker(ctx.signal);
  const box = h('div');
  const detail = h('div', { 'aria-live': 'polite' });
  let timer: number | undefined;
  let tab = 'swar';
  let list: { say: string; el: HTMLElement; pick: () => void }[] = [];
  const stopPlay = () => {
    window.clearTimeout(timer);
    timer = undefined;
  };
  ctx.signal.addEventListener('abort', stopPlay);
  const cell = (big: string, small: string, sub: string, onPick: () => void) => {
    const el = h(
      'button',
      { type: 'button', style: 'padding:12px 6px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);color:inherit;cursor:pointer;font:inherit;text-align:center' },
      h('div', { lang: 'hi', style: `font-size:2rem;font-weight:700;line-height:1.5;font-family:${SANS}` }, big),
      h('div', { style: 'color:var(--text-2);font-size:.85rem' }, small),
      sub ? h('div', { lang: 'hi', style: 'font-size:.9rem;margin-top:2px' }, sub) : null,
    );
    const pick = () => {
      list.forEach((x) => (x.el.style.borderColor = 'var(--border)'));
      el.style.borderColor = 'var(--accent)';
      onPick();
    };
    el.addEventListener('click', () => {
      stopPlay();
      pick();
    });
    return { el, pick };
  };
  const consSel = h('select', { class: 'tk-select', style: 'max-width:220px', 'aria-label': 'Consonant' }, VYANJAN.filter(([l]) => l !== 'ङ' && l !== 'ञ').map(([l, r]) => h('option', { value: l }, `${l} (${r})`)));
  consSel.addEventListener('change', () => draw());
  function draw() {
    stopPlay();
    list = [];
    const cells: HTMLElement[] = [];
    if (tab === 'barakhadi') {
      const c = consSel.value || 'क';
      const base = VYANJAN.find((v) => v[0] === c)![1].replace(/a( \(hard\))?$/, '');
      for (const [mt, ind, ro] of MATRAS) {
        const s = c + mt;
        const x = cell(s, base + ro, mt ? `${c} + ${ind}` : '', () => {
          setChildren(detail, h('p', { class: 'tk-hint' }, `${s} is read "${base + ro}".`));
          sp.say(s);
        });
        list.push({ say: s, ...x });
        cells.push(x.el);
      }
    } else {
      for (const [l, r, w, m] of GROUPS.find((g) => g.id === tab)!.list) {
        const x = cell(l, r, w, () => {
          setChildren(
            detail,
            h('div', { class: 'tk-row', style: 'align-items:center;gap:16px' }, h('div', { lang: 'hi', style: `font-size:3.4rem;line-height:1.4;font-weight:700;font-family:${SANS}` }, l), h('div', null, h('div', null, `Sound: ${r}`), h('div', null, h('span', { lang: 'hi' }, w), ` (${m})`)), button('Hear again', { size: 'sm', icon: 'volume-2', onClick: () => sp.say(`${l}. ${w}`) })),
          );
          sp.say(`${l}. ${w}`);
        });
        list.push({ say: `${l}. ${w}`, ...x });
        cells.push(x.el);
      }
    }
    setChildren(box, tab === 'barakhadi' ? h('div', { style: 'margin-bottom:12px' }, consSel) : null, h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px' }, cells));
    setChildren(detail, h('p', { class: 'tk-hint', style: 'margin:0' }, 'Tap a letter to hear it with its example word.'));
  }
  const play = () => {
    if (timer !== undefined) {
      stopPlay();
      sp.stop();
      return;
    }
    let i = 0;
    const step = () => {
      if (i >= list.length) return stopPlay();
      list[i++].pick();
      timer = window.setTimeout(step, 2600);
    };
    step();
  };
  const chartCanvas = () => {
    const W = 1240;
    const isB = tab === 'barakhadi';
    const g0 = GROUPS.find((g) => g.id === tab);
    const cols = isB ? 4 : g0!.cols;
    const c0 = consSel.value || 'क';
    const items = isB ? MATRAS.map(([mt, , ro]) => [c0 + mt, ro, '']) : g0!.list.map(([l, r, w]) => [l, r, w]);
    const rows = Math.ceil(items.length / cols);
    const cw = (W - 120) / cols;
    const ch = 200;
    const c = createCanvas(W, 190 + rows * ch + 50);
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, c.width, c.height);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#1f2937';
    g.font = `700 60px ${SANS}`;
    g.fillText(isB ? `${c0} की बारहखड़ी` : `हिंदी वर्णमाला: ${g0!.title}`, W / 2, 95);
    items.forEach(([l, r, w], i) => {
      const x = 60 + (i % cols) * cw;
      const y = 170 + Math.floor(i / cols) * ch;
      g.fillStyle = ['#fff4e6', '#e8f5ff', '#eafaf0', '#fdeef4', '#f3f0ff'][(i + Math.floor(i / cols)) % 5];
      g.beginPath();
      g.roundRect(x + 8, y + 8, cw - 16, ch - 16, 18);
      g.fill();
      g.fillStyle = '#111827';
      g.font = `700 72px ${SANS}`;
      g.fillText(l, x + cw / 2, y + (w ? 72 : 85));
      g.fillStyle = '#4b5563';
      g.font = `500 24px ${SANS}`;
      g.fillText(w ? `${w} · ${r.replace(/ \(.*/, '')}` : r, x + cw / 2, y + 158);
    });
    return c;
  };
  const t = tabs([...GROUPS.map(({ id, label }) => ({ id, label })), { id: 'barakhadi', label: 'Barakhadi (बारहखड़ी)' }], {
    onChange: (id) => {
      tab = id;
      sp.stop();
      draw();
    },
  });
  const voiceNote = h('div');
  const checkVoice = () => {
    if (!sp.ok) setChildren(voiceNote, notice('This browser cannot speak text, so the letters are silent.', 'warn'));
    else if (speechSynthesis.getVoices().length && !sp.voice()) setChildren(voiceNote, notice('No Hindi voice is installed on this device. Add Hindi in your system speech settings to hear correct sounds.', 'info'));
    else setChildren(voiceNote);
  };
  checkVoice();
  if (sp.ok) speechSynthesis.addEventListener?.('voiceschanged', checkVoice, { signal: ctx.signal });
  root.append(
    stack(
      t,
      panel(
        {
          title: 'हिंदी वर्णमाला',
          actions: [
            button('Play all / stop', { size: 'sm', icon: 'play', onClick: play }),
            button('Save chart', { size: 'sm', icon: 'download', onClick: async () => downloadBlob(await canvasToBlob(chartCanvas()), `hindi-varnamala-${tab}.png`) }),
          ],
        },
        detail,
        h('div', { style: 'margin-top:12px' }, box),
        voiceNote,
      ),
    ),
  );
  draw();
  return () => {
    stopPlay();
    sp.stop();
  };
};

// --- InScript keyboard ---------------------------------------------------------------------
/** [KeyboardEvent.code, normal, shift, Latin cap] */
const KEYS: [string, string, string, string][][] = [
  [['Backquote', 'ॊ', 'ऒ', '`'], ['Digit1', '१', 'ऍ', '1'], ['Digit2', '२', 'ॅ', '2'], ['Digit3', '३', '्र', '3'], ['Digit4', '४', 'र्', '4'], ['Digit5', '५', 'ज्ञ', '5'], ['Digit6', '६', 'त्र', '6'], ['Digit7', '७', 'क्ष', '7'], ['Digit8', '८', 'श्र', '8'], ['Digit9', '९', '(', '9'], ['Digit0', '०', ')', '0'], ['Minus', '-', 'ः', '-'], ['Equal', 'ृ', 'ऋ', '=']],
  [['KeyQ', 'ौ', 'औ', 'Q'], ['KeyW', 'ै', 'ऐ', 'W'], ['KeyE', 'ा', 'आ', 'E'], ['KeyR', 'ी', 'ई', 'R'], ['KeyT', 'ू', 'ऊ', 'T'], ['KeyY', 'ब', 'भ', 'Y'], ['KeyU', 'ह', 'ङ', 'U'], ['KeyI', 'ग', 'घ', 'I'], ['KeyO', 'द', 'ध', 'O'], ['KeyP', 'ज', 'झ', 'P'], ['BracketLeft', 'ड', 'ढ', '['], ['BracketRight', '़', 'ञ', ']'], ['Backslash', 'ॉ', 'ऑ', '\\']],
  [['KeyA', 'ो', 'ओ', 'A'], ['KeyS', 'े', 'ए', 'S'], ['KeyD', '्', 'अ', 'D'], ['KeyF', 'ि', 'इ', 'F'], ['KeyG', 'ु', 'उ', 'G'], ['KeyH', 'प', 'फ', 'H'], ['KeyJ', 'र', 'ऱ', 'J'], ['KeyK', 'क', 'ख', 'K'], ['KeyL', 'त', 'थ', 'L'], ['Semicolon', 'च', 'छ', ';'], ['Quote', 'ट', 'ठ', "'"]],
  [['KeyZ', 'ॆ', 'ऎ', 'Z'], ['KeyX', 'ं', 'ँ', 'X'], ['KeyC', 'म', 'ण', 'C'], ['KeyV', 'न', 'ऩ', 'V'], ['KeyB', 'व', 'ऴ', 'B'], ['KeyN', 'ल', 'ळ', 'N'], ['KeyM', 'स', 'श', 'M'], ['Comma', ',', 'ष', ','], ['Period', '.', '।', '.'], ['Slash', 'य', 'य़', '/']],
];
const hindiKeyboard: ToolMount = (root, ctx) => {
  const ta = textarea({ rows: 6, placeholder: 'Click the keys below, or type on your own keyboard', attrs: { lang: 'hi', 'aria-label': 'Hindi text', spellcheck: 'false' } });
  ta.style.fontSize = '1.25rem';
  const stats = statGrid();
  let shift = false;
  let phys = true;
  const btns = new Map<string, HTMLButtonElement>();
  const show = (s: string) => (/^[\u0900-\u0903\u093A-\u094F\u0962\u0963]/.test(s) ? '◌' + s : s);
  const count = () => stats.update([{ label: 'Words', value: ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0 }, { label: 'Letters', value: aksharas(ta.value).filter((x) => x.trim()).length }]);
  const insert = (s: string) => {
    ta.setRangeText(s, ta.selectionStart, ta.selectionEnd, 'end');
    count();
  };
  const back = () => {
    const a = ta.selectionStart;
    if (a !== ta.selectionEnd) ta.setRangeText('', a, ta.selectionEnd, 'end');
    else if (a > 0) {
      const n = [...ta.value.slice(0, a)].pop()!.length;
      ta.setRangeText('', a - n, a, 'end');
    }
    count();
  };
  const setShift = (v: boolean) => {
    shift = v;
    for (const row of KEYS)
      for (const [code, n, s] of row) {
        const b = btns.get(code)!;
        (b.firstElementChild as HTMLElement).textContent = show(v ? s : n);
        (b.lastElementChild as HTMLElement).textContent = show(v ? n : s);
      }
    shiftBtns.forEach((b) => b.setAttribute('aria-pressed', String(v)));
    shiftBtns.forEach((b) => (b.style.borderColor = v ? 'var(--accent)' : 'var(--border)'));
  };
  const keyStyle = 'flex:1 1 0;min-width:0;min-height:52px;padding:4px 2px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:inherit;cursor:pointer;font:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;touch-action:manipulation';
  const noBlur = (e: Event) => e.preventDefault(); // keep the caret in the text box
  const special = (label: string, grow: number, fn: () => void, title = label) =>
    h('button', { type: 'button', title, 'aria-label': title, style: `${keyStyle};flex-grow:${grow};color:var(--text-2);font-size:.85rem`, onMousedown: noBlur, onClick: fn }, label);
  const shiftBtns = [special('⇧ Shift', 1.8, () => setShift(!shift), 'Shift'), special('⇧ Shift', 1.8, () => setShift(!shift), 'Shift')];
  const rows = KEYS.map((row, ri) => {
    const els: HTMLElement[] = row.map(([code, n, s, cap]) => {
      const b = h(
        'button',
        {
          type: 'button',
          title: `Key ${cap}`,
          style: keyStyle,
          onMousedown: noBlur,
          onClick: () => {
            insert(shift ? s : n);
            if (shift) setShift(false);
          },
        },
        h('span', { lang: 'hi', style: 'font-size:1.2rem;line-height:1.4;font-weight:600' }, show(n)),
        h('span', { lang: 'hi', style: 'font-size:.75rem;line-height:1.3;color:var(--text-2)' }, show(s)),
      );
      btns.set(code, b);
      return b;
    });
    if (ri === 0) els.push(special('⌫', 1.6, back, 'Backspace'));
    if (ri === 2) els.push(special('Enter', 1.8, () => insert('\n')));
    if (ri === 3) {
      els.unshift(shiftBtns[0]);
      els.push(shiftBtns[1]);
    }
    return h('div', { style: 'display:flex;gap:5px' }, els);
  });
  rows.push(h('div', { style: 'display:flex;gap:5px' }, special('।', 1, () => insert('।'), 'Danda'), special('Space', 7, () => insert(' ')), special('₹', 1, () => insert('₹'), 'Rupee sign'), special('?', 1, () => insert('?'), 'Question mark')));
  const flash = (code: string) => {
    const b = btns.get(code);
    if (!b) return;
    b.style.background = 'color-mix(in srgb, var(--accent) 25%, var(--surface))';
    window.setTimeout(() => (b.style.background = 'var(--surface)'), 160);
  };
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Shift') return setShift(true);
    if (!phys || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    for (const row of KEYS)
      for (const [code, n, s] of row)
        if (code === e.code) {
          e.preventDefault();
          insert(e.shiftKey ? s : n);
          flash(code);
          return;
        }
  });
  ta.addEventListener('keyup', (e) => e.key === 'Shift' && setShift(false));
  ta.addEventListener('blur', () => setShift(false));
  ta.addEventListener('input', count);
  void ctx;
  root.append(
    stack(
      panel({ title: 'Your Hindi text', actions: [copyButton(() => ta.value), downloadButton('Download', () => ta.value, 'hindi.txt'), button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => { ta.value = ''; count(); ta.focus(); } })] }, ta, h('div', { style: 'margin-top:10px' }, stats)),
      panel(
        'InScript keyboard',
        h('div', { style: 'overflow-x:auto' }, h('div', { style: 'display:flex;flex-direction:column;gap:5px;min-width:560px' }, rows)),
        h('div', { style: 'margin-top:12px' }, checkbox('Use InScript on my physical keyboard while typing in the box', { checked: true, onChange: (v) => (phys = v) })),
      ),
      panel('How to form letters', table(['To write', 'Press'], [['कि', 'क then ि'], ['क्या', 'क, ्, य, ा'], ['धर्म', 'ध, र, ्, म'], ['प्रेम', 'प, ्, र, े, म'], ['सड़क', 'स, ड, ़, क'], ['ज्ञान', 'Shift + 5, then ा, न']])),
    ),
  );
  setShift(false);
  count();
};

// --- Rupee symbol --------------------------------------------------------------------------
const rupeeSymbol: ToolMount = (root) => {
  const copy = async (s: string) => {
    await copyText(s);
    toast(`Copied ${s}`);
  };
  const tile = (s: string, label: string, size = '1.6rem') =>
    h(
      'button',
      { type: 'button', title: `Copy ${s}`, style: 'padding:14px 10px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);color:inherit;cursor:pointer;font:inherit;text-align:center', onClick: () => copy(s) },
      h('div', { style: `font-size:${size};font-weight:650;line-height:1.4` }, s),
      h('div', { style: 'color:var(--text-2);font-size:.8rem' }, label),
    );
  const grid = (...c: HTMLElement[]) => h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px' }, c);
  const amt = input({ value: '125000', placeholder: 'Amount, e.g. 125000', attrs: { inputmode: 'decimal', 'aria-label': 'Amount' } });
  const amtOut = h('div', { style: 'margin-top:12px' });
  const update = () => {
    const p = parseAmount(amt.value);
    if (!p || p.int > 99999999999999n) return setChildren(amtOut, notice('Enter an amount in digits, up to 14 digits.', 'warn'));
    // Round to whole paise on the digits themselves, so no floating-point error creeps in.
    const paise = p.int * 100n + BigInt(p.frac.slice(0, 2).padEnd(2, '0')) + (p.frac[2] >= '5' ? 1n : 0n);
    const dec = p.frac ? '.' + (paise % 100n).toString().padStart(2, '0') : '';
    const g = groupIndian((paise / 100n).toString()) + dec;
    const neg = p.neg ? '-' : '';
    setChildren(
      amtOut,
      grid(
        tile(`${neg}₹${g}`, 'Standard', '1.05rem'),
        tile(`${neg}₹ ${g}`, 'With a space', '1.05rem'),
        tile(`${neg}₹${g}/-`, 'Cheque style', '1.05rem'),
        tile(`${neg}Rs. ${g}`, 'Plain letters', '1.05rem'),
        tile(`${neg}INR ${g}`, 'Bank code', '1.05rem'),
        tile(`${neg}₹${toDevanagariDigits(g)}`, 'Hindi digits', '1.05rem'),
      ),
      p.frac || p.neg ? null : h('p', { class: 'tk-hint' }, `${intToWords(p.int, 'en')} · ${intToWords(p.int, 'hi')}`),
    );
  };
  amt.addEventListener('input', debounce(update, 60));
  const codes: [string, string][] = [
    ['Unicode', 'U+20B9'], ['HTML (decimal)', '&#8377;'], ['HTML (hex)', '&#x20B9;'], ['CSS content', '\\20B9'], ['JavaScript, Java, C#', '\\u20B9'], ['Python', '\\u20B9'], ['URL encoded', '%E2%82%B9'], ['Excel formula', '=UNICHAR(8377)'], ['Excel number format', '[>=10000000]"₹"##\\,##\\,##\\,##0;[>=100000]"₹"##\\,##\\,##0;"₹"##,##0'],
  ];
  root.append(
    stack(
      panel(
        'Rupee symbol',
        h(
          'div',
          { class: 'tk-row', style: 'align-items:center;gap:20px' },
          h('div', { style: 'font-size:6rem;line-height:1;font-weight:700;color:var(--accent)', 'aria-label': 'Indian rupee sign' }, '₹'),
          h('div', { class: 'tk-col' }, button('Copy ₹', { variant: 'primary', size: 'lg', icon: 'copy', onClick: () => copy('₹') }), h('span', { class: 'tk-hint' }, 'Paste with Ctrl+V, or long press on a phone.')),
        ),
      ),
      panel('Amount with the symbol', amt, amtOut),
      panel('Related symbols (tap to copy)', grid(tile('₹', 'Indian rupee'), tile('₨', 'Rupee, older sign'), tile('रु', 'Hindi short form'), tile('रु.', 'Hindi with dot'), tile('रुपये', 'Hindi word'), tile('ரூ', 'Tamil short form'), tile('৳', 'Bangladeshi taka'), tile('૱', 'Gujarati rupee sign'), tile('௹', 'Tamil rupee sign'), tile('৲', 'Bengali rupee mark'))),
      panel(
        'Type it yourself',
        kv([
          ['Windows, Indian English keyboard', 'Ctrl + Alt + 4 (or right Alt + 4)'],
          ['Windows, Microsoft Word', 'Type 20B9, then press Alt + X'],
          ['Mac', 'Edit menu, Emoji & Symbols, then search "rupee"'],
          ['Linux', 'Ctrl + Shift + U, type 20B9, then Enter'],
          ['Android and iPhone', 'Open the 123 keyboard and long press the currency key'],
        ]),
      ),
      panel('Codes for websites, apps and spreadsheets', table(['Where', 'Code', ''], codes.map(([a, b]) => [a, h('code', { class: 'tk-mono', style: 'word-break:break-all' }, b), copyButton(() => b)]))),
    ),
  );
  update();
};

export default tools({
  'hindi-text-to-image': textToImage,
  'hindi-alphabet-chart': alphabetChart,
  'hindi-keyboard': hindiKeyboard,
  'rupee-symbol-copy': rupeeSymbol,
});
