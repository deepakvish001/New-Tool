import type { ToolText } from '../../types';
import { KIT_HI } from '../../../tools/utilities/_ghar-hi';

export default {
  name: 'सरिया वजन कैलकुलेटर (स्टील)',
  description: '6 से 40 mm सरिया का वजन किलो, क्विंटल और टन में निकालें, बंडल, कीमत और 1 टन में कितने सरिया के साथ। प्लेट, पाइप और एंगल भी।',
  steps: [
    'फुट या मीटर चुनें, फिर सरिया की मोटाई और लंबाई भरें।',
    'कितने पीस या बंडल चाहिए, या कितने किलो हैं, यह लिखें। हर साइज़ के लिए नई लाइन जोड़ें।',
    'अपने दुकानदार का 1 किलो का रेट भरें, GST अलग हो तो वह भी।',
    'लिस्ट WhatsApp पर भेजें, या PDF या फ़ोटो सेव करें। नीचे की टेबल में 1 टन में कितने सरिया आते हैं, यह दिखता है।',
  ],
  about:
    'एक मीटर सरिया का वजन किलो में निकालने के लिए mm में मोटाई को उसी से गुणा करें और 162.2 से भाग दें। यह स्टील के घनत्व से आता है, यानी एक घन मीटर में 7850 किलो। 12 mm का सरिया इस तरह 0.888 किलो प्रति मीटर और 12 मीटर में करीब 10.65 किलो होता है। प्लेट, गोल पाइप, बॉक्स पाइप, एंगल, चौकोर और पत्ती का वजन भी इसी घनत्व से निकलता है। असली सरिया थोड़ा अलग हो सकता है: IS 1786 में 8 और 10 mm पर करीब 7%, 12 और 16 mm पर 5% और उससे मोटे पर 3% तक फ़र्क चलता है। यह टूल नहीं बताता कि आपके घर में कितना सरिया लगेगा और न ही सरिया मोड़ने की लिस्ट (BBS) बनाता है, वह इंजीनियर का काम है।',
  faq: [
    { q: '12 mm के 40 फुट सरिया का वजन कितना होता है?', a: 'करीब 10.8 किलो। 40 फुट यानी 12.19 मीटर, और 12 mm का सरिया 0.888 किलो प्रति मीटर होता है। दुकान पर अक्सर 12 मीटर का सरिया मिलता है, उसका वजन करीब 10.65 किलो है।' },
    { q: '1 टन में 8, 10, 12 और 16 mm के कितने सरिया आते हैं?', a: '12 मीटर के सरिया लें तो 8 mm के करीब 211, 10 mm के 135, 12 mm के 94 और 16 mm के 53। इस पेज की टेबल किसी भी वजन और लंबाई के लिए यह हिसाब कर देती है।' },
    { q: 'सरिया के एक बंडल में कितने पीस होते हैं?', a: 'आम तौर पर 8 mm के 10, 10 mm के 7, 12 mm के 5, 16 mm के 3 और 20 mm के 2 सरिया, यानी करीब 47 से 59 किलो। कुछ मिलें अलग गिनती बाँधती हैं, इसलिए अपना बंडल खुद गिन लें।' },
    { q: 'फ़ॉर्मूला में मोटाई का वर्ग 162 से भाग क्यों होता है?', a: 'यह सरिया के कटान का क्षेत्रफल गुणा स्टील का वजन है, यूनिट पहले से मिलाकर। क्षेत्रफल 0.7854 × मोटाई × मोटाई होता है, और 1 वर्ग mm स्टील का एक मीटर 0.00785 किलो का। गुणा करने पर मोटाई × मोटाई ÷ 162.2 बनता है।' },
    { q: 'धर्मकाँटे पर वजन हिसाब से कम आया। क्या यह ठगी है?', a: 'हमेशा नहीं। सरिया टेबल से कुछ प्रतिशत हल्का या भारी होकर भी मानक पास करता है। पूरा माल करीब 5% से ज़्यादा हल्का निकले तो दुकानदार से पूछें और सरिया पर छपा साइज़ और ब्रांड देखें।' },
  ],
  keywords: ['सरिया का वजन', 'सरिया वजन कैलकुलेटर', 'सरिया का वजन कैसे निकालें', '12 एमएम सरिया का वजन', '8 एमएम सरिया का वजन', '10 एमएम सरिया', '1 टन में कितने सरिया', 'सरिया का बंडल', 'टीएमटी बार वजन', 'लोहे का वजन', 'प्लेट का वजन', 'पाइप का वजन', 'एंगल का वजन', 'sariya ka wajan', 'sariya weight calculator', 'saria ka vajan kaise nikale', '1 ton me kitne sariya', 'lohe ka wajan'],
  ui: {
    ...KIT_HI,
    'TMT rod (sariya)': 'TMT सरिया', 'Plate or sheet': 'प्लेट या चादर', 'Round pipe': 'गोल पाइप', 'Square or box pipe': 'चौकोर या बॉक्स पाइप', Angle: 'एंगल', 'Square bar': 'चौकोर सरिया', 'Flat bar (patti)': 'पत्ती (फ़्लैट)', 'Channel, beam or other': 'चैनल, गार्डर या दूसरा',
    'Enter the thickness of the rod in mm.': 'सरिया की मोटाई mm में लिखें।', 'Enter the outside size in mm.': 'बाहर का नाप mm में लिखें।', 'The wall of the pipe is too thick for its outside size.': 'पाइप की दीवार उसके बाहरी नाप के हिसाब से बहुत मोटी है।',
    'Enter the second side in mm.': 'दूसरी तरफ़ का नाप mm में लिखें।', 'The steel is too thick for its outside size.': 'लोहा उसके बाहरी नाप के हिसाब से बहुत मोटा है।', 'Enter the side in mm.': 'एक तरफ़ का नाप mm में लिखें।', 'Enter the width in mm.': 'चौड़ाई mm में लिखें।',
    'Enter the weight of one metre in kg.': 'एक मीटर का वजन किलो में लिखें।', 'Enter the length of one piece.': 'एक पीस की लंबाई लिखें।', 'Enter the width of the plate.': 'प्लेट की चौड़ाई लिखें।', 'Enter the weight in kg.': 'वजन किलो में लिखें।', 'Enter how many rods are in one bundle.': 'एक बंडल में कितने सरिया हैं, लिखें।',
    Rod: 'सरिया', Plate: 'प्लेट', Pipe: 'पाइप', 'Box pipe': 'बॉक्स पाइप', 'Flat bar': 'पत्ती', 'Other section': 'दूसरा लोहा',
    'Enter the price of 1 kg, or leave it empty.': '1 किलो की कीमत लिखें, या खाली छोड़ दें।', 'Enter the GST in percent, or leave it empty.': 'GST कितना प्रतिशत है लिखें, या खाली छोड़ दें।',
    'Kind of steel': 'लोहे की किस्म', 'What steel?': 'कौन सा लोहा?', 'Lengths in': 'लंबाई किसमें', 'Thickness of the rod': 'सरिया की मोटाई', 'Other size': 'दूसरा साइज़', 'Length of one rod': 'एक सरिया की लंबाई', 'Outside size': 'बाहर का नाप', 'Wall thickness': 'दीवार की मोटाई', 'Length of one piece': 'एक पीस की लंबाई',
    'One side': 'एक तरफ़', 'Other side': 'दूसरी तरफ़', Side: 'एक तरफ़', 'Weight of 1 metre': '1 मीटर का वजन', 'From the table of the maker.': 'कंपनी की टेबल से देखें।', 'How much': 'कितना', 'Counted in': 'किसमें गिनें', Bundles: 'बंडल', Kilos: 'किलो', 'Rods in one bundle': 'एक बंडल में सरिया',
    'Leave empty for the usual number. Count the rods of your own bundle.': 'खाली छोड़ें तो आम गिनती ली जाएगी। अपना बंडल गिन लें।', 'Price of 1 kg of TMT': '1 किलो सरिया की कीमत', 'Price of 1 kg of other steel': '1 किलो दूसरे लोहे की कीमत', 'GST to add (optional)': 'GST जोड़ें (चाहें तो)',
    'The prices are only examples. They change from day to day and from town to town, so put in what your dealer says.': 'कीमतें सिर्फ़ उदाहरण हैं। ये रोज़ और हर शहर में बदलती हैं, इसलिए अपने दुकानदार का रेट भरें।',
    Size: 'साइज़', '1 metre': '1 मीटर', '1 metre, kg': '1 मीटर, किलो', '1 rod, kg': '1 सरिया, किलो', 'Rods in a bundle': 'बंडल में सरिया', '1 bundle, kg': '1 बंडल, किलो', 'Rods in # kg': '# किलो में सरिया', coil: 'कॉइल', 'Total weight': 'कुल वजन', 'Price with GST': 'GST के साथ कीमत', '# before GST': 'GST से पहले #', Rods: 'सरिया', '# metres in all': 'कुल # मीटर', Steel: 'लोहा', Weight: 'वजन', '# kg/m²': '# किलो/वर्ग मी',
    'Weight of 1 metre of rod in kg = thickness in mm × thickness in mm ÷ 162.2': '1 मीटर सरिया का वजन (किलो) = मोटाई mm में × मोटाई mm में ÷ 162.2',
    'Rods are sold whole. Round the number of rods up when you order.': 'सरिया पूरा ही बिकता है। ऑर्डर करते समय गिनती ऊपर की पूरी संख्या तक बढ़ा लें।',
    'Steel list': 'सरिया और लोहे की लिस्ट', 'TMT rods': 'TMT सरिया', 'for 1 kg': 'प्रति किलो', 'Other steel': 'दूसरा लोहा',
    'Weights by formula. The real lot can be a little lighter or heavier, so weigh it.': 'वजन फ़ॉर्मूला से निकला है। असली माल थोड़ा हल्का या भारी हो सकता है, इसलिए तुलवा लें।',
    'Weight table and rods in a given weight': 'वजन की टेबल और किसी वजन में कितने सरिया', 'Weight to fill': 'कितने वजन में', '1 tonne = 1000 kg, 1 quintal = 100 kg': '1 टन = 1000 किलो, 1 क्विंटल = 100 किलो',
    'Bundles are the usual ones for 12 metre rods (about 40 feet). Some mills tie other numbers.': 'बंडल की गिनती 12 मीटर (करीब 40 फुट) के सरिया की आम गिनती है। कुछ मिलें अलग बाँधती हैं।',
  },
} satisfies ToolText;
