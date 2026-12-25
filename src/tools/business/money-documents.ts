/** Delivery challan (PDF) and payment reminder writer. */
import type { ToolMount } from '../types';
import { h, stack, panel, notice, setChildren, textarea, copyButton, downloadButton, debounce, button, toast, sideLayout } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { currencyField, cur, todayISO, parseISODate } from '../utilities/_kit';
import { daysBetween } from '../utilities/_time';
import { documentTool } from './_doc';

const challan = documentTool({
  slug: 'delivery-challan-maker',
  title: 'DELIVERY CHALLAN',
  prefix: 'DC-',
  numberLabel: 'Challan #',
  fileBase: 'delivery-challan',
  fromLabel: 'Consignor',
  toLabel: 'Consignee',
  shipTo: 'optional',
  shipLabel: 'Deliver to',
  dateLabel: 'Challan date',
  dueLabel: null,
  refLabel: 'Vehicle / LR no.',
  refDefault: '',
  items: 'standard',
  totalLabel: 'Total value',
  defaultCurrency: 'INR',
  notesLabel: 'Reason for transport',
  notes: 'Job work / goods sent on approval / supply where the invoice follows.',
  terms: 'Goods received in good condition. Please sign and return one copy.',
  signatureLabel: 'Authorised signatory',
  signatureDefault: true,
  showPayment: false,
  footnote: 'This is a delivery challan, not a tax invoice.',
});

// ---------------------------------------------------------------------------
interface M { subject: string; body: string }
interface Ctx { to: string; me: string; biz: string; inv: string; amt: string; due: string; late: number; pay: string; phone: string; fee: string }
type Tone = 'before' | 'today' | 'soft' | 'firm' | 'final' | 'thanks';

const EN: Record<Tone, (c: Ctx) => M> = {
  before: (c) => ({ subject: `Invoice ${c.inv}: payment due on ${c.due}`, body: `Hi ${c.to},\n\nI hope you are doing well. This is a quick reminder that invoice ${c.inv} for ${c.amt} is due on ${c.due}.\n\nIf the payment is already on its way, please ignore this message. If you need a copy of the invoice or have any questions, just reply here.` }),
  today: (c) => ({ subject: `Invoice ${c.inv} is due today`, body: `Hi ${c.to},\n\nInvoice ${c.inv} for ${c.amt} is due today, ${c.due}.\n\nCould you please arrange the payment today, or let me know when to expect it?` }),
  soft: (c) => ({ subject: `Reminder: invoice ${c.inv} is ${c.late} day${c.late === 1 ? '' : 's'} overdue`, body: `Hi ${c.to},\n\nInvoice ${c.inv} for ${c.amt} was due on ${c.due}, and I have not received the payment yet. It may simply have been missed.\n\nCould you check and let me know when it will be paid? If something about the invoice is not right, tell me and I will sort it out quickly.` }),
  firm: (c) => ({ subject: `Overdue: invoice ${c.inv} for ${c.amt}`, body: `Dear ${c.to},\n\nInvoice ${c.inv} for ${c.amt} was due on ${c.due} and is now ${c.late} day${c.late === 1 ? '' : 's'} overdue. I have not received the payment or a reply to my earlier reminders.\n\nPlease pay the full amount within 7 days, or reply with a firm payment date.${c.fee}` }),
  final: (c) => ({ subject: `Final notice: invoice ${c.inv}, ${c.late} day${c.late === 1 ? '' : 's'} overdue`, body: `Dear ${c.to},\n\nThis is the final reminder for invoice ${c.inv} for ${c.amt}, which was due on ${c.due} and is ${c.late} day${c.late === 1 ? '' : 's'} overdue.\n\nIf the full amount is not received within 7 days of this message, I will pause all further work and may use the recovery options available to me, including legal steps.${c.fee}\n\nI would much rather settle this with you directly. Please contact me today if there is a problem.` }),
  thanks: (c) => ({ subject: `Payment received for invoice ${c.inv}`, body: `Hi ${c.to},\n\nThank you. I have received ${c.amt} for invoice ${c.inv}, and your account is up to date.\n\nIt was a pleasure working with you.` }),
};
const HI: Record<Tone, (c: Ctx) => M> = {
  before: (c) => ({ subject: `Invoice ${c.inv}: payment ${c.due} ko due hai`, body: `Namaste ${c.to} ji,\n\nAsha hai aap theek honge. Yaad dila raha tha ki invoice ${c.inv} ka payment ${c.amt}, ${c.due} ko due hai.\n\nAgar payment ho chuka hai to is message ko ignore karein. Invoice ki copy chahiye ho to bata dijiye.` }),
  today: (c) => ({ subject: `Invoice ${c.inv} ka payment aaj due hai`, body: `Namaste ${c.to} ji,\n\nInvoice ${c.inv} ka ${c.amt} payment aaj, ${c.due} ko due hai.\n\nKripya aaj payment kar dijiye, ya bata dijiye ki kab tak ho jayega.` }),
  soft: (c) => ({ subject: `Reminder: invoice ${c.inv} ka payment baaki hai`, body: `Namaste ${c.to} ji,\n\nInvoice ${c.inv} ka ${c.amt} payment ${c.due} ko due tha, jo abhi tak nahi mila hai. Shayad dhyan se reh gaya ho.\n\nKripya ek baar check karke bata dijiye ki payment kab tak hoga. Invoice mein koi dikkat ho to bhi bata dijiye.` }),
  firm: (c) => ({ subject: `Overdue: invoice ${c.inv}, ${c.amt}`, body: `Namaste ${c.to} ji,\n\nInvoice ${c.inv} ka ${c.amt} payment ${c.due} ko due tha aur ab ${c.late} din late ho chuka hai. Pehle ke reminders ka jawab bhi nahi mila.\n\nKripya 7 din ke andar poora payment karein, ya payment ki pakki date bata dein.${c.fee}` }),
  final: (c) => ({ subject: `Aakhri reminder: invoice ${c.inv}`, body: `Namaste ${c.to} ji,\n\nYeh invoice ${c.inv} ke ${c.amt} payment ka aakhri reminder hai. Payment ${c.due} ko due tha aur ${c.late} din late hai.\n\nAgar 7 din mein poora payment nahi mila to aage ka kaam rok diya jayega aur kanooni kadam bhi uthaya ja sakta hai.${c.fee}\n\nKoi samasya ho to aaj hi baat kar lijiye, taaki hum mil kar hal nikaal sakein.` }),
  thanks: (c) => ({ subject: `Invoice ${c.inv} ka payment mil gaya`, body: `Namaste ${c.to} ji,\n\nDhanyavaad! Invoice ${c.inv} ka ${c.amt} payment mil gaya hai. Aapka account clear hai.\n\nAapke saath kaam karke achha laga.` }),
};

