// Lorem Ipsum generator: paragraphs, sentences, words or list items, plain text or HTML.
import { generatorTool } from '../../lib/factories';
import { fmt } from '../../lib/ui';

const LATIN = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt in culpa qui officia deserunt mollit anim id est laborum curabitur pretium tincidunt lacus nulla gravida orci a odio nullam varius turpis et commodo pharetra est eros bibendum elit nec luctus magna felis sollicitudin mauris integer in mauris eu nibh euismod gravida duis ac tellus et risus vulputate vehicula donec lobortis risus a elit etiam tempor ut ullamcorper ligula eu tempor congue eros est euismod turpis id tincidunt sapien risus a quam maecenas fermentum consequat mi donec fermentum pellentesque malesuada nulla a mi duis sapien sem aliquet nec commodo eget consequat quis neque aliquam faucibus elit ut dictum aliquet felis nisl adipiscing sapien sed malesuada diam lacus eget erat cras mollis scelerisque nunc nullam arcu aliquam consequat curabitur augue lorem dapibus quis laoreet et pretium ac nisi aenean magna nisl mollis quis molestie eu feugiat in orci in hac habitasse platea dictumst'.split(' ');
const OFFICE = 'synergy leverage bandwidth deliverables stakeholder alignment roadmap pivot scalable onboarding touch base circle back low hanging fruit deep dive action items best practices core competency value add game changer move the needle paradigm shift ecosystem holistic proactive streamline optimize robust innovative agile sprint backlog quarterly goals key metrics growth mindset north star thought leadership win win empower actionable insights cross functional ideate disrupt seamless'.split(' ');
const TECH = 'cloud native microservice container cluster latency throughput cache pipeline deployment endpoint payload schema query index shard replica runtime compiler bundle module interface component render state hook async promise stream buffer socket token session cookie header request response middleware router handler middleware webhook queue worker cron job observability tracing metrics logging serverless edge function'.split(' ');
const HINDI = 'लेखन पाठ उदाहरण शब्द वाक्य अनुच्छेद भाषा सरल सुंदर नमूना सामग्री डिज़ाइन पृष्ठ विचार समय दिन लोग काम घर शहर देश दुनिया जीवन प्रेम ज्ञान कहानी सपना रास्ता नदी पहाड़ आकाश बादल बारिश धूप हवा पेड़ फूल रंग संगीत खुशी'.split(' ');
const BANKS: Record<string, string[]> = { latin: LATIN, office: OFFICE, tech: TECH, hindi: HINDI };

function mulberry(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export default generatorTool({
  options: [
    { key: 'unit', label: 'Generate', type: 'segmented', options: [{ value: 'p', label: 'Paragraphs' }, { value: 's', label: 'Sentences' }, { value: 'w', label: 'Words' }, { value: 'l', label: 'List items' }], default: 'p' },
    { key: 'count', label: 'How many', type: 'range', min: 1, max: 50, default: 3 },
    { key: 'bank', label: 'Vocabulary', type: 'select', options: [{ value: 'latin', label: 'Classic Latin' }, { value: 'office', label: 'Corporate buzzwords' }, { value: 'tech', label: 'Tech jargon' }, { value: 'hindi', label: 'Hindi (देवनागरी)' }], default: 'latin' },
    { key: 'classic', label: 'Start with "Lorem ipsum dolor sit amet…"', type: 'checkbox', default: true, showIf: (v) => v.bank === 'latin' },
    { key: 'html', label: 'Wrap in HTML tags', type: 'checkbox', default: false },
    { key: 'length', label: 'Sentence length', type: 'select', options: [{ value: 'short', label: 'Short' }, { value: 'medium', label: 'Medium' }, { value: 'long', label: 'Long' }], default: 'medium' },
  ],
  regenerate: true,
  rows: 14,
  filename: 'lorem-ipsum.txt',
  generate: (o) => {
    const r = mulberry(Math.floor(Math.random() * 2 ** 31));
    const bank = BANKS[o.bank] ?? LATIN;
    const hindi = o.bank === 'hindi';
    const [lo, hi] = o.length === 'short' ? [4, 9] : o.length === 'long' ? [14, 26] : [8, 16];
    const word = () => bank[Math.floor(r() * bank.length)];
    const sentence = () => {
      const n = lo + Math.floor(r() * (hi - lo + 1));
      const ws = Array.from({ length: n }, word);
      if (n > 7 && r() < 0.5) ws[Math.floor(n / 2)] += ',';
      const s = ws.join(' ');
      return hindi ? s + '।' : s[0].toUpperCase() + s.slice(1) + '.';
    };
    const paragraph = () => Array.from({ length: 4 + Math.floor(r() * 4) }, sentence).join(' ');
    const n = o.count;
    const classic = o.bank === 'latin' && o.classic;
    const LEAD = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit';
    let items: string[];
    if (o.unit === 'w') {
      const ws = Array.from({ length: n }, word);
      if (classic) ws.splice(0, Math.min(5, ws.length), ...'lorem ipsum dolor sit amet'.split(' ').slice(0, Math.min(5, n)));
      const text = ws.join(' ');
      const out = hindi ? text : text[0].toUpperCase() + text.slice(1);
      return { text: o.html ? `<p>${out}</p>` : out, stats: [{ label: 'Words', value: fmt(ws.length) }] };
    }
    if (o.unit === 's') items = Array.from({ length: n }, sentence);
    else if (o.unit === 'l') items = Array.from({ length: n }, () => {
      const s = sentence();
      return s.split(' ').slice(0, 3 + Math.floor(r() * 5)).join(' ').replace(/[,.।]$/, '');
    });
    else items = Array.from({ length: n }, paragraph);
    if (classic && items.length) {
      if (o.unit === 's') items[0] = `${LEAD}.`;
      else if (o.unit === 'p') items[0] = `${LEAD}. ${items[0]}`;
      else items[0] = 'Lorem ipsum dolor sit amet';
    }
    let text: string;
    if (o.unit === 'l') text = o.html ? `<ul>\n${items.map((x) => `  <li>${x}</li>`).join('\n')}\n</ul>` : items.map((x) => `- ${x}`).join('\n');
    else if (o.unit === 's') text = o.html ? `<p>${items.join(' ')}</p>` : items.join(' ');
    else text = o.html ? items.map((p) => `<p>${p}</p>`).join('\n\n') : items.join('\n\n');
    const words = text.replace(/<[^>]+>/g, '').split(/\s+/).filter(Boolean).length;
    return { text, filename: o.html ? 'lorem-ipsum.html' : 'lorem-ipsum.txt', stats: [{ label: 'Words', value: fmt(words) }, { label: 'Characters', value: fmt(text.length) }] };
  },
});
