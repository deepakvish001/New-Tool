import type { ToolText } from '../../types';

export default {
  name: 'GST कैलकुलेटर',
  description: 'किसी भी दर पर GST जोड़ें या हटाएँ और CGST + SGST या IGST का हिसाब देखें, हर GST स्लैब के ब्रेकअप के साथ।',
  steps: [
    'रकम डालें और चुनें कि उसमें GST जोड़ना है या पहले से शामिल GST हटाना है।',
    'GST की दर चुनें, या अपनी दर खुद डालें।',
    'बताएँ कि सप्लाई राज्य के अंदर है या दूसरे राज्य में।',
    'कुल रकम, GST और CGST + SGST या IGST का पूरा ब्रेकअप देखें।',
  ],
  about:
    'यह कैलकुलेटर दोनों तरफ़ से GST निकालता है: कीमत पर GST जोड़ना हो, या GST वाली कीमत में से GST अलग करना हो। इसमें 0.25%, 3%, 5%, 12%, 18%, 28%, 40% और आपकी अपनी दर चल जाती है, सेस भी जोड़ सकते हैं, और CGST/SGST या IGST का बँटवारा साफ़ दिखता है।',
  faq: [
    {
      q: 'GST वाली कीमत में से GST कैसे हटाएँ?',
      a: 'कीमत को (1 + दर ÷ 100) से भाग दें। जैसे 18% GST वाले ₹1,180 में ₹1,000 असली कीमत है और ₹180 GST। यहाँ “GST शामिल है (GST हटाएँ)” चुनिए, हिसाब अपने आप हो जाएगा।',
    },
    {
      q: 'GST कब CGST और SGST में बँटता है?',
      a: 'जब बेचने वाला और सप्लाई की जगह एक ही राज्य में हों, तब GST आधा-आधा CGST और SGST (या UTGST) में बँटता है। दूसरे राज्य में सप्लाई हो तो पूरी रकम IGST होती है।',
    },
    {
      q: 'क्या मेरी डाली हुई रकम कहीं भेजी जाती है?',
      a: 'नहीं। सारा हिसाब आपके ब्राउज़र में ही होता है, आपके आँकड़े आपके डिवाइस पर ही रहते हैं।',
    },
  ],
  keywords: ['जीएसटी कैलकुलेटर', 'जीएसटी कैसे निकालें', 'gst kaise nikale', 'gst kaise jode', 'gst hatana', 'gst calculator hindi', '18 percent gst kitna hoga', 'cgst sgst kaise nikale', 'जीएसटी जोड़ना', 'reverse gst'],
  ui: {
    'GST details': 'GST की जानकारी',
    'Amount (₹)': 'रकम (₹)',
    'The amount is': 'यह रकम',
    'Before GST (add GST)': 'GST से पहले की है (GST जोड़ें)',
    'GST-inclusive (remove GST)': 'GST शामिल है (GST हटाएँ)',
    'GST rate': 'GST की दर',
    'Custom GST rate (%)': 'अपनी GST दर (%)',
    'Type of supply': 'सप्लाई का प्रकार',
    'Within state (CGST + SGST)': 'राज्य के अंदर (CGST + SGST)',
    'Other state (IGST)': 'दूसरे राज्य में (IGST)',
    'Compensation cess (%)': 'कंपनसेशन सेस (%)',
    'Leave at #. It ended on # February # and matters only for older bills.': '# ही रहने दें। यह # फ़रवरी # से बंद हो गया है; सिर्फ़ पुराने बिलों के लिए काम का है।',
    'Quantity (optional)': 'संख्या (ज़रूरी नहीं)',
    'Multiplies the amount (price per unit × quantity).': 'रकम को इससे गुणा किया जाता है (एक पीस की कीमत × संख्या)।',
    'Total with GST': 'GST के साथ कुल',
    'Amount before GST': 'GST से पहले की रकम',
    Rate: 'दर',
    '₹# incl. #% GST = ₹# + ₹# GST': '₹# (#% GST सहित) = ₹# + ₹# GST',
    '₹# incl. #% GST = ₹# + ₹# GST + ₹# cess': '₹# (#% GST सहित) = ₹# + ₹# GST + ₹# सेस',
    '₹# + #% GST (₹#) + cess ₹# = ₹#': '₹# + #% GST (₹#) + सेस ₹# = ₹#',
    'CGST + SGST (each)': 'CGST + SGST (हर एक)',
    'Tax breakdown': 'टैक्स का ब्रेकअप',
    Component: 'हिस्सा',
    'Taxable value (before GST)': 'टैक्सेबल रकम (GST से पहले)',
    'Compensation cess @ #%': 'कंपनसेशन सेस @ #%',
    'Total GST': 'कुल GST',
    'Total amount (incl. GST)': 'कुल रकम (GST सहित)',
    'Same amount at every GST rate (before GST)': 'यही रकम हर GST दर पर (GST से पहले)',
    'Same amount at every GST rate (GST-inclusive)': 'यही रकम हर GST दर पर (GST शामिल)',
    'Taxable value': 'टैक्सेबल रकम',
    'Enter an amount.': 'रकम डालें।',
    'Enter a valid GST rate.': 'सही GST दर डालें।',
    'Formula — add GST: GST = amount × rate ÷ #. Remove GST: taxable value = amount × # ÷ (# + rate). Within a state the GST is split equally into CGST and SGST (UTGST in union territories); for supplies to another state the full amount is IGST.':
      'फ़ॉर्मूला — GST जोड़ना: GST = रकम × दर ÷ #। GST हटाना: टैक्सेबल रकम = रकम × # ÷ (# + दर)। राज्य के अंदर GST आधा-आधा CGST और SGST में बँटता है (केंद्र शासित प्रदेशों में UTGST); दूसरे राज्य में सप्लाई पर पूरी रकम IGST होती है।',
    'Since # September # most goods and services use the #% and #% slabs, with #% for luxury and sin goods; #% (rough diamonds) and #% (gold, silver) remain. #% and #% are here for older bills. Check the current rate for your HSN/SAC code on the GST portal.':
      '# सितंबर # से ज़्यादातर सामान और सेवाओं पर #% और #% के स्लैब लगते हैं, और लग्ज़री व नुकसानदेह सामान (sin goods) पर #%; #% (कच्चे हीरे) और #% (सोना, चाँदी) अब भी लागू हैं। #% और #% यहाँ पुराने बिलों के लिए हैं। अपने HSN/SAC कोड की मौजूदा दर GST पोर्टल पर देख लें।',
  },
} satisfies ToolText;
