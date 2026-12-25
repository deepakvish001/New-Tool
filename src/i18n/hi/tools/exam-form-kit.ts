import type { ToolText } from '../../types';

// The kit joins labels, sites and counts into longer texts. Those are built here so every combination has a Hindi text.

/** English label, Hindi label, Hindi noun used inside a sentence, matching "your". */
const FILES: [en: string, hi: string, noun: string, your: string][] = [
  ['Photo', 'फ़ोटो', 'फ़ोटो', 'अपनी'],
  ['Signature', 'सिग्नेचर', 'सिग्नेचर', 'अपना'],
  ['Thumb impression', 'अंगूठे का निशान', 'अंगूठे का निशान', 'अपने'],
  ['Left thumb', 'बायाँ अंगूठा', 'बाएँ अंगूठे का निशान', 'अपने'],
  ['Declaration', 'डिक्लेरेशन', 'डिक्लेरेशन', 'अपना'],
  ['Postcard photo', 'पोस्टकार्ड फ़ोटो', 'पोस्टकार्ड फ़ोटो', 'अपनी'],
  ['Fingers and thumb', 'उँगलियाँ और अंगूठा', 'उँगलियों और अंगूठे के निशान', 'अपनी'],
];
const DOCS: Record<string, string> = {
  'Class 10 marksheet': '10वीं की मार्कशीट',
  'Class 12 marksheet': '12वीं की मार्कशीट',
  'Degree or diploma': 'डिग्री या डिप्लोमा',
  'Photo ID': 'फ़ोटो ID',
  'Category certificate': 'कैटेगरी सर्टिफ़िकेट',
  'Income certificate': 'आय प्रमाण पत्र',
  'Domicile certificate': 'निवास प्रमाण पत्र',
  'PwBD certificate': 'दिव्यांग (PwBD) सर्टिफ़िकेट',
  'Experience certificate': 'अनुभव प्रमाण पत्र',
  'Other document': 'कोई और डॉक्यूमेंट',
};
const EXAMS: Record<string, string> = {
  SSC: 'SSC',
  IBPS: 'IBPS',
  SBI: 'SBI',
  'Railway RRB': 'रेलवे RRB',
  'UPSC Civil Services': 'UPSC सिविल सर्विसेज़',
  'NDA and NA': 'NDA और NA',
  'NEET UG': 'NEET UG',
  'JEE Main': 'JEE Main',
  GATE: 'GATE',
  'CUET UG': 'CUET UG',
  'UGC NET': 'UGC NET',
  CTET: 'CTET',
  'Another exam': 'कोई और एग्ज़ाम',
};
const SITES = [
  'ssc.gov.in', 'upsconline.nic.in', 'ibps.in', 'sbi.bank.in/web/careers', 'rrbapply.gov.in', 'neet.nta.nic.in', 'jeemain.nta.nic.in', 'gate2027.iitm.ac.in',
  'cuet.nta.nic.in', 'ugcnet.nta.nic.in', 'ctet.nic.in',
];
/** Size text of a file on the exam card. */
const SIZES: Record<string, string> = {
  '# × # px': '# × # px',
  '# × # to # × # px': '# × # से # × # px तक',
  'at least # × # px': 'कम से कम # × # px',
  'No fixed pixel size (# × # px here)': 'पिक्सेल साइज़ तय नहीं है (यहाँ # × # px)',
  '# × # mm box, at least # × # px': '# × # mm का बॉक्स, कम से कम # × # px',
  '# × # in (# × # px at # DPI)': '# × # इंच (# × # px, # DPI पर)',
};
const KB: Record<string, string> = { '#–# KB': '#–# KB', 'up to # KB': '# KB तक' };

type Pair = [en: string, hi: string];
/** Every way to pick some of the parts, in order. */
const picks = (parts: Pair[]): Pair[][] => parts.reduce<Pair[][]>((all, p) => [...all, ...all.map((x) => [...x, p])], [[]]);
const joined = (list: Pair[], en: string, hi = en): Pair => [list.map((p) => p[0]).join(en), list.map((p) => p[1]).join(hi)];
const pairs = (o: Record<string, string>) => Object.entries(o) as Pair[];

const STATUS: Pair[] = [
  ...pairs(EXAMS).map(([en, hi]): Pair => [`Step #, Exam: ${en}`, `स्टेप #, एग्ज़ाम: ${hi}`]),
  ['Step #, Exam: Own limits', 'स्टेप #, एग्ज़ाम: आपकी अपनी लिमिट'],
  ['Step #, Exam: Choose your exam', 'स्टेप #, एग्ज़ाम: अपना एग्ज़ाम चुनें'],
  ['Step #, Photo & sign: # of # ready', 'स्टेप #, फ़ोटो और साइन: #/# तैयार'],
  ['Step #, Documents: # to fix', 'स्टेप #, डॉक्यूमेंट: # में सुधार करें'],
  ['Step #, Documents: # added', 'स्टेप #, डॉक्यूमेंट: # जोड़े गए'],
  ['Step #, Documents: If your form asks', 'स्टेप #, डॉक्यूमेंट: अगर फ़ॉर्म माँगे'],
  ['Step #, Check: # of # pass', 'स्टेप #, जाँचें: #/# पास'],
  ['Step #, Check: Downloaded', 'स्टेप #, जाँचें: डाउनलोड हो गया'],
];
const PROBLEMS: Pair[] = [null, '# × # to # × # px', 'at least # × # px'].flatMap((px) =>
  [null, ...Object.keys(KB)].flatMap((size) =>
    picks([['Background: Dark or coloured, needs Plain, light', 'बैकग्राउंड: गहरा या रंगीन है, सादा और हल्का चाहिए']]).flatMap((bg): Pair[] => {
      const list: Pair[] = [
        ...(px ? [[`Pixels: # × #, needs ${px}`, `पिक्सेल: # × # है, चाहिए ${SIZES[px]}`] as Pair] : []),
        ...(size ? [[`File size: # KB, needs ${size}`, `फ़ाइल साइज़: # KB है, चाहिए ${KB[size]}`] as Pair] : []),
        ...bg,
      ];
      return list.length ? [joined(list, '. ', '। ')] : [];
    }),
  ),
);
const TODO: Pair[] = picks([
  ['# not added', '# जोड़ना बाकी'],
  ['# to fix', '# में सुधार करें'],
  ['# to look at', '# को देख लें'],
  ['# still to sort', '# की जगह चुनें'],
]).flatMap((list): Pair[] => {
  const [en, hi] = joined(list, ', ');
  return [
    [`${en ? `${en}. ` : ''}The ZIP holds the # files made so far.`, `${hi ? `${hi}। ` : ''}ZIP में अब तक बनी # फ़ाइलें होंगी।`],
    [`${en ? `${en}. ` : ''}The ZIP holds the # file made so far.`, `${hi ? `${hi}। ` : ''}ZIP में अब तक बनी # फ़ाइल होगी।`],
  ];
});
const SORTED: Pair[] = picks([
  ['# placed by file name', 'नाम से पहचानकर # को जगह दी गई'],
  ['# added to documents', '# डॉक्यूमेंट में जोड़े गए'],
  ['# to sort', '# की जगह चुननी है'],
]).filter((x) => x.length).map((x) => joined(x, ' · '));
const AGES: Pair[] = ['# year, ', '# years, '].flatMap((y) =>
  ['# month, ', '# months, '].flatMap((m) => ['# day', '# days'].map((d): Pair => [y + m + d, `# साल, ${m === '# month, ' ? '# महीना' : '# महीने'}, # दिन`])));
