// Network calculators: subnet/CIDR, subnet splitter, range to CIDR, IPv6, IP converter.
import { tools } from '../../lib/factories';
import type { ToolMount } from '../types';
import { h, stack, panel, input, select, segmented, textarea, notice, setChildren, debounce, field, table, button, downloadButton, copyButton, numberInput } from '../../lib/ui';
import { ensureStyles, injectStyle, copyRows } from './_dev';
import * as IP from './_ip';

const BIN_CSS = `.dv-bin{font-family:var(--mono);font-size:13px;line-height:1.8;overflow-x:auto;white-space:nowrap}
.dv-bin .net{color:var(--accent);font-weight:600}.dv-bin .host{color:var(--text-3)}
.dv-bin .lbl{display:inline-block;width:92px;color:var(--text-2);font-family:var(--font);font-size:12.5px}`;

function binLine(label: string, n: bigint, prefix: number): HTMLElement {
  const b = n.toString(2).padStart(32, '0');
  const parts: (string | HTMLElement)[] = [];
  for (let i = 0; i < 32; i++) {
    if (i && i % 8 === 0) parts.push('.');
    parts.push(h('span', { class: i < prefix ? 'net' : 'host' }, b[i]));
  }
  return h('div', null, h('span', { class: 'lbl' }, label), ...parts);
}

const prefixOptions = () =>
  Array.from({ length: 33 }, (_, i) => 32 - i).map((p) => {
    const mask = IP.formatV4(IP.maskOf(4, p));
    const hosts = p === 32 ? 1 : p === 31 ? 2 : 2 ** (32 - p) - 2;
    return { value: String(p), label: `/${p}  —  ${mask}  (${hosts.toLocaleString('en-US')} host${hosts === 1 ? '' : 's'})` };
  });

