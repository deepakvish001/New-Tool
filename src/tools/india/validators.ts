import type { ToolMount } from '../types';
import { h, stack, panel, input, textarea, setChildren, notice, kv, badge, icon, tabs, table, debounce, downloadButton } from '../../lib/ui';
import { validatePAN, validateGSTIN, validateAadhaar, validateIFSC, maskAadhaar, type Validation } from './_validators';

interface Cfg {
  label: string;
  placeholder: string;
  sample: string;
  bulkSample: string;
  validate: (s: string) => Validation;
  maxLength: number;
  privacy: string;
  mask?: (v: string) => string;
  upper?: boolean;
}

function validatorTool(cfg: Cfg): ToolMount {
  return (root) => {
    const result = h('div', { class: 'tk-col' });
    const field = input({ placeholder: cfg.placeholder, value: cfg.sample, attrs: { autocomplete: 'off', spellcheck: false, maxlength: cfg.maxLength + 6, 'aria-label': cfg.label, style: 'font-size:1.15rem;letter-spacing:.06em;font-family:var(--mono)' } });
    const show = (raw: string) => {
      if (!raw.trim()) return setChildren(result, h('p', { class: 'tk-hint', style: 'margin:0' }, `Type a ${cfg.label} above to check it.`));
      const r = cfg.validate(raw);
      const display = cfg.mask ? cfg.mask(r.normalized) : r.normalized;
      setChildren(
        result,
        h(
          'div',
          { class: 'tk-row', style: 'gap:12px' },
          h('span', { class: 'tk-big-result', style: 'font-size:1.5rem;font-family:var(--mono)' }, display),
          badge(r.valid ? 'Valid format' : 'Invalid', r.valid ? 'ok' : 'bad'),
        ),
        h(
          'ul',
          { style: 'list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px' },
          r.checks.map((c) =>
            h(
              'li',
              { style: `display:flex;gap:8px;align-items:center;color:${c.ok ? 'var(--success)' : 'var(--danger)'}` },
              icon(c.ok ? 'circle-check' : 'circle-x'),
              h('span', { style: 'color:var(--text)' }, c.label),
              c.detail ? h('span', { class: 'tk-hint' }, `· ${c.detail}`) : null,
            ),
          ),
        ),
        r.info.length ? kv(r.info) : null,
      );
    };
    field.addEventListener('input', () => {
      if (cfg.upper) {
        const pos = field.selectionStart;
        field.value = field.value.toUpperCase();
        field.setSelectionRange(pos, pos);
      }
      show(field.value);
    });

    // Bulk mode
    const bulkIn = textarea({ rows: 8, mono: true, value: cfg.bulkSample, placeholder: 'One value per line' });
    const bulkOut = h('div');
    let bulkRows: string[][] = [];
    const runBulk = () => {
      const lines = bulkIn.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 5000);
      bulkRows = lines.map((l) => {
        const r = cfg.validate(l);
        const failed = r.checks.filter((c) => !c.ok).map((c) => c.label);
        return [cfg.mask ? cfg.mask(r.normalized) : r.normalized, r.valid ? 'Valid' : 'Invalid', failed.join('; ') || '—'];
      });
      const valid = bulkRows.filter((r) => r[1] === 'Valid').length;
      setChildren(
        bulkOut,
        lines.length
          ? h(
              'div',
              { class: 'tk-col' },
              h('div', { class: 'tk-row' }, badge(`${valid} valid`, 'ok'), badge(`${lines.length - valid} invalid`, lines.length - valid ? 'bad' : ''),
                downloadButton('CSV', () => [['Value', 'Result', 'Problems'], ...bulkRows].map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n'), 'validation.csv', 'text/csv')),
              table(['Value', 'Result', 'Problems'], bulkRows.map((r) => [r[0], badge(r[1], r[1] === 'Valid' ? 'ok' : 'bad'), r[2]])),
            )
          : h('p', { class: 'tk-hint' }, 'Paste one value per line.'),
      );
    };
    bulkIn.addEventListener('input', debounce(runBulk, 150));

    const single = h('div', { class: 'tk-col' }, field, result);
    const bulk = h('div', { class: 'tk-col' }, bulkIn, bulkOut);
    bulk.hidden = true;
    const t = tabs(
      [
        { id: 'one', label: 'Check one' },
        { id: 'bulk', label: 'Check many' },
      ],
      {
        onChange: (id) => {
          single.hidden = id !== 'one';
          bulk.hidden = id !== 'bulk';
          if (id === 'bulk') runBulk();
        },
      },
    );
    root.append(stack(panel(null, t, h('div', { style: 'margin-top:14px' }, single, bulk)), notice(cfg.privacy, 'info')));
    show(field.value);
  };
}

const LOCAL = 'Runs entirely in your browser: nothing is uploaded, looked up or stored. This checks the format and checksum only — it cannot tell whether the number is actually issued or who it belongs to.';

export default {
  'pan-validator': validatorTool({
    label: 'PAN',
    placeholder: 'ABCPE1234F',
    sample: 'ABCPE1234F',
    bulkSample: 'ABCPE1234F\nAAACB1234C\nABC1234567\nAAAXA1111A',
    validate: validatePAN,
    maxLength: 10,
    upper: true,
    privacy: LOCAL + ' The PAN check character uses a non-public algorithm, so it is not verified.',
  }),
  'gstin-validator': validatorTool({
    label: 'GSTIN',
    placeholder: '27AAPFU0939F1ZV',
    sample: '27AAPFU0939F1ZV',
    bulkSample: '27AAPFU0939F1ZV\n29AAGCB7383J1Z4\n27AAPFU0939F1ZX\n99ABCDE1234F1Z5',
    validate: validateGSTIN,
    maxLength: 15,
    upper: true,
    privacy: LOCAL + ' To confirm that a GSTIN is active, use "Search Taxpayer" on the official GST portal.',
  }),
  'aadhaar-validator': validatorTool({
    label: 'Aadhaar number',
    placeholder: '2341 2341 2346',
    sample: '2341 2341 2346',
    bulkSample: '234123412346\n234123412347\n123412341234',
    validate: validateAadhaar,
    maxLength: 14,
    mask: maskAadhaar,
    privacy:
      'Privacy first: the check runs entirely on your device — the number is never uploaded, logged or saved, and results show it masked (XXXX XXXX 1234). Aadhaar numbers are sensitive: share only masked copies when possible. This verifies the format and the Verhoeff checksum only; use the official UIDAI website to verify an Aadhaar.',
  }),
  'ifsc-validator': validatorTool({
    label: 'IFSC code',
    placeholder: 'SBIN0001234',
    sample: 'HDFC0000123',
    bulkSample: 'SBIN0001234\nHDFC0000123\nICIC0A12345\nSBIN1001234',
    validate: validateIFSC,
    maxLength: 11,
    upper: true,
    privacy: LOCAL + ' Bank names come from a small built-in list of major banks; branch details need the RBI or your bank.',
  }),
} satisfies Record<string, ToolMount>;