const ROWS: Pair[] = pairs({ '# × # px': '# × # px', '# page': '# पेज', '# pages': '# पेज' }).flatMap(([en, hi]) =>
  pairs({ '#–# KB': '#–# KB', '# KB': '# KB', 'Not set': 'तय नहीं' }).map(([a, b]): Pair => [`${en}, # KB of ${a}`, `${hi}, # KB (लिमिट ${b})`]));

const BUILT: Record<string, string> = Object.fromEntries([
  ...FILES.flatMap(([en, hi, noun, your]): Pair[] => {
    const low = en.toLowerCase();
    return [
      [en, hi],
      [`Add your ${low}`, `${your} ${noun} जोड़ें`],
      [`Add ${low} next`, `अब ${noun} जोड़ें`],
      [`Add ${en}`, `${noun} जोड़ें`],
      [`Change ${en}`, `${noun} बदलें`],
      [`Remove ${low}`, `${noun} हटाएँ`],
      [`Use as: ${en}`, `यह इमेज है: ${hi}`],
      [`Move to ${en}`, `यहाँ ले जाएँ: ${hi}`],
      [`Move to ${en} (swap)`, `यहाँ ले जाएँ: ${hi} (अदला-बदली)`],
      [`${en} (replace)`, `${hi} (पुरानी हटाकर)`],
      [`${en} result`, `तैयार फ़ाइल: ${hi}`],
      [
        `This looks like a photo, not a ${low}. If it is in the wrong place, move it with the menu below.`,
        `यह तो फ़ोटो लग रही है, ${noun} नहीं। अगर ग़लत जगह लग गई है, तो नीचे दिए मेन्यू से इसे सही जगह ले जाएँ।`,
      ],
    ];
  }),
  ...pairs(DOCS).flatMap(([en, hi]): Pair[] => [[en, hi], [`Change ${en}`, `${hi} बदलें`]]),
  ...pairs(EXAMS).flatMap(([en, hi]): Pair[] => [[en, hi], [`Keep ${en}`, `${hi} ही रखें`], [`Files for ${en}`, `${hi} की फ़ाइलें`]]),
  ...SITES.flatMap((s): Pair[] => [
    [`Check the official notification on ${s} before you upload.`, `अपलोड करने से पहले ${s} पर आधिकारिक नोटिफ़िकेशन देख लें।`],
    [
      `Before you upload, compare these limits with the official notification on ${s}. Pass means the file meets the limits set in step 1.`,
      `अपलोड करने से पहले ये लिमिट ${s} पर दिए आधिकारिक नोटिफ़िकेशन से मिला लें। “पास” का मतलब है कि फ़ाइल स्टेप 1 में तय लिमिट पर खरी है।`,
    ],
  ]),
  ...pairs(SIZES).flatMap(([en, hi]): Pair[] => [[en, hi], ...pairs(KB).map(([a, b]): Pair => [`${en}, ${a}`, `${hi}, ${b}`])]),
  ...[...pairs(KB), ...pairs(SIZES).slice(0, 3), ['Plain, light', 'सादा, हल्का'] as Pair].map(([en, hi]): Pair => [`Limit: ${en}`, `लिमिट: ${hi}`]),
  ...['cm', 'mm'].map((u): Pair => [`# × # ${u}, up to # KB`, `# × # ${u}, # KB तक`]),
  ...STATUS,
  ...PROBLEMS,
  ...TODO,
  ...SORTED,
  ...AGES,
  ...ROWS,
]);

