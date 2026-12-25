import { defineTools } from '../define';

export default defineTools('media', [
  {
    slug: 'video-status-splitter', downloads: true,
    name: 'Status Video Splitter',
    title: 'Split a Video for WhatsApp Status, 30, 60, 90 s',
    description: 'Cut a long video into parts of 30, 60 or 90 seconds for a WhatsApp status or a story, in order and ready to share.',
    icon: 'scissors-line-dashed',
    accepts: ['video'],
    also: ['social'],
    isNew: true,
    keywords: [
      'whatsapp status video cutter', 'status splitter', 'split video for status', '30 second video cutter', '30 sec video split', 'video splitter', 'cut video into parts', 'instagram story splitter', 'long video on status', 'reels parts',
      'status ke liye video cut', 'lambi video status par kaise lagaye', 'video ko 30 second me kaise kaate', 'video ke tukde karna', 'status video kaatna',
      'स्टेटस के लिए वीडियो काटना', 'वीडियो के टुकड़े', 'लंबी वीडियो स्टेटस',
    ],
    steps: [
      'Drop a long video, or choose it from your phone.',
      'Choose 30, 60 or 90 seconds, or your own length.',
      'Take "Fast" for the full quality in seconds, or "Exact" when every part must have the same length.',
      'Press "Split the video". Play the parts, then share or download them in order.',
    ],
    about:
      'A status or a story takes only a short video. This tool cuts a long one into parts that follow each other without a gap, and numbers the files so that you can post them in order. Fast cutting keeps the picture as it is and cuts where the video allows it, so parts can be a little shorter than the limit. Exact cutting makes the picture anew, takes much longer and hits the second. Everything happens on your device. A film of an hour works in the fast way, but the exact way is slow on a phone and very large files can be too much for it.',
    faq: [
      { q: 'How long can a WhatsApp status be?', a: 'For years it was 30 seconds, and newer versions of WhatsApp allow longer ones, up to 60 or 90 seconds. It depends on your version. Post one part first. If the end is cut off, choose 30 seconds.' },
      { q: 'What is the difference between Fast and Exact?', a: 'A video stores the whole picture only every few seconds. Fast cuts only at those places, so nothing has to be encoded again and the quality stays the same, but parts are not all equally long. Exact can cut at any moment, because it encodes the picture again.' },
      { q: 'Is anything missing or shown twice between the parts?', a: 'No. Each part begins where the one before it ends. At the seams the sound can have a tiny gap of a few hundredths of a second when you play the parts one after the other.' },
      { q: 'Is my video uploaded?', a: 'No. It is cut in your browser. Only the cutting engine, about 31 MB, is downloaded the first time.' },
    ],
  },
]);
