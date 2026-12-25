import type { ToolText } from '../../types';

export default {
  name: 'PDF का पासवर्ड हटाएँ',
  description: 'जिस PDF का पासवर्ड आपको पता है, उससे पासवर्ड और रोक हटाएँ और बिना पासवर्ड वाली कॉपी सेव करें।',
  steps: [
    'पासवर्ड वाली PDF यहाँ डालें या क्लिक करके चुनें।',
    '"पासवर्ड हटाएँ" दबाएँ। फ़ाइल खोलने के लिए पासवर्ड चाहिए, तो टूल आपसे पूछेगा।',
    'नई फ़ाइल डाउनलोड करें। यह बिना पासवर्ड के खुलेगी।',
  ],
  about:
    'बैंक स्टेटमेंट, बिल या सैलरी स्लिप जैसी PDF खोलने के लिए बार-बार पासवर्ड डालना पड़ता है? अगर पासवर्ड आपको पता है, तो यहाँ उसे एक बार डालकर बिना पासवर्ड वाली कॉपी बना लें। जिन फ़ाइलों में सिर्फ़ प्रिंट या कॉपी करने पर रोक है, उनकी रोक भी यहाँ हट जाती है। पासवर्ड सिर्फ़ उन्हीं फ़ाइलों से हटाएँ जो आपकी हैं या जिन्हें खोलने की आपको इजाज़त है।',
  faq: [
    {
      q: 'क्या यह बिना पासवर्ड जाने PDF खोल सकता है?',
      a: 'नहीं। फ़ाइल खोलने के लिए पासवर्ड लगता है, तो वह आपको पता होना चाहिए। जिन फ़ाइलों में सिर्फ़ प्रिंट या कॉपी पर रोक है (खोलने का पासवर्ड नहीं), वे सीधे अनलॉक हो जाती हैं।',
    },
    {
      q: 'क्या मेरी PDF या पासवर्ड कहीं भेजा जाता है?',
      a: 'नहीं। सारा काम आपके ब्राउज़र में होता है। फ़ाइल और पासवर्ड आपके डिवाइस पर ही रहते हैं।',
    },
  ],
  keywords: [
    'PDF का पासवर्ड हटाना',
    'PDF अनलॉक करना',
    'PDF का लॉक हटाना',
    'pdf ka password kaise hataye',
    'pdf unlock karna',
    'pdf ka lock kholna',
    'bank statement pdf password hatana',
    'pdf password remove kaise kare',
  ],
  ui: {
    'Only remove protection from files you own or are allowed to unlock. You will be asked for the password if the file needs one to open.':
      'पासवर्ड सिर्फ़ उन्हीं फ़ाइलों से हटाएँ जो आपकी हैं या जिन्हें अनलॉक करने की आपको इजाज़त है। फ़ाइल खोलने के लिए पासवर्ड चाहिए होगा, तो आपसे पूछा जाएगा।',
    'Drop a protected PDF here or click to choose': 'पासवर्ड वाली PDF यहाँ डालें या क्लिक करके चुनें',
    'Unlock PDF': 'पासवर्ड हटाएँ',
    'Opening…': 'खुल रही है…',
    'Removing protection…': 'पासवर्ड और रोक हट रहे हैं…',
    'Working…': 'काम चल रहा है…',
    'This PDF is not password protected, so there is nothing to unlock.': 'इस PDF में कोई पासवर्ड नहीं लगा है, इसलिए हटाने के लिए कुछ नहीं है।',
    'Password removed. The new file opens without a password and has no restrictions.': 'पासवर्ड हट गया। नई फ़ाइल बिना पासवर्ड के खुलेगी और उसमें कोई रोक नहीं है।',
    'Restrictions removed. The file had no open password; printing, copying and editing are now allowed.': 'रोक हट गई। इस फ़ाइल को खोलने का कोई पासवर्ड नहीं था। अब आप इसे प्रिंट, कॉपी और एडिट कर सकते हैं।',
    Pages: 'पेज',
    'Your file is ready': 'आपकी फ़ाइल तैयार है',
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
