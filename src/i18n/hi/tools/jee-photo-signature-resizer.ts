import type { ToolText } from '../../types';
import { EXAM_FORM_UI } from '../exam-form-ui';

export default {
  name: 'JEE Main फ़ोटो और सिग्नेचर रिसाइज़र',
  description: 'JEE Main की फ़ोटो 10–200 KB और सिग्नेचर 10–100 KB के JPG में बनाएँ। क्रॉप का आकार पहले से सेट है।',
  steps: [
    'फ़ोटो या सिग्नेचर का टैब चुनें और अपनी फ़ाइल उस पर डालें।',
    'क्रॉप बॉक्स को खींचकर सही जगह रखें। फ़ोटो में सिर और कंधों के पास से क्रॉप करें।',
    'लिमिट अपने बुलेटिन से मिला लें। कुछ अलग हो तो यहीं बदल दें।',
    'जब हर जाँच में “पास” दिखे, तो JPG डाउनलोड करके फ़ॉर्म में अपलोड करें।',
  ],
  about:
    'यह टूल JEE Main के फ़ॉर्म के लिए फ़ोटो और सिग्नेचर के JPG 300 DPI पर बनाता है। फ़ोटो 3.5 × 4.5 cm में क्रॉप होती है, और अगर पीछे की दीवार का रंग ज़रूरत जितना हल्का न हो, तो बैकग्राउंड की जाँच आपको बता देती है।',
  faq: [
    {
      q: 'फ़ोटो में चेहरा कितने हिस्से में होना चाहिए?',
      a: 'NTA के मुताबिक करीब 80% हिस्से में चेहरा होना चाहिए, कान दिखने चाहिए और बैकग्राउंड सफ़ेद होना चाहिए। इसलिए सिर और कंधों के पास से क्रॉप करें।',
    },
    {
      q: 'क्या मेरी फ़ोटो किसी सर्वर पर अपलोड होती है?',
      a: 'नहीं। फ़ोटो और सिग्नेचर आपके अपने डिवाइस पर, ब्राउज़र के अंदर ही तैयार होते हैं और कहीं भेजे नहीं जाते।',
    },
  ],
  keywords: [
    'jee main photo size', 'jee main signature size', 'jee photo resize', 'jee form photo kaise banaye', 'jee signature 10 to 100 kb', 'photo 200 kb se kam karna', 'nta photo size',
    'जेईई फ़ोटो साइज़', 'जेईई मेन सिग्नेचर साइज़', 'जेईई फ़ॉर्म फ़ोटो',
  ],
  ui: {
    ...EXAM_FORM_UI,
    'About #% of the image should be the face, with both ears visible, on a white background.':
      'इमेज के करीब #% हिस्से में चेहरा होना चाहिए, दोनों कान दिखने चाहिए और बैकग्राउंड सफ़ेद होना चाहिए।',
    'Some guides still quote #–# KB for the signature. A file of #–# KB satisfies both.':
      'कुछ गाइड में अब भी सिग्नेचर के लिए #–# KB लिखा है। #–# KB की फ़ाइल दोनों में चल जाती है।',
    'The form also captures a live photo.': 'फ़ॉर्म में लाइव फ़ोटो भी ली जाती है।',
    'JEE Advanced has its own form and may use other limits.': 'JEE Advanced का फ़ॉर्म अलग होता है और उसकी लिमिट भी अलग हो सकती है।',
    'JEE (Main) # information bulletin (NTA)': 'JEE (Main) # का इन्फ़ॉर्मेशन बुलेटिन (NTA)',
    'Yes for the KB limits, which are the same in the # bulletin. The bulletin gives no size in cm; # × # cm and # × # cm are the usual shapes.':
      'KB लिमिट के लिए: हाँ, # के बुलेटिन में भी यही हैं। बुलेटिन में cm वाला साइज़ नहीं दिया गया है; # × # cm और # × # cm आम तौर पर चलने वाले आकार हैं।',
  },
} satisfies ToolText;
