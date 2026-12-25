/**
 * Shows a running tool in another language. The tools are written in English; this swaps the
 * strings they put on the page using the dictionary embedded in the page.
 */
export function translateInside(root: HTMLElement, dict: Record<string, string>) {
  const num = /\d+(?:[.,]\d+)*/g;
  const loose = new Map<string, string>();
  for (const [k, v] of Object.entries(dict)) loose.set(k.trim(), v);
  const done = new WeakMap<Node, string>();

  // Keys with {x}: the changing part (a file name, a typed word) is carried over untouched.
  const patterns = Object.entries(dict)
    .filter(([k]) => k.includes('{x}'))
    .map(([k, v]) => [new RegExp('^' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{x\\\}/g, '(.+?)').replace(/#/g, '(\\d+(?:[.,]\\d+)*)') + '$'), v] as const);
  const byPattern = (t: string): string | null => {
    for (const [re, v] of patterns) {
      const m = re.exec(t);
      if (!m) continue;
      let i = 1;
      return v.replace(/\{x\}|#/g, () => m[i++] ?? '');
    }
    // "photo.jpg: Could not read this file"
    const named = /^([^:]+\.\w{2,5}): (.+)$/s.exec(t);
    const rest = named && look(named[2]);
    return rest ? `${named![1]}: ${rest}` : null;
  };

  function look(text: string): string | null {
    const t = text.trim();
    if (!t || !/[A-Za-z]/.test(t)) return null;
    let out = loose.get(t);
    if (out === undefined) {
      const nums = t.match(num);
      const shape = nums ? loose.get(t.replace(num, '#')) : undefined;
      if (shape !== undefined) {
        let i = 0;
        out = shape.replace(/#/g, () => nums![i++] ?? '');
      } else out = byPattern(t) ?? undefined;
      if (out === undefined) return null;
    }
    return text.replace(t, () => out!);
  }
  const skip = (el: Element | null) => !!el?.closest('textarea, script, style, [contenteditable], [data-no-translate], pre, code');

  function text(node: Text) {
    if (done.get(node) === node.data || skip(node.parentElement)) return;
    const out = look(node.data);
    if (out !== null) node.data = out;
    done.set(node, node.data);
  }
  function attrs(el: Element) {
    for (const a of ['placeholder', 'title', 'aria-label', 'label', 'alt']) {
      const v = el.getAttribute(a);
      const out = v && look(v);
      if (out && out !== v) el.setAttribute(a, out);
    }
  }
  function walk(node: Node) {
    if (node.nodeType === 3) return text(node as Text);
    if (node.nodeType !== 1) return;
    attrs(node as Element);
    for (const c of [...node.childNodes]) walk(c);
  }
  const watch = (el: Node) => {
    walk(el);
    new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === 'characterData') text(m.target as Text);
        else if (m.type === 'attributes') attrs(m.target as Element);
        else m.addedNodes.forEach(walk);
      }
    }).observe(el, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] });
  };
  watch(root);
  // Browser question boxes.
  const ask = window.confirm.bind(window);
  window.confirm = (m) => ask((m && look(String(m))) || m);
  // Messages and dialogs are added to <body>.
  new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && !(n as Element).closest('.palette-backdrop') && watch(n)))).observe(document.body, { childList: true });
}