// ---------------------------------------------------------------------------
const subnetCalc: ToolMount = (root) => {
  ensureStyles();
  injectStyle('dv-bin', BIN_CSS);
  const ipIn = input({ mono: true, value: '192.168.1.0/24', placeholder: '192.168.1.10/24 or 10.0.0.5 255.255.0.0', attrs: { 'aria-label': 'IP address or CIDR' } });
  const prefSel = select(prefixOptions(), { value: '24', onChange: () => { const base = ipIn.value.trim().split(/[\s/]/)[0]; ipIn.value = `${base}/${prefSel.value}`; run(); } });
  const out = h('div', { class: 'tk-col' });
  function run() {
    const c = IP.parseCidr(ipIn.value, Number(prefSel.value));
    if (!c) return setChildren(out, notice('Enter an IPv4 address with a prefix (192.168.1.0/24) or a mask (192.168.1.0 255.255.255.0).', 'error'));
    if (c.addr.v === 6) return setChildren(out, notice(h('span', null, 'This is an IPv6 address. Use the ', h('a', { href: '/tools/ipv6-calculator/' }, 'IPv6 Subnet Calculator'), '.'), 'info'));
    if (prefSel.value !== String(c.prefix)) prefSel.value = String(c.prefix);
    const { net, last, mask } = IP.networkOf(c);
    const p = c.prefix;
    const total = 2 ** (32 - p);
    const usable = p === 32 ? 1 : p === 31 ? 2 : total - 2;
    const first = p >= 31 ? net : net + 1n;
    const lastHost = p >= 31 ? last : last - 1n;
    const wildcard = IP.MAX(4) ^ mask;
    const isNet = c.addr.n === net;
    const rows: [string, string, string?][] = [
      ['IP address', IP.formatV4(c.addr.n), isNet ? 'This is the network address' : c.addr.n === last && p < 31 ? 'This is the broadcast address' : undefined],
      ['CIDR notation', `${IP.formatV4(net)}/${p}`],
      ['Network address', IP.formatV4(net)],
      ['Broadcast address', p >= 31 ? 'None (point-to-point or host route)' : IP.formatV4(last)],
      ['First usable host', IP.formatV4(first)],
      ['Last usable host', IP.formatV4(lastHost)],
      ['Usable hosts', usable.toLocaleString('en-US'), p === 31 ? 'RFC 3021 point-to-point link' : p === 32 ? 'Single host' : undefined],
      ['Total addresses', total.toLocaleString('en-US')],
      ['Subnet mask', IP.formatV4(mask)],
      ['Wildcard mask', IP.formatV4(wildcard), 'Used in Cisco ACLs and OSPF'],
      ['IP class', IP.classV4(c.addr.n)],
      ['Address type', IP.classifyV4(c.addr.n)],
      ['Integer / hex', `${c.addr.n} / 0x${c.addr.n.toString(16).toUpperCase().padStart(8, '0')}`],
      ['Reverse DNS', IP.reverseDns(c.addr)],
      ['IPv4-mapped IPv6', `::ffff:${IP.formatV4(c.addr.n)}`],
    ];
    const bin = h(
      'div',
      { class: 'dv-bin dv-box' },
      binLine('Address', c.addr.n, p),
      binLine('Mask', mask, p),
      binLine('Network', net, p),
      binLine('Broadcast', last, p),
      h('div', { class: 'tk-hint', style: 'margin-top:4px;white-space:normal' }, `Network bits (${p}) are highlighted; host bits (${32 - p}) are grey.`),
    );
    const neighbours = h(
      'div',
      { class: 'dv-flex' },
      net > 0n ? button(`← ${IP.formatV4(net - BigInt(total))}/${p}`, { size: 'sm', variant: 'ghost', onClick: () => { ipIn.value = `${IP.formatV4(net - BigInt(total))}/${p}`; run(); } }) : null,
      last < IP.MAX(4) ? button(`${IP.formatV4(last + 1n)}/${p} →`, { size: 'sm', variant: 'ghost', onClick: () => { ipIn.value = `${IP.formatV4(last + 1n)}/${p}`; run(); } }) : null,
      h('a', { class: 'tk-btn sm', href: `/tools/cidr-splitter/#net=${encodeURIComponent(`${IP.formatV4(net)}/${p}`)}` }, 'Split this network'),
    );
    setChildren(out, panel('Subnet details', copyRows(rows)), panel('Binary', bin), panel('Neighbouring subnets', neighbours));
  }
  ipIn.addEventListener('input', debounce(run, 120));
  root.append(
    stack(
      panel(
        'Network',
        h('div', { class: 'tk-options' }, field('IP address / CIDR', ipIn, 'Mask can be written as /24 or 255.255.255.0', 'w-lg'), field('Prefix / subnet mask', prefSel, undefined, 'w-lg')),
        h('div', { class: 'dv-flex', style: 'margin-top:10px' }, h('span', { class: 'tk-hint' }, 'Examples:'), ...['10.0.0.0/8', '172.16.5.4/20', '192.168.10.77/27', '100.64.1.1/10', '203.0.113.9/31'].map((x) => button(x, { size: 'sm', variant: 'ghost', onClick: () => { ipIn.value = x; run(); } }))),
      ),
      out,
    ),
  );
  run();
};

