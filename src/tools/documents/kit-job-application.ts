/** Job application kit: details, resume, cover letter, certificates, checks and the finished files on one page. */
import type { ToolMount } from '../types';
import {
  h, stack, panel, button, input, textarea, field, select, segmented, checkbox, dropzone, setChildren, notice, toast, icon, persisted, pickFiles,
  loadImage, downloadBlob, downloadZip, debounce, busy, progressBar, copyButton, copyText, formatBytes, type Child,
} from '../../lib/ui';
import { drawPage, isoToday, makePdf, type Doc, type RenderCtx } from './_docs-studio';
import { deva, loadFonts } from './_docs-draw';
import { THEMES, cover, resume } from './docs-letters';
import {
  blankKit, sampleKit, sampleLeft, pristineSample, draft, draftSummary, textOf, filled, items, langOf, validEmail, validPhone, resumeValues, letterValues, resumeText, letterText, fileBase, compareWords,
  type Kit, type Row, type OwnKey, type Lang,
} from './_kit-job-text';
import { ATTACH_ACCEPT, buildAll, closeAttachment, levelNote, openAttachment, type Att, type Output, type Part } from './_kit-job-files';

const STEPS = [
  { long: 'Your details', short: 'Details', sub: 'Fill this in once. Your resume, letter and email are all written from it.' },
  { long: 'Resume and letter', short: 'Resume', sub: 'Pick a layout for both and edit any wording you like.' },
  { long: 'Certificates', short: 'Files', sub: 'Add mark sheets, certificates or ID proof, then set the order of the final PDF.' },
  { long: 'Check', short: 'Check', sub: 'See what an employer would notice before you send it.' },
  { long: 'Download and send', short: 'Send', sub: 'Your files, each with its size, and a message to go with them.' },
];
const LAYOUTS = [
  { id: 'classic', letter: 'classic', label: 'Classic', hint: 'One column. Safest for online job portals.' },
  { id: 'sidebar', letter: 'side', label: 'Sidebar', hint: 'Contact and skills at the side.' },
  { id: 'band', letter: 'band', label: 'Header band', hint: 'Coloured header, two columns.' },
];
const LIMITS = [
  { value: '0', label: 'No size limit' },
  ...[200, 500].map((n) => ({ value: String(n * 1000), label: `Under ${n} KB` })),
  ...[1, 2, 5, 10, 20].map((n) => ({ value: String(n * 1e6), label: `Under ${n} MB` })),
];
const limitName = (n: number) => (n >= 1e6 ? `${n / 1e6} MB` : `${n / 1000} KB`);
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

interface Check {
  state: 'ok' | 'warn' | 'bad' | 'wait';
  title: string;
  detail?: string;
  fix?: { label: string; step: number; id?: string };
}

const CSS = `
.jk{display:flex;flex-direction:column;gap:20px}
.jk [hidden]{display:none!important}
.jk-top{display:flex;align-items:center;gap:12px;min-height:30px}
.jk-steps{list-style:none;margin:0;padding:14px 8px;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-lg)}
.jk-steps li{position:relative;margin:0;padding:0}
.jk-steps li+li::before{content:"";position:absolute;top:19px;right:calc(50% + 24px);width:calc(100% - 48px);height:2px;border-radius:2px;background:var(--border)}
.jk-steps li.past+li::before{background:var(--accent)}
.jk-step{position:relative;width:100%;border:0;background:none;font:inherit;color:var(--text-2);cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px 4px 2px;border-radius:var(--radius);text-align:center}
.jk-num{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:.88rem;font-variant-numeric:tabular-nums;border:1.5px solid var(--border-strong);background:var(--surface);color:var(--text-2);margin-bottom:4px;transition:background .15s,border-color .15s,color .15s}
.jk-num svg{width:16px;height:16px}
.jk-step:hover .jk-num{border-color:var(--accent)}
.jk-step.done .jk-num{background:var(--accent-soft);border-color:var(--accent-soft);color:var(--accent)}
.jk-step.attn .jk-num{background:var(--warning-soft);border-color:var(--warning-soft);color:var(--warning)}
.jk-step[aria-current] .jk-num{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.jk-step b{font-size:.88rem;font-weight:600;line-height:1.25}
.jk-step[aria-current] b{color:var(--text);font-weight:700}
.jk-step small{font-size:.76rem;color:var(--text-3);line-height:1.3;min-height:1.3em}
.jk-step.attn small{color:var(--warning)}
.jk-step .s{display:none}
.jk-head h2{font-size:1.3rem;line-height:1.25;margin:0;outline:none}
.jk-head p{margin:4px 0 0;color:var(--text-2);font-size:.92rem;max-width:62ch}
.jk-body{display:flex;flex-direction:column;gap:16px;animation:jk-in .18s ease-out}
@keyframes jk-in{from{opacity:0;transform:translateY(4px)}}
@media (prefers-reduced-motion:reduce){.jk-body{animation:none}}
.jk-nav{display:flex;align-items:center;gap:12px;position:sticky;bottom:0;z-index:5;background:var(--bg);border-top:1px solid var(--border);padding:12px 0;margin-top:4px}
.jk-nav .note{flex:1;font-size:.82rem;color:var(--text-3);text-align:right}
.jk-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}
.jk-colm{display:flex;flex-direction:column;gap:16px;min-width:0}
.jk-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 14px}
.jk-fields>.full{grid-column:1/-1}
.jk-err{font-size:.78rem;color:var(--danger)}
.jk .tk-textarea{min-height:0}
.jk [aria-invalid=true]{border-color:var(--danger)}
.jk-item{padding:14px 0;border-top:1px solid var(--border)}
.jk-item:first-child{border-top:0;padding-top:0}
.jk-item-h{display:flex;align-items:center;justify-content:space-between;min-height:30px;margin-bottom:6px;font-size:.82rem;font-weight:650;color:var(--text-2)}
.jk-item-h div{display:flex;gap:2px}
.jk-photo{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.jk-photo img{width:52px;height:60px;object-fit:cover;border-radius:var(--radius-sm);border:1px solid var(--border)}
.jk-make{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:16px;align-items:start}
.jk-prev{position:sticky;top:calc(var(--header-h) + 16px);background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius-lg);padding:16px;display:flex;flex-direction:column;gap:14px}
.jk-pages{display:flex;flex-direction:column;gap:14px;align-items:center;max-height:calc(100vh - 300px);min-height:380px;overflow:auto;border-radius:4px}
.jk-pages canvas{width:100%;max-width:560px;height:auto;display:block;box-shadow:0 1px 2px rgba(0,0,0,.16),0 6px 18px rgba(0,0,0,.1)}
.jk-lays{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.jk-lay{font:inherit;text-align:left;border:1.5px solid var(--border);background:var(--surface);color:var(--text);border-radius:var(--radius);padding:10px;cursor:pointer;display:flex;flex-direction:column;gap:8px}
.jk-lay canvas{width:100%;height:auto;border-radius:3px;border:1px solid var(--border)}
.jk-lay b{font-size:.86rem;font-weight:650;line-height:1.2}
.jk-lay small{font-size:.76rem;color:var(--text-3);line-height:1.35}
.jk-lay:hover{border-color:var(--border-strong)}
.jk-lay[aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.jk-cols{display:flex;gap:10px;flex-wrap:wrap}
.jk-col{width:36px;height:36px;border-radius:50%;border:2px solid var(--border);padding:0;cursor:pointer}
.jk-col[aria-pressed=true]{outline:2px solid var(--accent);outline-offset:2px}
.jk-more{border-top:1px solid var(--border);padding-top:12px}
.jk-more summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:8px;font-size:.88rem;font-weight:620;color:var(--text);min-height:32px;border-radius:var(--radius-sm)}
.jk-more summary::-webkit-details-marker{display:none}
.jk-more summary svg{width:16px;height:16px;color:var(--text-3);transition:transform .15s}
.jk-more[open] summary svg{transform:rotate(180deg)}
.jk-more summary span{font-weight:400;color:var(--text-3);font-size:.82rem}
.jk-more[open] .jk-fields{padding-top:10px}
.jk .tk-panel .tk-select{font-weight:500}
.jk-own{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:.8rem;color:var(--text-3);min-height:30px}
.jk-list{list-style:none;margin:0;padding:0}
.jk-file{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--border)}
.jk-file:first-child{border-top:0}
.jk-file[draggable=true]{cursor:grab}
.jk-file.drag{opacity:.45}
.jk-file.over{box-shadow:inset 0 2px 0 var(--accent)}
.jk-pos{width:20px;text-align:right;font-variant-numeric:tabular-nums;color:var(--text-3);font-size:.86rem;flex:none}
.jk-th{width:46px;height:56px;flex:none;display:grid;place-items:center;overflow:hidden;border-radius:var(--radius-xs);background:var(--surface-2);border:1px solid var(--border)}
.jk-th canvas{max-width:100%;max-height:100%;display:block}
.jk-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.jk-main strong{font-size:.92rem;font-weight:620;overflow-wrap:anywhere;line-height:1.35}
.jk-main small{font-size:.8rem;color:var(--text-3)}
.jk-main small.warn{color:var(--warning)}
.jk-main small.bad{color:var(--danger)}
.jk-main .tk-input{height:32px;max-width:420px;font-weight:600}
.jk-acts{display:flex;gap:4px;align-items:center;flex:none}
.jk-file>svg{width:20px;height:20px;flex:none;align-self:flex-start;margin-top:1px;color:var(--success)}
.jk-file>svg.warn{color:var(--warning)}.jk-file>svg.bad{color:var(--danger)}.jk-file>svg.none{color:var(--text-3)}
.jk-checks{list-style:none;margin:0;padding:0}
.jk-check{display:flex;gap:12px;align-items:flex-start;padding:11px 0;border-top:1px solid var(--border)}
.jk-check:first-child{border-top:0;padding-top:2px}
.jk-check>svg{width:20px;height:20px;flex:none;margin-top:1px}
.jk-check.ok>svg{color:var(--success)}.jk-check.warn>svg{color:var(--warning)}.jk-check.bad>svg{color:var(--danger)}.jk-check.wait>svg{color:var(--text-3)}
.jk-check div{flex:1;min-width:0}
.jk-check.ok{padding:9px 0}.jk-check.ok div{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 10px}
.jk-check strong{display:block;font-size:.92rem;font-weight:620;line-height:1.4}
.jk-check span.d{display:block;font-size:.83rem;color:var(--text-2);line-height:1.45;overflow-wrap:anywhere}
.jk-sum{font-size:1.02rem;font-weight:650;margin:0}
.jk-words{padding-top:6px}
.jk-words h4{font-size:.86rem;margin:0 0 8px;font-weight:650}
.jk-words>div+div{margin-top:18px}
.jk-chips+.tk-hint{margin:10px 0 0}
.jk .tk-drop-icon{flex:none}
.jk-chips{display:flex;flex-wrap:wrap;gap:8px}
.jk-chip{display:inline-flex;align-items:center;gap:6px;border-radius:99px;font-size:.84rem;line-height:1;padding:8px 12px;border:1px solid var(--border);background:var(--surface);color:var(--text)}
.jk-chip svg{width:14px;height:14px}
.jk-chip.yes{background:var(--success-soft);border-color:transparent;color:var(--success)}
.jk-chip.no{padding:0;overflow:hidden;gap:0}
.jk-chip.no button{border:0;background:none;font:inherit;color:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 6px 0 12px}
.jk-chip.no button+button{padding:0 10px 0 6px;color:var(--text-3)}
.jk-chip.no button:hover{background:var(--surface-2)}
.jk-big{display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding-bottom:14px;border-bottom:1px solid var(--border)}
.jk-big .tk-hint{flex:1;min-width:200px}
.jk-group{font-size:.82rem;font-weight:650;color:var(--text-2);margin:14px 0 2px}
.jk-attach{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}
@media (max-width:940px){.jk-make,.jk-two{grid-template-columns:minmax(0,1fr)}.jk-prev{position:static}.jk-pages{max-height:none;min-height:0}}
@media (max-width:620px){
.jk{gap:16px}
.jk-steps{padding:10px 2px 8px}
.jk-step small,.jk-step .l{display:none}.jk-step .s{display:inline}.jk-step b{font-size:.76rem}
.jk-fields{grid-template-columns:minmax(0,1fr)}
.jk-nav{position:static}.jk-nav .note{display:none}.jk-nav .primary{flex:1}
.jk-lay{padding:7px}.jk-lay small{display:none}
.jk-file{flex-wrap:wrap;row-gap:6px}.jk-file .jk-main{flex-basis:calc(100% - 96px)}
.jk-file .jk-acts{margin-left:82px}.jk-acts .tk-btn{min-width:40px;height:38px}
.jk-file.out{flex-wrap:nowrap}.jk-file.out .jk-main{flex-basis:0}.jk-file.out .jk-acts{margin-left:0}
.jk-file.out .jk-acts .tk-btn>span{display:none}
.jk-lays{gap:8px}
.jk .tk-input,.jk .tk-select,.jk .tk-textarea{font-size:16px}
.jk-check{flex-wrap:wrap}.jk-check .tk-btn{margin-left:32px}.jk-check div{flex-basis:calc(100% - 32px)}
.jk-big .tk-btn{width:100%}
}
`;
let styled = false;

