import { regionTool } from './_a-regions';

export default regionTool({
  modes: ['pixelate'],
  defaultMode: 'pixelate',
  whole: true,
  strength: 40,
  suffix: '-pixelated',
  intro: 'Drag on the image to pixelate an area, or tick "Apply to the whole image". Strength sets the block size.',
});
