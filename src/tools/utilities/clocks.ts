/** Live clocks: time zone converter with meeting planner, world clock, countdown to a date. */
import type { ToolMount } from '../types';
import { h, stack, panel, button, select, input, setChildren, persisted, toast, copyText, notice, field } from '../../lib/ui';
import { injectStyle, parseISODate, longDate } from './_kit';
import { presets } from '../../lib/preset';
import { zoneParts, fromZoneWall, zoneOptions, localTz, zoneCity, gmtLabel, tzOffset, pad } from './_time';

injectStyle(
  'clocks',
  `
.ub-tzrow{display:grid;grid-template-columns:minmax(140px,1.1fr) minmax(0,2.6fr) auto;gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--border)}
.ub-tzrow:first-child{border-top:0}
.ub-tzname{display:flex;flex-direction:column;min-width:0}
.ub-tzname b{font-size:.95rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ub-tzname span{font-size:.76rem;color:var(--text-3)}
.ub-tztime{font-size:1.35rem;font-weight:700;font-variant-numeric:tabular-nums}
.ub-tztime small{font-size:.75rem;font-weight:600;color:var(--text-3);margin-left:6px}
.ub-hourswrap{min-width:0}
.ub-hours{display:grid;grid-template-columns:repeat(24,minmax(22px,1fr));gap:2px;margin-top:6px;overflow-x:auto;padding-bottom:2px}
.ub-hours button{all:unset;cursor:pointer;text-align:center;font-size:.66rem;padding:5px 0;border-radius:4px;font-variant-numeric:tabular-nums;color:var(--text-2);background:var(--surface-3)}
.ub-hours button.work{background:color-mix(in srgb,#10b981 26%,var(--surface))}
.ub-hours button.edge{background:color-mix(in srgb,#f59e0b 22%,var(--surface))}
.ub-hours button.night{background:var(--surface-2);color:var(--text-3)}
.ub-hours button.sel{outline:2px solid var(--accent);outline-offset:-1px;color:var(--text);font-weight:700}
@media (max-width:760px){.ub-tzrow{grid-template-columns:1fr auto}.ub-tzrow .ub-hourswrap{grid-column:1/-1;order:3}}
.ub-wc{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
.ub-wcard{position:relative;border:1px solid var(--border);border-radius:var(--radius-lg);background:var(--surface);padding:14px;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center}
.ub-wcard .x{position:absolute;top:6px;right:6px}
.ub-wcard .t{font-size:1.6rem;font-weight:750;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.ub-wcard .c{font-weight:650}
.ub-wcard .m{font-size:.78rem;color:var(--text-3)}
.ub-wcard.night{background:linear-gradient(160deg,var(--surface-2),var(--surface))}
.ub-cd{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;text-align:center}
.ub-cd div{background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius-lg);padding:18px 8px}
.ub-cd b{display:block;font-size:clamp(2rem,6vw,3.6rem);font-weight:800;font-variant-numeric:tabular-nums;letter-spacing:-.03em;color:var(--accent);line-height:1.1}
.ub-cd span{font-size:.8rem;color:var(--text-3);text-transform:uppercase;letter-spacing:.06em;font-weight:600}
.ub-cdtitle{font-size:1.4rem;font-weight:750;text-align:center}
`,
);

const fmtTime = (p: { h: number; mi: number }, h12: boolean) =>
  h12 ? `${((p.h + 11) % 12) + 1}:${pad(p.mi)} ${p.h < 12 ? 'AM' : 'PM'}` : `${pad(p.h)}:${pad(p.mi)}`;
const relOffset = (tz: string, base: string, at: Date) => {
  const diff = tzOffset(tz, at) - tzOffset(base, at);
  if (!diff) return 'same time';
  const a = Math.abs(diff);
  return `${diff > 0 ? '+' : '−'}${Math.floor(a / 60)}${a % 60 ? ':' + pad(a % 60) : ''} h`;
};

