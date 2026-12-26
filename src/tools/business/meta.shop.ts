import { defineTools } from '../define';

export default defineTools('business', [
  {
    slug: 'product-catalogue-maker',
    name: 'Product Catalogue Maker',
    title: 'Product Catalogue Maker: PDF Price List With Photos',
    description: 'Turn product photos, names and prices into a catalogue or price list as PDF and pictures for WhatsApp, with cover and order button.',
    icon: 'book-image',
    accepts: ['image'],
    also: ['documents'],
    isNew: true,
    keywords: [
      'catalogue maker', 'catalog maker', 'product catalogue pdf', 'price list maker', 'price list with photo', 'rate list maker', 'whatsapp catalogue', 'online catalogue free', 'digital catalogue', 'saree catalogue', 'kurti catalogue', 'wholesale catalogue', 'product brochure', 'photo se catalogue', 'catalogue kaise banaye', 'rate list kaise banaye', 'dukan ka catalogue', 'menu card price list',
      'कैटलॉग बनाएं', 'प्रोडक्ट कैटलॉग', 'रेट लिस्ट', 'दाम सूची', 'प्राइस लिस्ट',
    ],
    steps: [
      'Choose your product photos, many at once. The names come from the file names.',
      'Add price, MRP, code, sizes and category by hand, or paste them as a table from Excel.',
      'Under Design and download enter your shop, logo and WhatsApp number and choose 1, 2, 4, 6 or 9 products on a page or a list.',
      'Download the PDF, or pictures of all pages for WhatsApp.',
    ],
    about:
      'Each photo is made smaller on your device (at most 1,100 pixels on the longer side), so a catalogue with 200 products stays small enough to send and works on a simple phone. Up to 500 products fit in one catalogue. The PDF comes in A4, square or tall phone size, with a cover, page numbers, categories on their own pages and photos at about 150 dots per inch. When a price is below the MRP, the MRP is crossed out and the discount is shown in full percent, rounded down. With your WhatsApp number every product in the PDF gets an order button that opens a chat with the name, code and price already typed, and the cover gets a QR code. Products, photos and design are saved in this browser until you delete them. The tool does not host your catalogue on a web address, and it does not remove photo backgrounds.',
    faq: [
      { q: 'How do I make a catalogue for WhatsApp?', a: 'Choose your photos here, add names and prices, and send the finished PDF in a WhatsApp chat. For a status or a group you can save every page as a picture instead: the tall phone size fits a status.' },
      { q: 'Can I add prices for many products at once?', a: 'Yes. Paste a table from Excel or Google Sheets with columns such as Name, Price, MRP, Code and Sizes. If a photo has the code as its file name, for example K101.jpg, it is put with the right product.' },
      { q: 'Can I make a catalogue without prices?', a: 'Yes. Switch off Show prices and the same catalogue comes out without them, for example for new customers. Switch it on again and nothing is lost.' },
      { q: 'Are my photos uploaded?', a: 'No. The photos stay on your phone or computer and the PDF is made there. If you clear the browser data they are gone, so save the backup file, which holds products and photos.' },
      { q: 'Does the order button take payments or orders by itself?', a: 'No. It opens WhatsApp with a message to your number, and your customer presses send. You agree on payment and delivery in the chat.' },
    ],
  },
  {
    slug: 'staff-attendance-salary',
    name: 'Staff Attendance and Salary',
    title: 'Staff Attendance and Salary Calculator (Haazri)',
    description: 'Mark staff attendance with one tap a day, note advances and overtime, and get the salary of the month with a slip for WhatsApp.',
    icon: 'calendar-check',
    also: ['india'],
    isNew: true,
    keywords: [
      'staff attendance', 'attendance register', 'employee attendance', 'salary calculator with attendance', 'haazri register', 'hajri', 'staff haziri', 'staff salary calculator', 'karigar ka hisab', 'majdur ka hisab', 'labour attendance', 'daily wages calculator', 'pagar book', 'khatabook staff', 'advance salary', 'overtime calculator', 'maid salary', 'driver salary', 'monthly attendance sheet excel',
      'हाज़िरी रजिस्टर', 'स्टाफ की हाजिरी', 'सैलरी का हिसाब', 'मज़दूर का हिसाब', 'कारीगर का हिसाब', 'दिहाड़ी का हिसाब',
    ],
    steps: [
      'Add each person with their pay by the month, day or hour and the weekly day off.',
      'Tap Present, Absent, Half day, Paid leave or Week off each day, and add overtime hours.',
      'Write down advances and salary payments under Person.',
      'Send the slip on WhatsApp, or save the attendance and salaries of the month as an Excel file.',
    ],
    about:
      'You choose how one day of a monthly salary is counted: divided by the days of the month, always by 30, or by the working days without weekly days off. For 12,000 rupees in a month with 31 days and 4 Sundays off that is about 387, 400 or 444 rupees a day. Whoever worked the whole month gets the full pay minus the days missed. Whoever joined, left or missed more than half of the month gets the days that count times the pay of a day, and the result is rounded to a full rupee. Work on a weekly day off comes on top, half days count half, and overtime has its own rate. What is left or was paid ahead moves to the next month. The tool does not work out PF, ESI or tax and does not replace the registers that labour laws may ask from you.',
    faq: [
      { q: 'How is the salary worked out for absent days?', a: 'The monthly pay is divided by the days of the month, by 30 or by the working days, whichever you choose, and each absent day cuts that amount. A half day cuts half. Paid leave and weekly days off are not cut.' },
      { q: 'Should I divide the salary by 26, 30 or the days of the month?', a: 'All three are in use, so agree on one with your staff before you start. Dividing by 26 or 27 is the rule with working days: a day off is cut more, but a worked Sunday also pays more. For the minimum wage and in larger companies the law of your state decides.' },
      { q: 'What happens when I give an advance?', a: 'Enter it under Person with the date. It is taken off what you still have to pay. If the advance is larger than the salary, the rest is carried to the next month by itself.' },
      { q: 'Can my staff see the attendance or mark it themselves?', a: 'No. Everything is on your device, without login or location. You can send each person their slip with the marks of every day, so that they can check it.' },
      { q: 'Where is the data and how do I move it to a new phone?', a: 'Only in this browser. Save the backup file under Staff and rules, send it to the new phone and open it there. If you clear the browser data without a backup, the register is gone.' },
    ],
  },
]);
