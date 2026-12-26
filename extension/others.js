// Files this panel does not change itself: which page on the website does. Hindi pages exist for those in HI.
const SITE = 'https://tuloza.vercel.app';
const HI = new Set(['video-compress', 'video-to-mp3', 'audio-trimmer', 'ai-speech-to-text', 'docx-to-pdf', 'heic-to-jpg', 'rar-extractor', 'epub-to-pdf', 'psd-viewer', 'vcf-to-excel', 'excel-to-vcf', 'excel-merge', 'excel-compare', 'pivot-table-maker', 'bulk-qr-barcode', 'sqlite-viewer', 'pdf-repair', 'pdf-to-word', 'pdf-to-excel', 'pdf-ocr', 'pdf-sign', 'object-remover', 'ai-background-remover', 'image-to-text', 'aadhaar-masker']);
const NAMES = {
  'video-compress': ['Make the video smaller', 'वीडियो छोटा करें'],
  'video-to-mp3': ['Video to MP3', 'वीडियो से MP3'],
  'video-trim': ['Cut the video', 'वीडियो काटें'],
  'video-to-gif': ['Video to GIF', 'वीडियो से GIF'],
  'audio-to-mp3': ['Change to MP3', 'MP3 में बदलें'],
  'audio-trimmer': ['Cut the audio', 'ऑडियो काटें'],
  'ai-speech-to-text': ['Speech to text', 'आवाज़ से टेक्स्ट'],
  'docx-to-pdf': ['Word to PDF', 'Word से PDF'],
  'excel-to-pdf': ['Excel to PDF', 'Excel से PDF'],
  'excel-to-csv': ['Excel to CSV', 'Excel से CSV'],
  'excel-viewer': ['Open and read it', 'खोलकर देखें'],
  'csv-to-excel': ['CSV to Excel', 'CSV से Excel'],
  'csv-cleaner': ['Clean up the CSV', 'CSV साफ़ करें'],
  'pptx-to-pdf': ['PowerPoint to PDF', 'PowerPoint से PDF'],
  'heic-to-jpg': ['iPhone photo to JPG', 'iPhone फ़ोटो से JPG'],
  'tiff-to-jpg': ['TIFF to JPG', 'TIFF से JPG'],
  'zip-browser': ['See what is inside', 'अंदर क्या है देखें'],
  'text-to-pdf': ['Text to PDF', 'टेक्स्ट से PDF'],
  'markdown-to-pdf': ['Markdown to PDF', 'Markdown से PDF'],
  'html-to-pdf': ['HTML to PDF', 'HTML से PDF'],
  'json-formatter': ['Read and tidy the JSON', 'JSON साफ़ देखें'],
  'json-to-excel': ['JSON to Excel', 'JSON से Excel'],
  'xml-formatter': ['Read and tidy the XML', 'XML साफ़ देखें'],
  'subtitle-editor': ['Edit the subtitles', 'सबटाइटल बदलें'],
  'file-type-detector': ['Find out what this file is', 'फ़ाइल किस तरह की है जानें'],
  'rar-extractor': ['Open it and take files out', 'खोलें और फ़ाइलें निकालें'],
  'epub-to-pdf': ['EPUB to PDF', 'EPUB से PDF'],
  'psd-viewer': ['Look at it, save as PNG or JPG', 'देखें, PNG या JPG में सेव करें'],
  'sqlite-viewer': ['Look into the database', 'डेटाबेस खोलकर देखें'],
  'vcf-to-excel': ['Contacts to Excel', 'कॉन्टैक्ट Excel में'],
  'excel-to-vcf': ['Phone contacts from this list', 'लिस्ट से फ़ोन के कॉन्टैक्ट'],
  'excel-merge': ['Merge Excel files', 'Excel फ़ाइलें जोड़ें'],
  'excel-compare': ['Compare two files', 'दो फ़ाइलें मिलाएँ'],
  'pivot-table-maker': ['Pivot table', 'पिवट टेबल'],
  'bulk-qr-barcode': ['QR codes from this list', 'लिस्ट से QR कोड'],
  'pdf-repair': ['Repair a damaged PDF', 'खराब PDF ठीक करें'],
  'pdf-to-word': ['PDF to Word', 'PDF से Word'],
  'pdf-to-excel': ['PDF to Excel', 'PDF से Excel'],
  'pdf-ocr': ['Text from a scan', 'स्कैन से टेक्स्ट'],
  'pdf-sign': ['Sign it', 'सिग्नेचर करें'],
  'object-remover': ['Remove something from the photo', 'फ़ोटो से कुछ हटाएँ'],
  'ai-background-remover': ['Remove the background', 'बैकग्राउंड हटाएँ'],
  'image-to-text': ['Text from the photo', 'फ़ोटो से टेक्स्ट'],
  'aadhaar-masker': ['Hide an Aadhaar number', 'आधार नंबर छुपाएँ'],
};
const KINDS = [
  ['mp4 mov mkv webm avi m4v 3gp mpg mpeg', 'video-compress video-to-mp3 video-trim video-to-gif'],
  ['mp3 wav m4a ogg oga opus aac flac amr wma', 'audio-to-mp3 audio-trimmer ai-speech-to-text'],
  ['docx', 'docx-to-pdf'],
  ['xlsx xls xlsm ods', 'excel-to-pdf excel-merge excel-compare pivot-table-maker excel-to-vcf bulk-qr-barcode excel-to-csv excel-viewer'],
  ['csv tsv', 'csv-to-excel excel-merge pivot-table-maker excel-to-vcf csv-cleaner'],
  ['pptx', 'pptx-to-pdf'],
  ['heic heif hif', 'heic-to-jpg'],
  ['tif tiff', 'tiff-to-jpg'],
  ['zip', 'zip-browser'],
  ['rar 7z tar gz tgz bz2 xz iso cab', 'rar-extractor'],
  ['epub', 'epub-to-pdf'],
  ['psd psb', 'psd-viewer'],
  ['db db3 sqlite sqlite3', 'sqlite-viewer'],
  ['vcf', 'vcf-to-excel'],
  ['txt', 'text-to-pdf'],
  ['md markdown', 'markdown-to-pdf'],
  ['html htm', 'html-to-pdf'],
  ['json', 'json-formatter json-to-excel'],
  ['xml', 'xml-formatter'],
  ['srt vtt', 'subtitle-editor'],
].map(([ext, tools]) => [ext.split(' '), tools.split(' ')]);

const extension = (name) => /\.([a-z0-9]{1,8})$/i.exec(name)?.[1].toLowerCase() ?? '';
export const known = (name) => KINDS.some(([ext]) => ext.includes(extension(name)));
/** Links for a file name: [{ text, href }], and whether the file type is one the site has a tool for. */
export function toolsFor(name) {
  return linksTo(KINDS.find(([ext]) => ext.includes(extension(name)))?.[1] ?? ['file-type-detector']);
}
/** Jobs that this panel leaves to the website, for files it does open itself. */
export const MORE = {
  pic: ['object-remover', 'ai-background-remover', 'image-to-text', 'aadhaar-masker'],
  pdf: ['pdf-to-word', 'pdf-to-excel', 'pdf-ocr', 'pdf-sign'],
  bad: ['pdf-repair'],
};
export function linksTo(tools) {
  const hindi = chrome.i18n.getUILanguage().startsWith('hi');
  return tools.map((s) => ({ text: NAMES[s][hindi ? 1 : 0], href: `${SITE}${hindi && HI.has(s) ? '/hi' : ''}/tools/${s}/` }));
}
