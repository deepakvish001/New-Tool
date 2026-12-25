import { SITE } from '../site.config';
/** Words of the shell: menu, top line, footer, bottom bar. */
export const SHELL = {
  en: {
    root: '', menu: 'Menu', openMenu: 'Open menu', closeMenu: 'Close menu', narrow: 'Make the menu narrow', wide: 'Make the menu wide', search: 'Search tools',
    home: 'Home', all: 'All tools', guides: 'Guides', saved: 'Saved', recent: 'Recent', apps: 'Apps', about: 'About', privacy: 'Privacy', settings: 'Settings', browse: 'Browse', find: 'Search',
    theme: 'Switch between light and dark', skip: 'Skip to content', path: 'Breadcrumb', site: 'Site', quick: 'Quick menu', categories: 'Categories', request: 'Request a tool',
    promise: (n: string) => `${n} free tools that work on your own device. No account, no uploads, no watermark.`,
    groups: { Everyday: 'Everyday', 'Files and media': 'Files and media', Work: 'Work', 'Words and AI': 'Words and AI' } as Record<string, string>,
  },
  hi: {
    root: '/hi', menu: 'मेन्यू', openMenu: 'मेन्यू खोलें', closeMenu: 'मेन्यू बंद करें', narrow: 'मेन्यू छोटा करें', wide: 'मेन्यू बड़ा करें', search: 'टूल खोजें',
    home: 'होम', all: 'सभी टूल (अंग्रेज़ी में)', guides: 'गाइड', saved: 'पसंदीदा', recent: 'हाल के', apps: 'ऐप', about: SITE.name, privacy: 'प्राइवेसी (अंग्रेज़ी में)', settings: 'सेटिंग', browse: 'श्रेणियाँ', find: 'खोजें',
    theme: 'हल्का या गहरा रंग', skip: 'सीधे मुख्य हिस्से पर जाएँ', path: 'रास्ता', site: 'साइट', quick: 'मुख्य', categories: 'श्रेणियाँ', request: 'नया टूल माँगें',
    promise: () => 'मुफ़्त टूल, बिना अकाउंट और बिना वॉटरमार्क। फ़ाइलें आपके डिवाइस पर ही रहती हैं।',
    groups: { Everyday: 'रोज़ के काम', 'Files and media': 'फ़ाइलें और फ़ोटो', Work: 'काम', 'Words and AI': 'शब्द और AI' } as Record<string, string>,
  },
};
