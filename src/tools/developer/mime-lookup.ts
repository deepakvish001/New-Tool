// MIME type lookup: extension <-> MIME, with file sniffing.
import type { ToolMount } from '../types';
import { h, stack, panel, input, setChildren, debounce, table, dropzone, notice, formatBytes, copyText, toast } from '../../lib/ui';
import { ensureStyles, chip, sniffBytes } from './_dev';

// [extensions, mime, description, category]
const DATA: [string, string, string, string][] = [
  ['html htm', 'text/html', 'HTML document', 'Text & web'],
  ['css', 'text/css', 'Cascading Style Sheets', 'Text & web'],
  ['js mjs cjs', 'text/javascript', 'JavaScript', 'Text & web'],
  ['json', 'application/json', 'JSON data', 'Text & web'],
  ['jsonld', 'application/ld+json', 'JSON-LD linked data', 'Text & web'],
  ['map', 'application/json', 'Source map', 'Text & web'],
  ['webmanifest', 'application/manifest+json', 'Web app manifest', 'Text & web'],
  ['xml', 'application/xml', 'XML document', 'Text & web'],
  ['xhtml', 'application/xhtml+xml', 'XHTML document', 'Text & web'],
  ['rss', 'application/rss+xml', 'RSS feed', 'Text & web'],
  ['atom', 'application/atom+xml', 'Atom feed', 'Text & web'],
  ['txt text log', 'text/plain', 'Plain text', 'Text & web'],
  ['csv', 'text/csv', 'Comma-separated values', 'Text & web'],
  ['tsv', 'text/tab-separated-values', 'Tab-separated values', 'Text & web'],
  ['md markdown', 'text/markdown', 'Markdown', 'Text & web'],
  ['ics', 'text/calendar', 'iCalendar event', 'Text & web'],
  ['vcf vcard', 'text/vcard', 'vCard contact', 'Text & web'],
  ['yaml yml', 'application/yaml', 'YAML', 'Text & web'],
  ['toml', 'application/toml', 'TOML', 'Text & web'],
  ['wasm', 'application/wasm', 'WebAssembly module', 'Text & web'],
  ['ts mts', 'video/mp2t', 'MPEG transport stream (also TypeScript source, served as text/plain)', 'Video'],
  ['tsx jsx', 'text/plain', 'TypeScript / JSX source (no official type)', 'Text & web'],
  ['sh', 'application/x-sh', 'Shell script', 'Text & web'],
  ['php', 'application/x-httpd-php', 'PHP source', 'Text & web'],
  ['py', 'text/x-python', 'Python source', 'Text & web'],
  ['sql', 'application/sql', 'SQL', 'Text & web'],
  ['graphql gql', 'application/graphql', 'GraphQL query', 'Text & web'],
  ['rtf', 'application/rtf', 'Rich Text Format', 'Documents'],
  ['pdf', 'application/pdf', 'PDF document', 'Documents'],
  ['doc', 'application/msword', 'Microsoft Word 97-2003', 'Documents'],
  ['docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'Microsoft Word', 'Documents'],
  ['xls', 'application/vnd.ms-excel', 'Microsoft Excel 97-2003', 'Documents'],
  ['xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Microsoft Excel', 'Documents'],
  ['xlsm', 'application/vnd.ms-excel.sheet.macroEnabled.12', 'Excel macro-enabled workbook', 'Documents'],
  ['ppt', 'application/vnd.ms-powerpoint', 'Microsoft PowerPoint 97-2003', 'Documents'],
  ['pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'Microsoft PowerPoint', 'Documents'],
  ['odt', 'application/vnd.oasis.opendocument.text', 'OpenDocument text', 'Documents'],
  ['ods', 'application/vnd.oasis.opendocument.spreadsheet', 'OpenDocument spreadsheet', 'Documents'],
  ['odp', 'application/vnd.oasis.opendocument.presentation', 'OpenDocument presentation', 'Documents'],
  ['epub', 'application/epub+zip', 'EPUB e-book', 'Documents'],
  ['mobi', 'application/x-mobipocket-ebook', 'Mobipocket e-book', 'Documents'],
  ['azw', 'application/vnd.amazon.ebook', 'Kindle e-book', 'Documents'],
  ['pages', 'application/vnd.apple.pages', 'Apple Pages', 'Documents'],
  ['numbers', 'application/vnd.apple.numbers', 'Apple Numbers', 'Documents'],
  ['key', 'application/vnd.apple.keynote', 'Apple Keynote', 'Documents'],
  ['png', 'image/png', 'PNG image', 'Images'],
  ['jpg jpeg jfif pjpeg', 'image/jpeg', 'JPEG image', 'Images'],
  ['gif', 'image/gif', 'GIF image', 'Images'],
  ['webp', 'image/webp', 'WebP image', 'Images'],
  ['avif', 'image/avif', 'AVIF image', 'Images'],
  ['heic', 'image/heic', 'HEIC image (iPhone photos)', 'Images'],
  ['heif', 'image/heif', 'HEIF image', 'Images'],
  ['jxl', 'image/jxl', 'JPEG XL image', 'Images'],
  ['svg svgz', 'image/svg+xml', 'SVG vector image', 'Images'],
  ['ico', 'image/vnd.microsoft.icon', 'Icon (favicon); image/x-icon is also common', 'Images'],
  ['bmp', 'image/bmp', 'Bitmap image', 'Images'],
  ['tif tiff', 'image/tiff', 'TIFF image', 'Images'],
  ['psd', 'image/vnd.adobe.photoshop', 'Photoshop document', 'Images'],
  ['raw cr2 nef arw dng', 'image/x-dcraw', 'Camera RAW (vendor-specific types exist)', 'Images'],
  ['apng', 'image/apng', 'Animated PNG', 'Images'],
  ['mp3', 'audio/mpeg', 'MP3 audio', 'Audio'],
  ['wav', 'audio/wav', 'WAV audio', 'Audio'],
  ['ogg oga', 'audio/ogg', 'Ogg audio', 'Audio'],
  ['opus', 'audio/opus', 'Opus audio', 'Audio'],
  ['flac', 'audio/flac', 'FLAC audio', 'Audio'],
  ['aac', 'audio/aac', 'AAC audio', 'Audio'],
  ['m4a', 'audio/mp4', 'MPEG-4 audio', 'Audio'],
  ['weba', 'audio/webm', 'WebM audio', 'Audio'],
  ['mid midi', 'audio/midi', 'MIDI', 'Audio'],
  ['aiff aif', 'audio/aiff', 'AIFF audio', 'Audio'],
  ['amr', 'audio/amr', 'AMR voice audio', 'Audio'],
  ['mp4 m4v', 'video/mp4', 'MP4 video', 'Video'],
  ['webm', 'video/webm', 'WebM video', 'Video'],
  ['ogv', 'video/ogg', 'Ogg video', 'Video'],
  ['mov qt', 'video/quicktime', 'QuickTime video', 'Video'],
  ['avi', 'video/x-msvideo', 'AVI video', 'Video'],
  ['mkv', 'video/x-matroska', 'Matroska video', 'Video'],
  ['wmv', 'video/x-ms-wmv', 'Windows Media video', 'Video'],
  ['flv', 'video/x-flv', 'Flash video', 'Video'],
  ['3gp', 'video/3gpp', '3GPP video', 'Video'],
  ['m3u8', 'application/vnd.apple.mpegurl', 'HLS playlist', 'Video'],
  ['mpd', 'application/dash+xml', 'MPEG-DASH manifest', 'Video'],
  ['mpeg mpg', 'video/mpeg', 'MPEG video', 'Video'],
  ['vtt', 'text/vtt', 'WebVTT subtitles', 'Video'],
  ['srt', 'application/x-subrip', 'SubRip subtitles', 'Video'],
  ['woff', 'font/woff', 'WOFF font', 'Fonts'],
  ['woff2', 'font/woff2', 'WOFF2 font', 'Fonts'],
  ['ttf', 'font/ttf', 'TrueType font', 'Fonts'],
  ['otf', 'font/otf', 'OpenType font', 'Fonts'],
  ['eot', 'application/vnd.ms-fontobject', 'Embedded OpenType font', 'Fonts'],
  ['zip', 'application/zip', 'ZIP archive', 'Archives'],
  ['gz gzip', 'application/gzip', 'Gzip archive', 'Archives'],
  ['tar', 'application/x-tar', 'Tape archive', 'Archives'],
  ['tgz', 'application/gzip', 'Gzipped tar archive', 'Archives'],
  ['bz2', 'application/x-bzip2', 'Bzip2 archive', 'Archives'],
  ['xz', 'application/x-xz', 'XZ archive', 'Archives'],
  ['7z', 'application/x-7z-compressed', '7-Zip archive', 'Archives'],
  ['rar', 'application/vnd.rar', 'RAR archive', 'Archives'],
  ['zst', 'application/zstd', 'Zstandard archive', 'Archives'],
  ['jar', 'application/java-archive', 'Java archive', 'Archives'],
  ['apk', 'application/vnd.android.package-archive', 'Android app package', 'Applications'],
  ['ipa', 'application/octet-stream', 'iOS app archive', 'Applications'],
  ['exe dll', 'application/vnd.microsoft.portable-executable', 'Windows executable / library', 'Applications'],
  ['msi', 'application/x-msi', 'Windows installer', 'Applications'],
  ['dmg', 'application/x-apple-diskimage', 'macOS disk image', 'Applications'],
  ['deb', 'application/vnd.debian.binary-package', 'Debian package', 'Applications'],
  ['rpm', 'application/x-rpm', 'RPM package', 'Applications'],
  ['iso', 'application/x-iso9660-image', 'ISO disk image', 'Applications'],
  ['bin', 'application/octet-stream', 'Generic binary data', 'Applications'],
  ['sqlite db', 'application/vnd.sqlite3', 'SQLite database', 'Data'],
  ['parquet', 'application/vnd.apache.parquet', 'Apache Parquet', 'Data'],
  ['avro', 'application/avro', 'Apache Avro', 'Data'],
  ['ndjson jsonl', 'application/x-ndjson', 'Newline-delimited JSON', 'Data'],
  ['geojson', 'application/geo+json', 'GeoJSON', 'Data'],
  ['kml', 'application/vnd.google-earth.kml+xml', 'Google Earth KML', 'Data'],
  ['kmz', 'application/vnd.google-earth.kmz', 'Google Earth KMZ', 'Data'],
  ['gpx', 'application/gpx+xml', 'GPS exchange format', 'Data'],
  ['pem crt cer', 'application/x-x509-ca-cert', 'X.509 certificate', 'Data'],
  ['p12 pfx', 'application/x-pkcs12', 'PKCS#12 key store', 'Data'],
  ['gltf', 'model/gltf+json', 'glTF 3D model', '3D'],
  ['glb', 'model/gltf-binary', 'glTF binary 3D model', '3D'],
  ['obj', 'model/obj', 'Wavefront OBJ', '3D'],
  ['stl', 'model/stl', 'STL 3D model', '3D'],
  ['usdz', 'model/vnd.usdz+zip', 'USDZ (AR Quick Look)', '3D'],
  ['eml', 'message/rfc822', 'Email message', 'Other'],
  ['torrent', 'application/x-bittorrent', 'BitTorrent file', 'Other'],
  ['swf', 'application/x-shockwave-flash', 'Flash (obsolete)', 'Other'],
];

const CATS = ['All', ...[...new Set(DATA.map((d) => d[3]))]];

const mount: ToolMount = (root, ctx) => {
  ensureStyles();
  let cat = 'All';
  const search = input({ placeholder: 'Type an extension (.webp), file name (photo.heic) or MIME type (application/json, image/*)', attrs: { type: 'search', 'aria-label': 'Search extension or MIME' } });
  const chips = h('div', { class: 'dv-flex' });
  const best = h('div');
  const list = h('div');
  const fileOut = h('div');
  const drop = dropzone({
    accept: '*',
    ctx,
    compact: true,
    label: 'Drop a file to detect its type',
    hint: 'Checked from the file contents (magic bytes) and its extension · Stays on your device',
    onFiles: async ([f]) => {
      const bytes = new Uint8Array(await f.slice(0, 4096).arrayBuffer());
      const sniff = sniffBytes(bytes);
      const ext = (/\.([^.]+)$/.exec(f.name)?.[1] ?? '').toLowerCase();
      const byExt = DATA.find((d) => d[0].split(' ').includes(ext));
      const mismatch = sniff && byExt && sniff.mime !== byExt[1] && !(sniff.mime === 'application/zip' && /zip|officedocument|epub|java|android/.test(byExt[1]));
      setChildren(
        fileOut,
        table(['', ''], [
          ['File', `${f.name} (${formatBytes(f.size)})`],
          ['Browser-reported type', f.type || '(none)'],
          ['From extension', byExt ? `${byExt[1]} — ${byExt[2]}` : ext ? 'Unknown extension' : 'No extension'],
          ['From contents', sniff ? `${sniff.mime} — ${sniff.label}` : 'Not recognised'],
        ]),
        mismatch ? notice(`The extension says ${byExt![1]} but the contents look like ${sniff!.mime}. The file may be misnamed.`, 'warn') : null,
      );
    },
  });
  function renderChips() {
    setChildren(chips, CATS.map((c) => chip(c, c === cat, () => { cat = c; renderChips(); render(); })));
  }
  function render() {
    let q = search.value.trim().toLowerCase();
    if (q.includes('.') && !q.includes('/')) q = q.slice(q.lastIndexOf('.') + 1);
    const wildcard = /^([a-z]+)\/\*$/.exec(q);
    const rows = DATA.filter((d) => {
      if (cat !== 'All' && d[3] !== cat) return false;
      if (!q) return true;
      if (wildcard) return d[1].startsWith(wildcard[1] + '/');
      return d[0].split(' ').some((e) => e.startsWith(q)) || d[1].includes(q) || d[2].toLowerCase().includes(q);
    });
    const exact = q ? DATA.find((d) => d[0].split(' ').includes(q) || d[1] === q) : null;
    setChildren(
      best,
      exact
        ? h(
            'div',
            { class: 'dv-card', style: 'margin-bottom:12px' },
            h('div', { class: 'dv-hero', style: 'font-size:clamp(18px,3vw,26px);cursor:pointer', title: 'Copy', onClick: async () => { await copyText(exact[0].split(' ').includes(q) ? exact[1] : '.' + exact[0].split(' ')[0]); toast('Copied'); } }, exact[0].split(' ').includes(q) ? exact[1] : '.' + exact[0].split(' ').join(', .')),
            h('p', null, `${exact[2]} · ${exact[0].split(' ').includes(q) ? `.${q}` : exact[1]}`),
          )
        : null,
    );
    setChildren(list, rows.length ? table(['Extension(s)', 'MIME type', 'Description'], rows.map((d) => [h('code', null, d[0].split(' ').map((e) => '.' + e).join(' ')), h('code', { style: 'cursor:pointer', title: 'Copy', onClick: async () => { await copyText(d[1]); toast('Copied'); } }, d[1]), d[2]])) : h('div', { class: 'tk-hint' }, 'Nothing found. Unknown files are usually served as application/octet-stream.'));
  }
  search.addEventListener('input', debounce(render, 60));
  root.append(stack(panel('Look up', search, h('div', { style: 'margin-top:12px' }, chips)), best, panel(`Types`, list), panel('Detect a file', drop, h('div', { style: 'margin-top:10px' }, fileOut))));
  renderChips();
  render();
};

export default mount;
