/**
 * Vaccination lists and the sums on them. No page here.
 *
 * National list: the table "National Immunisation Schedule" in the backgrounder "Celebrating the Power of Vaccines"
 * of the Press Information Bureau for the Ministry of Health, 17 March 2026; doses, age limits and vitamin A from the
 * schedule in the MoHFW annual report chapter on the Universal Immunization Programme and from the state health
 * mission training slides of December 2023, which also carry the third fIPV dose (in use since January 2023; also
 * in the 2026 chapter of the Indian Academy of Pediatrics). HPV: PIB backgrounder, 28 February 2026.
 * Smallest gaps between doses: MoHFW "FAQs on Immunization for health workers" and the same training slides.
 *
 * Academy list: "IAP-ACVIP Immunization Timetable 2025", Indian Pediatrics 2026;63:311-324, table 2 and figure 1.
 */
export type Lang = 'en' | 'hi';
type Two = Record<Lang, string>;
export type Mode = 'nis' | 'both' | 'iap';
export type Sex = '' | 'g' | 'b';
interface Age {
  d?: number;
  w?: number;
  m?: number;
}
export interface Dose {
  id: string;
  list: 'nis' | 'iap';
  name: Two;
  /** What it protects from. */
  why: Two;
  from: Age;
  /** End of the usual time. */
  to: Age;
  /** After this age the list no longer starts it. */
  last?: Age;
  note?: Two;
  after?: { id: string; gap: Age };
  only?: 'je' | 'g' | 'b';
}
export interface Given {
  /** Date, or empty when it is not known. */
  d: string;
  /** Place. */
  p: string;
  /** The doctor said that it is not needed. */
  skip?: boolean;
}
export interface Child {
  id: string;
  name: string;
  dob: string;
  sex: Sex;
  mode: Mode;
  je: boolean;
  given: Record<string, Given>;
}

const WHY = {
  tb: { en: 'Severe tuberculosis in children', hi: 'बच्चों की गंभीर टीबी' },
  polio: { en: 'Polio', hi: 'पोलियो' },
  hepb: { en: 'Hepatitis B, a liver infection', hi: 'हेपेटाइटिस बी, जिगर का संक्रमण' },
  penta: { en: 'Diphtheria, whooping cough, tetanus, hepatitis B and Hib infections', hi: 'डिप्थीरिया (गलघोंटू), काली खाँसी, टिटनेस, हेपेटाइटिस बी और हिब संक्रमण' },
  rota: { en: 'Severe diarrhoea from rotavirus', hi: 'रोटावायरस से होने वाला तेज़ दस्त' },
  pcv: { en: 'Pneumococcal pneumonia and meningitis', hi: 'न्यूमोकोकस से निमोनिया और दिमाग़ी बुखार' },
  mr: { en: 'Measles and rubella', hi: 'खसरा और रूबेला' },
  mmr: { en: 'Measles, mumps and rubella', hi: 'खसरा, गलसुआ (मम्प्स) और रूबेला' },
  je: { en: 'Japanese encephalitis', hi: 'जापानी इंसेफ़ेलाइटिस (दिमाग़ी बुखार)' },
  dpt: { en: 'Diphtheria, whooping cough and tetanus', hi: 'डिप्थीरिया (गलघोंटू), काली खाँसी और टिटनेस' },
  td: { en: 'Tetanus and diphtheria', hi: 'टिटनेस और डिप्थीरिया' },
  vita: { en: 'Not a vaccine: drops against vitamin A deficiency', hi: 'यह टीका नहीं है: विटामिन ए की कमी से बचाने की ख़ुराक' },
  hpv: { en: 'Cervical cancer and other cancers from HPV', hi: 'HPV से होने वाला गर्भाशय ग्रीवा का और दूसरे कैंसर' },
  flu: { en: 'Influenza (flu)', hi: 'इन्फ़्लुएंज़ा (फ़्लू)' },
  typh: { en: 'Typhoid', hi: 'टाइफ़ाइड' },
  hepa: { en: 'Hepatitis A (jaundice)', hi: 'हेपेटाइटिस ए (पीलिया)' },
  var: { en: 'Chickenpox', hi: 'छोटी माता (चिकनपॉक्स)' },
} satisfies Record<string, Two>;
const same = (s: string): Two => ({ en: s, hi: s });
const Y1: Two = { en: 'The government list starts this only before the first birthday. Once started, the other doses are still completed.', hi: 'सरकारी सूची में यह पहले जन्मदिन से पहले ही शुरू होता है। एक बार शुरू हो जाए तो बाकी ख़ुराक बाद में भी पूरी होती हैं।' };
const PENTA1: Two = { en: `${Y1.en} After that DPT takes its place.`, hi: `${Y1.hi} उसके बाद इसकी जगह DPT लगता है।` };
const y = (n: number): Age => ({ m: n * 12 });
const wk = (n: number): Age => ({ w: n });
const mo = (n: number): Age => ({ m: n });

