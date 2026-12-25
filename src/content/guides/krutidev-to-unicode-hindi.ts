import type { Guide } from './types';

export default {
  slug: 'krutidev-to-unicode-hindi',
  updated: '2026-12-25',
  tools: ['krutidev-to-unicode', 'hindi-typing', 'unicode-to-krutidev', 'hindi-keyboard', 'hindi-word-counter'],
  text: {
    en: {
      h1: 'Kruti Dev to Unicode: convert and type Hindi for forms and websites',
      title: 'Kruti Dev to Unicode Hindi: Convert and Type',
      description: 'Convert Kruti Dev text to Unicode Hindi for forms, email and websites, turn it back for print, and type Hindi with English letters. With examples.',
      intro:
        'Copy the text from your Kruti Dev document, paste it in Kruti Dev to Unicode and copy the Hindi that appears. That text works in online forms, WhatsApp, email and websites. If you are writing something new, type it in Unicode from the start with Hindi Typing.',
      sections: [
        {
          h: 'Which one do you have?',
          p: [
            'Paste a line into a plain box, such as a search bar. If it still reads as Hindi, it is Unicode and you do not need to convert it. If भारत सरकार turns into Hkkjr ljdkj, it is Kruti Dev.',
            'Kruti Dev is only a font. It stores English characters and draws them as Hindi shapes. A form does not have that font, so the person at the other end sees the English characters.',
          ],
          table: {
            head: ['Kruti Dev text', 'Unicode Hindi'],
            rows: [
              ['Hkkjr ljdkj', 'भारत सरकार'],
              ['izkFkhZ dk uke% jkgqy \'kekZ', 'प्रार्थी का नाम: राहुल शर्मा'],
              ['tkfr izek.k i=', 'जाति प्रमाण पत्र'],
              ['50% vad', '50% अंक'],
            ],
          },
        },
        {
          h: 'Kruti Dev to Unicode',
          steps: [
            'Open your document, select the Hindi text and copy it. The tool takes pasted text, not the file itself.',
            'Paste it in the first box. The Unicode Hindi appears in the second box.',
            'Compare names, dates and numbers with the original.',
            'Copy the result and paste it into the form, or download it as a text file.',
          ],
          tool: { slug: 'krutidev-to-unicode', label: 'Convert Kruti Dev to Unicode' },
        },
        {
          h: 'What to check after converting',
          list: [
            'English words. Copied text does not say which font it used, so Class comes out as ब्सेें. Convert the Hindi parts only and type the English words again.',
            'Colon and visarga. Both sit on the % key in Kruti Dev. The tool reads % at the end of a word as a colon and keeps the visarga in common words such as अतः and पुनः. Untick the option if your text needs the visarga elsewhere.',
            'The version of the font. The converter follows Kruti Dev 010. Kruti Dev 011, 016 and 020 normally convert the same way. DevLys is close, but a few rare joined letters may differ.',
            'Scanned pages. A scan is a picture, so there is no text to copy from it.',
          ],
        },
        {
          h: 'Type new Hindi with English letters',
          p: ['In Hindi Typing you write words by sound and Hindi appears beside them. Everyday words are recognised in casual spelling. Names need exact spelling: write long vowels as aa, ee and oo, and use capitals for ट, ड, ण and ष. A capital that only starts a word counts as normal capitalisation, so Thaakur gives थाकुर. Type ThAkur to get ठाकुर.'],
          table: {
            head: ['You type', 'You get'],
            rows: [
              ['mera naam suneetaa hai.', 'मेरा नाम सुनीता है।'],
              ['praarthanaa patra', 'प्रार्थना पत्र'],
              ['mool nivaas pramaaN patra', 'मूल निवास प्रमाण पत्र'],
              ['paTanaa', 'पटना'],
              ['main {Class 12} mein hoon.', 'मैं Class 12 में हूँ।'],
            ],
          },
          tool: { slug: 'hindi-typing', label: 'Open Hindi Typing' },
        },
        {
          h: 'Two spellings that go wrong',
          p: [
            'Sunita gives सुनित, because the last a is taken as the short sound. Type suneetaa. In the same way, shiksha gives शिक्ष and shikshaa gives शिक्षा. When a word looks cut off at the end, double the last vowel.',
            'Words inside curly braces stay in English, as in {Class 12} above. If you already know the InScript layout, use the Hindi Keyboard instead.',
          ],
        },
        {
          h: 'Back to Kruti Dev for a printer or an office',
          steps: [
            'Paste your Unicode Hindi in Unicode to Kruti Dev.',
            'Look at Round-trip check. Exact means the text converts back to the same Hindi. Close means you should read it again.',
            'Copy the result into Word, PageMaker or CorelDRAW. It looks like random English letters at first.',
            'Select it and choose the font Kruti Dev 010, which must be installed on that computer.',
            'Set English words in an English font such as Arial.',
          ],
          tool: { slug: 'unicode-to-krutidev', label: 'Convert Unicode to Kruti Dev' },
        },
      ],
      faq: [
        { q: 'Is Mangal the same as Unicode?', a: 'Mangal is a font that shows Unicode Hindi. Text typed in Mangal is Unicode, so it needs no conversion for forms and websites.' },
        { q: 'Can I drop a Word file into the converter?', a: 'No. Open the file, copy the text and paste it. Bold, tables and other layout are not carried over.' },
        { q: 'Which one should I use for an online form?', a: 'Unicode. If the form accepts Hindi at all, that is the kind it can read. Many forms want names in English capitals, so read the instruction beside the box first.' },
      ],
    },
    hi: {
      h1: 'कृतिदेव से यूनिकोड: फ़ॉर्म और वेबसाइट के लिए हिंदी कैसे बदलें और टाइप करें',
      title: 'कृतिदेव से यूनिकोड हिंदी में कैसे बदलें',
      description: 'कृतिदेव टेक्स्ट को यूनिकोड हिंदी में बदलें ताकि वह फ़ॉर्म, ईमेल और वेबसाइट पर चले। वापस कृतिदेव में बदलना और हिंदी टाइप करना भी, उदाहरण के साथ।',
      intro:
        'कृतिदेव वाले दस्तावेज़ से टेक्स्ट कॉपी करें, “कृतिदेव से यूनिकोड” टूल में पेस्ट करें और जो हिंदी बने उसे कॉपी कर लें। वह ऑनलाइन फ़ॉर्म, WhatsApp, ईमेल और वेबसाइट, सब जगह चलेगी। कुछ नया लिखना है तो “हिंदी टाइपिंग” टूल में शुरू से यूनिकोड में ही लिखें।',
      sections: [
        {
          h: 'पहले पहचानें कि आपका टेक्स्ट कौन सा है',
          p: [
            'एक लाइन कॉपी करके किसी सादे बॉक्स में पेस्ट करें, जैसे सर्च बार में। हिंदी वैसी ही दिखे तो वह यूनिकोड है, बदलने की ज़रूरत नहीं। “भारत सरकार” की जगह “Hkkjr ljdkj” दिखे तो वह कृतिदेव है।',
            'कृतिदेव असल में सिर्फ़ एक फ़ॉन्ट है। अंदर अंग्रेज़ी के अक्षर होते हैं, जिन्हें वह फ़ॉन्ट हिंदी की शक्ल देता है। फ़ॉर्म के पास वह फ़ॉन्ट नहीं होता, इसलिए सामने वाले को वही अंग्रेज़ी अक्षर दिखते हैं।',
          ],
          table: {
            head: ['कृतिदेव में', 'यूनिकोड में'],
            rows: [
              ['Hkkjr ljdkj', 'भारत सरकार'],
              ['izkFkhZ dk uke% jkgqy \'kekZ', 'प्रार्थी का नाम: राहुल शर्मा'],
              ['tkfr izek.k i=', 'जाति प्रमाण पत्र'],
              ['50% vad', '50% अंक'],
            ],
          },
        },
        {
          h: 'कृतिदेव से यूनिकोड में बदलें',
          steps: [
            'दस्तावेज़ खोलें, हिंदी टेक्स्ट सेलेक्ट करके कॉपी करें। टूल में फ़ाइल नहीं, कॉपी किया हुआ टेक्स्ट डाला जाता है।',
            'उसे पहले बॉक्स में पेस्ट करें। यूनिकोड हिंदी दूसरे बॉक्स में आ जाएगी।',
            'नाम, तारीख और नंबर असली कागज़ से मिला लें।',
            'नतीजा कॉपी करके फ़ॉर्म में डालें, या टेक्स्ट फ़ाइल डाउनलोड कर लें।',
          ],
          tool: { slug: 'krutidev-to-unicode', label: 'कृतिदेव से यूनिकोड में बदलें' },
        },
        {
          h: 'बदलने के बाद क्या जाँचें',
          list: [
            'अंग्रेज़ी शब्द। कॉपी किए टेक्स्ट में यह नहीं लिखा होता कि कौन सा शब्द किस फ़ॉन्ट में था। इसलिए Class बदलकर “ब्सेें” बन जाता है। सिर्फ़ हिंदी वाला हिस्सा बदलें और अंग्रेज़ी शब्द दोबारा लिख लें।',
            'कोलन और विसर्ग। कृतिदेव में दोनों % वाली कुंजी पर हैं। टूल शब्द के आख़िर में आए % को कोलन मानता है, पर अतः और पुनः जैसे आम शब्दों में विसर्ग रहने देता है। आपके टेक्स्ट में विसर्ग ज़्यादा हों तो यह विकल्प हटा दें।',
            'फ़ॉन्ट का वर्ज़न। टूल Kruti Dev 010 के हिसाब से बना है। 011, 016 और 020 आम तौर पर वैसे ही बदल जाते हैं। DevLys मिलता-जुलता है, पर कुछ कम आने वाले संयुक्त अक्षर अलग निकल सकते हैं।',
            'स्कैन किया पेज। वह तस्वीर है, उसमें कॉपी करने लायक टेक्स्ट होता ही नहीं।',
          ],
        },
        {
          h: 'अंग्रेज़ी अक्षरों से हिंदी टाइप करें',
          p: ['“हिंदी टाइपिंग” टूल में शब्द वैसे लिखें जैसे बोलते हैं, हिंदी साथ-साथ बनती जाती है। रोज़ के आम शब्द ढीली स्पेलिंग में भी समझ लिए जाते हैं। नामों में ध्यान रखें: लंबी मात्रा के लिए aa, ee, oo लिखें और ट, ड, ण, ष के लिए बड़े अक्षर T, D, N, Sh। सिर्फ़ शब्द का पहला अक्षर बड़ा हो तो टूल उसे आम कैपिटल मानता है, इसलिए Thaakur से “थाकुर” बनता है। “ठाकुर” के लिए ThAkur लिखें।'],
          table: {
            head: ['आप लिखें', 'यह बनेगा'],
            rows: [
              ['mera naam suneetaa hai.', 'मेरा नाम सुनीता है।'],
              ['praarthanaa patra', 'प्रार्थना पत्र'],
              ['mool nivaas pramaaN patra', 'मूल निवास प्रमाण पत्र'],
              ['paTanaa', 'पटना'],
              ['main {Class 12} mein hoon.', 'मैं Class 12 में हूँ।'],
            ],
          },
          tool: { slug: 'hindi-typing', label: 'हिंदी टाइपिंग खोलें' },
        },
        {
          h: 'शब्द का आख़िरी हिस्सा कट जाए तो',
          p: [
            'Sunita लिखने पर “सुनित” बनता है, क्योंकि आख़िरी a छोटा अ मान लिया जाता है। suneetaa लिखें। ऐसे ही shiksha से “शिक्ष” और shikshaa से “शिक्षा” बनता है। शब्द अधूरा लगे तो आख़िरी स्वर दोहरा दें।',
            'जो शब्द अंग्रेज़ी में ही रखना हो उसे {} में लिखें, जैसे ऊपर {Class 12}। InScript कीबोर्ड पहले से आता है तो “Hindi Keyboard (InScript)” टूल लें। वह टूल अभी अंग्रेज़ी में है।',
          ],
        },
        {
          h: 'प्रिंटर या दफ़्तर के लिए वापस कृतिदेव में',
          steps: [
            '“यूनिकोड से कृतिदेव” टूल में अपनी हिंदी पेस्ट करें।',
            '“वापस बदलकर जाँच” देखें। “बिल्कुल वही” का मतलब है कि टेक्स्ट वापस बदलने पर हूबहू वही हिंदी मिलती है। “लगभग वही” दिखे तो एक बार पढ़कर मिला लें।',
            'नतीजा Word, PageMaker या CorelDRAW में पेस्ट करें। शुरू में वह अंग्रेज़ी के बेतरतीब अक्षरों जैसा दिखेगा।',
            'उसे सेलेक्ट करके Kruti Dev 010 फ़ॉन्ट लगाएँ। यह फ़ॉन्ट उस कंप्यूटर में होना चाहिए।',
            'अंग्रेज़ी शब्दों पर Arial जैसा अंग्रेज़ी फ़ॉन्ट लगा दें।',
          ],
          tool: { slug: 'unicode-to-krutidev', label: 'यूनिकोड से कृतिदेव में बदलें' },
        },
      ],
      faq: [
        { q: 'क्या मंगल फ़ॉन्ट और यूनिकोड एक ही चीज़ है?', a: 'मंगल एक फ़ॉन्ट है जो यूनिकोड हिंदी दिखाता है। मंगल में लिखा टेक्स्ट यूनिकोड ही होता है, इसलिए फ़ॉर्म और वेबसाइट के लिए उसे बदलना नहीं पड़ता।' },
        { q: 'क्या Word की फ़ाइल सीधे डाल सकते हैं?', a: 'नहीं। फ़ाइल खोलकर टेक्स्ट कॉपी करें और पेस्ट करें। बोल्ड, टेबल और बाकी सजावट साथ नहीं आती।' },
        { q: 'ऑनलाइन फ़ॉर्म में कौन सी हिंदी डालें?', a: 'यूनिकोड। फ़ॉर्म हिंदी लेता है तो यही पढ़ पाएगा। कई फ़ॉर्म में नाम अंग्रेज़ी के बड़े अक्षरों में माँगा जाता है, इसलिए पहले बॉक्स के पास लिखा निर्देश पढ़ लें।' },
      ],
    },
  },
} satisfies Guide;
