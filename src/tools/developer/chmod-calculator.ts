// chmod calculator: checkboxes <-> octal <-> symbolic permissions.
import type { ToolMount } from '../types';
import { h, stack, panel, input, setChildren, notice, button } from '../../lib/ui';
import { ensureStyles, injectStyle, copyRows } from './_dev';

const WHO = [
  ['u', 'Owner (user)'],
  ['g', 'Group'],
  ['o', 'Others'],
] as const;
const PERMS = [
  ['r', 'Read', 4],
  ['w', 'Write', 2],
  ['x', 'Execute', 1],
] as const;
const PRESETS: [string, string][] = [
  ['644', 'Files: owner edits, everyone reads'],
  ['755', 'Folders & scripts: owner edits, everyone runs'],
  ['600', 'Private file (SSH keys, .env)'],
  ['700', 'Private folder or script'],
  ['664', 'Group-writable file'],
  ['775', 'Group-writable folder'],
  ['400', 'Read-only for owner'],
  ['777', 'Everyone can do everything (avoid)'],
  ['2775', 'Shared folder: new files inherit group'],
  ['1777', 'Sticky shared folder like /tmp'],
  ['4755', 'Setuid program'],
];

/** mode is a number 0..0o7777 */
export function toSymbolic(mode: number): string {
  const ch = (bit: number, c: string) => (mode & bit ? c : '-');
  const exec = (xBit: number, special: number, on: string, off: string) => (mode & special ? (mode & xBit ? on : off) : mode & xBit ? 'x' : '-');
  return (
    ch(0o400, 'r') + ch(0o200, 'w') + exec(0o100, 0o4000, 's', 'S') +
    ch(0o040, 'r') + ch(0o020, 'w') + exec(0o010, 0o2000, 's', 'S') +
    ch(0o004, 'r') + ch(0o002, 'w') + exec(0o001, 0o1000, 't', 'T')
  );
}

export function fromSymbolic(s: string): number | null {
  const t = s.trim().replace(/^[-dlcbps]?(?=[rwxsStT-]{9}$)/, '');
  if (!/^[r-][w-][xsS-][r-][w-][xsS-][r-][w-][xtT-]$/.test(t)) return null;
  let m = 0;
  const bits = [0o400, 0o200, 0o100, 0o040, 0o020, 0o010, 0o004, 0o002, 0o001];
  for (let i = 0; i < 9; i++) {
    const c = t[i];
    if (c === '-' ) continue;
    if (c === 'S' || c === 'T') {
      m |= i === 2 ? 0o4000 : i === 5 ? 0o2000 : 0o1000;
      continue;
    }
    if (c === 's' || c === 't') m |= (i === 2 ? 0o4000 : i === 5 ? 0o2000 : 0o1000) | bits[i];
    else m |= bits[i];
  }
  return m;
}

/** Apply "u+x,g-w,o=r" style changes to a mode. */
export function applySymbolic(mode: number, expr: string): number | null {
  let m = mode;
  for (const clause of expr.split(',')) {
    const c = /^([ugoa]*)([+\-=])([rwxXst]*)$/.exec(clause.trim());
    if (!c) return null;
    const who = c[1] || 'a';
    const targets = who.includes('a') ? ['u', 'g', 'o'] : who.split('');
    let bits = 0;
    for (const t of targets) {
      const shift = t === 'u' ? 6 : t === 'g' ? 3 : 0;
      for (const p of c[3]) {
        if (p === 'r') bits |= 4 << shift;
        if (p === 'w') bits |= 2 << shift;
        if (p === 'x' || (p === 'X' && (m & 0o111))) bits |= 1 << shift;
        if (p === 's' && t === 'u') bits |= 0o4000;
        if (p === 's' && t === 'g') bits |= 0o2000;
        if (p === 't') bits |= 0o1000;
      }
    }
    if (c[2] === '+') m |= bits;
    else if (c[2] === '-') m &= ~bits;
    else {
      let clear = 0;
      for (const t of targets) clear |= 7 << (t === 'u' ? 6 : t === 'g' ? 3 : 0);
      m = (m & ~clear) | bits;
    }
  }
  return m;
}

