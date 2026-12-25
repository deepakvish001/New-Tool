// One or two whole lines from a longer description, for lists. A cut-off sentence with dots after it helps nobody,
// so this ends where the sentence allows it: after a sentence, or before a phrase that only adds detail.
const MAX = 84;
const MIN = 26;
/** Words that start a phrase the sentence can do without. */
const EXTRA = / (?:with|such as|like|including|for example|using|plus|then|so you|so that|so|for|as|at|while|without|from|before|by|in)(?= )|, (?:with|and|or|then|plus|so|even|optionally|including|such as|like|ready|using|without|for|as|to|from|by|at|in|on|see|add|set|keep|pick|choose)\b| and (?:see|copy|download|verify|turn|find|save|print|drop|get|which|how|showing|estimate|compare)\b|[;:] | \(/g;
/** Endings that show the cut fell inside a phrase. */
const LOOSE = /(?:\b(?:and|or|the|a|an|of|to|with|in|on|by|for|from|as|at|is|are|be|its|your|their|into|between|per|each|any|not|that|which|if|when|where|how|what|you|it|see|find|using|such|like|than|both|all|every|up|via|vs|look|looks|rules|two|three|more|most|only|fully|if|live|new|own|full|clean|exact|single|free|custom)|[,(/&+])$/i;

export function shortLine(text: string, max = MAX): string {
  const s = text.trim();
  if (s.length <= max) return s;
  // Whole sentences first. Hindi ones end with a danda.
  let whole = '';
  for (const m of s.matchAll(/[.!?।](?= [\p{Lu}\p{Lo}\d"“]|$)/gu)) if (m.index < max && m.index >= MIN - 6) whole = s.slice(0, m.index + 1);
  if (whole) return whole;
  if (/[\u0900-\u097f]/.test(s)) return s;
  const first = s.replace(/([.!?])(?= [A-Z]).*$/s, '$1');
  let cut = '';
  for (const m of first.matchAll(EXTRA)) {
    if (m.index < MIN || m.index >= max) continue;
    const head = first.slice(0, m.index);
    const open = head.split('(').length > head.split(')').length;
    // A comma before "and" closes a list of three only when the list is done.
    if (open || LOOSE.test(head)) continue;
    // What stands after the last comma or colon must be the end of a list, or a phrase of its own.
    const tail = /[,:] ([^,:]*)$/.exec(head)?.[1];
    if (tail && (/^or\b/.test(tail) || (tail.split(' ').length < 3 && !/^and\b/.test(tail)))) continue;
    cut = head;
  }
  return cut ? `${cut}.` : s;
}
