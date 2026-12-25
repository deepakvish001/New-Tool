/** QR code generator family: general generator, Wi-Fi QR and contact (vCard) QR share one studio. */
import type { ToolMount } from '../types';
import {
  h,
  stack,
  panel,
  button,
  select,
  input,
  textarea,
  checkbox,
  colorInput,
  range,
  field,
  setChildren,
  notice,
  downloadBlob,
  canvasToBlob,
  toast,
  persisted,
  loadImage,
  readDataURL,
  pickFiles,
  copyText,
  debounce,
  segmented,
} from '../../lib/ui';
import { injectStyle } from './_kit';
import { presets } from '../../lib/preset';

injectStyle(
  'qr',
  `
.ub-qrprev{display:flex;align-items:center;justify-content:center;padding:18px;border-radius:var(--radius);background:var(--checker)}
.ub-qrprev canvas{width:min(340px,100%);height:auto;image-rendering:pixelated;border-radius:6px;box-shadow:var(--shadow-sm)}
.ub-payload{font-family:var(--mono);font-size:.78rem;color:var(--text-2);background:var(--surface-2);border:1px solid var(--border);border-radius:9px;padding:8px 10px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:140px;overflow:auto}
.ub-qrtypes{display:flex;flex-wrap:wrap;gap:6px}
.ub-qrtypes button{all:unset;cursor:pointer;padding:6px 12px;border-radius:999px;border:1px solid var(--border);font-size:.84rem;font-weight:600;color:var(--text-2);background:var(--surface)}
.ub-qrtypes button[aria-pressed='true']{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
`,
);

type QrType = 'url' | 'text' | 'wifi' | 'email' | 'phone' | 'sms' | 'vcard';
const TYPE_LABELS: Record<QrType, string> = { url: 'Link', text: 'Text', wifi: 'Wi-Fi', email: 'Email', phone: 'Phone', sms: 'SMS', vcard: 'Contact' };

const esc = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');
const vesc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');

