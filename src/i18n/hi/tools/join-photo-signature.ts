import type { ToolText } from '../../types';

export default {
  name: 'फ़ोटो और सिग्नेचर एक साथ जोड़ें',
  description: 'फ़ोटो और सिग्नेचर को एक ही JPG में जोड़ें, ऊपर-नीचे या अगल-बगल, अपने तय साइज़ और KB में।',
  steps: [
    'पहले फ़ोटो डालें, फिर सिग्नेचर।',
    'चुनें कि सिग्नेचर फ़ोटो के नीचे आए या बगल में, और साइज़ भरें।',
    'फ़ोटो की जगह और उसका हिस्सा अपने हिसाब से ठीक करें।',
    'एक ही JPG डाउनलोड करें।',
  ],
  about:
    'कुछ राज्यों और यूनिवर्सिटी के फ़ॉर्म में एक ही इमेज लगती है, जिसमें ऊपर फ़ोटो और नीचे सिग्नेचर होता है। यह टूल सिग्नेचर को स्याही के पास से क्रॉप करता है, काग़ज़ साफ़ करता है और दोनों को एक JPG में रख देता है, ठीक उतने पिक्सेल और KB में जितने आप भरते हैं।',
  faq: [
    {
      q: 'क्या फ़ोटो और सिग्नेचर के बीच में अपना नाम लिख सकते हैं?',
      a: 'हाँ। “नाम और तारीख जोड़ें” चालू कर दें। जब सिग्नेचर नीचे हो, तब नाम की पट्टी फ़ोटो और सिग्नेचर के बीच में आती है।',
    },
    {
      q: 'क्या मेरी फ़ोटो और सिग्नेचर अपलोड होते हैं?',
      a: 'नहीं। दोनों फ़ाइलें आपके डिवाइस पर, ब्राउज़र के अंदर ही जुड़ती हैं। वे किसी सर्वर पर नहीं भेजी जातीं।',
    },
  ],
  keywords: [
    'photo aur signature ek sath', 'photo signature jodna', 'photo aur sign ek photo me kaise kare', 'photo signature merge', 'join photo and signature', 'photo ke niche signature', 'combine photo sign',
    'फ़ोटो और सिग्नेचर एक साथ', 'फ़ोटो सिग्नेचर जोड़ना', 'फ़ोटो के नीचे सिग्नेचर',
  ],
  ui: {
    '#. Drop your photo': '#. अपनी फ़ोटो डालें',
    'JPG, PNG, WebP or HEIC. Stays on your device': 'JPG, PNG, WebP या HEIC। आपके डिवाइस पर ही रहती है',
    '#. Drop your signature': '#. अपना सिग्नेचर डालें',
    'A photo of your signature on white paper': 'सफ़ेद काग़ज़ पर किए सिग्नेचर की फ़ोटो',
    Layout: 'लेआउट',
    'Signature below': 'सिग्नेचर नीचे',
    'Side by side': 'अगल-बगल',
    'Height (px)': 'ऊँचाई (px)',
    'Photo share': 'फ़ोटो का हिस्सा',
    'Photo zoom': 'फ़ोटो ज़ूम',
    'Photo left / right': 'फ़ोटो बाएँ / दाएँ',
    'Photo up / down': 'फ़ोटो ऊपर / नीचे',
    'Clean signature paper to white': 'सिग्नेचर का काग़ज़ सफ़ेद करें',
    'Thin border around both': 'दोनों के चारों ओर पतला बॉर्डर',
    'Add name and date': 'नाम और तारीख जोड़ें',
    'Joined image': 'जुड़ी हुई इमेज',
    'Joined photo and signature': 'जुड़ी हुई फ़ोटो और सिग्नेचर',
    'Download JPG': 'JPG डाउनलोड करें',
    'Add a photo and a signature to see the joined image.': 'जुड़ी हुई इमेज देखने के लिए एक फ़ोटो और एक सिग्नेचर डालें।',
    'KB limit': 'KB लिमिट',
    Pass: 'पास',
    Fail: 'फ़ेल',
    'JPEG quality': 'JPEG क्वालिटी',
    'Even the lowest quality is above # KB. Use fewer pixels or a higher limit.': 'सबसे कम क्वालिटी पर भी फ़ाइल # KB से ऊपर है। पिक्सेल कम करें या लिमिट बढ़ाएँ।',
    'Enter a width and height between # and # pixels.': 'चौड़ाई और ऊँचाई # से # पिक्सेल के बीच भरें।',
    'Enter the maximum file size in KB.': 'फ़ाइल का ज़्यादा से ज़्यादा साइज़ KB में भरें।',
    'The minimum KB is larger than the maximum KB.': 'कम से कम KB, ज़्यादा से ज़्यादा KB से बड़ा है।',
  },
} satisfies ToolText;