// ---------------------------------------------------------------------------
const splitter: ToolMount = (root) => {
  ensureStyles();
  const fromHash = /^#net=(.+)$/.exec(location.hash);
  const netIn = input({ mono: true, value: fromHash ? decodeURIComponent(fromHash[1]) : '10.0.0.0/22', attrs: { 'aria-label': 'Network to split' } });
  if (fromHash) history.replaceState(null, '', location.pathname);
  const mode = segmented([{ value: 'prefix', label: 'New prefix' }, { value: 'count', label: 'Number of subnets' }, { value: 'hosts', label: 'Hosts per subnet' }], { value: 'count', onChange: () => run() });
  const val = numberInput({ value: 8, min: 1 });
  val.addEventListener('input', debounce(() => run(), 120));
  const out = h('div', { class: 'tk-col' });
  let csv = '';
  function run() {
    const c = IP.parseCidr(netIn.value);
    if (!c) return setChildren(out, notice('Enter a network in CIDR form, e.g. 10.0.0.0/16 or 2001:db8::/48.', 'error'));
    const bits = IP.BITS(c.addr.v);
    const v = Math.floor(Number(val.value));
    if (!Number.isFinite(v) || v < 1) return setChildren(out, notice('Enter a positive number.', 'warn'));
    let newPrefix: number;
    if (mode.value === 'prefix') newPrefix = v;
    else if (mode.value === 'count') newPrefix = c.prefix + Math.ceil(Math.log2(v));
    else {
      const need = c.addr.v === 4 ? v + 2 : v;
      newPrefix = bits - Math.ceil(Math.log2(Math.max(1, need)));
      if (c.addr.v === 4 && v <= 2 && v > 0) newPrefix = v === 1 ? 32 : 31;
    }
    if (newPrefix < c.prefix) return setChildren(out, notice(`The new prefix /${newPrefix} is larger than the network /${c.prefix}. Choose a longer prefix.`, 'warn'));
    if (newPrefix > bits) return setChildren(out, notice(`That would need a prefix longer than /${bits}.`, 'warn'));
    const { net } = IP.networkOf(c);
    const count = 1n << BigInt(newPrefix - c.prefix);
    const size = 1n << BigInt(bits - newPrefix);
    const shown = count > 4096n ? 4096 : Number(count);
    const rows: string[][] = [];
    for (let i = 0; i < shown; i++) {
      const start = net + BigInt(i) * size;
      const end = start + size - 1n;
      const a = { v: c.addr.v, n: start };
      if (c.addr.v === 4) {
        const usable = newPrefix === 32 ? 1n : newPrefix === 31 ? 2n : size - 2n;
        rows.push([String(i + 1), `${IP.formatV4(start)}/${newPrefix}`, IP.formatV4(newPrefix >= 31 ? start : start + 1n), IP.formatV4(newPrefix >= 31 ? end : end - 1n), newPrefix >= 31 ? '—' : IP.formatV4(end), IP.fmtBig(usable)]);
      } else rows.push([String(i + 1), `${IP.formatAddr(a)}/${newPrefix}`, IP.formatAddr(a), IP.formatV6(end), '', IP.fmtBig(size)]);
    }
    const headers = c.addr.v === 4 ? ['#', 'Subnet', 'First host', 'Last host', 'Broadcast', 'Usable hosts'] : ['#', 'Subnet', 'First address', 'Last address', '', 'Addresses'];
    csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
    setChildren(
      out,
      notice(`${IP.formatAddr({ v: c.addr.v, n: net })}/${c.prefix} splits into ${IP.fmtBig(count)} subnet${count === 1n ? '' : 's'} of /${newPrefix} (${IP.fmtBig(size)} addresses each).${count > 4096n ? ' Showing the first 4,096.' : ''}`, 'info'),
      panel({ title: 'Subnets', actions: [downloadButton('CSV', () => csv, 'subnets.csv', 'text/csv'), copyButton(() => rows.map((r) => r[1]).join('\n'), 'Copy list')] }, table(headers, rows)),
    );
  }
  netIn.addEventListener('input', debounce(run, 150));
  root.append(stack(panel('Split a network', h('div', { class: 'tk-options' }, field('Network (CIDR)', netIn, undefined, 'w-lg'), field('Value', val, undefined, 'w-sm')), h('div', { style: 'margin-top:10px' }, mode)), out));
  run();
};

