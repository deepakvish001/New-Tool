// CSV Charts: bar, line, area, pie, doughnut, histogram and scatter charts from CSV data.
import type { ToolMount } from '../types';
import { h, stack, panel, button, select, input, checkbox, setChildren, notice, downloadBlob, fmt, toast } from '../../lib/ui';
import { csvSource, columnTypes, isNumType, toNumber, isMissing, fileBase, type Table } from './_csv';
import { numSummary, type ColType } from './_csvcore';
import { makeChart, chartPng, PALETTE } from './_chart';
import { chipPicker, injectCss } from './_kit';
import type { Chart as ChartT } from 'chart.js';

injectCss('csv-chart', `.cc-wrap{position:relative;height:460px}.cc-opts .tk-field{flex:1 1 140px}`);

const SAMPLE = `month,region,revenue,expenses,customers
2025-01,North,120000,85000,410
2025-02,North,132000,87000,436
2025-03,North,128500,90500,441
2025-04,North,141000,92000,470
2025-05,North,150500,95500,498
2025-06,North,158000,99000,521
2025-01,South,98000,70000,350
2025-02,South,101500,71500,362
2025-03,South,110000,76000,384
2025-04,South,115500,78000,401
2025-05,South,121000,80500,415
2025-06,South,129500,84000,437`;

