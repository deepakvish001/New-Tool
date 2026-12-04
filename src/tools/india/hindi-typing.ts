import type { ToolMount } from '../types';
import { h, stack, panel, textarea, button, copyButton, downloadButton, tabs, table, setChildren, statGrid, debounce, persisted, badge } from '../../lib/ui';
import { renderOptions, type OptionSpec } from '../../lib/options';
import { transliterate, CHART, type TranslitOpts } from './_translit';

const SAMPLE = 'namaste! mera naam Rahul hai. main dillee mein rahataa hoon aur hindee seekh rahaa hoon.\naap kaise hain? dhanyavaad.';

const optSpecs: OptionSpec[] = [
  { key: 'smartEndings', label: 'Smart word endings (ladki → लड़की, hain → हैं)', type: 'checkbox', default: true },
  { key: 'dictionary', label: 'Common-word dictionary', type: 'checkbox', default: true },
  { key: 'caseInsensitive', label: 'Ignore capital letters', type: 'checkbox', default: false, hint: 'Off: T, D, N, Sh inside a word give ट ड ण ष (ITRANS style). A capital at the start of a word (Rahul) is just capitalisation.' },
  { key: 'danda', label: 'Full stop “.” → “।”', type: 'checkbox', default: true },
  { key: 'devDigits', label: 'Devanagari digits (१२३)', type: 'checkbox', default: false },
];

const SEPARATORS = new Set([' ', ',', '?', '!', ';', ':', '\n', '"', "'", ')', '(']);

