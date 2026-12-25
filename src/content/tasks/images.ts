import type { TaskPage } from './types';

/**
 * Pixel sizes and qualities below were measured by running the tool itself on test pictures:
 * a detailed head-and-shoulders photo, a smoother 12 megapixel portrait, and a photo of an A4 marksheet.
 */
const list: TaskPage[] = [
  {
    tool: 'image-resizer-kb',
    id: '10kb',
    set: { kb: 10 },
    text: {
      en: {
        label: '10 KB',
        h1: 'Resize an image to 10 KB',
        title: 'Resize Image to 10 KB: What Size Still Looks Clear',
        description: 'Bring a photo or signature under 10 KB as a JPG. See which width and height stay clear at 10 KB, and when 10 is a minimum and not a limit.',
        steps: [
          'Crop the picture tightly first. At 10 KB every strip of empty wall takes data away from the face.',
          'Choose the file. The target is already 10 KB and the JPG is made at once.',
          'If the form gives a width and height, set Dimensions to Exact and type them.',
          'Zoom into the preview. If you see blocks around the eyes or hair, use fewer pixels.',
        ],
        sections: [
          {
            h: 'How many pixels fit in 10 KB',
            p: ['We put one detailed head-and-shoulders test photo through this tool at several exact sizes. Yours will differ a little: a plain background needs less data, curly hair and patterned clothes need more.'],
            table: {
              head: ['Width × height', 'JPG quality at 10 KB', 'What we saw'],
              rows: [
                ['140 × 170 px', '89%', 'Clean, but a very small picture'],
                ['200 × 230 px', '72%', 'Clear face'],
                ['276 × 354 px', '30%', 'Blocks around hair and edges'],
                ['413 × 531 px', '12%', 'Too damaged to use'],
              ],
            },
          },
          {
            h: 'Is 10 KB the maximum or the minimum?',
            p: [
              'Read the line on the form again. For photos, 10 KB is often the lower end of a range. NEET UG 2026 and CUET UG 2026, for example, accept a photo from 10 to 200 KB. There a 10 KB file is the worst you can send, and it may even be refused for being slightly under. Type 100 as the target instead.',
              'A true 10 KB maximum does exist for signatures: the Protean PAN page allows up to 10 KB. A signature is mostly white paper, so it stays sharp at this size, and the Signature Resizer has a setting for it.',
            ],
          },
        ],
        faq: [
          { q: 'What does Automatic do at 10 KB?', a: 'It keeps lowering the pixel size until the JPG quality is acceptable. Our test photo ended at 244 × 315 px. That is fine on a screen but small for printing.' },
          { q: 'The website still says the file is larger than 10 KB. Why?', a: 'This tool counts 1 KB as 1,024 bytes, so the file can be up to 10,240 bytes. Some websites count 1,000. Type 9 and try again.' },
        ],
      },
      hi: {
        label: '10 KB',
        h1: 'फ़ोटो को 10 KB में करें',
        title: 'फ़ोटो 10 KB में कैसे करें, बिना ज़्यादा बिगाड़े',
        description: 'फ़ोटो या सिग्नेचर को 10 KB के अंदर JPG में बदलें। जानें कि 10 KB में कितने पिक्सेल साफ़ रहते हैं और कब 10 KB लिमिट नहीं, कम से कम साइज़ होता है।',
        steps: [
          'पहले फ़ोटो को चेहरे के पास तक क्रॉप करें। 10 KB में खाली दीवार भी चेहरे के हिस्से की जगह खा जाती है।',
          'फ़ाइल चुनें। साइज़ पहले से 10 KB पर है और JPG तुरंत बन जाती है।',
          'फ़ॉर्म में चौड़ाई-ऊँचाई दी हो तो “डाइमेंशन” में तय साइज़ चुनकर भर दें।',
          'प्रीव्यू को बड़ा करके देखें। आँखों या बालों के पास चौकोर धब्बे दिखें तो पिक्सेल कम करें।',
        ],
        sections: [
          {
            h: '10 KB में कितने पिक्सेल आते हैं',
            p: ['हमने सिर और कंधों वाली एक टेस्ट फ़ोटो को इसी टूल में अलग-अलग साइज़ पर चलाकर देखा। आपकी फ़ोटो में थोड़ा फ़र्क़ आएगा: सादा बैकग्राउंड कम जगह लेता है, घुंघराले बाल और डिज़ाइन वाले कपड़े ज़्यादा।'],
            table: {
              head: ['चौड़ाई × ऊँचाई', '10 KB पर JPG क्वालिटी', 'कैसी दिखी'],
              rows: [
                ['140 × 170 px', '89%', 'साफ़, पर तस्वीर बहुत छोटी'],
                ['200 × 230 px', '72%', 'चेहरा साफ़'],
                ['276 × 354 px', '30%', 'बालों और किनारों पर धब्बे'],
                ['413 × 531 px', '12%', 'इस्तेमाल लायक नहीं'],
              ],
            },
          },
          {
            h: '10 KB ज़्यादा से ज़्यादा है या कम से कम?',
            p: [
              'फ़ॉर्म की लाइन दोबारा पढ़ें। फ़ोटो के मामले में 10 KB अक्सर कम से कम साइज़ होता है। जैसे NEET UG 2026 और CUET UG 2026 में फ़ोटो 10 से 200 KB के बीच चाहिए। वहाँ 10 KB की फ़ोटो सबसे ख़राब क्वालिटी वाली होगी, और ज़रा सी कम हुई तो रिजेक्ट भी हो सकती है। ऐसे में साइज़ 100 लिखें।',
              '10 KB की असली लिमिट सिग्नेचर में मिलती है: Protean के PAN पेज पर वह 10 KB तक का ही चलता है। सिग्नेचर में ज़्यादातर सफ़ेद कागज़ होता है, इसलिए इतने में भी साफ़ रहता है। इसके लिए सिग्नेचर रिसाइज़र में अलग सेटिंग है।',
            ],
          },
        ],
        faq: [
          { q: '“अपने-आप” वाला विकल्प 10 KB पर क्या करता है?', a: 'वह चौड़ाई-ऊँचाई तब तक घटाता है जब तक JPG की क्वालिटी ठीक-ठाक न हो जाए। हमारी टेस्ट फ़ोटो 244 × 315 px पर रुकी। स्क्रीन के लिए यह ठीक है, छपवाने के लिए छोटी है।' },
          { q: 'वेबसाइट अब भी कहती है कि फ़ाइल 10 KB से बड़ी है। क्यों?', a: 'यह टूल 1 KB को 1,024 बाइट मानता है, इसलिए फ़ाइल 10,240 बाइट तक की हो सकती है। कुछ वेबसाइट 1,000 बाइट मानती हैं। 9 लिखकर दोबारा बनाएँ।' },
        ],
      },
    },
  },
  {
    tool: 'image-resizer-kb',
    id: '15kb',
    set: { kb: 15 },
    text: {
      en: {
        label: '15 KB',
        h1: 'Resize an image to 15 KB',
        title: 'Resize Image to 15 KB for a 10 to 20 KB Form',
        description: 'Make a JPG of 15 KB or just under. A good target when a form accepts 10 to 20 KB, with the pixel sizes that stay clear and those that do not.',
        steps: [
          'Add the photo or scan. The tool starts with 15 KB as the target.',
          'Type 10 as the minimum if your form says 10 to 20 KB. You then get a warning if the file ends up too small.',
          'Set the exact width and height when the form gives them.',
          'Check the size shown next to the preview, then download.',
        ],
        sections: [
          {
            h: 'Why aim at 15 when the limit is 20',
            p: [
              'Few forms name 15 KB. It is useful because it sits in the middle of the common 10 to 20 KB range. A file near 15 KB passes whether the website counts 1 KB as 1,000 or 1,024 bytes, and it is well away from both ends.',
              'The price is small. At 200 × 230 px our test photo had 88% quality at 15 KB and 93% at 20 KB, which you cannot tell apart by eye.',
            ],
          },
          {
            h: 'Pixel sizes to use at 15 KB',
            p: ['Same test photo, exact sizes, this tool:'],
            table: {
              head: ['Width × height', 'Quality at 15 KB', 'Use it?'],
              rows: [
                ['200 × 230 px', '88%', 'Yes, looks clean'],
                ['276 × 354 px (3.5 × 4.5 cm at 200 DPI)', '61%', 'Yes, slight softness in the hair'],
                ['413 × 531 px (3.5 × 4.5 cm at 300 DPI)', '24%', 'No, use 200 DPI if the form gives only cm'],
              ],
            },
          },
          {
            h: 'If the result is blurred',
            p: ['When only centimetres are given you may choose the DPI, and 200 instead of 300 cuts the pixels by more than half. That helps far more at 15 KB than starting again with a sharper camera photo.'],
          },
        ],
        faq: [
          { q: 'My signature came out at 8 KB and the form wants at least 10. What now?', a: 'A signature on white paper is simple, so it can stay light even at the best quality. Use the Signature Resizer. It can fill the file up to the minimum without changing the picture.' },
          { q: 'Can I give several photos the same 15 KB limit?', a: 'Yes. Add them together. Each file gets its own quality setting so that each one fits, and you can save them as one ZIP.' },
        ],
      },
      hi: {
        label: '15 KB',
        h1: 'फ़ोटो को 15 KB में करें',
        title: 'फ़ोटो 15 KB में करें (10 से 20 KB वाले फ़ॉर्म के लिए)',
        description: 'फ़ोटो को 15 KB या उससे ज़रा कम की JPG में बदलें। 10 से 20 KB माँगने वाले फ़ॉर्म के लिए सही साइज़, और कौन से पिक्सेल साफ़ रहते हैं।',
        steps: [
          'फ़ोटो या स्कैन चुनें। साइज़ पहले से 15 KB रखा है।',
          'फ़ॉर्म में 10 से 20 KB लिखा हो तो “कम से कम साइज़” में 10 भर दें। फ़ाइल उससे छोटी रही तो टूल बता देगा।',
          'फ़ॉर्म में चौड़ाई-ऊँचाई दी हो तो वही भरें।',
          'प्रीव्यू के पास लिखा साइज़ देखें और डाउनलोड करें।',
        ],
        sections: [
          {
            h: 'लिमिट 20 KB है तो 15 क्यों रखें',
            p: [
              '15 KB सीधे कम ही फ़ॉर्म माँगते हैं। यह इसलिए काम का है कि 10 से 20 KB वाली आम रेंज के ठीक बीच में पड़ता है। वेबसाइट 1 KB को 1,000 बाइट माने या 1,024, 15 KB के आसपास की फ़ाइल दोनों में पास हो जाती है।',
              'इससे क्वालिटी का नुकसान नाम भर का है। 200 × 230 px पर हमारी टेस्ट फ़ोटो की क्वालिटी 15 KB में 88% और 20 KB में 93% रही। देखकर फ़र्क़ पता नहीं चलता।',
            ],
          },
          {
            h: '15 KB के लिए कौन सा साइज़ लें',
            p: ['वही टेस्ट फ़ोटो, इसी टूल में तय साइज़ के साथ:'],
            table: {
              head: ['चौड़ाई × ऊँचाई', '15 KB पर क्वालिटी', 'ठीक रहेगा?'],
              rows: [
                ['200 × 230 px', '88%', 'हाँ, साफ़ दिखती है'],
                ['276 × 354 px (200 DPI पर 3.5 × 4.5 cm)', '61%', 'हाँ, बाल थोड़े धुंधले दिखते हैं'],
                ['413 × 531 px (300 DPI पर 3.5 × 4.5 cm)', '24%', 'नहीं, फ़ॉर्म में सिर्फ़ cm हो तो 200 DPI लें'],
              ],
            },
          },
          {
            h: 'फ़ोटो धुंधली आए तो',
            p: ['फ़ॉर्म में सिर्फ़ cm लिखा हो तो DPI आप चुन सकते हैं। 300 की जगह 200 रखने से पिक्सेल आधे से भी कम रह जाते हैं। 15 KB में यह तरीका नई फ़ोटो खींचने से कहीं ज़्यादा काम आता है।'],
          },
        ],
        faq: [
          { q: 'सिग्नेचर 8 KB का बना और फ़ॉर्म को कम से कम 10 KB चाहिए। क्या करूँ?', a: 'सफ़ेद कागज़ पर किया सिग्नेचर सबसे अच्छी क्वालिटी पर भी हल्का रह सकता है। सिग्नेचर रिसाइज़र इस्तेमाल करें। वह तस्वीर बदले बिना फ़ाइल को कम से कम साइज़ तक पहुँचा देता है।' },
          { q: 'क्या कई फ़ोटो एक साथ 15 KB में हो सकती हैं?', a: 'हाँ। सब एक साथ चुन लें। हर फ़ोटो की क्वालिटी अलग से तय होती है, और सब एक ZIP में डाउनलोड हो जाती हैं।' },
        ],
      },
    },
  },
  {
    tool: 'image-resizer-kb',
    id: '20kb',
    set: { kb: 20 },
    text: {
      en: {
        label: '20 KB',
        h1: 'Resize an image to 20 KB',
        title: 'Resize Image to 20 KB for Online Forms',
        description: 'Reduce a photo to 20 KB or just under as a JPG. Tested pixel sizes for 20 KB, and the 20 to 50 KB range where aiming at 20 gets a photo refused.',
        steps: [
          'Check whether the form says "up to 20 KB" or "20 to 50 KB". This page is for the first case.',
          'Choose the photo. It is brought to 20 KB or slightly less.',
          'Type the exact width and height if the form asks for them.',
          'Look at the eyes and hair in the preview, then download the JPG.',
        ],
        sections: [
          {
            h: 'Do not aim at 20 KB when the form says 20 to 50',
            p: [
              'This is an easy way to get a photo refused. The tool stops at or just under the number you type, so the file may be 19.7 KB, and that is below the minimum. Bank forms on the IBPS pattern want exactly this range: 200 × 230 px, 20 to 50 KB.',
              'For such a form type 50 as the target and 20 as the minimum. You get a better picture, and a warning if the file is still too light.',
            ],
          },
          {
            h: 'What 20 KB holds',
            p: ['Results from one detailed test photo:'],
            table: {
              head: ['Width × height', 'Quality at 20 KB', 'What we saw'],
              rows: [
                ['197 × 276 px (2.5 × 3.5 cm, PAN photo)', '91%', 'Clean'],
                ['200 × 230 px', '93%', 'Clean'],
                ['276 × 354 px', '77%', 'Clean at normal size'],
                ['413 × 531 px', '40%', 'Hair and edges look rough when enlarged'],
              ],
            },
          },
          {
            h: 'Forms with a real 20 KB limit',
            p: ['The Protean PAN page asks for a 2.5 × 3.5 cm photo of at most 20 KB at 200 DPI. Signatures of 10 to 20 KB are common too, for example on IBPS forms at 140 × 60 px. For a signature the Signature Resizer gives a better result, because it also turns the paper white.'],
          },
        ],
        faq: [
          { q: 'My 20 KB photo looks blurred. What should I change first?', a: 'The pixels. In Automatic mode our test photo stayed at 398 × 512 px with only 40% quality. Setting 276 × 354 px raised that to 77% in the same 20 KB.' },
          { q: 'Can a 5 MB camera photo go down to 20 KB?', a: 'Yes. Most of those 5 MB describe pixels that a form never shows. Crop to head and shoulders first so that the remaining pixels are used on the face.' },
        ],
      },
      hi: {
        label: '20 KB',
        h1: 'फ़ोटो को 20 KB में करें',
        title: 'फ़ोटो 20 KB में करें, ऑनलाइन फ़ॉर्म के लिए',
        description: 'फ़ोटो को 20 KB या उससे ज़रा कम की JPG में बदलें। कौन से पिक्सेल 20 KB में साफ़ रहते हैं और 20 से 50 KB वाले फ़ॉर्म में क्या ग़लती होती है, यह भी जानें।',
        steps: [
          'देखें कि फ़ॉर्म में “20 KB तक” लिखा है या “20 से 50 KB”। यह पेज पहले वाले के लिए है।',
          'फ़ोटो चुनें। वह 20 KB या उससे ज़रा कम में आ जाएगी।',
          'फ़ॉर्म में चौड़ाई और ऊँचाई माँगी गई हो तो वह भी भरें।',
          'प्रीव्यू में आँखें और बाल देख लें, फिर JPG डाउनलोड करें।',
        ],
        sections: [
          {
            h: 'फ़ॉर्म में 20 से 50 KB लिखा हो तो 20 न रखें',
            p: [
              'ऐसा करने पर फ़ोटो आसानी से रिजेक्ट हो सकती है। टूल आपके लिखे साइज़ पर या उससे ज़रा नीचे रुकता है, इसलिए फ़ाइल 19.7 KB की बन सकती है, जो कम से कम 20 KB से छोटी है। IBPS जैसे बैंक फ़ॉर्म यही रेंज माँगते हैं: 200 × 230 px और 20 से 50 KB।',
              'ऐसे फ़ॉर्म के लिए साइज़ में 50 और “कम से कम साइज़” में 20 लिखें। फ़ोटो अच्छी आएगी, और फ़ाइल फिर भी हल्की रह जाए तो टूल बता देगा।',
            ],
          },
          {
            h: '20 KB में क्या-क्या आ सकता है',
            p: ['एक टेस्ट फ़ोटो के नतीजे:'],
            table: {
              head: ['चौड़ाई × ऊँचाई', '20 KB पर क्वालिटी', 'कैसी दिखी'],
              rows: [
                ['197 × 276 px (2.5 × 3.5 cm, PAN फ़ोटो)', '91%', 'साफ़'],
                ['200 × 230 px', '93%', 'साफ़'],
                ['276 × 354 px', '77%', 'आम साइज़ पर साफ़'],
                ['413 × 531 px', '40%', 'बड़ा करने पर बाल और किनारे खुरदरे'],
              ],
            },
          },
          {
            h: 'जहाँ सच में 20 KB की लिमिट है',
            p: ['Protean के PAN पेज पर 200 DPI की 2.5 × 3.5 cm फ़ोटो 20 KB तक की ही चलती है। 10 से 20 KB का सिग्नेचर भी आम है, जैसे IBPS में 140 × 60 px। सिग्नेचर के लिए सिग्नेचर रिसाइज़र बेहतर है, क्योंकि वह कागज़ को सफ़ेद भी कर देता है।'],
          },
        ],
        faq: [
          { q: '20 KB की फ़ोटो धुंधली दिख रही है। पहले क्या बदलूँ?', a: 'पिक्सेल। “अपने-आप” पर हमारी टेस्ट फ़ोटो 398 × 512 px की रही और क्वालिटी सिर्फ़ 40% थी। 276 × 354 px रखते ही उतने ही 20 KB में क्वालिटी 77% हो गई।' },
          { q: 'क्या 5 MB की कैमरा फ़ोटो 20 KB में आ सकती है?', a: 'हाँ। उन 5 MB का ज़्यादातर हिस्सा ऐसे पिक्सेल का है जो फ़ॉर्म में कभी दिखते ही नहीं। पहले सिर और कंधों तक क्रॉप कर लें, ताकि बचे हुए पिक्सेल चेहरे पर लगें।' },
        ],
      },
    },
  },
  {
    tool: 'image-resizer-kb',
    id: '30kb',
    set: { kb: 30 },
    text: {
      en: {
        label: '30 KB',
        h1: 'Resize an image to 30 KB',
        title: 'Resize Image to 30 KB for Photo and Signature',
        description: 'Get a photo or signature under 30 KB. Which pixel sizes stay sharp at 30 KB, and the exam forms where 30 KB is the lowest size they accept.',
        steps: [
          'Add your photo. The limit is set to 30 KB.',
          'For a 3.5 × 4.5 cm photo set the exact size to 413 × 531 px, or 276 × 354 px for a cleaner result.',
          'Compare the preview with the original, mainly the hairline and glasses.',
          'Download the JPG and keep the original for the next form.',
        ],
        sections: [
          {
            h: '30 KB is where 300 DPI starts to work',
            p: ['A 3.5 × 4.5 cm photo at 300 DPI is 413 × 531 px. At 20 KB that size looks rough. With 10 KB more it becomes usable. Quality of our test photo:'],
            table: {
              head: ['Width × height', 'At 20 KB', 'At 30 KB'],
              rows: [
                ['200 × 230 px', '93%', '95%, file is only 22 KB'],
                ['276 × 354 px', '77%', '90%'],
                ['413 × 531 px', '40%', '70%'],
              ],
            },
          },
          {
            h: 'Limit in one form, minimum in another',
            p: [
              'CTET September 2026 takes a signature of 3 to 30 KB, so 30 is the ceiling there. The railway NTPC notice CEN 07/2026 asks for a signature of 30 to 49 KB, so 30 is the floor. This tool cannot make a signature heavy enough for that: at 413 × 236 px (35 × 20 mm at 300 DPI) ours was 15 KB at the best quality. Use the RRB Railway Photo & Signature Resizer, which fills the file up to the minimum.',
            ],
          },
          {
            h: 'When the file stays far below 30 KB',
            p: ['Small pictures run out of detail. At 200 × 230 px the test photo reached the best quality the tool uses, 95%, at 22 KB. That is not a fault. It only matters if your form also has a minimum.'],
          },
        ],
        faq: [
          { q: 'Should I pick 276 × 354 or 413 × 531 px for 30 KB?', a: 'If the form only says 3.5 × 4.5 cm, both are correct. 276 × 354 px gives cleaner detail in 30 KB. Pick 413 × 531 px when the form names 300 DPI.' },
          { q: 'Is WebP better at this size?', a: 'WebP usually needs fewer KB for the same look, and the tool can make it. But most forms accept only JPG, so keep JPG unless WebP is listed.' },
        ],
      },
      hi: {
        label: '30 KB',
        h1: 'फ़ोटो को 30 KB में करें',
        title: 'फ़ोटो और सिग्नेचर 30 KB में करें',
        description: 'फ़ोटो या सिग्नेचर को 30 KB के अंदर लाएँ। जानें कि 30 KB में कौन से पिक्सेल साफ़ रहते हैं और किन परीक्षाओं में 30 KB कम से कम साइज़ है।',
        steps: [
          'फ़ोटो चुनें। लिमिट 30 KB पर रखी है।',
          '3.5 × 4.5 cm की फ़ोटो के लिए तय साइज़ 413 × 531 px भरें। और साफ़ चाहिए तो 276 × 354 px लें।',
          'प्रीव्यू में बालों के किनारे और चश्मा ध्यान से देखें।',
          'JPG डाउनलोड करें और असली फ़ोटो अगले फ़ॉर्म के लिए सँभालकर रखें।',
        ],
        sections: [
          {
            h: '30 KB में 300 DPI की फ़ोटो चलने लगती है',
            p: ['300 DPI पर 3.5 × 4.5 cm की फ़ोटो 413 × 531 px की होती है। 20 KB में यह साइज़ ख़राब दिखता है। 10 KB और मिलते ही काम चल जाता है। हमारी टेस्ट फ़ोटो की क्वालिटी:'],
            table: {
              head: ['चौड़ाई × ऊँचाई', '20 KB पर', '30 KB पर'],
              rows: [
                ['200 × 230 px', '93%', '95%, फ़ाइल सिर्फ़ 22 KB की'],
                ['276 × 354 px', '77%', '90%'],
                ['413 × 531 px', '40%', '70%'],
              ],
            },
          },
          {
            h: 'एक फ़ॉर्म में लिमिट, दूसरे में कम से कम',
            p: [
              'CTET सितंबर 2026 में सिग्नेचर 3 से 30 KB का चाहिए, यानी 30 ऊपर की लिमिट है। रेलवे NTPC के नोटिस CEN 07/2026 में सिग्नेचर 30 से 49 KB का चाहिए, यानी 30 नीचे की लिमिट है। इतना भारी सिग्नेचर यह टूल नहीं बना सकता: 413 × 236 px (300 DPI पर 35 × 20 mm) में हमारा सिग्नेचर सबसे अच्छी क्वालिटी पर भी 15 KB का रहा। रेलवे के लिए RRB रेलवे फ़ोटो और सिग्नेचर रिसाइज़र लें, वह फ़ाइल को कम से कम साइज़ तक पहुँचा देता है।',
            ],
          },
          {
            h: 'फ़ाइल 30 KB से बहुत छोटी रह जाए तो',
            p: ['छोटी तस्वीर में बारीकी ही कम होती है। 200 × 230 px पर टेस्ट फ़ोटो 22 KB में ही टूल की सबसे ऊँची क्वालिटी, 95%, तक पहुँच गई। यह कोई ख़राबी नहीं है। इससे फ़र्क़ तभी पड़ता है जब फ़ॉर्म में कम से कम साइज़ भी लिखा हो।'],
          },
        ],
        faq: [
          { q: '30 KB के लिए 276 × 354 px लूँ या 413 × 531 px?', a: 'फ़ॉर्म में सिर्फ़ 3.5 × 4.5 cm लिखा हो तो दोनों सही हैं। 30 KB में 276 × 354 px ज़्यादा साफ़ आएगी। फ़ॉर्म में 300 DPI लिखा हो तो 413 × 531 px लें।' },
          { q: 'क्या इस साइज़ पर WebP बेहतर है?', a: 'WebP में वैसी ही फ़ोटो आम तौर पर कम KB लेती है, और यह टूल उसे बना भी देता है। पर ज़्यादातर फ़ॉर्म सिर्फ़ JPG लेते हैं, इसलिए JPG ही रखें।' },
        ],
      },
    },
  },
  {
    tool: 'image-resizer-kb',
    id: '50kb',
    set: { kb: 50 },
    text: {
      en: {
        label: '50 KB',
        h1: 'Resize an image to 50 KB',
        title: 'Resize Image to 50 KB for Exam and Job Forms',
        description: 'Reduce a photo to 50 KB for a form that accepts 20 to 50 KB. Tested sizes, what to do when the file is too small, and why documents need more.',
        steps: [
          'Choose the photo. 50 KB is already typed as the target.',
          'If the form also has a minimum, such as 20 KB, enter it so the tool can warn you.',
          'Enter the exact width and height from the notice, for example 200 and 230.',
          'Read the final size under the preview before you download.',
        ],
        sections: [
          {
            h: 'At 50 KB a passport size photo is no longer a problem',
            p: ['There is room to spare for a normal form photo. Notice that the smaller sizes never reach 50 KB, because the picture is already at the best quality the tool uses.'],
            table: {
              head: ['Width × height', 'File we got', 'Quality'],
              rows: [
                ['200 × 230 px', '22 KB', '95%'],
                ['276 × 354 px', '41 KB', '95%'],
                ['413 × 531 px', '50 KB', '89%'],
                ['900 × 1200 px (smoother portrait)', '49 KB', '60%'],
              ],
            },
          },
          {
            h: 'The 20 to 50 KB trap at 200 × 230 px',
            p: [
              'IBPS asks for 200 × 230 px and 20 to 50 KB. Our detailed test photo came out at 22 KB, only just inside. A second portrait with a plain wall and smooth lighting gave 12 KB at the same size, which is under the minimum.',
              'If that happens, do not enlarge the pixels, because the size is fixed. Use the IBPS Photo & Signature Resizer. It fills the file up to the minimum without touching the picture.',
            ],
          },
          {
            h: 'Not enough for a marksheet',
            p: ['We also tried a photo of a full A4 marksheet. It shrank to about 650 × 920 px and the small print turned soft. For certificates look for a form limit of 100 KB or more, or crop to the part that is needed.'],
          },
        ],
        faq: [
          { q: 'Which signatures may be up to 50 KB?', a: 'CUET UG 2026 and UGC NET December 2026 accept 10 to 50 KB. A 3.5 × 1.5 cm signature is far lighter than that, so the pixel size decides how sharp it looks.' },
          { q: 'Does it cut the photo?', a: 'Not in Automatic. With an exact width and height it trims equally from both sides of the centre when the shape is different, so crop the photo yourself first if the face is not in the middle.' },
        ],
      },
      hi: {
        label: '50 KB',
        h1: 'फ़ोटो को 50 KB में करें',
        title: 'फ़ोटो 50 KB में करें, परीक्षा और नौकरी के फ़ॉर्म के लिए',
        description: '20 से 50 KB माँगने वाले फ़ॉर्म के लिए फ़ोटो को 50 KB में लाएँ। जाँचे हुए पिक्सेल साइज़, और फ़ाइल 20 KB से छोटी रह जाए तो क्या करें।',
        steps: [
          'फ़ोटो चुनें। साइज़ में 50 KB पहले से लिखा है।',
          'फ़ॉर्म में कम से कम साइज़ भी हो, जैसे 20 KB, तो उसे भी भरें। फ़ाइल छोटी रही तो टूल बता देगा।',
          'नोटिस में दी गई चौड़ाई और ऊँचाई लिखें, जैसे 200 और 230।',
          'डाउनलोड करने से पहले प्रीव्यू के नीचे असली साइज़ पढ़ लें।',
        ],
        sections: [
          {
            h: '50 KB में पासपोर्ट साइज़ फ़ोटो आराम से आती है',
            p: ['आम फ़ॉर्म वाली फ़ोटो के लिए इतनी जगह काफ़ी है। ध्यान दें कि छोटे साइज़ 50 KB तक पहुँचते ही नहीं, क्योंकि फ़ोटो पहले ही टूल की सबसे अच्छी क्वालिटी पर होती है।'],
            table: {
              head: ['चौड़ाई × ऊँचाई', 'फ़ाइल कितनी बनी', 'क्वालिटी'],
              rows: [
                ['200 × 230 px', '22 KB', '95%'],
                ['276 × 354 px', '41 KB', '95%'],
                ['413 × 531 px', '50 KB', '89%'],
                ['900 × 1200 px (सादी पोर्ट्रेट)', '49 KB', '60%'],
              ],
            },
          },
          {
            h: '200 × 230 px में 20 से 50 KB वाली दिक्कत',
            p: [
              'IBPS में 200 × 230 px और 20 से 50 KB चाहिए। हमारी टेस्ट फ़ोटो 22 KB की बनी, यानी मुश्किल से रेंज में आई। सादी दीवार और एक जैसी रोशनी वाली दूसरी फ़ोटो इसी साइज़ में 12 KB की ही बनी, जो 20 KB से कम है।',
              'ऐसा हो तो पिक्सेल न बढ़ाएँ, क्योंकि वह साइज़ तय है। IBPS फ़ोटो और सिग्नेचर रिसाइज़र इस्तेमाल करें। वह तस्वीर को छुए बिना फ़ाइल को कम से कम साइज़ तक पहुँचा देता है।',
            ],
          },
          {
            h: 'मार्कशीट के लिए यह कम है',
            p: ['हमने A4 मार्कशीट की फ़ोटो भी आज़माई। वह करीब 650 × 920 px की रह गई और छोटे अक्षर धुंधले पड़ गए। सर्टिफ़िकेट के लिए 100 KB या उससे बड़ी लिमिट वाला विकल्प देखें, या सिर्फ़ ज़रूरी हिस्सा क्रॉप करें।'],
          },
        ],
        faq: [
          { q: 'किन परीक्षाओं में सिग्नेचर 50 KB तक चलता है?', a: 'CUET UG 2026 और UGC NET दिसंबर 2026 में 10 से 50 KB। 3.5 × 1.5 cm का सिग्नेचर इससे काफ़ी हल्का होता है, इसलिए वह कितना साफ़ दिखेगा यह पिक्सेल पर टिका है।' },
          { q: 'क्या फ़ोटो कटती है?', a: '“अपने-आप” पर नहीं। तय चौड़ाई-ऊँचाई देने पर, आकार अलग हो तो बीच से बराबर दोनों तरफ़ का हिस्सा कटता है। चेहरा बीच में न हो तो पहले ख़ुद क्रॉप कर लें।' },
        ],
      },
    },
  },
  {
    tool: 'image-resizer-kb',
    id: '100kb',
    set: { kb: 100 },
    text: {
      en: {
        label: '100 KB',
        h1: 'Resize an image to 100 KB',
        title: 'Resize Image to 100 KB: Photos and Documents',
        description: 'Compress a photo, marksheet or declaration to 100 KB. Which sizes stay readable at 100 KB, tested on a portrait and on a photo of an A4 page.',
        steps: [
          'Add one or more pictures. Each is brought to 100 KB or less.',
          'For a portrait leave Dimensions on Automatic, or limit the longest side to about 1200 px for a cleaner look.',
          'For a document crop away the table around the paper first.',
          'Open the result and read the smallest line of text before you send it.',
        ],
        sections: [
          {
            h: 'A page of text just fits',
            p: [
              'A photo of an A4 marksheet came out at about 990 × 1400 px with 47% quality. The printed lines were still easy to read. Two pages in one picture would not be, so give each page its own file.',
            ],
          },
          {
            h: 'Portraits have plenty of room',
            p: ['Our 12 megapixel test portrait at 100 KB:'],
            table: {
              head: ['Width × height', 'Quality', 'Comment'],
              rows: [
                ['630 × 810 px', '94%', 'No visible loss'],
                ['900 × 1200 px', '82%', 'Good for a profile or CV photo'],
                ['1200 × 1600 px', '67%', 'Fine on a screen, slight softness when enlarged'],
              ],
            },
          },
          {
            h: 'Forms that use 100 KB',
            p: [
              'CTET September 2026 accepts a photo of 10 to 100 KB, and NEET UG 2026 and JEE Main 2027 accept signatures in the same range. IBPS uses 100 KB as the ceiling for the handwritten declaration: 800 × 400 px, 50 to 100 KB. A few lines on white paper can stay below 50 KB even at the best quality. The IBPS Photo & Signature Resizer fills such a file up to the minimum.',
            ],
          },
        ],
        faq: [
          { q: 'The form accepts 10 to 100 KB. Should I use all 100?', a: 'For a 3.5 × 4.5 cm photo you will not need it. At 413 × 531 px the best quality was 50 to 74 KB in our tests. Anything in that area is good.' },
          { q: 'Can I get several certificates into 100 KB?', a: 'As separate pictures each may use 100 KB. If the form wants one PDF for all of them, use Images to PDF Under a KB Limit.' },
        ],
      },
      hi: {
        label: '100 KB',
        h1: 'फ़ोटो को 100 KB में करें',
        title: 'फ़ोटो 100 KB में करें: फ़ोटो और मार्कशीट दोनों',
        description: 'फ़ोटो, मार्कशीट या घोषणा पत्र को 100 KB में लाएँ। पोर्ट्रेट और A4 पेज की फ़ोटो पर जाँचकर बताया है कि 100 KB में क्या पढ़ने लायक रहता है।',
        steps: [
          'एक या कई फ़ोटो चुनें। हर फ़ोटो 100 KB या उससे कम की बनेगी।',
          'चेहरे की फ़ोटो में “डाइमेंशन” को “अपने-आप” पर रहने दें, या सबसे लंबी साइड करीब 1200 px रखें।',
          'कागज़ की फ़ोटो हो तो पहले आसपास की मेज़ काट दें।',
          'नतीजा खोलकर सबसे छोटी लाइन पढ़कर देखें, फिर भेजें।',
        ],
        sections: [
          {
            h: 'एक पेज का टेक्स्ट बस आ जाता है',
            p: ['A4 मार्कशीट की फ़ोटो करीब 990 × 1400 px की बनी और क्वालिटी 47% रही। छपी हुई लाइनें आराम से पढ़ी जा रही थीं। एक ही फ़ोटो में दो पेज हों तो ऐसा नहीं होगा, इसलिए हर पेज की अलग फ़ाइल बनाएँ।'],
          },
          {
            h: 'चेहरे की फ़ोटो के लिए जगह काफ़ी है',
            p: ['12 मेगापिक्सेल की हमारी टेस्ट फ़ोटो 100 KB में:'],
            table: {
              head: ['चौड़ाई × ऊँचाई', 'क्वालिटी', 'कैसी रही'],
              rows: [
                ['630 × 810 px', '94%', 'कोई फ़र्क़ नहीं दिखा'],
                ['900 × 1200 px', '82%', 'प्रोफ़ाइल या बायोडाटा के लिए अच्छी'],
                ['1200 × 1600 px', '67%', 'स्क्रीन पर ठीक, बड़ा करने पर थोड़ी धुंधली'],
              ],
            },
          },
          {
            h: 'कौन से फ़ॉर्म 100 KB तक लेते हैं',
            p: ['CTET सितंबर 2026 में फ़ोटो 10 से 100 KB की चलती है, और NEET UG 2026 व JEE Main 2027 में सिग्नेचर इसी रेंज में। IBPS में हाथ से लिखा घोषणा पत्र 800 × 400 px और 50 से 100 KB का चाहिए। सफ़ेद कागज़ पर दो-चार लाइनें सबसे अच्छी क्वालिटी पर भी 50 KB से कम रह सकती हैं। IBPS फ़ोटो और सिग्नेचर रिसाइज़र ऐसी फ़ाइल को कम से कम साइज़ तक पहुँचा देता है।'],
          },
        ],
        faq: [
          { q: 'फ़ॉर्म 10 से 100 KB लेता है। क्या पूरे 100 KB रखने चाहिए?', a: '3.5 × 4.5 cm की फ़ोटो में इसकी ज़रूरत नहीं पड़ती। 413 × 531 px पर सबसे अच्छी क्वालिटी हमारे टेस्ट में 50 से 74 KB की रही। इतने में फ़ोटो अच्छी है।' },
          { q: 'क्या कई सर्टिफ़िकेट 100 KB में आ सकते हैं?', a: 'अलग-अलग फ़ोटो हों तो हर एक 100 KB ले सकती है। फ़ॉर्म को सबकी एक PDF चाहिए तो “फ़ोटो से तय KB की PDF बनाएँ” टूल लें।' },
        ],
      },
    },
  },
  {
    tool: 'image-resizer-kb',
    id: '200kb',
    set: { kb: 200 },
    text: {
      en: {
        label: '200 KB',
        h1: 'Resize an image to 200 KB',
        title: 'Resize Image to 200 KB: Photos, Scans, Forms',
        description: 'Compress a photo to 200 KB. Most form photos fit at the best quality this tool uses. See the tested sizes and what to do with scanned pages.',
        steps: [
          'Drop the photo, the target is 200 KB.',
          'If the file comes out far below 200 KB, that is fine. A maximum does not have to be filled.',
          'For a scanned page, check that the smallest print can be read.',
          'Download the JPG.',
        ],
        sections: [
          {
            h: 'A 200 KB limit is generous for a face photo',
            p: [
              'NEET UG 2026, JEE Main 2027, CUET UG 2026 and UGC NET December 2026 all accept a photo of 10 to 200 KB. In the usual 3.5 × 4.5 cm at 300 DPI, 413 × 531 px, our two test photos were 50 and 74 KB at the best quality this tool uses. So a photo that looks bad in such a form was bad before, or was squeezed for a stricter form. Start again from the original.',
            ],
          },
          {
            h: 'How large the picture can stay',
            p: ['Same 12 megapixel portrait, target 200 KB:'],
            table: {
              head: ['Width × height', 'File', 'Quality'],
              rows: [
                ['630 × 810 px', '108 KB', '95%'],
                ['900 × 1200 px', '193 KB', '93%'],
                ['1200 × 1600 px', '191 KB', '85%'],
                ['1500 × 2000 px', '195 KB', '72%'],
              ],
            },
          },
          {
            h: 'Scans, certificates and outdoor photos',
            p: ['A photographed A4 marksheet stayed at about 1520 × 2150 px, sharp enough to zoom into. Leaves, crowds and patterned cloth need more data: a very busy test scene had to go down to about 1360 × 1020 px.'],
          },
        ],
        faq: [
          { q: 'Why did my 2 MB photo shrink so much in width?', a: 'Automatic prefers fewer pixels over heavy compression. When quality would fall under about 35%, it reduces the width and height by a step and tries again.' },
          { q: 'Is 200 KB enough to print?', a: 'For a passport size print, yes. A 1200 × 1600 px picture prints at about 10 × 13.5 cm at 300 DPI, so it also covers a small photo print.' },
        ],
      },
      hi: {
        label: '200 KB',
        h1: 'फ़ोटो को 200 KB में करें',
        title: 'फ़ोटो 200 KB में करें: फ़ॉर्म, स्कैन, सर्टिफ़िकेट',
        description: 'फ़ोटो को 200 KB में लाएँ। फ़ॉर्म की ज़्यादातर फ़ोटो इतने में टूल की सबसे अच्छी क्वालिटी पर आ जाती हैं। जाँचे हुए साइज़ और स्कैन किए पेज की सलाह।',
        steps: [
          'फ़ोटो चुनें, साइज़ 200 KB पर रखा है।',
          'फ़ाइल 200 KB से काफ़ी छोटी बने तो भी ठीक है। 200 KB ज़्यादा से ज़्यादा की लिमिट है, उसे भरना ज़रूरी नहीं।',
          'स्कैन किया पेज हो तो देख लें कि सबसे छोटे अक्षर पढ़े जा रहे हैं।',
          'JPG डाउनलोड करें।',
        ],
        sections: [
          {
            h: 'चेहरे की फ़ोटो के लिए 200 KB बहुत है',
            p: ['NEET UG 2026, JEE Main 2027, CUET UG 2026 और UGC NET दिसंबर 2026, सब 10 से 200 KB की फ़ोटो लेते हैं। 300 DPI पर 3.5 × 4.5 cm यानी 413 × 531 px में हमारी दो टेस्ट फ़ोटो सबसे अच्छी क्वालिटी पर 50 और 74 KB की बनीं। ऐसे फ़ॉर्म में फ़ोटो ख़राब दिखे तो वह पहले से ख़राब थी, या किसी सख़्त लिमिट वाले फ़ॉर्म के लिए दबाई गई थी। असली फ़ोटो से दोबारा बनाएँ।'],
          },
          {
            h: 'फ़ोटो कितनी बड़ी रह सकती है',
            p: ['12 मेगापिक्सेल की वही टेस्ट फ़ोटो, साइज़ 200 KB:'],
            table: {
              head: ['चौड़ाई × ऊँचाई', 'फ़ाइल', 'क्वालिटी'],
              rows: [
                ['630 × 810 px', '108 KB', '95%'],
                ['900 × 1200 px', '193 KB', '93%'],
                ['1200 × 1600 px', '191 KB', '85%'],
                ['1500 × 2000 px', '195 KB', '72%'],
              ],
            },
          },
          {
            h: 'स्कैन, सर्टिफ़िकेट और बाहर की फ़ोटो',
            p: ['A4 मार्कशीट की फ़ोटो करीब 1520 × 2150 px की रही, यानी ज़ूम करके भी पढ़ी जा सकती है। पेड़-पत्ते, भीड़ और डिज़ाइन वाला कपड़ा ज़्यादा जगह लेते हैं: बहुत बारीकी वाली एक टेस्ट तस्वीर को करीब 1360 × 1020 px तक छोटा करना पड़ा।'],
          },
        ],
        faq: [
          { q: 'मेरी 2 MB की फ़ोटो की चौड़ाई इतनी कम क्यों हो गई?', a: '“अपने-आप” वाला विकल्प फ़ोटो को ज़्यादा दबाने की जगह पिक्सेल घटाता है। क्वालिटी करीब 35% से नीचे जाने लगे तो वह चौड़ाई-ऊँचाई एक कदम घटाकर फिर कोशिश करता है।' },
          { q: 'क्या 200 KB की फ़ोटो छप सकती है?', a: 'पासपोर्ट साइज़ के लिए हाँ। 1200 × 1600 px की फ़ोटो 300 DPI पर करीब 10 × 13.5 cm की छपती है, यानी छोटा फ़ोटो प्रिंट भी निकल आएगा।' },
        ],
      },
    },
  },
  {
    tool: 'image-resizer-kb',
    id: '500kb',
    set: { kb: 500 },
    text: {
      en: {
        label: '500 KB',
        h1: 'Resize an image to 500 KB',
        title: 'Resize Image to 500 KB for Documents and Email',
        description: 'Reduce a large camera photo or scan to 500 KB. A full A4 page keeps its 300 DPI size at 500 KB in our test, so small print stays readable.',
        steps: [
          'Add the scan or photo. The target is 500 KB.',
          'Leave Dimensions on Automatic for documents, so the tool keeps as many pixels as it can.',
          'For a website or an email limit the longest side to 1600 px. The picture then opens faster.',
          'Zoom in on stamps, signatures and serial numbers, then save.',
        ],
        sections: [
          {
            h: 'Enough for a full A4 scan',
            p: [
              'A4 at 300 DPI is 2480 × 3508 px. Our marksheet photo kept that full size at 500 KB with 58% quality. At 200 KB it had to drop to about 1520 × 2150 px. So of the sizes we tried, 500 KB is the first where a document picture did not lose pixels.',
            ],
          },
          {
            h: 'Camera photos at 500 KB',
            p: ['Measured on test pictures:'],
            table: {
              head: ['Picture', 'Width × height', 'Quality'],
              rows: [
                ['Portrait, longest side limited to 1600 px', '1200 × 1600 px', '95%, 429 KB'],
                ['Portrait', '1500 × 2000 px', '90%'],
                ['Portrait', '2400 × 3200 px', '69%'],
                ['Very busy scene, Automatic', '2090 × 1570 px', '56%'],
              ],
            },
          },
          {
            h: 'One photo or a PDF?',
            p: ['Many portals ask for certificates as PDF and refuse JPG even at the right size. Check the allowed file type before the KB. For PDF use Images to PDF Under a KB Limit, which takes the same photos.'],
          },
        ],
        faq: [
          { q: 'My document photo is grey and unclear at 500 KB. Is the limit too low?', a: 'Probably not. Shadows and a tilted camera do more harm than the limit. Take the photo in daylight, straight from above, or use the Document Scanner to flatten the page and clean the paper.' },
          { q: 'Will the colours change?', a: 'Slightly at most. The picture is saved again as JPG on a white background, so transparent areas of a PNG turn white.' },
        ],
      },
      hi: {
        label: '500 KB',
        h1: 'फ़ोटो को 500 KB में करें',
        title: 'फ़ोटो 500 KB में करें: कागज़ात और ईमेल के लिए',
        description: 'बड़ी कैमरा फ़ोटो या स्कैन को 500 KB में लाएँ। हमारे टेस्ट में पूरा A4 पेज 500 KB में भी 300 DPI के साइज़ पर रहा, इसलिए छोटे अक्षर पढ़े जाते हैं।',
        steps: [
          'स्कैन या फ़ोटो चुनें। साइज़ 500 KB पर रखा है।',
          'कागज़ात के लिए “डाइमेंशन” को “अपने-आप” पर रहने दें, ताकि ज़्यादा से ज़्यादा पिक्सेल बचें।',
          'वेबसाइट या ईमेल के लिए सबसे लंबी साइड 1600 px रखें। फ़ोटो जल्दी खुलेगी।',
          'मुहर, सिग्नेचर और सीरियल नंबर को ज़ूम करके देखें, फिर सेव करें।',
        ],
        sections: [
          {
            h: 'पूरे A4 स्कैन के लिए काफ़ी',
            p: ['300 DPI पर A4 पेज 2480 × 3508 px का होता है। हमारी मार्कशीट की फ़ोटो 500 KB में इसी पूरे साइज़ पर रही और क्वालिटी 58% थी। 200 KB में उसे करीब 1520 × 2150 px तक घटना पड़ा। यानी जो साइज़ हमने आज़माए, उनमें 500 KB पहला है जहाँ कागज़ की फ़ोटो के पिक्सेल कम नहीं हुए।'],
          },
          {
            h: '500 KB में कैमरा फ़ोटो',
            p: ['टेस्ट तस्वीरों के नतीजे:'],
            table: {
              head: ['तस्वीर', 'चौड़ाई × ऊँचाई', 'क्वालिटी'],
              rows: [
                ['पोर्ट्रेट, सबसे लंबी साइड 1600 px', '1200 × 1600 px', '95%, 429 KB'],
                ['पोर्ट्रेट', '1500 × 2000 px', '90%'],
                ['पोर्ट्रेट', '2400 × 3200 px', '69%'],
                ['बहुत बारीकी वाली तस्वीर, अपने-आप', '2090 × 1570 px', '56%'],
              ],
            },
          },
          {
            h: 'फ़ोटो दें या PDF?',
            p: ['कई पोर्टल सर्टिफ़िकेट सिर्फ़ PDF में लेते हैं और सही साइज़ की JPG भी लौटा देते हैं। KB से पहले फ़ाइल का प्रकार देख लें। PDF चाहिए तो “फ़ोटो से तय KB की PDF बनाएँ” टूल में यही फ़ोटो डालें।'],
          },
        ],
        faq: [
          { q: '500 KB में भी मेरे कागज़ की फ़ोटो मटमैली और धुंधली है। क्या लिमिट कम है?', a: 'शायद नहीं। परछाईं और तिरछा कैमरा लिमिट से ज़्यादा नुकसान करते हैं। दिन की रोशनी में ठीक ऊपर से फ़ोटो लें, या डॉक्यूमेंट स्कैनर से पेज सीधा और साफ़ करें।' },
          { q: 'क्या रंग बदल जाएँगे?', a: 'बहुत मामूली। फ़ोटो सफ़ेद बैकग्राउंड पर दोबारा JPG में सेव होती है, इसलिए PNG के पारदर्शी हिस्से सफ़ेद हो जाते हैं।' },
        ],
      },
    },
  },
  {
    tool: 'image-resizer-kb',
    id: '1mb',
    set: { kb: 1000 },
    text: {
      en: {
        label: '1 MB',
        h1: 'Compress an image to 1 MB',
        title: 'Compress Image to 1 MB (Under 1000 KB)',
        description: 'Bring a camera photo of several MB under 1 MB. The target is 1000 KB, a little less than a full MB. Tested with 12 megapixel photos and an A4 page.',
        steps: [
          'Add your camera photos. You can choose many at once.',
          'The target is 1000 KB for each photo. Change it if your site states a different limit.',
          'Leave the pixels alone for printing, or limit the longest side to 2400 px for sharing.',
          'Download the photos one by one or as a ZIP.',
        ],
        sections: [
          {
            h: 'A 12 megapixel photo can keep all its pixels',
            p: ['A 12 megapixel camera saves 3000 × 4000 px, usually in several MB. Much of that is extra quality that the eye does not notice. Our results under 1 MB:'],
            table: {
              head: ['Test picture', 'Before', 'Result', 'Quality'],
              rows: [
                ['Portrait, 3000 × 4000 px', '3.1 MB', 'Same pixels', '71%'],
                ['Same portrait, made 2400 × 3200 px', '3.1 MB', '2400 × 3200 px', '85%'],
                ['A4 marksheet, 2480 × 3508 px', '1.3 MB', 'Same pixels', '80%'],
                ['Very busy scene, 4000 × 3000 px', '6.4 MB', 'About 2890 × 2170 px', '56%'],
              ],
            },
          },
          {
            h: 'Is 1 MB 1000 or 1024 KB?',
            p: ['Software does not agree on this. A file of 1010 KB passes on one site and fails on another. This page aims at 1000 KB, or 1,024,000 bytes, which is under 1 MB where that means 1,048,576 bytes. If a site counts 1 MB as exactly 1,000,000 bytes, type 970.'],
          },
          {
            h: 'When to stay above 1 MB',
            p: ['Keep the original for large prints, for cropping later, and for a designer. Compressing cannot be undone, so save the smaller copy under its own name.'],
          },
        ],
        faq: [
          { q: 'My picture is a PNG screenshot over 1 MB. Does this work?', a: 'Yes, it becomes a JPG. Text in screenshots can get faint noise around the letters. If the site takes PNG, resizing the screenshot to a smaller width often keeps it cleaner.' },
          { q: 'Can I open HEIC photos here?', a: 'Yes. iPhones save photos in this format. They are read here and saved as JPG, which most websites accept.' },
        ],
      },
      hi: {
        label: '1 MB',
        h1: 'फ़ोटो को 1 MB में करें',
        title: 'फ़ोटो 1 MB से कम करें (1000 KB)',
        description: 'कई MB की कैमरा फ़ोटो को 1 MB के अंदर लाएँ। साइज़ 1000 KB रखा है, यानी पूरे 1 MB से ज़रा कम। 12 मेगापिक्सेल फ़ोटो और A4 पेज पर जाँचा हुआ।',
        steps: [
          'कैमरे की फ़ोटो चुनें। कई फ़ोटो एक साथ चुन सकते हैं।',
          'हर फ़ोटो के लिए साइज़ 1000 KB है। आपकी वेबसाइट की लिमिट अलग हो तो बदल दें।',
          'छपवाना हो तो पिक्सेल वैसे ही रहने दें, भेजने के लिए सबसे लंबी साइड 2400 px रखें।',
          'फ़ोटो एक-एक करके या ZIP में डाउनलोड करें।',
        ],
        sections: [
          {
            h: '12 मेगापिक्सेल की फ़ोटो के सारे पिक्सेल बच सकते हैं',
            p: ['12 मेगापिक्सेल का कैमरा 3000 × 4000 px की फ़ोटो आम तौर पर कई MB में सेव करता है। इसका काफ़ी हिस्सा ऐसी क्वालिटी है जो आँख को दिखती ही नहीं। 1 MB के अंदर हमारे नतीजे:'],
            table: {
              head: ['टेस्ट तस्वीर', 'पहले', 'नतीजा', 'क्वालिटी'],
              rows: [
                ['पोर्ट्रेट, 3000 × 4000 px', '3.1 MB', 'पिक्सेल उतने ही', '71%'],
                ['वही पोर्ट्रेट, 2400 × 3200 px करके', '3.1 MB', '2400 × 3200 px', '85%'],
                ['A4 मार्कशीट, 2480 × 3508 px', '1.3 MB', 'पिक्सेल उतने ही', '80%'],
                ['बहुत बारीकी वाली तस्वीर, 4000 × 3000 px', '6.4 MB', 'करीब 2890 × 2170 px', '56%'],
              ],
            },
          },
          {
            h: '1 MB यानी 1000 KB या 1024 KB?',
            p: ['इस पर सब एक जैसे नहीं गिनते। 1010 KB की फ़ाइल एक वेबसाइट पर चल जाती है और दूसरी पर नहीं। यहाँ साइज़ 1000 KB यानी 10,24,000 बाइट रखा है, जो 10,48,576 बाइट वाले 1 MB से कम है। कोई वेबसाइट 1 MB को पूरे 10,00,000 बाइट मानती हो तो 970 लिखें।'],
          },
          {
            h: 'कब 1 MB से बड़ी फ़ोटो ही रखें',
            p: ['बड़ा प्रिंट निकालना हो, बाद में क्रॉप करना हो या डिज़ाइनर को देनी हो तो असली फ़ोटो रखें। साइज़ कम करने के बाद वापस पहले जैसी नहीं होती, इसलिए छोटी कॉपी अलग नाम से सेव करें।'],
          },
        ],
        faq: [
          { q: 'मेरी तस्वीर 1 MB से बड़ा PNG स्क्रीनशॉट है। क्या वह चलेगा?', a: 'हाँ, वह JPG बन जाएगा। स्क्रीनशॉट के अक्षरों के आसपास हल्के धब्बे आ सकते हैं। वेबसाइट PNG लेती हो तो स्क्रीनशॉट की चौड़ाई घटाना अक्सर ज़्यादा साफ़ रहता है।' },
          { q: 'क्या iPhone की HEIC फ़ोटो यहाँ खुलती है?', a: 'हाँ। वह JPG में सेव होती है, जिसे ज़्यादातर वेबसाइट ले लेती हैं।' },
        ],
      },
    },
  },
  {
    tool: 'signature-resizer',
    id: '10kb',
    set: { quick: 'custom', unit: 'px', w: 354, h: 157, dpi: 200, minKB: 2, maxKB: 10 },
    text: {
      en: {
        label: '10 KB',
        h1: 'Signature under 10 KB',
        title: 'Signature Resize to 10 KB (4.5 × 2 cm)',
        description: 'Make a signature JPG under 10 KB. Opens at 354 × 157 px, which is 4.5 × 2 cm at 200 DPI, the size the Protean PAN page asks for.',
        steps: [
          'Sign on plain white paper with a dark pen and take a photo straight from above.',
          'Add the photo. The crop box moves to the ink by itself.',
          'The size is 354 × 157 px and the limit 10 KB. Change them if your form gives other numbers.',
          'When all checks say Pass, download the JPG.',
        ],
        sections: [
          {
            h: 'How sharp a signature is at 10 KB',
            p: ['A test signature on grey, unevenly lit paper gave these results after the tool cleaned the paper to white:'],
            table: {
              head: ['Width × height', 'File size', 'JPG quality'],
              rows: [
                ['140 × 60 px', '5 KB', '98%'],
                ['280 × 120 px', '9 KB', '95%'],
                ['354 × 157 px', '9 KB', '91%'],
                ['400 × 200 px', '10 KB', '85%'],
              ],
            },
          },
          {
            h: 'Why this works better than plain compression',
            p: [
              'In a photo of paper, much of the data describes shadows and paper grain, not the pen strokes. This tool removes them, so the 10 KB goes to the ink. Leave Clean paper to pure white switched on. If thin strokes vanish, raise Keep faint strokes.',
            ],
          },
          {
            h: 'Forms with this limit',
            p: ['Protean states a maximum of 10 KB for the signature in PAN applications that need image files. The other PAN agency, UTIITSL, uses 400 × 200 px and a higher limit according to guides, so check which website you are on. If you apply for PAN, the PAN Card Photo & Signature Resizer has both.'],
          },
        ],
        faq: [
          { q: 'Why is the minimum set to 2 KB?', a: 'The portal names only a maximum. The small minimum guards against a file so tiny that nobody could read the signature. You can set it to 0.' },
          { q: 'The strokes look broken. What helps?', a: 'Sign again with a thicker pen, not a pencil or a light gel pen. A signature that fills the width of the frame also keeps more pixels per stroke.' },
        ],
      },
      hi: {
        label: '10 KB',
        h1: 'सिग्नेचर 10 KB के अंदर',
        title: 'सिग्नेचर 10 KB में करें (4.5 × 2 cm)',
        description: 'सिग्नेचर की JPG 10 KB के अंदर बनाएँ। साइज़ 354 × 157 px रखा है, यानी 200 DPI पर 4.5 × 2 cm, जो Protean का PAN पेज माँगता है।',
        steps: [
          'सफ़ेद कागज़ पर गहरे पेन से सिग्नेचर करें और ठीक ऊपर से फ़ोटो लें।',
          'फ़ोटो यहाँ डालें। क्रॉप बॉक्स अपने आप स्याही पर आ जाएगा।',
          'साइज़ 354 × 157 px और लिमिट 10 KB है। आपके फ़ॉर्म में कुछ और लिखा हो तो बदल दें।',
          'सभी जाँच में “पास” दिखे तो JPG डाउनलोड करें।',
        ],
        sections: [
          {
            h: '10 KB में सिग्नेचर कितना साफ़ रहता है',
            p: ['मटमैले कागज़ और एक तरफ़ से कम रोशनी वाली टेस्ट फ़ोटो से, टूल के कागज़ सफ़ेद करने के बाद ये नतीजे मिले:'],
            table: {
              head: ['चौड़ाई × ऊँचाई', 'फ़ाइल साइज़', 'JPG क्वालिटी'],
              rows: [
                ['140 × 60 px', '5 KB', '98%'],
                ['280 × 120 px', '9 KB', '95%'],
                ['354 × 157 px', '9 KB', '91%'],
                ['400 × 200 px', '10 KB', '85%'],
              ],
            },
          },
          {
            h: 'सीधे KB घटाने से यह बेहतर क्यों है',
            p: ['कागज़ की फ़ोटो में काफ़ी जगह परछाईं और कागज़ की बनावट ले जाती है, पेन की लकीरें नहीं। यह टूल उन्हें हटा देता है, इसलिए 10 KB स्याही के काम आते हैं। कागज़ को सफ़ेद करने वाला विकल्प चालू रखें। पतली लकीरें ग़ायब हों तो हल्की लकीरें बचाने वाला स्लाइडर बढ़ाएँ।'],
          },
          {
            h: 'यह लिमिट कहाँ मिलती है',
            p: ['PAN के जिन आवेदनों में तस्वीर की फ़ाइल देनी होती है, उनमें Protean ने सिग्नेचर के लिए ज़्यादा से ज़्यादा 10 KB लिखा है। गाइड के हिसाब से दूसरी एजेंसी UTIITSL 400 × 200 px और इससे बड़ी लिमिट रखती है, इसलिए देख लें कि आप किस वेबसाइट पर हैं। PAN के लिए PAN कार्ड फ़ोटो और सिग्नेचर रिसाइज़र में दोनों हैं।'],
          },
        ],
        faq: [
          { q: 'कम से कम साइज़ 2 KB क्यों रखा है?', a: 'पोर्टल सिर्फ़ ज़्यादा से ज़्यादा साइज़ बताता है। 2 KB इसलिए रखा है कि फ़ाइल इतनी छोटी न बने कि सिग्नेचर पढ़ा ही न जाए। चाहें तो 0 कर दें।' },
          { q: 'लकीरें टूटी हुई दिख रही हैं। क्या करूँ?', a: 'मोटे पेन से दोबारा सिग्नेचर करें, पेंसिल या हल्के जेल पेन से नहीं। सिग्नेचर फ़्रेम की पूरी चौड़ाई में हो तो हर लकीर को ज़्यादा पिक्सेल मिलते हैं।' },
        ],
      },
    },
  },
  {
    tool: 'signature-resizer',
    id: '20kb',
    set: { quick: '0', unit: 'px', w: 140, h: 60, dpi: 200, minKB: 10, maxKB: 20 },
    text: {
      en: {
        label: '20 KB',
        h1: 'Signature of 10 to 20 KB, 140 × 60 px',
        title: 'Signature Resize to 20 KB, 140 × 60 px',
        description: 'Resize a signature to 140 × 60 px and 10 to 20 KB for bank and exam forms. A signature that is too light is raised to 10 KB with no change to it.',
        steps: [
          'Add a photo or scan of your signature.',
          'Check that the box holds the whole signature and nothing else, such as a printed line or your name.',
          'Keep 140 × 60 px, or pick 6 × 2 cm in Quick size when the form gives centimetres.',
          'Download when File size shows Pass between 10 and 20 KB.',
        ],
        sections: [
          {
            h: 'The hard part is the lower limit',
            p: [
              '140 × 60 px is only 8,400 pixels. Our test signature needed 5 KB at the best quality, half of the 10 KB minimum. No quality setting can fix that. The tool therefore adds an invisible comment inside the JPG until the file is a little over 10 KB. The picture stays exactly the same and it is still a normal JPG.',
            ],
          },
          {
            h: 'Which size to choose',
            p: ['The same 10 to 20 KB range appears with different dimensions. File sizes are from our test signature.'],
            table: {
              head: ['Size', 'Pixels at 200 DPI', 'File'],
              rows: [
                ['140 × 60 px (IBPS)', '140 × 60', '5 KB, raised to 10 KB'],
                ['3.5 × 1.5 cm', '276 × 118', '11 KB'],
                ['6 × 2 cm (reported for SSC CGL 2026)', '472 × 157', '16 KB'],
              ],
            },
          },
          {
            h: 'What gets a signature refused',
            p: ['Capital letters are normally not accepted, so sign in running handwriting. Use the same signature you will make on the attendance sheet. Do not type your name in a handwriting font.'],
          },
        ],
        faq: [
          { q: 'It looks tiny on my screen. Is that right?', a: 'Yes. 140 × 60 px is about the size of a small button on a screen. Do not enlarge it when the form names this size, because the pixels are checked.' },
          { q: 'My form allows up to 20 KB but no minimum. What do I change?', a: 'Set Min KB to 0. You can also use more pixels, for example 400 × 200, which came to 18 KB in our test and looks much sharper.' },
        ],
      },
      hi: {
        label: '20 KB',
        h1: 'सिग्नेचर 10 से 20 KB, 140 × 60 px',
        title: 'सिग्नेचर 20 KB में करें, 140 × 60 px',
        description: 'बैंक और परीक्षा के फ़ॉर्म के लिए सिग्नेचर 140 × 60 px और 10 से 20 KB में बनाएँ। फ़ाइल हल्की रह जाए तो तस्वीर बदले बिना 10 KB तक पहुँचती है।',
        steps: [
          'सिग्नेचर की फ़ोटो या स्कैन डालें।',
          'देखें कि बॉक्स में पूरा सिग्नेचर है और कुछ और नहीं, जैसे छपी हुई लाइन या आपका नाम।',
          '140 × 60 px रहने दें। फ़ॉर्म में cm लिखा हो तो “तैयार साइज़” में 6 × 2 cm चुनें।',
          'फ़ाइल साइज़ 10 से 20 KB के बीच “पास” दिखाए तो डाउनलोड करें।',
        ],
        sections: [
          {
            h: 'असली दिक्कत नीचे वाली लिमिट है',
            p: ['140 × 60 px में सिर्फ़ 8,400 पिक्सेल होते हैं। हमारा टेस्ट सिग्नेचर सबसे अच्छी क्वालिटी पर भी 5 KB का बना, यानी 10 KB का आधा। क्वालिटी बढ़ाकर इसे ठीक नहीं किया जा सकता। इसलिए टूल JPG के अंदर एक न दिखने वाला कमेंट जोड़ता है, जब तक फ़ाइल 10 KB से ज़रा ऊपर न पहुँच जाए। तस्वीर वही रहती है और फ़ाइल आम JPG ही होती है।'],
          },
          {
            h: 'कौन सा साइज़ चुनें',
            p: ['10 से 20 KB की यही रेंज अलग-अलग चौड़ाई-ऊँचाई के साथ माँगी जाती है। फ़ाइल साइज़ हमारे टेस्ट सिग्नेचर के हैं।'],
            table: {
              head: ['साइज़', '200 DPI पर पिक्सेल', 'फ़ाइल'],
              rows: [
                ['140 × 60 px (IBPS)', '140 × 60', '5 KB, बढ़ाकर 10 KB'],
                ['3.5 × 1.5 cm', '276 × 118', '11 KB'],
                ['6 × 2 cm (SSC CGL 2026 के लिए बताया गया)', '472 × 157', '16 KB'],
              ],
            },
          },
          {
            h: 'सिग्नेचर किन वजहों से रिजेक्ट होता है',
            p: ['कैपिटल अक्षरों वाला सिग्नेचर आम तौर पर नहीं चलता, इसलिए अपनी चलती लिखाई में करें। वही सिग्नेचर करें जो परीक्षा के दिन हाज़िरी शीट पर करेंगे। हैंडराइटिंग वाले फ़ॉन्ट में नाम टाइप करके न लगाएँ।'],
          },
        ],
        faq: [
          { q: 'स्क्रीन पर सिग्नेचर बहुत छोटा दिख रहा है। क्या यह सही है?', a: 'हाँ। 140 × 60 px स्क्रीन पर एक छोटे बटन जितना ही होता है। फ़ॉर्म में यही साइज़ लिखा हो तो इसे बड़ा न करें, पिक्सेल की जाँच होती है।' },
          { q: 'मेरे फ़ॉर्म में 20 KB तक लिखा है, कम से कम कुछ नहीं। क्या बदलूँ?', a: 'कम से कम KB में 0 कर दें। पिक्सेल भी बढ़ा सकते हैं, जैसे 400 × 200। हमारे टेस्ट में वह 18 KB का बना और कहीं ज़्यादा साफ़ दिखा।' },
        ],
      },
    },
  },
  {
    tool: 'image-resize',
    id: '35x45mm',
    set: { mode: 'size', keep: false, w: 413, h: 531, fit: 'cover', fmt: 'jpeg' },
    text: {
      en: {
        label: '35 × 45 mm (413 × 531 px)',
        h1: 'Resize a photo to 35 × 45 mm at 300 DPI',
        title: '35 × 45 mm Photo in Pixels: Resize to 413 × 531',
        description: 'Turn a photo into 35 × 45 mm (3.5 × 4.5 cm) passport size at 300 DPI, which is 413 × 531 px. Includes the pixel table for 200 and 600 DPI.',
        steps: [
          'Crop your photo around the head and shoulders, then add it here.',
          'Width 413 and height 531 are filled in. The photo is trimmed to that shape, not stretched.',
          'Look at the top of the head. The tool keeps the centre, so a photo with little space above the hair can lose a few rows.',
          'Download the JPG.',
        ],
        sections: [
          {
            h: '35 × 45 mm in pixels',
            p: ['Millimetres are the size on paper. The number of pixels depends on the DPI: millimetres ÷ 25.4 × DPI.'],
            table: {
              head: ['DPI', 'Pixels', 'Used for'],
              rows: [
                ['200', '276 × 354', 'Online forms with a small KB limit'],
                ['300', '413 × 531', 'Printing, and forms that name 300 DPI'],
                ['600', '827 × 1063', 'High quality prints and scans'],
              ],
            },
          },
          {
            h: 'Printing it at the right size',
            p: [
              'A pixel count alone does not tell a printer how large 35 mm is, and this tool does not write a DPI value into the file. Set the picture to 35 × 45 mm in a document or photo program before you print, or use the Passport Photo Maker, which places several copies on one sheet at the correct size.',
            ],
          },
          {
            h: 'What is cut from a camera photo',
            p: ['Phone photos are usually 3:4, while 35 × 45 is 7:9. A 3000 × 4000 px photo keeps its full width and loses about 70 rows at the top and at the bottom. That is little, but the head will still be small if you stood far away, so crop first.'],
          },
        ],
        faq: [
          { q: 'Is 3.5 × 4.5 cm the same as 35 × 45 mm?', a: 'Yes. 1 cm is 10 mm, so only the unit is different.' },
          { q: 'How many KB will it be?', a: 'Our two test photos came to 32 and 53 KB at the preset 90% quality. If your form has a KB limit, use Resize Image to KB with the same 413 × 531 px.' },
        ],
      },
      hi: {
        label: '35 × 45 mm (413 × 531 px)',
        h1: 'फ़ोटो को 35 × 45 mm, 300 DPI में करें',
        title: '35 × 45 mm फ़ोटो: 413 × 531 px में बदलें',
        description: 'फ़ोटो को 300 DPI पर 35 × 45 mm (3.5 × 4.5 cm) पासपोर्ट साइज़ में बदलें, यानी 413 × 531 px। 200 और 600 DPI के पिक्सेल भी टेबल में दिए हैं।',
        steps: [
          'फ़ोटो को सिर और कंधों तक क्रॉप करें, फिर यहाँ डालें।',
          'चौड़ाई 413 और ऊँचाई 531 पहले से भरी है। फ़ोटो खिंचती नहीं, फ़ालतू किनारा कटता है।',
          'सिर के ऊपर का हिस्सा देखें। टूल बीच का हिस्सा रखता है, इसलिए बालों के ऊपर जगह कम हो तो थोड़ा कट सकता है।',
          'JPG डाउनलोड करें।',
        ],
        sections: [
          {
            h: '35 × 45 mm कितने पिक्सेल होते हैं',
            p: ['mm कागज़ पर साइज़ है। पिक्सेल कितने होंगे, यह DPI पर टिका है: mm ÷ 25.4 × DPI।'],
            table: {
              head: ['DPI', 'पिक्सेल', 'कहाँ काम आता है'],
              rows: [
                ['200', '276 × 354', 'कम KB वाले ऑनलाइन फ़ॉर्म'],
                ['300', '413 × 531', 'प्रिंट, और जहाँ 300 DPI लिखा हो'],
                ['600', '827 × 1063', 'अच्छी क्वालिटी के प्रिंट और स्कैन'],
              ],
            },
          },
          {
            h: 'सही साइज़ में प्रिंट कैसे करें',
            p: ['सिर्फ़ पिक्सेल से प्रिंटर को पता नहीं चलता कि 35 mm कितना है, और यह टूल फ़ाइल में DPI नहीं लिखता। प्रिंट से पहले किसी डॉक्यूमेंट या फ़ोटो ऐप में तस्वीर का साइज़ 35 × 45 mm रखें, या “पासपोर्ट साइज़ फ़ोटो बनाएँ” टूल लें, जो एक शीट पर सही साइज़ की कई कॉपी लगा देता है।'],
          },
          {
            h: 'कैमरे की फ़ोटो से क्या कटता है',
            p: ['फ़ोन की फ़ोटो आम तौर पर 3:4 की होती है और 35 × 45 का अनुपात 7:9 है। 3000 × 4000 px की फ़ोटो की पूरी चौड़ाई बचती है, और ऊपर-नीचे से करीब 70-70 पिक्सेल कटते हैं। यह बहुत कम है, पर आप दूर खड़े थे तो चेहरा छोटा ही रहेगा, इसलिए पहले क्रॉप करें।'],
          },
        ],
        faq: [
          { q: 'क्या 3.5 × 4.5 cm और 35 × 45 mm एक ही हैं?', a: 'हाँ। 1 cm में 10 mm होते हैं, इसलिए फ़र्क़ सिर्फ़ लिखने के तरीके का है।' },
          { q: 'फ़ाइल कितने KB की बनेगी?', a: 'पहले से रखी 90% क्वालिटी पर हमारी दो टेस्ट फ़ोटो 32 और 53 KB की बनीं। फ़ॉर्म में KB की लिमिट हो तो “फ़ोटो का साइज़ KB में कम करें” टूल में यही 413 × 531 px भरें।' },
        ],
      },
    },
  },
  {
    tool: 'image-resize',
    id: '200x230',
    set: { mode: 'size', keep: false, w: 200, h: 230, fit: 'cover', fmt: 'jpeg' },
    text: {
      en: {
        label: '200 × 230 px',
        h1: 'Resize a photo to 200 × 230 pixels',
        title: 'Resize Photo to 200 × 230 Pixels for Bank Forms',
        description: 'Resize a photo to exactly 200 × 230 px, the size IBPS bank forms ask for. See what gets cropped and why the file may be under the 20 KB minimum.',
        steps: [
          'Crop to head and shoulders, leaving a little wall above the hair.',
          'Add the photo. 200 × 230 px is set, and anything outside that shape is trimmed.',
          'Check the file size shown next to the preview against your form.',
          'Download the JPG.',
        ],
        sections: [
          {
            h: 'This shape is almost square',
            p: [
              '200 × 230 is wider than a normal passport photo. From an upright 3000 × 4000 px phone photo the tool keeps the middle 3450 rows and drops about 275 at the top and 275 at the bottom. If the head is near the top edge, that cuts into the hair, so crop first.',
              'A studio photo in 3.5 × 4.5 cm also loses some height, because its shape is not the same as 200 × 230 px.',
            ],
          },
          {
            h: 'Pixels are right, KB may be too low',
            p: ['IBPS wants 20 to 50 KB. At the preset 90% quality, 200 × 230 px can be lighter than that:'],
            table: {
              head: ['Test photo', 'File at 90% quality', 'Inside 20 to 50 KB?'],
              rows: [
                ['Smooth portrait on a plain wall', '9 KB', 'No'],
                ['Portrait with more detail', '16 KB', 'No'],
              ],
            },
          },
          {
            h: 'How to get into the range',
            p: ['Use the IBPS Photo & Signature Resizer when you apply for a bank post. It makes the same 200 × 230 px and also brings the file above the minimum. This page is the better choice when a form gives only the pixels.'],
          },
        ],
        faq: [
          { q: 'Can I keep the whole photo without cropping?', a: 'Yes. Choose Fit inside and pad under When the shape differs. The empty strips are filled with white unless you pick another colour.' },
          { q: 'My face looks stretched. What happened?', a: 'Stretch to exact size was chosen. Go back to Fill and crop, which never changes the proportions of the face.' },
        ],
      },
      hi: {
        label: '200 × 230 px',
        h1: 'फ़ोटो को 200 × 230 पिक्सेल में करें',
        title: 'फ़ोटो 200 × 230 px में करें, बैंक फ़ॉर्म के लिए',
        description: 'फ़ोटो को ठीक 200 × 230 px में बदलें, जो IBPS के बैंक फ़ॉर्म माँगते हैं। जानें कि क्या कटता है और फ़ाइल 20 KB से कम क्यों रह सकती है।',
        steps: [
          'सिर और कंधों तक क्रॉप करें, बालों के ऊपर थोड़ी दीवार छोड़ें।',
          'फ़ोटो डालें। 200 × 230 px पहले से भरा है, इस आकार से बाहर का हिस्सा कट जाता है।',
          'प्रीव्यू के पास लिखा KB अपने फ़ॉर्म से मिलाएँ।',
          'JPG डाउनलोड करें।',
        ],
        sections: [
          {
            h: 'यह आकार लगभग चौकोर है',
            p: [
              '200 × 230 आम पासपोर्ट फ़ोटो से चौड़ा होता है। फ़ोन की खड़ी 3000 × 4000 px फ़ोटो में से टूल बीच के 3450 पिक्सेल रखता है और ऊपर-नीचे से करीब 275-275 हटा देता है। सिर ऊपर के किनारे के पास हो तो बाल कट जाएँगे, इसलिए पहले क्रॉप करें।',
              'स्टूडियो की 3.5 × 4.5 cm फ़ोटो की भी थोड़ी ऊँचाई कटेगी, क्योंकि उसका आकार 200 × 230 px जैसा नहीं है।',
            ],
          },
          {
            h: 'पिक्सेल सही, पर KB कम पड़ सकते हैं',
            p: ['IBPS को 20 से 50 KB चाहिए। पहले से रखी 90% क्वालिटी पर 200 × 230 px की फ़ाइल इससे हल्की बन सकती है:'],
            table: {
              head: ['टेस्ट फ़ोटो', '90% क्वालिटी पर फ़ाइल', '20 से 50 KB में?'],
              rows: [
                ['सादी दीवार के आगे पोर्ट्रेट', '9 KB', 'नहीं'],
                ['ज़्यादा बारीकी वाला पोर्ट्रेट', '16 KB', 'नहीं'],
              ],
            },
          },
          {
            h: 'सही रेंज में कैसे लाएँ',
            p: ['बैंक की नौकरी के फ़ॉर्म के लिए IBPS फ़ोटो और सिग्नेचर रिसाइज़र लें। वह यही 200 × 230 px बनाता है और फ़ाइल को कम से कम साइज़ से ऊपर भी ले आता है। जिस फ़ॉर्म में सिर्फ़ पिक्सेल दिए हों, वहाँ यह पेज ठीक है।'],
          },
        ],
        faq: [
          { q: 'क्या बिना काटे पूरी फ़ोटो रख सकता हूँ?', a: 'हाँ। “आकार अलग हो तो” में “पूरी फ़ोटो रखें, खाली जगह भरें” चुनें। खाली पट्टी सफ़ेद भरती है, चाहें तो रंग बदल लें।' },
          { q: 'चेहरा खिंचा हुआ दिख रहा है। क्या हुआ?', a: '“खींचकर तय साइज़ में लाएँ” चुना हुआ है। वापस “भरें और किनारे काटें” चुनें, उसमें चेहरे का अनुपात नहीं बदलता।' },
        ],
      },
    },
  },
  {
    tool: 'image-resize',
    id: '1080x1080',
    set: { mode: 'size', preset: '1080x1080', keep: false, w: 1080, h: 1080, fit: 'cover' },
    text: {
      en: {
        label: '1080 × 1080 px',
        h1: 'Resize a picture to 1080 × 1080 square',
        title: 'Resize Image to 1080 × 1080 Pixels (Square)',
        description: 'Make a 1080 × 1080 px square for posts, product photos and profile pictures. Crop to fill the square or keep the full picture with borders.',
        steps: [
          'Add one or more pictures. All of them become 1080 × 1080 px.',
          'Leave Fill and crop on for people and food, where the edges do not matter.',
          'Choose Fit inside and pad for posters and product photos that must not be cut, then pick the padding colour.',
          'Download each square, or all of them as a ZIP.',
        ],
        sections: [
          {
            h: 'How much of the picture survives',
            p: ['A square throws away more than you may expect. The tool keeps the centre:'],
            table: {
              head: ['Original', 'Part that is kept', 'Lost with crop'],
              rows: [
                ['3000 × 4000 px, upright phone photo', '3000 × 3000 px', '500 px above and 500 px below, a quarter of the photo'],
                ['4000 × 3000 px, sideways phone photo', '3000 × 3000 px', '500 px on the left and on the right'],
                ['1920 × 1080 px, screenshot or video frame', '1080 × 1080 px', '420 px on each side, 44% of the picture'],
              ],
            },
          },
          {
            h: 'Off-centre subjects',
            p: ['If the person stands to one side, cut a square around them in the Image Cropper first and bring that here. Then nothing more is trimmed.'],
          },
          {
            h: 'Small originals',
            p: ['A 600 px picture is enlarged to 1080 and looks soft. Tick Don\'t enlarge smaller images to avoid that. The file then stays below 1080 px, and a 600 × 800 px photo stays 600 × 800 and does not become a square. Crop such a photo to a square first.'],
          },
        ],
        faq: [
          { q: 'Should I save as JPG or PNG?', a: 'The original format is kept unless you change it. Our test photos were about 160 to 520 KB as JPG, and one was 1.8 MB as PNG. PNG is worth it for logos and pictures with text.' },
          { q: 'What does the padded version of an upright photo look like?', a: 'A 3:4 photo becomes 810 px wide in the middle, with a 135 px strip on the left and right in the colour you choose.' },
        ],
      },
      hi: {
        label: '1080 × 1080 px',
        h1: 'फ़ोटो को 1080 × 1080 चौकोर करें',
        title: 'फ़ोटो 1080 × 1080 px (चौकोर) में बदलें',
        description: 'पोस्ट, प्रोडक्ट फ़ोटो और प्रोफ़ाइल के लिए 1080 × 1080 px की चौकोर फ़ोटो बनाएँ। किनारे काटकर भरें या पूरी फ़ोटो रखकर बॉर्डर दें।',
        steps: [
          'एक या कई फ़ोटो चुनें। सब 1080 × 1080 px की बनेंगी।',
          'लोगों और खाने की फ़ोटो में “भरें और किनारे काटें” रहने दें, वहाँ किनारे ज़रूरी नहीं होते।',
          'पोस्टर या प्रोडक्ट फ़ोटो न कटे, इसके लिए “पूरी फ़ोटो रखें, खाली जगह भरें” चुनें और रंग तय करें।',
          'हर फ़ोटो अलग से या सब ZIP में डाउनलोड करें।',
        ],
        sections: [
          {
            h: 'फ़ोटो का कितना हिस्सा बचता है',
            p: ['चौकोर करने में अंदाज़े से ज़्यादा हिस्सा कटता है। टूल बीच का हिस्सा रखता है:'],
            table: {
              head: ['असली फ़ोटो', 'जो बचता है', 'जो कटता है'],
              rows: [
                ['3000 × 4000 px, खड़ी फ़ोटो', '3000 × 3000 px', 'ऊपर और नीचे से 500-500 px, यानी एक चौथाई'],
                ['4000 × 3000 px, आड़ी फ़ोटो', '3000 × 3000 px', 'बाएँ और दाएँ से 500-500 px'],
                ['1920 × 1080 px, स्क्रीनशॉट या वीडियो का फ़्रेम', '1080 × 1080 px', 'दोनों तरफ़ 420-420 px, यानी 44%'],
              ],
            },
          },
          {
            h: 'चेहरा या चीज़ बीच में न हो तो',
            p: ['पहले “फ़ोटो क्रॉप करें” टूल में उसके चारों ओर चौकोर हिस्सा काट लें और वह फ़ोटो यहाँ लाएँ। फिर कुछ और नहीं कटेगा।'],
          },
          {
            h: 'असली फ़ोटो छोटी हो तो',
            p: ['600 px की फ़ोटो खिंचकर 1080 की होगी और हल्की धुंधली दिखेगी। इससे बचने के लिए “छोटी फ़ोटो को बड़ा न करें” चुनें। तब फ़ाइल 1080 px से छोटी रहेगी, और 600 × 800 px की फ़ोटो 600 × 800 ही रहेगी, चौकोर नहीं बनेगी। ऐसी फ़ोटो को पहले चौकोर क्रॉप कर लें।'],
          },
        ],
        faq: [
          { q: 'JPG में सेव करूँ या PNG में?', a: 'आप न बदलें तो असली फ़ॉर्मैट ही रहता है। हमारी टेस्ट फ़ोटो JPG में करीब 160 से 520 KB की बनीं और एक PNG में 1.8 MB की। लोगो और लिखावट वाली तस्वीरों के लिए PNG ठीक है।' },
          { q: 'खड़ी फ़ोटो को बिना काटे चौकोर करने पर कैसी दिखेगी?', a: '3:4 की फ़ोटो बीच में 810 px चौड़ी रहेगी और बाएँ-दाएँ 135-135 px की पट्टी आपके चुने रंग की होगी।' },
        ],
      },
    },
  },
  {
    tool: 'image-resize',
    id: '1920x1080',
    set: { mode: 'size', preset: '1920x1080', keep: false, w: 1920, h: 1080, fit: 'cover' },
    text: {
      en: {
        label: '1920 × 1080 px',
        h1: 'Resize a picture to 1920 × 1080 (Full HD)',
        title: 'Resize Image to 1920 × 1080 Pixels, Full HD 16:9',
        description: 'Convert a photo to 1920 × 1080 px for a desktop wallpaper, a slide or a video. See what a 16:9 crop removes from upright and sideways photos.',
        steps: [
          'Add the picture. The size is set to 1920 × 1080.',
          'Look at the top and bottom of the preview, since that is where a wide shape cuts.',
          'For an upright photo choose Fit inside and pad, and pick black or a colour from your slide.',
          'Download it and set it as wallpaper or place it in your slide.',
        ],
        sections: [
          {
            h: 'Wide shapes are hard on phone photos',
            p: ['1920 × 1080 is 16:9. Phone cameras usually take 4:3 photos, so something has to go:'],
            table: {
              head: ['Original', 'Kept after crop', 'Share of the picture'],
              rows: [
                ['4000 × 3000 px, sideways', '4000 × 2250 px', '75%'],
                ['3000 × 4000 px, upright', '3000 × 1688 px', '42%'],
                ['1080 × 1920 px, story or reel', '1080 × 608 px', '32%, and it is then enlarged'],
              ],
            },
          },
          {
            h: 'Upright photos on a wide screen',
            p: ['With Fit inside and pad, an upright 3:4 photo becomes 810 px wide in the middle of the screen with 555 px of colour on each side. That is usually better than a crop that cuts off half the person.'],
          },
          {
            h: 'Is the original large enough?',
            p: ['Full HD has about 2.07 million pixels. A 12 megapixel photo has almost six times that, so it is made smaller and stays sharp. A picture 1280 px wide is enlarged one and a half times, and forwarded images are often even smaller. Those will look soft on a large monitor.'],
          },
        ],
        faq: [
          { q: 'Is this the right size for a 4K screen?', a: 'It will fill the screen, but with a quarter of its pixels. Pick 3840 × 2160 in the Preset list if your photo is at least that wide.' },
          { q: 'How large will the file be?', a: 'Our two camera test photos were about 310 KB and 900 KB as JPG at 90% quality. The higher number is a scene full of fine detail.' },
        ],
      },
      hi: {
        label: '1920 × 1080 px',
        h1: 'फ़ोटो को 1920 × 1080 (Full HD) में करें',
        title: 'फ़ोटो 1920 × 1080 px (Full HD, 16:9) में बदलें',
        description: 'डेस्कटॉप वॉलपेपर, स्लाइड या वीडियो के लिए फ़ोटो को 1920 × 1080 px में बदलें। जानें कि 16:9 में खड़ी और आड़ी फ़ोटो का कितना हिस्सा कटता है।',
        steps: [
          'फ़ोटो चुनें। साइज़ 1920 × 1080 पर रखा है।',
          'प्रीव्यू में ऊपर और नीचे का हिस्सा देखें, चौड़े आकार में वहीं से कटता है।',
          'खड़ी फ़ोटो के लिए “पूरी फ़ोटो रखें, खाली जगह भरें” चुनें और काला या अपनी स्लाइड का रंग लें।',
          'डाउनलोड करके वॉलपेपर लगाएँ या स्लाइड में डालें।',
        ],
        sections: [
          {
            h: 'फ़ोन की फ़ोटो चौड़े आकार में काफ़ी कटती है',
            p: ['1920 × 1080 का अनुपात 16:9 है। फ़ोन आम तौर पर 4:3 की फ़ोटो लेते हैं, इसलिए कुछ हिस्सा जाएगा ही:'],
            table: {
              head: ['असली फ़ोटो', 'काटने के बाद बचा', 'फ़ोटो का हिस्सा'],
              rows: [
                ['4000 × 3000 px, आड़ी', '4000 × 2250 px', '75%'],
                ['3000 × 4000 px, खड़ी', '3000 × 1688 px', '42%'],
                ['1080 × 1920 px, स्टोरी या रील', '1080 × 608 px', '32%, और फिर खींचकर बड़ी होती है'],
              ],
            },
          },
          {
            h: 'चौड़ी स्क्रीन पर खड़ी फ़ोटो',
            p: ['“पूरी फ़ोटो रखें, खाली जगह भरें” चुनने पर 3:4 की खड़ी फ़ोटो बीच में 810 px चौड़ी रहती है और दोनों तरफ़ 555-555 px में रंग भरता है। आधे इंसान को काट देने वाले क्रॉप से यह अक्सर बेहतर लगता है।'],
          },
          {
            h: 'क्या असली फ़ोटो काफ़ी बड़ी है?',
            p: ['Full HD में करीब 20.7 लाख पिक्सेल होते हैं। 12 मेगापिक्सेल की फ़ोटो में इससे लगभग छह गुना होते हैं, इसलिए वह छोटी होकर साफ़ रहती है। 1280 px चौड़ी तस्वीर डेढ़ गुना खिंचती है, और फ़ॉरवर्ड की हुई तस्वीरें अक्सर इससे भी छोटी होती हैं। वे बड़े मॉनिटर पर धुंधली दिखेंगी।'],
          },
        ],
        faq: [
          { q: 'क्या यह 4K स्क्रीन के लिए सही साइज़ है?', a: 'स्क्रीन भर जाएगी, पर 4K के एक चौथाई पिक्सेल ही होंगे। आपकी फ़ोटो उतनी चौड़ी हो तो “तैयार साइज़” में 3840 × 2160 चुनें।' },
          { q: 'फ़ाइल कितनी बड़ी बनेगी?', a: '90% क्वालिटी की JPG में हमारी दो कैमरा टेस्ट फ़ोटो करीब 310 KB और 900 KB की बनीं। बड़ी वाली में बहुत बारीकी थी।' },
        ],
      },
    },
  },
  {
    tool: 'video-compress',
    id: '10mb',
    set: { mode: 'size', mb: 10, res: '480' },
    text: {
      en: {
        label: '10 MB',
        h1: 'Compress a video to 10 MB',
        title: 'Compress Video to 10 MB: How Many Minutes Fit',
        description: 'Reduce a video to about 10 MB at 480p. See how long a clip can be before it turns blocky, and which resolution to pick for upright videos.',
        steps: [
          'Trim the clip first if you can. Half the length means twice the data for every second.',
          'Add the video. Target size is 10 MB and resolution 480p.',
          'Read the line above the button: it shows the picture bitrate and the estimated size.',
          'Press Compress video and keep this tab open and in front until it is done.',
        ],
        sections: [
          {
            h: 'Length decides everything',
            p: ['10 MB is a fixed amount of data that all the seconds share. The table shows the longest clip at which the 10 MB target still gives the bitrate of this tool\'s own Medium and Low quality levels, at 30 fps with sound.'],
            table: {
              head: ['Resolution', 'Medium quality up to', 'Low quality up to'],
              rows: [
                ['1920 × 1080', '25 seconds', '48 seconds'],
                ['1280 × 720', '54 seconds', '1 min 41 s'],
                ['854 × 480', '1 min 52 s', '3 min 18 s'],
                ['640 × 360', '3 min', '4 min 56 s'],
              ],
            },
          },
          {
            h: 'Upright videos: choose 720p or 1080p',
            p: ['The resolution setting limits the height. An upright 1080 × 1920 video at 480p becomes only 270 px wide, which looks poor on any screen. At 720p it is 405 px wide and at 1080p about 608 px. For a one minute upright clip 720p is a good choice at 10 MB.'],
          },
          {
            h: 'Longer than seven minutes',
            p: ['The picture never gets less than 80 kbps here. With sound on, a clip of more than about seven and a half minutes can come out above the target at any resolution. Cut it into parts, or switch off Keep sound if nobody speaks.'],
          },
        ],
        faq: [
          { q: 'Will the file be exactly 10 MB?', a: 'No, it is a target. Our 40 second test clip at 480p came out at about 7 MB, since the browser did not need all the data it was allowed. If the limit is strict, look at the final size before you send it.' },
          { q: 'Does a lower frame rate help?', a: 'For a talking person or a screen recording, yes. At 15 fps each frame gets twice the data. For sport or dancing keep 30.' },
        ],
      },
      hi: {
        label: '10 MB',
        h1: 'वीडियो को 10 MB में करें',
        title: 'वीडियो 10 MB में करें: कितने मिनट आ सकते हैं',
        description: 'वीडियो को 480p पर करीब 10 MB का बनाएँ। जानें कि 10 MB में कितना लंबा वीडियो ठीक दिखता है और खड़े वीडियो के लिए कौन सा रेज़ॉल्यूशन लें।',
        steps: [
          'हो सके तो पहले वीडियो का फ़ालतू हिस्सा काट दें। लंबाई आधी होगी तो हर सेकंड को दुगनी जगह मिलेगी।',
          'वीडियो चुनें। साइज़ 10 MB और रेज़ॉल्यूशन 480p रखा है।',
          'बटन के ऊपर की लाइन पढ़ें, उसमें बिटरेट और साइज़ का अंदाज़ा लिखा होता है।',
          '“वीडियो छोटा करें” दबाएँ और काम पूरा होने तक इस टैब को खुला और सामने रखें।',
        ],
        sections: [
          {
            h: 'सब कुछ लंबाई पर टिका है',
            p: ['10 MB में जितना डेटा है, वह वीडियो के सारे सेकंड में बँटता है। टेबल में वह सबसे ज़्यादा लंबाई है जिस पर 10 MB में इस टूल के “मीडियम” और “कम” लेवल जितना बिटरेट मिल जाता है (30 fps, आवाज़ के साथ)।'],
            table: {
              head: ['रेज़ॉल्यूशन', 'मीडियम क्वालिटी', 'कम क्वालिटी'],
              rows: [
                ['1920 × 1080', '25 सेकंड तक', '48 सेकंड तक'],
                ['1280 × 720', '54 सेकंड तक', '1 मिनट 41 सेकंड तक'],
                ['854 × 480', '1 मिनट 52 सेकंड तक', '3 मिनट 18 सेकंड तक'],
                ['640 × 360', '3 मिनट तक', '4 मिनट 56 सेकंड तक'],
              ],
            },
          },
          {
            h: 'खड़े वीडियो में 720p या 1080p लें',
            p: ['रेज़ॉल्यूशन की सेटिंग ऊँचाई की लिमिट है। 1080 × 1920 का खड़ा वीडियो 480p पर सिर्फ़ 270 px चौड़ा रह जाता है, जो हर स्क्रीन पर ख़राब दिखता है। 720p पर वह 405 px और 1080p पर करीब 608 px चौड़ा रहता है। एक मिनट के खड़े वीडियो के लिए 10 MB में 720p ठीक है।'],
          },
          {
            h: 'सात मिनट से लंबा वीडियो',
            p: ['यह टूल वीडियो का बिटरेट 80 kbps से नीचे नहीं ले जाता। आवाज़ के साथ करीब साढ़े सात मिनट से लंबा वीडियो किसी भी रेज़ॉल्यूशन पर 10 MB से बड़ा बन सकता है। उसे हिस्सों में काटें, या कोई बोल न रहा हो तो “आवाज़ रखें” बंद कर दें।'],
          },
        ],
        faq: [
          { q: 'क्या फ़ाइल ठीक 10 MB की बनेगी?', a: 'नहीं, यह अंदाज़न है। 480p पर हमारा 40 सेकंड का टेस्ट वीडियो करीब 7 MB का बना, क्योंकि ब्राउज़र को पूरी जगह की ज़रूरत नहीं पड़ी। लिमिट सख़्त हो तो भेजने से पहले असली साइज़ देख लें।' },
          { q: 'क्या फ़्रेम रेट घटाने से फ़ायदा होता है?', a: 'कोई बैठकर बोल रहा हो या स्क्रीन रिकॉर्डिंग हो तो हाँ। 15 fps पर हर फ़्रेम को दुगनी जगह मिलती है। खेल या डांस के वीडियो में 30 ही रखें।' },
        ],
      },
    },
  },
  {
    tool: 'video-compress',
    id: '16mb',
    set: { mode: 'size', mb: 16, res: '720' },
    text: {
      en: {
        label: '16 MB',
        h1: 'Compress a video to 16 MB for chat',
        title: 'Compress Video to 16 MB for Chat and Status',
        description: 'Reduce a phone video to about 16 MB at 720p so it can be sent in a chat. Shows how many minutes fit and how to keep a longer clip watchable.',
        steps: [
          'Add the video from your gallery.',
          'The target is 16 MB at 720p. For more than a minute and a half, change to 480p if the video is sideways.',
          'Press Compress video. The browser plays the clip once while it records the new file.',
          'Play the result to the end, then send it.',
        ],
        sections: [
          {
            h: 'How much video fits in 16 MB',
            p: ['Longest clip that still gets the bitrate of this tool\'s Medium or Low level, 30 fps with sound:'],
            table: {
              head: ['Resolution', 'Medium quality up to', 'Low quality up to'],
              rows: [
                ['1920 × 1080', '40 seconds', '1 min 17 s'],
                ['1280 × 720', '1 min 26 s', '2 min 42 s'],
                ['854 × 480', '3 min', '5 min 16 s'],
                ['640 × 360', '4 min 49 s', '7 min 54 s'],
              ],
            },
          },
          {
            h: 'Do you really need 16 MB?',
            p: ['16 MB is a figure often quoted for videos in messaging apps, but apps change their limits. Try sending the original once. If the app takes it, it will normally compress it by itself, and compressing twice only loses quality. Use this page when the app refuses the file, or when the person at the other end pays for mobile data.'],
          },
          {
            h: 'Sending it as a document',
            p: ['A video attached as a document or file is usually passed on as it is. That is useful after you have compressed it here, because the app then does not reduce it a second time.'],
          },
        ],
        faq: [
          { q: 'My video is four minutes long. What settings should I use?', a: 'Use 480p for a sideways video, and 24 fps if there is little movement. You can also trim it to the two minutes that matter and stay at 720p.' },
          { q: 'I got a WebM file. Will it play in a chat app?', a: 'Not in every app. Choose MP4 under Output format if your browser offers it. If only WebM is listed, a recent version of another browser may be able to save MP4.' },
        ],
      },
      hi: {
        label: '16 MB',
        h1: 'चैट में भेजने के लिए वीडियो 16 MB में करें',
        title: 'वीडियो 16 MB में करें, चैट और स्टेटस के लिए',
        description: 'फ़ोन के वीडियो को 720p पर करीब 16 MB का बनाएँ ताकि चैट में भेजा जा सके। कितने मिनट आते हैं और लंबा वीडियो देखने लायक कैसे रहे, यह भी जानें।',
        steps: [
          'गैलरी से वीडियो चुनें।',
          'साइज़ 16 MB और रेज़ॉल्यूशन 720p रखा है। आड़ा वीडियो डेढ़ मिनट से लंबा हो तो 480p चुनें।',
          '“वीडियो छोटा करें” दबाएँ। ब्राउज़र वीडियो को एक बार चलाते हुए नई फ़ाइल बनाता है।',
          'नतीजा आख़िर तक चलाकर देखें, फिर भेजें।',
        ],
        sections: [
          {
            h: '16 MB में कितना वीडियो आता है',
            p: ['वह सबसे ज़्यादा लंबाई जिस पर इस टूल के “मीडियम” या “कम” लेवल जितना बिटरेट मिलता है (30 fps, आवाज़ के साथ):'],
            table: {
              head: ['रेज़ॉल्यूशन', 'मीडियम क्वालिटी', 'कम क्वालिटी'],
              rows: [
                ['1920 × 1080', '40 सेकंड तक', '1 मिनट 17 सेकंड तक'],
                ['1280 × 720', '1 मिनट 26 सेकंड तक', '2 मिनट 42 सेकंड तक'],
                ['854 × 480', '3 मिनट तक', '5 मिनट 16 सेकंड तक'],
                ['640 × 360', '4 मिनट 49 सेकंड तक', '7 मिनट 54 सेकंड तक'],
              ],
            },
          },
          {
            h: 'क्या सच में 16 MB करना ज़रूरी है?',
            p: ['चैट ऐप में वीडियो के लिए अक्सर 16 MB की लिमिट बताई जाती है, पर ऐप अपनी लिमिट बदलते रहते हैं। पहले असली वीडियो भेजकर देखें। ऐप उसे ले लेगा तो आम तौर पर ख़ुद ही छोटा भी कर देगा, और दो बार छोटा करने से सिर्फ़ क्वालिटी घटती है। यह पेज तब काम का है जब ऐप फ़ाइल न ले, या सामने वाले का मोबाइल डेटा बचाना हो।'],
          },
          {
            h: 'डॉक्यूमेंट की तरह भेजना',
            p: ['वीडियो को डॉक्यूमेंट या फ़ाइल की तरह जोड़ें तो वह आम तौर पर जैसा है वैसा ही जाता है। यहाँ छोटा करने के बाद ऐसे भेजने का फ़ायदा यह है कि ऐप उसे दोबारा नहीं दबाता।'],
          },
        ],
        faq: [
          { q: 'मेरा वीडियो चार मिनट का है। कौन सी सेटिंग रखूँ?', a: 'आड़े वीडियो के लिए 480p, और हलचल कम हो तो 24 fps। या फिर ज़रूरी दो मिनट काट लें और 720p पर ही रहें।' },
          { q: 'फ़ाइल WebM में बनी। क्या चैट ऐप में चलेगी?', a: 'हर ऐप में नहीं। आपका ब्राउज़र MP4 दिखाता हो तो आउटपुट फ़ॉर्मैट में वही चुनें। सिर्फ़ WebM दिखे तो किसी दूसरे ब्राउज़र के नए वर्शन में MP4 मिल सकता है।' },
        ],
      },
    },
  },
  {
    tool: 'video-compress',
    id: 'email',
    set: { mode: 'size', mb: 18, res: '720' },
    text: {
      en: {
        label: 'For email (18 MB)',
        h1: 'Compress a video to send by email',
        title: 'Compress Video for Email: Why 18 MB, Not 25',
        description: 'Make a video small enough for an email attachment. The target is 18 MB, because attachments grow by about a third while they are being sent.',
        steps: [
          'Add the video you want to attach.',
          'Keep 18 MB if your mail service allows 25 MB. For a 20 MB limit type 14, for a 10 MB limit type 7.',
          'Press Compress video and leave the tab in front while it works.',
          'Check the final size, then attach the file.',
        ],
        sections: [
          {
            h: 'Why a 24 MB file can fail a 25 MB limit',
            p: [
              'Email was made for text. An attachment is turned into letters and digits on the way, and every 3 bytes become 4 characters. With line breaks the message is about 37% heavier than your file. Some mail services count the heavier number.',
            ],
            table: {
              head: ['Your video', 'Size inside the email', 'Under 25 MB?'],
              rows: [
                ['14 MB', 'About 19 MB', 'Yes'],
                ['18 MB', 'About 24.6 MB', 'Yes, just'],
                ['20 MB', 'About 27 MB', 'No, where this is counted'],
                ['24 MB', 'About 33 MB', 'No, where this is counted'],
              ],
            },
          },
          {
            h: 'How long the clip can be at 18 MB',
            p: ['At 720p, 18 MB gives this tool\'s Medium level for about 1 min 37 s and its Low level for about 3 minutes. At 480p the figures are about 3 min 20 s and 5 min 55 s. For an upright video stay at 720p or 1080p, because the setting limits the height.'],
          },
          {
            h: 'The other side has a limit too',
            p: ['Your message must pass both mail services, and an office mailbox may be stricter than yours. If a mail comes back, try half the size or send a link from a cloud drive instead.'],
          },
        ],
        faq: [
          { q: 'Will zipping the video make it smaller?', a: 'Hardly. A video is already compressed, so a ZIP saves almost nothing. A lower bitrate, fewer pixels or a shorter clip is what helps.' },
          { q: 'Can I attach two videos?', a: 'Yes, but the limit is normally for the whole message. Aim at 9 MB each for a 25 MB limit.' },
        ],
      },
      hi: {
        label: 'ईमेल के लिए (18 MB)',
        h1: 'ईमेल से भेजने के लिए वीडियो छोटा करें',
        title: 'ईमेल के लिए वीडियो छोटा करें: 25 नहीं, 18 MB',
        description: 'वीडियो को ईमेल में लगाने लायक छोटा करें। साइज़ 18 MB रखा है, क्योंकि भेजते समय अटैचमेंट करीब एक तिहाई भारी हो जाता है।',
        steps: [
          'जो वीडियो भेजना है उसे चुनें।',
          'आपकी मेल सेवा 25 MB तक लेती हो तो 18 MB रहने दें। लिमिट 20 MB हो तो 14 और 10 MB हो तो 7 लिखें।',
          '“वीडियो छोटा करें” दबाएँ और काम पूरा होने तक टैब सामने रखें।',
          'असली साइज़ देखकर फ़ाइल ईमेल में लगाएँ।',
        ],
        sections: [
          {
            h: '25 MB की लिमिट में 24 MB की फ़ाइल क्यों अटक सकती है',
            p: ['ईमेल टेक्स्ट के लिए बना था। रास्ते में अटैचमेंट को अक्षरों और अंकों में बदला जाता है, जिसमें हर 3 बाइट के 4 अक्षर बनते हैं। लाइन ब्रेक मिलाकर ईमेल आपकी फ़ाइल से करीब 37% भारी हो जाता है। कुछ मेल सेवाएँ यही भारी साइज़ गिनती हैं।'],
            table: {
              head: ['आपका वीडियो', 'ईमेल के अंदर साइज़', '25 MB के अंदर?'],
              rows: [
                ['14 MB', 'करीब 19 MB', 'हाँ'],
                ['18 MB', 'करीब 24.6 MB', 'हाँ, मुश्किल से'],
                ['20 MB', 'करीब 27 MB', 'नहीं, जहाँ यह साइज़ गिना जाता है'],
                ['24 MB', 'करीब 33 MB', 'नहीं, जहाँ यह साइज़ गिना जाता है'],
              ],
            },
          },
          {
            h: '18 MB में वीडियो कितना लंबा हो सकता है',
            p: ['720p पर 18 MB में करीब 1 मिनट 37 सेकंड तक इस टूल का “मीडियम” लेवल और करीब 3 मिनट तक “कम” लेवल मिलता है। 480p पर यह करीब 3 मिनट 20 सेकंड और 5 मिनट 55 सेकंड है। खड़े वीडियो में 720p या 1080p ही रखें, क्योंकि यह सेटिंग ऊँचाई की लिमिट है।'],
          },
          {
            h: 'सामने वाले की भी लिमिट होती है',
            p: ['ईमेल को दोनों तरफ़ की मेल सेवा से गुज़रना होता है, और दफ़्तर का मेलबॉक्स आपके मेल से ज़्यादा सख़्त हो सकता है। मेल लौट आए तो आधा साइज़ करके देखें, या क्लाउड ड्राइव का लिंक भेजें।'],
          },
        ],
        faq: [
          { q: 'क्या ZIP करने से वीडियो छोटा हो जाएगा?', a: 'नाम भर का। वीडियो पहले से ही दबाया हुआ होता है, इसलिए ZIP से लगभग कुछ नहीं बचता। बिटरेट घटाना, पिक्सेल घटाना या वीडियो काटना ही काम आता है।' },
          { q: 'क्या दो वीडियो एक साथ भेज सकता हूँ?', a: 'हाँ, पर लिमिट आम तौर पर पूरे ईमेल की होती है। 25 MB की लिमिट में हर वीडियो 9 MB के आसपास रखें।' },
        ],
      },
    },
  },
];
export default list;
