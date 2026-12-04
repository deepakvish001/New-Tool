import type { ToolMount } from '../types';
import { h, stack, panel, setChildren, notice, table, icon, statGrid } from '../../lib/ui';
import { passwordField } from './_ui';
import { COMMON_PASSWORDS, KEYBOARD_ROWS } from './_common';
import { WORDS } from './_words';
import { crackTime, strengthName } from './_strength';

const LEET: Record<string, string> = { '0': 'o', '1': 'l', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '9': 'g', '@': 'a', $: 's', '!': 'i', '+': 't', '|': 'l' };
const DICT = new Set([...WORDS, ...COMMON_PASSWORDS].filter((w) => w.length >= 4 && /^[a-z]+$/.test(w)));
const unleet = (s: string) => s.toLowerCase().replace(/[0134578@$!+|9]/g, (c) => LEET[c] ?? c);

interface Match {
  i: number;
  j: number; // exclusive
  kind: string;
  bits: number;
  text: string;
}

function poolSize(s: string) {
  let p = 0;
  if (/[a-z]/.test(s)) p += 26;
  if (/[A-Z]/.test(s)) p += 26;
  if (/[0-9]/.test(s)) p += 10;
  if (/[^a-zA-Z0-9]/.test(s)) p += 33;
  return Math.max(p, 1);
}

function findMatches(pw: string): Match[] {
  const out: Match[] = [];
  const lower = pw.toLowerCase();
  const n = pw.length;
  // Dictionary words (with leet substitutions)
  const ul = unleet(pw);
  for (let i = 0; i < n; i++)
    for (let j = Math.min(n, i + 16); j >= i + 4; j--) {
      const w = ul.slice(i, j);
      if (DICT.has(w)) {
        const common = COMMON_PASSWORDS.has(w);
        const caps = /[A-Z]/.test(pw.slice(i, j)) && pw.slice(i, j) !== pw.slice(i, j).toUpperCase() ? 1 : 0;
        const leet = w !== lower.slice(i, j) ? 1 : 0;
        out.push({ i, j, kind: common ? 'common password' : 'dictionary word', bits: (common ? 10 : 12) + caps + leet, text: pw.slice(i, j) });
        break;
      }
    }
  // Keyboard walks and sequences
  const seqs = [...KEYBOARD_ROWS, 'abcdefghijklmnopqrstuvwxyz', '01234567890'];
  for (let i = 0; i < n; i++) {
    let best = 0;
    for (const row of seqs)
      for (const r of [row, [...row].reverse().join('')]) {
        let k = 0;
        while (i + k < n && r.includes(lower.slice(i, i + k + 1))) k++;
        best = Math.max(best, k);
      }
    if (best >= 3) out.push({ i, j: i + best, kind: /^[0-9]+$/.test(pw.slice(i, i + best)) ? 'number sequence' : /^[a-z]+$/i.test(pw.slice(i, i + best)) && 'abcdefghijklmnopqrstuvwxyz'.includes(lower.slice(i, i + best)) ? 'alphabet sequence' : 'keyboard pattern', bits: 5 + Math.log2(best), text: pw.slice(i, i + best) });
  }
  // Repeats: aaa or abcabc
  const rep = /(.+?)\1+/g;
  let m: RegExpExecArray | null;
  while ((m = rep.exec(pw))) {
    if (m[0].length >= 3) out.push({ i: m.index, j: m.index + m[0].length, kind: 'repeated characters', bits: Math.log2(poolSize(m[1])) * m[1].length + Math.log2(m[0].length / m[1].length), text: m[0] });
    rep.lastIndex = m.index + 1;
  }
  // Dates and years
  const dates = /(?:19|20)\d\d|\d{1,2}[-/.]\d{1,2}[-/.](?:19|20)?\d\d|(?:0[1-9]|[12]\d|3[01])(?:0[1-9]|1[0-2])(?:19|20)?\d\d/g;
  while ((m = dates.exec(pw))) out.push({ i: m.index, j: m.index + m[0].length, kind: m[0].length === 4 ? 'year' : 'date', bits: m[0].length === 4 ? 7 : 15, text: m[0] });
  return out;
}

