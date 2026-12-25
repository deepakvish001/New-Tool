/** Biology tools: DNA translation and Punnett squares. */
import type { ToolMount } from '../types';
import { h, stack, panel, textarea, statGrid, notice, setChildren, outputArea, field, table, button, debounce, fmt, type Child } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { calcTool } from '../../lib/factories';

// Standard genetic code, codons ordered T C A G in every position.
const AA = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG';
const B = 'TCAG';
const NAME: Record<string, [string, string]> = {
  A: ['Ala', 'Alanine'], R: ['Arg', 'Arginine'], N: ['Asn', 'Asparagine'], D: ['Asp', 'Aspartic acid'], C: ['Cys', 'Cysteine'], Q: ['Gln', 'Glutamine'], E: ['Glu', 'Glutamic acid'],
  G: ['Gly', 'Glycine'], H: ['His', 'Histidine'], I: ['Ile', 'Isoleucine'], L: ['Leu', 'Leucine'], K: ['Lys', 'Lysine'], M: ['Met', 'Methionine'], F: ['Phe', 'Phenylalanine'],
  P: ['Pro', 'Proline'], S: ['Ser', 'Serine'], T: ['Thr', 'Threonine'], W: ['Trp', 'Tryptophan'], Y: ['Tyr', 'Tyrosine'], V: ['Val', 'Valine'], '*': ['Stop', 'Stop codon'], X: ['Xaa', 'Unknown'],
};
const CODE = new Map<string, string>();
for (let i = 0; i < 64; i++) CODE.set(B[i >> 4] + B[(i >> 2) & 3] + B[i & 3], AA[i]);
const IUPAC: Record<string, string> = { A: 'A', C: 'C', G: 'G', T: 'T', R: 'AG', Y: 'CT', S: 'CG', W: 'AT', K: 'GT', M: 'AC', B: 'CGT', D: 'AGT', H: 'ACT', V: 'ACG', N: 'ACGT' };
const COMP: Record<string, string> = { A: 'T', T: 'A', C: 'G', G: 'C', R: 'Y', Y: 'R', S: 'S', W: 'W', K: 'M', M: 'K', B: 'V', V: 'B', D: 'H', H: 'D', N: 'N' };
function aminoOf(codon: string): string {
  const hit = CODE.get(codon);
  if (hit) return hit;
  let res = '';
  for (const a of IUPAC[codon[0]]) for (const b of IUPAC[codon[1]]) for (const c of IUPAC[codon[2]]) {
    const x = CODE.get(a + b + c)!;
    if (res && res !== x) return 'X';
    res = x;
  }
  return res || 'X';
}
const reverse = (s: string) => [...s].reverse().join('');
const complement = (s: string) => [...s].map((c) => COMP[c]).join('');
function translate(seq: string, frame = 0): string {
  let out = '';
  for (let i = frame; i + 2 < seq.length; i += 3) out += aminoOf(seq.slice(i, i + 3));
  return out;
}
const chunk = (s: string, n: number) => s.match(new RegExp(`.{1,${n}}`, 'g'))?.join(' ') ?? '';
const MASSES: Record<string, number> = { A: 71.0788, R: 156.1875, N: 114.1038, D: 115.0886, C: 103.1388, E: 129.1155, Q: 128.1307, G: 57.0519, H: 137.1411, I: 113.1594, L: 113.1594, K: 128.1741, M: 131.1926, F: 147.1766, P: 97.1167, S: 87.0782, T: 101.1051, W: 186.2132, Y: 163.176, V: 99.1326 };

// Human insulin B chain coding region with start and stop added, a short well-known example.
const SAMPLE = 'ATGTTTGTGAACCAACACCTGTGCGGCTCACACCTGGTGGAAGCTCTCTACCTAGTGTGCGGGGAACGAGGCTTCTTCTACACACCCAAGACCTAA';

