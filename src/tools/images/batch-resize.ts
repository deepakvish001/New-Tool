import { batchImageTool } from './_a-batch';
import { resizeOptions, resizeProcess, resizeBehaviour } from './_a-presets';

export default batchImageTool({
  options: resizeOptions({ mode: 'long', long: 1600, noUp: true }),
  process: (src, o, info) => resizeProcess(src, o, info),
  onChange: resizeBehaviour,
  formats: ['jpeg', 'png', 'webp', 'avif'],
  defaultFormat: 'same',
  quality: 0.88,
  previewMode: 'encoded',
  suffix: '-{w}x{h}',
  rename: true,
  auto: true,
  dropLabel: 'Drop many images here or click to choose',
  zipName: 'resized-images.zip',
  describe: (r) => `Output ${r.width} × ${r.height} px`,
  settingsTitle: 'Size for every image',
  previewHint: 'Each image keeps its own aspect ratio unless you turn that off.',
});
