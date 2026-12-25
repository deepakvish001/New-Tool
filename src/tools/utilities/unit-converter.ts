/** Unit Converter hub: every category in tabs, two-way editing, quick "5 ft to cm" parser. */
import type { ToolMount } from '../types';
import { h, stack, panel, tabs, select, setSelectOptions, button, setChildren, copyText, toast, persisted, input } from '../../lib/ui';
import { CATEGORIES, toBase, fromBase, findUnit, type UnitCategory, type UnitX } from './_units';
import { injectStyle } from './_kit';
import { presets } from '../../lib/preset';

injectStyle(
  'uconv',
  `
.ub-uc{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:12px;align-items:end}
@media (max-width:700px){.ub-uc{grid-template-columns:minmax(0,1fr)}.ub-uc .ub-swap{justify-self:center;transform:rotate(90deg)}}
.ub-ucbox{display:flex;flex-direction:column;gap:8px;background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius);padding:12px}
.ub-ucbox input.ub-val{all:unset;font-size:1.7rem;font-weight:700;font-variant-numeric:tabular-nums;color:var(--text);width:100%;min-width:0}
.ub-ucbox input.ub-val:focus{color:var(--accent)}
.ub-formula{font-size:.9rem;color:var(--text-2);display:flex;flex-wrap:wrap;gap:6px 18px}
.ub-formula b{color:var(--text)}
.ub-chips{display:flex;flex-wrap:wrap;gap:6px}
.ub-chip{border:1px solid var(--border);background:var(--surface);color:var(--text-2);border-radius:999px;padding:4px 11px;font:inherit;font-size:.8rem;cursor:pointer}
.ub-chip:hover{border-color:var(--accent);color:var(--accent)}
.ub-allu{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}
.ub-allu button{all:unset;cursor:pointer;display:flex;flex-direction:column;gap:2px;padding:9px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface)}
.ub-allu button:hover{border-color:var(--accent)}
.ub-allu button[aria-current='true']{border-color:var(--accent);background:var(--accent-soft)}
.ub-allu .v{font-weight:700;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.ub-allu .l{font-size:.76rem;color:var(--text-3)}
`,
);

function show(n: number, sig: number, group = true): string {
  if (!Number.isFinite(n)) return '—';
  if (n === 0) return '0';
  const a = Math.abs(n);
  if (a >= 1e15 || a < 1e-7) return n.toExponential(Math.min(sig, 10) - 1).replace(/\.?0+e/, 'e');
  const intDigits = a >= 1 ? Math.floor(Math.log10(a)) + 1 : 0;
  const opts: Intl.NumberFormatOptions =
    a >= 1 ? { maximumFractionDigits: Math.max(0, sig - intDigits), useGrouping: group } : { maximumSignificantDigits: sig, useGrouping: group };
  return n.toLocaleString('en-US', opts);
}

const shortLabel = (un: UnitX) => /\(([^)]+)\)\s*$/.exec(un.label)?.[1]?.replace(/,.*$/, '') ?? un.label;

