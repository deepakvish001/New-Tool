import { defineTools } from '../define';

export default defineTools('developer', [
  {
    slug: 'sqlite-viewer', isNew: true, featured: true, also: ['data'], accepts: ['database'],
    name: 'SQLite Viewer', icon: 'database',
    title: 'SQLite Viewer and Editor Online: Open .db Files',
    description: 'Open .db, .sqlite and .sqlite3 files, search and change rows, run SQL, and export tables as CSV, Excel, JSON or SQL in your browser.',
    keywords: [
      'sqlite viewer', 'sqlite viewer online', 'sqlite browser', 'db browser for sqlite', 'db file viewer', 'open db file', 'db file opener', 'sqlite3 viewer', 'sqlite editor', 'sqlite editor online', 'sqlite to csv', 'sqlite to excel', 'sqlite to json', 'db to excel', 'db to csv', 'csv to sqlite', 'run sql online', 'sqlite online', 'sql playground', 'database viewer', 'sqlite wal', 'create sqlite database',
      'db file kaise khole', 'db file kaise open kare', 'database file kaise dekhe', 'sqlite ko excel me kaise badle',
      'डीबी फ़ाइल कैसे खोलें', 'डेटाबेस फ़ाइल खोलें', 'SQLite डेटाबेस', 'SQL चलाएँ',
    ],
    steps: [
      'Choose a database file, or start with an empty database.',
      'Pick a table, then search, filter and sort its rows.',
      'Tap a cell to see all of it, change it or save a picture out of it.',
      'Run your own SQL, export what you need, or save a changed copy.',
    ],
    about: 'SQLite keeps a whole database in one file, and most Android and iPhone apps, browsers and many computer programs use it. This tool runs SQLite 3.54 as WebAssembly in your browser, so the file is not uploaded. Whole numbers are exact over the full 64 bits, pictures stored in cells are shown, and the file on your device is never changed: you save a copy instead. If the database was in WAL mode, choose the "-wal" file together with it and the newest changes are included. The database has to fit into memory: about 100 MB works on most computers, less on a phone. Databases encrypted with SQLCipher can not be opened, and tables that use FTS5 or R*Tree can not be read, because those extensions are not built in.',
    faq: [
      { q: 'How do I open a .db file?', a: 'Choose it here, and the tables appear if it is an SQLite database. Not every .db file is one: the ending is used by many programs. If the file does not begin with "SQLite format 3", the tool says what it found instead.' },
      { q: 'Can I open the WhatsApp database msgstore.db?', a: 'Not the encrypted backup. Files such as msgstore.db.crypt14 or crypt15 can only be read with your WhatsApp key. An msgstore.db that has already been decrypted is a normal SQLite file and opens here.' },
      { q: 'How do I turn a SQLite database into Excel or CSV?', a: 'Press "Export" and choose Excel for one file with a sheet for every table, or CSV for a ZIP with one file for every table. You can also export only the rows that fit your search.' },
      { q: 'Why are the newest entries missing?', a: 'They are probably in a second file. In WAL mode SQLite writes new changes to a file with "-wal" at the end first. Choose both files together, or close the app before you copy the database.' },
      { q: 'Does the tool change my original file?', a: 'No. A browser can not write into your file. All changes happen in memory, and "Save a copy" gives you a new file. Without saving, the changes are gone when you close the page.' },
    ],
  },
]);
