// Keyboard inspector: key, code, keyCode, location, modifiers, event log and a visual keyboard.
import type { ToolMount } from '../types';
import { h, stack, panel, checkbox, setChildren, button, table, copyText, toast } from '../../lib/ui';
import { ensureStyles, injectStyle } from './_dev';

type K = [code: string, label: string, width?: number];
const ROWS: K[][] = [
  [['Escape', 'Esc'], ['gap', '', 0.5], ['F1', 'F1'], ['F2', 'F2'], ['F3', 'F3'], ['F4', 'F4'], ['gap', '', 0.5], ['F5', 'F5'], ['F6', 'F6'], ['F7', 'F7'], ['F8', 'F8'], ['gap', '', 0.5], ['F9', 'F9'], ['F10', 'F10'], ['F11', 'F11'], ['F12', 'F12']],
  [['Backquote', '`'], ['Digit1', '1'], ['Digit2', '2'], ['Digit3', '3'], ['Digit4', '4'], ['Digit5', '5'], ['Digit6', '6'], ['Digit7', '7'], ['Digit8', '8'], ['Digit9', '9'], ['Digit0', '0'], ['Minus', '-'], ['Equal', '='], ['Backspace', '⌫ Backspace', 2]],
  [['Tab', 'Tab', 1.5], ['KeyQ', 'Q'], ['KeyW', 'W'], ['KeyE', 'E'], ['KeyR', 'R'], ['KeyT', 'T'], ['KeyY', 'Y'], ['KeyU', 'U'], ['KeyI', 'I'], ['KeyO', 'O'], ['KeyP', 'P'], ['BracketLeft', '['], ['BracketRight', ']'], ['Backslash', '\\', 1.5]],
  [['CapsLock', 'Caps', 1.75], ['KeyA', 'A'], ['KeyS', 'S'], ['KeyD', 'D'], ['KeyF', 'F'], ['KeyG', 'G'], ['KeyH', 'H'], ['KeyJ', 'J'], ['KeyK', 'K'], ['KeyL', 'L'], ['Semicolon', ';'], ['Quote', "'"], ['Enter', 'Enter ↵', 2.25]],
  [['ShiftLeft', 'Shift', 2.25], ['KeyZ', 'Z'], ['KeyX', 'X'], ['KeyC', 'C'], ['KeyV', 'V'], ['KeyB', 'B'], ['KeyN', 'N'], ['KeyM', 'M'], ['Comma', ','], ['Period', '.'], ['Slash', '/'], ['ShiftRight', 'Shift', 2.75]],
  [['ControlLeft', 'Ctrl', 1.25], ['MetaLeft', 'Meta', 1.25], ['AltLeft', 'Alt', 1.25], ['Space', '', 6.25], ['AltRight', 'Alt', 1.25], ['MetaRight', 'Meta', 1.25], ['ContextMenu', 'Menu', 1.25], ['ControlRight', 'Ctrl', 1.25]],
];
const NAV: K[][] = [
  [['Insert', 'Ins'], ['Home', 'Home'], ['PageUp', 'PgUp']],
  [['Delete', 'Del'], ['End', 'End'], ['PageDown', 'PgDn']],
  [['gap', ''], ['gap', ''], ['gap', '']],
  [['gap', ''], ['ArrowUp', '↑'], ['gap', '']],
  [['ArrowLeft', '←'], ['ArrowDown', '↓'], ['ArrowRight', '→']],
];
const NUMPAD: K[][] = [
  [['NumLock', 'Num'], ['NumpadDivide', '/'], ['NumpadMultiply', '*'], ['NumpadSubtract', '-']],
  [['Numpad7', '7'], ['Numpad8', '8'], ['Numpad9', '9'], ['NumpadAdd', '+']],
  [['Numpad4', '4'], ['Numpad5', '5'], ['Numpad6', '6']],
  [['Numpad1', '1'], ['Numpad2', '2'], ['Numpad3', '3'], ['NumpadEnter', '↵']],
  [['Numpad0', '0', 2], ['NumpadDecimal', '.']],
];
const LOCATION = ['Standard', 'Left', 'Right', 'Numpad'];

