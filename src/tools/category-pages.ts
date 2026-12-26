import type { CategoryId } from './types';
import { DRAWERS } from './drawers';

/** What a category page shows above its list. Its longer texts are in src/content/categories. */
export interface CategoryLook {
  heading: string;
  intro: string;
  /** Tools with a picture (components/art/<slug>.astro). The first one stands in the header, the others in the row under it. */
  pictures: string[];
  /**
   * Links in the header. An entry is a tool ("word-counter") or one of its task pages ("image-resizer-kb/20kb").
   * Give a short name after a bar where the usual one is too long: "video-compress/email|Email size".
   */
  chips: { label: string; list: string[] }[];
}
/** Hindi labels for rows of task pages. Rows of tools take the first one. */
export const HI_LABELS: Record<string, string> = {
  'Often used': 'ज़्यादा काम आने वाले', 'Set a photo to': 'फ़ोटो का साइज़', 'Signature to': 'सिग्नेचर का साइज़', 'Photos to a PDF under': 'फ़ोटो से PDF, साइज़', 'Shrink a video to': 'वीडियो का साइज़', 'GST at': 'GST', 'Home loan of': 'होम लोन', 'Car loan of': 'कार लोन', 'SIP of': 'SIP',
};

/** The picture in the header of a Hindi page, where the English one has no Hindi tool behind it. */
export const HI_LEAD: Partial<Record<CategoryId, string>> = { images: 'passport-photo-maker', text: 'hindi-typing', education: 'exam-form-kit', social: 'image-crop' };
/** Pictures that move up a little in a header, so that the tool's name does not cover their lower part. */
export const NAME_UP = new Set(['exam-form-kit']);

