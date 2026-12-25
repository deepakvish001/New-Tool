import type { Guide } from './types';

export default {
  slug: 'resume-pdf-on-phone',
  updated: '2026-12-25',
  tools: ['job-application-kit', 'resume-builder', 'cover-letter-builder', 'pdf-merge'],
  text: {
    en: {
      h1: 'Make a resume PDF on your phone, with cover letter and certificates in one file',
      title: 'Make a Resume PDF on Your Phone, With Certificates',
      description: 'Fill in your details once and get a resume, a cover letter and your certificates in one PDF under 2 MB, plus a short email ready to send.',
      intro:
        'Use the Job Application Kit. You type your details once, it writes the resume, the cover letter and a short email from them, and you add certificates as photos or PDFs. At the end you choose a size limit such as 2 MB and download one PDF.',
      sections: [
        {
          h: 'Keep these ready',
          list: [
            'The exact job title and company name from the advertisement.',
            'Dates for each job, and marks for each course if you want to show them.',
            'Two or three things you did in each job, with a number where you have one. "Prepared 40 invoices a month" says more than "handled billing".',
            'Clear photos or PDFs of your marksheets and certificates.',
          ],
        },
        {
          h: 'Build the application',
          steps: [
            'Open the kit and choose I have work experience or This is my first job. A sample in English or Hindi shows what goes where.',
            'Fill in Your details. For the summary at the top, press Write it from my details and then change it to your own words.',
            'In Resume and letter pick Classic, Sidebar or Header band. Read the letter and edit whatever does not sound like you.',
            'In Certificates add your files. Give each one a proper name, turn sideways pages, and set the order of the final PDF.',
            'In Check fix whatever is marked, for example a phone number with a digit missing.',
            'In Download and send choose the size limit and download the complete PDF, the separate files, or everything as a ZIP.',
          ],
          tool: { slug: 'job-application-kit', label: 'Open the Job Application Kit' },
        },
        {
          h: 'Which layout to pick',
          table: {
            head: ['Layout', 'Looks like', 'Use it when'],
            rows: [
              ['Classic', 'One column, plain headings', 'You apply through an online portal'],
              ['Sidebar', 'Contact and skills at the side', 'A person will open the file'],
              ['Header band', 'Coloured header, two columns', 'A person will open it and a bit of colour suits the job'],
            ],
          },
        },
        {
          h: 'One PDF or separate files?',
          p: [
            'Send one PDF when you apply by email or WhatsApp, because there is only one thing to open. Use separate files when the portal has its own upload box for the resume and another for certificates. The kit makes both, so you do not have to decide at the start.',
            'Resume first, then the letter, then certificates with the latest qualification on top is a sensible order. If you want the letter first, move it up in the list.',
          ],
        },
        {
          h: 'Getting it under the size limit',
          p: [
            'You can choose from 200 KB up to 20 MB. The kit reduces only the pictures, step by step, and stops as soon as the file fits. English text in the resume and letter stays sharp and can be selected.',
            'With a small limit and many scans it may not fit. Then leave out a certificate that the employer did not ask for.',
          ],
        },
        {
          h: 'Mistakes that cost an interview',
          list: [
            'Sample text left in the form. The kit marks this as something to fix, so do not skip the Check step.',
            'The previous company in the letter. Change the company in Your details. If you edited the letter by hand, it no longer follows your details, so read it again.',
            'Skills added only because the advertisement mentions them. The kit can compare your resume with the text of the advertisement, but add a word only if it is true for you. The comparison is a list of words, not a score.',
            'A Hindi resume for a big online portal. Hindi text is stored as a picture, so people can read it but screening software cannot. Keep an English version too.',
            'Closing the page too early. Your text is saved in the browser, but photos and certificates are not. Download before you leave.',
          ],
        },
        {
          h: 'Only a resume, nothing else',
          p: ['The Resume Builder makes just the resume. Freshers can tick Show education before experience. If you later need certificates with it, join the PDFs with Merge PDF.'],
          tool: { slug: 'resume-builder', label: 'Open the Resume Builder' },
        },
      ],
      faq: [
        { q: 'Should I put a photo on my resume?', a: 'Only if the employer asks for one. The kit has a place for it and leaves it out when it is empty.' },
        { q: 'How long should a resume be?', a: 'One page for a first job. One or two pages with work experience.' },
        { q: 'How do I attach the PDF to the email from my phone?', a: 'If your browser supports it, Share with files attached opens your apps with the PDF already added. Otherwise copy the message, open your email app and attach the downloaded file.' },
      ],
    },
    hi: {
      h1: 'फ़ोन पर रिज़्यूमे की PDF कैसे बनाएँ, कवर लेटर और सर्टिफ़िकेट के साथ',
      title: 'फ़ोन पर रिज़्यूमे की PDF कैसे बनाएँ',
      description: 'एक बार जानकारी भरें और रिज़्यूमे, कवर लेटर और सर्टिफ़िकेट एक ही PDF में पाएँ, 2 MB के अंदर। साथ में भेजने के लिए ईमेल भी तैयार मिलेगा।',
      intro:
        'जॉब एप्लीकेशन किट खोलें और अपनी जानकारी एक बार भर दें। उसी से रिज़्यूमे, कवर लेटर और एक छोटा ईमेल बन जाता है। सर्टिफ़िकेट फ़ोटो या PDF में जोड़ें, आख़िर में 2 MB जैसी लिमिट चुनें और एक PDF डाउनलोड कर लें।',
      sections: [
        {
          h: 'शुरू करने से पहले ये पास रखें',
          list: [
            'विज्ञापन में लिखा पद का नाम और कंपनी का नाम, बिल्कुल वैसा ही।',
            'हर नौकरी की तारीखें। पढ़ाई के नंबर भी, अगर दिखाने हों।',
            'हर नौकरी के दो-तीन काम, हो सके तो संख्या के साथ। “बिलिंग देखता था” से अच्छा है “हर महीने 40 बिल बनाए”।',
            'मार्कशीट और सर्टिफ़िकेट की साफ़ फ़ोटो या PDF।',
          ],
        },
        {
          h: 'आवेदन तैयार करने का तरीका',
          steps: [
            'किट खोलें और “मुझे काम का अनुभव है” या “यह मेरी पहली नौकरी है” चुनें। कहाँ क्या लिखना है, यह नमूने से समझ सकते हैं।',
            '“आपकी जानकारी” भरें। ऊपर की दो-तीन लाइनों के लिए “मेरी जानकारी से लिख दें” दबाएँ, फिर उन्हें अपने शब्दों में ढाल लें।',
            '“रिज़्यूमे और लेटर” में क्लासिक, साइडबार या हेडर पट्टी में से एक चुनें। लेटर पढ़ें और जो बात आपकी न लगे, बदल दें।',
            '“सर्टिफ़िकेट” में फ़ाइलें जोड़ें। हर फ़ाइल को ढंग का नाम दें, आड़े पेज घुमाएँ और फ़ाइनल PDF का क्रम तय करें।',
            '“जाँच” में जो ठीक करने को कहा जाए, ठीक करें, जैसे फ़ोन नंबर का एक अंक छूट गया हो।',
            '“डाउनलोड करें और भेजें” में साइज़ की लिमिट चुनें। पूरी PDF, अलग-अलग फ़ाइलें या सब कुछ ZIP में, तीनों मिल जाते हैं।',
          ],
          tool: { slug: 'job-application-kit', label: 'जॉब एप्लीकेशन किट खोलें' },
        },
        {
          h: 'कौन सा लेआउट लें',
          table: {
            head: ['लेआउट', 'कैसा दिखता है', 'कब लें'],
            rows: [
              ['क्लासिक', 'एक कॉलम, सादी हेडिंग', 'ऑनलाइन पोर्टल से आवेदन कर रहे हों'],
              ['साइडबार', 'संपर्क और स्किल बगल में', 'फ़ाइल कोई इंसान खोलेगा'],
              ['हेडर पट्टी', 'ऊपर रंगीन पट्टी, दो कॉलम', 'इंसान खोलेगा और थोड़ा रंग उस काम पर जँचता हो'],
            ],
          },
        },
        {
          h: 'एक PDF भेजें या अलग-अलग?',
          p: [
            'ईमेल या WhatsApp से भेज रहे हों तो एक PDF अच्छी है, सामने वाले को एक ही चीज़ खोलनी पड़ती है। पोर्टल पर रिज़्यूमे और सर्टिफ़िकेट के अलग बॉक्स हों तो अलग फ़ाइलें लगाएँ। किट दोनों बना देती है।',
            'क्रम में पहले रिज़्यूमे, फिर लेटर, फिर सर्टिफ़िकेट रखें, सबसे नई पढ़ाई ऊपर। लेटर सबसे आगे चाहिए तो लिस्ट में उसे ऊपर कर दें।',
          ],
        },
        {
          h: 'साइज़ लिमिट में कैसे लाएँ',
          p: [
            'लिमिट 200 KB से 20 MB तक चुन सकते हैं। किट सिर्फ़ तस्वीरों को थोड़ा-थोड़ा घटाती है और फ़ाइल लिमिट में आते ही रुक जाती है। अंग्रेज़ी में लिखा रिज़्यूमे और लेटर साफ़ रहता है और उसका टेक्स्ट सेलेक्ट भी होता है।',
            'लिमिट छोटी हो और स्कैन बहुत हों तो शायद फ़ाइल न आए। तब वह सर्टिफ़िकेट निकाल दें जो कंपनी ने माँगा ही नहीं।',
          ],
        },
        {
          h: 'ये गलतियाँ भारी पड़ती हैं',
          list: [
            'नमूने का टेक्स्ट फ़ॉर्म में रह जाना। किट इसे “जाँच” में बता देती है, इसलिए वह स्टेप न छोड़ें।',
            'लेटर में पिछली कंपनी का नाम। कंपनी का नाम “आपकी जानकारी” में बदलें। लेटर आपने हाथ से बदला हो तो वह अपने-आप नहीं बदलेगा, एक बार फिर पढ़ लें।',
            'विज्ञापन देखकर ऐसी स्किल लिख देना जो आती नहीं। किट विज्ञापन के शब्द आपके रिज़्यूमे से मिलाकर दिखाती है, पर जोड़ें वही जो सच हो। यह शब्दों की लिस्ट है, कोई स्कोर नहीं।',
            'बड़े ऑनलाइन पोर्टल पर सिर्फ़ हिंदी रिज़्यूमे। हिंदी टेक्स्ट PDF में तस्वीर बनकर जाता है। इंसान पढ़ लेगा, सॉफ़्टवेयर नहीं। अंग्रेज़ी वाला भी रखें।',
            'डाउनलोड किए बिना पेज बंद करना। आपका लिखा हुआ ब्राउज़र में बचा रहता है, फ़ोटो और सर्टिफ़िकेट नहीं।',
          ],
        },
        {
          h: 'सिर्फ़ रिज़्यूमे चाहिए तो',
          p: ['रिज़्यूमे मेकर से अकेला रिज़्यूमे बन जाता है। फ़्रेशर हैं तो “पढ़ाई को अनुभव से पहले दिखाएँ” पर टिक लगा दें। बाद में सर्टिफ़िकेट साथ लगाने हों तो “PDF जोड़ें” टूल से दोनों मिला लें।'],
          tool: { slug: 'resume-builder', label: 'रिज़्यूमे मेकर खोलें' },
        },
      ],
      faq: [
        { q: 'रिज़्यूमे पर फ़ोटो लगाऊँ या नहीं?', a: 'तभी लगाएँ जब कंपनी माँगे। किट में फ़ोटो की जगह है, खाली छोड़ेंगे तो रिज़्यूमे में नहीं आएगी।' },
        { q: 'रिज़्यूमे कितने पेज का हो?', a: 'पहली नौकरी के लिए एक पेज। काम का अनुभव हो तो एक या दो।' },
        { q: 'फ़ोन से ईमेल में PDF कैसे लगाएँ?', a: 'आपके ब्राउज़र में सुविधा हो तो “फ़ाइलों के साथ शेयर करें” दबाएँ, ऐप में PDF पहले से जुड़ी मिलेगी। नहीं तो मैसेज कॉपी करें, ईमेल ऐप खोलें और डाउनलोड की हुई फ़ाइल अटैच करें।' },
      ],
    },
  },
} satisfies Guide;
