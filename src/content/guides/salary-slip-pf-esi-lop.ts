import type { Guide } from './types';

export default {
  slug: 'salary-slip-pf-esi-lop',
  updated: '2026-12-26',
  tools: ['salary-slip-maker', 'epf-calculator', 'salary-in-hand-calculator'],
  text: {
    en: {
      h1: 'Salary slip for a small business: unpaid days, PF and ESI with an example',
      title: 'Salary Slip for Small Business: PF, ESI, Unpaid Days',
      description: 'Work out a salary slip step by step: loss of pay, PF at 12% up to ₹25,000, ESI at 0.75% up to ₹21,000, net pay, and slips for the whole staff at once.',
      intro:
        'A salary slip shows the pay for a full month, what is cut for unpaid days, the deductions such as PF and ESI, and the net pay. In Salary Slip Maker you type the monthly amounts and the unpaid days and turn PF and ESI on only if your business is covered. The rates below are those of December 2026.',
      sections: [
        {
          h: 'One slip, worked out',
          p: ['Neha earns ₹18,600 a month. In November 2026, which has 30 days, she took 2 days without pay, so each amount is multiplied by 28 and divided by 30.'],
          table: {
            head: ['Line', 'Full month', 'On the slip'],
            rows: [
              ['Basic pay', '₹12,000', '₹11,200'],
              ['House rent allowance', '₹4,000', '₹3,733'],
              ['Special allowance', '₹2,600', '₹2,427'],
              ['Earned', '₹18,600', '₹17,360'],
              ['PF, 12% of ₹11,200', '', '− ₹1,344'],
              ['ESI, 0.75% of ₹17,360, rounded up', '', '− ₹131'],
              ['Net pay', '', '₹15,885'],
            ],
          },
        },
        {
          h: 'What one unpaid day costs',
          p: ['It depends on Days to count. The law of your state or the appointment letter may fix the divisor, so choose one and keep it for the whole year.'],
          table: {
            head: ['Days to count', 'One day at ₹18,600'],
            rows: [
              ['All days of the month, 31 days', '₹600'],
              ['Always 30', '₹620'],
              ['Always 26, without the weekly days off', '₹715.38'],
            ],
          },
          list: ['A half day is entered as 0.5 under Days without pay.', 'Overtime and bonus are printed as typed. They are not cut for unpaid days.'],
        },
        {
          h: 'PF and ESI in December 2026',
          table: {
            head: ['', 'PF', 'ESI'],
            rows: [
              ['From the employee', '12%', '0.75%'],
              ['From the employer', '12%, plus charges', '3.25%'],
              ['Pay limit a month', '₹25,000 (₹15,000 up to 16 September 2026)', '₹21,000, or ₹25,000 for persons with a disability'],
              ['Generally from', '20 employees', '10 employees'],
            ],
          },
          list: [
            'Above the PF limit the calculation stops at the limit: with a basic of ₹30,000 the share is ₹3,000, not ₹3,600. Employer and employee can agree on more. Type 0 as the limit for that.',
            'The labour codes count allowances as wages when they are more than half of the pay. With a basic of ₹8,000 in a pay of ₹18,000, PF would then be 12% of ₹9,000, which is ₹1,080 in place of ₹960. The choice Basic pay, at least half of the pay does this sum. Ask your accountant which base applies to you.',
            'If a raise takes someone above ₹21,000 in the middle of an ESI period (April to September, October to March), ESI normally goes on until the period ends. The slip maker looks only at the one month and would show none. Untick Work out ESI and type the amount.',
          ],
        },
        {
          h: 'Make the slip',
          steps: [
            'Choose the month. Press Sample: small business to see a filled slip first.',
            'Under Employee type name, post and unpaid days. For the bank account the last 4 digits are enough.',
            'Under Earnings for a full month enter the monthly amounts, not the reduced ones.',
            'Under PF and ESI tick Work out PF or Work out ESI if you pay them.',
            'Under Deductions add professional tax, TDS or an advance.',
            'Choose English, Hindi or both, and download the PDF. Next month keeps everything and changes the month.',
          ],
          tool: { slug: 'salary-slip-maker', label: 'Make a salary slip' },
        },
        {
          h: 'The whole staff in one go',
          p: [
            'Choose Several employees and paste rows from Excel. The first line needs the column names. Name and Basic are enough to start. HRA, Special, Days absent, Advance and TDS are understood too. A row called Total is skipped. You get one PDF for the printer, or a ZIP with a file for each person, so that nobody sees the pay of another. Up to 500 people fit in one table.',
          ],
        },
        {
          h: 'Do you have to give a slip?',
          p: [
            'Section 50 of the Code on Wages, 2019 asks employers to issue wage slips, on paper or electronically. There is an exception for someone who employs up to five people for domestic or farm work and can prove the payment. The state sets the form, so compare the fields of your slip with the form of your state. A cook or driver still gains from one, because a bank or landlord may ask for proof of income.',
          ],
        },
      ],
      faq: [
        { q: 'Why does the ESI of ₹130.20 become ₹131?', a: 'ESI is rounded up to the next whole rupee. PF is rounded to the nearest rupee. The employer share for Neha is worked out the same way: 3.25% of ₹17,360 is ₹564.20, so ₹565.' },
        { q: 'Should the employer share be on the slip?', a: 'It is not a deduction and does not change the net pay. Tick Show what the employer pays for PF and ESI if you want staff to see it.' },
        { q: 'How much is professional tax?', a: 'Each state decides, and some have none. Look at the slab of your state and type the amount under Deductions.' },
        { q: 'Which limit do I use for September 2026?', a: 'The PF limit changed on 17 September 2026, in the middle of the month. EPFO counts the days before and after separately, so let your accountant work out that month and type the PF by hand.' },
      ],
    },
    hi: {
      h1: 'छोटे बिज़नेस के लिए सैलरी स्लिप: छुट्टी की कटौती, PF और ESI, उदाहरण के साथ',
      title: 'सैलरी स्लिप कैसे बनाएँ: PF, ESI और छुट्टी की कटौती',
      description: 'सैलरी स्लिप का पूरा हिसाब: बिना वेतन के दिन, ₹25,000 तक 12% PF, ₹21,000 तक 0.75% ESI, हाथ में कितना, और पूरे स्टाफ़ की पर्ची एक साथ।',
      intro:
        'सैलरी स्लिप में पूरे महीने का वेतन, बिना वेतन के दिनों की कटौती, PF और ESI जैसी कटौतियाँ और हाथ में मिलने वाली रकम दिखती है। “सैलरी स्लिप मेकर” में महीने की रकम और बिना वेतन के दिन लिखें। PF और ESI तभी चालू करें जब आपका बिज़नेस उनके दायरे में हो। नीचे की दरें दिसंबर 2026 की हैं।',
      sections: [
        {
          h: 'एक पर्ची का पूरा हिसाब',
          p: ['नेहा का वेतन ₹18,600 महीना है। नवंबर 2026 में 30 दिन थे और उसने 2 दिन बिना वेतन की छुट्टी ली। इसलिए हर रकम 28 से गुणा और 30 से भाग होती है।'],
          table: {
            head: ['मद', 'पूरा महीना', 'पर्ची पर'],
            rows: [
              ['मूल वेतन (बेसिक)', '₹12,000', '₹11,200'],
              ['मकान किराया भत्ता (HRA)', '₹4,000', '₹3,733'],
              ['विशेष भत्ता', '₹2,600', '₹2,427'],
              ['कुल कमाई', '₹18,600', '₹17,360'],
              ['PF, ₹11,200 का 12%', '', '− ₹1,344'],
              ['ESI, ₹17,360 का 0.75%, ऊपर के रुपये तक', '', '− ₹131'],
              ['हाथ में', '', '₹15,885'],
            ],
          },
        },
        {
          h: 'एक दिन की छुट्टी पर कितना कटेगा',
          p: ['यह “कितने दिन गिनें” पर है। भाग किससे देना है, यह राज्य के नियम या नियुक्ति पत्र में लिखा हो सकता है। एक तरीका चुनें और साल भर वही रखें।'],
          table: {
            head: ['कितने दिन गिनें', '₹18,600 पर एक दिन'],
            rows: [
              ['महीने के सारे दिन, 31 दिन', '₹600'],
              ['हमेशा 30', '₹620'],
              ['हमेशा 26, साप्ताहिक छुट्टी छोड़कर', '₹715.38'],
            ],
          },
          list: ['आधे दिन के लिए “बिना वेतन के दिन” में 0.5 लिखें।', 'ओवरटाइम और बोनस जितना लिखेंगे उतना ही छपेगा, छुट्टी से वह नहीं घटता।'],
        },
        {
          h: 'दिसंबर 2026 में PF और ESI',
          table: {
            head: ['', 'PF', 'ESI'],
            rows: [
              ['कर्मचारी से', '12%', '0.75%'],
              ['नियोक्ता से', '12%, और ऊपर से शुल्क', '3.25%'],
              ['महीने की वेतन सीमा', '₹25,000 (16 सितंबर 2026 तक ₹15,000)', '₹21,000, दिव्यांग कर्मचारी के लिए ₹25,000'],
              ['आम तौर पर कब से', '20 कर्मचारी', '10 कर्मचारी'],
            ],
          },
          list: [
            'वेतन PF की सीमा से ऊपर हो तो हिसाब सीमा पर रुक जाता है: ₹30,000 बेसिक पर हिस्सा ₹3,000 है, ₹3,600 नहीं। दोनों राज़ी हों तो ज़्यादा भी काट सकते हैं, तब सीमा में 0 लिखें।',
            'नए लेबर कोड में भत्ते कुल वेतन के आधे से ज़्यादा हों तो बढ़ा हुआ हिस्सा भी वेतन गिना जाता है। ₹18,000 में बेसिक सिर्फ़ ₹8,000 हो तो PF ₹9,000 के 12% पर लगेगा, यानी ₹960 की जगह ₹1,080। “मूल वेतन, पर कम से कम आधा वेतन” चुनने पर यही हिसाब होता है। आप पर कौन सा लागू है, अकाउंटेंट से पूछें।',
            'ESI की अवधि (अप्रैल से सितंबर, अक्टूबर से मार्च) के बीच वेतन बढ़कर ₹21,000 से ऊपर चला जाए तो ESI आम तौर पर अवधि पूरी होने तक चलता है। टूल सिर्फ़ उसी महीने को देखता है और ESI नहीं काटेगा। तब “ESI अपने आप निकालें” हटाकर रकम ख़ुद लिखें।',
          ],
        },
        {
          h: 'पर्ची बनाएँ',
          steps: [
            'महीना चुनें। पहले भरी हुई पर्ची देखनी हो तो “नमूना: छोटा बिज़नेस” दबाएँ।',
            '“कर्मचारी” में नाम, पद और बिना वेतन के दिन लिखें। बैंक खाते के आख़िरी 4 अंक काफ़ी हैं।',
            '“पूरे महीने की कमाई” में पूरी रकम लिखें, काटी हुई नहीं।',
            'PF या ESI देते हैं तो “PF अपने आप निकालें” या “ESI अपने आप निकालें” पर निशान लगाएँ।',
            '“कटौती” में प्रोफ़ेशनल टैक्स, TDS या एडवांस जोड़ें।',
            'पर्ची हिंदी, अंग्रेज़ी या दोनों में चुनें और PDF डाउनलोड करें। “अगला महीना” दबाने पर सब वैसा ही रहता है, सिर्फ़ महीना बदलता है।',
          ],
          tool: { slug: 'salary-slip-maker', label: 'सैलरी स्लिप बनाएँ' },
        },
        {
          h: 'पूरे स्टाफ़ की पर्ची एक साथ',
          p: [
            '“कई कर्मचारी” चुनें और Excel से लाइनें पेस्ट करें। पहली लाइन में कॉलम के नाम हों। शुरू करने को Name और Basic काफ़ी हैं, HRA, Special, Days absent, Advance और TDS भी समझे जाते हैं। “Total” वाली लाइन छोड़ दी जाती है। प्रिंट के लिए एक PDF मिलती है, या ZIP में हर व्यक्ति की अलग फ़ाइल, ताकि एक का वेतन दूसरा न देखे। एक टेबल में 500 लोग तक आते हैं।',
          ],
        },
        {
          h: 'क्या सैलरी स्लिप देना ज़रूरी है?',
          p: [
            'वेतन संहिता, 2019 की धारा 50 नियोक्ता से वेतन पर्ची देने को कहती है, काग़ज़ पर या ऑनलाइन। घर या खेती के काम में पाँच तक लोग रखने वालों को छूट है, बशर्ते वे भुगतान का सबूत दे सकें। पर्ची का फ़ॉर्म राज्य तय करता है, इसलिए अपनी पर्ची के खाने राज्य के फ़ॉर्म से मिला लें। रसोइए या ड्राइवर के लिए भी पर्ची काम की है, क्योंकि बैंक या मकान मालिक आमदनी का सबूत माँग सकता है।',
          ],
        },
      ],
      faq: [
        { q: 'ESI ₹130.20 की जगह ₹131 क्यों कटा?', a: 'ESI अगले पूरे रुपये तक बढ़ाया जाता है, PF सबसे पास वाले रुपये तक। नियोक्ता का हिस्सा भी ऐसे ही बनता है: ₹17,360 का 3.25% हुआ ₹564.20, यानी ₹565।' },
        { q: 'क्या नियोक्ता का हिस्सा पर्ची पर दिखाना चाहिए?', a: 'वह कटौती नहीं है और हाथ की रकम उससे नहीं बदलती। स्टाफ़ को दिखाना चाहें तो “नियोक्ता PF और ESI में कितना देता है, यह दिखाएँ” पर निशान लगाएँ।' },
        { q: 'प्रोफ़ेशनल टैक्स कितना लगता है?', a: 'यह हर राज्य ख़ुद तय करता है और कुछ राज्यों में है ही नहीं। अपने राज्य का स्लैब देखकर रकम “कटौती” में लिखें।' },
        { q: 'सितंबर 2026 की पर्ची में कौन सी सीमा लें?', a: 'PF की सीमा 17 सितंबर 2026 को, यानी महीने के बीच बदली। EPFO पहले और बाद के दिनों को अलग गिनता है। उस महीने का PF अकाउंटेंट से निकलवाकर हाथ से लिख दें।' },
      ],
    },
  },
} satisfies Guide;
