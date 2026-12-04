import type { ToolMount } from '../types';
import { h, panel, stack, setChildren, dropzone, readBuffer, notice, kv, tabs, range, textarea, checkbox, button, copyText, toast, statGrid, formatBytes, badge, baseName, extName } from '../../lib/ui';
import { ensureStyles, n3 } from './_css';
import { inspectFont, NAME_LABELS, FEATURE_NAMES, WEIGHT_NAMES, BLOCKS, blockOf, type FontReport } from './_font';

let counter = 0;

function coverage(family: string): number[] {
  const c = document.createElement('canvas').getContext('2d')!;
  const m = (font: string, ch: string) => {
    c.font = font;
    return c.measureText(ch).width;
  };
  const out: number[] = [];
  for (const [a, b] of BLOCKS) {
    if (b - a > 0x400) continue; // skip huge blocks (CJK, Hangul) in heuristic mode
    for (let cp = Math.max(a, 0x21); cp <= b; cp++) {
      const ch = String.fromCodePoint(cp);
      const w1 = m(`40px "${family}", monospace`, ch);
      const w2 = m(`40px "${family}", serif`, ch);
      const wm = m('40px monospace', ch);
      const ws = m('40px serif', ch);
      if (w1 === w2 && (wm !== ws || w1 !== wm) && w1 > 0) out.push(cp);
    }
  }
  return out;
}

