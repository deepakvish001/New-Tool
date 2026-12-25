import type { ToolText } from '../../types';

export default {
  name: 'AI से फ़ोटो का बैकग्राउंड हटाएँ',
  description: 'फ़ोटो से लोग, सामान या जानवर अलग करें और पारदर्शी PNG सेव करें। चाहें तो पीछे नया रंग या दूसरी फ़ोटो लगाएँ।',
  steps: [
    'फ़ोटो डालें और बताएँ कि उसमें "लोग" हैं या "कोई भी चीज़"।',
    '"बैकग्राउंड हटाएँ" दबाएँ। पहली बार मॉडल डाउनलोड होता है, उसके बाद काम तुरंत शुरू हो जाता है।',
    'बैकग्राउंड पारदर्शी रहने दें, या कोई रंग, दूसरी फ़ोटो या धुंधला बैकग्राउंड चुनें।',
    'PNG (पारदर्शी हिस्सा वैसा ही रहता है) या JPG डाउनलोड करें।',
  ],
  about:
    'यह टूल AI मॉडल से फ़ोटो में मुख्य चीज़ पहचानता है और बालों जैसे मुलायम किनारों को सख्ती से काटने के बजाय हल्का पारदर्शी रखता है। सारा काम आपके डिवाइस पर होता है, इसलिए निजी फ़ोटो या नए प्रोडक्ट की फ़ोटो कहीं अपलोड नहीं होती। पुराने बैकग्राउंड की पतली किनारी दिखे, तो "किनारे साफ़ करें" वाला स्लाइडर बढ़ाएँ।',
  faq: [
    {
      q: 'कौन-सा मॉडल चुनूँ?',
      a: '"लोग" वाला मॉडल छोटा डाउनलोड है और चेहरे वाली फ़ोटो में बालों को अच्छे से सँभालता है। "कोई भी चीज़" वाला मॉडल बड़ा है और बहुत-से सामान और जानवरों पर भी काम करता है।',
    },
    {
      q: 'क्या फ़ोटो पूरे साइज़ में मिलती है?',
      a: 'हाँ। मॉडल एक छोटी कॉपी पर किनारे ढूँढता है और फिर वही किनारे आपकी ओरिजिनल फ़ोटो पर लगाता है। सबसे लंबी साइड 6000 px तक हो सकती है।',
    },
    {
      q: 'क्या मेरी फ़ोटो कहीं अपलोड होती है?',
      a: 'नहीं। सिर्फ़ मॉडल एक बार डाउनलोड होता है। फ़ोटो आपके डिवाइस पर ही रहती है।',
    },
  ],
  keywords: [
    'photo ka background hatana',
    'background remove kaise kare',
    'photo ka background change karna',
    'background white karna',
    'png photo banana',
    'photo ke piche ka hatana',
    'ai background remover hindi',
    'फ़ोटो का बैकग्राउंड हटाना',
    'फोटो का बैकग्राउंड बदलें',
    'बैकग्राउंड रिमूवर',
    'फोटो के पीछे का हटाना',
  ],
  ui: {
    'Drop a photo here, or click to choose': 'फ़ोटो यहाँ छोड़ें या क्लिक करके चुनें',
    'JPG, PNG or WebP. The photo stays on your device.': 'JPG, PNG या WebP। फ़ोटो आपके डिवाइस पर ही रहती है।',
    'Runs on your device: this tool never uploads your photo.': 'आपके डिवाइस पर ही चलता है: यह टूल आपकी फ़ोटो कभी अपलोड नहीं करता।',
    'The first run downloads the model (about # MB, plus a # MB engine) from huggingface.co and cdn.jsdelivr.net; it is then kept in this browser.':
      'पहली बार मॉडल (करीब # MB, साथ में # MB का इंजन) huggingface.co और cdn.jsdelivr.net से डाउनलोड होता है। फिर वह इसी ब्राउज़र में सेव रहता है।',
    'The model is already saved in this browser.': 'मॉडल इस ब्राउज़र में पहले से सेव है।',
    'Model:': 'मॉडल:',
    MODNet: 'MODNet',
    'Try the graphics card (WebGPU, faster on some devices)': 'ग्राफ़िक्स कार्ड से चलाएँ (WebGPU, कुछ डिवाइस पर तेज़)',
    Cancel: 'रोकें',
    'What is in the photo?': 'फ़ोटो में क्या है?',
    People: 'लोग',
    'Any subject': 'कोई भी चीज़',
    'Remove background': 'बैकग्राउंड हटाएँ',
    Transparent: 'पारदर्शी',
    'Solid colour': 'एक रंग',
    'Another photo': 'दूसरी फ़ोटो',
    'Blurred original': 'ओरिजिनल बैकग्राउंड, धुंधला',
    'Background colour': 'बैकग्राउंड का रंग',
    'Choose background image': 'बैकग्राउंड की फ़ोटो चुनें',
    'Sharpen the edge': 'किनारे साफ़ करें',
    'Raise it if a faint halo is left. Lower it to keep soft hair.': 'हल्की किनारी बची दिखे तो बढ़ाएँ। बाल मुलायम रखने हों तो कम करें।',
    'Show the original': 'ओरिजिनल फ़ोटो दिखाएँ',
    'Download PNG': 'PNG डाउनलोड करें',
    'Download JPG': 'JPG डाउनलोड करें',
    'No clear subject was found. Try the "Any subject" model or a photo with a more visible subject.':
      'फ़ोटो में कुछ साफ़ पहचान में नहीं आया। "कोई भी चीज़" वाला मॉडल आज़माएँ, या ऐसी फ़ोटो लें जिसमें मुख्य चीज़ साफ़ दिखे।',
    'Preparing…': 'तैयारी हो रही है…',
    'Working…': 'काम चल रहा है…',
    'Loading MODNet: # of # MB': 'MODNet लोड हो रहा है: # / # MB',
    'Loading Open RMBG: # of # MB': 'Open RMBG लोड हो रहा है: # / # MB',
    'Starting MODNet…': 'MODNet शुरू हो रहा है…',
    'Starting Open RMBG…': 'Open RMBG शुरू हो रहा है…',
    'The graphics card could not run this model. Trying the processor…': 'ग्राफ़िक्स कार्ड पर यह मॉडल नहीं चला। अब प्रोसेसर से चलाया जा रहा है…',
    'Cancelled. Nothing was changed.': 'रोक दिया गया। कुछ नहीं बदला।',
    'The model server is busy and asked us to slow down. Wait a minute and try again; files that already arrived are kept.':
      'मॉडल का सर्वर अभी व्यस्त है। एक मिनट रुककर दोबारा कोशिश करें। जो फ़ाइलें आ चुकी हैं, वे सेव हैं।',
    'The AI model could not be downloaded. Check your internet connection (or an ad blocker or firewall that blocks huggingface.co or cdn.jsdelivr.net) and try again.':
      'AI मॉडल डाउनलोड नहीं हो पाया। इंटरनेट जाँचें (या देखें कि कोई ऐड ब्लॉकर या फ़ायरवॉल huggingface.co या cdn.jsdelivr.net को रोक तो नहीं रहा) और दोबारा कोशिश करें।',
    'The model ran out of memory on this device. Close other tabs, try a smaller file, or choose a smaller model.':
      'इस डिवाइस की मेमोरी मॉडल के लिए कम पड़ गई। बाकी टैब बंद करें, छोटी फ़ाइल लें या छोटा मॉडल चुनें।',
    'This browser is too old to run AI models. Please use a recent version of Chrome, Edge, Firefox or Safari.':
      'यह ब्राउज़र बहुत पुराना है, इसमें AI मॉडल नहीं चलेंगे। Chrome, Edge, Firefox या Safari का नया वर्शन इस्तेमाल करें।',
    'The AI engine could not start in this browser.': 'इस ब्राउज़र में AI इंजन शुरू नहीं हो पाया।',
    'Could not open this image.': 'यह फ़ोटो नहीं खुल पाई।',
    'Could not decode this image. The format may not be supported by your browser.': 'यह फ़ोटो नहीं खुल पाई। हो सकता है आपका ब्राउज़र इस फ़ॉर्मैट को न समझता हो।',
    'That file type is not supported here': 'यहाँ इस तरह की फ़ाइल नहीं चलती',
  },
} satisfies ToolText;
