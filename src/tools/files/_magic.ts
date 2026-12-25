/** File type detection by magic bytes (content), not by file name. 80+ formats. */

export interface FileType {
  name: string;
  ext: string;
  mime: string;
  category: 'Image' | 'Audio' | 'Video' | 'Archive' | 'Document' | 'Font' | 'Executable' | 'Data' | 'Text' | 'Other';
  /** Other extensions that are fine for this type. */
  alt?: string[];
}

type Sig = { at: number; hex: string } | { at: number; text: string };
interface Rule extends FileType {
  sigs: Sig[];
  /** Extra check on the head bytes. */
  test?: (b: Uint8Array, s: string) => boolean;
}

/** Bytes needed at most for detection. */
export const SNIFF_BYTES = 0x9006 + 8;

const T = (name: string, ext: string, mime: string, category: FileType['category'], sigs: Sig[], extra: Partial<Rule> = {}): Rule => ({ name, ext, mime, category, sigs, ...extra });
const hx = (at: number, hex: string): Sig => ({ at, hex: hex.replace(/\s/g, '').toLowerCase() });
const tx = (at: number, text: string): Sig => ({ at, text });

const ftyp = (brands: string[]) => (_b: Uint8Array, s: string) => s.slice(4, 8) === 'ftyp' && brands.some((x) => s.slice(8, 12) === x || s.slice(16, 64).includes(x));

