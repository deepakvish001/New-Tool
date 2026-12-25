import { defineTools } from '../define';

export default defineTools('india', [
  {
    slug: 'aadhaar-masker', downloads: true,
    name: 'Hide Aadhaar Number',
    title: 'Hide Aadhaar Number on a Photo or PDF (Masked Copy)',
    description: 'Cover the first 8 digits of the Aadhaar number on a photo or PDF, also the VID and QR code, on your own device.',
    icon: 'eye-off',
    accepts: ['image', 'pdf'],
    also: ['images', 'security'],
    isNew: true,
    keywords: [
      'masked aadhaar', 'mask aadhaar card', 'hide aadhaar number', 'aadhaar redact', 'aadhar mask online', 'aadhar card number hide', 'aadhar number chupaye', 'aadhaar number chhupao', 'aadhar number chupao', 'aadhaar number chhupana',
      'aadhar number kaise chupaye', 'aadhar card me number chhupana', 'aadhar ka 8 digit chupana', 'masked aadhar kaise banaye', 'cover aadhaar qr code', 'hide vid', 'black out aadhaar',
      'आधार नंबर छुपाएँ', 'आधार कार्ड नंबर छिपाना', 'मास्क आधार', 'uidai masked copy', 'kyc copy',
    ],
    steps: [
      'Choose a photo or PDF of the card: front, back or the full letter. Add more pages if you need them.',
      'Wait while the digits are read on your device. The first 8 digits, the VID and the QR code get a cover.',
      'Look at every page. Move a cover, change its size, remove it, or add one where a number is still visible.',
      'Tick the box that you have looked, choose JPG, PNG or PDF and a KB limit if you need one, and save.',
    ],
    about:
      'Hotels, shops and offices often keep a copy of an Aadhaar card, and a copy with only the last 4 digits is safer to hand over. This tool reads the digits on your device, checks them with the same check digit rule that Aadhaar numbers follow, and covers the first 8 everywhere they appear. The covers are painted into a new picture. A PDF is rebuilt from these pictures, so the number can not be copied out of it, and the text, details and old pictures of the original are gone. The copy is not the official masked Aadhaar from UIDAI. Name, address, date of birth and photo stay visible unless you cover them too.',
    faq: [
      { q: 'Is this the same as the masked Aadhaar from UIDAI?', a: 'No. It is your own copy with 8 digits covered. The official masked Aadhaar is a signed PDF that you download from the UIDAI website, and some offices accept only that one. Ask before you send your copy.' },
      { q: 'Is my card uploaded?', a: 'No. The card is opened and read on your device. Only the text reader itself is downloaded from the internet the first time. Nothing of the card is sent or kept after you close the page.' },
      { q: 'What if the number is not found?', a: 'A blurred, dark or strongly tilted photo can not always be read. Add a cover by hand and place it over the first 8 digits. Always look at the result yourself, also when the number was found.' },
      { q: 'My Aadhaar PDF asks for a password. What is it?', a: 'For the PDF from UIDAI it is usually the first 4 letters of the name in capitals followed by the year of birth, such as RAMA1990. The password is used on your device only, and the saved copy has no password.' },
    ],
  },
  {
    slug: 'id-card-print',
    name: 'ID Card Print (Front and Back)',
    title: 'Print ID Card Front and Back on One A4 Page, True Size',
    description: 'Put the front and back of an ID card on one A4 page at true size, straightened like a photocopy, ready to print or save as PDF.',
    icon: 'id-card',
    accepts: ['image', 'pdf'],
    also: ['images', 'documents'],
    isNew: true,
    keywords: [
      'id card print', 'aadhaar card print', 'aadhar card front back one page', 'aadhar print a4', 'pan card print size', 'id card photocopy', 'both sides on one page', 'id card xerox',
      'aadhar xerox', 'aadhar card print kaise kare', 'id card dono side ek page', 'driving licence print', 'voter id print', 'passport copy a4', '85.6 x 54 mm', 'cr80 size print', 'kyc copy pdf',
      'आईडी कार्ड प्रिंट', 'आधार कार्ड प्रिंट', 'आधार की फोटोकॉपी', 'जेरॉक्स',
    ],
    steps: [
      'Choose photos of the front and back, or a PDF. One side alone works too.',
      'Drag the four corners onto the corners of the card if they were not found well. The card is made straight.',
      'Pick the real size, the number of copies and the look. Add a line such as "For bank KYC only" if you want.',
      'Save the PDF or JPG, or print. In the print window choose A4 and 100% or "Actual size".',
    ],
    about:
      'Banks, SIM shops and offices ask for a photocopy with both sides of a card on one page. This tool makes that page from two phone photos: it cuts out the card, corrects the slant and places it at its real size, 85.6 by 54 mm for Aadhaar, PAN, driving licence and voter cards. You can choose other sizes, up to 4 copies, and a gray photocopy look that prints clean and saves ink. A line of text across the card, such as "For hotel only" with the date, becomes part of the picture and makes the copy hard to use for something else. The result is a copy, not a replacement card, and an office can still ask to see the original.',
    faq: [
      { q: 'The printed card is smaller than the real one. Why?', a: 'The printer shrank the page. In the print window set the scale to 100% or "Actual size" and the paper to A4, and turn off "Fit to page". Then a card is 85.6 mm wide and 54 mm high.' },
      { q: 'Are my cards uploaded or kept?', a: 'No. The photos are cut and drawn on your device and are gone when you close the page. Only your choice of size and look is remembered in this browser.' },
      { q: 'Can the text across the copy be removed?', a: 'It is painted into the picture, so it can not be deleted like a text box. Someone with an image editor could still try to paint over it, so also hide what is not needed, for example with the tool that covers the Aadhaar number.' },
      { q: 'The photo is blurred. Can the tool fix it?', a: 'No. It makes the card straight and the paper clean, but it can not bring back letters that the photo does not show. Take the photo again in good light, with the card filling most of the frame.' },
    ],
  },
  {
    slug: 'byaj-calculator',
    name: 'Byaj Calculator',
    title: 'Byaj Calculator: Rupaye Saikda, Simple and Compound',
    description: 'Interest as people say it, such as 2 rupaye saikda, from date to date, simple or compound, with part payments and a slip to send.',
    icon: 'hand-coins',
    also: ['utilities'],
    isNew: true,
    keywords: [
      'byaj calculator', 'byaj ka hisab', 'saikda byaj', '2 rupaye saikda', '2 rupees interest', '1 rupaya saikda kitna percent', 'mool byaj', 'chakravriddhi byaj', 'sadharan byaj', 'sood calculator',
      'interest calculator date to date', 'interest per 100 per month', 'udhar byaj', 'karz ka byaj', 'part payment interest', 'interest calculator with days', 'girvi byaj', 'sahukar byaj', 'vyaj calculator',
      'ब्याज कैलकुलेटर', 'सैकड़ा ब्याज', 'ब्याज का हिसाब', 'चक्रवृद्धि ब्याज',
    ],
    steps: [
      'Enter the amount and the rate. Say it as rupees saikda (for each 100 a month) or as percent a year.',
      'Choose simple or compound interest, the date the money was given and the date to count until.',
      'Add payments made in between with their dates. The table shows what each one paid off.',
      'Send the slip on WhatsApp, or save it as a PDF or picture in English or Hindi.',
    ],
    about:
      'When someone says "2 rupaye saikda", they mean 2 rupees of interest for each 100 rupees every month, which is 24% a year. This calculator takes the rate either way and counts the interest between two dates. Time can be counted in 30-day months, as it is mostly done by hand, or in real days, as banks do it. Part payments go to the interest first and then to the amount, and every step is shown in a table. The sums are kept to the paisa. The tool does not know what you agreed with each other or what the law in your state allows, so compare the slip with your own paper before money changes hands.',
    faq: [
      { q: 'How much is 2 rupaye saikda in percent?', a: '2 rupees for each 100 a month is 2% a month, which is 24% a year. 1 rupaya saikda is 12% a year, 1.5 is 18% and 3 is 36%. On 1,00,000 rupees, 2 saikda means 2,000 rupees of interest each month.' },
      { q: 'Which way of counting days should I choose?', a: 'Use 30-day months when the interest is agreed by the month: 15 January to 20 March is 2 months and 5 days, and 5 days are 5 thirtieths of a month. Use real days when the paper says a yearly rate counted by the day. The results differ by a little.' },
      { q: 'How is a part payment counted?', a: 'It first pays the interest due on that day. What is left makes the amount smaller. If the payment is less than the interest due, the amount stays the same and the unpaid interest is carried on, without interest on it when you chose simple interest.' },
      { q: 'What is different with compound interest?', a: 'At every period you choose (month, 3 months, 6 months or year) the unpaid interest is added to the amount, and from then on it earns interest too. For the days after the last full period, simple interest is counted.' },
    ],
  },
]);
