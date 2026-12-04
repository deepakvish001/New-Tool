import { regionTool } from './_a-regions';

export default regionTool({
  modes: ['blur', 'pixelate', 'black', 'color'],
  defaultMode: 'blur',
  strength: 60,
  suffix: '-redacted',
  intro: 'Drag on the image to cover faces, names, numbers or addresses. For passwords, IDs and card numbers use "Black box": blur can sometimes be reversed.',
});
