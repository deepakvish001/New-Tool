import type { ToolText } from '../../types';
import { EXAM_FORM_UI } from '../exam-form-ui';

export default {
  name: 'IBPS फ़ोटो और सिग्नेचर रिसाइज़र',
  description: 'IBPS फ़ॉर्म के लिए फ़ोटो, सिग्नेचर, बाएँ अंगूठे का निशान और हाथ से लिखा डिक्लेरेशन सही पिक्सेल और KB में तैयार करें।',
  steps: [
    'जो फ़ाइल बनानी है उसका टैब चुनें: फ़ोटो, सिग्नेचर, बायाँ अंगूठा या डिक्लेरेशन। फिर अपनी तस्वीर उस पर डालें।',
    'क्रॉप बॉक्स को खींचकर सही जगह रखें। उसका आकार पहले से फ़ॉर्म के साइज़ के हिसाब से है।',
    'लिमिट अपने नोटिफ़िकेशन से मिला लें। कुछ अलग हो तो यहीं बदल दें।',
    'जब हर जाँच में “पास” दिखे, तो JPG डाउनलोड करें या सारी फ़ाइलें एक ZIP में ले लें।',
  ],
  about:
    'IBPS के चारों अपलोड एक ही जगह: फ़ोटो 200 × 230 px, सिग्नेचर 140 × 60 px, बाएँ अंगूठे का निशान 240 × 240 px और डिक्लेरेशन 800 × 400 px। हर टैब पूरा करें, फिर पूरा सेट एक ZIP में डाउनलोड कर लें।',
  faq: [
    {
      q: 'मेरा 140 × 60 वाला सिग्नेचर 10 KB से कम का है। अब क्या होगा?',
      a: 'इतनी छोटी तस्वीर अक्सर सबसे अच्छी क्वालिटी पर भी 10 KB से कम ही रहती है। ऐसे में टूल फ़ाइल में एक न दिखने वाला JPEG कमेंट जोड़ देता है, जिससे 10 KB की कम से कम लिमिट पूरी हो जाती है और तस्वीर नहीं बदलती।',
    },
    {
      q: 'क्या मेरी फ़ोटो और अंगूठे का निशान कहीं अपलोड होता है?',
      a: 'नहीं। चारों फ़ाइलें आपके ब्राउज़र में, आपके अपने डिवाइस पर ही तैयार होती हैं। वे किसी सर्वर पर नहीं भेजी जातीं।',
    },
  ],
  keywords: [
    'ibps photo size', 'ibps signature size', 'ibps po photo resize', 'ibps clerk signature 140x60', 'left thumb impression kaise banaye', 'handwritten declaration size', 'bank form photo 50 kb',
    'आईबीपीएस फ़ोटो साइज़', 'अंगूठे का निशान साइज़', 'बैंक फ़ॉर्म फ़ोटो सिग्नेचर',
  ],
  ui: {
    ...EXAM_FORM_UI,
    'Left thumb': 'बायाँ अंगूठा',
    Declaration: 'डिक्लेरेशन',
    'Sign in black ink on white paper. Signatures in capital letters are normally rejected.':
      'सफ़ेद काग़ज़ पर काली स्याही से सिग्नेचर करें। कैपिटल लेटर में किए गए सिग्नेचर आम तौर पर रिजेक्ट हो जाते हैं।',
    'Use a clear left thumb impression in black or blue ink on white paper.': 'सफ़ेद काग़ज़ पर काली या नीली स्याही से बाएँ अंगूठे का साफ़ निशान लगाएँ।',
    'Drop your left thumb here or click to choose': 'बाएँ अंगूठे का निशान यहाँ छोड़ें या क्लिक करके चुनें',
    'Download left thumb': 'अंगूठे का निशान डाउनलोड करें',
    'Left thumb preview': 'अंगूठे के निशान का प्रीव्यू',
    'Write the declaration text from the notification yourself, in English, in running handwriting.':
      'नोटिफ़िकेशन में दिया गया डिक्लेरेशन अपने हाथ से, अंग्रेज़ी में, मिलाकर लिखने वाली (running) लिखावट में लिखें।',
    'Drop your declaration here or click to choose': 'अपना डिक्लेरेशन यहाँ छोड़ें या क्लिक करके चुनें',
    'Download declaration': 'डिक्लेरेशन डाउनलोड करें',
    'Declaration preview': 'डिक्लेरेशन का प्रीव्यू',
    'IBPS forms also take a live webcam photo. That is captured in the form itself.': 'IBPS के फ़ॉर्म में वेबकैम से लाइव फ़ोटो भी ली जाती है। वह फ़ॉर्म के अंदर ही खिंचती है।',
    'The photo should be # × # cm in print; # × # px is the preferred upload size.': 'प्रिंट में फ़ोटो # × # cm की होनी चाहिए; अपलोड के लिए # × # px साइज़ बेहतर माना गया है।',
    'IBPS PO/MT and Clerk (CRP XVI) # notifications': 'IBPS PO/MT और Clerk (CRP XVI) # के नोटिफ़िकेशन',
    'Yes, all four sizes and KB limits match the scanning guidelines in both notifications.': 'हाँ, चारों साइज़ और KB लिमिट दोनों नोटिफ़िकेशन की स्कैनिंग गाइडलाइन से मेल खाते हैं।',
  },
} satisfies ToolText;
