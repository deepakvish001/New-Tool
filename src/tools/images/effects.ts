/**
 * Single-effect image tools (sepia, invert, halftone, sketch…). One imageTool per slug,
 * all powered by the shared effect library in _fx-effects.ts.
 */
import { imageTool } from '../../lib/factories';
import type { OptionSpec } from '../../lib/options';
import type { ToolMount } from '../types';
import { EFFECT_MAP, runEffect } from './_fx-effects';
import { scaleNearest } from './_fx-core';

function single(id: string, suffix: string, o: { previewMax?: number; options?: OptionSpec[] } = {}): ToolMount {
  const def = EFFECT_MAP[id];
  return imageTool({
    options: o.options ?? def.options,
    process: (src, opts, info) => runEffect(id, src, opts, src.width / Math.max(1, info.width)),
    suffix,
    compare: true,
    previewMax: o.previewMax ?? 1400,
  });
}

// Pixel art gets an extra "export tiny" option: one output pixel per block.
const pixelDef = EFFECT_MAP.pixelate;
const pixelArt = imageTool({
  options: [
    ...pixelDef.options,
    {
      key: 'output',
      label: 'Output size',
      type: 'select',
      default: 'full',
      options: [
        { value: 'full', label: 'Same as original (blocky)' },
        { value: 'tiny', label: 'Tiny: 1 pixel per block' },
        { value: 'x4', label: 'Tiny × 4 (crisp upscale)' },
      ],
    },
  ],
  process: (src, o, info) => {
    const s = src.width / Math.max(1, info.width);
    const out = runEffect('pixelate', src, { ...o, grid: o.output === 'full' ? o.grid : false }, s);
    if (o.output === 'full') return out;
    const block = Math.max(1, o.block);
    const tw = Math.max(1, Math.round(info.width / block));
    const th = Math.max(1, Math.round(info.height / block));
    let res = scaleNearest(out, tw, th);
    if (o.output === 'x4') res = scaleNearest(res, tw * 4, th * 4);
    if (info.preview) {
      res.style.width = '100%';
      res.style.imageRendering = 'pixelated';
    }
    return res;
  },
  suffix: '-pixel-art',
  compare: true,
  previewMax: 1400,
  formats: ['png', 'webp', 'jpeg'],
  defaultFormat: 'png',
  describe: (out, info, o) =>
    o.output === 'full'
      ? `${out.width} × ${out.height}px`
      : `${Math.max(1, Math.round(info.width / Math.max(1, o.block))) * (o.output === 'x4' ? 4 : 1)} × ${Math.max(1, Math.round(info.height / Math.max(1, o.block))) * (o.output === 'x4' ? 4 : 1)}px`,
});

export default {
  'sepia-filter': single('sepia', '-sepia'),
  'invert-image': single('invert', '-inverted'),
  'duotone-generator': single('duotone', '-duotone'),
  'posterize-image': single('posterize', '-posterized'),
  'threshold-image': single('threshold', '-threshold'),
  'emboss-image': single('emboss', '-embossed'),
  'edge-detection': single('edges', '-edges'),
  'photo-to-sketch': single('sketch', '-sketch'),
  'halftone-generator': single('halftone', '-halftone', { previewMax: 1200 }),
  'pixel-art-maker': pixelArt,
  'colorize-image': single('colorize', '-colorized'),
  'vignette-effect': single('vignette', '-vignette'),
  'film-grain': single('grain', '-grain'),
  'blur-image': single('blur', '-blurred'),
  'sharpen-image': single('sharpen', '-sharpened'),
  'gamma-correction': single('gamma', '-gamma'),
  'hue-shift': single('hue', '-hue-shifted'),
  'solarize-image': single('solarize', '-solarized'),
};
