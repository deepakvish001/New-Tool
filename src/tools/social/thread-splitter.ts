import type { ToolMount } from '../types';
import { h, panel, stack, setChildren, textarea, button, copyText, toast, copyButton, downloadButton, persisted, sideLayout, debounce, statGrid } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { ensureStyles } from '../design/_css';
import { measure } from './_text';

type Rule = 'x' | 'chars' | 'graphemes' | 'mastodon';
const PLATFORMS: Record<string, { label: string; limit: number; rule: Rule }> = {
  x: { label: 'X (Twitter) · 280', limit: 280, rule: 'x' },
  threads: { label: 'Threads · 500', limit: 500, rule: 'chars' },
  bluesky: { label: 'Bluesky · 300', limit: 300, rule: 'graphemes' },
  mastodon: { label: 'Mastodon · 500', limit: 500, rule: 'mastodon' },
  custom: { label: 'Custom limit', limit: 280, rule: 'chars' },
};

const SAMPLE = `Most people think productivity is about doing more. It isn't. It's about doing the right things, and then protecting the time to do them well.

Here is what changed everything for me. First, I stopped starting my day with email. The first hour now goes to the one task that actually moves my work forward. Everything else can wait sixty minutes.

Second, I write down tomorrow's top three priorities before I log off. It takes two minutes and it means I never wake up wondering where to begin.

Third, I batch small tasks. Replies, invoices and quick edits all happen in one block in the afternoon, when my energy is lower anyway.

None of this is complicated. The hard part is doing it every day. Start with one habit this week and see what happens.`;

