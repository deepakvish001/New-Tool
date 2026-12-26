/** Compass from the phone's magnet sensor. The sums are in _phone-kit.ts. */
import { button, field, h, numberInput, panel, persisted, segmented, select, setChildren, stack, toggleFullscreen } from '../../lib/ui';
import type { ToolMount } from '../types';
import { injectStyle } from './_kit';
import { deg, headingOf, isHindi, keepAwake, norm, screenAngle, sensor, sensorNotice, glide, sv, turn, type SensorState } from './_phone-kit';

injectStyle(
  'compass',
  `
.cp-name{text-align:center;line-height:1.25}
.cp-name b{display:block;color:var(--text);font:600 1.6rem/1.2 var(--display)}
.cp-name span{color:var(--text-2);font-size:1.02rem}
.cp-off{opacity:.45}
.cp-table{width:100%;border-collapse:collapse}
.cp-table td,.cp-table th{padding:9px 8px;border-bottom:1px solid var(--border);text-align:left;vertical-align:top;line-height:1.35}
.cp-table tr:last-child td{border-bottom:0}
.cp-table td:last-child,.cp-table th:last-child{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.cp-table tr.now td{background:var(--tint);color:var(--ink);font-weight:600}
.cp-hint{text-align:center;max-width:44ch}
`,
);

/** English, Hindi, and the old names that are also used in Vastu. */
const DIRS: [string, string, string, string][] = [
  ['North', 'उत्तर', 'Uttar', 'उत्तर'],
  ['North-east', 'उत्तर-पूर्व', 'Ishan', 'ईशान'],
  ['East', 'पूर्व', 'Purva', 'पूर्व'],
  ['South-east', 'दक्षिण-पूर्व', 'Agneya', 'आग्नेय'],
  ['South', 'दक्षिण', 'Dakshin', 'दक्षिण'],
  ['South-west', 'दक्षिण-पश्चिम', 'Nairutya', 'नैऋत्य'],
  ['West', 'पश्चिम', 'Paschim', 'पश्चिम'],
  ['North-west', 'उत्तर-पश्चिम', 'Vayavya', 'वायव्य'],
];
const LETTERS_HI = ['उ', 'उ.पू', 'पू', 'द.पू', 'द', 'द.प', 'प', 'उ.प'];
const LETTERS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
/** Declination from the World Magnetic Model 2025 for the start of 2027, rounded to a tenth. East is above zero. */
const CITIES: [string, string, number][] = [
  ['Ahmedabad', 'अहमदाबाद', 0.7], ['Amritsar', 'अमृतसर', 2.2], ['Bengaluru', 'बेंगलुरु', -1.1], ['Bhopal', 'भोपाल', 0.4], ['Bhubaneswar', 'भुवनेश्वर', -0.4], ['Chandigarh', 'चंडीगढ़', 1.8], ['Chennai', 'चेन्नई', -1.1], ['Dehradun', 'देहरादून', 1.6], ['Delhi', 'दिल्ली', 1.3], ['Guwahati', 'गुवाहाटी', -0.3], ['Hyderabad', 'हैदराबाद', -0.5], ['Indore', 'इंदौर', 0.4], ['Jaipur', 'जयपुर', 1.1], ['Jammu', 'जम्मू', 2.4], ['Kanpur', 'कानपुर', 0.7], ['Kochi', 'कोच्चि', -1.5], ['Kolkata', 'कोलकाता', -0.3], ['Leh', 'लेह', 2.5], ['Lucknow', 'लखनऊ', 0.7], ['Mumbai', 'मुंबई', 0], ['Nagpur', 'नागपुर', 0], ['Patna', 'पटना', 0.2], ['Pune', 'पुणे', -0.1], ['Raipur', 'रायपुर', -0.1], ['Ranchi', 'रांची', -0.1], ['Srinagar', 'श्रीनगर', 2.8], ['Thiruvananthapuram', 'तिरुवनंतपुरम', -1.7], ['Varanasi', 'वाराणसी', 0.3], ['Visakhapatnam', 'विशाखापट्टनम', -0.6],
];

