import { h, button, textarea, toast } from '../../lib/ui';
import { batchImageTool } from './_a-batch';
import { decodedToCanvas } from './_a-decode';
import { ctx2d } from './_a-img';
import { padCanvas } from './_a-presets';

export default batchImageTool({
  options: [
    {
      key: 'mode',
      label: 'Output size',
      type: 'segmented',
      options: [
        { value: 'scale', label: 'Scale' },
        { value: 'width', label: 'Width' },
        { value: 'height', label: 'Height' },
      ],
      default: 'scale',
    },
    { key: 'scale', label: 'Scale', type: 'select', options: ['0.5', '1', '2', '3', '4', '8'].map((v) => ({ value: v, label: `${v}×` })), default: '2', showIf: (v) => v.mode === 'scale' },
    { key: 'width', label: 'Width (px)', type: 'number', min: 1, max: 16000, step: 1, default: 1024, showIf: (v) => v.mode === 'width' },
    { key: 'height', label: 'Height (px)', type: 'number', min: 1, max: 16000, step: 1, default: 1024, showIf: (v) => v.mode === 'height' },
    { key: 'transparent', label: 'Transparent background', type: 'checkbox', default: true },
    { key: 'bg', label: 'Background color', type: 'color', default: '#ffffff', showIf: (v) => !v.transparent },
    { key: 'pad', label: 'Padding', type: 'range', min: 0, max: 200, default: 0, unit: ' px' },
  ],
  sideExtra: (api) => {
    const code = textarea({ rows: 5, mono: true, placeholder: '<svg xmlns="http://www.w3.org/2000/svg" …>…</svg>' });
    code.style.minHeight = '0';
    return h(
      'div',
      { class: 'tk-field' },
      h('span', { class: 'tk-label' }, 'Or paste SVG code'),
      code,
      button('Render pasted SVG', {
        size: 'sm',
        icon: 'play',
        onClick: () => {
          const t = code.value.trim();
          if (!/<svg[\s>]/i.test(t)) return toast('That does not look like SVG code', 'error');
          const withNs = /xmlns=/.test(t) ? t : t.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
          api.addFiles([new File([withNs], 'pasted.svg', { type: 'image/svg+xml' })]);
        },
      }),
    );
  },
  process: (_src, o, info) => {
    const d = info.item.dec;
    let w = d.width;
    let hh = d.height;
    if (o.mode === 'scale') {
      w *= Number(o.scale);
      hh *= Number(o.scale);
    } else if (o.mode === 'width' && Number(o.width) > 0) {
      hh = (hh * Number(o.width)) / w;
      w = Number(o.width);
    } else if (o.mode === 'height' && Number(o.height) > 0) {
      w = (w * Number(o.height)) / hh;
      hh = Number(o.height);
    }
    if (w * hh > 120e6 || w > 16384 || hh > 16384) throw new Error(`${Math.round(w)} × ${Math.round(hh)} px is too large for the browser. Choose a smaller size.`);
    let c = decodedToCanvas(d, Math.max(1, Math.round(w * info.scale)), Math.max(1, Math.round(hh * info.scale)));
    if (!o.transparent) {
      const g = ctx2d(c);
      g.globalCompositeOperation = 'destination-over';
      g.fillStyle = o.bg;
      g.fillRect(0, 0, c.width, c.height);
    }
    c = padCanvas(c, Math.round(o.pad * info.scale), o.transparent ? null : o.bg);
    return c;
  },
  accept: '.svg,image/svg+xml',
  formats: ['png', 'jpeg', 'webp'],
  defaultFormat: 'png',
  allowSame: false,
  quality: 0.92,
  previewMode: 'encoded',
  suffix: '',
  zipName: 'svg-to-png.zip',
  dropLabel: 'Drop SVG files here or click to choose',
  dropHint: 'One or many SVG files · or paste SVG code below · Rendered on your device',
  previewHint: 'SVGs are rendered by your browser. External images and web fonts referenced by the SVG are not loaded.',
  describe: (r) => `Output ${r.width} × ${r.height} px`,
});
