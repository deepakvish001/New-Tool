// Example of a custom tool built from kit primitives.
import type { ToolMount } from '../types';
import { stack, panel, textarea, statGrid, fmt, button, readText, h } from '../../lib/ui';

const mount: ToolMount = (root, ctx) => {
  const ta = textarea({ rows: 14, placeholder: 'Start typing or paste your text here…' });
  const stats = statGrid();
  const top = h('div', { class: 'tk-col' });
  function update() {
    const t = ta.value;
    const words = t.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}\u200c\u200d'’-]*/gu) ?? [];
    const chars = [...t].length;
    const noSpace = [...t.replace(/\s/g, '')].length;
    const sentences = t.split(/[.!?।]+(?:\s|$)/).filter((s) => s.trim()).length;
    const paragraphs = t.split(/\n\s*\n/).filter((s) => s.trim()).length;
    const minutes = words.length / 238;
    const speak = words.length / 130;
    const freq = new Map<string, number>();
    for (const w of words) {
      const k = w.toLowerCase();
      if (k.length > 3) freq.set(k, (freq.get(k) ?? 0) + 1);
    }
    const topWords = [...freq].sort((a, b) => b[1] - a[1]).slice(0, 8);
    const asTime = (m: number) => (m < 1 ? `${Math.max(1, Math.round(m * 60))} sec` : `${fmt(m, 1)} min`);
    stats.update([
      { label: 'Words', value: fmt(words.length), big: true },
      { label: 'Characters', value: fmt(chars) },
      { label: 'Without spaces', value: fmt(noSpace) },
      { label: 'Sentences', value: fmt(sentences) },
      { label: 'Paragraphs', value: fmt(paragraphs) },
      { label: 'Reading time', value: asTime(minutes) },
      { label: 'Speaking time', value: asTime(speak) },
      { label: 'Avg. word length', value: words.length ? fmt(noSpace / words.length, 1) : '0' },
    ]);
    top.replaceChildren(
      ...(topWords.length
        ? [h('div', { class: 'tk-hint' }, 'Top words'), h('div', { class: 'tk-row' }, topWords.map(([w, n]) => h('span', { class: 'tk-badge' }, `${w} · ${n}`)))]
        : []),
    );
  }
  ta.addEventListener('input', update);
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((t) => ((ta.value = t), update()));
  root.append(
    stack(
      panel({ title: 'Your text', actions: [button('Clear', { size: 'sm', variant: 'ghost', icon: 'x', onClick: () => ((ta.value = ''), update()) })] }, ta),
      panel('Statistics', stats, h('div', { style: 'margin-top:12px' }, top)),
    ),
  );
  update();
  ta.focus();
};
export default mount;
