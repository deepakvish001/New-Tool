/** Choghadiya and the other traditional parts of the day, and sunrise and sunset for a place. All sums run on the device. */
import { h, stack, panel, button, busy, field, input, notice, persisted, row, select, setChildren, statGrid, toast, copyText, downloadBlob, downloadText, type Child } from '../../lib/ui';
import type { ToolContext, ToolMount } from '../types';
import { injectStyle } from '../utilities/_kit';
import riseIcon from 'lucide-static/dist/esm/icons/sunrise.mjs';
import setIcon from 'lucide-static/dist/esm/icons/sunset.mjs';
import { loadFonts, type Surf } from '../documents/_docs-draw';
import type { Doc } from '../documents/_docs-studio';
import { pageJpg, printDoc } from './_cards-print';
import { TOWNS, type Town } from './_family-towns';
import { addDays, elongation, lit, local, nextPhase, okZone, panchang, phaseOf, sunDay, type Cho, type PanchangDay, type Place, type Planet, type SunDay } from './_family-sun';

injectStyle(
  'family-sun',
  `
.fs{display:flex;flex-direction:column;gap:12px}
.fs :is(.tk-col,.tk-panel)>div:empty{display:none}
.fs-top{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:12px 16px;align-items:start}
.fs-day{display:grid;grid-template-columns:44px minmax(0,1fr) 44px auto;gap:6px;align-items:center}
.fs-pick{position:relative}
.fs-pick .list{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:30;max-height:320px;overflow:auto;padding:5px;border-radius:15px;background:var(--surface);box-shadow:0 0 0 1.5px var(--border),var(--shadow-lg)}
.fs-pick .list button{display:flex;justify-content:space-between;gap:12px;width:100%;min-height:44px;align-items:center;padding:6px 11px;border:0;border-radius:11px;background:none;color:var(--text);font:600 1rem/1.25 var(--font);text-align:left;cursor:pointer}
.fs-pick .list button small{font-weight:400;font-size:.9rem;color:var(--text-2);text-align:right}
.fs-pick .list button:is(:hover,[aria-selected=true]){background:var(--tint);color:var(--ink)}
.fs-own{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px;margin-top:8px}
.fs-own>:nth-child(3){grid-column:1/-1}
.fs-now{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 18px;align-items:end;padding:18px 20px;border-radius:var(--radius-lg);background:var(--deep);color:#fff}
.fs-now .k{font-size:1rem;opacity:.86}
.fs-now .n{font:600 clamp(2.2rem,1.7rem + 2vw,3.2rem)/1.05 var(--display)}
.fs-now .t{font-variant-numeric:tabular-nums;font-size:1.08rem}
.fs-now .c{text-align:right}
.fs-now .c b{display:block;font:600 clamp(1.7rem,1.3rem + 1.4vw,2.4rem)/1.1 var(--display);font-variant-numeric:tabular-nums}
.fs-now .next{grid-column:1/-1;opacity:.92}
.fs-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start}
.fs-list{display:flex;flex-direction:column;gap:5px}
.fs-list>div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:center;min-height:50px;padding:7px 13px;border-radius:14px;background:var(--card);box-shadow:inset 5px 0 0 var(--tone,transparent)}
.fs-list>div>b{font-weight:600;font-size:1.05rem}
.fs-list>div>b small{font-weight:400;font-size:.9rem;color:var(--text-2);margin-left:6px}
.fs-list .t{font-variant-numeric:tabular-nums;white-space:nowrap;text-align:right}
.fs-list .t small{display:block;font-size:.84rem;color:var(--text-3);line-height:1.2}
.fs-list>.good{--tone:var(--success)}
.fs-list>.mid{--tone:var(--info)}
.fs-list>.off{--tone:var(--danger)}
.fs-list>.on{background:var(--pick);color:var(--pick-ink)}
.fs-list>.on small{color:inherit!important}
.fs-list>.past{opacity:.84}
.fs-key{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:.92rem;color:var(--text-2)}
.fs-key span{display:inline-flex;align-items:center;gap:7px}
.fs-key i{width:11px;height:11px;border-radius:4px}
.fs-hora{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:5px;margin-top:8px}
.fs-hora>div{display:flex;flex-direction:column;padding:8px 12px;border-radius:12px;background:var(--card);line-height:1.35}
.fs-hora>div.on{background:var(--pick);color:var(--pick-ink)}
.fs-hora b{font-weight:600}.fs-hora span{font-variant-numeric:tabular-nums;font-size:.93rem}
.fs-big{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.fs-big>div{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 14px;align-items:center;padding:18px 20px;border-radius:var(--radius-lg);background:var(--surface)}
.fs-ic{grid-row:1/3;display:inline-flex;color:var(--cat)}.fs-ic svg{width:2.6rem;height:2.6rem}
.fs-big b{font:600 clamp(1.7rem,1.3rem + 1.9vw,2.7rem)/1.1 var(--display);font-variant-numeric:tabular-nums;white-space:nowrap}
.fs-bar{position:relative;height:42px;border-radius:14px;overflow:hidden}
.fs-bar i{position:absolute;top:0;bottom:0;width:3px;margin-left:-1.5px;background:var(--danger);box-shadow:0 0 0 1.5px #fff}
.fs-hours{display:flex;justify-content:space-between;font-size:.84rem;color:var(--text-3);font-variant-numeric:tabular-nums;margin-top:4px}
.fs-rows{display:flex;flex-direction:column}
.fs-rows>div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 14px;padding:9px 0;border-bottom:1px solid var(--border)}
.fs-rows>div:last-child{border-bottom:0}
.fs-rows .t{font-variant-numeric:tabular-nums;text-align:right;font-weight:600}
.fs-moon{display:flex;align-items:center;gap:16px}
.fs-moon svg{flex:none;width:86px;height:86px}
.fs-table{max-height:none!important}
.fs-table :is(th,td){font-variant-numeric:tabular-nums}
.fs-table tr.on td{background:var(--tint)}
@media(max-width:760px){.fs{gap:8px}.fs-top,.fs-two{grid-template-columns:minmax(0,1fr)}.fs-two{gap:8px}.fs-big{gap:8px}.fs-big>div{grid-template-columns:minmax(0,1fr);padding:14px}.fs-ic{grid-row:auto}.fs-ic svg{width:1.9rem;height:1.9rem}.fs .tk-btn{min-height:44px}.fs-now{padding:16px}.fs-table :is(th,td){padding:9px 8px;font-size:.92rem}}
`,
);

