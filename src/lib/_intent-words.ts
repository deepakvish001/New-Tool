/**
 * Vocabulary for src/lib/intent.ts: English, Hinglish and Hindi words folded into one short name each.
 * Every line is "name alias alias ...". Nukta and chandrabindu are removed before the lookup.
 */
const WORDS = `
photo photos image images img pic pics picture pictures foto photograph tasveer tasvir फोटो फोटोज तस्वीर इमेज चित्र
pdf pdfs पीडीएफ
video videos vedio विडियो वीडियो
audio song gana गाना ऑडियो
sign signature signatures signs esign sig hastakshar dastakhat हस्ताक्षर दस्तखत साइन सिग्नेचर
thumb angutha अंगूठा
jpg jpeg jpegs जेपीजी
png पीएनजी
webp
heic heif
avif
gif gifs
bmp
tiff tif
svg
ico
docx doc word
excel xlsx xls एक्सेल
pptx ppt powerpoint
html
text txt टेक्स्ट
markdown md
csv
json
xml
yaml yml
tsv
toml
sql
mp3
mp4 m4v
mov mkv avi 3gp flv
webm
wav
m4a
ogg
flac
convert conversion converter converting badlo badal badalna badle badalo badalkar change changed बदलो बदलें बदलना बदल कन्वर्ट
shrink compress compressor compressed compression reduce reduced smaller kam ghatao ghatana chhota chota chote decrease decreased lower कम छोटा घटाओ कंप्रेस दबाओ
grow increase increased badhao badhana badha bada bigger enlarge बढ़ाओ बढाओ बड़ा बडा बढ़ा बढा
size sized resize resizer resizing dimension dimensions साइज आकार रिसाइज
width wide chaudai चौड़ाई चौडाई
height tall unchai lambai ऊंचाई लंबाई
px pixel pixels पिक्सल
merge merger combine combined join sath saath jodo jod jodna jode milao mila milana together जोड़ो जोडो जोड़ें जोडें मिलाओ मर्ज
split splitter separate alag todo tod divide अलग तोड़ो तोडो स्प्लिट
lock protect encrypt लॉक
unlock decrypt kholo अनलॉक खोलो
password passwords passcode पासवर्ड
pin
remove remover removal hatao hata hatana hataye delete erase eraser minus हटाओ हटाएं हटा हटाना रिमूव
extract extractor nikalo nikal nikalna nikale nikaalo निकालो निकालें निकालना निकाल
add lagao laga lagaye lagana daalo dalo dal plus including include included incl inclusive लगाओ डालो जोड़कर
crop cropper kaato kato kaat cut trim काटो क्रॉप
rotate ghumao ghuma घुमाओ
edit editor
blur dhundhla
page pages panna panne पेज पन्ना पन्ने
number numbers नंबर संख्या
watermark
background bg backgrounds backdrop बैकग्राउंड
white safed सफेद
blue neela नीला
transparent transparency
black kala काला
form forms फॉर्म
scan scanned scanner
gst igst cgst sgst जीएसटी
percent percentage pratishat fisadi feesadi प्रतिशत फीसदी परसेंट
discount off chhoot chhut chhoott sale छूट डिस्काउंट
price mrp cost daam kimat keemat कीमत दाम
tip
bank hdfc icici axis kotak pnb canara बैंक
loan loans karz karza karja rin udhaar लोन ऋण कर्ज
loankind home house car bike personal education gold vehicle ghar gaadi gadi घर गाड़ी गाडी
emi emis kist kisht installment instalment ईएमआई किस्त
sip एसआईपी
fd एफडी
rd आरडी
ppf
lumpsum lumpsump
interest byaj byaaj sood ब्याज
simple sadharan साधारण
compound chakravriddhi चक्रवृद्धि
rate dar दर
gain return returns munafa
reverse ulta
marks mark score scored obtained praptank प्राप्तांक
cgpa cpi sgpa gpa
people person persons log logon dost friends
phone mobile call फोन मोबाइल
salary tankhwah tankha vetan pagar ctc package सैलरी वेतन तनख्वाह
income aay kamai annual yearly salana आय कमाई सालाना
monthly
tax itr aaykar aykar taxes टैक्स आयकर
inhand takehome
hike increment appraisal
bmi
age umar umr umra aayu ayu उम्र उमर आयु
born birth birthday dob janm janam janamdin janamtithi जन्म जन्मतिथि
between beech bich बीच
difference diff antar gap फर्क अंतर
till until since left remaining baki baaki baad_tak tak बाकी तक
after baad later बाद
before pehle pahle ago prior पहले
today aaj now todays आज
date dates tarikh taarikh tareekh तारीख
timer countdown टाइमर
alarm
words shabd shabdon shabdo shabdome shabdomein spelling शब्दों शब्द
cheque check cheq चेक
rupees rs rupee rupaye rupay rupaya rupiya rupaiye inr re रुपये रुपए रुपया रुपयों
currency usd dollar dollars eur euro euros gbp
upi bhim यूपीआई
qr qrcode क्यूआर
wifi
typing type likho likhna likhne likhe write writing टाइपिंग टाइप लिखो लिखना
kruti krutidev kritidev kurtidev कृतिदेव
unicode mangal यूनिकोड मंगल
chars character characters char akshar letters letter ank digit digits symbol symbols ankon अंक अंकों अक्षर
length long lamba lambi लंबा
strong mazboot random secure मजबूत
resume cv रिज्यूमे रिज्यूम सीवी
biodata बायोडाटा
marriage shadi shaadi vivah शादी विवाह
passport पासपोर्ट
visa वीजा
stamp
L_hindi hindi हिंदी हिन्दी
L_bengali bengali bangla बंगाली
L_tamil tamil तमिल
L_telugu telugu तेलुगु
L_marathi marathi मराठी
L_gujarati gujarati गुजराती
L_punjabi punjabi gurmukhi पंजाबी
L_kannada kannada कन्नड़ कन्नड
L_malayalam malayalam मलयालम
L_odia odia oriya ओडिया
L_nepali nepali नेपाली
L_sanskrit sanskrit संस्कृत
E_ssc ssc cgl chsl एसएससी
E_upsc upsc ias यूपीएससी
E_nda nda
E_ibps ibps आईबीपीएस
E_sbi sbi
E_rrb rrb railway railways ntpc रेलवे
E_neet neet नीट
E_jee jee जेईई
E_gate gate
E_cuet cuet
E_ugc-net ugc ugcnet
E_ctet ctet
E_pan pancard
post clerk po mts gd ug pg mains main_exam job naukri fresher freshers
Z_ist ist india bharat भारत
Z_est est edt eastern newyork nyc
Z_pst pst pdt pacific california losangeles sanfrancisco
Z_cst cst cdt chicago
Z_gmt gmt
Z_utc utc
Z_gst dubai uae abudhabi दुबई
Z_sgt sgt singapore
Z_aest aest aedt sydney melbourne
Z_cet cet cest paris berlin germany france
Z_london london uk bst लंदन
Z_tokyo tokyo japan jst
Z_toronto toronto
Z_denver mst mdt denver
Z_hongkong hongkong hkt
Z_auckland auckland nzst nzdt
Z_qatar qatar doha
Z_riyadh riyadh saudi
Z_kathmandu nepal kathmandu
Z_dhaka dhaka bangladesh
time samay समय टाइम
M_hazar thousand hazar hazaar हजार
M_lakh lakh lakhs lac lacs लाख
M_crore crore crores cr karod caror करोड़ करोड
M_million million millions mn
M_billion billion billions bn
M_arab arab अरब
sau hundred सौ
to into me mein mai mei main -> में को_में
in
se से
from
on par pe per upar पर
of
and aur or & और
is equal equals =
many kitna kitne kitni कितना कितने कितनी
over /
S_up up uttarpradesh
S_bihar bihar बिहार
S_jh jharkhand झारखंड
S_wb bengal westbengal
S_as assam असम
S_rjp rajasthan राजस्थान
S_gj gujarat गुजरात
S_mp mp madhyapradesh
S_pb haryana punjab पंजाब हरियाणा
S_hp himachal
S_uk uttarakhand
`;