const mount: ToolMount = (root, ctx) => {
  const hi = isHindi();
  const store = persisted<any>('online-compass', null);
  const old = store.get() ?? {};
  const st = {
    north: old.north === 'true' ? 'true' : 'magnetic',
    decl: typeof old.decl === 'number' && Math.abs(old.decl) <= 30 ? old.decl : 1.3,
    city: CITIES.some((c) => c[0] === old.city) ? old.city : old.decl === undefined ? 'Delhi' : '',
  };
  const save = () => store.set(st);

  // ---- dial
  const rose = sv('g', {});
  for (let a = 0; a < 360; a += 5) {
    const big = a % 30 === 0;
    rose.append(sv('line', { x1: 0, y1: -186, x2: 0, y2: big ? -168 : a % 10 === 0 ? -174 : -179, stroke: 'var(--text-3)', 'stroke-width': big ? 3 : 1.6, transform: `rotate(${a})` }));
    if (big && a % 90) rose.append(sv('text', { x: 0, y: -148, 'text-anchor': 'middle', 'font-size': 16, transform: `rotate(${a})`, style: 'fill:var(--text-2)' }, String(a)));
  }
  // The needle belongs to the rose: red shows north.
  rose.append(sv('path', { d: 'M0 -104L15 0H-15Z', fill: '#d43c34' }), sv('path', { d: 'M0 104L15 0H-15Z', fill: 'var(--border-strong)' }));
  LETTERS.forEach((l, i) => {
    const main = i % 2 === 0;
    rose.append(sv('text', { x: 0, y: main ? -130 : -118, 'text-anchor': 'middle', 'font-size': main ? 30 : 17, 'font-weight': 700, transform: `rotate(${i * 45})`, style: i === 0 ? 'fill:#d43c34' : main ? '' : 'fill:var(--text-2)' }, hi ? LETTERS_HI[i] : l));
  });
  const markArrow = sv('path', { d: 'M0 -196L-9 -178H9Z', fill: 'var(--cat)', stroke: 'var(--surface)', 'stroke-width': 1.5 });
  markArrow.style.display = 'none';
  rose.append(markArrow);
  const dial = sv('svg', { viewBox: '-210 -218 420 428', class: 'ph-dial', role: 'img', 'aria-label': 'Compass dial', 'data-no-translate': '' },
    sv('circle', { r: 192, fill: 'var(--card)', stroke: 'var(--border-strong)', 'stroke-width': 3 }), rose, sv('circle', { r: 9, fill: 'var(--surface)', stroke: 'var(--text-2)', 'stroke-width': 3 }),
    sv('path', { d: 'M0 -190L-13 -216H13Z', fill: 'var(--text)' }));
  const big = h('div', { class: 'ph-big', 'data-no-translate': '' }, '0°');
  const name = h('div', { class: 'cp-name', 'data-no-translate': '' });
  const say = h('div', { class: 'tk-hint cp-hint', role: 'status' });
  const marked = h('div', { class: 'cp-hint', style: 'font-weight:600' });
  const box = h('div', { class: 'ph-wide' });

  // ---- reading
  let state: SensorState = 'wait';
  let hold = false;
  let mark: number | null = null;
  let shown = 0;
  let have = false;
  let live = 0;
  let weak = false;
  const recent: { t: number; a: number; b: number; g: number }[] = [];
  let wrote = 0;
  let trail: ReturnType<typeof setTimeout>;
  let row = -1;
  const awake = keepAwake(ctx.signal);
  const value = (magnetic: number) => norm(magnetic + (st.north === 'true' ? st.decl : 0));
  const draw = (force = false) => {
    const a = value(shown);
    rose.setAttribute('transform', `rotate(${-a.toFixed(2)})`);
    const t = performance.now();
    clearTimeout(trail);
    if (!force && t - wrote < 110) return void (trail = setTimeout(() => draw(true), 120));
    wrote = t;
    if (!have) return;
    const n = Math.round(a) % 360;
    big.textContent = `${n}°`;
    const i = Math.round(a / 45) % 8;
    if (i !== row) {
      row = i;
      const d = DIRS[i];
      setChildren(name, h('b', null, hi ? d[1] : d[0]), h('span', null, hi ? d[0] : d[1]));
      rows.forEach((r, j) => r.classList.toggle('now', j === i));
    }
    if (mark !== null) {
      const off = Math.round(turn(a, mark));
      marked.textContent = Math.abs(off) <= 2 ? 'You face the marked direction.' : off > 0 ? `Turn right by ${off}°` : `Turn left by ${-off}°`;
    }
  };
  const status = () => {
    say.textContent = hold
      ? 'The reading is on hold.'
      : weak
        ? 'The reading is not steady. Move the phone in a figure 8 a few times, away from metal, magnets and speakers.'
        : have
          ? 'Hold the phone flat like a plate. The upper edge shows the direction.'
          : '';
  };
  const seen = (h_: number, b: number, g: number, t: number, accuracy?: number) => {
    // Without a word from the phone about its accuracy: the direction jumps although the phone lies still.
    recent.push({ t, a: h_, b, g });
    while (recent.length && t - recent[0].t > 1500) recent.shift();
    let bad = false;
    if (accuracy !== undefined) bad = accuracy < 0 || accuracy > 25;
    else if (recent.length > 12) {
      const span = (k: 'b' | 'g') => Math.max(...recent.map((r) => r[k])) - Math.min(...recent.map((r) => r[k]));
      const steps = recent.slice(1).map((r, i) => turn(recent[i].a, r.a));
      const path = steps.reduce((s, x) => s + Math.abs(x), 0);
      const net = Math.abs(steps.reduce((s, x) => s + x, 0));
      bad = span('b') < 3 && span('g') < 3 && path - net > 60;
    }
    if (bad !== weak) {
      weak = bad;
      status();
    }
  };
  const holdB = button('Hold', { icon: 'pause', onClick: () => {
    hold = !hold;
    if (!hold) shown = live;
    holdB.setAttribute('aria-pressed', String(hold));
    holdB.querySelector('span')!.textContent = hold ? 'Go on' : 'Hold';
    status();
    draw(true);
  } });
  const markB = button('Mark this direction', { icon: 'map-pin', onClick: () => {
    mark = mark === null ? value(shown) : null;
    markB.querySelector('span')!.textContent = mark === null ? 'Mark this direction' : 'Remove the mark';
    markArrow.style.display = mark === null ? 'none' : '';
    if (mark !== null) markArrow.setAttribute('transform', `rotate(${mark})`);
    marked.textContent = '';
    draw(true);
  } });
  const fullB = button('Full screen', { icon: 'maximize', onClick: () => toggleFullscreen(stage) });
  const buttons = h('div', { class: 'ph-row' }, holdB, markB, fullB);
  const stage = h('div', { class: 'tk-panel ph-stage' }, dial, big, name, marked, say, box, buttons);
  function parts() {
    const msg = sensorNotice(state, () => void sense.start(), 'compass');
    setChildren(box, msg);
    box.hidden = !msg;
    dial.classList.toggle('cp-off', !have);
    big.hidden = name.hidden = buttons.hidden = !have;
  }

  // ---- north
  const declIn = numberInput({ value: st.decl, step: 0.1, min: -30, max: 30, onInput: (v) => {
    const n = Number(v);
    if (!v.trim() || !Number.isFinite(n) || Math.abs(n) > 30) return void (declErr.textContent = 'Enter a number between -30 and 30.');
    declErr.textContent = '';
    st.decl = n;
    st.city = '';
    citySel.value = '';
    save();
    draw(true);
  } });
  const declErr = h('div', { role: 'alert', style: 'color:var(--danger)' });
  const citySel = select([{ value: '', label: 'Own value' }, ...CITIES.map((c) => ({ value: c[0], label: hi ? c[1] : c[0] }))], { value: st.city, onChange: (v) => {
    const c = CITIES.find((x) => x[0] === v);
    st.city = v;
    if (c) {
      st.decl = c[2];
      declIn.value = String(c[2]);
      declErr.textContent = '';
    }
    save();
    draw(true);
  } });
  const trueBox = h('div', { class: 'tk-col' },
    h('div', { class: 'ph-two' }, field('Place', citySel), field('Declination in degrees', declIn)),
    declErr,
    h('p', { class: 'tk-hint', style: 'margin:0' }, 'Above zero: the needle points east of true north. Below zero: west of it. The values of the cities are from the World Magnetic Model 2025 for the year 2027 and change by less than 0.1 degree in 3 years.'));
  const northSeg = segmented([{ value: 'magnetic', label: 'Magnetic north' }, { value: 'true', label: 'True north' }], { value: st.north, onChange: (v) => {
    st.north = v;
    trueBox.hidden = v !== 'true';
    save();
    if (mark !== null) markB.click();
    draw(true);
  } });
  trueBox.hidden = st.north !== 'true';

  const rows: HTMLElement[] = [];
  const list = h('table', { class: 'cp-table' },
    h('thead', null, h('tr', null, h('th', null, 'Direction'), h('th', null, 'Old name'), h('th', null, 'Degrees'))),
    h('tbody', { 'data-no-translate': '' }, DIRS.map((d, i) => {
      const from = (i * 45 + 337.5) % 360;
      const r = h('tr', null, h('td', null, hi ? d[1] : d[0], h('div', { class: 'tk-hint', style: 'font-weight:400' }, hi ? d[0] : d[1])), h('td', null, hi ? d[3] : d[2], hi ? null : h('div', { class: 'tk-hint', style: 'font-weight:400' }, d[3])), h('td', null, `${Math.ceil(from) % 360}° - ${Math.floor(from + 45) % 360}°`));
      rows.push(r);
      return r;
    })));
  const side = h(
    'div',
    { class: 'tk-col' },
    panel('Which north?', northSeg, trueBox, h('p', { class: 'tk-hint', style: 'margin-bottom:0' }, 'The sensor finds magnetic north. A map shows true north. In India the two are less than 3 degrees apart in most places, so for a room or a plot it hardly matters.')),
    panel('Directions and their names', list, h('p', { class: 'tk-hint', style: 'margin-bottom:0' }, 'The old names, such as Ishan and Agneya, are also used in Vastu. This page only shows the direction and gives no advice about it.')),
    h('details', { class: 'ph-more', style: 'background:var(--surface)' }, h('summary', null, 'Is the direction wrong?'), h('div', null,
      h('p', null, 'Move the phone in a figure 8 a few times. This sets the magnet sensor right.'),
      h('p', null, 'Take off a cover with a magnet, and stay away from iron doors, fridges, cars, speakers and other phones.'),
      h('p', null, 'In a building the steel in walls and floor can turn the needle by 10 degrees or more. Measure at several places, or outside, and compare.'))),
  );
  root.append(stack(h('div', { class: 'ph' }, stage, side)));
  // Last, because it answers at once.
  const needle = glide(0.22, ([x, y]) => {
    live = norm(deg(Math.atan2(y, x)));
    if (hold) return;
    shown = live;
    draw();
  });
  const sense = sensor({
    need: 'north',
    signal: ctx.signal,
    on(t, time) {
      const angle = screenAngle();
      const raw = t.compass !== undefined ? norm(t.compass + angle) : headingOf(t.alpha!, t.beta, t.gamma, angle);
      seen(raw, t.beta, t.gamma, time, t.compass !== undefined ? t.accuracy : undefined);
      const r = (raw * Math.PI) / 180;
      if (!have) {
        have = true;
        parts();
        status();
      }
      needle.to([Math.cos(r), Math.sin(r)]);
    },
    state(s) {
      state = s;
      parts();
      if (s === 'on') awake(true);
    },
  });
  status();
  return () => needle.stop();
};
export default mount;
