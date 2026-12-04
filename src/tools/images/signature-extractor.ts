import { batchImageTool } from './_a-batch';
import { extractInk } from './_a-bg';
import { alphaBounds, cropCanvas, hexToRgb } from './_a-img';
import { padCanvas } from './_a-presets';

const INK: Record<string, [number, number, number]> = { black: [17, 17, 17], blue: [21, 45, 160] };

export default batchImageTool({
  options: [
    {
      key: 'ink',
      label: 'Ink color',
      type: 'segmented',
      options: [
        { value: 'black', label: 'Black' },
        { value: 'blue', label: 'Blue' },
        { value: 'original', label: 'Original' },
        { value: 'custom', label: 'Custom' },
      ],
      default: 'black',
    },
    { key: 'color', label: 'Custom ink color', type: 'color', default: '#0b3d91', showIf: (v) => v.ink === 'custom' },
    { key: 'sens', label: 'Sensitivity', type: 'range', min: 0, max: 100, default: 50, unit: '%', hint: 'Higher keeps faint strokes; lower removes paper texture and shadows.' },
    { key: 'smooth', label: 'Edge smoothness', type: 'range', min: 0, max: 100, default: 40, unit: '%' },
    { key: 'fix', label: 'Fix uneven lighting and shadows', type: 'checkbox', default: true },
    { key: 'trim', label: 'Crop tightly around the signature', type: 'checkbox', default: true },
    { key: 'pad', label: 'Padding', type: 'range', min: 0, max: 120, default: 16, unit: ' px', showIf: (v) => v.trim },
  ],
  process: (src, o, info) => {
    const color = o.ink === 'original' ? null : o.ink === 'custom' ? hexToRgb(o.color) : INK[o.ink];
    let out = extractInk(src, { sensitivity: o.sens / 100, smooth: o.smooth / 100, fixLight: !!o.fix, color });
    if (o.trim) {
      const b = alphaBounds(out, 24);
      if (!b) throw new Error('No ink was found. Raise the sensitivity or use a photo with darker ink.');
      out = padCanvas(cropCanvas(out, b.x, b.y, b.w, b.h), Math.round(o.pad * info.scale), null);
    }
    return out;
  },
  formats: ['png', 'webp'],
  defaultFormat: 'png',
  allowSame: false,
  quality: 0.95,
  previewMax: 1400,
  suffix: '-signature',
  dropLabel: 'Drop a photo or scan of your signature',
  dropHint: 'Sign on white paper with a dark pen, take a sharp photo in good light · Nothing is uploaded',
  previewHint: 'The checkerboard shows transparency. Insert the PNG into documents, PDFs or email signatures.',
  zipName: 'signatures.zip',
});