/** Best (lowest-entropy) cover of the password by matches and brute-force characters (dynamic programming). */
function analyse(pw: string) {
  const n = pw.length;
  const pool = poolSize(pw);
  const perChar = Math.log2(pool);
  const matches = findMatches(pw);
  const best: number[] = new Array(n + 1).fill(Infinity);
  const back: (Match | null)[] = new Array(n + 1).fill(null);
  best[0] = 0;
  for (let j = 1; j <= n; j++) {
    best[j] = best[j - 1] + perChar;
    back[j] = null;
    for (const mt of matches)
      if (mt.j === j && best[mt.i] + mt.bits < best[j]) {
        best[j] = best[mt.i] + mt.bits;
        back[j] = mt;
      }
  }
  const used: Match[] = [];
  let j = n;
  while (j > 0) {
    const b = back[j];
    if (b) {
      used.unshift(b);
      j = b.i;
    } else j--;
  }
  // Count the number of pieces: attackers try combinations, add a little.
  let bits = best[n] + (used.length > 1 ? Math.log2(used.length) : 0);
  const exactCommon = COMMON_PASSWORDS.has(pw.toLowerCase()) || COMMON_PASSWORDS.has(unleet(pw));
  const stripped = unleet(pw).replace(/[\d!@#$%^&*?._-]+$/, '');
  const nearCommon = !exactCommon && stripped.length >= 4 && COMMON_PASSWORDS.has(stripped);
  if (exactCommon) bits = Math.min(bits, 10);
  else if (nearCommon) bits = Math.min(bits, 16 + Math.log2(1000));
  return { bits: Math.max(0, Math.round(bits)), naive: Math.round(n * perChar), pool, used, exactCommon, nearCommon };
}

const mount: ToolMount = (root) => {
  const out = h('div', { class: 'tk-col' });
  const pw = passwordField({ label: 'Password to test', placeholder: 'Type a password…', autocomplete: 'off', onInput: () => update() });
  pw.input.type = 'password';

  function update() {
    const p = pw.value;
    if (!p) {
      setChildren(out, h('p', { class: 'tk-hint', style: 'margin:0' }, 'Start typing to see how strong the password is.'));
      return;
    }
    const a = analyse(p);
    const warnings: string[] = [];
    const tips: string[] = [];
    if (a.exactCommon) warnings.push('This is one of the most common passwords. Attackers try it first.');
    if (a.nearCommon) warnings.push('This is a common password with small changes (numbers/symbols at the end or letter swaps like @ for a). Attackers try these too.');
    for (const m of a.used) if (!a.exactCommon) warnings.push(`Contains a ${m.kind}: “${m.text}”.`);
    if (p.length < 12) tips.push('Use at least 12 characters — length matters most.');
    if (/^[a-z]+$/i.test(p)) tips.push('Mix in numbers or symbols, or use 4–5 random words.');
    if (/^\d+$/.test(p)) tips.push('Only digits is very easy to guess.');
    if (a.bits < 60) tips.push('Try a passphrase of 5 random words or a password manager’s 16+ character password.');
    tips.push('Never reuse a password on more than one site; use a password manager.');
    const color = a.bits < 36 ? 'var(--danger)' : a.bits < 60 ? 'var(--warning)' : 'var(--success)';
    const scenarios: [string, string, number][] = [
      ['Online attack, rate-limited', '100 guesses per hour', 100 / 3600],
      ['Online attack, no rate limit', '10 guesses per second', 10],
      ['Offline, slow hash (bcrypt)', '10,000 guesses per second', 1e4],
      ['Offline, fast hash (MD5/SHA-1) on GPUs', '10 billion guesses per second', 1e10],
    ];
    setChildren(
      out,
      h(
        'div',
        { class: 'tk-col', style: 'gap:6px' },
        h('div', { style: 'height:10px;border-radius:99px;background:var(--surface-3);overflow:hidden' }, h('div', { style: `height:100%;width:${Math.min(100, (a.bits / 100) * 100)}%;background:${color};transition:width .2s` })),
      ),
      statGrid([
        { label: 'Strength', value: strengthName(a.bits), big: true },
        { label: 'Estimated entropy', value: `${a.bits} bits`, hint: `naive estimate ${a.naive} bits` },
        { label: 'Length', value: [...p].length, hint: `character pool ${a.pool}` },
      ]),
      panel('Time to crack (average)', table(['Attack', 'Speed', 'Time'], scenarios.map(([k, s, r]) => [k, s, crackTime(a.bits, r)]))),
      warnings.length ? notice(h('div', null, warnings.slice(0, 8).map((w) => h('div', null, w))), 'warn') : notice('No common patterns found.', 'success'),
      h(
        'ul',
        { style: 'margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px' },
        tips.map((t) => h('li', { style: 'display:flex;gap:8px;align-items:flex-start;color:var(--text-2)' }, icon('info'), t)),
      ),
    );
  }

  root.append(
    stack(
      panel(null, pw.el),
      panel('Analysis', out),
      notice('Your password is checked entirely in this browser. It is never sent, stored or logged. The check uses a built-in list of about 1,000 of the most common passwords plus pattern detection (words, keyboard walks, sequences, repeats, dates), so it estimates how a real attacker would guess.', 'info'),
    ),
  );
  update();
};

export default mount;
