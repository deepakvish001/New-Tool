import type { ToolText } from '../../types';

type Pair = readonly [en: string, hi: string];
/** Sentences that are put together from a few fixed parts: every combination becomes one entry. */
const combine = (list: readonly Pair[]): Record<string, string> => Object.fromEntries(list);

const SIZES = ['KB', 'MB'];
const STEPS: { name: Pair; states: Pair[] }[] = [
  { name: ['Your details', 'आपकी जानकारी'], states: [['# to fill', '# भरना बाकी'], ['Sample text', 'नमूने का टेक्स्ट'], ['Complete', 'पूरा']] },
  {
    name: ['Resume and letter', 'रिज़्यूमे और लेटर'],
    states: ([['Classic', 'क्लासिक'], ['Sidebar', 'साइडबार'], ['Header band', 'हेडर पट्टी']] as Pair[]).flatMap(([en, hi]): Pair[] => [[en, hi], [`${en}, no letter`, `${hi}, लेटर नहीं`]]),
  },
  {
    name: ['Certificates', 'सर्टिफ़िकेट'],
    states: [['Optional', 'ज़रूरी नहीं'], ['Add again', 'फिर से जोड़ें'], ['# file', '# फ़ाइल'], ['# files', '# फ़ाइलें'], ['None added', 'कोई नहीं जोड़ा']],
  },
  { name: ['Check', 'जाँच'], states: [['# to fix', '# ठीक करना है'], ['# to look at', '# देख लें'], ['All clear', 'सब ठीक है']] },
  { name: ['Download and send', 'डाउनलोड करें और भेजें'], states: [['Downloaded', 'डाउनलोड हो गया']] },
];

/** Titles in the list of checks. The button beside each one is read out as "Edit: title". */
const OVER: Pair[] = SIZES.flatMap((u): Pair[] => [
  [`Complete application over # ${u}`, `पूरी PDF # ${u} से बड़ी है`],
  [`Resume over # ${u}`, `रिज़्यूमे # ${u} से बड़ा है`],
  [`Cover letter over # ${u}`, `कवर लेटर # ${u} से बड़ा है`],
  [`# files over # ${u}`, `# फ़ाइलें # ${u} से बड़ी हैं`],
  [`{x} over # ${u}`, `{x}: # ${u} से बड़ी फ़ाइल`],
]);
const CHECKS: { button: Pair; titles: Pair[] }[] = [
  {
    button: ['Edit', 'बदलें'],
    titles: [
      ['Sample text is still in the form', 'फ़ॉर्म में अभी नमूने का टेक्स्ट बचा है'],
      ['The phone number looks wrong', 'फ़ोन नंबर सही नहीं लग रहा'],
      ['The email address looks wrong', 'ईमेल पता सही नहीं लग रहा'],
      ['Resume is # page', 'रिज़्यूमे # पेज का है'],
      ['Resume is # pages', 'रिज़्यूमे # पेज का है'],
      ['Cover letter is # pages', 'कवर लेटर # पेज का है'],
      ['The letter does not mention {x} or {x}', 'लेटर में {x} या {x} का ज़िक्र नहीं है'],
      ['The letter does not mention {x}', 'लेटर में {x} का ज़िक्र नहीं है'],
    ],
  },
  {
    button: ['Add', 'जोड़ें'],
    titles: [
      ['Your name is missing', 'आपका नाम नहीं भरा है'],
      ['Phone number is missing', 'फ़ोन नंबर नहीं भरा है'],
      ['Email address is missing', 'ईमेल पता नहीं भरा है'],
      ['The job you are applying for is missing', 'किस नौकरी के लिए आवेदन है, यह नहीं भरा है'],
      ['The company name is missing', 'कंपनी का नाम नहीं भरा है'],
      ['No work experience or education yet', 'अभी न काम का अनुभव भरा है, न पढ़ाई'],
      ['# job without dates', '# नौकरी में तारीख नहीं है'],
      ['# jobs without dates', '# नौकरियों में तारीख नहीं है'],
      ['Your photo has to be added again', 'आपको अपनी फ़ोटो फिर से जोड़नी होगी'],
      ['# certificate from last time is not in your files', 'पिछली बार का # सर्टिफ़िकेट आपकी फ़ाइलों में नहीं है'],
      ['# certificates from last time are not in your files', 'पिछली बार के # सर्टिफ़िकेट आपकी फ़ाइलों में नहीं हैं'],
      ['No certificates added', 'कोई सर्टिफ़िकेट नहीं जोड़ा'],
    ],
  },
  { button: ['Files', 'फ़ाइलें'], titles: [['The files could not be made', 'फ़ाइलें नहीं बन पाईं']] },
  {
    button: ['Change limit', 'लिमिट बदलें'],
    titles: [['File size', 'फ़ाइल साइज़'], ...SIZES.map((u): Pair => [`Every file is under # ${u}`, `हर फ़ाइल # ${u} से कम है`]), ...OVER],
  },
];

