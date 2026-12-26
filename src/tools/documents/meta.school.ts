import { defineTools } from '../define';

export default defineTools('documents', [
  {
    slug: 'student-id-card-maker', isNew: true, featured: true, also: ['education', 'business'], accepts: ['csv', 'xlsx'],
    name: 'Student ID Card Maker', icon: 'id-card-lanyard',
    title: 'ID Card Maker for School and Staff, Free PDF',
    description: 'Make school and staff ID cards in bulk from an Excel list with photo and barcode, and print ten on an A4 sheet, front and back.',
    keywords: [
      'id card maker', 'student id card', 'school id card maker', 'id card for school', 'id card format', 'identity card', 'staff id card', 'employee id card maker', 'coaching id card', 'teacher id card', 'bulk id card', 'id card from excel', 'id card with barcode', 'id card with qr code', 'id card print a4', 'id card size 85.6 x 54 mm', 'pvc id card', 'college id card',
      'id card kaise banaye', 'school ka id card', 'pehchan patra', 'i card banana', 'icard maker', 'school icard',
      'आईडी कार्ड', 'आईडी कार्ड बनाना', 'पहचान पत्र', 'स्कूल आईडी कार्ड', 'छात्र पहचान पत्र', 'आई कार्ड',
    ],
    steps: [
      'Enter your school and paste the list of students from Excel, or add them one by one.',
      'Choose all photos at once. They are matched by file name.',
      'Pick a look, a colour and what is printed on the card.',
      'Download the PDF and print it at 100 percent, on one side or both.',
    ],
    about: 'Each card is 85.6 x 54 mm, the size of a bank card, so it fits the usual pouches and holders. Ten cards go on one A4 sheet with cut marks, lying or upright, and the back sides are placed in mirror order so that every back lies behind its own front. The barcode is Code 128 and, like the QR code, it holds only the admission, employee or roll number, no name and no phone. Photos are matched by admission number, roll number or name and are reduced to 800 pixels, which is sharp at this size. The list is shared with the report card, fee receipt and attendance tools and stays in your browser. The tool makes files to print; it does not order plastic cards and has no signature or chip that proves a card is real.',
    faq: [
      { q: 'What size is a school ID card?', a: 'Most cards are 85.6 x 54 mm, the size of an ATM card, also called CR80. Print the sheet at 100 percent or "Actual size"; with "Fit to page" the cards come out a little smaller.' },
      { q: 'How do I make ID cards for a whole class at once?', a: 'Copy the list from Excel and paste it, or open the CSV or Excel file. Then choose all photos together. A photo named 2026-101.jpg goes to admission number 2026-101, and 7.jpg to roll number 7.' },
      { q: 'How do I print the front and the back?', a: 'Choose printing on both sides in the print window. Use "Flip on long edge" for lying cards and "Flip on short edge" for upright ones. If your printer is a little off, move the back by half millimetres. Without such a printer, choose the pair to fold.' },
      { q: 'Can I print on plastic PVC cards?', a: 'Yes, with a card printer. Choose one card on each page and print the PDF. An ordinary inkjet printer needs special cards that take ink, so ask your print shop which file they want.' },
      { q: 'Are the photos of the children uploaded?', a: 'No. The list and the photos stay in this browser on your device. Save a backup file now and then, and press "Clear" on a shared computer.' },
    ],
  },
  {
    slug: 'report-card-maker', isNew: true, featured: true, also: ['education'], accepts: ['csv', 'xlsx'],
    name: 'Report Card Maker', icon: 'file-badge',
    title: 'Report Card and Marksheet Maker for Schools',
    description: 'Make report cards for a whole class from an Excel mark table with totals, percent, grades, rank, attendance and remarks, as a PDF to print.',
    keywords: [
      'report card maker', 'marksheet maker', 'report card format', 'marksheet format', 'school marksheet', 'result maker', 'progress card', 'progress report card', 'report card in hindi', 'marksheet generator', 'class result sheet', 'rank list maker', 'report card excel', 'half yearly result', 'annual result', 'unit test marks', 'cbse report card format', 'coaching test result', 'grace marks', 'grade calculator school',
      'report card kaise banaye', 'marksheet kaise banaye', 'result kaise banaye', 'pragati patra', 'anksuchi', 'parikshafal', 'school ka result',
      'रिपोर्ट कार्ड', 'मार्कशीट बनाना', 'अंकसूची', 'प्रगति पत्र', 'परीक्षाफल', 'रिजल्ट कैसे बनाएं', 'वार्षिक परीक्षाफल',
    ],
    steps: [
      'Enter your school and paste the list of students, or start with a mark table.',
      'Set the exams, subjects and highest marks.',
      'Enter the marks by student or by subject, or open the filled Excel table.',
      'Check pass marks and grades, choose a look and download the PDF for one student or the class.',
    ],
    about: 'The tool adds up the marks of each subject and exam, works out percent = marks x 100 / highest marks, and shows grade, result and rank. Up to 10 exams or parts and 25 subjects fit, for example unit test, half-yearly and yearly, or theory and practical. The grade table starts with 8 grades from A1 (91 to 100) to E (32 and below), and every limit can be changed. Pass marks start at 33 percent, and grace marks are given only where they are enough to pass a subject. Students with the same percent get the same rank. All marks are added as they are; the tool does not give exams a different weight. It is for a school\'s or coaching class\'s own exams and can not replace the marksheet of a board.',
    faq: [
      { q: 'How is the percentage on a report card worked out?', a: 'Add the marks of all subjects, multiply by 100 and divide by the total of the highest marks. For example 432 of 600 is 72 percent. A subject marked as not counted, and exams without any marks yet, are left out.' },
      { q: 'What is the 8-point grading scale?', a: 'It is A1 for 91 to 100, A2 for 81 to 90, B1 for 71 to 80, B2 for 61 to 70, C1 for 51 to 60, C2 for 41 to 50, D for 33 to 40 and E for 32 and below. Many CBSE schools use it for their own exams. Marksheets of the board give grades in another way, so do not copy them with this table.' },
      { q: 'Can I make the result of a whole class from Excel?', a: 'Yes. Paste a table with a column for the name or roll number and one for each subject. AB means absent and counts as 0, EX means exempt and is left out. You can also download an empty table of your class, fill it and open it again.' },
      { q: 'What happens when two students have the same marks?', a: 'Both get the same rank. You choose whether the next student gets rank 3 or rank 2. By default only students who passed get a rank.' },
      { q: 'Is this a valid board marksheet?', a: 'No. It is a report card that a school or coaching class gives for its own exams. A line at the foot of the page says so. Only the board can issue a board marksheet.' },
    ],
  },
  {
    slug: 'fees-receipt-maker', isNew: true, featured: true, also: ['business', 'education'],
    name: 'School Fees Receipt Maker', icon: 'badge-indian-rupee',
    title: 'Fees Receipt Maker for Schools and Coaching',
    description: 'Make numbered fee receipts for a school or coaching class with a parent and a school copy, and see day totals and who still owes fees.',
    keywords: [
      'fees receipt', 'fee receipt maker', 'school fees receipt', 'fee receipt format', 'coaching fee receipt', 'tuition fee receipt', 'fee receipt generator', 'fee receipt pdf', 'fees slip', 'fee register', 'fees collection', 'fee due list', 'pending fees', 'late fee', 'receipt book', 'hostel fee receipt', 'transport fee receipt', 'fee receipt excel', 'school fee software free',
      'fees ki rasid', 'fees receipt kaise banaye', 'fees rasid', 'school fees ki parchi', 'coaching fees rasid', 'fees ka hisab', 'bakaya fees',
      'फीस रसीद', 'फीस की रसीद', 'स्कूल फीस रसीद', 'शुल्क रसीद', 'फीस रसीद कैसे बनाएं', 'ट्यूशन फीस', 'बकाया फीस',
    ],
    steps: [
      'Enter your school and choose a student, or type the name.',
      'Tap the months and enter the fees, late fee, discount and what was paid.',
      'Save the receipt. It gets the next number and goes into the list.',
      'Print it with a parent and a school copy, download the PDF or send a message on WhatsApp.',
    ],
    about: 'Every saved receipt gets the next number, for example 2026-27/0001, and counting starts again when you change the text before the number. To pay = fees + late fee - discount + earlier due, and what is left after the payment is carried to the next receipt of the same student. The amount paid is also written in words, with lakh and crore. Two receipts of 210 x 148.5 mm fit on one A4 sheet with a line to cut, and there is a slip of 80 mm width for small printers. The list shows today, this month and each way of payment, who still owes and who has no receipt for a month. A receipt can be cancelled but not changed, so the numbers stay complete. All data stays in this browser on one device, so two people can not work on the same list, and the tool does not take payments.',
    faq: [
      { q: 'What should be on a school fee receipt?', a: 'The name of the school, a receipt number, the date, the name and class of the student, the months, each fee with its amount, the total, the amount paid, how it was paid and a signature. This tool has a place for each of them and adds the balance and the amount in words.' },
      { q: 'Does a fee receipt need a revenue stamp?', a: 'The Indian Stamp Act asks for a revenue stamp of 1 rupee on a receipt for more than 5,000 rupees. Ask your accountant how your school handles it. The tool can leave a marked place for the stamp.' },
      { q: 'How do I see who has not paid?', a: 'Open "Who still owes" for the balance on the receipts, and "Month not paid" for students without any receipt for a month. The second list needs your list of students. Both can be saved for Excel.' },
      { q: 'Can I change or delete a receipt?', a: 'No, but you can cancel it. The number stays in the list marked as cancelled and its money is not counted. Then make a new receipt. This keeps the numbers without gaps, which is what a check of the accounts looks for.' },
      { q: 'Where are my receipts saved?', a: 'In this browser on this device, and nowhere else. They are lost if the browser data is cleared, so save a backup file often. You can also save the list for Excel.' },
    ],
  },
  {
    slug: 'attendance-register', isNew: true, featured: true, also: ['education'],
    name: 'Attendance Register', icon: 'calendar-check',
    title: 'Attendance Register for School, Print and Excel',
    description: 'Mark attendance of a class with one tap on your phone, see the percent of each student, and print the monthly register or save it for Excel.',
    keywords: [
      'attendance register', 'attendance sheet', 'student attendance', 'school attendance register', 'class attendance', 'monthly attendance sheet', 'attendance register pdf', 'attendance sheet excel', 'attendance register format', 'blank attendance register', 'attendance register print', 'attendance percentage', '75 percent attendance', 'coaching attendance', 'teacher attendance app', 'staff attendance register',
      'hajiri register', 'haziri register', 'attendance kaise banaye', 'upasthiti register', 'upasthiti panjika', 'school hajiri', 'hajri sheet',
      'हाजिरी रजिस्टर', 'उपस्थिति पंजिका', 'उपस्थिति रजिस्टर', 'अटेंडेंस शीट', 'छात्र उपस्थिति', 'हाज़िरी शीट',
    ],
    steps: [
      'Paste the list of students, or add them one by one.',
      'Tap "Mark the rest present" and then only those who are absent, on leave or there for half a day.',
      'Mark holidays. Sundays are off by themselves.',
      'See the percent of each student, print the register or save the month for Excel.',
    ],
    about: 'Each day has P for present, A for absent, L for leave and a half day that counts as 0.5. Percent = (present + half of the half days) x 100 / days counted, where Sundays, holidays and days without a mark are left out. You choose if leave counts as a day missed, which weekdays are off and below which percent a student is marked in red, 75 at first. The totals add up the session from April to March. The register prints on A4 landscape with 25 to 40 lines on a page, filled or empty, so a class of 60 takes two pages. The totals can be taken over into the report card tool. It is a list kept by the teacher on one device; it does not send messages to parents and does not fill a government portal.',
    faq: [
      { q: 'How is the attendance percentage worked out?', a: 'Divide the days present by the days counted and multiply by 100. A student who came on 66 of 88 school days has 75 percent. A half day counts as 0.5 here.' },
      { q: 'How many days of attendance are 75 percent?', a: 'For 200 school days it is 150 days, for 220 days it is 165. CBSE asks for 75 percent for the board exams of class 10 and 12. For a single student, our Attendance Calculator shows how many days can still be missed.' },
      { q: 'Can I print an empty attendance register?', a: 'Yes. Choose "Empty, to fill by hand" under "Print and Excel". The names, dates, Sundays and holidays are printed and the squares stay free. You can add empty lines for new students.' },
      { q: 'What happens to the register when students move to a new class?', a: 'The old months stay with the old class. Use "Change class" in the list of students, choose the new class and start a new month there. The register of the old class stays in the list of classes, marked as old. A student who only changes the section keeps the days of the whole session in the totals.' },
      { q: 'Does it work on a phone without internet?', a: 'Once the page is open it needs no connection, because everything is worked out and kept in your browser. Do not close the page before you have marked the class if the connection is weak, and save a backup file often.' },
    ],
  },
]);
