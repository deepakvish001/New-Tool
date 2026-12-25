import type { ToolText } from '../../types';

export default {
  name: 'स्क्रीन रिकॉर्डर',
  description: 'अपनी स्क्रीन, कोई विंडो या ब्राउज़र टैब रिकॉर्ड करें, सिस्टम की आवाज़ और माइक के साथ। बीच में रोकें, देखें और वीडियो डाउनलोड करें।',
  steps: [
    'तय करें कि माइक की आवाज़ और वेबकैम का गोल फ़्रेम जोड़ना है या नहीं।',
    '“रिकॉर्डिंग शुरू करें” दबाएँ और शेयर करने के लिए स्क्रीन, विंडो या टैब चुनें।',
    'ज़रूरत हो तो बीच में रोकें और फिर चलाएँ। पूरा होने पर “बंद करें” दबाएँ।',
    'रिकॉर्डिंग चलाकर देखें और डाउनलोड करें।',
  ],
  about:
    'कुछ भी इंस्टॉल किए बिना ट्यूटोरियल, सॉफ़्टवेयर की गड़बड़ी या प्रेज़ेंटेशन रिकॉर्ड करें। यह टूल ब्राउज़र की स्क्रीन शेयर करने की सुविधा और MediaRecorder से काम करता है। इसमें टैब या सिस्टम की आवाज़ के साथ आपका माइक भी मिल सकता है और वेबकैम का गोल फ़्रेम भी जुड़ सकता है। आपका वीडियो कभी अपलोड नहीं होता।',
  faq: [
    {
      q: 'क्या समय की कोई सीमा या वॉटरमार्क है?',
      a: 'नहीं। रिकॉर्डिंग आपका ब्राउज़र करता है और सीमा सिर्फ़ आपके डिवाइस की मेमोरी की है। वीडियो पर कोई वॉटरमार्क नहीं आता।',
    },
    {
      q: 'मेरे कंप्यूटर की आवाज़ क्यों नहीं आ रही?',
      a: 'सिस्टम या टैब की आवाज़ कुछ ही ब्राउज़र में मिलती है। Chrome और Edge में शेयर करने वाली विंडो में "Share audio" पर टिक करें (टैब के लिए, या Windows पर पूरी स्क्रीन के लिए)।',
    },
    {
      q: 'वीडियो किस फ़ॉर्मैट में बनता है?',
      a: 'आम तौर पर WebM (VP9/VP8 या AV1) में। जो ब्राउज़र सीधे MP4 रिकॉर्ड कर सकते हैं (Safari और नया Chrome), उनमें MP4 भी मिलता है।',
    },
    {
      q: 'मेरी रिकॉर्डिंग कहाँ रहती है?',
      a: 'सिर्फ़ आपके डिवाइस पर, इसी ब्राउज़र टैब में। वह कहीं अपलोड नहीं होती, इसलिए टैब बंद करने से पहले उसे डाउनलोड कर लें।',
    },
  ],
  keywords: [
    'स्क्रीन रिकॉर्डर',
    'स्क्रीन रिकॉर्डिंग',
    'लैपटॉप की स्क्रीन रिकॉर्ड करना',
    'कंप्यूटर स्क्रीन रिकॉर्ड',
    'screen recorder online',
    'screen recording kaise kare',
    'laptop screen record karna',
    'pc screen recorder',
    'screen record with audio',
  ],
  ui: {
    Ready: 'तैयार',
    Recording: 'रिकॉर्डिंग चालू है',
    Paused: 'रुकी हुई है',
    'Start recording': 'रिकॉर्डिंग शुरू करें',
    Pause: 'रोकें',
    Resume: 'फिर चलाएँ',
    Stop: 'बंद करें',
    'Your screen preview appears here while recording.': 'रिकॉर्डिंग के समय आपकी स्क्रीन यहाँ दिखेगी।',
    'Record tab / system audio': 'टैब / सिस्टम की आवाज़ रिकॉर्ड करें',
    'Record my microphone': 'मेरा माइक रिकॉर्ड करें',
    Microphone: 'माइक',
    'Microphone #': 'माइक #',
    'Default microphone': 'डिफ़ॉल्ट माइक',
    'Show my webcam in a bubble': 'मेरा वेबकैम गोल फ़्रेम में दिखाएँ',
    Camera: 'कैमरा',
    'Camera #': 'कैमरा #',
    'Default camera': 'डिफ़ॉल्ट कैमरा',
    'Bubble position': 'गोल फ़्रेम की जगह',
    'Bottom right': 'नीचे दाएँ',
    'Bottom left': 'नीचे बाएँ',
    'Top right': 'ऊपर दाएँ',
    'Top left': 'ऊपर बाएँ',
    Countdown: 'उलटी गिनती',
    'No countdown': 'उलटी गिनती नहीं',
    '# seconds': '# सेकंड',
    'Frame rate': 'फ़्रेम रेट',
    'Small file (# Mbps)': 'छोटी फ़ाइल (# Mbps)',
    'Good (# Mbps)': 'अच्छी (# Mbps)',
    'High (# Mbps)': 'ज़्यादा अच्छी (# Mbps)',
    'Very high (# Mbps)': 'सबसे अच्छी (# Mbps)',
    Recordings: 'रिकॉर्डिंग',
    'Your screen recordings will appear here.': 'आपकी स्क्रीन रिकॉर्डिंग यहाँ दिखेंगी।',
    'Recordings stay in this tab only and are never uploaded. Download the ones you want to keep.':
      'रिकॉर्डिंग सिर्फ़ इसी टैब में रहती है और कभी अपलोड नहीं होती। जो रखनी हो, उसे डाउनलोड कर लें।',
    'Take # · #:# · # KB': 'रिकॉर्डिंग # · #:# · # KB',
    'Take # · #:# · # MB': 'रिकॉर्डिंग # · #:# · # MB',
    'Take # · #:# · # GB': 'रिकॉर्डिंग # · #:# · # GB',
    'Take # · #:#:# · # MB': 'रिकॉर्डिंग # · #:#:# · # MB',
    'Take # · #:#:# · # GB': 'रिकॉर्डिंग # · #:#:# · # GB',
    Delete: 'हटाएँ',
    'No tab or system audio was shared. In Chrome/Edge, tick "Share audio" in the sharing dialog (available for tabs, and for the entire screen on Windows).':
      'टैब या सिस्टम की आवाज़ शेयर नहीं हुई। Chrome/Edge में शेयर करने वाली विंडो में "Share audio" पर टिक करें (यह टैब के लिए, और Windows पर पूरी स्क्रीन के लिए मिलता है)।',
    'Your browser does not support screen recording (getDisplayMedia and MediaRecorder). Please use a recent version of Chrome, Edge, Firefox or Safari on a desktop computer (mobile browsers cannot record the screen).':
      'आपके ब्राउज़र में स्क्रीन रिकॉर्डिंग (getDisplayMedia और MediaRecorder) नहीं चलती। कंप्यूटर पर Chrome, Edge, Firefox या Safari का नया वर्शन इस्तेमाल करें (मोबाइल ब्राउज़र स्क्रीन रिकॉर्ड नहीं कर सकते)।',
    'Your browser does not support video recording in a supported format. Please use a recent version of Chrome, Edge, Firefox or Safari.':
      'आपका ब्राउज़र किसी चलने वाले फ़ॉर्मैट में वीडियो रिकॉर्ड नहीं कर सकता। Chrome, Edge, Firefox या Safari का नया वर्शन इस्तेमाल करें।',
    'Access to the screen needs a secure (https) page.': 'स्क्रीन रिकॉर्ड करने के लिए पेज सुरक्षित (https) होना चाहिए।',
    'Screen sharing was cancelled or blocked. Click Start again and choose a screen, window or tab.':
      'स्क्रीन शेयर करना रद्द हो गया या रोक दिया गया। फिर से शुरू करें और कोई स्क्रीन, विंडो या टैब चुनें।',
    'No screen was found. Connect one and try again.': 'कोई स्क्रीन नहीं मिली। स्क्रीन जोड़ें और फिर कोशिश करें।',
    'The screen is in use by another app or could not be started. Close other apps that use it and try again.':
      'स्क्रीन किसी दूसरे ऐप में इस्तेमाल हो रही है या रिकॉर्डिंग चालू नहीं हो पाई। ऐसे दूसरे ऐप बंद करें और फिर कोशिश करें।',
    'Starting the screen was interrupted. Please try again.': 'स्क्रीन रिकॉर्डिंग चालू होते-होते रुक गई। फिर कोशिश करें।',
    'Permission to use the microphone was denied. Click the camera/microphone icon in the address bar to allow it, then try again. Recording continues without the microphone.':
      'माइक की इजाज़त नहीं मिली। एड्रेस बार में कैमरा/माइक के निशान पर क्लिक करके इजाज़त दें और फिर कोशिश करें। रिकॉर्डिंग माइक के बिना चल रही है।',
    'No microphone was found. Connect one and try again. Recording continues without the microphone.':
      'कोई माइक नहीं मिला। माइक जोड़ें और फिर कोशिश करें। रिकॉर्डिंग माइक के बिना चल रही है।',
    'The microphone is in use by another app or could not be started. Close other apps that use it and try again. Recording continues without the microphone.':
      'माइक किसी दूसरे ऐप में चल रहा है या चालू नहीं हो पाया। उसे इस्तेमाल कर रहे दूसरे ऐप बंद करें और फिर कोशिश करें। रिकॉर्डिंग माइक के बिना चल रही है।',
    'Permission to use the camera was denied. Click the camera/microphone icon in the address bar to allow it, then try again. Recording continues without the webcam bubble.':
      'कैमरे की इजाज़त नहीं मिली। एड्रेस बार में कैमरा/माइक के निशान पर क्लिक करके इजाज़त दें और फिर कोशिश करें। रिकॉर्डिंग वेबकैम के बिना चल रही है।',
    'No camera was found. Connect one and try again. Recording continues without the webcam bubble.':
      'कोई कैमरा नहीं मिला। कैमरा जोड़ें और फिर कोशिश करें। रिकॉर्डिंग वेबकैम के बिना चल रही है।',
    'The camera is in use by another app or could not be started. Close other apps that use it and try again. Recording continues without the webcam bubble.':
      'कैमरा किसी दूसरे ऐप में चल रहा है या चालू नहीं हो पाया। उसे इस्तेमाल कर रहे दूसरे ऐप बंद करें और फिर कोशिश करें। रिकॉर्डिंग वेबकैम के बिना चल रही है।',
  },
} satisfies ToolText;
