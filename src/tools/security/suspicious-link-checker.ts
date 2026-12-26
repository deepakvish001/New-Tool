/** Suspicious link checker: warning signs in a link or message, read from the text alone. Nothing is opened or sent. */
import { h, stack, panel, row, button, dropzone, notice, badge, kv, setChildren, textarea, debounce, copyButton, loadImage, createCanvas, icon } from '../../lib/ui';
import type { ToolMount } from '../types';
import { analyse, type LinkReport, type Report, type Sign } from './_links-core';

const SAMPLES = [
  'Dear customer, your SBI YONO account will be blocked today. Update your PAN now: http://sbi-kyc-update.example.com/login',
  'Dear consumer, your electricity will be disconnected tonight at 9:30 pm because last month\'s bill was not updated. Call our officer 98765 43210 immediately.',
  'Part time job: like YouTube videos and earn Rs 3000 per day. No experience. Join https://t.me/example_jobs',
  'https://www.google.com/url?q=https://amazon-gift.example.net/claim',
];

async function readQr(file: File): Promise<string | null> {
  const mod: any = await import('jsqr');
  const jsQR = mod.default?.default ?? mod.default ?? mod;
  const img = await loadImage(file);
  const long = Math.max(img.naturalWidth, img.naturalHeight);
  try {
    for (const side of [1000, 1800, 600, 2600, 350]) {
      const k = side / long;
      if (k > 3 && side !== 1000) continue;
      const c = createCanvas(img.naturalWidth * k, img.naturalHeight * k);
      const g = c.getContext('2d', { willReadFrequently: true })!;
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      const d = g.getImageData(0, 0, c.width, c.height);
      const r = jsQR(d.data, d.width, d.height, { inversionAttempts: 'attemptBoth' });
      if (r?.data) return r.data as string;
      await new Promise((done) => setTimeout(done)); // let the page breathe between tries
    }
    return null;
  } finally {
    URL.revokeObjectURL(img.src);
  }
}

const LABEL = { bad: ['Strong sign', 'bad'], warn: ['Sign', 'warn'], note: ['Good to know', ''] } as const;
const signCard = (x: Sign) =>
  h(
    'div',
    { style: 'display:grid;gap:5px;padding:12px 14px;border-radius:14px;background:var(--card)', dataset: { sign: x.id } },
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;align-items:center' }, badge(LABEL[x.weight][0], LABEL[x.weight][1]), h('strong', { style: 'flex:1 1 200px;overflow-wrap:anywhere' }, x.title)),
    h('div', { style: 'color:var(--text-2);overflow-wrap:anywhere' }, x.why),
    x.todo ? h('div', { style: 'overflow-wrap:anywhere' }, x.todo) : null,
  );

function linkText(l: LinkReport) {
  const cut = (t: string, n: number) => (t.length > n ? t.slice(0, n) + '…' : t);
  return h(
    'div',
    { class: 'tk-mono', style: 'padding:12px 14px;border-radius:14px;background:var(--field);overflow-wrap:anywhere;color:var(--text-2);-webkit-user-select:text;user-select:text', 'data-no-translate': true },
    l.domain
      ? [cut(l.before, 300), h('b', { style: 'color:var(--text);background:var(--tint);border-radius:5px;padding:1px 4px' }, l.domain), cut(l.after, 300)]
      : cut(l.raw, 500),
  );
}

function linkPanel(l: LinkReport, n: number, many: boolean) {
  const facts: [string, any][] = [];
  const same = (t: string) => h('span', { 'data-no-translate': true, style: 'overflow-wrap:anywhere' }, t);
  if (l.domain) facts.push([l.kind === 'email' ? 'Domain of the sender' : 'Real domain', same(l.domain)]);
  if (l.owner) facts.push(['Known as a domain of', same(l.owner)]);
  if (l.pay) {
    facts.push(['Money goes to', same(l.pay.to || '—')], ['UPI ID', same(l.pay.id || '—')]);
    facts.push(['Amount', l.pay.amount ? same('₹ ' + l.pay.amount) : 'You type it yourself']);
    if (l.pay.note) facts.push(['Note', same(l.pay.note)]);
  }
  const name = l.kind === 'email' ? 'Email address' : l.kind === 'upi' ? 'Payment link' : 'Link';
  return panel(
    many ? `${name} ${n}` : name,
    linkText(l),
    facts.length ? kv(facts) : null,
    l.signs.length ? h('div', { style: 'display:grid;gap:8px' }, l.signs.map(signCard)) : h('div', { class: 'tk-hint' }, 'No warning signs in this address. That is not a guarantee.'),
  );
}

