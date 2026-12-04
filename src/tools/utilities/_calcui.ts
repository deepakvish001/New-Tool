/** Calculator UI shared by scientific-calculator and scientific-calculator-pro. */
import type { ToolMount } from '../types';
import { h, stack, panel, button, segmented, setChildren, toast, copyText, persisted, notice } from '../../lib/ui';
import { evaluate, formatResult, ExprError, type AngleMode } from './_expr';
import { injectStyle } from './_kit';

injectStyle(
  'calc',
  `
.ub-calc{display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}
.ub-calc.pro{grid-template-columns:minmax(0,1.6fr) minmax(260px,1fr)}
@media (max-width:900px){.ub-calc.pro{grid-template-columns:minmax(0,1fr)}}
.ub-screen{background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius);padding:12px 14px;display:flex;flex-direction:column;gap:4px}
.ub-screen input{all:unset;width:100%;font-family:var(--mono);font-size:1.25rem;color:var(--text);caret-color:var(--accent);overflow-x:auto;white-space:nowrap}
.ub-screen .ub-res{font-family:var(--mono);font-size:2.1rem;font-weight:700;text-align:right;color:var(--text);overflow-wrap:anywhere;min-height:2.6rem;letter-spacing:-.01em}
.ub-screen .ub-res.preview{color:var(--text-3);font-weight:600}
.ub-screen .ub-res.err{color:var(--danger);font-size:1rem;font-weight:600;min-height:0;padding:8px 0}
.ub-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
.ub-ind{font-size:.75rem;color:var(--text-3);font-family:var(--mono);display:flex;gap:10px}
.ub-ind b{color:var(--accent)}
.ub-keys{display:grid;gap:7px;grid-template-columns:repeat(var(--cols,7),minmax(0,1fr))}
.ub-key{height:48px;border-radius:11px;border:1px solid var(--border);background:var(--surface);color:var(--text);font:inherit;font-weight:600;font-size:1rem;cursor:pointer;transition:background .12s,transform .05s;padding:0 2px;white-space:nowrap;overflow:hidden}
.ub-key:hover{background:var(--surface-2)}
.ub-key:active{transform:scale(.97)}
.ub-key.num{background:var(--surface-2);font-size:1.12rem}
.ub-key.num:hover{background:var(--surface-3)}
.ub-key.fn{font-size:.88rem;color:var(--text-2)}
.ub-key.op{background:var(--accent-soft);color:var(--accent);font-size:1.2rem}
.ub-key.danger{color:var(--danger)}
.ub-key.eq{background:var(--accent);color:var(--accent-ink);border-color:var(--accent);font-size:1.25rem}
.ub-key.eq:hover{background:var(--accent-hover)}
.ub-key.on{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
.ub-key sup{font-size:.65em}
.ub-mem{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
.ub-mem .ub-key{height:34px;font-size:.8rem}
.ub-hist{display:flex;flex-direction:column;gap:2px;max-height:380px;overflow:auto}
.ub-hist button{all:unset;cursor:pointer;padding:8px 10px;border-radius:9px;display:flex;flex-direction:column;align-items:flex-end;gap:2px;font-family:var(--mono)}
.ub-hist button:hover{background:var(--surface-2)}
.ub-hist .e{font-size:.8rem;color:var(--text-3);overflow-wrap:anywhere;text-align:right}
.ub-hist .r{font-size:1.05rem;font-weight:700;color:var(--text)}
.ub-help{font-size:.8rem;color:var(--text-2);line-height:1.6}
.ub-help code{font-family:var(--mono);background:var(--surface-2);padding:1px 5px;border-radius:5px}
`,
);

interface Key {
  l: string; // label (may include <sup>)
  i: string; // insert text or command (":cmd")
  l2?: string;
  i2?: string;
  c?: string; // class
  span?: number;
  title?: string;
}

