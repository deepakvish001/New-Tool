import type { ToolText } from '../../types';

export default {
  name: 'Word से PDF बनाएँ',
  description: 'Word (.docx) फ़ाइल को अपने ब्राउज़र में ही PDF में बदलें। टेक्स्ट, हेडिंग, लिस्ट, टेबल और फ़ोटो बने रहते हैं।',
  steps: [
    'अपनी Word फ़ाइल (.docx) यहाँ डालें या क्लिक करके चुनें।',
    'पेज साइज़, मार्जिन और फ़ॉन्ट चुनें और प्रीव्यू देखें।',
    'PDF डाउनलोड करें। लेआउट पेचीदा है, तो "प्रिंट करें / PDF सेव करें" वाला बटन दबाएँ।',
  ],
  about:
    'रिज़्यूमे, एप्लिकेशन या असाइनमेंट की Word फ़ाइल को यहाँ PDF में बदलें, Word इंस्टॉल किए बिना। PDF में टेक्स्ट चुना और कॉपी किया जा सकता है। कॉलम, टेक्स्ट बॉक्स, हेडर-फ़ुटर और ख़ास फ़ॉन्ट वाले पेचीदा लेआउट हूबहू नहीं, सिर्फ़ मिलते-जुलते आते हैं, इसलिए भेजने से पहले PDF एक बार देख लें। "PDF डाउनलोड करें" से बनी PDF में हिंदी अक्षर और ₹ का निशान तस्वीर की तरह आते हैं: छपते साफ़ हैं, पर उन्हें खोजा या कॉपी नहीं किया जा सकता।',
  faq: [
    {
      q: 'क्या मेरी Word फ़ाइल कहीं अपलोड होती है?',
      a: 'नहीं। फ़ाइल आपके ब्राउज़र में ही PDF में बदलती है। किसी सर्वर पर कुछ नहीं जाता, फ़ाइल आपके डिवाइस पर ही रहती है।',
    },
  ],
  keywords: [
    'Word से PDF',
    'वर्ड को PDF में बदलना',
    'word se pdf',
    'word file ko pdf kaise banaye',
    'docx ko pdf me badalna',
    'resume ko pdf banana',
    'doc to pdf kaise kare',
    'word ka pdf',
  ],
  ui: {
    'Text, headings, lists, tables, links and images are converted. Complex Word layouts (columns, text boxes, headers and footers, exact fonts) are approximated.':
      'टेक्स्ट, हेडिंग, लिस्ट, टेबल, लिंक और फ़ोटो PDF में आ जाते हैं। Word के पेचीदा लेआउट (कॉलम, टेक्स्ट बॉक्स, हेडर-फ़ुटर, फ़ॉन्ट) हूबहू नहीं, सिर्फ़ मिलते-जुलते आते हैं।',
    'Page setup': 'पेज की सेटिंग',
    Legal: 'Legal',
    Margins: 'मार्जिन',
    'Font size': 'फ़ॉन्ट साइज़',
    Font: 'फ़ॉन्ट',
    'Sans-serif': 'सादा (Sans-serif)',
    Serif: 'सेरिफ़ (Serif)',
    Monospace: 'टाइपराइटर जैसा (Monospace)',
    'Page numbers': 'पेज नंबर',
    'Word document': 'Word फ़ाइल',
    'Drop a Word document (.docx)': 'Word फ़ाइल (.docx) यहाँ डालें',
    'Old .doc files are not supported: save them as .docx first': 'पुरानी .doc फ़ाइलें नहीं चलतीं, पहले उन्हें .docx में सेव करें',
    'Reading document…': 'फ़ाइल पढ़ी जा रही है…',
    '# element could not be converted exactly (for example unusual styles).': '# चीज़ हूबहू नहीं बदल सकी (जैसे कोई अलग तरह का स्टाइल)।',
    '# elements could not be converted exactly (for example unusual styles).': '# चीज़ें हूबहू नहीं बदल सकीं (जैसे अलग तरह के स्टाइल)।',
    'This file is not a valid .docx document.': 'यह सही .docx फ़ाइल नहीं है।',
    'Print / Save as PDF': 'प्रिंट करें / PDF सेव करें',
    "Uses your browser's print dialog: best for complex layouts and every language": 'ब्राउज़र की प्रिंट विंडो खोलता है: पेचीदा लेआउट और हर भाषा के लिए सबसे अच्छा',
    '"Download PDF" builds a clean document with selectable text. "Print / Save as PDF" opens your browser’s print dialog (choose "Save as PDF") and keeps the exact web layout and fonts.':
      '"PDF डाउनलोड करें" से साफ़-सुथरी PDF बनती है, जिसका टेक्स्ट चुना जा सकता है। "प्रिंट करें / PDF सेव करें" से ब्राउज़र की प्रिंट विंडो खुलती है (वहाँ "Save as PDF" चुनें) और प्रीव्यू जैसा ही लेआउट और फ़ॉन्ट रहता है। हिंदी टेक्स्ट को खोजना या कॉपी करना हो, तो यही दूसरा बटन लें।',
    'Creating PDF…': 'PDF बन रही है…',
    'Add some content first.': 'पहले कोई Word फ़ाइल डालें।',
    'Add some content first': 'पहले कोई Word फ़ाइल डालें',
    'There is no content to convert.': 'इस फ़ाइल में बदलने लायक कुछ नहीं मिला।',
    'PDF created with selectable text.': 'PDF बन गई, इसका टेक्स्ट चुना जा सकता है।',
    'PDF created with selectable text. Hindi and other joined scripts are placed as sharp pictures: they print well but cannot be searched or copied.':
      'PDF बन गई। हिंदी अक्षर तस्वीर की तरह रखे गए हैं: छपते साफ़ हैं, पर उन्हें खोजा या कॉपी नहीं किया जा सकता। बाकी टेक्स्ट चुना जा सकता है।',
    'Preview first page': 'पहला पेज देखें',
    '# page · # KB': '# पेज · # KB',
    '# pages · # KB': '# पेज · # KB',
    '# page · # MB': '# पेज · # MB',
    '# pages · # MB': '# पेज · # MB',
    'Your file is ready': 'आपकी फ़ाइल तैयार है',
    'That file type is not supported here': 'इस तरह की फ़ाइल यहाँ नहीं चलती',
  },
} satisfies ToolText;
