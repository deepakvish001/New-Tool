/** Exam form kit: exam limits, photo and signature, documents and a final check, on one page. */
import {
  h, button, busy, checkbox, debounce, downloadBlob, downloadZip, dropzone, field, icon, input, matchesAccept,
  notice, numberInput, persisted, pickFiles, segmented, select, setChildren, toast, badge,
} from '../../lib/ui';
import { renderOptions, type OptionSpec } from '../../lib/options';
import { presets } from '../../lib/preset';
import type { ToolMount } from '../types';
import { cropBox } from '../images/_a-crop';
import { IMAGE_ACCEPT } from '../images/_a-decode';
import { dmy, kb, todayIso } from './_exam-engine';
import { headGuide, kbText, rangeText } from './_exam-form';
import {
  ageOn, ageText, DOC_TYPES, EXAMS, examById, guessByName, limitProblem, reword, searchExams, slotsFor, slug, TRUST_TEXT, type Exam, type SlotCfg, type SlotEdit,
} from './_kit-exam-data';
import { aspectOf, autoRect, clearShot, guessByLook, inkRect, newShot, openPicture, processShot, setSource, turn, type Check, type Shot } from './_kit-exam-img';
import { docLabel, docName, docSize, freePages, newDoc, processDoc, readPages, type Doc, type DocPage } from './_kit-exam-docs';
import { art, styles } from './_kit-exam-style';

interface Saved {
  step: number;
  exam: string;
  customName: string;
  edits: Record<string, Record<string, SlotEdit>>;
  name: string;
  photoDate: string;
  dob: string;
  cutoff: string;
  docFmt: 'pdf' | 'jpg';
  docMax: number;
  /** null: use the exam's own prefix. */
  prefix: string | null;
}
const FRESH = (): Saved => ({ step: 0, exam: '', customName: '', edits: {}, name: '', photoDate: '', dob: '', cutoff: '', docFmt: 'pdf', docMax: 300, prefix: null });
interface TrayItem {
  file: File;
  thumb: string;
  to: string;
}
const DOC_ACCEPT = `${IMAGE_ACCEPT},.pdf,application/pdf`;
const isPdf = (f: File) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
const touch = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
const WORD = { ok: 'Pass', warn: 'Check', bad: 'Fail' } as const;
const STATE_ICON = { ok: 'circle-check', warn: 'triangle-exclamation-point', bad: 'circle-x' } as const;
const mark = (s: Check['state'], text = '') => h('span', { class: `xk-st ${s}` }, icon(STATE_ICON[s]), text);
const sizeOf = (s: SlotCfg) => s.limits ?? (s.range ? rangeText(s.range) : `${s.w} × ${s.h} ${s.unit}`);

