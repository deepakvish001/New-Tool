import type { ToolText } from '../../types';

export default {
  name: 'AI आवाज़ से टेक्स्ट',
  description: 'रिकॉर्डिंग, वॉइस नोट और वीडियो की आवाज़ को टेक्स्ट में बदलें: हिंदी, अंग्रेज़ी और 20 दूसरी भाषाएँ। TXT, SRT या VTT में सेव करें।',
  steps: [
    'ऑडियो या वीडियो फ़ाइल यहाँ डालें, या माइक से रिकॉर्ड करें।',
    'बोली गई भाषा और क्वालिटी चुनें।',
    '“टेक्स्ट में बदलें” दबाएँ और टेक्स्ट को बनते हुए देखें।',
    'टेक्स्ट कॉपी करें, या TXT, SRT या VTT फ़ाइल डाउनलोड करें।',
  ],
  about:
    'आवाज़ को टेक्स्ट में बदलने का काम आपके अपने डिवाइस पर OpenAI के ओपन Whisper मॉडल से होता है, इसलिए इंटरव्यू, मेडिकल नोट्स और मीटिंग की बातें निजी रहती हैं। लंबी रिकॉर्डिंग को वहाँ से बाँटा जाता है जहाँ आवाज़ सबसे कम हो, इससे समय सही रहता है और टेक्स्ट साथ-साथ दिखता जाता है। यह दूसरी भाषाओं की आवाज़ को अंग्रेज़ी टेक्स्ट में भी बदल सकता है।',
  faq: [
    {
      q: 'हिंदी के लिए कौन-सी क्वालिटी चुनूँ?',
      a: 'अगर आपका डिवाइस करीब 250 MB या उससे ज़्यादा का डाउनलोड संभाल सकता है, तो “सबसे अच्छी (Whisper Small)” चुनें। छोटे मॉडल हिंदी, उर्दू, तमिल और फ़ारसी में ज़्यादातर ग़लत शब्द लिखते हैं। सबसे अच्छी क्वालिटी में भी इन भाषाओं में स्पेलिंग की ग़लतियाँ होती हैं, इसलिए टेक्स्ट एक बार पढ़ ज़रूर लें।',
    },
    {
      q: 'बंगाली, मराठी, तेलुगु और कुछ दूसरी भाषाएँ क्यों नहीं हैं?',
      a: 'हमने असली रिकॉर्डिंग से इन्हें आज़माया था, लेकिन जो मॉडल ब्राउज़र में चलने लायक छोटे हैं, उनका टेक्स्ट काम का नहीं निकला। जब तक बेहतर मॉडल नहीं मिलता, ये भाषाएँ नहीं रखी गई हैं।',
    },
    {
      q: 'इसमें कितना समय लगता है?',
      a: 'यह आपके डिवाइस पर निर्भर है। कंप्यूटर पर तेज़ वाला मॉडल आम तौर पर रिकॉर्डिंग की रफ़्तार से चल जाता है, जबकि सबसे अच्छे मॉडल में ग्राफ़िक्स कार्ड के बिना रिकॉर्डिंग की लंबाई से कई गुना समय लग सकता है।',
    },
    {
      q: 'क्या यह बता सकता है कि कौन बोल रहा है?',
      a: 'नहीं। टेक्स्ट में समय तो होता है, लेकिन बोलने वालों के नाम नहीं।',
    },
    {
      q: 'क्या मेरी रिकॉर्डिंग कहीं अपलोड होती है?',
      a: 'नहीं। आपकी रिकॉर्डिंग आपके डिवाइस पर ही रहती है। पहली बार सिर्फ़ AI मॉडल इंटरनेट से डाउनलोड होता है और फिर ब्राउज़र में सेव रहता है।',
    },
  ],
  keywords: [
    'आवाज़ को टेक्स्ट में बदलना',
    'ऑडियो से टेक्स्ट',
    'बोलकर लिखना',
    'हिंदी स्पीच टू टेक्स्ट',
    'वॉइस नोट को टेक्स्ट में बदलें',
    'speech to text hindi',
    'audio ko text me badalna',
    'awaz se likhna',
    'voice note to text',
    'video se text nikalna',
  ],
  ui: {
    'Drop an audio or video file here': 'ऑडियो या वीडियो फ़ाइल यहाँ डालें',
    'MP#, WAV, M#A, OGG, MP#, WebM and more. The file stays on your device.': 'MP#, WAV, M#A, OGG, MP#, WebM वग़ैरह। फ़ाइल आपके डिवाइस पर ही रहती है।',
    'Record from microphone': 'माइक से रिकॉर्ड करें',
    'Stop recording': 'रिकॉर्डिंग बंद करें',
    'Recording #:#': 'रिकॉर्डिंग चालू #:#',
    'Recording #:#:#': 'रिकॉर्डिंग चालू #:#:#',
    'This browser cannot record from the microphone. Choose a file instead.': 'इस ब्राउज़र में माइक से रिकॉर्ड नहीं हो सकता। इसकी जगह कोई फ़ाइल चुनें।',
    'Microphone access was blocked. Allow it in the address bar and try again.': 'माइक की इजाज़त नहीं मिली। एड्रेस बार से इजाज़त दें और फिर कोशिश करें।',
    'No microphone could be opened.': 'कोई माइक चालू नहीं हो पाया।',
    'Runs on your device: this tool never uploads your recording.': 'यह आपके डिवाइस पर चलता है: यह टूल आपकी रिकॉर्डिंग कभी अपलोड नहीं करता।',
    'The first run downloads the model (about # MB, plus a # MB engine) from huggingface.co and cdn.jsdelivr.net; it is then kept in this browser.':
      'पहली बार चलाने पर मॉडल (करीब # MB, साथ में # MB का इंजन) huggingface.co और cdn.jsdelivr.net से डाउनलोड होता है; उसके बाद वह इसी ब्राउज़र में रहता है।',
    'The model is already saved in this browser.': 'मॉडल इस ब्राउज़र में पहले से सेव है।',
    'Model:': 'मॉडल:',
    'Try the graphics card (WebGPU, faster on some devices)': 'ग्राफ़िक्स कार्ड आज़माएँ (WebGPU, कुछ डिवाइस पर तेज़ चलता है)',
    Cancel: 'रद्द करें',
    'Spoken language': 'बोली गई भाषा',
    Hindi: 'हिंदी',
    Urdu: 'उर्दू',
    Tamil: 'तमिल',
    Spanish: 'स्पेनिश',
    French: 'फ़्रेंच',
    German: 'जर्मन',
    Italian: 'इटैलियन',
    Portuguese: 'पुर्तगाली',
    Dutch: 'डच',
    Polish: 'पोलिश',
    Russian: 'रूसी',
    Ukrainian: 'यूक्रेनी',
    Turkish: 'तुर्की',
    Arabic: 'अरबी',
    Persian: 'फ़ारसी',
    Indonesian: 'इंडोनेशियाई',
    Vietnamese: 'वियतनामी',
    Thai: 'थाई',
    Chinese: 'चीनी',
    Japanese: 'जापानी',
    Korean: 'कोरियाई',
    Output: 'टेक्स्ट किस भाषा में',
    'Same language': 'उसी भाषा में',
    'Translate to English': 'अंग्रेज़ी में अनुवाद',
    'Fast (Whisper Tiny)': 'तेज़ (Whisper Tiny)',
    'Better (Whisper Base)': 'बेहतर (Whisper Base)',
    'Best (Whisper Small, slow)': 'सबसे अच्छी (Whisper Small, धीमी)',
    'Fast and Better do not work for English: they mostly write wrong or repeated words. Choose Best.':
      'अंग्रेज़ी में “तेज़” और “बेहतर” काम नहीं करते: वे ज़्यादातर ग़लत या दोहराए हुए शब्द लिखते हैं। “सबसे अच्छी” चुनें।',
    'Fast and Better do not work for Hindi: they mostly write wrong or repeated words. Choose Best.':
      'हिंदी में “तेज़” और “बेहतर” काम नहीं करते: वे ज़्यादातर ग़लत या दोहराए हुए शब्द लिखते हैं। “सबसे अच्छी” चुनें।',
    'Fast and Better do not work for Urdu: they mostly write wrong or repeated words. Choose Best.':
      'उर्दू में “तेज़” और “बेहतर” काम नहीं करते: वे ज़्यादातर ग़लत या दोहराए हुए शब्द लिखते हैं। “सबसे अच्छी” चुनें।',
    'Fast and Better do not work for Tamil: they mostly write wrong or repeated words. Choose Best.':
      'तमिल में “तेज़” और “बेहतर” काम नहीं करते: वे ज़्यादातर ग़लत या दोहराए हुए शब्द लिखते हैं। “सबसे अच्छी” चुनें।',
    'Fast and Better do not work for Persian: they mostly write wrong or repeated words. Choose Best.':
      'फ़ारसी में “तेज़” और “बेहतर” काम नहीं करते: वे ज़्यादातर ग़लत या दोहराए हुए शब्द लिखते हैं। “सबसे अच्छी” चुनें।',
    'Hindi needs the Best model. Expect some spelling mistakes, so read the text through.':
      'हिंदी के लिए सबसे अच्छा मॉडल ज़रूरी है। स्पेलिंग की कुछ ग़लतियाँ होंगी, इसलिए टेक्स्ट एक बार पढ़ लें।',
    'Urdu needs the Best model. Expect some spelling mistakes, so read the text through.':
      'उर्दू के लिए सबसे अच्छा मॉडल ज़रूरी है। स्पेलिंग की कुछ ग़लतियाँ होंगी, इसलिए टेक्स्ट एक बार पढ़ लें।',
    'Tamil needs the Best model. Expect some spelling mistakes, so read the text through.':
      'तमिल के लिए सबसे अच्छा मॉडल ज़रूरी है। स्पेलिंग की कुछ ग़लतियाँ होंगी, इसलिए टेक्स्ट एक बार पढ़ लें।',
    'Persian needs the Best model. Expect some spelling mistakes, so read the text through.':
      'फ़ारसी के लिए सबसे अच्छा मॉडल ज़रूरी है। स्पेलिंग की कुछ ग़लतियाँ होंगी, इसलिए टेक्स्ट एक बार पढ़ लें।',
    Transcribe: 'टेक्स्ट में बदलें',
    'Preparing…': 'तैयारी हो रही है…',
    'Reading the audio…': 'ऑडियो पढ़ा जा रहा है…',
    'Working…': 'काम चल रहा है…',
    'Loading Whisper Tiny: # of # MB': 'Whisper Tiny लोड हो रहा है: # / # MB',
    'Loading Whisper Base: # of # MB': 'Whisper Base लोड हो रहा है: # / # MB',
    'Loading Whisper Small: # of # MB': 'Whisper Small लोड हो रहा है: # / # MB',
    'Starting Whisper Tiny…': 'Whisper Tiny शुरू हो रहा है…',
    'Starting Whisper Base…': 'Whisper Base शुरू हो रहा है…',
    'Starting Whisper Small…': 'Whisper Small शुरू हो रहा है…',
    'The graphics card could not run this model. Trying the processor…': 'ग्राफ़िक्स कार्ड यह मॉडल नहीं चला पाया। अब प्रोसेसर से कोशिश हो रही है…',
    '#:# of #:# done': '#:# हो गया, कुल #:# में से',
    '#:# of #:# done, about # s left': '#:# हो गया, कुल #:# में से; करीब # सेकंड बाकी',
    '#:# of #:# done, about # min left': '#:# हो गया, कुल #:# में से; करीब # मिनट बाकी',
    '#:# of #:#:# done': '#:# हो गया, कुल #:#:# में से',
    '#:# of #:#:# done, about # s left': '#:# हो गया, कुल #:#:# में से; करीब # सेकंड बाकी',
    '#:# of #:#:# done, about # min left': '#:# हो गया, कुल #:#:# में से; करीब # मिनट बाकी',
    '#:#:# of #:#:# done': '#:#:# हो गया, कुल #:#:# में से',
    '#:#:# of #:#:# done, about # s left': '#:#:# हो गया, कुल #:#:# में से; करीब # सेकंड बाकी',
    '#:#:# of #:#:# done, about # min left': '#:#:# हो गया, कुल #:#:# में से; करीब # मिनट बाकी',
    'Live text': 'बनता हुआ टेक्स्ट',
    Transcript: 'पूरा टेक्स्ट',
    'Output appears here': 'नतीजा यहाँ दिखेगा',
    'Plain text': 'सादा टेक्स्ट',
    'With times': 'समय के साथ',
    'Speech until': 'आवाज़ कहाँ तक है',
    Segments: 'हिस्से',
    'No speech was recognised. Check the language setting and that the voice is clear.': 'कोई बोली हुई बात पहचान में नहीं आई। देख लें कि भाषा सही चुनी है और आवाज़ साफ़ है।',
    'The model got stuck and repeated itself near #:#. The text there is not reliable. Check the spoken language, or choose a better quality.':
      'मॉडल #:# के आसपास अटक गया और वही शब्द दोहराने लगा। वहाँ का टेक्स्ट भरोसे के लायक नहीं है। बोली गई भाषा जाँचें या बेहतर क्वालिटी चुनें।',
    'The model got stuck and repeated itself near #:#, #:#. The text there is not reliable. Check the spoken language, or choose a better quality.':
      'मॉडल #:#, #:# के आसपास अटक गया और वही शब्द दोहराने लगा। वहाँ का टेक्स्ट भरोसे के लायक नहीं है। बोली गई भाषा जाँचें या बेहतर क्वालिटी चुनें।',
    'The model got stuck and repeated itself near #:#, #:#, #:#. The text there is not reliable. Check the spoken language, or choose a better quality.':
      'मॉडल #:#, #:#, #:# के आसपास अटक गया और वही शब्द दोहराने लगा। वहाँ का टेक्स्ट भरोसे के लायक नहीं है। बोली गई भाषा जाँचें या बेहतर क्वालिटी चुनें।',
    'The model got stuck and repeated itself near #:#, #:#, #:#, #:#. The text there is not reliable. Check the spoken language, or choose a better quality.':
      'मॉडल #:#, #:#, #:#, #:# के आसपास अटक गया और वही शब्द दोहराने लगा। वहाँ का टेक्स्ट भरोसे के लायक नहीं है। बोली गई भाषा जाँचें या बेहतर क्वालिटी चुनें।',
    'The model got stuck and repeated itself near #:#, #:#, #:#, #:#, #:#. The text there is not reliable. Check the spoken language, or choose a better quality.':
      'मॉडल #:#, #:#, #:#, #:#, #:# के आसपास अटक गया और वही शब्द दोहराने लगा। वहाँ का टेक्स्ट भरोसे के लायक नहीं है। बोली गई भाषा जाँचें या बेहतर क्वालिटी चुनें।',
    'The model got stuck and repeated itself near #:#:#. The text there is not reliable. Check the spoken language, or choose a better quality.':
      'मॉडल #:#:# के आसपास अटक गया और वही शब्द दोहराने लगा। वहाँ का टेक्स्ट भरोसे के लायक नहीं है। बोली गई भाषा जाँचें या बेहतर क्वालिटी चुनें।',
    'The model got stuck and repeated itself near #:#:#, #:#:#. The text there is not reliable. Check the spoken language, or choose a better quality.':
      'मॉडल #:#:#, #:#:# के आसपास अटक गया और वही शब्द दोहराने लगा। वहाँ का टेक्स्ट भरोसे के लायक नहीं है। बोली गई भाषा जाँचें या बेहतर क्वालिटी चुनें।',
    'This recording is longer than # hours. Please split it into parts first.': 'यह रिकॉर्डिंग # घंटे से लंबी है। पहले इसे छोटे हिस्सों में बाँट लें।',
    'This recording is silent. Check that the right microphone or audio track was used.': 'इस रिकॉर्डिंग में कोई आवाज़ नहीं है। देख लें कि सही माइक या ऑडियो ट्रैक इस्तेमाल हुआ है।',
    'This file is larger than # GB. Browsers cannot decode files that big in memory; please trim or split it first.':
      'यह फ़ाइल # GB से बड़ी है। ब्राउज़र इतनी बड़ी फ़ाइल नहीं खोल सकता; पहले इसे काटकर छोटा करें या हिस्सों में बाँट लें।',
    'Cancelled. Nothing was changed.': 'रद्द कर दिया। कुछ भी नहीं बदला।',
    'This browser is too old to run AI models. Please use a recent version of Chrome, Edge, Firefox or Safari.':
      'यह ब्राउज़र AI मॉडल चलाने के लिए बहुत पुराना है। Chrome, Edge, Firefox या Safari का नया वर्शन इस्तेमाल करें।',
    'The AI engine could not start in this browser.': 'इस ब्राउज़र में AI इंजन चालू नहीं हो पाया।',
    'The model server is busy and asked us to slow down. Wait a minute and try again; files that already arrived are kept.':
      'मॉडल का सर्वर अभी व्यस्त है। एक मिनट रुककर फिर कोशिश करें; जो फ़ाइलें आ चुकी हैं, वे सेव रहेंगी।',
    'The AI model could not be downloaded. Check your internet connection (or an ad blocker or firewall that blocks huggingface.co or cdn.jsdelivr.net) and try again.':
      'AI मॉडल डाउनलोड नहीं हो पाया। अपना इंटरनेट देखें, या यह कि कोई ऐड ब्लॉकर या फ़ायरवॉल huggingface.co या cdn.jsdelivr.net को रोक तो नहीं रहा, और फिर कोशिश करें।',
    'The model ran out of memory on this device. Close other tabs, try a smaller file, or choose a smaller model.':
      'इस डिवाइस पर मॉडल के लिए मेमोरी कम पड़ गई। दूसरे टैब बंद करें, छोटी फ़ाइल आज़माएँ या छोटा मॉडल चुनें।',
    'That file type is not supported here': 'इस तरह की फ़ाइल यहाँ नहीं चलती',
    'Copied to clipboard': 'कॉपी हो गया',
    'Nothing to copy': 'कॉपी करने के लिए कुछ नहीं है',
    'Nothing to download': 'डाउनलोड करने के लिए कुछ नहीं है',
  },
} satisfies ToolText;
