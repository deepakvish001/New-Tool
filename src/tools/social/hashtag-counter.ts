import type { ToolMount } from '../types';
import { h, panel, stack, setChildren, textarea, statGrid, badge, copyButton, grid2, debounce, readText } from '../../lib/ui';
import { ensureStyles } from '../design/_css';
import { findHashtags, HASHTAG_RE } from './_text';

const CHECKS: { name: string; max: number; kind: 'limit' | 'advice'; note: string }[] = [
  { name: 'Instagram', max: 30, kind: 'limit', note: 'Hard limit of 30 per post; 3–5 relevant tags tend to work best.' },
  { name: 'YouTube', max: 15, kind: 'limit', note: 'With more than 15, YouTube ignores all hashtags in the description.' },
  { name: 'Pinterest', max: 20, kind: 'limit', note: 'Up to 20 per pin.' },
  { name: 'TikTok', max: 8, kind: 'advice', note: 'No fixed limit beyond the caption length; 3–8 is typical.' },
  { name: 'LinkedIn', max: 5, kind: 'advice', note: 'Around 3–5 hashtags is recommended.' },
  { name: 'Facebook', max: 3, kind: 'advice', note: '1–3 hashtags usually perform best.' },
  { name: 'X (Twitter)', max: 2, kind: 'advice', note: '1–2 hashtags; more can look spammy.' },
  { name: 'Threads', max: 1, kind: 'limit', note: 'Threads turns only one tag per post into a topic.' },
];

const SAMPLE = `Weekend in Lisbon 🇵🇹 #travel #Lisbon #portugal #Travel #foodie #streetphotography #wanderlust #travelgram #lisbon #europe #citybreak #TravelGram`;

const mount: ToolMount = (root, ctx) => {
  ensureStyles({
    id: 'tagcount',
    css: `.hc-tags{display:flex;flex-wrap:wrap;gap:6px}
.hc-tag{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:99px;background:var(--surface-2);border:1px solid var(--border);font-size:.85rem;font-weight:600}
.hc-tag.dup{background:var(--warning-soft);border-color:color-mix(in srgb,var(--warning) 40%,transparent)}
.hc-tag small{font-weight:700;color:var(--text-3)}
.hc-checks{display:flex;flex-direction:column;gap:6px}
.hc-check{display:grid;grid-template-columns:110px 80px 1fr;gap:10px;align-items:center;padding:8px 10px;border:1px solid var(--border);border-radius:10px;font-size:.84rem}
.hc-check span{color:var(--text-3);font-size:.78rem}
@media (max-width:600px){.hc-check{grid-template-columns:1fr 80px}.hc-check span{grid-column:1/-1}}`,
  });
  const ta = textarea({ rows: 7, value: SAMPLE, placeholder: 'Paste a caption or a list of hashtags' });
  const stats = statGrid();
  const tagsEl = h('div', { class: 'hc-tags' });
  const checks = h('div', { class: 'hc-checks' });
  const uniqueOut = textarea({ rows: 4, readonly: true });
  const cleanOut = textarea({ rows: 6, readonly: true });

  function update() {
    const t = ta.value;
    const all = findHashtags(t);
    const groups = new Map<string, { tag: string; n: number }>();
    for (const tag of all) {
      const k = tag.toLowerCase();
      const g = groups.get(k);
      if (g) g.n++;
      else groups.set(k, { tag, n: 1 });
    }
    const unique = [...groups.values()];
    const dups = unique.filter((u) => u.n > 1);
    stats.update([
      { label: 'Hashtags', value: String(all.length), big: true },
      { label: 'Unique', value: String(unique.length) },
      { label: 'Duplicates', value: String(all.length - unique.length), hint: dups.length ? `${dups.length} tag${dups.length > 1 ? 's' : ''} repeated` : 'none' },
      { label: 'Characters used by tags', value: String(all.reduce((s, x) => s + x.length + 1, 0)) },
    ]);
    setChildren(
      tagsEl,
      unique.length ? unique.map((u) => h('span', { class: 'hc-tag' + (u.n > 1 ? ' dup' : '') }, '#' + u.tag, u.n > 1 ? h('small', null, `×${u.n}`) : null)) : h('div', { class: 'tk-hint' }, 'No hashtags found.'),
    );
    setChildren(
      checks,
      CHECKS.map((c) => {
        const over = unique.length > c.max;
        return h('div', { class: 'hc-check' }, h('b', null, c.name), badge(over ? (c.kind === 'limit' ? 'Too many' : 'A lot') : 'OK', over ? (c.kind === 'limit' ? 'bad' : 'warn') : 'ok'), h('span', null, `${unique.length}/${c.max} · ${c.note}`));
      }),
    );
    uniqueOut.value = unique.map((u) => '#' + u.tag).join(' ');
    // Text with repeated hashtags removed (keeps the first occurrence).
    const seen = new Set<string>();
    cleanOut.value = t
      .replace(HASHTAG_RE, (m, pre, tag) => {
        const k = String(tag).toLowerCase();
        if (seen.has(k)) return pre;
        seen.add(k);
        return m;
      })
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/[ \t]+$/gm, '');
  }
  ta.addEventListener('input', debounce(update, 80));
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((x) => ((ta.value = x), update()));
  root.append(
    stack(
      panel('Your caption or hashtags', ta, h('div', { style: 'margin-top:12px' }, stats)),
      grid2(panel('Hashtags found', tagsEl, h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Highlighted tags appear more than once (matching ignores upper/lower case).')), panel('Platform check', checks)),
      grid2(panel({ title: 'Unique hashtags', actions: [copyButton(() => uniqueOut.value)] }, uniqueOut), panel({ title: 'Caption without duplicates', actions: [copyButton(() => cleanOut.value)] }, cleanOut)),
    ),
  );
  update();
};

export default mount;
