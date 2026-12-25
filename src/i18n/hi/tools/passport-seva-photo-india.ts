import type { ToolText } from '../../types';
import { EXAM_FORM_UI } from '../exam-form-ui';

export default {
  name: 'भारतीय पासपोर्ट फ़ोटो (Passport Seva)',
  description: 'भारतीय पासपोर्ट के आवेदन के लिए फ़ोटो को 630 × 810 px और 250 KB से कम में क्रॉप करें। सिर के साइज़ की गाइड भी साथ में है।',
  steps: [
    'सादी, हल्के रंग की दीवार के सामने सीधे देखते हुए ली गई ताज़ा फ़ोटो डालें।',
    'क्रॉप बॉक्स को तब तक खिसकाएँ जब तक सिर डैश वाली लाइनों के बीच न आ जाए।',
    'प्रीव्यू के नीचे साइज़, KB और बैकग्राउंड के नतीजे देखें।',
    'JPG डाउनलोड करें और जमा करने से पहले सरकारी वेबसाइट के फ़ोटो वाले पेज से मिला लें।',
  ],
  about:
    'यह टूल ICAO के उन फ़ोटो नियमों पर चलता है जो विदेश में भारतीय दूतावासों और मिशनों ने 2025 के आखिर में जारी किए थे: 630 × 810 पिक्सेल, सफ़ेद बैकग्राउंड और फ़्रेम के 80–85% हिस्से में चेहरा। डैश वाली गाइड दिखाती है कि ठोड़ी और सिर का ऊपरी सिरा कहाँ आना चाहिए।',
  faq: [
    {
      q: 'क्या पासपोर्ट सेवा केंद्र में डिजिटल फ़ोटो देनी पड़ती है?',
      a: 'भारत में आम तौर पर केंद्र के काउंटर पर ही आपकी फ़ोटो खींची जाती है। विदेश में भारतीय मिशन से आवेदन करने वालों को, और छोटे बच्चों जैसे कुछ मामलों में, अपनी ICAO फ़ोटो खुद देनी होती है।',
    },
    {
      q: 'क्या मेरी फ़ोटो कहीं अपलोड होती है?',
      a: 'नहीं। फ़ोटो आपके डिवाइस पर, ब्राउज़र के अंदर ही क्रॉप और सेव होती है। वह किसी सर्वर पर नहीं जाती।',
    },
  ],
  keywords: [
    'passport photo size india', 'passport seva photo', 'passport photo kaise banaye', '630x810 photo', 'passport ke liye photo', 'icao photo india', 'passport photo 250 kb',
    'पासपोर्ट फ़ोटो साइज़', 'पासपोर्ट साइज़ फ़ोटो बनाना', 'पासपोर्ट सेवा फ़ोटो',
  ],
  ui: {
    ...EXAM_FORM_UI,
    'Face straight to the camera, eyes open, mouth closed, no glasses, plain white background.':
      'चेहरा सीधा कैमरे की तरफ़, आँखें खुली, मुँह बंद, चश्मा नहीं और बैकग्राउंड सादा सफ़ेद।',
    'Fit the head, chin to crown, between the dashed lines.': 'ठोड़ी से सिर के ऊपरी सिरे तक पूरा सिर डैश वाली लाइनों के बीच रखें।',
    'Head and top of shoulders should fill #–#% of the photo.': 'सिर और कंधों का ऊपरी हिस्सा फ़ोटो के #–#% हिस्से में होना चाहिए।',
    'The # KB maximum comes from portal guides, not from the embassy notices.': '# KB की ज़्यादा से ज़्यादा लिमिट पोर्टल की गाइड से ली गई है, दूतावास के नोटिस से नहीं।',
    'Do not use beauty filters or edit your face. Heavily edited photos can be refused.':
      'ब्यूटी फ़िल्टर न लगाएँ और चेहरे में एडिटिंग न करें। ज़्यादा एडिट की हुई फ़ोटो रिजेक्ट हो सकती है।',
    'Indian mission ICAO photo guidelines, late #': 'भारतीय मिशन की ICAO फ़ोटो गाइडलाइन, # के आखिर की',
    'Yes for # × # px, the white background and #–#% face size. No for the #–# KB range.':
      'हाँ: # × # px, सफ़ेद बैकग्राउंड और चेहरे का #–#% साइज़। नहीं: #–# KB की लिमिट।',
  },
} satisfies ToolText;
