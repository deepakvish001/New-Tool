import type { ToolMount } from '../types';
import {
  h, stack, panel, textarea, button, copyButton, downloadButton, tabs, table, setChildren, statGrid, debounce, persisted, badge,
} from '../../lib/ui';
import { renderOptions, type OptionSpec } from '../../lib/options';
import { tools } from '../../lib/factories';
import { LANGS, typeText, chartFor, type LangConfig, type TypingOpts } from './_indialang-typing';

const WORD_CHAR = /[A-Za-z\u00C0-\u024F\u0300-\u036F\u1E00-\u1EFF~^|_0-9'.{}]/;
const TRIGGERS = new Set([' ', ',', '?', '!', ';', ':', ')', '(', '"']);

function typingTool(L: LangConfig): ToolMount {
  return (root) => {
    const file = `${L.slug.replace(/-typing$/, '')}.txt`;
    const specs: OptionSpec[] = [];
    if (L.schemes) specs.push({ key: 'scheme', label: 'Input scheme', type: 'segmented', options: L.schemes, default: L.schemes[0].value, width: 'full' });
    else {
      specs.push({ key: 'dictionary', label: 'Everyday-word dictionary', type: 'checkbox', default: true, hint: 'Fixes the spelling of common words when you type them casually.' });
      specs.push({ key: 'smart', label: 'Smart word endings', type: 'checkbox', default: true });
    }
    specs.push({ key: 'danda', label: 'Full stop "." becomes "।"', type: 'checkbox', default: L.danda });
    specs.push({ key: 'digits', label: `${L.name} digits`, type: 'checkbox', default: false });
    const store = persisted<Record<string, any>>(`${L.slug}-opts`, {});
    const opts = renderOptions(
      specs,
      () => {
        store.set({ ...opts.values });
        refresh();
        drawChart();
      },
      { initial: store.get() },
    );
    const conv = (s: string) => typeText(s, L, opts.values as TypingOpts);

    // Mode 1: Roman on the left, script on the right.
    const roman = textarea({ rows: 10, placeholder: `Type ${L.name} in English letters`, value: L.sample, attrs: { autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' } });
    const out = textarea({ rows: 10, readonly: true, placeholder: L.native, attrs: { lang: L.lang, 'aria-label': `${L.name} text` } });
    out.style.fontSize = '1.15rem';
    const stats = statGrid();
    const count = (t: string) => [
      { label: 'Words', value: t.trim() ? t.trim().split(/\s+/).length : 0 },
      { label: 'Characters', value: [...t].length },
      { label: 'Lines', value: t ? t.split('\n').length : 0 },
    ];
    const refresh = () => {
      out.value = conv(roman.value);
      stats.update(count(out.value));
    };
    roman.addEventListener('input', debounce(refresh, 40));
    const live = h(
      'div',
      { class: 'tk-grid-2' },
      panel(
        {
          title: 'Type in English letters',
          actions: [
            button('Sample', { size: 'sm', variant: 'ghost', onClick: () => { roman.value = L.sample; if (L.schemes) opts.set('scheme', L.schemes[0].value, true); refresh(); } }),
            button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => { roman.value = ''; refresh(); roman.focus(); } }),
          ],
        },
        roman,
      ),
      panel({ title: `${L.native} (${L.name})`, actions: [copyButton(() => out.value), downloadButton('Download', () => out.value, file)] }, out, h('div', { style: 'margin-top:10px' }, stats)),
    );

    // Mode 2: one box; each word converts when a space or punctuation follows it.
    const ed = textarea({
      rows: 12,
      placeholder: 'Words convert when you press space. Backspace right after a word brings the English letters back.',
      attrs: { lang: L.lang, autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' },
    });
    ed.style.fontSize = '1.15rem';
    const edStats = statGrid(count(''));
    let on = true;
    let undo: { start: number; len: number; roman: string } | null = null;
    const mode = h('span');
    const setMode = (v: boolean) => {
      on = v;
      setChildren(mode, badge(v ? `${L.name} on` : 'English', v ? 'ok' : ''));
    };
    setMode(true);
    const convertAt = (wordEnd: number, sep: number) => {
      const t = ed.value;
      let start = wordEnd;
      while (start > 0 && WORD_CHAR.test(t[start - 1])) start--;
      const w = t.slice(start, wordEnd);
      if (!/[A-Za-z\u00C0-\u024F\u1E00-\u1EFF|]/.test(w)) return;
      const res = conv(w);
      if (res === w) return;
      ed.setRangeText(res, start, wordEnd, 'end');
      const caret = start + res.length + sep;
      ed.setSelectionRange(caret, caret);
      undo = { start, len: res.length, roman: w };
    };
    ed.addEventListener('input', (e) => {
      const ie = e as InputEvent;
      if (on && !ie.isComposing) {
        const caret = ed.selectionStart;
        if (ie.inputType === 'insertLineBreak' || (ie.inputType === 'insertText' && ie.data && TRIGGERS.has(ie.data.slice(-1)))) convertAt(caret - 1, 1);
      }
      edStats.update(count(ed.value));
    });
    ed.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        setMode(!on);
        return;
      }
      if (e.key === 'Backspace' && undo && ed.selectionStart === ed.selectionEnd && ed.selectionStart === undo.start + undo.len + 1) {
        e.preventDefault();
        ed.setRangeText(undo.roman, undo.start, undo.start + undo.len + 1, 'end');
        undo = null;
        edStats.update(count(ed.value));
        return;
      }
      if (e.key !== 'Shift') undo = null;
    });
    const direct = panel(
      {
        title: `Type directly in ${L.name}`,
        actions: [
          mode,
          button('Switch (Ctrl+G)', { size: 'sm', onClick: () => { setMode(!on); ed.focus(); } }),
          button('Convert all', { size: 'sm', onClick: () => { ed.value = conv(ed.value); undo = null; edStats.update(count(ed.value)); } }),
          copyButton(() => ed.value),
          downloadButton('Download', () => ed.value, file),
        ],
      },
      ed,
      h('div', { style: 'margin-top:10px' }, edStats),
    );
    direct.hidden = true;

    const t = tabs(
      [
        { id: 'live', label: 'Side by side' },
        { id: 'direct', label: 'Type directly' },
      ],
      {
        onChange: (id) => {
          live.hidden = id !== 'live';
          direct.hidden = id !== 'direct';
          (id === 'live' ? roman : ed).focus();
        },
      },
    );

    const chartBox = h('div', { class: 'tk-grid-3', style: 'margin-top:12px' });
    const drawChart = () => {
      const c = chartFor(L, opts.values.scheme);
      setChildren(chartBox, table(['Type', 'Vowel', 'Sign'], c.vowels), table(['Type', 'Consonant'], c.consonants), table(['Type', 'Other'], c.signs));
    };
    drawChart();
    const tips = [
      ...L.tips,
      ...(L.schemes ? [] : ['A capital only at the start of a word (Mumbai) is treated as normal capitalisation. Type _ first to keep the special letter: _Tha.']),
      'Keep an English word as it is with curly braces: {Google}.',
      'Type _ between two consonants to stop them joining.',
    ];
    root.append(
      stack(
        panel('Options', opts.el),
        t,
        live,
        direct,
        panel('Typing tips', h('ul', { style: 'margin:0;padding-left:18px;line-height:1.7;color:var(--text-2)' }, tips.map((x) => h('li', null, x)))),
        h('details', { class: 'tk-panel' }, h('summary', { style: 'cursor:pointer;font-weight:650' }, `${L.name} key chart: what to type for each letter`), chartBox),
      ),
    );
    refresh();
  };
}

export default tools(Object.fromEntries(LANGS.map((l) => [l.slug, typingTool(l)])));