const mount: ToolMount = (root) => {
  const store = persisted('unit-converter', { cat: 'length', sig: 10, sel: {} as Record<string, [string, string]> });
  const st = store.get();
  let cat: UnitCategory = CATEGORIES.find((c) => c.id === st.cat) ?? CATEGORIES[0];
  let sig = st.sig || 10;

  const fromSel = select([], { onChange: () => recalc('a') });
  const toSel = select([], { onChange: () => recalc('a') });
  const a = h('input', { class: 'ub-val', type: 'text', inputmode: 'decimal', 'aria-label': 'Value to convert' });
  const b = h('input', { class: 'ub-val', type: 'text', inputmode: 'decimal', 'aria-label': 'Converted value' });
  const formula = h('div', { class: 'ub-formula' });
  const chips = h('div', { class: 'ub-chips' });
  const all = h('div', { class: 'ub-allu' });
  const sigSel = select(
    [4, 6, 8, 10, 12].map((n) => ({ value: String(n), label: `${n} significant digits` })),
    {
      value: String(sig),
      onChange: (v) => {
        sig = Number(v);
        save();
        recalc('a');
      },
    },
  );

  const unitById = (id: string) => cat.units.find((x) => x.id === id) ?? cat.units[0];
  const parseVal = (s: string) => {
    const t = s.replace(/[,\s_]/g, '');
    if (t === '' || t === '-' || t === '.') return NaN;
    return Number(t);
  };
  function save() {
    st.cat = cat.id;
    st.sig = sig;
    st.sel = { ...(st.sel || {}), [cat.id]: [fromSel.value, toSel.value] };
    store.set(st);
  }

  function setCategory(c: UnitCategory, keepValue = false) {
    cat = c;
    const opts = c.units.map((x) => ({ value: x.id, label: x.label }));
    setSelectOptions(fromSel, opts);
    setSelectOptions(toSel, opts);
    const remembered = st.sel?.[c.id];
    fromSel.value = remembered?.[0] && c.units.some((x) => x.id === remembered[0]) ? remembered[0] : c.from;
    toSel.value = remembered?.[1] && c.units.some((x) => x.id === remembered[1]) ? remembered[1] : c.to;
    if (!keepValue) a.value = String(c.value ?? 1);
    setChildren(
      chips,
      (c.common ?? []).map(([f, t]) =>
        h(
          'button',
          {
            type: 'button',
            class: 'ub-chip',
            onClick: () => {
              fromSel.value = f;
              toSel.value = t;
              recalc('a');
            },
          },
          `${shortLabel(unitById(f))} → ${shortLabel(unitById(t))}`,
        ),
      ),
    );
    chips.hidden = !(c.common ?? []).length;
    recalc('a');
  }

  function recalc(src: 'a' | 'b') {
    const fu = unitById(fromSel.value);
    const tu = unitById(toSel.value);
    let base: number;
    if (src === 'a') {
      const v = parseVal(a.value);
      base = toBase(fu, v);
      b.value = Number.isFinite(v) ? show(fromBase(tu, base), sig, false) : '';
    } else {
      const v = parseVal(b.value);
      base = toBase(tu, v);
      a.value = Number.isFinite(v) ? show(fromBase(fu, base), sig, false) : '';
    }
    const one = fromBase(tu, toBase(fu, 1));
    const inv = fromBase(fu, toBase(tu, 1));
    const linear = !fu.toBase && !tu.toBase;
    setChildren(
      formula,
      h('span', null, `1 ${shortLabel(fu)} = `, h('b', null, `${show(one, sig)} ${shortLabel(tu)}`)),
      h('span', null, `1 ${shortLabel(tu)} = `, h('b', null, `${show(inv, sig)} ${shortLabel(fu)}`)),
      linear ? h('span', null, `Formula: multiply by ${show(one, sig)}`) : cat.id === 'temperature' ? h('span', null, tempFormula(fu.id, tu.id)) : null,
    );
    setChildren(
      all,
      cat.units.map((x) =>
        h(
          'button',
          {
            type: 'button',
            'aria-current': String(x.id === tu.id),
            title: 'Click to convert to this unit',
            onClick: () => {
              toSel.value = x.id;
              recalc('a');
            },
          },
          h('span', { class: 'v' }, Number.isFinite(base) ? show(fromBase(x, base), sig) : '—'),
          h('span', { class: 'l' }, x.label),
        ),
      ),
    );
    save();
  }

  a.addEventListener('input', () => recalc('a'));
  b.addEventListener('input', () => recalc('b'));

  const swap = button('', {
    icon: 'arrow-left-right',
    title: 'Swap units',
    attrs: { class: 'tk-btn icon-only ub-swap' },
    onClick: () => {
      const f = fromSel.value;
      fromSel.value = toSel.value;
      toSel.value = f;
      recalc('a');
    },
  });

  const tabBar = tabs(
    CATEGORIES.map((c) => ({ id: c.id, label: c.label })),
    { value: cat.id, onChange: (id) => setCategory(CATEGORIES.find((c) => c.id === id)!) },
  );

  // Quick parser: "5 ft to cm", "100 km/h in mph", "72°F to C"
  const quick = input({ placeholder: 'Quick convert: try "5 ft to cm", "100 km/h in mph" or "72 F to C"', attrs: { 'aria-label': 'Quick convert' } });
  const quickOut = h('div', { class: 'tk-hint', style: 'min-height:1.2em' });
  function parseQuick(s: string) {
    const m = /^\s*(-?[\d.,_]+(?:e[-+]?\d+)?)\s*(.+?)\s+(?:to|in|into|as|=|->|→)\s+(.+?)\s*$/i.exec(s);
    if (!m) return null;
    const v = Number(m[1].replace(/[,_]/g, ''));
    if (!Number.isFinite(v)) return null;
    for (const c of CATEGORIES) {
      const f = findUnit(m[2], [c]);
      const t = findUnit(m[3], [c]);
      if (f && t) return { cat: c, from: f.unit, to: t.unit, v };
    }
    return null;
  }
  quick.addEventListener('input', () => {
    const r = parseQuick(quick.value);
    if (!quick.value.trim()) quickOut.textContent = '';
    else if (!r) quickOut.textContent = 'Format: <number> <unit> to <unit>';
    else
      quickOut.textContent = `${show(r.v, sig)} ${shortLabel(r.from)} = ${show(fromBase(r.to, toBase(r.from, r.v)), sig)} ${shortLabel(r.to)} · press Enter to open in the converter`;
  });
  quick.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const r = parseQuick(quick.value);
    if (!r) return toast('Could not understand that. Try "5 ft to cm".', 'error');
    tabBar.value = r.cat.id;
    a.value = String(r.v);
    setCategory(r.cat, true);
    fromSel.value = r.from.id;
    toSel.value = r.to.id;
    recalc('a');
  });

  const copyBtn = button('Copy result', {
    size: 'sm',
    icon: 'copy',
    onClick: async () => {
      if (!b.value) return;
      await copyText(`${a.value} ${shortLabel(unitById(fromSel.value))} = ${b.value} ${shortLabel(unitById(toSel.value))}`);
      toast('Copied');
    },
  });

  root.append(
    stack(
      panel(null, quick, quickOut),
      panel(
        null,
        tabBar,
        h(
          'div',
          { class: 'ub-uc', style: 'margin-top:16px' },
          h('div', { class: 'ub-ucbox' }, h('span', { class: 'tk-label' }, 'From'), a, fromSel),
          swap,
          h('div', { class: 'ub-ucbox' }, h('span', { class: 'tk-label' }, 'To'), b, toSel),
        ),
        h('div', { class: 'tk-row', style: 'justify-content:space-between;margin-top:12px' }, formula, h('div', { class: 'tk-row' }, copyBtn)),
        chips,
      ),
      panel({ title: 'All units', actions: [sigSel] }, all),
    ),
  );
  sigSel.style.width = 'auto';
  // ?set=cat:energy,v:5,from:kwh,to:mj fills the converter from a "do it" search result.
  const given = presets();
  const wanted = CATEGORIES.find((c) => c.id === given.cat);
  if (wanted) {
    tabBar.value = wanted.id;
    if (given.v && Number.isFinite(Number(given.v))) a.value = given.v;
    setCategory(wanted, !!a.value);
    if (wanted.units.some((x) => x.id === given.from)) fromSel.value = given.from;
    if (wanted.units.some((x) => x.id === given.to)) toSel.value = given.to;
    recalc('a');
  } else setCategory(cat);
};

function tempFormula(f: string, t: string): string {
  const k = `${f}>${t}`;
  const map: Record<string, string> = {
    'c>f': '°F = °C × 9/5 + 32',
    'f>c': '°C = (°F − 32) × 5/9',
    'c>k': 'K = °C + 273.15',
    'k>c': '°C = K − 273.15',
    'f>k': 'K = (°F − 32) × 5/9 + 273.15',
    'k>f': '°F = (K − 273.15) × 9/5 + 32',
    'c>r': '°R = (°C + 273.15) × 9/5',
    'r>c': '°C = (°R − 491.67) × 5/9',
    'f>r': '°R = °F + 459.67',
    'r>f': '°F = °R − 459.67',
    'k>r': '°R = K × 9/5',
    'r>k': 'K = °R × 5/9',
  };
  return map[k] ? `Formula: ${map[k]}` : '';
}

export default mount;
