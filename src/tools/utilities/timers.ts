/** Stopwatch, countdown timer and Pomodoro timer. */
import type { ToolMount } from '../types';
import { h, stack, panel, button, setChildren, persisted, toast, copyText, downloadText, checkbox, numberInput, field, select, input, segmented } from '../../lib/ui';
import { injectStyle, dataTable, todayISO } from './_kit';
import { presets as fromAddress } from '../../lib/preset';

injectStyle(
  'timers',
  `
.ub-clock{font-variant-numeric:tabular-nums;font-weight:800;letter-spacing:-.03em;text-align:center;line-height:1;font-size:clamp(3rem,11vw,6.5rem);color:var(--text)}
.ub-clock small{font-size:.45em;color:var(--text-3);font-weight:700}
.ub-ringwrap{position:relative;width:min(320px,80vw);aspect-ratio:1;margin:0 auto}
.ub-ringwrap svg{width:100%;height:100%;transform:rotate(-90deg)}
.ub-ringwrap .ub-in{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px}
.ub-ringwrap .ub-clock{font-size:clamp(2.6rem,9vw,4.4rem)}
.ub-ctrl{display:flex;justify-content:center;gap:10px;flex-wrap:wrap}
.ub-ctrl .tk-btn{min-width:120px}
.ub-phase{font-weight:700;text-transform:uppercase;letter-spacing:.08em;font-size:.8rem;color:var(--ph,var(--accent))}
.ub-dots{display:flex;gap:6px;justify-content:center}
.ub-dots i{width:10px;height:10px;border-radius:50%;background:var(--surface-3);display:block}
.ub-dots i.on{background:var(--ph,var(--accent))}
.ub-presets{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
.ub-kbd{font-size:.76rem;color:var(--text-3);text-align:center}
.ub-kbd kbd{font-family:var(--mono);background:var(--surface-2);border:1px solid var(--border);border-radius:5px;padding:1px 5px}
`,
);

const pad = (n: number, w = 2) => String(Math.floor(n)).padStart(w, '0');
function fmtMs(ms: number, cs = true): string {
  const t = Math.max(0, ms);
  const hh = Math.floor(t / 3600000);
  const mm = Math.floor((t % 3600000) / 60000);
  const ss = Math.floor((t % 60000) / 1000);
  const c = Math.floor((t % 1000) / 10);
  return `${hh ? pad(hh) + ':' : ''}${pad(mm)}:${pad(ss)}${cs ? '.' + pad(c) : ''}`;
}
function fmtCountdown(ms: number): string {
  const t = Math.max(0, Math.ceil(ms / 1000));
  const hh = Math.floor(t / 3600);
  const mm = Math.floor((t % 3600) / 60);
  const ss = t % 60;
  return `${hh ? hh + ':' : ''}${pad(mm)}:${pad(ss)}`;
}

let audio: AudioContext | null = null;
function ensureAudio() {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
  } catch {
    audio = null;
  }
  return audio;
}
type Sound = 'beep' | 'chime' | 'digital' | 'none';
function playSound(kind: Sound, volume = 0.6) {
  const ac = ensureAudio();
  if (!ac || kind === 'none') return;
  const t0 = ac.currentTime;
  const notes: [number, number, number][] =
    kind === 'chime'
      ? [
          [659.25, 0, 0.6],
          [783.99, 0.18, 0.6],
          [1046.5, 0.36, 0.9],
        ]
      : kind === 'digital'
        ? [
            [1760, 0, 0.08],
            [1760, 0.12, 0.08],
            [1760, 0.24, 0.08],
            [1760, 0.36, 0.08],
          ]
        : [
            [880, 0, 0.18],
            [880, 0.28, 0.18],
            [880, 0.56, 0.3],
          ];
  for (const [f, dt, dur] of notes) {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = kind === 'chime' ? 'sine' : kind === 'digital' ? 'square' : 'triangle';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0 + dt);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume * (kind === 'digital' ? 0.25 : 0.5)), t0 + dt + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + dur);
    o.connect(g).connect(ac.destination);
    o.start(t0 + dt);
    o.stop(t0 + dt + dur + 0.05);
  }
}
function notify(title: string, body: string) {
  try {
    if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body, silent: false });
  } catch {
    /* ignore */
  }
}
async function askNotify(): Promise<boolean> {
  if (!('Notification' in window)) {
    toast('Notifications are not supported in this browser', 'error');
    return false;
  }
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') {
    toast('Notifications are blocked for this site in your browser settings', 'error', 3500);
    return false;
  }
  return (await Notification.requestPermission()) === 'granted';
}

