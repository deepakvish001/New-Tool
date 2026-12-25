/** Rent receipts (PDF) and cheque printing helper. */
import type { ToolMount } from '../types';
import { tools } from '../../lib/factories';
import { renderOptions, type OptionSpec } from '../../lib/options';
import { button, busy, canvasToBlob, copyButton, createCanvas, debounce, downloadBlob, fmt, h, notice, panel, row, setChildren, stack, statGrid, toast } from '../../lib/ui';
import { inr, need } from './_fin';
import { fyLabel, isoToday, num, positive } from './_indiafin-ui';
import { rupeesInWords } from './_words';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Devanagari", sans-serif';

/** Split text to fit a width, breaking very long words. */
function wrap(g: CanvasRenderingContext2D, text: string, width: number): string[] {
  const out: string[] = [];
  let line = '';
  for (let word of text.split(/\s+/).filter(Boolean)) {
    while (g.measureText(word).width > width && word.length > 1) {
      let n = word.length - 1;
      while (n > 1 && g.measureText(word.slice(0, n)).width > width) n--;
      if (line) out.push(line);
      line = '';
      out.push(word.slice(0, n));
      word = word.slice(n);
    }
    const t = line ? `${line} ${word}` : word;
    if (g.measureText(t).width > width && line) {
      out.push(line);
      line = word;
    } else line = t;
  }
  if (line) out.push(line);
  return out;
}

const thisYear = () => {
  const [y, m] = isoToday().split('-').map(Number);
  return m >= 4 ? y : y - 1;
};
const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

interface Receipt {
  no: string;
  month: string;
  period: string;
  date: string;
}

