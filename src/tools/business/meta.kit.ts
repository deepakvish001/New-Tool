import { defineTools } from '../define';

export default defineTools('business', [
  {
    slug: 'shop-kit',
    name: 'Shop Kit',
    module: 'kit-shop',
    icon: 'store',
    isNew: true,
    featured: true,
    popular: true,
    also: ['india'],
    title: 'Shop Kit: Free Billing, Udhaar Khata and Price Tags for Small Shops',
    description: 'Run a small shop from one page: GST bills with UPI QR, udhaar khata, price list, price tags, counter card and daily sales.',
    keywords: [
      'billing software', 'free billing app', 'dukan', 'dukaan', 'kirana', 'kirana store billing', 'bill banane wala', 'bill kaise banaye', 'udhaar khata', 'udhar khata', 'bahi khata', 'hisab kitab', 'dukan ka hisab',
      'thermal printer bill', '58mm receipt', '80mm receipt', 'pos', 'gst bill', 'cash memo', 'upi qr bill', 'price tag maker', 'rate list', 'barcode label', 'counter card', 'credit book', 'ledger', 'daily sales report', 'aaj ki bikri',
    ],
    steps: [
      'Fill in your shop name, UPI ID and GSTIN once, or open the sample shop to look around.',
      'Add the items you sell, one by one or from a CSV price list.',
      'Make a bill: tap items, choose Cash, UPI, Card or Udhaar, then print on a 58 mm or 80 mm roll or A4, or send it on WhatsApp.',
      'Open Today for sales, GST and payment totals, and Udhaar to see who owes you.',
      'Save a backup from Files every week. It holds everything in one file.',
    ],
    about:
      'Shop Kit is made for kirana, stationery, clothing, repair and other small shops that want quick bills without an account or a monthly fee. It gives each bill the next number, works out CGST and SGST, shows a UPI QR for the exact amount and puts udhaar straight on the customer’s khata. The same price list makes shelf price tags with barcodes and a UPI card for the counter. All records stay in your browser, so nobody else can see your sales, and you are the one who keeps the backup.',
    faq: [
      { q: 'Where is my shop data kept?', a: 'Only in this browser on this device. Nothing is uploaded and there is no account. Clearing browser data deletes it, so save a backup file from the Files step every week. The same file moves your shop to a new phone or computer.' },
      { q: 'Can I charge GST if I do not have a GSTIN?', a: 'No, and the kit does not let you by mistake. GST is added only when you choose Regular and enter a GSTIN with a correct format and check digit. Unregistered shops get a plain bill and composition shops get a bill of supply.' },
      { q: 'How are GST and discounts worked out?', a: 'All sums are done in whole paise. The discount comes off the price the customer pays and GST is worked out on what is left. CGST and SGST are equal halves, rounded to the paisa, and the final total can be rounded to a whole rupee with the round off shown on the bill.' },
      { q: 'Does it work with my thermal printer?', a: 'Yes, if the printer is installed on your computer or phone and appears in the print window. Choose 58 mm or 80 mm, then set margins to None and scale to 100%. The page is made exactly as long as the bill.' },
      { q: 'Does it know when a customer has paid by UPI?', a: 'No. The QR sends the money straight to your UPI ID and the page cannot see your bank. Check your UPI app or soundbox before you save the bill.' },
      { q: 'Can I delete a bill?', a: 'You can cancel it. A cancelled bill keeps its number, because GST bill numbers must run without gaps, but its amounts and udhaar no longer count. If you made a mistake, open the bill and choose Cancel it and bill again: the same items open on a new bill.' },
      { q: 'How do I bill a customer in another state?', a: 'Shop Kit is for sales over the counter and always splits GST into CGST and SGST. For a sale to another state, use the GST Invoice Generator, which charges IGST.' },
    ],
  },
]);