type Lang = 'en' | 'hi';
const L = (): Lang => (document.documentElement.lang === 'hi' ? 'hi' : 'en');
type Two = Record<Lang, string>;
type Tone = 'good' | 'mid' | 'off';
const CHO: Record<Cho, Two & { tone: Tone }> = {
  amrit: { en: 'Amrit', hi: 'अमृत', tone: 'good' },
  shubh: { en: 'Shubh', hi: 'शुभ', tone: 'good' },
  labh: { en: 'Labh', hi: 'लाभ', tone: 'good' },
  char: { en: 'Char', hi: 'चर', tone: 'mid' },
  udveg: { en: 'Udveg', hi: 'उद्वेग', tone: 'off' },
  kaal: { en: 'Kaal', hi: 'काल', tone: 'off' },
  rog: { en: 'Rog', hi: 'रोग', tone: 'off' },
};
const TONE: Record<Tone, Two> = { good: { en: 'counted as good', hi: 'शुभ माना जाता है' }, mid: { en: 'counted as medium', hi: 'सामान्य माना जाता है' }, off: { en: 'usually avoided', hi: 'आमतौर पर टाला जाता है' } };
const PLANET: Record<Planet, Two> = {
  sun: { en: 'Sun (Surya)', hi: 'सूर्य' }, moon: { en: 'Moon (Chandra)', hi: 'चंद्र' }, mars: { en: 'Mars (Mangal)', hi: 'मंगल' }, mercury: { en: 'Mercury (Budh)', hi: 'बुध' },
  jupiter: { en: 'Jupiter (Guru)', hi: 'गुरु' }, venus: { en: 'Venus (Shukra)', hi: 'शुक्र' }, saturn: { en: 'Saturn (Shani)', hi: 'शनि' },
};
const SPECIAL = {
  rahu: { en: 'Rahu kaal', hi: 'राहु काल' }, yama: { en: 'Yamaganda', hi: 'यमगंड' }, gulika: { en: 'Gulika kaal', hi: 'गुलिक काल' }, abhijit: { en: 'Abhijit muhurat', hi: 'अभिजित मुहूर्त' },
} satisfies Record<string, Two>;
const PHASE: Two[] = [
  { en: 'New moon (Amavasya)', hi: 'अमावस्या' }, { en: 'Waxing crescent', hi: 'बढ़ता चाँद' }, { en: 'First quarter', hi: 'पहली चौथाई (आधा चाँद)' }, { en: 'Waxing, more than half', hi: 'बढ़ता चाँद, आधे से ज़्यादा' },
  { en: 'Full moon (Purnima)', hi: 'पूर्णिमा' }, { en: 'Waning, more than half', hi: 'घटता चाँद, आधे से ज़्यादा' }, { en: 'Last quarter', hi: 'आख़िरी चौथाई (आधा चाँद)' }, { en: 'Waning crescent', hi: 'घटता चाँद' },
];
const W = {
  en: { cho: 'Choghadiya', day: 'Day', night: 'Night', rise: 'Sunrise', set: 'Sunset', noon: 'Solar noon', len: 'Day length', date: 'Date', other: 'Other times', next: 'next day', made: 'Made on Tuloza', sun: 'Sunrise and sunset', never: 'none', h: 'h', m: 'min', wed: 'not used on Wednesdays' },
  hi: { cho: 'चौघड़िया', day: 'दिन', night: 'रात', rise: 'सूर्योदय', set: 'सूर्यास्त', noon: 'सूर्य का मध्याह्न', len: 'दिन की लंबाई', date: 'तारीख', other: 'दूसरे समय', next: 'अगले दिन', made: 'Tuloza पर बनाया गया', sun: 'सूर्योदय और सूर्यास्त', never: 'नहीं', h: 'घंटे', m: 'मिनट', wed: 'बुधवार को नहीं माना जाता' },
};
const pic = (svg: string) => h('span', { class: 'fs-ic', html: svg, 'aria-hidden': 'true' });
const raw = (t: Child, cls?: string) => h('span', { 'data-no-translate': '', class: cls }, t);
const locale = (l: Lang) => (l === 'hi' ? 'hi-IN' : 'en-IN');

