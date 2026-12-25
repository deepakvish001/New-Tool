import { defineTools } from '../define';

export default defineTools('documents', [
  {
    slug: 'job-application-kit', module: 'kit-job-application', isNew: true, featured: true, popular: true, also: ['business'],
    name: 'Job Application Kit', icon: 'briefcase-business',
    description: 'Fill in your details once and get a matching resume, cover letter, certificates in one PDF and an email, ready to send.',
    keywords: [
      'job application', 'resume and cover letter', 'naukri ke liye resume', 'job ke liye apply kaise kare', 'resume banao', 'cv banane wala', 'biodata for job', 'fresher job application',
      'certificate pdf merge', 'documents ek pdf me', 'resume 2mb pdf', 'resume keyword check', 'job description match', 'naukri application', 'email for job application', 'job email kaise likhe', 'नौकरी के लिए आवेदन', 'बायोडाटा बनाएं',
    ],
    steps: [
      'Type your details and the job you want. A sample in English or Hindi shows how it looks.',
      'Choose one of three layouts for the resume and letter, and edit the drafted wording.',
      'Add certificates as PDFs or photos and put them in the right order.',
      'Go through the checks, then download one PDF or everything as a ZIP, and copy the email.',
    ],
    about: 'A job application usually needs four or five separate things: a resume, a letter, scanned certificates, a file small enough for the portal and a short email. This kit makes all of them from one form, so the job title, company and phone number are the same everywhere. The letter and email are plain drafts built only from what you typed, and you can rewrite every line. The text you type is saved in your browser, while photos and certificates are only held in memory until you close the page. Nothing is uploaded.',
    faq: [
      { q: 'How do I get my application under 2 MB?', a: 'Choose the limit on the last step. Scans and photos are reduced step by step, only as far as needed, and each file shows whether it fits. English text in the resume and letter always stays sharp and selectable. If the kit has to reduce pictures a lot, it tells you to check that the small print is still readable.' },
      { q: 'Does the keyword comparison give an ATS score?', a: 'No. Nobody outside the employer knows how their software ranks people, so a score would be made up. The kit lists the words from the job advertisement and shows which ones are in your resume, which are only in your letter and which are missing.' },
      { q: 'Can I write everything in Hindi?', a: 'Yes. Type in Hindi and the headings, letter and email are drafted in Hindi too. Hindi text is placed in the PDF as a sharp picture, so people can read and print it, but screening software cannot search it.' },
      { q: 'Is it safe on a shared computer?', a: 'Your text stays in that browser so you can continue later. Press "Start over" when you finish to clear it. Certificates and your photo are never stored.' },
      { q: 'Which layout should I use for online portals?', a: 'Classic. It is a single column with plain headings, which software reads most reliably. Use Sidebar or Header band when a person will open the file.' },
    ],
  },
]);
