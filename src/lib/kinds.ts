/** Which file kinds (see FileKind) a file counts as. The first entry is the main one. */
export function kindOf(f: File): string[] {
  const n = f.name.toLowerCase();
  const t = f.type;
  const k: string[] = [];
  if (t === 'image/svg+xml' || n.endsWith('.svg')) k.push('svg', 'image');
  else if (t.startsWith('image/') || /\.(heic|heif|avif|webp|bmp|ico|tiff?)$/.test(n)) k.push('image');
  if (t === 'application/pdf' || n.endsWith('.pdf')) k.push('pdf');
  if (n.endsWith('.csv') || n.endsWith('.tsv') || t === 'text/csv') k.push('csv');
  if (n.endsWith('.json') || t === 'application/json') k.push('json');
  if (n.endsWith('.zip') || t.includes('zip')) k.push('zip');
  if (t.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac|aac|opus)$/.test(n)) k.push('audio');
  if (t.startsWith('video/') || /\.(mp4|webm|mov|mkv|avi)$/.test(n)) k.push('video');
  if (/\.(ttf|otf|woff2?)$/.test(n)) k.push('font');
  if (n.endsWith('.docx')) k.push('docx');
  if (/\.(xlsx|xls|ods)$/.test(n)) k.push('xlsx');
  if (/\.(rar|7z|tar|gz|tgz|bz2|xz|iso|cab|cpio)$/.test(n)) k.push('archive');
  if (n.endsWith('.epub')) k.splice(0, k.length, 'ebook');
  if (/\.(psd|psb)$/.test(n)) k.splice(0, k.length, 'psd');
  if (/\.(sqlite3?|db3?)$/.test(n)) k.push('database');
  if (n.endsWith('.vcf')) k.push('vcf');
  if (!k.length && (t.startsWith('text/') || /\.(txt|md|html?|css|js|ts|xml|ya?ml|log|sql|ini|env)$/.test(n))) k.push('text');
  k.push('any');
  return k;
}
