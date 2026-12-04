import { batchImageTool } from './_a-batch';

export default batchImageTool({
  formats: ['jpeg'],
  defaultFormat: 'jpeg',
  fixedFormat: true,
  quality: 0.92,
  showBg: false,
  previewMode: 'encoded',
  auto: true,
  suffix: '',
  accept: '.heic,.heif,.hif,image/heic,image/heif,image/*',
  dropLabel: 'Drop iPhone HEIC photos here or click to choose',
  dropHint: 'HEIC and HEIF from iPhone and iPad · Many files at once · Converted on your device, never uploaded',
  zipName: 'heic-to-jpg.zip',
  previewHint: 'The HEIC decoder (about 1 MB) loads the first time you convert. Burst/multi-image HEIC files use their main image.',
  describe: (r) => `${r.width} × ${r.height} px`,
});
