import type { ToolText } from '../../types';

/**
 * "3 files will be created: 1-2 | 3-4 | 5" for every shape the modes make: any mix up to 4 files,
 * then page ranges followed by single pages. The tool lists the first 12 files only.
 */
function madeFiles() {
  const out: Record<string, string> = {};
  const add = (parts: string[], more = '') => {
    const list = parts.join(' | ') + more;
    if (parts.length === 1) out[`# file will be created: ${list}`] = `# फ़ाइल बनेगी: ${list}`;
    else out[`# files will be created: ${list}`] = `# फ़ाइलें बनेंगी: ${list}`;
  };
  for (let n = 1; n <= 12; n++) {
    if (n <= 4) for (let mask = 0; mask < 2 ** n; mask++) add(Array.from({ length: n }, (_, i) => (mask & (1 << i) ? '#-#' : '#')));
    else for (let ranges = 0; ranges <= n; ranges++) add(Array.from({ length: n }, (_, i) => (i < ranges ? '#-#' : '#')));
  }
  for (let ranges = 0; ranges <= 12; ranges++) add(Array.from({ length: 12 }, (_, i) => (i < ranges ? '#-#' : '#')), ' …');
  return out;
}

export default {
  name: 'PDF को हिस्सों में बाँटें',
  description: 'एक PDF को कई फ़ाइलों में बाँटें: अपनी पसंद के पेज, हर पेज अलग, हर N पेज पर या बराबर हिस्से।',
  steps: [
    'अपनी PDF यहाँ डालें या क्लिक करके चुनें।',
    'चुनें कि PDF कैसे बाँटनी है: अपने हिसाब से पेज, हर पेज अलग, हर N पेज पर, बराबर हिस्से या क्लिक करके।',
    'प्रीव्यू में देख लें कि नई फ़ाइल कहाँ से शुरू हो रही है।',
    '"PDF बाँटें" दबाएँ और फ़ाइलें अलग-अलग या एक ZIP में डाउनलोड करें।',
  ],
  about:
    'यह टूल एक बड़ी PDF को छोटी-छोटी PDF फ़ाइलों में बाँट देता है। आप खुद पेज लिख सकते हैं (जैसे 1-3, 4-10), हर पेज की या हर N पेज की अलग फ़ाइल बना सकते हैं, या पूरी PDF को बराबर हिस्सों में बाँट सकते हैं। प्रीव्यू में साफ़ दिखता है कि हर नई फ़ाइल कहाँ से शुरू होगी, और सारी फ़ाइलें एक साथ ZIP में डाउनलोड हो जाती हैं।',
  faq: [
    {
      q: 'क्या बाँटने से PDF की क्वालिटी कम होगी?',
      a: 'नहीं। पेज जैसे हैं वैसे ही कॉपी होते हैं, दोबारा नहीं बनाए जाते। इसलिए टेक्स्ट, फ़ोटो और ग्राफ़िक्स की क्वालिटी पहले जैसी ही रहती है।',
    },
    {
      q: 'क्या मेरी फ़ाइलें कहीं अपलोड होती हैं?',
      a: 'नहीं। PDF पर सारा काम आपके ही डिवाइस पर, ब्राउज़र के अंदर होता है। किसी सर्वर पर कुछ नहीं जाता, इसलिए आपके ज़रूरी कागज़ात आपके पास ही रहते हैं।',
    },
  ],
  keywords: [
    'PDF बाँटना',
    'PDF के पेज अलग करना',
    'PDF काटना',
    'PDF स्प्लिट',
    'pdf ke page alag karna',
    'pdf split kaise kare',
    'pdf ko tukdo me karna',
    'pdf cut karna',
    'pdf se page nikalna',
  ],
  ui: {
    'Drop a PDF to split or click to choose': 'जिस PDF को बाँटना है, उसे यहाँ डालें या क्लिक करके चुनें',
    'Change file': 'फ़ाइल बदलें',
    'How to split': 'कैसे बाँटना है',
    'Custom ranges': 'अपने हिसाब से',
    'Every page': 'हर पेज अलग',
    'Every N pages': 'हर N पेज पर',
    'Equal parts': 'बराबर हिस्से',
    'Click to split': 'क्लिक करके',
    'Ranges (one file per range)': 'किस फ़ाइल में कौन से पेज (हर हिस्से की एक फ़ाइल)',
    'Page ranges': 'कौन से पेज',
    'e.g. #-#, #-#, #-last': 'जैसे #-#, #-#, #-last',
    'Separate files with commas. Pages can repeat or be left out.': 'हर फ़ाइल के पेज कॉमा लगाकर अलग लिखें। कोई पेज दो बार ले सकते हैं या छोड़ भी सकते हैं।',
    'Pages per file': 'हर फ़ाइल में कितने पेज',
    'Number of files': 'कितनी फ़ाइलें बनानी हैं',
    'Click a page to split after it. Click again to remove the split.': 'जिस पेज के बाद बाँटना है, उस पर क्लिक करें। हटाने के लिए दोबारा क्लिक करें।',
    'Creates # file, one for each page.': '# फ़ाइल बनेगी, हर पेज की एक।',
    'Creates # files, one for each page.': '# फ़ाइलें बनेंगी, हर पेज की एक।',
    'File names': 'फ़ाइलों के नाम',
    'Use {name} for the original name, {n} for the part number and {pages} for the page range.': '{name} की जगह असली फ़ाइल का नाम, {n} की जगह हिस्से का नंबर और {pages} की जगह पेज नंबर आएँगे।',
    'not included': 'शामिल नहीं',
    'file #': 'फ़ाइल #',
    'Page #': 'पेज #',
    Pages: 'पेज',
    'Thumbnail size': 'पेज कितने बड़े दिखें',
    'Preview failed': 'प्रीव्यू नहीं दिख सका',
    'Split PDF': 'PDF बाँटें',
    'Splitting…': 'बाँटी जा रही है…',
    '# page · # KB': '# पेज · # KB',
    '# pages · # KB': '# पेज · # KB',
    '# page · # MB': '# पेज · # MB',
    '# pages · # MB': '# पेज · # MB',
    ...madeFiles(),
    'Enter how many pages each file should have.': 'लिखें कि हर फ़ाइल में कितने पेज होने चाहिए।',
    'Enter the number of files.': 'लिखें कि कितनी फ़ाइलें बनानी हैं।',
    'The PDF has only # page, so it can be split into at most # files.': 'इस PDF में सिर्फ़ # पेज है, इसलिए ज़्यादा से ज़्यादा # फ़ाइल बन सकती है।',
    'The PDF has only # pages, so it can be split into at most # files.': 'इस PDF में सिर्फ़ # पेज हैं, इसलिए ज़्यादा से ज़्यादा # फ़ाइलें बन सकती हैं।',
    'Enter at least one range, for example #-#, #-#.': 'कम से कम एक हिस्से के पेज लिखें, जैसे #-#, #-#।',
    'Page # in "#" is out of range (the PDF has # page).': 'पेज # ("#" में लिखा) इस PDF में नहीं है (इसमें # ही पेज है)।',
    'Page # in "#" is out of range (the PDF has # pages).': 'पेज # ("#" में लिखा) इस PDF में नहीं है (इसमें # पेज हैं)।',
    'Page # in "#-#" is out of range (the PDF has # page).': 'पेज # ("#-#" में लिखा) इस PDF में नहीं है (इसमें # ही पेज है)।',
    'Page # in "#-#" is out of range (the PDF has # pages).': 'पेज # ("#-#" में लिखा) इस PDF में नहीं है (इसमें # पेज हैं)।',
    'Page # in "#-last" is out of range (the PDF has # pages).': 'पेज # ("#-last" में लिखा) इस PDF में नहीं है (इसमें # पेज हैं)।',
    'Page # in "#-last" is out of range (the PDF has # page).': 'पेज # ("#-last" में लिखा) इस PDF में नहीं है (इसमें # ही पेज है)।',
    'Page # in "#-" is out of range (the PDF has # page).': 'पेज # ("#-" में लिखा) इस PDF में नहीं है (इसमें # ही पेज है)।',
    'Page # in "#-" is out of range (the PDF has # pages).': 'पेज # ("#-" में लिखा) इस PDF में नहीं है (इसमें # पेज हैं)।',
    'Page # in "-#" is out of range (the PDF has # page).': 'पेज # ("-#" में लिखा) इस PDF में नहीं है (इसमें # ही पेज है)।',
    'Page # in "-#" is out of range (the PDF has # pages).': 'पेज # ("-#" में लिखा) इस PDF में नहीं है (इसमें # पेज हैं)।',
    'Page # in "last-#" is out of range (the PDF has # page).': 'पेज # ("last-#" में लिखा) इस PDF में नहीं है (इसमें # ही पेज है)।',
    'Page # in "last-#" is out of range (the PDF has # pages).': 'पेज # ("last-#" में लिखा) इस PDF में नहीं है (इसमें # पेज हैं)।',
    '"l" is not a page number.': '"l" कोई पेज नंबर नहीं है।',
    '"la" is not a page number.': '"la" कोई पेज नंबर नहीं है।',
    '"las" is not a page number.': '"las" कोई पेज नंबर नहीं है।',
    'Split into # file.': 'PDF बँट गई, # फ़ाइल बनी।',
    'Split into # files.': 'PDF बँट गई, # फ़ाइलें बनीं।',
    'Total size': 'कुल साइज़',
    'Your file is ready': 'आपकी फ़ाइल तैयार है',
    '# files ready': '# फ़ाइलें तैयार हैं',
    'Download all (#) as ZIP': 'सभी (#) ZIP में डाउनलोड करें',
    'Working…': 'काम चल रहा है…',
    'Password required': 'पासवर्ड चाहिए',
    Password: 'पासवर्ड',
    'Show password': 'पासवर्ड दिखाएँ',
    Cancel: 'रद्द करें',
    Open: 'खोलें',
    'That password is not correct. Try again.': 'यह पासवर्ड सही नहीं है। फिर से कोशिश करें।',
    'The password is incorrect.': 'पासवर्ड गलत है।',
    'This PDF is password protected.': 'इस PDF में पासवर्ड लगा है।',
    'This file is not a valid PDF or it is damaged.': 'यह फ़ाइल सही PDF नहीं है या ख़राब हो गई है।',
    'Could not read this PDF.': 'यह PDF पढ़ी नहीं जा सकी।',
    'That file type is not supported here': 'इस तरह की फ़ाइल यहाँ नहीं चलती',
  },
} satisfies ToolText;