const mount: ToolMount = (root, ctx) => {
  styles();
  const store = persisted<Saved>('exam-form-kit', FRESH());
  let st: Saved = { ...FRESH(), ...store.get() };
  const wanted = presets().exam;
  if (wanted && EXAMS.some((e) => e.id === wanted)) st.exam = wanted;
  if (st.exam && st.exam !== 'custom' && !EXAMS.some((e) => e.id === st.exam)) st.exam = '';
  const restored = !!st.exam;
  if (st.step === 3) st.step = 1; // pictures are not kept between visits
  const save = debounce(() => store.set(st), 200);

  // --- files in memory ---------------------------------------------------------
  const shots = new Map<string, Shot>();
  const docs: Doc[] = [];
  const tray: TrayItem[] = [];
  let downloaded = false;
  /** Names of files being read right now. */
  const opening: string[] = [];
  /** Goes up on Start over, so files still being read are thrown away. */
  let round = 0;
  /** Latest file chosen for each place; an older one that opens later is ignored. */
  const latest = new Map<string, File>();
  const hasFiles = () => docs.length > 0 || tray.length > 0 || [...shots.values()].some((s) => s.file);
  /** Runs a job that reads a file and shows its name meanwhile. Returns null when the kit was cleared. */
  async function reading<T>(file: File, job: () => Promise<T>): Promise<T | null> {
    const mine = round;
    opening.push(file.name);
    changed();
    try {
      const v = await job();
      return mine === round ? v : null;
    } finally {
      const i = opening.indexOf(file.name);
      if (i >= 0) opening.splice(i, 1);
      drawOpening();
    }
  }
  const exam = (): Exam => examById(st.exam);
  const stripText = () => ({ name: st.name, date: st.photoDate });

  function syncShots() {
    for (const cfg of slotsFor(exam(), st.edits[st.exam || 'custom'])) {
      const s = shots.get(cfg.id);
      if (!s) shots.set(cfg.id, newShot(cfg));
      else s.cfg = cfg;
    }
    const ids = new Set(slotsFor(exam()).map((c) => c.id));
    for (const [id, s] of shots) {
      if (ids.has(id)) continue;
      if (s.file) void addTray(s.file); // keep the picture; the new exam may use it elsewhere
      clearShot(s);
      shots.delete(id);
    }
  }
  const active = (): Shot[] => slotsFor(exam(), st.edits[st.exam || 'custom']).flatMap((c) => shots.get(c.id) ?? []).filter((s) => s.cfg.on);
  const needed = () => active().filter((s) => !s.cfg.optional);

  async function run(s: Shot) {
    if (!s.base) return;
    downloaded = false;
    const p = processShot(s, stripText());
    changed();
    if (await p) changed();
  }
  /** The strip text changed. A new or empty strip changes the shape of the picture above it. */
  function rerunStrips() {
    for (const s of active()) {
      if (!s.look.strip || !s.base) continue;
      if (s.touched) refit(s);
      else s.rect = autoRect(s, stripText());
      void run(s);
    }
  }
  /** Limits or the exam changed: refit crops the user did not touch and rebuild every output. */
  function rerunAll() {
    for (const s of active()) {
      if (!s.base) continue;
      if (!s.touched) s.rect = autoRect(s, stripText());
      else refit(s);
      void run(s);
    }
  }
  /** Bring a hand-made crop back to the locked shape. */
  function refit(s: Shot) {
    const a = aspectOf(s, stripText());
    if (!a || !s.base) return;
    const r = s.rect;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const w = Math.min(s.base.width, s.base.height * a, Math.max(r.w, r.h * a));
    s.rect = { w, h: w / a, x: Math.max(0, Math.min(s.base.width - w, cx - w / 2)), y: Math.max(0, Math.min(s.base.height - w / a, cy - w / a / 2)) };
  }

  let docChain: Promise<unknown> = Promise.resolve();
  function runDoc(d: Doc) {
    downloaded = false;
    d.busy = true;
    d.seq++;
    const my = d.seq;
    changed();
    docChain = docChain.then(async () => {
      if (d.seq !== my || !docs.includes(d)) return;
      if (await processDoc(d)) changed();
    });
  }
  const docTimers = new Map<number, number>();
  /** Wait for the user to stop typing. The old result is not shown as valid meanwhile. */
  function runDocSoon(d: Doc) {
    d.busy = true;
    d.seq++;
    changed();
    clearTimeout(docTimers.get(d.id));
    docTimers.set(d.id, window.setTimeout(() => { docTimers.delete(d.id); if (docs.includes(d)) runDoc(d); }, 450));
  }

  async function place(file: File, id: string): Promise<boolean> {
    const s = shots.get(id);
    if (!s) return false;
    try {
      latest.set(id, file);
      const raw = await reading(file, () => openPicture(file));
      if (!raw || latest.get(id) !== file || shots.get(id) !== s) return false;
      setSource(s, file, raw);
      s.rect = autoRect(s, stripText());
      photos.open(id);
      void run(s);
      return true;
    } catch (e) {
      toast((e as Error).message, 'error', 4500);
      return false;
    }
  }
  async function addDoc(file: File): Promise<boolean> {
    try {
      const pages = await reading(file, () => readPages(file));
      if (!pages) return false;
      const d = newDoc(file, pages, { fmt: st.docFmt, maxKB: st.docMax });
      docs.push(d);
      runDoc(d);
      return true;
    } catch (e) {
      toast((e as Error).message, 'error', 6000);
      return false;
    }
  }
  async function addTray(file: File) {
    try {
      const c = await reading(file, () => openPicture(file, 400));
      if (!c) return;
      const look = guessByLook(c);
      const free = active().find((s) => !s.file && s.cfg.kind === look && !tray.some((t) => t.to === s.cfg.id));
      tray.push({ file, thumb: c.toDataURL('image/jpeg', 0.7), to: free?.cfg.id ?? 'doc' });
      changed();
    } catch (e) {
      toast((e as Error).message, 'error', 4500);
    }
  }
  /** Sort new files by name. Anything unclear waits in the tray for the user. */
  async function addFiles(files: File[], target?: string) {
    const ok = files.filter((f) => matchesAccept(f, DOC_ACCEPT));
    if (ok.length < files.length) toast('Only pictures and PDFs can be added here.', 'error');
    if (target === 'doc') {
      for (const f of ok) await addDoc(f);
      return;
    }
    if (target && ok.length === 1 && !isPdf(ok[0])) return void (await place(ok[0], target));
    let placed = 0;
    let certs = 0;
    for (const f of ok) {
      const kind = isPdf(f) ? 'doc' : guessByName(f.name);
      const slot = kind && kind !== 'doc' ? active().find((s) => s.cfg.kind === kind && !s.file) : null;
      if (kind === 'doc') certs += Number(await addDoc(f));
      else if (slot) placed += Number(await place(f, slot.cfg.id));
      else await addTray(f);
    }
    const said = [placed && `${placed} placed by file name`, certs && `${certs} added to documents`, tray.length && `${tray.length} to sort`].filter(Boolean);
    if (said.length && (ok.length > 1 || certs)) toast(said.join(' · '), 'info', 3500);
  }

  const stripsSoon = debounce(rerunStrips, 350);

  // --- outputs -------------------------------------------------------------------
  const prefix = () => {
    if (st.prefix !== null) return slug(st.prefix);
    const e = exam();
    if (e.id === 'custom') return slug(st.customName) || 'form';
    return e.form.slots.some((s) => s.file) ? '' : e.form.prefix; // UPSC names its files itself
  };
  const nameFor = (id: string, ext: string) => `${[prefix(), id].filter(Boolean).join('-')}.${ext}`;
  interface Entry {
    label: string;
    name: string;
    pic: HTMLElement;
    px: string;
    size: string;
    limit: string;
    state: Check['state'] | 'missing' | 'skip' | 'busy';
    why: string;
    blob: Blob | null;
    fix: () => void;
  }
  function entries(): Entry[] {
    const list: Entry[] = active().map((s) => {
      const o = s.out;
      const bad = o?.checks.filter((c) => c.state !== 'ok').map((c) => `${c.label}: ${c.yours}, needs ${c.limit}`).join('. ') ?? '';
      return {
        label: s.cfg.label, name: o ? nameFor(s.cfg.file ?? s.cfg.id, 'jpg') : s.cfg.label,
        pic: h('div', { class: 'xk-pic' }, o ? h('img', { src: o.url, alt: '' }) : art(s.cfg.kind)),
        px: o ? `${o.w} × ${o.h} px` : '', size: o ? kb(o.blob.size) : '', limit: kbText(s.cfg.minKB, s.cfg.maxKB),
        state: s.busy ? 'busy' : o ? o.state : s.error ? 'bad' : s.cfg.optional ? 'skip' : 'missing',
        why: s.error || bad || (s.file ? '' : s.cfg.optional ? 'Only some notices ask for this' : 'Not added yet'),
        blob: o?.blob ?? null, fix: () => { go(1); photos.open(s.cfg.id); },
      };
    });
    const used = new Set(active().map((s) => s.cfg.file ?? s.cfg.id));
    for (const d of docs) {
      // Two files must never share a name, or one is lost when they are saved together.
      const base = docName(d);
      const names = (n: number) => d.out.map((o) => `${base}${n > 1 ? `-${n}` : ''}${o.suffix}`);
      let n = 1;
      while (names(n).some((x) => used.has(x))) n++;
      const mine = names(n);
      mine.forEach((x) => used.add(x));
      const pic = () => h('div', { class: 'xk-pic' }, d.pages[0] ? h('img', { src: d.pages[0].thumb, alt: '' }) : art('doc'));
      const common = { label: docLabel(d), limit: d.maxKB > 0 ? kbText(0, d.maxKB) : 'Not set', fix: () => { go(2); documents.reveal(d.id); } };
      if (!d.out.length) list.push({ ...common, name: docLabel(d), pic: pic(), px: '', size: '', state: d.busy ? 'busy' : 'bad', why: d.error, blob: null });
      for (const [i, o] of d.out.entries())
        list.push({ ...common, name: nameFor(mine[i], o.blob.type === 'application/pdf' ? 'pdf' : 'jpg'), pic: pic(), px: o.px, size: kb(o.blob.size), state: d.busy ? 'busy' : d.state, why: d.state === 'ok' ? '' : d.note, blob: o.blob });
    }
    return list;
  }

  // --- step 1: exam ----------------------------------------------------------------
  const heading = (title: string, text: string | Node, ...side: (Node | null)[]) =>
    h('div', { class: 'xk-head' }, h('div', null, h('h2', { tabindex: -1 }, title), h('p', null, text)), side.some(Boolean) ? h('div', { class: 'tk-row' }, ...side) : null);
  const trust = (e: Exam) => h('span', { class: `xk-trust ${e.trust}` }, TRUST_TEXT[e.trust]);

  const examStep = (() => {
    const el = h('div', { class: 'xk-step' });
    let editing = false;
    let choosing = false;

    function choose(id: string, name = '') {
      st.exam = id;
      choosing = false;
      if (id === 'custom' && name) st.customName = name;
      st.prefix = null;
      editing = id === 'custom';
      apply();
      draw();
      el.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
      top();
    }
    function apply() {
      save();
      syncShots();
      photos.rebuild();
      rerunAll();
      changed();
    }

    function drawList() {
      const list = h('div', { class: 'xk-exams' });
      const none = h('p', { class: 'xk-note', role: 'status' });
      const fill = (q: string) => {
        const found = searchExams(q);
        const typed = q.trim();
        setChildren(
          list,
          found.map((e) => h('button', { type: 'button', class: 'xk-exam', onClick: () => choose(e.id) }, h('b', null, e.name), h('span', null, e.sub), trust(e))),
          h('button', { type: 'button', class: 'xk-exam own', onClick: () => choose('custom', found.length ? '' : typed) },
            h('b', null, found.length ? 'Another exam' : `Use “${typed}”`), h('span', null, 'Enter the limits from your notification')),
        );
        none.hidden = found.length > 0;
        none.textContent = 'No saved limits for that exam yet. Copy them from the notification and the kit does the rest.';
      };
      const box: HTMLInputElement = input({ type: 'search', placeholder: 'Search: CGL, bank PO, railway', onInput: fill, attrs: { 'aria-label': 'Search exam', autocomplete: 'off' } });
      box.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && box.value.trim() && !e.isComposing) list.querySelector<HTMLElement>('button')?.click();
      });
      fill('');
      setChildren(el,
        heading('Which form are you filling?', 'Pick the exam and the kit sets the size and KB limit of every file for you.',
          st.exam ? button(`Keep ${exam().name}`, { size: 'sm', onClick: () => { choosing = false; draw(); } }) : null),
        h('div', { class: 'xk-search' }, icon('search'), box), none, list);
    }

    function limitRow(s: SlotCfg) {
      return h('div', { class: 'xk-need' },
        h('div', { class: 'xk-art' }, art(s.kind)),
        h('div', null, h('b', null, s.label), s.optional ? h('span', { class: 'xk-opt' }, 'only if your form asks') : null, h('p', null, sizeOf(s))),
        h('strong', null, kbText(s.minKB, s.maxKB)));
    }
    const applySoon = debounce(apply, 350);
    function editRow(s: SlotCfg) {
      const key = st.exam || 'custom';
      const warn = h('p', { class: 'xk-problem', role: 'status' });
      const check = () => {
        const now = slotsFor(exam(), st.edits[key]).find((x) => x.id === s.id)!;
        warn.textContent = limitProblem(now);
        warn.hidden = !now.on || !warn.textContent;
      };
      const put = (v: SlotEdit) => {
        const all = (st.edits[key] ??= {});
        all[s.id] = { ...all[s.id], ...v };
        check();
        applySoon();
      };
      const num = (label: string, k: 'w' | 'h' | 'minKB' | 'maxKB' | 'dpi') =>
        field(label, numberInput({ value: s[k], min: 0, onInput: (v) => put({ [k]: Number.isFinite(+v) ? +v : 0 }) }));
      const fields = h('div', { class: 'xk-fields' },
        num('Width', 'w'), num('Height', 'h'),
        field('Unit', select(['px', 'cm', 'mm'], { value: s.unit, onChange: (v) => put({ unit: v as SlotCfg['unit'] }) })),
        num('Min KB', 'minKB'), num('Max KB', 'maxKB'), num('DPI', 'dpi'));
      const box = checkbox(s.label, { checked: s.on, onChange: (v) => { put({ on: v }); fields.hidden = !v; wrap.classList.toggle('off', !v); } });
      fields.hidden = !s.on;
      const wrap = h('div', { class: 'xk-edit' + (s.on ? '' : ' off') }, box, fields, warn);
      check();
      return wrap;
    }

    function drawChosen() {
      const e = exam();
      const f = e.form;
      const own = e.id === 'custom';
      const key = st.exam;
      const list = h('div', { class: 'xk-list' });
      const drawLimits = () => {
        const cfg = slotsFor(e, st.edits[key]);
        setChildren(list, (editing ? cfg : cfg.filter((s) => s.on)).map(editing ? editRow : limitRow));
      };
      drawLimits();
      const reset = button('Reset', { variant: 'ghost', size: 'sm', onClick: () => { delete st.edits[key]; apply(); drawLimits(); sync(); } });
      const toggle = button('Edit limits', { size: 'sm', onClick: () => { editing = !editing; if (!editing) { apply(); } drawLimits(); sync(); } });
      const sync = () => {
        setChildren(toggle, h('span', null, editing ? 'Done' : 'Edit limits'));
        reset.hidden = !st.edits[key];
      };
      sync();

      const age = h('div', { class: 'xk-age', role: 'status' });
      const drawAge = () => {
        const on = st.cutoff || todayIso();
        const a = ageOn(st.dob, on);
        age.hidden = !st.dob;
        if (a) setChildren(age, h('span', null, st.cutoff ? `Age on ${dmy(on)}` : 'Age today'), h('b', null, ageText(a)), st.cutoff ? null : h('span', null, 'Add the cut-off date to see the age your exam counts.'));
        else setChildren(age, st.cutoff ? 'The date of birth should be before the cut-off date.' : 'Check the date of birth. It is not in the past.');
      };
      drawAge();
      const site = f.site ?? 'the official website';

      setChildren(el,
        heading(own ? st.customName || 'Your own limits' : e.name,
          own ? 'Copy the limits from your notification. Untick anything the form does not ask for.' : e.sub,
          button('Change exam', { icon: 'arrow-left-right', size: 'sm', onClick: () => { choosing = true; draw(); el.querySelector('input')?.focus(); } })),
        own ? h('div', { style: 'max-width:420px' }, field('Exam name', input({ value: st.customName, placeholder: 'For example, State Police 2027', onInput: (v) => { st.customName = v; save(); changed(); } }), 'Used in your file names')) : null,
        h('div', { class: 'xk-two' },
          h('div', { class: 'xk-col' },
            h('div', { class: 'xk-bar' }, h('h3', null, 'Files and limits'), h('div', { class: 'tk-row' }, reset, own ? null : toggle)),
            list),
          h('div', { class: 'xk-side' },
            own ? h('p', null, 'These limits are yours, so nothing here has been checked for you.')
              : h('div', null, badge(TRUST_TEXT[e.trust], e.trust === 'full' ? 'ok' : e.trust === 'none' ? 'warn' : '')),
            own ? null : h('dl', null,
              h('div', null, h('dt', null, 'Based on'), h('dd', null, f.basis ?? '')),
              h('div', null, h('dt', null, 'What we could confirm'), h('dd', null, reword(f.confirmed ?? 'Not confirmed against an official document.')))),
            f.notes?.length ? h('details', null, h('summary', null, 'Good to know'), h('ul', null, f.notes.map((n) => h('li', null, reword(n))))) : null,
            h('p', null, 'Limits change between cycles. ', h('b', { style: 'color:var(--text)' }, own ? 'Always follow the official notification.' : `Check the official notification on ${site} before you upload.`)))),
        h('div', { class: 'xk-line xk-col' },
          h('div', null, h('h3', null, 'Your details'), h('p', { class: 'xk-note' }, 'Optional. Used for the name strip and your age, and saved only on this device.')),
          h('div', { class: 'xk-details' },
            field('Name', input({ value: st.name, placeholder: 'As on your application', attrs: { autocomplete: 'name' }, onInput: (v) => { st.name = v; save(); stripsSoon(); } })),
            field('Date of birth', input({ type: 'date', value: st.dob, onInput: (v) => { st.dob = v; save(); drawAge(); } })),
            field('Age cut-off date', input({ type: 'date', value: st.cutoff, onInput: (v) => { st.cutoff = v; save(); drawAge(); } }))),
          age));
    }
    const draw = () => (st.exam && !choosing ? drawChosen() : drawList());
    return { el, show() { choosing = false; draw(); }, refresh() {} };
  })();

  // --- step 2: photo and signature -----------------------------------------------------
  const photos = (() => {
    let cur = '';
    let binding = false;
    const cards = h('div', { class: 'xk-cards' });
    const work = h('div', { class: 'xk-col' });
    const el = h('div', { class: 'xk-step' });
    const crop = cropBox({ maxHeight: 420 });
    const shot = () => shots.get(cur);
    const result = h('div', { class: 'xk-col' });
    const then = h('div');
    /** One tap to the next picture that is still missing. */
    function drawThen() {
      const left = needed().find((s) => !s.file && s.cfg.id !== cur);
      setChildren(then, left ? button(`Add ${left.cfg.label.toLowerCase()} next`, { icon: 'plus', onClick: () => { open(left.cfg.id); top(); } }) : null);
    }
    const nodes = new Map<string, { el: HTMLElement; pic: HTMLElement; line: HTMLElement; url: string }>();

    crop.onChange((r, final) => {
      const s = shot();
      if (binding || !final || !s?.base) return;
      s.rect = r;
      s.touched = true;
      soon(s);
    });
    const soon = debounce((s: Shot) => void run(s), 160);

    function bind(s: Shot) {
      binding = true;
      crop.setAspect(null);
      crop.setImage(s.base!, s.base!.width, s.base!.height);
      crop.setAspect(aspectOf(s, stripText()));
      crop.set(s.rect);
      s.rect = crop.get();
      crop.setOverlay(s.cfg.head && s.look.lock ? headGuide(s.cfg.head) : null);
      binding = false;
    }
    function drawCards() {
      nodes.clear();
      setChildren(cards, active().map((s) => {
        const pic = h('div', { class: 'xk-pic' }, art(s.cfg.kind));
        const line = h('span');
        const card = h('button', { type: 'button', class: 'xk-card', onClick: () => open(s.cfg.id) }, pic,
          h('div', null, h('b', null, s.cfg.label), h('span', { class: 'xk-kbs' }, kbText(s.cfg.minKB, s.cfg.maxKB)), line));
        nodes.set(s.cfg.id, { el: card, pic, line, url: '' });
        return card;
      }));
      refreshCards();
    }
    function refreshCards() {
      for (const [id, n] of nodes) {
        const s = shots.get(id);
        if (!s) continue;
        n.el.setAttribute('aria-pressed', String(id === cur));
        const url = s.out?.url ?? '';
        if (url !== n.url || !url) setChildren(n.pic, url ? h('img', { src: url, alt: '' }) : art(s.cfg.kind));
        n.url = url;
        setChildren(n.line, s.busy && !s.out ? 'Working…' : s.error ? mark('bad', 'Needs a fix') : s.out ? mark(s.out.state, WORD[s.out.state]) : s.cfg.optional ? 'Only if asked' : 'Add picture');
      }
    }
    function open(id: string) {
      if (!shots.get(id)?.cfg.on) return;
      cur = id;
      draw();
    }
    function draw() {
      const s = shot();
      refreshCards();
      if (!s) return setChildren(work, notice('This form has no pictures to add. Turn one on in step 1.', 'info'));
      const tip = s.cfg.tip ? h('p', { class: 'xk-note' }, s.cfg.tip) : null;
      if (!s.base) {
        const dz = dropzone({
          accept: DOC_ACCEPT, multiple: true, label: `Add your ${s.cfg.label.toLowerCase()}`,
          hint: touch ? 'Tap to choose. Pick several files at once and the kit sorts them. Nothing is uploaded.' : 'Click to choose, or drop several files at once and the kit sorts them. Nothing is uploaded.',
          onFiles: (f) => void addFiles(f, s.cfg.id),
        });
        setChildren(dz.querySelector('.tk-drop-icon')!, art(s.cfg.kind));
        return setChildren(work, h('div', { class: 'xk-bar' }, h('h3', null, s.cfg.label), h('span', { class: 'xk-note' }, `${sizeOf(s.cfg)}, ${kbText(s.cfg.minKB, s.cfg.maxKB)}`)), tip, h('div', { class: 'xk-drop' }, dz));
      }
      const photo = s.cfg.kind === 'photo';
      const specs: OptionSpec[] = photo
        ? [
            { key: 'white', label: 'Make the background white', type: 'checkbox', default: s.look.white },
            { key: 'tol', label: 'Background strength', type: 'range', min: 5, max: 80, default: s.look.tol, unit: '%', hint: 'Higher removes more of the wall. Lower protects hair and clothes.', showIf: (v) => v.white },
            { key: 'strip', label: 'Add a name and date strip', type: 'checkbox', default: s.look.strip },
            { key: 'name', label: 'Name on the strip', type: 'text', default: st.name, placeholder: 'As on your application', showIf: (v) => v.strip },
            { key: 'photoDate', label: 'Date the photo was taken', type: 'date', default: st.photoDate, showIf: (v) => v.strip },
            { key: 'bright', label: 'Brightness', type: 'range', min: -40, max: 40, default: s.look.bright, unit: '%' },
          ]
        : [
            { key: 'clean', label: 'Clean the paper to pure white', type: 'checkbox', default: s.look.clean },
            { key: 'sens', label: 'Keep faint strokes', type: 'range', min: 10, max: 90, default: s.look.sens, unit: '%', showIf: (v) => v.clean },
            { key: 'ink', label: 'Ink', type: 'segmented', default: s.look.ink, options: [{ value: 'keep', label: 'Original' }, { value: 'black', label: 'Black' }, { value: 'blue', label: 'Blue' }], showIf: (v) => v.clean },
            { key: 'lock', label: 'Keep the crop in the exact shape', type: 'checkbox', default: s.look.lock, hint: 'Off adds white margins instead of cutting anything.' },
          ];
      const opts = renderOptions(specs, (v, key) => {
        if (key === 'strip' && v.strip && !st.photoDate) opts.set('photoDate', (v.photoDate = todayIso()));
        if (key === 'name' || key === 'photoDate' || key === 'strip') {
          st.name = v.name;
          st.photoDate = v.photoDate;
          save();
        }
        for (const k of ['white', 'tol', 'strip', 'bright', 'clean', 'sens', 'ink', 'lock'] as const) if (k in v) (s.look as any)[k] = v[k];
        if (['strip', 'name', 'photoDate', 'lock'].includes(key)) {
          if (!s.touched) s.rect = autoRect(s, stripText());
          bind(s);
        }
        soon(s);
      });
      const others = active().filter((o) => o !== s);
      const move = select([{ value: '', label: `Use as: ${s.cfg.label}` }, ...others.map((o) => ({ value: o.cfg.id, label: `Move to ${o.cfg.label}${o.file ? ' (swap)' : ''}` })), { value: 'doc', label: 'Move to documents' }], {
        attrs: { 'aria-label': 'Use this picture as' },
        onChange: async (to) => {
          const mine = s.file!;
          const theirs = to === 'doc' ? null : shots.get(to)!.file;
          clearShot(s);
          if (to === 'doc') {
            if (await addDoc(mine)) toast('Moved to documents');
            draw();
          } else {
            if (theirs) await place(theirs, s.cfg.id);
            await place(mine, to);
          }
          changed();
        },
      });
      setChildren(work,
        h('div', { class: 'xk-editor' },
          h('div', { class: 'xk-col' },
            h('div', { class: 'xk-bar' }, h('h3', null, 'Drag the box to crop'),
              h('div', { class: 'xk-tools' },
                button(photo ? 'Auto crop' : 'Fit to ink', { size: 'sm', icon: 'crop', onClick: () => {
                  if (!photo && !inkRect(s.base!, null)) toast('No ink found. Drag the box around it.');
                  s.touched = false;
                  s.rect = autoRect(s, stripText());
                  bind(s);
                  void run(s);
                } }),
                button('Rotate', { size: 'sm', icon: 'rotate-cw', onClick: () => { turn(s); s.rect = autoRect(s, stripText()); bind(s); void run(s); } }),
                button('Replace', { size: 'sm', icon: 'upload', onClick: async () => { const [f] = await pickFiles(IMAGE_ACCEPT); if (f) void place(f, s.cfg.id); } }),
                button('', { size: 'sm', icon: 'trash', title: `Remove ${s.cfg.label.toLowerCase()}`, onClick: () => { clearShot(s); draw(); changed(); } }))),
            crop.el,
            s.cfg.head ? h('p', { class: 'xk-note' }, 'Fit the head, chin to crown, between the dashed lines.') : null,
            tip),
          h('div', { class: 'xk-col xk-res' }, h('div', { class: 'xk-bar' }, h('h3', null, 'Result')), result, then, move),
          h('div', { class: 'xk-col xk-set' }, h('h3', null, 'Adjust'), opts.el)));
      refreshResult();
      drawThen();
      requestAnimationFrame(() => { if (shot() === s && s.base) bind(s); });
    }
    let shown: unknown = null;
    function refreshResult() {
      const s = shot();
      if (!s?.base) return;
      const tag = s.error || s.out;
      if (tag && tag === shown && result.childElementCount) return;
      shown = tag;
      if (s.error) return setChildren(result, notice(s.error, 'error'));
      const o = s.out;
      if (!o) return setChildren(result, h('div', { class: 'xk-result' }, h('span', { class: 'spinner' })));
      setChildren(result,
        h('div', { class: 'xk-result' }, h('img', { src: o.url, alt: `${s.cfg.label} result` })),
        h('div', { class: 'xk-checks' }, o.checks.map((c) => h('div', { title: `Limit: ${c.limit}` }, mark(c.state), h('span', null, c.label), h('b', null, c.label === 'File size' ? `${c.yours} of ${c.limit.replace('up to ', '')}` : c.yours)))),
        o.notes.map((n) => (n.kind === 'info' ? h('p', { class: 'xk-note' }, n.text) : notice(n.text, n.kind))));
    }
    /** The exam changed: keep the open card when it still exists, else open the first empty one. */
    function rebuild() {
      const list = active();
      if (!list.some((s) => s.cfg.id === cur)) cur = (list.find((s) => !s.file) ?? list[0])?.cfg.id ?? '';
      drawCards();
      draw();
    }
    return {
      el, open, rebuild,
      show() {
        setChildren(el, heading('Add your photo and signature', 'Each picture is cropped, resized and compressed into its limit as soon as you add it.'), cards, work);
        rebuild();
      },
      refresh() { refreshCards(); refreshResult(); drawThen(); },
    };
  })();

  // --- step 3: documents -------------------------------------------------------------
  const documents = (() => {
    const el = h('div', { class: 'xk-step' });
    const list = h('div', { class: 'xk-list' });
    const cards = new Map<number, { el: HTMLElement; update(): void }>();
    const LIMITS = [100, 200, 300, 500, 1024];

    function card(d: Doc) {
      const pages = h('div', { class: 'xk-pages' });
      const status = h('div', { class: 'xk-out', role: 'status' });
      const acts = h('div', { class: 'xk-tools' });
      const other = input({ value: d.other, placeholder: 'For example, NCC certificate', onInput: (v) => { d.other = v; changed(); } });
      const otherField = field('Document name', other);
      otherField.hidden = d.type !== 'other';
      const drawPages = () => {
        pages.classList.toggle('one', d.pages.length === 1);
        setChildren(pages, d.pages.map((p, i) =>
          h('div', { class: 'xk-page' },
            h('div', null, h('img', { src: p.thumb, alt: `Page ${i + 1}`, style: `transform:rotate(${p.turns * 90}deg)` })),
            h('div', null,
              h('button', { type: 'button', title: `Rotate page ${i + 1}`, 'aria-label': `Rotate page ${i + 1}`, onClick: () => { p.turns = (p.turns + 1) % 4; drawPages(); runDocSoon(d); } }, icon('rotate-cw')),
              h('button', { type: 'button', title: `Remove page ${i + 1}`, 'aria-label': `Remove page ${i + 1}`, onClick: () => { freePages(d.pages.splice(i, 1)); d.pages.length ? (drawPages(), runDoc(d)) : remove(d); } }, icon('x'))))));
        const at = docs.indexOf(d);
        setChildren(acts,
          button('Add pages', { size: 'sm', icon: 'plus', onClick: async () => {
            for (const f of await pickFiles(DOC_ACCEPT, true)) {
              try { d.pages.push(...((await reading(f, () => readPages(f))) ?? [])); } catch (e) { toast((e as Error).message, 'error', 5000); }
            }
            if (!docs.includes(d)) return;
            drawPages();
            runDoc(d);
          } }),
          at > 0 ? button('Join with the one above', { size: 'sm', icon: 'arrow-up', onClick: () => join(d) }) : null,
          button('Remove', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => remove(d) }));
      };
      drawPages();
      const node = h('div', { class: 'xk-doc' }, pages,
        h('div', { class: 'xk-col' },
          h('div', { class: 'xk-docopts' },
            field('What is it?', select(DOC_TYPES.map((t) => ({ value: t.value, label: t.label })), { value: d.type, onChange: (v) => { d.type = v; otherField.hidden = v !== 'other'; changed(); } })),
            otherField,
            field('Save as', segmented([{ value: 'pdf', label: 'PDF' }, { value: 'jpg', label: 'JPG' }], { value: d.fmt, onChange: (v) => { d.fmt = v as Doc['fmt']; runDoc(d); } })),
            field('Limit in KB', numberInput({ value: d.maxKB, min: 10, onInput: (v) => { d.maxKB = v === '' ? NaN : +v; runDocSoon(d); } })),
            field('Colour', select([{ value: 'color', label: 'Colour' }, { value: 'gray', label: 'Greyscale' }, { value: 'scan', label: 'Clean scan' }], { value: d.look, onChange: (v) => { d.look = v as Doc['look']; runDoc(d); } }))),
          status, acts));
      const update = () => {
        if (d.busy) setChildren(status, h('span', { class: 'spinner', style: 'width:14px;height:14px' }), 'Fitting it into the limit…');
        else if (d.error) setChildren(status, mark('bad', 'Fail'), d.error);
        else setChildren(status, mark(d.state, WORD[d.state]), h('b', null, `${d.fmt.toUpperCase()}, ${d.fmt === 'pdf' ? d.out[0]?.px ?? '' : `${d.out.length} file${d.out.length === 1 ? '' : 's'}`}`), h('span', null, `${docSize(d)} of ${d.maxKB} KB`), d.note ? h('span', null, d.note) : null);
      };
      update();
      return { el: node, update, drawPages };
    }
    function remove(d: Doc) {
      d.seq++;
      docs.splice(docs.indexOf(d), 1);
      freePages(d.pages);
      changed();
      drawList(true);
    }
    function join(d: Doc) {
      const up = docs[docs.indexOf(d) - 1];
      up.pages.push(...d.pages);
      d.seq++;
      docs.splice(docs.indexOf(d), 1);
      drawList(true);
      runDoc(up);
    }
    function drawList(fresh = false) {
      if (fresh) cards.clear();
      for (const id of cards.keys()) if (!docs.some((d) => d.id === id)) cards.delete(id);
      const missing = docs.some((d) => !cards.has(d.id));
      for (const d of docs) if (!cards.has(d.id)) cards.set(d.id, card(d));
      list.hidden = !docs.length;
      if (missing || list.childElementCount !== docs.length || fresh) setChildren(list, docs.map((d) => cards.get(d.id)!.el));
      all.hidden = docs.every((d) => d.fmt === st.docFmt && d.maxKB === st.docMax);
      for (const d of docs) cards.get(d.id)!.update();
    }
    /** New shared settings also move every document that was still on the old ones. */
    function share(v: Partial<Pick<Saved, 'docFmt' | 'docMax'>>) {
      const old = { docFmt: st.docFmt, docMax: st.docMax };
      Object.assign(st, v);
      save();
      syncChips();
      const hit = docs.filter((d) => (v.docFmt && d.fmt === old.docFmt && v.docFmt !== old.docFmt) || (v.docMax && d.maxKB === old.docMax && v.docMax !== old.docMax));
      for (const d of hit) {
        if (v.docFmt) d.fmt = v.docFmt;
        if (v.docMax) d.maxKB = v.docMax;
      }
      drawList(hit.length > 0);
      hit.forEach(runDocSoon);
    }

    const max = numberInput({ value: st.docMax, min: 10, onInput: (v) => { if (+v >= 10) share({ docMax: +v }); } });
    max.setAttribute('aria-label', 'Limit in KB');
    const chips = LIMITS.map((n) => h('button', { type: 'button', class: 'xk-chip', onClick: () => { max.value = String(n); share({ docMax: n }); } }, n === 1024 ? '1 MB' : `${n} KB`));
    const syncChips = () => chips.forEach((c, i) => c.setAttribute('aria-pressed', String(LIMITS[i] === st.docMax)));
    syncChips();
    const fmt = segmented([{ value: 'pdf', label: 'PDF' }, { value: 'jpg', label: 'JPG' }], { value: st.docFmt, onChange: (v) => share({ docFmt: v as Saved['docFmt'] }) });
    const all = button('Apply to every document', { size: 'sm', variant: 'ghost', onClick: () => {
      for (const d of docs) { d.fmt = st.docFmt; d.maxKB = st.docMax; }
      cards.clear();
      drawList(true);
      docs.forEach(runDoc);
    } });
    const dz = dropzone({ accept: DOC_ACCEPT, multiple: true, compact: true, label: 'Add marksheets, ID and certificates', hint: 'Photos or PDFs, several at once. Each file becomes its own document.', onFiles: (f) => void addFiles(f, 'doc') });
    setChildren(el,
      heading('Add your documents', 'Skip this step if your form takes only pictures. Document limits are not part of the exam presets, so copy them from your form.'),
      h('div', { class: 'xk-docset' }, field('Save documents as', fmt), h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Under'), h('div', { class: 'tk-row' }, h('div', { class: 'xk-kb' }, max, 'KB'), chips)), all),
      dz, list);
    return {
      el,
      show: () => {
        max.value = String(st.docMax);
        fmt.value = st.docFmt;
        syncChips();
        drawList(true);
      },
      refresh: () => drawList(),
      reveal: (id: number) => cards.get(id)?.el.scrollIntoView({ block: 'center' }),
    };
  })();

  // --- step 4: check and download --------------------------------------------------------
  const finish = (() => {
    const el = h('div', { class: 'xk-step' });
    const ready = h('div', { class: 'xk-ready', role: 'status' });
    const rows = h('div', { class: 'xk-rows' });
    const foot = h('div', { class: 'xk-final' });
    const start = input({ placeholder: 'No prefix', onInput: (v) => { st.prefix = v; save(); refresh(); } });
    const zip = button('Download everything', {
      variant: 'primary', size: 'lg', icon: 'download',
      onClick: () => busy(zip, async () => {
        const files = entries().filter((e) => e.blob).map((e) => ({ name: e.name, data: e.blob! }));
        await downloadZip(files, `${prefix() || exam().form.prefix}-form-files.zip`);
        downloaded = true;
        changed();
      }, 'Making the ZIP…'),
    });
    const line = h('div');
    ready.append(line, zip);

    function refresh() {
      const list = entries();
      const files = list.filter((e) => e.blob);
      const count = list.filter((e) => e.state !== 'skip');
      const pass = count.filter((e) => e.state === 'ok').length;
      const fails = count.filter((e) => e.state === 'bad').length;
      const missing = count.filter((e) => e.state === 'missing').length;
      const warn = count.filter((e) => e.state === 'warn').length;
      const working = count.some((e) => e.state === 'busy');
      const good = !!files.length && !fails && !missing && !working && !tray.length;
      ready.className = 'xk-ready' + (good ? ' ok' : '');
      const todo = [missing && `${missing} not added`, fails && `${fails} to fix`, warn && `${warn} to look at`, tray.length && `${tray.length} still to sort`].filter(Boolean).join(', ');
      setChildren(line,
        h('h3', { style: 'font-size:1.1rem' }, !files.length ? 'Nothing to download yet' : working ? 'Finishing your files…' : good ? (warn ? 'All limits are met' : 'Every file passes') : `${pass} of ${count.length} files pass`),
        h('p', null, !files.length ? 'Add your photo and signature in step 2 first.' : good && !warn ? `${files.length} file${files.length === 1 ? '' : 's'}, clearly named and inside the limits.` : good ? `Open ${warn === 1 ? 'the file' : `the ${warn} files`} marked Check before you upload.` : `${todo ? todo[0].toUpperCase() + todo.slice(1) + '. ' : ''}The ZIP holds the ${files.length} file${files.length === 1 ? '' : 's'} made so far.`));
      if (!zip.querySelector('.spinner')) zip.disabled = !files.length || working;
      const cell = (v: string) => h('div', { class: 'val' }, v || '–');
      setChildren(rows,
        h('div', { class: 'xk-row hd' }, h('span'), h('span', null, 'File'), h('span', null, 'Pixels or pages'), h('span', null, 'Size'), h('span', null, 'Limit'), h('span', null, 'Result'), h('span')),
        list.map((e) => h('div', { class: 'xk-row' },
          e.pic,
          h('div', null, h('b', null, e.name), h('small', { class: e.why && (e.state === 'bad' || e.state === 'warn') ? e.state : '' }, e.why || e.label),
            h('small', { class: 'sum' }, e.px ? `${e.px}, ${e.size} of ${e.limit.replace('up to ', '')}` : `Limit ${e.limit.replace('up to ', '')}`)),
          cell(e.px), cell(e.size), cell(e.limit),
          h('div', { class: 'res' }, e.state === 'busy' ? 'Working…' : e.state === 'missing' ? badge('Missing', 'bad') : e.state === 'skip' ? badge('Skipped') : badge(WORD[e.state], e.state)),
          h('div', { class: 'xk-acts' },
            e.state === 'missing' || e.state === 'skip'
              ? button('Add', { size: 'sm', title: `Add ${e.label}`, onClick: e.fix })
              : button('', { size: 'sm', variant: 'ghost', icon: 'pen', title: `Change ${e.label}`, onClick: e.fix }),
            e.blob ? button('', { size: 'sm', variant: 'ghost', icon: 'download', title: `Download ${e.name}`, onClick: () => downloadBlob(e.blob!, e.name) }) : null))));
    }
    return {
      el, refresh,
      show() {
        start.value = st.prefix ?? prefix();
        const e = exam();
        const a = st.cutoff ? ageOn(st.dob, st.cutoff) : null;
        setChildren(foot,
          field('File names start with', start, 'For example your name or registration number'),
          h('div', { class: 'xk-side' },
            a ? h('p', null, `Age on ${dmy(st.cutoff)}: `, h('b', { style: 'color:var(--text)' }, ageText(a))) : null,
            h('p', null, h('b', { style: 'color:var(--text)' }, `${TRUST_TEXT[e.trust]}. `), `Before you upload, compare these limits with the official notification${e.form.site ? ` on ${e.form.site}` : ''}. Pass means the file meets the limits set in step 1.`)));
        setChildren(el, heading('Check and download', st.exam === 'custom' || !st.exam ? st.customName || 'Your own limits' : `Files for ${e.name}`), ready, rows, foot);
        refresh();
      },
    };
  })();

  // --- shell -----------------------------------------------------------------------------
  const steps = [examStep, photos, documents, finish];
  const TITLES = ['Exam', 'Photo & sign', 'Documents', 'Check'];
  const NEXT = [': photo and signature', ': documents', ': check files', ''];
  const tabs = TITLES.map((t, i) => {
    const num = h('span', { class: 'xk-num' }, i + 1);
    const small = h('small');
    const b = h('button', { type: 'button', onClick: () => go(i) }, num, h('span', null, h('b', null, t), small));
    return { li: h('li', null, b), b, num, small };
  });
  const trayEl = h('div', { class: 'xk-tray' });
  const openEl = h('div', { class: 'xk-opening', role: 'status' });
  function drawOpening() {
    openEl.hidden = !opening.length;
    setChildren(openEl, opening.length ? h('span', { class: 'spinner' }) : null, opening.length ? h('span', null, opening.length === 1 ? `Opening ${opening[0]}…` : `Opening ${opening.length} files…`) : null);
  }
  const body = h('div', { class: 'xk-body' });
  const back = button('Back', { icon: 'arrow-left', onClick: () => go(st.step - 1) });
  const next = button('', { variant: 'primary', attrs: { class: 'tk-btn primary xk-next' }, onClick: () => go(st.step + 1) });
  let armed = 0;
  const wipe = button('Start over', {
    variant: 'ghost', size: 'sm',
    onClick: () => {
      if (!armed) {
        setChildren(wipe, h('span', null, 'Clear everything?'));
        armed = window.setTimeout(() => { armed = 0; setChildren(wipe, h('span', null, 'Start over')); }, 4000);
        return;
      }
      clearTimeout(armed);
      armed = 0;
      setChildren(wipe, h('span', null, 'Start over'));
      round++;
      latest.clear();
      for (const s of shots.values()) clearShot(s);
      shots.clear();
      for (const d of docs) { d.seq++; freePages(d.pages); }
      docs.length = 0;
      tray.length = 0;
      trayKey = '';
      st = FRESH();
      store.set(st);
      syncShots();
      photos.rebuild();
      go(0);
    },
  });
  const kit = h('div', { class: 'xk' }, h('ol', { class: 'xk-steps', 'aria-label': 'Steps' }, tabs.map((t) => t.li)), body, h('div', { class: 'xk-foot' }, back, wipe, next));

  function top() {
    if (kit.getBoundingClientRect().top < 60) kit.scrollIntoView({ block: 'start' });
  }
  /** Each step is a browser history entry, so the phone's Back button goes one step back and files stay. */
  function go(i: number, focus = true, push = true) {
    if (push && focus && Math.max(0, Math.min(3, i)) !== st.step) history.pushState({ ...history.state, xk: Math.max(0, Math.min(3, i)) }, '');
    if (i === 1 && !st.exam) {
      if (st.step === 0) toast('No exam chosen, so common limits are used. You can change them in step 1.', 'info', 3500);
      st.exam = 'custom';
      syncShots();
    }
    st.step = Math.max(0, Math.min(3, i));
    save();
    setChildren(body, openEl, trayEl, steps[st.step].el);
    steps[st.step].show();
    changed();
    if (focus) {
      top();
      steps[st.step].el.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    }
  }

  let trayKey = '';
  function drawTray() {
    trayEl.hidden = !tray.length;
    const opts = [...active().map((s) => ({ value: s.cfg.id, label: s.cfg.label + (s.file ? ' (replace)' : '') })), { value: 'doc', label: 'Document' }];
    const key = JSON.stringify([tray.map((t) => t.file.name + t.file.size), opts]);
    if (key === trayKey) return;
    trayKey = key;
    for (const t of tray) if (!opts.some((o) => o.value === t.to)) t.to = 'doc';
    const put = button(`Place ${tray.length} file${tray.length === 1 ? '' : 's'}`, {
      variant: 'primary', size: 'sm',
      onClick: async () => {
        const items = tray.splice(0);
        changed();
        const taken = new Set<string>();
        for (const t of items) {
          if (t.to !== 'doc' && taken.has(t.to)) await addTray(t.file); // two files for one place: ask again
          else if (t.to === 'doc') await addDoc(t.file);
          else {
            taken.add(t.to);
            await place(t.file, t.to);
          }
        }
        if (tray.length) toast('Two files had the same choice. Sort the ones that are left.');
        changed();
      },
    });
    setChildren(trayEl,
      h('div', { class: 'xk-bar' }, h('div', null, h('h3', null, 'What are these files?'), h('p', { class: 'xk-note' }, 'We made a guess. Correct it if needed, then place them.')), put),
      h('div', { class: 'xk-sort' }, tray.map((t) =>
        h('div', null, h('img', { src: t.thumb, alt: '' }),
          h('div', null, h('span', { title: t.file.name }, t.file.name), select(opts, { value: t.to, onChange: (v) => (t.to = v), attrs: { 'aria-label': `Use ${t.file.name} as` } })),
          button('', { size: 'sm', variant: 'ghost', icon: 'x', title: `Leave out ${t.file.name}`, onClick: () => { tray.splice(tray.indexOf(t), 1); changed(); } })))));
  }

  /** Something changed: refresh the stepper, the tray and the open step. */
  function changed() {
    const need = needed();
    const done = need.filter((s) => s.out && s.out.state !== 'bad').length;
    const list = entries().filter((e) => e.state !== 'skip');
    const pass = list.filter((e) => e.state === 'ok').length;
    const badDocs = docs.filter((d) => !d.busy && d.state === 'bad').length;
    const status: [string, '' | 'done' | 'fix'][] = [
      [st.exam ? (st.exam === 'custom' ? st.customName || 'Own limits' : exam().name) : 'Choose your exam', active().some((s) => limitProblem(s.cfg)) ? 'fix' : st.exam ? 'done' : ''],
      [`${done} of ${need.length} ready`, active().some((s) => s.error || s.out?.state === 'bad') ? 'fix' : need.length && done === need.length ? 'done' : ''],
      [badDocs ? `${badDocs} to fix` : docs.length ? `${docs.length} added` : 'If your form asks', badDocs ? 'fix' : docs.length && docs.every((d) => !d.busy) ? 'done' : ''],
      [downloaded ? 'Downloaded' : `${pass} of ${list.length} pass`, downloaded ? 'done' : ''],
    ];
    tabs.forEach((t, i) => {
      const [text, cls] = status[i];
      t.small.textContent = text;
      t.b.className = cls;
      t.b.setAttribute('aria-label', `Step ${i + 1}, ${TITLES[i]}: ${text}`);
      if (i === st.step) t.b.setAttribute('aria-current', 'step');
      else t.b.removeAttribute('aria-current');
      setChildren(t.num, cls === 'done' ? icon('check') : cls === 'fix' ? '!' : i + 1);
    });
    back.hidden = st.step === 0;
    next.hidden = st.step === 3;
    setChildren(next, h('span', null, 'Next', h('span', { class: 'xk-wide' }, NEXT[st.step])), icon('arrow-right'));
    drawTray();
    drawOpening();
    steps[st.step].refresh();
    const risk = hasFiles() && !downloaded;
    if (risk !== guarded) window[(guarded = risk) ? 'addEventListener' : 'removeEventListener']('beforeunload', guard);
  }
  // Files live in memory only: ask before a reload or a closed tab throws them away.
  let guarded = false;
  const guard = (e: BeforeUnloadEvent) => e.preventDefault();

  // Files can be dropped anywhere on the kit.
  kit.addEventListener('dragover', (e) => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); kit.classList.add('over'); } });
  kit.addEventListener('dragleave', (e) => { if (!kit.contains(e.relatedTarget as Node)) kit.classList.remove('over'); });
  kit.addEventListener('drop', (e) => {
    kit.classList.remove('over');
    if (e.defaultPrevented) return; // a drop zone inside already took them
    e.preventDefault();
    void addFiles([...(e.dataTransfer?.files ?? [])], st.step === 2 ? 'doc' : undefined);
  });

  root.append(kit);
  syncShots();
  const onPop = (e: PopStateEvent) => { if (typeof e.state?.xk === 'number') go(e.state.xk, true, false); };
  window.addEventListener('popstate', onPop);
  const handed = ctx.handoff.splice(0);
  if (handed.length) st.step = 0;
  go(st.step, false);
  history.replaceState({ ...history.state, xk: st.step }, '');
  if (handed.length) void addFiles(handed);
  else if (restored && st.step > 0) toast('Your exam and limits were kept. Add your files again, because files are never stored.', 'info', 4500);
  return () => {
    window.removeEventListener('popstate', onPop);
    window.removeEventListener('beforeunload', guard);
    for (const s of shots.values()) clearShot(s);
    docs.forEach((d) => { d.seq++; freePages(d.pages); });
  };
};
export default mount;
