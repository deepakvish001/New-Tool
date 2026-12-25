import type { ToolMount } from '../types';
import { h, stack, panel, setChildren, notice, button, downloadBlob, canvasToBlob, copyButton, input, previewBox, debounce, toast } from '../../lib/ui';
import { renderOptions, type OptionSpec } from '../../lib/options';
import { inr } from './_fin';
import { buildUpiUri, VPA_RE } from './_upi';
import type { QRCodeToStringOptions } from 'qrcode';


const fields: OptionSpec[] = [
  { key: 'vpa', label: 'UPI ID (VPA)', type: 'text', default: 'shopname@okaxis', placeholder: 'name@bank', mono: true, hint: 'Your UPI ID, e.g. 9876543210@ybl or shop@okhdfcbank' },
  { key: 'name', label: 'Payee name', type: 'text', default: 'Sharma General Store', placeholder: 'Name shown to the payer' },
  { key: 'amount', label: 'Amount (₹, optional)', type: 'number', min: 0, step: 0.01, placeholder: 'Leave empty to let the payer enter it' },
  { key: 'note', label: 'Note / purpose (optional)', type: 'text', default: '', placeholder: 'e.g. Order #1024' },
  { key: 'advanced', label: 'Advanced (merchant fields)', type: 'checkbox', default: false },
  { key: 'tr', label: 'Transaction reference (tr)', type: 'text', default: '', mono: true, showIf: (v) => v.advanced, hint: 'Your own order/invoice ID. Merchants only.' },
  { key: 'mc', label: 'Merchant category code (mc)', type: 'text', default: '', mono: true, showIf: (v) => v.advanced, hint: '4-digit MCC, e.g. 5411 for grocery. Merchants only.' },
  { key: 'color', label: 'QR colour', type: 'color', default: '#111827' },
  { key: 'ecc', label: 'Error correction', type: 'select', options: [{ value: 'L', label: 'Low (7%)' }, { value: 'M', label: 'Medium (15%)' }, { value: 'Q', label: 'Quartile (25%)' }, { value: 'H', label: 'High (30%)' }], default: 'M' },
];

function drawCard(qr: HTMLCanvasElement, v: { name: string; vpa: string; amount?: number; note?: string }, color: string): HTMLCanvasElement {
  const W = 900;
  const H = 1260;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, W, H);
  // Header band
  g.fillStyle = color;
  g.fillRect(0, 0, W, 170);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.font = '700 58px Inter, system-ui, sans-serif';
  g.fillText('Scan to pay', W / 2, 92);
  g.font = '500 30px Inter, system-ui, sans-serif';
  g.fillText('with any UPI app', W / 2, 142);
  // QR
  const size = 640;
  g.imageSmoothingEnabled = false;
  g.drawImage(qr, (W - size) / 2, 215, size, size);
  g.fillStyle = '#111827';
  g.font = '700 46px Inter, system-ui, sans-serif';
  const fit = (text: string, max: number) => {
    let t = text;
    while (g.measureText(t).width > max && t.length > 4) t = t.slice(0, -2);
    return t === text ? t : t + '…';
  };
  g.fillText(fit(v.name || 'Payee', W - 100), W / 2, 935);
  g.font = '500 34px "JetBrains Mono", ui-monospace, monospace';
  g.fillStyle = '#4b5563';
  g.fillText(fit(v.vpa, W - 100), W / 2, 990);
  let y = 1060;
  if (v.amount && v.amount > 0) {
    g.font = '800 56px Inter, system-ui, sans-serif';
    g.fillStyle = color;
    g.fillText(inr(v.amount, 2), W / 2, y);
    y += 56;
  }
  if (v.note) {
    g.font = '400 30px Inter, system-ui, sans-serif';
    g.fillStyle = '#4b5563';
    g.fillText(fit(v.note, W - 100), W / 2, y);
  }
  g.font = '500 24px Inter, system-ui, sans-serif';
  g.fillStyle = '#9ca3af';
  g.fillText('GPay · PhonePe · Paytm · BHIM · any bank app', W / 2, H - 40);
  return c;
}

function printCanvas(c: HTMLCanvasElement) {
  const url = c.toDataURL('image/png');
  const frame = h('iframe', { style: 'position:fixed;right:0;bottom:0;width:0;height:0;border:0', title: 'print' });
  document.body.append(frame);
  const doc = frame.contentDocument!;
  doc.open();
  doc.write('<!doctype html><title>UPI QR</title><style>@page{margin:12mm}body{margin:0;display:grid;place-items:center;height:100vh}img{max-width:100%;max-height:100vh}</style>');
  doc.close();
  const img = doc.createElement('img');
  img.onload = () => {
    frame.contentWindow!.focus();
    frame.contentWindow!.print();
    setTimeout(() => frame.remove(), 60_000); // phones print later than they answer
  };
  img.src = url;
  doc.body.append(img);
}

