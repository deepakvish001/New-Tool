/** Towns with their place on the map (GeoNames, CC BY 4.0). One line per state: "English|Hindi|latitude|longitude", abroad also the time zone. */
export interface Town {
  en: string;
  hi: string;
  state: string;
  stateHi: string;
  lat: number;
  lon: number;
  tz: string;
}
const RAW: [string, string, string][] = [
  ['Andhra Pradesh', 'आंध्र प्रदेश', `Visakhapatnam|विशाखापत्तनम|17.733|83.316
Vijayawada|विजयवाड़ा|16.507|80.647
Guntur|गुंटूर|16.300|80.457
Tirupati|तिरुपति|13.636|79.420
Nellore|नेल्लोर|14.450|79.987
Kurnool|कुरनूल|15.829|78.036
Rajahmundry|राजमुंदरी|17.005|81.778
Anantapur|अनंतपुर|14.678|77.608
Kadapa|कडपा|14.480|78.823
Kakinada|काकीनाडा|16.960|82.238`],
  ['Arunachal Pradesh', 'अरुणाचल प्रदेश', `Itanagar|ईटानगर|27.087|93.610
Tawang|तवांग|27.574|91.795
Pasighat|पासीघाट|28.066|95.327`],
  ['Assam', 'असम', `Guwahati|गुवाहाटी|26.184|91.746
Dibrugarh|डिब्रूगढ़|27.480|94.908
Silchar|सिलचर|24.827|92.798
Jorhat|जोरहाट|26.758|94.203
Tezpur|तेजपुर|26.633|92.800
Tinsukia|तिनसुकिया|27.489|95.360`],
  ['Bihar', 'बिहार', `Patna|पटना|25.594|85.136
Gaya|गया|24.797|85.004
Bhagalpur|भागलपुर|25.244|86.972
Muzaffarpur|मुज़फ़्फ़रपुर|26.123|85.391
Darbhanga|दरभंगा|26.152|85.897
Purnia|पूर्णिया|25.779|87.474
Arrah|आरा|25.556|84.663
Chapra|छपरा|25.780|84.747
Begusarai|बेगूसराय|25.419|86.134
Katihar|कटिहार|25.539|87.570
Sasaram|सासाराम|24.949|84.016
Motihari|मोतिहारी|26.649|84.917
Siwan|सीवान|26.221|84.356
Samastipur|समस्तीपुर|25.862|85.780
Hajipur|हाजीपुर|25.685|85.210`],
  ['Chhattisgarh', 'छत्तीसगढ़', `Raipur|रायपुर|21.233|81.633
Bilaspur|बिलासपुर (छत्तीसगढ़)|22.080|82.155
Bhilai|भिलाई|21.209|81.428
Durg|दुर्ग|21.191|81.276
Korba|कोरबा|22.346|82.696
Jagdalpur|जगदलपुर|19.081|82.021
Raigarh|रायगढ़|21.898|83.397
Ambikapur|अंबिकापुर|23.119|83.195
Rajnandgaon|राजनांदगाँव|21.097|81.029`],
  ['Goa', 'गोवा', `Panaji|पणजी|15.496|73.826
Margao|मडगाँव|15.275|73.958`],
  ['Gujarat', 'गुजरात', `Ahmedabad|अहमदाबाद|23.026|72.587
Surat|सूरत|21.196|72.830
Vadodara|वडोदरा|22.299|73.208
Rajkot|राजकोट|22.292|70.793
Bhavnagar|भावनगर|21.763|72.153
Jamnagar|जामनगर|22.473|70.067
Junagadh|जूनागढ़|21.520|70.460
Gandhinagar|गांधीनगर|23.217|72.683
Bhuj|भुज|23.254|69.669
Dwarka|द्वारका|22.239|68.968
Porbandar|पोरबंदर|21.642|69.609
Anand|आणंद|22.553|72.955
Bharuch|भरूच|21.695|72.981
Mehsana|मेहसाणा|23.599|72.385
Navsari|नवसारी|20.942|72.925
Valsad|वलसाड|20.610|72.934
Morbi|मोरबी|22.817|70.838
Palanpur|पालनपुर|24.171|72.438
Godhra|गोधरा|22.775|73.615`],
  ['Haryana', 'हरियाणा', `Gurugram|गुरुग्राम|28.460|77.026
Faridabad|फ़रीदाबाद|28.411|77.313
Panipat|पानीपत|29.387|76.968
Ambala|अंबाला|30.361|76.798
Hisar|हिसार|29.154|75.723
Rohtak|रोहतक|28.894|76.589
Karnal|करनाल|29.692|76.984
Kurukshetra|कुरुक्षेत्र|29.970|76.878
Sonipat|सोनीपत|28.995|77.019
Sirsa|सिरसा|29.535|75.029
Bhiwani|भिवानी|28.793|76.140
Rewari|रेवाड़ी|28.199|76.618
Yamunanagar|यमुनानगर|30.128|77.284`],
  ['Himachal Pradesh', 'हिमाचल प्रदेश', `Shimla|शिमला|31.104|77.167
Dharamshala|धर्मशाला|32.220|76.320
Mandi|मंडी|31.712|76.933
Solan|सोलन|30.909|77.109
Kullu|कुल्लू|31.958|77.108
Manali|मनाली|32.257|77.175
Una|ऊना|31.465|76.269`],
  ['Jharkhand', 'झारखंड', `Ranchi|रांची|23.343|85.309
Jamshedpur|जमशेदपुर|22.803|86.185
Dhanbad|धनबाद|23.798|86.430
Bokaro|बोकारो|23.669|86.152
Deoghar|देवघर|24.490|86.699
Hazaribagh|हज़ारीबाग़|23.992|85.362
Dumka|दुमका|24.268|87.249`],
  ['Karnataka', 'कर्नाटक', `Bengaluru|बेंगलुरु|12.972|77.594
Mysuru|मैसूरु|12.298|76.639
Mangaluru|मंगलुरु|12.917|74.856
Hubballi|हुब्बल्लि|15.348|75.134
Belagavi|बेलगावी|15.852|74.504
Kalaburagi|कलबुर्गी|17.336|76.838
Ballari|बल्लारी|15.142|76.924
Davanagere|दावणगेरे|14.467|75.927
Shivamogga|शिवमोग्गा|13.932|75.568
Tumakuru|तुमकूरु|13.341|77.102
Udupi|उडुपी|13.335|74.746
Vijayapura|विजयपुरा|16.824|75.715
Bidar|बीदर|17.908|77.515`],
  ['Kerala', 'केरल', `Thiruvananthapuram|तिरुवनंतपुरम|8.486|76.949
Kochi|कोच्चि|9.940|76.260
Kozhikode|कोझिकोड|11.248|75.780
Thrissur|त्रिशूर|10.517|76.217
Kollam|कोल्लम|8.881|76.585
Kannur|कन्नूर|11.868|75.358
Palakkad|पालक्काड|10.773|76.654
Alappuzha|अलप्पुझा|9.490|76.326
Kottayam|कोट्टयम|9.587|76.521`],
  ['Madhya Pradesh', 'मध्य प्रदेश', `Bhopal|भोपाल|23.255|77.403
Indore|इंदौर|22.718|75.833
Jabalpur|जबलपुर|23.167|79.950
Gwalior|ग्वालियर|26.230|78.173
Ujjain|उज्जैन|23.182|75.776
Sagar|सागर|23.839|78.739
Rewa|रीवा|24.533|81.292
Satna|सतना|24.577|80.827
Dewas|देवास|22.966|76.055
Ratlam|रतलाम|23.330|75.040
Khandwa|खंडवा|21.824|76.351
Chhindwara|छिंदवाड़ा|22.057|78.940
Vidisha|विदिशा|23.526|77.811
Mandsaur|मंदसौर|24.072|75.070
Neemuch|नीमच|24.459|74.866
Shivpuri|शिवपुरी|25.424|77.662
Guna|गुना|24.647|77.311
Khargone|खरगोन|21.823|75.614
Singrauli|सिंगरौली|24.200|82.675
Hoshangabad|नर्मदापुरम (होशंगाबाद)|22.747|77.727`],
  ['Maharashtra', 'महाराष्ट्र', `Mumbai|मुंबई|19.073|72.883
Pune|पुणे|18.520|73.855
Nagpur|नागपुर|21.146|79.085
Nashik|नासिक|19.997|73.791
Thane|ठाणे|19.197|72.964
Chhatrapati Sambhajinagar (Aurangabad)|छत्रपति संभाजीनगर (औरंगाबाद)|19.878|75.342
Solapur|सोलापुर|17.672|75.910
Kolhapur|कोल्हापुर|16.696|74.232
Amravati|अमरावती|20.933|77.750
Nanded|नांदेड़|19.160|77.315
Sangli|सांगली|16.854|74.564
Jalgaon|जलगाँव|21.003|75.566
Akola|अकोला|20.710|76.998
Latur|लातूर|18.397|76.568
Dhule|धुले|20.901|74.777
Ahilyanagar (Ahmednagar)|अहिल्यानगर (अहमदनगर)|19.095|74.738
Chandrapur|चंद्रपुर|19.951|79.295
Satara|सातारा|17.686|73.993
Ratnagiri|रत्नागिरी|16.992|73.310
Shirdi|शिरडी|19.766|74.477
Navi Mumbai|नवी मुंबई|19.037|73.016`],
  ['Manipur', 'मणिपुर', `Imphal|इंफाल|24.808|93.944`],
  ['Meghalaya', 'मेघालय', `Shillong|शिलांग|25.569|91.883
Tura|तुरा|25.514|90.202`],
  ['Mizoram', 'मिज़ोरम', `Aizawl|आइज़ोल|23.729|92.718`],
  ['Nagaland', 'नागालैंड', `Kohima|कोहिमा|25.675|94.111
Dimapur|दीमापुर|25.912|93.722`],
  ['Odisha', 'ओडिशा', `Bhubaneswar|भुवनेश्वर|20.272|85.834
Cuttack|कटक|20.465|85.879
Puri|पुरी|19.798|85.825
Rourkela|राउरकेला|22.225|84.864
Sambalpur|संबलपुर|21.465|83.976
Brahmapur|ब्रह्मपुर|19.312|84.793
Balasore|बालेश्वर|21.493|86.933`],
  ['Punjab', 'पंजाब', `Ludhiana|लुधियाना|30.912|75.854
Amritsar|अमृतसर|31.622|74.875
Jalandhar|जालंधर|31.326|75.579
Patiala|पटियाला|30.336|76.392
Bathinda|बठिंडा|30.207|74.939
Mohali|मोहाली|30.680|76.722
Pathankot|पठानकोट|32.275|75.653
Hoshiarpur|होशियारपुर|31.537|75.913
Moga|मोगा|30.814|75.169
Firozpur|फ़िरोज़पुर|30.926|74.613`],
  ['Rajasthan', 'राजस्थान', `Jaipur|जयपुर|26.920|75.788
Jodhpur|जोधपुर|26.268|73.006
Udaipur|उदयपुर|24.586|73.713
Kota|कोटा|25.183|75.839
Ajmer|अजमेर|26.452|74.639
Bikaner|बीकानेर|28.018|73.315
Alwar|अलवर|27.562|76.625
Bharatpur|भरतपुर|27.217|77.490
Bhilwara|भीलवाड़ा|25.347|74.641
Sikar|सीकर|27.612|75.140
Jaisalmer|जैसलमेर|26.918|70.904
Barmer|बाड़मेर|25.746|71.392
Pali|पाली|25.773|73.323
Sri Ganganagar|श्रीगंगानगर|29.920|73.875
Hanumangarh|हनुमानगढ़|29.582|74.329
Chittorgarh|चित्तौड़गढ़|24.890|74.624
Jhunjhunu|झुंझुनूँ|28.126|75.398
Nagaur|नागौर|27.202|73.734
Churu|चूरू|28.304|74.967
Banswara|बाँसवाड़ा|23.541|74.442
Mount Abu|माउंट आबू|24.594|72.718
Pushkar|पुष्कर|26.490|74.552
Tonk|टोंक|26.166|75.788
Dausa|दौसा|26.890|76.336`],
  ['Sikkim', 'सिक्किम', `Gangtok|गंगटोक|27.326|88.612`],
  ['Tamil Nadu', 'तमिलनाडु', `Chennai|चेन्नई|13.088|80.278
Coimbatore|कोयंबटूर|11.006|76.966
Madurai|मदुरै|9.919|78.120
Tiruchirappalli|तिरुचिरापल्ली|10.816|78.697
Salem|सेलम|11.654|78.155
Tirunelveli|तिरुनेलवेली|8.727|77.684
Vellore|वेल्लोर|12.918|79.133
Erode|इरोड|11.343|77.727
Thanjavur|तंजावुर|10.785|79.139
Thoothukudi|तूतुक्कुडि|8.767|78.134
Kanchipuram|कांचीपुरम|12.835|79.700
Kanyakumari|कन्याकुमारी|8.090|77.538
Rameswaram|रामेश्वरम|9.289|79.313
Tiruppur|तिरुप्पूर|11.115|77.355
Hosur|होसुर|12.736|77.833`],
  ['Telangana', 'तेलंगाना', `Hyderabad|हैदराबाद|17.384|78.456
Warangal|वारंगल|18.000|79.583
Nizamabad|निज़ामाबाद|18.672|78.099
Karimnagar|करीमनगर|18.439|79.129
Khammam|खम्मम|17.248|80.144`],
  ['Tripura', 'त्रिपुरा', `Agartala|अगरतला|23.836|91.279`],
  ['Uttar Pradesh', 'उत्तर प्रदेश', `Lucknow|लखनऊ|26.839|80.923
Kanpur|कानपुर|26.465|80.350
Varanasi|वाराणसी|25.317|83.010
Prayagraj|प्रयागराज|25.445|81.843
Agra|आगरा|27.183|78.017
Meerut|मेरठ|28.980|77.706
Ghaziabad|ग़ाज़ियाबाद|28.665|77.439
Noida|नोएडा|28.580|77.330
Gorakhpur|गोरखपुर|26.766|83.369
Bareilly|बरेली|28.367|79.432
Aligarh|अलीगढ़|27.881|78.075
Moradabad|मुरादाबाद|28.839|78.777
Mathura|मथुरा|27.503|77.672
Ayodhya|अयोध्या|26.799|82.205
Jhansi|झाँसी|25.459|78.580
Saharanpur|सहारनपुर|29.968|77.545
Muzaffarnagar|मुज़फ़्फ़रनगर|29.471|77.703
Azamgarh|आज़मगढ़|26.068|83.184
Basti|बस्ती|26.788|82.716
Jaunpur|जौनपुर|25.754|82.687
Sultanpur|सुल्तानपुर|26.258|82.073
Etawah|इटावा|26.776|79.021
Mirzapur|मिर्ज़ापुर|25.145|82.565
Ballia|बलिया|25.758|84.149
Deoria|देवरिया|26.502|83.779
Ghazipur|ग़ाज़ीपुर|25.583|83.585
Gonda|गोंडा|27.132|81.953
Bahraich|बहराइच|27.574|81.595
Sitapur|सीतापुर|27.562|80.683
Hardoi|हरदोई|27.395|80.132
Lakhimpur|लखीमपुर|27.948|80.779
Shahjahanpur|शाहजहाँपुर|27.882|79.909
Budaun|बदायूँ|28.038|79.127
Rampur|रामपुर|28.810|79.027
Bijnor|बिजनौर|29.373|78.136
Banda|बाँदा|25.478|80.335
Fatehpur|फ़तेहपुर|25.928|80.813
Rae Bareli|रायबरेली|26.231|81.233
Unnao|उन्नाव|26.547|80.488
Mau|मऊ|25.942|83.561
Firozabad|फ़िरोज़ाबाद|27.151|78.398
Etah|एटा|27.559|78.657
Mainpuri|मैनपुरी|27.229|79.029
Pratapgarh|प्रतापगढ़ (उत्तर प्रदेश)|25.921|81.996`],
  ['Uttarakhand', 'उत्तराखंड', `Dehradun|देहरादून|30.324|78.034
Haridwar|हरिद्वार|29.948|78.160
Rishikesh|ऋषिकेश|30.108|78.293
Haldwani|हल्द्वानी|29.223|79.529
Nainital|नैनीताल|29.397|79.447
Roorkee|रुड़की|29.866|77.891
Almora|अल्मोड़ा|29.597|79.659
Rudrapur|रुद्रपुर|28.980|79.400
Pithoragarh|पिथौरागढ़|29.583|80.209
Kashipur|काशीपुर|29.214|78.957`],
  ['West Bengal', 'पश्चिम बंगाल', `Kolkata|कोलकाता|22.563|88.363
Howrah|हावड़ा|22.577|88.319
Siliguri|सिलीगुड़ी|26.710|88.429
Asansol|आसनसोल|23.683|86.983
Durgapur|दुर्गापुर|23.516|87.308
Darjeeling|दार्जिलिंग|27.033|88.267
Malda|मालदा|25.004|88.146
Kharagpur|खड़गपुर|22.340|87.325
Bardhaman|बर्धमान|23.256|87.857
Cooch Behar|कूचबिहार|26.325|89.445`],
  ['Union territories', 'केंद्र शासित प्रदेश', `New Delhi|नई दिल्ली|28.614|77.209
Chandigarh|चंडीगढ़|30.736|76.788
Srinagar|श्रीनगर|34.086|74.806
Jammu|जम्मू|32.735|74.862
Leh|लेह|34.165|77.584
Kargil|करगिल|34.558|76.126
Udhampur|उधमपुर|32.924|75.136
Katra|कटरा|32.992|74.932
Anantnag|अनंतनाग|33.731|75.154
Puducherry|पुदुचेरी|11.934|79.830
Port Blair|श्री विजय पुरम (पोर्ट ब्लेयर)|11.666|92.746
Daman|दमण|20.414|72.832
Silvassa|सिलवासा|20.274|72.997
Kavaratti|कवरत्ती|10.567|72.642`],
  ['Abroad', 'विदेश', `Kathmandu|काठमांडू|27.702|85.321|Asia/Kathmandu
Dubai|दुबई|25.077|55.309|Asia/Dubai
Abu Dhabi|अबू धाबी|24.451|54.397|Asia/Dubai
Doha|दोहा|25.285|51.531|Asia/Qatar
Riyadh|रियाद|24.688|46.722|Asia/Riyadh
Muscat|मस्कट|23.584|58.408|Asia/Muscat
Kuwait City|कुवैत सिटी|29.367|47.974|Asia/Kuwait
Manama|मनामा|26.228|50.586|Asia/Bahrain
Singapore|सिंगापुर|1.290|103.850|Asia/Singapore
Kuala Lumpur|कुआलालंपुर|3.141|101.687|Asia/Kuala_Lumpur
Bangkok|बैंकॉक|13.754|100.501|Asia/Bangkok
Hong Kong|हांगकांग|22.278|114.175|Asia/Hong_Kong
Colombo|कोलंबो|6.935|79.849|Asia/Colombo
Dhaka|ढाका|23.710|90.407|Asia/Dhaka
Thimphu|थिंफू|27.466|89.642|Asia/Thimphu
London|लंदन|51.509|-0.126|Europe/London
Birmingham|बर्मिंघम|52.481|-1.900|Europe/London
Leicester|लेस्टर|52.639|-1.132|Europe/London
Berlin|बर्लिन|52.524|13.411|Europe/Berlin
New York|न्यूयॉर्क|40.714|-74.006|America/New_York
Edison|एडिसन|40.519|-74.412|America/New_York
Chicago|शिकागो|41.850|-87.650|America/Chicago
Houston|ह्यूस्टन|29.763|-95.363|America/Chicago
Dallas|डलास|32.783|-96.807|America/Chicago
San Francisco|सैन फ़्रांसिस्को|37.775|-122.419|America/Los_Angeles
San Jose|सैन होज़े|37.339|-121.895|America/Los_Angeles
Seattle|सिएटल|47.606|-122.332|America/Los_Angeles
Atlanta|अटलांटा|33.749|-84.388|America/New_York
Toronto|टोरंटो|43.653|-79.384|America/Toronto
Brampton|ब्रैम्पटन|43.683|-79.766|America/Toronto
Vancouver|वैंकूवर|49.250|-123.119|America/Vancouver
Sydney|सिडनी|-33.868|151.207|Australia/Sydney
Melbourne|मेलबर्न|-37.814|144.963|Australia/Melbourne
Auckland|ऑकलैंड|-36.849|174.763|Pacific/Auckland
Johannesburg|जोहानिसबर्ग|-26.202|28.044|Africa/Johannesburg
Durban|डरबन|-29.858|31.029|Africa/Johannesburg
Nairobi|नैरोबी|-1.283|36.817|Africa/Nairobi
Port Louis|पोर्ट लुई|-20.162|57.499|Indian/Mauritius
Suva|सुवा|-18.137|178.425|Pacific/Fiji`],
];
export const TOWNS: Town[] = RAW.flatMap(([state, stateHi, list]) =>
  list.split('\n').map((l) => {
    const [en, hi, lat, lon, tz] = l.split('|');
    return { en, hi, state, stateHi, lat: Number(lat), lon: Number(lon), tz: tz ?? 'Asia/Kolkata' };
  }),
);
