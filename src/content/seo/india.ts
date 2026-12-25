import type { SeoFile } from './types';

export default {
  // ---------------------------------------------------------------- number checks
  'pan-validator': {
    title: 'PAN Number Check: Format & Holder Type',
    about:
      'A PAN has a fixed shape: five letters, four digits, one letter. This page checks it and explains the letters. The 4th shows who holds it, for example P for a person, C for a company, F for a firm or H for a Hindu Undivided Family. The 5th is the first letter of the surname, or of the name for a company. Use it to catch typing mistakes in a form or vendor list. "Check many" takes up to 5,000 numbers and saves the result as CSV.',
    steps: [
      'Type or paste the PAN. Small letters are changed to capitals.',
      'Look at the badge and the list of checks to see which part is wrong.',
      'For a list, open "Check many", paste one PAN per line and download the CSV.',
    ],
    faq: [
      { q: 'Can this tell me whose PAN it is or whether it is active?', a: 'No. It looks only at the pattern. Names and status are held by the Income Tax Department, so use its official e-filing portal for that.' },
      { q: 'My PAN shows as invalid. What should I check?', a: 'Most often a zero was typed for the letter O, or a one for the letter I. The first five characters and the last are always letters, and the four in between are always digits.' },
      { q: 'Is the last letter of the PAN checked?', a: 'Only that it is a letter. It is a check character, but the method behind it is not public, so nobody can verify it offline.' },
    ],
  },
  'gstin-validator': {
    title: 'GST Number Check: Format, State & PAN',
    about:
      'Before you put a customer\'s GSTIN on an invoice, make sure it was copied correctly. The 15 characters contain a state code, the holder\'s PAN, a registration count, the letter Z and a check digit calculated from the rest. This page tests every part, so one wrong character is caught. It also shows the state and the PAN inside. Example: 27AAPFU0939F1ZV begins with 27, which is Maharashtra. Paste a list under "Check many" to clean up a whole supplier register and export the result.',
    steps: [
      'Paste the GSTIN and read the result for each part.',
      'If the check digit fails, compare the number with the original again.',
      'Use "Check many" for a list and download the CSV.',
    ],
    faq: [
      { q: 'Does "Valid format" mean the business is registered for GST?', a: 'No. It means the number is built correctly. To see whether it is active, and in whose name, use "Search Taxpayer" on the official GST portal.' },
      { q: 'How do I find the PAN from a GSTIN?', a: 'Characters 3 to 12 are the PAN. In 27AAPFU0939F1ZV it is AAPFU0939F.' },
      { q: 'What if the 14th character is not Z?', a: 'Ordinary registrations have Z there, so anything else is marked as invalid. Some special registrations, such as those of tax deductors, can carry a different letter. Confirm those on the GST portal.' },
    ],
  },
  'aadhaar-validator': {
    title: 'Aadhaar Number Check: 12-Digit Format',
    about:
      'The last digit of an Aadhaar number is calculated from the first eleven with the Verhoeff method, which catches any single wrong digit and any swap of two neighbouring digits. Type a number to see whether it has 12 digits, does not start with 0 or 1 and passes that test. The result is shown masked, as XXXX XXXX and the last four digits. It helps someone entering forms by hand to spot a slip at once. It does not contact UIDAI and cannot confirm an identity.',
    faq: [
      { q: 'Does a valid result mean the Aadhaar is real?', a: 'No. It only means the digits fit together, and many numbers that were never issued also pass. Use the official UIDAI website or app to verify an Aadhaar.' },
      { q: 'Can I see the name or address of an Aadhaar number here?', a: 'No, and no genuine tool can do that from the number alone. The details are held by UIDAI. Be careful with any page that claims otherwise.' },
      { q: 'What is a masked Aadhaar?', a: 'A version in which only the last four digits can be read. Share that one whenever the full number is not needed, for example at a hotel desk.' },
    ],
  },
  'ifsc-validator': {
    title: 'IFSC Code Check: Bank Name & Format',
    about:
      'A wrong IFSC can delay a transfer or send it back. The code always has 11 characters: four letters for the bank, a zero, and six characters for the branch. This page checks each part and names the bank for most large Indian banks, small finance banks and payments banks from a built-in list. HDFC0000123, for instance, is read as HDFC Bank, branch code 000123. Codes of banks that have merged, such as Allahabad Bank or Syndicate Bank, show which bank took them over.',
    faq: [
      { q: 'Is the fifth character a zero or the letter O?', a: 'It is always the digit zero. Typing the letter O there is the most common mistake, and this check points it out.' },
      { q: 'Can I find the branch name and address?', a: 'Not here. The page shows the bank and the branch code only. Look in your passbook or on your cheque, or on the website of the bank or the RBI.' },
      { q: 'Can I still use an old IFSC of a merged bank?', a: 'Do not rely on it. Banks replace old codes after a merger, so take the new one from the bank before you add a payee.' },
    ],
  },
  // ---------------------------------------------------------------- numbers and words
  'indian-number-words': {
    title: 'Number to Words in Lakh, Crore & Hindi',
    about:
      'Type 1500000 and read "Fifteen Lakh", पंद्रह लाख and "One Million Five Hundred Thousand" side by side. Commas and decimals are fine, and numbers may have up to 40 digits. You can change the letter case and choose whether very large values use arab and kharab or stay in crore. The table below lists each place value with its Indian and international name, which is useful for homework and for anyone who reads both systems. For cheques, use the rupees version, which adds "Rupees" and "Only".',
    faq: [
      { q: 'How many lakhs are there in a million?', a: 'Ten. One million is 10 lakh, and ten million is one crore.' },
      { q: 'What comes after crore?', a: '100 crore is one arab, which is a billion, and 100 arab is one kharab. In daily use people usually say "100 crore" or "1,000 crore", so arab is switched off until you tick it.' },
      { q: 'How are decimals written?', a: 'Digit by digit after the word point, so 12.75 becomes "Twelve Point Seven Five". In Hindi the word is दशमलव.' },
    ],
  },
  'rupees-in-words': {
    title: 'Amount in Words in Rupees for Cheques',
    about:
      'Writing a cheque for ₹1,25,000.50 and not sure about the wording? Type the amount and copy the line in English or Hindi, with the paise included. Pick the style your bank or accountant prefers: "Rupees … Only", "… Rupees Only" or "INR … Only". A small cheque preview shows where words and figures go. The same line can be used on invoices, receipts, rent agreements and demand draft slips.',
    steps: [
      'Type the amount in figures, with paise after a point if there are any.',
      'Choose the format, the letter case and whether to end with "Only".',
      'Copy the English or Hindi line, or the figure with Indian commas.',
    ],
    faq: [
      { q: 'Why do we write "Only" at the end of a cheque amount?', a: 'It marks the end of the amount so that nobody can add words after it. Draw a line through the remaining empty space as well.' },
      { q: 'Should I write lakh or lac?', a: 'This page writes "Lakh", the spelling in general use. Both are widely understood, but stay with one spelling in a document.' },
      { q: 'What does /- after an amount mean?', a: 'It closes the figure, like "Only" does for words, so that no digits can be added. ₹500/- means exactly five hundred rupees.' },
    ],
  },
  'lakh-crore-converter': {
    title: 'Lakh to Million & Crore to Billion',
    about:
      'Indian news speaks of crore, foreign reports of million and billion. Enter a value once, choose its unit, and see it in thousand, lakh, crore, arab, kharab, million, billion and trillion together. 2.5 crore is 25 million, or 2,50,00,000 written in full. The number is also given in words and with both styles of commas. This converts number names only. To turn rupees into dollars you need the exchange rate as well.',
    faq: [
      { q: 'How many crores are there in a billion?', a: '100 crore. A company worth 5 billion rupees is worth 500 crore rupees.' },
      { q: 'How do I convert million to lakh in my head?', a: 'Add a zero: 3 million is 30 lakh. To go from million to crore, divide by 10, so 45 million is 4.5 crore.' },
      { q: 'Why are the commas in different places?', a: 'The Indian system puts a comma after the first three digits from the right and then after every two: 1,00,00,000. The international system groups by three all the way: 10,000,000. The number is the same.' },
    ],
  },
  'devanagari-numerals': {
    title: 'Hindi Number Converter: 123 to १२३',
    about:
      'Changes only the digits in your text and leaves every word, date sign and comma where it is. 15/08/2025 becomes १५/०८/२०२५. Besides Devanagari, used for Hindi, Marathi and Nepali, it writes Bengali, Gurmukhi, Gujarati, Odia, Tamil, Telugu, Kannada and Malayalam digits. It also works the other way: paste text with १२३ and choose Western to get numbers that a spreadsheet can add up.',
    faq: [
      { q: 'How do I turn Hindi digits back into normal numbers?', a: 'Set "Convert digits to" to Western (0123) and paste the text. With "Any script (auto)" as the source, digits from all listed scripts are recognised, even when they are mixed.' },
      { q: 'Does it write the number as a Hindi word?', a: 'No, it only changes the form of the digits. For पच्चीस in place of 25, use the number to words tool.' },
      { q: 'Will १२३ work in Excel or an online form?', a: 'Often not. Many programs treat these digits as text and many forms reject them, so convert to Western digits first.' },
    ],
  },
  // ---------------------------------------------------------------- savings
  'fd-calculator': {
    title: 'Fixed Deposit (FD) Interest Calculator',
    about:
      'Enter the amount, the bank\'s rate and the period in years, months and days. ₹1,00,000 at 7% for 5 years with quarterly compounding grows to about ₹1,41,478. Tick "Senior citizen" to add the extra rate, 0.5% unless you change it, which in this case brings it to about ₹1,44,995. Banks mostly compound every quarter, and that is the default. For a deposit of a few months, choose simple interest. The table shows the interest for each year, which you will need for your tax return.',
    steps: [
      'Enter the deposit and the yearly rate your bank offers for that period.',
      'Set years, extra months and extra days.',
      'Leave compounding at quarterly unless the bank says otherwise.',
      'Tick "Senior citizen" if it applies, then read the maturity amount and the year-wise table.',
    ],
    faq: [
      { q: 'Is TDS deducted in this result?', a: 'No. The maturity amount is before tax. If your interest in a year goes above the limit shown on the page, the bank deducts TDS, and the interest is added to your income in any case.' },
      { q: 'Why is the effective yield higher than the FD rate?', a: 'Because interest is added every quarter and then earns interest itself. 7% compounded quarterly is worth about 7.19% a year.' },
      { q: 'What happens if I break the FD early?', a: 'Banks usually pay the rate for the time the money actually stayed, often less a penalty. To estimate it, enter that lower rate and the shorter period.' },
    ],
  },
  'rd-calculator': {
    title: 'Recurring Deposit (RD) Calculator',
    about:
      'A recurring deposit takes the same amount from you every month, and each instalment earns interest for the time it stays. ₹5,000 a month for 36 months at 7% returns about ₹2,00,686 on ₹1,80,000 paid in. The calculation follows the usual Indian bank formula with quarterly compounding. Slide the period from 3 to 120 months in steps of 3 and add the senior citizen rate if it applies. The result assumes that no month is missed.',
    faq: [
      { q: 'Why is RD interest less than FD interest at the same rate?', a: 'In an FD the whole amount earns from the first day. In an RD the last instalment earns for only one month. ₹1,80,000 placed at once for 3 years at 7% would give about ₹2,21,659.' },
      { q: 'Can I use this for a Post Office RD?', a: 'Yes. Enter the current Post Office rate and 60 months, the standard term. Small differences of a few rupees come from rounding.' },
      { q: 'What if I miss a monthly payment?', a: 'Banks charge a small penalty, and repeated misses can close the account. The actual maturity value will then be lower than shown here.' },
    ],
  },
  'ppf-calculator': {
    about:
      'See what a yearly PPF deposit becomes after 15 years, or after 20, 25 or 30 if you extend in blocks of five. ₹1,50,000 a year at 7.1% grows to about ₹40.68 lakh when you pay before 5 April. Paying at the end of the year gives about ₹37.99 lakh, so the date alone makes a difference of roughly ₹2.7 lakh. Deposits above ₹1,50,000 a year are capped in the calculation. The government reviews the rate every quarter, so change it if a new one has been announced.',
    steps: [
      'Enter your yearly deposit, from ₹500 to ₹1,50,000.',
      'Check the interest rate against the current one.',
      'Choose 15 years or an extension, and whether you pay by 5 April or at the end of the year.',
      'Read the maturity value and the statement for each year.',
    ],
    faq: [
      { q: 'Why does the 5th of the month matter in PPF?', a: 'Interest for a month is counted on the lowest balance between the 5th and the last day. Money that arrives on the 6th earns nothing for that month. A full deposit by 5 April earns for the whole year.' },
      { q: 'I pay every month. Which timing should I choose?', a: 'Your result lies between the two. "End of year" is the careful estimate and "By 5 April" the upper limit.' },
      { q: 'Can I withdraw before 15 years?', a: 'Only partly and under conditions, after some years have passed. The scheme rules decide the amount, and this calculator assumes no withdrawal.' },
    ],
  },
  'sukanya-samriddhi-calculator': {
    title: 'Sukanya Samriddhi Yojana (SSY) Calculator',
    about:
      'You deposit for 15 years, the account runs for 21, and interest keeps coming in the last six years without new money. That is what makes the result larger than many parents expect. ₹50,000 a year at 8.2% means ₹7.5 lakh paid in and about ₹23.94 lakh at maturity. Enter your daughter\'s age and the start year to see how old she will be when the account matures. The rate can change every quarter, so treat the total as an estimate.',
    faq: [
      { q: 'Until what age can the account be opened?', a: 'Until she turns 10. The age slider therefore stops at 10. Maturity is counted from the date of opening, not from her birthday.' },
      { q: 'Can money be taken out for her education?', a: 'Up to 50% of the balance can be withdrawn after she turns 18. The table here assumes that nothing is taken out before 21 years.' },
      { q: 'What if I deposit different amounts each year?', a: 'Use your average yearly amount for a rough figure. Anything from ₹250 to ₹1,50,000 a year is allowed. Money paid in the early years grows the most.' },
    ],
  },
  'nps-calculator': {
    title: 'NPS Calculator: Monthly Pension & Corpus',
    about:
      'Estimate two things at once: the corpus at retirement and the pension it could pay. ₹5,000 a month from age 30 to 60 at 10% builds about ₹1.14 crore from ₹18 lakh of your own money. If 20% of it buys an annuity at 6%, the pension is about ₹11,400 a month and about ₹91 lakh is a lump sum. You can raise the contribution each year, change the annuity share and test a lower return. NPS is linked to the market, so try 8% as well.',
    steps: [
      'Enter your monthly contribution, current age and retirement age.',
      'Set the return you expect and any yearly increase in the contribution.',
      'Set the annuity share and the annuity rate.',
      'Compare the lump sum with the monthly pension.',
    ],
    faq: [
      { q: 'How much of the NPS corpus must go into an annuity?', a: 'At 60 or later, at least 20% in private and self-opened accounts and 40% for government staff, under the PFRDA rules of December 2025. Smaller amounts can be taken out more freely, for example in full up to ₹8 lakh. Leaving early needs 80%.' },
      { q: 'What if I start ten years later?', a: 'You lose the years that grow the most. ₹5,000 a month from age 40 instead of 30 gives about ₹38 lakh instead of ₹1.14 crore at the same 10%.' },
      { q: 'Is the monthly pension taxable?', a: 'Yes, annuity income is added to your income in the year you receive it. The figure on this page is before tax.' },
    ],
  },
  'epf-calculator': {
    title: 'PF Calculator: EPF Balance at Retirement',
    about:
      'Enter basic pay, age, current balance and expected raise to see the final amount. The employer pays 12% too, though part of it goes to the pension scheme (EPS) and not into your PF. On a basic of ₹30,000 the employer adds ₹1,101 a month to PF if 8.33% goes to EPS, or ₹1,518 if EPS stops at its limit. That limit rose from ₹1,250 to about ₹2,083 a month on 17 September 2026. EPFO declares the interest rate each year.',
    steps: [
      'Enter monthly basic + DA, your age and the balance from your EPF passbook.',
      'Set the yearly salary increase and check the interest rate.',
      'Choose the employer share. Compare the monthly figure with your passbook if you are not sure.',
      'Read the corpus, split into your share, the employer\'s share and interest.',
    ],
    faq: [
      { q: 'Which employer share option should I choose?', a: 'Look at a recent entry in your EPF passbook. If the pension column stops at about ₹2,083 (₹1,250 before 17 September 2026), keep the first option. If it is 8.33% of your full basic pay, choose the second one.' },
      { q: 'Does the total include my EPS pension?', a: 'No. EPS money pays a monthly pension under its own rules and is not part of this balance.' },
      { q: 'Should I enter gross salary or basic?', a: 'Basic plus dearness allowance only. HRA and most other allowances are left out. Entering gross salary makes the result far too high.' },
    ],
  },
  // ---------------------------------------------------------------- salary
  'hra-calculator': {
    about:
      'If you live on rent and use the old tax regime, part of your HRA is tax-free. The exempt part is the lowest of three amounts: the HRA you receive, the rent minus 10% of basic + DA, and 50% or 40% of basic + DA depending on the city. With a basic of ₹50,000, HRA of ₹20,000 and rent of ₹18,000, the rent rule is the lowest: ₹13,000 a month is exempt and ₹7,000 is taxed. All three amounts are shown, so you can see which one limits you.',
    steps: [
      'Enter basic salary, DA, HRA received and rent, all per month.',
      'Tick the city box if you live in one of the eight cities it names.',
      'Set how many months you lived on rent this year.',
      'Compare the three limits. The lowest is your exemption.',
    ],
    faq: [
      { q: 'Can I claim HRA in the new tax regime?', a: 'No, the exemption belongs to the old regime. Compare your total tax in both with the income tax calculator, because a large HRA claim is one of the main reasons to stay with the old one.' },
      { q: 'Can I pay rent to my parents and claim HRA?', a: 'Yes, if they own the home and you really pay them, ideally by bank transfer and with rent receipts. They have to declare that rent as their income.' },
      { q: 'Which cities count for the 50% limit?', a: 'Mumbai, Kolkata, Delhi, Chennai, Hyderabad, Pune, Ahmedabad and Bengaluru, under rule 279 of the Income-tax Rules 2026. The last four were added on 1 April 2026, so a return for FY 2025-26 still counts them at 40%. Every other place is 40%.' },
    ],
  },
  'gratuity-calculator': {
    about:
      'Gratuity is a thank-you payment from the employer for long service, and the formula is simple: last basic + DA × 15 ÷ 26 × years. With ₹60,000 and 8 years 7 months, the extra 7 months count as a full year, so nine years give about ₹3,11,538. If your employer is not covered by the Payment of Gratuity Act, untick that box: only completed years count and the divisor is 30. The page also splits the amount into tax-free and taxable parts.',
    faq: [
      { q: 'How many years do I need to work to get gratuity?', a: 'Normally five years of continuous service, with exceptions for death and disability. The labour codes also allow it sooner for some fixed-term employees. The page warns you when the service entered looks too short.' },
      { q: 'Why is the salary divided by 26 and not 30?', a: 'The Act counts 26 working days in a month, leaving out the weekly day off. 15 days\' wages is therefore 15/26 of the monthly salary.' },
      { q: 'Which salary should I enter?', a: 'The last basic salary plus dearness allowance, per month. HRA, bonus and other allowances are not included.' },
    ],
  },
  'salary-in-hand-calculator': {
    title: 'In-Hand Salary Calculator from CTC',
    about:
      'An offer of ₹12 lakh does not mean ₹1 lakh a month. CTC includes the employer\'s PF and usually gratuity, and your own PF and tax are cut after that. With basic at 40% of CTC, full PF and the new regime, ₹12 lakh comes to about ₹88,300 in hand each month, with no income tax. Change the basic percentage, PF rule, professional tax and regime to match your offer letter. The breakup table can be saved as CSV. Tax follows the FY 2026-27 slabs.',
    steps: [
      'Enter the yearly CTC and the basic percentage from your offer letter.',
      'Choose the PF rule and whether gratuity is part of the CTC.',
      'Pick the new or old regime. The old one asks for rent and investments.',
      'Read the monthly in-hand amount and the full breakup.',
    ],
    faq: [
      { q: 'Should I enter the joining bonus or variable pay?', a: 'Leave out one-time and performance pay to see what arrives every month. If you include them in the CTC, the result spreads them over 12 months, which is not how they are paid.' },
      { q: 'Why does a higher basic lower my in-hand salary?', a: 'PF and gratuity are percentages of basic, so more of the CTC goes there. That money is not lost, but you get it later.' },
      { q: 'My real salary slip is a little different. Why?', a: 'Employers add their own items, such as insurance premiums, meal cards or a different HRA share. Professional tax also depends on the state. Put regular cuts into "Other deductions" to come closer.' },
    ],
  },
  'home-loan-eligibility': {
    about:
      'Banks first ask how much EMI you can carry, then turn that into a loan amount. Enter your take-home income, a co-applicant\'s income and the EMIs you already pay. With ₹1,00,000 a month, ₹10,000 in other EMIs, a 50% limit, 8.5% interest and 20 years, the loan comes to about ₹46 lakh. Without the old EMI it would be about ₹57.6 lakh. Add the property value to see the down payment too, since lenders finance only 75% to 90% of the price.',
    faq: [
      { q: 'What is FOIR?', a: 'Fixed obligations to income ratio: the share of your monthly income that all EMIs together may use. Lenders commonly allow 40% to 60%, and higher incomes often get more room.' },
      { q: 'How can I get a larger home loan?', a: 'Close small loans first, add an earning co-applicant or choose a longer period. In the example above, 30 years in place of 20 raises the loan to about ₹52 lakh, but you pay much more interest in total.' },
      { q: 'Will the bank approve exactly this amount?', a: 'Not necessarily. It also looks at your credit score, age, job and the papers of the property. Use the figure to set a price range before you start visiting flats.' },
    ],
  },
  // ---------------------------------------------------------------- mutual funds
  'lumpsum-calculator': {
    about:
      'Got a bonus, a maturity amount or money from a sale? See what it could become if you invest it once and leave it alone. ₹1,00,000 at 12% a year for 10 years grows to about ₹3.11 lakh. Now tick the inflation box: at 6%, that buys what ₹1.73 lakh buys today, which is the figure to plan with. The table shows each year. Real funds do not grow in a straight line, so try 8% and 10% before you count on the result.',
    faq: [
      { q: 'What return should I enter?', a: 'Nobody can promise one. Run a low, a middle and a high figure. At 8%, the same ₹1,00,000 becomes about ₹2.16 lakh in ten years, so you can see how much depends on this number.' },
      { q: 'Is a lumpsum better than a SIP?', a: 'If the market rises steadily, money invested earlier grows longer. If it falls right after you invest, a SIP hurts less. Many people spread a large sum over several months.' },
      { q: 'Is tax already deducted?', a: 'No. Tax is due on the gain when you sell, and it depends on the type of fund and how long you held it.' },
    ],
  },
  'swp-calculator': {
    title: 'SWP Calculator: Monthly Withdrawal Plan',
    about:
      'A systematic withdrawal plan is a SIP in reverse: the money sits in a fund and pays you a fixed amount each month. The question is whether it will last. ₹25 lakh at 8% with ₹20,000 a month still leaves about ₹13.5 lakh after 15 years. Raise the withdrawal by 6% every year to keep up with prices, and the same money is gone after 12 years and 3 months. That comparison is the reason to fill in the yearly increase.',
    steps: [
      'Enter the amount invested and the monthly withdrawal.',
      'Set the return you expect and the number of years.',
      'Add a yearly increase to allow for rising prices.',
      'Check whether the money lasts and, if not, when it runs out.',
    ],
    faq: [
      { q: 'How much can I withdraw without touching the capital?', a: 'As much as the monthly return. At 8% a year on ₹25 lakh that is about ₹16,667 a month, as long as the return really arrives evenly, which it rarely does.' },
      { q: 'What happens if the market falls in the first years?', a: 'You sell more units to get the same amount, and the money may run out earlier than shown. Test a return 2% to 3% lower and keep a year of expenses outside the fund.' },
      { q: 'Is SWP income taxed?', a: 'Each withdrawal is a sale of units, so only the gain part of it can be taxed as capital gains. The calculator shows amounts before tax.' },
    ],
  },
  'step-up-sip-calculator': {
    about:
      'Your salary goes up most years, so your SIP can too. This calculator raises the monthly amount once a year by the percentage you set and compares it with a SIP that never changes. ₹10,000 a month at 12% for 15 years gives about ₹50.5 lakh. With a 10% step-up it gives about ₹86.8 lakh, but you also invest ₹38.1 lakh instead of ₹18 lakh. Look at the "Monthly SIP" column to check that you could really pay the amount in the last years.',
    faq: [
      { q: 'What step-up percentage makes sense?', a: 'A little less than your usual raise, so that it never feels heavy. 5% to 10% is a common choice. At 10%, a ₹10,000 SIP becomes almost ₹26,000 by the 10th increase.' },
      { q: 'How do I set up a step-up SIP?', a: 'Many fund houses and apps offer it as "top-up" or "step-up" when you start a SIP. If yours does not, start an extra SIP each year for the difference.' },
      { q: 'Is the extra return only because of the step-up?', a: 'Mostly because you put in more money. The rate of return is the same in both cases, so compare the invested amounts too and not just the final values.' },
    ],
  },
  // ---------------------------------------------------------------- everyday
  'ist-converter': {
    title: 'IST Converter: India Time to EST, PST, GMT',
    about:
      'Put in a time once and see it in India and in as many other places as you like. New York, Los Angeles, London, Berlin, Dubai, Singapore and Sydney are there from the start, and your own list is remembered. The converter uses the date you pick, so summer time abroad is handled for you: 6:30 PM in India is 8:00 AM in New York in January but 9:00 AM in July. Below it, a 24-hour table marks the hours when everyone is at work.',
    steps: [
      'Pick the date and time, or press Now.',
      'Choose the time zone it belongs to. "IST ⇄ other" changes the direction.',
      'Add or remove places under "Compare with".',
      'Set the working hours to find a meeting time that suits all.',
    ],
    faq: [
      { q: 'What is the difference between IST and GMT?', a: 'India is 5 hours 30 minutes ahead of GMT and UTC all year. London moves its clocks forward in summer, and then the gap to London is 4 hours 30 minutes.' },
      { q: 'What is the best time for a call between India and the US?', a: 'With the East Coast, early evening in India works: 6:30 PM to 8:30 PM IST is morning there. With California it is harder, because its working day begins at about 9:30 or 10:30 PM IST.' },
      { q: 'Does IST ever change for daylight saving?', a: 'No. Indian clocks stay the same all year. When the time difference changes, it is the other country that moved its clocks.' },
    ],
  },
  'indian-currency-denomination': {
    title: 'Cash Calculator: Count Notes & Coins',
    about:
      'Closing the counter for the day or filling in a bank deposit slip? Type how many notes of ₹500, ₹200, ₹100 and so on you have, plus coins, and the total appears in figures and words. Press Enter to jump to the next row. The counts stay saved on this device until you press Reset. The second tab works the other way round: ₹18,765 can be paid with 41 notes and coins, which is handy for wages and for telling the bank which notes you need.',
    steps: [
      'Enter the number of notes and coins for each denomination.',
      'Check the total, then use "Copy summary" or Save to keep the list.',
      'To split an amount, open "Amount → notes" and type it in whole rupees.',
      'Press Reset before you count again.',
    ],
    faq: [
      { q: 'Why is the ₹2,000 note still in the list?', a: 'It was withdrawn from circulation but remains legal tender, so some may still turn up. When you split an amount into notes it is left out unless you allow it.' },
      { q: 'Does it count ₹10 and ₹20 coins separately from notes?', a: 'Yes. Both have a row for notes and one for coins, because bank slips and cash books often list them apart.' },
      { q: 'How do I plan notes for paying several workers?', a: 'Split each person\'s wage on its own and add up the notes. Splitting only the total gives mostly ₹500 notes, and then you cannot pay each person exactly.' },
    ],
  },
  // ---------------------------------------------------------------- titles only
  'hindi-typing': { title: 'English to Hindi Typing (Devanagari)' },
  'krutidev-to-unicode': { title: 'Kruti Dev to Unicode (Mangal) Converter' },
  'unicode-to-krutidev': { title: 'Unicode (Mangal) to Kruti Dev Converter' },
  'hindi-to-roman': { title: 'Hindi to English Letters (Hinglish)' },
  'indic-script-converter': { title: 'Indian Language Script Converter' },
  'hindi-number-names': { title: 'Hindi Counting 1 to 100 in Words' },
  'hindi-alphabet-chart': { title: 'Hindi Varnamala Chart: Swar & Vyanjan' },
  'hindi-text-to-image': { title: 'Hindi Quote & Shayari Image Maker' },
  'hindi-lorem-ipsum': { title: 'Hindi Dummy Text (Lorem Ipsum)' },
  'bengali-typing': { title: 'Bangla Typing: English to Bengali' },
  'marathi-typing': { title: 'English to Marathi Typing' },
  'gujarati-typing': { title: 'English to Gujarati Typing' },
  'punjabi-typing': { title: 'English to Punjabi Typing (Gurmukhi)' },
  'tamil-typing': { title: 'English to Tamil Typing' },
  'telugu-typing': { title: 'English to Telugu Typing' },
  'kannada-typing': { title: 'English to Kannada Typing' },
  'malayalam-typing': { title: 'English to Malayalam Typing' },
  'odia-typing': { title: 'English to Odia Typing' },
  'nepali-typing': { title: 'English to Nepali Typing (Unicode)' },
  'indian-number-formatter': { title: 'Lakh & Crore Comma Formatter' },
  'photo-dpi-changer': { title: 'Convert Photo to 200 or 300 DPI' },
  'pdf-size-for-forms': { title: 'Make PDF Under 100, 300 or 500 KB' },
  'photo-with-name-date': { title: 'Photo with Name and Date for Exam Forms' },
  'join-photo-signature': { title: 'Photo and Signature Joiner in One JPG' },
  'emi-prepayment-calculator': { title: 'Loan Prepayment Calculator: Interest Saved' },
  'two-wheeler-loan-emi': { title: 'Bike & Scooter Loan EMI Calculator' },
  'exam-age-calculator': { title: 'Age Calculator for Government Exams' },
  'gold-price-calculator': { title: 'Gold Jewellery Price with Making & GST' },
  'land-area-converter-india': { title: 'Land Converter: Bigha, Katha, Acre, Gunta' },
  'electricity-bill-india': { title: 'Bijli Bill Calculator with Your Slabs' },
  'passport-seva-photo-india': { title: 'Passport Seva Photo Size: 630 × 810 px' },
  'scss-calculator': { title: 'Senior Citizen Savings Scheme Calculator' },
  'nsc-calculator': { title: 'National Savings Certificate Calculator' },
  'post-office-mis-calculator': { title: 'Post Office Monthly Income Calculator' },
  'hindu-calendar-date': { title: 'Saka & Vikram Samvat Date Converter' },
} satisfies SeoFile;
