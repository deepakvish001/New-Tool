import type { ToolText } from '../../types';

/** "2 years, 1 month, 5 days": parts that are zero are left out, only days always show. */
const YEARS: [string, string][] = [['', ''], ['# year, ', '# साल, '], ['# years, ', '# साल, ']];
const MONTHS: [string, string][] = [['', ''], ['# month, ', '# महीना, '], ['# months, ', '# महीने, ']];
const DAYS: [string, string][] = [['# day', '# दिन'], ['# days', '# दिन']];
/** "1 weeks 3 days": the tool always prints the plural, Hindi needs the singular for 1. */
const one = (en: string, hi: string, max: number) =>
  Object.fromEntries(Array.from({ length: max }, (_, i) => [`1 ${en} ${i + 1} day${i ? 's' : ''}`, `1 ${hi} ${i + 1} दिन`]));

export default {
  name: 'दो तारीखों के बीच के दिन',
  description: 'दो तारीखों के बीच कितने साल, महीने, हफ़्ते और दिन हैं, यह गिनें। इसमें सोमवार से शुक्रवार वाले कामकाजी दिन भी दिखते हैं।',
  steps: [
    'शुरू की तारीख और आखिरी तारीख चुनें।',
    'आखिरी दिन को भी गिनना हो तो उसका बॉक्स टिक करें। इससे एक दिन जुड़ जाएगा।',
    'दोनों तारीखों के बीच का समय साल, महीने और दिन में दिखेगा। साथ में कुल दिन, हफ़्ते और कामकाजी दिन भी मिलेंगे।',
  ],
  about:
    'दो तारीखें चुनें और देखें कि उनके बीच कितना समय है। नतीजा साल, महीने और दिन में भी मिलता है और सिर्फ़ दिन, हफ़्ते, घंटे, मिनट या सेकंड में भी। कामकाजी दिन गिनते समय शनिवार और रविवार हटा दिए जाते हैं, लेकिन सरकारी छुट्टियाँ नहीं हटाई जातीं।',
  faq: [
    {
      q: 'क्या आखिरी तारीख भी गिनी जाती है?',
      a: 'आम तौर पर नहीं। अगर आप आखिरी दिन को भी गिनना चाहते हैं, जैसे छुट्टी के दिन गिनते समय, तो “आखिरी तारीख भी गिनें” वाला बॉक्स टिक करें।',
    },
    {
      q: 'क्या मेरी चुनी हुई तारीखें कहीं भेजी जाती हैं?',
      a: 'नहीं। तारीखें आपके डिवाइस पर ही रहती हैं और गिनती भी वहीं होती है।',
    },
  ],
  keywords: [
    'दो तारीखों के बीच के दिन',
    'दिन गिनने वाला कैलकुलेटर',
    'तारीख का अंतर',
    'कितने दिन हुए',
    'कामकाजी दिन गिनें',
    'do date ke bich kitne din',
    'din kaise gine',
    'date difference calculator hindi',
    'kitne din baki hai',
    'tarikh ka antar',
  ],
  ui: {
    'Start date': 'शुरू की तारीख',
    'End date': 'आखिरी तारीख',
    'Include the end date (add # day)': 'आखिरी तारीख भी गिनें (# दिन जुड़ेगा)',
    'Time between': 'बीच का समय',
    'Time between (end is before start)': 'बीच का समय (आखिरी तारीख शुरू की तारीख से पहले है)',
    ...Object.fromEntries(YEARS.flatMap(([y, yh]) => MONTHS.flatMap(([m, mh]) => DAYS.map(([d, dh]) => [y + m + d, yh + mh + dh])))),
    'Total days': 'कुल दिन',
    Weeks: 'हफ़्ते',
    '# weeks': '# हफ़्ते',
    '# weeks # day': '# हफ़्ते # दिन',
    '# weeks # days': '# हफ़्ते # दिन',
    '1 weeks': '1 हफ़्ता',
    ...one('weeks', 'हफ़्ता', 6),
    'Total months': 'कुल महीने',
    '# months': '# महीने',
    '# months # day': '# महीने # दिन',
    '# months # days': '# महीने # दिन',
    '1 months': '1 महीना',
    ...one('months', 'महीना', 30),
    'Business days (Mon–Fri)': 'कामकाजी दिन (सोम–शुक्र)',
    'Weekend days': 'शनिवार-रविवार',
    Hours: 'घंटे',
    Minutes: 'मिनट',
    Seconds: 'सेकंड',
    'Choose both dates.': 'दोनों तारीखें चुनें।',
  },
} satisfies ToolText;
