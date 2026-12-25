import type { ToolText } from '../../types';
import { EXAM_FORM_UI } from '../exam-form-ui';

export default {
  name: 'PAN कार्ड फ़ोटो और सिग्नेचर रिसाइज़र',
  description: 'PAN आवेदन के लिए फ़ोटो और सिग्नेचर का साइज़ सही करें। Protean (NSDL) और UTIITSL दोनों की सेटिंग अलग-अलग तैयार है।',
  steps: [
    'जिस वेबसाइट पर आवेदन कर रहे हैं (Protean या UTIITSL) उसकी फ़ोटो या सिग्नेचर वाला टैब चुनें और फ़ाइल डालें।',
    'क्रॉप बॉक्स को खींचकर सही जगह रखें। उसका आकार पहले से सेट है।',
    'लिमिट उस वेबसाइट के निर्देशों से मिला लें। कुछ अलग हो तो यहीं बदल दें।',
    'जब हर जाँच में “पास” दिखे, तो JPG डाउनलोड करके फ़ॉर्म में अपलोड करें।',
  ],
  about:
    'PAN बनाने वाली दोनों एजेंसियाँ अलग-अलग साइज़ की इमेज माँगती हैं। Protean में 200 DPI पर 2.5 × 3.5 cm की फ़ोटो और 4.5 × 2 cm का सिग्नेचर चाहिए। फ़ोटो 20 KB से कम और सिग्नेचर 10 KB से कम का होना चाहिए। UTIITSL के बारे में बताया जाता है कि वहाँ 30 KB तक की चौकोर 213 × 213 px फ़ोटो और 60 KB तक का 400 × 200 px सिग्नेचर लगता है।',
  faq: [
    {
      q: 'मुझे कौन सा टैब चुनना है, Protean या UTIITSL?',
      a: 'जिस वेबसाइट पर आप आवेदन कर रहे हैं, उसी का। Protean की फ़ोटो खड़ी होती है और UTIITSL की चौकोर, इसलिए एक की फ़ोटो दूसरे में नहीं चलेगी।',
    },
    {
      q: 'क्या मेरी फ़ोटो और सिग्नेचर सुरक्षित हैं?',
      a: 'आपकी फ़ाइलें आपके डिवाइस पर ही रहती हैं। सारा काम ब्राउज़र के अंदर होता है और फ़ोटो या सिग्नेचर किसी सर्वर पर अपलोड नहीं होते।',
    },
  ],
  keywords: [
    'pan card photo size', 'pan card signature size', 'pan card photo resize', 'pan card ke liye photo kaise banaye', 'nsdl photo size', 'utiitsl photo 213x213', 'pan card photo 20 kb', 'pan card signature 10 kb',
    'पैन कार्ड फ़ोटो साइज़', 'पैन कार्ड सिग्नेचर साइज़', 'पैन कार्ड फ़ोटो रिसाइज़',
  ],
  ui: {
    ...EXAM_FORM_UI,
    // The common word आधार reads as Aadhaar next to PAN.
    'Based on': 'किस पर आधारित',
    'Protean photo': 'Protean फ़ोटो',
    'Protean signature': 'Protean सिग्नेचर',
    'UTIITSL photo': 'UTIITSL फ़ोटो',
    'UTIITSL signature': 'UTIITSL सिग्नेचर',
    'Drop your protean photo here or click to choose': 'Protean के लिए फ़ोटो यहाँ छोड़ें या क्लिक करके चुनें',
    'Download protean photo': 'Protean फ़ोटो डाउनलोड करें',
    'Sign in black ink inside the box area on white paper.': 'सफ़ेद काग़ज़ पर बॉक्स जितनी जगह के अंदर काली स्याही से सिग्नेचर करें।',
    'Drop your protean signature here or click to choose': 'Protean के लिए सिग्नेचर यहाँ छोड़ें या क्लिक करके चुनें',
    'Download protean signature': 'Protean सिग्नेचर डाउनलोड करें',
    'Drop your utiitsl photo here or click to choose': 'UTIITSL के लिए फ़ोटो यहाँ छोड़ें या क्लिक करके चुनें',
    'Download utiitsl photo': 'UTIITSL फ़ोटो डाउनलोड करें',
    'Drop your utiitsl signature here or click to choose': 'UTIITSL के लिए सिग्नेचर यहाँ छोड़ें या क्लिक करके चुनें',
    'Download utiitsl signature': 'UTIITSL सिग्नेचर डाउनलोड करें',
    'Protean photo preview': 'Protean फ़ोटो का प्रीव्यू',
    'Protean signature preview': 'Protean सिग्नेचर का प्रीव्यू',
    'UTIITSL photo preview': 'UTIITSL फ़ोटो का प्रीव्यू',
    'UTIITSL signature preview': 'UTIITSL सिग्नेचर का प्रीव्यू',
    'The two agencies use different sizes. Pick the tab for the website you are applying on.':
      'दोनों एजेंसियों के साइज़ अलग हैं। जिस वेबसाइट पर आवेदन कर रहे हैं, उसी का टैब चुनें।',
    'The Protean page for digital signature applications allows # KB for the photo and # KB for the signature. Its scan-based e-Sign route is reported to allow # KB each, so these files fit both.':
      'डिजिटल सिग्नेचर वाले आवेदन के लिए Protean के पेज पर फ़ोटो # KB तक और सिग्नेचर # KB तक हो सकता है। स्कैन वाले e-Sign तरीके में दोनों # KB तक चलने की बात कही जाती है, इसलिए ये फ़ाइलें दोनों में चल जाएँगी।',
    'The portals give only a maximum size. The small minimum here just avoids unreadable files.':
      'पोर्टल पर सिर्फ़ ज़्यादा से ज़्यादा साइज़ दिया गया है। यहाँ कम से कम वाली छोटी सी लिमिट सिर्फ़ इसलिए रखी है कि फ़ाइल इतनी ख़राब न हो जाए कि पढ़ी न जा सके।',
    'Aadhaar-based e-KYC applications do not need these uploads.': 'आधार वाले e-KYC आवेदन में ये फ़ाइलें अपलोड नहीं करनी पड़तीं।',
    'Protean (NSDL) and UTIITSL online PAN instructions, #': 'Protean (NSDL) और UTIITSL के ऑनलाइन PAN निर्देश, #',
    'Protean: yes for the size in cm, # DPI and KB limits. UTIITSL: no, those figures come from guides.':
      'Protean: cm वाले साइज़, # DPI और KB लिमिट के लिए हाँ। UTIITSL: नहीं, वे आँकड़े गाइड से लिए गए हैं।',
    'the Protean or UTIITSL PAN page you are using': 'Protean या UTIITSL का वह PAN पेज जिस पर आप आवेदन कर रहे हैं',
  },
} satisfies ToolText;
