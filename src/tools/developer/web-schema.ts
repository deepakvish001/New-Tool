import type { ToolModuleDefault, ToolMount } from '../types';
import type { OptionSpec, OptionValues } from '../../lib/options';
import { attr, genTool, httpUrl, type RowsCfg, type RowValue } from './_web-common';

// ---------------------------------------------------------------------------
// JSON-LD helpers
// ---------------------------------------------------------------------------
/** Drop empty strings, NaN, empty arrays and objects that only hold @type. */
function clean(v: any): any {
  if (Array.isArray(v)) {
    const a = v.map(clean).filter((x) => x !== undefined);
    return a.length ? a : undefined;
  }
  if (v && typeof v === 'object') {
    const out: Record<string, any> = {};
    for (const [k, x] of Object.entries(v)) {
      const c = clean(x);
      if (c !== undefined) out[k] = c;
    }
    return Object.keys(out).some((k) => !k.startsWith('@')) ? out : undefined;
  }
  if (typeof v === 'string') return v.trim() || undefined;
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  return v ?? undefined;
}
export function jsonLd(data: any, wrap: boolean): string {
  const body = clean(data);
  if (!body) throw new Error('Fill in at least one field.');
  const json = JSON.stringify({ '@context': 'https://schema.org', ...body }, null, 2);
  // "<" is escaped so that text such as "</script>" cannot end the script block.
  return wrap ? `<script type="application/ld+json">\n${json.replace(/</g, '\\u003c')}\n</script>` : json;
}
const lines = (s: any) => String(s ?? '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
const url = (s: any, what: string) => (String(s ?? '').trim() ? httpUrl(String(s), what).href : '');
const urls = (s: any, what: string) => lines(s).map((x) => httpUrl(x, what).href);
const withZone = (d: any, z: any) => {
  const s = String(d ?? '').trim();
  if (!s) return '';
  const t = String(z ?? '').trim();
  if (t && !/^(Z|[+-]\d{2}:\d{2})$/.test(t)) throw new Error('The UTC offset should look like +05:30 or -08:00.');
  return s.includes('T') ? `${s.length === 16 ? s + ':00' : s}${t}` : s;
};
const minutes = (x: number) => {
  const n = Math.round(x);
  if (!Number.isFinite(n) || n <= 0) return '';
  const h = Math.floor(n / 60), m = n % 60;
  return `PT${h ? h + 'H' : ''}${m || !h ? m + 'M' : ''}`;
};
const wrapOpt: OptionSpec = { key: 'wrap', label: 'Wrap in a <script> tag', type: 'checkbox', default: true };
const missing = (o: Record<string, any>, req: [string, string][]) => req.filter(([k]) => !String(o[k] ?? '').trim() || (typeof o[k] === 'number' && !Number.isFinite(o[k]))).map(([, l]) => l);

// ---------------------------------------------------------------------------
// Local business (also used by the schema generator)
// ---------------------------------------------------------------------------
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export function parseHours(s: string) {
  return lines(s).map((l) => {
    const m = /^([a-z]{3,9})(?:\s*-\s*([a-z]{3,9}))?\s+(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/i.exec(l);
    if (!m) throw new Error(`Opening hours "${l}" should look like "Mon-Fri 09:00-18:00".`);
    const day = (d: string) => {
      const i = DAYS.findIndex((x) => x.toLowerCase().startsWith(d.toLowerCase().slice(0, 3)));
      if (i < 0) throw new Error(`"${d}" is not a weekday.`);
      return i;
    };
    const a = day(m[1]), b = m[2] ? day(m[2]) : a;
    const list: string[] = [];
    for (let i = a; ; i = (i + 1) % 7) {
      list.push(DAYS[i]);
      if (i === b) break;
    }
    const time = (t: string) => {
      const [hh, mm] = t.split(':').map(Number);
      if (hh > 23 || mm > 59) throw new Error(`"${t}" is not a valid time.`);
      return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    };
    return { '@type': 'OpeningHoursSpecification', dayOfWeek: list.length === 1 ? list[0] : list, opens: time(m[3]), closes: time(m[4]) };
  });
}
const BUSINESS = ['LocalBusiness', 'Restaurant', 'CafeOrCoffeeShop', 'Bakery', 'BarOrPub', 'Hotel', 'Store', 'ClothingStore', 'ElectronicsStore', 'GroceryStore', 'Dentist', 'MedicalClinic', 'Pharmacy', 'BeautySalon', 'HairSalon', 'HealthClub', 'AutoRepair', 'Plumber', 'Electrician', 'RealEstateAgent', 'LegalService', 'AccountingService', 'TravelAgency', 'ProfessionalService'];
const lbFields: OptionSpec[] = [
  { key: 'lb_type', label: 'Business type', type: 'select', options: BUSINESS, default: 'Restaurant' },
  { key: 'lb_name', label: 'Business name', type: 'text', default: 'Blue Lotus Kitchen' },
  { key: 'lb_url', label: 'Website', type: 'text', default: 'https://www.example.com/' },
  { key: 'lb_phone', label: 'Phone (with country code)', type: 'text', default: '+91 98765 43210' },
  { key: 'lb_street', label: 'Street address', type: 'text', default: '12 MG Road' },
  { key: 'lb_city', label: 'City', type: 'text', default: 'Bengaluru' },
  { key: 'lb_region', label: 'State / region', type: 'text', default: 'KA' },
  { key: 'lb_zip', label: 'Postal code', type: 'text', default: '560001' },
  { key: 'lb_country', label: 'Country code', type: 'text', default: 'IN' },
  { key: 'lb_lat', label: 'Latitude', type: 'number', default: 12.9756, min: -90, max: 90 },
  { key: 'lb_lng', label: 'Longitude', type: 'number', default: 77.6066, min: -180, max: 180 },
  { key: 'lb_hours', label: 'Opening hours (one per line)', type: 'textarea', rows: 3, default: 'Mon-Fri 11:00-22:30\nSat-Sun 10:00-23:30' },
  { key: 'lb_price', label: 'Price range', type: 'text', default: '₹₹' },
  { key: 'lb_cuisine', label: 'Cuisine', type: 'text', default: 'South Indian', showIf: (v) => ['Restaurant', 'CafeOrCoffeeShop', 'BarOrPub', 'Bakery'].includes(v.lb_type) && (v.type === undefined || v.type === 'LocalBusiness') },
  { key: 'lb_image', label: 'Image URLs (one per line)', type: 'textarea', rows: 2, default: 'https://www.example.com/photos/front.jpg' },
  { key: 'lb_same', label: 'Social profiles (one per line)', type: 'textarea', rows: 2, default: '' },
];
function buildLocal(o: OptionValues) {
  const lat = o.lb_lat, lng = o.lb_lng;
  if ((Number.isFinite(lat) && Math.abs(lat) > 90) || (Number.isFinite(lng) && Math.abs(lng) > 180)) throw new Error('Latitude must be between -90 and 90 and longitude between -180 and 180.');
  const food = ['Restaurant', 'CafeOrCoffeeShop', 'BarOrPub', 'Bakery'].includes(o.lb_type);
  return {
    '@type': o.lb_type, name: o.lb_name, url: url(o.lb_url, 'Website'), telephone: o.lb_phone, image: urls(o.lb_image, 'Image URL'), priceRange: o.lb_price, servesCuisine: food ? o.lb_cuisine : '',
    address: { '@type': 'PostalAddress', streetAddress: o.lb_street, addressLocality: o.lb_city, addressRegion: o.lb_region, postalCode: o.lb_zip, addressCountry: o.lb_country },
    geo: Number.isFinite(lat) && Number.isFinite(lng) ? { '@type': 'GeoCoordinates', latitude: lat, longitude: lng } : undefined,
    openingHoursSpecification: parseHours(o.lb_hours), sameAs: urls(o.lb_same, 'Profile URL'),
  };
}
const lbWarn = (o: OptionValues) => {
  const m = missing(o, [['lb_name', 'business name'], ['lb_street', 'street address'], ['lb_city', 'city'], ['lb_country', 'country code']]);
  return m.length ? [`Google needs: ${m.join(', ')}.`] : [];
};
const localBusiness = genTool({
  filename: 'local-business.html', outputLabel: 'LocalBusiness JSON-LD', outRows: 28,
  options: [...lbFields, wrapOpt],
  generate: (o) => ({ text: jsonLd(buildLocal(o), o.wrap), filename: o.wrap ? 'local-business.html' : 'local-business.json', warnings: lbWarn(o), info: ['Closing times after midnight are fine: write 18:00-02:00 on the opening day.'] }),
});

// ---------------------------------------------------------------------------
// FAQ and breadcrumb (rows editors)
// ---------------------------------------------------------------------------
const faqRows: RowsCfg = {
  title: 'Questions', addLabel: 'Add question',
  cols: [{ key: 'q', label: 'Question', wide: true }, { key: 'a', label: 'Answer', type: 'textarea' }],
  initial: [
    { q: 'How long does delivery take?', a: 'Orders arrive in 3 to 5 working days.' },
    { q: 'Can I return a product?', a: 'Yes, unused products can be returned within 30 days.' },
  ],
};
const buildFaq = (rows: RowValue[]) => ({
  '@type': 'FAQPage',
  mainEntity: rows.filter((r) => r.q?.trim() && r.a?.trim()).map((r) => ({ '@type': 'Question', name: r.q, acceptedAnswer: { '@type': 'Answer', text: r.a } })),
});
const faq = genTool({
  filename: 'faq-schema.html', outputLabel: 'FAQPage JSON-LD', outRows: 24,
  options: [wrapOpt, { key: 'html', label: 'Also create visible HTML (details / summary)', type: 'checkbox', default: false }],
  rows: faqRows,
  generate: (o, rows) => {
    const data = buildFaq(rows);
    const n = data.mainEntity.length;
    if (!n) throw new Error('Add at least one question with an answer.');
    let text = jsonLd(data, o.wrap);
    if (o.html) text += '\n\n' + rows.filter((r) => r.q?.trim() && r.a?.trim()).map((r) => `<details>\n  <summary>${attr(r.q.trim())}</summary>\n  <p>${attr(r.a.trim()).replace(/\n+/g, '<br>')}</p>\n</details>`).join('\n');
    return {
      text, filename: o.wrap || o.html ? 'faq-schema.html' : 'faq-schema.json', stats: [{ label: 'Questions', value: n }],
      warnings: rows.length > n ? ['Rows without both a question and an answer were left out.'] : [],
      info: ['The same questions and answers must be visible on the page. Google stopped showing FAQ rich results in May 2026, so do not expect extra space in its results. The markup stays valid schema.org data that other systems may read.'],
    };
  },
});
const crumbRows: RowsCfg = {
  title: 'Breadcrumb trail', addLabel: 'Add level',
  cols: [{ key: 'name', label: 'Name' }, { key: 'url', label: 'URL', placeholder: 'https://… (optional for the last level)' }],
  initial: [{ name: 'Home', url: 'https://www.example.com/' }, { name: 'Shoes', url: 'https://www.example.com/shoes/' }, { name: 'Running shoes', url: '' }],
};
const buildCrumbs = (rows: RowValue[]) => {
  const list = rows.filter((r) => r.name?.trim() || r.url?.trim());
  list.forEach((r, i) => {
    if (!r.name?.trim()) throw new Error(`Level ${i + 1} needs a name.`);
    if (!r.url?.trim() && i < list.length - 1) throw new Error(`Level ${i + 1} (${r.name}) needs a URL. Only the last level may skip it.`);
  });
  return { '@type': 'BreadcrumbList', itemListElement: list.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: r.name, item: url(r.url, `URL of level ${i + 1}`) })) };
};
const breadcrumb = genTool({
  filename: 'breadcrumbs.html', outputLabel: 'BreadcrumbList JSON-LD', outRows: 24,
  options: [wrapOpt, { key: 'html', label: 'Also create visible HTML navigation', type: 'checkbox', default: true }],
  rows: crumbRows,
  generate: (o, rows) => {
    const data = buildCrumbs(rows);
    const n = data.itemListElement.length;
    if (!n) throw new Error('Add at least two levels.');
    let text = jsonLd(data, o.wrap);
    if (o.html) text += '\n\n<nav aria-label="Breadcrumb">\n  <ol>\n' + data.itemListElement.map((c, i) => `    <li>${i === n - 1 ? `<span aria-current="page">${attr(c.name.trim())}</span>` : `<a href="${attr(c.item)}">${attr(c.name.trim())}</a>`}</li>`).join('\n') + '\n  </ol>\n</nav>';
    return { text, filename: o.wrap || o.html ? 'breadcrumbs.html' : 'breadcrumbs.json', warnings: n < 2 ? ['Google needs at least two levels to show a breadcrumb.'] : [], stats: [{ label: 'Levels', value: n }] };
  },
});

