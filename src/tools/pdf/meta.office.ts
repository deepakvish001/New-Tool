import { defineTools } from '../define';

export default defineTools('pdf', [
  {
    slug: 'pdf-to-word',
    name: 'PDF to Word',
    title: 'PDF to Word, Editable DOCX for English and Hindi',
    description: 'Turn a PDF into a Word file you can edit. Headings, lists, tables, pictures and Hindi text are kept. Nothing is uploaded.',
    icon: 'file-type',
    accepts: ['pdf'],
    also: ['documents'],
    isNew: true,
    popular: true,
    keywords: [
      'pdf to docx', 'pdf to word converter', 'convert pdf to word', 'pdf to doc', 'pdf to editable word', 'edit pdf in word', 'hindi pdf to word', 'pdf word converter free', 'locked pdf to word', 'ilovepdf pdf to word',
      'pdf ko word me kaise badle', 'pdf se word', 'pdf ko word me convert karna', 'pdf ko word file banana', 'pdf to word kaise kare', 'pdf ko edit kaise kare',
      'पीडीएफ को वर्ड में बदलें', 'पीडीएफ से वर्ड', 'पीडीएफ टू वर्ड',
    ],
    steps: [
      'Drop a PDF. If it is locked, type its password.',
      'Keep "Editable text" to change the words, or choose "Looks the same" for one picture per page.',
      'Press "Convert to Word". For a long file you can give a page range first.',
      'Look at the result, then download the .docx file.',
    ],
    about:
      'This tool reads the text of a PDF and builds a real Word file from it. Lines that only wrap are joined into paragraphs, headings and lists become Word headings and lists, and tables become Word tables. Text in two columns comes out in the right order. Bold, italic, sizes, colours, links and pictures stay, and page numbers move to the header or footer. Charts and drawings are kept as pictures. A very artistic layout will not match line for line, so look through the file before you send it.',
    faq: [
      { q: 'Is my PDF uploaded?', a: 'No. The whole conversion runs in your browser, so the file and its password never leave your device.' },
      { q: 'My PDF is a scan. Can I edit the text?', a: 'Not with this tool alone. A scan is a photo without text, so its pages go into the Word file as pictures. Read the text first with the tool Scanned PDF to Text.' },
      { q: 'Does it work for Hindi?', a: 'Yes, when the PDF holds Unicode Hindi, as files from Word, Google Docs and Chrome do. Old fonts such as Kruti Dev store Latin letters. The tool tells you, and Kruti Dev to Unicode turns them into Hindi.' },
      { q: 'Why does the page look a little different in Word?', a: 'A PDF fixes every letter on the page, while Word flows the text again with the fonts on your device. If the look matters more than editing, choose "Looks the same".' },
    ],
  },
  {
    slug: 'pdf-to-excel',
    name: 'PDF to Excel',
    title: 'PDF to Excel, Bank Statement and Table to XLSX or CSV',
    description: 'Find the tables in a PDF, correct them and save them as Excel or CSV. Works for bank statements without lines too.',
    icon: 'file-spreadsheet',
    accepts: ['pdf'],
    also: ['data'],
    isNew: true,
    popular: true,
    keywords: [
      'pdf to xlsx', 'pdf to excel converter', 'pdf to csv', 'bank statement to excel', 'bank statement pdf to csv', 'extract table from pdf', 'pdf table to excel', 'pdf to spreadsheet', 'pdf to google sheets', 'sbi statement to excel', 'hdfc statement to excel',
      'pdf ko excel me kaise badle', 'pdf se excel', 'bank statement ko excel me badalna', 'pdf ki table excel me', 'pdf to excel kaise kare',
      'पीडीएफ को एक्सेल में बदलें', 'पीडीएफ से एक्सेल', 'बैंक स्टेटमेंट एक्सेल में',
    ],
    steps: [
      'Drop a PDF with tables. If it is locked, type its password.',
      'Check the tables that were found. Tap a cell to correct it, or leave a table out.',
      'Choose one sheet for each table or for each page.',
      'Download the Excel file, or CSV.',
    ],
    about:
      'The tool looks for tables in two ways. Where a table has lines, it follows the lines. Where it has none, as in many bank statements, it follows the gaps between the columns. A table that runs over several pages becomes one table, and the title row that comes again on each page is taken out. Amounts such as 1,50,000.00 become real numbers that you can add up. Account numbers, dates and numbers with leading zeros stay as they are written.',
    faq: [
      { q: 'Is my bank statement uploaded?', a: 'No. The PDF is read in your browser. The file, its password and the tables stay on your device.' },
      { q: 'What happens to Dr and Cr?', a: 'An amount marked Dr is saved as a minus number, so that a balance column adds up. The cell still shows Dr or Cr as in the PDF. Turn off "Save amounts as numbers" to keep everything as plain text.' },
      { q: 'A column is split or joined in the wrong way. What can I do?', a: 'Tap a cell in that column and press "Join with next column", or correct the cells by hand. Tables whose columns nearly touch are the hardest to read.' },
      { q: 'Why was no table found?', a: 'The page may be a scan, which has no text, or the content may not stand in columns. The tool says when a page is a scan. Always compare the totals with the PDF before you use the numbers.' },
    ],
  },
]);