/** "6:42 am", rounded to the nearest minute. */
export function clock(ms: number, tz: string): string {
  if (Number.isNaN(ms)) return '–';
  const { min } = local(Math.round(ms / 6e4) * 6e4, tz);
  return `${((Math.floor(min / 60) + 11) % 12) + 1}:${String(min % 60).padStart(2, '0')} ${min < 720 ? 'am' : 'pm'}`;
}
const longDate = (d: string, l: Lang) => new Date(`${d}T00:00:00Z`).toLocaleDateString(locale(l), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const shortDate = (d: string, l: Lang) => new Date(`${d}T00:00:00Z`).toLocaleDateString(locale(l), { weekday: 'short', day: 'numeric', month: l === 'hi' ? 'long' : 'short', timeZone: 'UTC' });
const hours = (min: number, l: Lang) => `${Math.floor(Math.round(min) / 60)} ${W[l].h} ${Math.round(min) % 60} ${W[l].m}`;
const okDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= '1950-01-01' && d <= '2100-12-31' && !Number.isNaN(Date.parse(d));

// ---------------------------------------------------------------------------
// Place and date
// ---------------------------------------------------------------------------
interface Pick extends Place {
  name: string;
}
const fromTown = (t: Town): Pick => ({ name: L() === 'hi' ? t.hi : t.en, lat: t.lat, lon: t.lon, tz: t.tz });
const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u093c]/g, '').replace(/\s+/g, ' ').trim();
/** Old and English names people still type. */
const OLD: Record<string, string> = { bombay: 'Mumbai', calcutta: 'Kolkata', madras: 'Chennai', bangalore: 'Bengaluru', banaras: 'Varanasi', benares: 'Varanasi', kashi: 'Varanasi', allahabad: 'Prayagraj', baroda: 'Vadodara', gurgaon: 'Gurugram', trivandrum: 'Thiruvananthapuram', cochin: 'Kochi', calicut: 'Kozhikode', mysore: 'Mysuru', mangalore: 'Mangaluru', hubli: 'Hubballi', belgaum: 'Belagavi', pondicherry: 'Puducherry', delhi: 'New Delhi', simla: 'Shimla', poona: 'Pune', vizag: 'Visakhapatnam', trichy: 'Tiruchirappalli', gulbarga: 'Kalaburagi', faizabad: 'Ayodhya', narmadapuram: 'Hoshangabad', gauhati: 'Guwahati', bellary: 'Ballari', bijapur: 'Vijayapura', shimoga: 'Shivamogga', tuticorin: 'Thoothukudi', 'दिल्ली': 'New Delhi', 'बनारस': 'Varanasi', 'काशी': 'Varanasi', 'इलाहाबाद': 'Prayagraj', 'बड़ौदा': 'Vadodara', 'गुड़गांव': 'Gurugram', 'औरंगाबाद': 'Chhatrapati Sambhajinagar (Aurangabad)' };
export function findTowns(q: string): Town[] {
  const s = plain(q);
  if (!s) return [];
  const old = Object.entries(OLD).filter(([k]) => plain(k).startsWith(s)).map(([, v]) => TOWNS.find((t) => t.en === v)!);
  const score = (t: Town) => (plain(t.en).startsWith(s) || plain(t.hi).startsWith(s) ? 0 : plain(t.en).includes(s) || plain(t.hi).includes(s) ? 1 : plain(t.state).startsWith(s) || plain(t.stateHi).startsWith(s) ? 2 : 9);
  const hit = TOWNS.map((t) => ({ t, n: score(t) })).filter((x) => x.n < 9).sort((a, b) => a.n - b.n).map((x) => x.t);
  return [...new Set([...old, ...hit])].slice(0, 40);
}
function zones(): string[] {
  try {
    const all = (Intl as any).supportedValuesOf('timeZone') as string[];
    return all.includes('Asia/Kolkata') ? all : ['Asia/Kolkata', ...all.filter((z) => z !== 'Asia/Calcutta')];
  } catch {
    return [...new Set(TOWNS.map((t) => t.tz))];
  }
}
const myZone = () => {
  const z = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return z === 'Asia/Calcutta' || !z ? 'Asia/Kolkata' : z;
};

