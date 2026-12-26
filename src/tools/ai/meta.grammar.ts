import { defineTools } from '../define';

export default defineTools('ai', [
  {
    slug: 'grammar-checker',
    name: 'Grammar Checker',
    title: 'Grammar checker free: English spelling and style',
    description: 'Check English grammar, spelling and style in emails, resumes and essays, with reasons and one-tap fixes. Your text stays on your device.',
    icon: 'spell-check',
    accepts: ['text'],
    also: ['text', 'education'],
    isNew: true,
    downloads: true,
    keywords: [
      'grammar check', 'spell check', 'spelling checker', 'english checker', 'proofread', 'sentence correction', 'grammar corrector', 'check my english', 'email checker', 'resume grammar check', 'indian english',
      'grammar check karna', 'english sahi karna', 'sentence sahi hai ya nahi', 'spelling check karna', 'angrezi sudhare', 'अंग्रेजी ग्रामर चेक', 'स्पेलिंग चेक', 'वाक्य सुधारें',
    ],
    steps: [
      'Paste your text and press "Check the text". The first check loads about 8 MB, later ones start at once.',
      'Tap a coloured mark, or go through the cards. Each card gives the reason and the corrected words.',
      'Tap a correction to put it in, fix all of one kind together, or ignore it. Names go into your own word list.',
      'Read the text once more, then copy it.',
    ],
    about:
      'The checking is done by Harper, an open source grammar checker with several hundred rules and a large word list, with a few extra rules for mistakes that are frequent in India, such as "one of my friend". It is not a chatbot: it runs as a small program in your browser and sends the text nowhere. You can choose Indian, British, American, Australian or Canadian spelling. More than 2,500 Indian words, names and places such as lakh, crore, Aadhaar, paneer, Diwali and Lucknow are added, so they are not marked. A second list points out about 40 phrases that are normal in India but unusual elsewhere, such as "do the needful" and "prepone", and it can be switched off. A text of 5,000 words takes from under a second to a few seconds, depending on the number of mistakes and the device.',
    faq: [
      { q: 'Is this grammar checker really free and private?', a: 'Yes. It needs no account and has no word limit per day. The checker is loaded into your browser, about 8 MB the first time, and your text is neither uploaded nor saved.' },
      { q: 'Can it check Hindi or Hinglish?', a: 'No, only English. For text in another language it shows a warning, and most words would be marked as wrong. Some Hindi words that are usual in Indian English, such as puja or yojana, are known.' },
      { q: 'Does it find every mistake?', a: 'No. It works with rules, so it finds wrong spelling, doubled words, "he go", "a apple" and many mixed-up words. It misses mistakes that only the meaning shows, and sometimes marks a correct sentence. For an important letter ask a person to read it too.' },
      { q: 'Is "do the needful" or "prepone" wrong?', a: 'No, not in India, where everyone understands them. Readers in other countries may find them old-fashioned or not know them at all. In a letter abroad write "please take care of this" and "move the meeting forward".' },
      { q: 'How do I stop it from marking a name?', a: 'Tap "Add to my words" on the card. The word is then never marked again in this browser. Under "My words" you can save the list as a file and load it on another device.' },
    ],
  },
]);
