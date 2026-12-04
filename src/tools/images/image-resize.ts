import { batchImageTool } from './_a-batch';
import { resizeOptions, resizeProcess, resizeBehaviour, resizeInit, resizeQuick } from './_a-presets';

export default batchImageTool({
  options: resizeOptions(),
  process: (src, o, info) => resizeProcess(src, o, info),
  onChange: resizeBehaviour,
  onItems: resizeInit,
  sideExtra: resizeQuick,
  formats: ['jpeg', 'png', 'webp', 'avif'],
  defaultFormat: 'same',
  quality: 0.9,
  previewMode: 'encoded',
  suffix: '-resized',
  rename: false,
  auto: false,
  zipName: 'resized-images.zip',
  describe: (r) => `Output ${r.width} × ${r.height} px`,
  settingsTitle: 'Size',
});