const MINE: Two = { en: 'My place', hi: 'मेरी जगह' };
interface State {
  place: Pick;
  /** '' follows today. */
  date: string;
}
/** Place, own coordinates and date. Calls draw() after every change. */
function chooser(st: State, draw: () => void): { el: HTMLElement; sync(date: string): void } {
  const page = L();
  const store = persisted<Partial<Pick> | null>('sun-place', null);
  const s = store.get();
  if (s && typeof s === 'object' && Number.isFinite(s.lat) && Number.isFinite(s.lon) && Math.abs(s.lat!) <= 90 && Math.abs(s.lon!) <= 180 && typeof s.tz === 'string' && okZone(s.tz)) {
    const t = TOWNS.find((x) => x.lat === s.lat && x.lon === s.lon);
    // Found by the phone while the page was in the other language.
    const mine = s.name === MINE.en || s.name === MINE.hi;
    st.place = t ? fromTown(t) : { name: mine ? MINE[page] : typeof s.name === 'string' ? s.name.slice(0, 60) : `${s.lat}, ${s.lon}`, lat: s.lat!, lon: s.lon!, tz: s.tz };
  }
  const msg = h('div');
  const set = (p: Pick) => {
    st.place = p;
    store.set(p);
    box.value = p.name;
    lat.value = String(p.lat);
    lon.value = String(p.lon);
    if (![...tz.options].some((o) => o.value === p.tz)) tz.append(h('option', { value: p.tz }, p.tz));
    tz.value = p.tz;
    setChildren(msg);
    draw();
  };
  // ----- search box
  const list = h('div', { class: 'list', role: 'listbox', id: 'fs-towns', hidden: true, 'data-no-translate': '' });
  let hits: Town[] = [];
  let at = -1;
  const close = () => {
    list.hidden = true;
    box.setAttribute('aria-expanded', 'false');
  };
  const choose = (t: Town) => {
    close();
    set(fromTown(t));
  };
  const show = (q: string) => {
    hits = q.trim() ? findTowns(q) : TOWNS.filter((t) => ['New Delhi', 'Mumbai', 'Kolkata', 'Chennai', 'Bengaluru', 'Hyderabad', 'Ahmedabad', 'Pune', 'Jaipur', 'Lucknow', 'Patna', 'Bhopal', 'Varanasi', 'Indore'].includes(t.en));
    at = -1;
    setChildren(
      list,
      hits.length
        ? hits.map((t) => h('button', { type: 'button', role: 'option', tabindex: -1, onMousedown: (e: Event) => e.preventDefault(), onClick: () => choose(t) }, h('span', null, page === 'hi' ? t.hi : t.en), h('small', null, page === 'hi' ? t.stateHi : t.state)))
        : h('div', { class: 'tk-hint', style: 'padding:10px' }, page === 'hi' ? 'यह शहर सूची में नहीं है। पास का बड़ा शहर चुनें या अपने निर्देशांक लिखें।' : 'This town is not in the list. Choose the nearest larger town or type your coordinates.'),
    );
    list.hidden = false;
    box.setAttribute('aria-expanded', 'true');
  };
  const box = input({
    value: st.place.name,
    placeholder: page === 'hi' ? 'शहर का नाम लिखें' : 'Type a town',
    onInput: show,
    attrs: { autocomplete: 'off', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'fs-towns', 'aria-label': 'Town' },
  });
  box.addEventListener('focus', () => {
    box.select();
    show('');
  });
  box.addEventListener('blur', () => {
    close();
    box.value = st.place.name;
  });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') return close();
    if (e.key === 'Enter' && hits.length && !list.hidden) {
      e.preventDefault();
      choose(hits[Math.max(0, at)]);
      box.blur();
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    at = Math.max(0, Math.min(hits.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1)));
    [...list.children].forEach((c, i) => c.setAttribute('aria-selected', String(i === at)));
    (list.children[at] as HTMLElement | undefined)?.scrollIntoView({ block: 'nearest' });
  });
  // ----- own coordinates
  const own = () => {
    // Hindi digits, a degree sign, or both numbers copied together from a map.
    for (const el of [lat, lon]) el.value = el.value.replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x966)).replace(/[°\s]/g, '');
    const both = /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(lat.value);
    if (both) [lat.value, lon.value] = [both[1], both[2]];
    const [a, b] = [Number(lat.value), Number(lon.value)];
    if (!lat.value.trim() || !lon.value.trim() || !(Math.abs(a) <= 90) || !(Math.abs(b) <= 180)) return setChildren(msg, notice('Latitude goes from -90 to 90 and longitude from -180 to 180, for example 26.85 and 80.95.', 'error'));
    const near = TOWNS.find((t) => t.lat === a && t.lon === b);
    set({ name: near ? fromTown(near).name : `${a}, ${b}`, lat: a, lon: b, tz: tz.value });
  };
  const lat = input({ value: st.place.lat, attrs: { inputmode: 'text', autocomplete: 'off' }, onChange: own });
  const lon = input({ value: st.place.lon, attrs: { inputmode: 'text', autocomplete: 'off' }, onChange: own });
  const tz = select(zones(), { value: st.place.tz, onChange: own, attrs: { 'data-no-translate': '' } });
  if (tz.value !== st.place.tz) {
    tz.append(h('option', { value: st.place.tz }, st.place.tz));
    tz.value = st.place.tz;
  }
  const here: HTMLButtonElement = button('Use my place', {
    icon: 'map-pin',
    title: 'Asks your phone for its position. It stays on this device.',
    onClick: () => {
      if (!navigator.geolocation) return setChildren(msg, notice('This browser can not give a position. Choose a town.', 'error'));
      void busy(here, () =>
        new Promise<void>((res) =>
          navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
              const [a, b] = [Math.round(coords.latitude * 1000) / 1000, Math.round(coords.longitude * 1000) / 1000];
              set({ name: MINE[page], lat: a, lon: b, tz: myZone() });
              res();
            },
            (e) => {
              setChildren(msg, notice(e.code === 1 ? 'The position was not allowed. Choose a town, or allow the position for this site in the browser settings.' : 'The position could not be found. Go near a window or choose a town.', 'error'));
              res();
            },
            { timeout: 20000, maximumAge: 6e5 },
          ),
        ),
      );
    },
  });
  // ----- date
  const today = () => local(Date.now(), st.place.tz).date;
  let shown = today();
  const date = input({ type: 'date', value: shown, min: '1950-01-01', max: '2100-12-31', attrs: { 'aria-label': 'Date' }, onChange: (v) => {
    if (!okDate(v)) return void (date.value = shown);
    st.date = v;
    draw();
  } });
  const step = (n: number) => () => {
    const d = addDays(shown, n);
    if (!okDate(d)) return;
    st.date = d;
    draw();
  };
  const el = panel(
    null,
    h(
      'div',
      { class: 'fs-top' },
      field('Town', h('div', { class: 'fs-pick' }, box, list)),
      field('Date', h('div', { class: 'fs-day' }, button('', { icon: 'chevron-left', title: 'Day before', onClick: step(-1) }), date, button('', { icon: 'chevron-right', title: 'Next day', onClick: step(1) }), button('Today', { variant: 'ghost', onClick: () => ((st.date = ''), draw()) }))),
    ),
    h('div', { class: 'tk-col' },
      row(here),
      msg,
      h('details', null, h('summary', null, 'Own coordinates and time zone'), h('div', { class: 'fs-own' }, field('Latitude (north is plus)', lat), field('Longitude (east is plus)', lon), field('Time zone', tz))),
    ),
  );
  return {
    el,
    sync(d) {
      shown = d;
      if (date.value !== d) date.value = d;
    },
  };
}

