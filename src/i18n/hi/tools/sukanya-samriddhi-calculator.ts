import type { ToolText } from '../../types';

export default {
  name: 'सुकन्या समृद्धि कैलकुलेटर',
  description: 'बेटी के सुकन्या समृद्धि योजना (SSY) खाते में मैच्योरिटी पर कितना पैसा मिल सकता है, इसका हर साल का अनुमान देखें।',
  steps: [
    'साल में जितना जमा करेंगे, वह रकम भरें।',
    'अभी की SSY ब्याज दर जाँच लें।',
    'खाता खुलते समय बेटी की उम्र और खाता शुरू होने का साल भरें।',
    'मैच्योरिटी की रकम, मैच्योरिटी का साल और हर साल का बैलेंस देखें।',
  ],
  about:
    'सुकन्या समृद्धि योजना बेटियों के लिए सरकारी बचत स्कीम है। इसमें 15 साल पैसा जमा करना होता है और खाता अपने खुलने के 21 साल बाद मैच्योर होता है। यह कैलकुलेटर दिखाता है कि हर साल एक जैसी रकम जमा करने पर आखिर में कितना मिलेगा, उसमें ब्याज कितना होगा और उस समय बेटी की उम्र कितनी होगी। जिन सालों में जमा नहीं करना होता, उनमें भी ब्याज जुड़ता रहता है।',
  faq: [
    {
      q: 'क्या बेटी की उम्र या जमा रकम कहीं भेजी जाती है?',
      a: 'नहीं। आप जो भी भरते हैं, वह आपके फ़ोन या कंप्यूटर पर ही रहता है और हिसाब भी वहीं होता है।',
    },
  ],
  keywords: [
    'सुकन्या समृद्धि योजना कैलकुलेटर',
    'सुकन्या योजना में कितना मिलेगा',
    'SSY कैलकुलेटर',
    'बेटी के लिए बचत योजना',
    'सुकन्या समृद्धि ब्याज दर',
    'sukanya samriddhi yojana calculator hindi',
    'sukanya yojana me kitna paisa milega',
    'beti ke liye yojana',
    'ssy ka hisab',
    'sukanya khata maturity',
  ],
  ui: {
    'Yearly deposit (₹)': 'साल की जमा रकम (₹)',
    '₹# to ₹# per year, for # years.': 'साल में ₹# से ₹# तक, # साल के लिए।',
    "Girl's age when account opens": 'खाता खुलते समय बेटी की उम्र',
    'Start year': 'खाता शुरू होने का साल',
    'Maturity value (after # years)': 'मैच्योरिटी की रकम (# साल बाद)',
    'Total deposited (# years)': 'कुल जमा (# साल)',
    'Interest earned (tax-free)': 'मिलने वाला ब्याज (टैक्स-फ़्री)',
    'Maturity year': 'मैच्योरिटी का साल',
    'Daughter will be #': 'तब बेटी # साल की होगी',
    'Assumes deposits at the start of each year and the same interest rate throughout, compounded yearly. No deposits are made in years #–# but interest continues.':
      'माना गया है कि पैसा हर साल की शुरुआत में जमा होता है, ब्याज दर पूरे समय एक जैसी रहती है और ब्याज हर साल जुड़ता है। साल #–# में कुछ जमा नहीं करना होता, पर ब्याज मिलता रहता है।',
    Deposits: 'जमा',
    Deposited: 'जमा',
    'Y#: Deposited ₹#': 'साल #: जमा ₹#',
    'Y#: Interest ₹#': 'साल #: ब्याज ₹#',
    'Estimates for planning only, not financial or tax advice. Actual results depend on your bank, scheme rules and the rates in force. Sukanya Samriddhi Yojana: deposits for # years, matures # years after opening. Up to #% can be withdrawn for education after she turns #. The rate is revised quarterly by the government.':
      'ये अनुमान सिर्फ़ प्लानिंग के लिए हैं, इन्हें पैसों या टैक्स की सलाह न समझें। असली नतीजे आपके बैंक, स्कीम के नियमों और उस समय लागू दरों पर निर्भर करते हैं। सुकन्या समृद्धि योजना: पैसा # साल तक जमा करना होता है और खाता अपने खुलने के # साल बाद मैच्योर होता है। पढ़ाई के लिए #% तक पैसा निकाला जा सकता है, लेकिन बेटी के # साल की होने के बाद। ब्याज दर सरकार हर तिमाही तय करती है।',
    'Year-wise SSY balance': 'हर साल का SSY बैलेंस',
    'Calendar year': 'कैलेंडर साल',
    "Girl's age": 'बेटी की उम्र',
    Deposit: 'जमा',
    'Enter your yearly deposit.': 'साल की जमा रकम भरें।',
    '₹#K': '₹# हज़ार',
    '₹#L': '₹# लाख',
    '₹#Cr': '₹# करोड़',
    'Y#': '#',
  },
} satisfies ToolText;