const bcg: Dose = { id: 'bcg', list: 'nis', name: { en: 'BCG', hi: 'BCG (बीसीजी)' }, why: WHY.tb, from: {}, to: wk(6), last: y(1), note: { en: 'At birth or as soon as possible, up to 1 year.', hi: 'जन्म पर या जितना जल्दी हो सके, 1 साल तक।' } };
const opv0: Dose = { id: 'opv0', list: 'nis', name: { en: 'Polio drops (OPV), birth dose', hi: 'पोलियो की बूँदें (OPV), जन्म की ख़ुराक' }, why: WHY.polio, from: {}, to: { d: 15 }, last: { d: 15 }, note: { en: 'Within the first 15 days.', hi: 'पहले 15 दिन के अंदर।' } };
const hepb0: Dose = { id: 'hepb0', list: 'nis', name: { en: 'Hepatitis B, birth dose', hi: 'हेपेटाइटिस बी, जन्म की ख़ुराक' }, why: WHY.hepb, from: {}, to: { d: 1 }, last: { d: 1 }, note: { en: 'Within 24 hours of birth. If it was missed, ask at the first visit.', hi: 'जन्म के 24 घंटे के अंदर। छूट गई हो तो पहली बार जाने पर पूछें।' } };
const series = (id: string, n: number, name: Two, why: Two, from: Age, to: Age, o: Partial<Dose> = {}): Dose => ({ id: `${id}${n}`, list: 'nis', name: { en: `${name.en}, dose ${n}`, hi: `${name.hi}, ख़ुराक ${n}` }, why, from, to, ...o });
const OPV: Two = { en: 'Polio drops (OPV)', hi: 'पोलियो की बूँदें (OPV)' };
const PENTA: Two = { en: 'Pentavalent', hi: 'पेंटावेलेंट' };
const ROTA: Two = { en: 'Rotavirus drops', hi: 'रोटावायरस की बूँदें' };
const PCV: Two = { en: 'Pneumococcal (PCV)', hi: 'न्यूमोकोकल (PCV)' };
const FIPV: Two = { en: 'Polio injection, small dose (fIPV)', hi: 'पोलियो का इंजेक्शन, छोटी ख़ुराक (fIPV)' };
const VITA: Two = { en: 'Vitamin A', hi: 'विटामिन ए' };
const gap4 = (id: string) => ({ after: { id, gap: wk(4) } });
const gap8 = (id: string) => ({ after: { id, gap: wk(8) } });

