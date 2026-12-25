import type { SeoFile } from '../types';

export default {
  'weekly-planner-maker': {
    title: 'Printable Weekly Planner Maker (Hindi and English)',
    steps: [
      'Pick a template: Seven columns, Rows and side boxes, or Hourly grid.',
      'Tick Print dates and choose Any day in the first week and the Number of weeks, or untick it for a blank "Week of" line.',
      'Type your own headings under Extra boxes, or set First hour and Last hour for the hourly grid.',
      'Choose A4, A5, A3 or US Letter and press Download PDF.',
    ],
    faq: [
      { q: 'Can I print a whole year?', a: 'Yes. Turn on dates, pick a day in the first week and set the number of weeks to 52 or 53.' },
      { q: 'Can the day names be in Hindi or Marathi?', a: 'Yes. Set Language to हिन्दी or मराठी and the day and month names change. Your title and box headings print exactly as you type them.' },
    ],
    more: [
      {
        h: 'Which weekly layout to print',
        p: [
          'On A4, the first and third templates print in landscape and the second in portrait.',
        ],
        table: {
          head: ['Template', 'What is on the page', 'Suits'],
          rows: [
            ['Seven columns', 'A column of tick boxes per day, weekends in a second colour, your boxes along the bottom', 'Homework and to-do lists'],
            ['Rows and side boxes', 'One ruled strip per day, your boxes on the right', 'Diary notes, meal plans'],
            ['Hourly grid', 'A line per hour with a dashed half-hour mark', 'Shifts, classes, appointments'],
          ],
        },
      },
      {
        h: 'How tall is one hour on the grid',
        p: [
          'The hours share the height of the sheet, so a shorter day gives more room to write. On A4, 9 am to 6 pm leaves 18 mm per hour, 7 am to 9 pm about 11.6 mm, and a full 24 hours only 6.8 mm. For a round-the-clock duty roster, print on A3.',
        ],
      },
    ],
  },
  'flyer-maker': {
    title: 'Flyer and Pamphlet Maker (A4, A5, A6)',
    steps: [
      'Load a sample under Start from a business, or type your Business name and Headline.',
      'Fill in Offer and list your services, one per line, up to eight lines.',
      'Add Phone, Address and, if you like, a Link for a QR code.',
      'Set Size to A5, A4 or A6, pick colours and press Download PDF.',
    ],
    faq: [
      { q: 'What size is a normal pamphlet?', a: 'A5 is the most common size for handing out, and two fit on one A4 sheet. A6 is cheaper for large runs.' },
      { q: 'How do I print two A5 flyers on one A4 sheet?', a: 'Open the A5 PDF in Adobe Reader, enter 1,1 as the page range and choose 2 pages per sheet. The same page prints twice side by side, ready to cut.' },
    ],
    more: [
      {
        h: 'How many flyers you get from one A4 sheet',
        p: [
          'One cut across the middle turns A4 into two A5 flyers, a second cut gives four A6.',
        ],
        table: {
          head: ['Size', 'Millimetres', 'Flyers per A4 sheet', 'Sheets for 1,000 flyers'],
          rows: [
            ['A4', '210 × 297', '1', '1,000'],
            ['A5', '148 × 210', '2', '500'],
            ['A6', '105 × 148', '4', '250'],
          ],
        },
      },
      {
        h: 'What to write on a pamphlet',
        p: [
          'People look at a handout for a few seconds, so one clear promise beats a list of everything. A weak headline says "Best coaching institute". A stronger one says "Maths and Science tuition, Classes 6 to 10". Name the area you serve, for example "Serving Baner, Aundh and Kothrud, Pune", and give the offer an end date, because an open offer gives nobody a reason to call today.',
        ],
      },
    ],
  },
  'notice-maker': {
    title: 'Notice Maker: Society, School and Office Format',
    steps: [
      'Choose a sample under Start from a notice, for example Society meeting or हिन्दी सूचना.',
      'Edit Organisation, Date, Reference number, Subject and Message.',
      'Enter the name and post in Signed by, and add a signature image if you have one.',
      'Set Text size from 10 to 40 pt, check the preview and press Download PDF.',
    ],
    faq: [
      { q: 'What should a formal notice include?', a: 'The issuing body, a date and reference number, a clear subject, what is happening with the time and place, and the name and role of the person who signed it.' },
      { q: 'How do I write a notice in Hindi?', a: 'Type the text in Hindi and set Labels to हिन्दी. The date label then prints as दिनांक. The Hindi sample gives you a ready annual meeting notice to edit.' },
      { q: 'What size should a notice board print be?', a: 'A4 with 16 pt text is readable at arm\'s length. For a gate or lift lobby, where people read while walking, use A3 or raise Text size and keep the message to a few lines.' },
    ],
    more: [
      {
        h: 'Water shutdown notice: a sample you can copy',
        p: [
          'Subject: Water supply will be off on Tuesday.',
          'The overhead tank will be cleaned on Tuesday between 10:00 am and 4:00 pm. There will be no water supply during this time. Please store enough water in advance.',
          'Each sentence answers one question a resident will ask: what, when, and what do I need to do.',
        ],
      },
      {
        h: 'Mistakes that bring people to the office door',
        p: [
          '"Tomorrow" on a sheet that hangs for three days means nothing, so write the day and the date. Give both a start and an end time. Name a phone number or a person for questions, and take the paper down when the event is over.',
        ],
      },
    ],
  },
  'poster-maker': {
    title: 'Poster Maker: A4, A3 and Social Media Sizes',
    steps: [
      'Start from an idea such as Music night, Shop sale or हिन्दी, or type your own Headline.',
      'Fill in Date, Time, Place and Call to action, and add a photo if you have one.',
      'Click through the five templates, from Colour blocks to Retro, and choose a colour theme.',
      'Choose Size and Orientation, then press Download PDF for print or PNG for a phone.',
    ],
    faq: [
      { q: 'Which size should I use for social media?', a: 'Square for posts and "Phone screen (9:16)" for stories. Download the PNG for both.' },
      { q: 'Can I make a poster in Hindi?', a: 'Yes. Choose हिन्दी under Start from an idea for a blood donation camp sample, or type Hindi in any field. In the PDF, Hindi letters are stored as a sharp picture.' },
      { q: 'How do I make a poster larger than A3?', a: 'Download the A3 PDF and ask the shop to scale it: A2 is 141% and A1 is 200%. English text and shapes stay sharp, but a photo you added will look softer.' },
    ],
    more: [
      {
        h: 'Poster sizes in mm and pixels',
        p: [
          'These are the page size and the PNG size you get for each choice, in portrait.',
        ],
        table: {
          head: ['Size', 'Print size', 'PNG in pixels', 'Use'],
          rows: [
            ['A4', '210 × 297 mm', '1654 × 2339', 'Notice boards, shop doors'],
            ['A3', '297 × 420 mm', '2339 × 3307', 'Walls and event venues'],
            ['US Letter', '216 × 279 mm', '1700 × 2200', 'Printers in the USA'],
            ['Square', '140 × 140 mm', '1102 × 1102', 'Posts and WhatsApp groups'],
            ['Phone screen', '101 × 180 mm', '797 × 1417', 'Stories and status'],
          ],
        },
      },
    ],
  },
  'address-label-maker': {
    title: 'Address Label Maker for A4 Sticker Sheets',
    steps: [
      'Paste your Addresses with an empty line between them.',
      'Set Copies of each to 1 for a mailing list, or higher for your own address.',
      'Choose the Label sheet that matches your stickers and enter Labels already used.',
      'Press Download PDF and print it at Actual size.',
    ],
    faq: [
      { q: 'How do I avoid wasting a sticker sheet?', a: 'Turn on label outlines, print one page on plain paper at 100% scale and hold it against the sticker sheet. If it lines up, turn the outlines off and print.' },
      { q: 'How do I print the same return address on a whole sheet?', a: 'Leave one address in the box and set Copies of each to the number of stickers, such as 21 or 24. The PDF then fills one full sheet with it.' },
      { q: 'Can I paste addresses from Excel?', a: 'Yes, if each address is a block of lines with an empty line after it. In Excel, a formula such as =A2&CHAR(10)&B2&CHAR(10)&C2&CHAR(10) puts name, street and city on separate lines.' },
    ],
    more: [
      {
        h: 'Label sheet sizes and matching Avery codes',
        p: [
          'Check the size printed on your packet, then pick the same row in the tool.',
        ],
        table: {
          head: ['Labels per sheet', 'Label size', 'Grid', 'Avery code of that size'],
          rows: [
            ['21 on A4', '63.5 × 38.1 mm', '3 × 7', 'L7160'],
            ['24 on A4', '63.5 × 33.9 mm', '3 × 8', 'L7159'],
            ['14 on A4', '99.1 × 38.1 mm', '2 × 7', 'L7163'],
            ['8 on A4', '99.1 × 67.7 mm', '2 × 4', 'L7165'],
            ['30 on Letter', '2⅝ × 1 in', '3 × 10', '5160'],
            ['10 on Letter', '4 × 2 in', '2 × 5', '5163'],
          ],
        },
      },
    ],
  },
  'business-card-maker': {
    title: 'Visiting Card Maker: Front, Back and Print Sheet',
    steps: [
      'Enter Name, Job title, Company, Phone and Email, and a Tagline for the back.',
      'Compare Split, Corner, Minimal serif and Dark rings, and upload a logo if you have one.',
      'Set Card size, and choose Print sheet for a home printer or Single card for a print shop.',
      'Press Download PDF, print double-sided and cut along the marks.',
    ],
    faq: [
      { q: 'How do I print both sides?', a: 'Print the two-page sheet double-sided at 100% scale. The grid is centred, so the backs line up when flipped on either edge.' },
      { q: 'Can the QR code save my number to a phone?', a: 'Yes. Put contact text in the QR field instead of a link, for example MECARD:N:Ananya Sharma;TEL:+919876543210;; and most phone cameras offer to save it. A plain tel: link only opens the dialler.' },
    ],
    more: [
      {
        h: 'Visiting card size in mm and inches',
        table: {
          head: ['Card size', 'Inches', 'Where it is common', 'Cards on one A4 sheet'],
          rows: [
            ['89 × 51 mm', '3.5 × 2', 'India, USA, Canada', '10'],
            ['90 × 54 mm', '3.54 × 2.13', 'India, Hong Kong, China', '10'],
            ['85 × 55 mm', '3.35 × 2.17', 'Most of Europe, fits a wallet like a bank card', '10'],
            ['64 × 64 mm', '2.52 × 2.52', 'Square cards', '12'],
          ],
        },
      },
      {
        h: 'How many sheets for 100 cards',
        p: [
          'At 10 cards per sheet, 100 cards need 10 sheets of A4. Buy board of 250 to 300 gsm: normal 80 gsm copier paper bends in a pocket. Many home printers stop at about 220 gsm, so check the manual before you order thick board.',
        ],
      },
    ],
  },
  'event-ticket-maker': {
    title: 'Event Ticket Maker with Numbers and QR Code',
    steps: [
      'Enter Event name, Date, Time, Price and Venue.',
      'Under Numbering, set How many tickets, First number and a Prefix such as MN-.',
      'Pick Clean, Night show or Vintage and decide whether the stub gets a QR code.',
      'Press Download PDF, print, and cut along the dashed lines.',
    ],
    faq: [
      { q: 'Does the QR code stop copied tickets?', a: 'Not by itself. It only stores the event and number. Mark each number as used when it is scanned, so a second copy is noticed.' },
      { q: 'Can I print more tickets later without repeating numbers?', a: 'Yes. If the first batch ended at MN-250, set First number to 251 for the next batch and leave the prefix the same.' },
      { q: 'What is the size of one ticket?', a: '180 × 62 mm, of which the tear-off stub is 46 mm wide. That fits four tickets below each other on A4 or US Letter.' },
    ],
    more: [
      {
        h: 'Sheets and numbers for common event sizes',
        p: [
          'Numbers always have at least three digits, and more when the last ticket needs them, so a printed list sorts correctly.',
          'Give each seller one unbroken range, for example 001 to 050, and note it down. The stubs you keep then show at a glance who still owes money.',
        ],
        table: {
          head: ['Tickets', 'A4 sheets', 'First to last with prefix MN-'],
          rows: [
            ['50', '13', 'MN-001 to MN-050'],
            ['100', '25', 'MN-001 to MN-100'],
            ['250', '63', 'MN-001 to MN-250'],
            ['500', '125', 'MN-001 to MN-500'],
            ['1,000', '250', 'MN-0001 to MN-1000'],
          ],
        },
      },
    ],
  },
  'name-badge-maker': {
    title: 'Name Badge Maker: Print a Whole Guest List',
    steps: [
      'Paste your list under People, one line each: Name | Role | Company.',
      'Type the Event name and, if you want, a small line such as "Hello, my name is".',
      'Choose Top band, Side strip or Initials and the Badge size of your holders.',
      'Tick Mark a lanyard slot if you will punch the cards, then press Download PDF.',
    ],
    faq: [
      { q: 'What if someone has no role or company?', a: 'Leave it out. "Meera Joshi | Speaker" or just "Meera Joshi" works, and the name grows to use the free space.' },
      { q: 'Can I copy names straight from Excel or Google Sheets?', a: 'Cells copied from a sheet are separated by tabs, and this list needs a vertical bar. Join them first with a formula such as =A2&" | "&B2&" | "&C2 and copy that column.' },
    ],
    more: [
      {
        h: 'Name badge sizes and badges per sheet',
        table: {
          head: ['Badge size', 'Shape', 'Badges on A4', 'Sheets for 100 guests'],
          rows: [
            ['86 × 54 mm', 'ID card holder', '10', '10'],
            ['90 × 60 mm', 'Common event holder', '8', '13'],
            ['100 × 70 mm', 'Large, landscape', '4', '25'],
            ['70 × 100 mm', 'Portrait, for lanyards', '4', '25'],
          ],
        },
      },
      {
        h: 'Before you print the full list',
        p: [
          'Print one sheet and slide a badge into the holder: some holders sold as 90 × 60 mm measure that outside, not inside. Sort the list by first name so that the desk finds a badge quickly, and add four lines with only a role, such as "Volunteer", for people who turn up without registering.',
        ],
      },
    ],
  },
  'price-tag-maker': {
    title: 'Price Tag Maker with MRP and Discount',
    steps: [
      'List your Items, one per line: Item | Price | Old price | Code.',
      'Set Currency, Old price label (MRP by default), Shop name and Copies of each.',
      'Choose Clean, Sale burst or Boutique and a Tag size.',
      'Press Download PDF, print on card and cut along the dashed lines.',
    ],
    faq: [
      { q: 'How is the discount calculated?', a: 'It is the drop from the old price to the new one, as a percentage of the old price, rounded to a whole number. 1,299 to 899 shows 31%.' },
      { q: 'Can I leave out the old price?', a: 'Yes. Leave that place empty but keep the bars if a code follows, for example "Canvas tote | 249 | | TB-007". The tag then shows no saving.' },
      { q: 'Can the price be words instead of a number?', a: 'Yes. The currency sign is added only to plain numbers, so "From ₹499" or "2 for ₹300" prints exactly as typed.' },
    ],
    more: [
      {
        h: 'Tag sizes and tags per A4 sheet',
        p: [
          'For 40 kurtas with two tags each on the 50 × 80 mm size you need 80 tags, so 9 sheets. The string hole mark appears only on upright tags; shelf labels and small stickers have none.',
        ],
        table: {
          head: ['Tag size', 'Use', 'Tags per A4 sheet'],
          rows: [
            ['50 × 30 mm', 'Small stickers, jewellery, toys', '27'],
            ['40 × 60 mm', 'Small hang tag', '16'],
            ['90 × 40 mm', 'Shelf edge label', '14'],
            ['50 × 80 mm', 'Clothing hang tag', '9'],
            ['90 × 130 mm', 'Counter display card', '4'],
          ],
        },
      },
    ],
  },
  'qr-menu-card': {
    title: 'QR Code Menu Card Maker for Restaurants',
    steps: [
      'Paste the web address of your menu into Link to your menu.',
      'Enter Restaurant name, Tagline and, if guests ask for it, Wi-Fi details.',
      'Pick Modern, Garden or Chalkboard and a Card size.',
      'Set Layout to A4 sheet for several cards per page and press Download PDF.',
    ],
    faq: [
      { q: 'Can I change the menu later without printing again?', a: 'Yes, if you keep the same web address and update the page or file behind it. A new address needs a new card.' },
      { q: 'What link should the QR code open?', a: 'Any address that opens without a login: a page on your site, or a PDF in Google Drive shared as "Anyone with the link". Test it on a phone that is not signed in to your account.' },
    ],
    more: [
      {
        h: 'How big should a menu QR code be',
        p: [
          'A code scans well from about ten times its own width. These sizes are measured on cards made with the Modern design.',
          'Long links give a finer pattern that is harder to read, so use a short address. Matt lamination is safer than gloss, because reflections from ceiling lights can hide part of the code.',
        ],
        table: {
          head: ['Card', 'QR code width', 'Scan distance', 'Cards per A4 sheet'],
          rows: [
            ['A6', '38 mm', 'About 40 cm, one table', '4'],
            ['A5', '53 mm', 'About 50 cm, a counter', '1'],
            ['A4', '76 mm', 'About 75 cm, a wall or window', '1 (choose One card)'],
          ],
        },
      },
    ],
  },
  'restaurant-menu-maker': {
    title: 'Restaurant Menu Card Maker with Veg and Non-Veg',
    steps: [
      'Enter the restaurant Name, Tagline and Footer note.',
      'Type the menu under Dishes: a line starting with # opens a section, every other line is a dish.',
      'Choose Bistro, Modern, Elegant or Chalkboard, one or two Columns, and the Text size.',
      'Check the page count under the preview and press Download PDF.',
    ],
    faq: [
      { q: 'How do I add the veg or non-veg mark?', a: 'Put [v] or [n] after the dish name, for example "Paneer tikka [v] | Smoky cottage cheese | 260".' },
      { q: 'How do I show half and full plate prices?', a: 'Write both numbers in the price field, for example "Dal makhani [v] | 160/280". The currency sign is put in front once, and a note such as "Half / Full" can follow the section name after a bar.' },
    ],
    more: [
      {
        h: 'What to type and what prints',
        table: {
          head: ['You type', 'The menu shows'],
          rows: [
            ['# Starters', 'A section heading'],
            ['# Thalis | 12 to 3 pm', 'A heading with the note "12 to 3 pm" under it'],
            ['Paneer tikka [v] | Smoky cottage cheese | 260', 'Green mark, name, ₹260, description below'],
            ['Jeera rice [v] | 150', 'Green mark, name and ₹150, no description'],
            ['Grilled fish [n] | Lemon butter | 520', 'Red-brown mark, name, ₹520, description below'],
          ],
        },
      },
      {
        h: 'Getting a long menu onto one page',
        p: [
          'Two columns and a Text size of 10 to 11 pt hold the most dishes on A4. Drop descriptions for plain items such as roti or rice, since a dish without one takes a single line. If the last page holds only a few dishes, reduce Text size by half a point before you cut anything.',
        ],
      },
    ],
  },
  'email-signature-generator': {
    title: 'HTML Email Signature Generator for Gmail, Outlook',
    faq: [
      { q: 'Why does the logo need a web link?', a: 'Many mail apps block or strip pictures embedded in a signature. A picture hosted on your own site with an https link is shown more reliably.' },
      { q: 'Why does my signature look different on the phone?', a: 'The Gmail app has its own mobile signature, which is plain text without links or logo. Mail sent from Gmail in a browser uses the one you pasted there.' },
      { q: 'Should I use Copy signature or Copy HTML?', a: 'Copy signature copies the finished look, for pasting into Gmail or Outlook. Copy HTML copies the code, for systems such as a CRM or newsletter tool that ask for HTML source.' },
    ],
    more: [
      {
        h: 'Where to paste the signature',
        p: [
          'In Gmail, also pick the new signature under "Signature defaults" for new messages and for replies, or it will never appear.',
        ],
        table: {
          head: ['Mail app', 'Where to find the setting'],
          rows: [
            ['Gmail in a browser', 'Gear icon, See all settings, General, Signature, then Save Changes at the bottom'],
            ['Outlook on the web', 'Settings, Mail, Compose and reply'],
            ['Classic Outlook for Windows', 'File, Options, Mail, Signatures'],
            ['Apple Mail', 'Settings, Signatures; untick "Always match my default message font"'],
          ],
        },
      },
      {
        h: 'How long a signature should be',
        p: [
          'Name, job title, company, phone and one web link are enough: four to six lines. A logo about 100 px wide looks sharp if the file behind the link is 200 px wide. Send a test to yourself and read it in dark mode, where dark blue text can become hard to see.',
        ],
      },
    ],
  },
  'derivative-calculator': {
    title: 'Derivative Calculator with Steps',
    steps: [
      'Type the function in f(x) =, for example x^2 * sin(x) or (3x^2+1)^5.',
      'Choose the Order, from 1st to 4th, and change Variable if you do not use x.',
      'Enter a point under Evaluate at to get the slope there, or clear it.',
      'Read the rules used under Step by step and press Copy derivative.',
    ],
    faq: [
      { q: 'Which log does "log" mean?', a: 'log(x) is base 10 and ln(x) is the natural logarithm. log2(x) is available as well.' },
      { q: 'Can it differentiate with letters as constants?', a: 'Yes. Every letter except the variable is treated as a constant, so a*x^2 gives 2a·x and x^n gives n·x^(n − 1). Set Variable to t for a function of time.' },
    ],
    more: [
      {
        h: 'Derivative formulas to learn first',
        p: [
          'The trigonometric rows hold only when x is in radians. The most common slip is to forget the inner derivative: (3x² + 1)⁵ gives 5(3x² + 1)⁴ times 6x, which is 30x(3x² + 1)⁴.',
        ],
        table: {
          head: ['f(x)', 'f′(x)', 'Type it as'],
          rows: [
            ['xⁿ', 'n·xⁿ⁻¹', 'x^n'],
            ['1/x', '−1/x²', '1/x'],
            ['√x', '1/(2√x)', 'sqrt(x)'],
            ['eˣ', 'eˣ', 'e^x'],
            ['aˣ', 'aˣ·ln a', 'a^x'],
            ['ln x', '1/x', 'ln(x)'],
            ['sin x', 'cos x', 'sin(x)'],
            ['cos x', '−sin x', 'cos(x)'],
            ['tan x', 'sec² x', 'tan(x)'],
            ['sin⁻¹ x', '1/√(1 − x²)', 'asin(x)'],
            ['tan⁻¹ x', '1/(1 + x²)', 'atan(x)'],
            ['x·ln x', 'ln x + 1', 'x*ln(x)'],
          ],
        },
      },
    ],
  },
  'equation-solver': {
    title: 'Equation Solver with Steps: Quadratic, Cubic',
    steps: [
      'Type the whole equation in Equation to solve, for example x^2 - 5x + 6 = 0.',
      'For equations with sin, e^x or a root, set Search from and Search to.',
      'Read the solutions and the working under Step by step.',
      'Look at the graph: the curve crosses zero at each real solution.',
    ],
    faq: [
      { q: 'Why did it miss a solution of my trigonometric equation?', a: 'Equations with sin, cos, e^x or logarithms are searched only between the two limits shown. Many of them have endless solutions, so widen the range to list more.' },
      { q: 'Can it solve two equations with two unknowns?', a: 'No, this page takes one equation in one unknown. For x + y = 10 and x − y = 2 together, use the System of Equations Solver.' },
    ],
    more: [
      {
        h: 'What the discriminant tells you',
        p: [
          'For ax² + bx + c = 0 the discriminant is D = b² − 4ac. Its sign decides how many real solutions there are, before you solve anything.',
          'D is a perfect square exactly when a quadratic with whole-number coefficients can be factorised by splitting the middle term. If D is 8 or 20, stop looking for factors and use the formula.',
        ],
        table: {
          head: ['Equation', 'D', 'Solutions'],
          rows: [
            ['x² − 5x + 6 = 0', '1', 'Two fractions or whole numbers: 2 and 3'],
            ['x² − 2x − 1 = 0', '8', 'Two irrational: 1 − √2 and 1 + √2'],
            ['x² − 6x + 9 = 0', '0', 'One repeated: 3'],
            ['x² + 2x + 5 = 0', '−16', 'None real, two complex: −1 ± 2i'],
          ],
        },
      },
    ],
  },
  'integral-calculator': {
    title: 'Definite Integral Calculator with Graph',
    steps: [
      'Type the function in f(x) =, for example x^2 - 2x.',
      'Enter Lower limit a and Upper limit b; pi/2, e, inf and -inf are allowed.',
      'Compare the integral with the total area, which counts every part as positive.',
      'Change Intervals for the rule comparison to see the trapezoidal and Simpson errors shrink.',
    ],
    faq: [
      { q: 'Does it give the antiderivative as a formula?', a: 'No. It calculates the numeric value of a definite integral, which also works for functions like e^(-x^2) that have no elementary antiderivative.' },
      { q: 'Why is the integral of sin x from 0 to 2π zero?', a: 'The hill above the axis and the valley below cancel out. The figure "Total area" adds both as positive and gives 4.' },
    ],
    more: [
      {
        h: 'Definite integrals worth knowing',
        p: [
          'Not every area is finite. For 1/x from 0 to 1 the page answers "Does not settle", because the area under that curve grows without limit as you move towards 0. Yet 1/x² from 1 to infinity is exactly 1: that curve falls fast enough.',
        ],
        table: {
          head: ['Integral', 'Limits', 'Value'],
          rows: [
            ['x²', '0 to 3', '9'],
            ['sin x', '0 to π', '2'],
            ['1/x', '1 to e', '1'],
            ['ln x', '0 to 1', '−1'],
            ['1/(1 + x²)', '0 to 1', 'π/4 ≈ 0.7854'],
            ['√(4 − x²)', '−2 to 2', '2π ≈ 6.2832 (half a circle of radius 2)'],
            ['1/x²', '1 to ∞', '1'],
            ['e^(−x²)', '−∞ to ∞', '√π ≈ 1.7725'],
          ],
        },
      },
    ],
  },
  'limit-calculator': {
    steps: [
      'Type the function in f(x) =, for example sin(x)/x.',
      'Enter the point in x approaches, or inf for infinity.',
      'Choose Both sides, From the left or From the right.',
      'Compare the limit with the table Values close to the point.',
    ],
    faq: [
      { q: 'Can I trust the result as a proof?', a: 'It is a numeric estimate, usually correct to many digits. For homework, use it to check an answer that you derived with algebra or L\'Hôpital\'s rule.' },
      { q: 'What does "Does not exist" mean here?', a: 'Either the two sides end at different values, as with |x|/x at 0, which gives −1 from the left and 1 from the right. Or the values never settle, as with sin(1/x) at 0.' },
    ],
    more: [
      {
        h: 'Standard limits for class 11 and 12',
        p: [
          'The sine and tangent rows need x in radians. In degrees, sin x / x tends to π/180, about 0.01745. For a fraction of two polynomials at infinity, only the highest powers matter: when they are equal, divide their coefficients, as in the last row of the table.',
        ],
        table: {
          head: ['Function', 'x approaches', 'Limit'],
          rows: [
            ['sin x / x', '0', '1'],
            ['tan x / x', '0', '1'],
            ['(1 − cos x) / x²', '0', '1/2'],
            ['(eˣ − 1) / x', '0', '1'],
            ['(aˣ − 1) / x', '0', 'ln a'],
            ['ln(1 + x) / x', '0', '1'],
            ['(1 + 1/x)ˣ', '∞', 'e ≈ 2.7183'],
            ['(x² − 4) / (x − 2)', '2', '4'],
            ['(3x² + x) / (2x² − 5)', '∞', '3/2'],
          ],
        },
      },
    ],
  },
  'area-calculator-shapes': {
    title: 'Area Calculator: All Shapes with Formula',
    steps: [
      'Choose a Shape from the list of 14.',
      'Enter its measurements, such as Parallel side a, Parallel side b and Height for a trapezium.',
      'Set the Unit you measured in.',
      'Read the area, the filled-in formula and the same area in ft², acres and hectares.',
    ],
    faq: [
      { q: 'How do I find the area of an irregular shape?', a: 'Split it into rectangles, triangles and circle parts, calculate each one here, and add the results.' },
      { q: 'Is a trapezoid the same as a trapezium?', a: 'In Indian and British books the shape with one pair of parallel sides is a trapezium. American books call it a trapezoid. The list shows both names.' },
    ],
    more: [
      {
        h: 'Area formulas of common shapes',
        p: [
          'In a parallelogram and a trapezium, the height is the straight distance between the parallel sides. Using the slanted side instead makes the area too large.',
        ],
        table: {
          head: ['Shape', 'Formula', 'Example'],
          rows: [
            ['Rectangle', 'length × width', '8 × 5 = 40'],
            ['Triangle', '½ × base × height', '½ × 10 × 6 = 30'],
            ['Triangle, three sides', '√(s(s − a)(s − b)(s − c)), s is half the perimeter', 'sides 7, 8, 9: 26.83'],
            ['Parallelogram', 'base × height', '9 × 5 = 45'],
            ['Trapezium', '½ × (a + b) × height', '½ × (10 + 6) × 4 = 32'],
            ['Rhombus, kite', '½ × diagonal 1 × diagonal 2', '½ × 8 × 6 = 24'],
            ['Circle', 'π × r²', 'r = 5: 78.54'],
            ['Ellipse', 'π × a × b', '8 and 5: 125.66'],
          ],
        },
      },
    ],
  },
  'circle-calculator': {
    title: 'Circle Calculator: Radius, Area, Circumference',
    steps: [
      'Under I know the, choose Radius, Diameter, Circumference or Area.',
      'Enter the Value; the other three appear at once.',
      'Drag Sector angle to get arc length, chord, sector and segment.',
      'Save the drawing with PNG or SVG if you need it for a worksheet.',
    ],
    faq: [
      { q: 'How do I find the radius from the circumference?', a: 'Divide the circumference by 2π. A circle with a circumference of 31.4 has a radius of about 5.' },
      { q: 'What is the area of a circle in terms of diameter?', a: 'It is π × d² ÷ 4. A 12 inch pizza has 113.1 square inches, while two 8 inch pizzas together have only 100.5.' },
    ],
    more: [
      {
        h: 'Circle area and circumference by diameter',
        p: [
          'The table works in any unit: cm gives cm², feet give square feet. Doubling the diameter doubles the circumference but makes the area four times as large, as 10 and 20 show. School books often take π as 22/7, which is about 0.04% too high.',
        ],
        table: {
          head: ['Diameter', 'Radius', 'Circumference', 'Area'],
          rows: [
            ['5', '2.5', '15.71', '19.63'],
            ['10', '5', '31.42', '78.54'],
            ['12', '6', '37.70', '113.10'],
            ['15', '7.5', '47.12', '176.71'],
            ['20', '10', '62.83', '314.16'],
            ['25', '12.5', '78.54', '490.87'],
            ['30', '15', '94.25', '706.86'],
            ['50', '25', '157.08', '1,963.50'],
            ['100', '50', '314.16', '7,853.98'],
          ],
        },
      },
    ],
  },
  'distance-midpoint-calculator': {
    title: 'Distance Formula and Midpoint Calculator',
    steps: [
      'Choose 2D or 3D under Dimensions.',
      'Enter both points in x₁, y₁, x₂ and y₂; fractions are fine.',
      'Type a ratio such as 1:2 in Divide the segment in the ratio.',
      'Read Distance, Midpoint and the dividing point, with the working below.',
    ],
    faq: [
      { q: 'Can I use this for GPS coordinates?', a: 'No. Latitude and longitude lie on a curved surface, so they need a great-circle formula. This tool works on a flat plane or in ordinary 3D space.' },
      { q: 'What is the Manhattan distance?', a: 'It is the way along a grid of streets: the horizontal gap plus the vertical gap. From (1, 2) to (7, 10) it is 6 + 8 = 14, while the straight line is 10.' },
    ],
    more: [
      {
        h: 'Section formula with an example',
        p: [
          'The point that divides the segment from (x₁, y₁) to (x₂, y₂) in the ratio m:n is ((m·x₂ + n·x₁)/(m + n), (m·y₂ + n·y₁)/(m + n)). Take (2, 3) and (8, −5) with the ratio 3:1. Then x = (3 × 8 + 1 × 2)/4 = 13/2 and y = (3 × (−5) + 1 × 3)/4 = −3, so the point is (13/2, −3). It lies closer to the second point, because m belongs to the part that starts at the first. The ratio 1:1 gives the midpoint, here (5, −1).',
        ],
      },
      {
        h: 'Distance formula in three dimensions',
        p: [
          'In space the gap in z joins the sum: d = √(Δx² + Δy² + Δz²). From (1, 2, 0) to (7, 10, 5) the gaps are 6, 8 and 5, so d = √(36 + 64 + 25) = √125 = 5√5, about 11.18.',
        ],
      },
    ],
  },
  'line-equation-calculator': {
    title: 'Equation of a Line Calculator (Two Points)',
    steps: [
      'Choose under I know: Two points, A point and the slope, Slope and y-intercept, or x- and y-intercepts.',
      'Fill in the boxes that appear; fractions such as 3/2 are allowed.',
      'Enter a point under Parallel and perpendicular lines through x and y.',
      'Compare the solid line with the two dashed lines in the graph.',
    ],
    faq: [
      { q: 'What is standard form?', a: 'It is Ax + By = C with whole numbers and A not negative, for example 3x − 2y = 2.' },
      { q: 'What happens with a vertical line?', a: 'Two points with the same x, such as (3, 1) and (3, 5), give x = 3. That line has no slope and no y-intercept, so it cannot be written as y = mx + b.' },
    ],
    more: [
      {
        h: 'Which form of the line equation to use',
        p: [
          'NCERT books write c instead of b for the y-intercept. To check any result, put both known points into it: each must make the two sides equal. A sign error in the slope passes the first point and fails at the second.',
        ],
        table: {
          head: ['You know', 'Start with', 'Example', 'Result'],
          rows: [
            ['Two points', '(y − y₁)/(y₂ − y₁) = (x − x₁)/(x₂ − x₁)', '(1, 2) and (4, −4)', 'y = −2x + 4'],
            ['A point and the slope', 'y − y₁ = m(x − x₁)', '(1, 2), m = 3/2', 'y = (3/2)x + 1/2'],
            ['Slope and y-intercept', 'y = mx + b', 'm = 3/2, b = −1', 'y = (3/2)x − 1'],
            ['Both intercepts', 'x/a + y/b = 1', 'a = 4, b = −1', 'y = (1/4)x − 1'],
          ],
        },
      },
    ],
  },
  'perimeter-calculator': {
    title: 'Perimeter Calculator: Formula for All Shapes',
    steps: [
      'Select a Shape, such as Rectangle, Circle or Regular polygon.',
      'Type the sides or radius it asks for.',
      'Set Unit to m, ft or any other listed unit.',
      'See the perimeter with its formula, and in other length units below.',
    ],
    faq: [
      { q: 'What is the difference between perimeter and area?', a: 'Perimeter is the length of the outline, measured in units such as metres. Area is the surface inside it, measured in square units.' },
      { q: 'What is the perimeter of a semicircle?', a: 'Half the circumference plus the straight edge: πr + 2r. With r = 5 cm that is 25.71 cm. Leaving out the 2r is the usual mistake.' },
    ],
    more: [
      {
        h: 'Perimeter formulas in one table',
        table: {
          head: ['Shape', 'Formula', 'Example', 'Perimeter'],
          rows: [
            ['Rectangle', '2 × (length + width)', '8 and 5', '26'],
            ['Square', '4 × side', '6', '24'],
            ['Triangle', 'a + b + c', '7, 8, 9', '24'],
            ['Circle', '2πr', 'r = 5', '31.42'],
            ['Sector', '2r + arc length', 'r = 6, 75°', '19.85'],
            ['Regular polygon', 'sides × side length', '6 sides of 4', '24'],
          ],
        },
      },
      {
        h: 'How much fencing for a 30 × 40 plot',
        p: [
          'A 30 × 40 ft plot has a boundary of 2 × (30 + 40) = 140 ft, which is 42.67 m. Three rounds of barbed wire therefore need 420 ft, plus some extra for knots and corners. Subtract the gate width before you order boundary wall or mesh.',
        ],
      },
    ],
  },
  'pythagorean-calculator': {
    title: 'Pythagoras Theorem Calculator with Steps',
    steps: [
      'Under Find, choose Hypotenuse c, Leg a or Leg b.',
      'Enter the two sides you know.',
      'Read the missing side, both acute angles, the area and the perimeter.',
      'Follow the squares under Step by step to check your own working.',
    ],
    faq: [
      { q: 'Which side is the hypotenuse?', a: 'It is the longest side, opposite the 90° angle. It is always labelled c here.' },
      { q: 'Why does it say my sides are not possible?', a: 'The hypotenuse must be longer than either leg. If you look for a leg and enter a hypotenuse of 5 with a leg of 7, no right triangle has those sides.' },
    ],
    more: [
      {
        h: 'Pythagorean triples list',
        p: [
          'These sets of whole numbers form exact right triangles. Multiples work too, such as 6, 8, 10.',
          'Masons use 3, 4, 5 to set out a corner: measure 3 ft along one wall and 4 ft along the other. If the diagonal between the marks is exactly 5 ft, the corner is square.',
        ],
        table: {
          head: ['Leg a', 'Leg b', 'Hypotenuse c', 'Check'],
          rows: [
            ['3', '4', '5', '9 + 16 = 25'],
            ['5', '12', '13', '25 + 144 = 169'],
            ['8', '15', '17', '64 + 225 = 289'],
            ['7', '24', '25', '49 + 576 = 625'],
            ['20', '21', '29', '400 + 441 = 841'],
            ['9', '40', '41', '81 + 1,600 = 1,681'],
          ],
        },
      },
    ],
  },
  'slope-calculator': {
    title: 'Slope Calculator: Gradient, Angle and Grade',
    steps: [
      'Enter the first point in x₁ and y₁ and the second in x₂ and y₂.',
      'Read Slope m as a fraction and a decimal.',
      'Use Angle with the x-axis and Grade for roads, ramps and roofs.',
      'Follow rise, run and the division under Step by step.',
    ],
    faq: [
      { q: 'What is the slope of a vertical line?', a: 'It is undefined, because the run is 0 and you cannot divide by zero. The equation is simply x = a constant.' },
      { q: 'Does it matter which point I enter first?', a: 'No. Swapping the points changes the sign of both rise and run, and the two minus signs cancel. Mixing them, such as y₂ − y₁ over x₁ − x₂, gives the wrong sign.' },
    ],
    more: [
      {
        h: 'Slope to degrees and percent table',
        p: [
          'For a real slope, enter (0, 0) as the first point and the run and rise as the second.',
          'A 100% grade is not vertical: it means one metre up for every metre forward.',
        ],
        table: {
          head: ['Rise : run', 'Percent grade', 'Angle', 'Typical use'],
          rows: [
            ['1 : 20', '5%', '2.86°', 'Gentle path'],
            ['1 : 12', '8.33%', '4.76°', 'Common wheelchair ramp limit'],
            ['1 : 10', '10%', '5.71°', 'Steep road'],
            ['1 : 6', '16.67%', '9.46°', 'Short car ramp'],
            ['1 : 4', '25%', '14.04°', 'Low pitched roof'],
            ['1 : 2', '50%', '26.57°', 'Tiled roof'],
            ['1 : 1', '100%', '45°', 'Very steep bank'],
          ],
        },
      },
    ],
  },
  'triangle-calculator': {
    title: 'Triangle Calculator: Sides, Angles, Area',
    steps: [
      'Choose What do you know, for example SSS: three sides.',
      'Enter the three values; angles are in degrees.',
      'Read the missing sides and angles, the area and the triangle type.',
      'Check heights, medians and both radii in the table, or save the drawing as PNG.',
    ],
    faq: [
      { q: 'Which angle belongs to which side?', a: 'Each angle is opposite the side with the same letter: angle A faces side a, B faces b and C faces c.' },
      { q: 'Why are three angles not enough?', a: 'They fix the shape but not the size. A triangle with 60°, 60° and 60° can have sides of 1 cm or 1 km, so at least one side must be known.' },
    ],
    more: [
      {
        h: 'Which rule solves which triangle',
        p: [
          'SSA, the last case in the table, is ambiguous because side a can swing to two positions. If a is at least as long as b, only one triangle remains. If a is shorter than b × sin A, here 5.79, it cannot reach the third side and no triangle exists.',
        ],
        table: {
          head: ['Known', 'Use first', 'Example', 'Result'],
          rows: [
            ['SSS', 'Law of cosines', '7, 9, 11', 'A = 39.40°, B = 54.70°, C = 85.90°'],
            ['SAS', 'Law of cosines', 'b = 9, c = 11, A = 40°', 'a = 7.09'],
            ['ASA, AAS', 'Third angle, then law of sines', 'A = 50°, B = 60°', 'C = 70°'],
            ['SSA', 'Law of sines', 'a = 7, b = 9, A = 40°', 'Two triangles, B = 55.73° or 124.27°'],
          ],
        },
      },
    ],
  },
  'trigonometry-calculator': {
    title: 'Trigonometry Calculator: sin, cos, tan Values',
    steps: [
      'Choose Functions of an angle, type the Angle and set the Angle unit.',
      'Read the exact value and the decimal of all six functions.',
      'To go backwards, switch to Angle from a value and pick the Function.',
      'Enter the Value to get the principal angle and all angles up to 360°.',
    ],
    faq: [
      { q: 'Why is tan 90° undefined?', a: 'Tangent is sine divided by cosine, and the cosine of 90° is 0. Division by zero has no value, so the graph has a vertical asymptote there.' },
      { q: 'Why does sin 30 give −0.988 on my calculator?', a: 'It is set to radians. In radians, sin 30 is −0.988; in degrees, sin 30° is 0.5. Check for DEG or RAD on the display.' },
    ],
    more: [
      {
        h: 'Trigonometric values from 0° to 90°',
        p: [
          'School tables often write 1/√2 for √2/2 and 1/√3 for √3/3; both forms are equal. A way to remember the sine row: write 0, 1, 2, 3, 4, divide each by 4 and take the square root. Read that row backwards and you have the cosines.',
        ],
        table: {
          head: ['Ratio', '0°', '30°', '45°', '60°', '90°'],
          rows: [
            ['sin', '0', '1/2', '√2/2', '√3/2', '1'],
            ['cos', '1', '√3/2', '√2/2', '1/2', '0'],
            ['tan', '0', '√3/3', '1', '√3', 'undefined'],
            ['cosec', 'undefined', '2', '√2', '2√3/3', '1'],
            ['sec', '1', '2√3/3', '√2', '2', 'undefined'],
            ['cot', 'undefined', '√3', '1', '√3/3', '0'],
          ],
        },
      },
    ],
  },
  'unit-circle': {
    title: 'Unit Circle Chart: Radians, sin, cos, tan',
    steps: [
      'Drag the point around the circle, or move the slider below it.',
      'Keep Snap to 15° for exact values, or choose Any degree.',
      'Read the angle in degrees and radians and the point (cos θ, sin θ).',
      'Press Show next to a common angle, or save the picture with PNG or SVG.',
    ],
    faq: [
      { q: 'How do I convert degrees to radians?', a: 'Multiply by π and divide by 180. For example, 60° = 60π/180 = π/3.' },
      { q: 'Why does the unit circle have radius 1?', a: 'With radius 1 no division is needed: the height of the point is the sine itself and its horizontal position is the cosine. On a larger circle you would divide both by the radius.' },
    ],
    more: [
      {
        h: 'Signs of sin, cos and tan in each quadrant',
        table: {
          head: ['Quadrant', 'Angles', 'sin', 'cos', 'tan'],
          rows: [
            ['I', '0° to 90°', '+', '+', '+'],
            ['II', '90° to 180°', '+', '−', '−'],
            ['III', '180° to 270°', '−', '−', '+'],
            ['IV', '270° to 360°', '−', '+', '−'],
          ],
        },
      },
      {
        h: 'Finding a value beyond 90°',
        p: [
          'Take the angle to the nearest part of the horizontal axis, look up its value and add the sign of the quadrant. For 210° that reference angle is 30° and the quadrant is III, so sin 210° = −1/2, cos 210° = −√3/2 and tan 210° = √3/3. For 330° the reference angle is again 30°, but only the cosine is positive.',
        ],
      },
    ],
  },
  'volume-calculator-shapes': {
    title: 'Volume Calculator: Cylinder, Cone, Tank, Box',
    steps: [
      'Choose the Solid, for example Cylinder or Truncated cone.',
      'Enter the inside measurements and set the Unit.',
      'Read Volume, Surface area and the curved or side area.',
      'Find litres and gallons in the table Capacity in other units.',
    ],
    faq: [
      { q: 'How many litres is a cubic metre?', a: 'Exactly 1,000 litres. One litre is 1,000 cubic centimetres.' },
      { q: 'How do I calculate the litres in a round water tank?', a: 'Measure the inside radius and the water height in cm. A tank 100 cm across and 120 cm high has a radius of 50 cm, so it holds 942,478 cm³, which is 942 litres.' },
    ],
    more: [
      {
        h: 'Volume formulas of common solids',
        p: [
          'A cone holds one third of the cylinder around it, and a hemisphere two thirds of a cylinder of the same radius and height. A rectangular tank of 2 m × 1.5 m × 1.2 m has 3.6 m³, or 3,600 litres.',
        ],
        table: {
          head: ['Solid', 'Formula', 'Example in cm', 'Volume'],
          rows: [
            ['Box', 'l × w × h', '8, 5, 4', '160 cm³'],
            ['Cylinder', 'πr²h', 'r = 4, h = 10', '502.65 cm³'],
            ['Cone', 'πr²h / 3', 'r = 4, h = 9', '150.80 cm³'],
            ['Sphere', '4πr³ / 3', 'r = 6', '904.78 cm³'],
            ['Hemisphere', '2πr³ / 3', 'r = 6', '452.39 cm³'],
            ['Pyramid', 'l × w × h / 3', '6, 6, 8', '96 cm³'],
            ['Bucket', 'πh(R² + Rr + r²) / 3', 'R = 6, r = 4, h = 8', '636.70 cm³'],
          ],
        },
      },
    ],
  },
  'complex-number-calculator': {
    title: 'Complex Number Calculator: Polar Form, Roots',
    steps: [
      'Choose the Operation, such as z × w or n-th roots of z.',
      'Type z and w, for example 3+4i, -i or 1/2+3i.',
      'Set Angles in to Degrees or Radians.',
      'Read the result in both forms and follow the arrows on the plane.',
    ],
    faq: [
      { q: 'What is the argument of a complex number?', a: 'It is the angle between the positive real axis and the line to the number, given here between −180° and 180°.' },
      { q: 'What are the cube roots of 8?', a: '2, −1 + 1.7321i and −1 − 1.7321i. A real number has one real cube root, and the other two are complex. They sit 120° apart on a circle of radius 2.' },
    ],
    more: [
      {
        h: 'How to divide complex numbers',
        p: [
          'Multiply top and bottom by the conjugate of the lower number. For (3 + 4i) ÷ (1 − 2i) the conjugate is 1 + 2i. The top becomes (3 + 4i)(1 + 2i) = −5 + 10i and the bottom 1² + 2² = 5, so the answer is −1 + 2i.',
        ],
      },
      {
        h: 'Powers of i',
        p: [
          'The powers repeat after every fourth step: i¹ = i, i² = −1, i³ = −i, i⁴ = 1. To find a high power, divide the exponent by 4 and keep the remainder. For i⁵⁰ the remainder is 2, so i⁵⁰ = −1. For other numbers, polar form is quicker: 3 + 4i has length 5, so its cube has length 125 and three times the angle, which gives −117 + 44i.',
        ],
      },
    ],
  },
  'set-calculator': {
    title: 'Set Calculator: Union, Intersection, Power Set',
    steps: [
      'Type the elements of Set A and Set B, separated by commas.',
      'Add Set C or a Universal set if your question has them.',
      'Read union, intersection and differences under All operations.',
      'Copy single results or press CSV to save the table.',
    ],
    faq: [
      { q: 'Do duplicates matter?', a: 'No. A set contains each element once, so 1, 1, 2 is the same set as 1, 2. Duplicates are removed automatically.' },
      { q: 'How many subsets does a set have?', a: 'A set with n elements has 2ⁿ subsets, counting the empty set and the set itself. For 5 elements that is 32. Leave out the set itself and you have 31 proper subsets.' },
    ],
    more: [
      {
        h: 'Set symbols and what they mean',
        p: [
          'Example: A = {1, 2, 3, 4, 5} and B = {4, 5, 6, 7} inside the universal set 1 to 10.',
          'The sizes obey n(A ∪ B) = n(A) + n(B) − n(A ∩ B), here 5 + 4 − 2 = 7. Word problems use the same rule: if 30 students play cricket, 25 play football and 10 play both, then 30 + 25 − 10 = 45 play at least one game.',
        ],
        table: {
          head: ['Symbol', 'Meaning', 'Result'],
          rows: [
            ['A ∪ B', 'In A or in B or in both', '{1, 2, 3, 4, 5, 6, 7}'],
            ['A ∩ B', 'In both', '{4, 5}'],
            ['A − B', 'In A but not in B', '{1, 2, 3}'],
            ['A △ B', 'In exactly one of them', '{1, 2, 3, 6, 7}'],
            ['A′', 'Not in A', '{6, 7, 8, 9, 10}'],
          ],
        },
      },
    ],
  },
  'truth-table-generator': {
    title: 'Truth Table Generator with Steps, DNF and CNF',
    steps: [
      'Type the Expression, such as (p -> q) and (q -> r).',
      'To test equivalence, fill in Compare with a second expression.',
      'Choose T / F or 1 / 0 and whether rows start with True or False.',
      'Copy the DNF or CNF, or save the table with CSV.',
    ],
    faq: [
      { q: 'Which operator is evaluated first?', a: 'not comes first, then and, xor, or, implies and finally if-and-only-if. The "Read as" line shows the expression with brackets so you can confirm.' },
      { q: 'How many rows will my table have?', a: 'Two for each variable, multiplied: 2ⁿ. Three variables give 8 rows, four give 16, and the limit of eight variables gives 256.' },
    ],
    more: [
      {
        h: 'Truth table of all basic operators',
        p: [
          'The implication column surprises most students: p → q is false only when p is true and q is false. A false p makes the whole statement true, whatever q says. That is why p → q matches "not p or q". De Morgan is another pair worth testing here: "not (p and q)" and "not p or not q" come out as equivalent.',
        ],
        table: {
          head: ['p', 'q', 'p and q', 'p or q', 'p xor q', 'p → q', 'p ↔ q', 'p nand q'],
          rows: [
            ['T', 'T', 'T', 'T', 'F', 'T', 'T', 'F'],
            ['T', 'F', 'F', 'T', 'T', 'F', 'F', 'T'],
            ['F', 'T', 'F', 'T', 'T', 'T', 'F', 'T'],
            ['F', 'F', 'F', 'F', 'F', 'T', 'T', 'T'],
          ],
        },
      },
    ],
  },
  'vector-calculator': {
    title: 'Vector Calculator: Dot, Cross Product, Angle',
    steps: [
      'Enter Vector a and Vector b, with commas between components.',
      'Set Scalar k and Scalar m if you need a combination such as 2a − b.',
      'Read the dot product, cross product and angle at the top.',
      'Look under More results for projections, unit vectors and areas.',
    ],
    faq: [
      { q: 'Why is there no cross product for my vectors?', a: 'The cross product is a 3D operation. For 2D vectors the tool shows a₁b₂ − a₂b₁, which is the signed area of the parallelogram.' },
      { q: 'How do I check whether two vectors are perpendicular?', a: 'Their dot product is 0. For (3, 4) and (4, −3) it is 3 × 4 + 4 × (−3) = 0, and the angle is shown as 90°. If the cross product is (0, 0, 0), the vectors are parallel.' },
    ],
    more: [
      {
        h: 'Dot product and cross product compared',
        p: [
          'For a = (2, −1, 3) and b = (4, 2, −1): the dot product is 8 − 2 − 3 = 3, and the cross product is (−5, 14, 8). The middle component is where most mistakes happen. It is a₃b₁ − a₁b₃ = 12 + 2 = 14, not the other way round.',
        ],
        table: {
          head: ['Question', 'Dot product a · b', 'Cross product a × b'],
          rows: [
            ['Result is', 'A number', 'A vector at right angles to both'],
            ['Formula', '|a||b| cos θ', 'Length |a||b| sin θ'],
            ['Zero when', 'Perpendicular', 'Parallel'],
            ['Swapping a and b', 'No change', 'Sign turns round'],
            ['Physics use', 'Work = force · displacement', 'Torque = r × force'],
          ],
        },
      },
    ],
  },
  'venn-diagram-maker': {
    title: 'Venn Diagram Maker: 2 or 3 Circles from Lists',
    steps: [
      'Choose 2 sets or 3 sets and type a Title.',
      'Under Fill from, pick Lists of items or Text per region.',
      'Name the sets and paste the items of each, separated by commas.',
      'Show Items or Counts, choose colours and save with PNG or SVG.',
    ],
    faq: [
      { q: 'Is the size of the circles to scale?', a: 'No. All circles have the same size, which keeps every region readable. Use the counts to show how large each group is.' },
      { q: 'Does the spelling of an item matter?', a: 'Yes. An item moves to the overlap only when it is written the same way in both lists, so "Dev" and "Dev S" count as two different people.' },
    ],
    more: [
      {
        h: 'How to fill a three-circle Venn diagram',
        p: [
          'Exam questions give totals, and the trick is to start in the middle. Say 5 people play all three games, 12 play cricket and football, and 40 play cricket in total, 9 of them also tennis.',
          'Writing 12 in the overlap of two circles would count the 5 middle people twice. With Text per region you can type the four numbers in the table straight into the picture.',
        ],
        table: {
          head: ['Region', 'Working', 'Number'],
          rows: [
            ['All three', 'given', '5'],
            ['Cricket and football only', '12 − 5', '7'],
            ['Cricket and tennis only', '9 − 5', '4'],
            ['Cricket only', '40 − 5 − 7 − 4', '24'],
          ],
        },
      },
    ],
  },
  'determinant-calculator': {
    title: 'Determinant Calculator with Steps (2×2 to 8×8)',
    steps: [
      'Set Matrix to the number of rows, from 1 to 8.',
      'Type the entries, or paste a square block from a spreadsheet.',
      'Read the Determinant and whether the matrix is invertible.',
      'Follow the minors or row steps under Step by step.',
    ],
    faq: [
      { q: 'What does a determinant of 0 mean?', a: 'The rows are linearly dependent. The matrix has no inverse, and a system of equations built from it has either no solution or infinitely many.' },
      { q: 'Can a matrix that is not square have a determinant?', a: 'No. A determinant is defined only for square matrices, which is why this page has one size box instead of two.' },
    ],
    more: [
      {
        h: 'How row operations change a determinant',
        p: [
          'For [2 −1 3; 0 4 1; 5 2 −2], expanding along the first row gives 2 × (−10) − (−1) × (−5) + 3 × (−20) = −85. The signs in front go + − +, and the minus belongs to the place, not to the entry. A row full of zeros always means 0.',
        ],
        table: {
          head: ['You do this', 'The determinant'],
          rows: [
            ['Swap two rows', 'Changes sign'],
            ['Multiply one row by k', 'Is multiplied by k'],
            ['Add a multiple of one row to another', 'Stays the same'],
            ['Multiply the whole n × n matrix by k', 'Is multiplied by kⁿ'],
            ['Transpose the matrix', 'Stays the same'],
          ],
        },
      },
    ],
  },
  'matrix-calculator': {
    title: 'Matrix Calculator: Multiply, Inverse, Rank',
    steps: [
      'Choose the Operation, for example A × B or Rank and nullity of A.',
      'Set rows and columns of Matrix A and Matrix B.',
      'Type the entries, or paste cells copied from Excel.',
      'Use Swap A and B to test the other order, and Copy matrix for the result.',
    ],
    faq: [
      { q: 'When can two matrices be multiplied?', a: 'The number of columns in the first matrix must equal the number of rows in the second. A 2 × 3 matrix times a 3 × 4 matrix gives a 2 × 4 matrix.' },
      { q: 'Why is A × B different from B × A?', a: 'Each entry of A × B pairs a row of A with a column of B, and swapping them pairs other numbers. Sometimes only one of the two products exists, for example with a 2 × 3 and a 3 × 4 matrix.' },
    ],
    more: [
      {
        h: 'Which sizes each operation needs',
        p: [
          'The rank counts the rows that are left after row reduction. A 3 × 3 matrix whose third row is the sum of the first two has rank 2, its determinant is 0 and an inverse does not exist.',
        ],
        table: {
          head: ['Operation', 'Size needed', 'Size of the result'],
          rows: [
            ['A + B, A − B', 'Both m × n', 'm × n'],
            ['A × B', 'm × n and n × p', 'm × p'],
            ['Transpose', 'Any m × n', 'n × m'],
            ['Determinant', 'Square n × n', 'One number'],
            ['Inverse, power Aⁿ', 'Square', 'n × n'],
            ['Rank', 'Any', 'One number, at most the smaller of m and n'],
          ],
        },
      },
    ],
  },
  'matrix-inverse-calculator': {
    title: 'Inverse Matrix Calculator with Steps (Gauss-Jordan)',
    steps: [
      'Choose the size next to Matrix.',
      'Fill in the entries as whole numbers, decimals or fractions.',
      'Read A⁻¹ and press Copy matrix to take it to a spreadsheet.',
      'Go through the row operations one at a time below.',
    ],
    faq: [
      { q: 'Why does my matrix have no inverse?', a: 'Only square matrices with a non-zero determinant can be inverted. If one row is a combination of the others, the determinant is 0 and no inverse exists.' },
      { q: 'How can I check that an inverse is right?', a: 'Multiply it with the original matrix. The product must be the identity: ones on the diagonal and zeros elsewhere. The Matrix Calculator does that in one step.' },
    ],
    more: [
      {
        h: 'Inverse of a 2×2 matrix: formula and example',
        p: [
          'For A = [a b; c d], swap a and d, change the signs of b and c, and divide everything by ad − bc. Take A = [4 7; 2 6]. The determinant is 4 × 6 − 7 × 2 = 10, so A⁻¹ = [6 −7; −2 4] ÷ 10 = [3/5 −7/10; −1/5 2/5].',
        ],
      },
      {
        h: 'Solving equations with the inverse',
        p: [
          'The system 4x + 7y = 1 and 2x + 6y = 2 is A × X = B, so X = A⁻¹ × B. That gives x = 3/5 − 14/10 = −4/5 and y = −1/5 + 4/5 = 3/5. This matrix method pays off when the left side stays the same and only the right side changes.',
        ],
      },
    ],
  },
  'system-of-equations-solver': {
    title: 'System of Linear Equations Solver with Steps',
    steps: [
      'Write one linear equation per line, for example 3p + 2n = 110.',
      'Press 2 unknowns, No solution or 4 unknowns to load an example.',
      'Read the value of each letter under Solution.',
      'Check the last step, where the values are put back into your equations.',
    ],
    faq: [
      { q: 'What happens if there are infinitely many solutions?', a: 'The solver names the free unknowns and writes the others in terms of them, for example x = 2 − z where z can be any number.' },
      { q: 'Can I solve equations with x² or xy here?', a: 'No. Every term must be a number times one letter. For a single equation with powers, use the Equation Solver.' },
    ],
    more: [
      {
        h: 'Word problem to equations: an example',
        p: [
          'Three pens and two notebooks cost ₹110, five pens and four notebooks cost ₹200. With p for a pen and n for a notebook, type 3p + 2n = 110 and 5p + 4n = 200. The answer is p = 20 and n = 25. Do it by hand by doubling the first equation to 6p + 4n = 220 and subtracting the second: p = 20 is left.',
        ],
      },
      {
        h: 'One, none or many solutions',
        table: {
          head: ['Equations', 'Lines in the graph', 'Answer'],
          rows: [
            ['x + y = 2 and x + y = 5', 'Parallel', 'No solution'],
            ['x + y = 2 and 2x + 2y = 4', 'The same line', 'Infinitely many'],
            ['x + y = 2 and x − y = 0', 'Cross once', 'x = 1, y = 1'],
          ],
        },
      },
    ],
  },
  'arithmetic-sequence': {
    title: 'Arithmetic Progression (AP) Calculator: Sum, nth',
    steps: [
      'Choose First term and difference, or Any two terms.',
      'Type the First term, the Common difference and the Number of terms.',
      'Read the last term, the sum and the rule for any n.',
      'Use the table to see every term with its running sum, or save it as CSV.',
    ],
    faq: [
      { q: 'How do I find the difference from two terms?', a: 'Subtract the two values and divide by how many positions apart they are. If the 2nd term is 8 and the 5th is 17, d = (17 − 8) / 3 = 3.' },
      { q: 'How do I find out whether a number is in the sequence?', a: 'Set the rule equal to the number. For aₙ = 3n + 2 and the number 50, n would be 16, a whole number, so 50 is the 16th term. For 51 you get 16.33, so it is not in the sequence.' },
    ],
    more: [
      {
        h: 'Sum of the first n numbers',
        p: [
          'Each sum in the table is the general rule Sₙ = n(a₁ + aₙ)/2: the average of the first and last term, times how many there are.',
        ],
        table: {
          head: ['Series', 'Formula', 'For n = 100'],
          rows: [
            ['1 + 2 + 3 + …', 'n(n + 1)/2', '5,050'],
            ['2 + 4 + 6 + …', 'n(n + 1)', '10,100'],
            ['1 + 3 + 5 + …', 'n²', '10,000'],
          ],
        },
      },
      {
        h: 'Example with monthly savings',
        p: [
          'Put aside ₹500 in the first month and ₹50 more every month. In month 24 you save 500 + 23 × 50 = ₹1,650, and the total after two years is 24 × (500 + 1,650)/2 = ₹25,800, before any interest.',
        ],
      },
    ],
  },
  'bodmas-solver': {
    title: 'BODMAS Calculator with Step by Step Working',
    steps: [
      'Type the Expression, for example 18 ÷ 3 × (7 − 4)² + 10.',
      'Choose Exact fractions or Decimals.',
      'Compare each numbered line with your notebook.',
      'Write round, curly or square brackets; all three are understood.',
    ],
    faq: [
      { q: 'Does multiplication come before division?', a: 'No. They have the same rank and are done from left to right, so 18 ÷ 3 × 2 is 12. A number next to a bracket, as in 6(2 + 1), is treated as normal multiplication.' },
      { q: 'What is the answer to 8 ÷ 2(2 + 2)?', a: '16. The bracket gives 4, then 8 ÷ 2 × 4 is worked from left to right: 4 × 4. People who get 1 multiply 2 × 4 first.' },
      { q: 'Does it understand percentages?', a: 'No, the % sign is not accepted. Write 18% of 500 as 500 × 18 ÷ 100.' },
    ],
    more: [
      {
        h: 'Common BODMAS mistakes',
        p: [
          'The O in BODMAS stands for orders, meaning powers and roots, or for "of", as in half of 20.',
        ],
        table: {
          head: ['Expression', 'Right', 'Often written', 'What went wrong'],
          rows: [
            ['10 − 4 + 3', '9', '3', 'Addition done before subtraction'],
            ['18 ÷ 3 × 2', '12', '3', 'Multiplication done before division'],
            ['−3²', '−9', '9', 'The power belongs to 3 only; (−3)² is 9'],
            ['2^3^2', '512', '64', 'Stacked powers start at the top: 2⁹'],
            ['1/2 + 1/3 × 3/4', '3/4', '5/8', 'Added before multiplying'],
          ],
        },
      },
    ],
  },
  'cube-root-table': {
    title: 'Cube Root Table 1 to 30 and Calculator',
    steps: [
      'Type a number in Cube root of to get its root and its cube.',
      'Set Table from and Table to for your own range.',
      'Move Decimal places to the accuracy you need.',
      'Press CSV to open the table in Excel.',
    ],
    faq: [
      { q: 'Do negative numbers have a cube root?', a: 'Yes. Unlike square roots, cube roots of negative numbers are real: the cube root of −27 is −3.' },
      { q: 'What is the cube root of 50?', a: 'About 3.684. It lies between 3 and 4 because 3³ = 27 and 4³ = 64.' },
    ],
    more: [
      {
        h: 'How to find a cube root in your head',
        p: [
          'This works for perfect cubes of up to six digits. Take 17,576. Split off the last three digits: 17 and 576. The last digit 6 tells you that the root ends in 6. The largest cube below 17 is 8 = 2³, so the first digit is 2, and the root is 26.',
          'Try 50,653: it ends in 3, so the root ends in 7. The largest cube below 50 is 27 = 3³, which gives 37. The trick says nothing about numbers that are not perfect cubes, so check by multiplying.',
        ],
        table: {
          head: ['Cube ends in', 'Root ends in'],
          rows: [
            ['1, 4, 5, 6, 9, 0', 'The same digit'],
            ['2', '8'],
            ['8', '2'],
            ['3', '7'],
            ['7', '3'],
          ],
        },
      },
    ],
  },
  'fibonacci-generator': {
    title: 'Fibonacci Series Generator and F(n) Calculator',
    steps: [
      'Set How many terms you want in the list.',
      'Pick Start values: 0, 1 or 1, 1, Lucas numbers, or My own.',
      'Type k in Exact Fibonacci number F(k) for one large term.',
      'Enter any number under Is this a Fibonacci number to test it.',
    ],
    faq: [
      { q: 'Does the sequence start with 0 or 1?', a: 'Both conventions are used. In the exact F(k) field, F(0) = 0 and F(1) = 1, which makes F(10) = 55.' },
      { q: 'How does the Fibonacci test work?', a: 'A whole number n is a Fibonacci number exactly when 5n² + 4 or 5n² − 4 is a perfect square. For 144, 5 × 144² + 4 = 103,684 = 322², so the answer is yes.' },
    ],
    more: [
      {
        h: 'Fibonacci numbers table: F(10) to F(100)',
        p: [
          'Every five steps the number grows about 11 times, which is why the digits pile up so evenly. The sum of the first n terms, starting 1, 1, is F(n + 2) − 1: the first ten add up to F(12) − 1 = 143. In C or Java a 32-bit integer overflows after F(46), a frequent bug in homework programs.',
        ],
        table: {
          head: ['n', 'F(n)', 'Digits'],
          rows: [
            ['10', '55', '2'],
            ['15', '610', '3'],
            ['20', '6,765', '4'],
            ['25', '75,025', '5'],
            ['30', '832,040', '6'],
            ['40', '102,334,155', '9'],
            ['50', '12,586,269,025', '11'],
            ['100', '354,224,848,179,261,915,075', '21'],
          ],
        },
      },
    ],
  },
  'geometric-sequence': {
    title: 'Geometric Progression (GP) Calculator: Sum, nth',
    steps: [
      'Choose First term and ratio, or Any two terms.',
      'Enter the First term, the Common ratio and the Number of terms.',
      'Read the nth term, the sum and, where it exists, the sum to infinity.',
      'Check the running sum in the table or export it with CSV.',
    ],
    faq: [
      { q: 'When does an infinite geometric series have a sum?', a: 'Only when the ratio is strictly between −1 and 1. The sum is then a₁ / (1 − r), so 1 + 1/2 + 1/4 + … equals 2.' },
      { q: 'How do I find the ratio from two terms?', a: 'Divide the later term by the earlier one and take the root for the number of steps. If the 2nd term is 6 and the 5th is 48, r³ = 8, so r = 2.' },
    ],
    more: [
      {
        h: 'What the ratio does to a sequence',
        p: [
          'The formula for n terms is Sₙ = a(rⁿ − 1)/(r − 1). The old chessboard story uses it: one grain of rice on the first square, two on the second, four on the third. The 64 squares together need 2⁶⁴ − 1 grains, a number with 20 digits.',
        ],
        table: {
          head: ['Ratio', 'Starting at 100', 'Behaviour'],
          rows: [
            ['2', '100, 200, 400', 'Doubles without limit'],
            ['1.08', '100, 108, 116.64', 'Grows like 8% compound interest'],
            ['1/2', '100, 50, 25', 'Shrinks, all terms add up to 200'],
            ['−2', '100, −200, 400', 'Changes sign each time'],
            ['0.1', '100, 10, 1', 'Adds up to 1000/9 = 111.11…'],
          ],
        },
      },
    ],
  },
  'lcm-steps': {
    title: 'LCM Calculator with Steps: Division, Prime Factor',
    steps: [
      'Type 2 to 10 whole Numbers, separated by commas.',
      'Choose a Method: Prime factorisation, Division ladder, Using the GCD or Listing multiples.',
      'Read the LCM and how many times each number fits into it.',
      'Copy the steps into your notebook in the same order.',
    ],
    faq: [
      { q: 'Which method is fastest?', a: 'For large numbers, use the GCD: LCM = a × b ÷ GCD(a, b). For three or more small numbers, the division ladder is usually quickest on paper.' },
      { q: 'What is the LCM of numbers without a common factor?', a: 'Their product. The LCM of 5 and 7 is 35, because the only shared divisor is 1.' },
    ],
    more: [
      {
        h: 'LCM of common number pairs',
        p: [
          'Bell problems are LCM problems. If three bells ring every 12, 18 and 30 minutes and start together, they ring together again after 180 minutes, so after three hours. The rule LCM × HCF = product holds for two numbers only, not for three.',
        ],
        table: {
          head: ['Numbers', 'LCM', 'HCF'],
          rows: [
            ['4, 6', '12', '2'],
            ['6, 8', '24', '2'],
            ['8, 12', '24', '4'],
            ['12, 15', '60', '3'],
            ['12, 18', '36', '6'],
            ['15, 20', '60', '5'],
            ['16, 24', '48', '8'],
            ['24, 36', '72', '12'],
            ['18, 24, 36', '72', '6'],
            ['1 to 10', '2,520', '1'],
          ],
        },
      },
    ],
  },
  'long-division': {
    title: 'Long Division Calculator with Steps and Remainder',
    steps: [
      'Enter the Dividend, the number to be divided.',
      'Enter the Divisor below it.',
      'Under Answer as, choose Remainder for whole numbers or Decimal for places after the point.',
      'Follow divide, multiply, subtract, bring down in the written layout.',
    ],
    faq: [
      { q: 'How do I divide by a decimal?', a: 'Multiply both numbers by 10, 100 or more until the divisor is whole. The tool does this for you and shows it as the first step.' },
      { q: 'How do I check a long division?', a: 'Multiply the quotient by the divisor and add the remainder. For 4985 ÷ 12 = 415 remainder 5: 415 × 12 + 5 = 4985.' },
    ],
    more: [
      {
        h: 'Fractions as decimals: which ones repeat',
        p: [
          'Digits in brackets repeat for ever.',
          'A fraction in lowest terms ends only if its denominator has no prime factors other than 2 and 5. So eighths and twentieths end, thirds and sevenths never do. While dividing, the digits start to repeat at the moment you meet a remainder you have already had.',
        ],
        table: {
          head: ['Division', 'Decimal', 'Repeating digits'],
          rows: [
            ['1 ÷ 3', '0.(3)', '1'],
            ['1 ÷ 6', '0.1(6)', '1'],
            ['1 ÷ 7', '0.(142857)', '6'],
            ['5 ÷ 8', '0.625', 'none, it ends'],
            ['1 ÷ 11', '0.(09)', '2'],
            ['1 ÷ 13', '0.(076923)', '6'],
            ['1 ÷ 17', '0.(0588235294117647)', '16'],
          ],
        },
      },
    ],
  },
  'long-multiplication': {
    title: 'Long Multiplication Calculator with Carrying',
    steps: [
      'Type the First number and the Second number, decimals included.',
      'Read the Product at the top.',
      'Compare your rows with the partial products in the written layout.',
      'Look at each carry in the step list to find a slip.',
    ],
    faq: [
      { q: 'Where does the decimal point go?', a: 'Count the decimal places in both numbers and add them. 1.2 × 0.35 has 1 + 2 = 3 places, so 420 becomes 0.420.' },
      { q: 'Why does the second row start with a zero?', a: 'The second digit from the right counts tens. In 347 × 26 the 2 means 20, so the row is 347 × 20 = 6,940 and not 694.' },
    ],
    more: [
      {
        h: 'A zero inside the number: 305 × 204',
        p: [
          'Two places in this sum go wrong often. The first row is 305 × 4 = 1,220: after 4 × 5 = 20 you carry 2, and 4 × 0 + 2 gives 2, not 0. The second digit of 204 is 0, so its row is only zeros and may be left out. But the third row must still move two places: 305 × 200 = 61,000. The sum is 62,220.',
        ],
      },
      {
        h: 'Quick check by casting out nines',
        p: [
          'Add the digits of each number until one digit is left: 305 gives 8, 204 gives 6, and 8 × 6 = 48 gives 3. The product 62,220 gives 12 and then 3 as well. If the two do not match, there is a mistake; if they do, it is very likely right.',
        ],
      },
    ],
  },
  'percent-error': {
    title: 'Percent Error Calculator: Formula and Steps',
    steps: [
      'Enter your Measured (experimental) value.',
      'Enter the True (accepted) value from your textbook.',
      'Tick Keep the sign if the report should show whether you were above or below.',
      'Copy the three lines of working into your lab record.',
    ],
    faq: [
      { q: 'Can percent error be negative?', a: 'It is usually given as a positive number. Turn on "Keep the sign" if your teacher wants to see whether the measurement was too low.' },
      { q: 'Can percent error be more than 100%?', a: 'Yes. If the accepted value is 2 and you measure 5, the error is 150%. It usually points to a wrong unit or a misplaced decimal point.' },
    ],
    more: [
      {
        h: 'Percent error, percent difference, percent change',
        table: {
          head: ['Name', 'Divide the gap by', 'Use it when'],
          rows: [
            ['Percent error', 'The accepted value', 'A textbook value exists'],
            ['Percent difference', 'The average of both', 'Two students measured the same thing'],
            ['Percent change', 'The old value', 'Something grew or shrank with time'],
          ],
        },
      },
      {
        h: 'Percent error examples from the school lab',
        p: [
          'The formula is |measured − true| ÷ |true| × 100.',
          'Percent error of a temperature depends on the scale, so 98.5 °C looks different when you convert both values to kelvin first.',
        ],
        table: {
          head: ['Experiment', 'Measured', 'Accepted', 'Error'],
          rows: [
            ['g with a pendulum', '9.72 m/s²', '9.81 m/s²', '0.92%'],
            ['Boiling point of water', '98.5 °C', '100 °C', '1.5%'],
            ['Density of aluminium', '2.65 g/cm³', '2.70 g/cm³', '1.85%'],
          ],
        },
      },
    ],
  },
  'prime-factor-tree': {
    title: 'Prime Factor Tree Maker and Factorisation',
    steps: [
      'Enter a whole Number from 2 to 1,000,000,000,000.',
      'Under Split into, choose Smallest prime first or Similar sized factors.',
      'Read the factorisation, the number of divisors and the full divisor list.',
      'Save the tree with PNG or SVG for a worksheet.',
    ],
    faq: [
      { q: 'Can a number have different factor trees?', a: 'Yes, the branches can differ, but the primes at the ends are always the same. This is the fundamental theorem of arithmetic.' },
      { q: 'How do I know that a number is prime?', a: 'Its tree has no branches and it has exactly two divisors. For 97 the page says "This number is prime". By hand, test only primes up to the square root, here 2, 3, 5 and 7.' },
    ],
    more: [
      {
        h: 'Prime factorisation of common numbers',
        p: [
          'The divisor column follows from the powers: add 1 to each and multiply. For 360 that is (3 + 1)(2 + 1)(1 + 1) = 24. Only square numbers such as 36, 100 and 144 have an odd count.',
        ],
        table: {
          head: ['Number', 'Prime factors', 'Divisors'],
          rows: [
            ['24', '2³ × 3', '8'],
            ['36', '2² × 3²', '9'],
            ['48', '2⁴ × 3', '10'],
            ['60', '2² × 3 × 5', '12'],
            ['72', '2³ × 3²', '12'],
            ['84', '2² × 3 × 7', '12'],
            ['100', '2² × 5²', '9'],
            ['144', '2⁴ × 3²', '15'],
            ['210', '2 × 3 × 5 × 7', '16'],
            ['360', '2³ × 3² × 5', '24'],
            ['1000', '2³ × 5³', '16'],
          ],
        },
      },
    ],
  },
  'rounding-calculator': {
    title: 'Rounding Calculator: Decimals, Tens, Nearest 5',
    steps: [
      'Type the Number.',
      'Under Round to, choose Decimal places, Nearest ten, Nearest hundred or Nearest multiple of.',
      'Pick a Method; Half up is the school rule.',
      'See the halfway point in the steps and all seven results in the table.',
    ],
    faq: [
      { q: 'How are negative numbers rounded?', a: 'With "half up" here, ties move away from zero, so −2.5 becomes −3. The table lists what every other method gives.' },
      { q: 'How do I round a price to the nearest ₹5?', a: 'Choose Nearest multiple of and enter 5 as the Multiple. ₹1,287.40 becomes ₹1,285, because the halfway point is 1,287.50.' },
    ],
    more: [
      {
        h: 'Rounding methods compared at the halfway point',
        table: {
          head: ['Method', '2.5', '3.5', '−2.5'],
          rows: [
            ['Half up', '3', '4', '−3'],
            ['Half to even', '2', '4', '−2'],
            ['Half down', '2', '3', '−2'],
            ['Up (ceiling)', '3', '4', '−2'],
            ['Down (floor)', '2', '3', '−3'],
            ['Toward zero', '2', '3', '−2'],
          ],
        },
      },
      {
        h: 'Round once, at the end',
        p: [
          'Rounding in stages shifts results. The number 2.449 is 2 to the nearest whole. Round it first to 2.45, then to 2.5 and then to a whole number, and you get 3. Excel\'s ROUND uses half up, while Python\'s round() uses half to even, so round(2.5) gives 2 there.',
        ],
      },
    ],
  },
  'scientific-notation-converter': {
    title: 'Scientific Notation Converter: Lakh, Crore, E',
    steps: [
      'Enter a Number such as 0.000452, 4.52e-4 or 6.022 × 10^23.',
      'Tick Round to significant figures if you need a fixed number of digits.',
      'Read scientific, E and engineering notation side by side.',
      'Count the moved places in the step list to learn the rule.',
    ],
    faq: [
      { q: 'What is engineering notation?', a: 'It only uses exponents that are multiples of 3, which match prefixes such as kilo, mega and micro. 45,000 becomes 45 × 10³ instead of 4.5 × 10⁴.' },
      { q: 'Can I type a number with Indian commas?', a: 'Yes. Both 1,40,00,000 and 14,000,000 are read as 14000000, which is 1.4 × 10⁷.' },
    ],
    more: [
      {
        h: 'Lakh, crore, million in scientific notation',
        p: [
          'So 25 lakh is 2.5 × 10⁶ and 3.7 crore is 3.7 × 10⁷. In 4.52e-4 the letter e stands for "times ten to the power of" and has nothing to do with Euler\'s number 2.718.',
        ],
        table: {
          head: ['Name', 'In digits', 'Power of ten', 'SI prefix'],
          rows: [
            ['Thousand', '1,000', '10³', 'kilo (k)'],
            ['Lakh', '1,00,000', '10⁵', 'none'],
            ['Million, 10 lakh', '10,00,000', '10⁶', 'mega (M)'],
            ['Crore', '1,00,00,000', '10⁷', 'none'],
            ['Billion, 100 crore', '1,00,00,00,000', '10⁹', 'giga (G)'],
            ['One thousandth', '0.001', '10⁻³', 'milli (m)'],
            ['One millionth', '0.000001', '10⁻⁶', 'micro (µ)'],
            ['One billionth', '0.000000001', '10⁻⁹', 'nano (n)'],
          ],
        },
      },
    ],
  },
  'significant-figures': {
    title: 'Significant Figures Calculator and Rules',
    steps: [
      'Choose Count and round, or Calculate with sig figs.',
      'Type the Number exactly as measured, with all its zeros.',
      'Move Round to significant figures to the length you need.',
      'For a calculation, enter First value, Operation and Second value.',
    ],
    faq: [
      { q: 'How many significant figures does 1500 have?', a: 'It is ambiguous. Without a decimal point the two zeros are treated as not significant, giving 2. Write 1500. or 1.500 × 10³ if they were measured.' },
      { q: 'Do exact numbers limit the significant figures?', a: 'No. Counted things and defined factors, such as 12 eggs or 100 cm in a metre, have unlimited precision. Only measured values decide how far you round.' },
    ],
    more: [
      {
        h: 'Significant figures: rules with examples',
        table: {
          head: ['Number', 'Significant figures', 'Rule'],
          rows: [
            ['40.05', '4', 'Zeros between other digits count'],
            ['0.00720', '3', 'Leading zeros do not count, the last one does'],
            ['3.00', '3', 'Zeros at the end after a point count'],
            ['100', '1', 'Unclear without a point'],
            ['1500.', '4', 'The point marks the zeros as measured'],
            ['1.500 × 10³', '4', 'Every digit before × 10 counts'],
          ],
        },
      },
      {
        h: 'Rounding in calculations',
        p: [
          'Multiplying keeps the smaller count: 12.5 × 3.14159 = 39.269875 becomes 39.3, because 12.5 has three. Adding looks at decimal places instead: 12.11 + 0.3 = 12.41 becomes 12.4, since 0.3 is known only to one place. In a long sum, carry one or two spare digits and round at the end.',
        ],
      },
    ],
  },
  'square-root-steps': {
    title: 'Square Root by Long Division Method with Steps',
    steps: [
      'Enter the Number, whole or decimal.',
      'Choose Long division method, Prime factorisation or Guess and average.',
      'Set Decimal places, up to 20, for the long division method.',
      'Work through the steps, or open the table Every step for all remainders.',
    ],
    faq: [
      { q: 'Why are the digits grouped in pairs?', a: 'Each digit of the root corresponds to two digits of the number, because squaring 10 gives 100. Pairs are counted from the decimal point in both directions.' },
      { q: 'Which method should I use for √10?', a: 'Long division, or guess and average, because 10 is not a perfect square. Starting from 3, averaging 3 and 10/3 gives 3.1667, and the next round already gives 3.16228.' },
    ],
    more: [
      {
        h: 'Square root of 2 by long division',
        p: [
          'Pairs: 2, then 00, 00, 00. At every step double the root so far, put a digit after it and multiply by that digit.',
          'The digits come out as 1.414. Other roots worth knowing by heart: √3 = 1.732, √5 = 2.236, √7 = 2.646 and √10 = 3.162. The page does not round the last digit of a long division, so 1.4142 means "1.4142 and a bit more".',
        ],
        table: {
          head: ['Number', 'Doubled root', 'Next digit', 'Subtract', 'Remainder'],
          rows: [
            ['2', 'none', '1', '1', '1'],
            ['100', '2_', '4', '24 × 4 = 96', '4'],
            ['400', '28_', '1', '281 × 1 = 281', '119'],
            ['11900', '282_', '4', '2824 × 4 = 11,296', '604'],
          ],
        },
      },
    ],
  },
  'surd-simplifier': {
    title: 'Surd Simplifier: Simplify and Rationalise Roots',
    steps: [
      'Choose a Task, for example Simplify or Rationalise.',
      'Fill in the number in front, the number inside the root and the kind of root.',
      'Read the simplified surd and its decimal value.',
      'Follow the steps from the prime factors to the answer.',
    ],
    faq: [
      { q: 'When can two surds be added?', a: 'Only when the number inside the root is the same after simplifying. √12 + √27 becomes 2√3 + 3√3 = 5√3, but √2 + √3 cannot be combined.' },
      { q: 'How do I rationalise 6/√2?', a: 'Multiply top and bottom by √2. That gives 6√2/2 = 3√2, about 4.243, and no root is left in the denominator.' },
    ],
    more: [
      {
        h: 'Simplified surds list',
        p: [
          'Look for the largest square that divides the number. If you take a smaller one, such as 4 in √48, you get 2√12 and must simplify again. Note that √(a + b) is not √a + √b: √(9 + 16) is 5, not 7.',
        ],
        table: {
          head: ['Root', 'Largest square inside', 'Simplified'],
          rows: [
            ['√8', '4', '2√2'],
            ['√12', '4', '2√3'],
            ['√18', '9', '3√2'],
            ['√20', '4', '2√5'],
            ['√27', '9', '3√3'],
            ['√32', '16', '4√2'],
            ['√48', '16', '4√3'],
            ['√50', '25', '5√2'],
            ['√75', '25', '5√3'],
            ['√98', '49', '7√2'],
            ['√108', '36', '6√3'],
            ['√200', '100', '10√2'],
          ],
        },
      },
    ],
  },
  'times-table-generator': {
    title: 'Multiplication Tables 2 to 20: Printable Maker',
    steps: [
      'Choose Separate tables or One grid.',
      'Set From table and To table, or list your own under Or only these tables.',
      'Pick 10, 12, 15, 20 or 25 under Multiply up to.',
      'Tick Leave answers blank for practice, then press Print or save PDF.',
    ],
    faq: [
      { q: 'How do I save the tables as a PDF?', a: 'Choose "Print or save PDF" and select "Save as PDF" as the printer in the browser dialog.' },
      { q: 'Up to which table should a child learn by heart?', a: 'Schools differ, but tables up to 10 come first and 12, 15 and 20 are the most useful after that. Start with 2, 5 and 10, then add their neighbours: 9 × 7 is 70 − 7.' },
    ],
    more: [
      {
        h: 'Tables of 12 to 19',
        p: [
          'To work out an entry, split off the ten: 17 × 8 = 80 + 56 = 136. For 19, take 20 times and subtract once: 19 × 7 = 140 − 7 = 133.',
        ],
        table: {
          head: ['×', '2', '3', '4', '5', '6', '7', '8', '9'],
          rows: [
            ['12', '24', '36', '48', '60', '72', '84', '96', '108'],
            ['13', '26', '39', '52', '65', '78', '91', '104', '117'],
            ['14', '28', '42', '56', '70', '84', '98', '112', '126'],
            ['15', '30', '45', '60', '75', '90', '105', '120', '135'],
            ['16', '32', '48', '64', '80', '96', '112', '128', '144'],
            ['17', '34', '51', '68', '85', '102', '119', '136', '153'],
            ['18', '36', '54', '72', '90', '108', '126', '144', '162'],
            ['19', '38', '57', '76', '95', '114', '133', '152', '171'],
          ],
        },
      },
    ],
  },
  'binomial-distribution': {
    title: 'Binomial Probability Calculator with Chart',
    steps: [
      'Enter Number of trials and Success probability, as 0.4, 40% or 2/5.',
      'Under Find the probability of, choose exactly, at most, at least or between.',
      'Enter k, and m for a range.',
      'Read the probability, the mean and the most likely count, and the full table below.',
    ],
    faq: [
      { q: 'What is the difference between "at most" and "fewer than"?', a: 'At most 3 includes 3 itself (0, 1, 2 or 3). Fewer than 3 stops at 2.' },
      { q: 'How do I get the chance of at least one success?', a: 'Choose "at least k" with k = 1. With 20 items and a defect rate of 2%, the chance that a box has at least one bad item is 33.24%.' },
    ],
    more: [
      {
        h: 'Heads in 10 coin tosses',
        p: [
          'Five heads is the most likely result, yet it happens in only one series out of four.',
        ],
        table: {
          head: ['Heads', 'Exactly', 'At least'],
          rows: [
            ['5', '24.61%', '62.30%'],
            ['6', '20.51%', '37.70%'],
            ['7', '11.72%', '17.19%'],
            ['8', '4.39%', '5.47%'],
            ['9', '0.98%', '1.07%'],
            ['10', '0.10%', '0.10%'],
          ],
        },
      },
      {
        h: 'When the binomial formula applies',
        p: [
          'P(X = k) = nCk × pᵏ × (1 − p)ⁿ⁻ᵏ needs a fixed n, two outcomes, the same p every time and independent trials. Drawing cards without putting them back breaks the last two rules. The mean is n × p and the standard deviation √(n × p × (1 − p)).',
        ],
      },
    ],
  },
  'confidence-interval': {
    title: 'Confidence Interval Calculator: Mean, Proportion',
    steps: [
      'Choose Mean, Mean from data or Proportion.',
      'Enter Sample mean, Standard deviation and Sample size, or paste your data.',
      'Say whether the deviation is from the sample (t) or the population (z).',
      'Set the Confidence level and read the interval with its margin of error.',
    ],
    faq: [
      { q: 'What does 95% confidence mean?', a: 'It describes the method: if you repeated the study many times, about 95% of the intervals would contain the true value. It is not a 95% chance for one particular interval.' },
      { q: 'How can I make the interval narrower?', a: 'Take a larger sample or accept a lower confidence level. The margin shrinks with the square root of the sample size, so half the margin needs four times as many values.' },
    ],
    more: [
      {
        h: 'Critical t and z values',
        p: [
          'The margin of error is the critical value times s/√n. These are the two-sided values the page uses.',
          'With a mean of 52.4, s = 8.1 and 36 values, the standard error is 8.1/6 = 1.35 and the 95% interval runs from 49.66 to 55.14.',
        ],
        table: {
          head: ['Sample size', '90%', '95%', '99%'],
          rows: [
            ['5', '2.132', '2.776', '4.604'],
            ['10', '1.833', '2.262', '3.250'],
            ['20', '1.729', '2.093', '2.861'],
            ['30', '1.699', '2.045', '2.756'],
            ['100', '1.660', '1.984', '2.626'],
            ['z, any size', '1.645', '1.960', '2.576'],
          ],
        },
      },
    ],
  },
  'linear-regression': {
    title: 'Linear Regression Calculator: Line of Best Fit',
    steps: [
      'Paste your x, y pairs, one per line, or two columns from a spreadsheet.',
      'Enter a value under Predict y for x.',
      'Tick Force the line through the origin only if y must be 0 when x is 0.',
      'Read the equation, r and R², and look for large residuals in the table.',
    ],
    faq: [
      { q: 'What does R² tell me?', a: 'It is the share of the variation in y that the line explains. An R² of 0.9 means 90% is explained, but it does not prove that x causes y.' },
      { q: 'Can I predict far beyond my data?', a: 'Be careful. The line is only tested inside the range of your x values. A child\'s height from age 5 to 12 fits a line well, but the same line gives nonsense for age 30.' },
    ],
    more: [
      {
        h: 'Line of best fit by hand: an example',
        p: [
          'Hours of study 1, 2, 3, 4, 5 and marks 40, 45, 60, 65, 80. The averages are 3 and 58.',
          'In the table, the products add up to 100 and the squares to 10, so the slope is 10 marks per hour. The intercept is 58 − 10 × 3 = 28, which gives y = 10x + 28 with R² = 0.971. Six hours would predict 88 marks.',
        ],
        table: {
          head: ['x', 'y', 'x − 3', 'y − 58', 'Product', '(x − 3)²'],
          rows: [
            ['1', '40', '−2', '−18', '36', '4'],
            ['2', '45', '−1', '−13', '13', '1'],
            ['3', '60', '0', '2', '0', '0'],
            ['4', '65', '1', '7', '7', '1'],
            ['5', '80', '2', '22', '44', '4'],
          ],
        },
      },
    ],
  },
  'normal-distribution': {
    title: 'Normal Distribution Calculator: Bell Curve Area',
    steps: [
      'Enter the Mean and the Standard deviation.',
      'Under Find, choose below, above, between, outside or a percentile.',
      'Type a and b, or the Percentile.',
      'Read the probability, the z-scores and the shaded part of the curve.',
    ],
    faq: [
      { q: 'Is P(X < a) the same as P(X ≤ a)?', a: 'Yes, for a continuous distribution such as the normal one. The probability of hitting exactly one value is 0.' },
      { q: 'What is the 68-95-99.7 rule?', a: 'About 68.27% of values lie within one standard deviation of the mean, 95.45% within two and 99.73% within three. The last table on the page works these ranges out for your own mean.' },
    ],
    more: [
      {
        h: 'Percentile to z-score table',
        p: [
          'For the lower half, change the sign: 10% of values lie below z = −1.282.',
        ],
        table: {
          head: ['Below this value', 'z', 'With mean 100, SD 15'],
          rows: [
            ['50%', '0', '100'],
            ['75%', '0.674', '110.1'],
            ['90%', '1.282', '119.2'],
            ['95%', '1.645', '124.7'],
            ['97.5%', '1.960', '129.4'],
            ['99%', '2.326', '134.9'],
          ],
        },
      },
      {
        h: 'When not to use the bell curve',
        p: [
          'Incomes, waiting times and house prices have a long tail to the right, so the mean sits above the middle value and these percentages are wrong for them. Plot your data first. If the picture is lopsided, count the share directly.',
        ],
      },
    ],
  },
  'permutation-combination': {
    title: 'Permutation and Combination Calculator (nPr, nCr)',
    steps: [
      'Enter Total items and Items chosen.',
      'Compare combinations and permutations, with and without repetition.',
      'Type a few names under List the selections of these items to see each one.',
      'Follow the filled-in formulas, or save the list with CSV.',
    ],
    faq: [
      { q: 'Do I need a permutation or a combination?', a: 'Ask whether swapping two chosen items makes a new result. For a race podium it does, so use nPr. For a committee it does not, so use nCr.' },
      { q: 'How many 4-digit PINs are there?', a: '10⁴ = 10,000, because order matters and digits may repeat. If no digit may appear twice, it is 10P4 = 5,040.' },
    ],
    more: [
      {
        h: 'nCr and nPr values for common questions',
        table: {
          head: ['Question', 'n, r', 'Answer'],
          rows: [
            ['Handshakes among 5 people', '5C2', '10'],
            ['Teams of 3 from 10', '10C3', '120'],
            ['First, second, third among 10 runners', '10P3', '720'],
            ['Cricket eleven from 15 players', '15C11', '1,365'],
            ['Poker hands', '52C5', '2,598,960'],
          ],
        },
      },
      {
        h: 'Arranging letters that repeat',
        p: [
          'For words, divide by the factorial of every repeated letter. TULO has 4! = 24 arrangements. INDIA has five letters with two I\'s, so 5!/2! = 60. MISSISSIPPI has 11!/(4! × 4! × 2!) = 34,650. The page does not do this division for you, but it gives the factorial: n! is nPr with r equal to n.',
        ],
      },
    ],
  },
  'probability-calculator': {
    title: 'Probability Calculator: Dice, Cards, Bayes',
    steps: [
      'Choose a Situation: Single event, Two events, Repeated tries or Bayes\' theorem.',
      'Type probabilities as 1/6, 0.25 or 30%.',
      'For two events, state the Relationship: Independent or Mutually exclusive.',
      'Read the results as percentages and fractions, with the steps below.',
    ],
    faq: [
      { q: 'What is the difference between independent and mutually exclusive?', a: 'Independent events do not influence each other and can both happen. Mutually exclusive events can never happen together, like rolling a 2 and a 5 with one die.' },
      { q: 'How likely is at least one six in four rolls?', a: '51.77%. The chance of no six is (5/6)⁴ = 48.23%, and the rest is at least one. You need 17 rolls to be 95% sure.' },
    ],
    more: [
      {
        h: 'Probability formulas in short',
        table: {
          head: ['Question', 'Formula', 'With P(A) = 1/2, P(B) = 3/10'],
          rows: [
            ['A and B, independent', 'P(A) × P(B)', '15%'],
            ['A or B', 'P(A) + P(B) − P(A and B)', '65%'],
            ['Neither', '1 − P(A or B)', '35%'],
            ['Not A', '1 − P(A)', '50%'],
          ],
        },
      },
      {
        h: 'Bayes\' theorem with a spam filter',
        p: [
          'Say 1% of your mail is a scam, the filter flags 95% of scams and wrongly flags 5% of good mail. Out of 10,000 mails, 95 scams and 495 good ones are flagged. So a flagged mail is a scam in only 95 of 590 cases, 16.1%. Rare things stay rare, even after a good test.',
        ],
      },
    ],
  },
  'sample-size-calculator': {
    title: 'Sample Size Calculator for Surveys',
    steps: [
      'Choose A percentage (survey) or An average.',
      'Set Confidence level and Margin of error.',
      'Leave Expected percentage at 50 if you have no earlier result.',
      'Add Population size and Expected response rate to see how many people to invite.',
    ],
    faq: [
      { q: 'Why does a huge population not need a much larger sample?', a: 'Precision depends mostly on the sample itself. For ±5% at 95% confidence, 385 responses are enough for a city or for a whole country.' },
      { q: 'How many people should I invite if only some reply?', a: 'Divide the needed answers by the response rate. For 385 answers at a rate of 30% that is 385 ÷ 0.3, rounded up to 1,284 invitations.' },
    ],
    more: [
      {
        h: 'Sample size table by population',
        p: [
          'These sizes are for 95% confidence, a margin of ±5 points and an expected share of 50%.',
          'Project reports often quote Yamane\'s formula n = N/(1 + N × 0.05²). It gives 286 for 1,000 people, slightly more than here, because it rounds 1.96 up to 2. None of these numbers helps if the sample is one-sided, such as only your friends.',
        ],
        table: {
          head: ['Population', 'Responses needed', 'Share of all'],
          rows: [
            ['100', '80', '80%'],
            ['200', '132', '66%'],
            ['500', '218', '44%'],
            ['1,000', '278', '28%'],
            ['5,000', '357', '7%'],
            ['10,000', '370', '3.7%'],
            ['1,00,000', '383', '0.4%'],
          ],
        },
      },
    ],
  },
  't-test-calculator': {
    title: 'T-Test Calculator: Paired, Two Sample, p-Value',
    steps: [
      'Choose the Test: Welch, Student, Paired or One sample.',
      'Paste Sample 1 and Sample 2.',
      'Set the Alternative to Different, Greater or Less, and the Significance level.',
      'Read the p-value first, then the interval and the effect size.',
    ],
    faq: [
      { q: 'When should I use the paired test?', a: 'When every value in sample 1 belongs to a value in sample 2, such as the same person before and after training. Both lists must be in the same order.' },
      { q: 'What does the p-value mean?', a: 'It is the chance of a difference at least as large as yours if there were no real difference. It is not the chance that your idea is right. Below the chosen level, usually 0.05, the result is called significant.' },
    ],
    more: [
      {
        h: 'Which t-test should I use',
        table: {
          head: ['Your data', 'Test', 'Degrees of freedom'],
          rows: [
            ['Two separate groups', 'Two samples (Welch)', 'Worked out from both variances'],
            ['Two groups, clearly equal spread', 'Two samples (Student)', 'n₁ + n₂ − 2'],
            ['Same people measured twice', 'Paired', 'Pairs − 1'],
            ['One group and a target value', 'One sample', 'n − 1'],
          ],
        },
      },
      {
        h: 'How to write the result in a report',
        p: [
          'Six students scored 72, 65, 80, 58, 90, 77 after a course and 68, 60, 79, 55, 84, 75 before. The paired test gives a mean gain of 3.5 marks. Write it as t(5) = 4.58, p = 0.006, with the 95% interval 1.54 to 5.46.',
        ],
      },
    ],
  },
  'z-score-calculator': {
    title: 'Z-Score Calculator with Percentile and Table',
    steps: [
      'Choose A raw score, A z-score or A data list.',
      'Enter the Mean and the Standard deviation, or paste the Data.',
      'For a list, say whether it is a Sample or a whole Population.',
      'Read the z-score, the percentile and the share above.',
    ],
    faq: [
      { q: 'What is an unusual z-score?', a: 'In a normal distribution about 95% of values lie between −2 and 2, and 99.7% between −3 and 3. Values outside that range are often checked as possible outliers.' },
      { q: 'Can a z-score be negative?', a: 'Yes. It only means that the value is below the mean. A z-score of −1 leaves about 16% of values below it.' },
    ],
    more: [
      {
        h: 'Z-score to percentile table',
        p: [
          'Printed tables give the same shares. For a z-score between two rows, type it under "A z-score".',
        ],
        table: {
          head: ['z', 'Values below', 'Values above'],
          rows: [
            ['−2', '2.28%', '97.72%'],
            ['−1', '15.87%', '84.13%'],
            ['0', '50%', '50%'],
            ['0.5', '69.15%', '30.85%'],
            ['1', '84.13%', '15.87%'],
            ['1.5', '93.32%', '6.68%'],
            ['2', '97.72%', '2.28%'],
            ['3', '99.87%', '0.13%'],
          ],
        },
      },
      {
        h: 'Comparing marks from two different exams',
        p: [
          'You scored 82 in Physics, where the class mean is 70 and the deviation 8, and 88 in Hindi, with a mean of 85 and a deviation of 6. The z-scores are 12/8 = 1.5 and 3/6 = 0.5. The lower mark, 82, is the stronger result compared with the class.',
        ],
      },
    ],
  },
  'dna-translator': {
    title: 'DNA to Protein Translator: mRNA, Codons, ORF',
    steps: [
      'Paste DNA or RNA into Sequence, or press Sample.',
      'Under Input is, say whether it is the coding, template or reverse strand.',
      'Pick a Reading frame, or First ATG to begin at the start codon.',
      'Copy the mRNA or the protein, or read the result codon by codon.',
    ],
    more: [
      {
        h: 'What one changed base does',
        p: [
          'The start of the human beta-globin gene contains the codon GAG. Change one base of it and translate again:',
        ],
        table: {
          head: ['Mutation', 'DNA codon', 'mRNA', 'Amino acid', 'Type'],
          rows: [
            ['none', 'GAG', 'GAG', 'Glu', 'normal'],
            ['G to A at the end', 'GAA', 'GAA', 'Glu', 'silent'],
            ['A to T in the middle', 'GTG', 'GUG', 'Val', 'missense, sickle cell anaemia'],
            ['G to T at the front', 'TAG', 'UAG', 'Stop', 'nonsense'],
          ],
        },
      },
      {
        h: 'Template strand or coding strand',
        p: [
          'Exam questions often print the template strand from 3′ to 5′. Its bases pair with the mRNA: TAC becomes AUG, which is Met and the usual start. Choose "Template strand" for these. If you leave the setting on "Coding strand", TAC is read as Tyr and every amino acid after it is wrong too.',
        ],
      },
    ],
  },
  'punnett-square': {
    title: 'Punnett Square Calculator: Monohybrid, Dihybrid',
    steps: [
      'Enter Parent 1 genotype and Parent 2 genotype, for example Aa and aa.',
      'Choose Complete dominance, Incomplete or codominance, or X-linked.',
      'Name the traits if you want words such as Tall and Short in the result.',
      'Read the phenotype ratio, then the chance of each genotype in the table.',
    ],
    faq: [
      { q: 'Why is the ratio 9 : 3 : 3 : 1 for AaBb × AaBb?', a: 'Each gene on its own gives 3 : 1. Because the two genes are inherited independently, the chances multiply, which gives 9 : 3 : 3 : 1.' },
      { q: 'What is a test cross?', a: 'A cross with a parent that shows the recessive trait, such as aa. If any child is recessive, the other parent must be Aa. If all children show the dominant trait, it is probably AA.' },
    ],
    more: [
      {
        h: 'Ratios of the most common crosses',
        table: {
          head: ['Cross', 'Phenotype ratio', 'Name'],
          rows: [
            ['AA × aa', 'All dominant', 'F1 of a pure cross'],
            ['Aa × Aa', '3 : 1', 'Monohybrid'],
            ['Aa × aa', '1 : 1', 'Test cross'],
            ['Aa × Aa, incomplete', '1 : 2 : 1, listed as 2 : 1 : 1', 'Red, pink, white flowers'],
            ['AaBb × aabb', '1 : 1 : 1 : 1', 'Dihybrid test cross'],
          ],
        },
      },
      {
        h: 'Colour blindness as an X-linked example',
        p: [
          'Take a mother who is a carrier (Aa) and a father with normal sight. Choose X-linked and enter Aa for parent 1 and A for the father. All daughters see normally, half of them are carriers, and half of the sons are colour blind, because a son gets his only X from his mother.',
        ],
      },
    ],
  },
  'dilution-calculator': {
    title: 'Dilution Calculator (C1V1 = C2V2)',
    steps: [
      'Under Solve for, choose Stock volume needed or one of the other three.',
      'Enter the concentrations and the final volume with their units.',
      'Read the stock volume and Solvent to add.',
      'Measure the stock, then fill up to the final volume.',
    ],
    faq: [
      { q: 'What does a dilution factor of 10 mean?', a: 'The final volume is ten times the stock volume: one part stock plus nine parts solvent.' },
      { q: 'Can I use it for percentages, such as 95% alcohol to 70%?', a: 'Yes, because units cancel as long as both sides use the same one. Enter 95 and 70 and leave both units at mol/L. For 500 mL of 70% you need 368.4 mL of the 95% stock.' },
    ],
    more: [
      {
        h: 'Diluting a 1 M stock: volumes for 100 mL',
        p: [
          'The 0.001 M row is hard to measure with a pipette. Do it in steps instead: dilute 10 mL to 100 mL, take 10 mL of that and dilute again. Three tenfold steps give a factor of 10 × 10 × 10 = 1,000, and each step uses a volume you can read well.',
        ],
        table: {
          head: ['Final concentration', 'Factor', 'Stock', 'Solvent'],
          rows: [
            ['0.5 M', '2', '50 mL', '50 mL'],
            ['0.2 M', '5', '20 mL', '80 mL'],
            ['0.1 M', '10', '10 mL', '90 mL'],
            ['0.05 M', '20', '5 mL', '95 mL'],
            ['0.01 M', '100', '1 mL', '99 mL'],
            ['0.001 M', '1,000', '0.1 mL', '99.9 mL'],
          ],
        },
      },
    ],
  },
  'electron-configuration': {
    title: 'Electron Configuration of Elements and Ions',
    steps: [
      'Type an Element as symbol, name or atomic number.',
      'Set the Ion charge, for example 2 for Fe²⁺ or -1 for Cl⁻.',
      'Choose whether subshells are written in Filling order or by Shell.',
      'Read both forms, the electrons per shell and the orbital boxes.',
    ],
    faq: [
      { q: 'Why does Fe²⁺ lose its 4s electrons first?', a: 'Once the atom is built, the 4s electrons are the outermost ones and the easiest to remove, so Fe²⁺ is [Ar] 3d⁶ and not [Ar] 3d⁴ 4s².' },
      { q: 'Why is chromium 3d⁵ 4s¹ and not 3d⁴ 4s²?', a: 'The two levels lie close together, and a half-filled 3d subshell with five single electrons has slightly lower energy. Copper does the same with a full 3d¹⁰ 4s¹.' },
    ],
    more: [
      {
        h: 'Electronic configuration of the first 20 elements',
        table: {
          head: ['Element', 'Configuration', 'Shells'],
          rows: [
            ['H 1, He 2', '1s¹, 1s²', '1; 2'],
            ['Li 3, Be 4', '[He] 2s¹, 2s²', '2, 1; 2, 2'],
            ['B 5, C 6', '[He] 2s² 2p¹, 2p²', '2, 3; 2, 4'],
            ['N 7, O 8', '[He] 2s² 2p³, 2p⁴', '2, 5; 2, 6'],
            ['F 9, Ne 10', '[He] 2s² 2p⁵, 2p⁶', '2, 7; 2, 8'],
            ['Na 11, Mg 12', '[Ne] 3s¹, 3s²', '2, 8, 1; 2, 8, 2'],
            ['Al 13, Si 14', '[Ne] 3s² 3p¹, 3p²', '2, 8, 3; 2, 8, 4'],
            ['P 15, S 16', '[Ne] 3s² 3p³, 3p⁴', '2, 8, 5; 2, 8, 6'],
            ['Cl 17, Ar 18', '[Ne] 3s² 3p⁵, 3p⁶', '2, 8, 7; 2, 8, 8'],
            ['K 19, Ca 20', '[Ar] 4s¹, 4s²', '2, 8, 8, 1; 2, 8, 8, 2'],
          ],
        },
      },
    ],
  },
  'empirical-formula': {
    title: 'Empirical and Molecular Formula Calculator',
    steps: [
      'Type each Element with its percent or grams, one per line, such as C 40.00.',
      'Add the Molar mass if you know it.',
      'Read the empirical formula and, with a molar mass, the molecular one.',
      'Check moles, ratio and rounding in the Steps table.',
    ],
    faq: [
      { q: 'Do the numbers have to add up to 100?', a: 'No. Grams from an experiment work just as well, because only the ratio between elements matters.' },
      { q: 'Why does oxygen often have to be found by subtraction?', a: 'Combustion analysis measures carbon and hydrogen only. If a compound holds nothing else, oxygen is what is missing to 100%: with 40.00% C and 6.71% H, that is 53.29%.' },
    ],
    more: [
      {
        h: 'When the ratio is not a whole number',
        p: [
          'Multiply all ratios by the same small number. Do not round 1.5 to 2.',
        ],
        table: {
          head: ['Ratio ends in', 'Multiply by', 'Example'],
          rows: [
            ['.5', '2', '1 : 1.5 is 2 : 3, as in Fe₂O₃'],
            ['.33 or .67', '3', '1 : 1.33 is 3 : 4, as in Fe₃O₄'],
            ['.25 or .75', '4', '1 : 1.25 is 4 : 5'],
          ],
        },
      },
      {
        h: 'Example with phosphorus and oxygen',
        p: [
          '43.64% P and 56.36% O give 1.409 and 3.523 moles. Divided by the smaller, that is 1 : 2.5, so doubling gives P₂O₅ with a mass of 141.94 g/mol. A measured molar mass of 283.9 g/mol is twice as much, so the molecule is P₄O₁₀.',
        ],
      },
    ],
  },
  'molar-mass-calculator': {
    title: 'Molar Mass Calculator: Grams to Moles',
    steps: [
      'Type a Chemical formula with correct capitals: Co is cobalt, CO is carbon monoxide.',
      'Choose Convert from Grams or Moles and enter the Amount.',
      'Read the molar mass, the moles and the number of formula units.',
      'See the share of each element in the breakdown table.',
    ],
    faq: [
      { q: 'How do I enter a hydrate?', a: 'Use a full stop or a middle dot before the water: CuSO4.5H2O. The number after the dot multiplies everything that follows it.' },
      { q: 'How do I turn moles into molecules?', a: 'Multiply by the Avogadro constant, 6.022 × 10²³. The line "Formula units" does this: 10 g of CuSO₄·5H₂O are 0.04005 mol or 2.412 × 10²² units.' },
    ],
    more: [
      {
        h: 'Molar mass of common compounds',
        p: [
          'School books round the atomic masses, so they give 18, 40 and 98 for water, caustic soda and sulphuric acid. In a numerical, use the values printed in your question paper.',
        ],
        table: {
          head: ['Compound', 'Formula', 'g/mol'],
          rows: [
            ['Water', 'H₂O', '18.015'],
            ['Table salt', 'NaCl', '58.44'],
            ['Caustic soda', 'NaOH', '39.997'],
            ['Hydrochloric acid', 'HCl', '36.458'],
            ['Sulphuric acid', 'H₂SO₄', '98.072'],
            ['Carbon dioxide', 'CO₂', '44.009'],
            ['Limestone', 'CaCO₃', '100.086'],
            ['Baking soda', 'NaHCO₃', '84.006'],
            ['Washing soda, dry', 'Na₂CO₃', '105.988'],
            ['Glucose', 'C₆H₁₂O₆', '180.156'],
            ['Sugar', 'C₁₂H₂₂O₁₁', '342.297'],
            ['Oxalic acid crystals', 'H₂C₂O₄·2H₂O', '126.064'],
          ],
        },
      },
    ],
  },
  'molarity-calculator': {
    title: 'Molarity Calculator: Grams for a Solution',
    steps: [
      'Under Solve for, choose what you need, such as Mass to weigh out.',
      'Enter Molarity, Volume of solution and Molar mass, or pick a common value.',
      'Set the units, for example mM and mL.',
      'Read the mass, the moles and the grams per litre.',
    ],
    faq: [
      { q: 'Is the volume the amount of water I add?', a: 'No. It is the final volume of the solution. Dissolve the solid in less water, then fill up to the mark of the flask.' },
      { q: 'What is the difference between molarity and molality?', a: 'Molarity counts moles per litre of solution, molality moles per kilogram of solvent. Molarity changes a little with temperature because the liquid expands; molality does not.' },
    ],
    more: [
      {
        h: 'How many grams for 250 mL of 0.1 M solution',
        p: [
          'The formula is grams = molarity × litres × molar mass. The table lists substances from class 11 and 12 practicals.',
          'For 0.05 M take half, for a 100 mL flask take 40%. Sodium hydroxide draws water from the air, so weigh it fast and fix the exact strength by titration.',
        ],
        table: {
          head: ['Substance', 'Molar mass', 'Grams for 250 mL, 0.1 M'],
          rows: [
            ['Sodium hydroxide', '40.00', '1.000'],
            ['Oxalic acid, dihydrate', '126.06', '3.152'],
            ['Sodium carbonate, dry', '105.99', '2.650'],
            ['Potassium permanganate', '158.03', '3.951'],
            ['Copper sulphate, blue', '249.68', '6.242'],
            ['Common salt', '58.44', '1.461'],
          ],
        },
      },
    ],
  },
  'percent-composition': {
    title: 'Percent Composition Calculator (Mass %)',
    steps: [
      'Type the Chemical formula, or press an example such as Urea.',
      'Enter a Sample mass in grams.',
      'Read the percentage and the grams of every element.',
      'Open the working to see atoms × atomic mass ÷ molar mass.',
    ],
    faq: [
      { q: 'What is the difference between mass percent and atom percent?', a: 'Mass percent weighs the atoms, atom percent only counts them. Water is 66.7% hydrogen by atoms but only 11.2% by mass.' },
      { q: 'How much nitrogen is in a 45 kg bag of urea?', a: 'Pure urea is 46.65% nitrogen, so about 21 kg. The bag label says 46% N, which gives 20.7 kg.' },
    ],
    more: [
      {
        h: 'Nutrients in common fertilisers',
        p: [
          'The percentages are calculated for the pure compound.',
          'Labels look different because they state phosphorus as P₂O₅ and potassium as K₂O. Multiply P by 2.29 and K by 1.205: pure KCl then reads 63.2% K₂O. That is why a bag sold as 18-46-0 does not hold 46% phosphorus.',
        ],
        table: {
          head: ['Fertiliser', 'Formula', 'N', 'P', 'K'],
          rows: [
            ['Urea', 'CO(NH₂)₂', '46.65%', '0', '0'],
            ['Ammonium sulphate', '(NH₄)₂SO₄', '21.20%', '0', '0'],
            ['DAP', '(NH₄)₂HPO₄', '21.21%', '23.46%', '0'],
            ['MAP', 'NH₄H₂PO₄', '12.18%', '26.93%', '0'],
            ['Muriate of potash', 'KCl', '0', '0', '52.45%'],
          ],
        },
      },
    ],
  },
  'ph-calculator': {
    title: 'pH Calculator: Strong and Weak Acids, Buffers',
    steps: [
      'Under Calculate from, choose the kind of solution or a known H⁺, OH⁻ or pH value.',
      'Enter the Concentration in mol/L.',
      'For weak acids, bases and buffers add the pKa or pKb.',
      'Read pH, pOH, both ion concentrations and the percent ionised.',
    ],
    faq: [
      { q: 'Why is the pH of very dilute hydrochloric acid not above 7?', a: 'At 10⁻⁸ mol/L most H⁺ comes from water itself. The calculator includes this, giving a pH of about 6.98 instead of the impossible 8.' },
      { q: 'Why does diluting an acid ten times not always raise the pH by 1?', a: 'It does for a strong acid, from 1 to 2. A weak acid ionises more when diluted, so acetic acid goes only from 2.88 at 0.1 mol/L to 3.39 at 0.01 mol/L.' },
    ],
    more: [
      {
        h: 'pH of common laboratory solutions',
        p: [
          'One step on the pH scale is a factor of ten in H⁺. A pH of 3 is therefore a hundred times as acidic as a pH of 5. In a buffer with equal amounts of acid and salt, the logarithm is zero and the pH equals the pKa.',
        ],
        table: {
          head: ['Solution', 'Concentration', 'pH'],
          rows: [
            ['Hydrochloric acid', '0.1 mol/L', '1.00'],
            ['Acetic acid, pKa 4.76', '1 mol/L', '2.38'],
            ['Acetic acid', '0.1 mol/L', '2.88'],
            ['Acetic acid 0.1, acetate 0.2', 'buffer', '5.06'],
            ['Ammonia, pKb 4.75', '0.1 mol/L', '11.12'],
            ['Sodium hydroxide', '0.1 mol/L', '13.00'],
          ],
        },
      },
    ],
  },
  'capacitor-calculator': {
    title: 'Capacitor Calculator and Code Chart (104, 473)',
    steps: [
      'Under Calculate, choose stored energy, RC charging time, AC reactance, plate capacitance or Read a marking.',
      'Enter Capacitance and the second value, and set µF, nF or pF.',
      'Read the result and switch its unit under Show in.',
      'For a printed code such as 473, type the three digits only.',
    ],
    faq: [
      { q: 'What does 104 on a capacitor mean?', a: '10 followed by 4 zeros in picofarads: 100,000 pF, which is 100 nF or 0.1 µF.' },
      { q: 'How long does a capacitor take to charge?', a: 'About five time constants, τ = R × C. With 10 kΩ and 100 µF, τ is 1 second, so it takes about 5 seconds. After one τ it has reached 63.2%, after two 86.5% and after three 95%.' },
    ],
    more: [
      {
        h: 'Ceramic capacitor code chart',
        p: [
          'The first two digits are the value, the third is the number of zeros, all in picofarads.',
          'A letter after the code gives the tolerance: J is ±5%, K ±10% and M ±20%. A code with two digits only, such as 47, means 47 pF.',
        ],
        table: {
          head: ['Code', 'pF', 'nF', 'µF'],
          rows: [
            ['101', '100', '0.1', '0.0001'],
            ['102', '1,000', '1', '0.001'],
            ['222', '2,200', '2.2', '0.0022'],
            ['103', '10,000', '10', '0.01'],
            ['223', '22,000', '22', '0.022'],
            ['473', '47,000', '47', '0.047'],
            ['104', '1,00,000', '100', '0.1'],
            ['224', '2,20,000', '220', '0.22'],
            ['105', '10,00,000', '1,000', '1'],
          ],
        },
      },
    ],
  },
  'led-resistor-calculator': {
    title: 'LED Resistor Calculator: 5V, 9V, 12V, 24V',
    steps: [
      'Enter the Supply voltage and choose the LED colour.',
      'Set LED current, usually 10 to 20 mA.',
      'Enter how many LEDs are in series and how many strings run in parallel.',
      'Buy the value under Resistor to buy with at least the shown power rating.',
    ],
    faq: [
      { q: 'Can several LEDs in parallel share one resistor?', a: 'It is better not to. Small differences make one LED take most of the current. Give every parallel string its own resistor.' },
      { q: 'Can I put several LEDs in series?', a: 'Yes, as long as their voltages add up to less than the supply. Three white LEDs need about 9.6 V, so on 12 V they work with one 120 Ω resistor and waste far less heat than three single ones.' },
    ],
    more: [
      {
        h: 'LED resistor values for common voltages',
        p: [
          'The table shows the next standard resistor for one LED at 20 mA.',
          'The usual quarter watt resistor is fine at 5 V and 9 V, but gets too warm at 24 V, where the page asks for 1 W. For an indicator lamp 5 mA is often bright enough: at 12 V a red LED then needs 2 kΩ. The longer leg of an LED goes to plus.',
        ],
        table: {
          head: ['Supply', 'Red (2 V)', 'White or blue (3.2 V)', 'Heat, red'],
          rows: [
            ['5 V', '150 Ω', '91 Ω', '60 mW'],
            ['9 V', '360 Ω', '300 Ω', '136 mW'],
            ['12 V', '510 Ω', '470 Ω', '196 mW'],
            ['24 V', '1.1 kΩ', '1.1 kΩ', '440 mW'],
          ],
        },
      },
    ],
  },
  'ohms-law': {
    title: 'Ohm\'s Law Calculator: V, I, R and Watts',
    steps: [
      'Under I know, choose your pair, for example Voltage and Power.',
      'Enter both values and set units such as mA or kΩ.',
      'Read the two missing quantities.',
      'Use the hint below for the cost in kWh and the resistor rating.',
    ],
    faq: [
      { q: 'Does Ohm’s law work for LEDs and motors?', a: 'Not directly. Their resistance changes with voltage and load. It applies to resistors, wires and heaters at a steady temperature.' },
      { q: 'How do I calculate current from watts?', a: 'Divide watts by volts: I = P ÷ V. A 1,000 W iron at 230 V draws 4.35 A.' },
    ],
    more: [
      {
        h: 'Current of household appliances at 230 V',
        p: [
          'These appliances mainly heat, so their resistance hardly changes in use.',
          'In India the small round-pin socket is made for 6 A and the large one for 16 A, so a kettle or geyser belongs on the large one.',
        ],
        table: {
          head: ['Power', 'Example', 'Current', 'Resistance'],
          rows: [
            ['60 W', 'Filament bulb', '0.26 A', '882 Ω'],
            ['750 W', 'Toaster', '3.26 A', '70.5 Ω'],
            ['1,000 W', 'Iron', '4.35 A', '52.9 Ω'],
            ['1,500 W', 'Kettle', '6.52 A', '35.3 Ω'],
            ['2,000 W', 'Geyser', '8.70 A', '26.5 Ω'],
          ],
        },
      },
      {
        h: 'All formulas in one place',
        p: [
          'V = I × R, I = V ÷ R, R = V ÷ I, P = V × I, P = I² × R and P = V² ÷ R. The last one shows why a heater gives only about 83% of its power when the mains drops from 230 V to 210 V.',
        ],
      },
    ],
  },
  'resistor-color-code': {
    title: 'Resistor Colour Code Calculator: 4, 5, 6 Band',
    steps: [
      'Choose Colours to value and the Number of bands.',
      'Click the colour of each band from left to right.',
      'Read the resistance with its lowest and highest allowed value.',
      'For the reverse, choose Value to colours and type 220, 4k7 or 1M.',
    ],
    faq: [
      { q: 'Which end do I start reading from?', a: 'Hold the resistor with the gold or silver band, or the band with the wider gap, on the right, then read from left to right. If the value is not standard, try the other way round.' },
      { q: 'What do 5 band resistors do differently?', a: 'They have three digits before the multiplier. 4.7 kΩ is yellow, violet, black, brown instead of yellow, violet, red. A sixth band gives the temperature coefficient.' },
    ],
    more: [
      {
        h: 'Resistor colour code chart',
        p: [
          'To remember the order, use "BB ROY of Great Britain had a Very Good Wife".',
          'Examples with a gold end band: red, red, brown is 220 Ω; brown, black, red is 1 kΩ; brown, black, orange is 10 kΩ.',
        ],
        table: {
          head: ['Colour', 'Digit', 'Multiplier', 'Tolerance'],
          rows: [
            ['Black', '0', '× 1', 'none'],
            ['Brown', '1', '× 10', '±1%'],
            ['Red', '2', '× 100', '±2%'],
            ['Orange', '3', '× 1,000', '±0.05%'],
            ['Yellow', '4', '× 10,000', '±0.02%'],
            ['Green', '5', '× 100,000', '±0.5%'],
            ['Blue', '6', '× 1 million', '±0.25%'],
            ['Violet', '7', '× 10 million', '±0.1%'],
            ['Grey', '8', '× 100 million', '±0.01%'],
            ['White', '9', '× 1 billion', 'none'],
            ['Gold', 'none', '× 0.1', '±5%'],
            ['Silver', 'none', '× 0.01', '±10%'],
          ],
        },
      },
    ],
  },
  'series-parallel-resistor': {
    title: 'Series and Parallel Resistance Calculator',
    steps: [
      'Choose Resistors or Capacitors, then Series, Parallel or Mixed.',
      'List the Values, or write a circuit such as 100 + (220 || 330).',
      'For capacitors add the unit letter, for example 100n or 10u.',
      'Enter the Voltage across the circuit to see the share of every part.',
    ],
    faq: [
      { q: 'Why do capacitors follow the opposite rule?', a: 'Capacitors in parallel act like one with a larger plate area, so their values add up. In series the gap between the plates grows, which lowers the total.' },
      { q: 'What is the total of two equal resistors in parallel?', a: 'Half of one. Two 1 kΩ resistors in parallel give 500 Ω, three give 333 Ω, and each carries the same part of the current.' },
    ],
    more: [
      {
        h: 'Working out a mixed circuit',
        p: [
          'Solve the innermost group first. In 100 + (220 || 330) the parallel pair comes to 220 × 330 ÷ (220 + 330) = 132 Ω. Adding the 100 Ω in front gives 232 Ω. At 9 V the whole circuit draws 38.79 mA, so 3.88 V drop across the 100 Ω resistor and 5.12 V across the pair.',
        ],
      },
      {
        h: 'Two quick checks',
        p: [
          'With 100, 220 and 330 Ω, series gives 650 Ω and parallel 56.9 Ω. If your own result lies between the smallest and largest value of one plain group, something went wrong.',
        ],
        table: {
          head: ['Connection', 'The total must be', 'What all parts share'],
          rows: [
            ['Series', 'Larger than the largest resistor', 'The same current'],
            ['Parallel', 'Smaller than the smallest resistor', 'The same voltage'],
          ],
        },
      },
    ],
  },
  'voltage-divider': {
    title: 'Voltage Divider Calculator: 5V to 3.3V, 12V to 5V',
    steps: [
      'Under Solve for, pick Output voltage, a load, or a missing resistor.',
      'Enter Input voltage, Top resistor and Bottom resistor with units.',
      'Read the output voltage, the current and the output resistance.',
      'Choose Output voltage with a load and add the Load resistance to see the real value.',
    ],
    faq: [
      { q: 'Can I power a 5 V board from 12 V this way?', a: 'No. The output drops as soon as the board draws current. Use a voltage regulator or a buck converter.' },
      { q: 'Should I use small or large resistors?', a: 'Around 10 kΩ suits most sensors and Arduino inputs. Very small values waste current, and with values above about 100 kΩ even the input of a measuring chip pulls the voltage down.' },
    ],
    more: [
      {
        h: 'Common voltage dividers',
        p: [
          'Only the ratio sets the voltage: 1 kΩ and 2 kΩ give the same 3.33 V from 5 V as 10 kΩ and 20 kΩ, but draw ten times the current.',
        ],
        table: {
          head: ['From', 'To', 'R₁ (top)', 'R₂ (bottom)', 'Real output'],
          rows: [
            ['5 V', '3.3 V', '10 kΩ', '20 kΩ', '3.33 V'],
            ['9 V', '5 V', '8.2 kΩ', '10 kΩ', '4.95 V'],
            ['12 V', '5 V', '15 kΩ', '10 kΩ', '4.80 V'],
            ['12 V', '3.3 V', '27 kΩ', '10 kΩ', '3.24 V'],
            ['24 V', '5 V', '39 kΩ', '10 kΩ', '4.90 V'],
          ],
        },
      },
      {
        h: 'Measuring a car battery with an Arduino',
        p: [
          'A 12 V battery reaches about 14.4 V while charging, so plan for that and not for 12 V. With 20 kΩ on top and 10 kΩ below, 14.4 V becomes 4.8 V, which is safe for a 5 V input.',
        ],
      },
    ],
  },
  'projectile-motion': {
    title: 'Projectile Motion Calculator and Simulator',
    faq: [
      { q: 'Is 45° always the best angle?', a: 'Only when launching and landing at the same height. From a raised position the best angle is lower, and the simulator shows it as "Angle for longest range".' },
      { q: 'Does the mass of the ball change its path?', a: 'Not in this model. Without air resistance a cricket ball and a steel ball thrown alike follow the same parabola. In real air the lighter ball falls short.' },
    ],
    more: [
      {
        h: 'Range and height for each launch angle',
        p: [
          'All throws start at 20 m/s and land at ground level, with g = 9.80665 m/s², which the Gravity list rounds to 9.81.',
          'Two angles that add up to 90°, such as 30° and 60°, reach the same distance. The steeper throw stays in the air longer.',
        ],
        table: {
          head: ['Angle', 'Range', 'Maximum height', 'Flight time'],
          rows: [
            ['15°', '20.39 m', '1.37 m', '1.06 s'],
            ['30°', '35.32 m', '5.10 m', '2.04 s'],
            ['45°', '40.79 m', '10.20 m', '2.88 s'],
            ['60°', '35.32 m', '15.30 m', '3.53 s'],
            ['75°', '20.39 m', '19.03 m', '3.94 s'],
          ],
        },
      },
      {
        h: 'Projectile motion formulas',
        p: [
          'Range R = u² sin 2θ / g, maximum height H = u² sin² θ / (2g), time of flight T = 2u sin θ / g. They hold only when the ball lands at the height it started from. For a throw from a roof, use the Launch height field instead of the formulas.',
        ],
      },
    ],
  },
  'coulombs-law': {
    title: 'Coulomb\'s Law Calculator with Units (µC, nC)',
    steps: [
      'Under Solve for, choose Force, Distance or Charge 2.',
      'Enter both charges with their sign and unit.',
      'Set the Distance and, for water or glass, the Relative permittivity.',
      'Read the force, the field strength and the potential energy.',
    ],
    faq: [
      { q: 'What does a negative force mean?', a: 'The charges have opposite signs and attract each other. A positive force means they repel.' },
      { q: 'Why is the force weaker in water?', a: 'Water molecules turn their charged ends towards the charges and screen them. With a relative permittivity of 80.1 the force is 80 times smaller than in vacuum, which is one reason why salt dissolves.' },
    ],
    more: [
      {
        h: 'Coulomb\'s law formula and a worked example',
        p: [
          'F = k × q₁ × q₂ ÷ r², with k = 8.99 × 10⁹ N·m²/C². For 2 µC and −3 µC at 30 cm, change to coulombs and metres first: 8.99 × 10⁹ × 2 × 10⁻⁶ × (−3 × 10⁻⁶) ÷ 0.09 = −0.599 N. Forgetting to square the 0.30 is the usual slip.',
        ],
      },
      {
        h: 'What distance does to the force',
        p: [
          'Inside a hydrogen atom the electron and proton, 5.29 × 10⁻¹¹ m apart, attract each other with 8.24 × 10⁻⁸ N.',
        ],
        table: {
          head: ['Distance', 'Force', 'Compared with 30 cm'],
          rows: [
            ['15 cm', '2.397 N', '4 times'],
            ['30 cm', '0.599 N', '1'],
            ['60 cm', '0.150 N', '1/4'],
            ['90 cm', '0.067 N', '1/9'],
          ],
        },
      },
    ],
  },
  'density-calculator': {
    title: 'Density Calculator: Mass, Volume, Materials',
    steps: [
      'Under Solve for, choose Density, Mass or Volume.',
      'Enter the two known values with their units.',
      'For mass or volume, choose a material under Pick a common value.',
      'Read the result and see whether the object floats in fresh water.',
    ],
    faq: [
      { q: 'How do I measure the volume of an odd shape?', a: 'Put it in a measuring cylinder with water. The rise in water level in millilitres equals the volume in cubic centimetres.' },
      { q: 'How can I tell whether gold is pure?', a: 'Weigh it and measure how much water it pushes away. 100 g of pure gold take 5.18 cm³. A larger volume means a lighter metal is mixed in. The test cannot show tungsten, which has almost the same density as gold.' },
    ],
    more: [
      {
        h: 'Density of common materials',
        p: [
          '1 g/cm³ equals 1,000 kg/m³. A steel ship floats because the hull is mostly air, so its average density stays below that of water.',
        ],
        table: {
          head: ['Material', 'kg/m³', 'g/cm³', 'In fresh water'],
          rows: [
            ['Air, 15 °C', '1.225', '0.0012', 'rises'],
            ['Ethanol', '789', '0.789', 'mixes'],
            ['Ice', '917', '0.917', 'floats'],
            ['Water, 4 °C', '1,000', '1', 'reference'],
            ['Concrete', '2,400', '2.4', 'sinks'],
            ['Aluminium', '2,700', '2.7', 'sinks'],
            ['Steel', '7,850', '7.85', 'sinks'],
            ['Copper', '8,960', '8.96', 'sinks'],
            ['Lead', '11,340', '11.34', 'sinks'],
            ['Mercury', '13,546', '13.55', 'sinks'],
            ['Gold', '19,300', '19.3', 'sinks'],
          ],
        },
      },
    ],
  },
  'escape-velocity': {
    title: 'Escape Velocity Calculator for Planets and Stars',
    steps: [
      'Under Solve for, choose Escape velocity, Mass of the body or Distance from centre.',
      'Pick the body from the list next to Mass of the body.',
      'Pick the same body next to Distance from its centre, or type a larger distance.',
      'Read the escape speed, the orbit speed and the gravity there.',
    ],
    faq: [
      { q: 'Do rockets have to reach 11.2 km/s at launch?', a: 'No. That is only needed for an object that is thrown and gets no further push. A rocket with running engines can leave more slowly.' },
      { q: 'What is the escape velocity from a satellite\'s height?', a: 'It drops with distance from the centre. Enter 6,771 km for 400 km above the ground and you get 10.85 km/s instead of 11.19 km/s.' },
    ],
    more: [
      {
        h: 'Escape velocity of the planets',
        p: [
          'The formula is v = √(2GM ÷ r). The mass of the rocket does not appear in it: a pebble and a spaceship need the same speed, though not the same energy. Escape speed is always √2, about 1.41 times, the speed of a circular orbit at that distance.',
        ],
        table: {
          head: ['Body', 'Escape velocity', 'Compared with Earth'],
          rows: [
            ['Moon', '2.38 km/s', '0.21'],
            ['Mercury', '4.25 km/s', '0.38'],
            ['Mars', '5.03 km/s', '0.45'],
            ['Venus', '10.36 km/s', '0.93'],
            ['Earth', '11.19 km/s', '1'],
            ['Uranus', '21.38 km/s', '1.91'],
            ['Neptune', '23.56 km/s', '2.11'],
            ['Saturn', '36.09 km/s', '3.23'],
            ['Jupiter', '60.20 km/s', '5.38'],
            ['Sun', '617.7 km/s', '55.2'],
          ],
        },
      },
    ],
  },
  'force-calculator': {
    title: 'Force Calculator: F = ma in Newton, kgf, lbf',
    steps: [
      'Under Solve for, choose Force, Mass or Acceleration.',
      'Enter the two known values, for example 1200 kg and 2.5 m/s².',
      'Read the answer in newtons, or pick kgf or lbf under Show in.',
      'Compare it with the weight on Earth shown beside it.',
    ],
    faq: [
      { q: 'Is this the engine force or the net force?', a: 'The net force. To get the engine force of a car, add friction and air drag to the result.' },
      { q: 'How many newtons is 1 kg?', a: 'A mass of 1 kg weighs 9.81 N on Earth, which is also called 1 kgf. The other way round, 1 N is the weight of about 102 g, a small apple.' },
    ],
    more: [
      {
        h: 'Force needed: examples from daily life',
        table: {
          head: ['Situation', 'Mass', 'Acceleration', 'Net force'],
          rows: [
            ['Car, 0 to 100 km/h in 10 s', '1,000 kg', '2.78 m/s²', '2,778 N'],
            ['Hard braking', '1,200 kg', '6 m/s²', '7,200 N'],
            ['Cricket ball, 0 to 40 m/s in 0.1 s', '0.16 kg', '400 m/s²', '64 N'],
          ],
        },
      },
      {
        h: 'Why you feel heavier in a lift',
        p: [
          'The floor must carry your weight and speed you up. For 60 kg and a lift that starts upwards at 1.5 m/s², the floor pushes with 60 × (9.81 + 1.5) = 679 N instead of 589 N. As it slows down near the top, the push falls to 499 N. At steady speed you feel your normal weight, however fast the lift runs.',
        ],
      },
    ],
  },
  'free-fall-calculator': {
    title: 'Free Fall Calculator: Time, Height, Speed',
    steps: [
      'Choose under What do you know: the height, the fall time or the impact speed.',
      'Enter the value and, if the object was thrown, the Initial downward speed.',
      'Leave Gravity at 9.80665 or pick the Moon or a planet.',
      'Read the fall time and the impact speed in m/s and km/h.',
    ],
    faq: [
      { q: 'How do I measure the depth of a well?', a: 'Drop a stone, time the splash and choose "I know the fall time". For deep wells subtract about 3 ms for every metre of depth, the time the sound needs to come back up.' },
      { q: 'Do heavy objects fall faster?', a: 'Not in a vacuum. On the Moon in 1971, David Scott dropped a hammer and a feather, and both landed together. On Earth the feather is slowed by air.' },
    ],
    more: [
      {
        h: 'Free fall time and speed by height',
        p: [
          'Four times the height takes only twice the time, as 5 m and 20 m show. A stone that splashes after 2 seconds has fallen 19.6 m. For stones the table is close to reality up to about 20 m; beyond that, air slows them noticeably.',
        ],
        table: {
          head: ['Height', 'Fall time', 'Impact speed'],
          rows: [
            ['1 m', '0.45 s', '4.43 m/s (15.9 km/h)'],
            ['2 m', '0.64 s', '6.26 m/s (22.5 km/h)'],
            ['5 m', '1.01 s', '9.90 m/s (35.7 km/h)'],
            ['10 m', '1.43 s', '14.00 m/s (50.4 km/h)'],
            ['20 m', '2.02 s', '19.81 m/s (71.3 km/h)'],
            ['50 m', '3.19 s', '31.32 m/s (112.7 km/h)'],
            ['100 m', '4.52 s', '44.29 m/s (159.4 km/h)'],
          ],
        },
      },
    ],
  },
  'gravity-calculator': {
    title: 'Gravitational Force Calculator (F = GMm/r²)',
    steps: [
      'Under Solve for, choose a force, surface gravity, distance, mass or Circular orbit.',
      'Enter Mass 1, or pick Earth, Moon, Mars, Jupiter or Sun.',
      'Enter Mass 2 and the Distance between centres.',
      'Read the force, or the orbit speed and period in orbit mode.',
    ],
    faq: [
      { q: 'What distance should I enter for a person on Earth?', a: 'The distance between the centres, so the radius of Earth: about 6371 km.' },
      { q: 'How strongly do two people attract each other?', a: 'Hardly at all. For 70 kg and 60 kg at 1 m the force is 2.8 × 10⁻⁷ N, less than the weight of a grain of sand.' },
    ],
    more: [
      {
        h: 'Orbit speed and period around Earth',
        p: [
          'Set Mass 1 to one Earth mass and add 6,371 km to the height above the ground.',
          'The farther out, the slower the satellite. At 42,164 km one lap takes exactly as long as one turn of the Earth, so a dish on your roof can point at a fixed spot in the sky.',
        ],
        table: {
          head: ['Orbit', 'Distance from centre', 'Speed', 'Time for one lap'],
          rows: [
            ['400 km up, like the space station', '6,771 km', '7.67 km/s', '92 minutes'],
            ['Navigation satellites', '26,560 km', '3.87 km/s', '11.97 hours'],
            ['Geostationary, TV satellites', '42,164 km', '3.07 km/s', '23.93 hours'],
            ['Moon', '3,84,400 km', '1.02 km/s', '27.5 days'],
          ],
        },
      },
    ],
  },
  'half-life-calculator': {
    title: 'Half-Life Calculator: Decay, Age, Carbon-14',
    steps: [
      'Under Solve for, choose Amount remaining, Elapsed time, Half-life or Starting amount.',
      'Pick a Substance, or Custom half-life for any other.',
      'Enter the amounts and the time with its unit.',
      'Read the result and follow the decay curve.',
    ],
    faq: [
      { q: 'Can I use this for carbon dating?', a: 'Yes, for the basic calculation. Choose "Elapsed time" and carbon-14. Published dates are also calibrated, because the amount of carbon-14 in the air has changed over time.' },
      { q: 'Is everything gone after two half-lives?', a: 'No. Half is left after one, a quarter after two, an eighth after three. After ten half-lives about 0.1% remains, and after seven it is below 1%.' },
    ],
    more: [
      {
        h: 'Carbon-14 left and the age of a sample',
        p: [
          'Calculated with a half-life of 5,700 years. Beyond about 50,000 years too little carbon-14 is left to measure.',
        ],
        table: {
          head: ['Carbon-14 left', 'Age in years'],
          rows: [
            ['90%', '866'],
            ['75%', '2,366'],
            ['50%', '5,700'],
            ['25%', '11,400'],
            ['10%', '18,935'],
            ['1%', '37,870'],
          ],
        },
      },
      {
        h: 'Iodine-131: a hospital example',
        p: [
          'The half-life is 8.03 days. Of 100 units, 50 are left after 8 days, 25 after 16 days and 7.5 after 30 days. The formula is N = N₀ × ½^(t ÷ T). Use the same time unit for t and T: dividing 30 days by a half-life in hours is the classic error in exams.',
        ],
      },
    ],
  },
  'ideal-gas-law': {
    title: 'Ideal Gas Law Calculator: PV = nRT with Units',
    steps: [
      'Under Solve for, choose Pressure, Volume, Amount or Temperature, or a combined law.',
      'Fill in the known values and pick a unit for each, such as atm, L and °C.',
      'Read the result and change its unit under Show in.',
      'For a before and after question, enter Final volume and Final temperature.',
    ],
    faq: [
      { q: 'When is the ideal gas law not accurate?', a: 'At high pressure or close to the temperature where the gas turns liquid. Molecules then attract each other and take up a noticeable part of the volume.' },
      { q: 'Why must the temperature be in kelvin?', a: 'The law compares absolute amounts of heat motion. From 10 °C to 20 °C the temperature does not double, it rises from 283.15 K to 293.15 K, only 3.5%. The page converts for you; on paper add 273.15.' },
    ],
    more: [
      {
        h: 'Gas constant R in different units',
        p: [
          'Example: 2 mol at 300 K in 10 L give 2 × 0.08206 × 300 ÷ 10 = 4.92 atm.',
        ],
        table: {
          head: ['Pressure in', 'Volume in', 'R'],
          rows: [
            ['Pa', 'm³', '8.314 J/(mol·K)'],
            ['kPa', 'L', '8.314'],
            ['atm', 'L', '0.08206'],
            ['bar', 'L', '0.08314'],
            ['mmHg', 'L', '62.36'],
          ],
        },
      },
      {
        h: 'Molar volume: 22.4 or 22.7 litres',
        p: [
          'One mole at 0 °C and 1 atm fills 22.414 L. Since 1982 IUPAC defines standard pressure as 1 bar, and then it is 22.711 L. NCERT books use the 1 bar value, many question papers the older one, so check which pressure is meant. At 25 °C and 1 atm a mole takes 24.47 L.',
        ],
      },
    ],
  },
  'kinematics-calculator': {
    title: 'SUVAT Calculator: Equations of Motion Solver',
    steps: [
      'Enter any three of displacement, initial velocity, final velocity, acceleration and time.',
      'Leave exactly two boxes empty.',
      'Give a braking or upward motion a negative acceleration.',
      'Read both solutions if two are shown, then look at the graph and the table.',
    ],
    faq: [
      { q: 'Why do I sometimes get two solutions?', a: 'A ball thrown upwards passes the same height twice, once going up and once coming down. Both times satisfy the same numbers.' },
      { q: 'How far does a car travel while braking from 90 km/h?', a: '90 km/h is 25 m/s. With v = 0 and a = −6 m/s² the car needs 4.17 s and 52.1 m, plus the distance covered before the driver reacts, 25 m for each second.' },
    ],
    more: [
      {
        h: 'Which equation of motion to use',
        p: [
          'Look for the quantity that is neither given nor asked, and take the equation without it.',
        ],
        table: {
          head: ['Missing', 'Equation'],
          rows: [
            ['s', 'v = u + at'],
            ['a', 's = ½(u + v)t'],
            ['v', 's = ut + ½at²'],
            ['u', 's = vt − ½at²'],
            ['t', 'v² = u² + 2as'],
          ],
        },
      },
      {
        h: 'A ball thrown upwards',
        p: [
          'With u = 20 m/s, a = −9.8 m/s² and s = 15 m, two times fit: 0.99 s on the way up at 10.3 m/s, and 3.09 s on the way down at −10.3 m/s. The minus sign shows the direction. Speed and height are the same at both moments.',
        ],
      },
    ],
  },
  'kinetic-energy': {
    title: 'Kinetic Energy Calculator: ½mv² with km/h',
    steps: [
      'Under Solve for, choose Kinetic energy, Speed or Mass.',
      'Enter Mass and Speed; km/h needs no conversion.',
      'Read the energy in kJ or another unit, and the momentum.',
      'Compare it with the fall height given in the note.',
    ],
    faq: [
      { q: 'Does the direction of travel matter?', a: 'No. Kinetic energy depends only on speed. Momentum, which is also shown, does have a direction.' },
      { q: 'How do I calculate it by hand with km/h?', a: 'Divide km/h by 3.6 first. 72 km/h is 20 m/s, so a 1,500 kg car has ½ × 1,500 × 20² = 300,000 J. Without the conversion the answer is almost 13 times too large.' },
    ],
    more: [
      {
        h: 'Kinetic energy of a car at different speeds',
        p: [
          'The table is for a small car of 1,200 kg. The last column is the height from which it would have to fall to hit equally hard.',
          'Going from 60 to 80 km/h is one third more speed but 78% more energy, and the brakes must turn all of it into heat. That is also why the braking distance grows with the square of the speed.',
        ],
        table: {
          head: ['Speed', 'Kinetic energy', 'Equal to a fall from'],
          rows: [
            ['40 km/h', '74.1 kJ', '6.3 m'],
            ['60 km/h', '166.7 kJ', '14.2 m'],
            ['80 km/h', '296.3 kJ', '25.2 m'],
            ['100 km/h', '463.0 kJ', '39.3 m'],
          ],
        },
      },
    ],
  },
  'lens-formula': {
    title: 'Lens Formula Calculator: Image Distance, Power',
    steps: [
      'Under Solve for, choose Image distance, Focal length or Object distance.',
      'Enter the Focal length, negative for a concave lens.',
      'Enter the object distance and Object height as positive numbers.',
      'Read where the image is, how large it is and whether it is real or virtual.',
    ],
    faq: [
      { q: 'Which sign convention is used?', a: 'The "real is positive" convention: converging lenses have a positive focal length, and an image on the far side of the lens has a positive distance.' },
      { q: 'My NCERT book writes 1/f = 1/v − 1/u. Is that different?', a: 'Only the signs differ. There the object distance u is negative, here it is entered as a positive number. For f = 10 cm and an object 30 cm away, both give an image at 15 cm. The magnification signs agree too: −0.5 means inverted and half as large.' },
    ],
    more: [
      {
        h: 'Image formed by a convex lens (f = 10 cm)',
        p: [
          'A concave lens always gives a small, upright, virtual image: with f = −10 cm and the object at 30 cm it stands at −7.5 cm. Power in dioptres is 1 ÷ f in metres, so f = 10 cm means +10 D.',
        ],
        table: {
          head: ['Object at', 'Image at', 'Magnification', 'Image'],
          rows: [
            ['60 cm', '12 cm', '−0.2', 'Real, inverted, small, as in a camera'],
            ['30 cm', '15 cm', '−0.5', 'Real, inverted, smaller'],
            ['20 cm (2F)', '20 cm', '−1', 'Real, inverted, same size'],
            ['15 cm', '30 cm', '−2', 'Real, inverted, larger, as in a projector'],
            ['10 cm (F)', 'infinity', 'none', 'No image, parallel rays'],
            ['5 cm', '−10 cm', '2', 'Virtual, upright, larger: a magnifying glass'],
          ],
        },
      },
    ],
  },
  'momentum-calculator': {
    title: 'Momentum Calculator: Impulse and Collisions',
    steps: [
      'Under Solve for, choose Momentum, Impact force or Head-on collision.',
      'Enter Mass and Velocity with their units.',
      'For a collision, add the mass and velocity of object 2.',
      'Read the speeds after sticking together and after an elastic bounce.',
    ],
    faq: [
      { q: 'How do I enter objects moving towards each other?', a: 'Give one of them a negative velocity. Positive and negative simply mean opposite directions along the line.' },
      { q: 'Can a small object have more momentum than a large one?', a: 'Yes, if it is fast enough. A 0.16 kg cricket ball at 40 m/s has 6.4 kg·m/s, more than a 60 kg person who creeps along at 0.1 m/s with 6 kg·m/s.' },
    ],
    more: [
      {
        h: 'Why airbags reduce the force',
        p: [
          'A person of 70 kg in a car at 50 km/h has a momentum of 972 kg·m/s. It must go to zero either way; only the time differs.',
        ],
        table: {
          head: ['Stopped by', 'Time', 'Average force'],
          rows: [
            ['Hard dashboard', '10 ms', '97,222 N'],
            ['Seat belt and airbag', '100 ms', '9,722 N'],
          ],
        },
      },
      {
        h: 'A collision worked out',
        p: [
          'A 75 kg skater at 6 m/s meets a 50 kg skater at −2 m/s. The total momentum is 450 − 100 = 350 kg·m/s. If they hold on to each other, they glide at 350 ÷ 125 = 2.8 m/s, and 960 J of motion energy turn into heat and sound.',
        ],
      },
    ],
  },
  'pendulum-calculator': {
    title: 'Pendulum Calculator: Period, Length, Gravity',
    steps: [
      'Under Solve for, choose Period, Length or Gravity.',
      'Enter the length from the pivot to the centre of the bob.',
      'Set the Swing angle from vertical, for example 10°.',
      'Compare Period with Period with angle correction.',
    ],
    faq: [
      { q: 'How long is a pendulum that ticks once per second?', a: 'A full swing there and back must take two seconds, which needs a length of about 99.4 cm on Earth.' },
      { q: 'How do I measure g with a pendulum at school?', a: 'Time 20 full swings, divide by 20 and choose Solve for Gravity. With a length of 1 m and a period of 2.01 s you get 9.77 m/s². Timing many swings makes the error of your thumb much smaller.' },
    ],
    more: [
      {
        h: 'Length and period of a simple pendulum',
        p: [
          'Four times the length doubles the period. The weight of the bob plays no part.',
        ],
        table: {
          head: ['Length', 'Period', 'Swings per minute'],
          rows: [
            ['10 cm', '0.634 s', '94.6'],
            ['25 cm', '1.003 s', '59.8'],
            ['50 cm', '1.419 s', '42.3'],
            ['1 m', '2.006 s', '29.9'],
            ['2 m', '2.837 s', '21.1'],
          ],
        },
      },
      {
        h: 'How much the swing angle matters',
        p: [
          'The school formula is only 0.05% off at 5° and 0.19% at 10°. At 30° the true period is 1.7% longer, at 60° 7.3% and at 90° 18%. That is why lab instructions ask for less than 10°.',
        ],
      },
    ],
  },
  'potential-energy': {
    title: 'Potential Energy Calculator (mgh)',
    steps: [
      'Under Solve for, choose Potential energy, Height or Mass.',
      'Enter Mass and Height with their units.',
      'Leave Gravity at the Earth value or pick another body from the list.',
      'Read the energy in J, kJ or kWh and the impact speed if dropped.',
    ],
    faq: [
      { q: 'Does mgh work for satellites?', a: 'No. It assumes gravity stays constant, which is fine for buildings and mountains. For satellites, gravity gets weaker with distance and the general formula −GMm ÷ r is needed.' },
      { q: 'Can potential energy be negative?', a: 'Yes. Zero is wherever you choose it. If the table top is zero, a pen on the floor 0.75 m below has a negative value. Only differences in height matter.' },
    ],
    more: [
      {
        h: 'Potential energy in everyday examples',
        table: {
          head: ['Object', 'Mass', 'Height', 'Energy'],
          rows: [
            ['Mobile phone on a table', '0.2 kg', '0.75 m', '1.47 J'],
            ['School bag on the first floor', '6 kg', '3 m', '177 J'],
            ['Person on the third floor', '60 kg', '9 m', '5,296 J'],
            ['Full 1,000 litre roof tank', '1,000 kg', '10 m', '98,067 J'],
          ],
        },
      },
      {
        h: 'What it costs to fill a roof tank',
        p: [
          'Lifting 1,000 litres by 10 m takes 98,067 J, which is only 0.027 kWh. Small pumps turn perhaps a third of the electricity into lift, so the meter counts about 0.08 kWh. Even at ₹8 per unit that is less than one rupee per tank.',
        ],
      },
    ],
  },
  'pressure-calculator': {
    title: 'Pressure Calculator: psi, bar, kPa and Depth',
    steps: [
      'Under Solve for, choose Pressure from force and area or Pressure at a depth.',
      'Enter Force and Area, or Depth and the liquid.',
      'Pick the unit you want under Show in.',
      'For depth, read the absolute value too, which adds the air above the liquid.',
    ],
    faq: [
      { q: 'How fast does pressure rise when diving?', a: 'By about one atmosphere for every 10 metres of water, so at 10 m the total pressure is roughly twice that at the surface.' },
      { q: 'Why does a sharp knife cut better?', a: 'The same force acts on a smaller area. Pushing with 20 N on an edge of 0.2 mm² gives 100 MPa, while a blunt edge of 2 mm² gets only 10 MPa.' },
    ],
    more: [
      {
        h: 'Tyre pressure and other units: psi to bar and kPa',
        p: [
          'A tyre gauge shows the pressure above the outside air. A flat tyre reads 0 psi although it still holds 1 bar of air.',
        ],
        table: {
          head: ['psi', 'bar', 'kPa', 'Typical for'],
          rows: [
            ['14.7', '1.01', '101.3', 'Air at sea level, 1 atm, 760 mmHg'],
            ['30', '2.07', '206.8', 'Small car'],
            ['32', '2.21', '220.6', 'Car'],
            ['35', '2.41', '241.3', 'Loaded car'],
            ['90', '6.21', '620.5', 'Racing bicycle'],
          ],
        },
      },
      {
        h: 'Pressure under water',
        p: [
          'In sea water every metre adds about 10 kPa. At 5 m the liquid alone gives 50.3 kPa, at 20 m 201 kPa and at 30 m 302 kPa. The width of the pool does not matter, only the depth.',
        ],
      },
    ],
  },
  'specific-heat': {
    title: 'Specific Heat Calculator: Q = mcΔT',
    steps: [
      'Under Solve for, choose Heat energy, Mass or Final temperature in water.',
      'Enter Mass and pick a material next to Specific heat capacity.',
      'Enter the Temperature change, or both temperatures in the mixing mode.',
      'Read the result in kJ, kcal or kWh.',
    ],
    faq: [
      { q: 'Can I use this for melting ice?', a: 'Not for the melting itself. While ice melts its temperature stays at 0 °C and it absorbs an extra 334 kJ per kilogram.' },
      { q: 'How much electricity does a geyser need for a bucket bath?', a: 'For 15 litres heated by 30 °C it is 15 × 4,184 × 30 = 1,883 kJ, or 0.52 kWh. A 2,000 W geyser needs about 16 minutes, a little more with heat loss.' },
    ],
    more: [
      {
        h: 'Specific heat of common materials',
        p: [
          'The middle column is the energy in joules that warms 1 kg by 1 °C. The last one shows how far one kilojoule warms 1 kg.',
          'For each degree, water stores nine times as much heat as the same mass of iron. This is why coastal cities such as Mumbai have milder days and nights than Delhi.',
        ],
        table: {
          head: ['Material', 'J/(kg·K)', 'Warming by 1 kJ'],
          rows: [
            ['Water', '4,184', '0.24 °C'],
            ['Ethanol', '2,440', '0.41 °C'],
            ['Ice', '2,050', '0.49 °C'],
            ['Air', '1,005', '1.00 °C'],
            ['Aluminium', '897', '1.11 °C'],
            ['Glass', '840', '1.19 °C'],
            ['Iron', '449', '2.23 °C'],
            ['Copper', '385', '2.60 °C'],
            ['Gold, lead', '129', '7.75 °C'],
          ],
        },
      },
    ],
  },
  'wave-calculator': {
    title: 'Wavelength and Frequency Calculator (λ = v/f)',
    steps: [
      'Under Solve for, choose Wavelength, Frequency or Wave speed.',
      'Pick the wave under Pick a common value, for example Light in vacuum.',
      'Enter the known value with its unit, such as 98.3 MHz or 500 nm.',
      'Read the result, the period and, for light, the band and photon energy.',
    ],
    faq: [
      { q: 'Does the frequency change when light enters glass?', a: 'No. The speed and the wavelength both get smaller, while the frequency and therefore the colour stay the same.' },
      { q: 'How long is the wave of a 440 Hz tone?', a: 'In air at 20 °C it is 343 ÷ 440 = 0.78 m. In water the same tone is 3.37 m long, because sound travels at 1,482 m/s there.' },
    ],
    more: [
      {
        h: 'Wavelength of radio, Wi-Fi and light',
        p: [
          'Long waves bend around walls more easily, which is one reason why 2.4 GHz reaches further through a flat than 5 GHz. A simple aerial is about a quarter of the wavelength long: 75 cm for FM.',
        ],
        table: {
          head: ['Signal', 'Frequency', 'Wavelength'],
          rows: [
            ['AM radio', '1 MHz', '300 m'],
            ['FM radio', '100 MHz', '3.0 m'],
            ['Wi-Fi, Bluetooth', '2.4 GHz', '12.5 cm'],
            ['5G mobile', '3.5 GHz', '8.6 cm'],
            ['Wi-Fi, fast band', '5 GHz', '6.0 cm'],
            ['Red light', '428 THz', '700 nm'],
            ['Green light', '566 THz', '530 nm'],
            ['Violet light', '749 THz', '400 nm'],
          ],
        },
      },
    ],
  },
  'work-power-calculator': {
    title: 'Work and Power Calculator: Joules, Watts, HP',
    steps: [
      'Under Solve for, choose what you need, for example Power from work and time.',
      'Enter Force, Distance, Time or Speed with units.',
      'Set the angle to 0 if you push straight in the direction of motion.',
      'Read work and power, and pick kWh or hp under Show in.',
    ],
    faq: [
      { q: 'Why does the angle matter?', a: 'Only the part of the force along the motion does work. Pulling a suitcase by a handle at 30° uses about 87% of your force to move it forward.' },
      { q: 'How much power do I use on the stairs?', a: 'Climbing 3 m in 4 seconds with 60 kg means 1,765 J of work, so 441 W or 0.6 hp. Walking slowly in 12 seconds takes the same work at 147 W.' },
    ],
    more: [
      {
        h: 'HP to kW table for motors and pumps',
        p: [
          'The list has two kinds of horsepower: hp is 745.7 W, PS (metric, used for cars) is 735.5 W. The plate of a motor states what comes out at the shaft; it draws more from the mains, because part is lost as heat.',
        ],
        table: {
          head: ['hp', 'Watts', 'kW'],
          rows: [
            ['0.5', '373', '0.37'],
            ['1', '746', '0.75'],
            ['1.5', '1,119', '1.12'],
            ['2', '1,491', '1.49'],
            ['3', '2,237', '2.24'],
            ['5', '3,729', '3.73'],
            ['7.5', '5,593', '5.59'],
            ['10', '7,457', '7.46'],
          ],
        },
      },
    ],
  },
  'light-year-converter': {
    title: 'Light Year to KM, AU and Parsec Converter',
    steps: [
      'Choose Type your own or a real Distance such as Sirius.',
      'Enter the Value and set From and To.',
      'Read the result and how long light and Voyager 1 would take.',
      'Use the table In every unit, or save it with CSV.',
    ],
    faq: [
      { q: 'Is a light-year a time or a distance?', a: 'A distance: how far light travels in one year, about 9.46 trillion kilometres.' },
      { q: 'How is one light-year in km worked out?', a: 'Light covers 299,792.458 km each second and a year of 365.25 days has 31,557,600 seconds. Multiplied, that is 9,460,730,472,581 km, or about 9.46 lakh crore km.' },
    ],
    more: [
      {
        h: 'Distances in space in km and light time',
        p: [
          'When you see Sirius at night, you see light that left it more than eight years ago. Astronomers prefer the parsec, 3.26 light-years, because it follows from the angle by which a near star shifts while the Earth goes round the Sun.',
        ],
        table: {
          head: ['From here to', 'Kilometres', 'Light needs'],
          rows: [
            ['Moon', '3,84,400', '1.28 seconds'],
            ['Sun', '14.96 crore', '8.3 minutes'],
            ['Neptune, from the Sun', '449.8 crore', '4.2 hours'],
            ['Proxima Centauri', '4.02 × 10¹³', '4.25 years'],
            ['Sirius', '8.14 × 10¹³', '8.6 years'],
            ['Centre of the Milky Way', '2.52 × 10¹⁷', '26,670 years'],
            ['Andromeda Galaxy', '2.37 × 10¹⁹', '25 lakh years'],
          ],
        },
      },
    ],
  },
  'planet-weight': {
    title: 'Your Weight on Moon, Mars and Other Planets',
    steps: [
      'Enter Your weight on Earth and choose kg, lb or N.',
      'Enter your Jump height on Earth in cm, for example 40.',
      'Read the weight on the Moon, Mars and Jupiter at the top.',
      'See all 14 worlds in the chart and table, or save them with CSV.',
    ],
    faq: [
      { q: 'Could I stand on Jupiter?', a: 'No, it has no solid surface. The value is the gravity at the level where its pressure equals that at sea level on Earth.' },
      { q: 'Why is my weight on the Moon one sixth?', a: 'The Moon has only 1.2% of the Earth\'s mass, but its surface is much closer to the centre. Both together give a gravity of 1.62 m/s², 16.5% of ours.' },
    ],
    more: [
      {
        h: 'Weight chart: Earth, Moon, Mars, Jupiter',
        p: [
          'The numbers are what a bathroom scale made on Earth would show there. A balance with weights on the other pan would show the same as at home, since both sides get lighter together. Mercury and Mars pull almost equally: Mercury is smaller but far denser.',
        ],
        table: {
          head: ['On Earth', 'On the Moon', 'On Mars', 'On Jupiter'],
          rows: [
            ['40 kg', '6.6 kg', '15.1 kg', '101.1 kg'],
            ['50 kg', '8.3 kg', '18.9 kg', '126.4 kg'],
            ['60 kg', '9.9 kg', '22.7 kg', '151.7 kg'],
            ['70 kg', '11.6 kg', '26.5 kg', '177.0 kg'],
            ['80 kg', '13.2 kg', '30.3 kg', '202.2 kg'],
            ['90 kg', '14.9 kg', '34.0 kg', '227.5 kg'],
          ],
        },
      },
    ],
  },
  'scientific-constants': {
    title: 'Physical Constants List with Values and Units',
    steps: [
      'Type a name, symbol or unit into the search box, for example Planck or J K⁻¹.',
      'Narrow the list with a group such as Electromagnetic or Atomic and nuclear.',
      'Check the line under the value: Exact value, or the uncertainty with ±.',
      'Press Copy for one value, or CSV for all 69.',
    ],
    faq: [
      { q: 'Why are some constants exact?', a: 'Since 2019 the SI units are defined by fixing the values of seven constants, including the speed of light, the Planck constant and the elementary charge. They no longer have any uncertainty.' },
      { q: 'In which form does Copy give the number?', a: 'As plain text such as 6.62607015e-34, without spaces or a unit. Excel, Python and most calculators\' import functions read that form directly.' },
    ],
    more: [
      {
        h: 'Constants rounded for class 11 and 12 numericals',
        p: [
          'G is the least precisely known of these: only about four digits are certain. All others are known to at least nine digits or fixed by definition.',
        ],
        table: {
          head: ['Constant', 'Symbol', 'Rounded value'],
          rows: [
            ['Speed of light', 'c', '3.00 × 10⁸ m/s'],
            ['Gravitational constant', 'G', '6.67 × 10⁻¹¹ N·m²/kg²'],
            ['Planck constant', 'h', '6.63 × 10⁻³⁴ J·s'],
            ['Elementary charge', 'e', '1.60 × 10⁻¹⁹ C'],
            ['Electron mass', 'mₑ', '9.11 × 10⁻³¹ kg'],
            ['Proton mass', 'mₚ', '1.67 × 10⁻²⁷ kg'],
            ['Avogadro constant', 'Nₐ', '6.022 × 10²³ per mol'],
            ['Gas constant', 'R', '8.314 J/(mol·K)'],
            ['Boltzmann constant', 'k', '1.38 × 10⁻²³ J/K'],
            ['Vacuum permittivity', 'ε₀', '8.85 × 10⁻¹² F/m'],
          ],
        },
      },
    ],
  },
  'flashcards-maker': {
    title: 'Flashcard Maker: Study, Print, Import CSV',
    steps: [
      'Press New deck, name it and add cards under Edit cards.',
      'Or open Import / export and paste two columns, question and answer.',
      'Go to Study, flip with Space and answer Again or I knew it.',
      'For paper cards, use Print or PDF: eight per A4 sheet, folded in the middle.',
    ],
    more: [
      {
        h: 'Flashcard list: what to paste',
        p: [
          'Put a comma between front and back. If the text itself has a comma, set it in double quotes: "red, green, blue".',
        ],
        table: {
          head: ['Front', 'Back'],
          rows: [
            ['भाववाचक संज्ञा का उदाहरण?', 'मिठास'],
            ['Valency of aluminium', '3'],
            ['Year of the Quit India Movement', '1942'],
            ['Derivative of sin x', 'cos x'],
          ],
        },
      },
      {
        h: 'Cards that stick',
        p: [
          'Ask one thing per card. "Explain photosynthesis" is too large; "Which gas do plants take in?" has one clear answer. Tick Show the back first every few days, since knowing the capital of a state is not the same as knowing the state of a capital. Each card carries a level from New or missed to Known, and one miss sends it back to the start.',
        ],
      },
    ],
  },
  'quiz-maker': {
    title: 'Quiz Maker: MCQ Test with Answer Key to Print',
    steps: [
      'Type a Quiz title and your Questions, with an empty line between them.',
      'Put a star before the right option, as in *B) Jupiter.',
      'Tick Shuffle questions and options for a new order in every round.',
      'Use Take the quiz on screen, or open Print for the paper and its answer key.',
    ],
    faq: [
      { q: 'Can I mark the answer in another way?', a: 'Yes. Instead of a star you can add a line such as "Answer: B" under the options.' },
      { q: 'How many options can a question have?', a: 'Two to eight, so true or false questions work as well. Two options such as "A) True" and "*B) False" are enough.' },
    ],
    more: [
      {
        h: 'MCQ format you can paste',
        p: [
          'Questions copied from Word or WhatsApp work in several forms.',
          'If something is missing, a message names the question, for example "Question 3 has no right answer". The printed paper has a circle before each option, and the key follows on its own last page, so you can hand out the first pages and keep that one.',
        ],
        table: {
          head: ['You type', 'How it is read'],
          rows: [
            ['1. Capital of Kerala?', 'The question; the number is dropped and set again'],
            ['A) Kochi', 'An option'],
            ['*B) Thiruvananthapuram', 'The right option'],
            ['(c) Kozhikode', 'An option, small letters are fine'],
            ['Answer: B', 'Marks option B as right, instead of the star'],
          ],
        },
      },
    ],
  },
  'bibliography-formatter': {
    title: 'Bibliography Formatter: Sort, Clean, BibTeX to APA',
    steps: [
      'Paste one reference per line, or open a .bib or .txt file.',
      'For BibTeX, choose the Citation style: APA 7, MLA 9, Chicago or Harvard.',
      'Set the Heading, the Line spacing and whether to sort and remove duplicates.',
      'Press Copy, or download the list with Word.',
    ],
    faq: [
      { q: 'How are references sorted?', a: 'In alphabetical order from the start of each entry. A leading "A", "An" or "The" is ignored, as style guides ask for entries that start with a title.' },
      { q: 'How do I get BibTeX from Google Scholar?', a: 'Click the quotation mark under a result and then BibTeX. Copy the entry that starts with @article or @book and paste it here; several entries can stand below each other.' },
    ],
    more: [
      {
        h: 'BibTeX to APA: before and after',
        p: [
          'Before: @article{sen2019, author={Sen, Asha and Rao, Vikram}, title={Rain and rice yields}, journal={Farm Studies}, year={2019}, volume={12}, number={3}, pages={45--61}}',
          'The braces and field names go, the volume turns italic and the double hyphen becomes a dash.',
          'After: Sen, A., & Rao, V. (2019). Rain and rice yields. Farm Studies, 12(3), 45–61.',
        ],
      },
      {
        h: 'Heading for each style',
        p: [
          'Stars around words make them italic. In plain references, put them around the book or journal title: *Farm Studies*. A duplicate is removed only if both lines say the same thing.',
        ],
        table: {
          head: ['Style', 'Usual heading'],
          rows: [
            ['APA', 'References'],
            ['MLA', 'Works Cited'],
            ['Chicago', 'Bibliography'],
            ['Harvard', 'Reference list'],
          ],
        },
      },
    ],
  },
  'citation-generator': {
    title: 'Citation Generator: APA 7, MLA 9, Harvard',
    steps: [
      'Choose the style and then Book, Website or Journal.',
      'Type Authors, one per line, and the title, year and publisher.',
      'Copy the full entry and the in-text citation.',
      'Press Add to my list for each source and download the sorted list.',
    ],
    more: [
      {
        h: 'One book in four citation styles',
        p: [
          'The book title is set in italics in all four. APA and Harvard point to the year, MLA to the page, here page 12. For two authors APA writes "&" inside the brackets, the others write "and".',
        ],
        table: {
          head: ['Style', 'Entry in the list', 'In the text'],
          rows: [
            ['APA 7', 'Kahneman, D. (2011). Thinking, fast and slow. Farrar, Straus and Giroux.', '(Kahneman, 2011)'],
            ['MLA 9', 'Kahneman, Daniel. Thinking, fast and slow. Farrar, Straus and Giroux, 2011.', '(Kahneman 12)'],
            ['Chicago', 'Kahneman, Daniel. Thinking, fast and slow. New York: Farrar, Straus and Giroux, 2011.', 'Footnote'],
            ['Harvard', 'Kahneman, D. (2011) Thinking, fast and slow. New York: Farrar, Straus and Giroux.', '(Kahneman, 2011)'],
          ],
        },
      },
    ],
  },
  'classroom-timer': {
    title: 'Classroom Timer: Full Screen Countdown',
    steps: [
      'Press a preset such as 10 min, or type Minutes and Seconds.',
      'Name the task under Activity and set Warn when left.',
      'Press Full screen for the projector, then Start.',
      'Use Pause, or +1 min when a group needs longer.',
    ],
    faq: [
      { q: 'Does the timer stay correct if I switch tabs?', a: 'Yes. It works from the clock time, not from counted seconds. Browsers slow down hidden tabs, so the sound can come late. Keep the tab visible if you need it.' },
      { q: 'When does the colour of the ring change?', a: 'First at the warning time you set, with one beep, and again in the last ten seconds. At zero a message says that time is up and you hear four beeps.' },
      { q: 'Why is there no sound?', a: 'Browsers allow sound only after a click, so begin with the Start button. Then check that Sound is ticked and the classroom speakers, not the laptop, are chosen as output.' },
    ],
    more: [
      {
        h: 'How long to set the timer',
        p: [
          'These are starting values; watch how many pupils finish and adjust next time. Write the task on the board before you start the clock, or the first minute goes into questions. A period of 40 minutes rarely holds more than two timed activities with time to talk about the results.',
        ],
        table: {
          head: ['Activity', 'Minutes', 'Warning'],
          rows: [
            ['Think, then tell your partner', '2', '30 seconds'],
            ['Silent reading of one page', '5', '1 minute'],
            ['Group poster or discussion', '15', '5 minutes'],
            ['Class test on one chapter', '30', '5 minutes'],
          ],
        },
      },
    ],
  },
  'group-maker': {
    title: 'Random Group Maker for Students and Teams',
    steps: [
      'Paste the names, one per line.',
      'Under Split by, choose Number of groups or Most people per group and set the Number.',
      'List pairs who should not meet under Keep apart, for example Maya, Liam.',
      'Press Shuffle again until you are happy, then Copy or CSV.',
    ],
    faq: [
      { q: 'What if people cannot be divided evenly?', a: 'The extra people are spread over the first groups, so no group is more than one person larger than another. If you set a group size, no group gets more people than that.' },
      { q: 'Does it always keep people apart?', a: 'It tries many draws and swaps. If a line names more people than there are groups, two of them must meet, and a warning tells you to make more groups.' },
    ],
    more: [
      {
        h: 'How a class divides into groups',
        p: [
          'Groups of three or four keep everybody busy; from six on, somebody usually watches. Draw the groups on the projector in front of the class, so that nobody suspects the teacher of picking. For table tennis pairs or lab partners, choose Most people per group with 2.',
        ],
        table: {
          head: ['Pupils', '4 groups', '5 groups', '6 groups'],
          rows: [
            ['20', '5, 5, 5, 5', '4 each', '4, 4, 3, 3, 3, 3'],
            ['30', '8, 8, 7, 7', '6 each', '5 each'],
            ['35', '9, 9, 9, 8', '7 each', '6, 6, 6, 6, 6, 5'],
            ['42', '11, 11, 10, 10', '9, 9, 8, 8, 8', '7 each'],
          ],
        },
      },
    ],
  },
  'seating-chart-maker': {
    title: 'Classroom Seating Chart Maker: Print or PDF',
    steps: [
      'Type the names, one per line, and a Title.',
      'Set Rows, Seats per row and Aisle after every so that the plan looks like your room.',
      'Choose Remove desks and click the places that do not exist.',
      'Go back to Move people, swap seats, and use Print, PDF or PNG.',
    ],
    faq: [
      { q: 'Will changing the class size mix up my seats?', a: 'Changing rows, seats per row or the name list fills the seats again in list order. Set the room up first, then move people.' },
      { q: 'What is the largest room it can show?', a: 'Ten rows with ten seats each, so 100 desks. If there are more names than desks, a message says how many people have no seat.' },
    ],
    more: [
      {
        h: 'Seating plans for common class sizes',
        p: [
          'Before you shuffle, note who needs the front row because of glasses or hearing, and move these pupils there afterwards. For a class test, remove every second desk: the names then spread out with a gap between neighbours. The front of the class is at the top of the chart, as you see the room from the last row.',
        ],
        table: {
          head: ['Pupils', 'Rows × seats', 'Aisle after', 'Free seats'],
          rows: [
            ['24', '4 × 6', '2 seats', '0'],
            ['30', '5 × 6', '3 seats', '0'],
            ['40', '5 × 8', '2 seats', '0'],
            ['45', '6 × 8', '2 seats', '3'],
            ['60', '6 × 10', '2 seats', '0'],
          ],
        },
      },
    ],
  },
  'attendance-calculator': {
    title: '75% Attendance Calculator: Classes You Can Miss',
    steps: [
      'Enter Classes held so far and Classes attended.',
      'Set Required attendance; it starts at 75%.',
      'Add Classes left this term if you know the number.',
      'Read how many classes you can miss or must attend in a row.',
    ],
    faq: [
      { q: 'How many classes must I attend to reach 75%?', a: 'If you attended A of H classes, you need (0.75 × H − A) ÷ 0.25 more classes in a row, rounded up. For 56 of 80 classes that is 16.' },
      { q: 'How many classes can I bunk and stay at 75%?', a: 'Divide the classes attended by 0.75, round down and subtract the classes held. With 42 of 50 attended: 42 ÷ 0.75 = 56, so you can miss the next 6.' },
    ],
    more: [
      {
        h: '75% attendance table',
        p: [
          'Count all classes of the term, from the first to the last.',
          'Every missed class costs more than one attended class wins back: at 75% you need three classes to make up for one. Many colleges count each subject separately and treat medical leave under their own rules, so run the numbers per subject and ask the office.',
        ],
        table: {
          head: ['Classes in the term', 'Must attend', 'Can miss'],
          rows: [
            ['40', '30', '10'],
            ['60', '45', '15'],
            ['90', '68', '22'],
            ['100', '75', '25'],
            ['120', '90', '30'],
            ['150', '113', '37'],
            ['180', '135', '45'],
            ['200', '150', '50'],
          ],
        },
      },
    ],
  },
  'cgpa-to-gpa-4': {
    title: 'CGPA to GPA Converter: 10 Point to 4.0 Scale',
    steps: [
      'Enter Your CGPA.',
      'Set the CGPA scale: Out of 10, 7 or 5.',
      'For Germany, enter the Minimum passing CGPA of your university.',
      'Read the GPA, the share of the maximum and the German grade.',
    ],
    faq: [
      { q: 'Will a US university accept this GPA?', a: 'Most ask for your original CGPA and scale and convert it themselves, or through an evaluator. Enter a converted GPA only if the form asks for one.' },
      { q: 'What is a CGPA of 7.5 in GPA?', a: 'With the linear method it is 7.5 ÷ 10 × 4 = 3.0. Evaluators who grade each course may arrive at a higher or lower number.' },
    ],
    more: [
      {
        h: 'CGPA to GPA and German grade chart',
        p: [
          'German grades are for a passing CGPA of 4.',
          'The German formula is 1 + 3 × (10 − CGPA) ÷ (10 − passing CGPA), where 1.0 is the top grade and 4.0 a bare pass. A higher passing mark makes your grade worse: with a pass at 5, a CGPA of 8 turns from 2.0 into 2.2.',
        ],
        table: {
          head: ['CGPA', 'GPA (4.0)', 'German grade'],
          rows: [
            ['10', '4.00', '1.0'],
            ['9', '3.60', '1.5'],
            ['8.2', '3.28', '1.9'],
            ['8', '3.20', '2.0'],
            ['7', '2.80', '2.5'],
            ['6', '2.40', '3.0'],
            ['5', '2.00', '3.5'],
          ],
        },
      },
    ],
  },
  'grade-curve-calculator': {
    title: 'Grade Curve Calculator: 6 Ways to Curve Marks',
    steps: [
      'Paste Scores, one per line, with or without names.',
      'Set the Maximum score and choose a Method.',
      'Keep Never lower a score ticked to protect the top of the class.',
      'Compare Original and Curved for each student and save the CSV.',
    ],
    faq: [
      { q: 'What is a square root curve?', a: 'The score as a fraction of the maximum is replaced by its square root. A 64 out of 100 becomes 80. Low scores gain more than high ones.' },
      { q: 'Which method helps weak students most?', a: 'The square root curve. In the example it lifts 39 by 23.4 marks but 80 by only 9.4. Scaling does the opposite: 39 gains 9.8 and 80 gains 20.' },
    ],
    more: [
      {
        h: 'Six curving methods on the same marks',
        p: [
          'The sample class has an average of 59.9 and a best score of 80.',
          'One very high score spoils the first and third method, since they are tied to the best student. If one pupil has 98, nobody else gains much.',
        ],
        table: {
          head: ['Method', '39 becomes', '62 becomes', '80 becomes', 'New average'],
          rows: [
            ['Add points up to the maximum', '59', '82', '100', '79.9'],
            ['Add 5 points', '44', '67', '85', '64.9'],
            ['Scale to the maximum', '48.8', '77.5', '100', '74.8'],
            ['Square root', '62.4', '78.7', '89.4', '77'],
            ['Average 70, top 95', '44.1', '72.6', '95', '70'],
            ['Bell curve, 70 ± 10', '52.8', '71.8', '86.6', '70'],
          ],
        },
      },
    ],
  },
  'marks-needed-calculator': {
    title: 'Marks Needed in Final Exam Calculator',
    steps: [
      'Enter Your average so far in percent.',
      'Set the Weight of the final exam.',
      'Enter the Overall grade you want and what the final exam is out of.',
      'Read the marks you need, and compare Other goals in the table.',
    ],
    faq: [
      { q: 'What if the answer is "Not possible"?', a: 'Even full marks in the final would not reach that goal. "Highest possible overall" shows the best result you can still get.' },
      { q: 'How do I work it out by hand?', a: 'Subtract what you already have from the goal and divide by the weight of the final. With 72% so far, a final worth 40% and a goal of 80%: (80 − 72 × 0.6) ÷ 0.4 = 92%.' },
    ],
    more: [
      {
        h: 'Final exam worth 70%: what you need',
        p: [
          'Many Indian universities count internals for 30% and the end-semester exam for 70%. The table shows the score needed in that exam.',
          'Ten more marks in internals save you about four in the final. Many universities also ask for a minimum in the written exam itself, whatever the overall result, so check that rule before you rely on the low figures.',
        ],
        table: {
          head: ['Internal average', 'To pass with 40%', 'For 50%', 'For 60%', 'For 75%'],
          rows: [
            ['50%', '35.7%', '50%', '64.3%', '85.7%'],
            ['60%', '31.4%', '45.7%', '60%', '81.4%'],
            ['70%', '27.1%', '41.4%', '55.7%', '77.1%'],
            ['80%', '22.9%', '37.1%', '51.4%', '72.9%'],
            ['90%', '18.6%', '32.9%', '47.1%', '68.6%'],
          ],
        },
      },
    ],
  },
  'marks-percentage-calculator': {
    title: 'Marks Percentage Calculator: Total and Best of 5',
    steps: [
      'Type each Subject with your Marks and the marks it is Out of.',
      'Press Add subject for more rows.',
      'Set the Pass mark per subject, and Best of how many subjects if some do not count.',
      'Read percentage, total and division, and the result of each subject.',
    ],
    faq: [
      { q: 'How is the percentage worked out?', a: 'Your marks are added and divided by the sum of the maximum marks, then multiplied by 100. It is not the average of the subject percentages, which differs when maximum marks differ.' },
      { q: 'How does "best of" choose the subjects?', a: 'It keeps the subjects with the highest percentages and marks the others "not counted". With 82, 91, 76, 68 and 85 and best of 4, the 68 drops out and 80.4% becomes 83.5%.' },
    ],
    more: [
      {
        h: 'Marks out of 500 to percentage',
        p: [
          'A quick way for totals out of 500: double the marks and move the point one place to the left. 387 doubled is 774, so 77.4%. For totals out of 600, divide by 6: 450 is 75%.',
        ],
        table: {
          head: ['Marks', 'Percentage', 'Division on the common scale'],
          rows: [
            ['475', '95%', 'Distinction'],
            ['450', '90%', 'Distinction'],
            ['425', '85%', 'Distinction'],
            ['400', '80%', 'Distinction'],
            ['375', '75%', 'Distinction'],
            ['350', '70%', 'First'],
            ['300', '60%', 'First'],
            ['225', '45%', 'Second'],
            ['165', '33%', 'Third'],
          ],
        },
      },
    ],
  },
  'unicode-converter': {
    steps: [
      'Choose Text → Escapes or Escapes → Text under Direction.',
      'Pick the Escape format your code needs, for example \\uXXXX or &#xXXXX;.',
      'Leave Keep ASCII characters as is ticked so that plain letters stay readable.',
      'Paste into Input and copy the escapes, or the restored text, from Output.',
    ],
  },
  'unicode-inspector': {
    steps: [
      'Paste the suspicious text into Text.',
      'Look at Invisible / control for the number of hidden characters.',
      'Tick Show only invisible / unusual characters to list just those with their code points.',
      'Press Copy cleaned text to take the text without them.',
    ],
  },
  'query-string-parser': {
    steps: [
      'Paste a full URL or only the part after the question mark into Input.',
      'Decide with Nested keys and Repeated keys how brackets and doubles are read.',
      'Tick Convert numbers and booleans if 10 and true should not stay text.',
      'Copy or download the JSON, and check the decoded values under Parameters.',
    ],
  },
  'url-parser': {
    steps: [
      'Paste the address into URL to parse.',
      'For a relative link such as ../img/a.png, add the page address as Base URL.',
      'Use the copy button beside any part, from Protocol to Fragment.',
      'Read decoded Path segments and Query parameters in the lists below.',
    ],
  },
  'utm-cleaner': {
    steps: [
      'Paste one link, or a whole mail or list with many links, into Input.',
      'Under Remove, choose UTM parameters only or UTM + ad click IDs.',
      'Copy the clean links from Output.',
      'See source, medium and campaign of each link under UTM values found.',
    ],
  },
  'add-caption': {
    steps: [
      'Drop the picture and replace "Write your caption here" with your text.',
      'Set Position to Above, Below or Both.',
      'Choose Font, Text size and Bar colour, and raise Padding for a taller bar.',
      'Pick an Output format and press Download.',
    ],
  },
  'batch-compress': {
    steps: [
      'Drop all photos at once and choose an Output format, or keep Same as input.',
      'Move Quality; 60 to 80% rarely shows.',
      'For camera photos, set Also shrink large photos, for example to 1920 px.',
      'Check the saving per file in the list and press Download all (ZIP).',
    ],
  },
  'batch-convert': {
    steps: [
      'Drop your mixed files, HEIC and SVG included.',
      'Pick the target under Output format and, for JPG or WebP, the Quality.',
      'Change File names if needed: {name} keeps the old name, {n} adds a number.',
      'Take the converted set as a ZIP, or single files from the list.',
    ],
  },
  'batch-crop': {
    steps: [
      'Load the photos and choose an Aspect ratio such as 1:1 Square or 16:9.',
      'Under Keep, choose Center, Smart, Top or another side.',
      'Enter an Output width if all results need the same size.',
      'Click through the files to check heads and edges before you download the ZIP.',
    ],
  },
  'batch-resize': {
    steps: [
      'Add the images and choose Resize by: Size (px), Percent or Longest side.',
      'Enter the number, for example 1600 for the longest side.',
      'Keep Don\'t enlarge smaller images ticked, or small files turn blurry.',
      'Download the ZIP; {w}x{h} in File names writes the new size into each name.',
    ],
  },
  'batch-rotate': {
    steps: [
      'Drop only the files that need the same turn.',
      'Choose ↺ 90°, ↻ 90°, 180° or Custom with an angle.',
      'Tick Flip horizontally or Flip vertically for mirrored scans.',
      'Check one or two previews, then press Download all (ZIP).',
    ],
  },
  'color-blindness-simulator': {
    steps: [
      'Under Colour palette, paste your colours as HEX or rgb().',
      'Compare the rows from Protanopia to Achromatomaly with Normal vision.',
      'Read Accessibility check for pairs that are hard to tell apart.',
      'Switch to Image to test a chart or screenshot in the same way.',
    ],
  },
  'image-color-blindness': {
    steps: [
      'Drop a chart, map or screenshot.',
      'Click one of the eight Vision types to see it large.',
      'Lower Severity for weaker forms, and use Compare for original and result side by side.',
      'Save the simulated picture with Download or Copy, for example for a report.',
    ],
  },
  'color-extractor': {
    steps: [
      'Drop a picture and set Number of colors, from 2 to 16.',
      'Tick Ignore near-white and near-black for product photos on a plain background.',
      'Click a HEX, RGB or HSL value to copy it, or press Copy all HEX.',
      'Click a point in the image to pick the colour of that exact spot.',
    ],
  },
  'blur-image': {
    steps: [
      'Drop the photo and choose Gaussian, Motion or Zoom.',
      'Raise Radius until the details you want to lose are gone.',
      'Drag the line in the preview to compare Original and Result.',
      'Pick JPEG or WEBP for a small file and press Download.',
    ],
  },
  'colorize-image': {
    steps: [
      'Load a photo and pick the Colour, or type its HEX code.',
      'Choose the Mode: Colorize, Replace hue or Soft tint.',
      'Lower Saturation or Intensity if the colour is too strong.',
      'Save the picture, or add more photos and tint them all alike.',
    ],
  },
  'duotone-generator': {
    steps: [
      'Drop a photo with clear light and dark parts.',
      'Choose a pair under Colours, or Custom colours for your own two.',
      'Raise Contrast if the subject and background run together.',
      'Lower Intensity to let some of the original colours through, then download.',
    ],
  },
  'edge-detection': {
    steps: [
      'Load the image and choose a Style, such as Black lines on white.',
      'Raise Strength until faint outlines appear.',
      'Clean up specks with Noise threshold and Pre-smoothing.',
      'Tick Thin lines (Canny-style) for fine drawing lines and save as PNG.',
    ],
  },
  'emboss-image': {
    steps: [
      'Add a logo, coin or leaf picture with clear edges.',
      'Set Strength and Depth for the height of the relief.',
      'Turn Light angle until shapes look raised and not pressed in.',
      'Choose Gray relief or Colour and download the image.',
    ],
  },
  'film-grain': {
    steps: [
      'Open the photo and move Amount; 20 to 35% looks natural.',
      'Set Grain size larger for big prints, smaller for phone pictures.',
      'Tick Colour grain for the look of high-ISO colour film.',
      'Zoom into the sky and the face in the result before you save it.',
    ],
  },
  'gamma-correction': {
    steps: [
      'Load the dark or washed-out photo.',
      'Move Gamma above 1 to brighten the mid tones, below 1 to darken them.',
      'Tick Adjust channels separately to remove a red, green or blue cast.',
      'Compare both halves of the preview and press Download.',
    ],
  },
  'halftone-generator': {
    steps: [
      'Add a photo and pick a Mode: Single ink, CMYK colour print or Colour dots.',
      'Set Dot spacing; a small number keeps more detail.',
      'Change Dot shape and Screen angle for lines, squares or diamonds.',
      'Choose Ink colour and Paper colour and save as PNG so that the dots stay sharp.',
    ],
  },
  'hue-shift': {
    steps: [
      'Drop the product photo, icon or pattern.',
      'Turn Hue rotation: 180° gives the opposite colours.',
      'Adjust Saturation and Lightness if the new colour looks too loud or too dark.',
      'Download each colour version under its own name.',
    ],
  },
  'invert-image': {
    steps: [
      'Load the picture or film negative.',
      'Under Invert, choose All colours, or Brightness only to keep the hues.',
      'Leave Intensity at 100% for a true negative.',
      'Save the result, as PNG for screenshots and as JPEG for photos.',
    ],
  },
  'photo-to-sketch': {
    steps: [
      'Drop a sharp photo with even light; a plain background helps.',
      'Choose Pencil, Charcoal or Colour.',
      'Set Stroke width and Darkness, then raise Outline emphasis for eyes and hair.',
      'Untick Paper texture for a clean white background and download.',
    ],
  },
  'pixel-art-maker': {
    steps: [
      'Load a photo and set Pixel size, for example 8 px.',
      'Choose a Palette such as Game Boy (4 greens), or reduce the photo to 2 to 64 colours.',
      'Try Dithering if skies or skin look flat.',
      'Set Output size to Tiny for game sprites, and save as PNG.',
    ],
  },
  'posterize-image': {
    steps: [
      'Open the photo and move Levels per channel between flat and detailed.',
      'Choose Dithering to scatter dots where shades are missing.',
      'Tick Grayscale for a print with one ink.',
      'Save as PNG, because flat colours compress well and stay crisp there.',
    ],
  },
  'sepia-filter': {
    steps: [
      'Drop one photo or a whole album.',
      'Set Intensity: 100% for a full brown print, about 50% for a faded colour photo.',
      'Move Tone warmth from neutral gray to deep brown.',
      'Press Download, or Download all (ZIP) for several pictures.',
    ],
  },
  'sharpen-image': {
    steps: [
      'Load the photo at its final size, since resizing softens it again.',
      'Raise Amount until edges are clear but have no white rim.',
      'Keep Radius near 1 px for web pictures, 2 px or more for large files.',
      'Raise Threshold if skin or sky becomes grainy.',
    ],
  },
  'solarize-image': {
    steps: [
      'Add a photo with strong contrast.',
      'Move Threshold to decide from which brightness the tones flip.',
      'Choose a Curve: Classic, Reverse or Smooth.',
      'Untick Stretch to full brightness if you want the darker, original look.',
    ],
  },
  'threshold-image': {
    steps: [
      'Drop a scan, signature or logo.',
      'Drag Threshold until lines are complete, or tick Automatic level (Otsu).',
      'Choose a Dithering pattern if a photo should keep some shading.',
      'Set Dark colour and Light colour and download as PNG.',
    ],
  },
  'vignette-effect': {
    steps: [
      'Load the portrait or food photo.',
      'Set Darkness and Clear centre size so that the subject stays bright.',
      'Raise Softness until no edge of the shadow is visible.',
      'Choose Fit image or Circle, change Colour to white for a bright frame, and save.',
    ],
  },
  'avif-to-jpg': {
    steps: [
      'Drop the AVIF files you saved from the web or a camera.',
      'Leave Quality at 92%, or lower it for a mail attachment.',
      'Pick the Background colour if the picture has transparent parts.',
      'Press Download, or take all JPG files as one ZIP.',
    ],
  },
  'avif-to-png': {
    steps: [
      'Drop AVIF logos, stickers or drawings.',
      'Check in the preview that transparent areas are still there.',
      'Compare Original and Result sizes; the PNG is usually many times larger.',
      'Press Download, or fetch several PNG files in one ZIP.',
    ],
  },
  'bmp-to-png': {
    steps: [
      'Drop the BMP files from your scanner or old program.',
      'See under Saved how much smaller each PNG is; the pixels stay the same.',
      'Remove files you do not need from the list.',
      'Download one PNG, or all of them as png-images.zip.',
    ],
  },
  'gif-to-png': {
    steps: [
      'Drop the GIF; for an animation, the first frame is taken.',
      'Look at the preview to see whether that frame is the one you want.',
      'Press Download for the PNG with its transparency.',
      'If you need another frame, open the GIF Frame Extractor instead.',
    ],
  },
  'jpg-to-png': {
    steps: [
      'Drop your JPG or JPEG photos.',
      'Compare the sizes in the list: the PNG will be larger, often several times.',
      'Press Download for one file or Download all (ZIP) for the set.',
      'Edit and save the PNG as often as you like; it does not lose quality again.',
    ],
  },
  'jpg-to-webp': {
    steps: [
      'Drop the photos of your web page.',
      'Start at Quality 82% and lower it while the picture still looks clean.',
      'Read the saving in percent beside every file.',
      'Download the WebP files and change the file names in your HTML to .webp.',
    ],
  },
  'png-to-jpg': {
    steps: [
      'Drop PNG photos or screenshots.',
      'Set Quality: 90% for photos, 95% if there is small text.',
      'Choose the Background that fills transparent areas, white by default.',
      'Check the new size against the limit of your form and download.',
    ],
  },
  'png-to-webp': {
    steps: [
      'Drop logos, screenshots or cut-out product photos.',
      'Move Quality and watch thin lines in the preview; 100% is close to lossless.',
      'Check that the transparent background is still transparent.',
      'Save a single WebP or the whole batch as webp-images.zip.',
    ],
  },
  'webp-to-jpg': {
    steps: [
      'Drop the .webp pictures you saved from a website.',
      'Keep Quality at 92%, which is enough for printing.',
      'Choose a Background colour for stickers with a transparent edge.',
      'Download the JPG files; phones, printers and upload forms all accept them.',
    ],
  },
  'webp-to-png': {
    steps: [
      'Drop WebP stickers, logos or pictures you want to edit.',
      'Check the transparent parts in the preview.',
      'Press Download, or Download all (ZIP) for a sticker pack.',
      'Open the PNG in any editor, including old ones that refuse WebP.',
    ],
  },
  'grayscale-image': {
    steps: [
      'Load one photo or a set that should match.',
      'Choose a Method: Luminance looks natural, Red channel darkens blue skies.',
      'Lower Intensity to keep a hint of colour.',
      'Compare with the original by dragging the slider, then download.',
    ],
  },
  'heic-to-png': {
    steps: [
      'Drop HEIC photos from an iPhone or iPad.',
      'Wait for the first file, while the decoder loads.',
      'Look at the size in the list; a photo can grow to 15 MB or more.',
      'Save single pictures or everything as a ZIP.',
    ],
  },
  'image-border': {
    steps: [
      'Drop the picture and set Border width in pixels.',
      'Pick the Border color and, for a mount effect, an Inner line.',
      'Round the corners with Corner radius or add a Shadow size.',
      'Keep PNG if corners or shadow should stay transparent, then download.',
    ],
  },
  'image-compress': {
    steps: [
      'Drop JPG, PNG or WebP images.',
      'Move Quality and watch the size under Result change.',
      'For PNG, choose fewer PNG colors; for camera photos, use Also shrink large photos.',
      'Drag the Before and After slider over fine detail, then press Download.',
    ],
  },
  'image-dimensions': {
    steps: [
      'Drop one or more images.',
      'Read Width × height, Aspect ratio, Megapixels and Stored DPI.',
      'Change Print resolution to 150 or 300 to see the print size in cm.',
      'Save the list of all files with CSV.',
    ],
  },
  'image-flip': {
    steps: [
      'Drop the selfie, logo or scan.',
      'Choose Horizontal (mirror), Vertical or Both.',
      'Check text, watches and shirt buttons in the Before and After view.',
      'Press Download, or load several pictures and flip them together.',
    ],
  },
  'image-metadata': {
    steps: [
      'Drop the original photo file, not a copy sent through a chat app.',
      'Look for the GPS badge and the camera summary at the top.',
      'Scroll through the tag groups for date, lens and software.',
      'Press JSON to save all tags.',
    ],
  },
  'image-optimizer': {
    steps: [
      'Drop the images for your website.',
      'Under Optimize for, choose Best quality, Balanced or Smallest.',
      'Set Format and Maximum size, for example WebP and 1920 px.',
      'Read which quality was picked for each picture and download.',
    ],
  },
  'image-palette': {
    steps: [
      'Drop a photo and set Colors in the palette.',
      'Choose the Order, by use, hue or brightness, and a Prefix for the variable names.',
      'Open the tab you need: CSS, SCSS, Tailwind, JSON or HEX list.',
      'Press Copy or Download, or save the PNG swatch for a mood board.',
    ],
  },
  'image-rotate': {
    steps: [
      'Drop the photo and tap 90° left, 90° right or 180°.',
      'For a crooked horizon, move Angle by a degree or two.',
      'Under Corners, choose Straighten to crop the empty edges, or fill them with a colour.',
      'Check the new size below the preview and download.',
    ],
  },
  'image-shadow': {
    steps: [
      'Drop a transparent PNG or a normal photo.',
      'Choose Drop shadow, Glow or Hard shadow and set the Colour.',
      'Adjust Opacity, Softness, Offset X and Offset Y.',
      'Leave Background on Transparent and the format on PNG to place it on any page.',
    ],
  },
} satisfies SeoFile;
