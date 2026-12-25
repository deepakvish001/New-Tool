/**
 * AI worker: runs models off the main thread so the page stays responsive and jobs can be cancelled
 * by terminating the worker. Only model files are downloaded; user input arrives by postMessage.
 */
const scope = self as any;

type Req = {
  id: number;
  op: 'pipeline' | 'faces';
  task?: string;
  model?: string;
  dtype?: any;
  device?: 'webgpu' | 'wasm';
  args?: any[];
  options?: any;
  stream?: boolean;
  images?: { data: Uint8ClampedArray; width: number; height: number }[];
  threshold?: number;
};

let libPromise: Promise<any> | null = null;
let noTokenizer = false;
const PHOTO_TASKS = ['background-removal', 'image-to-image', 'object-detection', 'image-classification', 'depth-estimation'];
/**
 * The model server limits how fast one address may ask for files. Wait and try again: the library
 * treats a refused settings file as missing, and the model then fails with a confusing error.
 */
async function fetchWithRetry(get: (u: any, i?: any) => Promise<Response>, url: any, init?: any): Promise<Response> {
  for (const wait of [2000, 6000, 15000]) {
    const res = await get(url, init);
    if (res.status !== 429 && res.status !== 503) return res;
    await new Promise((done) => setTimeout(done, wait));
  }
  return get(url, init);
}

function lib(): Promise<any> {
  libPromise ??= import('@huggingface/transformers').then((T) => {
    T.env.allowLocalModels = false;
    T.env.allowRemoteModels = true;
    // Photo models have no tokenizer, but the library asks the server for one on every run. Answer that
    // here, so a saved model also starts without a connection.
    const plainFetch = T.env.fetch;
    T.env.fetch = (url: any, init?: any) =>
      noTokenizer && String(url).endsWith('/tokenizer_config.json')
        ? Promise.resolve(new Response(null, { status: 404 }))
        : fetchWithRetry(plainFetch, url, init);
    return T;
  });
  libPromise.catch(() => (libPromise = null));
  return libPromise;
}

// ---------------------------------------------------------------------------
// Pipelines (at most two are kept in memory: enough for translation through English)
// ---------------------------------------------------------------------------
const pipes = new Map<string, Promise<any>>();

async function getPipe(r: Req) {
  const T = await lib();
  const key = [r.task, r.model, r.device, JSON.stringify(r.dtype)].join('|');
  const hit = pipes.get(key);
  if (hit) return hit;
  while (pipes.size >= 2) {
    const [oldKey, old] = pipes.entries().next().value as [string, Promise<any>];
    pipes.delete(oldKey);
    await old.then((p) => p.dispose?.()).catch(() => {});
  }
  noTokenizer = PHOTO_TASKS.includes(r.task ?? '');
  const files = new Map<string, { loaded: number; total: number }>();
  let last = 0;
  const p = T.pipeline(r.task, r.model, {
    dtype: r.dtype,
    device: r.device,
    progress_callback: (info: any) => {
      if (info.status !== 'progress' && info.status !== 'done') return;
      const f = files.get(info.file) ?? { loaded: 0, total: 0 };
      if (info.status === 'progress') {
        f.loaded = Number(info.loaded) || 0;
        f.total = Number(info.total) || f.total;
      } else f.loaded = f.total;
      files.set(info.file, f);
      const now = Date.now();
      if (now - last < 80 && info.status !== 'done') return;
      last = now;
      let loaded = 0;
      let total = 0;
      for (const v of files.values()) {
        loaded += v.loaded;
        total += v.total;
      }
      scope.postMessage({ id: r.id, type: 'download', model: r.model, loaded, total });
    },
  });
  pipes.set(key, p);
  p.catch(() => pipes.delete(key));
  return p;
}

function revive(T: any, v: any): any {
  if (v && typeof v === 'object' && v.kind === 'image')
    return new T.RawImage(v.data, v.width, v.height, 4);
  return v;
}

function flatten(T: any, v: any, transfer: Transferable[]): any {
  if (v === null || typeof v !== 'object') return typeof v === 'bigint' ? Number(v) : v;
  if (v instanceof T.RawImage) {
    const data = new Uint8ClampedArray(v.data);
    transfer.push(data.buffer);
    return { width: v.width, height: v.height, channels: v.channels, data };
  }
  if (v instanceof T.Tensor) {
    const data = new Float32Array(v.data);
    transfer.push(data.buffer);
    return { dims: [...v.dims], data };
  }
  if (ArrayBuffer.isView(v)) return v;
  if (Array.isArray(v)) return v.map((x) => flatten(T, x, transfer));
  const out: any = {};
  for (const [k, x] of Object.entries(v)) if (k !== 'predicted_depth' && typeof x !== 'function') out[k] = flatten(T, x, transfer);
  return out;
}

