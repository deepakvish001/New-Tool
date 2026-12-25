import type { Guide } from './types';

export default {
  slug: 'merge-marksheets-one-pdf',
  updated: '2026-12-25',
  tools: ['pdf-size-for-forms', 'document-scanner', 'pdf-merge', 'exam-form-kit', 'photo-grid-printer', 'pdf-compress'],
  text: {
    en: {
      h1: 'Put all your marksheets in one small PDF, using only a phone',
      title: 'Merge Marksheets Into One Small PDF on a Phone',
      description: 'Turn photos of marksheets and certificates into one PDF under the KB limit, in the right order, straight from your phone, with the text still readable.',
      intro:
        'Photograph each marksheet flat and in daylight, add all the photos to Images to PDF Under a KB Limit, type the limit from your form and press Make PDF. If the photos are crooked or show the table behind them, clean them in the Document Scanner first.',
      sections: [
        {
          h: 'Straight photos and a KB limit',
          steps: [
            'Open Images to PDF Under a KB Limit and choose all the photos together. HEIC photos from an iPhone are accepted.',
            'Put the files in order with the arrows beside them. On a computer you can also drag. Each photo becomes one page.',
            'Type the limit from the form in Maximum size (KB).',
            'Under Colour pick Greyscale, or Clean scan for brighter paper and darker letters. Keep Colour if the form asks for a colour scan.',
            'Give the file a name, such as marksheets, and press Make PDF.',
            'Open the PDF and read the smallest line on every page.',
          ],
          tool: { slug: 'pdf-size-for-forms', set: { max: 500, look: 'gray' }, label: 'Make a PDF under 500 KB' },
        },
        {
          h: 'Crooked photos, shadows or a table in the background',
          p: ['The Document Scanner finds the edges of the paper, straightens the page and whitens it.'],
          steps: [
            'Add your photos, or take them from the same button.',
            'Check the four corners on each page. If one is off, drag it to the corner of the paper.',
            'Choose Color, Gray or B&W. For a marksheet with a coloured seal, Gray keeps the seal visible.',
            'Put the pages in order with the arrows.',
            'Press Download PDF. For a smaller file set Resolution limit to Small file, about 140 dpi.',
          ],
          tool: { slug: 'document-scanner', set: { mode: 'gray', res: '1650' }, label: 'Open the Document Scanner in Gray' },
        },
        {
          h: 'The scanner has no KB limit',
          p: [
            'If scan.pdf comes out too big, add it to the Documents step of the Exam Form Kit and type the limit there. The kit reduces the pages until the PDF fits, and tells you when they had to be reduced a lot. It takes up to 30 pages in one document.',
          ],
          tool: { slug: 'exam-form-kit', label: 'Open the Exam Form Kit' },
        },
        {
          h: 'How much room each page gets',
          p: ['The limit is shared by all pages. Do this sum before you add an extra certificate.'],
          table: {
            head: ['Limit', '2 pages', '4 pages', '8 pages'],
            rows: [
              ['200 KB', '100 KB each', '50 KB each', '25 KB each'],
              ['500 KB', '250 KB each', '125 KB each', '62 KB each'],
              ['1 MB (1,024 KB)', '512 KB each', '256 KB each', '128 KB each'],
            ],
          },
        },
        {
          h: 'When some documents are already PDFs',
          p: [
            'Say your Class 10 marksheet is a photo and the Class 12 one is a downloaded PDF. Make a PDF from the photo first. Then open Merge PDF, add both files and set the order with the arrows on the cards. If one file has pages you do not need, type only the ones you want below its card, for example 1-2.',
            'Merge PDF does not shrink anything. If the joined file is too big, run it through Compress PDF.',
          ],
          tool: { slug: 'pdf-merge', label: 'Open Merge PDF' },
        },
        {
          h: 'Front and back of an ID on one page',
          p: [
            'Photograph both sides and crop them close. In Print Multiple Photos on One Page choose 2 photos per page and Show whole photo. Both sides land on one A4 page, which you can merge with the rest.',
          ],
          tool: { slug: 'photo-grid-printer', set: { mode: 'count', n: '2', fit: 'contain' }, label: 'Put two photos on one page' },
        },
        {
          h: 'What usually goes wrong',
          list: [
            'Shadow of the phone on the paper. Stand so that the light comes from the side, and hold the phone straight above the page.',
            'Glare on a laminated certificate. Turn the flash off.',
            'Wrong order. Follow the list in the form. If there is none, go from Class 10 upwards and put caste, income or domicile certificates after the marksheets.',
            'One PDF where the form has a separate upload box for each document. Look at the upload page before you merge.',
            'Photos sent through a chat app. Use the original from the gallery, because the copy has normally lost detail.',
          ],
        },
      ],
      faq: [
        { q: 'How many photos can go into one PDF?', a: 'Images to PDF Under a KB Limit takes up to 40. In practice the KB limit runs out much earlier.' },
        { q: 'The tool says the pages cannot fit and stay readable.', a: 'There are too many pages for that limit. Remove one, or check whether the form allows a larger file.' },
        { q: 'Should a marksheet be in colour?', a: 'Follow the form. If it says nothing, choose by look. In our tests a marksheet photo came out about equally sharp in colour and in greyscale at the same KB.' },
      ],
    },
    hi: {
      h1: 'सारी मार्कशीट एक छोटी PDF में कैसे जोड़ें, सिर्फ़ फ़ोन से',
      title: 'मार्कशीट की एक PDF कैसे बनाएँ, फ़ोन से',
      description: 'मार्कशीट और सर्टिफ़िकेट की फ़ोटो को सही क्रम में जोड़कर एक PDF बनाएँ, फ़ॉर्म की KB लिमिट के अंदर और पढ़ने लायक। पूरा तरीका फ़ोन पर।',
      intro:
        'हर मार्कशीट को सीधा रखकर दिन की रोशनी में फ़ोटो लें। सारी फ़ोटो “फ़ोटो से तय KB की PDF बनाएँ” टूल में डालें, फ़ॉर्म की लिमिट लिखें और “PDF बनाएँ” दबा दें। फ़ोटो टेढ़ी है या पीछे मेज़ दिख रही है तो पहले डॉक्यूमेंट स्कैनर से साफ़ कर लें।',
      sections: [
        {
          h: 'फ़ोटो सीधी हैं और KB की लिमिट है',
          steps: [
            'टूल खोलें और सारी फ़ोटो एक साथ चुनें। iPhone की HEIC फ़ोटो भी चलती है।',
            'फ़ाइल के आगे बने तीर से क्रम ठीक करें। कंप्यूटर पर खींच भी सकते हैं। हर फ़ोटो एक पेज बनेगी।',
            '“ज़्यादा से ज़्यादा साइज़ (KB)” में फ़ॉर्म वाली लिमिट लिखें।',
            '“ग्रेस्केल” चुनें। कागज़ ज़्यादा सफ़ेद और अक्षर ज़्यादा गहरे चाहिए तो “साफ़ स्कैन” लें। फ़ॉर्म रंगीन स्कैन माँगे तो “कलर” रहने दें।',
            'फ़ाइल का नाम लिखें, जैसे marksheets, और PDF बना लें।',
            'PDF खोलकर हर पेज की सबसे छोटी लाइन पढ़कर देखें।',
          ],
          tool: { slug: 'pdf-size-for-forms', set: { max: 500, look: 'gray' }, label: '500 KB से कम की PDF बनाएँ' },
        },
        {
          h: 'फ़ोटो टेढ़ी है, परछाईं है या पीछे मेज़ दिख रही है',
          p: ['डॉक्यूमेंट स्कैनर कागज़ के किनारे ढूँढकर पेज सीधा करता है और उसे सफ़ेद कर देता है।'],
          steps: [
            'फ़ोटो जोड़ें, या उसी बटन से कैमरा खोलकर खींच लें।',
            'हर पेज के चारों कोने देखें। कोई कोना गलत जगह हो तो उँगली से खिसका दें।',
            'रंगीन, ग्रे या ब्लैक ऐंड व्हाइट चुनें। मार्कशीट पर रंगीन मुहर हो तो ग्रे में वह भी दिखती रहती है।',
            'तीर वाले बटन से पेज सही क्रम में लगाएँ।',
            'PDF डाउनलोड करें। फ़ाइल छोटी चाहिए तो रेज़ॉल्यूशन की लिमिट में “छोटी फ़ाइल (करीब 140 dpi)” रखें।',
          ],
          tool: { slug: 'document-scanner', set: { mode: 'gray', res: '1650' }, label: 'डॉक्यूमेंट स्कैनर खोलें (ग्रे)' },
        },
        {
          h: 'स्कैनर में KB की लिमिट नहीं लगती',
          p: [
            'scan.pdf बड़ी बन जाए तो उसे एग्ज़ाम फ़ॉर्म किट के “डॉक्यूमेंट” स्टेप में जोड़ें और वहाँ लिमिट लिख दें। किट पेजों को तब तक घटाती है जब तक PDF लिमिट में न आ जाए, और बहुत ज़्यादा घटाना पड़े तो बता भी देती है। एक डॉक्यूमेंट में 30 पेज तक चलते हैं।',
          ],
          tool: { slug: 'exam-form-kit', label: 'एग्ज़ाम फ़ॉर्म किट खोलें' },
        },
        {
          h: 'हर पेज के हिस्से कितने KB आएँगे',
          p: ['लिमिट सारे पेजों में बँटती है। एक और सर्टिफ़िकेट जोड़ने से पहले यह हिसाब देख लें।'],
          table: {
            head: ['लिमिट', '2 पेज', '4 पेज', '8 पेज'],
            rows: [
              ['200 KB', 'हर पेज 100 KB', 'हर पेज 50 KB', 'हर पेज 25 KB'],
              ['500 KB', 'हर पेज 250 KB', 'हर पेज 125 KB', 'हर पेज 62 KB'],
              ['1 MB (1,024 KB)', 'हर पेज 512 KB', 'हर पेज 256 KB', 'हर पेज 128 KB'],
            ],
          },
        },
        {
          h: 'कुछ कागज़ पहले से PDF में हों तो',
          p: [
            'मान लीजिए 10वीं की मार्कशीट की फ़ोटो है और 12वीं की PDF डाउनलोड की हुई है। पहले फ़ोटो की PDF बना लें। फिर “PDF जोड़ें” टूल में दोनों डालें और कार्ड पर बने तीर से क्रम लगाएँ। किसी फ़ाइल के कुछ ही पेज चाहिए तो उसके कार्ड के नीचे पेज नंबर लिख दें, जैसे 1-2।',
            'यह टूल सिर्फ़ जोड़ता है, साइज़ नहीं घटाता। जुड़ी हुई फ़ाइल बड़ी हो तो उसे “PDF का साइज़ कम करें” से निकाल लें।',
          ],
          tool: { slug: 'pdf-merge', label: 'PDF जोड़ें' },
        },
        {
          h: 'ID कार्ड के दोनों तरफ़ एक ही पेज पर',
          p: [
            'आगे और पीछे की फ़ोटो लें और किनारे तक काट लें। “एक पेज पर कई फ़ोटो प्रिंट करें” टूल में एक पेज पर 2 फ़ोटो और “पूरी फ़ोटो दिखाएँ” चुनें। दोनों तरफ़ एक A4 पेज पर आ जाएँगी। इस पेज को बाकी PDF में जोड़ सकते हैं।',
          ],
          tool: { slug: 'photo-grid-printer', set: { mode: 'count', n: '2', fit: 'contain' }, label: 'दो फ़ोटो एक पेज पर लगाएँ' },
        },
        {
          h: 'अक्सर होने वाली गलतियाँ',
          list: [
            'कागज़ पर फ़ोन की परछाईं। रोशनी बगल से आने दें और फ़ोन को पेज के ठीक ऊपर सीधा पकड़ें।',
            'लैमिनेट किए सर्टिफ़िकेट पर चमक। फ़्लैश बंद रखें।',
            'क्रम गलत। फ़ॉर्म में जो क्रम लिखा है वही रखें। कुछ न लिखा हो तो 10वीं से ऊपर की ओर चलें, फिर जाति, आय या निवास प्रमाण पत्र लगाएँ।',
            'फ़ॉर्म में हर कागज़ के लिए अलग बॉक्स था और आपने सब जोड़ दिया। जोड़ने से पहले अपलोड वाला पेज देख लें।',
            'चैट ऐप से आई फ़ोटो लगाना। गैलरी वाली असली फ़ोटो लें, क्योंकि भेजी हुई कॉपी की बारीकी आम तौर पर घट चुकी होती है।',
          ],
        },
      ],
      faq: [
        { q: 'एक PDF में कितनी फ़ोटो डाल सकते हैं?', a: 'KB वाले टूल में 40 तक। पर असल में KB की लिमिट उससे बहुत पहले पूरी हो जाती है।' },
        { q: 'टूल कहता है कि इतने पेज लिमिट में पढ़ने लायक नहीं रहेंगे।', a: 'उस लिमिट के लिए पेज ज़्यादा हैं। कोई पेज कम करें, या देखें कि फ़ॉर्म बड़ी फ़ाइल लेता है या नहीं।' },
        { q: 'मार्कशीट रंगीन होनी चाहिए या नहीं?', a: 'जो फ़ॉर्म में लिखा हो। कुछ न लिखा हो तो जो देखने में ठीक लगे। हमारे टेस्ट में उतने ही KB में मार्कशीट की फ़ोटो कलर और ग्रेस्केल, दोनों में लगभग एक जैसी साफ़ रही।' },
      ],
    },
  },
} satisfies Guide;
