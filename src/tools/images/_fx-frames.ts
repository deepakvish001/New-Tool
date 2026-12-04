/**
 * Device and window frames drawn with canvas (generic designs, no brand logos):
 * macOS-style window, Windows-style window, browser, phone and laptop.
 * Also background presets and a sample screenshot for first-load previews.
 */
import { createCanvas } from '../../lib/ui';
import { roundRectPath, scaleSmooth, blurCanvas, hexToRgb } from './_fx-core';

export type FrameKind = 'none' | 'macos' | 'windows' | 'browser' | 'phone' | 'laptop';
export interface FrameOpts {
  theme: 'light' | 'dark';
  title: string;
  url: string;
  radius: number; // window corner radius in "units"
  browserStyle: 'tabs' | 'minimal';
  os: 'mac' | 'windows';
  device: string; // phone/laptop colour id
  notch: 'island' | 'notch' | 'punch' | 'none';
  border: boolean;
}
export interface Measured {
  w: number;
  h: number;
  /** Draw the frame with its top-left at (x, y). */
  draw: (g: CanvasRenderingContext2D, x: number, y: number) => void;
  /** Silhouette path for the drop shadow. */
  silhouette: (g: CanvasRenderingContext2D, x: number, y: number) => void;
}

const SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI Variable", "Segoe UI", "Inter Variable", Inter, system-ui, sans-serif';

function fitText(g: CanvasRenderingContext2D, text: string, max: number): string {
  if (g.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1);
  return t + '…';
}

export const DEVICE_COLORS: Record<string, { label: string; body: string; edge: string; base?: [string, string] }> = {
  black: { label: 'Midnight', body: '#16171a', edge: '#3a3b40', base: ['#3b3c40', '#1d1e21'] },
  silver: { label: 'Silver', body: '#e3e4e6', edge: '#b9bbc0', base: ['#e4e5e8', '#a7a9ae'] },
  graphite: { label: 'Graphite', body: '#4a4b50', edge: '#6b6c72', base: ['#6c6d72', '#3c3d42'] },
  gold: { label: 'Gold', body: '#efdcc0', edge: '#c9b08a', base: ['#f1e3cc', '#c4ab86'] },
  blue: { label: 'Deep blue', body: '#24324f', edge: '#4a5a7d', base: ['#4b5a7a', '#202b44'] },
  rose: { label: 'Rose', body: '#f2c7cf', edge: '#d49aa6', base: ['#f5d6dc', '#cf98a4'] },
};

function drawImageClipped(g: CanvasRenderingContext2D, img: CanvasImageSource, x: number, y: number, w: number, h: number, r: number | [number, number, number, number]) {
  g.save();
  roundRectPath(g, x, y, w, h, r);
  g.clip();
  g.drawImage(img, x, y, w, h);
  g.restore();
}

function trafficLights(g: CanvasRenderingContext2D, x: number, cy: number, u: number) {
  const cols = ['#ff5f57', '#febc2e', '#28c840'];
  cols.forEach((c, i) => {
    g.beginPath();
    g.arc(x + i * 20 * u, cy, 6.2 * u, 0, Math.PI * 2);
    g.fillStyle = c;
    g.fill();
    g.lineWidth = 0.7 * u;
    g.strokeStyle = 'rgba(0,0,0,0.14)';
    g.stroke();
  });
}

function winControls(g: CanvasRenderingContext2D, right: number, top: number, barH: number, u: number, color: string) {
  const bw = 46 * u;
  const cy = top + barH / 2;
  g.strokeStyle = color;
  g.lineWidth = Math.max(1, 1 * u);
  // close
  let cx = right - bw / 2;
  const s = 5 * u;
  g.beginPath();
  g.moveTo(cx - s, cy - s);
  g.lineTo(cx + s, cy + s);
  g.moveTo(cx + s, cy - s);
  g.lineTo(cx - s, cy + s);
  g.stroke();
  // maximize
  cx -= bw;
  g.beginPath();
  roundRectPath(g, cx - s, cy - s, 2 * s, 2 * s, 1.5 * u);
  g.stroke();
  // minimize
  cx -= bw;
  g.beginPath();
  g.moveTo(cx - s, cy);
  g.lineTo(cx + s, cy);
  g.stroke();
}

