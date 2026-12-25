/** Lazy chart.js helpers with theme-aware colors. */
import type { Chart as ChartT, ChartConfiguration } from 'chart.js';

let chartMod: Promise<typeof import('chart.js')> | null = null;
export async function loadChart() {
  chartMod ??= import('chart.js').then((m) => {
    m.Chart.register(...m.registerables);
    return m;
  });
  return chartMod;
}

export const PALETTE = ['#0a8f6a', '#ff9f43', '#4d8dff', '#ea7aae', '#b68cf2', '#e0b400', '#f2685c', '#0db5e5', '#7bbf3a', '#7a4a12', '#5f7480', '#c23f7f'];

export function themeColors() {
  const cs = getComputedStyle(document.getElementById('tool-root') ?? document.documentElement);
  const v = (n: string, d: string) => cs.getPropertyValue(n).trim() || d;
  return { text: v('--text-2', '#4b4b58'), grid: v('--border', '#e3e3ea'), surface: v('--surface', '#ffffff'), accent: v('--cat', '#0a8f6a') };
}

export async function makeChart(canvas: HTMLCanvasElement, cfg: ChartConfiguration): Promise<ChartT> {
  const { Chart } = await loadChart();
  const t = themeColors();
  Chart.defaults.color = t.text;
  Chart.defaults.borderColor = t.grid;
  Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
  return new Chart(canvas, cfg);
}

/** PNG of a chart with a solid background (charts are transparent by default). */
export function chartPng(chart: ChartT, bg?: string): Promise<Blob> {
  const src = chart.canvas;
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const g = c.getContext('2d')!;
  g.fillStyle = bg ?? themeColors().surface;
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(src, 0, 0);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not export PNG'))), 'image/png'));
}

/** Tiny inline histogram (canvas) for profile cards. */
export function sparkHist(counts: number[], w = 220, h = 46): HTMLCanvasElement {
  const c = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = w * dpr;
  c.height = h * dpr;
  c.style.width = '100%';
  c.style.height = h + 'px';
  const g = c.getContext('2d')!;
  g.scale(dpr, dpr);
  const max = Math.max(1, ...counts);
  const bw = w / Math.max(1, counts.length);
  g.fillStyle = themeColors().accent;
  counts.forEach((n, i) => {
    const bh = (n / max) * (h - 2);
    g.globalAlpha = 0.85;
    g.fillRect(i * bw + 1, h - bh, Math.max(1, bw - 2), bh);
  });
  return c;
}