function ring() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 120 120');
  const bg = document.createElementNS(NS, 'circle');
  const fg = document.createElementNS(NS, 'circle');
  const C = 2 * Math.PI * 54;
  for (const c of [bg, fg]) {
    c.setAttribute('cx', '60');
    c.setAttribute('cy', '60');
    c.setAttribute('r', '54');
    c.setAttribute('fill', 'none');
    c.setAttribute('stroke-width', '8');
  }
  bg.setAttribute('style', 'stroke:var(--surface-3)');
  fg.setAttribute('style', 'stroke:var(--ph,var(--accent));transition:stroke-dashoffset .25s linear');
  fg.setAttribute('stroke-linecap', 'round');
  fg.setAttribute('stroke-dasharray', String(C));
  svg.append(bg, fg);
  const inner = h('div', { class: 'ub-in' });
  const el = h('div', { class: 'ub-ringwrap' }, svg, inner);
  return {
    el,
    inner,
    set(f: number) {
      fg.setAttribute('stroke-dashoffset', String(C * (1 - Math.max(0, Math.min(1, f)))));
    },
  };
}

function keyHandler(ctx: { signal: AbortSignal }, map: Record<string, () => void>) {
  const on = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key === ' ' ? 'space' : e.key.toLowerCase();
    if (map[k]) {
      e.preventDefault();
      map[k]();
    }
  };
  document.addEventListener('keydown', on);
  ctx.signal.addEventListener('abort', () => document.removeEventListener('keydown', on));
}

function titleKeeper(ctx: { signal: AbortSignal }) {
  const orig = document.title;
  ctx.signal.addEventListener('abort', () => (document.title = orig));
  return (t: string | null) => (document.title = t ? `${t} · ${orig}` : orig);
}

