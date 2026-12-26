/** Sample papers for the first visit. All questions are written for this page. */
import { cleanPaper, uid, type Paper } from './_exampack-qp-core';

const q = (k: string, t: string, marks: number, more: Record<string, unknown> = {}) => ({ id: uid(), k, t, marks, ...more });
export function samplePaper(hi: boolean): Paper {
  return cleanPaper(hi ? {
    id: uid(), lang: 'hi', school: 'आदर्श विद्या मंदिर, लखनऊ', exam: 'अर्धवार्षिक परीक्षा', cls: '8', subject: 'विज्ञान और गणित', time: '1 घंटा 30 मिनट', max: 25, opt: 'k', sets: 2,
    rules: 'सभी प्रश्न अनिवार्य हैं।\nप्रत्येक प्रश्न के अंक उसके सामने लिखे हैं।\nसाफ़ और सुंदर लिखिए।',
    secs: [
      { title: 'खण्ड क: बहुविकल्पीय प्रश्न', qs: [
        q('mcq', 'पानी का रासायनिक सूत्र क्या है?', 1, { opts: ['CO_2', 'H_2O', 'O_2', 'NaCl'], ans: '1' }),
        q('mcq', 'पौधे अपना भोजन किस क्रिया से बनाते हैं?', 1, { opts: ['श्वसन', 'वाष्पोत्सर्जन', 'प्रकाश संश्लेषण', 'अंकुरण'], ans: '2' }),
        q('mcq', '2^5 का मान कितना है?', 1, { opts: ['10', '16', '25', '32'], ans: '3' }),
        q('mcq', 'इनमें से कौन सा ग्रह सूर्य के सबसे पास है?', 1, { opts: ['बुध', 'शुक्र', 'पृथ्वी', 'मंगल'], ans: '0' }),
      ] },
      { title: 'खण्ड ख: छोटे प्रश्न', qs: [
        q('fill', 'ध्वनि निर्वात में ________ नहीं कर सकती।', 1, { ans: 'गमन (यात्रा)' }),
        q('tf', 'चुंबक के दो समान ध्रुव एक दूसरे को खींचते हैं।', 1, { ans: 'F' }),
        q('match', 'सही जोड़े मिलाइए।', 4, { left: ['हृदय', 'फेफड़े', 'आमाशय', 'गुर्दे'], right: ['रक्त को पंप करना', 'साँस लेना', 'भोजन पचाना', 'रक्त को छानना'] }),
        q('short', 'सरल कीजिए: {3}/{4} + {5}/{6}', 2, { ans: '{19}/{12}' }),
        q('short', 'अम्ल और क्षार में दो अंतर लिखिए।', 3, { ans: 'अम्ल का स्वाद खट्टा होता है और वह नीले लिटमस को लाल करता है। क्षार का स्वाद कड़वा होता है और वह लाल लिटमस को नीला करता है।' }),
      ] },
      { title: 'खण्ड ग: दीर्घ उत्तरीय प्रश्न', any: 2, qs: [
        q('long', 'जल चक्र को चित्र बनाकर समझाइए।', 5, { or: 'प्रदूषण के प्रकार लिखिए और उसे कम करने के चार उपाय बताइए।', ans: 'वाष्पीकरण, संघनन, वर्षा और जल का फिर से नदी तथा समुद्र में पहुँचना।' }),
        q('long', 'एक खेत की लंबाई 40 मीटर और चौड़ाई 25 मीटर है। उसका क्षेत्रफल और परिमाप निकालिए।', 5, { ans: 'क्षेत्रफल 1000 मी^2, परिमाप 130 मी' }),
        q('long', 'विद्युत के चालक और कुचालक क्या होते हैं? दोनों के तीन-तीन उदाहरण दीजिए।', 5, { ans: 'चालक: ताँबा, लोहा, एल्युमिनियम। कुचालक: रबर, लकड़ी, काँच।' }),
      ] },
    ],
  } : {
    id: uid(), lang: 'en', school: 'Sunrise Public School, Lucknow', exam: 'Half-yearly examination', cls: '9', subject: 'Science and Maths', time: '1 hour 30 minutes', max: 25, opt: 'a', sets: 2,
    rules: 'All questions are compulsory.\nThe marks of each question are shown at the right.\nWrite neat and clear answers.',
    secs: [
      { title: 'Section A: Multiple choice questions', qs: [
        q('mcq', 'Which gas turns lime water milky?', 1, { opts: ['O_2', 'CO_2', 'N_2', 'H_2'], ans: '1' }),
        q('mcq', 'The SI unit of force is', 1, { opts: ['joule', 'pascal', 'newton', 'watt'], ans: '2' }),
        q('mcq', 'What is the value of 3^2 + 4^2?', 1, { opts: ['7', '14', '49', '25'], ans: '3' }),
        q('mcq', 'Which part of the cell makes energy from food?', 1, { opts: ['Mitochondrion', 'Nucleus', 'Cell wall', 'Vacuole'], ans: '0' }),
      ] },
      { title: 'Section B: Short questions', qs: [
        q('fill', 'Sound can not travel through a ________.', 1, { ans: 'vacuum' }),
        q('tf', 'Two like poles of a magnet attract each other.', 1, { ans: 'F' }),
        q('match', 'Match the organ with its work.', 4, { left: ['Heart', 'Lungs', 'Stomach', 'Kidneys'], right: ['pumps blood', 'take in air', 'digests food', 'filter blood'] }),
        q('short', 'Simplify: {3}/{4} + {5}/{6}', 2, { ans: '{19}/{12}' }),
        q('short', 'Write two differences between an acid and a base.', 3, { ans: 'An acid tastes sour and turns blue litmus red. A base tastes bitter and turns red litmus blue.' }),
      ] },
      { title: 'Section C: Long questions', any: 2, qs: [
        q('long', 'Explain the water cycle with a drawing.', 5, { or: 'Name the kinds of pollution and write four ways to reduce it.', ans: 'Evaporation, condensation, rain, and the way of the water back to rivers and the sea.' }),
        q('long', 'A field is 40 m long and 25 m wide. Find its area and perimeter.', 5, { ans: 'Area 1000 m^2, perimeter 130 m' }),
        q('long', 'What are conductors and insulators? Give three examples of each.', 5, { ans: 'Conductors: copper, iron, aluminium. Insulators: rubber, wood, glass.' }),
      ] },
    ],
  });
}
export const PASTE_SAMPLE = `Section A
1. The capital of Bihar is
(a) Ranchi (b) Patna (c) Gaya (d) Raipur
Ans: b
2. Water boils at 100 °C at sea level. (True / False)
Ans: True
3. The largest planet is ________.
Ans: Jupiter
4. Match the columns.
1. Delhi - Red Fort
2. Agra - Taj Mahal
3. Hyderabad - Charminar
Section B
5. Why do we see lightning before we hear thunder? [3]
Ans: Light travels much faster than sound.`;
export const PASTE_SAMPLE_HI = `खण्ड अ
1. बिहार की राजधानी है
(क) राँची (ख) पटना (ग) गया (घ) रायपुर
उत्तर: ख
2. समुद्र तल पर पानी 100 °C पर उबलता है। (सत्य / असत्य)
उत्तर: सत्य
3. सबसे बड़ा ग्रह ________ है।
उत्तर: बृहस्पति
4. सही जोड़े मिलाइए।
1. दिल्ली - लाल किला
2. आगरा - ताजमहल
3. हैदराबाद - चारमीनार
खण्ड ब
5. बिजली की चमक गरज से पहले क्यों दिखती है? [3]
उत्तर: प्रकाश की चाल ध्वनि से बहुत अधिक है।`;
