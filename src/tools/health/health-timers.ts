import { calcTool } from '../../lib/factories';
import { renderOptions, type OptionValues } from '../../lib/options';
import { badge, button, checkbox, fmt, h, notice, panel, progressBar, row, setChildren, sideLayout, stack, statGrid, toast } from '../../lib/ui';
import type { ToolMount } from '../types';
import { NOTE, need, plural, round } from './_health-core';
import { clock, createBeeper, ticker, wakeLock } from './_health-timer';

type Phase = { name: string; sec: number; color: string; round?: number };
const relabel = (btn: HTMLButtonElement, text: string) => {
  const s = btn.querySelector('span');
  if (s) s.textContent = text;
  else btn.append(text);
};
/** Pausable stopwatch based on the wall clock, so slow or missed ticks never add drift. */
function stopwatch() {
  let base = 0, started: number | null = null;
  return {
    get running() { return started !== null; },
    get sec() { return base + (started === null ? 0 : (performance.now() - started) / 1000); },
    start() { started ??= performance.now(); },
    pause() { base = this.sec; started = null; },
    set(s: number) { base = Math.max(0, s); if (started !== null) started = performance.now(); },
  };
}

const PATTERNS: Record<string, [number, number, number, number]> = { box: [4, 4, 4, 4], '478': [4, 7, 8, 0], coherent: [5.5, 0, 5.5, 0], calm: [4, 0, 6, 0] };

