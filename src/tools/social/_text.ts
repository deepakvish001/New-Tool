/** Text counting helpers for the social tools: X weighted length, graphemes, SMS segments, hashtags. */

let segmenter: Intl.Segmenter | null = null;
export function graphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    segmenter ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    return [...segmenter.segment(text)].map((s) => s.segment);
  }
  return [...text];
}

const TLDS = 'com|org|net|io|co|ai|app|dev|me|info|biz|edu|gov|ly|gg|tv|xyz|site|online|store|tech|blog|news|uk|us|ca|de|fr|in|au|jp|nl|es|it|br|ru|ch|se|no|eu|so|to|fm|sh|link|page';
const URL_RE = new RegExp(`(?:https?:\\/\\/[^\\s<>"]+|(?<![@\\w.-])(?:[a-z0-9-]+\\.)+(?:${TLDS})(?:\\/[^\\s<>"]*)?(?![\\w-]))`, 'gi');
export function findUrls(text: string): string[] {
  return (text.match(URL_RE) ?? []).map((u) => u.replace(/[.,!?)\]]+$/, ''));
}

let emojiRe: RegExp | null = null;
function emojiRegex(): RegExp {
  if (emojiRe) return emojiRe;
  try {
    emojiRe = new RegExp('\\p{RGI_Emoji}', 'gv');
  } catch {
    emojiRe = /(?:\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})?(?:‍\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})?)*|(?:\p{Regional_Indicator}){2}|[#*0-9]️?⃣)/gu;
  }
  return emojiRe;
}
export function countEmoji(text: string): number {
  return (text.match(emojiRegex()) ?? []).length;
}

/** Weighted length as counted by X (twitter-text v3 rules). */
export function xLength(input: string): number {
  let text = input.normalize('NFC');
  let weight = 0;
  // URLs: 23 each
  text = text.replace(URL_RE, (m) => {
    const trail = /[.,!?)\]]+$/.exec(m)?.[0] ?? '';
    weight += 23 * 100;
    return trail;
  });
  // Emoji sequences: weight 2 each
  text = text.replace(emojiRegex(), () => {
    weight += 200;
    return '';
  });
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    const light = (cp >= 0 && cp <= 4351) || (cp >= 8192 && cp <= 8205) || (cp >= 8208 && cp <= 8223) || (cp >= 8242 && cp <= 8247);
    weight += light ? 100 : 200;
  }
  return Math.ceil(weight / 100);
}

/** Mastodon counts every URL as 23 characters. */
export function mastodonLength(text: string): number {
  let n = 0;
  const rest = text.replace(URL_RE, () => {
    n += 23;
    return '';
  });
  return n + [...rest].length;
}

const GSM = '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà';
const GSM_EXT = '^{}\\[~]|€\f';
export function smsInfo(text: string) {
  let gsm = true;
  let septets = 0;
  for (const ch of text) {
    if (GSM.includes(ch)) septets += 1;
    else if (GSM_EXT.includes(ch)) septets += 2;
    else {
      gsm = false;
      break;
    }
  }
  if (gsm) {
    const parts = septets <= 160 ? (septets ? 1 : 0) : Math.ceil(septets / 153);
    const per = parts > 1 ? 153 : 160;
    return { encoding: 'GSM-7', units: septets, parts, per, remaining: parts ? parts * per - septets : 160 };
  }
  const units = text.length; // UTF-16 code units
  const parts = units <= 70 ? (units ? 1 : 0) : Math.ceil(units / 67);
  const per = parts > 1 ? 67 : 70;
  return { encoding: 'Unicode (UCS-2)', units, parts, per, remaining: parts ? parts * per - units : 70 };
}

/** Characters that force Unicode SMS encoding (for highlighting). */
export function nonGsmChars(text: string): string[] {
  return [...new Set([...text].filter((c) => !GSM.includes(c) && !GSM_EXT.includes(c)))];
}

export const HASHTAG_RE = /(^|[^\p{L}\p{N}_&/])[#＃]([\p{L}\p{N}_\p{M}\u200c\u200d]*\p{L}[\p{L}\p{N}_\p{M}\u200c\u200d]*)/gu;
export function findHashtags(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(HASHTAG_RE)) out.push(m[2]);
  return out;
}
export function findMentions(text: string): string[] {
  return [...text.matchAll(/(^|[^\w@])@([A-Za-z0-9_](?:[A-Za-z0-9_.]{0,28}[A-Za-z0-9_])?)/g)].map((m) => m[2]);
}
export function countWords(text: string): number {
  return (text.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}\u200c\u200d'’_-]*/gu) ?? []).length;
}

/** Length of a text for a given counting rule. */
export function measure(text: string, rule: 'chars' | 'x' | 'graphemes' | 'bytes' | 'mastodon'): number {
  if (rule === 'x') return xLength(text);
  if (rule === 'graphemes') return graphemes(text).length;
  if (rule === 'bytes') return new TextEncoder().encode(text).length;
  if (rule === 'mastodon') return mastodonLength(text);
  return [...text].length;
}
