// The section being read is lit in the list of contents; on a phone the row follows it.
const nav = document.querySelector<HTMLElement>('[data-toc]')!;
const row = nav.querySelector('ul')!;
const links = [...nav.querySelectorAll('a')];
const seen = new IntersectionObserver(
  (list) => {
    const x = list.filter((e) => e.isIntersecting).pop();
    if (!x) return;
    links.forEach((a) => {
      const on = a.hash === '#' + x.target.id;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
      if (on && row.scrollWidth > row.clientWidth) row.scrollTo({ left: a.offsetLeft - 60, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  },
  { rootMargin: '-18% 0px -74%' },
);
document.querySelectorAll('.prose > section[id]').forEach((s) => seen.observe(s));
