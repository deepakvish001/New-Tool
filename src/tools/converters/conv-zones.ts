/** Time zone pair pages: linked clocks, 24 hour table and meeting time finder. */
import type { ToolMount } from '../types';
import {
  h, stack, panel, field, input, select, segmented, statGrid, table, setChildren, copyButton, button, downloadText, grid2, notice, badge, persisted, row,
} from '../../lib/ui';
import { presets } from '../../lib/preset';
import { csv } from './_conv-num';
import { ZONES, abbrOf, clock, dateText, dayDiff, durationText, nextChange, offset, offsetText, toUtc, wall, type Wall, type Zone } from './_conv-tz';

const pad = (n: number) => String(n).padStart(2, '0');
const dateVal = (w: Wall) => `${String(w.y).padStart(4, '0')}-${pad(w.mo)}-${pad(w.d)}`;
const timeVal = (w: Wall) => `${pad(w.h)}:${pad(w.mi)}`;
const shift = (d: number) => (d === 0 ? 'same day' : d === 1 ? 'next day' : d === -1 ? 'previous day' : `${d > 0 ? '+' : ''}${d} days`);
const hourOptions = Array.from({ length: 25 }, (_, i) => i);

/** Minutes that a moment lies outside a working day. 0 inside it. */
export function outside(minuteOfDay: number, start: number, end: number): number {
  const s = start * 60;
  const e = end * 60;
  if (minuteOfDay >= s && minuteOfDay < e) return 0;
  const before = (s - minuteOfDay + 1440) % 1440;
  const after = (minuteOfDay - e + 1440) % 1440;
  return Math.min(before, after + 1);
}

