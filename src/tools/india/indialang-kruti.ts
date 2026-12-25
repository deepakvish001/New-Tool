import { textTool, tools } from '../../lib/factories';
import { h, notice, panel, table } from '../../lib/ui';
import { krutiToUnicode, unicodeToKruti, unsupportedInKruti } from './_indialang-kruti';

const words = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);

const SAMPLE_K = 'Hkkjr ljdkj }kjk jk"Vªh; f\'k{kk uhfr dh ?kks"k.kk dh xbZA\nizkFkhZ dk uke% jkgqy \'kekZ] fuoklh ubZ fnYyhA';
const SAMPLE_U = 'भारत सरकार द्वारा राष्ट्रीय शिक्षा नीति की घोषणा की गई।\nप्रार्थी का नाम: राहुल शर्मा, निवासी नई दिल्ली।';

export default tools({
  'krutidev-to-unicode': textTool({
    inputLabel: 'Kruti Dev 010 text',
    outputLabel: 'Unicode Hindi',
    placeholder: 'Paste text copied from a Kruti Dev document, e.g. Hkkjr',
    initial: SAMPLE_K,
    sample: SAMPLE_K,
    monoOutput: false,
    acceptFile: false, // legacy files are often Windows-1252; pasting avoids mis-decoded bytes
    options: [
      { key: 'smartColon', label: 'Read "%" at a word end as a colon', type: 'checkbox', default: true, hint: 'Kruti Dev uses one key for both ":" and the visarga. Words like अतः and पुनः are kept either way, and so is a percent sign after a digit.' },
    ],
    transform: (s, o) => krutiToUnicode(s, { smartColon: !!o.smartColon }),
    downloadName: 'unicode-hindi.txt',
    stats: (i, out) => [
      { label: 'Words', value: words(out) },
      { label: 'Kruti Dev characters', value: [...i].length },
      { label: 'Unicode characters', value: [...out].length },
    ],
    extra: (out, _o, i) =>
      i && /[\u0900-\u097F]/.test(i)
        ? notice('The input already contains Unicode Hindi. Those letters are left as they are.', 'info')
        : out && !/[\u0900-\u097F]/.test(out)
          ? notice('No Hindi letters came out. Check that the text really is in Kruti Dev and not a scanned image or another font.', 'warn')
          : null,
  }),
  'unicode-to-krutidev': textTool({
    inputLabel: 'Unicode Hindi (Mangal, Nirmala, phone keyboard)',
    outputLabel: 'Kruti Dev 010 text',
    placeholder: 'हिंदी टेक्स्ट यहाँ पेस्ट करें',
    initial: SAMPLE_U,
    sample: SAMPLE_U,
    transform: (s) => unicodeToKruti(s),
    downloadName: 'krutidev.txt',
    stats: (i, out) => [
      { label: 'Words', value: words(i) },
      { label: 'Output characters', value: [...out].length },
      { label: 'Round-trip check', value: i.trim() ? (krutiToUnicode(out, { smartColon: true }).replace(/\s+/g, ' ') === i.normalize('NFC').replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/\s+/g, ' ') ? 'Exact' : 'Close') : '—', hint: 'Converts the result back and compares it' },
    ],
    extra: (_out, _o, i) => {
      const bad = unsupportedInKruti(i);
      return h(
        'div',
        { class: 'tk-col' },
        bad.length ? notice(`Kruti Dev has no glyphs for: ${bad.slice(0, 20).join(' ')}. These will show as Hindi letters, so set them in an English font such as Arial.`, 'warn') : null,
        panel(
          'After pasting',
          h('p', { class: 'tk-hint', style: 'margin:0 0 8px' }, 'The output looks like random English letters until you select it and choose the font Kruti Dev 010 in Word, PageMaker or CorelDRAW.'),
          table(['Hindi', 'Kruti Dev'], ['क्ष', 'त्र', 'ज्ञ', 'श्री', 'कृ', 'र्म', 'ट्र', 'ड़', '।'].map((x) => [x, unicodeToKruti(x)])),
        ),
      );
    },
  }),
});
