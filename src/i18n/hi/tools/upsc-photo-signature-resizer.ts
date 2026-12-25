import type { ToolText } from '../../types';
import { EXAM_FORM_UI } from '../exam-form-ui';

export default {
  name: 'UPSC फ़ोटो और सिग्नेचर रिसाइज़र',
  description: 'UPSC के ऑनलाइन फ़ॉर्म के लिए फ़ोटो (20–200 KB) और तीन सिग्नेचर वाली इमेज (20–100 KB) सही पिक्सेल साइज़ में बनाएँ।',
  steps: [
    'फ़ोटो या सिग्नेचर का टैब चुनें और अपनी फ़ाइल उस पर डालें।',
    'क्रॉप बॉक्स को खींचकर सही जगह रखें। सिग्नेचर में तीनों सिग्नेचर बॉक्स के अंदर आने चाहिए।',
    'लिमिट अपने नोटिफ़िकेशन से मिला लें। कुछ अलग हो तो यहीं बदल दें।',
    'जब हर जाँच में “पास” दिखे, तो JPG डाउनलोड करके फ़ॉर्म में अपलोड करें।',
  ],
  about:
    'UPSC जो दो इमेज माँगता है, यह टूल वे दोनों बनाता है और उन्हें photo.jpg और signature.jpg नाम से सेव करता है। सिग्नेचर वाली इमेज आम सिग्नेचर से ज़्यादा ऊँची है, क्योंकि 2026 के निर्देशों में एक ही इमेज में एक के नीचे एक तीन सिग्नेचर माँगे गए हैं।',
  faq: [
    {
      q: 'क्या यह टूल मेरा एक सिग्नेचर तीन बार कॉपी कर सकता है?',
      a: 'नहीं। UPSC को हाथ से किए हुए तीन सिग्नेचर चाहिए। एक ही काग़ज़ पर तीन बार सिग्नेचर करें और उसे स्कैन कर लें। टूल तीनों को एक साथ क्रॉप और रिसाइज़ कर देगा।',
    },
    {
      q: 'क्या मेरी फ़ोटो और सिग्नेचर कहीं अपलोड होते हैं?',
      a: 'नहीं। सारा काम आपके ब्राउज़र में ही होता है। फ़ोटो और सिग्नेचर आपके फ़ोन या कंप्यूटर से बाहर नहीं जाते।',
    },
  ],
  keywords: [
    'upsc photo size', 'upsc signature size', 'upsc triple signature', 'upsc teen signature kaise kare', 'upsc photo resize', 'ias form photo', 'photo 200 kb me kaise kare',
    'यूपीएससी फ़ोटो साइज़', 'यूपीएससी सिग्नेचर साइज़', 'तीन सिग्नेचर एक इमेज में',
  ],
  ui: {
    ...EXAM_FORM_UI,
    'The face should fill about three quarters of the photo.': 'फ़ोटो का करीब तीन-चौथाई हिस्सा चेहरे से भरा होना चाहिए।',
    'Sign three times, one below the other, in black ink on plain white paper, then photograph or scan all three together.':
      'सादे सफ़ेद काग़ज़ पर काली स्याही से एक के नीचे एक तीन बार सिग्नेचर करें, फिर तीनों की एक साथ फ़ोटो लें या स्कैन करें।',
    'No fixed pixel size (# × # px here)': 'पिक्सेल साइज़ तय नहीं है (यहाँ # × # px)',
    'The # rules ask for three signatures in one image, placed one below the other.': '# के नियमों में एक ही इमेज में एक के नीचे एक तीन सिग्नेचर माँगे गए हैं।',
    'The photo must match the live photo taken while you apply.': 'यह फ़ोटो आवेदन के समय ली गई लाइव फ़ोटो से मिलनी चाहिए।',
    'UPSC application instructions, #': 'UPSC के आवेदन निर्देश, #',
    'Not confirmed. The figures come from exam guides that quote the notice, because the notice itself could not be opened.':
      'पुष्टि नहीं हुई है। ये आँकड़े उन एग्ज़ाम गाइड से लिए गए हैं जो नोटिस का हवाला देती हैं, क्योंकि असली नोटिस खुल नहीं पाया।',
  },
} satisfies ToolText;
