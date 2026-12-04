import { effectStudio } from './_fx-studio';
import { FILTER_PRESETS, grade, fineTune } from './_fx-filters';
import type { EffectDef } from './_fx-effects';

const items: EffectDef[] = FILTER_PRESETS.map((p) => ({
  id: p.id,
  name: p.name,
  options: [],
  apply: (c, _o, s) => grade(c, p.grade, s),
}));

export default effectStudio({
  items,
  defaultId: 'vintage',
  galleryTitle: `Filters (${items.length})`,
  strength: true,
  extraTitle: 'Fine-tune',
  extraOptions: [
    { key: 'brightness', label: 'Brightness', type: 'range', min: -50, max: 50, default: 0 },
    { key: 'contrast', label: 'Contrast', type: 'range', min: -50, max: 50, default: 0 },
    { key: 'saturation', label: 'Saturation', type: 'range', min: -100, max: 100, default: 0 },
    { key: 'warmth', label: 'Warmth', type: 'range', min: -50, max: 50, default: 0 },
    { key: 'vignette', label: 'Vignette', type: 'range', min: 0, max: 100, default: 0 },
    { key: 'grain', label: 'Grain', type: 'range', min: 0, max: 100, default: 0 },
  ],
  post: (c, o, s) => fineTune(c, o, s),
  suffix: (id) => `-${id}`,
  previewMax: 1400,
});