// ---------------------------------------------------------------------------
// All-in-one schema generator
// ---------------------------------------------------------------------------
type F = OptionSpec extends infer T ? (T extends any ? Omit<T, 'showIf'> : never) : never;
const only = (type: string, fields: F[]): OptionSpec[] => fields.map((f) => ({ ...f, showIf: (v: OptionValues) => v.type === type }) as OptionSpec);
const pairs = (s: any, what: string) => lines(s).map((l) => {
  const i = l.lastIndexOf('|');
  if (i < 0) throw new Error(`${what}: write "name | URL" on each line.`);
  return { name: l.slice(0, i).trim(), url: l.slice(i + 1).trim() };
});
const AVAIL = ['InStock', 'OutOfStock', 'PreOrder', 'BackOrder', 'Discontinued', 'LimitedAvailability'];
const schemaFields: OptionSpec[] = [
  { key: 'type', label: 'Schema type', type: 'select', default: 'Article', options: [{ value: 'Article', label: 'Article / blog post' }, { value: 'Product', label: 'Product' }, { value: 'FAQ', label: 'FAQ page' }, { value: 'LocalBusiness', label: 'Local business' }, { value: 'Event', label: 'Event' }, { value: 'Recipe', label: 'Recipe' }, { value: 'Breadcrumb', label: 'Breadcrumb' }, { value: 'Organization', label: 'Organization' }] },
  ...only('Article', [
    { key: 'a_type', label: 'Article type', type: 'select', options: ['Article', 'BlogPosting', 'NewsArticle', 'TechArticle'], default: 'BlogPosting' },
    { key: 'a_head', label: 'Headline', type: 'text', default: '10 ways to speed up your website' },
    { key: 'a_desc', label: 'Description', type: 'textarea', rows: 2, default: 'Practical steps to make pages load faster.' },
    { key: 'a_url', label: 'Page URL', type: 'text', default: 'https://www.example.com/blog/speed/' },
    { key: 'a_img', label: 'Image URLs (one per line)', type: 'textarea', rows: 2, default: 'https://www.example.com/speed.jpg' },
    { key: 'a_author', label: 'Author', type: 'text', default: 'Asha Rao' },
    { key: 'a_aurl', label: 'Author page', type: 'text', default: 'https://www.example.com/authors/asha/' },
    { key: 'a_pub', label: 'Publisher', type: 'text', default: 'Example Media' },
    { key: 'a_logo', label: 'Publisher logo URL', type: 'text', default: 'https://www.example.com/logo.png' },
    { key: 'a_date', label: 'Published', type: 'date', default: '2026-01-15' },
    { key: 'a_mod', label: 'Last updated', type: 'date', default: '' },
  ]),
  ...only('Product', [
    { key: 'p_name', label: 'Product name', type: 'text', default: 'Trail Runner 3' },
    { key: 'p_desc', label: 'Description', type: 'textarea', rows: 2, default: 'Lightweight running shoe with extra grip.' },
    { key: 'p_img', label: 'Image URLs (one per line)', type: 'textarea', rows: 2, default: 'https://www.example.com/trail-runner.jpg' },
    { key: 'p_brand', label: 'Brand', type: 'text', default: 'Example' },
    { key: 'p_sku', label: 'SKU', type: 'text', default: 'TR3-42' },
    { key: 'p_gtin', label: 'GTIN / EAN / UPC', type: 'text' },
    { key: 'p_url', label: 'Product page', type: 'text', default: 'https://www.example.com/trail-runner-3/' },
    { key: 'p_price', label: 'Price', type: 'number', default: 79.99, min: 0 },
    { key: 'p_cur', label: 'Currency code', type: 'text', default: 'USD' },
    { key: 'p_avail', label: 'Availability', type: 'select', options: AVAIL, default: 'InStock' },
    { key: 'p_until', label: 'Price valid until', type: 'date' },
    { key: 'p_rate', label: 'Average rating (1–5)', type: 'number', min: 1, max: 5, default: 4.6 },
    { key: 'p_count', label: 'Number of ratings', type: 'number', min: 1, default: 128 },
  ]),
  ...only('FAQ', [{ key: 'f_list', label: 'Questions: first line question, next lines answer, blank line between', type: 'textarea', rows: 8, default: 'How long does delivery take?\n3 to 5 working days.\n\nCan I return a product?\nYes, within 30 days.' }]),
  ...lbFields.map((f): OptionSpec => ({ ...f, showIf: (v: OptionValues) => v.type === 'LocalBusiness' && (!f.showIf || f.showIf(v)) }) as OptionSpec),
  ...only('Event', [
    { key: 'e_name', label: 'Event name', type: 'text', default: 'Web Dev Meetup' },
    { key: 'e_desc', label: 'Description', type: 'textarea', rows: 2, default: 'An evening of short talks about web performance.' },
    { key: 'e_start', label: 'Starts', type: 'datetime-local', default: '2027-03-12T18:00' },
    { key: 'e_end', label: 'Ends', type: 'datetime-local', default: '2027-03-12T21:00' },
    { key: 'e_zone', label: 'UTC offset', type: 'text', default: '+05:30' },
    { key: 'e_mode', label: 'Attendance', type: 'select', options: [{ value: 'Offline', label: 'In person' }, { value: 'Online', label: 'Online' }, { value: 'Mixed', label: 'Both' }], default: 'Offline' },
    { key: 'e_status', label: 'Status', type: 'select', options: ['EventScheduled', 'EventRescheduled', 'EventPostponed', 'EventCancelled', 'EventMovedOnline'], default: 'EventScheduled' },
    { key: 'e_place', label: 'Venue name', type: 'text', default: 'Town Hall' },
    { key: 'e_addr', label: 'Venue address', type: 'text', default: '1 Station Road, Mumbai 400001, India' },
    { key: 'e_link', label: 'Online event link', type: 'text', default: '' },
    { key: 'e_img', label: 'Image URLs (one per line)', type: 'textarea', rows: 2, default: 'https://www.example.com/meetup.jpg' },
    { key: 'e_org', label: 'Organizer', type: 'text', default: 'Example Community' },
    { key: 'e_perf', label: 'Performer or speaker', type: 'text', default: '' },
    { key: 'e_price', label: 'Ticket price (0 = free)', type: 'number', min: 0, default: 0 },
    { key: 'e_cur', label: 'Currency code', type: 'text', default: 'INR' },
    { key: 'e_turl', label: 'Ticket page', type: 'text', default: 'https://www.example.com/meetup/' },
  ]),
  ...only('Recipe', [
    { key: 'r_name', label: 'Recipe name', type: 'text', default: 'Masala chai' },
    { key: 'r_desc', label: 'Description', type: 'textarea', rows: 2, default: 'Strong spiced tea with milk.' },
    { key: 'r_img', label: 'Image URLs (one per line)', type: 'textarea', rows: 2, default: 'https://www.example.com/chai.jpg' },
    { key: 'r_author', label: 'Author', type: 'text', default: 'Asha Rao' },
    { key: 'r_date', label: 'Published', type: 'date', default: '2026-02-01' },
    { key: 'r_prep', label: 'Preparation (minutes)', type: 'number', min: 0, default: 5 },
    { key: 'r_cook', label: 'Cooking (minutes)', type: 'number', min: 0, default: 10 },
    { key: 'r_yield', label: 'Servings', type: 'text', default: '2 cups' },
    { key: 'r_cat', label: 'Category', type: 'text', default: 'Drink' },
    { key: 'r_cui', label: 'Cuisine', type: 'text', default: 'Indian' },
    { key: 'r_cal', label: 'Calories per serving', type: 'number', min: 0, default: 120 },
    { key: 'r_ing', label: 'Ingredients (one per line)', type: 'textarea', rows: 5, default: '1 cup water\n1 cup milk\n2 tsp black tea\n1 cm ginger, crushed\n2 tsp sugar' },
    { key: 'r_step', label: 'Steps (one per line)', type: 'textarea', rows: 4, default: 'Boil the water with ginger.\nAdd tea and simmer for 2 minutes.\nAdd milk and sugar, bring to a boil and strain.' },
  ]),
  ...only('Breadcrumb', [{ key: 'b_list', label: 'One level per line: name | URL', type: 'textarea', rows: 5, default: 'Home | https://www.example.com/\nShoes | https://www.example.com/shoes/\nRunning shoes | https://www.example.com/shoes/running/' }]),
  ...only('Organization', [
    { key: 'o_type', label: 'Type', type: 'select', options: ['Organization', 'Corporation', 'NGO', 'EducationalOrganization', 'OnlineStore', 'OnlineBusiness'], default: 'Organization' },
    { key: 'o_name', label: 'Name', type: 'text', default: 'Example Inc.' },
    { key: 'o_legal', label: 'Legal name', type: 'text', default: '' },
    { key: 'o_url', label: 'Website', type: 'text', default: 'https://www.example.com/' },
    { key: 'o_logo', label: 'Logo URL', type: 'text', default: 'https://www.example.com/logo.png' },
    { key: 'o_desc', label: 'Description', type: 'textarea', rows: 2, default: '' },
    { key: 'o_mail', label: 'Email', type: 'text', default: 'hello@example.com' },
    { key: 'o_tel', label: 'Phone', type: 'text', default: '+1-555-010-0199' },
    { key: 'o_found', label: 'Founded', type: 'date', default: '' },
    { key: 'o_same', label: 'Profiles (one per line)', type: 'textarea', rows: 3, default: 'https://www.linkedin.com/company/example\nhttps://github.com/example' },
  ]),
  wrapOpt,
];
const currency = (s: any) => {
  const c = String(s ?? '').trim().toUpperCase();
  if (c && !/^[A-Z]{3}$/.test(c)) throw new Error('Use a three-letter currency code such as USD, EUR or INR.');
  return c;
};
const BUILD: Record<string, (o: OptionValues) => { data: any; warnings?: string[] }> = {
  Article: (o) => {
    const m = missing(o, [['a_head', 'headline'], ['a_img', 'image'], ['a_author', 'author'], ['a_date', 'published date']]);
    return {
      data: {
        '@type': o.a_type, headline: o.a_head, description: o.a_desc, image: urls(o.a_img, 'Image URL'), mainEntityOfPage: url(o.a_url, 'Page URL'),
        author: { '@type': 'Person', name: o.a_author, url: url(o.a_aurl, 'Author page') },
        publisher: { '@type': 'Organization', name: o.a_pub, logo: { '@type': 'ImageObject', url: url(o.a_logo, 'Logo URL') } },
        datePublished: o.a_date, dateModified: o.a_mod || o.a_date,
      },
      warnings: [...(m.length ? [`Recommended by Google: ${m.join(', ')}.`] : []), ...(o.a_mod && o.a_date && o.a_mod < o.a_date ? ['The update date is before the published date.'] : []), ...(String(o.a_head).length > 110 ? ['Long headlines may be cut off. Keep it under about 110 characters.'] : [])],
    };
  },
  Product: (o) => {
    const w: string[] = [];
    if (!String(o.p_name).trim()) w.push('The product name is required.');
    const rated = Number.isFinite(o.p_rate) && Number.isFinite(o.p_count);
    if (rated && (o.p_rate < 1 || o.p_rate > 5)) throw new Error('The average rating must be between 1 and 5.');
    if (!Number.isFinite(o.p_price) && !rated) w.push('Google needs an offer (price) or ratings to show a product result.');
    const cur = currency(o.p_cur);
    if (Number.isFinite(o.p_price) && !cur) w.push('A price needs a currency code.');
    if (rated) w.push('Only mark up ratings that visitors can see on the page.');
    const gtin = String(o.p_gtin ?? '').replace(/\D/g, '');
    if (gtin) {
      const sum = [...gtin.slice(0, -1)].reverse().reduce((n, d, i) => n + Number(d) * (i % 2 ? 1 : 3), 0);
      if (![8, 12, 13, 14].includes(gtin.length) || (10 - (sum % 10)) % 10 !== Number(gtin.at(-1))) w.push('The GTIN has a wrong length or check digit.');
    }
    return {
      data: {
        '@type': 'Product', name: o.p_name, description: o.p_desc, image: urls(o.p_img, 'Image URL'), sku: o.p_sku, gtin, brand: { '@type': 'Brand', name: o.p_brand },
        aggregateRating: rated ? { '@type': 'AggregateRating', ratingValue: o.p_rate, ratingCount: Math.round(o.p_count) } : undefined,
        offers: Number.isFinite(o.p_price) ? { '@type': 'Offer', url: url(o.p_url, 'Product page'), price: o.p_price, priceCurrency: cur, priceValidUntil: o.p_until, availability: `https://schema.org/${o.p_avail}` } : undefined,
      },
      warnings: w,
    };
  },
  FAQ: (o) => {
    const rows = String(o.f_list).split(/\n\s*\n/).map((b) => lines(b)).filter((b) => b.length).map((b) => {
      if (b.length < 2) throw new Error(`"${b[0]}" has no answer. Put the answer on the next line.`);
      return { q: b[0], a: b.slice(1).join('\n') };
    });
    return { data: buildFaq(rows) };
  },
  LocalBusiness: (o) => ({ data: buildLocal(o), warnings: lbWarn(o) }),
  Event: (o) => {
    const w: string[] = [];
    const m = missing(o, [['e_name', 'name'], ['e_start', 'start date']]);
    if (m.length) w.push(`Required by Google: ${m.join(', ')}.`);
    const place = { '@type': 'Place', name: o.e_place, address: o.e_addr };
    const virtual = { '@type': 'VirtualLocation', url: url(o.e_link, 'Online link') };
    if (o.e_mode !== 'Online' && !String(o.e_addr).trim()) w.push('In-person events need a venue address.');
    if (o.e_mode !== 'Offline' && !virtual.url) w.push('Online events need a link.');
    if (o.e_start && o.e_end && o.e_end < o.e_start) throw new Error('The event ends before it starts.');
    return {
      data: {
        '@type': 'Event', name: o.e_name, description: o.e_desc, image: urls(o.e_img, 'Image URL'), startDate: withZone(o.e_start, o.e_zone), endDate: withZone(o.e_end, o.e_zone),
        eventStatus: `https://schema.org/${o.e_status}`, eventAttendanceMode: `https://schema.org/${o.e_mode}EventAttendanceMode`,
        location: o.e_mode === 'Offline' ? place : o.e_mode === 'Online' ? virtual : [place, virtual],
        organizer: { '@type': 'Organization', name: o.e_org }, performer: o.e_perf ? { '@type': 'Person', name: o.e_perf } : undefined,
        offers: Number.isFinite(o.e_price) ? { '@type': 'Offer', price: o.e_price, priceCurrency: currency(o.e_cur), url: url(o.e_turl, 'Ticket page'), availability: 'https://schema.org/InStock' } : undefined,
      },
      warnings: w,
    };
  },
  Recipe: (o) => {
    const m = missing(o, [['r_name', 'name'], ['r_img', 'image']]);
    const prep = Number.isFinite(o.r_prep) ? o.r_prep : 0, cook = Number.isFinite(o.r_cook) ? o.r_cook : 0;
    return {
      data: {
        '@type': 'Recipe', name: o.r_name, description: o.r_desc, image: urls(o.r_img, 'Image URL'), author: { '@type': 'Person', name: o.r_author }, datePublished: o.r_date,
        prepTime: minutes(prep), cookTime: minutes(cook), totalTime: minutes(prep + cook), recipeYield: o.r_yield, recipeCategory: o.r_cat, recipeCuisine: o.r_cui,
        nutrition: Number.isFinite(o.r_cal) ? { '@type': 'NutritionInformation', calories: `${o.r_cal} calories` } : undefined,
        recipeIngredient: lines(o.r_ing), recipeInstructions: lines(o.r_step).map((text) => ({ '@type': 'HowToStep', text })),
      },
      warnings: m.length ? [`Required by Google: ${m.join(', ')}.`] : [],
    };
  },
  Breadcrumb: (o) => ({ data: buildCrumbs(lines(o.b_list).map((l, i, all) => (i === all.length - 1 && !l.includes('|') ? { name: l, url: '' } : pairs(l, 'Breadcrumb')[0]))) }),
  Organization: (o) => ({
    data: { '@type': o.o_type, name: o.o_name, legalName: o.o_legal, url: url(o.o_url, 'Website'), logo: url(o.o_logo, 'Logo URL'), description: o.o_desc, email: o.o_mail, telephone: o.o_tel, foundingDate: o.o_found, sameAs: urls(o.o_same, 'Profile URL') },
    warnings: missing(o, [['o_name', 'name'], ['o_url', 'website']]).map((x) => `Add the ${x}.`),
  }),
};
const schema = genTool({
  filename: 'schema.html', outputLabel: 'JSON-LD', outRows: 30, options: schemaFields,
  generate: (o) => {
    const { data, warnings } = BUILD[o.type](o);
    return { text: jsonLd(data, o.wrap), filename: `${String(o.type).toLowerCase()}-schema.${o.wrap ? 'html' : 'json'}`, warnings, info: ['Paste it anywhere in the <head> or <body>.', o.type === 'FAQ' ? 'Google stopped showing FAQ rich results in May 2026. Check the syntax at validator.schema.org.' : 'Check the live page with Google’s Rich Results Test, or any type at validator.schema.org.'] };
  },
});

