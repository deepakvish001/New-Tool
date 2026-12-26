import { defineTools } from '../define';

export default defineTools('documents', [
  {
    slug: 'epub-to-pdf', isNew: true, featured: true, popular: true, also: ['pdf', 'education'], accepts: ['ebook'],
    name: 'EPUB to PDF', icon: 'book-open-text',
    title: 'EPUB to PDF Converter and Reader, Hindi Too',
    description: 'Turn an EPUB book into a PDF with contents, links and page numbers, in the page and letter size you like, or read the book right here.',
    keywords: [
      'epub to pdf', 'epub to pdf converter', 'convert epub to pdf', 'epub converter', 'epub reader', 'epub reader online', 'epub viewer', 'epub file opener', 'open epub file', 'ebook to pdf', 'ebook converter', 'ebook reader', 'epub to txt', 'epub to text', 'hindi epub', 'book to pdf', 'novel pdf', 'mobi to pdf', 'print epub',
      'epub ko pdf kaise banaye', 'epub file kaise khole', 'epub ko pdf me kaise badle', 'ebook ko pdf me badle', 'kitab ko pdf banaye',
      'ईपब को पीडीएफ', 'EPUB को PDF में बदलें', 'ईबुक को पीडीएफ', 'EPUB फ़ाइल कैसे खोलें', 'ई-बुक रीडर',
    ],
    steps: [
      'Choose an EPUB book from your phone or computer.',
      'Set page size, letter size and margins.',
      'Press "Make the PDF" and wait. A long book takes a minute or two.',
      'Look through the preview and download the PDF.',
    ],
    about: 'An EPUB has no fixed pages: the text flows into the size of the screen. This tool lays the book out on real pages of A5, A4, US Letter or phone size, with letters from 8 to 24 points. It reads EPUB 2 and EPUB 3, keeps headings, pictures, tables, lists and footnote links, and turns the table of contents into a contents page and PDF bookmarks. Text in Latin letters is written as real text in Times or Helvetica. Hindi, Tamil, Urdu and other scripts are drawn by the browser as sharp shapes with invisible text on top, because the standard fonts of a PDF do not have those letters. Fonts inside the book, sound, video, animations and formulas are not taken over. Books with copy protection (DRM) can not be converted.',
    faq: [
      { q: 'How do I convert EPUB to PDF for free?', a: 'Choose the EPUB file here, press "Make the PDF" and download it. The book is converted in your browser: it is not uploaded, there is no limit on the number of books and no sign-up.' },
      { q: 'Does it work with Hindi books?', a: 'Yes. Matras and joined letters come out right, because the browser draws them. In the PDF you can search the Hindi text in most apps, but copied text can lose a sign here and there.' },
      { q: 'Why does my book say it has DRM?', a: 'Because the shop has locked it. Books from Google Play, Kobo, Apple Books and others often open only in the app of the shop. This tool recognises the lock and stops; it does not remove it. Many publishers and free libraries offer books without DRM.' },
      { q: 'Can I convert Kindle books such as MOBI or AZW3?', a: 'No, only EPUB. The free computer program Calibre turns Kindle books without copy protection into EPUB, and that file works here.' },
      { q: 'Which page size is best?', a: 'A5 with 11 point letters looks like a printed book and is easy to read on a tablet. For a phone choose "Phone screen", so that you do not have to zoom. For printing choose A4, or print two A5 pages on one A4 sheet.' },
    ],
  },
]);