// ---------------------------------------------------------------------------
const rangeToCidr: ToolMount = (root) => {
  ensureStyles();
  const inp = textarea({ rows: 6, mono: true, value: '192.168.1.10 - 192.168.1.100\n10.0.0.0-10.0.3.255\n2001:db8::1 - 2001:db8::ff' });
  const mode = segmented([{ value: 'range', label: 'Ranges → CIDR' }, { value: 'cidr', label: 'CIDR → ranges' }, { value: 'merge', label: 'Merge CIDR list' }], { value: 'range', onChange: () => run() });
  const out = textarea({ rows: 10, mono: true, readonly: true });
  const info = h('div');
  function parseRange(line: string): { v: IP.Family; a: bigint; b: bigint } | string {
    const m = /^\s*(\S+)\s*(?:-|–|to|,|\s)\s*(\S+)\s*$/i.exec(line);
    if (!m) return `"${line}": write ranges as "start - end"`;
    const a = IP.parseAddr(m[1]);
    const b = IP.parseAddr(m[2]);
    if (!a || !b) return `"${line}": invalid IP address`;
    if (a.v !== b.v) return `"${line}": mixes IPv4 and IPv6`;
    return a.n <= b.n ? { v: a.v, a: a.n, b: b.n } : { v: a.v, a: b.n, b: a.n };
  }
  function run() {
    const lines = inp.value.split('\n').map((l) => l.trim()).filter(Boolean);
    const errs: string[] = [];
    const res: string[] = [];
    if (mode.value === 'range') {
      for (const l of lines) {
        const r = parseRange(l);
        if (typeof r === 'string') {
          errs.push(r);
          continue;
        }
        const cs = IP.rangeToCidrs(r.v, r.a, r.b);
        res.push(`# ${l}`, ...cs.map((c) => `${IP.formatAddr(c.addr)}/${c.prefix}`));
      }
    } else if (mode.value === 'cidr') {
      for (const l of lines) {
        const c = IP.parseCidr(l);
        if (!c || !l.includes('/')) {
          errs.push(`"${l}": not a CIDR block`);
          continue;
        }
        const { net, last, size } = IP.networkOf(c);
        res.push(`${IP.formatAddr({ v: c.addr.v, n: net })} - ${IP.formatAddr({ v: c.addr.v, n: last })}  (${IP.fmtBig(size)} addresses)`);
      }
    } else {
      const ranges: { v: IP.Family; a: bigint; b: bigint }[] = [];
      for (const l of lines) {
        const c = IP.parseCidr(l);
        if (c) {
          const { net, last } = IP.networkOf(c);
          ranges.push({ v: c.addr.v, a: net, b: last });
          continue;
        }
        const r = parseRange(l);
        if (typeof r === 'string') errs.push(r);
        else ranges.push(r);
      }
      for (const v of [4, 6] as IP.Family[]) {
        const list = ranges.filter((r) => r.v === v).sort((x, y) => (x.a < y.a ? -1 : x.a > y.a ? 1 : 0));
        const merged: { a: bigint; b: bigint }[] = [];
        for (const r of list) {
          const lastM = merged[merged.length - 1];
          if (lastM && r.a <= lastM.b + 1n) lastM.b = r.b > lastM.b ? r.b : lastM.b;
          else merged.push({ a: r.a, b: r.b });
        }
        for (const m of merged) res.push(...IP.rangeToCidrs(v, m.a, m.b).map((c) => `${IP.formatAddr(c.addr)}/${c.prefix}`));
      }
    }
    out.value = res.join('\n');
    setChildren(info, errs.length ? notice(errs.join(' · '), 'warn') : null);
  }
  inp.addEventListener('input', debounce(run, 150));
  root.append(
    stack(
      panel('Input', mode, h('div', { style: 'margin-top:10px' }, inp), h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'One entry per line. Ranges: "start - end". Works with IPv4 and IPv6.')),
      info,
      panel({ title: 'Result', actions: [copyButton(() => out.value.split('\n').filter((l) => !l.startsWith('#')).join('\n'))] }, out),
    ),
  );
  run();
};

