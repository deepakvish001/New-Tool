import { defineTools } from '../define';

export default defineTools('utilities', [
  {
    slug: 'online-ruler',
    name: 'Online Ruler (Real Size)',
    title: 'Online Ruler in cm, mm and Inches (Real Size)',
    description: 'Measure small things on your screen with a real-size ruler in cm, mm and inches. Set it once with an ATM card or coin. With a protractor.',
    icon: 'ruler',
    also: ['design'],
    isNew: true,
    keywords: [
      'online ruler', 'ruler online cm', 'screen ruler', 'mobile scale', 'scale in cm', 'actual size ruler', 'mm ruler', 'inch scale', 'ruler inches', 'virtual ruler', 'phone se naapna', 'mobile me scale', 'inch tape online', 'measure on screen', 'online scale', 'protractor', 'online protractor', 'angle measure', 'chanda', 'kon napna',
      'स्केल', 'ऑनलाइन स्केल', 'मोबाइल में स्केल', 'पटरी', 'सेंटीमीटर स्केल', 'इंच स्केल', 'चाँदा', 'कोण नापना',
    ],
    steps: [
      'Lay an ATM card or a coin on the screen and move the slider until the picture has the same size.',
      'Tap "The size is right". It is saved for this screen.',
      'Lay the thing you want to measure on the ruler.',
      'Move the lines A and B to its two ends and read the distance in mm, cm and inches.',
    ],
    about:
      'A web page is not told how large a screen really is, so every online ruler has to be set once. ATM, PAN and driving licence cards all have the same size, 85.6 by 54 mm, which makes them a good measure. Coins work too: since the series of 2019 the 1, 2, 5, 10 and 20 rupee coins are 20, 23, 25, 27 and 27 mm wide. If the card is matched wrongly by 1 mm, the ruler is off by 1.2 mm on every 10 cm, with a 27 mm coin by 3.7 mm. The ruler is only as long as your screen, about 6 to 14 cm on a phone. It is made for screws, beads, labels and school work, not for work where a tenth of a millimetre counts.',
    faq: [
      { q: 'Is an online ruler accurate?', a: 'Yes, to about 1 mm on 10 cm, but only after you have set it with a card or coin. Without that it is an estimate that can be wrong by 20% or more, because the browser does not know the size of your screen.' },
      { q: 'How long is an ATM card in cm?', a: '8.56 cm long and 5.4 cm high. Debit cards, credit cards, PAN cards, plastic Aadhaar cards and driving licences share this size, which is laid down in the standard ISO/IEC 7810.' },
      { q: 'Which coin is 2.7 cm wide?', a: 'The 10 rupee and the 20 rupee coin are both 27 mm wide. The 5 rupee coin of 2019 or later is 25 mm, 2 rupees 23 mm and 1 rupee 20 mm. Older 1 and 2 rupee coins have other sizes, so do not use them for this.' },
      { q: 'Does the ruler stay right when I zoom the page?', a: 'It follows the zoom of a computer browser. On a phone, do not zoom with two fingers while you measure. Set the size again if you move the window to another monitor.' },
      { q: 'How do I measure an angle?', a: 'Open the tab "Protractor", lay the corner on the middle of the circle and move the two arms along its sides. The angle is shown to half a degree and needs no setting.' },
    ],
  },
  {
    slug: 'online-compass',
    name: 'Online Compass (Disha)',
    title: 'Online Compass: Find North on Your Phone',
    description: 'See north, south, east and west on your phone with degrees and names in English and Hindi. Hold the reading or mark a direction. No app needed.',
    icon: 'compass',
    also: ['india'],
    isNew: true,
    requires: 'a phone with a magnet sensor',
    keywords: [
      'compass', 'online compass', 'compass for mobile', 'direction finder', 'disha', 'disha dekhna', 'disha suchak', 'disha yantra', 'north direction', 'uttar disha', 'east direction', 'purab disha', 'vastu compass', 'vastu direction', 'house facing direction', 'ghar ki disha', 'mukh disha', 'true north', 'magnetic declination', 'ishan kon', 'agneya',
      'कंपास', 'कम्पास', 'दिशा', 'दिशा सूचक', 'दिशा देखने वाला', 'उत्तर दिशा', 'पूर्व दिशा', 'वास्तु दिशा', 'घर की दिशा', 'ईशान कोण',
    ],
    steps: [
      'Open the page on your phone. On an iPhone tap "Start the compass" and allow it.',
      'Hold the phone flat like a plate, away from iron and magnets.',
      'Read the direction of the upper edge in degrees and by name.',
      'Tap "Hold" to keep the reading, or mark a direction to find it again.',
    ],
    about:
      'The page reads the magnet sensor of the phone together with the tilt sensor, so the direction stays right when the phone is not quite flat. Held upright, it shows where the camera on the back looks. The sensor finds magnetic north. True north, as on a map, differs by the declination: in India from about 2.8 degrees east in Srinagar to 1.7 degrees west in Thiruvananthapuram, and nearly zero in Mumbai and Nagpur. You can choose your city or type the value. A phone compass is usually right to about 5 degrees outside; iron beams, cars and magnets can turn it much further. It needs no internet connection once the page is open, and your position is never asked for.',
    faq: [
      { q: 'Why does the compass not work on my phone?', a: 'Many low-priced phones have no magnet sensor, and then no compass app can work. Other reasons: the page is open inside WhatsApp or Instagram, which can block the sensor, or motion sensors are switched off in the settings of the browser.' },
      { q: 'How do I find the direction my house faces?', a: 'Stand inside at the main door and look out. The direction in front of you is the facing of the house. Hold the phone flat with the upper edge pointing out, and step a metre away from an iron door or grille.' },
      { q: 'How do I correct a wrong compass?', a: 'Move the phone in the shape of a figure 8 a few times, away from metal. Take off a cover with a magnet. If the needle still jumps, try outside, because steel in walls and floors turns it.' },
      { q: 'What is the difference between magnetic north and true north?', a: 'True north is the direction to the North Pole, as on a map. Magnetic north is where the needle points. In most of India the two are less than 3 degrees apart, which is less than the usual error of a phone.' },
      { q: 'Which direction is Ishan or Agneya?', a: 'Ishan is north-east, Agneya is south-east, Nairutya is south-west and Vayavya is north-west. The table on this page lists all eight with their degrees. The page only shows directions and gives no Vastu advice.' },
    ],
  },
  {
    slug: 'bubble-level',
    name: 'Bubble Level (Spirit Level)',
    title: 'Bubble Level Online: Spirit Level for Your Phone',
    description: 'Check if a shelf, table, floor or tile is level with your phone. Shows degrees, percent and mm per metre, and works out the fall for a drain.',
    icon: 'circle-dot',
    also: ['india'],
    isNew: true,
    requires: 'a phone with a tilt sensor',
    keywords: [
      'bubble level', 'spirit level', 'spirit level online', 'level app', 'water level tool', 'leveling tool', 'inclinometer', 'tilt meter', 'angle meter', 'slope measure', 'mistri level', 'level check karna', 'dhalan', 'dhal napna', 'drain slope', 'pipe slope 1 in 40', 'ramp slope calculator', 'ramp 1:12', 'bathroom slope', 'floor level',
      'लेवल', 'स्पिरिट लेवल', 'पानी का लेवल', 'लेवल चेक करना', 'ढलान', 'ढाल नापना', 'रैंप की ढलान', 'नाली की ढलान', 'पाइप की ढलान',
    ],
    steps: [
      'Open the page on your phone. On an iPhone tap "Start the level" and allow it.',
      'Set the phone to zero once: tap step 1, turn it by half a turn on the same spot, tap step 2.',
      'Lay the phone on the surface, or stand it on an edge for a shelf or a picture.',
      'Raise the lower side until the ground turns green.',
    ],
    about:
      'Gravity pulls straight down, and the tilt sensor of the phone measures the angle to it. Lying flat you see a round bubble, on an edge a tube, and the page changes between them by itself. The angle is shown in degrees, as a slope in percent (100 times the tangent), in mm on 1 metre and as a ratio. One degree is 1.75% or 17.5 mm on a metre. Phones are often off by 1 or 2 degrees as they come, which the half turn takes away; after that 0.2 to 0.3 degrees are possible. For tiles, a door frame or a machine use a real spirit level or a water tube, because 0.2 degrees are still 3.5 mm on a metre. The second tab works out how many centimetres a drain, floor or ramp has to fall over your length.',
    faq: [
      { q: 'How accurate is a phone as a spirit level?', a: 'About 0.2 to 0.3 degrees after it is set to zero, which is 3 to 5 mm on a metre. That is enough for a shelf, a fridge or a washing machine. A good mason\'s level is about 0.5 to 1 mm on a metre.' },
      { q: 'How do I set the level to zero without a level table?', a: 'Use the half turn. Lay the phone down, tap step 1, turn it by half a turn on the same spot and tap step 2. The tilt of the table cancels out and only the error of the phone is left, which is then taken off.' },
      { q: 'How much slope does a 4 inch drain pipe need?', a: '1 in 40 is a common choice, that is 2.5 cm on every metre. Many tables also allow about 1 in 60, or 1.7 cm on a metre. Too flat leaves dirt behind. Ask your plumber or look at the rules of your town.' },
      { q: 'How long must a wheelchair ramp be for a step of 1 foot?', a: '12 feet with a slope of 1 in 12, which is about 8.3% or 4.8 degrees. That is the steepest slope usually allowed for wheelchairs; 1 in 20 is easier and needs 20 feet.' },
      { q: 'Why does the bubble not move?', a: 'The page gets no reading from the sensor. On an iPhone tap Start and then Allow. In Chrome check under Settings, Site settings, Motion sensors. Computers have no tilt sensor, so open the page on a phone.' },
    ],
  },
]);