function clauseOf(mode: number) {
  const part = (shift: number) => {
    const v = (mode >> shift) & 7;
    return (v & 4 ? 'r' : '') + (v & 2 ? 'w' : '') + (v & 1 ? 'x' : '');
  };
  let s = `u=${part(6)},g=${part(3)},o=${part(0)}`;
  if (mode & 0o4000) s += ',u+s';
  if (mode & 0o2000) s += ',g+s';
  if (mode & 0o1000) s += ',+t';
  return s;
}

const mount: ToolMount = (root) => {
  ensureStyles();
  injectStyle(
    'dv-chmod',
    `.dv-chmod{display:grid;grid-template-columns:140px repeat(3,1fr);gap:0;border:1px solid var(--border);border-radius:var(--radius-sm);overflow:hidden}
.dv-chmod > div{padding:10px 12px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:8px}
.dv-chmod > div.hd{background:var(--surface-2);font-weight:600;font-size:14px}
.dv-chmod label{display:flex;gap:8px;align-items:center;cursor:pointer;font-size:14px}
.dv-chmod input{width:18px;height:18px;accent-color:var(--accent)}
.dv-chmod .oct{font-family:var(--mono);font-weight:700;color:var(--ink);margin-left:auto}
@media (max-width:700px){.dv-chmod{grid-template-columns:72px repeat(3,1fr)}.dv-chmod > div{padding:10px 6px;min-width:0}.dv-chmod label{min-height:40px;justify-content:center;width:100%;font-size:0}.dv-chmod input{width:24px;height:24px}.dv-chmod .oct{display:none}}
.dv-perm-big{font-family:var(--mono);font-size:clamp(30px,6vw,48px);font-weight:700;letter-spacing:.04em}
.dv-perm-sym{font-family:var(--mono);font-size:clamp(18px,3vw,24px);color:var(--text-2)}`,
  );
  let mode = 0o755;
  const boxes = new Map<string, HTMLInputElement>();
  const special = new Map<string, HTMLInputElement>();
  const octIn = input({ mono: true, value: '755', attrs: { 'aria-label': 'Octal mode', maxlength: 4, inputmode: 'numeric' } });
  const symIn = input({ mono: true, value: 'rwxr-xr-x', attrs: { 'aria-label': 'Symbolic mode', maxlength: 10 } });
  const applyIn = input({ mono: true, placeholder: 'e.g. g+w,o-rwx', attrs: { 'aria-label': 'chmod expression' } });
  const big = h('div', { class: 'dv-perm-big' });
  const sym = h('div', { class: 'dv-perm-sym' });
  const details = h('div');
  const err = h('div');
  const octCells: HTMLElement[] = [];
  const grid = h('div', { class: 'dv-chmod' }, h('div', { class: 'hd' }), ...PERMS.map(([, name, v]) => h('div', { class: 'hd' }, `${name} (${v})`)));
  for (const [w, label] of WHO) {
    const oc = h('span', { class: 'oct' });
    octCells.push(oc);
    grid.append(h('div', { class: 'hd' }, label, oc));
    for (const [p, name] of PERMS) {
      const cb = h('input', { type: 'checkbox', 'aria-label': `${label} ${name}`, onChange: () => fromBoxes() });
      boxes.set(w + p, cb);
      grid.append(h('div', null, h('label', null, cb, name)));
    }
  }
  const spRow = h('div', { class: 'dv-flex', style: 'gap:18px;margin-top:12px' });
  for (const [k, label] of [['suid', 'Setuid (4)'], ['sgid', 'Setgid (2)'], ['sticky', 'Sticky bit (1)']] as const) {
    const cb = h('input', { type: 'checkbox', style: 'width:16px;height:16px;accent-color:var(--accent)', onChange: () => fromBoxes() });
    special.set(k, cb);
    spRow.append(h('label', { class: 'tk-check' }, cb, h('span', null, label)));
  }

  function fromBoxes() {
    let m = 0;
    WHO.forEach(([w], wi) => PERMS.forEach(([p, , v]) => { if (boxes.get(w + p)!.checked) m |= v << ((2 - wi) * 3); }));
    if (special.get('suid')!.checked) m |= 0o4000;
    if (special.get('sgid')!.checked) m |= 0o2000;
    if (special.get('sticky')!.checked) m |= 0o1000;
    set(m, 'boxes');
  }
  function set(m: number, from: string) {
    mode = m;
    setChildren(err);
    WHO.forEach(([w], wi) => {
      PERMS.forEach(([p, , v]) => (boxes.get(w + p)!.checked = !!(m & (v << ((2 - wi) * 3)))));
      octCells[wi].textContent = String((m >> ((2 - wi) * 3)) & 7);
    });
    special.get('suid')!.checked = !!(m & 0o4000);
    special.get('sgid')!.checked = !!(m & 0o2000);
    special.get('sticky')!.checked = !!(m & 0o1000);
    const oct = (m > 0o777 ? m.toString(8).padStart(4, '0') : m.toString(8).padStart(3, '0'));
    if (from !== 'oct') octIn.value = oct;
    if (from !== 'sym') symIn.value = toSymbolic(m);
    big.textContent = oct;
    sym.textContent = '-' + toSymbolic(m);
    const who = (shift: number, name: string) => {
      const v = (m >> shift) & 7;
      const can = [v & 4 && 'read', v & 2 && 'write', v & 1 && 'execute'].filter(Boolean);
      return `${name} can ${can.length ? can.join(', ') : 'do nothing'}`;
    };
    setChildren(
      details,
      copyRows([
        ['Octal', oct],
        ['Symbolic', toSymbolic(m), 'As shown by ls -l'],
        ['Command', `chmod ${oct} file`],
        ['Symbolic command', `chmod ${clauseOf(m)} file`],
        ['Recursive (folders)', `chmod -R ${oct} folder/`],
        ['Meaning', `${who(6, 'Owner')}; ${who(3, 'group')}; ${who(0, 'others')}.`],
        ...(m & 0o7000 ? [['Special bits', [m & 0o4000 && 'setuid: runs as the file owner', m & 0o2000 && 'setgid: runs as the group / new files inherit the folder group', m & 0o1000 && 'sticky: only owners can delete their files in this folder'].filter(Boolean).join('; ')] as [string, string]] : []),
      ]),
      m & 0o002 ? notice('World-writable: anyone on the system can modify this. Avoid it on servers.', 'warn') : null,
    );
  }
  octIn.addEventListener('input', () => {
    const v = octIn.value.trim();
    if (!/^[0-7]{3,4}$/.test(v)) return setChildren(err, notice('Use 3 or 4 octal digits (0-7), e.g. 644 or 2755.', 'warn'));
    set(parseInt(v, 8), 'oct');
  });
  symIn.addEventListener('input', () => {
    const m = fromSymbolic(symIn.value);
    if (m === null) return setChildren(err, notice('Use 9 characters like rwxr-xr-x (optionally starting with - or d).', 'warn'));
    set(m, 'sym');
  });
  applyIn.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const m = applySymbolic(mode, applyIn.value);
    if (m === null) return setChildren(err, notice('Use expressions like u+x, g-w, o=r or a+rX, separated by commas.', 'warn'));
    set(m, 'apply');
  });
  root.append(
    stack(
      h(
        'div',
        { class: 'tk-side' },
        h(
          'div',
          { class: 'tk-col' },
          panel('Result', big, sym),
          panel('Edit', h('div', { class: 'tk-col' }, h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Octal'), octIn), h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Symbolic'), symIn), h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Apply a chmod expression (Enter)'), applyIn)), err),
        ),
        h('div', { class: 'tk-col' }, panel('Permissions', grid, spRow), panel('Presets', h('div', { class: 'dv-flex' }, PRESETS.map(([v, d]) => button(v, { size: 'sm', title: d, onClick: () => set(parseInt(v, 8), 'preset') })))), panel('Details', details)),
      ),
    ),
  );
  set(mode, 'init');
};

export default mount;
