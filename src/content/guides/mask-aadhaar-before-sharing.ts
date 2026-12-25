import type { Guide } from './types';

export default {
  slug: 'mask-aadhaar-before-sharing',
  updated: '2026-12-26',
  tools: ['aadhaar-masker', 'id-card-print'],
  text: {
    en: {
      h1: 'How to hide the Aadhaar number before you share the card',
      title: 'How to Mask an Aadhaar Card Before Sharing It',
      description: 'Cover the first 8 digits, the VID and the QR code on an Aadhaar photo or PDF, check every page, and know when only the UIDAI copy will do.',
      intro:
        'Open the photo or PDF in Hide Aadhaar Number. It looks for the 12 digits on your device and covers the first 8, so only the last 4 can be read. Look at each page yourself, tick the box, and save a new copy. If the office wants the official masked Aadhaar, download that from UIDAI instead.',
      sections: [
        {
          h: 'What to cover and what to leave',
          p: ['The number is not the only thing on the card that identifies it. A full Aadhaar letter repeats the number in more than one place, and the back of the card often carries it again.'],
          table: {
            head: ['On the card', 'What it is', 'Cover it?'],
            rows: [
              ['First 8 of the 12 digits', 'The part UIDAI also hides in its own masked copy', 'Yes, everywhere it is printed'],
              ['Last 4 digits', 'Lets an office match the copy to you', 'Leave'],
              ['16-digit VID', 'A second number that stands in for the Aadhaar number', 'Yes'],
              ['QR code', 'Holds your details in a form a phone can scan', 'Yes, unless the office has to scan it'],
              ['Name and photo', 'What the office compares with your face', 'Leave'],
              ['Address, date of birth', 'Often not needed, for example for a parcel or a visitor pass', 'Ask what they need'],
            ],
          },
        },
        {
          h: 'Make the masked copy',
          steps: [
            'Choose the photo or PDF of the front. For the PDF from UIDAI, type its password when the tool asks.',
            'Press Add the back or another page for the other side. Up to 10 pages fit in one go.',
            'Wait for the list under What was found. It shows the last 4 digits it read and in how many places it put a cover.',
            'Under Look of the cover keep Black, or take White with XXXX if the copy will be printed and you want to save ink.',
            'Go through each page. Press Add cover for anything still visible, and drag its corners to fit.',
            'Tick "I looked at every page. No full number can be seen." Choose JPG, PNG or PDF and press Save masked copy.',
          ],
          tool: { slug: 'aadhaar-masker', label: 'Hide the Aadhaar number' },
        },
        {
          h: 'When the tool finds nothing, or only a guess',
          list: [
            'A dashed box marks a number that looks like Aadhaar but fails the check digit. One digit was probably misread. Compare it with the card and tap the box to cover it.',
            'Light from a lamp on the laminate can wipe out two or three digits. Tilt the card a little, take the photo again and open the new one.',
            'An old laminated card with faded print may never be read. Zoom in, press Add cover and place it over the first 8 digits by hand.',
          ],
        },
        {
          h: 'Mistakes that show the number anyway',
          list: [
            'Drawing over it with the highlighter of the phone gallery. That ink is partly transparent, and raising the brightness brings the digits back.',
            'Putting a black box on a PDF with an editor. The box is a layer on top, and the number below it can often still be selected and copied. The tool here builds the PDF again from pictures, so there is no text under the cover.',
            'Covering the front and sending the back as it is.',
            'Picking the original by mistake. The new file is called aadhaar-masked, so check the name in WhatsApp before you press send.',
          ],
        },
        {
          h: 'Say on the copy what it is for',
          p: [
            'Digits are hidden, but the name, photo and address can still be misused on another form. After masking, save the pages as JPG and open them in ID Card Print. There you can put both sides on one page and write a line such as "For hotel only" with the date across the card.',
          ],
          tool: { slug: 'id-card-print', set: { size: 'id', order: 'col', copies: 1 }, label: 'Add a purpose line and print' },
        },
        {
          h: 'When your own copy is not enough',
          p: [
            'UIDAI offers a masked version when you download e-Aadhaar from its myAadhaar site. You need the mobile number linked to your Aadhaar for the OTP. That PDF carries a digital signature, which a copy you covered yourself does not have.',
            'Take the UIDAI file where that signature may be checked, as at a bank or a SIM shop. Your own copy suits a landlord, a housing society gate or a hotel desk that only wants something for its file. Ask first which one they take.',
          ],
        },
      ],
      faq: [
        { q: 'Is it all right to show only the last 4 digits?', a: 'That is the form UIDAI itself uses for masked Aadhaar: the first 8 digits become xxxx-xxxx and the last 4 stay. An office that must enter your full number, for instance to link a subsidy, will still ask for it.' },
        { q: 'Can I mask the cards of the whole family together?', a: 'Yes, up to 10 pages. The first 8 digits of every Aadhaar number on them are looked for. For separate people save separate files, so that nobody receives the card of another person.' },
        { q: 'Does the masked PDF still need the UIDAI password?', a: 'No. The saved copy opens without one. If it goes by email, that is one more reason to check that nothing is left uncovered.' },
      ],
    },
    hi: {
      h1: 'आधार कार्ड देने से पहले उसका नंबर कैसे छुपाएँ',
      title: 'आधार नंबर कैसे छुपाएँ: मास्क आधार कॉपी बनाएँ',
      description: 'आधार की फ़ोटो या PDF पर पहले 8 अंक, VID और QR कोड ढकें, हर पेज जाँचें, और जानें कि कहाँ सिर्फ़ UIDAI वाली कॉपी चलेगी।',
      intro:
        'आधार की फ़ोटो या PDF को “आधार नंबर छुपाएँ” टूल में खोलें। वह आपके फ़ोन पर ही 12 अंक ढूँढता है और पहले 8 ढक देता है, सिर्फ़ आख़िरी 4 दिखते हैं। हर पेज एक बार ख़ुद देखें, टिक करें और नई कॉपी सेव कर लें। दफ़्तर को असली मास्क्ड आधार ही चाहिए तो वह UIDAI की साइट से डाउनलोड करें।',
      sections: [
        {
          h: 'क्या ढकना है और क्या रहने देना है',
          p: ['पहचान सिर्फ़ नंबर से नहीं होती। पूरे आधार लेटर में नंबर एक से ज़्यादा जगह छपा होता है, और कार्ड के पीछे भी अक्सर वही नंबर होता है।'],
          table: {
            head: ['कार्ड पर', 'यह क्या है', 'ढकें?'],
            rows: [
              ['12 में से पहले 8 अंक', 'UIDAI भी अपनी मास्क्ड कॉपी में यही हिस्सा छुपाता है', 'हाँ, जहाँ-जहाँ छपा है'],
              ['आख़िरी 4 अंक', 'इनसे दफ़्तर मिला लेता है कि कॉपी आपकी है', 'रहने दें'],
              ['16 अंकों का VID', 'दूसरा नंबर, जो आधार नंबर की जगह चलता है', 'हाँ'],
              ['QR कोड', 'आपकी जानकारी, जिसे फ़ोन स्कैन कर सकता है', 'हाँ, जब तक दफ़्तर को स्कैन न करना हो'],
              ['नाम और फ़ोटो', 'इसी से आपका चेहरा मिलाया जाता है', 'रहने दें'],
              ['पता, जन्म तारीख', 'पार्सल या गेट पास जैसे काम में अक्सर ज़रूरी नहीं', 'पूछ लें कि क्या चाहिए'],
            ],
          },
        },
        {
          h: 'ढकी हुई कॉपी बनाएँ',
          steps: [
            'आगे वाले हिस्से की फ़ोटो या PDF चुनें। UIDAI वाली PDF हो तो पूछने पर उसका पासवर्ड लिखें।',
            'पीछे के लिए “पीछे का हिस्सा या और पेज जोड़ें” दबाएँ। एक बार में 10 पेज तक आ जाते हैं।',
            '“क्या मिला” वाली सूची का इंतज़ार करें। वहाँ पढ़े गए आख़िरी 4 अंक दिखते हैं और यह भी कि पट्टी कितनी जगह लगी।',
            '“पट्टी कैसी हो” में “काली” रहने दें। प्रिंट में स्याही बचानी हो तो “सफ़ेद, XXXX के साथ” लें।',
            'हर पेज देखें। कुछ खुला रह गया हो तो “पट्टी जोड़ें” दबाएँ और कोने खींचकर ठीक बैठा दें।',
            '“मैंने हर पेज देख लिया” पर टिक करें, JPG, PNG या PDF चुनें और “ढकी हुई कॉपी सेव करें” दबाएँ।',
          ],
          tool: { slug: 'aadhaar-masker', label: 'आधार नंबर छुपाएँ' },
        },
        {
          h: 'नंबर न मिले या टूल को शक हो',
          list: [
            'कटी लाइन वाला डिब्बा यानी नंबर आधार जैसा है पर चेक डिजिट नहीं बैठ रहा। शायद एक अंक गलत पढ़ा गया। कार्ड से मिलाएँ और ढकने के लिए डिब्बे को छुएँ।',
            'लैमिनेशन पर बल्ब की चमक पड़े तो दो-तीन अंक ग़ायब हो जाते हैं। कार्ड थोड़ा तिरछा करके फिर फ़ोटो लें और नई फ़ोटो खोलें।',
            'पुराने कार्ड की छपाई उड़ चुकी हो तो टूल शायद न पढ़ पाए। तब बड़ा करके देखें और पहले 8 अंकों पर पट्टी ख़ुद रख दें।',
          ],
        },
        {
          h: 'इन गलतियों से नंबर फिर भी दिख जाता है',
          list: [
            'गैलरी के हाइलाइटर से नंबर पर लकीर फेरना। वह स्याही आर-पार दिखती है, ब्राइटनेस बढ़ाते ही अंक लौट आते हैं।',
            'किसी एडिटर से PDF पर काला डिब्बा रखना। डिब्बा ऊपर की परत होता है, नीचे का नंबर अक्सर कॉपी हो जाता है। यह टूल PDF को तस्वीरों से नया बनाता है, इसलिए पट्टी के नीचे टेक्स्ट बचता ही नहीं।',
            'आगे का नंबर ढक देना और पीछे का हिस्सा वैसे ही भेज देना।',
            'भूल से असली फ़ोटो चुन लेना। नई फ़ाइल का नाम aadhaar-masked होता है, WhatsApp में भेजने से पहले नाम देख लें।',
          ],
        },
        {
          h: 'कॉपी पर लिख दें कि किस काम के लिए है',
          p: [
            'अंक ढक गए, पर नाम, फ़ोटो और पता किसी दूसरे फ़ॉर्म में लग सकते हैं। इसलिए ढके हुए पेज JPG में सेव करके “ID कार्ड प्रिंट” टूल में खोलें। वहाँ दोनों हिस्से एक पेज पर आ जाते हैं और कार्ड के ऊपर “सिर्फ़ होटल के लिए” जैसी लाइन तारीख के साथ लिखी जा सकती है।',
          ],
          tool: { slug: 'id-card-print', set: { size: 'id', order: 'col', copies: 1 }, label: 'काम की लाइन लिखें और प्रिंट करें' },
        },
        {
          h: 'कहाँ अपनी बनाई कॉपी नहीं चलेगी',
          p: [
            'UIDAI की myAadhaar साइट से ई-आधार डाउनलोड करते समय मास्क्ड आधार का विकल्प मिलता है। OTP के लिए आधार से जुड़ा मोबाइल नंबर चाहिए। उस PDF पर डिजिटल साइन होता है, जो अपने हाथ से ढकी कॉपी में नहीं होता।',
            'जहाँ यह साइन जाँचा जा सकता है, जैसे बैंक या सिम की दुकान, वहाँ UIDAI वाली फ़ाइल दें। मकान मालिक, सोसाइटी का गेट या होटल, जिन्हें बस फ़ाइल में रखने को कॉपी चाहिए, उनके लिए अपनी कॉपी ठीक है। देने से पहले पूछ लें कि कौन सी लेंगे।',
          ],
        },
      ],
      faq: [
        { q: 'क्या सिर्फ़ आख़िरी 4 अंक दिखाना ठीक है?', a: 'UIDAI का मास्क्ड आधार भी ऐसा ही होता है: पहले 8 अंकों की जगह xxxx-xxxx और आख़िरी 4 खुले। जिस दफ़्तर को पूरा नंबर दर्ज करना है, जैसे सब्सिडी जोड़ने के लिए, वह पूरा नंबर माँगेगा।' },
        { q: 'क्या पूरे परिवार के आधार एक साथ ढक सकते हैं?', a: 'हाँ, 10 पेज तक। हर पेज पर जो भी आधार नंबर हो, उसके पहले 8 अंक ढूँढे जाते हैं। पर अलग-अलग लोगों को देना हो तो फ़ाइल भी अलग बनाएँ, ताकि किसी का कार्ड दूसरे के पास न जाए।' },
        { q: 'क्या ढकी हुई PDF भी UIDAI वाला पासवर्ड माँगेगी?', a: 'नहीं, नई कॉपी बिना पासवर्ड के खुलती है। ईमेल से भेज रहे हैं तो एक बार और देख लें कि कुछ खुला न रह गया हो।' },
      ],
    },
  },
} satisfies Guide;