/** Words that carry no meaning here. */
const FILLER = `out liye lie regime slab tenure weight vajan wajan ek एक ko ka ki ke kaa karo kar karna karne kare karein karen karke kardo karu karun karwana kijiye kijie kr kro krna do de dena dijiye
hai hain hoga hogi hote hota hoti ho hona please pls plz kripya the a an my your mera meri mere apni apna apne mujhe hume i we want need needs
chahiye chaiye how can what does which much make making made making banao bana banana banani banaye banaiye banane create creator generate generator
maker builder am was were have has will should if calculator calculate calculation find get give tell batao bataye do does did free online tool tools app website site kaise kya there are be it
file files under below upto within max maximum less than about around exactly exact limit new value total amount rakam at for with this that your
wala wali wale sirf only just se_kam ek_me code calc set start ka_hisaab hisab hisaab years_old old invest investment deposit plan maturity par_month bill
को का की के करो कर करना करें कीजिए दो है हैं होता होते हो बनाओ बनाना बनाएं चाहिए मेरा मेरी मेरे अपना अपनी क्या कैसे कितनी_है जमा राशि लिए`;

/**
 * Units: name | dimension | id in _units.ts | name used in titles | aliases.
 * Names match the address of the pair pages, so "kg" and "lbs" give /tools/kg-to-lbs/.
 */
