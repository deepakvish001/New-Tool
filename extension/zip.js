/** Puts finished files in one ZIP. They are packed already, so they are only stored. */
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
const crc = (b) => {
  let c = ~0;
  for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8);
  return ~c >>> 0;
};
export async function zip(files) {
  const d = new Date();
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const body = [];
  const index = [];
  let at = 0;
  const head = (sig, more) => {
    const v = new DataView(new ArrayBuffer(more));
    v.setUint32(0, sig, true);
    return v;
  };
  for (const { name, blob } of files) {
    const n = new TextEncoder().encode(name);
    const sum = crc(new Uint8Array(await blob.arrayBuffer()));
    const common = (v, o) => {
      v.setUint16(o, 20, true); // needs version 2.0
      v.setUint16(o + 2, 0x800, true); // names are UTF-8
      v.setUint16(o + 6, time, true);
      v.setUint16(o + 8, date, true);
      v.setUint32(o + 10, sum, true);
      v.setUint32(o + 14, blob.size, true);
      v.setUint32(o + 18, blob.size, true);
      v.setUint16(o + 22, n.length, true);
      return v;
    };
    body.push(common(head(0x04034b50, 30), 4), n, blob);
    const c = common(head(0x02014b50, 46), 6);
    c.setUint16(4, 20, true);
    c.setUint32(42, at, true);
    index.push(c, n);
    at += 30 + n.length + blob.size;
  }
  const size = index.reduce((s, p) => s + (p.byteLength ?? p.length), 0);
  const end = head(0x06054b50, 22);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, at, true);
  return new Blob([...body, ...index, end], { type: 'application/zip' });
}
