import type { ToolText } from '../../types';

export default {
  name: 'वॉइस रिकॉर्डर',
  description: 'माइक से अपनी आवाज़ रिकॉर्ड करें। आवाज़ का लेवल साथ-साथ देखें, बीच में रोकें और WebM, WAV या MP3 में सेव करें।',
  steps: [
    '“रिकॉर्डिंग शुरू करें” दबाएँ और माइक की इजाज़त दें।',
    'बोलना शुरू करें, मीटर पर आवाज़ का लेवल दिखेगा। बीच में जब चाहें रोकें और फिर चलाएँ।',
    'पूरा होने पर “बंद करें” दबाएँ। हर रिकॉर्डिंग नीचे प्लेयर के साथ आ जाएगी।',
    'रिकॉर्डिंग को WebM/M4A, WAV या MP3 में डाउनलोड करें।',
  ],
  about:
    'यह वॉइस मेमो, इंटरव्यू और छोटी-मोटी रिकॉर्डिंग के लिए आसान और निजी वॉइस रिकॉर्डर है। रिकॉर्डिंग आपके ब्राउज़र की अपनी सुविधा से होती है और उसे WAV या MP3 में भी बदला जा सकता है। सारा काम आपके डिवाइस पर ही होता है।',
  faq: [
    {
      q: 'मेरी रिकॉर्डिंग कहाँ सेव होती है?',
      a: 'सिर्फ़ इसी ब्राउज़र टैब की मेमोरी में। वह कभी अपलोड नहीं होती और आपके डिवाइस पर ही रहती है। जो रिकॉर्डिंग रखनी हो, उसे पेज बंद करने से पहले डाउनलोड कर लें।',
    },
    {
      q: 'माइक काम नहीं कर रहा, क्या करूँ?',
      a: 'देख लें कि ब्राउज़र को माइक इस्तेमाल करने की इजाज़त मिली है (एड्रेस बार में कैमरा/माइक का निशान देखें) और सही माइक चुना हुआ है।',
    },
  ],
  keywords: [
    'वॉइस रिकॉर्डर',
    'आवाज़ रिकॉर्ड करना',
    'ऑडियो रिकॉर्डर',
    'माइक से रिकॉर्डिंग',
    'voice recorder online',
    'awaz record karna',
    'audio recording kaise kare',
    'mp3 recorder',
    'mic se record karna',
  ],
  ui: {
    Recorder: 'रिकॉर्डर',
    Ready: 'तैयार',
    Recording: 'रिकॉर्डिंग चालू है',
    Paused: 'रुकी हुई है',
    'Start recording': 'रिकॉर्डिंग शुरू करें',
    Pause: 'रोकें',
    Resume: 'फिर चलाएँ',
    Stop: 'बंद करें',
    'Recording format: WEBM. Each take can also be saved as WAV or MP#. Space starts / pauses.':
      'रिकॉर्डिंग का फ़ॉर्मैट: WEBM। हर रिकॉर्डिंग WAV या MP# में भी सेव हो सकती है। Space दबाकर शुरू करें / रोकें।',
    'Recording format: OGG. Each take can also be saved as WAV or MP#. Space starts / pauses.':
      'रिकॉर्डिंग का फ़ॉर्मैट: OGG। हर रिकॉर्डिंग WAV या MP# में भी सेव हो सकती है। Space दबाकर शुरू करें / रोकें।',
    'Recording format: MP#. Each take can also be saved as WAV or MP#. Space starts / pauses.':
      'रिकॉर्डिंग का फ़ॉर्मैट: MP#। हर रिकॉर्डिंग WAV या MP# में भी सेव हो सकती है। Space दबाकर शुरू करें / रोकें।',
    'Recording format: browser default. Each take can also be saved as WAV or MP#. Space starts / pauses.':
      'रिकॉर्डिंग का फ़ॉर्मैट: ब्राउज़र का अपना। हर रिकॉर्डिंग WAV या MP# में भी सेव हो सकती है। Space दबाकर शुरू करें / रोकें।',
    Microphone: 'माइक',
    'Microphone #': 'माइक #',
    'Input device': 'कौन-सा माइक',
    'Default microphone': 'डिफ़ॉल्ट माइक',
    'Echo cancellation': 'गूँज हटाएँ',
    'Noise suppression': 'शोर कम करें',
    'Automatic gain': 'आवाज़ का लेवल अपने-आप ठीक करें',
    '# kbps (voice notes)': '# kbps (वॉइस नोट)',
    '# kbps (good)': '# kbps (अच्छी)',
    '# kbps (music)': '# kbps (संगीत)',
    'Turn the three filters off for music; keep them on for speech in noisy rooms.': 'संगीत रिकॉर्ड करते समय तीनों फ़िल्टर बंद कर दें; शोर वाली जगह में बोल रहे हों तो चालू रखें।',
    Recordings: 'रिकॉर्डिंग',
    'Your recordings will appear here.': 'आपकी रिकॉर्डिंग यहाँ दिखेंगी।',
    'Recordings stay in this tab only. Download the ones you want to keep before leaving the page.':
      'रिकॉर्डिंग सिर्फ़ इसी टैब में रहती है। जो रखनी हो, उसे पेज छोड़ने से पहले डाउनलोड कर लें।',
    'Take # · #:# · # KB': 'रिकॉर्डिंग # · #:# · # KB',
    'Take # · #:# · # MB': 'रिकॉर्डिंग # · #:# · # MB',
    'Take # · #:#:# · # MB': 'रिकॉर्डिंग # · #:#:# · # MB',
    'Converting…': 'बदल रहा है…',
    Delete: 'हटाएँ',
    'Your browser does not support microphone recording (getUserMedia and MediaRecorder). Please use a recent version of Chrome, Edge, Firefox or Safari.':
      'आपके ब्राउज़र में माइक से रिकॉर्डिंग (getUserMedia और MediaRecorder) नहीं चलती। Chrome, Edge, Firefox या Safari का नया वर्शन इस्तेमाल करें।',
    'Access to the microphone needs a secure (https) page.': 'माइक इस्तेमाल करने के लिए पेज सुरक्षित (https) होना चाहिए।',
    'Permission to use the microphone was denied. Click the camera/microphone icon in the address bar to allow it, then try again.':
      'माइक की इजाज़त नहीं मिली। एड्रेस बार में कैमरा/माइक के निशान पर क्लिक करके इजाज़त दें और फिर कोशिश करें।',
    'No microphone was found. Connect one and try again.': 'कोई माइक नहीं मिला। माइक जोड़ें और फिर कोशिश करें।',
    'The microphone is in use by another app or could not be started. Close other apps that use it and try again.':
      'माइक किसी दूसरे ऐप में चल रहा है या चालू नहीं हो पाया। उसे इस्तेमाल कर रहे दूसरे ऐप बंद करें और फिर कोशिश करें।',
    'The selected microphone does not support the requested settings. Try a lower resolution or another device.':
      'चुना हुआ माइक इन सेटिंग पर नहीं चलता। कम रेज़ॉल्यूशन या कोई दूसरा डिवाइस आज़माएँ।',
    'Starting the microphone was interrupted. Please try again.': 'माइक चालू होते-होते रुक गया। फिर कोशिश करें।',
  },
} satisfies ToolText;
