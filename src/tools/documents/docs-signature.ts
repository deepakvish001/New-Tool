/** Email signature generator: table-based HTML with inline styles that mail apps keep. */
import type { ToolMount } from '../types';
import { renderOptions, type OptionSpec, type OptionValues } from '../../lib/options';
import { h, stack, panel, grid2, row, button, textarea, segmented, field, setChildren, notice, toast, persisted, copyButton, downloadButton, escapeHtml as e, debounce } from '../../lib/ui';

const FONTS: Record<string, string> = { arial: 'Arial,Helvetica,sans-serif', georgia: "Georgia,'Times New Roman',serif", verdana: 'Verdana,Geneva,sans-serif', trebuchet: "'Trebuchet MS',Arial,sans-serif" };
const SPECS: OptionSpec[] = [
  { key: 'name', label: 'Full name', type: 'text', default: 'Ananya Sharma' },
  { key: 'role', label: 'Job title', type: 'text', default: 'Interior Designer' },
  { key: 'company', label: 'Company', type: 'text', default: 'Bluefern Interiors' },
  { key: 'phone', label: 'Phone', type: 'text', default: '+91 98765 43210' },
  { key: 'email', label: 'Email', type: 'text', default: 'ananya@bluefern.example' },
  { key: 'web', label: 'Website', type: 'text', default: 'www.bluefern.example' },
  { key: 'address', label: 'Address', type: 'text', width: 'full', default: '14 Lake Road, Pune 411001' },
  { key: 'links', label: 'Extra links (one per line: Label | link)', type: 'textarea', rows: 3, width: 'full', default: 'LinkedIn | https://example.com/in/ananya\nPortfolio | https://example.com/work' },
  { key: 'image', label: 'Photo or logo link (https)', type: 'text', width: 'full', placeholder: 'https://yourdomain.com/logo.png', hint: 'Mail apps need a picture that is already online. Embedded pictures are often blocked.' },
  { key: 'imgSize', label: 'Picture size', type: 'range', min: 40, max: 140, step: 4, default: 80, unit: ' px', showIf: (v) => !!v.image },
  { key: 'round', label: 'Round picture', type: 'checkbox', default: true, showIf: (v) => !!v.image },
  { key: 'color', label: 'Main colour', type: 'color', default: '#1c2c54' },
  { key: 'accent', label: 'Accent colour', type: 'color', default: '#c2703d' },
  { key: 'font', label: 'Font', type: 'select', options: [{ value: 'arial', label: 'Arial' }, { value: 'georgia', label: 'Georgia' }, { value: 'verdana', label: 'Verdana' }, { value: 'trebuchet', label: 'Trebuchet' }] },
  { key: 'size', label: 'Text size', type: 'range', min: 11, max: 17, default: 13, unit: ' px' },
  { key: 'note', label: 'Footer note (optional)', type: 'textarea', rows: 2, width: 'full', placeholder: 'Please think before printing this email.' },
];
/** Only http(s), mailto and tel links are kept. Returns '' for anything else. */
function safeUrl(raw: string): string {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(s) ? s : 'https://' + s);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(u.protocol) ? u.href : '';
  } catch {
    return '';
  }
}
const hex = (c: string, d: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : d);