function appIcon(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const gr = g.createLinearGradient(x, y, x + s, y + s);
  gr.addColorStop(0, '#7b6cff');
  gr.addColorStop(1, '#3fb6ff');
  g.fillStyle = gr;
  roundRectPath(g, x, y, s, s, s * 0.25);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.9)';
  roundRectPath(g, x + s * 0.25, y + s * 0.3, s * 0.5, s * 0.4, s * 0.08);
  g.fill();
}

function lockIcon(g: CanvasRenderingContext2D, x: number, cy: number, u: number, color: string) {
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = 1.4 * u;
  g.beginPath();
  g.arc(x + 4.5 * u, cy - 2 * u, 3 * u, Math.PI, 0);
  g.stroke();
  roundRectPath(g, x, cy - 2 * u, 9 * u, 7 * u, 1.5 * u);
  g.fill();
}

/** Measure a frame around content of size cw × ch and return a drawer. */
export function measureFrame(kind: FrameKind, img: CanvasImageSource, cw: number, ch: number, o: FrameOpts): Measured {
  const dark = o.theme === 'dark';
  const u = Math.max(0.5, cw / 1400);
  const R = Math.max(0, o.radius) * u;
  const borderCol = dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.14)';

  if (kind === 'none') {
    return {
      w: cw,
      h: ch,
      silhouette: (g, x, y) => roundRectPath(g, x, y, cw, ch, R),
      draw: (g, x, y) => {
        drawImageClipped(g, img, x, y, cw, ch, R);
        if (o.border) {
          g.lineWidth = Math.max(1, u);
          g.strokeStyle = borderCol;
          roundRectPath(g, x + 0.5 * u, y + 0.5 * u, cw - u, ch - u, R);
          g.stroke();
        }
      },
    };
  }

  if (kind === 'macos' || kind === 'windows') {
    const mac = kind === 'macos';
    const bar = (mac ? 40 : 36) * u;
    const w = cw, h = ch + bar;
    const rr = mac ? R : Math.min(R, 8 * u);
    return {
      w,
      h,
      silhouette: (g, x, y) => roundRectPath(g, x, y, w, h, rr),
      draw: (g, x, y) => {
        g.save();
        roundRectPath(g, x, y, w, h, rr);
        g.clip();
        if (mac) {
          const gr = g.createLinearGradient(0, y, 0, y + bar);
          gr.addColorStop(0, dark ? '#3a3a3d' : '#f0f0f0');
          gr.addColorStop(1, dark ? '#2e2e31' : '#e6e6e6');
          g.fillStyle = gr;
        } else g.fillStyle = dark ? '#202020' : '#f3f3f3';
        g.fillRect(x, y, w, bar);
        g.drawImage(img, x, y + bar, cw, ch);
        g.fillStyle = dark ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.1)';
        g.fillRect(x, y + bar - Math.max(1, u), w, Math.max(1, u));
        g.restore();
        const textCol = dark ? '#d6d6d6' : '#3c3c3c';
        if (mac) {
          trafficLights(g, x + 20 * u, y + bar / 2, u);
          if (o.title) {
            g.font = `600 ${13 * u}px ${SANS}`;
            g.fillStyle = textCol;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(fitText(g, o.title, w - 180 * u), x + w / 2, y + bar / 2 + 0.5 * u);
          }
        } else {
          appIcon(g, x + 14 * u, y + bar / 2 - 8 * u, 16 * u);
          g.font = `400 ${12.5 * u}px ${SANS}`;
          g.fillStyle = textCol;
          g.textAlign = 'left';
          g.textBaseline = 'middle';
          if (o.title) g.fillText(fitText(g, o.title, w - 200 * u), x + 40 * u, y + bar / 2 + 0.5 * u);
          winControls(g, x + w, y, bar, u, textCol);
        }
        g.lineWidth = Math.max(1, u);
        g.strokeStyle = borderCol;
        roundRectPath(g, x + 0.5, y + 0.5, w - 1, h - 1, rr);
        g.stroke();
      },
    };
  }

  if (kind === 'browser') {
    const minimal = o.browserStyle === 'minimal';
    const strip = minimal ? 0 : 38 * u;
    const tool = minimal ? 52 * u : 44 * u;
    const top = strip + tool;
    const w = cw, h = ch + top;
    const rr = Math.max(R, 4 * u);
    const c = dark
      ? { strip: '#1f2023', tab: '#35363a', pill: '#202124', text: '#e8eaed', icon: '#9aa0a6' }
      : { strip: '#dee1e6', tab: '#ffffff', pill: '#f1f3f4', text: '#202124', icon: '#5f6368' };
    return {
      w,
      h,
      silhouette: (g, x, y) => roundRectPath(g, x, y, w, h, rr),
      draw: (g, x, y) => {
        g.save();
        roundRectPath(g, x, y, w, h, rr);
        g.clip();
        g.fillStyle = minimal ? c.tab : c.strip;
        g.fillRect(x, y, w, top);
        g.drawImage(img, x, y + top, cw, ch);
        g.restore();
        const mac = o.os !== 'windows';
        if (!minimal) {
          // tab
          const tx = x + (mac ? 84 * u : 10 * u);
          const tw = Math.min(250 * u, w * 0.42);
          const ty = y + 7 * u;
          g.fillStyle = c.tab;
          roundRectPath(g, tx, ty, tw, strip - 7 * u + 1, [9 * u, 9 * u, 0, 0]);
          g.fill();
          g.fillStyle = '#7b6cff';
          g.beginPath();
          g.arc(tx + 18 * u, ty + (strip - 7 * u) / 2, 6.5 * u, 0, Math.PI * 2);
          g.fill();
          g.font = `500 ${12 * u}px ${SANS}`;
          g.fillStyle = c.text;
          g.textAlign = 'left';
          g.textBaseline = 'middle';
          g.fillText(fitText(g, o.title || 'New Tab', tw - 64 * u), tx + 32 * u, ty + (strip - 7 * u) / 2 + 0.5 * u);
          // tab close x
          g.strokeStyle = c.icon;
          g.lineWidth = 1.3 * u;
          const cxx = tx + tw - 16 * u, cyy = ty + (strip - 7 * u) / 2;
          g.beginPath();
          g.moveTo(cxx - 4 * u, cyy - 4 * u);
          g.lineTo(cxx + 4 * u, cyy + 4 * u);
          g.moveTo(cxx + 4 * u, cyy - 4 * u);
          g.lineTo(cxx - 4 * u, cyy + 4 * u);
          g.stroke();
          // new tab +
          const px = tx + tw + 18 * u;
          g.beginPath();
          g.moveTo(px - 5 * u, cyy);
          g.lineTo(px + 5 * u, cyy);
          g.moveTo(px, cyy - 5 * u);
          g.lineTo(px, cyy + 5 * u);
          g.stroke();
          if (mac) trafficLights(g, x + 20 * u, y + strip / 2 + 1 * u, u);
          else winControls(g, x + w, y, strip, u * 0.9, c.text);
          // toolbar
          g.fillStyle = c.tab;
          g.fillRect(x, y + strip, w, tool);
        } else if (mac) trafficLights(g, x + 20 * u, y + tool / 2, u);
        const ty2 = y + strip;
        const cy = ty2 + tool / 2;
        // nav icons
        g.strokeStyle = c.icon;
        g.lineWidth = 1.7 * u;
        g.lineCap = 'round';
        g.lineJoin = 'round';
        let ix = x + (minimal ? (mac ? 92 : 18) : 20) * u;
        const arrow = (dir: number) => {
          g.beginPath();
          g.moveTo(ix + 6 * u * dir, cy);
          g.lineTo(ix - 6 * u * dir, cy);
          g.moveTo(ix - 1 * u * dir, cy - 5 * u);
          g.lineTo(ix - 6 * u * dir, cy);
          g.lineTo(ix - 1 * u * dir, cy + 5 * u);
          g.stroke();
        };
        arrow(1);
        ix += 30 * u;
        g.globalAlpha = 0.5;
        arrow(-1);
        g.globalAlpha = 1;
        ix += 30 * u;
        g.beginPath();
        g.arc(ix, cy, 6 * u, -Math.PI * 0.35, Math.PI * 1.45);
        g.stroke();
        g.beginPath();
        g.moveTo(ix + 6.2 * u, cy - 7 * u);
        g.lineTo(ix + 5 * u, cy - 3 * u);
        g.lineTo(ix + 1.5 * u, cy - 4.5 * u);
        g.stroke();
        // address pill
        const pillH = (minimal ? 30 : 30) * u;
        let pl: number, pw: number;
        if (minimal) {
          pw = Math.min(w * 0.5, 620 * u);
          pl = x + (w - pw) / 2;
        } else {
          pl = ix + 24 * u;
          pw = x + w - 52 * u - pl;
        }
        g.fillStyle = minimal ? c.strip : c.pill;
        roundRectPath(g, pl, cy - pillH / 2, pw, pillH, pillH / 2);
        g.fill();
        g.font = `400 ${13 * u}px ${SANS}`;
        g.fillStyle = c.text;
        g.textBaseline = 'middle';
        const url = o.url || 'example.com';
        if (minimal) {
          g.textAlign = 'center';
          const t = fitText(g, url, pw - 50 * u);
          const tw2 = g.measureText(t).width;
          lockIcon(g, pl + pw / 2 - tw2 / 2 - 16 * u, cy, u * 0.9, c.icon);
          g.fillText(t, pl + pw / 2 + 2 * u, cy + 0.5 * u);
        } else {
          g.textAlign = 'left';
          lockIcon(g, pl + 14 * u, cy, u * 0.9, c.icon);
          g.fillText(fitText(g, url, pw - 50 * u), pl + 34 * u, cy + 0.5 * u);
          // menu dots
          g.fillStyle = c.icon;
          for (let k = -1; k <= 1; k++) {
            g.beginPath();
            g.arc(x + w - 24 * u, cy + k * 5 * u, 1.6 * u, 0, Math.PI * 2);
            g.fill();
          }
        }
        g.fillStyle = dark ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.1)';
        g.fillRect(x, y + top - Math.max(1, u), w, Math.max(1, u));
        g.lineWidth = Math.max(1, u);
        g.strokeStyle = borderCol;
        roundRectPath(g, x + 0.5, y + 0.5, w - 1, h - 1, rr);
        g.stroke();
        g.lineCap = 'butt';
      },
    };
  }

  if (kind === 'phone') {
    const col = DEVICE_COLORS[o.device] ?? DEVICE_COLORS.black;
    const portrait = ch >= cw;
    const sMin = Math.min(cw, ch);
    const bez = sMin * 0.045;
    const sr = sMin * 0.12;
    const bw = cw + 2 * bez, bh = ch + 2 * bez;
    const br = sr + bez;
    const btn = sMin * 0.012;
    const w = bw + 2 * btn, h = bh;
    return {
      w,
      h,
      silhouette: (g, x, y) => roundRectPath(g, x + btn, y, bw, bh, br),
      draw: (g, x, y) => {
        const bx = x + btn;
        // side buttons
        g.fillStyle = col.edge;
        const L = portrait ? bh : bw;
        const sideBtn = (pos: number, len: number, left: boolean) => {
          if (portrait) roundRectPath(g, left ? x : bx + bw - btn * 0.2, y + pos * L, btn * 1.2, len * L, btn * 0.5);
          else roundRectPath(g, bx + pos * L, y - btn * 0.2 + (left ? 0 : 0), len * L, btn * 1.2, btn * 0.5);
          g.fill();
        };
        if (portrait) {
          sideBtn(0.17, 0.05, true);
          sideBtn(0.25, 0.085, true);
          sideBtn(0.36, 0.085, true);
          sideBtn(0.27, 0.13, false);
        }
        // body with metallic rim
        const rim = g.createLinearGradient(bx, y, bx + bw, y + bh);
        rim.addColorStop(0, col.edge);
        rim.addColorStop(0.5, col.body);
        rim.addColorStop(1, col.edge);
        g.fillStyle = rim;
        roundRectPath(g, bx, y, bw, bh, br);
        g.fill();
        g.fillStyle = '#050505';
        const inset = bez * 0.28;
        roundRectPath(g, bx + inset, y + inset, bw - 2 * inset, bh - 2 * inset, br - inset);
        g.fill();
        drawImageClipped(g, img, bx + bez, y + bez, cw, ch, sr);
        // camera cut-out
        g.fillStyle = '#050505';
        if (o.notch !== 'none') {
          if (portrait) {
            const cxx = bx + bw / 2;
            if (o.notch === 'island') {
              const iw = cw * 0.3, ih = cw * 0.085;
              roundRectPath(g, cxx - iw / 2, y + bez + cw * 0.03, iw, ih, ih / 2);
              g.fill();
            } else if (o.notch === 'notch') {
              const nw = cw * 0.46, nh = cw * 0.075;
              roundRectPath(g, cxx - nw / 2, y + bez - 1, nw, nh, [0, 0, nh * 0.55, nh * 0.55]);
              g.fill();
            } else {
              g.beginPath();
              g.arc(cxx, y + bez + cw * 0.05, cw * 0.028, 0, Math.PI * 2);
              g.fill();
            }
          } else {
            const cyy = y + bh / 2;
            if (o.notch === 'island') {
              const iw = ch * 0.3, ih = ch * 0.085;
              roundRectPath(g, bx + bez + ch * 0.03, cyy - iw / 2, ih, iw, ih / 2);
              g.fill();
            } else if (o.notch === 'notch') {
              const nw = ch * 0.46, nh = ch * 0.075;
              roundRectPath(g, bx + bez - 1, cyy - nw / 2, nh, nw, [0, nh * 0.55, nh * 0.55, 0]);
              g.fill();
            } else {
              g.beginPath();
              g.arc(bx + bez + ch * 0.05, cyy, ch * 0.028, 0, Math.PI * 2);
              g.fill();
            }
          }
        }
        // subtle glass highlight
        g.save();
        roundRectPath(g, bx + bez, y + bez, cw, ch, sr);
        g.clip();
        const gl = g.createLinearGradient(bx, y, bx + bw * 0.7, y + bh * 0.6);
        gl.addColorStop(0, 'rgba(255,255,255,0.10)');
        gl.addColorStop(0.45, 'rgba(255,255,255,0.0)');
        g.fillStyle = gl;
        g.fillRect(bx, y, bw, bh);
        g.restore();
      },
    };
  }

  // laptop
  const col = DEVICE_COLORS[o.device] ?? DEVICE_COLORS.silver;
  const side = cw * 0.028;
  const topB = cw * 0.04;
  const botB = cw * 0.045;
  const lidW = cw + 2 * side, lidH = ch + topB + botB;
  const baseW = lidW * 1.17;
  const baseH = cw * 0.04;
  const w = baseW, h = lidH + baseH;
  const lidX = (baseW - lidW) / 2;
  const lr = cw * 0.03;
  return {
    w,
    h,
    silhouette: (g, x, y) => {
      g.beginPath();
      roundRectPath(g, x + lidX, y, lidW, lidH + baseH * 0.5, lr);
      g.rect(x, y + lidH, baseW, baseH * 0.8);
    },
    draw: (g, x, y) => {
      // lid
      g.fillStyle = col.edge;
      roundRectPath(g, x + lidX, y, lidW, lidH, [lr, lr, cw * 0.006, cw * 0.006]);
      g.fill();
      g.fillStyle = '#0b0b0c';
      const e = cw * 0.004;
      roundRectPath(g, x + lidX + e, y + e, lidW - 2 * e, lidH - 2 * e, [lr - e, lr - e, cw * 0.004, cw * 0.004]);
      g.fill();
      drawImageClipped(g, img, x + lidX + side, y + topB, cw, ch, cw * 0.004);
      // camera
      g.fillStyle = '#26272b';
      g.beginPath();
      g.arc(x + w / 2, y + topB / 2, cw * 0.0055, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(80,110,160,0.6)';
      g.beginPath();
      g.arc(x + w / 2, y + topB / 2, cw * 0.0022, 0, Math.PI * 2);
      g.fill();
      // hinge
      g.fillStyle = '#1b1b1d';
      g.fillRect(x + lidX + lidW * 0.06, y + lidH - cw * 0.002, lidW * 0.88, cw * 0.006);
      // base
      const by = y + lidH;
      const [b1, b2] = col.base ?? ['#e4e5e8', '#a7a9ae'];
      const gr = g.createLinearGradient(0, by, 0, by + baseH);
      gr.addColorStop(0, b1);
      gr.addColorStop(0.55, b1);
      gr.addColorStop(1, b2);
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(x, by);
      g.lineTo(x + baseW, by);
      g.lineTo(x + baseW, by + baseH * 0.45);
      g.quadraticCurveTo(x + baseW, by + baseH, x + baseW - baseH * 1.6, by + baseH);
      g.lineTo(x + baseH * 1.6, by + baseH);
      g.quadraticCurveTo(x, by + baseH, x, by + baseH * 0.45);
      g.closePath();
      g.fill();
      // front lip highlight
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.fillRect(x + baseH * 0.4, by + baseH * 0.08, baseW - baseH * 0.8, Math.max(1, baseH * 0.06));
      // thumb notch
      const nw = cw * 0.13, nh = baseH * 0.28;
      g.fillStyle = 'rgba(0,0,0,0.18)';
      roundRectPath(g, x + (baseW - nw) / 2, by, nw, nh, [0, 0, nh, nh]);
      g.fill();
      // feet shadow line
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(x + baseW * 0.1, by + baseH - Math.max(1, baseH * 0.05), baseW * 0.8, Math.max(1, baseH * 0.05));
    },
  };
}

