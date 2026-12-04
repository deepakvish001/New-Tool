/** POSIX-ish shell tokenizer and quoting helpers (for curl and docker commands). */

/** Split a command line into arguments. Handles '…', "…", $'…', backslash escapes and line continuations (\ and ^). */
export function shellSplit(input: string): string[] {
  // Join continuation lines: trailing backslash (POSIX) or caret (Windows cmd) or backtick (PowerShell).
  const src = input.replace(/\\\r?\n/g, ' ').replace(/\^\r?\n/g, ' ').replace(/`\r?\n/g, ' ');
  const out: string[] = [];
  let cur = '';
  let has = false;
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      if (has) {
        out.push(cur);
        cur = '';
        has = false;
      }
      i++;
      continue;
    }
    if (c === "'") {
      const end = src.indexOf("'", i + 1);
      if (end < 0) throw new Error('Unclosed single quote in the command.');
      cur += src.slice(i + 1, end);
      has = true;
      i = end + 1;
      continue;
    }
    if (c === '$' && src[i + 1] === "'") {
      i += 2;
      has = true;
      while (i < src.length && src[i] !== "'") {
        if (src[i] === '\\' && i + 1 < src.length) {
          const n = src[i + 1];
          const map: Record<string, string> = { n: '\n', t: '\t', r: '\r', '\\': '\\', "'": "'", '"': '"', a: '\x07', b: '\b', e: '\x1b', f: '\f', v: '\v', '0': '\0' };
          if (n === 'x' && /^[0-9a-fA-F]{1,2}/.test(src.slice(i + 2))) {
            const hx = /^[0-9a-fA-F]{1,2}/.exec(src.slice(i + 2))![0];
            cur += String.fromCharCode(parseInt(hx, 16));
            i += 2 + hx.length;
            continue;
          }
          if (n === 'u' && /^[0-9a-fA-F]{4}/.test(src.slice(i + 2))) {
            cur += String.fromCharCode(parseInt(src.slice(i + 2, i + 6), 16));
            i += 6;
            continue;
          }
          cur += map[n] ?? n;
          i += 2;
        } else cur += src[i++];
      }
      if (src[i] !== "'") throw new Error("Unclosed $'…' quote in the command.");
      i++;
      continue;
    }
    if (c === '"') {
      i++;
      has = true;
      while (i < src.length && src[i] !== '"') {
        if (src[i] === '\\' && i + 1 < src.length && '"\\$`\n'.includes(src[i + 1])) {
          cur += src[i + 1];
          i += 2;
        } else cur += src[i++];
      }
      if (src[i] !== '"') throw new Error('Unclosed double quote in the command.');
      i++;
      continue;
    }
    if (c === '\\' && i + 1 < src.length) {
      cur += src[i + 1];
      has = true;
      i += 2;
      continue;
    }
    cur += c;
    has = true;
    i++;
  }
  if (has) out.push(cur);
  return out;
}

/** Quote an argument for bash/zsh (single quotes). */
export function shq(s: string): string {
  if (s === '') return "''";
  if (/^[A-Za-z0-9_@%+=:,./-]+$/.test(s)) return s;
  return "'" + s.replace(/'/g, `'\\''`) + "'";
}

/** Quote an argument for Windows cmd.exe (double quotes). */
export function cmdq(s: string): string {
  if (/^[A-Za-z0-9_@%+=:,./-]+$/.test(s)) return s;
  return '"' + s.replace(/"/g, '\\"') + '"';
}

/** Quote for PowerShell (single quotes, doubled). */
export function psq(s: string): string {
  return "'" + s.replace(/'/g, "''") + "'";
}
