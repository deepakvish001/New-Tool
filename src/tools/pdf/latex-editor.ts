/** LaTeX maths editor with live KaTeX preview; export PDF, PNG or HTML (MathML). */
import type { ToolMount } from '../types';
import { h, stack, panel, button, setChildren, textarea, select, segmented, checkbox, busy, debounce, notice, copyText, toast, downloadBlob, downloadText, colorInput, range, escapeHtml } from '../../lib/ui';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { group, injectCss } from './_ui';

const TEMPLATES: { label: string; mode: 'eq' | 'doc'; src: string }[] = [
  { label: 'Quadratic formula', mode: 'eq', src: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}' },
  { label: 'Euler identity', mode: 'eq', src: 'e^{i\\pi} + 1 = 0' },
  { label: 'Integral', mode: 'eq', src: '\\int_{-\\infty}^{\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}' },
  { label: 'Sum', mode: 'eq', src: '\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}' },
  { label: 'Limit / derivative', mode: 'eq', src: "f'(x) = \\lim_{h \\to 0} \\frac{f(x+h) - f(x)}{h}" },
  { label: 'Matrix', mode: 'eq', src: 'A = \\begin{pmatrix} a_{11} & a_{12} & a_{13} \\\\ a_{21} & a_{22} & a_{23} \\\\ a_{31} & a_{32} & a_{33} \\end{pmatrix}' },
  { label: 'System of equations', mode: 'eq', src: '\\begin{cases} 2x + 3y = 7 \\\\ x - y = 1 \\end{cases}' },
  { label: 'Aligned derivation', mode: 'eq', src: '\\begin{aligned} (a+b)^2 &= (a+b)(a+b) \\\\ &= a^2 + 2ab + b^2 \\end{aligned}' },
  { label: 'Maxwell equations', mode: 'eq', src: '\\begin{aligned} \\nabla \\cdot \\mathbf{E} &= \\frac{\\rho}{\\varepsilon_0} \\\\ \\nabla \\cdot \\mathbf{B} &= 0 \\\\ \\nabla \\times \\mathbf{E} &= -\\frac{\\partial \\mathbf{B}}{\\partial t} \\\\ \\nabla \\times \\mathbf{B} &= \\mu_0 \\mathbf{J} + \\mu_0 \\varepsilon_0 \\frac{\\partial \\mathbf{E}}{\\partial t} \\end{aligned}' },
  { label: 'Normal distribution', mode: 'eq', src: 'f(x) = \\frac{1}{\\sigma\\sqrt{2\\pi}} \\, e^{-\\frac{1}{2}\\left(\\frac{x-\\mu}{\\sigma}\\right)^2}' },
  { label: 'Bayes theorem', mode: 'eq', src: 'P(A \\mid B) = \\frac{P(B \\mid A)\\,P(A)}{P(B)}' },
  {
    label: 'Short document',
    mode: 'doc',
    src: '\\section{Pythagorean theorem}\nIn a right triangle with legs $a$ and $b$ and hypotenuse $c$, \\textbf{the squares add up}:\n\n$$a^2 + b^2 = c^2$$\n\n\\subsection{Example}\nWith $a = 3$ and $b = 4$ we get $c = \\sqrt{9 + 16} = 5$.',
  },
];

const CSS = `
.pdfx-tex{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start}
@media (max-width:900px){.pdfx-tex{grid-template-columns:minmax(0,1fr)}}
.pdfx-tex .tk-textarea{min-height:300px}
.pdfx-tex-prev{background:#fff;color:#111;border:1px solid var(--border);border-radius:12px;min-height:300px;padding:28px;overflow:auto;display:flex;flex-direction:column;justify-content:center}
.pdfx-tex-prev.doc{display:block}
.pdfx-tex-out{display:inline-block;padding:8px 10px;max-width:100%}
.pdfx-tex-out.doc{display:block;font-family:Georgia,'Times New Roman',serif;line-height:1.6}
.pdfx-tex-out.doc h2{font-size:1.4em;margin:.6em 0 .4em}.pdfx-tex-out.doc h3{font-size:1.15em;margin:.6em 0 .3em}
.pdfx-tex-out.doc p{margin:0 0 .8em}
`;

