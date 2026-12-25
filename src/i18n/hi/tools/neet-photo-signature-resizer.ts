import type { ToolText } from '../../types';
import { EXAM_FORM_UI } from '../exam-form-ui';

export default {
  name: 'NEET फ़ोटो और सिग्नेचर रिसाइज़र',
  description: 'NEET फ़ॉर्म की पासपोर्ट फ़ोटो, पोस्टकार्ड फ़ोटो, सिग्नेचर और उँगलियों के निशान की फ़ाइल NTA की साइज़ लिमिट में बनाएँ।',
  steps: [
    'जो फ़ाइल बनानी है उसका टैब चुनें और अपनी तस्वीर उस पर डालें।',
    'क्रॉप बॉक्स को खींचकर सही जगह रखें। उसका आकार पहले से सेट है।',
    'लिमिट अपने बुलेटिन से मिला लें। कुछ अलग हो तो यहीं बदल दें।',
    'जब हर जाँच में “पास” दिखे, तो JPG डाउनलोड करके फ़ॉर्म में अपलोड करें।',
  ],
  about:
    'NEET UG के आवेदन में काम आने वाली इमेज फ़ाइलें यहाँ बनती हैं: पासपोर्ट फ़ोटो और 4 × 6 इंच की पोस्टकार्ड फ़ोटो 10–200 KB में, सिग्नेचर 10–100 KB में, और उँगलियों व अंगूठे के निशान की शीट 10–200 KB में।',
  faq: [
    {
      q: 'NEET में पोस्टकार्ड साइज़ फ़ोटो क्या होती है?',
      a: 'यह सफ़ेद बैकग्राउंड वाली 4 × 6 इंच की रंगीन फ़ोटो होती है। इसके लिए नई फ़ोटो लें जिसमें सिर के आसपास ज़्यादा जगह हो। पासपोर्ट फ़ोटो को बड़ा करने से वह धुँधली हो जाती है।',
    },
    {
      q: 'क्या मेरी फ़ोटो और उँगलियों के निशान कहीं भेजे जाते हैं?',
      a: 'नहीं। सारी फ़ाइलें आपके अपने फ़ोन या कंप्यूटर पर, ब्राउज़र के अंदर ही बनती हैं। कुछ भी अपलोड नहीं होता।',
    },
  ],
  keywords: [
    'neet photo size', 'neet signature size', 'neet postcard size photo', 'postcard size photo kaise banaye', '4x6 photo neet', 'neet thumb impression', 'neet form photo resize',
    'नीट फ़ोटो साइज़', 'पोस्टकार्ड साइज़ फ़ोटो', 'नीट सिग्नेचर साइज़', 'उँगलियों के निशान',
  ],
  ui: {
    ...EXAM_FORM_UI,
    'Postcard photo': 'पोस्टकार्ड फ़ोटो',
    'Fingers and thumb': 'उँगलियाँ और अंगूठा',
    'About #% of the image should be the face, with both ears visible, on a white background.':
      'इमेज के करीब #% हिस्से में चेहरा होना चाहिए, दोनों कान दिखने चाहिए और बैकग्राउंड सफ़ेद होना चाहिए।',
    'Drop your postcard photo here or click to choose': 'अपनी पोस्टकार्ड फ़ोटो यहाँ छोड़ें या क्लिक करके चुनें',
    'Download postcard photo': 'पोस्टकार्ड फ़ोटो डाउनलोड करें',
    'Postcard photo preview': 'पोस्टकार्ड फ़ोटो का प्रीव्यू',
    'Photograph the sheet with your left and right hand finger and thumb impressions as the bulletin shows.':
      'बुलेटिन में दिखाए तरीके से बाएँ और दाएँ हाथ की उँगलियों और अंगूठे के निशान वाली शीट की फ़ोटो लें।',
    'Drop your fingers and thumb here or click to choose': 'उँगलियों और अंगूठे के निशान की फ़ोटो यहाँ छोड़ें या क्लिक करके चुनें',
    'Download fingers and thumb': 'निशान की फ़ाइल डाउनलोड करें',
    'Fingers and thumb preview': 'उँगलियों और अंगूठे के निशान का प्रीव्यू',
    '# × # in (# × # px at # DPI)': '# × # इंच (# × # px, # DPI पर)',
    'The form also captures a live photo. The # upload list does not include a postcard photo, but the bulletin tells candidates to keep postcard size prints.':
      'फ़ॉर्म में लाइव फ़ोटो भी ली जाती है। # की अपलोड लिस्ट में पोस्टकार्ड फ़ोटो नहीं है, लेकिन बुलेटिन में उम्मीदवारों को पोस्टकार्ड साइज़ के प्रिंट अपने पास रखने को कहा गया है।',
    'Earlier cycles used #–# KB or #–# KB for the signature. A file of #–# KB fits all of them.':
      'पिछले सालों में सिग्नेचर की लिमिट #–# KB या #–# KB थी। #–# KB की फ़ाइल इन सब में चल जाती है।',
    'Only the KB limits are fixed for the fingerprint sheet. The pixel size here is a practical default.':
      'उँगलियों के निशान की शीट के लिए सिर्फ़ KB लिमिट तय है। यहाँ जो पिक्सेल साइज़ है, वह हमने अपनी तरफ़ से एक ठीक-ठाक साइज़ रखा है।',
    'NEET (UG) # information bulletin (NTA)': 'NEET (UG) # का इन्फ़ॉर्मेशन बुलेटिन (NTA)',
    'Yes for the passport photo, signature and finger impressions. The postcard photo limit is from exam guides.':
      'पासपोर्ट फ़ोटो, सिग्नेचर और उँगलियों के निशान के लिए: हाँ। पोस्टकार्ड फ़ोटो की लिमिट एग्ज़ाम गाइड से ली गई है।',
  },
} satisfies ToolText;
