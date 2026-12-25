import type { Guide } from './types';

export default {
  slug: 'heic-iphone-photo-to-jpg',
  updated: '2026-12-25',
  tools: ['heic-to-jpg', 'image-resizer-kb', 'images-to-pdf', 'heic-to-png', 'exam-form-kit'],
  text: {
    en: {
      h1: 'How to turn iPhone HEIC photos into JPG',
      title: 'HEIC to JPG: Convert iPhone Photos',
      description: 'A form or computer will not take your iPhone photo? Convert HEIC to JPG, one or many at a time, and set the iPhone to save JPG from now on.',
      intro:
        'Add the photos to HEIC to JPG and they are converted as soon as they load. Download each JPG, or all of them in one ZIP. To stop getting HEIC files, open the Camera settings on the iPhone, go to Formats and choose Most Compatible.',
      sections: [
        {
          h: 'Convert the photos',
          steps: [
            'Open HEIC to JPG and choose your photos. You can pick many at once.',
            'Wait a moment on the first use. The part that reads HEIC is about 1 MB and loads once.',
            'Look at the preview. Quality starts at 92%, which suits printing and sharing. Lower it only if you need smaller files.',
            'Press Download for one photo or Download all (ZIP) for the whole set.',
          ],
          tool: { slug: 'heic-to-jpg', label: 'Convert HEIC to JPG' },
        },
        {
          h: 'You may not need to convert at all',
          p: ['Many people convert first, then resize, then compress. Each JPG save loses a little quality. These tools read HEIC directly, so go straight to the one for your job.'],
          table: {
            head: ['What you want', 'Add the HEIC photo to'],
            rows: [
              ['A photo under 20 or 50 KB for a form', 'Resize Image to KB'],
              ['Photo and signature for an exam', 'Exam Form Kit'],
              ['A PDF of document photos under a KB limit', 'Images to PDF Under a KB Limit'],
              ['A 35 × 45 mm photo and print sheet', 'Passport Photo Maker'],
            ],
          },
          tool: { slug: 'image-resizer-kb', set: { kb: 50 }, label: 'HEIC straight to a 50 KB JPG' },
        },
        {
          h: 'What HEIC is, and why sites refuse it',
          p: [
            'HEIC is the file type an iPhone uses when its camera is set to High Efficiency. It packs a photo into less space than JPG at a similar quality. The catch is support. Many upload forms accept only JPG or PNG, and some computers show no preview of a HEIC file.',
            'So do not be surprised if the JPG is larger than the original. The converter shows Larger by in that case. Nothing went wrong, JPG simply needs more room.',
          ],
        },
        {
          h: 'Make the iPhone save JPG from now on',
          steps: [
            'Open Settings and then Camera.',
            'Tap Formats.',
            'Choose Most Compatible.',
          ],
          p: ['This changes new photos only. The ones already in your gallery stay HEIC, so convert those when you need them. JPG photos also take more space on the phone. If storage is tight, keep High Efficiency and convert only what you send.'],
        },
        {
          h: 'Things to watch',
          list: [
            'Renaming photo.heic to photo.jpg does not convert it. The form still finds HEIC inside and rejects the file.',
            'A burst or a file with several pictures gives you only its main picture.',
            'The JPG is saved fresh from the picture, so the date and place stored inside the HEIC file are not carried over. That is good for privacy. If you need them, keep the original too.',
            'If a photo does not open, it may not have finished downloading from cloud storage. Open it once in your gallery, then try again.',
            'Very large sets need memory. If the page becomes slow, do the photos in smaller groups.',
          ],
        },
        {
          h: 'JPG or PNG?',
          p: ['Take JPG for camera photos and for almost every form. PNG keeps every pixel but makes a much larger file from a photo. HEIC to PNG makes sense when you plan to edit the picture several times before the final save.'],
          tool: { slug: 'heic-to-png', label: 'Open HEIC to PNG' },
        },
      ],
      faq: [
        { q: 'Does converting reduce the quality?', a: 'A little, because JPG is saved again with compression. At the normal 92% you are unlikely to see it on a phone or a print. Width and height in pixels stay the same.' },
        { q: 'Will this work on Android or Windows?', a: 'Yes. The page brings its own HEIC reader, so the device does not need to support the format.' },
        { q: 'What is a .heif file?', a: 'It belongs to the same family, and the converter opens it as well.' },
      ],
    },
    hi: {
      h1: 'iPhone की HEIC फ़ोटो को JPG में कैसे बदलें',
      title: 'HEIC को JPG में कैसे बदलें (iPhone फ़ोटो)',
      description: 'फ़ॉर्म या कंप्यूटर iPhone की फ़ोटो नहीं ले रहा? HEIC को JPG में बदलें, एक या कई फ़ोटो एक साथ। साथ में जानें कि iPhone सीधे JPG में कैसे सेव करे।',
      intro:
        '“HEIC को JPG में बदलें” टूल में फ़ोटो डालें, वे अपने-आप बदल जाती हैं। एक-एक JPG डाउनलोड करें या सारी एक ZIP में लें। आगे से HEIC चाहिए ही नहीं, तो iPhone में कैमरे की सेटिंग में Formats खोलकर Most Compatible चुन दें।',
      sections: [
        {
          h: 'फ़ोटो बदलने का तरीका',
          steps: [
            'टूल खोलें और फ़ोटो चुनें। एक बार में कई फ़ोटो चुन सकते हैं।',
            'पहली बार थोड़ा रुकें। HEIC पढ़ने वाला हिस्सा करीब 1 MB का है और एक ही बार लोड होता है।',
            'प्रीव्यू देख लें। क्वालिटी 92% पर रहती है, जो प्रिंट और शेयर दोनों के लिए ठीक है। फ़ाइल छोटी चाहिए तभी घटाएँ।',
            'एक फ़ोटो डाउनलोड करें, या सारी फ़ोटो ZIP में।',
          ],
          tool: { slug: 'heic-to-jpg', label: 'HEIC को JPG में बदलें' },
        },
        {
          h: 'हो सकता है बदलने की ज़रूरत ही न हो',
          p: ['लोग पहले JPG बनाते हैं, फिर साइज़ बदलते हैं, फिर KB घटाते हैं। JPG हर बार सेव होने पर थोड़ी बिगड़ती है। नीचे के टूल HEIC सीधे खोल लेते हैं, इसलिए सीधे काम वाले टूल पर जाएँ।'],
          table: {
            head: ['क्या चाहिए', 'HEIC फ़ोटो यहाँ डालें'],
            rows: [
              ['फ़ॉर्म के लिए 20 या 50 KB की फ़ोटो', 'फ़ोटो का साइज़ KB में कम करें'],
              ['एग्ज़ाम के लिए फ़ोटो और सिग्नेचर', 'एग्ज़ाम फ़ॉर्म किट'],
              ['कागज़ों की फ़ोटो से तय KB की PDF', 'फ़ोटो से तय KB की PDF बनाएँ'],
              ['35 × 45 mm की फ़ोटो और प्रिंट शीट', 'पासपोर्ट साइज़ फ़ोटो बनाएँ'],
            ],
          },
          tool: { slug: 'image-resizer-kb', set: { kb: 50 }, label: 'HEIC से सीधे 50 KB की JPG' },
        },
        {
          h: 'HEIC क्या है और साइट इसे क्यों नहीं लेती',
          p: [
            'iPhone का कैमरा High Efficiency पर हो तो फ़ोटो HEIC में सेव होती है। यह लगभग वैसी ही क्वालिटी JPG से कम जगह में रख लेता है। दिक्कत यह है कि हर जगह चलता नहीं। बहुत से फ़ॉर्म सिर्फ़ JPG या PNG लेते हैं और कुछ कंप्यूटर इसका प्रीव्यू भी नहीं दिखाते।',
            'इसीलिए बनी हुई JPG असली फ़ाइल से बड़ी निकल सकती है। टूल में तब “साइज़ बढ़ा” लिखा दिखेगा। कुछ गड़बड़ नहीं हुई, JPG को जगह ही ज़्यादा लगती है।',
          ],
        },
        {
          h: 'iPhone अब से JPG में ही सेव करे',
          steps: [
            'Settings खोलें, फिर Camera।',
            'Formats पर टैप करें।',
            'Most Compatible चुनें।',
          ],
          p: ['यह सेटिंग सिर्फ़ नई फ़ोटो पर लगती है। गैलरी की पुरानी फ़ोटो HEIC ही रहेंगी, उन्हें ज़रूरत पड़ने पर बदल लें। JPG फ़ोन में ज़्यादा जगह भी लेती है। जगह कम हो तो High Efficiency रहने दें और सिर्फ़ वही फ़ोटो बदलें जो भेजनी है।'],
        },
        {
          h: 'ध्यान देने वाली बातें',
          list: [
            'photo.heic का नाम बदलकर photo.jpg करने से फ़ोटो नहीं बदलती। अंदर HEIC ही रहता है और फ़ॉर्म उसे लौटा देता है।',
            'बर्स्ट या एक फ़ाइल में कई तस्वीरें हों तो सिर्फ़ मुख्य तस्वीर मिलती है।',
            'नई JPG में वह तारीख और जगह नहीं जाती जो HEIC फ़ाइल के अंदर सेव थी। प्राइवेसी के लिए यह अच्छा है। वह जानकारी चाहिए तो असली फ़ोटो भी सँभालकर रखें।',
            'कोई फ़ोटो न खुले तो शायद वह क्लाउड से पूरी डाउनलोड नहीं हुई। पहले गैलरी में खोलें, फिर दोबारा डालें।',
            'सैकड़ों फ़ोटो एक साथ डालने पर फ़ोन धीमा हो सकता है। थोड़ी-थोड़ी करके डालें।',
          ],
        },
        {
          h: 'JPG लें या PNG?',
          p: ['कैमरे की फ़ोटो और लगभग हर फ़ॉर्म के लिए JPG। PNG हर पिक्सेल वैसा ही रखता है, पर फ़ोटो की फ़ाइल बहुत बड़ी बन जाती है। PNG तब काम का है जब फ़ोटो को कई बार एडिट करना हो।'],
          tool: { slug: 'heic-to-png', label: 'HEIC to PNG खोलें (अंग्रेज़ी में)' },
        },
      ],
      faq: [
        { q: 'क्या बदलने से क्वालिटी घटती है?', a: 'थोड़ी सी, क्योंकि JPG दोबारा दबकर सेव होती है। 92% पर फ़ोन या प्रिंट में फ़र्क दिखना मुश्किल है। चौड़ाई और ऊँचाई के पिक्सेल उतने ही रहते हैं।' },
        { q: 'क्या यह Android और Windows पर भी चलेगा?', a: 'हाँ। HEIC पढ़ने वाला हिस्सा इसी पेज के साथ आता है, इसलिए फ़ोन या कंप्यूटर में HEIC का सपोर्ट होना ज़रूरी नहीं।' },
        { q: '.heif फ़ाइल क्या होती है?', a: 'यह भी उसी परिवार का फ़ॉर्मैट है और इस टूल में खुल जाता है।' },
      ],
    },
  },
} satisfies Guide;