export const NIS: Dose[] = [
  bcg, opv0, hepb0,
  series('opv', 1, OPV, WHY.polio, wk(6), wk(10), { last: y(5) }),
  series('penta', 1, PENTA, WHY.penta, wk(6), wk(10), { last: y(1), note: PENTA1 }),
  series('rota', 1, ROTA, WHY.rota, wk(6), wk(10), { last: y(1), note: Y1 }),
  series('fipv', 1, FIPV, WHY.polio, wk(6), wk(10), { last: y(1), note: Y1 }),
  series('pcv', 1, PCV, WHY.pcv, wk(6), wk(10), { last: y(1), note: Y1 }),
  series('opv', 2, OPV, WHY.polio, wk(10), wk(14), { last: y(5), ...gap4('opv1') }),
  series('penta', 2, PENTA, WHY.penta, wk(10), wk(14), gap4('penta1')),
  series('rota', 2, ROTA, WHY.rota, wk(10), wk(14), gap4('rota1')),
  series('opv', 3, OPV, WHY.polio, wk(14), wk(18), { last: y(5), ...gap4('opv2') }),
  series('penta', 3, PENTA, WHY.penta, wk(14), wk(18), gap4('penta2')),
  series('rota', 3, ROTA, WHY.rota, wk(14), wk(18), gap4('rota2')),
  series('fipv', 2, FIPV, WHY.polio, wk(14), wk(18), gap8('fipv1')),
  series('pcv', 2, PCV, WHY.pcv, wk(14), wk(18), gap8('pcv1')),
  series('mr', 1, { en: 'Measles and rubella (MR)', hi: 'खसरा-रूबेला (MR)' }, WHY.mr, mo(9), mo(12), { last: y(5) }),
  { id: 'pcvb', list: 'nis', name: { en: 'Pneumococcal (PCV), booster', hi: 'न्यूमोकोकल (PCV), बूस्टर' }, why: WHY.pcv, from: mo(9), to: mo(12), ...gap8('pcv2') },
  series('fipv', 3, FIPV, WHY.polio, mo(9), mo(12), { note: { en: 'Part of the programme since 2023. The short table of the ministry of March 2026 does not print it, so ask at the health centre.', hi: '2023 से कार्यक्रम में है। मंत्रालय की मार्च 2026 की छोटी सूची में यह नहीं छपा है, इसलिए स्वास्थ्य केंद्र पर पूछें।' } }),
  series('je', 1, { en: 'Japanese encephalitis (JE)', hi: 'जापानी इंसेफ़ेलाइटिस (JE)' }, WHY.je, mo(9), mo(12), { only: 'je', last: y(15) }),
  series('vita', 1, VITA, WHY.vita, mo(9), mo(12), { last: y(5), note: { en: '1 ml, together with the first MR dose.', hi: '1 ml, MR की पहली ख़ुराक के साथ।' } }),
  series('mr', 2, { en: 'Measles and rubella (MR)', hi: 'खसरा-रूबेला (MR)' }, WHY.mr, mo(16), mo(24), { after: { id: 'mr1', gap: mo(1) } }),
  { id: 'dptb1', list: 'nis', name: { en: 'DPT, booster 1', hi: 'DPT, बूस्टर 1' }, why: WHY.dpt, from: mo(16), to: mo(24), last: y(7), after: { id: 'penta3', gap: mo(6) } },
  { id: 'opvb', list: 'nis', name: { en: 'Polio drops (OPV), booster', hi: 'पोलियो की बूँदें (OPV), बूस्टर' }, why: WHY.polio, from: mo(16), to: mo(24), last: y(5), after: { id: 'opv3', gap: mo(6) } },
  series('je', 2, { en: 'Japanese encephalitis (JE)', hi: 'जापानी इंसेफ़ेलाइटिस (JE)' }, WHY.je, mo(16), mo(24), { only: 'je', last: y(15), after: { id: 'je1', gap: wk(12) } }),
  ...Array.from({ length: 8 }, (_, i) => series('vita', i + 2, VITA, WHY.vita, mo(16 + i * 6), mo(i ? 22 + i * 6 : 18), { last: y(5), after: { id: `vita${i + 1}`, gap: mo(6) }, note: i ? undefined : { en: '2 ml, then one dose every 6 months up to 5 years.', hi: '2 ml, फिर 5 साल तक हर 6 महीने में एक ख़ुराक।' } })),
  { id: 'dptb2', list: 'nis', name: { en: 'DPT, booster 2', hi: 'DPT, बूस्टर 2' }, why: WHY.dpt, from: y(5), to: y(6), last: y(7) },
  { id: 'td10', list: 'nis', name: { en: 'Td at 10 years', hi: 'Td, 10 साल पर' }, why: WHY.td, from: y(10), to: y(11) },
  { id: 'hpv1', list: 'nis', name: { en: 'HPV for girls, one dose', hi: 'लड़कियों के लिए HPV, एक ख़ुराक' }, why: WHY.hpv, from: y(14), to: y(15), last: y(15), only: 'g', note: { en: 'Free at government centres since February 2026 for girls who are 14, with the consent of a parent.', hi: 'फ़रवरी 2026 से 14 साल की लड़कियों को सरकारी केंद्रों पर मुफ़्त, माता-पिता की सहमति से।' } },
  { id: 'td16', list: 'nis', name: { en: 'Td at 16 years', hi: 'Td, 16 साल पर' }, why: WHY.td, from: y(16), to: y(17) },
];

