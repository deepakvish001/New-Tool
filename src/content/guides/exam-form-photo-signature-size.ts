import type { Guide } from './types';

export default {
  slug: 'exam-form-photo-signature-size',
  updated: '2026-12-25',
  tools: ['exam-form-kit', 'ssc-photo-signature-resizer', 'ibps-photo-signature-resizer', 'rrb-photo-signature-resizer', 'signature-resizer', 'thumb-impression-resizer'],
  text: {
    en: {
      h1: 'Photo and signature size for exam forms, exam by exam',
      title: 'Exam Form Photo and Signature Size: Full List',
      description: 'Photo and signature size in cm, pixels and KB for SSC, UPSC, IBPS, SBI, RRB, NEET, JEE, GATE, CUET, UGC NET and CTET, and which are confirmed.',
      intro:
        'There is no single size for all exams. Many forms use a 3.5 × 4.5 cm photo and a wide, short signature, both as JPG, but the KB limits differ a lot: IBPS wants a signature of 10 to 20 KB, while JEE Main allows up to 100 KB. Find your exam in the table, then compare it with your own notification before you upload.',
      sections: [
        {
          h: 'Photo and signature limits for 12 exams',
          p: [
            'These are the same values our exam tools use. The last column says how far each one could be checked. "Not confirmed" means the official notice could not be opened, so the figures come from exam guides that quote it.',
          ],
          table: {
            head: ['Exam', 'Photo', 'Signature', 'Confirmed?'],
            rows: [
              ['SSC (CGL 2026)', 'Taken live in the form. Older limit: 3.5 × 4.5 cm, 20–50 KB', '6 × 2 cm, 10–20 KB', 'Not confirmed. The photo uses older limits. For the signature, one annexure is reported to give 4 × 2 cm.'],
              ['UPSC Civil Services 2026', 'No fixed pixel size, 20–200 KB', '350 × 350 to 500 × 500 px, 20–100 KB, three signatures in one image', 'Not confirmed'],
              ['NDA and NA (II) 2026', 'No fixed pixel size, 20–200 KB', '350 × 350 to 500 × 500 px, 20–100 KB', 'Not confirmed. Guides say three signatures in one image, so check whether your notice wants one or three.'],
              ['IBPS PO/MT and Clerk (CRP XVI)', '200 × 230 px, 20–50 KB', '140 × 60 px, 10–20 KB', 'Confirmed: sizes and KB limits match both notifications'],
              ['SBI PO 2026', '200 × 230 px, 20–50 KB', '140 × 60 px, 10–20 KB', 'Not confirmed. They match the IBPS limits, which are confirmed.'],
              ['Railway RRB NTPC (CEN 07/2026)', 'Taken live. For older notices we use 35 × 45 mm, 30–50 KB', '35 × 20 mm box, at least 140 × 60 px, 30–49 KB', 'Signature: confirmed. Photo: not confirmed, the notice gives no file limit.'],
              ['NEET UG 2026', '3.5 × 4.5 cm, 10–200 KB', '3.5 × 1.5 cm, 10–100 KB', 'Confirmed for passport photo and signature'],
              ['JEE Main 2027', '3.5 × 4.5 cm, 10–200 KB', '3.5 × 1.5 cm, 10–100 KB', 'KB limits confirmed. The bulletin gives no cm; these are the usual shapes.'],
              ['GATE 2027', '200 × 260 to 530 × 690 px, 5–600 KB', '250 × 80 to 580 × 180 px, 3–300 KB', 'Confirmed against the GATE 2027 page'],
              ['CUET UG 2026', '3.5 × 4.5 cm, 10–200 KB', '3.5 × 1.5 cm, 10–50 KB', 'KB limits confirmed. The bulletin gives no cm. CUET PG was not checked.'],
              ['UGC NET December 2026', '3.5 × 4.5 cm, 10–200 KB', '3.5 × 1.5 cm, 10–50 KB', 'KB limits confirmed. The cm size is the usual shape for NTA forms.'],
              ['CTET September 2026', '3.5 × 4.5 cm, 10–100 KB', '3.5 × 1.5 cm, 3–30 KB', 'Confirmed: both sizes and KB limits'],
            ],
          },
        },
        {
          h: 'Other pictures some forms ask for',
          table: {
            head: ['File', 'Size', 'Confirmed?'],
            rows: [
              ['IBPS left thumb impression', '240 × 240 px, 20–50 KB', 'Confirmed'],
              ['IBPS handwritten declaration', '800 × 400 px, 50–100 KB', 'Confirmed'],
              ['SBI thumb and declaration', 'Same as IBPS', 'Not confirmed'],
              ['NEET postcard photo', '4 × 6 in, 10–200 KB', 'Not confirmed, the limit is from exam guides. The 2026 upload list does not include it.'],
              ['NEET finger and thumb sheet', '10–200 KB, no fixed pixel size', 'KB limits confirmed'],
            ],
          },
        },
        {
          h: 'Make every file for one form',
          p: ['The Exam Form Kit starts from the limits above and keeps the photo, signature and certificates together.'],
          steps: [
            'Pick your exam. For any other form choose Another exam.',
            'Open the notification next to it. If a number is different, press Edit limits and type the one from the notification.',
            'Add your photo and signature. Each is cropped, resized and compressed as soon as you add it. Drag the box if the crop is off.',
            'Add marksheets or ID under Documents, and type the KB limit for each.',
            'Read the result beside each file, fix anything marked Fail, then press Download everything.',
          ],
          tool: { slug: 'exam-form-kit', label: 'Open the Exam Form Kit' },
        },
        {
          h: 'How cm, pixels and KB fit together',
          p: [
            'Cm is the size on paper, pixels are the dots in the file, and KB is the weight of the file. DPI joins the first two. A 3.5 × 4.5 cm photo is 276 × 354 px at 200 DPI and 413 × 531 px at 300 DPI. Both are correct when the notice gives only cm.',
            'KB is a separate rule. A photo can have the right pixels and still be refused because it is 60 KB in a form that stops at 50.',
          ],
        },
        {
          h: 'Why uploads get rejected',
          list: [
            'The file is under the minimum. Small signatures often come out below 10 KB. The exam tools fill the gap with an invisible comment inside the JPG and leave the picture alone.',
            'It is right at the limit. Some portals count 1 KB as 1,000 bytes and others as 1,024. The exam tools aim for a size that passes both ways when the range leaves room.',
            'A PNG was renamed to .jpg. The name changes but the format does not. Convert it instead.',
            'The signature is in capital letters. IBPS style notices normally reject these. Sign in running handwriting, in black ink on white paper.',
            'There is one signature where three are needed. Exam guides say the UPSC 2026 rules ask for three, one below the other, in one image.',
          ],
        },
      ],
      faq: [
        { q: 'My exam is not in the table. Which size should I use?', a: 'Take it from the notification or the upload page itself. In the Exam Form Kit choose Another exam and type the width, height and KB range. Do not guess from a similar exam.' },
        { q: 'Which signature size works for most NTA forms?', a: 'A 3.5 × 1.5 cm JPG between 10 and 30 KB fits the current NEET, JEE Main, CUET UG and UGC NET limits in the table, and also the older 4 to 30 KB limit that some guides still quote.' },
        { q: 'SSC did not ask me for a photo file. Is something wrong?', a: 'No. SSC takes the photo live through the webcam or its app, so the signature is normally the only picture you upload.' },
      ],
    },
    hi: {
      h1: 'एग्ज़ाम फ़ॉर्म में फ़ोटो और सिग्नेचर का साइज़: हर एग्ज़ाम की लिस्ट',
      title: 'एग्ज़ाम फ़ॉर्म फ़ोटो और सिग्नेचर साइज़ की लिस्ट',
      description: 'SSC, UPSC, IBPS, SBI, RRB, NEET, JEE, GATE, CUET, UGC NET और CTET में फ़ोटो और सिग्नेचर कितने cm, px और KB का चाहिए, और किसकी पुष्टि हुई है।',
      intro:
        'सब एग्ज़ाम का एक ही साइज़ नहीं होता। कई फ़ॉर्म में फ़ोटो 3.5 × 4.5 cm की और सिग्नेचर चौड़ा और कम ऊँचा लगता है, दोनों JPG में। फ़र्क KB में आता है: IBPS में सिग्नेचर 10 से 20 KB का चाहिए, जबकि JEE Main में 100 KB तक चलता है। नीचे अपना एग्ज़ाम देखें और अपलोड से पहले अपने नोटिफ़िकेशन से मिला लें।',
      sections: [
        {
          h: '12 एग्ज़ाम की फ़ोटो और सिग्नेचर लिमिट',
          p: [
            'हमारे एग्ज़ाम टूल भी यही लिमिट लेते हैं। आख़िरी कॉलम बताता है कि किस नंबर को कहाँ तक जाँचा जा सका। “पुष्टि नहीं हुई” का मतलब है कि आधिकारिक नोटिस नहीं खुल पाया और नंबर उन एग्ज़ाम गाइड से लिए गए हैं जो नोटिस का हवाला देती हैं।',
          ],
          table: {
            head: ['एग्ज़ाम', 'फ़ोटो', 'सिग्नेचर', 'पुष्टि हुई?'],
            rows: [
              ['SSC (CGL 2026)', 'फ़ॉर्म में लाइव ली जाती है। पुरानी लिमिट: 3.5 × 4.5 cm, 20–50 KB', '6 × 2 cm, 10–20 KB', 'पुष्टि नहीं हुई। फ़ोटो की लिमिट पुरानी है। सिग्नेचर के लिए नोटिस के एक परिशिष्ट में 4 × 2 cm बताया जाता है।'],
              ['UPSC सिविल सर्विसेज़ 2026', 'पिक्सेल तय नहीं, 20–200 KB', '350 × 350 से 500 × 500 px, 20–100 KB, एक इमेज में तीन सिग्नेचर', 'पुष्टि नहीं हुई'],
              ['NDA और NA (II) 2026', 'पिक्सेल तय नहीं, 20–200 KB', '350 × 350 से 500 × 500 px, 20–100 KB', 'पुष्टि नहीं हुई। गाइड एक इमेज में तीन सिग्नेचर बताती हैं, नोटिस में देख लें कि एक चाहिए या तीन।'],
              ['IBPS PO/MT और Clerk (CRP XVI)', '200 × 230 px, 20–50 KB', '140 × 60 px, 10–20 KB', 'हाँ, साइज़ और KB दोनों नोटिफ़िकेशन से मिलते हैं'],
              ['SBI PO 2026', '200 × 230 px, 20–50 KB', '140 × 60 px, 10–20 KB', 'पुष्टि नहीं हुई। ये IBPS की लिमिट जैसी हैं, जिनकी पुष्टि हुई है।'],
              ['रेलवे RRB NTPC (CEN 07/2026)', 'लाइव ली जाती है। पुराने नोटिस के लिए हम 35 × 45 mm, 30–50 KB लेते हैं', '35 × 20 mm का बॉक्स, कम से कम 140 × 60 px, 30–49 KB', 'सिग्नेचर: हाँ। फ़ोटो: नहीं, नोटिस में फ़ाइल की लिमिट नहीं दी है।'],
              ['NEET UG 2026', '3.5 × 4.5 cm, 10–200 KB', '3.5 × 1.5 cm, 10–100 KB', 'पासपोर्ट फ़ोटो और सिग्नेचर के लिए हाँ'],
              ['JEE Main 2027', '3.5 × 4.5 cm, 10–200 KB', '3.5 × 1.5 cm, 10–100 KB', 'KB के लिए हाँ। बुलेटिन में cm नहीं दिया है, यह आम आकार है।'],
              ['GATE 2027', '200 × 260 से 530 × 690 px, 5–600 KB', '250 × 80 से 580 × 180 px, 3–300 KB', 'हाँ, GATE 2027 के पेज से मिलाया गया है'],
              ['CUET UG 2026', '3.5 × 4.5 cm, 10–200 KB', '3.5 × 1.5 cm, 10–50 KB', 'KB के लिए हाँ। बुलेटिन में cm नहीं है। CUET PG की जाँच नहीं हुई।'],
              ['UGC NET दिसंबर 2026', '3.5 × 4.5 cm, 10–200 KB', '3.5 × 1.5 cm, 10–50 KB', 'KB के लिए हाँ। cm वाला साइज़ NTA फ़ॉर्म का आम आकार है।'],
              ['CTET सितंबर 2026', '3.5 × 4.5 cm, 10–100 KB', '3.5 × 1.5 cm, 3–30 KB', 'हाँ, दोनों साइज़ और KB'],
            ],
          },
        },
        {
          h: 'कुछ फ़ॉर्म में ये इमेज भी लगती हैं',
          table: {
            head: ['फ़ाइल', 'साइज़', 'पुष्टि हुई?'],
            rows: [
              ['IBPS: बाएँ अंगूठे का निशान', '240 × 240 px, 20–50 KB', 'हाँ'],
              ['IBPS: हाथ से लिखा डिक्लेरेशन', '800 × 400 px, 50–100 KB', 'हाँ'],
              ['SBI: अंगूठा और डिक्लेरेशन', 'IBPS जैसा ही', 'पुष्टि नहीं हुई'],
              ['NEET: पोस्टकार्ड फ़ोटो', '4 × 6 इंच, 10–200 KB', 'नहीं, लिमिट एग्ज़ाम गाइड से है। 2026 की अपलोड लिस्ट में यह फ़ोटो नहीं है।'],
              ['NEET: उँगलियों और अंगूठे की शीट', '10–200 KB, पिक्सेल तय नहीं', 'KB के लिए हाँ'],
            ],
          },
        },
        {
          h: 'एक फ़ॉर्म की सारी फ़ाइलें साथ में बनाएँ',
          p: ['एग्ज़ाम फ़ॉर्म किट में ऊपर वाली लिमिट पहले से भरी हैं। फ़ोटो, सिग्नेचर और मार्कशीट सब उसी एक पेज पर तैयार हो जाते हैं।'],
          steps: [
            'अपना एग्ज़ाम चुनें। लिस्ट में न हो तो “कोई और एग्ज़ाम” चुनें।',
            'नोटिफ़िकेशन सामने रखें। कोई नंबर अलग दिखे तो “लिमिट बदलें” दबाकर नोटिफ़िकेशन वाला नंबर भर दें।',
            'फ़ोटो और सिग्नेचर जोड़ें। जोड़ते ही इमेज कटकर सही साइज़ और KB में आ जाती है। कटाई ठीक न लगे तो बॉक्स खिसका दें।',
            '“डॉक्यूमेंट” में मार्कशीट या ID जोड़ें और हर एक की KB लिमिट लिखें।',
            'हर फ़ाइल के आगे नतीजा देखें। “फ़ेल” वाली फ़ाइल ठीक करें, फिर सब एक साथ डाउनलोड कर लें।',
          ],
          tool: { slug: 'exam-form-kit', label: 'एग्ज़ाम फ़ॉर्म किट खोलें' },
        },
        {
          h: 'cm, पिक्सेल और KB में क्या फ़र्क है',
          p: [
            'cm मतलब कागज़ पर साइज़, पिक्सेल मतलब फ़ाइल में कितने बिंदु हैं, और KB मतलब फ़ाइल कितनी भारी है। cm और पिक्सेल को DPI जोड़ता है। 3.5 × 4.5 cm की फ़ोटो 200 DPI पर 276 × 354 px की बनती है और 300 DPI पर 413 × 531 px की। नोटिस में सिर्फ़ cm लिखा हो तो दोनों सही हैं।',
            'KB का नियम अलग चलता है। पिक्सेल बिल्कुल सही हों, तब भी 60 KB की फ़ोटो उस फ़ॉर्म में नहीं जाएगी जहाँ लिमिट 50 KB है।',
          ],
        },
        {
          h: 'फ़ोटो या सिग्नेचर रिजेक्ट क्यों होता है',
          list: [
            'फ़ाइल कम से कम वाली लिमिट से छोटी है। छोटा सिग्नेचर अक्सर 10 KB से नीचे आ जाता है। हमारे एग्ज़ाम टूल JPG के अंदर एक न दिखने वाला कमेंट जोड़कर यह कमी पूरी करते हैं, तस्वीर वैसी ही रहती है।',
            'फ़ाइल ठीक लिमिट पर है। कुछ पोर्टल 1 KB को 1,000 बाइट गिनते हैं और कुछ 1,024। लिमिट में गुंजाइश हो तो एग्ज़ाम टूल ऐसा साइज़ रखते हैं जो दोनों में पास हो।',
            'PNG का नाम बदलकर .jpg कर दिया गया। नाम बदलने से फ़ॉर्मैट नहीं बदलता। फ़ाइल को JPG में बदलना पड़ता है।',
            'सिग्नेचर कैपिटल अक्षरों में है। IBPS जैसे फ़ॉर्म में ये आम तौर पर रिजेक्ट होते हैं। सफ़ेद कागज़ पर काली स्याही से, मिलाकर लिखी लिखावट में सिग्नेचर करें।',
            'तीन की जगह एक ही सिग्नेचर है। एग्ज़ाम गाइड के मुताबिक UPSC के 2026 के नियम एक ही इमेज में एक के नीचे एक तीन सिग्नेचर माँगते हैं।',
          ],
        },
      ],
      faq: [
        { q: 'मेरा एग्ज़ाम इस लिस्ट में नहीं है। कौन सा साइज़ लूँ?', a: 'नोटिफ़िकेशन या अपलोड वाले पेज पर जो लिखा है, वही। एग्ज़ाम फ़ॉर्म किट में “कोई और एग्ज़ाम” चुनकर चौड़ाई, ऊँचाई और KB भर दें। मिलते-जुलते एग्ज़ाम से अंदाज़ा न लगाएँ।' },
        { q: 'NTA के ज़्यादातर फ़ॉर्म में कौन सा सिग्नेचर चल जाएगा?', a: '3.5 × 1.5 cm का JPG, 10 से 30 KB के बीच। यह ऊपर दी गई NEET, JEE Main, CUET UG और UGC NET की मौजूदा लिमिट में आता है और 4 से 30 KB वाली पुरानी लिमिट में भी, जो कुछ गाइड अब भी बताती हैं।' },
        { q: 'SSC के फ़ॉर्म ने फ़ोटो की फ़ाइल माँगी ही नहीं। क्या यह ठीक है?', a: 'हाँ। SSC फ़ोटो वेबकैम या अपने ऐप से लाइव लेता है। आम तौर पर अपलोड सिर्फ़ सिग्नेचर करना होता है।' },
      ],
    },
  },
} satisfies Guide;
