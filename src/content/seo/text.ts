import type { SeoFile } from './types';

export default {
  // ---------------------------------------------------------------- counters
  'word-counter': {
    about:
      'Paste an essay, an assignment, a cover letter or an article and the totals change with every key you press. You see words, characters with and without spaces, sentences, paragraphs and average word length. Reading time is worked out at 238 words a minute and speaking time at 130, so a 650 word speech shows as 5 minutes. A short list of the words you use most sits below the numbers, which helps you notice a word that has crept in too often.',
    steps: ['Click the box under Your text and type, or paste what you have already written.', 'Read the totals in the Statistics panel. They change as you edit.', 'Look at Top words to spot a word you lean on too much.', 'Press Clear before you paste the next piece.'],
    faq: [
      { q: 'Do hyphens and apostrophes split a word?', a: 'No. "well-known" and "don\'t" each count as one word. Other editors may count such cases differently, so a small gap between two totals is normal.' },
      { q: 'How many words make a five minute speech?', a: 'About 650 at the 130 words a minute used here. If you speak slowly or pause for slides, aim for fewer.' },
      { q: 'Does it count numbers as words?', a: 'Yes. A number such as 2024 counts as one word, and so does a mix such as 5th.' },
    ],
  },
  'character-counter': {
    about:
      'A limit in a form or an app is about characters, not words. Paste your text to see its length with and without spaces, plus letters, digits, punctuation, emoji and bytes. Bars show how close you are to common limits: 280 for a post on X, 160 for a text message or meta description, 60 for a page title, 2,200 for an Instagram caption. An emoji with a skin tone counts as one character, the way a person would count it.',
    steps: ['Paste or type your text in the box, or press Open to load a text file.', 'Read the big number for the total, and Without spaces if your form leaves them out.', 'Check the Limits panel. A bar turns red once you are over.', 'Trim the text in the same box until it fits.'],
    faq: [
      { q: 'Do spaces count as characters?', a: 'In most limits, yes. The main number includes them, and Without spaces is shown next to it for forms that ignore them.' },
      { q: 'Why does one SMS become two when I add an emoji or Hindi?', a: 'A plain Latin message holds 160 characters. One emoji or one Hindi letter switches the whole message to Unicode, which holds 70. SMS segments shows how many parts the message takes.' },
      { q: 'Why does another program show a bigger number for the same text?', a: 'Some programs count the code units inside an emoji instead of the emoji itself. UTF-16 units and UTF-8 bytes are both listed here so you can match whichever number they use.' },
    ],
  },
  'text-analyzer': {
    about:
      'This is the long report on a piece of writing. Besides the usual totals it gives unique words, average sentence length, lexical density and six readability scores, from Flesch reading ease to the Automated Readability Index. It then lists your most used words with common ones left out, your three longest sentences and up to ten words of 12 letters or more. Editors use it to find what to cut: start with the longest sentences, split them, and watch the scores move.',
    steps: ['Paste your draft over the sample text, or press Open to load a file.', 'Read the totals and the Readability table.', 'Go to Longest sentences and Long words to see what makes the text heavy.', 'Edit in the same box. Every number is worked out again as you type.'],
    faq: [
      { q: 'What is a good Flesch reading ease score?', a: 'Higher is easier. A score of 60 to 70 reads as plain English, and below 30 is hard going for most people.' },
      { q: 'What does lexical density mean?', a: 'It is the share of words that carry meaning, such as nouns and verbs, compared with small words like "the" and "of". A dense text packs more information into each line and is slower to read.' },
      { q: 'Do the readability scores work for Hindi?', a: 'No. The formulas were made for English and count English syllables. For Hindi, use the totals and the longest sentences, and ignore the score table.' },
    ],
  },
  'reading-time': {
    about:
      'Paste an article, a newsletter or a script to see how long it takes to read, and how long to say aloud at 130 words a minute. The reading speed starts at 238 words a minute, an average for adult silent reading, and you can move the slider from 100 to 500 to suit your readers. Images written in Markdown or HTML add a few seconds each. For example, 1,200 words at the default speed comes to about five minutes.',
    steps: ['Paste the article in the box or press Open to load it from a file.', 'Drag the Reading speed slider, or tap Slow, Average, Fast or Skimming.', 'Use Reading time for a "5 min read" label, or Speaking time for a talk.'],
    faq: [
      { q: 'Which speed should I choose for a blog?', a: 'Leave it at 238 for general articles. For technical text, or for readers using a second language, 180 is closer to the truth.' },
      { q: 'How is the time for images added?', a: 'The first image adds 12 seconds, the next 11, and so on down to 3 seconds each. Only images that appear as Markdown or HTML code in the pasted text are seen.' },
      { q: 'How long should a script be for a one minute video?', a: 'At 130 words a minute, about 130 words. Leave room for pauses and for shots without speech.' },
    ],
  },
  'sentence-counter': {
    about:
      'Get the number of sentences in a text along with their average, longest and shortest length in words. Every sentence is then listed with its own word count, so you can go straight to the ones that run on. Those over 25 words are counted separately, as are questions and exclamations. The Hindi full stop (।) ends a sentence too. Handy when a teacher asks for "eight to ten sentences", or when an editor says your writing is hard to follow.',
    steps: ['Paste your text or load a file with Open.', 'Read the total and the average words per sentence.', 'Scan the numbered table for high word counts and shorten those lines.'],
    faq: [
      { q: 'Why does it split after Dr. or Rs.?', a: 'A full stop followed by a space and a capital letter or a number can look like an ending. "He paid Rs. 500" may be counted as two, so check the table if your text has many abbreviations.' },
      { q: 'What is a good average length?', a: 'Many style guides suggest 15 to 20 words. A mix of short and medium lengths reads better than one length repeated.' },
    ],
  },
  'paragraph-counter': {
    about:
      'A paragraph here is a block of text with a blank line before the next one. Paste your essay and you get the number of paragraphs, the average and longest length in words, and a table that shows the words, the sentences and the opening of each. Use the table to compare them at a glance: an essay with paragraphs of 80, 95 and 310 words has one that probably needs splitting.',
    steps: ['Paste your text over the sample, or press Open to load a file.', 'Check Paragraphs and Longest paragraph in the totals.', 'Use the table to find which one is too long. It shows how each one starts.'],
    faq: [
      { q: 'Why does it say 1 paragraph when I can see several?', a: 'Your text probably has single line breaks between the blocks. Put an empty line between two paragraphs and each will be counted.' },
      { q: 'How long should a paragraph be?', a: 'For essays, 100 to 200 words is common. On a web page or in an email, two to four sentences are easier to read.' },
      { q: 'Are headings counted?', a: 'Yes, if there is a blank line after them. Take one off the total for each heading, or paste the text without them.' },
    ],
  },
  'line-counter': {
    about:
      'Count the lines in a list, a log, a poem or a piece of code. The total is split into empty and filled lines, and you also see how many are unique, which line is the longest, how long the average line is and how many lines end in stray spaces. It is a quick way to check that a list of 500 names really has 500 names and no repeats before you import it.',
    steps: ['Paste your lines, or press Open to count the lines in a text file.', 'Use Non-empty lines for a list and Lines for a whole file.', 'Compare Unique lines with Non-empty lines. If they differ, something is repeated.', 'To see whether a file has Windows or Unix line endings, load it with Open. Pasted text always shows Unix.'],
    faq: [
      { q: 'Why is the total one more than I expected?', a: 'If the text ends with a line break, the empty line after it is counted. Non-empty lines leaves it out.' },
      { q: 'Does a long line that wraps on my screen count twice?', a: 'No. Only real line breaks count, however narrow the box is.' },
    ],
  },
  'word-frequency': {
    about:
      'See which words a text repeats, ranked with a count, a percentage and a bar. Common words such as "the" and "of" are left out until you untick that box, and you can switch to two-word or three-word phrases to find expressions instead. Writers use it to catch overused words, students to study a passage, and site owners to check what a page is really about. The table can be saved as CSV for a spreadsheet.',
    steps: ['Paste your text or load a file with Open.', 'Choose Single words, Two-word phrases or Three-word phrases under Count.', 'Set Min. length and the tick boxes for common words, case and numbers.', 'Press Download CSV to keep the full table.'],
    faq: [
      { q: 'What is the percentage a share of?', a: 'Of the words that were counted, not of the whole text. With common words left out, the percentages are higher than a density over every word.' },
      { q: 'Are "run" and "running" counted together?', a: 'No, each form is a separate entry. Capital letters are ignored by default, so "Run" and "run" are the same.' },
      { q: 'Why is a word I typed missing from the list?', a: 'It is probably on the common words list or shorter than the minimum length. Untick Ignore common words or lower Min. length to 1.' },
    ],
  },
  'duplicate-word-finder': {
    title: 'Find Repeated Words in Your Text',
    about:
      'Two problems, one check. First it highlights words typed twice in a row, such as "the the" or "was was", which the eye tends to skip when you proofread. Then it lists every word you use at least twice, or any number you set, so you can see what you lean on. Copy fixed text gives you the text back with each double reduced to one word. Common words are left out of the second list unless you want them.',
    steps: ['Paste your text over the sample or press Open.', 'Look for the highlighted pairs under Doubled words.', 'Set Show words used at least to 3 or more for a long text.', 'Press Copy fixed text to take the version without doubles.'],
    faq: [
      { q: 'Will it break correct phrases like "had had"?', a: 'It cannot tell a slip from a correct pair, so "had had" is highlighted too. Read the highlights before you copy the fixed text.' },
      { q: 'What if a word appears three times in a row?', a: 'All the extra copies go at once, so "very very very" becomes "very". It counts as one doubled word in the total.' },
      { q: 'Does it catch doubles across a line break?', a: 'Yes. "of" at the end of one line and "of" at the start of the next is found.' },
    ],
  },
  'repeated-phrase-finder': {
    about:
      'Single word counts miss habits like "at the end of the day" or "in order to". This tool looks for whole phrases that come back, between two and ten words long, and ranks them by how often they appear and how long they are. The top five are highlighted in your text. When a longer phrase and a part of it repeat the same number of times, only the longer one is listed, so the table stays short.',
    steps: ['Paste your text, or load a file with Open.', 'Set Shortest phrase and Longest phrase. Three to six words is a good start.', 'Read the table, then find the top five in the highlighted text below it.'],
    faq: [
      { q: 'Can I use it to check for plagiarism?', a: 'No. It only compares your text with itself. It shows where you repeat yourself, not where you match someone else.' },
      { q: 'Does punctuation or a capital letter hide a repeat?', a: 'No. Case and punctuation are ignored, so "At the end, we" and "at the end we" are the same phrase.' },
    ],
  },

  // ---------------------------------------------------------------- case
  'case-converter': {
    faq: [
      { q: 'How do I fix text typed with Caps Lock on?', a: 'Paste it and copy the Sentence case card. Names become lowercase as well, so put their capitals back by hand.' },
      { q: 'What is the difference between Title Case and Capitalized Case?', a: 'Title Case keeps small words such as "of" and "the" lowercase inside a title. Capitalized Case gives every word a capital.' },
      { q: 'Can I convert a list of variable names at once?', a: 'Yes. Put one name on each line and keep the per-line box ticked. Each line is converted on its own in every card.' },
    ],
  },
  uppercase: {
    title: 'Convert Text to Uppercase (All Caps)',
    about:
      'Paste text and get it back in capital letters. People use it for form fields that ask for block letters, for posters, headings, labels and vehicle or product codes. Accented letters are converted as well, so "café" becomes "CAFÉ". Digits, punctuation and line breaks stay as they are, and scripts without capitals, such as Hindi, are left unchanged. The arrow button above the output puts the result back in the input if you want to work on it further.',
    faq: [
      { q: 'How do I turn capitals back into normal text?', a: 'There is no perfect way back, because the original capitals are lost. A sentence case converter gets closest: it gives each sentence a capital and leaves the rest small.' },
      { q: 'Why did the German ß turn into SS?', a: 'That is the standard capital form of ß. The word gets one letter longer, which can matter if a field has a length limit.' },
    ],
  },
  lowercase: {
    title: 'Convert Text to Lowercase Letters',
    about:
      'Everything you paste comes back in small letters. Typical uses are email addresses copied from a form, tags and keywords that must match exactly, and lists where "PUNE", "Pune" and "pune" should count as the same value. Numbers, symbols and line breaks are not touched, so a whole column can be pasted in and copied straight back. If you only want to repair a paragraph typed in capitals, sentence case is a better choice, since it keeps the first capital.',
    faq: [
      { q: 'Is it safe to lowercase an email address?', a: 'In practice, yes. Mail services treat upper and lower case as the same address, and a lowercase list is easier to check for repeats.' },
      { q: 'Should I lowercase a web address?', a: 'Only the domain part. The path after the first slash can be case sensitive on some sites, so changing it may break the link.' },
      { q: 'Will names lose their capitals?', a: 'Yes, every capital goes, including names and abbreviations such as NASA.' },
    ],
  },
  'title-case': {
    about:
      'Give headlines, book titles and video names proper capitals. In the Smart style, short words such as "of", "the", "and" or "to" stay lowercase unless they come first, last or after a colon. So "the lord of the rings: the return of the king" becomes "The Lord of the Rings: The Return of the King". Choose Capitalize every word if your style guide wants that. You can paste many titles, one on each line.',
    faq: [
      { q: 'Which small words stay lowercase?', a: 'Articles, short joining words and common short prepositions, for example a, an, the, and, or, of, in, on, to, with, from. They still get a capital at the start or end of a title.' },
      { q: 'Why did some words stay in capitals?', a: 'A word of up to six capital letters is taken for an abbreviation like NASA and kept. In a line typed fully in capitals the tool cannot tell them apart, so "HOW TO COOK RICE" becomes "How to Cook Rice", and an abbreviation in such a line has to be put back by hand.' },
      { q: 'Does it follow APA or Chicago style exactly?', a: 'Not to the letter. The guides disagree on longer prepositions such as "between", so check those words against the guide you must follow.' },
    ],
  },
  'sentence-case': {
    about:
      'Made for the moment you look up and find that Caps Lock was on. All text is changed to small letters, then the first letter of each sentence and each line gets a capital, and a lone "i" becomes "I". "THIS IS LATE. please CALL me" turns into "This is late. Please call me". It is also useful for headings in guides that prefer only one capital.',
    faq: [
      { q: 'Why are names like Pune or NASA now lowercase?', a: 'The tool cannot know which words are names, so it lowers everything after the first letter. Read through the result and put those capitals back.' },
      { q: 'Does a line without a full stop get a capital?', a: 'Yes. Each new line starts with a capital, so lists and headings come out right.' },
    ],
  },
  'camel-case': {
    about:
      'Turn a phrase or an existing name into camelCase: first word small, each later word with a capital, no spaces. "user first name" becomes "userFirstName" and "get_user_by_id" becomes "getUserById". Abbreviations are treated as words, so "XMLHttpRequest" gives "xmlHttpRequest". Put one name on each line to convert a full list of fields, for example column names from a database that you need as JavaScript or Java variables or as JSON keys.',
    faq: [
      { q: 'What is the difference between camelCase and PascalCase?', a: 'Only the first letter. camelCase starts small (orderTotal) and is usual for variables and functions. PascalCase starts with a capital (OrderTotal) and is usual for classes.' },
      { q: 'What happens to symbols and hyphens?', a: 'They are removed and treated as the gap between two words. "max-retry count" becomes "maxRetryCount".' },
      { q: 'What if a name starts with a digit?', a: 'The digit is kept, and many languages do not allow a variable to start with one. Add a letter in front before you use it.' },
    ],
  },
  'pascal-case': {
    about:
      'PascalCase joins words and gives each one a capital, including the first: "order total amount" becomes "OrderTotalAmount". It is the usual style for class names, for types in TypeScript and C#, and for React components. Paste names in any style, one per line, and they are split at spaces, underscores, hyphens and capitals before being joined again. Handy when a list of tables or JSON keys has to become a set of classes.',
    faq: [
      { q: 'Why does HTMLParser become HtmlParser?', a: 'Abbreviations are treated as ordinary words, so only their first letter stays a capital. Many style guides ask for this because it keeps names readable when two abbreviations meet.' },
      { q: 'Is PascalCase the same as UpperCamelCase?', a: 'Yes, they are two names for one style.' },
    ],
  },
  'snake-case': {
    about:
      'Write names in small letters with an underscore between the words. "userProfileImage" becomes "user_profile_image" and "Order ID" becomes "order_id". Python variables, Ruby methods and most database columns follow this style. It is also a tidy way to clean spreadsheet headings before an import, because spaces and symbols disappear. One name per line, and as many lines as you like.',
    faq: [
      { q: 'Why did YouTube become you_tube?', a: 'A capital after a small letter is read as the start of a new word. That is right for orderId but wrong for some brand names, so fix those by hand.' },
      { q: 'Are numbers split off?', a: 'Digits stay with the word before them, so "address2line" is unchanged. A capital after a digit does start a new word.' },
      { q: 'How do I get capitals with underscores?', a: 'That style is called CONSTANT_CASE. The CONSTANT_CASE converter gives USER_PROFILE_IMAGE from the same input.' },
    ],
  },
  'kebab-case': {
    about:
      'Small letters with hyphens between the words: "Primary Button Large" becomes "primary-button-large", and "backgroundColor" becomes "background-color". You will meet this style in CSS classes and properties, HTML attributes, file names and web addresses. Paste a component name, a phrase or a list with one entry on each line. Anything that is not a letter or a digit is dropped and used as a break between words.',
    faq: [
      { q: 'Can I use kebab-case for variables?', a: 'Not in most languages, because the hyphen is read as a minus sign. Use it for file names, CSS and addresses, and camelCase or snake_case in code.' },
      { q: 'Is this good enough for a blog address?', a: 'For plain English titles, yes. It keeps accented letters though, while a slug generator turns é into e and can limit the length.' },
    ],
  },
  'constant-case': {
    about:
      'Environment variables and constants are usually written in capitals with underscores. Paste "maxRetryCount" or "api base url" and you get "MAX_RETRY_COUNT" and "API_BASE_URL". Put each name on its own line to build a whole .env file or a block of constants in one go. Hyphens, dots and spaces all become a single underscore, so a config key like "app.log-level" turns into "APP_LOG_LEVEL".',
    faq: [
      { q: 'When should I use capitals for a name?', a: 'For values that never change while a program runs, and for environment variables. Normal variables read better in the usual style of your language.' },
      { q: 'Can I paste KEY=value lines?', a: 'No, the value would be joined to the name. Paste only the names, then add the values.' },
      { q: 'What else is this style called?', a: 'SCREAMING_SNAKE_CASE, upper snake case and macro case all mean the same thing.' },
    ],
  },
  'dot-case': {
    about:
      'Join words with dots in small letters, so "app theme primaryColor" becomes "app.theme.primary.color". Dotted names show up in Java properties files, translation keys, logging categories and settings for apps. If your keys now live in a list of headings or in code, paste them one per line and copy the converted set. Existing dots are treated as breaks between words, so names that are already dotted stay the same.',
    faq: [
      { q: 'Does it build nested keys from a dotted name?', a: 'No, it only changes how the name is written. To turn dotted keys into nested JSON, use the JSON Unflattener.' },
      { q: 'Why was my camelCase key split into more parts?', a: 'Each capital starts a new word, so "primaryColor" gives two parts. If the last part must stay in camelCase, convert only the words before it.' },
    ],
  },
  'path-case': {
    about:
      'Turn words into a path with forward slashes and small letters: "Blog Posts 2025" becomes "blog/posts/2025" and "userProfileSettings" becomes "user/profile/settings". Useful when you plan folders, routes for a website or keys for file storage from a list of names. Every space, capital, hyphen or symbol starts a new level, so read the result once to see that you did not get more folders than you wanted.',
    faq: [
      { q: 'How do I keep two words together in one folder?', a: 'This tool always splits between words. Convert the pieces to kebab-case first, then put the slashes in yourself, for example blog-posts/2025.' },
      { q: 'Does it work for Windows paths?', a: 'Windows accepts forward slashes in many places, but some programs want backslashes. Use Find & Replace to change / to \\ if you need them.' },
    ],
  },
  'slug-generator': {
    title: 'URL Slug Generator',
    about:
      'A slug is the readable end of a web address. Paste a title and "10 Best Places to Visit in Kerala (2025 Guide)!" becomes "10-best-places-to-visit-in-kerala-2025-guide". Accents are turned into plain letters, & becomes "and", and everything else that is not a letter or digit becomes a separator. You can choose hyphen, underscore or dot, drop words like "a" and "the", and set a maximum length that cuts between words where possible.',
    steps: ['Paste your titles in the input, one on each line.', 'Pick a Separator. Hyphen is the usual choice for web addresses.', 'Tick Remove stop words or set Max length if you want shorter slugs.', 'Copy the result into the address field of your page.'],
    faq: [
      { q: 'Why is the result empty for a Hindi title?', a: 'By default only A to Z and digits are kept. Tick Keep non-Latin letters to get a slug such as हिंदी-में-लेख, or write the title in Roman letters.' },
      { q: 'Should I remove stop words?', a: 'It makes the address shorter, but check that it still reads well. "how-to-use-the-oven" becomes "how-use-oven", which is less clear.' },
      { q: 'Should I change the slug of a page that is already live?', a: 'Only with a redirect from the old address. Without one, links and search results that point to the old page will break.' },
    ],
  },

  // ---------------------------------------------------------------- lines & cleanup
  'text-cleaner': {
    about:
      'Text copied from a PDF, a chat or a web page often brings extra spaces, blank lines and characters you cannot see. This tool fixes several of those in one pass. By default it trims each line, collapses repeated spaces, removes empty lines and deletes invisible characters. You can also strip HTML, emoji, punctuation or numbers, drop repeated lines, sort them, change the case or join everything into one paragraph. The counter shows how many lines went.',
    steps: ['Paste the messy text in the input, or press Open to load a file.', 'Tick what you want gone in the Options panel. The first few are already on.', 'Compare Lines before and Lines after, then copy or download the result.'],
    faq: [
      { q: 'Does it break family emoji or Hindi words?', a: 'No. The hidden joiners that hold such emoji and some Hindi letters together are kept. Other invisible characters are deleted.' },
      { q: 'What does Remove non-ASCII do?', a: 'It deletes everything outside plain English letters, digits and symbols. Hindi text, accents, ₹ and emoji all disappear, so use it only for systems that cannot accept them.' },
      { q: 'How do I turn broken PDF lines into one paragraph?', a: 'Tick Join lines into one paragraph. All lines become a single block, so do it one paragraph at a time.' },
    ],
  },
  'remove-duplicate-lines': {
    about:
      'Paste a list and each line appears only once in the result, in the original order. It suits email lists, keywords, product codes and log entries. You choose whether the first or the last copy is kept, and whether "Asha" and "asha" are the same. Spaces at the start and end of a line are ignored by default, which catches repeats that look identical but came from different files. A counter shows how many lines were removed.',
    steps: ['Paste your list with one entry on each line, or press Open.', 'Tick Ignore case if capital letters should not matter.', 'Choose First occurrence or Last occurrence.', 'Copy the clean list or download it as unique-lines.txt.'],
    faq: [
      { q: 'Does the list need to be sorted first?', a: 'No. Repeats are found anywhere in the list, and the order of the remaining lines does not change.' },
      { q: 'Can I see which lines were repeated?', a: 'Not here, this tool only removes them. For a CSV or a list with a header, Duplicate Row Finder can show the repeated rows in groups.' },
      { q: 'What happens to blank lines?', a: 'They count as repeats of each other, so one is kept. Tick Keep empty lines to leave all of them in place.' },
    ],
  },
  'sort-lines': {
    title: 'Alphabetize a List: Sort Lines A to Z',
    about:
      'Put a list in order by alphabet, by number, by length or at random. The default is natural order, which places "item 2" before "item 10" the way people expect, while plain alphabetical order would put 10 first. Numeric value looks at the first number in each line, so "Rice 900" and "Dal 1,200" are ordered by price. Tick Descending to turn the order around, and Remove duplicates to clean the list at the same time.',
    steps: ['Paste your list, one entry on each line.', 'Choose how to sort in Sort by, and tick Descending for Z to A or largest first.', 'Copy the sorted list or download it.'],
    faq: [
      { q: 'How do I sort by last name?', a: 'Lines are compared from their first letter, so this tool sorts by first name. Use Alphabetize Names by Last Name for a list of people.' },
      { q: 'Where do lines without a number go in a numeric sort?', a: 'After all lines that have one, or before them if you tick Descending.' },
      { q: 'Does it work for Hindi words?', a: 'Yes. The order follows the language rules of your browser, which know the Devanagari alphabet.' },
    ],
  },
  'reverse-lines': {
    title: 'Reverse the Order of Lines in Text',
    about:
      'Flip a list so the last line comes first. That helps with logs that put the newest entry at the bottom, chat exports, countdowns and steps written in the wrong direction. Two more modes work inside the text: Words in each line turns "one two three" into "three two one", and Characters turns the whole text backwards letter by letter. Emoji and Hindi letters with their vowel signs stay whole.',
    steps: ['Paste the lines you want to flip.', 'Leave Reverse on Line order, or pick Words in each line or Characters.', 'Copy the result. The arrow button puts it back in the input.'],
    faq: [
      { q: 'Is this the same as sorting Z to A?', a: 'No. The lines are not compared at all, their present order is only turned around. Sort first if you want alphabetical order.' },
      { q: 'What does the Characters mode do with several lines?', a: 'It reverses the full text, so the last line comes first and is spelled backwards too.' },
    ],
  },
  'remove-empty-lines': {
    title: 'Remove Blank Lines from Text',
    about:
      'Blank lines pile up when you copy from PDFs, emails and web pages. Paste the text and they are gone, including lines that look empty but hold a few spaces. If you still want your paragraphs apart, tick the second option: two or more blank lines in a row shrink to one, and the paragraphs stay separate. The counter tells you how many lines were taken out.',
    steps: ['Paste the text, or press Open for a file.', 'Tick Keep single blank lines between paragraphs for an article or letter. Leave it off for lists and code.', 'Copy the result.'],
    faq: [
      { q: 'Why is there still a gap between my lines?', a: 'The gap may come from paragraph spacing in your editor and not from an empty line. Change the space before and after paragraphs there.' },
      { q: 'Can I remove all line breaks, not only the empty ones?', a: 'This tool keeps each line that has text. Use Remove Line Breaks to join lines into full paragraphs.' },
    ],
  },
  'shuffle-lines': {
    title: 'Randomize a List: Shuffle Lines or Names',
    about:
      'Paste names, questions or tasks, one per line, and get them back in random order. Teachers use it to set a speaking order or mix quiz questions, and teams use it to decide who goes first in a round. The order comes from the random generator built into your browser for security work, so no position is favoured. Each press gives a new order, and nothing is added or lost.',
    steps: ['Replace the sample names with your own list, one entry on each line.', 'Press Shuffle.', 'Press it again for a different order, then copy the list.'],
    faq: [
      { q: 'How do I pick only one winner?', a: 'Shuffle once and take the first line. To draw a set number of lines straight away, use Random Line Picker.' },
      { q: 'Can I get the same order again later?', a: 'No, every shuffle is new. Copy or download the result if you need a record of it.' },
      { q: 'How do I split a class into teams?', a: 'Shuffle the names, then take the first five as team one, the next five as team two, and so on.' },
    ],
  },
  'trim-whitespace': {
    title: 'Remove Leading and Trailing Spaces',
    about:
      'Spaces at the start or end of a line are easy to miss and cause real trouble: a login that fails, a lookup in a spreadsheet that finds nothing, a code review full of noise. This tool removes spaces and tabs from both ends of every line, or only from the start or the end. Spaces between words are not touched. With Whole text selected, only the very beginning and end of the text are cleaned.',
    steps: ['Paste your text or press Open.', 'Choose Both ends, Start only or End only.', 'Leave Apply to on Every line, unless you want to clean only the outer edges.', 'Copy the trimmed text.'],
    faq: [
      { q: 'Will it damage the indentation of my code?', a: 'Both ends and Start only remove indentation. For Python, YAML and other code, choose End only.' },
      { q: 'Does it fix double spaces inside a line?', a: 'No, only the ends. Remove Extra Spaces handles gaps between words.' },
    ],
  },
  'remove-extra-spaces': {
    about:
      'Double spaces, tabs in the middle of a sentence and a gap before a comma make text look careless. This tool reduces every run of spaces to one, turns tabs and unusual spaces into normal ones and closes the gap in "spaces , like this". Line breaks stay unless you ask for them to go. "This   is  fine ." comes back as "This is fine." and the counter shows how many characters were removed.',
    steps: ['Paste your text in the input.', 'Untick what you want to leave alone, for example Convert tabs to spaces.', 'Tick Also collapse line breaks to get one single paragraph.', 'Copy the result.'],
    faq: [
      { q: 'Can I use it on code or on a table made with spaces?', a: 'Better not. Indentation and columns lined up with spaces will collapse.' },
      { q: 'What are non-breaking and odd spaces?', a: 'They are special space characters from web pages and word processors. They look normal but can break searches and formulas, so they are replaced with ordinary spaces.' },
    ],
  },
  'strip-html-tags': {
    title: 'HTML to Text: Remove HTML Tags',
    about:
      'Paste HTML from an email, a CMS or page source and get readable text. Tags, scripts and styles are removed, codes such as &amp; turn back into the real character, and paragraphs, headings and table rows still start on a new line. List items get a bullet. If you want to keep where links pointed, tick the option that adds the address in brackets after each link text. Scripts inside the pasted code never run.',
    steps: ['Paste the HTML code, or press Open to load an .html file.', 'Leave Keep line breaks on for articles. Turn it off to get one single line.', 'Tick Keep link URLs in brackets if the addresses matter.', 'Copy or download the plain text.'],
    faq: [
      { q: 'Can I paste a web address instead of code?', a: 'No, it reads only the code you paste. In the browser, open the page source, copy it and paste it here.' },
      { q: 'What happens to images?', a: 'They are removed, and their alt text is not kept.' },
      { q: 'How do I keep bold text and headings?', a: 'Plain text has no formatting. Use HTML to Markdown, which keeps headings, bold, links and lists as simple marks.' },
    ],
  },
  'smart-quotes': {
    title: 'Straight Quotes to Curly Quotes Converter',
    about:
      'Printed books use curly quotes, keyboards type straight ones. Going one way, the tool opens and closes each quote, fixes apostrophes, turns two hyphens into a long dash, a hyphen between digits into a short dash, and three dots into one ellipsis. Going the other way, it returns everything to plain keyboard characters. You need that second direction when code or a CSV was pasted from a word processor and stopped working.',
    steps: ['Paste your text in the input.', 'Choose Straight → curly for print, or Curly → straight for code and data.', 'Untick Dashes or Ellipsis if those should stay as typed.', 'Copy the result.'],
    faq: [
      { q: 'Why does code fail after I copy it from a document?', a: 'Word processors replace " with curly quotes, which programming languages do not accept. Run the code through Curly → straight before you use it.' },
      { q: 'What should I check after converting?', a: 'Short forms such as \'90s get an opening quote instead of an apostrophe, and with Dashes on, a date like 2025-03-14 or a number like 555-0100 gets the short dash too. Untick Dashes for text with many of those.' },
    ],
  },
  'line-numbers': {
    about:
      'Number each line of a list, a script or a piece of code, or take the numbers off again. You choose the start, the step and the look: "1.", "1)", "1:", "[1]", "1 |" or a number and a tab. Zero padding gives 01, 02 up to 10 so the text lines up, and blank lines can be left without a number. Remove mode helps with code copied from a page or a PDF that printed line numbers along with it.',
    steps: ['Paste your lines, or press Open.', 'Choose Add numbers or Remove numbers under Mode.', 'When adding, set Start at, Step and Format, and tick Skip empty lines if needed.', 'Copy the numbered text.'],
    faq: [
      { q: 'Can Remove mode delete something I need?', a: 'Yes, if a line starts with a real number. "3 idiots" becomes "idiots", so check such lines after removing.' },
      { q: 'How do I number only every tenth line?', a: 'Step changes the numbers, not which lines get one. With a step of 10, the lines are numbered 1, 11, 21 and so on.' },
      { q: 'How do I paste the numbers into their own column in Excel?', a: 'Choose the tab format. Excel puts whatever comes after the tab in the next column.' },
    ],
  },
  'text-repeater': {
    about:
      'Repeat a word, a line, an emoji or a full block of text as many times as you like, up to 100,000 copies. Pick what goes between the copies: a new line, a space, a comma, a blank line, nothing, or your own separator. Number each copy adds 1., 2., 3. in front. People use it for birthday messages, for filling a form field to test its limit and for making rows of dummy data.',
    steps: ['Type the text or emoji you want to repeat.', 'Set Repeat to the number of copies.', 'Pick a Separator. Custom accepts \\n for a new line and \\t for a tab.', 'Copy the result or download it as a text file.'],
    faq: [
      { q: 'Why do I get an error with a large number?', a: 'The result is limited to 20 million characters. Use fewer copies or a shorter text.' },
      { q: 'How do I repeat an emoji without gaps?', a: 'Set the separator to Nothing. Five copies of 🎉 then come out as 🎉🎉🎉🎉🎉.' },
      { q: 'Will a chat app accept a very long message?', a: 'Each app has its own length limit and may cut the text or hide it behind a "read more" link. Try a few hundred copies first.' },
    ],
  },
  'find-replace': {
    title: 'Find and Replace Text Online with Regex',
    about:
      'Change a word, a name or a pattern everywhere in a text in one step. Matches are highlighted before you copy anything, and the counters show how many there are and on how many lines. Search is plain or by regular expression, with options for case, whole words and the first match only. The sample shows what patterns can do: it finds dates like 2025-03-14 and writes them as 14/03/2025.',
    steps: ['Paste your text in the Text panel or press Open.', 'Untick Regular expression for a simple search, then fill in Find and Replace with.', 'Check the highlights in Matches and the count below.', 'Copy the Result, or press Use as input to make another change on top.'],
    faq: [
      { q: 'How do I delete a word everywhere?', a: 'Put the word in Find and leave Replace with empty. Tick Whole words so that "art" does not cut into "party".' },
      { q: 'How do I replace a line break?', a: 'Keep Understand \\n and \\t ticked and type \\n in Find. Replace it with a comma and a space to turn lines into a list.' },
      { q: 'What do $1 and $2 mean?', a: 'They stand for the parts of a match that you put in round brackets, in a regular expression. (\\w+) (\\w+) replaced with $2 $1 swaps two words.' },
    ],
  },
  'whitespace-visualizer': {
    title: 'Show Spaces, Tabs and Hidden Characters',
    about:
      'When two lines look the same but a program treats them as different, the reason is often a character you cannot see. Paste the text and spaces appear as dots, tabs as arrows, line breaks as ¶, and zero-width or unusual spaces as coloured marks. A table names each one with its Unicode code and count. The Cleaned text panel then gives you a copy with trailing spaces, odd spaces and zero-width characters fixed.',
    steps: ['Paste the text that misbehaves, or press Open to load the file.', 'Look for coloured marks in Visualized. Point at one to see its name.', 'Read the table to see how many of each there are.', 'Choose what to do with tabs under Cleaned text, then copy the result.'],
    faq: [
      { q: 'What do CRLF and LF mean?', a: 'They are two ways to end a line. Windows files usually have CRLF, and Linux and Mac files have LF.' },
      { q: 'Can I see here which line ending a file uses?', a: 'Yes, if you load the file with Open. A Windows line ending then shows as ␍¶ and a Unix one as ¶. Text that you paste or edit in the box always has LF, because browsers change it.' },
      { q: 'Can cleaning harm Hindi text or emoji?', a: 'No. The zero-width joiners inside Hindi words and combined emoji stay where they are. Only those that do nothing are removed.' },
    ],
  },

  // ---------------------------------------------------------------- extractors
  'extract-urls': {
    title: 'Extract Links and URLs from Text',
    about:
      'Paste an email, a chat export, page source or notes and get a clean list of every link in it. Addresses that start with http, https, ftp or www. are found. A full stop or bracket that belongs to the sentence is left out, and www. links get https:// in front so they can be clicked. Tick Only domains to see which sites a text points to, or choose CSV with counts to see how often each link appears.',
    steps: ['Paste the text or press Open to load a file, including HTML.', 'Keep Remove duplicates on for a list of different links.', 'Pick one per line, comma separated, JSON or CSV under Output as.', 'Copy or download the list.'],
    faq: [
      { q: 'Why was example.com not found?', a: 'A link needs http://, https://, ftp:// or www. in front. A bare domain could be the end of a sentence, so it is skipped.' },
      { q: 'Can it check whether the links work?', a: 'No, it only collects them and never opens an address.' },
      { q: 'Does it find links behind words, as in a web page?', a: 'Only if you paste the HTML source, where the full address is written in the code. Text copied from the screen contains just the words.' },
    ],
  },
  'extract-emails': {
    title: 'Extract Email Addresses from Text',
    about:
      'Collect every email address from a long thread, a document or an export. "Asha <asha@example.com>, ASHA@example.com" gives a single line, asha@example.com, because addresses are set to small letters and repeats are dropped. The list can be one per line, comma separated for a To field, JSON, or CSV with counts. Group by domain sorts them under their company or provider, largest group first.',
    steps: ['Paste your text or press Open to load a file.', 'Choose the format in Output as. Comma separated suits an email To field.', 'Tick Group by domain to see who belongs to the same organisation.', 'Copy or download the list.'],
    faq: [
      { q: 'Does it check that an address exists?', a: 'No. It finds text that looks like an address. A typing error such as gmial.com will be on the list.' },
      { q: 'Can it read addresses from a PDF or Word file?', a: 'Open such a file, copy its text and paste it here. The Open button reads plain text files only.' },
      { q: 'May I email everyone on the list?', a: 'Finding an address is not permission to use it. Many countries limit bulk mail to people who agreed to receive it.' },
    ],
  },
  'extract-hashtags': {
    title: 'Extract Hashtags from Text',
    about:
      'Pull the hashtags out of captions and posts to reuse them or compare them. Copy several captions, paste them together, and you get each tag once, with "#CSV" and "#csv" treated as the same. Switch off the # sign if a scheduling app wants plain words. CSV with counts shows how often each tag appears across all the captions, a quick way to see which tags an account really relies on.',
    steps: ['Paste one or more captions in the input.', 'Choose lines, commas, JSON or CSV with counts in Output as.', 'Untick Keep the # sign if you need plain words.', 'Copy the list.'],
    faq: [
      { q: 'Why is #2025 missing from the list?', a: 'A tag made only of digits is not a valid hashtag on most networks, so it is skipped. #Diwali2025 is found.' },
      { q: 'Why does #data-tools come out as #data?', a: 'A hyphen ends a hashtag, here and on the networks too. Use an underscore or join the words.' },
      { q: 'How do I paste the tags back in a caption?', a: 'The one per line list works as it is. If you want them on one line, run the list through Remove Line Breaks.' },
    ],
  },
  'extract-mentions': {
    title: 'Extract @Mentions and Usernames from Text',
    about:
      'Copy the comments under a giveaway post, paste them here and get a list of every @username. Repeats are removed with capital letters ignored, so a person who commented five times appears once. The full stop in "@asha_rao." is not taken as part of the name, and email addresses are not mistaken for handles. CSV with counts shows who was tagged most. From there you can shuffle the list to draw a winner.',
    steps: ['Paste the comments, posts or chat text.', 'Leave Remove duplicates on for one line per person.', 'Untick Keep the @ sign if you need bare usernames.', 'Copy the list, or choose CSV with counts for a spreadsheet.'],
    faq: [
      { q: 'Can it read the comments from a link?', a: 'No. Copy the comments from the page yourself and paste the text.' },
      { q: 'Which characters can a username have?', a: 'English letters, digits, underscores and dots inside the name, up to 40 characters. That covers Instagram and X handles.' },
    ],
  },
  'extract-numbers': {
    title: 'Extract Numbers from Text and Add Them Up',
    about:
      'Pull the figures out of a message, a bill or a report and add them up if you like. "Rent 12,500 and power 1,840.50" gives 12500 and 1840.50, and Append sum & average adds the total 14340.5 below. You can keep whole numbers only or decimals only, and remove the commas or keep them as written. It is a fast way to total amounts sent in a chat without typing each one into a calculator.',
    steps: ['Paste the text that contains the numbers.', 'Pick All numbers, Whole numbers only or Decimals only.', 'Tick Append sum & average to get the count, total, average, lowest and highest.', 'Copy the list or the total.'],
    faq: [
      { q: 'Does it read amounts written as 1,50,000?', a: 'Yes, as 150000, and 1,234,567 works too. In a list written without spaces, such as 10,20,300, untick the grouping option so that each number counts on its own.' },
      { q: 'Why are there negative numbers in my list?', a: 'A hyphen right before a digit is read as a minus sign, so a date like 2025-03-14 or a range like 10-12 gives negative values. Take those out before you use the sum.' },
      { q: 'Why is there more in the list than the amounts I wanted?', a: 'Every number counts, including dates, order numbers and list numbering. Paste only the part of the text with the amounts.' },
    ],
  },
  'extract-phone-numbers': {
    title: 'Extract Phone Numbers from Text',
    about:
      'Find contact numbers in emails, notes or a long chat. Forms such as 9820012345, +91 98200 12345, 098200-12345 and (020) 7946 0958 are recognised. Normalize strips the spaces and brackets so every entry is digits with an optional +, ready for a contacts sheet. Set Minimum digits to 10 to leave out short codes and PIN codes. Look through the result once, since an order number can look just like a phone number.',
    steps: ['Paste the text or press Open.', 'Set Minimum digits to 10 for Indian numbers.', 'Tick Normalize for plain digits with an optional +.', 'Check the list, then copy it or export it as CSV.'],
    faq: [
      { q: 'Why does the list contain things that are not contact numbers?', a: 'Any run of 7 to 15 digits, with spaces, dots or hyphens, can match. Order numbers, a 12 digit ID or a date like 14-03-2025 can slip in, so check before you call or import.' },
      { q: 'Does it add +91 to a ten digit number?', a: 'No, it keeps the digits that are in the text. 9820012345 and +91 98200 12345 are treated as two entries.' },
      { q: 'Can it tell me who a number belongs to?', a: 'No. It only copies out the numbers that are already in your text.' },
    ],
  },
  'markdown-link-extractor': {
    about:
      'Get an inventory of the links in a README, a wiki page or a set of docs. It finds normal links, images, reference links like [text][id], links in angle brackets and bare addresses, and tells you the text, the target, the type and the line number of each. Links inside code blocks are ignored, since they are examples. Export the list as CSV before a site move to see which addresses have to change.',
    steps: ['Paste your Markdown, or press Open to load an .md file.', 'Choose CSV, URLs only, Markdown list or JSON in Output.', 'Untick Include images or Include bare URLs to narrow the list.', 'Copy or download it.'],
    faq: [
      { q: 'Does it test the links for errors?', a: 'No, it lists them without opening them. Paste the URLs only output into a link checker for that.' },
      { q: 'Are links written as HTML included?', a: 'No, the address inside an <a> tag is skipped. For pages with a lot of HTML, URL Extractor is the better fit.' },
      { q: 'Are relative links such as ./docs/setup.md listed?', a: 'Yes, targets are shown exactly as written, including relative paths and #anchors.' },
    ],
  },

  // ---------------------------------------------------------------- markdown
  'markdown-editor': {
    faq: [
      { q: 'How do I save my document as a PDF?', a: 'Press PDF and choose "Save as PDF" in the print window. The page uses the formatted preview, not the Markdown source.' },
      { q: 'Where is my draft kept?', a: 'In this browser on this device. Clearing the browser data deletes it, so download the .md file for anything important.' },
      { q: 'Which kind of Markdown does it understand?', a: 'GitHub style: tables, task lists, strikethrough and fenced code blocks with colours, on top of the basic syntax.' },
    ],
  },
  'markdown-preview': {
    title: 'Markdown Viewer and Live Preview',
    about:
      'Someone sent you an .md file, or a chatbot gave you an answer full of ** and ##. Paste it here and read it as it was meant to look, with headings, lists, tables, task lists, quotes and coloured code. The source stays on one side and the page on the other, so you can fix a broken table and see the change at once. Any HTML in the text is made safe first, so scripts cannot run.',
    steps: ['Paste Markdown on the left, or press Open for an .md or .txt file.', 'Read the result in the Preview panel.', 'Tick Line breaks as <br> if single line breaks should show.'],
    faq: [
      { q: 'What is an .md file and how do I open it?', a: 'It is a plain text file with Markdown marks, often a README. Press Open, choose the file, and it is shown as a formatted page.' },
      { q: 'Why do two lines run together in the preview?', a: 'Markdown joins lines that have no blank line between them. Add an empty line, or tick Line breaks as <br>.' },
      { q: 'Why are some images missing?', a: 'An image with a relative path such as ./logo.png points to a file on the author\'s side. Images with a full web address load, if you are online.' },
    ],
  },
  'markdown-to-html': {
    about:
      'Write in Markdown, publish in HTML. The output is a clean snippet you can paste into a CMS, an email template or a web page. Tick Complete HTML page and you get a full document with its own styles, titled after your first heading, that opens in any browser. GitHub style tables, task lists and strikethrough are supported, headings get ids for links, and a preview under the code shows how it looks.',
    steps: ['Paste your Markdown or press Open to load a file.', 'Tick Complete HTML page for a file you can open or send by itself.', 'Untick Heading anchors if you do not want ids on headings.', 'Copy the code or download the .html file.'],
    faq: [
      { q: 'Can I keep HTML that is already in my Markdown?', a: 'Simple tags stay. Scripts, styles and forms are removed for safety.' },
      { q: 'Why does the snippet look plain on my site?', a: 'A snippet has no styles of its own, so your site decides how it looks. Use Complete HTML page if you want the styling included.' },
      { q: 'Are code blocks coloured in the output?', a: 'The code block and its language name are kept, but the colours are not written into the HTML. Add a syntax highlighter on your site for that.' },
    ],
  },
  'html-to-markdown': {
    about:
      'Move an article from a website or an old CMS into Markdown. Headings, bold, italic, links, images, lists, quotes, code blocks and tables are converted, while scripts, styles and embedded frames are dropped. You decide how the result looks: # or underlined headings, the bullet character, fenced or indented code, * or _ for italics. A long page shrinks to readable text that is easy to edit, to keep in version control or to give to an AI assistant.',
    steps: ['Paste the HTML source, or press Open to load an .html file.', 'Choose the heading, bullet, code and italic style you want.', 'Untick Keep images to leave pictures out.', 'Copy the Markdown or download converted.md.'],
    faq: [
      { q: 'How do I get the HTML of a web page?', a: 'Right click the page and choose View page source, or use Inspect to copy just the article element. Copying only the article avoids menus and footers.' },
      { q: 'What happens to colours, fonts and layout?', a: 'They are lost, because Markdown has no marks for them. The text inside is kept.' },
      { q: 'Do merged table cells survive?', a: 'No, Markdown tables cannot merge cells. The text lands in one cell and shorter rows are filled with empty cells.' },
    ],
  },
  'markdown-toc': {
    title: 'Markdown Table of Contents Generator',
    about:
      'A long README is easier to use with a list of its sections at the top. Paste the document and the tool reads its headings, indents them by level and links each one to the anchor that GitHub makes for it. A heading that appears twice gets -1 added, as GitHub does. Choose which levels to include, bullets or numbers, and the title. Text inside code blocks is ignored, so a # comment in a shell script does not end up in the list.',
    steps: ['Paste your Markdown or press Open to load the file.', 'Set From level and To level. H2 to H4 suits most READMEs.', 'Pick the list style, the indent and a title.', 'Copy the list, or tick the last option to get the whole document with it inserted.'],
    faq: [
      { q: 'How do I update the list after I add a section?', a: 'Tick Output the whole document with the TOC inserted. It writes <!-- toc --> markers, and next time the text between them is replaced.' },
      { q: 'Why does a link not jump to its section?', a: 'Other sites may build anchors in a different way from GitHub. Compare the link with the id on your own page and adjust it.' },
    ],
  },
  'markdown-formatter': {
    about:
      'Files edited by several people end up with mixed bullets, uneven tables and lists numbered 1, 1, 1. This tool brings them to one style. It uses a single bullet character, changes underlined headings to #, adds a missing space after #, counts ordered lists again, lines up table columns and reduces extra blank lines to one. Tabs become four spaces, but text inside fenced code blocks is not changed. Most fixes have their own switch, so you can keep the changes in your project small.',
    steps: ['Paste your Markdown or press Open.', 'Choose the bullet marker and untick any fix you do not want.', 'Copy the tidy version or download formatted.md.'],
    faq: [
      { q: 'Will formatting change how my page looks?', a: 'It should look the same, apart from places where the old Markdown was broken, such as #Heading without a space. Those start to work. A numbered list that began at 5 will start at 1, unless you untick Renumber ordered lists.' },
      { q: 'Why keep two spaces at the end of a line?', a: 'In Markdown, two trailing spaces mean a line break. They are kept by default, so untick that option only if yours are accidental.' },
      { q: 'Does it wrap long lines?', a: 'No, a paragraph typed as one long line stays one long line.' },
    ],
  },
  'markdown-diff': {
    title: 'Compare Two Markdown Files',
    about:
      'Compare two versions of a README or a documentation page by content, not by raw lines. The document is cut into blocks (headings, paragraphs, lists, code), and the rendered view shows added blocks in green and removed ones in red with a line through them. Someone who does not write Markdown can follow it. If you need the exact words, Source changes shows both files side by side with line numbers and marks each changed word.',
    steps: ['Put the old version on the left and the new one on the right, or use Open on each side.', 'Read Rendered changes for the overall picture.', 'Switch to Source changes to see the exact words that moved.'],
    faq: [
      { q: 'Why is a whole list shown as removed and added when I changed one item?', a: 'A list is one block, so any change in it marks all of it. Source changes shows which item is different.' },
      { q: 'Does a line that was only wrapped differently count as a change?', a: 'Not in the rendered view, where spaces and line breaks inside a block are ignored. Source changes does show it.' },
    ],
  },
  'markdown-table-generator': {
    about:
      'Typing a Markdown table by hand means counting pipes and dashes. Here you fill in a small grid and the code is written for you, padded so the columns line up. Copy cells from Excel or a spreadsheet, paste them into any cell, and the whole block is filled in. Set each column to left, centre or right. A pipe inside your text is escaped, so it does not break the table.',
    steps: ['Edit the sample grid, or paste cells copied from a spreadsheet into it.', 'Use Add row and Add column, and L, C or R above a column to align it.', 'To load a CSV, paste it under Import data and press Import.', 'Copy the Markdown, or tick Compact for shorter code.'],
    faq: [
      { q: 'How do I put a line break inside a cell?', a: 'Markdown tables have no line breaks, so a break in imported data becomes a space. On GitHub and many other sites you can type <br> in the cell.' },
      { q: 'Can I make a table without a header?', a: 'The format always needs a header row. Leave its cells empty if you do not want to show one.' },
      { q: 'Does the padding matter?', a: 'Only for people who read the source. Compact mode draws the same table with less code.' },
    ],
  },

  // ---------------------------------------------------------------- compare
  'text-diff': {
    title: 'Compare Two Texts: Text Diff Checker',
    faq: [
      { q: 'Can I compare two Word or PDF files?', a: 'Copy the text out of each file and paste it in the two boxes. The Open button reads plain text files, and formatting such as bold is not compared.' },
      { q: 'Why does every line show as changed?', a: 'The two texts probably differ in spaces or in capital letters. Tick Ignore whitespace, then Ignore case, and see what is left.' },
      { q: 'What is a unified patch?', a: 'It is the format programmers use to share changes, with a minus for old lines and a plus for new ones. Programs such as git apply can read it.' },
    ],
  },

  // ---------------------------------------------------------------- fancy text
  'fancy-text-generator': {
    title: 'Fancy Text and Stylish Font Generator',
    faq: [
      { q: 'Why do I see empty boxes instead of letters?', a: 'The device does not have a font with those characters. Older devices miss some styles, so pick a simple one such as bold or circled if many people will read it.' },
      { q: 'Does it work with Hindi letters?', a: 'Letter styles exist only for A to Z and some for digits. With Hindi text, use the decorated styles such as Sparkles, Stars or Flowers, which add symbols around it.' },
      { q: 'Will people find my profile if my name is in fancy letters?', a: 'Often not. Search treats these as different characters, so keep your real name in plain letters and style the bio.' },
    ],
  },
  'bold-text-generator': {
    about:
      'LinkedIn, X and an Instagram bio have no bold button. This tool gets around that with letters that are bold in themselves: type a line, click a style, paste it. There are eight versions, from serif and sans bold to bold italic, bold script, bold gothic, double-struck and white letters on black squares. Use it for one line, such as the headline of a post or a date, so that it stands out from the text around it.',
    faq: [
      { q: 'Do I need this for bold text in WhatsApp?', a: 'No. Put a star on each side of the words, like *hello*, and WhatsApp makes them bold. These letters help in places without such a shortcut, for example the About line.' },
      { q: 'Is bold text a problem for search or screen readers?', a: 'It can be. Screen readers may spell the letters out or skip them, and search does not match them with normal letters. Keep names, links and hashtags plain.' },
      { q: 'Why did my numbers stay normal in some styles?', a: 'Unicode has bold digits for only a few styles. Bold (serif), Bold (sans) and Double-struck convert digits as well.' },
    ],
  },
  'italic-text-generator': {
    about:
      'Make slanted letters for a book title, a quote or a quiet second line in a bio where the app offers no italics. Five styles are listed: serif italic, sans italic, bold italic in both forms, and cursive script. Sans italic comes closest to how most apps look, so it blends in best. The letters are separate Unicode characters, which is why they survive copy and paste without any formatting.',
    faq: [
      { q: 'How do I write italics in WhatsApp?', a: 'Put an underscore on each side, like _hello_. Use the letters from this page in places without that shortcut, such as a bio or a username.' },
      { q: 'Why are the digits not slanted?', a: 'Unicode has no italic digits, so numbers stay upright in every italic style.' },
    ],
  },
  'cursive-text-generator': {
    about:
      'Type a name or a short line and copy it in joined-looking script letters: 𝓁𝒾𝓀ℯ 𝓉𝒽𝒾𝓈. Bold script is the easiest to read on a small screen, the thin one looks finer, and two gothic styles are there for an old book look. Two decorated versions add stars or wings around the words. It suits bios, wedding captions, usernames and birthday wishes. The letters do not really join up the way handwriting does.',
    faq: [
      { q: 'Why do some letters look different from the rest?', a: 'In the thin script, letters such as B, E, H and e come from an older part of Unicode, and some fonts draw them in another weight. Bold cursive does not have this problem.' },
      { q: 'Can I use it for a tattoo or a logo?', a: 'Use it to try out an idea. What you see depends on the font of your device, so a designer should draw the final lettering.' },
      { q: 'Can I get cursive Hindi?', a: 'No, script letters exist only for A to Z. For handwritten Hindi, use Text to Handwriting, which makes an image.' },
    ],
  },
  'strikethrough-text': {
    about:
      'Cross out an old price, a finished task or a joke you half take back. The tool adds a thin line character to each letter, so the line travels with the text into apps that have no strikethrough button. Slash, underline, double underline, overline and wavy underline work the same way. Because the letters themselves do not change, digits and symbols can be struck out too, for example ₹999.',
    faq: [
      { q: 'Is there a shortcut in WhatsApp?', a: 'Yes, put a tilde on each side, like ~old price~. Copy from here when you need the line somewhere else, such as a bio or a post title.' },
      { q: 'How do I remove the line again?', a: 'Paste the text into Fancy Text to Plain Text with Remove lines & glitch marks ticked. The wavy underline is the one exception: it can stay under e, i and u.' },
      { q: 'Why is the line broken or a little off?', a: 'Each app draws the line with its own font. Gaps at spaces are normal, since spaces are not marked.' },
    ],
  },
  'upside-down-text': {
    about:
      'Turn a message on its head. Letters are replaced by characters that look rotated, and the order is reversed, so the line reads correctly when someone turns the screen around: "hello" becomes "ollǝɥ". A second card flips the letters but keeps the order, and a third gives mirror writing. Fun for captions, riddles, party invitations and game chat. Small letters look best, because some capitals have no good upside-down twin.',
    faq: [
      { q: 'How do I turn it back into normal text?', a: 'Use Fancy Text to Plain Text and tick The text is upside down. It puts the letters and their order right again.' },
      { q: 'Can I flip Hindi text?', a: 'No, there are no rotated Hindi letters in Unicode. Only the order would change, and the word becomes unreadable.' },
      { q: 'What is the card that says not reversed?', a: 'It flips each letter but leaves the first letter first. It is easier to read without turning the screen, but not truly upside down.' },
    ],
  },
  'small-caps-text': {
    title: 'Small Caps and Tiny Text Generator',
    about:
      'Small caps are capital shapes at the height of small letters: "ʜᴇʟʟᴏ". They look calm next to normal text, which is why they turn up in bios and usernames. This page also makes superscript letters (tiny and raised) and subscript letters (tiny and lowered), plus small caps between two decorative marks. All input becomes small caps, including your capitals, so type in any case you like.',
    faq: [
      { q: 'Why did some letters not change in subscript?', a: 'Unicode has only part of the alphabet in subscript. Letters such as b, c, d and f do not exist there and stay normal.' },
      { q: 'Is this the right way to write H₂O or x²?', a: 'It works for digits, but a whole word is changed at once. Subscript & Superscript Generator is made for formulas and converts only the parts that need it.' },
    ],
  },
  'bubble-text': {
    about:
      'Put every letter in its own circle or box. Choose open bubbles Ⓐ, black bubbles 🅐, outlined squares 🄰, black squares 🅰, letters in brackets ⒜, or the blue letters that flags are made from. Open bubbles keep small and capital letters apart. The black and square versions exist only as capitals, so your text is changed to capitals first. Good for numbered points, initials in a profile and playful titles.',
    faq: [
      { q: 'Why do some squares appear in red?', a: 'A, B and O in black squares, and P for parking, are also emoji. Many devices draw them in colour while the other letters stay black.' },
      { q: 'Can I put numbers in circles?', a: 'Yes, digits 0 to 9 work in both bubble styles. A number like 12 becomes two circles, ① and ②, and not one.' },
      { q: 'Why did my letters turn into a flag?', a: 'Two regional letters side by side can form a country flag. An invisible space is added between them here to stop that, but some apps remove it.' },
    ],
  },
  'fancy-to-plain-text': {
    title: 'Convert Fancy Fonts to Normal Text',
    about:
      'Job applications, product names and usernames sometimes arrive in letters like 𝐁𝐨𝐥𝐝 or Ⓑⓤⓑⓑⓛⓔ. They look fine but cannot be searched, sorted or read out properly. Paste them here and you get ordinary letters back, from bold, italic, script, gothic, bubble, square, small caps, superscript and wide styles. Strikethrough lines and glitch marks are removed too. Tick the first option for text that was written upside down.',
    faq: [
      { q: 'Will it remove real accents, as in café?', a: 'No, é and ñ stay, also in text that was struck through or underlined. In glitch text with piles of marks on a letter, all marks on it go, a real accent included.' },
      { q: 'Why is my text now all in small letters?', a: 'Some styles, such as small caps and black squares, have only one set of letters. They come back as small letters, because the original case is not known.' },
      { q: 'Does it work on a photo of fancy text?', a: 'No, it needs text you can select and copy. Text inside an image has to be read with an OCR tool first.' },
    ],
  },
  'invisible-character': {
    title: 'Invisible Character: Copy Blank Text',
    about:
      'Some apps will not let you send an empty message or save an empty name. They usually accept a character that takes up space but shows nothing. This page lists 15 of them with a note on each: Hangul Filler for names, Braille Blank for empty lines in a bio, Zero Width Space for breaking long words. A checker below does the opposite job and finds hidden characters in text you received.',
    faq: [
      { q: 'Which one should I try first?', a: 'Hangul Filler (U+3164). It is treated as a letter, so many apps accept it as a name. If it is refused, try Braille Blank.' },
      { q: 'How do I make a longer empty message?', a: 'Set Copies to the number you want before you click a card. All of them are copied together.' },
      { q: 'Can hidden characters cause trouble?', a: 'Yes. In a password, a code or a file name they make two texts differ although they look the same. Paste the text in the checker and copy the version without them.' },
    ],
  },

  // ---------------------------------------------------------------- generators & misc
  'lorem-ipsum': {
    about:
      'Designers fill a layout with dummy text so people look at the design and do not start reading. Generate 1 to 50 paragraphs, sentences, words or list items, in short, medium or long sentences. Besides the classic Latin there is office jargon, tech jargon and Hindi in Devanagari, which is worth using if the real page will be in Hindi, since the letters are taller and lines break differently. Output can be plain text or wrapped in HTML tags.',
    faq: [
      { q: 'What does lorem ipsum mean?', a: 'Nothing as it stands. It is a scrambled piece of a Latin text by Cicero and has been used as filler by printers for a long time.' },
      { q: 'How do I get text for a list or a menu?', a: 'Choose List items. With Wrap in HTML tags on you get a full <ul> list, otherwise lines that start with a hyphen.' },
      { q: 'Should I leave it on a finished page?', a: 'No. Search your site for "lorem" before launch, because forgotten filler looks unfinished to visitors.' },
    ],
  },
  'text-to-speech': {
    about:
      'Hear any text read aloud by the voices already on your device. The current word is highlighted as it is spoken, which helps with learning pronunciation, following a long article or proofreading: your ear catches a missing word that your eye skips. Speed goes from half to double, and pitch and volume can be changed as well. Which languages you get depends on your system. Voices marked (online) come from your browser maker and may send the text to its service.',
    faq: [
      { q: 'Can I download the speech as an MP3?', a: 'No. The speech engine in browsers plays sound but does not hand over a file.' },
      { q: 'How do I add a Hindi voice?', a: 'Install the Hindi speech or language pack in the settings of your device, then reload this page. If a Hindi voice is present, the note under the voice list says so.' },
      { q: 'Why does it read my Hindi text badly or skip it?', a: 'An English voice cannot read Devanagari. Choose Hindi under Language first, then pick one of its voices.' },
    ],
  },
  'typing-speed-test': {
    about:
      'Type a passage against the clock and see your speed and accuracy change live. Tests last 15, 30, 60 or 120 seconds, with short passages or a stream of common words. Five characters count as one word and only correct ones add to your score, so fast but wrong typing does not help. Afterwards you see the number of mistakes, your raw speed and a line showing how your pace held up. Your best result is remembered in this browser. All texts are in English.',
    faq: [
      { q: 'What is a good typing speed?', a: 'Around 40 words a minute is a common average, and 60 or more is comfortable for office work. Accuracy of 95 percent or better matters just as much.' },
      { q: 'What is the difference between WPM and raw WPM?', a: 'Raw speed counts all the text you typed, mistakes included. WPM counts only correct characters, so the gap between the two shows what mistakes cost you.' },
      { q: 'Do corrected mistakes still count?', a: 'A corrected letter counts towards your speed, but the slip stays in the accuracy figure. That is why accuracy can be below 100 percent with no error left on screen.' },
    ],
  },
  'text-to-handwriting': {
    about:
      'Type a letter, notes or a practice page and see it written by hand on A4 paper. There are two handwriting styles, five ink colours plus your own, and ruled, old yellow, grid or plain pages. Messiness moves and tilts the words a little so that lines do not look printed, and New variation changes that pattern. Hindi text is written in a matching Devanagari hand. Long text continues on new numbered pages, up to 50.',
    faq: [
      { q: 'Can I use my own handwriting?', a: 'No, the two built-in styles are fixed. You can bring the look closer to yours with size, line spacing, messiness and ink.' },
      { q: 'Does it look real enough for an assignment?', a: 'The same letter always has the same shape, so a careful reader can tell. If your teacher asked for handwritten work, check that a typed version is accepted.' },
      { q: 'Will it print at the right size?', a: 'Yes, the PDF pages are A4. Print at 100 percent or "actual size" to keep the ruled lines at the spacing you chose.' },
    ],
  },
  'text-encoding-fixer': {
    title: 'Fix Garbled Text and Weird Characters',
    about:
      'If a file shows â€™ where an apostrophe should be, Ã© for é, or à¤¨ for a Hindi letter, the text was saved in UTF-8 and opened as Windows-1252 or Latin-1. This tool reverses that step, even when it happened two or three times. It scores each possible repair by how many garbled groups are left, shows the best one and lists the others with a Use button. "â‚¹500 cafÃ©" comes back as "₹500 café".',
    steps: ['Paste the garbled text, or press Open to load the file.', 'Read the repaired text and the note on which mix-up was found.', 'If it still looks wrong, press Use on another card under Other possible repairs.', 'Copy the repaired text and save it as UTF-8.'],
    faq: [
      { q: 'Can it bring back text that shows � or ????', a: 'No. Those signs mean the original character has already been thrown away. Go back to the source file and open it again with the right encoding.' },
      { q: 'How do I stop Excel from garbling a CSV?', a: 'Import the file through the Data tab and choose UTF-8, or save the CSV with a UTF-8 BOM so that Excel recognises it when you double click.' },
      { q: 'Does it repair text in old Hindi fonts like Kruti Dev?', a: 'No, that is a different problem. Those fonts use English letters drawn as Hindi, and they need a font converter.' },
    ],
  },

  // ---------------------------------------------------------------- titles only
  'double-struck-text': { title: 'Blackboard Bold (Double-Struck) Letters' },
  'gothic-text': { title: 'Gothic Font Generator: Old English Text' },
  'wide-text': { title: 'Vaporwave Text Generator (Wide Letters)' },
  'comma-separator': { title: 'Column to Comma Separated List Converter' },
  'add-prefix-suffix': { title: 'Add Text to the Start or End of Each Line' },
  'text-wrap': { title: 'Wrap Text at a Fixed Line Length' },
  'text-truncate': { title: 'Shorten Text to a Character Limit' },
  'text-to-emoji': { title: 'Emoji Translator: Text to Emoji' },
  'cliche-checker': { title: 'Find Clichés and Jargon in Your Writing' },
  'bracket-pairs-checker': { title: 'Bracket Checker: Find Missing Brackets' },
  'invisible-character-detector': { title: 'Find Hidden Characters in Text' },
  'kaomoji-picker': { title: 'Kaomoji: Japanese Emoticons to Copy' },
  'cover-text-hidden-message': { title: 'Hide a Secret Message in Text' },
  'notes-pad': { title: 'Online Notepad with Autosave' },
  'speech-notes': { title: 'Voice Typing: Speech to Text Notes' },
  'reverse-words': { title: 'Reverse the Order of Words in Text' },
} satisfies SeoFile;
