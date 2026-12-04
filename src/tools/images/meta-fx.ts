import { defineTools } from '../define';

// Image effects, filters and generators (group images-b).
export default defineTools('images', [
  {
    slug: 'grayscale-image',
    name: 'Grayscale Image',
    description: 'Turn photos black and white with adjustable intensity. Works on many images at once.',
    icon: 'contrast',
    accepts: ['image'],
    keywords: ['black and white', 'b&w', 'monochrome', 'desaturate'],
  },
]);