// ---------------------------------------------------------------------------
const stopwatch: ToolMount = (root, ctx) => {
  const store = persisted('stopwatch', { running: false, start: 0, acc: 0, laps: [] as number[] });
  const st = store.get();
  const display = h('div', { class: 'ub-clock' });
  const lapNow = h('div', { class: 'tk-hint', style: 'text-align:center;font-size:1rem;font-variant-numeric:tabular-nums' });
  const startBtn = button('Start', { variant: 'primary', size: 'lg', icon: 'play', onClick: () => toggle() });
  const lapBtn = button('Lap', { size: 'lg', onClick: () => lapOrReset() });
  const lapsBox = h('div');
  const elapsed = () => st.acc + (st.running ? Date.now() - st.start : 0);
  const save = () => store.set(st);
  function toggle() {
    if (st.running) {
      st.acc += Date.now() - st.start;
      st.running = false;
    } else {
      st.start = Date.now();
      st.running = true;
    }
    save();
    sync();
  }
  function lapOrReset() {
    if (st.running) {
      st.laps.push(elapsed());
    } else {
      st.acc = 0;
      st.laps = [];
    }
    save();
    sync();
  }
  function sync() {
    setChildren(startBtn, h('span', null, st.running ? 'Stop' : elapsed() ? 'Resume' : 'Start'));
    startBtn.className = 'tk-btn lg ' + (st.running ? 'danger' : 'primary');
    setChildren(lapBtn, h('span', null, st.running ? 'Lap' : 'Reset'));
    lapBtn.disabled = !st.running && !elapsed();
    renderLaps();
  }
  function renderLaps() {
    if (!st.laps.length) return setChildren(lapsBox, h('div', { class: 'tk-hint', style: 'text-align:center' }, 'Press Lap while running to record split times.'));
    const splits = st.laps.map((t, i) => t - (i ? st.laps[i - 1] : 0));
    const min = Math.min(...splits);
    const max = Math.max(...splits);
    const rows = st.laps
      .map((t, i) => [
        `Lap ${i + 1}`,
        fmtMs(splits[i]) + (splits.length > 1 && splits[i] === min ? ' · fastest' : splits.length > 1 && splits[i] === max ? ' · slowest' : ''),
        fmtMs(t),
      ])
      .reverse();
    const csv = () => ['Lap,Lap time (s),Total (s)', ...st.laps.map((t, i) => `${i + 1},${(splits[i] / 1000).toFixed(2)},${(t / 1000).toFixed(2)}`)].join('\n');
    setChildren(
      lapsBox,
      dataTable(['Lap', 'Lap time', 'Total'], rows, { title: `${st.laps.length} lap${st.laps.length > 1 ? 's' : ''}` }),
      h(
        'div',
        { class: 'tk-row', style: 'justify-content:center;margin-top:8px' },
        button('Copy laps', { size: 'sm', icon: 'copy', onClick: async () => (await copyText(csv()), toast('Copied')) }),
        button('Download CSV', { size: 'sm', icon: 'download', onClick: () => downloadText(csv(), 'stopwatch-laps.csv', 'text/csv') }),
      ),
    );
  }
  let raf = 0;
  const frame = () => {
    const e = elapsed();
    const [main, cs] = fmtMs(e).split('.');
    setChildren(display, main, h('small', null, '.' + cs));
    lapNow.textContent = st.laps.length ? `Current lap ${fmtMs(e - st.laps[st.laps.length - 1])}` : ' ';
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  ctx.signal.addEventListener('abort', () => cancelAnimationFrame(raf));
  keyHandler(ctx, { space: toggle, l: () => st.running && lapOrReset(), r: () => !st.running && lapOrReset() });
  root.append(
    stack(
      panel(
        null,
        h('div', { class: 'tk-col', style: 'gap:18px;padding:18px 0' }, display, lapNow, h('div', { class: 'ub-ctrl' }, startBtn, lapBtn), h('div', { class: 'ub-kbd', html: '<kbd>Space</kbd> start/stop · <kbd>L</kbd> lap · <kbd>R</kbd> reset · keeps running if you reload' })),
      ),
      lapsBox,
    ),
  );
  sync();
  return () => cancelAnimationFrame(raf);
};

// ---------------------------------------------------------------------------
const timer: ToolMount = (root, ctx) => {
  const store = persisted('timer', { h: 0, m: 5, s: 0, sound: 'beep' as Sound, repeat: true, end: 0, remaining: 0, total: 0, label: '' });
  const st = store.get();
  // ?set=h:0,m:10,s:0 sets the clock, unless a timer is already counting down.
  const given = fromAddress();
  if ((given.h || given.m || given.s) && !(st.end > Date.now())) {
    const part = (v: string | undefined, max: number) => Math.min(max, Math.max(0, Math.floor(Number(v) || 0)));
    Object.assign(st, { h: part(given.h, 99), m: part(given.m, 59), s: part(given.s, 59), end: 0, remaining: 0, total: 0 });
  }
  const setTitle = titleKeeper(ctx);
  const hIn = numberInput({ value: st.h, min: 0, max: 99 });
  const mIn = numberInput({ value: st.m, min: 0, max: 59 });
  const sIn = numberInput({ value: st.s, min: 0, max: 59 });
  const labelIn = input({ value: st.label, placeholder: 'Label (optional), e.g. Tea', onInput: (v) => ((st.label = v), save()) });
  const soundSel = select(
    [
      { value: 'beep', label: 'Beep' },
      { value: 'chime', label: 'Chime' },
      { value: 'digital', label: 'Digital alarm' },
      { value: 'none', label: 'No sound' },
    ],
    { value: st.sound, onChange: (v) => ((st.sound = v as Sound), save(), playSound(st.sound)) },
  );
  const repeat = checkbox('Keep ringing until I stop it', { checked: st.repeat, onChange: (v) => ((st.repeat = v), save()) });
  const r = ring();
  const display = h('div', { class: 'ub-clock' }, '00:00');
  const sub = h('div', { class: 'tk-hint' });
  r.inner.append(display, sub);
  const startBtn = button('Start', { variant: 'primary', size: 'lg', icon: 'play', onClick: () => startPause() });
  const resetBtn = button('Reset', { size: 'lg', icon: 'rotate-ccw', onClick: () => reset() });
  const plusBtn = button('+1 min', { size: 'lg', icon: 'plus', onClick: () => addMin() });
  const alarmBox = h('div');
  let ringing: ReturnType<typeof setInterval> | undefined;
  const save = () => store.set(st);
  const inputMs = () => ((Number(hIn.value) || 0) * 3600 + (Number(mIn.value) || 0) * 60 + (Number(sIn.value) || 0)) * 1000;
  const running = () => st.end > 0;
  const remaining = () => (running() ? st.end - Date.now() : st.remaining);
  for (const el of [hIn, mIn, sIn])
    el.addEventListener('input', () => {
      if (running()) return;
      st.h = Number(hIn.value) || 0;
      st.m = Number(mIn.value) || 0;
      st.s = Number(sIn.value) || 0;
      st.remaining = 0;
      st.total = 0;
      save();
      sync();
    });
  function startPause() {
    ensureAudio();
    stopAlarm();
    if (running()) {
      st.remaining = st.end - Date.now();
      st.end = 0;
    } else {
      const ms = st.remaining > 0 ? st.remaining : inputMs();
      if (ms <= 0) return toast('Set a time first', 'error');
      if (!st.remaining) st.total = ms;
      st.end = Date.now() + ms;
      st.remaining = 0;
    }
    save();
    sync();
  }
  function reset() {
    stopAlarm();
    st.end = 0;
    st.remaining = 0;
    st.total = 0;
    save();
    sync();
  }
  function addMin() {
    if (running()) st.end += 60000;
    else if (st.remaining > 0) st.remaining += 60000;
    else {
      st.m = (Number(mIn.value) || 0) + 1;
      mIn.value = String(st.m);
    }
    st.total += 60000;
    save();
    sync();
  }
  function stopAlarm() {
    clearInterval(ringing);
    ringing = undefined;
    setChildren(alarmBox);
  }
  function fire() {
    st.end = 0;
    st.remaining = 0;
    save();
    sync();
    const name = st.label.trim() || 'Timer';
    notify(`${name} finished`, 'Time is up!');
    playSound(st.sound);
    if (st.repeat && st.sound !== 'none') {
      let n = 0;
      ringing = setInterval(() => (++n > 40 ? stopAlarm() : playSound(st.sound)), 1500);
    }
    setChildren(
      alarmBox,
      h(
        'div',
        { class: 'tk-notice success', style: 'justify-content:space-between;align-items:center' },
        h('strong', null, `${name}: time is up!`),
        button('Stop alarm', { variant: 'primary', onClick: () => stopAlarm() }),
      ),
    );
  }
  function sync() {
    const run = running();
    const paused = !run && st.remaining > 0;
    setChildren(startBtn, h('span', null, run ? 'Pause' : paused ? 'Resume' : 'Start'));
    startBtn.className = 'tk-btn lg ' + (run ? 'danger' : 'primary');
    for (const el of [hIn, mIn, sIn]) el.disabled = run || paused;
  }
  const presets = h(
    'div',
    { class: 'ub-presets' },
    [1, 2, 3, 5, 10, 15, 20, 25, 30, 45, 60].map((m) =>
      button(m < 60 ? `${m} min` : '1 hour', {
        size: 'sm',
        variant: 'ghost',
        onClick: () => {
          reset();
          hIn.value = String(Math.floor(m / 60));
          mIn.value = String(m % 60);
          sIn.value = '0';
          st.h = Math.floor(m / 60);
          st.m = m % 60;
          st.s = 0;
          save();
          startPause();
        },
      }),
    ),
  );
  let raf = 0;
  let last = '';
  const frame = () => {
    const rem = remaining();
    if (running() && rem <= 0) fire();
    const show = running() || st.remaining > 0 ? rem : inputMs();
    const txt = fmtCountdown(show);
    if (txt !== last) {
      display.textContent = txt;
      last = txt;
      setTitle(running() ? txt : null);
    }
    const total = st.total || inputMs();
    r.set(running() || st.remaining > 0 ? rem / (total || 1) : 1);
    sub.textContent = running() ? `ends ${new Date(st.end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : st.remaining > 0 ? 'paused' : st.label || 'ready';
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  // keep firing when the tab is in the background (rAF pauses)
  const bg = setInterval(() => running() && remaining() <= 0 && fire(), 500);
  ctx.signal.addEventListener('abort', () => {
    cancelAnimationFrame(raf);
    clearInterval(bg);
    clearInterval(ringing);
  });
  keyHandler(ctx, { space: startPause, r: reset });
  root.append(
    stack(
      h(
        'div',
        { class: 'tk-side' },
        panel(
          'Set timer',
          h('div', { class: 'tk-options' }, field('Hours', hIn), field('Minutes', mIn), field('Seconds', sIn)),
          labelIn,
          field('Alarm sound', soundSel),
          repeat,
          button('Enable desktop notification', { size: 'sm', variant: 'ghost', icon: 'info', onClick: async () => (await askNotify()) && toast('Notifications on') }),
        ),
        panel(
          null,
          h('div', { class: 'tk-col', style: 'gap:16px;padding:8px 0' }, r.el, h('div', { class: 'ub-ctrl' }, startBtn, resetBtn, plusBtn), presets, alarmBox, h('div', { class: 'ub-kbd', html: '<kbd>Space</kbd> start/pause · <kbd>R</kbd> reset' })),
        ),
      ),
    ),
  );
  sync();
  return () => cancelAnimationFrame(raf);
};

// ---------------------------------------------------------------------------
type Phase = 'focus' | 'short' | 'long';
const PHASE_COLORS: Record<Phase, string> = { focus: 'var(--accent)', short: '#10b981', long: '#0ea5e9' };
const PHASE_NAMES: Record<Phase, string> = { focus: 'Focus', short: 'Short break', long: 'Long break' };
const pomodoro: ToolMount = (root, ctx) => {
  const store = persisted('pomodoro', {
    focus: 25,
    short: 5,
    long: 15,
    every: 4,
    autoBreak: true,
    autoFocus: false,
    sound: 'chime' as Sound,
    notify: false,
    phase: 'focus' as Phase,
    cycle: 0,
    end: 0,
    remaining: 0,
    task: '',
    log: { date: '', sessions: 0, minutes: 0, items: [] as { t: string; task: string; min: number }[] },
  });
  const st = store.get();
  if (st.log?.date !== todayISO()) st.log = { date: todayISO(), sessions: 0, minutes: 0, items: [] };
  const save = () => store.set(st);
  const setTitle = titleKeeper(ctx);
  const durMs = (p: Phase) => Math.max(1, Number(st[p]) || 1) * 60000;
  const running = () => st.end > 0;
  const remaining = () => (running() ? st.end - Date.now() : st.remaining > 0 ? st.remaining : durMs(st.phase));

  const wrap = h('div', { class: 'tk-col', style: 'gap:16px;padding:8px 0' });
  const phaseSeg = segmented(
    (['focus', 'short', 'long'] as Phase[]).map((p) => ({ value: p, label: PHASE_NAMES[p] })),
    { value: st.phase, onChange: (v) => switchPhase(v as Phase, false) },
  );
  const r = ring();
  const phaseLbl = h('div', { class: 'ub-phase' });
  const display = h('div', { class: 'ub-clock' });
  const dots = h('div', { class: 'ub-dots' });
  r.inner.append(phaseLbl, display, dots);
  const startBtn = button('Start', { variant: 'primary', size: 'lg', icon: 'play', onClick: () => startPause() });
  const skipBtn = button('Skip', { size: 'lg', icon: 'chevron-right', onClick: () => complete(true) });
  const resetBtn = button('Reset', { size: 'lg', icon: 'rotate-ccw', onClick: () => resetPhase() });
  const taskIn = input({ value: st.task, placeholder: 'What are you working on?', onInput: (v) => ((st.task = v), save()) });
  const statsBox = h('div');

  function switchPhase(p: Phase, autostart: boolean) {
    st.phase = p;
    st.end = autostart ? Date.now() + durMs(p) : 0;
    st.remaining = 0;
    phaseSeg.value = p;
    save();
    sync();
  }
  function startPause() {
    ensureAudio();
    if (running()) {
      st.remaining = st.end - Date.now();
      st.end = 0;
    } else {
      st.end = Date.now() + (st.remaining > 0 ? st.remaining : durMs(st.phase));
      st.remaining = 0;
    }
    save();
    sync();
  }
  function resetPhase() {
    st.end = 0;
    st.remaining = 0;
    save();
    sync();
  }
  function complete(skipped: boolean) {
    const was = st.phase;
    if (was === 'focus') {
      if (!skipped) {
        st.log.sessions++;
        st.log.minutes += Number(st.focus) || 0;
        st.log.items.unshift({ t: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), task: st.task.trim() || '(no task)', min: Number(st.focus) || 0 });
        st.log.items = st.log.items.slice(0, 50);
      }
      st.cycle = (st.cycle + 1) % Math.max(1, st.every);
      const next: Phase = st.cycle === 0 ? 'long' : 'short';
      if (!skipped) {
        playSound(st.sound);
        if (st.notify) notify('Focus session complete', `Time for a ${PHASE_NAMES[next].toLowerCase()}.`);
      }
      switchPhase(next, !skipped && st.autoBreak);
    } else {
      if (!skipped) {
        playSound(st.sound);
        if (st.notify) notify('Break is over', 'Ready to focus again?');
      }
      switchPhase('focus', !skipped && st.autoFocus);
    }
    renderStats();
  }
  function sync() {
    const run = running();
    const paused = !run && st.remaining > 0;
    setChildren(startBtn, h('span', null, run ? 'Pause' : paused ? 'Resume' : 'Start'));
    wrap.style.setProperty('--ph', PHASE_COLORS[st.phase]);
    phaseLbl.textContent = PHASE_NAMES[st.phase];
    setChildren(
      dots,
      Array.from({ length: Math.max(1, st.every) }, (_, i) => h('i', { class: i < st.cycle || (i === st.cycle && st.phase === 'focus' && (run || paused)) ? 'on' : '' })),
    );
  }
  function renderStats() {
    setChildren(
      statsBox,
      h(
        'div',
        { class: 'tk-stats' },
        h('div', { class: 'tk-stat' }, h('div', { class: 'tk-stat-label' }, 'Sessions today'), h('div', { class: 'tk-stat-value' }, String(st.log.sessions))),
        h('div', { class: 'tk-stat' }, h('div', { class: 'tk-stat-label' }, 'Focused today'), h('div', { class: 'tk-stat-value' }, `${Math.floor(st.log.minutes / 60)}h ${st.log.minutes % 60}m`)),
      ),
      st.log.items.length
        ? dataTable(['Time', 'Task', 'Minutes'], st.log.items.map((i) => [i.t, i.task, i.min]), { title: 'Today’s sessions' })
        : h('div', { class: 'tk-hint' }, 'Completed focus sessions appear here.'),
    );
  }
  const num = (key: 'focus' | 'short' | 'long' | 'every', label: string, max: number) => {
    const el = numberInput({ value: st[key], min: 1, max });
    el.addEventListener('input', () => {
      const v = Math.round(Number(el.value));
      if (v >= 1 && v <= max) {
        (st as any)[key] = v;
        if (!running() && st.remaining === 0) sync();
        save();
      }
    });
    return field(label, el);
  };
  const settings = panel(
    'Settings',
    h('div', { class: 'tk-options' }, num('focus', 'Focus (min)', 180), num('short', 'Short break (min)', 60), num('long', 'Long break (min)', 120), num('every', 'Long break every', 12)),
    checkbox('Start breaks automatically', { checked: st.autoBreak, onChange: (v) => ((st.autoBreak = v), save()) }),
    checkbox('Start focus sessions automatically', { checked: st.autoFocus, onChange: (v) => ((st.autoFocus = v), save()) }),
    field(
      'Sound',
      select(
        [
          { value: 'chime', label: 'Chime' },
          { value: 'beep', label: 'Beep' },
          { value: 'digital', label: 'Digital' },
          { value: 'none', label: 'No sound' },
        ],
        { value: st.sound, onChange: (v) => ((st.sound = v as Sound), save(), playSound(st.sound)) },
      ),
    ),
    checkbox('Desktop notifications', {
      checked: st.notify,
      onChange: async (v) => {
        st.notify = v ? await askNotify() : false;
        save();
      },
    }),
  );
  let raf = 0;
  let last = '';
  const frame = () => {
    if (running() && st.end - Date.now() <= 0) complete(false);
    const rem = remaining();
    const txt = fmtCountdown(rem);
    if (txt !== last) {
      display.textContent = txt;
      last = txt;
      setTitle(running() ? `${txt} ${PHASE_NAMES[st.phase]}` : null);
    }
    r.set(rem / durMs(st.phase));
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  const bg = setInterval(() => running() && st.end - Date.now() <= 0 && complete(false), 500);
  ctx.signal.addEventListener('abort', () => {
    cancelAnimationFrame(raf);
    clearInterval(bg);
  });
  keyHandler(ctx, { space: startPause, s: () => complete(true), r: resetPhase });
  wrap.append(h('div', { style: 'display:flex;justify-content:center' }, phaseSeg), r.el, taskIn, h('div', { class: 'ub-ctrl' }, startBtn, skipBtn, resetBtn), h('div', { class: 'ub-kbd', html: '<kbd>Space</kbd> start/pause · <kbd>S</kbd> skip · <kbd>R</kbd> reset' }));
  taskIn.style.textAlign = 'center';
  root.append(stack(h('div', { class: 'tk-side' }, h('div', { class: 'tk-col' }, settings, panel('Today', statsBox)), panel(null, wrap))));
  sync();
  renderStats();
  return () => cancelAnimationFrame(raf);
};

export default { stopwatch, timer, 'pomodoro-timer': pomodoro };