const mount: ToolMount = async (root, ctx) => {
  if (!styled) {
    styled = true;
    document.head.append(h('style', null, CSS));
  }
  // ------------------------------------------------------------------ state
  const store = persisted<Partial<Kit> | null>('job-kit', null);
  const blank = blankKit();
  const saved = store.get() ?? {};
  let k: Kit = { ...blank, ...saved, own: { ...blank.own, ...(saved.own ?? {}) } };
  for (const key of ['exp', 'edu', 'projects', 'ignored', 'seen', 'lastFiles'] as const) if (!Array.isArray(k[key])) (k as any)[key] = blank[key];
  if (!LAYOUTS.some((l) => l.id === k.tpl)) k.tpl = 'classic';
  if (!THEMES[k.theme]) k.theme = 0;
  k.step = Math.min(STEPS.length - 1, Math.max(0, Math.floor(Number(k.step)) || 0));

  let photo: { img: HTMLImageElement; id: number } | null = null;
  let photoSeq = 0;
  let files: Att[] = [];
  /** 'letter', 'resume' and the ids of the added files */
  let order: string[] = k.letterFirst ? ['letter', 'resume'] : ['resume', 'letter'];
  let sent = false;
  let dirty = false;
  const flush = () => {
    if (!dirty) return;
    dirty = false;
    store.set(k);
  };
  const saveSoon = debounce(flush, 250);
  const save = () => {
    dirty = true;
    saveSoon();
  };
  // The last words typed must survive a quick reload or a phone switching apps.
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => document.hidden && flush());
  let leaving = false;
  addEventListener('beforeunload', (e) => {
    if ((files.length || photo) && !sent && !leaving) e.preventDefault();
  });

  let outputs: Output[] | null = null;
  let builtKey = '';
  let building = '';
  let buildError = '';
  let buildSeq = 0;
  let progress: [number, string] = [0, ''];
  let painted = 0;
  /** Repaints the parts of the open step that depend on the finished files. */
  let live: () => void = () => {};

  const renderCtx = (tpl: string): RenderCtx => {
    const [, m, a, bg] = THEMES[k.theme];
    return { t: { m, a, bg }, tpl, img: { photo: photo?.img }, qr: () => null };
  };
  const layout = () => LAYOUTS.find((l) => l.id === k.tpl) ?? LAYOUTS[0];
  const resumeDoc = (tpl = k.tpl): Doc => resume(resumeValues(k), renderCtx(tpl));
  const letterDoc = (): Doc => cover(letterValues(k), renderCtx(layout().letter));
  const parts = (): Part[] =>
    order.flatMap((id): Part[] => {
      if (id === 'letter') return k.withLetter ? [{ kind: 'letter', title: 'Cover letter', doc: letterDoc(), text: letterText(k) + k.name + textOf(k, 'to') }] : [];
      if (id === 'resume') return [{ kind: 'resume', title: 'Resume', doc: resumeDoc(), text: resumeText(k) + k.name }];
      const a = files.find((f) => f.id === id);
      return a ? [{ kind: 'file', title: a.name.trim() || 'Certificate', att: a }] : [];
    });

  // ------------------------------------------------------------------ building the files
  const buildKey = () => {
    const { step: _s, seen: _n, jd: _j, ignored: _i, mailTo: _m, send: _d, lastFiles: _l, own, ...rest } = k;
    return JSON.stringify([rest, own.subject, own.to, own.body, own.closing, order, files.map((f) => [f.id, f.name, f.rot]), photo?.id, isoToday()]);
  };
  async function ensureBuilt() {
    const key = buildKey();
    if (key === builtKey || key === building) return;
    const my = ++buildSeq;
    building = key;
    builtKey = '';
    outputs = null;
    buildError = '';
    progress = [0, 'Preparing your files'];
    live();
    try {
      const out = await buildAll(k, parts(), {
        progress: (f, label) => {
          if (my !== buildSeq) return;
          progress = [f, label];
          const now = Date.now();
          if (now - painted < 150) return;
          painted = now;
          live();
        },
        stopped: () => my !== buildSeq,
      });
      if (my !== buildSeq) return;
      outputs = out;
      builtKey = key;
    } catch (e: any) {
      if (my !== buildSeq) return;
      buildError = e?.message ?? 'The files could not be made.';
      builtKey = '';
    }
    building = '';
    live();
    paintSteps();
  }

  const openBlob = (b: Blob) => {
    const url = URL.createObjectURL(b);
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 120_000);
  };
  /** Certificates from an earlier visit that have not been added again. */
  const lost = () => (files.length ? 0 : k.lastFiles.length);

  // ------------------------------------------------------------------ checks
  const missing = () =>
    [
      [!k.name.trim(), 'name'], [!validPhone(k.phone), 'phone'], [!validEmail(k.email), 'email'], [!k.job.trim(), 'job'],
      [!filled(k.exp).length && !filled(k.edu).length, 'exp-0-role'],
    ].filter((x) => x[0]).map((x) => x[1] as string);

  function checks(): Check[] {
    const out: Check[] = [];
    const at = (label: string, step: number, id?: string) => ({ label, step, id });
    const left = sampleLeft(k);
    if (left.length) out.push({ state: 'bad', title: 'Sample text is still in the form', detail: `Replace or clear: ${left.map((x) => x.label).join(', ')}.`, fix: at('Edit', 0, left[0].id) });
    out.push(k.name.trim() ? { state: 'ok', title: 'Name', detail: k.name.trim() } : { state: 'bad', title: 'Your name is missing', fix: at('Add', 0, 'name') });
    out.push(
      validPhone(k.phone)
        ? { state: 'ok', title: 'Phone number', detail: k.phone.trim() }
        : { state: 'bad', title: k.phone.trim() ? 'The phone number looks wrong' : 'Phone number is missing', detail: k.phone.trim() ? `"${k.phone.trim()}" should have 10 to 15 digits.` : 'Most employers call first.', fix: at(k.phone.trim() ? 'Edit' : 'Add', 0, 'phone') },
    );
    out.push(
      validEmail(k.email)
        ? { state: 'ok', title: 'Email address', detail: k.email.trim() }
        : { state: 'bad', title: k.email.trim() ? 'The email address looks wrong' : 'Email address is missing', detail: k.email.trim() ? `Check "${k.email.trim()}" for typing mistakes.` : undefined, fix: at(k.email.trim() ? 'Edit' : 'Add', 0, 'email') },
    );
    if (!k.job.trim() || !k.company.trim())
      out.push({ state: k.job.trim() ? 'warn' : 'bad', title: `${!k.job.trim() ? 'The job you are applying for' : 'The company name'} is missing`, detail: 'It is used in the letter, the subject and the email.', fix: at('Add', 0, k.job.trim() ? 'company' : 'job') });
    const exp = filled(k.exp);
    if (!exp.length && !filled(k.edu).length) out.push({ state: 'bad', title: 'No work experience or education yet', fix: at('Add', 0, k.level === 'fresher' ? 'edu-0-degree' : 'exp-0-role') });
    const undated = exp.filter((e) => !e.dates?.trim()).length;
    if (undated) out.push({ state: 'warn', title: `${plural(undated, 'job')} without dates`, detail: 'Employers usually ask when you worked there.', fix: at('Add', 0, `exp-${k.exp.findIndex((e) => Object.values(e).some((x) => x?.trim()) && !e.dates?.trim())}-dates`) });

    const n = resumeDoc().pages.length;
    const good = k.level === 'fresher' ? 1 : 2;
    out.push(
      n <= good
        ? { state: 'ok', title: `Resume is ${plural(n, 'page')}`, detail: k.level === 'fresher' ? 'One page is right for a first job.' : 'One or two pages is right with work experience.' }
        : { state: n > good + 1 ? 'bad' : 'warn', title: `Resume is ${plural(n, 'page')}`, detail: `Aim for ${good === 1 ? 'one page' : 'two pages at most'}. Shorten older jobs or reduce the text size.`, fix: at('Edit', 1) },
    );
    if (k.withLetter) {
      const m = letterDoc().pages.length;
      out.push(m === 1 ? { state: 'ok', title: 'Cover letter fits on one page' } : { state: 'warn', title: `Cover letter is ${plural(m, 'page')}`, detail: 'Shorten the text so that it fits on one page.', fix: at('Edit', 1, 'body') });
      // A letter that was edited by hand does not follow later changes in the details.
      const gone = ([[k.company, 'body'], [k.job, 'subject']] as [string, OwnKey][])
        .filter(([x, key]) => x.trim() && k.own[key] !== null && ![k.own.body, k.own.subject].join(' ').toLowerCase().includes(x.trim().toLowerCase()))
        .map(([x]) => x.trim());
      if (gone.length) out.push({ state: 'warn', title: `The letter does not mention ${gone.join(' or ')}`, detail: 'You edited the letter, so it no longer follows your details. Check that it names the right job and company.', fix: at('Edit', 1, 'body') });
    }
    if (deva.test(resumeText(k) + k.name)) out.push({ state: 'warn', title: 'Hindi text is stored as a picture', detail: 'People can read it normally, but screening software cannot. For a large online portal, also keep an English version.' });
    const pages = files.reduce((s, f) => s + f.pages, 0);
    if (k.hadPhoto && !photo) out.push({ state: 'warn', title: 'Your photo has to be added again', detail: 'Photos are not stored, so it was lost when the page was closed.', fix: at('Add', 0, 'photo') });
    if (lost()) out.push({ state: 'bad', title: `${plural(lost(), 'certificate')} from last time ${lost() === 1 ? 'is' : 'are'} not in your files`, detail: 'Files are not stored when the page is closed. Add them again, or say that you do not need them.', fix: at('Add', 2) });
    else out.push({ state: 'ok', title: files.length ? `${plural(files.length, 'certificate')} added, ${plural(pages, 'page')}` : 'No certificates added', detail: files.length ? undefined : 'That is fine unless the employer asked for them.', fix: files.length ? undefined : at('Add', 2) });

    if (buildError) out.push({ state: 'bad', title: 'The files could not be made', detail: buildError, fix: at('Files', 2) });
    else if (!outputs) out.push({ state: 'wait', title: 'Measuring the file size', detail: progress[1] });
    else {
      const all = outputs[0];
      const over = outputs.filter((o) => !o.fits);
      const size = `The complete PDF is ${formatBytes(all.blob.size)}`;
      if (over.length) out.push({ state: 'bad', title: `${over.length === 1 ? over[0].title : plural(over.length, 'file')} over ${limitName(k.limit)}`, detail: `${size}. Leave out a certificate, use the separate files, or choose a larger limit.`, fix: at('Change limit', 4, 'limit') });
      else out.push({ state: all.level >= 4 ? 'warn' : 'ok', title: k.limit ? `Every file is under ${limitName(k.limit)}` : 'File size', detail: `${size}.${all.level ? ' ' + levelNote(all.level).replace(/([^.])$/, '$1.') : ''}`, fix: at('Change limit', 4, 'limit') });
    }
    return out;
  }
  const checkRow = (c: Check) =>
    h('li', { class: 'jk-check ' + c.state },
      icon(c.state === 'ok' ? 'circle-check' : c.state === 'warn' ? 'triangle-exclamation-point' : c.state === 'bad' ? 'circle-x' : 'loader-circle'),
      h('div', null,
        h('strong', null, h('span', { class: 'visually-hidden', style: 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)' }, c.state === 'ok' ? 'Passed: ' : c.state === 'bad' ? 'To fix: ' : c.state === 'warn' ? 'Look at: ' : ''), h('span', null, c.title)),
        c.detail ? h('span', { class: 'd' }, c.detail) : null),
      c.fix ? button(c.fix.label, { size: 'sm', variant: c.state === 'ok' ? 'ghost' : 'secondary', attrs: { 'aria-label': `${c.fix.label}: ${c.title}` }, onClick: () => go(c.fix!.step, c.fix!.id) }) : null,
    );

  // ------------------------------------------------------------------ frame
  const stepsEl = h('ol', { class: 'jk-steps', 'aria-label': 'Steps' });
  const title = h('h2', { tabindex: -1 });
  const sub = h('p');
  const body = h('div', { class: 'jk-body' });
  const back = button('Back', { icon: 'arrow-left', onClick: () => go(k.step - 1) });
  const next = button('Next', { variant: 'primary', onClick: () => go(k.step + 1) });
  const navNote = h('span', { class: 'note' });
  const nav = h('div', { class: 'jk-nav' }, back, navNote, next);

  function stepStatus(i: number): { cls: '' | 'done' | 'attn'; text: string } {
    const seen = k.seen.includes(i);
    if (i === 0) {
      const m = missing().length;
      if (m || sampleLeft(k).length) return { cls: k.seen.length > 1 ? 'attn' : '', text: m ? `${m} to fill` : 'Sample text' };
      return { cls: 'done', text: 'Complete' };
    }
    if (!seen) return { cls: '', text: i === 2 ? 'Optional' : '' };
    if (i === 1) return { cls: 'done', text: `${layout().label}${k.withLetter ? '' : ', no letter'}` };
    if (i === 2 && lost()) return { cls: 'attn', text: 'Add again' };
    if (i === 2) return { cls: 'done', text: files.length ? plural(files.length, 'file') : 'None added' };
    if (i === 3) {
      const c = checks();
      const bad = c.filter((x) => x.state === 'bad').length;
      const warn = c.filter((x) => x.state === 'warn').length;
      return bad ? { cls: 'attn', text: `${bad} to fix` } : { cls: 'done', text: warn ? `${warn} to look at` : 'All clear' };
    }
    return sent ? { cls: 'done', text: 'Downloaded' } : { cls: '', text: '' };
  }
  function paintSteps() {
    setChildren(stepsEl, STEPS.map((s, i) => {
      const st = stepStatus(i);
      const now = i === k.step;
      return h('li', { class: st.cls === 'done' ? 'past' : undefined },
        h('button', { type: 'button', class: `jk-step ${st.cls}`, 'aria-current': now ? 'step' : undefined, 'aria-label': `Step ${i + 1}: ${s.long}${st.text ? ', ' + st.text : ''}`, onClick: () => go(i) },
          h('span', { class: 'jk-num' }, st.cls === 'done' && !now ? icon('check') : String(i + 1)),
          h('b', null, h('span', { class: 'l' }, s.long), h('span', { class: 's' }, s.short)),
          h('small', null, st.text)));
    }));
  }
  const paintStepsSoon = debounce(() => paintSteps(), 200);
  const touched = () => {
    save();
    sent = false;
    paintStepsSoon();
  };

  const pages = [details, make, attach, check, send];
  /** The browser's Back button moves between steps instead of leaving the page with everything in it. */
  function go(i: number, focusId?: string, first = false, record = !first) {
    const from = k.step;
    k.step = Math.min(STEPS.length - 1, Math.max(0, i));
    if (!k.seen.includes(k.step)) k.seen.push(k.step);
    save();
    if (from !== k.step) {
      setChildren(addNote);
      if (record) history.pushState({ ...history.state, jobKit: k.step }, '');
    }
    live = () => {};
    title.textContent = STEPS[k.step].long;
    sub.textContent = STEPS[k.step].sub;
    const content = pages[k.step]();
    setChildren(body, content);
    body.style.animation = 'none';
    void body.offsetWidth;
    body.style.animation = '';
    back.style.visibility = k.step ? '' : 'hidden';
    next.hidden = k.step === STEPS.length - 1;
    const after = STEPS[k.step + 1];
    if (after) setChildren(next, h('span', null, `Next: ${after.long}`), icon('arrow-right'));
    navNote.textContent = 'Your text is saved in this browser. Files are not kept after you close the page.';
    paintSteps();
    if (first) return;
    const target = focusId ? document.getElementById('jk-' + focusId) : null;
    if (target) {
      target.scrollIntoView({ block: 'center' });
      target.focus({ preventScroll: true });
    } else {
      if (stepsEl.getBoundingClientRect().top < 70) scrollTo({ top: scrollY + stepsEl.getBoundingClientRect().top - 90 });
      title.focus({ preventScroll: true });
    }
  }

  // ------------------------------------------------------------------ step 1
  type TextKey = 'job' | 'company' | 'companyCity' | 'person' | 'source' | 'why' | 'avail' | 'name' | 'head' | 'phone' | 'email' | 'city' | 'link' | 'summary' | 'skills' | 'langs' | 'certs';
  function text(key: TextKey, label: string, o: { ph?: string; hint?: string; rows?: number; full?: boolean; type?: string; auto?: string; check?: (v: string) => string } = {}): HTMLElement {
    const set = (v: string) => {
      k[key] = v;
      touched();
    };
    const attrs = { id: 'jk-' + key, autocomplete: o.auto ?? 'off' };
    const el = o.rows ? textarea({ rows: o.rows, value: k[key], placeholder: o.ph, onInput: set, attrs }) : input({ value: k[key], placeholder: o.ph, type: o.type, onInput: set, attrs });
    const f = field(label, el, o.hint, o.full || o.rows ? 'full' : '');
    if (o.check) {
      const err = h('span', { class: 'jk-err', role: 'alert' });
      const test = () => {
        const msg = el.value.trim() ? o.check!(el.value) : '';
        err.textContent = msg;
        err.hidden = !msg;
        if (msg) el.setAttribute('aria-invalid', 'true');
        else el.removeAttribute('aria-invalid');
      };
      el.addEventListener('blur', test);
      el.addEventListener('input', () => el.hasAttribute('aria-invalid') && test());
      f.append(err);
      test();
    }
    return f;
  }
  type RowField = { key: string; label: string; ph?: string; rows?: number };
  function rowsEditor(key: 'exp' | 'edu' | 'projects', word: string, add: string, fields: RowField[]): HTMLElement {
    const box = h('div');
    const paint = (focus = -1) => {
      const rows: Row[] = k[key];
      const move = (i: number, d: number) => {
        rows.splice(i + d, 0, rows.splice(i, 1)[0]);
        touched();
        paint();
      };
      setChildren(box,
        rows.map((r, i) =>
          h('div', { class: 'jk-item' },
            rows.length > 1 || key === 'projects'
              ? h('div', { class: 'jk-item-h' }, h('span', null, `${word} ${i + 1}`), h('div', null,
                  i > 0 && button('', { icon: 'arrow-up', size: 'sm', variant: 'ghost', title: `Move ${word.toLowerCase()} ${i + 1} up`, onClick: () => move(i, -1) }),
                  i < rows.length - 1 && button('', { icon: 'arrow-down', size: 'sm', variant: 'ghost', title: `Move ${word.toLowerCase()} ${i + 1} down`, onClick: () => move(i, 1) }),
                  button('', { icon: 'trash', size: 'sm', variant: 'ghost', title: `Remove ${word.toLowerCase()} ${i + 1}`, onClick: () => (rows.splice(i, 1), touched(), paint()) })))
              : null,
            h('div', { class: 'jk-fields' }, fields.map((f) => {
              const set = (v: string) => {
                r[f.key] = v;
                touched();
              };
              const attrs = { id: `jk-${key}-${i}-${f.key}` };
              return field(f.label, f.rows ? textarea({ rows: f.rows, value: r[f.key], placeholder: f.ph, onInput: set, attrs }) : input({ value: r[f.key], placeholder: f.ph, onInput: set, attrs }), undefined, f.rows ? 'full' : '');
            })))),
        h('div', { style: rows.length ? 'padding-top:14px' : '' }, button(add, { icon: 'plus', size: 'sm', onClick: () => (rows.push({}), touched(), paint(rows.length - 1)) })),
      );
      if (focus >= 0) document.getElementById(`jk-${key}-${focus}-${fields[0].key}`)?.focus();
    };
    paint();
    return box;
  }
  function photoField(): HTMLElement {
    const box = h('div', { class: 'jk-photo' });
    const paint = () =>
      setChildren(box,
        photo ? h('img', { src: photo.img.src, alt: 'Your photo' }) : null,
        button(photo ? 'Change photo' : 'Add photo', {
          icon: 'image', size: 'sm', attrs: { id: 'jk-photo' },
          onClick: async () => {
            const [f] = await pickFiles('image/*');
            if (!f) return;
            try {
              photo = { img: await loadImage(f), id: ++photoSeq };
              k.hadPhoto = true;
              touched();
              paint();
            } catch {
              toast('This picture could not be opened. Use a JPG or PNG file.', 'error', 4000);
            }
          },
        }),
        photo ? button('Remove', { size: 'sm', variant: 'ghost', onClick: () => ((photo = null), (k.hadPhoto = false), touched(), paint()) })
          : k.hadPhoto ? [h('span', { class: 'jk-err' }, 'Photos are not stored. Add it again.'), button('Not needed', { size: 'sm', variant: 'ghost', onClick: () => ((k.hadPhoto = false), touched(), paint()) })]
          : h('span', { class: 'tk-hint' }, 'Only if the employer asks for one'));
    paint();
    return field('Photo (optional)', box, undefined, 'full');
  }
  function details(): Child {
    const sample = (l: Lang) => {
      const used = [k.name, k.job, k.company, k.email, k.phone, k.city, k.summary, k.skills, k.why].some((x) => x.trim()) || filled(k.exp).length || filled(k.edu).length || Object.values(k.own).some((x) => x !== null);
      if (used && !(pristineSample(k) && Object.values(k.own).every((x) => x === null)) && !confirm('Replace what you have typed with a sample?')) return;
      const keep = blankKit();
      k = { ...keep, ...sampleKit(l), tpl: k.tpl, theme: k.theme, paper: k.paper, limit: k.limit, seen: k.seen, lastFiles: k.lastFiles, hadPhoto: k.hadPhoto, jd: k.jd, letterFirst: k.letterFirst };
      go(0, undefined, true);
      toast('Sample added. Replace it with your own details before you send anything.', 'info', 4000);
    };
    const summary = text('summary', 'Two or three sentences at the top of your resume', { rows: 4, ph: 'What you do, how long you have done it and what you are good at' });
    const moreAboutJob = h('details', { class: 'jk-more' },
      h('summary', null, icon('chevron-down'), 'Make the letter personal', h('span', null, 'Optional')),
      h('div', { class: 'jk-fields' },
        text('person', 'Name of the person hiring', { ph: 'Ms Rao' }),
        text('companyCity', 'Company city', { ph: 'Pune' }),
        text('source', 'Where you found the job', { ph: 'LinkedIn, a friend, your careers page' }),
        text('avail', 'When you can join', { ph: 'within 30 days' }),
        text('why', 'Why this company?', { rows: 2, hint: 'One honest sentence. It goes into your cover letter.' })));
    (moreAboutJob as HTMLDetailsElement).open = [k.person, k.companyCity, k.source, k.avail, k.why].some((x) => x.trim());
    return [
      h('div', { class: 'tk-row between' },
        segmented([{ value: 'exp', label: 'I have work experience' }, { value: 'fresher', label: 'This is my first job' }], {
          value: k.level,
          onChange: (v) => {
            k.level = v as Kit['level'];
            touched();
            go(0, undefined, true);
          },
        }),
        h('div', { class: 'tk-row' }, h('span', { class: 'tk-hint' }, 'Try it with a sample:'), button('English', { size: 'sm', onClick: () => sample('en') }), button('हिन्दी', { size: 'sm', onClick: () => sample('hi') }))),
      h('div', { class: 'jk-two' },
        h('div', { class: 'jk-colm' },
          panel('The job', h('div', { class: 'jk-fields' },
            text('job', 'Job you are applying for', { ph: 'Accounts Executive' }),
            text('company', 'Company', { ph: 'Name of the employer' })),
            moreAboutJob),          panel('You', h('div', { class: 'jk-fields' },
            text('name', 'Full name', { auto: 'name' }),
            text('head', 'Title under your name', { ph: k.job.trim() || 'Accounts Assistant', hint: 'If empty, the job you are applying for is used.' }),
            text('phone', 'Phone', { type: 'tel', auto: 'tel', ph: '+91 98765 43210', check: (v) => (validPhone(v) ? '' : 'Enter 10 to 15 digits.') }),
            text('email', 'Email', { type: 'email', auto: 'email', ph: 'name@example.com', check: (v) => (validEmail(v) ? '' : 'This does not look like an email address.') }),
            text('city', 'City', { auto: 'address-level2' }),
            text('link', 'Profile or website (optional)', { ph: 'linkedin.com/in/yourname' }),
            photoField())),
          panel('Skills', h('div', { class: 'jk-fields' },
            text('skills', 'Skills, separated by commas', { rows: 2, ph: 'Tally, Excel, GST returns' }),
            text('langs', 'Languages you speak', { ph: 'Hindi, English', full: true }),
            text('certs', 'Courses and awards, one per line', { rows: 2 }))),
          panel('Summary', h('div', { class: 'jk-fields' }, summary),
            h('div', null, button('Write it from my details', {
              icon: 'pen-line', size: 'sm',
              onClick: () => {
                const s = draftSummary(k);
                if (!s) return toast('Fill in a job, education or skills first.');
                if (k.summary.trim() && k.summary.trim() !== s && !confirm('Replace your summary?')) return;
                k.summary = s;
                summary.querySelector('textarea')!.value = s;
                touched();
              },
            })))),
        h('div', { class: 'jk-colm' },
          panel(k.level === 'fresher' ? 'Internships or part-time work (optional)' : 'Work experience, newest first', rowsEditor('exp', 'Job', 'Add another job', [
            { key: 'role', label: 'Your role' }, { key: 'org', label: 'Company' }, { key: 'place', label: 'City' }, { key: 'dates', label: 'Dates', ph: 'Jan 2023 – Present' },
            { key: 'points', label: 'What you did, one point per line', rows: 3, ph: 'Prepared 250 invoices a month' },
          ])),
          panel('Education, highest first', rowsEditor('edu', 'Education', 'Add education', [
            { key: 'degree', label: 'Degree or class', ph: 'B.Com' }, { key: 'school', label: 'College or school' }, { key: 'dates', label: 'Years', ph: '2019 – 2022' }, { key: 'note', label: 'Marks (optional)', ph: '68%' },
          ])),
          panel('Projects (optional)', rowsEditor('projects', 'Project', 'Add project', [
            { key: 'name', label: 'Project' }, { key: 'link', label: 'Link or your part in it' }, { key: 'points', label: 'Details, one point per line', rows: 2 },
          ])))),
    ];
  }

  // ------------------------------------------------------------------ step 2
  let view: 'resume' | 'letter' = 'resume';
  function make(): Child {
    const pagesEl = h('div', { class: 'jk-pages', tabindex: 0, role: 'img', 'aria-label': 'Preview' });
    const info = h('span', { class: 'tk-hint' });
    const full = button('Full size', { icon: 'external-link', size: 'sm', title: 'Open this page as a PDF', onClick: () => openBlob(makePdf(view === 'resume' ? resumeDoc() : letterDoc())) });
    const side = h('div', { class: 'jk-colm' });
    const nothing = h('div', { hidden: true });
    const thumbs = LAYOUTS.map(() => h('span'));
    const paint = () => {
      if (!pagesEl.isConnected) return;
      const empty = view === 'letter' && !k.withLetter;
      const doc = view === 'resume' ? resumeDoc() : letterDoc();
      setChildren(nothing, view === 'resume' && !resumeText(k).trim() ? notice(h('div', null, h('div', null, 'Your resume is still empty. It fills up as you add your details.'), h('div', { style: 'margin-top:8px' }, button('Fill in my details', { size: 'sm', onClick: () => go(0) })))) : null);
      nothing.hidden = !nothing.firstChild;
      setChildren(pagesEl, empty ? h('p', { class: 'tk-hint', style: 'padding:40px 0' }, 'The cover letter is left out.') : doc.pages.slice(0, 6).map((_, i) => drawPage(doc, i, 1120 / doc.w)));
      full.hidden = empty;
      info.textContent = empty ? '' : plural(doc.pages.length, 'page');
    };
    const paintThumbs = () => {
      if (!pagesEl.isConnected) return;
      LAYOUTS.forEach((l, i) => {
        const doc = resumeDoc(l.id);
        setChildren(thumbs[i], drawPage({ ...doc, h: doc.w * 1.12 }, 0, 260 / doc.w));
      });
    };
    const lazyThumbs = debounce(paintThumbs, 500);
    const redraw = debounce(() => (paint(), lazyThumbs()), 140);
    const changed = () => {
      touched();
      redraw();
    };

    const layBtns = LAYOUTS.map((l, i) =>
      h('button', { type: 'button', class: 'jk-lay', onClick: () => ((k.tpl = l.id), mark(), changed()) }, thumbs[i], h('b', null, l.label), h('small', null, l.hint)));
    const colours = THEMES.map((x, i) =>
      h('button', { type: 'button', class: 'jk-col', title: x[0], 'aria-label': `Colour: ${x[0]}`, style: `background:linear-gradient(135deg,${x[1]} 0 55%,${x[2]} 55%)`, onClick: () => ((k.theme = i), mark(), changed()) }));
    const mark = () => {
      layBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(LAYOUTS[i].id === k.tpl)));
      colours.forEach((b, i) => b.setAttribute('aria-pressed', String(i === k.theme)));
    };
    mark();

    const own: { key: OwnKey; el: HTMLInputElement | HTMLTextAreaElement; state: HTMLElement }[] = [];
    const refreshOwn = () => own.forEach((o) => {
      if (document.activeElement !== o.el) o.el.value = textOf(k, o.key);
      o.state.hidden = k.own[o.key] === null;
    });
    const ownField = (key: OwnKey, label: string, rows = 0) => {
      const set = (v: string) => {
        k.own[key] = v;
        state.hidden = false;
        changed();
      };
      const attrs = { id: 'jk-' + key };
      const el = rows ? textarea({ rows, value: textOf(k, key), onInput: set, attrs }) : input({ value: textOf(k, key), onInput: set, attrs });
      const state = h('div', { class: 'jk-own' }, h('span', null, 'Edited by you, so it no longer follows your details.'),
        button('Draft it again', { icon: 'refresh-cw', size: 'sm', variant: 'ghost', onClick: () => {
          k.own[key] = null;
          el.value = draft(k, key);
          state.hidden = true;
          changed();
        } }));
      state.hidden = k.own[key] === null;
      own.push({ key, el, state });
      return h('div', { class: 'full' }, field(label, el), state);
    };
    const pick = (label: string, el: HTMLElement) => field(label, el);
    const buildSide = () => {
      own.length = 0;
      const size = select((view === 'resume' ? [8.5, 9, 9.5, 10, 10.5, 11] : [10, 10.5, 11, 11.5, 12]).map((n) => ({ value: String(n), label: `${n} pt` })), {
        value: String(view === 'resume' ? k.size : k.letterSize),
        onChange: (v) => (view === 'resume' ? (k.size = +v) : (k.letterSize = +v), changed()),
      });
      const common = h('div', { class: 'jk-fields' },
        pick('Text size', size),
        pick('Paper', select([{ value: 'a4', label: 'A4' }, { value: 'letter', label: 'US Letter' }], { value: k.paper, onChange: (v) => ((k.paper = v as Kit['paper']), changed()) })),
        pick(view === 'resume' ? 'Headings in' : 'Drafted in', select([{ value: 'en', label: 'English' }, { value: 'hi', label: 'हिन्दी (Hindi)' }], { value: langOf(k), onChange: (v) => ((k.lang = v as Lang), refreshOwn(), changed()) })),
        view === 'letter' ? pick('Date', input({ type: 'date', value: k.date || isoToday(), onInput: (v) => ((k.date = v === isoToday() ? '' : v), changed()) })) : null);
      setChildren(side,
        panel('Layout for both', h('div', { class: 'jk-lays' }, layBtns), h('div', { class: 'jk-cols' }, colours)),
        view === 'resume'
          ? panel({ title: 'Resume', actions: [button('Edit details', { icon: 'pen', size: 'sm', onClick: () => go(0) })] }, common)
          : panel('Cover letter',
              checkbox('Include a cover letter', { checked: k.withLetter, onChange: (v) => ((k.withLetter = v), buildSide(), changed()) }),
              k.withLetter ? [h('div', { class: 'jk-fields' }, ownField('to', 'To', 3), ownField('subject', 'Subject'), ownField('body', 'Letter', 15), ownField('closing', 'Closing')), common] : null),
      );
    };
    const tabsEl = segmented([{ value: 'resume', label: 'Resume' }, { value: 'letter', label: 'Cover letter' }], {
      value: view,
      onChange: (v) => {
        view = v as typeof view;
        buildSide();
        paint();
      },
    });
    buildSide();
    requestAnimationFrame(() => (paint(), paintThumbs()));
    return [
      h('div', null, tabsEl),
      h('div', { class: 'jk-make' }, side, h('div', { class: 'jk-prev' }, h('div', { class: 'tk-row between', style: 'flex-wrap:nowrap' }, h('strong', { style: 'font-size:.9rem;flex:1' }, 'Preview'), info, full), nothing, pagesEl)),
    ];
  }

  // ------------------------------------------------------------------ step 3
  const listEl = h('ul', { class: 'jk-list', 'aria-label': 'Order in the final PDF' });
  const addNote = h('div');
  async function addFiles(list: File[]) {
    const errors: string[] = [];
    setChildren(addNote, notice(`Opening ${plural(list.length, 'file')}…`));
    for (const f of list) {
      if (files.some((a) => a.file.name === f.name && a.file.size === f.size && a.file.lastModified === f.lastModified)) {
        errors.push(`"${f.name}" is already in the list.`);
        continue;
      }
      try {
        const a = await openAttachment(f);
        files.push(a);
        order.push(a.id);
        paintFiles();
      } catch (e: any) {
        const why = e?.message ?? 'It could not be opened.';
        errors.push(why.includes(f.name) ? why : `"${f.name}": ${why}`);
      }
    }
    if (files.length) {
      k.lastFiles = files.map((f) => f.name);
      body.querySelector('.jk-lost')?.remove();
    }
    touched();
    setChildren(addNote, errors.length ? notice(h('div', null, errors.map((e) => h('div', null, e))), 'error') : null);
    // The user may have moved on while a large file was still opening.
    if (k.step > 2) {
      ensureBuilt();
      if (errors.length) toast(errors.join(' '), 'error', 5000);
    }
  }
  const zone = dropzone({ accept: ATTACH_ACCEPT, multiple: true, ctx, compact: true, label: 'Add certificates (PDF or photo)', hint: 'Choose several at once, or drop them here. They stay on your device.', onFiles: addFiles });
  let dragging = '';
  function paintFiles() {
    const shown = order.filter((id) => id !== 'letter' || k.withLetter);
    const move = (id: string, to: number) => {
      const target = shown[to];
      if (!target || target === id) return;
      const from = order.indexOf(id);
      order.splice(from, 1);
      order.splice(order.indexOf(target) + (shown.indexOf(id) < to ? 1 : 0), 0, id);
      k.letterFirst = order.indexOf('letter') < order.indexOf('resume');
      touched();
      paintFiles();
    };
    const mini = (doc: Doc) => drawPage(doc, 0, 100 / doc.w);
    setChildren(listEl, shown.map((id, i) => {
      const a = files.find((f) => f.id === id);
      const doc = id === 'resume' ? resumeDoc() : id === 'letter' ? letterDoc() : null;
      const label = a ? a.name : id === 'resume' ? 'Resume' : 'Cover letter';
      if (a) a.thumb.style.transform = a.rot ? `rotate(${a.rot}deg)` : '';
      const li = h('li', { class: 'jk-file', draggable: 'true' },
        h('span', { class: 'jk-pos' }, String(i + 1)),
        h('span', { class: 'jk-th' }, a ? a.thumb : mini(doc!)),
        h('div', { class: 'jk-main' },
          a
            ? input({ value: a.name, attrs: { 'aria-label': 'Name of this file' }, onInput: (v) => {
                a.name = v;
                k.lastFiles = files.map((f) => f.name);
                touched();
              } })
            : h('strong', null, label),
          h('small', null, a ? `${a.src ? 'PDF' : 'Photo'} · ${plural(a.pages, 'page')} · ${formatBytes(a.file.size)}` : plural(doc!.pages.length, 'page'))),
        h('div', { class: 'jk-acts' },
          a ? button('', { icon: 'rotate-cw', size: 'sm', variant: 'ghost', title: `Turn ${label}`, onClick: () => ((a.rot = (a.rot + 90) % 360), touched(), paintFiles()) }) : null,
          button('', { icon: 'arrow-up', size: 'sm', variant: 'ghost', title: `Move ${label} up`, disabled: !i, onClick: () => move(id, i - 1) }),
          button('', { icon: 'arrow-down', size: 'sm', variant: 'ghost', title: `Move ${label} down`, disabled: i === shown.length - 1, onClick: () => move(id, i + 1) }),
          a
            ? button('', { icon: 'trash', size: 'sm', variant: 'ghost', title: `Remove ${label}`, onClick: () => {
                closeAttachment(a);
                files = files.filter((f) => f !== a);
                order = order.filter((x) => x !== id);
                k.lastFiles = files.map((f) => f.name);
                touched();
                paintFiles();
              } })
            : id === 'letter'
              ? button('', { icon: 'x', size: 'sm', variant: 'ghost', title: 'Leave out the cover letter', onClick: () => ((k.withLetter = false), touched(), paintFiles()) })
              : null));
      li.addEventListener('dragstart', (e) => {
        if ((e.target as HTMLElement).closest('input')) return e.preventDefault();
        dragging = id;
        li.classList.add('drag');
        e.dataTransfer?.setData('text/plain', label);
      });
      li.addEventListener('dragend', () => {
        dragging = '';
        li.classList.remove('drag');
      });
      li.addEventListener('dragover', (e) => {
        if (!dragging || dragging === id) return;
        e.preventDefault();
        li.classList.add('over');
      });
      li.addEventListener('dragleave', () => li.classList.remove('over'));
      li.addEventListener('drop', (e) => {
        if (!dragging) return;
        e.preventDefault();
        move(dragging, i);
      });
      return li;
    }));
    letterBack.hidden = k.withLetter;
  }
  const letterBack = button('Put the cover letter back', { icon: 'plus', size: 'sm', onClick: () => ((k.withLetter = true), touched(), paintFiles()) });
  function attach(): Child {
    paintFiles();
    return [
      lost()
        ? h('div', { class: 'jk-lost' }, notice(h('div', null, h('div', null, `Last time you added ${plural(lost(), 'file')}: ${k.lastFiles.join(', ')}. Files are never stored, so please add them again.`),
            h('div', { style: 'margin-top:8px' }, button('I do not need them', { size: 'sm', onClick: () => ((k.lastFiles = []), touched(), go(2, undefined, true)) }))), 'warn'))
        : null,
      zone, addNote,
      panel('Order in the final PDF', listEl, letterBack, h('div', { class: 'tk-hint' }, `${matchMedia('(pointer:coarse)').matches ? 'Use the arrows to change the order.' : 'Drag a row or use the arrows.'} Photos are placed on their own page. The name you give a file becomes its file name.`)),
    ];
  }

  // ------------------------------------------------------------------ step 4
  function check(): Child {
    const summary = h('p', { class: 'jk-sum', role: 'status' });
    const list = h('ul', { class: 'jk-checks' });
    const words = h('div', { class: 'jk-words' });
    const rank = { bad: 0, warn: 1, wait: 2, ok: 3 };
    live = () => {
      const c = checks().sort((a, b) => rank[a.state] - rank[b.state]);
      const bad = c.filter((x) => x.state === 'bad').length;
      const warn = c.filter((x) => x.state === 'warn').length;
      summary.textContent = bad ? `${plural(bad, 'thing')} to fix before you send this` : warn ? `Ready to send. ${plural(warn, 'point')} worth a look` : outputs ? 'Everything is in place' : 'Checking your application';
      setChildren(list, c.map(checkRow));
    };
    live();
    const paintWords = () => {
      if (!k.jd.trim()) return setChildren(words, h('p', { class: 'tk-hint', style: 'margin:0' }, 'Paste the job advertisement above to see which of its words your resume already uses.'));
      const list = compareWords(k.jd, resumeText(k), letterText(k), [...k.ignored, 'name:' + k.company, 'name:' + k.companyCity]);
      const [yes, letter, no] = (['resume', 'letter', 'none'] as const).map((w) => list.filter((x) => x.where === w));
      const add = (t: string) => {
        k.skills = [...items(k.skills), t].join(', ');
        touched();
        ensureBuilt();
        paintWords();
        toast(`"${t}" added to your skills`);
      };
      const chip = (w: (typeof list)[number]) =>
        h('span', { class: 'jk-chip no' },
          h('button', { type: 'button', title: 'Add to my skills', 'aria-label': `Add ${w.text} to my skills`, onClick: () => add(w.text) }, icon('plus'), h('span', { dataset: { noTranslate: '1' } }, w.text)),
          h('button', { type: 'button', title: 'Not relevant, hide it', 'aria-label': `Hide ${w.text}`, onClick: () => ((k.ignored = [...k.ignored, w.key]), save(), paintWords()) }, icon('x')));
      setChildren(words,
        !list.length ? h('p', { class: 'tk-hint' }, 'No distinctive words were found. Paste the full text of the advertisement.') : null,
        yes.length ? h('div', null, h('h4', null, `In your resume (${yes.length})`), h('div', { class: 'jk-chips' }, yes.map((w) => h('span', { class: 'jk-chip yes' }, icon('check'), h('span', { dataset: { noTranslate: '1' } }, w.text))))) : null,
        letter.length ? h('div', null, h('h4', null, `Only in your letter (${letter.length})`), h('div', { class: 'jk-chips' }, letter.map(chip))) : null,
        no.length ? h('div', null, h('h4', null, `Not in your resume or letter (${no.length})`), h('div', { class: 'jk-chips' }, no.map(chip)),
          h('p', { class: 'tk-hint' }, 'Press + to add a word to your skills, but only if it is true for you. Press × to hide one that does not matter.')) : null,
        k.ignored.length ? h('div', null, button(`Show ${plural(k.ignored.length, 'hidden word')}`, { size: 'sm', variant: 'ghost', onClick: () => ((k.ignored = []), save(), paintWords()) })) : null,
        list.length ? h('p', { class: 'tk-hint' }, 'This is a plain word comparison, not a score. Forms such as "report" and "reports" count as the same word. Common words are left out.') : null);
    };
    const jdSoon = debounce(paintWords, 250);
    paintWords();
    ensureBuilt();
    return h('div', { class: 'jk-two' },
      panel(null, summary, list),
      panel('Compare with the job advertisement',
        field('Text of the advertisement', textarea({ rows: 7, value: k.jd, placeholder: 'Paste the job description here', attrs: { id: 'jk-jd' }, onInput: (v) => ((k.jd = v), save(), jdSoon()) })),
        words));
  }

  // ------------------------------------------------------------------ step 5
  function send(): Child {
    const state = h('div');
    const list = h('div');
    const bar = progressBar();
    const zipBtn = button('Download everything (ZIP)', { icon: 'download', variant: 'primary', size: 'lg' });
    const zipNote = h('span', { class: 'tk-hint' });
    const checkBox = h('div');
    const limit = select(LIMITS, { value: String(k.limit), attrs: { id: 'jk-limit', 'aria-label': 'Size limit for each file' }, onChange: (v) => ((k.limit = +v), touched(), ensureBuilt()) });
    const emailName = 'Email.txt';
    const mailMark = icon('mail');
    mailMark.classList.add('none');

    const names = () => (outputs ? (k.send === 'one' ? [outputs[0].name] : outputs.slice(1).map((o) => o.name)) : []);
    const emailText = () => `${k.mailTo.trim() ? `To: ${k.mailTo.trim()}\n` : ''}Subject: ${textOf(k, 'mailSubject')}\n\n${textOf(k, 'mailBody', names())}\n`;
    const done = () => {
      sent = true;
      paintSteps();
    };
    const outRow = (o: Output) => {
      const note = levelNote(o.level);
      const mark = icon(!o.fits ? 'circle-x' : o.level >= 4 ? 'triangle-exclamation-point' : 'circle-check');
      mark.classList.add(!o.fits ? 'bad' : o.level >= 4 ? 'warn' : 'ok');
      return h('li', { class: 'jk-file out' },
        mark,
        h('div', { class: 'jk-main' },
          h('strong', { 'data-no-translate': true }, o.name),
          h('small', null, `${plural(o.pages, 'page')} · ${formatBytes(o.blob.size)}${k.limit && o.fits ? `, under ${limitName(k.limit)}` : ''}`),
          note && o.fits ? h('small', { class: o.level >= 4 ? 'warn' : '' }, note) : null,
          !o.fits ? h('small', { class: 'bad' }, `Still over ${limitName(k.limit)} at the lowest quality.${o.kind === 'all' ? ' Leave out a certificate or send the separate files.' : ' Try a smaller scan or a larger limit.'}`) : null),
        h('div', { class: 'jk-acts' },
          button('', { icon: 'eye', size: 'sm', variant: 'ghost', title: `Open ${o.name}`, onClick: () => openBlob(o.blob) }),
          button('Download', { size: 'sm', icon: 'download', attrs: { 'aria-label': `Download ${o.name}` }, onClick: () => (downloadBlob(o.blob, o.name), done()) })));
    };
    zipBtn.addEventListener('click', () => {
      if (!outputs) return;
      const [all, ...each] = outputs;
      busy(zipBtn, async () => {
        try {
          await downloadZip([{ name: all.name, data: all.blob }, ...each.map((o) => ({ name: `Separate files/${o.name}`, data: o.blob })), { name: emailName, data: emailText() }], `${fileBase(k)}-Application.zip`);
          done();
        } catch (e: any) {
          toast(e?.message ?? 'The ZIP could not be made', 'error');
        }
      }, 'Packing…');
    });

    // ---- email
    const asFiles = () => (outputs ? (k.send === 'one' ? [outputs[0]] : outputs.slice(1)).map((o) => new File([o.blob], o.name, { type: 'application/pdf' })) : []);
    /** Phones can hand the finished files straight to Gmail or WhatsApp. */
    const canShare = matchMedia('(pointer:coarse)').matches && !!navigator.canShare?.({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] });
    const share = async () => {
      if (!outputs) return toast('Your files are still being prepared.');
      try {
        await navigator.share({ files: asFiles(), title: textOf(k, 'mailSubject'), text: textOf(k, 'mailBody', names()) });
        done();
      } catch (e: any) {
        if (e?.name !== 'AbortError') toast('Sharing did not work. Download the files and attach them instead.', 'error', 4000);
      }
    };
    const mail: { key: OwnKey; el: HTMLInputElement | HTMLTextAreaElement; state: HTMLElement }[] = [];
    const mailField = (key: 'mailSubject' | 'mailBody', label: string, rows = 0) => {
      const set = (v: string) => {
        k.own[key] = v;
        st.hidden = false;
        save();
      };
      const attrs = { id: 'jk-' + key };
      const el = rows ? textarea({ rows, value: textOf(k, key, names()), onInput: set, attrs }) : input({ value: textOf(k, key), onInput: set, attrs });
      const st = h('div', { class: 'jk-own' }, h('span', null, 'Edited by you.'), button('Draft it again', { icon: 'refresh-cw', size: 'sm', variant: 'ghost', onClick: () => {
        k.own[key] = null;
        st.hidden = true;
        save();
        paintMail();
      } }));
      st.hidden = k.own[key] === null;
      mail.push({ key, el, state: st });
      return h('div', null, field(label, el), st);
    };
    const paintMail = () => mail.forEach((m) => k.own[m.key] === null && (m.el.value = textOf(k, m.key, names())));
    const mailPanel = panel({ title: 'Email', actions: [copyButton(() => textOf(k, 'mailBody', names()), 'Copy message')] },
      h('div', { class: 'jk-attach' }, h('span', { class: 'tk-label' }, 'I will attach'),
        segmented([{ value: 'one', label: 'One PDF' }, { value: 'each', label: 'Separate files' }], { value: k.send, onChange: (v) => ((k.send = v as Kit['send']), save(), paintMail()) })),
      field('To (optional)', input({ type: 'email', value: k.mailTo, placeholder: 'hr@company.com', onInput: (v) => ((k.mailTo = v), save()) })),
      mailField('mailSubject', 'Subject'),
      mailField('mailBody', 'Message', 13),
      canShare ? h('div', null, button('Share with files attached', { icon: 'share-2', variant: 'primary', onClick: share })) : null,
      h('div', { class: 'tk-row' },
        button('Open in my email app', { icon: 'mail', onClick: () => {
          leaving = true;
          setTimeout(() => (leaving = false), 1500);
          location.href = `mailto:${encodeURIComponent(k.mailTo.trim()).replace(/%40/g, '@')}?subject=${encodeURIComponent(textOf(k, 'mailSubject'))}&body=${encodeURIComponent(textOf(k, 'mailBody', names()).replace(/\n/g, '\r\n'))}`;
        } }),
        button('Copy subject', { icon: 'copy', variant: 'ghost', onClick: async () => (await copyText(textOf(k, 'mailSubject')), toast('Copied to clipboard')) })),
      h('div', { class: 'tk-hint' }, canShare ? 'Share opens your phone\'s list of apps with the files already attached. The email link only fills in the text.' : 'Attach the files yourself, because a web page cannot add them to your email. If no email app opens, copy the message instead.'));

    live = () => {
      const working = !outputs && !buildError;
      zipBtn.disabled = !outputs;
      limit.disabled = false;
      if (working) {
        bar.set(progress[0]);
        setChildren(state, h('div', { class: 'tk-col', style: 'gap:8px' }, h('span', { class: 'tk-hint' }, progress[1]), bar));
      } else setChildren(state, buildError ? notice(buildError, 'error') : null);
      setChildren(list, outputs
        ? [
            h('ul', { class: 'jk-list' }, outRow(outputs[0])),
            h('div', { class: 'jk-group' }, 'The same pages as separate files'),
            h('ul', { class: 'jk-list' }, outputs.slice(1).map(outRow),
              h('li', { class: 'jk-file out' }, mailMark, h('div', { class: 'jk-main' }, h('strong', null, emailName), h('small', null, 'Subject and message, also shown on this page')),
                h('div', { class: 'jk-acts' }, button('Download', { size: 'sm', icon: 'download', attrs: { 'aria-label': `Download ${emailName}` }, onClick: () => downloadBlob(new Blob([emailText()], { type: 'text/plain;charset=utf-8' }), emailName) })))),
          ]
        : null);
      zipNote.textContent = outputs ? `The complete PDF, ${plural(outputs.length - 1, 'separate file')} and your email text, ${formatBytes(outputs.reduce((n, o) => n + o.blob.size, 0))} in total.` : '';
      const c = checks().filter((x) => x.state !== 'wait');
      const open = c.filter((x) => x.state !== 'ok').sort((a, b) => (a.state === 'bad' ? 0 : 1) - (b.state === 'bad' ? 0 : 1));
      const passed = c.length - open.length;
      const bad = open.filter((x) => x.state === 'bad').length;
      setChildren(checkBox, panel({ title: bad ? `${plural(bad, 'thing')} to fix first` : 'Checks', actions: [button('See all checks', { size: 'sm', variant: 'ghost', onClick: () => go(3) })] },
        h('ul', { class: 'jk-checks' }, open.map(checkRow), passed ? checkRow({ state: 'ok', title: `${plural(passed, 'check')} passed` }) : null)));
      paintMail();
    };
    live();
    ensureBuilt();
    return h('div', { class: 'jk-two' },
      h('div', { class: 'jk-colm' },
        panel({ title: 'Your files', actions: [limit] }, h('div', { class: 'jk-big' }, zipBtn, zipNote), state, list),
        checkBox),
      mailPanel);
  }

  // ------------------------------------------------------------------ start
  const restart = button('Start over', {
    icon: 'rotate-ccw', size: 'sm', variant: 'ghost',
    onClick: () => {
      if (!confirm('Clear all details, letters and files from this page?')) return;
      files.forEach(closeAttachment);
      files = [];
      photo = null;
      order = ['letter', 'resume'];
      const was = k.step;
      k = blankKit();
      k.step = was;
      buildSeq++;
      outputs = null;
      builtKey = building = '';
      sent = false;
      view = 'resume';
      setChildren(addNote);
      dirty = false;
      go(0);
      store.set(k);
    },
  });
  root.append(stack(h('div', { class: 'jk' }, stepsEl, h('div', { class: 'jk-top' }, h('div', { class: 'jk-head', style: 'flex:1;min-width:0' }, title, sub), restart), body, nav)));
  await loadFonts();
  if (ctx.handoff.length) k.step = 2;
  go(k.step, undefined, true);
  history.replaceState({ ...history.state, jobKit: k.step }, '');
  addEventListener('popstate', (e) => {
    const to = e.state?.jobKit;
    if (typeof to === 'number') go(to, undefined, false, false);
  });
  // No cleanup on pagehide: the added files must still be there if the browser restores the page.
};
export default mount;
