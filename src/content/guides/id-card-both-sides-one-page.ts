import type { Guide } from './types';

export default {
  slug: 'id-card-both-sides-one-page',
  updated: '2026-12-26',
  tools: ['id-card-print', 'aadhaar-masker', 'image-resizer-kb'],
  text: {
    en: {
      h1: 'Print both sides of an ID card on one A4 page, at real size',
      title: 'Print Both Sides of an ID Card on One Page',
      description: 'Make the front and back copy that banks and SIM shops ask for from two phone photos: card size in mm, print settings, self attesting and KB limits.',
      intro:
        'Take a photo of each side, open both in ID Card Print and pull the corner points onto the corners of the card. The two sides land on one A4 page at 85.6 by 54 mm, like a photocopy. Print at 100%, or save the page as PDF or JPG for an online form.',
      sections: [
        {
          h: 'Two photos that print well',
          list: [
            'Lay the card on a dark, plain surface. The corners are found by the difference between card and background, and a white card on a white sheet has none.',
            'Stand near a window and switch the flash off. On a glossy PVC card the flash burns a white spot into the text.',
            'Hold the phone flat above the card. A slant is corrected, but the far edge has fewer pixels and prints softer.',
            'Let the card fill most of the frame. Printed at 300 dots per inch, a card needs about 1,011 pixels across its width.',
          ],
        },
        {
          h: 'Put front and back on one page',
          steps: [
            'Choose both photos together. The first becomes Front, the second Back.',
            'Check the four points on each photo. If they sit wrong, press Find corners or drag them.',
            'A side lies upside down? Press Turn the card.',
            'Keep Real size on ID card. Under Front and back choose One under the other, the usual form for KYC, or Side by side.',
            'Under Look take Photocopy for a clean grey copy, or Color if the office asks for a colour copy.',
            'Type what the copy is for, or tap a ready line such as For bank KYC only. The date of today is added.',
            'Press Print, Download PDF or Download JPG.',
          ],
          tool: { slug: 'id-card-print', set: { size: 'id', order: 'col', look: 'clean' }, label: 'Put both sides on one page' },
        },
        {
          h: 'Which size for which paper',
          p: ['Pick the size under Real size. The last column shows how many copies of front plus back fit on one A4 page.'],
          table: {
            head: ['Document', 'Size', 'Copies per A4'],
            rows: [
              ['Aadhaar PVC, PAN, driving licence, voter card', '85.6 × 54 mm', 'Up to 4'],
              ['Aadhaar letter, the part you cut out', 'About 180 × 60 mm', 'Up to 2'],
              ['Passport, one page', '125 × 88 mm', 'Up to 2'],
              ['Passport, open book', '125 × 176 mm', '1, and the page turns sideways'],
              ['Ration card, bus pass or other', 'Own size, 10 to 279 mm', 'Depends on the size'],
            ],
          },
        },
        {
          h: 'Print it at the real size',
          steps: [
            'In the print window choose paper A4 and scale 100% or Actual size. Fit to page shrinks the card.',
            'Lay the real card on the printout. The edges should meet.',
            'If the shop prints from a pen drive or WhatsApp, give them the PDF. A photo sent on WhatsApp loses its size in millimetres.',
          ],
          p: ['For a small two-sided card in your wallet choose Side by side, cut both sides out as one strip along the thin line, fold between them and glue. It is still only a copy.'],
        },
        {
          h: 'Self attest the copy',
          p: [
            'Many offices want the holder to sign the copy. The cards are placed at the top of the page, so there is room below. Write "Self attested", sign, and add your name and the date in blue or black ink. Some people let the signature run a little over the edge of the copy, so that it cannot be cut out.',
          ],
        },
        {
          h: 'For an upload with a KB limit',
          p: ['Download the JPG and bring it under the limit of the portal. The page is mostly white, so 200 KB is often enough. Zoom in on the small print before you upload. If the Aadhaar number is on it and the portal does not need it, hide the first 8 digits before you place the card.'],
          tool: { slug: 'image-resizer-kb', set: { kb: 200, fmt: 'jpeg' }, label: 'Bring the page to 200 KB' },
        },
      ],
      faq: [
        { q: 'Both sides are in one photo or one PDF page. What now?', a: 'Open it as the front, mark the front with the corner points, and press Take the back from the same picture. Then move the points of the second box onto the back.' },
        { q: 'Can I print it on PVC card material?', a: 'The page is made for paper. A PVC tray in an inkjet printer needs the template of that printer. For Aadhaar, UIDAI sells an official PVC card on its own website.' },
        { q: 'Is a colour copy better than a grey one?', a: 'For most KYC files grey is fine and saves ink. Take colour if the form says so, or if the photo on the card turns too dark in grey.' },
        { q: 'What can I hide on the copy?', a: 'The Aadhaar number except its last 4 digits, in most cases. Mask the photos first, save them as JPG, then open those files here.' },
      ],
    },
    hi: {
      h1: 'ID कार्ड के दोनों तरफ़ एक ही A4 पेज पर कैसे छापें, असली साइज़ में',
      title: 'ID कार्ड के दोनों साइड एक पेज पर कैसे प्रिंट करें',
      description: 'बैंक या सिम के लिए ID कार्ड की आगे-पीछे की कॉपी फ़ोन की दो फ़ोटो से बनाएँ: कार्ड का साइज़, प्रिंट सेटिंग, सेल्फ़ अटेस्ट और KB लिमिट।',
      intro:
        'कार्ड के दोनों तरफ़ की एक-एक फ़ोटो लें, “ID कार्ड प्रिंट” टूल में खोलें और चारों बिंदु कार्ड के कोनों पर खींच दें। दोनों हिस्से एक A4 पेज पर 85.6 × 54 mm में आ जाते हैं, बिल्कुल फ़ोटोकॉपी की तरह। 100% पर प्रिंट करें, या ऑनलाइन फ़ॉर्म के लिए PDF या JPG सेव कर लें।',
      sections: [
        {
          h: 'फ़ोटो ऐसे लें कि छपाई साफ़ आए',
          list: [
            'कार्ड गहरे रंग की सादी सतह पर रखें। कोने कार्ड और पीछे के रंग के फ़र्क से मिलते हैं, सफ़ेद चादर पर सफ़ेद कार्ड में वह फ़र्क नहीं होता।',
            'खिड़की के पास खड़े हों और फ़्लैश बंद रखें। चमकदार PVC कार्ड पर फ़्लैश से अक्षरों के ऊपर सफ़ेद धब्बा बन जाता है।',
            'फ़ोन कार्ड के ठीक ऊपर सीधा रखें। तिरछापन ठीक हो जाता है, पर जो किनारा दूर था वह थोड़ा धुंधला छपता है।',
            'कार्ड फ़ोटो का ज़्यादातर हिस्सा भर दे। 300 dpi पर छापने के लिए कार्ड की चौड़ाई में करीब 1,011 पिक्सल चाहिए।',
          ],
        },
        {
          h: 'आगे और पीछे को एक पेज पर रखें',
          steps: [
            'दोनों फ़ोटो एक साथ चुनें। पहली “आगे का हिस्सा” बनती है, दूसरी “पीछे का हिस्सा”।',
            'हर फ़ोटो पर चारों बिंदु देखें। गलत जगह हों तो “कोने खोजें” दबाएँ या उँगली से खींचें।',
            'कोई हिस्सा उल्टा है तो “कार्ड घुमाएँ” दबाएँ।',
            '“असली साइज़” में ID कार्ड रहने दें। KYC के लिए आम तौर पर “एक के नीचे एक” चलता है, चाहें तो “साथ-साथ” लें।',
            '“रूप” में साफ़ ग्रे कॉपी के लिए “फ़ोटोकॉपी” चुनें। दफ़्तर रंगीन माँगे तो “रंगीन”।',
            'लिखें कि कॉपी किस काम के लिए है, या “सिर्फ़ बैंक KYC के लिए” जैसी तैयार लाइन छुएँ। आज की तारीख साथ लग जाती है।',
            '“प्रिंट करें” दबाएँ, या PDF या JPG डाउनलोड कर लें।',
          ],
          tool: { slug: 'id-card-print', set: { size: 'id', order: 'col', look: 'clean' }, label: 'दोनों साइड एक पेज पर लाएँ' },
        },
        {
          h: 'किस काग़ज़ का कौन सा साइज़',
          p: ['साइज़ “असली साइज़” में चुनें। आख़िरी कॉलम बताता है कि आगे और पीछे मिलाकर एक A4 पर कितनी कॉपी आती हैं।'],
          table: {
            head: ['दस्तावेज़', 'साइज़', 'एक A4 पर कॉपी'],
            rows: [
              ['आधार PVC, PAN, ड्राइविंग लाइसेंस, वोटर कार्ड', '85.6 × 54 mm', '4 तक'],
              ['आधार लेटर का काटने वाला हिस्सा', 'लगभग 180 × 60 mm', '2 तक'],
              ['पासपोर्ट, एक पेज', '125 × 88 mm', '2 तक'],
              ['पासपोर्ट, खुली किताब', '125 × 176 mm', '1, और पेज आड़ा हो जाता है'],
              ['राशन कार्ड, बस पास या कुछ और', 'अपना साइज़, 10 से 279 mm', 'साइज़ के हिसाब से'],
            ],
          },
        },
        {
          h: 'असली साइज़ में प्रिंट करें',
          steps: [
            'प्रिंट की विंडो में A4 और 100% या Actual size चुनें। Fit to page से कार्ड छोटा हो जाता है।',
            'छपे पेज पर असली कार्ड रखकर देखें, किनारे मिलने चाहिए।',
            'दुकान पर पेन ड्राइव या WhatsApp से छपवाना हो तो PDF दें। WhatsApp पर फ़ोटो की तरह भेजने से उसका mm वाला साइज़ खो जाता है।',
          ],
          p: ['पर्स में रखने लायक दो तरफ़ वाली कॉपी चाहिए तो “साथ-साथ” चुनकर छापें, दोनों हिस्सों को एक पट्टी की तरह पतली लाइन पर काटें, बीच से मोड़ें और चिपका दें। फिर भी वह कॉपी ही है।'],
        },
        {
          h: 'सेल्फ़ अटेस्ट कैसे करें',
          p: [
            'कई दफ़्तर कॉपी पर कार्ड वाले के हस्ताक्षर माँगते हैं। कार्ड पेज में ऊपर रखे जाते हैं, इसलिए नीचे जगह बची रहती है। वहाँ “स्वप्रमाणित” या “Self attested” लिखें, नीली या काली स्याही से साइन करें, नाम और तारीख डालें। कुछ लोग साइन को कॉपी के किनारे पर थोड़ा चढ़ा देते हैं ताकि कोई उसे काटकर अलग न कर सके।',
          ],
        },
        {
          h: 'ऑनलाइन फ़ॉर्म में KB की लिमिट हो तो',
          p: ['JPG डाउनलोड करके उसे पोर्टल की लिमिट के अंदर लाएँ। पेज ज़्यादातर सफ़ेद होता है, इसलिए 200 KB अक्सर काफ़ी होते हैं। अपलोड से पहले बड़ा करके बारीक अक्षर देख लें। पोर्टल को आधार नंबर की ज़रूरत न हो तो कार्ड पेज पर रखने से पहले उसके पहले 8 अंक ढक दें।'],
          tool: { slug: 'image-resizer-kb', set: { kb: 200, fmt: 'jpeg' }, label: 'पेज को 200 KB में लाएँ' },
        },
      ],
      faq: [
        { q: 'दोनों साइड एक ही फ़ोटो या PDF पेज में हैं। अब?', a: 'उसे आगे की फ़ोटो की तरह खोलें, बिंदुओं से आगे वाला हिस्सा चुनें और “पीछे का हिस्सा इसी तस्वीर से लें” दबाएँ। फिर दूसरे डिब्बे के बिंदु पीछे वाले हिस्से पर रख दें।' },
        { q: 'क्या इसे PVC कार्ड पर छाप सकते हैं?', a: 'यह पेज काग़ज़ के लिए बना है। इंकजेट प्रिंटर की PVC ट्रे के लिए उसी प्रिंटर का टेम्पलेट चाहिए। आधार का सरकारी PVC कार्ड UIDAI अपनी वेबसाइट से देता है।' },
        { q: 'रंगीन कॉपी दें या ग्रे?', a: 'ज़्यादातर KYC में ग्रे चल जाती है और स्याही बचती है। फ़ॉर्म में रंगीन लिखा हो, या ग्रे में चेहरा बहुत काला आए, तो रंगीन लें।' },
        { q: 'कॉपी पर क्या छुपा सकते हैं?', a: 'ज़्यादातर जगह आधार नंबर, आख़िरी 4 अंक छोड़कर। पहले फ़ोटो पर नंबर ढकें, JPG में सेव करें और फिर वही फ़ाइलें यहाँ खोलें।' },
      ],
    },
  },
} satisfies Guide;
