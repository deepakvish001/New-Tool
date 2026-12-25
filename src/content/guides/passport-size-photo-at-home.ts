import type { Guide } from './types';

export default {
  slug: 'passport-size-photo-at-home',
  updated: '2026-12-25',
  tools: ['passport-photo-maker', 'ai-background-remover', 'passport-seva-photo-india', 'photo-grid-printer', 'webcam-photo'],
  text: {
    en: {
      h1: 'Make a passport size photo at home and print it at the right size',
      title: 'Passport Size Photo at Home: Take, Crop, Print',
      description: 'Take a passport size photo with your phone, crop it to 35 × 45 mm, get a white background and print 6 or more copies on one 4 × 6 inch sheet.',
      intro:
        'Stand in front of a plain light wall in daylight and let someone else take the photo from about two metres away. Load it in the Passport Photo Maker, choose 35 × 45 mm, fit your face in the oval and download the print sheet. A 4 × 6 inch sheet holds 6 photos.',
      sections: [
        {
          h: 'Take the photo',
          list: [
            'Face a window. Light from the front removes shadows on the face.',
            'Stand half a metre or more away from the wall, so that your shadow does not fall on it.',
            'Use the main camera and ask someone to hold the phone level with your eyes. A selfie held close makes the nose look larger.',
            'Look straight ahead with eyes open and mouth closed. Take off glasses and keep hair off the face.',
            'Wear a colour that differs from the wall. A white shirt on a white wall is hard to separate later.',
            'Leave space above the head and on both sides. You can crop later but you cannot add.',
          ],
        },
        {
          h: 'Crop it to size',
          steps: [
            'Open the Passport Photo Maker and choose the photo. JPG, PNG and iPhone HEIC files work.',
            'Under Photo standard keep India passport, 35 × 45 mm. For small form photos there is Stamp size, 20 × 25 mm, and Custom size takes any width and height in mm.',
            'Tap Head & shoulders, then move the box until your face fills the dashed oval and your eyes sit on the dashed line.',
            'If the photo is dark, raise Brightness a little.',
          ],
          tool: { slug: 'passport-photo-maker', set: { std: 'in' }, label: 'Open with 35 × 45 mm' },
        },
        {
          h: 'White background',
          p: [
            'The best way is a real white wall. If yours is plain but cream or light blue, set Background to Replace with white. The tool takes the wall colour from the top of the cropped photo and removes the wall that matches it. If patches of wall remain, raise Background tolerance. If hair or clothes start to disappear, lower it.',
            'That method fails with curtains, furniture or a shadow behind you. Then use the AI Background Remover: choose People, press Remove background, pick Solid colour with white, download the JPG and load it in the Passport Photo Maker. The first run downloads a model, so do it on Wi-Fi.',
          ],
          tool: { slug: 'ai-background-remover', label: 'Open the AI Background Remover' },
        },
        {
          h: 'How many copies fit on one sheet',
          p: ['These counts are for the normal 2 mm gap between photos. With the gap at 0, a 4 × 6 inch sheet holds 8 passport photos.'],
          table: {
            head: ['Paper', '35 × 45 mm', 'Stamp size, 20 × 25 mm'],
            rows: [
              ['4 × 6 in', '6', '20'],
              ['5 × 7 in', '9', '30'],
              ['A4', '30', '91'],
            ],
          },
        },
        {
          h: 'Print the sheet at the true size',
          steps: [
            'Choose the paper under Print sheet. Leave Copies at 0 to fill it, or type a number.',
            'Press Download print sheet. It is a JPG at 300 DPI with thin cutting lines.',
            'Print at 100% or Actual size, on photo paper. At a shop, say that the file must not be fitted to the page.',
            'Measure one photo with a ruler before you cut. It should be 35 mm wide and 45 mm tall.',
          ],
          tool: { slug: 'passport-photo-maker', set: { std: 'in', bg: 'white', paper: '4x6' }, label: 'Make a 4 × 6 in sheet' },
        },
        {
          h: 'Photo for an online passport application',
          p: [
            'This needs a file, not a print. The Indian Passport Photo tool starts at 630 × 810 px and draws guide lines for a head that fills 80 to 85% of the height. Those numbers and the white background come from the photo guidelines of Indian missions. The tool checks that the background is light, but changes it only if you set Background to Replace plain background. Its range of 10 to 250 KB could not be confirmed, so check the upload page.',
          ],
          tool: { slug: 'passport-seva-photo-india', label: 'Open Indian Passport Photo' },
        },
        {
          h: 'What gets a photo refused',
          list: [
            'Beauty filters and skin smoothing. Many phones turn them on for portraits, so check the camera settings.',
            'A visible cut-out edge around the hair after changing the background. Look at the photo at full size.',
            'A background change where it is not allowed. The US, for example, asks for unedited visa photos.',
            'Prints that come out 33 mm wide in place of 35, because the printer shrank the page.',
          ],
        },
      ],
      faq: [
        { q: 'Can I put photos of different people on one sheet?', a: 'Make each photo first and download it. Then add them to Print Multiple Photos on One Page, set Arrange by to Photo size and choose 35 × 45 mm.' },
        { q: 'I need the photo for a form with a KB limit. Will this work?', a: 'The Passport Photo Maker sets the size, not the KB. Use the resizer for your exam, or bring the downloaded photo down with Resize Image to KB.' },
        { q: 'Can I use a laptop camera?', a: 'Yes, with Webcam Photo, but a phone camera normally gives more detail.' },
      ],
    },
    hi: {
      h1: 'घर पर पासपोर्ट साइज़ फ़ोटो कैसे बनाएँ और सही साइज़ में प्रिंट करें',
      title: 'घर पर पासपोर्ट साइज़ फ़ोटो कैसे बनाएँ',
      description: 'फ़ोन से फ़ोटो लें, 35 × 45 mm में काटें, बैकग्राउंड सफ़ेद करें और 4 × 6 इंच की एक शीट पर 6 या ज़्यादा कॉपी प्रिंट करें। पूरा तरीका।',
      intro:
        'दिन की रोशनी में सादी, हल्के रंग की दीवार के आगे खड़े हों और किसी से करीब दो मीटर दूर से फ़ोटो खिंचवाएँ। उसे “पासपोर्ट साइज़ फ़ोटो बनाएँ” टूल में डालें, 35 × 45 mm चुनें, चेहरा अंडाकार निशान में बैठाएँ और प्रिंट शीट डाउनलोड कर लें। 4 × 6 इंच की शीट पर 6 फ़ोटो आ जाती हैं।',
      sections: [
        {
          h: 'फ़ोटो कैसे खींचें',
          list: [
            'खिड़की की ओर मुँह करके खड़े हों। सामने की रोशनी से चेहरे पर परछाईं नहीं पड़ती।',
            'दीवार से कम से कम आधा मीटर आगे रहें, ताकि दीवार पर आपकी छाया न आए।',
            'सेल्फ़ी न लें। पास से ली गई सेल्फ़ी में नाक बड़ी दिखती है। कोई और फ़ोन के पीछे वाले कैमरे से, आपकी आँखों की ऊँचाई से फ़ोटो ले।',
            'सीधे देखें, आँखें खुली और मुँह बंद। चश्मा उतार दें और बाल चेहरे से हटा लें।',
            'दीवार से अलग रंग के कपड़े पहनें। सफ़ेद दीवार पर सफ़ेद शर्ट को बाद में अलग करना मुश्किल होता है।',
            'सिर के ऊपर और दोनों तरफ़ जगह छोड़ें। काटना बाद में हो जाएगा, जोड़ना नहीं हो पाएगा।',
          ],
        },
        {
          h: 'सही साइज़ में काटें',
          steps: [
            'टूल खोलकर फ़ोटो चुनें। JPG, PNG और iPhone की HEIC, तीनों चलती हैं।',
            '“फ़ोटो किसके लिए है” में “भारत पासपोर्ट · 35 × 45 mm” रहने दें। छोटी फ़ोटो के लिए स्टैंप साइज़ 20 × 25 mm है। कुछ और चाहिए तो “अपना साइज़” में mm भर दें।',
            '“सिर और कंधे” पर टैप करें। फिर बॉक्स खिसकाएँ, जब तक चेहरा अंडाकार निशान में न भर जाए और आँखें डैश वाली लाइन पर न आ जाएँ।',
            'फ़ोटो अँधेरी हो तो रोशनी थोड़ी बढ़ा लें।',
          ],
          tool: { slug: 'passport-photo-maker', set: { std: 'in' }, label: '35 × 45 mm के साथ खोलें' },
        },
        {
          h: 'बैकग्राउंड सफ़ेद कैसे करें',
          p: [
            'सबसे अच्छा है असली सफ़ेद दीवार। दीवार सादी है पर क्रीम या हल्की नीली, तो बैकग्राउंड में “सफ़ेद करें” चुनें। टूल कटी हुई फ़ोटो के सबसे ऊपर वाले हिस्से से दीवार का रंग लेता है और उस रंग की दीवार हटा देता है। दीवार के धब्बे बचे रहें तो “बैकग्राउंड कितना हटाना है” वाला स्लाइडर बढ़ाएँ। बाल या कपड़े मिटने लगें तो घटाएँ।',
            'पीछे पर्दा, सामान या गहरी छाया हो तो यह तरीका नहीं चलेगा। तब “AI से फ़ोटो का बैकग्राउंड हटाएँ” टूल लें। “लोग” चुनकर बैकग्राउंड हटाएँ, “एक रंग” में सफ़ेद रखें, JPG डाउनलोड करें और उसे पासपोर्ट फ़ोटो वाले टूल में डालें। पहली बार मॉडल डाउनलोड होता है, इसलिए Wi-Fi पर करें तो अच्छा।',
          ],
          tool: { slug: 'ai-background-remover', label: 'AI से बैकग्राउंड हटाएँ' },
        },
        {
          h: 'एक शीट पर कितनी फ़ोटो आएँगी',
          p: ['यह गिनती फ़ोटो के बीच 2 mm जगह के साथ है, जो पहले से भरी रहती है। जगह 0 कर दें तो 4 × 6 इंच की शीट पर पासपोर्ट साइज़ की 8 फ़ोटो आ जाती हैं।'],
          table: {
            head: ['पेपर', '35 × 45 mm', 'स्टैंप साइज़, 20 × 25 mm'],
            rows: [
              ['4 × 6 इंच', '6', '20'],
              ['5 × 7 इंच', '9', '30'],
              ['A4', '30', '91'],
            ],
          },
        },
        {
          h: 'शीट को सही नाप में प्रिंट करें',
          steps: [
            '“प्रिंट शीट” में पेपर चुनें। कॉपी 0 रहने दें तो पूरी शीट भर जाएगी, या अपनी गिनती लिख दें।',
            '“प्रिंट शीट डाउनलोड करें” दबाएँ। यह 300 DPI की JPG है, जिसमें काटने की पतली लाइनें बनी होती हैं।',
            'फ़ोटो पेपर पर 100% या Actual size में प्रिंट करें। दुकान से करवा रहे हों तो कह दें कि फ़ाइल को पेज में फ़िट न करें।',
            'काटने से पहले एक फ़ोटो स्केल से नाप लें: 35 mm चौड़ी और 45 mm ऊँची।',
          ],
          tool: { slug: 'passport-photo-maker', set: { std: 'in', bg: 'white', paper: '4x6' }, label: '4 × 6 इंच की शीट बनाएँ' },
        },
        {
          h: 'ऑनलाइन पासपोर्ट फ़ॉर्म के लिए फ़ोटो',
          p: [
            'यहाँ प्रिंट नहीं, फ़ाइल चाहिए। “भारतीय पासपोर्ट फ़ोटो (Passport Seva)” टूल 630 × 810 px से शुरू करता है और फ़ोटो पर लाइनें दिखाता है, जिनके बीच सिर ऊँचाई का 80 से 85% भरे। ये नंबर और सफ़ेद बैकग्राउंड भारतीय मिशन की फ़ोटो गाइडलाइन से हैं। टूल यह जाँचता है कि बैकग्राउंड हल्का है या नहीं, पर उसे बदलता तभी है जब आप “सादा बैकग्राउंड बदलें” चुनें। 10 से 250 KB वाली लिमिट की पुष्टि नहीं हो पाई, इसलिए अपलोड वाला पेज ज़रूर देखें।',
          ],
          tool: { slug: 'passport-seva-photo-india', label: 'भारतीय पासपोर्ट फ़ोटो बनाएँ' },
        },
        {
          h: 'फ़ोटो किन वजहों से लौटा दी जाती है',
          list: [
            'ब्यूटी फ़िल्टर। कई फ़ोन इसे पोर्ट्रेट में अपने-आप चालू रखते हैं, कैमरे की सेटिंग देख लें।',
            'बैकग्राउंड बदलने के बाद बालों के आसपास कटा हुआ किनारा दिखना। फ़ोटो पूरे साइज़ में खोलकर देखें।',
            'जहाँ मना हो, वहाँ बैकग्राउंड बदलना। जैसे अमेरिका के वीज़ा के लिए बिना एडिट की फ़ोटो माँगी जाती है।',
            'प्रिंटर ने पेज छोटा कर दिया और फ़ोटो 35 की जगह 33 mm की निकली।',
          ],
        },
      ],
      faq: [
        { q: 'क्या घर के सब लोगों की फ़ोटो एक ही शीट पर आ सकती है?', a: 'हाँ। पहले हर एक की फ़ोटो बनाकर डाउनलोड करें। फिर सबको “एक पेज पर कई फ़ोटो प्रिंट करें” टूल में डालें, “कैसे लगाएँ” में “फ़ोटो का साइज़” चुनें और 35 × 45 mm रखें।' },
        { q: 'फ़ॉर्म में KB की लिमिट है, तब भी यही टूल चलेगा?', a: 'यह टूल नाप सही करता है, KB नहीं। अपने एग्ज़ाम वाला रिसाइज़र लें, या डाउनलोड की हुई फ़ोटो को “फ़ोटो का साइज़ KB में कम करें” से घटा लें।' },
        { q: 'लैपटॉप के कैमरे से फ़ोटो ले सकते हैं?', a: 'हाँ, Webcam Photo टूल से। पर फ़ोन के कैमरे में आम तौर पर बारीकी ज़्यादा आती है।' },
      ],
    },
  },
} satisfies Guide;