const share = (o: { text: () => string; doc: () => Doc; file: () => string }) => {
  const act = (label: string, ic: string, fn: () => Promise<unknown>) => {
    const b: HTMLButtonElement = button(label, { icon: ic, onClick: () => busy(b, fn).catch((e) => toast(e?.message ?? String(e), 'error', 4000)) });
    return b;
  };
  return row(
    button('WhatsApp', { icon: 'phone', variant: 'primary', title: 'Opens WhatsApp with the text ready. You press send.', onClick: () => window.open(`https://wa.me/?text=${encodeURIComponent(o.text())}`, '_blank', 'noopener') }),
    button('Copy text', { icon: 'copy', onClick: async () => (await copyText(o.text()), toast('Copied')) }),
    act('Picture', 'image', async () => (await loadFonts(), downloadBlob(await pageJpg(o.doc(), 0, 220), `${o.file()}.jpg`))),
    act('Print', 'printer', async () => (await loadFonts(), printDoc(o.doc()))),
  );
};
const placeLine = (p: Pick) => `${p.name}${p.tz === 'Asia/Kolkata' ? '' : `, ${p.tz}`}`;

// ---------------------------------------------------------------------------
// Choghadiya
// ---------------------------------------------------------------------------
function choText(p: PanchangDay, place: Pick, l: Lang): string {
  const w = W[l];
  const t = (ms: number) => clock(ms, place.tz);
  const part = (x: { name: Cho; from: number; to: number }) => `${CHO[x.name][l]}: ${t(x.from)} - ${t(x.to)}`;
  const spec = (['rahu', 'yama', 'gulika', 'abhijit'] as const).map((k) => `${SPECIAL[k][l]}: ${t(p[k][0])} - ${t(p[k][1])}${k === 'abhijit' && p.weekday === 3 ? ` (${w.wed})` : ''}`);
  return [`*${w.cho}, ${placeLine(place)}*`, longDate(p.date, l), `${w.rise} ${t(p.rise)}, ${w.set} ${t(p.set)}`, '', `*${w.day}*`, ...p.day.map(part), '', `*${w.night}*`, ...p.night.map(part), '', `*${w.other}*`, ...spec].join('\n');
}
function choDoc(p: PanchangDay, place: Pick, l: Lang): Doc {
  const w = W[l];
  const t = (ms: number) => clock(ms, place.tz);
  const PW = 120;
  const H = 168;
  const INK = '#5a2c00';
  const fill: Record<Tone, [string, string]> = { good: ['#e3f5ea', '#1f7a45'], mid: ['#e6eefc', '#2458b0'], off: ['#fdebe8', '#b23a30'] };
  return {
    w: PW, h: H, file: `choghadiya-${p.date}`,
    pages: [
      (s: Surf) => {
        s.bg('#fffdf8');
        s.rect(0, 0, PW, 27, { fill: '#ffe3c4' });
        s.text(w.cho, 7, 11.5, { z: 20, b: true, c: INK });
        s.text(longDate(p.date, l), 7, 18, { z: 10, c: INK, max: 106 });
        s.text(`${placeLine(place)}. ${w.rise} ${t(p.rise)}, ${w.set} ${t(p.set)}`, 7, 23.6, { z: 9, c: INK, max: 106 });
        [p.day, p.night].forEach((list, i) => {
          const x = 7 + i * 54;
          s.text(i ? w.night : w.day, x, 35.5, { z: 12, b: true, c: INK });
          list.forEach((c, n) => {
            const y = 39 + n * 10.6;
            const [bg, ink] = fill[CHO[c.name].tone];
            s.rect(x, y, 52, 9.6, { fill: bg, r: 1.8 });
            s.text(CHO[c.name][l], x + 3, y + 6.4, { z: 11, b: true, c: ink, max: 15 });
            s.text(`${t(c.from)} - ${t(c.to)}`, x + 50, y + 6.3, { z: 8.8, c: '#22303a', al: 'r', max: 33 });
          });
        });
        s.text(w.other, 7, 131, { z: 12, b: true, c: INK });
        (['rahu', 'yama', 'gulika', 'abhijit'] as const).forEach((k, n) => {
          const x = 7 + (n % 2) * 54;
          const y = 134.5 + Math.floor(n / 2) * 11.6;
          s.rect(x, y, 52, 10.4, { fill: k === 'abhijit' ? '#e3f5ea' : '#f3efe8', r: 1.8 });
          s.text(SPECIAL[k][l], x + 3, y + 4.4, { z: 8.8, b: true, c: '#22303a', max: 46 });
          s.text(`${t(p[k][0])} - ${t(p[k][1])}${k === 'abhijit' && p.weekday === 3 ? ` (${w.wed})` : ''}`, x + 3, y + 8.7, { z: 8.6, c: '#22303a', max: 46 });
        });
        s.text(w.made, 7, H - 4, { z: 7, c: '#7b8890' });
      },
    ],
  };
}

