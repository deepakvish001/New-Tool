// Git helpers: Conventional Commit builder, branch name generator, GitHub URL parser.
import { generatorTool, tools } from '../../lib/factories';
import type { ToolMount } from '../types';
import { h, stack, panel, input, notice, setChildren, debounce, field, badge, copyButton, table } from '../../lib/ui';
import { ensureStyles, copyRows } from './_dev';
import { shq } from './_shell';

const TYPES: [string, string][] = [
  ['feat', 'A new feature'],
  ['fix', 'A bug fix'],
  ['docs', 'Documentation only changes'],
  ['style', 'Formatting, white-space, semicolons (no code change)'],
  ['refactor', 'Code change that neither fixes a bug nor adds a feature'],
  ['perf', 'A code change that improves performance'],
  ['test', 'Adding or correcting tests'],
  ['build', 'Build system or external dependencies (npm, webpack…)'],
  ['ci', 'CI configuration and scripts'],
  ['chore', 'Other changes that do not modify src or test files'],
  ['revert', 'Reverts a previous commit'],
];

function wrap72(text: string) {
  return text
    .split('\n')
    .map((line) => {
      if (line.length <= 72 || /\S{60,}/.test(line)) return line;
      const words = line.split(' ');
      const out: string[] = [];
      let cur = '';
      for (const w of words) {
        if ((cur + ' ' + w).trim().length > 72 && cur) {
          out.push(cur);
          cur = w;
        } else cur = (cur ? cur + ' ' : '') + w;
      }
      if (cur) out.push(cur);
      return out.join('\n');
    })
    .join('\n');
}

const conventional = generatorTool({
  options: [
    { key: 'type', label: 'Type', type: 'select', options: TYPES.map(([v, d]) => ({ value: v, label: `${v}: ${d}` })), default: 'feat', width: 'lg' },
    { key: 'scope', label: 'Scope (optional)', type: 'text', default: 'auth', placeholder: 'e.g. api, parser, ui' },
    { key: 'subject', label: 'Short description', type: 'text', default: 'add password reset via email', width: 'full', placeholder: 'imperative, lowercase, no period' },
    { key: 'body', label: 'Body (optional)', type: 'textarea', rows: 4, default: 'Users can request a reset link from the login page. Links expire after 30 minutes and can only be used once.', width: 'full' },
    { key: 'breaking', label: 'Breaking change', type: 'checkbox' },
    { key: 'breakingDesc', label: 'What breaks and how to migrate', type: 'textarea', rows: 2, width: 'full', showIf: (v) => v.breaking },
    { key: 'issueKw', label: 'Issue keyword', type: 'select', options: ['Closes', 'Fixes', 'Resolves', 'Refs'], default: 'Closes' },
    { key: 'issues', label: 'Issues', type: 'text', default: '#142', placeholder: '#123, PROJ-45' },
    { key: 'coauthors', label: 'Co-authors (one per line)', type: 'textarea', rows: 2, placeholder: 'Jane Doe <jane@example.com>', width: 'full' },
    { key: 'wrap', label: 'Wrap body at 72 characters', type: 'checkbox', default: true },
  ],
  mono: true,
  filename: 'COMMIT_MSG.txt',
  rows: 10,
  generate: (o) => {
    const scope = String(o.scope).trim().replace(/[()]/g, '');
    let subject = String(o.subject).trim();
    const header = `${o.type}${scope ? `(${scope})` : ''}${o.breaking ? '!' : ''}: ${subject}`;
    const parts = [header];
    const body = String(o.body).trim();
    if (body) parts.push(o.wrap ? wrap72(body) : body);
    const footers: string[] = [];
    if (o.breaking) footers.push(`BREAKING CHANGE: ${String(o.breakingDesc).trim() || subject}`);
    const issues = String(o.issues).split(/[,\s]+/).map((x) => x.trim()).filter(Boolean);
    for (const i of issues) footers.push(`${o.issueKw} ${i}`);
    for (const c of String(o.coauthors).split('\n').map((x) => x.trim()).filter(Boolean)) footers.push(`Co-authored-by: ${c}`);
    if (footers.length) parts.push(footers.join('\n'));
    const msg = parts.join('\n\n');
    // Lint
    const lint: [boolean, string][] = [
      [!!subject, 'Has a description'],
      [header.length <= 72, `Header is ${header.length}/72 characters`],
      [!/\.$/.test(subject), 'Description does not end with a period'],
      [!/^[A-Z][a-z]/.test(subject), 'Description starts lowercase'],
      [!/^(added|adds|fixed|fixes|updated|updates|changed|changes|removed|removes)\b/i.test(subject), 'Uses the imperative mood ("add", not "added")'],
      [!scope || /^[a-z0-9._/-]+$/i.test(scope), 'Scope is a simple noun'],
    ];
    subject = subject || '…';
    const cmdParts = ['git commit', ...parts.map((p) => `-m ${shq(p)}`)];
    const cmd = cmdParts.join(' ');
    const el = h(
      'div',
      { class: 'tk-col', style: 'margin-top:10px' },
      h('div', { class: 'dv-flex' }, lint.map(([ok, t]) => badge(`${ok ? '✓' : '✗'} ${t}`, ok ? 'ok' : 'warn'))),
      panel({ title: 'As a git command', actions: [copyButton(() => cmd)] }, h('pre', { class: 'tk-code', style: 'margin:0;white-space:pre-wrap' }, cmd)),
    );
    return { text: msg, element: el };
  },
});

