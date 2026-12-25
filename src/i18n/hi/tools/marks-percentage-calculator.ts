import type { ToolText } from '../../types';

// The sample subjects appear inside results and messages, so each gets its own lines.
const SUBJECTS = {
  English: 'अंग्रेज़ी',
  Maths: 'गणित',
  Science: 'विज्ञान',
  'Social Science': 'सामाजिक विज्ञान',
  Hindi: 'हिंदी',
  'Subject #': 'विषय #',
};
const subjectLines = Object.fromEntries(
  Object.entries(SUBJECTS).flatMap(([en, hi]) => [
    [en, hi],
    [`${en} (not counted)`, `${hi} (गिना नहीं गया)`],
    [`Below pass: ${en}`, `पास मार्क्स से कम: ${hi}`],
    [`Check the marks for ${en}.`, `${hi} के नंबर जाँच लें।`],
    [`${en}: marks are higher than the maximum.`, `${hi}: नंबर कुल नंबरों से ज़्यादा हैं।`],
  ]),
);
// Several failed subjects are listed in one line, in the order of the sample table.
const NAMES = Object.entries(SUBJECTS).slice(0, 5);
for (let bits = 1; bits < 32; bits++) {
  const some = NAMES.filter((_, i) => bits & (1 << i));
  subjectLines[`Below pass: ${some.map(([en]) => en).join(', ')}`] = `पास मार्क्स से कम: ${some.map(([, hi]) => hi).join(', ')}`;
}

export default {
  name: 'मार्क्स परसेंटेज कैलकुलेटर',
  description: 'हर विषय के नंबर भरें और कुल नंबर, प्रतिशत, डिवीज़न और पास-फ़ेल तुरंत देखें।',
  steps: [
    'हर विषय का नाम, आपके नंबर और वह विषय कितने नंबर का था, यह भरें।',
    'पास होने का प्रतिशत लिखें। सिर्फ़ सबसे अच्छे विषय गिनने हों, तो उनकी गिनती भी लिखें, जैसे 5।',
    'कुल नंबर, प्रतिशत, डिवीज़न और हर विषय का नतीजा देखें।',
  ],
  about:
    'हर विषय के कुल नंबर अलग हो सकते हैं, जैसे थ्योरी के 100 और प्रैक्टिकल के 50। भारत के कई कॉलेज बेस्ट फ़ाइव का प्रतिशत माँगते हैं। उसके लिए "सबसे अच्छे कितने विषय गिनने हैं" में 5 लिखें।',
  faq: [
    {
      q: 'प्रतिशत कैसे निकाला जाता है?',
      a: 'आपके सारे नंबर जोड़कर उन्हें सभी विषयों के कुल नंबरों के जोड़ से भाग देते हैं और फिर 100 से गुणा करते हैं। यह हर विषय के प्रतिशत का औसत नहीं है। विषयों के कुल नंबर अलग-अलग हों तो दोनों का जवाब अलग आता है।',
    },
    {
      q: 'क्या मेरे नंबर कहीं सेव होते हैं?',
      a: 'नहीं। सारा हिसाब आपके डिवाइस पर ही होता है। आपके नंबर कहीं भेजे नहीं जाते।',
    },
  ],
  keywords: [
    'प्रतिशत कैसे निकालें',
    'मार्क्स का परसेंटेज',
    'नंबर से प्रतिशत निकालना',
    'रिजल्ट परसेंटेज',
    'marks ka percentage kaise nikale',
    'percentage kaise nikalte hai',
    '10th ka percentage',
    '12th ka percentage kaise nikale',
    'best of five percentage',
    'number se percentage nikalna',
  ],
  ui: {
    ...subjectLines,
    Marks: 'नंबर',
    Subject: 'विषय',
    'Out of': 'कितने में से',
    'Add subject': 'विषय जोड़ें',
    'Pass mark per subject (%)': 'हर विषय में पास होने के लिए (%)',
    'Best of how many subjects': 'सबसे अच्छे कितने विषय गिनने हैं',
    'Leave empty to count every subject.': 'सभी विषय गिनने हों तो खाली छोड़ दें।',
    All: 'सभी',
    Percentage: 'प्रतिशत',
    'Division (common scale)': 'डिवीज़न (आम स्केल)',
    Distinction: 'डिस्टिंक्शन',
    'First division': 'फ़र्स्ट डिवीज़न',
    'Second division': 'सेकंड डिवीज़न',
    'Third division': 'थर्ड डिवीज़न',
    'Below pass': 'पास मार्क्स से कम',
    'Subjects passed': 'कितने विषयों में पास',
    'All passed': 'सभी में पास',
    'By subject': 'विषय के हिसाब से',
    'Percentage = total marks ÷ total maximum marks × #. Divisions: # distinction, # first, # second, # third. Boards differ, so check yours.':
      'प्रतिशत = आपके कुल नंबर ÷ सभी विषयों के कुल नंबर × #। डिवीज़न: # पर डिस्टिंक्शन, # पर फ़र्स्ट, # पर सेकंड, # पर थर्ड। हर बोर्ड का नियम अलग हो सकता है, इसलिए अपने बोर्ड का नियम देख लें।',
    'Enter marks for at least one subject.': 'कम से कम एक विषय के नंबर भरें।',
    'Subject, row #': 'विषय, लाइन #',
    'Marks, row #': 'नंबर, लाइन #',
    'Out of, row #': 'कितने में से, लाइन #',
    'Remove row': 'लाइन हटाएँ',
  },
} satisfies ToolText;
