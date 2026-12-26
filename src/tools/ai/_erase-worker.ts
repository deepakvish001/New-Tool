/**
 * Worker of the object remover. Fills the marked part of one cut-out, with the MI-GAN model or with
 * the built-in texture fill. The model comes from huggingface.co once and is kept in the browser.
 */
import { distance, enlarge, match, patchFill, shrink, spread } from './_erase-fill';

const scope = self as any;
const MODEL_URL = 'https://huggingface.co/andraniksargsyan/migan/resolve/main/migan_pipeline_v2.onnx';
const MODEL_BYTES = 28079181;
/** The model draws 512 x 512 pixels at a time. The built-in fill works on a smaller copy to stay quick. */
const AI_SIDE = 512;
const PATCH_SIDE = 288;

export interface FillRequest {
  id: number;
  rgba: Uint8ClampedArray;
  /** 1 where the visitor painted. */
  mask: Uint8Array;
  w: number;
  h: number;
  /** Extra pixels around the painted part, with a soft edge. */
  margin: number;
  ai: boolean;
}

let session: Promise<{ ort: any; s: any }> | null = null;
let current = 0;
const say = (m: any) => scope.postMessage({ id: current, ...m });

async function download(): Promise<Uint8Array> {
  let cache: Cache | null = null;
  try {
    cache = await caches.open('transformers-cache');
    const hit = await cache.match(MODEL_URL);
    if (hit) {
      const saved = new Uint8Array(await hit.arrayBuffer());
      if (saved.length === MODEL_BYTES) return saved;
    }
  } catch {
    cache = null;
  }
  let res = await fetch(MODEL_URL);
  for (const wait of [2000, 6000, 15000]) {
    if (res.status !== 429 && res.status !== 503) break;
    await new Promise((done) => setTimeout(done, wait));
    res = await fetch(MODEL_URL);
  }
  if (!res.ok || !res.body) throw new Error(`download HTTP ${res.status}`);
  const total = Number(res.headers.get('content-length')) || MODEL_BYTES;
  const parts: Uint8Array[] = [];
  let loaded = 0;
  const reader = res.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    loaded += value.length;
    say({ type: 'download', loaded, total });
  }
  const bytes = new Uint8Array(loaded);
  let at = 0;
  for (const p of parts) {
    bytes.set(p, at);
    at += p.length;
  }
  if (cache) await cache.put(MODEL_URL, new Response(bytes, { headers: { 'content-type': 'application/octet-stream' } })).catch(() => {});
  return bytes;
}

function model() {
  session ??= (async () => {
    const bytes = await download();
    say({ type: 'step', text: 'start' });
    // Loading transformers first points the shared ONNX runtime at its matching WASM files.
    await import('@huggingface/transformers');
    const ort: any = await import('onnxruntime-web/webgpu');
    return { ort, s: await ort.InferenceSession.create(bytes, { executionProviders: ['wasm'] }) };
  })();
  session.catch(() => (session = null));
  return session;
}

async function fill(r: FillRequest): Promise<Uint8ClampedArray> {
  const { w, h, mask } = r;
  const out = distance(mask, w, h, false);
  const hole = new Uint8Array(w * h);
  let holes = 0;
  for (let i = 0; i < hole.length; i++)
    if (out[i] <= r.margin) {
      hole[i] = 1;
      holes++;
    }
  if (holes === hole.length) throw new Error('nothing left');

  const side = r.ai ? AI_SIDE : PATCH_SIDE;
  const k = Math.min(1, side / Math.max(w, h));
  const sw = Math.max(1, Math.round(w * k));
  const sh = Math.max(1, Math.round(h * k));
  const small = shrink(r.rgba, hole, w, h, sw, sh);
  if (!small.hole.includes(0)) throw new Error('nothing left');

  if (r.ai) {
    const { ort, s } = await model();
    say({ type: 'step', text: 'work' });
    // The model file softens the edge with what lies under the mask, so put the border colours there.
    spread(small.pic, small.hole);
    const n = sw * sh;
    const image = new Uint8Array(n * 3);
    const keep = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      keep[i] = small.hole[i] ? 0 : 255; // the model reads 255 as "keep" and 0 as "fill"
      for (let c = 0; c < 3; c++) image[c * n + i] = small.pic.px[i * 3 + c] + 0.5;
    }
    const res = await s.run({ image: new ort.Tensor('uint8', image, [1, 3, sh, sw]), mask: new ort.Tensor('uint8', keep, [1, 1, sh, sw]) });
    const d = res[s.outputNames[0]].data;
    for (let i = 0; i < n; i++) if (small.hole[i]) for (let c = 0; c < 3; c++) small.pic.px[i * 3 + c] = d[c * n + i];
  } else {
    say({ type: 'step', text: 'work' });
    patchFill(small.pic, small.hole, (f) => say({ type: 'part', done: f * 0.9 }));
  }

  const full = r.rgba.slice() as Uint8ClampedArray;
  const grain = k < 0.95 ? match(small.pic, small.hole, 6) : null;
  enlarge(small.pic, grain, full, hole, w, h);
  // Soft edge: over the outer half of the margin the new pixels fade into the old ones.
  const soft = r.margin / 2;
  for (let i = 0; i < hole.length; i++) {
    if (!hole[i] || out[i] <= soft) continue;
    const a = 1 - (out[i] - soft) / (r.margin - soft + 1);
    for (let c = 0; c < 3; c++) full[i * 4 + c] = full[i * 4 + c] * a + r.rgba[i * 4 + c] * (1 - a);
  }
  return full;
}

scope.onmessage = async (e: MessageEvent<FillRequest>) => {
  const r = e.data;
  current = r.id;
  try {
    const rgba = await fill(r);
    scope.postMessage({ id: r.id, type: 'done', rgba }, [rgba.buffer]);
  } catch (err: any) {
    scope.postMessage({ id: r.id, type: 'error', message: String(err?.message ?? err) });
  }
};

export {};
