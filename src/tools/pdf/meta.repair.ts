import { defineTools } from '../define';

export default defineTools('pdf', [
  {
    slug: 'pdf-repair', isNew: true, featured: true, popular: true, also: ['files'], accepts: ['pdf', 'any'],
    name: 'PDF Repair', icon: 'bandage',
    title: 'Repair PDF Online: Fix a Damaged PDF File',
    description: 'Open a damaged PDF again: the tool finds the fault, rebuilds the file and shows page by page what was saved and what is lost.',
    keywords: [
      'repair pdf', 'pdf repair', 'fix pdf', 'fix corrupted pdf', 'corrupted pdf repair', 'damaged pdf', 'recover pdf', 'pdf recovery', 'pdf not opening', 'pdf file not opening', 'failed to load pdf document', 'cannot open pdf', 'pdf error', 'broken pdf', 'invalid pdf', 'file is damaged and could not be repaired', 'xref error', 'qpdf online', 'incomplete pdf download',
      'pdf nahi khul raha', 'pdf file kharab hai', 'kharab pdf kaise thik kare', 'pdf open nahi ho raha', 'corrupt pdf kaise thik kare',
      'पीडीएफ नहीं खुल रही', 'खराब पीडीएफ ठीक करें', 'PDF रिपेयर', 'करप्ट पीडीएफ', 'पीडीएफ फ़ाइल खराब है',
    ],
    steps: [
      'Choose the PDF that does not open.',
      'Wait while the file is checked and rebuilt.',
      'Read what was wrong and compare the pages before and after.',
      'Download the result and keep the old file until you have looked through it.',
    ],
    about: 'A PDF ends with a table (xref) that says at which byte every part begins. If the file is cut off, or a program adds or changes bytes, this table no longer fits and many readers refuse the whole file. This tool tries three ways, one after the other: qpdf builds the file and its table again; if pages are still missing, the file is read part by part and all pages that are found are put together; as the last way, every page that can still be drawn becomes a picture. After that all pages are drawn and compared with the original. Content that is no longer in the file can not be brought back: after a download that stopped at half, the second half is gone. An empty file, a file of zeros or a web page saved as .pdf holds nothing to repair, and the tool says so. Files with a password can be repaired if you know it.',
    faq: [
      { q: 'How do I repair a PDF that does not open?', a: 'Choose it here and wait a few seconds. The tool rebuilds the file, tells you how many pages were saved and lets you compare them before you download. It all happens on your device.' },
      { q: 'Can every damaged PDF be repaired?', a: 'No. Only what is still in the file can be saved. A broken table, a missing end or extra bytes at the front are easy. If half of the file is missing, the pages in that half are gone. The tool never calls a file repaired when pages are missing.' },
      { q: 'Why does it say that my PDF is a web page?', a: 'Because the website sent you a page instead of the document, for example a sign-in page or an error message, and your browser saved it as .pdf. Sign in on the website again and download the PDF once more.' },
      { q: 'Why does my PDF show "Failed to load PDF document"?', a: 'Chrome shows this message when the file is cut off, empty or not a PDF at all. Check the size first: a file of 0 KB or 1 KB is not the document. If the size looks right, try the repair.' },
      { q: 'Is it safe for bank statements and ID papers?', a: 'Yes. The file is read and repaired inside your browser and is not uploaded. The original on your device stays unchanged.' },
    ],
  },
]);
