/** Shared by the compass, the spirit level and the ruler: angle sums, sensor start and stop, wake lock, and the page parts. */
import { button, copyText, h, notice, toast } from '../../lib/ui';
import { injectStyle } from './_kit';

injectStyle(
  'phone',
  `
.ph{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:12px;align-items:start}
.ph>*{min-width:0}
.ph-stage{display:flex;flex-direction:column;align-items:center;gap:12px;min-width:0}
#tool-root .ph-stage>*{max-width:100%;margin-top:0}
.ph-stage>div:empty{display:none}
.ph-stage:fullscreen{justify-content:center;padding:20px;background:var(--surface);overflow:auto}
.ph-big{color:var(--ink);font:600 clamp(3rem,2.2rem + 4vw,4.6rem)/1 var(--display);font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.ph-dial{display:block;width:min(100%,420px,62vh);aspect-ratio:1;height:auto;touch-action:manipulation}
.ph-dial text{font-family:var(--font);fill:var(--text)}
.ph-wide{width:100%}
.ph .tk-seg{display:flex}
.ph .tk-seg button{flex:1 1 auto}
.ph-more{border-radius:16px;background:var(--card);padding:2px 14px}
.ph-more summary{min-height:46px;align-content:center;font-weight:600}
.ph-more>div{display:flex;flex-direction:column;gap:12px;padding:2px 0 14px}
.ph-more p{margin:0}
.ph-more .tk-input,.ph-more .tk-select{background-color:var(--surface)}
.ph-row{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.ph-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 10px;align-items:end}
@media (max-width:860px){.ph{grid-template-columns:minmax(0,1fr);gap:8px}}
@media (max-width:700px){.ph .tk-btn:not(.icon-only),.ph-stage .tk-btn:not(.icon-only){min-height:44px}}
`,
);

// ---------------------------------------------------------------------------
// Angles. Axes of the phone: x to the right edge, y to the top edge, z out of the screen.
// Axes of the ground: x east, y north, z up. The browser gives three turns, done one after the other:
// alpha about z, beta about the new x, gamma about the new y. The columns of Rz·Rx·Ry are the phone's axes on the ground.
// ---------------------------------------------------------------------------
export type V3 = [number, number, number];
const RAD = Math.PI / 180;
export const deg = (r: number) => r / RAD;
export const norm = (a: number) => ((a % 360) + 360) % 360;
/** Shortest way from a to b, -180 to 180. */
export const turn = (a: number, b: number) => ((((b - a) % 360) + 540) % 360) - 180;

/** The phone's x, y and z axis seen from the ground (east, north, up). */
export function axes(alpha: number, beta: number, gamma: number): { x: V3; y: V3; z: V3 } {
  const [ca, sa, cb, sb, cg, sg] = [Math.cos(alpha * RAD), Math.sin(alpha * RAD), Math.cos(beta * RAD), Math.sin(beta * RAD), Math.cos(gamma * RAD), Math.sin(gamma * RAD)];
  return {
    x: [ca * cg - sa * sb * sg, sa * cg + ca * sb * sg, -cb * sg],
    y: [-sa * cb, ca * cb, sb],
    z: [ca * sg + sa * sb * cg, sa * sg - ca * sb * cg, cb * cg],
  };
}
/** "Up" in the phone's own axes. Alpha does not matter for it. */
export const upOf = (beta: number, gamma: number): V3 => {
  const a = axes(0, beta, gamma);
  return [a.x[2], a.y[2], a.z[2]];
};
/**
 * Where the upper edge of the picture points, in degrees from north, clockwise.
 * `screen` is the turn of the screen (0, 90, 180, 270). Lying or a little tilted, the upper edge decides.
 * Held upright, that edge points to the sky and says nothing, so the back of the phone (the camera) decides.
 */
export function headingOf(alpha: number, beta: number, gamma: number, screen = 0): number {
  const { x, y, z } = axes(alpha, beta, gamma);
  const s = Math.sin(screen * RAD);
  const c = Math.cos(screen * RAD);
  const top: V3 = [x[0] * s + y[0] * c, x[1] * s + y[1] * c, x[2] * s + y[2] * c];
  const steep = Math.abs(deg(Math.asin(Math.max(-1, Math.min(1, top[2])))));
  const w = Math.max(0, Math.min(1, (steep - 50) / 20));
  // Standing on its head the front looks the way the picture's upper edge came from.
  const back: V3 = top[2] >= 0 ? [-z[0], -z[1], 0] : [z[0], z[1], 0];
  const unit = (v: V3) => {
    const l = Math.hypot(v[0], v[1]) || 1;
    return [v[0] / l, v[1] / l];
  };
  const a = unit(top);
  const b = unit(back);
  return norm(deg(Math.atan2(a[0] * (1 - w) + b[0] * w, a[1] * (1 - w) + b[1] * w)));
}
export const screenAngle = (): number => {
  const a = screen.orientation?.angle ?? (window as any).orientation ?? 0;
  return norm(Number(a) || 0);
};

