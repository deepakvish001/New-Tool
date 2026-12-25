import type { CategoryFile } from './types';

export default {
  images: {
    title: 'Image Tools: Compress, Resize, Convert & Edit',
    description: 'Compress photos to a set KB, resize, crop, convert HEIC, PNG and WebP, remove backgrounds, add text, make collages and prepare ID photos.',
    about: [
      'If a form rejects your photo because of a limit such as "maximum 50 KB", open Resize Image to KB and type the limit. If a photo is only too heavy for email or a website, Image Compressor lets you compare quality before and after. For exact width and height use Image Resizer, and to change the shape use Image Cropper. HEIC to JPG opens iPhone pictures that other programs refuse, and Image Converter covers JPG, PNG, WebP, AVIF, GIF and BMP.',
      'To improve a picture, Photo Editor has light, color, text and drawing in one place, while Auto Enhance Photo needs one step. Document Scanner turns phone pictures of paper into a straight, white PDF. For ID photos go to Passport Photo Maker. Collage Maker, Meme Generator and WhatsApp Sticker Maker are for pictures you share with friends.',
    ],
    faq: [
      { q: 'How do I reduce a photo to 20 KB or 50 KB?', a: 'Use Resize Image to KB. Type the size, add the width and height if the form asks for them, and download the JPG. It comes out at or just under your limit.' },
      { q: 'Should I save as JPG, PNG or WebP?', a: 'JPG for photos and online forms, PNG for logos, screenshots and transparent backgrounds, WebP for your own website because the files are smaller. If a form does not say, JPG is the safe choice.' },
      { q: 'Can I work on many photos at once?', a: 'Yes. The batch tools resize, convert, compress, crop or rotate a whole folder with the same settings and give you a ZIP.' },
    ],
  },
  pdf: {
    title: 'PDF Tools: Merge, Compress, Sign & Convert',
    description: 'Merge and split PDFs, shrink them for upload, sign, fill forms, add page numbers, and turn photos, Word and Excel files into PDF or PDF pages into JPG.',
    about: [
      'Merge PDF joins files and lets you pick pages from each. Split PDF does the opposite. If you want to move, rotate or delete single pages while looking at them, Page Organizer is quicker than doing each step in its own tool. When a file is too big to send, Compress PDF has three levels: start with Balanced, and use Strong for scans.',
      'For paperwork, Sign PDF places a drawn or photographed signature, Fill PDF Form completes forms with fields, and PDF Editor adds text, shapes and white-out anywhere. Images to PDF collects photos and scans in one file, and PDF to JPG turns pages into pictures. Use Redact PDF, not a black box drawn in an editor, when something must really be removed.',
    ],
    faq: [
      { q: 'How do I make a PDF smaller without ruining the text?', a: 'Choose Balanced in Compress PDF. It shrinks the photos inside and leaves the text sharp and selectable. Strong gives smaller files but turns every page into a picture.' },
      { q: 'Can I open a PDF if I forgot its password?', a: 'No. Unlock PDF removes a password that you know, and it can lift printing or copying limits from files that open without one. It does not guess passwords.' },
      { q: 'How do I keep a certificate PDF under 300 KB for a form?', a: 'If you have photos or scans, use Images to PDF Under a KB Limit and type 300. If you already have a PDF, try Compress PDF with a lower image resolution.' },
    ],
  },
  data: {
    title: 'CSV, JSON & Excel Tools: View, Clean, Convert',
    description: 'Open large CSV and Excel files, clean and filter rows, format and validate JSON, and convert between CSV, JSON, YAML, XML, SQL and Excel.',
    about: [
      'Somebody sent you a file that will not open, or that opens as a mess. CSV Studio shows large CSV files as a table that you can sort, filter and chart, and Excel Viewer opens .xlsx, .xls and .ods without Excel. CSV Cleaner removes empty rows, spaces and duplicates. For JSON, JSON Formatter makes one long line readable and points to the exact position of an error, while JSON Studio adds a tree view, search and queries.',
      'The converters do one job each: CSV to JSON, JSON to CSV, Excel to CSV, CSV to SQL and XML to JSON among them, and one page that turns YAML into JSON and back. Statistics Calculator gives mean, median and standard deviation for a pasted list of numbers.',
    ],
    faq: [
      { q: 'Why does my CSV open in a single column?', a: 'The file probably uses semicolons or tabs in place of commas. CSV Delimiter Converter changes the separator so that your spreadsheet program splits it correctly.' },
      { q: 'How do I find the error in my JSON?', a: 'Paste it into JSON Validator or JSON Formatter. Both name the line and column. A comma after the last item and single quotes are the usual causes.' },
      { q: 'How large a CSV can I open?', a: 'CSV Studio is built for files of 50 MB and hundreds of thousands of rows. The real limit is the free memory of your phone or computer.' },
    ],
  },
  developer: {
    title: 'Developer Tools: JSON, Regex, JWT, Base64',
    description: 'Format JSON and SQL, test regex, decode JWT and Base64, compare text, build cron and curl commands and generate config files. Runs in the browser.',
    about: [
      'Small jobs that interrupt real work. Regex Tester highlights matches and explains the pattern in plain English. Diff Checker shows what changed between two versions. JWT Decoder reads a token and its expiry date, Timestamp Converter turns Unix time into a date, and Cron Expression Helper lists the next run times so you can be sure of a schedule before you deploy it.',
      'For code, there are formatters and minifiers for JSON, SQL, HTML, CSS, JavaScript, XML and YAML. cURL Converter rewrites a copied curl command for Python, Go, PHP and other languages. Generators write Nginx, Docker, GitHub Actions, robots.txt and .htaccess files from a form.',
    ],
    faq: [
      { q: 'Is it safe to paste a JWT or a private key here?', a: 'The decoding happens in your browser and nothing is sent. Still, treat live production secrets with care: use a test token when you can, and change any key that you have shared by accident.' },
      { q: 'Why does the HTTP Client fail on some APIs?', a: 'Requests go straight from your browser, so the API must allow that through CORS. If it does not, use cURL Command Generator and run the command in a terminal.' },
      { q: 'What is the difference between encoding, hashing and encryption?', a: 'Encoding such as Base64 can be reversed by anyone. A hash such as SHA-256 cannot be turned back. Encryption can be reversed only with the key. Base64 therefore protects nothing.' },
    ],
  },
  text: {
    title: 'Text Tools: Word Counter, Case Converter & More',
    description: 'Count words and characters, change case, remove duplicate lines and extra spaces, compare texts, format Markdown and make fancy text to copy.',
    about: [
      'Word Counter and Character Counter answer the question every assignment and form asks. Case Converter fixes a paragraph typed with Caps Lock on. Text copied from a PDF usually has a break after every line, which Remove Line Breaks repairs. For lists there are Sort Lines, Remove Duplicate Lines, Compare Two Lists and Comma Separator, which turns a spreadsheet column into one line.',
      'If you write for the web, Markdown Editor shows the result as you type and exports HTML or PDF. Text Diff marks every changed word between two drafts. Fancy Text Generator makes bold, cursive and other styles that can be pasted into bios and chats. Text to Speech reads your text aloud, which is a good way to catch missing words.',
    ],
    faq: [
      { q: 'Why does the word count differ from my word processor?', a: 'Programs disagree about hyphens, numbers, links and symbols standing alone. A difference of a few words is normal. If a limit is strict, stay a little under it.' },
      { q: 'How does fancy text work without a font?', a: 'The styled letters are separate Unicode characters, so they survive copy and paste. Screen readers and search often cannot read them, so keep names, prices and links in normal letters.' },
      { q: 'How do I remove duplicate entries from a list?', a: 'Paste the list with one entry per line into Remove Duplicate Lines. If two lines look alike but both stay, run Trim Whitespace first, because an invisible space makes them different.' },
    ],
  },
  design: {
    title: 'Color Picker, CSS Generators & Design Tools',
    description: 'Pick and convert colors, build palettes, gradients and shadows, check contrast, plan type and spacing, and copy the finished CSS or SVG.',
    about: [
      'Start with color. Color Picker & Converter turns HEX into RGB, HSL, CMYK or OKLCH, Color Palette Generator finds shades that go together, and Color Shades Generator stretches one brand color into a full scale. Before you publish, run text and background through Color Contrast Checker, which also suggests the nearest pair that passes.',
      'The CSS generators show the effect live and hand you the code: gradients, box shadows, glass cards, buttons, loaders, flexbox and grid layouts. For type and measurements use Type Scale Generator, PX to REM Converter and DPI & Print Size Calculator. SVG Optimizer makes exported icons smaller. If you need a picture and not code, Background Generator and Mesh Gradient Generator save image files.',
    ],
    faq: [
      { q: 'Can I use the generated CSS in a client project?', a: 'Yes. It is ordinary CSS made from your settings, with no credit line and no script to load.' },
      { q: 'How do I find a color from a picture?', a: 'Open the picture in Image Color Picker and click the spot. Paste the HEX code into Color Name Finder if you want a name for it, or into Color Shades Generator to build a scale.' },
      { q: 'What contrast do I need for readable text?', a: 'WCAG level AA asks for 4.5 to 1 for normal text and 3 to 1 for large text. Light grey on white is the pair that fails most often.' },
    ],
  },
  files: {
    title: 'File Tools: ZIP, Rename, Compare & Checksum',
    description: 'Open and create ZIP files, rename many files at once, find duplicates, check a file’s real type, split large files and verify checksums.',
    about: [
      'ZIP Extractor opens an archive and lets you look at a file before you take it out, which is handy on a phone. ZIP Creator packs files and whole folders. Batch Rename Files gives a folder of IMG_1234 photos proper names with numbers or dates. Duplicate File Finder compares the content and not just the name, so it also catches copies called "final (2)".',
      'If a file will not open, File Type Detector or File Inspector shows what it really is, whatever the ending says. File Hash / Checksum confirms that a download arrived complete. File Splitter cuts a large file into parts that fit an email limit, and File Joiner puts them back together.',
    ],
    faq: [
      { q: 'How do I open a ZIP file on my phone?', a: 'Open ZIP Extractor, choose the file, then preview or save the items you need. No app has to be installed.' },
      { q: 'What is a checksum used for?', a: 'It is a fingerprint of the file. If the SHA-256 value on this page matches the one on the download site, the file was not damaged or changed on the way.' },
      { q: 'Does the duplicate finder delete my files?', a: 'It finds identical files and shows how much space they waste. Look at the list and delete the copies yourself in your file manager.' },
    ],
  },
  utilities: {
    title: 'Online Calculators, Converters & QR Codes',
    description: 'EMI, percentage, age and date calculators, unit converters, QR and barcode makers, timers and random pickers for everyday questions.',
    about: [
      'The page for quick answers. Percentage Calculator, Discount Calculator and Split Bill Calculator cover shopping and restaurants. Age Calculator and Date Difference Calculator count years, months and days. Unit Converter handles length, weight, temperature, area and more, and accepts a typed question such as "5 ft to cm".',
      'For bigger decisions, EMI Calculator shows what a loan really costs, Compound Interest Calculator and SIP Calculator show what saving can become, and Rent vs Buy Calculator compares the two over the years. QR Code Generator makes codes for links, Wi-Fi and contacts, and QR Code Scanner reads one from a screenshot. If you are building or renovating, Paint, Tile, Brick and Concrete Calculators tell you how much to buy.',
    ],
    faq: [
      { q: 'Do the QR codes expire?', a: 'No. The content is stored in the code itself, so it works for as long as the link inside works. It also means you cannot change it after printing, so test the code first.' },
      { q: 'Does the currency converter use live rates?', a: 'No. You type the exchange rate, for example the one your bank offers, and it can take the fee into account. That gives a more honest figure than a market rate you will never get.' },
      { q: 'How is EMI calculated?', a: 'With the reducing-balance formula that banks use. Interest is charged only on what you still owe, so early instalments are mostly interest and later ones mostly principal.' },
    ],
  },
  business: {
    title: 'Invoice Maker & Small Business Tools',
    description: 'Make invoices, bills, quotations and receipts as PDF, and work out margin, markup, GST, break-even point, cash flow and ad results.',
    about: [
      'Paperwork first. Invoice Generator suits freelancers and firms anywhere, GST Invoice Generator adds GSTIN, HSN codes and the CGST, SGST or IGST split, and Bill Generator is enough for a simple shop bill. Use Quote Generator before the job, Receipt Generator after payment and Credit Note Generator when goods come back. A small shop can run its bills, udhaar khata and price tags from Shop Kit.',
      'Then the numbers. Profit Margin Calculator and Pricing Calculator help you set a price, Break-Even Calculator tells you how much you must sell, and Cash Flow Forecast shows which month could be tight. ROAS, CTR, CPC and Conversion Rate Calculators judge your ads. For planning there are a Kanban board, Gantt chart, SWOT and org chart makers.',
    ],
    faq: [
      { q: 'Which one should I use: invoice, bill, quotation or proforma?', a: 'A quotation offers a price. A proforma asks for payment before delivery and is not a tax document. An invoice or bill asks for payment for what was supplied. A receipt confirms that the money came in.' },
      { q: 'Where are my invoices saved?', a: 'The PDF goes to your downloads, and the current draft stays in this browser. There is no account, so keep the PDFs in a safe folder and back them up.' },
      { q: 'Can I add my logo and UPI ID?', a: 'Yes. Invoice Generator and Bill Generator take a logo and have a payment details box where you can type a UPI ID or bank account. GST Invoice Generator can also print a UPI QR code.' },
    ],
  },
  social: {
    title: 'Social Media Image Sizes, Captions & Text Tools',
    description: 'Make posts, stories, thumbnails and banners in the right size, count characters, format captions and hashtags and split long threads.',
    about: [
      'Every platform wants a different shape. Social Media Image Resizer takes one photo and produces all the sizes in a ZIP, while Social Media Image Maker starts from a template with your own text. There are separate pages for an Instagram post or story, a YouTube thumbnail or banner, a LinkedIn banner and an X header, each already set to the correct size.',
      'For the words, Social Media Character Counter shows whether your text fits everywhere, Instagram Caption Formatter keeps your line breaks and Thread Splitter cuts a long text into numbered posts. Fancy Text Generator styles a bio. WhatsApp Link Generator makes a link that opens a chat with your message already typed, useful for a shop.',
    ],
    faq: [
      { q: 'What size should an Instagram post be?', a: '1080 × 1080 px for a square post and 1080 × 1920 px for a story or reel cover. Keep text away from the edges, where buttons and names cover it.' },
      { q: 'Why do my captions lose their line breaks?', a: 'Some apps remove empty lines when you paste. The caption and line break formatters insert characters that keep the gaps.' },
      { q: 'Will people see a watermark on my images?', a: 'No. What you see in the preview is what you download.' },
    ],
  },
  security: {
    title: 'Password Generator, Encryption & Privacy Tools',
    description: 'Create strong passwords and passphrases, encrypt files and text, get 2FA codes, blur faces and remove location data from photos.',
    about: [
      'Password Generator makes long random passwords for a password manager. If you have to remember or type one, Passphrase Generator joins random words, which is easier for you and still hard to guess. Password Strength Checker explains what is weak about one you already use. 2FA Code Generator shows the six-digit login codes for a secret key.',
      'Before sharing files, EXIF Remover strips GPS location and camera details from photos, Blur & Redact Image hides names and numbers in a screenshot, and Redact PDF really deletes the covered text. Encrypt File locks any file with a password, so you can put it on a drive or send it by email. Keys, hashes and certificates for technical work are here as well.',
    ],
    faq: [
      { q: 'How long should a password be?', a: 'At least 12 random characters, and 16 or more for email and banking. Length helps more than unusual symbols. Never use the same one on two sites.' },
      { q: 'What happens if I forget the password of an encrypted file?', a: 'The file is lost. There is no back door and no recovery, so store the password somewhere safe before you delete the original.' },
      { q: 'Do my photos really contain my location?', a: 'Often, if location is switched on in the camera app. Many chat apps remove it when they compress a photo, but sending it as a file or by email usually keeps it. EXIF Viewer shows what is inside.' },
    ],
  },
  media: {
    title: 'Audio & Video Tools: Trim, Convert, Record',
    description: 'Cut audio and video, get MP3 from a video, compress clips, make GIFs, add subtitles or music, and record your screen, webcam or voice.',
    about: [
      'Audio Trimmer cuts a song or voice note on its waveform, and Ringtone Maker prepares a short piece of it. Video to MP3 keeps only the sound. For clips there are Trim Video, Compress Video for files that are too big to send, Video Merger and Add Music to Video. Video to GIF turns a few seconds into a loop, and Burn Subtitles into Video makes text visible everywhere.',
      'Screen Recorder captures a tab, a window or the whole screen, with your microphone if you want. Voice Recorder, Webcam Recorder and Teleprompter help you make your own material, and Microphone Test or Webcam Test takes a minute before an important call. Musicians will find a metronome, a tuner and a BPM detector.',
    ],
    faq: [
      { q: 'Why does converting a video take so long?', a: 'Your own device does the work, and browsers usually process video at about the speed at which it plays. A two-minute clip can take around two minutes. Keep the tab open and in front.' },
      { q: 'Can I record my phone screen here?', a: 'Usually not. Most phone browsers do not allow web pages to record the screen. Use the screen recorder built into your phone, then trim or compress the video here.' },
      { q: 'Why did I get a WebM file and not MP4?', a: 'Many browsers record in WebM. It plays in current browsers and most players. If an app refuses it, try the Video Converter, which offers MP4 when your browser is able to make it.' },
    ],
  },
  india: {
    title: 'Income Tax, GST, UPI & Exam Form Tools (India)',
    description: 'Income tax, GST, EMI, PPF and salary calculators, exam photo and signature resizers, UPI QR codes, Hindi typing and land unit converters.',
    about: [
      'For money: Income Tax Calculator compares the new and old regime, CTC to In-hand Salary Calculator shows what reaches your account, and there are calculators for GST, home and car loan EMI, FD, RD, PPF, Sukanya Samriddhi, EPF and SIP. UPI QR Code Generator makes a "Scan to pay" card for a counter, and Rent Receipt Generator prepares proof for an HRA claim.',
      'For forms: Exam Form Kit gets photo, signature, thumb impression and certificates ready together. If you need only one file, choose the page for your exam, such as SSC, UPSC, IBPS, RRB, NEET or JEE. For language: Hindi Typing turns "namaste" into नमस्ते, Kruti Dev to Unicode rescues old documents, and there are typing pages for eleven more languages, from Marathi to Malayalam. Indian Land Area Converter knows that a bigha differs from state to state.',
    ],
    faq: [
      { q: 'Are the photo and signature limits for exams up to date?', a: 'Treat them as starting values. Exam Form Kit says which ones were confirmed against an official document, and you can change every number. Limits are revised between cycles, so compare them with the notification before you upload.' },
      { q: 'Can I check whose PAN, Aadhaar or GSTIN a number is?', a: 'No. The validators check only whether the number is written correctly. Names and status are available on the official portals only.' },
      { q: 'Can I file my tax return with these results?', a: 'Use them to plan and to check your figures. The return itself is filed on the income tax portal, and a tax adviser should look at special cases such as business income or foreign assets.' },
    ],
  },
  ai: {
    title: 'AI Tools That Run on Your Own Device',
    description: 'Remove photo backgrounds, upscale images, turn speech into text, make subtitles, translate and summarize with AI models in your browser.',
    about: [
      'These tools use AI models, but not on a distant computer. The model is downloaded once and then works on your phone or laptop, so a private photo or a recorded interview does not leave it. AI Background Remover cuts out people and products. AI Image Upscaler enlarges small pictures. AI Face Blur hides faces before you share a group photo.',
      'AI Speech to Text writes down recordings in Hindi, English and other languages, and AI Subtitle Generator makes a subtitle file for a video. AI Text Summarizer has an instant method that needs no download and two models that rewrite English text in fewer words. AI Offline Translator is good for understanding a message. It is not good enough for a contract.',
    ],
    faq: [
      { q: 'How large are the downloads?', a: 'It depends on the tool. The face detector is about 230 KB, a translation model is about 115 MB per direction, and the best speech model for Hindi is around 250 MB or more. Use Wi-Fi the first time.' },
      { q: 'Why is it slow on my phone?', a: 'The whole calculation runs on your device. A laptop or desktop is usually faster, and some tools have a switch to try the graphics card. On a phone, choose the smaller model and shorter files.' },
      { q: 'How far can I trust the results?', a: 'Treat them as a draft. Speech recognition gets names wrong, translations miss the tone and a face detector can overlook someone in the background. Always check before you publish.' },
    ],
  },
  documents: {
    title: 'Resume, Biodata, Invitation & Certificate Maker',
    description: 'Make a resume, cover letter, marriage biodata, wedding card, certificate, visiting card, menu or poster and download it as PDF or image.',
    about: [
      'Looking for work? Resume Builder and Cover Letter Builder can match each other in style, and Job Application Kit makes both from one form together with your certificates in one PDF and the email text. For family occasions there are Marriage Biodata Maker and Wedding Invitation Maker, both in Hindi or English, with a size meant for chat apps.',
      'Certificate Maker takes a list of names and prints one for each, which saves a school an evening of typing. Shops and restaurants can use Business Card Maker, Flyer Maker, Restaurant Menu Maker and Price Tag Maker. Calendars, weekly planners, lined paper and graph paper are ready to print at home.',
    ],
    faq: [
      { q: 'Should I download a PDF or an image?', a: 'PDF for printing and for job applications, image for sending in a chat. The PDF keeps English text and lines sharp at any size.' },
      { q: 'Which resume template suits screening software?', a: 'Classic. It uses one column and plain headings, so programs read it in the right order. Hindi text is placed in the PDF as a picture, which such software cannot read.' },
      { q: 'Can I come back and edit it later?', a: 'The text you typed is kept in this browser, so come back on the same device. Clearing the browser data deletes it, so also download the finished file.' },
    ],
  },
  education: {
    title: 'Math Solvers, Science Tools & Study Helpers',
    description: 'Solve equations with steps, plot graphs, balance chemical equations, work out attendance and marks, make flashcards and print worksheets.',
    about: [
      'For homework, the useful part is the working and not just the answer. Equation Solver, Derivative Calculator, Matrix Calculator and Long Division Calculator write out each step. Graphing Calculator draws up to eight functions. In science there are the Interactive Periodic Table, Chemical Equation Balancer, Molar Mass Calculator, Ohm\'s Law Calculator and Projectile Motion Simulator.',
      'For college life, Attendance Calculator tells you how many classes you can still miss, and Marks Percentage, SGPA and Marks Needed Calculators cover results. Citation Generator writes APA, MLA, Chicago and Harvard references. Teachers can print handwriting sheets, word searches, crosswords and quizzes, and split a class into groups.',
    ],
    faq: [
      { q: 'How many classes must I attend to reach 75%?', a: 'Enter classes held and attended in Attendance Calculator. With 56 of 80 attended you are at 70% and need the next 16 classes in a row.' },
      { q: 'How do I convert CGPA to percentage?', a: 'Many boards and colleges multiply by 9.5, but others have their own formula. CGPA to Percentage Converter lets you use either, so check your marksheet or the university website first.' },
      { q: 'Can I hand in the steps as my own work?', a: 'Better use them to find where your own solution went wrong. Do the next problem without help and check only the answer. That is what an exam will ask of you.' },
    ],
  },
  health: {
    title: 'Health & Fitness Calculators: BMR, Calories',
    description: 'Work out BMR, body fat, calorie deficit, macros, water intake, heart rate zones and pregnancy weeks. General information, not medical advice.',
    about: [
      'Start with BMR Calculator to see how much energy your body uses at rest. Calorie Deficit Calculator turns a goal weight into a daily target and a realistic date, and Macro Calculator divides it into protein, carbs and fat. Indian Food Calorie Table lists roti, dal, dosa and biryani by serving. BMI Calculator for Asians uses the lower limits that suit many Indian adults better.',
      'For training there are Heart Rate Zones, One Rep Max, Calories Burned and an interval timer that beeps. Ovulation Calculator, Pregnancy Week Calculator and Private Period Tracker keep dates on your device. Blood Pressure Chart and Blood Sugar Converter help you read a report, but your doctor decides what it means for you.',
    ],
    faq: [
      { q: 'How accurate are these calculators?', a: 'They use published formulas that fit an average person. Your own figure can be 10% higher or lower, sometimes more. Watch the trend over some weeks and adjust.' },
      { q: 'What is the difference between BMR and daily calorie needs?', a: 'BMR is what you would burn lying still all day. Daily needs add walking, work and exercise, which makes them roughly 1.2 to 1.9 times higher.' },
      { q: 'Who should not rely on these numbers?', a: 'Pregnant women, children, people with an illness or an eating disorder, and anyone on regular medicine. Ask a doctor or dietitian for a plan of your own.' },
    ],
  },
  converters: {
    title: 'Unit Converters: KG to LBS, CM to Inches, IST',
    description: 'Convert kg to lbs, cm to inches, feet to meters, Celsius to Fahrenheit, cups to grams, IST to EST and land units, with formula and chart.',
    about: [
      'Each page does one conversion, shows the formula and has a chart for the values people look up most. KG to LBS, CM to Inches, KM to Miles and Celsius to Fahrenheit are the everyday ones. Height Converter reads feet and inches together. In the kitchen, Grams to Cups asks for the ingredient, because a cup of sugar weighs more than a cup of flour.',
      'For calls abroad, IST to EST and IST to PST follow US summer time, and IST to GMT can switch to the London clock. Shoe, ring and clothing sizes have their own pages. For property, Bigha to Acre, Gunta to Acre and Square Feet to Square Meters are here. If you want many units on one page, use Unit Converter in Utilities.',
    ],
    faq: [
      { q: 'How do I convert kg to lbs without a calculator?', a: 'Double the kilos and add 10%. 70 kg becomes 140 plus 14, which is 154 lb. The exact figure is 154.3.' },
      { q: 'Why is a cup not always the same number of grams?', a: 'A cup measures volume and grams measure weight. A US cup of flour is about 120 g, while the same cup of sugar is about 200 g.' },
      { q: 'Why does the gap between India and the US change?', a: 'US clocks move by an hour in March and November, Indian clocks never do. New York is 10 hours 30 minutes behind India in winter and 9 hours 30 minutes in summer.' },
    ],
  },
} satisfies CategoryFile;
