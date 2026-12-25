// The conversions run here: a worker encodes at once, a page only when it finds idle time.
import { convert } from './engine.js';
const pictures = new Map();
onmessage = async ({ data: { call, id, op, img, settings } }) => {
  try {
    let out = null;
    if (op === 'load') pictures.set(id, img);
    if (op === 'drop') {
      pictures.get(id)?.close();
      pictures.delete(id);
    }
    if (op === 'convert') out = await convert(pictures.get(id), settings);
    if (op === 'once') out = await convert(img, settings);
    postMessage({ call, out });
  } catch (e) {
    postMessage({ call, error: String(e?.message ?? e) });
  }
};
