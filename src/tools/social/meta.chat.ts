import { defineTools } from '../define';

export default defineTools('social', [
  {
    slug: 'whatsapp-chat-to-pdf',
    name: 'WhatsApp Chat to PDF',
    title: 'WhatsApp Chat to PDF, with Photos, Hindi and Emoji',
    description: 'Open an exported WhatsApp chat as readable bubbles and save it as a PDF, with photos, Hindi and emoji. Nothing is uploaded.',
    icon: 'messages-square',
    accepts: ['zip', 'text'],
    also: ['pdf'],
    isNew: true,
    keywords: [
      'whatsapp chat export', 'whatsapp to pdf', 'print whatsapp chat', 'whatsapp chat viewer', 'read exported chat', 'whatsapp zip open', '_chat.txt', 'whatsapp chat to excel', 'whatsapp message count', 'chat proof for court', 'whatsapp backup pdf',
      'whatsapp chat ki pdf kaise banaye', 'whatsapp chat print kaise kare', 'whatsapp chat save karna', 'chat ka proof pdf',
      'व्हाट्सएप चैट पीडीएफ', 'व्हाट्सऐप चैट प्रिंट', 'चैट की पीडीएफ',
    ],
    steps: [
      'In WhatsApp open the chat, then the menu, "More" and "Export chat". On an iPhone tap the name of the chat and "Export chat". Choose with or without media.',
      'Save the .zip or .txt file on your device and drop it here.',
      'Say which one you are, and choose the dates, the people and whether photos are shown.',
      'Press "Make the PDF", or save the messages as text or as a table.',
    ],
    about:
      'WhatsApp exports a chat as a plain text file that is hard to read. This tool shows it as chat bubbles again and makes a PDF of it, with dates, names, photos, Hindi and emoji. It reads exports from Android and iPhone in the usual date and time styles. The chat is private, so it is opened only on your device and never uploaded. It can not read a chat backup, a deleted message or a chat that you have not exported. Videos, voice messages and documents appear by name only.',
    faq: [
      { q: 'Is my chat uploaded or read by anyone?', a: 'No. The file is opened in your browser and stays on your device. There is no account and no copy on a server. When you close the page, it is gone from the page too.' },
      { q: 'Why are the photos missing?', a: 'They are only in the export when you choose "Include media" in WhatsApp. Then you get a .zip file. WhatsApp itself limits how many messages and photos one export holds, so a very long chat may begin later than you expect.' },
      { q: 'Can I search and copy text in the PDF?', a: 'Yes, in most PDF readers. The letters are drawn as shapes, so that Hindi and emoji look right on every device, and the words lie invisibly on top. You can not edit the text in the PDF. For that, save the .txt or the table.' },
      { q: 'Is this PDF valid as proof?', a: 'It is a readable copy, not a certified one. A PDF or a text export can be changed, so an office or a court may ask for the phone itself or a certificate. Keep the original export and the phone.' },
    ],
  },
]);
