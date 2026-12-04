import { batchImageTool } from './_a-batch';
import { compressConfig } from './_a-presets';

export default batchImageTool(
  compressConfig({
    previewHint: 'Drag the slider on the preview to compare the original with the compressed result.',
  }),
);
