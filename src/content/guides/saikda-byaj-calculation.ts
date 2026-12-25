import type { Guide } from './types';

export default {
  slug: 'saikda-byaj-calculation',
  updated: '2026-12-26',
  tools: ['byaj-calculator', 'simple-interest'],
  text: {
    en: {
      h1: '2 rupaye saikda byaj: what it means and how to work it out',
      title: '2 Rupaye Saikda Byaj: Meaning, Percent, Examples',
      description: 'What 2 rupaye saikda means in percent, how to count interest for months and days by hand, and what part payments and compound interest change.',
      intro:
        '2 rupaye saikda means 2 rupees of interest every month on each 100 rupees. That is 2% a month or 24% a year. On ₹50,000 it comes to ₹1,000 a month. To count it, divide the amount by 100, multiply by the rate, then by the number of months.',
      sections: [
        {
          h: 'Saikda rate in percent, and what ₹10,000 costs',
          table: {
            head: ['Rate said', 'A month', 'A year', 'Interest on ₹10,000 in a month', 'In a year'],
            rows: [
              ['50 paise saikda', '0.5%', '6%', '₹50', '₹600'],
              ['1 rupaya', '1%', '12%', '₹100', '₹1,200'],
              ['Dedh (1.5) rupaya', '1.5%', '18%', '₹150', '₹1,800'],
              ['2 rupaye', '2%', '24%', '₹200', '₹2,400'],
              ['Dhai (2.5) rupaye', '2.5%', '30%', '₹250', '₹3,000'],
              ['3 rupaye', '3%', '36%', '₹300', '₹3,600'],
              ['5 rupaye', '5%', '60%', '₹500', '₹6,000'],
            ],
          },
          p: ['A bank says its rate for the year, a private lender mostly for the month. "2 percent" from a neighbour is therefore not cheaper than 12% from a bank. It is twice as much. Ask "a month or a year?" before you agree.'],
        },
        {
          h: 'Count it by hand, from date to date',
          p: ['Ramesh takes ₹50,000 at 2 rupaye saikda on 10 January 2026 and wants to settle on 25 December 2026.'],
          steps: [
            'Whole months: 10 January to 10 December is 11 months.',
            'Days left: 10 to 25 December is 15 days, which is 15 thirtieths or half a month. Together 11.5 months.',
            'Interest for one month: 50,000 ÷ 100 × 2 = ₹1,000.',
            'Interest in all: 1,000 × 11.5 = ₹11,500. To pay: ₹61,500.',
          ],
          tool: { slug: 'byaj-calculator', label: 'Count your own dates' },
        },
        {
          h: 'When money is paid back in between',
          p: [
            'Say Ramesh pays ₹15,000 on 10 June. By then 5 months of interest are due, ₹5,000. That is taken first, and the other ₹10,000 brings the amount down to ₹40,000. From 10 June the interest is ₹800 a month, so the remaining 6 months and 15 days cost ₹5,200. On 25 December he owes ₹45,200.',
            'Some lenders keep counting on the full ₹50,000 until the last day and take off the ₹15,000 only at the end. Then he would owe ₹46,500, which is ₹1,300 more. Agree on the way of counting when the money is given.',
          ],
        },
        {
          h: 'Mool byaj or chakravriddhi: three years on ₹1,00,000',
          p: ['The rate is 2 rupaye saikda in every row. Only the moment at which unpaid interest joins the amount differs.'],
          table: {
            head: ['Unpaid interest is added', 'Interest after 3 years'],
            rows: [
              ['Never (simple, mool byaj)', '₹72,000'],
              ['Every year', '₹90,662'],
              ['Every 6 months', '₹97,382'],
              ['Every month', '₹1,03,989'],
            ],
          },
        },
        {
          h: 'Set up the Byaj Calculator for your case',
          list: [
            'Type the rate and leave rupees saikda beside it. Choose % a year if you were told a yearly rate.',
            'Simple is mool byaj. Compound asks how often unpaid interest is added.',
            'How to count time: 30-day months is the hand method above. Real days counts 349 days for Ramesh and gives ₹11,473.97 in place of ₹11,500.',
            'Add a payment takes money paid back and also more money given later, each with its date.',
            'The slip can be sent on WhatsApp or saved as a PDF with a line for both signatures.',
          ],
        },
        {
          h: 'What to write down when money changes hands',
          p: [
            'Both names, the amount in figures and words, the date, the rate with the words "a month" or "a year", simple or compound, and how part payments are counted. Both sign, and each keeps a copy. For a loan of ₹20,000 or more use a bank transfer or an account payee cheque: income-tax law does not allow taking such a loan in cash, apart from a few exceptions. People who lend money as a business need a licence in many states, and several states limit the rate.',
          ],
        },
      ],
      faq: [
        { q: 'How much is 1 lakh at 2 rupaye saikda for one year?', a: '₹2,000 a month, so ₹24,000 for 12 months of simple interest. With the ₹1,00,000 itself that makes ₹1,24,000.' },
        { q: 'Is 1 rupaya saikda the same as a 12% bank loan?', a: 'Yes on paper, if interest is counted on what is still owed. A bank EMI lowers the loan every month. If a lender takes instalments but counts interest on the first amount to the end, the real cost is clearly higher than 12%.' },
        { q: 'Does part of a month count as a whole month?', a: 'That is a matter of agreement. The calculator counts single days. Some lenders charge the full month once it has begun, which for Ramesh would mean 12 months and ₹12,000.' },
      ],
    },
    hi: {
      h1: '2 रुपये सैकड़ा ब्याज का मतलब और हिसाब लगाने का तरीका',
      title: '2 रुपये सैकड़ा ब्याज कितना प्रतिशत है, पूरा हिसाब',
      description: '2 रुपये सैकड़ा यानी कितने प्रतिशत, महीनों और दिनों का ब्याज हाथ से कैसे निकालें, और बीच में पैसे देने या चक्रवृद्धि से क्या बदलता है।',
      intro:
        '2 रुपये सैकड़ा यानी हर 100 रुपये पर महीने के 2 रुपये ब्याज। यह महीने का 2% और साल का 24% हुआ। ₹50,000 पर महीने के ₹1,000 बनते हैं। हिसाब सीधा है: रकम को 100 से भाग दें, दर से गुणा करें, फिर महीनों की गिनती से गुणा करें।',
      sections: [
        {
          h: 'सैकड़ा दर कितने प्रतिशत है और ₹10,000 पर कितना ब्याज',
          table: {
            head: ['बोली गई दर', 'महीने का', 'साल का', '₹10,000 पर एक महीने का ब्याज', 'एक साल का'],
            rows: [
              ['50 पैसे सैकड़ा', '0.5%', '6%', '₹50', '₹600'],
              ['1 रुपया', '1%', '12%', '₹100', '₹1,200'],
              ['डेढ़ रुपया', '1.5%', '18%', '₹150', '₹1,800'],
              ['2 रुपये', '2%', '24%', '₹200', '₹2,400'],
              ['ढाई रुपये', '2.5%', '30%', '₹250', '₹3,000'],
              ['3 रुपये', '3%', '36%', '₹300', '₹3,600'],
              ['5 रुपये', '5%', '60%', '₹500', '₹6,000'],
            ],
          },
          p: ['बैंक साल की दर बताता है, साहूकार ज़्यादातर महीने की। इसलिए पड़ोसी का “2 परसेंट” बैंक के 12% से सस्ता नहीं, दोगुना है। हाँ कहने से पहले पूछ लें: महीने का या साल का?'],
        },
        {
          h: 'तारीख से तारीख तक हाथ से हिसाब',
          p: ['रमेश ने 10 जनवरी 2026 को ₹50,000 लिए, 2 रुपये सैकड़ा पर। 25 दिसंबर 2026 को पूरा चुकाना है।'],
          steps: [
            'पूरे महीने: 10 जनवरी से 10 दिसंबर तक 11 महीने।',
            'बचे दिन: 10 से 25 दिसंबर तक 15 दिन, यानी आधा महीना। कुल साढ़े 11 महीने।',
            'एक महीने का ब्याज: 50,000 ÷ 100 × 2 = ₹1,000।',
            'कुल ब्याज: 1,000 × 11.5 = ₹11,500। देने हैं ₹61,500।',
          ],
          tool: { slug: 'byaj-calculator', label: 'अपनी तारीखों का हिसाब करें' },
        },
        {
          h: 'बीच में पैसे लौटाए हों तो',
          p: [
            'मान लें रमेश ने 10 जून को ₹15,000 दे दिए। तब तक 5 महीने का ब्याज ₹5,000 हो चुका था। पहले वह कटेगा, बचे ₹10,000 से मूलधन घटकर ₹40,000 रह जाएगा। 10 जून से ब्याज ₹800 महीना लगेगा, तो बाकी 6 महीने 15 दिन के ₹5,200 हुए। 25 दिसंबर को देने होंगे ₹45,200।',
            'कुछ लोग आख़िरी दिन तक पूरे ₹50,000 पर ब्याज गिनते हैं और ₹15,000 अंत में घटाते हैं। तब ₹46,500 बनते हैं, यानी ₹1,300 ज़्यादा। कौन सा तरीका चलेगा, यह पैसे देते समय ही तय कर लें।',
          ],
        },
        {
          h: 'मूल ब्याज या चक्रवृद्धि: ₹1,00,000 पर तीन साल में',
          p: ['हर लाइन में दर वही 2 रुपये सैकड़ा है। फ़र्क बस इतना है कि बाकी ब्याज मूलधन में कब जुड़ता है।'],
          table: {
            head: ['बाकी ब्याज कब जुड़ता है', '3 साल का ब्याज'],
            rows: [
              ['कभी नहीं (साधारण, मूल ब्याज)', '₹72,000'],
              ['हर साल', '₹90,662'],
              ['हर 6 महीने', '₹97,382'],
              ['हर महीने', '₹1,03,989'],
            ],
          },
        },
        {
          h: 'ब्याज कैलकुलेटर में अपना हिसाब भरें',
          list: [
            'दर लिखें और साथ में “रुपये सैकड़ा” रहने दें। साल की दर बताई गई हो तो “% सालाना” चुनें।',
            '“साधारण” यानी मूल ब्याज। “चक्रवृद्धि” चुनने पर पूछा जाता है कि बाकी ब्याज कब जुड़े।',
            '“समय कैसे गिनें” में “30 दिन के महीने” ऊपर वाला हाथ का तरीका है। “असली दिन” रमेश के 349 दिन गिनता है और ₹11,500 की जगह ₹11,473.97 देता है।',
            '“भुगतान जोड़ें” में लौटाए हुए पैसे भी आते हैं और बाद में दिए गए और पैसे भी, हर एक अपनी तारीख के साथ।',
            'पर्ची WhatsApp पर भेज सकते हैं या PDF में सेव कर सकते हैं, नीचे दोनों के हस्ताक्षर की जगह होती है।',
          ],
        },
        {
          h: 'पैसे देते-लेते समय क्या लिख लें',
          p: [
            'दोनों के नाम, रकम अंकों और शब्दों में, तारीख, दर के साथ “महीना” या “साल”, साधारण या चक्रवृद्धि, और बीच के भुगतान कैसे गिने जाएँगे। दोनों साइन करें और एक-एक कॉपी रखें। ₹20,000 या उससे ज़्यादा का उधार बैंक ट्रांसफ़र या अकाउंट पेयी चेक से लें, क्योंकि आयकर कानून कुछ छूट को छोड़कर इतना उधार नकद लेने की इजाज़त नहीं देता। जो लोग ब्याज पर पैसे देने का धंधा करते हैं, उन्हें कई राज्यों में लाइसेंस चाहिए और कई राज्यों ने दर की सीमा भी तय की है।',
          ],
        },
      ],
      faq: [
        { q: '1 लाख पर 2 रुपये सैकड़ा से साल का कितना ब्याज हुआ?', a: 'महीने के ₹2,000, यानी 12 महीने का साधारण ब्याज ₹24,000। मूलधन मिलाकर ₹1,24,000।' },
        { q: 'क्या 1 रुपया सैकड़ा और बैंक का 12% लोन बराबर हैं?', a: 'हाँ, अगर ब्याज बची हुई रकम पर गिना जाए। बैंक की EMI में लोन हर महीने घटता है। कोई किस्तें भी ले और आख़िर तक पहली रकम पर ब्याज भी गिने, तो असली ख़र्च 12% से काफ़ी ज़्यादा पड़ता है।' },
        { q: 'महीना अधूरा हो तो क्या पूरे महीने का ब्याज लगेगा?', a: 'यह आपसी बात पर है। कैलकुलेटर एक-एक दिन गिनता है। कुछ लोग महीना शुरू होते ही पूरे महीने का ब्याज लेते हैं, रमेश के मामले में तब 12 महीने और ₹12,000 बनेंगे।' },
      ],
    },
  },
} satisfies Guide;
