import type { ToolText } from '../../types';

const DISCLAIMER = 'ये आँकड़े सिर्फ़ प्लानिंग के लिए अनुमान हैं, वित्तीय या टैक्स सलाह नहीं। असल नतीजा आपके बैंक, स्कीम के नियमों और उस समय लागू दरों पर निर्भर करता है।';
const LIMITS: Record<string, string> = {
  'actual HRA received': 'असल में मिले HRA से',
  'rent paid minus #% of salary': 'दिए हुए किराए में से सैलरी का #% घटाने पर बची रकम से',
  '#% of salary': 'सैलरी के #% से',
};

export default {
  name: 'HRA छूट कैलकुलेटर',
  description: 'तीन में से सबसे कम रकम वाले नियम से जानें कि आपके हाउस रेंट अलाउंस (HRA) का कितना हिस्सा टैक्स-फ़्री है।',
  steps: [
    'हर महीने की बेसिक सैलरी, DA और मिलने वाला HRA डालें।',
    'हर महीने का किराया डालें और बताएँ कि आप दिल्ली, मुंबई, कोलकाता, चेन्नई, बेंगलुरु, हैदराबाद, पुणे या अहमदाबाद में रहते हैं या नहीं।',
    'चुनें कि इस साल कितने महीने किराए के मकान में रहे।',
    'देखें कि कितना HRA टैक्स-फ़्री है और कितने पर टैक्स लगेगा।',
  ],
  about:
    'अगर आपकी सैलरी में HRA है और आप किराए के मकान में रहते हैं, तो HRA का एक हिस्सा टैक्स-फ़्री हो सकता है। यह कैलकुलेटर तीनों लिमिट अलग-अलग दिखाता है: असल में मिला HRA, किराए में से बेसिक + DA का 10% घटाकर बची रकम, और बेसिक + DA का 50% या 40%। इनमें से जो सबसे कम है, उतनी ही छूट मिलती है। यह छूट सिर्फ़ पुरानी टैक्स रिजीम में है।',
  faq: [
    {
      q: 'क्या मेरी सैलरी और किराए की जानकारी कहीं भेजी जाती है?',
      a: 'नहीं। पूरा हिसाब आपके ब्राउज़र में होता है और आपके डाले हुए आँकड़े आपके डिवाइस पर ही रहते हैं।',
    },
  ],
  keywords: ['एचआरए कैलकुलेटर', 'hra kaise nikale', 'hra calculator hindi', 'hra exemption kaise calculate kare', 'hra chhoot', 'makan kiraya bhatta', 'मकान किराया भत्ता', 'house rent allowance hindi', 'hra tax free kitna', '10(13a)'],
  ui: {
    'Basic salary (₹ per month)': 'बेसिक सैलरी (₹ हर महीने)',
    'Dearness allowance counted for retirement (₹ per month)': 'रिटायरमेंट में गिना जाने वाला महँगाई भत्ता (DA) (₹ हर महीने)',
    'HRA received (₹ per month)': 'मिला हुआ HRA (₹ हर महीने)',
    'Rent paid (₹ per month)': 'दिया हुआ किराया (₹ हर महीने)',
    'Living in Delhi, Mumbai, Kolkata, Chennai, Bengaluru, Hyderabad, Pune or Ahmedabad': 'दिल्ली, मुंबई, कोलकाता, चेन्नई, बेंगलुरु, हैदराबाद, पुणे या अहमदाबाद में रहते हैं',
    'Bengaluru, Hyderabad, Pune and Ahmedabad count since # April #. For FY #-#, tick this only for the first four.': 'बेंगलुरु, हैदराबाद, पुणे और अहमदाबाद # अप्रैल # से गिने जाते हैं। FY #-# के लिए सिर्फ़ पहले चार शहरों पर टिक करें।',
    'Months in rented house this year': 'इस साल कितने महीने किराए पर रहे',
    '# months': '# महीने',
    'HRA exemption (# months)': 'HRA की छूट (# महीने)',
    'Taxable HRA': 'टैक्स लगने वाला HRA',
    'Exemption per month': 'हर महीने की छूट',
    'Exempt HRA = least of (#) actual HRA, (#) rent − #% of basic + DA, (#) #% of basic + DA in the eight cities named above or #% elsewhere.':
      'टैक्स-फ़्री HRA = इनमें से सबसे कम: (#) असल में मिला HRA, (#) किराया − (बेसिक + DA) का #%, (#) ऊपर लिखे आठ शहरों में (बेसिक + DA) का #% या बाकी जगह #%।',
    ...Object.fromEntries(
      Object.entries(LIMITS).map(([en, hi]) => [
        `Estimates for planning only, not financial or tax advice. Actual results depend on your bank, scheme rules and the rates in force. The limiting factor here is the ${en}. HRA exemption (section #(#A) of the # Act, Schedule III of the Income-tax Act #) is available only in the old tax regime. If your rent exceeds ₹# lakh a year, your employer needs your landlord’s PAN.`,
        `${DISCLAIMER} यहाँ छूट की लिमिट ${hi} तय हुई है। HRA की छूट (धारा #(#A), # का पुराना एक्ट; इनकम-टैक्स एक्ट # में Schedule III) सिर्फ़ पुरानी टैक्स रिजीम में मिलती है। साल का किराया ₹# लाख से ज़्यादा हो तो कंपनी को आपके मकान मालिक का PAN देना होता है।`,
      ]),
    ),
    'The three limits (lowest one is exempt)': 'तीनों लिमिट (सबसे कम वाली पर छूट)',
    Rule: 'नियम',
    'Amount for # months': '# महीनों की रकम',
    'Actual HRA received': 'असल में मिला HRA',
    'Rent paid − #% of (basic + DA)': 'दिया हुआ किराया − (बेसिक + DA) का #%',
    '#% of (basic + DA)': '(बेसिक + DA) का #%',
    'Exempt HRA (least of the above)': 'टैक्स-फ़्री HRA (ऊपर वालों में सबसे कम)',
    'No rent paid means no HRA exemption: all HRA is taxable.': 'किराया नहीं दिया तो HRA की छूट भी नहीं: पूरे HRA पर टैक्स लगेगा।',
    'Enter your basic salary.': 'अपनी बेसिक सैलरी डालें।',
  },
} satisfies ToolText;
