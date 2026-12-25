import type { ToolText } from '../../types';

export default {
  name: 'HEIC को JPG में बदलें',
  description: 'iPhone की HEIC/HEIF फ़ोटो को ब्राउज़र में ही JPG में बदलें। कई फ़ोटो एक साथ बदलें, कुछ भी अपलोड किए बिना।',
  steps: [
    'iPhone या iPad की HEIC फ़ोटो चुनें। कई फ़ोटो एक साथ भी चुन सकते हैं।',
    'फ़ोटो अपने-आप JPG में बदल जाती है। चाहें तो क्वालिटी कम-ज़्यादा करें।',
    'JPG डाउनलोड करें, या सारी फ़ोटो एक ZIP में लें।',
  ],
  about:
    'iPhone और iPad की फ़ोटो अक्सर HEIC फ़ॉर्मैट में होती हैं, जो हर जगह नहीं खुलतीं। यह टूल उन्हें JPG में बदल देता है। पहली बार बदलते समय करीब 1 MB का एक छोटा हिस्सा लोड होता है। जिस HEIC फ़ाइल में एक से ज़्यादा फ़ोटो हों, उसकी मुख्य फ़ोटो ली जाती है।',
  faq: [
    {
      q: 'एक HEIC फ़ाइल में कई फ़ोटो हों तो क्या होगा?',
      a: 'बर्स्ट या कई फ़ोटो वाली HEIC फ़ाइल में से उसकी मुख्य फ़ोटो ली जाती है और वही JPG में बदलती है।',
    },
    {
      q: 'क्या मेरी फ़ोटो कहीं अपलोड होती है?',
      a: 'नहीं। फ़ोटो आपके डिवाइस पर ही JPG में बदलती है और कहीं नहीं भेजी जाती।',
    },
  ],
  keywords: [
    'heic ko jpg me badalna',
    'heic photo kaise khole',
    'iphone photo jpg me kaise kare',
    'heic to jpeg hindi',
    'iphone ki photo nahi khul rahi',
    'heif converter',
    'आईफोन फोटो को जेपीजी में बदलें',
    'HEIC से JPG',
    'HEIC फ़ोटो कैसे खोलें',
  ],
  ui: {
    'Previous image': 'पिछली फ़ोटो',
    'Next image': 'अगली फ़ोटो',
    'Background (for transparent areas)': 'बैकग्राउंड (पारदर्शी हिस्से के लिए)',
    'Could not decode this image. The format may not be supported by your browser.': 'यह फ़ोटो नहीं खुल पाई। हो सकता है आपका ब्राउज़र इस फ़ॉर्मैट को न समझता हो।',
    'Drop iPhone HEIC photos here or click to choose': 'iPhone की HEIC फ़ोटो यहाँ छोड़ें या क्लिक करके चुनें',
    'HEIC and HEIF from iPhone and iPad · Many files at once · Converted on your device, never uploaded':
      'iPhone और iPad की HEIC और HEIF फ़ोटो · कई फ़ाइलें एक साथ · आपके डिवाइस पर ही बदलती हैं, अपलोड नहीं होतीं',
    'The HEIC decoder (about # MB) loads the first time you convert. Burst/multi-image HEIC files use their main image.':
      'HEIC खोलने वाला हिस्सा (करीब # MB) पहली बार बदलते समय लोड होता है। बर्स्ट या कई फ़ोटो वाली HEIC फ़ाइल में से मुख्य फ़ोटो ली जाती है।',
    Saved: 'बचत',
    'Larger by': 'साइज़ बढ़ा',
    '# B smaller': '# B कम',
    '# KB smaller': '# KB कम',
    '# MB smaller': '# MB कम',
    '# B bigger': '# B ज़्यादा',
    '# KB bigger': '# KB ज़्यादा',
    '# MB bigger': '# MB ज़्यादा',
    'Result preview': 'तैयार फ़ोटो का प्रीव्यू',
    'Download this file': 'यह फ़ाइल डाउनलोड करें',
    'Opening # images…': '# फ़ोटो खुल रही हैं…',
    'Opening images… #/#': 'फ़ोटो खुल रही हैं… #/#',
    'Working…': 'काम चल रहा है…',
    'Could not encode image': 'फ़ोटो सेव नहीं हो पाई',
    'That file type is not supported here': 'यहाँ इस तरह की फ़ाइल नहीं चलती',
  },
} satisfies ToolText;
