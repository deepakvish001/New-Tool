import type { ToolText } from '../../types';

/*
 * The note under the result is one string assembled from parts: the sum, how far the target is,
 * where the marking scheme comes from and a closing line. Every mix is spelled out here.
 */
const SUM: [string, string][] = [
  ['Score = # × # − # × #. ', 'स्कोर = # × # − # × #। '],
  ['Score = # × # − # × # + #. ', 'स्कोर = # × # − # × # + #। '],
  ['Score = # × # − # × # − #. ', 'स्कोर = # × # − # × # − #। '],
];
const TARGET: [string, string][] = [
  ['', ''],
  ['You are # marks above the target.', 'आप टारगेट से # अंक ऊपर हैं।'],
  // Exactly on the target the tool prints "-0".
  ['You are -# marks above the target.', 'आप टारगेट से # अंक ऊपर हैं।'],
  ['You need # more correct answer from the # questions left to reach #.', 'अभी # और सही जवाब चाहिए। बचे हुए # सवालों में से इतने सही हो जाएँ, तो # अंक पूरे हो जाएँगे।'],
  ['You need # more correct answers from the # questions left to reach #.', 'अभी # और सही जवाब चाहिए। बचे हुए # सवालों में से इतने सही हो जाएँ, तो # अंक पूरे हो जाएँगे।'],
  [
    'The target is # marks away, more than the # questions left can add without fixing wrong answers.',
    'टारगेट अभी # अंक दूर है। बचे हुए # सवालों से इतने अंक नहीं मिल सकते, जब तक गलत जवाब ठीक न हों।',
  ],
];
const SCHEME: [string, string][] = [
  ['', ''],
  ['SSC # exam guides, not confirmed against the notice', 'SSC # की एग्ज़ाम गाइड, नोटिस से पुष्टि नहीं हुई है'],
  ['the long-standing UPSC pattern, not confirmed against a # notice', 'UPSC का सालों से चला आ रहा पैटर्न, # के नोटिस से पुष्टि नहीं हुई है'],
  ['the NEET (UG) # bulletin, confirmed', 'NEET (UG) # का बुलेटिन, पुष्टि हो चुकी है'],
  ['the JEE (Main) # bulletin, confirmed', 'JEE (Main) # का बुलेटिन, पुष्टि हो चुकी है'],
  [
    'the IBPS Clerk # notification, confirmed; SBI PO is from guides. IBPS PO # gives sections different marks per question, so use a custom scheme for each section',
    'IBPS Clerk # का नोटिफ़िकेशन, पुष्टि हो चुकी है; SBI PO की जानकारी गाइड से है। IBPS PO # में हर सेक्शन में एक सवाल के अंक अलग हैं, इसलिए हर सेक्शन के लिए अपनी स्कीम भरें',
  ],
  ['the RRB NTPC (CEN #/#) notification, confirmed', 'RRB NTPC (CEN #/#) का नोटिफ़िकेशन, पुष्टि हो चुकी है'],
  ['the CUET (UG) # bulletin, confirmed', 'CUET (UG) # का बुलेटिन, पुष्टि हो चुकी है'],
  ['the UGC NET December # bulletin, confirmed', 'UGC NET दिसंबर # का बुलेटिन, पुष्टि हो चुकी है'],
  ['the CTET September # bulletin, confirmed', 'CTET सितंबर # का बुलेटिन, पुष्टि हो चुकी है'],
];
const notes = Object.fromEntries(
  SUM.flatMap(([se, sh]) =>
    TARGET.flatMap(([te, th]) =>
      SCHEME.map(([be, bh]) => [
        `${se}${te} ${be && `Scheme from ${be}. `}This is a raw score; exams held in several shifts may normalise it.`,
        `${sh}${th} ${bh && `मार्किंग स्कीम का आधार: ${bh}। `}यह रॉ (raw) स्कोर है; जो परीक्षाएँ कई शिफ़्ट में होती हैं, उनमें इसे नॉर्मलाइज़ किया जा सकता है।`,
      ]),
    ),
  ),
);

