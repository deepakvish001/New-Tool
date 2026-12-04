// ASCII table: codes 0-127 (and Latin-1 128-255) in decimal, hex, octal, binary with names and HTML entities.
import type { ToolMount } from '../types';
import { h, stack, panel, input, checkbox, setChildren, debounce, table, copyText, toast } from '../../lib/ui';
import { ensureStyles, injectStyle } from './_dev';

const CTRL: [string, string][] = [
  ['NUL', 'Null'], ['SOH', 'Start of heading'], ['STX', 'Start of text'], ['ETX', 'End of text'], ['EOT', 'End of transmission'],
  ['ENQ', 'Enquiry'], ['ACK', 'Acknowledge'], ['BEL', 'Bell'], ['BS', 'Backspace'], ['HT', 'Horizontal tab (\\t)'], ['LF', 'Line feed (\\n)'],
  ['VT', 'Vertical tab'], ['FF', 'Form feed'], ['CR', 'Carriage return (\\r)'], ['SO', 'Shift out'], ['SI', 'Shift in'], ['DLE', 'Data link escape'],
  ['DC1', 'Device control 1 (XON)'], ['DC2', 'Device control 2'], ['DC3', 'Device control 3 (XOFF)'], ['DC4', 'Device control 4'],
  ['NAK', 'Negative acknowledge'], ['SYN', 'Synchronous idle'], ['ETB', 'End of transmission block'], ['CAN', 'Cancel'], ['EM', 'End of medium'],
  ['SUB', 'Substitute'], ['ESC', 'Escape'], ['FS', 'File separator'], ['GS', 'Group separator'], ['RS', 'Record separator'], ['US', 'Unit separator'],
];
const NAMES: Record<number, string> = {
  32: 'Space', 33: 'Exclamation mark', 34: 'Double quote', 35: 'Number sign (hash)', 36: 'Dollar sign', 37: 'Percent sign', 38: 'Ampersand',
  39: 'Apostrophe', 40: 'Left parenthesis', 41: 'Right parenthesis', 42: 'Asterisk', 43: 'Plus sign', 44: 'Comma', 45: 'Hyphen-minus', 46: 'Full stop',
  47: 'Slash', 58: 'Colon', 59: 'Semicolon', 60: 'Less-than sign', 61: 'Equals sign', 62: 'Greater-than sign', 63: 'Question mark', 64: 'At sign',
  91: 'Left square bracket', 92: 'Backslash', 93: 'Right square bracket', 94: 'Caret', 95: 'Underscore', 96: 'Grave accent (backtick)',
  123: 'Left curly brace', 124: 'Vertical bar', 125: 'Right curly brace', 126: 'Tilde', 127: 'Delete (DEL)', 160: 'No-break space', 173: 'Soft hyphen',
};
const ENT: Record<number, string> = { 34: '&quot;', 38: '&amp;', 39: '&apos;', 60: '&lt;', 62: '&gt;', 160: '&nbsp;', 169: '&copy;', 174: '&reg;', 176: '&deg;', 177: '&plusmn;', 183: '&middot;', 171: '&laquo;', 187: '&raquo;', 163: '&pound;', 165: '&yen;', 162: '&cent;', 167: '&sect;', 182: '&para;', 215: '&times;', 247: '&divide;', 191: '&iquest;', 161: '&iexcl;' };

function describe(c: number): string {
  if (c < 32) return CTRL[c][1];
  if (NAMES[c]) return NAMES[c];
  if (c >= 48 && c <= 57) return `Digit ${c - 48}`;
  if (c >= 65 && c <= 90) return `Uppercase ${String.fromCharCode(c)}`;
  if (c >= 97 && c <= 122) return `Lowercase ${String.fromCharCode(c)}`;
  if (c >= 128 && c < 160) return 'C1 control character';
  return 'Latin-1 ' + String.fromCharCode(c);
}

const mount: ToolMount = (root) => {
  ensureStyles();
  injectStyle('dv-ascii', `.dv-ascii .ch{font-family:var(--mono);font-size:15px;font-weight:600;cursor:pointer}.dv-ascii .ch:hover{color:var(--accent)}.dv-ascii code{font-size:12.5px}`);
  const search = input({ placeholder: 'Search: A, 65, 0x41, tab, bracket…', attrs: { type: 'search', 'aria-label': 'Search ASCII' } });
  const ext = checkbox('Include 128–255 (ISO-8859-1 / Latin-1)', { onChange: () => render() });
  const ctrlOnly = checkbox('Control characters only', { onChange: () => render() });
  const box = h('div', { class: 'dv-ascii' });
  function render() {
    const q = search.value.trim().toLowerCase();
    const max = ext.input.checked ? 255 : 127;
    const rows: (string | number | Node)[][] = [];
    for (let c = 0; c <= max; c++) {
      const isCtrl = c < 32 || c === 127 || (c >= 128 && c < 160);
      if (ctrlOnly.input.checked && !isCtrl) continue;
      const ch = c < 32 ? CTRL[c][0] : c === 127 ? 'DEL' : c === 32 ? 'SP' : c >= 128 && c < 160 ? '·' : String.fromCharCode(c);
      const hex = c.toString(16).toUpperCase().padStart(2, '0');
      const desc = describe(c);
      if (q) {
        const hay = [String(c), hex.toLowerCase(), '0x' + hex.toLowerCase(), c.toString(8), ch.toLowerCase(), desc.toLowerCase(), (ENT[c] ?? '').toLowerCase()];
        if (!hay.some((x) => (q.length === 1 ? x === q : x.includes(q)))) continue;
      }
      const printable = !isCtrl;
      rows.push([
        c,
        h('code', null, hex),
        h('code', null, c.toString(8).padStart(3, '0')),
        h('code', null, c.toString(2).padStart(8, '0')),
        h('span', { class: 'ch', title: printable ? 'Copy character' : '', onClick: printable ? async () => { await copyText(String.fromCharCode(c)); toast(`Copied ${JSON.stringify(String.fromCharCode(c))}`); } : undefined }, ch),
        h('code', null, ENT[c] ?? (printable ? `&#${c};` : '')),
        desc,
      ]);
    }
    setChildren(box, rows.length ? table(['Dec', 'Hex', 'Oct', 'Binary', 'Char', 'HTML', 'Description'], rows) : h('div', { class: 'tk-hint' }, 'No characters match.'));
  }
  search.addEventListener('input', debounce(render, 60));
  root.append(stack(panel('Search', search, h('div', { class: 'dv-flex', style: 'margin-top:10px;gap:18px' }, ext, ctrlOnly)), panel('ASCII table', box, h('p', { class: 'tk-hint', style: 'margin:10px 0 0' }, 'Click a printable character to copy it. Codes 128–255 shown as ISO-8859-1; Windows-1252 differs for 128–159.'))));
  render();
};

export default mount;