// ---------------------------------------------------------------------------
const tzConverter: ToolMount = (root) => {
  const store = persisted('tz-converter', { zones: ['UTC', 'America/New_York', 'Europe/London', 'Asia/Kolkata', 'Asia/Tokyo'], h12: false });
  const st = store.get();
  const now = new Date();
  const opts = zoneOptions(now);
  const local = localTz();
  const lp = zoneParts(now, local);
  const dateIn = input({ type: 'date', value: `${lp.y}-${pad(lp.mo)}-${pad(lp.d)}`, onInput: () => render() });
  const timeIn = input({ type: 'time', value: `${pad(lp.h)}:${pad(lp.mi)}`, onInput: () => render() });
  const srcSel = select(opts, { value: local, onChange: () => render() });
  const addSel = select(opts, { value: 'Australia/Sydney' });
  const fmtSel = select([{ value: '24', label: '24-hour' }, { value: '12', label: '12-hour' }], {
    value: st.h12 ? '12' : '24',
    onChange: (v) => {
      st.h12 = v === '12';
      store.set(st);
      render();
    },
  });
  const list = h('div');
  const summary = h('div', { class: 'tk-hint', style: 'font-size:.9rem' });
  // ?set=time:15:00,from:Asia/Kolkata,to:Asia/Tokyo opens with that question filled in.
  const given = presets();
  const known = (z?: string) => !!z && opts.some((o) => (typeof o === 'string' ? o : o.value) === z);
  if (known(given.from)) {
    srcSel.value = given.from;
    const p = zoneParts(now, given.from);
    dateIn.value = `${p.y}-${pad(p.mo)}-${pad(p.d)}`;
    timeIn.value = /^\d{2}:\d{2}$/.test(given.time ?? '') ? given.time : `${pad(p.h)}:${pad(p.mi)}`;
  }
  if (known(given.to)) st.zones = [given.to, ...st.zones.filter((z) => z !== given.to)];

  function instant(): Date | null {
    const d = parseISODate(dateIn.value);
    const m = /^(\d{2}):(\d{2})/.exec(timeIn.value);
    if (!d || !m) return null;
    return fromZoneWall(d.getFullYear(), d.getMonth() + 1, d.getDate(), +m[1], +m[2], srcSel.value);
  }
  function setHour(hh: number) {
    timeIn.value = `${pad(hh)}:00`;
    render();
  }
  function render() {
    const t = instant();
    if (!t) {
      setChildren(list, notice('Choose a valid date and time.', 'warn'));
      return;
    }
    const src = srcSel.value;
    const sp = zoneParts(t, src);
    const srcDay = Date.UTC(sp.y, sp.mo - 1, sp.d);
    // day start (00:00 in the source zone)
    const dayStart = fromZoneWall(sp.y, sp.mo, sp.d, 0, 0, src);
    const zones = [src, ...st.zones.filter((z) => z !== src)];
    setChildren(
      list,
      zones.map((tz, idx) => {
        const p = zoneParts(t, tz);
        const dayShift = Math.round((Date.UTC(p.y, p.mo - 1, p.d) - srcDay) / 86400000);
        const hours = h(
          'div',
          { class: 'ub-hours' },
          Array.from({ length: 24 }, (_, i) => {
            const at = new Date(dayStart.getTime() + i * 3600000);
            const hp = zoneParts(at, tz);
            const cls = hp.h >= 9 && hp.h < 17 ? 'work' : (hp.h >= 7 && hp.h < 9) || (hp.h >= 17 && hp.h < 22) ? 'edge' : 'night';
            return h(
              'button',
              {
                type: 'button',
                class: cls + (i === sp.h ? ' sel' : ''),
                title: `${zoneCity(src)} ${pad(i)}:00 → ${zoneCity(tz)} ${fmtTime(hp, st.h12)}`,
                onClick: () => setHour(i),
              },
              (st.h12 ? `${((hp.h + 11) % 12) + 1}` : String(hp.h)) + (hp.mi === 30 ? '½' : hp.mi === 45 ? '¾' : hp.mi === 15 ? '¼' : '') + (st.h12 ? (hp.h < 12 ? 'a' : 'p') : ''),
            );
          }),
        );
        return h(
          'div',
          { class: 'ub-tzrow' },
          h(
            'div',
            { class: 'ub-tzname' },
            h('b', { title: tz }, zoneCity(tz) + (idx === 0 ? ' (source)' : '')),
            h('span', null, `${gmtLabel(p.offset)} · ${relOffset(tz, src, t)}`),
          ),
          h(
            'div',
            { class: 'ub-hourswrap' },
            h(
              'div',
              { class: 'ub-tztime' },
              fmtTime(p, st.h12),
              h('small', null, new Date(Date.UTC(p.y, p.mo - 1, p.d)).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }) + (dayShift ? ` (${dayShift > 0 ? '+' : ''}${dayShift} day)` : '')),
            ),
            hours,
          ),
          idx === 0
            ? h('span')
            : button('', {
                size: 'sm',
                variant: 'ghost',
                icon: 'x',
                title: 'Remove',
                onClick: () => {
                  st.zones = st.zones.filter((z) => z !== tz);
                  store.set(st);
                  render();
                },
              }),
        );
      }),
    );
    summary.textContent = `${fmtTime(sp, st.h12)} in ${zoneCity(src)} is ` + zones.slice(1).map((tz) => `${fmtTime(zoneParts(t, tz), st.h12)} in ${zoneCity(tz)}`).join(', ') + '.';
  }

  const nowBtn = button('Now', {
    icon: 'clock',
    onClick: () => {
      const p = zoneParts(new Date(), srcSel.value);
      dateIn.value = `${p.y}-${pad(p.mo)}-${pad(p.d)}`;
      timeIn.value = `${pad(p.h)}:${pad(p.mi)}`;
      render();
    },
  });
  const addBtn = button('Add', {
    icon: 'plus',
    variant: 'primary',
    onClick: () => {
      if (!st.zones.includes(addSel.value)) st.zones.push(addSel.value);
      store.set(st);
      render();
    },
  });
  const copyBtn = button('Copy summary', { size: 'sm', icon: 'copy', onClick: async () => (await copyText(summary.textContent ?? ''), toast('Copied')) });

  root.append(
    stack(
      panel(
        null,
        h(
          'div',
          { class: 'tk-options' },
          field('Date', dateIn),
          field('Time', timeIn),
          h('div', { class: 'tk-field w-lg' }, h('span', { class: 'tk-label' }, 'In time zone'), srcSel),
          h('div', { class: 'tk-field', style: 'flex:0 0 auto' }, h('span', { class: 'tk-label' }, ' '), nowBtn),
          h('div', { class: 'tk-field w-sm' }, h('span', { class: 'tk-label' }, 'Format'), fmtSel),
        ),
      ),
      panel(
        { title: 'Converted times & meeting planner', actions: [copyBtn] },
        h('div', { class: 'tk-hint' }, 'Click an hour to pick it. Green = 9–17 working hours, amber = early/late, grey = night.'),
        list,
        summary,
      ),
      panel('Add a time zone', h('div', { class: 'tk-row' }, h('div', { style: 'flex:1 1 280px' }, addSel), addBtn)),
    ),
  );
  render();
};

