import { defineTools } from '../define';

export default defineTools('documents', [
  {
    slug: 'application-writer', module: 'papers-application', isNew: true, featured: true, popular: true, also: ['india', 'education'],
    name: 'Application Writer', icon: 'mail-pen',
    title: 'Application Writer in Hindi and English',
    description: 'Write a leave, school, bank, office, police, electricity or RTI application in Hindi or English and save it as PDF, picture or Word file.',
    keywords: [
      'application', 'application format', 'application in hindi', 'leave application', 'sick leave application', 'school leave application', 'application for principal', 'tc application', 'transfer certificate application', 'character certificate application',
      'fee concession application', 'bank application', 'application to bank manager', 'atm card lost application', 'account close application', 'account transfer application', 'mobile number change application bank', 'cheque book application', 'kyc application', 'resignation letter',
      'half day leave application', 'advance salary application', 'experience certificate request', 'rti application format', 'police complaint application', 'lost mobile application', 'electricity bill complaint', 'meter kharab application', 'nagar nigam shikayat', 'letter to landlord',
      'prarthna patra', 'chutti ke liye application', 'chutti ki application', 'application kaise likhe', 'bank me application kaise likhe', 'avedan patra', 'istifa kaise likhe', 'rti kaise likhe',
      'प्रार्थना पत्र', 'आवेदन पत्र', 'छुट्टी के लिए आवेदन', 'अवकाश के लिए प्रार्थना पत्र', 'बैंक मैनेजर को पत्र', 'एप्लीकेशन कैसे लिखें', 'इस्तीफ़ा', 'आरटीआई आवेदन',
    ],
    steps: [
      'Choose the kind of application and Hindi or English.',
      'Answer a few questions. What you leave empty becomes a blank line.',
      'Read the letter and change any sentence you like.',
      'Download it as PDF, picture or Word file, copy the text, or print it.',
    ],
    about: 'There are 24 kinds: for school and college, the office, the bank, the police, the electricity office, the municipality, the post office, a landlord and a public office under the RTI Act 2005. The letter is written only from your answers, with the usual form of address in each language, and every sentence can be changed. In Hindi the word forms follow whether a man or a woman writes, and whether it is about a son or a daughter. In the PDF, Hindi letters are placed as a sharp picture, so they print well but cannot be searched. Offices sometimes have a form of their own, so ask first if you are not sure.',
    faq: [
      { q: 'Can I write in Hindi with an English keyboard?', a: 'The tool does not turn English letters into Hindi. Use the Hindi keyboard of your phone, or write the words in our Hindi Typing tool and paste them here.' },
      { q: 'Do I have to give a reason in an RTI application?', a: 'No. Section 6(2) of the RTI Act 2005 says that no reason has to be given. Write clearly which records you want and pay the fee. It is 10 rupees for central government offices; states set their own fee.' },
      { q: 'Does the tool send the application?', a: 'No. It only makes the paper. You print, sign and hand it in, or send the file yourself. Ask for a stamped copy as proof that it was received.' },
      { q: 'Is it safe to type my account number?', a: 'The text stays in your browser and is not uploaded. A draft is kept in this browser, so press "Clear" on a shared computer. Never write a PIN, a password, an OTP or a full card number in a letter.' },
    ],
  },
  {
    slug: 'rent-agreement-maker', module: 'papers-rent', isNew: true, also: ['india', 'business'],
    name: 'Rent Agreement Maker', icon: 'file-key',
    title: 'Rent Agreement Maker, 11 Months, Hindi or English',
    description: 'Make a draft rent agreement for a home or shop in English or Hindi, with rent in words, a list of fittings and room for stamp paper.',
    keywords: [
      'rent agreement', 'rent agreement format', '11 month rent agreement', 'rental agreement', 'house rent agreement', 'shop rent agreement', 'lease agreement', 'rent agreement in hindi', 'rent agreement pdf', 'rent agreement word', 'tenancy agreement', 'e-stamp rent agreement',
      'kirayanama', 'kiraya nama', 'rent agreement kaise banaye', 'makan kiraye ka agreement', 'dukan ka agreement', 'kirayedar agreement', 'makan malik kirayedar',
      'किरायानामा', 'किराया अनुबंध', 'रेंट एग्रीमेंट', 'मकान किराया एग्रीमेंट', 'दुकान का किरायानामा',
    ],
    steps: [
      'Enter the landlord, the tenant and the property.',
      'Fill in rent, deposit, dates, notice and who pays which bill.',
      'Choose how much space stays free on top for stamp paper.',
      'Read every term, download the PDF or Word file and have it checked before you sign.',
    ],
    about: 'This tool writes a draft from your answers. It is not legal advice. Stamp duty and registration rules differ from state to state, so ask at the Sub-Registrar office or a lawyer which stamp paper you need. An agreement for 12 months or more should be registered: section 17 of the Registration Act, 1908 makes this compulsory for leases from year to year or for more than one year, and some states ask for it for shorter ones too. Have the paper checked by a lawyer or notary before you sign. Print at 100 percent so that the free space on top fits your stamp paper.',
    faq: [
      { q: 'Is an agreement made here valid?', a: 'Not by printing it alone. It has to be signed by both parties, usually with two witnesses, and stamped as your state requires. Whether it has to be registered depends on the period and the state. Ask a lawyer or notary if you are not sure.' },
      { q: 'Why do people make it for 11 months?', a: 'Because the Registration Act, 1908 makes registration compulsory for leases of more than one year, and an 11-month agreement stays below that. Some states, such as Maharashtra, have rules of their own and ask for registration of short agreements as well.' },
      { q: 'How much stamp paper do I need?', a: 'The tool does not say, because stamp duty depends on the state, the rent, the deposit and the period. Look at the site of your state or ask at the Sub-Registrar office.' },
      { q: 'Can I change the terms?', a: 'Yes. Add your own terms, edit the whole text in the tool, or download the Word file. Hindi letters are a picture in the PDF, but real text in the Word file.' },
    ],
  },
  {
    slug: 'salary-slip-maker', module: 'papers-salary', isNew: true, also: ['business', 'india'], accepts: ['csv', 'xlsx'],
    name: 'Salary Slip Maker', icon: 'receipt-indian-rupee',
    title: 'Salary Slip Maker, Hindi or English, PDF',
    description: 'Make a payslip for staff or house help with unpaid days, PF, ESI and net pay in words. Do several employees at once from a table.',
    keywords: [
      'salary slip', 'payslip', 'pay slip', 'salary slip format', 'salary slip generator', 'payslip generator', 'salary slip pdf', 'salary slip in hindi', 'salary slip excel', 'bulk salary slip', 'loss of pay', 'lop calculation', 'pf esi calculation', 'maid salary slip', 'driver salary slip', 'small business payroll',
      'salary slip kaise banaye', 'vetan parchi', 'vetan slip', 'salary parchi', 'staff ki salary slip', 'kaamwali ki salary',
      'वेतन पर्ची', 'सैलरी स्लिप', 'सैलरी स्लिप कैसे बनाएं', 'वेतन पर्ची फॉर्मेट', 'पे स्लिप',
    ],
    steps: [
      'Enter your business or household, the employee and the month.',
      'Fill in the pay for a full month and the days without pay.',
      'Turn on PF and ESI if you pay them, and add other deductions.',
      'Choose a look and download the PDF. For several people, paste a table from Excel.',
    ],
    about: 'Type the pay for a full month and the unpaid days, and the slip shows what was earned, what was deducted and the net pay in figures and words. PF and ESI can be worked out for you; the rates and pay limits are filled in as of December 2026 and every number can be edited, because they change. "Next month" keeps everything and moves the month on. For several employees, paste a table or open a CSV or Excel file and get one PDF or a ZIP with a file for each person. The tool does not file returns, work out income tax or replace an accountant.',
    faq: [
      { q: 'How is a day without pay worked out?', a: 'Each monthly amount is divided by the days of the month, or by 26 or 30 if you choose so, and multiplied by the days paid. Each amount is rounded to a full rupee. Overtime and bonus are not reduced.' },
      { q: 'How are PF and ESI worked out?', a: 'PF is 12 percent of basic pay up to the pay limit, rounded to the nearest rupee. ESI is 0.75 percent of the pay without bonus, rounded up to the next rupee, and only if the regular monthly pay is within the limit. The new labour codes define wages differently, so ask your accountant which base applies to you.' },
      { q: 'Is a slip without a signature all right?', a: 'Many employers give slips with the note that they were made on a computer. A bank or an embassy may still ask for a signed copy, so you can add lines for both signatures or a picture of your signature.' },
      { q: 'Are the salaries of my staff uploaded?', a: 'No. The table and the slips stay in your browser. A draft is kept in this browser, so press "Clear" on a shared computer.' },
    ],
  },
]);