function build(v: OptionValues, tpl: string): string {
  const c = hex(v.color, '#1c2c54');
  const a = hex(v.accent, '#c2703d');
  const z = Math.min(17, Math.max(11, Number(v.size) || 13));
  const ff = FONTS[v.font] ?? FONTS.arial;
  const base = `font-family:${ff};font-size:${z}px;line-height:1.5;color:#444444;`;
  const link = (href: string, text: string, col = '#444444') => (href ? `<a href="${e(href)}" style="color:${col};text-decoration:none;">${e(text)}</a>` : e(text));
  const T = (x: any) => String(x ?? '').trim();
  const contact: string[] = [];
  const lab = (k: string, html: string) => contact.push(`<span style="color:${a};font-weight:bold;">${k}</span>&nbsp; ${html}`);
  if (T(v.phone)) lab('T', link('tel:' + T(v.phone).replace(/[^\d+]/g, ''), T(v.phone)));
  if (T(v.email)) lab('E', link(/^[^\s@]+@[^\s@]+$/.test(T(v.email)) ? safeUrl('mailto:' + T(v.email)) : '', T(v.email)));
  if (T(v.web)) lab('W', link(safeUrl(v.web), T(v.web).replace(/^https?:\/\//, '')));
  if (T(v.address)) lab('A', e(T(v.address)));
  const links = T(v.links).split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((l) => l[0] && safeUrl(l[1] ?? l[0])).map(([t, u]) => link(safeUrl(u ?? t), t, a));
  const src = /^https:\/\//i.test(T(v.image)) ? safeUrl(v.image) : '';
  const px = Math.min(140, Math.max(40, Number(v.imgSize) || 80));
  const img = src ? `<img src="${e(src)}" width="${px}" ${v.round ? `height="${px}" ` : ''}alt="${e(T(v.company) || T(v.name))}" style="display:block;border:0;width:${px}px;${v.round ? `height:${px}px;border-radius:${px / 2}px;object-fit:cover;` : 'height:auto;'}">` : '';
  const name = (s = 1.35, col = c) => `<div style="font-size:${Math.round(z * s)}px;font-weight:bold;color:${col};line-height:1.25;">${e(T(v.name))}</div>`;
  const role = `<div style="color:#666666;">${[T(v.role), T(v.company)].filter(Boolean).map(e).join(' &nbsp;|&nbsp; ')}</div>`;
  const linkRow = links.length ? `<div style="padding-top:6px;">${links.join(' &nbsp;&middot;&nbsp; ')}</div>` : '';
  const lines = contact.map((x) => `<div>${x}</div>`).join('');
  const note = T(v.note) ? `<tr><td colspan="3" style="padding-top:12px;font-size:${z - 2}px;color:#888888;font-family:${ff};">${e(T(v.note)).replace(/\n/g, '<br>')}</td></tr>` : '';
  const open = `<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;${base}">`;
  const td = (x: string, st = '') => `<td valign="top" style="${base}${st}">${x}</td>`;
  if (tpl === 'stack')
    return `${open}<tr>${td(`${img ? img + '<div style="height:10px;line-height:10px;">&nbsp;</div>' : ''}${name(1.5)}${role}<div style="width:44px;border-top:3px solid ${a};margin:8px 0;font-size:0;line-height:0;">&nbsp;</div>${lines}${linkRow}`)}</tr>${note}</table>`;
  if (tpl === 'columns')
    return `${open}<tr>${td(`${img ? img + '<div style="height:8px;line-height:8px;">&nbsp;</div>' : ''}${name()}<div style="color:#666666;">${e(T(v.role))}</div><div style="font-weight:bold;color:${a};">${e(T(v.company))}</div>`, `padding-right:20px;border-right:2px solid ${a};`)}${td(lines + linkRow, 'padding-left:20px;')}</tr>${note}</table>`;
  if (tpl === 'compact')
    return `${open}<tr>${td(`<span style="font-weight:bold;color:${c};">${e(T(v.name))}</span>${T(v.role) ? `, ${e(T(v.role))}` : ''}${T(v.company) ? ` at <span style="font-weight:bold;color:${a};">${e(T(v.company))}</span>` : ''}<br>${contact.join(' &nbsp; ')}${linkRow}`, `border-top:2px solid ${c};padding-top:8px;`)}</tr>${note}</table>`;
  return `${open}<tr>${img ? td(img, 'padding-right:16px;') : ''}${td(`${name()}${role}<div style="height:6px;line-height:6px;font-size:0;">&nbsp;</div>${lines}${linkRow}`, `border-left:3px solid ${a};padding-left:16px;`)}</tr>${note}</table>`;
}

const mount: ToolMount = (root) => {
  const store = persisted<{ v: OptionValues; tpl: string }>('docs-email-signature', { v: {}, tpl: 'bar' });
  let tpl = ['bar', 'columns', 'stack', 'compact'].includes(store.get()?.tpl) ? store.get().tpl : 'bar';
  let html = '';
  const frame = h('iframe', { sandbox: '', title: 'Signature preview', style: 'width:100%;height:300px;border:1px solid var(--border);border-radius:var(--radius);background:#fff' });
  const code = textarea({ rows: 8, mono: true, readonly: true });
  const warn = h('div');
  const opts = renderOptions(SPECS, () => refresh(), { initial: store.get()?.v ?? {} });
  const pick = segmented(
    [{ value: 'bar', label: 'Accent bar' }, { value: 'columns', label: 'Two columns' }, { value: 'stack', label: 'Stacked' }, { value: 'compact', label: 'Compact' }],
    { value: tpl, onChange: (x) => ((tpl = x), refresh()) },
  );
  const update = () => {
    html = build(opts.values, tpl);
    code.value = html;
    frame.srcdoc = `<!doctype html><meta charset="utf-8"><body style="margin:18px;background:#fff">${html}</body>`;
    store.set({ v: opts.values, tpl });
    const img = String(opts.values.image ?? '').trim();
    setChildren(warn, img && !/^https:\/\//i.test(img) ? notice('The picture link must start with https://, so it was left out.', 'warn') : null);
  };
  const refresh = debounce(update, 120);
  const plain = () => {
    const v = opts.values;
    return [v.name, [v.role, v.company].filter(Boolean).join(' | '), v.phone, v.email, v.web, v.address].filter((x) => String(x ?? '').trim()).join('\n');
  };
  const copyRich = button('Copy signature', {
    icon: 'copy', variant: 'primary',
    onClick: async () => {
      update();
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([plain()], { type: 'text/plain' }) })]);
        toast('Copied. Paste it into your mail settings.');
      } catch {
        // Older browsers: copy a rendered selection. The markup is built from escaped values only.
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const box = h('div', { style: 'position:fixed;left:-9999px;background:#fff' }, [...doc.body.childNodes]);
        document.body.append(box);
        const r = document.createRange();
        r.selectNodeContents(box);
        const sel = getSelection();
        sel?.removeAllRanges();
        sel?.addRange(r);
        const ok = document.execCommand('copy');
        sel?.removeAllRanges();
        box.remove();
        ok ? toast('Copied. Paste it into your mail settings.') : toast('Your browser blocked copying. Use Copy HTML instead.', 'error');
      }
    },
  });
  root.append(
    stack(
      grid2(
        panel('Your details', opts.el),
        h('div', { class: 'tk' },
          panel('Preview', field('Layout', pick), warn, frame, row(copyRich, copyButton(() => html, 'Copy HTML'), downloadButton('Download .html', () => `<!doctype html>\n<html><head><meta charset="utf-8"><title>Email signature</title></head><body>${html}</body></html>`, 'email-signature.html', 'text/html;charset=utf-8'))),
          panel('HTML code', code),
          notice('Gmail: Settings, See all settings, Signature, then paste. Outlook: Settings, Mail, Compose and reply. Apple Mail: Settings, Signatures.', 'info'),
        ),
      ),
    ),
  );
  update();
};
export default mount;
