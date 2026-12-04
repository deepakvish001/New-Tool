/** Unlock, protect, change password and restrict permissions (AES-256 via @cantoo/pdf-lib). */
import { fileTool, type OptionSpec } from '../../lib/factories';
import type { ToolMount } from '../types';
import { h, kv, badge, notice, copyButton, input, formatBytes } from '../../lib/ui';
import { PdfSource, saveLib, type PDFDocument } from './_doc';
import { pdfjs } from './_pdfjs';
import { PDF_ACCEPT, resultPanel, outName } from './_ui';

type Perms = { printing?: boolean | 'lowResolution' | 'highResolution'; modifying?: boolean; copying?: boolean; annotating?: boolean; fillingForms?: boolean; contentAccessibility?: boolean; documentAssembly?: boolean };

function randomPassword(n = 20) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const r = crypto.getRandomValues(new Uint32Array(n));
  return Array.from(r, (x) => chars[x % chars.length]).join('');
}

const permOptions: OptionSpec[] = [
  {
    key: 'print',
    label: 'Printing',
    type: 'select',
    options: [
      { value: 'high', label: 'Allowed' },
      { value: 'low', label: 'Low resolution only' },
      { value: 'none', label: 'Not allowed' },
    ],
    default: 'high',
  },
  { key: 'copy', label: 'Allow copying text and images', type: 'checkbox', default: false },
  { key: 'modify', label: 'Allow editing content', type: 'checkbox', default: false },
  { key: 'annot', label: 'Allow comments and annotations', type: 'checkbox', default: false },
  { key: 'forms', label: 'Allow filling form fields', type: 'checkbox', default: true },
  { key: 'assemble', label: 'Allow inserting, rotating and deleting pages', type: 'checkbox', default: false },
];

function permsFrom(o: Record<string, any>): Perms {
  return {
    printing: o.print === 'none' ? false : o.print === 'low' ? 'lowResolution' : 'highResolution',
    copying: !!o.copy,
    modifying: !!o.modify,
    annotating: !!o.annot,
    fillingForms: !!o.forms,
    contentAccessibility: true,
    documentAssembly: !!o.assemble,
  };
}

function permSummary(p: Perms): HTMLElement {
  const yes = (v: any) => badge(v ? 'Allowed' : 'Blocked', v ? 'ok' : 'bad');
  return kv([
    ['Printing', p.printing === false ? badge('Blocked', 'bad') : p.printing === 'lowResolution' ? badge('Low resolution', 'warn') : badge('Allowed', 'ok')],
    ['Copy text & images', yes(p.copying)],
    ['Edit content', yes(p.modifying)],
    ['Comments', yes(p.annotating)],
    ['Fill forms', yes(p.fillingForms)],
    ['Page assembly', yes(p.documentAssembly)],
  ]);
}

async function encryptAndSave(doc: PDFDocument, userPassword: string, ownerPassword: string, permissions: Perms, algorithm: 'AES-256' | 'AES-128') {
  doc.encrypt({ userPassword, ownerPassword, permissions, algorithm });
  return saveLib(doc, { objectStreams: true });
}

function secretBox(label: string, value: string): HTMLElement {
  const inp = input({ value, readonly: true, mono: true });
  return h('div', { class: 'tk-col', style: 'gap:6px' }, h('div', { class: 'tk-label' }, label), h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, inp, copyButton(() => value)));
}

const algo: OptionSpec = {
  key: 'algo',
  label: 'Encryption',
  type: 'select',
  options: [
    { value: 'AES-256', label: 'AES-256 (recommended)' },
    { value: 'AES-128', label: 'AES-128 (for very old readers)' },
  ],
  default: 'AES-256',
};