function zoneTool(slug: string, A: string, B: string): ToolMount {
  return (root, ctx) => {
    const za = ZONES[A];
    const zb = ZONES[B];
    let ra: Zone = za.rules[0];
    let rb: Zone = zb.rules[0];
    const clockStore = persisted<string>('conv-clock', '12');
    let h12 = clockStore.get() !== '24';
    let ts = Math.floor(Date.now() / 60000) * 60000;
    let live = true;
    let skipped = false;
    /** Side whose clock the user typed; the other side is the answer. */
    let last: 'a' | 'b' = 'a';
    // The fixed-offset and alternative city rules carry their own place name.
    const pa = () => ra.place ?? za.place;
    const pb = () => rb.place ?? zb.place;
    const nameOf = (r: Zone, name: string) => (r.place ? `${r.place}` : name);

    const dA = input({ type: 'date', onInput: () => edit('a') });
    const tA = input({ type: 'time', onInput: () => edit('a') });
    const dB = input({ type: 'date', onInput: () => edit('b') });
    const tB = input({ type: 'time', onInput: () => edit('b') });
    const pickRule = (rules: Zone[], set: (z: Zone) => void, name: string) =>
      rules.length < 2
        ? h('div', { class: 'tk-hint' }, rules[0].label)
        : select(rules.map((r) => ({ value: r.id, label: r.label })), {
            attrs: { 'aria-label': `${name} time rule` },
            onChange: (v) => {
              set(rules.find((r) => r.id === v) ?? rules[0]);
              // Keep the source clock time and recompute the instant.
              if (live) render();
              else edit(last);
            },
          });

    const big = h('div', { class: 'tk-big-result', 'aria-live': 'polite' });
    const sub = h('div', { class: 'tk-hint' });
    const stats = statGrid([]);
    const notes = h('div', { class: 'tk-col' });
    const meet = h('div', { class: 'tk-col' });
    const tableBox = h('div');
    let csvRows: string[][] = [];

    const nowBtn = button('Use current time', {
      icon: 'clock', size: 'sm',
      onClick: () => {
        live = true;
        last = 'a';
        skipped = false;
        ts = Math.floor(Date.now() / 60000) * 60000;
        render();
      },
    });
    const clockSeg = segmented([{ value: '12', label: '12-hour' }, { value: '24', label: '24-hour' }], {
      value: h12 ? '12' : '24',
      onChange: (v) => {
        h12 = v !== '24';
        clockStore.set(v);
        render();
      },
    });
    const hourSelect = (value: number, min: number, max: number, onChange: () => void, label: string) =>
      select(hourOptions.filter((x) => x >= min && x <= max).map((x) => ({ value: String(x), label: x === 24 ? 'Midnight' : clock(x, 0, true) })), { value: String(value), onChange, attrs: { 'aria-label': label } });
    const aStart = hourSelect(9, 0, 23, () => renderMeeting(), `${za.place} work starts`);
    const aEnd = hourSelect(18, 1, 24, () => renderMeeting(), `${za.place} work ends`);
    const bStart = hourSelect(9, 0, 23, () => renderMeeting(), `${zb.place} work starts`);
    const bEnd = hourSelect(18, 1, 24, () => renderMeeting(), `${zb.place} work ends`);

    function read(d: HTMLInputElement, t: HTMLInputElement): Wall | null {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d.value);
      const k = /^(\d{2}):(\d{2})/.exec(t.value);
      if (!m || !k || +m[1] < 1970 || +m[1] > 2100) return null;
      return { y: +m[1], mo: +m[2], d: +m[3], h: +k[1], mi: +k[2] };
    }

    function edit(side: 'a' | 'b') {
      live = false;
      last = side;
      const w = side === 'a' ? read(dA, tA) : read(dB, tB);
      if (!w) {
        big.textContent = '—';
        sub.textContent = 'Pick a date between 1970 and 2100 and a time.';
        return;
      }
      const r = toUtc(side === 'a' ? ra.id : rb.id, w);
      ts = r.ts;
      skipped = r.skipped;
      render(side);
    }

    const side = (place: string, ab: string) => (place === ab ? place : `${place} (${ab})`);
    function relabel() {
      const a = side(pa(), abbrOf(ra, ts));
      const b = side(pb(), abbrOf(rb, ts));
      const set = (el: HTMLElement, text: string) => (el.querySelector('.tk-label')!.textContent = text);
      set(fdA, `Date in ${a}`);
      set(ftA, `Time in ${a}`);
      set(fdB, `Date in ${b}`);
      set(ftB, `Time in ${b}`);
      set(fsA, `${pa()} from`);
      set(fsB, `${pb()} from`);
    }

    const line = (t: number) => {
      const wa = wall(ra.id, t);
      const wb = wall(rb.id, t);
      return `${clock(wa.h, wa.mi, h12)} ${abbrOf(ra, t)} (${dateText(wa)}) = ${clock(wb.h, wb.mi, h12)} ${abbrOf(rb, t)} (${dateText(wb)})`;
    };

    function render(from?: 'a' | 'b') {
      const wa = wall(ra.id, ts);
      const wb = wall(rb.id, ts);
      // Never rewrite the fields being typed in.
      if (from !== 'a') {
        dA.value = dateVal(wa);
        tA.value = timeVal(wa);
      }
      if (from !== 'b') {
        dB.value = dateVal(wb);
        tB.value = timeVal(wb);
      }
      const oa = offset(ra.id, ts);
      const ob = offset(rb.id, ts);
      const diff = ob - oa;
      big.textContent = last === 'a' ? `${clock(wb.h, wb.mi, h12)} ${abbrOf(rb, ts)}` : `${clock(wa.h, wa.mi, h12)} ${abbrOf(ra, ts)}`;
      relabel();
      sub.textContent = line(ts);
      const rel = diff === 0 ? `${pb()} and ${pa()} show the same time` : `${pb()} is ${durationText(diff)} ${diff > 0 ? 'ahead of' : 'behind'} ${pa()}`;
      stats.update([
        { label: 'Difference', value: diff === 0 ? 'None' : `${diff > 0 ? '+' : '-'}${durationText(diff)}`, hint: rel },
        { label: pa(), value: offsetText(oa), hint: abbrOf(ra, ts) },
        { label: pb(), value: offsetText(ob), hint: `${abbrOf(rb, ts)}, ${shift(dayDiff(wa, wb))}` },
      ]);

      const list: HTMLElement[] = [];
      if (skipped) list.push(notice('That clock time does not exist on this date because the clocks jump forward. The time after the jump is used.', 'warn'));
      for (const [z, r, other] of [[za, ra, rb], [zb, rb, ra]] as const) {
        const c = nextChange(r.id, ts);
        if (!c) continue;
        const after = offset(other.id, c.ts + 60000);
        const newDiff = z === za ? after - c.to : c.to - after;
        list.push(
          notice(
            `Next clock change in ${r.place ?? z.place}: ${dateText(wall(r.id, c.ts))}, from ${r.abbr[c.from] ?? offsetText(c.from)} to ${r.abbr[c.to] ?? offsetText(c.to)}. The gap then becomes ${durationText(newDiff)}.`,
          ),
        );
      }
      if (!list.length) list.push(notice('Neither side changes its clocks, so this difference is the same all year.'));
      setChildren(notes, list);
      renderMeeting();
    }

    function hoursOf() {
      return { as: +aStart.value, ae: +aEnd.value, bs: +bStart.value, be: +bEnd.value };
    }

    const heads = () => [`${nameOf(ra, za.name)} time`, `${nameOf(rb, zb.name)} time`, 'Day', 'Working hours'];
    function renderTable(wa: Wall) {
      const { as, ae, bs, be } = hoursOf();
      const rows: (string | Node)[][] = [];
      csvRows = [];
      for (let hour = 0; hour < 24; hour++) {
        const r = toUtc(ra.id, { ...wa, h: hour, mi: 0 });
        if (r.skipped) continue;
        const a = wall(ra.id, r.ts);
        const b = wall(rb.id, r.ts);
        const inA = as < ae && outside(a.h * 60 + a.mi, as, ae) === 0;
        const inB = bs < be && outside(b.h * 60 + b.mi, bs, be) === 0;
        const text = inA && inB ? 'Both at work' : inA ? `${pa()} only` : inB ? `${pb()} only` : 'Both off';
        const bt = `${clock(b.h, b.mi, h12)} ${abbrOf(rb, r.ts)}`;
        const at = `${clock(a.h, a.mi, h12)} ${abbrOf(ra, r.ts)}`;
        rows.push([at, bt, shift(dayDiff(a, b)), badge(text, inA && inB ? 'ok' : inA || inB ? 'warn' : '')]);
        csvRows.push([at, bt, shift(dayDiff(a, b)), text]);
      }
      const t = table(heads(), rows);
      const cur = wa.h;
      t.querySelectorAll('tbody tr').forEach((tr, i) => {
        if (csvRows[i]?.[0].startsWith(clock(cur, 0, h12) + ' ')) (tr as HTMLElement).style.background = 'var(--accent-soft)';
      });
      setChildren(tableBox, t);
    }

    function renderMeeting() {
      const { as, ae, bs, be } = hoursOf();
      renderTable(wall(ra.id, ts));
      if (as >= ae || bs >= be) {
        setChildren(meet, notice('The end of the working day must be later than its start.', 'error'));
        return;
      }
      const wa = wall(ra.id, ts);
      const base = toUtc(ra.id, { ...wa, h: 0, mi: 0 }).ts;
      // Score every half-hour start of the day in zone A.
      const slots = Array.from({ length: 48 }, (_, i) => {
        const t = base + i * 1800000;
        const a = wall(ra.id, t);
        const b = wall(rb.id, t);
        const oa = outside(a.h * 60 + a.mi, as, ae);
        const ob = outside(b.h * 60 + b.mi, bs, be);
        return { t, pa: oa, pb: ob, worst: Math.max(oa, ob), sum: oa + ob };
      });
      const range = (s: number, e: number, z: Zone) => {
        const x = wall(z.id, s);
        const y = wall(z.id, e);
        return `${clock(x.h, x.mi, h12)} to ${clock(y.h, y.mi, h12)} ${abbrOf(z, s)}`;
      };
      const good = slots.filter((s) => s.sum === 0);
      if (good.length) {
        const runs: { s: number; e: number }[] = [];
        for (const s of good) {
          const lastRun = runs[runs.length - 1];
          if (lastRun && lastRun.e === s.t) lastRun.e += 1800000;
          else runs.push({ s: s.t, e: s.t + 1800000 });
        }
        const total = (good.length * 30) / 60;
        const text = runs.map((r) => `${range(r.s, r.e, ra)} / ${range(r.s, r.e, rb)}`).join('\n');
        setChildren(
          meet,
          notice(`These working hours overlap for ${total} hour${total === 1 ? '' : 's'} on this date.`, 'success'),
          runs.map((r) => h('div', null, h('strong', null, range(r.s, r.e, ra)), h('div', { class: 'tk-hint' }, range(r.s, r.e, rb)))),
          row(copyButton(() => text, 'Copy meeting window')),
        );
      } else {
        const best = [...slots].sort((x, y) => x.worst - y.worst || x.sum - y.sum || x.t - y.t).slice(0, 3).sort((x, y) => x.t - y.t);
        const label = (p: number, place: string) => (p === 0 ? `inside ${place} hours` : `about ${durationText(Math.ceil(p / 30) * 30)} outside ${place} hours`);
        setChildren(
          meet,
          notice('These working days do not overlap. The start times below are the fairest compromise.', 'warn'),
          best.map((s) => h('div', null, h('strong', null, line(s.t)), h('div', { class: 'tk-hint' }, `${label(s.pa, pa())}, ${label(s.pb, pb())}`))),
          row(copyButton(() => best.map((s) => line(s.t)).join('\n'), 'Copy these times')),
        );
      }
    }

    const fdA = field('Date', dA);
    const ftA = field('Time', tA);
    const fdB = field('Date', dB);
    const ftB = field('Time', tB);
    const fsA = field('From', aStart);
    const fsB = field('From', bStart);
    root.append(
      stack(
        panel(
          { title: `${A} to ${B}`, actions: [clockSeg] },
          grid2(
            h('div', { class: 'tk-col' }, fdA, ftA, pickRule(za.rules, (z) => (ra = z), za.name)),
            h('div', { class: 'tk-col' }, fdB, ftB, pickRule(zb.rules, (z) => (rb = z), zb.name)),
          ),
          h('div', { style: 'margin-top:16px' }, big, sub),
          h('div', { class: 'tk-row', style: 'margin:12px 0' }, nowBtn, copyButton(() => sub.textContent ?? '', 'Copy both times')),
          stats,
          notes,
        ),
        panel(
          'Best meeting hours',
          h('div', { class: 'tk-options' }, fsA, field('to', aEnd), fsB, field('to', bEnd)),
          meet,
          h('div', { class: 'tk-hint' }, 'Only the clock is checked. Weekends and public holidays are up to you.'),
        ),
        panel(
          {
            title: '24 hour table for this date',
            actions: [
              button('CSV', {
                icon: 'download', size: 'sm', variant: 'ghost',
                onClick: () => downloadText(csv([heads(), ...csvRows]), `${slug}-${dateVal(wall(ra.id, ts))}.csv`, 'text/csv;charset=utf-8'),
              }),
            ],
          },
          tableBox,
        ),
      ),
    );
    render();
    // ?set=ta:15:00 (or tb for the right-hand clock) opens the page with that time filled in.
    for (const [side, el, t] of [['a', tA, presets().ta], ['b', tB, presets().tb]] as const) {
      if (!t || !/^\d{2}:\d{2}$/.test(t)) continue;
      el.value = t;
      edit(side);
    }
    const timer = setInterval(() => {
      const now = Math.floor(Date.now() / 60000) * 60000;
      if (live && now !== ts) {
        ts = now;
        render();
      }
    }, 5000);
    const stop = () => clearInterval(timer);
    ctx.signal.addEventListener('abort', stop);
    return stop;
  };
}

const PAIRS: Record<string, [string, string]> = {
  'ist-to-est': ['IST', 'EST'],
  'ist-to-pst': ['IST', 'PST'],
  'ist-to-gmt': ['IST', 'GMT'],
  'ist-to-cst': ['IST', 'CST'],
  'ist-to-gst-dubai': ['IST', 'GST'],
  'ist-to-sgt': ['IST', 'SGT'],
  'ist-to-aest': ['IST', 'AEST'],
  'ist-to-cet': ['IST', 'CET'],
  'est-to-ist': ['EST', 'IST'],
  'pst-to-ist': ['PST', 'IST'],
  'gmt-to-ist': ['GMT', 'IST'],
  'utc-to-ist': ['UTC', 'IST'],
  'utc-to-est': ['UTC', 'EST'],
  'est-to-gmt': ['EST', 'GMT'],
  'pst-to-est': ['PST', 'EST'],
  'cet-to-est': ['CET', 'EST'],
};
const map: Record<string, ToolMount> = {};
for (const [slug, [a, b]] of Object.entries(PAIRS)) map[slug] = zoneTool(slug, a, b);
export default map;
