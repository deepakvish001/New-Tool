// User-Agent inspector: parse UA strings (ua-parser-js) and show Client Hints for this browser.
import type { ToolMount } from '../types';
import { h, stack, panel, textarea, select, button, setChildren, debounce, badge, statGrid, notice } from '../../lib/ui';
import { ensureStyles, copyRows } from './_dev';

const SAMPLES: [string, string][] = [
  ['iPhone · Safari', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'],
  ['Android · Chrome', 'Mozilla/5.0 (Linux; Android 14; Pixel 8 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.81 Mobile Safari/537.36'],
  ['Samsung · Samsung Internet', 'Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36'],
  ['Windows · Edge', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.2903.70'],
  ['macOS · Firefox', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14.7; rv:133.0) Gecko/20100101 Firefox/133.0'],
  ['Linux · Chrome', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'],
  ['iPad · Chrome', 'Mozilla/5.0 (iPad; CPU OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1'],
  ['Googlebot', 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'],
  ['GPTBot', 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)'],
  ['curl', 'curl/8.11.0'],
  ['Smart TV', 'Mozilla/5.0 (SMART-TV; Linux; Tizen 7.0) AppleWebKit/537.36 (KHTML, like Gecko) 76.0.3809.146/7.0 TV Safari/537.36'],
];

const mount: ToolMount = (root) => {
  ensureStyles();
  const own = navigator.userAgent;
  const inp = textarea({ rows: 3, mono: true, value: own, attrs: { 'aria-label': 'User agent string' } });
  const sample = select([{ value: '', label: 'Sample user agents…' }, ...SAMPLES.map(([l, v]) => ({ value: v, label: l }))], {
    value: '',
    onChange: (v) => {
      if (!v) return;
      inp.value = v;
      sample.value = '';
      run();
    },
  });
  sample.style.width = 'auto';
  const summary = statGrid();
  const out = h('div', { class: 'tk-col' });
  const hints = h('div');
  let mods: { UAParser: any; isBot: (s: string) => boolean; isAICrawler: (s: string) => boolean } | null = null;

  async function load() {
    if (mods) return mods;
    const m: any = await import('ua-parser-js');
    const b: any = await import('ua-parser-js/bot-detection');
    mods = { UAParser: m.UAParser ?? m.default?.UAParser ?? m.default, isBot: b.isBot, isAICrawler: b.isAICrawler };
    return mods;
  }

  async function run() {
    const ua = inp.value.trim();
    if (!ua) {
      summary.update([]);
      return setChildren(out, h('div', { class: 'tk-hint' }, 'Paste a User-Agent string.'));
    }
    const { UAParser, isBot, isAICrawler } = await load();
    const r = new UAParser(ua).getResult();
    const bot = isBot(ua);
    const ai = isAICrawler(ua);
    const deviceType = r.device.type ? r.device.type[0].toUpperCase() + r.device.type.slice(1) : bot ? 'Bot / crawler' : 'Desktop (likely)';
    summary.update([
      { label: 'Browser', value: [r.browser.name, r.browser.version].filter(Boolean).join(' ') || 'Unknown', big: true },
      { label: 'Operating system', value: [r.os.name, r.os.version].filter(Boolean).join(' ') || 'Unknown' },
      { label: 'Device', value: deviceType },
      { label: 'Engine', value: [r.engine.name, r.engine.version].filter(Boolean).join(' ') || 'Unknown' },
    ]);
    setChildren(
      out,
      h('div', { class: 'dv-flex' }, bot ? badge(ai ? 'AI crawler' : 'Bot / crawler', 'warn') : badge('Looks like a person using a browser', 'ok'), ua === own ? badge('This is your browser') : null),
      copyRows([
        ['Browser name', r.browser.name ?? ''],
        ['Browser version', r.browser.version ?? ''],
        ['Major version', r.browser.major ?? ''],
        ['Browser type', r.browser.type ?? ''],
        ['Engine', [r.engine.name, r.engine.version].filter(Boolean).join(' ')],
        ['OS', r.os.name ?? ''],
        ['OS version', r.os.version ?? '', r.os.name === 'Windows' && r.os.version === '10' ? 'Windows 11 also reports "10" in the UA string; Client Hints tell them apart.' : r.os.name === 'macOS' ? 'macOS versions are frozen at 10.15 in most UA strings.' : undefined],
        ['Device type', r.device.type ?? ''],
        ['Device vendor', r.device.vendor ?? ''],
        ['Device model', r.device.model ?? ''],
        ['CPU architecture', r.cpu.architecture ?? ''],
        ['Length', `${ua.length} characters`],
      ]),
    );
  }

  async function clientHints() {
    const uad = (navigator as any).userAgentData;
    if (!uad) return setChildren(hints, notice('This browser does not support User-Agent Client Hints (Safari and Firefox rely on the UA string only).', 'info'));
    try {
      const hv = await uad.getHighEntropyValues(['architecture', 'bitness', 'model', 'platformVersion', 'fullVersionList', 'wow64', 'formFactors']);
      setChildren(
        hints,
        copyRows([
          ['Brands', (uad.brands ?? []).map((b: any) => `${b.brand} ${b.version}`).join(', ')],
          ['Full versions', (hv.fullVersionList ?? []).map((b: any) => `${b.brand} ${b.version}`).join(', ')],
          ['Platform', `${uad.platform ?? ''} ${hv.platformVersion ?? ''}`.trim(), uad.platform === 'Windows' && hv.platformVersion ? (Number(hv.platformVersion.split('.')[0]) >= 13 ? 'This is Windows 11' : 'This is Windows 10 or earlier') : undefined],
          ['Mobile', String(uad.mobile)],
          ['Architecture', `${hv.architecture ?? ''}${hv.bitness ? ` (${hv.bitness}-bit)` : ''}`],
          ['Model', hv.model ?? ''],
          ['Form factors', (hv.formFactors ?? []).join(', ')],
        ]),
      );
    } catch {
      setChildren(hints, notice('Client Hints are not available here.', 'info'));
    }
  }

  inp.addEventListener('input', debounce(() => void run(), 120));
  root.append(
    stack(
      panel({ title: 'User-Agent string', actions: [sample, button('My browser', { size: 'sm', icon: 'monitor', onClick: () => { inp.value = own; void run(); } })] }, inp),
      summary,
      panel('Details', out),
      panel('Your browser\'s Client Hints', hints, h('p', { class: 'tk-hint', style: 'margin:10px 0 0' }, 'Client Hints are the modern, more accurate replacement for parsing User-Agent strings. They are read locally; nothing is sent anywhere.')),
    ),
  );
  void run();
  void clientHints();
};

export default mount;