const mount: ToolMount = (root, ctx) => {
  ensureStyles({
    id: 'fontinspect',
    css: `.fi-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px}
.fi-title{font-size:2.4rem;line-height:1.1;letter-spacing:-.01em;overflow-wrap:anywhere}
.fi-sub{color:var(--text-3);font-size:.9rem;margin-top:4px}
.fi-prev{min-height:140px;padding:18px 20px;border-radius:var(--radius);border:1px solid var(--border);background:var(--surface-2);overflow-wrap:anywhere;white-space:pre-wrap;line-height:1.3}
.fi-water{display:flex;flex-direction:column;gap:6px}
.fi-water>div{display:grid;grid-template-columns:52px minmax(0,1fr);gap:10px;align-items:baseline;border-bottom:1px solid var(--border);padding-bottom:6px}
.fi-water span{font-family:var(--mono);font-size:.72rem;color:var(--text-3)}
.fi-water p{margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2}
.fi-glyphs{display:grid;grid-template-columns:repeat(auto-fill,minmax(58px,1fr));gap:4px}
.fi-g{display:flex;flex-direction:column;align-items:center;justify-content:center;height:68px;border:1px solid var(--border);border-radius:8px;background:var(--surface);cursor:pointer;font:inherit;color:var(--text);padding:2px}
.fi-g:hover{border-color:var(--accent);background:var(--accent-soft)}
.fi-g b{font-weight:400;font-size:1.7rem;line-height:1.2}
.fi-g small{font-family:var(--mono);font-size:.6rem;color:var(--text-3)}
.fi-block{font-size:.78rem;font-weight:700;color:var(--text-3);text-transform:uppercase;letter-spacing:.05em;margin:14px 0 6px}
.fi-axes{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px 16px}
.fi-feats{display:flex;flex-wrap:wrap;gap:4px 14px}`,
  });
  let face: FontFace | null = null;
  let family = '';
  const work = h('div', { class: 'tk-col' });
  const drop = dropzone({
    accept: '.ttf,.otf,.woff,.woff2,.ttc,font/ttf,font/otf,font/woff,font/woff2,application/font-woff,application/x-font-ttf',
    ctx,
    label: 'Drop a font file here or click to choose',
    hint: 'TTF, OTF, WOFF or WOFF2 · The font stays on your device',
    onFiles: (f) => load(f[0]),
  });

  async function load(file: File) {
    setChildren(work, h('div', { class: 'tk-row' }, h('span', { class: 'spinner' }), 'Reading font…'));
    try {
      const buf = await readBuffer(file);
      const rep = await inspectFont(buf.slice(0));
      if (face) document.fonts.delete(face);
      family = `TNInspect${++counter}`;
      face = new FontFace(family, buf);
      await face.load();
      document.fonts.add(face);
      drop.classList.add('compact');
      render(file, rep);
    } catch (e: any) {
      setChildren(work, notice(`Could not open this font: ${e?.message ?? e}`, 'error'));
    }
  }

  function render(file: File, rep: FontReport) {
    const fam = rep.names[16] || rep.names[1] || baseName(file.name);
    const sub = rep.names[17] || rep.names[2] || '';
    const ff = `"${family}", system-ui, sans-serif`;
    let codepoints = rep.codepoints;
    if (!codepoints) codepoints = coverage(family);
    const visible = codepoints.filter((c) => c > 0x20 && !(c >= 0x7f && c <= 0x9f) && !(c >= 0xd800 && c <= 0xdfff));

    // --- Preview tab
    const text = textarea({ rows: 3, value: rep.names[19] || 'The quick brown fox jumps over the lazy dog. 0123456789' });
    const size = range({ min: 10, max: 160, value: 48, onInput: () => paint() });
    const lh = range({ min: 0.8, max: 2.4, step: 0.05, value: 1.25, onInput: () => paint() });
    const ls = range({ min: -0.1, max: 0.4, step: 0.01, value: 0, onInput: () => paint() });
    const prev = h('div', { class: 'fi-prev' });
    const water = h('div', { class: 'fi-water' });
    const axisVals: Record<string, number> = {};
    const axes = rep.axes.map((a) => {
      axisVals[a.tag] = a.def;
      const lbl = h('span', { class: 'tk-val' }, n3(a.def, 1));
      const r = range({ min: a.min, max: a.max, step: (a.max - a.min) / 200 || 1, value: a.def, onInput: (v) => ((axisVals[a.tag] = v), (lbl.textContent = n3(v, 1)), paint()) });
      return h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, `${a.name} (${a.tag})`, lbl), r);
    });
    const featOn = new Set<string>();
    const togglable = rep.features.filter((f) => !['ccmp', 'mark', 'mkmk', 'locl', 'rlig', 'aalt', 'rvrn', 'abvm', 'blwm', 'init', 'medi', 'fina', 'isol'].includes(f));
    const feats = togglable.map((f) => {
      const defOn = ['liga', 'kern', 'calt', 'clig'].includes(f);
      if (defOn) featOn.add(f);
      const label = FEATURE_NAMES[f] ?? (/^cv\d\d$/.test(f) ? `Character variant ${Number(f.slice(2))}` : /^ss\d\d$/.test(f) ? `Stylistic set ${Number(f.slice(2))}` : 'feature');
      return checkbox(`${f} · ${label}`, { checked: defOn, onChange: (v) => (v ? featOn.add(f) : featOn.delete(f), paint()) });
    });
    text.addEventListener('input', () => paint());
    function style(el: HTMLElement, px: number) {
      el.style.fontFamily = ff;
      el.style.fontSize = px + 'px';
      el.style.fontVariationSettings = rep.axes.length ? rep.axes.map((a) => `"${a.tag}" ${axisVals[a.tag]}`).join(', ') : 'normal';
      el.style.fontFeatureSettings = togglable.length ? togglable.map((f) => `"${f}" ${featOn.has(f) ? 1 : 0}`).join(', ') : 'normal';
    }
    function paint() {
      style(prev, Number(size.value));
      prev.style.lineHeight = lh.value;
      prev.style.letterSpacing = ls.value + 'em';
      prev.textContent = text.value || 'Type something';
      setChildren(
        water,
        [12, 16, 20, 24, 32, 40, 56, 72].map((px) => {
          const p = h('p', null, text.value || 'The quick brown fox');
          style(p, px);
          return h('div', null, h('span', null, px + 'px'), p);
        }),
      );
    }
    const alphabet = h('div', { class: 'fi-prev', style: { fontSize: '30px', lineHeight: '1.5' } }, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ\nabcdefghijklmnopqrstuvwxyz\n0123456789 !?&@#$%*(){}[]“”‘’—–…');
    alphabet.style.fontFamily = ff;
    const previewTab = h(
      'div',
      { class: 'tk-col' },
      text,
      h('div', { class: 'tk-grid-3' }, h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Size'), size), h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Line height'), lh), h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Letter spacing'), ls)),
      axes.length ? panel('Variable axes', h('div', { class: 'fi-axes' }, axes), rep.instances.length ? h('div', { class: 'tk-hint', style: 'margin-top:8px' }, `Named instances: ${rep.instances.join(', ')}`) : null) : null,
      feats.length ? panel('OpenType features', h('div', { class: 'fi-feats' }, feats)) : null,
      prev,
      panel('Waterfall', water),
      panel('Character set sample', alphabet),
    );

    // --- Glyph tab
    const glyphBox = h('div');
    let limit = 1500;
    function renderGlyphs() {
      const groups = new Map<string, number[]>();
      for (const cp of visible.slice(0, limit)) {
        const b = blockOf(cp);
        if (!groups.has(b)) groups.set(b, []);
        groups.get(b)!.push(cp);
      }
      const parts: HTMLElement[] = [];
      for (const [b, cps] of groups) {
        parts.push(h('div', { class: 'fi-block' }, `${b} · ${cps.length}`));
        parts.push(
          h(
            'div',
            { class: 'fi-glyphs' },
            cps.map((cp) => {
              const ch = String.fromCodePoint(cp);
              const code = 'U+' + cp.toString(16).toUpperCase().padStart(4, '0');
              return h('button', { type: 'button', class: 'fi-g', title: `${code} — click to copy`, onClick: async () => (await copyText(ch), toast(`Copied ${ch} (${code})`)) }, h('b', { style: { fontFamily: ff } }, ch), h('small', null, code.slice(2)));
            }),
          ),
        );
      }
      if (visible.length > limit) parts.push(h('div', { class: 'tk-row', style: 'margin-top:12px' }, button(`Show all ${visible.length.toLocaleString()} characters`, { onClick: () => ((limit = Infinity), renderGlyphs()) })));
      setChildren(glyphBox, parts);
    }
    const glyphTab = h(
      'div',
      { class: 'tk-col' },
      rep.codepoints ? h('div', { class: 'tk-hint' }, `${visible.length.toLocaleString()} characters mapped in this font. Click one to copy it.`) : notice('Characters below were detected by test-rendering common Unicode blocks, because WOFF2 files can’t be read directly. Some symbols may be missing.', 'info'),
      glyphBox,
    );

    // --- Details tab
    const fs = rep.fsType;
    const embed = fs === undefined ? '—' : fs === 0 ? 'Installable (no restrictions)' : fs & 2 ? 'Restricted license' : fs & 4 ? 'Preview & print only' : fs & 8 ? 'Editable' : 'See license';
    const nameRows: [string, string][] = Object.entries(NAME_LABELS)
      .filter(([id]) => rep.names[Number(id)])
      .map(([id, label]) => [label, rep.names[Number(id)]]);
    const upm = rep.unitsPerEm;
    const metric = (v?: number) => (v === undefined ? '—' : upm ? `${v} (${n3(v / upm, 3)} em)` : String(v));
    const detailsTab = h(
      'div',
      { class: 'tk-col' },
      rep.limited ? notice(rep.limited, 'info') : null,
      nameRows.length ? panel('Names', kv(nameRows)) : null,
      panel(
        'Metrics & properties',
        kv([
          ['Format', `${rep.format}${rep.flavor ? ` (${rep.flavor})` : ''}`],
          ['Units per em', upm ? String(upm) : '—'],
          ['Weight class', rep.weightClass ? `${rep.weightClass}${WEIGHT_NAMES[rep.weightClass] ? ` (${WEIGHT_NAMES[rep.weightClass]})` : ''}` : '—'],
          ['Width class', rep.widthClass ? String(rep.widthClass) : '—'],
          ['Ascender / descender', rep.ascender !== undefined ? `${metric(rep.ascender)} / ${metric(rep.descender)}` : '—'],
          ['Line gap', metric(rep.lineGap)],
          ['x-height', metric(rep.xHeight)],
          ['Cap height', metric(rep.capHeight)],
          ['Italic angle', rep.italicAngle !== undefined ? `${n3(rep.italicAngle, 2)}°` : '—'],
          ['Monospaced', rep.monospace === undefined ? '—' : rep.monospace ? 'Yes' : 'No'],
          ['Embedding', embed],
          ['Vendor ID', rep.vendor || '—'],
          ['Created', rep.created ? rep.created.toISOString().slice(0, 10) : '—'],
          ['Modified', rep.modified ? rep.modified.toISOString().slice(0, 10) : '—'],
          ['Tables', rep.tables.join(', ') || '—'],
        ]),
      ),
      h('div', { class: 'tk-hint' }, 'Always check the font’s license before using it on a website or in an app.'),
    );

    const body = h('div');
    const tabBar = tabs(
      [
        { id: 'preview', label: 'Preview' },
        { id: 'glyphs', label: `Glyphs (${visible.length.toLocaleString()})` },
        { id: 'details', label: 'Details' },
      ],
      {
        onChange: (id) => {
          setChildren(body, id === 'preview' ? previewTab : id === 'glyphs' ? glyphTab : detailsTab);
          if (id === 'glyphs' && !glyphBox.childElementCount) renderGlyphs();
        },
      },
    );
    const title = h('div', { class: 'fi-title' }, fam);
    title.style.fontFamily = ff;
    setChildren(
      work,
      panel(
        null,
        h('div', { class: 'fi-head' }, h('div', null, title, h('div', { class: 'fi-sub' }, `${fam}${sub ? ' · ' + sub : ''}`)), h('div', { class: 'tk-row' }, badge(rep.format), rep.axes.length ? badge('Variable', 'ok') : null)),
        h(
          'div',
          { style: 'margin-top:14px' },
          statGrid([
            { label: 'File', value: `${extName(file.name).toUpperCase() || '—'} · ${formatBytes(file.size)}` },
            { label: 'Glyphs', value: rep.numGlyphs ? rep.numGlyphs.toLocaleString() : '—' },
            { label: 'Characters', value: visible.length.toLocaleString() },
            { label: 'Weight', value: rep.weightClass ? `${rep.weightClass}` : rep.axes.find((a) => a.tag === 'wght') ? `${rep.axes.find((a) => a.tag === 'wght')!.min}–${rep.axes.find((a) => a.tag === 'wght')!.max}` : '—' },
            { label: 'Features', value: String(rep.features.length) },
          ]),
        ),
      ),
      panel(null, tabBar, h('div', { style: 'margin-top:14px' }, body)),
    );
    setChildren(body, previewTab);
    paint();
  }
  root.append(stack(drop, work));
  return () => {
    if (face) document.fonts.delete(face);
  };
};

export default mount;
