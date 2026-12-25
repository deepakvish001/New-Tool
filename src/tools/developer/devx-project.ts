// Project file generators: README, LICENSE, CHANGELOG, package.json, tsconfig.json.
import { generatorTool, textTool } from '../../lib/factories';
import { h } from '../../lib/ui';
import type { ToolMount } from '../types';
import { filePanel, lines, list } from './_devx-ui';

const one = (v: unknown) => String(v ?? '').replace(/[\r\n]+/g, ' ').trim();
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// --- README -------------------------------------------------------------------------------
const readme = generatorTool({
  mono: true,
  rows: 32,
  filename: 'README.md',
  outputLabel: 'README.md',
  options: [
    { key: 'name', label: 'Project name', type: 'text', default: 'My Project' },
    { key: 'desc', label: 'One-line description', type: 'text', default: 'A small command-line tool that renames photos by date.' },
    { key: 'repo', label: 'GitHub repository (owner/name)', type: 'text', default: 'me/my-project' },
    { key: 'demo', label: 'Demo or website link', type: 'text', placeholder: 'https://example.com' },
    { key: 'feat', label: 'Features, one per line', type: 'textarea', rows: 4, default: 'Works offline\nPreviews changes before renaming\nUndo with one command' },
    { key: 'req', label: 'Requirements, one per line', type: 'textarea', rows: 2, default: 'Node.js 22 or newer' },
    { key: 'inst', label: 'Install commands', type: 'textarea', rows: 3, mono: true, default: 'npm install -g my-project' },
    { key: 'use', label: 'Usage example', type: 'textarea', rows: 4, mono: true, default: 'my-project ./photos --dry-run' },
    { key: 'lang', label: 'Usage language', type: 'text', default: 'bash', width: 'sm' },
    { key: 'env', label: 'Environment variables (NAME: what it does)', type: 'textarea', rows: 2, mono: true, placeholder: 'API_KEY: Key for the photo service' },
    { key: 'lic', label: 'License', type: 'select', options: ['MIT', 'Apache-2.0', 'GPL-3.0', 'BSD-3-Clause', 'ISC', 'None'] },
    { key: 'badges', label: 'Badges', type: 'checkbox', default: true },
    { key: 'toc', label: 'Table of contents', type: 'checkbox' },
    { key: 'contrib', label: 'Contributing section', type: 'checkbox', default: true },
  ],
  generate: (o) => {
    const name = one(o.name) || 'My Project';
    const repo = one(o.repo).replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$|\/$/g, '');
    if (repo && !/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('Write the repository as owner/name, for example me/my-project.');
    const fence = (code: string, lang: string) => {
      const ticks = '`'.repeat(Math.max(3, ...[...code.matchAll(/`+/g)].map((m) => m[0].length + 1)));
      return `${ticks}${one(lang)}\n${code.replace(/\s+$/, '')}\n${ticks}`;
    };
    const S: [string, string][] = [];
    if (lines(o.feat).length) S.push(['Features', lines(o.feat).map((x) => `- ${x.replace(/^[-*]\s+/, '')}`).join('\n')]);
    if (lines(o.req).length) S.push(['Requirements', lines(o.req).map((x) => `- ${x.replace(/^[-*]\s+/, '')}`).join('\n')]);
    if (one(o.inst)) S.push(['Installation', fence(String(o.inst), 'bash')]);
    if (one(o.use)) S.push(['Usage', fence(String(o.use), o.lang)]);
    if (lines(o.env).length)
      S.push(['Configuration', '| Variable | Description |\n| --- | --- |\n' + lines(o.env).map((l) => {
        const m = /^([^:=]+)[:=]\s*(.*)$/.exec(l);
        const c = (x: string) => x.trim().replace(/\|/g, '\\|');
        return `| \`${c(m ? m[1] : l)}\` | ${c(m ? m[2] : '')} |`;
      }).join('\n')]);
    if (o.contrib) S.push(['Contributing', `Issues and pull requests are welcome.\n\n1. Fork the repository and create a branch: \`git checkout -b my-change\`\n2. Make your change and add tests if it needs them\n3. Open a pull request that explains what changed and why${repo ? `\n\nFound a bug? [Open an issue](https://github.com/${repo}/issues).` : ''}`]);
    if (o.lic !== 'None') S.push(['License', `Released under the ${o.lic} license. See [LICENSE](LICENSE) for the full text.`]);
    const badge: string[] = [];
    if (o.badges && repo) {
      if (o.lic !== 'None') badge.push(`[![License](https://img.shields.io/github/license/${repo})](LICENSE)`);
      badge.push(`[![Stars](https://img.shields.io/github/stars/${repo})](https://github.com/${repo}/stargazers)`, `[![Issues](https://img.shields.io/github/issues/${repo})](https://github.com/${repo}/issues)`);
    }
    const parts = [`# ${name}`, badge.join('\n'), one(o.desc), one(o.demo) ? `**[View the demo](${one(o.demo).replace(/[()\s]/g, encodeURIComponent)})**` : ''];
    if (o.toc && S.length) parts.push('## Contents\n\n' + S.map(([t]) => `- [${t}](#${t.toLowerCase()})`).join('\n'));
    parts.push(...S.map(([t, b]) => `## ${t}\n\n${b}`));
    return parts.filter(Boolean).join('\n\n') + '\n';
  },
});

// --- LICENSE ----------------------------------------------------------------------------------
const MIT_BODY = `Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;
const ISC_WARRANTY = `THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.`;
const BSD_WARRANTY = `THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.`;
const BSD2 = `Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.`;
const UNLICENSE = `This is free and unencumbered software released into the public domain.

Anyone is free to copy, modify, publish, use, compile, sell, or
distribute this software, either in source code form or as a compiled
binary, for any purpose, commercial or non-commercial, and by any
means.

In jurisdictions that recognize copyright laws, the author or authors
of this software dedicate any and all copyright interest in the
software to the public domain. We make this dedication for the benefit
of the public at large and to the detriment of our heirs and
successors. We intend this dedication to be an overt act of
relinquishment in perpetuity of all present and future rights to this
software under copyright law.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS BE LIABLE FOR ANY CLAIM, DAMAGES OR
OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE,
ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
OTHER DEALINGS IN THE SOFTWARE.

For more information, please refer to <https://unlicense.org>`;
const LIC: Record<string, { label: string; text: (c: string) => string; about: string }> = {
  MIT: { label: 'MIT', text: (c) => `MIT License\n\n${c}\n\n${MIT_BODY}`, about: 'Anyone can use, change and sell the code if they keep the copyright notice. The most common choice.' },
  ISC: { label: 'ISC', text: (c) => `ISC License\n\n${c}\n\nPermission to use, copy, modify, and/or distribute this software for any\npurpose with or without fee is hereby granted, provided that the above\ncopyright notice and this permission notice appear in all copies.\n\n${ISC_WARRANTY}`, about: 'Works like MIT with shorter wording. The default license of npm init.' },
  'BSD-2-Clause': { label: 'BSD 2-Clause', text: (c) => `BSD 2-Clause License\n\n${c}\n\n${BSD2}\n\n${BSD_WARRANTY}`, about: 'Similar to MIT, and spells out that binary copies must include the notice too.' },
  'BSD-3-Clause': { label: 'BSD 3-Clause', text: (c) => `BSD 3-Clause License\n\n${c}\n\n${BSD2}\n\n3. Neither the name of the copyright holder nor the names of its\n   contributors may be used to endorse or promote products derived from\n   this software without specific prior written permission.\n\n${BSD_WARRANTY}`, about: 'BSD 2-Clause plus a rule against using your name to promote other products.' },
  '0BSD': { label: '0BSD (no attribution)', text: (c) => `BSD Zero Clause License\n\n${c}\n\nPermission to use, copy, modify, and/or distribute this software for any\npurpose with or without fee is hereby granted.\n\n${ISC_WARRANTY}`, about: 'Anyone can use the code for anything, without keeping your notice.' },
  Unlicense: { label: 'Unlicense (public domain)', text: () => UNLICENSE, about: 'Gives up all copyright and places the code in the public domain. No name or year is needed.' },
};
const license = generatorTool({
  mono: true,
  rows: 28,
  filename: 'LICENSE',
  outputLabel: 'LICENSE',
  options: [
    { key: 'id', label: 'License', type: 'select', options: Object.entries(LIC).map(([value, l]) => ({ value, label: l.label })) },
    { key: 'year', label: 'Year or range', type: 'text', default: String(new Date().getFullYear()), width: 'sm', showIf: (v) => v.id !== 'Unlicense' },
    { key: 'who', label: 'Copyright holder', type: 'text', default: 'Your Name', showIf: (v) => v.id !== 'Unlicense' },
    { key: 'mail', label: 'Email (optional)', type: 'text', showIf: (v) => v.id !== 'Unlicense' },
  ],
  generate: (o) => {
    const l = LIC[o.id];
    if (o.id !== 'Unlicense' && !one(o.who)) throw new Error('Enter the name of the person or company that holds the copyright.');
    const c = `Copyright (c) ${[one(o.year), one(o.who)].filter(Boolean).join(' ')}${one(o.mail) ? ` <${one(o.mail)}>` : ''}`;
    return { text: l.text(c) + '\n', element: h('p', { class: 'tk-hint', style: 'margin:0' }, `${l.about} SPDX identifier: ${o.id}. Name the file LICENSE, and remove .txt if your browser adds it. This is not legal advice.`) };
  },
});

// --- CHANGELOG ------------------------------------------------------------------------------------
const LOG = `a1b2c3d feat(auth): add sign-in with passkeys (#142)
9f8e7d6 fix: stop the cart from losing items on refresh (#139)
5c4b3a2 perf(images): load thumbnails lazily
1d2e3f4 feat!: drop support for Node 18
7a8b9c0 docs: explain the new config file
3e4f5a6 chore(deps): bump vite to 7.1
0b1c2d3 fix(security): escape user names in emails
8d9e0f1 refactor: split the payment module`;
const changelog = textTool({
  mono: true,
  rows: 18,
  inputLabel: 'Commit messages',
  outputLabel: 'CHANGELOG.md',
  placeholder: 'Paste the output of: git log v1.0.0..HEAD --oneline',
  initial: LOG,
  sample: LOG,
  downloadName: 'CHANGELOG.md',
  options: [
    { key: 'ver', label: 'Version', type: 'text', default: '1.2.0', width: 'sm' },
    { key: 'date', label: 'Date', type: 'date', default: today() },
    { key: 'repo', label: 'GitHub repository (owner/name)', type: 'text', placeholder: 'me/my-project' },
    { key: 'prev', label: 'Previous version', type: 'text', placeholder: '1.1.0', width: 'sm' },
    { key: 'style', label: 'Style', type: 'select', options: [{ value: 'kac', label: 'Keep a Changelog' }, { value: 'conv', label: 'Conventional (Features, Bug Fixes)' }] },
    { key: 'all', label: 'Include docs, chore, test and CI', type: 'checkbox' },
    { key: 'hash', label: 'Show commit hashes', type: 'checkbox' },
    { key: 'head', label: 'Add file header', type: 'checkbox', default: true },
  ],
  transform: (s, o) => {
    if (!s.trim()) return '';
    const repo = one(o.repo).replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$|\/$/g, '');
    if (repo && !/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('Write the repository as owner/name, for example me/my-project.');
    const kac = o.style === 'kac';
    const T: Record<string, [string, string]> = {
      feat: ['Added', 'Features'], feature: ['Added', 'Features'], add: ['Added', 'Features'],
      fix: ['Fixed', 'Bug Fixes'], bugfix: ['Fixed', 'Bug Fixes'], hotfix: ['Fixed', 'Bug Fixes'],
      perf: ['Changed', 'Performance'], refactor: ['Changed', 'Refactoring'], change: ['Changed', 'Changes'], style: ['', ''],
      revert: ['Removed', 'Reverts'], remove: ['Removed', 'Removals'], deprecate: ['Deprecated', 'Deprecations'], security: ['Security', 'Security'],
      docs: ['', ''], chore: ['', ''], test: ['', ''], tests: ['', ''], ci: ['', ''], build: ['', ''],
    };
    const order = kac ? ['Breaking', 'Added', 'Changed', 'Deprecated', 'Removed', 'Fixed', 'Security', 'Other'] : ['Breaking Changes', 'Features', 'Bug Fixes', 'Performance', 'Security', 'Refactoring', 'Changes', 'Deprecations', 'Removals', 'Reverts', 'Other'];
    const G = new Map<string, string[]>();
    let skipped = 0;
    for (const raw of lines(s)) {
      let l = raw.replace(/^[-*]\s+/, '');
      let hash = '';
      // A bare word such as "added" is also valid hex, so a hash must contain a digit or be long.
      const hm = /^([0-9a-f]{7,40})\s+(?:\([^)]*(?:HEAD|tag:|origin)[^)]*\)\s*)?(.+)$/i.exec(l);
      if (hm && (/\d/.test(hm[1]) || hm[1].length >= 12)) [, hash, l] = hm;
      if (/^Merge (branch|pull request|remote)/i.test(l)) {
        skipped++;
        continue;
      }
      const m = /^([a-zA-Z]+)(?:\(([^)]*)\))?(!)?:\s*(.+)$/.exec(l);
      const type = m && Object.hasOwn(T, m[1].toLowerCase()) ? m[1].toLowerCase() : '';
      let text = type ? m![4] : l;
      const scope = type ? m![2] : '';
      let sec = type ? T[type][kac ? 0 : 1] : 'Other';
      if (scope?.toLowerCase() === 'security') sec = 'Security';
      if (type && m![3]) sec = kac ? 'Breaking' : 'Breaking Changes';
      if (!sec) {
        if (!o.all) {
          skipped++;
          continue;
        }
        sec = 'Other';
      }
      text = text[0].toUpperCase() + text.slice(1);
      if (repo) text = text.replace(/(^|[\s(])#(\d+)\b/g, (_, a, n) => `${a}[#${n}](https://github.com/${repo}/issues/${n})`);
      const sc = scope && scope.toLowerCase() !== 'security' ? `**${scope}:** ` : '';
      const hs = o.hash && hash ? (repo ? ` ([${hash.slice(0, 7)}](https://github.com/${repo}/commit/${hash}))` : ` (${hash.slice(0, 7)})`) : '';
      G.set(sec, [...(G.get(sec) ?? []), `- ${sc}${text}${hs}`]);
    }
    if (!G.size) throw new Error(skipped ? 'Only docs, chore, test, CI or merge commits were found. Turn on "Include docs, chore, test and CI" to list them.' : 'No commit messages were found.');
    const ver = one(o.ver).replace(/^v/, '');
    const prev = one(o.prev).replace(/^v/, '');
    const out: string[] = [];
    if (o.head) out.push('# Changelog', kac ? 'All notable changes to this project are documented in this file.\n\nThe format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),\nand this project follows [Semantic Versioning](https://semver.org/).' : 'All notable changes to this project are documented in this file.');
    const link = repo && ver && prev;
    out.push(`## ${ver ? `[${ver}]` : '[Unreleased]'}${ver && o.date ? ` - ${o.date}` : ''}`.replace(/^## \[([^\]]+)\]/, (x, v) => (link || kac ? x : `## ${v}`)));
    for (const k of order) if (G.has(k)) out.push(`### ${k}\n\n${G.get(k)!.join('\n')}`);
    if (link) out.push(`[${ver}]: https://github.com/${repo}/compare/v${prev}...v${ver}`);
    return out.join('\n\n') + '\n';
  },
  stats: (_, out) => (out ? [{ label: 'Entries', value: (out.match(/^- /gm) ?? []).length }] : []),
});

// --- package.json --------------------------------------------------------------------------------------
const PKG_BUILTIN = new Set('assert buffer child_process cluster console constants crypto dgram dns domain events fs http http2 https module net os path process punycode querystring readline repl stream string_decoder sys timers tls tty url util v8 vm wasi worker_threads zlib node_modules favicon.ico'.split(' '));
const pkg = generatorTool({
  mono: true,
  rows: 34,
  filename: 'package.json',
  outputLabel: 'package.json',
  options: [
    { key: 'name', label: 'Package name', type: 'text', default: 'my-package', mono: true },
    { key: 'ver', label: 'Version', type: 'text', default: '0.1.0', width: 'sm' },
    { key: 'desc', label: 'Description', type: 'text', default: 'What this package does, in one sentence.' },
    { key: 'kind', label: 'Project type', type: 'select', options: [{ value: 'app', label: 'App (private)' }, { value: 'lib', label: 'Library' }, { value: 'cli', label: 'Command-line tool' }] },
    { key: 'mod', label: 'Module format', type: 'segmented', options: [{ value: 'module', label: 'ES modules' }, { value: 'commonjs', label: 'CommonJS' }] },
    { key: 'ts', label: 'TypeScript', type: 'checkbox', default: true },
    { key: 'author', label: 'Author', type: 'text', placeholder: 'Your Name <you@example.com>' },
    { key: 'lic', label: 'License', type: 'select', options: ['MIT', 'ISC', 'Apache-2.0', 'BSD-3-Clause', 'GPL-3.0-or-later', 'UNLICENSED'] },
    { key: 'repo', label: 'GitHub repository (owner/name)', type: 'text', placeholder: 'me/my-package' },
    { key: 'kw', label: 'Keywords, comma-separated', type: 'text', placeholder: 'files, rename, photos' },
    { key: 'node', label: 'Minimum Node.js version', type: 'text', default: '22', width: 'sm' },
    { key: 'scripts', label: 'Scripts (name: command)', type: 'textarea', rows: 5, mono: true, placeholder: 'Leave empty for suggested scripts' },
    { key: 'deps', label: 'Dependencies (name@range, one per line)', type: 'textarea', rows: 3, mono: true, placeholder: 'zod@^4.0.0' },
    { key: 'dev', label: 'Dev dependencies', type: 'textarea', rows: 3, mono: true, placeholder: 'typescript@^5.9.0' },
  ],
  generate: (o) => {
    const name = one(o.name);
    if (!name) throw new Error('Enter a package name.');
    if (name.length > 214) throw new Error('Package names can have at most 214 characters.');
    if (/[A-Z]/.test(name)) throw new Error('Package names must be lowercase.');
    if (!/^(@[a-z0-9~-][a-z0-9._~-]*\/)?[a-z0-9~-][a-z0-9._~-]*$/.test(name)) throw new Error('Package names may use lowercase letters, digits, hyphens, dots and underscores, with an optional @scope/ in front. They cannot start with a dot or underscore.');
    if (PKG_BUILTIN.has(name)) throw new Error(`"${name}" is reserved by Node.js or npm. Pick another name.`);
    const ver = one(o.ver) || '0.1.0';
    if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/.test(ver)) throw new Error('The version must follow semver, for example 1.0.0 or 1.0.0-beta.1.');
    const repo = one(o.repo).replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$|\/$/g, '');
    if (repo && !/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('Write the repository as owner/name, for example me/my-package.');
    const deps = (v: unknown) => {
      const e = list(v).map((x) => {
        const m = /^(@?[^@\s]+)(?:@(.+))?$/.exec(x);
        if (!m) throw new Error(`"${x}" is not a dependency. Write it as name@range, for example zod@^4.0.0.`);
        return [m[1], m[2]?.trim() || '*'] as [string, string];
      });
      return e.length ? Object.fromEntries(e.sort((a, b) => (a[0] < b[0] ? -1 : 1))) : undefined;
    };
    const src = o.ts ? 'dist/index.js' : 'src/index.js';
    const custom = lines(o.scripts).map((l) => {
      const m = /^"?([^":]+(?::[^":\s]+)*)"?\s*:\s+"?(.+?)"?,?$/.exec(l);
      if (!m) throw new Error(`Script line "${l}" should look like build: tsc`);
      return [m[1].trim(), m[2]] as const;
    });
    const scripts = custom.length
      ? Object.fromEntries(custom)
      : o.ts
        ? { dev: 'tsc --watch', build: 'tsc', ...(o.kind === 'app' ? { start: `node ${src}` } : { prepublishOnly: 'npm run build' }), test: 'node --test' }
        : { ...(o.kind === 'app' ? { dev: `node --watch ${src}`, start: `node ${src}` } : {}), test: 'node --test' };
    const node = one(o.node).replace(/^>=?\s*/, '');
    if (node && !/^\d+(\.\d+){0,2}$/.test(node)) throw new Error('The Node.js version should look like 22 or 22.12.0.');
    const bin = name.replace(/^@[^/]+\//, '');
    const kw = list(o.kw);
    const j: Record<string, unknown> = {
      name,
      version: ver,
      private: o.kind === 'app' ? true : undefined,
      description: one(o.desc) || undefined,
      keywords: kw.length ? kw : undefined,
      ...(repo ? { homepage: `https://github.com/${repo}#readme`, bugs: { url: `https://github.com/${repo}/issues` }, repository: { type: 'git', url: `git+https://github.com/${repo}.git` } } : {}),
      license: o.lic,
      author: one(o.author) || undefined,
      type: o.mod,
      ...(o.kind === 'lib' ? { main: `./${src}`, ...(o.ts ? { types: './dist/index.d.ts' } : {}), exports: { '.': o.ts ? { types: './dist/index.d.ts', default: `./${src}` } : `./${src}` } } : {}),
      ...(o.kind === 'cli' ? { bin: { [bin]: src } } : {}),
      ...(o.kind !== 'app' ? { files: [o.ts ? 'dist' : 'src'] } : {}),
      ...(name[0] === '@' && o.kind !== 'app' ? { publishConfig: { access: 'public' } } : {}),
      engines: node ? { node: `>=${node}` } : undefined,
      scripts,
      dependencies: deps(o.deps),
      devDependencies: deps(o.dev),
    };
    const note = o.ts && !/typescript/.test(String(o.dev)) ? 'Then run: npm install -D typescript @types/node' : 'Then run: npm install';
    return { text: JSON.stringify(j, null, 2) + '\n', element: h('p', { class: 'tk-hint', style: 'margin:0' }, o.kind === 'cli' ? `${note}. Start ${o.ts ? 'src/index.ts' : src} with #!/usr/bin/env node.` : note + '.') };
  },
});

// --- tsconfig ---------------------------------------------------------------------------------------------
const tsconfig = generatorTool({
  mono: true,
  rows: 30,
  filename: 'tsconfig.json',
  outputLabel: 'tsconfig.json',
  options: [
    { key: 'kind', label: 'Project', type: 'select', options: [{ value: 'node', label: 'Node.js app' }, { value: 'lib', label: 'npm library' }, { value: 'vite', label: 'Vite or other bundler' }, { value: 'react', label: 'React with a bundler' }, { value: 'next', label: 'Next.js' }] },
    { key: 'target', label: 'Target', type: 'select', options: ['ES2020', 'ES2021', 'ES2022', 'ES2023', 'ES2024', 'ESNext'], default: 'ES2022' },
    { key: 'src', label: 'Source folder', type: 'text', default: 'src', mono: true, width: 'sm' },
    { key: 'out', label: 'Output folder', type: 'text', default: 'dist', mono: true, width: 'sm', showIf: (v) => ['node', 'lib'].includes(v.kind) },
    { key: 'strict', label: 'strict', type: 'checkbox', default: true },
    { key: 'idx', label: 'noUncheckedIndexedAccess', type: 'checkbox', default: true },
    { key: 'exact', label: 'exactOptionalPropertyTypes', type: 'checkbox' },
    { key: 'unused', label: 'Report unused variables and parameters', type: 'checkbox' },
    { key: 'ret', label: 'Report missing returns and switch fallthrough', type: 'checkbox', default: true },
    { key: 'js', label: 'Allow JavaScript files', type: 'checkbox' },
    { key: 'maps', label: 'Source maps', type: 'checkbox', default: true, showIf: (v) => ['node', 'lib'].includes(v.kind) },
    { key: 'alias', label: 'Path alias @/*', type: 'checkbox', showIf: (v) => !['node', 'lib'].includes(v.kind) },
    { key: 'comments', label: 'Add explanations as comments', type: 'checkbox' },
  ],
  generate: (o) => {
    const folder = (v: unknown, d: string) => {
      const r = one(v).replace(/^\.\//, '').replace(/\/$/, '') || d;
      if (!/^[\w./-]+$/.test(r)) throw new Error('Folder names may only contain letters, digits, dots, hyphens and slashes.');
      return r;
    };
    const src = folder(o.src, 'src');
    const out = folder(o.out, 'dist');
    const emits = o.kind === 'node' || o.kind === 'lib';
    const dom = !emits;
    const t = String(o.target);
    const c: [string, unknown, string][] = [
      ['target', t, 'JavaScript version to produce'],
      ['lib', dom ? [t, 'DOM', 'DOM.Iterable'] : [t], 'Built-in APIs that types are available for'],
      ['module', emits ? 'NodeNext' : 'ESNext', emits ? 'Follow the import rules of Node.js' : 'Leave imports for the bundler'],
      ['moduleResolution', emits ? 'NodeNext' : 'Bundler', 'How imports are looked up'],
    ];
    if (o.kind === 'react') c.push(['jsx', 'react-jsx', 'Compile JSX without importing React']);
    if (o.kind === 'next') c.push(['jsx', 'preserve', 'Next.js compiles the JSX']);
    if (emits) c.push(['rootDir', src, 'Folder structure starts here'], ['outDir', out, 'Compiled files go here']);
    else c.push(['noEmit', true, 'Only check types, the bundler writes the files']);
    // TypeScript 6 and later load no @types packages unless they are listed.
    if (o.kind === 'node') c.push(['types', ['node'], 'Types for Node.js, from @types/node']);
    if (o.kind === 'lib') c.push(['declaration', true, 'Write .d.ts files for users of the library']);
    if (emits && o.maps) {
      c.push(['sourceMap', true, 'Map errors back to TypeScript']);
      if (o.kind === 'lib') c.push(['declarationMap', true, 'Let editors jump to the original source']);
    }
    c.push(['strict', !!o.strict, 'Turn on all strict type checks']);
    if (o.idx) c.push(['noUncheckedIndexedAccess', true, 'array[i] may be undefined']);
    if (o.exact && o.strict) c.push(['exactOptionalPropertyTypes', true, 'Optional is not the same as undefined']);
    if (o.unused) c.push(['noUnusedLocals', true, 'Report unused variables'], ['noUnusedParameters', true, 'Report unused parameters']);
    if (o.ret) c.push(['noImplicitReturns', true, 'Every code path must return'], ['noFallthroughCasesInSwitch', true, 'Report missing break']);
    if (o.js) c.push(['allowJs', true, 'Include .js files']);
    c.push(['resolveJsonModule', true, 'Allow importing .json files'], ['isolatedModules', true, 'Each file can be compiled on its own'], ['esModuleInterop', true, 'Allow default imports from CommonJS'], ['forceConsistentCasingInFileNames', true, 'Avoid case bugs between systems'], ['skipLibCheck', true, 'Skip checking packages, which is faster']);
    if (o.kind === 'next') c.push(['incremental', true, 'Reuse work from the last run'], ['plugins', [{ name: 'next' }], 'Next.js editor support']);
    if (o.alias && !emits) c.push(['paths', { '@/*': [`./${src}/*`] }, 'Import with @/ instead of ../../']);
    const include = o.kind === 'next' ? ['next-env.d.ts', '**/*.ts', '**/*.tsx', '.next/types/**/*.ts'] : [src];
    const exclude = emits ? ['node_modules', out] : ['node_modules'];
    const body = c.map(([k, v, n], i) => `${o.comments ? `    // ${n}\n` : ''}    ${JSON.stringify(k)}: ${JSON.stringify(v, null, 0).replace(/([,:])(?=["[{])/g, '$1 ')}${i < c.length - 1 ? ',' : ''}`).join('\n');
    const f = (a: string[]) => `[${a.map((x) => JSON.stringify(x)).join(', ')}]`;
    const box = h('div', { class: 'tk-col' });
    if (emits) box.append(h('p', { class: 'tk-hint', style: 'margin:0' }, 'With NodeNext, set "type": "module" in package.json for ES modules and write relative imports with the .js extension.' + (o.kind === 'node' ? ' Install the types with: npm install -D typescript @types/node' : '')));
    if (o.alias && !emits && o.kind !== 'next') box.append(filePanel('vite-alias.ts', `// In vite.config.ts, so the bundler knows the alias too\nresolve: {\n  alias: { '@': new URL('./${src}', import.meta.url).pathname },\n}\n`));
    return { text: `{\n  "compilerOptions": {\n${body}\n  },\n  "include": ${f(include)},\n  "exclude": ${f(exclude)}\n}\n`, element: box };
  },
});

export default {
  'readme-generator': readme,
  'license-generator': license,
  'changelog-generator': changelog,
  'package-json-generator': pkg,
  'tsconfig-generator': tsconfig,
} as Record<string, ToolMount>;
