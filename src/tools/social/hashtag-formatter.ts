import { textTool } from '../../lib/factories';

const SAMPLE = `social media tips, content marketing
small business owner
#WebDesign, digital nomad life
café culture`;

function words(phrase: string): string[] {
  return phrase
    .replace(/^#+/, '')
    // split camelCase/PascalCase and digits so "WebDesign2024" -> web design 2024
    .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2')
    .replace(/(\p{L})(\p{N})/gu, '$1 $2')
    .split(/[^\p{L}\p{N}\p{M}]+/u)
    .filter(Boolean);
}
const allCaps = (w: string) => w.length > 1 && w === w.toLocaleUpperCase() && w !== w.toLocaleLowerCase();
const cap = (w: string) => w.charAt(0).toLocaleUpperCase() + w.slice(1).toLocaleLowerCase();
const stripAccents = (s: string) => s.normalize('NFD').replace(/\p{M}+/gu, '').normalize('NFC');

export default textTool({
  sample: SAMPLE,
  initial: SAMPLE,
  inputLabel: 'Words or phrases',
  outputLabel: 'Hashtags',
  placeholder: 'One phrase per line or separated by commas',
  downloadName: 'hashtags.txt',
  options: [
    {
      key: 'style',
      label: 'Style',
      type: 'select',
      width: 'lg',
      options: [
        { value: 'pascal', label: '#CamelCase (most readable)' },
        { value: 'camel', label: '#camelCase' },
        { value: 'lower', label: '#lowercase' },
        { value: 'upper', label: '#UPPERCASE' },
        { value: 'snake', label: '#snake_case' },
      ],
      default: 'pascal',
    },
    {
      key: 'split',
      label: 'Make a hashtag from',
      type: 'segmented',
      width: 'lg',
      options: [
        { value: 'phrase', label: 'Each phrase' },
        { value: 'word', label: 'Each word' },
      ],
      default: 'phrase',
    },
    {
      key: 'sep',
      label: 'Separate with',
      type: 'segmented',
      width: 'lg',
      options: [
        { value: ' ', label: 'Spaces' },
        { value: '\n', label: 'New lines' },
        { value: ', ', label: 'Commas' },
      ],
      default: ' ',
    },
    { key: 'dedupe', label: 'Remove duplicates', type: 'checkbox', default: true },
    { key: 'accents', label: 'Remove accents (é → e)', type: 'checkbox', default: false },
    { key: 'limit', label: 'Maximum hashtags (0 = no limit)', type: 'number', default: 30, min: 0 },
  ],
  transform: (input, o) => {
    const phrases = input
      .split(/[\n,;]+/)
      .flatMap((p) => (o.split === 'word' ? p.split(/\s+/) : [p]))
      .map((p) => p.trim())
      .filter(Boolean);
    let tags = phrases
      .map((p) => {
        let ws = words(o.accents ? stripAccents(p) : p);
        if (!ws.length) return '';
        if (o.style === 'lower') return ws.join('').toLocaleLowerCase();
        if (o.style === 'upper') return ws.join('').toLocaleUpperCase();
        if (o.style === 'snake') return ws.map((w) => w.toLocaleLowerCase()).join('_');
        // Short forms such as UPSC keep their capitals, unless the whole phrase was typed in capitals.
        const shouted = ws.length > 1 && ws.every((w) => allCaps(w) || !/\p{L}{2}/u.test(w));
        ws = ws.map((w) => (allCaps(w) && !shouted ? w : cap(w)));
        if (o.style === 'camel') ws[0] = ws[0].toLocaleLowerCase();
        return ws.join('');
      })
      .filter((t) => t && /\p{L}/u.test(t))
      .map((t) => '#' + t);
    if (o.dedupe) {
      const seen = new Set<string>();
      tags = tags.filter((t) => (seen.has(t.toLowerCase()) ? false : (seen.add(t.toLowerCase()), true)));
    }
    if (Number.isFinite(o.limit) && o.limit > 0) tags = tags.slice(0, o.limit);
    return tags.join(o.sep);
  },
  stats: (_i, out) => {
    const n = out ? (out.match(/#/g) ?? []).length : 0;
    return [
      { label: 'Hashtags', value: String(n) },
      { label: 'Characters', value: [...out].length.toLocaleString() },
    ];
  },
});