const HEAD = {
  strong: ['error', 'Strong warning signs. Do not open, pay or answer until you have checked it another way.'],
  some: ['warn', 'Some warning signs. Be careful and read the reasons below.'],
  none: ['info', 'No warning signs found. This is not a guarantee: a new or clever fraud can look normal.'],
} as const;

const mount: ToolMount = (root, ctx) => {
  const out = h('div', { class: 'tk-col', 'aria-live': 'polite', style: 'scroll-margin-top:calc(var(--header-h) + 12px)' });
  const qrMsg = h('div');
  const ta = textarea({ rows: 6, placeholder: 'Paste a link, SMS, WhatsApp message or email here', attrs: { 'aria-label': 'Link or message', maxlength: 60000 }, onInput: () => later() });
  let sample = 0;

  function show() {
    const text = ta.value.trim();
    if (!text) return setChildren(out);
    let r: Report;
    try {
      r = analyse(text);
    } catch (e) {
      console.warn(e);
      return setChildren(out, notice('This text could not be read. Paste only the link or the message.', 'error'));
    }
    const [kind, title] = HEAD[r.level];
    setChildren(
      out,
      notice(h('strong', null, title), kind),
      r.message.length ? panel('What the message does', h('div', { style: 'display:grid;gap:8px' }, r.message.map(signCard))) : null,
      r.left || ta.value.length >= 60000 ? notice('This text is very long. Only the first 30 links and the first 60,000 characters were checked.', 'warn') : null,
      r.links.map((l, i) => linkPanel(l, i + 1, r.links.length > 1)),
      !r.links.length ? h('div', { class: 'tk-hint' }, 'There is no link in this text. Only the words were checked.') : null,
      row(
        copyButton(() => {
          // Taken from the page, so it is in the language of the page. Dots in links are written [.] so nobody taps them.
          const lines = [...out.querySelectorAll<HTMLElement>('.tk-notice strong, [data-no-translate].tk-mono, [data-sign] strong')].map((e) =>
            e.classList.contains('tk-mono') ? '\n' + (e.textContent ?? '').replace(/\./g, '[.]').replace(/^http/i, 'hxxp') : (e.closest('[data-sign]') ? '- ' : '') + e.textContent,
          );
          return lines.join('\n').trim();
        }, 'Copy the result'),
      ),
    );
  }
  const later = debounce(show, 250);

  const drop = dropzone({
    accept: 'image/*',
    ctx,
    compact: true,
    label: 'Read a QR code from a picture',
    hint: 'Choose a photo or screenshot of the QR code. It is read on your device and not opened.',
    onFiles: async ([f]) => {
      if (!f) return;
      setChildren(qrMsg, notice('Reading the picture…', 'info'));
      try {
        const t = await readQr(f);
        if (!t) return setChildren(qrMsg, notice('No QR code was found in this picture. Cut the picture close around the code, or take a sharper photo.', 'warn'));
        setChildren(qrMsg, notice('The QR code was read. What it contains is in the box above.', 'success'));
        ta.value = t;
        show();
        out.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (e: any) {
        setChildren(qrMsg, notice(e?.message ?? 'Could not open this image.', 'error'));
      }
    },
  });

  const help = panel(
    'If you already clicked, paid or shared something',
    h(
      'ol',
      { style: 'margin:0;padding-left:20px;display:grid;gap:8px' },
      h('li', null, 'Money gone? Call 1930 at once. It is the national helpline for cyber fraud, and in the first hours the money can sometimes still be stopped.'),
      h('li', null, 'Call your bank on the number printed on your card and block the card, net banking or UPI.'),
      h('li', null, 'Write a complaint on cybercrime.gov.in. Type the address yourself. Keep screenshots, numbers and the payment reference.'),
      h('li', null, 'Nothing lost, only a false message or call? Report it under Chakshu on sancharsaathi.gov.in.'),
    ),
    h('a', { class: 'tk-btn', href: 'tel:1930', style: 'text-decoration:none' }, icon('phone'), h('span', null, 'Call 1930')),
  );

  root.append(
    stack(
      panel(
        { title: 'Link or message', actions: [
          button('Example', { size: 'sm', variant: 'ghost', onClick: () => { ta.value = SAMPLES[sample++ % SAMPLES.length]; setChildren(qrMsg); show(); } }),
          button('Clear', { size: 'sm', variant: 'ghost', icon: 'x', onClick: () => { ta.value = ''; setChildren(qrMsg); show(); ta.focus(); } }),
        ] },
        ta,
        h('div', { class: 'tk-hint' }, 'Copy the message without tapping the link: press long on it and choose Copy. The text stays on this page. It is not sent, opened or saved.'),
        drop,
        qrMsg,
      ),
      out,
      help,
    ),
  );
};

export default mount;
