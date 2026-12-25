/** Wording of the rent agreement in English and Hindi. Terms are "heading, then text", so they can be edited as plain text. */
import { rupeesInWords } from '../india/_words';
import { blank, day, type Lang } from './_papers-letters';

export type R = Record<string, any>;
export interface Agreement {
  title: string;
  intro: string;
  parties: string[];
  agreed: string;
  /** Terms separated by empty lines; the first line of each is its heading. */
  terms: string;
  end: string;
  fittings: { title: string; head: [string, string, string]; rows: [string, string, string][] };
  signs: { landlord: string; tenant: string; witness: string; sign: string; name: string; address: string; page: string };
}
export const TITLES = { landlord: ['मकान मालिक', 'Landlord'], owner: ['मालिक', 'Landlord'], tenant: ['किराएदार', 'Tenant'] };

/** Last day of a period of n months. */
export function endDate(start: string, months: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(start ?? '');
  if (!m || !Number.isFinite(months) || months < 1) return '';
  const [y, mo, d] = [+m[1], +m[2] - 1 + Math.round(months), +m[3]];
  const last = new Date(y, mo + 1, 0).getDate();
  // The 31st plus one month ends with the shorter month itself.
  const e = d > last ? new Date(y, mo, last) : new Date(y, mo, d - 1);
  return `${e.getFullYear()}-${String(e.getMonth() + 1).padStart(2, '0')}-${String(e.getDate()).padStart(2, '0')}`;
}
export function amount(v: unknown, lang: Lang): string {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return `${lang === 'hi' ? 'रु.' : 'Rs'} __________ (____________________)`;
  if (n >= 1e11) throw new Error('This amount is too large. Check the number.');
  return `${lang === 'hi' ? 'रु.' : 'Rs'} ${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })} (${rupeesInWords(n.toFixed(2), { lang })})`;
}
const has = (v: unknown) => !!String(v ?? '').trim();
const flat = (v: unknown, gap?: string) => blank(String(v ?? '').split('\n').map((x) => x.trim().replace(/,$/, '')).filter(Boolean).join(', '), gap);
const count = (v: unknown) => (Number.isFinite(Number(v)) && Number(v) >= 0 && String(v ?? '') !== '' ? Math.round(Number(v)) : NaN);
const ord = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;
const stop = (t: string, hi: boolean) => (/[.।!?]$/.test(t.trim()) ? t.trim() : t.trim() + (hi ? '।' : '.'));

function party(v: R, p: 'l' | 't', hi: boolean, title: string): string {
  const rel = v[p + 'Rel'];
  const of = rel && rel !== 'none' ? `, ${(hi ? { son: 'पुत्र', daughter: 'पुत्री', wife: 'पत्नी' } : { son: 'son of', daughter: 'daughter of', wife: 'wife of' } as Record<string, string>)[rel as 'son']} ${blank(v[p + 'Of'])}` : '';
  const last = String(v[p + 'Id4'] ?? '').replace(/[^0-9a-z]/gi, '').slice(-4).toUpperCase();
  const kind = (hi ? { aadhaar: 'आधार', pan: 'PAN', voter: 'मतदाता पहचान पत्र', dl: 'ड्राइविंग लाइसेंस', passport: 'पासपोर्ट' } : { aadhaar: 'Aadhaar', pan: 'PAN', voter: 'voter ID', dl: 'driving licence', passport: 'passport' } as Record<string, string>)[v[p + 'Id'] as 'pan'];
  const id = last && kind ? (hi ? ` (${kind} के अंतिम अक्षर ${last})` : ` (${kind} ending in ${last})`) : '';
  const phone = has(v[p + 'Phone']) ? (hi ? `, मोबाइल ${v[p + 'Phone'].trim()}` : `, mobile ${v[p + 'Phone'].trim()}`) : '';
  return hi
    ? `${blank(v[p + 'Name'], '____________________')}${of}, निवासी ${flat(v[p + 'Addr'], '______________________________')}${phone}${id}, जिन्हें इस अनुबंध में "${title}" कहा गया है।`
    : `${blank(v[p + 'Name'], '____________________')}${of}, living at ${flat(v[p + 'Addr'], '______________________________')}${phone}${id}, called the "${title}" in this agreement.`;
}

