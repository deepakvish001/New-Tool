import type { SeoFile } from './types';

/** Extra page text for the PDF tools. Every line describes the tool as built: change it when the tool changes. */
export default {
  'pdf-organizer': { title: 'Organize PDF Pages: Move, Rotate, Delete' },
  'pdf-studio': {
    title: 'Edit and Organize a PDF in One Place',
    about:
      'PDF Studio is for a document that needs several fixes at once: turn a sideways page, delete a blank one, highlight a clause, sign the last page and number everything. The page strip on the side moves, rotates, deletes and adds blank pages. The toolbar holds text, images, signature, shapes, freehand, highlight and white-out. A text watermark and page numbers are switched on in the panel at the top and drawn when you export, so the numbers follow the final page order.',
    steps: [
      'Open one PDF. Its pages appear in a strip on the side and at full size in the middle.',
      'Fix the page order first: use the small buttons on each page in the strip to rotate, move, delete or add a blank page.',
      'Pick a tool from the toolbar and click or drag on the page to add text, a signature or a highlight.',
      'Tick Watermark or Page numbers under Applied on export if you want them, then press Export PDF.',
    ],
    faq: [
      { q: 'How is this different from the PDF Editor?', a: 'Both have the same page strip and most of the same drawing tools. The studio adds underline, strike-out and initials, plus a watermark and page numbers that are applied to every page on export.' },
      { q: 'Can I join two PDFs here?', a: 'No, it works on one file at a time. Join the files with Merge PDF or the Page Organizer first, then open the result here.' },
      { q: 'Can I change the words already printed in the PDF?', a: 'Not directly. Cover the old words with white-out and type the new ones on top.' },
    ],
  },
  'pdf-extract': {
    title: 'Extract Pages from PDF',
    about:
      'Keep only the pages someone asked for: two pages of a bank statement, one chapter of a book, the signed sheet of a contract. Type the pages, for example 1-3, 7, 10-last, or click the thumbnails. The result is either one new PDF or a separate PDF for every page, packed in a ZIP. Pages are copied without being redrawn, so text stays selectable and pictures keep their quality. Your original file is not changed.',
    faq: [
      { q: 'How do I save each page as its own PDF?', a: 'Select the pages, set Output to One PDF per page and press Extract pages. The files are named with their original page number.' },
      { q: 'Can the new PDF have the pages in a different order?', a: 'Extracted pages always follow the order of the original, even if you type 7, 2. Use Reorder Pages on the result to change it.' },
      { q: 'Are bookmarks copied too?', a: 'No. The title and author are carried over, but the outline of the original document is not.' },
    ],
  },
  'pdf-delete-pages': {
    title: 'Delete Pages from PDF',
    about:
      'Click the pages you do not want and they turn striped red. You can also type them, for example 2-4, 9, last, and the thumbnails follow what you type. The line under the button tells you how many pages will go and how many stay. The marked pages are taken out of the file, not just hidden, so the person you send it to cannot bring them back. At least one page has to remain.',
    faq: [
      { q: 'I marked the wrong page. How do I undo it?', a: 'Click the page again to unmark it, or press Clear marks to start over. Nothing is removed until you press Delete marked pages, and your original file is never changed.' },
      { q: 'Will the remaining pages lose quality?', a: 'No. They are kept as they are, without being redrawn or compressed.' },
      { q: 'Can it find empty pages for me?', a: 'Use Remove Pages by Range for that. It has a Detect blank pages button that marks them for you to check.' },
    ],
  },
  'pdf-reorder': {
    title: 'Rearrange PDF Pages',
    about:
      'Put scanned or merged pages into the right order by dragging their thumbnails. Select several pages first and they move together, which helps when a whole section is in the wrong place. Move to start and Move to end save a long drag in a big file, and Reverse turns the full order around. On a touch screen, press and hold a page until it lifts, then drag. On a keyboard, Ctrl with an arrow key moves the page in focus.',
    faq: [
      { q: 'How do I move the last page to the front?', a: 'Click the last page to select it and press Move to start. You do not have to drag it past the others.' },
      { q: 'Do bookmarks still work after reordering?', a: 'Bookmarks point to pages, not page numbers, and they are kept in the saved file. Custom page labels are removed because they would no longer match.' },
      { q: 'What if I mix everything up?', a: 'Press Reset to go back to the order the file had when you opened it.' },
    ],
  },
  'pdf-rotate': {
    about:
      'Fix pages that open sideways or upside down and save them that way, so they look right for everyone who opens the file. Use the button on a single thumbnail, or select pages and press Left, Right or 180°. With nothing selected, the buttons turn every page. Mixed scan? Select landscape picks all the wide pages in one click, so you can turn only those. Rotating changes a setting on the page and does not redraw it.',
    faq: [
      { q: 'My PDF viewer already has a rotate button. Why use this?', a: 'In many viewers that button only changes what you see. Here the rotation is written into the file, so it is still there the next time the PDF is opened or printed.' },
      { q: 'Can I straighten a page that is only slightly tilted?', a: 'No. Pages turn in steps of 90 degrees. A scan that is off by a few degrees has to be scanned again or straightened as a picture.' },
      { q: 'How do I rotate just one page?', a: 'Press the rotate button on that page’s thumbnail, then Save rotated PDF.' },
    ],
  },
  'pdf-duplicate': {
    title: 'Duplicate Pages in a PDF',
    about:
      'Repeat a page inside the same file: a blank answer sheet for every student, a label page to print ten times, or a cover used again at the back. Select the pages, choose from 1 to 50 copies, and place each copy right after its page or all of them at the end. The thumbnails show the result, and you can still drag or delete pages before saving. Because the copies share the same content, the file grows very little.',
    faq: [
      { q: 'How do I make 10 copies of one page?', a: 'A page that should appear 10 times needs 9 copies. Select it, set Copies of each selected page to 9 and press Duplicate selected.' },
      { q: 'Are comments and form fields copied as well?', a: 'No. Links, comments and form fields stay on the first page only. The printed content of the page is copied in full.' },
    ],
  },
  'pdf-reverse': {
    title: 'Reverse PDF Page Order',
    about:
      'Some scanners and photocopiers hand back a stack with the last page first. This tool turns the order around so page 1 is on top again. Reverse the whole document, or choose Only a range and type something like 3-8 when just one part went in backwards. The pages outside that block stay where they are. The preview shows the new order before you save.',
    faq: [
      { q: 'What happens to pages 3-8 of a 10-page file?', a: 'The new order is 1, 2, 8, 7, 6, 5, 4, 3, 9, 10. Only the block you typed is turned around.' },
      { q: 'Does this turn the pages upside down?', a: 'No, only their order changes. Use Rotate PDF Pages when the pages themselves are upside down.' },
    ],
  },
  'pdf-extract-odd-even': {
    title: 'Extract Odd or Even Pages from PDF',
    about:
      'Printing on both sides with a printer that has no duplex means printing the odd pages, turning the paper over and printing the even ones. This tool makes those two files. Choose odd pages, even pages, or Both to get them together in a ZIP. It is also useful when a scan has a blank back after every page: save the odd pages only and the empty sides are gone.',
    faq: [
      { q: 'How do I print double-sided with these files?', a: 'Print the odd file, put the stack back in the tray and print the even file on the other side. Try it with two sheets first, because printers differ in which way the paper must face and whether the order needs reversing.' },
      { q: 'Is odd counted from the printed page number?', a: 'No, it is counted from the position in the file. The first page is always odd, even if it is a cover with no number.' },
    ],
  },
  'pdf-delete-blank': {
    title: 'Remove Blank Pages from PDF',
    about:
      'Scanning one-sided sheets on a duplex scanner leaves an empty page after every real one. Press Detect blank pages and the tool measures how white each page is, then marks the ones above your limit, 99.5% white to start with. Scanner dust, a grey shadow or a lone page number can stop a page from counting as blank, so lower the limit if some are missed. You can also type ranges such as 2-4, 9.',
    steps: [
      'Open the PDF and wait for the thumbnails.',
      'Press Detect blank pages, or type the pages to remove, such as 2-4, 9.',
      'Look at the pages striped in red. Click one to keep it, or lower the sensitivity and detect again if blanks were missed.',
      'Press Remove marked pages and download the shorter PDF.',
    ],
    faq: [
      { q: 'Could it delete a page that has a little text on it?', a: 'It only marks pages, it never deletes them by itself. A page with one short line can be more than 99.5% white, so look through the marked pages before you save.' },
      { q: 'Why was an empty scanned page not found?', a: 'Paper scanned with a grey or yellow tint does not count as white. Lower the sensitivity a little, or click the page to mark it yourself.' },
    ],
  },
  'pdf-annotate': {
    title: 'Highlight and Annotate PDF',
    about:
      'Mark up a PDF the way you would on paper. Drag across text to highlight, underline or strike it out, draw freehand, add boxes and arrows, type a remark or drop a sticky note. In a PDF with real text, the highlight snaps to the lines you drag over. In a scan it covers the area you draw. It suits study notes, proofreading and comments on a contract draft. Undo and redo are in the toolbar.',
    faq: [
      { q: 'Will the other person see my sticky notes?', a: 'Yes, in any reader that shows PDF comments. Notes are saved as real comments, with your text inside the note icon.' },
      { q: 'Can the highlights be removed later?', a: 'Highlights, underlines and drawings become part of the page when you save, so other apps cannot delete them one by one. Keep your original file if you may need a clean copy.' },
      { q: 'Why does the highlight not follow the words?', a: 'The page is probably a scan, which is a picture with no text in it. Draw the highlight over the area instead.' },
    ],
  },
  'pdf-redact': {
    title: 'Redact PDF: Black Out Text',
    about:
      'Hide an account number, address or signature before you share a document. Draw black boxes by hand, or type a word and press Mark matches to box every place it appears. Quick buttons look for email addresses, phone numbers and long ID numbers. Each page with a box is saved as a picture at 150, 200 or 300 DPI, so text on that page can no longer be selected. Searching needs real text: on a scan, draw the boxes yourself. Check every page before you send it.',
    steps: [
      'Open the PDF. The black box tool is already selected.',
      'Drag a box over anything private, or type a name or number under Find and redact and press Mark matches.',
      'Go through the pages and check that every box covers the full text, and that nothing was missed.',
      'Press Apply redactions & save, then open the new file and try to select the hidden words as a last check.',
    ],
  },
  'pdf-watermark': {
    title: 'Add Watermark to PDF',
    about:
      'Print DRAFT, CONFIDENTIAL, a name or your logo across the pages of a PDF. Text or image can sit diagonally in the centre, straight, tiled over the page or in one corner. Set the size as a share of the page width, the opacity and the angle, and watch the live preview. Choose Behind content to keep the text easy to read. On scanned pages use Over content, because the scan would cover a watermark that sits behind it.',
    faq: [
      { q: 'Can the watermark be removed again?', a: 'It is drawn into the page, so a normal reader cannot switch it off, but someone with PDF editing software may still take it out. Treat it as a label, not as protection.' },
      { q: 'Can I write the watermark in Hindi?', a: 'Yes. Type the Hindi words, or an amount with the ₹ sign, and check the live preview. They are drawn as a sharp picture in the colour you chose.' },
      { q: 'How do I leave the cover page clean?', a: 'Set Pages to All except the first, or choose Custom range and type the pages you want.' },
    ],
  },
  'pdf-page-numbers': {
    title: 'Add Page Numbers to PDF',
    about:
      'Number a report, thesis or set of merged files. Formats include 1, Page 1 of 10, 1 / 10, roman numerals and letters, or your own text with {n} and {total}. To skip a cover, set Start numbering on page to 2 and leave First number at 1: a 10-page file then reads Page 1 of 9 from its second page. For a bound book, choose a right or left corner and turn on mirroring, so the numbers sit on the outer edge of every page.',
    faq: [
      { q: 'How do I start from a number other than 1?', a: 'Type it in First number. This helps when the PDF is the second part of a longer document and has to carry on from, say, 41.' },
      { q: 'My PDF already has page numbers. Can they be replaced?', a: 'The tool only adds numbers, it does not remove old ones. Cover the old number in the PDF Editor first, or put the new one in another corner.' },
      { q: 'Can I use i, ii, iii for the first pages and 1, 2, 3 for the rest?', a: 'Not in one pass, because numbering always runs to the last page. Split the file, number each part and merge them again.' },
    ],
  },
  'pdf-header-footer': {
    title: 'Add Header and Footer to PDF',
    about:
      'Repeat a line of text at the top and bottom of every page. There are six slots: left, centre and right in the header and in the footer. Placeholders fill themselves in: {page}, {total}, {date}, {time}, {filename} and {title}. Four slots are already filled with title, date, file name and page number, so clear the ones you do not want. A thin line can separate the header from the text, and page scope lets you skip the first page.',
    faq: [
      { q: 'Why does my header end with three dots?', a: 'The text was too long for its slot. Use a smaller font, or leave the centre slot empty so left and right each get half of the width.' },
      { q: 'Will the header cover the text of my document?', a: 'It is printed at a fixed distance from the edge, 24 points to begin with. If your pages have narrow margins, make more room with Add Margins to PDF first.' },
      { q: 'Can I set a date other than today?', a: 'Yes. Pick it in Date for {date}. If you leave that empty, today’s date is used.' },
    ],
  },
  'pdf-add-date': {
    about:
      'Put a date on a PDF you received, approved or are about to send. Today is filled in, but any date can be chosen, in seven styles from 31/01/2025 to 31 January 2025. The text before the date can be changed to Received: or Paid on, and a border gives it the look of a rubber stamp. Only the first page is stamped unless you change Pages. The preview shows the stamp on the page before you save.',
    faq: [
      { q: 'How do I stamp the date on every page?', a: 'Open the Pages list and choose All pages. You can also pick odd pages, even pages or a range such as 2-5.' },
      { q: 'Which format is safest to avoid confusion?', a: 'Use one that spells the month, such as 31 Jan 2025. A date like 03/04/2025 is read as 3 April in India and as March 4 in the United States.' },
      { q: 'Does the stamp prove when I signed?', a: 'No. It is ordinary text, and any date can be entered.' },
    ],
  },
  'pdf-bates': {
    title: 'Bates Numbering for PDF Files',
    about:
      'Bates numbers give every page in a set of legal documents its own fixed number. Add all the PDFs at once and put them in order. Numbering runs on from file to file: if the first has 12 pages and ends at ABC000012, the next begins at ABC000013. Choose prefix, suffix, start number and one to ten digits. A white box behind the number keeps it readable on dark scans. A CSV log lists the first and last number of every file.',
    steps: [
      'Add all the PDFs of the set and use the arrows to put them in the right order.',
      'Enter the prefix, the start number and how many digits to show, such as 6 for 000001.',
      'Choose the corner and check the live preview, which shows pages of the first file.',
      'Press Apply Bates numbers, then download the ZIP and the Bates log.',
    ],
    faq: [
      { q: 'How do I continue from an earlier batch?', a: 'Look up the last number in the log of that batch and type the next one in Start number. Keep the prefix and digits the same.' },
      { q: 'What is the difference between Bates numbers and page numbers?', a: 'Page numbers start again in every document. Bates numbers never repeat across the whole set, so one number points to one page in one file.' },
    ],
  },
  'pdf-flatten': {
    about:
      'Flatten a filled form or a commented PDF when the fields show up empty in another app, print without their contents, or should not be changed by the next person. Field values, comments, stamps and drawings are painted onto the page and the live objects are removed. Of a sticky note only the icon stays, so copy its text first. Web links stay clickable unless you untick that box. Several files can be done in one go. Text remains selectable, since pages are not turned into pictures. There is no way back from the flattened copy, so keep the original.',
  },
  'pdf-form-filler': {
    about:
      'Fill a PDF that has real form fields without hunting for them on the page. Every text box, tick box, dropdown and radio group is listed by page, and the preview shows where the selected field sits. Press Save filled PDF when you are done. Turn on flattening if the answers must stay as they are. Hindi answers and the ₹ sign are saved as real text and shown in the field. Fields you do not touch stay exactly as they were.',
    steps: [
      'Open the PDF form. The fields appear as a list, grouped by page.',
      'Click a field to see its place in the preview, then type, tick or choose your answer.',
      'Tick Flatten after filling if nobody should be able to change the answers.',
      'Press Save filled PDF and open the result once to check it before you submit.',
    ],
    faq: [
      { q: 'It says there are no fillable fields. What now?', a: 'The form is a plain page or a scan with empty lines on it. Open it in the PDF Editor and type on top of the lines instead.' },
      { q: 'Why does my form ask for another reader?', a: 'It is built with XFA, an older kind of form that browsers cannot fill. It needs a desktop reader that supports XFA.' },
      { q: 'Can I finish the form later?', a: 'Yes, if you save without flattening. Open the saved PDF again and your answers are still in the fields.' },
    ],
  },
  'pdf-screenshot': {
    title: 'Crop Part of a PDF Page to an Image',
    about:
      'Take one chart, table, diagram or question out of a PDF as a picture. Drag a box on the page and the tool renders that area again at 150, 300 or 600 DPI, so it is sharper than a capture of your screen. Download it as PNG or JPG, or press Copy and paste it into a document or chat. With no box drawn, the whole page is captured. The size in pixels is shown before you save.',
    faq: [
      { q: 'Why is this better than a normal screenshot?', a: 'A screenshot is limited to the pixels on your display. Here the page is drawn again at the resolution you choose, so small text stays readable when enlarged.' },
      { q: 'Should I pick PNG or JPG?', a: 'PNG for text, tables and line drawings, because the edges stay clean. JPG for photos, where it gives a smaller file.' },
      { q: 'Can I get the text instead of a picture?', a: 'Not here. PDF to Text extracts the words of the pages you choose.' },
    ],
  },
  'pdf-to-jpg': {
    about:
      'Turn PDF pages into JPG pictures for a form that only accepts photos, for a chat, or for a slide. All pages are selected to begin with. Click thumbnails to leave some out. An A4 page becomes about 1240 × 1754 pixels at 150 DPI and 2480 × 3508 at 300 DPI. Quality runs from 30% to 100%, and lowering it is the quickest way to get under a size limit. Several pages download as a ZIP.',
    faq: [
      { q: 'How do I get a JPG under a certain KB?', a: 'Drop the resolution to 96 or 72 DPI and the quality to about 60%, then check the size printed under each picture. To hit an exact limit, run the JPG through an image compressor afterwards.' },
      { q: 'Why does the text look blurry?', a: 'The resolution is too low for how large you are viewing it. Convert again at 300 DPI, or use PNG, which does not blur edges the way JPG does.' },
      { q: 'Does each page become a separate picture?', a: 'Yes, one JPG per page, named with the page number.' },
    ],
  },
  'pdf-to-png': {
    about:
      'PNG keeps letters and thin lines clean, so it is the better choice for pages with text, tables, drawings or logos. Choose from 72 to 600 DPI, or type your own value. Transparent background leaves out the white page, which is handy when you want a logo or diagram to sit on a coloured slide. It works for PDFs made on a computer. A scanned page is one solid picture, so nothing behind it can become transparent.',
    faq: [
      { q: 'Why are the PNG files so large?', a: 'PNG does not throw away any detail, so scans and photos take a lot of space. Use a lower DPI, or convert to JPG for pages that are mostly photos.' },
      { q: 'Which DPI should I use for a logo?', a: 'Start with 300 DPI. Go to 600 if it will be printed large. For a very tall or wide page the browser may limit the final size.' },
      { q: 'The background is still white with transparency on. Why?', a: 'The PDF itself has a white shape or a scan covering the page. Only the empty paper can be left out.' },
    ],
  },
  'pdf-to-webp': {
    about:
      'Use this when PDF pages have to go on a website: a brochure, a menu, a catalogue or a price list. WebP files are usually smaller than JPG or PNG of the same page, so the web page loads faster. Pick the pages, a resolution and a quality from 30% to 100%. A transparent background is possible too. For normal web use 96 or 150 DPI is enough. The size of every picture is shown so you can compare settings.',
    faq: [
      { q: 'Can everyone open a WebP file?', a: 'Current browsers show WebP. Some older photo apps, office programs and upload forms do not accept it, so choose JPG when you are sending the picture to someone.' },
      { q: 'It says my browser cannot create WebP images. What can I do?', a: 'Not every browser can write WebP, even if it can show it. Try another browser, or use PDF to PNG.' },
    ],
  },
  'pdf-to-text': {
    about:
      'Pull the words out of a PDF to edit them, quote them or paste them into another program. Each page starts with a line such as --- Page 1 ---, which you can change or switch off. PDFs store text line by line, so sentences arrive broken where the page broke them. Tick Join lines into paragraphs to put them back together, including words split with a hyphen. Tables come out as plain lines, and pages with columns may need tidying by hand.',
  },
  'pdf-to-html': {
    about:
      'Get the text of a PDF as tidy HTML that you can paste into a website or a content editor. The tool guesses the structure from the letters: larger lines and short bold lines become headings, the rest become paragraphs and lists. Switch between Preview and HTML code, then copy it or download an .html file, with or without a little CSS. It does not copy the look of the page. Images, columns and tables are not rebuilt.',
    faq: [
      { q: 'Why does the HTML not look like my PDF?', a: 'The aim is clean text with headings, not a copy of the page. To show the page exactly as it is, convert it to images.' },
      { q: 'What happens to numbered lists?', a: 'List lines are recognised, but they all come out as bullet points and the original numbers are dropped. Change ul to ol in the code if the numbers matter.' },
      { q: 'Nothing was found in my PDF. Why?', a: 'It is most likely a scan, where the page is a photo. It needs text recognition (OCR) before there is any text to convert.' },
    ],
  },
  'pdf-word-counter': {
    about:
      'Check the length of an essay, thesis chapter, translation or manuscript that you only have as a PDF. You get the total words, characters with and without spaces, sentences and words per page, plus a table for every page and the 15 most frequent words. Reading time uses 230 words a minute and can be changed to your own speed: 2,300 words take 10 minutes. Speaking time assumes 140 words a minute, which helps when planning a talk.',
    faq: [
      { q: 'Why is the number different from my word processor?', a: 'Here every word on the page counts, including headers, footers, page numbers, captions and references. A word processor may leave some of those out.' },
      { q: 'Can I count only some of the pages?', a: 'The total is always for the whole file, but the table lists each page, so you can add up the pages you need. To count one chapter, extract its pages first.' },
      { q: 'Does it count words in a scanned PDF?', a: 'No. A scan holds pictures of words. You will see a message that no text layer was found.' },
    ],
  },
  'pdf-images': {
    title: 'Extract Images from PDF',
    about:
      'Get the original pictures out of a PDF, for example product photos from a catalogue or figures from a paper. Images are saved at the size at which they were stored, which can be larger than they appear on the page. JPEG photos are copied out unchanged when possible. Others become PNG. Very small images under 32 pixels are skipped to begin with, as they are mostly icons. A picture used on many pages is saved once.',
    faq: [
      { q: 'Why is a chart or logo missing?', a: 'It was probably drawn with lines and shapes, not stored as an image. Use PDF Screenshot to cut it out of the page.' },
      { q: 'Why do I get one big picture per page?', a: 'The PDF is a scan, so each page is a single image. That picture is the whole page.' },
      { q: 'Are the images cropped as they look in the PDF?', a: 'No, you get the full stored picture. Parts hidden by cropping on the page may become visible.' },
    ],
  },
  'pdf-presentation': {
    title: 'Present a PDF as a Full Screen Slideshow',
    about:
      'Show a PDF full screen, one page at a time, without exporting it to slide software first. Move with the arrow keys, the space bar, a click or a swipe. Type a number and press Enter to jump to that page. G shows all pages as thumbnails, L turns the pointer into a red laser dot, and B or W blanks the screen while you talk. A timer runs in the bar at the bottom, and T sets it back to zero.',
    steps: [
      'Open the PDF you want to show.',
      'Pick the page to start from if it is not the first.',
      'Press Start presentation. The page fills the screen.',
      'Move with the arrow keys, a click or a swipe. Move the mouse to bring up the control bar, and press Esc to leave.',
    ],
    faq: [
      { q: 'Will animations and videos from my slides play?', a: 'No. They were lost when the slides were saved as a PDF. Each page is shown as a still picture.' },
      { q: 'How do I see my notes while presenting?', a: 'There is no presenter view with notes. Keep your notes on another device or on paper.' },
      { q: 'The bar covers part of my slide. Can I hide it?', a: 'It disappears by itself about two seconds after the mouse stops moving.' },
    ],
  },
  'pdf-compare': {
    about:
      'Find out what changed between two versions of a contract, quotation or drawing. Put the original in A and the new one in B. Every page is checked, and a row of page numbers shows which ones differ. Then look closer: side by side, one on top of the other, blinking between the two, or with the differences coloured. Text diff compares the words of both files and counts how many were added and removed.',
    steps: [
      'Drop the original PDF in slot A and the changed version in slot B.',
      'Wait for the page check. Pages with a dot differ, pages with a tick look identical.',
      'Click a page number and switch between Side by side, Overlay, Blink and Difference.',
      'Open Text diff to read added words in green and removed words in red.',
    ],
    faq: [
      { q: 'Every page is marked as changed, but the text is the same. Why?', a: 'The picture check compares page 1 with page 1, page 2 with page 2 and so on. An extra line or a new font near the start moves everything after it, so use Text diff in that case.' },
      { q: 'Can it compare two scanned documents?', a: 'The visual views work, but two scans of the same paper always differ a little, so expect many marks. Text diff needs real text and will not find any in a scan.' },
    ],
  },
  'pdf-inspector': {
    title: 'Edit PDF Metadata: Title and Author',
    about:
      'Every PDF carries details such as title, author, subject, keywords, the program that made it and its dates. Readers often show that title in the tab or window, which is how a finished report ends up named Document1. Open the file to see these fields, correct them and save a new copy. Some PDFs store the details twice, in an XMP block. The tool removes that old copy unless you untick the box, so every reader shows your new values.',
    faq: [
      { q: 'Why does the browser tab show a strange title for my PDF?', a: 'It shows the Title stored inside the file, not the file name. Change the Title field here and save.' },
      { q: 'Can I change the creation date?', a: 'Yes, both the created and the modified date can be edited. For the same reason, the dates in a PDF are not proof of when it was made.' },
      { q: 'How do I remove all of it instead?', a: 'Use Remove PDF Metadata, which strips the details completely and can also clean scripts and attachments.' },
    ],
  },
  'pdf-remove-metadata': {
    about:
      'Before you publish a PDF or send it to someone you do not know, take out what the pages do not show: author name, software, dates, keywords and the XMP block. Scripts, page thumbnails and private data left by the program that made it are removed too, unless you untick them. Attachments and comments are removed only if you ask. Several files can be cleaned together, and a table lists what was found in each one.',
    faq: [
      { q: 'Does this remove my name from the document itself?', a: 'No. Names printed on the pages stay, as does a signature or letterhead. Use Redact PDF to hide something on a page.' },
      { q: 'It says nothing found. Is that a problem?', a: 'No. It means the file had no hidden details of the kinds you ticked. You still get a saved copy.' },
      { q: 'Will the document look different afterwards?', a: 'The pages stay the same. Only if you also remove comments and annotations will notes and highlights stored as annotations disappear.' },
    ],
  },
  'pdf-size-analyzer': {
    title: 'Why Is My PDF So Large? Size Analyzer',
    about:
      'Find out where the megabytes in a PDF go before you try to shrink it. A bar shows how much is taken by images, fonts, page content, attachments, colour profiles and the rest. Below it are the 25 largest objects and a table with the image data of every page, so one oversized photo on page 7 is easy to spot. Short tips tell you what is likely to help. The tool only reads the file and does not change it.',
    faq: [
      { q: 'What should I do if images take most of the space?', a: 'Run the file through Compress PDF in Balanced mode. It shrinks the large photos and leaves the text sharp.' },
      { q: 'Why do the pages add up to more than the file size?', a: 'A logo or background used on every page is stored once but counted for each page that uses it. The type breakdown counts it only once.' },
      { q: 'Can fonts make a PDF large?', a: 'Yes. A complete font can take far more space than the few letters a document needs. If fonts lead the list, export the PDF again with font subsetting turned on.' },
    ],
  },
  'pdf-structure': {
    title: 'PDF Analyzer: Fonts, Tags and Structure',
    about:
      'A technical report on one PDF, for when a file is rejected by an upload portal, a printer or an accessibility check and nobody says why. It lists the version, page sizes, fonts, colour spaces, encryption and permissions, and shows whether the file is tagged, declares PDF/A, or contains form fields, signatures, JavaScript, attachments, layers or bookmarks. The bookmark tree is printed out as well. Nothing in the file is changed.',
    faq: [
      { q: 'What does Tagged (accessible) mean?', a: 'A tagged PDF has a hidden outline of headings, paragraphs and tables that screen readers use. Yes means the tags exist. It does not prove that they are correct.' },
      { q: 'Does it verify a digital signature?', a: 'No. It counts the signatures in the file but does not check whether they are valid. Use a reader that validates signatures for that.' },
      { q: 'Is a file that declares PDF/A really valid?', a: 'Not always. The report shows what the file claims about itself. Checking every rule of the standard needs a dedicated validator.' },
    ],
  },
  'pdf-page-counter': {
    title: 'Count PDF Pages in Many Files at Once',
    about:
      'Drop a whole stack of PDFs and get the total number of pages, which is what a print shop, binder or translator needs for a price. Each file gets its own row with page count, paper size, orientation and file size. If a file mixes sizes, the row says so, for example A4 (18), A3 (2). Download the table as CSV and open it in a spreadsheet to work out the cost.',
    faq: [
      { q: 'Does it count sheets or pages?', a: 'Pages. If you print on both sides, divide by two and round up for each file: 7 pages need 4 sheets.' },
      { q: 'What does Custom mean under paper size?', a: 'The page does not match a common size such as A4, A5, Letter or Legal. Scans and slides are often a little off. PDF Page Size & Orientation shows the exact measurements.' },
      { q: 'What happens with a password-protected file?', a: 'You are asked for the password. If you cancel, that file is listed with an error and the others are still counted.' },
    ],
  },
  'pdf-page-dimensions': {
    title: 'Check PDF Page Size: A4 or Letter',
    about:
      'See the real size of every page in millimetres, centimetres, inches or points, with the paper name when it matches one. A4 is 210 × 297 mm and Letter is about 216 × 279 mm, close enough to mix up on screen but not in a printer. The table also shows orientation, rotation and the media, crop, trim, bleed and art boxes that print shops ask about. Every page is listed and can be saved as CSV.',
    faq: [
      { q: 'How do I know if my PDF has bleed?', a: 'Compare the TrimBox and BleedBox columns. If the bleed box is larger than the trim box, there is an area that will be cut off. If both say same, no separate bleed is defined.' },
      { q: 'Can I change the page size here?', a: 'No, this page only measures. Use Resize PDF Pages to convert everything to A4 or another size.' },
      { q: 'Why is a landscape page listed with a rotation of 90°?', a: 'It was stored upright and is turned when displayed. The size shown is the one you see on screen, after rotation.' },
    ],
  },
  'pdf-version': {
    title: 'Check PDF Version (1.4, 1.7 or 2.0)',
    about:
      'Upload portals and printers sometimes ask for a certain PDF version, such as 1.4, or for PDF/A. Drop one or more files to see the version each one declares and where it is declared, because a newer value inside the file overrides the one in its first line. The table also names features in use, such as transparency, layers, tags or encryption, and shows the PDF/A level if the file claims one.',
    faq: [
      { q: 'Can I change a PDF from 1.7 to 1.4 here?', a: 'No, this tool only reads. Export the document again from the program that made it and choose the older version in its PDF settings.' },
      { q: 'Does the version matter for normal use?', a: 'Rarely. Current readers open every version. It matters when an old device or a strict upload form checks it.' },
      { q: 'What is the difference between a version and PDF/A?', a: 'The version says which features a file may use. PDF/A is a stricter set of rules for long-term storage, for example that fonts must be embedded.' },
    ],
  },
  'pdf-fonts': {
    title: 'Check Fonts in a PDF: Embedded or Missing',
    about:
      'Use this before sending a PDF to a printer, or when a document looks wrong on someone else’s computer. Every font is listed with its type, encoding, size in the file and the pages that use it. Subset means that only the letters needed are included, which is normal. Missing means the file relies on the reader’s computer having that font, and another one may be used in its place. A message at the top sums up whether anything needs attention.',
    faq: [
      { q: 'How do I fix a font that is not embedded?', a: 'Open the original document and export the PDF again with embed fonts turned on. It cannot be added here, because the font itself is not in the PDF.' },
      { q: 'Can I extract the font and use it?', a: 'No, the tool only lists fonts. Most embedded fonts are subsets without all the letters, and many have a licence that forbids it.' },
      { q: 'It says the PDF uses no fonts, but I can see text.', a: 'The page is probably a scan or the text was converted to outlines. In both cases there are shapes on the page but no letters.' },
    ],
  },
  'pdf-attachments': {
    title: 'Extract Attachments from PDF',
    about:
      'A PDF can carry other files inside it: the spreadsheet behind a report, the XML of an electronic invoice, or drawings added by an engineer. Many phone and browser viewers do not show them at all. Open the PDF here to list every attached file with its size, description and where it was found, either in the document or pinned to a page. Download them one by one or together as a ZIP.',
    faq: [
      { q: 'Why does it find no attachments when the email had some?', a: 'Files attached to an email are separate from the PDF. This tool only finds files stored inside the PDF itself.' },
      { q: 'Is it safe to open a file found inside a PDF?', a: 'Treat it like any download. The tool saves it as it is and does not scan it, so be careful with programs and with documents that ask to run macros.' },
      { q: 'How do I delete the attachments?', a: 'Use Remove PDF Metadata and tick Remove embedded attachments.' },
    ],
  },
  'pdf-color-space': {
    title: 'Check if a PDF Is RGB or CMYK',
    about:
      'Screens mix colours from red, green and blue. Printing presses use cyan, magenta, yellow and black. Before you send artwork to a print shop, check which one your PDF uses. The result says in one line whether it is CMYK, RGB, mixed or grey, and counts the pages for each, including spot colours. A second table lists every image with its colour space, pixel size and bit depth, so a stray RGB photo is easy to find.',
    faq: [
      { q: 'The printer wants CMYK and my file is RGB. What should I do?', a: 'Export the PDF again as CMYK from your design program, ideally with the profile your print shop gives you. This tool checks colours but does not convert them.' },
      { q: 'Can I still print an RGB PDF at home?', a: 'Yes. Office and home printers accept RGB and convert it themselves. CMYK matters mainly for professional printing, where bright greens and blues can shift.' },
      { q: 'What is a spot colour?', a: 'A single premixed ink with its own name, used for exact brand colours or special inks. Each one needs its own printing plate, so tell the print shop about it.' },
    ],
  },
  'jpg-to-pdf': {
    about:
      'Put phone photos of a form, bill, certificate or homework into one PDF, one photo per page. Drag the photos into order, turn any that lie on their side, and choose A4 or another paper size, or let each page take the shape of its photo. The JPG data goes in without being compressed again. If the PDF comes out too large, tick Compress images and lower the quality until it fits.',
    steps: [
      'Add your JPG photos. They become pages in the order shown.',
      'Drag to reorder or press the arrows under a photo, use A→Z to sort by name, and turn photos that lie on their side.',
      'Choose page size, orientation, margin and placement, and watch the small preview.',
      'Type a file name and press Convert to PDF.',
    ],
    faq: [
      { q: 'How do I combine several JPGs into one PDF?', a: 'Select or drop them all together. Every photo becomes one page of the same PDF.' },
      { q: 'How do I avoid white borders around the photo?', a: 'Set Page size to Same as image and Margin to No margin. To stay on A4, choose Fill (crop), which trims the edges of the photo instead.' },
      { q: 'How can I make the PDF smaller for an upload limit?', a: 'Tick Compress images and set the JPEG quality to about 60%. If that is not enough, run the finished file through Compress PDF.' },
    ],
  },
  'png-to-pdf': {
    about:
      'Turn screenshots, exported charts and scanned PNG pages into a PDF that is easy to print or attach. PNG images go in without loss, so small text in a screenshot stays crisp. You can paste a screenshot straight onto the page. For tall phone screenshots, Same as image keeps each page in the shape of the screenshot, while A4 with Fit adds white space at the sides.',
    faq: [
      { q: 'What happens to a transparent background?', a: 'Transparency is kept, so the white page shows through. If you tick Compress images, the picture becomes a JPEG on white.' },
      { q: 'Why is my PDF so large?', a: 'PNG stores every pixel exactly, which takes space for photos and full-screen captures. Tick Compress images to make it smaller, at the cost of slightly softer text.' },
      { q: 'Can I mix PNG and JPG files?', a: 'Yes. Other pictures your browser can open, such as WebP or GIF, can go into the same PDF too.' },
    ],
  },
  'text-to-pdf': {
    about:
      'Type or paste plain text, or open a .txt, .log or .md file, and save it as a PDF with real, searchable text. Choose the paper, margins, line spacing, font style and size from 9 to 18 points. Long lines wrap by themselves. For program output, logs or tables lined up with spaces, tick Keep exact spacing. Hindi, other Indian scripts and the ₹ sign are drawn as sharp pictures, so they print well but cannot be searched or copied from the PDF.',
    steps: [
      'Replace the sample text with your own, or press Open file.',
      'Set page size, margins, font and font size. Tick Keep exact spacing for logs and code.',
      'Check the preview of page 1 and the page count under it.',
      'Press Create PDF and download the file.',
    ],
    faq: [
      { q: 'Can I make a Hindi PDF from text?', a: 'Yes. Paste the Hindi text and check the preview. The letters go into the PDF as pictures, so the page prints well, but the Hindi words cannot be searched or copied. If you need that, paste the text into Markdown to PDF and use Print / Save as PDF.' },
      { q: 'How do I make bold text or headings?', a: 'Plain text has no formatting. Markdown to PDF turns lines that begin with # into headings and words between ** into bold.' },
    ],
  },
  'markdown-to-pdf': {
    about:
      'Write notes, a README or a report in Markdown on the left and see it formatted next to it. Headings, lists, tables, quotes, links and code blocks are supported. There are two ways to save. Download PDF builds a clean file with selectable text. Print / Save as PDF opens the browser’s print window, which can draw every script and keeps the exact fonts of the preview. In the first one, Hindi letters and the ₹ sign are placed as pictures that cannot be searched.',
    steps: [
      'Paste your Markdown over the sample, or press Open file and choose an .md file.',
      'Set page size, orientation, margins and font.',
      'Read through the preview and correct the Markdown on the left.',
      'Press Download PDF, or Print / Save as PDF if Hindi text must stay searchable.',
    ],
    faq: [
      { q: 'Why are the images missing from my PDF?', a: 'Pictures linked from a website or a folder are not fetched for Download PDF. Only images embedded in the text itself as data are included. Print / Save as PDF can show the ones that have a full web address.' },
      { q: 'Are GitHub-style tables supported?', a: 'Yes, tables with | and a line of dashes work, and so do fenced code blocks. Raw HTML is cleaned, and scripts and forms are removed.' },
    ],
  },
  'docx-to-pdf': {
    about:
      'Convert a .docx letter, resume or report into a PDF that looks the same to everyone who opens it. Text, headings, lists, tables, links and pictures are carried over. The layout is rebuilt with your choice of font, margins and page size, so it will not match Word line by line. Headers and footers are left out, and columns and text boxes become ordinary text. Read the preview before you send an important document.',
    steps: [
      'Drop a .docx file. A preview appears next to it.',
      'Set page size, margins and font. The document’s own fonts are not used.',
      'Press Download PDF for a file with selectable text, or Print / Save as PDF if Hindi text must stay searchable.',
      'Open the PDF and check page breaks, tables and pictures.',
    ],
    faq: [
      { q: 'Can I convert an old .doc file?', a: 'Not directly. Open it in a word processor, save it as .docx and convert that file.' },
      { q: 'My document has Hindi text. Will it work?', a: 'Yes, with both buttons. Download PDF places Hindi letters and the ₹ sign as sharp pictures, which cannot be searched or copied. Print / Save as PDF lets your browser write them with its own fonts.' },
      { q: 'How do I keep the exact Word layout?', a: 'If the layout must match to the line, as with a designed resume, export the PDF from the program you wrote it in. This tool suits documents that are mostly text and tables.' },
    ],
  },
  'pptx-to-pdf': {
    about:
      'Make a PDF of a .pptx presentation, one page per slide, to share or print slides without the slide program. Text boxes, pictures, tables, basic shapes and theme colours are drawn in their places. Plain background colours are kept, but gradient and picture backgrounds are not. Charts and SmartArt are left out, and you are told how many. Fonts are replaced by a standard one, so line breaks can move. Hindi text and the ₹ sign become pictures. Previews of the first 12 slides appear below the result.',
    steps: [
      'Drop a .pptx file. Conversion starts by itself.',
      'Read any message about charts or diagrams that were left out.',
      'Look through the slide previews for moved text or missing parts.',
      'Download the PDF.',
    ],
    faq: [
      { q: 'Can it open an old .ppt file?', a: 'No. Open it in a presentation program, save it as .pptx and drop that file here.' },
      { q: 'Why is my chart missing?', a: 'Charts and SmartArt are drawn by the slide program and cannot be rebuilt here. In your slides, copy the chart and paste it back as a picture, then convert again.' },
      { q: 'Are speaker notes and animations included?', a: 'No. Each slide becomes one still page, and notes are not printed.' },
    ],
  },
  'html-to-pdf': {
    about:
      'Paste HTML, or open an .html file, and turn it into a PDF. It suits invoices, email templates and reports that a program produced as HTML. There are three buttons for three needs. Download PDF gives a simple layout with selectable text. Print / Save as PDF keeps your CSS and works for any language. Exact look saves a picture of the preview. JavaScript is removed first. Pictures linked from other websites do not appear in Download PDF or Exact look.',
    steps: [
      'Paste your HTML over the sample, or press Open file.',
      'Set page size, orientation and margins, and check the preview.',
      'Choose Download PDF for clean text, Print / Save as PDF for your own styles, or Exact look for a picture of the preview.',
      'Open the PDF and check where the pages break.',
    ],
    faq: [
      { q: 'Can I enter a web address?', a: 'No, the tool needs the HTML itself. In your browser, save the page as an .html file and open that, or use the print function of the browser on the page.' },
      { q: 'Why does my CSS not show up in the PDF?', a: 'Download PDF uses its own simple styling. The other two buttons follow the preview, which applies inline styles and style blocks. A stylesheet in a separate file is not loaded, so paste its rules into a style block.' },
      { q: 'Why are pictures missing?', a: 'Download PDF and Exact look only include images embedded in the HTML as data URLs. Print / Save as PDF can show linked images too, as long as you are online.' },
    ],
  },
  'excel-to-pdf': {
    about:
      'Turn an Excel, ODS or CSV file into neat tables that anyone can read or print. Tick the sheets you want. The header row repeats on every page, and a sheet with more than six columns switches to landscape. Wide tables can shrink to fit, or continue on extra pages with the first column repeated. You get the values as they are displayed, not the charts, cell colours or merged cells. Hindi text and the ₹ sign are drawn as pictures.',
    steps: [
      'Drop an .xlsx, .xls, .ods, .csv or .tsv file.',
      'Untick the sheets you do not need.',
      'Set page size and orientation, and choose Shrink to fit or Split across pages for wide tables.',
      'Press Convert to PDF and check the preview of page 1.',
    ],
    faq: [
      { q: 'How do I fit all columns on one page?', a: 'Keep Wide tables on Shrink to fit, choose Landscape and use A3 if the text gets too small. You can also set a font size yourself, from 6 to 11 points.' },
      { q: 'Does it work with Hindi names and ₹ amounts?', a: 'Yes. The PDF fonts have no Hindi letters or rupee sign, so these are drawn as small sharp pictures in the cell. They print well, but searching the PDF for a Hindi name finds nothing. The digits of an amount stay normal text.' },
      { q: 'Are formulas and charts included?', a: 'Formulas appear as their results, the way the sheet shows them. Dates in the default short format come out as 2024-01-15, so choose dd/mm/yyyy in the sheet if you prefer that. Charts, pictures and colours are left out.' },
    ],
  },
  'latex-editor': {
    title: 'LaTeX Equation Editor with Live Preview',
    about:
      'Type LaTeX maths and see it set as you write. The template list has fractions, sums, integrals, matrices, systems of equations and more to start from. Equation mode handles one formula. Document mode mixes text, simple headings and formulas between dollar signs. Export a PNG for slides or question papers, with a transparent background if you like, a PDF, HTML, or copy MathML. It covers maths, not full TeX: packages, \\documentclass and bibliographies are not compiled.',
    steps: [
      'Choose Equation or Document, and insert a template or type your own LaTeX.',
      'Fix any error shown under the box. The preview updates while you type.',
      'Set size and colour, and tick the transparent background for PNG if you need it.',
      'Press Download PDF, PNG or HTML, or Copy MathML.',
    ],
    faq: [
      { q: 'How do I put the formula into a Word document or slide?', a: 'Export a PNG and insert it as a picture. If the program accepts MathML, press Copy MathML and paste it to get an equation you can still edit.' },
      { q: 'Can I select the text in the exported PDF?', a: 'No. The PDF holds a high-resolution picture of the formula. The HTML export keeps it as real maths.' },
      { q: 'Can I compile my thesis here?', a: 'No. It has no packages, references or page layout. It is meant for single formulas and short notes with \\section and \\textbf.' },
    ],
  },
  'pdf-unlock': {
    title: 'Remove Password from PDF (Unlock)',
    about:
      'Bank statements, salary slips and Aadhaar letters often arrive with a password that you have to type every time. Open the file once with that password and save a copy that opens without it. A PDF that opens normally but blocks printing or copying is freed as well. The new copy has no protection at all, so keep it somewhere safe and share the locked original when the content is private. Unlock only files you own or are allowed to change.',
    steps: [
      'Drop the protected PDF and press Unlock PDF.',
      'Type the password when you are asked for it. Files that only restrict printing or copying do not ask.',
      'Download the copy ending in -unlocked and open it to check.',
    ],
  },
  'pdf-protect': {
    title: 'Password Protect a PDF',
    about:
      'Lock a payslip, ID scan or contract so that it opens only with a password. The whole file is encrypted, not just hidden. The password needs at least 4 characters, but a longer phrase is much harder to guess. If you also tick the restriction box, you can limit printing, copying and editing with a second password, which must differ from the first. Send the password by another route than the file, for example by phone if the PDF goes by email.',
    steps: [
      'Drop your PDF and type the opening password twice.',
      'Leave Encryption on AES-256 unless the file must open in a very old reader.',
      'Tick the restriction box if you also want to limit printing, copying or editing.',
      'Press Protect PDF, download the copy and test the password before you delete anything.',
    ],
  },
  'pdf-change-password': {
    about:
      'Swap the password of a protected PDF in one step, for example when the old one is a date of birth, or when too many people know it. You are asked for the current password, then the file is encrypted again with the new one. Limits on printing or copying are kept. If the file had such limits, you also get a new permissions password. Copy it, because it is shown only once. Old copies of the file still open with the old password.',
    faq: [
      { q: 'I forgot the current password. Can I still change it?', a: 'No. Without it the file cannot be opened, and this tool does not guess passwords. Ask the sender for the password or for a new copy.' },
      { q: 'What makes a good password for a PDF?', a: 'Length helps most. A phrase of four or more unrelated words is easier to remember and harder to guess than a short word with a number at the end.' },
      { q: 'Why does it say the PDF has no password yet?', a: 'The file opens without a password and has no restrictions, so there is nothing to change. Use Protect PDF to add one.' },
    ],
  },
  'pdf-restrict': {
    title: 'Stop PDF Copying, Printing and Editing',
    about:
      'Let anyone open a PDF but switch off what they can do with it. To begin with, copying, editing, comments and page changes are blocked, while printing and form filling are allowed. Printing can be limited to low resolution or turned off. The permissions password is what lifts the limits later: type your own, or let the tool create one and save it. These limits work because reader programs respect them. They discourage casual copying but do not stop a determined person.',
    faq: [
      { q: 'Can someone still take a screenshot?', a: 'Yes. A PDF cannot prevent screenshots or photos of the screen. If the content must stay private, require a password to open the file with Protect PDF.' },
      { q: 'Do all PDF apps respect the limits?', a: 'Most common readers do, but some programs ignore them. Treat the setting as a clear request, not as a lock.' },
      { q: 'How do I remove the restrictions later?', a: 'Open the file in Unlock PDF and save an unrestricted copy.' },
    ],
  },
  'pdf-n-up': {
    title: 'Multiple PDF Pages on One Sheet (N-up)',
    about:
      'Save paper by printing 2, 4, 6, 9 or 16 pages on each sheet. A 24-page set of slides at 4 per sheet needs 6 pages, or 3 sheets of paper on both sides. The orientation is chosen to waste the least space, and you can set the sheet size, the margin, the gap, a thin border and the reading order, including right to left. The pages are placed as they are, not as pictures, so small text stays sharp in print.',
    faq: [
      { q: 'My printer can already do this. Why use a tool?', a: 'The result is a PDF, so it prints the same way on any printer or at a copy shop. You also see it before using any paper.' },
      { q: 'How many slides per page are still readable?', a: 'On A4, 4 slides per page usually stay easy to read, and 6 works for slides with large text. 9 and 16 are better as an overview.' },
      { q: 'Is there room for handwritten notes?', a: 'There is no notes area, but a larger sheet margin or gap leaves white space to write in.' },
    ],
  },
  'pdf-booklet': {
    about:
      'Fold a stack of paper once and the pages must read in order, which means the first and last page share a sheet. This tool works that out. It puts two pages on each side and adds blank pages at the end until the count divides by four. A 10-page PDF becomes 3 sheets with 2 blanks. On A4 paper you get an A5 booklet. Right-hand binding is there for languages that read from right to left.',
    steps: [
      'Open the PDF and choose the paper you will print on. A4 gives A5 pages.',
      'Add an inner margin of a few millimetres if text runs close to the fold.',
      'Press Create booklet and download the result.',
      'Print double-sided with flip on short edge, fold the stack in half and staple along the fold.',
    ],
    faq: [
      { q: 'Why is every second side upside down?', a: 'The printer flipped the paper on the long edge. Choose flip on short edge in the print window and print again.' },
      { q: 'Can I print it without a duplex printer?', a: 'Yes. Print the odd pages of the booklet file, put the stack back in the printer and print the even pages. Test with one sheet first to find the right way round.' },
      { q: 'How many pages can a stapled booklet have?', a: 'It depends on the paper and the stapler. The tool sets no limit, but a thick stack folds badly, so split a long document into several booklets.' },
    ],
  },
  'pdf-crop': {
    about:
      'Cut away wide white margins so that a book or paper is easier to read on a phone, or remove a scanner’s dark edge by trimming a fixed amount. The automatic mode finds the content on each page and leaves a border of 5 mm, which you can change. One crop for all pages keeps them the same size. Manual mode takes millimetres for each side. The cropped part is hidden, not deleted, so do not use it to hide private information.',
    faq: [
      { q: 'Why did automatic cropping remove almost nothing?', a: 'Something near the edge counts as content, such as a page number, a dark scan border or a speck. Switch to Trim fixed margins, or limit the crop to certain pages.' },
      { q: 'Will the page print larger after cropping?', a: 'The page itself becomes smaller. When you print with fit to page, the content is enlarged to fill the paper.' },
      { q: 'Can I crop only some pages?', a: 'Yes. Type them under Pages, for example 3-12. The others stay as they are.' },
    ],
  },
  'pdf-resize': {
    title: 'Change PDF Page Size to A4 or Letter',
    about:
      'Convert a PDF to A4, Letter, A3, A5, Legal or a size in millimetres. Handy when a US Letter document has to print on A4, or when a file mixes sizes from different sources. The content is scaled evenly and centred, so nothing is stretched. Going from Letter to A4 shrinks it to about 97% and leaves a little more space above and below. Text stays sharp, and links and form fields move along with the content.',
    faq: [
      { q: 'Does this make the file size in MB smaller?', a: 'No, it changes the paper size, not the data. Use Compress PDF to reduce megabytes.' },
      { q: 'What does Do not scale do?', a: 'It keeps the content at its original size and only changes the paper around it. If the new page is smaller, the edges are cut off.' },
      { q: 'My document has portrait and landscape pages. Will they be mixed up?', a: 'With Orientation on Keep each page’s, wide pages stay wide and tall pages stay tall. All of them get the new paper size.' },
    ],
  },
  'pdf-margins': {
    about:
      'Give a PDF more white space, for hole punching, spiral binding or writing notes beside the text. Add the same margin on all sides, or set each side. There are two ways to make room. Normally the page grows: 15 mm all round turns A4 into 240 × 327 mm. If it has to stay A4, tick Keep the original page size and the content shrinks instead. Mirroring swaps left and right on even pages for a bound book.',
    faq: [
      { q: 'How much margin do I need for binding?', a: 'That depends on the binding, so ask your print shop. A common way is to add extra space on the left only, with mirroring turned on for double-sided printing.' },
      { q: 'Why does my printer shrink the page now?', a: 'The page became larger than the paper. Tick Keep the original page size and create it again.' },
      { q: 'Can I add lines for notes?', a: 'No, only empty space is added. Set a large right margin to leave a column for handwriting.' },
    ],
  },
  'pdf-interleave': {
    title: 'Merge Odd and Even PDF Scans (Duplex)',
    about:
      'A scanner with a one-sided feeder gives you two files: all the fronts, then all the backs. This tool weaves them into one document in reading order. When you turn the whole stack over to scan the backs, the last page goes through first, so the back file runs 10, 8, 6, 4, 2. The box for reversed back sides is ticked for exactly that case. Untick it if your backs are already in the right order.',
    steps: [
      'Add the file with the front sides first, then the file with the back sides. Drag to swap them if needed.',
      'Keep the reverse option ticked if you turned the whole stack over before scanning the backs.',
      'Press Merge front & back and look at pages 1 to 4 of the result.',
    ],
    faq: [
      { q: 'The pages come out as 1, 10, 3, 8. What went wrong?', a: 'The back sides are in the other order. Change the reverse option and merge again.' },
      { q: 'What if one file has more pages than the other?', a: 'The extra pages are added at the end and you see a notice. Often it means a sheet was skipped or two went through together, so compare with the paper.' },
      { q: 'Can I use this to put one PDF after another?', a: 'No, it alternates pages from two files. Use Merge PDF to join files one after the other.' },
    ],
  },
  'pdf-grayscale': {
    title: 'Convert PDF to Black and White',
    about:
      'Save colour ink, or meet a form that asks for a black and white copy. Every page is drawn again in shades of grey. For text documents and signed forms, Pure black & white leaves no grey at all, and Contrast boost helps with faint scans. Each page becomes a picture, so text can no longer be selected or searched. Choose 200 or 300 DPI for small print. A plain text PDF can come out larger than it was.',
    faq: [
      { q: 'Why is my new file bigger?', a: 'Text takes little space, but a picture of text takes a lot. Lower the resolution to 100 DPI or reduce the JPEG quality. If you only want a grey print, the printer’s own grayscale setting avoids the problem.' },
      { q: 'Grayscale or pure black and white?', a: 'Use grayscale when there are photos or shaded areas. Pure black and white suits typed pages and signatures, but photos turn into blotches.' },
      { q: 'Can I turn it back into colour?', a: 'No, the colours are gone in the new file. Keep the original.' },
    ],
  },
  'pdf-split-by-size': {
    about:
      'An email or upload form refuses your PDF because it is too big. Enter the limit in MB or KB, and the tool cuts the document into parts that each stay under it, with as many whole pages in each part as will fit. A list shows which pages went into which part and how large it is. Set the limit a little lower than the real one for email, because attachments grow when they are sent.',
    faq: [
      { q: 'What if a single page is larger than my limit?', a: 'It is saved as a file of its own and you are told about it, because a page cannot be cut in two. Run the PDF through Compress PDF first in that case.' },
      { q: 'Why do the parts add up to more than the original?', a: 'Fonts and logos that several pages share have to be stored again in every part.' },
      { q: 'Is it better to split or to compress?', a: 'Compress first if the form accepts only one file, and for scans with large photos. Split when every page must keep its full quality.' },
    ],
  },
} satisfies SeoFile;
