/** Spirit level from the tilt sensor, and a helper for falls and ramps. The angle sums are in _phone-kit.ts. */
import { button, checkbox, field, fmt, h, numberInput, panel, persisted, segmented, select, setChildren, stack, statGrid, tabs, toast, toggleFullscreen } from '../../lib/ui';
import type { ToolMount } from '../types';
import { injectStyle } from './_kit';
import { deg, fix, isHindi, keepAwake, screenAngle, sensor, sensorNotice, glide, sv, upOf, type SensorState, type V3 } from './_phone-kit';

injectStyle(
  'level',
  `
.lv-stage{transition:background-color .25s}
.lv-stage.ok{background:var(--success-soft)}
.lv-stage.ok .ph-big{color:var(--success)}
.lv-say{min-height:1.5em;color:var(--text);font-weight:600;font-size:1.12rem;text-align:center;line-height:1.4}
.lv-tube{display:block;width:min(100%,520px);height:auto}
.lv-turn{transition:transform .2s}
.lv-in{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}
.lv-ramp{display:block;width:100%;height:auto;max-height:190px}
.lv-ramp text{fill:var(--text);font:600 14px var(--font)}
`,
);
type Edge = 0 | 90 | 180 | 270;
interface Saved {
  /** Error of the sensor lying flat: degrees to the right edge and to the upper edge. */
  flat: [number, number];
  /** Error for each edge the phone can stand on. */
  edge: Record<string, number>;
  view: 'auto' | 'flat' | 'edge';
  tol: number;
  sound: boolean;
  buzz: boolean;
}
const RAD = Math.PI / 180;
const asin = (v: number) => deg(Math.asin(Math.max(-1, Math.min(1, v))));
/** Unit vectors of the edge the phone stands on, pointing to the right as you look at it. */
const EDGE: Record<Edge, [number, number]> = { 0: [1, 0], 90: [0, 1], 180: [-1, 0], 270: [0, -1] };