export default {
  name: 'एग्ज़ाम मार्क्स कैलकुलेटर (नेगेटिव मार्किंग)',
  description: 'सही और गलत जवाबों से अपना स्कोर निकालें, नेगेटिव मार्किंग के साथ। SSC, UPSC, NEET, JEE और दूसरी परीक्षाओं के लिए।',
  steps: [
    'अपना एग्ज़ाम चुनें या अपनी मार्किंग स्कीम खुद भरें।',
    'आंसर-की से मिलाकर सही और गलत जवाबों की गिनती भरें।',
    'टारगेट अंक भरें, इससे पता चलेगा कि कितने और सही जवाब चाहिए।',
    'देखें कि एक्यूरेसी कम या ज़्यादा होने पर स्कोर कितना बनता।',
  ],
  about:
    'आंसर-की से जवाब मिलाने के बाद सही और गलत की गिनती भरें। आपको अपना रॉ (raw) स्कोर, एक्यूरेसी और गलत जवाबों से कटे हुए अंक दिख जाएँगे। ब्रेक-ईवन एक्यूरेसी बताती है कि तुक्का लगाने से पहले आपको कितना भरोसा होना चाहिए।',
  faq: [
    {
      q: 'तुक्का लगाना कब फ़ायदेमंद है?',
      a: 'जब आपके सही होने की संभावना ब्रेक-ईवन एक्यूरेसी से ज़्यादा हो। 1/4 नेगेटिव मार्किंग में यह 20% है, इसलिए चार विकल्प हों तो बिना सोचे लगाया तुक्का भी औसतन शून्य से थोड़ा ऊपर रहता है। 1/3 नेगेटिव में यह 25% है, यानी न फ़ायदा न नुकसान।',
    },
    {
      q: 'क्या मेरे मार्क्स कहीं सेव होते हैं या भेजे जाते हैं?',
      a: 'नहीं। हिसाब आपके ब्राउज़र में ही होता है। आपके भरे हुए नंबर किसी सर्वर पर नहीं जाते।',
    },
  ],
  keywords: [
    'negative marking calculator', 'marks kaise nikale', 'exam score calculator', 'answer key se marks nikalna', 'ssc cgl marks calculator', 'neet marks calculator', 'jee main marks calculator', '1/3 negative marking', '0.25 negative marking', 'number kaise jode',
    'नेगेटिव मार्किंग कैलकुलेटर', 'मार्क्स कैलकुलेटर', 'आंसर की से नंबर निकालना',
  ],
  ui: {
    'Marking scheme': 'मार्किंग स्कीम',
    'SSC CGL / CHSL Tier # (+#, −#)': 'SSC CGL / CHSL टियर # (+#, −#)',
    'UPSC Prelims GS Paper # (+#, −#)': 'UPSC प्रीलिम्स GS पेपर # (+#, −#)',
    'UPSC Prelims CSAT (+#, −#)': 'UPSC प्रीलिम्स CSAT (+#, −#)',
    'JEE Main Paper # (+#, −#)': 'JEE Main पेपर # (+#, −#)',
    'IBPS Clerk / SBI PO Prelims (+#, −#)': 'IBPS Clerk / SBI PO प्रीलिम्स (+#, −#)',
    'CUET UG (one subject) (+#, −#)': 'CUET UG (एक विषय) (+#, −#)',
    'NDA Mathematics (+#, −#)': 'NDA मैथ्स (+#, −#)',
    'NDA General Ability (+#, −#)': 'NDA जनरल एबिलिटी (+#, −#)',
    'UGC NET (both papers) (+#, no negative)': 'UGC NET (दोनों पेपर) (+#, नेगेटिव नहीं)',
    'CTET (one paper) (+#, no negative)': 'CTET (एक पेपर) (+#, नेगेटिव नहीं)',
    'Custom scheme': 'अपनी स्कीम भरें',
    'Total questions': 'कुल सवाल',
    'Marks per correct': 'एक सही जवाब के अंक',
    'Negative marking': 'नेगेटिव मार्किंग',
    None: 'नहीं है',
    '#/# of the marks': 'सवाल के अंकों का #/#',
    'Full marks': 'सवाल के पूरे अंक',
    'Fixed marks': 'तय अंक',
    'Marks cut per wrong answer': 'एक गलत जवाब पर कटने वाले अंक',
    'Correct answers': 'सही जवाब',
    'Wrong answers': 'गलत जवाब',
    'Bonus or dropped-question marks': 'बोनस या हटाए गए सवालों के अंक',
    'Target marks (cut-off)': 'टारगेट अंक (कट-ऑफ़)',
    'Your score': 'आपका स्कोर',
    Percentage: 'प्रतिशत',
    Accuracy: 'एक्यूरेसी',
    'Correct out of attempted': 'किए गए सवालों में से कितने सही',
    'No attempts': 'कोई सवाल नहीं किया',
    Attempted: 'कितने सवाल किए',
    '# of #': '# / #',
    '# left blank': '# खाली छोड़े',
    'Marks lost to wrong answers': 'गलत जवाबों से कटे अंक',
    'Break-even accuracy': 'ब्रेक-ईवन एक्यूरेसी',
    'Below this, guessing costs marks': 'इससे कम हो तो तुक्का लगाने से अंक घटते हैं',
    ...notes,
    'Your score at other accuracy levels (# attempted)': 'दूसरी एक्यूरेसी पर आपका स्कोर (# सवाल किए)',
    Correct: 'सही',
    Wrong: 'गलत',
    Score: 'स्कोर',
    Percent: 'प्रतिशत',
    'Enter the total number of questions as a whole number.': 'कुल सवालों की गिनती पूरे नंबर में भरें।',
    'Enter the marks for a correct answer.': 'एक सही जवाब के अंक भरें।',
    'Enter the marks cut for a wrong answer, or choose None.': 'गलत जवाब पर कटने वाले अंक भरें, या “नहीं है” चुनें।',
    'Enter correct and wrong answers as whole numbers.': 'सही और गलत जवाब पूरे नंबर में भरें।',
    'Correct and wrong answers add up to #, but the paper has only # questions.': 'सही और गलत जवाब मिलाकर # हो रहे हैं, जबकि पेपर में सिर्फ़ # सवाल हैं।',
  },
} satisfies ToolText;
