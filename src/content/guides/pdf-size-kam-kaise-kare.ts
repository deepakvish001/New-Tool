import type { Guide } from './types';

export default {
  slug: 'pdf-size-kam-kaise-kare',
  updated: '2026-12-25',
  tools: ['pdf-compress', 'exam-form-kit', 'pdf-size-for-forms', 'pdf-delete-pages', 'pdf-unlock'],
  text: {
    en: {
      h1: 'How to reduce PDF size for an online form',
      title: 'How to Reduce PDF Size for an Online Form',
      description: 'Make a PDF smaller for a form with a KB or MB limit: which compression level to pick, how to hit an exact KB, and how to keep small print readable.',
      intro:
        'Run the file through Compress PDF on Balanced first. If it is a scan and still too big, switch to Strong at 120 DPI. When the form gives a hard limit such as 200 KB, use the Exam Form Kit instead, because there you type the limit and it works towards that number.',
      sections: [
        {
          h: 'Start with Compress PDF',
          steps: [
            'Open Compress PDF and choose the file. Several PDFs can go in together.',
            'Leave Compression level on Balanced and Image resolution on 150 DPI.',
            'Press Compress PDF and compare Before and After.',
            'Still too big? Try 120 or 96 DPI. Convert to grayscale can help when the paper or a pattern behind the text is coloured.',
            'If it is a scan and that is not enough, choose Strong and run it again on the original file.',
          ],
          tool: { slug: 'pdf-compress', label: 'Open Compress PDF' },
        },
        {
          h: 'Which level suits your PDF',
          p: ['The right choice depends on what is inside. A PDF saved from Word is mostly text. A PDF from a scanner app is a stack of photos.'],
          table: {
            head: ['Level', 'What it does', 'Best for', 'What you lose'],
            rows: [
              ['Lossless', 'Repacks the file and drops unused data', 'Text PDFs that must look identical', 'Nothing visible, but the saving is often small'],
              ['Balanced', 'Shrinks the larger photos inside', 'Reports and letters with pictures', 'Some photo detail. Text stays sharp and selectable.'],
              ['Strong', 'Turns every page into a JPG picture', 'Scanned marksheets and certificates', 'Text can no longer be selected or searched'],
            ],
          },
        },
        {
          h: 'When the form says exactly 200 KB',
          p: [
            'Compress PDF has no box for a target size. The Documents step of the Exam Form Kit does. It tries lower resolutions one after another and stops at the first that fits. A complete PDF that is already under the limit is passed through untouched.',
          ],
          steps: [
            'Open the kit and go to Documents. You do not have to be filling an exam form.',
            'Add your PDF, up to 30 pages.',
            'Type the limit in KB, or tap 100, 200, 300, 500 KB or 1 MB.',
            'If the paper looks grey, try Clean scan under Colour. It makes the paper lighter and the letters darker.',
            'Read the result. It warns you when the pages had to be reduced a lot.',
          ],
          tool: { slug: 'exam-form-kit', label: 'Open the Exam Form Kit' },
        },
        {
          h: 'If you still have the photos',
          p: [
            'Going back to the photos beats squeezing a PDF twice. Images to PDF Under a KB Limit takes up to 40 pictures, puts one on each A4 page and builds the PDF under the KB you type. Every page is compressed once, straight from the original.',
          ],
          tool: { slug: 'pdf-size-for-forms', set: { max: 200, look: 'gray' }, label: 'Make a greyscale PDF under 200 KB' },
        },
        {
          h: 'Why resolution makes the biggest difference',
          p: [
            'Take a page photographed at 3000 × 4000 pixels. That is 1.2 crore pixels. An A4 page at 150 DPI needs only about 1240 × 1754, roughly 22 lakh. Dropping to 150 DPI removes more than four fifths of the pixels, and normal print is still easy to read.',
            'Below 100 DPI, small print starts to go. Stamps, roll numbers and the marks column are the first to become hard to read.',
          ],
        },
        {
          h: 'Before you upload',
          list: [
            'Open the smaller file and zoom in on the smallest text. If you cannot read it, the person checking your form cannot either.',
            'Remove pages nobody asked for. Taking out a blank back page with Delete Pages costs no quality at all.',
            'Do not compress a file that carries a digital signature unless you have to. Any change to the file breaks that signature.',
            'Always go back to the first PDF. Compressing an already compressed copy makes it worse and saves little.',
            'Compress PDF asks for the password of a locked file. The Exam Form Kit does not open locked files, so use Unlock PDF first.',
          ],
        },
      ],
      faq: [
        { q: 'Why did my PDF not get smaller?', a: 'It was probably well packed already, or it is nearly all text. The tool says so when the result is not smaller. Keep the original in that case. Strong helps with scans, but it can make a text PDF larger.' },
        { q: 'Will text stay searchable after compressing?', a: 'With Lossless and Balanced, yes. With Strong, and in the Exam Form Kit when it has to shrink a PDF, pages become pictures.' },
        { q: 'The kit says the pages cannot fit. What next?', a: 'There are too many pages for that limit. Leave out pages the form does not need, or see whether the form lets you upload the documents one by one.' },
      ],
    },
    hi: {
      h1: 'PDF का साइज़ कम कैसे करें, ऑनलाइन फ़ॉर्म के लिए',
      title: 'PDF का साइज़ कम कैसे करें (KB और MB)',
      description: 'फ़ॉर्म में PDF बड़ी बता रहा है? जानें कौन सा तरीका चुनें, 200 KB जैसी तय लिमिट में कैसे लाएँ और छोटे अक्षर पढ़ने लायक कैसे रखें।',
      intro:
        'पहले “PDF का साइज़ कम करें” टूल में “बैलेंस्ड” पर चलाकर देखें। स्कैन की हुई PDF है और फिर भी बड़ी है, तो “ज़्यादा कंप्रेस” और 120 DPI चुनें। फ़ॉर्म में 200 KB जैसी पक्की लिमिट हो तो एग्ज़ाम फ़ॉर्म किट लें। वहाँ आप लिमिट लिखते हैं और किट फ़ाइल को उसी के अंदर लाने की कोशिश करती है।',
      sections: [
        {
          h: 'पहला तरीका: PDF को सीधे छोटा करें',
          steps: [
            '“PDF का साइज़ कम करें” टूल खोलें और फ़ाइल चुनें। कई PDF एक साथ भी चल जाती हैं।',
            '“कितना कम करना है” में “बैलेंस्ड” और फ़ोटो का रेज़ोल्यूशन 150 DPI रहने दें।',
            '“PDF छोटी करें” दबाएँ और पहले और अब का साइज़ देखें।',
            'अब भी बड़ी है तो 120 या 96 DPI लें। कागज़ या अक्षरों के पीछे का डिज़ाइन रंगीन हो तो “रंग हटाकर ग्रेस्केल करें” से भी मदद मिल सकती है।',
            'स्कैन वाली PDF इतने पर भी न माने तो “ज़्यादा कंप्रेस” चुनें। हर बार असली फ़ाइल से ही शुरू करें।',
          ],
          tool: { slug: 'pdf-compress', label: 'PDF का साइज़ कम करें' },
        },
        {
          h: 'आपकी PDF के लिए कौन सा विकल्प',
          p: ['यह इस पर है कि PDF के अंदर क्या है। Word से बनी PDF में ज़्यादातर टेक्स्ट होता है। स्कैनर ऐप वाली PDF असल में फ़ोटो का बंडल होती है।'],
          table: {
            head: ['विकल्प', 'क्या करता है', 'किसके लिए', 'क्या खोता है'],
            rows: [
              ['बिना क्वालिटी घटाए', 'फ़ाइल को अंदर से दोबारा पैक करता है', 'टेक्स्ट वाली PDF जो हूबहू वैसी दिखनी चाहिए', 'दिखने में कुछ नहीं, पर साइज़ अक्सर थोड़ा ही घटता है'],
              ['बैलेंस्ड', 'अंदर की बड़ी फ़ोटो छोटी करता है', 'फ़ोटो वाली रिपोर्ट और चिट्ठियाँ', 'फ़ोटो की थोड़ी बारीकी। टेक्स्ट साफ़ रहता है।'],
              ['ज़्यादा कंप्रेस', 'हर पेज को JPG तस्वीर बना देता है', 'स्कैन की हुई मार्कशीट और सर्टिफ़िकेट', 'टेक्स्ट अब न सेलेक्ट होगा, न खोजा जा सकेगा'],
            ],
          },
        },
        {
          h: 'फ़ॉर्म में पक्की लिमिट हो, जैसे 200 KB',
          p: [
            'ऊपर वाले टूल में यह लिखने की जगह नहीं है कि कितने KB चाहिए। यह सुविधा एग्ज़ाम फ़ॉर्म किट के “डॉक्यूमेंट” स्टेप में है। किट एक-एक करके रेज़ोल्यूशन घटाती है और जहाँ फ़ाइल लिमिट में आ जाए, वहीं रुक जाती है। पूरी PDF पहले से लिमिट में हो तो उसे छेड़ती भी नहीं।',
          ],
          steps: [
            'किट खोलकर “डॉक्यूमेंट” पर जाएँ। एग्ज़ाम का फ़ॉर्म न हो, तब भी यह काम करता है।',
            'अपनी PDF जोड़ें, 30 पेज तक की।',
            'लिमिट KB में लिखें, या 100, 200, 300, 500 KB या 1 MB पर टैप करें।',
            'कागज़ मटमैला दिखे तो “साफ़ स्कैन” आज़माएँ। उसमें कागज़ हल्का और अक्षर गहरे हो जाते हैं।',
            'नतीजा पढ़ें। पेज बहुत ज़्यादा घटाने पड़े हों तो किट बता देती है।',
          ],
          tool: { slug: 'exam-form-kit', label: 'एग्ज़ाम फ़ॉर्म किट खोलें' },
        },
        {
          h: 'फ़ोटो अभी फ़ोन में हैं तो',
          p: [
            'PDF को बार-बार दबाने से अच्छा है कि असली फ़ोटो से नई PDF बना लें। “फ़ोटो से तय KB की PDF बनाएँ” टूल 40 तक फ़ोटो लेता है, हर फ़ोटो को अलग A4 पेज पर रखता है और PDF को आपके लिखे KB के अंदर बनाता है। इसमें हर पेज सिर्फ़ एक बार दबता है।',
          ],
          tool: { slug: 'pdf-size-for-forms', set: { max: 200, look: 'gray' }, label: '200 KB से कम की ग्रेस्केल PDF बनाएँ' },
        },
        {
          h: 'सबसे ज़्यादा फ़र्क रेज़ोल्यूशन से क्यों पड़ता है',
          p: [
            'फ़ोन से खींचा गया एक पेज 3000 × 4000 पिक्सेल का हो तो उसमें 1.2 करोड़ पिक्सेल होते हैं। A4 पेज को 150 DPI पर करीब 1240 × 1754 ही चाहिए, यानी लगभग 22 लाख। पाँच में से चार हिस्से से ज़्यादा पिक्सेल हट जाते हैं और आम छपाई फिर भी आराम से पढ़ी जाती है।',
            '100 DPI से नीचे जाएँ तो सँभलकर। मुहर, रोल नंबर और नंबरों वाला कॉलम सबसे पहले धुंधले होते हैं।',
          ],
        },
        {
          h: 'अपलोड से पहले ये देख लें',
          list: [
            'छोटी की हुई फ़ाइल खोलें और सबसे छोटे अक्षरों पर ज़ूम करें। आपसे नहीं पढ़ा जा रहा तो फ़ॉर्म जाँचने वाले से भी नहीं पढ़ा जाएगा।',
            'फ़ालतू पेज हटा दें। “PDF से पेज हटाएँ” से खाली पिछला पेज निकालने पर क्वालिटी ज़रा भी नहीं घटती।',
            'जिस PDF में डिजिटल सिग्नेचर हो, उसे मजबूरी में ही छोटा करें। फ़ाइल में कोई भी बदलाव हुआ तो वह सिग्नेचर मान्य नहीं दिखता।',
            'छोटी की हुई कॉपी को फिर से छोटा न करें। क्वालिटी गिरती है और साइज़ ज़्यादा नहीं घटता।',
            'पासवर्ड वाली PDF पर साइज़ घटाने वाला टूल पासवर्ड पूछ लेता है। एग्ज़ाम फ़ॉर्म किट ऐसी फ़ाइल नहीं खोलती, इसलिए पहले PDF का पासवर्ड हटा लें।',
          ],
        },
      ],
      faq: [
        { q: 'PDF छोटी हुई ही नहीं, क्यों?', a: 'शायद वह पहले से अच्छी तरह पैक थी, या उसमें लगभग सब टेक्स्ट है। ऐसा होने पर टूल खुद बता देता है। तब असली फ़ाइल ही रखें। “ज़्यादा कंप्रेस” स्कैन में काम आता है, टेक्स्ट वाली PDF उससे बड़ी भी हो सकती है।' },
        { q: 'क्या छोटी PDF में टेक्स्ट सेलेक्ट होगा?', a: '“बिना क्वालिटी घटाए” और “बैलेंस्ड” में हाँ। “ज़्यादा कंप्रेस” में नहीं। एग्ज़ाम फ़ॉर्म किट को PDF घटानी पड़े तो उसमें भी पेज तस्वीर बन जाते हैं।' },
        { q: 'किट कहती है कि पेज लिमिट में नहीं आएँगे।', a: 'उतने KB के लिए पेज ज़्यादा हैं। जो पेज फ़ॉर्म में नहीं चाहिए, वे निकाल दें, या देखें कि फ़ॉर्म में कागज़ अलग-अलग अपलोड हो सकते हैं या नहीं।' },
      ],
    },
  },
} satisfies Guide;
