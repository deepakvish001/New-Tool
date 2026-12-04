/** Fixed-format converters (jpg-to-png, png-to-jpg, …) sharing one module. */
import { batchImageTool } from './_a-batch';
import { convertConfig } from './_a-presets';
import type { OutFmt } from './_a-img';
import type { ToolMount } from '../types';

function conv(from: string, to: OutFmt, quality = 0.92, hint?: string): ToolMount {
  return batchImageTool(
    convertConfig({
      formats: [to],
      defaultFormat: to,
      fixedFormat: true,
      quality,
      rename: false,
      dropLabel: `Drop ${from} images here or click to choose`,
      dropHint: `Convert one or many ${from} files at once · Other image types work too · Nothing is uploaded`,
      zipName: `${to === 'jpeg' ? 'jpg' : to}-images.zip`,
      previewHint: hint,
    }),
  );
}

export default {
  'jpg-to-png': conv('JPG', 'png', 0.92, 'PNG is lossless, so the converted file is usually larger than the JPG.'),
  'png-to-jpg': conv('PNG', 'jpeg', 0.9, 'JPG has no transparency: transparent areas are filled with the background color.'),
  'jpg-to-webp': conv('JPG', 'webp', 0.82, 'WebP is typically 25–35% smaller than JPG at the same visual quality.'),
  'png-to-webp': conv('PNG', 'webp', 0.9, 'WebP keeps transparency. Use 100% quality for near-lossless output.'),
  'webp-to-jpg': conv('WebP', 'jpeg', 0.92, 'Transparent areas are filled with the background color.'),
  'webp-to-png': conv('WebP', 'png', 0.92, 'PNG keeps transparency and works everywhere.'),
  'avif-to-jpg': conv('AVIF', 'jpeg', 0.92, 'Your browser decodes the AVIF image; the JPG works in every app.'),
  'avif-to-png': conv('AVIF', 'png', 0.92, 'PNG keeps transparency and full quality.'),
  'bmp-to-png': conv('BMP', 'png', 0.92, 'PNG is lossless and usually far smaller than BMP.'),
  'gif-to-png': conv('GIF', 'png', 0.92, 'Animated GIFs are converted from their first frame. Use the GIF Frame Extractor to get every frame.'),
};