const mount: ToolMount = (root) => {
  const store = persisted<Record<string, boolean>>('hindi-typing-opts', {});
  const opts = renderOptions(optSpecs, () => {
    store.set({ ...opts.values });
    refresh();
  }, { initial: store.get() });
  const o = () => opts.values as TranslitOpts;

  // --- Mode 1: Roman in, Hindi out (live) -------------------------------------------------
  const roman = textarea({ rows: 10, placeholder: 'Type in English letters, e.g. "namaste, aap kaise hain?"', value: SAMPLE });
  const hindi = textarea({ rows: 10, readonly: true, placeholder: 'हिंदी यहाँ दिखेगी' });
  hindi.lang = 'hi';
  hindi.style.fontSize = '1.15rem';
  const stats = statGrid();
  const refresh = () => {
    hindi.value = transliterate(roman.value, o());
    updateStats(hindi.value);
  };
  const updateStats = (t: string) =>
    stats.update([
      { label: 'Words', value: t.trim() ? t.trim().split(/\s+/).length : 0 },
      { label: 'Characters', value: [...t].length },
    ]);
  roman.addEventListener('input', debounce(refresh, 40));

  const live = h(
    'div',
    { class: 'tk-grid-2' },
    panel({ title: 'Type in Roman letters', actions: [button('Sample', { size: 'sm', variant: 'ghost', onClick: () => { roman.value = SAMPLE; refresh(); } }), button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => { roman.value = ''; refresh(); roman.focus(); } })] }, roman),
    panel({ title: 'हिंदी (Devanagari)', actions: [copyButton(() => hindi.value), downloadButton('Download', () => hindi.value, 'hindi.txt')] }, hindi, h('div', { style: 'margin-top:10px' }, stats)),
  );

  // --- Mode 2: type directly; each word converts when you press space -----------------------
  const editor = textarea({ rows: 12, placeholder: 'Type here: words turn into Hindi when you press space. Ctrl+G switches Hindi/English. Backspace right after a word undoes the conversion.' });
  editor.lang = 'hi';
  editor.style.fontSize = '1.15rem';
  let hindiOn = true;
  let lastConv: { start: number; len: number; roman: string } | null = null;
  const modeBadge = h('span');
  const setMode = (on: boolean) => {
    hindiOn = on;
    setChildren(modeBadge, badge(on ? 'हिंदी typing ON' : 'English typing', on ? 'ok' : ''));
  };
  setMode(true);
  const toggleBtn = button('Hindi ⇄ English (Ctrl+G)', { size: 'sm', onClick: () => { setMode(!hindiOn); editor.focus(); } });
  const edStats = statGrid();

  function convertBefore(sepEnd: number, sepLen: number) {
    const text = editor.value;
    const wordEnd = sepEnd - sepLen;
    let start = wordEnd;
    while (start > 0 && /[A-Za-z~^|.0-9]/.test(text[start - 1])) start--;
    // Leading dots belong to the previous sentence, not this word.
    while (start < wordEnd && text[start] === '.' && !/[A-Za-z]/.test(text[start + 1] ?? '')) start++;
    const word = text.slice(start, wordEnd);
    if (!word || !/[A-Za-z|]/.test(word)) return;
    const dev = transliterate(word, o());
    if (dev === word) return;
    editor.setRangeText(dev, start, wordEnd, 'end');
    const caret = start + dev.length + sepLen;
    editor.setSelectionRange(caret, caret);
    lastConv = { start, len: dev.length, roman: word };
  }

  editor.addEventListener('input', (e) => {
    const ie = e as InputEvent;
    if (!hindiOn) return;
    const caret = editor.selectionStart;
    if (ie.inputType === 'insertLineBreak') convertBefore(caret, 1);
    else if (ie.inputType === 'insertText' && ie.data && SEPARATORS.has(ie.data.slice(-1))) convertBefore(caret, 1);
    updateEdStats();
  });
  editor.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'g' || e.key === 'G')) {
      e.preventDefault();
      setMode(!hindiOn);
      return;
    }
    if (e.key === 'Backspace' && lastConv && editor.selectionStart === editor.selectionEnd && editor.selectionStart === lastConv.start + lastConv.len + 1) {
      e.preventDefault();
      editor.setRangeText(lastConv.roman, lastConv.start, lastConv.start + lastConv.len + 1, 'end');
      lastConv = null;
      updateEdStats();
      return;
    }
    if (e.key !== 'Shift') lastConv = null;
  });
  const updateEdStats = () =>
    edStats.update([
      { label: 'Words', value: editor.value.trim() ? editor.value.trim().split(/\s+/).length : 0 },
      { label: 'Characters', value: [...editor.value].length },
    ]);
  updateEdStats();
  const direct = panel(
    { title: 'Type directly in Hindi', actions: [modeBadge, toggleBtn, button('Convert all', { size: 'sm', onClick: () => { editor.value = transliterate(editor.value, o()); updateEdStats(); } }), copyButton(() => editor.value), downloadButton('Download', () => editor.value, 'hindi.txt')] },
    editor,
    h('div', { style: 'margin-top:10px' }, edStats),
  );
  direct.hidden = true;

  const t = tabs(
    [
      { id: 'live', label: 'Roman → Hindi (live)' },
      { id: 'direct', label: 'Type directly' },
    ],
    {
      onChange: (id) => {
        live.hidden = id !== 'live';
        direct.hidden = id !== 'direct';
        (id === 'live' ? roman : editor).focus();
      },
    },
  );

  const chart = h(
    'details',
    { class: 'tk-panel' },
    h('summary', { style: 'cursor:pointer;font-weight:650' }, 'Typing chart (what to type for each letter)'),
    h(
      'div',
      { class: 'tk-grid-3', style: 'margin-top:12px' },
      table(['Type', 'Vowel', 'With क'], CHART.vowels),
      table(['Type', 'Consonant'], CHART.consonants),
      h(
        'div',
        { class: 'tk-col' },
        table(['Type', 'Gives'], CHART.other),
        h(
          'ul',
          { class: 'tk-hint', style: 'margin:0;padding-left:18px;line-height:1.6' },
          h('li', null, 'Two consonants together join: "namaste" → नमस्ते, "kya" → क्या.'),
          h('li', null, 'Type the "a" to keep letters apart: "kamaraa" → कमरा.'),
          h('li', null, 'Long vowels: aa / ee / oo (or A / I / U).'),
          h('li', null, 'Keep English words in {curly braces}: {Google} → Google.'),
          h('li', null, 'ऋ: RRi (kRRipaa → कृपा). ज्ञ: GY or jny. क्ष: x or ksh.'),
        ),
      ),
    ),
  );

  root.append(stack(panel('Options', opts.el), t, live, direct, chart));
  refresh();
};

export default mount;
