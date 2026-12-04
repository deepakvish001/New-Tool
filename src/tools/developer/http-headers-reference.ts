// HTTP headers reference with search and filters.
import type { ToolMount } from '../types';
import { h, stack, panel, input, setChildren, debounce, badge, copyText, toast } from '../../lib/ui';
import { ensureStyles, injectStyle, chip } from './_dev';

type Kind = 'Request' | 'Response' | 'Both';
interface Header {
  name: string;
  kind: Kind;
  cat: string;
  desc: string;
  ex: string;
}

const HEADERS: Header[] = [
  // Content negotiation
  { name: 'Accept', kind: 'Request', cat: 'Content negotiation', desc: 'Media types the client can handle, with optional q-weights.', ex: 'Accept: application/json, text/plain;q=0.8' },
  { name: 'Accept-Encoding', kind: 'Request', cat: 'Content negotiation', desc: 'Compression algorithms the client supports.', ex: 'Accept-Encoding: gzip, deflate, br, zstd' },
  { name: 'Accept-Language', kind: 'Request', cat: 'Content negotiation', desc: 'Preferred human languages for the response.', ex: 'Accept-Language: en-IN, en;q=0.9, hi;q=0.8' },
  { name: 'Content-Type', kind: 'Both', cat: 'Content', desc: 'Media type of the body, plus parameters such as charset or multipart boundary.', ex: 'Content-Type: application/json; charset=utf-8' },
  { name: 'Content-Length', kind: 'Both', cat: 'Content', desc: 'Size of the body in bytes.', ex: 'Content-Length: 348' },
  { name: 'Content-Encoding', kind: 'Response', cat: 'Content', desc: 'Compression applied to the body.', ex: 'Content-Encoding: br' },
  { name: 'Content-Language', kind: 'Response', cat: 'Content', desc: 'Language(s) of the content.', ex: 'Content-Language: en-GB' },
  { name: 'Content-Disposition', kind: 'Response', cat: 'Content', desc: 'Whether to display inline or download as an attachment, and the file name.', ex: 'Content-Disposition: attachment; filename="report.pdf"' },
  { name: 'Content-Location', kind: 'Response', cat: 'Content', desc: 'Alternate URL for the returned content.', ex: 'Content-Location: /docs/en/index.html' },
  { name: 'Transfer-Encoding', kind: 'Response', cat: 'Connection', desc: 'Encoding used to transfer the message (HTTP/1.1), usually chunked.', ex: 'Transfer-Encoding: chunked' },
  { name: 'Vary', kind: 'Response', cat: 'Caching', desc: 'Request headers that affect the response; caches store separate variants.', ex: 'Vary: Accept-Encoding, Origin' },
  // Caching
  { name: 'Cache-Control', kind: 'Both', cat: 'Caching', desc: 'Caching directives such as max-age, no-store, private, immutable, stale-while-revalidate.', ex: 'Cache-Control: public, max-age=31536000, immutable' },
  { name: 'ETag', kind: 'Response', cat: 'Caching', desc: 'Identifier of a specific version of a resource, used for revalidation.', ex: 'ETag: "33a64df551425fcc55e4d42a148795d9f25f89d4"' },
  { name: 'If-None-Match', kind: 'Request', cat: 'Conditional requests', desc: 'Return 304 Not Modified if the ETag still matches.', ex: 'If-None-Match: "33a64df5"' },
  { name: 'If-Match', kind: 'Request', cat: 'Conditional requests', desc: 'Only perform the request if the ETag matches (prevents lost updates).', ex: 'If-Match: "33a64df5"' },
  { name: 'Last-Modified', kind: 'Response', cat: 'Caching', desc: 'Date the resource last changed.', ex: 'Last-Modified: Wed, 21 Oct 2026 07:28:00 GMT' },
  { name: 'If-Modified-Since', kind: 'Request', cat: 'Conditional requests', desc: 'Return 304 if the resource has not changed since this date.', ex: 'If-Modified-Since: Wed, 21 Oct 2026 07:28:00 GMT' },
  { name: 'If-Unmodified-Since', kind: 'Request', cat: 'Conditional requests', desc: 'Only proceed if the resource has not changed since this date.', ex: 'If-Unmodified-Since: Wed, 21 Oct 2026 07:28:00 GMT' },
  { name: 'Expires', kind: 'Response', cat: 'Caching', desc: 'Date after which the response is stale (Cache-Control max-age takes precedence).', ex: 'Expires: Thu, 01 Jan 2027 00:00:00 GMT' },
  { name: 'Age', kind: 'Response', cat: 'Caching', desc: 'Seconds the response has been in a proxy cache.', ex: 'Age: 24' },
  { name: 'Pragma', kind: 'Request', cat: 'Caching', desc: 'Legacy HTTP/1.0 cache control (no-cache).', ex: 'Pragma: no-cache' },
  // Auth
  { name: 'Authorization', kind: 'Request', cat: 'Authentication', desc: 'Credentials for the server: Bearer token, Basic user:password, etc.', ex: 'Authorization: Bearer eyJhbGciOi…' },
  { name: 'WWW-Authenticate', kind: 'Response', cat: 'Authentication', desc: 'Sent with 401 to say how to authenticate.', ex: 'WWW-Authenticate: Bearer realm="api", error="invalid_token"' },
  { name: 'Proxy-Authorization', kind: 'Request', cat: 'Authentication', desc: 'Credentials for a proxy server.', ex: 'Proxy-Authorization: Basic dXNlcjpwYXNz' },
  { name: 'Proxy-Authenticate', kind: 'Response', cat: 'Authentication', desc: 'Sent with 407 to say how to authenticate with the proxy.', ex: 'Proxy-Authenticate: Basic realm="proxy"' },
  // Cookies
  { name: 'Cookie', kind: 'Request', cat: 'Cookies', desc: 'Cookies previously set by the server.', ex: 'Cookie: session=abc123; theme=dark' },
  { name: 'Set-Cookie', kind: 'Response', cat: 'Cookies', desc: 'Stores a cookie, with attributes such as Expires, Path, Domain, Secure, HttpOnly and SameSite.', ex: 'Set-Cookie: session=abc123; Path=/; Secure; HttpOnly; SameSite=Lax' },
  // CORS
  { name: 'Origin', kind: 'Request', cat: 'CORS', desc: 'Origin (scheme, host, port) that started the request.', ex: 'Origin: https://app.example.com' },
  { name: 'Access-Control-Allow-Origin', kind: 'Response', cat: 'CORS', desc: 'Which origin may read the response: one origin or *.', ex: 'Access-Control-Allow-Origin: https://app.example.com' },
  { name: 'Access-Control-Allow-Methods', kind: 'Response', cat: 'CORS', desc: 'Methods allowed in a cross-origin request (preflight reply).', ex: 'Access-Control-Allow-Methods: GET, POST, PUT, DELETE' },
  { name: 'Access-Control-Allow-Headers', kind: 'Response', cat: 'CORS', desc: 'Request headers allowed in a cross-origin request (preflight reply).', ex: 'Access-Control-Allow-Headers: Content-Type, Authorization' },
  { name: 'Access-Control-Allow-Credentials', kind: 'Response', cat: 'CORS', desc: 'Whether the response may be shared when cookies or auth are sent. Cannot be used with origin *.', ex: 'Access-Control-Allow-Credentials: true' },
  { name: 'Access-Control-Expose-Headers', kind: 'Response', cat: 'CORS', desc: 'Response headers that scripts are allowed to read.', ex: 'Access-Control-Expose-Headers: X-Total-Count, ETag' },
  { name: 'Access-Control-Max-Age', kind: 'Response', cat: 'CORS', desc: 'How long (seconds) the preflight result can be cached.', ex: 'Access-Control-Max-Age: 86400' },
  { name: 'Access-Control-Request-Method', kind: 'Request', cat: 'CORS', desc: 'Sent in a preflight to say which method the real request will use.', ex: 'Access-Control-Request-Method: PUT' },
  { name: 'Access-Control-Request-Headers', kind: 'Request', cat: 'CORS', desc: 'Sent in a preflight to list headers the real request will use.', ex: 'Access-Control-Request-Headers: content-type, authorization' },
  // Security
  { name: 'Strict-Transport-Security', kind: 'Response', cat: 'Security', desc: 'Forces browsers to use HTTPS for the domain (HSTS).', ex: 'Strict-Transport-Security: max-age=63072000; includeSubDomains; preload' },
  { name: 'Content-Security-Policy', kind: 'Response', cat: 'Security', desc: 'Controls which sources of scripts, styles, images and frames the page may load. Mitigates XSS.', ex: "Content-Security-Policy: default-src 'self'; img-src 'self' data:" },
  { name: 'Content-Security-Policy-Report-Only', kind: 'Response', cat: 'Security', desc: 'Like CSP but only reports violations without blocking.', ex: "Content-Security-Policy-Report-Only: default-src 'self'; report-to csp" },
  { name: 'X-Content-Type-Options', kind: 'Response', cat: 'Security', desc: 'Stops MIME sniffing; the browser must trust Content-Type.', ex: 'X-Content-Type-Options: nosniff' },
  { name: 'X-Frame-Options', kind: 'Response', cat: 'Security', desc: 'Whether the page may be framed (clickjacking protection). Superseded by CSP frame-ancestors.', ex: 'X-Frame-Options: DENY' },
  { name: 'Referrer-Policy', kind: 'Response', cat: 'Security', desc: 'How much referrer information is sent with requests.', ex: 'Referrer-Policy: strict-origin-when-cross-origin' },
  { name: 'Permissions-Policy', kind: 'Response', cat: 'Security', desc: 'Enables or disables browser features (camera, geolocation…) for the page and its frames.', ex: 'Permissions-Policy: camera=(), geolocation=(self)' },
  { name: 'Cross-Origin-Opener-Policy', kind: 'Response', cat: 'Security', desc: 'Isolates the browsing context from cross-origin windows (COOP).', ex: 'Cross-Origin-Opener-Policy: same-origin' },
  { name: 'Cross-Origin-Embedder-Policy', kind: 'Response', cat: 'Security', desc: 'Requires embedded resources to opt in (COEP); needed with COOP for SharedArrayBuffer.', ex: 'Cross-Origin-Embedder-Policy: require-corp' },
  { name: 'Cross-Origin-Resource-Policy', kind: 'Response', cat: 'Security', desc: 'Which origins may embed this resource (CORP).', ex: 'Cross-Origin-Resource-Policy: same-site' },
  { name: 'X-XSS-Protection', kind: 'Response', cat: 'Security', desc: 'Legacy XSS filter switch; modern browsers ignore it. Use CSP instead.', ex: 'X-XSS-Protection: 0' },
  // Fetch metadata
  { name: 'Sec-Fetch-Site', kind: 'Request', cat: 'Fetch metadata', desc: 'Relationship between the requester and target: same-origin, same-site, cross-site or none.', ex: 'Sec-Fetch-Site: cross-site' },
  { name: 'Sec-Fetch-Mode', kind: 'Request', cat: 'Fetch metadata', desc: 'Request mode: navigate, cors, no-cors, same-origin or websocket.', ex: 'Sec-Fetch-Mode: cors' },
  { name: 'Sec-Fetch-Dest', kind: 'Request', cat: 'Fetch metadata', desc: 'Where the response will be used: document, image, script, empty…', ex: 'Sec-Fetch-Dest: empty' },
  { name: 'Sec-Fetch-User', kind: 'Request', cat: 'Fetch metadata', desc: 'Sent as ?1 when a navigation was triggered by the user.', ex: 'Sec-Fetch-User: ?1' },
  // Client hints & identity
  { name: 'User-Agent', kind: 'Request', cat: 'Client info', desc: 'Identifies the client software (browser, OS, library).', ex: 'User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) …' },
  { name: 'Referer', kind: 'Request', cat: 'Client info', desc: 'Address of the page that linked to the resource (the historical misspelling is official).', ex: 'Referer: https://www.example.com/page' },
  { name: 'Sec-CH-UA', kind: 'Request', cat: 'Client hints', desc: 'Browser brands and major versions (User-Agent Client Hints).', ex: 'Sec-CH-UA: "Chromium";v="132", "Google Chrome";v="132"' },
  { name: 'Sec-CH-UA-Mobile', kind: 'Request', cat: 'Client hints', desc: 'Whether the browser is on a mobile device.', ex: 'Sec-CH-UA-Mobile: ?0' },
  { name: 'Sec-CH-UA-Platform', kind: 'Request', cat: 'Client hints', desc: 'Operating system name.', ex: 'Sec-CH-UA-Platform: "Windows"' },
  { name: 'Accept-CH', kind: 'Response', cat: 'Client hints', desc: 'Asks the browser to send additional client hints on later requests.', ex: 'Accept-CH: Sec-CH-UA-Platform-Version, Sec-CH-UA-Model' },
  { name: 'DNT', kind: 'Request', cat: 'Client info', desc: 'Do Not Track preference (deprecated).', ex: 'DNT: 1' },
  { name: 'Sec-GPC', kind: 'Request', cat: 'Client info', desc: 'Global Privacy Control: the user opts out of selling/sharing data.', ex: 'Sec-GPC: 1' },
  // Connection & routing
  { name: 'Host', kind: 'Request', cat: 'Connection', desc: 'Domain name (and port) of the server; required in HTTP/1.1.', ex: 'Host: api.example.com' },
  { name: 'Connection', kind: 'Both', cat: 'Connection', desc: 'Whether to keep the connection open (HTTP/1.1 only).', ex: 'Connection: keep-alive' },
  { name: 'Keep-Alive', kind: 'Both', cat: 'Connection', desc: 'Timeout and max requests for a persistent connection.', ex: 'Keep-Alive: timeout=5, max=1000' },
  { name: 'Upgrade', kind: 'Both', cat: 'Connection', desc: 'Asks to switch protocol, e.g. to WebSocket.', ex: 'Upgrade: websocket' },
  { name: 'Alt-Svc', kind: 'Response', cat: 'Connection', desc: 'Advertises alternative services such as HTTP/3.', ex: 'Alt-Svc: h3=":443"; ma=86400' },
  { name: 'Location', kind: 'Response', cat: 'Redirects', desc: 'URL to redirect to (3xx) or of a newly created resource (201).', ex: 'Location: /orders/1042' },
  { name: 'Refresh', kind: 'Response', cat: 'Redirects', desc: 'Reload or redirect after a delay (non-standard but widely supported).', ex: 'Refresh: 5; url=https://example.com/' },
  { name: 'Forwarded', kind: 'Request', cat: 'Proxies', desc: 'Standard way for proxies to pass the original client details.', ex: 'Forwarded: for=192.0.2.60;proto=https;by=203.0.113.43' },
  { name: 'X-Forwarded-For', kind: 'Request', cat: 'Proxies', desc: 'Original client IP address(es) added by proxies and load balancers.', ex: 'X-Forwarded-For: 203.0.113.195, 70.41.3.18' },
  { name: 'X-Forwarded-Proto', kind: 'Request', cat: 'Proxies', desc: 'Protocol (http or https) the client used to reach the proxy.', ex: 'X-Forwarded-Proto: https' },
  { name: 'X-Forwarded-Host', kind: 'Request', cat: 'Proxies', desc: 'Original Host requested by the client.', ex: 'X-Forwarded-Host: www.example.com' },
  { name: 'Via', kind: 'Both', cat: 'Proxies', desc: 'Proxies the message passed through.', ex: 'Via: 1.1 varnish, 1.1 cloudfront' },
  // Ranges
  { name: 'Range', kind: 'Request', cat: 'Range requests', desc: 'Asks for part of a resource.', ex: 'Range: bytes=0-1023' },
  { name: 'Accept-Ranges', kind: 'Response', cat: 'Range requests', desc: 'Says whether the server supports range requests.', ex: 'Accept-Ranges: bytes' },
  { name: 'Content-Range', kind: 'Response', cat: 'Range requests', desc: 'Where the partial body fits in the full resource.', ex: 'Content-Range: bytes 0-1023/146515' },
  { name: 'If-Range', kind: 'Request', cat: 'Range requests', desc: 'Only send the range if the resource is unchanged; otherwise send it all.', ex: 'If-Range: "33a64df5"' },
  // Misc
  { name: 'Allow', kind: 'Response', cat: 'Other', desc: 'Methods supported by the resource (sent with 405).', ex: 'Allow: GET, HEAD, POST' },
  { name: 'Retry-After', kind: 'Response', cat: 'Other', desc: 'How long to wait before retrying (with 429 or 503), in seconds or as a date.', ex: 'Retry-After: 120' },
  { name: 'Date', kind: 'Both', cat: 'Other', desc: 'Date and time the message was sent.', ex: 'Date: Fri, 04 Dec 2026 10:00:00 GMT' },
  { name: 'Server', kind: 'Response', cat: 'Other', desc: 'Software used by the origin server.', ex: 'Server: nginx/1.27.0' },
  { name: 'Link', kind: 'Response', cat: 'Other', desc: 'Related resources, e.g. preload hints or pagination links.', ex: 'Link: </style.css>; rel=preload; as=style' },
  { name: 'Expect', kind: 'Request', cat: 'Other', desc: 'Expectations the server must meet, typically 100-continue.', ex: 'Expect: 100-continue' },
  { name: 'Server-Timing', kind: 'Response', cat: 'Other', desc: 'Performance metrics for the request, visible in browser DevTools.', ex: 'Server-Timing: db;dur=53, app;dur=47.2' },
  { name: 'X-Request-ID', kind: 'Both', cat: 'Other', desc: 'Correlation ID to trace a request across services (de facto standard).', ex: 'X-Request-ID: f058ebd6-02f7-4d3f-942e-904344e8cde5' },
  { name: 'X-Requested-With', kind: 'Request', cat: 'Other', desc: 'Marks AJAX requests (XMLHttpRequest); used by some frameworks.', ex: 'X-Requested-With: XMLHttpRequest' },
  { name: 'X-RateLimit-Limit', kind: 'Response', cat: 'Rate limiting', desc: 'Requests allowed in the current window (de facto standard; see also RateLimit).', ex: 'X-RateLimit-Limit: 5000' },
  { name: 'X-RateLimit-Remaining', kind: 'Response', cat: 'Rate limiting', desc: 'Requests left in the current window.', ex: 'X-RateLimit-Remaining: 4987' },
  { name: 'X-RateLimit-Reset', kind: 'Response', cat: 'Rate limiting', desc: 'When the window resets (Unix time or seconds).', ex: 'X-RateLimit-Reset: 1767225600' },
  { name: 'Idempotency-Key', kind: 'Request', cat: 'Other', desc: 'Unique key so a retried POST is processed only once (payments APIs).', ex: 'Idempotency-Key: 8e03978e-40d5-43e8-bc93-6894a57f9324' },
  { name: 'Prefer', kind: 'Request', cat: 'Other', desc: 'Client preferences such as return=minimal or respond-async.', ex: 'Prefer: return=representation' },
  { name: 'Clear-Site-Data', kind: 'Response', cat: 'Security', desc: 'Clears cookies, storage and cache for the site (e.g. on logout).', ex: 'Clear-Site-Data: "cache", "cookies", "storage"' },
];

