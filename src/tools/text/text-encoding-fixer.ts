// Fix Mojibake: repair text that was decoded with the wrong character encoding (e.g. â€™ → ’, Ã© → é).
import type { ToolMount } from '../types';
import { h, stack, panel, button, textarea, debounce, setChildren, notice, copyText, toast, readText, grid2, fmt, checkbox } from '../../lib/ui';
import { copyCard, injectCss, openTextButton } from '../data/_kit';

injectCss('mojibake', `.mb-cands{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}`);

const CP1252_HIGH = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';
const toCp1252 = new Map<string, number>();
for (let i = 0; i < 32; i++) toCp1252.set(CP1252_HIGH[i], 0x80 + i);

function encodeSingle(s: string, cp1252: boolean): Uint8Array | null {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const code = c.charCodeAt(0);
    if (cp1252 && toCp1252.has(c)) out[i] = toCp1252.get(c)!;
    else if (code <= 0xff) out[i] = code;
    else return null;
  }
  return out;
}
const utf8 = new TextDecoder('utf-8', { fatal: true });
function tryUtf8(b: Uint8Array): string | null {
  try {
    return utf8.decode(b);
  } catch {
    return null;
  }
}
const BAD = /Ã[\u0080-¿€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]|Â[\u00a0-¿]|â€|â„¢|Ã|Ð[\u0080-¿]|Ñ[\u0080-¿]|à¤|à¥|ï¿½|\ufffd|Å[\u0080-¿]|Ä[\u0080-¿]/g;
export const badness = (s: string) => (s.match(BAD) ?? []).length;

/** Fix runs of mojibake inside otherwise-correct text. */
function fixRuns(s: string, cp1252: boolean): string {
  return s.replace(/[À-ÿ][\u0080-¿€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ\u00a0]{1,3}(?:[À-ÿ][\u0080-¿€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ\u00a0]{1,3})*/g, (run) => {
    const b = encodeSingle(run, cp1252);
    if (!b) return run;
    let d = tryUtf8(b);
    // a closing curly quote (E2 80 9D) often loses its invisible last byte
    if (d === null && run.endsWith('\u00e2\u20ac')) d = tryUtf8(encodeSingle(run + '\u009d', cp1252)!);
    return d && !/[\u0080-\u009f]/.test(d) ? d : run;
  });
}

export function repairCandidates(text: string): { label: string; text: string; score: number }[] {
  const out: { label: string; text: string; score: number }[] = [];
  const seen = new Set<string>([text]);
  const add = (label: string, t: string | null) => {
    if (t === null || seen.has(t)) return;
    seen.add(t);
    out.push({ label, text: t, score: badness(t) });
  };
  for (const [name, cp] of [
    ['Windows-1252', true],
    ['Latin-1 (ISO-8859-1)', false],
  ] as const) {
    let cur = text;
    for (let pass = 1; pass <= 3; pass++) {
      const b = encodeSingle(cur, cp);
      const d = b ? tryUtf8(b) : null;
      if (d === null) {
        const partial = fixRuns(cur, cp);
        if (partial !== cur) add(`UTF-8 read as ${name}${pass > 1 ? ` (×${pass}, partial)` : ' (partial fix)'}`, partial);
        break;
      }
      add(`UTF-8 read as ${name}${pass > 1 ? ` (×${pass})` : ''}`, d);
      if (d === cur) break;
      cur = d;
    }
  }
  // Text that was Windows-1252 but shown as UTF-8 cannot be recovered once replaced with U+FFFD; offer a cleanup.
  if (text.includes('\ufffd')) add('Remove replacement characters (\ufffd)', text.replace(/\ufffd/g, ''));
  // Common leftovers
  add(
    'Replace common sequences only',
    text
      .replace(/â€™|â€˜/g, (m) => (m === 'â€™' ? '’' : '‘'))
      .replace(/â€œ|â€\u009d|â€/g, (m) => (m === 'â€œ' ? '“' : '”'))
      .replace(/â€“/g, '–')
      .replace(/â€”/g, '—')
      .replace(/â€¦/g, '…')
      .replace(/Â /g, ' ')
      .replace(/Â(?=[\u00a0-¿])/g, ''),
  );
  return out.sort((a, b) => a.score - b.score || a.text.length - b.text.length);
}

const SAMPLE = `Itâ€™s a â€œsmartâ€\u009d quote â€” cafÃ© dÃ©jÃ\u00a0 vu, naÃ¯ve, MÃ¼ller, 25Â°C, â‚¹1,499 and â€¦ more.\nÐ\u00a0ÑƒÑ\u0081Ñ\u0081ÐºÐ¸Ð¹ Ñ‚ÐµÐºÑ\u0081Ñ‚ Ð¸ à¤¨à¤®à¤¸à¥\u008dà¤¤à¥‡`;

const mount: ToolMount = (root, ctx) => {
  const ta = textarea({ rows: 8, value: SAMPLE, placeholder: 'Paste garbled text like â€™ or Ã© here…' });
  const out = textarea({ rows: 8, readonly: true });
  const info = h('div');
  const cands = h('div', { class: 'mb-cands' });
  const auto = checkbox('Pick the best repair automatically', { checked: true, onChange: () => run() });
  function run() {
    const t = ta.value;
    if (!t.trim()) {
      out.value = '';
      setChildren(info);
      setChildren(cands);
      return;
    }
    const before = badness(t);
    const list = repairCandidates(t);
    const best = list[0];
    const improved = best && best.score < before;
    out.value = improved && auto.input.checked ? best.text : t;
    setChildren(
      info,
      before === 0 && !improved
        ? notice('No typical mojibake patterns were found. If the text still looks wrong, check the alternatives below.', 'info')
        : improved
          ? notice(`Fixed: ${fmt(before)} garbled sequence(s) → ${fmt(best.score)} using “${best.label}”.`, 'success')
          : notice('Could not find a repair that reduces the garbled sequences. Characters replaced by \ufffd cannot be recovered.', 'warn'),
    );
    setChildren(
      cands,
      list.slice(0, 6).map((c) => {
        const card = copyCard(`${c.label} · ${c.score} issue(s) left`, c.text.length > 600 ? c.text.slice(0, 600) + '…' : c.text, {
          extra: button('Use', { size: 'sm', variant: 'ghost', onClick: (e) => (e.stopPropagation(), (out.value = c.text)) }),
        });
        card.value = c.text;
        return card;
      }),
    );
  }
  ta.addEventListener('input', debounce(run, 150));
  const [fi, ob] = openTextButton((t) => ((ta.value = t), run()));
  root.append(
    stack(
      grid2(
        panel({ title: 'Garbled text', actions: [button('Sample', { size: 'sm', variant: 'ghost', onClick: () => ((ta.value = SAMPLE), run()) }), fi, ob] }, ta, h('div', { style: 'margin-top:8px' }, auto)),
        panel({ title: 'Repaired text', actions: [button('Copy', { size: 'sm', icon: 'copy', onClick: () => copyText(out.value).then(() => toast('Copied')) })] }, out),
      ),
      info,
      panel('Other possible repairs', cands),
      h('div', { class: 'tk-hint' }, 'Mojibake happens when UTF-8 text is opened as Windows-1252 or Latin-1 (for example in old CSV exports or emails). This tool reverses that, even when it happened twice.'),
    ),
  );
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((t) => ((ta.value = t), run()));
  run();
};
export default mount;
