import type { TaskPage } from './types';

/*
 * Tables of money are worked out here with the same formulas as the tools.
 * KB, pixel, DPI and quality figures were measured by running the tools on a 2550 × 3188 px studio portrait,
 * two 12 megapixel camera photos, a signature on grey paper and a sample A4 marksheet of 2480 × 3508 px.
 */
const inr = (n: number, d = 0) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const LAKH = 100_000;
const emi = (loan: number, rate: number, months: number) => {
  const i = rate / 1200;
  const f = (1 + i) ** months;
  return (loan * i * f) / (f - 1);
};
/** What is still owed after `paid` instalments. */
const owed = (loan: number, rate: number, months: number, paid: number) => {
  const i = rate / 1200;
  const f = (1 + i) ** paid;
  return loan * f - (emi(loan, rate, months) * (f - 1)) / i;
};
/** Payments at the start of each month, as in the SIP calculator. */
const sip = (monthly: number, rate: number, years: number) => {
  const i = rate / 1200;
  return ((monthly * ((1 + i) ** (years * 12) - 1)) / i) * (1 + i);
};
const fd = (p: number, rate: number, years: number, perYear = 4) => p * (1 + rate / (100 * perYear)) ** (perYear * years);
/** Each instalment grows by quarterly compounding for the months it stays, as in the RD calculator. */
const rd = (monthly: number, rate: number, months: number) => {
  let s = 0;
  for (let k = 1; k <= months; k++) s += monthly * (1 + rate / 400) ** (k / 3);
  return s;
};
/** One deposit a year before 5 April. */
const ppfYearly = (dep: number, rate: number, years: number) => {
  let b = 0;
  for (let y = 0; y < years; y++) b = (b + dep) * (1 + rate / 100);
  return b;
};
/** One deposit a month: before the 5th it earns for that month, later it does not. Interest is added once a year. */
const ppfMonthly = (dep: number, rate: number, years: number, early = true) => {
  let b = 0;
  for (let y = 0; y < years; y++) {
    let interest = 0;
    for (let m = 0; m < 12; m++) {
      if (early) b += dep;
      interest += (b * rate) / 1200;
      if (!early) b += dep;
    }
    b += interest;
  }
  return b;
};

const HOME_RATES = [7.5, 8, 8.5, 9, 9.5];
const emiRows = (loan: number) => HOME_RATES.map((r) => [`${r}%`, ...[120, 180, 240, 300, 360].map((m) => inr(emi(loan, r, m)))]);
/** A 20 year loan at 8.5% that moves to a lower rate after some years, for the time that is left. */
const moveRows = (loan: number, to: number, after: number[], name: (y: number) => string) =>
  after.map((y) => {
    const left = 240 - y * 12;
    const b = owed(loan, 8.5, 240, y * 12);
    const cut = emi(b, 8.5, left) - emi(b, to, left);
    return [name(y), inr(b), inr(emi(b, to, left)), inr(cut * left)];
  });
const sipRows = (monthly: number, name: (y: number) => string) =>
  [1, 3, 5, 10, 15, 20, 25].map((y) => [name(y), inr(monthly * 12 * y), ...[6, 8, 10, 12].map((r) => inr(sip(monthly, r, y)))]);
const fdRows = (name: (y: number) => string) => [1, 2, 3, 5, 10].map((y) => [name(y), ...[6, 6.5, 7, 7.5].map((r) => inr(fd(LAKH, r, y)))]);
const rdRows = () => [500, 1000, 2000, 3000, 5000].map((m) => [inr(m), inr(m * 60), inr(rd(m, 6.7, 60)), inr(rd(m, 6.7, 60) - m * 60)]);
const ppfRows = () => [500, 1000, 2000, 5000, 12500].map((m) => [inr(m), inr(m * 180), inr(ppfMonthly(m, 7.1, 15)), inr(ppfYearly(m * 12, 7.1, 15))]);
const cgpaRows = () =>
  [5.75, 6.25, 6.75, 7.25, 7.75, 8.25, 8.75, 9.25].map((c) => [c.toFixed(2), `${((c - 0.75) * 10).toFixed(0)}%`, `${(c * 10).toFixed(1)}%`]);

const yr = (y: number) => (y === 1 ? '1 year' : `${y} years`);
const saal = (y: number) => `${y} साल`;

