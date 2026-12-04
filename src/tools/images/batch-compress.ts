import { batchImageTool } from './_a-batch';
import { compressConfig } from './_a-presets';

export default batchImageTool(
  compressConfig({
    defaultQuality: 70,
    rename: true,
    dropLabel: 'Drop many images here or click to choose',
    previewHint: 'Every file is compressed with the same settings. Click a row to preview it.',
  }),
);
