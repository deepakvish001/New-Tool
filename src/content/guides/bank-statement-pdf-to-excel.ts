import type { Guide } from './types';

export default {
  slug: 'bank-statement-pdf-to-excel',
  updated: '2026-12-26',
  tools: ['pdf-to-excel', 'pdf-unlock'],
  text: {
    en: {
      h1: 'Bank statement PDF to Excel, with a check that no entry is missing',
      title: 'Bank Statement PDF to Excel, and How to Check It',
      description: 'Turn a bank statement PDF into Excel rows, repair joined or split columns, sort by date, and prove with one formula that every balance fits.',
      intro:
        'Drop the statement in PDF to Excel and type its password. The entries from all pages come out as one table with dates, narration, withdrawals, deposits and balance. Correct what looks wrong, press Download Excel, and then use the balance column to test that nothing was lost.',
      sections: [
        {
          h: 'Get the right PDF first',
          p: [
            'Download the statement from net banking or the bank app, or use the one the bank emails you. Such a PDF holds real text. A passbook photo or a printout that was scanned again is only a picture, and no table can be read from it.',
            'Emailed statements are usually locked. The email says how the password is formed, often from your name, birth date, customer number or mobile number. It differs from bank to bank.',
          ],
        },
        {
          h: 'Convert the statement',
          steps: [
            'Drop the PDF and enter the password. The search for tables starts by itself.',
            'Find the table with the transactions. The address block and the account summary often come out as small tables of their own. Press Leave out on those.',
            'Keep Join a table that runs over several pages ticked. The title row that is printed on each page is then taken out.',
            'Compare the first and last entry with the PDF. Tap Show all rows if the table is long.',
            'Press Download Excel. A CSV is there too, but Excel can shorten long reference numbers when it opens one.',
          ],
          tool: { slug: 'pdf-to-excel', label: 'Convert a statement to Excel' },
        },
        {
          h: 'Repair the table before you save',
          table: {
            head: ['What you see', 'What to do'],
            rows: [
              ['Narration spread over two columns', 'Tap a cell in the left one and press Join with next column'],
              ['An empty or useless column', 'Tap a cell in it and press Delete column'],
              ['A line such as "Page total" or "Brought forward"', 'Tap it and press Delete row'],
              ['The amount stands inside the narration', 'Tap the cell, cut the amount and type it in the right column'],
              ['A year of entries in several tables', 'The columns moved between pages. Save them, then copy them under each other in Excel'],
            ],
          },
        },
        {
          h: 'Prove that nothing is missing',
          p: [
            'Every balance in a statement equals the balance above it, minus the withdrawal, plus the deposit. So Excel can check each line. Suppose withdrawals are in column D, deposits in E and the balance in F, with the first entry in row 2. Type this in G3 and pull it down:',
            '=ROUND(F2-D3+E3-F3,2)',
            'Each line should show 0. Another number points to the exact entry that is missing or misread. If your bank lists the newest entry first, compare with the row below instead: =ROUND(F3-D2+E2-F2,2) in G2.',
            'For a quick look use the totals. An opening balance of ₹12,450.00 with deposits of ₹38,200.00 and withdrawals of ₹29,875.50 has to close at ₹20,774.50.',
          ],
        },
        {
          h: 'Dr, Cr and dates in the Excel file',
          list: [
            'An amount with Dr is saved as a minus number and still shows Dr. If your statement has a single amount column with Dr and Cr, you can add it up as it is, and the check becomes =ROUND(F2+D3-F3,2).',
            'Dates stay as text, exactly as printed. To sort by date, select the column, open Data and Text to Columns, press Next twice, choose Date with DMY and finish.',
            'Cheque and reference numbers stay text, so zeros at the front are kept and nothing turns into 1.2E+11.',
          ],
        },
        {
          h: 'If you share the file with an accountant',
          p: [
            'The Excel file can be edited, so send the PDF along with it. A loan officer or a tax office will look at the PDF, not at your table. If typing the password each time is a nuisance for the accountant, make an unlocked copy and send that by a safe route.',
          ],
          tool: { slug: 'pdf-unlock', label: 'Make a copy without password' },
        },
      ],
      faq: [
        { q: 'Can I import the result into Tally?', a: 'Not directly. Tally needs vouchers with ledgers. The Excel file gives you the entries in clean rows, and you or your accountant map them to ledgers in the import format of your Tally version.' },
        { q: 'I only need three months out of a yearly statement. Do I convert all of it?', a: 'No. Type the pages, for example 4-9, in the Pages box and press Find tables. The balance check then starts from the first entry on those pages.' },
        { q: 'My statement is a scan. Is there another way?', a: 'Ask the bank for an e-statement for the same dates. Reading a scan as text gives lines without columns, and one wrong digit in an amount is easy to miss.' },
        { q: 'Does it work with a credit card statement?', a: 'If the entries stand in columns, yes. Card statements often mark payments with Cr and leave purchases unmarked, so the balance formula above does not apply. Compare the total due instead.' },
      ],
    },
    hi: {
      h1: 'बैंक स्टेटमेंट PDF को Excel में कैसे बदलें, और कैसे जाँचें कि कुछ छूटा नहीं',
      title: 'बैंक स्टेटमेंट PDF को Excel में कैसे बदलें',
      description: 'बैंक स्टेटमेंट की PDF से Excel की लाइनें बनाएँ, टूटे-जुड़े कॉलम ठीक करें, तारीख से छाँटें और एक फ़ॉर्मूले से हर बैलेंस मिलाएँ।',
      intro:
        'स्टेटमेंट को “PDF से Excel बनाएँ” टूल में डालें और पासवर्ड लिखें। सारे पेजों की एंट्री एक ही टेबल में आ जाती है: तारीख, विवरण, निकासी, जमा और बैलेंस। जो गलत दिखे उसे ठीक करें, “Excel डाउनलोड करें” दबाएँ, और फिर बैलेंस वाले कॉलम से जाँच लें कि कोई एंट्री छूटी तो नहीं।',
      sections: [
        {
          h: 'पहले सही PDF लें',
          p: [
            'स्टेटमेंट नेट बैंकिंग या बैंक के ऐप से डाउनलोड करें, या वह लें जो बैंक ईमेल करता है। ऐसी PDF में असली टेक्स्ट होता है। पासबुक की फ़ोटो या दोबारा स्कैन किया प्रिंट सिर्फ़ तस्वीर है, उससे टेबल नहीं पढ़ी जा सकती।',
            'ईमेल वाली स्टेटमेंट पर अक्सर पासवर्ड होता है। वह कैसे बनता है, यह उसी ईमेल में लिखा रहता है: नाम, जन्म तारीख, कस्टमर नंबर या मोबाइल नंबर से। हर बैंक का तरीका अलग है।',
          ],
        },
        {
          h: 'स्टेटमेंट बदलें',
          steps: [
            'PDF डालें और पासवर्ड लिखें। टेबल ढूँढना अपने आप शुरू हो जाता है।',
            'लेन-देन वाली टेबल देखें। पता और खाते का सार अक्सर अलग छोटी टेबल बन जाते हैं, उन पर “छोड़ दें” दबाएँ।',
            '“कई पेज तक चलने वाली टेबल को जोड़ें” पर निशान रहने दें। हर पेज पर छपी हेडिंग तब हट जाती है।',
            'पहली और आख़िरी एंट्री PDF से मिलाएँ। टेबल लंबी हो तो “सभी लाइनें दिखाएँ” दबाएँ।',
            '“Excel डाउनलोड करें” दबाएँ। CSV भी मिलती है, पर उसे खोलते समय Excel लंबे रेफ़रेंस नंबर छोटे कर देता है।',
          ],
          tool: { slug: 'pdf-to-excel', label: 'स्टेटमेंट को Excel में बदलें' },
        },
        {
          h: 'सेव करने से पहले टेबल ठीक करें',
          table: {
            head: ['क्या दिख रहा है', 'क्या करें'],
            rows: [
              ['विवरण दो कॉलम में बँट गया', 'बाएँ वाले खाने पर टैप करके “अगले कॉलम से जोड़ें” दबाएँ'],
              ['खाली या बेकार कॉलम', 'उसके खाने पर टैप करके “कॉलम हटाएँ” दबाएँ'],
              ['“Page total” या “Brought forward” वाली लाइन', 'उस पर टैप करके “लाइन हटाएँ” दबाएँ'],
              ['रकम विवरण के अंदर चली गई', 'खाने पर टैप करें, रकम वहाँ से हटाकर सही कॉलम में लिखें'],
              ['साल भर की एंट्री कई टेबल में आई', 'पेजों के बीच कॉलम खिसक गए। सेव करके Excel में एक के नीचे एक रख दें'],
            ],
          },
        },
        {
          h: 'पक्का करें कि कुछ छूटा नहीं',
          p: [
            'स्टेटमेंट में हर बैलेंस = ऊपर का बैलेंस, उसमें से निकासी घटाकर और जमा जोड़कर। इसलिए Excel हर लाइन ख़ुद जाँच सकता है। मान लें निकासी D में, जमा E में, बैलेंस F में है और पहली एंट्री लाइन 2 में। G3 में यह लिखें और नीचे तक खींच दें:',
            '=ROUND(F2-D3+E3-F3,2)',
            'हर लाइन में 0 आना चाहिए। कोई और संख्या दिखे तो ठीक वहीं एंट्री छूटी है या गलत पढ़ी गई है। बैंक सबसे नई एंट्री ऊपर रखता हो तो नीचे वाली लाइन से मिलाएँ: G2 में =ROUND(F3-D2+E2-F2,2)।',
            'जल्दी में कुल जोड़ देख लें। शुरू में ₹12,450.00 हों, ₹38,200.00 जमा हुए और ₹29,875.50 निकले, तो आख़िर में ₹20,774.50 ही होने चाहिए।',
          ],
        },
        {
          h: 'Excel में Dr, Cr और तारीख',
          list: [
            'Dr वाली रकम माइनस संख्या बनकर सेव होती है और उस पर Dr लिखा रहता है। स्टेटमेंट में रकम का एक ही कॉलम हो, Dr और Cr के साथ, तो उसका सीधा जोड़ लगा सकते हैं। जाँच तब =ROUND(F2+D3-F3,2) से होगी।',
            'तारीख टेक्स्ट की तरह वैसी ही रहती है जैसी छपी है। तारीख से छाँटना हो तो कॉलम चुनें, Data में Text to Columns खोलें, दो बार Next दबाएँ, Date में DMY चुनें और Finish करें।',
            'चेक और रेफ़रेंस नंबर टेक्स्ट ही रहते हैं, इसलिए आगे के शून्य बचे रहते हैं और नंबर 1.2E+11 जैसा नहीं बनता।',
          ],
        },
        {
          h: 'अकाउंटेंट को भेजना हो तो',
          p: [
            'Excel फ़ाइल कोई भी बदल सकता है, इसलिए साथ में PDF भी दें। लोन या टैक्स वाला दफ़्तर आपकी टेबल नहीं, बैंक की PDF देखेगा। अकाउंटेंट को हर बार पासवर्ड डालना पड़ रहा हो तो बिना पासवर्ड की कॉपी बनाकर भरोसेमंद तरीके से भेजें।',
          ],
          tool: { slug: 'pdf-unlock', label: 'बिना पासवर्ड की कॉपी बनाएँ' },
        },
      ],
      faq: [
        { q: 'क्या इसे सीधे Tally में डाल सकते हैं?', a: 'सीधे नहीं। Tally को लेजर के साथ वाउचर चाहिए। इस फ़ाइल से एंट्री साफ़ लाइनों में मिल जाती हैं, फिर आप या अकाउंटेंट उन्हें अपने Tally वर्ज़न के इंपोर्ट फ़ॉर्मैट में लेजर के साथ जमाते हैं।' },
        { q: 'साल भर की स्टेटमेंट में से तीन महीने ही चाहिए। क्या पूरी बदलनी होगी?', a: 'नहीं। “कौन से पेज” में जैसे 4-9 लिखें और “टेबल ढूँढें” दबाएँ। बैलेंस की जाँच फिर उन्हीं पेजों की पहली एंट्री से शुरू होगी।' },
        { q: 'मेरी स्टेटमेंट स्कैन है। कोई और रास्ता?', a: 'बैंक से उन्हीं तारीखों की ई-स्टेटमेंट माँग लें। स्कैन को टेक्स्ट में पढ़वाने पर कॉलम नहीं बनते, सिर्फ़ लाइनें आती हैं, और रकम का एक गलत अंक नज़र से छूट सकता है।' },
        { q: 'क्या क्रेडिट कार्ड का स्टेटमेंट भी चलेगा?', a: 'एंट्री कॉलम में हों तो हाँ। कार्ड के स्टेटमेंट में अक्सर पेमेंट पर Cr होता है और खरीद पर कुछ नहीं, इसलिए ऊपर वाला फ़ॉर्मूला वहाँ नहीं लगेगा। उसकी जगह कुल बकाया मिला लें।' },
      ],
    },
  },
} satisfies Guide;
