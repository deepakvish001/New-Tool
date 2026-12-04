import { textTool } from '../../lib/factories';

const FILLERS: Record<string, string> = { braille: '⠀', hangul: 'ㅤ', zwsp: '​', dot: '.', none: '' };
const BULLETS: Record<string, (i: number) => string> = {
  none: () => '',
  dot: () => '• ',
  arrow: () => '→ ',
  check: () => '✅ ',
  dash: () => '– ',
  num: (i) => `${i}. `,
  emojiNum: (i) => (i <= 10 ? ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'][i - 1] + ' ' : `${i}. `),
};

const SAMPLE = `I learned three things from launching my first product.

Ship before you feel ready.
Talk to users every week.


Celebrate small wins.

Which one resonates with you?`;

export default textTool({
  sample: SAMPLE,
  initial: SAMPLE,
  inputLabel: 'Your text',
  outputLabel: 'Formatted text',
  downloadName: 'post.txt',
  options: [
    {
      key: 'mode',
      label: 'Line breaks',
      type: 'select',
      width: 'lg',
      options: [
        { value: 'keep', label: 'Keep my line breaks and blank lines' },
        { value: 'single', label: 'One blank line between paragraphs' },
        { value: 'spaced', label: 'Blank line after every line' },
        { value: 'join', label: 'Remove line breaks (one paragraph)' },
      ],
      default: 'keep',
    },
    {
      key: 'filler',
      label: 'Make blank lines survive with',
      type: 'select',
      width: 'lg',
      options: [
        { value: 'braille', label: 'Invisible character ⠀ (U+2800)' },
        { value: 'hangul', label: 'Hangul filler (U+3164)' },
        { value: 'zwsp', label: 'Zero-width space (U+200B)' },
        { value: 'dot', label: 'A dot' },
        { value: 'none', label: 'Nothing' },
      ],
      default: 'braille',
      showIf: (v) => v.mode !== 'join',
    },
    { key: 'maxBlank', label: 'Max blank lines in a row', type: 'range', min: 1, max: 4, default: 2, showIf: (v) => v.mode === 'keep' },
    {
      key: 'bullet',
      label: 'Start each line with',
      type: 'select',
      options: [
        { value: 'none', label: 'Nothing' },
        { value: 'dot', label: '• Bullet' },
        { value: 'dash', label: '– Dash' },
        { value: 'arrow', label: '→ Arrow' },
        { value: 'check', label: '✅ Check mark' },
        { value: 'num', label: '1. Numbers' },
        { value: 'emojiNum', label: '1️⃣ Emoji numbers' },
      ],
      default: 'none',
      showIf: (v) => v.mode !== 'join',
    },
    { key: 'trim', label: 'Trim spaces at the start and end of lines', type: 'checkbox', default: true },
  ],
  transform: (input, o) => {
    let lines = input.replace(/\r\n?/g, '\n').split('\n');
    if (o.trim) lines = lines.map((l) => l.trim());
    else lines = lines.map((l) => l.replace(/[ \t]+$/, ''));
    while (lines.length && !lines[0].trim()) lines.shift();
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    if (o.mode === 'join') return lines.filter((l) => l.trim()).join(' ').replace(/\s{2,}/g, ' ');
    const filler = FILLERS[o.filler] ?? '';
    const bullet = BULLETS[o.bullet] ?? BULLETS.none;
    let n = 0;
    const content = (l: string) => bullet(++n) + l;
    const out: string[] = [];
    if (o.mode === 'spaced') {
      lines.filter((l) => l.trim()).forEach((l, i) => {
        if (i) out.push(filler);
        out.push(content(l));
      });
    } else {
      const max = o.mode === 'single' ? 1 : o.maxBlank;
      let blank = 0;
      for (const l of lines) {
        if (!l.trim()) {
          blank++;
          if (blank <= max) out.push(filler);
        } else {
          blank = 0;
          out.push(content(l));
        }
      }
    }
    return out.join('\n');
  },
  stats: (i, out) => [
    { label: 'Characters', value: [...out].length.toLocaleString() },
    { label: 'Lines', value: out ? String(out.split('\n').length) : '0' },
    { label: 'Paragraphs', value: String(out.split(/\n(?:[⠀ㅤ​.]?\n)+/).filter((p) => p.trim()).length) },
    { label: 'Input characters', value: [...i].length.toLocaleString() },
  ],
});