const dna: ToolMount = (root) => {
  const src = textarea({ value: SAMPLE, rows: 6, mono: true, placeholder: 'Paste DNA or RNA (FASTA is fine)', onInput: debounce(() => run(), 150) });
  const rna = outputArea({ title: 'mRNA', rows: 4, mono: true, filename: 'mrna.txt' });
  const prot = outputArea({ title: 'Protein', rows: 4, mono: true, filename: 'protein.txt' });
  const top = h('div', { class: 'tk-col' });
  const bottom = h('div', { class: 'tk-col' });
  const opts = renderOptions(
    [
      { key: 'type', label: 'Input is', type: 'select', default: 'auto', options: [{ value: 'auto', label: 'Coding strand or mRNA (5′ to 3′)' }, { value: 'template', label: 'Template strand (3′ to 5′)' }, { value: 'rev', label: 'Reverse strand (5′ to 3′)' }] },
      { key: 'frame', label: 'Reading frame', type: 'segmented', default: '0', options: [{ value: '0', label: '1' }, { value: '1', label: '2' }, { value: '2', label: '3' }, { value: 'atg', label: 'First ATG' }] },
      { key: 'three', label: 'Three-letter amino acids', type: 'checkbox', default: false },
      { key: 'stop', label: 'End at the first stop codon', type: 'checkbox', default: true },
    ],
    () => run(),
  );
  function fail(m: string) {
    setChildren(top, notice(m, 'warn'));
    setChildren(bottom);
    rna.set('');
    prot.set('');
  }
  function run() {
    const raw = src.value.replace(/^>.*$/gm, '').replace(/[\s\d.-]/g, '').toUpperCase();
    if (!raw) return fail('Paste a DNA or RNA sequence to translate.');
    if (raw.length > 1_000_000) return fail('Please use at most 1,000,000 bases.');
    const bad = raw.match(/[^ACGTURYSWKMBDHVN]/);
    if (bad) return fail(`"${bad[0]}" is not a nucleotide letter. Only A, C, G, T, U and the IUPAC codes R Y S W K M B D H V N are allowed.`);
    const s = raw.replace(/U/g, 'T');
    const o = opts.values;
    const code = o.type === 'template' ? complement(s) : o.type === 'rev' ? reverse(complement(s)) : s;
    let frame = Number(o.frame);
    let warn: Child = null;
    if (o.frame === 'atg') {
      frame = code.indexOf('ATG');
      if (frame < 0) {
        frame = 0;
        warn = notice('No ATG start codon was found, so translation starts at the first base.', 'warn');
      }
    }
    const full = translate(code, frame);
    const end = full.indexOf('*');
    const pep = o.stop && end >= 0 ? full.slice(0, end) : full;
    rna.set(code.replace(/T/g, 'U'));
    prot.set(o.three ? [...pep].map((a) => NAME[a][0]).join('-') : pep);
    // Bases that could be either (N, R, Y…) are left out of the percentage.
    const gc = (s.match(/[GCS]/g) ?? []).length;
    const sure = (s.match(/[ACGTSW]/g) ?? []).length;
    const residues = [...pep].filter((a) => a !== '*');
    const known = residues.every((a) => a in MASSES);
    const kda = residues.length && known ? (residues.reduce((a, c) => a + MASSES[c], 18.0153) / 1000) : NaN;
    setChildren(
      top,
      warn,
      statGrid([
        { label: 'Bases', value: fmt(s.length, 0) }, { label: 'GC content', value: sure ? `${fmt((100 * gc) / sure, 1)}%` : '—' }, { label: 'Amino acids', value: fmt(residues.length, 0) },
        { label: 'Protein mass', value: Number.isFinite(kda) ? `${fmt(kda, 2)} kDa` : '—' }, { label: 'Stop codon', value: end >= 0 ? `after ${fmt(end, 0)} codons` : 'none in this frame' },
      ]),
    );
    const LIMIT = 400;
    const chips: HTMLElement[] = [];
    for (let i = 0; i < Math.min(pep.length + (o.stop && end >= 0 ? 1 : 0), LIMIT); i++) {
      const a = full[i];
      const at = frame + i * 3;
      const tone = a === 'M' ? 'var(--success-soft)' : a === '*' ? 'var(--danger-soft)' : 'var(--surface-2)';
      chips.push(h('span', { title: `${NAME[a][1]}, bases ${at + 1} to ${at + 3}`, style: `display:inline-flex;flex-direction:column;align-items:center;padding:4px 7px;border:1px solid var(--border);border-radius:var(--radius-xs);background:${tone}` }, h('span', { class: 'tk-mono', style: 'font-size:.74rem;color:var(--text-2)' }, code.slice(at, at + 3).replace(/T/g, 'U')), h('b', { style: 'font-size:.8rem' }, NAME[a][0])));
    }
    const frames: (string | number)[][] = [];
    const rc = reverse(complement(code));
    for (const [strand, q] of [['Forward', code], ['Reverse', rc]] as const)
      for (let f = 0; f < 3; f++) {
        const p = translate(q, f);
        let best = '';
        let pos = 0;
        let bestPos = -1;
        for (const seg of p.split('*')) {
          const m = seg.indexOf('M');
          if (m >= 0 && seg.length - m > best.length) {
            best = seg.slice(m);
            bestPos = pos + m;
          }
          pos += seg.length + 1;
        }
        frames.push([`${strand} ${f + 1}`, best.length, best ? bestPos * 3 + f + 1 : '—', best ? (best.length > 60 ? best.slice(0, 60) + '…' : best) : 'No start codon']);
      }
    setChildren(
      bottom,
      panel('Codon by codon', h('div', { style: 'display:flex;flex-wrap:wrap;gap:5px;max-height:320px;overflow:auto' }, chips), chips.length >= LIMIT ? h('p', { class: 'tk-hint' }, `Showing the first ${LIMIT} codons.`) : null),
      panel('Longest open reading frame in all six frames', h('p', { class: 'tk-hint', style: 'margin:0 0 8px' }, 'Counted from a start codon to the next stop or the end of the sequence. Positions in the reverse frames count from the start of the reverse complement.'), table(['Frame', 'Amino acids', 'Starts at base', 'Protein'], frames)),
      panel('Strands', h('div', { class: 'tk-col' }, field('Complement', h('div', { class: 'tk-mono', style: 'overflow-wrap:anywhere;font-size:.82rem' }, chunk(complement(s).slice(0, 600), 10) + (s.length > 600 ? ' …' : ''))), field('Reverse complement', h('div', { class: 'tk-mono', style: 'overflow-wrap:anywhere;font-size:.82rem' }, chunk(reverse(complement(s)).slice(0, 600), 10) + (s.length > 600 ? ' …' : ''))))),
    );
  }
  root.append(stack(panel({ title: 'Sequence', actions: [button('Sample', { size: 'sm', onClick: () => { src.value = SAMPLE; run(); } })] }, src, h('div', { style: 'margin-top:12px' }, opts.el)), top, h('div', { class: 'tk-grid-2' }, rna.el, prot.el), bottom));
  run();
};

