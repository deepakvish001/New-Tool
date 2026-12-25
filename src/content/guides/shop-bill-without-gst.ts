import type { Guide } from './types';

export default {
  slug: 'shop-bill-without-gst',
  updated: '2026-12-25',
  tools: ['shop-kit', 'upi-qr-generator', 'bill-generator', 'gst-invoice-generator'],
  text: {
    en: {
      h1: 'How to make a shop bill without GST, and keep an udhaar khata',
      title: 'Shop Bill Without GST, With Udhaar Khata',
      description: 'Make a plain bill for a small shop that is not registered for GST, print it or send it on WhatsApp, and note udhaar in a khata as you bill.',
      intro:
        'In Shop Kit, open Shop and keep GST registration on Not registered. Your bills are then headed BILL, show only the price and charge no GST. If the customer pays later, choose Udhaar as the payment and the amount goes on their khata.',
      sections: [
        {
          h: 'What the bill looks like for each kind of shop',
          p: ['You choose the type once. The kit then decides the heading and whether GST is added.'],
          table: {
            head: ['GST registration', 'Heading on the bill', 'GST'],
            rows: [
              ['Not registered', 'BILL', 'Not charged'],
              ['Composition', 'BILL OF SUPPLY', 'Not charged'],
              ['Regular, with a correct GSTIN', 'TAX INVOICE when all items are taxed', 'Added and split into CGST and SGST'],
            ],
          },
        },
        {
          h: 'Set up the shop once',
          steps: [
            'Open Shop Kit. To look around first, press Try a sample shop and clear it later.',
            'Under Shop type the shop name, address and phone number.',
            'Add your UPI ID if you want a payment QR on bills. Scan it once yourself and check the name that appears.',
            'Leave GST registration on Not registered.',
            'Under Items add what you sell with its price. A CSV price list can be imported in one go. You can also skip this and type items straight on the bill.',
          ],
          tool: { slug: 'shop-kit', label: 'Open Shop Kit' },
        },
        {
          h: 'Make a bill: a worked example',
          p: ['Ramesh buys 2 kg sugar at ₹45, one packet of tea at ₹120 and 3 soaps at ₹35. That is 90 + 120 + 105 = ₹315. He pays ₹200 now.'],
          steps: [
            'Under Bill tap the items, or type the name with the price, like sugar 45, and press Enter. Then set the quantity.',
            'For full payment choose Cash, UPI or Card. Here choose Udhaar and type Ramesh as the customer.',
            'Enter 200 in Paid now. The screen shows that ₹115 goes on his khata.',
            'Press Save bill.',
            'Print on a 58 mm or 80 mm roll, save an A4 PDF, or press WhatsApp. WhatsApp opens with the bill as a text message, and you press send.',
          ],
        },
        {
          h: 'Keep the udhaar khata',
          list: [
            'Udhaar from a bill reaches the khata by itself. You do not write it twice.',
            'For old balances from your notebook, add the customer under Udhaar and use You gave udhaar with the amount, date and a note.',
            'When money comes in, open the customer and use You got payment. The running balance is shown beside each entry.',
            'Reminder writes a polite message with the balance in Hinglish, Hindi or English. For Ramesh the English one says: Your balance at Anand Store is ₹115. Please pay when it is convenient.',
            'Statement PDF gives the customer the full list if there is a doubt.',
          ],
        },
        {
          h: 'Things to watch',
          list: [
            'Do not write GST on a bill if you have no GSTIN. The kit adds GST only when you choose Regular and enter a GSTIN with a correct format and check digit.',
            'The kit does not tell you whether your shop needs to register. Ask an accountant about that.',
            'The page cannot see your bank. Before you save a UPI bill, look at your UPI app or listen for the soundbox.',
            'A saved bill cannot be deleted, only cancelled. Its number stays in the series and its amounts stop counting. Cancel it and bill again opens the same items on a new bill.',
            'Your records live only in this browser. Clearing browser data deletes them. Save the backup under Files every week and keep a copy somewhere else.',
          ],
        },
        {
          h: 'Only need a QR for the counter?',
          p: ['If you do not want a billing system, make a UPI QR and print the card. Leave the amount empty so that customers type it. Before you put the card out, scan it with another phone, pay a small amount and see that it reaches you.'],
          tool: { slug: 'upi-qr-generator', label: 'Make a UPI QR card' },
        },
      ],
      faq: [
        { q: 'Do bill numbers start again every year?', a: 'Yes. The number runs in order and starts again at 1 every April. Moving from a paper bill book? Set your own next number under Shop.' },
        { q: 'Can I move the khata to a new phone?', a: 'Yes. Save the full backup under Files on the old phone, open Shop Kit on the new one and choose Restore a backup.' },
        { q: 'I register for GST later. What changes?', a: 'Choose Regular and enter the GSTIN. New bills follow that setting. Bills you already saved keep the details they were made with. For a sale to another state use the GST Invoice Generator, because Shop Kit always splits GST into CGST and SGST.' },
        { q: 'I need just one bill, with no records. What should I use?', a: 'The Bill Generator. Fill in the items and download one PDF.' },
      ],
    },
    hi: {
      h1: 'बिना GST का दुकान का बिल कैसे बनाएँ, और उधार खाता कैसे रखें',
      title: 'बिना GST का बिल कैसे बनाएँ, उधार खाते के साथ',
      description: 'GST में रजिस्टर्ड नहीं हैं? छोटी दुकान के लिए सादा बिल बनाएँ, प्रिंट करें या WhatsApp पर भेजें, और उधार उसी समय खाते में लिखें।',
      intro:
        'शॉप किट में “दुकान” खोलें और GST रजिस्ट्रेशन में “रजिस्टर्ड नहीं” रहने दें। अब आपका बिल सादा “बिल” होगा, जिसमें सिर्फ़ दाम आएगा और GST नहीं लगेगा। ग्राहक बाद में पैसे देगा तो पेमेंट में “उधार” चुनें, रकम अपने-आप उसके खाते में लिख जाएगी।',
      sections: [
        {
          h: 'किस दुकान का बिल कैसा बनता है',
          p: ['यह आपको एक ही बार चुनना है। बिल का नाम और GST लगेगा या नहीं, किट इसी से तय करती है।'],
          table: {
            head: ['GST रजिस्ट्रेशन', 'बिल के ऊपर क्या लिखा आता है', 'GST'],
            rows: [
              ['रजिस्टर्ड नहीं', 'BILL (बिल)', 'नहीं लगता'],
              ['कंपोज़िशन', 'BILL OF SUPPLY', 'नहीं लगता'],
              ['रेगुलर, सही GSTIN के साथ', 'TAX INVOICE, जब हर आइटम पर टैक्स हो', 'जुड़ता है और CGST और SGST में बँटता है'],
            ],
          },
        },
        {
          h: 'एक बार दुकान की जानकारी भरें',
          steps: [
            'शॉप किट खोलें। पहले घूमकर देखना हो तो “नमूना दुकान देखें” दबाएँ, बाद में साफ़ कर दें।',
            '“दुकान” में नाम, पता और फ़ोन नंबर लिखें।',
            'बिल पर पेमेंट का QR चाहिए तो UPI ID भरें। एक बार खुद स्कैन करके देख लें कि नाम सही आ रहा है।',
            'GST रजिस्ट्रेशन “रजिस्टर्ड नहीं” पर रहने दें।',
            '“आइटम” में सामान और दाम जोड़ें। रेट लिस्ट CSV में हो तो एक साथ आ जाएगी। चाहें तो यह छोड़ दें और नाम-दाम सीधे बिल पर लिखें।',
          ],
          tool: { slug: 'shop-kit', label: 'शॉप किट खोलें' },
        },
        {
          h: 'उदाहरण से समझें: रमेश का बिल',
          p: ['रमेश ने ₹45 के भाव से 2 किलो चीनी, ₹120 की चाय पत्ती और ₹35 वाले 3 साबुन लिए। हुआ 90 + 120 + 105 = ₹315। अभी वे ₹200 दे रहे हैं।'],
          steps: [
            '“बिल” में आइटम पर टैप करें, या नाम के साथ दाम लिखें, जैसे चीनी 45, और Enter दबाएँ। फिर मात्रा भर दें।',
            'पूरे पैसे मिल रहे हों तो नकद, UPI या कार्ड चुनें। यहाँ “उधार” चुनें और ग्राहक का नाम रमेश लिखें।',
            '“अभी दिए” में 200 भरें। स्क्रीन पर दिखेगा कि ₹115 उनके खाते में जाएँगे।',
            '“बिल सेव करें” दबाएँ।',
            '58 mm या 80 mm रोल पर प्रिंट करें, A4 PDF लें, या WhatsApp दबाएँ। WhatsApp में बिल मैसेज की तरह लिखा हुआ खुलता है, भेजना आपको होता है।',
          ],
        },
        {
          h: 'उधार खाता कैसे चलाएँ',
          list: [
            'बिल वाला उधार खाते में अपने-आप आ जाता है, दो बार लिखना नहीं पड़ता।',
            'पुरानी कॉपी का बकाया चढ़ाना हो तो “उधार” में ग्राहक जोड़ें और “आपने उधार दिया” में रकम, तारीख और नोट लिखें।',
            'पैसे आएँ तो ग्राहक खोलकर “आपको पेमेंट मिला” में भरें। हर एंट्री के साथ बचा हुआ बकाया दिखता है।',
            '“याद दिलाएँ” से हिंग्लिश, हिंदी या अंग्रेज़ी में शालीन मैसेज बन जाता है। रमेश के लिए हिंदी वाला मैसेज कहेगा: आनंद स्टोर पर आपका ₹115 बाकी है। कृपया सुविधा से भुगतान कर दें।',
            'हिसाब पर बात उठे तो “खाते की PDF” निकालकर पूरी लिस्ट दिखा दें।',
          ],
        },
        {
          h: 'इन बातों का ध्यान रखें',
          list: [
            'GSTIN नहीं है तो बिल पर GST न जोड़ें। किट GST तभी जोड़ती है जब आप “रेगुलर” चुनें और GSTIN का फ़ॉर्मैट और चेक डिजिट सही हो।',
            'आपकी दुकान को रजिस्ट्रेशन लेना चाहिए या नहीं, यह किट नहीं बताती। इसके लिए अकाउंटेंट से पूछें।',
            'यह पेज आपका बैंक नहीं देख सकता। UPI वाला बिल सेव करने से पहले अपने UPI ऐप या साउंडबॉक्स से पक्का कर लें।',
            'सेव किया बिल डिलीट नहीं होता, रद्द होता है। उसका नंबर बना रहता है और रकम गिनती से हट जाती है। “रद्द करके नया बिल बनाएँ” से वही आइटम नए बिल में खुल जाते हैं।',
            'सारा हिसाब इसी ब्राउज़र में रहता है। ब्राउज़र का डेटा साफ़ किया तो हिसाब भी गया। हर हफ़्ते “फ़ाइलें” से बैकअप लें और उसकी एक कॉपी कहीं और रखें।',
          ],
        },
        {
          h: 'सिर्फ़ काउंटर के लिए QR चाहिए?',
          p: ['बिल नहीं बनाना है तो UPI QR बनाकर उसका कार्ड प्रिंट कर लें। रकम खाली छोड़ें, ग्राहक खुद भर देगा। कार्ड लगाने से पहले किसी दूसरे फ़ोन से स्कैन करके छोटी रकम भेजें और देख लें कि पैसे आप तक पहुँचे।'],
          tool: { slug: 'upi-qr-generator', label: 'UPI QR कार्ड बनाएँ' },
        },
      ],
      faq: [
        { q: 'क्या बिल नंबर हर साल नए सिरे से शुरू होते हैं?', a: 'हाँ, नंबर क्रम से चलते हैं और हर अप्रैल में 1 से शुरू होते हैं। कागज़ वाली बिल बुक से आ रहे हैं तो “दुकान” में अगला नंबर अपने हिसाब से रख सकते हैं।' },
        { q: 'नया फ़ोन लिया तो खाता कैसे ले जाऊँ?', a: 'पुराने फ़ोन में “फ़ाइलें” से पूरा बैकअप सेव करें। नए फ़ोन में शॉप किट खोलकर “बैकअप से वापस लाएँ” चुनें।' },
        { q: 'बाद में GST नंबर मिल गया तो?', a: '“रेगुलर” चुनकर GSTIN भर दें। आगे के बिल उसी हिसाब से बनेंगे और पुराने बिल जैसे बने थे वैसे ही रहेंगे। दूसरे राज्य की बिक्री के लिए “GST बिल (इनवॉइस) जनरेटर” लें, क्योंकि शॉप किट GST को हमेशा CGST और SGST में बाँटती है।' },
        { q: 'बस एक बिल चाहिए, हिसाब नहीं रखना। तब?', a: 'Bill Generator टूल में आइटम भरें और एक PDF डाउनलोड कर लें।' },
      ],
    },
  },
} satisfies Guide;
