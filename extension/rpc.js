/** A worker that answers one message with one message. */
export function helper(url) {
  let worker;
  let id = 0;
  let calls = new Map();
  const start = () => {
    worker = new Worker(url, { type: 'module' });
    worker.onmessage = ({ data }) => {
      const c = calls.get(data.call);
      calls.delete(data.call);
      if (!c) return;
      if (data.error) c.reject(new Error(data.error));
      else c.resolve(data.out);
    };
    // The worker itself broke (out of memory, or a file missing): nobody would answer any more.
    worker.onerror = () => stop('worker');
  };
  const stop = (why) => {
    worker?.terminate();
    worker = null;
    const open = calls;
    calls = new Map();
    open.forEach((c) => c.reject(new Error(why)));
  };
  const ask = (message, give = []) =>
    new Promise((resolve, reject) => {
      if (!worker) start();
      calls.set(++id, { resolve, reject });
      worker.postMessage({ call: id, ...message }, give);
    });
  return { ask, stop };
}
/** The worker's side: `ops` holds one function for each message. */
export function answer(ops) {
  onmessage = async ({ data }) => {
    try {
      postMessage({ call: data.call, out: (await ops[data.op](data)) ?? null });
    } catch (e) {
      postMessage({ call: data.call, error: String(e?.message ?? e) || 'error' });
    }
  };
}