const breathing: ToolMount = (root) => {
  const beeper = createBeeper(), lock = wakeLock(), sw = stopwatch();
  let raf = 0, lastPhase = -1, finished = false;
  const circle = h('div', { style: 'width:130px;height:130px;border-radius:50%;background:linear-gradient(135deg,var(--accent),var(--info));opacity:.9' });
  const word = h('div', { style: 'font-size:1.5rem;font-weight:700', 'aria-live': 'polite' }, 'Ready');
  const count = h('div', { style: 'font-size:1.05rem;color:var(--text-2);font-variant-numeric:tabular-nums' }, 'Press start when you are comfortable');
  const bar = progressBar();
  bar.set(0);
  const stats = statGrid();
  const opts = renderOptions(
    [
      { key: 'pattern', label: 'Pattern', type: 'select', default: 'box', options: [{ value: 'box', label: 'Box breathing 4-4-4-4' }, { value: 'calm', label: 'Long exhale 4-6' }, { value: 'coherent', label: 'Coherent 5.5-5.5' }, { value: '478', label: '4-7-8 breathing' }, { value: 'custom', label: 'Custom' }] },
      ...(['Inhale', 'Hold after inhale', 'Exhale', 'Hold after exhale'] as const).map((label, i) => ({ key: 'c' + i, label: `${label} (seconds)`, type: 'number' as const, default: [4, 2, 6, 0][i], min: 0, max: 20, step: 0.5, showIf: (v: OptionValues) => v.pattern === 'custom' })),
      { key: 'min', label: 'Session length', type: 'range', default: 3, min: 1, max: 20, unit: ' min' },
      { key: 'sound', label: 'Soft sound at each change', type: 'checkbox', default: true },
    ],
    (_, key) => { if (key !== 'sound') reset(); },
    { stack: true },
  );
  const go = button('Start', { variant: 'primary', size: 'lg', onClick: () => (sw.running ? pause() : start()) });
  const plan = () => {
    const v = opts.values;
    const p = v.pattern === 'custom' ? [need(v.c0, 'inhale', 1, 20, 'seconds'), need(v.c1, 'hold after inhale', 0, 20, 'seconds'), need(v.c2, 'exhale', 1, 20, 'seconds'), need(v.c3, 'hold after exhale', 0, 20, 'seconds')] : PATTERNS[v.pattern];
    const cycle = p.reduce((a, b) => a + b, 0);
    const cycles = Math.max(1, Math.round((v.min * 60) / cycle));
    return { p, cycle, cycles, total: cycles * cycle };
  };
  function start() {
    try { plan(); } catch (e: any) { toast(e.message, 'error'); return; }
    if (finished) reset();
    beeper.unlock();
    void lock.on();
    sw.start();
    relabel(go, 'Pause');
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }
  function pause() {
    sw.pause();
    lock.off();
    cancelAnimationFrame(raf);
    relabel(go, 'Resume');
  }
  function reset() {
    sw.pause();
    sw.set(0);
    lock.off();
    cancelAnimationFrame(raf);
    lastPhase = -1;
    finished = false;
    relabel(go, 'Start');
    word.textContent = 'Ready';
    count.textContent = 'Press start when you are comfortable';
    circle.style.transform = 'scale(1)';
    bar.set(0);
    info();
  }
  function info() {
    try {
      const { p, cycle, cycles, total } = plan();
      stats.update([{ label: 'Rhythm', value: p.map((x) => fmt(x, 1)).join('-'), hint: 'In, hold, out, hold' }, { label: 'Breaths per minute', value: fmt(60 / cycle, 1) }, { label: 'Session', value: clock(total), hint: plural(cycles, 'breath') }]);
    } catch (e: any) {
      stats.update([{ label: 'Check the pattern', value: '—', hint: e.message }]);
    }
  }
  function frame() {
    const { p, cycle, total } = plan();
    const t = sw.sec;
    if (t >= total) {
      reset();
      finished = true;
      word.textContent = 'Well done';
      count.textContent = 'Session complete. Notice how you feel.';
      bar.set(1);
      if (opts.values.sound) beeper.beep(523, 0.6, 0.15);
      return;
    }
    let x = t % cycle, i = 0;
    while (i < 3 && x >= p[i]) x -= p[i++];
    if (i !== lastPhase) {
      lastPhase = i;
      word.textContent = ['Breathe in', 'Hold', 'Breathe out', 'Hold'][i];
      if (opts.values.sound) beeper.beep([440, 392, 330, 392][i], 0.35, 0.1);
    }
    const ease = 0.5 - Math.cos(Math.PI * Math.min(1, x / (p[i] || 1))) / 2;
    const size = i === 0 ? ease : i === 1 ? 1 : i === 2 ? 1 - ease : 0;
    circle.style.transform = `scale(${1 + size * 0.85})`;
    count.textContent = `${Math.max(1, Math.ceil(p[i] - x))} · ${clock(total - t)} left`;
    bar.set(t / total);
    raf = requestAnimationFrame(frame);
  }
  root.append(
    sideLayout(
      panel('Settings', opts.el),
      h('div', { class: 'tk-col' },
        panel('Breathe', h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center' }, h('div', { style: 'width:260px;max-width:100%;height:260px;display:grid;place-items:center' }, circle), word, count, row(go, button('Reset', { icon: 'rotate-ccw', onClick: reset }))), bar),
        stats,
        h('p', { class: 'tk-hint', style: 'margin:0' }, `Breathe gently through the nose and stop if you feel dizzy. Shorten or skip the holds if you are pregnant or have a heart or lung condition, and never practise in water or while driving. ${NOTE}`),
      ),
    ),
  );
  reset();
  return () => { cancelAnimationFrame(raf); lock.off(); beeper.close(); };
};

const PRESETS: Record<string, Partial<OptionValues>> = {
  hiit: { prep: 10, work: 40, rest: 20, rounds: 8, sets: 1, setRest: 60, cool: 0 },
  tabata: { prep: 10, work: 20, rest: 10, rounds: 8, sets: 1, setRest: 60, cool: 0 },
  even: { prep: 10, work: 30, rest: 30, rounds: 10, sets: 1, setRest: 60, cool: 60 },
  seven: { prep: 10, work: 30, rest: 10, rounds: 12, sets: 1, setRest: 60, cool: 0 },
  box: { prep: 10, work: 180, rest: 60, rounds: 3, sets: 1, setRest: 60, cool: 0 },
};

const interval: ToolMount = (root) => {
  const beeper = createBeeper(), lock = wakeLock(), sw = stopwatch();
  let phases: Phase[] = [], total = 0, lastIdx = -1, lastSec = -1, stopTick: (() => void) | null = null, error = '';
  const nums = ['prep', 'work', 'rest', 'rounds', 'sets', 'setRest', 'cool'];
  const opts = renderOptions(
    [
      { key: 'preset', label: 'Preset', type: 'select', default: 'hiit', options: [{ value: 'hiit', label: 'HIIT 40/20 × 8' }, { value: 'tabata', label: 'Tabata 20/10 × 8' }, { value: 'even', label: 'Intervals 30/30 × 10' }, { value: 'seven', label: 'Seven-minute circuit 30/10 × 12' }, { value: 'box', label: 'Boxing rounds 3:00/1:00 × 3' }, { value: 'custom', label: 'Custom' }] },
      { key: 'work', label: 'Work (seconds)', type: 'number', default: 40, min: 1, max: 3600 },
      { key: 'rest', label: 'Rest (seconds)', type: 'number', default: 20, min: 0, max: 3600 },
      { key: 'rounds', label: 'Rounds', type: 'number', default: 8, min: 1, max: 100 },
      { key: 'sets', label: 'Sets', type: 'number', default: 1, min: 1, max: 20 },
      { key: 'setRest', label: 'Rest between sets (seconds)', type: 'number', default: 60, min: 0, max: 3600, showIf: (v) => v.sets > 1 },
      { key: 'prep', label: 'Get ready (seconds)', type: 'number', default: 10, min: 0, max: 300 },
      { key: 'cool', label: 'Cool down (seconds)', type: 'number', default: 0, min: 0, max: 3600 },
      { key: 'sound', label: 'Beeps', type: 'checkbox', default: true },
    ],
    (v, key) => {
      if (key === 'sound') return;
      if (key === 'preset') { for (const [k, x] of Object.entries(PRESETS[v.preset] ?? {})) opts.set(k, x); opts.refresh(); }
      else if (nums.includes(key)) opts.set('preset', 'custom');
      reset();
    },
    { stack: true },
  );
  const name = h('div', { style: 'font-size:1.3rem;font-weight:700', 'aria-live': 'polite' });
  const big = h('div', { style: 'font-size:clamp(3.6rem,16vw,6.5rem);font-weight:800;line-height:1;font-variant-numeric:tabular-nums;letter-spacing:-.03em' });
  const next = h('div', { style: 'color:var(--text-2)' });
  const face = h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;padding:26px 14px;border-radius:var(--radius-lg);border:2px solid var(--border);background:var(--surface-2)' }, name, big, next);
  const bar = progressBar(), stats = statGrid(), msg = h('div');
  const go = button('Start', { variant: 'primary', size: 'lg', onClick: () => (sw.running ? pause() : start()) });

  function build() {
    const v = opts.values;
    const n = (k: string, label: string, lo: number, hi: number) => Math.round(need(v[k], label, lo, hi));
    const work = n('work', 'work time', 1, 3600), rest = n('rest', 'rest time', 0, 3600), rounds = n('rounds', 'rounds', 1, 100), sets = n('sets', 'sets', 1, 20);
    const setRest = sets > 1 ? n('setRest', 'rest between sets', 0, 3600) : 0, prep = n('prep', 'get-ready time', 0, 300), cool = n('cool', 'cool-down time', 0, 3600);
    const list: Phase[] = [];
    if (prep) list.push({ name: 'Get ready', sec: prep, color: 'var(--info)' });
    for (let s = 1; s <= sets; s++) {
      for (let r = 1; r <= rounds; r++) {
        list.push({ name: `Work · round ${r} of ${rounds}${sets > 1 ? `, set ${s} of ${sets}` : ''}`, sec: work, color: 'var(--danger)', round: r });
        if (rest && r < rounds) list.push({ name: 'Rest', sec: rest, color: 'var(--success)' });
      }
      if (setRest && s < sets) list.push({ name: 'Rest between sets', sec: setRest, color: 'var(--success)' });
    }
    if (cool) list.push({ name: 'Cool down', sec: cool, color: 'var(--info)' });
    phases = list;
    total = list.reduce((a, p) => a + p.sec, 0);
    stats.update([{ label: 'Total time', value: clock(total) }, { label: 'Work', value: clock(work * rounds * sets) }, { label: 'Work rounds', value: rounds * sets }]);
  }
  const locate = (t: number) => {
    let i = 0, x = t;
    while (i < phases.length && x >= phases[i].sec) x -= phases[i++].sec;
    return { i, into: x };
  };
  const startOf = (i: number) => phases.slice(0, i).reduce((a, p) => a + p.sec, 0);
  const beep = (f: number, s: number) => { if (opts.values.sound) beeper.beep(f, s); };

  function paint() {
    if (error) return;
    const t = sw.sec, { i, into } = locate(t);
    if (i >= phases.length) {
      halt();
      sw.set(0);
      lastIdx = -1;
      name.textContent = 'Workout complete';
      big.textContent = '00:00';
      next.textContent = `Total ${clock(total)}`;
      face.style.borderColor = 'var(--success)';
      bar.set(1);
      relabel(go, 'Start again');
      beep(988, 0.7);
      return;
    }
    const p = phases[i], left = Math.ceil(p.sec - into);
    if (sw.running) {
      if (i !== lastIdx) beep(p.round ? 988 : 587, 0.45);
      else if (left !== lastSec && left <= 3) beep(740, 0.12);
    }
    lastIdx = i;
    lastSec = left;
    name.textContent = p.name;
    big.textContent = clock(left);
    big.style.color = p.color;
    face.style.borderColor = p.color;
    next.textContent = phases[i + 1] ? `Next: ${phases[i + 1].name} (${clock(phases[i + 1].sec)})` : 'Last one';
    bar.set(t / total);
  }
  function halt() {
    sw.pause();
    lock.off();
    stopTick?.();
    stopTick = null;
  }
  function start() {
    if (error) { toast(error, 'error'); return; }
    beeper.unlock();
    void lock.on();
    if (sw.sec === 0) lastIdx = -1;
    sw.start();
    relabel(go, 'Pause');
    stopTick?.();
    stopTick = ticker(100, paint);
    paint();
  }
  function pause() {
    halt();
    relabel(go, 'Resume');
    paint();
  }
  function reset() {
    halt();
    sw.set(0);
    lastIdx = -1;
    error = '';
    relabel(go, 'Start');
    try {
      build();
      setChildren(msg);
      paint();
    } catch (e: any) {
      error = e.message;
      setChildren(msg, notice(error, 'warn'));
      name.textContent = 'Check the settings';
      big.textContent = '--:--';
      next.textContent = '';
    }
  }
  const skip = (dir: 1 | -1) => {
    if (error) return;
    const { i, into } = locate(sw.sec);
    const to = dir === 1 ? i + 1 : into > 2 ? i : i - 1;
    if (to >= phases.length) return;
    sw.set(startOf(Math.max(0, to)));
    paint();
  };
  root.append(
    sideLayout(
      panel('Workout', opts.el),
      h('div', { class: 'tk-col' }, msg, face, bar, row(button('Previous interval', { icon: 'chevron-left', onClick: () => skip(-1) }), go, button('Next interval', { icon: 'chevron-right', onClick: () => skip(1) }), button('Reset', { icon: 'rotate-ccw', onClick: reset })), stats,
        h('p', { class: 'tk-hint', style: 'margin:0' }, `Three short beeps count down, a long high beep means work and a long low beep means rest. The screen stays on while the timer runs where the browser allows it. Warm up first and stop if you feel pain or dizziness. ${NOTE}`)),
    ),
  );
  reset();
  return () => { halt(); beeper.close(); };
};

const eyeBreak: ToolMount = (root) => {
  const beeper = createBeeper(), sw = stopwatch();
  const title = document.title;
  let stopTick: (() => void) | null = null, onBreak = false, done = 0, waiting = false;
  const opts = renderOptions(
    [
      { key: 'work', label: 'Screen time before a break', type: 'range', default: 20, min: 5, max: 60, step: 5, unit: ' min' },
      { key: 'rest', label: 'Break length', type: 'range', default: 20, min: 20, max: 120, step: 10, unit: ' s' },
      { key: 'sound', label: 'Sound', type: 'checkbox', default: true },
      { key: 'auto', label: 'Start the next round by itself', type: 'checkbox', default: true },
    ],
    (_, key) => { if (key === 'work' || key === 'rest') reset(); },
    { stack: true },
  );
  const label = h('div', { style: 'font-size:1.25rem;font-weight:700', 'aria-live': 'polite' });
  const big = h('div', { style: 'font-size:clamp(3.4rem,14vw,6rem);font-weight:800;line-height:1;font-variant-numeric:tabular-nums' });
  const tip = h('div', { style: 'color:var(--text-2);max-width:46ch' });
  const face = h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;padding:28px 16px;border-radius:var(--radius-lg);border:2px solid var(--border);background:var(--surface-2)' }, label, big, tip);
  const bar = progressBar(), stats = statGrid();
  const go = button('Start', { variant: 'primary', size: 'lg', onClick: () => { if (sw.running) { pause(); paint(); } else start(); } });
  const note = checkbox('Show a desktop notification', {
    onChange: async (on) => {
      if (!on) return;
      const ok = 'Notification' in window && (await Notification.requestPermission().catch(() => 'denied')) === 'granted';
      if (!ok) { note.input.checked = false; toast('Notifications are blocked or not supported in this browser', 'error'); }
    },
  });
  const len = () => (onBreak ? opts.values.rest : opts.values.work * 60);
  const tell = (a: string, b: string) => {
    if (!note.input.checked) return;
    try { new Notification(a, { body: b, tag: 'eye-break' }); } catch { /* not allowed on some phones */ }
  };
  function change() {
    if (onBreak) done++;
    onBreak = !onBreak;
    sw.set(0);
    if (onBreak) { if (opts.values.sound) beeper.beep(660, 0.5); tell('Time for an eye break', `Look at something about 6 metres (20 feet) away for ${opts.values.rest} seconds.`); }
    else {
      if (opts.values.sound) beeper.beep(440, 0.5);
      if (!opts.values.auto) { waiting = true; pause(); relabel(go, 'Start next round'); }
    }
  }
  function paint() {
    if (sw.running && sw.sec >= len()) change();
    const left = len() - sw.sec;
    label.textContent = onBreak ? 'Look far away' : waiting ? 'Break done' : sw.running ? 'Working' : sw.sec > 0 ? 'Paused' : 'Ready';
    big.textContent = clock(left);
    big.style.color = onBreak ? 'var(--success)' : 'var(--text)';
    face.style.borderColor = onBreak ? 'var(--success)' : 'var(--border)';
    tip.textContent = onBreak ? 'Look at something at least 6 metres (20 feet) away and blink slowly.' : 'You can switch to another tab. The countdown also shows in the tab title.';
    bar.set(sw.sec / len());
    stats.update([{ label: 'Breaks taken', value: done }, { label: 'Next', value: onBreak ? 'Back to work' : `${opts.values.rest}-second break` }]);
    document.title = sw.running ? `${clock(left)} ${onBreak ? 'eye break' : 'until eye break'}` : title;
  }
  function start() {
    beeper.unlock();
    waiting = false;
    sw.start();
    relabel(go, 'Pause');
    stopTick?.();
    stopTick = ticker(250, paint);
    paint();
  }
  function pause() {
    sw.pause();
    stopTick?.();
    stopTick = null;
    relabel(go, 'Resume');
  }
  function reset() {
    pause();
    sw.set(0);
    onBreak = false;
    waiting = false;
    relabel(go, 'Start');
    paint();
  }
  root.append(
    sideLayout(
      panel('Settings', opts.el, note),
      h('div', { class: 'tk-col' }, face, bar, row(go, button('Take a break now', { icon: 'eye', onClick: () => { if (onBreak) return; if (!sw.running) start(); change(); paint(); } }), button('Reset', { icon: 'rotate-ccw', onClick: () => { done = 0; reset(); } })), stats,
        h('p', { class: 'tk-hint', style: 'margin:0' }, `The 20-20-20 habit: every 20 minutes, look about 20 feet away for 20 seconds. It is recommended by the American Academy of Ophthalmology to ease tired eyes. See an eye doctor for lasting pain, redness or blurred vision. ${NOTE}`)),
    ),
  );
  reset();
  return () => { sw.pause(); stopTick?.(); beeper.close(); document.title = title; };
};

const rad = (deg: number) => (deg * Math.PI) / 180;
const screenDistance = calcTool({
  fields: [
    { key: 'use', label: 'Screen is a', type: 'segmented', options: [{ value: 'desk', label: 'Monitor or laptop' }, { value: 'tv', label: 'TV or projector' }], default: 'desk' },
    { key: 'diagD', label: 'Screen size (inches, diagonal)', type: 'number', default: 24, min: 5, max: 60, step: 0.1, showIf: (v) => v.use !== 'tv' },
    { key: 'diagT', label: 'Screen size (inches, diagonal)', type: 'number', default: 55, min: 15, max: 300, step: 0.1, showIf: (v) => v.use === 'tv' },
    { key: 'ar', label: 'Shape', type: 'select', options: [{ value: '16:9', label: '16:9 widescreen' }, { value: '16:10', label: '16:10' }, { value: '21:9', label: '21:9 ultrawide' }, { value: '32:9', label: '32:9 super ultrawide' }, { value: '3:2', label: '3:2' }, { value: '4:3', label: '4:3' }], default: '16:9' },
    { key: 'px', label: 'Horizontal resolution', type: 'select', options: [{ value: '1280', label: '1280 (HD)' }, { value: '1920', label: '1920 (Full HD)' }, { value: '2560', label: '2560 (QHD)' }, { value: '3440', label: '3440 (ultrawide QHD)' }, { value: '3840', label: '3840 (4K)' }, { value: '5120', label: '5120 (5K)' }, { value: '7680', label: '7680 (8K)' }], default: '1920' },
    { key: 'cm', label: 'My distance now (cm)', type: 'number', default: 60, min: 10, max: 2000, hint: 'Eyes to screen. An arm’s length is about 60 cm.' },
  ],
  compute: (v) => {
    const tv = v.use === 'tv';
    const diag = tv ? need(v.diagT, 'screen size', 15, 300, 'inches') : need(v.diagD, 'screen size', 5, 60, 'inches');
    const [a, b] = String(v.ar).split(':').map(Number);
    const w = (diag * 2.54 * a) / Math.hypot(a, b);
    const at = (deg: number) => w / 2 / Math.tan(rad(deg / 2));
    const sharp = w / Number(v.px) / Math.tan(rad(1 / 60));
    const show = (cm: number) => (tv || cm >= 200 ? `${fmt(cm / 100, 2)} m` : `${fmt(cm, 0)} cm`);
    const ft = (cm: number) => `${fmt(cm / 30.48, 1)} ft`;
    const lo = tv ? at(40) : Math.max(50, at(60)), hi = tv ? at(30) : Math.max(75, at(40));
    const now = Number.isFinite(v.cm) ? need(v.cm, 'your distance', 10, 2000, 'cm') : null;
    const status = now === null ? '' : now < lo ? `Move back about ${show(lo - now)}` : now > hi ? (tv ? `Closer than ${show(hi)} feels more immersive` : 'Fine if you can read comfortably; enlarge text if you lean in') : 'Your distance is in the range';
    return {
      results: [
        { label: 'Comfortable distance', value: `${show(lo)} – ${show(hi)}`, big: true, hint: `${ft(lo)} – ${ft(hi)}${status ? `. ${status}` : ''}` },
        { label: 'Pixels blend together beyond', value: show(sharp), hint: 'For 20/20 vision (1 arcminute)' },
        { label: 'Screen width', value: `${fmt(w, 1)} cm` },
        ...(now === null ? [] : [{ label: 'Your viewing angle now', value: `${fmt((2 * Math.atan(w / 2 / now) * 180) / Math.PI, 0)}°` }, { label: 'Smallest easy text here', value: `${fmt(now * 10 * Math.tan(rad(20 / 60)), 1)} mm tall`, hint: 'Capital letter height, 20 arcminutes' }]),
      ],
      table: { title: `Distances for ${v.ar} screens`, headers: ['Size', 'Width (cm)', '40° angle', '30° angle'], rows: (tv ? [32, 40, 43, 50, 55, 65, 75, 85, 100] : [13, 14, 15.6, 22, 24, 27, 32, 34]).map((s) => { const x = (s * 2.54 * a) / Math.hypot(a, b); const d = (deg: number) => show(x / 2 / Math.tan(rad(deg / 2))); return [`${s}″`, round(x, 1), d(40), d(30)]; }), csvName: 'screen-distance.csv' },
      note: `${tv ? 'TV range: a 30° viewing angle (SMPTE guideline) to 40° (cinema-like, close to the THX suggestion).' : 'Desk range: at least 50 cm, in line with OSHA advice of 20 to 40 inches, and far enough to see the screen without turning your head much. Keep the top edge at or just below eye level.'} ${NOTE}`,
    };
  },
});

export default {
  'breathing-exercise': breathing,
  'interval-timer': interval,
  'eye-break-timer': eyeBreak,
  'screen-distance-calculator': screenDistance,
} satisfies Record<string, ToolMount>;
