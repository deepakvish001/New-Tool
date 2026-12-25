import type { Guide } from './types';

export default {
  slug: 'hindi-pdf-to-word',
  updated: '2026-12-26',
  tools: ['pdf-to-word', 'pdf-ocr', 'krutidev-to-unicode'],
  text: {
    en: {
      h1: 'Hindi PDF to Word: which way works for normal files, scans and Kruti Dev',
      title: 'Hindi PDF to Word: Normal, Scanned, Kruti Dev',
      description: 'Copy one line from your Hindi PDF to see which kind it is, then turn it into Word text you can edit: normal PDF, scan or old font such as Kruti Dev.',
      intro:
        'Open the PDF, select one Hindi line, copy it and paste it into a message to yourself. If it pastes as Hindi, PDF to Word does the job. If you cannot select anything, the PDF is a scan and has to be read first. If random English letters appear, it was made with an old font such as Kruti Dev.',
      sections: [
        {
          h: 'Find out which PDF you have',
          table: {
            head: ['You copy आवेदन पत्र and get', 'The PDF is', 'Use'],
            rows: [
              ['आवेदन पत्र', 'Unicode Hindi, as made by Word, Google Docs or Chrome', 'PDF to Word'],
              ['Nothing, or the whole page turns blue', 'A scan or a photo of paper', 'Scanned PDF to Text'],
              ['vkosnu i=', 'Kruti Dev', 'Kruti Dev to Unicode, or read the page as a picture'],
            ],
          },
          p: ['Some files are mixed: page 1 typed, the signed last page scanned. PDF to Word tells you the numbers of the scanned pages, so you can treat them separately.'],
        },
        {
          h: 'Normal Hindi PDF',
          steps: [
            'Drop the PDF in PDF to Word and type its password if it has one.',
            'Leave Result on Editable text. Looks the same makes a picture of each page, and then no word can be changed.',
            'For part of a long notification, type the pages, for example 1-3, 5.',
            'Press Convert to Word and read the preview under What is in the Word file.',
            'Download the .docx. In Word, check numbered clauses and tables first, since they carry the most layout.',
          ],
          tool: { slug: 'pdf-to-word', label: 'Convert PDF to Word' },
        },
        {
          h: 'Scanned Hindi PDF',
          steps: [
            'Open Scanned PDF to Text and choose Hindi under Language on the pages.',
            'Keep the box for English words and numbers ticked. Most government letters have dates, file numbers and email addresses in English.',
            'On a long file type two page numbers first and press Read the pages, to see how clean the scan is.',
            'Under Check the text compare the yellow words with the page. Those are the ones the reader was not sure about. Correct them in the box.',
            'Download the Word file. Your corrections are in it, but not in the searchable PDF.',
          ],
          p: ['Expect plain paragraphs. Tables arrive as lines of text without cells, and handwriting in a form is mostly not read, so those parts have to be typed.'],
          tool: { slug: 'pdf-ocr', label: 'Read a scanned PDF' },
        },
        {
          h: 'PDF in Kruti Dev or another old font',
          p: ['There are two ways, and the better one depends on how much English is on the page.'],
          list: [
            'Only Hindi, a paragraph or two: copy the text from the PDF, paste it in Kruti Dev to Unicode and paste the result in Word. The letters are converted by rule, so nothing is guessed.',
            'Hindi with English words and numbers in between: the converter would turn the English words into nonsense. Use Scanned PDF to Text instead, choose Hindi and tick Also read pages that already have text. It then reads what the eye sees and ignores the stored letters.',
            'For fonts such as Chanakya or Shusha take the second way too, because the converter follows Kruti Dev 010.',
          ],
          tool: { slug: 'krutidev-to-unicode', label: 'Convert Kruti Dev text' },
        },
        {
          h: 'If the Word file does not look right',
          list: [
            'Hindi shows as boxes or in an odd shape: the file uses the font Nirmala UI, which comes with Windows. On a phone or a Mac select all and choose a Devanagari font that is there, such as Noto Sans Devanagari or Mangal.',
            'The text runs to more pages than the PDF: Word flows it again. Reduce the font size by half a point, or untick Start every PDF page on a new page and convert again.',
            'A stamp or watermark is missing: text that stands at a slant is left out on purpose, and a note says so.',
            'A signature or seal is there as a picture. Click it and press Delete if you only need the wording.',
          ],
        },
      ],
      faq: [
        { q: 'Does Google Docs open the Word file with Hindi intact?', a: 'Yes. The Hindi is stored as Unicode text. Upload the .docx to Drive and open it with Google Docs. The font may change, the words do not.' },
        { q: 'Why does the halant or matra jump when I copy from a Hindi PDF?', a: 'A PDF stores the order in which shapes are drawn, and the short i matra is drawn before its consonant. If many words come out like that, read the page as a picture with Scanned PDF to Text and Also read pages that already have text.' },
        { q: 'Can I turn the edited file back into a PDF?', a: 'Yes. In Word choose Save as and PDF. On a phone, Google Docs has PDF under Share and export.' },
      ],
    },
    hi: {
      h1: 'हिंदी PDF को Word में कैसे बदलें: सामान्य, स्कैन और कृतिदेव वाली',
      title: 'हिंदी PDF को Word में कैसे बदलें, स्कैन और कृतिदेव भी',
      description: 'हिंदी PDF की एक लाइन कॉपी करके पहचानें कि वह किस तरह की है, फिर उसे एडिट होने वाले Word टेक्स्ट में बदलें: सामान्य, स्कैन या कृतिदेव।',
      intro:
        'PDF खोलें, हिंदी की एक लाइन सेलेक्ट करके कॉपी करें और ख़ुद को मैसेज में पेस्ट करें। हिंदी ही आए तो “PDF से Word बनाएँ” टूल काफ़ी है। कुछ सेलेक्ट ही न हो तो PDF स्कैन है, पहले उसे पढ़वाना होगा। अंग्रेज़ी के बेतरतीब अक्षर आएँ तो वह कृतिदेव जैसे पुराने फ़ॉन्ट में बनी है।',
      sections: [
        {
          h: 'पहले पहचानें कि PDF कौन सी है',
          table: {
            head: ['“आवेदन पत्र” कॉपी करने पर मिला', 'यानी PDF है', 'यह टूल लें'],
            rows: [
              ['आवेदन पत्र', 'यूनिकोड हिंदी, जो Word, Google Docs या Chrome से बनती है', 'PDF से Word बनाएँ'],
              ['कुछ नहीं, या पूरा पेज नीला हो गया', 'स्कैन या काग़ज़ की फ़ोटो', 'स्कैन PDF से टेक्स्ट निकालें'],
              ['vkosnu i=', 'कृतिदेव', 'कृतिदेव से यूनिकोड, या पेज को तस्वीर की तरह पढ़वाएँ'],
            ],
          },
          p: ['कुछ फ़ाइलें मिली-जुली होती हैं: पहला पेज टाइप किया हुआ और साइन वाला आख़िरी पेज स्कैन। Word वाला टूल स्कैन पेजों के नंबर बता देता है, ताकि आप उन्हें अलग से पढ़वा सकें।'],
        },
        {
          h: 'सामान्य हिंदी PDF',
          steps: [
            '“PDF से Word बनाएँ” में फ़ाइल डालें। पासवर्ड लगा हो तो लिखें।',
            '“एडिट होने वाला टेक्स्ट” चुना रहने दें। “हूबहू वैसा ही” में हर पेज तस्वीर बन जाता है और कोई शब्द नहीं बदलता।',
            'लंबी अधिसूचना का थोड़ा हिस्सा चाहिए तो पेज नंबर लिखें, जैसे 1-3, 5।',
            '“Word में बदलें” दबाएँ और नीचे “Word फ़ाइल में क्या है” में झलक देख लें।',
            '.docx डाउनलोड करें। Word में सबसे पहले नंबर वाले बिंदु और टेबल देखें, लेआउट वहीं सबसे ज़्यादा होता है।',
          ],
          tool: { slug: 'pdf-to-word', label: 'PDF को Word में बदलें' },
        },
        {
          h: 'स्कैन की हुई हिंदी PDF',
          steps: [
            '“स्कैन PDF से टेक्स्ट निकालें” टूल खोलें और “पन्नों की भाषा” में हिंदी चुनें।',
            'अंग्रेज़ी शब्द और नंबर वाला निशान लगा रहने दें। सरकारी चिट्ठियों में तारीख, फ़ाइल नंबर और ईमेल अक्सर अंग्रेज़ी में होते हैं।',
            'फ़ाइल लंबी हो तो पहले दो पेज के नंबर लिखकर “पेज पढ़ें” दबाएँ, पता चल जाएगा कि स्कैन कितना साफ़ है।',
            '“टेक्स्ट जाँचें” में पीले शब्द पेज से मिलाएँ, इन्हीं पर टूल को भरोसा नहीं था। गलती वहीं बॉक्स में ठीक कर दें।',
            'Word फ़ाइल डाउनलोड करें। आपके सुधार उसमें रहते हैं, खोजने लायक PDF में नहीं।',
          ],
          p: ['नतीजे में सादे पैराग्राफ़ मिलेंगे। टेबल बिना खानों के, सिर्फ़ लाइनों में आती है और फ़ॉर्म में हाथ से लिखा हुआ ज़्यादातर नहीं पढ़ा जाता। उतना हिस्सा ख़ुद टाइप करना होगा।'],
          tool: { slug: 'pdf-ocr', label: 'स्कैन PDF पढ़वाएँ' },
        },
        {
          h: 'कृतिदेव या किसी पुराने फ़ॉन्ट वाली PDF',
          p: ['इसके दो रास्ते हैं। कौन सा ठीक रहेगा, यह इस पर है कि पेज में अंग्रेज़ी कितनी है।'],
          list: [
            'सिर्फ़ हिंदी हो और एक-दो पैराग्राफ़ हों: PDF से टेक्स्ट कॉपी करें, “कृतिदेव से यूनिकोड” में पेस्ट करें और जो हिंदी बने उसे Word में डाल दें। अक्षर तय नियम से बदलते हैं, कुछ अंदाज़े से नहीं होता।',
            'बीच-बीच में अंग्रेज़ी शब्द हों: कन्वर्टर उन्हें भी बदलकर बिगाड़ देगा। तब “स्कैन PDF से टेक्स्ट निकालें” में हिंदी चुनें और “जिन पेजों में पहले से टेक्स्ट है, उन्हें भी पढ़ें” पर निशान लगाएँ। टूल वही पढ़ेगा जो आँख को दिखता है।',
            'चाणक्य या शुषा जैसे फ़ॉन्ट के लिए भी दूसरा रास्ता लें, क्योंकि कन्वर्टर Kruti Dev 010 के हिसाब से चलता है।',
          ],
          tool: { slug: 'krutidev-to-unicode', label: 'कृतिदेव टेक्स्ट बदलें' },
        },
        {
          h: 'Word फ़ाइल ठीक न दिखे तो',
          list: [
            'हिंदी की जगह डिब्बे दिखें: फ़ाइल में Nirmala UI फ़ॉन्ट है, जो Windows के साथ आता है। फ़ोन या Mac पर सब सेलेक्ट करके वहाँ मौजूद हिंदी फ़ॉन्ट चुनें, जैसे Noto Sans Devanagari या मंगल।',
            'पेज PDF से ज़्यादा हो गए: Word टेक्स्ट को फिर से जमाता है। अक्षर आधा पॉइंट छोटा करें, या “PDF का हर पेज नए पेज से शुरू करें” हटाकर दोबारा बदलें।',
            'वॉटरमार्क ग़ायब है: तिरछा लिखा टेक्स्ट जानबूझकर छोड़ा जाता है, और टूल यह बता भी देता है।',
            'साइन या मोहर तस्वीर बनकर आई है। सिर्फ़ लिखा हुआ चाहिए तो उस पर क्लिक करके Delete दबा दें।',
          ],
        },
      ],
      faq: [
        { q: 'क्या यह Word फ़ाइल Google Docs में सही हिंदी दिखाएगी?', a: 'हाँ, हिंदी यूनिकोड टेक्स्ट में सेव होती है। .docx को Drive में डालकर Google Docs से खोलें। फ़ॉन्ट बदल सकता है, शब्द नहीं।' },
        { q: 'हिंदी PDF से कॉपी करने पर मात्रा इधर-उधर क्यों हो जाती है?', a: 'PDF में वह क्रम सेव होता है जिसमें अक्षर बनाए गए, और छोटी इ की मात्रा अपने अक्षर से पहले बनती है। बहुत से शब्द ऐसे निकलें तो पेज को स्कैन वाले टूल से पढ़वाएँ और “जिन पेजों में पहले से टेक्स्ट है, उन्हें भी पढ़ें” चुनें।' },
        { q: 'बदलाव के बाद वापस PDF कैसे बनाएँ?', a: 'Word में Save as चुनकर PDF लें। फ़ोन पर Google Docs में Share and export के अंदर PDF मिल जाता है।' },
      ],
    },
  },
} satisfies Guide;