/**
 * Smooths a vector over time; works across north. A phone that lies still sends no more readings,
 * so the last steps to the final value are made with the clock of the screen, not with the readings.
 */
export function glide(seconds: number, show: (v: number[]) => void) {
  let v: number[] | null = null;
  let goal: number[] = [];
  let last = 0;
  let frame = 0;
  const step = (t: number) => {
    frame = 0;
    const k = 1 - Math.exp(-Math.min(0.25, Math.max(0.001, (t - last) / 1000)) / seconds);
    last = t;
    v = v!.map((x, i) => x + (goal[i] - x) * k);
    const done = v.every((x, i) => Math.abs(x - goal[i]) < 1e-4);
    if (done) v = [...goal];
    show(v);
    if (!done) frame = requestAnimationFrame(step);
  };
  return {
    to(next: number[]) {
      goal = next;
      if (!v) v = [...next];
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    },
    stop: () => cancelAnimationFrame(frame),
  };
}

// ---------------------------------------------------------------------------
// Sensors
// ---------------------------------------------------------------------------
export type SensorState = 'ask' | 'wait' | 'on' | 'none' | 'denied' | 'blind';
export interface Turn {
  alpha: number | null;
  beta: number;
  gamma: number;
  /** True when alpha counts from north. */
  north: boolean;
  /** iPhone: ready direction of the upper edge, and how many degrees it may be off (below 0: not usable). */
  compass?: number;
  accuracy?: number;
}
const isApple = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/**
 * Starts the sensor. `need` "north": only readings that know north count.
 * iPhones and newer Chrome versions ask for permission, and only after a tap, so `state` can be "ask" first.
 */