const reminder: ToolMount = (root) => {
  const opts = renderOptions(
    [
      { key: 'tone', label: 'Message', type: 'select', options: [{ value: 'auto', label: 'Choose by due date' }, { value: 'before', label: 'Before the due date' }, { value: 'today', label: 'Due today' }, { value: 'soft', label: 'Friendly overdue' }, { value: 'firm', label: 'Firm overdue' }, { value: 'final', label: 'Final notice' }, { value: 'thanks', label: 'Payment received' }], default: 'auto' },
      { key: 'lang', label: 'Language', type: 'segmented', options: [{ value: 'en', label: 'English' }, { value: 'hi', label: 'Hinglish' }], default: 'en' },
      { key: 'form', label: 'Send by', type: 'segmented', options: [{ value: 'mail', label: 'Email' }, { value: 'wa', label: 'WhatsApp / SMS' }], default: 'mail' },
      { key: 'to', label: 'Customer name', type: 'text', default: 'Rohan' },
      { key: 'inv', label: 'Invoice number', type: 'text', default: 'INV-0042' },
      { key: 'amt', label: 'Amount', type: 'number', default: 24500, min: 0 },
      currencyField('INR'),
      { key: 'due', label: 'Due date', type: 'date', default: todayISO(-9) },
      { key: 'pay', label: 'How to pay (UPI, bank or link)', type: 'textarea', rows: 2, default: '', placeholder: 'UPI: name@bank' },
      { key: 'fee', label: 'Late fee, if in your terms (% per month)', type: 'number', min: 0, placeholder: 'Optional' },
      { key: 'me', label: 'Your name', type: 'text', default: '', placeholder: 'Your name' },
      { key: 'biz', label: 'Business name', type: 'text', default: '', placeholder: 'Optional' },
      { key: 'phone', label: 'Customer WhatsApp number (optional)', type: 'text', default: '', placeholder: '+91 98765 43210' },
    ],
    debounce(() => run(), 80),
    { stack: true },
  );
  const msg = textarea({ rows: 16 });
  const sub = h('input', { class: 'tk-input', type: 'text', 'aria-label': 'Subject' }) as HTMLInputElement;
  const subRow = h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, sub, copyButton(() => sub.value));
  const info = h('div');
  const send = button('Open in email', {
    variant: 'primary',
    icon: 'mail',
    onClick: () => {
      const v = opts.values;
      if (v.form === 'mail') {
        location.href = `mailto:?subject=${encodeURIComponent(sub.value)}&body=${encodeURIComponent(msg.value)}`;
        return;
      }
      const p = String(v.phone).replace(/\D/g, '');
      if (p && (p.length < 8 || p.length > 15)) return toast('Enter the number with its country code, or leave it empty', 'error');
      window.open(`https://wa.me/${p}?text=${encodeURIComponent(msg.value)}`, '_blank', 'noopener');
    },
  });
  function run() {
    const v = opts.values;
    const due = parseISODate(v.due);
    if (!due) return setChildren(info, notice('Pick the due date.', 'warn'));
    if (!(v.amt > 0)) return setChildren(info, notice('Enter the amount.', 'warn'));
    const late = daysBetween(due, parseISODate(todayISO())!);
    const auto: Tone = late < 0 ? 'before' : late === 0 ? 'today' : late <= 14 ? 'soft' : late <= 30 ? 'firm' : 'final';
    const tone: Tone = v.tone === 'auto' ? auto : v.tone;
    if (late <= 0 && ['soft', 'firm', 'final'].includes(tone)) return setChildren(info, notice('The due date has not passed yet, so an overdue message does not fit. Change the date or the message type.', 'warn'));
    const hi = v.lang === 'hi';
    const fee = v.fee > 0 && late > 0 ? (v.amt * v.fee * late) / 3000 : 0;
    const feeTxt = fee ? (hi ? ` Terms ke hisaab se ${v.fee}% per month late fee lagti hai, jo aaj tak ${cur(fee, v.currency)} hai.` : ` Our terms include a late fee of ${v.fee}% per month, which is ${cur(fee, v.currency)} so far.`) : '';
    const m = (hi ? HI : EN)[tone]({ to: String(v.to).trim() || (hi ? 'Sir/Madam' : 'there'), me: v.me, biz: v.biz, inv: String(v.inv).trim() || '—', amt: cur(v.amt, v.currency), due: due.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), late, pay: v.pay, phone: v.phone, fee: feeTxt });
    const pay = String(v.pay).trim() && tone !== 'thanks' ? `\n\n${hi ? 'Payment details' : 'You can pay here'}:\n${String(v.pay).trim()}` : '';
    const sign = [String(v.me).trim(), String(v.biz).trim()].filter(Boolean).join('\n');
    const end = `\n\n${hi ? 'Dhanyavaad' : tone === 'firm' || tone === 'final' ? 'Regards' : 'Thank you'}${sign ? `,\n${sign}` : ''}`;
    sub.value = m.subject;
    subRow.hidden = v.form !== 'mail';
    msg.value = v.form === 'mail' ? m.body + pay + end : (m.body + pay + end).replace(/\n{3,}/g, '\n\n');
    send.querySelector('span:last-child')?.replaceChildren(v.form === 'mail' ? 'Open in email' : 'Open WhatsApp');
    setChildren(info, h('div', { class: 'tk-hint' }, late > 0 ? `${late} day${late === 1 ? '' : 's'} overdue.` : late === 0 ? 'Due today.' : `Due in ${-late} day${late === -1 ? '' : 's'}.`, ' You can edit the text before you send it.'));
  }
  root.append(
    stack(
      sideLayout(
        panel('Details', opts.el),
        panel({ title: 'Your message', actions: [copyButton(() => msg.value), downloadButton('Download', () => (subRow.hidden ? '' : `Subject: ${sub.value}\n\n`) + msg.value, 'payment-reminder.txt')] }, h('div', { class: 'tk-col' }, subRow, msg, info, h('div', { class: 'tk-row' }, send))),
      ),
    ),
  );
  run();
};

export default { 'delivery-challan-maker': challan, 'payment-reminder-writer': reminder };