// ---------------------------------------------------------------------------
function slugify(s: string, sep: string) {
  return s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['"`’]/g, '')
    .replace(/[^A-Za-z0-9]+/g, sep)
    .replace(new RegExp(`\\${sep}+`, 'g'), sep)
    .replace(new RegExp(`^\\${sep}|\\${sep}$`, 'g'), '');
}

const branchName = generatorTool({
  options: [
    { key: 'type', label: 'Type', type: 'select', options: ['feature', 'bugfix', 'hotfix', 'release', 'chore', 'docs', 'refactor', 'test', 'experiment', '(none)'], default: 'feature' },
    { key: 'ticket', label: 'Ticket / issue ID (optional)', type: 'text', default: 'PROJ-1234', placeholder: 'PROJ-123 or 456' },
    { key: 'desc', label: 'Description', type: 'text', default: 'Add password reset email & expiry!', width: 'full' },
    { key: 'sep', label: 'Word separator', type: 'segmented', options: [{ value: '-', label: 'kebab-case' }, { value: '_', label: 'snake_case' }], default: '-' },
    { key: 'prefixSep', label: 'After type', type: 'segmented', options: [{ value: '/', label: 'feature/…' }, { value: '-', label: 'feature-…' }], default: '/' },
    { key: 'lower', label: 'Lowercase', type: 'checkbox', default: true },
    { key: 'ticketUpper', label: 'Keep ticket ID uppercase', type: 'checkbox', default: true },
    { key: 'max', label: 'Max length', type: 'range', min: 20, max: 120, default: 60 },
  ],
  mono: true,
  rows: 2,
  generate: (o) => {
    const sep = o.sep as string;
    let desc = slugify(String(o.desc), sep);
    let ticket = slugify(String(o.ticket), '-');
    if (o.lower) {
      desc = desc.toLowerCase();
      if (!o.ticketUpper) ticket = ticket.toLowerCase();
    }
    if (o.ticketUpper) ticket = ticket.toUpperCase();
    const prefix = o.type === '(none)' ? '' : `${o.type}${o.prefixSep}`;
    let name = prefix + [ticket, desc].filter(Boolean).join(sep);
    if (name.length > o.max) {
      name = name.slice(0, o.max);
      const cut = name.lastIndexOf(sep);
      if (cut > prefix.length + ticket.length) name = name.slice(0, cut);
      name = name.replace(/[-_/.]+$/, '');
    }
    if (!desc && !ticket) throw new Error('Enter a description or a ticket ID.');
    const cmds = [`git switch -c ${name}`, `git checkout -b ${name}`, `git push -u origin ${name}`];
    return {
      text: name,
      stats: [{ label: 'Length', value: `${name.length} chars` }],
      element: panel('Commands', table(['Command', ''], cmds.map((c) => [h('code', null, c), copyButton(() => c, '')]))),
    };
  },
});

// ---------------------------------------------------------------------------
interface GhInfo {
  host: string;
  owner: string;
  repo: string;
  kind: string;
  ref?: string;
  path?: string;
  lines?: string;
  number?: string;
  sha?: string;
}
export function parseGithub(raw: string): GhInfo {
  let s = raw.trim();
  let m: RegExpExecArray | null;
  if ((m = /^git@([^:]+):([^/]+)\/(.+?)(?:\.git)?\/?$/.exec(s))) return { host: m[1], owner: m[2], repo: m[3], kind: 'Repository (SSH clone URL)' };
  if ((m = /^ssh:\/\/git@([^/]+)\/([^/]+)\/(.+?)(?:\.git)?\/?$/.exec(s))) return { host: m[1], owner: m[2], repo: m[3], kind: 'Repository (SSH clone URL)' };
  if (!/^[a-z]+:\/\//i.test(s)) s = 'https://' + s.replace(/^\/+/, '');
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    throw new Error('Not a valid URL.');
  }
  const parts = u.pathname.split('/').filter(Boolean).map((p) => decodeURIComponent(p));
  const lines = /^#L(\d+)(?:-L(\d+))?$/.exec(u.hash);
  const lineStr = lines ? (lines[2] ? `${lines[1]}-${lines[2]}` : lines[1]) : undefined;
  if (u.hostname === 'raw.githubusercontent.com') {
    if (parts.length < 4) throw new Error('Raw URLs look like raw.githubusercontent.com/owner/repo/branch/path.');
    let ref = parts[2];
    let rest = parts.slice(3);
    if (ref === 'refs' && (parts[3] === 'heads' || parts[3] === 'tags')) {
      ref = parts[4];
      rest = parts.slice(5);
    }
    return { host: 'github.com', owner: parts[0], repo: parts[1], kind: 'Raw file', ref, path: rest.join('/') };
  }
  if (u.hostname === 'cdn.jsdelivr.net' && parts[0] === 'gh') {
    const [repo, ref] = parts[2].split('@');
    return { host: 'github.com', owner: parts[1], repo, kind: 'jsDelivr CDN file', ref, path: parts.slice(3).join('/') };
  }
  if (u.hostname === 'gist.github.com') return { host: 'gist.github.com', owner: parts[0] ?? '', repo: parts[1] ?? '', kind: 'Gist' };
  if (/\.github\.io$/.test(u.hostname)) return { host: 'github.com', owner: u.hostname.split('.')[0], repo: parts[0] ?? `${u.hostname}`, kind: 'GitHub Pages site', path: parts.slice(1).join('/') };
  if (!/github/i.test(u.hostname) && !/gitlab|bitbucket|codeberg|gitea/i.test(u.hostname)) throw new Error('This does not look like a GitHub URL.');
  if (parts.length < 2) throw new Error('A repository URL needs an owner and a repository name, e.g. github.com/owner/repo.');
  const host = u.hostname === 'www.github.com' ? 'github.com' : u.hostname;
  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/, '');
  const kind = parts[2];
  const base = { host, owner, repo };
  switch (kind) {
    case undefined:
      return { ...base, kind: 'Repository' };
    case 'tree':
      return { ...base, kind: 'Folder (tree)', ref: parts[3], path: parts.slice(4).join('/') };
    case 'blob':
      return { ...base, kind: 'File (blob)', ref: parts[3], path: parts.slice(4).join('/'), lines: lineStr };
    case 'raw':
      return { ...base, kind: 'Raw file', ref: parts[3], path: parts.slice(4).join('/') };
    case 'commit':
      return { ...base, kind: 'Commit', sha: parts[3], ref: parts[3] };
    case 'pull':
      return { ...base, kind: 'Pull request', number: parts[3] };
    case 'issues':
      return { ...base, kind: parts[3] ? 'Issue' : 'Issues list', number: parts[3] };
    case 'releases':
      return { ...base, kind: parts[3] === 'tag' ? 'Release' : 'Releases', ref: parts[3] === 'tag' ? parts[4] : undefined };
    case 'compare':
      return { ...base, kind: 'Comparison', ref: parts.slice(3).join('/') };
    default:
      return { ...base, kind: `Repository page (${kind})` };
  }
}

