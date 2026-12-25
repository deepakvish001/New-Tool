import type { TaskPage } from './types';

/* Tables are worked out here with the same formulas as the tools, so they always match what the tool shows. */
const inr = (n: number, d = 0) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const LAKH = 100_000;
/** Reducing-balance EMI, as in the loan calculators. */
const emi = (loan: number, rate: number, months: number) => {
  const i = rate / 1200;
  const f = (1 + i) ** months;
  return (loan * i * f) / (f - 1);
};
/** Value of a SIP paid at the start of each month, as in the SIP calculator. */
const sip = (monthly: number, rate: number, years: number) => {
  const i = rate / 1200;
  return ((monthly * ((1 + i) ** (years * 12) - 1)) / i) * (1 + i);
};

/** One row for each interest rate, one column for each number of months. */
const emiRows = (loan: number, rates: number[], months: number[]) => rates.map((r) => [`${r}%`, ...months.map((m) => inr(emi(loan, r, m)))]);
/** Tenure, EMI, total interest and total paid at one rate. */
const costRows = (loan: number, rate: number, months: number[], name: (m: number) => string) =>
  months.map((m) => {
    const e = emi(loan, rate, m);
    return [name(m), inr(e), inr(e * m - loan), inr(e * m)];
  });
const sipRows = (monthly: number, years: number[], rates: number[], name: (y: number) => string) =>
  years.map((y) => [name(y), inr(monthly * 12 * y), ...rates.map((r) => inr(sip(monthly, r, y)))]);
const addRows = (rate: number, amounts: number[]) => amounts.map((a) => [inr(a), inr((a * rate) / 100, 2), inr((a * rate) / 200, 2), inr(a * (1 + rate / 100), 2)]);
const removeRows = (rate: number, amounts: number[]) =>
  amounts.map((a) => {
    const base = a / (1 + rate / 100);
    return [inr(a), inr(base, 2), inr(a - base, 2)];
  });

const years = (m: number) => `${m / 12} years`;
const saal = (m: number) => `${m / 12} साल`;
const months = (m: number) => `${m} months`;
const mahine = (m: number) => `${m} महीने`;
const yr = (y: number) => (y === 1 ? '1 year' : `${y} years`);
const yrHi = (y: number) => `${y} साल`;

const HOME_RATES = [7.5, 8, 8.5, 9, 9.5];
const HOME_MONTHS = [120, 180, 240, 300, 360];
const CAR_RATES = [8.5, 9, 9.5, 10, 11];
const CAR_MONTHS = [36, 48, 60, 72, 84];
const PL_RATES = [11, 13, 15, 18, 24];
const PL_MONTHS = [12, 24, 36, 48, 60];
const SIP_RATES = [6, 8, 10, 12];

const ADD_HEAD = ['Price before GST', 'GST', 'CGST = SGST', 'Total'];
const ADD_HEAD_HI = ['GST से पहले कीमत', 'GST', 'CGST = SGST', 'कुल'];
const REMOVE_HEAD = ['Price including GST', 'Price before GST', 'GST inside it'];
const REMOVE_HEAD_HI = ['GST सहित कीमत', 'GST से पहले कीमत', 'इसमें GST'];
const COST_HEAD = ['Tenure', 'EMI', 'Total interest', 'Total paid'];
const COST_HEAD_HI = ['अवधि', 'EMI', 'कुल ब्याज', 'कुल भुगतान'];

