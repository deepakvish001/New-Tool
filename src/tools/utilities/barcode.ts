/** Barcode generators (JsBarcode): general, EAN and UPC variants with check digits and batch export. */
import type { ToolMount } from '../types';
import {
  h,
  stack,
  panel,
  button,
  select,
  input,
  textarea,
  checkbox,
  colorInput,
  range,
  field,
  setChildren,
  notice,
  downloadBlob,
  canvasToBlob,
  toast,
  persisted,
  copyText,
  debounce,
  segmented,
  downloadZip,
  kv,
} from '../../lib/ui';
import { injectStyle } from './_kit';

injectStyle(
  'barcode',
  `
.ub-bcprev{display:flex;align-items:center;justify-content:center;padding:22px;border-radius:var(--radius);background:var(--checker);min-height:180px;overflow:auto}
.ub-bcprev svg{max-width:100%;height:auto;background:transparent}
.ub-bcgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px}
.ub-bcgrid > div{background:#fff;border:1px solid var(--border);border-radius:10px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:4px}
.ub-bcgrid svg{max-width:100%;height:auto}
.ub-bcgrid .bad{color:#dc2626;font-size:.75rem;text-align:center}
`,
);

export const FORMATS = [
  { value: 'CODE128', label: 'Code 128 (any text)' },
  { value: 'EAN13', label: 'EAN-13' },
  { value: 'EAN8', label: 'EAN-8' },
  { value: 'UPC', label: 'UPC-A' },
  { value: 'UPCE', label: 'UPC-E' },
  { value: 'CODE39', label: 'Code 39' },
  { value: 'ITF14', label: 'ITF-14 (cartons)' },
  { value: 'ITF', label: 'ITF (Interleaved 2 of 5)' },
  { value: 'codabar', label: 'Codabar' },
  { value: 'MSI', label: 'MSI Plessey' },
  { value: 'pharmacode', label: 'Pharmacode' },
  { value: 'EAN5', label: 'EAN-5 add-on' },
  { value: 'EAN2', label: 'EAN-2 add-on' },
  { value: 'CODE128A', label: 'Code 128 A' },
  { value: 'CODE128B', label: 'Code 128 B' },
  { value: 'CODE128C', label: 'Code 128 C (digit pairs)' },
];
const SAMPLES: Record<string, string> = {
  CODE128: 'TOOLNEST-2026',
  CODE128A: 'TOOLNEST',
  CODE128B: 'ToolNest 2026',
  CODE128C: '12345678',
  EAN13: '590123412345',
  EAN8: '9638507',
  UPC: '03600029145',
  UPCE: '0123456',
  CODE39: 'TOOLNEST-39',
  ITF14: '1054012345678',
  ITF: '123456',
  codabar: 'A40156B',
  MSI: '1234567',
  pharmacode: '1234',
  EAN5: '52495',
  EAN2: '53',
};
const RULES: Record<string, string> = {
  CODE128: 'Any ASCII text.',
  EAN13: '12 digits (check digit added) or 13 digits.',
  EAN8: '7 digits (check digit added) or 8 digits.',
  UPC: '11 digits (check digit added) or 12 digits.',
  UPCE: '6 digits, or 8 digits starting with 0 or 1.',
  CODE39: 'Upper-case letters, digits and - . space $ / + %',
  ITF14: '13 digits (check digit added) or 14 digits.',
  ITF: 'An even number of digits.',
  codabar: 'Digits and - $ : / . + with A–D start/stop letters.',
  MSI: 'Digits only.',
  pharmacode: 'A number from 3 to 131070.',
  EAN5: 'Exactly 5 digits.',
  EAN2: 'Exactly 2 digits.',
  CODE128A: 'Upper-case letters, digits and control characters.',
  CODE128B: 'Any printable ASCII character.',
  CODE128C: 'An even number of digits.',
};

/** GS1 mod-10 check digit for EAN/UPC/ITF-14 bodies. */
export function gs1Check(body: string): number {
  let sum = 0;
  const digits = body.split('').map(Number).reverse();
  digits.forEach((d, i) => (sum += d * (i % 2 === 0 ? 3 : 1)));
  return (10 - (sum % 10)) % 10;
}

type JsB = (el: any, value: string, opts?: any) => void;
let jsbP: Promise<JsB> | null = null;
const getJsBarcode = () => (jsbP ??= import('jsbarcode').then((m: any) => (m.default ?? m) as JsB));

type BcStyle = { width: number; height: number; text: boolean; fontSize: number; margin: number; fg: string; bg: string; transparent: boolean; textPos: 'bottom' | 'top' };
const NS = 'http://www.w3.org/2000/svg';