const mount: ToolMount = (root, ctx) => {
  const store = persisted<any>('bubble-level', null);
  const o = store.get() ?? {};
  const small = (v: unknown) => (typeof v === 'number' && Math.abs(v) <= 15 ? v : 0);
  const st: Saved = {
    flat: [small(o.flat?.[0]), small(o.flat?.[1])],
    edge: Object.fromEntries(['0', '90', '180', '270'].map((k) => [k, small(o.edge?.[k])])),
    view: ['auto', 'flat', 'edge'].includes(o.view) ? o.view : 'auto',
    tol: [0.2, 0.5, 1].includes(o.tol) ? o.tol : 0.5,
    sound: o.sound === true,
    buzz: o.buzz !== false,
  };
  const save = () => store.set(st);

  // ---- pictures
  const R = 150;
  const ball = sv('g', {}, sv('circle', { r: 34, fill: '#c9e84a', stroke: '#7d9a10', 'stroke-width': 2.5 }), sv('ellipse', { cx: -11, cy: -13, rx: 9, ry: 5, fill: '#fff', opacity: 0.75, transform: 'rotate(-35 -11 -13)' }));
  const round = sv('svg', { viewBox: '-170 -170 340 340', class: 'ph-dial', style: 'width:min(100%,360px,52vh)', role: 'img', 'aria-label': 'Round bubble' },
    sv('circle', { r: 162, fill: '#dff07c', stroke: 'var(--border-strong)', 'stroke-width': 4 }),
    ...[114, 76].map((r) => sv('circle', { r, fill: 'none', stroke: '#8fae22', 'stroke-width': 1.5 })),
    sv('path', { d: `M-${R} 0H${R}M0 -${R}V${R}`, stroke: '#8fae22', 'stroke-width': 1.5 }), ball, sv('circle', { r: 40, fill: 'none', stroke: '#42570a', 'stroke-width': 3.5 }));
  const drop = sv('g', {}, sv('ellipse', { rx: 56, ry: 27, fill: '#c9e84a', stroke: '#7d9a10', 'stroke-width': 2.5 }), sv('ellipse', { cx: -20, cy: -12, rx: 18, ry: 4, fill: '#fff', opacity: 0.75 }));
  const tube = sv('svg', { viewBox: '-260 -60 520 120', class: 'lv-tube', role: 'img', 'aria-label': 'Tube with a bubble' },
    sv('rect', { x: -254, y: -44, width: 508, height: 88, rx: 44, fill: '#dff07c', stroke: 'var(--border-strong)', 'stroke-width': 4 }),
    ...[-160, -110, 110, 160].map((x) => sv('path', { d: `M${x} -42V42`, stroke: '#8fae22', 'stroke-width': 1.5 })),
    drop, sv('path', { d: 'M-62 -44V44M62 -44V44', stroke: '#42570a', 'stroke-width': 4 }));
  const pic = h('div', { style: 'display:grid;place-items:center;width:100%' });
  const big = h('div', { class: 'ph-big', 'data-no-translate': '' }, '0.0°');
  const say = h('div', { class: 'lv-say' });
  const cards = statGrid();
  cards.classList.add('ph-wide');
  const box = h('div', { class: 'ph-wide' });
  const goal = h('div', { class: 'tk-hint', style: 'text-align:center' });

  // ---- sound
  let audio: AudioContext | null = null;
  const beep = () => {
    if (st.sound) {
      try {
        audio ??= new AudioContext();
        void audio.resume();
        const g = audio.createGain();
        const s = audio.createOscillator();
        s.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, audio.currentTime);
        g.gain.exponentialRampToValueAtTime(0.3, audio.currentTime + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.28);
        s.connect(g).connect(audio.destination);
        s.start();
        s.stop(audio.currentTime + 0.3);
      } catch {
        /* no sound here */
      }
    }
    if (st.buzz) navigator.vibrate?.(60);
  };

  // ---- reading
  let state: SensorState = 'wait';
  let up: V3 = [0, 0, 1];
  let have = false;
  let hold = false;
  let flat = true;
  let edge: Edge = 0;
  let target = 0;
  let wrote = 0;
  let trail: ReturnType<typeof setTimeout>;
  let levelAt = 0;
  let told = false;
  const awake = keepAwake(ctx.signal);
  /** Lying: tilt to the right and to the upper edge. Standing: tilt along the edge. All in degrees, above zero = that side is higher. */
  const measure = () => {
    const [x, y] = [asin(up[0]), asin(up[1])];
    const e = EDGE[edge];
    return { x: x - st.flat[0], y: y - st.flat[1], rawX: x, rawY: y, along: asin(up[0] * e[0] + up[1] * e[1]) - st.edge[edge], rawAlong: asin(up[0] * e[0] + up[1] * e[1]) };
  };
  const draw = (force = false) => {
    if (!have) return;
    const m = measure();
    const a = (screenAngle() * Math.PI) / 180;
    let tilt: number;
    let words: string;
    if (flat) {
      // From the phone's axes to the picture, which may be turned.
      const sx = m.x * Math.cos(a) - m.y * Math.sin(a);
      const sy = m.x * Math.sin(a) + m.y * Math.cos(a);
      tilt = asin(Math.hypot(Math.sin(m.x * RAD), Math.sin(m.y * RAD)));
      const l = Math.hypot(sx, sy);
      const k = l ? (Math.min(l, 8) / 8) * 116 / l : 0;
      ball.setAttribute('transform', `translate(${(sx * k).toFixed(1)} ${(-sy * k).toFixed(1)})`);
      const parts = [Math.abs(sx) < 0.15 ? 0 : Math.sign(sx), Math.abs(sy) < 0.15 ? 0 : Math.sign(sy)];
      words =
        !parts[0] && !parts[1] ? 'Level' : Math.abs(sx) > 2.4 * Math.abs(sy) ? (sx > 0 ? 'The right side is higher' : 'The left side is higher') : Math.abs(sy) > 2.4 * Math.abs(sx) ? (sy > 0 ? 'The far side is higher' : 'The near side is higher')
          : sx > 0 ? (sy > 0 ? 'The far right corner is higher' : 'The near right corner is higher') : sy > 0 ? 'The far left corner is higher' : 'The near left corner is higher';
    } else {
      tilt = Math.abs(m.along);
      drop.setAttribute('transform', `translate(${((Math.max(-8, Math.min(8, m.along)) / 8) * 184).toFixed(1)} 0)`);
      // The tube lies along the lower edge, whatever way the screen is turned.
      const turned = (((-edge - screenAngle()) % 360) + 540) % 360 - 180;
      tube.style.transform = big.style.transform = `rotate(${turned}deg)`;
      pic.style.aspectRatio = Math.abs(turned) === 90 ? '1' : '';
      big.style.margin = Math.abs(turned) === 90 ? '34px 0' : '';
      words = Math.abs(m.along) < 0.15 ? 'Level' : m.along > 0 ? 'The right side is higher' : 'The left side is higher';
    }
    const ok = Math.abs(tilt - target) <= st.tol;
    const t = performance.now();
    if (!ok) {
      levelAt = 0;
      told = false;
    } else if (!levelAt) {
      levelAt = t;
      setTimeout(() => draw(true), 400);
    } else if (!told && t - levelAt > 350 && !hold) {
      told = true;
      beep();
    }
    stage.classList.toggle('ok', ok);
    clearTimeout(trail);
    if (!force && t - wrote < 120) return void (trail = setTimeout(() => draw(true), 130));
    wrote = t;
    big.textContent = `${fix(tilt, 1)}°`;
    say.textContent = ok ? (target ? 'The wanted slope is reached' : 'Level') : words;
    const tan = Math.tan(Math.min(89.9, tilt) * RAD);
    cards.update([
      { label: 'Slope', value: `${fmt(tan * 100, 1)}%` },
      { label: 'On 1 metre', value: `${fmt(tan * 1000, tan < 0.02 ? 1 : 0)} mm` },
      { label: 'As a ratio', value: tan < 0.0009 ? 'Level' : `1 in ${fmt(1 / tan, 1 / tan < 10 ? 1 : 0)}` },
    ]);
  };
  const picture = () => {
    setChildren(pic, flat ? round : tube);
    pic.style.minHeight = flat ? '' : '150px';
    if (flat) pic.style.aspectRatio = big.style.transform = big.style.margin = '';
  };
  const holdB = button('Hold', { icon: 'pause', onClick: () => {
    hold = !hold;
    holdB.setAttribute('aria-pressed', String(hold));
    holdB.querySelector('span')!.textContent = hold ? 'Go on' : 'Hold';
    // A phone that lies still sends nothing new, so show what came in during the hold.
    if (!hold && live) take(live);
  } });
  const fullB = button('Full screen', { icon: 'maximize', onClick: () => {
    toggleFullscreen(stage);
    // Android can then keep the picture from turning when the phone stands on its long edge.
    setTimeout(() => document.fullscreenElement && (screen.orientation as any)?.lock?.('portrait').catch(() => {}), 300);
  } });
  const buttons = h('div', { class: 'ph-row' }, holdB, fullB);
  const stage = h('div', { class: 'tk-panel ph-stage lv-stage' }, pic, big, say, goal, box, cards, buttons);
  function parts() {
    const msg = sensorNotice(state, () => void sense.start(), 'level');
    setChildren(box, msg);
    box.hidden = !msg;
    big.hidden = say.hidden = cards.hidden = buttons.hidden = !have;
    pic.style.opacity = have ? '' : '0.5';
  }

  // ---- set to zero
  let first: { flat: boolean; edge: Edge; v: number[] } | null = null;
  const calSay = h('p', { role: 'status' });
  const needReading = () => {
    if (!have) toast('There is no reading from the sensor yet.', 'error');
    return have;
  };
  const zeroB = button('This surface is level: set to 0', { onClick: () => {
    if (!needReading()) return;
    const m = measure();
    if (Math.max(Math.abs(flat ? m.rawX : m.rawAlong), Math.abs(flat ? m.rawY : 0)) > 15) return void toast('The tilt is more than 15 degrees. Lay the phone on a level surface first.', 'error', 4000);
    if (flat) st.flat = [m.rawX, m.rawY];
    else st.edge[edge] = m.rawAlong;
    first = null;
    save();
    draw(true);
    tellCal();
    toast('Saved on this phone');
  } });
  const halfB = button('Set with a half turn: step 1', { onClick: () => {
    if (!needReading()) return;
    const m = measure();
    const v = flat ? [m.rawX, m.rawY] : [m.rawAlong];
    if (!first || first.flat !== flat || first.edge !== edge) {
      first = { flat, edge, v };
      tellCal();
      return;
    }
    // The slope of the table changes its sign with the half turn, the error of the phone does not.
    const mid = v.map((x, i) => (x + first!.v[i]) / 2);
    if (mid.some((x) => Math.abs(x) > 15)) {
      first = null;
      tellCal();
      return void toast('The two readings do not fit together. Begin again.', 'error', 4000);
    }
    if (flat) st.flat = [mid[0], mid[1]];
    else st.edge[edge] = mid[0];
    first = null;
    save();
    draw(true);
    tellCal();
    toast('Saved on this phone');
  } });
  const clearB = button('Remove the setting', { variant: 'ghost', onClick: () => {
    st.flat = [0, 0];
    for (const k of Object.keys(st.edge)) st.edge[k] = 0;
    first = null;
    save();
    draw(true);
    tellCal();
  } });
  function tellCal() {
    const set = [...st.flat, ...Object.values(st.edge)].some((v) => v);
    clearB.hidden = !set;
    halfB.querySelector('span')!.textContent = first ? 'Turned: step 2' : 'Set with a half turn: step 1';
    calSay.textContent = first
      ? first.flat
        ? 'Now turn the phone by half a turn on the same spot, like the hand of a clock from 12 to 6, and tap step 2.'
        : 'Now turn the phone around on the same edge and the same spot, so that the screen looks the other way, and tap step 2.'
      : st.flat.some((v) => v) && Object.values(st.edge).some((v) => v)
        ? 'Lying and standing are both set on this phone.'
        : st.flat.some((v) => v)
          ? 'Lying flat is set on this phone. Standing on an edge is not set yet.'
          : set
            ? 'Standing on an edge is set on this phone. Lying flat is not set yet.'
            : 'Not set yet. The sensor of a phone is often off by up to 1 or 2 degrees.';
  }

  // ---- fall for a drain or a ramp
  const slope = persisted<any>('bubble-level-slope', null);
  const q = slope.get() ?? {};
  const s0 = (v: unknown, d: string) => (typeof v === 'string' && v.length < 12 ? v : d);
  const F = { way: q.way === 'ratio' ? 'ratio' : 'fall', n: s0(q.n, '40'), len: s0(q.len, '6'), unit: q.unit === 'ft' ? 'ft' : 'm', fall: s0(q.fall, '15') };
  const PRE: [string, string][] = [['12', '1 in 12: steepest usual wheelchair ramp'], ['20', '1 in 20: gentle ramp'], ['40', '1 in 40: drain pipe, 4 inch'], ['60', '1 in 60: drain pipe, 4 to 6 inch'], ['80', '1 in 80: bathroom floor or roof'], ['100', '1 in 100: terrace or yard'], ['', 'Own slope']];
  const nIn = numberInput({ value: F.n, min: 1, step: 1, onInput: (v) => ((F.n = v), (preSel.value = PRE.some((p) => p[0] === v) ? v : ''), fall()) });
  const preSel = select(PRE.map(([value, label]) => ({ value, label })), { value: PRE.some((p) => p[0] === F.n) ? F.n : '', onChange: (v) => {
    if (!v) return nIn.focus();
    F.n = v;
    nIn.value = v;
    fall();
  } });
  const lenIn = numberInput({ value: F.len, min: 0, step: 0.1, onInput: (v) => ((F.len = v), fall()) });
  const unitSeg = segmented([{ value: 'm', label: 'm' }, { value: 'ft', label: 'ft' }], { value: F.unit, onChange: (v) => ((F.unit = v), fall()) });
  const fallIn = numberInput({ value: F.fall, min: 0, step: 0.5, onInput: (v) => ((F.fall = v), fall()) });
  const out = h('div', { class: 'tk-col' });
  const ratioBox = h('div', { class: 'tk-col' }, field('Slope', preSel), field('1 in', nIn));
  const fallBox = field('Height difference in cm', fallIn);
  let angle = 0;
  const useB = button('Use as target for the level', { icon: 'circle-dot', onClick: () => {
    target = angle;
    tellGoal();
    tab.value = 'level';
    swap('level');
    draw(true);
  } });
  const noGoal = button('Back to level', { size: 'sm', onClick: () => ((target = 0), tellGoal(), draw(true)) });
  const tellGoal = () => setChildren(goal, target ? h('div', { class: 'tk-row', style: 'justify-content:center' }, h('span', null, `Target: ${fix(target, 1)}°, 1 in ${fmt(1 / Math.tan(target * RAD), 1)}`), noGoal) : null);
  const ramp = (cm: string, len: string) =>
    sv('svg', { viewBox: '0 0 520 150', class: 'lv-ramp', 'aria-hidden': 'true', 'data-no-translate': '' },
      sv('path', { d: 'M30 105H420V45Z', fill: 'var(--tint)', stroke: 'var(--ink)', 'stroke-width': 3, 'stroke-linejoin': 'round' }), sv('path', { d: 'M434 45V105', stroke: 'var(--text-2)', 'stroke-width': 2 }), sv('text', { x: 442, y: 80 }, cm), sv('path', { d: 'M30 118H420', stroke: 'var(--text-2)', 'stroke-width': 2 }), sv('text', { x: 225, y: 138, 'text-anchor': 'middle' }, len));
  function fall() {
    slope.set(F);
    ratioBox.hidden = F.way !== 'fall';
    fallBox.hidden = F.way !== 'ratio';
    const len = Number(F.len);
    const cm = (F.unit === 'ft' ? 30.48 : 100) * len;
    let bad = '';
    if (!F.len.trim() || !(len > 0) || len > 100000) bad = 'Enter the length.';
    const n = F.way === 'fall' ? Number(F.n) : cm / Number(F.fall);
    if (!bad && F.way === 'fall' && (!F.n.trim() || !(n >= 1) || n > 100000)) bad = 'Enter the slope as a number of 1 or more, for example 40 for 1 in 40.';
    if (!bad && F.way === 'ratio' && (!F.fall.trim() || !(Number(F.fall) > 0))) bad = 'Enter the height difference.';
    useB.hidden = !!bad;
    if (bad) return void setChildren(out, h('div', { class: 'tk-notice error', role: 'alert' }, bad));
    const drop_ = cm / n;
    angle = deg(Math.atan(1 / n));
    const inch = drop_ / 2.54;
    setChildren(
      out,
      ramp(`${fmt(drop_, 1)} cm`, `${fmt(len, 2)} ${isHindi() ? (F.unit === 'm' ? 'मीटर' : 'फुट') : F.unit}`),
      statGrid([
        F.way === 'fall' ? { label: 'Height difference', value: `${fmt(drop_, 1)} cm`, hint: `${fmt(inch, 1)} inches`, big: true } : { label: 'Slope', value: `1 in ${fmt(n, 1)}`, big: true },
        { label: 'Slope', value: `${fmt(100 / n, 2)}%` },
        { label: 'On 1 metre', value: `${fmt(1000 / n, 1)} mm` },
        { label: 'Angle', value: `${fmt(angle, 2)}°` },
      ]),
    );
  }
  const helper = h('div', { class: 'tk-grid-2' },
    panel('Fall for a drain, floor or ramp',
      h('div', { class: 'tk-col' },
        field('What do you want to know?', segmented([{ value: 'fall', label: 'The fall' }, { value: 'ratio', label: 'The slope' }], { value: F.way, onChange: (v) => ((F.way = v), fall()) })),
        ratioBox,
        field('Length', h('div', { class: 'lv-in' }, lenIn, unitSeg)),
        fallBox,
        h('p', { class: 'tk-hint', style: 'margin:0' }, 'The names are only a help. The right slope depends on the pipe, the floor and the rules of your town, so ask your plumber or engineer.'))),
    panel('Result', out, h('div', { class: 'tk-row' }, useB)));
  lenIn.setAttribute('aria-label', 'Length');

  const set = panel(
    'Settings',
    h('div', { class: 'tk-col' },
      field('How is the phone placed?', segmented([{ value: 'auto', label: 'Automatic' }, { value: 'flat', label: 'Lying flat' }, { value: 'edge', label: 'On an edge' }], { value: st.view, onChange: (v) => ((st.view = v as Saved['view']), save(), side(), draw(true)) })),
      field('It counts as level up to', segmented([{ value: '0.2', label: '0.2°' }, { value: '0.5', label: '0.5°' }, { value: '1', label: '1°' }], { value: String(st.tol), onChange: (v) => ((st.tol = Number(v)), save(), draw(true)) })),
      h('div', null,
        checkbox('Sound when it is level', { checked: st.sound, onChange: (v) => ((st.sound = v), save(), v && beep()) }), h('br'),
        typeof navigator.vibrate === 'function' ? checkbox('Vibrate when it is level', { checked: st.buzz, onChange: (v) => ((st.buzz = v), save()) }) : null)),
  );
  const cal = panel(
    'Set your phone to zero',
    h('div', { class: 'tk-col' }, calSay, h('div', { class: 'tk-row' }, zeroB, halfB, clearB),
      h('p', { class: 'tk-hint', style: 'margin:0' }, 'The half turn also works on a table that is not level: the phone measures twice and takes the middle. Lying flat and each edge are set one by one. A camera that sticks out also tilts the phone, so lay it down the same way each time.')),
  );
  const levelView = h('div', { class: 'ph' }, stage, h('div', { class: 'tk-col' }, cal, set));
  const swap = (v: string) => {
    levelView.hidden = v !== 'level';
    helper.hidden = v !== 'slope';
  };
  const tab = tabs([{ id: 'level', label: 'Spirit level' }, { id: 'slope', label: 'Fall and ramp' }], { value: 'level', onChange: swap });
  /** Lying or standing, and on which edge. A little slack, so it does not flip to and fro. */
  function side() {
    const lying = Math.abs(up[2]);
    const next = st.view === 'flat' ? true : st.view === 'edge' ? false : flat ? lying > 0.6 : lying > 0.8;
    const a = deg(Math.atan2(up[0], up[1])); // which way "up" is on the screen, clockwise from the upper edge
    const here = (((-edge % 360) + 540) % 360) - 180;
    if (!next && Math.hypot(up[0], up[1]) > 0.2 && Math.abs(((((a - here) % 360) + 540) % 360) - 180) > 52) edge = ((((Math.round(-a / 90) * 90) % 360) + 360) % 360) as Edge;
    if (next !== flat || !pic.childElementCount) {
      flat = next;
      picture();
      if (first && first.flat !== flat) {
        first = null;
        tellCal();
      }
    }
  }
  let live: number[] | null = null;
  function take(v: number[]) {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    up = [v[0] / l, v[1] / l, v[2] / l];
    side();
    draw();
  }
  root.append(stack(tab, levelView, helper));
  swap('level');
  picture();
  tellCal();
  tellGoal();
  fall();
  const bubble = glide(0.18, (v) => {
    live = v;
    if (!hold) take(v);
  });
  const sense = sensor({
    need: 'gravity',
    signal: ctx.signal,
    on(t) {
      if (!have) {
        have = true;
        parts();
      }
      bubble.to(upOf(t.beta, t.gamma));
    },
    state(s) {
      state = s;
      parts();
      if (s === 'on') awake(true);
    },
  });
  return () => {
    bubble.stop();
    void audio?.close();
  };
};
export default mount;
