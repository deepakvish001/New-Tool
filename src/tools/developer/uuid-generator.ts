import { generatorTool } from '../../lib/factories';

function uuid7(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  const ts = BigInt(Date.now());
  for (let i = 0; i < 6; i++) b[i] = Number((ts >> BigInt(8 * (5 - i))) & 0xffn);
  b[6] = (b[6] & 0x0f) | 0x70;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hx = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${hx.slice(0, 8)}-${hx.slice(8, 12)}-${hx.slice(12, 16)}-${hx.slice(16, 20)}-${hx.slice(20)}`;
}

export default generatorTool({
  options: [
    { key: 'version', label: 'Version', type: 'segmented', options: [{ value: 'v4', label: 'v4 (random)' }, { value: 'v7', label: 'v7 (time-ordered)' }], default: 'v4' },
    { key: 'count', label: 'How many', type: 'number', default: 10, min: 1, max: 10000 },
    { key: 'upper', label: 'Uppercase', type: 'checkbox' },
    { key: 'hyphens', label: 'Hyphens', type: 'checkbox', default: true },
    { key: 'braces', label: 'Wrap in {braces}', type: 'checkbox' },
  ],
  regenerate: true,
  mono: true,
  filename: 'uuids.txt',
  generate: (o) => {
    const n = Math.min(10000, Math.max(1, Math.floor(o.count) || 1));
    const out: string[] = [];
    for (let i = 0; i < n; i++) {
      let u = o.version === 'v7' ? uuid7() : crypto.randomUUID();
      if (!o.hyphens) u = u.replace(/-/g, '');
      if (o.upper) u = u.toUpperCase();
      if (o.braces) u = `{${u}}`;
      out.push(u);
    }
    return out.join('\n');
  },
});
