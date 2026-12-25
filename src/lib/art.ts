const files = import.meta.glob('../components/art/*.astro');
/** Whether a tool has a picture of its own (src/components/art/<slug>.astro). */
export const hasArt = (slug: string) => `../components/art/${slug}.astro` in files;