// ---------------------------------------------------------------------------
const unlock = fileTool({
  accept: PDF_ACCEPT,
  label: 'Drop a protected PDF here or click to choose',
  runLabel: 'Unlock PDF',
  intro: notice('Only remove protection from files you own or are allowed to unlock. You will be asked for the password if the file needs one to open.', 'info'),
  run: async (files, _o, api) => {
    api.progress(null, 'Opening…');
    const src = await PdfSource.open(files[0]);
    if (!src.encrypted) throw new Error('This PDF is not password protected, so there is nothing to unlock.');
    const hadPassword = src.password !== undefined && src.password !== '';
    api.progress(0.5, 'Removing protection…');
    const doc = await src.lib();
    const blob = await saveLib(doc);
    src.destroy();
    return {
      element: resultPanel({
        files: [{ name: outName(files[0].name, '-unlocked'), blob }],
        message: hadPassword ? 'Password removed. The new file opens without a password and has no restrictions.' : 'Restrictions removed. The file had no open password; printing, copying and editing are now allowed.',
        stats: [
          { label: 'Pages', value: src.pageCount },
          { label: 'Size', value: formatBytes(blob.size) },
        ],
      }),
    };
  },
});

// ---------------------------------------------------------------------------
const protect = fileTool({
  accept: PDF_ACCEPT,
  label: 'Drop a PDF to protect or click to choose',
  runLabel: 'Protect PDF',
  options: [
    { key: 'pw', label: 'Password to open the PDF', type: 'text', placeholder: 'At least 4 characters', width: 'lg' },
    { key: 'pw2', label: 'Repeat password', type: 'text', placeholder: 'Type it again', width: 'lg' },
    algo,
    { key: 'restrict', label: 'Also restrict printing, copying and editing', type: 'checkbox', default: false, width: 'full' },
    ...permOptions.map((p) => ({ ...p, showIf: (v: Record<string, any>) => !!v.restrict })),
    { key: 'owner', label: 'Permissions password (optional)', type: 'text', placeholder: 'Leave empty to generate one', showIf: (v) => !!v.restrict, width: 'lg', hint: 'Needed to change the restrictions later.' } as OptionSpec,
  ],
  run: async (files, o, api) => {
    const pw = String(o.pw ?? '');
    if (pw.length < 4) throw new Error('Choose a password with at least 4 characters.');
    if (pw !== String(o.pw2 ?? '')) throw new Error('The two passwords do not match.');
    api.progress(null, 'Opening…');
    const src = await PdfSource.open(files[0]);
    const doc = await src.lib();
    let owner = pw;
    let perms: Perms = { printing: 'highResolution', copying: true, modifying: true, annotating: true, fillingForms: true, contentAccessibility: true, documentAssembly: true };
    let generated = false;
    if (o.restrict) {
      perms = permsFrom(o);
      owner = String(o.owner ?? '').trim();
      if (!owner) {
        owner = randomPassword();
        generated = true;
      }
      if (owner === pw) throw new Error('The permissions password must be different from the open password, otherwise the restrictions have no effect.');
    }
    api.progress(0.6, 'Encrypting…');
    const blob = await encryptAndSave(doc, pw, owner, perms, o.algo);
    src.destroy();
    return {
      element: resultPanel({
        files: [{ name: outName(files[0].name, '-protected'), blob }],
        message: `Protected with ${o.algo}. Keep your password safe: it cannot be recovered.`,
        extra: h('div', { class: 'tk-col' }, o.restrict ? permSummary(perms) : null, generated ? secretBox('Generated permissions password (save it if you may want to lift the restrictions later)', owner) : null),
      }),
    };
  },
});