// ---------------------------------------------------------------------------
function analog(p: { h: number; mi: number; s: number }, size = 96): SVGSVGElement {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  const hand = (deg: number, len: number, w: number, color: string) =>
    `<line x1="50" y1="50" x2="${50 + len * Math.sin((deg * Math.PI) / 180)}" y2="${50 - len * Math.cos((deg * Math.PI) / 180)}" stroke-width="${w}" stroke-linecap="round" style="stroke:${color}"/>`;
  let ticks = '';
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 * Math.PI) / 180;
    ticks += `<line x1="${50 + 40 * Math.sin(a)}" y1="${50 - 40 * Math.cos(a)}" x2="${50 + 45 * Math.sin(a)}" y2="${50 - 45 * Math.cos(a)}" stroke-width="${i % 3 ? 1.5 : 3}" style="stroke:var(--text-3)"/>`;
  }
  svg.innerHTML = `<circle cx="50" cy="50" r="48" style="fill:var(--surface-2);stroke:var(--border)" stroke-width="2"/>${ticks}${hand(((p.h % 12) + p.mi / 60) * 30, 24, 4.5, 'var(--text)')}${hand((p.mi + p.s / 60) * 6, 35, 3, 'var(--text)')}${hand(p.s * 6, 38, 1.5, 'var(--accent)')}<circle cx="50" cy="50" r="3" style="fill:var(--accent)"/>`;
  return svg;
}
const worldClock: ToolMount = (root, ctx) => {
  const store = persisted('world-clock', { zones: ['America/New_York', 'Europe/London', 'Asia/Kolkata', 'Asia/Tokyo', 'Australia/Sydney', 'America/Los_Angeles'], h12: false, seconds: true });
  const st = store.get();
  const local = localTz();
  const grid = h('div', { class: 'ub-wc' });
  const addSel = select(zoneOptions(), { value: 'Europe/Paris' });
  const fmtSel = select([{ value: '24', label: '24-hour' }, { value: '12', label: '12-hour' }], {
    value: st.h12 ? '12' : '24',
    onChange: (v) => {
      st.h12 = v === '12';
      store.set(st);
      build();
    },
  });
  let cards: { tz: string; t: HTMLElement; d: HTMLElement; clock: HTMLElement; card: HTMLElement }[] = [];
  function build() {
    const zones = [local, ...st.zones.filter((z) => z !== local)];
    cards = zones.map((tz, i) => {
      const t = h('div', { class: 't' });
      const d = h('div', { class: 'm' });
      const clock = h('div');
      const card = h(
        'div',
        { class: 'ub-wcard' },
        i === 0
          ? null
          : h(
              'span',
              { class: 'x' },
              button('', {
                size: 'sm',
                variant: 'ghost',
                icon: 'x',
                title: 'Remove',
                onClick: () => {
                  st.zones = st.zones.filter((z) => z !== tz);
                  store.set(st);
                  build();
                },
              }),
            ),
        clock,
        h('div', { class: 'c' }, i === 0 ? `${zoneCity(tz)} (you)` : zoneCity(tz)),
        t,
        d,
      );
      return { tz, t, d, clock, card };
    });
    setChildren(grid, cards.map((c) => c.card));
    tick();
  }
  function tick() {
    const now = new Date();
    for (const c of cards) {
      const p = zoneParts(now, c.tz);
      const base = st.h12 ? `${((p.h + 11) % 12) + 1}:${pad(p.mi)}` : `${pad(p.h)}:${pad(p.mi)}`;
      c.t.textContent = base + (st.seconds ? `:${pad(p.s)}` : '') + (st.h12 ? (p.h < 12 ? ' AM' : ' PM') : '');
      c.d.textContent = `${new Date(Date.UTC(p.y, p.mo - 1, p.d)).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })} · ${gmtLabel(p.offset)} · ${relOffset(c.tz, local, now)}`;
      c.card.classList.toggle('night', p.h < 6 || p.h >= 20);
      setChildren(c.clock, analog(p));
    }
  }
  const timer = setInterval(tick, 1000);
  ctx.signal.addEventListener('abort', () => clearInterval(timer));
  const addBtn = button('Add city', {
    icon: 'plus',
    variant: 'primary',
    onClick: () => {
      if (!st.zones.includes(addSel.value) && addSel.value !== local) st.zones.push(addSel.value);
      store.set(st);
      build();
    },
  });
  root.append(
    stack(
      panel({ title: 'World clock', actions: [fmtSel] }, grid),
      panel('Add a city or time zone', h('div', { class: 'tk-row' }, h('div', { style: 'flex:1 1 280px' }, addSel), addBtn)),
    ),
  );
  fmtSel.style.width = 'auto';
  build();
  return () => clearInterval(timer);
};

