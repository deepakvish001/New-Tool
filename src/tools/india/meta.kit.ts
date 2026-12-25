import { defineTools } from '../define';

export default defineTools('india', [
  {
    slug: 'exam-form-kit',
    name: 'Exam Form Kit',
    title: 'Exam Form Kit – Photo, Signature and Documents in KB, Free',
    description: 'Get every file for an exam form ready in one place: photo, signature, thumb impression and certificates at the right size and KB.',
    icon: 'folder-check',
    module: 'kit-exam-form',
    accepts: ['image', 'pdf'],
    also: ['documents', 'education'],
    isNew: true,
    featured: true,
    popular: true,
    keywords: [
      'exam form', 'online form', 'photo signature resize', 'sarkari form', 'form bharna', 'form kaise bhare', 'photo aur sign ka size', 'photo kb kam kare',
      'sign 20 kb', 'marksheet pdf', 'admit form', 'government job form', 'sarkari naukri', 'ssc', 'upsc', 'ibps', 'sbi', 'railway', 'neet', 'jee', 'cuet',
      'gate', 'ctet', 'ugc net', 'left thumb impression', 'declaration', 'zip', 'document size kam karna', 'angutha', 'pariksha form',
    ],
    steps: [
      'Pick your exam, or enter the limits from your notification.',
      'Add your photo and signature, plus a thumb impression or declaration if the form needs them. Drag the crop box if the automatic crop is off.',
      'Add marksheets, ID and certificates as photos or PDFs and set the KB limit for each.',
      'Look at the pass or fail result for every file, then download them all in one ZIP.',
    ],
    about:
      'Filling a recruitment or entrance form usually means visiting one site to crop a photo, another to shrink a signature and a third to squeeze a marksheet into a PDF. This kit does the whole job on one page. It starts from the limits of 12 common exams, tells you which of them were confirmed against an official document, and lets you change any value. Name and date strips, white backgrounds, clean paper and your age on the cut-off date are included.',
    faq: [
      { q: 'Which exams have ready limits?', a: 'SSC, IBPS, SBI, Railway RRB, UPSC Civil Services, NDA, NEET UG, JEE Main, GATE, CUET UG, UGC NET and CTET. For any other exam, choose Another exam and copy the limits from its notification.' },
      { q: 'Can I trust the limits shown here?', a: 'Each exam shows whether its limits were confirmed, partly confirmed or not confirmed against an official document. Rules change between cycles, so always compare them with the official notification before you upload.' },
      { q: 'Are my photo, ID or marksheets uploaded or saved?', a: 'No. Files are processed on your device and stay in memory only until you close the page. Your exam choice, limits, name and dates are remembered in this browser, and Start over clears them.' },
      { q: 'Can I drop all my files at once?', a: 'Yes. Files with clear names such as sign.jpg or marksheet.pdf go to the right place by themselves. For the rest, the kit shows a guess and you confirm what each file is.' },
      { q: 'My PDF is already small. Will the kit change it?', a: 'No. A complete PDF that is already under your limit is kept exactly as it is. Larger ones are rebuilt as page images, so their text can no longer be selected.' },
    ],
  },
]);
