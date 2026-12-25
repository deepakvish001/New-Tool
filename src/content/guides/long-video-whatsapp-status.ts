import type { Guide } from './types';

export default {
  slug: 'long-video-whatsapp-status',
  updated: '2026-12-26',
  tools: ['video-status-splitter', 'video-compress', 'video-trim'],
  text: {
    en: {
      h1: 'Put a long video on WhatsApp status, or make it small enough to send',
      title: 'Long Video on WhatsApp Status, and Sending It Small',
      description: 'Cut a long video into 30, 60 or 90 second parts for WhatsApp status, or shrink it below the size limit. With MB per minute for each resolution.',
      intro:
        'For a status, cut the video into parts of 90 seconds or less with Status Video Splitter and post them in order. To send it in a chat, use Compress Video and enter a size below the WhatsApp limit. If quality matters more than size, send the original as a document.',
      sections: [
        {
          h: 'What WhatsApp accepts',
          p: ['These are the figures on the WhatsApp help page in December 2026. An older version of the app can stop earlier.'],
          table: {
            head: ['Where', 'Limit'],
            rows: [
              ['Status', '90 seconds for each video'],
              ['Video in a chat, fast connection', '100 MB, at 720p'],
              ['Video in a chat, slow connection', '64 MB, at 480p'],
              ['Sent as a document', '2 GB, and the file is not changed'],
            ],
          },
        },
        {
          h: 'Cut a long video for status',
          steps: [
            'Choose the video in Status Video Splitter. The first time, a cutting engine of about 31 MB is downloaded, so use Wi-Fi.',
            'Under Length of a part take 90 s, or 30 s if your version of WhatsApp cuts off the end.',
            'Leave How to cut on Fast. It takes seconds and keeps the quality.',
            'Read the line above the button. It says how many parts you will get.',
            'Press Split the video, play part 1, then press Share all, or share each part by itself.',
            'Post part 1 first. A status plays in the order of posting, and the file names end in 1-of-3, 2-of-3 and so on.',
          ],
          tool: { slug: 'video-status-splitter', label: 'Split a video for status' },
        },
        {
          h: 'Which length to choose: a song of 4 minutes 20 seconds',
          table: {
            head: ['Part length', 'Parts', 'Last part', 'With Make all parts equally long'],
            rows: [
              ['30 s', '9', '20 s', '28.9 s each'],
              ['60 s', '5', '20 s', '52 s each'],
              ['90 s', '3', '80 s', '86.7 s each'],
            ],
          },
          p: [
            'This is for Exact cutting. With Fast the cuts fall where the video allows them, so parts are a little shorter and there can be one more of them.',
            'Take Exact when a part must end on a certain second, or when you want 1/5, 2/5 written in the corner. It encodes the whole video again, which takes several times its length, so plug in the phone.',
          ],
        },
        {
          h: 'Make a video small enough to send',
          steps: [
            'Open Compress Video and choose the file. Its size is shown with the length. If it is already below 64 MB, send it as it is.',
            'Choose Target size and enter 60 MB. That stays under the 64 MB for slow connections with some room, because the result lands near the number, not exactly on it.',
            'Pick the resolution from the table below, and MP4 as the output format if your browser offers it.',
            'Press Compress video and keep the tab in front. A 5-minute video takes about 5 minutes.',
          ],
          tool: { slug: 'video-compress', set: { mode: 'size', mb: 60, res: '720' }, label: 'Compress to about 60 MB' },
        },
        {
          h: 'How many MB a minute takes',
          p: ['Values for Quality level Medium at 30 frames a second, with sound.'],
          table: {
            head: ['Video', 'Resolution setting', 'About a minute', 'Fits in 60 MB'],
            rows: [
              ['Wide', '720p (1280 × 720)', '11 MB', '5.5 minutes'],
              ['Wide', '480p', '5 MB', '11 minutes'],
              ['Wide', '360p', '3.4 MB', '17 minutes'],
              ['Upright, from a phone', '1080p (608 × 1080)', '8 MB', '7.5 minutes'],
              ['Upright, from a phone', '720p (405 × 720)', '4 MB', '14 minutes'],
            ],
          },
          list: [
            'The setting limits the height. An upright video at 480p is only 270 pixels wide and looks soft, so take 720p or 1080p for those.',
            'Does the file still not fit? Cut off the start and the end with Trim Video first. At 720p and Medium each minute you remove saves about 11 MB.',
            'Speech and slides look fine at 15 fps. Dance and cricket need 30.',
          ],
        },
      ],
      faq: [
        { q: 'Why does my status look worse than the video in the gallery?', a: 'WhatsApp compresses a status again when you post it. Small text and fast movement suffer most. Take the parts from the original video, not from one that came over WhatsApp before.' },
        { q: 'How do I send a video without any loss?', a: 'In the chat tap the paper clip, choose Document and pick the video file. It goes out unchanged, up to 2 GB. The other side has to download it before playing.' },
        { q: 'Can I put only one minute out of a long video on status?', a: 'Yes. Cut that minute out with Trim Video and post it. You do not need the splitter for a single part.' },
      ],
    },
    hi: {
      h1: 'लंबी वीडियो WhatsApp स्टेटस पर कैसे लगाएँ, और भेजने के लिए छोटी कैसे करें',
      title: 'लंबी वीडियो WhatsApp स्टेटस पर कैसे लगाएँ',
      description: 'लंबी वीडियो को 30, 60 या 90 सेकंड के हिस्सों में काटकर स्टेटस पर लगाएँ, या साइज़ घटाकर चैट में भेजें। हर रेज़ॉल्यूशन का MB भी देखें।',
      intro:
        'स्टेटस के लिए वीडियो को “स्टेटस के लिए वीडियो काटें” टूल से 90 सेकंड या उससे छोटे हिस्सों में काटें और क्रम से लगाएँ। चैट में भेजनी हो तो “वीडियो का साइज़ कम करें” टूल में WhatsApp की लिमिट से थोड़ा कम MB लिखें। साइज़ से ज़्यादा क्वालिटी ज़रूरी है तो असली फ़ाइल डॉक्यूमेंट की तरह भेजें।',
      sections: [
        {
          h: 'WhatsApp कितनी बड़ी वीडियो लेता है',
          p: ['ये आँकड़े दिसंबर 2026 में WhatsApp के हेल्प पेज पर लिखे हैं। ऐप पुराना हो तो सीमा इससे कम हो सकती है।'],
          table: {
            head: ['कहाँ', 'सीमा'],
            rows: [
              ['स्टेटस', 'हर वीडियो 90 सेकंड तक'],
              ['चैट में वीडियो, तेज़ इंटरनेट', '100 MB, 720p में'],
              ['चैट में वीडियो, धीमा इंटरनेट', '64 MB, 480p में'],
              ['डॉक्यूमेंट की तरह', '2 GB, और फ़ाइल वैसी ही रहती है'],
            ],
          },
        },
        {
          h: 'लंबी वीडियो को स्टेटस के लिए काटें',
          steps: [
            '“स्टेटस के लिए वीडियो काटें” टूल में वीडियो चुनें। पहली बार करीब 31 MB का इंजन डाउनलोड होता है, इसलिए Wi-Fi पर करें।',
            '“एक हिस्सा कितना लंबा” में 90 सेकंड लें। आपका WhatsApp आख़िर का हिस्सा काट देता हो तो 30 सेकंड।',
            '“कैसे काटें” में “जल्दी” रहने दें। काम सेकंडों में होता है और क्वालिटी वही रहती है।',
            'बटन के ऊपर की लाइन पढ़ें, वहाँ लिखा होता है कि कितने हिस्से बनेंगे।',
            '“वीडियो काटें” दबाएँ, पहला हिस्सा चलाकर देखें, फिर “सब शेयर करें” दबाएँ या एक-एक करके शेयर करें।',
            'पहला हिस्सा पहले लगाएँ। स्टेटस उसी क्रम में चलता है जिसमें लगाया गया, और फ़ाइलों के नाम के आख़िर में 1-of-3, 2-of-3 लिखा होता है।',
          ],
          tool: { slug: 'video-status-splitter', label: 'स्टेटस के लिए वीडियो काटें' },
        },
        {
          h: 'कितने सेकंड के हिस्से लें: 4 मिनट 20 सेकंड का गाना',
          table: {
            head: ['एक हिस्सा', 'कुल हिस्से', 'आख़िरी हिस्सा', '“सब हिस्से बराबर लंबे रखें” के साथ'],
            rows: [
              ['30 सेकंड', '9', '20 सेकंड', 'हर एक 28.9 सेकंड'],
              ['60 सेकंड', '5', '20 सेकंड', 'हर एक 52 सेकंड'],
              ['90 सेकंड', '3', '80 सेकंड', 'हर एक 86.7 सेकंड'],
            ],
          },
          p: [
            'यह “एकदम सटीक” तरीके का हिसाब है। “जल्दी” में वीडियो वहीं कटती है जहाँ मुमकिन हो, इसलिए हिस्से थोड़े छोटे होते हैं और एक हिस्सा ज़्यादा भी बन सकता है।',
            '“एकदम सटीक” तब लें जब हिस्सा ठीक किसी सेकंड पर ख़त्म होना चाहिए, या कोने में 1/5, 2/5 लिखवाना हो। इसमें तस्वीर दोबारा बनती है और वीडियो की लंबाई से कई गुना समय लगता है, इसलिए फ़ोन चार्जर पर लगा दें।',
          ],
        },
        {
          h: 'भेजने के लिए वीडियो छोटी करें',
          steps: [
            '“वीडियो का साइज़ कम करें” टूल में फ़ाइल चुनें। लंबाई के साथ उसका साइज़ दिखता है। वह पहले से 64 MB से कम हो तो सीधे भेज दें।',
            '“साइज़ से” चुनें और 60 MB लिखें। धीमे इंटरनेट की सीमा 64 MB है और नतीजा ठीक उतना नहीं, करीब-करीब उतना आता है, इसलिए थोड़ी जगह छोड़ी है।',
            'नीचे की टेबल देखकर रेज़ॉल्यूशन चुनें। ब्राउज़र MP4 दे तो वही लें।',
            '“वीडियो छोटा करें” दबाएँ और टैब सामने खुला रखें। 5 मिनट की वीडियो में करीब 5 मिनट लगते हैं।',
          ],
          tool: { slug: 'video-compress', set: { mode: 'size', mb: 60, res: '720' }, label: 'करीब 60 MB में छोटी करें' },
        },
        {
          h: 'एक मिनट में कितने MB लगते हैं',
          p: ['यह हिसाब “मीडियम” क्वालिटी, 30 fps और आवाज़ के साथ का है।'],
          table: {
            head: ['वीडियो', 'रेज़ॉल्यूशन', 'एक मिनट में करीब', '60 MB में कितनी'],
            rows: [
              ['आड़ी', '720p (1280 × 720)', '11 MB', '5.5 मिनट'],
              ['आड़ी', '480p', '5 MB', '11 मिनट'],
              ['आड़ी', '360p', '3.4 MB', '17 मिनट'],
              ['खड़ी, फ़ोन से बनी', '1080p (608 × 1080)', '8 MB', '7.5 मिनट'],
              ['खड़ी, फ़ोन से बनी', '720p (405 × 720)', '4 MB', '14 मिनट'],
            ],
          },
          list: [
            'यह सेटिंग ऊँचाई को सीमित करती है। खड़ी वीडियो 480p पर सिर्फ़ 270 पिक्सल चौड़ी रह जाती है और धुंधली दिखती है, उसके लिए 720p या 1080p लें।',
            'फिर भी फ़ाइल बड़ी है तो पहले Trim Video टूल से शुरू और आख़िर का फ़ालतू हिस्सा काट दें। 720p और “मीडियम” पर हर मिनट हटाने से करीब 11 MB बचते हैं।',
            'भाषण या स्लाइड 15 fps में भी ठीक दिखते हैं। डांस और क्रिकेट के लिए 30 रखें।',
          ],
        },
      ],
      faq: [
        { q: 'स्टेटस में वीडियो गैलरी से ख़राब क्यों दिखती है?', a: 'लगाते समय WhatsApp उसे एक बार और छोटा करता है। बारीक अक्षर और तेज़ हरकत सबसे ज़्यादा बिगड़ते हैं। हिस्से असली वीडियो से काटें, उससे नहीं जो पहले WhatsApp से आई हो।' },
        { q: 'बिना क्वालिटी घटाए वीडियो कैसे भेजें?', a: 'चैट में पेपर क्लिप दबाएँ, Document चुनें और वीडियो की फ़ाइल लें। 2 GB तक की फ़ाइल वैसी ही जाती है। सामने वाले को चलाने से पहले उसे डाउनलोड करना होगा।' },
        { q: 'लंबी वीडियो का सिर्फ़ एक मिनट स्टेटस पर लगाना है। कैसे?', a: 'Trim Video टूल से वही एक मिनट काट लें और लगा दें। एक ही हिस्से के लिए टुकड़े करने वाले टूल की ज़रूरत नहीं।' },
      ],
    },
  },
} satisfies Guide;