// ---------------------------------------------------------------------------
// Backgrounds
// ---------------------------------------------------------------------------
export interface BgPreset {
  id: string;
  label: string;
  css: string;
  paint: (g: CanvasRenderingContext2D, w: number, h: number) => void;
}
function linear(stops: string[], angle = 135) {
  return (g: CanvasRenderingContext2D, w: number, h: number) => {
    const a = ((angle - 90) * Math.PI) / 180;
    const len = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a));
    const cx = w / 2, cy = h / 2;
    const gr = g.createLinearGradient(cx - (Math.cos(a) * len) / 2, cy - (Math.sin(a) * len) / 2, cx + (Math.cos(a) * len) / 2, cy + (Math.sin(a) * len) / 2);
    stops.forEach((s, i) => gr.addColorStop(i / Math.max(1, stops.length - 1), s));
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  };
}
function mesh(base: string, blobs: [number, number, number, string][]) {
  return (g: CanvasRenderingContext2D, w: number, h: number) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    const m = Math.max(w, h);
    for (const [x, y, r, c] of blobs) {
      const gr = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * m);
      const [R, G, B] = hexToRgb(c);
      gr.addColorStop(0, `rgba(${R},${G},${B},0.95)`);
      gr.addColorStop(1, `rgba(${R},${G},${B},0)`);
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }
  };
}
const lin = (id: string, label: string, stops: string[], angle = 135): BgPreset => ({
  id,
  label,
  css: `linear-gradient(${angle}deg, ${stops.join(', ')})`,
  paint: linear(stops, angle),
});
const msh = (id: string, label: string, base: string, blobs: [number, number, number, string][]): BgPreset => ({
  id,
  label,
  css: blobs.map(([x, y, r, c]) => `radial-gradient(circle at ${x * 100}% ${y * 100}%, ${c} 0, transparent ${Math.round(r * 100)}%)`).join(', ') + `, ${base}`,
  paint: mesh(base, blobs),
});
export const BG_PRESETS: BgPreset[] = [
  lin('royal', 'Royal', ['#4776e6', '#8e54e9']),
  lin('sunset', 'Sunset', ['#ff7e5f', '#feb47b']),
  lin('ocean', 'Ocean', ['#2193b0', '#6dd5ed']),
  lin('candy', 'Candy', ['#f093fb', '#f5576c']),
  lin('peach', 'Peach', ['#ffecd2', '#fcb69f']),
  lin('mint', 'Mint', ['#a8edea', '#fed6e3']),
  lin('mango', 'Mango', ['#ffe259', '#ffa751']),
  lin('forest', 'Forest', ['#134e5e', '#71b280']),
  lin('midnight', 'Midnight', ['#0f2027', '#203a43', '#2c5364']),
  lin('slate', 'Cloud', ['#e0eafc', '#cfdef3']),
  lin('noir', 'Graphite', ['#232526', '#414345']),
  lin('lavender', 'Lavender', ['#c3cfe2', '#f5f7fa'], 160),
  msh('aurora', 'Aurora', '#0d1027', [[0.15, 0.2, 0.55, '#7f5af0'], [0.85, 0.3, 0.5, '#2cb67d'], [0.5, 1, 0.6, '#3a86ff']]),
  msh('blush', 'Blush', '#ffd6e8', [[0.1, 0.1, 0.6, '#ff9a9e'], [0.9, 0.2, 0.55, '#fad0c4'], [0.6, 0.95, 0.6, '#a18cd1']]),
  msh('lagoon', 'Lagoon', '#d4fcf6', [[0.2, 0.8, 0.6, '#43e97b'], [0.85, 0.15, 0.6, '#38f9d7'], [0.5, 0.4, 0.5, '#4facfe']]),
  msh('ember', 'Ember', '#1a0b2e', [[0.2, 0.25, 0.55, '#ff6a00'], [0.8, 0.75, 0.6, '#ee0979'], [0.6, 0.1, 0.4, '#ffb347']]),
];

