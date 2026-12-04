import { batchImageTool } from './_a-batch';
import { convertConfig } from './_a-presets';

export default batchImageTool(
  convertConfig({
    defaultFormat: 'webp',
    rename: true,
    dropLabel: 'Drop many images here or click to choose',
    zipName: 'converted-images.zip',
  }),
);
