// Server, container and CI configuration generators.
import { generatorTool, type OptionSpec, type OptionValues } from '../../lib/factories';
import { h } from '../../lib/ui';
import type { ToolMount } from '../types';
import { toYaml } from '../data/_convert';
import { filePanel, lines, list, port, saveAs } from './_devx-ui';

const one = (v: unknown) => String(v ?? '').replace(/[\r\n]+/g, ' ').trim();
const need = (v: unknown, what: string) => {
  const s = one(v);
  if (!s) throw new Error(`Enter ${what}.`);
  return s;
};
const yaml = (v: unknown) => toYaml(v, 2, { lineWidth: -1 });
/** Drop undefined, empty arrays and empty objects before writing YAML. */
function tidy(v: any): any {
  if (Array.isArray(v)) return v.map(tidy).filter((x) => x !== undefined);
  if (v && typeof v === 'object') {
    const o: Record<string, any> = {};
    for (const [k, x] of Object.entries(v)) {
      const y = tidy(x);
      if (y === undefined || (Array.isArray(y) && !y.length) || (y && typeof y === 'object' && !Array.isArray(y) && !Object.keys(y).length)) continue;
      o[k] = y;
    }
    return o;
  }
  return v;
}
const pairs = (s: unknown) =>
  lines(s).map((l) => {
    const at = l.indexOf('=');
    const k = (at < 0 ? l : l.slice(0, at)).trim();
    if (!/^[A-Za-z_][\w.-]*$/.test(k)) throw new Error(`"${k}" is not a valid variable name. Write one NAME=value per line.`);
    return [k, at < 0 ? '' : l.slice(at + 1).trim().replace(/^(["'])(.*)\1$/, '$2')] as const;
  });

// --- nginx --------------------------------------------------------------------------------
const nginx = generatorTool({
  mono: true,
  rows: 30,
  filename: 'site.conf',
  outputLabel: 'nginx config',
  options: [
    { key: 'kind', label: 'Site type', type: 'select', options: [{ value: 'static', label: 'Static files' }, { value: 'spa', label: 'Single-page app (React, Vue)' }, { value: 'proxy', label: 'Reverse proxy (Node, Python, Go)' }, { value: 'php', label: 'PHP-FPM (WordPress, Laravel)' }], default: 'proxy' },
    { key: 'domain', label: 'Domain', type: 'text', default: 'example.com' },
    { key: 'www', label: 'www', type: 'select', options: [{ value: 'to-root', label: 'Redirect www to the bare domain' }, { value: 'to-www', label: 'Redirect the bare domain to www' }, { value: 'both', label: 'Serve both' }, { value: 'no', label: 'No www' }] },
    { key: 'root', label: 'Web root', type: 'text', default: '/var/www/example.com', mono: true, showIf: (v) => v.kind !== 'proxy' },
    { key: 'up', label: 'App address', type: 'text', default: '127.0.0.1:3000', mono: true, showIf: (v) => v.kind === 'proxy' },
    { key: 'ws', label: 'WebSocket support', type: 'checkbox', default: true, showIf: (v) => v.kind === 'proxy' },
    { key: 'sock', label: 'PHP-FPM socket', type: 'text', default: 'unix:/run/php/php8.3-fpm.sock', mono: true, showIf: (v) => v.kind === 'php' },
    { key: 'ssl', label: 'HTTPS with Let’s Encrypt paths', type: 'checkbox', default: true },
    { key: 'h2', label: 'HTTP/2', type: 'checkbox', default: true, showIf: (v) => v.ssl },
    { key: 'hsts', label: 'HSTS header', type: 'checkbox', showIf: (v) => v.ssl },
    { key: 'gzip', label: 'gzip compression', type: 'checkbox', default: true },
    { key: 'cache', label: 'Cache static assets', type: 'checkbox', default: true, showIf: (v) => v.kind !== 'proxy' },
    { key: 'sec', label: 'Security headers', type: 'checkbox', default: true },
    { key: 'limit', label: 'Rate limit (requests per second, 0 = off)', type: 'number', default: 0, min: 0 },
    { key: 'body', label: 'Max upload size (MB)', type: 'number', default: 20, min: 0 },
  ],
  generate: (o) => {
    const d = need(o.domain, 'a domain').toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
    if (!/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)*[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(d)) throw new Error('Enter a plain domain such as example.com.');
    const safe = (v: string, what: string) => {
      if (/[\s;{}"'`$\\]/.test(v)) throw new Error(`${what} may not contain spaces, quotes, semicolons or braces.`);
      return v;
    };
    const L: string[] = [];
    const rate = Number(o.limit);
    if (!Number.isFinite(rate) || rate < 0) throw new Error('The rate limit must be 0 or more.');
    const body = Number(o.body);
    if (!Number.isFinite(body) || body < 0) throw new Error('The upload size must be 0 or more.');
    const zone = d.replace(/[^a-z0-9]/g, '_');
    if (rate > 0) L.push(`limit_req_zone $binary_remote_addr zone=${zone}:10m rate=${Math.max(1, Math.round(rate))}r/s;`, '');
    if (o.kind === 'proxy' && o.ws) L.push('map $http_upgrade $connection_upgrade {', '    default upgrade;', "    ''      close;", '}', '');
    const main = o.www === 'to-www' ? `www.${d}` : d;
    const names = o.www === 'both' ? `${d} www.${d}` : main;
    const other = o.www === 'to-root' ? `www.${d}` : o.www === 'to-www' ? d : '';
    const cert = [`    ssl_certificate     /etc/letsencrypt/live/${d}/fullchain.pem;`, `    ssl_certificate_key /etc/letsencrypt/live/${d}/privkey.pem;`];
    const listen = () => (o.ssl ? ['    listen 443 ssl;', '    listen [::]:443 ssl;', ...(o.h2 ? ['    http2 on;'] : [])] : ['    listen 80;', '    listen [::]:80;']);
    if (o.ssl) L.push('# Redirect HTTP to HTTPS', 'server {', '    listen 80;', '    listen [::]:80;', `    server_name ${[names, other].filter(Boolean).join(' ')};`, `    return 301 https://${o.www === 'both' ? '$host' : main}$request_uri;`, '}', '');
    if (other) L.push(`# Redirect ${other} to ${main}`, 'server {', ...listen(), `    server_name ${other};`, ...(o.ssl ? ['', ...cert] : []), '', `    return 301 ${o.ssl ? 'https' : 'http'}://${main}$request_uri;`, '}', '');
    L.push('server {', ...listen(), `    server_name ${names};`);
    if (o.ssl) L.push('', ...cert, '    ssl_protocols       TLSv1.2 TLSv1.3;', '    ssl_session_cache   shared:SSL:10m;', '    ssl_session_timeout 1d;');
    if (o.kind !== 'proxy') L.push('', `    root ${safe(need(o.root, 'the web root'), 'The web root')};`, `    index ${o.kind === 'php' ? 'index.php index.html' : 'index.html'};`);
    L.push('', `    client_max_body_size ${body ? Math.round(body) + 'm' : '0'};`);
    if (rate > 0) L.push(`    limit_req zone=${zone} burst=${Math.max(5, Math.round(rate * 2))} nodelay;`);
    const heads = [
      ...(o.sec ? ['X-Content-Type-Options "nosniff"', 'X-Frame-Options "SAMEORIGIN"', 'Referrer-Policy "strict-origin-when-cross-origin"'] : []),
      ...(o.ssl && o.hsts ? ['Strict-Transport-Security "max-age=31536000"'] : []),
    ].map((x) => `add_header ${x} always;`);
    if (heads.length) L.push('', ...heads.map((x) => '    ' + x));
    if (o.gzip) L.push('', '    gzip on;', '    gzip_vary on;', '    gzip_proxied any;', '    gzip_min_length 1024;', '    gzip_types text/plain text/css text/xml application/json application/javascript application/xml image/svg+xml;');
    if (o.kind === 'proxy') {
      const up = safe(need(o.up, 'the app address').replace(/^https?:\/\//, '').replace(/\/$/, ''), 'The app address');
      L.push('', '    location / {', `        proxy_pass http://${up};`, '        proxy_http_version 1.1;', '        proxy_set_header Host $host;', '        proxy_set_header X-Real-IP $remote_addr;', '        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;', '        proxy_set_header X-Forwarded-Proto $scheme;');
      if (o.ws) L.push('        proxy_set_header Upgrade $http_upgrade;', '        proxy_set_header Connection $connection_upgrade;');
      L.push('        proxy_read_timeout 60s;', '    }');
    } else {
      const tail = o.kind === 'static' ? '$uri $uri/ =404' : o.kind === 'spa' ? '$uri $uri/ /index.html' : '$uri $uri/ /index.php?$query_string';
      L.push('', '    location / {', `        try_files ${tail};`, '    }');
      if (o.kind === 'php') L.push('', '    location ~ \\.php$ {', '        try_files $uri =404;', '        include fastcgi_params;', '        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;', `        fastcgi_pass ${safe(need(o.sock, 'the PHP-FPM socket or address'), 'The PHP-FPM socket')};`, '    }');
      // add_header in a location replaces the inherited ones, so the security headers are repeated.
      if (o.cache) L.push('', '    location ~* \\.(?:css|js|mjs|woff2?|ttf|jpe?g|png|gif|webp|avif|svg|ico)$ {', '        expires 30d;', '        add_header Cache-Control "public";', ...heads.map((x) => '        ' + x), '        access_log off;', '        try_files $uri =404;', '    }');
      L.push('', '    # Hide dotfiles such as .git and .env', '    location ~ /\\.(?!well-known) {', '        deny all;', '    }');
    }
    L.push('}');
    // The certificate comes first: nginx refuses a site whose certificate files do not exist yet.
    const steps = `${o.ssl ? `sudo certbot certonly --nginx -d ${d}${o.www === 'no' ? '' : ` -d www.${d}`}\n` : ''}sudo cp ${d}.conf /etc/nginx/sites-available/${d}\nsudo ln -s /etc/nginx/sites-available/${d} /etc/nginx/sites-enabled/\nsudo nginx -t && sudo systemctl reload nginx\n`;
    return { text: L.join('\n') + '\n', filename: `${d}.conf`, element: filePanel('install-steps.sh', steps, o.ssl && o.h2 ? 'Create the certificate before you enable the site. "http2 on" needs nginx 1.25.1 or newer.' : 'Always run nginx -t before reloading.') };
  },
});

// --- Dockerfile -----------------------------------------------------------------------------
const STACKS = [
  { value: 'node', label: 'Node.js server' },
  { value: 'next', label: 'Next.js (standalone)' },
  { value: 'spa', label: 'Front-end build served by nginx' },
  { value: 'python', label: 'Python' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'java', label: 'Java (Maven)' },
  { value: 'dotnet', label: '.NET' },
  { value: 'php', label: 'PHP + Apache' },
];
const VER: Record<string, string> = { node: '24', next: '24', spa: '24', python: '3.14', go: '1', rust: '1', java: '21', dotnet: '10.0', php: '8.4' };
const isJs = (v: OptionValues) => ['node', 'next', 'spa'].includes(v.stack);
const dockerfile = generatorTool({
  mono: true,
  rows: 28,
  filename: 'Dockerfile',
  outputLabel: 'Dockerfile',
  options: [
    { key: 'stack', label: 'Stack', type: 'select', options: STACKS },
    { key: 'ver', label: 'Version (empty = suggested)', type: 'text', width: 'sm' },
    { key: 'pm', label: 'Package manager', type: 'segmented', options: ['npm', 'yarn', 'pnpm'], showIf: isJs },
    { key: 'build', label: 'Run a build step', type: 'checkbox', default: true, showIf: (v) => v.stack === 'node' },
    { key: 'out', label: 'Build output folder', type: 'text', default: 'dist', mono: true, showIf: (v) => v.stack === 'spa' || (v.stack === 'node' && v.build) },
    { key: 'port', label: 'Port', type: 'number', default: 3000, min: 1, max: 65535, showIf: (v) => v.stack !== 'spa' && v.stack !== 'php' },
    { key: 'cmd', label: 'Start command (empty = suggested)', type: 'text', mono: true, placeholder: 'node dist/server.js', showIf: (v) => ['node', 'python'].includes(v.stack) },
    { key: 'bin', label: 'Binary or project name', type: 'text', default: 'app', mono: true, showIf: (v) => ['rust', 'dotnet'].includes(v.stack) },
    { key: 'user', label: 'Run as a non-root user', type: 'checkbox', default: true, showIf: (v) => !['spa', 'php'].includes(v.stack) },
    { key: 'health', label: 'Health check path (empty = none)', type: 'text', placeholder: '/health', mono: true, showIf: (v) => ['node', 'next', 'python', 'spa', 'php'].includes(v.stack) },
  ],
  generate: (o) => {
    const s: string = o.stack;
    const v = one(o.ver) || VER[s];
    if (!/^[\w.-]+$/.test(v)) throw new Error('The version may only contain letters, digits, dots and hyphens.');
    const p = s === 'spa' || s === 'php' ? 80 : port(o.port);
    const word = (x: unknown, d: string, what: string) => {
      const r = one(x) || d;
      if (!/^[\w./-]+$/.test(r)) throw new Error(`${what} may only contain letters, digits, dots, slashes and hyphens.`);
      return r;
    };
    // Exec form keeps signals working; shell syntax needs sh -c.
    const cmd = (c: string) => (/[|&;<>$`"'\\*]|^\w+=/.test(c) ? `CMD ["sh", "-c", ${JSON.stringify(c)}]` : `CMD ${JSON.stringify(c.split(/\s+/)).replace(/,/g, ', ')}`);
    const pm: string = o.pm;
    const lock = pm === 'npm' ? 'package*.json' : pm === 'yarn' ? 'package.json yarn.lock' : 'package.json pnpm-lock.yaml';
    const pre = pm === 'npm' ? [] : pm === 'pnpm' ? ['RUN npm install -g pnpm'] : [];
    const ci = pm === 'npm' ? 'npm ci' : pm === 'yarn' ? 'yarn install --frozen-lockfile' : 'pnpm install --frozen-lockfile';
    const prod = pm === 'npm' ? 'npm ci --omit=dev' : pm === 'yarn' ? 'yarn install --frozen-lockfile --production' : 'pnpm install --frozen-lockfile --prod';
    const run = pm === 'npm' ? 'npm run build' : `${pm} build`;
    let path = one(o.health);
    if (path && path[0] !== '/') path = '/' + path;
    if (path && !/^[\w./?=&%-]+$/.test(path)) throw new Error('The health check path contains characters that are not allowed in a URL path.');
    let hc: string[] = [];
    if (path) {
      const url = `http://127.0.0.1:${p}${path}`;
      const test = s === 'python' ? `python -c "import urllib.request; urllib.request.urlopen('${url}')"` : s === 'php' ? `curl -fsS '${url}'` : `wget -qO- '${url}'`;
      hc = ['', 'HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \\', `  CMD ${test} > /dev/null || exit 1`];
    }
    const L: string[] = ['# syntax=docker/dockerfile:1'];
    if (s === 'node') {
      const outDir = word(o.out, 'dist', 'The build output folder');
      if (o.build) L.push(`FROM node:${v}-alpine AS build`, 'WORKDIR /app', ...pre, `COPY ${lock} ./`, `RUN ${ci}`, 'COPY . .', `RUN ${run}`, '');
      L.push(`FROM node:${v}-alpine`, 'WORKDIR /app', 'ENV NODE_ENV=production', ...pre, `COPY ${lock} ./`, `RUN ${prod}`);
      L.push(o.build ? `COPY --from=build /app/${outDir} ./${outDir}` : 'COPY . .');
      if (o.user) L.push('USER node');
      L.push(`EXPOSE ${p}`, ...hc, '', cmd(one(o.cmd) || (o.build ? `node ${outDir}/index.js` : 'node server.js')));
    } else if (s === 'next') {
      L.push(`FROM node:${v}-alpine AS build`, 'WORKDIR /app', ...pre, `COPY ${lock} ./`, `RUN ${ci}`, 'COPY . .', 'ENV NEXT_TELEMETRY_DISABLED=1', `RUN ${run}`, '', `FROM node:${v}-alpine`, 'WORKDIR /app', `ENV NODE_ENV=production PORT=${p} HOSTNAME=0.0.0.0`, '# Needs output: "standalone" in next.config. Remove the public line if you have no public folder.');
      const ch = o.user ? '--chown=node:node ' : '';
      L.push(`COPY --from=build ${ch}/app/public ./public`, `COPY --from=build ${ch}/app/.next/standalone ./`, `COPY --from=build ${ch}/app/.next/static ./.next/static`, ...(o.user ? ['USER node'] : []), `EXPOSE ${p}`, ...hc, '', 'CMD ["node", "server.js"]');
    } else if (s === 'spa') {
      L.push(`FROM node:${v}-alpine AS build`, 'WORKDIR /app', ...pre, `COPY ${lock} ./`, `RUN ${ci}`, 'COPY . .', `RUN ${run}`, '', 'FROM nginx:stable-alpine', '# Send unknown paths to index.html so client-side routes work', "RUN printf 'server {\\n  listen 80;\\n  root /usr/share/nginx/html;\\n  location / {\\n    try_files $uri $uri/ /index.html;\\n  }\\n}\\n' > /etc/nginx/conf.d/default.conf", `COPY --from=build /app/${word(o.out, 'dist', 'The build output folder')} /usr/share/nginx/html`, 'EXPOSE 80', ...hc);
    } else if (s === 'python') {
      L.push(`FROM python:${v}-slim`, 'WORKDIR /app', 'ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1', 'COPY requirements.txt .', 'RUN pip install --no-cache-dir -r requirements.txt', 'COPY . .', ...(o.user ? ['RUN useradd --create-home app', 'USER app'] : []), `EXPOSE ${p}`, ...hc, '', cmd(one(o.cmd) || `uvicorn main:app --host 0.0.0.0 --port ${p}`));
    } else if (s === 'go') {
      L.push(`FROM golang:${v}-alpine AS build`, 'WORKDIR /src', '# go.sum* also matches when the project has no dependencies', 'COPY go.mod go.sum* ./', 'RUN go mod download', 'COPY . .', 'RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/app .', '', `FROM gcr.io/distroless/static-debian12${o.user ? ':nonroot' : ''}`, 'COPY --from=build /out/app /app', `EXPOSE ${p}`, 'ENTRYPOINT ["/app"]');
    } else if (s === 'rust') {
      const b = word(o.bin, 'app', 'The binary name');
      L.push(`FROM rust:${v}-bookworm AS build`, 'WORKDIR /src', 'COPY . .', 'RUN cargo build --release --locked', '', `FROM gcr.io/distroless/cc-debian12${o.user ? ':nonroot' : ''}`, `COPY --from=build /src/target/release/${b} /app`, `EXPOSE ${p}`, 'ENTRYPOINT ["/app"]');
    } else if (s === 'java') {
      L.push(`FROM maven:3-eclipse-temurin-${v} AS build`, 'WORKDIR /src', 'COPY pom.xml .', 'RUN mvn -q -B dependency:go-offline', 'COPY src ./src', 'RUN mvn -q -B package -DskipTests', '', `FROM eclipse-temurin:${v}-jre`, 'WORKDIR /app', 'COPY --from=build /src/target/*.jar app.jar', ...(o.user ? ['RUN useradd --system app', 'USER app'] : []), `EXPOSE ${p}`, 'ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]');
    } else if (s === 'dotnet') {
      const b = word(o.bin, 'app', 'The project name');
      L.push(`FROM mcr.microsoft.com/dotnet/sdk:${v} AS build`, 'WORKDIR /src', 'COPY . .', 'RUN dotnet publish -c Release -o /out', '', `FROM mcr.microsoft.com/dotnet/aspnet:${v}`, 'WORKDIR /app', 'COPY --from=build /out .', `ENV ASPNETCORE_HTTP_PORTS=${p}`, ...(o.user ? ['USER $APP_UID'] : []), `EXPOSE ${p}`, `ENTRYPOINT ["dotnet", "${b}.dll"]`);
    } else {
      L.push('FROM composer:2 AS vendor', 'WORKDIR /app', 'COPY composer.json composer.lock ./', 'RUN composer install --no-dev --no-scripts --prefer-dist --optimize-autoloader', '', `FROM php:${v}-apache`, 'RUN docker-php-ext-install pdo_mysql opcache && a2enmod rewrite', 'ENV APACHE_DOCUMENT_ROOT=/var/www/html/public', "RUN sed -ri 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf", 'COPY . /var/www/html', 'COPY --from=vendor /app/vendor /var/www/html/vendor', 'EXPOSE 80', ...hc);
    }
    const ig = ['.git', '.gitignore', '.env', '.env.*', '!.env.example', 'Dockerfile', 'docker-compose*.yml', '*.md', '*.log', ...(isJs(o) ? ['node_modules', '.next', 'dist', 'coverage'] : s === 'python' ? ['__pycache__', '*.pyc', '.venv', 'venv', '.pytest_cache'] : s === 'rust' || s === 'java' ? ['target'] : s === 'dotnet' ? ['bin', 'obj'] : s === 'php' ? ['vendor', 'node_modules'] : ['bin'])];
    return { text: L.join('\n') + '\n', element: h('div', { class: 'tk-col' }, saveAs('Dockerfile'), filePanel('.dockerignore', ig.join('\n') + '\n', `Build: docker build -t my-app .    Run: docker run --rm -p ${s === 'spa' || s === 'php' ? '8080:80' : `${p}:${p}`} my-app`)) };
  },
});

// --- Docker Compose ----------------------------------------------------------------------------
const SVC: [string, string][] = [['postgres', 'PostgreSQL'], ['mysql', 'MySQL'], ['mongo', 'MongoDB'], ['redis', 'Redis'], ['rabbit', 'RabbitMQ'], ['adminer', 'Adminer (database UI)'], ['mailpit', 'Mailpit (test email)'], ['nginx', 'nginx proxy']];
const compose = generatorTool({
  mono: true,
  rows: 32,
  filename: 'compose.yaml',
  outputLabel: 'compose.yaml',
  options: [
    { key: 'app', label: 'Include my app', type: 'checkbox', default: true },
    { key: 'name', label: 'App service name', type: 'text', default: 'web', width: 'sm', showIf: (v) => v.app },
    { key: 'src', label: 'App image', type: 'segmented', options: [{ value: 'build', label: 'Build from Dockerfile' }, { value: 'image', label: 'Use an image' }], showIf: (v) => v.app },
    { key: 'image', label: 'Image', type: 'text', default: 'ghcr.io/me/my-app:latest', mono: true, showIf: (v) => v.app && v.src === 'image' },
    { key: 'port', label: 'App port', type: 'number', default: 3000, min: 1, max: 65535, showIf: (v) => v.app },
    { key: 'env', label: 'Extra app variables (NAME=value)', type: 'textarea', rows: 3, mono: true, default: 'NODE_ENV=production', showIf: (v) => v.app },
    ...SVC.map(([key, label]): OptionSpec => ({ key, label, type: 'checkbox', default: key === 'postgres' || key === 'redis' })),
    { key: 'expose', label: 'Publish database ports on localhost', type: 'checkbox' },
    { key: 'health', label: 'Health checks and start order', type: 'checkbox', default: true },
    { key: 'restart', label: 'Restart policy', type: 'select', options: ['unless-stopped', 'always', 'on-failure', 'no'] },
  ],
  generate: async (o) => {
    const services: Record<string, any> = {};
    const volumes: Record<string, any> = {};
    const env: string[] = [];
    const appEnv: Record<string, string> = {};
    const deps: string[] = [];
    const pub = (p: number) => (o.expose ? [`127.0.0.1:${p}:${p}`] : undefined);
    const hc = (test: string[]) => (o.health ? { test, interval: '10s', timeout: '5s', retries: 5, start_period: '20s' } : undefined);
    const r = o.restart;
    const app = one(o.name) || 'web';
    if (o.app && !/^[a-z0-9][a-z0-9_-]*$/.test(app)) throw new Error('The service name may use lowercase letters, digits, hyphens and underscores.');
    if (o.app && SVC.some(([k]) => o[k] && (k === app || (k === 'rabbit' && app === 'rabbitmq')))) throw new Error(`The app cannot be called "${app}" because that service is also included.`);
    if (o.postgres) {
      services.postgres = { image: 'postgres:17-alpine', restart: r, environment: { POSTGRES_USER: '${POSTGRES_USER}', POSTGRES_PASSWORD: '${POSTGRES_PASSWORD}', POSTGRES_DB: '${POSTGRES_DB}' }, volumes: ['postgres-data:/var/lib/postgresql/data'], ports: pub(5432), healthcheck: hc(['CMD-SHELL', 'pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}']) };
      volumes['postgres-data'] = null;
      env.push('POSTGRES_USER=app', 'POSTGRES_PASSWORD=change-me', 'POSTGRES_DB=app');
      appEnv.DATABASE_URL = 'postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres:5432/${POSTGRES_DB}';
      deps.push('postgres');
    }
    if (o.mysql) {
      services.mysql = { image: 'mysql:8.4', restart: r, environment: { MYSQL_ROOT_PASSWORD: '${MYSQL_ROOT_PASSWORD}', MYSQL_DATABASE: '${MYSQL_DATABASE}', MYSQL_USER: '${MYSQL_USER}', MYSQL_PASSWORD: '${MYSQL_PASSWORD}' }, volumes: ['mysql-data:/var/lib/mysql'], ports: pub(3306), healthcheck: hc(['CMD-SHELL', 'mysqladmin ping -h 127.0.0.1 -u root -p"$$MYSQL_ROOT_PASSWORD" --silent']) };
      volumes['mysql-data'] = null;
      env.push('MYSQL_ROOT_PASSWORD=change-me-too', 'MYSQL_DATABASE=app', 'MYSQL_USER=app', 'MYSQL_PASSWORD=change-me');
      appEnv[appEnv.DATABASE_URL ? 'MYSQL_URL' : 'DATABASE_URL'] = 'mysql://${MYSQL_USER}:${MYSQL_PASSWORD}@mysql:3306/${MYSQL_DATABASE}';
      deps.push('mysql');
    }
    if (o.mongo) {
      services.mongo = { image: 'mongo:8', restart: r, environment: { MONGO_INITDB_ROOT_USERNAME: '${MONGO_USER}', MONGO_INITDB_ROOT_PASSWORD: '${MONGO_PASSWORD}' }, volumes: ['mongo-data:/data/db'], ports: pub(27017), healthcheck: hc(['CMD', 'mongosh', '--quiet', '--eval', "db.adminCommand('ping').ok"]) };
      volumes['mongo-data'] = null;
      env.push('MONGO_USER=app', 'MONGO_PASSWORD=change-me');
      appEnv.MONGO_URL = 'mongodb://${MONGO_USER}:${MONGO_PASSWORD}@mongo:27017/app?authSource=admin';
      deps.push('mongo');
    }
    if (o.redis) {
      services.redis = { image: 'redis:8-alpine', restart: r, command: ['redis-server', '--appendonly', 'yes'], volumes: ['redis-data:/data'], ports: pub(6379), healthcheck: hc(['CMD', 'redis-cli', 'ping']) };
      volumes['redis-data'] = null;
      appEnv.REDIS_URL = 'redis://redis:6379';
      deps.push('redis');
    }
    if (o.rabbit) {
      services.rabbitmq = { image: 'rabbitmq:4-management-alpine', hostname: 'rabbitmq', restart: r, environment: { RABBITMQ_DEFAULT_USER: '${RABBITMQ_USER}', RABBITMQ_DEFAULT_PASS: '${RABBITMQ_PASSWORD}' }, volumes: ['rabbitmq-data:/var/lib/rabbitmq'], ports: ['127.0.0.1:15672:15672', ...(pub(5672) ?? [])], healthcheck: hc(['CMD', 'rabbitmq-diagnostics', '-q', 'ping']) };
      volumes['rabbitmq-data'] = null;
      env.push('RABBITMQ_USER=app', 'RABBITMQ_PASSWORD=change-me');
      appEnv.AMQP_URL = 'amqp://${RABBITMQ_USER}:${RABBITMQ_PASSWORD}@rabbitmq:5672';
      deps.push('rabbitmq');
    }
    if (o.adminer) services.adminer = { image: 'adminer:latest', restart: r, ports: ['127.0.0.1:8081:8080'] };
    if (o.mailpit) {
      services.mailpit = { image: 'axllent/mailpit:latest', restart: r, ports: ['127.0.0.1:8025:8025'] };
      appEnv.SMTP_URL = 'smtp://mailpit:1025';
    }
    let final: Record<string, any> = services;
    if (o.app) {
      const p = port(o.port, 'The app port');
      const svc = {
        ...(o.src === 'image' ? { image: need(o.image, 'the app image') } : { build: '.' }),
        restart: r,
        ports: o.nginx ? undefined : [`${p}:${p}`],
        environment: { ...appEnv, ...Object.fromEntries(pairs(o.env)) },
        depends_on: o.health ? Object.fromEntries(deps.map((d) => [d, { condition: 'service_healthy' }])) : deps,
      };
      final = { [app]: svc, ...services };
    }
    if (o.nginx) final.nginx = { image: 'nginx:stable-alpine', restart: r, ports: ['80:80'], volumes: ['./nginx.conf:/etc/nginx/conf.d/default.conf:ro'], depends_on: o.app ? [app] : undefined, extra_hosts: o.app ? undefined : ['host.docker.internal:host-gateway'] };
    if (!Object.keys(final).length) throw new Error('Choose at least one service.');
    let text = await yaml(tidy({ services: final }));
    text = text.replace(/\n(?=  [\w-]+:\n)/g, '\n\n').replace('services:\n\n', 'services:\n');
    if (Object.keys(volumes).length) text += `\nvolumes:\n${Object.keys(volumes).map((v) => `  ${v}:`).join('\n')}\n`;
    const extra = h('div', { class: 'tk-col' });
    if (env.length) extra.append(filePanel('.env', env.join('\n') + '\n', 'Save next to compose.yaml, change every password and keep it out of git. Use letters and digits, since the values are placed in URLs.'));
    if (o.nginx) extra.append(filePanel('nginx.conf', `server {\n    listen 80;\n    location / {\n        proxy_pass http://${o.app ? `${app}:${Number(o.port)}` : 'host.docker.internal:3000'};\n        proxy_set_header Host $host;\n        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n        proxy_set_header X-Forwarded-Proto $scheme;\n    }\n}\n`));
    return { text, element: extra };
  },
});

// --- Kubernetes -----------------------------------------------------------------------------------
const k8s = generatorTool({
  mono: true,
  rows: 34,
  filename: 'k8s.yaml',
  outputLabel: 'Kubernetes manifests',
  options: [
    { key: 'name', label: 'App name', type: 'text', default: 'my-app' },
    { key: 'ns', label: 'Namespace (optional)', type: 'text', placeholder: 'default' },
    { key: 'image', label: 'Container image', type: 'text', default: 'ghcr.io/me/my-app:1.0.0', mono: true },
    { key: 'port', label: 'Container port', type: 'number', default: 8080, min: 1, max: 65535 },
    { key: 'replicas', label: 'Replicas', type: 'number', default: 2, min: 0, max: 1000 },
    { key: 'cpuR', label: 'CPU request', type: 'text', default: '100m', width: 'sm' },
    { key: 'memR', label: 'Memory request', type: 'text', default: '128Mi', width: 'sm' },
    { key: 'cpuL', label: 'CPU limit', type: 'text', placeholder: 'none', width: 'sm' },
    { key: 'memL', label: 'Memory limit', type: 'text', default: '256Mi', width: 'sm' },
    { key: 'probe', label: 'Health check path (empty = none)', type: 'text', default: '/healthz', mono: true },
    { key: 'env', label: 'Config variables (NAME=value)', type: 'textarea', rows: 3, mono: true, default: 'LOG_LEVEL=info' },
    { key: 'sec', label: 'Secret names (one per line)', type: 'textarea', rows: 2, mono: true, placeholder: 'DATABASE_URL', hint: 'Only names go in the file. Values stay with you.' },
    { key: 'svc', label: 'Service', type: 'select', options: ['ClusterIP', 'NodePort', 'LoadBalancer', 'none'] },
    { key: 'host', label: 'Ingress host (empty = no ingress)', type: 'text', default: 'app.example.com', showIf: (v) => v.svc !== 'none' },
    { key: 'cls', label: 'Ingress class', type: 'text', default: 'nginx', width: 'sm', showIf: (v) => v.svc !== 'none' && v.host },
    { key: 'tls', label: 'TLS with cert-manager', type: 'checkbox', default: true, showIf: (v) => v.svc !== 'none' && v.host },
    { key: 'hpa', label: 'Autoscale on CPU', type: 'checkbox' },
    { key: 'max', label: 'Max replicas', type: 'number', default: 6, min: 1, showIf: (v) => v.hpa },
    { key: 'hard', label: 'Restricted security context', type: 'checkbox', default: true },
  ],
  generate: async (o) => {
    const dns = (v: string, what: string) => {
      if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(v)) throw new Error(`${what} must use lowercase letters, digits and hyphens, up to 63 characters.`);
      return v;
    };
    const name = dns(need(o.name, 'an app name'), 'The app name');
    const ns = one(o.ns) ? dns(one(o.ns), 'The namespace') : undefined;
    const p = port(o.port, 'The container port');
    const reps = Number(o.replicas);
    if (!Number.isInteger(reps) || reps < 0) throw new Error('Replicas must be a whole number of 0 or more.');
    const qty = (v: unknown, what: string) => {
      const s = one(v);
      if (s && !/^\d+(\.\d+)?(m|[kKMGTP]i?)?$/.test(s)) throw new Error(`${what} should look like 100m, 0.5, 128Mi or 1Gi.`);
      return s || undefined;
    };
    const labels = { 'app.kubernetes.io/name': name };
    const meta = (extra: object = {}) => ({ name, namespace: ns, labels, ...extra });
    const cfg = Object.fromEntries(pairs(o.env));
    const secrets = list(o.sec);
    secrets.forEach((x) => {
      if (!/^[A-Za-z_]\w*$/.test(x)) throw new Error(`"${x}" is not a valid secret variable name. Enter names only, without values.`);
    });
    const path = one(o.probe);
    const get = path ? { httpGet: { path: path[0] === '/' ? path : '/' + path, port: 'http' } } : undefined;
    const docs: any[] = [];
    if (ns) docs.push({ apiVersion: 'v1', kind: 'Namespace', metadata: { name: ns } });
    if (Object.keys(cfg).length) docs.push({ apiVersion: 'v1', kind: 'ConfigMap', metadata: meta({ name: `${name}-config` }), data: cfg });
    const spec: any = {
      selector: { matchLabels: labels },
      template: {
        metadata: { labels },
        spec: {
          securityContext: o.hard ? { runAsNonRoot: true, seccompProfile: { type: 'RuntimeDefault' } } : undefined,
          containers: [
            {
              name,
              image: need(o.image, 'a container image'),
              ports: [{ name: 'http', containerPort: p }],
              envFrom: Object.keys(cfg).length ? [{ configMapRef: { name: `${name}-config` } }] : undefined,
              env: secrets.map((k) => ({ name: k, valueFrom: { secretKeyRef: { name: `${name}-secrets`, key: k } } })),
              resources: { requests: { cpu: qty(o.cpuR, 'The CPU request'), memory: qty(o.memR, 'The memory request') }, limits: { cpu: qty(o.cpuL, 'The CPU limit'), memory: qty(o.memL, 'The memory limit') } },
              readinessProbe: get && { ...get, initialDelaySeconds: 5, periodSeconds: 10 },
              livenessProbe: get && { ...get, initialDelaySeconds: 15, periodSeconds: 20 },
              securityContext: o.hard ? { allowPrivilegeEscalation: false, capabilities: { drop: ['ALL'] } } : undefined,
            },
          ],
        },
      },
    };
    // With an autoscaler the replica count belongs to the HPA, not the Deployment.
    docs.push({ apiVersion: 'apps/v1', kind: 'Deployment', metadata: meta(), spec: o.hpa ? spec : { replicas: reps, ...spec } });
    if (o.svc !== 'none') {
      docs.push({ apiVersion: 'v1', kind: 'Service', metadata: meta(), spec: { type: o.svc, selector: labels, ports: [{ name: 'http', port: 80, targetPort: 'http' }] } });
      const host = one(o.host).toLowerCase();
      if (host) {
        if (!/^(\*\.)?([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)*[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(host)) throw new Error('The ingress host should be a plain domain such as app.example.com.');
        docs.push({
          apiVersion: 'networking.k8s.io/v1',
          kind: 'Ingress',
          metadata: meta(o.tls ? { annotations: { 'cert-manager.io/cluster-issuer': 'letsencrypt' } } : {}),
          spec: { ingressClassName: one(o.cls) || undefined, tls: o.tls ? [{ hosts: [host], secretName: `${name}-tls` }] : undefined, rules: [{ host, http: { paths: [{ path: '/', pathType: 'Prefix', backend: { service: { name, port: { name: 'http' } } } }] } }] },
        });
      }
    }
    if (o.hpa) {
      const min = Math.max(1, reps);
      const max = Number(o.max);
      if (!Number.isInteger(max) || max < min) throw new Error(`Max replicas must be a whole number of at least ${min}.`);
      if (!qty(o.cpuR, 'The CPU request')) throw new Error('Autoscaling on CPU needs a CPU request.');
      docs.push({ apiVersion: 'autoscaling/v2', kind: 'HorizontalPodAutoscaler', metadata: meta(), spec: { scaleTargetRef: { apiVersion: 'apps/v1', kind: 'Deployment', name }, minReplicas: min, maxReplicas: max, metrics: [{ type: 'Resource', resource: { name: 'cpu', target: { type: 'Utilization', averageUtilization: 70 } } }] } });
    }
    const text = (await Promise.all(docs.map((d) => yaml(tidy(d))))).join('---\n');
    const n = ns ? ` -n ${ns}` : '';
    const cmds = [ns && secrets.length ? `kubectl create namespace ${ns}` : '', secrets.length ? `kubectl create secret generic ${name}-secrets${n} \\\n${secrets.map((k) => `  --from-literal=${k}='...'`).join(' \\\n')}` : '', 'kubectl apply -f k8s.yaml', `kubectl rollout status deployment/${name}${n}`].filter(Boolean);
    return { text, stats: [{ label: 'Resources', value: docs.length, hint: docs.map((d) => d.kind).join(', ') }], element: filePanel('apply.sh', cmds.join('\n') + '\n') };
  },
});

// --- systemd ------------------------------------------------------------------------------------------
const systemd = generatorTool({
  mono: true,
  rows: 26,
  filename: 'my-app.service',
  outputLabel: 'Unit file',
  options: [
    { key: 'name', label: 'Service name', type: 'text', default: 'my-app' },
    { key: 'desc', label: 'Description', type: 'text', default: 'My application' },
    { key: 'exec', label: 'Command (absolute path)', type: 'text', default: '/usr/bin/node /opt/my-app/server.js', mono: true },
    { key: 'dir', label: 'Working directory', type: 'text', default: '/opt/my-app', mono: true },
    { key: 'user', label: 'Run as user (empty = root)', type: 'text', default: 'my-app', width: 'sm' },
    { key: 'env', label: 'Environment (NAME=value)', type: 'textarea', rows: 3, mono: true, default: 'NODE_ENV=production\nPORT=3000' },
    { key: 'envf', label: 'Environment file (optional)', type: 'text', placeholder: '/etc/my-app.env', mono: true },
    { key: 'mode', label: 'Run', type: 'segmented', options: [{ value: 'svc', label: 'As a long-running service' }, { value: 'timer', label: 'On a schedule' }] },
    { key: 'restart', label: 'Restart', type: 'select', options: ['on-failure', 'always', 'no'], showIf: (v) => v.mode === 'svc' },
    { key: 'sec', label: 'Seconds before restart', type: 'number', default: 5, min: 0, showIf: (v) => v.mode === 'svc' && v.restart !== 'no' },
    { key: 'cal', label: 'Schedule (OnCalendar)', type: 'select', options: [{ value: 'hourly', label: 'Every hour' }, { value: 'daily', label: 'Every day at midnight' }, { value: '*-*-* 02:30:00', label: 'Every day at 02:30' }, { value: 'weekly', label: 'Every Monday' }, { value: '*:0/15', label: 'Every 15 minutes' }, { value: 'custom', label: 'Custom' }], showIf: (v) => v.mode === 'timer' },
    { key: 'custom', label: 'Custom OnCalendar', type: 'text', default: 'Mon..Fri *-*-* 09:00:00', mono: true, showIf: (v) => v.mode === 'timer' && v.cal === 'custom' },
    { key: 'net', label: 'Wait for the network', type: 'checkbox', default: true },
    { key: 'after', label: 'Start after (optional)', type: 'text', placeholder: 'postgresql.service', mono: true },
    { key: 'hard', label: 'Sandbox the service', type: 'checkbox', default: true },
    { key: 'rw', label: 'Writable folders', type: 'text', placeholder: '/opt/my-app/data', mono: true, showIf: (v) => v.hard },
    { key: 'mem', label: 'Memory limit (optional)', type: 'text', placeholder: '512M', width: 'sm' },
  ],
  generate: (o) => {
    const name = need(o.name, 'a service name').replace(/\.service$/, '');
    if (!/^[A-Za-z0-9:_.@-]+$/.test(name)) throw new Error('The service name may use letters, digits, dots, hyphens and underscores.');
    const exec = need(o.exec, 'the command to run');
    if (!/^[-@:+!]*\//.test(exec)) throw new Error('systemd needs the full path to the program, for example /usr/bin/node. Find it with: which node');
    const mem = one(o.mem);
    if (mem && !/^\d+(\.\d+)?[KMGT%]?$/i.test(mem)) throw new Error('The memory limit should look like 512M or 2G.');
    const timer = o.mode === 'timer';
    const after = [o.net ? 'network-online.target' : '', ...one(o.after).split(/\s+/)].filter(Boolean).join(' ');
    const q = (v: string) => v.replace(/%/g, '%%').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    const L = ['[Unit]', `Description=${one(o.desc) || name}`];
    if (after) L.push(`After=${after}`);
    if (o.net) L.push('Wants=network-online.target');
    L.push('', '[Service]', `Type=${timer ? 'oneshot' : 'simple'}`);
    if (one(o.user)) L.push(`User=${one(o.user)}`);
    if (one(o.dir)) L.push(`WorkingDirectory=${one(o.dir)}`);
    pairs(o.env).forEach(([k, v]) => L.push(`Environment="${k}=${q(v)}"`));
    if (one(o.envf)) L.push(`EnvironmentFile=${one(o.envf)}`);
    L.push(`ExecStart=${exec}`);
    if (!timer && o.restart !== 'no') {
      if (!Number.isFinite(o.sec) || o.sec < 0) throw new Error('Seconds before restart must be 0 or more.');
      L.push(`Restart=${o.restart}`, `RestartSec=${o.sec}`);
    }
    if (mem) L.push(`MemoryMax=${mem.toUpperCase()}`);
    if (o.hard) {
      L.push('', '# Sandboxing', 'NoNewPrivileges=true', 'PrivateTmp=true', 'ProtectSystem=strict', 'ProtectHome=true', 'ProtectKernelTunables=true', 'ProtectControlGroups=true');
      if (one(o.rw)) L.push(`ReadWritePaths=${one(o.rw)}`);
    }
    if (!timer) L.push('', '[Install]', 'WantedBy=multi-user.target');
    const cal = o.cal === 'custom' ? need(o.custom, 'a custom schedule') : o.cal;
    const box = h('div', { class: 'tk-col' });
    if (timer) box.append(filePanel(`${name}.timer`, `[Unit]\nDescription=Run ${name} on a schedule\n\n[Timer]\nOnCalendar=${cal}\nPersistent=true\n\n[Install]\nWantedBy=timers.target\n`, 'Persistent=true runs a missed job after the machine was off.'));
    const u = one(o.user);
    box.append(
      filePanel(
        'install.sh',
        [u && u !== 'root' ? `sudo useradd --system --no-create-home --shell /usr/sbin/nologin ${u}` : '', `sudo cp ${name}.service${timer ? ` ${name}.timer` : ''} /etc/systemd/system/`, 'sudo systemctl daemon-reload', `sudo systemctl enable --now ${name}.${timer ? 'timer' : 'service'}`, timer ? `systemctl list-timers ${name}.timer` : `systemctl status ${name}`, `journalctl -u ${name} -f`].filter(Boolean).join('\n') + '\n',
      ),
    );
    return { text: L.join('\n') + '\n', filename: `${name}.service`, element: box };
  },
});

// --- GitHub Actions ------------------------------------------------------------------------------------
const CHECKOUT = { uses: 'actions/checkout@v7' };
const gha = generatorTool({
  mono: true,
  rows: 32,
  filename: 'ci.yml',
  outputLabel: 'Workflow file',
  options: [
    { key: 'kind', label: 'Workflow', type: 'select', options: [{ value: 'node', label: 'Node.js: test and build' }, { value: 'python', label: 'Python: test' }, { value: 'go', label: 'Go: test' }, { value: 'java', label: 'Java (Maven): test' }, { value: 'rust', label: 'Rust: test' }, { value: 'docker', label: 'Build and push a Docker image' }, { value: 'pages', label: 'Deploy to GitHub Pages' }] },
    { key: 'name', label: 'Workflow name', type: 'text', default: 'CI' },
    { key: 'branch', label: 'Branches', type: 'text', default: 'main', hint: 'Separate several with commas.' },
    { key: 'pr', label: 'Run on pull requests', type: 'checkbox', default: true, showIf: (v) => v.kind !== 'pages' },
    { key: 'manual', label: 'Allow manual runs', type: 'checkbox', default: true },
    { key: 'cron', label: 'Schedule (cron, UTC, optional)', type: 'text', placeholder: '0 3 * * 1', mono: true },
    { key: 'vers', label: 'Versions to test (empty = suggested)', type: 'text', placeholder: '24, 26', showIf: (v) => !['docker', 'pages', 'rust'].includes(v.kind) },
    { key: 'pm', label: 'Package manager', type: 'segmented', options: ['npm', 'yarn', 'pnpm'], showIf: (v) => ['node', 'pages'].includes(v.kind) },
    { key: 'lint', label: 'Lint step', type: 'checkbox', default: true, showIf: (v) => !['docker', 'pages'].includes(v.kind) },
    { key: 'build', label: 'Build step', type: 'checkbox', default: true, showIf: (v) => v.kind === 'node' },
    { key: 'out', label: 'Site folder', type: 'text', default: 'dist', mono: true, showIf: (v) => v.kind === 'pages' },
    { key: 'reg', label: 'Registry', type: 'segmented', options: [{ value: 'ghcr', label: 'GitHub (ghcr.io)' }, { value: 'hub', label: 'Docker Hub' }], showIf: (v) => v.kind === 'docker' },
    { key: 'img', label: 'Docker Hub image', type: 'text', default: 'myuser/my-app', mono: true, showIf: (v) => v.kind === 'docker' && v.reg === 'hub' },
    { key: 'cancel', label: 'Cancel older runs of the same branch', type: 'checkbox', default: true, showIf: (v) => v.kind !== 'pages' },
  ],
  generate: async (o) => {
    const k: string = o.kind;
    const branches = list(o.branch);
    if (!branches.length) throw new Error('Enter at least one branch.');
    const on: any = { push: { branches, ...(k === 'docker' ? { tags: ['v*'] } : {}) } };
    if (o.pr && k !== 'pages') on.pull_request = { branches };
    const cron = one(o.cron);
    if (cron) {
      if (!/^([\d*,/-]+\s+){2}[\d*,/-]+\s+[\dA-Za-z*,/-]+\s+[\dA-Za-z*,/-]+$/.test(cron)) throw new Error('The schedule needs five cron fields, for example 0 3 * * 1.');
      on.schedule = [{ cron }];
    }
    const pm: string = o.pm;
    const setupJs = (ver: string) => [...(pm === 'pnpm' ? [{ uses: 'pnpm/action-setup@v6', with: { version: 'latest' } }] : []), { uses: 'actions/setup-node@v7', with: { 'node-version': ver, cache: pm } }];
    const ci = pm === 'npm' ? 'npm ci' : `${pm} install --frozen-lockfile`;
    const run = (s: string) => (pm === 'npm' ? (s === 'test' ? 'npm test' : `npm run ${s}`) : `${pm} ${s === 'test' ? 'test' : 'run ' + s}`);
    const vers = list(o.vers);
    const matrix = (key: string, def: string[]) => ({ strategy: { 'fail-fast': false, matrix: { [key]: vers.length ? vers : def } } });
    const jobs: any = {};
    let permissions: any = { contents: 'read' };
    if (k === 'node') jobs.test = { 'runs-on': 'ubuntu-latest', ...matrix('node', ['24', '26']), steps: [CHECKOUT, ...setupJs('${{ matrix.node }}'), { run: ci }, ...(o.lint ? [{ run: run('lint') }] : []), { run: run('test') }, ...(o.build ? [{ run: run('build') }] : [])] };
    if (k === 'python') jobs.test = { 'runs-on': 'ubuntu-latest', ...matrix('python', ['3.13', '3.14']), steps: [CHECKOUT, { uses: 'actions/setup-python@v7', with: { 'python-version': '${{ matrix.python }}', cache: 'pip' } }, { name: 'Install dependencies', run: `python -m pip install --upgrade pip\npip install -r requirements.txt pytest${o.lint ? ' ruff' : ''}` }, ...(o.lint ? [{ run: 'ruff check .' }] : []), { run: 'pytest' }] };
    if (k === 'go') jobs.test = { 'runs-on': 'ubuntu-latest', ...matrix('go', ['stable']), steps: [CHECKOUT, { uses: 'actions/setup-go@v7', with: { 'go-version': '${{ matrix.go }}' } }, ...(o.lint ? [{ run: 'go vet ./...' }] : []), { run: 'go build ./...' }, { run: 'go test -race ./...' }] };
    if (k === 'java') jobs.test = { 'runs-on': 'ubuntu-latest', ...matrix('java', ['21', '25']), steps: [CHECKOUT, { uses: 'actions/setup-java@v6', with: { distribution: 'temurin', 'java-version': '${{ matrix.java }}', cache: 'maven' } }, ...(o.lint ? [{ run: 'mvn -B -ntp validate' }] : []), { run: 'mvn -B -ntp verify' }] };
    if (k === 'rust') jobs.test = { 'runs-on': 'ubuntu-latest', steps: [CHECKOUT, { run: `rustup toolchain install stable --profile minimal${o.lint ? ' --component clippy,rustfmt' : ''}` }, { uses: 'Swatinem/rust-cache@v2' }, ...(o.lint ? [{ run: 'cargo fmt --all --check' }, { run: 'cargo clippy --all-targets -- -D warnings' }] : []), { run: 'cargo test --all' }] };
    if (k === 'docker') {
      const gh = o.reg === 'ghcr';
      if (gh) permissions = { contents: 'read', packages: 'write' };
      const image = gh ? 'ghcr.io/${{ github.repository }}' : need(o.img, 'the Docker Hub image name');
      const push = "${{ github.event_name != 'pull_request' }}";
      jobs.image = {
        'runs-on': 'ubuntu-latest',
        steps: [
          CHECKOUT,
          { uses: 'docker/setup-buildx-action@v4' },
          { uses: 'docker/login-action@v4', if: "github.event_name != 'pull_request'", with: gh ? { registry: 'ghcr.io', username: '${{ github.actor }}', password: '${{ secrets.GITHUB_TOKEN }}' } : { username: '${{ secrets.DOCKERHUB_USERNAME }}', password: '${{ secrets.DOCKERHUB_TOKEN }}' } },
          { id: 'meta', uses: 'docker/metadata-action@v6', with: { images: image, tags: 'type=ref,event=branch\ntype=ref,event=pr\ntype=semver,pattern={{version}}\ntype=sha\n' } },
          { uses: 'docker/build-push-action@v7', with: { context: '.', push, tags: '${{ steps.meta.outputs.tags }}', labels: '${{ steps.meta.outputs.labels }}', 'cache-from': 'type=gha', 'cache-to': 'type=gha,mode=max' } },
        ],
      };
    }
    if (k === 'pages') {
      permissions = { contents: 'read', pages: 'write', 'id-token': 'write' };
      jobs.build = { 'runs-on': 'ubuntu-latest', steps: [CHECKOUT, ...setupJs('24'), { run: ci }, { run: run('build') }, { uses: 'actions/upload-pages-artifact@v5', with: { path: one(o.out) || 'dist' } }] };
      jobs.deploy = { needs: 'build', 'runs-on': 'ubuntu-latest', environment: { name: 'github-pages', url: '${{ steps.deployment.outputs.page_url }}' }, steps: [{ id: 'deployment', uses: 'actions/deploy-pages@v5' }] };
    }
    const wf: any = { name: one(o.name) || 'CI', on, permissions };
    if (k === 'pages') wf.concurrency = { group: 'pages', 'cancel-in-progress': false };
    else if (o.cancel) wf.concurrency = { group: '${{ github.workflow }}-${{ github.ref }}', 'cancel-in-progress': true };
    wf.jobs = jobs;
    let text = (await yaml(wf)).replace(/^(['"])on\1:/m, 'on:');
    if (o.manual) text = text.replace(/^permissions:/m, '  workflow_dispatch:\npermissions:');
    text = text.replace(/\n(?=(on|permissions|concurrency|jobs):)/g, '\n\n');
    const file = (one(o.name) || 'ci').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ci';
    const note = k === 'docker' && o.reg === 'hub' ? ' Add DOCKERHUB_USERNAME and DOCKERHUB_TOKEN under Settings, Secrets and variables, Actions.' : k === 'pages' ? ' In Settings, Pages, set the source to GitHub Actions.' : '';
    return { text, filename: `${file}.yml`, element: h('p', { class: 'tk-hint', style: 'margin:0' }, `Save as .github/workflows/${file}.yml in your repository.${note}`) };
  },
});

// --- EditorConfig ------------------------------------------------------------------------------------------
const editorconfig = generatorTool({
  mono: true,
  rows: 24,
  filename: '.editorconfig',
  outputLabel: '.editorconfig',
  options: [
    { key: 'style', label: 'Indent with', type: 'segmented', options: [{ value: 'space', label: 'Spaces' }, { value: 'tab', label: 'Tabs' }] },
    { key: 'size', label: 'Indent size', type: 'number', default: 2, min: 1, max: 16 },
    { key: 'eol', label: 'Line endings', type: 'select', options: [{ value: 'lf', label: 'LF (Linux, macOS)' }, { value: 'crlf', label: 'CRLF (Windows)' }, { value: '', label: 'Do not set' }] },
    { key: 'charset', label: 'Charset', type: 'select', options: ['utf-8', 'utf-8-bom', 'latin1', 'utf-16be', 'utf-16le'] },
    { key: 'trim', label: 'Trim trailing whitespace', type: 'checkbox', default: true },
    { key: 'final', label: 'End files with a newline', type: 'checkbox', default: true },
    { key: 'max', label: 'Max line length (optional)', type: 'number', min: 1 },
    { key: 'md', label: 'Keep trailing spaces in Markdown', type: 'checkbox', default: true },
    { key: 'make', label: 'Tabs in Makefiles', type: 'checkbox', default: true },
    { key: 'py', label: 'Python: 4 spaces', type: 'checkbox', default: true },
    { key: 'go', label: 'Go: tabs', type: 'checkbox' },
    { key: 'yml', label: 'YAML: 2 spaces', type: 'checkbox' },
    { key: 'jvm', label: 'Java, Kotlin, C#, PHP: 4 spaces', type: 'checkbox' },
    { key: 'bat', label: 'CRLF for .bat, .cmd and .ps1', type: 'checkbox' },
  ],
  generate: (o) => {
    if (!Number.isInteger(o.size) || o.size < 1) throw new Error('The indent size must be a whole number of 1 or more.');
    const L = ['# https://editorconfig.org', 'root = true', '', '[*]', `indent_style = ${o.style}`, `${o.style === 'tab' ? 'tab_width' : 'indent_size'} = ${o.size}`];
    if (o.eol) L.push(`end_of_line = ${o.eol}`);
    L.push(`charset = ${o.charset}`, `trim_trailing_whitespace = ${!!o.trim}`, `insert_final_newline = ${!!o.final}`);
    if (Number.isFinite(o.max) && o.max > 0) L.push(`max_line_length = ${Math.round(o.max)}`);
    if (o.md) L.push('', '[*.{md,mdx}]', 'trim_trailing_whitespace = false');
    if (o.py) L.push('', '[*.py]', 'indent_style = space', 'indent_size = 4');
    if (o.go) L.push('', '[*.go]', 'indent_style = tab');
    if (o.yml) L.push('', '[*.{yml,yaml}]', 'indent_style = space', 'indent_size = 2');
    if (o.jvm) L.push('', '[*.{java,kt,kts,cs,php}]', 'indent_style = space', 'indent_size = 4');
    if (o.make) L.push('', '[{Makefile,*.mk}]', 'indent_style = tab');
    if (o.bat) L.push('', '[*.{bat,cmd,ps1}]', 'end_of_line = crlf');
    return { text: L.join('\n') + '\n', element: saveAs('.editorconfig') };
  },
});

export default {
  'nginx-config-generator': nginx,
  'dockerfile-generator': dockerfile,
  'docker-compose-generator': compose,
  'kubernetes-yaml-generator': k8s,
  'systemd-service-generator': systemd,
  'github-actions-generator': gha,
  'editorconfig-generator': editorconfig,
} as Record<string, ToolMount>;
