/** Fill-in templates: professional emails and meeting agendas. */
import { tools, generatorTool } from '../../lib/factories';
import { h, stack, sideLayout, panel, row, col, field, input, textarea, select, button, copyButton, copyText, downloadButton, setChildren, toast, fmt } from '../../lib/ui';
import type { ToolMount } from '../types';

interface Tpl { id: string; group: string; name: string; subject: string; body: string }
/** {field|default value} marks a field. Long fields use {field|default|long}. */
const TPL: Tpl[] = [
  { id: 'leave', group: 'Work', name: 'Leave request', subject: 'Leave request: {From date|12 January} to {To date|14 January}', body: `I would like to request leave from {From date|12 January} to {To date|14 January} because of {Reason|a family function}.

{Colleague covering|Priya} will cover my work while I am away, and I will finish {Pending work|the monthly report} before I leave. You can reach me by phone for anything urgent.

Please let me know if these dates work for you.` },
  { id: 'sick', group: 'Work', name: 'Sick leave', subject: 'Sick leave on {Date|Monday, 5 January}', body: `I am not feeling well and will not be able to work on {Date|Monday, 5 January}. I expect to be back on {Return date|Tuesday, 6 January}.

{Colleague covering|Priya} can help with anything urgent. I will send a medical note if you need one.` },
  { id: 'resign', group: 'Work', name: 'Resignation', subject: 'Resignation: {Your full name|Asha Rao}', body: `Please accept this email as my formal resignation from my position as {Job title|Marketing Manager} at {Company|Acme Ltd}. My last working day will be {Last working day|31 January}, in line with my notice period.

Thank you for the opportunity to work with the team. I am glad to help with the handover and to document my current projects before I leave.

Please let me know the next steps for the exit process.` },
  { id: 'raise', group: 'Work', name: 'Salary review request', subject: 'Request for a salary review', body: `I would like to set up a time to discuss my salary. I have been in my role as {Job title|Marketing Manager} for {Time in role|18 months}.

In that time I have:
{Main results|- increased newsletter sign-ups by 40%\n- led the launch of two products\n- trained three new team members|long}

Based on these results and current market rates, I would like to discuss {Your request|a revised salary}. Would {Suggested time|Thursday afternoon} suit you for a short meeting?` },
  { id: 'status', group: 'Work', name: 'Project status update', subject: '{Project|Website redesign}: status update, {Date|5 January}', body: `Here is the latest on {Project|Website redesign}. Overall status: {Status|on track}.

Done:
{Done|- Home page design approved\n- Content for 12 pages written|long}

Next:
{Next steps|- Build the first five pages\n- Test on mobile|long}

Risks or blockers:
{Blockers|- Waiting for product photos|long}

The next update will be on {Next update|12 January}.` },
  { id: 'reminder', group: 'Work', name: 'Polite reminder', subject: 'Reminder: {Topic|feedback on the draft proposal}', body: `I am following up on {Topic|feedback on the draft proposal}, which I sent on {Date sent|2 January}.

Could you please reply by {Deadline|Friday, 9 January}? That will let us {Why it matters|send the final version to the client on time}.

If you need more time or information from me, please let me know.` },
  { id: 'meeting', group: 'Work', name: 'Meeting request', subject: 'Meeting request: {Topic|Q1 budget}', body: `Could we meet for {Length|30 minutes} to discuss {Topic|Q1 budget}? I would like to {Goal|agree on the spending limits for each team}.

I am free at these times:
{Time options|- Tuesday, 11:00 am\n- Wednesday, 3:00 pm|long}

Please pick one that suits you, or suggest another. We can meet {Place or link|on a video call}.` },
  { id: 'followup', group: 'Work', name: 'Follow-up after a meeting', subject: 'Notes and next steps: {Topic|Q1 budget}', body: `Thank you for your time on {Meeting date|Tuesday}. Here is a short summary of our discussion about {Topic|Q1 budget}.

Decisions:
{Decisions|- Marketing budget stays at the current level|long}

Actions:
{Actions|- Asha: send the revised sheet by Friday\n- Ravi: confirm vendor prices by Monday|long}

Please reply if I missed or misunderstood anything.` },
  { id: 'apply', group: 'Jobs', name: 'Job application', subject: 'Application for {Job title|Marketing Manager}: {Your full name|Asha Rao}', body: `I am applying for the {Job title|Marketing Manager} position at {Company|Acme Ltd}, which I found on {Where you found it|your careers page}.

I have {Experience|five years} of experience in {Field|digital marketing}. In my current role I {Best achievement|grew organic traffic from 20,000 to 90,000 visits a month}. I am interested in this position because {Why this company|your products solve a problem I know well}.

My CV is attached. I would be glad to discuss how I can help your team.` },
  { id: 'thanks', group: 'Jobs', name: 'Thank you after an interview', subject: 'Thank you: {Job title|Marketing Manager} interview', body: `Thank you for meeting me on {Interview date|Monday} to discuss the {Job title|Marketing Manager} role. I enjoyed learning about {Something you discussed|your plans for the new market}.

Our conversation confirmed my interest in the position. My experience with {Relevant experience|launching products in new regions} would help me contribute from the start.

Please let me know if you need anything else from me.` },
  { id: 'refer', group: 'Jobs', name: 'Reference request', subject: 'Could you be a reference for me?', body: `I hope you are well. I am applying for the position of {Job title|Marketing Manager} at {Company|Acme Ltd}, and I would be grateful if you could act as a reference.

We worked together on {Shared work|the 2025 product launch}, so you know my work on {Skills to mention|planning and client communication}. The employer may contact you around {When|the third week of January}.

If this is not convenient, I completely understand.` },
  { id: 'intro', group: 'Business', name: 'Business introduction', subject: '{Your company|Rao Design Studio}: {Offer in a few words|packaging design for food brands}', body: `My name is {Your full name|Asha Rao}, and I run {Your company|Rao Design Studio}. We help {Who you help|small food brands} with {Service|packaging and label design}.

I noticed {Why them|your new range of organic snacks}, and I think we could help you {Benefit|stand out on crowded shelves}. We recently worked with {Example client|a tea brand whose repeat orders rose after a redesign}.

Would you be open to a {Length|15-minute} call next week? If this is not relevant, just reply "no" and I will not write again.` },
  { id: 'invoice', group: 'Business', name: 'Payment reminder', subject: 'Invoice {Invoice number|INV-1042}: payment due {Due date|5 January}', body: `This is a reminder that invoice {Invoice number|INV-1042} for {Amount|₹24,500} was due on {Due date|5 January}. We have not yet received the payment.

Could you please arrange it by {New date|12 January}, or tell me when to expect it? I have attached a copy of the invoice.

If you have already paid, please ignore this message and send me the payment reference.` },
  { id: 'quote', group: 'Business', name: 'Request for a quote', subject: 'Quote request: {Product or service|500 printed boxes}', body: `We are looking for a supplier for {Product or service|500 printed boxes}. Please send us your best price for the following:

{Details|- Quantity: 500\n- Size: 20 × 15 × 8 cm\n- Delivery to Pune|long}

Please include taxes, delivery cost, delivery time and payment terms. We plan to decide by {Decision date|20 January}.` },
  { id: 'complaint', group: 'Business', name: 'Complaint', subject: 'Problem with order {Order number|45821}', body: `I am writing about order {Order number|45821}, placed on {Order date|28 December}. {What went wrong|The mixer arrived with a cracked jar and does not switch on}.

I would like {What you want|a replacement or a full refund} by {Deadline|15 January}. I have attached {Proof|photos and the invoice}.

Please confirm that you have received this complaint and tell me the next steps.` },
  { id: 'apology', group: 'Business', name: 'Apology to a customer', subject: 'Our apology for {Problem|the delay to your order}', body: `I am sorry about {Problem|the delay to your order}. This happened because {Cause|our courier partner missed two pickups}, and it should not have.

Here is what we have done: {Fix|your order left our warehouse today by express delivery and should arrive on Thursday}. {Goodwill|We have also refunded your delivery charge}.

If anything is still not right, reply to this email and I will handle it personally.` },
  { id: 'decline', group: 'Business', name: 'Polite refusal', subject: 'Re: {Topic|Your proposal}', body: `Thank you for {What they offered|sending us your proposal}. After looking at it carefully, we have decided not to go ahead {Timing|at this time}. The main reason is {Reason|that our budget for this year is already committed}.

I appreciate the time you put into this. {Door open|We will keep your details and may get in touch later in the year}.` },
];

