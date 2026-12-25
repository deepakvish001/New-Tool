import type { ToolText } from '../../types';

export default {
  name: 'JPG को PNG में बदलें',
  description: 'JPG फ़ोटो को अपने ब्राउज़र में ही PNG में बदलें। कई फ़ोटो एक साथ बदलें और ZIP में डाउनलोड करें।',
  steps: [
    'एक या कई JPG फ़ोटो चुनें।',
    'फ़ोटो अपने-आप PNG में बदल जाती है। प्रीव्यू और नया साइज़ देख लें।',
    'PNG डाउनलोड करें, या सारी फ़ाइलें एक ZIP में लें।',
  ],
  about:
    'फ़ोटो PNG में चाहिए? यह टूल JPG को सीधे PNG में बदल देता है, एक फ़ोटो हो या बहुत सारी। PNG में क्वालिटी कम नहीं होती, इसलिए नई फ़ाइल आम तौर पर JPG से बड़ी होती है। दूसरे फ़ॉर्मैट की फ़ोटो भी यहाँ चल जाती हैं।',
  faq: [
    {
      q: 'PNG फ़ाइल JPG से बड़ी क्यों हो गई?',
      a: 'PNG फ़ोटो की पूरी जानकारी सँभालकर रखता है, इसलिए बदली हुई फ़ाइल आम तौर पर JPG से बड़ी होती है।',
    },
    {
      q: 'क्या मेरी फ़ोटो कहीं अपलोड होती है?',
      a: 'नहीं। फ़ोटो आपके ब्राउज़र में ही बदलती है और आपके डिवाइस पर ही रहती है।',
    },
  ],
  keywords: [
    'jpg ko png me badalna',
    'jpg to png kaise kare',
    'jpeg se png',
    'photo ko png me convert kare',
    'jpg png converter hindi',
    'जेपीजी को पीएनजी में बदलें',
    'JPG से PNG',
    'फोटो को पीएनजी में बदलना',
  ],
  ui: {
    'Previous image': 'पिछली फ़ोटो',
    'Next image': 'अगली फ़ोटो',
    'Could not decode this image. The format may not be supported by your browser.': 'यह फ़ोटो नहीं खुल पाई। हो सकता है आपका ब्राउज़र इस फ़ॉर्मैट को न समझता हो।',
    'Drop JPG images here or click to choose': 'JPG फ़ोटो यहाँ छोड़ें या क्लिक करके चुनें',
    'Convert one or many JPG files at once · Other image types work too · Nothing is uploaded':
      'एक या कई JPG फ़ाइलें एक साथ बदलें · दूसरे फ़ॉर्मैट की फ़ोटो भी चलती हैं · कुछ भी अपलोड नहीं होता',
    'PNG is lossless, so the converted file is usually larger than the JPG.': 'PNG में क्वालिटी कम नहीं होती, इसलिए बदली हुई फ़ाइल आम तौर पर JPG से बड़ी होती है।',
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
