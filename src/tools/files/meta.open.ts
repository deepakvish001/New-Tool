import { defineTools } from '../define';

export default defineTools('files', [
  {
    slug: 'rar-extractor', isNew: true, featured: true, popular: true, also: ['utilities'], accepts: ['archive', 'zip'],
    name: 'RAR Extractor', icon: 'folder-archive',
    title: 'RAR Extractor Online: Open RAR, 7Z, ZIP, TAR, ISO',
    description: 'Open RAR, 7Z, ZIP, TAR, GZ and ISO files on your phone or computer without an app, look inside, and download one file or all of them.',
    keywords: [
      'rar extractor', 'rar opener', 'rar file opener', 'open rar file', 'extract rar', 'unrar', 'unrar online', 'rar to zip', 'winrar online', 'winrar for mobile', 'rar viewer', 'rar password', 'open password protected rar', 'part1 rar', 'multi part rar',
      '7z extractor', '7z opener', '7zip online', '7z to zip', 'tar extractor', 'tar gz extractor', 'tgz', 'gz file opener', 'bz2', 'xz file', 'iso extractor', 'iso file opener', 'cab extractor', 'cbr opener', 'archive extractor', 'unzip online', 'zip file opener', 'zip password',
      'rar file kaise khole', 'rar file kaise open kare', 'rar file mobile me kaise khole', 'zip file kaise khole', '7z file kaise khole', 'rar extract kaise kare', 'zip ka password',
      'रार फ़ाइल कैसे खोलें', 'RAR फ़ाइल खोलें', 'ज़िप फ़ाइल कैसे खोलें', '7z फ़ाइल', 'फ़ाइल निकालें',
    ],
    steps: [
      'Choose the archive. If it is split into parts, choose all parts together.',
      'Type the password if it asks for one.',
      'Tap a file to look at it, or tick the files you want.',
      'Download one file, the ticked files or everything as one ZIP.',
    ],
    about: 'The archive is unpacked in your browser with libarchive, the open source library behind the tar command of Windows and macOS. It reads RAR 4 and RAR 5, 7Z, ZIP, TAR, GZ, BZ2, XZ, ISO, CAB and CPIO. RAR files with a password open too if you know the password, also when the names are hidden, and so do ZIP files with ZipCrypto or AES. A 7Z file with a password, a "solid" archive in the old RAR 4 format, a RAR older than version 2.9 and Zstandard (.zst) can not be opened. A few RAR 4 files with large texts are refused here although they are sound, because their checksum does not come out right: WinRAR or 7-Zip opens those. The whole archive has to fit into memory: up to about 1 GB of files at one time on a phone and 2 GB on a computer. Names that point outside the folder are made harmless and programs get a warning, but there is no virus scan.',
    faq: [
      { q: 'How do I open a RAR file on my phone without an app?', a: 'Choose the RAR file on this page and the list of files appears. Tap a file to see it or download everything as a ZIP, which the Files app of Android and iPhone opens by itself. Nothing is uploaded, so your mobile data is not used for the archive.' },
      { q: 'Can I open a RAR file if I forgot the password?', a: 'No. The files are encrypted with AES, and without the password they can not be read. This tool only unlocks an archive when you type the right password. Ask the person who sent it.' },
      { q: 'What do I do with part1.rar, part2.rar and so on?', a: 'Choose all parts at the same time and they are read as one archive. Every part is needed, and the names must not be changed. If a part is missing, the tool says so. Several parts together with a password do not work here.' },
      { q: 'Can I turn a RAR into a ZIP?', a: 'Yes. Open the RAR and press "Download all as ZIP". Folders, names and dates stay as they are.' },
      { q: 'Why does my archive say it is damaged?', a: 'Usually because the download stopped before the end. Compare the size with the one on the download page and load it again. Files before the damaged place can often still be saved.' },
    ],
  },
]);