const UNITS = `
mg|mass|mg|milligrams|milligram
grams|mass|g|grams|gram g gm gms ग्राम
kg|mass|kg|kg|kgs kilo kilos kilogram kilograms किलो किलोग्राम केजी
quintal|mass||quintals|quintals kuntal क्विंटल
tons|mass|t|tonnes|ton tonne tonnes टन
ounces|mass|oz|ounces|oz ounce औंस
lbs|mass|lb|pounds|lb pound pounds पाउंड पौंड
stone|mass|st|stone|stones
mm|len|mm|mm|millimeter millimeters millimetre millimetres
cm|len|cm|cm|cms centimeter centimeters centimetre centimetres सेमी सेंटीमीटर
meters|len|m|metres|m meter metre metres mtr मीटर
km|len|km|km|kms kilometer kilometers kilometre kilometres किमी किलोमीटर
inches|len|in|inches|inch इंच
feet|len|ft|feet|foot ft fit fut फुट फीट फिट
yards|len|yd|yards|yard yd yds
miles|len|mi|miles|mile मील
nmi|len|nmi|nautical miles|
celsius|temp|c|°C|c centigrade सेल्सियस
fahrenheit|temp|f|°F|f farenheit fahrenhite फारेनहाइट
kelvin|temp|k|kelvin|
sqcm|area|cm2|sq cm|
sqin|area|in2|sq inches|sqinch sqinches
sqft|area|ft2|sq ft|sqfeet sqfoot sft sqfit sqfut वर्गफुट वर्गफीट
sqm|area|m2|sq metres|sqmeter sqmeters sqmetre sqmetres sqmtr वर्गमीटर
sqkm|area|km2|sq km|sqkilometer
sqmi|area|mi2|sq miles|sqmile sqmiles
gaj|area|yd2|gaj (sq yards)|sqyard sqyards sqyd गज
acre|area|ac|acres|acres एकड़ एकड
hectare|area|ha|hectares|hectares ha हेक्टेयर
bigha|area||bigha|beegha bigah बीघा
biswa|area||biswa|bisva बिस्वा
katha|area||katha|kattha cottah कट्ठा
gunta|area||gunta|guntha guntas गुंठा
cent|area||cents|cents decimal dismil डिसमिल
marla|area||marla|मरला
kanal|area||kanal|कनाल
ml|vol|ml|ml|milliliter milliliters millilitre millilitres
liters|vol|l|litres|l liter litre litres ltr litr लीटर
gallons|vol|galus|US gallons|gallon gal
cups|vol|cupus|cups|cup कप
tablespoons|vol|tbsp|tablespoons|tablespoon tbsp
teaspoons|vol|tsp|teaspoons|teaspoon tsp
floz|vol|flozus|fluid ounces|
kmh|speed|kmh|km/h|kmph kph
mph|speed|mph|mph|
knots|speed|kn|knots|knot
mps|speed|ms|m/s|
kb|data|kB|KB|kbs kilobyte kilobytes केबी
mb|data|MB|MB|mbs_ megabyte megabytes एमबी
gb|data|GB|GB|gigabyte gigabytes जीबी
tb|data|TB|TB|terabyte terabytes
mbps|rate||Mbps|
mbs|rate||MB/s|
seconds|time|s|seconds|second sec secs सेकंड सेकेंड
minutes|time|min|minutes|minute min mins minat मिनट
hours|time|h|hours|hour hr hrs h ghanta ghante घंटा घंटे
days|time|d|days|day din dino dinon दिन दिनों
weeks|time|wk|weeks|week hafta hafte saptah हफ्ता हफ्ते सप्ताह
months|time|mo|months|month mahina mahine maah mahino महीना महीने माह
years|time|yr|years|year yr yrs saal sal salo varsh baras साल वर्ष
psi|pressure|psi|psi|
bar|pressure|bar|bar|
pascal|pressure|pa|pascals|pascals pa
atm|pressure|atm|atmospheres|
joules|energy|j|joules|joule
calories|energy|cal|calories|calorie cal
kwh|energy|kwh|kWh|
btu|energy|btu|BTU|
hp|power|hp|hp|horsepower
kw|power|kw|kW|kilowatt kilowatts
nm|torque||newton metres|
ftlb|torque||foot-pounds|
degrees|angle|deg|degrees|degree deg
radians|angle|rad|radians|radian
rpm|spin||rpm|
rads|spin||radians per second|
mpg|fuel|mpgus|mpg|
kml|fuel|kml|km per litre|kmpl
tola|gold|tola|tola|tolas तोला
ratti|gold|ratti|ratti|रत्ती
masha|gold|masha|masha|माशा
`;

