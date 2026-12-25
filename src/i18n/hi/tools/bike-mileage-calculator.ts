import type { ToolText } from '../../types';

export default {
  name: 'बाइक माइलेज कैलकुलेटर',
  description: 'टंकी फ़ुल कराने वाले तरीके से बाइक का असली माइलेज km प्रति लीटर में निकालें और हर km का खर्च जानें।',
  steps: [
    'टंकी फ़ुल कराएँ और उस समय की मीटर रीडिंग लिख लें।',
    'बाइक चलाने के बाद फिर से टंकी फ़ुल कराएँ। दूसरी बार की रीडिंग और कितना पेट्रोल पड़ा, यह भरें।',
    'पेट्रोल का रेट, टंकी का साइज़ और महीने में कितना चलाते हैं, यह भी भर दें।',
    'माइलेज, हर km का खर्च और महीने का पेट्रोल खर्च दिख जाएगा।',
  ],
  about:
    'टंकी फ़ुल कराएँ, मीटर की रीडिंग लिखें, बाइक चलाएँ और फिर से टंकी फ़ुल करा लें। जितने km चले, उसे दूसरी बार पड़े पेट्रोल से भाग दें, यही आपका असली माइलेज है। यह टूल हर km का खर्च, फ़ुल टंकी में कितना चलेगी और महीने का खर्च भी बता देता है। कार के लिए भी यही तरीका काम करता है।',
  faq: [
    {
      q: 'मेरा माइलेज कंपनी के बताए माइलेज से कम क्यों आता है?',
      a: 'कंपनी का आँकड़ा एक जैसी रफ़्तार वाले टेस्ट से आता है। शहर का ट्रैफ़िक, टायर में कम हवा, गंदा एयर फ़िल्टर और एकदम से तेज़ एक्सीलेटर देना, इन सबसे माइलेज घटता है, अक्सर 15 से 30% तक।',
    },
    {
      q: 'क्या मेरी रीडिंग या खर्च की जानकारी कहीं भेजी जाती है?',
      a: 'नहीं। आप जो भी भरते हैं, वह आपके डिवाइस पर ही रहता है और हिसाब भी वहीं होता है।',
    },
  ],
  keywords: [
    'बाइक माइलेज कैलकुलेटर',
    'माइलेज कैसे निकालें',
    'गाड़ी का एवरेज कैसे निकालें',
    'पेट्रोल का खर्च',
    'कार का माइलेज',
    'bike ka average kaise nikale',
    'mileage kaise nikale',
    'gadi ka average',
    'petrol kharcha calculator',
    '1 litre me kitna km',
    'scooty mileage calculator',
  ],
  ui: {
    'Odometer at the first full tank (km)': 'पहली बार टंकी फ़ुल कराते समय मीटर (km)',
    'Odometer at the next full tank (km)': 'दूसरी बार टंकी फ़ुल कराते समय मीटर (km)',
    'Fuel filled the second time (litres)': 'दूसरी बार कितना पेट्रोल पड़ा (लीटर)',
    'Fuel price per litre': 'एक लीटर पेट्रोल का रेट',
    'Tank size (litres)': 'टंकी का साइज़ (लीटर)',
    'Distance per month (km)': 'महीने में कितना चलाते हैं (km)',
    'Company claimed mileage (km/l, optional)': 'कंपनी का बताया माइलेज (km/l, चाहें तो भरें)',
    Mileage: 'माइलेज',
    '# km/l': '# km/l',
    '# km on # L': '# km, # लीटर में',
    'Fuel cost per km': 'हर km का पेट्रोल खर्च',
    'Full tank range': 'फ़ुल टंकी में कितना चलेगी',
    '# km': '# km',
    '# L': '# L',
    'Monthly fuel cost': 'महीने का पेट्रोल खर्च',
    'Other units': 'दूसरी यूनिट में',
    '# L/# km': '# L/# km',
    '# US mpg': '# US mpg',
    'Compared with claimed': 'कंपनी के माइलेज के मुकाबले',
    'normal for real roads': 'सड़क पर इतना माइलेज आम बात है',
    'low: check tyre pressure, chain and air filter': 'कम है: टायर की हवा, चेन और एयर फ़िल्टर जाँचें',
    'Tank-to-tank method: fill the tank completely, ride, then fill it completely again. The litres of the second fill are what you used.':
      'फ़ुल टंकी वाला तरीका: टंकी पूरी भरवाएँ, बाइक चलाएँ और फिर से पूरी भरवाएँ। दूसरी बार जितने लीटर पड़े, उतना ही पेट्रोल आपने खर्च किया।',
    'The second odometer reading must be higher than the first.': 'मीटर की दूसरी रीडिंग पहली से ज़्यादा होनी चाहिए।',
    'Enter how many litres you filled.': 'कितने लीटर पेट्रोल भरवाया, यह लिखें।',
  },
} satisfies ToolText;
