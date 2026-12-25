/** Shop kit: styles and the small controls every step shares. */
import { h, button, field, icon, input, segmented, select, setChildren, toast, copyText, type Child } from '../../lib/ui';
import { injectStyle } from '../utilities/_kit';
import { RECEIPT_CSS } from './_kit-shop-paint';
import { parseMoney, plain, waLink, waNumber } from './_kit-shop-core';
import type { ShopStore } from './_kit-shop-store';

export type StepId = 'shop' | 'items' | 'bill' | 'khata' | 'print' | 'today' | 'files';
export interface App {
  store: ShopStore;
  signal: AbortSignal;
  /** Open a step. `arg` can name a bill, a customer or a day. */
  go(step: StepId, arg?: string): void;
  /** The current step now shows this bill (after saving it), so back and reload find it again. */
  opened(arg: string): void;
  /** Data changed: update the stepper. */
  refresh(): void;
}
export type View = (app: App, arg?: string) => HTMLElement;

injectStyle(
  'shop-kit',
  `
.sk{display:flex;flex-direction:column;gap:14px}
.sk h2,.sk h3{margin:0}
.sk h2{font-family:var(--display);font-size:1.3rem;letter-spacing:-.02em}
.sk-steps{list-style:none;margin:0;padding:6px;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-lg)}
.sk-steps button{all:unset;box-sizing:border-box;cursor:pointer;width:100%;height:100%;display:grid;grid-template-columns:28px minmax(0,1fr);column-gap:9px;align-items:center;padding:9px 10px;border-radius:var(--radius);transition:background .15s}
.sk-steps button:hover{background:var(--surface-2)}
.sk-steps button:focus-visible,.sk-tile:focus-visible,.sk-pick:focus-visible{box-shadow:var(--ring)}
.sk-steps .n{grid-row:1/3;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-size:.8rem;font-weight:700;background:var(--surface-3);color:var(--text-2);transition:background .2s,color .2s}
.sk-steps .n .icon{font-size:15px}
.sk-steps .t{font-weight:650;font-size:.88rem;line-height:1.25;color:var(--text)}
.sk-steps .s{font-size:.72rem;line-height:1.3;color:var(--text-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sk-steps [data-state=done] .n{background:var(--accent-soft);color:var(--accent)}
.sk-steps [data-state=warn] .n{background:var(--warning-soft);color:var(--warning)}
.sk-steps button[aria-current=step]{background:var(--accent-soft)}
.sk-steps [aria-current=step] .n{background:var(--accent);color:var(--accent-ink)}
@media (max-width:1040px){
.sk-steps button{grid-template-columns:minmax(0,1fr);justify-items:center;padding:8px 2px;row-gap:4px}
.sk-steps .n{grid-row:auto}
.sk-steps .t{font-size:.72rem}
.sk-steps .s{display:none}
}
.sk-demo{display:flex;align-items:center;gap:8px 10px;padding:8px 8px 8px 14px;border-radius:var(--radius);background:var(--accent-soft);font-size:.86rem;color:var(--text-2)}
.sk-demo>.icon{flex:none;color:var(--accent);font-size:18px}
.sk-demo b{color:var(--text)}
.sk-demo span{flex:1;min-width:0}
.sk-demo .tk-btn{flex:none}
.sk-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:10px 16px}
.sk-head p{margin:3px 0 0;color:var(--text-2);font-size:.9rem;max-width:62ch}
.sk-view{display:flex;flex-direction:column;gap:14px;animation:sk-in .22s ease-out}
@keyframes sk-in{from{opacity:0;transform:translateY(6px)}}
.sk-split{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(300px,1fr);gap:14px;align-items:start}
.sk-split.even{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.sk-split.left{grid-template-columns:minmax(280px,.8fr) minmax(0,1.5fr)}
@media (min-width:901px){.sk-stick{position:sticky;top:calc(var(--header-h) + 12px)}}
@media (max-width:900px){.sk-split,.sk-split.even,.sk-split.left{grid-template-columns:minmax(0,1fr)}}
.sk-ok{display:inline-flex;align-items:center;gap:9px}
.sk-ok .icon{color:var(--success);font-size:1.45rem;animation:sk-pop .35s ease-out}
@keyframes sk-pop{0%{transform:scale(.4);opacity:0}70%{transform:scale(1.12)}}
.sk-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
.sk-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.sk :is(.tk-col,.sk-view)>div:empty{display:none}
.sk .tk-stats{grid-template-columns:repeat(2,minmax(0,1fr))}
@media (min-width:901px){.sk .tk-stats{grid-template-columns:1.5fr repeat(4,1fr)}.sk .tk-stats>.big{grid-column:auto}}
.sk-nums :is(th,td):not(:first-child){text-align:right;font-variant-numeric:tabular-nums}
.sk .tk-notice:has(.tk-btn){align-items:center}
.sk .tk-notice:has(.tk-btn)>.icon{margin-top:0}
.sk .tk-textarea{min-height:0}
.sk .tk-input[aria-invalid=true]{border-color:var(--danger);background:var(--danger-soft)}
.sk-msg{font-size:.78rem;color:var(--text-3)}
.sk-msg.bad{color:var(--danger)}.sk-msg.ok{color:var(--success)}
.sk-search{position:relative}
.sk-search .tk-input{height:46px;font-size:1rem;padding-left:40px}
.sk-search>.icon{position:absolute;left:13px;top:23px;transform:translateY(-50%);color:var(--text-3);font-size:18px;pointer-events:none}
.sk-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px}
.sk-tile{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;gap:4px;min-height:58px;padding:9px 11px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);transition:border-color .15s,background .15s,transform .08s}
.sk-tile:hover{border-color:var(--accent);background:var(--accent-soft)}
.sk-tile:active{transform:scale(.98)}
.sk-tile b{font-size:.86rem;font-weight:600;line-height:1.25;overflow-wrap:anywhere}
.sk-tile span{font-size:.8rem;color:var(--text-2);font-variant-numeric:tabular-nums}
.sk-tile.new{border-style:dashed;border-color:var(--border-strong)}
.sk-line{display:grid;grid-template-columns:minmax(0,1fr) 126px 96px 92px 30px;gap:8px;align-items:center;padding:10px 0;border-top:1px solid var(--border)}
.sk-line:first-child{border-top:0;padding-top:0}
.sk-line .nm{min-width:0}
.sk-line .nm .tk-input{border-color:transparent;padding:0 6px;margin-left:-6px;font-weight:600;height:32px;width:calc(100% + 6px);background:transparent}
.sk-line .nm .tk-input:hover,.sk-line .nm .tk-input:focus{border-color:var(--border-strong);background:var(--surface)}
.sk-line .sub{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;font-size:.76rem;color:var(--text-3)}
.sk-line .sub select{all:unset;box-sizing:border-box;cursor:pointer;font-size:.76rem;color:var(--text-2);border-bottom:1px dashed var(--border-strong);line-height:1.5}
@supports (field-sizing:content){.sk-line .sub select{field-sizing:content}}
.sk-line .sub select:focus-visible{box-shadow:var(--ring)}
.sk-line .amt{text-align:right;font-weight:650;font-variant-numeric:tabular-nums}
.sk-step{display:grid;grid-template-columns:34px minmax(0,1fr) 34px;border:1px solid var(--border);border-radius:9px;overflow:hidden;height:38px;background:var(--surface)}
.sk-step:focus-within{border-color:var(--accent);box-shadow:var(--ring)}
.sk-step button{all:unset;cursor:pointer;display:grid;place-items:center;color:var(--text-2);background:var(--surface-2)}
.sk-step button:hover{color:var(--accent)}
.sk-step .tk-input{border:0;border-radius:0;height:100%;text-align:center;padding:0 2px;box-shadow:none}
@media (max-width:640px){
.sk-line{grid-template-columns:126px minmax(0,1fr) auto 30px;gap:8px}
.sk-line .nm{grid-column:1/4;grid-row:1}
.sk-line>.tk-btn{grid-column:4;grid-row:1}
.sk-line .amt{grid-column:3/5}
}
.sk-sum{display:flex;flex-direction:column;gap:5px;font-size:.9rem;font-variant-numeric:tabular-nums}
.sk-sum>div{display:flex;justify-content:space-between;gap:12px;color:var(--text-2)}
.sk-sum .total{align-items:baseline;border-top:1px solid var(--border);padding-top:8px;margin-top:3px;color:var(--text);font-weight:700}
.sk-sum .total span:last-child{font-size:1.9rem;letter-spacing:-.03em;color:var(--accent);font-family:var(--display)}
.sk-qr{display:flex;align-items:center;gap:14px;padding:12px;border-radius:var(--radius);background:var(--surface-2)}
.sk-qr canvas{width:116px;height:116px;border-radius:8px;flex:none;image-rendering:pixelated}
.sk-qr b{display:block;font-size:1.02rem}
.sk-qr span{font-size:.8rem;color:var(--text-2);overflow-wrap:anywhere}
.sk-pay{display:grid;grid-template-columns:repeat(4,1fr);width:100%}
.sk-pay button{padding:8px 4px!important}
.sk-paper{background:var(--surface-3);border-radius:var(--radius);padding:18px 12px;display:flex;flex-direction:column;align-items:center;gap:12px;overflow:auto;max-height:78vh}
.sk-paper .sk-rcpt{box-shadow:0 2px 14px rgba(0,0,0,.22);flex:none;zoom:1.25}
.sk-paper canvas{width:100%;height:auto;box-shadow:0 2px 14px rgba(0,0,0,.22);flex:none;background:#fff}
.sk-paper.fit canvas{width:auto;max-width:100%;max-height:calc(78vh - 40px)}
.sk-rows{display:flex;flex-direction:column}
.sk-pick{all:unset;box-sizing:border-box;width:100%;cursor:pointer;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;padding:10px 12px;border-radius:var(--radius);align-items:center}
.sk-pick+.sk-pick,.sk-rows>.sk-item+.sk-item{border-top:1px solid var(--border);border-radius:0}
.sk-pick:hover{background:var(--surface-2)}
.sk-pick[aria-pressed=true]{background:var(--accent-soft);border-radius:var(--radius)}
.sk-pick b,.sk-item b{font-weight:600;overflow-wrap:anywhere}
.sk-pick small,.sk-item small{color:var(--text-3);font-size:.78rem;overflow-wrap:anywhere}
.sk-num{font-variant-numeric:tabular-nums;font-weight:650;text-align:right;white-space:nowrap}
.sk-num.due{color:var(--danger)}.sk-num.got{color:var(--success)}
.sk-item{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:2px 10px;padding:9px 2px;align-items:center}
.sk-item>div:first-child{min-width:0;display:flex;flex-direction:column}
.sk-item .void{text-decoration:line-through;color:var(--text-3)}
.sk-big{font-family:var(--display);font-size:2.1rem;font-weight:750;letter-spacing:-.03em;line-height:1.1;font-variant-numeric:tabular-nums}
.sk-empty{display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;padding:34px 16px;color:var(--text-2)}
.sk-empty>.icon{font-size:30px;color:var(--text-3)}
.sk-empty p{margin:0;max-width:44ch}
.sk-checks{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:7px;font-size:.86rem;color:var(--text-2)}
.sk-checks li{display:grid;grid-template-columns:18px minmax(0,1fr);gap:8px}
.sk-checks .icon{font-size:16px;margin-top:3px;color:var(--text-3)}
.sk-checks .ok .icon{color:var(--success)}.sk-checks .bad .icon{color:var(--warning)}
.sk-out{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 14px;padding:14px 0;border-top:1px solid var(--border);align-items:start}
.sk-out:first-child{border-top:0;padding-top:0}
.sk-out h3{font-size:.95rem;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.sk-out small{color:var(--text-3)}
.sk-out .sk-checks{margin-top:7px;font-size:.82rem;gap:4px}
.sk-bar{height:8px;border-radius:9px;background:var(--surface-3);overflow:hidden}
.sk-bar i{display:block;height:100%;border-radius:9px;background:var(--accent);transition:width .35s ease-out}
.sk-mode{display:grid;grid-template-columns:62px minmax(0,1fr) minmax(76px,auto);gap:10px;align-items:center;font-size:.88rem;padding:5px 0}
.sk-logo{width:58px;height:58px;border:1px dashed var(--border-strong);border-radius:var(--radius);display:grid;place-items:center;color:var(--text-3);overflow:hidden;flex:none;background:var(--surface-2)}
.sk-logo img{width:100%;height:100%;object-fit:contain;background:#fff}
.sk-sw{width:34px;height:34px;border-radius:50%;border:2px solid var(--surface);outline:2px solid transparent;box-shadow:0 0 0 1px var(--border-strong);cursor:pointer;padding:0}
.sk-sw[aria-pressed=true]{outline-color:var(--accent)}
.sk-next{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap}
.sk-next .tk-btn{flex-direction:row-reverse}
@media (max-width:640px){.sk-next .tk-btn{flex:1;height:46px}}
.sk-dock{position:fixed;left:12px;right:12px;z-index:55;display:none;align-items:center;justify-content:space-between;gap:12px;padding:8px 8px 8px 16px;border-radius:var(--radius-lg);background:var(--surface);border:1px solid var(--border-strong);box-shadow:0 8px 28px rgba(0,0,0,.22);transition:opacity .18s,transform .18s}
.sk-dock.off{opacity:0;transform:translateY(12px);pointer-events:none;visibility:hidden}
.sk-dock small{display:block;font-size:.74rem;color:var(--text-3);line-height:1.3}
.sk-dock b{font-family:var(--display);font-size:1.25rem;line-height:1.2;font-variant-numeric:tabular-nums}
@media (max-width:900px){.sk-dock{display:flex}}
.sk details>summary{cursor:pointer;font-weight:600;font-size:.86rem;color:var(--text-2);padding:6px 0}
.sk details[open]>summary{margin-bottom:6px}
.sk-scroll{max-height:560px;overflow:auto;margin:0 -6px;padding:0 6px}
.sk-tags{display:grid;grid-template-columns:22px minmax(0,1fr) 126px;gap:4px 10px;align-items:center;padding:7px 0;border-top:1px solid var(--border)}
.sk-tags input[type=checkbox]{width:17px;height:17px;accent-color:var(--accent);margin:0}
${RECEIPT_CSS}`,
);