const mount: ToolMount = async (root) => {
  const QR = (await import('qrcode')).default;
  const out = h('div', { class: 'tk-col' });
  const opts = renderOptions(fields, debounce(() => update().catch((e) => setChildren(out, notice(e?.message ?? String(e), 'error'))), 120), { stack: true });
  let last: { qr: HTMLCanvasElement; card: HTMLCanvasElement; svg: string; uri: string } | null = null;

  async function update() {
    const v = opts.values;
    const problems: string[] = [];
    const vpa = String(v.vpa || '').trim();
    if (!vpa) problems.push('Enter your UPI ID.');
    else if (!VPA_RE.test(vpa)) problems.push('That UPI ID does not look valid. It should look like name@bank (letters, digits, dots, hyphens or underscores before @).');
    if (!String(v.name || '').trim()) problems.push('Enter the payee name (many UPI apps require it).');
    const amount = Number.isFinite(v.amount) ? Number(v.amount) : undefined;
    if (amount !== undefined && amount < 0) problems.push('Amount cannot be negative.');
    if (amount !== undefined && Math.round(amount * 100) !== amount * 100 && Math.abs(Math.round(amount * 100) - amount * 100) > 1e-6) problems.push('Use at most 2 decimals for the amount.');
    if (v.advanced && v.mc && !/^\d{4}$/.test(String(v.mc).trim())) problems.push('Merchant category code must be 4 digits.');
    if (problems.length) {
      last = null;
      setChildren(out, notice(h('div', null, problems.map((p) => h('div', null, p))), 'warn'));
      return;
    }
    const data = { vpa, name: String(v.name), amount, note: String(v.note || ''), tr: v.advanced ? String(v.tr || '') : '', mc: v.advanced ? String(v.mc || '') : '' };
    const uri = buildUpiUri(data);
    const qr = document.createElement('canvas');
    const qrOpts = { errorCorrectionLevel: v.ecc, margin: 2, width: 640, color: { dark: v.color, light: '#ffffff' } };
    await QR.toCanvas(qr, uri, qrOpts);
    const svg: string = await QR.toString(uri, { ...qrOpts, type: 'svg' } as QRCodeToStringOptions);
    const card = drawCard(qr, data, v.color);
    last = { qr, card, svg, uri };
    const uriField = input({ value: uri, readonly: true, mono: true });
    qr.style.width = '260px';
    qr.style.height = '260px';
    card.style.width = '100%';
    card.style.maxWidth = '340px';
    card.style.height = 'auto';
    setChildren(
      out,
      h(
        'div',
        { class: 'tk-grid-2' },
        h('div', { class: 'tk-col' }, h('strong', null, 'QR code'), previewBox(qr, true)),
        h('div', { class: 'tk-col' }, h('strong', null, 'Printable card'), previewBox(card, true)),
      ),
      h(
        'div',
        { class: 'tk-row' },
        button('QR (PNG)', { icon: 'download', variant: 'primary', size: 'sm', onClick: async () => downloadBlob(await canvasToBlob(last!.qr), 'upi-qr.png') }),
        button('QR (SVG)', { icon: 'download', size: 'sm', onClick: () => downloadBlob(new Blob([last!.svg], { type: 'image/svg+xml' }), 'upi-qr.svg') }),
        button('Card (PNG)', { icon: 'download', size: 'sm', onClick: async () => downloadBlob(await canvasToBlob(last!.card), 'upi-payment-card.png') }),
        button('Print card', { icon: 'printer', size: 'sm', onClick: () => printCanvas(last!.card) }),
      ),
      h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'UPI payment link'), h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, uriField, copyButton(() => uri))),
      amount && amount > 100000 ? notice('Most UPI apps limit a single payment to ₹1,00,000 (higher only for some categories). The payer may not be able to pay this amount in one go.', 'warn') : null,
      notice('Test the code by scanning it with your own UPI app before printing or sharing: the app should show the correct name and UPI ID. The QR is created in your browser; nothing is sent anywhere.', 'info'),
    );
  }

  root.append(stack(h('div', { class: 'tk-side' }, panel('Payment details', opts.el), panel('Your UPI QR code', out))));
  try {
    await update();
  } catch (e: any) {
    toast(e?.message ?? String(e), 'error');
  }
};

export default mount;