export default {
  name: 'एग्ज़ाम फ़ॉर्म किट',
  description: 'एग्ज़ाम फ़ॉर्म की हर फ़ाइल एक ही जगह तैयार करें: फ़ोटो, सिग्नेचर, अंगूठे का निशान और सर्टिफ़िकेट, सही साइज़ और सही KB में।',
  steps: [
    'अपना एग्ज़ाम चुनें, या अपने नोटिफ़िकेशन से लिमिट भर दें।',
    'फ़ोटो और सिग्नेचर जोड़ें। फ़ॉर्म माँगे तो अंगूठे का निशान या डिक्लेरेशन भी जोड़ें। अपने-आप हुआ क्रॉप ठीक न लगे तो बॉक्स को खींचकर सही करें।',
    'मार्कशीट, ID और सर्टिफ़िकेट की फ़ोटो या PDF जोड़ें और हर एक की KB लिमिट भरें।',
    'हर फ़ाइल के आगे “पास” या “फ़ेल” देखें, फिर सभी फ़ाइलें एक ZIP में डाउनलोड करें।',
  ],
  about:
    'भर्ती या एंट्रेंस का फ़ॉर्म भरते समय अक्सर फ़ोटो क्रॉप करने के लिए एक साइट, सिग्नेचर छोटा करने के लिए दूसरी और मार्कशीट को PDF में दबाने के लिए तीसरी साइट खोलनी पड़ती है। यह किट सारा काम एक ही पेज पर कर देती है। इसमें 12 आम एग्ज़ाम की लिमिट पहले से भरी हैं। किन लिमिट की पुष्टि आधिकारिक डॉक्यूमेंट से हुई है, यह भी बताया गया है, और आप कोई भी वैल्यू बदल सकते हैं। नाम और तारीख की पट्टी, सफ़ेद बैकग्राउंड, साफ़ काग़ज़ और कट-ऑफ़ तारीख पर आपकी उम्र, ये सब भी इसी में है।',
  faq: [
    {
      q: 'किन एग्ज़ाम की लिमिट पहले से भरी हैं?',
      a: 'SSC, IBPS, SBI, रेलवे RRB, UPSC सिविल सर्विसेज़, NDA, NEET UG, JEE Main, GATE, CUET UG, UGC NET और CTET। किसी और एग्ज़ाम के लिए “कोई और एग्ज़ाम” चुनें और उसके नोटिफ़िकेशन से लिमिट भर दें।',
    },
    {
      q: 'क्या यहाँ दी गई लिमिट पर भरोसा कर सकते हैं?',
      a: 'हर एग्ज़ाम के साथ लिखा है कि उसकी लिमिट की पुष्टि आधिकारिक डॉक्यूमेंट से हुई है, कुछ हद तक हुई है या नहीं हुई है। नियम हर बार बदल सकते हैं, इसलिए अपलोड करने से पहले आधिकारिक नोटिफ़िकेशन से ज़रूर मिला लें।',
    },
    {
      q: 'क्या मेरी फ़ोटो, ID या मार्कशीट कहीं अपलोड या सेव होती है?',
      a: 'नहीं। फ़ाइलें आपके डिवाइस पर ही तैयार होती हैं और पेज बंद करने तक ही मेमोरी में रहती हैं। आपका चुना हुआ एग्ज़ाम, लिमिट, नाम और तारीखें इस ब्राउज़र में याद रहती हैं। “फिर से शुरू करें” दबाने पर ये मिट जाती हैं।',
    },
    {
      q: 'क्या सारी फ़ाइलें एक साथ डाल सकते हैं?',
      a: 'हाँ। sign.jpg या marksheet.pdf जैसे साफ़ नाम वाली फ़ाइलें अपने-आप सही जगह चली जाती हैं। बाकी फ़ाइलों के लिए किट अंदाज़ा लगाकर दिखाती है और आप बता देते हैं कि कौन सी फ़ाइल क्या है।',
    },
    {
      q: 'मेरी PDF पहले से छोटी है। क्या किट उसे बदल देगी?',
      a: 'नहीं। जो पूरी PDF पहले से लिमिट के अंदर है, उसे वैसा ही रखा जाता है। बड़ी PDF के पेज इमेज बनाकर दोबारा जोड़े जाते हैं, इसलिए उनका टेक्स्ट फिर सेलेक्ट नहीं हो पाता।',
    },
  ],
  keywords: [
    'exam form kit', 'exam form photo signature', 'form ke liye photo sign size', 'sarkari form photo', 'online form kaise bhare', 'form bharne ke liye document size', 'photo aur sign ka size kam karna',
    'marksheet pdf size kam karna', 'photo sign zip', 'angutha nishan size', 'ssc railway bank form photo', 'sarkari naukri form',
    'एग्ज़ाम फ़ॉर्म फ़ोटो सिग्नेचर', 'सरकारी फॉर्म फोटो साइज', 'ऑनलाइन फॉर्म कैसे भरें', 'फोटो और साइन का साइज', 'मार्कशीट PDF साइज़ कम करना', 'अंगूठे का निशान साइज़', 'परीक्षा फॉर्म',
  ],
  ui: {
    ...BUILT,

    // Texts with a file name or a typed name inside
    'Step #, Exam: {x}': 'स्टेप #, एग्ज़ाम: {x}',
    'Use “{x}”': '“{x}” के लिए बनाएँ',
    'Opening {x}…': '{x} खुल रही है…',
    'Use {x} as': '{x} किस काम की है',
    'Leave out {x}': '{x} को छोड़ दें',
    'Change {x}': '{x} बदलें',
    'Download {x}': '{x} डाउनलोड करें',
    '{x} could not be opened as a picture. Try a JPG or PNG.': '{x} इमेज की तरह नहीं खुल पाई। JPG या PNG लगाकर देखें।',
    '{x} has a password. Remove it first with the Unlock PDF tool, then add it again.': '{x} पर पासवर्ड लगा है। पहले “PDF का पासवर्ड हटाएँ” टूल से पासवर्ड हटाएँ, फिर इसे दोबारा जोड़ें।',
    '{x} is not a valid PDF or is damaged.': '{x} सही PDF नहीं है या ख़राब हो गई है।',
    '{x} has # pages. This kit handles up to # pages in one document.': '{x} में # पेज हैं। यह किट एक डॉक्यूमेंट में # पेज तक ही ले सकती है।',

    // Steps and navigation
    Steps: 'स्टेप',
    Exam: 'एग्ज़ाम',
    'Photo & sign': 'फ़ोटो और साइन',
    Documents: 'डॉक्यूमेंट',
    Check: 'जाँचें',
    'Choose your exam': 'अपना एग्ज़ाम चुनें',
    'Own limits': 'आपकी अपनी लिमिट',
    '# of # ready': '#/# तैयार',
    '# of # pass': '#/# पास',
    '# to fix': '# में सुधार करें',
    '# added': '# जोड़े गए',
    'If your form asks': 'अगर फ़ॉर्म माँगे',
    Downloaded: 'डाउनलोड हो गया',
    Back: 'पीछे',
    Next: 'आगे',
    ': photo and signature': ': फ़ोटो और सिग्नेचर',
    ': documents': ': डॉक्यूमेंट',
    ': check files': ': फ़ाइलें जाँचें',
    'Start over': 'फिर से शुरू करें',
    'Clear everything?': 'सब कुछ मिटा दें?',
    'Opening # files…': '# फ़ाइलें खुल रही हैं…',
    'No exam chosen, so common limits are used. You can change them in step #.': 'आपने एग्ज़ाम नहीं चुना, इसलिए आम तौर पर चलने वाली लिमिट ली गई हैं। इन्हें स्टेप # में बदल सकते हैं।',
    'Your exam and limits were kept. Add your files again, because files are never stored.':
      'आपका एग्ज़ाम और लिमिट याद हैं। फ़ाइलें फिर से जोड़ें, क्योंकि फ़ाइलें कभी सेव नहीं की जातीं।',

    // Step 1: exam list
    'Which form are you filling?': 'आप कौन सा फ़ॉर्म भर रहे हैं?',
    'Pick the exam and the kit sets the size and KB limit of every file for you.': 'एग्ज़ाम चुनें, हर फ़ाइल का साइज़ और KB लिमिट किट अपने-आप भर देगी।',
    // The search understands Roman letters only, so the examples stay in English.
    'Search: CGL, bank PO, railway': 'खोजें: CGL, bank PO, railway',
    'Search exam': 'एग्ज़ाम खोजें',
    'No saved limits for that exam yet. Copy them from the notification and the kit does the rest.':
      'इस एग्ज़ाम की लिमिट अभी यहाँ नहीं हैं। इन्हें नोटिफ़िकेशन से देखकर भर दें, बाकी काम किट कर देगी।',
    'Enter the limits from your notification': 'अपने नोटिफ़िकेशन से लिमिट भरें',
    'Limits confirmed': 'लिमिट की पुष्टि हुई है',
    'Partly confirmed': 'कुछ हद तक पुष्टि हुई है',
    'Not confirmed': 'पुष्टि नहीं हुई है',
    'Your own limits': 'आपकी अपनी लिमिट',
    'CGL, CHSL, MTS, GD': 'CGL, CHSL, MTS, GD',
    'PO, MT and Clerk': 'PO, MT और क्लर्क',
    'PO, Clerk and SO': 'PO, क्लर्क और SO',
    'NTPC, Station Master and others': 'NTPC, स्टेशन मास्टर और बाकी पोस्ट',
    'CSE, IAS, IPS, IFS': 'CSE, IAS, IPS, IFS',
    'UPSC defence entry': 'UPSC की डिफ़ेंस भर्ती',
    'Medical entrance, NTA': 'मेडिकल एंट्रेंस, NTA',
    'Engineering entrance, NTA': 'इंजीनियरिंग एंट्रेंस, NTA',
    'M.Tech and PSU entrance': 'M.Tech और PSU के लिए एंट्रेंस',
    'University entrance, NTA': 'यूनिवर्सिटी एंट्रेंस, NTA',
    'Assistant Professor and JRF': 'असिस्टेंट प्रोफ़ेसर और JRF',
    'Teacher eligibility, CBSE': 'टीचर की पात्रता परीक्षा, CBSE',

    // Step 1: chosen exam
    'Copy the limits from your notification. Untick anything the form does not ask for.': 'लिमिट अपने नोटिफ़िकेशन से देखकर भरें। जो चीज़ फ़ॉर्म में नहीं माँगी गई, उस पर से टिक हटा दें।',
    'Change exam': 'एग्ज़ाम बदलें',
    'Exam name': 'एग्ज़ाम का नाम',
    'For example, State Police #': 'जैसे State Police #',
    'Used in your file names': 'यह आपकी फ़ाइलों के नाम में आएगा',
    'Files and limits': 'फ़ाइलें और लिमिट',
    'Edit limits': 'लिमिट बदलें',
    Done: 'हो गया',
    'only if your form asks': 'सिर्फ़ तब, जब फ़ॉर्म माँगे',
    'These limits are yours, so nothing here has been checked for you.': 'ये लिमिट आपने भरी हैं, इसलिए हमने यहाँ कुछ भी जाँचा नहीं है।',
    'What we could confirm': 'किस बात की पुष्टि हो पाई',
    'Good to know': 'काम की बातें',
    'Limits change between cycles.': 'लिमिट हर बार बदल सकती हैं।',
    'Always follow the official notification.': 'हमेशा आधिकारिक नोटिफ़िकेशन के हिसाब से चलें।',
    'Enter a width and height.': 'चौड़ाई और ऊँचाई भरें।',
    'Enter the maximum KB.': 'ज़्यादा से ज़्यादा KB भरें।',
    'The minimum KB is above the maximum KB.': 'कम से कम KB, ज़्यादा से ज़्यादा KB से बड़ा है।',
    'Your details': 'आपकी जानकारी',
    'Optional. Used for the name strip and your age, and saved only on this device.': 'ज़रूरी नहीं। यह नाम की पट्टी और आपकी उम्र के लिए है, और सिर्फ़ इसी डिवाइस पर सेव रहती है।',
    'Date of birth': 'जन्मतिथि',
    'Age cut-off date': 'उम्र की कट-ऑफ़ तारीख',
    'Age today': 'आज की उम्र',
    'Age on #-#-#': '#-#-# को उम्र',
    'Age on #-#-#:': '#-#-# को उम्र:',
    'Add the cut-off date to see the age your exam counts.': 'एग्ज़ाम में कौन सी उम्र गिनी जाएगी, यह देखने के लिए कट-ऑफ़ तारीख भरें।',
    'The date of birth should be before the cut-off date.': 'जन्मतिथि कट-ऑफ़ तारीख से पहले की होनी चाहिए।',
    'Check the date of birth. It is not in the past.': 'जन्मतिथि देख लें। यह बीती हुई तारीख नहीं है।',

    // Step 1: where each preset comes from
    'SSC CGL # notice (# May #)': 'SSC CGL # का नोटिस (# मई #)',
    'UPSC application instructions, #': 'UPSC के आवेदन निर्देश, #',
    'UPSC NDA and NA (II) # notice': 'UPSC NDA और NA (II) # का नोटिस',
    'IBPS PO/MT and Clerk (CRP XVI) # notifications': 'IBPS PO/MT और Clerk (CRP XVI) # के नोटिफ़िकेशन',
    'SBI PO # advertisement': 'SBI PO # का विज्ञापन',
    'RRB NTPC (CEN #/#) notification': 'RRB NTPC (CEN #/#) का नोटिफ़िकेशन',
    'NEET (UG) # information bulletin (NTA)': 'NEET (UG) # का इन्फ़ॉर्मेशन बुलेटिन (NTA)',
    'JEE (Main) # information bulletin (NTA)': 'JEE (Main) # का इन्फ़ॉर्मेशन बुलेटिन (NTA)',
    'GATE # photograph and signature page (IIT Madras)': 'GATE # का फ़ोटो और सिग्नेचर वाला पेज (IIT Madras)',
    'CUET (UG) # information bulletin (NTA)': 'CUET (UG) # का इन्फ़ॉर्मेशन बुलेटिन (NTA)',
    'UGC NET December # information bulletin (NTA)': 'UGC NET दिसंबर # का इन्फ़ॉर्मेशन बुलेटिन (NTA)',
    'CTET September # information bulletin (CBSE)': 'CTET सितंबर # का इन्फ़ॉर्मेशन बुलेटिन (CBSE)',
    'Not confirmed. The figures come from exam guides that quote the notice, because the notice itself could not be opened.':
      'पुष्टि नहीं हुई है। ये आँकड़े उन एग्ज़ाम गाइड से लिए गए हैं जो नोटिस का हवाला देती हैं, क्योंकि असली नोटिस खुल नहीं पाया।',
    'Not confirmed. The figures come from exam guides that quote the notice, because the notice itself could not be opened. The photo card uses older limits.':
      'पुष्टि नहीं हुई है। ये आँकड़े उन एग्ज़ाम गाइड से लिए गए हैं जो नोटिस का हवाला देती हैं, क्योंकि असली नोटिस खुल नहीं पाया। फ़ोटो वाले कार्ड में पुरानी लिमिट हैं।',
    'Not confirmed. The figures come from exam guides that quote the notice, because the notice itself could not be opened. They match the IBPS limits, which are confirmed.':
      'पुष्टि नहीं हुई है। ये आँकड़े उन एग्ज़ाम गाइड से लिए गए हैं जो नोटिस का हवाला देती हैं, क्योंकि असली नोटिस खुल नहीं पाया। ये IBPS की लिमिट से मेल खाते हैं, जिनकी पुष्टि हो चुकी है।',
    'Yes, all four sizes and KB limits match the scanning guidelines in both notifications.': 'हाँ, चारों साइज़ और KB लिमिट दोनों नोटिफ़िकेशन की स्कैनिंग गाइडलाइन से मेल खाते हैं।',
    'Signature: yes. Photo: no, because the # notice takes the photo live and gives no file limit.':
      'सिग्नेचर: हाँ। फ़ोटो: नहीं, क्योंकि # के नोटिस में फ़ोटो लाइव ली जाती है और फ़ाइल की कोई लिमिट नहीं दी गई है।',
    'Yes for the passport photo, signature and finger impressions. The postcard photo limit is from exam guides.':
      'पासपोर्ट फ़ोटो, सिग्नेचर और उँगलियों के निशान के लिए: हाँ। पोस्टकार्ड फ़ोटो की लिमिट एग्ज़ाम गाइड से ली गई है।',
    'Yes for the KB limits, which are the same in the # bulletin. The bulletin gives no size in cm; # × # cm and # × # cm are the usual shapes.':
      'KB लिमिट के लिए: हाँ, # के बुलेटिन में भी यही हैं। बुलेटिन में cm वाला साइज़ नहीं दिया गया है; # × # cm और # × # cm आम तौर पर चलने वाले आकार हैं।',
    'Yes, against the GATE # page.': 'हाँ, GATE # के पेज से मिलाकर देखा है।',
    'Yes for the CUET UG KB limits. CUET PG was not checked. The bulletin gives no size in cm.':
      'CUET UG की KB लिमिट के लिए: हाँ। CUET PG की जाँच नहीं की गई। बुलेटिन में cm वाला साइज़ नहीं दिया गया है।',
    'Yes for the KB limits. The size in cm is the usual shape for NTA forms.': 'KB लिमिट के लिए: हाँ। cm वाला साइज़ NTA के फ़ॉर्म में आम तौर पर चलने वाला आकार है।',
    'Yes, both sizes and KB limits.': 'हाँ, दोनों साइज़ और KB लिमिट।',

    // Step 1: notes of each preset
    'SSC takes your photo live through the webcam or the app, so the signature is normally the only image you upload.':
      'SSC आपकी फ़ोटो वेबकैम या ऐप से लाइव लेता है, इसलिए आम तौर पर आपको सिर्फ़ सिग्नेचर की इमेज अपलोड करनी होती है।',
    'The notice is reported to give about # × # cm in the main text and about # × # cm in an annexure. Change the width if the form asks for # cm.':
      'बताया जाता है कि नोटिस के मुख्य हिस्से में साइज़ करीब # × # cm है और एनेक्सचर (annexure) में करीब # × # cm। अगर फ़ॉर्म # cm माँगे तो चौड़ाई बदल दें।',
    'The # rules ask for three signatures in one image, placed one below the other.': '# के नियमों में एक ही इमेज में एक के नीचे एक तीन सिग्नेचर माँगे गए हैं।',
    'The photo must match the live photo taken while you apply.': 'यह फ़ोटो आवेदन के समय ली गई लाइव फ़ोटो से मिलनी चाहिए।',
    'NDA and NA applications go through the UPSC portal, so this preset uses the UPSC upload limits.': 'NDA और NA के आवेदन UPSC के पोर्टल से होते हैं, इसलिए यहाँ UPSC की अपलोड लिमिट ली गई हैं।',
    'Guides to the NDA (II) # notice say three signatures in one image. Check whether your notice asks for one or three.':
      'NDA (II) # के नोटिस की गाइड में एक इमेज में तीन सिग्नेचर बताए गए हैं। देख लें कि आपके नोटिस में एक माँगा है या तीन।',
    'IBPS forms also take a live webcam photo. That is captured in the form itself.': 'IBPS के फ़ॉर्म में वेबकैम से लाइव फ़ोटो भी ली जाती है। वह फ़ॉर्म के अंदर ही खिंचती है।',
    'The photo should be # × # cm in print; # × # px is the preferred upload size.': 'प्रिंट में फ़ोटो # × # cm की होनी चाहिए; अपलोड के लिए # × # px साइज़ बेहतर माना गया है।',
    'Guides give the same limits for SBI PO and Clerk forms. Check the SO advertisement for your post.':
      'गाइड में SBI PO और क्लर्क के फ़ॉर्म की लिमिट एक जैसी हैं। SO के लिए अपनी पोस्ट का विज्ञापन देख लें।',
    'The thumb impression and declaration are separate files, so prepare all four before you start.':
      'अंगूठे का निशान और डिक्लेरेशन अलग-अलग फ़ाइलें हैं, इसलिए फ़ॉर्म शुरू करने से पहले चारों तैयार कर लें।',
    'The signature box size differs by notice: # × # mm for NTPC (CEN #/#) and # × # mm for Station Master (CEN #/#). Change the width to match yours.':
      'सिग्नेचर बॉक्स का साइज़ हर नोटिस में अलग है: # × # mm NTPC (CEN #/#) के लिए, और # × # mm Station Master (CEN #/#) के लिए। चौड़ाई अपने नोटिस के हिसाब से बदल लें।',
    'The photo card uses #–# KB as a middle value, because older notices gave different ranges.':
      'फ़ोटो वाले कार्ड में बीच का साइज़ #–# KB रखा गया है, क्योंकि पुराने नोटिस में अलग-अलग लिमिट दी गई थीं।',
    'This is for Railway Recruitment Board forms. For IBPS RRB (regional rural banks) use the IBPS resizer.':
      'यह रेलवे भर्ती बोर्ड के फ़ॉर्म के लिए है। IBPS RRB (क्षेत्रीय ग्रामीण बैंक) के लिए IBPS वाला रिसाइज़र इस्तेमाल करें।',
    'The form also captures a live photo. The # upload list does not include a postcard photo, but the bulletin tells candidates to keep postcard size prints.':
      'फ़ॉर्म में लाइव फ़ोटो भी ली जाती है। # की अपलोड लिस्ट में पोस्टकार्ड फ़ोटो नहीं है, लेकिन बुलेटिन में उम्मीदवारों को पोस्टकार्ड साइज़ के प्रिंट अपने पास रखने को कहा गया है।',
    'Earlier cycles used #–# KB or #–# KB for the signature. A file of #–# KB fits all of them.':
      'पिछले सालों में सिग्नेचर की लिमिट #–# KB या #–# KB थी। #–# KB की फ़ाइल इन सब में चल जाती है।',
    'Only the KB limits are fixed for the fingerprint sheet. The pixel size here is a practical default.':
      'उँगलियों के निशान की शीट के लिए सिर्फ़ KB लिमिट तय है। यहाँ जो पिक्सेल साइज़ है, वह हमने अपनी तरफ़ से एक ठीक-ठाक साइज़ रखा है।',
    'Some guides still quote #–# KB for the signature. A file of #–# KB satisfies both.': 'कुछ गाइड में अब भी सिग्नेचर के लिए #–# KB लिखा है। #–# KB की फ़ाइल दोनों में चल जाती है।',
    'The form also captures a live photo.': 'फ़ॉर्म में लाइव फ़ोटो भी ली जाती है।',
    'JEE Advanced has its own form and may use other limits.': 'JEE Advanced का फ़ॉर्म अलग होता है और उसकी लिमिट भी अलग हो सकती है।',
    'The photo width divided by its height must be between # and #.': 'फ़ोटो की चौड़ाई को ऊँचाई से भाग देने पर जवाब # और # के बीच आना चाहिए।',
    'The signature must be # to # times as wide as it is tall.': 'सिग्नेचर की चौड़ाई उसकी ऊँचाई की # से # गुना होनी चाहिए।',
    'Earlier CUET cycles listed #–# KB for the signature. If your bulletin still says so, set the maximum to #.':
      'पिछले सालों के CUET में सिग्नेचर की लिमिट #–# KB थी। अगर आपके बुलेटिन में अब भी यही लिखा है, तो ज़्यादा से ज़्यादा KB # कर दें।',
    'The June # bulletin also mentioned #–# KB for the signature in one place. A file of #–# KB meets both ranges.':
      'जून # के बुलेटिन में एक जगह सिग्नेचर के लिए #–# KB भी लिखा था। #–# KB की फ़ाइल दोनों लिमिट में आ जाती है।',
    'Only JPG or JPEG is accepted. PNG and PDF uploads are a common reason for errors.': 'सिर्फ़ JPG या JPEG चलता है। PNG और PDF अपलोड करने से अक्सर एरर आता है।',

    // Step 2: tips
    'Sign in black or dark blue ink on plain white paper, then crop close to the signature.': 'सादे सफ़ेद काग़ज़ पर काली या गहरी नीली स्याही से सिग्नेचर करें, फिर सिग्नेचर के पास से क्रॉप करें।',
    'SSC now captures the photo live in the application form. Add it only for a form that still asks for a photo file.':
      'SSC अब आवेदन फ़ॉर्म में ही लाइव फ़ोटो लेता है। फ़ोटो सिर्फ़ उस फ़ॉर्म के लिए जोड़ें जिसमें अब भी फ़ोटो की फ़ाइल माँगी जाती है।',
    'The face should fill about three quarters of the photo.': 'फ़ोटो का करीब तीन-चौथाई हिस्सा चेहरे से भरा होना चाहिए।',
    'Sign three times, one below the other, in black ink on plain white paper, then photograph or scan all three together.':
      'सादे सफ़ेद काग़ज़ पर काली स्याही से एक के नीचे एक तीन बार सिग्नेचर करें, फिर तीनों की एक साथ फ़ोटो लें या स्कैन करें।',
    'Sign in black ink on white paper. Signatures in capital letters are normally rejected.':
      'सफ़ेद काग़ज़ पर काली स्याही से सिग्नेचर करें। कैपिटल लेटर में किए गए सिग्नेचर आम तौर पर रिजेक्ट हो जाते हैं।',
    'Use a clear left thumb impression in black or blue ink on white paper.': 'सफ़ेद काग़ज़ पर काली या नीली स्याही से बाएँ अंगूठे का साफ़ निशान लगाएँ।',
    'Write the declaration text from the notification yourself, in English, in running handwriting.':
      'नोटिफ़िकेशन में दिया गया डिक्लेरेशन अपने हाथ से, अंग्रेज़ी में, मिलाकर लिखने वाली (running) लिखावट में लिखें।',
    'Sign in running handwriting in black ink on white paper, not in block letters.':
      'सफ़ेद काग़ज़ पर काली स्याही से, मिलाकर लिखने वाली (running) लिखावट में सिग्नेचर करें, अलग-अलग बड़े अक्षरों में नहीं।',
    'The # RRB notices capture the photo live. Add it for a notice that still asks for a file.':
      '# के RRB नोटिस में फ़ोटो लाइव ली जाती है। फ़ोटो उस नोटिस के लिए जोड़ें जिसमें अब भी फ़ाइल माँगी जाती है।',
    'About #% of the image should be the face, with both ears visible, on a white background.':
      'इमेज के करीब #% हिस्से में चेहरा होना चाहिए, दोनों कान दिखने चाहिए और बैकग्राउंड सफ़ेद होना चाहिए।',
    'Photograph the sheet with your left and right hand finger and thumb impressions as the bulletin shows.':
      'बुलेटिन में दिखाए तरीके से बाएँ और दाएँ हाथ की उँगलियों और अंगूठे के निशान वाली शीट की फ़ोटो लें।',
    'The face should cover #–#% of the photo, on a plain white background.': 'फ़ोटो के #–#% हिस्से में चेहरा होना चाहिए, और बैकग्राउंड सादा सफ़ेद।',
    'Use black or dark blue ink. The signature should cover #–#% of the image.': 'काली या गहरी नीली स्याही इस्तेमाल करें। सिग्नेचर इमेज के #–#% हिस्से में होना चाहिए।',

    // Step 2: photo and signature
    'Add your photo and signature': 'अपनी फ़ोटो और सिग्नेचर जोड़ें',
    'Each picture is cropped, resized and compressed into its limit as soon as you add it.': 'इमेज जोड़ते ही वह क्रॉप होकर सही साइज़ और KB लिमिट में आ जाती है।',
    'This form has no pictures to add. Turn one on in step #.': 'इस फ़ॉर्म में जोड़ने के लिए कोई इमेज नहीं है। स्टेप # में किसी एक पर टिक लगाएँ।',
    'Tap to choose. Pick several files at once and the kit sorts them. Nothing is uploaded.':
      'चुनने के लिए टैप करें। कई फ़ाइलें एक साथ चुनें तो किट उन्हें खुद सही जगह लगा देगी। कुछ भी अपलोड नहीं होता।',
    'Click to choose, or drop several files at once and the kit sorts them. Nothing is uploaded.':
      'चुनने के लिए क्लिक करें, या कई फ़ाइलें एक साथ यहाँ छोड़ें, किट उन्हें खुद सही जगह लगा देगी। कुछ भी अपलोड नहीं होता।',
    'Needs a fix': 'सुधार चाहिए',
    'Only if asked': 'माँगा जाए तभी',
    'Add picture': 'इमेज जोड़ें',
    Pass: 'पास',
    Fail: 'फ़ेल',
    'Drag the box to crop': 'क्रॉप के लिए बॉक्स खींचें',
    'Auto crop': 'ऑटो क्रॉप',
    'Fit to ink': 'स्याही तक',
    Rotate: 'घुमाएँ',
    Replace: 'बदलें',
    'No ink found. Drag the box around it.': 'स्याही नहीं मिली। बॉक्स को खींचकर उसके चारों ओर रखें।',
    'Fit the head, chin to crown, between the dashed lines.': 'ठुड्डी से सिर के ऊपर तक, पूरा सिर टूटी लाइनों के बीच रखें।',
    Adjust: 'सेटिंग',
    'Make the background white': 'बैकग्राउंड सफ़ेद करें',
    'Background strength': 'बैकग्राउंड कितना हटाना है',
    'Higher removes more of the wall. Lower protects hair and clothes.': 'बढ़ाने पर दीवार ज़्यादा हटेगी। घटाने पर बाल और कपड़े बचे रहेंगे।',
    'Add a name and date strip': 'नाम और तारीख की पट्टी जोड़ें',
    'Name on the strip': 'पट्टी पर नाम',
    'Date the photo was taken': 'फ़ोटो खींचने की तारीख',
    'Clean the paper to pure white': 'काग़ज़ को एकदम सफ़ेद करें',
    Ink: 'स्याही',
    Original: 'जैसी है',
    Black: 'काली',
    Blue: 'नीली',
    'Keep the crop in the exact shape': 'क्रॉप का आकार फ़ॉर्म के हिसाब से ही रखें',
    'Off adds white margins instead of cutting anything.': 'इसे बंद करने पर कुछ कटेगा नहीं, किनारों पर सफ़ेद जगह जुड़ जाएगी।',
    'Use this picture as': 'यह इमेज किस काम की है',
    'Move to documents': 'यहाँ ले जाएँ: डॉक्यूमेंट',
    'Moved to documents': 'डॉक्यूमेंट में डाल दी गई',

    // Step 2: checks and messages
    Pixels: 'पिक्सेल',
    Light: 'हल्का',
    'Dark or coloured': 'गहरा या रंगीन',
    'up to # KB': '# KB तक',
    '# KB of #–# KB': '# KB (लिमिट #–# KB)',
    '# KB of # KB': '# KB (लिमिट # KB)',
    'The background looks dark or coloured. Turn on “Make the background white”, or take the photo against a white wall.':
      'बैकग्राउंड गहरा या रंगीन लग रहा है। “बैकग्राउंड सफ़ेद करें” चालू करें, या सफ़ेद दीवार के सामने फ़ोटो खींचें।',
    'Even the lowest quality is above # KB at this size. Use fewer pixels or a higher limit in step #.':
      'इस साइज़ पर सबसे कम क्वालिटी में भी फ़ाइल # KB से ऊपर जा रही है। स्टेप # में पिक्सेल घटाएँ या लिमिट बढ़ाएँ।',
    'This needed strong compression, so the picture may look blocky.': 'फ़ाइल को बहुत ज़्यादा दबाना पड़ा, इसलिए तस्वीर थोड़ी फटी हुई दिख सकती है।',
    'The crop is only # px wide and is being enlarged to # px. A closer or larger original will look sharper.':
      'क्रॉप किया हुआ हिस्सा सिर्फ़ # px चौड़ा है और उसे बड़ा करके # px किया जा रहा है। ज़्यादा पास से ली गई या बड़ी फ़ोटो लगाएँ तो नतीजा ज़्यादा साफ़ आएगा।',
    'Type your name below to add it to the strip.': 'पट्टी में नाम जोड़ने के लिए नीचे अपना नाम लिखें।',
    'The picture needs only # KB, so an invisible comment was added to reach the minimum size. The picture is unchanged.':
      'इमेज सिर्फ़ # KB की बनी, इसलिए कम से कम साइज़ पूरा करने के लिए फ़ाइल में एक न दिखने वाला कमेंट जोड़ा गया है। तस्वीर में कोई बदलाव नहीं हुआ।',
    'Enter a width and height greater than zero in step #.': 'स्टेप # में चौड़ाई और ऊँचाई शून्य से ज़्यादा भरें।',
    'That size is smaller than # pixels. Check the unit in step #.': 'यह साइज़ # पिक्सेल से भी छोटा है। स्टेप # में यूनिट देख लें।',
    'That size is above # pixels. Check the unit and DPI in step #.': 'यह साइज़ # पिक्सेल से ऊपर है। स्टेप # में यूनिट और DPI देख लें।',
    'Enter the maximum file size in KB in step #.': 'स्टेप # में फ़ाइल का ज़्यादा से ज़्यादा साइज़ KB में भरें।',
    'The minimum KB is larger than the maximum KB. Correct it in step #.': 'कम से कम KB, ज़्यादा से ज़्यादा KB से बड़ा है। इसे स्टेप # में ठीक करें।',

    // Files waiting to be sorted
    'Only pictures and PDFs can be added here.': 'यहाँ सिर्फ़ इमेज और PDF जोड़ी जा सकती हैं।',
    'What are these files?': 'ये फ़ाइलें क्या हैं?',
    'We made a guess. Correct it if needed, then place them.': 'हमने अंदाज़ा लगाया है। ग़लत हो तो ठीक कर दें, फिर इन्हें जगह पर लगाएँ।',
    'Place # file': '# फ़ाइल लगाएँ',
    'Place # files': '# फ़ाइलें लगाएँ',
    Document: 'डॉक्यूमेंट',
    'Two files had the same choice. Sort the ones that are left.': 'दो फ़ाइलों के लिए एक ही जगह चुनी गई थी। बची हुई फ़ाइलों की जगह फिर से चुनें।',

    // Step 3: documents
    'Add your documents': 'अपने डॉक्यूमेंट जोड़ें',
    'Skip this step if your form takes only pictures. Document limits are not part of the exam presets, so copy them from your form.':
      'अगर फ़ॉर्म में सिर्फ़ फ़ोटो और सिग्नेचर लगते हैं तो यह स्टेप छोड़ दें। डॉक्यूमेंट की लिमिट एग्ज़ाम के साथ पहले से नहीं भरी है, इसलिए अपने फ़ॉर्म से देखकर भरें।',
    'Save documents as': 'डॉक्यूमेंट इसमें सेव करें',
    Under: 'ज़्यादा से ज़्यादा',
    'Limit in KB': 'लिमिट (KB में)',
    'Apply to every document': 'सभी डॉक्यूमेंट पर लागू करें',
    'Add marksheets, ID and certificates': 'मार्कशीट, ID और सर्टिफ़िकेट जोड़ें',
    'Photos or PDFs, several at once. Each file becomes its own document.': 'फ़ोटो या PDF, कई एक साथ। हर फ़ाइल का अलग डॉक्यूमेंट बनेगा।',
    'Page #': 'पेज #',
    'Rotate page #': 'पेज # घुमाएँ',
    'Remove page #': 'पेज # हटाएँ',
    'Add pages': 'पेज जोड़ें',
    'Join with the one above': 'ऊपर वाले में मिलाएँ',
    'What is it?': 'यह क्या है?',
    'Document name': 'डॉक्यूमेंट का नाम',
    'For example, NCC certificate': 'जैसे NCC सर्टिफ़िकेट',
    'Save as': 'इसमें सेव करें',
    Colour: 'कलर',
    Greyscale: 'ग्रेस्केल',
    'Clean scan': 'साफ़ स्कैन',
    'Fitting it into the limit…': 'लिमिट में ला रहे हैं…',
    '# page': '# पेज',
    '# pages': '# पेज',
    'PDF, # page': 'PDF, # पेज',
    'PDF, # pages': 'PDF, # पेज',
    'JPG, # file': 'JPG, # फ़ाइल',
    'JPG, # files': 'JPG, # फ़ाइलें',
    'largest # KB of # KB': 'सबसे बड़ी # KB (लिमिट # KB)',
    'Already under your limit, so the PDF is kept exactly as it is.': 'यह पहले से लिमिट के अंदर है, इसलिए PDF को वैसा ही रखा गया है।',
    'The pages were reduced a lot. Open the file and check that small text is readable.': 'पेज का साइज़ बहुत घटाना पड़ा। फ़ाइल खोलकर देख लें कि छोटे अक्षर पढ़े जा रहे हैं या नहीं।',
    'Enter a limit of at least # KB.': 'कम से कम # KB की लिमिट भरें।',
    'Use # pages or fewer in one document.': 'एक डॉक्यूमेंट में # या उससे कम पेज रखें।',
    '# page cannot fit in # KB and stay readable. Raise the limit or use fewer pages.': '# पेज पढ़ने लायक रखते हुए # KB में नहीं आ सकता। लिमिट बढ़ाएँ या पेज कम करें।',
    '# pages cannot fit in # KB and stay readable. Raise the limit or use fewer pages.': '# पेज पढ़ने लायक रखते हुए # KB में नहीं आ सकते। लिमिट बढ़ाएँ या पेज कम करें।',
    'Page # cannot fit in # KB and stay readable. Raise the limit.': 'पेज # पढ़ने लायक रखते हुए # KB में नहीं आ सकता। लिमिट बढ़ाएँ।',

    // Step 4: check and download
    'Check and download': 'जाँचें और डाउनलोड करें',
    'Nothing to download yet': 'अभी डाउनलोड करने के लिए कुछ नहीं है',
    'Finishing your files…': 'आपकी फ़ाइलें तैयार हो रही हैं…',
    'All limits are met': 'सभी फ़ाइलें लिमिट के अंदर हैं',
    'Every file passes': 'सभी फ़ाइलें पास हैं',
    '# of # files pass': '#/# फ़ाइलें पास',
    'Add your photo and signature in step # first.': 'पहले स्टेप # में अपनी फ़ोटो और सिग्नेचर जोड़ें।',
    '# file, clearly named and inside the limits.': '# फ़ाइल, साफ़ नाम के साथ और लिमिट के अंदर।',
    '# files, clearly named and inside the limits.': '# फ़ाइलें, साफ़ नाम के साथ और लिमिट के अंदर।',
    'Open the file marked Check before you upload.': 'जिस फ़ाइल पर “जाँचें” लिखा है, उसे अपलोड करने से पहले खोलकर देख लें।',
    'Open the # files marked Check before you upload.': 'जिन # फ़ाइलों पर “जाँचें” लिखा है, उन्हें अपलोड करने से पहले खोलकर देख लें।',
    'Download everything': 'सब कुछ डाउनलोड करें',
    'Making the ZIP…': 'ZIP बन रही है…',
    'Pixels or pages': 'पिक्सेल या पेज',
    Limit: 'लिमिट',
    'Limit #–# KB': 'लिमिट #–# KB',
    'Limit # KB': 'लिमिट # KB',
    'Limit Not set': 'लिमिट तय नहीं',
    'Not set': 'तय नहीं',
    Missing: 'बाकी है',
    Skipped: 'छोड़ा गया',
    'Not added yet': 'अभी नहीं जोड़ा गया',
    'Only some notices ask for this': 'यह सिर्फ़ कुछ नोटिस में माँगा जाता है',
    Add: 'जोड़ें',
    'File names start with': 'फ़ाइलों के नाम की शुरुआत',
    'No prefix': 'कुछ नहीं',
    'For example your name or registration number': 'जैसे आपका नाम या रजिस्ट्रेशन नंबर',
    'Limits confirmed.': 'लिमिट की पुष्टि हुई है।',
    'Partly confirmed.': 'कुछ हद तक पुष्टि हुई है।',
    'Not confirmed.': 'पुष्टि नहीं हुई है।',
    'Your own limits.': 'आपकी अपनी लिमिट।',
    'Before you upload, compare these limits with the official notification. Pass means the file meets the limits set in step #.':
      'अपलोड करने से पहले ये लिमिट आधिकारिक नोटिफ़िकेशन से मिला लें। “पास” का मतलब है कि फ़ाइल स्टेप # में तय लिमिट पर खरी है।',
  },
} satisfies ToolText;
