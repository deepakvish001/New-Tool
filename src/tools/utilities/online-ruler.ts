/** Ruler and protractor in real size. The screen does not tell its size, so it is set with a card, a coin or the diagonal. */
import { button, clamp, createCanvas, field, h, notice, numberInput, panel, persisted, range, segmented, select, setChildren, stack, statGrid, tabs, toast, toggleFullscreen } from '../../lib/ui';
import type { ToolMount } from '../types';
import { injectStyle } from './_kit';
import { deg, fix, isHindi, norm, sv, turn } from './_phone-kit';

injectStyle(
  'ruler',
  `
.rl-stage{position:relative;width:100%;border-radius:14px;background:var(--surface);overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;cursor:crosshair}
.rl-lying .rl-stage{height:230px}
.rl-up .rl-stage{height:min(74vh,1200px);max-width:340px;margin-inline:auto}
.rl-stage canvas{position:absolute;inset:0;width:100%;height:100%}
.rl-full{display:flex;flex-direction:column;gap:10px;min-width:0}
.rl-full:fullscreen{padding:6px;background:var(--surface)}
.rl-full:fullscreen .rl-stage,.rl-full[style*="fixed"] .rl-stage{flex:1 1 auto;max-width:none;height:auto}
.rl-read{display:none;padding:6px 16px;border-radius:14px;background:var(--surface);color:var(--text);font:600 1.5rem/1.2 var(--display);font-variant-numeric:tabular-nums;text-align:center}
.rl-stage .rl-read{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none}
.rl-full:fullscreen .rl-read,.rl-full[style*="fixed"] .rl-read{display:block}
.rl-full:fullscreen:has(.rl-pro){justify-content:center}
.rl-line{position:absolute;outline:0;touch-action:none}
.rl-lying .rl-line{top:0;bottom:0;width:46px;margin-left:-23px;cursor:ew-resize}
.rl-up .rl-line{left:0;right:0;height:46px;margin-top:-23px;cursor:ns-resize}
.rl-line::before{content:'';position:absolute;background:var(--c)}
.rl-lying .rl-line::before{top:0;bottom:0;left:calc(50% - 1px);width:2px}
.rl-up .rl-line::before{left:0;right:0;top:calc(50% - 1px);height:2px}
.rl-line b{position:absolute;display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:var(--c);color:#fff;font:700 1rem/1 var(--font)}
.rl-lying .rl-line b{left:4px;bottom:8px}
.rl-up .rl-line b{top:4px;right:8px}
.rl-line:focus-visible b{box-shadow:0 0 0 3px var(--surface),0 0 0 6px var(--c)}
.rl-nudge{display:flex;flex-wrap:wrap;gap:8px 20px}
.rl-nudge>div{display:flex;align-items:center;gap:6px}
.rl-fit{display:grid;justify-items:center;padding:14px 0;border-radius:16px;background:var(--card);overflow:hidden}
.rl-card{position:relative;flex:none;border:2px solid var(--ink);background:var(--tint);color:var(--ink)}
.rl-card span{position:absolute;inset:0;display:grid;place-items:center;padding:10px;text-align:center;font-weight:600;line-height:1.3}
.rl-size{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:8px;align-items:center}
.rl-pro{display:block;width:100%;max-height:min(76vh,640px);touch-action:none;user-select:none;-webkit-user-select:none}
.rl-pro text{font-family:var(--font);fill:var(--text)}
.rl-arm{cursor:grab;outline:0}
.rl-arm:focus-visible circle{stroke:var(--text);stroke-width:6}
.rl .tk-seg{display:flex}.rl .tk-seg button{flex:1 1 auto}
.rl-tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
@media (max-width:700px){.rl .tk-btn{min-height:44px}.rl-tools{grid-template-columns:minmax(0,1fr)}.rl-lying .rl-stage{height:210px}.rl-fit{margin-inline:-14px;border-radius:0}}
`,
);