async function renderSvg(value: string, format: string, st: BcStyle, label?: string): Promise<{ svg: SVGSVGElement | null; error?: string }> {
  const JsBarcode = await getJsBarcode();
  const svg = document.createElementNS(NS, 'svg') as SVGSVGElement;
  let ok = true;
  try {
    JsBarcode(svg, value, {
      format,
      width: st.width,
      height: st.height,
      displayValue: st.text,
      fontSize: st.fontSize,
      margin: st.margin,
      lineColor: st.fg,
      background: st.transparent ? 'transparent' : st.bg,
      textPosition: st.textPos,
      font: 'monospace',
      text: label || undefined,
      valid: (v: boolean) => (ok = v),
    });
  } catch (e: any) {
    return { svg: null, error: String(e?.message ?? e).replace(/^"?(.*?)"? is not a valid input.*$/, '$1 is not valid for this format') };
  }
  if (!ok) return { svg: null, error: 'This value is not valid for the chosen format.' };
  svg.setAttribute('xmlns', NS);
  return { svg };
}
async function renderPng(value: string, format: string, st: BcStyle, scale: number, label?: string): Promise<Blob> {
  const JsBarcode = await getJsBarcode();
  const c = document.createElement('canvas');
  JsBarcode(c, value, {
    format,
    width: st.width * scale,
    height: st.height * scale,
    displayValue: st.text,
    fontSize: st.fontSize * scale,
    margin: st.margin * scale,
    textMargin: 2 * scale,
    lineColor: st.fg,
    background: st.transparent ? 'rgba(0,0,0,0)' : st.bg,
    textPosition: st.textPos,
    font: 'monospace',
    text: label || undefined,
  });
  return canvasToBlob(c);
}
const svgText = (svg: SVGSVGElement) => '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(svg);
const safeName = (s: string) => s.replace(/[^\w.-]+/g, '_').slice(0, 60) || 'barcode';