/** Convert a tiny LaTeX-like document (sections, emphasis, $math$) into HTML. */
function docToHtml(src: string, output: 'html' | 'mathml'): string {
  const math = (tex: string, display: boolean) => katex.renderToString(tex, { displayMode: display, throwOnError: false, output });
  const inline = (t: string) => {
    let out = '';
    const re = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\$([^$\n]+?)\$|\\\(([\s\S]+?)\\\)/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(t))) {
      out += fmt(t.slice(last, m.index));
      out += m[1] || m[2] ? math(m[1] ?? m[2], true) : math(m[3] ?? m[4], false);
      last = re.lastIndex;
    }
    return out + fmt(t.slice(last));
  };
  const fmt = (s: string) =>
    escapeHtml(s)
      .replace(/\\textbf\{([^}]*)\}/g, '<b>$1</b>')
      .replace(/\\(?:textit|emph)\{([^}]*)\}/g, '<i>$1</i>')
      .replace(/\\underline\{([^}]*)\}/g, '<u>$1</u>')
      .replace(/\\\\/g, '<br>')
      .replace(/~/g, '&nbsp;');
  return src
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map((para) => {
      const p = para.trim();
      if (!p) return '';
      const sec = /^\\(sub)?section\*?\{([^}]*)\}\s*([\s\S]*)$/.exec(p);
      if (sec) return `<h${sec[1] ? 3 : 2}>${fmt(sec[2])}</h${sec[1] ? 3 : 2}>${sec[3] ? `<p>${inline(sec[3])}</p>` : ''}`;
      if (/^\$\$[\s\S]*\$\$$/.test(p) || /^\\\[[\s\S]*\\\]$/.test(p)) return inline(p);
      return `<p>${inline(p)}</p>`;
    })
    .join('\n');
}

