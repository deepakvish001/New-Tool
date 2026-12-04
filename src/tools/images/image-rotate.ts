import { h } from '../../lib/ui';
import { batchImageTool } from './_a-batch';
import { rotateCanvas } from './_a-img';
import { chips } from './_a-ui';

export default batchImageTool({
  options: [
    { key: 'angle', label: 'Angle', type: 'range', min: -180, max: 180, step: 0.5, default: 90, unit: '°', hint: 'Positive turns clockwise.' },
    {
      key: 'fill',
      label: 'Corners (for angles that are not multiples of 90°)',
      type: 'select',
      options: [
        { value: 'expand', label: 'Expand canvas and fill corners' },
        { value: 'crop', label: 'Straighten: crop away empty corners' },
        { value: 'same', label: 'Keep original canvas size' },
      ],
      default: 'expand',
    },
    { key: 'transparent', label: 'Transparent corners', type: 'checkbox', default: false, showIf: (v) => v.fill !== 'crop' },
    { key: 'bg', label: 'Corner color', type: 'color', default: '#ffffff', showIf: (v) => v.fill !== 'crop' && !v.transparent },
  ],
  sideExtra: (api) =>
    h(
      'div',
      { class: 'tk-field' },
      h('span', { class: 'tk-label' }, 'Quick turns'),
      chips(
        [
          { value: '-90', label: '↺ 90° left' },
          { value: '90', label: '↻ 90° right' },
          { value: '180', label: '180°' },
          { value: '0', label: 'Reset' },
        ],
        { value: '90', onChange: (v) => api.set('angle', Number(v), true) },
      ),
    ),
  process: (src, o) => rotateCanvas(src, Number(o.angle) || 0, o.fill, o.transparent ? null : o.bg),
  formats: ['png', 'jpeg', 'webp'],
  defaultFormat: 'same',
  previewMax: 1400,
  suffix: '-rotated',
  zipName: 'rotated-images.zip',
  describe: (r) => `Output ${r.width} × ${r.height} px`,
  previewHint: 'Tip: for photos taken slightly crooked, use a small angle with "Straighten".',
});