export function agreement(v: R): Agreement {
  const lang: Lang = v.lang === 'hi' ? 'hi' : 'en';
  const hi = lang === 'hi';
  const shop = v.use === 'shop';
  const T = hi ? 'किराएदार' : 'Tenant';
  const L = hi ? (shop ? 'मालिक' : 'मकान मालिक') : 'Landlord';
  const months = count(v.months);
  if (Number.isFinite(months) && (months < 1 || months > 360)) throw new Error('The period should be between 1 and 360 months.');
  const end = endDate(v.start, months);
  const mText = (n: number) => (Number.isFinite(n) ? (hi ? `${n} महीने` : `${n} month${n === 1 ? '' : 's'}`) : hi ? '____ महीने' : '____ months');
  const due = count(v.due);
  if (Number.isFinite(due) && (due < 1 || due > 31)) throw new Error('The rent day should be between 1 and 31.');
  const lock = count(v.lock);
  const notice = count(v.notice);
  if (Number.isFinite(lock) && Number.isFinite(months) && lock > months) throw new Error('The lock-in cannot be longer than the rent period.');
  const back = count(v.back);
  const up = Number(v.up);
  const place = shop ? (hi ? 'दुकान' : 'shop') : hi ? 'मकान' : 'home';
  const city = blank(v.city);
  const t: string[] = [];
  const rows = ((v.fit as Record<string, string>[]) ?? []).filter((r) => Object.values(r).some(has)).map((r) => [String(r.item ?? ''), String(r.qty ?? ''), String(r.cond ?? '')] as [string, string, string]);
  const add = (hiHead: string, enHead: string, hiText: string, enText: string) => t.push(hi ? `${hiHead}\n${hiText}` : `${enHead}\n${enText}`);

  add('संपत्ति', 'Property',
    `${L} यह संपत्ति ${T} को किराए पर देते हैं: ${stop(flat(v.prop, '________________________________________'), true)}${has(v.rooms) ? ` विवरण: ${stop(flat(v.rooms), true)}` : ''}`,
    `The ${L} gives this property on rent to the ${T}: ${stop(flat(v.prop, '________________________________________'), false)}${has(v.rooms) ? ` Description: ${stop(flat(v.rooms), false)}` : ''}`);
  add('अवधि', 'Period',
    `किराए की अवधि ${months === 1 ? '1 महीना' : mText(months)} है, ${day(v.start, 'hi')} से ${day(end, 'hi')} तक। इसके बाद अवधि बढ़ाने के लिए दोनों पक्षों को नया लिखित अनुबंध करना होगा।`,
    `The rent period is ${mText(months)}, from ${day(v.start, 'en')} to ${day(end, 'en')}. To continue after that, both parties have to make a new written agreement.`);
  const mode = (hi ? { bank: 'बैंक ट्रांसफ़र से', upi: 'UPI से', cash: 'नकद', cheque: 'चेक से', any: 'नकद या बैंक के ज़रिए' } : { bank: 'by bank transfer', upi: 'by UPI', cash: 'in cash', cheque: 'by cheque', any: 'in cash or through the bank' } as Record<string, string>)[v.mode as 'bank'] ?? '';
  add('किराया', 'Rent',
    `मासिक किराया ${amount(v.rent, 'hi')} है। ${T} हर महीने की ${Number.isFinite(due) ? due : '____'} तारीख तक उस महीने का किराया ${mode} देंगे। ${L} हर भुगतान की रसीद देंगे।`,
    `The rent is ${amount(v.rent, 'en')} a month. The ${T} will pay the rent of each month ${mode} by the ${Number.isFinite(due) ? ord(due) : '____'} day of that month. The ${L} will give a receipt for each payment.`);
  if (v.hasDep !== false)
    add('जमा राशि (सिक्योरिटी)', 'Security deposit',
      `${T} ने जमा राशि के रूप में ${amount(v.dep, 'hi')} देना स्वीकार किया है, जो इस अनुबंध पर हस्ताक्षर के समय दी जाएगी। इस पर ब्याज नहीं मिलेगा। संपत्ति खाली होने और चाबियाँ लौटाने के ${Number.isFinite(back) ? back : '____'} दिन के अंदर ${L} यह राशि लौटा देंगे। इसमें से केवल बकाया किराया, बकाया बिल और सामान्य घिसावट से अलग हुए नुकसान का ख़र्च काटा जा सकता है।`,
      `The ${T} agrees to pay a security deposit of ${amount(v.dep, 'en')} when this agreement is signed. It carries no interest. The ${L} will return it within ${Number.isFinite(back) ? back : '____'} days after the property is vacated and the keys are returned. Only unpaid rent, unpaid bills and the cost of damage beyond normal wear can be deducted from it.`);
  if (Number.isFinite(up) && up > 0) {
    const long = Number.isFinite(months) && months > 12;
    add('किराए में बढ़ोतरी', 'Increase of rent',
      long ? `किराया हर 12 महीने पूरे होने पर ${up}% बढ़ेगा।` : `अगर अनुबंध नया किया जाता है, तो किराया ${up}% बढ़ेगा।`,
      long ? `The rent will go up by ${up}% after every 12 months.` : `If the agreement is renewed, the rent will go up by ${up}%.`);
  }
  const bills: [string, string, string][] = [['elec', 'बिजली', 'electricity'], ['water', 'पानी', 'water'], ['maint', 'रखरखाव (मेंटेनेंस)', 'maintenance'], ['tax', 'संपत्ति कर', 'property tax']];
  const by = (who: string, i: 1 | 2) => bills.filter((b) => v[b[0]] === who).map((b) => b[i]);
  const list = (x: string[]) => (x.length > 1 ? x.slice(0, -1).join(', ') + (hi ? ' और ' : ' and ') + x[x.length - 1] : x[0]);
  const s: string[] = [];
  const i = hi ? 1 : 2;
  if (by('tenant', i).length) s.push(hi ? `${list(by('tenant', 1))} का भुगतान ${T} करेंगे।` : `The ${T} will pay for ${list(by('tenant', 2))}.`);
  if (by('landlord', i).length) s.push(hi ? `${list(by('landlord', 1))} का भुगतान ${L} करेंगे।` : `The ${L} will pay for ${list(by('landlord', 2))}.`);
  if (by('incl', i).length) s.push(hi ? `${list(by('incl', 1))} का ख़र्च किराए में शामिल है।` : `The rent includes ${list(by('incl', 2))}.`);
  if (has(v.meter)) s.push(hi ? `शुरुआत में बिजली मीटर की रीडिंग ${v.meter.trim()} है।` : `The electricity meter reading at the start is ${v.meter.trim()}.`);
  if (s.length) t.push(`${hi ? 'बिल और ख़र्च' : 'Bills and charges'}\n${s.join(' ')}`);
  add('उपयोग', 'Use',
    `${T} इस संपत्ति का उपयोग केवल ${shop ? `${blank(v.biz)} के काम` : 'अपने और अपने परिवार के रहने'} के लिए करेंगे और यहाँ कोई ग़ैरकानूनी काम नहीं करेंगे। ${L} की लिखित अनुमति के बिना ${T} यह संपत्ति या इसका कोई हिस्सा किसी और को किराए पर नहीं देंगे।`,
    `The ${T} will use the property only ${shop ? `for this business: ${blank(v.biz)}` : `as a home for the ${T} and the ${T}'s family`}, and not for anything unlawful. The ${T} will not rent out the property or any part of it to others without the written consent of the ${L}.`);
  add('मरम्मत और बदलाव', 'Repairs and changes',
    `बल्ब, नल और रोज़ के इस्तेमाल से जुड़ी छोटी मरम्मत का ख़र्च ${v.small === 'landlord' ? L : T} उठाएँगे। दीवार, छत, सीलन, मुख्य वायरिंग और मुख्य पाइप की मरम्मत ${L} कराएँगे। ${T} लिखित अनुमति के बिना ${place} में कोई तोड़फोड़ या स्थायी बदलाव नहीं करेंगे।`,
    `The ${v.small === 'landlord' ? L : T} will pay for small repairs from daily use, such as bulbs and taps. The ${L} will take care of the walls, the roof, damp, the main wiring and the main pipes. The ${T} will not make structural or permanent changes to the ${place} without written consent.`);
  if (Number.isFinite(lock) && lock > 0)
    add('लॉक-इन अवधि', 'Lock-in',
      `पहले ${lock} ${lock === 1 ? 'महीने' : 'महीनों'} में कोई भी पक्ष यह अनुबंध ख़त्म नहीं करेगा, जब तक दूसरा पक्ष इसकी शर्तें न तोड़े।`,
      `Neither party will end this agreement in the first ${mText(lock)}, unless the other party breaks its terms.`);
  add('नोटिस', 'Notice',
    `${Number.isFinite(lock) && lock > 0 ? 'इसके बाद कोई' : 'कोई'} भी पक्ष ${mText(notice)} पहले लिखित नोटिस देकर यह अनुबंध ख़त्म कर सकता है।`,
    `${Number.isFinite(lock) && lock > 0 ? 'After that, either' : 'Either'} party can end this agreement by giving the other ${Number.isFinite(notice) ? `${notice} month${notice === 1 ? "'s" : "s'"}` : "____ months'"} written notice.`);
  add('संपत्ति देखना', 'Visits',
    `${L} पहले से बताकर और उचित समय पर संपत्ति देखने या मरम्मत कराने आ सकते हैं।`,
    `The ${L} can visit at a reasonable time to see or repair the property, after telling the ${T} in advance.`);
  add('संपत्ति लौटाना', 'Giving back the property',
    `अवधि ख़त्म होने पर ${T} संपत्ति खाली करके चाबियाँ और ${rows.length ? 'सूची में लिखा सामान' : 'संपत्ति में लगा सामान'} उसी हालत में लौटाएँगे जिसमें मिला था, सामान्य घिसावट को छोड़कर।`,
    `At the end, the ${T} will vacate the property and return the keys and the ${rows.length ? 'listed ' : ''}fittings in the condition in which they were received, except for normal wear.`);
  if (v.verify !== false)
    add('किराएदार का सत्यापन', 'Tenant verification', `${T} पुलिस सत्यापन के लिए ज़रूरी जानकारी और पहचान के काग़ज़ देंगे।`, `The ${T} will give the information and identity papers needed for police verification.`);
  add('स्टांप और रजिस्ट्रेशन का ख़र्च', 'Cost of stamp and registration',
    { both: 'यह ख़र्च दोनों पक्ष बराबर उठाएँगे।', landlord: `यह ख़र्च ${L} उठाएँगे।`, tenant: `यह ख़र्च ${T} उठाएँगे।` }[v.cost as 'both'] ?? 'यह ख़र्च दोनों पक्ष बराबर उठाएँगे।',
    { both: 'Both parties will share this cost equally.', landlord: `The ${L} will pay this cost.`, tenant: `The ${T} will pay this cost.` }[v.cost as 'both'] ?? 'Both parties will share this cost equally.');
  for (const x of String(v.extra ?? '').split('\n').map((q) => q.trim()).filter(Boolean)) {
    const m = /^([^:]{2,40}):\s+(.+)$/.exec(x);
    t.push(m ? `${m[1]}\n${stop(m[2], hi)}` : `${hi ? 'अन्य शर्त' : 'Further term'}\n${stop(x, hi)}`);
  }
  add('विवाद', 'Disputes', `दोनों पक्ष पहले आपसी बातचीत से हल निकालेंगे। ज़रूरत पड़ने पर मामला ${city} की अदालतों में जाएगा।`, `The parties will first try to settle a dispute by talking to each other. If that fails, it goes to the courts at ${city}.`);

  return {
    title: hi ? (shop ? 'दुकान का किराया अनुबंध' : 'किराया अनुबंध (किरायानामा)') : shop ? 'RENT AGREEMENT (SHOP)' : 'RENT AGREEMENT',
    intro: hi ? `यह किराया अनुबंध ${day(v.date, 'hi')} को ${city} में इन दो पक्षों के बीच किया गया है:` : `This rent agreement is made on ${day(v.date, 'en')} at ${city} between:`,
    parties: [party(v, 'l', hi, L), party(v, 't', hi, T)],
    agreed: hi ? 'दोनों पक्ष इन शर्तों पर सहमत हैं:' : 'Both parties agree to these terms:',
    terms: t.join('\n\n'),
    end: hi ? 'दोनों पक्षों ने यह अनुबंध पढ़कर और समझकर गवाहों के सामने इस पर हस्ताक्षर किए हैं।' : 'Both parties have read and understood this agreement and sign it in the presence of the witnesses.',
    fittings: { title: hi ? 'सामान और फ़िटिंग की सूची' : 'List of fittings', head: hi ? ['सामान', 'संख्या', 'हालत'] : ['Item', 'Number', 'Condition'], rows },
    signs: hi
      ? { landlord: L, tenant: T, witness: 'गवाह', sign: 'हस्ताक्षर', name: 'नाम', address: 'पता', page: 'पेज {p} / {n}' }
      : { landlord: L, tenant: T, witness: 'Witness', sign: 'Signature', name: 'Name', address: 'Address', page: 'Page {p} of {n}' },
  };
}
/** Terms as a list again, after the user may have edited them. */
export const parseTerms = (s: string) =>
  s.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((x) => {
    const [head, ...rest] = x.split('\n');
    return rest.length ? { head: head.trim(), text: rest.join('\n').trim() } : { head: '', text: head.trim() };
  });

export function rentSample(lang: Lang, start: string): R {
  const t = (h: string, e: string) => (lang === 'hi' ? h : e);
  return {
    city: t('लखनऊ', 'Lucknow'), lName: t('सुनीता मेहरा', 'Sunita Mehra'), lRel: 'wife', lOf: t('श्री अनिल मेहरा', 'Shri Anil Mehra'), lAddr: t('15, गोमती नगर, लखनऊ', '15, Gomti Nagar, Lucknow'), lId: 'aadhaar', lId4: '0000', lPhone: '90000 00001',
    tName: t('अमित वर्मा', 'Amit Verma'), tRel: 'son', tOf: t('श्री राजेश वर्मा', 'Shri Rajesh Verma'), tAddr: t('12, सिविल लाइंस, कानपुर', '12, Civil Lines, Kanpur'), tId: 'aadhaar', tId4: '1111', tPhone: '90000 00002',
    prop: t('फ़्लैट 204, दूसरी मंज़िल, शांति अपार्टमेंट, इंदिरा नगर, लखनऊ 226016', 'Flat 204, second floor, Shanti Apartments, Indira Nagar, Lucknow 226016'), rooms: t('2 कमरे, हॉल, रसोई, 2 बाथरूम, एक बालकनी', '2 bedrooms, hall, kitchen, 2 bathrooms and a balcony'),
    biz: t('किराना दुकान', 'grocery shop'), rent: 14000, dep: 28000, start, meter: '4521',
    fit: [{ item: t('पंखे', 'Ceiling fans'), qty: '4', cond: t('चालू', 'Working') }, { item: t('LED लाइट', 'LED lights'), qty: '6', cond: t('चालू', 'Working') }, { item: t('गीज़र', 'Geyser'), qty: '1', cond: t('चालू, हल्के निशान', 'Working, light scratches') }, { item: t('मुख्य दरवाज़े की चाबियाँ', 'Main door keys'), qty: '2', cond: '' }],
    w1: t('विकास सिंह, 8, इंदिरा नगर, लखनऊ', 'Vikas Singh, 8, Indira Nagar, Lucknow'), w2: t('नेहा गुप्ता, 21, अलीगंज, लखनऊ', 'Neha Gupta, 21, Aliganj, Lucknow'),
  };
}
