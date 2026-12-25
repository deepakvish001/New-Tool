import type { Guide } from './types';

export default {
  slug: 'photo-20kb-kaise-kare',
  updated: '2026-12-25',
  tools: ['image-resizer-kb', 'image-crop', 'signature-resizer', 'image-compress'],
  text: {
    en: {
      h1: 'How to reduce a photo to 20 KB or 50 KB without making it blurry',
      title: 'Reduce a Photo to 20 KB or 50 KB Without Blur',
      description: 'Bring a photo down to 20 KB or 50 KB for an online form and keep the face clear: crop first, set the pixels, then let the tool find the quality.',
      intro:
        'Crop the photo to head and shoulders, set the pixel size the form asks for, and only then bring it down to 20 or 50 KB. Blur comes from squeezing a large picture into a tiny file. A small picture has enough room at 20 KB to stay clear.',
      sections: [
        {
          h: 'The quick way, when the form gives only a KB limit',
          steps: [
            'Open Resize Image to KB and choose your photo. HEIC photos from an iPhone work too.',
            'Type the limit in Target size (KB), or tap 20 KB, 50 KB or 100 KB under Common targets.',
            'Leave Dimensions on Automatic. The tool looks for the best JPG quality that fits, and makes the picture smaller when the quality would drop too low.',
            'Look at the preview. The note beside it shows the quality that was used.',
            'Download the JPG.',
          ],
          tool: { slug: 'image-resizer-kb', set: { kb: 20 }, label: 'Reduce a photo to 20 KB' },
        },
        {
          h: 'Why the same 20 KB can look sharp or terrible',
          p: [
            '20 KB is about 1.6 lakh bits of data. All the pixels in the photo share it. The table shows how much each pixel gets. The more there is, the cleaner the skin, hair and edges look.',
          ],
          table: {
            head: ['Picture', 'Pixels in total', 'Bits for each pixel at 20 KB'],
            rows: [
              ['200 × 230 px (bank form photo)', '46,000', '3.6'],
              ['276 × 354 px (3.5 × 4.5 cm at 200 DPI)', '97,704', '1.7'],
              ['413 × 531 px (3.5 × 4.5 cm at 300 DPI)', '2,19,303', '0.7'],
              ['1200 × 1600 px', '19,20,000', '0.09'],
              ['3000 × 4000 px (phone camera)', '1,20,00,000', '0.01'],
            ],
          },
        },
        {
          h: 'When the form also gives a width and height',
          p: ['Take a bank form that asks for 200 × 230 px and 20 to 50 KB.'],
          steps: [
            'Crop the photo first so the face is where you want it. The exact size option cuts equally from both sides of the centre, so a face near the top edge can lose hair.',
            'In Resize Image to KB set Dimensions to Exact width × height and type 200 and 230.',
            'Type 50 as the target and 20 as the minimum.',
            'Download the file and check that the note does not say it is below your minimum.',
          ],
          tool: { slug: 'image-resizer-kb', set: { kb: 50, minkb: 20, dims: 'exact', w: 200, h: 230 }, label: 'Open with 200 × 230 px and 50 KB' },
        },
        {
          h: 'Signature to 20 KB',
          p: [
            'Use the Signature Resizer for this. It crops to the ink, turns grey paper pure white and starts at 140 × 60 px and 10–20 KB. White paper takes almost no data, so the pen strokes stay crisp. If the signature comes out below 10 KB, the tool adds an invisible comment to the file to reach the minimum.',
          ],
          tool: { slug: 'signature-resizer', label: 'Open the Signature Resizer' },
        },
        {
          h: 'Mistakes that cause the blur',
          list: [
            'Reducing a file that was already reduced. Each new save as JPG loses a little more. Go back to the photo in your gallery every time.',
            'Starting from a copy that came through a chat app. Such copies have normally been compressed once already.',
            'Leaving half the picture as wall and shirt. Those parts use up KB that the face needs.',
            'Making a tiny photo larger to look better. New pixels are only guessed, and they need KB as well.',
            'Aiming at exactly 20. This tool counts 1 KB as 1,024 bytes. If a site that counts 1,000 bytes says the file is too large, type 19.',
          ],
        },
      ],
      faq: [
        { q: 'Is it possible to have no loss at all?', a: 'Not from a camera photo. Going from several MB to 20 KB removes detail. What you can do is remove pixels nobody will see at form size, so the loss is not visible.' },
        { q: 'The tool says it could not get under the limit. What now?', a: 'This happens when the exact width and height are too large for the KB. Lower the dimensions if the form allows it, or use Automatic.' },
        { q: 'My photo is only 12 KB and the form wants at least 20. How do I raise it?', a: 'Use Increase Image Size in KB. It makes the file heavier to reach a minimum without changing the picture.' },
        { q: 'Can I do several photos together?', a: 'Yes. Choose them all at once. The same limit is applied to each, and you can download them in one ZIP.' },
      ],
    },
    hi: {
      h1: 'फ़ोटो को 20 KB या 50 KB में कैसे करें, बिना धुंधला किए',
      title: 'फ़ोटो 20 KB या 50 KB में कैसे करें',
      description: 'ऑनलाइन फ़ॉर्म के लिए फ़ोटो को 20 KB या 50 KB में लाने का सही तरीका: पहले क्रॉप करें, फिर पिक्सेल सेट करें, फिर KB घटाएँ। चेहरा साफ़ रहेगा।',
      intro:
        'पहले फ़ोटो को सिर और कंधों तक काट लें, फिर फ़ॉर्म में माँगे गए पिक्सेल सेट करें, और सबसे आख़िर में KB घटाएँ। फ़ोटो तब धुंधली होती है जब बड़ी तस्वीर को ज़बरदस्ती छोटी फ़ाइल में ठूँसा जाए। छोटी तस्वीर के लिए 20 KB काफ़ी होते हैं।',
      sections: [
        {
          h: 'फ़ॉर्म में सिर्फ़ KB लिखा हो तो',
          steps: [
            '“फ़ोटो का साइज़ KB में कम करें” टूल खोलें और फ़ोटो चुनें। iPhone की HEIC फ़ोटो भी चल जाती है।',
            '“साइज़ (KB में)” में लिमिट लिखें, या नीचे 20 KB, 50 KB, 100 KB वाले बटन में से एक दबाएँ।',
            '“डाइमेंशन” को “अपने-आप” पर रहने दें। टूल वह सबसे अच्छी क्वालिटी ढूँढता है जो लिमिट में आ जाए। क्वालिटी बहुत गिरने लगे तो वह चौड़ाई-ऊँचाई थोड़ी घटा देता है।',
            'प्रीव्यू में चेहरा देख लें। साथ में लिखा रहता है कि कितनी क्वालिटी रखी गई।',
            'फ़ोटो डाउनलोड कर लें।',
          ],
          tool: { slug: 'image-resizer-kb', set: { kb: 20 }, label: 'फ़ोटो 20 KB में करें' },
        },
        {
          h: 'एक ही 20 KB में कोई फ़ोटो साफ़ और कोई ख़राब क्यों दिखती है',
          p: [
            '20 KB में करीब 1.6 लाख बिट डेटा आता है, और यह फ़ोटो के सारे पिक्सेल में बँट जाता है। नीचे देखें कि हर पिक्सेल के हिस्से कितना आता है। हिस्सा जितना बड़ा, चेहरा और बाल उतने साफ़।',
          ],
          table: {
            head: ['फ़ोटो', 'कुल पिक्सेल', '20 KB में हर पिक्सेल को कितने बिट'],
            rows: [
              ['200 × 230 px (बैंक फ़ॉर्म वाली फ़ोटो)', '46,000', '3.6'],
              ['276 × 354 px (3.5 × 4.5 cm, 200 DPI)', '97,704', '1.7'],
              ['413 × 531 px (3.5 × 4.5 cm, 300 DPI)', '2,19,303', '0.7'],
              ['1200 × 1600 px', '19,20,000', '0.09'],
              ['3000 × 4000 px (फ़ोन का कैमरा)', '1,20,00,000', '0.01'],
            ],
          },
        },
        {
          h: 'फ़ॉर्म में चौड़ाई और ऊँचाई भी दी हो तो',
          p: ['मान लीजिए बैंक का फ़ॉर्म 200 × 230 px की फ़ोटो माँगता है, 20 से 50 KB के बीच।'],
          steps: [
            'पहले “फ़ोटो क्रॉप करें” टूल से फ़ोटो काटकर चेहरा बीच में ले आएँ। तय साइज़ वाला विकल्प बीच से नापकर दोनों ओर बराबर काटता है, इसलिए चेहरा बहुत ऊपर हो तो बाल कट सकते हैं।',
            'KB वाले टूल में “डाइमेंशन” में “तय चौड़ाई × ऊँचाई” चुनें और 200 और 230 लिखें।',
            'साइज़ में 50 और कम से कम साइज़ में 20 भरें।',
            'नतीजे के साथ लिखी बात पढ़ें। फ़ाइल 20 KB से छोटी रह गई हो तो वहीं पता चल जाएगा।',
          ],
          tool: { slug: 'image-resizer-kb', set: { kb: 50, minkb: 20, dims: 'exact', w: 200, h: 230 }, label: '200 × 230 px और 50 KB के साथ खोलें' },
        },
        {
          h: 'सिग्नेचर को 20 KB में लाना हो तो',
          p: [
            'इसके लिए सिग्नेचर रिसाइज़र बेहतर है। वह फ़ोटो को स्याही तक काट देता है, मटमैले कागज़ को सफ़ेद कर देता है और 140 × 60 px, 10–20 KB से शुरू करता है। सफ़ेद कागज़ में डेटा लगभग नहीं लगता, इसलिए पेन की लकीरें साफ़ रहती हैं। सिग्नेचर 10 KB से भी छोटा बने तो टूल फ़ाइल में एक न दिखने वाला कमेंट जोड़कर लिमिट पूरी कर देता है।',
          ],
          tool: { slug: 'signature-resizer', label: 'सिग्नेचर रिसाइज़र खोलें' },
        },
        {
          h: 'इन गलतियों से फ़ोटो धुंधली होती है',
          list: [
            'पहले से घटाई हुई फ़ाइल को दोबारा घटाना। JPG हर बार सेव होने पर थोड़ी और बिगड़ती है। हर बार गैलरी वाली असली फ़ोटो से शुरू करें।',
            'चैट ऐप से वापस आई फ़ोटो लगाना। ऐसी फ़ोटो आम तौर पर एक बार दब चुकी होती है।',
            'आधी फ़ोटो में दीवार और शर्ट छोड़ देना। जो KB चेहरे को मिलने थे, वे वहाँ खर्च हो जाते हैं।',
            'बहुत छोटी फ़ोटो को बड़ा करना। नए पिक्सेल सिर्फ़ अंदाज़े से बनते हैं और KB भी खाते हैं।',
            'ठीक 20 पर अड़ना। यह टूल 1 KB को 1,024 बाइट गिनता है। कोई साइट 1,000 बाइट गिनकर फ़ाइल को बड़ी बताए तो 19 लिख दें।',
          ],
        },
      ],
      faq: [
        { q: 'क्या बिना कुछ खोए फ़ोटो 20 KB की हो सकती है?', a: 'कैमरे की फ़ोटो में नहीं। कई MB से 20 KB तक आने में बारीकी कम होती ही है। बस इतना हो सकता है कि वे पिक्सेल हटें जो फ़ॉर्म के साइज़ पर दिखते ही नहीं, तब कमी नज़र नहीं आती।' },
        { q: 'टूल कह रहा है कि फ़ोटो लिमिट में नहीं आई। क्या करूँ?', a: 'तय की हुई चौड़ाई-ऊँचाई उस KB के लिए बहुत बड़ी है। फ़ॉर्म में छूट हो तो उसे घटाएँ, या “अपने-आप” चुन लें।' },
        { q: 'मेरी फ़ोटो 12 KB की है और फ़ॉर्म कम से कम 20 KB माँगता है।', a: 'Increase Image Size in KB टूल से फ़ाइल का वज़न बढ़ जाता है और तस्वीर नहीं बदलती। वह टूल अभी अंग्रेज़ी में है।' },
        { q: 'क्या कई फ़ोटो एक साथ घटा सकते हैं?', a: 'हाँ, सब एक बार में चुन लें। हर फ़ोटो पर वही लिमिट लगती है और सारी फ़ाइलें एक ZIP में मिल जाती हैं।' },
      ],
    },
  },
} satisfies Guide;