/** "Replace or clear: name, phone, email." The usual ways the list shrinks while a sample is being replaced. */
const LEFT: Pair[] = [
  ['company', 'कंपनी'], ['reason for applying', 'यह कंपनी क्यों'], ['name', 'नाम'], ['phone', 'फ़ोन'],
  ['email', 'ईमेल'], ['summary', 'अपने बारे में'], ['work experience', 'काम का अनुभव'], ['education', 'पढ़ाई'],
];
const sampleLists = (): Pair[] => {
  const out: Pair[] = [];
  const add = (p: Pair[]) => out.push([`Replace or clear: ${p.map((x) => x[0]).join(', ')}.`, `इन्हें बदलें या मिटाएँ: ${p.map((x) => x[1]).join(', ')}।`]);
  for (const all of [LEFT, LEFT.filter((x) => x[0] !== 'reason for applying')])
    for (let a = 0; a < all.length; a++) {
      for (let b = a + 1; b <= all.length; b++) add(all.slice(a, b));
      for (let b = a + 2; b < all.length; b++) add([all[a], all[b]]);
    }
  return out;
};

const PAGES: Pair[] = [['# page', '# पेज'], ['# pages', '# पेज']];
const NOTES: Pair[] = [
  ['Pictures reduced to # dpi to fit', 'लिमिट में लाने के लिए तस्वीरें # dpi तक घटाई गईं'],
  ['Pictures were reduced a lot to fit. Open it and check that the small print is readable.', 'लिमिट में लाने के लिए तस्वीरें काफ़ी घटानी पड़ीं। फ़ाइल खोलकर देख लें कि छोटे अक्षर पढ़े जा रहे हैं।'],
];
const stop = (s: string, end: string) => (/[.।]$/.test(s) ? s : s + end);