// ---------------------------------------------------------------------------
type Gene = [string, string];
function parseGenotype(raw: string, who: string): Gene[] {
  const s = raw.replace(/\s/g, '');
  if (!/^[A-Za-z]+$/.test(s)) throw new Error(`Enter the genotype of ${who} with letters, like Aa or AaBb.`);
  if (s.length % 2) throw new Error(`The genotype of ${who} needs two letters for every gene, like Aa or AaBb.`);
  const genes: Gene[] = [];
  for (let i = 0; i < s.length; i += 2) {
    if (s[i].toLowerCase() !== s[i + 1].toLowerCase()) throw new Error(`"${s.slice(i, i + 2)}" mixes two genes. Use the same letter for both alleles, like Aa.`);
    genes.push([s[i], s[i + 1]].sort() as Gene); // capitals sort first
  }
  const ids = genes.map((x) => x[0].toLowerCase());
  if (new Set(ids).size !== ids.length) throw new Error(`${who[0].toUpperCase() + who.slice(1)} has the same gene twice. Use a different letter for each gene.`);
  if (genes.length > 4) throw new Error('Up to 4 genes are supported.');
  return genes;
}
const gametes = (g: Gene[]): string[] => g.reduce<string[]>((acc, [a, b]) => acc.flatMap((x) => [x + a, x + b]), ['']);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const ratio = (ns: number[]) => {
  const d = ns.reduce(gcd);
  return ns.map((n) => n / d).join(' : ');
};
const punnett = calcTool({
  fields: [
    { key: 'p1', label: 'Parent 1 genotype', type: 'text', default: 'AaBb', mono: true, hint: 'Two letters per gene. Capital means dominant.' },
    { key: 'p2', label: 'Parent 2 genotype', type: 'text', default: 'AaBb', mono: true },
    { key: 'dom', label: 'Inheritance', type: 'select', default: 'c', options: [{ value: 'c', label: 'Complete dominance' }, { value: 'i', label: 'Incomplete or codominance' }, { value: 'x', label: 'X-linked (one gene)' }], hint: 'X-linked uses the first gene: parent 1 is the mother, parent 2 the father.' },
    { key: 'd', label: 'Dominant trait names (optional)', type: 'text', default: 'Tall, Round', placeholder: 'Tall, Round' },
    { key: 'r', label: 'Recessive trait names (optional)', type: 'text', default: 'Short, Wrinkled', placeholder: 'Short, Wrinkled' },
  ],
  compute: (v) => {
    let g1 = parseGenotype(v.p1, 'parent 1');
    const xl = v.dom === 'x';
    let g2: Gene[];
    if (xl) {
      const t = String(v.p2).replace(/\s/g, '');
      if (!/^[A-Za-z]+$/.test(t)) throw new Error('For X-linked genes the father has one allele. Enter A or a for parent 2.');
      g2 = [[t[0], t[0]]];
      g1 = g1.slice(0, 1);
    } else g2 = parseGenotype(v.p2, 'parent 2');
    if (g1.length !== g2.length) throw new Error('Both parents need the same number of genes.');
    if (g1.some((x, i) => x[0].toLowerCase() !== g2[i][0].toLowerCase())) throw new Error('Both parents must use the same gene letters in the same order.');
    const dn = String(v.d).split(',').map((s) => s.trim());
    const rn = String(v.r).split(',').map((s) => s.trim());
    const letter = (i: number) => g1[i][0];
    const isUp = (c: string) => c === c.toUpperCase();
    const trait = (al: string[], i: number) => {
      const up = al.some(isUp);
      if (v.dom === 'i' && al.length === 2 && al[0] !== al[1]) return dn[i] && rn[i] ? `${dn[i]}/${rn[i].toLowerCase()} mix` : `${letter(i).toUpperCase()} mixed`;
      return up ? dn[i] || `${letter(i).toUpperCase()} dominant` : rn[i] || `${letter(i).toLowerCase()} recessive`;
    };
    const c1 = xl ? g1[0].map((a) => `X${a}`) : gametes(g1);
    const c2 = xl ? [`X${g2[0][0]}`, 'Y'] : gametes(g2);
    const geno = new Map<string, number>();
    const pheno = new Map<string, number>();
    const cell = (a: string, b: string) => {
      let gt: string;
      let ph: string;
      if (xl) {
        const son = b === 'Y';
        const al = son ? [a[1]] : [a[1], b[1]].sort();
        gt = son ? `X${al[0]} Y` : `X${al[0]} X${al[1]}`;
        ph = `${son ? 'Son' : 'Daughter'}: ${trait(al, 0).toLowerCase()}${!son && al[0] !== al[1] ? ' (carrier)' : ''}`;
      } else {
        const pairs = [...a].map((x, i) => [x, b[i]].sort());
        gt = pairs.map((p) => p.join('')).join('');
        ph = pairs.map((p, i) => trait(p, i)).join(', ');
      }
      geno.set(gt, (geno.get(gt) ?? 0) + 1);
      pheno.set(ph, (pheno.get(ph) ?? 0) + 1);
      return { gt, ph };
    };
    const cells = c1.map((a) => c2.map((b) => cell(a, b)));
    const total = c1.length * c2.length;
    const phs = [...pheno].sort((a, b) => b[1] - a[1]);
    // A carrier looks the same as a non-carrier, so carriers do not count as a phenotype of their own.
    const looks = new Map<string, number>();
    for (const [p, n] of pheno) looks.set(p.replace(' (carrier)', ''), (looks.get(p.replace(' (carrier)', '')) ?? 0) + n);
    const lk = [...looks].sort((a, b) => b[1] - a[1]);
    const gts = [...geno].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    const hue = new Map(phs.map(([p], i) => [p, (250 + i * 137.5) % 360]));
    const tint = (p: string) => `background:color-mix(in srgb, hsl(${hue.get(p)} 75% 55%) 20%, var(--surface))`;
    const th = 'padding:8px 10px;border:1px solid var(--border);background:var(--surface-2);font-weight:700;text-align:center;white-space:nowrap';
    const size = total > 64 ? 'font-size:.7rem;padding:4px 5px' : 'padding:10px 12px';
    const grid = h(
      'div',
      { style: 'overflow:auto;max-height:560px;border-radius:var(--radius);border:1px solid var(--border)' },
      h('table', { class: 'tk-mono', style: 'border-collapse:collapse;width:100%' },
        h('tr', null, h('th', { style: th }, '×'), c2.map((x) => h('th', { style: th }, x))),
        c1.map((a, i) => h('tr', null, h('th', { style: th }, a), cells[i].map((c) => h('td', { title: c.ph, style: `${tint(c.ph)};${size};border:1px solid var(--border);text-align:center;white-space:nowrap` }, c.gt)))),
      ),
    );
    const legend = h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px' }, phs.map(([p, n]) => h('span', { style: `${tint(p)};border:1px solid var(--border);border-radius:999px;padding:4px 12px;font-size:.82rem` }, `${p}: ${n}/${total} (${fmt((100 * n) / total, 2)}%)`)));
    return {
      results: [
        { label: 'Phenotype ratio', value: ratio(lk.map((x) => x[1])), big: true, hint: lk.length <= 4 ? lk.map((x) => x[0]).join(' : ') : `${lk.length} different phenotypes` },
        { label: 'Genotype ratio', value: gts.length > 9 ? `${gts.length} genotypes` : ratio(gts.map((x) => x[1])) },
        { label: 'Boxes in the square', value: total },
      ],
      element: h('div', { class: 'tk-col' }, legend, grid),
      note: xl ? 'Rows are egg cells, columns are sperm cells. Sons get their only X from the mother. The father has a single X, so only the first letter of parent 2 is used.' : 'Rows are gametes of parent 1, columns gametes of parent 2. Genes are assumed to assort independently (not linked).',
      table: { title: 'Genotype chances', csvName: 'punnett-square.csv', headers: ['Genotype', 'Count', 'Chance'], rows: gts.map(([k, n]) => [k, `${n}/${total}`, `${fmt((100 * n) / total, 2)}%`]) },
    };
  },
});

export default { 'dna-translator': dna, 'punnett-square': punnett } satisfies Record<string, ToolMount>;
