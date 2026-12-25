/** Scoped styles for the media tools (injected once). Uses theme CSS variables so dark mode works. */
const CSS = `
.mx-wave{position:relative;user-select:none;-webkit-user-select:none;touch-action:pan-y;border:1.5px solid transparent;border-radius:var(--radius);background:var(--surface-2);overflow:hidden;cursor:crosshair}
.mx-wave:focus-visible{outline:none;box-shadow:var(--ring)}
.mx-wave canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.mx-wave .mx-sel{position:absolute;top:0;bottom:0;background:color-mix(in srgb,var(--cat) 20%,transparent);border-left:2px solid var(--cat);border-right:2px solid var(--cat);pointer-events:none}
.mx-wave .mx-dim{position:absolute;top:0;bottom:0;background:color-mix(in srgb,var(--bg) 55%,transparent);pointer-events:none}
.mx-wave .mx-handle{position:absolute;top:0;bottom:0;width:16px;margin-left:-8px;cursor:ew-resize;pointer-events:auto;display:flex;align-items:center;justify-content:center;outline:none;z-index:2}
.mx-wave .mx-handle::after{content:'';width:8px;height:34px;border-radius:4px;background:var(--cat);box-shadow:0 1px 4px rgba(0,0,0,.3)}
.mx-wave .mx-handle:focus-visible::after{box-shadow:var(--ring)}
.mx-wave .mx-play{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:var(--danger);pointer-events:none;z-index:3}
.mx-wave .mx-region{position:absolute;top:0;bottom:0;pointer-events:none}
.mx-wave .mx-mark{position:absolute;top:0;bottom:0;width:0;border-left:1px dashed var(--text-3);pointer-events:none}
.mx-wave .mx-hover{position:absolute;top:2px;padding:1px 6px;border-radius:5px;font:600 12.5px/1.5 var(--mono);background:var(--text);color:var(--bg);pointer-events:none;transform:translateX(-50%);white-space:nowrap;z-index:4}
.mx-wave .mx-empty{position:absolute;inset:0;display:grid;place-items:center;color:var(--text-3);font-size:.9rem}
.mx-wavebar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px}
.mx-wavebar input[type=range]{flex:1;min-width:120px}
.mx-time{font:650 1rem/1.2 var(--mono);font-variant-numeric:tabular-nums;color:var(--text)}
.mx-time.big{font-size:2.2rem;letter-spacing:-.02em}
.mx-transport{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.mx-sub{color:var(--text-3);font-size:.9rem}
.mx-meter{position:relative;height:12px;border-radius:99px;background:var(--surface-3);overflow:hidden}
.mx-meter>div{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:99px;background:linear-gradient(90deg,#22c55e 0%,#22c55e 60%,#eab308 80%,#ef4444 100%);background-size:var(--mx-w,100%) 100%;transition:width .05s linear}
.mx-meter>i{position:absolute;top:0;bottom:0;width:2px;background:var(--text);opacity:.7;left:0}
.mx-rec-dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--danger);animation:mx-blink 1s infinite}
@keyframes mx-blink{50%{opacity:.25}}
.mx-video{width:100%;max-height:60vh;background:#000;border-radius:var(--radius);display:block}
.mx-stage{position:relative;display:flex;justify-content:center;align-items:center;background:#000;border-radius:var(--radius);overflow:hidden;min-height:180px}
.mx-stage video,.mx-stage canvas{max-width:100%;max-height:62vh;display:block}
.mx-badge-live{position:absolute;top:10px;left:10px;display:flex;align-items:center;gap:6px;padding:4px 10px;border-radius:99px;background:rgba(0,0,0,.6);color:#fff;font:600 13.5px/1.4 var(--font)}
.mx-timeline{position:relative;height:56px;border-radius:var(--radius);overflow:hidden;background:var(--surface-3);border:1px solid var(--border);user-select:none;-webkit-user-select:none;touch-action:pan-y;cursor:pointer}
.mx-timeline .mx-strip{position:absolute;inset:0;display:flex}
.mx-wave.mx-timeline .mx-strip canvas{position:static;inset:auto;width:auto;height:100%;flex:1 1 0;min-width:0;object-fit:cover;opacity:.9}
.mx-takes{display:flex;flex-direction:column;gap:10px}
.mx-take{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 12px;border:1.5px solid transparent;border-radius:var(--radius);background:var(--card)}
.mx-take audio,.mx-take video{width:100%;max-height:220px}
.mx-take-title{font-weight:600;font-size:.92rem}
.mx-crop{position:absolute;border:2px solid #fff;box-shadow:0 0 0 9999px rgba(0,0,0,.55);cursor:move;touch-action:none}
.mx-crop>b{position:absolute;width:14px;height:14px;background:#fff;border-radius:3px;border:1px solid rgba(0,0,0,.4)}
.mx-crop>b[data-h=nw]{left:-8px;top:-8px;cursor:nwse-resize}.mx-crop>b[data-h=ne]{right:-8px;top:-8px;cursor:nesw-resize}
.mx-crop>b[data-h=sw]{left:-8px;bottom:-8px;cursor:nesw-resize}.mx-crop>b[data-h=se]{right:-8px;bottom:-8px;cursor:nwse-resize}
.mx-crop::before,.mx-crop::after{content:'';position:absolute;inset:33.3% 0;border-top:1px solid rgba(255,255,255,.4);border-bottom:1px solid rgba(255,255,255,.4);pointer-events:none}
.mx-crop::after{inset:0 33.3%;border:0;border-left:1px solid rgba(255,255,255,.4);border-right:1px solid rgba(255,255,255,.4)}
.mx-big{font-size:3rem;font-weight:800;letter-spacing:-.03em;font-variant-numeric:tabular-nums;line-height:1}
.mx-center{display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px}
.mx-keypad{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;max-width:360px}
.mx-keypad button{height:56px;border-radius:14px;border:1.5px solid transparent;background:var(--surface-2);color:var(--text);font:700 1.3rem/1 var(--font);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;transition:transform .05s}
.mx-keypad button small{font-size:.8rem;font-weight:600;color:var(--text-3);letter-spacing:.08em}
.mx-keypad button:hover{border-color:var(--cat)}
.mx-keypad button:active,.mx-keypad button.on{transform:scale(.96);background:var(--accent-soft-2);border-color:var(--cat)}
.mx-beats{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.mx-beat{width:38px;height:38px;border-radius:50%;border:2px solid var(--border-strong);background:var(--surface-2);cursor:pointer;display:grid;place-items:center;font:700 .9rem/1 var(--font);color:var(--text-3);transition:transform .06s,background .06s}
.mx-beat[data-level="2"]{border-color:var(--cat);color:var(--ink)}
.mx-beat[data-level="0"]{opacity:.35;border-style:dashed}
.mx-beat.on{background:var(--pick);color:var(--pick-ink);transform:scale(1.15);border-color:var(--cat)}
.mx-beat.on[data-level="1"]{background:var(--text-2);border-color:var(--text-2);color:var(--surface)}
.mx-eq{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:6px;align-items:end}
.mx-eq .mx-band{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0}
.mx-eq input[type=range]{writing-mode:vertical-lr;direction:rtl;width:28px;height:160px;accent-color:var(--pick)}
.mx-eq .mx-band span{font:600 .86rem/1.2 var(--mono);color:var(--text-3);white-space:nowrap}
.mx-eq .mx-band b{font:650 .86rem/1.2 var(--mono);color:var(--text)}
@media (max-width:620px){.mx-eq input[type=range]{height:120px;width:22px}.mx-eq .mx-band span{font-size:.8rem}}
@media (min-width:861px){.tk-side.mx-side-r{grid-template-columns:minmax(0,1fr) minmax(260px,350px)}}
.mx-gauge{width:100%;max-width:420px;display:block;margin:0 auto}
.mx-li-name{min-width:90px}
@media (max-width:620px){.mx-li{flex-wrap:wrap}}
.mx-pills{display:flex;gap:6px;flex-wrap:wrap}
.mx-pills button{border:1.5px solid transparent;background:var(--surface-2);color:var(--text-2);border-radius:99px;padding:5px 12px;font:600 .9rem/1.2 var(--font);cursor:pointer}
.mx-pills button:hover{border-color:var(--cat);color:var(--text)}
.mx-pills button[aria-pressed=true]{background:var(--pick);border-color:var(--cat);color:var(--pick-ink)}
.mx-speakers{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.mx-spk{display:flex;flex-direction:column;align-items:center;gap:8px;padding:18px 10px;border:1.5px solid transparent;border-radius:var(--radius-lg);background:var(--surface-2);cursor:pointer;font-weight:650;color:var(--text);transition:all .1s}
.mx-spk:hover{border-color:var(--cat)}
.mx-spk.on{background:var(--accent-soft);border-color:var(--cat);box-shadow:var(--ring)}
.mx-spk .icon{width:34px;height:34px}
.mx-grid-frames{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.mx-frame{border:1.5px solid transparent;border-radius:var(--radius);overflow:hidden;background:var(--card);display:flex;flex-direction:column}
.mx-frame img,.mx-frame canvas{width:100%;aspect-ratio:16/9;object-fit:contain;background:var(--checker);display:block}
.mx-frame div{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 6px 4px 8px;font:600 .86rem/1.2 var(--mono);color:var(--text-2)}
.mx-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity .25s}
.mx-flash.on{opacity:.85;transition:none}
.mx-count{position:absolute;inset:0;display:grid;place-items:center;font:800 6rem/1 var(--font);color:#fff;text-shadow:0 4px 30px rgba(0,0,0,.6);pointer-events:none}
.mx-list{display:flex;flex-direction:column;gap:6px}
.mx-li{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1.5px solid transparent;border-radius:10px;background:var(--card)}
.mx-li canvas{width:120px;height:32px;flex:0 0 auto;border-radius:6px;background:var(--surface-2)}
.mx-li .mx-li-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:550;font-size:.92rem}
.mx-li.dragging{opacity:.5}
`;

let injected = false;
export function ensureStyle() {
  if (injected || typeof document === 'undefined') return;
  injected = true;
  const s = document.createElement('style');
  s.dataset.mediaTools = '1';
  s.textContent = CSS;
  document.head.append(s);
}

/** Read a theme color (CSS variable) from the document. */
export function themeColor(name: string, fallback = '#888'): string {
  const v = getComputedStyle(document.getElementById('tool-root') ?? document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

/** Call fn when the light/dark theme changes. Returns a disconnect function. */
export function onThemeChange(fn: () => void, signal?: AbortSignal) {
  const mo = new MutationObserver(() => fn());
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });
  signal?.addEventListener('abort', () => mo.disconnect());
  return () => mo.disconnect();
}