const iap = (id: string, name: Two, why: Two, from: Age, to: Age, o: Partial<Dose> = {}): Dose => ({ id, list: 'iap', name, why, from, to, ...o });
const MMR_NOTE: Two = { en: 'Private doctors give MMR in place of MR. A child does not need both at the same visit: ask which one was given.', hi: 'प्राइवेट डॉक्टर MR की जगह MMR देते हैं। एक ही बार में दोनों नहीं चाहिए: पूछ लें कि कौन सा लगा।' };
/** What the academy recommends beyond the government list. */
export const EXTRA: Dose[] = [
  iap('flu1', { en: 'Influenza, dose 1', hi: 'इन्फ़्लुएंज़ा (फ़्लू), ख़ुराक 1' }, WHY.flu, mo(6), mo(7), { note: { en: 'Usually before the rainy season.', hi: 'आमतौर पर बरसात से पहले।' } }),
  iap('flu2', { en: 'Influenza, dose 2', hi: 'इन्फ़्लुएंज़ा (फ़्लू), ख़ुराक 2' }, WHY.flu, mo(7), mo(8), gap4('flu1')),
  iap('tcv', { en: 'Typhoid conjugate vaccine', hi: 'टाइफ़ाइड कॉन्जुगेट टीका' }, WHY.typh, mo(6), mo(9), { note: { en: 'One dose. The academy recommends no booster.', hi: 'एक ही ख़ुराक। अकादमी बूस्टर की सलाह नहीं देती।' } }),
  iap('mmr1', { en: 'MMR, dose 1', hi: 'MMR, ख़ुराक 1' }, WHY.mmr, mo(9), mo(12), { note: MMR_NOTE }),
  iap('hepa1', { en: 'Hepatitis A, dose 1', hi: 'हेपेटाइटिस ए, ख़ुराक 1' }, WHY.hepa, mo(12), mo(15), { note: { en: 'The live vaccine needs only this one dose.', hi: 'लाइव टीके की यही एक ख़ुराक काफ़ी है।' } }),
  iap('mmr2', { en: 'MMR, dose 2', hi: 'MMR, ख़ुराक 2' }, WHY.mmr, mo(15), mo(18), { after: { id: 'mmr1', gap: mo(1) }, note: MMR_NOTE }),
  iap('var1', { en: 'Chickenpox (varicella), dose 1', hi: 'चिकनपॉक्स (वैरिसेला), ख़ुराक 1' }, WHY.var, mo(15), mo(18)),
  iap('hepa2', { en: 'Hepatitis A, dose 2', hi: 'हेपेटाइटिस ए, ख़ुराक 2' }, WHY.hepa, mo(18), mo(20), { after: { id: 'hepa1', gap: mo(6) }, note: { en: 'Only for the inactivated vaccine. After the live vaccine it is not needed.', hi: 'सिर्फ़ इनऐक्टिवेटेड टीके के लिए। लाइव टीके के बाद इसकी ज़रूरत नहीं।' } }),
  iap('var2', { en: 'Chickenpox (varicella), dose 2', hi: 'चिकनपॉक्स (वैरिसेला), ख़ुराक 2' }, WHY.var, mo(18), mo(20), { after: { id: 'var1', gap: mo(3) } }),
  ...[19, 31, 43, 55].map((m, i) => iap(`fluy${i + 1}`, { en: `Influenza, yearly dose ${i + 1}`, hi: `इन्फ़्लुएंज़ा (फ़्लू), सालाना ख़ुराक ${i + 1}` }, WHY.flu, mo(m), mo(m + 3), { last: y(5), note: i ? undefined : { en: 'Once a year up to 5 years of age.', hi: '5 साल की उम्र तक साल में एक बार।' } })),
  iap('mmr3', { en: 'MMR, dose 3', hi: 'MMR, ख़ुराक 3' }, WHY.mmr, y(4), y(6), { after: { id: 'mmr2', gap: mo(1) } }),
  iap('hpv1', { en: 'HPV, dose 1', hi: 'HPV, ख़ुराक 1' }, WHY.hpv, y(9), y(15), { note: { en: 'Girls from 9 up to 15 years need one dose, boys two. The government gives it free to girls who are 14. From 15 years on, three doses are needed.', hi: '9 से 15 साल से कम की लड़कियों को एक ख़ुराक और लड़कों को दो। सरकार 14 साल की लड़कियों को यह मुफ़्त देती है। 15 साल से तीन ख़ुराक लगती हैं।' } }),
  iap('hpv2', { en: 'HPV for boys, dose 2', hi: 'लड़कों के लिए HPV, ख़ुराक 2' }, WHY.hpv, { m: 114 }, y(15), { only: 'b', after: { id: 'hpv1', gap: mo(6) } }),
  iap('tdap10', { en: 'Tdap at 10 years', hi: 'Tdap, 10 साल पर' }, WHY.dpt, y(10), y(12), { note: { en: 'In place of Td, because it also protects from whooping cough.', hi: 'Td की जगह, क्योंकि यह काली खाँसी से भी बचाता है।' } }),
];
const COMBO: Two = { en: 'DTwP or DTaP with Hib and hepatitis B', hi: 'DTwP या DTaP, हिब और हेपेटाइटिस बी के साथ' };
const IPV: Two = { en: 'Polio injection (IPV)', hi: 'पोलियो का इंजेक्शन (IPV)' };
const asIap = (d: Dose): Dose => ({ ...d, list: 'iap' });
const RV3: Two = { en: 'Not needed for the brand with two doses (RV1). Ask which one your child gets.', hi: 'दो ख़ुराक वाले ब्रांड (RV1) में इसकी ज़रूरत नहीं। पूछें कि कौन सा लग रहा है।' };
/** The whole timetable of the academy, for a child who goes to a private doctor. */
export const FULL: Dose[] = [
  { ...bcg, last: y(5), note: { en: 'At birth, before leaving the hospital. If it was missed, the academy allows it up to 5 years.', hi: 'जन्म पर, अस्पताल से जाने से पहले। छूट गया हो तो अकादमी के अनुसार 5 साल तक लग सकता है।' } }, opv0, hepb0,
  ...[1, 2, 3].flatMap((n) => [
    series('penta', n, COMBO, WHY.penta, wk(2 + n * 4), wk(6 + n * 4), n > 1 ? gap4(`penta${n - 1}`) : { note: { en: 'Often given with IPV in one injection (hexavalent).', hi: 'अक्सर IPV के साथ एक ही इंजेक्शन (हेक्सावेलेंट) में।' } }),
    series('ipv', n, IPV, WHY.polio, wk(2 + n * 4), wk(6 + n * 4), n > 1 ? gap4(`ipv${n - 1}`) : {}),
    series('rota', n, ROTA, WHY.rota, wk(2 + n * 4), wk(6 + n * 4), { last: y(1), ...(n > 1 ? gap4(`rota${n - 1}`) : {}), ...(n === 3 ? { note: RV3 } : {}) }),
    series('pcv', n, PCV, WHY.pcv, wk(2 + n * 4), wk(6 + n * 4), n > 1 ? gap4(`pcv${n - 1}`) : {}),
  ]),
  ...EXTRA.filter((d) => ['flu1', 'flu2', 'tcv', 'mmr1', 'hepa1', 'mmr2', 'var1'].includes(d.id)).map((d) => (d.note === MMR_NOTE ? { ...d, note: undefined } : d)),
  ...[1, 2].map((n) => series('je', n, { en: 'Japanese encephalitis (JE)', hi: 'जापानी इंसेफ़ेलाइटिस (JE)' }, WHY.je, mo(11 + n), mo(12 + n), { only: 'je', note: { en: 'Only in districts where the disease occurs.', hi: 'सिर्फ़ उन ज़िलों में जहाँ यह बीमारी होती है।' }, ...(n > 1 ? gap4('je1') : {}) })),
  { id: 'pcvb', list: 'iap' as const, name: { en: 'Pneumococcal (PCV), booster', hi: 'न्यूमोकोकल (PCV), बूस्टर' }, why: WHY.pcv, from: mo(15), to: mo(18), ...gap8('pcv3') },
  { id: 'dptb1', list: 'iap' as const, name: { en: 'DTwP or DTaP with Hib, booster 1', hi: 'DTwP या DTaP, हिब के साथ, बूस्टर 1' }, why: { en: 'Diphtheria, whooping cough, tetanus and Hib infections', hi: 'डिप्थीरिया (गलघोंटू), काली खाँसी, टिटनेस और हिब संक्रमण' }, from: mo(16), to: mo(18), after: { id: 'penta3', gap: mo(6) } },
  { id: 'ipvb1', list: 'iap' as const, name: { en: 'Polio injection (IPV), booster 1', hi: 'पोलियो का इंजेक्शन (IPV), बूस्टर 1' }, why: WHY.polio, from: mo(16), to: mo(18), after: { id: 'ipv3', gap: mo(6) } },
  ...EXTRA.filter((d) => /^(hepa2|var2|fluy\d|mmr3)$/.test(d.id)),
  { id: 'dptb2', list: 'iap' as const, name: { en: 'DTwP or DTaP, booster 2', hi: 'DTwP या DTaP, बूस्टर 2' }, why: WHY.dpt, from: y(4), to: y(6), last: y(7) },
  { id: 'ipvb2', list: 'iap' as const, name: { en: 'Polio injection (IPV), booster 2', hi: 'पोलियो का इंजेक्शन (IPV), बूस्टर 2' }, why: WHY.polio, from: y(4), to: y(6) },
  ...EXTRA.filter((d) => /^(hpv\d|tdap10)$/.test(d.id)),
  { id: 'td16', list: 'iap' as const, name: { en: 'Td or Tdap at 16 to 18 years', hi: 'Td या Tdap, 16 से 18 साल पर' }, why: WHY.td, from: y(16), to: y(18) },
].map(asIap);

