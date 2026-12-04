import { batchImageTool } from './_a-batch';

export default batchImageTool({
  formats: ['png'],
  defaultFormat: 'png',
  fixedFormat: true,
  quality: false,
  showBg: false,
  previewMode: 'encoded',
  auto: true,
  suffix: '',
  accept: '.heic,.heif,.hif,image/heic,image/heif,image/*',
  dropLabel: 'Drop iPhone HEIC photos here or click to choose',
  dropHint: 'HEIC and HEIF from iPhone and iPad · Many files at once · Converted on your device, never uploaded',
  zipName: 'heic-to-png.zip',
  previewHint: 'PNG is lossless, so files are larger than JPG. The HEIC decoder loads the first time you convert.',
  describe: (r) => `${r.width} × ${r.height} px`,
});