export const LOOKS: Record<CategoryId, CategoryLook> = {
  india: {
    heading: 'Tools for India',
    intro: 'Exam form photos, GST and income tax, EMI and savings, UPI codes, land units and Hindi typing.',
    pictures: ['exam-form-kit', 'upi-qr-generator', 'gst-invoice-generator', 'marriage-biodata-maker', 'land-area-converter-india'],
    chips: [{ label: 'GST at', list: ['gst-calculator/5-percent|5%', 'gst-calculator/18-percent|18%', 'gst-calculator/40-percent|40%'] }, { label: 'Home loan of', list: ['home-loan-emi/20-lakh', 'home-loan-emi/30-lakh', 'home-loan-emi/50-lakh'] }],
  },
  utilities: {
    heading: 'Everyday tools',
    intro: 'Percentages, ages, loans and savings, units and dates, QR codes, timers and random picks.',
    pictures: ['percentage-calculator', 'emi-calculator', 'age-calculator', 'unit-converter', 'countdown-timer'],
    chips: [{ label: 'SIP of', list: ['sip-calculator/1000-per-month', 'sip-calculator/5000-per-month', 'sip-calculator/10000-per-month'] }],
  },
  converters: {
    heading: 'Converters',
    intro: 'Length, weight, temperature, area, cooking measures, sizes and time zones. Each page shows the answer, the formula and a table.',
    pictures: ['cups-to-grams', 'est-to-ist', 'celsius-to-fahrenheit'],
    chips: [{ label: 'Often used', list: ['cm-to-inches|CM to inches', 'kg-to-lbs|KG to pounds', 'km-to-miles|KM to miles', 'mb-to-gb|MB to GB', 'shoe-size-converter|Shoe sizes'] }],
  },
  health: {
    heading: 'Health calculators',
    intro: 'BMI, calories, water, heart rate and sleep. The answers are general information, not medical advice.',
    pictures: ['water-intake-calculator', 'breathing-exercise', 'heart-rate-zones'],
    chips: [{ label: 'Often used', list: ['bmr-calculator|BMR', 'calorie-deficit-calculator|Calorie deficit', 'body-fat-calculator|Body fat', 'pregnancy-week-calculator|Pregnancy week', 'steps-to-km|Steps to km'] }],
  },
  education: {
    heading: 'Study tools',
    intro: 'Graphs, equations and geometry, physics and chemistry, marks and attendance, question papers, OMR sheets and typing tests.',
    pictures: ['graphing-calculator', 'periodic-table', 'flashcards-maker'],
    chips: [{ label: 'Often used', list: ['question-paper-maker|Question paper', 'omr-sheet-maker|OMR sheet', 'hindi-typing-test|Hindi typing test', 'equation-solver|Equations', 'attendance-calculator|Attendance', 'sgpa-calculator|SGPA', 'citation-generator|Citations'] }],
  },
  pdf: {
    heading: 'PDF tools',
    intro: 'Merge, split, reorder, shrink, sign, number, protect and unlock PDFs, and convert them to and from pictures, Word and text.',
    pictures: ['pdf-merge', 'pdf-compress', 'pdf-sign', 'pdf-to-jpg', 'pdf-organizer', 'pdf-protect'],
    chips: [{ label: 'Photos to a PDF under', list: ['100kb', '200kb', '300kb', '500kb', '1mb', '2mb'].map((x) => `pdf-size-for-forms/${x}`) }],
  },
  images: {
    heading: 'Image tools',
    intro: 'Compress, resize, crop, convert, watermark, redact and add effects to images. Make favicons, mockups, memes and backgrounds.',
    pictures: ['photo-editor', 'image-compress', 'image-crop', 'image-resizer-kb', 'document-scanner', 'ai-background-remover'],
    chips: [{ label: 'Set a photo to', list: [...['10kb', '20kb', '50kb', '100kb', '200kb', '1mb'].map((x) => `image-resizer-kb/${x}`), 'image-resize/35x45mm', 'image-resize/200x230'] }],
  },
  media: {
    heading: 'Audio and video tools',
    intro: 'Trim, join, shrink and convert video and audio. Record your screen, camera or voice, make GIFs and fix subtitles.',
    pictures: ['video-to-gif', 'video-trim', 'audio-trimmer', 'screen-recorder', 'voice-recorder'],
    chips: [{ label: 'Shrink a video to', list: ['video-compress/10mb', 'video-compress/16mb', 'video-compress/email|18 MB for email'] }],
  },
  documents: {
    heading: 'Document makers',
    intro: 'Resumes, biodata, school papers, invitations, certificates, menus and planners. Pick a layout, fill it in and save a PDF or picture.',
    pictures: ['marriage-biodata-maker', 'resume-builder', 'certificate-maker', 'job-application-kit', 'wedding-invitation-maker', 'calendar-maker'],
    chips: [{ label: 'Often used', list: ['application-writer|Application', 'student-id-card-maker|ID cards', 'report-card-maker|Report card', 'fees-receipt-maker|Fees receipt', 'rent-agreement-maker|Rent agreement', 'salary-slip-maker|Salary slip', 'cover-letter-builder|Cover letter', 'poster-maker|Poster', 'restaurant-menu-maker|Menu'] }],
  },
  files: {
    heading: 'File tools',
    intro: 'Open RAR and 7Z, make ZIP files, rename and split files, find duplicates, compare versions and check downloads.',
    pictures: ['zip-create', 'zip-tool', 'batch-rename', 'duplicate-files', 'encrypt-file'],
    chips: [{ label: 'Often used', list: ['rar-extractor|Open RAR', 'file-compare|Compare files', 'file-splitter|Split a file', 'file-type-detector|File type', 'file-hash|Checksum'] }],
  },
  business: {
    heading: 'Business tools',
    intro: 'Bills, quotes and receipts as PDF. Margins, break-even and cash flow. Ad results, project plans and price tags.',
    pictures: ['shop-kit', 'invoice-generator', 'gst-invoice-generator', 'profit-margin', 'gantt-chart-maker', 'price-tag-maker'],
    chips: [{ label: 'Often used', list: ['quote-generator|Quotation', 'receipt-generator|Receipt', 'staff-attendance-salary|Staff attendance', 'product-catalogue-maker|Catalogue', 'salary-slip-maker|Salary slip', 'break-even-calculator|Break-even', 'gst-calculator|GST', 'logo-maker|Logo'] }],
  },
  data: {
    heading: 'Data tools',
    intro: 'Open and clean CSV and Excel files, read and check JSON, move data between formats and work out statistics.',
    pictures: ['csv-studio', 'json-formatter', 'excel-viewer', 'statistics-calculator'],
    chips: [{ label: 'Often used', list: ['excel-merge|Merge Excel', 'excel-compare|Compare Excel', 'pivot-table-maker|Pivot table', 'vcf-to-excel|Contacts to Excel', 'csv-to-json|CSV to JSON', 'json-to-csv|JSON to CSV', 'excel-to-csv|Excel to CSV', 'csv-cleaner|Clean a CSV', 'json-validator|Check JSON'] }],
  },
  developer: {
    heading: 'Developer tools',
    intro: 'Test patterns, compare files, decode tokens, format code, build commands and config files, and look things up.',
    pictures: ['regex-tester', 'diff-checker', 'jwt-decoder'],
    chips: [{ label: 'Often used', list: ['base64|Base64', 'uuid-generator|UUID', 'hash-generator|Hashes', 'curl-converter|cURL', 'timestamp-converter|Timestamps', 'sql-formatter|SQL', 'sqlite-viewer|SQLite'] }],
  },
  design: {
    heading: 'Design tools',
    intro: 'Colours, palettes and gradients, shadows and other CSS, type and spacing, SVG, icons, mockups and backgrounds.',
    pictures: ['gradient-generator', 'palette-generator', 'contrast-checker'],
    chips: [{ label: 'Often used', list: ['flowchart-maker|Flowchart', 'color-tools|Colour codes', 'css-shadow|Shadows', 'px-to-rem|PX to REM', 'flexbox-playground|Flexbox', 'screenshot-studio|Screenshots'] }],
  },
  ai: {
    heading: 'AI tools on your device',
    intro: 'The model is downloaded once and runs in your browser. Your photos, recordings and words are not sent anywhere.',
    pictures: ['ai-background-remover', 'ai-image-upscaler', 'ai-face-blur', 'ai-speech-to-text', 'ai-translator', 'ai-text-summarizer'],
    chips: [{ label: 'Often used', list: ['object-remover|Remove an object', 'grammar-checker|Grammar', 'ai-subtitle-generator|Subtitles', 'ai-image-captioner|Alt text', 'ai-question-answer|Ask a text'] }],
  },
  text: {
    heading: 'Text tools',
    intro: 'Count words, change case, clean up lines, compare drafts, write Markdown, style letters and type in Hindi.',
    pictures: ['markdown-editor', 'fancy-text-generator', 'case-converter'],
    chips: [{ label: 'Often used', list: ['word-counter|Word count', 'remove-line-breaks|Line breaks', 'text-diff|Compare texts', 'unicode-symbols|Symbols', 'text-to-speech|Read aloud'] }],
  },
  social: {
    heading: 'Social media tools',
    intro: 'Posts, covers and thumbnails in the right size, captions that fit, split threads, stickers, links and QR codes.',
    pictures: ['social-image-maker', 'thread-splitter', 'collage-maker', 'whatsapp-link-generator', 'fancy-text-generator', 'qr-generator'],
    chips: [{ label: 'Often used', list: ['social-character-counter|Character count', 'youtube-thumbnail-image|YouTube thumbnail', 'instagram-post-image|Instagram post', 'hashtag-formatter|Hashtags'] }],
  },
  security: {
    heading: 'Security tools',
    intro: 'Make and check passwords, lock files, create two-factor codes, remove hidden data from photos and test keys.',
    pictures: ['password-strength-checker', 'encrypt-file', 'totp-generator'],
    chips: [{ label: 'Often used', list: ['suspicious-link-checker|Check a link', 'passphrase-generator|Passphrase', 'hash-generator|Hashes', 'remove-metadata|Photo metadata', 'image-redact|Hide details'] }],
  },
};

