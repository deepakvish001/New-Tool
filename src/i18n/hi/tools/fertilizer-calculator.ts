import type { ToolText } from '../../types';
import { FARM_HI, KIT_HI } from '../../../tools/utilities/_ghar-hi';

export default {
  name: 'खाद कैलकुलेटर (यूरिया, DAP, NPK)',
  description: 'किसानों के लिए: आपकी फ़सल और एकड़ या बीघा के हिसाब से यूरिया, DAP, SSP, MOP या NPK की कितनी बोरी, कब कितनी डालें और कितना खर्च।',
  steps: [
    'अपनी ज़मीन एकड़, बीघा, कट्ठा या हेक्टेयर में लिखें। बीघा के लिए अपना राज्य चुनें।',
    'फ़सल चुनें। एक आम मात्रा भर जाती है; उसे अपनी मिट्टी जाँच या ज़िले की सलाह के हिसाब से बदलें।',
    'चुनें कि फ़ॉस्फ़ोरस DAP से देना है, SSP से या NPK से।',
    'बोरियाँ, कब क्या देना है और खर्च देखें, और लिस्ट सेव करें।',
  ],
  about:
    'खाद की मात्रा N, P और K में लिखी जाती है: नाइट्रोजन, फ़ॉस्फ़ोरस (P₂O₅) और पोटाश (K₂O), किलो में। यूरिया की 45 किलो की बोरी में 46% N होता है, DAP में 18% N और 46% P, SSP में 16% P और 11% सल्फर, और MOP में 60% K, ये तीनों 50 किलो की बोरी में आते हैं। टूल पहले फ़ॉस्फ़ोरस पूरा करता है, DAP या NPK से मिलने वाली नाइट्रोजन यूरिया में से घटाता है, फिर पोटाश जोड़ता है। भरी हुई मात्राएँ आम सलाह हैं। 2026 में ICAR के मृदा विज्ञान संस्थान ने धान, गेहूँ, मक्का और गन्ने के लिए ज़िलेवार नई मात्राएँ दी हैं, और ज़्यादातर पुरानी राज्य वाली मात्रा से कम हैं। नैनो यूरिया, गोबर की खाद, ज़िंक और दूसरे छोटे पोषक तत्व इसमें नहीं गिने गए। आपके खेत की सही मात्रा मिट्टी की जाँच और कृषि कार्यालय बताते हैं।',
  faq: [
    { q: '1 एकड़ गेहूँ में कितना यूरिया और DAP डालें?', a: '120-60-40 किलो प्रति हेक्टेयर की आम मात्रा पर 1 एकड़ में करीब 53 किलो DAP, 85 किलो यूरिया और 27 किलो MOP लगता है। यानी DAP की 1 बोरी से थोड़ा ज़्यादा और यूरिया की करीब 2 बोरी। मिट्टी की जाँच में इससे कम भी आ सकता है।' },
    { q: 'DAP डालने पर यूरिया कम क्यों लगता है?', a: 'क्योंकि DAP में भी 18% नाइट्रोजन होती है। 50 किलो DAP में 9 किलो N है, जो करीब 20 किलो यूरिया के बराबर है। टूल इसे घटा देता है।' },
    { q: 'DAP अच्छा है या SSP?', a: 'दोनों से फ़ॉस्फ़ोरस मिलता है। DAP में यह करीब तीन गुना होता है, इसलिए कम बोरी लगती है, और उससे नाइट्रोजन भी मिलती है। SSP की बोरियाँ ज़्यादा लगती हैं, पर उससे सल्फर और कैल्शियम मिलता है, जो सरसों, मूँगफली, दाल और प्याज़ के लिए अच्छा है। इस पेज पर दोनों का खर्च मिला लें।' },
    { q: 'यूरिया की एक बोरी में कितनी नाइट्रोजन होती है?', a: '20.7 किलो। यूरिया की बोरी 45 किलो की होती है और उसमें 46% नाइट्रोजन है।' },
    { q: 'क्या इसमें नैनो यूरिया या गोबर की खाद जोड़ सकते हैं?', a: 'नहीं, ये इस हिसाब में नहीं हैं। नैनो यूरिया पत्तियों पर छिड़का जाता है और बोरी की तरह किलो में नाइट्रोजन नहीं गिना जाता। गोबर की खाद डालने पर कितनी मात्रा कम करें, यह अपने कृषि विज्ञान केंद्र से पूछें।' },
  ],
  keywords: ['खाद की मात्रा', 'खाद कैलकुलेटर', 'यूरिया डीएपी कैलकुलेटर', 'गेहूं में खाद की मात्रा', 'धान में कितना यूरिया डालें', 'एक बीघा में कितना यूरिया', '1 एकड़ में कितना डीएपी', 'एनपीके की मात्रा', 'पोटाश कितना डालें', 'सिंगल सुपर फास्फेट', 'सरसों में खाद', 'गन्ने में खाद', 'आलू में खाद', 'khad ki matra', 'gehu me khad ki matra', '1 bigha me kitna urea', 'dhan me kitna dap', 'khaad ka hisab', 'npk khad ki matra'],
  ui: {
    ...KIT_HI,
    ...FARM_HI,
    NPK: 'NPK', DAP: 'DAP', SSP: 'SSP', 'MOP (potash)': 'MOP (पोटाश)', Urea: 'यूरिया',
    'Enter the three numbers on the NPK bag.': 'NPK की बोरी पर लिखी तीनों संख्याएँ भरें।', 'Enter the dose in kg.': 'मात्रा किलो में लिखें।', 'Enter a dose of N, P or K.': 'N, P या K की मात्रा लिखें।', 'This dose is far too high. Enter kg for one hectare or one acre.': 'यह मात्रा बहुत ज़्यादा है। एक हेक्टेयर या एक एकड़ के लिए किलो लिखें।', 'Enter the price of a bag, or leave it empty.': 'बोरी की कीमत लिखें, या खाली छोड़ दें।', 'Enter the share in percent.': 'हिस्सा प्रतिशत में लिखें।',
    'Paddy (dhaan)': 'धान', 'Groundnut (moongfali)': 'मूँगफली', 'Moong or urad': 'मूँग या उड़द', 'Cotton (kapas)': 'कपास', 'Sugarcane (ganna)': 'गन्ना', 'Onion (pyaz)': 'प्याज़', Tomato: 'टमाटर', 'Chilli (mirch)': 'मिर्च',
    'At sowing': 'बुवाई के समय', 'At planting': 'लगाते समय', 'After about 30 days': 'करीब 30 दिन बाद', 'After 45 to 60 days': '45 से 60 दिन बाद', 'First watering, 20 to 25 days': 'पहली सिंचाई, 20 से 25 दिन', 'Second watering': 'दूसरी सिंचाई', 'At transplanting': 'रोपाई के समय', 'Tillering, about 21 days': 'कल्ले निकलते समय, करीब 21 दिन', 'Before the ears form': 'बाली बनने से पहले', 'Knee high, about 30 days': 'घुटने तक ऊँची, करीब 30 दिन', 'Before tassels': 'झंडे (नर मंजरी) से पहले', 'First watering': 'पहली सिंचाई', 'After about 45 days': 'करीब 45 दिन बाद', 'At flowering': 'फूल आते समय', 'After 90 to 120 days': '90 से 120 दिन बाद', 'When earthing up, 25 to 30 days': 'मिट्टी चढ़ाते समय, 25 से 30 दिन', 'Second time': 'दूसरी बार', 'Third time': 'तीसरी बार',
    Low: 'कम', Medium: 'मध्यम', High: 'ज़्यादा', Dose: 'मात्रा', 'In kg for': 'किलो में, इतने के लिए', 'N (nitrogen)': 'N (नाइट्रोजन)', 'P (phosphate)': 'P (फ़ॉस्फ़ोरस)', 'K (potash)': 'K (पोटाश)',
    'A common general dose to start from. If you have a soil test card or the dose of your district, put in those numbers.': 'शुरुआत के लिए एक आम मात्रा भरी है। मृदा स्वास्थ्य कार्ड या अपने ज़िले की सलाह हो तो वही संख्या भरें।',
    'Result of the soil test': 'मिट्टी जाँच का नतीजा', 'N in the soil': 'मिट्टी में N', 'P in the soil': 'मिट्टी में P', 'K in the soil': 'मिट्टी में K', 'Low adds a quarter to the dose, high takes a quarter off. Choose medium if the dose already comes from your soil test.': '"कम" पर मात्रा चौथाई बढ़ती है, "ज़्यादा" पर चौथाई घटती है। मात्रा पहले से मिट्टी जाँच वाली हो तो "मध्यम" रखें।',
    'When to give the nitrogen': 'नाइट्रोजन कब देनी है', 'Phosphate and potash all go in at the start.': 'फ़ॉस्फ़ोरस और पोटाश पूरा शुरू में ही दिया जाता है।', 'Which bags?': 'कौन सी खाद?', 'Phosphate from': 'फ़ॉस्फ़ोरस किससे', 'Numbers on the bag': 'बोरी पर लिखी संख्या', 'Other numbers': 'दूसरी संख्या', 'Price of a bag': 'बोरी की कीमत', 'Urea, 45 kg': 'यूरिया, 45 किलो', 'DAP, 50 kg': 'DAP, 50 किलो', 'SSP, 50 kg': 'SSP, 50 किलो', 'MOP, 50 kg': 'MOP, 50 किलो', 'NPK, 50 kg': 'NPK, 50 किलो',
    'Start values from 2026. The price is printed on the bag, so correct it here.': '2026 की शुरुआती कीमतें। असली कीमत बोरी पर छपी होती है, वही यहाँ भरें।',
    'Bags you need': 'कितनी बोरी चाहिए', 'Cost in whole bags': 'पूरी बोरियों का खर्च', 'One price is missing.': 'एक कीमत नहीं भरी है।', 'DAP brings nitrogen too. More of it would give too much nitrogen here, so SSP gives the rest of the phosphate.': 'DAP से नाइट्रोजन भी मिलती है। ज़्यादा DAP से यहाँ नाइट्रोजन ज़रूरत से ऊपर चली जाती, इसलिए बाकी फ़ॉस्फ़ोरस SSP से लिया है।', 'The SSP also brings about # kg of sulphur, which helps oilseeds, pulses and onion.': 'SSP से करीब # किलो सल्फर भी मिलता है, जो तिलहन, दाल और प्याज़ के लिए अच्छा है।',
    'When to give what': 'कब क्या देना है', Time: 'कब', Give: 'क्या डालें', 'DAP or NPK already gives more nitrogen at the start than the share you set, so the later urea is a little less.': 'DAP या NPK से शुरू में ही आपके तय हिस्से से ज़्यादा नाइट्रोजन मिल जाती है, इसलिए बाद का यूरिया थोड़ा कम है।', 'Your shares add up to #%. They were scaled to 100%.': 'आपके हिस्सों का जोड़ #% है। इन्हें 100% के हिसाब से बाँटा गया है।',
    'Check of the dose': 'मात्रा की जाँच', Food: 'पोषक तत्व', Wanted: 'चाहिए', 'In the bags': 'बोरियों में', 'Nitrogen (N)': 'नाइट्रोजन (N)', 'Phosphate (P₂O₅)': 'फ़ॉस्फ़ोरस (P₂O₅)', 'Potash (K₂O)': 'पोटाश (K₂O)', 'The same dose with other bags': 'यही मात्रा दूसरी खाद से', Bags: 'बोरियाँ', 'price missing': 'कीमत नहीं भरी',
    'Too much urea makes plants fall over and brings pests. Ask your Krishi Vigyan Kendra or agriculture office for the dose of your district, and test the soil every two to three years.': 'ज़्यादा यूरिया से फ़सल गिरती है और कीड़े लगते हैं। अपने ज़िले की मात्रा कृषि विज्ञान केंद्र या कृषि कार्यालय से पूछें, और हर दो-तीन साल में मिट्टी की जाँच कराएँ।',
    'Seed rate': 'बीज की मात्रा', 'Fertiliser list': 'खाद की लिस्ट', 'Dose for 1 hectare': '1 हेक्टेयर की मात्रा', 'Dose for 1 acre': '1 एकड़ की मात्रा', 'General dose. A soil test and the local agriculture office give the right one for your field.': 'यह आम मात्रा है। आपके खेत की सही मात्रा मिट्टी की जाँच और कृषि कार्यालय बताते हैं।',
  },
} satisfies ToolText;