// ---------------------------------------------------------------------------
const ipv6Calc: ToolMount = (root) => {
  ensureStyles();
  const inp = input({ mono: true, value: '2001:db8:85a3::8a2e:370:7334/64', attrs: { 'aria-label': 'IPv6 address' } });
  const out = h('div', { class: 'tk-col' });
  function run() {
    const raw = inp.value.trim();
    const c = IP.parseCidr(raw, 128);
    if (!c) return setChildren(out, notice('Enter an IPv6 address, optionally with a prefix, e.g. 2001:db8::1/64.', 'error'));
    if (c.addr.v === 4) {
      const n = c.addr.n;
      return setChildren(out, panel('IPv4 → IPv6', copyRows([
        ['IPv4-mapped', `::ffff:${IP.formatV4(n)}`],
        ['IPv4-mapped (hex)', `::ffff:${(n >> 16n).toString(16)}:${(n & 0xffffn).toString(16)}`],
        ['6to4 prefix', `2002:${(n >> 16n).toString(16)}:${(n & 0xffffn).toString(16)}::/48`],
        ['NAT64 (64:ff9b::/96)', `64:ff9b::${(n >> 16n).toString(16)}:${(n & 0xffffn).toString(16)}`],
      ])));
    }
    const { net, last, size } = IP.networkOf(c);
    const p = c.prefix;
    const rows: [string, string, string?][] = [
      ['Compressed (RFC 5952)', IP.formatV6(c.addr.n)],
      ['Expanded', IP.formatV6Full(c.addr.n)],
      ['Prefix', `/${p}`],
      ['Network', `${IP.formatV6(net)}/${p}`],
      ['First address', IP.formatV6(net)],
      ['Last address', IP.formatV6(last)],
      ['Addresses in prefix', `${IP.fmtBig(size)} (2^${128 - p})`],
      ['/64 subnets', p <= 64 ? `${IP.fmtBig(1n << BigInt(64 - p))}` : '—', p <= 64 ? 'Standard LAN size is /64' : undefined],
      ['Type', IP.classifyV6(c.addr.n)],
      ['Prefix mask', IP.formatV6(IP.maskOf(6, p))],
      ['Interface ID (last 64 bits)', IP.formatV6Full(c.addr.n).split(':').slice(4).join(':')],
      ['Reverse DNS', IP.reverseDns(c.addr)],
      ['Decimal', c.addr.n.toString()],
    ];
    if (c.addr.n >> 32n === 0xffffn) rows.push(['Embedded IPv4', IP.formatV4(c.addr.n & 0xffffffffn)]);
    if (c.addr.n >> 112n === 0x2002n) rows.push(['6to4 IPv4', IP.formatV4((c.addr.n >> 80n) & 0xffffffffn)]);
    const groups = IP.v6Groups(c.addr.n).map((g) => g.toString(2).padStart(16, '0'));
    const bin = h('div', { class: 'dv-bin dv-box', style: 'white-space:normal' }, groups.map((g, gi) => h('span', { style: 'display:inline-block;margin-right:8px' }, [...g].map((b, bi) => h('span', { class: gi * 16 + bi < p ? 'net' : 'host' }, b)))));
    setChildren(out, panel('Details', copyRows(rows)), panel('Binary', bin));
  }
  injectStyle('dv-bin', BIN_CSS);
  inp.addEventListener('input', debounce(run, 120));
  root.append(
    stack(
      panel(
        'IPv6 address',
        field('Address with optional /prefix (an IPv4 address shows its IPv6 forms)', inp),
        h('div', { class: 'dv-flex', style: 'margin-top:10px' }, h('span', { class: 'tk-hint' }, 'Examples:'), ...['fe80::1ff:fe23:4567:890a/64', '2001:0db8:0000:0000:0000:ff00:0042:8329', '::ffff:192.0.2.128', 'fd12:3456:789a::/48', '192.168.1.1'].map((x) => button(x, { size: 'sm', variant: 'ghost', onClick: () => { inp.value = x; run(); } }))),
      ),
      out,
    ),
  );
  run();
};

// ---------------------------------------------------------------------------
function parseAnyIPv4(s: string): bigint | null {
  const t = s.trim();
  let n = IP.parseV4(t);
  if (n !== null) return n;
  if (/^\d+$/.test(t)) {
    const v = BigInt(t);
    return v <= IP.MAX(4) ? v : null;
  }
  if (/^0x[0-9a-f]{1,8}$/i.test(t)) return BigInt(t);
  if (/^[01]{32}$/.test(t)) return BigInt('0b' + t);
  if (/^[01]{8}(\.[01]{8}){3}$/.test(t)) return BigInt('0b' + t.replace(/\./g, ''));
  const hx = /^([0-9a-f]{1,2})\.([0-9a-f]{1,2})\.([0-9a-f]{1,2})\.([0-9a-f]{1,2})$/i.exec(t.replace(/0x/gi, ''));
  if (hx && /[a-f]|0x/i.test(t)) return hx.slice(1).reduce((acc, x) => (acc << 8n) | BigInt(parseInt(x, 16)), 0n);
  const oc = /^(0[0-7]{0,3})\.(0[0-7]{0,3})\.(0[0-7]{0,3})\.(0[0-7]{0,3})$/.exec(t);
  if (oc) {
    n = oc.slice(1).reduce((acc, x) => (acc << 8n) | BigInt(parseInt(x, 8)), 0n);
    return n;
  }
  return null;
}

