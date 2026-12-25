import type { TaskPage } from './types';

/**
 * DPI and quality values below are the ones the tool reported for photos of A4 marksheets
 * (2480 × 3508 px, printed text of about 9 to 11 points, a stamp and slightly uneven light).
 */
const list: TaskPage[] = [
  {
    tool: 'pdf-size-for-forms',
    id: '100kb',
    set: { max: 100 },
    text: {
      en: {
        label: '100 KB PDF',
        h1: 'Make a PDF under 100 KB from photos',
        title: 'JPG to PDF Under 100 KB for Certificates',
        description: 'Turn a photo of a certificate into a PDF of at most 100 KB. One page stays readable in our test. See what happens when you add a second or third.',
        steps: [
          'Take a straight, evenly lit photo of the certificate and cut away the table around it.',
          'Add the photo. The maximum is already 100 KB.',
          'Press Make PDF and look at the DPI in the result. 100 or more is good for text.',
          'Open the PDF, find the smallest line and check that you can read it.',
        ],
        sections: [
          {
            h: '100 KB is a one page limit',
            p: ['We made PDFs from photos of A4 marksheets with this tool. The page count changed everything:'],
            table: {
              head: ['Pages', 'Sharpness that fitted', 'Can you read it?'],
              rows: [
                ['1', '100 DPI, 63% quality', 'Yes, small print too'],
                ['2', '72 DPI, 49% quality', 'Yes, but soft'],
                ['3', '72 DPI, 22% quality', 'Smudged, only larger print is safe'],
                ['5', '60 DPI, 17% quality', 'No, small print is lost'],
              ],
            },
          },
          {
            h: 'What helps, and what does not',
            p: [
              'Cropping helps most. An empty table edge or a wide border uses the same KB as text. Leaving out a blank back page helps just as much.',
              'Greyscale helped less than people hope. Our page reached the same 100 DPI and 63% quality as in colour. It is worth trying for a certificate with a coloured pattern behind the text.',
            ],
          },
        ],
        faq: [
          { q: 'I already have a PDF. Can I bring it under 100 KB here?', a: 'Not directly, because this tool starts from pictures. Save the pages with PDF to JPG first and add those pictures. If the PDF contains typed text, try Compress PDF before that, since it can keep the text sharp.' },
          { q: 'The tool says the pages cannot fit. What now?', a: 'It stops when the pages do not fit even at 40 DPI and very low quality, which nobody could read. Use fewer pages, or ask whether each document may be sent as its own file.' },
        ],
      },
      hi: {
        label: '100 KB की PDF',
        h1: 'फ़ोटो से 100 KB के अंदर PDF बनाएँ',
        title: 'सर्टिफ़िकेट की PDF 100 KB में कैसे बनाएँ',
        description: 'सर्टिफ़िकेट की फ़ोटो से ज़्यादा से ज़्यादा 100 KB की PDF बनाएँ। हमारे टेस्ट में एक पेज साफ़ पढ़ा गया। दूसरा या तीसरा पेज जोड़ने पर क्या होता है, देखें।',
        steps: [
          'सर्टिफ़िकेट की सीधी फ़ोटो एक जैसी रोशनी में लें और आसपास की मेज़ काट दें।',
          'फ़ोटो चुनें। लिमिट पहले से 100 KB पर है।',
          '“PDF बनाएँ” दबाएँ और नतीजे में DPI देखें। अक्षरों के लिए 100 या उससे ऊपर अच्छा है।',
          'PDF खोलकर सबसे छोटी लाइन पढ़कर देखें।',
        ],
        sections: [
          {
            h: '100 KB एक पेज की लिमिट है',
            p: ['हमने A4 मार्कशीट की फ़ोटो से इसी टूल में PDF बनाईं। पेज बढ़ते ही नतीजा बदल गया:'],
            table: {
              head: ['पेज', 'कितनी साफ़ आई', 'पढ़ी जाती है?'],
              rows: [
                ['1', '100 DPI, 63% क्वालिटी', 'हाँ, छोटे अक्षर भी'],
                ['2', '72 DPI, 49% क्वालिटी', 'हाँ, पर अक्षर थोड़े धुंधले'],
                ['3', '72 DPI, 22% क्वालिटी', 'धब्बेदार, सिर्फ़ बड़े अक्षर ठीक'],
                ['5', '60 DPI, 17% क्वालिटी', 'नहीं, छोटे अक्षर मिट जाते हैं'],
              ],
            },
          },
          {
            h: 'किससे फ़ायदा होता है, किससे नहीं',
            p: [
              'सबसे ज़्यादा फ़ायदा क्रॉप करने से होता है। मेज़ का किनारा और चौड़ा बॉर्डर भी उतने ही KB लेते हैं जितने अक्षर। खाली पिछला पेज न जोड़ने से भी उतनी ही मदद मिलती है।',
              'ग्रेस्केल से उम्मीद जितना फ़ायदा नहीं हुआ। हमारा पेज कलर की तरह ही 100 DPI और 63% क्वालिटी पर रहा। जिस सर्टिफ़िकेट में अक्षरों के पीछे रंगीन डिज़ाइन हो, वहाँ इसे आज़माकर देखें।',
            ],
          },
        ],
        faq: [
          { q: 'मेरे पास पहले से PDF है। क्या वह यहाँ 100 KB में हो सकती है?', a: 'सीधे नहीं, क्योंकि यह टूल फ़ोटो से PDF बनाता है। पहले “PDF से JPG बनाएँ” टूल से पेजों की फ़ोटो निकालें और वे यहाँ डालें। PDF में टाइप किए हुए अक्षर हों तो पहले “PDF का साइज़ कम करें” टूल आज़माएँ, उसमें अक्षर साफ़ रह सकते हैं।' },
          { q: 'टूल कहता है कि पेज नहीं आ सकते। अब क्या करूँ?', a: 'पेज 40 DPI और बहुत कम क्वालिटी पर भी लिमिट में न आएँ तो वह रुक जाता है, क्योंकि इससे नीचे कुछ पढ़ा नहीं जाएगा। पेज कम करें, या पता करें कि हर कागज़ अलग फ़ाइल में दे सकते हैं या नहीं।' },
        ],
      },
    },
  },
  {
    tool: 'pdf-size-for-forms',
    id: '200kb',
    set: { max: 200 },
    text: {
      en: {
        label: '200 KB PDF',
        h1: 'Make a PDF under 200 KB from photos',
        title: 'Images to PDF Under 200 KB: Front and Back',
        description: 'Put the front and back of a marksheet or ID into one PDF under 200 KB. Two pages stay clear in our test. Includes page order and photo tips.',
        steps: [
          'Add the front first, then the back. If the order is wrong, use the arrows beside the files or drag them.',
          'Keep the maximum at 200 KB and press Make PDF.',
          'Check that the result shows 2 pages and about 100 DPI.',
          'Read a roll number and a date in the finished PDF before you submit it.',
        ],
        sections: [
          {
            h: 'Two sides fit well, five pages do not',
            p: ['Measured with photos of full A4 pages in colour:'],
            table: {
              head: ['Pages', 'Sharpness that fitted', 'Use it for'],
              rows: [
                ['1', '170 DPI, 60% quality', 'A certificate with very small print'],
                ['2', '100 DPI, 63% quality', 'Both sides of a marksheet'],
                ['3', '85 DPI, 56% quality', 'Three pages of normal print'],
                ['5', '72 DPI, 32% quality', 'Only if the print is large'],
              ],
            },
          },
          {
            h: 'Small cards such as an ID',
            p: ['A card photo on an A4 page is enlarged to fill the page, so a poor photo looks worse. Fill the camera frame with the card when you take the picture. If you do not need A4, choose Same shape as image, and the page becomes the card without white space.'],
          },
        ],
        faq: [
          { q: 'Is one 200 KB PDF better than two of 100 KB?', a: 'The sharpness is about the same: our test gave 100 DPI and 63% quality both ways. Choose what the form asks for. One file is easier when there is a single field for front and back.' },
          { q: 'Why is my PDF 194 KB and not 200?', a: 'The tool stays a little below the limit so that the file also passes on websites that count 1 KB as 1,000 bytes.' },
        ],
      },
      hi: {
        label: '200 KB की PDF',
        h1: 'फ़ोटो से 200 KB के अंदर PDF बनाएँ',
        title: '200 KB में PDF बनाएँ: आगे और पीछे के दोनों पेज',
        description: 'मार्कशीट या पहचान पत्र के आगे-पीछे के पेज एक ही PDF में, 200 KB के अंदर। हमारे टेस्ट में दो पेज साफ़ रहे। पेजों का क्रम और फ़ोटो लेने के सुझाव भी।',
        steps: [
          'पहले आगे की फ़ोटो डालें, फिर पीछे की। क्रम उल्टा हो तो फ़ाइल के आगे बने तीर से, या खींचकर, ठीक करें।',
          'लिमिट 200 KB रहने दें और “PDF बनाएँ” दबाएँ।',
          'नतीजे में 2 पेज और करीब 100 DPI लिखा है या नहीं, देख लें।',
          'जमा करने से पहले PDF में रोल नंबर और तारीख़ पढ़कर देखें।',
        ],
        sections: [
          {
            h: 'दो पेज आराम से, पाँच मुश्किल से',
            p: ['पूरे A4 पेज की कलर फ़ोटो पर नतीजे:'],
            table: {
              head: ['पेज', 'कितनी साफ़ आई', 'किस काम की'],
              rows: [
                ['1', '170 DPI, 60% क्वालिटी', 'बहुत छोटे अक्षरों वाला सर्टिफ़िकेट'],
                ['2', '100 DPI, 63% क्वालिटी', 'मार्कशीट के दोनों तरफ़'],
                ['3', '85 DPI, 56% क्वालिटी', 'आम अक्षरों वाले तीन पेज'],
                ['5', '72 DPI, 32% क्वालिटी', 'सिर्फ़ तब जब अक्षर बड़े हों'],
              ],
            },
          },
          {
            h: 'पहचान पत्र जैसे छोटे कार्ड',
            p: ['कार्ड की फ़ोटो A4 पेज पर फैलाकर लगती है, इसलिए ख़राब फ़ोटो और ख़राब दिखेगी। फ़ोटो लेते समय कैमरे का पूरा फ़्रेम कार्ड से भरें। A4 ज़रूरी न हो तो पेज साइज़ में “फ़ोटो के आकार का” चुनें, तब आसपास सफ़ेद जगह नहीं रहेगी।'],
          },
        ],
        faq: [
          { q: '200 KB की एक PDF ठीक है या 100-100 KB की दो?', a: 'दोनों लगभग एक जैसी साफ़ रहती हैं: हमारे टेस्ट में दोनों तरह 100 DPI और 63% क्वालिटी आई। जो फ़ॉर्म माँगे वही करें। आगे-पीछे के लिए एक ही जगह हो तो एक फ़ाइल आसान है।' },
          { q: 'मेरी PDF 194 KB की क्यों बनी, 200 की क्यों नहीं?', a: 'टूल लिमिट से ज़रा नीचे रुकता है, ताकि फ़ाइल उन वेबसाइट पर भी चले जो 1 KB को 1,000 बाइट गिनती हैं।' },
        ],
      },
    },
  },
  {
    tool: 'pdf-size-for-forms',
    id: '300kb',
    set: { max: 300 },
    text: {
      en: {
        label: '300 KB PDF',
        h1: 'Make a PDF under 300 KB from photos',
        title: 'JPG to PDF Under 300 KB: Up to 3 Clear Pages',
        description: 'Combine scans into a PDF under 300 KB. Three A4 pages came out clear at 100 DPI in our test. Compare colour, greyscale and clean scan.',
        steps: [
          'Add up to three pages for a clear result.',
          'Start with Colour. Switch only if the paper looks grey or yellow.',
          'Press Make PDF with the maximum at 300 KB.',
          'If the result is under 85 DPI, remove a page or split the file in two.',
        ],
        sections: [
          {
            h: 'Pages against sharpness at 300 KB',
            p: ['The tool lowers the DPI first and avoids strong compression until there is no other way. This is what our A4 photos got:'],
            table: {
              head: ['Pages', 'DPI', 'JPEG quality', 'Verdict'],
              rows: [
                ['1', '200', '68%', 'Very clear'],
                ['2', '150', '48%', 'Clear'],
                ['3', '100', '63%', 'Clear at normal zoom'],
                ['5', '85', '47%', 'Readable'],
                ['10', '72', '20%', 'Smudged, avoid'],
              ],
            },
          },
          {
            h: 'Colour, Greyscale or Clean scan',
            p: [
              'At this limit the three looks gave almost the same sharpness: three pages stayed at 100 DPI, with 63% quality in colour, 65% in greyscale and 60% in Clean scan. So pick by appearance.',
              'Clean scan makes grey paper lighter and text darker. It is good for typed letters and bad for photos, pale stamps and pencil, which can fade away. Keep Colour when a coloured stamp or signature must be seen.',
            ],
          },
        ],
        faq: [
          { q: 'Can I name the file here?', a: 'Yes, type a name such as marksheet in File name. Without it the PDF takes the name of your first photo.' },
          { q: 'What if one page is sideways?', a: 'A photo that is wider than it is tall gets its own sideways A4 page. If the text itself lies on its side, rotate the photo before you add it.' },
        ],
      },
      hi: {
        label: '300 KB की PDF',
        h1: 'फ़ोटो से 300 KB के अंदर PDF बनाएँ',
        title: 'JPG से PDF 300 KB में: तीन पेज तक साफ़',
        description: 'स्कैन जोड़कर 300 KB के अंदर PDF बनाएँ। हमारे टेस्ट में तीन A4 पेज 100 DPI पर साफ़ रहे। कलर, ग्रेस्केल और साफ़ स्कैन का फ़र्क़ भी देखें।',
        steps: [
          'साफ़ नतीजे के लिए तीन पेज तक डालें।',
          'पहले “कलर” से बनाएँ। कागज़ मटमैला या पीला दिखे तभी बदलें।',
          'लिमिट 300 KB रखकर “PDF बनाएँ” दबाएँ।',
          'नतीजा 85 DPI से कम हो तो एक पेज हटाएँ या दो फ़ाइलें बनाएँ।',
        ],
        sections: [
          {
            h: '300 KB में पेज और सफ़ाई का हिसाब',
            p: ['टूल पहले DPI घटाता है और ज़्यादा दबाव तभी डालता है जब कोई और रास्ता न बचे। हमारी A4 फ़ोटो के नतीजे:'],
            table: {
              head: ['पेज', 'DPI', 'JPEG क्वालिटी', 'कैसी रही'],
              rows: [
                ['1', '200', '68%', 'बहुत साफ़'],
                ['2', '150', '48%', 'साफ़'],
                ['3', '100', '63%', 'आम ज़ूम पर साफ़'],
                ['5', '85', '47%', 'पढ़ने लायक'],
                ['10', '72', '20%', 'धब्बेदार, ऐसा न करें'],
              ],
            },
          },
          {
            h: 'कलर, ग्रेस्केल या साफ़ स्कैन',
            p: [
              'इस लिमिट पर तीनों में सफ़ाई लगभग बराबर रही: तीन पेज 100 DPI पर ही रहे, क्वालिटी कलर में 63%, ग्रेस्केल में 65% और साफ़ स्कैन में 60%। इसलिए जो देखने में ठीक लगे वही चुनें।',
              '“साफ़ स्कैन” मटमैले कागज़ को हल्का और अक्षरों को गहरा करता है। टाइप की हुई चिट्ठी के लिए यह अच्छा है। फ़ोटो, हल्की मुहर और पेंसिल की लिखाई इसमें मिट सकती है। रंगीन मुहर या सिग्नेचर दिखना ज़रूरी हो तो “कलर” रखें।',
            ],
          },
        ],
        faq: [
          { q: 'क्या फ़ाइल का नाम यहीं रख सकता हूँ?', a: 'हाँ, “फ़ाइल का नाम” में जैसे marksheet लिख दें। खाली छोड़ने पर PDF आपकी पहली फ़ोटो का नाम ले लेती है।' },
          { q: 'कोई पेज आड़ा हो तो?', a: 'जो फ़ोटो ऊँची कम और चौड़ी ज़्यादा हो, उसे आड़ा A4 पेज मिलता है। अक्षर ही लेटे हुए हों तो डालने से पहले फ़ोटो घुमा लें।' },
        ],
      },
    },
  },
  {
    tool: 'pdf-size-for-forms',
    id: '500kb',
    set: { max: 500 },
    text: {
      en: {
        label: '500 KB PDF',
        h1: 'Make a PDF under 500 KB from photos',
        title: 'Photos to PDF Under 500 KB: Five Clear Pages',
        description: 'Join certificates and marksheets into one PDF under 500 KB. Up to five A4 pages stay clear in our test. How to split a longer set of papers.',
        steps: [
          'Sort your papers and photograph each page on its own.',
          'Add them in the order the form lists them.',
          'Press Make PDF. The limit is 500 KB for the whole file, not for each page.',
          'Scroll through every page of the PDF once.',
        ],
        sections: [
          {
            h: 'What 500 KB gives you',
            p: ['Results with photos of printed A4 marksheets, in colour:'],
            table: {
              head: ['Pages', 'KB for each page', 'Sharpness that fitted'],
              rows: [
                ['1', '500', '200 DPI, 86% quality'],
                ['2', '250', '200 DPI, 57% quality'],
                ['3', '167', '170 DPI, 45% quality'],
                ['5', '100', '100 DPI, 63% quality'],
                ['10', '50', '72 DPI, 49% quality, soft text'],
                ['20', '25', '72 DPI, 15% quality, not usable'],
              ],
            },
          },
          {
            h: 'Think in KB per page',
            p: ['Divide the limit by the number of pages. About 100 KB for each A4 photo keeps small print readable, and 50 KB is the lower edge. With eight pages under 500 KB you are close to that edge, so leave out blank back pages and pages the form did not ask for.'],
          },
          {
            h: 'If the site wants all semesters in one file',
            p: ['Give the pages with small print the best photos. The same DPI and quality are used for every page, so one page cannot get more space than another. A consolidated marksheet, if you have one, replaces many pages with one or two.'],
          },
        ],
        faq: [
          { q: 'One of my scans is already a PDF. Can I join it?', a: 'Turn it into pictures with PDF to JPG and add those here with the rest. Joining PDFs with Merge PDF works too, but then nothing keeps the total under 500 KB.' },
          { q: 'Can people select the text in this PDF?', a: 'No. Each page is a picture. That is normal for scanned certificates.' },
        ],
      },
      hi: {
        label: '500 KB की PDF',
        h1: 'फ़ोटो से 500 KB के अंदर PDF बनाएँ',
        title: 'फ़ोटो से PDF 500 KB में: पाँच पेज तक साफ़',
        description: 'सर्टिफ़िकेट और मार्कशीट जोड़कर 500 KB के अंदर एक PDF बनाएँ। हमारे टेस्ट में पाँच A4 पेज तक साफ़ रहे। ज़्यादा पेज हों तो क्या करें, यह भी जानें।',
        steps: [
          'कागज़ क्रम से लगाएँ और हर पेज की अलग फ़ोटो लें।',
          'फ़ॉर्म में जिस क्रम में माँगे गए हैं, उसी क्रम में डालें।',
          '“PDF बनाएँ” दबाएँ। 500 KB की लिमिट पूरी फ़ाइल की है, हर पेज की नहीं।',
          'PDF का हर पेज एक बार खोलकर देखें।',
        ],
        sections: [
          {
            h: '500 KB में क्या मिलता है',
            p: ['छपी हुई A4 मार्कशीट की कलर फ़ोटो पर नतीजे:'],
            table: {
              head: ['पेज', 'हर पेज के हिस्से KB', 'कितनी साफ़ आई'],
              rows: [
                ['1', '500', '200 DPI, 86% क्वालिटी'],
                ['2', '250', '200 DPI, 57% क्वालिटी'],
                ['3', '167', '170 DPI, 45% क्वालिटी'],
                ['5', '100', '100 DPI, 63% क्वालिटी'],
                ['10', '50', '72 DPI, 49% क्वालिटी, अक्षर थोड़े धुंधले'],
                ['20', '25', '72 DPI, 15% क्वालिटी, काम की नहीं'],
              ],
            },
          },
          {
            h: 'हर पेज के KB का हिसाब लगाएँ',
            p: ['लिमिट को पेजों की गिनती से भाग दें। A4 की हर फ़ोटो को करीब 100 KB मिलें तो छोटे अक्षर पढ़े जाते हैं, 50 KB आख़िरी हद है। 500 KB में आठ पेज इस हद के पास पहुँच जाते हैं, इसलिए खाली पिछले पेज और बिना माँगे पेज न जोड़ें।'],
          },
          {
            h: 'सारे सेमेस्टर एक ही फ़ाइल में चाहिए तो',
            p: ['जिन पेजों में अक्षर छोटे हैं उनकी फ़ोटो सबसे अच्छी लें। हर पेज पर एक ही DPI और क्वालिटी लगती है, इसलिए किसी एक पेज को ज़्यादा जगह नहीं मिल सकती। कंसॉलिडेटेड मार्कशीट हो तो कई पेजों की जगह एक-दो में काम हो जाता है।'],
          },
        ],
        faq: [
          { q: 'मेरा एक स्कैन पहले से PDF में है। क्या वह जुड़ सकता है?', a: '“PDF से JPG बनाएँ” टूल से उसकी फ़ोटो निकालें और बाकी के साथ यहाँ डालें। “PDF जोड़ें” टूल से भी जोड़ सकते हैं, पर तब कुल साइज़ 500 KB के अंदर रहेगा या नहीं, यह तय नहीं।' },
          { q: 'क्या इस PDF के अक्षर सेलेक्ट हो सकते हैं?', a: 'नहीं। हर पेज एक तस्वीर है। स्कैन किए सर्टिफ़िकेट में ऐसा ही होता है।' },
        ],
      },
    },
  },
  {
    tool: 'pdf-size-for-forms',
    id: '1mb',
    set: { max: 1000 },
    text: {
      en: {
        label: '1 MB PDF',
        h1: 'Make a PDF under 1 MB from photos',
        title: 'Images to PDF Under 1 MB: 5 to 10 Pages',
        description: 'Put a full set of documents into one PDF under 1 MB. Ten A4 pages still read well in our test. When to stop adding pages, and why it says 1000 KB.',
        steps: [
          'Add all the pages at once and put them in order with the arrows or by dragging.',
          'Keep the maximum at 1000 KB, which is just under 1 MB.',
          'Press Make PDF. Many large photos can take a little while.',
          'Check the first page, the last page and the one with the smallest text.',
        ],
        sections: [
          {
            h: 'How many pages 1 MB can carry',
            p: ['Tested with photos of A4 marksheets, in colour:'],
            table: {
              head: ['Pages', 'DPI', 'JPEG quality', 'Verdict'],
              rows: [
                ['2', '200', '86%', 'Close to the best this tool makes'],
                ['3', '200', '72%', 'Very clear'],
                ['5', '170', '60%', 'Very clear'],
                ['10', '100', '63%', 'Clear at normal zoom'],
                ['20', '72', '56%', 'Soft, large print only is comfortable'],
              ],
            },
          },
          {
            h: 'A set of papers in one file',
            p: ['A job or college application often wants ID, marksheets, category certificate and experience letters together. Put the pages in the order of the checklist and keep the front and back of one paper next to each other. Whoever checks it can then find a paper without guessing.'],
          },
          {
            h: 'Better photos beat a higher limit',
            p: ['A small or blurred photo stays blurred even with 1 MB. The tool never enlarges the detail in a picture, so a forwarded copy of 800 px gives a soft page. Ask for the original file or take the photo again.'],
          },
        ],
        faq: [
          { q: 'My form says 1 MB. Why does this page use 1000 KB?', a: 'Some websites count 1 MB as 1,000 KB and others as 1,024 KB. A PDF under 1000 KB passes on both.' },
          { q: 'Does adding a photo of myself use a lot of space?', a: 'Yes. It becomes a full page and takes its share of the KB from the documents. Most forms have a separate field for it, so leave it out of the PDF.' },
        ],
      },
      hi: {
        label: '1 MB की PDF',
        h1: 'फ़ोटो से 1 MB के अंदर PDF बनाएँ',
        title: 'फ़ोटो से PDF 1 MB में: 5 से 10 पेज',
        description: 'सारे कागज़ात एक ही PDF में, 1 MB के अंदर। हमारे टेस्ट में दस A4 पेज भी ठीक से पढ़े गए। कितने पेज जोड़ें और 1000 KB क्यों रखा है, यह भी जानें।',
        steps: [
          'सारे पेज एक साथ डालें और तीर वाले बटन से, या खींचकर, क्रम ठीक करें।',
          'लिमिट 1000 KB रहने दें, यह 1 MB से ज़रा कम है।',
          '“PDF बनाएँ” दबाएँ। बड़ी फ़ोटो ज़्यादा हों तो थोड़ा समय लग सकता है।',
          'पहला पेज, आख़िरी पेज और सबसे छोटे अक्षरों वाला पेज देख लें।',
        ],
        sections: [
          {
            h: '1 MB में कितने पेज आते हैं',
            p: ['A4 मार्कशीट की कलर फ़ोटो पर जाँचा गया:'],
            table: {
              head: ['पेज', 'DPI', 'JPEG क्वालिटी', 'कैसी रही'],
              rows: [
                ['2', '200', '86%', 'इस टूल की लगभग सबसे अच्छी क्वालिटी'],
                ['3', '200', '72%', 'बहुत साफ़'],
                ['5', '170', '60%', 'बहुत साफ़'],
                ['10', '100', '63%', 'आम ज़ूम पर साफ़'],
                ['20', '72', '56%', 'थोड़ी धुंधली, सिर्फ़ बड़े अक्षर आराम से पढ़े जाते हैं'],
              ],
            },
          },
          {
            h: 'सारे कागज़ एक फ़ाइल में',
            p: ['नौकरी या कॉलेज के फ़ॉर्म में अक्सर पहचान पत्र, मार्कशीट, जाति प्रमाण पत्र और अनुभव पत्र एक साथ माँगे जाते हैं। पेज उसी क्रम में रखें जिस क्रम में सूची दी गई है, और एक कागज़ के आगे-पीछे के पेज साथ-साथ रखें। जाँचने वाले को कागज़ ढूँढना नहीं पड़ेगा।'],
          },
          {
            h: 'बड़ी लिमिट से ज़्यादा काम अच्छी फ़ोटो आती है',
            p: ['छोटी या धुंधली फ़ोटो 1 MB में भी धुंधली ही रहेगी। टूल तस्वीर में नई बारीकी नहीं जोड़ता, इसलिए 800 px की फ़ॉरवर्ड की हुई कॉपी से पेज धुंधला ही बनेगा। असली फ़ाइल मँगवाएँ या फ़ोटो दोबारा लें।'],
          },
        ],
        faq: [
          { q: 'फ़ॉर्म में 1 MB लिखा है। यहाँ 1000 KB क्यों रखा है?', a: 'कुछ वेबसाइट 1 MB को 1,000 KB गिनती हैं और कुछ 1,024 KB। 1000 KB से छोटी PDF दोनों पर चल जाती है।' },
          { q: 'क्या अपनी फ़ोटो भी PDF में लगाने से ज़्यादा जगह लगती है?', a: 'हाँ। वह पूरा एक पेज बनती है और कागज़ात के हिस्से के KB ले जाती है। ज़्यादातर फ़ॉर्म में फ़ोटो के लिए अलग जगह होती है, इसलिए उसे PDF में न डालें।' },
        ],
      },
    },
  },
  {
    tool: 'pdf-size-for-forms',
    id: '2mb',
    set: { max: 2000 },
    text: {
      en: {
        label: '2 MB PDF',
        h1: 'Make a PDF under 2 MB from photos',
        title: 'Images to PDF Under 2 MB: 10 to 20 Pages',
        description: 'Turn 10 to 20 photographed pages into a PDF under 2 MB. Page by page results from our test, and why a short PDF may stay far below the limit.',
        steps: [
          'Add up to 40 photos, one for each page.',
          'Put them in order with the arrows or by dragging. Check that pages of the same document stay together.',
          'Press Make PDF with the maximum at 2000 KB.',
          'Keep the tab open until the file appears, then read a few pages.',
        ],
        sections: [
          {
            h: 'Long documents at 2 MB',
            p: ['Photos of printed A4 pages, in colour:'],
            table: {
              head: ['Pages', 'PDF size', 'Sharpness'],
              rows: [
                ['2', '1.4 MB', '200 DPI, 93% quality, the highest this tool uses'],
                ['5', '1.9 MB', '200 DPI, 80% quality'],
                ['10', '1.9 MB', '170 DPI, 60% quality'],
                ['20', '1.9 MB', '100 DPI, 66% quality'],
              ],
            },
          },
          {
            h: 'When the file is much smaller than 2 MB',
            p: ['The tool stops at 200 DPI and 93% quality. Short documents reach that point early, so two pages gave 1.4 MB, or 0.9 MB with Clean scan. More KB would not make the text easier to read. For more than 12 pages it starts at 150 DPI to keep memory use low.'],
          },
          {
            h: 'Notes, answer sheets and handwritten pages',
            p: ['Pen strokes are thicker than small print, so handwriting usually stays readable at a lower DPI. With 20 pages the tool settled on 100 DPI in our test. Clean scan makes pen writing darker, but check that light pencil is still visible.'],
          },
        ],
        faq: [
          { q: 'I have 60 pages. What is the best way?', a: 'Make two or three PDFs of up to 40 pages each. If the site takes only one file, join them with Merge PDF. The sizes add up, so give each part its share of the 2 MB.' },
          { q: 'Should typed documents be photographed?', a: 'Only if you have nothing but paper. If you still have the Word file, export that as PDF. It will be sharper and is usually smaller than 20 photographed pages.' },
        ],
      },
      hi: {
        label: '2 MB की PDF',
        h1: 'फ़ोटो से 2 MB के अंदर PDF बनाएँ',
        title: 'फ़ोटो से PDF 2 MB में: 10 से 20 पेज',
        description: '10 से 20 पेजों की फ़ोटो से 2 MB के अंदर PDF बनाएँ। पेज के हिसाब से हमारे टेस्ट के नतीजे, और छोटी PDF लिमिट से बहुत कम क्यों रहती है।',
        steps: [
          '40 तक फ़ोटो डालें, हर पेज की एक।',
          'तीर वाले बटन से, या खींचकर, क्रम ठीक करें। एक ही कागज़ के पेज साथ रहें, यह देख लें।',
          'लिमिट 2000 KB रखकर “PDF बनाएँ” दबाएँ।',
          'फ़ाइल बनने तक टैब खुला रखें, फिर कुछ पेज पढ़कर देखें।',
        ],
        sections: [
          {
            h: '2 MB में लंबे कागज़ात',
            p: ['छपे हुए A4 पेजों की कलर फ़ोटो:'],
            table: {
              head: ['पेज', 'PDF का साइज़', 'कितनी साफ़ आई'],
              rows: [
                ['2', '1.4 MB', '200 DPI, 93% क्वालिटी, इस टूल की सबसे ऊँची'],
                ['5', '1.9 MB', '200 DPI, 80% क्वालिटी'],
                ['10', '1.9 MB', '170 DPI, 60% क्वालिटी'],
                ['20', '1.9 MB', '100 DPI, 66% क्वालिटी'],
              ],
            },
          },
          {
            h: 'फ़ाइल 2 MB से बहुत छोटी बने तो',
            p: ['टूल 200 DPI और 93% क्वालिटी पर रुक जाता है। कम पेज हों तो यह हद जल्दी आ जाती है। दो पेज की PDF 1.4 MB की बनी, और “साफ़ स्कैन” में 0.9 MB की। इससे ज़्यादा KB से अक्षर और साफ़ नहीं होते। 12 से ज़्यादा पेज हों तो मेमोरी बचाने के लिए शुरुआत 150 DPI से होती है।'],
          },
          {
            h: 'नोट्स, उत्तर पुस्तिका और हाथ की लिखाई',
            p: ['हाथ की लिखाई की लकीरें मोटी होती हैं, इसलिए वह आम तौर पर छोटे छपे अक्षरों से कम DPI पर भी पढ़ी जाती है। हमारे टेस्ट में 20 पेज पर टूल 100 DPI पर रुका। “साफ़ स्कैन” पेन की लिखाई गहरी कर देता है, पर देख लें कि हल्की पेंसिल मिट तो नहीं गई।'],
          },
        ],
        faq: [
          { q: 'मेरे पास 60 पेज हैं। क्या करूँ?', a: '40 पेज तक की दो या तीन PDF बनाएँ। वेबसाइट एक ही फ़ाइल लेती हो तो “PDF जोड़ें” टूल से मिला लें। साइज़ भी जुड़ जाते हैं, इसलिए 2 MB को सब हिस्सों में बाँटकर लिमिट रखें।' },
          { q: 'क्या टाइप किए हुए कागज़ की फ़ोटो लेनी चाहिए?', a: 'तभी जब सिर्फ़ कागज़ बचा हो। Word फ़ाइल हो तो उसी से PDF बनाएँ। वह ज़्यादा साफ़ होगी और आम तौर पर 20 पेज की फ़ोटो से छोटी भी।' },
        ],
      },
    },
  },
];
export default list;
