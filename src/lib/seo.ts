import { SITE } from '../site.config';

/** Search engines cut titles at about 60 characters: take the fullest version that still fits with the site name. */
export function pageTitle(name: string, endings: string[]): { title: string; raw: boolean } {
  const brand = ` | ${SITE.name}`;
  for (const e of endings) if ((name + e + brand).length <= 60) return { title: name + e, raw: false };
  return (name + brand).length <= 65 ? { title: name, raw: false } : { title: name, raw: true };
}
/** Meta description: short ones get a true sentence added, long ones are cut at a word. */
export function metaDescription(text: string, extra = ''): string {
  const full = text.length < 100 && extra ? `${text.replace(/\s+$/, '')} ${extra}` : text;
  return full.length <= 160 ? full : text.length <= 160 ? text : text.slice(0, 157).replace(/\s+\S*$/, '') + '…';
}
/** Who runs the site, and the site itself. Every page names both, and its own entries point to them by @id. */
export const siteLd = (site: URL | undefined) => {
  const home = new URL('/', site).toString();
  return [
    { '@type': 'Organization', '@id': `${home}#org`, name: SITE.name, url: home, logo: { '@type': 'ImageObject', url: new URL('/icon-512.png', site).toString(), width: 512, height: 512 } },
    { '@type': 'WebSite', '@id': `${home}#site`, name: SITE.name, url: home, description: SITE.description, inLanguage: ['en', 'hi'], publisher: { '@id': `${home}#org` } },
  ];
};
export const faqLd = (faq: { q: string; a: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});
export const crumbsLd = (site: URL | undefined, items: [name: string, path: string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: new URL(path, site).toString() })),
});
