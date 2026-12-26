import { defineTools } from '../define';

export default defineTools('security', [
  {
    slug: 'suspicious-link-checker',
    name: 'Suspicious Link Checker',
    title: 'Check a suspicious link, SMS or WhatsApp message',
    description: 'Paste a link, SMS, WhatsApp message or email and see its warning signs, with reasons. The link is not opened and not sent anywhere.',
    icon: 'shield-question-mark',
    accepts: ['image'],
    also: ['india', 'utilities'],
    isNew: true,
    keywords: [
      'check link safe or not', 'fake link checker', 'phishing link', 'scam message check', 'fraud sms', 'is this link safe', 'url checker', 'fake website check', 'spam link', 'qr code check', '1930', 'cyber fraud',
      'link asli hai ya nakli', 'fake link kaise pata kare', 'fraud message check', 'farzi link', 'kyc message fraud', 'लिंक असली है या नकली', 'फर्जी लिंक', 'फ्रॉड मैसेज', 'ठगी',
    ],
    steps: [
      'Copy the link or the whole message without tapping it. A photo of a QR code works too.',
      'Paste it. The real domain is marked, and each warning sign is listed with its reason.',
      'Read "what to do" next to the signs. Check with the bank, shop or office through its own app or the number on your card.',
    ],
    about:
      'The checker reads only the text you paste. It does not open the link, look it up or ask a blacklist, so it also works offline and tells nobody what you received. It picks out the real domain, which is the part just before the first single slash, and knows Indian endings such as .co.in, .gov.in and .bank.in. It then looks for names of about 50 banks, shops and offices in the wrong place, look-alike letters, IP addresses, short links, APK files, hidden redirects and UPI payment links. The words are compared with about 20 tricks common in India, in English, Hindi and Hinglish. It can not know whether a page is new, hacked or already reported, so it never says that a link is safe.',
    faq: [
      { q: 'How can I check if a link is safe without opening it?', a: 'Look at the part just before the first single slash: that is the real owner. In sbi.co.in.example.com/login it is example.com, not SBI. This tool marks that part and lists other signs, but no tool can promise that a link is safe.' },
      { q: 'Which number do I call after an online fraud in India?', a: 'Call 1930, the national cyber fraud helpline, as soon as you can. Then call your bank and write a complaint on cybercrime.gov.in. The sooner you call, the better the chance that the money can still be held.' },
      { q: 'How do I know the real website of my bank?', a: 'Since the end of October 2025 the RBI wants Indian banks to use addresses that end in .bank.in, and only regulated banks can get that ending. The address is also on your card, passbook and statement. Type it yourself, or use the app.' },
      { q: 'Can someone take my money when I scan a QR code?', a: 'Scanning alone does not move money, but entering your UPI PIN does. You never need a PIN or a scan to receive money. If a "refund" asks for one, it is a fraud.' },
      { q: 'It found no warning signs. Can I open the link?', a: 'Only if you also expected it and know the sender. The tool sees the text, not the page. A hacked real site or a fresh false one can show no sign at all. When money or passwords are involved, go to the site yourself instead of using the link.' },
    ],
  },
]);