export default {
  name: 'जॉब एप्लीकेशन किट',
  description: 'अपनी जानकारी एक बार भरें और एक जैसे स्टाइल का रिज़्यूमे, कवर लेटर, सभी सर्टिफ़िकेट की एक PDF और ईमेल पाएँ, भेजने के लिए तैयार।',
  steps: [
    'अपनी जानकारी और जो नौकरी चाहिए, वह लिखें। हिंदी या अंग्रेज़ी के नमूने से देख सकते हैं कि यह कैसा दिखेगा।',
    'रिज़्यूमे और लेटर के लिए तीन में से एक लेआउट चुनें और तैयार टेक्स्ट को अपने हिसाब से बदलें।',
    'सर्टिफ़िकेट PDF या फ़ोटो के रूप में जोड़ें और उन्हें सही क्रम में लगाएँ।',
    'जाँच देख लें, फिर एक PDF या सब कुछ ZIP में डाउनलोड करें और ईमेल कॉपी करें।',
  ],
  about:
    'नौकरी के आवेदन में आम तौर पर चार-पाँच अलग चीज़ें लगती हैं: रिज़्यूमे, लेटर, स्कैन किए हुए सर्टिफ़िकेट, पोर्टल के हिसाब से छोटी फ़ाइल और एक छोटा ईमेल। यह किट एक ही फ़ॉर्म से ये सब बना देती है, इसलिए पद, कंपनी का नाम और फ़ोन नंबर हर जगह एक जैसे रहते हैं। लेटर और ईमेल सीधे-सादे ड्राफ़्ट हैं, जो सिर्फ़ आपकी लिखी जानकारी से बनते हैं, और आप हर लाइन बदल सकते हैं। आपका लिखा टेक्स्ट आपके ब्राउज़र में सेव रहता है, जबकि फ़ोटो और सर्टिफ़िकेट सिर्फ़ पेज बंद करने तक मेमोरी में रहते हैं। कुछ भी अपलोड नहीं होता।',
  faq: [
    {
      q: 'अपना आवेदन 2 MB से कम में कैसे लाऊँ?',
      a: 'आख़िरी स्टेप में लिमिट चुनें। स्कैन और फ़ोटो धीरे-धीरे उतने ही घटाए जाते हैं जितनी ज़रूरत हो, और हर फ़ाइल के साथ दिखता है कि वह लिमिट में है या नहीं। रिज़्यूमे और लेटर का अंग्रेज़ी टेक्स्ट हमेशा साफ़ रहता है और सिलेक्ट किया जा सकता है। अगर तस्वीरें बहुत ज़्यादा घटानी पड़ें, तो किट आपको बताती है कि छोटे अक्षर पढ़े जा रहे हैं या नहीं, यह देख लें।',
    },
    {
      q: 'क्या शब्दों की तुलना से ATS स्कोर मिलता है?',
      a: 'नहीं। कंपनी के बाहर कोई नहीं जानता कि उसका सॉफ़्टवेयर लोगों को किस तरह रैंक करता है, इसलिए ऐसा स्कोर मनगढ़ंत होगा। किट नौकरी के विज्ञापन के शब्द निकालकर दिखाती है कि कौन से शब्द आपके रिज़्यूमे में हैं, कौन से सिर्फ़ लेटर में हैं और कौन से कहीं नहीं हैं।',
    },
    {
      q: 'क्या मैं सब कुछ हिंदी में लिख सकता या सकती हूँ?',
      a: 'हाँ। हिंदी में लिखेंगे तो हेडिंग, लेटर और ईमेल भी हिंदी में बनेंगे। हिंदी टेक्स्ट PDF में साफ़ तस्वीर के रूप में जाता है, इसलिए लोग उसे पढ़ और प्रिंट कर सकते हैं, लेकिन रिज़्यूमे छाँटने वाले सॉफ़्टवेयर उसमें कुछ खोज नहीं सकते।',
    },
    {
      q: 'क्या साझा कंप्यूटर या साइबर कैफ़े में इसे इस्तेमाल करना सुरक्षित है?',
      a: 'आपका टेक्स्ट उसी ब्राउज़र में रहता है ताकि आप बाद में काम आगे बढ़ा सकें। काम पूरा होने पर उसे मिटाने के लिए "नए सिरे से" दबाएँ। सर्टिफ़िकेट और आपकी फ़ोटो कभी सेव नहीं होते।',
    },
    {
      q: 'ऑनलाइन पोर्टल के लिए कौन सा लेआउट चुनूँ?',
      a: 'क्लासिक। इसमें एक ही कॉलम और सादी हेडिंग हैं, जिन्हें सॉफ़्टवेयर सबसे भरोसे से पढ़ता है। साइडबार या हेडर पट्टी तब चुनें जब फ़ाइल कोई इंसान खोलेगा।',
    },
  ],
  keywords: [
    'जॉब एप्लीकेशन', 'नौकरी के लिए आवेदन', 'नौकरी के लिए रिज़्यूमे', 'रिज्यूम और कवर लेटर', 'बायोडाटा बनाना', 'सर्टिफिकेट की एक पीडीएफ', 'सभी डॉक्यूमेंट एक PDF में', 'नौकरी के लिए ईमेल कैसे लिखें',
    'job ke liye apply kaise kare', 'naukri ke liye resume', 'job application kaise likhe', 'resume aur cover letter kaise banaye', 'certificate ek pdf me kaise kare', 'documents ek pdf me', 'job email kaise likhe', 'fresher job application', 'resume 2 mb se kam',
  ],
  ui: {
    // Steps at the top
    Steps: 'स्टेप',
    Details: 'जानकारी',
    Files: 'फ़ाइलें',
    Send: 'भेजें',
    ...combine(STEPS.flatMap(({ name, states }, i): Pair[] => [
      name,
      ...states,
      [`Step #: ${name[0]}`, `स्टेप #: ${name[1]}`],
      ...states.map(([en, hi]): Pair => [`Step #: ${name[0]}, ${en}`, `स्टेप #: ${name[1]}, ${hi}`]),
      ...(i ? [[`Next: ${name[0]}`, `आगे: ${name[1]}`] as const] : []),
    ])),
    Back: 'पीछे',
    Next: 'आगे',
    'Start over': 'नए सिरे से',
    'Fill this in once. Your resume, letter and email are all written from it.': 'यह एक बार भर दें। आपका रिज़्यूमे, लेटर और ईमेल, सब इसी से बनेंगे।',
    'Pick a layout for both and edit any wording you like.': 'दोनों के लिए एक लेआउट चुनें और जो टेक्स्ट चाहें, बदल लें।',
    'Add mark sheets, certificates or ID proof, then set the order of the final PDF.': 'मार्कशीट, सर्टिफ़िकेट या पहचान पत्र जोड़ें, फिर फ़ाइनल PDF का क्रम तय करें।',
    'See what an employer would notice before you send it.': 'भेजने से पहले देख लें कि कंपनी की नज़र किन बातों पर जाएगी।',
    'Your files, each with its size, and a message to go with them.': 'आपकी फ़ाइलें, हर एक का साइज़ और साथ में भेजने के लिए एक मैसेज।',
    'Your text is saved in this browser. Files are not kept after you close the page.': 'आपका टेक्स्ट इस ब्राउज़र में सेव है। पेज बंद करने के बाद फ़ाइलें नहीं रहतीं।',

    // Step 1: details
    'I have work experience': 'मुझे काम का अनुभव है',
    'This is my first job': 'यह मेरी पहली नौकरी है',
    'Try it with a sample:': 'नमूने से देखें:',
    'Sample added. Replace it with your own details before you send anything.': 'नमूना जुड़ गया। कुछ भी भेजने से पहले इसकी जगह अपनी जानकारी भरें।',
    'The job': 'नौकरी',
    'Job you are applying for': 'किस नौकरी के लिए आवेदन है',
    'Accounts Executive': 'जैसे Accounts Executive',
    Company: 'कंपनी',
    'Name of the employer': 'कंपनी का नाम',
    'Make the letter personal': 'लेटर को अपना बनाएँ',
    Optional: 'ज़रूरी नहीं',
    'Name of the person hiring': 'भर्ती करने वाले का नाम',
    'Ms Rao': 'जैसे Ms Rao',
    'Company city': 'कंपनी का शहर',
    'Where you found the job': 'नौकरी का पता कहाँ से चला',
    'LinkedIn, a friend, your careers page': 'जैसे LinkedIn, दोस्त, करियर पेज',
    'When you can join': 'कब जॉइन कर सकते हैं',
    'within # days': 'जैसे within # days',
    'Why this company?': 'यह कंपनी क्यों?',
    'One honest sentence. It goes into your cover letter.': 'सच्चे मन से एक लाइन लिखें। यह आपके कवर लेटर में जाएगी।',
    You: 'आप',
    'Full name': 'पूरा नाम',
    'Title under your name': 'आपके नाम के नीचे लिखा पद',
    'Accounts Assistant': 'जैसे Accounts Assistant',
    'If empty, the job you are applying for is used.': 'खाली छोड़ें तो वही पद आएगा जिसके लिए आवेदन कर रहे हैं।',
    'Enter # to # digits.': '# से # अंक लिखें।',
    'This does not look like an email address.': 'यह ईमेल पता सही नहीं लग रहा।',
    City: 'शहर',
    'Profile or website (optional)': 'प्रोफ़ाइल या वेबसाइट (चाहें तो)',
    'Photo (optional)': 'फ़ोटो (चाहें तो)',
    'Your photo': 'आपकी फ़ोटो',
    'Add photo': 'फ़ोटो जोड़ें',
    'Change photo': 'फ़ोटो बदलें',
    'Only if the employer asks for one': 'सिर्फ़ तब, जब कंपनी माँगे',
    'Photos are not stored. Add it again.': 'फ़ोटो सेव नहीं होती। इसे फिर से जोड़ें।',
    'Not needed': 'ज़रूरत नहीं',
    'This picture could not be opened. Use a JPG or PNG file.': 'यह फ़ोटो नहीं खुल पाई। JPG या PNG फ़ाइल लगाएँ।',
    Skills: 'स्किल',
    'Skills, separated by commas': 'स्किल, कॉमा लगाकर लिखें',
    'Tally, Excel, GST returns': 'जैसे Tally, Excel, GST returns',
    'Languages you speak': 'आप कौन सी भाषाएँ बोलते हैं',
    'Hindi, English': 'जैसे Hindi, English',
    'Courses and awards, one per line': 'कोर्स और अवॉर्ड, हर लाइन में एक',
    Summary: 'अपने बारे में',
    'Two or three sentences at the top of your resume': 'रिज़्यूमे में सबसे ऊपर आने वाली दो-तीन लाइनें',
    'What you do, how long you have done it and what you are good at': 'आप क्या काम करते हैं, कब से करते हैं और किस काम में अच्छे हैं',
    'Write it from my details': 'मेरी जानकारी से लिख दें',
    'Fill in a job, education or skills first.': 'पहले नौकरी, पढ़ाई या स्किल भरें।',
    'Work experience, newest first': 'काम का अनुभव, सबसे नया पहले',
    'Internships or part-time work (optional)': 'इंटर्नशिप या पार्ट-टाइम काम (चाहें तो)',
    'Your role': 'आपका पद',
    Dates: 'कब से कब तक',
    'Jan # – Present': 'जैसे Jan # – Present',
    'What you did, one point per line': 'आपने क्या काम किया, हर लाइन में एक बात',
    'Prepared # invoices a month': 'जैसे Prepared # invoices a month',
    'Add another job': 'एक और नौकरी जोड़ें',
    'Education, highest first': 'पढ़ाई, सबसे ऊँची पहले',
    'Degree or class': 'डिग्री या क्लास',
    'College or school': 'कॉलेज या स्कूल',
    'Marks (optional)': 'नंबर (चाहें तो)',
    'Add education': 'पढ़ाई जोड़ें',
    'Projects (optional)': 'प्रोजेक्ट (चाहें तो)',
    Project: 'प्रोजेक्ट',
    'Link or your part in it': 'लिंक या उसमें आपका काम',
    'Details, one point per line': 'जानकारी, हर लाइन में एक बात',
    'Add project': 'प्रोजेक्ट जोड़ें',
    ...combine(([['job', 'नौकरी'], ['education', 'पढ़ाई'], ['project', 'प्रोजेक्ट']] as const).flatMap(([en, hi]): Pair[] => [
      [`${en[0].toUpperCase()}${en.slice(1)} #`, `${hi} #`],
      [`Move ${en} # up`, `${hi} # को ऊपर करें`],
      [`Move ${en} # down`, `${hi} # को नीचे करें`],
      [`Remove ${en} #`, `${hi} # हटाएँ`],
    ])),

    // Step 2: resume and letter
    Resume: 'रिज़्यूमे',
    'Cover letter': 'कवर लेटर',
    'Layout for both': 'दोनों का लेआउट',
    'One column. Safest for online job portals.': 'एक कॉलम। ऑनलाइन जॉब पोर्टल के लिए सबसे सुरक्षित।',
    'Contact and skills at the side.': 'संपर्क और स्किल साइड में।',
    'Coloured header, two columns.': 'रंगीन हेडर, दो कॉलम।',
    ...combine(([['Ink', 'स्याही नीला'], ['Forest', 'फ़ॉरेस्ट'], ['Plum', 'जामुनी'], ['Ocean', 'समुद्री नीला'], ['Brick', 'ईंट जैसा लाल'], ['Graphite', 'गहरा स्लेटी']] as const).flatMap(([en, hi]): Pair[] => [[en, hi], [`Colour: ${en}`, `रंग: ${hi}`]])),
    'Edit details': 'जानकारी बदलें',
    'Headings in': 'हेडिंग की भाषा',
    'Drafted in': 'ड्राफ़्ट की भाषा',
    'हिन्दी (Hindi)': 'हिन्दी',
    'Include a cover letter': 'कवर लेटर भी रखें',
    To: 'किसके नाम',
    Subject: 'विषय',
    Closing: 'लेटर का अंत',
    'Edited by you, so it no longer follows your details.': 'इसे आपने बदला है, इसलिए जानकारी बदलने पर यह अपने आप नहीं बदलेगा।',
    'Draft it again': 'फिर से ड्राफ़्ट बनाएँ',
    'Full size': 'पूरा साइज़',
    'Open this page as a PDF': 'इसे PDF में खोलें',
    'Your resume is still empty. It fills up as you add your details.': 'आपका रिज़्यूमे अभी खाली है। जैसे-जैसे जानकारी भरेंगे, यह बनता जाएगा।',
    'Fill in my details': 'जानकारी भरें',
    'The cover letter is left out.': 'कवर लेटर शामिल नहीं है।',

    // Step 3: certificates
    'Add certificates (PDF or photo)': 'सर्टिफ़िकेट जोड़ें (PDF या फ़ोटो)',
    'Choose several at once, or drop them here. They stay on your device.': 'एक साथ कई चुनें या यहाँ छोड़ें। ये आपके डिवाइस पर ही रहते हैं।',
    'Opening # file…': '# फ़ाइल खुल रही है…',
    'Opening # files…': '# फ़ाइलें खुल रही हैं…',
    'I do not need them': 'मुझे इनकी ज़रूरत नहीं',
    'Order in the final PDF': 'फ़ाइनल PDF में क्रम',
    'Name of this file': 'इस फ़ाइल का नाम',
    'Drag a row or use the arrows. Photos are placed on their own page. The name you give a file becomes its file name.':
      'लाइन को खींचें या तीर वाले बटन दबाएँ। हर फ़ोटो अपने अलग पेज पर आती है। आप जो नाम देंगे, वही फ़ाइल का नाम बनेगा।',
    'Use the arrows to change the order. Photos are placed on their own page. The name you give a file becomes its file name.':
      'क्रम बदलने के लिए तीर वाले बटन दबाएँ। हर फ़ोटो अपने अलग पेज पर आती है। आप जो नाम देंगे, वही फ़ाइल का नाम बनेगा।',
    'Leave out the cover letter': 'कवर लेटर हटाएँ',
    'Put the cover letter back': 'कवर लेटर वापस जोड़ें',
    ...combine(([['Resume', 'रिज़्यूमे'], ['Cover letter', 'कवर लेटर']] as const).flatMap(([en, hi]): Pair[] => [
      [`Move ${en} up`, `${hi} ऊपर करें`],
      [`Move ${en} down`, `${hi} नीचे करें`],
      [`Preparing ${en}`, `${hi} तैयार हो रहा है`],
      [`Making ${en} smaller`, `${hi} का साइज़ घट रहा है`],
      [`"${en}" could not be added.`, `${hi} नहीं जुड़ पाया।`],
      [`"${en}" could not be added. Your browser ran out of memory for this picture. Use a smaller photo.`, `${hi} नहीं जुड़ पाया। इस तस्वीर के लिए ब्राउज़र की मेमोरी कम पड़ गई। छोटी फ़ोटो लगाएँ।`],
    ])),
    // {x} is the name of an added file.
    'Move {x} up': '{x} को ऊपर करें',
    'Move {x} down': '{x} को नीचे करें',
    'Turn {x}': '{x} को घुमाएँ',
    'Remove {x}': '{x} को हटाएँ',
    'Preparing {x}': '{x} की तैयारी हो रही है',
    'Making {x} smaller': '{x} का साइज़ घट रहा है',
    '"{x}" is already in the list.': '"{x}" पहले से लिस्ट में है।',
    '"{x}" is empty.': '"{x}" खाली फ़ाइल है।',
    '"{x}" is not a PDF file.': '"{x}" PDF फ़ाइल नहीं है।',
    '"{x}" could not be opened. Use a JPG, PNG, WebP or PDF file.': '"{x}" नहीं खुल पाई। JPG, PNG, WebP या PDF फ़ाइल लगाएँ।',
    '"{x}": This file is not a valid PDF or it is damaged.': '"{x}": यह फ़ाइल सही PDF नहीं है या ख़राब हो गई है।',
    '"{x}": Could not read this PDF.': '"{x}": यह PDF पढ़ी नहीं जा सकी।',
    '"{x}": It could not be opened.': '"{x}": यह फ़ाइल नहीं खुल पाई।',
    '"{x}" could not be added. Remove it, or save it again as a PDF or JPG and add the new file.':
      '"{x}" नहीं जुड़ पाई। इसे हटा दें, या फिर से PDF या JPG में सेव करके नई फ़ाइल जोड़ें।',
    'Last time you added # file: {x}. Files are never stored, so please add them again.': 'पिछली बार आपने # फ़ाइल जोड़ी थी: {x}। फ़ाइलें कभी सेव नहीं होतीं, इसलिए इसे फिर से जोड़ें।',
    'Last time you added # files: {x}. Files are never stored, so please add them again.': 'पिछली बार आपने # फ़ाइलें जोड़ी थीं: {x}। फ़ाइलें कभी सेव नहीं होतीं, इसलिए इन्हें फिर से जोड़ें।',
    ...combine(PAGES.flatMap(([en, hi]) => ['B', ...SIZES].flatMap((u): Pair[] => [[`PDF · ${en} · # ${u}`, `PDF · ${hi} · # ${u}`], [`Photo · ${en} · # ${u}`, `फ़ोटो · ${hi} · # ${u}`]]))),
    'Password required': 'पासवर्ड चाहिए',
    Password: 'पासवर्ड',
    'This file is protected. Enter its password to open it. The password never leaves your device.':
      'इस फ़ाइल में पासवर्ड लगा है। खोलने के लिए पासवर्ड लिखें। पासवर्ड आपके डिवाइस से बाहर नहीं जाता।',
    'That password is not correct. Try again.': 'यह पासवर्ड सही नहीं है। फिर से कोशिश करें।',
    'Show password': 'पासवर्ड दिखाएँ',
    Cancel: 'रद्द करें',

    // Step 4: checks
    'Checking your application': 'आपका आवेदन जाँचा जा रहा है',
    'Everything is in place': 'सब कुछ ठीक है',
    '# thing to fix before you send this': 'भेजने से पहले # चीज़ ठीक करें',
    '# things to fix before you send this': 'भेजने से पहले # चीज़ें ठीक करें',
    'Ready to send. # point worth a look': 'भेजने के लिए तैयार। # बात देख लें',
    'Ready to send. # points worth a look': 'भेजने के लिए तैयार। # बातें देख लें',
    'Passed:': 'ठीक है:',
    'To fix:': 'ठीक करें:',
    'Look at:': 'देख लें:',
    ...combine(CHECKS.flatMap(({ button, titles }): Pair[] => [button, ...titles, ...titles.map(([en, hi]): Pair => [`${button[0]}: ${en}`, `${button[1]}: ${hi}`])])),
    ...combine(sampleLists()),
    'Phone number': 'फ़ोन नंबर',
    'Email address': 'ईमेल पता',
    '"{x}" should have # to # digits.': '"{x}" में # से # अंक होने चाहिए।',
    'Check "{x}" for typing mistakes.': 'देख लें कि "{x}" लिखने में कोई गलती तो नहीं है।',
    'Most employers call first.': 'ज़्यादातर कंपनियाँ पहले फ़ोन करती हैं।',
    'It is used in the letter, the subject and the email.': 'यह लेटर, विषय और ईमेल में आता है।',
    'Employers usually ask when you worked there.': 'कंपनियाँ आम तौर पर पूछती हैं कि आपने वहाँ कब काम किया।',
    'One page is right for a first job.': 'पहली नौकरी के लिए एक पेज सही है।',
    'One or two pages is right with work experience.': 'काम का अनुभव हो तो एक या दो पेज सही हैं।',
    'Aim for one page. Shorten older jobs or reduce the text size.': 'एक पेज में लाने की कोशिश करें। पुरानी नौकरियों का टेक्स्ट छोटा करें या टेक्स्ट का साइज़ घटाएँ।',
    'Aim for two pages at most. Shorten older jobs or reduce the text size.': 'ज़्यादा से ज़्यादा दो पेज रखें। पुरानी नौकरियों का टेक्स्ट छोटा करें या टेक्स्ट का साइज़ घटाएँ।',
    'Cover letter fits on one page': 'कवर लेटर एक पेज में आ गया',
    'Shorten the text so that it fits on one page.': 'टेक्स्ट छोटा करें ताकि लेटर एक पेज में आ जाए।',
    'You edited the letter, so it no longer follows your details. Check that it names the right job and company.':
      'लेटर आपने खुद बदला है, इसलिए वह आपकी जानकारी के साथ अपने आप नहीं बदलता। देख लें कि उसमें सही नौकरी और कंपनी का नाम है।',
    'Hindi text is stored as a picture': 'हिंदी टेक्स्ट तस्वीर के रूप में सेव होता है',
    'People can read it normally, but screening software cannot. For a large online portal, also keep an English version.':
      'लोग इसे आराम से पढ़ सकते हैं, लेकिन रिज़्यूमे छाँटने वाले सॉफ़्टवेयर नहीं। बड़े ऑनलाइन पोर्टल के लिए अंग्रेज़ी वाला रिज़्यूमे भी रखें।',
    'Photos are not stored, so it was lost when the page was closed.': 'फ़ोटो सेव नहीं होती, इसलिए पेज बंद होने पर वह हट गई।',
    'Files are not stored when the page is closed. Add them again, or say that you do not need them.':
      'पेज बंद होने पर फ़ाइलें सेव नहीं रहतीं। उन्हें फिर से जोड़ें, या बता दें कि उनकी ज़रूरत नहीं है।',
    '# certificate added, # page': '# सर्टिफ़िकेट जुड़ा, # पेज',
    '# certificate added, # pages': '# सर्टिफ़िकेट जुड़ा, # पेज',
    '# certificates added, # pages': '# सर्टिफ़िकेट जुड़े, # पेज',
    'That is fine unless the employer asked for them.': 'अगर कंपनी ने नहीं माँगे हैं, तो कोई बात नहीं।',
    'Measuring the file size': 'फ़ाइल का साइज़ देखा जा रहा है',
    ...combine(SIZES.flatMap((u): Pair[] => [
      [`The complete PDF is # ${u}.`, `पूरी PDF # ${u} की है।`],
      [`The complete PDF is # ${u}. Leave out a certificate, use the separate files, or choose a larger limit.`, `पूरी PDF # ${u} की है। कोई सर्टिफ़िकेट हटाएँ, अलग-अलग फ़ाइलें भेजें या बड़ी लिमिट चुनें।`],
      ...NOTES.map(([en, hi]): Pair => [`The complete PDF is # ${u}. ${stop(en, '.')}`, `पूरी PDF # ${u} की है। ${stop(hi, '।')}`]),
    ])),
    'Compare with the job advertisement': 'नौकरी के विज्ञापन से मिलाएँ',
    'Text of the advertisement': 'विज्ञापन का टेक्स्ट',
    'Paste the job description here': 'नौकरी की जानकारी (job description) यहाँ पेस्ट करें',
    'Paste the job advertisement above to see which of its words your resume already uses.':
      'नौकरी का विज्ञापन ऊपर पेस्ट करें और देखें कि उसके कौन से शब्द आपके रिज़्यूमे में पहले से हैं।',
    'No distinctive words were found. Paste the full text of the advertisement.': 'कोई खास शब्द नहीं मिला। विज्ञापन का पूरा टेक्स्ट पेस्ट करें।',
    'In your resume (#)': 'आपके रिज़्यूमे में हैं (#)',
    'Only in your letter (#)': 'सिर्फ़ आपके लेटर में हैं (#)',
    'Not in your resume or letter (#)': 'न रिज़्यूमे में हैं, न लेटर में (#)',
    'Add to my skills': 'मेरी स्किल में जोड़ें',
    'Add {x} to my skills': '{x} को मेरी स्किल में जोड़ें',
    'Hide {x}': '{x} को छिपाएँ',
    '"{x}" added to your skills': '"{x}" आपकी स्किल में जुड़ गया',
    'Not relevant, hide it': 'काम का नहीं, छिपाएँ',
    'Press + to add a word to your skills, but only if it is true for you. Press × to hide one that does not matter.':
      'किसी शब्द को अपनी स्किल में जोड़ने के लिए + दबाएँ, लेकिन तभी जब वह आपके बारे में सच हो। जो शब्द काम का न हो, उसे छिपाने के लिए × दबाएँ।',
    'Show # hidden word': '# छिपा हुआ शब्द दिखाएँ',
    'Show # hidden words': '# छिपे हुए शब्द दिखाएँ',
    'This is a plain word comparison, not a score. Forms such as "report" and "reports" count as the same word. Common words are left out.':
      'यह सिर्फ़ शब्दों की सीधी तुलना है, स्कोर नहीं। "report" और "reports" जैसे रूप एक ही शब्द गिने जाते हैं। आम शब्द छोड़ दिए जाते हैं।',

    // Step 5: download and send
    'Your files': 'आपकी फ़ाइलें',
    'Size limit for each file': 'हर फ़ाइल की साइज़ लिमिट',
    'No size limit': 'साइज़ की कोई लिमिट नहीं',
    'Under # KB': '# KB से कम',
    'Under # MB': '# MB से कम',
    'Download everything (ZIP)': 'सब कुछ डाउनलोड करें (ZIP)',
    'Packing…': 'ZIP बन रही है…',
    'The ZIP could not be made': 'ZIP नहीं बन पाई',
    'Preparing your files': 'आपकी फ़ाइलें तैयार हो रही हैं',
    'Joining the pages': 'पेज जोड़े जा रहे हैं',
    Done: 'हो गया',
    'The files could not be made.': 'फ़ाइलें नहीं बन पाईं।',
    ...combine(PAGES),
    ...combine(PAGES.flatMap(([en, hi]) => ['B', ...SIZES].flatMap((u): Pair[] => [
      [`${en} · # ${u}`, `${hi} · # ${u}`],
      ...SIZES.map((l): Pair => [`${en} · # ${u}, under # ${l}`, `${hi} · # ${u}, # ${l} से कम`]),
    ]))),
    ...combine(NOTES),
    ...combine(SIZES.flatMap((u): Pair[] => [
      [`Still over # ${u} at the lowest quality. Leave out a certificate or send the separate files.`, `सबसे कम क्वालिटी पर भी # ${u} से बड़ी है। कोई सर्टिफ़िकेट हटाएँ या अलग-अलग फ़ाइलें भेजें।`],
      [`Still over # ${u} at the lowest quality. Try a smaller scan or a larger limit.`, `सबसे कम क्वालिटी पर भी # ${u} से बड़ी है। छोटा स्कैन लगाएँ या बड़ी लिमिट चुनें।`],
      [`The complete PDF, # separate file and your email text, # ${u} in total.`, `पूरी PDF, # अलग फ़ाइल और ईमेल का टेक्स्ट, कुल # ${u}।`],
      [`The complete PDF, # separate files and your email text, # ${u} in total.`, `पूरी PDF, # अलग फ़ाइलें और ईमेल का टेक्स्ट, कुल # ${u}।`],
    ])),
    'The same pages as separate files': 'यही पेज अलग-अलग फ़ाइलों में',
    'Subject and message, also shown on this page': 'विषय और मैसेज, जो इस पेज पर भी दिख रहे हैं',
    'Open {x}': '{x} खोलें',
    'Download {x}': '{x} डाउनलोड करें',
    Checks: 'जाँच',
    'See all checks': 'पूरी जाँच देखें',
    '# thing to fix first': 'पहले # चीज़ ठीक करें',
    '# things to fix first': 'पहले # चीज़ें ठीक करें',
    '# check passed': '# जाँच में सब ठीक है',
    '# checks passed': '# जाँचों में सब ठीक है',
    'Copy message': 'मैसेज कॉपी करें',
    'I will attach': 'मैं अटैच करूँगा/करूँगी',
    'One PDF': 'एक PDF',
    'Separate files': 'अलग-अलग फ़ाइलें',
    'To (optional)': 'किसे भेजना है (चाहें तो)',
    Message: 'मैसेज',
    'Edited by you.': 'इसे आपने बदला है।',
    'Share with files attached': 'फ़ाइलों के साथ शेयर करें',
    'Open in my email app': 'मेरे ईमेल ऐप में खोलें',
    'Copy subject': 'विषय कॉपी करें',
    'Attach the files yourself, because a web page cannot add them to your email. If no email app opens, copy the message instead.':
      'फ़ाइलें आपको खुद अटैच करनी होंगी, क्योंकि कोई वेब पेज उन्हें आपके ईमेल में नहीं जोड़ सकता। अगर कोई ईमेल ऐप न खुले, तो मैसेज कॉपी कर लें।',
    "Share opens your phone's list of apps with the files already attached. The email link only fills in the text.":
      'शेयर दबाने पर फ़ोन के ऐप की लिस्ट खुलती है और फ़ाइलें पहले से जुड़ी होती हैं। ईमेल वाला बटन सिर्फ़ टेक्स्ट भरता है।',
    'Your files are still being prepared.': 'आपकी फ़ाइलें अभी तैयार हो रही हैं।',
    'Sharing did not work. Download the files and attach them instead.': 'शेयर नहीं हो पाया। फ़ाइलें डाउनलोड करके खुद अटैच करें।',
  },
} satisfies ToolText;
