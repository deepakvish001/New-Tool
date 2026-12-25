import type { ToolText } from '../../types';

export default {
  name: 'CGPA से प्रतिशत कन्वर्टर',
  description: 'CGPA को प्रतिशत में बदलें (CBSE × 9.5 या अपना फ़ॉर्मूला) और प्रतिशत से वापस CGPA निकालें।',
  steps: [
    'चुनें कि CGPA से प्रतिशत निकालना है या प्रतिशत से CGPA।',
    'अपने बोर्ड या यूनिवर्सिटी का फ़ॉर्मूला चुनें, या अपना फ़ॉर्मूला भरें।',
    'CGPA या प्रतिशत लिखें, नतीजा तुरंत दिख जाएगा।',
  ],
  about:
    'यह टूल CGPA को प्रतिशत में और प्रतिशत को CGPA में बदलता है। इसमें CBSE, 10-पॉइंट, VTU, मुंबई यूनिवर्सिटी और 4.0 स्केल के फ़ॉर्मूले पहले से हैं। आपकी यूनिवर्सिटी का फ़ॉर्मूला अलग हो तो उसे खुद भर सकते हैं। CGPA से प्रतिशत निकालते समय नीचे एक छोटी टेबल भी मिलती है, जिसमें अलग-अलग CGPA का प्रतिशत दिखता है।',
  faq: [
    {
      q: 'CBSE में CGPA को 9.5 से गुणा क्यों करते हैं?',
      a: 'क्योंकि सबसे ज़्यादा नंबर लाने वाले 10% छात्रों का औसत 9.5 था। जैसे 8.6 CGPA का मतलब 8.6 × 9.5 = 81.7% हुआ।',
    },
    {
      q: 'मुझे कौन सा फ़ॉर्मूला चुनना चाहिए?',
      a: 'हमेशा वही फ़ॉर्मूला लें जो आपके बोर्ड या यूनिवर्सिटी ने जारी किया है। वह लिस्ट में न हो तो "अपना फ़ॉर्मूला" चुनकर उसकी वैल्यू भरें।',
    },
    {
      q: 'क्या मेरे नंबर कहीं भेजे जाते हैं?',
      a: 'नहीं। हिसाब आपके ब्राउज़र में ही होता है और आप जो भरते हैं, वह आपके डिवाइस पर ही रहता है।',
    },
  ],
  keywords: [
    'सीजीपीए से प्रतिशत',
    'CGPA को परसेंटेज में बदलें',
    'सीजीपीए कैसे निकालें',
    'cgpa se percentage kaise nikale',
    'cgpa ko percentage me badle',
    'percentage se cgpa',
    'cbse cgpa percentage',
    'cgpa 9.5 formula',
    'cgpa kya hota hai',
  ],
  ui: {
    'CGPA → %': 'CGPA → %',
    '% → CGPA': '% → CGPA',
    Formula: 'फ़ॉर्मूला',
    'CBSE: % = CGPA × #': 'CBSE: % = CGPA × #',
    '#-point (e.g. Anna Univ.): % = CGPA × #': '#-पॉइंट (जैसे अन्ना यूनि.): % = CGPA × #',
    'VTU: % = (CGPA − #) × #': 'VTU: % = (CGPA − #) × #',
    'Mumbai Univ.: % = # × CGPA + #': 'मुंबई यूनि.: % = # × CGPA + #',
    '# scale: % = GPA ÷ # × #': '# स्केल: % = GPA ÷ # × #',
    'Custom: % = CGPA × a + b': 'अपना फ़ॉर्मूला: % = CGPA × a + b',
    CGPA: 'CGPA',
    Percentage: 'प्रतिशत',
    'Multiplier a': 'किससे गुणा करना है (a)',
    'Offset b': 'कितना जोड़ना है (b)',
    'CBSE multiplies CGPA by # because # was the average of the top #% scorers. Always use the formula published by your board or university.':
      'CBSE में CGPA को # से गुणा करते हैं, क्योंकि # सबसे ज़्यादा नंबर लाने वाले #% छात्रों का औसत था। हमेशा वही फ़ॉर्मूला लें जो आपके बोर्ड या यूनिवर्सिटी ने जारी किया है।',
    'Always use the formula published by your board or university.': 'हमेशा वही फ़ॉर्मूला लें जो आपके बोर्ड या यूनिवर्सिटी ने जारी किया है।',
    'Quick reference': 'एक नज़र में',
    'out of #': '# में से',
    'Enter the formula values.': 'फ़ॉर्मूले की वैल्यू भरें।',
    'Enter a CGPA between # and #.': 'CGPA # से # के बीच लिखें।',
    'Enter a percentage between # and #.': 'प्रतिशत # से # के बीच लिखें।',
  },
} satisfies ToolText;
