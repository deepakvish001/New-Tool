import type { ToolMount } from '../types';
import { h, panel, stack, sideLayout, setChildren, button } from '../../lib/ui';
import { renderOptions, type OptionValues } from '../../lib/options';
import { ensureStyles, codePanel } from './_css';

const HUES = [262, 330, 190, 30, 140, 210, 0, 290, 90, 170, 50, 240];
interface Item {
  grow: number;
  shrink: number;
  basis: string;
  alignSelf: string;
  order: number;
}
const newItem = (): Item => ({ grow: 0, shrink: 1, basis: 'auto', alignSelf: 'auto', order: 0 });

const mount: ToolMount = (root) => {
  ensureStyles({
    id: 'flexbox',
    css: `.fx-stage{border-radius:var(--radius);border:2px dashed var(--border-strong);background:var(--surface-2);padding:12px;overflow:auto;transition:all .15s}
.fx-item{display:grid;place-items:center;min-width:56px;min-height:44px;padding:10px 14px;border-radius:10px;font-weight:800;color:#fff;cursor:pointer;border:3px solid transparent;transition:all .15s;font-size:1.05rem;-webkit-user-select:none;user-select:none}
.fx-item[aria-selected=true]{border-color:var(--text);box-shadow:0 0 0 3px var(--surface),0 0 0 5px var(--text)}`,
  });
  let items: Item[] = Array.from({ length: 5 }, newItem);
  let sel = 0;
  const container = renderOptions(
    [
      { key: 'direction', label: 'flex-direction', type: 'select', options: ['row', 'row-reverse', 'column', 'column-reverse'], default: 'row' },
      { key: 'wrap', label: 'flex-wrap', type: 'select', options: ['nowrap', 'wrap', 'wrap-reverse'], default: 'nowrap' },
      { key: 'justify', label: 'justify-content', type: 'select', options: ['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly'], default: 'flex-start' },
      { key: 'alignItems', label: 'align-items', type: 'select', options: ['stretch', 'flex-start', 'center', 'flex-end', 'baseline'], default: 'stretch' },
      { key: 'alignContent', label: 'align-content', type: 'select', options: ['normal', 'flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'stretch'], default: 'normal', showIf: (v) => v.wrap !== 'nowrap' },
      { key: 'gap', label: 'gap', type: 'range', min: 0, max: 48, default: 12, unit: 'px' },
      { key: 'height', label: 'Container height', type: 'range', min: 120, max: 520, default: 280, unit: 'px' },
    ],
    () => render(),
    { stack: true },
  );
  const itemBox = h('div');
  const stageEl = h('div', { class: 'fx-stage' });
  const code = codePanel('Code');
  const countLbl = h('span', { style: 'min-width:24px;text-align:center;font-weight:700' });
  const minus = button('', { icon: 'minus', title: 'Remove item', onClick: () => setCount(items.length - 1) });
  const plus = button('', { icon: 'plus', title: 'Add item', onClick: () => setCount(items.length + 1) });
  function setCount(n: number) {
    n = Math.max(1, Math.min(12, n));
    while (items.length < n) items.push(newItem());
    items.length = n;
    sel = Math.min(sel, n - 1);
    renderItemForm();
    render();
  }
  function renderItemForm() {
    const it = items[sel];
    const f = renderOptions(
      [
        { key: 'grow', label: 'flex-grow', type: 'range', min: 0, max: 5, default: it.grow },
        { key: 'shrink', label: 'flex-shrink', type: 'range', min: 0, max: 5, default: it.shrink },
        { key: 'basis', label: 'flex-basis', type: 'select', options: ['auto', '0', '80px', '120px', '200px', '25%', '33.333%', '50%', '100%'], default: it.basis },
        { key: 'alignSelf', label: 'align-self', type: 'select', options: ['auto', 'flex-start', 'center', 'flex-end', 'stretch', 'baseline'], default: it.alignSelf },
        { key: 'order', label: 'order', type: 'range', min: -5, max: 5, default: it.order },
      ],
      (v: OptionValues) => {
        Object.assign(items[sel], v);
        render();
      },
      { stack: true },
    );
    setChildren(itemBox, h('div', { class: 'tk-hint', style: 'margin-bottom:8px' }, `Editing item ${sel + 1}. Click an item in the preview to select it.`), f.el, h('div', { class: 'tk-row', style: 'margin-top:10px' }, button('Reset item', { size: 'sm', variant: 'ghost', icon: 'rotate-ccw', onClick: () => ((items[sel] = newItem()), renderItemForm(), render()) })));
  }
  const itemCss = (it: Item) => {
    const r: string[] = [];
    if (it.grow !== 0 || it.shrink !== 1 || it.basis !== 'auto') r.push(`flex: ${it.grow} ${it.shrink} ${it.basis};`);
    if (it.alignSelf !== 'auto') r.push(`align-self: ${it.alignSelf};`);
    if (it.order !== 0) r.push(`order: ${it.order};`);
    return r;
  };
  function render() {
    const v = container.values;
    countLbl.textContent = String(items.length);
    minus.disabled = items.length <= 1;
    plus.disabled = items.length >= 12;
    Object.assign(stageEl.style, {
      display: 'flex',
      flexDirection: v.direction,
      flexWrap: v.wrap,
      justifyContent: v.justify,
      alignItems: v.alignItems,
      alignContent: v.wrap === 'nowrap' ? 'normal' : v.alignContent,
      gap: v.gap + 'px',
      height: v.height + 'px',
    });
    setChildren(
      stageEl,
      items.map((it, i) => {
        const el = h('div', {
          class: 'fx-item',
          'aria-selected': String(i === sel),
          role: 'button',
          tabindex: 0,
          style: {
            background: `oklch(0.62 0.17 ${HUES[i % HUES.length]})`,
            flex: `${it.grow} ${it.shrink} ${it.basis}`,
            alignSelf: it.alignSelf,
            order: String(it.order),
            fontSize: i % 3 === 1 ? '1.5rem' : '1.05rem',
            minHeight: v.alignItems === 'stretch' ? '44px' : `${44 + ((i * 23) % 50)}px`,
          },
          onClick: () => {
            sel = i;
            renderItemForm();
            render();
          },
        }, String(i + 1));
        return el;
      }),
    );
    const cont = [
      'display: flex;',
      v.direction !== 'row' ? `flex-direction: ${v.direction};` : '',
      v.wrap !== 'nowrap' ? `flex-wrap: ${v.wrap};` : '',
      v.justify !== 'flex-start' ? `justify-content: ${v.justify};` : '',
      v.alignItems !== 'stretch' ? `align-items: ${v.alignItems};` : '',
      v.wrap !== 'nowrap' && v.alignContent !== 'normal' ? `align-content: ${v.alignContent};` : '',
      v.gap ? `gap: ${v.gap}px;` : '',
    ].filter(Boolean);
    let css = `.container {\n${cont.map((r) => '  ' + r).join('\n')}\n}`;
    items.forEach((it, i) => {
      const r = itemCss(it);
      if (r.length) css += `\n\n.item-${i + 1} {\n${r.map((x) => '  ' + x).join('\n')}\n}`;
    });
    const htmlCode = `<div class="container">\n${items.map((_, i) => `  <div class="item item-${i + 1}">${i + 1}</div>`).join('\n')}\n</div>`;
    code.update([
      { label: 'CSS', code: css, filename: 'flexbox.css' },
      { label: 'HTML', code: htmlCode, filename: 'flexbox.html' },
    ]);
  }
  root.append(
    stack(
      sideLayout(
        h('div', { class: 'tk-col' }, panel({ title: 'Container', actions: [h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, minus, countLbl, plus)] }, container.el), panel('Selected item', itemBox)),
        h('div', { class: 'tk-col' }, panel('Preview', stageEl), code.el),
      ),
    ),
  );
  renderItemForm();
  render();
};

export default mount;
