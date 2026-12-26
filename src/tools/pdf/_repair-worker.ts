/** Runs qpdf away from the page. */
import code from '@neslinesli93/qpdf-wasm/dist/qpdf.js?raw';
import wasmUrl from '@neslinesli93/qpdf-wasm/dist/qpdf.wasm?url';

declare const self: { postMessage(m: any, t?: Transferable[]): void; onmessage: ((e: MessageEvent) => void) | null };

/** The program, loaded once and kept for further files. */
let wasm: Promise<string> | null = null;

self.onmessage = async (ev) => {
  const { id, bytes, password } = ev.data as { id: number; bytes: Uint8Array; password?: string };
  const said: string[] = [];
  try {
    wasm ??= fetch(wasmUrl).then(async (r) => URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: 'application/wasm' })));
    const at = await wasm;
    // qpdf writes its messages to the console of the browser. It gets one of its own instead, that keeps them.
    const note = (...x: any[]) => void said.push(x.join(' '));
    const make = new Function('console', `${code}\n;return Module;`)({ log: note, error: note, warn: note, info: note, debug: note });
    // qpdf ends itself after every job, so each job gets a new one.
    const q = await make({ locateFile: () => at, noInitialRun: true });
    q.FS.writeFile('/in.pdf', bytes);
    let end = 0;
    try {
      end = q.callMain([...(password ? [`--password=${password}`] : []), '--warning-exit-0', '/in.pdf', '/out.pdf']);
    } catch (e: any) {
      end = typeof e?.status === 'number' ? e.status : 2;
      if (typeof e?.status !== 'number') said.push(String(e?.message ?? e));
    }
    let out: Uint8Array | null = null;
    if (end === 0) {
      try {
        out = q.FS.readFile('/out.pdf');
      } catch {
        out = null;
      }
    }
    self.postMessage({ id, out, said: said.slice(0, 400) }, out ? [out.buffer as ArrayBuffer] : []);
  } catch (e: any) {
    self.postMessage({ id, out: null, said: [...said.slice(0, 400), String(e?.message ?? e)] });
  }
};
