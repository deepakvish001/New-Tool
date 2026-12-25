import { textTool } from '../../lib/factories';
import { h, copyButton, textarea, panel } from '../../lib/ui';
import { findHashtags, HASHTAG_RE } from './_text';

const FILLERS: Record<string, string> = { braille: '⠀', hangul: 'ㅤ', dot: '.', none: '' };
/** Hashtags Instagram accepts on one post or reel. */
const IG_TAGS = 5;
let leftOut = 0;
let firstComment = '';

const SAMPLE = `Sunday reset ☀️

Three things that helped me this week:
1. Walking before checking my phone
2. Writing down one goal per day


3. Saying no (kindly) more often

What would you add? 👇
#SelfCare #morningroutine #productivity #selfcare #mindset`;

export default textTool({
  sample: SAMPLE,
  initial: SAMPLE,
  placeholder: 'Paste your caption here',
  inputLabel: 'Your caption',
  outputLabel: 'Instagram-ready caption',
  downloadName: 'caption.txt',
  options: [
    {
      key: 'filler',
      label: 'Keep blank lines using',
      type: 'select',
      width: 'lg',
      options: [
        { value: 'braille', label: 'Invisible character (⠀ U+2800, recommended)' },
        { value: 'hangul', label: 'Hangul filler (U+3164)' },
        { value: 'dot', label: 'A single dot ( . )' },
        { value: 'none', label: 'Nothing (blank lines may disappear)' },
      ],
      default: 'braille',
    },
    { key: 'maxBlank', label: 'Max blank lines in a row', type: 'range', min: 1, max: 3, default: 1 },
    {
      key: 'tags',
      label: 'Hashtags',
      type: 'select',
      width: 'lg',
      options: [
        { value: 'keep', label: 'Leave where they are' },
        { value: 'end', label: 'Move to a block at the end' },
        { value: 'comment', label: 'Move to a separate first comment' },
        { value: 'remove', label: 'Remove them' },
      ],
      default: 'end',
    },
    { key: 'gap', label: 'Lines between caption and hashtags', type: 'range', min: 1, max: 5, default: 3, showIf: (v) => v.tags === 'end' },
    { key: 'dedupe', label: 'Remove duplicate hashtags', type: 'checkbox', default: true },
    { key: 'limit', label: 'Keep at most 5 hashtags (the Instagram limit)', type: 'checkbox', default: true },
  ],
  transform: (input, o) => {
    const filler = FILLERS[o.filler] ?? '⠀';
    let text = input.replace(/\r\n?/g, '\n');
    // Collect hashtags
    let tags = findHashtags(text).map((t) => '#' + t);
    const all = tags.length;
    if (o.dedupe) {
      const seen = new Set<string>();
      tags = tags.filter((t) => (seen.has(t.toLowerCase()) ? false : (seen.add(t.toLowerCase()), true)));
    }
    leftOut = o.limit && o.tags !== 'remove' ? Math.max(0, tags.length - IG_TAGS) : 0;
    if (o.limit) tags = tags.slice(0, IG_TAGS);
    if (o.tags !== 'keep') {
      if (all) text = text.replace(HASHTAG_RE, '$1').replace(/[ \t]{2,}/g, ' ').replace(/^[ \t]+|[ \t]+$/gm, '');
    } else if (o.dedupe || o.limit) {
      const seen = new Set<string>();
      let n = 0;
      text = text.replace(HASHTAG_RE, (m, pre, tag) => {
        const k = String(tag).toLowerCase();
        if ((o.dedupe && seen.has(k)) || (o.limit && n >= IG_TAGS)) return pre;
        seen.add(k);
        n++;
        return m;
      });
      if (n < all) text = text.replace(/[ \t]{2,}/g, ' ');
    }
    // Trim trailing spaces (they make Instagram drop the line break) and leading blank lines
    let lines = text.split('\n').map((l) => l.replace(/[ \t ]+$/g, ''));
    while (lines.length && !lines[0].trim()) lines.shift();
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    // Collapse blank lines and fill them
    const out: string[] = [];
    let blank = 0;
    for (const l of lines) {
      if (!l.trim()) {
        blank++;
        if (blank <= o.maxBlank) out.push(filler);
      } else {
        blank = 0;
        out.push(l);
      }
    }
    let caption = out.join('\n');
    const block = tags.join(' ');
    firstComment = o.tags === 'comment' ? block : '';
    if (o.tags === 'end' && block) caption += '\n' + Array.from({ length: o.gap }, () => (filler || '.')).join('\n') + '\n' + block;
    return caption;
  },
  stats: (_i, out) => {
    const chars = [...out].length;
    return [
      { label: 'Characters', value: `${chars.toLocaleString()} / 2,200`, hint: chars > 2200 ? 'Over Instagram’s limit' : `${(2200 - chars).toLocaleString()} left` },
      { label: 'Hashtags', value: String(findHashtags(out + ' ' + firstComment).length), hint: leftOut ? `${leftOut} left out: Instagram allows up to ${IG_TAGS}` : `Instagram allows up to ${IG_TAGS}` },
      { label: 'Lines', value: String(out ? out.split('\n').length : 0) },
    ];
  },
  extra: (_out, o) => {
    if (o.tags !== 'comment' || !firstComment) return null;
    const ta = textarea({ rows: 3, readonly: true, value: firstComment });
    return panel({ title: 'First comment', actions: [copyButton(() => ta.value)] }, ta, h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'Post the caption, then paste this as the first comment.'));
  },
});
