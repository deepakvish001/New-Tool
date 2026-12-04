/** Small UI pieces shared by the security tools. */
import { h, input, button, icon, copyText, toast } from '../../lib/ui';
import { roughEntropy, randomInt } from './_crypto';

export function strengthLabel(bits: number): { text: string; kind: 'bad' | 'warn' | 'ok'; pct: number } {
  if (bits < 40) return { text: 'Weak', kind: 'bad', pct: Math.max(8, (bits / 128) * 100) };
  if (bits < 60) return { text: 'Fair', kind: 'warn', pct: (bits / 128) * 100 };
  if (bits < 80) return { text: 'Good', kind: 'ok', pct: (bits / 128) * 100 };
  return { text: 'Strong', kind: 'ok', pct: Math.min(100, (bits / 128) * 100) };
}

export function meter(bits: number): HTMLElement {
  const s = strengthLabel(bits);
  const color = s.kind === 'bad' ? 'var(--danger)' : s.kind === 'warn' ? 'var(--warning)' : 'var(--success)';
  return h(
    'div',
    { class: 'tk-col', style: 'gap:4px' },
    h('div', { style: 'height:6px;border-radius:99px;background:var(--surface-3);overflow:hidden' }, h('div', { style: `height:100%;width:${s.pct}%;background:${color};transition:width .2s` })),
    h('span', { class: 'tk-hint' }, `${s.text} · about ${bits} bits`),
  );
}

const GEN = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789-_!@#%';
export function generatePassword(len = 20): string {
  let s = '';
  for (let i = 0; i < len; i++) s += GEN[randomInt(GEN.length)];
  return s;
}

/** Password input with show/hide, optional strength meter and generator. */
export function passwordField(o: { label: string; placeholder?: string; strength?: boolean; generate?: boolean; autocomplete?: string; onInput?: () => void }) {
  const inp = input({ type: 'password', placeholder: o.placeholder ?? 'Password', attrs: { autocomplete: o.autocomplete ?? 'new-password', spellcheck: false } });
  const eye = button('', { icon: 'eye', size: 'sm', variant: 'ghost', title: 'Show password' });
  eye.addEventListener('click', () => {
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    eye.replaceChildren(icon(show ? 'eye-off' : 'eye'));
    eye.title = show ? 'Hide password' : 'Show password';
  });
  const meterBox = h('div');
  const update = () => {
    if (o.strength) meterBox.replaceChildren(inp.value ? meter(roughEntropy(inp.value)) : h('span'));
    o.onInput?.();
  };
  inp.addEventListener('input', update);
  const gen = o.generate
    ? button('Generate', {
        icon: 'dice-5',
        size: 'sm',
        title: 'Generate a strong random password',
        onClick: async () => {
          inp.value = generatePassword();
          inp.type = 'text';
          eye.replaceChildren(icon('eye-off'));
          update();
          await copyText(inp.value);
          toast('Strong password generated and copied — save it somewhere safe');
        },
      })
    : null;
  const el = h(
    'div',
    { class: 'tk-field' },
    h('span', { class: 'tk-label' }, o.label),
    h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, h('div', { style: 'flex:1;min-width:0' }, inp), eye, gen),
    meterBox,
  );
  return {
    el,
    input: inp,
    get value() {
      return inp.value;
    },
    set value(v: string) {
      inp.value = v;
      update();
    },
  };
}
