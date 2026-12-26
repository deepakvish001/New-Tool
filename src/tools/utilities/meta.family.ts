import { defineTools } from '../define';

export default defineTools('utilities', [
  {
    slug: 'group-expense-splitter',
    name: 'Group Expense Splitter',
    title: 'Trip Expense Splitter: Who Owes Whom in a Group',
    description: 'Write down who paid for what on a trip or in a shared flat, see who owes whom, and settle with the fewest payments by UPI.',
    icon: 'hand-coins',
    also: ['india'],
    isNew: true,
    keywords: [
      'trip expense splitter', 'group expense', 'split expenses', 'who owes whom', 'splitwise alternative', 'split money with friends', 'roommate expenses', 'flatmate expenses', 'trip ka hisab', 'dosto ka hisab', 'kharcha baantna', 'kharche ka batwara', 'hostel kharcha', 'share bill friends', 'settle up', 'trip budget friends', 'goa trip expense', 'upi split',
      'ट्रिप का हिसाब', 'खर्च बाँटना', 'दोस्तों का हिसाब', 'किसको कितना देना है', 'फ़्लैट का खर्च',
    ],
    steps: [
      'Start a group with the names of the people.',
      'Add each expense: what it was, the amount, who paid and for whom. Split it equally, by shares, by exact amounts or by percent.',
      'Look under Settle up to see who pays whom. Show the UPI QR, or send a reminder on WhatsApp.',
      'Tap Paid when the money has come. Send the whole account as text or an Excel file.',
    ],
    about:
      'Each expense is split in whole paise, so 100 rupees between three people becomes 33.34, 33.33 and 33.33 and nothing gets lost. The balance of a person is what they paid minus their share, and all balances of a group always add up to zero. From these the tool finds the smallest number of payments that makes everybody even; for groups with up to 16 open balances this is the true minimum, above that it is a short plan. Several people can pay one bill together, and a payment back is an entry of its own. Everything stays in this browser: there is no login and no shared online account. A friend can get the group as a file, add expenses on their own phone and send it back, and both copies are put together entry by entry.',
    faq: [
      { q: 'How do I split trip expenses when some people did not join?', a: 'Take the tick away from the people who did not join under For whom. For a couple or a child use shares: 2 shares for the couple, 0.5 for a child.' },
      { q: 'Can all friends add expenses on their own phones?', a: 'Not live, because there is no server. Save the group file and send it on WhatsApp. Your friend opens it here, adds expenses and sends the file back. When you open it, new and changed entries are taken over and nothing is counted twice.' },
      { q: 'Why does the tool say that I should pay someone who never paid for me?', a: 'Because it saves payments. If you owe Amit 300 and Amit owes Riya 300, one payment from you to Riya settles both. The final amounts are the same for everybody.' },
      { q: 'Does the tool send or check UPI payments?', a: 'No. It only makes the QR and the link with the UPI ID and the amount. The payment happens in your UPI app, and you tap Paid yourself when the money has come.' },
      { q: 'What happens if I clear the browser data or change my phone?', a: 'Then the groups are gone, unless you saved a backup file. Save one after a trip, or send yourself the group file.' },
    ],
  },
]);
