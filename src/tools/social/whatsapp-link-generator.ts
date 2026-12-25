import type { ToolMount } from '../types';
import { h, panel, stack, setChildren, select, input, textarea, field, checkbox, button, copyButton, downloadBlob, canvasToBlob, downloadText, notice, sideLayout, debounce, persisted } from '../../lib/ui';
import { ensureStyles, codePanel } from '../design/_css';

const COUNTRIES: [string, string][] = [
  ['India', '91'], ['United States', '1'], ['United Kingdom', '44'], ['Canada', '1'], ['Australia', '61'], ['Pakistan', '92'], ['Bangladesh', '880'], ['Nepal', '977'], ['Sri Lanka', '94'],
  ['United Arab Emirates', '971'], ['Saudi Arabia', '966'], ['Qatar', '974'], ['Kuwait', '965'], ['Oman', '968'], ['Bahrain', '973'], ['Singapore', '65'], ['Malaysia', '60'], ['Indonesia', '62'],
  ['Philippines', '63'], ['Thailand', '66'], ['Vietnam', '84'], ['China', '86'], ['Hong Kong', '852'], ['Japan', '81'], ['South Korea', '82'], ['New Zealand', '64'], ['South Africa', '27'],
  ['Nigeria', '234'], ['Kenya', '254'], ['Egypt', '20'], ['Morocco', '212'], ['Ghana', '233'], ['Germany', '49'], ['France', '33'], ['Spain', '34'], ['Italy', '39'], ['Portugal', '351'],
  ['Netherlands', '31'], ['Belgium', '32'], ['Switzerland', '41'], ['Austria', '43'], ['Ireland', '353'], ['Sweden', '46'], ['Norway', '47'], ['Denmark', '45'], ['Finland', '358'], ['Poland', '48'],
  ['Turkey', '90'], ['Russia', '7'], ['Ukraine', '380'], ['Israel', '972'], ['Brazil', '55'], ['Mexico', '52'], ['Argentina', '54'], ['Colombia', '57'], ['Chile', '56'], ['Peru', '51'],
];

const mount: ToolMount = (root) => {
  ensureStyles({
    id: 'wa',
    css: `.wa-link{font-family:var(--mono);font-size:.9rem;padding:12px 14px;border-radius:12px;background:var(--surface-2);border:1.5px solid transparent;overflow-wrap:anywhere}
.wa-qr{display:grid;place-items:center;padding:16px;border-radius:var(--radius);background:#fff;color:#4a5f69}.wa-qr .tk-hint{color:inherit}
.wa-qr canvas{width:220px;height:220px;image-rendering:pixelated}
.wa-phone{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:8px}`,
  });
  const saved = persisted<{ cc: string; num: string; msg: string }>('wa:last', { cc: '91', num: '', msg: 'Hi! I found you online and have a question.' });
  const s0 = saved.get();
  const cc = select(
    [...COUNTRIES].sort((a, b) => a[0].localeCompare(b[0])).map(([n, c]) => ({ value: `${c}|${n}`, label: `${n} (+${c})` })),
    { value: `${s0.cc}|${COUNTRIES.find(([, c]) => c === s0.cc)?.[0] ?? 'India'}`, onChange: () => update() },
  );
  const num = input({ value: s0.num, placeholder: 'Phone number, e.g. 98765 43210', attrs: { inputmode: 'tel', autocomplete: 'tel-national' } });
  const msg = textarea({ rows: 5, value: s0.msg, placeholder: 'Optional message that will be pre-filled in the chat' });
  const noNumber = checkbox('No phone number (let people pick a contact)', { checked: false, onChange: () => update() });
  const status = h('div');
  const linkEl = h('div', { class: 'wa-link' });
  const qrBox = h('div', { class: 'wa-qr' });
  const code = codePanel('Embed');
  let link = '';
  for (const el of [num, msg]) el.addEventListener('input', debounce(update, 100));

  async function update() {
    const [code1] = cc.value.split('|');
    let digits = num.value.replace(/\D/g, '');
    // Allow pasting full international numbers like +91 98765 43210 or 0091…
    if (num.value.trim().startsWith('+') || digits.startsWith('00')) digits = digits.replace(/^00/, '');
    else if (digits) digits = code1 + digits.replace(/^0+/, '');
    saved.set({ cc: code1, num: num.value, msg: msg.value });
    const text = msg.value.trim();
    const q = text ? `?text=${encodeURIComponent(text)}` : '';
    const hasNum = !noNumber.input.checked;
    num.disabled = !hasNum;
    cc.disabled = !hasNum;
    if (hasNum && (digits.length < 8 || digits.length > 15)) {
      setChildren(status, notice(digits ? 'That number looks too short or too long. Enter the number without the country code, or paste it in full international format (+…).' : 'Enter a phone number to create your link.', digits ? 'warn' : 'info'));
      link = '';
    } else {
      setChildren(status);
      link = `https://wa.me/${hasNum ? digits : ''}${q}`;
    }
    linkEl.textContent = link || '—';
    if (!link) {
      setChildren(qrBox, h('span', { class: 'tk-hint' }, 'QR code appears here'));
      code.update([]);
      return;
    }
    const QR: any = (await import('qrcode')).default ?? (await import('qrcode'));
    const c = document.createElement('canvas');
    await QR.toCanvas(c, link, { width: 600, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#ffffff' } });
    c.style.width = c.style.height = '240px';
    setChildren(qrBox, c);
    code.update([
      { label: 'HTML link', code: `<a href="${link}" target="_blank" rel="noopener">Chat on WhatsApp</a>`, filename: '', plain: true },
      { label: 'Markdown', code: `[Chat on WhatsApp](${link})`, filename: '', plain: true },
      { label: 'Classic API URL', code: `https://api.whatsapp.com/send?${hasNum ? `phone=${digits}` : ''}${text ? `${hasNum ? '&' : ''}text=${encodeURIComponent(text)}` : ''}`, filename: '', plain: true },
    ]);
  }
  const open = button('Open link', { icon: 'external-link', onClick: () => link && window.open(link, '_blank', 'noopener') });
  const pngBtn = button('PNG', {
    size: 'sm',
    icon: 'download',
    onClick: async () => {
      const c = qrBox.querySelector('canvas');
      if (c) downloadBlob(await canvasToBlob(c), 'whatsapp-qr.png');
    },
  });
  const svgBtn = button('SVG', {
    size: 'sm',
    icon: 'download',
    onClick: async () => {
      if (!link) return;
      const QR: any = (await import('qrcode')).default ?? (await import('qrcode'));
      downloadText(await QR.toString(link, { type: 'svg', margin: 2 }), 'whatsapp-qr.svg', 'image/svg+xml');
    },
  });
  root.append(
    stack(
      sideLayout(
        panel(
          'Chat details',
          h('div', { class: 'tk-col' }, h('div', { class: 'wa-phone' }, field('Country code', cc), field('Phone number', num)), noNumber, status, field('Pre-filled message', msg, 'Line breaks and emoji are fine.')),
        ),
        h(
          'div',
          { class: 'tk-col' },
          panel({ title: 'Your link', actions: [copyButton(() => link, 'Copy link'), open] }, linkEl, h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Anyone who opens this link starts a WhatsApp chat with this number. Nothing is sent until they press send.')),
          panel({ title: 'QR code', actions: [pngBtn, svgBtn] }, qrBox),
          code.el,
        ),
      ),
    ),
  );
  update();
};

export default mount;
