import type { ToolText } from '../../types';

export default {
  name: 'UPI QR कोड जनरेटर',
  description: 'अपनी UPI ID का पेमेंट QR कोड बनाएँ, चाहें तो रकम और नोट भी जोड़ें। साथ में प्रिंट करने लायक “Scan to pay” कार्ड भी मिलेगा।',
  steps: [
    'अपनी UPI ID और वह नाम डालें जो पैसे देने वाले को दिखेगा।',
    'चाहें तो पक्की रकम और नोट डालें; रकम खाली छोड़ेंगे तो सामने वाला खुद भरेगा।',
    'QR कोड को अपने UPI ऐप से स्कैन करके जाँच लें।',
    'QR को PNG या SVG में डाउनलोड करें, या “Scan to pay” कार्ड प्रिंट करें।',
  ],
  about:
    'पेमेंट लेने के लिए मुफ़्त UPI QR कोड बनाएँ। अपनी UPI ID (VPA) और नाम डालें, चाहें तो पक्की रकम और नोट भी, फिर QR को PNG या SVG में डाउनलोड करें या बना-बनाया “Scan to pay” कार्ड प्रिंट करके दुकान पर लगाएँ। कोड आपके ब्राउज़र में ही बनता है।',
  faq: [
    {
      q: 'क्या यह QR सभी UPI ऐप में चलेगा?',
      a: 'हाँ। इसमें स्टैंडर्ड upi://pay लिंक होता है (UPI ID, नाम, रकम, करेंसी और नोट), जिसे Google Pay, PhonePe, Paytm, BHIM और बैंक के ऐप समझते हैं। प्रिंट करने से पहले एक बार स्कैन करके ज़रूर देख लें।',
    },
    {
      q: 'क्या रकम खाली छोड़ सकते हैं?',
      a: 'हाँ। रकम न डालने पर पैसे देने वाला अपने ऐप में खुद रकम भरता है, जो दुकान के काउंटर के लिए सबसे अच्छा है।',
    },
    {
      q: 'क्या मेरी UPI ID कहीं सेव या अपलोड होती है?',
      a: 'नहीं। QR आपके ब्राउज़र में बनता है और आपकी UPI ID या नाम कहीं नहीं भेजा जाता। जानकारी आपके डिवाइस पर ही रहती है।',
    },
  ],
  keywords: ['यूपीआई क्यूआर कोड', 'upi qr code kaise banaye', 'payment qr code banana', 'dukan ka qr code', 'google pay qr code', 'phonepe qr code kaise banaye', 'paytm qr', 'scan to pay', 'पेमेंट क्यूआर कोड', 'दुकान के लिए क्यूआर कोड'],
  ui: {
    'Payment details': 'पेमेंट की जानकारी',
    'Your UPI ID, e.g. #@ybl or shop@okhdfcbank': 'आपकी UPI ID, जैसे #@ybl या shop@okhdfcbank',
    'Payee name': 'पैसे पाने वाले का नाम',
    'Name shown to the payer': 'पैसे देने वाले को दिखने वाला नाम',
    'Amount (₹, optional)': 'रकम (₹, ज़रूरी नहीं)',
    'Leave empty to let the payer enter it': 'खाली छोड़ें तो सामने वाला खुद भरेगा',
    'Note / purpose (optional)': 'नोट / किस लिए (ज़रूरी नहीं)',
    'e.g. Order ##': 'जैसे Order ##',
    'Advanced (merchant fields)': 'एडवांस्ड (मर्चेंट के लिए)',
    'Transaction reference (tr)': 'ट्रांज़ैक्शन रेफ़रेंस (tr)',
    'Your own order/invoice ID. Merchants only.': 'आपकी अपनी ऑर्डर/इनवॉइस ID। सिर्फ़ मर्चेंट के लिए।',
    'Merchant category code (mc)': 'मर्चेंट कैटेगरी कोड (mc)',
    '#-digit MCC, e.g. # for grocery. Merchants only.': '# अंकों का MCC, जैसे किराना के लिए #। सिर्फ़ मर्चेंट के लिए।',
    'QR colour': 'QR का रंग',
    'Error correction': 'एरर करेक्शन',
    'Low (#%)': 'कम (#%)',
    'Medium (#%)': 'मीडियम (#%)',
    'Quartile (#%)': 'ज़्यादा (#%)',
    'High (#%)': 'सबसे ज़्यादा (#%)',
    'Your UPI QR code': 'आपका UPI QR कोड',
    'QR code': 'QR कोड',
    'Printable card': 'प्रिंट करने वाला कार्ड',
    'Card (PNG)': 'कार्ड (PNG)',
    'Print card': 'कार्ड प्रिंट करें',
    'UPI payment link': 'UPI पेमेंट लिंक',
    'Test the code by scanning it with your own UPI app before printing or sharing: the app should show the correct name and UPI ID. The QR is created in your browser; nothing is sent anywhere.':
      'प्रिंट या शेयर करने से पहले अपने UPI ऐप से स्कैन करके देख लें: ऐप में सही नाम और UPI ID दिखनी चाहिए। QR आपके ब्राउज़र में बनता है; कुछ भी कहीं नहीं भेजा जाता।',
    'Enter your UPI ID.': 'अपनी UPI ID डालें।',
    'That UPI ID does not look valid. It should look like name@bank (letters, digits, dots, hyphens or underscores before @).':
      'यह UPI ID सही नहीं लग रही। यह name@bank जैसी होनी चाहिए (@ से पहले अक्षर, अंक, डॉट, हाइफ़न या अंडरस्कोर)।',
    'Enter the payee name (many UPI apps require it).': 'पैसे पाने वाले का नाम डालें (कई UPI ऐप में यह ज़रूरी होता है)।',
    'Amount cannot be negative.': 'रकम माइनस में नहीं हो सकती।',
    'Use at most # decimals for the amount.': 'रकम में दशमलव के बाद ज़्यादा से ज़्यादा # अंक रखें।',
    'Merchant category code must be # digits.': 'मर्चेंट कैटेगरी कोड # अंकों का होना चाहिए।',
    'Most UPI apps limit a single payment to ₹# (higher only for some categories). The payer may not be able to pay this amount in one go.':
      'ज़्यादातर UPI ऐप में एक बार में ₹# तक ही पेमेंट होता है (इससे ज़्यादा सिर्फ़ कुछ कैटेगरी में)। हो सकता है सामने वाला यह रकम एक बार में न दे पाए।',
  },
} satisfies ToolText;