const githubParser: ToolMount = (root) => {
  ensureStyles();
  const inp = input({ mono: true, value: 'https://github.com/vitejs/vite/blob/main/packages/vite/src/node/config.ts#L120-L140', attrs: { 'aria-label': 'GitHub URL', spellcheck: false } });
  const out = h('div', { class: 'tk-col' });
  function run() {
    if (!inp.value.trim()) return setChildren(out, h('div', { class: 'tk-hint' }, 'Paste a GitHub URL.'));
    let g: GhInfo;
    try {
      g = parseGithub(inp.value);
    } catch (e: any) {
      return setChildren(out, notice(e.message, 'error'));
    }
    if (g.kind === 'Gist') {
      return setChildren(out, panel('Gist', copyRows([['User', g.owner], ['Gist ID', g.repo], ['Gist URL', `https://gist.github.com/${g.owner}/${g.repo}`], ['Clone', `git clone https://gist.github.com/${g.repo}.git`], ['Raw (latest file)', `https://gist.githubusercontent.com/${g.owner}/${g.repo}/raw`]])));
    }
    const repoUrl = `https://${g.host}/${g.owner}/${g.repo}`;
    const ref = g.ref ?? '';
    const refOrHead = ref || 'HEAD';
    const p = g.path ?? '';
    const info: [string, string, string?][] = [
      ['Type', g.kind],
      ['Owner', g.owner],
      ['Repository', g.repo],
      ['Branch / tag / commit', ref, ref && g.kind.startsWith('F') ? 'Branch names containing "/" cannot be told apart from the path in URLs; adjust if needed.' : undefined],
      ['Path', p],
      ['Lines', g.lines ?? ''],
      ['Number', g.number ?? ''],
    ];
    const links: [string, string, string?][] = [
      ['Repository', repoUrl],
      ['Clone (HTTPS)', `git clone ${repoUrl}.git`],
      ['Clone (SSH)', `git clone git@${g.host}:${g.owner}/${g.repo}.git`],
      ['GitHub CLI', `gh repo clone ${g.owner}/${g.repo}`],
      ['Download ZIP', `${repoUrl}/archive/${ref ? (/^[0-9a-f]{40}$/.test(ref) ? ref : `refs/heads/${ref}`) : 'HEAD'}.zip`, ref && !/^[0-9a-f]{40}$/.test(ref) ? 'For a tag use refs/tags/<tag>.zip' : undefined],
      ['Tarball', `${repoUrl}/archive/${refOrHead}.tar.gz`],
      ['API', `https://api.github.com/repos/${g.owner}/${g.repo}${p ? `/contents/${p}${ref ? `?ref=${encodeURIComponent(ref)}` : ''}` : ''}`],
      ['Edit in browser (github.dev)', `https://github.dev/${g.owner}/${g.repo}${ref ? `/blob/${ref}/${p}` : ''}`],
      ['GitHub Pages', `https://${g.owner.toLowerCase()}.github.io/${g.repo}/`],
    ];
    if (p) {
      links.splice(1, 0,
        ['File / folder on GitHub', `${repoUrl}/${g.kind.includes('Folder') ? 'tree' : 'blob'}/${refOrHead}/${p}${g.lines ? '#L' + g.lines.replace('-', '-L') : ''}`],
        ['Raw file', `https://raw.githubusercontent.com/${g.owner}/${g.repo}/${refOrHead}/${p}`],
        ['jsDelivr CDN', `https://cdn.jsdelivr.net/gh/${g.owner}/${g.repo}@${ref || 'latest'}/${p}`],
        ['Permalink tip', 'Press "y" on a GitHub file page to turn the branch into a commit permalink.'],
      );
    }
    if (g.host !== 'github.com') links.push(['Note', 'Links assume GitHub conventions; other hosts may differ.']);
    setChildren(out, panel('Parts', copyRows(info.filter(([, v]) => v))), panel('Useful links', copyRows(links)));
  }
  inp.addEventListener('input', debounce(run, 100));
  root.append(stack(panel('GitHub URL', field('Repository, file, raw, PR, commit or SSH URL', inp)), out));
  run();
};

export default tools({
  'conventional-commit': conventional,
  'git-branch-name': branchName,
  'github-url-parser': githubParser,
});