// ---------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------
const two = (n: number) => String(n).padStart(2, '0');
/** The same day so many months later, or the last day of that month when there is none. */
export function add(date: string, a: Age): string {
  let [yy, mm, dd] = date.split('-').map(Number);
  const m = mm - 1 + (a.m ?? 0);
  yy += Math.floor(m / 12);
  mm = m % 12;
  dd = Math.min(dd, new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate());
  const t = new Date(Date.UTC(yy, mm, dd + (a.d ?? 0) + (a.w ?? 0) * 7));
  return `${t.getUTCFullYear()}-${two(t.getUTCMonth() + 1)}-${two(t.getUTCDate())}`;
}
export type Status = 'given' | 'over' | 'late' | 'now' | 'soon' | 'later';
export interface Row extends Dose {
  due: string;
  /** Last day of the usual time. */
  end: string;
  /** The date moved because the dose before was given late. */
  moved: boolean;
  status: Status;
  got?: Given;
  group: string;
}
const label = (d: Dose): Two => {
  const one = (a: Age): [number, 'w' | 'm' | 'y'] => (a.w ? [a.w, 'w'] : (a.m ?? 0) >= 48 && (a.m ?? 0) % 12 === 0 ? [a.m! / 12, 'y'] : [a.m ?? 0, 'm']);
  if (d.id === 'hpv2') return { en: '6 months after dose 1', hi: 'ख़ुराक 1 के 6 महीने बाद' };
  if (!d.from.w && !d.from.m) return { en: 'At birth', hi: 'जन्म पर' };
  const [n, u] = one(d.from);
  const [k, v] = one(d.to);
  const en = { w: 'weeks', m: 'months', y: 'years' };
  const hi = { w: 'हफ़्ते', m: 'महीने', y: 'साल' };
  // A range is printed where the lists print one.
  if (u !== 'w' && u === v && !(d.list === 'iap' && /^je/.test(d.id)) && /^(mr|pcvb|fipv3|je|vita1$|vita2$|dptb|opvb|tcv|hepa2|var2|mmr3|hpv1|ipvb|td16)/.test(d.id) && !(d.id === 'td16' && d.list === 'nis')) {
    const until = d.id === 'hepa2' || d.id === 'var2' ? 19 : k;
    return { en: `${n} to ${until} ${en[u]}`, hi: `${n} से ${until} ${hi[u]}` };
  }
  return { en: `${n} ${en[u]}`, hi: `${n} ${hi[u]}` };
};
export const ageLabel = label;

