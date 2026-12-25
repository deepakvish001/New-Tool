/** Words of the site itself (not of the tools). */
export const CHROME = {
  en: {
    home: 'Home', howTo: 'How to use it', about: 'About this tool', questions: 'Questions', related: 'Related tools', loading: 'Loading tool…',
    opens: 'Opens', device: 'Runs on your device', offline: 'Works offline', model: 'Downloads its model once', needs: 'Needs',
    save: 'Add to favorites', copyLink: 'Copy link', nextOne: 'Continue with {f}', nextMany: 'Continue with these {f} files', other: 'हिन्दी में खोलें',
    ready: 'Ready-made settings', guides: 'Guides', allGuides: 'All guides', missing: 'Something missing?', ask: 'Request a tool', all: 'All {c} tools',
  },
  hi: {
    home: 'होम', howTo: 'कैसे इस्तेमाल करें', about: 'इस टूल के बारे में', questions: 'सवाल-जवाब', related: 'मिलते-जुलते टूल', loading: 'टूल खुल रहा है…',
    opens: 'खोलता है', device: 'आपके डिवाइस पर ही चलता है', offline: 'बिना इंटरनेट भी चलता है', model: 'मॉडल एक बार डाउनलोड होता है', needs: 'ज़रूरी',
    save: 'पसंदीदा में जोड़ें', copyLink: 'लिंक कॉपी करें', nextOne: '{f} के साथ आगे बढ़ें', nextMany: 'इन {f} फ़ाइलों के साथ आगे बढ़ें', other: 'Open in English',
    ready: 'पहले से सेट किए हुए', guides: 'गाइड', allGuides: 'सभी गाइड', missing: 'कुछ कमी है?', ask: 'नया टूल माँगें', all: '{c} के सभी टूल',
  },
} as const;
export type Lang = keyof typeof CHROME;