const ipConverter: ToolMount = (root) => {
  ensureStyles();
  const inp = input({ mono: true, value: '192.168.1.1', attrs: { 'aria-label': 'IP address' } });
  const out = h('div', { class: 'tk-col' });
  function run() {
    const t = inp.value.trim();
    if (!t) return setChildren(out, h('div', { class: 'tk-hint' }, 'Enter an IP address in any format.'));
    const v4 = parseAnyIPv4(t);
    if (v4 !== null) {
      const o = [24n, 16n, 8n, 0n].map((s) => (v4 >> s) & 255n);
      return setChildren(out, panel('IPv4 formats', copyRows([
        ['Dotted decimal', IP.formatV4(v4)],
        ['Decimal (integer)', v4.toString()],
        ['Hexadecimal', '0x' + v4.toString(16).toUpperCase().padStart(8, '0')],
        ['Dotted hex', o.map((x) => x.toString(16).toUpperCase().padStart(2, '0')).join('.')],
        ['Binary', v4.toString(2).padStart(32, '0')],
        ['Dotted binary', o.map((x) => x.toString(2).padStart(8, '0')).join('.')],
        ['Dotted octal', o.map((x) => '0' + x.toString(8)).join('.')],
        ['IPv4-mapped IPv6', `::ffff:${IP.formatV4(v4)}`],
        ['IPv4-mapped IPv6 (hex)', `::ffff:${(v4 >> 16n).toString(16)}:${(v4 & 0xffffn).toString(16)}`],
        ['6to4 prefix', `2002:${(v4 >> 16n).toString(16).padStart(4, '0')}:${(v4 & 0xffffn).toString(16).padStart(4, '0')}::/48`],
        ['Reverse DNS', IP.reverseDns({ v: 4, n: v4 })],
        ['Type', IP.classifyV4(v4)],
      ])));
    }
    const v6 = IP.parseV6(t) ?? (/^\d{20,40}$/.test(t) && BigInt(t) <= IP.MAX(6) ? BigInt(t) : null) ?? (/^0x[0-9a-f]{9,32}$/i.test(t) ? BigInt(t) : null);
    if (v6 !== null) {
      return setChildren(out, panel('IPv6 formats', copyRows([
        ['Compressed', IP.formatV6(v6)],
        ['Expanded', IP.formatV6Full(v6)],
        ['Decimal (integer)', v6.toString()],
        ['Hexadecimal', '0x' + v6.toString(16).padStart(32, '0')],
        ['Binary', v6.toString(2).padStart(128, '0').replace(/(.{16})(?!$)/g, '$1:')],
        ['Reverse DNS', IP.reverseDns({ v: 6, n: v6 })],
        ['Type', IP.classifyV6(v6)],
        ...(v6 >> 32n === 0xffffn ? [['Embedded IPv4', IP.formatV4(v6 & 0xffffffffn)] as [string, string]] : []),
      ])));
    }
    setChildren(out, notice('Not a recognised IP address. Try 192.168.1.1, 3232235777, 0xC0A80101, 11000000.10101000.00000001.00000001 or 2001:db8::1.', 'error'));
  }
  inp.addEventListener('input', debounce(run, 100));
  root.append(
    stack(
      panel(
        'IP address',
        field('IPv4 or IPv6 in any format: dotted, integer, hex, binary or octal', inp),
        h('div', { class: 'dv-flex', style: 'margin-top:10px' }, h('span', { class: 'tk-hint' }, 'Examples:'), ...['3232235777', '0xC0A80101', '11000000.10101000.00000001.00000001', '0300.0250.0001.0001', '2001:db8::ff00:42:8329'].map((x) => button(x, { size: 'sm', variant: 'ghost', onClick: () => { inp.value = x; run(); } }))),
      ),
      out,
    ),
  );
  run();
};

export default tools({
  'subnet-calculator': subnetCalc,
  'cidr-splitter': splitter,
  'ip-range-to-cidr': rangeToCidr,
  'ipv6-calculator': ipv6Calc,
  'ip-converter': ipConverter,
});
