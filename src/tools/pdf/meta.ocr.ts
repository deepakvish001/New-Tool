import { defineTools } from '../define';

export default defineTools('pdf', [
  {
    slug: 'pdf-ocr', downloads: true,
    name: 'Scanned PDF to Text',
    title: 'Scanned PDF to Text, Hindi and English OCR',
    description: 'Read the letters of a scanned PDF or photo in Hindi, English and other Indian languages. Get a searchable PDF and the text.',
    icon: 'scan-text',
    accepts: ['pdf', 'image'],
    also: ['ai'],
    isNew: true,
    keywords: [
      'ocr pdf', 'pdf ocr', 'searchable pdf', 'scan to text', 'scanned pdf to word', 'hindi pdf ocr', 'extract text from scanned pdf', 'image pdf to text',
      'scan pdf se text nikalna', 'scan kiya hua pdf copy karna', 'pdf ko text me badalna', 'hindi pdf se text', 'photo wala pdf padhna', 'marathi pdf ocr', 'gujarati pdf ocr', 'kruti dev pdf copy',
      'स्कैन पीडीएफ से टेक्स्ट', 'पीडीएफ ओसीआर', 'हिंदी पीडीएफ से टेक्स्ट',
    ],
    steps: [
      'Drop a scanned PDF, or one or more photos of pages.',
      'Choose the language of the pages. Leave the English box on when both are mixed.',
      'Press "Read the pages". You can stop at any time and keep what is done.',
      'Check the text, then download the searchable PDF, a .txt or a Word file.',
    ],
    about:
      'A scan is a picture, so you can not search it or copy from it. This tool reads the letters on your own device and writes them invisibly over the pages. The PDF looks exactly as before, but now you can find a word and copy a line. It works in English, Hindi, Marathi, Bengali, Tamil, Telugu, Gujarati, Kannada, Malayalam, Punjabi, Odia, Assamese, Urdu and more. Printed text works well. Handwriting is mostly not recognized, and tables come out as lines of text without cells.',
    faq: [
      { q: 'Is my document uploaded?', a: 'No. The pages are read in your browser. Only the reading engine and the data of the language are downloaded, about 3 to 10 MB the first time, and your browser keeps them.' },
      { q: 'How long does it take?', a: 'A page takes a few seconds on a computer and up to half a minute on a cheap phone. Two languages at once take longer. For a long file, read a few pages first, and keep the tab open.' },
      { q: 'How good is the result?', a: 'Clean printed pages come out with few mistakes. Faint, blurred or low quality scans have more. Always check names, amounts, dates and roll numbers against the page.' },
      { q: 'Copying from my Hindi PDF gives random letters. Does this help?', a: 'Often, yes. Old fonts such as Kruti Dev store other letters than you see. Turn on "Also read pages that already have text", and the tool reads what is on the page. The old letters stay in the PDF next to the new ones, so take the .txt or Word file for clean text.' },
    ],
  },
]);
