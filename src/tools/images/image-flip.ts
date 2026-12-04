import { batchImageTool } from './_a-batch';
import { flipCanvas } from './_a-img';

export default batchImageTool({
  options: [
    {
      key: 'dir',
      label: 'Flip',
      type: 'segmented',
      options: [
        { value: 'h', label: '⇆ Horizontal (mirror)' },
        { value: 'v', label: '⇅ Vertical' },
        { value: 'both', label: 'Both' },
      ],
      default: 'h',
    },
  ],
  process: (src, o) => flipCanvas(src, o.dir !== 'v', o.dir !== 'h'),
  formats: ['png', 'jpeg', 'webp'],
  defaultFormat: 'same',
  compare: true,
  previewMax: 1600,
  suffix: '-flipped',
  zipName: 'flipped-images.zip',
  previewHint: 'Drag the slider to compare. Selfies often need a horizontal flip to read text correctly.',
});