/** One line under a picture. The home page's lines come from drawers.ts. */
const LINES: Record<string, string> = {
  'ai-face-blur': 'Hide every face in a photo.',
  'ai-image-upscaler': 'Small photos made larger and sharper.',
  'ai-text-summarizer': 'The main points of a long text.',
  'batch-rename': 'One pattern for a whole folder.',
  'calendar-maker': 'Months or a year, with your holidays.',
  'case-converter': 'Upper, lower, title and code styles.',
  'celsius-to-fahrenheit': 'Weather, fever and oven settings.',
  'contrast-checker': 'Can people read this text?',
  'countdown-timer': 'Days and hours until your date.',
  'cron-helper': 'Read a schedule in plain words.',
  'css-shadow': 'Soft layered shadows, as CSS.',
  'duplicate-files': 'Copies that only waste space.',
  'excel-viewer': 'Open a sheet without Excel.',
  'favicon-generator': 'Every icon size a website needs.',
  'food-calorie-table-india': 'Calories in 100 common dishes.',
  'gantt-chart-maker': 'Tasks, dates and progress on one chart.',
  'heart-rate-zones': 'Five training zones for your age.',
  'heic-to-jpg': 'iPhone photos that open anywhere.',
  'image-color-picker': 'Tap a photo, get the colour code.',
  'image-filters': 'Film, vintage and black and white looks.',
  'image-redact': 'Hide a face, a name or a number.',
  'job-application-kit': 'Resume, letter and papers in one PDF.',
  'jwt-decoder': 'What a token says and when it ends.',
  'land-area-converter-india': 'Bigha, katha, gunta and cent in acres.',
  'kg-to-lbs': 'Body weight, gym plates and parcels.',
  'passport-photo-maker': 'Print a sheet of ID photos at home.',
  'pdf-organizer': 'Drag pages into a new order.',
  'pdf-protect': 'A password before anyone can open it.',
  'profit-margin': 'Cost, price and what you keep.',
  'shoe-size-converter': 'US, UK, India and EU sizes.',
  'signature-resizer': 'Crop to the ink, down to 10 KB.',
  'krutidev-to-unicode': 'Old Hindi files you can read again.',
  'join-photo-signature': 'Both on one picture, as forms ask.',
  'gold-price-calculator': 'Weight, purity and making charges.',
  'images-to-pdf': 'Photos and scans in one file.',
  'sip-calculator': 'What a monthly amount can grow into.',
  'statistics-calculator': 'Mean, median, spread and a chart.',
  'timetable-maker': 'A colourful week, ready to print.',
  'totp-generator': 'The six digits that change every 30 seconds.',
  'triangle-calculator': 'Three values in, every side and angle out.',
  'unit-converter': 'Length, weight, area, speed and more.',
  'video-trim': 'Keep the good part, cut the rest.',
  'voice-recorder': 'Record, pause and save as MP3.',
  'wedding-invitation-maker': 'A card in English or Hindi.',
  'whatsapp-link-generator': 'A link that opens a chat with you.',
};
const homeLines = Object.fromEntries(DRAWERS.flatMap((d) => d.art.map((a) => [a.slug, a.line])));
const HI_LINES: Record<string, string> = {
  'age-calculator': 'साल, महीने और दिन में सही उम्र।',
  'ai-background-remover': 'फ़ोटो से सिर्फ़ इंसान को अलग करें।',
  'ai-speech-to-text': 'रिकॉर्डिंग से लिखा हुआ टेक्स्ट।',
  'audio-trimmer': 'गाने से रिंगटोन काट लें।',
  'certificate-maker': 'एक सर्टिफ़िकेट या पूरी क्लास के।',
  'document-scanner': 'कागज़ की फ़ोटो से साफ़ स्कैन।',
  'emi-calculator': 'हर महीने की किस्त और कुल ब्याज।',
  'exam-form-kit': 'फ़ोटो, सिग्नेचर और कागज़ एक साथ तैयार।',
  'gold-price-calculator': 'वज़न, मेकिंग चार्ज और GST के साथ।',
  'gst-invoice-generator': 'GSTIN और HSN कोड के साथ बिल।',
  'heic-to-jpg': 'iPhone की फ़ोटो हर जगह खुलेगी।',
  'hindi-typing': 'जैसे बोलें वैसे लिखें, अक्षर हिन्दी में।',
  'image-compress': 'आधा साइज़, पहले और बाद की तुलना।',
  'image-crop': 'बॉक्स खिसकाकर फ़ालतू हिस्सा काटें।',
  'image-resizer-kb': 'फ़ॉर्म की KB लिमिट में लाएँ।',
  'images-to-pdf': 'कई फ़ोटो से एक PDF।',
  'invoice-generator': 'आपके लोगो वाला सादा बिल।',
  'job-application-kit': 'रिज़्यूमे, लेटर और कागज़ एक PDF में।',
  'join-photo-signature': 'दोनों एक ही JPG में।',
  'krutidev-to-unicode': 'पुराने फ़ॉन्ट की हिन्दी फ़ोन पर भी दिखेगी।',
  'land-area-converter-india': 'बीघा, कट्ठा और गुंठा से एकड़।',
  'marriage-biodata-maker': 'फ़ोटो और बॉर्डर के साथ।',
  'passport-photo-maker': 'घर पर पासपोर्ट फ़ोटो की शीट।',
  'pdf-compress': 'ईमेल और फ़ॉर्म के लिए छोटी फ़ाइल।',
  'pdf-merge': 'कई PDF से एक फ़ाइल।',
  'pdf-protect': 'पासवर्ड के बिना कोई नहीं खोल पाएगा।',
  'pdf-sign': 'सिग्नेचर बनाएँ और सही जगह लगाएँ।',
  'pdf-to-jpg': 'हर पेज एक फ़ोटो बन जाता है।',
  'percentage-calculator': 'छूट, बढ़त और प्रतिशत एक जगह।',
  'qr-generator': 'लिंक, Wi-Fi या मेन्यू के लिए।',
  'resume-builder': 'लेआउट चुनें और PDF सेव करें।',
  'screen-recorder': 'स्क्रीन, विंडो या टैब रिकॉर्ड करें।',
  'signature-resizer': 'कागज़ की फ़ोटो से साफ़, छोटा सिग्नेचर।',
  'sip-calculator': 'हर महीने की SIP से कितना बन सकता है।',
  'unit-converter': 'लंबाई, वज़न, क्षेत्रफल और तापमान।',
  'upi-qr-generator': 'UPI ID और रकम वाला पेमेंट QR।',
  'voice-recorder': 'रिकॉर्ड करें और MP3 में सेव करें।',
  'water-intake-calculator': 'दिन भर में कितना पानी पीना चाहिए।',
  'wedding-invitation-maker': 'हिन्दी या अंग्रेज़ी में शादी का कार्ड।',
};
export const pictureLine = (slug: string, lang: 'en' | 'hi' = 'en'): string | undefined => (lang === 'hi' ? HI_LINES[slug] : (LINES[slug] ?? homeLines[slug]));
/** The small working tool of a category (components/live). */
const HI_LIVE: Partial<Record<CategoryId, string>> = { india: 'exam', utilities: 'emi', education: 'marks' };
export const liveOf = (id: CategoryId, lang: 'en' | 'hi') => (lang === 'hi' ? HI_LIVE[id] : DRAWERS.find((d) => d.id === id)?.live);