const list: TaskPage[] = [
  // ------------------------------------------------------- Photo to a KB size
  {
    tool: 'image-resizer-kb',
    id: '25kb',
    set: { kb: 25 },
    text: {
      en: {
        label: '25 KB',
        h1: 'Resize an image to 25 KB',
        title: 'Resize Image to 25 KB: Which Forms Accept It',
        description: 'Make a photo or signature of 25 KB or a little less. See which exam and bank forms a 25 KB file passes, and how many pixels stay clear in it.',
        steps: [
          'Find the lowest and the highest KB in your form, then compare them with the table below.',
          'Add the photo. The target stands at 25 KB.',
          'If the form also gives pixels, open Dimensions, choose Exact and enter them.',
          'Read the quality under the preview. Under about 50%, reduce the pixels and look again.',
        ],
        sections: [
          {
            h: 'Will a 25 KB file pass?',
            p: ['25 KB lies inside many ranges at once, so one file can often serve several applications. Only the KB are compared here. The width and height can still differ.'],
            table: {
              head: ['Upload', 'Allowed', '25 KB'],
              rows: [
                ['IBPS PO and Clerk 2026, photo', '20 to 50 KB', 'Passes'],
                ['CTET September 2026, photo', '10 to 100 KB', 'Passes'],
                ['CTET September 2026, signature', '3 to 30 KB', 'Passes'],
                ['NEET UG 2026, photo', '10 to 200 KB', 'Passes'],
                ['RRB NTPC (CEN 07/2026), signature', '30 to 49 KB', 'Too small'],
                ['PAN on the Protean site, photo', 'up to 20 KB', 'Too large'],
              ],
            },
          },
          {
            h: 'Clear pixel sizes at 25 KB',
            p: ['Results from a studio portrait with a plain wall behind it:'],
            table: {
              head: ['Width × height', 'File', 'JPG quality'],
              rows: [
                ['200 × 230 px', '13 KB', '95%, cannot grow further'],
                ['276 × 354 px', '24 KB', '95%'],
                ['413 × 531 px', '25 KB', '84%'],
                ['600 × 600 px', '25 KB', '73%'],
                ['774 × 969 px, Automatic', '25 KB', '45%'],
              ],
            },
          },
          {
            h: 'The background decides a lot',
            p: ['At 413 × 531 px and 20 KB this portrait kept 79% quality. Another test photo, with more detail in it, reached only 40% at the same size. If your result looks rough, take the photo again in front of a plain wall before you look for another tool.'],
          },
        ],
        faq: [
          { q: 'My 200 × 230 px photo stays at 13 KB. How do I reach 20 KB?', a: 'At that size there is not enough detail to fill 20 KB. For a bank form use the IBPS Photo & Signature Resizer, which raises a light file to the minimum without changing the picture.' },
          { q: 'Why is the file 24.8 KB and not exactly 25?', a: 'The tool searches for the highest quality that stays below the target. The next step up would have gone past 25 KB.' },
        ],
      },
      hi: {
        label: '25 KB',
        h1: 'फ़ोटो को 25 KB में करें',
        title: 'फ़ोटो 25 KB में करें: किन फ़ॉर्म में चलेगी',
        description: 'फ़ोटो या सिग्नेचर को 25 KB या उससे ज़रा कम में लाएँ। देखें कि 25 KB की फ़ाइल किन परीक्षा और बैंक फ़ॉर्म में चलती है और कितने पिक्सेल साफ़ रहते हैं।',
        steps: [
          'फ़ॉर्म में कम से कम और ज़्यादा से ज़्यादा KB देखें, फिर नीचे की टेबल से मिलाएँ।',
          'फ़ोटो डालें। साइज़ 25 KB पर रखा है।',
          'फ़ॉर्म में पिक्सेल भी दिए हों तो “डाइमेंशन” में तय चौड़ाई × ऊँचाई चुनकर भरें।',
          'प्रीव्यू के नीचे क्वालिटी पढ़ें। करीब 50% से कम हो तो पिक्सेल घटाकर दोबारा देखें।',
        ],
        sections: [
          {
            h: 'क्या 25 KB की फ़ाइल चलेगी?',
            p: ['25 KB एक साथ कई लिमिट के अंदर आता है, इसलिए एक ही फ़ाइल कई फ़ॉर्म में काम आ सकती है। यहाँ सिर्फ़ KB मिलाए गए हैं। चौड़ाई-ऊँचाई फिर भी अलग हो सकती है।'],
            table: {
              head: ['अपलोड', 'कितना चलता है', '25 KB'],
              rows: [
                ['IBPS PO और क्लर्क 2026, फ़ोटो', '20 से 50 KB', 'चलेगी'],
                ['CTET सितंबर 2026, फ़ोटो', '10 से 100 KB', 'चलेगी'],
                ['CTET सितंबर 2026, सिग्नेचर', '3 से 30 KB', 'चलेगी'],
                ['NEET UG 2026, फ़ोटो', '10 से 200 KB', 'चलेगी'],
                ['RRB NTPC (CEN 07/2026), सिग्नेचर', '30 से 49 KB', 'छोटी पड़ेगी'],
                ['Protean की साइट पर PAN, फ़ोटो', '20 KB तक', 'बड़ी पड़ेगी'],
              ],
            },
          },
          {
            h: '25 KB में कितने पिक्सेल साफ़ रहते हैं',
            p: ['सादी दीवार के आगे खींचे गए एक स्टूडियो पोर्ट्रेट के नतीजे:'],
            table: {
              head: ['चौड़ाई × ऊँचाई', 'फ़ाइल', 'JPG क्वालिटी'],
              rows: [
                ['200 × 230 px', '13 KB', '95%, इससे बड़ी नहीं हो सकती'],
                ['276 × 354 px', '24 KB', '95%'],
                ['413 × 531 px', '25 KB', '84%'],
                ['600 × 600 px', '25 KB', '73%'],
                ['774 × 969 px, अपने-आप', '25 KB', '45%'],
              ],
            },
          },
          {
            h: 'पीछे की दीवार से बहुत फ़र्क़ पड़ता है',
            p: ['413 × 531 px और 20 KB पर इस पोर्ट्रेट की क्वालिटी 79% रही। ज़्यादा बारीकी वाली दूसरी टेस्ट फ़ोटो उसी साइज़ में सिर्फ़ 40% पर रुक गई। नतीजा ख़राब दिखे तो पहले सादी दीवार के आगे नई फ़ोटो लें।'],
          },
        ],
        faq: [
          { q: 'मेरी 200 × 230 px की फ़ोटो 13 KB पर ही रुक जाती है। 20 KB कैसे करूँ?', a: 'इतने छोटे साइज़ में 20 KB भरने लायक बारीकी ही नहीं होती। बैंक के फ़ॉर्म के लिए IBPS फ़ोटो और सिग्नेचर रिसाइज़र लें। वह तस्वीर बदले बिना हल्की फ़ाइल को कम से कम साइज़ तक ले आता है।' },
          { q: 'फ़ाइल 24.8 KB की बनी, ठीक 25 की क्यों नहीं?', a: 'टूल वह सबसे ऊँची क्वालिटी ढूँढता है जो लिमिट के अंदर रहे। एक कदम और बढ़ाने पर फ़ाइल 25 KB से ऊपर चली जाती।' },
        ],
      },
    },
  },
  {
    tool: 'image-resizer-kb',
    id: '40kb',
    set: { kb: 40 },
    text: {
      en: {
        label: '40 KB',
        h1: 'Resize an image to 40 KB',
        title: 'Resize Image to 40 KB for 30 to 50 KB Forms',
        description: 'Bring a photo to 40 KB, the safe middle when a form wants 30 to 50 KB. With measured quality at common pixel sizes and what to do if it stays smaller.',
        steps: [
          'Use this page when the form gives a range such as 30 to 50 KB, or a maximum of 40 KB.',
          'Add the photo and enter the lower limit under Minimum size, so the tool can warn you.',
          'Set Dimensions to Exact with at least 413 × 531 px. Smaller pictures may never reach 30 KB.',
          'Download the file and check its size once more in your phone or computer.',
        ],
        sections: [
          {
            h: 'Why aim at the middle of a range',
            p: [
              'Phones, computers and websites do not count KB in the same way. 40 KB here means up to 40,960 bytes. A site that divides by 1,000 shows this as 41 KB. A file made for exactly 50 KB can show as 51 KB there and be refused, and one just above 30 KB leaves no room at the bottom. At 40 KB both edges are about 10 KB away.',
              'The RRB NTPC notice (CEN 07/2026) is one case with such edges: its signature must be 30 to 49 KB.',
            ],
          },
          {
            h: 'Which sizes can reach 40 KB',
            p: ['A light file is the usual trouble here. Our plain studio portrait:'],
            table: {
              head: ['Width × height', 'File', 'JPG quality', 'In 30 to 50 KB?'],
              rows: [
                ['200 × 230 px', '13 KB', '95%', 'No'],
                ['276 × 354 px', '24 KB', '95%', 'No'],
                ['413 × 531 px', '39 KB', '92%', 'Yes'],
                ['630 × 810 px', '39 KB', '75%', 'Yes'],
                ['980 × 1226 px, Automatic', '39 KB', '47%', 'Yes, but soft'],
              ],
            },
          },
          {
            h: 'Not enough for a page of text',
            p: ['A sample A4 marksheet had to shrink to 566 × 801 px to fit in 40 KB. Names and marks were still readable, the notes in 9 point print were smudged. For a certificate look for a field that allows 100 KB or more.'],
          },
        ],
        faq: [
          { q: 'The note says "below your 30 KB minimum". What now?', a: 'The picture already has the best quality the tool uses. Give it more pixels, for example 413 × 531 instead of 276 × 354. If the form fixes the pixels, use the resizer made for that exam, which can fill the file up.' },
          { q: 'Does WebP give more in 40 KB?', a: 'Yes. At 630 × 810 px our portrait reached 85% quality in 35 KB as WebP, against 75% in 39 KB as JPG. Most application forms refuse WebP, so use it only for your own website.' },
        ],
      },
      hi: {
        label: '40 KB',
        h1: 'फ़ोटो को 40 KB में करें',
        title: 'फ़ोटो 40 KB में करें, 30 से 50 KB वाले फ़ॉर्म के लिए',
        description: 'फ़ॉर्म 30 से 50 KB माँगे तो 40 KB बीच का सुरक्षित साइज़ है। देखें कि किस पिक्सेल पर कितनी क्वालिटी मिली और फ़ाइल छोटी रह जाए तो क्या करें।',
        steps: [
          'यह पेज तब लें जब फ़ॉर्म में 30 से 50 KB जैसी रेंज हो, या ज़्यादा से ज़्यादा 40 KB लिखा हो।',
          'फ़ोटो डालें और “कम से कम साइज़” में नीचे वाली लिमिट लिखें, ताकि टूल बता सके।',
          '“डाइमेंशन” में तय साइज़ चुनें और कम से कम 413 × 531 px रखें। इससे छोटी फ़ोटो शायद 30 KB तक पहुँचे ही नहीं।',
          'डाउनलोड के बाद फ़ोन या कंप्यूटर में साइज़ एक बार फिर देख लें।',
        ],
        sections: [
          {
            h: 'रेंज के बीच का साइज़ क्यों रखें',
            p: [
              'फ़ोन, कंप्यूटर और वेबसाइट KB एक जैसे नहीं गिनते। यहाँ 40 KB का मतलब 40,960 बाइट तक है। 1,000 से भाग देने वाली साइट इसे 41 KB दिखाएगी। ठीक 50 KB की फ़ाइल वहाँ 51 KB दिखकर रुक सकती है, और 30 से ज़रा ऊपर वाली के पास नीचे जगह नहीं बचती। 40 KB पर दोनों किनारे करीब 10 KB दूर हैं।',
              'RRB NTPC के नोटिस (CEN 07/2026) में ऐसी ही लिमिट है: सिग्नेचर 30 से 49 KB का चाहिए।',
            ],
          },
          {
            h: 'कौन से साइज़ 40 KB तक पहुँचते हैं',
            p: ['यहाँ दिक्कत अक्सर हल्की फ़ाइल की होती है। सादे बैकग्राउंड वाले हमारे पोर्ट्रेट के नतीजे:'],
            table: {
              head: ['चौड़ाई × ऊँचाई', 'फ़ाइल', 'JPG क्वालिटी', '30 से 50 KB में?'],
              rows: [
                ['200 × 230 px', '13 KB', '95%', 'नहीं'],
                ['276 × 354 px', '24 KB', '95%', 'नहीं'],
                ['413 × 531 px', '39 KB', '92%', 'हाँ'],
                ['630 × 810 px', '39 KB', '75%', 'हाँ'],
                ['980 × 1226 px, अपने-आप', '39 KB', '47%', 'हाँ, पर थोड़ी धुंधली'],
              ],
            },
          },
          {
            h: 'पूरे पेज के लिए 40 KB कम है',
            p: ['40 KB में आने के लिए A4 मार्कशीट का नमूना 566 × 801 px तक सिकुड़ गया। नाम और नंबर पढ़े गए, पर 9 पॉइंट के छोटे नोट धुंधले हो गए। सर्टिफ़िकेट वहीं अपलोड करें जहाँ 100 KB या ज़्यादा की छूट हो।'],
          },
        ],
        faq: [
          { q: 'टूल बताता है कि फ़ाइल मेरे कम से कम 30 KB से छोटी रह गई। अब?', a: 'क्वालिटी पहले से सबसे ऊपर है। पिक्सेल बढ़ाएँ, जैसे 276 × 354 की जगह 413 × 531। फ़ॉर्म में पिक्सेल तय हों तो उसी परीक्षा वाला रिसाइज़र लें, वह फ़ाइल को कम से कम साइज़ तक भर सकता है।' },
          { q: 'क्या WebP में 40 KB में ज़्यादा क्वालिटी मिलती है?', a: 'हाँ। 630 × 810 px पर हमारा पोर्ट्रेट WebP में 35 KB पर 85% क्वालिटी का रहा, JPG में 39 KB पर 75% का। पर ज़्यादातर फ़ॉर्म WebP नहीं लेते, इसलिए इसे अपनी वेबसाइट के लिए ही रखें।' },
        ],
      },
    },
  },
  {
    tool: 'image-resizer-kb',
    id: '150kb',
    set: { kb: 150 },
    text: {
      en: {
        label: '150 KB',
        h1: 'Resize an image to 150 KB',
        title: 'Resize Image to 150 KB: ID Cards, Pages, Web Photos',
        description: 'Get a picture under 150 KB. Measured results for a marksheet page, a portrait and outdoor photos, and why 150 KB suits a web page with many images.',
        steps: [
          'Crop away the table or wall around the document or person.',
          'Add the picture. It is saved as a JPG of at most 150 KB.',
          'For a website, choose Limit the longest side and type 1200.',
          'For a document, open the result and read a roll number or date in it.',
        ],
        sections: [
          {
            h: 'What we got at 150 KB',
            p: ['Four different pictures, same target:'],
            table: {
              head: ['Picture', 'Width × height', 'Quality'],
              rows: [
                ['Portrait, longest side 1200 px', '960 × 1200 px', '84%'],
                ['Portrait, exact size', '1200 × 1600 px', '68%'],
                ['Sample A4 marksheet, Automatic', '1255 × 1775 px', '40%'],
                ['Mountain landscape, Automatic', '1630 × 1222 px', '35%'],
              ],
            },
          },
          {
            h: 'A page gains a third over 100 KB',
            p: ['The same marksheet came out at 939 × 1329 px in 100 KB. With 150 KB it kept a third more pixels in each direction, about 150 for every inch of paper. Small print and the text inside a round stamp profit most from that.'],
          },
          {
            h: 'For a shop or blog page',
            p: ['Twenty product photos of 150 KB add up to about 3 MB. The same twenty straight from a camera at 2 MB each would be 40 MB, which is slow and costly on mobile data. 1200 px on the longest side is enough for a photo that fills a phone screen.'],
          },
        ],
        faq: [
          { q: 'My form allows 200 KB. Is 150 a better choice?', a: 'For a passport size photo it makes no difference: at 413 × 531 px our test photos never went above 74 KB. For a scanned page use the full 200, since every KB makes the text clearer.' },
          { q: 'Why does the landscape get lower quality than the portrait?', a: 'Rocks, waves and leaves are fine detail over the whole picture. A portrait has large calm areas such as the wall and the skin, which take little data.' },
        ],
      },
      hi: {
        label: '150 KB',
        h1: 'फ़ोटो को 150 KB में करें',
        title: 'फ़ोटो 150 KB में करें: कागज़ात और वेबसाइट के लिए',
        description: 'फ़ोटो को 150 KB के अंदर लाएँ। मार्कशीट, पोर्ट्रेट और बाहर की फ़ोटो पर मिले नतीजे देखें और जानें कि ज़्यादा फ़ोटो वाले वेब पेज पर 150 KB क्यों ठीक है।',
        steps: [
          'कागज़ या व्यक्ति के आसपास की मेज़ और दीवार पहले काट दें।',
          'फ़ोटो डालें। वह ज़्यादा से ज़्यादा 150 KB की JPG में बनेगी।',
          'वेबसाइट के लिए “सबसे लंबी साइड की लिमिट” चुनें और 1200 लिखें।',
          'कागज़ की फ़ोटो हो तो नतीजा खोलकर रोल नंबर या तारीख़ पढ़ लें।',
        ],
        sections: [
          {
            h: '150 KB में क्या मिला',
            p: ['चार अलग तस्वीरें, साइज़ एक ही:'],
            table: {
              head: ['तस्वीर', 'चौड़ाई × ऊँचाई', 'क्वालिटी'],
              rows: [
                ['पोर्ट्रेट, सबसे लंबी साइड 1200 px', '960 × 1200 px', '84%'],
                ['पोर्ट्रेट, तय साइज़', '1200 × 1600 px', '68%'],
                ['A4 मार्कशीट का नमूना, अपने-आप', '1255 × 1775 px', '40%'],
                ['पहाड़ों का नज़ारा, अपने-आप', '1630 × 1222 px', '35%'],
              ],
            },
          },
          {
            h: 'पूरे पेज को 100 KB से एक तिहाई ज़्यादा पिक्सेल',
            p: ['यही मार्कशीट 100 KB में 939 × 1329 px की बनी थी। 150 KB में हर तरफ़ एक तिहाई ज़्यादा पिक्सेल बचे, यानी कागज़ के हर इंच पर करीब 150। छोटे अक्षर और गोल मुहर के अंदर का लिखा इससे सबसे ज़्यादा साफ़ होता है।'],
          },
          {
            h: 'दुकान या ब्लॉग के पेज के लिए',
            p: ['150 KB की बीस फ़ोटो मिलाकर करीब 3 MB होती हैं। वही बीस फ़ोटो कैमरे से सीधे, 2 MB की एक, लगाएँ तो 40 MB हो जाएँगी। मोबाइल डेटा पर इतना पेज धीरे खुलेगा और महँगा पड़ेगा। फ़ोन की पूरी स्क्रीन भरने के लिए सबसे लंबी साइड 1200 px काफ़ी है।'],
          },
        ],
        faq: [
          { q: 'फ़ॉर्म में 200 KB तक की छूट है। क्या 150 रखना बेहतर है?', a: 'पासपोर्ट साइज़ फ़ोटो में कोई फ़र्क़ नहीं पड़ता: 413 × 531 px पर हमारी टेस्ट फ़ोटो 74 KB से ऊपर गईं ही नहीं। स्कैन किए पेज के लिए पूरे 200 लें, हर KB से अक्षर साफ़ होते हैं।' },
          { q: 'पहाड़ों वाली फ़ोटो की क्वालिटी पोर्ट्रेट से कम क्यों है?', a: 'पत्थर, लहरें और पत्ते पूरी फ़ोटो में बारीकी भर देते हैं। पोर्ट्रेट में दीवार और त्वचा जैसे सपाट हिस्से होते हैं, जो कम जगह लेते हैं।' },
        ],
      },
    },
  },
  {
    tool: 'image-resizer-kb',
    id: '300kb',
    set: { kb: 300 },
    text: {
      en: {
        label: '300 KB',
        h1: 'Resize an image to 300 KB',
        title: 'Resize Image to 300 KB for Visa Photos and Scans',
        description: 'Bring a photo or scan under 300 KB, the upper limit for a photo on the Indian visa form. See which pixel sizes come near 300 KB and which never do.',
        steps: [
          'Add the photo or scan. The upper limit is 300 KB.',
          'For the Indian visa form set Dimensions to Exact with equal width and height, between 350 and 1000 px.',
          'For a document stay on Automatic, so that it keeps as many pixels as fit.',
          'Check the size and the preview, then download the JPG.',
        ],
        sections: [
          {
            h: 'Photo for the Indian visa application',
            p: [
              'The guide on indianvisaonline.gov.in asks for a JPEG of 10 to 300 KB, from 350 × 350 to 1000 × 1000 px. A square portrait hardly touches that limit:',
            ],
            table: {
              head: ['Square size', 'Largest file we got', 'JPG quality'],
              rows: [
                ['350 × 350 px', '31 KB', '95%'],
                ['600 × 600 px', '87 KB', '95%'],
                ['1000 × 1000 px', '292 KB', '94%'],
              ],
            },
          },
          {
            h: 'If the visa form still refuses the photo',
            p: ['The KB are then rarely the reason. Look at the shape first: a phone photo is taller than wide and must be cut to a square. Next look at the format, since PNG and HEIC are not accepted. This page fixes both when Exact is set, as it crops to the centre and always saves a JPG.'],
          },
          {
            h: 'Scans and outdoor pictures',
            p: ['A sample A4 marksheet fitted at 1792 × 2535 px, about 217 pixels for each inch of paper, with 46% quality. A 12 megapixel mountain view came down to 2260 × 1695 px. Both are far more than a screen shows, so 300 KB is a good size for sending pages one by one by email.'],
          },
        ],
        faq: [
          { q: 'Is a small file a disadvantage when 300 KB are allowed?', a: 'No. For the visa form anything from 10 KB up counts. A sharp 600 × 600 px photo of 87 KB is better than a blurred one blown up to 300 KB.' },
          { q: 'Can I use this for a GATE signature?', a: 'GATE 2027 allows a signature of 3 to 300 KB, but also fixes its shape and pixels. The GATE Photo & Signature Resizer checks all of that together.' },
        ],
      },
      hi: {
        label: '300 KB',
        h1: 'फ़ोटो को 300 KB में करें',
        title: 'फ़ोटो 300 KB में करें: वीज़ा फ़ोटो और स्कैन',
        description: 'फ़ोटो या स्कैन को 300 KB के अंदर लाएँ। भारतीय वीज़ा फ़ॉर्म में फ़ोटो की यही लिमिट है। देखें कि कौन से पिक्सेल 300 KB के पास पहुँचते हैं।',
        steps: [
          'फ़ोटो या स्कैन डालें। ज़्यादा से ज़्यादा साइज़ 300 KB रखा है।',
          'भारतीय वीज़ा फ़ॉर्म के लिए “डाइमेंशन” में तय साइज़ चुनें और चौड़ाई-ऊँचाई बराबर रखें, 350 से 1000 px के बीच।',
          'कागज़ की फ़ोटो हो तो “अपने-आप” रहने दें, ताकि ज़्यादा से ज़्यादा पिक्सेल बचें।',
          'साइज़ और प्रीव्यू देखकर JPG डाउनलोड करें।',
        ],
        sections: [
          {
            h: 'भारतीय वीज़ा आवेदन की फ़ोटो',
            p: ['indianvisaonline.gov.in की गाइड 10 से 300 KB की JPEG माँगती है, 350 × 350 से 1000 × 1000 px तक। चौकोर पोर्ट्रेट इस लिमिट तक मुश्किल से पहुँचता है:'],
            table: {
              head: ['चौकोर साइज़', 'सबसे बड़ी फ़ाइल', 'JPG क्वालिटी'],
              rows: [
                ['350 × 350 px', '31 KB', '95%'],
                ['600 × 600 px', '87 KB', '95%'],
                ['1000 × 1000 px', '292 KB', '94%'],
              ],
            },
          },
          {
            h: 'वीज़ा फ़ॉर्म फिर भी फ़ोटो न ले तो',
            p: ['तब वजह अक्सर KB नहीं होती। पहले आकार देखें: फ़ोन की फ़ोटो चौड़ाई से ज़्यादा लंबी होती है, उसे चौकोर काटना पड़ता है। फिर फ़ॉर्मैट देखें, PNG और HEIC वहाँ नहीं चलते। तय साइज़ भरने पर यह पेज दोनों ठीक कर देता है: बीच से चौकोर काटता है और हमेशा JPG बनाता है।'],
          },
          {
            h: 'स्कैन और बाहर की तस्वीरें',
            p: ['A4 मार्कशीट का नमूना 1792 × 2535 px पर आ गया, यानी कागज़ के हर इंच पर करीब 217 पिक्सेल, क्वालिटी 46%। 12 मेगापिक्सेल की पहाड़ों वाली फ़ोटो 2260 × 1695 px की बनी। दोनों स्क्रीन की ज़रूरत से कहीं ज़्यादा हैं, इसलिए एक-एक पेज ईमेल करने के लिए 300 KB अच्छा साइज़ है।'],
          },
        ],
        faq: [
          { q: '300 KB की छूट हो और फ़ाइल छोटी बने तो नुकसान है?', a: 'नहीं। वीज़ा फ़ॉर्म में 10 KB से ऊपर सब चलता है। 87 KB की साफ़ 600 × 600 px फ़ोटो, खींचकर 300 KB की गई धुंधली फ़ोटो से अच्छी है।' },
          { q: 'क्या GATE का सिग्नेचर यहाँ बना सकता हूँ?', a: 'GATE 2027 में सिग्नेचर 3 से 300 KB तक चलता है, पर उसका आकार और पिक्सेल भी तय हैं। उसके लिए अंग्रेज़ी में GATE Photo & Signature Resizer है, जो सब एक साथ जाँचता है।' },
        ],
      },
    },
  },
  {
    tool: 'image-resizer-kb',
    id: '2mb',
    set: { kb: 2000 },
    text: {
      en: {
        label: '2 MB',
        h1: 'Compress an image to 2 MB',
        title: 'Compress Image to 2 MB Without Losing Pixels',
        description: 'Bring a camera photo under 2 MB while it keeps all its pixels. With print sizes, how many fit in one email, and when a photo should be left alone.',
        steps: [
          'Look at the size of the photo first. If it is already under 2 MB, upload it as it is.',
          'Add the larger photos. Each one gets a target of 2000 KB.',
          'Leave Dimensions on Automatic so the full resolution stays.',
          'Save the result next to the original, not over it.',
        ],
        sections: [
          {
            h: 'Do not run a small photo through this page',
            p: ['The tool always saves a new JPG. A photo that is already under 2 MB comes out no larger than it was, but it does not get sharper either, and a second JPG save costs a little quality. If the form accepts your original, send that.'],
          },
          {
            h: 'Quality at 2 MB with every pixel kept',
            p: ['Measured with real pictures and the target of 2000 KB:'],
            table: {
              head: ['Picture', 'Pixels', 'JPG quality'],
              rows: [
                ['Mountain landscape', '4000 × 3000', '85%'],
                ['Dog in a patterned blanket', '3000 × 4000', '79%'],
                ['Portrait', '2550 × 3188', '82%'],
                ['Sample A4 marksheet', '2480 × 3508', '92%'],
              ],
            },
          },
          {
            h: 'Printing and sending',
            p: [
              'A 3000 × 4000 px photo prints at 25 × 34 cm with 300 pixels per inch. That is larger than an A4 sheet, so 2 MB is plenty for a home print or a photo lab.',
              'An email grows by about a third when files are attached. With a mail limit of 25 MB, about nine photos of this size fit in one message.',
            ],
          },
          {
            h: '2 MB in bytes',
            p: ['2000 KB here are 2,048,000 bytes. That is below 2 MB where a site counts 2,097,152 bytes. If a site means exactly 2,000,000 bytes and refuses the file, type 1950 as the target.'],
          },
        ],
        faq: [
          { q: 'Does the photo look worse at 2 MB than at 5 MB?', a: 'On a screen you will hardly find a difference at about 80% quality. Zoom in to sharp edges against the sky if you want to check, since faint noise shows there first.' },
          { q: 'Are the date and place of the photo kept?', a: 'No. The picture is drawn anew, so the camera data is not copied. This is useful before you post a photo in public. Keep the original if you need the date.' },
        ],
      },
      hi: {
        label: '2 MB',
        h1: 'फ़ोटो को 2 MB में करें',
        title: 'फ़ोटो 2 MB से कम करें, पिक्सेल घटाए बिना',
        description: 'कैमरे की फ़ोटो को 2 MB के अंदर लाएँ और पूरे पिक्सेल रखें। प्रिंट का साइज़, एक ईमेल में कितनी फ़ोटो जाएँगी और फ़ोटो को कब न छेड़ें, यह भी जानें।',
        steps: [
          'पहले फ़ोटो का साइज़ देखें। वह 2 MB से कम है तो सीधे अपलोड कर दें।',
          'बड़ी फ़ोटो यहाँ डालें। हर एक के लिए 2000 KB की लिमिट रखी है।',
          '“डाइमेंशन” में “अपने-आप” रहने दें, ताकि पूरे पिक्सेल बचें।',
          'नई फ़ाइल अलग नाम से सेव करें, असली फ़ोटो के ऊपर नहीं।',
        ],
        sections: [
          {
            h: 'छोटी फ़ोटो को यहाँ न डालें',
            p: ['टूल हर बार नई JPG बनाता है। जो फ़ोटो पहले से 2 MB से कम है, वह उससे बड़ी नहीं होगी, पर ज़्यादा साफ़ भी नहीं होगी, और दोबारा सेव करने से क्वालिटी थोड़ी घटती है। फ़ॉर्म में असली फ़ोटो चल जाए, तो वही भेजें।'],
          },
          {
            h: 'पूरे पिक्सेल के साथ 2 MB में क्वालिटी',
            p: ['असली तस्वीरों पर, 2000 KB की लिमिट के साथ:'],
            table: {
              head: ['तस्वीर', 'पिक्सेल', 'JPG क्वालिटी'],
              rows: [
                ['पहाड़ों का नज़ारा', '4000 × 3000', '85%'],
                ['डिज़ाइन वाले कंबल में कुत्ता', '3000 × 4000', '79%'],
                ['पोर्ट्रेट', '2550 × 3188', '82%'],
                ['A4 मार्कशीट का नमूना', '2480 × 3508', '92%'],
              ],
            },
          },
          {
            h: 'प्रिंट करना और भेजना',
            p: [
              '3000 × 4000 px की फ़ोटो 300 पिक्सेल प्रति इंच पर 25 × 34 cm की छपती है। यह A4 से बड़ा है, इसलिए घर के प्रिंट या फ़ोटो लैब के लिए 2 MB काफ़ी है।',
              'फ़ाइल जोड़ने पर ईमेल का साइज़ करीब एक तिहाई बढ़ जाता है। 25 MB की लिमिट वाले ईमेल में इस साइज़ की करीब नौ फ़ोटो एक बार में जाती हैं।',
            ],
          },
          {
            h: '2 MB में कितने बाइट होते हैं',
            p: ['यहाँ 2000 KB का मतलब 2,048,000 बाइट है। जो साइट 2 MB को 2,097,152 बाइट गिनती है, वहाँ यह लिमिट के अंदर है। कोई साइट ठीक 2,000,000 बाइट गिने और फ़ाइल न ले, तो साइज़ में 1950 लिखें।'],
          },
        ],
        faq: [
          { q: 'क्या 2 MB की फ़ोटो 5 MB वाली से ख़राब दिखती है?', a: 'करीब 80% क्वालिटी पर स्क्रीन पर फ़र्क़ ढूँढना मुश्किल है। देखना हो तो आसमान के आगे वाले तीखे किनारों को बड़ा करें, हल्के धब्बे सबसे पहले वहीं आते हैं।' },
          { q: 'क्या फ़ोटो की तारीख़ और जगह बची रहती है?', a: 'नहीं। तस्वीर नए सिरे से बनती है, इसलिए कैमरे की जानकारी उसमें नहीं जाती। फ़ोटो सबके सामने डालने से पहले यह अच्छा है। तारीख़ चाहिए तो असली फ़ोटो संभालकर रखें।' },
        ],
      },
    },
  },
  // ------------------------------------------------------- Exact pixels
  {
    tool: 'image-resize',
    id: '600x600',
    set: { mode: 'size', keep: false, w: 600, h: 600, fit: 'cover', fmt: 'jpeg' },
    text: {
      en: {
        label: '600 × 600 px',
        h1: 'Resize a photo to 600 × 600 pixels',
        title: 'Resize Photo to 600 × 600 Pixels (2 × 2 Inch)',
        description: 'Make a square 600 × 600 px photo, which is 2 × 2 inches at 300 DPI. Compare the US and Indian visa rules for size, KB and head height in pixels.',
        steps: [
          'Take or choose a photo with space above the head and at both shoulders.',
          'Add it. Width and height are set to 600 and the picture is cut to a square from the centre.',
          'Measure the head in the preview against the pixel figures below.',
          'Download the JPG and look at its KB.',
        ],
        sections: [
          {
            h: 'Two visa forms that take this size',
            p: ['600 × 600 px is the smallest photo for a US visa and lies in the middle of the Indian range. The other limits differ.'],
            table: {
              head: ['Rule', 'US visa', 'Indian visa form'],
              rows: [
                ['Square size', '600 to 1200 px', '350 to 1000 px'],
                ['File', 'JPEG, up to 240 KB', 'JPEG, 10 to 300 KB'],
                ['Print size', '2 × 2 inches', '5 × 5 cm (Indian embassy in Bucharest)'],
                ['Head from chin to top of hair', '50 to 69% of the height', '2.5 to 3.5 cm of 5 cm (same embassy)'],
              ],
            },
          },
          {
            h: 'Head height in pixels',
            p: ['50 to 69% of 600 px is 300 to 414 px. If the head is taller, step back or start from a wider photo. If it is shorter, crop closer in the Image Cropper and bring the result here.'],
          },
          {
            h: 'How heavy the file gets',
            p: ['At the preset 90% quality a portrait on a plain wall came to 54 KB and a detailed scene to 99 KB. The US guidance also asks for a compression of 20:1 or less, which means at least about 53 KB at this size. If your file is lighter, move Quality to 95%.'],
          },
        ],
        faq: [
          { q: 'Is 600 × 600 px the same as 51 × 51 mm?', a: 'Yes, if it is printed at 300 DPI. 600 ÷ 300 is 2 inches, and 2 inches are 50.8 mm.' },
          { q: 'Can I replace the background here?', a: 'No, this page only changes the size. The US asks for photos without edits, so take the picture in front of a white wall. The US Visa Photo Maker adds a guide for the head.' },
        ],
      },
      hi: {
        label: '600 × 600 px',
        h1: 'फ़ोटो को 600 × 600 पिक्सेल में करें',
        title: 'फ़ोटो 600 × 600 px में करें (2 × 2 इंच)',
        description: 'चौकोर 600 × 600 px फ़ोटो बनाएँ, यानी 300 DPI पर 2 × 2 इंच। अमेरिका और भारत के वीज़ा में साइज़, KB और सिर की ऊँचाई के नियम साथ में देखें।',
        steps: [
          'ऐसी फ़ोटो लें जिसमें सिर के ऊपर और दोनों कंधों के पास जगह हो।',
          'फ़ोटो डालें। चौड़ाई और ऊँचाई 600 पर है, और फ़ोटो बीच से चौकोर कटती है।',
          'प्रीव्यू में सिर की ऊँचाई नीचे दिए पिक्सेल से मिलाएँ।',
          'JPG डाउनलोड करें और उसके KB देख लें।',
        ],
        sections: [
          {
            h: 'दो वीज़ा फ़ॉर्म जिनमें यह साइज़ चलता है',
            p: ['अमेरिकी वीज़ा में 600 × 600 px सबसे छोटा साइज़ है और भारतीय फ़ॉर्म की रेंज के बीच में आता है। बाकी शर्तें अलग हैं।'],
            table: {
              head: ['नियम', 'अमेरिकी वीज़ा', 'भारतीय वीज़ा फ़ॉर्म'],
              rows: [
                ['चौकोर साइज़', '600 से 1200 px', '350 से 1000 px'],
                ['फ़ाइल', 'JPEG, 240 KB तक', 'JPEG, 10 से 300 KB'],
                ['प्रिंट साइज़', '2 × 2 इंच', '5 × 5 cm (बुख़ारेस्ट का भारतीय दूतावास)'],
                ['ठुड्डी से बालों के ऊपर तक सिर', 'ऊँचाई का 50 से 69%', '5 cm में से 2.5 से 3.5 cm (वही दूतावास)'],
              ],
            },
          },
          {
            h: 'सिर कितने पिक्सेल का हो',
            p: ['600 px का 50 से 69% यानी 300 से 414 px। सिर इससे बड़ा है तो दूर से फ़ोटो लें या चौड़ी फ़ोटो चुनें। छोटा है तो “फ़ोटो क्रॉप करें” टूल में पास से काटकर यहाँ लाएँ।'],
          },
          {
            h: 'फ़ाइल कितनी भारी बनती है',
            p: ['पहले से रखी 90% क्वालिटी पर सादी दीवार वाला पोर्ट्रेट 54 KB का और ज़्यादा बारीकी वाली तस्वीर 99 KB की बनी। अमेरिकी नियम में कंप्रेशन 20:1 से ज़्यादा नहीं होना चाहिए, यानी इस साइज़ पर कम से कम करीब 53 KB। फ़ाइल इससे हल्की हो तो “क्वालिटी” 95% कर दें।'],
          },
        ],
        faq: [
          { q: 'क्या 600 × 600 px और 51 × 51 mm एक ही हैं?', a: 'हाँ, अगर 300 DPI पर छापें। 600 ÷ 300 यानी 2 इंच, और 2 इंच 50.8 mm होते हैं।' },
          { q: 'क्या यहाँ बैकग्राउंड बदल सकता हूँ?', a: 'नहीं, यह पेज सिर्फ़ साइज़ बदलता है। अमेरिका बिना एडिट की फ़ोटो माँगता है, इसलिए सफ़ेद दीवार के आगे ही फ़ोटो लें।' },
        ],
      },
    },
  },
  {
    tool: 'image-resize',
    id: '1280x720',
    set: { mode: 'size', preset: '1280x720t', keep: false, w: 1280, h: 720, fit: 'cover' },
    text: {
      en: {
        label: '1280 × 720 px',
        h1: 'Resize a picture to 1280 × 720 (thumbnail)',
        title: 'Resize Image to 1280 × 720 for a YouTube Thumbnail',
        description: 'Make a 1280 × 720 px picture for a video thumbnail or HD slide. See what YouTube recommends now, the file size as JPG and PNG, and where text is safe.',
        steps: [
          'Add the picture. The YouTube thumbnail preset is chosen.',
          'Check that the face or product is still inside the frame, since a 4:3 photo loses an eighth of its height at the top and at the bottom.',
          'If your source is 3840 px wide or more, consider the 4K preset instead.',
          'Download it as JPG for a photo, or as PNG for a drawing with flat colours.',
        ],
        sections: [
          {
            h: 'YouTube now recommends 3840 × 2160',
            p: [
              'YouTube\'s help page asks for custom thumbnails of 3840 × 2160 px in 16:9, with a width of at least 640 px, and allows files up to 50 MB for videos. So 1280 × 720 is still accepted and has the right shape. It will look softer on a large TV.',
              'Go for 4K only if the picture really has that many pixels. A screenshot of 1280 px does not become sharper when it is enlarged three times.',
            ],
          },
          {
            h: 'File sizes at 1280 × 720',
            p: ['Our camera photos at the preset 90% quality:'],
            table: {
              head: ['Picture', 'Saved as', 'File'],
              rows: [
                ['Black dog on wooden boards', 'JPG', '186 KB'],
                ['Mountain landscape', 'JPG', '282 KB'],
                ['Mountain landscape', 'PNG', '2.0 MB'],
                ['Mountain landscape at 3840 × 2160', 'JPG', '1.8 MB'],
              ],
            },
          },
          {
            h: 'Where to put text and faces',
            p: ['YouTube shows the length of the video in the lower right corner of the thumbnail, so keep words away from there. Then test the text: shrink the preview to a quarter, 320 px wide, as in a list of videos. Letters 120 px high are 30 px high there, and much smaller ones cannot be read.'],
          },
          {
            h: 'An upright photo in a wide frame',
            p: ['With Fill and crop a 3000 × 4000 px photo keeps a strip 1688 px high, less than half. With Fit inside and pad you see all of it: 540 px wide in the middle and 370 px of colour on each side, which is a good place for the title.'],
          },
        ],
        faq: [
          { q: 'Is there a preset for Shorts?', a: 'Shorts are upright. YouTube recommends 2160 × 3840 px for them. Here you can pick Story / Reel 1080 × 1920, which has the same 9:16 shape.' },
          { q: 'Can I use this size for slides?', a: 'Yes, 1280 × 720 matches a 16:9 slide. For a projector or TV with Full HD take 1920 × 1080, which has two and a quarter times as many pixels.' },
        ],
      },
      hi: {
        label: '1280 × 720 px',
        h1: 'फ़ोटो को 1280 × 720 (थंबनेल) में करें',
        title: 'फ़ोटो 1280 × 720 px में करें, YouTube थंबनेल के लिए',
        description: 'वीडियो थंबनेल या HD स्लाइड के लिए 1280 × 720 px की तस्वीर बनाएँ। YouTube अब क्या साइज़ सुझाता है, JPG और PNG कितने भारी हैं और टेक्स्ट कहाँ रखें, देखें।',
        steps: [
          'तस्वीर डालें। YouTube थंबनेल वाला साइज़ चुना हुआ है।',
          'देखें कि चेहरा या सामान फ़्रेम के अंदर है। 4:3 फ़ोटो की ऊँचाई का आठवाँ हिस्सा ऊपर से और उतना ही नीचे से कटता है।',
          'असली तस्वीर 3840 px या ज़्यादा चौड़ी हो तो 4K वाला तैयार साइज़ भी देखें।',
          'फ़ोटो हो तो JPG में, सपाट रंगों वाली ड्रॉइंग हो तो PNG में डाउनलोड करें।',
        ],
        sections: [
          {
            h: 'YouTube अब 3840 × 2160 सुझाता है',
            p: [
              'YouTube के हेल्प पेज पर थंबनेल के लिए 3840 × 2160 px और 16:9 आकार लिखा है, चौड़ाई कम से कम 640 px, और वीडियो के लिए फ़ाइल 50 MB तक। यानी 1280 × 720 अब भी चलता है और आकार भी सही है। बस बड़े टीवी पर थोड़ा धुंधला दिखेगा।',
              '4K तभी लें जब तस्वीर में सच में उतने पिक्सेल हों। 1280 px का स्क्रीनशॉट तीन गुना बड़ा करने से साफ़ नहीं होता।',
            ],
          },
          {
            h: '1280 × 720 पर फ़ाइल का साइज़',
            p: ['कैमरे की हमारी फ़ोटो, पहले से रखी 90% क्वालिटी पर:'],
            table: {
              head: ['तस्वीर', 'फ़ॉर्मैट', 'फ़ाइल'],
              rows: [
                ['लकड़ी के फ़र्श पर काला कुत्ता', 'JPG', '186 KB'],
                ['पहाड़ों का नज़ारा', 'JPG', '282 KB'],
                ['पहाड़ों का नज़ारा', 'PNG', '2.0 MB'],
                ['पहाड़ों का नज़ारा, 3840 × 2160 पर', 'JPG', '1.8 MB'],
              ],
            },
          },
          {
            h: 'टेक्स्ट और चेहरा कहाँ रखें',
            p: ['YouTube थंबनेल के दाएँ नीचे कोने में वीडियो की लंबाई दिखाता है, इसलिए वहाँ शब्द न रखें। फिर टेक्स्ट जाँचें: तस्वीर को चौथाई, यानी 320 px चौड़ी करके देखें, वीडियो की लिस्ट में वह कुछ ऐसी ही दिखती है। 120 px ऊँचे अक्षर वहाँ 30 px के रह जाते हैं, उनसे काफ़ी छोटे पढ़े नहीं जाते।'],
          },
          {
            h: 'खड़ी फ़ोटो को चौड़े फ़्रेम में लगाना',
            p: ['“भरें और किनारे काटें” में 3000 × 4000 px की फ़ोटो से सिर्फ़ 1688 px ऊँची पट्टी बचती है, आधे से भी कम। “पूरी फ़ोटो रखें, खाली जगह भरें” में पूरी फ़ोटो दिखती है: बीच में 540 px चौड़ी और दोनों तरफ़ 370 px रंग, जहाँ टाइटल लिख सकते हैं।'],
          },
        ],
        faq: [
          { q: 'Shorts के लिए कौन सा साइज़ लूँ?', a: 'Shorts खड़े होते हैं और YouTube उनके लिए 2160 × 3840 px सुझाता है। यहाँ “स्टोरी / रील 1080 × 1920” चुन सकते हैं, उसका आकार भी 9:16 ही है।' },
          { q: 'क्या यह साइज़ स्लाइड के लिए ठीक है?', a: 'हाँ, 1280 × 720 का आकार 16:9 स्लाइड जैसा है। Full HD प्रोजेक्टर या टीवी के लिए 1920 × 1080 लें, उसमें सवा दो गुना पिक्सेल होते हैं।' },
        ],
      },
    },
  },
  {
    tool: 'image-resize',
    id: '300x300',
    set: { mode: 'size', keep: false, w: 300, h: 300, fit: 'cover', fmt: 'jpeg' },
    text: {
      en: {
        label: '300 × 300 px',
        h1: 'Resize a picture to 300 × 300 pixels',
        title: 'Resize Image to 300 × 300 Pixels: Logo and Profile',
        description: 'Make a 300 × 300 px square for a profile picture or logo. With the file size as JPG, WebP and PNG, round frames, and logos that must not be cut.',
        steps: [
          'Crop close to the face first. In a picture this small a full body is only a few pixels wide.',
          'Add the photo. It becomes a 300 × 300 px JPG.',
          'For a logo choose Fit inside and pad, and PNG as the output format.',
          'View the result at 100%, the way a website shows it.',
        ],
        sections: [
          {
            h: 'Photo, logo or web page: which format',
            p: ['The same portrait at 300 × 300 px:'],
            table: {
              head: ['Format', 'File', 'Use it for'],
              rows: [
                ['JPG, 90%', '15 KB', 'Profile photos and forms'],
                ['WebP, 90%', '9 KB', 'Your own website'],
                ['PNG', '153 KB', 'Logos, icons and see-through backgrounds'],
              ],
            },
          },
          {
            h: 'A wide logo in a square',
            p: ['A logo of 900 × 300 px would lose its left and right third with Fill and crop. With Fit inside and pad it becomes 300 × 100 px with 100 px of space above and below. Tick Transparent padding and save as PNG if the page behind it is not white.'],
          },
          {
            h: 'Round profile frames cut the corners',
            p: ['Many apps show the square inside a circle. A circle covers about 79% of a square, so everything in the four corners is hidden. Keep the face in the centre and leave a little space above the hair.'],
          },
          {
            h: 'How small 300 pixels are',
            p: ['300 × 300 px are 90,000 pixels, less than one hundredth of a 12 megapixel photo. In print it is one inch, 2.54 cm, at 300 DPI. On a phone screen with three pixels per point it fills a space 100 points wide, so it suits a list or a comment, not a banner.'],
          },
        ],
        faq: [
          { q: 'The form wants 300 × 300 px and at most 20 KB. Does this fit?', a: 'Often. Our three test photos came to 15, 27 and 29 KB. When there is a KB limit, use Resize Image to KB and enter 300 × 300 under Dimensions.' },
          { q: 'Can I enlarge a 150 px picture to 300?', a: 'It works, but no detail is added and it looks soft. Look for a larger original first, for example the photo in your phone gallery and not the copy from a chat.' },
        ],
      },
      hi: {
        label: '300 × 300 px',
        h1: 'फ़ोटो को 300 × 300 पिक्सेल में करें',
        title: 'फ़ोटो 300 × 300 px में करें: प्रोफ़ाइल और लोगो',
        description: 'प्रोफ़ाइल फ़ोटो या लोगो के लिए 300 × 300 px का चौकोर बनाएँ। JPG, WebP और PNG में फ़ाइल का साइज़, गोल फ़्रेम और बिना कटे लोगो लगाने का तरीका।',
        steps: [
          'पहले चेहरे के पास से क्रॉप करें। इतनी छोटी तस्वीर में पूरा शरीर कुछ ही पिक्सेल का रह जाता है।',
          'फ़ोटो डालें। वह 300 × 300 px की JPG बनेगी।',
          'लोगो हो तो “पूरी फ़ोटो रखें, खाली जगह भरें” और फ़ॉर्मैट में PNG चुनें।',
          'नतीजा 100% पर देखें, वेबसाइट पर वह वैसा ही दिखेगा।',
        ],
        sections: [
          {
            h: 'फ़ोटो, लोगो या वेबसाइट: कौन सा फ़ॉर्मैट',
            p: ['एक ही पोर्ट्रेट, 300 × 300 px पर:'],
            table: {
              head: ['फ़ॉर्मैट', 'फ़ाइल', 'किस काम का'],
              rows: [
                ['JPG, 90%', '15 KB', 'प्रोफ़ाइल फ़ोटो और फ़ॉर्म'],
                ['WebP, 90%', '9 KB', 'अपनी वेबसाइट'],
                ['PNG', '153 KB', 'लोगो, आइकन और पारदर्शी बैकग्राउंड'],
              ],
            },
          },
          {
            h: 'चौड़ा लोगो चौकोर में',
            p: ['900 × 300 px के लोगो का बायाँ और दायाँ तिहाई हिस्सा “भरें और किनारे काटें” में कट जाएगा। “पूरी फ़ोटो रखें, खाली जगह भरें” में वह 300 × 100 px का बनता है, ऊपर और नीचे 100-100 px खाली जगह के साथ। पीछे का पेज सफ़ेद न हो तो “खाली जगह पारदर्शी रखें” चुनें और PNG में सेव करें।'],
          },
          {
            h: 'गोल फ़्रेम में कोने कट जाते हैं',
            p: ['कई ऐप चौकोर फ़ोटो को गोले में दिखाते हैं। गोला चौकोर का करीब 79% हिस्सा ही ढकता है, इसलिए चारों कोनों की चीज़ें छिप जाती हैं। चेहरा बीच में रखें और बालों के ऊपर थोड़ी जगह छोड़ें।'],
          },
          {
            h: '300 पिक्सेल कितना छोटा है',
            p: ['300 × 300 px में 90,000 पिक्सेल होते हैं, 12 मेगापिक्सेल फ़ोटो के सौवें हिस्से से भी कम। 300 DPI पर यह एक इंच यानी 2.54 cm का छपता है। लिस्ट या कमेंट के पास की छोटी फ़ोटो के लिए यह ठीक है, बैनर के लिए नहीं।'],
          },
        ],
        faq: [
          { q: 'फ़ॉर्म में 300 × 300 px और 20 KB तक लिखा है। क्या यह चलेगा?', a: 'अक्सर हाँ। हमारी तीन टेस्ट फ़ोटो 15, 27 और 29 KB की बनीं। KB की लिमिट हो तो “फ़ोटो का साइज़ KB में कम करें” टूल लें और उसमें 300 × 300 भरें।' },
          { q: 'क्या 150 px की फ़ोटो 300 की हो सकती है?', a: 'हो जाएगी, पर बारीकी नहीं बढ़ेगी और फ़ोटो धुंधली दिखेगी। पहले बड़ी असली फ़ोटो ढूँढें, जैसे चैट से आई कॉपी की जगह फ़ोन की गैलरी वाली।' },
        ],
      },
    },
  },
  // ------------------------------------------------------- Signature
  {
    tool: 'signature-resizer',
    id: '30kb',
    set: { quick: '1', unit: 'cm', w: 3.5, h: 1.5, dpi: 200, minKB: 4, maxKB: 30 },
    text: {
      en: {
        label: '30 KB',
        h1: 'Signature under 30 KB, 3.5 × 1.5 cm',
        title: 'Signature Resize to 30 KB, 3.5 × 1.5 cm',
        description: 'Resize a signature to 3.5 × 1.5 cm and 4 to 30 KB. See the pixels at 200 and 300 DPI and the one case where 30 KB is the minimum and not the maximum.',
        steps: [
          'Read whether the form says "up to 30 KB" or "from 30 KB". This page is for the first.',
          'Add a photo of your signature on white paper.',
          'Type 300 under DPI if the notice names it. 200 is filled in.',
          'Wait for Pass at Dimensions and File size, then press Download signature.',
        ],
        sections: [
          {
            h: '3.5 × 1.5 cm in pixels and KB',
            p: ['Our test signature in dark blue ink on grey paper, after the paper was cleaned to white:'],
            table: {
              head: ['Size', 'Pixels', 'File', 'JPG quality'],
              rows: [
                ['3.5 × 1.5 cm at 200 DPI', '276 × 118', '10 KB', '98%'],
                ['3.5 × 1.5 cm at 300 DPI', '413 × 177', '17 KB', '98%'],
                ['6 × 2 cm at 200 DPI', '472 × 157', '20 KB', '98%'],
                ['560 × 170 px', '560 × 170', '26 KB', '98%'],
                ['700 × 300 px', '700 × 300', '27 KB', '95%'],
              ],
            },
          },
          {
            h: 'So 30 KB does not limit you here',
            p: ['At 3.5 × 1.5 cm the best quality needs little more than half of 30 KB. If your signature looks poor, the photo is the reason: a tilted phone, a shadow of the hand or a dry pen. Take it again in daylight and leave the KB alone.'],
          },
          {
            h: 'Forms on both sides of 30 KB',
            p: [
              'CTET September 2026 takes a signature of 3 to 30 KB in 3.5 × 1.5 cm, so the file from this page fits.',
              'The RRB NTPC notice (CEN 07/2026) is the opposite: 30 to 49 KB in a box of 35 × 20 mm. A file from here would be too small. The RRB Railway Photo & Signature Resizer has those limits.',
            ],
          },
        ],
        faq: [
          { q: 'Can I use this file for a form that says 10 to 50 KB?', a: 'At 300 DPI yes, our file had 17 KB. At 200 DPI it had 9.9 KB, just under the limit. Set Min KB to 10 and the tool fills the file up.' },
          { q: 'Should the box be full of ink?', a: 'Nearly. Crop to ink leaves a small border by itself. Do not drag the box wide open, or the signature shrinks to a thin line in the middle of 3.5 cm.' },
        ],
      },
      hi: {
        label: '30 KB',
        h1: 'सिग्नेचर 30 KB के अंदर, 3.5 × 1.5 cm',
        title: 'सिग्नेचर 30 KB में करें, 3.5 × 1.5 cm',
        description: 'सिग्नेचर को 3.5 × 1.5 cm और 4 से 30 KB में बदलें। 200 और 300 DPI पर पिक्सेल देखें, और वह फ़ॉर्म भी जहाँ 30 KB ज़्यादा से ज़्यादा नहीं, कम से कम है।',
        steps: [
          'देखें कि फ़ॉर्म में “30 KB तक” लिखा है या “30 KB से”। यह पेज पहले वाले के लिए है।',
          'सफ़ेद कागज़ पर किए सिग्नेचर की फ़ोटो डालें।',
          'नोटिस में 300 DPI लिखा हो तो DPI में 300 भरें। अभी 200 भरा है।',
          'साइज़ और फ़ाइल, दोनों में “पास” दिखे तो डाउनलोड करें।',
        ],
        sections: [
          {
            h: '3.5 × 1.5 cm में कितने पिक्सेल और KB',
            p: ['मटमैले कागज़ पर नीली स्याही का टेस्ट सिग्नेचर, कागज़ सफ़ेद करने के बाद:'],
            table: {
              head: ['साइज़', 'पिक्सेल', 'फ़ाइल', 'JPG क्वालिटी'],
              rows: [
                ['3.5 × 1.5 cm, 200 DPI', '276 × 118', '10 KB', '98%'],
                ['3.5 × 1.5 cm, 300 DPI', '413 × 177', '17 KB', '98%'],
                ['6 × 2 cm, 200 DPI', '472 × 157', '20 KB', '98%'],
                ['560 × 170 px', '560 × 170', '26 KB', '98%'],
                ['700 × 300 px', '700 × 300', '27 KB', '95%'],
              ],
            },
          },
          {
            h: 'यानी यहाँ 30 KB कोई रुकावट नहीं',
            p: ['3.5 × 1.5 cm पर सबसे अच्छी क्वालिटी 30 KB के आधे से ज़रा ऊपर में आ जाती है। सिग्नेचर ख़राब दिखे तो वजह फ़ोटो है: तिरछा फ़ोन, हाथ की परछाईं या सूखा पेन। KB न बदलें, दिन की रोशनी में दोबारा फ़ोटो लें।'],
          },
          {
            h: '30 KB के दोनों तरफ़ के फ़ॉर्म',
            p: [
              'CTET सितंबर 2026 में सिग्नेचर 3.5 × 1.5 cm और 3 से 30 KB का चाहिए, इसलिए यहाँ की फ़ाइल चलेगी।',
              'RRB NTPC का नोटिस (CEN 07/2026) उल्टा है: 35 × 20 mm के बॉक्स में 30 से 49 KB। वहाँ यह फ़ाइल छोटी पड़ेगी। उसके लिए RRB रेलवे फ़ोटो और सिग्नेचर रिसाइज़र में सही लिमिट भरी है।',
            ],
          },
        ],
        faq: [
          { q: 'क्या यही फ़ाइल 10 से 50 KB वाले फ़ॉर्म में चलेगी?', a: '300 DPI पर हाँ, हमारी फ़ाइल 17 KB की थी। 200 DPI पर वह 9.9 KB की थी, यानी लिमिट से ज़रा कम। कम से कम KB में 10 लिख दें, टूल फ़ाइल को वहाँ तक भर देगा।' },
          { q: 'क्या बॉक्स पूरा स्याही से भरा होना चाहिए?', a: 'लगभग। क्रॉप करते समय टूल किनारे पर थोड़ी जगह खुद छोड़ता है। बॉक्स को बहुत चौड़ा न खींचें, वरना 3.5 cm के बीच सिग्नेचर पतली लकीर जैसा रह जाएगा।' },
        ],
      },
    },
  },
  {
    tool: 'signature-resizer',
    id: '50kb',
    set: { quick: '3', unit: 'cm', w: 4, h: 2, dpi: 200, minKB: 10, maxKB: 50 },
    text: {
      en: {
        label: '50 KB',
        h1: 'Signature of 10 to 50 KB, 4 × 2 cm',
        title: 'Signature Resize to 50 KB for CUET and UGC NET',
        description: 'Make a signature JPG of 10 to 50 KB, the range CUET UG 2026 and UGC NET December 2026 name. See what 200, 300 and 600 DPI do to the file size.',
        steps: [
          'Sign with a black or dark blue pen, let the ink dry and photograph it.',
          'Add the photo. 4 × 2 cm, 200 DPI and 10 to 50 KB are filled in.',
          'Change the width and height if your bulletin gives others.',
          'Check that File size shows at least 10 KB and Pass, and download.',
        ],
        sections: [
          {
            h: 'You do not need to come near 50 KB',
            p: ['Any size between the two limits counts the same. DPI is what makes the file larger:'],
            table: {
              head: ['4 × 2 cm at', 'Pixels', 'File', 'JPG quality'],
              rows: [
                ['200 DPI', '315 × 157', '12 KB', '98%'],
                ['300 DPI', '472 × 236', '20 KB', '98%'],
                ['600 DPI', '945 × 472', '46 KB', '96%'],
              ],
            },
          },
          {
            h: 'Forms with 10 to 50 KB',
            p: [
              'The bulletins of CUET UG 2026 and UGC NET December 2026 give these KB limits and no size in centimetres. 4 × 2 cm or 3.5 × 1.5 cm are both usual shapes.',
              'The UGC NET bulletin of June 2026 also mentioned 4 to 30 KB in one place. A file of 10 to 30 KB fits both, and the 200 and 300 DPI versions above do.',
            ],
          },
          {
            h: 'When a form wants 30 KB or more',
            p: ['A clean signature is light. At 35 × 20 mm and 300 DPI ours had 17 KB at the best quality. For the RRB range of 30 to 49 KB the tool added an invisible comment inside the JPG and the file reached 31 KB, with the picture unchanged. Set Min KB to 30 for that.'],
          },
        ],
        faq: [
          { q: 'Is 600 DPI better than 200 DPI?', a: 'On screen it is larger and smoother when someone zooms in. A form shows the signature small, so 200 or 300 DPI looks the same there. Follow the DPI in the notice if there is one.' },
          { q: 'My signature is tall and narrow. What do I do with 4 × 2 cm?', a: 'Leave Fit on Fit with margins. The tool then keeps the whole signature and adds white on the left and right. Crop to fill would cut off the top or bottom.' },
        ],
      },
      hi: {
        label: '50 KB',
        h1: 'सिग्नेचर 10 से 50 KB, 4 × 2 cm',
        title: 'सिग्नेचर 50 KB में करें, CUET और UGC NET के लिए',
        description: 'सिग्नेचर की JPG 10 से 50 KB में बनाएँ। CUET UG 2026 और UGC NET दिसंबर 2026 यही रेंज बताते हैं। 200, 300 और 600 DPI से फ़ाइल कितनी बदलती है, देखें।',
        steps: [
          'काले या गहरे नीले पेन से सिग्नेचर करें, स्याही सूखने दें और फ़ोटो लें।',
          'फ़ोटो डालें। 4 × 2 cm, 200 DPI और 10 से 50 KB पहले से भरा है।',
          'आपके बुलेटिन में दूसरी चौड़ाई-ऊँचाई हो तो बदल दें।',
          'फ़ाइल साइज़ कम से कम 10 KB हो और “पास” दिखे, तब डाउनलोड करें।',
        ],
        sections: [
          {
            h: '50 KB के पास पहुँचना ज़रूरी नहीं',
            p: ['दोनों लिमिट के बीच का हर साइज़ बराबर है। फ़ाइल को बड़ा DPI करता है:'],
            table: {
              head: ['4 × 2 cm', 'पिक्सेल', 'फ़ाइल', 'JPG क्वालिटी'],
              rows: [
                ['200 DPI', '315 × 157', '12 KB', '98%'],
                ['300 DPI', '472 × 236', '20 KB', '98%'],
                ['600 DPI', '945 × 472', '46 KB', '96%'],
              ],
            },
          },
          {
            h: '10 से 50 KB वाले फ़ॉर्म',
            p: [
              'CUET UG 2026 और UGC NET दिसंबर 2026 के बुलेटिन में यही KB लिमिट है, cm में कोई साइज़ नहीं दिया। 4 × 2 cm और 3.5 × 1.5 cm, दोनों आम आकार हैं।',
              'UGC NET के जून 2026 वाले बुलेटिन में एक जगह 4 से 30 KB भी लिखा था। 10 से 30 KB की फ़ाइल दोनों में चलती है, और ऊपर की 200 और 300 DPI वाली फ़ाइलें इसी में आती हैं।',
            ],
          },
          {
            h: 'फ़ॉर्म 30 KB या ज़्यादा माँगे तो',
            p: ['साफ़ सिग्नेचर हल्का होता है। 35 × 20 mm और 300 DPI पर हमारा सिग्नेचर सबसे अच्छी क्वालिटी में भी 17 KB का था। RRB की 30 से 49 KB वाली रेंज के लिए टूल ने JPG के अंदर न दिखने वाला कमेंट जोड़ा और फ़ाइल 31 KB की हो गई, तस्वीर वही रही। इसके लिए कम से कम KB में 30 लिखें।'],
          },
        ],
        faq: [
          { q: 'क्या 600 DPI, 200 DPI से बेहतर है?', a: 'बड़ा करके देखने पर वह ज़्यादा साफ़ दिखता है। फ़ॉर्म में सिग्नेचर छोटा ही दिखता है, इसलिए वहाँ 200 या 300 DPI से फ़र्क़ नहीं पड़ता। नोटिस में DPI लिखा हो तो वही रखें।' },
          { q: 'मेरा सिग्नेचर लंबा और पतला है। 4 × 2 cm में कैसे आएगा?', a: '“फ़िट” में “किनारे छोड़कर फ़िट करें” रहने दें। टूल पूरा सिग्नेचर रखेगा और दोनों तरफ़ सफ़ेद जगह जोड़ेगा। पूरा भरने वाले विकल्प में ऊपर या नीचे का हिस्सा कट जाएगा।' },
        ],
      },
    },
  },
  // ------------------------------------------------------- PDF under a KB limit
  {
    tool: 'pdf-size-for-forms',
    id: '50kb',
    set: { max: 50 },
    text: {
      en: {
        label: '50 KB PDF',
        h1: 'Make a PDF under 50 KB from a photo',
        title: 'JPG to PDF Under 50 KB: One Page and Its Limits',
        description: 'Turn one certificate photo into a PDF under 50 KB. See how sharp a full A4 page stays, why a second page ruins it, and when to export typed text instead.',
        steps: [
          'Check that the form really says 50 KB for the PDF and not for the photo.',
          'Add one straight photo of the page. The maximum is 50 KB.',
          'Press Make PDF and read the Resolution and JPEG quality it reports.',
          'Open the PDF at 100% and read the smallest line that matters, such as the certificate number.',
        ],
        sections: [
          {
            h: 'One page, and not more',
            p: ['Measured with a sample A4 marksheet with 9 to 11 point print and a stamp:'],
            table: {
              head: ['Input', 'Resolution', 'JPEG quality', 'Small print'],
              rows: [
                ['1 page, colour', '72 DPI', '49%', 'Readable, but soft'],
                ['1 page, clean scan', '72 DPI', '49%', 'Readable, on white paper'],
                ['2 pages, colour', '72 DPI', '17%', 'Smudged, digits can be mistaken'],
              ],
            },
          },
          {
            h: 'Greyscale and cropping gave nothing here',
            p: [
              'In Greyscale the page had the same 72 DPI and 49% as in colour. A crop to the upper half of the page rose only to 54%, since the tool again spreads it over the full width of the sheet.',
              'What does help is light. Even daylight without a shadow leaves less to store than a photo under a lamp.',
            ],
          },
          {
            h: 'For text you write yourself',
            p: ['Do not print, photograph and squeeze an application or a self declaration. Type it and export it as PDF from your word processor. Typed letters are stored as text and not as a picture, so a page can stay small and sharp together. Only a page with a stamp or a signature by hand needs the camera.'],
          },
        ],
        faq: [
          { q: 'Why does the tool not go below 72 DPI for two pages?', a: 'At 72 DPI it first lowers the JPEG quality, down to 15%, and only then tries 60, 50 and 40 DPI. Two of our pages just fitted at 17%.' },
          { q: 'The form asks for 20 to 50 KB. Is my file inside?', a: 'Look at PDF size in the result. The tool uses most of the space you allow, and our one page files had 47 KB.' },
        ],
      },
      hi: {
        label: '50 KB की PDF',
        h1: 'फ़ोटो से 50 KB के अंदर PDF बनाएँ',
        title: 'JPG से PDF 50 KB में: एक पेज और उसकी हद',
        description: 'सर्टिफ़िकेट की एक फ़ोटो से 50 KB के अंदर PDF बनाएँ। पूरा A4 पेज कितना साफ़ रहता है, दूसरा पेज क्यों बिगाड़ देता है और टाइप किया पेज कैसे दें, देखें।',
        steps: [
          'पक्का करें कि 50 KB की लिमिट PDF के लिए है, फ़ोटो के लिए नहीं।',
          'पेज की एक सीधी फ़ोटो डालें। लिमिट 50 KB पर रखी है।',
          '“PDF बनाएँ” दबाएँ और नतीजे में रेज़ोल्यूशन और JPEG क्वालिटी पढ़ें।',
          'PDF को 100% पर खोलें और सबसे छोटी ज़रूरी लाइन पढ़ें, जैसे सर्टिफ़िकेट नंबर।',
        ],
        sections: [
          {
            h: 'एक पेज, उससे ज़्यादा नहीं',
            p: ['9 से 11 पॉइंट के अक्षरों और मुहर वाली A4 मार्कशीट के नमूने पर नतीजे:'],
            table: {
              head: ['क्या डाला', 'रेज़ोल्यूशन', 'JPEG क्वालिटी', 'छोटे अक्षर'],
              rows: [
                ['1 पेज, कलर', '72 DPI', '49%', 'पढ़े जाते हैं, पर थोड़े धुंधले'],
                ['1 पेज, साफ़ स्कैन', '72 DPI', '49%', 'पढ़े जाते हैं, कागज़ सफ़ेद'],
                ['2 पेज, कलर', '72 DPI', '17%', 'धब्बेदार, अंक ग़लत पढ़े जा सकते हैं'],
              ],
            },
          },
          {
            h: 'ग्रेस्केल और क्रॉप से यहाँ फ़ायदा नहीं हुआ',
            p: [
              'ग्रेस्केल में भी पेज 72 DPI और 49% पर ही रहा, कलर जैसा। पेज का सिर्फ़ ऊपरी आधा हिस्सा काटकर डाला तो क्वालिटी 54% तक ही पहुँची, क्योंकि टूल उसे फिर शीट की पूरी चौड़ाई में फैला देता है।',
              'असली मदद रोशनी से मिलती है। बिना परछाईं वाली दिन की रोशनी में ली गई फ़ोटो, बल्ब के नीचे वाली से कम जगह लेती है।',
            ],
          },
          {
            h: 'जो पेज आप खुद लिख रहे हैं',
            p: ['आवेदन या स्व-घोषणा को छापकर, फ़ोटो लेकर छोटा करने की ज़रूरत नहीं। उसे टाइप करें और वर्ड प्रोसेसर से सीधे PDF में सेव करें। टाइप किए अक्षर तस्वीर नहीं, टेक्स्ट की तरह रहते हैं, इसलिए पेज छोटा भी रहता है और साफ़ भी। कैमरा सिर्फ़ उस पेज के लिए चाहिए जिस पर मुहर या हाथ का सिग्नेचर हो।'],
          },
        ],
        faq: [
          { q: 'दो पेज पर भी टूल 72 DPI से नीचे क्यों नहीं गया?', a: '72 DPI पर पहुँचकर वह पहले JPEG क्वालिटी घटाता है, 15% तक, और उसके बाद ही 60, 50 और 40 DPI आज़माता है। हमारे दो पेज 17% पर मुश्किल से आ गए।' },
          { q: 'फ़ॉर्म 20 से 50 KB माँगता है। क्या मेरी फ़ाइल ठीक है?', a: 'नतीजे में PDF का साइज़ देखें। टूल दी गई जगह का ज़्यादातर हिस्सा इस्तेमाल करता है। एक पेज की हमारी फ़ाइलें 47 KB की थीं।' },
        ],
      },
    },
  },
  {
    tool: 'pdf-size-for-forms',
    id: '150kb',
    set: { max: 150 },
    text: {
      en: {
        label: '150 KB PDF',
        h1: 'Make a PDF under 150 KB from photos',
        title: 'JPG to PDF Under 150 KB for 1 to 3 Pages',
        description: 'Join photos of a document into a PDF under 150 KB. One page is sharp, two are good and four are poor in our test. Learn what the DPI in the result means.',
        steps: [
          'Add up to three pages in the order the reader needs them.',
          'Keep 150 KB as the maximum and press Make PDF.',
          'Compare the Resolution in the result with the table below.',
          'If it shows 72 DPI, leave out blank backs and cover pages and make the PDF again.',
        ],
        sections: [
          {
            h: 'From one page to four',
            p: ['Colour photos of sample A4 marksheets, 150 KB each time:'],
            table: {
              head: ['Pages', 'Resolution', 'JPEG quality', '9 point print'],
              rows: [
                ['1', '125 DPI', '60%', 'Sharp'],
                ['2', '85 DPI', '62%', 'Clear'],
                ['3', '72 DPI', '52%', 'Readable, but soft'],
                ['4', '72 DPI', '32%', 'Blurred, hard to read'],
              ],
            },
          },
          {
            h: 'How the tool chooses the DPI',
            p: ['It starts at 200 DPI and goes down in fixed steps: 170, 150, 125, 100, 85, 72. It takes a step down whenever the pages would need less than 45% quality, because square blocks around letters are worse than fewer pixels. Below 100 DPI the result depends on how large the print is. Names in a heading survive, footnotes do not.'],
          },
          {
            h: 'Two pages, one limit',
            p: ['The limit is for the whole PDF. A page with a photo or a coloured pattern costs more than a page of plain text, but all pages get the same DPI and quality. If the portal has a separate field for each document, two PDFs of 150 KB show 125 DPI each, where one joined PDF shows 85.'],
          },
        ],
        faq: [
          { q: 'Does Greyscale make two pages sharper?', a: 'Not in our test. Two pages in Greyscale had the same 85 DPI and 62% as in colour. It can still help with a page printed on strongly coloured paper.' },
          { q: 'Is 125 DPI enough to print the certificate again?', a: 'It is readable on paper, but the lines look a little rough next to the original. Printers work with 300 DPI. Keep your first photo for printing and use this file only for the upload.' },
        ],
      },
      hi: {
        label: '150 KB की PDF',
        h1: 'फ़ोटो से 150 KB के अंदर PDF बनाएँ',
        title: 'JPG से PDF 150 KB में, 1 से 3 पेज के लिए',
        description: 'कागज़ात की फ़ोटो जोड़कर 150 KB के अंदर PDF बनाएँ। हमारे टेस्ट में एक पेज बहुत साफ़, दो अच्छे और चार ख़राब रहे। नतीजे के DPI का मतलब भी समझें।',
        steps: [
          'ज़्यादा से ज़्यादा तीन पेज डालें, उसी क्रम में जिसमें पढ़े जाने हैं।',
          'लिमिट 150 KB रहने दें और “PDF बनाएँ” दबाएँ।',
          'नतीजे का रेज़ोल्यूशन नीचे की टेबल से मिलाएँ।',
          '72 DPI दिखे तो खाली पिछले पेज और कवर हटाकर PDF दोबारा बनाएँ।',
        ],
        sections: [
          {
            h: 'एक पेज से चार पेज तक',
            p: ['A4 मार्कशीट के नमूनों की कलर फ़ोटो, हर बार 150 KB में:'],
            table: {
              head: ['पेज', 'रेज़ोल्यूशन', 'JPEG क्वालिटी', '9 पॉइंट के अक्षर'],
              rows: [
                ['1', '125 DPI', '60%', 'बहुत साफ़'],
                ['2', '85 DPI', '62%', 'साफ़'],
                ['3', '72 DPI', '52%', 'पढ़े जाते हैं, थोड़े धुंधले'],
                ['4', '72 DPI', '32%', 'धुंधले, पढ़ना मुश्किल'],
              ],
            },
          },
          {
            h: 'टूल DPI कैसे चुनता है',
            p: ['वह 200 DPI से शुरू करके तय कदमों में नीचे आता है: 170, 150, 125, 100, 85, 72। जब भी क्वालिटी 45% से कम करनी पड़े, वह एक कदम नीचे जाता है, क्योंकि अक्षरों के आसपास चौकोर धब्बे कम पिक्सेल से ज़्यादा बुरे लगते हैं। 100 DPI से नीचे बात अक्षरों के साइज़ पर टिकती है: हेडिंग के नाम बच जाते हैं, नीचे के छोटे नोट नहीं।'],
          },
          {
            h: 'दो पेज, एक ही लिमिट',
            p: ['लिमिट पूरी PDF की है। फ़ोटो या रंगीन डिज़ाइन वाला पेज सादे पेज से ज़्यादा जगह लेता है, पर DPI और क्वालिटी सब पेजों की एक रहती है। पोर्टल में हर कागज़ के लिए अलग जगह हो तो 150-150 KB की दो PDF बनाएँ: हर एक 125 DPI की होगी, जबकि जोड़कर बनाई PDF 85 DPI की।'],
          },
        ],
        faq: [
          { q: 'क्या ग्रेस्केल से दो पेज ज़्यादा साफ़ होते हैं?', a: 'हमारे टेस्ट में नहीं। ग्रेस्केल में भी दो पेज 85 DPI और 62% पर ही रहे। गहरे रंग के कागज़ पर छपे पेज में फिर भी फ़ायदा हो सकता है।' },
          { q: 'क्या 125 DPI से सर्टिफ़िकेट दोबारा छाप सकते हैं?', a: 'कागज़ पर पढ़ा जाएगा, पर असली के आगे लकीरें थोड़ी खुरदरी दिखेंगी। प्रिंट के लिए 300 DPI चाहिए। छापने के लिए अपनी पहली फ़ोटो रखें, यह फ़ाइल सिर्फ़ अपलोड के लिए है।' },
        ],
      },
    },
  },
  // ------------------------------------------------------- Money
  {
    tool: 'home-loan-emi',
    id: '40-lakh',
    set: { price: 5000000, down: 1000000, rate: 8.5, years: 20 },
    text: {
      en: {
        label: '₹40 lakh',
        h1: 'EMI for a ₹40 lakh home loan',
        title: '40 Lakh Home Loan EMI and What a Lower Rate Saves',
        description: 'EMI on a 40 lakh home loan at 7.5% to 9.5% for 10 to 30 years, what you save by moving to a lower rate later, and how a rate rise stretches the loan.',
        steps: [
          'The form shows a ₹50 lakh home with ₹10 lakh paid by you.',
          'Enter your rate and tenure and note the EMI.',
          'For a loan that already runs, type today\'s balance as the property value, 0 as down payment and the years that are left.',
          'Then change only the rate. The difference in Total interest is what a move could save before costs.',
        ],
        sections: [
          {
            h: 'Monthly EMI on ₹40 lakh',
            p: ['Reducing balance. The rates are examples and change with every bank and with your credit score.'],
            table: { head: ['Rate a year', '10 years', '15 years', '20 years', '25 years', '30 years'], rows: emiRows(40 * LAKH) },
          },
          {
            h: 'Moving the loan to a rate 0.75% lower',
            p: ['Say the loan began at 8.5% for 20 years with an EMI of ₹34,713, and another bank offers 7.75% for the time that is left:'],
            table: { head: ['You move after', 'Balance then', 'New EMI', 'Paid less until the end'], rows: moveRows(40 * LAKH, 7.75, [3, 5, 10], yr) },
          },
          {
            h: 'Keep the old EMI and gain more',
            p: [
              'If you move after 5 years and go on paying ₹34,713 instead of ₹33,181, the loan ends 14 months sooner and the saving grows from about ₹2.76 lakh to about ₹4.97 lakh.',
              'Take off the costs of the move: processing fee, legal and valuation charges, and stamp duty on the new papers in some states. Under RBI rules a bank may not charge you for repaying a floating rate home loan early. Also ask your present bank first, as many lower the rate for a small fee.',
            ],
          },
          {
            h: 'When the rate goes up and the EMI does not',
            p: ['Banks often keep the EMI and make the loan longer. With ₹34,713 a month, a rise from 8.5% to 9% at the start turns 20 years into 22 years and 4 months. At 9.5% it becomes 25 years and 9 months. Ask for the higher EMI if you can pay it: ₹35,989 at 9% keeps the 20 years.'],
          },
        ],
        faq: [
          { q: 'How much must I pay myself for a ₹40 lakh loan?', a: 'Between ₹30 lakh and ₹75 lakh a bank can usually lend up to 80% of the property value. So the home should be worth at least ₹50 lakh, with ₹10 lakh from you, plus stamp duty and registration.' },
          { q: 'What do I pay while the flat is still being built?', a: 'Often only the interest on the part already paid out to the builder. With ₹10 lakh released at 8.5% that is about ₹7,083 a month, and with ₹20 lakh about ₹14,167. The loan itself does not shrink during that time.' },
        ],
      },
      hi: {
        label: '₹40 लाख',
        h1: '₹40 लाख के होम लोन की EMI',
        title: '40 लाख के होम लोन की EMI और कम ब्याज दर की बचत',
        description: '40 लाख के होम लोन की EMI 7.5% से 9.5% और 10 से 30 साल के लिए। बाद में कम दर वाले बैंक में जाने से कितनी बचत होती है और दर बढ़ने पर लोन कितना लंबा होता है।',
        steps: [
          'फ़ॉर्म में ₹50 लाख का घर और ₹10 लाख डाउन पेमेंट भरा है।',
          'अपनी ब्याज दर और अवधि भरें और EMI लिख लें।',
          'लोन पहले से चल रहा हो तो आज का बकाया प्रॉपर्टी की कीमत में लिखें, डाउन पेमेंट 0 रखें और बचे हुए साल चुनें।',
          'फिर सिर्फ़ ब्याज दर बदलें। कुल ब्याज का फ़र्क़ ही बैंक बदलने की बचत है, खर्च घटाने से पहले।',
        ],
        sections: [
          {
            h: '₹40 लाख पर हर महीने की EMI',
            p: ['हिसाब घटते बैलेंस पर है। दरें उदाहरण हैं, असली दर बैंक और आपके क्रेडिट स्कोर से तय होती है।'],
            table: { head: ['सालाना दर', '10 साल', '15 साल', '20 साल', '25 साल', '30 साल'], rows: emiRows(40 * LAKH) },
          },
          {
            h: '0.75% कम दर वाले बैंक में जाने पर',
            p: ['मान लें लोन 8.5% पर 20 साल के लिए शुरू हुआ, EMI ₹34,713 है, और दूसरा बैंक बचे हुए समय के लिए 7.75% देता है:'],
            table: { head: ['कब बदला', 'तब बकाया', 'नई EMI', 'आख़िर तक कितना कम देंगे'], rows: moveRows(40 * LAKH, 7.75, [3, 5, 10], (y) => `${saal(y)} बाद`) },
          },
          {
            h: 'पुरानी EMI चलाते रहें तो बचत और बढ़ती है',
            p: [
              '5 साल बाद बैंक बदलें और ₹33,181 की जगह पहले वाली ₹34,713 ही देते रहें, तो लोन 14 महीने पहले ख़त्म होता है और बचत करीब ₹2.76 लाख से बढ़कर करीब ₹4.97 लाख हो जाती है।',
              'इसमें से बदलने का खर्च घटाएँ: प्रोसेसिंग फ़ीस, कानूनी जाँच और वैल्यूएशन का पैसा, और कुछ राज्यों में नए कागज़ों की स्टाम्प ड्यूटी। RBI के नियमों के हिसाब से फ़्लोटिंग रेट वाला होम लोन जल्दी चुकाने पर बैंक आपसे चार्ज नहीं ले सकता। पहले अपने बैंक से भी पूछें, कई बैंक छोटी सी फ़ीस लेकर दर घटा देते हैं।',
            ],
          },
          {
            h: 'दर बढ़े और EMI वही रहे तो',
            p: ['बैंक अक्सर EMI वही रखकर लोन लंबा कर देते हैं। ₹34,713 की EMI पर दर शुरू में ही 8.5% से 9% हो जाए तो 20 साल का लोन 22 साल 4 महीने का हो जाता है, और 9.5% पर 25 साल 9 महीने का। दे सकें तो EMI बढ़वा लें: 9% पर ₹35,989 देने से 20 साल ही रहते हैं।'],
          },
        ],
        faq: [
          { q: '₹40 लाख के लोन के लिए अपनी जेब से कितना लगेगा?', a: '₹30 लाख से ₹75 लाख तक के लोन में बैंक आम तौर पर कीमत का 80% तक देता है। यानी घर कम से कम ₹50 लाख का हो और ₹10 लाख आपके हों। स्टाम्प ड्यूटी और रजिस्ट्रेशन अलग।' },
          { q: 'फ़्लैट अभी बन रहा हो तो हर महीने क्या देना होता है?', a: 'अक्सर सिर्फ़ उस हिस्से का ब्याज जो बिल्डर को दिया जा चुका है। 8.5% पर ₹10 लाख जारी हुए हों तो करीब ₹7,083 महीना, ₹20 लाख पर करीब ₹14,167। इस दौरान असली लोन घटता नहीं है।' },
        ],
      },
    },
  },
  {
    tool: 'sip-calculator',
    id: '2000-per-month',
    set: { currency: 'INR', monthly: 2000, rate: 10, years: 10 },
    text: {
      en: {
        label: '₹2,000 a month',
        h1: 'SIP of ₹2,000 a month: what it can grow to',
        title: 'SIP of 2000 per Month: Time to Reach 1, 5 and 10 Lakh',
        description: 'How long a 2000 rupee monthly SIP needs for 1 lakh, 5 lakh or 10 lakh at assumed returns, and what happens if you stop paying after ten years.',
        steps: [
          '₹2,000 a month, 10% and 10 years are filled in.',
          'Replace the years with the time until you need the money.',
          'Lower the return to 6% or 8% to see a weaker case.',
          'Read Wealth gain: 1.5× means that one third of the value is growth and the rest is your own money.',
        ],
        sections: [
          {
            h: 'When ₹2,000 a month reaches a goal',
            p: ['The rate is an assumption that no fund guarantees. Costs and tax are not taken off.'],
            table: {
              head: ['Goal', 'At 8%', 'At 10%', 'At 12%'],
              rows: [
                ['₹1 lakh', '3 years 8 months', '3 years 6 months', '3 years 5 months'],
                ['₹2 lakh', '6 years 5 months', '6 years 1 month', '5 years 10 months'],
                ['₹5 lakh', '12 years 3 months', '11 years 4 months', '10 years 6 months'],
                ['₹10 lakh', '18 years 4 months', '16 years 6 months', '15 years'],
              ],
            },
          },
          {
            h: 'Value year by year',
            p: ['Payments at the start of each month:'],
            table: { head: ['Time', 'You put in', 'At 6%', 'At 8%', 'At 10%', 'At 12%'], rows: sipRows(2000, yr) },
          },
          {
            h: 'One instalment, twenty years',
            p: ['In a 20 year plan at an assumed 10%, the first ₹2,000 grows to about ₹14,656. The last one, paid a month before the end, becomes ₹2,017. This is why the return hardly matters for a goal three years away: between 6% and 12% the results differ by less than ₹8,000 on ₹72,000 paid in.'],
          },
          {
            h: 'Paying for ten years and then waiting',
            p: ['Pay ₹2,000 for 10 years, ₹2.4 lakh in all, then stop but leave the money for 10 more years. At 10% it comes to about ₹11.18 lakh. Paying through all 20 years gives ₹15.31 lakh with ₹4.8 lakh put in. The first ten years do most of the work.'],
          },
        ],
        faq: [
          { q: 'Can a SIP of ₹2,000 lose money?', a: 'Yes. At -10% a year for 3 years, ₹72,000 paid in would be worth about ₹61,900. Money you need soon should not depend on the share market.' },
          { q: 'How does ₹2,000 compare with ₹1,000 for twice as long?', a: 'At 10%, ₹2,000 for 10 years gives ₹4.13 lakh. ₹1,000 for 20 years gives ₹7.66 lakh from the same ₹2.4 lakh of payments. Time counts for more than the monthly amount.' },
        ],
      },
      hi: {
        label: '₹2,000 महीना',
        h1: 'हर महीने ₹2,000 की SIP: कितना बन सकता है',
        title: 'हर महीने 2000 की SIP: 1, 5 और 10 लाख कब बनेंगे',
        description: 'हर महीने 2000 की SIP को 1 लाख, 5 लाख या 10 लाख तक पहुँचने में कितना समय लगता है, अलग-अलग अनुमानित रिटर्न पर। दस साल बाद किस्त रोक दें तो क्या होगा, वह भी।',
        steps: [
          'हर महीने ₹2,000, 10% और 10 साल पहले से भरा है।',
          'साल की जगह वह समय लिखें जब आपको पैसे चाहिए।',
          'रिटर्न 6% या 8% करके कमज़ोर हालत भी देखें।',
          'अनुमानित रिटर्न को कुल निवेश से मिलाएँ, तभी पता चलेगा कि बढ़त कितनी है।',
        ],
        sections: [
          {
            h: '₹2,000 महीने से लक्ष्य कब पूरा होता है',
            p: ['रिटर्न सिर्फ़ मान लिया गया है, कोई फ़ंड इसकी गारंटी नहीं देता। खर्च और टैक्स घटाए नहीं गए हैं।'],
            table: {
              head: ['लक्ष्य', '8% पर', '10% पर', '12% पर'],
              rows: [
                ['₹1 लाख', '3 साल 8 महीने', '3 साल 6 महीने', '3 साल 5 महीने'],
                ['₹2 लाख', '6 साल 5 महीने', '6 साल 1 महीना', '5 साल 10 महीने'],
                ['₹5 लाख', '12 साल 3 महीने', '11 साल 4 महीने', '10 साल 6 महीने'],
                ['₹10 लाख', '18 साल 4 महीने', '16 साल 6 महीने', '15 साल'],
              ],
            },
          },
          {
            h: 'साल दर साल कितना बनता है',
            p: ['किस्त हर महीने की शुरुआत में मानी गई है:'],
            table: { head: ['समय', 'आपने जमा किया', '6% पर', '8% पर', '10% पर', '12% पर'], rows: sipRows(2000, saal) },
          },
          {
            h: 'एक किस्त और बीस साल',
            p: ['20 साल की SIP में 10% मानें तो पहली ₹2,000 की किस्त करीब ₹14,656 बनती है। आख़िरी किस्त, जो एक महीना पहले दी, ₹2,017 बनती है। इसीलिए तीन साल के लक्ष्य में रिटर्न से ज़्यादा फ़र्क़ नहीं पड़ता: ₹72,000 जमा करने पर 6% और 12% के नतीजे में ₹8,000 से भी कम का अंतर है।'],
          },
          {
            h: 'दस साल भरें, फिर बस छोड़ दें',
            p: ['10 साल तक ₹2,000 भरें, कुल ₹2.4 लाख, फिर किस्त रोककर पैसा 10 साल और रहने दें। 10% पर यह करीब ₹11.18 लाख होता है। पूरे 20 साल भरें तो ₹4.8 लाख जमा करके ₹15.31 लाख बनते हैं। ज़्यादातर काम पहले दस साल की किस्तें करती हैं।'],
          },
        ],
        faq: [
          { q: 'क्या ₹2,000 की SIP में नुकसान हो सकता है?', a: 'हाँ। 3 साल तक हर साल -10% रहे तो जमा किए ₹72,000 घटकर करीब ₹61,900 रह जाएँगे। जिस पैसे की जल्दी ज़रूरत हो, उसे शेयर बाज़ार के भरोसे न रखें।' },
          { q: '₹2,000 दस साल या ₹1,000 बीस साल, क्या बेहतर है?', a: '10% पर ₹2,000 महीना 10 साल में ₹4.13 लाख बनता है। ₹1,000 महीना 20 साल में ₹7.66 लाख बनता है, जबकि जमा दोनों में ₹2.4 लाख ही हुए। महीने की रकम से ज़्यादा असर समय का है।' },
        ],
      },
    },
  },
  {
    tool: 'fd-calculator',
    id: '1-lakh',
    set: { p: 100000, r: 6.5, y: 1, m: 0, d: 0, freq: 'quarterly' },
    text: {
      en: {
        label: '₹1 lakh',
        h1: 'Interest on a ₹1 lakh fixed deposit',
        title: '1 Lakh FD Interest for 1, 2, 3 and 5 Years',
        description: 'What a fixed deposit of 1 lakh pays after 1 to 10 years at 6% to 7.5%. With quarterly payout, breaking the FD early and what is left after tax.',
        steps: [
          '₹1,00,000 for 1 year at 6.5% is filled in. The rate is an example.',
          'Replace it with the rate your bank lists for exactly your period and amount.',
          'For 15 months enter 1 year and 3 extra months.',
          'Note Interest earned, as that is the part you must show in your tax return.',
        ],
        sections: [
          {
            h: 'Maturity amount of ₹1,00,000',
            p: ['With interest added every quarter, as most Indian banks do:'],
            table: { head: ['Period', '6%', '6.5%', '7%', '7.5%'], rows: fdRows(yr) },
          },
          {
            h: 'Let it grow or take the interest out',
            p: ['At 6.5% a quarterly payout brings ₹1,625 every three months. Over 5 years that is ₹32,500 and you get the ₹1 lakh back. If the interest stays in the deposit you receive ₹1,38,042, so ₹5,542 more. If a bank adds interest only once a year, the 5 year amount falls to ₹1,37,009.'],
          },
          {
            h: 'If you break it early',
            p: ['Banks usually pay the rate for the time the money stayed, less a penalty. An example: you book 5 years at 6.5% and close after 2. The 2 year rate was 6% and the penalty is 0.5%, so you get 5.5% and ₹1,11,544. A 2 year deposit at 6.5% would have paid ₹1,13,764. Two deposits of ₹50,000 let you break only one of them.'],
          },
          {
            h: 'Tax on the interest',
            p: ['One year at 6.5% earns ₹6,660. It is added to your income. In the 30% slab with 4% cess about ₹4,582 is left, in the 5% slab about ₹6,314, or all of it if a rebate brings your tax to zero. TDS starts when a bank pays you more than ₹50,000 of interest in a year. At 6.5% that takes deposits of about ₹7.5 lakh, so ₹1 lakh alone does not reach it.'],
          },
        ],
        faq: [
          { q: 'How much interest does ₹1 lakh earn in a month?', a: 'About ₹539 at 6.5% with monthly payout. Banks pay a little less than ₹542, a twelfth of the yearly interest, because you receive the money before the quarter ends.' },
          { q: 'How long until ₹1 lakh doubles?', a: 'About 10 years and 9 months at 6.5% with quarterly compounding, before tax.' },
        ],
      },
      hi: {
        label: '₹1 लाख',
        h1: '₹1 लाख की FD पर कितना ब्याज मिलेगा',
        title: '1 लाख की FD पर ब्याज: 1, 2, 3 और 5 साल',
        description: '1 लाख की FD 1 से 10 साल में 6% से 7.5% पर कितनी बनती है, देखें। हर तिमाही ब्याज लेना, FD बीच में तोड़ना और टैक्स के बाद क्या बचता है, सब उदाहरण के साथ।',
        steps: [
          '₹1,00,000, 1 साल और 6.5% भरा है। दर सिर्फ़ उदाहरण है।',
          'अपने बैंक की वह दर लिखें जो ठीक आपकी अवधि और रकम के लिए दी हो।',
          '15 महीने की FD हो तो 1 साल और 3 महीने अलग से भरें।',
          '“मिलने वाला ब्याज” लिख लें, टैक्स रिटर्न में यही दिखाना होता है।',
        ],
        sections: [
          {
            h: '₹1,00,000 पूरे होने पर कितने बनेंगे',
            p: ['ब्याज हर तिमाही जुड़ता है, जैसा ज़्यादातर भारतीय बैंकों में होता है:'],
            table: { head: ['अवधि', '6%', '6.5%', '7%', '7.5%'], rows: fdRows(saal) },
          },
          {
            h: 'ब्याज जुड़ने दें या निकालते रहें',
            p: ['6.5% पर हर तिमाही ब्याज लें तो हर तीन महीने में ₹1,625 मिलते हैं। 5 साल में ये ₹32,500 हुए और ₹1 लाख वापस। ब्याज FD में ही रहने दें तो ₹1,38,042 मिलते हैं, यानी ₹5,542 ज़्यादा। बैंक साल में एक ही बार ब्याज जोड़े तो 5 साल की रकम ₹1,37,009 रह जाती है।'],
          },
          {
            h: 'FD बीच में तोड़ें तो',
            p: ['बैंक आम तौर पर उतने समय की दर देता है जितने समय पैसा रहा, और उसमें से पेनल्टी घटाता है। उदाहरण: 5 साल की FD 6.5% पर की और 2 साल में तोड़ दी। 2 साल की दर 6% थी और पेनल्टी 0.5%, तो 5.5% के हिसाब से ₹1,11,544 मिलेंगे। शुरू से 2 साल की FD 6.5% पर होती तो ₹1,13,764 मिलते। ₹50,000 की दो FD कराएँ, तो ज़रूरत पर एक ही तोड़नी पड़ेगी।'],
          },
          {
            h: 'ब्याज पर टैक्स',
            p: ['6.5% पर एक साल में ₹6,660 ब्याज बनता है और यह आपकी आमदनी में जुड़ता है। 30% वाले स्लैब में 4% सेस के साथ करीब ₹4,582 बचते हैं, 5% वाले में करीब ₹6,314, और रिबेट से टैक्स शून्य हो तो पूरा। TDS तब कटता है जब बैंक साल में ₹50,000 से ज़्यादा ब्याज दे। 6.5% पर इसके लिए करीब ₹7.5 लाख की FD चाहिए, अकेले ₹1 लाख से वहाँ तक नहीं पहुँचते।'],
          },
        ],
        faq: [
          { q: '₹1 लाख की FD पर हर महीने कितना ब्याज मिलता है?', a: '6.5% पर हर महीने लेने पर करीब ₹539। साल के ब्याज का बारहवाँ हिस्सा ₹542 बनता है, पर तिमाही पूरी होने से पहले पैसा मिलने के कारण बैंक थोड़ा कम देते हैं।' },
          { q: '₹1 लाख दोगुने कब होंगे?', a: '6.5% पर, ब्याज हर तिमाही जुड़े तो करीब 10 साल 9 महीने में, टैक्स से पहले।' },
        ],
      },
    },
  },
  {
    tool: 'rd-calculator',
    id: '1000-per-month',
    set: { r0: 1000, rate: 6.7, months: 60 },
    text: {
      en: {
        label: '₹1,000 a month',
        h1: 'RD of ₹1,000 a month for 5 years',
        title: 'RD of 1000 per Month for 5 Years at the Post Office',
        description: 'A recurring deposit of 1000 rupees a month for 5 years at the Post Office rate of 6.7% gives about 71,366. See why the interest is less than you expect.',
        steps: [
          '₹1,000, 6.7% and 60 months are set, as in a five year Post Office RD.',
          'For a bank RD type its rate and slide the tenure to your months.',
          'Compare Total deposited with Maturity amount.',
          'Open Growth by year to see what the account holds if you stop after 3 years.',
        ],
        sections: [
          {
            h: 'Five years at 6.7%',
            p: ['6.7% is the Post Office rate for October to December 2026. The government reviews it every quarter, and the rate at opening is the one to enter.'],
            table: { head: ['Each month', 'Paid in 60 months', 'Maturity', 'Interest'], rows: rdRows() },
          },
          {
            h: 'Why it is not 6.7% × 5 years',
            p: ['Many people expect 33.5% of ₹60,000, which is ₹20,100. The account pays ₹11,366. Only the first ₹1,000 stays for five years and grows to about ₹1,394. The last one stays for one month and becomes about ₹1,006. On average your money is in the account for only half of the time.'],
          },
          {
            h: 'The balance grows late',
            p: ['At 6.7% the interest adds up slowly: ₹442 after one year, ₹1,739 after two, ₹3,949 after three, ₹7,136 after four and ₹11,366 after five. The last year alone brings ₹4,230, more than a third of it all.'],
          },
          {
            h: 'Rules worth knowing for the Post Office',
            p: ['The account takes ₹100 a month or more, in steps of ₹10, and every payment is the same amount as the first. If you miss more than four months it is treated as discontinued. A standing order from a savings account avoids that.'],
          },
        ],
        faq: [
          { q: 'I have ₹60,000 already. Is an RD right for it?', a: 'A deposit made at once earns more, since the whole sum works from the first day. ₹60,000 for 5 years at 6.7% with quarterly compounding would become about ₹83,644, against ₹71,366 in the RD.' },
          { q: 'What do I get from ₹1,000 a month in one year?', a: 'About ₹12,442 at 6.7%, so ₹442 of interest on ₹12,000. Banks set their own rates for a 12 month RD.' },
        ],
      },
      hi: {
        label: '₹1,000 महीना',
        h1: 'हर महीने ₹1,000 की RD, 5 साल के लिए',
        title: 'हर महीने 1000 की RD: 5 साल में पोस्ट ऑफ़िस में कितना',
        description: 'हर महीने 1000 की RD 5 साल तक, पोस्ट ऑफ़िस की 6.7% दर पर, करीब 71,366 बनती है। जानें कि ब्याज उम्मीद से कम क्यों लगता है और किस साल कितना बढ़ता है।',
        steps: [
          '₹1,000, 6.7% और 60 महीने भरे हैं, जैसे पोस्ट ऑफ़िस की पाँच साल वाली RD में।',
          'बैंक की RD हो तो उसकी दर लिखें और महीने बदल लें।',
          '“कुल जमा” को मैच्योरिटी की रकम से मिलाएँ।',
          '“हर साल कितना बढ़ा” में देखें कि 3 साल पर खाते में कितना होता है।',
        ],
        sections: [
          {
            h: '6.7% पर पाँच साल',
            p: ['6.7% अक्टूबर से दिसंबर 2026 की पोस्ट ऑफ़िस दर है। सरकार इसे हर तिमाही देखती है। हिसाब में वही दर भरें जो खाता खोलते समय हो।'],
            table: { head: ['हर महीने', '60 महीने में जमा', 'मैच्योरिटी', 'ब्याज'], rows: rdRows() },
          },
          {
            h: 'ब्याज 6.7% × 5 साल क्यों नहीं होता',
            p: ['कई लोग ₹60,000 का 33.5%, यानी ₹20,100 सोचते हैं। मिलते हैं ₹11,366। पूरे पाँच साल सिर्फ़ पहली ₹1,000 की किस्त रहती है और करीब ₹1,394 बनती है। आख़िरी किस्त एक महीना रहती है और करीब ₹1,006 बनती है। औसत में आपका पैसा आधे समय ही खाते में रहता है।'],
          },
          {
            h: 'बढ़त आख़िर में आती है',
            p: ['6.7% पर कुल ब्याज धीरे-धीरे बनता है: एक साल पर ₹442, दो पर ₹1,739, तीन पर ₹3,949, चार पर ₹7,136 और पाँच पर ₹11,366। अकेला आख़िरी साल ₹4,230 देता है, यानी पूरे ब्याज के एक तिहाई से ज़्यादा।'],
          },
          {
            h: 'पोस्ट ऑफ़िस के काम के नियम',
            p: ['हर महीने कम से कम ₹100 और ₹10 के गुणा में जमा होता है, और हर किस्त पहली जितनी ही होती है। चार से ज़्यादा महीने चूक जाएँ तो खाता बंद माना जाता है। बचत खाते से अपने-आप कटने वाली किस्त लगा दें तो यह दिक्कत नहीं आती।'],
          },
        ],
        faq: [
          { q: 'मेरे पास ₹60,000 पहले से हैं। क्या RD ठीक है?', a: 'एक साथ जमा करने पर ज़्यादा मिलता है, क्योंकि पूरी रकम पहले दिन से बढ़ती है। ₹60,000 पाँच साल के लिए 6.7% पर, हर तिमाही ब्याज जुड़कर, करीब ₹83,644 बनते हैं। RD में ₹71,366 बनते हैं।' },
          { q: 'हर महीने ₹1,000 से एक साल में कितना मिलेगा?', a: '6.7% पर करीब ₹12,442, यानी ₹12,000 पर ₹442 ब्याज। 12 महीने की RD के लिए बैंक अपनी अलग दर रखते हैं।' },
        ],
      },
    },
  },
  {
    tool: 'ppf-calculator',
    id: '1000-per-month',
    set: { dep: 12000, rate: 7.1, years: '15', timing: 'start' },
    text: {
      en: {
        label: '₹1,000 a month',
        h1: 'PPF with ₹1,000 a month for 15 years',
        title: 'PPF Calculator: 1000 per Month for 15 Years',
        description: 'What 1000 rupees a month in PPF becomes after 15 years at 7.1%. Compare monthly deposits with one yearly deposit, and paying before or after the 5th.',
        steps: [
          'The calculator works with a yearly deposit, so ₹12,000 is entered for ₹1,000 a month.',
          'By 5 April shows the result if you pay the whole ₹12,000 at the start of the year.',
          'Switch to End of year for the lowest case. Twelve monthly deposits end between the two.',
          'Choose 20 or 25 years under Duration to see an extension.',
        ],
        sections: [
          {
            h: 'Monthly or once a year, after 15 years',
            p: ['Worked out at 7.1%, the PPF rate for October to December 2026. The government can change it every quarter, so the real amount will differ.'],
            table: { head: ['Each month', 'Paid in', 'Monthly, before the 5th', 'Once a year, by 5 April'], rows: ppfRows() },
          },
          {
            h: 'What the date costs',
            p: ['PPF interest for a month counts the lowest balance from the 5th to the end of the month. ₹1,000 paid before the 5th gives ₹3,15,568 after 15 years. The same payments after the 5th give ₹3,13,770, so ₹1,798 less. Set the standing order to the 1st of the month.'],
          },
          {
            h: 'If you leave it for longer',
            p: ['With ₹1,000 a month before the 5th, 20 years come to ₹5,16,478 and 25 years to ₹7,99,585. The first 15 years need ₹1.8 lakh from you. The next ten need ₹1.2 lakh and add about ₹4.84 lakh. PPF is extended in blocks of five years.'],
          },
          {
            h: 'If you miss payments',
            p: ['₹500 in a financial year is enough to keep the account active. Below that it is treated as discontinued. To revive it you pay ₹50 and the ₹500 for each year that was missed. Loans and partial withdrawals are not possible until then.'],
          },
        ],
        faq: [
          { q: 'What is the highest monthly amount?', a: '₹12,500, because the yearly limit is ₹1,50,000. At 7.1% and paid before the 5th that comes to about ₹39.45 lakh after 15 years.' },
          { q: 'Why does the calculator show ₹3,25,457 and not ₹3,15,568?', a: 'It assumes that the ₹12,000 are in the account by 5 April and earn interest all year. With monthly payments the average rupee is there for about half of the first year, which costs ₹9,889 over 15 years.' },
        ],
      },
      hi: {
        label: '₹1,000 महीना',
        h1: 'PPF में हर महीने ₹1,000, 15 साल तक',
        title: 'PPF में हर महीने 1000: 15 साल में कितना मिलेगा',
        description: 'PPF में हर महीने 1000 जमा करें तो 7.1% पर 15 साल में कितना बनेगा। हर महीने और साल में एक बार जमा करने का फ़र्क़, और 5 तारीख़ से पहले या बाद का भी।',
        steps: [
          'यह कैलकुलेटर साल की जमा रकम लेता है, इसलिए ₹1,000 महीने के लिए ₹12,000 भरा है।',
          '“5 अप्रैल तक” में वह नतीजा है जब पूरे ₹12,000 साल की शुरुआत में जमा हों।',
          'सबसे कम वाली हालत के लिए “साल के आखिर में” चुनें। हर महीने की किस्तों का नतीजा इन दोनों के बीच आता है।',
          'आगे बढ़ाने का असर देखने के लिए अवधि में 20 या 25 साल चुनें।',
        ],
        sections: [
          {
            h: 'हर महीने या साल में एक बार, 15 साल बाद',
            p: ['हिसाब 7.1% पर है, जो अक्टूबर से दिसंबर 2026 की PPF दर है। सरकार इसे हर तिमाही बदल सकती है, इसलिए असली रकम अलग होगी।'],
            table: { head: ['हर महीने', 'कुल जमा', 'हर महीने, 5 तारीख़ से पहले', 'साल में एक बार, 5 अप्रैल तक'], rows: ppfRows() },
          },
          {
            h: 'तारीख़ से कितना फ़र्क़ पड़ता है',
            p: ['PPF में महीने का ब्याज 5 तारीख़ से महीने के आख़िर तक के सबसे कम बैलेंस पर लगता है। ₹1,000 हर बार 5 से पहले जमा हों तो 15 साल में ₹3,15,568 बनते हैं। वही किस्तें 5 के बाद जमा हों तो ₹3,13,770, यानी ₹1,798 कम। इसलिए अपने-आप कटने वाली किस्त की तारीख़ 1 रखें।'],
          },
          {
            h: 'और लंबा चलाएँ तो',
            p: ['5 से पहले ₹1,000 महीना जमा करते रहें तो 20 साल में ₹5,16,478 और 25 साल में ₹7,99,585 बनते हैं। पहले 15 साल में आपके ₹1.8 लाख लगते हैं। अगले दस साल में ₹1.2 लाख लगते हैं और रकम करीब ₹4.84 लाख बढ़ जाती है। PPF 5-5 साल के लिए आगे बढ़ता है।'],
          },
          {
            h: 'जमा करना छूट जाए तो',
            p: ['खाता चालू रखने के लिए एक वित्त वर्ष में ₹500 काफ़ी हैं। इससे कम पर खाता बंद माना जाता है। दोबारा चालू कराने के लिए ₹50 फ़ीस और छूटे हर साल के ₹500 देने होते हैं। तब तक लोन या बीच में निकासी नहीं मिलती।'],
          },
        ],
        faq: [
          { q: 'हर महीने ज़्यादा से ज़्यादा कितना जमा कर सकते हैं?', a: '₹12,500, क्योंकि साल की लिमिट ₹1,50,000 है। 7.1% पर, 5 तारीख़ से पहले जमा करने पर, यह 15 साल में करीब ₹39.45 लाख बनता है।' },
          { q: 'कैलकुलेटर ₹3,25,457 दिखाता है, ₹3,15,568 क्यों नहीं?', a: 'वह मानता है कि ₹12,000 5 अप्रैल तक खाते में आ गए और पूरे साल ब्याज मिला। हर महीने जमा करने पर पहले साल में पैसा औसत में करीब आधे साल ही रहता है। 15 साल में इससे ₹9,889 का फ़र्क़ आता है।' },
        ],
      },
    },
  },
  // ------------------------------------------------------- Study
  {
    tool: 'cgpa-to-percentage',
    id: 'vtu',
    set: { dir: 'to', formula: 'vtu', cgpa: 8.2 },
    text: {
      en: {
        label: 'VTU',
        h1: 'VTU CGPA to percentage',
        title: 'VTU CGPA to Percentage: (CGPA − 0.75) × 10',
        description: 'Convert a VTU CGPA to percentage with (CGPA − 0.75) × 10. A table shows which CGPA gives 60, 70 or 75 percent, and how it differs from CGPA × 10.',
        steps: [
          'The VTU formula is selected. Type the CGPA from your last grade card.',
          'Read the percentage. 8.2 gives 74.5%.',
          'To find the CGPA for a cut-off, switch to % → CGPA and enter the percentage.',
          'Compare with the regulations of your scheme before you write it in a form.',
        ],
        sections: [
          {
            h: 'CGPA for common cut-offs',
            p: ['The last column shows the simple CGPA × 10, for comparison:'],
            table: { head: ['CGPA', '(CGPA − 0.75) × 10', 'CGPA × 10'], rows: cgpaRows() },
          },
          {
            h: 'What the 0.75 does',
            p: ['It takes 7.5 percentage points off, whatever your CGPA is. The steps stay the same: 0.1 more CGPA is always 1 point more. A CGPA of 6 is therefore 52.5% and not 60%, and a perfect 10 becomes 92.5%. To reach 60%, which many companies ask for, you need 6.75.'],
          },
          {
            h: 'Check your scheme first',
            p: [
              'This formula is the one quoted for the 2015, 2017 and 2018 schemes. The rule book of one autonomous college under VTU adds that it is meant for students who have completed the whole programme.',
              'For the 2022 scheme several websites name CGPA × 10 instead. We could not open the university\'s own text for that, so look it up in your regulations or ask your college office. If × 10 applies to you, choose the 10-point formula in the list.',
            ],
          },
          {
            h: 'SGPA is not CGPA',
            p: ['SGPA covers one semester. CGPA is weighted by credits over all of them, so it is not always the plain average of your SGPAs. A semester with 24 credits moves it more than one with 18. Use the CGPA printed on the grade card.'],
          },
        ],
        faq: [
          { q: 'What is 7.5 CGPA in VTU as a percentage?', a: '(7.5 − 0.75) × 10 = 67.5%.' },
          { q: 'A form asks for CGPA and percentage. Which formula do I name?', a: 'Give the CGPA as printed, the converted percentage and the formula next to it if there is room. Attach the conversion certificate of the university if the employer asks for proof.' },
        ],
      },
      hi: {
        label: 'VTU',
        h1: 'VTU के CGPA से प्रतिशत निकालें',
        title: 'VTU CGPA से प्रतिशत: (CGPA − 0.75) × 10',
        description: 'VTU का CGPA (CGPA − 0.75) × 10 से प्रतिशत में बदलें। टेबल में देखें कि 60, 70 या 75 प्रतिशत के लिए कितना CGPA चाहिए और सीधे × 10 से कितना फ़र्क़ आता है।',
        steps: [
          'VTU का फ़ॉर्मूला चुना हुआ है। अपने आख़िरी ग्रेड कार्ड वाला CGPA लिखें।',
          'प्रतिशत पढ़ें। 8.2 का 74.5% होता है।',
          'किसी कट-ऑफ़ के लिए CGPA जानना हो तो “% → CGPA” चुनकर प्रतिशत लिखें।',
          'फ़ॉर्म में भरने से पहले अपनी स्कीम के नियम से मिला लें।',
        ],
        sections: [
          {
            h: 'आम कट-ऑफ़ के लिए कितना CGPA चाहिए',
            p: ['आख़िरी कॉलम में मिलान के लिए सीधा CGPA × 10 है:'],
            table: { head: ['CGPA', '(CGPA − 0.75) × 10', 'CGPA × 10'], rows: cgpaRows() },
          },
          {
            h: '0.75 घटाने का असर',
            p: ['CGPA जो भी हो, प्रतिशत में से 7.5 अंक कम हो जाते हैं। बढ़त वैसी ही रहती है: CGPA 0.1 बढ़े तो प्रतिशत हमेशा 1 बढ़ता है। इसलिए 6 CGPA का मतलब 60% नहीं, 52.5% है, और पूरे 10 का 92.5%। कई कंपनियाँ 60% माँगती हैं, उसके लिए 6.75 CGPA चाहिए।'],
          },
          {
            h: 'पहले अपनी स्कीम देखें',
            p: [
              'यह फ़ॉर्मूला 2015, 2017 और 2018 वाली स्कीम के लिए बताया जाता है। VTU से जुड़े एक ऑटोनॉमस कॉलेज की नियमावली में लिखा है कि यह पूरा कोर्स पास कर चुके छात्रों के लिए है।',
              '2022 वाली स्कीम के लिए कई वेबसाइट सीधा CGPA × 10 बताती हैं। यूनिवर्सिटी का अपना दस्तावेज़ हम नहीं खोल पाए, इसलिए अपने रेगुलेशन में देखें या कॉलेज ऑफ़िस से पूछें। आप पर × 10 लागू हो तो लिस्ट में 10-पॉइंट वाला फ़ॉर्मूला चुनें।',
            ],
          },
          {
            h: 'SGPA और CGPA अलग हैं',
            p: ['SGPA एक सेमेस्टर का होता है। CGPA सारे सेमेस्टर को क्रेडिट के हिसाब से जोड़कर बनता है, इसलिए वह हमेशा SGPA का सीधा औसत नहीं होता। 24 क्रेडिट वाला सेमेस्टर उसे 18 क्रेडिट वाले से ज़्यादा बदलता है। ग्रेड कार्ड पर छपा CGPA ही लिखें।'],
          },
        ],
        faq: [
          { q: 'VTU में 7.5 CGPA कितने प्रतिशत होता है?', a: '(7.5 − 0.75) × 10 = 67.5%।' },
          { q: 'फ़ॉर्म में CGPA और प्रतिशत दोनों माँगे हैं। क्या लिखूँ?', a: 'CGPA वैसा ही लिखें जैसा छपा है, साथ में निकाला हुआ प्रतिशत, और जगह हो तो फ़ॉर्मूला भी। कंपनी सबूत माँगे तो यूनिवर्सिटी का कन्वर्ज़न सर्टिफ़िकेट लगाएँ।' },
        ],
      },
    },
  },
  // ------------------------------------------------------- Timers (these tools have no Hindi page)
  {
    tool: 'timer',
    id: '5-minutes',
    set: { h: 0, m: 5, s: 0 },
    text: {
      en: {
        label: '5 minutes',
        h1: '5 minute timer',
        title: '5 Minute Timer with Alarm for Talks and Breaks',
        description: 'A 5 minute countdown with an alarm. Use it for a class talk, a turn in a debate or a study break. With words you can speak in five minutes and split times.',
        steps: [
          'Press Start or the Space key. The clock counts down from 05:00.',
          'Write a label such as "Speaker 1" if you time several turns. The alarm message shows it.',
          'When it rings, press Stop alarm.',
          'Press Start once more for the next five minutes. The time stays set.',
        ],
        sections: [
          {
            h: 'How much you can say in 5 minutes',
            p: ['Read your text aloud for one minute and count the words. Then use the matching row:'],
            table: {
              head: ['Speaking speed', 'Words in 1 minute', 'Words in 5 minutes'],
              rows: [
                ['Slow, with pauses', '100', '500'],
                ['Calm talk', '130', '650'],
                ['Fast', '160', '800'],
              ],
            },
          },
          {
            h: 'A plan for a 5 minute talk',
            p: ['Give 30 seconds to the opening, 4 minutes to two or three points and 30 seconds to the close. The ring on the timer helps: when half of it is gone, 2:30 are left and you should be in the middle of your second point. At 0:30 begin your last sentence, whatever you had to skip.'],
          },
          {
            h: 'Timing a group',
            p: ['Six speakers with five minutes each need 30 minutes of talk. Add one minute for each change of speaker and you are at 35. Seven speakers do not fit in a school period of 40 minutes that way, so cut the turns to four minutes or split the group.'],
          },
          {
            h: 'As a study break',
            p: ['Five minutes is the classic short break after 25 minutes of work. Stand up, drink water and look out of a window. If you want the work and the break to follow each other by themselves, use the Pomodoro Timer, which counts both.'],
          },
        ],
        faq: [
          { q: 'Can I give a warning at one minute?', a: 'This timer rings only at zero. For a warning, open the page in a second tab before you begin, set that one to 4 minutes with another sound and start both together.' },
          { q: 'Can I see the time while I work in another tab?', a: 'Yes. While it runs, the remaining time stands at the front of the tab title. The end time is fixed when you press Start, so switching tabs does not make the clock slow.' },
        ],
      },
    },
  },
  {
    tool: 'timer',
    id: '10-minutes',
    set: { h: 0, m: 10, s: 0 },
    text: {
      en: {
        label: '10 minutes',
        h1: '10 minute timer',
        title: '10 Minute Timer for Typing Practice and Workouts',
        description: 'A 10 minute countdown with an alarm for typing practice, a short workout or reading. With target words for 25 to 40 words per minute in ten minutes.',
        steps: [
          'The clock is set to 10:00. Put your text or mat ready first.',
          'Press Start, or tap the Space key on a computer.',
          'If you are interrupted, press Pause. Resume goes on from the same second.',
          'Need a little longer? +1 min adds a minute while it runs.',
        ],
        sections: [
          {
            h: 'Ten minutes of typing practice',
            p: [
              'Guides to the SSC CHSL typing test give 10 minutes, with 35 words per minute in English and 30 in Hindi. Tuloza\'s Typing Speed Test stops after two minutes at most, so use this timer with a printed passage to train for the full time. One word counts as five key presses here:',
            ],
            table: {
              head: ['Speed', 'Words in 10 minutes', 'Key presses in 10 minutes'],
              rows: [
                ['25 words per minute', '250', '1,250'],
                ['30 words per minute', '300', '1,500'],
                ['35 words per minute', '350', '1,750'],
                ['40 words per minute', '400', '2,000'],
              ],
            },
          },
          {
            h: 'Check your pace on the way',
            p: ['For 35 words per minute you should have typed 88 words when the clock shows 7:30, 175 at 5:00 and 263 at 2:30. Mark these places in the passage with a pencil. If you are far behind at 5:00, do not rush the rest, since every mistake made in a hurry takes time to correct.'],
          },
          {
            h: 'Ten minutes of exercise without a gym',
            p: ['Ten exercises of 40 seconds with 20 seconds of rest fill exactly ten minutes. Change the exercise each time the seconds on the clock return to 00. Two rounds of the same five exercises are easier to remember than ten different ones. Stop if something hurts.'],
          },
          {
            h: 'Reading and revision',
            p: ['At 200 words per minute, a common speed for easy text, ten minutes cover about 2,000 words. For notes you want to remember, read for seven minutes and write down what you still know in the last three.'],
          },
        ],
        faq: [
          { q: 'What happens if I press +1 min several times?', a: 'Each press adds 60 seconds, also while the timer runs or is paused. The end time under the clock moves with it.' },
          { q: 'Will it ring if my computer goes to sleep?', a: 'No page can play a sound while the computer sleeps. When it wakes up the alarm goes off at once if the time has passed. Switch off automatic sleep for a test under exam conditions.' },
        ],
      },
    },
  },
];

export default list;
