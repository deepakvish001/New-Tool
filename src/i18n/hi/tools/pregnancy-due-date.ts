import type { ToolText } from '../../types';

// Result dates look like "Fri, July 3, 2026"; every weekday and month pair gets a line.
const DAYS = { Mon: 'सोम', Tue: 'मंगल', Wed: 'बुध', Thu: 'गुरु', Fri: 'शुक्र', Sat: 'शनि', Sun: 'रवि' };
const MONTHS = {
  January: 'जनवरी', February: 'फ़रवरी', March: 'मार्च', April: 'अप्रैल', May: 'मई', June: 'जून',
  July: 'जुलाई', August: 'अगस्त', September: 'सितंबर', October: 'अक्टूबर', November: 'नवंबर', December: 'दिसंबर',
};
const dates = Object.fromEntries(
  Object.entries(DAYS).flatMap(([d, dh]) => Object.entries(MONTHS).map(([m, mh]) => [`${d}, ${m} #, #`, `${dh}, # ${mh} #`])),
);

export default {
  name: 'डिलीवरी डेट कैलकुलेटर',
  description: 'आख़िरी पीरियड, गर्भधारण या IVF ट्रांसफ़र की तारीख से डिलीवरी की अनुमानित तारीख निकालें। साथ में हफ़्ते और ज़रूरी पड़ाव देखें।',
  steps: [
    'चुनें कि हिसाब किससे करना है: आख़िरी पीरियड, गर्भधारण या IVF ट्रांसफ़र की तारीख।',
    'तारीख भरें। आख़िरी पीरियड से निकाल रही हैं तो अपने पीरियड साइकल की औसत लंबाई भी लिखें।',
    'डिलीवरी की अनुमानित तारीख, अभी का हफ़्ता और आगे के पड़ाव देखें।',
  ],
  about:
    'यह कैलकुलेटर आख़िरी पीरियड के पहले दिन में 280 दिन जोड़कर डिलीवरी की तारीख का अंदाज़ा देता है और आपके साइकल की लंबाई के हिसाब से उसे ठीक करता है। गर्भधारण या IVF ट्रांसफ़र की तारीख से भी हिसाब हो सकता है। साथ में दिखता है कि अभी कौन सा हफ़्ता और कौन सी तिमाही चल रही है और कौन से पड़ाव आने वाले हैं। यह सामान्य जानकारी है, मेडिकल सलाह नहीं।',
  faq: [
    {
      q: 'क्या बच्चा ठीक इसी तारीख को होगा?',
      a: 'ज़रूरी नहीं। सिर्फ़ करीब 4% बच्चे अपनी तय तारीख पर जन्म लेते हैं। अल्ट्रासाउंड के बाद आपके डॉक्टर या दाई (midwife) इस तारीख को बदल सकते हैं।',
    },
    {
      q: 'डिलीवरी की तारीख कैसे निकाली जाती है?',
      a: 'आख़िरी पीरियड के पहले दिन में 280 दिन यानी 40 हफ़्ते जोड़े जाते हैं। इसे Naegele का नियम कहते हैं। साइकल 28 दिन से लंबा या छोटा हो तो तारीख उसी हिसाब से आगे-पीछे होती है।',
    },
    {
      q: 'क्या मेरी जानकारी कहीं भेजी जाती है?',
      a: 'नहीं। हिसाब आपके फ़ोन या कंप्यूटर पर ही होता है। आपकी भरी हुई तारीखें आपके डिवाइस पर ही रहती हैं।',
    },
  ],
  keywords: [
    'डिलीवरी डेट कैसे निकालें',
    'प्रेगनेंसी कैलकुलेटर',
    'डिलीवरी की तारीख',
    'गर्भावस्था के हफ्ते',
    'delivery date kaise nikale',
    'pregnancy calculator hindi',
    'delivery kab hogi',
    'last period se due date',
    'pregnancy week kaise gine',
    'due date calculator hindi',
  ],
  ui: {
    ...dates,
    'Calculate from': 'हिसाब किससे करें',
    'First day of last period (LMP)': 'आख़िरी पीरियड का पहला दिन (LMP)',
    'Conception date': 'गर्भधारण की तारीख',
    'IVF transfer (day-# embryo)': 'IVF ट्रांसफ़र (# दिन का एम्ब्रियो)',
    'IVF transfer (day-# blastocyst)': 'IVF ट्रांसफ़र (# दिन का ब्लास्टोसिस्ट)',
    'Average cycle length (days)': 'साइकल की औसत लंबाई (दिन)',
    'Estimated due date': 'डिलीवरी की अनुमानित तारीख',
    Currently: 'अभी',
    '# weeks # days': '# हफ़्ते # दिन',
    'First trimester': 'पहली तिमाही',
    'Second trimester': 'दूसरी तिमाही',
    'Third trimester': 'तीसरी तिमाही',
    Note: 'ध्यान दें',
    'More than # weeks have passed since this date': 'इस तारीख को # हफ़्ते से ज़्यादा हो चुके हैं',
    'Days to go': 'कितने दिन बाकी',
    'Estimated conception': 'गर्भधारण की अनुमानित तारीख',
    'This is general information, not medical advice. Only about #% of babies arrive on their due date; your doctor or midwife may adjust it after an ultrasound. Naegele’s rule: LMP + # days, adjusted for cycle length.':
      'यह सामान्य जानकारी है, मेडिकल सलाह नहीं। सिर्फ़ करीब #% बच्चे अपनी तय तारीख पर जन्म लेते हैं; अल्ट्रासाउंड के बाद आपके डॉक्टर या दाई (midwife) इसे बदल सकते हैं। Naegele का नियम: LMP + # दिन, साइकल की लंबाई के हिसाब से ठीक करके।',
    Milestones: 'ज़रूरी पड़ाव',
    Milestone: 'पड़ाव',
    Week: 'हफ़्ता',
    '#w #d': '# हफ़्ते # दिन',
    passed: 'बीत चुका',
    'in # days': '# दिन बाद',
    'Missed period / positive test (approx.)': 'पीरियड न आना / टेस्ट पॉज़िटिव (लगभग)',
    'Heartbeat often seen on ultrasound': 'अल्ट्रासाउंड में अक्सर धड़कन दिखती है',
    'End of first trimester': 'पहली तिमाही पूरी',
    'Anatomy scan window opens': 'एनाटॉमी स्कैन का समय शुरू',
    'Anatomy scan window closes': 'एनाटॉमी स्कैन का समय ख़त्म',
    'Viability milestone': 'वायबिलिटी (बच्चे के बचने की संभावना)',
    'Third trimester begins': 'तीसरी तिमाही शुरू',
    'Full term (early term)': 'फ़ुल टर्म (अर्ली टर्म)',
    'Due date (# weeks)': 'डिलीवरी की तारीख (# हफ़्ते)',
    'Post-term (# weeks)': 'तय समय से ज़्यादा (# हफ़्ते)',
    'Choose a date.': 'तारीख चुनें।',
    'That date is in the future.': 'यह तारीख अभी आई नहीं है।',
  },
} satisfies ToolText;