const rentReceipt: ToolMount = (root) => {
  const y = thisYear();
  const fields: OptionSpec[] = [
    { key: 'tenant', label: 'Tenant name', type: 'text', default: 'Rahul Verma' },
    { key: 'landlord', label: 'Landlord name', type: 'text', default: 'Sunita Mehta' },
    { key: 'pan', label: 'Landlord PAN (optional)', type: 'text', default: '', placeholder: 'ABCDE1234F', mono: true, hint: 'Employers ask for it when rent is over ₹1 lakh a year.' },
    { key: 'address', label: 'Address of rented property', type: 'textarea', rows: 2, default: 'Flat 302, Green Residency, Baner Road, Pune 411045' },
    { key: 'rent', label: 'Monthly rent (₹)', type: 'number', default: 18000, min: 0 },
    { key: 'from', label: 'First month', type: 'month', default: `${y}-04` },
    { key: 'to', label: 'Last month', type: 'month', default: `${y + 1}-03` },
    { key: 'mode', label: 'Paid by', type: 'select', options: ['Bank transfer', 'UPI', 'Cash', 'Cheque'], default: 'Bank transfer' },
    { key: 'day', label: 'Receipt date', type: 'select', options: [{ value: 'first', label: '1st of the month' }, { value: 'fifth', label: '5th of the month' }, { value: 'last', label: 'Last day of the month' }, { value: 'blank', label: 'Leave blank' }], default: 'last' },
    { key: 'start', label: 'First receipt number', type: 'number', default: 1, min: 1, step: 1 },
    { key: 'stamp', label: 'Show revenue stamp box', type: 'checkbox', default: true },
  ];
  const preview = h('div', { class: 'tk-col' });
  const info = h('div', { class: 'tk-col' });
  const S = 2; // canvas pixels per layout unit; layout is 827 × 1169 (A4 at 100 dpi)

  function build(v: Record<string, any>) {
    const tenant = String(v.tenant).trim();
    const landlord = String(v.landlord).trim();
    const address = String(v.address).trim();
    need(!!tenant, 'Enter the tenant name.');
    need(!!landlord, 'Enter the landlord name.');
    need(!!address, 'Enter the address of the rented property.');
    need(tenant.length <= 90 && landlord.length <= 90, 'Names can have up to 90 characters.');
    need(address.length <= 220, 'The address can have up to 220 characters so it fits on the receipt.');
    const rent = positive(v.rent, 'the monthly rent', 1e9);
    const pan = String(v.pan).trim().toUpperCase();
    need(!pan || PAN.test(pan), 'The PAN should look like ABCDE1234F, or leave it blank.');
    const a = /^(\d{4})-(\d{2})$/.exec(v.from);
    const b = /^(\d{4})-(\d{2})$/.exec(v.to);
    need(!!a && !!b, 'Choose the first and last month (YYYY-MM).');
    const m0 = +a![1] * 12 + +a![2] - 1;
    const n = +b![1] * 12 + +b![2] - m0;
    need(n >= 1, 'The last month is before the first month.');
    need(n <= 36, 'Make up to 36 receipts at a time.');
    const start = Math.round(num(v.start, 'the first receipt number', 1));
    const list: Receipt[] = [];
    for (let k = 0; k < n; k++) {
      const first = new Date(Math.floor((m0 + k) / 12), (m0 + k) % 12, 1);
      const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
      const f = (d: Date) => d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      const date = v.day === 'blank' ? '' : f(v.day === 'last' ? last : new Date(first.getFullYear(), first.getMonth(), v.day === 'fifth' ? 5 : 1));
      list.push({ no: String(start + k), month: first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }), period: `${f(first)} to ${f(last)}`, date });
    }
    return { tenant, landlord, address, rent, pan, list, mode: String(v.mode), stamp: !!v.stamp, blank: v.day === 'blank' };
  }
  type Data = ReturnType<typeof build>;

  function drawPage(d: Data, page: number): HTMLCanvasElement {
    const c = createCanvas(827 * S, 1169 * S);
    const g = c.getContext('2d')!;
    g.scale(S, S);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 827, 1169);
    d.list.slice(page * 3, page * 3 + 3).forEach((r, i) => {
      const x = 45;
      const top = 35 + i * 372;
      const w = 737;
      const H = 350;
      g.textBaseline = 'alphabetic';
      g.textAlign = 'left';
      g.strokeStyle = '#94a3b8';
      g.lineWidth = 1;
      g.strokeRect(x, top, w, H);
      g.fillStyle = '#0f172a';
      g.font = `700 20px ${FONT}`;
      g.fillText('RENT RECEIPT', x + 20, top + 34);
      g.font = `13px ${FONT}`;
      g.textAlign = 'right';
      g.fillText(`Receipt no. ${r.no}`, x + w - 20, top + 24);
      g.fillText(`Date: ${r.date || '____________'}`, x + w - 20, top + 43);
      g.textAlign = 'left';
      g.beginPath();
      g.moveTo(x, top + 56);
      g.lineTo(x + w, top + 56);
      g.stroke();
      g.font = `15px ${FONT}`;
      const text = `Received with thanks from ${d.tenant} the sum of ${inr(d.rent, Number.isInteger(d.rent) ? 0 : 2)} (${rupeesInWords(d.rent.toFixed(2))}) by ${d.mode === 'UPI' ? 'UPI' : d.mode.toLowerCase()} as rent for ${r.month} (${r.period}) for the property at:`;
      let ty = top + 84;
      for (const l of wrap(g, text, w - 40).slice(0, 5)) {
        g.fillText(l, x + 20, ty);
        ty += 23;
      }
      g.font = `600 15px ${FONT}`;
      ty += 3;
      for (const l of wrap(g, d.address, w - 40).slice(0, 3)) {
        g.fillText(l, x + 20, ty);
        ty += 21;
      }
      const by = top + H - 24;
      g.font = `700 24px ${FONT}`;
      g.fillText(inr(d.rent, Number.isInteger(d.rent) ? 0 : 2), x + 20, by - 26);
      g.font = `12px ${FONT}`;
      g.fillStyle = '#475569';
      g.fillText(`For ${r.month}`, x + 20, by - 6);
      if (d.stamp) {
        g.setLineDash([5, 4]);
        g.strokeRect(x + 330, by - 84, 76, 84);
        g.setLineDash([]);
        g.textAlign = 'center';
        g.fillText('Revenue', x + 368, by - 46);
        g.fillText('stamp', x + 368, by - 30);
      }
      g.textAlign = 'right';
      g.beginPath();
      g.moveTo(x + w - 260, by - 40);
      g.lineTo(x + w - 20, by - 40);
      g.stroke();
      g.fillText('Signature of landlord', x + w - 20, by - 45);
      g.fillStyle = '#0f172a';
      // Use a smaller size for long names instead of squeezing the letters.
      let size = 14;
      do g.font = `600 ${size}px ${FONT}`;
      while (g.measureText(d.landlord).width > 300 && --size > 9);
      g.fillText(d.landlord, x + w - 20, by - 20, 300);
      g.font = `13px ${FONT}`;
      if (d.pan) g.fillText(`PAN: ${d.pan}`, x + w - 20, by - 2);
    });
    return c;
  }

  let data: Data | null = null;
  const pdfBtn = button('Download PDF', {
    variant: 'primary',
    icon: 'download',
    onClick: () =>
      busy(pdfBtn, async () => {
        if (!data) return toast('Fix the details first.', 'error');
        try {
          const d = data;
          const { jsPDF } = await import('jspdf');
          const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
          const pages = Math.ceil(d.list.length / 3);
          for (let p = 0; p < pages; p++) {
            if (p) doc.addPage();
            doc.addImage(drawPage(d, p).toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297);
          }
          doc.save(`rent-receipts-${opts.values.from}-to-${opts.values.to}.pdf`);
        } catch (e: any) {
          toast(e?.message ?? 'Could not create the PDF.', 'error');
        }
      }),
  });
  const update = () => {
    try {
      data = build(opts.values);
      const c = drawPage(data, 0);
      c.style.cssText = 'width:100%;height:auto;display:block;border:1px solid var(--border);border-radius:var(--radius)';
      c.setAttribute('role', 'img');
      c.setAttribute('aria-label', 'Preview of the first page of rent receipts');
      setChildren(preview, c);
      const total = data.rent * data.list.length;
      const pages = Math.ceil(data.list.length / 3);
      setChildren(
        info,
        statGrid([
          { label: 'Receipts', value: data.list.length, hint: `${pages} page${pages > 1 ? 's' : ''}, 3 per page` },
          { label: 'Total rent', value: inr(total) },
          { label: 'Period', value: opts.values.from.endsWith('-04') && data.list.length === 12 ? `FY ${fyLabel(Number(opts.values.from.slice(0, 4)))}` : `${data.list.length} months` },
        ]),
        data.rent * 12 > 1_00_000 && !data.pan ? notice('Rent is above ₹1 lakh a year. Your employer will usually need the landlord’s PAN for an HRA claim.', 'warn') : null,
        data.mode === 'Cash' && data.rent > 5000 ? notice('A cash receipt above ₹5,000 needs a ₹1 revenue stamp signed across by the landlord.', 'info') : null,
        data.rent > 50_000 ? notice('Rent above ₹50,000 a month may need TDS at 2% by the tenant (old section 194-IB).', 'info') : null,
      );
      pdfBtn.disabled = false;
    } catch (e: any) {
      data = null;
      setChildren(preview, notice(e?.message ?? 'Check the details.', 'warn'));
      setChildren(info);
      pdfBtn.disabled = true;
    }
  };
  const opts = renderOptions(fields, debounce(update, 200), { stack: true });
  root.append(
    h(
      'div',
      { class: 'tk-side' },
      panel('Receipt details', opts.el),
      h('div', { class: 'tk-col' }, info, panel({ title: 'First page preview', actions: [pdfBtn] }, preview), notice('Issue receipts only for rent that was really paid. The landlord must sign each one.', 'info')),
    ),
  );
  update();
};