/** Blurred, darkened cover of the image (for "blur" backgrounds). */
export function blurredBackdrop(img: CanvasImageSource & { width: number; height: number }, w: number, h: number): HTMLCanvasElement {
  const iw = (img as HTMLImageElement).naturalWidth || img.width;
  const ih = (img as HTMLImageElement).naturalHeight || img.height;
  const sw = Math.max(8, Math.round(w / 10)), sh = Math.max(8, Math.round(h / 10));
  const small = createCanvas(sw, sh);
  const g = small.getContext('2d')!;
  const s = Math.max(sw / iw, sh / ih) * 1.15;
  g.drawImage(img, (sw - iw * s) / 2, (sh - ih * s) / 2, iw * s, ih * s);
  blurCanvas(small, Math.max(2, sw / 30));
  const big = scaleSmooth(small, w, h);
  const bg = big.getContext('2d')!;
  bg.fillStyle = 'rgba(0,0,0,0.12)';
  bg.fillRect(0, 0, w, h);
  return big;
}

// ---------------------------------------------------------------------------
// Sample screenshots (shown before the user adds their own)
// ---------------------------------------------------------------------------
export function sampleScreenshot(kind: 'desktop' | 'phone', dark = false): HTMLCanvasElement {
  const W = kind === 'phone' ? 590 : 1440;
  const H = kind === 'phone' ? 1280 : 900;
  const c = createCanvas(W, H);
  const g = c.getContext('2d')!;
  const bg = dark ? '#111318' : '#f6f7fb';
  const card = dark ? '#1b1e26' : '#ffffff';
  const line = dark ? '#2a2f3a' : '#e6e8ef';
  const txt = dark ? '#e8eaf0' : '#1c1f2a';
  const sub = dark ? '#8b93a6' : '#8a90a2';
  const acc = '#6d5efc';
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  const font = (s: number, wgt = 500) => `${wgt} ${s}px "Inter Variable", system-ui, sans-serif`;
  const bars = (x: number, y: number, w: number, h: number, vals: number[]) => {
    const bw = w / vals.length;
    vals.forEach((v, i) => {
      const gr = g.createLinearGradient(0, y + h - v * h, 0, y + h);
      gr.addColorStop(0, acc);
      gr.addColorStop(1, '#a99cff');
      g.fillStyle = gr;
      roundRectPath(g, x + i * bw + bw * 0.2, y + h - v * h, bw * 0.6, v * h, Math.min(6, bw * 0.2));
      g.fill();
    });
  };
  if (kind === 'phone') {
    g.fillStyle = txt;
    g.font = font(22, 600);
    g.fillText('9:41', 40, 62);
    g.font = font(40, 700);
    g.fillText('Good morning', 40, 180);
    g.fillStyle = sub;
    g.font = font(22);
    g.fillText('Here is your week at a glance', 40, 222);
    g.fillStyle = card;
    roundRectPath(g, 30, 262, W - 60, 330, 28);
    g.fill();
    g.fillStyle = txt;
    g.font = font(24, 600);
    g.fillText('Activity', 60, 312);
    bars(60, 340, W - 120, 220, [0.4, 0.65, 0.5, 0.9, 0.7, 0.55, 0.8]);
    for (let i = 0; i < 4; i++) {
      const y = 630 + i * 140;
      g.fillStyle = card;
      roundRectPath(g, 30, y, W - 60, 120, 24);
      g.fill();
      g.fillStyle = ['#ff8a65', '#4dd0e1', '#81c784', '#ba68c8'][i];
      roundRectPath(g, 54, y + 24, 72, 72, 18);
      g.fill();
      g.fillStyle = txt;
      g.font = font(24, 600);
      g.fillText(['Morning run', 'Team sync', 'Groceries', 'Read 20 pages'][i], 150, y + 56);
      g.fillStyle = sub;
      g.font = font(20);
      g.fillText(['6:30 AM · 5 km', '10:00 AM · 30 min', 'Today', 'Evening'][i], 150, y + 88);
    }
    return c;
  }
  // desktop dashboard
  g.fillStyle = card;
  g.fillRect(0, 0, 250, H);
  g.fillStyle = line;
  g.fillRect(250, 0, 1, H);
  g.fillStyle = acc;
  roundRectPath(g, 28, 28, 36, 36, 10);
  g.fill();
  g.fillStyle = txt;
  g.font = font(20, 700);
  g.fillText('Nimbus', 76, 53);
  ['Overview', 'Analytics', 'Customers', 'Products', 'Settings'].forEach((t, i) => {
    if (i === 0) {
      g.fillStyle = dark ? '#262a45' : '#eeecff';
      roundRectPath(g, 16, 96 + i * 48, 218, 40, 10);
      g.fill();
    }
    g.fillStyle = i === 0 ? acc : sub;
    g.font = font(16, i === 0 ? 600 : 500);
    g.fillText(t, 40, 122 + i * 48);
  });
  g.fillStyle = txt;
  g.font = font(30, 700);
  g.fillText('Overview', 290, 70);
  g.fillStyle = sub;
  g.font = font(16);
  g.fillText('Last 30 days', 290, 100);
  const stats = [
    ['Revenue', '$48,210', '+12.4%'],
    ['Users', '12,904', '+8.1%'],
    ['Orders', '1,382', '+3.2%'],
    ['Churn', '1.9%', '−0.4%'],
  ];
  const cw = (W - 290 - 40 - 3 * 20) / 4;
  stats.forEach((s, i) => {
    const x = 290 + i * (cw + 20);
    g.fillStyle = card;
    roundRectPath(g, x, 130, cw, 120, 16);
    g.fill();
    g.strokeStyle = line;
    g.stroke();
    g.fillStyle = sub;
    g.font = font(15);
    g.fillText(s[0], x + 22, 168);
    g.fillStyle = txt;
    g.font = font(28, 700);
    g.fillText(s[1], x + 22, 210);
    g.fillStyle = '#16a34a';
    g.font = font(14, 600);
    g.fillText(s[2], x + 22, 236);
  });
  g.fillStyle = card;
  roundRectPath(g, 290, 275, 690, 420, 16);
  g.fill();
  g.strokeStyle = line;
  g.stroke();
  g.fillStyle = txt;
  g.font = font(18, 600);
  g.fillText('Revenue', 314, 312);
  bars(314, 340, 640, 320, [0.35, 0.5, 0.42, 0.7, 0.6, 0.82, 0.66, 0.9, 0.75, 0.95, 0.8, 0.88]);
  g.fillStyle = card;
  roundRectPath(g, 1000, 275, 400, 420, 16);
  g.fill();
  g.strokeStyle = line;
  g.stroke();
  g.fillStyle = txt;
  g.font = font(18, 600);
  g.fillText('Traffic sources', 1024, 312);
  const cx = 1200, cy = 500, r = 120;
  const parts = [0.42, 0.28, 0.18, 0.12];
  const cols = [acc, '#38bdf8', '#f59e0b', '#ec4899'];
  let a0 = -Math.PI / 2;
  parts.forEach((p, i) => {
    g.strokeStyle = cols[i];
    g.lineWidth = 34;
    g.beginPath();
    g.arc(cx, cy, r, a0, a0 + p * Math.PI * 2 - 0.04);
    g.stroke();
    a0 += p * Math.PI * 2;
  });
  g.lineWidth = 1;
  g.fillStyle = card;
  roundRectPath(g, 290, 715, W - 330, 160, 16);
  g.fill();
  g.strokeStyle = line;
  g.stroke();
  for (let i = 0; i < 3; i++) {
    g.fillStyle = line;
    g.fillRect(314, 770 + i * 36, W - 380, 1);
    g.fillStyle = txt;
    g.font = font(15, 500);
    g.fillText(['Acme Corp', 'Globex', 'Initech'][i], 314, 760 + i * 36);
    g.fillStyle = sub;
    g.fillText(['$12,400', '$9,870', '$7,215'][i], 900, 760 + i * 36);
  }
  return c;
}
