import { batchImageTool } from './_a-batch';
import { convertConfig } from './_a-presets';

export default batchImageTool(
  convertConfig({
    previewHint: 'AVIF output depends on your browser. Converting to JPG or BMP fills transparent areas with the background color.',
  }),
);
