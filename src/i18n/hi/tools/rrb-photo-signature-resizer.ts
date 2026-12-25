import type { ToolText } from '../../types';
import { EXAM_FORM_UI } from '../exam-form-ui';

export default {
  name: 'RRB रेलवे फ़ोटो और सिग्नेचर रिसाइज़र',
  description: 'RRB NTPC, Group D, ALP और Technician फ़ॉर्म के लिए सिग्नेचर 30–49 KB में बनाएँ। साथ में 35 × 45 mm फ़ोटो का टैब भी है।',
  steps: [
    'सिग्नेचर या फ़ोटो का टैब चुनें और अपनी फ़ाइल उस पर डालें।',
    'क्रॉप बॉक्स को खींचकर सही जगह रखें। उसका आकार पहले से फ़ॉर्म के साइज़ के हिसाब से है।',
    'लिमिट अपने नोटिस से मिला लें। कुछ अलग हो तो यहीं बदल दें।',
    'जब हर जाँच में “पास” दिखे, तो JPG डाउनलोड करके फ़ॉर्म में अपलोड करें।',
  ],
  about:
    'यह टूल रेलवे भर्ती बोर्ड के आवेदन के लिए है, जहाँ सिग्नेचर कम से कम 30 KB का होना चाहिए, जो दूसरे फ़ॉर्म से काफ़ी ज़्यादा है। इसमें NTPC नोटिस वाला 35 × 20 mm का सिग्नेचर बॉक्स 300 DPI पर पहले से सेट है। अगर सिग्नेचर अकेले 30 KB तक नहीं पहुँचता, तो फ़ाइल में न दिखने वाला डेटा जोड़कर साइज़ पूरा किया जाता है।',
  faq: [
    {
      q: 'मेरा सिग्नेचर कम से कम 30 KB का क्यों होना चाहिए?',
      a: 'RRB का फ़ॉर्म ज़्यादा से ज़्यादा के साथ कम से कम साइज़ भी जाँचता है। बैंक के फ़ॉर्म की तरह सिग्नेचर को 10 KB का कर देंगे तो RRB में अपलोड फ़ेल हो जाएगा।',
    },
    {
      q: 'क्या मेरी फ़ाइल किसी सर्वर पर जाती है?',
      a: 'नहीं। सिग्नेचर और फ़ोटो आपके अपने डिवाइस पर, ब्राउज़र के अंदर ही तैयार होते हैं। कुछ भी अपलोड नहीं होता।',
    },
  ],
  keywords: [
    'rrb signature size', 'railway form signature 30 to 49 kb', 'rrb ntpc photo size', 'railway group d photo signature', 'signature ka size badhana', 'signature 30 kb kaise kare', 'rrb alp photo',
    'रेलवे फ़ॉर्म फ़ोटो साइज़', 'रेलवे सिग्नेचर साइज़', 'सिग्नेचर का KB बढ़ाना',
  ],
  ui: {
    ...EXAM_FORM_UI,
    'Sign in running handwriting in black ink on white paper, not in block letters.':
      'सफ़ेद काग़ज़ पर काली स्याही से, मिलाकर लिखने वाली (running) लिखावट में सिग्नेचर करें, अलग-अलग बड़े अक्षरों में नहीं।',
    'The # RRB notices capture the photo live. Use this tab for a notice that still asks for a file.':
      '# के RRB नोटिस में फ़ोटो लाइव ली जाती है। यह टैब उस नोटिस के लिए है जिसमें अब भी फ़ोटो की फ़ाइल माँगी जाती है।',
    '# × # mm box, at least # × # px': '# × # mm का बॉक्स, कम से कम # × # px',
    '# × # mm (# × # px at # DPI)': '# × # mm (# × # px, # DPI पर)',
    'The signature box size differs by notice: # × # mm for NTPC (CEN #/#) and # × # mm for Station Master (CEN #/#). Change the width to match yours.':
      'सिग्नेचर बॉक्स का साइज़ हर नोटिस में अलग है: # × # mm NTPC (CEN #/#) के लिए, और # × # mm Station Master (CEN #/#) के लिए। चौड़ाई अपने नोटिस के हिसाब से बदल लें।',
    'The photo tab uses #–# KB as a middle value, because older notices gave different ranges.':
      'फ़ोटो वाले टैब में बीच का साइज़ #–# KB रखा गया है, क्योंकि पुराने नोटिस में अलग-अलग लिमिट दी गई थीं।',
    'This is for Railway Recruitment Board forms. For IBPS RRB (regional rural banks) use the IBPS resizer.':
      'यह रेलवे भर्ती बोर्ड के फ़ॉर्म के लिए है। IBPS RRB (क्षेत्रीय ग्रामीण बैंक) के लिए IBPS वाला रिसाइज़र इस्तेमाल करें।',
    'RRB NTPC (CEN #/#) notification': 'RRB NTPC (CEN #/#) का नोटिफ़िकेशन',
    'Signature: yes. Photo: no, because the # notice takes the photo live and gives no file limit.':
      'सिग्नेचर: हाँ। फ़ोटो: नहीं, क्योंकि # के नोटिस में फ़ोटो लाइव ली जाती है और फ़ाइल की कोई लिमिट नहीं दी गई है।',
  },
} satisfies ToolText;