export function sensor(o: { need: 'north' | 'gravity'; signal: AbortSignal; on: (t: Turn, time: number) => void; state: (s: SensorState) => void }) {
  let now: SensorState | '' = '';
  let timer: ReturnType<typeof setTimeout>;
  let heard = false;
  let turned = false;
  const set = (s: SensorState) => {
    if (s === now) return;
    now = s;
    o.state(s);
  };
  const got = (t: Turn, time: number) => {
    heard = true;
    clearTimeout(timer);
    set('on');
    o.on(t, time);
  };
  const orientation = (e: any) => {
    if (e.beta === null || e.gamma === null || !Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return; // a computer sends one empty event
    if (!turned) {
      turned = true;
      if (!heard && now !== 'wait') wait(); // it works without a permission
    }
    const compass = typeof e.webkitCompassHeading === 'number' && Number.isFinite(e.webkitCompassHeading) ? e.webkitCompassHeading : undefined;
    const north = compass !== undefined || e.type === 'deviceorientationabsolute' || e.absolute === true;
    if (o.need === 'north' && (!north || (compass === undefined && e.alpha === null))) return;
    if (o.need === 'gravity' && e.type === 'deviceorientationabsolute') return;
    got({ alpha: e.alpha, beta: e.beta, gamma: e.gamma, north, compass, accuracy: e.webkitCompassAccuracy }, e.timeStamp);
  };
  // Phones that only have an acceleration sensor.
  const motion = (e: DeviceMotionEvent) => {
    const a = e.accelerationIncludingGravity;
    if (turned || o.need !== 'gravity' || !a || a.x === null || a.y === null || a.z === null) return;
    const l = Math.hypot(a.x, a.y, a.z);
    if (l < 5 || l > 15) return; // shaken
    // Lying on its back Android gives +9.8 for z and an iPhone -9.8.
    const s = isApple() ? -1 : 1;
    const beta = deg(Math.asin(Math.max(-1, Math.min(1, (s * a.y) / l))));
    got({ alpha: null, beta, gamma: deg(Math.atan2(-s * a.x, s * a.z)), north: false }, e.timeStamp);
  };
  function wait() {
    if (heard) return;
    set('wait');
    clearTimeout(timer);
    timer = setTimeout(() => !heard && set(turned ? 'blind' : 'none'), 2500);
  }
  const ears: [string, (e: any) => void][] = [['deviceorientation', orientation], ['deviceorientationabsolute', orientation], ...(o.need === 'gravity' ? [['devicemotion', motion] as [string, (e: any) => void]] : [])];
  const listen = () => {
    // Again after the permission: an iPhone does not serve listeners from before it.
    for (const [type, fn] of ears) {
      removeEventListener(type, fn);
      addEventListener(type, fn, { signal: o.signal });
    }
  };
  o.signal.addEventListener('abort', () => clearTimeout(timer));
  const ask = (window as any).DeviceOrientationEvent?.requestPermission as (() => Promise<string>) | undefined;
  /** A computer has no sensor: say so after a moment, without a question first. */
  const mayAsk = () => (navigator.maxTouchPoints ? set('ask') : wait());
  const start = async (tapped = true) => {
    if (typeof (window as any).DeviceOrientationEvent === 'undefined') return set('none');
    if (ask) {
      try {
        const r = await ask.call((window as any).DeviceOrientationEvent);
        if (r !== 'granted') return void (heard || (tapped ? set('denied') : mayAsk()));
        if (tapped) await (window as any).DeviceMotionEvent?.requestPermission?.().catch(() => {});
      } catch {
        return void (heard || (tapped ? set('ask') : mayAsk())); // only a tap may ask
      }
      if (o.signal.aborted) return;
      listen();
    }
    wait();
  };
  listen();
  set('wait');
  void start(false);
  return { start };
}

/** What to say when there is no reading. */
export function sensorNotice(s: SensorState, start: () => void, what: 'compass' | 'level'): HTMLElement | null {
  if (s === 'on') return null;
  if (s === 'wait') return h('div', { class: 'tk-row', role: 'status' }, h('span', { class: 'spinner' }), 'Waiting for the sensor');
  if (s === 'ask') return h('div', { class: 'tk-col', style: 'align-items:center;text-align:center' }, button(what === 'compass' ? 'Start the compass' : 'Start the level', { variant: 'primary', size: 'lg', icon: 'play', onClick: start }), h('span', { class: 'tk-hint' }, 'Your phone may then ask if this page may use motion and orientation. Tap Allow.'));
  const copy = button('Copy the link of this page', { icon: 'link', onClick: async () => (await copyText(location.href), toast('Link copied')) });
  const inApp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)/.test(navigator.userAgent);
  if (s === 'denied') return h('div', { class: 'tk-col ph-wide' }, notice('The sensor was not allowed. Close this tab, open the page again, tap Start and then Allow. If it does not ask, look for motion sensors in the settings of the browser.', 'warn'));
  if (s === 'blind') return h('div', { class: 'tk-col ph-wide' }, notice('This phone tells how it is tilted, but not where north is. Many low-priced phones have no magnet sensor, and then no compass app can work.', 'warn'));
  const phone = navigator.maxTouchPoints > 0;
  return h(
    'div',
    { class: 'tk-col ph-wide' },
    notice(
      inApp
        ? 'This page is open inside another app, which can block the sensors. Open it in Chrome or Safari.'
        : phone
          ? 'No sensor answers. In Chrome, look under Settings, Site settings, Motion sensors, and allow them. Some phones do not have this sensor.'
          : what === 'compass'
            ? 'This device has no direction sensor. Computers do not have one. Open this page on your phone.'
            : 'This device has no tilt sensor. Computers do not have one. Open this page on your phone.',
      'warn',
    ),
    h('div', { class: 'tk-row' }, copy),
  );
}

/** Keeps the screen on while the tool is used. */
export function keepAwake(signal: AbortSignal) {
  let lock: any = null;
  let want = false;
  const get = async () => {
    if (!want || lock || document.visibilityState !== 'visible') return;
    try {
      lock = await (navigator as any).wakeLock?.request('screen');
      lock?.addEventListener('release', () => (lock = null));
      if (!want) lock?.release();
    } catch {
      /* the screen may go dark, nothing else */
    }
  };
  document.addEventListener('visibilitychange', get, { signal });
  signal.addEventListener('abort', () => lock?.release?.());
  return (on: boolean) => {
    want = on;
    if (on) void get();
    else void lock?.release?.();
  };
}

const NS = 'http://www.w3.org/2000/svg';
export function sv(tag: string, at: Record<string, string | number | undefined>, ...kids: (Node | string)[]): SVGElement {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(at)) if (v !== undefined) el.setAttribute(k, String(v));
  el.append(...kids);
  return el;
}
export const isHindi = () => document.documentElement.lang === 'hi';
/** "-0" looks odd. */
export const fix = (n: number, d: number) => {
  const s = n.toFixed(d);
  return Number(s) === 0 ? (0).toFixed(d) : s;
};
