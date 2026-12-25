import type { ToolText } from '../../types';

const MONTHS: [string, string][] = [
  ['January', 'जनवरी'], ['February', 'फ़रवरी'], ['March', 'मार्च'], ['April', 'अप्रैल'], ['May', 'मई'], ['June', 'जून'],
  ['July', 'जुलाई'], ['August', 'अगस्त'], ['September', 'सितंबर'], ['October', 'अक्टूबर'], ['November', 'नवंबर'], ['December', 'दिसंबर'],
];
/** Dates such as "1 August 2026", alone and in the result label. */
const dates = Object.fromEntries(MONTHS.flatMap(([en, hi]) => [[`# ${en} #`, `# ${hi} #`], [`Age on # ${en} #`, `# ${hi} # को उम्र`]]));
/** "25 years 1 month 17 days" with every mix of singular and plural. */
const ages = Object.fromEntries(
  ['year', 'years'].flatMap((y) => ['month', 'months'].flatMap((m) => ['day', 'days'].map((d) => [`# ${y} # ${m} # ${d}`, `# साल # ${m === 'month' ? 'महीना' : 'महीने'} # दिन`]))),
);

export default {
  name: 'एग्ज़ाम उम्र सीमा कैलकुलेटर',
  description: 'एग्ज़ाम की कट-ऑफ़ तारीख पर अपनी सही उम्र निकालें और देखें कि OBC, SC/ST और PwBD छूट के साथ आप योग्य हैं या नहीं।',
  steps: [
    'अपनी जन्म तारीख भरें।',
    'नोटिफ़िकेशन से देखकर कट-ऑफ़ तारीख और उम्र की लिमिट भरें।',
    'अपनी कैटेगरी चुनें या छूट के साल खुद भरें।',
    'नतीजा देखें और जन्म की तारीखें नोटिस में छपी तारीखों से मिला लें।',
  ],
  about:
    'सरकारी नोटिफ़िकेशन में उम्र एक तय तारीख पर गिनी जाती है, आवेदन करने वाले दिन पर नहीं। यह कैलकुलेटर उस तारीख पर आपकी उम्र साल, महीने और दिन में बताता है। साथ ही उम्र की लिमिट को “इस तारीख को या इसके बाद जन्म” और “इस तारीख को या इससे पहले जन्म” में बदल देता है, जैसा SSC, UPSC और IBPS के नोटिस में छपा होता है।',
  faq: [
    {
      q: 'अगर लिमिट 32 साल है, तो क्या मैं अपने 32वें जन्मदिन पर योग्य हूँ?',
      a: 'SSC, UPSC और IBPS के नोटिस में आम तौर पर जो तारीखें होती हैं, उनके हिसाब से नहीं। मान लीजिए कट-ऑफ़ 1 अगस्त 2026 है, तो आपका जन्म 2 अगस्त 1994 को या उसके बाद होना चाहिए। यानी जो उस दिन 32 साल का हो रहा है, वह बाहर हो जाएगा। आपके नोटिस में अलग नियम हो तो यहाँ दूसरा नियम चुन लें।',
    },
    {
      q: 'क्या मेरी जन्म तारीख कहीं सेव या भेजी जाती है?',
      a: 'नहीं। हिसाब आपके ब्राउज़र में ही होता है। जो भी आप भरते हैं, वह आपके डिवाइस से बाहर नहीं जाता।',
    },
  ],
  keywords: [
    'age calculator for exam', 'umar kaise nikale', 'sarkari naukri age limit', 'form ke liye umar calculate', 'age limit check karna', 'obc age relaxation', 'ssc age calculator', 'upsc age limit', 'umar ki chhoot',
    'उम्र कैलकुलेटर', 'आयु सीमा', 'आयु में छूट', 'सरकारी नौकरी उम्र सीमा',
  ],
  ui: {
    'Your details and the exam rule': 'आपकी जानकारी और एग्ज़ाम का नियम',
    'Date of birth': 'जन्म तारीख',
    'Age is counted on (cut-off date)': 'उम्र इस तारीख पर गिनी जाएगी (कट-ऑफ़ तारीख)',
    'Minimum age (years)': 'कम से कम उम्र (साल)',
    'Maximum age (years)': 'ज़्यादा से ज़्यादा उम्र (साल)',
    'Limit for the general category': 'जनरल कैटेगरी की लिमिट',
    Category: 'कैटेगरी',
    'General / EWS: no relaxation': 'जनरल / EWS: कोई छूट नहीं',
    'OBC (non-creamy layer): +# years': 'OBC (नॉन-क्रीमी लेयर): +# साल',
    'SC / ST: +# years': 'SC / ST: +# साल',
    'PwBD (general): +# years': 'PwBD (जनरल): +# साल',
    'PwBD + OBC: +# years': 'PwBD + OBC: +# साल',
    'PwBD + SC / ST: +# years': 'PwBD + SC / ST: +# साल',
    'Set my own relaxation': 'छूट खुद भरें',
    'Category relaxation (years)': 'कैटेगरी की छूट (साल)',
    'Other relaxation (years)': 'दूसरी छूट (साल)',
    'Ex-servicemen, departmental candidates, state rules': 'पूर्व सैनिक, विभागीय उम्मीदवार, राज्य के नियम',
    'Maximum age rule': 'ज़्यादा से ज़्यादा उम्र का नियम',
    'Must not have turned the maximum age (SSC, UPSC and IBPS dates)': 'लिमिट वाली उम्र पूरी न हुई हो (SSC, UPSC, IBPS)',
    'Turning the maximum age on the cut-off date is allowed': 'लिमिट वाली उम्र उसी दिन पूरी हो तो चलेगा',
    'Allowed until the next birthday (any age “# years and some months”)': 'अगले जन्मदिन तक चलेगा (“# साल कुछ महीने” भी)',
    ...dates,
    ...ages,
    'Eligible by age': 'उम्र के हिसाब से योग्य',
    'Not eligible: too young': 'योग्य नहीं: उम्र कम है',
    'Not eligible: over the limit': 'योग्य नहीं: उम्र लिमिट से ज़्यादा है',
    'Your maximum age': 'आपके लिए ज़्यादा से ज़्यादा उम्र',
    '# years': '# साल',
    'No relaxation applied': 'कोई छूट नहीं जोड़ी गई',
    '# + # relaxation': '# + # साल की छूट',
    'Born on or after': 'जन्म इस तारीख को या इसके बाद',
    'Born on or before': 'जन्म इस तारीख को या इससे पहले',
    'The relaxation years are the usual central government values. Posts, states and exams differ, and relaxation may apply only to reserved vacancies, so compare the birth dates with the ones printed in your notification.':
      'छूट के साल केंद्र सरकार के आम नियमों के हिसाब से हैं। पद, राज्य और एग्ज़ाम के हिसाब से फ़र्क हो सकता है, और छूट सिर्फ़ आरक्षित वैकेंसी पर लागू हो सकती है। इसलिए जन्म की तारीखें अपने नोटिफ़िकेशन में छपी तारीखों से मिला लें।',
    'Limits for every category': 'हर कैटेगरी की लिमिट',
    'Maximum age': 'ज़्यादा से ज़्यादा उम्र',
    'You qualify': 'क्या आप योग्य हैं?',
    'General / EWS': 'जनरल / EWS',
    'OBC (non-creamy layer)': 'OBC (नॉन-क्रीमी लेयर)',
    'PwBD (general)': 'PwBD (जनरल)',
    Yes: 'हाँ',
    No: 'नहीं',
    'Enter your date of birth.': 'अपनी जन्म तारीख भरें।',
    'Enter the cut-off date from the notification.': 'नोटिफ़िकेशन में दी गई कट-ऑफ़ तारीख भरें।',
    'The date of birth is after the cut-off date.': 'जन्म तारीख कट-ऑफ़ तारीख के बाद की है।',
    'Enter the minimum and maximum age.': 'कम से कम और ज़्यादा से ज़्यादा उम्र भरें।',
    'Ages and relaxation cannot be negative.': 'उम्र और छूट माइनस में नहीं हो सकतीं।',
    'The minimum age is higher than the maximum age.': 'कम से कम उम्र, ज़्यादा से ज़्यादा उम्र से बड़ी है।',
  },
} satisfies ToolText;