const mount: ToolMount = (root, ctx) => {
  ensureStyles();
  injectStyle(
    'dv-kb',
    `.dv-kb-wrap{overflow-x:auto;padding-bottom:4px}
.dv-kb{display:flex;gap:18px;--u:clamp(26px,3.4vw,44px);width:max-content}
.dv-kb-main,.dv-kb-nav{display:flex;flex-direction:column;gap:5px}
.dv-kb-row{display:flex;gap:5px}
.dv-key{height:var(--u);border:1px solid var(--border-strong);border-bottom-width:3px;border-radius:7px;background:var(--surface);display:flex;align-items:center;justify-content:center;font-size:12px;color:var(--text-2);-webkit-user-select:none;user-select:none;transition:background .08s,transform .08s;box-sizing:border-box;white-space:nowrap;overflow:hidden}
.dv-key.gap{border:0;background:transparent}
.dv-key.seen{background:var(--accent-soft);color:var(--accent);border-color:color-mix(in srgb,var(--accent) 40%,var(--border))}
.dv-key.down{background:var(--accent);color:var(--accent-ink);transform:translateY(2px);border-bottom-width:1px}
.dv-kb-big{display:flex;align-items:center;gap:20px;flex-wrap:wrap}
.dv-kb-key{font-family:var(--mono);font-size:clamp(36px,7vw,64px);font-weight:700;min-width:120px;text-align:center;padding:8px 18px;border:2px solid var(--border-strong);border-bottom-width:6px;border-radius:16px;background:var(--surface)}
.dv-mods{display:flex;gap:6px;flex-wrap:wrap}
.dv-mods span{padding:3px 10px;border-radius:999px;border:1px solid var(--border);font-size:12.5px;color:var(--text-3)}
.dv-mods span.on{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}`,
  );
  const keyEls = new Map<string, HTMLElement>();
  const seen = new Set<string>();
  const mk = (rows: K[][]) =>
    rows.map((r) =>
      h('div', { class: 'dv-kb-row' }, r.map(([code, label, w]) => {
        const el = h('div', { class: 'dv-key' + (code === 'gap' ? ' gap' : ''), style: `width:calc(var(--u) * ${w ?? 1} + ${((w ?? 1) - 1) * 5}px)` }, label);
        if (code !== 'gap') keyEls.set(code, el);
        return el;
      })),
    );
  const kb = h('div', { class: 'dv-kb' }, h('div', { class: 'dv-kb-main' }, mk(ROWS)), h('div', { class: 'dv-kb-nav' }, mk(NAV)), h('div', { class: 'dv-kb-nav' }, mk(NUMPAD)));
  const bigKey = h('div', { class: 'dv-kb-key' }, '?');
  const info = h('div', { class: 'tk-col', style: 'gap:8px;flex:1;min-width:260px' });
  const mods = h('div', { class: 'dv-mods' });
  const logBox = h('div');
  const counter = h('span', { class: 'tk-hint' }, 'Press any key…');
  const prevent = checkbox('Block browser shortcuts while testing (Tab, F5, Ctrl+S…)', { checked: true });
  const logKeyup = checkbox('Log keyup events', { checked: false });
  const log: KeyboardEvent[] = [];
  let lastEvent: KeyboardEvent | null = null;

  function modState(e: KeyboardEvent) {
    const list: [string, boolean][] = [
      ['Ctrl', e.ctrlKey],
      ['Shift', e.shiftKey],
      ['Alt', e.altKey],
      ['Meta', e.metaKey],
      ['Caps Lock', e.getModifierState?.('CapsLock') ?? false],
      ['Num Lock', e.getModifierState?.('NumLock') ?? false],
      ['AltGr', e.getModifierState?.('AltGraph') ?? false],
    ];
    setChildren(mods, list.map(([n, on]) => h('span', { class: on ? 'on' : '' }, n)));
  }

  function show(e: KeyboardEvent) {
    lastEvent = e;
    bigKey.textContent = e.key === ' ' ? 'Space' : e.key.length > 12 ? e.key.slice(0, 12) + '…' : e.key;
    const rows: [string, string][] = [
      ['event.key', JSON.stringify(e.key)],
      ['event.code', e.code || '(empty)'],
      ['event.keyCode / which', `${e.keyCode} / ${e.which}`],
      ['event.location', `${e.location} (${LOCATION[e.location] ?? '?'})`],
      ['event.repeat', String(e.repeat)],
      ['event.isComposing', String(e.isComposing)],
    ];
    setChildren(info, ...rows.map(([k, v]) => h('div', { class: 'dv-kvrow', style: 'grid-template-columns:170px 1fr auto' }, h('div', { class: 'k' }, k), h('div', { class: 'v' }, v), button('', { size: 'sm', variant: 'ghost', icon: 'copy', title: 'Copy', onClick: async () => { await copyText(v); toast('Copied'); } }))));
    modState(e);
  }

  function renderLog() {
    setChildren(
      logBox,
      log.length
        ? table(['Event', 'key', 'code', 'keyCode', 'Location', 'Modifiers'], log.map((e) => [e.type, h('code', null, JSON.stringify(e.key)), h('code', null, e.code), e.keyCode, LOCATION[e.location] ?? String(e.location), [e.ctrlKey && 'Ctrl', e.shiftKey && 'Shift', e.altKey && 'Alt', e.metaKey && 'Meta'].filter(Boolean).join('+') || '—']))
        : h('div', { class: 'tk-hint' }, 'Key events appear here.'),
    );
  }

  const onDown = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable) && t.closest('#tool-root') === null) return;
    if (prevent.input.checked && !(e.ctrlKey && ['KeyW', 'KeyT', 'KeyN'].includes(e.code))) e.preventDefault();
    keyEls.get(e.code)?.classList.add('down', 'seen');
    if (e.code) seen.add(e.code);
    counter.textContent = `${seen.size} different key${seen.size === 1 ? '' : 's'} pressed`;
    show(e);
    log.unshift(e);
    if (log.length > 50) log.pop();
    renderLog();
  };
  const onUp = (e: KeyboardEvent) => {
    if (prevent.input.checked) e.preventDefault();
    keyEls.get(e.code)?.classList.remove('down');
    if (e.key === 'CapsLock' || e.key === 'NumLock' || e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') modState(e);
    if (logKeyup.input.checked) {
      log.unshift(e);
      if (log.length > 50) log.pop();
      renderLog();
    }
  };
  const onBlur = () => keyEls.forEach((el) => el.classList.remove('down'));
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  window.addEventListener('blur', onBlur);
  ctx.signal.addEventListener('abort', () => {
    window.removeEventListener('keydown', onDown);
    window.removeEventListener('keyup', onUp);
    window.removeEventListener('blur', onBlur);
  });

  root.append(
    stack(
      panel(
        { title: 'Last key', actions: [counter] },
        h('div', { class: 'dv-kb-big' }, bigKey, info),
        h('div', { style: 'margin-top:12px' }, mods),
      ),
      panel(
        { title: 'Keyboard', actions: [button('Reset', { size: 'sm', variant: 'ghost', icon: 'rotate-ccw', onClick: () => { seen.clear(); keyEls.forEach((el) => el.classList.remove('seen', 'down')); log.length = 0; renderLog(); counter.textContent = 'Press any key…'; } })] },
        h('div', { class: 'dv-kb-wrap' }, kb),
        h('div', { class: 'dv-flex', style: 'margin-top:12px;gap:18px' }, prevent, logKeyup),
        h('p', { class: 'tk-hint', style: 'margin:8px 0 0' }, 'Keys you have pressed turn purple, so you can check every key works. Layout shown is US QWERTY; event.code always reports the physical key position.'),
      ),
      panel('Event log (latest first)', logBox),
    ),
  );
  modState(new KeyboardEvent('keydown'));
  renderLog();
  void lastEvent;
};

export default mount;