const mount: ToolMount = (root) => {
  ensureStyles();
  injectStyle(
    'dv-hdr',
    `.dv-hdr-card code{font-family:var(--mono);font-size:12px;background:var(--surface-2);border:1px solid var(--border);border-radius:6px;padding:4px 7px;display:block;word-break:break-all;margin-top:6px}
.dv-hdr-card h4{font-family:var(--mono);font-size:14px;cursor:pointer}
.dv-hdr-card h4:hover{color:var(--accent)}`,
  );
  let kind = 'all';
  let cat = 'All';
  const cats = ['All', ...[...new Set(HEADERS.map((x) => x.cat))].sort()];
  const search = input({ placeholder: 'Search headers: cache, cors, cookie, auth…', attrs: { type: 'search', 'aria-label': 'Search headers' } });
  const kindChips = h('div', { class: 'dv-flex' });
  const catChips = h('div', { class: 'dv-flex' });
  const grid = h('div', { class: 'dv-cards' });
  const count = h('span', { class: 'tk-hint' });
  function chipsRender() {
    setChildren(kindChips, ...[['all', 'All'], ['Request', 'Request headers'], ['Response', 'Response headers']].map(([k, l]) => chip(l, kind === k, () => { kind = k; chipsRender(); render(); })));
    setChildren(catChips, ...cats.map((c) => chip(c, cat === c, () => { cat = c; chipsRender(); render(); }, c === 'All' ? HEADERS.length : HEADERS.filter((x) => x.cat === c).length)));
  }
  function render() {
    const q = search.value.trim().toLowerCase();
    const list = HEADERS.filter((x) => (kind === 'all' || x.kind === kind || x.kind === 'Both') && (cat === 'All' || x.cat === cat) && (!q || `${x.name} ${x.desc} ${x.cat} ${x.ex}`.toLowerCase().includes(q))).sort((a, b) => a.name.localeCompare(b.name));
    count.textContent = `${list.length} header${list.length === 1 ? '' : 's'}`;
    setChildren(
      grid,
      list.length
        ? list.map((x) =>
            h(
              'div',
              { class: 'dv-card dv-hdr-card' },
              h('div', { class: 'dv-flex', style: 'justify-content:space-between' }, h('h4', { style: 'margin:0', title: 'Copy name', onClick: async () => { await copyText(x.name); toast('Copied'); } }, x.name), badge(x.kind === 'Both' ? 'Request & response' : x.kind, x.kind === 'Response' ? 'ok' : x.kind === 'Request' ? '' : 'warn')),
              h('div', { class: 'tk-hint', style: 'margin-top:2px' }, x.cat),
              h('p', null, x.desc),
              h('code', null, x.ex),
            ),
          )
        : [h('div', { class: 'tk-hint' }, 'No headers match.')],
    );
  }
  search.addEventListener('input', debounce(render, 60));
  root.append(stack(panel({ title: 'Search', actions: [count] }, search, h('div', { style: 'margin-top:12px' }, kindChips), h('div', { style: 'margin-top:8px' }, catChips)), grid));
  chipsRender();
  render();
};

export default mount;