function barcodeStudio(o: { formats: string[]; initial: string; kind?: 'ean' | 'upc' }): ToolMount {
  return (root) => {
    const store = persisted<BcStyle>('barcode-style', { width: 2, height: 90, text: true, fontSize: 18, margin: 10, fg: '#000000', bg: '#ffffff', transparent: false, textPos: 'bottom' });
    const st: BcStyle = { ...store.get() };
    let format = o.initial;
    const fmtOpts = FORMATS.filter((f) => o.formats.includes(f.value));
    const valueIn = input({ value: SAMPLES[format], mono: true, placeholder: 'Value to encode', onInput: () => refresh() });
    const labelIn = input({ placeholder: 'Custom text under the bars (optional)', onInput: () => refresh() });
    const rule = h('div', { class: 'tk-hint' });
    const fmtCtl =
      fmtOpts.length > 4
        ? select(fmtOpts, {
            value: format,
            onChange: (v) => {
              format = v;
              valueIn.value = SAMPLES[v] ?? '';
              refresh();
            },
          })
        : segmented(fmtOpts, {
            value: format,
            onChange: (v) => {
              format = v;
              valueIn.value = SAMPLES[v] ?? '';
              refresh();
            },
          });
    const prev = h('div', { class: 'ub-bcprev' });
    const err = h('div');
    const checkInfo = h('div');
    let current: SVGSVGElement | null = null;
    const refresh = debounce(() => render(), 80);

    function effectiveValue(): string {
      const v = valueIn.value.trim();
      return v;
    }
    function renderCheck(v: string) {
      const digits = v.replace(/\s/g, '');
      const spec: Record<string, number> = { EAN13: 13, EAN8: 8, UPC: 12, ITF14: 14 };
      const len = spec[format];
      if (!len || !/^\d+$/.test(digits)) return setChildren(checkInfo);
      if (digits.length === len - 1) {
        const c = gs1Check(digits);
        setChildren(checkInfo, kv([['Check digit', String(c)], ['Full code', digits + c]]));
      } else if (digits.length === len) {
        const c = gs1Check(digits.slice(0, -1));
        const okd = c === Number(digits.slice(-1));
        setChildren(
          checkInfo,
          okd ? notice(`Check digit ${c} is correct.`, 'success') : notice(`Check digit should be ${c}, not ${digits.slice(-1)}. Correct code: ${digits.slice(0, -1)}${c}`, 'error'),
        );
      } else setChildren(checkInfo, notice(`${format === 'UPC' ? 'UPC-A' : format} needs ${len - 1} or ${len} digits (you entered ${digits.length}).`, 'warn'));
    }
    async function render() {
      const v = effectiveValue();
      rule.textContent = RULES[format] ?? '';
      renderCheck(v);
      if (!v) {
        current = null;
        setChildren(prev, h('span', { class: 'tk-hint' }, 'Enter a value'));
        setChildren(err);
        return;
      }
      const { svg, error } = await renderSvg(v, format, st, labelIn.value.trim());
      current = svg;
      if (!svg) {
        setChildren(prev, h('span', { class: 'tk-hint' }, 'No barcode'));
        setChildren(err, notice(`${error} ${RULES[format] ?? ''}`, 'error'));
        return;
      }
      setChildren(prev, svg);
      setChildren(err);
    }

    const save = () => {
      store.set(st);
      refresh();
    };
    const rangeField = (label: string, key: 'width' | 'height' | 'fontSize' | 'margin', min: number, max: number, step = 1) => {
      const lbl = h('span', { class: 'tk-val' }, String(st[key]));
      const r = range({ min, max, step, value: st[key], onInput: (v) => ((st[key] = v), (lbl.textContent = String(v)), save()) });
      return h('div', { class: 'tk-field' }, h('label', { class: 'tk-label' }, h('span', null, label), lbl), r);
    };
    const scaleSel = select(
      [
        { value: '1', label: '1× (screen)' },
        { value: '2', label: '2× (print)' },
        { value: '4', label: '4× (large print)' },
      ],
      { value: '2' },
    );
    const dlPng = button('PNG', {
      variant: 'primary',
      icon: 'download',
      onClick: async () => {
        if (!current) return toast('Fix the value first', 'error');
        downloadBlob(await renderPng(effectiveValue(), format, st, Number(scaleSel.value), labelIn.value.trim()), `${safeName(effectiveValue())}.png`);
      },
    });
    const dlSvg = button('SVG', {
      icon: 'download',
      onClick: () => {
        if (!current) return toast('Fix the value first', 'error');
        downloadBlob(new Blob([svgText(current)], { type: 'image/svg+xml' }), `${safeName(effectiveValue())}.svg`);
      },
    });
    const cpSvg = button('Copy SVG', { icon: 'copy', onClick: async () => current && (await copyText(svgText(current)), toast('SVG copied')) });

    // Batch
    const batchIn = textarea({ rows: 5, mono: true, placeholder: 'One value per line' });
    const batchOut = h('div');
    const batchBtn = button('Generate all', {
      icon: 'play',
      onClick: async () => {
        const lines = batchIn.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 500);
        if (!lines.length) return toast('Enter some values, one per line', 'error');
        const cells: HTMLElement[] = [];
        const good: { v: string; svg: SVGSVGElement }[] = [];
        for (const v of lines) {
          const { svg, error } = await renderSvg(v, format, st);
          if (svg) good.push({ v, svg });
          cells.push(h('div', null, svg ?? h('div', { class: 'bad' }, `${v}: ${error}`)));
        }
        setChildren(
          batchOut,
          h('div', { class: 'tk-hint' }, `${good.length} of ${lines.length} valid`),
          h(
            'div',
            { class: 'tk-row' },
            button('Download SVGs (ZIP)', { size: 'sm', icon: 'file-archive', onClick: () => downloadZip(good.map((g) => ({ name: `${safeName(g.v)}.svg`, data: svgText(g.svg) })), 'barcodes.zip') }),
            button('Download PNGs (ZIP)', {
              size: 'sm',
              icon: 'file-archive',
              onClick: async () => downloadZip(await Promise.all(good.map(async (g) => ({ name: `${safeName(g.v)}.png`, data: await renderPng(g.v, format, st, 2) }))), 'barcodes.zip'),
            }),
          ),
          h('div', { class: 'ub-bcgrid' }, cells),
        );
      },
    });

    const left = h(
      'div',
      { class: 'tk-col' },
      panel('Barcode', h('div', { class: 'tk-options stack' }, field('Format', fmtCtl), field('Value', valueIn), rule, checkInfo, field('Text', labelIn))),
      panel(
        'Appearance',
        h(
          'div',
          { class: 'tk-options stack' },
          rangeField('Bar width', 'width', 1, 5),
          rangeField('Height', 'height', 20, 220),
          rangeField('Margin', 'margin', 0, 40),
          checkbox('Show text', { checked: st.text, onChange: (v) => ((st.text = v), save()) }),
          rangeField('Font size', 'fontSize', 8, 36),
          field(
            'Text position',
            segmented(
              [
                { value: 'bottom', label: 'Below' },
                { value: 'top', label: 'Above' },
              ],
              { value: st.textPos, onChange: (v) => ((st.textPos = v as BcStyle['textPos']), save()) },
            ),
          ),
          h('div', { class: 'tk-grid-2' }, field('Bars', colorInput({ value: st.fg, onInput: (v) => ((st.fg = v), save()) })), field('Background', colorInput({ value: st.bg, onInput: (v) => ((st.bg = v), save()) }))),
          checkbox('Transparent background', { checked: st.transparent, onChange: (v) => ((st.transparent = v), save()) }),
        ),
      ),
    );
    const right = h(
      'div',
      { class: 'tk-col' },
      panel('Preview', prev, err, h('div', { class: 'tk-row' }, h('div', { style: 'width:160px' }, scaleSel), dlPng, dlSvg, cpSvg), h('div', { class: 'tk-hint' }, 'Print barcodes at 100% scale or larger and test-scan before printing labels in bulk.')),
      panel('Batch: many barcodes at once', batchIn, h('div', { class: 'tk-row' }, batchBtn), batchOut),
    );
    root.append(stack(h('div', { class: 'tk-side' }, left, right)));
    render();
  };
}

export default {
  'barcode-generator': barcodeStudio({ formats: FORMATS.map((f) => f.value), initial: 'CODE128' }),
  'ean-barcode': barcodeStudio({ formats: ['EAN13', 'EAN8'], initial: 'EAN13', kind: 'ean' }),
  'upc-barcode': barcodeStudio({ formats: ['UPC', 'UPCE'], initial: 'UPC', kind: 'upc' }),
};
