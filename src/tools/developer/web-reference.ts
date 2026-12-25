import type { ToolModuleDefault, ToolMount } from '../types';
import { h, copyButton, panel, setChildren, notice } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { parseRef, refTool, styles, tablePanel, type RefItem } from './_web-common';
import { copyRow } from './_dev';
import { CSS_UNITS, DOCKER, HTML_TAGS, LINUX, PORTS, REGEX, SQL, VIM } from './_web-refdata';

// ---------------------------------------------------------------------------
// User agents
// ---------------------------------------------------------------------------
function agents(chrome: number, firefox: number, safari: string): RefItem[] {
  const wk = 'AppleWebKit/537.36 (KHTML, like Gecko)';
  const ch = (os: string, extra = '', mob = '') => `Mozilla/5.0 (${os}) ${wk} Chrome/${chrome}.0.0.0 ${mob}Safari/537.36${extra}`;
  const win = 'Windows NT 10.0; Win64; x64', mac = 'Macintosh; Intel Mac OS X 10_15_7', lin = 'X11; Linux x86_64', and = 'Linux; Android 10; K';
  const ios = (d: string, os: string) => `Mozilla/5.0 (${d}; CPU ${os} 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)`;
  const list: [string, string, string][] = [
    ['Desktop', ch(win), 'Chrome on Windows 10 and 11'], ['Desktop', ch(mac), 'Chrome on macOS'], ['Desktop', ch(lin), 'Chrome on Linux'], ['Desktop', ch('X11; CrOS x86_64 14541.0.0'), 'Chrome on ChromeOS'],
    ['Desktop', ch(win, ` Edg/${chrome}.0.0.0`), 'Edge on Windows'], ['Desktop', ch(mac, ` Edg/${chrome}.0.0.0`), 'Edge on macOS'],
    ['Desktop', `Mozilla/5.0 (${win}; rv:${firefox}.0) Gecko/20100101 Firefox/${firefox}.0`, 'Firefox on Windows'], ['Desktop', `Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:${firefox}.0) Gecko/20100101 Firefox/${firefox}.0`, 'Firefox on macOS'], ['Desktop', `Mozilla/5.0 (${lin}; rv:${firefox}.0) Gecko/20100101 Firefox/${firefox}.0`, 'Firefox on Linux'],
    ['Desktop', `Mozilla/5.0 (${mac}) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${safari} Safari/605.1.15`, 'Safari on macOS'],
    ['Mobile', ch(and, '', 'Mobile '), 'Chrome on Android phones'], ['Mobile', ch(and), 'Chrome on Android tablets'], ['Mobile', `Mozilla/5.0 (Android 15; Mobile; rv:${firefox}.0) Gecko/${firefox}.0 Firefox/${firefox}.0`, 'Firefox on Android'],
    ['Mobile', `${ios('iPhone', 'iPhone OS')} Version/${safari} Mobile/15E148 Safari/604.1`, 'Safari on iPhone'], ['Mobile', `${ios('iPad', 'OS')} Version/${safari} Mobile/15E148 Safari/604.1`, 'Safari on iPad (mobile site)'], ['Mobile', `${ios('iPhone', 'iPhone OS')} CriOS/${chrome}.0.0.0 Mobile/15E148 Safari/604.1`, 'Chrome on iPhone'],
    ['Mobile', `Mozilla/5.0 (Linux; Android 10; K) ${wk} SamsungBrowser/30.0 Chrome/143.0.0.0 Mobile Safari/537.36`, 'Samsung Internet'],
    ['Search bots', 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'Googlebot (desktop, short form)'], ['Search bots', `Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) ${wk} Chrome/${chrome}.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)`, 'Googlebot (smartphone)'], ['Search bots', 'Googlebot-Image/1.0', 'Google image search'],
    ['Search bots', 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)', 'Bing'], ['Search bots', 'DuckDuckBot/1.1; (+http://duckduckgo.com/duckduckbot.html)', 'DuckDuckGo'], ['Search bots', 'Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)', 'Yandex'], ['Search bots', 'Mozilla/5.0 (compatible; Baiduspider/2.0; +http://www.baidu.com/search/spider.html)', 'Baidu'],
    ['AI crawlers (robots.txt name)', 'GPTBot', 'OpenAI, training'], ['AI crawlers (robots.txt name)', 'OAI-SearchBot', 'OpenAI, search in ChatGPT'], ['AI crawlers (robots.txt name)', 'ChatGPT-User', 'OpenAI, visits requested by a user'], ['AI crawlers (robots.txt name)', 'ClaudeBot', 'Anthropic, training'], ['AI crawlers (robots.txt name)', 'Claude-User', 'Anthropic, visits requested by a user'], ['AI crawlers (robots.txt name)', 'PerplexityBot', 'Perplexity search'], ['AI crawlers (robots.txt name)', 'CCBot', 'Common Crawl'], ['AI crawlers (robots.txt name)', 'Google-Extended', 'robots.txt switch for Gemini; not a separate crawler'],
    ['Link previews', 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', 'Facebook and Instagram'], ['Link previews', 'WhatsApp/2.23.20.0', 'WhatsApp (the version differs)'], ['Link previews', 'Twitterbot/1.0', 'X'], ['Link previews', 'LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)', 'LinkedIn'], ['Link previews', 'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)', 'Slack'], ['Link previews', 'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)', 'Discord'], ['Link previews', 'TelegramBot (like TwitterBot)', 'Telegram'],
    ['Command line and libraries', 'curl/8.10.1', 'curl'], ['Command line and libraries', 'Wget/1.24.5', 'GNU Wget'], ['Command line and libraries', 'python-requests/2.32.3', 'Python Requests'], ['Command line and libraries', 'Go-http-client/2.0', 'Go standard library'], ['Command line and libraries', 'okhttp/4.12.0', 'OkHttp (Android)'], ['Command line and libraries', 'PostmanRuntime/7.43.0', 'Postman'],
  ];
  return list.map(([group, key, desc]) => ({ group, key, desc }));
}
const userAgents: ToolMount = (root, ctx) => {
  styles();
  const box = h('div', { class: 'tk-col' });
  const render = () => {
    const v = opts.values;
    if (![v.chrome, v.firefox].every((x) => Number.isInteger(x) && x > 0 && x < 1000) || !/^\d+(\.\d+){0,2}$/.test(String(v.safari).trim())) return setChildren(box, notice('Enter whole version numbers, and a Safari version such as 27.2.', 'warn'));
    setChildren(box);
    void refTool({ data: agents(v.chrome, v.firefox, String(v.safari).trim()), headers: ['User agent', 'Used by'], placeholder: 'Search: iphone, googlebot, firefox…', file: 'user-agents.csv' })(box, ctx);
  };
  const opts = renderOptions([
    { key: 'chrome', label: 'Chrome and Edge version', type: 'number', default: 159, min: 1, step: 1 }, { key: 'firefox', label: 'Firefox version', type: 'number', default: 162, min: 1, step: 1 }, { key: 'safari', label: 'Safari version', type: 'text', default: '27.2' },
  ], render);
  root.append(h('div', { class: 'tk' }, panel('Your browser', copyRow('User agent', navigator.userAgent)), panel('Versions', opts.el, h('p', { class: 'tk-hint', style: 'margin:8px 0 0' }, 'Browsers update every few weeks. Set the current version numbers and the list follows. Bot and library strings also change: check the operator’s own page before you block or verify one.')), box));
  render();
};