/** Short side, long side in mm. ISO/IEC 7810 ID-1. */
const CARD: [number, number] = [53.98, 85.6];
const THINGS: { id: string; label: string; mm: number }[] = [
  { id: 'card', label: 'ATM, PAN or licence card', mm: 85.6 },
  { id: 'c20', label: '20 rupee coin (27 mm)', mm: 27 },
  { id: 'c10', label: '10 rupee coin (27 mm)', mm: 27 },
  { id: 'c5', label: '5 rupee coin of 2019 or later (25 mm)', mm: 25 },
  { id: 'c2', label: '2 rupee coin of 2019 or later (23 mm)', mm: 23 },
  { id: 'c1', label: '1 rupee coin of 2019 or later (20 mm)', mm: 20 },
];
type Unit = 'cm' | 'mm' | 'inch' | 'both';

const mount: ToolMount = (root, ctx) => {
  const store = persisted<any>('online-ruler', null);
  const o = store.get() ?? {};
  const okDot = (v: unknown): v is number => typeof v === 'number' && v >= 2 && v <= 60;
  const phone = navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 900;
  const st = {
    /** Dots of the screen on one mm. Zooming the page changes the size of a CSS pixel, but not this. */
    dots: okDot(o.dots) ? (o.dots as number) : 0,
    unit: (['cm', 'mm', 'inch', 'both'].includes(o.unit) ? o.unit : 'both') as Unit,
    lying: typeof o.lying === 'boolean' ? o.lying : true,
  };
  const save = () => store.set(st);
  const dpr = () => window.devicePixelRatio || 1;
  // Android draws 160 CSS pixels on an inch and iPhones come close to it; computers count with 96.
  const guess = () => (phone ? 160 : 96) / 25.4;
  /** CSS pixels on one mm. */
  const px = () => (st.dots ? st.dots / dpr() : guess());

  // ---- ruler
  const canvas = createCanvas(10, 10);
  canvas.setAttribute('aria-hidden', 'true');
  const pos = [5, 45]; // the two lines, in mm from zero
  const LEAD = 14; // CSS pixels before the zero
  const mk = (i: 0 | 1) => h('div', { class: 'rl-line', role: 'slider', tabindex: 0, 'aria-label': i ? 'Line B' : 'Line A', style: `--c:${i ? '#c2347a' : '#1f6fd1'}` }, h('b', { 'data-no-translate': '' }, i ? 'B' : 'A'));
  const lines = [mk(0), mk(1)];
  /** In full screen the cards below are out of sight. */
  const read = h('div', { class: 'rl-read', 'aria-hidden': 'true' });
  const plate = h('div', { class: 'rl-stage', 'data-no-translate': '' }, canvas, read, lines);
  const stats = statGrid();
  const len = () => (st.lying ? plate.clientWidth : plate.clientHeight);
  const maxMm = () => Math.max(1, (len() - LEAD - 2) / px());
  const inches = (mm: number) => {
    const s = Math.round((mm / 25.4) * 16);
    const w = Math.floor(s / 16);
    let n = s % 16;
    let d = 16;
    while (n && n % 2 === 0) {
      n /= 2;
      d /= 2;
    }
    return n ? `${w ? w + ' ' : ''}${n}/${d}` : String(w);
  };
  const place = () => {
    lines.forEach((l, i) => {
      pos[i] = clamp(pos[i], 0, maxMm());
      const at = LEAD + pos[i] * px();
      l.style.left = st.lying ? `${at}px` : '';
      l.style.top = st.lying ? '' : `${at}px`;
      l.setAttribute('aria-valuemin', '0');
      l.setAttribute('aria-valuemax', fix(maxMm(), 1));
      l.setAttribute('aria-valuenow', fix(pos[i], 1));
      l.setAttribute('aria-valuetext', `${fix(pos[i], 1)} mm`);
    });
    const d = Math.abs(pos[1] - pos[0]);
    read.textContent = `${fix(d, 1)} mm`;
    stats.update([
      { label: 'From A to B', value: `${fix(d, 1)} mm`, hint: `${fix(d / 10, 2)} cm`, big: true },
      { label: 'In inches', value: `${fix(d / 25.4, 2)}"`, hint: `about ${inches(d)}"` },
      { label: 'The ruler is this long here', value: `${fix(maxMm() / 10, 1)} cm` },
    ]);
  };
  const draw = () => {
    const w = plate.clientWidth;
    const hh = plate.clientHeight;
    if (!w || !hh) return;
    const r = Math.min(3, dpr());
    canvas.width = Math.round(w * r);
    canvas.height = Math.round(hh * r);
    const g = canvas.getContext('2d')!;
    const css = getComputedStyle(plate);
    const ink = css.getPropertyValue('--text').trim() || '#17303b';
    g.scale(r, r);
    g.fillStyle = css.getPropertyValue('--tint').trim() || '#eef';
    g.fillRect(0, 0, w, hh);
    g.strokeStyle = g.fillStyle = ink;
    const L = st.lying ? w : hh;
    const W = st.lying ? hh : w;
    const p = px();
    const font = 'Mukta, "Noto Sans Devanagari", sans-serif';
    // Marks grow from one edge; `far` is the opposite edge.
    const tick = (at: number, size: number, far: boolean, bold: boolean) => {
      g.lineWidth = bold ? 1.6 : 1;
      g.beginPath();
      const a = far ? W - size : 0;
      const b = far ? W : size;
      if (st.lying) (g.moveTo(at, a), g.lineTo(at, b));
      else (g.moveTo(a, at), g.lineTo(b, at));
      g.stroke();
    };
    const word = (s: string, at: number, off: number, far: boolean, size: number, weight = 600) => {
      g.font = `${weight} ${size}px ${font}`;
      g.textAlign = st.lying ? 'center' : far ? 'right' : 'left';
      g.textBaseline = st.lying ? (far ? 'alphabetic' : 'top') : 'middle';
      const v = far ? W - off : off;
      if (st.lying) g.fillText(s, at, v);
      else g.fillText(s, v, Math.max(size * 0.6, at));
    };
    const metric = (far: boolean, mm: boolean) => {
      for (let i = 0; LEAD + i * p <= L; i++) {
        const at = LEAD + i * p;
        const ten = i % 10 === 0;
        tick(at, ten ? 34 : i % 5 === 0 ? 25 : 16, far, ten);
        if (ten && at < L - 8) word(String(mm ? i : i / 10), at, 38, far, mm && i > 99 ? 15 : 18);
      }
      word(mm ? 'mm' : 'cm', L - 20, 62, far, 14, 400);
    };
    const imperial = (far: boolean) => {
      const q = (p * 25.4) / 16;
      for (let i = 0; LEAD + i * q <= L; i++) {
        const at = LEAD + i * q;
        const one = i % 16 === 0;
        tick(at, one ? 38 : i % 8 === 0 ? 30 : i % 4 === 0 ? 23 : i % 2 === 0 ? 16 : 10, far, one);
        if (one && at < L - 8) word(String(i / 16), at, 42, far, 18);
      }
      word(isHindi() ? 'इंच' : 'inch', L - 24, 66, far, 14, 400);
    };
    if (st.unit === 'inch') imperial(false);
    else metric(false, st.unit === 'mm');
    if (st.unit === 'both') imperial(true);
    place();
  };
  // ---- moving the lines
  let held = -1;
  const mmAt = (e: PointerEvent) => {
    const r = plate.getBoundingClientRect();
    return ((st.lying ? e.clientX - r.left : e.clientY - r.top) - LEAD) / px();
  };
  let grab = 0;
  plate.addEventListener('pointerdown', (e: PointerEvent) => {
    if (e.button) return;
    const at = mmAt(e);
    const on = lines.findIndex((l) => l === (e.target as Element).closest('.rl-line'));
    held = on >= 0 && (e.target as Element).closest('b') ? on : Math.abs(at - pos[0]) <= Math.abs(at - pos[1]) ? 0 : 1;
    // Taking a line does not make it jump; a tap further away brings the nearer line there.
    grab = Math.abs(at - pos[held]) * px() < 24 ? pos[held] - at : 0;
    pos[held] = at + grab;
    plate.setPointerCapture(e.pointerId);
    lines[held].focus({ preventScroll: true });
    place();
  });
  plate.addEventListener('pointermove', (e: PointerEvent) => {
    if (held < 0) return;
    pos[held] = mmAt(e) + grab;
    place();
  });
  const drop = () => void (held = -1);
  plate.addEventListener('pointerup', drop);
  plate.addEventListener('pointercancel', drop);
  lines.forEach((l, i) =>
    l.addEventListener('keydown', (e) => {
      const by = ({ ArrowRight: 0.1, ArrowDown: st.lying ? -0.1 : 0.1, ArrowLeft: -0.1, ArrowUp: st.lying ? 0.1 : -0.1, PageUp: 10, PageDown: -10 } as Record<string, number>)[e.key];
      if (e.key === 'Home') pos[i] = 0;
      else if (e.key === 'End') pos[i] = maxMm();
      else if (by) pos[i] += e.shiftKey ? by * 10 : by;
      else return;
      e.preventDefault();
      place();
    }),
  );
  const nudge = (i: 0 | 1) => {
    const step = (d: number, icon: string, title: string) => button('', { icon, title, onClick: () => ((pos[i] = Math.round((pos[i] + d) * 10) / 10), place()) });
    return h('div', null, h('b', { style: `color:color-mix(in srgb,${i ? '#c2347a' : '#1f6fd1'} 65%,var(--text))`, 'data-no-translate': '' }, i ? 'B' : 'A'), step(-0.1, 'minus', i ? 'Line B back by 0.1 mm' : 'Line A back by 0.1 mm'), step(0.1, 'plus', i ? 'Line B ahead by 0.1 mm' : 'Line A ahead by 0.1 mm'));
  };
  const full = h('div', { class: 'rl-full' }, plate);
  const turnIt = () => {
    full.classList.toggle('rl-lying', st.lying);
    full.classList.toggle('rl-up', !st.lying);
    draw();
  };
  const state = h('div');
  const rulerPanel = panel(
    null,
    h('div', { class: 'tk-col' },
      state,
      h('div', { class: 'rl-tools' },
        segmented([{ value: 'both', label: 'cm and inch' }, { value: 'cm', label: 'cm' }, { value: 'mm', label: 'mm' }, { value: 'inch', label: 'inch' }], { value: st.unit, onChange: (v) => ((st.unit = v as Unit), save(), draw()) }),
        segmented([{ value: 'lying', label: 'Lying' }, { value: 'up', label: 'Upright' }], { value: st.lying ? 'lying' : 'up', onChange: (v) => ((st.lying = v === 'lying'), save(), turnIt()) })),
      full,
      h('div', { class: 'rl-nudge' }, nudge(0), nudge(1), button('Full screen', { icon: 'maximize', onClick: () => toggleFullscreen(full) }), button('Set the size again', { icon: 'settings', onClick: () => openCal(true) })),
      stats),
  );

  // ---- setting the size
  let way: 'thing' | 'diagonal' | 'number' = 'thing';
  let thing = THINGS[0];
  let trial = px();
  const shape = h('div', { class: 'rl-card' }, h('span'));
  const fit = h('div', { class: 'rl-fit' }, shape);
  const slider = range({ min: 0, max: 1000, step: 1, value: 0, onInput: (v) => ((trial = lo * (hi_ / lo) ** (v / 1000)), sizeIt(false)) });
  slider.setAttribute('aria-label', 'Size of the picture');
  let lo = 1;
  let hi_ = 20;
  const calBody = h('div', { class: 'tk-col' });
  const wide = h('p', { style: 'margin:0;font-weight:600' });
  const mist = h('p', { class: 'tk-hint', style: 'margin:0' });
  /** A card is drawn upright when the screen is too narrow for its long side. */
  const upright = () => fit.clientWidth < 85.6 * trial * 1.04 || fit.clientWidth < 480;
  const sizeIt = (move = true) => {
    const card = thing.id === 'card';
    const up_ = upright();
    const [w, hh] = card ? (up_ ? CARD : [CARD[1], CARD[0]]) : [thing.mm, thing.mm];
    shape.style.width = `${w * trial}px`;
    shape.style.height = `${hh * trial}px`;
    shape.style.boxSizing = 'border-box';
    shape.style.borderRadius = card ? `${3.18 * trial}px` : '50%';
    shape.querySelector('span')!.textContent = card ? 'Lay your card here' : 'Lay the coin here';
    if (move) slider.value = String(Math.round((Math.log(trial / lo) / Math.log(hi_ / lo)) * 1000));
    const mm = card ? 85.6 : thing.mm;
    wide.textContent = card && w * trial > fit.clientWidth - 4 ? 'The card is wider than the screen. Match its upper and lower edge, that is enough.' : '';
    mist.textContent = `If the picture is 1 mm too large or too small here, the ruler is wrong by ${fix(100 / mm, 1)} mm on every 10 cm.`;
  };
  const accept = (perMm: number) => {
    const d = perMm * dpr();
    if (!okDot(d)) return void toast('This size can not be right. Check it and try again.', 'error', 4000);
    st.dots = d;
    save();
    openCal(false);
    draw();
    toast('Saved for this screen');
  };
  const diagIn = numberInput({ placeholder: '6.5', min: 2, max: 120, step: 0.1, attrs: { 'aria-label': 'Diagonal of the screen in inches' } });
  const numIn = numberInput({ min: 5, max: 600, step: 0.1, attrs: { 'aria-label': 'Pixels on 1 cm' } });
  const calForm = () => {
    if (way === 'thing') {
      const step = (k: number, icon: string, title: string) => button('', { icon, title, onClick: () => ((trial = clamp(trial * k, lo, hi_)), sizeIt()) });
      setChildren(
        calBody,
        field('What do you have at hand?', select(THINGS.map((t) => ({ value: t.id, label: t.label })), { value: thing.id, onChange: (v) => ((thing = THINGS.find((t) => t.id === v)!), sizeIt()) })),
        h('p', { style: 'margin:0' }, 'Lay it on the screen and move the slider until the picture has the same size on all sides.'),
        h('div', { class: 'rl-size' }, step(1 / 1.002, 'minus', 'A little smaller'), slider, step(1.002, 'plus', 'A little larger')),
        wide,
        fit,
        mist,
        h('div', { class: 'tk-row' }, button('The size is right', { variant: 'primary', icon: 'check', onClick: () => accept(trial) })),
      );
      requestAnimationFrame(() => {
        const g = guess();
        lo = g * 0.45;
        hi_ = g * 2.6;
        trial = clamp(trial, lo, hi_);
        sizeIt();
      });
    } else if (way === 'diagonal')
      setChildren(
        calBody,
        field('Diagonal of the screen in inches', diagIn, 'Look in the description of your phone or laptop. Only the lit part counts, not the frame.'),
        h('p', { class: 'tk-hint', style: 'margin:0' }, 'Set the zoom of the browser to 100% first. A wrong tenth of an inch on a 6.5 inch phone makes the ruler wrong by 1.5 mm on every 10 cm. Round corners and a notch count as lit.'),
        h('div', { class: 'tk-row' }, button('Use this', { variant: 'primary', icon: 'check', onClick: () => {
          const d = Number(diagIn.value);
          if (!(d >= 2 && d <= 120)) return toast('Enter the diagonal in inches, for example 6.5.', 'error');
          accept(Math.hypot(screen.width, screen.height) / (d * 25.4));
        } })),
      );
    else {
      numIn.value = fix(px() * 10, 2);
      setChildren(
        calBody,
        field('Pixels on 1 cm', numIn, 'Write this number down if you clear the browser data, then you need no card the next time.'),
        h('div', { class: 'tk-row' }, button('Use this', { variant: 'primary', icon: 'check', onClick: () => {
          const v = Number(numIn.value);
          if (!(v >= 5 && v <= 600)) return toast('Enter a number between 5 and 600.', 'error');
          accept(v / 10);
        } })),
      );
    }
  };
  const calPanel = panel(
    'Set the real size',
    h('div', { class: 'tk-col' },
      segmented([{ value: 'thing', label: 'Card or coin' }, { value: 'diagonal', label: 'Screen size' }, { value: 'number', label: 'Number' }], { value: way, onChange: (v) => ((way = v as typeof way), calForm()) }),
      calBody),
  );
  const openCal = (on: boolean) => {
    calPanel.hidden = !on;
    trial = px();
    if (on) {
      calForm();
      if (st.dots) calPanel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    setChildren(
      state,
      st.dots
        ? h('div', { class: 'tk-row' }, h('span', { class: 'tk-badge ok' }, 'Real size is set for this screen'))
        : notice('This is only an estimate and can be wrong by 20% or more. Set the real size below with a card or a coin.', 'warn'),
    );
  };

  // ---- protractor
  const arm = [0, 45];
  const armEls = [0, 1].map((i) => {
    const c = i ? '#c2347a' : '#1f6fd1';
    return sv('g', { class: 'rl-arm', tabindex: 0, role: 'slider', 'aria-label': i ? 'Arm B' : 'Arm A', 'aria-valuemin': 0, 'aria-valuemax': 359 },
      sv('path', { d: 'M0 0H292', stroke: 'transparent', 'stroke-width': 34 }), sv('path', { d: 'M0 0H292', stroke: c, 'stroke-width': 3 }), sv('circle', { cx: 268, r: 19, fill: c }), sv('text', { x: 268, y: 6, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 700, style: 'fill:#fff' }, i ? 'B' : 'A'));
  }) as SVGElement[];
  const arc = sv('path', { fill: 'var(--cat)', 'fill-opacity': 0.22 });
  const scale = sv('g', {});
  for (let a = 0; a < 360; a++) {
    const big = a % 10 === 0;
    scale.append(sv('path', { d: `M${big ? 226 : a % 5 === 0 ? 233 : 239} 0H246`, transform: `rotate(${-a})`, stroke: 'var(--text-2)', 'stroke-width': big ? 1.6 : 0.8 }));
    if (big) {
      const t = (a * Math.PI) / 180;
      scale.append(sv('text', { x: 211 * Math.cos(t), y: -211 * Math.sin(t) + 4.5, 'text-anchor': 'middle', 'font-size': 13 }, String(a)));
    }
  }
  const pro = sv('svg', { viewBox: '-300 -300 600 600', class: 'rl-pro', 'data-no-translate': '' }, sv('circle', { r: 246, fill: 'var(--surface)', stroke: 'var(--text-2)', 'stroke-width': 2 }), scale, sv('path', { d: 'M-190 0H190M0 -190V190', stroke: 'var(--border-strong)', 'stroke-width': 1 }), arc, ...armEls, sv('circle', { r: 5, fill: 'var(--text)' }));
  const angles = statGrid();
  const readPro = h('div', { class: 'rl-read', 'data-no-translate': '', 'aria-hidden': 'true' });
  const drawPro = () => {
    armEls.forEach((el, i) => {
      el.setAttribute('transform', `rotate(${-arm[i]})`);
      el.querySelector('text')!.setAttribute('transform', `rotate(${arm[i]} 268 0)`);
      el.setAttribute('aria-valuenow', fix(arm[i], 1));
    });
    const d = turn(arm[0], arm[1]);
    const n = Math.abs(d);
    const p = (a: number, r: number) => `${r * Math.cos((a * Math.PI) / 180)} ${-r * Math.sin((a * Math.PI) / 180)}`;
    arc.setAttribute('d', `M0 0L${p(arm[0], 90)}A90 90 0 0 ${d > 0 ? 0 : 1} ${p(arm[1], 90)}Z`);
    readPro.textContent = `${fix(n, 1)}°`;
    angles.update([
      { label: 'Angle between A and B', value: `${fix(n, 1)}°`, big: true },
      { label: 'The outer angle', value: `${fix(360 - n, 1)}°` },
      { label: 'Up to a straight line', value: `${fix(180 - n, 1)}°` },
    ]);
  };
  const angleAt = (e: PointerEvent) => {
    const r = pro.getBoundingClientRect();
    return norm(deg(Math.atan2(r.top + r.height / 2 - e.clientY, e.clientX - r.left - r.width / 2)));
  };
  let arm_ = -1;
  pro.addEventListener('pointerdown', (e: PointerEvent) => {
    if (e.button) return;
    const a = angleAt(e);
    const on = armEls.findIndex((x) => x.contains(e.target as Node));
    arm_ = on >= 0 ? on : Math.abs(turn(a, arm[0])) < Math.abs(turn(a, arm[1])) ? 0 : 1;
    pro.setPointerCapture(e.pointerId);
    armEls[arm_].focus({ preventScroll: true });
    if (on < 0) arm[arm_] = Math.round(a * 2) / 2;
    drawPro();
  });
  pro.addEventListener('pointermove', (e: PointerEvent) => {
    if (arm_ < 0) return;
    arm[arm_] = norm(Math.round(angleAt(e) * 2) / 2);
    drawPro();
  });
  for (const t of ['pointerup', 'pointercancel']) pro.addEventListener(t, () => void (arm_ = -1));
  armEls.forEach((el, i) =>
    el.addEventListener('keydown', (e) => {
      const by = ({ ArrowLeft: 1, ArrowUp: 1, ArrowRight: -1, ArrowDown: -1 } as Record<string, number>)[e.key];
      if (!by) return;
      e.preventDefault();
      arm[i] = norm(arm[i] + by * (e.shiftKey ? 10 : 0.5));
      drawPro();
    }),
  );
  const proFull = h('div', { class: 'rl-full', style: 'place-items:center' }, pro, readPro);
  const proPanel = panel(null, h('div', { class: 'tk-col' }, h('p', { style: 'margin:0' }, 'Lay the corner on the middle of the circle, or hold the screen behind it, and move the arms A and B along its sides.'), proFull, h('div', { class: 'tk-row' }, button('Full screen', { icon: 'maximize', onClick: () => toggleFullscreen(proFull) }), button('Reset', { icon: 'rotate-ccw', onClick: () => ((arm[0] = 0), (arm[1] = 45), drawPro()) })), angles,
    h('p', { class: 'tk-hint', style: 'margin:0' }, 'Angles need no real size, so this works on every screen.')));

  const rulerView = h('div', { class: 'tk-col' }, rulerPanel, calPanel);
  const swap = (v: string) => {
    rulerView.hidden = v !== 'ruler';
    proPanel.hidden = v !== 'angle';
    if (v === 'ruler') draw();
  };
  const tab = tabs([{ id: 'ruler', label: 'Ruler' }, { id: 'angle', label: 'Protractor' }], { value: 'ruler', onChange: swap });
  root.append(stack(tab, h('div', { class: 'rl' }, rulerView, proPanel)));
  swap('ruler');
  turnIt();
  openCal(!st.dots);
  drawPro();
  const ro = new ResizeObserver(() => (draw(), !calPanel.hidden && way === 'thing' && sizeIt(false)));
  ro.observe(plate);
  // Zooming the page, another monitor, day and night colours.
  addEventListener('resize', draw, { signal: ctx.signal });
  const mo = new MutationObserver(draw);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  void document.fonts?.ready.then(draw);
  return () => {
    ro.disconnect();
    mo.disconnect();

  };
};
export default mount;