export const head = (title: Child, text: string, ...actions: Child[]) => h('div', { class: 'sk-head' }, h('div', null, h('h2', null, title), h('p', null, text)), actions.length ? h('div', { class: 'tk-row' }, ...actions) : null);
export const empty = (ic: string, text: string, ...actions: Child[]) => h('div', { class: 'sk-empty' }, icon(ic), h('p', null, text), actions.length ? h('div', { class: 'tk-row', style: 'justify-content:center' }, ...actions) : null);

export interface Check {
  ok: boolean;
  label: string;
}
export const checks = (list: Check[]) => h('ul', { class: 'sk-checks' }, list.map((c) => h('li', { class: c.ok ? 'ok' : 'bad' }, icon(c.ok ? 'circle-check' : 'circle-exclamation-point'), h('span', null, h('span', { class: 'sr-only' }, c.ok ? 'OK: ' : 'Check: '), c.label))));

export const invalid = (el: HTMLElement, bad: boolean) => (bad ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid'));
/** Rupee box. Calls back with paise, or null while the text is not an amount. */
export function moneyBox(value: number | null, onInput: (p: number | null) => void, o: { label?: string; placeholder?: string; optional?: boolean } = {}): HTMLInputElement {
  const el = input({
    value: value === null || (o.optional && !value) ? '' : plain(value),
    placeholder: o.placeholder,
    attrs: { inputmode: 'decimal', autocomplete: 'off', 'aria-label': o.label },
    onInput: (s) => {
      const p = s.trim() ? parseMoney(s) : o.optional ? 0 : null;
      invalid(el, p === null);
      onInput(p);
    },
  });
  el.addEventListener('focus', () => el.select());
  return el;
}
/** Move to the first box that needs fixing. True when there is one. */
export function focusInvalid(root: HTMLElement, msg: string): boolean {
  // A box that is not in use right now (for example the udhaar part of a cash bill) does not count.
  const el = [...root.querySelectorAll<HTMLElement>('[aria-invalid=true]')].find((x) => !x.closest('[hidden]'));
  if (!el) return false;
  el.closest('details')?.setAttribute('open', '');
  toast(msg, 'error');
  el.focus();
  return true;
}

/** Delete-style button that asks once more in place. */
export function sureButton(label: string, sure: string, fn: () => void | Promise<void>, o: { icon?: string; size?: 'sm' | 'md'; title?: string; solid?: boolean } = {}): HTMLButtonElement {
  let armed = false;
  let timer = 0;
  const b = button(label, { icon: o.icon, size: o.size ?? 'sm', variant: o.solid ? undefined : 'ghost', title: o.title });
  const kids = [...b.childNodes];
  const cls = b.className;
  b.addEventListener('click', async () => {
    if (!armed) {
      armed = true;
      b.className = cls.replace(' ghost', '').replace(' icon-only', '') + ' danger';
      setChildren(b, sure);
      timer = window.setTimeout(reset, 4000);
      return;
    }
    reset();
    try {
      await fn();
    } catch (e: any) {
      toast(e?.message ?? String(e), 'error', 4000);
    }
  });
  const reset = () => {
    clearTimeout(timer);
    armed = false;
    b.className = cls;
    b.replaceChildren(...kids);
  };
  return b;
}

/** Run a save and report a storage problem instead of failing silently. */
export async function attempt(fn: () => Promise<unknown>): Promise<boolean> {
  try {
    await fn();
    return true;
  } catch (e: any) {
    console.warn(e);
    toast(e?.message ?? String(e), 'error', 5000);
    return false;
  }
}

/** WhatsApp (opens wa.me with the text filled in), the phone's own share sheet, and copy. */
export function shareButtons(text: () => string, phone: () => string, size?: 'sm'): HTMLElement[] {
  const wa = button('WhatsApp', { icon: 'phone', size, title: 'Opens WhatsApp with the message ready. You press send.', onClick: () => window.open(waLink(phone(), text()), '_blank', 'noopener') });
  const copy = button('Copy text', { icon: 'copy', size, variant: 'ghost', onClick: async () => (await copyText(text()), toast('Message copied')) });
  const out = [wa];
  if (typeof navigator.share === 'function')
    out.push(
      button('Share', {
        icon: 'share-2',
        size,
        onClick: () => navigator.share({ text: text() }).catch((e) => e?.name === 'AbortError' || toast('Sharing did not work here. Use Copy text.', 'error')),
      }),
    );
  return [...out, copy];
}
export const waHint = (phone: string) => (waNumber(phone) ? `WhatsApp opens a chat with ${phone.trim()}.` : 'No mobile number: WhatsApp will let you choose the chat.');

export function pickSeg<T extends string>(label: string, options: { value: T; label: string }[], value: T, onChange: (v: T) => void): HTMLElement {
  return field(label, segmented(options, { value, onChange: (v) => onChange(v as T) }));
}
export { select };

/** Shrink a chosen picture so the shop profile stays small. */
export async function logoData(img: HTMLImageElement): Promise<string> {
  const s = Math.min(1, 480 / img.naturalWidth, 240 / img.naturalHeight);
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round((img.naturalWidth || 480) * s));
  c.height = Math.max(1, Math.round((img.naturalHeight || 240) * s));
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/png');
}

/** Read a chosen text file, refusing the ones that would only hang the page. */
export async function textOf(f: File, maxMb = 20): Promise<string> {
  if (f.size > maxMb * 1048576) throw new Error(`This file is ${Math.round(f.size / 1048576)} MB. The limit is ${maxMb} MB, so it is probably not the right one.`);
  const b = new Uint8Array(await f.arrayBuffer());
  if (b[0] === 0x50 && b[1] === 0x4b) throw new Error('This is an Excel or ZIP file. In Excel or Google Sheets, save it as CSV and choose that file.');
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(b);
  } catch {
    if (b.subarray(0, 4000).includes(0)) throw new Error('This is not a text file.');
    return new TextDecoder('windows-1252').decode(b); // plain "CSV" from older Excel
  }
}
