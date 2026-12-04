import type { ToolMount } from '../types';
import { h, panel, stack, setChildren, textarea, statGrid, button, persisted, fmt, readText, debounce } from '../../lib/ui';
import { ensureStyles } from '../design/_css';
import { LIMITS } from './_platforms';
import { measure, graphemes, countWords, findHashtags, findMentions, findUrls, countEmoji, smsInfo, nonGsmChars } from './_text';

const CSS = `
.cc2-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}
.cc2-row{border:1px solid var(--border);border-radius:12px;padding:10px 12px;background:var(--surface);display:flex;flex-direction:column;gap:7px;min-width:0}
.cc2-row.over{border-color:color-mix(in srgb,var(--danger) 55%,var(--border));background:color-mix(in srgb,var(--danger-soft) 60%,var(--surface))}
.cc2-top{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.cc2-top b{font-size:.88rem}
.cc2-num{font-variant-numeric:tabular-nums;font-weight:700;font-size:.9rem;white-space:nowrap}
.cc2-num small{color:var(--text-3);font-weight:500}
.cc2-bar{height:7px;border-radius:99px;background:var(--surface-3);overflow:hidden}
.cc2-bar i{display:block;height:100%;border-radius:inherit;background:var(--success);transition:width .15s}
.cc2-bar i.warn{background:var(--warning)}.cc2-bar i.over{background:var(--danger)}
.cc2-note{font-size:.74rem;color:var(--text-3)}
.cc2-text{min-height:220px;font-size:1rem}
.cc2-fold{font-size:.82rem;color:var(--text-2);border-left:3px solid var(--accent);padding:6px 10px;background:var(--surface-2);border-radius:0 8px 8px 0;overflow-wrap:anywhere}
.cc2-fold mark{background:none;color:var(--text-3)}
`;

const mount: ToolMount = (root, ctx) => {
  ensureStyles({ id: 'charcount', css: CSS });
  const saved = persisted<string>('charcount:text', '');
  const ta = textarea({ rows: 9, placeholder: 'Type or paste your post, caption or title here…', value: saved.get() });
  ta.classList.add('cc2-text');
  const stats = statGrid();
  const list = h('div', { class: 'cc2-list' });
  const sms = h('div');
  const folds = h('div', { class: 'tk-col' });

  function update() {
    const t = ta.value;
    saved.set(t.length < 20000 ? t : '');
    const tags = findHashtags(t);
    stats.update([
      { label: 'Characters', value: fmt([...t].length), big: true },
      { label: 'Words', value: fmt(countWords(t)) },
      { label: 'Graphemes', value: fmt(graphemes(t).length), hint: 'what you see as characters' },
      { label: 'Lines', value: fmt(t ? t.split('\n').length : 0) },
      { label: 'Emoji', value: fmt(countEmoji(t)) },
      { label: 'Hashtags', value: fmt(tags.length) },
      { label: 'Mentions', value: fmt(findMentions(t).length) },
      { label: 'Links', value: fmt(findUrls(t).length) },
    ]);
    setChildren(
      list,
      LIMITS.map((l) => {
        const rule = l.id === 'mastodon' ? 'mastodon' : l.count;
        const n = measure(t, rule);
        const ratio = n / l.limit;
        const over = n > l.limit;
        const cls = over ? 'over' : ratio > 0.9 ? 'warn' : '';
        const notes: string[] = [];
        if (l.note) notes.push(l.note);
        if (l.hashtags && tags.length > l.hashtags) notes.push(`⚠ ${tags.length} hashtags: the limit is ${l.hashtags}.`);
        return h(
          'div',
          { class: 'cc2-row' + (over ? ' over' : '') },
          h('div', { class: 'cc2-top' }, h('b', null, l.name), h('span', { class: 'cc2-num' }, fmt(n), h('small', null, ` / ${fmt(l.limit)}`))),
          h('div', { class: 'cc2-bar' }, h('i', { class: cls, style: { width: Math.min(100, ratio * 100) + '%' } })),
          h('div', { class: 'cc2-note' }, over ? `${fmt(n - l.limit)} over the limit` : `${fmt(l.limit - n)} left`, notes.length ? ' · ' + notes.join(' ') : ''),
        );
      }),
    );
    const s = smsInfo(t);
    const bad = s.encoding.startsWith('Unicode') ? nonGsmChars(t).slice(0, 12) : [];
    setChildren(
      sms,
      statGrid([
        { label: 'SMS encoding', value: s.encoding },
        { label: 'Segments', value: String(s.parts), hint: s.parts > 1 ? `${s.per} characters per segment` : `up to ${s.per} in one message` },
        { label: 'Left in segment', value: String(s.remaining) },
      ]),
      bad.length ? h('div', { class: 'cc2-note', style: 'margin-top:8px' }, `Characters that force Unicode: ${bad.join(' ')}`) : null,
    );
    const foldFor = (name: string, n: number) => {
      const chars = [...t];
      if (chars.length <= n) return null;
      return h('div', { class: 'cc2-fold' }, h('b', null, `${name} shows about ${n} characters before “more”: `), chars.slice(0, n).join(''), h('mark', null, '… more'));
    };
    setChildren(folds, [foldFor('Instagram', 125), foldFor('LinkedIn', 210), foldFor('Facebook', 477)].filter(Boolean) as HTMLElement[]);
    folds.parentElement!.hidden = !folds.childElementCount;
  }
  const run = debounce(update, 60);
  ta.addEventListener('input', run);
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((x) => ((ta.value = x), update()));
  const foldPanel = panel('What people see before “more”', folds);
  root.append(
    stack(
      panel(
        {
          title: 'Your text',
          actions: [
            button('Sample', { size: 'sm', variant: 'ghost', onClick: () => ((ta.value = 'Just shipped a new feature 🚀 Read the full story at example.com/blog/launch\n\nWhat do you think? #buildinpublic #webdev'), update()) }),
            button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => ((ta.value = ''), update(), ta.focus()) }),
          ],
        },
        ta,
        h('div', { style: 'margin-top:12px' }, stats),
      ),
      panel('Platform limits', list),
      foldPanel,
      panel('SMS / text message', sms),
    ),
  );
  update();
};

export default mount;
