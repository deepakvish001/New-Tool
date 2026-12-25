import { defineTools } from '../define';

export default defineTools('utilities', [
  {
    slug: 'daily-supply-tracker',
    name: 'Doodh Hisab (Daily Supplies)',
    title: 'Doodh Hisab: Milk, Newspaper, Water and Maid Tracker',
    description: 'Keep the monthly account of milk, newspaper, water cans, tiffin, maid and cook. Tap the days that were different and get the bill.',
    icon: 'milk',
    also: ['india'],
    isNew: true,
    keywords: [
      'doodh hisab', 'doodh ka hisab', 'milk calculator monthly', 'milk bill', 'milk diary', 'milkman account', 'dudh wala hisab', 'newspaper bill', 'akhbar ka hisab', 'water can tracker', 'pani ka hisab',
      'tiffin hisab', 'maid salary calculator', 'maid attendance', 'kamwali ki chutti', 'bai ka hisab', 'cook attendance', 'monthly milk register', 'home expense', 'दूध का हिसाब', 'अख़बार का बिल', 'कामवाली की छुट्टी', 'टिफ़िन का हिसाब',
    ],
    steps: [
      'Choose milk, newspaper, water, tiffin, maid, cook or something else, and set the usual quantity and rate once.',
      'Tap a day in the calendar when nothing came. Use Less, More or Open day for other days and for extra items.',
      'Add what you paid, also an advance. What is left moves to the next month.',
      'Send the bill of the month on WhatsApp, or save it as a picture or PDF in English or Hindi.',
    ],
    about:
      'Most days the same half litre or the same newspaper comes, so you only mark the days that were different. The calendar counts the rest. You can change the rate from any date, write down extra items such as paneer, keep advances and payments, and look back at earlier months. For a maid or cook with monthly pay, days off are cut by the day, and you can set how many are free. Everything is saved in this browser on your device and nowhere else, so another phone does not see it. Save a backup file now and then, because clearing the browser data also clears the account.',
    faq: [
      { q: 'Where is my account saved?', a: 'Only in this browser on this device. Nothing is sent anywhere, and there is no login. If you clear the browser data, use a private window or change the phone, it is gone, unless you saved a backup file and open it there.' },
      { q: 'The milk rate went up in the middle of the month. What do I do?', a: 'Open "Change rate, quantity or name", enter the new rate and the date from which it counts. Days before that date keep the old rate, and the bill shows both.' },
      { q: 'How are the days off of a maid counted?', a: 'The monthly pay is divided by the days of that month. Each day off cuts that much, half a day cuts half. Days off that you allow without a cut are taken off first, and weekdays on which she never comes are not days off.' },
      { q: 'Can two people in the house fill the same account?', a: 'No, there is no shared account. One person can send the backup file to the other, who opens it, but then the two copies go on separately.' },
    ],
  },
]);
