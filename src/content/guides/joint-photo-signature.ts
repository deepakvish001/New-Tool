import type { Guide } from './types';

export default {
  slug: 'joint-photo-signature',
  updated: '2026-12-25',
  tools: ['join-photo-signature', 'photo-with-name-date', 'signature-resizer', 'exam-form-kit'],
  text: {
    en: {
      h1: 'Joint photo and signature in one image, and name with date on the photo',
      title: 'Joint Photo and Signature in One Image',
      description: 'Join your photo and signature in one JPG for a form, and print your name and photo date below the picture, at the exact pixels and KB asked for.',
      intro:
        'Open Join Photo & Signature, add the photo first and the signature second, enter the width, height and KB from your form and download one JPG. If the form wants only your name and the date under the photo, use Add Name & Date to Photo.',
      sections: [
        {
          h: 'Which one does your form want?',
          p: ['The words on the upload page decide this. The three look alike but are made in different ways.'],
          table: {
            head: ['The form asks for', 'What to make', 'Use'],
            rows: [
              ['Photograph and signature in a single file', 'Photo with the signature below it or beside it', 'Join Photo & Signature'],
              ['Photo with name and date', 'Photo with a white strip at the bottom', 'Add Name & Date to Photo'],
              ['Photo and signature in two separate boxes', 'Two files. Do not join them.', 'Exam Form Kit or the resizer for your exam'],
            ],
          },
        },
        {
          h: 'Join the photo and signature',
          steps: [
            'Sign on plain white paper with a dark pen and take a close photo of it.',
            'In Join Photo & Signature drop your photo in box 1 and the signature in box 2.',
            'Choose Signature below or Side by side, as the sample in your form shows.',
            'Type the Width, Height, Min KB and Max KB from the form. The tool starts with 420 × 700 px and 20 to 100 KB. Those are only starting values, not a rule of any exam.',
            'Set the face with Photo zoom and the two position sliders. Photo share decides how much of the image the photo takes.',
            'Turn on Thin border around both only if the sample has one.',
            'Check that KB limit says Pass, then press Download JPG.',
          ],
          tool: { slug: 'join-photo-signature', label: 'Open Join Photo & Signature' },
        },
        {
          h: 'What the numbers mean: 420 × 700 px',
          p: [
            'With Photo share at 76%, the photo gets the top 532 px and the signature the 168 px below it. If you turn on Add name and date, a strip of 84 px goes between them. The photo is then 468 px tall and the signature 148 px. The complete image stays 420 × 700.',
            'The signature is trimmed to the ink and the paper is turned pure white. If a light pen stroke disappears, sign again with a darker pen. You can also switch off Clean signature paper to white, but then the signature photo is used as it is, without trimming, so crop it yourself first.',
          ],
        },
        {
          h: 'Name and date under the photo',
          steps: [
            'Open Add Name & Date to Photo and drop your photo.',
            'Pick a Quick size, such as 3.5 × 4.5 cm with 20–50 KB, or type your own.',
            'Type your name the way it is on the application.',
            'Change Photo date to the day the photo was taken. The box starts with today, which is usually wrong for an older photo.',
            'Move the crop so that the chin does not touch the strip, then download.',
          ],
          p: [
            'The strip is part of the final size. In a 3.5 × 4.5 cm photo at 300 DPI, which is 413 × 531 px, the normal 16% strip takes 85 px and leaves 446 px for the photo. The date is written as day, month, year, for example 05-01-2026.',
          ],
          tool: { slug: 'photo-with-name-date', label: 'Open Add Name & Date to Photo' },
        },
        {
          h: 'Pitfalls',
          list: [
            'Adding name and date when nobody asked for it. Some forms reject photos with text on them.',
            'Using the application date in place of the photo date. Follow the notice. If it asks for the date of the photo, it means the day the photo was taken.',
            'A shape that does not match the form. If the form gives cm, both sides must use the same DPI when you change them to pixels. At 200 DPI, 1 cm is about 79 px.',
            'A signature in capital letters. Bank forms in particular normally reject these.',
            'Typing the name in Hindi when the form was filled in English. It works in the tool, but the spelling should match your application.',
          ],
        },
      ],
      faq: [
        { q: 'Can I drop both files at once?', a: 'Yes, in box 1. The first file becomes the photo and the second the signature. If they come out the wrong way round, add each one to its own box.' },
        { q: 'My joined image is below the minimum KB. What happens?', a: 'The tool adds an invisible comment inside the JPG until the file reaches the minimum. The picture does not change.' },
        { q: 'Can I print the date without the name?', a: 'Yes. Leave Name empty and only the date appears in the strip.' },
      ],
    },
    hi: {
      h1: 'फ़ोटो और सिग्नेचर एक साथ कैसे जोड़ें, और फ़ोटो पर नाम-तारीख कैसे लिखें',
      title: 'फ़ोटो और सिग्नेचर एक साथ कैसे जोड़ें',
      description: 'फ़ॉर्म के लिए फ़ोटो और सिग्नेचर को एक ही JPG में जोड़ें और फ़ोटो के नीचे नाम और तारीख लिखें। पिक्सेल और KB वही रखें जो फ़ॉर्म में माँगे हैं।',
      intro:
        '“फ़ोटो और सिग्नेचर एक साथ जोड़ें” टूल में पहले फ़ोटो डालें, फिर सिग्नेचर। फ़ॉर्म में दी गई चौड़ाई, ऊँचाई और KB भरें और एक JPG डाउनलोड कर लें। फ़ॉर्म सिर्फ़ फ़ोटो पर नाम और तारीख माँग रहा है तो “फ़ोटो पर नाम और तारीख लिखें” टूल लें।',
      sections: [
        {
          h: 'आपका फ़ॉर्म असल में क्या माँग रहा है?',
          p: ['अपलोड वाले पेज के शब्द ध्यान से पढ़ें। तीनों चीज़ें मिलती-जुलती हैं, पर बनती अलग-अलग हैं।'],
          table: {
            head: ['फ़ॉर्म में लिखा है', 'क्या बनाना है', 'किससे'],
            rows: [
              ['फ़ोटो और सिग्नेचर एक ही फ़ाइल में', 'फ़ोटो, और उसके नीचे या बगल में सिग्नेचर', 'फ़ोटो और सिग्नेचर एक साथ जोड़ें'],
              ['नाम और तारीख के साथ फ़ोटो', 'फ़ोटो के नीचे सफ़ेद पट्टी, उसमें नाम और तारीख', 'फ़ोटो पर नाम और तारीख लिखें'],
              ['फ़ोटो और सिग्नेचर के दो अलग बॉक्स', 'दो अलग फ़ाइलें, जोड़ना नहीं है', 'एग्ज़ाम फ़ॉर्म किट'],
            ],
          },
        },
        {
          h: 'फ़ोटो और सिग्नेचर जोड़ने का तरीका',
          steps: [
            'सादे सफ़ेद कागज़ पर गहरे पेन से सिग्नेचर करें और पास से फ़ोटो लें।',
            'टूल के पहले बॉक्स में अपनी फ़ोटो और दूसरे में सिग्नेचर डालें।',
            'फ़ॉर्म के नमूने के हिसाब से “सिग्नेचर नीचे” या “अगल-बगल” चुनें।',
            'चौड़ाई, ऊँचाई और KB फ़ॉर्म से देखकर भरें। शुरू में 420 × 700 px और 20 से 100 KB भरा मिलता है। यह बस शुरुआत के लिए है, किसी एग्ज़ाम का नियम नहीं।',
            '“फ़ोटो ज़ूम” और बाएँ-दाएँ, ऊपर-नीचे वाले स्लाइडर से चेहरा सही जगह लाएँ। “फ़ोटो का हिस्सा” से तय होता है कि फ़ोटो कितनी जगह ले।',
            'बॉर्डर तभी लगाएँ जब नमूने में हो।',
            '“KB लिमिट” के आगे “पास” दिखे तो JPG डाउनलोड कर लें।',
          ],
          tool: { slug: 'join-photo-signature', label: 'फ़ोटो और सिग्नेचर जोड़ें' },
        },
        {
          h: '420 × 700 px में किसे कितनी जगह मिलती है',
          p: [
            'फ़ोटो का हिस्सा 76% हो तो ऊपर के 532 px फ़ोटो को और नीचे के 168 px सिग्नेचर को मिलते हैं। “नाम और तारीख जोड़ें” चालू करने पर दोनों के बीच 84 px की पट्टी आ जाती है। तब फ़ोटो 468 px और सिग्नेचर 148 px का रह जाता है। पूरी इमेज 420 × 700 ही रहती है।',
            'टूल सिग्नेचर को स्याही तक काटता है और कागज़ को सफ़ेद कर देता है। हल्की लकीर गायब हो रही हो तो गहरे पेन से दोबारा सिग्नेचर करें। “सिग्नेचर का कागज़ सफ़ेद करें” बंद भी कर सकते हैं, पर तब फ़ोटो बिना कटे लगती है, इसलिए पहले उसे ख़ुद क्रॉप कर लें।',
          ],
        },
        {
          h: 'फ़ोटो के नीचे नाम और तारीख लिखना',
          steps: [
            '“फ़ोटो पर नाम और तारीख लिखें” टूल में फ़ोटो डालें।',
            '“तैयार साइज़” में से चुनें, जैसे 3.5 × 4.5 cm, 20–50 KB, या अपना साइज़ भरें।',
            'नाम वैसे ही लिखें जैसे आवेदन में है।',
            'तारीख बदलकर वह दिन चुनें जब फ़ोटो खींची गई थी। शुरू में वहाँ आज की तारीख रहती है।',
            'क्रॉप ऐसे रखें कि ठुड्डी पट्टी से न छुए, फिर डाउनलोड करें।',
          ],
          p: [
            'पट्टी फ़ोटो के साइज़ के अंदर ही बनती है। 300 DPI पर 3.5 × 4.5 cm की फ़ोटो 413 × 531 px की होती है। उसमें 16% वाली पट्टी 85 px लेती है और फ़ोटो के लिए 446 px बचते हैं। तारीख दिन, महीना, साल के क्रम में आती है, जैसे 05-01-2026।',
          ],
          tool: { slug: 'photo-with-name-date', label: 'नाम और तारीख लिखें' },
        },
        {
          h: 'इन बातों का ध्यान रखें',
          list: [
            'फ़ॉर्म ने न माँगा हो तो नाम और तारीख न लिखें। कुछ फ़ॉर्म में लिखावट वाली फ़ोटो रिजेक्ट हो जाती है।',
            'आवेदन की तारीख और फ़ोटो की तारीख अलग चीज़ें हैं। नोटिस में फ़ोटो की तारीख माँगी हो तो वही दिन लिखें जब फ़ोटो खींची गई थी।',
            'साइज़ cm में दिया हो तो चौड़ाई और ऊँचाई दोनों को एक ही DPI से पिक्सेल में बदलें। 200 DPI पर 1 cm करीब 79 px होता है।',
            'सिग्नेचर कैपिटल अक्षरों में न करें। बैंक के फ़ॉर्म में ये आम तौर पर रिजेक्ट होते हैं।',
            'टूल में नाम हिंदी में भी लिख सकते हैं, पर फ़ॉर्म अंग्रेज़ी में भरा है तो नाम भी वैसे ही लिखें।',
          ],
        },
      ],
      faq: [
        { q: 'क्या दोनों फ़ाइलें एक साथ डाल सकते हैं?', a: 'हाँ, पहले बॉक्स में। पहली फ़ाइल फ़ोटो मानी जाती है और दूसरी सिग्नेचर। उल्टा हो जाए तो दोनों को अपने-अपने बॉक्स में अलग से डाल दें।' },
        { q: 'जुड़ी हुई इमेज कम से कम KB से छोटी बनी तो?', a: 'टूल JPG के अंदर एक न दिखने वाला कमेंट जोड़कर उसे लिमिट तक ले आता है। तस्वीर नहीं बदलती।' },
        { q: 'क्या सिर्फ़ तारीख लिख सकते हैं, नाम के बिना?', a: 'हाँ। नाम वाला बॉक्स खाली छोड़ दें, पट्टी में सिर्फ़ तारीख आएगी।' },
      ],
    },
  },
} satisfies Guide;
