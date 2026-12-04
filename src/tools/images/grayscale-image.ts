import { imageTool } from '../../lib/factories';
import { EFFECT_MAP, runEffect } from './_fx-effects';

export default imageTool({
  options: EFFECT_MAP.grayscale.options,
  process: (src, o, info) => runEffect('grayscale', src, o, src.width / Math.max(1, info.width)),
  suffix: '-grayscale',
  compare: true,
  previewMax: 1600,
});