const mount: ToolMount = (root) => {
  injectCss('pdfx-tex-css', CSS);
  let mode: 'eq' | 'doc' = 'eq';
  const ta = textarea({ rows: 14, mono: true, value: TEMPLATES[0].src, placeholder: 'Type LaTeX here, e.g. \\frac{a}{b}' });
  const out = h('div', { class: 'pdfx-tex-out' });
  const prev = h('div', { class: 'pdfx-tex-prev' }, out);
  const err = h('div');
  let size = 28;
  let col = '#111111';
  const modeSeg = segmented(
    [
      { value: 'eq', label: 'Equation' },
      { value: 'doc', label: 'Document (text + $maths$)' },
    ],
    { value: mode, onChange: (v) => ((mode = v as any), render()) },
  );
  const tpl = select([{ value: '', label: 'Insert a template…' }, ...TEMPLATES.map((t, i) => ({ value: String(i), label: t.label }))], {
    onChange: (v) => {
      if (!v) return;
      const t = TEMPLATES[Number(v)];
      mode = t.mode;
      modeSeg.value = t.mode;
      ta.value = t.src;
      tpl.value = '';
      render();
    },
  });
  const display = checkbox('Display style (large operators)', { checked: true, onChange: () => render() });
  const sizeR = range({ min: 12, max: 72, value: size, onInput: (v) => ((size = v), render()) });
  const colorI = colorInput({ value: col, onInput: (v) => ((col = v), render()) });
  const transparent = checkbox('Transparent PNG background');

  const render = debounce(() => {
    out.classList.toggle('doc', mode === 'doc');
    prev.classList.toggle('doc', mode === 'doc');
    display.hidden = mode === 'doc';
    out.style.fontSize = `${mode === 'doc' ? Math.max(12, size * 0.6) : size}px`;
    out.style.color = col;
    setChildren(err);
    try {
      if (mode === 'eq') {
        katex.render(ta.value || '\\;', out, { displayMode: display.input.checked, throwOnError: true, strict: false });
      } else out.innerHTML = docToHtml(ta.value, 'html');
    } catch (e: any) {
      setChildren(err, notice(String(e?.message ?? e).replace(/^KaTeX parse error: /, ''), 'error'));
      try {
        katex.render(ta.value, out, { displayMode: display.input.checked, throwOnError: false });
      } catch {
        /* keep last */
      }
    }
  }, 120);
  ta.addEventListener('input', render);

  async function capture(scale = 4, bg: string | null = '#ffffff') {
    await document.fonts.ready;
    const { default: html2canvas } = await import('html2canvas');
    return html2canvas(out, { scale, backgroundColor: bg, logging: false });
  }

  const pdfBtn = button('Download PDF', {
    variant: 'primary',
    icon: 'download',
    onClick: () =>
      busy(pdfBtn, async () => {
        try {
          const c = await capture(4);
          const { jsPDF } = await import('jspdf');
          const wPt = (c.width / 4) * 0.75;
          const hPt = (c.height / 4) * 0.75;
          const page = pageSel.value;
          let pdf;
          if (page === 'fit') {
            pdf = new jsPDF({ unit: 'pt', format: [wPt + 40, hPt + 40], orientation: wPt > hPt ? 'landscape' : 'portrait' });
            pdf.addImage(c.toDataURL('image/png'), 'PNG', 20, 20, wPt, hPt);
          } else {
            pdf = new jsPDF({ unit: 'pt', format: page.toLowerCase() as any });
            const W = pdf.internal.pageSize.getWidth();
            const s = Math.min(1, (W - 100) / wPt);
            pdf.addImage(c.toDataURL('image/png'), 'PNG', (W - wPt * s) / 2, 72, wPt * s, hPt * s);
          }
          pdf.setProperties({ title: 'LaTeX', subject: ta.value.slice(0, 200) });
          downloadBlob(pdf.output('blob'), 'equation.pdf');
        } catch (e: any) {
          toast(e?.message ?? String(e), 'error');
        }
      }),
  });
  const pngBtn = button('PNG', {
    icon: 'image',
    onClick: () =>
      busy(pngBtn, async () => {
        const c = await capture(4, transparent.input.checked ? null : '#ffffff');
        c.toBlob((b) => b && downloadBlob(b, 'equation.png'), 'image/png');
      }),
  });
  const htmlBtn = button('HTML', {
    icon: 'code-xml',
    title: 'Standalone HTML using MathML (no scripts or fonts needed)',
    onClick: () => {
      const body = mode === 'eq' ? katex.renderToString(ta.value, { displayMode: true, throwOnError: false, output: 'mathml' }) : docToHtml(ta.value, 'mathml');
      downloadText(`<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>LaTeX</title>\n<style>body{font-family:Georgia,'Times New Roman',serif;font-size:20px;line-height:1.6;max-width:46rem;margin:2rem auto;padding:0 1rem}math{font-size:1.15em}</style>\n</head>\n<body>\n${body}\n</body>\n</html>\n`, 'latex.html', 'text/html');
    },
  });
  const pageSel = select([{ value: 'fit', label: 'PDF: fit to content' }, { value: 'A4', label: 'PDF: A4 page' }, { value: 'Letter', label: 'PDF: Letter page' }], { value: 'fit', attrs: { 'aria-label': 'PDF page size', style: 'width:auto' } });

  root.append(
    stack(
      notice('Renders LaTeX maths with KaTeX. Full TeX documents (packages, \\documentclass, bibliographies) are not compiled; in Document mode you can mix text, \\section{…}, \\textbf{…} and $maths$.', 'info'),
      h('div', { class: 'tk-row between' }, modeSeg, tpl),
      h(
        'div',
        { class: 'pdfx-tex' },
        panel({ title: 'LaTeX', actions: [button('Copy', { size: 'sm', variant: 'ghost', icon: 'copy', onClick: () => (copyText(ta.value), toast('LaTeX copied')) })] }, ta, err),
        panel('Preview', prev),
      ),
      panel(
        'Style & export',
        h('div', { class: 'tk-row', style: 'gap:16px' }, display, group('Size', sizeR), group('Colour', colorI), transparent),
        h('div', { class: 'tk-row', style: 'margin-top:12px' }, pdfBtn, pageSel, pngBtn, htmlBtn, button('Copy MathML', { variant: 'ghost', onClick: () => (copyText(katex.renderToString(ta.value, { output: 'mathml', throwOnError: false, displayMode: true })), toast('MathML copied')) })),
      ),
    ),
  );
  render();
};

export default mount;
