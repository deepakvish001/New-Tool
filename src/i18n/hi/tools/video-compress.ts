import type { ToolText } from '../../types';

export default {
  name: 'वीडियो का साइज़ कम करें',
  description: 'रेज़ॉल्यूशन, फ़्रेम रेट और बिटरेट घटाकर वीडियो फ़ाइल छोटी करें, या बताएँ कि फ़ाइल कितने MB की चाहिए।',
  steps: [
    'वीडियो यहाँ डालें या क्लिक करके चुनें।',
    'रेज़ॉल्यूशन चुनें, फिर क्वालिटी का लेवल चुनें या MB में मनचाहा साइज़ लिखें।',
    '“वीडियो छोटा करें” दबाएँ और काम पूरा होने तक यह टैब खुला रखें।',
    'नतीजा चलाकर देखें और डाउनलोड करें।',
  ],
  about:
    'WhatsApp, ईमेल या किसी वेबसाइट के लिए वीडियो बहुत बड़ा हो तो यह टूल उसे छोटा करता है। आप चाहें तो क्वालिटी का लेवल चुनें, या सीधे बताएँ कि फ़ाइल करीब कितने MB की चाहिए। वीडियो बदलने से पहले ही नए साइज़ का अंदाज़ा दिख जाता है।',
  faq: [
    {
      q: 'इसमें इतना समय क्यों लगता है?',
      a: 'ब्राउज़र वीडियो को चलाते हुए नई फ़ाइल बनाता है, इसलिए 1 मिनट के वीडियो में करीब एक मिनट लगता है। इस दौरान टैब को खुला और सामने रखें।',
    },
    {
      q: 'क्या फ़ाइल ठीक उतने ही MB की बनेगी जितने मैंने लिखे हैं?',
      a: 'साइज़ करीब-करीब उतना ही आता है, बिल्कुल सटीक नहीं। अगर सीमा पक्की है तो थोड़ा कम MB लिखें और डाउनलोड से पहले नतीजे का साइज़ देख लें।',
    },
    {
      q: 'क्या साइज़ कम करने से क्वालिटी घटती है?',
      a: 'हाँ, कुछ घटती है। फ़ाइल जितनी छोटी करेंगे, फ़र्क़ उतना ज़्यादा दिखेगा। आम इस्तेमाल के लिए “मीडियम” से शुरू करें।',
    },
    {
      q: 'क्या मेरा वीडियो अपलोड होता है?',
      a: 'नहीं। सारा काम आपके डिवाइस पर ही होता है और वीडियो कहीं अपलोड नहीं होता।',
    },
  ],
  keywords: [
    'वीडियो का साइज़ कम करना',
    'वीडियो छोटा करना',
    'वीडियो कंप्रेस',
    'वीडियो का MB कम करें',
    'video ka size kam karna',
    'video compress karna',
    'video chota karna',
    'video ka mb kam kare',
    'whatsapp video size kam karna',
  ],
  ui: {
    'Browsers re-encode video in real time: a #-minute clip takes about a minute. Keep this tab open and visible while it works.':
      'ब्राउज़र वीडियो को चलाते हुए नई फ़ाइल बनाता है: # मिनट के वीडियो में करीब एक मिनट लगता है। काम पूरा होने तक इस टैब को खुला और सामने रखें।',
    'Drop a video here or click to choose': 'वीडियो यहाँ डालें या क्लिक करके चुनें',
    'MP#, WebM, MOV, MKV… · Processed on your device, never uploaded': 'MP#, WebM, MOV, MKV… · काम आपके डिवाइस पर ही होता है, कुछ अपलोड नहीं होता',
    'Opening video…': 'वीडियो खुल रहा है…',
    Resolution: 'रेज़ॉल्यूशन',
    Compression: 'कैसे छोटा करें',
    'Quality level': 'क्वालिटी से',
    'Target size': 'साइज़ से',
    'High (light compression)': 'ज़्यादा (साइज़ थोड़ा ही कम होगा)',
    'Medium (recommended)': 'मीडियम (यही ठीक रहेगा)',
    'Low (smallest file)': 'कम (सबसे छोटी फ़ाइल)',
    'Target size (MB)': 'कितने MB की फ़ाइल चाहिए',
    'Approximate. WhatsApp ≈ # MB, Discord ≈ # MB, email ≈ # MB.': 'नई फ़ाइल करीब-करीब इसी साइज़ की बनेगी। WhatsApp ≈ # MB, Discord ≈ # MB, ईमेल ≈ # MB।',
    'Enter a target size in MB.': 'साइज़ MB में लिखें।',
    'Frame rate': 'फ़्रेम रेट',
    '# fps (smaller)': '# fps (छोटी फ़ाइल)',
    'Keep sound': 'आवाज़ रखें',
    Output: 'नई फ़ाइल',
    'Your browser can record MP# and WebM.': 'आपका ब्राउज़र MP# और WebM फ़ाइल बना सकता है।',
    'Your browser records WebM. Use the optional ffmpeg engine for MP#.': 'आपका ब्राउज़र WebM फ़ाइल बनाता है। MP# के लिए चाहें तो ffmpeg इंजन इस्तेमाल करें।',
    'Compress video': 'वीडियो छोटा करें',
    '# kbps video · Output #×# · about #:# · estimated # KB': '# kbps वीडियो · नया रेज़ॉल्यूशन #×# · करीब #:# · अंदाज़न # KB',
    '# kbps video · Output #×# · about #:# · estimated # MB': '# kbps वीडियो · नया रेज़ॉल्यूशन #×# · करीब #:# · अंदाज़न # MB',
    '# kbps video · Output #×# · about #:# · estimated # GB': '# kbps वीडियो · नया रेज़ॉल्यूशन #×# · करीब #:# · अंदाज़न # GB',
    '# kbps video · Output #×# · about #:#:# · estimated # MB': '# kbps वीडियो · नया रेज़ॉल्यूशन #×# · करीब #:#:# · अंदाज़न # MB',
    '# kbps video · Output #×# · about #:#:# · estimated # GB': '# kbps वीडियो · नया रेज़ॉल्यूशन #×# · करीब #:#:# · अंदाज़न # GB',
    '# kbps video · Output #×#, no sound · about #:# · estimated # KB': '# kbps वीडियो · नया रेज़ॉल्यूशन #×#, बिना आवाज़ · करीब #:# · अंदाज़न # KB',
    '# kbps video · Output #×#, no sound · about #:# · estimated # MB': '# kbps वीडियो · नया रेज़ॉल्यूशन #×#, बिना आवाज़ · करीब #:# · अंदाज़न # MB',
    '# kbps video · Output #×#, no sound · about #:# · estimated # GB': '# kbps वीडियो · नया रेज़ॉल्यूशन #×#, बिना आवाज़ · करीब #:# · अंदाज़न # GB',
    '# kbps video · Output #×#, no sound · about #:#:# · estimated # MB': '# kbps वीडियो · नया रेज़ॉल्यूशन #×#, बिना आवाज़ · करीब #:#:# · अंदाज़न # MB',
    '# kbps video · Output #×#, no sound · about #:#:# · estimated # GB': '# kbps वीडियो · नया रेज़ॉल्यूशन #×#, बिना आवाज़ · करीब #:#:# · अंदाज़न # GB',
    Cancel: 'रद्द करें',
    'Starting…': 'शुरू हो रहा है…',
    'Encoding… #% · #:# left': 'वीडियो बन रहा है… #% · #:# बाकी',
    'Encoding… #% · #:#:# left': 'वीडियो बन रहा है… #% · #:#:# बाकी',
    '#% of the original (# KB)': 'पुराने साइज़ का #% (# KB)',
    '#% of the original (# MB)': 'पुराने साइज़ का #% (# MB)',
    '#% of the original (# GB)': 'पुराने साइज़ का #% (# GB)',
    'Recording failed': 'रिकॉर्डिंग नहीं हो पाई',
    'This browser cannot play this video, so it cannot re-encode it.': 'यह ब्राउज़र इस वीडियो को चला नहीं सकता, इसलिए इसे छोटा भी नहीं कर सकता।',
    'Your browser cannot play this video (the codec may not be supported, or the file is damaged). MP# (H.#) and WebM (VP#/VP#) work in all modern browsers.':
      'आपका ब्राउज़र यह वीडियो नहीं चला सकता (हो सकता है इसका कोडेक न चलता हो या फ़ाइल ख़राब हो)। MP# (H.#) और WebM (VP#/VP#) सभी नए ब्राउज़र में चलते हैं।',
    'This file has no video track that your browser can show. If it is an audio file, try an audio tool instead.':
      'इस फ़ाइल में ऐसा कोई वीडियो नहीं है जो आपका ब्राउज़र दिखा सके। अगर यह ऑडियो फ़ाइल है तो कोई ऑडियो टूल आज़माएँ।',
    'Your browser cannot re-encode video (MediaRecorder with canvas capture is missing). Try the ffmpeg engine option or a recent Chrome, Edge or Firefox.':
      'आपका ब्राउज़र वीडियो दोबारा नहीं बना सकता (MediaRecorder और canvas capture नहीं है)। ffmpeg इंजन वाला विकल्प या Chrome, Edge या Firefox का नया वर्शन आज़माएँ।',
    'Your browser cannot re-encode video (it needs MediaRecorder and canvas capture). Try a recent Chrome, Edge, Firefox or Safari.':
      'आपका ब्राउज़र वीडियो दोबारा नहीं बना सकता (इसके लिए MediaRecorder और canvas capture चाहिए)। Chrome, Edge, Firefox या Safari का नया वर्शन आज़माएँ।',
    'Your browser cannot re-encode video natively. You can still use the optional ffmpeg engine where offered.':
      'आपका ब्राउज़र ख़ुद वीडियो दोबारा नहीं बना सकता। जहाँ ffmpeg इंजन का विकल्प दिया हो, वहाँ आप उसे इस्तेमाल कर सकते हैं।',
    'Your browser cannot record video in any supported format.': 'आपका ब्राउज़र किसी भी चलने वाले फ़ॉर्मैट में वीडियो नहीं बना सकता।',
    'That file type is not supported here': 'इस तरह की फ़ाइल यहाँ नहीं चलती',
  },
} satisfies ToolText;
