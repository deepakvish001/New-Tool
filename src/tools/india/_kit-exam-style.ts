/** Exam form kit: scoped styles and the small line drawings used on empty cards. */
import { h } from '../../lib/ui';
import type { SlotSpec } from './_exam-form';

const CSS = `
.xk{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-xl);min-width:0;scroll-margin-top:calc(var(--header-h) + 12px)}
.xk [hidden]{display:none!important}
.xk h2,.xk h3{margin:0;color:var(--text);outline:0}
.xk h2{font-size:1.3rem;line-height:1.25;letter-spacing:-.01em}
.xk h3{font-size:.95rem;font-weight:650}
.xk p{margin:0}
.xk-steps{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-bottom:1px solid var(--border)}
.xk-steps button{width:100%;height:100%;display:flex;align-items:center;gap:12px;padding:16px 18px;border:0;background:none;font:inherit;text-align:left;color:var(--text-2);cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px;transition:color .15s,background .15s}
.xk-steps li:first-child button{border-top-left-radius:var(--radius-xl)}
.xk-steps li:last-child button{border-top-right-radius:var(--radius-xl)}
.xk-steps button:hover{background:var(--surface-2)}
.xk-steps button[aria-current]{color:var(--text);border-bottom-color:var(--accent)}
.xk-num{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:.85rem;font-weight:650;border:1.5px solid var(--border-strong);color:var(--text-2);transition:background .2s,border-color .2s,color .2s}
.xk-steps [aria-current] .xk-num{border-color:var(--accent);color:var(--accent)}
.xk-steps .done .xk-num{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.xk-steps .fix .xk-num{background:var(--warning-soft);border-color:var(--warning);color:var(--warning)}
.xk-steps b{display:block;font-size:.9rem;font-weight:650;line-height:1.3}
.xk-steps small{display:block;font-size:.78rem;color:var(--text-3);line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.xk-steps button>span:last-child{min-width:0}
.xk-body{padding:26px 24px 30px;display:flex;flex-direction:column;gap:22px;min-width:0}
.xk-step{display:flex;flex-direction:column;gap:22px;min-width:0;animation:xk-in .22s ease-out}
@keyframes xk-in{from{opacity:0;transform:translateY(6px)}}
.xk-head{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:12px 20px}
.xk-head>div:first-child{flex:1 1 320px;min-width:0}
.xk-head p{color:var(--text-2);font-size:.92rem;margin-top:5px;max-width:64ch}
.xk-foot{display:flex;align-items:center;gap:12px;padding:16px 24px;border-top:1px solid var(--border)}
.xk-foot .xk-next{margin-left:auto}
.xk-note{font-size:.84rem;color:var(--text-2);line-height:1.5}
.xk-search{position:relative}
.xk-search>.icon{position:absolute;left:15px;top:50%;transform:translateY(-50%);width:18px;height:18px;color:var(--text-3);pointer-events:none}
.xk-search .tk-input{height:50px;padding-left:44px;font-size:1rem;border-radius:12px}
.xk-exams{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.xk-exam{display:flex;flex-direction:column;gap:3px;padding:14px 16px;border:1px solid var(--border);border-radius:12px;background:var(--surface);font:inherit;text-align:left;cursor:pointer;color:var(--text);min-width:0;transition:border-color .15s,background .15s}
.xk-exam:hover{border-color:var(--accent);background:var(--accent-soft)}
.xk-exam b{font-size:1rem;font-weight:650}
.xk-exam>span{font-size:.84rem;color:var(--text-2)}
.xk-exam.own{grid-column:1/-1;border-style:dashed;border-color:var(--border-strong)}
.xk-trust{display:inline-flex;align-items:center;gap:6px;font-size:.78rem;font-weight:550;color:var(--text-3);margin-top:5px}
.xk-trust::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--border-strong);flex:none}
.xk-trust.full{color:var(--success)}.xk-trust.full::before{background:var(--success)}
.xk-trust.part{color:var(--info)}.xk-trust.part::before{background:var(--info)}
.xk-trust.none{color:var(--warning)}.xk-trust.none::before{background:var(--warning)}
.xk-two{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:28px;align-items:start}
.xk-col{display:flex;flex-direction:column;gap:14px;min-width:0}
.xk-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;min-height:34px}
.xk-list{border:1px solid var(--border);border-radius:12px;overflow:hidden}
.xk-list>*+*{border-top:1px solid var(--border)}
.xk-need{display:flex;align-items:center;gap:14px;padding:12px 14px}
.xk-need>div:nth-child(2){flex:1;min-width:0}
.xk-need b{font-size:.92rem;font-weight:650}
.xk-need p{font-size:.84rem;color:var(--text-2);line-height:1.4}
.xk-need>strong{font-size:.88rem;font-weight:650;white-space:nowrap;font-variant-numeric:tabular-nums}
.xk-opt{font-size:.75rem;font-weight:550;color:var(--text-3);margin-left:8px}
.xk-art{flex:none;width:40px;height:40px;border-radius:10px;display:grid;place-items:center;background:var(--accent-soft);color:var(--accent)}
.xk-art svg{width:26px;height:26px}
.xk-edit{padding:14px;display:flex;flex-direction:column;gap:10px}
.xk-edit.off{background:var(--surface-2)}
.xk-fields{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.xk-side{background:var(--surface-2);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:12px;font-size:.88rem;line-height:1.5;color:var(--text-2)}
.xk-side dl{margin:0;display:grid;gap:10px}
.xk-side dt{font-size:.78rem;color:var(--text-3)}
.xk-side dd{margin:1px 0 0;color:var(--text)}
.xk-side ul{margin:8px 0 0;padding-left:18px;display:grid;gap:6px}
.xk-side summary{cursor:pointer;font-weight:600;color:var(--text)}
.xk-line{border-top:1px solid var(--border);padding-top:22px}
.xk-details{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:14px}
.xk-age{display:flex;align-items:baseline;gap:4px 12px;flex-wrap:wrap;padding:12px 16px;border-radius:12px;background:var(--accent-soft);color:var(--text-2);font-size:.88rem}
.xk-age b{font-size:1.05rem;font-weight:650;color:var(--text)}
.xk-tray{border:1px solid var(--accent);border-radius:12px;background:var(--accent-soft);padding:16px;display:flex;flex-direction:column;gap:12px;animation:xk-in .22s ease-out}
.xk-sort{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:8px}
.xk-sort>div{display:flex;align-items:center;gap:10px;background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:8px;min-width:0}
.xk-sort img{width:46px;height:46px;border-radius:6px;object-fit:cover;flex:none;background:var(--surface-3)}
.xk-sort>div>div{flex:1;min-width:0;display:grid;gap:4px}
.xk-sort span{font-size:.78rem;color:var(--text-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.xk-sort .tk-select{height:34px;padding-block:0;font-size:.85rem}
.xk-cards{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,300px);justify-content:start;gap:10px}
.xk-card{display:flex;align-items:center;gap:12px;padding:10px;border:1px solid var(--border);border-radius:12px;background:var(--surface);font:inherit;text-align:left;color:var(--text);cursor:pointer;min-width:0;transition:border-color .15s,box-shadow .15s}
.xk-card:hover{border-color:var(--border-strong)}
.xk-card[aria-pressed=true]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
.xk-pic{position:relative;flex:none;width:58px;height:58px;border-radius:8px;display:grid;place-items:center;overflow:hidden;background:var(--surface-2);color:var(--text-3)}
.xk-pic svg{width:32px;height:32px}
.xk-pic img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.xk-card>div:last-child{min-width:0;display:grid;gap:2px}
.xk-card b{font-size:.9rem;font-weight:650;line-height:1.3}
.xk-card span{font-size:.78rem;color:var(--text-3);line-height:1.35}
.xk-st{display:inline-flex;align-items:center;gap:5px;font-weight:600}
.xk-st .icon{width:14px;height:14px;flex:none}
.xk .xk-st.ok{color:var(--success)}.xk .xk-st.warn{color:var(--warning)}.xk .xk-st.bad{color:var(--danger)}
.xk-editor{display:grid;grid-template:auto 1fr/minmax(0,1fr) 320px;gap:24px;align-items:start}
.xk-res{grid-area:1/2/3/3}
.xk-set .tk-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 22px;align-items:start}
.xk-set .tk-field.is-check{grid-column:1/-1}
.xk-editor .ia-stage{min-height:260px;border-radius:12px;padding-bottom:34px}
.xk-tools{display:flex;flex-wrap:wrap;gap:6px}
.xk-result{display:grid;place-items:center;padding:16px;border-radius:12px;background:var(--surface-2);min-height:150px}
.xk-result img{max-width:100%;max-height:230px;display:block;border:1px solid var(--border)}
.xk-checks{display:grid;gap:0;font-size:.86rem}
.xk-checks>div{display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--border)}
.xk-checks>div>span:nth-child(2){flex:1;color:var(--text-2)}
.xk-checks>div>b{font-weight:600;text-align:right;font-variant-numeric:tabular-nums}
.xk-checks .xk-st .icon{width:17px;height:17px}
.xk-drop .tk-drop{min-height:270px;background:var(--surface-2);border-width:1.5px}
.xk-drop .tk-drop-icon svg:not(.icon){width:34px;height:34px}
.xk-drop .tk-drop-icon{width:64px;height:64px;border-radius:16px}
.xk-docset{display:flex;flex-wrap:wrap;align-items:flex-start;gap:14px 24px}
.xk-docset>.tk-btn{align-self:flex-end;margin-bottom:3px}
.xk-problem{font-size:.84rem;font-weight:550;color:var(--danger)}
.xk-opening{display:flex;align-items:center;gap:10px;padding:11px 14px;border-radius:10px;background:var(--accent-soft);color:var(--text);font-size:.88rem;overflow-wrap:anywhere;animation:xk-in .2s .2s ease-out backwards}
.xk-opening .spinner{width:16px;height:16px;flex:none}
.xk-docset .tk-field{flex:0 0 auto;max-width:100%}
.xk .tk-drop-icon{flex:none}
.xk-kb{display:flex;align-items:center;gap:8px}
.xk-kb .tk-input{width:92px}
.xk-chip{height:32px;padding:0 11px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--text-2);font:inherit;font-size:.82rem;font-weight:600;cursor:pointer}
.xk-chip:hover{border-color:var(--border-strong);color:var(--text)}
.xk-chip[aria-pressed=true]{background:var(--accent-soft);border-color:var(--accent);color:var(--accent)}
.xk-doc{display:grid;grid-template-columns:160px minmax(0,1fr);gap:18px;padding:16px}
.xk-pages{display:flex;flex-wrap:wrap;gap:8px;align-content:flex-start;max-height:260px;overflow:auto}
.xk-page{width:76px;border:1px solid var(--border);border-radius:8px;overflow:hidden;background:var(--surface)}
.xk-page>div:first-child{height:84px;display:grid;place-items:center;background:var(--surface-2);overflow:hidden}
.xk-pages.one .xk-page{width:128px}
.xk-pages.one .xk-page>div:first-child{height:140px}
.xk-pages.one .xk-page img{max-width:126px;max-height:138px}
.xk-page img{max-width:74px;max-height:82px;transition:transform .2s}
.xk-page>div:last-child{display:flex;border-top:1px solid var(--border)}
.xk-page button{flex:1;height:32px;border:0;background:none;color:var(--text-2);cursor:pointer;display:grid;place-items:center}
.xk-page button:hover{background:var(--surface-2);color:var(--text)}
.xk-page .icon{width:15px;height:15px}
.xk-docopts{display:grid;grid-template-columns:repeat(auto-fit,minmax(116px,1fr));gap:12px}
.xk-docopts .tk-field:nth-child(-n+2){grid-column:span 2}
.xk-docopts .tk-seg{align-self:flex-start}
.xk-out{display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap;font-size:.86rem;color:var(--text-2)}
.xk-out b{color:var(--text);font-weight:600;overflow-wrap:anywhere}
.xk-ready{display:flex;flex-wrap:wrap;align-items:center;gap:16px 24px;padding:20px;border-radius:14px;background:var(--surface-2)}
.xk-ready.ok{background:var(--success-soft)}
.xk-ready>div:first-child{flex:1 1 280px;min-width:0}
.xk-ready p{font-size:.9rem;color:var(--text-2);margin-top:4px}
.xk-rows{border:1px solid var(--border);border-radius:12px;overflow:hidden}
.xk-row{display:grid;grid-template-columns:52px minmax(0,1.7fr) minmax(0,1fr) minmax(0,.7fr) minmax(0,1fr) 84px 84px;gap:14px;align-items:center;padding:10px 14px;font-size:.87rem;font-variant-numeric:tabular-nums}
.xk-row+.xk-row{border-top:1px solid var(--border)}
.xk-row.hd{font-size:.78rem;color:var(--text-3);padding-block:9px;background:var(--surface-2)}
.xk-row .xk-pic{width:52px;height:52px}
.xk-row b{font-weight:600;overflow-wrap:anywhere;display:block;line-height:1.35}
.xk-row small{display:block;font-size:.79rem;color:var(--text-3);line-height:1.4}
.xk-row small.bad{color:var(--danger)}.xk-row small.warn{color:var(--warning)}
.xk-row .sum{display:none}
.xk-acts{display:flex;justify-content:flex-end;gap:2px}
.xk-final{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px;align-items:start}
.xk.over{outline:2px solid var(--accent);outline-offset:3px}
@media (max-width:900px){
.xk-two,.xk-final{grid-template-columns:minmax(0,1fr);gap:22px}
.xk-exams{grid-template-columns:repeat(2,minmax(0,1fr))}
.xk-editor{grid-template-columns:minmax(0,1fr)}
.xk-res{grid-area:auto}
.xk-row{grid-template-columns:52px minmax(0,1fr) auto;gap:2px 12px;padding:12px}
.xk-row.hd,.xk-row>.val{display:none}
.xk-row .sum{display:block;color:var(--text-2)}
.xk-row>:nth-child(1){grid-area:1/1/3/2;align-self:start}.xk-row>:nth-child(2){grid-area:1/2/3/3}
.xk-row>.res{grid-area:1/3;justify-self:end}.xk-row>.xk-acts{grid-area:2/3}
}
@media (max-width:640px){
.xk{border-radius:var(--radius-lg)}
.xk-steps button{flex-direction:column;gap:6px;padding:12px 4px 11px;text-align:center}
.xk-steps small{display:none}
.xk-steps b{font-size:.78rem}
.xk-steps button>span:last-child{width:100%}
.xk-body{padding:20px 14px 24px}
.xk-foot{padding:14px;gap:8px}
.xk-set .tk-options{grid-template-columns:minmax(0,1fr)}
.xk-wide{display:none}
.xk-foot .xk-next{min-width:112px}
.xk h2{font-size:1.18rem}
.xk-exam{padding:12px}
.xk-details{grid-template-columns:repeat(2,minmax(0,1fr))}
.xk-details>:first-child{grid-column:1/-1}
.xk-cards{grid-auto-flow:row;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.xk-card{gap:9px;padding:8px}
.xk-card .xk-pic{width:42px;height:42px}
.xk-card .xk-pic svg{width:26px;height:26px}
.xk-card .xk-kbs{display:none}
.xk-drop .tk-drop{min-height:220px}
.xk-editor .xk-tools{gap:4px;flex-wrap:nowrap}
.xk-editor .xk-tools .tk-btn{padding-inline:7px;gap:5px;flex:none}
.xk-docset .xk-kb{flex-basis:100%}
.xk-docset .tk-row{gap:6px}
.xk-chip{padding:0 7px;height:36px}
.xk-docopts .tk-field:last-child{grid-column:1/-1}
.xk-doc{grid-template-columns:minmax(0,1fr);padding:14px}
.xk-pages{flex-wrap:nowrap;overflow-x:auto}
.xk-page{flex:none}
.xk-page button{height:38px}
.xk-ready .tk-btn{width:100%}
.xk-need{gap:10px;padding:12px}
}
@media (pointer:coarse){.xk .ia-stage{touch-action:pan-y}.xk .ia-crop .ia-hd{width:20px;height:20px;margin:-10px 0 0 -10px}}
`;
export function styles() {
  if (document.getElementById('xk-styles')) return;
  document.head.append(h('style', { id: 'xk-styles' }, CSS));
}

