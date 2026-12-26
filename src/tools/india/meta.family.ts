import { defineTools } from '../define';

export default defineTools('india', [
  {
    slug: 'choghadiya',
    name: 'Choghadiya Today',
    title: 'Choghadiya Today: Day, Night, Rahu Kaal and Hora',
    description: 'See today\'s day and night choghadiya for your town with a countdown for the present one, and rahu kaal, abhijit muhurat and hora.',
    icon: 'sun-moon',
    also: ['utilities'],
    isNew: true,
    keywords: [
      'choghadiya', 'aaj ka choghadiya', 'choghadiya today', 'chogadia', 'chaughadia', 'chaughariya', 'din ka choghadiya', 'raat ka choghadiya', 'rahu kaal today', 'aaj ka rahu kaal', 'rahukalam', 'yamagandam', 'gulika kalam', 'abhijit muhurat today', 'shubh muhurat today', 'aaj ka shubh muhurat', 'hora today', 'panchang today',
      'चौघड़िया', 'आज का चौघड़िया', 'रात का चौघड़िया', 'राहु काल', 'आज का राहु काल', 'अभिजित मुहूर्त', 'शुभ मुहूर्त', 'होरा',
    ],
    steps: [
      'Type your town and choose it, or tap Use my place.',
      'The present choghadiya is on top with the time that is left. The full lists for day and night are below.',
      'Change the date to look at another day.',
      'Send the list on WhatsApp, or save it as a picture.',
    ],
    about:
      'The time from sunrise to sunset is cut into 8 equal parts, and so is the time from sunset to the next sunrise. Each part has one of seven names: Amrit, Shubh, Labh, Char, Udveg, Kaal and Rog, and the weekday decides with which name the day and the night begin. Rahu kaal, yamaganda and gulika kaal are each one eighth of the day, and abhijit muhurat is the 8th of 15 equal parts around the middle of the day. Hora divides day and night into 12 parts each, named after the seven planets. Because all of this hangs on sunrise and sunset, the times differ from town to town and from day to day, so a table made for Delhi can be wrong in Mumbai by half an hour or more. The sunrise is worked out on your device with the solar equations of NOAA, for 300 Indian towns, 39 cities abroad or any coordinates.',
    faq: [
      { q: 'Which choghadiya is good?', a: 'By tradition Amrit, Shubh and Labh are counted as good, Char as medium and used for travel, and Udveg, Kaal and Rog are avoided for a new start. This is a matter of belief. The tool works out the times and makes no promise about results.' },
      { q: 'Why does the choghadiya time differ between two calendars?', a: 'Mostly because they are made for different towns. Printed tables often assume sunrise at 6 am, which is right only on a few days of the year. Between two correct calendars for the same town a difference of a minute or two comes from rounding or from the point used for a large city.' },
      { q: 'When does the choghadiya of a day begin?', a: 'At sunrise, not at midnight. The night choghadiya of Monday runs from sunset on Monday to sunrise on Tuesday, so at 2 am on Tuesday the list of Monday night still counts. The tool shows this by itself.' },
      { q: 'How is rahu kaal worked out?', a: 'The day from sunrise to sunset is divided into 8 parts. Rahu kaal is the 8th part on Sunday, 2nd on Monday, 7th on Tuesday, 5th on Wednesday, 6th on Thursday, 4th on Friday and 3rd on Saturday.' },
      { q: 'Does this tool find a muhurat for a wedding or a new house?', a: 'No. For that a pandit also looks at tithi, nakshatra, yoga and the birth charts. This page only shows the parts of the day, not a full panchang.' },
    ],
  },
  {
    slug: 'sunrise-sunset',
    module: 'choghadiya',
    name: 'Sunrise and Sunset Times',
    title: 'Sunrise and Sunset Time Today for Any Town',
    description: 'Get sunrise, sunset, day length, twilight, golden hour and moon phase for any town and date, with a month table to print or save.',
    icon: 'sunrise',
    also: ['utilities'],
    isNew: true,
    keywords: [
      'sunrise time', 'sunset time', 'sunrise today', 'sunset today', 'suryoday ka samay', 'suryast ka samay', 'suraj kab niklega', 'suraj kab dubega', 'aaj ka suryoday', 'golden hour', 'day length', 'twilight', 'solar noon', 'moon phase today', 'full moon date', 'purnima kab hai', 'amavasya kab hai', 'sunrise calendar',
      'सूर्योदय का समय', 'सूर्यास्त का समय', 'आज का सूर्योदय', 'सूरज कब निकलेगा', 'पूर्णिमा कब है', 'अमावस्या कब है',
    ],
    steps: [
      'Type your town and choose it, tap Use my place, or enter coordinates.',
      'Choose a date. Without a date the page shows today.',
      'Look at twilight, golden hour and the moon, or scroll to the table of the month.',
      'Print the table, or save it as a picture or a CSV file for Excel.',
    ],
    about:
      'Sunrise is the moment when the upper edge of the sun comes up over a level horizon. The air bends its light, so the sun is then still 0.833 degrees below the line. Civil twilight ends 6 degrees below the horizon, nautical at 12 and astronomical at 18 degrees, when the sky is fully dark. Golden hour is counted here from 4 degrees below to 6 degrees above the horizon. India has one clock time but is wide: the sun rises about one and a half to two hours earlier in Arunachal Pradesh than in Dwarka. All sums use the solar equations published by NOAA and run on your device. The page was checked against an astronomy program for 15 towns over a whole year and was never more than 10 seconds off.',
    faq: [
      { q: 'How exact are the times?', a: 'To the minute for a level horizon at sea level. Hills, buildings and your height above the ground change what you really see by some minutes, and the bending of light differs a little with the weather.' },
      { q: 'Why is the day longer than 12 hours on 21 March?', a: 'Because sunrise counts from the upper edge of the sun and the air lifts its picture above the horizon. Both together make the day in India about 7 minutes longer than 12 hours on the day when day and night should be equal.' },
      { q: 'Is my position sent anywhere?', a: 'No. The page asks for your position only when you tap Use my place, and the sums run in your browser. The last place is remembered on this device only.' },
      { q: 'Does the moon part tell me the date of a fast?', a: 'Not always. It shows the day on which the moon is exactly full or new. Fasts and festivals follow the tithi at sunrise or moonrise, so they can be one day before or after. Check a panchang for that.' },
      { q: 'Does it work for towns outside India?', a: 'Yes. Some larger cities abroad are in the list, and for any other place you can enter latitude, longitude and the time zone. Summer time is included.' },
    ],
  },
  {
    slug: 'vaccination-schedule',
    name: 'Baby Vaccination Schedule',
    title: 'Baby Vaccination Chart India With Dates, by Birthday',
    description: 'Enter the birth date and get every vaccine date for your child, from the government list and the IAP extras, with ticks and reminders.',
    icon: 'syringe',
    also: ['health'],
    isNew: true,
    keywords: [
      'vaccination chart', 'baby vaccination schedule', 'vaccination schedule india', 'immunization schedule', 'national immunization schedule', 'iap vaccination schedule', 'baby vaccine list', 'vaccine chart by date of birth', 'tikakaran', 'tikakaran chart', 'bache ka tika', 'bcg opv', 'pentavalent', 'mr vaccine', 'vaccine reminder', 'immunization card', 'hpv vaccine age', '6 weeks vaccine', '9 month vaccine',
      'टीकाकरण', 'टीकाकरण सूची', 'बच्चों के टीके', 'टीकाकरण चार्ट', 'शिशु टीकाकरण',
    ],
    steps: [
      'Enter the name and birth date of your child.',
      'Choose the list: the government list, the government list with IAP extras, or the full IAP list.',
      'Tick what was given and add the date and place.',
      'Save the calendar file so your phone reminds you, or print the card.',
    ],
    about:
      'The government list is the National Immunization Schedule as printed for the Ministry of Health by the Press Information Bureau on 17 March 2026. These vaccines are free at health centres and anganwadi sessions. The second list is the timetable 2025 of the Indian Academy of Pediatrics (IAP), published in Indian Pediatrics in May 2026. It adds influenza, typhoid, hepatitis A, chickenpox, MMR, Tdap and HPV, which mostly private doctors give for a fee. Dates are counted from the birth date in full weeks or calendar months, and when a dose was given late the next one moves by the smallest gap that the ministry names for health workers. This is a list to remember dates, not medical advice: it does not plan a late start, and the doctor or the ANM decides.',
    faq: [
      { q: 'Which vaccines are given at birth in India?', a: 'BCG, the birth dose of polio drops and the birth dose of hepatitis B. Hepatitis B is given within 24 hours and the polio drops within 15 days. BCG can be given up to the age of 1 year.' },
      { q: 'What if my baby missed a vaccine date?', a: 'Go to the health centre or the doctor as soon as you can. The ministry says that a series does not start again: the next dose is given and the rest follow with their gaps. Some vaccines have an age limit, so do not wait.' },
      { q: 'Are the extra IAP vaccines necessary?', a: 'They are not part of the government programme, but the academy of children\'s doctors recommends them. They protect from diseases such as typhoid, chickenpox and hepatitis A, and they cost money. Talk to your doctor about your child.' },
      { q: 'Is the HPV vaccine free?', a: 'Yes, for girls who are 14 at government centres since 28 February 2026, one dose with the consent of a parent. The academy recommends it from 9 years on: one dose for girls below 15 and two doses for boys.' },
      { q: 'Is anything sent to the government or anyone else?', a: 'No. Names, dates and ticks stay in the browser of your phone. The page does not replace the vaccination card or U-WIN, so keep the paper card safe.' },
    ],
  },
]);
