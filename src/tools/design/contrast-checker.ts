import type { ToolMount } from '../types';
import { h, panel, stack, button, setChildren, badge, input, field, persisted, grid2 } from '../../lib/ui';
import { ensureStyles } from './_css';
import { colorField } from './_color-ui';
import { parseColor, toHex, contrastRatio, apcaContrast, toOklch, fromOklch, over, type RGBA } from './_color';

const CSS = `
.cc-top{display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:end}
.cc-top .tk-btn{margin-bottom:0}
@media (max-width:640px){.cc-top{grid-template-columns:1fr}}
.cc-score{display:flex;align-items:center;gap:18px;flex-wrap:wrap}
.cc-ratio{font-size:3rem;font-weight:800;letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums}
.cc-ratio small{font-size:1.2rem;font-weight:700;color:var(--text-3)}
.cc-verdict{font-weight:700;font-size:1.05rem}
.cc-checks{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px}
.cc-check{border:1px solid var(--border);border-radius:12px;padding:10px 12px;background:var(--surface-2);display:flex;flex-direction:column;gap:6px}
.cc-check b{font-size:.82rem;color:var(--text-2)}
.cc-check span{font-size:.74rem;color:var(--text-3)}
.cc-prev{border-radius:var(--radius-lg);padding:26px 28px;border:1px solid var(--border);display:flex;flex-direction:column;gap:12px}
.cc-prev h3{margin:0;font-size:1.75rem;line-height:1.2;font-weight:750}
.cc-prev p{margin:0;font-size:1rem;line-height:1.6}
.cc-prev small{font-size:.78rem}
.cc-prev .cc-btn{align-self:flex-start;border-radius:10px;padding:10px 18px;font-weight:700;border:2px solid currentColor;background:transparent;color:inherit;font:inherit;font-weight:700}
.cc-sugg{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
.cc-s{border:1px solid var(--border);border-radius:12px;overflow:hidden;background:var(--surface)}
.cc-s .cc-s-prev{padding:14px;font-weight:700;font-size:1.05rem}
.cc-s .cc-s-info{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;font-size:.78rem}
.cc-s code{font-family:var(--mono);font-size:.78rem}
`;

/** Move one color's OKLCH lightness until the pair reaches the target ratio. */
function adjust(fixed: RGBA, adj: RGBA, target: number, adjIsText: boolean): RGBA | null {
  const [L, C, hh] = toOklch(adj);
  // Work with 8-bit colors so the suggested HEX code really passes.
  const at = (l: number): RGBA => {
    const c = fromOklch(Math.min(1, Math.max(0, l)), C, hh);
    if (C < 0.002) {
      const v = Math.round((c.r + c.g + c.b) / 3);
      return { r: v, g: v, b: v, a: adj.a };
    }
    return { r: Math.round(c.r), g: Math.round(c.g), b: Math.round(c.b), a: adj.a };
  };
  const ratioOf = (c: RGBA) => Math.floor((adjIsText ? contrastRatio(c, fixed) : contrastRatio(fixed, { ...c, a: 1 })) * 100) / 100;
  let best: RGBA | null = null;
  let bestD = Infinity;
  for (const end of [0, 1]) {
    if (ratioOf(at(end)) < target) continue;
    let lo = L;
    let hi = end;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (ratioOf(at(mid)) >= target) hi = mid;
      else lo = mid;
    }
    const dir = end === 0 ? -1 : 1;
    let l = hi;
    let c = at(l);
    for (let k = 0; k < 200 && ratioOf(c) < target; k++) c = at((l += dir * 0.001));
    if (ratioOf(c) < target) continue;
    const d = Math.abs(l - L);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}