const FIELD_RE = /\{([^{}|]+)\|([^{}|]*)(\|long)?\}/g;
const emailTool: ToolMount = (root) => {
  const values: Record<string, string> = {};
  const common = { to: 'Ms. Sharma', from: 'Asha Rao', greet: 'Dear', close: 'Kind regards', sign: '' };
  let tpl = TPL[0];
  const subject = input({});
  const body = textarea({ rows: 20 });
  const fieldsBox = h('div', { class: 'tk-col' });
  const fieldsOf = (t: Tpl) => {
    const m = new Map<string, { def: string; long: boolean }>();
    for (const x of (t.subject + '\n' + t.body).matchAll(FIELD_RE)) if (!m.has(x[1])) m.set(x[1], { def: x[2], long: !!x[3] });
    return m;
  };
  const fill = (s: string) => s.replace(FIELD_RE, (_m, k, d) => (values[k] ?? d).trim() || `[${k}]`);
  const render = () => {
    subject.value = fill(tpl.subject);
    const to = common.to.trim();
    const hello = `${common.greet}${to ? ' ' + to : common.greet === 'Dear' ? ' Sir or Madam' : ''},`;
    body.value = `${hello}\n\n${fill(tpl.body).replace(/(?<!\.)\.\.(?!\.)/g, ".")}\n\n${common.close},\n${common.from.trim() || '[Your name]'}${common.sign.trim() ? '\n' + common.sign.trim() : ''}`;
  };
  const drawFields = () => {
    setChildren(
      fieldsBox,
      [...fieldsOf(tpl)].map(([k, f]) => {
        const set = (v: string) => { values[k] = v; render(); };
        const v = values[k] ?? f.def;
        return field(k, f.long ? textarea({ rows: 3, value: v, onInput: set }) : input({ value: v, onInput: set }));
      }),
    );
    render();
  };
  const pick = select(TPL.map((t) => ({ value: t.id, label: t.name, group: t.group })), { value: tpl.id, onChange: (id) => { tpl = TPL.find((t) => t.id === id)!; drawFields(); } });
  const setC = (k: keyof typeof common) => (v: string) => { common[k] = v; render(); };
  const left = col(
    panel('Template', field('Type of email', pick)),
    panel(
      'People',
      field('Greeting', select(['Dear', 'Hello', 'Hi', 'Good morning'], { value: 'Dear', onChange: setC('greet') })),
      field('Recipient', input({ value: common.to, onInput: setC('to') })),
      field('Your name', input({ value: common.from, onInput: setC('from') })),
      field('Sign-off', select(['Kind regards', 'Best regards', 'Regards', 'Yours sincerely', 'Yours faithfully', 'Thank you', 'Many thanks'], { onChange: setC('close') })),
      field('Signature lines', textarea({ rows: 2, placeholder: 'Job title, phone…', onInput: setC('sign') })),
    ),
    panel('Details', fieldsBox),
  );
  const full = () => `Subject: ${subject.value}\n\n${body.value}`;
  const right = panel(
    {
      title: 'Your email',
      actions: [
        copyButton(() => body.value, 'Copy email'),
        downloadButton('Text', full, () => `${tpl.id}-email.txt`),
      ],
    },
    field('Subject', subject),
    row(button('Copy subject', { size: 'sm', icon: 'copy', onClick: async () => { await copyText(subject.value); toast('Subject copied'); } })),
    field('Message (you can edit it here)', body),
    row(
      button('Open in email app', {
        variant: 'primary',
        icon: 'mail',
        onClick: () => {
          const url = `mailto:?subject=${encodeURIComponent(subject.value)}&body=${encodeURIComponent(body.value.replace(/\n/g, '\r\n'))}`;
          if (url.length > 8000) return toast('This email is too long to open automatically. Copy it instead.', 'error');
          const a = h('a', { href: url });
          document.body.append(a);
          a.click();
          a.remove();
        },
      }),
    ),
    h('div', { class: 'tk-hint' }, 'Changing a field on the left rewrites the message, so make manual edits last.'),
  );
  root.append(stack(sideLayout(left, right)));
  drawFields();
};