export function dosesFor(c: Child): Dose[] {
  const list = c.mode === 'nis' ? NIS : c.mode === 'iap' ? FULL : [...NIS.filter((d) => !EXTRA.some((e) => e.id === d.id)), ...EXTRA];
  return list.filter((d) => (d.only === 'je' ? c.je : d.only === 'g' ? c.sex !== 'b' : d.only === 'b' ? c.sex === 'b' : true));
}
const months = (a: Age) => (a.m ?? 0) + (a.w ?? 0) / 4.348 + (a.d ?? 0) / 30.44;
export function plan(c: Child, today: string): Row[] {
  const rows = dosesFor(c)
    .map((d): Row => {
      let due = add(c.dob, d.from);
      const before = d.after && c.given[d.after.id];
      const wait = before?.d ? add(before.d, d.after!.gap) : '';
      const moved = wait > due;
      if (moved) due = wait;
      const end0 = add(c.dob, d.to);
      const room = add(due, { w: 4 });
      const end = moved && end0 < room ? room : end0;
      const got = c.given[d.id];
      const status: Status = got ? 'given' : today < due ? (due <= add(today, { d: 30 }) ? 'soon' : 'later') : d.last && today > add(c.dob, d.last) ? 'over' : today <= end ? 'now' : 'late';
      return { ...d, due, end, moved, status, got, group: label(d).en };
    })
    .sort((a, b) => months(a.from) - months(b.from));
  const find = (id: string) => rows.find((x) => x.id === id);
  for (const r of rows) {
    if (r.got) continue;
    const [, series, n] = /^(penta|rota|fipv|pcv|mr|vita|fluy)(\d|b)$/.exec(r.id) ?? [];
    if (!series) continue;
    // A series that is no longer started has no later doses either.
    if (/penta|rota|fipv|pcv|mr/.test(series) && n !== '1' && find(`${series}1`)?.status === 'over') r.status = 'over';
    // A missed yearly or half-yearly dose is not made up once the next one is due.
    if (/vita|fluy/.test(series) && r.status === 'late' && (find(`${series}${Number(n) + 1}`)?.due ?? '9') <= today) r.status = 'over';
  }
  return rows;
}
export interface Visit {
  label: Two;
  rows: Row[];
}
export function visits(rows: Row[]): Visit[] {
  const out: Visit[] = [];
  for (const r of rows) {
    const key = `${months(r.from).toFixed(2)}`;
    const v = out.find((x) => `${months(x.rows[0].from).toFixed(2)}` === key);
    if (v) v.rows.push(r);
    else out.push({ label: label(r), rows: [r] });
  }
  return out;
}
/** Vaccines that are not given yet, by the day on which they fall due. */
export function upcoming(rows: Row[], today: string): { date: string; rows: Row[] }[] {
  const by = new Map<string, Row[]>();
  for (const r of rows) if (r.due >= today && r.status !== 'given') by.set(r.due, [...(by.get(r.due) ?? []), r]);
  return [...by].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([date, list]) => ({ date, rows: list }));
}
export function ageText(dob: string, today: string, l: Lang): string {
  const days = Math.round((Date.parse(today) - Date.parse(dob)) / 864e5);
  let m = (Number(today.slice(0, 4)) - Number(dob.slice(0, 4))) * 12 + Number(today.slice(5, 7)) - Number(dob.slice(5, 7));
  if (add(dob, { m }) > today) m--;
  const u = l === 'hi' ? { d: 'दिन', w: 'हफ़्ते', m: 'महीने', y: 'साल' } : { d: 'days', w: 'weeks', m: 'months', y: 'years' };
  if (days < 14) return `${days} ${days === 1 && l === 'en' ? 'day' : u.d}`;
  if (m < 3) return `${Math.floor(days / 7)} ${u.w}`;
  if (m < 24) return `${m} ${u.m}`;
  return `${Math.floor(m / 12)} ${u.y}${m % 12 ? ` ${m % 12} ${m % 12 === 1 && l === 'en' ? 'month' : u.m}` : ''}`;
}