/** Hindi names of the groups in groups.ts, for categories with enough Hindi tools to need groups. */
export const HI_GROUPS: Record<string, string> = {
  'Exam and form photos': 'एग्ज़ाम और फ़ॉर्म की फ़ोटो', 'Tax and GST': 'टैक्स और GST', 'Loans and EMI': 'लोन और EMI', 'Savings and investing': 'बचत और निवेश', 'Land and measures': 'ज़मीन और नाप', 'Hindi and Indian languages': 'हिन्दी लिखना और बदलना', 'ID and code checks': 'नंबर की जाँच', 'Documents and payments': 'कागज़ात और पेमेंट', 'Time in India and abroad': 'भारत और विदेश का समय',
  'Edit and fix': 'सुधारना और काटना', 'Compress and resize': 'साइज़ कम करना', Convert: 'फ़ॉर्मैट बदलना', 'Remove and extract': 'हटाना और निकालना', 'Combine and lay out': 'कई फ़ोटो एक साथ', 'Icons, stickers and graphics': 'स्टिकर और पासपोर्ट फ़ोटो',
  'Edit and sign': 'सिग्नेचर और पेज नंबर', 'Organise pages': 'पेज जोड़ना और अलग करना', 'Convert to PDF': 'PDF बनाना', 'Convert from PDF': 'PDF से Word, Excel और फ़ोटो', Compress: 'साइज़ कम करना', 'Protect and unlock': 'पासवर्ड लगाना और हटाना',
  'Home, farm and family': 'घर, खेती और परिवार', 'House and farm': 'घर बनाना और खेती', 'Your phone as an instrument': 'फ़ोन से नाप-जोख', 'For schools': 'स्कूल और कोचिंग', 'Marks and attendance': 'नंबर और अटेंडेंस', Printables: 'छापने के लिए', 'Practice and games': 'अभ्यास', 'Excel and contacts': 'Excel और कॉन्टैक्ट', 'Pregnancy, cycle and baby': 'गर्भावस्था और बच्चा',
  'Applications and agreements': 'एप्लिकेशन और एग्रीमेंट', 'Loans and savings': 'लोन और बचत', 'Everyday money': 'रोज़ का हिसाब', 'Units and numbers': 'यूनिट और नंबर', 'Date and time': 'तारीख और उम्र', 'QR and barcodes': 'QR और बारकोड', 'Invoices and documents': 'बिल और कागज़ात', 'Profit and pricing': 'कीमत और मुनाफ़ा',
};