// ---------------------------------------------------------------- agenda
interface AItem { topic: string; min: number; owner: string; at: string }
const clock = (m: number, h24: boolean) => {
  const t = ((m % 1440) + 1440) % 1440;
  const hh = Math.floor(t / 60);
  const mm = String(t % 60).padStart(2, '0');
  return h24 ? `${String(hh).padStart(2, '0')}:${mm}` : `${hh % 12 || 12}:${mm} ${hh < 12 ? 'am' : 'pm'}`;
};
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const PRESETS: Record<string, string> = {
  team: 'Welcome and goals | 5 | Asha\nUpdates from each team | 15 | Everyone\nBlockers and decisions needed | 15 | Ravi\nPlan for next week | 15 | Asha\nReview actions and owners | 5 | Asha',
  kickoff: 'Introductions | 10 | Everyone\nProject goals and success measures | 15 | Project lead\nScope: what is in and out | 15 | Project lead\nRoles and responsibilities | 10 | Project lead\nTimeline and milestones | 15 | Project lead\nRisks and questions | 15 | Everyone\nNext steps | 10 | Project lead',
  one: 'How are things going? | 10 | Employee\nProgress on current goals | 10 | Employee\nFeedback in both directions | 10 | Both\nGrowth and learning | 5 | Employee\nActions | 5 | Both',
  retro: 'Set the scene | 5 | Facilitator\nWhat went well | 15 | Everyone\nWhat did not go well | 15 | Everyone\nChoose the top three issues | 10 | Everyone\nAgree on improvements and owners | 15 | Facilitator',
  client: 'Introductions and agenda check | 5 | Account manager\nResults since the last meeting | 15 | Account manager\nClient feedback | 10 | Client\nPlans and proposals | 20 | Project lead\nDecisions and next steps | 10 | Account manager',
};
const agendaTool = generatorTool({
  outputLabel: 'Agenda',
  rows: 22,
  filename: 'meeting-agenda.txt',
  options: [
    { key: 'title', label: 'Meeting title', type: 'text', default: 'Weekly team meeting' },
    { key: 'date', label: 'Date', type: 'date', default: today() },
    { key: 'start', label: 'Start time', type: 'time', default: '10:00' },
    { key: 'place', label: 'Place or link', type: 'text', default: 'Meeting room 2' },
    { key: 'who', label: 'Attendees', type: 'text', default: 'Asha, Ravi, Meera, Kabir' },
    { key: 'goal', label: 'Goal of the meeting', type: 'textarea', rows: 2, default: 'Agree on priorities for next week and remove blockers.' },
    { key: 'preset', label: 'Agenda items', type: 'select', options: [{ value: 'team', label: 'Team meeting' }, { value: 'kickoff', label: 'Project kick-off' }, { value: 'one', label: 'One-to-one' }, { value: 'retro', label: 'Retrospective' }, { value: 'client', label: 'Client meeting' }, { value: 'own', label: 'My own items' }] },
    { key: 'items', label: 'Topic | minutes | owner (one per line)', type: 'textarea', rows: 7, default: PRESETS.team, showIf: (v) => v.preset === 'own', width: 'full' },
    { key: 'prep', label: 'Please prepare', type: 'textarea', rows: 2, default: 'Bring your top three priorities.' },
    { key: 'fmt', label: 'Format', type: 'segmented', options: [{ value: 'text', label: 'Plain text' }, { value: 'md', label: 'Markdown' }] },
    { key: 'h24', label: '24-hour clock', type: 'checkbox' },
    { key: 'notes', label: 'Add space for notes and actions', type: 'checkbox', default: true },
  ],
  generate: (o) => {
    const tm = /^(\d{1,2}):(\d{2})/.exec(o.start);
    if (!tm) throw new Error('Choose a start time.');
    let t = Number(tm[1]) * 60 + Number(tm[2]);
    const t0 = t;
    const src: string = o.preset === 'own' ? o.items : PRESETS[o.preset];
    const items: AItem[] = [];
    for (const l of src.split('\n')) {
      if (!l.trim()) continue;
      const p = l.split('|').map((x) => x.trim());
      const min = p[1] ? parseFloat(p[1]) : 10;
      if (!Number.isFinite(min) || min <= 0) throw new Error(`"${p[0]}" needs a length in minutes, for example: ${p[0]} | 10 | Asha`);
      items.push({ topic: p[0] || 'Topic', min: Math.round(min), owner: p[2] ?? '', at: `${clock(t, o.h24)} – ${clock(t + Math.round(min), o.h24)}` });
      t += Math.round(min);
    }
    if (!items.length) throw new Error('Add at least one agenda item.');
    const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(o.date);
    const date = d ? new Date(Number(d[1]), Number(d[2]) - 1, Number(d[3])).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
    const total = t - t0;
    const len = total >= 60 ? `${Math.floor(total / 60)} h${total % 60 ? ` ${total % 60} min` : ''}` : `${total} min`;
    const md = o.fmt === 'md';
    const L: string[] = [];
    const b = (s: string) => (md ? `**${s}**` : s);
    L.push(md ? `# ${o.title || 'Meeting'}` : (o.title || 'Meeting').toUpperCase(), '');
    if (date) L.push(`${b('Date:')} ${date}${md ? '  ' : ''}`);
    L.push(`${b('Time:')} ${clock(t0, o.h24)} – ${clock(t, o.h24)} (${len})${md ? '  ' : ''}`);
    if (o.place.trim()) L.push(`${b('Where:')} ${o.place.trim()}${md ? '  ' : ''}`);
    if (o.who.trim()) L.push(`${b('Attendees:')} ${o.who.trim()}`);
    const sec = (s: string) => L.push('', md ? `## ${s}` : s.toUpperCase(), ...(md ? [''] : []));
    if (o.goal.trim()) { sec('Goal'); L.push(o.goal.trim()); }
    if (o.prep.trim()) { sec('Please prepare'); L.push(o.prep.trim()); }
    sec('Agenda');
    const cell = (s: string) => s.replace(/\|/g, '\\|');
    if (md) L.push('| Time | Topic | Owner | Minutes |', '| --- | --- | --- | --- |', ...items.map((i) => `| ${i.at} | ${cell(i.topic)} | ${cell(i.owner)} | ${i.min} |`));
    else {
      const w = Math.max(...items.map((i) => i.at.length));
      items.forEach((i, k) => L.push(`${String(k + 1).padStart(2)}. ${i.at.padEnd(w)}  ${i.topic} (${i.min} min${i.owner ? `, ${i.owner}` : ''})`));
    }
    if (o.notes) {
      sec('Notes');
      items.forEach((i) => L.push(`- ${i.topic}: `));
      sec('Decisions');
      L.push('- ');
      sec('Actions');
      if (md) L.push('| Action | Owner | Due |', '| --- | --- | --- |', '|  |  |  |');
      else L.push('- [ ] Action – owner – due date', '- [ ] ', '- [ ] ');
    }
    return { text: L.join('\n'), filename: md ? 'meeting-agenda.md' : 'meeting-agenda.txt', stats: [{ label: 'Total length', value: len }, { label: 'Items', value: fmt(items.length) }, { label: 'Ends at', value: clock(t, o.h24) }] };
  },
});

export default tools({ 'email-template-generator': emailTool, 'meeting-agenda-generator': agendaTool });
