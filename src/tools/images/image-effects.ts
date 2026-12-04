import { effectStudio } from './_fx-studio';
import { EFFECTS } from './_fx-effects';

export default effectStudio({
  items: EFFECTS,
  defaultId: 'duotone',
  galleryTitle: `Effects (${EFFECTS.length})`,
  strength: true,
  suffix: (id) => `-${id}`,
  previewMax: 1400,
});
