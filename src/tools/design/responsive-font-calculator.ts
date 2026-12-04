import { calcTool } from '../../lib/factories';
import { h } from '../../lib/ui';
import { codePanel, n3 } from './_css';
import { fluid } from './_fluid';

export default calcTool({
  fields: [
    { key: 'selector', label: 'CSS selector', type: 'text', default: 'h1' },
    { key: 'mobile', label: 'Mobile font size (px)', type: 'number', default: 28, min: 1 },
    { key: 'tablet', label: 'Tablet font size (px)', type: 'number', default: 36, min: 1 },
    { key: 'desktop', label: 'Desktop font size (px)', type: 'number', default: 48, min: 1 },
    { key: 'bpTablet', label: 'Tablet breakpoint (px)', type: 'number', default: 768, min: 1 },
    { key: 'bpDesktop', label: 'Desktop breakpoint (px)', type: 'number', default: 1280, min: 1 },
    { key: 'unit', label: 'Unit', type: 'segmented', options: ['rem', 'px'], default: 'rem' },
    { key: 'root', label: 'Root font size (px)', type: 'number', default: 16, min: 1 },
    { key: 'container', label: 'Desktop text column width (px)', type: 'number', default: 720, min: 100, hint: 'Used to estimate characters per line' },
  ],
  compute: (v) => {
    const nums = [v.mobile, v.tablet, v.desktop, v.bpTablet, v.bpDesktop, v.root, v.container];
    if (nums.some((x) => !Number.isFinite(x) || x <= 0)) return { error: 'Fill in all fields with positive numbers.' };
    if (v.bpDesktop <= v.bpTablet) return { error: 'The desktop breakpoint must be larger than the tablet breakpoint.' };
    const sel = String(v.selector || 'h1').replace(/[{}<>]/g, '').trim() || 'h1';
    const u = (px: number) => (v.unit === 'rem' ? `${n3(px / v.root, 4)}rem` : `${n3(px, 2)}px`);
    const lh = (px: number) => n3(Math.max(1.1, Math.min(1.6, 1.6 - (px - 16) * 0.0125)), 2);
    const mq = `${sel} {\n  font-size: ${u(v.mobile)};\n  line-height: ${lh(v.mobile)};\n}\n\n@media (min-width: ${v.bpTablet}px) {\n  ${sel} {\n    font-size: ${u(v.tablet)};\n    line-height: ${lh(v.tablet)};\n  }\n}\n\n@media (min-width: ${v.bpDesktop}px) {\n  ${sel} {\n    font-size: ${u(v.desktop)};\n    line-height: ${lh(v.desktop)};\n  }\n}`;
    const f = fluid({ minSize: v.mobile, maxSize: v.desktop, minVw: 375, maxVw: v.bpDesktop, unit: v.unit, root: v.root });
    const fl = `${sel} {\n  font-size: ${f.css};\n  line-height: ${lh((v.mobile + v.desktop) / 2)};\n}`;
    const cplMobile = (375 - 32) / (v.mobile * 0.5);
    const cplDesk = v.container / (v.desktop * 0.5);
    const judge = (c: number) => (c < 25 ? 'very short lines' : c < 45 ? 'short (fine for headings)' : c <= 75 ? 'comfortable' : 'long (hard to read for body text)');
    const code = codePanel('CSS');
    code.update([
      { label: 'Media queries', code: mq, filename: 'responsive-font.css' },
      { label: 'Fluid clamp()', code: fl, filename: 'fluid-font.css' },
    ]);
    return {
      results: [
        { label: 'Mobile', value: `${n3(v.mobile)}px`, hint: u(v.mobile) },
        { label: 'Tablet', value: `${n3(v.tablet)}px`, hint: u(v.tablet) },
        { label: 'Desktop', value: `${n3(v.desktop)}px`, hint: u(v.desktop) },
        { label: 'Chars per line (mobile)', value: `≈ ${Math.round(cplMobile)}`, hint: judge(cplMobile) },
        { label: 'Chars per line (desktop)', value: `≈ ${Math.round(cplDesk)}`, hint: judge(cplDesk) },
        { label: 'Desktop / mobile ratio', value: `${n3(v.desktop / v.mobile, 2)}×` },
      ],
      note: 'Line length assumes an average character width of 0.5em. 45–75 characters per line is the classic comfortable range for body text. Line heights are suggestions: larger text needs less line height.',
      element: h('div', null, code.el),
    };
  },
});
