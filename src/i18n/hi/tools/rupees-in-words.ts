import type { ToolText } from '../../types';

export default {
  name: 'रुपये शब्दों में',
  description: 'चेक और इनवॉइस के लिए रकम को “Rupees … Only” वाले शब्दों में बदलें, पैसे के साथ और हिंदी में भी।',
  steps: [
    'रकम अंकों में डालें, पैसे भी डाल सकते हैं (जैसे 125000.50)।',
    'लिखने का तरीका और छोटे-बड़े अक्षर चुनें।',
    'अंग्रेज़ी या हिंदी में लिखी रकम कॉपी करें, या चेक का प्रीव्यू देखकर लिख लें।',
  ],
  about:
    'चेक भरते समय या बिल बनाते समय रकम शब्दों में लिखनी पड़ती है, और इसमें ग़लती की गुंजाइश रहती है। यहाँ रकम अंकों में डालिए और वह लाख-करोड़ वाले भारतीय तरीके से अंग्रेज़ी और हिंदी, दोनों में शब्दों में मिल जाएगी। साथ में अंकों वाली रकम और चेक का प्रीव्यू भी दिखता है।',
  faq: [
    {
      q: 'क्या मेरी डाली हुई रकम कहीं भेजी जाती है?',
      a: 'नहीं। रकम आपके ब्राउज़र में ही शब्दों में बदलती है और आपके डिवाइस से बाहर नहीं जाती।',
    },
  ],
  keywords: ['रकम शब्दों में', 'रुपये शब्दों में', 'amount in words hindi', 'cheque me amount kaise likhe', 'rupees in words', 'number ko words me badle', 'चेक पर रकम कैसे लिखें', 'ank ko shabdon me', 'lakh crore in words', 'rakam shabdo me'],
  ui: {
    'Amount (₹)': 'रकम (₹)',
    'Rupees … Only (cheque)': 'Rupees … Only (चेक के लिए)',
    'Letter case': 'छोटे-बड़े अक्षर',
    'Title Case': 'Title Case (हर शब्द का पहला अक्षर बड़ा)',
    UPPERCASE: 'UPPERCASE (सब बड़े अक्षर)',
    'Sentence case': 'Sentence case (सिर्फ़ पहला अक्षर बड़ा)',
    'End with "Only"': 'आख़िर में “Only” लगाएँ',
    'Hyphens (Twenty-Five)': 'हाइफ़न लगाएँ (Twenty-Five)',
    'Arab / Kharab': 'अरब / खरब में लिखें',
    'In words (English)': 'अंग्रेज़ी शब्दों में',
    'शब्दों में (Hindi)': 'हिंदी शब्दों में',
    'In figures': 'अंकों में',
    'Cheque preview': 'चेक का प्रीव्यू',
    'Tip: write the words right after "Rupees" without gaps, end with "Only", and draw a line through any empty space so nothing can be added.':
      'सलाह: “Rupees” के ठीक बाद बिना जगह छोड़े रकम लिखें, आख़िर में “Only” लिखें, और खाली जगह पर लाइन खींच दें ताकि कोई कुछ जोड़ न सके।',
    'Enter an amount like #': '# जैसी रकम डालें',
    'Enter a positive amount.': 'शून्य से ऊपर की रकम डालें।',
    'That amount is too large.': 'यह रकम बहुत बड़ी है।',
  },
} satisfies ToolText;
