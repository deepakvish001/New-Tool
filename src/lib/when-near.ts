/** Starts a part of a page only when the reader comes near it, so opening the page stays light. */
export function whenNear(selector: string, start: (box: HTMLElement) => void) {
  const parts = new Map<Element, HTMLElement[]>();
  const io = new IntersectionObserver(
    (list) =>
      list.forEach((x) => {
        if (!x.isIntersecting) return;
        io.unobserve(x.target);
        parts.get(x.target)!.forEach(start);
      }),
    { rootMargin: '500px' },
  );
  document.querySelectorAll<HTMLElement>(selector).forEach((box) => {
    // Inside a section that is not drawn yet a part has no place of its own, so its section is watched.
    const at = box.closest('.cv') ?? box;
    parts.set(at, [...(parts.get(at) ?? []), box]);
    io.observe(at);
  });
}
