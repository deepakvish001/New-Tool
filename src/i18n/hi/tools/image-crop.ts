import type { ToolText } from '../../types';

export default {
  name: 'फ़ोटो क्रॉप करें',
  description: 'फ़ोटो का फ़ालतू हिस्सा काटें। बॉक्स खिसकाएँ, 1:1, 4:5, 16:9, 3:2 जैसा अनुपात चुनें या px में ठीक नाप लिखें।',
  steps: [
    'फ़ोटो चुनें।',
    'क्रॉप बॉक्स को खिसकाकर वह हिस्सा चुनें जो रखना है। चाहें तो 1:1 या 16:9 जैसा अनुपात तय कर लें।',
    'ज़रूरत हो तो फ़ोटो घुमाएँ, पलटें या नाप px में लिखें।',
    'फ़ॉर्मैट चुनें और क्रॉप की हुई फ़ोटो डाउनलोड करें।',
  ],
  about:
    'इस टूल से आप फ़ोटो का वही हिस्सा रखते हैं जो चाहिए। बॉक्स को उँगली या माउस से खिसकाएँ, सोशल मीडिया के हिसाब से अनुपात चुनें या X, Y, चौड़ाई और ऊँचाई px में लिख दें। यहीं फ़ोटो को घुमा और पलट भी सकते हैं, और डाउनलोड से पहले उसकी चौड़ाई भी तय कर सकते हैं।',
  faq: [
    {
      q: 'क्या मैं क्रॉप का ठीक नाप लिख सकता हूँ?',
      a: 'हाँ। X, Y, चौड़ाई और ऊँचाई px में लिखें। या फिर बॉक्स खिसकाएँ और ऐरो कीज़ से थोड़ा-थोड़ा ठीक करें। Shift दबाकर रखने पर बॉक्स एक बार में 10 px खिसकता है।',
    },
    {
      q: 'क्या मेरी फ़ोटो कहीं अपलोड होती है?',
      a: 'नहीं। फ़ोटो आपके ब्राउज़र में ही क्रॉप होती है और आपके डिवाइस पर ही रहती है।',
    },
  ],
  keywords: [
    'photo crop karna',
    'photo katna',
    'image crop kaise kare',
    'photo ko square kaise kare',
    'photo ka hissa katna',
    'instagram photo crop',
    'photo cutting online',
    'फ़ोटो क्रॉप',
    'फोटो काटना',
    'फोटो क्रॉप करने वाला',
    'फोटो चौकोर करना',
    'इमेज क्रॉप',
  ],
  ui: {
    'JPG, PNG, WebP, AVIF, GIF, BMP, SVG, HEIC · Paste with Ctrl+V · Your image never leaves your device':
      'JPG, PNG, WebP, AVIF, GIF, BMP, SVG, HEIC · Ctrl+V से पेस्ट करें · आपकी फ़ोटो डिवाइस से बाहर नहीं जाती',
    'Background (for transparent areas)': 'बैकग्राउंड (पारदर्शी हिस्से के लिए)',
    'Could not decode this image. The format may not be supported by your browser.': 'यह फ़ोटो नहीं खुल पाई। हो सकता है आपका ब्राउज़र इस फ़ॉर्मैट को न समझता हो।',
    'Drop an image here or click to choose': 'फ़ोटो यहाँ छोड़ें या क्लिक करके चुनें',
    'Aspect ratio': 'चौड़ाई-ऊँचाई का अनुपात',
    Free: 'अपनी मर्ज़ी से',
    'Drag the box or its handles, or draw a new box. Arrow keys nudge it (Shift = # px).':
      'बॉक्स या उसके कोने खिसकाएँ, या नया बॉक्स बनाएँ। ऐरो कीज़ से थोड़ा-थोड़ा खिसकता है (Shift = # px)।',
    'Same as input': 'जैसी फ़ाइल है वैसी ही',
    JPG: 'JPG',
    'Resize the result': 'क्रॉप के बाद साइज़ भी बदलें',
    'Height follows the crop ratio.': 'ऊँचाई क्रॉप के अनुपात से अपने-आप तय होगी।',
    'Download cropped image': 'क्रॉप फ़ोटो डाउनलोड करें',
    Image: 'फ़ोटो',
    'Rotate left': 'बाईं ओर घुमाएँ',
    'Rotate right': 'दाईं ओर घुमाएँ',
    'Flip horizontally': 'दाएँ-बाएँ पलटें',
    'Flip vertically': 'ऊपर-नीचे पलटें',
    'Crop # × # px · ratio #:# · image # × #': 'क्रॉप # × # px · अनुपात #:# · फ़ोटो # × #',
    'Crop # × # px · ratio ≈ #:# · image # × #': 'क्रॉप # × # px · अनुपात ≈ #:# · फ़ोटो # × #',
    'Crop # × # px · ratio #:#': 'क्रॉप # × # px · अनुपात #:#',
    'Crop # × # px · ratio ≈ #:#': 'क्रॉप # × # px · अनुपात ≈ #:#',
    'Open an image first.': 'पहले कोई फ़ोटो खोलें।',
    'Could not encode image': 'फ़ोटो सेव नहीं हो पाई',
    'Working…': 'काम चल रहा है…',
    'That file type is not supported here': 'यहाँ इस तरह की फ़ाइल नहीं चलती',
  },
} satisfies ToolText;