const PRO_KEYS: Key[] = [
  { l: '2nd', i: ':2nd', c: 'fn', title: 'Second functions (inverse trig, powers)' },
  { l: 'π', i: 'π', c: 'fn' },
  { l: 'e', i: 'e', c: 'fn' },
  { l: '(', i: '(', c: 'fn' },
  { l: ')', i: ')', c: 'fn' },
  { l: '⌫', i: ':back', c: 'fn', title: 'Backspace' },
  { l: 'AC', i: ':clear', c: 'fn danger', title: 'Clear (Esc)' },
  { l: 'sin', i: 'sin(', l2: 'sin⁻¹', i2: 'asin(', c: 'fn' },
  { l: 'cos', i: 'cos(', l2: 'cos⁻¹', i2: 'acos(', c: 'fn' },
  { l: 'tan', i: 'tan(', l2: 'tan⁻¹', i2: 'atan(', c: 'fn' },
  { l: '7', i: '7', c: 'num' },
  { l: '8', i: '8', c: 'num' },
  { l: '9', i: '9', c: 'num' },
  { l: '÷', i: '÷', c: 'op' },
  { l: 'ln', i: 'ln(', l2: 'eˣ', i2: 'e^', c: 'fn' },
  { l: 'log', i: 'log(', l2: '10ˣ', i2: '10^', c: 'fn' },
  { l: '√', i: '√(', l2: '∛', i2: 'cbrt(', c: 'fn' },
  { l: '4', i: '4', c: 'num' },
  { l: '5', i: '5', c: 'num' },
  { l: '6', i: '6', c: 'num' },
  { l: '×', i: '×', c: 'op' },
  { l: 'x²', i: '²', l2: 'x³', i2: '³', c: 'fn' },
  { l: 'xʸ', i: '^', l2: 'ʸ√x', i2: 'root(', c: 'fn', title: 'Power (2nd: root(x, n))' },
  { l: 'x!', i: '!', l2: 'nCr', i2: 'nCr(', c: 'fn' },
  { l: '1', i: '1', c: 'num' },
  { l: '2', i: '2', c: 'num' },
  { l: '3', i: '3', c: 'num' },
  { l: '−', i: '−', c: 'op' },
  { l: '1/x', i: ':inv', l2: 'nPr', i2: 'nPr(', c: 'fn' },
  { l: '|x|', i: 'abs(', l2: 'mod', i2: ' mod ', c: 'fn' },
  { l: '×10ˣ', i: '×10^', l2: 'rand', i2: 'rand()', c: 'fn', title: 'Scientific notation' },
  { l: '0', i: '0', c: 'num' },
  { l: '.', i: '.', c: 'num' },
  { l: '±', i: ':neg', c: 'num', title: 'Change sign' },
  { l: '+', i: '+', c: 'op' },
  { l: 'sinh', i: 'sinh(', l2: 'sinh⁻¹', i2: 'asinh(', c: 'fn' },
  { l: 'cosh', i: 'cosh(', l2: 'cosh⁻¹', i2: 'acosh(', c: 'fn' },
  { l: 'tanh', i: 'tanh(', l2: 'tanh⁻¹', i2: 'atanh(', c: 'fn' },
  { l: 'Ans', i: 'ans', c: 'fn', title: 'Last answer' },
  { l: ',', i: ',', c: 'fn', title: 'Argument separator' },
  { l: '%', i: '%', c: 'fn', title: 'Percent' },
  { l: '=', i: ':eq', c: 'eq', title: 'Evaluate (Enter)' },
];

const BASIC_KEYS: Key[] = [
  { l: 'sin', i: 'sin(', c: 'fn' },
  { l: 'cos', i: 'cos(', c: 'fn' },
  { l: 'tan', i: 'tan(', c: 'fn' },
  { l: '(', i: '(', c: 'fn' },
  { l: ')', i: ')', c: 'fn' },
  { l: 'ln', i: 'ln(', c: 'fn' },
  { l: 'log', i: 'log(', c: 'fn' },
  { l: '√', i: '√(', c: 'fn' },
  { l: 'x²', i: '²', c: 'fn' },
  { l: 'xʸ', i: '^', c: 'fn' },
  { l: 'π', i: 'π', c: 'fn' },
  { l: 'e', i: 'e', c: 'fn' },
  { l: 'x!', i: '!', c: 'fn' },
  { l: '%', i: '%', c: 'fn' },
  { l: 'AC', i: ':clear', c: 'fn danger' },
  { l: '7', i: '7', c: 'num' },
  { l: '8', i: '8', c: 'num' },
  { l: '9', i: '9', c: 'num' },
  { l: '⌫', i: ':back', c: 'fn' },
  { l: '÷', i: '÷', c: 'op' },
  { l: '4', i: '4', c: 'num' },
  { l: '5', i: '5', c: 'num' },
  { l: '6', i: '6', c: 'num' },
  { l: '±', i: ':neg', c: 'fn' },
  { l: '×', i: '×', c: 'op' },
  { l: '1', i: '1', c: 'num' },
  { l: '2', i: '2', c: 'num' },
  { l: '3', i: '3', c: 'num' },
  { l: 'Ans', i: 'ans', c: 'fn' },
  { l: '−', i: '−', c: 'op' },
  { l: '0', i: '0', c: 'num', span: 2 },
  { l: '.', i: '.', c: 'num' },
  { l: '=', i: ':eq', c: 'eq' },
  { l: '+', i: '+', c: 'op' },
];

