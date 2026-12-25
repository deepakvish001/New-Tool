import type { Guide } from './types';

export default {
  slug: 'whatsapp-chat-save-as-pdf',
  updated: '2026-12-26',
  tools: ['whatsapp-chat-to-pdf', 'pdf-page-numbers', 'pdf-compress'],
  text: {
    en: {
      h1: 'Save a WhatsApp chat as a PDF, with photos and Hindi messages',
      title: 'WhatsApp Chat as PDF: Export, Choose Dates, Print',
      description: 'Export a WhatsApp chat on Android or iPhone and turn it into a PDF you can read and print: pick the dates and people, keep photos, hide phone numbers.',
      intro:
        'WhatsApp has no PDF button. It exports a chat as a text file, or as a ZIP with the photos. Export the chat on your phone, open that file in WhatsApp Chat to PDF, choose the dates and press Make the PDF. The messages stand in bubbles again, yours on the right, with day and time.',
      sections: [
        {
          h: 'Step 1: export the chat from the phone',
          table: {
            head: ['Phone', 'Where to tap'],
            rows: [
              ['Android', 'Open the chat, three dots, More, Export chat'],
              ['iPhone', 'Open the chat, tap the name on top, scroll down, Export Chat'],
            ],
          },
          list: [
            'Include media gives a ZIP with the photos. Without media gives only the words, in a small file that is ready in seconds.',
            'WhatsApp then asks where to send the file. Choose Files, Drive or an email to yourself, so that you can find it again.',
            'The export is made in the phone app. WhatsApp Web and the desktop app do not offer it.',
            'Is Export chat refused? Someone may have switched on Advanced chat privacy for this chat. It stops everyone in the chat from exporting it.',
          ],
        },
        {
          h: 'Step 2: make the PDF',
          steps: [
            'Drop the ZIP or the .txt file in the tool. Do not unpack the ZIP.',
            'Under Which one are you? pick your name. Your messages move to the right. In a chat of two this is often filled in already.',
            'Set From and Until. A year of family chat runs to hundreds of pages, one week to a few.',
            'In a group open People in the PDF and untick those who do not matter. The notes such as "Ravi joined" go away too.',
            'Look at the dates in the preview. If 05/04 shows as 4 May and should be 5 April, choose Day first.',
            'Type a Title on the first page and press Make the PDF.',
          ],
          tool: { slug: 'whatsapp-chat-to-pdf', label: 'Turn a chat into a PDF' },
        },
        {
          h: 'What is in the PDF and what is not',
          table: {
            head: ['In the chat', 'In the PDF'],
            rows: [
              ['Text, Hindi, emoji', 'Shown, and can be searched in most PDF readers'],
              ['Photos and stickers', 'Shown, if you exported with media'],
              ['Video, voice message, document', 'Only the file name'],
              ['Deleted message', 'The note that it was deleted, not the text'],
              ['Edited message', 'The last version, marked as edited'],
            ],
          },
        },
        {
          h: 'Before you give the PDF to someone',
          list: [
            'Tick Hide phone numbers. People who are not in your contacts then appear as Person 1, Person 2, and numbers inside the messages are covered as well.',
            'Names saved in your phone stay, also nicknames. Read the pages once for words about people who have nothing to do with the matter.',
            'Take the whole conversation around the point, not single lines. A cut-out chat is easily doubted.',
            'For a print choose Large if older people will read it, and add page numbers of the kind "Page 3 of 12" if you hand in several papers.',
          ],
          tool: { slug: 'pdf-page-numbers', label: 'Add page numbers' },
        },
        {
          h: 'If you need the chat for a complaint or a court',
          p: [
            'A PDF helps an officer or a lawyer to read the chat, but it does not prove by itself that the messages are real. For electronic records Indian courts ask for a certificate under section 63 of the Bharatiya Sakshya Adhiniyam, 2023, which also states a hash value of the file. Keep the phone, do not delete the chat, and keep the exported ZIP exactly as WhatsApp made it. A lawyer can tell you what else is needed.',
          ],
        },
        {
          h: 'For orders and accounts take the table',
          p: [
            'Shopkeepers who take orders on WhatsApp get more from Save as table (.csv). It has a column each for date, time, name, message and file. In Excel you can filter one customer or search for a word such as "paid". The count under the chat shows messages for each person and the busiest day.',
          ],
        },
      ],
      faq: [
        { q: 'Why does my chat begin only a few months ago?', a: 'WhatsApp limits how many messages one export holds, and the limit is lower with media. Export once more without media to reach further back.' },
        { q: 'The PDF is too large to send. What can I do?', a: 'Photos make it large. Untick Show photos, choose fewer days, or run the finished PDF through Compress PDF.' },
        { q: 'Can I turn a chat backup from Google Drive into a PDF?', a: 'No. The backup is stored in a form that only WhatsApp can open. Restore it on a phone, then export the chat you need.' },
      ],
    },
    hi: {
      h1: 'WhatsApp चैट को PDF में कैसे सेव करें, फ़ोटो और हिंदी मैसेज के साथ',
      title: 'WhatsApp चैट की PDF कैसे बनाएँ: एक्सपोर्ट से प्रिंट तक',
      description: 'Android या iPhone से WhatsApp चैट एक्सपोर्ट करके पढ़ने और छापने लायक PDF बनाएँ: तारीख और लोग चुनें, फ़ोटो रखें, फ़ोन नंबर छिपाएँ।',
      intro:
        'WhatsApp में PDF का बटन नहीं है। वह चैट को टेक्स्ट फ़ाइल में देता है, या फ़ोटो के साथ ZIP में। फ़ोन से चैट एक्सपोर्ट करें, वह फ़ाइल “WhatsApp चैट की PDF बनाएँ” टूल में खोलें, तारीखें चुनें और “PDF बनाएँ” दबाएँ। मैसेज फिर से चैट जैसे दिखते हैं, आपके दाईं तरफ़, दिन और समय के साथ।',
      sections: [
        {
          h: 'पहला कदम: फ़ोन से चैट एक्सपोर्ट करें',
          table: {
            head: ['फ़ोन', 'कहाँ दबाएँ'],
            rows: [
              ['Android', 'चैट खोलें, तीन बिंदु, More (ज़्यादा), Export chat'],
              ['iPhone', 'चैट खोलें, ऊपर नाम पर टैप करें, नीचे जाएँ, Export Chat'],
            ],
          },
          list: [
            'Include media चुनने पर फ़ोटो के साथ ZIP मिलती है। Without media में सिर्फ़ लिखे हुए मैसेज आते हैं, छोटी फ़ाइल में और कुछ सेकंड में।',
            'WhatsApp पूछेगा कि फ़ाइल कहाँ भेजनी है। Files, Drive या अपना ही ईमेल चुनें, ताकि बाद में मिल जाए।',
            'एक्सपोर्ट फ़ोन वाले ऐप से होता है। WhatsApp Web और कंप्यूटर वाले ऐप में यह नहीं मिलता।',
            'Export chat न चले तो हो सकता है किसी ने इस चैट में Advanced chat privacy चालू की हो। उससे चैट का कोई भी सदस्य उसे एक्सपोर्ट नहीं कर पाता।',
          ],
        },
        {
          h: 'दूसरा कदम: PDF बनाएँ',
          steps: [
            'ZIP या .txt फ़ाइल टूल में डालें। ZIP को खोलने की ज़रूरत नहीं।',
            '“इनमें आप कौन हैं?” में अपना नाम चुनें, आपके मैसेज दाईं तरफ़ चले जाएँगे। दो लोगों की चैट में यह अक्सर पहले से भरा मिलता है।',
            '“कब से” और “कब तक” भरें। साल भर की पारिवारिक चैट सैकड़ों पेज की होती है, एक हफ़्ते की कुछ ही पेज की।',
            'ग्रुप हो तो “PDF में कौन-कौन” खोलें और जिनकी ज़रूरत नहीं उनका निशान हटा दें। “रवि जुड़े” जैसी सूचनाएँ भी तब नहीं आतीं।',
            'तारीखें देख लें। 05/04 अगर 5 अप्रैल की जगह 4 मई दिखे तो “पहले दिन” चुनें।',
            '“पहले पेज का शीर्षक” लिखें और “PDF बनाएँ” दबाएँ।',
          ],
          tool: { slug: 'whatsapp-chat-to-pdf', label: 'चैट की PDF बनाएँ' },
        },
        {
          h: 'PDF में क्या आता है और क्या नहीं',
          table: {
            head: ['चैट में', 'PDF में'],
            rows: [
              ['टेक्स्ट, हिंदी, इमोजी', 'दिखता है, और ज़्यादातर PDF ऐप में खोजा जा सकता है'],
              ['फ़ोटो और स्टिकर', 'दिखते हैं, अगर मीडिया के साथ एक्सपोर्ट किया हो'],
              ['वीडियो, वॉइस मैसेज, डॉक्यूमेंट', 'सिर्फ़ फ़ाइल का नाम'],
              ['डिलीट किया मैसेज', 'यह सूचना कि मैसेज डिलीट हुआ, उसका टेक्स्ट नहीं'],
              ['बदला हुआ मैसेज', 'आख़िरी रूप, “बदला हुआ” लिखकर'],
            ],
          },
        },
        {
          h: 'PDF किसी को देने से पहले',
          list: [
            '“फ़ोन नंबर छिपाएँ” पर निशान लगाएँ। जो लोग आपके कॉन्टैक्ट में नहीं हैं वे व्यक्ति 1, व्यक्ति 2 बनकर दिखेंगे, और मैसेज के अंदर लिखे नंबर भी ढक जाएँगे।',
            'फ़ोन में सेव नाम वैसे ही रहते हैं, घर के नाम भी। एक बार पढ़ लें कि किसी ऐसे की बात तो नहीं आ रही जिसका इस मामले से लेना-देना नहीं।',
            'एक-दो लाइन नहीं, उस बात के आस-पास की पूरी चैट लें। कटी हुई चैट पर आसानी से शक होता है।',
            'बुज़ुर्ग पढ़ेंगे तो अक्षर का साइज़ “बड़ा” लें। कई काग़ज़ साथ दे रहे हों तो पेज नंबर भी डाल दें।',
          ],
          tool: { slug: 'pdf-page-numbers', label: 'पेज नंबर डालें' },
        },
        {
          h: 'शिकायत या अदालत के लिए चैट चाहिए तो',
          p: [
            'PDF से अफ़सर या वकील चैट आराम से पढ़ लेते हैं, पर उससे अपने आप यह साबित नहीं होता कि मैसेज असली हैं। इलेक्ट्रॉनिक रिकॉर्ड के लिए भारत की अदालतें भारतीय साक्ष्य अधिनियम, 2023 की धारा 63 वाला सर्टिफ़िकेट माँगती हैं, जिसमें फ़ाइल की हैश वैल्यू भी लिखी जाती है। फ़ोन संभालकर रखें, चैट डिलीट न करें और WhatsApp से मिली ZIP को बिना छेड़े बचाकर रखें। और क्या लगेगा, यह वकील बताएँगे।',
          ],
        },
        {
          h: 'ऑर्डर और हिसाब के लिए टेबल लें',
          p: [
            'जो दुकानदार WhatsApp पर ऑर्डर लेते हैं, उनके लिए “टेबल में सेव करें (.csv)” ज़्यादा काम का है। उसमें तारीख, समय, नाम, मैसेज और फ़ाइल के अलग कॉलम होते हैं। Excel में एक ग्राहक को छाँट सकते हैं या “paid” जैसा शब्द खोज सकते हैं। चैट के नीचे की गिनती बताती है कि किसने कितने मैसेज भेजे और सबसे ज़्यादा किस दिन आए।',
          ],
        },
      ],
      faq: [
        { q: 'चैट कुछ महीने पहले से ही क्यों शुरू हो रही है?', a: 'WhatsApp एक एक्सपोर्ट में तय गिनती तक ही मैसेज देता है, और मीडिया के साथ यह सीमा और कम है। और पीछे जाना हो तो बिना मीडिया के दोबारा एक्सपोर्ट करें।' },
        { q: 'PDF भेजने के लिए बहुत बड़ी है। क्या करूँ?', a: 'साइज़ फ़ोटो से बढ़ता है। “फ़ोटो दिखाएँ” हटा दें, कम दिन चुनें, या बनी हुई PDF को “PDF का साइज़ कम करें” टूल से छोटा कर लें।' },
        { q: 'क्या Google Drive वाले बैकअप से PDF बन सकती है?', a: 'नहीं। बैकअप ऐसे बंद रहता है कि उसे सिर्फ़ WhatsApp खोल सकता है। उसे फ़ोन पर वापस लाएँ और फिर ज़रूरत की चैट एक्सपोर्ट करें।' },
      ],
    },
  },
} satisfies Guide;
