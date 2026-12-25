import type { ToolText } from '../../types';

export default {
  name: 'PNG को JPG में बदलें',
  description: 'PNG फ़ोटो को अपने ब्राउज़र में ही JPG में बदलें। क्वालिटी और पारदर्शी हिस्से का रंग आप खुद चुनें।',
  steps: [
    'एक या कई PNG फ़ोटो चुनें।',
    'क्वालिटी तय करें। फ़ोटो में पारदर्शी हिस्सा हो तो उसके लिए रंग चुनें।',
    'प्रीव्यू और नया साइज़ देखकर JPG डाउनलोड करें। कई फ़ोटो हों तो सब एक ZIP में लें।',
  ],
  about:
    'बहुत से फ़ॉर्म सिर्फ़ JPG फ़ोटो लेते हैं। यह टूल PNG को JPG में बदल देता है, एक फ़ोटो हो या बहुत सारी। JPG में पारदर्शी हिस्सा नहीं होता, इसलिए वहाँ आपका चुना हुआ रंग भर जाता है। दूसरे फ़ॉर्मैट की फ़ोटो भी यहाँ चल जाती हैं।',
  faq: [
    {
      q: 'पारदर्शी बैकग्राउंड वाली PNG का क्या होगा?',
      a: 'JPG में पारदर्शी हिस्सा नहीं हो सकता, इसलिए वहाँ आपका चुना हुआ बैकग्राउंड रंग भर जाता है। पहले से सफ़ेद रंग चुना रहता है।',
    },
    {
      q: 'क्या मेरी फ़ोटो कहीं अपलोड होती है?',
      a: 'नहीं। फ़ोटो आपके ब्राउज़र में ही बदलती है और आपके डिवाइस पर ही रहती है।',
    },
  ],
  keywords: [
    'png ko jpg me badalna',
    'png to jpg kaise kare',
    'png se jpeg',
    'photo ko jpg me convert kare',
    'screenshot ko jpg me badle',
    'png jpg converter hindi',
    'पीएनजी को जेपीजी में बदलें',
    'PNG से JPG',
    'फोटो को जेपीजी में बदलना',
  ],
  ui: {
    'Background (for transparent areas)': 'बैकग्राउंड (पारदर्शी हिस्से के लिए)',
    'Previous image': 'पिछली फ़ोटो',
    'Next image': 'अगली फ़ोटो',
    'Could not decode this image. The format may not be supported by your browser.': 'यह फ़ोटो नहीं खुल पाई। हो सकता है आपका ब्राउज़र इस फ़ॉर्मैट को न समझता हो।',
    'Drop PNG images here or click to choose': 'PNG फ़ोटो यहाँ छोड़ें या क्लिक करके चुनें',
    'Convert one or many PNG files at once · Other image types work too · Nothing is uploaded':
      'एक या कई PNG फ़ाइलें एक साथ बदलें · दूसरे फ़ॉर्मैट की फ़ोटो भी चलती हैं · कुछ भी अपलोड नहीं होता',
    'JPG has no transparency: transparent areas are filled with the background color.': 'JPG में पारदर्शी हिस्सा नहीं होता, इसलिए वहाँ बैकग्राउंड का रंग भर जाता है।',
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