const RULES: Rule[] = [
  // --- Images
  T('JPEG image', 'jpg', 'image/jpeg', 'Image', [hx(0, 'ffd8ff')], { alt: ['jpeg', 'jpe', 'jfif'] }),
  T('PNG image', 'png', 'image/png', 'Image', [hx(0, '89504e470d0a1a0a')], { test: (_b, s) => !s.includes('acTL') }),
  T('Animated PNG (APNG)', 'png', 'image/apng', 'Image', [hx(0, '89504e470d0a1a0a')], { alt: ['apng'] }),
  T('GIF image', 'gif', 'image/gif', 'Image', [tx(0, 'GIF87a')]),
  T('GIF image', 'gif', 'image/gif', 'Image', [tx(0, 'GIF89a')]),
  T('WebP image', 'webp', 'image/webp', 'Image', [tx(0, 'RIFF'), tx(8, 'WEBP')]),
  T('AVIF image', 'avif', 'image/avif', 'Image', [], { test: ftyp(['avif', 'avis']) }),
  T('HEIC image', 'heic', 'image/heic', 'Image', [], { test: ftyp(['heic', 'heix', 'hevc', 'heim', 'heis', 'mif1', 'msf1']), alt: ['heif'] }),
  T('JPEG XL image', 'jxl', 'image/jxl', 'Image', [hx(0, 'ff0a')]),
  T('JPEG XL image', 'jxl', 'image/jxl', 'Image', [hx(0, '0000000c4a584c200d0a870a')]),
  T('JPEG 2000 image', 'jp2', 'image/jp2', 'Image', [hx(0, '0000000c6a5020200d0a870a')], { alt: ['j2k', 'jpf'] }),
  T('Canon RAW (CR2)', 'cr2', 'image/x-canon-cr2', 'Image', [hx(0, '49492a00'), tx(8, 'CR')]),
  T('Canon RAW (CR3)', 'cr3', 'image/x-canon-cr3', 'Image', [], { test: ftyp(['crx ']) }),
  T('Fujifilm RAW (RAF)', 'raf', 'image/x-fuji-raf', 'Image', [tx(0, 'FUJIFILMCCD-RAW')]),
  T('Olympus RAW (ORF)', 'orf', 'image/x-olympus-orf', 'Image', [hx(0, '49495243')]),
  T('TIFF image (or camera RAW)', 'tif', 'image/tiff', 'Image', [hx(0, '49492a00')], { alt: ['tiff', 'dng', 'nef', 'arw', 'rw2', 'pef', 'srw'] }),
  T('TIFF image (or camera RAW)', 'tif', 'image/tiff', 'Image', [hx(0, '4d4d002a')], { alt: ['tiff', 'dng', 'nef', 'arw', 'pef'] }),
  T('BigTIFF image', 'tif', 'image/tiff', 'Image', [hx(0, '49492b00')], { alt: ['tiff', 'btf'] }),
  T('Windows icon', 'ico', 'image/x-icon', 'Image', [hx(0, '00000100')], { test: (b) => b[4] > 0 && b[5] === 0 }),
  T('Windows cursor', 'cur', 'image/x-icon', 'Image', [hx(0, '00000200')], { test: (b) => b[4] > 0 && b[5] === 0 }),
  T('Photoshop document', 'psd', 'image/vnd.adobe.photoshop', 'Image', [tx(0, '8BPS')], { alt: ['psb'] }),
  T('OpenEXR image', 'exr', 'image/x-exr', 'Image', [hx(0, '762f3101')]),
  T('DirectDraw texture', 'dds', 'image/vnd-ms.dds', 'Image', [tx(0, 'DDS ')]),
  T('QOI image', 'qoi', 'image/qoi', 'Image', [tx(0, 'qoif')]),
  T('Bitmap image', 'bmp', 'image/bmp', 'Image', [tx(0, 'BM')], { test: (b) => b.length > 30 && b[6] === 0 && b[7] === 0 && b[8] === 0 && b[9] === 0 && [12, 40, 52, 56, 64, 108, 124].includes(b[14]), alt: ['dib'] }),
  T('Krita / OpenRaster image', 'ora', 'image/openraster', 'Image', [hx(0, '504b0304')], { test: (_b, s) => s.includes('mimetypeimage/openraster') }),
  // --- Audio
  T('MP3 audio', 'mp3', 'audio/mpeg', 'Audio', [tx(0, 'ID3')]),
  T('MP3 audio', 'mp3', 'audio/mpeg', 'Audio', [], { test: (b) => b[0] === 0xff && (b[1] & 0xe6) === 0xe2 && (b[2] & 0xf0) !== 0xf0 }),
  T('AAC audio (ADTS)', 'aac', 'audio/aac', 'Audio', [], { test: (b) => b[0] === 0xff && (b[1] & 0xf6) === 0xf0 }),
  T('WAV audio', 'wav', 'audio/wav', 'Audio', [tx(0, 'RIFF'), tx(8, 'WAVE')]),
  T('FLAC audio', 'flac', 'audio/flac', 'Audio', [tx(0, 'fLaC')]),
  T('Opus audio', 'opus', 'audio/ogg; codecs=opus', 'Audio', [tx(0, 'OggS'), tx(28, 'OpusHead')], { alt: ['ogg'] }),
  T('Ogg Vorbis audio', 'ogg', 'audio/ogg', 'Audio', [tx(0, 'OggS'), tx(29, 'vorbis')], { alt: ['oga'] }),
  T('Ogg Theora video', 'ogv', 'video/ogg', 'Video', [tx(0, 'OggS'), tx(29, 'theora')]),
  T('Ogg media', 'ogg', 'application/ogg', 'Audio', [tx(0, 'OggS')], { alt: ['oga', 'ogv', 'opus'] }),
  T('MPEG-4 audio (M4A)', 'm4a', 'audio/mp4', 'Audio', [], { test: ftyp(['M4A ', 'M4B ', 'M4P ']), alt: ['m4b', 'm4p', 'aac'] }),
  T('AIFF audio', 'aiff', 'audio/aiff', 'Audio', [tx(0, 'FORM'), tx(8, 'AIFF')], { alt: ['aif', 'aifc'] }),
  T('MIDI audio', 'mid', 'audio/midi', 'Audio', [tx(0, 'MThd')], { alt: ['midi'] }),
  T('AMR audio', 'amr', 'audio/amr', 'Audio', [tx(0, '#!AMR')]),
  T('Monkey’s Audio', 'ape', 'audio/x-ape', 'Audio', [tx(0, 'MAC ')]),
  T('WavPack audio', 'wv', 'audio/x-wavpack', 'Audio', [tx(0, 'wvpk')]),
  // --- Video
  T('QuickTime video', 'mov', 'video/quicktime', 'Video', [], { test: ftyp(['qt  ']), alt: ['qt'] }),
  T('3GP video', '3gp', 'video/3gpp', 'Video', [], { test: ftyp(['3gp4', '3gp5', '3gp6', '3gg6', '3g2a']), alt: ['3g2'] }),
  T('MP4 video', 'mp4', 'video/mp4', 'Video', [], { test: (b, s) => s.slice(4, 8) === 'ftyp', alt: ['m4v', 'mp4v', 'f4v'] }),
  T('WebM video', 'webm', 'video/webm', 'Video', [hx(0, '1a45dfa3')], { test: (_b, s) => s.slice(0, 64).includes('webm') }),
  T('Matroska video', 'mkv', 'video/x-matroska', 'Video', [hx(0, '1a45dfa3')], { alt: ['mka', 'mks', 'mk3d'] }),
  T('AVI video', 'avi', 'video/x-msvideo', 'Video', [tx(0, 'RIFF'), tx(8, 'AVI ')]),
  T('Flash video', 'flv', 'video/x-flv', 'Video', [tx(0, 'FLV'), hx(3, '01')]),
  T('Windows Media (ASF/WMV/WMA)', 'wmv', 'video/x-ms-asf', 'Video', [hx(0, '3026b2758e66cf11a6d900aa0062ce6c')], { alt: ['asf', 'wma'] }),
  T('MPEG program stream', 'mpg', 'video/mpeg', 'Video', [hx(0, '000001ba')], { alt: ['mpeg', 'vob'] }),
  T('MPEG transport stream', 'ts', 'video/mp2t', 'Video', [hx(0, '47')], { test: (b) => b.length > 376 && b[188] === 0x47 && b[376] === 0x47, alt: ['m2ts', 'mts'] }),
  // --- Documents
  T('PDF document', 'pdf', 'application/pdf', 'Document', [tx(0, '%PDF-')]),
  T('Word document (DOCX)', 'docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'Document', [hx(0, '504b0304')], { test: (_b, s) => s.includes('[Content_Types].xml') && s.includes('word/'), alt: ['docm', 'dotx'] }),
  T('Excel workbook (XLSX)', 'xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Document', [hx(0, '504b0304')], { test: (_b, s) => s.includes('[Content_Types].xml') && s.includes('xl/'), alt: ['xlsm', 'xltx'] }),
  T('PowerPoint (PPTX)', 'pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'Document', [hx(0, '504b0304')], { test: (_b, s) => s.includes('[Content_Types].xml') && s.includes('ppt/'), alt: ['pptm', 'potx'] }),
  T('Visio drawing (VSDX)', 'vsdx', 'application/vnd.ms-visio.drawing', 'Document', [hx(0, '504b0304')], { test: (_b, s) => s.includes('[Content_Types].xml') && s.includes('visio/') }),
  T('EPUB e-book', 'epub', 'application/epub+zip', 'Document', [hx(0, '504b0304')], { test: (_b, s) => s.includes('mimetypeapplication/epub+zip') }),
  T('OpenDocument text', 'odt', 'application/vnd.oasis.opendocument.text', 'Document', [hx(0, '504b0304')], { test: (_b, s) => s.includes('mimetypeapplication/vnd.oasis.opendocument.text') }),
  T('OpenDocument spreadsheet', 'ods', 'application/vnd.oasis.opendocument.spreadsheet', 'Document', [hx(0, '504b0304')], { test: (_b, s) => s.includes('mimetypeapplication/vnd.oasis.opendocument.spreadsheet') }),
  T('OpenDocument presentation', 'odp', 'application/vnd.oasis.opendocument.presentation', 'Document', [hx(0, '504b0304')], { test: (_b, s) => s.includes('mimetypeapplication/vnd.oasis.opendocument.presentation') }),
  T('Microsoft Office 97–2003 / MSI (OLE2)', 'doc', 'application/x-ole-storage', 'Document', [hx(0, 'd0cf11e0a1b11ae1')], { alt: ['xls', 'ppt', 'msi', 'msg', 'vsd', 'pub'] }),
  T('Rich Text document', 'rtf', 'application/rtf', 'Document', [tx(0, '{\\rtf')]),
  T('PostScript document', 'ps', 'application/postscript', 'Document', [tx(0, '%!PS')], { alt: ['eps'] }),
  T('DjVu document', 'djvu', 'image/vnd.djvu', 'Document', [tx(0, 'AT&TFORM')], { alt: ['djv'] }),
  T('Mobipocket e-book', 'mobi', 'application/x-mobipocket-ebook', 'Document', [tx(60, 'BOOKMOBI')], { alt: ['azw', 'azw3'] }),
  // --- Archives (ZIP-based specialisations first)
  T('Java archive (JAR)', 'jar', 'application/java-archive', 'Archive', [hx(0, '504b0304')], { test: (_b, s) => s.includes('META-INF/') && !s.includes('AndroidManifest'), alt: ['war', 'ear'] }),
  T('Android app (APK)', 'apk', 'application/vnd.android.package-archive', 'Executable', [hx(0, '504b0304')], { test: (_b, s) => s.includes('AndroidManifest.xml') || s.includes('classes.dex'), alt: ['aab', 'xapk'] }),
  T('iOS app (IPA)', 'ipa', 'application/octet-stream', 'Executable', [hx(0, '504b0304')], { test: (_b, s) => s.includes('Payload/') }),
  T('Firefox add-on (XPI)', 'xpi', 'application/x-xpinstall', 'Archive', [hx(0, '504b0304')], { test: (_b, s) => s.includes('manifest.json') && s.includes('mozilla') }),
  T('Python wheel', 'whl', 'application/zip', 'Archive', [hx(0, '504b0304')], { test: (_b, s) => s.includes('.dist-info/') }),
  T('ZIP archive', 'zip', 'application/zip', 'Archive', [hx(0, '504b0304')], { alt: ['zipx', 'cbz', 'nupkg', 'vsix', 'kmz', '3mf', 'sketch', 'xps', 'oxps'] }),
  T('ZIP archive (empty)', 'zip', 'application/zip', 'Archive', [hx(0, '504b0506')]),
  T('ZIP archive (spanned)', 'zip', 'application/zip', 'Archive', [hx(0, '504b0708')]),
  T('RAR archive (v5)', 'rar', 'application/vnd.rar', 'Archive', [hx(0, '526172211a070100')]),
  T('RAR archive', 'rar', 'application/vnd.rar', 'Archive', [hx(0, '526172211a0700')], { alt: ['cbr'] }),
  T('7-Zip archive', '7z', 'application/x-7z-compressed', 'Archive', [hx(0, '377abcaf271c')]),
  T('Gzip compressed', 'gz', 'application/gzip', 'Archive', [hx(0, '1f8b')], { alt: ['tgz', 'gzip'] }),
  T('Bzip2 compressed', 'bz2', 'application/x-bzip2', 'Archive', [tx(0, 'BZh')], { test: (b) => b[3] >= 0x31 && b[3] <= 0x39, alt: ['tbz2'] }),
  T('XZ compressed', 'xz', 'application/x-xz', 'Archive', [hx(0, 'fd377a585a00')], { alt: ['txz'] }),
  T('Zstandard compressed', 'zst', 'application/zstd', 'Archive', [hx(0, '28b52ffd')]),
  T('LZ4 compressed', 'lz4', 'application/x-lz4', 'Archive', [hx(0, '04224d18')]),
  T('Unix compress (.Z)', 'z', 'application/x-compress', 'Archive', [hx(0, '1f9d')]),
  T('TAR archive', 'tar', 'application/x-tar', 'Archive', [tx(257, 'ustar')]),
  T('Microsoft Cabinet', 'cab', 'application/vnd.ms-cab-compressed', 'Archive', [tx(0, 'MSCF')]),
  T('Debian package', 'deb', 'application/vnd.debian.binary-package', 'Archive', [tx(0, '!<arch>\ndebian')]),
  T('Unix archive (ar)', 'a', 'application/x-archive', 'Archive', [tx(0, '!<arch>\n')], { alt: ['lib'] }),
  T('RPM package', 'rpm', 'application/x-rpm', 'Archive', [hx(0, 'edabeedb')]),
  T('ISO disc image', 'iso', 'application/x-iso9660-image', 'Archive', [], { test: (_b, s) => [0x8001, 0x8801, 0x9001].some((o) => s.slice(o, o + 5) === 'CD001') }),
  T('Chrome extension (CRX)', 'crx', 'application/x-chrome-extension', 'Archive', [tx(0, 'Cr24')]),
  // --- Fonts
  T('WOFF2 font', 'woff2', 'font/woff2', 'Font', [tx(0, 'wOF2')]),
  T('WOFF font', 'woff', 'font/woff', 'Font', [tx(0, 'wOFF')]),
  T('OpenType font (CFF)', 'otf', 'font/otf', 'Font', [tx(0, 'OTTO')]),
  T('TrueType font', 'ttf', 'font/ttf', 'Font', [hx(0, '0001000000')]),
  T('TrueType collection', 'ttc', 'font/collection', 'Font', [tx(0, 'ttcf')]),
  // --- Executables & code
  T('Windows executable / DLL', 'exe', 'application/vnd.microsoft.portable-executable', 'Executable', [tx(0, 'MZ')], { alt: ['dll', 'sys', 'scr', 'ocx', 'efi', 'com'] }),
  T('Linux/Unix executable (ELF)', 'elf', 'application/x-elf', 'Executable', [hx(0, '7f454c46')], { alt: ['so', 'o', 'bin', 'out', ''] }),
  T('macOS executable (Mach-O)', 'macho', 'application/x-mach-binary', 'Executable', [hx(0, 'cffaedfe')], { alt: ['dylib', ''] }),
  T('macOS executable (Mach-O)', 'macho', 'application/x-mach-binary', 'Executable', [hx(0, 'cefaedfe')], { alt: ['dylib', ''] }),
  T('Java class file', 'class', 'application/java-vm', 'Executable', [hx(0, 'cafebabe')], { test: (b) => b[7] >= 45 }),
  T('macOS universal binary', 'macho', 'application/x-mach-binary', 'Executable', [hx(0, 'cafebabe')], { alt: ['dylib', ''] }),
  T('WebAssembly module', 'wasm', 'application/wasm', 'Executable', [hx(0, '0061736d')]),
  T('Android Dalvik (DEX)', 'dex', 'application/x-dex', 'Executable', [tx(0, 'dex\n')]),
  T('Windows shortcut', 'lnk', 'application/x-ms-shortcut', 'Other', [hx(0, '4c0000000114020000000000c000000000000046')]),
  T('Script (shebang)', 'sh', 'text/x-shellscript', 'Text', [tx(0, '#!')], { alt: ['py', 'pl', 'rb', 'bash', 'zsh', 'js', ''] }),
  // --- Data
  T('SQLite database', 'sqlite', 'application/vnd.sqlite3', 'Data', [tx(0, 'SQLite format 3\0')], { alt: ['db', 'sqlite3', 'db3'] }),
  T('Apache Parquet', 'parquet', 'application/vnd.apache.parquet', 'Data', [tx(0, 'PAR1')]),
  T('Apache Avro', 'avro', 'application/avro', 'Data', [hx(0, '4f626a01')]),
  T('HDF5 data', 'h5', 'application/x-hdf5', 'Data', [hx(0, '894844460d0a1a0a')], { alt: ['hdf5', 'hdf'] }),
  T('NumPy array', 'npy', 'application/x-npy', 'Data', [hx(0, '934e554d5059')]),
  T('Packet capture (pcap)', 'pcap', 'application/vnd.tcpdump.pcap', 'Data', [hx(0, 'd4c3b2a1')]),
  T('Packet capture (pcap)', 'pcap', 'application/vnd.tcpdump.pcap', 'Data', [hx(0, 'a1b2c3d4')]),
  T('Packet capture (pcapng)', 'pcapng', 'application/x-pcapng', 'Data', [hx(0, '0a0d0d0a')]),
  T('Blender file', 'blend', 'application/x-blender', 'Data', [tx(0, 'BLENDER')]),
  T('KeePass database', 'kdbx', 'application/x-keepass2', 'Data', [hx(0, '03d9a29a')]),
  T('BitTorrent file', 'torrent', 'application/x-bittorrent', 'Data', [tx(0, 'd8:announce')]),
  T('Password-encrypted file (TNENC)', 'enc', 'application/octet-stream', 'Data', [tx(0, 'TNENC')]),
  T('PGP/GPG encrypted or signed', 'gpg', 'application/pgp-encrypted', 'Data', [tx(0, '-----BEGIN PGP')], { alt: ['asc', 'pgp', 'sig'] }),
  T('PEM certificate or key', 'pem', 'application/x-pem-file', 'Text', [tx(0, '-----BEGIN ')], { alt: ['crt', 'cer', 'key', 'pub', 'csr'] }),
  T('OpenSSH private key', 'key', 'application/x-pem-file', 'Text', [tx(0, '-----BEGIN OPENSSH')], { alt: ['pem', ''] }),
  T('Calendar (iCalendar)', 'ics', 'text/calendar', 'Text', [tx(0, 'BEGIN:VCALENDAR')]),
  T('Contact card (vCard)', 'vcf', 'text/vcard', 'Text', [tx(0, 'BEGIN:VCARD')]),
  T('Windows registry file', 'reg', 'text/x-ms-regedit', 'Text', [tx(0, 'Windows Registry Editor')]),
];

function matches(b: Uint8Array, s: string, sig: Sig): boolean {
  if ('hex' in sig) {
    for (let i = 0; i < sig.hex.length / 2; i++) if (b[sig.at + i] !== parseInt(sig.hex.substr(i * 2, 2), 16)) return false;
    return true;
  }
  return s.slice(sig.at, sig.at + sig.text.length) === sig.text;
}

function latin1(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return s;
}

/** Detect text encodings and text-based formats. */
function detectText(b: Uint8Array): FileType | null {
  if (b.length === 0) return { name: 'Empty file', ext: '', mime: 'application/x-empty', category: 'Other' };
  let enc = '';
  let start = 0;
  if (b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) {
    enc = 'UTF-8 with BOM';
    start = 3;
  } else if (b[0] === 0xff && b[1] === 0xfe) return { name: 'Text (UTF-16 LE with BOM)', ext: 'txt', mime: 'text/plain; charset=utf-16le', category: 'Text' };
  else if (b[0] === 0xfe && b[1] === 0xff) return { name: 'Text (UTF-16 BE with BOM)', ext: 'txt', mime: 'text/plain; charset=utf-16be', category: 'Text' };
  const sample = b.subarray(start, Math.min(b.length, start + 8192));
  let bad = 0;
  for (const x of sample) if (x === 0 || (x < 9) || (x > 13 && x < 32 && x !== 27)) bad++;
  if (bad > sample.length * 0.01) return null;
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(sample.length < b.length - start ? sample.subarray(0, sample.length - 4) : sample);
    if (!enc) enc = /[^\x00-\x7f]/.test(text) ? 'UTF-8' : 'ASCII';
  } catch {
    text = latin1(sample);
    enc = 'legacy 8-bit (e.g. Windows-1252)';
  }
  const t = text.trimStart();
  const typ = (name: string, ext: string, mime: string, alt?: string[]): FileType => ({ name: `${name} (${enc})`, ext, mime, category: 'Text', alt });
  if (/^<\?xml[^>]*>\s*(<!--[\s\S]*?-->\s*)*<svg/i.test(t) || /^<svg[\s>]/i.test(t)) return typ('SVG image', 'svg', 'image/svg+xml');
  if (/^<!doctype html|^<html[\s>]/i.test(t)) return typ('HTML document', 'html', 'text/html', ['htm', 'xhtml']);
  if (/^<\?xml/i.test(t)) return typ('XML document', 'xml', 'application/xml', ['xsd', 'xsl', 'rss', 'atom', 'plist', 'gpx', 'kml', 'csproj', 'config']);
  if (/^[{[]/.test(t)) {
    try {
      if (sample.length === b.length - start) JSON.parse(t);
      return typ('JSON data', 'json', 'application/json', ['geojson', 'jsonc', 'map', 'webmanifest', 'ipynb']);
    } catch {
      /* not JSON */
    }
  }
  const lines = text.split(/\r?\n/).filter(Boolean).slice(0, 20);
  if (lines.length >= 2) {
    for (const d of [',', '\t', ';', '|']) {
      const counts = lines.map((l) => l.split(d).length - 1);
      if (counts[0] > 0 && counts.every((c) => c === counts[0])) return d === '\t' ? typ('Tab-separated values', 'tsv', 'text/tab-separated-values', ['tab', 'txt']) : typ('CSV data', 'csv', 'text/csv', ['txt']);
    }
  }
  if (/^#{1,6} |\n#{1,6} |\n- \[[ x]\] |\]\(https?:/.test(text)) return typ('Markdown text', 'md', 'text/markdown', ['markdown', 'txt']);
  return typ('Plain text', 'txt', 'text/plain', ['log', 'md', 'csv', 'ini', 'cfg', 'conf', 'yaml', 'yml', 'toml', 'js', 'ts', 'css', 'py', 'java', 'c', 'h', 'cpp', 'go', 'rs', 'sql', 'sh', 'bat', 'srt', 'vtt', 'env', 'json', 'xml', 'html', 'svg']);
}

export interface Detection extends FileType {
  /** How the type was recognised. */
  by: 'signature' | 'text' | 'unknown';
  signature?: string;
}

export function detectBytes(b: Uint8Array): Detection {
  const s = latin1(b.subarray(0, Math.min(b.length, SNIFF_BYTES)));
  for (const r of RULES) {
    if (r.sigs.length && !r.sigs.every((sig) => matches(b, s, sig))) continue;
    if (!r.sigs.length && !r.test) continue;
    if (r.test && !r.test(b, s)) continue;
    const sig = r.sigs.map((x) => ('hex' in x ? x.hex.match(/../g)!.join(' ').toUpperCase() : JSON.stringify(x.text)) + (x.at ? ` @${x.at}` : '')).join(' + ');
    return { name: r.name, ext: r.ext, mime: r.mime, category: r.category, alt: r.alt, by: 'signature', signature: sig || 'container brand' };
  }
  const t = detectText(b);
  if (t) return { ...t, by: 'text' };
  return { name: 'Unknown binary data', ext: '', mime: 'application/octet-stream', category: 'Other', by: 'unknown' };
}

export async function detectFile(f: Blob): Promise<Detection> {
  return detectBytes(new Uint8Array(await f.slice(0, SNIFF_BYTES).arrayBuffer()));
}

/** Extensions of formats that are never plain text, so text inside one means a wrong name. */
const neverText = (name: string, ext: string) =>
  /^(pdf|docx?|xlsx?|pptx?|odt|ods|odp|epub|exe|dll|msi|apk)$/.test(ext) || (/^(Image|Video|Audio|Archive|Font)$/.test(categoryOfName(name)) && ext !== 'svg' && ext !== 'ts');

/** Does the file name's extension agree with the detected type? */
export function extensionMatches(fileName: string, d: Detection): boolean | null {
  const m = /\.([^./\\]+)$/.exec(fileName);
  const ext = (m?.[1] ?? '').toLowerCase();
  if (d.by === 'unknown') return null;
  if (!d.ext && !d.alt) return null;
  const ok = [d.ext, ...(d.alt ?? [])].map((x) => x.toLowerCase());
  // Text files have countless extensions, so any is fine except one of a binary format (an error page saved as photo.jpg).
  if (d.category === 'Text' && d.by === 'text') return ok.includes(ext) || !neverText(fileName, ext);
  return ok.includes(ext);
}

export const SIGNATURE_COUNT = RULES.length;

/** Category of a file from its extension (used for folder summaries). */
const EXT_CATS: [FileType['category'], string][] = [
  ['Image', 'jpg jpeg png gif webp avif heic heif bmp tif tiff svg ico psd raw cr2 cr3 nef arw dng jxl'],
  ['Video', 'mp4 mkv mov avi webm m4v wmv flv mpg mpeg 3gp ts m2ts'],
  ['Audio', 'mp3 wav flac aac m4a ogg opus wma aiff aif mid midi amr'],
  ['Document', 'pdf doc docx xls xlsx ppt pptx odt ods odp rtf txt md epub csv tsv pages numbers key'],
  ['Archive', 'zip rar 7z gz tgz bz2 xz zst tar iso dmg cab deb rpm jar apk'],
  ['Font', 'ttf otf woff woff2 ttc'],
  ['Executable', 'exe dll msi app bin so dylib wasm sh bat cmd ps1'],
  ['Data', 'json xml yaml yml toml sql sqlite db parquet ini cfg log'],
  ['Text', 'js ts jsx tsx css scss html htm py java c h cpp cs go rs rb php swift kt vue svelte'],
];
const EXT_MAP = new Map<string, FileType['category']>();
for (const [c, list] of EXT_CATS) for (const e of list.split(' ')) EXT_MAP.set(e, c);
export function categoryOfName(name: string): FileType['category'] {
  const m = /\.([^./\\]+)$/.exec(name);
  return EXT_MAP.get((m?.[1] ?? '').toLowerCase()) ?? 'Other';
}