const mount: ToolMount = (root, ctx) => {
  let data: Table = { headers: [], rows: [] };
  let types: ColType[] = [];
  let chart: ChartT | null = null;
  const kind = select(
    [
      { value: 'bar', label: 'Bar' },
      { value: 'hbar', label: 'Horizontal bar' },
      { value: 'stacked', label: 'Stacked bar' },
      { value: 'line', label: 'Line' },
      { value: 'area', label: 'Area' },
      { value: 'pie', label: 'Pie' },
      { value: 'doughnut', label: 'Doughnut' },
      { value: 'histogram', label: 'Histogram' },
      { value: 'scatter', label: 'Scatter' },
    ],
    { value: 'bar', onChange: () => (sync(), draw()) },
  );
  const xSel = select([], { onChange: () => draw() });
  const ySlot = h('div');
  let yPick: ReturnType<typeof chipPicker> | null = null;
  let yCols: number[] = [];
  const agg = select(
    [
      { value: 'sum', label: 'Sum' },
      { value: 'avg', label: 'Average' },
      { value: 'count', label: 'Count rows' },
      { value: 'min', label: 'Minimum' },
      { value: 'max', label: 'Maximum' },
      { value: 'none', label: 'None (one point per row)' },
    ],
    { value: 'sum', onChange: () => draw() },
  );
  const order = select(
    [
      { value: 'data', label: 'Data order' },
      { value: 'value-desc', label: 'Largest first' },
      { value: 'value-asc', label: 'Smallest first' },
      { value: 'label', label: 'Label A→Z' },
    ],
    { value: 'data', onChange: () => draw() },
  );
  const limit = input({ type: 'number', value: '50', attrs: { min: 1 }, onInput: () => draw() });
  const bins = input({ type: 'number', value: '20', attrs: { min: 2, max: 200 }, onInput: () => draw() });
  const title = input({ placeholder: 'Chart title (optional)', onInput: () => draw() });
  const legend = checkbox('Legend', { checked: true, onChange: () => draw() });
  const f = (l: string, c: HTMLElement) => h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, l), c);
  const fX = f('X axis / categories', xSel);
  const fY = f('Values (Y)', ySlot);
  const fAgg = f('Combine rows with the same X', agg);
  const fOrder = f('Order', order);
  const fLimit = f('Max categories', limit);
  const fBins = f('Bins', bins);
  const wrap = h('div', { class: 'cc-wrap' });
  const info = h('div', { class: 'tk-hint' });
  const err = h('div');

  function sync() {
    const k = kind.value;
    fAgg.hidden = k === 'histogram' || k === 'scatter';
    fOrder.hidden = k === 'histogram' || k === 'scatter';
    fLimit.hidden = k === 'histogram' || k === 'scatter';
    fBins.hidden = k !== 'histogram';
    fY.hidden = k === 'histogram';
  }

  function setup(t: Table) {
    data = t;
    types = columnTypes(t);
    xSel.replaceChildren(...t.headers.map((x, j) => h('option', { value: String(j) }, x)));
    const numeric = t.headers.map((_, j) => j).filter((j) => isNumType(types[j]));
    const firstCat = types.findIndex((x) => !isNumType(x));
    xSel.value = String(firstCat >= 0 ? firstCat : 0);
    yCols = numeric;
    yPick = chipPicker(numeric.map((j) => t.headers[j]), { selected: numeric.map((j, k) => (j !== Number(xSel.value) ? k : -1)).filter((k) => k >= 0).slice(0, 1), onChange: () => draw() });
    setChildren(ySlot, numeric.length ? yPick : h('div', { class: 'tk-hint' }, 'No numeric columns found; bar, line and pie charts will count rows instead.'));
    draw();
  }

  async function draw() {
    setChildren(err);
    if (!data.headers.length) {
      chart?.destroy();
      chart = null;
      setChildren(wrap, h('div', { class: 'dt-empty' }, 'Load CSV data to draw a chart.'));
      return;
    }
    const k = kind.value;
    const x = Number(xSel.value);
    const ys = (yPick?.selected ?? []).map((k) => yCols[k]).filter((j) => j !== undefined && j !== x);
    const theme = { pie: k === 'pie' || k === 'doughnut' };
    let cfg: any;
    try {
      if (k === 'histogram') {
        if (!isNumType(types[x])) throw new Error('A histogram needs a numeric X column.');
        const vals = data.rows.map((r) => toNumber(r[x] ?? '')).filter((v) => !Number.isNaN(v));
        const s = numSummary(vals, Math.max(2, Math.min(200, Number(bins.value) || 20)));
        cfg = {
          type: 'bar',
          data: { labels: s.hist.map((b) => `${fmt(b.from, 2)}–${fmt(b.to, 2)}`), datasets: [{ label: data.headers[x], data: s.hist.map((b) => b.count), backgroundColor: PALETTE[0] + 'cc', barPercentage: 1, categoryPercentage: 1 }] },
          options: { scales: { y: { beginAtZero: true, title: { display: true, text: 'Count' } }, x: { title: { display: true, text: data.headers[x] } } } },
        };
        info.textContent = `${fmt(vals.length)} values · mean ${fmt(s.mean, 3)} · median ${fmt(s.median, 3)} · std. dev. ${fmt(s.std, 3)}`;
      } else if (k === 'scatter') {
        if (!isNumType(types[x])) throw new Error('A scatter plot needs a numeric X column.');
        if (!ys.length) throw new Error('Pick at least one numeric Y column.');
        cfg = {
          type: 'scatter',
          data: {
            datasets: ys.map((j, i) => ({
              label: data.headers[j],
              data: data.rows.map((r) => ({ x: toNumber(r[x] ?? ''), y: toNumber(r[j] ?? '') })).filter((p) => !Number.isNaN(p.x) && !Number.isNaN(p.y)),
              backgroundColor: PALETTE[i % PALETTE.length] + 'bb',
              pointRadius: data.rows.length > 2000 ? 2 : 4,
            })),
          },
          options: { scales: { x: { title: { display: true, text: data.headers[x] } }, y: { title: { display: true, text: ys.map((j) => data.headers[j]).join(', ') } } } },
        };
        info.textContent = `${fmt(data.rows.length)} rows`;
      } else {
        const a = ys.length ? agg.value : 'count';
        const series = a === 'count' ? [-1] : ys;
        let groups: { label: string; vals: number[] }[];
        if (a === 'none') {
          groups = data.rows.map((r) => ({ label: r[x] ?? '', vals: series.map((j) => toNumber(r[j] ?? '')) }));
        } else {
          const map = new Map<string, { n: number; s: number[]; c: number[]; mn: number[]; mx: number[] }>();
          for (const r of data.rows) {
            const key = isMissing(r[x]) ? '(empty)' : r[x].trim();
            let g = map.get(key);
            if (!g) map.set(key, (g = { n: 0, s: series.map(() => 0), c: series.map(() => 0), mn: series.map(() => Infinity), mx: series.map(() => -Infinity) }));
            g.n++;
            series.forEach((j, i) => {
              if (j < 0) return;
              const v = toNumber(r[j] ?? '');
              if (Number.isNaN(v)) return;
              g!.s[i] += v;
              g!.c[i]++;
              g!.mn[i] = Math.min(g!.mn[i], v);
              g!.mx[i] = Math.max(g!.mx[i], v);
            });
          }
          groups = [...map].map(([label, g]) => ({
            label,
            vals: series.map((j, i) => (j < 0 || a === 'count' ? g.n : a === 'sum' ? g.s[i] : a === 'avg' ? (g.c[i] ? g.s[i] / g.c[i] : 0) : a === 'min' ? (g.c[i] ? g.mn[i] : 0) : g.c[i] ? g.mx[i] : 0)),
          }));
        }
        if (order.value === 'value-desc') groups.sort((p, q) => q.vals[0] - p.vals[0]);
        else if (order.value === 'value-asc') groups.sort((p, q) => p.vals[0] - q.vals[0]);
        else if (order.value === 'label') groups.sort((p, q) => p.label.localeCompare(q.label, undefined, { numeric: true }));
        const total = groups.length;
        const lim = Math.max(1, Number(limit.value) || 50);
        if (groups.length > lim) groups = groups.slice(0, lim);
        info.textContent = total > groups.length ? `Showing ${groups.length} of ${fmt(total)} categories (raise "Max categories" to see more).` : `${groups.length} categories`;
        const type = k === 'hbar' || k === 'stacked' ? 'bar' : k === 'area' ? 'line' : k;
        cfg = {
          type,
          data: {
            labels: groups.map((g) => g.label),
            datasets: series.map((j, i) => ({
              label: j < 0 ? 'Rows' : `${data.headers[j]}${a !== 'none' && a !== 'sum' ? ` (${a})` : ''}`,
              data: groups.map((g) => g.vals[i]),
              backgroundColor: theme.pie ? groups.map((_, n) => PALETTE[n % PALETTE.length]) : PALETTE[i % PALETTE.length] + (k === 'area' ? '40' : 'cc'),
              borderColor: theme.pie ? 'transparent' : PALETTE[i % PALETTE.length],
              borderWidth: k === 'line' || k === 'area' ? 2 : 0,
              fill: k === 'area',
              tension: 0.3,
              pointRadius: groups.length > 60 ? 0 : 3,
            })),
          },
          options: {
            indexAxis: k === 'hbar' ? 'y' : 'x',
            scales: theme.pie ? {} : { x: { stacked: k === 'stacked', title: { display: true, text: data.headers[x] } }, y: { stacked: k === 'stacked', beginAtZero: true } },
          },
        };
      }
      cfg.options = {
        ...cfg.options,
        maintainAspectRatio: false,
        animation: { duration: 250 },
        plugins: { legend: { display: legend.input.checked && (theme.pie || (cfg.data.datasets?.length ?? 0) > 1 || k === 'scatter') }, title: { display: !!title.value.trim(), text: title.value.trim(), font: { size: 16 } } },
      };
      chart?.destroy();
      const canvas = h('canvas', { role: 'img', 'aria-label': 'Chart' });
      setChildren(wrap, canvas);
      chart = await makeChart(canvas, cfg);
    } catch (e: any) {
      chart?.destroy();
      chart = null;
      setChildren(wrap);
      setChildren(err, notice(e.message, 'warn'));
    }
  }

  const src = csvSource({ ctx, sample: SAMPLE, onData: (t) => setup(t) });
  sync();
  root.append(
    stack(
      src.el,
      panel('Chart settings', h('div', { class: 'tk-options cc-opts' }, f('Chart type', kind), fX, fAgg, fOrder, fLimit, fBins, f('Title', title), h('div', { class: 'tk-field is-check' }, legend)), h('div', { style: 'margin-top:12px' }, fY)),
      panel(
        {
          title: 'Chart',
          actions: [
            button('Copy image', { size: 'sm', icon: 'copy', onClick: async () => { if (!chart) return; try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': await chartPng(chart) })]); toast('Chart copied'); } catch { toast('Copying images is not supported here', 'error'); } } }),
            button('PNG', { size: 'sm', variant: 'primary', icon: 'download', onClick: async () => chart && downloadBlob(await chartPng(chart), fileBase(data, '-chart') + '.png') }),
            button('PNG (transparent)', { size: 'sm', icon: 'download', onClick: async () => chart && downloadBlob(await new Promise<Blob>((r) => chart!.canvas.toBlob((b) => r(b!), 'image/png')), fileBase(data, '-chart') + '.png') }),
          ],
        },
        err,
        wrap,
        h('div', { style: 'margin-top:8px' }, info),
      ),
    ),
  );
  src.setText(SAMPLE);
};
export default mount;
