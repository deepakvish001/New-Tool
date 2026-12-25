import type { ToolText } from '../../types';
import { EXAM_FORM_UI } from '../exam-form-ui';

export default {
  name: 'CTET फ़ोटो और सिग्नेचर रिसाइज़र',
  description: 'CTET फ़ॉर्म के लिए 3.5 × 4.5 cm की फ़ोटो 10–100 KB में और 3.5 × 1.5 cm का सिग्नेचर 3–30 KB में बनाएँ।',
  steps: [
    'फ़ोटो या सिग्नेचर का टैब चुनें और अपनी फ़ाइल उस पर डालें।',
    'क्रॉप बॉक्स को खींचकर सही जगह रखें। उसका आकार पहले से फ़ॉर्म के साइज़ के हिसाब से है।',
    'लिमिट अपने बुलेटिन से मिला लें। कुछ अलग हो तो यहीं बदल दें।',
    'जब हर जाँच में “पास” दिखे, तो JPG डाउनलोड करके फ़ॉर्म में अपलोड करें।',
  ],
  about:
    'CTET में फ़ोटो की फ़ाइल NTA की ज़्यादातर परीक्षाओं से छोटी चाहिए: 200 KB की जगह 100 KB तक। यहाँ वही कम वाली लिमिट और CBSE के फ़ॉर्म वाला 3.5 × 1.5 cm का सिग्नेचर साइज़ पहले से सेट है।',
  faq: [
    {
      q: 'क्या UGC NET वाली फ़ोटो CTET में लगा सकते हैं?',
      a: 'सिर्फ़ तब, जब वह 100 KB या उससे कम की हो। उसे यहाँ डालें, टूल उसे CTET की लिमिट के अंदर फिर से सेव कर देगा।',
    },
    {
      q: 'क्या मेरी फ़ाइलें कहीं अपलोड होती हैं?',
      a: 'नहीं। फ़ोटो और सिग्नेचर आपके फ़ोन या कंप्यूटर पर ही, ब्राउज़र के अंदर तैयार होते हैं। वे किसी सर्वर पर नहीं जाते।',
    },
  ],
  keywords: [
    'ctet photo size', 'ctet signature size', 'ctet photo 100 kb', 'ctet signature 3 to 30 kb', 'ctet form photo kaise banaye', 'tet photo resize', 'photo 100 kb me kaise kare',
    'सीटेट फ़ोटो साइज़', 'सीटेट सिग्नेचर साइज़', 'सीटीईटी फ़ॉर्म फ़ोटो',
  ],
  ui: {
    ...EXAM_FORM_UI,
    'Only JPG or JPEG is accepted. PNG and PDF uploads are a common reason for errors.': 'सिर्फ़ JPG या JPEG चलता है। PNG और PDF अपलोड करने से अक्सर एरर आता है।',
    'CTET September # information bulletin (CBSE)': 'CTET सितंबर # का इन्फ़ॉर्मेशन बुलेटिन (CBSE)',
    'Yes, both sizes and KB limits.': 'हाँ, दोनों साइज़ और KB लिमिट।',
  },
} satisfies ToolText;
