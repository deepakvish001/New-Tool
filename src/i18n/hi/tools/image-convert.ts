import type { ToolText } from '../../types';

export default {
  name: 'फ़ोटो का फ़ॉर्मैट बदलें',
  description: 'फ़ोटो को JPG, PNG, WebP, AVIF, GIF और BMP में बदलें। iPhone की HEIC फ़ोटो भी चलती है। कई फ़ोटो एक साथ, ZIP में डाउनलोड।',
  steps: [
    'एक या कई फ़ोटो चुनें।',
    'जो फ़ॉर्मैट चाहिए वह चुनें, जैसे JPG, PNG या WebP।',
    'ज़रूरत हो तो क्वालिटी और पारदर्शी हिस्से का रंग तय करें।',
    'फ़ोटो डाउनलोड करें, या सारी फ़ोटो एक ZIP में लें।',
  ],
  about:
    'जो फ़ोटो आपके ब्राउज़र में खुल जाती है, उसे आप JPG, PNG, WebP, AVIF, GIF या BMP में बदल सकते हैं। HEIC/HEIF फ़ोटो और ICO आइकन भी चलते हैं। एक फ़ोटो हो या सैकड़ों, सब एक साथ बदल जाती हैं। JPG जैसे फ़ॉर्मैट में क्वालिटी आप खुद चुनते हैं और सब कुछ एक ZIP फ़ाइल में डाउनलोड कर सकते हैं।',
  faq: [
    {
      q: 'क्या फ़ोटो AVIF में बदल सकती है?',
      a: 'हाँ, पर तभी जब आपका ब्राउज़र AVIF बना सकता हो। अगर नहीं बना सकता, तो AVIF का विकल्प बंद दिखेगा। तब WebP ले सकते हैं। उसकी फ़ाइल भी छोटी होती है और वह ज़्यादातर जगह चलता है।',
    },
    {
      q: 'JPG में बदलने पर पारदर्शी हिस्से का क्या होता है?',
      a: 'JPG में पारदर्शी हिस्सा सेव नहीं हो सकता, इसलिए वहाँ आपका चुना हुआ रंग भर जाता है। पहले से सफ़ेद रंग चुना रहता है।',
    },
    {
      q: 'क्या मेरी फ़ोटो कहीं अपलोड होती है?',
      a: 'नहीं। फ़ोटो आपके ब्राउज़र में ही बदलती है और आपके डिवाइस पर ही रहती है।',
    },
  ],
  keywords: [
    'photo ka format badalna',
    'image converter hindi',
    'photo ko jpg me badle',
    'photo ko png me kaise kare',
    'webp ko jpg me badalna',
    'heic photo convert',
    'jpeg converter',
    'फ़ोटो का फ़ॉर्मेट बदलना',
    'फोटो कन्वर्टर',
    'फोटो को जेपीजी में बदलें',
    'इमेज कन्वर्टर',
  ],
  ui: {
    'Drop images here or click to choose': 'फ़ोटो यहाँ छोड़ें या क्लिक करके चुनें',
    'JPG, PNG, WebP, AVIF, GIF, BMP, SVG, HEIC, ICO · Paste with Ctrl+V · Images never leave your device':
      'JPG, PNG, WebP, AVIF, GIF, BMP, SVG, HEIC, ICO · Ctrl+V से पेस्ट करें · फ़ोटो आपके डिवाइस से बाहर नहीं जातीं',
    'Background (for transparent areas)': 'बैकग्राउंड (पारदर्शी हिस्से के लिए)',
    'Previous image': 'पिछली फ़ोटो',
    'Next image': 'अगली फ़ोटो',
    'Could not decode this image. The format may not be supported by your browser.': 'यह फ़ोटो नहीं खुल पाई। हो सकता है आपका ब्राउज़र इस फ़ॉर्मैट को न समझता हो।',
    'JPG (JPEG)': 'JPG (JPEG)',
    'AVIF (not supported by this browser)': 'AVIF (इस ब्राउज़र में नहीं बनती)',
    'WebP (not supported by this browser)': 'WebP (इस ब्राउज़र में नहीं बनती)',
    GIF: 'GIF',
    BMP: 'BMP',
    'AVIF output depends on your browser. Converting to JPG or BMP fills transparent areas with the background color.':
      'AVIF फ़ाइल बनेगी या नहीं, यह आपके ब्राउज़र पर निर्भर है। JPG या BMP में बदलने पर पारदर्शी हिस्से में बैकग्राउंड का रंग भर जाता है।',
    '· AVIF encoding is not supported by this browser, saved as PNG': '· यह ब्राउज़र AVIF नहीं बना सकता, इसलिए PNG में सेव की गई',
    '· WebP encoding is not supported by this browser, saved as PNG': '· यह ब्राउज़र WebP नहीं बना सकता, इसलिए PNG में सेव की गई',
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
