/** Strength wording shared by the password tools. */

/** Human-friendly crack time at a given guesses/second for `bits` of entropy (average: half the space). */
export function crackTime(bits: number, perSecond = 1e10): string {
  const secs = Math.pow(2, bits - 1) / perSecond;
  if (!Number.isFinite(secs) || secs > 1e18) return 'longer than the age of the universe';
  const units: [number, string][] = [
    [31557600 * 1e9, 'billion years'],
    [31557600 * 1e6, 'million years'],
    [31557600 * 1000, 'thousand years'],
    [31557600, 'years'],
    [86400 * 30, 'months'],
    [86400, 'days'],
    [3600, 'hours'],
    [60, 'minutes'],
    [1, 'seconds'],
  ];
  for (const [s, name] of units) if (secs >= s) return `${Math.round(secs / s).toLocaleString('en-US')} ${name}`;
  return 'instantly';
}

export function strengthName(bits: number): string {
  if (bits < 28) return 'Very weak';
  if (bits < 36) return 'Weak';
  if (bits < 60) return 'Fair';
  if (bits < 80) return 'Strong';
  return 'Very strong';
}
