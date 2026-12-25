/**
 * Hindi for the checks, messages and errors of the shared photo/signature form engine
 * (src/tools/india/_exam-form.ts). They appear only after a file is loaded. Spread into `ui`.
 */
export const EXAM_FORM_UI: Record<string, string> = {
  // Result checks
  Check: 'जाँचें',
  Pass: 'पास',
  Fail: 'फ़ेल',
  Yours: 'आपकी फ़ाइल',
  Limit: 'लिमिट',
  Dimensions: 'लंबाई-चौड़ाई',
  Light: 'हल्का',
  'Dark or coloured': 'गहरा या रंगीन',
  'Plain, light': 'सादा, हल्का',
  'at least # × # px': 'कम से कम # × # px',
  '# × # to # × # px': '# × # से # × # px तक',
  'up to # KB': '# KB तक',
  'JPEG quality #% · # DPI · prints at # × # cm': 'JPEG क्वालिटी #% · # DPI · प्रिंट साइज़ # × # cm',
  'Photo preview': 'फ़ोटो का प्रीव्यू',
  'Signature preview': 'सिग्नेचर का प्रीव्यू',
  // Messages
  'Even the lowest quality is above # KB at this size. Reduce the width, height or DPI, or raise the limit.':
    'इस साइज़ पर सबसे कम क्वालिटी में भी फ़ाइल # KB से ऊपर जा रही है। चौड़ाई, ऊँचाई या DPI घटाएँ, या लिमिट बढ़ाएँ।',
  'This needed strong compression, so the picture may look blocky. If the form allows it, use fewer pixels or a higher KB limit.':
    'फ़ाइल को बहुत ज़्यादा दबाना पड़ा, इसलिए तस्वीर थोड़ी फटी हुई दिख सकती है। अगर फ़ॉर्म में छूट हो तो पिक्सेल कम करें या KB लिमिट बढ़ाएँ।',
  'The cropped area is only # px wide and is being enlarged to # px. Use a larger or closer original for a sharper result.':
    'क्रॉप किया हुआ हिस्सा सिर्फ़ # px चौड़ा है और उसे बड़ा करके # px किया जा रहा है। साफ़ नतीजे के लिए बड़ी या ज़्यादा पास से ली गई फ़ोटो लगाएँ।',
  'At top quality the image was only # KB, so an invisible JPEG comment was added to reach the minimum size. The picture itself is unchanged.':
    'सबसे अच्छी क्वालिटी पर भी इमेज सिर्फ़ # KB की थी, इसलिए कम से कम साइज़ पूरा करने के लिए फ़ाइल में एक न दिखने वाला JPEG कमेंट जोड़ा गया है। तस्वीर में कोई बदलाव नहीं हुआ।',
  'Type your name in the settings to add it to the strip.': 'पट्टी में नाम जोड़ने के लिए सेटिंग में अपना नाम लिखें।',
  'No ink found. Drag the crop box around the signature.': 'स्याही नहीं मिली। क्रॉप बॉक्स को खींचकर सिग्नेचर के चारों ओर रखें।',
  // Errors
  'Enter a width and height greater than zero.': 'चौड़ाई और ऊँचाई शून्य से ज़्यादा भरें।',
  'That size is smaller than # pixels. Check the unit (px, cm or mm).': 'यह साइज़ # पिक्सेल से भी छोटा है। यूनिट देख लें (px, cm या mm)।',
  'That size is above # pixels. Check the unit and DPI.': 'यह साइज़ # पिक्सेल से ऊपर है। यूनिट और DPI देख लें।',
  'Enter the maximum file size in KB.': 'फ़ाइल का ज़्यादा से ज़्यादा साइज़ KB में भरें।',
  'The minimum KB is larger than the maximum KB.': 'कम से कम KB, ज़्यादा से ज़्यादा KB से बड़ा है।',
};