const choghadiya: ToolMount = (root, ctx) => {
  const page = L();
  const st: State = { place: fromTown(TOWNS.find((t) => t.en === 'New Delhi')!), date: '' };
  const out = h('div', { class: 'fs' });
  const pick = chooser(st, () => draw());
  let p: PanchangDay | null = null;
  let live = false;
  let tick = () => {};

  function draw() {
    const now = Date.now();
    const today = local(now, st.place.tz).date;
    let date = st.date || today;
    // The day of the panchang starts at sunrise: before that it is still the night of the day before.
    const early = !st.date && now < sunDay(today, st.place).rise;
    if (early) date = addDays(today, -1);
    pick.sync(date);
    p = panchang(date, st.place);
    tick = () => {};
    if (!p) return setChildren(out, notice('On this day the sun does not rise or set at this place, so there are no parts of the day to work out.', 'warn'));
    const d = p;
    const t = (ms: number) => clock(ms, st.place.tz);
    const span = (a: number, b: number) => h('span', { class: 't', 'data-no-translate': '' }, `${t(a)} – ${t(b)}`, local(a, st.place.tz).date > d.date ? h('small', null, W[page].next) : null);
    live = now >= d.rise && now < d.next;
    const marks: { el: HTMLElement; from: number; to: number }[] = [];
    const mark = (el: HTMLElement, from: number, to: number) => (marks.push({ el, from, to }), el);
    const listOf = (list: PanchangDay['day']) =>
      h('div', { class: 'fs-list' }, list.map((c) => mark(h('div', { class: CHO[c.name].tone }, h('b', { 'data-no-translate': '' }, CHO[c.name][page], h('small', null, TONE[CHO[c.name].tone][page])), span(c.from, c.to)), c.from, c.to)));
    const special = (['rahu', 'yama', 'gulika', 'abhijit'] as const).map((k) =>
      mark(h('div', { class: k === 'abhijit' ? 'good' : 'off' }, h('b', { 'data-no-translate': '' }, SPECIAL[k][page], k === 'abhijit' && d.weekday === 3 ? h('small', null, W[page].wed) : null), span(d[k][0], d[k][1])), d[k][0], d[k][1]),
    );
    const nowBox = h('div');
    const horas = h('div', { class: 'fs-hora' }, d.hora.map((x) => mark(h('div', { 'data-no-translate': '' }, h('b', null, PLANET[x.name][page]), h('span', null, `${t(x.from)} – ${t(x.to)}`)), x.from, x.to)));
    setChildren(
      out,
      nowBox,
      early && notice(h('span', null, 'The traditional day runs from sunrise to sunrise, so until sunrise this is still the night of ', raw(`${longDate(date, page)}${page === 'hi' ? '' : '.'}`))),
      panel(
        { title: '' },
        h('div', { class: 'tk-row between' }, h('b', { 'data-no-translate': '', style: 'font:600 1.18rem/1.25 var(--display)' }, longDate(date, page)), raw(placeLine(st.place))),
        statGrid([
          { label: 'Sunrise', value: t(d.rise) },
          { label: 'Sunset', value: t(d.set) },
          { label: 'Next sunrise', value: t(d.next) },
        ]),
        share({ text: () => choText(d, st.place, page), doc: () => choDoc(d, st.place, page), file: () => `choghadiya-${d.date}` }),
      ),
      h('div', { class: 'fs-two' }, panel('Day choghadiya', listOf(d.day)), panel('Night choghadiya', listOf(d.night))),
      h('div', { class: 'fs-key', style: 'padding:0 6px' }, h('span', null, h('i', { style: 'background:var(--success)' }), 'Counted as good'), h('span', null, h('i', { style: 'background:var(--info)' }), 'Medium, used for travel'), h('span', null, h('i', { style: 'background:var(--danger)' }), 'Usually avoided for a new start')),
      panel('Rahu kaal and other times of the day', h('div', { class: 'fs-list' }, special)),
      panel(null, h('details', { open: innerWidth > 760 ? true : undefined }, h('summary', { style: 'font:600 1.18rem/1.4 var(--display)' }, 'Hora: 24 parts from sunrise to sunrise'), horas)),
      h('div', { class: 'tk-hint', style: 'padding:0 6px' }, 'This is a traditional calendar. The times are worked out exactly, what they mean is a matter of belief. Calendars can differ by a minute or two because of rounding or another point used for a large city.'),
      h('div', { class: 'tk-hint', style: 'padding:0 6px' }, 'Town positions: GeoNames (CC BY 4.0).'),
    );
    tick = () => {
      const n = Date.now();
      for (const m of marks) {
        m.el.classList.toggle('on', live && n >= m.from && n < m.to);
        m.el.classList.toggle('past', live && n >= m.to);
      }
      if (!live) return setChildren(nowBox);
      const all = [...d.day, ...d.night];
      const i = all.findIndex((x) => n >= x.from && n < x.to);
      if (i < 0) return draw();
      const c = all[i];
      const left = Math.max(0, Math.ceil((c.to - n) / 1000));
      const nx = all[i + 1];
      const busyNow = (['rahu', 'yama', 'gulika', 'abhijit'] as const).filter((k) => n >= d[k][0] && n < d[k][1]).map((k) => SPECIAL[k][page]);
      const key = `${i}|${busyNow}`;
      if (nowBox.dataset.key !== key) {
        nowBox.dataset.key = key;
        setChildren(
          nowBox,
          h(
            'div',
            { class: 'fs-now' },
            h('div', null, h('div', { class: 'k' }, 'Now'), h('div', { class: 'n', 'data-no-translate': '' }, CHO[c.name][page]), h('div', { class: 't', 'data-no-translate': '' }, `${t(c.from)} – ${t(c.to)}, ${TONE[CHO[c.name].tone][page]}`)),
            h('div', { class: 'c' }, h('div', { class: 'k' }, 'Ends in'), h('b', { 'data-left': '' })),
            h('div', { class: 'next' }, nx ? [h('span', null, 'Next:'), ' ', raw(`${CHO[nx.name][page]}, ${t(nx.from)}`)] : [h('span', null, 'Next sunrise:'), ' ', raw(t(d.next))], busyNow.length ? [' ', h('span', { style: 'margin-left:14px' }, 'Also now:'), ' ', raw(busyNow.join(', '))] : null),
          ),
        );
      }
      const b = nowBox.querySelector('[data-left]');
      if (b) b.textContent = `${Math.floor(left / 3600)}:${String(Math.floor(left / 60) % 60).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
    };
    tick();
  }
  draw();
  root.append(stack(h('div', { class: 'fs' }, pick.el, out)));
  return ticking(ctx, () => {
    // A tab that slept over the sunrise starts again with the new day.
    if (!st.date && p && Date.now() >= p.next) draw();
    else tick();
  });
};
function ticking(ctx: ToolContext, fn: () => void): () => void {
  const id = setInterval(fn, 1000);
  const end = () => clearInterval(id);
  ctx.signal.addEventListener('abort', end);
  return end;
}

// ---------------------------------------------------------------------------
// Sunrise and sunset
// ---------------------------------------------------------------------------
/** Lit part of the moon as seen from India: a waxing moon is bright on the right side (south of the tropics it is turned round). */
function moonPic(ms: number, south: boolean): HTMLElement {
  const e = elongation(ms);
  const k = Math.cos((e * Math.PI) / 180);
  const wax = e < 180;
  const r = 40;
  const right = wax !== south;
  const d = `M50 10 A${r} ${r} 0 0 ${right ? 1 : 0} 50 90 A${Math.abs(k) * r} ${r} 0 0 ${k > 0 === right ? 0 : 1} 50 10Z`;
  return h('span', { html: `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="#33444d"/><path d="${d}" fill="#ffe9a8"/></svg>`, style: 'display:inline-flex' });
}
const monthDays = (date: string, p: Place): SunDay[] => {
  const m = date.slice(0, 7);
  const n = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)), 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => sunDay(`${m}-${String(i + 1).padStart(2, '0')}`, p));
};
const monthTitle = (date: string, l: Lang) => new Date(`${date.slice(0, 7)}-01T00:00:00Z`).toLocaleDateString(locale(l), { month: 'long', year: 'numeric', timeZone: 'UTC' });
function sunText(d: SunDay, place: Pick, l: Lang): string {
  const w = W[l];
  return [`*${w.sun}, ${placeLine(place)}*`, longDate(d.date, l), `${w.rise}: ${clock(d.rise, place.tz)}`, `${w.set}: ${clock(d.set, place.tz)}`, `${w.noon}: ${clock(d.noon, place.tz)}`, `${w.len}: ${hours(d.length, l)}`].join('\n');
}
function monthDoc(list: SunDay[], place: Pick, l: Lang): Doc {
  const w = W[l];
  const cols = [15, 74, 104, 134, 172];
  return {
    w: 210, h: 297, file: `sunrise-${list[0].date.slice(0, 7)}`,
    pages: [
      (s: Surf) => {
        s.text(`${w.sun}, ${monthTitle(list[0].date, l)}`, 15, 20, { z: 17, b: true, c: '#5a2c00', max: 180 });
        s.text(placeLine(place), 15, 27, { z: 11, c: '#22303a', max: 180 });
        s.rect(12, 32, 186, 8, { fill: '#ffe3c4' });
        [w.date, w.rise, w.set, w.noon, w.len].forEach((t, i) => s.text(t, cols[i], 37.5, { z: 10, b: true, c: '#5a2c00', max: 34 }));
        list.forEach((d, n) => {
          const y = 46 + n * 7.6;
          const sun = new Date(`${d.date}T00:00:00Z`).getUTCDay() === 0;
          if (n % 2) s.rect(12, y - 5.2, 186, 7.6, { fill: '#faf5ee' });
          s.text(shortDate(d.date, l), cols[0], y, { z: 10, b: sun, c: sun ? '#b23a30' : '#22303a', max: 56 });
          [clock(d.rise, place.tz), clock(d.set, place.tz), clock(d.noon, place.tz), hours(d.length, l)].forEach((t, i) => s.text(t, cols[i + 1], y, { z: 10, c: '#22303a', max: 34 }));
        });
        s.text(w.made, 15, 289, { z: 7.5, c: '#7b8890' });
      },
    ],
  };
}

const sunrise: ToolMount = (root, ctx) => {
  const page = L();
  const st: State = { place: fromTown(TOWNS.find((t) => t.en === 'New Delhi')!), date: '' };
  const out = h('div', { class: 'fs' });
  const pick = chooser(st, () => draw());
  let drawn = '';
  function draw() {
    const now = Date.now();
    const today = local(now, st.place.tz).date;
    const date = st.date || today;
    drawn = today;
    pick.sync(date);
    const z = st.place.tz;
    const t = (ms: number) => clock(ms, z);
    const d = sunDay(date, st.place);
    const y = sunDay(addDays(date, -1), st.place);
    const start = d.noon - 12 * 36e5;
    const at = (ms: number) => ((ms - start) / 864e5) * 100;
    const diff = Math.round((d.length - y.length) * 60);
    // ----- band of the day
    const seg: [number, string][] = [[0, '#14243a']];
    const add = ([a]: [number, number], c: string) => Number.isNaN(a) || seg.push([at(a), c]);
    if (d.length < 1440) {
      add(d.astro, '#22406a');
      add(d.nautical, '#3c5f94');
      add(d.civil, '#e08a4e');
      if (d.length) seg.push([at(d.rise), '#ffd873'], [at(d.set), '#e08a4e']);
      if (!Number.isNaN(d.civil[1])) seg.push([at(d.civil[1]), '#3c5f94']);
      if (!Number.isNaN(d.nautical[1])) seg.push([at(d.nautical[1]), '#22406a']);
      if (!Number.isNaN(d.astro[1])) seg.push([at(d.astro[1]), '#14243a']);
    } else seg[0][1] = '#ffd873';
    const grad = seg.map(([p, c], i) => `${c} ${p.toFixed(2)}% ${(seg[i + 1]?.[0] ?? 100).toFixed(2)}%`).join(',');
    const nowAt = at(now);
    // ----- moon of the evening
    const eve = Number.isNaN(d.set) ? d.noon + 6 * 36e5 : d.set;
    const midnight = d.noon - 12 * 36e5;
    const ph = phaseOf(midnight, midnight + 864e5);
    const when = (a: number) => longDate(local(nextPhase(midnight, a), z).date, page);
    const list = monthDays(date, st.place);
    const line = (name: string, value: string, hint?: string) => h('div', null, h('div', null, h('span', null, name), hint ? h('div', { class: 'tk-hint' }, hint) : null), h('span', { class: 't', 'data-no-translate': '' }, value));
    const pair = ([a, b]: [number, number]) => (Number.isNaN(a) && Number.isNaN(b) ? W[page].never : `${t(a)} – ${t(b)}`);
    const csv = () => ['Date,Sunrise,Sunset,Solar noon,Day length (minutes),First light (civil),Last light (civil)', ...list.map((x) => [x.date, ...[x.rise, x.set, x.noon].map((v) => (Number.isNaN(v) ? '' : t(v))), Math.round(x.length), ...x.civil.map((v) => (Number.isNaN(v) ? '' : t(v)))].join(','))].join('\r\n');
    setChildren(
      out,
      d.length === 1440 && notice('The sun does not set at this place on this day.', 'info'),
      d.length === 0 && notice('The sun does not rise at this place on this day.', 'info'),
      h('div', { class: 'fs-big' }, h('div', null, pic(riseIcon), h('span', null, 'Sunrise'), h('b', { 'data-no-translate': '' }, t(d.rise))), h('div', null, pic(setIcon), h('span', null, 'Sunset'), h('b', { 'data-no-translate': '' }, t(d.set)))),
      panel(
        { title: '' },
        h('div', { class: 'tk-row between' }, h('b', { 'data-no-translate': '', style: 'font:600 1.18rem/1.25 var(--display)' }, longDate(date, page)), raw(placeLine(st.place))),
        h('div', null, h('div', { class: 'fs-bar', style: `background:linear-gradient(90deg,${grad})` }, nowAt > 0 && nowAt < 100 ? h('i', { style: `left:${nowAt.toFixed(2)}%`, title: 'Now' }) : null), h('div', { class: 'fs-hours', 'data-no-translate': '' }, [0, 6, 12, 18, 24].map((x) => h('span', null, t(start + x * 36e5))))),
        statGrid([
          { label: 'Day length', value: hours(d.length, page), hint: undefined },
          { label: 'Solar noon', value: t(d.noon) },
          { label: 'Highest sun', value: `${d.top.toFixed(1)}°` },
        ]),
        diff ? h('div', { class: 'tk-hint' }, h('span', null, diff > 0 ? 'Longer than the day before by' : 'Shorter than the day before by'), ' ', raw(`${Math.floor(Math.abs(diff) / 60)}:${String(Math.abs(diff) % 60).padStart(2, '0')} ${W[page].m}`)) : null,
        share({ text: () => sunText(d, st.place, page), doc: () => monthDoc(list, st.place, page), file: () => `sunrise-${date.slice(0, 7)}` }),
        h('div', { class: 'tk-hint' }, 'Picture and Print give the table of the whole month.'),
      ),
      h(
        'div',
        { class: 'fs-two' },
        panel(
          'Light of the day',
          h(
            'div',
            { class: 'fs-rows' },
            line('Golden hour, morning', pair(d.goldenAm), 'Low, soft sun for photos'),
            line('Golden hour, evening', pair(d.goldenPm)),
            line('Civil twilight, from and to', pair(d.civil), 'Outside this time you need a lamp outdoors'),
            line('Nautical twilight, from and to', pair(d.nautical)),
            line('Astronomical twilight, from and to', pair(d.astro), 'Outside this time the sky is fully dark'),
          ),
        ),
        panel(
          'Moon',
          h('div', { class: 'fs-moon' }, moonPic(eve, st.place.lat < 0), h('div', null, h('b', { 'data-no-translate': '', style: 'font:600 1.18rem/1.3 var(--display)' }, PHASE[ph][page]), h('div', null, h('span', null, 'Lit part in the evening:'), ' ', raw(`${Math.round(lit(eve) * 100)}%`)))),
          h('div', { class: 'fs-rows' }, line('Next full moon', when(180)), line('Next new moon', when(0))),
          h('div', { class: 'tk-hint' }, 'The date is the day on which the moon is exactly full or new. A fast or festival can be on the day before or after, because it follows the tithi at sunrise or moonrise.'),
        ),
      ),
      panel(
        { title: ' ', actions: [button('CSV', { icon: 'download', size: 'sm', title: 'Save the table for Excel', onClick: () => downloadText('\ufeff' + csv(), `sunrise-${date.slice(0, 7)}.csv`, 'text/csv;charset=utf-8') })], class: 'fs-month' },
        h(
          'div',
          { class: 'tk-table-wrap fs-table' },
          h(
            'table',
            { class: 'tk-table' },
            h('thead', null, h('tr', null, ['Date', 'Sunrise', 'Sunset', 'Day length'].map((x) => h('th', null, x)))),
            h('tbody', { 'data-no-translate': '' }, list.map((x) => h('tr', { class: x.date === date ? 'on' : '' }, [shortDate(x.date, page), t(x.rise), t(x.set), hours(x.length, page)].map((v) => h('td', null, v))))),
          ),
        ),
      ),
      h('div', { class: 'tk-hint', style: 'padding:0 6px' }, 'For a level horizon at sea level. Hills, tall buildings and height change what you see by some minutes. Town positions: GeoNames (CC BY 4.0).'),
    );
    out.querySelector('.fs-month .tk-panel-title > span')!.replaceChildren(raw(monthTitle(date, page)));
  }
  draw();
  root.append(stack(h('div', { class: 'fs' }, pick.el, out)));
  let min = 0;
  return ticking(ctx, () => {
    if (st.date || document.hidden) return;
    // Move the mark on the band now and then, and start a new day at midnight.
    if (++min % 60 && local(Date.now(), st.place.tz).date === drawn) return;
    if (!(document.activeElement instanceof HTMLInputElement)) draw();
  });
};

export default { choghadiya, 'sunrise-sunset': sunrise };