const cheque: ToolMount = (root) => {
  // Layout in millimetres on a CTS-2010 size leaf (202 × 92 mm).
  const W = 202;
  const H = 92;
  const fields: OptionSpec[] = [
    { key: 'payee', label: 'Pay to', type: 'text', default: 'Asha Traders' },
    { key: 'amount', label: 'Amount (₹)', type: 'text', default: '125500.00', hint: 'Commas are fine.' },
    { key: 'date', label: 'Cheque date', type: 'date', default: isoToday() },
    { key: 'cross', label: 'Add “A/C payee only” crossing', type: 'checkbox', default: true },
    { key: 'bearer', label: 'Strike out “or bearer”', type: 'checkbox', default: true },
    { key: 'caps', label: 'Capital letters', type: 'checkbox', default: false },
    { key: 'size', label: 'Text size', type: 'range', min: 9, max: 15, step: 0.5, default: 12, unit: ' pt' },
    { key: 'dx', label: 'Move text right (mm)', type: 'number', default: 0, min: -30, max: 30, step: 0.5, hint: 'Use minus values to move left.' },
    { key: 'dy', label: 'Move text down (mm)', type: 'number', default: 0, min: -30, max: 30, step: 0.5, hint: 'Use minus values to move up.' },
  ];

  function build(v: Record<string, any>) {
    const raw = String(v.amount).replace(/[,\s₹]/g, '');
    need(/^\d{1,13}(\.\d{1,2})?$/.test(raw), 'Enter an amount like 125500 or 125500.50.');
    need(Number(raw) > 0, 'The amount must be more than zero.');
    let payee = String(v.payee).trim().replace(/\s+/g, ' ');
    need(!!payee, 'Enter who the cheque is payable to.');
    need(/^\d{4}-\d{2}-\d{2}$/.test(v.date), 'Choose the cheque date.');
    const [Y, M, D] = String(v.date).split('-');
    let words = rupeesInWords(raw, { style: 'prefix' }).replace(/^Rupees\s+/, '');
    if (v.caps) {
      payee = payee.toUpperCase();
      words = words.toUpperCase();
    }
    const [int, frac = ''] = raw.split('.');
    const paise = frac.padEnd(2, '0');
    const grouped = fmt(Number(int), 0, 'en-IN');
    return {
      payee,
      words,
      figure: `${grouped}${paise === '00' ? '/-' : `.${paise}`}`,
      digits: `${D}${M}${Y}`,
      date: v.date as string,
      size: v.size as number,
      dx: num(v.dx, 'the sideways shift', -30, 30),
      dy: num(v.dy, 'the vertical shift', -30, 30),
      cross: !!v.cross,
      bearer: !!v.bearer,
    };
  }
  type Data = ReturnType<typeof build>;

  function draw(d: Data, guide: boolean, scale: number): HTMLCanvasElement {
    const c = createCanvas(Math.round(W * scale), Math.round(H * scale));
    const g = c.getContext('2d')!;
    g.scale(scale, scale);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, W, H);
    const font = (pt: number, weight = 500) => (g.font = `${weight} ${(pt * 25.4) / 72}px ${FONT}`);
    if (guide) {
      g.fillStyle = '#f1f5f9';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#94a3b8';
      g.lineWidth = 0.25;
      g.strokeRect(0.5, 0.5, W - 1, H - 1);
      g.fillStyle = '#64748b';
      font(8);
      g.fillText('Sample layout for preview', 40, 10);
      g.fillText('Pay', 10, 24.5);
      g.fillText('or bearer', 181, 24.5);
      g.fillText('Rupees', 10, 33.5);
      const line = (x1: number, y: number, x2: number) => {
        g.beginPath();
        g.moveTo(x1, y);
        g.lineTo(x2, y);
        g.stroke();
      };
      line(17, 26, 179);
      line(23, 35, 192);
      line(10, 43.5, 146);
      line(148, 70, 194);
      g.strokeRect(150, 37.5, 44, 9);
      g.fillText('₹', 151.5, 43.5);
      g.fillText('Signature', 164, 74);
      for (let k = 0; k < 8; k++) g.strokeRect(155 + k * 5, 6, 5, 6.5);
      font(6);
      ['D', 'D', 'M', 'M', 'Y', 'Y', 'Y', 'Y'].forEach((ch, k) => g.fillText(ch, 156.8 + k * 5, 15.2));
      g.fillText('Keep this strip blank for the magnetic code', 72, 87);
      line(0, 78, W);
    }
    // Printed text
    g.save();
    g.translate(d.dx, d.dy);
    g.fillStyle = '#0f172a';
    g.strokeStyle = '#0f172a';
    font(d.size);
    g.textAlign = 'center';
    [...d.digits].forEach((ch, k) => g.fillText(ch, 157.5 + k * 5, 10.9));
    g.textAlign = 'left';
    g.fillText(d.payee, 19, 24.8, 158);
    // Shrink the words until they fit the two lines.
    let pt = d.size;
    let l1 = '';
    let l2 = '';
    for (; pt >= 6; pt -= 0.5) {
      font(pt);
      const toks = d.words.split(' ');
      l1 = '';
      while (toks.length && g.measureText(`${l1} ${toks[0]}`).width <= 166) l1 = `${l1} ${toks.shift()}`.trim();
      l2 = toks.join(' ');
      if (g.measureText(l2).width <= 133) break;
    }
    g.fillText(l1, 25, 33.8, 167);
    if (l2) g.fillText(l2, 11, 42.3, 134);
    font(d.size, 600);
    g.fillText(d.figure, 156, 43.7, 37);
    if (d.bearer) {
      g.lineWidth = 0.4;
      g.beginPath();
      g.moveTo(180, 23.5);
      g.lineTo(194, 23.5);
      g.stroke();
    }
    if (d.cross) {
      g.save();
      g.translate(6, 24);
      g.rotate(-Math.PI / 5);
      g.lineWidth = 0.35;
      g.beginPath();
      g.moveTo(-4, -4);
      g.lineTo(27, -4);
      g.moveTo(-4, 1);
      g.lineTo(27, 1);
      g.stroke();
      font(7.5, 600);
      g.fillText('A/C PAYEE ONLY', 0.5, -0.5);
      g.restore();
    }
    g.restore();
    return c;
  }

  const preview = h('div', { class: 'tk-col' });
  let data: Data | null = null;
  const pdf = button('Print sheet (PDF)', {
    variant: 'primary',
    icon: 'download',
    onClick: () =>
      busy(pdf, async () => {
        if (!data) return toast('Fix the details first.', 'error');
        try {
          const { jsPDF } = await import('jspdf');
          const doc = new jsPDF({ unit: 'mm', format: [W, H], orientation: 'landscape', compress: true });
          doc.addImage(draw(data, false, 11.811).toDataURL('image/png'), 'PNG', 0, 0, W, H);
          doc.save(`cheque-${data.date}.pdf`);
        } catch (e: any) {
          toast(e?.message ?? 'Could not create the PDF.', 'error');
        }
      }),
  });
  const png = button('Preview PNG', {
    icon: 'download',
    onClick: async () => {
      if (data) downloadBlob(await canvasToBlob(draw(data, true, 8)), `cheque-preview-${data.date}.png`);
    },
  });
  const update = () => {
    try {
      const d = (data = build(opts.values));
      const c = draw(d, true, 8);
      c.style.cssText = 'width:100%;height:auto;display:block;border-radius:var(--radius)';
      c.setAttribute('role', 'img');
      c.setAttribute('aria-label', 'Cheque layout preview');
      const age = (Date.now() - new Date(`${d.date}T00:00:00`).getTime()) / 86400000;
      const line = (label: string, text: string) =>
        h('div', { class: 'tk-row', style: 'justify-content:space-between;align-items:flex-start;gap:12px' }, h('div', { style: 'min-width:0;flex:1' }, h('div', { class: 'tk-hint' }, label), h('div', { style: 'overflow-wrap:anywhere;font-weight:600' }, text)), copyButton(() => text));
      setChildren(
        preview,
        c,
        line('Amount in words', d.words),
        line('Amount in figures', d.figure),
        line('Date boxes', [...d.digits].join(' ')),
        age > 90 ? notice('This date is more than 3 months old. Banks normally refuse cheques after 3 months.', 'warn') : age < -0.5 ? notice('This is a post-dated cheque. It can be paid only on or after the date shown.', 'info') : null,
      );
      pdf.disabled = png.disabled = false;
    } catch (e: any) {
      data = null;
      setChildren(preview, notice(e?.message ?? 'Check the details.', 'warn'));
      pdf.disabled = png.disabled = true;
    }
  };
  const opts = renderOptions(fields, debounce(update, 80), { stack: true });
  root.append(
    h(
      'div',
      { class: 'tk-side' },
      panel('Cheque details', opts.el),
      stack(
        panel({ title: 'Preview', actions: [row(png, pdf)] }, preview),
        notice('The print sheet holds only your text, at real size for a 202 × 92 mm leaf. Print at 100% scale on plain paper first, hold it against your cheque, then adjust the two “Move text” values. Layouts differ slightly between banks. You must sign the cheque by hand.', 'info'),
      ),
    ),
  );
  update();
};

export default tools({
  'rent-receipt-generator': rentReceipt,
  'cheque-printing-helper': cheque,
});
