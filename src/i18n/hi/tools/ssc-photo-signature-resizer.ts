import type { ToolText } from '../../types';
import { EXAM_FORM_UI } from '../exam-form-ui';

export default {
  name: 'SSC सिग्नेचर और फ़ोटो रिसाइज़र',
  description: 'SSC CGL, CHSL, MTS और GD फ़ॉर्म के लिए सिग्नेचर को 6 × 2 cm और 10–20 KB में बनाएँ। पुराने फ़ॉर्म के लिए फ़ोटो का टैब भी है।',
  steps: [
    'सिग्नेचर या फ़ोटो का टैब चुनें और अपनी फ़ाइल उस पर डालें।',
    'क्रॉप बॉक्स को खींचकर सही जगह रखें। उसका आकार पहले से फ़ॉर्म के साइज़ के हिसाब से है।',
    'लिमिट अपने नोटिफ़िकेशन से मिला लें। कुछ अलग हो तो यहीं बदल दें।',
    'जब हर जाँच में “पास” दिखे, तो JPG डाउनलोड करके फ़ॉर्म में अपलोड करें।',
  ],
  about:
    'यह टूल स्टाफ़ सिलेक्शन कमीशन के फ़ॉर्म के लिए सिग्नेचर की फ़ाइल तैयार करता है। सिग्नेचर स्याही के पास से क्रॉप होता है, काग़ज़ सफ़ेद हो जाता है, साइज़ 6 × 2 cm रहता है और फ़ाइल 10 से 20 KB के बीच रहती है। SSC अब फ़ोटो आवेदन के अंदर ही लाइव लेता है, इसलिए फ़ोटो वाला टैब सिर्फ़ उन फ़ॉर्म के लिए है जिनमें अब भी फ़ोटो की फ़ाइल लगती है।',
  faq: [
    {
      q: 'क्या SSC CGL 2026 में फ़ोटो अपलोड करनी पड़ती है?',
      a: 'आम तौर पर नहीं। आवेदन भरते समय वेबकैम या फ़ोन के कैमरे से आपकी लाइव फ़ोटो ली जाती है। सिग्नेचर आपको JPG फ़ाइल के रूप में अपलोड करना होता है।',
    },
    {
      q: 'क्या मेरा सिग्नेचर किसी सर्वर पर जाता है?',
      a: 'नहीं। सारा काम आपके ब्राउज़र में, आपके अपने फ़ोन या कंप्यूटर पर होता है। आपकी फ़ाइल कहीं अपलोड नहीं होती।',
    },
  ],
  keywords: [
    'ssc signature size', 'ssc signature resize', 'ssc ka signature kaise banaye', 'signature 10 se 20 kb', 'ssc cgl signature 6x2 cm', 'ssc photo size kam karna',
    'ssc gd photo signature', 'एसएससी सिग्नेचर साइज़', 'एसएससी फ़ोटो साइज़', 'सिग्नेचर 20 KB में कैसे करें',
  ],
  ui: {
    ...EXAM_FORM_UI,
    'Sign in black or dark blue ink on plain white paper, then crop close to the signature.':
      'सादे सफ़ेद काग़ज़ पर काली या गहरी नीली स्याही से सिग्नेचर करें, फिर सिग्नेचर के पास से क्रॉप करें।',
    'SSC now captures the photo live in the application form. Use this tab only for a form that still asks for a photo file.':
      'SSC अब आवेदन फ़ॉर्म में ही लाइव फ़ोटो लेता है। यह टैब सिर्फ़ उस फ़ॉर्म के लिए इस्तेमाल करें जिसमें अब भी फ़ोटो की फ़ाइल माँगी जाती है।',
    'SSC takes your photo live through the webcam or the app, so the signature is normally the only image you upload.':
      'SSC आपकी फ़ोटो वेबकैम या ऐप से लाइव लेता है, इसलिए आम तौर पर आपको सिर्फ़ सिग्नेचर की इमेज अपलोड करनी होती है।',
    'The notice is reported to give about # × # cm in the main text and about # × # cm in an annexure. Change the width if the form asks for # cm.':
      'बताया जाता है कि नोटिस के मुख्य हिस्से में साइज़ करीब # × # cm है और एनेक्सचर (annexure) में करीब # × # cm। अगर फ़ॉर्म # cm माँगे तो चौड़ाई बदल दें।',
    'SSC CGL # notice (# May #)': 'SSC CGL # का नोटिस (# मई #)',
    'Not confirmed. The figures come from exam guides that quote the notice, because the notice itself could not be opened. The photo tab uses older limits.':
      'पुष्टि नहीं हुई है। ये आँकड़े उन एग्ज़ाम गाइड से लिए गए हैं जो नोटिस का हवाला देती हैं, क्योंकि असली नोटिस खुल नहीं पाया। फ़ोटो वाले टैब में पुरानी लिमिट हैं।',
  },
} satisfies ToolText;