// ---------------------------------------------------------------------------
// Calendar file (RFC 5545)
// ---------------------------------------------------------------------------
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
/** Lines of at most 75 bytes, never cut inside a letter. */
function fold(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = '';
  let n = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (n + b > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = '';
      n = 0;
    }
    cur += ch;
    n += b;
  }
  return [...out, cur].join('\r\n ');
}
export function toIcs(c: Child, today: string, before: number, l: Lang): { text: string; count: number } {
  const list = upcoming(plan(c, today), today);
  const flat = (d: string) => d.replace(/-/g, '');
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const w = l === 'hi' ? { title: 'टीका', note: 'डॉक्टर या ANM से तारीख पक्की करें। जाते समय टीकाकरण कार्ड साथ रखें।', usual: 'तय समय:' } : { title: 'Vaccination', note: 'Confirm the date with the doctor or the ANM. Take the vaccination card with you.', usual: 'Usual time:' };
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tuloza//Vaccination list//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const v of list) {
    const text = v.rows.map((r) => r.name[l]).join(', ');
    lines.push(
      'BEGIN:VEVENT', `UID:${c.id}-${flat(v.date)}@tuloza`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${flat(v.date)}`, `DTEND;VALUE=DATE:${flat(add(v.date, { d: 1 }))}`,
      `SUMMARY:${esc(`${w.title}: ${c.name} (${label(v.rows[0])[l]})`)}`, `DESCRIPTION:${esc(`${text}\n${w.usual} ${v.date}${v.rows[0].end > v.date ? ` - ${v.rows[0].end}` : ''}\n${w.note}`)}`, 'TRANSP:TRANSPARENT',
    );
    // An all-day event starts at midnight; ring at 9 in the morning.
    for (const t of [...(before ? [`-P${before - 1 ? `${before - 1}D` : ''}T15H`] : []), 'PT9H']) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`${w.title}: ${c.name}`)}`, `TRIGGER:${t}`, 'END:VALARM');
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return { text: lines.map(fold).join('\r\n') + '\r\n', count: list.length };
}