interface Fields {
  [k: string]: string | boolean;
}
export function buildPayload(type: QrType, f: Fields): string {
  const s = (k: string) => String(f[k] ?? '').trim();
  switch (type) {
    case 'url': {
      const u = s('url');
      if (!u) return '';
      return /^[a-z][a-z0-9+.-]*:/i.test(u) ? u : `https://${u}`;
    }
    case 'text':
      return String(f.text ?? '');
    case 'wifi': {
      if (!s('ssid')) return '';
      const sec = s('sec') || 'WPA';
      return `WIFI:T:${sec};S:${esc(s('ssid'))};${sec !== 'nopass' ? `P:${esc(String(f.pass ?? ''))};` : ''}${f.hidden ? 'H:true;' : ''};`;
    }
    case 'email': {
      if (!s('to')) return '';
      const q = [s('subject') && `subject=${encodeURIComponent(s('subject'))}`, s('body') && `body=${encodeURIComponent(String(f.body))}`].filter(Boolean).join('&');
      return `mailto:${s('to')}${q ? '?' + q : ''}`;
    }
    case 'phone':
      return s('tel') ? `tel:${s('tel').replace(/[^\d+*#]/g, '')}` : '';
    case 'sms':
      return s('tel') ? `SMSTO:${s('tel').replace(/[^\d+]/g, '')}:${String(f.msg ?? '')}` : '';
    case 'vcard': {
      if (!s('first') && !s('last') && !s('org')) return '';
      const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${vesc(s('last'))};${vesc(s('first'))};;;`, `FN:${vesc([s('first'), s('last')].filter(Boolean).join(' ') || s('org'))}`];
      if (s('org')) lines.push(`ORG:${vesc(s('org'))}`);
      if (s('title')) lines.push(`TITLE:${vesc(s('title'))}`);
      if (s('mobile')) lines.push(`TEL;TYPE=CELL:${s('mobile')}`);
      if (s('work')) lines.push(`TEL;TYPE=WORK,VOICE:${s('work')}`);
      if (s('email')) lines.push(`EMAIL;TYPE=INTERNET:${s('email')}`);
      if (s('web')) lines.push(`URL:${s('web')}`);
      if (s('street') || s('city') || s('region') || s('zip') || s('country'))
        lines.push(`ADR;TYPE=WORK:;;${vesc(s('street'))};${vesc(s('city'))};${vesc(s('region'))};${vesc(s('zip'))};${vesc(s('country'))}`);
      if (s('note')) lines.push(`NOTE:${vesc(s('note'))}`);
      lines.push('END:VCARD');
      return lines.join('\n');
    }
  }
}

const FIELDS: Record<QrType, { k: string; label: string; type?: string; ph?: string; opts?: { value: string; label: string }[]; rows?: number }[]> = {
  url: [{ k: 'url', label: 'Website or link', ph: 'https://example.com' }],
  text: [{ k: 'text', label: 'Text', type: 'textarea', rows: 5, ph: 'Any text, up to about 2,900 characters' }],
  wifi: [
    { k: 'ssid', label: 'Network name (SSID)', ph: 'MyHomeWiFi' },
    { k: 'pass', label: 'Password', ph: 'Wi-Fi password' },
    {
      k: 'sec',
      label: 'Security',
      type: 'select',
      opts: [
        { value: 'WPA', label: 'WPA / WPA2 / WPA3' },
        { value: 'WEP', label: 'WEP (old)' },
        { value: 'nopass', label: 'None (open network)' },
      ],
    },
    { k: 'hidden', label: 'Hidden network', type: 'checkbox' },
  ],
  email: [
    { k: 'to', label: 'Email address', ph: 'name@example.com' },
    { k: 'subject', label: 'Subject (optional)' },
    { k: 'body', label: 'Message (optional)', type: 'textarea', rows: 3 },
  ],
  phone: [{ k: 'tel', label: 'Phone number', ph: '+1 555 123 4567' }],
  sms: [
    { k: 'tel', label: 'Phone number', ph: '+1 555 123 4567' },
    { k: 'msg', label: 'Message (optional)', type: 'textarea', rows: 3 },
  ],
  vcard: [
    { k: 'first', label: 'First name' },
    { k: 'last', label: 'Last name' },
    { k: 'org', label: 'Company' },
    { k: 'title', label: 'Job title' },
    { k: 'mobile', label: 'Mobile phone' },
    { k: 'work', label: 'Work phone' },
    { k: 'email', label: 'Email' },
    { k: 'web', label: 'Website' },
    { k: 'street', label: 'Street' },
    { k: 'city', label: 'City' },
    { k: 'region', label: 'State / region' },
    { k: 'zip', label: 'Postal code' },
    { k: 'country', label: 'Country' },
    { k: 'note', label: 'Note', type: 'textarea', rows: 2 },
  ],
};
const DEFAULTS: Record<QrType, Fields> = {
  url: { url: 'https://example.com' },
  text: { text: 'Hello from Tuloza!' },
  wifi: { ssid: 'MyHomeWiFi', pass: 'correct-horse-battery', sec: 'WPA', hidden: false },
  email: { to: 'hello@example.com', subject: 'Hi', body: '' },
  phone: { tel: '+15551234567' },
  sms: { tel: '+15551234567', msg: 'Hello!' },
  vcard: { first: 'Asha', last: 'Verma', org: 'Example Studio', title: 'Designer', mobile: '+91 98765 43210', email: 'asha@example.com', web: 'https://example.com' },
};

type Style = { fg: string; bg: string; transparent: boolean; ec: 'L' | 'M' | 'Q' | 'H'; margin: number; dots: 'square' | 'rounded' | 'dots'; logoSize: number };

interface Matrix {
  size: number;
  dark: (r: number, c: number) => boolean;
  /** Function patterns (timing, alignment, format info): always drawn solid so scanners can lock on. */
  fixed: (r: number, c: number) => boolean;
  version: number;
}
async function makeMatrix(text: string, ec: Style['ec']): Promise<Matrix> {
  const QR = (await import('qrcode')).default;
  const q = QR.create(text, { errorCorrectionLevel: ec });
  const size = q.modules.size;
  const data = q.modules.data;
  const reserved: Uint8Array | undefined = (q.modules as any).reservedBit;
  return { size, dark: (r, c) => !!data[r * size + c], fixed: (r, c) => !!reserved?.[r * size + c], version: q.version };
}
const inFinder = (r: number, c: number, n: number) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

function drawCanvas(m: Matrix, st: Style, px: number, logo: HTMLImageElement | null): HTMLCanvasElement {
  const total = m.size + st.margin * 2;
  const scale = Math.max(1, Math.floor(px / total));
  // exact requested size; the QR is drawn at a whole-pixel module size and centred
  const W = Math.max(px, total * scale);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = W;
  const g = c.getContext('2d')!;
  if (!st.transparent) {
    g.fillStyle = st.bg;
    g.fillRect(0, 0, W, W);
  }
  g.fillStyle = st.fg;
  const o = Math.floor((W - m.size * scale) / 2);
  const rr = (x: number, y: number, w: number, hh: number, r: number) => {
    g.beginPath();
    g.roundRect(x, y, w, hh, r);
    g.fill();
  };
  for (let r = 0; r < m.size; r++)
    for (let col = 0; col < m.size; col++) {
      if (!m.dark(r, col) || inFinder(r, col, m.size)) continue;
      const x = o + col * scale;
      const y = o + r * scale;
      if (st.dots === 'square' || m.fixed(r, col)) g.fillRect(x, y, scale, scale);
      else if (st.dots === 'dots') {
        g.beginPath();
        g.arc(x + scale / 2, y + scale / 2, scale * 0.5, 0, Math.PI * 2);
        g.fill();
      } else rr(x, y, scale, scale, scale * 0.38);
    }
  // finder patterns
  const finder = (fr: number, fc: number) => {
    const x = o + fc * scale;
    const y = o + fr * scale;
    const rad = st.dots === 'square' ? 0 : scale * 1.6;
    g.fillStyle = st.fg;
    rr(x, y, 7 * scale, 7 * scale, rad);
    if (st.transparent) {
      g.save();
      g.globalCompositeOperation = 'destination-out';
      rr(x + scale, y + scale, 5 * scale, 5 * scale, rad * 0.6);
      g.restore();
    } else {
      g.fillStyle = st.bg;
      rr(x + scale, y + scale, 5 * scale, 5 * scale, rad * 0.6);
    }
    g.fillStyle = st.fg;
    rr(x + 2 * scale, y + 2 * scale, 3 * scale, 3 * scale, rad * 0.5);
  };
  finder(0, 0);
  finder(0, m.size - 7);
  finder(m.size - 7, 0);
  if (logo) {
    const qrW = m.size * scale;
    const lw = Math.round((qrW * st.logoSize) / 100);
    const ratio = logo.naturalHeight / logo.naturalWidth || 1;
    const lh = Math.round(lw * ratio);
    const pad = Math.round(scale * 0.8);
    const lx = Math.round(W / 2 - lw / 2);
    const ly = Math.round(W / 2 - lh / 2);
    g.fillStyle = st.transparent ? '#ffffff' : st.bg;
    rr(lx - pad, ly - pad, lw + pad * 2, lh + pad * 2, pad);
    g.drawImage(logo, lx, ly, lw, lh);
  }
  return c;
}

function buildSvg(m: Matrix, st: Style, logoData: string | null, logoRatio: number): string {
  const n = m.size + st.margin * 2;
  const o = st.margin;
  let body = '';
  for (let r = 0; r < m.size; r++)
    for (let c = 0; c < m.size; c++) {
      if (!m.dark(r, c) || inFinder(r, c, m.size)) continue;
      const x = o + c;
      const y = o + r;
      if (st.dots === 'square' || m.fixed(r, c)) body += `M${x} ${y}h1v1h-1z`;
      else if (st.dots === 'dots') body += `<circle cx="${x + 0.5}" cy="${y + 0.5}" r="0.5"/>`;
      else body += `<rect x="${x}" y="${y}" width="1" height="1" rx="0.38"/>`;
    }
  // square modules are path commands; other styles mix elements with path commands for fixed patterns
  const pathPart = body.replace(/<[^>]+>/g, '');
  const elemPart = (body.match(/<[^>]+>/g) ?? []).join('');
  const shapes = `${pathPart ? `<path d="${pathPart}"/>` : ''}${elemPart}`;
  const rad = st.dots === 'square' ? 0 : 1.6;
  const finder = (fr: number, fc: number) => {
    const x = o + fc;
    const y = o + fr;
    return `<path fill-rule="evenodd" d="${roundRectPath(x, y, 7, 7, rad)} ${roundRectPath(x + 1, y + 1, 5, 5, rad * 0.6)}"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="${rad * 0.5}"/>`;
  };
  let logo = '';
  if (logoData) {
    const lw = (m.size * st.logoSize) / 100;
    const lh = lw * logoRatio;
    const lx = n / 2 - lw / 2;
    const ly = n / 2 - lh / 2;
    logo = `<rect x="${lx - 0.8}" y="${ly - 0.8}" width="${lw + 1.6}" height="${lh + 1.6}" rx="0.8" fill="${st.transparent ? '#ffffff' : st.bg}"/><image href="${logoData}" x="${lx}" y="${ly}" width="${lw}" height="${lh}" preserveAspectRatio="xMidYMid meet"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" width="${n * 10}" height="${n * 10}" shape-rendering="${st.dots === 'square' ? 'crispEdges' : 'geometricPrecision'}">${st.transparent ? '' : `<rect width="100%" height="100%" fill="${st.bg}"/>`}<g fill="${st.fg}">${shapes}${finder(0, 0)}${finder(0, m.size - 7)}${finder(m.size - 7, 0)}</g>${logo}</svg>`;
}
function roundRectPath(x: number, y: number, w: number, hh: number, r: number) {
  if (!r) return `M${x} ${y}h${w}v${hh}h${-w}z`;
  return `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${hh - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(hh - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
}

function qrStudio(types: QrType[], o: { card?: boolean; filename: string }): ToolMount {
  return (root) => {
    const styleStore = persisted<Style>('qr-style', { fg: '#111111', bg: '#ffffff', transparent: false, ec: 'M', margin: 4, dots: 'square', logoSize: 22 });
    const st: Style = { ...styleStore.get() };
    let type: QrType = types[0];
    const values: Record<QrType, Fields> = JSON.parse(JSON.stringify(DEFAULTS));
    // ?set=type:url,url:https://... opens the studio with that content.
    const given = presets();
    if (types.includes(given.type as QrType)) {
      type = given.type as QrType;
      const own = FIELDS[type].filter((f) => given[f.k] !== undefined);
      if (own.length) values[type] = Object.fromEntries(own.map((f) => [f.k, given[f.k]]));
    }
    let logo: HTMLImageElement | null = null;
    let logoData: string | null = null;
    let matrix: Matrix | null = null;
    let payload = '';

    const typeBar = h('div', { class: 'ub-qrtypes', role: 'group' });
    const form = h('div', { class: 'tk-options stack' });
    const prev = h('div', { class: 'ub-qrprev' });
    const info = h('div', { class: 'tk-hint' });
    const err = h('div');
    const payloadBox = h('div', { class: 'ub-payload' });
    const cardBox = h('div');
    const refresh = debounce(() => render(), 120);

    function renderTypes() {
      if (types.length < 2) return;
      setChildren(
        typeBar,
        types.map((t) =>
          h(
            'button',
            {
              type: 'button',
              'aria-pressed': String(t === type),
              onClick: () => {
                type = t;
                renderTypes();
                renderForm();
                render();
              },
            },
            TYPE_LABELS[t],
          ),
        ),
      );
    }
    function renderForm() {
      const v = values[type];
      setChildren(
        form,
        FIELDS[type].map((fd) => {
          if (fd.type === 'checkbox')
            return checkbox(fd.label, {
              checked: !!v[fd.k],
              onChange: (x) => {
                v[fd.k] = x;
                refresh();
              },
            });
          if (fd.type === 'select')
            return field(
              fd.label,
              select(fd.opts!, {
                value: String(v[fd.k] ?? fd.opts![0].value),
                onChange: (x) => {
                  v[fd.k] = x;
                  renderForm();
                  refresh();
                },
              }),
            );
          if (fd.type === 'textarea')
            return field(
              fd.label,
              textarea({
                value: String(v[fd.k] ?? ''),
                rows: fd.rows ?? 3,
                placeholder: fd.ph,
                onInput: (x) => {
                  v[fd.k] = x;
                  refresh();
                },
              }),
            );
          const el = input({
            value: String(v[fd.k] ?? ''),
            placeholder: fd.ph,
            type: fd.k === 'email' || fd.k === 'to' ? 'email' : fd.k.includes('tel') || fd.k === 'mobile' || fd.k === 'work' ? 'tel' : 'text',
            onInput: (x) => {
              v[fd.k] = x;
              refresh();
            },
          });
          if (type === 'wifi' && fd.k === 'pass' && v.sec === 'nopass') el.disabled = true;
          return field(fd.label, el);
        }),
      );
    }

    async function render() {
      payload = buildPayload(type, values[type]);
      payloadBox.textContent = payload || '—';
      if (!payload) {
        setChildren(prev, h('div', { class: 'tk-hint', style: 'padding:60px 0' }, 'Fill in the details to create your QR code'));
        setChildren(err);
        matrix = null;
        info.textContent = '';
        renderCard(null);
        return;
      }
      try {
        const ec = logo && (st.ec === 'L' || st.ec === 'M') ? 'H' : st.ec;
        matrix = await makeMatrix(payload, ec);
        const canvas = drawCanvas(matrix, st, 680, logo);
        setChildren(prev, canvas);
        setChildren(err, logo && ec !== st.ec ? notice('Error correction raised to High because a logo covers part of the code.', 'info') : null);
        info.textContent = `QR version ${matrix.version} · ${matrix.size}×${matrix.size} modules · error correction ${ec} · ${new TextEncoder().encode(payload).length} bytes`;
        renderCard(canvas);
      } catch (e: any) {
        matrix = null;
        setChildren(prev, h('div', { class: 'tk-hint', style: 'padding:60px 0' }, 'No QR code'));
        setChildren(err, notice(/too big/i.test(e?.message ?? '') ? 'This is too much data for a QR code. Shorten the content or lower the error correction level.' : e?.message ?? String(e), 'error'));
        renderCard(null);
      }
    }

    function renderCard(qrCanvas: HTMLCanvasElement | null) {
      if (!o.card) return;
      if (!qrCanvas || type !== 'wifi') return setChildren(cardBox);
      const v = values.wifi;
      const card = document.createElement('canvas');
      card.width = 900;
      card.height = 1200;
      const g = card.getContext('2d')!;
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 900, 1200);
      g.strokeStyle = '#e3e3ea';
      g.lineWidth = 6;
      g.strokeRect(3, 3, 894, 1194);
      g.fillStyle = '#15151c';
      g.textAlign = 'center';
      g.font = '700 64px Inter, system-ui, sans-serif';
      g.fillText('Free Wi-Fi', 450, 130);
      g.font = '400 34px Inter, system-ui, sans-serif';
      g.fillStyle = '#4b4b58';
      g.fillText('Scan with your phone camera to connect', 450, 190);
      g.drawImage(qrCanvas, 150, 240, 600, 600);
      g.fillStyle = '#15151c';
      g.font = '600 34px Inter, system-ui, sans-serif';
      g.fillText('Network', 450, 920);
      g.font = '400 40px Inter, system-ui, sans-serif';
      g.fillText(String(v.ssid ?? ''), 450, 970, 820);
      if (v.sec !== 'nopass') {
        g.font = '600 34px Inter, system-ui, sans-serif';
        g.fillText('Password', 450, 1050);
        g.font = '400 40px "JetBrains Mono Variable", monospace';
        g.fillText(String(v.pass ?? ''), 450, 1100, 820);
      }
      card.style.cssText = 'width:min(300px,100%);height:auto;border-radius:10px;box-shadow:var(--shadow-sm)';
      setChildren(
        cardBox,
        panel(
          {
            title: 'Printable Wi-Fi card',
            actions: [
              button('Download card', { size: 'sm', icon: 'download', onClick: async () => downloadBlob(await canvasToBlob(card), 'wifi-card.png') }),
              button('Print', {
                size: 'sm',
                icon: 'printer',
                onClick: () => {
                  const url = card.toDataURL('image/png');
                  const f = h('iframe', { style: 'position:fixed;width:0;height:0;border:0' });
                  document.body.append(f);
                  const doc = f.contentDocument!;
                  doc.open();
                  doc.write('<!doctype html><title>Wi-Fi</title><style>@page{margin:12mm}body{margin:0;text-align:center}img{width:110mm}</style>');
                  doc.close();
                  const img = doc.createElement('img');
                  img.onload = () => {
                    f.contentWindow!.focus();
                    f.contentWindow!.print();
                    setTimeout(() => f.remove(), 2000);
                  };
                  img.src = url;
                  doc.body.append(img);
                },
              }),
            ],
          },
          h('div', { style: 'display:flex;justify-content:center' }, card),
        ),
      );
    }

    // Style controls
    const saveStyle = () => styleStore.set(st);
    const onStyle = () => {
      saveStyle();
      refresh();
    };
    const fg = colorInput({ value: st.fg, onInput: (v) => ((st.fg = v), onStyle()) });
    const bg = colorInput({ value: st.bg, onInput: (v) => ((st.bg = v), onStyle()) });
    const transp = checkbox('Transparent background', { checked: st.transparent, onChange: (v) => ((st.transparent = v), onStyle()) });
    const ecSel = select(
      [
        { value: 'L', label: 'Low (7%)' },
        { value: 'M', label: 'Medium (15%)' },
        { value: 'Q', label: 'Quartile (25%)' },
        { value: 'H', label: 'High (30%)' },
      ],
      { value: st.ec, onChange: (v) => ((st.ec = v as Style['ec']), onStyle()) },
    );
    const dotSeg = segmented(
      [
        { value: 'square', label: 'Square' },
        { value: 'rounded', label: 'Rounded' },
        { value: 'dots', label: 'Dots' },
      ],
      { value: st.dots, onChange: (v) => ((st.dots = v as Style['dots']), onStyle()) },
    );
    const marginLbl = h('span', { class: 'tk-val' }, String(st.margin));
    const marginR = range({ min: 0, max: 10, value: st.margin, onInput: (v) => ((st.margin = v), (marginLbl.textContent = String(v)), onStyle()) });
    const logoLbl = h('span', { class: 'tk-val' }, `${st.logoSize}%`);
    const logoR = range({ min: 10, max: 30, value: st.logoSize, onInput: (v) => ((st.logoSize = v), (logoLbl.textContent = `${v}%`), onStyle()) });
    const logoInfo = h('span', { class: 'tk-hint' }, 'No logo');
    const logoBtn = button('Add logo', {
      size: 'sm',
      icon: 'image',
      onClick: async () => {
        const [f] = await pickFiles('image/*');
        if (!f) return;
        try {
          logo = await loadImage(f);
          logoData = await readDataURL(f);
          logoInfo.textContent = f.name;
          removeLogo.hidden = false;
          render();
        } catch (e: any) {
          toast(e.message, 'error');
        }
      },
    });
    const removeLogo = button('Remove', {
      size: 'sm',
      variant: 'ghost',
      icon: 'x',
      onClick: () => {
        logo = null;
        logoData = null;
        logoInfo.textContent = 'No logo';
        removeLogo.hidden = true;
        render();
      },
    });
    removeLogo.hidden = true;

    const sizeSel = select(
      [256, 512, 1024, 2048, 4096].map((n) => ({ value: String(n), label: `${n} × ${n} px` })),
      { value: '1024' },
    );
    const dlPng = button('PNG', {
      variant: 'primary',
      icon: 'download',
      onClick: async () => {
        if (!matrix) return toast('Nothing to download', 'error');
        const c = drawCanvas(matrix, st, Number(sizeSel.value), logo);
        downloadBlob(await canvasToBlob(c), `${o.filename}.png`);
      },
    });
    const dlSvg = button('SVG', {
      icon: 'download',
      onClick: () => {
        if (!matrix) return toast('Nothing to download', 'error');
        const svg = buildSvg(matrix, st, logoData, logo ? logo.naturalHeight / logo.naturalWidth : 1);
        downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `${o.filename}.svg`);
      },
    });
    const copyImg = button('Copy image', {
      icon: 'copy',
      onClick: async () => {
        if (!matrix) return;
        try {
          const blob = await canvasToBlob(drawCanvas(matrix, st, 1024, logo));
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          toast('QR code copied as an image');
        } catch {
          toast('Your browser does not allow copying images', 'error');
        }
      },
    });
    const copyPayload = button('', { size: 'sm', variant: 'ghost', icon: 'copy', title: 'Copy encoded text', onClick: async () => payload && (await copyText(payload), toast('Copied')) });

    const left = h(
      'div',
      { class: 'tk-col' },
      panel(types.length > 1 ? 'Content' : TYPE_LABELS[types[0]] === 'Wi-Fi' ? 'Wi-Fi network' : 'Contact details', types.length > 1 ? typeBar : null, form),
      panel(
        'Style',
        h(
          'div',
          { class: 'tk-options stack' },
          field('Pattern', dotSeg),
          h('div', { class: 'tk-grid-2' }, field('Foreground', fg), field('Background', bg)),
          transp,
          field('Error correction', ecSel, 'Higher levels survive damage better but make the code denser.'),
          h('div', { class: 'tk-field' }, h('label', { class: 'tk-label' }, h('span', null, 'Quiet zone (margin)'), marginLbl), marginR),
          h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Logo'), h('div', { class: 'tk-row' }, logoBtn, removeLogo, logoInfo)),
          h('div', { class: 'tk-field' }, h('label', { class: 'tk-label' }, h('span', null, 'Logo size'), logoLbl), logoR),
        ),
      ),
    );
    const right = h(
      'div',
      { class: 'tk-col' },
      panel(
        'Preview',
        prev,
        info,
        err,
        h('div', { class: 'tk-row', style: 'margin-top:4px' }, h('div', { style: 'width:150px' }, sizeSel), dlPng, dlSvg, copyImg),
        h('div', { class: 'tk-row', style: 'justify-content:space-between' }, h('span', { class: 'tk-label' }, 'Encoded content'), copyPayload),
        payloadBox,
        h('div', { class: 'tk-hint' }, 'Tip: always test-scan your code before printing. Dark codes on light backgrounds scan best.'),
      ),
      cardBox,
    );
    root.append(stack(h('div', { class: 'tk-side' }, left, right)));
    renderTypes();
    renderForm();
    render();
  };
}

export default {
  'qr-generator': qrStudio(['url', 'text', 'wifi', 'email', 'phone', 'sms', 'vcard'], { filename: 'qr-code' }),
  'wifi-qr': qrStudio(['wifi'], { card: true, filename: 'wifi-qr' }),
  'vcard-qr': qrStudio(['vcard'], { filename: 'contact-qr' }),
};