// ---------------------------------------------------------------------------
// hreflang
// ---------------------------------------------------------------------------
const NOT_COUNTRY = ['EU', 'UN', 'EZ'];
function checkLang(code: string): { code: string; name: string; warn?: string } {
  const c = code.trim().replace(/_/g, '-');
  if (/^x-default$/i.test(c)) return { code: 'x-default', name: 'Default for everyone else' };
  const m = /^([a-z]{2})(?:-([a-z]{4}))?(?:-([a-z]{2}))?$/i.exec(c);
  if (!m) throw new Error(`"${code}" is not a valid hreflang code. Use a language (en), language-region (en-GB) or x-default.`);
  const names = (type: 'language' | 'region') => new Intl.DisplayNames(['en'], { type, fallback: 'none' });
  const lang = m[1].toLowerCase();
  let region = m[3]?.toUpperCase();
  const langName = names('language').of(lang);
  if (!langName) throw new Error(`"${m[1]}" is not a known language code.`);
  let regionName = '';
  let warn: string | undefined;
  if (region) {
    if (region === 'UK') {
      region = 'GB';
      warn = `Changed ${lang}-UK to ${lang}-GB: the country code of the United Kingdom is GB.`;
    }
    if (region === 'LA' && lang === 'es') warn = 'LA is the code of Laos, not Latin America. Use es for all Spanish speakers, or one line per country such as es-MX.';
    if (NOT_COUNTRY.includes(region)) warn = `${region} is not a country. hreflang only supports countries, not wider regions.`;
    else {
      regionName = names('region').of(region) ?? '';
      if (!regionName) throw new Error(`"${region}" is not a known country code.`);
    }
  }
  const script = m[2] ? m[2][0].toUpperCase() + m[2].slice(1).toLowerCase() : '';
  return { code: [lang, script, region].filter(Boolean).join('-'), name: langName + (regionName ? ` (${regionName})` : ''), warn };
}
const hreflang = genTool({
  filename: 'hreflang.html', outputLabel: 'hreflang tags', outRows: 14,
  options: [{ key: 'format', label: 'Output', type: 'segmented', options: [{ value: 'html', label: 'HTML' }, { value: 'http', label: 'HTTP header' }, { value: 'xml', label: 'Sitemap' }], default: 'html' }],
  rows: {
    title: 'Language versions', addLabel: 'Add version', cols: [{ key: 'lang', label: 'Code', placeholder: 'en-GB' }, { key: 'url', label: 'URL', placeholder: 'https://…' }],
    initial: [{ lang: 'en', url: 'https://www.example.com/' }, { lang: 'en-GB', url: 'https://www.example.com/uk/' }, { lang: 'hi-IN', url: 'https://www.example.com/hi/' }, { lang: 'x-default', url: 'https://www.example.com/' }],
  },
  generate: (o, rows) => {
    const list = rows.filter((r) => r.lang?.trim() || r.url?.trim()).map((r) => ({ ...checkLang(r.lang || ''), url: httpUrl(r.url || '', `URL for ${r.lang}`).href }));
    if (!list.length) throw new Error('Add at least one language version.');
    const warnings = list.flatMap((l) => (l.warn ? [l.warn] : []));
    const codes = list.map((l) => l.code);
    const dup = codes.find((c, i) => codes.indexOf(c) !== i);
    if (dup) warnings.push(`${dup} appears more than once. Each code may point to only one URL.`);
    if (!codes.includes('x-default')) warnings.push('Add an x-default row for visitors whose language is not listed.');
    let text: string;
    if (o.format === 'html') text = list.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${attr(l.url)}">`).join('\n');
    else if (o.format === 'http') text = 'Link: ' + list.map((l) => `<${l.url}>; rel="alternate"; hreflang="${l.code}"`).join(', ');
    else {
      const alt = list.map((l) => `    <xhtml:link rel="alternate" hreflang="${l.code}" href="${attr(l.url)}"/>`).join('\n');
      text = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${[...new Set(list.map((l) => l.url))].map((u) => `  <url>\n    <loc>${attr(u)}</loc>\n${alt}\n  </url>`).join('\n')}\n</urlset>`;
    }
    return { text, filename: { html: 'hreflang.html', http: 'link-header.txt', xml: 'sitemap-hreflang.xml' }[o.format as string], warnings, info: [`Languages: ${list.map((l) => `${l.code} = ${l.name}`).join(', ')}.`, 'Put the complete set on every listed page, including the line that points to the page itself.'] };
  },
});

// ---------------------------------------------------------------------------
// Canonical
// ---------------------------------------------------------------------------
const TRACK = /^(utm_\w+|gclid|gbraid|wbraid|dclid|fbclid|msclkid|yclid|ttclid|twclid|igshid|igsh|mc_cid|mc_eid|_ga|_gl|ref_src|si|srsltid)$/i;
const canonical = genTool({
  filename: 'canonical.html', outputLabel: 'Canonical tags', outRows: 10,
  options: [
    { key: 'urls', label: 'Page addresses (one per line)', type: 'textarea', rows: 5, mono: true, default: 'http://WWW.Example.com/shoes?utm_source=mail&color=red#reviews' },
    { key: 'format', label: 'Output', type: 'segmented', options: [{ value: 'html', label: 'HTML tag' }, { value: 'http', label: 'HTTP header' }], default: 'html' },
    { key: 'https', label: 'Use https://', type: 'checkbox', default: true },
    { key: 'www', label: 'www', type: 'select', options: [{ value: '', label: 'Keep' }, { value: 'add', label: 'Always www' }, { value: 'strip', label: 'Never www' }], default: '' },
    { key: 'query', label: 'Query string', type: 'select', options: [{ value: 'track', label: 'Remove tracking parameters' }, { value: 'all', label: 'Remove everything' }, { value: 'keep', label: 'Keep' }], default: 'track' },
    { key: 'slash', label: 'Trailing slash', type: 'select', options: [{ value: '', label: 'Keep' }, { value: 'add', label: 'Add' }, { value: 'strip', label: 'Remove' }], default: '' },
  ],
  generate: (o) => {
    const src = lines(o.urls);
    if (!src.length) throw new Error('Enter a page address.');
    const out = src.map((s) => {
      const u = httpUrl(s, `"${s}"`);
      if (o.https) u.protocol = 'https:';
      if (o.www === 'add' && !u.hostname.startsWith('www.')) u.hostname = 'www.' + u.hostname;
      if (o.www === 'strip') u.hostname = u.hostname.replace(/^www\./, '');
      if (o.query === 'all') u.search = '';
      if (o.query === 'track' && [...u.searchParams.keys()].some((k) => TRACK.test(k))) for (const k of [...u.searchParams.keys()]) if (TRACK.test(k)) u.searchParams.delete(k);
      if (o.slash === 'add' && !/\/$|\.[a-z0-9]{2,5}$/i.test(u.pathname)) u.pathname += '/';
      if (o.slash === 'strip' && u.pathname.length > 1) u.pathname = u.pathname.replace(/\/+$/, '') || '/';
      u.hash = '';
      return u.href;
    });
    const uniq = [...new Set(out)];
    return {
      text: uniq.map((u) => (o.format === 'http' ? `Link: <${u}>; rel="canonical"` : `<link rel="canonical" href="${attr(u)}">`)).join('\n'),
      filename: o.format === 'http' ? 'canonical-header.txt' : 'canonical.html',
      info: ['Use exactly one canonical per page, inside <head>. The HTTP header is for PDFs and other files that have no HTML.', ...(uniq.length < out.length ? [`${out.length} addresses became ${uniq.length} canonical URL(s).`] : [])],
    };
  },
});

export default {
  'schema-markup-generator': schema,
  'faq-schema-generator': faq,
  'breadcrumb-schema-generator': breadcrumb,
  'local-business-schema': localBusiness,
  'hreflang-generator': hreflang,
  'canonical-tag-generator': canonical,
} satisfies ToolModuleDefault as Record<string, ToolMount>;
