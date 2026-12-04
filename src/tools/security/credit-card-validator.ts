import type { ToolMount } from '../types';
import { h, stack, panel, input, textarea, setChildren, notice, kv, badge, icon, tabs, table, debounce } from '../../lib/ui';
import { luhnValid, luhnCheckDigit, detectNetwork, formatCard, maskCard } from './_cards';

function check(raw: string) {
  const digits = raw.replace(/[\s-]/g, '');
  const onlyDigits = /^\d+$/.test(digits);
  const net = onlyDigits ? detectNetwork(digits) : null;
  const luhn = onlyDigits && luhnValid(digits);
  const lenOk = !!net && net.lengths.includes(digits.length);
  return { digits, onlyDigits, net, luhn, lenOk, valid: onlyDigits && luhn && lenOk };
}

const mount: ToolMount = (root) => {
  const field = input({ placeholder: '4111 1111 1111 1111', value: '4111 1111 1111 1111', attrs: { autocomplete: 'off', spellcheck: false, inputmode: 'numeric', 'aria-label': 'Card number', style: 'font-size:1.2rem;letter-spacing:.05em;font-family:var(--mono)' } });
  const out = h('div', { class: 'tk-col' });
  const show = () => {
    const raw = field.value;
    if (!raw.trim()) return setChildren(out, h('p', { class: 'tk-hint', style: 'margin:0' }, 'Type a card number to check it.'));
    const r = check(raw);
    const item = (ok: boolean, text: string) => h('li', { style: `display:flex;gap:8px;align-items:center;color:${ok ? 'var(--success)' : 'var(--danger)'}` }, icon(ok ? 'circle-check' : 'circle-x'), h('span', { style: 'color:var(--text)' }, text));
    setChildren(
      out,
      h('div', { class: 'tk-row', style: 'gap:12px' }, h('span', { style: 'font-size:1.4rem;font-weight:650;font-family:var(--mono)' }, r.onlyDigits ? maskCard(r.digits) : raw), badge(r.valid ? 'Valid number format' : 'Invalid', r.valid ? 'ok' : 'bad')),
      h(
        'ul',
        { style: 'list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px' },
        item(r.onlyDigits, 'Only digits (spaces and dashes are ignored)'),
        item(!!r.net, r.net ? `Card network recognised: ${r.net.name}` : 'Card network recognised'),
        item(r.lenOk, r.net ? `Length ${r.digits.length} is valid for ${r.net.name} (${r.net.lengths.join(', ')})` : `Length ${r.digits.length}`),
        item(r.luhn, 'Luhn checksum (mod 10) passes'),
      ),
      kv([
        ['Network', r.net?.name ?? 'Unknown'],
        ['Issuer identification (first 6)', r.onlyDigits ? r.digits.slice(0, 6) : '—'],
        ['Security code length', r.net ? `${r.net.cvc} digits` : '—'],
        ...(r.onlyDigits && !r.luhn && r.digits.length > 1 ? [['Correct last digit would be', String(luhnCheckDigit(r.digits.slice(0, -1)))] as [string, string]] : []),
      ]),
    );
  };
  field.addEventListener('input', () => {
    const pos = field.selectionStart ?? 0;
    const before = field.value.slice(0, pos).replace(/\D/g, '').length;
    const digits = field.value.replace(/\D/g, '').slice(0, 19);
    if (/^[\d\s-]*$/.test(field.value)) {
      field.value = formatCard(digits);
      let p = 0;
      let seen = 0;
      while (p < field.value.length && seen < before) {
        if (/\d/.test(field.value[p])) seen++;
        p++;
      }
      field.setSelectionRange(p, p);
    }
    show();
  });

  const bulkIn = textarea({ rows: 8, mono: true, placeholder: 'One card number per line', value: '4111111111111111\n5500005555555559\n378282246310005\n6011111111111117\n4111111111111112' });
  const bulkOut = h('div');
  const runBulk = () => {
    const rows = bulkIn.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 5000).map((l) => {
      const r = check(l);
      return [r.onlyDigits ? maskCard(r.digits) : l, r.net?.name ?? '—', badge(r.luhn ? 'Pass' : 'Fail', r.luhn ? 'ok' : 'bad'), badge(r.valid ? 'Valid' : 'Invalid', r.valid ? 'ok' : 'bad')];
    });
    setChildren(bulkOut, rows.length ? table(['Card (masked)', 'Network', 'Luhn', 'Result'], rows) : h('p', { class: 'tk-hint' }, 'Paste one number per line.'));
  };
  bulkIn.addEventListener('input', debounce(runBulk, 150));
  const single = h('div', { class: 'tk-col' }, field, out);
  const bulk = h('div', { class: 'tk-col' }, bulkIn, bulkOut);
  bulk.hidden = true;
  const t = tabs(
    [
      { id: 'one', label: 'Check one' },
      { id: 'many', label: 'Check many' },
    ],
    { onChange: (id) => { single.hidden = id !== 'one'; bulk.hidden = id !== 'many'; if (id === 'many') runBulk(); } },
  );
  root.append(
    stack(
      panel(null, t, h('div', { style: 'margin-top:14px' }, single, bulk)),
      notice('This checks the number’s format only (Luhn checksum, length and network prefix) — it cannot tell whether a card exists, is active or has funds. It runs entirely in your browser and nothing is sent or stored. Use test numbers when developing, and never type real card details into a site you don’t trust.', 'warn'),
    ),
  );
  show();
};

export default mount;
