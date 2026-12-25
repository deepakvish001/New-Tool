import type { Guide } from './types';

export default {
  slug: 'rent-agreement-11-months',
  updated: '2026-12-26',
  tools: ['rent-agreement-maker', 'rent-receipt-generator', 'aadhaar-masker'],
  text: {
    en: {
      h1: 'Rent agreement for 11 months: what goes in, and what stamp and registration mean',
      title: 'Rent Agreement for 11 Months: What to Put In It',
      description: 'The terms an 11-month rent agreement needs, why it is 11 months, what Maharashtra and UP ask for, and how to draft and print it on stamp paper.',
      intro:
        'An 11-month rent agreement names both parties and the property and settles rent, deposit, dates, notice, bills and repairs. Both sign it with witnesses, on the stamp value your state asks for. Rent Agreement Maker writes such a draft from your answers. This page is general information, so have the final paper checked by a lawyer or notary.',
      sections: [
        {
          h: 'Why 11 months',
          p: [
            'Section 17 of the Registration Act, 1908 makes registration compulsory for a lease from year to year, for a term of more than one year, or with a yearly rent. Eleven months stays below that, which saves the visit to the Sub-Registrar in many states. It does not save the stamp duty.',
            'State law can ask for more:',
          ],
          list: [
            'Maharashtra: section 55 of the Maharashtra Rent Control Act, 1999 wants tenancy and leave and licence agreements in writing and registered, whatever the length. The duty lies on the landlord.',
            'Uttar Pradesh, in towns: under the tenancy Act of 2021 the agreement must be written, and both parties inform the Rent Authority within two months. For homes let for less than 12 months this information is not needed. The deposit may be at most two months\' rent for a home and six for other premises.',
            'Elsewhere: ask at the Sub-Registrar office, or look at the registration site of your state.',
          ],
        },
        {
          h: 'What the agreement has to settle',
          table: {
            head: ['Term', 'Decide this', 'Often forgotten'],
            rows: [
              ['Parties', 'Full names, father or husband, home address', 'Only the last 4 characters of an ID, never the full number'],
              ['Property', 'Flat number, floor, address with PIN code', 'Parking, terrace, store room'],
              ['Period', 'First and last day', '1 January 2027 plus 11 months ends on 30 November 2027'],
              ['Rent', 'Amount in figures and words, due day, how it is paid', 'What happens on renewal, such as 5% more'],
              ['Deposit', 'Amount, and in how many days it comes back', 'What may be deducted'],
              ['Bills', 'Who pays electricity, water, maintenance, property tax', 'Meter reading on the first day'],
              ['Repairs', 'Bulbs and taps, against walls, wiring and pipes', 'Written consent for drilling or painting'],
              ['Notice and lock-in', 'Usually one month; a lock-in only if both want it', 'Whether the notice must be written'],
              ['Fittings', 'Fans, lights, geyser, keys, with their condition', 'Photos on the day of moving in'],
            ],
          },
        },
        {
          h: 'Write the draft',
          steps: [
            'Choose English or Hindi and fill in Landlord, Tenant and Property. For a shop choose Shop and name the business, which then becomes the only permitted use.',
            'Under Rent and deposit type the figures. The words are written for you, for example Rs 14,000 (Rupees Fourteen Thousand Only).',
            'Under Period and notice leave Months on 11. Lock-in 0 leaves that term out.',
            'Under Who pays and further terms set each bill to Tenant, Landlord or Included in the rent. Add your own terms one per line, such as Pets: No pets without written consent.',
            'Add the List of fittings and the two Witnesses.',
            'Read Text of the terms from top to bottom. Change what does not suit you there, or in the Word file.',
          ],
          tool: { slug: 'rent-agreement-maker', label: 'Draft a rent agreement' },
        },
        {
          h: 'Stamp paper, signing and copies',
          steps: [
            'Find out the stamp duty of your state for this rent, deposit and period, and buy the stamp paper or e-stamp in the names of the parties.',
            'Measure the printed part at the top of that paper. Set Free space on top of page 1 to 6, 10, 13 or 16 cm and print at 100%.',
            'Both sign on every page and at the end. Two witnesses sign with name and address.',
            'Make two signed originals, one for each side.',
            'Hand over the keys, note the meter and take dated photos of each room together.',
          ],
          p: ['A notary stamp shows who signed before the notary. It is not a registration and does not replace one where the law asks for it.'],
        },
        {
          h: 'After moving in',
          list: [
            'Police verification of the tenant is ordered in many cities, and some of them fine a landlord who skips it. The agreement can hold a line that the tenant gives the papers. Give a masked copy of Aadhaar where that is accepted.',
            'Take a receipt for every payment, also for UPI. For a house rent allowance claim the employer asks for receipts.',
            'Before the last day decide on renewal. The draft asks for a new written agreement if the tenant stays longer.',
          ],
          tool: { slug: 'rent-receipt-generator', label: 'Make rent receipts' },
        },
      ],
      faq: [
        { q: 'Is an agreement on plain paper worthless?', a: 'It can still show what both agreed, but a paper without the required stamp is generally not taken as evidence in court until the missing duty and a penalty are paid. The stamp costs little against a lost deposit.' },
        { q: 'Can we renew for 11 months again and again?', a: 'People do. Make a new paper with new dates and stamp each time. If the papers together promise a longer stay, for example with a fixed right to renew, ask a lawyer whether it has to be registered.' },
        { q: 'Can the landlord raise the rent within the 11 months?', a: 'Only if the agreement says so or the tenant agrees. The draft raises the rent on renewal, by the percentage you enter. Type 0 to leave that term out.' },
        { q: 'Who keeps the original?', a: 'With two signed originals there is no quarrel. With one, the landlord usually keeps it, and the tenant should have a clear copy with all signatures and the stamp visible.' },
      ],
    },
    hi: {
      h1: '11 महीने का रेंट एग्रीमेंट: क्या-क्या लिखें, स्टांप और रजिस्ट्रेशन क्या है',
      title: '11 महीने का रेंट एग्रीमेंट कैसे बनाएँ, क्या लिखें',
      description: '11 महीने के किरायानामे में कौन सी शर्तें हों, 11 महीने ही क्यों, महाराष्ट्र और UP के नियम, और स्टांप पेपर पर उसे कैसे छापें।',
      intro:
        '11 महीने के किरायानामे में दोनों पक्षों के नाम और मकान का पता होता है, और किराया, जमा राशि, तारीखें, नोटिस, बिल और मरम्मत तय होती है। राज्य के हिसाब से स्टांप लगता है और गवाहों के सामने दोनों साइन करते हैं। “किरायानामा बनाएँ” टूल आपके जवाबों से ऐसा ड्राफ़्ट लिख देता है। यहाँ सिर्फ़ सामान्य जानकारी है, आख़िरी काग़ज़ वकील या नोटरी को दिखा लें।',
      sections: [
        {
          h: '11 महीने ही क्यों',
          p: [
            'रजिस्ट्रेशन अधिनियम, 1908 की धारा 17 के हिसाब से साल-दर-साल चलने वाले, एक साल से लंबे या सालाना किराए वाले पट्टे का रजिस्ट्रेशन ज़रूरी है। 11 महीने इससे कम हैं, इसलिए कई राज्यों में सब-रजिस्ट्रार के यहाँ नहीं जाना पड़ता। स्टांप ड्यूटी फिर भी लगती है।',
            'राज्य का कानून इससे ज़्यादा माँग सकता है:',
          ],
          list: [
            'महाराष्ट्र: महाराष्ट्र किराया नियंत्रण अधिनियम, 1999 की धारा 55 में किराएदारी और लीव एंड लाइसेंस, दोनों का लिखित और रजिस्टर्ड होना ज़रूरी है, अवधि चाहे कितनी भी हो। ज़िम्मेदारी मकान मालिक की है।',
            'उत्तर प्रदेश के शहर: 2021 के किरायेदारी कानून में करार लिखित होना चाहिए और दोनों को दो महीने के अंदर किराया प्राधिकारी को सूचना देनी होती है। 12 महीने से कम के रिहायशी किराए में यह सूचना ज़रूरी नहीं। जमा राशि मकान में ज़्यादा से ज़्यादा दो महीने और दुकान जैसी जगह में छह महीने के किराए तक हो सकती है।',
            'बाकी राज्य: सब-रजिस्ट्रार दफ़्तर में पूछें या राज्य की रजिस्ट्रेशन वेबसाइट देखें।',
          ],
        },
        {
          h: 'एग्रीमेंट में क्या-क्या तय हो',
          table: {
            head: ['शर्त', 'यह तय करें', 'अक्सर छूट जाता है'],
            rows: [
              ['दोनों पक्ष', 'पूरा नाम, पिता या पति का नाम, घर का पता', 'पहचान पत्र के सिर्फ़ आख़िरी 4 अक्षर, पूरा नंबर कभी नहीं'],
              ['संपत्ति', 'फ़्लैट नंबर, मंज़िल, PIN कोड के साथ पता', 'पार्किंग, छत, स्टोर'],
              ['अवधि', 'पहला और आख़िरी दिन', '1 जनवरी 2027 से 11 महीने 30 नवंबर 2027 को पूरे होते हैं'],
              ['किराया', 'रकम अंकों और शब्दों में, किस तारीख तक, कैसे देना है', 'नया एग्रीमेंट बने तो कितना बढ़ेगा, जैसे 5%'],
              ['जमा राशि', 'कितनी, और कितने दिन में लौटेगी', 'उसमें से क्या कट सकता है'],
              ['बिल', 'बिजली, पानी, मेंटेनेंस, संपत्ति कर कौन देगा', 'पहले दिन की मीटर रीडिंग'],
              ['मरम्मत', 'बल्ब-नल किसके ज़िम्मे, दीवार-वायरिंग-पाइप किसके', 'कील ठोकने या पेंट के लिए लिखित इजाज़त'],
              ['नोटिस और लॉक-इन', 'आम तौर पर एक महीना, लॉक-इन दोनों चाहें तभी', 'नोटिस लिखित होगा या नहीं'],
              ['सामान', 'पंखे, लाइट, गीज़र, चाबियाँ और उनकी हालत', 'घर लेने के दिन की फ़ोटो'],
            ],
          },
        },
        {
          h: 'ड्राफ़्ट बनाएँ',
          steps: [
            'भाषा चुनें और “मकान मालिक”, “किराएदार” और “संपत्ति” भरें। दुकान हो तो “दुकान” चुनकर काम का नाम लिखें, जगह तब उसी काम के लिए दी जाती है।',
            '“किराया और जमा राशि” में अंक लिखें। शब्द अपने आप बनते हैं, जैसे रु. 14,000 (चौदह हज़ार रुपये मात्र)।',
            '“अवधि और नोटिस” में महीने 11 रहने दें। लॉक-इन 0 हो तो वह शर्त नहीं आती।',
            '“कौन क्या देगा और बाकी शर्तें” में हर बिल के आगे किराएदार, मकान मालिक या “किराए में शामिल” चुनें। अपनी शर्तें एक-एक लाइन में लिखें, जैसे पालतू जानवर: लिखित अनुमति के बिना नहीं।',
            '“सामान की सूची” और दोनों “गवाह” भरें।',
            '“शर्तों का टेक्स्ट” शुरू से आख़िर तक पढ़ें। जो ठीक न लगे उसे वहीं या Word फ़ाइल में बदल दें।',
          ],
          tool: { slug: 'rent-agreement-maker', label: 'किरायानामा बनाएँ' },
        },
        {
          h: 'स्टांप पेपर, हस्ताक्षर और कॉपी',
          steps: [
            'पता करें कि इस किराए, जमा राशि और अवधि पर आपके राज्य में कितनी स्टांप ड्यूटी है। स्टांप पेपर या ई-स्टांप दोनों पक्षों के नाम से लें।',
            'उस काग़ज़ के ऊपर का छपा हिस्सा नाप लें। “पहले पेज पर ऊपर खाली जगह” 6, 10, 13 या 16 cm रखें और 100% पर प्रिंट करें।',
            'दोनों हर पेज पर और आख़िर में साइन करें। दो गवाह नाम और पते के साथ साइन करें।',
            'साइन की हुई दो असली प्रतियाँ बनाएँ, एक-एक दोनों के पास रहे।',
            'चाबी देते समय मीटर की रीडिंग लिखें और हर कमरे की फ़ोटो दोनों साथ में लें।',
          ],
          p: ['नोटरी की मोहर बताती है कि उसके सामने किसने साइन किए। यह रजिस्ट्रेशन नहीं है, और जहाँ कानून रजिस्ट्रेशन माँगता है वहाँ उसकी जगह नहीं लेती।'],
        },
        {
          h: 'घर लेने के बाद',
          list: [
            'कई शहरों में किराएदार का पुलिस सत्यापन कराने का आदेश है और कुछ में न कराने पर मकान मालिक पर जुर्माना भी। एग्रीमेंट में यह लाइन आ सकती है कि किराएदार काग़ज़ देंगे। जहाँ चले, वहाँ आधार की ढकी हुई कॉपी दें।',
            'हर भुगतान की रसीद लें, UPI की भी। HRA का दावा करने पर कंपनी रसीदें माँगती है।',
            'आख़िरी दिन से पहले तय कर लें कि आगे रहना है या नहीं। आगे रहने पर ड्राफ़्ट नया लिखित एग्रीमेंट माँगता है।',
          ],
          tool: { slug: 'rent-receipt-generator', label: 'किराए की रसीद बनाएँ' },
        },
      ],
      faq: [
        { q: 'क्या सादे काग़ज़ पर लिखा एग्रीमेंट बेकार है?', a: 'उससे यह तो दिखता है कि दोनों में क्या तय हुआ था, पर जिस पर ज़रूरी स्टांप नहीं है उसे अदालत आम तौर पर सबूत नहीं मानती, जब तक बकाया ड्यूटी और जुर्माना न भर दिया जाए।' },
        { q: 'क्या बार-बार 11 महीने का एग्रीमेंट बना सकते हैं?', a: 'लोग बनाते हैं। हर बार नई तारीख और नए स्टांप के साथ नया काग़ज़ बनाएँ। अगर उसमें आगे भी रहने का पक्का हक़ लिखा हो, तो वकील से पूछें कि रजिस्ट्रेशन लगेगा या नहीं।' },
        { q: 'क्या मकान मालिक 11 महीने के बीच किराया बढ़ा सकते हैं?', a: 'तभी जब एग्रीमेंट में लिखा हो या किराएदार मान जाए। ड्राफ़्ट में किराया नया अनुबंध करने पर बढ़ता है, उतने प्रतिशत जितना आप भरें। 0 लिखेंगे तो यह शर्त नहीं आएगी।' },
        { q: 'असली काग़ज़ किसके पास रहे?', a: 'साइन की हुई दो असली प्रतियाँ हों तो झगड़ा ही नहीं। एक ही हो तो वह आम तौर पर मकान मालिक रखते हैं, और किराएदार के पास ऐसी साफ़ कॉपी हो जिसमें स्टांप और सारे हस्ताक्षर दिखें।' },
      ],
    },
  },
} satisfies Guide;
