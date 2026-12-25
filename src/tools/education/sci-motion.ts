/** Animated projectile motion simulator. */
import type { ToolMount } from '../types';
import { h, panel, button, statGrid, notice, setChildren, downloadButton } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { sig } from './_sci-core';

const GRAV = [['9.80665', 'Earth (9.81 m/s²)'], ['1.62', 'Moon (1.62 m/s²)'], ['3.71', 'Mars (3.71 m/s²)'], ['24.79', 'Jupiter (24.79 m/s²)'], ['x', 'Custom']];

const mount: ToolMount = (root, ctx) => {
  const canvas = h('canvas', { style: 'width:100%;height:340px;display:block;border-radius:var(--radius);background:var(--surface-2);border:1px solid var(--border)', role: 'img', 'aria-label': 'Projectile path' });
  const g2 = canvas.getContext('2d')!;
  const stats = statGrid();
  const live = h('div', { class: 'tk-hint', style: 'font-variant-numeric:tabular-nums;min-height:1.2em' });
  const msg = h('div');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0;
  let now = Infinity; // simulation time being shown
  let last = 0;
  let playing = false;
  let ghosts: { v: number; a: number; h0: number; g: number }[] = [];
  let sim: { v: number; a: number; h0: number; g: number; T: number; R: number; H: number; vx: number; vy: number } | null = null;

  const opts = renderOptions(
    [
      { key: 'v', label: 'Launch speed', type: 'range', min: 1, max: 100, step: 0.5, default: 25, unit: ' m/s' },
      { key: 'a', label: 'Launch angle', type: 'range', min: 0, max: 90, step: 0.5, default: 50, unit: '°' },
      { key: 'h0', label: 'Launch height (m)', type: 'number', default: 0, min: 0 },
      { key: 'gs', label: 'Gravity', type: 'select', options: GRAV.map(([value, label]) => ({ value, label })), default: '9.80665' },
      { key: 'g', label: 'Custom gravity (m/s²)', type: 'number', default: 9.8, min: 0, showIf: (v) => v.gs === 'x' },
    ],
    () => compute(),
    { stack: true },
  );
  const play = button('Launch', { variant: 'primary', icon: 'play', onClick: () => launch() });
  const keep = button('Keep path for comparison', { icon: 'layers', onClick: () => {
    if (!sim) return;
    ghosts = [...ghosts.slice(-4), { v: sim.v, a: sim.a, h0: sim.h0, g: sim.g }];
    draw();
  } });
  const clear = button('Clear kept paths', { variant: 'ghost', onClick: () => { ghosts = []; draw(); } });

  function facts(v: number, a: number, h0: number, g: number) {
    const rad = (a * Math.PI) / 180;
    const vx = a === 90 ? 0 : v * Math.cos(rad);
    const vy = v * Math.sin(rad);
    const T = (vy + Math.sqrt(vy * vy + 2 * g * h0)) / g;
    return { v, a, h0, g, T, R: vx * T, H: h0 + (vy * vy) / (2 * g), vx, vy };
  }
  function compute() {
    const o = opts.values;
    const g = o.gs === 'x' ? o.g : Number(o.gs);
    const bad = !(o.h0 >= 0) ? 'Launch height must be zero or more.' : !(g > 0) || !Number.isFinite(g) ? 'Gravity must be greater than zero.' : '';
    stop();
    if (bad) {
      sim = null;
      setChildren(msg, notice(bad, 'warn'));
      stats.update([]);
      live.textContent = '';
      return draw();
    }
    setChildren(msg);
    sim = facts(o.v, o.a, o.h0, g);
    const impact = Math.sqrt(sim.v ** 2 + 2 * g * sim.h0);
    // Angle of greatest range from height h0.
    const best = (Math.atan(sim.v / Math.sqrt(sim.v ** 2 + 2 * g * sim.h0)) * 180) / Math.PI;
    const down = Math.sqrt(sim.vy ** 2 + 2 * g * sim.h0);
    stats.update([
      { label: 'Range', value: `${sig(sim.R, 5)} m`, big: true },
      { label: 'Maximum height', value: `${sig(sim.H, 5)} m` },
      { label: 'Flight time', value: `${sig(sim.T, 5)} s` },
      { label: 'Time to the top', value: `${sig(sim.vy / g, 5)} s` },
      { label: 'Impact speed', value: `${sig(impact, 5)} m/s` },
      { label: 'Impact angle', value: `${sig((Math.atan2(down, sim.vx) * 180) / Math.PI, 4)}° below horizontal` },
      { label: 'Angle for longest range', value: `${sig(best, 4)}°` },
    ]);
    now = Infinity;
    draw();
  }
  function stop() {
    cancelAnimationFrame(raf);
    playing = false;
  }
  function launch() {
    if (!sim || sim.T <= 0) return;
    stop();
    if (still) {
      now = Infinity;
      return draw();
    }
    now = 0;
    last = 0;
    playing = true;
    raf = requestAnimationFrame(tick);
  }
  function tick(ts: number) {
    if (!sim || !playing) return;
    if (last) {
      // Real time for short flights, sped up so that nothing takes longer than 5 seconds.
      now += (Math.min(100, ts - last) / 1000) * Math.max(1, sim.T / 5);
    }
    last = ts;
    if (now >= sim.T) {
      now = Infinity;
      playing = false;
    }
    draw();
    if (playing) raf = requestAnimationFrame(tick);
  }
  function step(max: number) {
    const raw = max / 6;
    const m = 10 ** Math.floor(Math.log10(raw));
    return ([1, 2, 5, 10].find((k) => k * m >= raw) ?? 10) * m;
  }
  function draw() {
    const W = canvas.clientWidth || 600;
    const H = canvas.clientHeight || 340;
    const d = Math.min(3, devicePixelRatio || 1);
    if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) {
      canvas.width = Math.round(W * d);
      canvas.height = Math.round(H * d);
    }
    g2.setTransform(d, 0, 0, d, 0, 0);
    g2.clearRect(0, 0, W, H);
    if (!sim) return;
    const css = getComputedStyle(canvas);
    const col = (n: string) => css.getPropertyValue(n).trim() || '#888';
    const all = [sim, ...ghosts.map((x) => facts(x.v, x.a, x.h0, x.g))];
    const maxX = Math.max(...all.map((s) => s.R), 0.5);
    const maxY = Math.max(...all.map((s) => s.H), 0.5);
    const L = 48;
    const B = 34;
    const k = Math.min((W - L - 24) / maxX, (H - B - 24) / maxY);
    const X = (x: number) => L + x * k;
    const Y = (y: number) => H - B - y * k;
    g2.font = '11px ' + (css.fontFamily || 'sans-serif');
    g2.fillStyle = col('--text-3');
    g2.strokeStyle = col('--border');
    g2.lineWidth = 1;
    const st = step(Math.max((W - L) / k, (H - B) / k) * 0.9);
    g2.textAlign = 'center';
    for (let x = 0; X(x) < W - 6; x += st) {
      g2.beginPath();
      g2.moveTo(X(x), 8);
      g2.lineTo(X(x), H - B);
      g2.stroke();
      g2.fillText(sig(x, 3), X(x), H - B + 15);
    }
    g2.textAlign = 'right';
    for (let y = 0; Y(y) > 8; y += st) {
      g2.beginPath();
      g2.moveTo(L, Y(y));
      g2.lineTo(W - 6, Y(y));
      g2.stroke();
      if (y > 0) g2.fillText(sig(y, 3), L - 6, Y(y) + 4);
    }
    g2.fillText('metres', W - 8, H - 5);
    g2.strokeStyle = col('--border-strong');
    g2.lineWidth = 2;
    g2.beginPath();
    g2.moveTo(L, H - B);
    g2.lineTo(W - 6, H - B);
    g2.stroke();
    const path = (s: (typeof all)[number], to: number) => {
      g2.beginPath();
      for (let i = 0; i <= 90; i++) {
        const t = (to * i) / 90;
        const y = s.h0 + s.vy * t - 0.5 * s.g * t * t;
        if (i) g2.lineTo(X(s.vx * t), Y(y));
        else g2.moveTo(X(0), Y(y));
      }
      g2.stroke();
    };
    g2.strokeStyle = col('--text-3');
    g2.lineWidth = 1.5;
    g2.setLineDash([5, 5]);
    for (const s of all.slice(1)) path(s, s.T);
    if (now !== Infinity) {
      g2.globalAlpha = 0.5;
      path(sim, sim.T);
      g2.globalAlpha = 1;
    }
    g2.setLineDash([]);
    const t = Math.min(now, sim.T);
    g2.strokeStyle = col('--accent');
    g2.lineWidth = 3;
    path(sim, t);
    if (sim.h0 > 0) {
      g2.fillStyle = col('--border-strong');
      g2.fillRect(X(0) - 8, Y(sim.h0) + 6, 8, sim.h0 * k - 6);
    }
    const x = sim.vx * t;
    const y = Math.max(0, sim.h0 + sim.vy * t - 0.5 * sim.g * t * t);
    const vy = sim.vy - sim.g * t;
    if (playing) {
      const sc = 46 / Math.max(sim.v, 1);
      g2.strokeStyle = col('--success');
      g2.lineWidth = 2;
      g2.beginPath();
      g2.moveTo(X(x), Y(y));
      g2.lineTo(X(x) + sim.vx * sc, Y(y) - vy * sc);
      g2.stroke();
    }
    g2.fillStyle = col('--accent');
    g2.beginPath();
    g2.arc(X(x), Y(y), 7, 0, Math.PI * 2);
    g2.fill();
    live.textContent = `t = ${t.toFixed(2)} s, x = ${x.toFixed(2)} m, y = ${y.toFixed(2)} m, speed = ${Math.hypot(sim.vx, vy).toFixed(2)} m/s`;
  }
  const csv = () => {
    if (!sim) return null;
    const rows = ['time_s,x_m,y_m,vx_m_s,vy_m_s'];
    for (let i = 0; i <= 100; i++) {
      const t = (sim.T * i) / 100;
      rows.push([t, sim.vx * t, Math.max(0, sim.h0 + sim.vy * t - 0.5 * sim.g * t * t), sim.vx, sim.vy - sim.g * t].map((n) => n.toFixed(4)).join(','));
    }
    return rows.join('\n');
  };
  root.append(
    h(
      'div',
      { class: 'tk-side' },
      panel('Launch settings', opts.el, h('div', { class: 'tk-row', style: 'margin-top:12px' }, play, keep, clear)),
      panel({ title: 'Flight', actions: [downloadButton('CSV', csv, 'projectile-motion.csv', 'text/csv')] }, h('div', { class: 'tk-col' }, msg, canvas, live, stats, h('p', { class: 'tk-hint', style: 'margin:0' }, 'Air resistance is ignored, so the horizontal speed never changes and the path is a parabola.'))),
    ),
  );
  const ro = new ResizeObserver(() => draw());
  ro.observe(canvas);
  const mo = new MutationObserver(() => draw());
  mo.observe(document.documentElement, { attributes: true });
  const cleanup = () => {
    stop();
    ro.disconnect();
    mo.disconnect();
  };
  ctx.signal.addEventListener('abort', cleanup);
  compute();
  launch();
  return cleanup;
};
export default { 'projectile-motion': mount } satisfies Record<string, ToolMount>;