const PATHS: Record<SlotSpec['kind'] | 'doc', string> = {
  photo: '<rect x="6" y="3" width="20" height="26" rx="2.5"/><circle cx="16" cy="13" r="4.2"/><path d="M8.6 28.6c.5-5 3.3-7.6 7.4-7.6s6.9 2.6 7.4 7.6"/>',
  signature: '<path d="M4 20.5c3.6-1.2 7.4-9.6 5.4-11.4-1.7-1.5-3.6 5-2.4 9 1 3.4 3.6 1.6 5-1.2.8-1.6 1.6-2.6 2.3-2.3 1.3.5-.6 4.3 1 4.6 1.5.3 2.3-3.4 3.8-3.2 1.2.2.2 2.6 1.6 2.8 1.6.2 2.6-1.9 5.3-1.6"/><path d="M5 26h22" stroke-dasharray="2 2.6"/>',
  thumb: '<path d="M8 24.5c-1.3-3-1.7-6-1.7-9.2C6.300 9 10.400 4.500 16 4.500S25.700 9 25.700 15.300c0 2.400-.2 4.600-.8 6.800"/><path d="M11 27.300c-1.200-3.600-1.700-7.400-1.700-11.500 0-4.700 2.700-8 6.700-8s6.700 3.300 6.700 8c0 3.700-.5 7.200-1.700 10.400"/><path d="M14.500 28c-1.300-3.700-2-7.700-2-12 0-3 1.300-5 3.500-5s3.500 2 3.500 5c0 4-.6 8-1.800 11.800"/><path d="M16 15v7"/>',
  document: '<path d="M4 9h24M4 14.500h20M4 20h24M4 25.500h13"/><path d="M4 9c1-1.600 2-1.600 3 0s2 1.600 3 0 2-1.600 3 0"/>',
  doc: '<path d="M7 3.500h12.500L25 9v19.500H7z"/><path d="M19.500 3.500V9H25M11 14h10M11 18h10"/><circle cx="19.500" cy="23.500" r="2"/>',
};
/** Line drawing for a kind of file. */
export const art = (k: keyof typeof PATHS): HTMLElement =>
  h('span', { style: 'display:contents', 'aria-hidden': 'true', html: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${PATHS[k]}</svg>` });
