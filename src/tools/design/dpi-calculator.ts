import { calcTool } from '../../lib/factories';
import { n3 } from './_css';

const PAPER: [string, number, number][] = [
  ['A6 (105 × 148 mm)', 105, 148],
  ['A5 (148 × 210 mm)', 148, 210],
  ['A4 (210 × 297 mm)', 210, 297],
  ['A3 (297 × 420 mm)', 297, 420],
  ['A2 (420 × 594 mm)', 420, 594],
  ['Letter (8.5 × 11 in)', 215.9, 279.4],
  ['Legal (8.5 × 14 in)', 215.9, 355.6],
  ['Tabloid (11 × 17 in)', 279.4, 431.8],
  ['4 × 6 in photo', 101.6, 152.4],
  ['5 × 7 in photo', 127, 177.8],
  ['8 × 10 in photo', 203.2, 254],
  ['Business card (3.5 × 2 in)', 88.9, 50.8],
  ['Poster 18 × 24 in', 457.2, 609.6],
  ['Poster 24 × 36 in', 609.6, 914.4],
];

export default calcTool({
  fields: [
    {
      key: 'mode',
      label: 'I want to',
      type: 'select',
      options: [
        { value: 'print', label: 'Find the print size of an image' },
        { value: 'pixels', label: 'Find the pixels needed for a print' },
        { value: 'dpi', label: 'Find the DPI of an image at a print size' },
        { value: 'ppi', label: 'Find a screen’s pixel density (PPI)' },
      ],
      default: 'print',
    },
    { key: 'pw', label: 'Image width (px)', type: 'number', default: 3000, min: 1, showIf: (v) => v.mode === 'print' || v.mode === 'dpi' },
    { key: 'ph', label: 'Image height (px)', type: 'number', default: 2000, min: 1, showIf: (v) => v.mode === 'print' || v.mode === 'dpi' },
    { key: 'dpi', label: 'Print resolution (DPI)', type: 'select', options: ['72', '96', '150', '200', '240', '300', '600'], default: '300', showIf: (v) => v.mode === 'print' || v.mode === 'pixels' },
    { key: 'paper', label: 'Print size', type: 'select', options: [{ value: 'custom', label: 'Custom size' }, ...PAPER.map(([l]) => ({ value: l, label: l }))], default: 'A4 (210 × 297 mm)', showIf: (v) => v.mode === 'pixels' || v.mode === 'dpi' },
    { key: 'unit', label: 'Unit', type: 'segmented', options: ['in', 'cm', 'mm'], default: 'in', showIf: (v) => (v.mode === 'pixels' || v.mode === 'dpi') && v.paper === 'custom' },
    { key: 'sw', label: 'Print width', type: 'number', default: 8, min: 0, showIf: (v) => (v.mode === 'pixels' || v.mode === 'dpi') && v.paper === 'custom' },
    { key: 'sh', label: 'Print height', type: 'number', default: 10, min: 0, showIf: (v) => (v.mode === 'pixels' || v.mode === 'dpi') && v.paper === 'custom' },
    { key: 'rw', label: 'Screen resolution width (px)', type: 'number', default: 2560, min: 1, showIf: (v) => v.mode === 'ppi' },
    { key: 'rh', label: 'Screen resolution height (px)', type: 'number', default: 1440, min: 1, showIf: (v) => v.mode === 'ppi' },
    { key: 'diag', label: 'Screen diagonal (inches)', type: 'number', default: 27, min: 0.1, showIf: (v) => v.mode === 'ppi' },
  ],
  compute: (v) => {
    const toIn = (x: number, u: string) => (u === 'cm' ? x / 2.54 : u === 'mm' ? x / 25.4 : x);
    const sizeIn = (): [number, number] | null => {
      if (v.paper === 'custom') return v.sw > 0 && v.sh > 0 ? [toIn(v.sw, v.unit), toIn(v.sh, v.unit)] : null;
      const p = PAPER.find(([l]) => l === v.paper);
      return p ? [p[1] / 25.4, p[2] / 25.4] : null;
    };
    const quality = (dpi: number) => (dpi >= 300 ? 'Excellent: sharp at reading distance' : dpi >= 200 ? 'Good for most prints' : dpi >= 150 ? 'OK for posters viewed from afar' : 'Low: likely to look soft or pixelated');
    if (v.mode === 'print') {
      const dpi = Number(v.dpi);
      if (!(v.pw > 0 && v.ph > 0)) return { error: 'Enter the image width and height in pixels.' };
      const wi = v.pw / dpi;
      const hi = v.ph / dpi;
      return {
        results: [
          { label: `Print size at ${dpi} DPI`, value: `${n3(wi, 2)} × ${n3(hi, 2)} in`, big: true },
          { label: 'Centimetres', value: `${n3(wi * 2.54, 2)} × ${n3(hi * 2.54, 2)} cm` },
          { label: 'Millimetres', value: `${n3(wi * 25.4, 1)} × ${n3(hi * 25.4, 1)} mm` },
          { label: 'Megapixels', value: n3((v.pw * v.ph) / 1e6, 2) + ' MP' },
        ],
        table: {
          title: 'At other resolutions',
          headers: ['DPI', 'Inches', 'Centimetres'],
          rows: [72, 96, 150, 200, 240, 300, 600].map((d) => [d, `${n3(v.pw / d, 2)} × ${n3(v.ph / d, 2)}`, `${n3((v.pw / d) * 2.54, 1)} × ${n3((v.ph / d) * 2.54, 1)}`]),
          csvName: 'print-sizes.csv',
        },
        note: 'DPI (dots per inch) describes how densely pixels are printed. 300 DPI is the usual target for photos and flyers held in the hand.',
      };
    }
    if (v.mode === 'pixels') {
      const s = sizeIn();
      if (!s) return { error: 'Enter a print width and height.' };
      const dpi = Number(v.dpi);
      return {
        results: [
          { label: `Pixels needed at ${dpi} DPI`, value: `${Math.ceil(s[0] * dpi)} × ${Math.ceil(s[1] * dpi)} px`, big: true },
          { label: 'Print size', value: `${n3(s[0], 2)} × ${n3(s[1], 2)} in` },
          { label: 'Megapixels', value: n3((Math.ceil(s[0] * dpi) * Math.ceil(s[1] * dpi)) / 1e6, 2) + ' MP' },
        ],
        table: {
          title: 'At other resolutions',
          headers: ['DPI', 'Pixels'],
          rows: [150, 200, 240, 300, 600].map((d) => [d, `${Math.ceil(s[0] * d)} × ${Math.ceil(s[1] * d)}`]),
          csvName: 'pixels-needed.csv',
        },
      };
    }
    if (v.mode === 'dpi') {
      const s = sizeIn();
      if (!s) return { error: 'Enter a print width and height.' };
      if (!(v.pw > 0 && v.ph > 0)) return { error: 'Enter the image width and height in pixels.' };
      // Fit the image to the paper, matching orientation.
      const landscapeImg = v.pw >= v.ph;
      const [pw, ph] = landscapeImg === s[0] >= s[1] ? s : [s[1], s[0]];
      const dpi = Math.min(v.pw / pw, v.ph / ph);
      return {
        results: [
          { label: 'Effective resolution', value: `${Math.floor(dpi)} DPI`, big: true, hint: quality(dpi) },
          { label: 'Paper', value: `${n3(pw, 2)} × ${n3(ph, 2)} in` },
          { label: 'Pixels for 300 DPI', value: `${Math.ceil(pw * 300)} × ${Math.ceil(ph * 300)}` },
        ],
        note: 'The image is fitted to the paper without cropping; the lower of the horizontal and vertical resolutions is shown.',
      };
    }
    if (!(v.rw > 0 && v.rh > 0 && v.diag > 0)) return { error: 'Enter the screen resolution and diagonal size.' };
    const diagPx = Math.hypot(v.rw, v.rh);
    const ppi = diagPx / v.diag;
    const wIn = (v.rw / diagPx) * v.diag;
    const hIn = (v.rh / diagPx) * v.diag;
    return {
      results: [
        { label: 'Pixel density', value: `${n3(ppi, 1)} PPI`, big: true },
        { label: 'Dot pitch', value: `${n3(25.4 / ppi, 4)} mm` },
        { label: 'Screen size', value: `${n3(wIn, 1)} × ${n3(hIn, 1)} in (${n3(wIn * 2.54, 1)} × ${n3(hIn * 2.54, 1)} cm)` },
        { label: 'Aspect ratio', value: n3(v.rw / v.rh, 3) + ':1' },
      ],
    };
  },
});
