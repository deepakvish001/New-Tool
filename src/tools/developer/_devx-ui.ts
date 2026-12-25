// Small shared helpers for the "devx" tools.
import { h, panel, codeBlock, copyButton, downloadButton } from '../../lib/ui';

/** Browsers drop the leading dot, or add .txt to a name without an extension. */
export const saveAs = (name: string) => h('p', { class: 'tk-hint', style: 'margin:0' }, `The file must be called exactly ${name}. Browsers may change that name when saving, so rename the download if needed.`);

/** Extra file shown under a generator's main output, with its own copy/download buttons. */
export function filePanel(name: string, text: string, note?: string): HTMLElement {
  return panel(
    { title: name, actions: [copyButton(() => text), downloadButton('Download', () => text, name, 'application/octet-stream')] },
    note ? h('p', { class: 'tk-hint', style: 'margin:0' }, note) : null,
    name[0] === '.' ? saveAs(name) : null,
    codeBlock(text),
  );
}

export const lines = (s: unknown) =>
  String(s ?? '')
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);

export const list = (s: unknown) =>
  String(s ?? '')
    .split(/[\n,]/)
    .map((x) => x.trim())
    .filter(Boolean);

export function parseJson(text: string, what = 'JSON'): any {
  if (!text.trim()) throw new Error(`Paste some ${what} first.`);
  try {
    return JSON.parse(text);
  } catch (e: any) {
    const msg = String(e?.message ?? e);
    const pos = /position (\d+)/.exec(msg);
    const at = pos ? Number(pos[1]) : NaN;
    if (Number.isFinite(at) && !/line \d+/.test(msg)) {
      const before = text.slice(0, at).split('\n');
      throw new Error(`Invalid ${what}: ${msg.replace(/^JSON\.parse: /, '')} (line ${before.length}, column ${before[before.length - 1].length + 1})`);
    }
    throw new Error(`Invalid ${what}: ${msg.replace(/^JSON\.parse: /, '')}`);
  }
}

export const port = (v: unknown, label = 'Port') => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 65535) throw new Error(`${label} must be a whole number from 1 to 65535.`);
  return n;
};

export const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

export function fromHex(s: string): Uint8Array {
  const c = s.replace(/0x/gi, '').replace(/[\s:,-]/g, '');
  if (c.length % 2) throw new Error('Hex input needs an even number of digits.');
  if (/[^0-9a-f]/i.test(c)) throw new Error('Hex input may only contain 0-9 and A-F.');
  const out = new Uint8Array(c.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(c.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function utf8(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error('The decoded bytes are not valid UTF-8 text. Switch the bytes format to Hex to see them.');
  }
}
