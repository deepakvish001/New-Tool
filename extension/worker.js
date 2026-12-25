// The picture conversions run here: a worker encodes at once, a page only when it finds idle time.
import { convert } from './engine.js';
import { answer } from './rpc.js';
const pictures = new Map();
answer({
  load: ({ id, img }) => void pictures.set(id, img),
  drop({ id }) {
    pictures.get(id)?.close();
    pictures.delete(id);
  },
  convert: ({ id, settings }) => convert(pictures.get(id), settings),
  async once({ img, settings }) {
    const out = await convert(img, settings);
    img.close();
    return out;
  },
});