const list: TaskPage[] = [
  // ------------------------------------------------------------------ GST
  {
    tool: 'gst-calculator',
    id: '5-percent',
    set: { amount: 1000, mode: 'add', rate: 5 },
    text: {
      en: {
        label: '5% GST',
        h1: '5% GST calculator',
        title: '5% GST Calculator: Add or Remove 5 Percent GST',
        description: 'Add 5% GST to a price or take it out of an inclusive price, split into 2.5% CGST and 2.5% SGST. With ready tables and examples of 5% items.',
        steps: [
          'Type the amount. The rate is already 5%.',
          'Choose whether the amount is before GST or already includes it.',
          'Pick Other state if the sale crosses a state border. Then the full 5% is IGST.',
          'Copy the one line result into your bill or message.',
        ],
        sections: [
          {
            h: 'Adding 5% GST',
            p: ['Multiply the price by 1.05. Within one state the tax is 2.5% CGST and 2.5% SGST.'],
            table: { head: ADD_HEAD, rows: addRows(5, [100, 250, 500, 1000, 2500, 10000]) },
          },
          {
            h: 'Taking 5% GST out of a price',
            p: ['Divide by 1.05. The tax inside an inclusive price is exactly one part in 21, so ₹105 holds ₹5 of GST. Taking 5% off ₹105 would give ₹5.25, which is wrong.'],
            table: { head: REMOVE_HEAD, rows: removeRows(5, [105, 210, 499, 999, 2100]) },
          },
          {
            h: 'What is taxed at 5%',
            p: [
              'Government notes on the rate change of 22 September 2025 name soaps, shampoo, toothpaste, bicycles and their parts among the goods that moved to 5%. Hotel rooms up to ₹7,500 a day, salons, gyms and yoga centres are at 5% too.',
              'For those hotels and beauty or fitness services the 5% comes without input tax credit, so the business cannot deduct the GST it paid on its own purchases. Look up your HSN or SAC code on the GST portal before you issue a bill, as rates can change.',
            ],
          },
        ],
        faq: [
          { q: 'How do I write 5% GST on a bill?', a: 'For a sale inside your state write CGST 2.5% and SGST 2.5% as two lines. For another state write IGST 5% as one line. The buyer pays the same total.' },
          { q: 'What about the paise on small amounts?', a: '5% of ₹250 is ₹12.50, or ₹6.25 for each half. This calculator shows two decimals. If you round, round the bill total once and leave the tax lines in paise.' },
        ],
      },
      hi: {
        label: '5% GST',
        h1: '5% GST कैलकुलेटर',
        title: '5% GST कैलकुलेटर: जोड़ें या हटाएँ',
        description: 'किसी कीमत में 5% GST जोड़ें या GST वाली कीमत में से निकालें, 2.5% CGST और 2.5% SGST के बँटवारे के साथ। तैयार टेबल और 5% वाले सामान के उदाहरण।',
        steps: [
          'रकम लिखें। दर पहले से 5% है।',
          'चुनें कि रकम GST से पहले की है या उसमें GST शामिल है।',
          'सामान दूसरे राज्य में जा रहा हो तो “दूसरे राज्य में” चुनें। तब पूरा 5% IGST होगा।',
          'एक लाइन का नतीजा कॉपी करके बिल या मैसेज में लगाएँ।',
        ],
        sections: [
          {
            h: '5% GST जोड़ना',
            p: ['कीमत को 1.05 से गुणा करें। एक ही राज्य में टैक्स 2.5% CGST और 2.5% SGST में बँटता है।'],
            table: { head: ADD_HEAD_HI, rows: addRows(5, [100, 250, 500, 1000, 2500, 10000]) },
          },
          {
            h: 'कीमत में से 5% GST निकालना',
            p: ['1.05 से भाग दें। GST वाली कीमत में टैक्स ठीक 21वाँ हिस्सा होता है, यानी ₹105 में ₹5 GST है। ₹105 का सीधे 5% निकालेंगे तो ₹5.25 आएगा, जो ग़लत है।'],
            table: { head: REMOVE_HEAD_HI, rows: removeRows(5, [105, 210, 499, 999, 2100]) },
          },
          {
            h: '5% किन चीज़ों पर लगता है',
            p: [
              '22 सितंबर 2025 के बदलाव पर सरकारी जानकारी में साबुन, शैंपू, टूथपेस्ट, साइकिल और उसके पुर्ज़े 5% में गिनाए गए हैं। ₹7,500 रोज़ तक के होटल के कमरे, सैलून, जिम और योग सेंटर पर भी 5% है।',
              'ऐसे होटल, सैलून और जिम को इनपुट टैक्स क्रेडिट नहीं मिलता, यानी वे अपनी ख़रीद पर दिया GST नहीं घटा सकते। बिल बनाने से पहले GST पोर्टल पर अपना HSN या SAC कोड देख लें, क्योंकि दरें बदल सकती हैं।',
            ],
          },
        ],
        faq: [
          { q: 'बिल पर 5% GST कैसे लिखें?', a: 'अपने राज्य के अंदर की बिक्री में CGST 2.5% और SGST 2.5% दो लाइनों में लिखें। दूसरे राज्य के लिए IGST 5% एक लाइन में। ग्राहक दोनों में उतना ही देता है।' },
          { q: 'छोटी रकम में पैसे का क्या करें?', a: '₹250 का 5% ₹12.50 होता है, यानी दोनों हिस्से ₹6.25 के। यहाँ रकम पैसे तक दिखती है। राउंड करना हो तो सिर्फ़ बिल का कुल राउंड करें, टैक्स की लाइनें पैसे में रहने दें।' },
        ],
      },
    },
  },
  {
    tool: 'gst-calculator',
    id: '18-percent',
    set: { amount: 1000, mode: 'add', rate: 18 },
    text: {
      en: {
        label: '18% GST',
        h1: '18% GST calculator',
        title: '18% GST Calculator: Add, Remove, CGST 9% + SGST 9%',
        description: 'Work out 18% GST on a service or product, or find the base price inside an 18% inclusive amount. Split into CGST 9% and SGST 9%, or IGST 18%.',
        steps: [
          'Enter your fee or price. 18% is selected.',
          'If a client gave you a budget that includes GST, choose GST-inclusive.',
          'Choose Within state or Other state to get 9% + 9% or 18% IGST.',
          'For several pieces at one price, fill in Quantity.',
        ],
        sections: [
          {
            h: '18% GST on common amounts',
            p: ['Multiply by 1.18. Half of the tax is CGST and half is SGST.'],
            table: { head: ADD_HEAD, rows: addRows(18, [500, 1000, 5000, 10000, 25000, 50000, 100000]) },
          },
          {
            h: 'The common mistake when removing 18%',
            p: ['₹1,180 with 18% GST is ₹1,000 plus ₹180. Many people take 18% off ₹1,180 and get ₹967.60, which is ₹32.40 too low. Divide by 1.18 instead. The tax is about 15.25% of an inclusive price, not 18%.'],
            table: { head: REMOVE_HEAD, rows: removeRows(18, [999, 1180, 5000, 10000, 50000]) },
          },
          {
            h: 'Quoting a price for a service',
            p: [
              'Say you want ₹25,000 for yourself. Quote "₹25,000 + 18% GST" and the client pays ₹29,500. If you quote ₹25,000 "all inclusive", only ₹21,186.44 is yours and ₹3,813.56 is tax. Write which one you mean, since the gap is large.',
            ],
          },
          {
            h: 'What falls under 18%',
            p: ['18% is the standard rate for many goods and services since 22 September 2025. The government\'s notes list air conditioners, televisions, dishwashers, cement, motorcycles up to 350 cc and small cars, most of which came down from 28%. A small car here means up to 4,000 mm long, with an engine up to 1,200 cc for petrol, LPG or CNG and up to 1,500 cc for diesel.'],
          },
        ],
        faq: [
          { q: 'Is 9% CGST + 9% SGST more than 18% IGST?', a: 'No, the total is the same. The difference is only which government receives it. Within a state it is shared, for another state it is collected as IGST.' },
          { q: 'Is GST charged on the discounted price?', a: 'When the discount is shown on the invoice itself, GST is worked out on the price after discount. Enter the reduced price here.' },
        ],
      },
      hi: {
        label: '18% GST',
        h1: '18% GST कैलकुलेटर',
        title: '18% GST कैलकुलेटर: CGST 9% + SGST 9%',
        description: 'सर्विस या सामान पर 18% GST जोड़ें, या 18% GST वाली रकम में से असली कीमत निकालें। CGST 9% + SGST 9% या IGST 18% का बँटवारा साथ में।',
        steps: [
          'अपनी फ़ीस या कीमत लिखें। 18% चुना हुआ है।',
          'ग्राहक ने GST मिलाकर बजट बताया हो तो “GST शामिल है (GST हटाएँ)” चुनें।',
          '9% + 9% के लिए “राज्य के अंदर” और 18% IGST के लिए “दूसरे राज्य में” चुनें।',
          'एक ही कीमत के कई पीस हों तो “संख्या” भरें।',
        ],
        sections: [
          {
            h: 'आम रकम पर 18% GST',
            p: ['1.18 से गुणा करें। आधा टैक्स CGST और आधा SGST होता है।'],
            table: { head: ADD_HEAD_HI, rows: addRows(18, [500, 1000, 5000, 10000, 25000, 50000, 100000]) },
          },
          {
            h: '18% हटाते समय होने वाली ग़लती',
            p: ['18% GST वाले ₹1,180 में ₹1,000 कीमत और ₹180 टैक्स है। कई लोग ₹1,180 में से सीधे 18% घटा देते हैं और ₹967.60 पाते हैं, जो ₹32.40 कम है। घटाने की जगह 1.18 से भाग दें। GST वाली कीमत में टैक्स करीब 15.25% होता है, 18% नहीं।'],
            table: { head: REMOVE_HEAD_HI, rows: removeRows(18, [999, 1180, 5000, 10000, 50000]) },
          },
          {
            h: 'सर्विस का रेट कैसे बताएँ',
            p: ['मान लीजिए आपको अपने लिए ₹25,000 चाहिए। “₹25,000 + 18% GST” कहेंगे तो ग्राहक ₹29,500 देगा। “सब मिलाकर ₹25,000” कहेंगे तो आपके हाथ ₹21,186.44 आएँगे और ₹3,813.56 टैक्स में जाएँगे। फ़र्क़ बड़ा है, इसलिए साफ़ लिखें कि GST अलग है या शामिल।'],
          },
          {
            h: '18% में क्या-क्या आता है',
            p: ['22 सितंबर 2025 से कई सामान और सेवाओं की आम दर 18% है। सरकारी जानकारी में AC, टीवी, डिशवॉशर, सीमेंट, 350 cc तक की मोटरसाइकिल और छोटी कारें गिनाई गई हैं, जिनमें से ज़्यादातर 28% से घटकर यहाँ आईं। छोटी कार यानी लंबाई 4,000 mm तक, और इंजन पेट्रोल, LPG या CNG में 1,200 cc तक, डीज़ल में 1,500 cc तक।'],
          },
        ],
        faq: [
          { q: 'क्या 9% CGST + 9% SGST, 18% IGST से ज़्यादा पड़ता है?', a: 'नहीं, कुल एक ही है। फ़र्क़ बस इतना है कि पैसा किस सरकार को जाता है। राज्य के अंदर वह बँटता है, दूसरे राज्य के लिए IGST के रूप में लिया जाता है।' },
          { q: 'क्या GST डिस्काउंट के बाद की कीमत पर लगता है?', a: 'डिस्काउंट बिल पर ही दिखाया गया हो तो GST घटी हुई कीमत पर लगता है। यहाँ डिस्काउंट के बाद की कीमत लिखें।' },
        ],
      },
    },
  },
  {
    tool: 'gst-calculator',
    id: '40-percent',
    set: { amount: 1000, mode: 'add', rate: 40 },
    text: {
      en: {
        label: '40% GST',
        h1: '40% GST calculator',
        title: '40% GST Calculator for Luxury and Sin Goods',
        description: 'Work out the 40% GST on large cars, big bikes, aerated drinks and similar goods. See the tax inside an inclusive price and the 20% + 20% split.',
        steps: [
          'Type the price. 40% is selected as the rate.',
          'To find the tax inside a showroom or shelf price, choose GST-inclusive.',
          'Leave the cess at 0 unless a current notification says otherwise.',
          'Read the split: 20% CGST and 20% SGST, or 40% IGST.',
        ],
        sections: [
          {
            h: 'How much 40% adds',
            p: ['Multiply the price by 1.4.'],
            table: { head: ADD_HEAD, rows: addRows(40, [100, 1000, 10000, 200000, 1000000, 1500000]) },
          },
          {
            h: 'The tax inside an inclusive price',
            p: ['Divide by 1.4. Two sevenths of the inclusive price, about 28.57%, is tax. Taking 40% off ₹1,400 gives ₹840, but the right base is ₹1,000.'],
            table: { head: REMOVE_HEAD, rows: removeRows(40, [140, 1400, 280000, 1400000, 2100000]) },
          },
          {
            h: 'Who pays 40%',
            p: [
              'This is a special rate for a short list. Since 22 September 2025 it covers cars longer than 4,000 mm or with an engine above 1,200 cc (petrol, LPG or CNG) or 1,500 cc (diesel), motorcycles above 350 cc, other non-alcoholic beverages such as aerated drinks, and betting, casinos and lotteries. Cigarettes and pan masala followed on 1 February 2026.',
              'Large cars used to carry 28% GST plus 17 to 22% cess, 45 to 50% in all. The 40% rate replaced both, and no compensation cess is added on top for them. So do not add a cess from an old price list.',
            ],
          },
        ],
        faq: [
          { q: 'Is a 350 cc motorcycle taxed at 40%?', a: 'No. 40% applies only above 350 cc. Up to and including 350 cc the rate is 18%.' },
          { q: 'Is the on-road price of a car the price with 40% GST?', a: 'No. The on-road price also has road tax, registration and insurance. Use the ex-showroom price when you want to find the GST inside it.' },
        ],
      },
      hi: {
        label: '40% GST',
        h1: '40% GST कैलकुलेटर',
        title: '40% GST कैलकुलेटर: बड़ी कार, बाइक, कोल्ड ड्रिंक',
        description: 'बड़ी कार, 350 cc से ऊपर की बाइक और कोल्ड ड्रिंक जैसी चीज़ों पर 40% GST निकालें। कीमत में छिपा टैक्स और 20% + 20% का बँटवारा भी देखें।',
        steps: [
          'कीमत लिखें। दर 40% चुनी हुई है।',
          'शोरूम या दुकान की कीमत में कितना टैक्स है, यह देखना हो तो “GST शामिल है (GST हटाएँ)” चुनें।',
          'सेस 0 ही रहने दें, जब तक कोई मौजूदा नोटिफ़िकेशन कुछ और न कहे।',
          'बँटवारा देखें: 20% CGST और 20% SGST, या 40% IGST।',
        ],
        sections: [
          {
            h: '40% से कीमत कितनी बढ़ती है',
            p: ['कीमत को 1.4 से गुणा करें।'],
            table: { head: ADD_HEAD_HI, rows: addRows(40, [100, 1000, 10000, 200000, 1000000, 1500000]) },
          },
          {
            h: 'GST वाली कीमत में टैक्स कितना है',
            p: ['1.4 से भाग दें। GST वाली कीमत का सात में से दो हिस्सा, यानी करीब 28.57%, टैक्स होता है। ₹1,400 में से सीधे 40% घटाने पर ₹840 आता है, जबकि सही कीमत ₹1,000 है।'],
            table: { head: REMOVE_HEAD_HI, rows: removeRows(40, [140, 1400, 280000, 1400000, 2100000]) },
          },
          {
            h: '40% किस पर लगता है',
            p: [
              'यह गिनी-चुनी चीज़ों की ख़ास दर है। 22 सितंबर 2025 से इसमें 4,000 mm से लंबी कारें, 1,200 cc (पेट्रोल, LPG या CNG) या 1,500 cc (डीज़ल) से बड़े इंजन वाली कारें, 350 cc से ऊपर की मोटरसाइकिल, कोल्ड ड्रिंक जैसे बिना अल्कोहल वाले पेय, और सट्टा, कैसिनो व लॉटरी आते हैं। सिगरेट और पान मसाला 1 फ़रवरी 2026 से इसमें आए।',
              'बड़ी कारों पर पहले 28% GST और 17 से 22% सेस मिलाकर 45 से 50% टैक्स था। 40% की दर दोनों की जगह आई है और इन पर ऊपर से कंपनसेशन सेस नहीं लगता। इसलिए पुरानी प्राइस लिस्ट देखकर सेस न जोड़ें।',
            ],
          },
        ],
        faq: [
          { q: 'क्या 350 cc की मोटरसाइकिल पर 40% लगता है?', a: 'नहीं। 40% सिर्फ़ 350 cc से ऊपर है। 350 cc तक, 350 को मिलाकर, दर 18% है।' },
          { q: 'क्या कार की ऑन-रोड कीमत ही 40% GST वाली कीमत है?', a: 'नहीं। ऑन-रोड कीमत में रोड टैक्स, रजिस्ट्रेशन और इंश्योरेंस भी होते हैं। GST निकालने के लिए एक्स-शोरूम कीमत लिखें।' },
        ],
      },
    },
  },
  // ------------------------------------------------------------ Home loan
  {
    tool: 'home-loan-emi',
    id: '20-lakh',
    set: { price: 2500000, down: 500000, rate: 8.5, years: 20 },
    text: {
      en: {
        label: '₹20 lakh',
        h1: 'EMI for a ₹20 lakh home loan',
        title: '20 Lakh Home Loan EMI for 10, 15, 20 and 30 Years',
        description: 'See the EMI on a 20 lakh home loan at rates from 7.5% to 9.5% and tenures of 10 to 30 years, how much goes to interest, and what a longer loan adds.',
        steps: [
          'The form starts with a ₹25 lakh home and ₹5 lakh paid by you, so the loan is ₹20 lakh.',
          'Type the rate from your offer letter. 8.5% is only an example.',
          'Move the tenure and watch Total interest, not just the EMI.',
          'Open the yearly table to see what you still owe after 5 or 10 years.',
        ],
        sections: [
          {
            h: 'Monthly EMI on ₹20 lakh',
            p: ['Worked out with the reducing balance formula. The rates are examples and not an offer from any bank.'],
            table: { head: ['Rate a year', '10 years', '15 years', '20 years', '25 years', '30 years'], rows: emiRows(20 * LAKH, HOME_RATES, HOME_MONTHS) },
          },
          {
            h: 'The first years go mostly to interest',
            p: [
              'At 8.5% for 20 years the EMI is ₹17,356. In the first month ₹14,167 of that is interest and only ₹3,189 reduces the loan. In the whole first year you pay about ₹1.68 lakh in interest and clear about ₹40,000 of the ₹20 lakh. Half of the loan is repaid only after 13 years and 10 months.',
            ],
          },
          {
            h: 'What a longer tenure really adds',
            p: ['At 8.5%:'],
            table: { head: COST_HEAD, rows: costRows(20 * LAKH, 8.5, HOME_MONTHS, years) },
          },
          {
            h: '25 or 30 years?',
            p: ['Going from 25 to 30 years lowers the EMI by only about ₹727 but adds about ₹7 lakh of interest. If you need the 30 year EMI to manage now, pay a little extra whenever you can.'],
          },
        ],
        faq: [
          { q: 'How expensive can the home be for a ₹20 lakh loan?', a: 'Lenders can usually fund up to 90% of the value for loans up to ₹30 lakh. So ₹20 lakh can go with a home of about ₹22.3 lakh or more. Stamp duty and registration come on top and are paid by you.' },
          { q: 'What happens if the rate rises by 1%?', a: 'At 20 years the EMI goes from ₹17,356 at 8.5% to ₹18,643 at 9.5%, about ₹1,290 more a month. The tool shows this figure for your own numbers.' },
        ],
      },
      hi: {
        label: '₹20 लाख',
        h1: '₹20 लाख के होम लोन की EMI',
        title: '20 लाख के होम लोन की EMI: 10, 15, 20 और 30 साल',
        description: '20 लाख के होम लोन की EMI 7.5% से 9.5% ब्याज और 10 से 30 साल के लिए देखें। कितना पैसा ब्याज में जाता है और लंबी अवधि कितनी महँगी पड़ती है।',
        steps: [
          'फ़ॉर्म में ₹25 लाख का घर और ₹5 लाख डाउन पेमेंट भरा है, यानी लोन ₹20 लाख का।',
          'अपने ऑफ़र लेटर वाली ब्याज दर लिखें। 8.5% सिर्फ़ उदाहरण है।',
          'अवधि बदलते हुए सिर्फ़ EMI नहीं, कुल ब्याज भी देखें।',
          'हर साल की टेबल में देखें कि 5 या 10 साल बाद कितना लोन बाकी रहेगा।',
        ],
        sections: [
          {
            h: '₹20 लाख पर हर महीने की EMI',
            p: ['हिसाब घटते बैलेंस के फ़ॉर्मूले से है। दरें सिर्फ़ उदाहरण हैं, किसी बैंक का ऑफ़र नहीं।'],
            table: { head: ['सालाना दर', '10 साल', '15 साल', '20 साल', '25 साल', '30 साल'], rows: emiRows(20 * LAKH, HOME_RATES, HOME_MONTHS) },
          },
          {
            h: 'शुरू के साल ज़्यादातर ब्याज में जाते हैं',
            p: ['8.5% पर 20 साल की EMI ₹17,356 है। पहले महीने इसमें से ₹14,167 ब्याज है और सिर्फ़ ₹3,189 से लोन घटता है। पूरे पहले साल में करीब ₹1.68 लाख ब्याज जाता है और ₹20 लाख में से करीब ₹40,000 ही चुकता होते हैं। आधा लोन 13 साल 10 महीने बाद जाकर उतरता है।'],
          },
          {
            h: 'लंबी अवधि असल में कितनी महँगी है',
            p: ['8.5% ब्याज पर:'],
            table: { head: COST_HEAD_HI, rows: costRows(20 * LAKH, 8.5, HOME_MONTHS, saal) },
          },
          {
            h: '25 साल या 30 साल?',
            p: ['25 की जगह 30 साल लेने पर EMI करीब ₹727 ही घटती है, पर ब्याज करीब ₹7 लाख बढ़ जाता है। अभी 30 साल वाली EMI ही निभ सकती हो, तो जब भी हो सके थोड़ा ज़्यादा चुकाते रहें।'],
          },
        ],
        faq: [
          { q: '₹20 लाख के लोन पर घर कितने तक का हो सकता है?', a: '₹30 लाख तक के लोन में आम तौर पर कीमत का 90% तक मिल सकता है। यानी ₹20 लाख के लोन के लिए घर करीब ₹22.3 लाख या उससे ऊपर का होना चाहिए। स्टाम्प ड्यूटी और रजिस्ट्रेशन अलग से आपको देना होता है।' },
          { q: 'ब्याज 1% बढ़ जाए तो?', a: '20 साल में EMI 8.5% पर ₹17,356 है और 9.5% पर ₹18,643, यानी महीने के करीब ₹1,290 ज़्यादा। आपके अपने आँकड़ों के लिए भी टूल यह दिखाता है।' },
        ],
      },
    },
  },
  {
    tool: 'home-loan-emi',
    id: '30-lakh',
    set: { price: 3750000, down: 750000, rate: 8.5, years: 20 },
    text: {
      en: {
        label: '₹30 lakh',
        h1: 'EMI for a ₹30 lakh home loan',
        title: '30 Lakh Home Loan EMI and How to Finish It Early',
        description: 'EMI on a 30 lakh home loan for 10 to 30 years at 7.5% to 9.5%. See how ₹1,000 or ₹5,000 extra a month shortens the loan and saves interest.',
        steps: [
          'The form is filled with a ₹37.5 lakh home and ₹7.5 lakh down payment.',
          'Change the rate to the one you were offered.',
          'Add your monthly income to see what share of it the EMI takes.',
          'Compare the result with the extra payment table below.',
        ],
        sections: [
          {
            h: 'Monthly EMI on ₹30 lakh',
            p: ['Reducing balance, example rates, no bank\'s offer:'],
            table: { head: ['Rate a year', '10 years', '15 years', '20 years', '25 years', '30 years'], rows: emiRows(30 * LAKH, HOME_RATES, HOME_MONTHS) },
          },
          {
            h: 'Small extra payments on a 20 year loan',
            p: ['At 8.5% the EMI is ₹26,035 and the interest over 20 years is ₹32.48 lakh, more than the loan itself. Paying a little more from the first month changes that:'],
            table: {
              head: ['Extra payment', 'Loan ends after', 'Interest saved'],
              rows: [
                ['₹1,000 a month', '18 years 3 months', '₹3.43 lakh'],
                ['₹2,000 a month', '16 years 10 months', '₹6.13 lakh'],
                ['One extra EMI every year', '16 years 9 months', '₹6.17 lakh'],
                ['₹5,000 a month', '13 years 8 months', '₹11.73 lakh'],
                ['₹10,000 a month', '10 years 7 months', '₹17.00 lakh'],
              ],
            },
          },
          {
            h: '₹30 lakh is a border line',
            p: ['Up to ₹30 lakh a lender can usually fund 90% of the property value. Just above it the cap drops to 80%. A ₹30 lakh loan can go with a home of about ₹33.4 lakh. A ₹31 lakh loan needs one of ₹38.75 lakh, so your own share jumps from about ₹3.4 lakh to ₹7.75 lakh.'],
          },
        ],
        faq: [
          { q: 'Do banks accept extra payments?', a: 'Most do, but ask how they use them. The savings above need the extra money to go against the principal, with the EMI kept the same. For your own amounts use the EMI Prepayment Calculator.' },
          { q: 'What income fits this loan?', a: 'Lenders often allow all EMIs together to take 40 to 50% of take-home pay. For ₹26,035 that means about ₹52,000 to ₹65,000 a month if you have no other loans.' },
        ],
      },
      hi: {
        label: '₹30 लाख',
        h1: '₹30 लाख के होम लोन की EMI',
        title: '30 लाख के होम लोन की EMI और जल्दी चुकाने का तरीका',
        description: '30 लाख के होम लोन की EMI 10 से 30 साल और 7.5% से 9.5% ब्याज पर। हर महीने ₹1,000 या ₹5,000 ज़्यादा देने से कितने साल और कितना ब्याज बचता है।',
        steps: [
          'फ़ॉर्म में ₹37.5 लाख का घर और ₹7.5 लाख डाउन पेमेंट भरा है।',
          'ब्याज दर वह लिखें जो आपको बताई गई है।',
          'अपनी महीने की कमाई भरें और देखें कि EMI उसका कितना हिस्सा लेगी।',
          'नतीजे को नीचे दी गई ज़्यादा भुगतान वाली टेबल से मिलाएँ।',
        ],
        sections: [
          {
            h: '₹30 लाख पर हर महीने की EMI',
            p: ['घटते बैलेंस का हिसाब, दरें उदाहरण के लिए हैं, किसी बैंक का ऑफ़र नहीं:'],
            table: { head: ['सालाना दर', '10 साल', '15 साल', '20 साल', '25 साल', '30 साल'], rows: emiRows(30 * LAKH, HOME_RATES, HOME_MONTHS) },
          },
          {
            h: '20 साल के लोन में थोड़ा-थोड़ा ज़्यादा चुकाना',
            p: ['8.5% पर EMI ₹26,035 है और 20 साल में ब्याज ₹32.48 लाख, यानी लोन से भी ज़्यादा। पहले महीने से थोड़ा ज़्यादा देने पर तस्वीर बदल जाती है:'],
            table: {
              head: ['कितना ज़्यादा दिया', 'लोन कब ख़त्म', 'ब्याज की बचत'],
              rows: [
                ['हर महीने ₹1,000', '18 साल 3 महीने', '₹3.43 लाख'],
                ['हर महीने ₹2,000', '16 साल 10 महीने', '₹6.13 लाख'],
                ['हर साल एक EMI ज़्यादा', '16 साल 9 महीने', '₹6.17 लाख'],
                ['हर महीने ₹5,000', '13 साल 8 महीने', '₹11.73 लाख'],
                ['हर महीने ₹10,000', '10 साल 7 महीने', '₹17.00 लाख'],
              ],
            },
          },
          {
            h: '₹30 लाख पर एक सीमा है',
            p: ['₹30 लाख तक के लोन में आम तौर पर प्रॉपर्टी की कीमत का 90% तक मिल सकता है। इससे ज़रा ऊपर जाते ही यह 80% रह जाता है। ₹30 लाख का लोन करीब ₹33.4 लाख के घर पर हो सकता है। ₹31 लाख के लोन के लिए घर ₹38.75 लाख का चाहिए, यानी आपका अपना हिस्सा करीब ₹3.4 लाख से बढ़कर ₹7.75 लाख हो जाता है।'],
          },
        ],
        faq: [
          { q: 'क्या बैंक ज़्यादा भुगतान लेते हैं?', a: 'ज़्यादातर लेते हैं, पर पूछ लें कि वे उस पैसे को कहाँ लगाते हैं। ऊपर की बचत तभी होगी जब पैसा मूलधन में जाए और EMI उतनी ही रहे। अपनी रकम के लिए EMI प्रीपेमेंट कैलकुलेटर देखें।' },
          { q: 'इस लोन के लिए कितनी कमाई चाहिए?', a: 'बैंक अक्सर सारी EMI मिलाकर हाथ में आने वाली कमाई का 40 से 50% तक मानते हैं। ₹26,035 के हिसाब से, और कोई लोन न हो तो, महीने के करीब ₹52,000 से ₹65,000।' },
        ],
      },
    },
  },
  {
    tool: 'home-loan-emi',
    id: '50-lakh',
    set: { price: 6250000, down: 1250000, rate: 8.5, years: 20 },
    text: {
      en: {
        label: '₹50 lakh',
        h1: 'EMI for a ₹50 lakh home loan',
        title: '50 Lakh Home Loan EMI, Interest and Income Needed',
        description: 'EMI on a 50 lakh home loan at 7.5% to 9.5% for 10 to 30 years, the income it needs, and why half a percent on the rate is worth several lakh.',
        steps: [
          'The form assumes a ₹62.5 lakh home with ₹12.5 lakh from you.',
          'Enter the rate and tenure you are comparing.',
          'Type your take-home income to check the EMI share.',
          'Repeat with the second offer and note Total interest for both.',
        ],
        sections: [
          {
            h: 'Monthly EMI on ₹50 lakh',
            p: ['Calculated on a reducing balance. These rates are examples, not quotes:'],
            table: { head: ['Rate a year', '10 years', '15 years', '20 years', '25 years', '30 years'], rows: emiRows(50 * LAKH, HOME_RATES, HOME_MONTHS) },
          },
          {
            h: 'Half a percent matters at this size',
            p: ['Over 20 years, 8% instead of 8.5% lowers the EMI from ₹43,391 to ₹41,822. That is ₹1,569 a month and about ₹3.77 lakh less interest in total. So it pays to compare lenders, to ask your bank for its current rate when it is lower for new customers, and to look at the processing fee next to the rate.'],
          },
          {
            h: 'When you prepay makes a big difference',
            p: ['A one-time payment of ₹5 lakh into this loan at 8.5%, with the same EMI afterwards:'],
            table: {
              head: ['When', 'Loan ends after', 'Interest saved'],
              rows: [
                ['After 1 year', '16 years', '₹16.04 lakh'],
                ['After 10 years', '18 years', '₹5.71 lakh'],
              ],
            },
          },
          {
            h: 'Income and down payment',
            p: ['For an EMI of ₹43,391 to stay within 40 to 50% of take-home pay, you need about ₹87,000 to ₹1.08 lakh a month. For loans above ₹30 lakh and up to ₹75 lakh the usual cap is 80% of the property value, so plan for at least ₹12.5 lakh of your own money plus stamp duty and registration.'],
          },
        ],
        faq: [
          { q: 'How much interest do I pay in total?', a: 'At 8.5% for 20 years, ₹54.14 lakh on top of the ₹50 lakh. For 15 years it is ₹38.63 lakh, with an EMI of ₹49,237 instead of ₹43,391.' },
          { q: 'Will my EMI stay the same for 20 years?', a: 'Only with a fixed rate. With a floating rate the bank changes the EMI or the tenure when the rate moves. At 9.5% the 20 year EMI would be ₹46,607.' },
        ],
      },
      hi: {
        label: '₹50 लाख',
        h1: '₹50 लाख के होम लोन की EMI',
        title: '50 लाख के होम लोन की EMI, ब्याज और ज़रूरी कमाई',
        description: '50 लाख के होम लोन की EMI 7.5% से 9.5% ब्याज और 10 से 30 साल पर। कितनी कमाई चाहिए और आधा प्रतिशत ब्याज कम होने से कितने लाख बचते हैं।',
        steps: [
          'फ़ॉर्म में ₹62.5 लाख का घर और ₹12.5 लाख आपकी तरफ़ से माना गया है।',
          'जिस ऑफ़र की तुलना कर रहे हैं उसकी दर और अवधि भरें।',
          'हाथ में आने वाली कमाई लिखकर देखें कि EMI कितना हिस्सा लेती है।',
          'दूसरे ऑफ़र के साथ दोहराएँ और दोनों का कुल ब्याज नोट करें।',
        ],
        sections: [
          {
            h: '₹50 लाख पर हर महीने की EMI',
            p: ['घटते बैलेंस पर हिसाब। दरें उदाहरण हैं, किसी का ऑफ़र नहीं:'],
            table: { head: ['सालाना दर', '10 साल', '15 साल', '20 साल', '25 साल', '30 साल'], rows: emiRows(50 * LAKH, HOME_RATES, HOME_MONTHS) },
          },
          {
            h: 'इतने बड़े लोन में आधा प्रतिशत भी मायने रखता है',
            p: ['20 साल में 8.5% की जगह 8% हो तो EMI ₹43,391 से घटकर ₹41,822 हो जाती है। यानी महीने के ₹1,569 और कुल करीब ₹3.77 लाख ब्याज कम। इसलिए अलग-अलग बैंकों से दर पूछें, नए ग्राहकों के लिए दर कम हो तो अपने बैंक से भी वही माँगें, और दर के साथ प्रोसेसिंग फ़ीस भी देखें।'],
          },
          {
            h: 'पैसा कब जमा करते हैं, इससे बड़ा फ़र्क़ पड़ता है',
            p: ['8.5% वाले इसी लोन में एक बार ₹5 लाख जमा करने पर, EMI उतनी ही रखते हुए:'],
            table: {
              head: ['कब', 'लोन कब ख़त्म', 'ब्याज की बचत'],
              rows: [
                ['1 साल बाद', '16 साल', '₹16.04 लाख'],
                ['10 साल बाद', '18 साल', '₹5.71 लाख'],
              ],
            },
          },
          {
            h: 'कमाई और डाउन पेमेंट',
            p: ['₹43,391 की EMI हाथ में आने वाली कमाई के 40 से 50% के अंदर रहे, इसके लिए महीने के करीब ₹87,000 से ₹1.08 लाख चाहिए। ₹30 लाख से ऊपर और ₹75 लाख तक के लोन में आम सीमा प्रॉपर्टी की कीमत का 80% है। इसलिए कम से कम ₹12.5 लाख अपने पास रखें, साथ में स्टाम्प ड्यूटी और रजिस्ट्रेशन का खर्च।'],
          },
        ],
        faq: [
          { q: 'कुल कितना ब्याज देना होगा?', a: '8.5% पर 20 साल में ₹50 लाख के ऊपर ₹54.14 लाख। 15 साल में ₹38.63 लाख, पर EMI ₹43,391 की जगह ₹49,237 होगी।' },
          { q: 'क्या 20 साल तक EMI एक जैसी रहेगी?', a: 'सिर्फ़ फ़िक्स्ड रेट में। फ़्लोटिंग रेट में दर बदलने पर बैंक EMI या अवधि बदलता है। 9.5% पर 20 साल की EMI ₹46,607 होगी।' },
        ],
      },
    },
  },
  // ------------------------------------------------------------- Car loan
  {
    tool: 'car-loan-emi',
    id: '5-lakh',
    set: { price: 650000, down: 150000, rate: 9, type: 'reducing', years: 5 },
    text: {
      en: {
        label: '₹5 lakh',
        h1: 'EMI for a ₹5 lakh car loan',
        title: '5 Lakh Car Loan EMI: 3 to 7 Years, Flat vs Reducing',
        description: 'EMI on a 5 lakh car loan for 3 to 7 years at 8.5% to 11%. See how a 7% flat rate from a dealer turns out to cost more than 12% on a normal loan.',
        steps: [
          'The form has an on-road price of ₹6.5 lakh and ₹1.5 lakh down, which leaves a ₹5 lakh loan.',
          'Ask the dealer one question: is the rate flat or reducing? Then set Rate type.',
          'Choose the tenure and look at Total cost of vehicle.',
          'Check the processing fee. It starts at 0.5% plus GST, so type your own.',
        ],
        sections: [
          {
            h: 'Monthly EMI on ₹5 lakh',
            p: ['Reducing balance. The rates are examples and not any lender\'s offer.'],
            table: { head: ['Rate a year', '3 years', '4 years', '5 years', '6 years', '7 years'], rows: emiRows(5 * LAKH, CAR_RATES, CAR_MONTHS) },
          },
          {
            h: 'A low flat rate is not a low rate',
            p: ['With a flat rate you pay interest on the full ₹5 lakh until the last month, although you owe less and less. Over 5 years:'],
            table: {
              head: ['Flat rate quoted', 'EMI on ₹5 lakh', 'Same as a reducing rate of'],
              rows: [
                ['5%', '₹10,417', '9.15%'],
                ['7%', '₹11,250', '12.50%'],
                ['9%', '₹12,083', '15.71%'],
              ],
            },
          },
          {
            h: 'What the difference is in rupees',
            p: ['7% flat gives an EMI of ₹11,250. A 7% reducing loan gives ₹9,901. That is ₹1,349 a month, or about ₹81,000 over five years, for what sounds like the same rate.'],
          },
        ],
        faq: [
          { q: 'Is it better to pay more down?', a: 'Every extra ₹50,000 you pay down saves ₹1,038 a month on a 5 year loan at 9%, and about ₹12,300 of interest. Keep enough cash aside for the first insurance renewal and repairs.' },
          { q: 'How much do I still owe after 3 years?', a: 'On a 5 year loan at 9%, about ₹2.27 lakh. That is the amount to clear if you want to sell the car then, plus any closing charge of the lender.' },
        ],
      },
      hi: {
        label: '₹5 लाख',
        h1: '₹5 लाख के कार लोन की EMI',
        title: '5 लाख के कार लोन की EMI: फ़्लैट और रिड्यूसिंग रेट',
        description: '5 लाख के कार लोन की EMI 3 से 7 साल और 8.5% से 11% ब्याज पर। देखें कि डीलर का 7% फ़्लैट रेट असल में 12% से भी महँगा कैसे पड़ता है।',
        steps: [
          'फ़ॉर्म में ऑन-रोड कीमत ₹6.5 लाख और डाउन पेमेंट ₹1.5 लाख है, यानी लोन ₹5 लाख का।',
          'डीलर से एक बात पूछें: रेट फ़्लैट है या रिड्यूसिंग? फिर रेट का प्रकार वही चुनें।',
          'अवधि चुनें और गाड़ी का कुल खर्च देखें।',
          'प्रोसेसिंग फ़ीस जाँचें। शुरू में 0.5% और GST भरा है, अपनी फ़ीस लिखें।',
        ],
        sections: [
          {
            h: '₹5 लाख पर हर महीने की EMI',
            p: ['घटते बैलेंस पर। दरें उदाहरण हैं, किसी बैंक का ऑफ़र नहीं।'],
            table: { head: ['सालाना दर', '3 साल', '4 साल', '5 साल', '6 साल', '7 साल'], rows: emiRows(5 * LAKH, CAR_RATES, CAR_MONTHS) },
          },
          {
            h: 'कम फ़्लैट रेट का मतलब सस्ता लोन नहीं',
            p: ['फ़्लैट रेट में आख़िरी महीने तक पूरे ₹5 लाख पर ब्याज लगता है, जबकि आपका बकाया घटता जाता है। 5 साल में:'],
            table: {
              head: ['बताया गया फ़्लैट रेट', '₹5 लाख पर EMI', 'रिड्यूसिंग में इसके बराबर'],
              rows: [
                ['5%', '₹10,417', '9.15%'],
                ['7%', '₹11,250', '12.50%'],
                ['9%', '₹12,083', '15.71%'],
              ],
            },
          },
          {
            h: 'रुपयों में कितना फ़र्क़ है',
            p: ['7% फ़्लैट पर EMI ₹11,250 है और 7% रिड्यूसिंग पर ₹9,901। सुनने में दर एक ही है, पर फ़र्क़ महीने के ₹1,349 का है, यानी पाँच साल में करीब ₹81,000।'],
          },
        ],
        faq: [
          { q: 'क्या ज़्यादा डाउन पेमेंट देना बेहतर है?', a: '9% पर 5 साल के लोन में हर ₹50,000 ज़्यादा डाउन पेमेंट से महीने के ₹1,038 और करीब ₹12,300 ब्याज बचता है। पर अगले इंश्योरेंस और मरम्मत के लिए कुछ पैसा हाथ में रखें।' },
          { q: '3 साल बाद कितना लोन बाकी रहेगा?', a: '9% पर 5 साल के लोन में करीब ₹2.27 लाख। तब कार बेचनी हो तो इतना चुकाना होगा, साथ में लोन बंद करने का कोई चार्ज हो तो वह भी।' },
        ],
      },
    },
  },
  {
    tool: 'car-loan-emi',
    id: '10-lakh',
    set: { price: 1250000, down: 250000, rate: 9, type: 'reducing', years: 5 },
    text: {
      en: {
        label: '₹10 lakh',
        h1: 'EMI for a ₹10 lakh car loan',
        title: '10 Lakh Car Loan EMI and Balance After Each Year',
        description: 'EMI on a 10 lakh car loan for 3 to 7 years. Compare a 5 year and a 7 year loan, and see what you still owe if you sell the car after 3 years.',
        steps: [
          'The form shows a ₹12.5 lakh on-road price with ₹2.5 lakh paid by you.',
          'Put in the rate from your quote and keep Rate type on Reducing unless the quote says flat.',
          'Try 5 and 7 years and compare Total interest.',
          'Use the yearly table to see the balance in the year you may sell.',
        ],
        sections: [
          {
            h: 'Monthly EMI on ₹10 lakh',
            p: ['Example rates on a reducing balance, no lender\'s offer:'],
            table: { head: ['Rate a year', '3 years', '4 years', '5 years', '6 years', '7 years'], rows: emiRows(10 * LAKH, CAR_RATES, CAR_MONTHS) },
          },
          {
            h: 'Balance against the value of the car',
            p: ['A car loses value while you repay. With a long loan you can owe more than the car would sell for. Balance left at 9%:'],
            table: {
              head: ['After', '5 year loan', '7 year loan'],
              rows: [
                ['1 year', '₹8,34,170', '₹8,92,571'],
                ['2 years', '₹6,52,784', '₹7,75,065'],
                ['3 years', '₹4,54,383', '₹6,46,536'],
                ['4 years', '₹2,37,370', '₹5,05,950'],
              ],
            },
          },
          {
            h: '5 years or 7 years',
            p: ['At 9% the 7 year EMI is ₹16,089 against ₹20,758 for 5 years. You keep ₹4,669 a month but pay about ₹1.06 lakh more interest, and after 3 years you still owe about ₹1.92 lakh more. A longer loan suits you if you plan to keep the car for the full seven years.'],
          },
        ],
        faq: [
          { q: 'Can the loan cover the full on-road price?', a: 'Some lenders do that, others fund only the ex-showroom price. Registration and insurance have no resale value, so it is safer to pay at least those yourself.' },
          { q: 'What is Effective rate with fee?', a: 'It treats the processing fee as money you never received. On ₹10 lakh, a fee of 0.5% plus 18% GST is ₹5,900. Use this number to compare a low rate with a high fee against the opposite.' },
        ],
      },
      hi: {
        label: '₹10 लाख',
        h1: '₹10 लाख के कार लोन की EMI',
        title: '10 लाख के कार लोन की EMI और हर साल का बकाया',
        description: '10 लाख के कार लोन की EMI 3 से 7 साल के लिए। 5 और 7 साल के लोन की तुलना करें और देखें कि 3 साल बाद कार बेचने पर कितना लोन बाकी रहेगा।',
        steps: [
          'फ़ॉर्म में ऑन-रोड कीमत ₹12.5 लाख और डाउन पेमेंट ₹2.5 लाख है।',
          'अपने ऑफ़र की दर लिखें। उसमें फ़्लैट न लिखा हो तो रेट का प्रकार रिड्यूसिंग ही रखें।',
          '5 और 7 साल दोनों आज़माकर कुल ब्याज की तुलना करें।',
          'जिस साल कार बेचने का इरादा हो, उस साल का बकाया टेबल में देखें।',
        ],
        sections: [
          {
            h: '₹10 लाख पर हर महीने की EMI',
            p: ['घटते बैलेंस पर, दरें उदाहरण के लिए हैं, किसी बैंक का ऑफ़र नहीं:'],
            table: { head: ['सालाना दर', '3 साल', '4 साल', '5 साल', '6 साल', '7 साल'], rows: emiRows(10 * LAKH, CAR_RATES, CAR_MONTHS) },
          },
          {
            h: 'बकाया लोन और कार की कीमत',
            p: ['लोन चुकाते-चुकाते कार की कीमत भी गिरती है। लंबे लोन में ऐसा हो सकता है कि बकाया कार के दाम से ज़्यादा रहे। 9% पर बकाया:'],
            table: {
              head: ['कब', '5 साल का लोन', '7 साल का लोन'],
              rows: [
                ['1 साल बाद', '₹8,34,170', '₹8,92,571'],
                ['2 साल बाद', '₹6,52,784', '₹7,75,065'],
                ['3 साल बाद', '₹4,54,383', '₹6,46,536'],
                ['4 साल बाद', '₹2,37,370', '₹5,05,950'],
              ],
            },
          },
          {
            h: '5 साल या 7 साल',
            p: ['9% पर 7 साल की EMI ₹16,089 है और 5 साल की ₹20,758। महीने के ₹4,669 बचते हैं, पर ब्याज करीब ₹1.06 लाख ज़्यादा जाता है और 3 साल बाद बकाया भी करीब ₹1.92 लाख ज़्यादा रहता है। कार पूरे सात साल रखनी हो तभी लंबा लोन ठीक है।'],
          },
        ],
        faq: [
          { q: 'क्या पूरी ऑन-रोड कीमत पर लोन मिल सकता है?', a: 'कुछ बैंक देते हैं, कुछ सिर्फ़ एक्स-शोरूम कीमत पर देते हैं। रजिस्ट्रेशन और इंश्योरेंस का पैसा कार बेचने पर वापस नहीं मिलता, इसलिए कम से कम उतना ख़ुद देना ठीक रहता है।' },
          { q: 'फ़ीस मिलाकर असली दर का क्या मतलब है?', a: 'इसमें प्रोसेसिंग फ़ीस को ऐसा पैसा माना जाता है जो आपको मिला ही नहीं। ₹10 लाख पर 0.5% फ़ीस और 18% GST मिलाकर ₹5,900 होते हैं। कम दर और ज़्यादा फ़ीस वाले ऑफ़र को दूसरे से मिलाने के लिए यही संख्या देखें।' },
        ],
      },
    },
  },
  // -------------------------------------------------------- Personal loan
  {
    tool: 'personal-loan-emi',
    id: '2-lakh',
    set: { loan: 200000, rate: 14, months: 24, fee: 2, feeGst: 18 },
    text: {
      en: {
        label: '₹2 lakh',
        h1: 'EMI for a ₹2 lakh personal loan',
        title: '2 Lakh Personal Loan EMI for 1 to 5 Years',
        description: 'EMI on a 2 lakh personal loan at 11% to 24% for 12 to 60 months. See how much of it reaches your account, and why the fee hurts a short loan more.',
        steps: [
          'The form is set to ₹2 lakh, 14% and 24 months.',
          'Replace the rate and the processing fee with the ones in your offer.',
          'Add insurance or other deductions, if there are any.',
          'Read Amount you receive and Effective yearly rate before you agree.',
        ],
        sections: [
          {
            h: 'Monthly EMI on ₹2 lakh',
            p: ['Rates are examples. Your own depends on income, credit score and lender.'],
            table: { head: ['Rate a year', '12 months', '24 months', '36 months', '48 months', '60 months'], rows: emiRows(2 * LAKH, PL_RATES, PL_MONTHS) },
          },
          {
            h: 'You will not get the full ₹2 lakh',
            p: ['A 2% fee is ₹4,000, and 18% GST on it adds ₹720. If the lender deducts it first, ₹1,95,280 arrives in your account while you pay interest on ₹2 lakh. The shorter the loan, the more that weighs. For a 14% loan:'],
            table: {
              head: ['Tenure', 'Real yearly rate with the fee'],
              rows: [
                ['12 months', '18.58%'],
                ['24 months', '16.44%'],
                ['36 months', '15.69%'],
                ['60 months', '15.08%'],
              ],
            },
          },
          {
            h: 'Choosing the tenure',
            p: ['At 14%, the interest is ₹15,489 for 12 months, ₹30,462 for 24 months and ₹79,219 for 60 months. The EMI falls from ₹17,957 to ₹9,603 and ₹4,654. Take the shortest one that you could still pay in a bad month.'],
          },
        ],
        faq: [
          { q: 'Can I close the loan early?', a: 'Often yes, but some lenders ask you to wait some months or take a closing charge. The fee you paid at the start does not come back, so the real rate is higher when you close early.' },
          { q: 'The lender quotes 1.5% a month. What is that a year?', a: 'On a reducing balance it is 18% a year. For ₹2 lakh over 24 months the EMI is ₹9,985. If it is charged flat on the full amount, the EMI is ₹11,333, which is much more expensive.' },
        ],
      },
      hi: {
        label: '₹2 लाख',
        h1: '₹2 लाख के पर्सनल लोन की EMI',
        title: '2 लाख के पर्सनल लोन की EMI: 1 से 5 साल',
        description: '2 लाख के पर्सनल लोन की EMI 11% से 24% ब्याज और 12 से 60 महीने पर। खाते में असल में कितना आएगा और छोटे लोन में फ़ीस ज़्यादा भारी क्यों पड़ती है।',
        steps: [
          'फ़ॉर्म में ₹2 लाख, 14% ब्याज और 24 महीने भरे हैं।',
          'ब्याज दर और प्रोसेसिंग फ़ीस अपने ऑफ़र के हिसाब से बदलें।',
          'इंश्योरेंस या कोई और कटौती हो तो वह भी जोड़ें।',
          'हाँ कहने से पहले हाथ में आने वाली रकम और असली सालाना दर ज़रूर पढ़ें।',
        ],
        sections: [
          {
            h: '₹2 लाख पर हर महीने की EMI',
            p: ['दरें उदाहरण हैं। आपकी दर कमाई, क्रेडिट स्कोर और बैंक पर टिकी है।'],
            table: { head: ['सालाना दर', '12 महीने', '24 महीने', '36 महीने', '48 महीने', '60 महीने'], rows: emiRows(2 * LAKH, PL_RATES, PL_MONTHS) },
          },
          {
            h: 'पूरे ₹2 लाख हाथ में नहीं आते',
            p: ['2% फ़ीस ₹4,000 होती है और उस पर 18% GST के ₹720। बैंक इसे पहले काट ले तो खाते में ₹1,95,280 आते हैं, जबकि ब्याज पूरे ₹2 लाख पर लगता है। लोन जितना छोटा, फ़ीस उतनी भारी। 14% वाले लोन में:'],
            table: {
              head: ['अवधि', 'फ़ीस मिलाकर असली सालाना दर'],
              rows: [
                ['12 महीने', '18.58%'],
                ['24 महीने', '16.44%'],
                ['36 महीने', '15.69%'],
                ['60 महीने', '15.08%'],
              ],
            },
          },
          {
            h: 'अवधि कैसे चुनें',
            p: ['14% पर 12 महीने में ₹15,489 ब्याज लगता है, 24 महीने में ₹30,462 और 60 महीने में ₹79,219। EMI ₹17,957 से घटकर ₹9,603 और ₹4,654 होती है। सबसे छोटी वह अवधि लें जिसकी EMI आप तंगी वाले महीने में भी दे सकें।'],
          },
        ],
        faq: [
          { q: 'क्या लोन समय से पहले बंद कर सकते हैं?', a: 'अक्सर हाँ, पर कुछ बैंक कुछ महीने रुकने को कहते हैं या बंद करने का चार्ज लेते हैं। शुरू में दी गई फ़ीस वापस नहीं मिलती, इसलिए जल्दी बंद करने पर असली दर और बढ़ जाती है।' },
          { q: 'बैंक 1.5% महीना बता रहा है। साल का कितना हुआ?', a: 'घटते बैलेंस पर 18% सालाना। ₹2 लाख पर 24 महीने की EMI ₹9,985 होगी। यही दर फ़्लैट हो, यानी पूरी रकम पर लगे, तो EMI ₹11,333 होगी, जो कहीं महँगी है।' },
        ],
      },
    },
  },
  {
    tool: 'personal-loan-emi',
    id: '5-lakh',
    set: { loan: 500000, rate: 14, months: 36, fee: 2, feeGst: 18 },
    text: {
      en: {
        label: '₹5 lakh',
        h1: 'EMI for a ₹5 lakh personal loan',
        title: '5 Lakh Personal Loan EMI: 3 Years or 5 Years?',
        description: 'EMI on a 5 lakh personal loan at 11% to 24%. Compare 3 and 5 years in rupees, and find how much to borrow to have a full 5 lakh in hand.',
        steps: [
          'The form is set to ₹5 lakh, 14% and 36 months.',
          'Type the rate, fee and deductions from your offer.',
          'In the Compare tenures table find the shortest tenure whose EMI you can manage.',
          'Do the same for a second lender and compare the Effective yearly rate.',
        ],
        sections: [
          {
            h: 'Monthly EMI on ₹5 lakh',
            p: ['Example rates, reducing balance, not an offer:'],
            table: { head: ['Rate a year', '12 months', '24 months', '36 months', '48 months', '60 months'], rows: emiRows(5 * LAKH, PL_RATES, PL_MONTHS) },
          },
          {
            h: '3 years against 5 years at 14%',
            p: ['Five years cuts the EMI by about ₹5,455 a month and adds about ₹82,900 in interest.'],
            table: { head: COST_HEAD, rows: costRows(5 * LAKH, 14, [24, 36, 48, 60], months) },
          },
          {
            h: 'If you need ₹5 lakh in hand',
            p: ['A 2% fee with GST takes ₹11,800, so ₹4,88,200 arrives. To receive the full ₹5 lakh you would have to borrow about ₹5,12,100, and the 36 month EMI goes from ₹17,089 to about ₹17,500. Ask the lender whether the fee is deducted or paid separately.'],
          },
          {
            h: 'What one percent is worth',
            p: ['Over 36 months, 13% instead of 14% saves ₹242 a month, about ₹8,700 in all. A fee lower by one percent plus GST saves ₹5,900. So a slightly higher rate without a fee can be the better deal on a short loan.'],
          },
        ],
        faq: [
          { q: 'Is a personal loan right for a car or a house repair?', a: 'Loans secured by the car, the home or gold usually have a lower rate. A personal loan is quicker and needs no security, which is what you pay for.' },
          { q: 'What income is needed for this EMI?', a: 'If all EMIs should stay within 40 to 50% of take-home pay, ₹17,089 fits an income of about ₹34,000 to ₹43,000 a month, provided you have no other loans.' },
        ],
      },
      hi: {
        label: '₹5 लाख',
        h1: '₹5 लाख के पर्सनल लोन की EMI',
        title: '5 लाख के पर्सनल लोन की EMI: 3 साल या 5 साल?',
        description: '5 लाख के पर्सनल लोन की EMI 11% से 24% ब्याज पर। 3 और 5 साल का फ़र्क़ रुपयों में देखें, और जानें कि पूरे 5 लाख हाथ में पाने के लिए कितना लोन लेना होगा।',
        steps: [
          'फ़ॉर्म में ₹5 लाख, 14% ब्याज और 36 महीने भरे हैं।',
          'अपने ऑफ़र की दर, फ़ीस और कटौती लिखें।',
          'अलग-अलग अवधि वाली टेबल में वह सबसे छोटी अवधि ढूँढें जिसकी EMI आप निभा सकें।',
          'दूसरे बैंक के लिए भी यही करें और असली सालाना दर की तुलना करें।',
        ],
        sections: [
          {
            h: '₹5 लाख पर हर महीने की EMI',
            p: ['उदाहरण की दरें, घटते बैलेंस पर, कोई ऑफ़र नहीं:'],
            table: { head: ['सालाना दर', '12 महीने', '24 महीने', '36 महीने', '48 महीने', '60 महीने'], rows: emiRows(5 * LAKH, PL_RATES, PL_MONTHS) },
          },
          {
            h: '14% पर 3 साल और 5 साल का फ़र्क़',
            p: ['पाँच साल लेने पर EMI महीने के करीब ₹5,455 घटती है, पर ब्याज करीब ₹82,900 बढ़ जाता है।'],
            table: { head: COST_HEAD_HI, rows: costRows(5 * LAKH, 14, [24, 36, 48, 60], mahine) },
          },
          {
            h: 'पूरे ₹5 लाख हाथ में चाहिए तो',
            p: ['2% फ़ीस और GST में ₹11,800 कटते हैं और ₹4,88,200 मिलते हैं। पूरे ₹5 लाख पाने के लिए करीब ₹5,12,100 का लोन लेना होगा, और 36 महीने की EMI ₹17,089 से बढ़कर करीब ₹17,500 हो जाएगी। बैंक से पूछें कि फ़ीस कटकर मिलेगी या अलग से देनी है।'],
          },
          {
            h: 'एक प्रतिशत की कीमत',
            p: ['36 महीने में 14% की जगह 13% हो तो महीने के ₹242 और कुल करीब ₹8,700 बचते हैं। फ़ीस एक प्रतिशत कम हो तो GST मिलाकर ₹5,900 बचते हैं। इसलिए छोटे लोन में बिना फ़ीस वाला थोड़ा ऊँची दर का ऑफ़र भी सस्ता पड़ सकता है।'],
          },
        ],
        faq: [
          { q: 'क्या कार या घर की मरम्मत के लिए पर्सनल लोन ठीक है?', a: 'कार, घर या सोने पर मिलने वाले लोन की दर आम तौर पर कम होती है। पर्सनल लोन जल्दी मिलता है और कुछ गिरवी नहीं रखना पड़ता, उसी की कीमत आप ज़्यादा ब्याज में देते हैं।' },
          { q: 'इस EMI के लिए कितनी कमाई चाहिए?', a: 'सारी EMI कमाई के 40 से 50% के अंदर रखनी हों तो ₹17,089 के लिए महीने के करीब ₹34,000 से ₹43,000, बशर्ते और कोई लोन न हो।' },
        ],
      },
    },
  },
  // ------------------------------------------------------------------ SIP
  {
    tool: 'sip-calculator',
    id: '1000-per-month',
    set: { currency: 'INR', monthly: 1000, rate: 10, years: 10 },
    text: {
      en: {
        label: '₹1,000 a month',
        h1: 'SIP of ₹1,000 a month: what it can grow to',
        title: 'SIP of 1000 per Month for 5, 10, 20 and 30 Years',
        description: 'What a 1000 rupee monthly SIP could become after 1 to 30 years at assumed returns of 6% to 12%. Real returns move up and down and may be negative.',
        steps: [
          'The form starts with ₹1,000 a month, 10% and 10 years.',
          'Set the years to the time you can leave the money alone.',
          'Try a low return first, such as 6%, and then a higher one.',
          'Compare Amount invested with Estimated returns.',
        ],
        sections: [
          {
            h: 'Value of ₹1,000 a month at assumed returns',
            p: ['The returns are assumptions, not a forecast. A mutual fund never grows by the same amount each year and can lose money. Fund charges, tax and exit loads are not included.'],
            table: { head: ['Time', 'You put in', 'At 6%', 'At 8%', 'At 10%', 'At 12%'], rows: sipRows(1000, [1, 3, 5, 10, 15, 20, 30], SIP_RATES, yr) },
          },
          {
            h: 'The first years look slow',
            p: ['After one year at an assumed 10% you have put in ₹12,000 and the value is ₹12,670. Most of the growth in the table comes late: between year 20 and year 30 the 10% column rises from ₹7.66 lakh to ₹22.79 lakh. ₹1,000 is a way to begin a habit. Time and larger amounts do the rest.'],
          },
          {
            h: 'Raise it when your income rises',
            p: ['Add ₹500 to the monthly amount every year, so ₹1,000, then ₹1,500, then ₹2,000. After 10 years you have put in ₹3.9 lakh and at an assumed 10% the value is about ₹5.88 lakh. Without the increase it is ₹2.07 lakh.'],
          },
        ],
        faq: [
          { q: 'What does a bad period look like?', a: 'Type a minus sign before the return. At -10% a year for 3 years, ₹36,000 paid in becomes about ₹30,950. If you may need the money within a few years, take that case seriously.' },
          { q: 'When in the month does the calculator assume I pay?', a: 'At the start of each month. Paying at the end gives slightly less, because every instalment has one month less to grow.' },
        ],
      },
      hi: {
        label: '₹1,000 महीना',
        h1: 'हर महीने ₹1,000 की SIP: कितना बन सकता है',
        title: 'हर महीने 1000 की SIP: 5, 10, 20 और 30 साल में',
        description: 'हर महीने ₹1,000 की SIP 1 से 30 साल में 6% से 12% माने हुए रिटर्न पर कितनी हो सकती है। असली रिटर्न घटता-बढ़ता है और नुकसान भी हो सकता है।',
        steps: [
          'फ़ॉर्म में ₹1,000 महीना, 10% और 10 साल भरे हैं।',
          'साल उतने रखें जितने समय तक पैसा छुए बिना छोड़ सकते हैं।',
          'पहले कम रिटर्न, जैसे 6%, और फिर ज़्यादा डालकर देखें।',
          'कुल निवेश और अनुमानित रिटर्न की तुलना करें।',
        ],
        sections: [
          {
            h: 'माने हुए रिटर्न पर ₹1,000 महीने का नतीजा',
            p: ['ये रिटर्न सिर्फ़ मानकर चले हैं, भविष्यवाणी नहीं। म्यूचुअल फ़ंड हर साल एक जैसा नहीं बढ़ता और घाटा भी हो सकता है। फ़ंड का खर्च, टैक्स और एग्ज़िट लोड इसमें नहीं हैं।'],
            table: { head: ['समय', 'आपने लगाए', '6% पर', '8% पर', '10% पर', '12% पर'], rows: sipRows(1000, [1, 3, 5, 10, 15, 20, 30], SIP_RATES, yrHi) },
          },
          {
            h: 'शुरू के साल धीमे लगते हैं',
            p: ['10% मानें तो एक साल में ₹12,000 लगाकर ₹12,670 होते हैं। टेबल में ज़्यादातर बढ़त बाद में आती है: 10% वाले कॉलम में 20वें से 30वें साल के बीच रकम ₹7.66 लाख से ₹22.79 लाख होती है। ₹1,000 से आदत शुरू होती है, बाकी काम समय और बड़ी किस्त करती है।'],
          },
          {
            h: 'कमाई बढ़े तो किस्त भी बढ़ाएँ',
            p: ['हर साल महीने की किस्त में ₹500 जोड़ें, यानी ₹1,000, फिर ₹1,500, फिर ₹2,000। 10 साल में आप ₹3.9 लाख लगाएँगे और 10% मानें तो करीब ₹5.88 लाख होंगे। किस्त न बढ़ाएँ तो ₹2.07 लाख।'],
          },
        ],
        faq: [
          { q: 'बुरा दौर कैसा दिखता है?', a: 'रिटर्न के आगे माइनस लगाकर देखें। 3 साल तक -10% सालाना रहे तो लगाए हुए ₹36,000 करीब ₹30,950 रह जाते हैं। कुछ ही साल में पैसे की ज़रूरत पड़ सकती हो तो इस हालत को ध्यान में रखें।' },
          { q: 'कैलकुलेटर किस्त महीने में कब मानता है?', a: 'हर महीने की शुरुआत में। महीने के आख़िर में देने पर रकम थोड़ी कम होगी, क्योंकि हर किस्त को बढ़ने के लिए एक महीना कम मिलता है।' },
        ],
      },
    },
  },
  {
    tool: 'sip-calculator',
    id: '5000-per-month',
    set: { currency: 'INR', monthly: 5000, rate: 10, years: 15 },
    text: {
      en: {
        label: '₹5,000 a month',
        h1: 'SIP of ₹5,000 a month: what it can grow to',
        title: 'SIP of 5000 per Month: 10, 15, 20 and 25 Year Value',
        description: 'Estimate a 5000 rupee monthly SIP over 3 to 30 years at assumed returns of 6% to 12%, and see what starting a few years late takes away.',
        steps: [
          'The form is filled with ₹5,000 a month, 10% and 15 years.',
          'If you already have some savings to put in at the start, add them as the one-time amount.',
          'Change the years by one or two and watch how much the last years add.',
          'Save the yearly table as CSV if you want to track your own progress.',
        ],
        sections: [
          {
            h: 'Value of ₹5,000 a month at assumed returns',
            p: ['These are sums on assumed steady returns. Markets are not steady, nothing here is guaranteed, and costs and tax are left out.'],
            table: { head: ['Time', 'You put in', 'At 6%', 'At 8%', 'At 10%', 'At 12%'], rows: sipRows(5000, [3, 5, 10, 15, 20, 25, 30], SIP_RATES, yr) },
          },
          {
            h: 'The price of waiting',
            p: ['Suppose you need the money 25 years from now and assume 10% a year:'],
            table: {
              head: ['You start', 'You put in', 'Value at the end', 'Less than starting now'],
              rows: [0, 1, 3, 5, 10].map((d) => [d ? `${yr(d)} later` : 'Now', inr(5000 * 12 * (25 - d)), inr(sip(5000, 10, 25 - d)), d ? inr(sip(5000, 10, 25) - sip(5000, 10, 25 - d)) : '-']),
            },
          },
          {
            h: 'How to read that table',
            p: ['Starting five years late saves you ₹3 lakh of payments but leaves about ₹28.6 lakh less at the end. The early instalments are few, but they grow the longest. The gap is smaller if returns turn out lower.'],
          },
        ],
        faq: [
          { q: 'How long until ₹5,000 a month becomes ₹10 lakh?', a: 'About 9 years and 10 months at an assumed 10%, 10 years and 7 months at 8%, and 9 years and 2 months at 12%.' },
          { q: 'Should I stop the SIP when the market falls?', a: 'The calculator cannot answer that for you. It helps to know that in a fall the same ₹5,000 buys more units. What matters is whether you can leave the money invested until your goal.' },
        ],
      },
      hi: {
        label: '₹5,000 महीना',
        h1: 'हर महीने ₹5,000 की SIP: कितना बन सकता है',
        title: 'हर महीने 5000 की SIP: 10, 15, 20 और 25 साल में',
        description: 'हर महीने ₹5,000 की SIP 3 से 30 साल में 6% से 12% माने हुए रिटर्न पर कितनी हो सकती है, और कुछ साल देर से शुरू करने पर कितना कम बनता है।',
        steps: [
          'फ़ॉर्म में ₹5,000 महीना, 10% और 15 साल भरे हैं।',
          'शुरू में एकमुश्त पैसा भी लगाना हो तो वह रकम अलग से भरें।',
          'साल एक-दो आगे-पीछे करके देखें कि आख़िरी साल कितना जोड़ते हैं।',
          'अपनी प्रगति देखनी हो तो हर साल की टेबल CSV में सेव करें।',
        ],
        sections: [
          {
            h: 'माने हुए रिटर्न पर ₹5,000 महीने का नतीजा',
            p: ['यह एक जैसे रिटर्न को मानकर किया गया हिसाब है। बाज़ार एक जैसा नहीं चलता, यहाँ कुछ भी पक्का नहीं है, और खर्च व टैक्स शामिल नहीं हैं।'],
            table: { head: ['समय', 'आपने लगाए', '6% पर', '8% पर', '10% पर', '12% पर'], rows: sipRows(5000, [3, 5, 10, 15, 20, 25, 30], SIP_RATES, yrHi) },
          },
          {
            h: 'देर करने की कीमत',
            p: ['मान लीजिए पैसा आज से 25 साल बाद चाहिए और रिटर्न 10% सालाना है:'],
            table: {
              head: ['कब शुरू किया', 'आपने लगाए', 'आख़िर में रकम', 'आज शुरू करने से कम'],
              rows: [0, 1, 3, 5, 10].map((d) => [d ? `${d} साल बाद` : 'आज', inr(5000 * 12 * (25 - d)), inr(sip(5000, 10, 25 - d)), d ? inr(sip(5000, 10, 25) - sip(5000, 10, 25 - d)) : '-']),
            },
          },
          {
            h: 'इस टेबल का मतलब',
            p: ['पाँच साल देर से शुरू करने पर ₹3 लाख कम लगाने पड़ते हैं, पर आख़िर में करीब ₹28.6 लाख कम मिलते हैं। शुरू की किस्तें गिनती में कम हैं, पर सबसे लंबे समय तक बढ़ती हैं। रिटर्न कम रहे तो यह फ़र्क़ भी छोटा होगा।'],
          },
        ],
        faq: [
          { q: '₹5,000 महीने से ₹10 लाख कब तक बनेंगे?', a: '10% मानें तो करीब 9 साल 10 महीने में, 8% पर 10 साल 7 महीने और 12% पर 9 साल 2 महीने में।' },
          { q: 'बाज़ार गिरे तो क्या SIP बंद कर देनी चाहिए?', a: 'इसका जवाब कैलकुलेटर नहीं दे सकता। इतना समझ लें कि गिरावट में उन्हीं ₹5,000 में ज़्यादा यूनिट मिलती हैं। असली बात यह है कि आप पैसा अपने लक्ष्य तक लगा रहने दे सकते हैं या नहीं।' },
        ],
      },
    },
  },
  {
    tool: 'sip-calculator',
    id: '10000-per-month',
    set: { currency: 'INR', monthly: 10000, rate: 10, years: 20 },
    text: {
      en: {
        label: '₹10,000 a month',
        h1: 'SIP of ₹10,000 a month: what it can grow to',
        title: 'SIP of 10000 per Month: When Does It Reach 1 Crore',
        description: 'How long a 10000 rupee monthly SIP needs to reach 10 lakh, 50 lakh or 1 crore at assumed returns of 8% to 12%, and what inflation leaves of it.',
        steps: [
          'The form shows ₹10,000 a month, 10% and 20 years.',
          'Change the years until the estimate meets your target.',
          'Lower the return by two points and see if the plan still works.',
          'Check the year by year table for the point where returns pass your own payments.',
        ],
        sections: [
          {
            h: 'Time needed to reach a target',
            p: ['These results depend entirely on the assumed return. No fund promises any of them.'],
            table: {
              head: ['Target', 'At 8%', 'At 10%', 'At 12%'],
              rows: [
                ['₹10 lakh', '6 years 5 months', '6 years 1 month', '5 years 10 months'],
                ['₹25 lakh', '12 years 3 months', '11 years 4 months', '10 years 6 months'],
                ['₹50 lakh', '18 years 4 months', '16 years 6 months', '15 years'],
                ['₹1 crore', '25 years 6 months', '22 years 5 months', '20 years 1 month'],
              ],
            },
          },
          {
            h: 'Value of ₹10,000 a month at assumed returns',
            p: ['Before tax and charges:'],
            table: { head: ['Time', 'You put in', 'At 6%', 'At 8%', 'At 10%', 'At 12%'], rows: sipRows(10000, [5, 10, 15, 20, 25, 30], SIP_RATES, yr) },
          },
          {
            h: '₹1 crore will not buy what it buys today',
            p: ['At an assumed 12%, 20 years give ₹99.9 lakh. If prices rise 6% a year over that time, it buys what about ₹31 lakh buys now. At 10% the ₹76.6 lakh is worth about ₹23.9 lakh in today\'s money. Set your target in future rupees, or raise the SIP each year with the Step-up SIP Calculator.'],
          },
        ],
        faq: [
          { q: 'How much a month do I need for ₹1 crore in 20 years?', a: 'About ₹16,900 at an assumed 8%, ₹13,100 at 10% and ₹10,000 at 12%. Plan with the lower return and treat anything better as a bonus.' },
          { q: 'Is one ₹10,000 SIP different from two of ₹5,000?', a: 'For the sum, no, if both earn the same. Two funds spread the risk only if they do not hold mostly the same shares.' },
        ],
      },
      hi: {
        label: '₹10,000 महीना',
        h1: 'हर महीने ₹10,000 की SIP: कितना बन सकता है',
        title: 'हर महीने 10000 की SIP: 1 करोड़ कब बनेंगे',
        description: 'हर महीने ₹10,000 की SIP से ₹10 लाख, ₹50 लाख या ₹1 करोड़ बनने में 8% से 12% माने हुए रिटर्न पर कितना समय लगेगा, और महँगाई के बाद वह कितने के बराबर है।',
        steps: [
          'फ़ॉर्म में ₹10,000 महीना, 10% और 20 साल भरे हैं।',
          'साल तब तक बदलें जब तक अनुमान आपके लक्ष्य तक न पहुँच जाए।',
          'रिटर्न दो प्रतिशत घटाकर देखें कि योजना तब भी चलती है या नहीं।',
          'हर साल की टेबल में देखें कि रिटर्न आपकी लगाई रकम से कब आगे निकलता है।',
        ],
        sections: [
          {
            h: 'लक्ष्य तक पहुँचने में कितना समय',
            p: ['ये नतीजे पूरी तरह माने हुए रिटर्न पर टिके हैं। कोई फ़ंड इनका वादा नहीं करता।'],
            table: {
              head: ['लक्ष्य', '8% पर', '10% पर', '12% पर'],
              rows: [
                ['₹10 लाख', '6 साल 5 महीने', '6 साल 1 महीना', '5 साल 10 महीने'],
                ['₹25 लाख', '12 साल 3 महीने', '11 साल 4 महीने', '10 साल 6 महीने'],
                ['₹50 लाख', '18 साल 4 महीने', '16 साल 6 महीने', '15 साल'],
                ['₹1 करोड़', '25 साल 6 महीने', '22 साल 5 महीने', '20 साल 1 महीना'],
              ],
            },
          },
          {
            h: 'माने हुए रिटर्न पर ₹10,000 महीने का नतीजा',
            p: ['टैक्स और खर्च से पहले:'],
            table: { head: ['समय', 'आपने लगाए', '6% पर', '8% पर', '10% पर', '12% पर'], rows: sipRows(10000, [5, 10, 15, 20, 25, 30], SIP_RATES, yrHi) },
          },
          {
            h: 'तब ₹1 करोड़ में आज जितना नहीं आएगा',
            p: ['12% मानें तो 20 साल में ₹99.9 लाख बनते हैं। इस दौरान महँगाई 6% सालाना रहे तो उसमें उतना ही आएगा जितना आज करीब ₹31 लाख में आता है। 10% पर बने ₹76.6 लाख आज के करीब ₹23.9 लाख के बराबर हैं। इसलिए लक्ष्य आगे की महँगाई जोड़कर रखें, या स्टेप-अप SIP कैलकुलेटर से हर साल किस्त बढ़ाकर देखें।'],
          },
        ],
        faq: [
          { q: '20 साल में ₹1 करोड़ के लिए महीने के कितने लगाने होंगे?', a: '8% मानें तो करीब ₹16,900, 10% पर ₹13,100 और 12% पर ₹10,000। योजना कम रिटर्न मानकर बनाएँ, उससे ज़्यादा मिले तो अच्छा।' },
          { q: '₹10,000 की एक SIP और ₹5,000 की दो SIP में क्या फ़र्क़ है?', a: 'रिटर्न एक जैसा रहे तो रकम में कोई फ़र्क़ नहीं। दो फ़ंड से जोखिम तभी बँटता है जब दोनों में ज़्यादातर वही शेयर न हों।' },
        ],
      },
    },
  },
];
export default list;
