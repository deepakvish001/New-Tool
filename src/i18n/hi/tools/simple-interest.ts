import type { ToolText } from '../../types';

/** The other currencies in the list, as the browser writes them before an amount. */
const MONEY = [
  '€', '£', 'CA$', 'A$', '¥', 'CN¥', 'NZ$', 'R$', 'MX$', '₱', '₩', 'HK$',
  ...'AED SGD CHF ZAR SAR PKR BDT LKR NPR NGN KES IDR MYR THB SEK NOK DKK PLN TRY RUB EGP'.split(' ').map((c) => c + '\u00a0'),
];

export default {
  name: 'साधारण ब्याज कैलकुलेटर',
  description: 'किसी भी मूलधन, ब्याज दर और समय पर साधारण ब्याज और कुल रकम निकालें। समय साल, महीने या दिन में भर सकते हैं।',
  steps: [
    'करेंसी चुनें और मूलधन भरें।',
    'सालाना ब्याज दर भरें।',
    'समय लिखें और चुनें कि वह साल, महीने या दिन में है।',
    'ब्याज, कुल रकम और चक्रवृद्धि ब्याज से तुलना देखें।',
  ],
  about:
    'साधारण ब्याज सिर्फ़ मूलधन पर लगता है, ब्याज पर दोबारा ब्याज नहीं जुड़ता। इसका फ़ॉर्मूला है I = P × R × T / 100। यह कैलकुलेटर ब्याज और कुल रकम के साथ यह भी दिखाता है कि उतने ही समय में सालाना चक्रवृद्धि ब्याज से कितनी रकम बनती। दिन में समय भरने पर साल 365 दिन का माना जाता है।',
  faq: [
    {
      q: 'क्या मेरी भरी हुई रकम कहीं भेजी जाती है?',
      a: 'नहीं। हिसाब आपके डिवाइस पर ही होता है और आप जो नंबर भरते हैं, वे वहीं रहते हैं।',
    },
  ],
  keywords: [
    'साधारण ब्याज',
    'साधारण ब्याज का सूत्र',
    'ब्याज कैलकुलेटर',
    'ब्याज कैसे निकालें',
    'मूलधन दर समय',
    'sadharan byaj calculator',
    'byaj kaise nikale',
    'simple interest hindi',
    'byaj ka hisab',
    '2 rupye saikda byaj',
  ],
  ui: {
    Time: 'समय',
    'Time unit': 'समय किसमें',
    Months: 'महीने',
    Days: 'दिन',
    'Total amount': 'कुल रकम',
    'Simple interest': 'साधारण ब्याज',
    'Interest per year': 'हर साल का ब्याज',
    'Time in years': 'समय (साल में)',
    'Compound (yearly) would give': 'सालाना चक्रवृद्धि ब्याज से मिलता',
    '$# more': '$# ज़्यादा',
    '₹# more': '₹# ज़्यादा',
    '-$# more': '$# कम',
    '-₹# more': '₹# कम',
    'Simple interest I = P × R × T / # = # × # × # / #.': 'साधारण ब्याज I = P × R × T / # = # × # × # / #',
    'Simple interest I = P × R × T / # = # × # × # / #. Days use a #-day year.':
      'साधारण ब्याज I = P × R × T / # = # × # × # / #। दिनों के हिसाब में साल # दिन का माना गया है।',
    'Amount (simple)': 'रकम (साधारण ब्याज)',
    'Amount (compound yearly)': 'रकम (सालाना चक्रवृद्धि)',
    'Enter the principal.': 'मूलधन भरें।',
    'Enter the interest rate.': 'ब्याज दर भरें।',
    'Enter a time period greater than zero.': 'समय ज़ीरो से ज़्यादा भरें।',
    ...Object.fromEntries(
      MONEY.flatMap((m) => [
        [`${m}# more`, `${m}# ज़्यादा`],
        [`-${m}# more`, `${m}# कम`],
      ]),
    ),
  },
} satisfies ToolText;
