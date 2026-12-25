import type { ToolText } from '../../types';

/** The other currencies in the list, as the browser writes them before an amount. */
const MONEY = [
  '€', '£', 'CA$', 'A$', '¥', 'CN¥', 'NZ$', 'R$', 'MX$', '₱', '₩', 'HK$',
  ...'AED SGD CHF ZAR SAR PKR BDT LKR NPR NGN KES IDR MYR THB SEK NOK DKK PLN TRY RUB EGP'.split(' ').map((c) => c + '\u00a0'),
];

export default {
  name: 'SIP कैलकुलेटर',
  description: 'म्यूचुअल फ़ंड में हर महीने की SIP से आगे चलकर कितना पैसा बन सकता है, इसका अनुमान लगाएँ। हर साल की टेबल भी देखें।',
  steps: [
    'हर महीने जितना निवेश करेंगे, वह रकम भरें।',
    'सालाना कितने % रिटर्न की उम्मीद है और कितने साल निवेश करेंगे, यह लिखें।',
    'शुरुआत में एकमुश्त रकम भी लगानी हो, तो वह भी भरें।',
    'अनुमानित रकम, कुल निवेश और रिटर्न देखें। हर साल की टेबल CSV में डाउनलोड कर सकते हैं।',
  ],
  about:
    'यह कैलकुलेटर दिखाता है कि आपके बताए रिटर्न पर हर महीने की SIP से कुछ साल में कितना पैसा बन सकता है। आपने कुल कितना लगाया और उस पर कितना रिटर्न बना, यह चार्ट और हर साल की टेबल में अलग-अलग दिखता है। हिसाब में माना जाता है कि किस्त हर महीने की शुरुआत में जमा होती है। यह सिर्फ़ अनुमान है, रिटर्न की गारंटी नहीं होती।',
  faq: [
    {
      q: 'क्या मेरे निवेश की जानकारी कहीं भेजी जाती है?',
      a: 'नहीं। आप जो रकम और रिटर्न भरते हैं, उसका हिसाब आपके फ़ोन या कंप्यूटर पर ही होता है और वह जानकारी वहीं रहती है।',
    },
  ],
  keywords: [
    'SIP कैलकुलेटर',
    'एसआईपी कैलकुलेटर',
    'म्यूचुअल फ़ंड कैलकुलेटर',
    'SIP में कितना पैसा बनेगा',
    'हर महीने निवेश',
    'sip me kitna return milega',
    'sip calculator hindi',
    'mutual fund me kitna paisa banega',
    'har mahine 1000 ki sip',
    'sip ka hisab',
  ],
  ui: {
    'Monthly investment': 'हर महीने का निवेश',
    'Expected return (% per year)': 'अनुमानित रिटर्न (% सालाना)',
    'Time period (years)': 'कितने साल के लिए',
    'One-time initial investment (optional)': 'शुरुआत में एकमुश्त निवेश (चाहें तो भरें)',
    'Estimated value': 'अनुमानित रकम',
    'after # years': '# साल बाद',
    'Amount invested': 'कुल निवेश',
    'Estimated returns': 'अनुमानित रिटर्न',
    'Wealth gain': 'पैसा कितने गुना हुआ',
    'FV = P × [((# + i)^n − #) / i] × (# + i), with i the monthly rate and n the number of monthly instalments (payments at the start of each month). Returns are not guaranteed.':
      'FV = P × [((# + i)^n − #) / i] × (# + i)। यहाँ i महीने की दर है और n महीने की किस्तों की गिनती (किस्त हर महीने की शुरुआत में)। रिटर्न की कोई गारंटी नहीं है।',
    'Invested: ₹# (#%)': 'निवेश: ₹# (#%)',
    'Returns: ₹# (#%)': 'रिटर्न: ₹# (#%)',
    'Invested: $# (#%)': 'निवेश: $# (#%)',
    'Returns: $# (#%)': 'रिटर्न: $# (#%)',
    'total value': 'कुल रकम',
    Invested: 'निवेश',
    Returns: 'रिटर्न',
    'Growth by year': 'हर साल कितना बढ़ा',
    '# · Invested: #': '# · निवेश: #',
    '# · Returns: #': '# · रिटर्न: #',
    '# · Returns: -#': '# · रिटर्न: -#',
    'Year-by-year projection': 'हर साल का अनुमान',
    Value: 'कुल रकम',
    Chart: 'चार्ट',
    'Chart not available for values this large.': 'इतनी बड़ी रकम के लिए चार्ट नहीं बन सकता।',
    'Chart not available for these values.': 'इन नंबरों के लिए चार्ट नहीं बन सकता।',
    'Enter a monthly investment.': 'हर महीने के निवेश की रकम भरें।',
    'Enter the expected return.': 'अनुमानित रिटर्न भरें।',
    'Enter a period between # and # years.': '# से # साल के बीच की अवधि भरें।',
    ...Object.fromEntries(
      MONEY.flatMap((m) => [
        [`Invested: ${m}# (#%)`, `निवेश: ${m}# (#%)`],
        [`Returns: ${m}# (#%)`, `रिटर्न: ${m}# (#%)`],
      ]),
    ),
  },
} satisfies ToolText;