type Hist = { e: string; r: string; v: number };

export function calculator(pro: boolean): ToolMount {
  return (root, ctx) => {
    const key = pro ? 'sci-pro' : 'sci-basic';
    const store = persisted<{ angle: AngleMode; hist: Hist[]; mem: number; vars: Record<string, number>; ans: number }>(key, {
      angle: 'deg',
      hist: [],
      mem: 0,
      vars: {},
      ans: 0,
    });
    const st = { ...store.get() };
    st.hist = Array.isArray(st.hist) ? st.hist.slice(0, 100) : [];
    st.vars = st.vars && typeof st.vars === 'object' ? st.vars : {};
    let second = false;
    let justEvaluated = false;
    let histIdx = -1;
    const save = () => store.set(st);

    const inp = h('input', {
      type: 'text',
      inputmode: 'text',
      autocomplete: 'off',
      spellcheck: false,
      'aria-label': 'Expression',
      placeholder: 'Type an expression, e.g. 2(3+4)^2 − sin(30)',
    });
    const res = h('div', { class: 'ub-res', 'aria-live': 'polite' }, '0');
    const ind = h('div', { class: 'ub-ind' });
    const angleSeg = segmented(
      [
        { value: 'deg', label: 'DEG' },
        { value: 'rad', label: 'RAD' },
        ...(pro ? [{ value: 'grad', label: 'GRAD' }] : []),
      ],
      {
        value: st.angle,
        onChange: (v) => {
          st.angle = v as AngleMode;
          save();
          preview();
          renderInd();
          inp.focus();
        },
      },
    );

    const vars = () => ({ ...st.vars, ans: st.ans, Ans: st.ans, m: st.mem, M: st.mem });

    function renderInd() {
      setChildren(
        ind,
        h('span', null, st.angle.toUpperCase()),
        second ? h('b', null, '2nd') : null,
        st.mem !== 0 ? h('span', null, 'M = ', h('b', null, formatResult(st.mem))) : null,
        h('span', null, 'Ans = ', formatResult(st.ans)),
      );
    }

    function preview() {
      const src = inp.value.trim();
      res.className = 'ub-res preview';
      if (!src) {
        res.textContent = justEvaluated ? res.textContent : '0';
        return;
      }
      try {
        const { value } = evaluate(src, { angle: st.angle, vars: vars() });
        res.textContent = '= ' + formatResult(value);
      } catch {
        res.textContent = '';
      }
    }

    function doEval() {
      const src = inp.value.trim();
      if (!src) return;
      try {
        const { value, assigned } = evaluate(src, { angle: st.angle, vars: vars() });
        if (assigned) {
          st.vars[assigned] = value;
          renderVars();
        }
        st.ans = value;
        const r = formatResult(value);
        st.hist.unshift({ e: src, r, v: value });
        st.hist = st.hist.slice(0, 100);
        save();
        res.className = 'ub-res';
        res.textContent = (assigned ? `${assigned} = ` : '') + r;
        justEvaluated = true;
        histIdx = -1;
        renderHist();
        renderInd();
        inp.select();
      } catch (e: any) {
        res.className = 'ub-res err';
        res.textContent = e instanceof ExprError ? e.message : 'Cannot calculate this';
      }
    }

    function insert(text: string) {
      const isOperator = /^[+−×÷^²³!%]/.test(text) || text === ' mod ';
      if (justEvaluated) {
        inp.value = isOperator ? formatResult(st.ans).replace('e', '×10^') : '';
        justEvaluated = false;
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
      const s = inp.selectionStart ?? inp.value.length;
      const e = inp.selectionEnd ?? inp.value.length;
      inp.value = inp.value.slice(0, s) + text + inp.value.slice(e);
      const pos = s + text.length;
      inp.setSelectionRange(pos, pos);
      preview();
    }

    function command(cmd: string) {
      switch (cmd) {
        case '2nd':
          second = !second;
          renderKeys();
          renderInd();
          return;
        case 'back': {
          if (justEvaluated) {
            justEvaluated = false;
          }
          const s = inp.selectionStart ?? inp.value.length;
          const e = inp.selectionEnd ?? inp.value.length;
          if (s !== e) inp.value = inp.value.slice(0, s) + inp.value.slice(e);
          else if (s > 0) {
            // remove whole function names like "sin(" at once
            const before = inp.value.slice(0, s);
            const m = /(asinh|acosh|atanh|asin|acos|atan|sinh|cosh|tanh|sin|cos|tan|cbrt|root|abs|log|ln|nCr|nPr)\($|\s?mod\s?$|×10\^$/.exec(before);
            const n = m ? m[0].length : 1;
            inp.value = before.slice(0, -n) + inp.value.slice(s);
            inp.setSelectionRange(s - n, s - n);
          }
          preview();
          return;
        }
        case 'clear':
          inp.value = '';
          justEvaluated = false;
          res.className = 'ub-res';
          res.textContent = '0';
          return;
        case 'eq':
          doEval();
          return;
        case 'neg': {
          const v = justEvaluated ? formatResult(st.ans) : inp.value.trim();
          justEvaluated = false;
          if (!v) inp.value = '−';
          else if (/^[−-]\((.*)\)$/.test(v)) inp.value = v.replace(/^[−-]\((.*)\)$/, '$1');
          else if (/^[−-]?[\d.]+$/.test(v)) inp.value = v.startsWith('-') || v.startsWith('−') ? v.slice(1) : '−' + v;
          else inp.value = `−(${v})`;
          preview();
          return;
        }
        case 'inv': {
          const v = justEvaluated ? formatResult(st.ans) : inp.value.trim();
          justEvaluated = false;
          inp.value = v ? `1/(${v})` : '1/(';
          preview();
          return;
        }
      }
    }

    const keysEl = h('div', { class: 'ub-keys', style: `--cols:${pro ? 7 : 5}` });
    function renderKeys() {
      setChildren(
        keysEl,
        (pro ? PRO_KEYS : BASIC_KEYS).map((k) => {
          const use2 = second && k.i2;
          const label = use2 ? k.l2! : k.l;
          const ins = use2 ? k.i2! : k.i;
          return h(
            'button',
            {
              type: 'button',
              class: `ub-key ${k.c ?? ''}${k.i === ':2nd' && second ? ' on' : ''}`,
              style: k.span ? `grid-column:span ${k.span}` : undefined,
              title: k.title ?? (ins.startsWith(':') ? undefined : `Insert ${ins.trim()}`),
              'aria-label': k.title ?? label,
              onMousedown: (e: Event) => e.preventDefault(), // keep focus/caret in the input
              onClick: () => {
                if (ins.startsWith(':')) command(ins.slice(1));
                else insert(ins);
                if (second && k.i !== ':2nd' && k.i2) {
                  second = false;
                  renderKeys();
                  renderInd();
                }
                if (window.matchMedia('(pointer:fine)').matches) inp.focus();
              },
            },
            label,
          );
        }),
      );
    }

    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || (e.key === '=' && !e.shiftKey)) {
        e.preventDefault();
        doEval();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        command('clear');
      } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && st.hist.length) {
        e.preventDefault();
        histIdx = Math.max(-1, Math.min(st.hist.length - 1, histIdx + (e.key === 'ArrowUp' ? 1 : -1)));
        inp.value = histIdx >= 0 ? st.hist[histIdx].e : '';
        justEvaluated = false;
        preview();
      } else if (justEvaluated && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
        if (/[+\-*/^%!]/.test(e.key)) {
          e.preventDefault();
          insert(e.key === '-' ? '−' : e.key === '*' ? '×' : e.key === '/' ? '÷' : e.key);
        } else justEvaluated = false;
      }
    });
    inp.addEventListener('input', () => {
      justEvaluated = false;
      preview();
    });

    // History & memory (pro)
    const histEl = h('div', { class: 'ub-hist' });
    function renderHist() {
      if (!pro) return;
      setChildren(
        histEl,
        st.hist.length
          ? st.hist.map((it) =>
              h(
                'button',
                {
                  type: 'button',
                  title: 'Click to reuse this expression',
                  onClick: () => {
                    inp.value = it.e;
                    justEvaluated = false;
                    preview();
                    inp.focus();
                  },
                },
                h('span', { class: 'e' }, it.e),
                h('span', { class: 'r' }, '= ' + it.r),
              ),
            )
          : h('div', { class: 'tk-hint', style: 'padding:8px' }, 'Your calculations appear here. Use ↑/↓ in the input to recall them.'),
      );
    }
    const varsEl = h('div', { class: 'tk-col', style: 'gap:6px' });
    function renderVars() {
      const names = Object.keys(st.vars);
      setChildren(
        varsEl,
        names.length
          ? names.map((n) =>
              h(
                'div',
                { class: 'tk-row', style: 'justify-content:space-between;font-family:var(--mono);font-size:.86rem' },
                h('span', null, `${n} = ${formatResult(st.vars[n])}`),
                button('', {
                  size: 'sm',
                  variant: 'ghost',
                  icon: 'x',
                  title: `Delete ${n}`,
                  onClick: () => {
                    delete st.vars[n];
                    save();
                    renderVars();
                    preview();
                  },
                }),
              ),
            )
          : h('div', { class: 'tk-hint' }, 'Define variables by typing e.g. "r = 2.5", then use r in later expressions.'),
      );
    }
    const currentValue = () => {
      const v = inp.value.trim();
      if (!v) return st.ans;
      try {
        return evaluate(v, { angle: st.angle, vars: vars() }).value;
      } catch {
        return null;
      }
    };
    const memBtn = (label: string, title: string, fn: () => void) =>
      h('button', { type: 'button', class: 'ub-key fn', title, onMousedown: (e: Event) => e.preventDefault(), onClick: fn }, label);
    const mem = h(
      'div',
      { class: 'ub-mem' },
      memBtn('MC', 'Memory clear', () => {
        st.mem = 0;
        save();
        renderInd();
      }),
      memBtn('MR', 'Memory recall', () => insert(formatResult(st.mem).replace('e', '×10^'))),
      memBtn('M+', 'Add to memory', () => {
        const v = currentValue();
        if (v === null) return toast('Fix the expression first', 'error');
        st.mem += v;
        save();
        renderInd();
      }),
      memBtn('M−', 'Subtract from memory', () => {
        const v = currentValue();
        if (v === null) return toast('Fix the expression first', 'error');
        st.mem -= v;
        save();
        renderInd();
      }),
      memBtn('MS', 'Store in memory', () => {
        const v = currentValue();
        if (v === null) return toast('Fix the expression first', 'error');
        st.mem = v;
        save();
        renderInd();
      }),
    );

    const copyRes = button('Copy result', {
      size: 'sm',
      variant: 'ghost',
      icon: 'copy',
      onClick: async () => {
        await copyText(formatResult(st.ans));
        toast('Copied ' + formatResult(st.ans));
      },
    });

    const calcCard = panel(
      null,
      h('div', { class: 'ub-bar' }, angleSeg, ind),
      h('div', { class: 'ub-screen', onClick: () => inp.focus() }, inp, res),
      pro ? mem : null,
      keysEl,
      h('div', { class: 'tk-row', style: 'justify-content:space-between' }, h('span', { class: 'tk-hint' }, 'Keyboard: type freely · Enter = evaluate · Esc = clear · ↑ ↓ = history'), copyRes),
    );

    renderKeys();
    renderInd();
    renderHist();
    renderVars();

    if (pro) {
      const help = h(
        'details',
        { class: 'ub-help' },
        h('summary', { style: 'cursor:pointer;font-weight:600' }, 'Supported functions'),
        h(
          'div',
          { style: 'margin-top:8px' },
          ...[
            ['Operators', '+ − × ÷ ^ mod ! % ² ³, implicit multiplication like 2π or 3(4+1)'],
            ['Trig', 'sin cos tan sec csc cot, asin acos atan atan2(y,x), sinh cosh tanh and inverses'],
            ['Logs & powers', 'ln log log(x, base) log2 exp sqrt √ cbrt root(x, n)'],
            ['Rounding', 'abs floor ceil round(x, digits) trunc sign'],
            ['Combinatorics', 'x! nCr(n,r) nPr(n,r) gcd(a,b,…) lcm(a,b,…) gamma(x)'],
            ['Lists', 'min max sum avg hypot'],
            ['Constants', 'π (pi) e phi tau, ans (last answer), m (memory)'],
            ['Random', 'rand() randint(a, b)'],
          ].map(([k, v]) => h('div', null, h('strong', null, k + ': '), v)),
        ),
      );
      const side = h(
        'div',
        { class: 'tk-col' },
        panel(
          {
            title: 'History',
            actions: [
              button('Clear', {
                size: 'sm',
                variant: 'ghost',
                icon: 'trash',
                onClick: () => {
                  st.hist = [];
                  save();
                  renderHist();
                },
              }),
            ],
          },
          histEl,
        ),
        panel('Variables', varsEl),
        panel(null, help),
      );
      root.append(stack(h('div', { class: 'ub-calc pro' }, calcCard, side)));
    } else {
      root.append(
        stack(
          h('div', { style: 'max-width:560px;width:100%;margin:0 auto' }, calcCard),
          notice(
            h('span', null, 'Need history, memory, variables or hyperbolic functions? Try ', h('a', { href: '/tools/scientific-calculator-pro/' }, 'Scientific Calculator Pro'), '.'),
            'info',
          ),
        ),
      );
    }
    if (window.matchMedia('(pointer:fine)').matches) setTimeout(() => inp.focus(), 50);
    void ctx;
  };
}