const mount: ToolMount = (root) => {
  ensureStyles({ id: 'contrast', css: CSS });
  const saved = persisted<{ fg: string; bg: string }>('contrast:last', { fg: '#6d5efc', bg: '#ffffff' });
  let fg: RGBA = parseColor(saved.get().fg) ?? parseColor('#6d5efc')!;
  let bg: RGBA = parseColor(saved.get().bg) ?? parseColor('#ffffff')!;
  const fgField = colorField({ value: saved.get().fg, onInput: (c) => ((fg = c), update()) });
  const bgField = colorField({ value: saved.get().bg, onInput: (c) => ((bg = { ...c, a: 1 }), update()) });
  const swap = button('', {
    icon: 'arrow-left-right',
    title: 'Swap colors',
    onClick: () => {
      const a = fg;
      fg = { ...bg };
      bg = { ...a, a: 1 };
      fgField.set(toHex(fg));
      bgField.set(toHex(bg));
      update();
    },
  });
  const sample = input({ value: 'The quick brown fox jumps over the lazy dog', placeholder: 'Preview text' });
  sample.addEventListener('input', () => update());

  const score = h('div', { class: 'cc-score' });
  const checks = h('div', { class: 'cc-checks' });
  const preview = h('div', { class: 'cc-prev' });
  const sugg = h('div', { class: 'tk-col' });

  function check(label: string, need: number, ratio: number, note: string) {
    const pass = ratio >= need;
    return h('div', { class: 'cc-check' }, h('b', null, label), h('div', { class: 'tk-row' }, badge(pass ? 'Pass' : 'Fail', pass ? 'ok' : 'bad'), h('span', null, `needs ${need}:1`)), h('span', null, note));
  }

  function update() {
    saved.set({ fg: toHex(fg), bg: toHex(bg) });
    const ratio = contrastRatio(fg, bg);
    const r2 = Math.floor(ratio * 100) / 100;
    const apca = apcaContrast(fg, bg);
    const verdict = ratio >= 7 ? ['Excellent', 'ok'] : ratio >= 4.5 ? ['Good', 'ok'] : ratio >= 3 ? ['Large text only', 'warn'] : ['Poor', 'bad'];
    setChildren(
      score,
      h('div', { class: 'cc-ratio' }, String(r2.toFixed(2)), h('small', null, ' : 1')),
      h(
        'div',
        { class: 'tk-col', style: 'gap:4px' },
        h('div', { class: 'cc-verdict' }, badge(verdict[0], verdict[1] as 'ok')),
        h('div', { class: 'tk-hint' }, `APCA lightness contrast: Lc ${apca.toFixed(1)} (${Math.abs(apca) >= 75 ? 'fine for body text' : Math.abs(apca) >= 60 ? 'fine for large or bold text' : Math.abs(apca) >= 45 ? 'headlines only' : 'too low for text'})`),
        fg.a < 1 ? h('div', { class: 'tk-hint' }, `Text is ${Math.round(fg.a * 100)}% opaque; blended result: ${toHex(over(fg, bg))}`) : null,
      ),
    );
    setChildren(
      checks,
      check('Normal text · AA', 4.5, r2, 'Body text under 24px'),
      check('Normal text · AAA', 7, r2, 'Enhanced contrast'),
      check('Large text · AA', 3, r2, '24px+, or 18.66px+ bold'),
      check('Large text · AAA', 4.5, r2, 'Enhanced, large text'),
      check('UI & graphics · AA', 3, r2, 'Icons, borders, inputs'),
    );
    const fgCss = toHex(fg);
    const bgCss = toHex(bg);
    preview.style.background = bgCss;
    preview.style.color = fgCss;
    setChildren(
      preview,
      h('h3', null, sample.value || 'Heading text'),
      h('p', null, 'This paragraph shows how body text reads with these colors. Good contrast helps everyone, including people with low vision and anyone reading on a phone in bright sunlight.'),
      h('small', null, 'Small print at 12–13px is the hardest to read.'),
      h('button', { type: 'button', class: 'cc-btn', tabindex: -1 }, 'Button label'),
    );

    // Suggestions
    const parts: HTMLElement[] = [];
    if (r2 < 7) {
      const targets: [string, number][] = r2 < 4.5 ? [['AA', 4.5], ['AAA', 7]] : [['AAA', 7]];
      for (const [lvl, t] of targets) {
        const nf = adjust(bg, fg, t, true);
        const nb = adjust(fg.a < 1 ? over(fg, bg) : fg, bg, t, false);
        if (nf) parts.push(suggestion(`Text color for ${lvl}`, nf, bg, () => ((fg = nf), fgField.set(toHex(nf)), update())));
        if (nb) parts.push(suggestion(`Background for ${lvl}`, fg, nb, () => ((bg = nb), bgField.set(toHex(nb)), update())));
      }
    }
    setChildren(
      sugg,
      parts.length
        ? [h('div', { class: 'tk-hint' }, 'Closest colors that pass, keeping the same hue. Click “Use” to apply.'), h('div', { class: 'cc-sugg' }, parts)]
        : h('div', { class: 'tk-notice success' }, 'This pair already passes WCAG AAA for all text sizes.'),
    );
  }

  function suggestion(title: string, f: RGBA, b: RGBA, use: () => void) {
    const ratio = Math.floor(contrastRatio(f, b) * 100) / 100;
    return h(
      'div',
      { class: 'cc-s' },
      h('div', { class: 'cc-s-prev', style: { background: toHex(b), color: toHex(f) } }, title),
      h('div', { class: 'cc-s-info' }, h('code', null, `${toHex(f)} on ${toHex(b)}`), h('span', null, `${ratio.toFixed(2)}:1`), button('Use', { size: 'sm', onClick: use })),
    );
  }

  root.append(
    stack(
      panel(null, h('div', { class: 'cc-top' }, field('Text color', fgField.el), swap, field('Background color', bgField.el))),
      grid2(panel('Contrast ratio', score, h('div', { style: 'margin-top:14px' }, checks)), panel({ title: 'Live preview' }, preview, h('div', { style: 'margin-top:10px' }, field('Heading text', sample)))),
      panel('Suggestions', sugg),
    ),
  );
  update();
};

export default mount;