// ---------------------------------------------------------------------------
const countdown: ToolMount = (root, ctx) => {
  const params = new URLSearchParams(location.search);
  const store = persisted('countdown', { name: 'New Year', date: `${new Date().getFullYear() + 1}-01-01`, time: '00:00' });
  const st = store.get();
  if (params.get('d')) {
    st.date = params.get('d')!;
    st.time = params.get('t') ?? '00:00';
    st.name = params.get('n') ?? '';
  }
  const nameIn = input({ value: st.name, placeholder: 'Event name', onInput: () => save() });
  const dateIn = input({ type: 'date', value: st.date, onInput: () => save() });
  const timeIn = input({ type: 'time', value: st.time, onInput: () => save() });
  const title = h('div', { class: 'ub-cdtitle' });
  const when = h('div', { class: 'tk-hint', style: 'text-align:center' });
  const tiles = ['Days', 'Hours', 'Minutes', 'Seconds'].map((l) => {
    const b = h('b', null, '0');
    return { b, el: h('div', null, b, h('span', null, l)) };
  });
  const extra = h('div', { class: 'tk-hint', style: 'text-align:center' });
  const done = h('div');
  let fired = false;
  // Sound is only allowed after a tap, so get it ready on the first one.
  let ac: AudioContext | null = null;
  const unlock = () => {
    try {
      ac ??= new AudioContext();
      if (ac.state !== 'running') void ac.resume();
    } catch {
      /* audio not available */
    }
  };
  root.addEventListener('click', unlock);
  function target(): Date | null {
    const d = parseISODate(dateIn.value);
    const m = /^(\d{2}):(\d{2})/.exec(timeIn.value || '00:00');
    if (!d) return null;
    if (m) d.setHours(+m[1], +m[2], 0, 0);
    return d;
  }
  function save() {
    st.name = nameIn.value;
    st.date = dateIn.value;
    st.time = timeIn.value;
    store.set(st);
    fired = false;
    tick();
  }
  function tick() {
    const t = target();
    title.textContent = nameIn.value.trim() ? `Countdown to ${nameIn.value.trim()}` : 'Countdown';
    if (!t) {
      when.textContent = 'Choose a date.';
      return;
    }
    when.textContent = `${longDate(t)} at ${t.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} (your local time)`;
    let ms = t.getTime() - Date.now();
    const past = ms < 0;
    ms = Math.abs(ms);
    const s = Math.floor(ms / 1000);
    const vals = [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60];
    tiles.forEach((tl, i) => (tl.b.textContent = i === 0 ? String(vals[i]) : pad(vals[i])));
    extra.textContent = past
      ? `This was ${vals[0]} days ago.`
      : `That is ${(ms / 3600000).toLocaleString('en-US', { maximumFractionDigits: 0 })} hours, ${(s / 604800).toLocaleString('en-US', { maximumFractionDigits: 1 })} weeks or ${s.toLocaleString('en-US')} seconds.`;
    if (past && !fired && Date.now() - t.getTime() < 5000) {
      fired = true;
      setChildren(done, notice(`${nameIn.value || 'The countdown'} has arrived!`, 'success'));
      try {
        const ctx = (ac ??= new AudioContext());
        [0, 0.25, 0.5].forEach((dt) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.frequency.value = 880;
          g.gain.setValueAtTime(0.2, ctx.currentTime + dt);
          g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dt + 0.2);
          o.connect(g).connect(ctx.destination);
          o.start(ctx.currentTime + dt);
          o.stop(ctx.currentTime + dt + 0.22);
        });
      } catch {
        /* audio not available */
      }
    } else if (!past) setChildren(done);
  }
  const share = button('Copy share link', {
    icon: 'link',
    onClick: async () => {
      const u = new URL(location.href);
      u.search = '';
      u.searchParams.set('d', dateIn.value);
      u.searchParams.set('t', timeIn.value || '00:00');
      if (nameIn.value.trim()) u.searchParams.set('n', nameIn.value.trim());
      await copyText(u.toString());
      toast('Link copied. The countdown is stored in the link itself.');
    },
  });
  const y = new Date().getFullYear();
  const presets: [string, string][] = [
    ['New Year', `${y + 1}-01-01`],
    ['Christmas', `${new Date() > new Date(y, 11, 25) ? y + 1 : y}-12-25`],
    ['Halloween', `${new Date() > new Date(y, 9, 31) ? y + 1 : y}-10-31`],
    ['Valentine’s Day', `${new Date() > new Date(y, 1, 14) ? y + 1 : y}-02-14`],
  ];
  const presetRow = h(
    'div',
    { class: 'tk-row' },
    h('span', { class: 'tk-hint' }, 'Quick:'),
    presets.map(([n, d]) =>
      button(n, {
        size: 'sm',
        variant: 'ghost',
        onClick: () => {
          nameIn.value = n;
          dateIn.value = d;
          timeIn.value = '00:00';
          save();
        },
      }),
    ),
  );
  root.append(
    stack(
      panel(
        null,
        h('div', { class: 'tk-options' }, field('Event', nameIn), field('Date', dateIn), field('Time', timeIn)),
        presetRow,
      ),
      panel({ title: '', actions: [share] }, title, when, h('div', { class: 'ub-cd' }, tiles.map((t) => t.el)), extra, done),
    ),
  );
  const timer = setInterval(tick, 250);
  ctx.signal.addEventListener('abort', () => clearInterval(timer));
  tick();
  return () => clearInterval(timer);
};

export default {
  'timezone-converter': tzConverter,
  'world-clock': worldClock,
  'countdown-timer': countdown,
};