function sentences(p: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const seg = new Intl.Segmenter(undefined, { granularity: 'sentence' });
    return [...seg.segment(p)].map((s) => s.segment.trim()).filter(Boolean);
  }
  return (p.match(/[^.!?…]+[.!?…]+["'”’)]*|\S[^.!?…]*$/g) ?? [p]).map((s) => s.trim()).filter(Boolean);
}

export function splitThread(text: string, limit: number, rule: Rule, numbering: (i: number, n: number) => string, at: 'end' | 'start'): string[] {
  const len = (s: string) => measure(s, rule);
  const paras = text
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const pack = (total: number): string[] => {
    const posts: string[] = [];
    let cur = '';
    let curPara = true;
    const room = (i: number) => {
      const tag = numbering(i, total);
      return limit - (tag ? len(tag) + 1 : 0);
    };
    const flush = () => {
      if (cur.trim()) posts.push(cur.trim());
      cur = '';
    };
    const add = (piece: string, sep: string) => {
      const cand = cur ? cur + sep + piece : piece;
      if (len(cand) <= room(posts.length + 1)) {
        cur = cand;
        return true;
      }
      return false;
    };
    for (const p of paras) {
      curPara = true;
      for (const s of sentences(p)) {
        const sep = curPara ? '\n\n' : ' ';
        curPara = false;
        if (add(s, sep)) continue;
        flush();
        if (add(s, '')) continue;
        // sentence too long: split by words
        for (const w of s.split(/\s+/)) {
          if (add(w, ' ')) continue;
          flush();
          if (add(w, '')) continue;
          // single word longer than the limit (e.g. a long URL): hard split
          let rest = w;
          while (rest) {
            let k = rest.length;
            while (k > 1 && len(rest.slice(0, k)) > room(posts.length + 1)) k--;
            cur = rest.slice(0, k);
            rest = rest.slice(k);
            if (rest) flush();
          }
        }
      }
    }
    flush();
    return posts;
  };
  let total = 1;
  let posts = pack(total);
  for (let i = 0; i < 4 && posts.length !== total; i++) {
    total = posts.length;
    posts = pack(total);
  }
  const n = posts.length;
  return posts.map((p, i) => {
    const tag = numbering(i + 1, n);
    if (!tag) return p;
    return at === 'start' ? `${tag} ${p}` : `${p} ${tag}`;
  });
}

const mount: ToolMount = (root) => {
  ensureStyles({
    id: 'thread',
    css: `.th-list{display:flex;flex-direction:column;gap:10px}
.th-post{border:1px solid var(--border);border-radius:14px;padding:12px 14px;background:var(--surface);display:flex;flex-direction:column;gap:8px}
.th-post p{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.5;font-size:.95rem}
.th-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:.78rem;color:var(--text-3)}
.th-meta b{color:var(--text-2)}
.th-over{color:var(--danger)!important}
.th-line{width:2px;height:12px;background:var(--border-strong);margin:-10px 0 -10px 22px}`,
  });
  const saved = persisted<string>('thread:text', '');
  const ta = textarea({ rows: 16, value: saved.get() || SAMPLE, placeholder: 'Paste your long text here' });
  const opts = renderOptions(
    [
      { key: 'platform', label: 'Platform', type: 'select', options: Object.entries(PLATFORMS).map(([value, p]) => ({ value, label: p.label })), default: 'x' },
      { key: 'limit', label: 'Character limit', type: 'number', default: 280, min: 20, max: 100000, showIf: (v) => v.platform === 'custom' },
      {
        key: 'numbering',
        label: 'Numbering',
        type: 'select',
        options: [
          { value: 'slash', label: '1/5' },
          { value: 'paren', label: '(1/5)' },
          { value: 'open', label: '1/' },
          { value: 'thread', label: '🧵 1/5' },
          { value: 'none', label: 'No numbering' },
        ],
        default: 'slash',
      },
      { key: 'at', label: 'Number position', type: 'segmented', options: [{ value: 'end', label: 'End' }, { value: 'start', label: 'Start' }], default: 'end', showIf: (v) => v.numbering !== 'none' },
      { key: 'firstEmoji', label: 'Add 🧵 to the first post', type: 'checkbox', default: false },
    ],
    () => update(),
    { stack: true },
  );
  const list = h('div', { class: 'th-list' });
  const stats = statGrid();
  let posts: string[] = [];

  function update() {
    saved.set(ta.value.length < 50000 ? ta.value : '');
    const v = opts.values;
    const p = PLATFORMS[v.platform] ?? PLATFORMS.x;
    const limit = v.platform === 'custom' ? (Number.isFinite(v.limit) && v.limit >= 20 ? v.limit : 280) : p.limit;
    const num = (i: number, n: number) => {
      if (n <= 1) return '';
      switch (v.numbering) {
        case 'slash':
          return `${i}/${n}`;
        case 'paren':
          return `(${i}/${n})`;
        case 'open':
          return `${i}/`;
        case 'thread':
          return `🧵 ${i}/${n}`;
        default:
          return '';
      }
    };
    let text = ta.value;
    if (v.firstEmoji && text.trim()) text = text.trimStart().replace(/^/, '🧵 ');
    posts = text.trim() ? splitThread(text, limit, p.rule, num, v.at) : [];
    stats.update([
      { label: 'Posts', value: String(posts.length), big: true },
      { label: 'Limit per post', value: `${limit} (${p.rule === 'x' ? 'X weighted' : p.rule === 'graphemes' ? 'graphemes' : p.rule === 'mastodon' ? 'links = 23' : 'characters'})` },
      { label: 'Total characters', value: [...ta.value].length.toLocaleString() },
    ]);
    setChildren(
      list,
      posts.length
        ? posts.flatMap((post, i) => {
            const n = measure(post, p.rule);
            const card = h(
              'div',
              { class: 'th-post' },
              h('p', null, post),
              h(
                'div',
                { class: 'th-meta' },
                h('span', null, h('b', null, `Post ${i + 1}`), ` · `, h('span', { class: n > limit ? 'th-over' : '' }, `${n}/${limit}`)),
                button('Copy', { size: 'sm', icon: 'copy', onClick: async () => (await copyText(post), toast(`Copied post ${i + 1}`)) }),
              ),
            );
            return i ? [h('div', { class: 'th-line' }), card] : [card];
          })
        : h('div', { class: 'tk-hint' }, 'Your thread will appear here.'),
    );
  }
  ta.addEventListener('input', debounce(update, 120));
  const allText = () => posts.join('\n\n---\n\n');
  root.append(
    stack(
      sideLayout(
        h('div', { class: 'tk-col' }, panel('Settings', opts.el), panel('Summary', stats)),
        h(
          'div',
          { class: 'tk-col' },
          panel({ title: 'Long text', actions: [button('Sample', { size: 'sm', variant: 'ghost', onClick: () => ((ta.value = SAMPLE), update()) }), button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => ((ta.value = ''), update()) })] }, ta),
          panel({ title: 'Thread', actions: [copyButton(allText, 'Copy all'), downloadButton('Download', allText, 'thread.txt')] }, list),
        ),
      ),
    ),
  );
  update();
};

export default mount;