// ---------------------------------------------------------------------------
// CSS units with a converter
// ---------------------------------------------------------------------------
const cssUnits: ToolMount = (root, ctx) => {
  styles();
  const out = h('div', { style: 'margin-top:12px' });
  const render = () => {
    const v = opts.values;
    if (![v.n, v.root, v.font, v.vw, v.vh].every(Number.isFinite) || v.root <= 0 || v.font <= 0 || v.vw <= 0 || v.vh <= 0) return setChildren(out, notice('Enter a value to convert. The font and viewport sizes must be above 0.', 'warn'));
    const px: Record<string, number> = { px: 1, rem: v.root, em: v.font, pt: 96 / 72, pc: 16, in: 96, cm: 96 / 2.54, mm: 96 / 25.4, Q: 96 / 101.6, vw: v.vw / 100, vh: v.vh / 100, vmin: Math.min(v.vw, v.vh) / 100, vmax: Math.max(v.vw, v.vh) / 100 };
    const base = v.n * px[v.unit];
    setChildren(out, tablePanel(`${v.n}${v.unit} equals`, ['Unit', 'Value', ''], Object.entries(px).map(([u, f]) => { const s = `${+(base / f).toFixed(4)}${u}`; return [u, s, copyButton(() => s)]; })));
  };
  const opts = renderOptions([
    { key: 'n', label: 'Value', type: 'number', default: 24 }, { key: 'unit', label: 'Unit', type: 'select', options: ['px', 'rem', 'em', 'pt', 'pc', 'in', 'cm', 'mm', 'Q', 'vw', 'vh', 'vmin', 'vmax'], default: 'px' },
    { key: 'root', label: 'Root font size (px)', type: 'number', default: 16, min: 1 }, { key: 'font', label: 'Element font size (px)', type: 'number', default: 16, min: 1 }, { key: 'vw', label: 'Viewport width (px)', type: 'number', default: 1440, min: 1 }, { key: 'vh', label: 'Viewport height (px)', type: 'number', default: 900, min: 1 },
  ], render);
  root.append(h('div', { class: 'tk' }, panel('Convert', opts.el, out)));
  render();
  const ref = h('div', { style: 'margin-top:14px' });
  root.append(ref);
  void refTool({ data: CSS_UNITS, headers: ['Unit', 'Meaning'], placeholder: 'Search: viewport, font, color…', file: 'css-units.csv' })(ref, ctx);
};

const htmlTags: RefItem[] = parseRef(HTML_TAGS);

export default {
  'user-agent-list': userAgents,
  'port-number-reference': refTool({ data: PORTS, headers: ['Port', 'Used for'], placeholder: 'Search: 5432, redis, mail…', file: 'ports.csv' }),
  'linux-command-reference': refTool({ data: LINUX, headers: ['Command', 'What it does'], placeholder: 'Search: disk, copy, port…', file: 'linux-commands.csv' }),
  'vim-cheatsheet': refTool({ data: VIM, headers: ['Keys', 'What they do'], placeholder: 'Search: replace, copy, window…', file: 'vim-cheatsheet.csv' }),
  'sql-cheatsheet': refTool({ data: SQL, headers: ['SQL', 'What it does'], placeholder: 'Search: join, group, window…', file: 'sql-cheatsheet.csv' }),
  'regex-cheatsheet': refTool({ data: REGEX, headers: ['Pattern', 'Matches'], placeholder: 'Search: digit, lookahead, email…', file: 'regex-cheatsheet.csv' }),
  'docker-cheatsheet': refTool({ data: DOCKER, headers: ['Command', 'What it does'], placeholder: 'Search: logs, volume, compose…', file: 'docker-cheatsheet.csv' }),
  'html-tag-reference': refTool({ data: htmlTags, headers: ['Tag', 'Use'], placeholder: 'Search: list, form, image…', file: 'html-tags.csv' }),
  'css-units-reference': cssUnits,
} satisfies ToolModuleDefault;