// ---------------------------------------------------------------------------
// YuNet face detector (MIT, 0.2 MB). Fixed 640 x 640 input, BGR 0-255, three strides.
// ---------------------------------------------------------------------------
const FACE_URL = 'https://huggingface.co/opencv/face_detection_yunet/resolve/main/face_detection_yunet_2023mar.onnx';
let faceSession: Promise<{ ort: any; session: any }> | null = null;

function faces(): Promise<{ ort: any; session: any }> {
  faceSession ??= (async () => {
    // Loading transformers first points the shared ONNX runtime at its matching WASM files.
    await lib();
    const ort: any = await import('onnxruntime-web/webgpu');
    let res: Response | undefined;
    let cache: Cache | null = null;
    try {
      cache = await caches.open('transformers-cache');
      res = await cache.match(FACE_URL);
    } catch {
      cache = null;
    }
    if (!res) {
      res = await fetchWithRetry((u, i) => fetch(u, i), FACE_URL);
      if (!res.ok) throw new Error(`Could not download the model (HTTP ${res.status}).`);
      if (cache) await cache.put(FACE_URL, res.clone()).catch(() => {});
    }
    const bytes = new Uint8Array(await res.arrayBuffer());
    const session = await ort.InferenceSession.create(bytes, { executionProviders: ['wasm'] });
    return { ort, session };
  })();
  faceSession.catch(() => (faceSession = null));
  return faceSession;
}

async function detectFaces(r: Req) {
  const { ort, session } = await faces();
  const S = 640;
  const thr = r.threshold ?? 0.6;
  const all: { score: number; x: number; y: number; w: number; h: number }[][] = [];
  for (const img of r.images ?? []) {
    const x = new Float32Array(3 * S * S);
    const w = Math.min(S, img.width);
    const hgt = Math.min(S, img.height);
    for (let row = 0; row < hgt; row++)
      for (let c = 0; c < w; c++) {
        const s = (row * img.width + c) * 4;
        const d = row * S + c;
        x[d] = img.data[s + 2];
        x[S * S + d] = img.data[s + 1];
        x[2 * S * S + d] = img.data[s];
      }
    const out = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, S, S]) });
    const list: (typeof all)[number] = [];
    for (const st of [8, 16, 32]) {
      const n = S / st;
      const cls = out['cls_' + st].data;
      const obj = out['obj_' + st].data;
      const box = out['bbox_' + st].data;
      for (let i = 0; i < n * n; i++) {
        const a = Math.min(1, Math.max(0, cls[i]));
        const b = Math.min(1, Math.max(0, obj[i]));
        const score = Math.sqrt(a * b);
        if (score < thr) continue;
        const bw = Math.exp(box[i * 4 + 2]) * st;
        const bh = Math.exp(box[i * 4 + 3]) * st;
        list.push({
          score,
          x: ((i % n) + box[i * 4]) * st - bw / 2,
          y: (Math.floor(i / n) + box[i * 4 + 1]) * st - bh / 2,
          w: bw,
          h: bh,
        });
      }
    }
    all.push(list);
  }
  return all;
}

// ---------------------------------------------------------------------------
scope.onmessage = async (e: MessageEvent<Req>) => {
  const r = e.data;
  try {
    const transfer: Transferable[] = [];
    let out: any;
    if (r.op === 'faces') {
      out = await detectFaces(r);
    } else {
      const T = await lib();
      const pipe = await getPipe(r);
      scope.postMessage({ id: r.id, type: 'ready' });
      const args = (r.args ?? []).map((a) => revive(T, a));
      const options = { ...r.options };
      if (r.stream) {
        const cb = (text: string) => scope.postMessage({ id: r.id, type: 'partial', text });
        options.streamer =
          r.task === 'automatic-speech-recognition'
            ? new T.WhisperTextStreamer(pipe.tokenizer, { callback_function: cb })
            : new T.TextStreamer(pipe.tokenizer, { skip_prompt: true, skip_special_tokens: true, callback_function: cb });
      }
      out = flatten(T, await pipe(...args, options), transfer);
    }
    scope.postMessage({ id: r.id, type: 'done', out }, transfer);
  } catch (err: any) {
    // Start clean next time: a model that loaded without one of its files would keep failing.
    const old = [...pipes.values()];
    pipes.clear();
    old.forEach((x) => void x.then((p) => p.dispose?.()).catch(() => {}));
    scope.postMessage({ id: r.id, type: 'error', message: String(err?.message ?? err) });
  }
};

export {};
