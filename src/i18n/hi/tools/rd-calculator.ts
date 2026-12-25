import type { ToolText } from '../../types';

export default {
  name: 'RD कैलकुलेटर',
  description: 'रिकरिंग डिपॉज़िट पूरी होने पर कितना पैसा मिलेगा, यह निकालें। हिसाब भारतीय बैंकों के स्टैंडर्ड फ़ॉर्मूले से होता है, जिसमें ब्याज हर तिमाही जुड़ता है।',
  steps: [
    'हर महीने जितना जमा करेंगे, वह रकम भरें।',
    'बैंक की ब्याज दर भरें और RD कितने महीने की है, यह चुनें।',
    'सीनियर सिटीज़न हैं, तो अतिरिक्त दर वाला विकल्प चालू करें।',
    'मैच्योरिटी की रकम, कुल जमा और ब्याज देखें।',
  ],
  about:
    'RD में आप हर महीने एक तय रकम जमा करते हैं और हर किस्त पर उसके बचे हुए समय के हिसाब से ब्याज मिलता है। यह कैलकुलेटर भारतीय बैंकों के स्टैंडर्ड फ़ॉर्मूले से हिसाब करता है, जिसमें ब्याज हर तिमाही जुड़ता है। आप देख सकते हैं कि आपने कुल कितना जमा किया, ब्याज कितना बना और हर साल बैलेंस कितना हुआ।',
  faq: [
    {
      q: 'क्या मेरी जमा रकम की जानकारी कहीं जाती है?',
      a: 'नहीं। सारा हिसाब आपके डिवाइस पर ही होता है, आपकी भरी हुई रकम कहीं नहीं भेजी जाती।',
    },
  ],
  keywords: [
    'RD कैलकुलेटर',
    'आरडी कैलकुलेटर',
    'रिकरिंग डिपॉज़िट',
    'पोस्ट ऑफ़िस RD',
    'हर महीने जमा पर ब्याज',
    'rd me kitna byaj milega',
    'rd calculator hindi',
    'har mahine 1000 jama karne par kitna milega',
    'post office rd ka hisab',
    'rd maturity kaise nikale',
  ],
  ui: {
    'Monthly deposit (₹)': 'हर महीने की जमा रकम (₹)',
    'Tenure (months)': 'अवधि (महीने)',
    '# months': '# महीने',
    'Senior citizen (extra rate)': 'सीनियर सिटीज़न (अतिरिक्त दर)',
    'Senior citizen extra rate (%)': 'सीनियर सिटीज़न की अतिरिक्त दर (%)',
    'Maturity amount': 'मैच्योरिटी पर मिलने वाली रकम',
    'Total deposited': 'कुल जमा',
    'Interest earned': 'मिलने वाला ब्याज',
    'Standard Indian bank formula: each monthly instalment R grows as R × (# + r/#)^(months remaining ÷ #), i.e. interest compounded every quarter. Total = R × [(#+i)^(N/#) − #] ÷ [# − (#+i)^(−#/#)], i = r/#, N = # months.':
      'भारतीय बैंकों का स्टैंडर्ड फ़ॉर्मूला: हर महीने की किस्त R बढ़कर R × (# + r/#)^(बचे महीने ÷ #) हो जाती है, यानी ब्याज हर तिमाही जुड़ता है। कुल = R × [(#+i)^(N/#) − #] ÷ [# − (#+i)^(−#/#)], i = r/#, N = # महीने।',
    Deposits: 'जमा',
    Deposited: 'जमा',
    'M#: Deposited ₹#': 'महीना #: जमा ₹#',
    'M#: Interest ₹#': 'महीना #: ब्याज ₹#',
    'Estimates for planning only, not financial or tax advice. Actual results depend on your bank, scheme rules and the rates in force. RD interest is taxable at your slab rate and TDS rules are the same as for fixed deposits.':
      'ये अनुमान सिर्फ़ प्लानिंग के लिए हैं, इन्हें पैसों या टैक्स की सलाह न समझें। असली नतीजे आपके बैंक, स्कीम के नियमों और उस समय लागू दरों पर निर्भर करते हैं। RD के ब्याज पर आपके स्लैब के हिसाब से टैक्स लगता है और TDS के नियम FD जैसे ही हैं।',
    'Growth by year': 'हर साल कितना बढ़ा',
    After: 'कब तक',
    'Month #': 'महीना #',
    'Enter the monthly deposit.': 'हर महीने की जमा रकम भरें।',
    'Enter the interest rate.': 'ब्याज दर भरें।',
    '₹#K': '₹# हज़ार',
    '₹#L': '₹# लाख',
    '₹#Cr': '₹# करोड़',
    'M#': '# महीने',
  },
} satisfies ToolText;