// ---------------------------------------------------------------------------
const change = fileTool({
  accept: PDF_ACCEPT,
  label: 'Drop a protected PDF here or click to choose',
  runLabel: 'Change password',
  intro: notice('You will be asked for the current password. The new file keeps the same permissions.', 'info'),
  options: [
    { key: 'pw', label: 'New password', type: 'text', placeholder: 'At least 4 characters', width: 'lg' },
    { key: 'pw2', label: 'Repeat new password', type: 'text', width: 'lg' },
    algo,
  ],
  run: async (files, o, api) => {
    const pw = String(o.pw ?? '');
    if (pw.length < 4) throw new Error('Choose a new password with at least 4 characters.');
    if (pw !== String(o.pw2 ?? '')) throw new Error('The two new passwords do not match.');
    api.progress(null, 'Opening…');
    const src = await PdfSource.open(files[0]);
    if (!src.encrypted) throw new Error('This PDF has no password yet. Use Protect PDF to add one.');
    if (src.password === pw) throw new Error('The new password is the same as the current one.');
    // Keep the existing permissions.
    const js = await src.pdfjs();
    const flags = await js.getPermissions();
    const F = pdfjs.PermissionFlag;
    let perms: Perms = { printing: 'highResolution', copying: true, modifying: true, annotating: true, fillingForms: true, contentAccessibility: true, documentAssembly: true };
    let restricted = false;
    if (flags) {
      const has = (f: number) => ((flags as any).has ? (flags as any).has(f) : (flags as any).includes(f));
      perms = {
        printing: has(F.PRINT_HIGH_QUALITY) ? 'highResolution' : has(F.PRINT) ? 'lowResolution' : false,
        copying: has(F.COPY),
        modifying: has(F.MODIFY_CONTENTS),
        annotating: has(F.MODIFY_ANNOTATIONS),
        fillingForms: has(F.FILL_INTERACTIVE_FORMS),
        contentAccessibility: true,
        documentAssembly: has(F.ASSEMBLE),
      };
      restricted = Object.values(perms).some((v) => v === false || v === 'lowResolution');
    }
    const owner = restricted ? randomPassword() : pw;
    api.progress(0.6, 'Encrypting…');
    const doc = await src.lib();
    const blob = await encryptAndSave(doc, pw, owner, perms, o.algo);
    src.destroy();
    return {
      element: resultPanel({
        files: [{ name: outName(files[0].name, '-new-password'), blob }],
        message: 'Password changed. The old password no longer opens the new file.',
        extra: restricted ? h('div', { class: 'tk-col' }, permSummary(perms), secretBox('New permissions password', owner)) : undefined,
      }),
    };
  },
});

// ---------------------------------------------------------------------------
const restrict = fileTool({
  accept: PDF_ACCEPT,
  label: 'Drop a PDF to restrict or click to choose',
  runLabel: 'Apply restrictions',
  intro: notice('Anyone can still open the file, but PDF readers will block the actions you turn off. Restrictions are enforced by the reader software, so they deter casual copying rather than determined attackers.', 'info'),
  options: [
    ...permOptions,
    { key: 'owner', label: 'Permissions password', type: 'text', placeholder: 'Leave empty to generate one', width: 'lg', hint: 'Needed to lift the restrictions later.' },
    algo,
  ],
  run: async (files, o, api) => {
    const perms = permsFrom(o);
    let owner = String(o.owner ?? '').trim();
    let generated = false;
    if (!owner) {
      owner = randomPassword();
      generated = true;
    }
    api.progress(null, 'Opening…');
    const src = await PdfSource.open(files[0]);
    const doc = await src.lib();
    api.progress(0.6, 'Encrypting…');
    const blob = await encryptAndSave(doc, '', owner, perms, o.algo);
    src.destroy();
    return {
      element: resultPanel({
        files: [{ name: outName(files[0].name, '-restricted'), blob }],
        message: 'Restrictions applied. The PDF opens without a password.',
        extra: h('div', { class: 'tk-col' }, permSummary(perms), generated ? secretBox('Generated permissions password (save it to lift the restrictions later)', owner) : null),
      }),
    };
  },
});

/** Mask the password option fields rendered by the factory. */
function masked(mount: ToolMount): ToolMount {
  return (root, ctx) => {
    const r = mount(root, ctx);
    for (const f of root.querySelectorAll('.tk-field')) {
      const label = f.querySelector('.tk-label')?.textContent ?? '';
      const inp = f.querySelector('input[type=text]') as HTMLInputElement | null;
      if (inp && /password/i.test(label)) {
        inp.type = 'password';
        inp.autocomplete = 'new-password';
      }
    }
    return r;
  };
}

export default {
  'pdf-unlock': unlock,
  'pdf-protect': masked(protect),
  'pdf-change-password': masked(change),
  'pdf-restrict': restrict,
};