export interface UnitInfo {
  dim: string;
  id: string;
  name: string;
}

export const units = new Map<string, UnitInfo>();
let dict: Map<string, string> | null = null;

/** Spoken numbers that only count when a unit, "lakh" or a file word follows ("do pdf", "das kilo"). */
export const SMALL: Record<string, number> = {
  ek: 1, one: 1, एक: 1, do: 2, two: 2, दो: 2, teen: 3, three: 3, तीन: 3, char: 4, chaar: 4, four: 4, चार: 4, panch: 5, paanch: 5, five: 5, पांच: 5,
  che: 6, chhe: 6, six: 6, छह: 6, saat: 7, seven: 7, सात: 7, aath: 8, eight: 8, आठ: 8, nau: 9, nine: 9, नौ: 9, das: 10, ten: 10, दस: 10,
  pandrah: 15, fifteen: 15, पंद्रह: 15, bees: 20, twenty: 20, बीस: 20, pachees: 25, पच्चीस: 25, tees: 30, thirty: 30, तीस: 30, chalis: 40, चालीस: 40, pachas: 50, fifty: 50, पचास: 50,
  aadha: 0.5, adha: 0.5, half: 0.5, आधा: 0.5, dedh: 1.5, डेढ: 1.5, dhai: 2.5, ढाई: 2.5, sawa: 1.25, सवा: 1.25,
};

/** Look a word up: its short name, "" when it can be ignored, undefined when unknown. */
export function wordOf(w: string): string | undefined {
  if (!dict) {
    dict = new Map();
    const put = (key: string, name: string) => dict!.has(key) || dict!.set(key, name);
    for (const line of WORDS.trim().split('\n')) {
      const [name, ...more] = line.split(' ');
      put(name, name);
      for (const m of more) put(m.replace(/\u093c/g, ''), name);
    }
    for (const line of UNITS.trim().split('\n')) {
      const [name, dim, id, label, more] = line.split('|');
      units.set(name, { dim, id, name: label });
      put(name, name);
      for (const m of more.split(' ')) if (m) put(m.replace(/\u093c/g, ''), name);
    }
    for (const w2 of FILLER.split(/\s+/)) put(w2.replace(/\u093c/g, ''), '');
  }
  return dict.get(w);
}
