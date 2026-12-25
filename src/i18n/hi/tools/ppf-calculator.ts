import type { ToolText } from '../../types';

export default {
  name: 'PPF कैलकुलेटर',
  description: 'देखें कि PPF खाते में 15 साल में, या आगे बढ़ाने पर, कितना पैसा जमा हो सकता है। हर साल की टेबल भी मिलेगी।',
  steps: [
    'साल में जितना जमा करेंगे, वह रकम भरें।',
    'अभी की PPF ब्याज दर जाँच लें और अवधि चुनें: 15 साल या उससे आगे।',
    'चुनें कि पैसा 5 अप्रैल तक जमा करेंगे या साल के आखिर में।',
    'मैच्योरिटी की रकम, कुल जमा, ब्याज और हर साल का हिसाब देखें।',
  ],
  about:
    'PPF यानी पब्लिक प्रॉविडेंट फ़ंड खाता 15 साल में मैच्योर होता है और इसे 5-5 साल के लिए आगे बढ़ाया जा सकता है। यह कैलकुलेटर दिखाता है कि हर साल एक जैसी रकम जमा करने पर आखिर में कितना पैसा बनेगा और उसमें ब्याज कितना होगा। साल की जमा रकम 5 अप्रैल तक डालने और साल के आखिर में डालने का फ़र्क भी आप देख सकते हैं।',
  faq: [
    {
      q: 'क्या मेरे PPF की जानकारी कहीं भेजी जाती है?',
      a: 'नहीं। इसमें खाता नंबर नहीं माँगा जाता और आप जो रकम भरते हैं, उसका हिसाब आपके डिवाइस पर ही होता है।',
    },
  ],
  keywords: [
    'PPF कैलकुलेटर',
    'पीपीएफ कैलकुलेटर',
    'पब्लिक प्रॉविडेंट फ़ंड',
    'PPF में कितना ब्याज मिलता है',
    'PPF 15 साल में कितना मिलेगा',
    'ppf me kitna paisa milega',
    'ppf calculator hindi',
    'ppf ka byaj kaise nikale',
    'ppf me 1.5 lakh jama karne par',
    'ppf khata maturity',
  ],
  ui: {
    'Yearly deposit (₹)': 'साल की जमा रकम (₹)',
    'Between ₹# and ₹# per financial year.': 'एक वित्त वर्ष में ₹# से ₹# के बीच।',
    'Set by the government every quarter.': 'सरकार इसे हर तिमाही तय करती है।',
    Duration: 'अवधि',
    '# years (maturity)': '# साल (मैच्योरिटी)',
    '# years (# extension)': '# साल (# बार आगे बढ़ाकर)',
    '# years (# extensions)': '# साल (# बार आगे बढ़ाकर)',
    'Deposit timing': 'पैसा कब जमा करेंगे',
    'By # April': '# अप्रैल तक',
    'End of year': 'साल के आखिर में',
    'Maturity value': 'मैच्योरिटी पर मिलने वाली रकम',
    'Total invested': 'कुल जमा',
    'Total interest (tax-free)': 'कुल ब्याज (टैक्स-फ़्री)',
    'Interest is calculated monthly on the lowest balance between the #th and the end of each month and credited once a year, so depositing by # April earns interest for the whole year. This calculator compounds yearly on that basis.':
      'ब्याज हर महीने की # तारीख से महीने के आखिर तक के सबसे कम बैलेंस पर निकलता है और साल में एक बार खाते में आता है। इसलिए # अप्रैल तक जमा करने पर पूरे साल का ब्याज मिलता है। यह कैलकुलेटर इसी हिसाब से हर साल ब्याज जोड़ता है।',
    'PPF deposits are capped at ₹# per year; the calculation uses ₹#.': 'PPF में साल में ज़्यादा से ज़्यादा ₹# जमा हो सकते हैं, इसलिए हिसाब ₹# पर किया गया है।',
    Invested: 'जमा',
    'Y#: Invested ₹#': 'साल #: जमा ₹#',
    'Y#: Interest ₹#': 'साल #: ब्याज ₹#',
    'Estimates for planning only, not financial or tax advice. Actual results depend on your bank, scheme rules and the rates in force. PPF is EEE: deposits qualify for #C (old regime), and interest and maturity are tax-free. The rate can change every quarter.':
      'ये अनुमान सिर्फ़ प्लानिंग के लिए हैं, इन्हें पैसों या टैक्स की सलाह न समझें। असली नतीजे आपके बैंक, स्कीम के नियमों और उस समय लागू दरों पर निर्भर करते हैं। PPF EEE स्कीम है: जमा रकम पर #C की छूट मिलती है (पुरानी टैक्स व्यवस्था में), और ब्याज व मैच्योरिटी की रकम पर टैक्स नहीं लगता। ब्याज दर हर तिमाही बदल सकती है।',
    'Year-wise PPF statement': 'हर साल का PPF हिसाब',
    'Opening balance': 'शुरुआती बैलेंस',
    Deposit: 'जमा',
    'Closing balance': 'आखिरी बैलेंस',
    'Enter your yearly deposit.': 'साल की जमा रकम भरें।',
    '₹#K': '₹# हज़ार',
    '₹#L': '₹# लाख',
    '₹#Cr': '₹# करोड़',
    'Y#': '#',
  },
} satisfies ToolText;
