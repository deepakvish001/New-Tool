import type { SeoFile } from '../types';

export default {
  'double-struck-text': {
    steps: [
      'Type letters such as N, Z, Q, R or a whole word in the Input box.',
      'Leave "Convert numbers too" on for 𝟙𝟚𝟛, or switch it off to keep plain digits.',
      'Press Copy above the Output box and paste the letters into your notes, chat or bio.',
    ],
    faq: [
      { q: 'Is this a font?', a: 'No. These are separate Unicode characters, so they keep their look when you paste them. Screen readers may read them badly, so avoid them for important information.' },
      { q: 'How do I type the real numbers symbol ℝ?', a: 'Type a capital R here and copy the result. In Word, type 211D and press Alt+X. In HTML, write &#8477;.' },
    ],
    more: [
      {
        h: 'Number set symbols and their Unicode codes',
        p: [
          'In Word you can type the code after U+ and press Alt+X. In LaTeX the same letters come from \\mathbb, for example \\mathbb{R}. Seven capitals (C, H, N, P, Q, R and Z) were added to Unicode years before the rest, which is why their codes are far apart from the other letters.',
        ],
        table: {
          head: ['Symbol', 'Meaning', 'Code'],
          rows: [
            ['ℕ', 'Natural numbers', 'U+2115'],
            ['ℤ', 'Integers, from German Zahlen', 'U+2124'],
            ['ℚ', 'Rational numbers, Q for quotient', 'U+211A'],
            ['ℝ', 'Real numbers', 'U+211D'],
            ['ℂ', 'Complex numbers', 'U+2102'],
            ['ℍ', 'Quaternions, after Hamilton', 'U+210D'],
            ['ℙ', 'Prime numbers or probability', 'U+2119'],
          ],
        },
      },
    ],
  },
  'gothic-text': {
    steps: [
      'Type a name or a short line in the Input box.',
      'Set Weight to Regular or Bold.',
      'Pick a Decoration such as † text † if you want a frame, or leave it on None.',
      'Press Copy and paste the gothic letters into your bio, game name or design.',
    ],
    faq: [
      { q: 'Why are numbers and accented letters unchanged?', a: 'Unicode has gothic versions only for the letters A to Z. Numbers, punctuation and letters such as é stay normal.' },
      { q: 'Can I use gothic letters in a username?', a: 'It depends on the app. Many display names accept them, but login names on most sites allow only plain letters, digits and a few signs. If the app shows an error, use the gothic text in the display name or bio instead.' },
    ],
    more: [
      {
        h: 'Gothic letters that people misread',
        p: [
          'Fraktur follows shapes that readers of modern print no longer know. Check names before you order a tattoo or a T-shirt, because a wrong reading is easy.',
        ],
        table: {
          head: ['Letter', 'Gothic', 'Often read as'],
          rows: [
            ['A', '𝔄', 'U'],
            ['B', '𝔅', 'V'],
            ['K', '𝔎', 'R'],
            ['S', '𝔖', 'G'],
            ['V', '𝔙', 'B'],
            ['k', '𝔨', 't'],
            ['x', '𝔵', 'r'],
          ],
        },
      },
      {
        h: 'Fraktur in mathematics',
        p: [
          'The same characters have a serious use. ℜ and ℑ stand for the real and imaginary part of a complex number, 𝔤 names a Lie algebra and 𝔭 a prime ideal. "Happy Diwali" becomes ℌ𝔞𝔭𝔭𝔶 𝔇𝔦𝔴𝔞𝔩𝔦 in Regular and 𝕳𝖆𝖕𝖕𝖞 𝕯𝖎𝖜𝖆𝖑𝖎 in Bold.',
        ],
      },
    ],
  },
  'leet-speak': {
    title: 'Leet Speak Converter (1337) with Decoder',
    steps: [
      'Write your text in the Input box.',
      'Choose Basic, Medium or Advanced under Level.',
      'To read leet that someone sent you, paste it and choose Decode.',
      'Copy the converted line from the Output box.',
    ],
    faq: [
      { q: 'Does leet make a password safe?', a: 'No. Password crackers try these swaps automatically, so "p4ssw0rd" is almost as weak as "password". Use a long random password instead.' },
      { q: 'How do I translate leet back to normal text?', a: 'Choose Decode. "h4x0r" becomes "haxor" and "l33t 5p34k" becomes "leet speak". Words made only of digits, such as 1337 or 2026, are left alone, because they may be real numbers.' },
    ],
    more: [
      {
        h: 'Leet alphabet by level',
        p: [
          'The word leet comes from "elite", and 1337 is its spelling in numbers. In Medium both i and l turn into 1, so a decoder has to guess between them.',
        ],
        table: {
          head: ['Letter', 'Basic', 'Medium', 'Advanced'],
          rows: [
            ['A', '4', '4', '4'],
            ['B', 'B', '8', '8'],
            ['E', '3', '3', '3'],
            ['G', 'G', '9', '6'],
            ['I', '1', '1', '!'],
            ['K', 'K', 'K', '|<'],
            ['M', 'M', 'M', '|\\/|'],
            ['O', '0', '0', '0'],
            ['S', '5', '5', '$'],
            ['T', '7', '7', '7'],
            ['Z', 'Z', '2', '2'],
          ],
        },
      },
    ],
  },
  'mirror-text': {
    steps: [
      'Type the words in the Input box.',
      'Keep "Use mirrored letter shapes" and "Reverse the letter order" on for full mirror writing.',
      'Copy the Output for chats, or look at the true mirror image below it when you need an exact picture.',
    ],
    faq: [
      { q: 'Why do some letters look the same or slightly wrong?', a: 'Letters such as A, H and T are symmetrical, so they do not change. For a few others Unicode has no true mirror image, so the closest looking letter from another alphabet is used.' },
      { q: 'What is the difference between mirror text and reverse text?', a: 'Reverse text only changes the order of the letters: "Riya" becomes "ayiR". Mirror text also flips the shape of each letter, so a real mirror turns it back into normal writing.' },
    ],
    more: [
      {
        h: 'Letters in mirror writing',
        p: [
          'A, H, I, M, O, T, U, V, W, X and Y look the same on both sides, which is why TOMATO still reads well in a mirror when it is written from top to bottom. Other letters swap places or need a stand-in.',
        ],
        table: {
          head: ['Letter', 'Mirrored', 'Where it comes from'],
          rows: [
            ['b and d', 'd and b', 'They swap'],
            ['p and q', 'q and p', 'They swap'],
            ['E', 'Ǝ', 'Capital turned E'],
            ['R', 'Я', 'Cyrillic letter ya'],
            ['N', 'И', 'Cyrillic letter i'],
            ['a', 'ɒ', 'Phonetic letter'],
          ],
        },
      },
      {
        h: 'Mirror printing for T-shirts and vehicles',
        p: [
          'Iron-on transfer sheets must be printed in reverse. Unicode letters are only look-alikes, so use the panel "True mirror image" for that and take a screenshot of it. AMBULANCE on the front of a van works on the same idea: drivers ahead read it correctly in the rear-view mirror.',
        ],
      },
    ],
  },
  'nato-phonetic': {
    steps: [
      'Set Direction to "Text → NATO" and type the code, name or email address.',
      'Under Numbers choose Normal or Radio, and set the Separator to a space, a dash or a new line.',
      'Turn on "Say Capital before capital letters" for passwords.',
      'Read the Output aloud, or open "Full alphabet" to see all 26 words.',
    ],
    faq: [
      { q: 'Why is it "Alfa" and not "Alpha"?', a: 'The official ICAO and NATO spelling is Alfa, because "ph" is not read as "f" in every language. When you convert back to letters, both spellings work.' },
      { q: 'What are the 26 NATO code words?', a: 'Alfa, Bravo, Charlie, Delta, Echo, Foxtrot, Golf, Hotel, India, Juliett, Kilo, Lima, Mike, November, Oscar, Papa, Quebec, Romeo, Sierra, Tango, Uniform, Victor, Whiskey, X-ray, Yankee and Zulu.' },
    ],
    more: [
      {
        h: 'How to spell a PNR or booking code on the phone',
        p: [
          'The code K7BD29 is spoken as "Kilo Seven Bravo Delta Two Nine". With Radio numbers it becomes "Kilo Seven Bravo Delta Too Niner". Say each word slowly, and let the other side read the code back. Spell the surname the same way, since Rao and Roy sound close on a bad line.',
        ],
      },
      {
        h: 'Radio pronunciation of numbers',
        p: [
          'Pilots change the numbers that are easy to mishear. Nine gets a second syllable so that it does not sound like five or the German "nein".',
        ],
        table: {
          head: ['Digit', 'Spoken', 'Digit', 'Spoken'],
          rows: [
            ['1', 'Wun', '6', 'Six'],
            ['2', 'Too', '7', 'Seven'],
            ['3', 'Tree', '8', 'Ait'],
            ['4', 'Fower', '9', 'Niner'],
            ['5', 'Fife', '0', 'Zero'],
          ],
        },
      },
    ],
  },
  'pig-latin': {
    steps: [
      'Type or paste English text in the Input box.',
      'Under "Words starting with a vowel end in" pick -way, -yay or -ay.',
      'Read or copy the Pig Latin sentence in the Output box.',
    ],
    faq: [
      { q: 'How are words with "qu" handled?', a: 'The letters "qu" move together, so "quick" becomes "ickquay" and "square" becomes "aresquay".' },
      { q: 'How do you say "I eat an egg" in Pig Latin?', a: 'With the -way ending it is "Iway eatway anway eggway". With -yay it is "Iyay eatyay anyay eggyay". Every word starts with a vowel, so no letters move.' },
    ],
    more: [
      {
        h: 'Pig Latin examples',
        p: [
          'A y counts as a consonant at the start of a word and as a vowel inside it. That is why "yellow" moves its y, while "my" and "rhythm" stop at the y in the middle or at the end.',
        ],
        table: {
          head: ['English', 'Pig Latin', 'What moves'],
          rows: [
            ['hello', 'ellohay', 'h'],
            ['school', 'oolschay', 'sch'],
            ['please', 'easeplay', 'pl'],
            ['quiet', 'ietquay', 'qu'],
            ['rhythm', 'ythmrhay', 'rh'],
            ['yellow', 'ellowyay', 'y'],
            ['my', 'ymay', 'm'],
            ['apple', 'appleway', 'Nothing, vowel first'],
            ['Tuesday', 'Uesdaytay', 'T, and the capital stays in front'],
          ],
        },
      },
    ],
  },
  'reverse-text': {
    title: 'Reverse Text: Write Letters and Words Backwards',
    steps: [
      'Paste your text in the Input box, or press Open to load a file.',
      'Choose "Letters in each line", "Whole text" or "Letters in each word" under Reverse.',
      'Copy the backwards text from the Output box.',
    ],
    faq: [
      { q: 'How do I get the original text back?', a: 'Press the "Use output as input" button with the same setting. Reversing twice returns the original text.' },
      { q: 'Is backwards text the same as upside-down text?', a: 'No. Reversed text uses the same normal letters in the opposite order. Upside-down text also replaces every letter with a rotated look-alike.' },
    ],
    more: [
      {
        h: 'Three ways to reverse text',
        p: [
          'The input here has two lines, "Good morning" and "Mumbai 2026". "Whole text" also swaps the order of the two lines.',
        ],
        table: {
          head: ['Reverse setting', 'First line', 'Second line'],
          rows: [
            ['Letters in each line', 'gninrom dooG', '6202 iabmuM'],
            ['Whole text', '6202 iabmuM', 'gninrom dooG'],
            ['Letters in each word', 'dooG gninrom', 'iabmuM 6202'],
          ],
        },
      },
      {
        h: 'Hindi words and palindromes',
        p: [
          'In Devanagari a vowel sign belongs to its consonant, so नमस्ते turns into स्तेमन and the signs stay on the right letters. The tool is also a quick palindrome check: "malayalam" comes out unchanged. For a phrase, remove spaces and capitals first, or it will not match.',
        ],
      },
    ],
  },
  'reverse-words': {
    title: 'Reverse Word Order in a Sentence or List',
    steps: [
      'Paste sentences or a list of names in the Input box.',
      'Pick "Each line", "Each sentence" or "The whole text".',
      'Tick "Fix the capital letter at the start" for normal sentences.',
      'Copy the result, or press the arrows button to reverse it once more.',
    ],
    faq: [
      { q: 'What happens to punctuation?', a: 'In sentence mode the final full stop, question mark or exclamation mark stays at the end. Commas stay attached to the word they follow.' },
      { q: 'How do I change "Last First" names to "First Last"?', a: 'Paste one name per line and use "Each line". Names with two words swap correctly. A middle name moves too: "Rao Asha Devi" becomes "Devi Asha Rao", so check names with three words by hand.' },
    ],
    more: [
      {
        h: 'Word order before and after',
        p: [
          'The last row shows why names need one name per line: with "Each line", every row is turned around on its own.',
        ],
        table: {
          head: ['Setting', 'Input', 'Result'],
          rows: [
            ['Each line', 'the order of words changes', 'changes words of order the'],
            ['Each sentence', 'I like tea. You like coffee.', 'tea like I. coffee like You.'],
            ['The whole text', 'I like tea. You like coffee.', 'coffee. like You tea. like I'],
            ['Each line', 'Sharma Priya', 'Priya Sharma'],
          ],
        },
      },
      {
        h: 'Capital letters after reversing',
        p: [
          '"The dog bit the man" gives "man the bit dog The". With "Fix the capital letter at the start" on, you get "Man the bit dog the". The word I keeps its capital wherever it lands. Commas travel with their word, so "Hello, Riya" becomes "Riya Hello," and needs a small fix.',
        ],
      },
    ],
  },
  'square-text': {
    title: 'Square Text Generator: Letters in Boxes',
    steps: [
      'Type a short word in the Input box.',
      'Choose "🅂 Outline", "🆂 Filled" or "Emoji letters" under Style.',
      'Tick "Space between letters" if the boxes touch or turn into flags.',
      'Copy the squares and paste them into your post.',
    ],
    faq: [
      { q: 'Why do two emoji letters turn into a flag?', a: 'Flags are made from pairs of these letters, for example I and N make the Indian flag. The tool adds an invisible separator to prevent this. If an app removes it, turn on "Space between letters".' },
      { q: 'Does square text use up more characters on X?', a: 'Yes. X counts each boxed letter as two characters, so a 20-letter line uses 40 of the 280 in a normal post.' },
    ],
    more: [
      {
        h: 'Square letter styles compared',
        p: [
          'The word "Sale 50%" in the three styles. The digits stay plain in all of them.',
        ],
        table: {
          head: ['Style', 'Result', 'Good for'],
          rows: [
            ['Outline', '🅂🄰🄻🄴 50%', 'Headings and bios on a light background'],
            ['Filled', '🆂🅰🅻🅴 50%', 'Short labels that must stand out'],
            ['Emoji letters', '🇸 🇦 🇱 🇪 50%', 'Chats that show colour emoji'],
          ],
        },
      },
      {
        h: 'Why A, B, O and P may turn red',
        p: [
          'The filled letters 🅰, 🅱, 🅾 and 🅿 are also emoji for blood groups and parking. Many phones draw these four in colour, while the letters around them stay black. A word with a mix, such as "PARTY", then looks uneven. Outline letters do not have this problem.',
        ],
      },
    ],
  },
  'subscript-superscript': {
    steps: [
      'Pick a mode under Convert, for example "Chemical formulas (H2O → H₂O)".',
      'Type the formula. Use ^ for a power and _ for an index, and put several characters in braces: x^{10}.',
      'Check the note below the output for letters that could not be changed.',
      'Copy the result into your document, chat or file name.',
    ],
    faq: [
      { q: 'Why do some letters not change?', a: 'Unicode has all digits, but only some letters. For example, there is no subscript b, c or d. Letters without a small version are left as they are and listed under the result.' },
      { q: 'How do I write m² or cm³?', a: 'Type m^2 or cm^3 and copy the Output. On Windows you can also hold Alt and type 0178 for ² or 0179 for ³ on the number pad.' },
    ],
    more: [
      {
        h: 'Common formulas to copy',
        p: [
          'Type the left column with "Chemical formulas" selected. Digits in front of a formula stay large, as they should.',
        ],
        table: {
          head: ['You type', 'You get', 'Name'],
          rows: [
            ['H2O', 'H₂O', 'Water'],
            ['CO2', 'CO₂', 'Carbon dioxide'],
            ['H2SO4', 'H₂SO₄', 'Sulphuric acid'],
            ['Ca(OH)2', 'Ca(OH)₂', 'Slaked lime'],
            ['C6H12O6', 'C₆H₁₂O₆', 'Glucose'],
            ['SO4^2-', 'SO₄²⁻', 'Sulphate ion'],
            ['cm^3', 'cm³', 'Cubic centimetre'],
            ['10^{-3}', '10⁻³', 'One thousandth'],
          ],
        },
      },
      {
        h: 'Letters that have no small form',
        p: [
          'As subscripts only a, e, h, i, j, k, l, m, n, o, p, r, s, t, u, v and x exist. As superscripts every small letter works, but the capitals C, F, Q, S, X, Y and Z do not.',
        ],
      },
    ],
  },
  'text-to-emoji': {
    steps: [
      'Type an English sentence in the Input box.',
      'Under Style choose "Add after words", "Replace words" or "Emoji letters".',
      'Look at "Emoji added" to see how many words matched.',
      'Copy the text and delete any emoji you do not want.',
    ],
    faq: [
      { q: 'Why do some words get no emoji?', a: 'Only words in the built-in list are matched, and a word must be a complete match. That keeps odd results, such as a cat inside "catalogue", out of your text.' },
      { q: 'Which style should I use for a caption?', a: '"Add after words" is the safest, because everyone can still read the sentence. "Replace words" works as a guessing game. Screen readers say the name of every emoji aloud, so a few are enough.' },
    ],
    more: [
      {
        h: 'The three emoji styles side by side',
        p: [
          'The input is "Happy birthday, cake and coffee at 5". "And", "at" and "5" have no picture in the first two styles, so they stay as text.',
        ],
        table: {
          head: ['Style', 'Output'],
          rows: [
            ['Add after words', 'Happy 😊 birthday 🎂, cake 🍰 and coffee ☕ at 5'],
            ['Replace words', '😊 🎂, 🍰 and ☕ at 5'],
            ['Emoji letters', '🇭 🇦 🇵 🇵 🇾 and so on, and 5️⃣ for the digit'],
          ],
        },
      },
      {
        h: 'Which words are recognised',
        p: [
          'The list holds 515 English words, among them rain 🌧️, train 🚆, cricket 🏏, chai 🍵, mango 🥭, diwali 🪔 and rickshaw 🛺. Plurals and forms with -ing or -ed count too, so "books", "running" and "loved" all match. Hindi words in Devanagari are not in the list.',
        ],
      },
    ],
  },
  'wide-text': {
    steps: [
      'Type a word or a short title in the Input box.',
      'Choose Ｆｕｌｌｗｉｄｔｈ, S p a c e d or Both under Style.',
      'For the spaced styles, set "Spaces between letters" from 1 to 5.',
      'Tick UPPERCASE for the typical vaporwave look, then copy.',
    ],
    faq: [
      { q: 'Which style is easier to search for?', a: 'Neither is found by a normal search in many apps, because the characters or spaces differ from the plain word. Keep names and hashtags that people should find in normal text.' },
      { q: 'How do I turn wide text back into normal letters?', a: 'Paste it into the Fancy Text to Plain Text tool on this site. For the spaced style, delete the extra spaces with find and replace.' },
    ],
    more: [
      {
        h: 'Fullwidth, spaced and both',
        p: [
          'The input is "Lo-fi 1995". Digits and punctuation get wide forms as well, and the space becomes an ideographic space, which is as wide as one Chinese character.',
        ],
        table: {
          head: ['Style', 'Output'],
          rows: [
            ['Fullwidth', 'Ｌｏ－ｆｉ　１９９５'],
            ['Spaced, gap 1', 'L o - f i   1 9 9 5'],
            ['Both, uppercase', 'Ｌ Ｏ － Ｆ Ｉ'],
          ],
        },
      },
      {
        h: 'Where wide letters cause trouble',
        p: [
          'X counts a fullwidth letter as two characters. A web address or email in wide letters does not work as a link. Password and username fields usually reject them, although they look like normal letters. Fullwidth letters also take about twice the space of normal ones, so a long line wraps early on phones.',
        ],
      },
    ],
  },
  'zalgo-text': {
    steps: [
      'Keep Mode on "Create glitch text" and type a short phrase.',
      'Move "Marks above" and "Marks below" until it looks right.',
      'Drag Variation to get another random pattern with the same strength.',
      'Compare "Output characters" with the limit of your app, then copy.',
    ],
    faq: [
      { q: 'Why is my glitch text cut off or refused?', a: 'Every mark counts as a character, so a short word can use up a character limit. Some apps also limit or remove stacked marks. Lower the sliders if that happens.' },
      { q: 'Can Zalgo text damage a phone or app?', a: 'No. It is ordinary text with many accents. Very long glitch lines can make a chat slow to draw or cover messages above it, so keep them short in groups.' },
    ],
    more: [
      {
        h: 'How many characters glitch text needs',
        p: [
          'Measured with "Haunted house", which has 13 characters, and "Marks through the letters" switched on. The strength is random within each letter, so your count differs a little with other words or another Variation.',
        ],
        table: {
          head: ['Marks above and below', 'Characters in the result'],
          rows: [
            ['0 (lines through off)', '13'],
            ['2', '64'],
            ['6 (default)', '144'],
            ['20 (maximum)', '400'],
          ],
        },
      },
      {
        h: 'How to remove Zalgo marks',
        p: [
          'Switch Mode to "Clean glitch text" and paste the broken line. Letters with a pile of marks go back to their plain form. A normal accent survives, so "café naïve" stays as it is. The tool drops the marks of any letter that carries more than two of them.',
        ],
      },
    ],
  },
  'add-prefix-suffix': {
    title: 'Add Prefix and Suffix to Each Line of Text',
    steps: [
      'Paste your list in the Input box, one item per line.',
      'Set Action to Add or Remove.',
      'Fill in "Prefix (start)" and "Suffix (end)". Write {n} where the line number should go.',
      'Copy the lines or press Download for a text file.',
    ],
    faq: [
      { q: 'How do I wrap every line in quotes or tags?', a: 'Put the opening part in Prefix and the closing part in Suffix, for example <li> and </li>.' },
      { q: 'Can I add a tab or a line number?', a: 'Yes. Type \\t for a tab and {n} for the number. A prefix of {n}\\t gives two columns that you can paste into Excel.' },
    ],
    more: [
      {
        h: 'Prefix and suffix examples',
        p: [
          'Each row uses a list with one item per line. The second row counts the lines, and the last row needs "Apply to" set to "Each word".',
        ],
        table: {
          head: ['Task', 'Prefix', 'Suffix', 'Result'],
          rows: [
            ['Links from words', 'https://example.com/tag/', '/', 'https://example.com/tag/goa/'],
            ['Numbered file names', '{n}_', '.jpg', '1_photo-one.jpg'],
            ['HTML list items', '<li>', '</li>', '<li>photo-one</li>'],
            ['Email addresses', '(empty)', '@example.com', 'asha@example.com'],
            ['Hashtags', '#', '(empty)', '#red #blue'],
          ],
        },
      },
      {
        h: 'Remove a prefix from every line',
        p: [
          'Switch Action to Remove and enter https:// as the prefix. "https://a.com" becomes "a.com". Lines that do not start with the prefix are not touched. The suffix works the same way: enter .jpg to cut the ending from a list of file names.',
        ],
      },
    ],
  },
  'alphabetize-names': {
    steps: [
      'Paste one name per line in the Input box.',
      'Choose Last name or First name under "Sort by".',
      'Pick a style under "Write names as", for example "Last, First".',
      'Turn on "Add letter headings" for a directory with A, B, C sections, then copy.',
    ],
    faq: [
      { q: 'What about names where the family name comes first?', a: 'Write them with a comma, for example "Zhang, Wei". The part before the comma is always used as the last name.' },
      { q: 'How are names like van Beethoven or de Souza sorted?', a: 'With "Keep van, de, bin with the last name" on, they go under V and D. Turn it off to sort them under B and S, as many library catalogues do.' },
    ],
    more: [
      {
        h: 'How full names are sorted',
        p: [
          'The list is sorted by last name, then by first name when two people share it. "Drop titles (Dr., Mr.)" was on for the right column.',
        ],
        table: {
          head: ['Name as typed', 'Sorted under', 'Written as Last, First'],
          rows: [
            ['Smt. Leela Devi', 'D', 'Devi, Leela'],
            ['Iyer, Meera', 'I', 'Iyer, Meera'],
            ['Martin Luther King Jr.', 'K', 'King, Martin Luther Jr.'],
            ['Ravi Kumar', 'K', 'Kumar, Ravi'],
            ['Madonna', 'M', 'Madonna'],
            ['Dr. Asha Rao', 'R', 'Rao, Asha'],
            ['Ludwig van Beethoven', 'V', 'van Beethoven, Ludwig'],
          ],
        },
      },
      {
        h: 'South Indian names with initials',
        p: [
          'In "S. Raman" the last word is the given name, and the initial stands for the father or the village. Such names land under R, so the list is sorted by the person\'s own name. Expanded initials ("Subramanian Raman") sort the same way.',
        ],
      },
    ],
  },
  'bullet-list-generator': {
    steps: [
      'Paste your lines in the Input box, or a single sentence with commas.',
      'Choose a Bullet, or pick Custom and type your own sign.',
      'Set "Make items from" to Each line, Commas or Sentences.',
      'Copy the list and paste it into your post or message.',
    ],
    faq: [
      { q: 'Which bullet works in Markdown?', a: 'Use - or * for a normal list and "- [ ]" for a task list. The other symbols display fine but Markdown does not treat them as lists.' },
      { q: 'Why do my bullets disappear on LinkedIn or Instagram?', a: 'Bullets made with the list button in Word are formatting, which these sites drop. Bullets from this page are typed characters, so they stay.' },
    ],
    more: [
      {
        h: 'Turn a sentence into a bullet list',
        p: [
          'Set "Make items from" to Commas and tick "Capitalize each item". The line "Milk, bread, eggs" becomes three bullets: • Milk, • Bread, • Eggs. With Sentences, every full stop, question mark or exclamation mark ends an item, so a paragraph of instructions turns into a checklist.',
        ],
      },
      {
        h: 'Bullet symbols and how to type them',
        p: [
          'The Windows codes need Alt and the number pad. On an iPhone, hold the hyphen key and slide to •.',
        ],
        table: {
          head: ['Bullet', 'Unicode', 'Shortcut'],
          rows: [
            ['•', 'U+2022', 'Alt+7 on Windows, Option+8 on a Mac'],
            ['◦', 'U+25E6', 'Copy it from here'],
            ['■', 'U+25A0', 'Alt+254 on Windows'],
            ['►', 'U+25BA', 'Alt+16 on Windows'],
            ['✓', 'U+2713', '2713 then Alt+X in Word'],
          ],
        },
      },
    ],
  },
  'columns-to-text': {
    title: 'Join Spreadsheet Columns into Text Lines',
    steps: [
      'Copy the cells in Excel or Google Sheets and paste them in the Input box.',
      'Under "Combine using" choose Separator, Template or One long list.',
      'Enter the separator, or write the template with {1}, {2} and {3} for the columns.',
      'Copy the lines from the Output box.',
    ],
    faq: [
      { q: 'Can I change the column order?', a: 'Yes. Choose Template and write the columns in the order you want, for example {3}, {1} {2}.' },
      { q: 'Is there an Excel formula for this?', a: 'Yes. =TEXTJOIN(" ",TRUE,A2:C2) joins three cells and skips empty ones in Excel 2019 and later and in Google Sheets. This page also works for tables copied from a website or a PDF.' },
    ],
    more: [
      {
        h: 'Make messages from spreadsheet rows',
        p: [
          'Say the row holds Asha, 2450 and 5 June. Choose Template and write: Hi {1}, your bill of ₹{2} is due on {3}. The Output reads "Hi Asha, your bill of ₹2450 is due on 5 June." A hundred rows give a hundred messages, one per line.',
        ],
      },
      {
        h: 'What each mode does with empty cells',
        p: [
          'The table uses one row with three cells: Ravi, an empty cell and Delhi. Turn "Skip empty cells" off when every line must have the same number of separators, for example for an import.',
        ],
        table: {
          head: ['Setting', 'Result'],
          rows: [
            ['Separator space, skip on', 'Ravi Delhi'],
            ['Separator |, skip off', 'Ravi | | Delhi'],
            ['One long list, skip on', 'Ravi, then Delhi, on separate lines'],
          ],
        },
      },
    ],
  },
  'comma-separator': {
    steps: [
      'Paste a column of values in the Input box.',
      'Pick a Separator, the Quotes and what to wrap the list in.',
      'Tick "Remove duplicates" if the column has repeats.',
      'Copy the single line, or press Download for a text file.',
    ],
    faq: [
      { q: 'How do I make a list for an SQL IN clause?', a: 'Choose \'single\' quotes and wrap the list in ( ). You get (\'apple\', \'banana\'), which you can paste after IN. For numbers, leave the quotes off.' },
      { q: 'How many values can an SQL IN list hold?', a: 'That depends on the database. Oracle allows 1,000 values in one list before version 23ai. MySQL is limited by the packet size. For several thousand values, load them into a temporary table and join.' },
    ],
    more: [
      {
        h: 'Settings for SQL, Python and plain sentences',
        p: [
          'All four start from the same kind of input: one value per line.',
        ],
        table: {
          head: ['You need', 'Quotes', 'Wrap or option', 'Result'],
          rows: [
            ['SQL IN clause', 'single', '( ) for SQL IN', '(\'apple\', \'O\'\'Brien\')'],
            ['Python or JavaScript list', 'double', '[ ] array', '["red", "green", "blue"]'],
            ['A sentence', 'None', 'Write "and" before the last item', 'red, green and blue'],
            ['MySQL column names', 'backtick', 'Nothing', '`name`, `city`'],
          ],
        },
      },
      {
        h: 'Comma list back to a column',
        p: [
          'Set Direction to "List → lines". The input ["a", "b, c"] gives two lines, because a comma inside quotes does not split the value. Outer brackets are removed for you. The result pastes into Excel as one column. Semicolon lists from email programs work too if you change the Separator.',
        ],
      },
    ],
  },
  'compare-lists': {
    title: 'Compare Two Lists: Find Common and Missing Items',
    steps: [
      'Paste the first column in List A and the second in List B.',
      'Set "Ignore upper/lower case" and "Trim spaces" to suit your data.',
      'Read "In both", "Only in list A" and "Only in list B" below.',
      'Use the Copy button on the box you need.',
    ],
    faq: [
      { q: 'How is this different from a text diff?', a: 'A text diff compares lines in order. This tool compares the lists as sets, so the same items in a different order still count as equal.' },
      { q: 'How do I find missing values between two Excel columns?', a: 'Copy column A into List A and column B into List B. "Only in list A" shows what is missing from column B. The Excel way is =COUNTIF(B:B,A2)=0, which marks each missing row as TRUE.' },
      { q: 'Why do two equal names not match?', a: 'One of them usually has a dot, a second space or a different spelling, such as "S. Kumar" and "S Kumar". Only spaces at the ends and doubled spaces are repaired by "Trim spaces".' },
    ],
    more: [
      {
        h: 'Example: who has not paid yet',
        p: [
          'Put all members in List A and the people who paid in List B. "Only in list A" is then the list of open payments. The default lists on the page give this result, with upper and lower case ignored.',
        ],
        table: {
          head: ['Box', 'Items', 'Count'],
          rows: [
            ['In both', 'banana, cherry, mango', '3'],
            ['Only in list A', 'apple, grapes', '2'],
            ['Only in list B', 'orange, papaya', '2'],
            ['All unique items', 'both lists merged', '7'],
          ],
        },
      },
      {
        h: 'What the overlap means',
        p: [
          'Overlap is the number of shared items divided by all unique items. Here 3 of 7 gives 42.9%. Two identical lists score 100%, and duplicates inside one list do not change the value. The hint under each list tells you how many duplicates it has.',
        ],
      },
    ],
  },
  'join-lines-pairs': {
    steps: [
      'Paste the text with one value per line.',
      'Enter how many lines belong together in "Join every".',
      'Type what goes between them in "Join with", such as a colon or \\t for a tab.',
      'Copy the joined lines into your sheet.',
    ],
    faq: [
      { q: 'The pairs are shifted. How do I fix that?', a: 'One line is probably missing or extra near the point where it goes wrong. Fix that line in the input. Also check that empty lines are ignored if they are not part of the data.' },
      { q: 'How do I join all lines into one?', a: 'Use the Remove Line Breaks tool, or enter a number here that is larger than the count of your lines.' },
    ],
    more: [
      {
        h: 'Rebuild rows from a single column',
        p: [
          'Data copied from a PDF or web table often arrives as one long column. If each record has three fields, set "Join every" to 3 and type \\t in "Join with". The result pastes into Excel with every field in its own cell.',
        ],
        table: {
          head: ['Six input lines', 'Row in the result'],
          rows: [
            ['Asha, Pune, 411001', 'Asha [tab] Pune [tab] 411001'],
            ['Ravi, Delhi, 110001', 'Ravi [tab] Delhi [tab] 110001'],
          ],
        },
      },
      {
        h: 'When the count does not fit',
        p: [
          'Five lines joined in twos give two full rows and one line that stands alone. Compare "Lines in" and "Lines out" below the result: the first divided by the second should be the number you entered. A record with a missing field shifts everything after it.',
        ],
      },
    ],
  },
  'list-to-numbered': {
    steps: [
      'Paste your lines in the Input box.',
      'Choose a Style, from "1. 2. 3." to "Step 1: Step 2:".',
      'Enter "Start at" and "Count by" if the list does not begin with 1.',
      'Copy the numbered list from the Output box.',
    ],
    faq: [
      { q: 'Can I renumber a list that already has numbers?', a: 'Yes. With "Replace existing bullets or numbers" turned on, the old numbering is removed first, so it also fixes lists with gaps.' },
      { q: 'How do I remove the numbers again?', a: 'Use the Remove Numbers tool with "Only numbering at the start of lines". Numbers inside the text, such as "30 minutes", stay.' },
    ],
    more: [
      {
        h: 'Numbering styles',
        p: [
          'After z the letters go on with aa, ab, ac. Roman numbers work up to 3999. In the style 01. all numbers get the same width, so files and folders sort in the right order.',
        ],
        table: {
          head: ['Style', 'Lines 1 to 3', 'Line 28'],
          rows: [
            ['1.', '1. 2. 3.', '28.'],
            ['01.', '01. 02. 03.', '28.'],
            ['a.', 'a. b. c.', 'ab.'],
            ['I.', 'I. II. III.', 'XXVIII.'],
            ['Step 1:', 'Step 1: Step 2: Step 3:', 'Step 28:'],
          ],
        },
      },
      {
        h: 'Numbers in steps of ten',
        p: [
          'Set "Start at" to 10 and "Count by" to 10 to get 10, 20, 30. Gaps like these leave room to insert questions or items later without renumbering everything. It suits question papers and procedure manuals that change often. Empty lines between groups do not use up a number.',
        ],
      },
    ],
  },
  'merge-text-lines': {
    steps: [
      'Paste one list in "Text A" and the other in "Text B".',
      'Press "Add another text" for a third list. Up to six are possible.',
      'Choose the mode under Merge and type the separator in "Between them".',
      'Copy the lines from the Merged box.',
    ],
    faq: [
      { q: 'What if the lists have different lengths?', a: 'You can leave the missing side blank, repeat the shorter list from its start, or stop when the shortest list ends.' },
      { q: 'How do I join a first name list and a last name list?', a: 'Choose "Side by side", type a single space in "Between them" and make sure both lists have the same order and length. The line counts are shown below the result.' },
    ],
    more: [
      {
        h: 'The four merge modes',
        p: [
          'Text A has the lines red and blue. Text B has the lines shirt and cap. The separator is a space.',
        ],
        table: {
          head: ['Merge', 'Result, line by line'],
          rows: [
            ['Side by side', 'red shirt / blue cap'],
            ['Alternate lines', 'red / shirt / blue / cap'],
            ['One after another', 'red / blue / shirt / cap'],
            ['Every combination', 'red shirt / red cap / blue shirt / blue cap'],
          ],
        },
      },
      {
        h: 'How fast combinations grow',
        p: [
          'The count is the product of the lists. 20 products, 15 cities and 4 words such as "price" give 1,200 keywords. Results above 200,000 lines are refused, so split long lists first. Check the live count in the Result card before you copy.',
        ],
      },
    ],
  },
  'random-line-picker': {
    title: 'Random Line Picker: Draw Names from a List',
    steps: [
      'Paste the names in "Your list", one per line.',
      'Enter a number in "How many to pick".',
      'Turn on "Remove picked lines from the list" when you draw prize after prize.',
      'Press Pick and copy the winners.',
    ],
    faq: [
      { q: 'Can one person have several entries?', a: 'Yes. Add the name once for every entry and turn off "Ignore duplicate lines".' },
      { q: 'Can I use this to call students in class?', a: 'Yes. Paste the class list and turn on "Remove picked lines from the list". Each student is called once until the list is empty.' },
    ],
    more: [
      {
        h: 'Running a fair giveaway draw',
        p: [
          'Paste the final list of entries, say how many winners there are, and record your screen while you press Pick. Draw one or two reserve winners in the same go. If you have 250 names and 3 prizes, every person has a chance of 3 in 250, or 1.2%.',
        ],
      },
      {
        h: 'Which option for which draw',
        p: [
          'The last ten picks stay on the page with their time until you close it.',
        ],
        table: {
          head: ['Situation', 'Setting'],
          rows: [
            ['One winner', 'Pick 1, all boxes off except duplicates'],
            ['Three different winners', 'Pick 3, repeats off'],
            ['Prize by prize', 'Pick 1, "Remove picked lines" on'],
            ['Dice-like draws', '"Allow the same line twice" on'],
            ['One chance per comment', '"Ignore duplicate lines" off'],
          ],
        },
      },
    ],
  },
  'remove-accents': {
    steps: [
      'Paste names or text in the Input box.',
      'Keep "Convert letters such as ß, æ, ø, ł" on for plain A to Z.',
      'Tick the German option for addresses and names from Germany or Austria.',
      'Check "Non-ASCII characters left" and copy the clean text.',
    ],
    faq: [
      { q: 'What is the German option for?', a: 'In German, ä, ö and ü are normally written ae, oe and ue when dots are not available. With the option on, "Müller" becomes "Mueller" instead of "Muller".' },
      { q: 'How should an accented name be written on an air ticket?', a: 'Use the spelling in the machine-readable lines at the bottom of the passport. For Müller this is normally MUELLER.' },
    ],
    more: [
      {
        h: 'Before and after',
        p: [
          'The last two rows are Sanskrit in scholarly spelling. The dots and lines go, but Kṛṣṇa becomes Krsna and not Krishna, because only marks are removed.',
        ],
        table: {
          head: ['Input', 'Default', 'With the German option'],
          rows: [
            ['Müller', 'Muller', 'Mueller'],
            ['Straße', 'Strasse', 'Strasse'],
            ['São Paulo', 'Sao Paulo', 'Sao Paulo'],
            ['Łódź', 'Lodz', 'Lodz'],
            ['crème brûlée', 'creme brulee', 'creme brulee'],
            ['Rāmāyaṇa', 'Ramayana', 'Ramayana'],
            ['Kṛṣṇa', 'Krsna', 'Krsna'],
          ],
        },
      },
      {
        h: 'Hindi text is safe',
        p: [
          'The signs in हिंदी are vowels, not accents, and they are never touched. Greek and Cyrillic marks stay too, unless you tick "Also Greek, Cyrillic and other alphabets". Names in Devanagari are not turned into Latin letters here. That is transliteration, a different job.',
        ],
      },
    ],
  },
  'remove-emojis': {
    steps: [
      'Paste the chat, review or caption in the Input box.',
      'Type a sign in "Replace each emoji with", or leave it empty to delete them.',
      'Read how many emojis were removed, then copy the text.',
    ],
    faq: [
      { q: 'Are emoticons like :-) removed?', a: 'No. Those are ordinary punctuation marks. Only real emoji characters are removed.' },
      { q: 'Can I delete emojis in Excel without a formula?', a: 'Copy the column, paste it here and paste the result back. Each cell is one line, so the rows stay in order. Turn off "Clean up extra spaces" only if spaces inside the cells matter.' },
    ],
    more: [
      {
        h: 'What is removed and what stays',
        p: [
          'Based on the default settings. The keycap 1️⃣ goes as a whole, so write a normal 1 if you need the number.',
        ],
        table: {
          head: ['Character', 'What happens'],
          rows: [
            ['📦 🚚 ❤️', 'Removed'],
            ['👋🏽 with skin tone', 'Removed as one emoji'],
            ['👨‍👩‍👧 family of three', 'Removed as one emoji'],
            ['🇮🇳 flag', 'Removed'],
            ['1️⃣ keycap', 'Removed with its digit'],
            ['© ® ™', 'Stay, unless you untick "Keep text symbols"'],
            ['₹ and →', 'Stay'],
          ],
        },
      },
      {
        h: 'Why databases and SMS need this',
        p: [
          'A MySQL table with the old utf8 setting stops with an error at the first emoji, because it stores three bytes per character and an emoji needs four. In an SMS a single emoji cuts the length of one message from 160 to 70 characters.',
        ],
      },
    ],
  },
  'remove-line-breaks': {
    steps: [
      'Paste the text with the broken lines.',
      'Keep "Keep paragraphs" on, or turn it off to get one single line.',
      'Choose what replaces each break: a space, nothing, a comma or your own sign.',
      'Compare "Lines in" and "Lines out", then copy.',
    ],
    faq: [
      { q: 'My paragraphs were joined together. Why?', a: 'Paragraphs are recognised by the empty line between them. If your text has none, add an empty line where each paragraph should start.' },
      { q: 'How do I do this in Word?', a: 'Open Find and Replace, search for ^p and replace it with a space. This also joins your paragraphs, so first replace ^p^p with a marker such as ## and change it back at the end.' },
    ],
    more: [
      {
        h: 'PDF text before and after',
        p: [
          'Before: "The rate of inter-" / "est is fixed for" / "five years." on three lines. After: "The rate of interest is fixed for five years." The hyphen at the line end goes, and the word is whole again. Word and email programs then wrap the paragraph to their own width.',
        ],
      },
      {
        h: 'Settings for other jobs',
        p: [
          'One trap: "well-" at the end of a line and "known" on the next become "wellknown". If your text has many real hyphens, turn off "Join words split by a hyphen" and fix the few split words yourself.',
        ],
        table: {
          head: ['Job', 'Replace breaks with', 'Keep paragraphs'],
          rows: [
            ['Text from a PDF', 'Space', 'On'],
            ['Column into a comma list', 'Comma', 'Off'],
            ['Chinese or Japanese text', 'Nothing', 'On'],
            ['One line for a form field', 'Space', 'Off'],
          ],
        },
      },
    ],
  },
  'remove-numbers': {
    steps: [
      'Paste the text in the Input box.',
      'Choose what to remove, from "Every digit" to "Only numbering at the start of lines".',
      'Leave "Clean up extra spaces" on so that no gaps remain.',
      'Check the character count and copy the text.',
    ],
    faq: [
      { q: 'Does it remove Hindi and Arabic digits?', a: 'Yes. Digits from all scripts are recognised, for example १२३ and ١٢٣.' },
      { q: 'How do I keep only the numbers instead?', a: 'This tool only deletes them. To collect all numbers from a text, use the Number Extractor on this site.' },
    ],
    more: [
      {
        h: 'The four modes on one line',
        p: [
          'The input is "2. 25% off on Covid19 kits", where 2. is the number of the list item.',
        ],
        table: {
          head: ['Remove', 'Result'],
          rows: [
            ['Whole numbers only', 'off on Covid19 kits'],
            ['Every digit', '. % off on Covid kits'],
            ['Any word that contains a digit', 'off on kits'],
            ['Only numbering at the start of lines', '25% off on Covid19 kits'],
          ],
        },
      },
      {
        h: 'Dates and amounts',
        p: [
          '"Whole numbers only" treats 15/08/2026 and 1,299.50 as one number each. "Every digit" leaves the signs behind: "₹1,299.50 by 15/08/2026" turns into "₹,. by //". Use it for codes, not for sentences. Number words such as "five" are never removed. Ordinals such as 2nd stay in the first mode.',
        ],
      },
    ],
  },
  'remove-punctuation': {
    steps: [
      'Paste your text in the Input box.',
      'Set "Replace with" to Nothing or Space. Space is safer for text such as "red/blue".',
      'Tick which marks to keep: apostrophes, hyphens, and points in numbers.',
      'List other signs in "Always keep", then copy the Output.',
    ],
    faq: [
      { q: 'Are signs like $ and + removed?', a: 'Not by default, because Unicode classes them as symbols rather than punctuation. Turn on "Remove symbols too" to delete them.' },
      { q: 'Is the Hindi danda । removed too?', a: 'Yes. The danda and double danda are punctuation marks in Unicode. Add । to "Always keep" if you want to keep the ends of Hindi sentences.' },
    ],
    more: [
      {
        h: 'One line, two settings',
        p: [
          'Example line: "Don\'t pay $5.50 (or 5,000)! E-mail: asha@example.com #sale". Brackets, commas and full stops go in both cases.',
        ],
        table: {
          head: ['Setting', 'Result'],
          rows: [
            ['Default', 'Don\'t pay $5.50 or 5,000 E-mail ashaexamplecom sale'],
            ['All keep boxes off, symbols on', 'Dont pay 550 or 5000 Email ashaexamplecom sale'],
          ],
        },
      },
      {
        h: 'Emails, links and hashtags',
        p: [
          'Unicode counts @, #, / and _ as punctuation, so addresses and hashtags fall apart, as the example shows. Type @ . # in "Always keep" to save them. Full stops at the end of sentences then stay as well. For a word count or a word list, the default is usually right.',
        ],
      },
    ],
  },
  'split-text': {
    title: 'Split Text into Parts by Characters or Words',
    steps: [
      'Paste the long text in "Your text".',
      'Choose how to cut under "Split by": separator, characters, words, lines or equal parts.',
      'Enter the size or the separator. Keep "Do not cut words" on for messages.',
      'Copy the parts one by one, or press "ZIP of parts" for separate files.',
    ],
    faq: [
      { q: 'How can I split a long message for SMS or chat?', a: 'Choose "Number of characters", enter the limit of the app and keep "Do not cut words" on. Then copy the parts one after another.' },
      { q: 'How do I split a text into equal parts?', a: 'Choose "Equal parts" and enter how many you want. The cuts are made by character count, so a word can be cut in two. For clean word ends, use "Number of words" instead.' },
    ],
    more: [
      {
        h: 'Length limits to split by',
        p: [
          'Enter the number as "Size / number of parts" with "Split by" set to "Number of characters".',
        ],
        table: {
          head: ['Where', 'Characters per message'],
          rows: [
            ['SMS in English letters', '160'],
            ['SMS in Hindi or with an emoji', '70'],
            ['Part of a joined SMS, English', '153'],
            ['Part of a joined SMS, Hindi', '67'],
            ['Post on X, free account', '280'],
            ['Message on Discord, free account', '2,000'],
            ['Message on Telegram', '4,096'],
          ],
        },
      },
      {
        h: 'Splitting by a pattern',
        p: [
          'Choose "Regular expression" to cut at more than one sign. [,;] splits at commas and semicolons, and \\d+\\. splits a run-on list such as "1. Rice 2. Dal 3. Ghee" at its numbers. The pattern itself is not kept in the parts, just like a plain separator.',
        ],
      },
    ],
  },
  'text-to-columns': {
    steps: [
      'Paste the lines in the Input box.',
      'Leave "Columns are separated by" on "Detect automatically", or choose the sign yourself.',
      'Tick "First row is a header" if it is one, and check the preview table.',
      'Choose an Output format and copy or download it.',
    ],
    faq: [
      { q: 'How do I paste the result into Excel or Google Sheets?', a: 'Keep the output on "Spreadsheet", press Copy and paste into one cell. The values are separated by tabs, so each one lands in its own column.' },
      { q: 'Why do PIN codes and phone numbers lose their first zero in Excel?', a: 'Excel turns them into numbers when you paste. Format the target cells as Text first, then paste with "Match destination formatting" or as text.' },
    ],
    more: [
      {
        h: 'Same rows, four outputs',
        p: [
          'The input is "Item, Qty, Price" and "Rice, 5, 60" on two lines.',
        ],
        table: {
          head: ['Output', 'What you get', 'Use it in'],
          rows: [
            ['Spreadsheet', 'Item [tab] Qty [tab] Price', 'Excel, Google Sheets'],
            ['CSV', 'Item,Qty,Price', 'Imports and scripts'],
            ['Aligned plain text', 'Columns padded with spaces', 'Email, code comments'],
            ['Markdown table', '| Item | Qty | Price |', 'GitHub, Notion'],
          ],
        },
      },
      {
        h: 'Commas inside a value',
        p: [
          'An address such as "Delhi, NCR" must be in double quotes, or it lands in two columns. If the data has no quotes, change the separator in the source to a semicolon or a pipe. With "2 or more spaces" you can also split text that was lined up by hand.',
        ],
      },
    ],
  },
  'text-truncate': {
    steps: [
      'Paste one or more lines in the Input box.',
      'Enter the "Maximum length" and count in characters, words or sentences.',
      'Choose End, Middle or Start under "Cut from the".',
      'Copy the shortened lines. "Shorten each line separately" keeps a list intact.',
    ],
    faq: [
      { q: 'Does the ellipsis count towards the limit?', a: 'By default yes, so the result is never longer than the limit you set. Turn off "Include the added text in the length" to add it on top.' },
      { q: 'Does a Hindi letter with a vowel sign count as one character?', a: 'Here yes: कि counts as one, because the tool counts what you see. Many websites count code points instead, where कि is two, so leave some room for Hindi text.' },
    ],
    more: [
      {
        h: 'Useful length limits',
        p: [
          'Google cuts titles by pixel width, so 60 is only a rule of thumb.',
        ],
        table: {
          head: ['Text', 'Maximum length'],
          rows: [
            ['Page title in Google results', 'about 60'],
            ['Meta description', 'about 155'],
            ['YouTube video title', '100'],
            ['Instagram bio', '150'],
            ['Post on X, free account', '280'],
            ['Google Ads headline', '30'],
          ],
        },
      },
      {
        h: 'Where to cut',
        p: [
          'The end is right for sentences: "Handmade cotton kurta for men with…" fits in 40 characters without a broken word. The middle is better for file names: "Invoice_2026…inal_v3.pdf" still shows the date and the file type. Cut from the start to keep the last digits of an account number.',
        ],
      },
    ],
  },
  'text-wrap': {
    title: 'Wrap Text at a Fixed Number of Characters',
    steps: [
      'Paste the paragraph or list you want to wrap.',
      'Drag "Characters per line" to the width you need.',
      'Choose "Re-flow, keep paragraphs", or keep every line break for poems and addresses.',
      'Add an indent or a prefix such as // for code comments, then copy.',
    ],
    faq: [
      { q: 'How do I make a quoted email reply?', a: 'Type "> " in "Start each line with". The prefix is included in the line length, so lines still fit the limit you set.' },
      { q: 'What happens to a long web address?', a: 'It stays in one piece and sticks out over the limit, so the link still works. Tick "Break words longer than the line" to cut it at the exact width.' },
    ],
    more: [
      {
        h: 'Common line lengths',
        p: [
          'These are habits and style guides, not technical limits. The value 80 goes back to punched cards with 80 columns.',
        ],
        table: {
          head: ['Text', 'Characters per line'],
          rows: [
            ['Git commit message, body', '72'],
            ['Git commit message, first line', 'about 50'],
            ['Python code, PEP 8', '79'],
            ['Python comments and docstrings', '72'],
            ['Plain-text email', '72 to 78'],
            ['Old terminals and printers', '80'],
          ],
        },
      },
      {
        h: 'Hanging indent for lists',
        p: [
          'Enter 2 in "Other lines indent" and a wrapped list item keeps its shape. "- Carry your Aadhaar card, two photos" stays on the first line, and the rest starts below the C of Carry. Use "First line indent" for the opposite effect, as in printed books.',
        ],
      },
    ],
  },
  'notes-pad': {
    steps: [
      'Press New and type in the note area.',
      'Wait for "Saved" with the time to appear below the text.',
      'Find old notes with "Search notes".',
      'Press "Back up all" from time to time and keep the file in a safe place.',
    ],
    faq: [
      { q: 'Can I lose my notes?', a: 'Yes, if you clear the site data for this website, use a private window or reset the browser. Download a backup of notes you want to keep.' },
      { q: 'Can I open the notepad in two tabs?', a: 'Yes. When one tab saves, the other loads the new text, as long as you are not typing there at the same time.' },
      { q: 'Is it safe to keep passwords here?', a: 'No. The notes are not encrypted, so anyone who uses this browser profile can read them. Use a password manager.' },
    ],
    more: [
      {
        h: 'What is stored and where',
        p: [
          'All notes sit in the local storage of this browser. Most browsers allow about 5 MB for one website, which is enough for hundreds of pages of notes. If the space is full or blocked, a red message appears and the status changes to "Not saved".',
        ],
      },
      {
        h: 'Notepad buttons',
        p: [
          'The first line of a note is its title in the list.',
        ],
        table: {
          head: ['Button', 'What it does'],
          rows: [
            ['New', 'Starts an empty note'],
            ['Text file', 'Saves the open note as .txt, named after its first line'],
            ['Delete', 'Removes the open note after a question'],
            ['Back up all', 'Saves every note in one .json file'],
            ['Restore', 'Adds notes from a backup, and keeps the newer version of each'],
          ],
        },
      },
    ],
  },
  'text-expander-snippets': {
    steps: [
      'Enter a Shortcut such as /sig and the full text in "Replace it with".',
      'Press "Save snippet".',
      'Type the shortcut in "Write here" and press Space, Enter or Tab.',
      'Copy the finished text into your email or chat.',
    ],
    faq: [
      { q: 'Does it work in Gmail or WhatsApp?', a: 'No. A web page cannot type into other sites or apps. Write your text in the box on this page and copy it, or use the snippet copy buttons.' },
      { q: 'How do I move my snippets to another computer?', a: 'Press Export to save a .json file, open this page on the other computer and press Import. Snippets with the same shortcut are replaced by the imported text.' },
    ],
    more: [
      {
        h: 'Placeholders you can use',
        p: [
          'The date style follows your settings, so it may read "January 5, 2027" on another computer.',
        ],
        table: {
          head: ['Placeholder', 'Replaced with', 'Example'],
          rows: [
            ['{date}', 'Today, in the style of your browser language', '5 January 2027'],
            ['{tomorrow}', 'The next day', '6 January 2027'],
            ['{time}', 'The clock time', '4:30 pm'],
            ['{day}', 'The weekday', 'Tuesday'],
            ['{year}', 'The year', '2027'],
            ['{cursor}', 'The place where you go on typing', '(nothing is shown)'],
          ],
        },
      },
      {
        h: 'Shortcuts that do not fire by accident',
        p: [
          'Start with a sign that never begins a normal word, such as / or ;. A shortcut called "ty" would change every "ty" that stands alone, while "/ty" is safe. At least two characters are needed. Capitals matter, so /Ty and /ty are two different snippets.',
        ],
      },
    ],
  },
  'kaomoji-picker': {
    steps: [
      'Open a tab such as Happy, Sad, Tables or Animals, or search for a word like "hug".',
      'Click a face to copy it at once.',
      'Turn on Collect to join several faces before you copy them.',
      'Paste the kaomoji into your chat.',
    ],
    faq: [
      { q: 'Why does the shrug lose an arm on Reddit or Discord?', a: 'Those sites use Markdown, where a backslash is a special character. Type the backslash two or three times, or put the shrug in a code block.' },
      { q: 'Why does a kaomoji show empty boxes?', a: 'Faces borrow letters from many scripts, such as Kannada, Georgian or Japanese. If a phone has no font for one of them, that part turns into a box. Simple faces like (^_^) work everywhere.' },
    ],
    more: [
      {
        h: 'Popular kaomoji and what they mean',
        p: [
          'Japanese faces are read upright and show the mood in the eyes, while :-) lies on its side and uses the mouth. The staring eyes in ಠ_ಠ are the letter ṭha of the Kannada script. There are 122 faces in 13 groups.',
        ],
        table: {
          head: ['Kaomoji', 'Meaning'],
          rows: [
            ['¯\\_(ツ)_/¯', 'Shrug, no idea'],
            ['(╯°□°)╯︵ ┻━┻', 'Flipping a table in anger'],
            ['┬─┬ノ( º _ ºノ)', 'Putting the table back'],
            ['(づ｡◕‿‿◕｡)づ', 'Hug'],
            ['(T_T)', 'Crying'],
            ['ಠ_ಠ', 'Disapproval'],
            ['(◕‿◕)', 'Smile'],
            ['m(_ _)m', 'Bowing to say sorry'],
            ['ʕ•ᴥ•ʔ', 'Bear'],
          ],
        },
      },
    ],
  },
  'unicode-symbols': {
    steps: [
      'Type a word such as "arrow" in the search box, or a code such as U+2713.',
      'Or open a tab: Arrows, Maths, Currency, Greek and 12 more.',
      'Click the symbol to copy it.',
      'With Collect on, clicks add symbols to the tray, and Copy takes them all.',
    ],
    faq: [
      { q: 'Why does a symbol show as an empty box?', a: 'The font on that device has no picture for it. The character itself is correct and will show on devices that have a suitable font.' },
      { q: 'How do I type the rupee symbol ₹ on a keyboard?', a: 'With the "English (India)" keyboard on Windows, press the right Alt key and 4. On Android, hold the $ or currency key and slide to ₹. You can also copy it from the Currency group here.' },
    ],
    more: [
      {
        h: 'Codes for symbols people look up',
        p: [
          'Hover over a symbol on the page to see its code. In Word, type the code without U+ and press Alt+X. The page has 16 groups with about 600 symbols in total. In CSS write the code with a backslash, as in content: "\\2713".',
        ],
        table: {
          head: ['Symbol', 'Unicode', 'HTML'],
          rows: [
            ['₹ rupee', 'U+20B9', '&#8377;'],
            ['✓ check mark', 'U+2713', '&#10003;'],
            ['→ right arrow', 'U+2192', '&#8594;'],
            ['× multiply', 'U+00D7', '&#215;'],
            ['° degree', 'U+00B0', '&#176;'],
            ['½ one half', 'U+00BD', '&#189;'],
            ['≠ not equal', 'U+2260', '&#8800;'],
            ['√ square root', 'U+221A', '&#8730;'],
            ['∞ infinity', 'U+221E', '&#8734;'],
            ['★ star', 'U+2605', '&#9733;'],
          ],
        },
      },
    ],
  },
  'bionic-reading': {
    steps: [
      'Paste an article in "Your text", or press Open for a file.',
      'Move "Bold part of each word" until reading feels natural.',
      'Set text size, line spacing and line length.',
      'Press "Copy formatted" for Word or Google Docs, or HTML to save a page.',
    ],
    faq: [
      { q: 'Does it make everyone read faster?', a: 'There is no strong evidence for that. Studies so far found little or no change in average speed. Try it, and use it if it feels more comfortable to you.' },
      { q: 'Does this work with Hindi text?', a: 'Yes. Letters with their vowel signs are treated as one unit, so a matra is never cut off from its consonant.' },
    ],
    more: [
      {
        h: 'How many letters turn bold',
        p: [
          'At the default of 45% the count is rounded to whole letters, and every word gets at least one.',
        ],
        table: {
          head: ['Word length', 'Bold at 30%', 'Bold at 45%', 'Bold at 60%'],
          rows: [
            ['3 letters', '1', '1', '2'],
            ['5 letters', '2', '2', '3'],
            ['7 letters', '2', '3', '4'],
            ['9 letters', '3', '4', '5'],
            ['12 letters', '4', '5', '7'],
          ],
        },
      },
      {
        h: 'If the page looks too heavy',
        p: [
          'Choose "Every 2nd word", tick "Skip small words" or lower the bold part to 30%. "Fade the rest of the word" makes the endings paler, which gives contrast without more bold. Numbers are never made bold. "Line length" goes down to 35 characters for a narrow column.',
        ],
      },
    ],
  },
  'dyslexia-friendly-reader': {
    steps: [
      'Paste the text, or press Open to load a file.',
      'Choose a Font and a Background colour.',
      'Adjust letter, word and line spacing one at a time, because each changes the effect of the others.',
      'Press "Full screen" to read, or "Save as HTML" to keep a copy.',
    ],
    faq: [
      { q: 'Is the OpenDyslexic font included?', a: 'No, but if it is installed on your device you can select it here. It is free to download from the OpenDyslexic website. Verdana and Comic Sans are good choices that most computers already have.' },
      { q: 'Which background colour is best for dyslexia?', a: 'There is no single best colour. Cream, peach and soft blue are common choices because they lower the glare of pure white. Read the same paragraph on two or three of them and keep the calmest.' },
    ],
    more: [
      {
        h: 'Settings from accessibility guides',
        p: [
          'The British Dyslexia Association style guide and the web standard WCAG 2.1 give values for text that is easier to read. The middle column is what this page starts with.',
        ],
        table: {
          head: ['Setting', 'Start value here', 'Guide'],
          rows: [
            ['Letter spacing', '0.1 em', 'WCAG text must still work at 0.12'],
            ['Word spacing', '0.3 em', 'WCAG text must still work at 0.16'],
            ['Line spacing', '1.9', '1.5 or more'],
            ['Line length', '58 characters', '60 to 70'],
            ['Background', 'Cream', 'Not pure white'],
            ['Alignment', 'Left', 'Left, never justified'],
          ],
        },
      },
      {
        h: 'Using the reading ruler',
        p: [
          'Tick "Reading ruler" to dim everything but one line. Click the reading view, then move down with the arrow key, line by line. The band is a little taller than one line, so letters with long tails are not cut. The rest of the page gets a light shade.',
        ],
      },
    ],
  },
  'email-template-generator': {
    title: 'Email Templates: Leave, Resignation, Reminder',
    steps: [
      'Pick a template under "Type of email".',
      'Fill in Recipient, "Your name", Greeting and Sign-off.',
      'Complete the fields under Details. The message on the right changes as you type.',
      'Press "Copy email", or "Open in email app" to continue there.',
    ],
    faq: [
      { q: 'Is my email sent or stored?', a: 'No. The text is built in your browser. "Open in email app" passes it to the email program on your device, where you add the address and send it yourself.' },
      { q: 'Yours sincerely or Yours faithfully?', a: 'In British and Indian usage, "Yours sincerely" goes with a name, as in "Dear Ms. Sharma". "Yours faithfully" goes with "Dear Sir or Madam". "Kind regards" suits both.' },
    ],
    more: [
      {
        h: 'The 17 email templates',
        p: [
          'A field that you leave empty shows up in the message as its name in square brackets, for example [Return date], so you notice it before sending.',
        ],
        table: {
          head: ['Group', 'Templates'],
          rows: [
            ['Work', 'Leave request, sick leave, resignation, salary review, status update, reminder, meeting request, follow-up'],
            ['Jobs', 'Application, thank you after an interview, reference request'],
            ['Business', 'Introduction, payment reminder, quote request, complaint, apology, refusal'],
          ],
        },
      },
      {
        h: 'Subject lines that get read',
        p: [
          'Put the topic and the date first: "Leave request: 12 January to 14 January". A manager can approve that from a phone without opening the mail. Subjects such as "Request" or "Urgent" say nothing. For a job application, add your name and the job title.',
        ],
      },
    ],
  },
  'meeting-agenda-generator': {
    steps: [
      'Enter the "Meeting title", Date, "Start time" and "Place or link".',
      'Choose a preset under "Agenda items", or "My own items".',
      'Write the "Goal of the meeting" and what people should prepare.',
      'Pick Plain text or Markdown and copy the agenda into the invitation.',
    ],
    faq: [
      { q: 'How do I add my own items?', a: 'Choose "My own items" and write one line per topic in the form: Topic | minutes | owner. The owner is optional.' },
      { q: 'How long should an agenda item be?', a: 'Give 5 minutes for information, 10 to 15 for a discussion and 15 to 20 for a decision. If the items add up to more than an hour, move the information points into an email.' },
    ],
    more: [
      {
        h: 'Ready agendas and their length',
        p: [
          'The team preset leaves five minutes free before a call at the next full hour.',
        ],
        table: {
          head: ['Preset', 'Items', 'Total time'],
          rows: [
            ['Team meeting', '5', '55 min'],
            ['Project kick-off', '7', '1 h 30 min'],
            ['One-to-one', '5', '40 min'],
            ['Retrospective', '5', '1 h'],
            ['Client meeting', '5', '1 h'],
          ],
        },
      },
      {
        h: 'Your own items, before and after',
        p: [
          'You type "Sales review | 20 | Ravi" and "New price list | 15 | Meera" with a start at 10:00. The agenda shows 10:00 to 10:20 for the review and 10:20 to 10:35 for the price list. An item without minutes gets 10.',
        ],
      },
    ],
  },
  'compound-interest': {
    title: 'Compound Interest Calculator: Yearly to Daily',
    steps: [
      'Enter the "Initial amount", "Annual interest rate (%)" and Years.',
      'Choose the Compounding. Many Indian bank deposits use Quarterly.',
      'Add a "Monthly contribution", or set it to 0 for a single deposit.',
      'Read the future value and the interest earned, then check the year table.',
    ],
    faq: [
      { q: 'What does compounding frequency change?', a: 'Interest added more often earns interest sooner. 7% compounded monthly is an effective annual rate (APY) of about 7.23%, compared with 7% compounded yearly.' },
      { q: 'How much is 7% interest on a monthly saving of ₹5,000?', a: 'After ten years with quarterly compounding you have ₹8,63,501. You paid in ₹6,00,000, so the interest is ₹2,63,501.' },
    ],
    more: [
      {
        h: 'What ₹1,00,000 grows to with quarterly compounding',
        p: [
          'For other deposits, scale the row: ₹50,000 gives half and ₹5,00,000 gives five times as much.',
        ],
        table: {
          head: ['Years', 'At 7%', 'At 8%', 'At 10%'],
          rows: [
            ['1', '₹1,07,186', '₹1,08,243', '₹1,10,381'],
            ['3', '₹1,23,144', '₹1,26,824', '₹1,34,489'],
            ['5', '₹1,41,478', '₹1,48,595', '₹1,63,862'],
            ['10', '₹2,00,160', '₹2,20,804', '₹2,68,506'],
            ['15', '₹2,83,182', '₹3,28,103', '₹4,39,979'],
            ['20', '₹4,00,639', '₹4,87,544', '₹7,20,957'],
          ],
        },
      },
      {
        h: 'Compound interest formula',
        p: [
          'A = P(1 + r/n)^(nt). P is the deposit, r the yearly rate as a decimal, n the number of times interest is added in a year and t the years. For 7%, quarterly, five years: 1,00,000 × (1 + 0.07/4)^20 = ₹1,41,478. With "Continuously" the formula becomes P × e^(rt).',
        ],
      },
    ],
  },
  'mortgage-calculator': {
    steps: [
      'Enter the "Home price" and the "Down payment" as a percentage or an amount.',
      'Set the "Interest rate (% per year)" and the "Loan term".',
      'Replace the sample property tax, insurance, PMI and HOA with your own costs.',
      'Try an amount in "Extra principal per month" and compare the payoff date.',
    ],
    faq: [
      { q: 'What is PMI?', a: 'Private mortgage insurance is usually required when the down payment is below 20%. This calculator stops PMI once the loan balance falls to 80% of the home price.' },
      { q: 'Can I use this for a home loan in India?', a: 'Yes, the payment formula is the same as for an EMI. Set property tax, insurance and PMI to 0 and change the currency. The EMI Calculator on this site is set up for Indian loans from the start.' },
    ],
    more: [
      {
        h: 'Loan term compared',
        p: [
          'For a loan of 320,000 at 6.75%, without tax and insurance. Halving the term does not double the payment: it rises by 36%.',
        ],
        table: {
          head: ['Term', 'Payment per month', 'Total interest'],
          rows: [
            ['15 years', '2,831.71', '189,708'],
            ['20 years', '2,433.16', '263,960'],
            ['25 years', '2,210.92', '343,275'],
            ['30 years', '2,075.51', '427,185'],
          ],
        },
      },
      {
        h: 'What extra payments save on 30 years',
        p: [
          'The extra money goes to the principal at once, so all later interest is worked out on a smaller balance. Extra payments early in the loan save the most.',
        ],
        table: {
          head: ['Extra per month', 'Paid off after', 'Total interest'],
          rows: [
            ['0', '30 years', '427,185'],
            ['100', '26 years 2 months', '361,337'],
            ['200', '23 years 4 months', '315,107'],
            ['500', '17 years 10 months', '231,115'],
          ],
        },
      },
    ],
  },
  'ac-tonnage-calculator': {
    steps: [
      'Choose Feet or Metres and enter the room length, width and ceiling height.',
      'Set the Climate and the number of people who are usually in the room.',
      'Tick what applies: top floor, afternoon sun, kitchen in the room.',
      'Read "Suggested AC size" and the table that shows where the heat comes from.',
    ],
    faq: [
      { q: 'Is a bigger AC always better?', a: 'No. A unit that is too large switches off quickly, so it removes less moisture, uses more power on starts and leaves the room clammy.' },
      { q: 'What does 1 ton mean for an AC?', a: 'It is cooling power, not weight. One ton removes 12,000 BTU of heat per hour, or about 3.5 kW. The name comes from the heat needed to melt one ton of ice in a day.' },
    ],
    more: [
      {
        h: 'AC size chart by room area',
        p: [
          'For a hot climate, a 10 ft ceiling, two people and 150 W of electronics, not on the top floor.',
        ],
        table: {
          head: ['Room', 'Area', 'Cooling load', 'AC size'],
          rows: [
            ['10 × 10 ft', '100 sq ft', '0.71 ton', '0.75 ton'],
            ['10 × 12 ft', '120 sq ft', '0.84 ton', '1 ton'],
            ['12 × 12 ft', '144 sq ft', '1 ton', '1 ton'],
            ['12 × 15 ft', '180 sq ft', '1.24 ton', '1.5 ton'],
            ['15 × 15 ft', '225 sq ft', '1.54 ton', '1.5 ton'],
            ['14 × 20 ft', '280 sq ft', '1.91 ton', '2 ton'],
          ],
        },
      },
      {
        h: 'How much a hot roof adds',
        p: [
          'Take the 12 × 12 ft room and tick "Top floor under a sunny roof": the load rises from 1 to 1.15 ton. Afternoon sun and two more people bring it to 1.34 ton. The suggestion moves from a 1 ton to a 1.5 ton unit.',
        ],
      },
    ],
  },
  'bike-mileage-calculator': {
    steps: [
      'Fill the tank and enter the "Odometer at the first full tank (km)".',
      'At the next full tank, enter the new reading and the litres filled.',
      'Add the fuel price, "Tank size (litres)" and "Distance per month (km)".',
      'Read your mileage, the cost per km and the comparison with the company claim.',
    ],
    faq: [
      { q: 'Why is my mileage lower than the claimed figure?', a: 'Claimed figures come from a steady test. City traffic, low tyre pressure, a dirty air filter and hard acceleration all lower it, often by 15 to 30%.' },
      { q: 'How do I change km per litre into litres per 100 km?', a: 'Divide 100 by the mileage. 47.4 km/l is 2.11 litres per 100 km. The result card "Other units" shows it, along with US miles per gallon.' },
    ],
    more: [
      {
        h: 'Fuel cost per km by mileage',
        p: [
          'With petrol at ₹100 per litre and 900 km a month.',
        ],
        table: {
          head: ['Mileage', 'Cost per km', 'Cost per month'],
          rows: [
            ['60 km/l (light commuter bike)', '₹1.67', '₹1,500'],
            ['40 km/l (scooter or 150 cc bike)', '₹2.50', '₹2,250'],
            ['20 km/l (small car)', '₹5.00', '₹4,500'],
            ['13 km/l (large car or SUV)', '₹7.69', '₹6,923'],
          ],
        },
      },
      {
        h: 'Mileage formula with an example',
        p: [
          'Kilometres since the last full tank divided by the litres of this fill. The meter moved from 12,450 to 12,848 km, so the distance is 398 km. The pump filled 8.4 litres. 398 ÷ 8.4 = 47.4 km per litre. Stop at the first click of the nozzle both times, or the two fills are not equal.',
        ],
      },
    ],
  },
  'brick-calculator': {
    steps: [
      'Enter the wall length, height and "Wall thickness (mm)": 230 for 9 inch, 115 for 4.5 inch.',
      'Add the total area of doors and windows.',
      'Choose the Brick, the mortar joint and the mix.',
      'Type a "Price per brick" if you want the cost, and read the bricks, cement and sand.',
    ],
    faq: [
      { q: 'How many bricks are in one cubic metre?', a: 'About 500 modular bricks of 190 × 90 × 90 mm with a 10 mm mortar joint.' },
      { q: 'How many bricks do I need for a 10 × 10 room?', a: 'Four walls of 10 ft by 10 ft are 400 sq ft. With a 9 inch wall and traditional bricks that is about 3,490 bricks before you subtract the door and windows and add wastage.' },
    ],
    more: [
      {
        h: 'Bricks for 100 sq ft of wall',
        p: [
          'With a 10 mm joint, 1:6 mortar and no wastage. Add about 5% for breakage.',
        ],
        table: {
          head: ['Wall and brick', 'Bricks', 'Cement bags', 'Sand'],
          rows: [
            ['9 inch, modular brick', '1,069', '2.7', '20 cu ft'],
            ['4.5 inch, modular brick', '535', '1.3', '10 cu ft'],
            ['9 inch, traditional brick', '873', '2.6', '19 cu ft'],
            ['4.5 inch, traditional brick', '437', '1.3', '10 cu ft'],
            ['8 inch, AAC block 600 × 200 × 200', '70', '1.1', '8 cu ft'],
          ],
        },
      },
      {
        h: 'Mortar for AAC blocks',
        p: [
          'The table uses normal cement mortar for all rows. AAC blocks are mostly laid with ready thin-joint adhesive. Set "Mortar joint (mm)" to 3 in that case, and take the adhesive from the bag label instead of the cement figure.',
        ],
      },
    ],
  },
  'concrete-calculator': {
    steps: [
      'Pick the Shape: slab, round column or solid steps.',
      'Enter the size in feet or metres, and the thickness or diameter in centimetres.',
      'Choose the Mix and the Quantity if you cast several equal parts.',
      'Read bags of cement, sand and aggregate, and the table that compares the mixes.',
    ],
    faq: [
      { q: 'Why is the dry volume larger than the slab?', a: 'Dry sand and stone contain air gaps that close when water is added and the mix is compacted, so you need about 54% more loose material.' },
      { q: 'How many bags of cement for a 1000 sq ft roof slab?', a: 'At 5 inches and M20, ten times the 100 sq ft figure: about 94 bags of 50 kg before wastage. Ask your engineer for the thickness and the steel.' },
    ],
    more: [
      {
        h: 'Cement, sand and aggregate for a 100 sq ft slab',
        p: [
          'Poured volume without wastage, 50 kg bags rounded up.',
        ],
        table: {
          head: ['Thickness', 'Mix', 'Cement', 'Sand', 'Aggregate'],
          rows: [
            ['4 inch (10 cm)', 'M15', '6 bags', '0.41 m³', '0.82 m³'],
            ['4 inch (10 cm)', 'M20', '8 bags', '0.39 m³', '0.78 m³'],
            ['5 inch (12.5 cm)', 'M20', '10 bags', '0.49 m³', '0.98 m³'],
            ['6 inch (15 cm)', 'M20', '12 bags', '0.59 m³', '1.17 m³'],
          ],
        },
      },
      {
        h: 'What M20 and 1:1.5:3 mean',
        p: [
          'M stands for mix and 20 for a strength of 20 N/mm² after 28 days. The ratio is cement to sand to aggregate by volume. One cubic metre of M20 takes about 403 kg of cement, 0.42 m³ of sand and 0.84 m³ of aggregate. Steel is not included in any figure here.',
        ],
      },
    ],
  },
  'flooring-calculator': {
    title: 'Flooring Calculator: Packs for Laminate and Vinyl',
    steps: [
      'Enter each room under Rooms with its Length and Width, and press "Add room" for more.',
      'Type the area on the label in "One pack covers (m²)".',
      'Set the Wastage and, if you like, the "Price per pack".',
      'Read "Packs to buy" and the number of skirting boards.',
    ],
    faq: [
      { q: 'How do I measure an L-shaped room?', a: 'Divide it into two rectangles and add each one as its own room. The areas are added together.' },
      { q: 'How do I convert pack coverage from sq ft to m²?', a: 'Divide by 10.764. A pack marked 23.7 sq ft covers 2.2 m². Enter the m² value even if your room is measured in feet.' },
    ],
    more: [
      {
        h: 'Packs of flooring by room size',
        p: [
          'For packs that cover 2.2 m² each. The skirting count uses boards of 2.4 m.',
        ],
        table: {
          head: ['Room', 'Floor area', 'Packs at 10% waste', 'Packs at 15% waste', 'Skirting boards'],
          rows: [
            ['10 × 10 ft', '100 sq ft', '5', '5', '6'],
            ['10 × 12 ft', '120 sq ft', '6', '6', '6'],
            ['12 × 12 ft', '144 sq ft', '7', '7', '7'],
            ['12 × 15 ft', '180 sq ft', '9', '9', '8'],
            ['15 × 20 ft', '300 sq ft', '14', '15', '10'],
          ],
        },
      },
      {
        h: 'Before you order',
        p: [
          'Measure at the widest point and include door recesses and the floor inside fitted cupboards. Buy one pack more than the result if the design may be discontinued, since a damaged plank is hard to match years later. Laminate and wood should lie in the room for two days before laying.',
        ],
      },
    ],
  },
  'inverter-battery-calculator': {
    steps: [
      'List each appliance with its Watts and Quantity. Press "Add appliance" for more rows.',
      'Set the "Backup time needed" in hours.',
      'Choose the battery system (12, 24 or 48 V) and the battery type.',
      'Read the battery size in Ah, the inverter in VA and the table of backup hours.',
    ],
    faq: [
      { q: 'Why not use the full battery capacity?', a: 'Lead-acid batteries wear out quickly if they are emptied. Tubular types are usually planned with 80% use, flat plate types with 50%.' },
      { q: 'How long does a 150 Ah battery last?', a: 'With a tubular battery and 85% efficiency it delivers about 1,224 Wh. That runs 300 W for about 4 hours, or 400 W for about 3 hours. An old battery gives less.' },
    ],
    more: [
      {
        h: 'Battery Ah needed for home backup',
        p: [
          'For a 12 V system with a tubular battery (80% usable) and 85% inverter efficiency.',
        ],
        table: {
          head: ['Load', '2 hours', '3 hours', '4 hours', '6 hours'],
          rows: [
            ['200 W', '49 Ah', '74 Ah', '98 Ah', '147 Ah'],
            ['300 W', '74 Ah', '110 Ah', '147 Ah', '221 Ah'],
            ['400 W', '98 Ah', '147 Ah', '196 Ah', '294 Ah'],
            ['600 W', '147 Ah', '221 Ah', '294 Ah', '441 Ah'],
          ],
        },
      },
      {
        h: 'Battery backup formula',
        p: [
          'Ah = watts × hours ÷ (volts × usable share × efficiency). Three fans at 75 W, five 9 W bulbs and a 100 W TV make 370 W. For three hours: 370 × 3 ÷ (12 × 0.8 × 0.85) = 136 Ah, so a 150 Ah battery does it.',
        ],
      },
    ],
  },
  'led-savings-calculator': {
    steps: [
      'Enter the "Number of bulbs" and choose the "Old bulb".',
      'Type the "LED watts" of the new bulb.',
      'Set "Hours per day" and the "Electricity price per kWh" from your bill.',
      'Add the "Price of one LED" to see when it pays for itself.',
    ],
    faq: [
      { q: 'Which LED replaces a 60 W bulb?', a: 'One with about 800 lumens, usually 8 to 10 W. Compare lumens for brightness, because watts only show the power used.' },
      { q: 'Should I replace a CFL that still works?', a: 'The saving is small, about ₹193 a year for six hours a day. It pays off within a year in rooms with long hours. In a store room, wait until the CFL fails.' },
    ],
    more: [
      {
        h: 'Saving per bulb and year',
        p: [
          'For 6 hours a day at ₹8 per unit and ₹120 per LED.',
        ],
        table: {
          head: ['Old lamp', 'LED', 'Saved per year', 'Paid back in'],
          rows: [
            ['Incandescent 60 W', '9 W', '₹894', '2 months'],
            ['Incandescent 100 W', '14 W', '₹1,507', '1 month'],
            ['Halogen 50 W', '6 W', '₹771', '2 months'],
            ['Tube light 40 W', '18 W', '₹385', '4 months'],
            ['CFL 20 W', '9 W', '₹193', '8 months'],
          ],
        },
      },
      {
        h: 'How the saving is worked out',
        p: [
          'Watts saved × hours × 365 ÷ 1,000 gives units per year. For the 60 W bulb: 51 × 6 × 365 ÷ 1,000 = 111.7 units, times ₹8 is ₹894. Old tube lights with a copper choke draw 10 to 15 W more than the 40 W on the tube, so the real saving is higher.',
        ],
      },
    ],
  },
  'paint-calculator': {
    steps: [
      'Choose Feet or Metres and enter the room length, width and wall height.',
      'Enter how many doors and windows there are.',
      'Set the Coats and the coverage from the tin. Tick "Paint the ceiling too" if needed.',
      'Read the litres and what to buy, with a little spare.',
    ],
    faq: [
      { q: 'What coverage should I enter?', a: 'Smooth, primed walls take about 10 to 12 m² per litre and coat. Rough or new plaster can drop to 6 to 8 m².' },
      { q: 'How much paint is needed for 1000 sq ft of wall?', a: '1,000 sq ft is 92.9 m². With two coats at 10 m² per litre you need 18.6 litres, so a 20 litre bucket is enough.' },
    ],
    more: [
      {
        h: 'Litres of paint by room size',
        p: [
          'Two coats, 10 ft walls, one door, two windows and 10 m² per litre.',
        ],
        table: {
          head: ['Room', 'Wall area', 'Walls', 'Walls and ceiling'],
          rows: [
            ['10 × 10 ft', '349 sq ft', '6.5 L', '8.4 L'],
            ['10 × 12 ft', '389 sq ft', '7.2 L', '9.5 L'],
            ['12 × 12 ft', '429 sq ft', '8 L', '10.7 L'],
            ['12 × 15 ft', '489 sq ft', '9.1 L', '12.4 L'],
            ['15 × 20 ft', '649 sq ft', '12.1 L', '17.6 L'],
          ],
        },
      },
      {
        h: 'Coverage on Indian paint tins',
        p: [
          'Tins often print sq ft per litre for two coats. Divide the number by 10.76 and multiply by 2 to get the value for this page. "60 sq ft per litre, two coats" is 11.1 m² per litre and coat. Buy all tins of a mixed shade at once, because the next batch can look slightly different.',
        ],
      },
    ],
  },
  'roof-pitch-calculator': {
    title: 'Roof Pitch Calculator: Angle, Rafter and Area',
    steps: [
      'Under "I know" choose rise and run, an angle or a pitch.',
      'Enter the values. Run is the distance from the wall to the ridge, which is half the width.',
      'Add building width, length and overhang in the same unit.',
      'Read pitch, rafter length, ridge height and roof area.',
    ],
    faq: [
      { q: 'What does a 6:12 pitch mean?', a: 'The roof rises 6 units for every 12 units of horizontal run. That is a slope of 50% or an angle of about 26.6°.' },
      { q: 'How do I measure the pitch of an existing roof?', a: 'In the attic, hold a spirit level horizontally with one end against the underside of a rafter. At the 12 inch mark, measure straight up to the rafter. That number in inches is the x in "x in 12".' },
    ],
    more: [
      {
        h: 'Roof angle to pitch and rafter length',
        p: [
          'The last two columns are for a building 6 m wide and 10 m long with a 0.5 m overhang.',
        ],
        table: {
          head: ['Angle', 'Pitch', 'Slope', 'Rafter', 'Roof area'],
          rows: [
            ['10°', '2.12 in 12', '17.6%', '3.55 m', '78.2 m²'],
            ['15°', '3.22 in 12', '26.8%', '3.62 m', '79.7 m²'],
            ['20°', '4.37 in 12', '36.4%', '3.72 m', '81.9 m²'],
            ['30°', '6.93 in 12', '57.7%', '4.04 m', '88.9 m²'],
            ['45°', '12 in 12', '100%', '4.95 m', '108.9 m²'],
          ],
        },
      },
      {
        h: 'Rafter length formula',
        p: [
          'Multiply the horizontal distance by the slope factor √(1 + (rise ÷ run)²). At 30° the factor is 1.1547. Half the width plus the overhang is 3.5 m, so the rafter is 3.5 × 1.1547 = 4.04 m, before cutting at the ridge. A steeper roof needs longer rafters and more sheets for the same floor.',
        ],
      },
    ],
  },
  'solar-panel-calculator': {
    title: 'Solar Panel Calculator: kW and Panels for a Home',
    steps: [
      'Enter the monthly units and the price per unit from your bill.',
      'Set the "Share of use to cover" and the "Peak sun hours per day" for your place.',
      'Adjust panel size, installed cost per kW and the subsidy you expect.',
      'Read system size, roof area, first-year saving and payback time.',
    ],
    faq: [
      { q: 'What are peak sun hours?', a: 'The hours of full-strength sunlight that would give the same energy as a whole real day. Most of India gets 4.5 to 5.5, northern Europe about 2.5 to 3.' },
      { q: 'How many units does a 1 kW solar system make per day?', a: 'About 3.8 units on average with 4.8 sun hours and 20% losses, or roughly 117 a month. Monsoon months give less and April and May more.' },
    ],
    more: [
      {
        h: 'Solar system size by monthly units',
        p: [
          'For 4.8 sun hours, 20% losses, 540 W panels and ₹55,000 per kW before any subsidy.',
        ],
        table: {
          head: ['Units per month', 'System', 'Panels', 'Panel area', 'Cost'],
          rows: [
            ['150', '1.62 kW', '3', '83 sq ft', '₹89,100'],
            ['200', '2.16 kW', '4', '111 sq ft', '₹1,18,800'],
            ['300', '2.7 kW', '5', '138 sq ft', '₹1,48,500'],
            ['400', '3.78 kW', '7', '194 sq ft', '₹2,07,900'],
            ['500', '4.32 kW', '8', '221 sq ft', '₹2,37,600'],
          ],
        },
      },
      {
        h: 'Check the sanctioned load first',
        p: [
          'With net metering, many electricity companies limit the solar size to the sanctioned load on your bill. Shade counts as well: a water tank that covers one panel can pull down the whole string, unless each panel has its own micro-inverter or optimiser.',
        ],
      },
    ],
  },
  'stair-calculator': {
    title: 'Stair Calculator: Steps, Riser and Tread',
    steps: [
      'Choose cm or inches and enter the "Floor-to-floor height".',
      'Set the "Preferred step height" and the "Step depth (tread)".',
      'Add the "Floor length available" to see if the stairs fit.',
      'Compare the other step counts in the table and pick one marked Good.',
    ],
    faq: [
      { q: 'Why is there one tread less than risers?', a: 'The upper floor acts as the last step. Turn on the option for a level top step if your stairs have a full tread at the top.' },
      { q: 'What if the stairs are too long for the space?', a: 'Use steps that are slightly higher, or turn the stairs with a landing in the middle. With a landing, each flight needs only its own share of the length.' },
    ],
    more: [
      {
        h: 'Number of steps by floor height',
        p: [
          'For a preferred step of 17 cm and a depth of 28 cm.',
        ],
        table: {
          head: ['Floor to floor', 'Steps', 'Step height', 'Length on the floor'],
          rows: [
            ['270 cm', '16', '16.88 cm', '420 cm'],
            ['300 cm', '18', '16.67 cm', '476 cm'],
            ['305 cm (10 ft)', '18', '16.94 cm', '476 cm'],
            ['320 cm', '19', '16.84 cm', '504 cm'],
            ['335 cm (11 ft)', '20', '16.75 cm', '532 cm'],
            ['360 cm', '21', '17.14 cm', '560 cm'],
          ],
        },
      },
      {
        h: 'Mistakes when measuring stairs',
        p: [
          'Measure from finished floor to finished floor, with tiles on both levels. If the tiles come later, the first or last step ends up 2 to 5 cm off, and people trip there. Also check the headroom: about 2 m is needed above every step.',
        ],
      },
    ],
  },
  'tile-calculator': {
    title: 'Tile Calculator: Tiles and Boxes for a Floor',
    steps: [
      'Enter the length and width of the area in feet or metres.',
      'Choose the "Tile size", or Custom size for your own millimetres.',
      'Set the joint width, the Wastage and the "Tiles per box" from the label.',
      'Read tiles, boxes, grout and adhesive.',
    ],
    faq: [
      { q: 'How much wastage should I add?', a: 'About 10% for straight laying in a simple room, 15% for diagonal patterns or rooms with many corners.' },
      { q: 'How many 2 × 2 ft tiles are in 100 sq ft?', a: '25 tiles cover 100 sq ft without any waste. With 10% wastage and whole tiles, plan 28 to 29. A 600 mm tile is a little smaller than 2 ft, which adds one.' },
    ],
    more: [
      {
        h: 'Number of tiles by room and tile size',
        p: [
          'With 10% wastage and a 2 mm joint. Boxes assume four tiles each.',
        ],
        table: {
          head: ['Room', '1 × 1 ft', '2 × 2 ft', '2 × 4 ft'],
          rows: [
            ['8 × 6 ft (48 sq ft)', '54', '14 (4 boxes)', '7'],
            ['10 × 10 ft (100 sq ft)', '113', '29 (8 boxes)', '15'],
            ['12 × 10 ft (120 sq ft)', '135', '34 (9 boxes)', '17'],
            ['12 × 15 ft (180 sq ft)', '202', '51 (13 boxes)', '26'],
          ],
        },
      },
      {
        h: 'Tiles for bathroom walls',
        p: [
          'Add the lengths of all walls and enter the sum as "Area length", with the tiled height as "Area width". A 5 × 7 ft bathroom has 24 ft of wall. Tiled to 7 ft that is 168 sq ft, minus about 17 sq ft for the door.',
        ],
      },
    ],
  },
  'tyre-size-calculator': {
    title: 'Tyre Size Calculator: Compare Two Tyres',
    steps: [
      'Type the size on your sidewall in "Current tyre".',
      'Type the size you want in "New tyre".',
      'Enter a speed in "Speedometer shows (km/h)".',
      'Read the difference in diameter, the real speed and the ground clearance change.',
    ],
    faq: [
      { q: 'What does 185/65 R15 mean?', a: 'The tyre is 185 mm wide, the sidewall is 65% of that width, R means radial and it fits a 15-inch rim.' },
      { q: 'Does a bigger tyre change the odometer?', a: 'Yes. A tyre that is 3% larger turns less often, so the car counts about 3% fewer kilometres than it really covers. Your mileage then looks worse than it is.' },
    ],
    more: [
      {
        h: 'Common tyre changes compared',
        p: [
          'The last column is the real speed when the speedometer shows 100 km/h.',
        ],
        table: {
          head: ['From', 'To', 'Diameter', 'Real speed'],
          rows: [
            ['165/80 R14', '185/65 R15', '+0.31%', '100.3 km/h'],
            ['185/65 R15', '195/60 R15', '−1.05%', '99 km/h'],
            ['195/55 R16', '205/55 R16', '+1.77%', '101.8 km/h'],
            ['185/65 R15', '205/65 R15', '+4.18%', '104.2 km/h'],
            ['90/90-17', '100/90-17', '+3.03%', '103 km/h'],
          ],
        },
      },
      {
        h: 'Tyre diameter formula',
        p: [
          'Diameter = rim × 25.4 + 2 × width × ratio ÷ 100. For 185/65 R15: 15 × 25.4 = 381 mm, plus two sidewalls of 120.25 mm, makes 621.5 mm. Note that a wider tyre with the same ratio is also taller, which is why 205/65 R15 fails the 3% rule.',
        ],
      },
    ],
  },
  'wallpaper-calculator': {
    title: 'Wallpaper Calculator: How Many Rolls You Need',
    steps: [
      'Enter room length, room width and wall height.',
      'Choose under Cover whether all four walls or one wall gets paper.',
      'Copy roll width, roll length and pattern repeat from the label.',
      'Read "Rolls needed" and add one spare roll for mistakes.',
    ],
    faq: [
      { q: 'Why does the pattern repeat matter?', a: 'Each strip must start at the same point of the pattern. A large repeat wastes paper, and can cut the strips per roll from three to two.' },
      { q: 'How many rolls for one feature wall?', a: 'A 4 m wall of 2.7 m height needs 8 strips. With three strips per roll that is 3 rolls, and one strip is left over.' },
    ],
    more: [
      {
        h: 'Strips per roll by wall height',
        p: [
          'For a standard roll of 53 cm × 10.05 m, with 10 cm for trimming. The room is 4 × 3.5 m with one door, which needs 27 strips.',
        ],
        table: {
          head: ['Wall height', 'Plain paper', '53 cm repeat', '64 cm repeat'],
          rows: [
            ['2.4 m', '4 strips, 7 rolls', '3 strips, 9 rolls', '3 strips, 9 rolls'],
            ['2.7 m', '3 strips, 9 rolls', '3 strips, 9 rolls', '3 strips, 9 rolls'],
            ['3 m', '3 strips, 9 rolls', '3 strips, 9 rolls', '3 strips, 9 rolls'],
            ['3.3 m', '2 strips, 14 rolls', '2 strips, 14 rolls', '2 strips, 14 rolls'],
          ],
        },
      },
      {
        h: 'Rolls sold in India',
        p: [
          'Many shops sell rolls marked "57 sq ft". That is 53 cm × 10 m, which is 5.3 m². Because of trimming, one such roll covers only about 45 to 50 sq ft of wall. Imported rolls can be 70 cm or 106 cm wide, so read the label.',
        ],
      },
    ],
  },
  'water-tank-volume': {
    steps: [
      'Choose the "Tank shape": upright cylinder, rectangular, lying cylinder or sphere.',
      'Enter the inside dimensions in metres or feet.',
      'Set the "Water depth" slider to the present level.',
      'Enter people, daily use and pump flow to see how long the tank lasts and fills.',
    ],
    faq: [
      { q: 'Why is a half-full lying tank not linear?', a: 'The tank is widest in the middle, so each centimetre of water there holds more than a centimetre near the top or bottom. The calculator uses the exact circle segment.' },
      { q: 'How many litres is one cubic foot of water?', a: '28.3 litres. One cubic metre is 1,000 litres, and one US gallon is 3.785 litres.' },
    ],
    more: [
      {
        h: 'Tank size and litres chart',
        p: [
          'Inside measurements. The last column is for four people who use 135 litres each a day.',
        ],
        table: {
          head: ['Tank', 'Inside size', 'Litres', 'Days'],
          rows: [
            ['Round', '0.8 m wide, 1 m high', '503', '0.9'],
            ['Round', '1 m wide, 1.3 m high', '1,021', '1.9'],
            ['Round', '1.2 m wide, 1.8 m high', '2,036', '3.8'],
            ['Rectangular', '4 × 4 × 4 ft', '1,812', '3.4'],
            ['Rectangular', '6 × 4 × 4 ft', '2,718', '5'],
            ['Rectangular', '8 × 6 × 5 ft', '6,796', '12.6'],
          ],
        },
      },
      {
        h: 'Litres by hand',
        p: [
          'For feet, multiply length, width and depth and then by 28.3. For a round tank in metres, multiply 785 by the width twice and by the height. A full 1,000 litre tank puts a tonne on the roof slab, so ask an engineer before adding one.',
        ],
      },
    ],
  },
  'birthday-countdown': {
    faq: [
      { q: 'What happens with a 29 February birthday?', a: 'In years that are not leap years, the countdown uses 28 February.' },
      { q: 'What is a half birthday?', a: 'The day six months after your birthday. For 15 August it is 15 February. If the later month is shorter, the last day is used, so 31 August gives 28 February.' },
    ],
    more: [
      {
        h: 'When do I turn 10,000 days old?',
        p: [
          'Day milestones fall on a normal calendar date that few people know. These ages are averages and can shift by a day or two with leap years.',
        ],
        table: {
          head: ['Days lived', 'Age', 'Example, born 15 August 2000'],
          rows: [
            ['1,000', '2 years 9 months', '12 May 2003'],
            ['5,000', '13 years 8 months', '24 April 2014'],
            ['10,000', '27 years 4 months', '1 January 2028'],
            ['15,000', '41 years', '9 September 2041'],
            ['20,000', '54 years 9 months', '19 May 2055'],
          ],
        },
      },
      {
        h: 'Weekday of the next birthday',
        p: [
          'Your birthday moves one weekday forward each year, and two when a 29 February lies in between. After a Friday birthday the next one is on a Saturday or a Sunday. The table on the page marks Saturdays and Sundays for the next ten years.',
        ],
      },
    ],
  },
  'business-days-until': {
    steps: [
      'Set the "Start date" and the Deadline.',
      'Choose your Weekend, for example "Sunday only".',
      'Paste holidays as YYYY-MM-DD, one per line.',
      'Read the business days left and the table by month.',
    ],
    faq: [
      { q: 'Are public holidays included automatically?', a: 'No, because they differ by country, state and company. Paste your holiday dates, one per line, and they are taken off.' },
      { q: 'Is the start date counted?', a: 'Only if you tick "Count the start date". The deadline is always counted when it is a working day.' },
    ],
    more: [
      {
        h: 'Working days per month in 2027',
        p: [
          'The first day of the month is counted. The three national holidays of India are taken off: 26 January, 15 August (a Sunday) and 2 October (a Saturday).',
        ],
        table: {
          head: ['Month', '5-day week', '6-day week'],
          rows: [
            ['January', '20', '25'],
            ['February', '20', '24'],
            ['March', '23', '27'],
            ['April', '22', '26'],
            ['May', '21', '26'],
            ['June', '22', '26'],
            ['July', '22', '27'],
            ['August', '22', '26'],
            ['September', '22', '26'],
            ['October', '21', '25'],
            ['November', '22', '26'],
            ['December', '23', '27'],
          ],
        },
      },
      {
        h: 'Offices with alternate Saturdays',
        p: [
          'Banks in India close on the second and fourth Saturday. Choose "Sunday only" and paste those Saturdays in the holiday box as dates. For 2027 the first three are 9 January, 23 January and 13 February. Bank holidays differ by state, so take them from the list of your state.',
        ],
      },
    ],
  },
  'chinese-zodiac': {
    title: 'Chinese Zodiac Calculator: Animal by Birth Date',
    steps: [
      'Pick your "Date of birth".',
      'Read "Your animal" with its element, and the day on which that Chinese year began.',
      'See best matches, the opposite sign and other years of the same animal below.',
    ],
    faq: [
      { q: 'Why is my sign from the year before?', a: 'You were born before the Chinese New Year of that calendar year, so you still belong to the previous animal.' },
      { q: 'What is the animal for people born in January 2000?', a: 'The Earth Rabbit of 1999. The Year of the Dragon began on 5 February 2000, so only people born from that day on are Metal Dragons.' },
    ],
    more: [
      {
        h: 'Chinese zodiac years 1994 to 2005',
        p: [
          'If you were born before the date in the last column, take the animal from the row above.',
        ],
        table: {
          head: ['Year', 'Animal', 'Chinese New Year'],
          rows: [
            ['1994', 'Wood Dog', '10 February'],
            ['1995', 'Wood Pig', '31 January'],
            ['1996', 'Fire Rat', '19 February'],
            ['1997', 'Fire Ox', '7 February'],
            ['1998', 'Earth Tiger', '28 January'],
            ['1999', 'Earth Rabbit', '16 February'],
            ['2000', 'Metal Dragon', '5 February'],
            ['2001', 'Metal Snake', '24 January'],
            ['2002', 'Water Horse', '12 February'],
            ['2003', 'Water Goat', '1 February'],
            ['2004', 'Wood Monkey', '22 January'],
            ['2005', 'Wood Rooster', '9 February'],
          ],
        },
      },
      {
        h: 'Why your year repeats after 60 years',
        p: [
          'Twelve animals and five elements make a cycle of 60 years, because each element rules two years in a row. The Metal Dragon of 2000 comes back in 2060. Even years are yang and odd years are yin, so there is never a yin Dragon.',
        ],
      },
    ],
  },
  'days-until': {
    title: 'Days Until Calculator with Live Countdown',
    faq: [
      { q: 'Is today counted?', a: 'No. Tomorrow is one day away. The live clock counts down to the exact time you set.' },
      { q: 'Why does the live clock show one day less than the big number?', a: 'The big number counts calendar dates. The clock counts full 24-hour days, so at noon an event at midnight in two days is 1 day and 12 hours away.' },
    ],
    more: [
      {
        h: 'Days between fixed Indian dates',
        p: [
          'These gaps stay the same every year. Only the one that crosses 29 February grows by a day in a leap year.',
        ],
        table: {
          head: ['From', 'To', 'Days'],
          rows: [
            ['New Year, 1 January', 'Republic Day, 26 January', '25'],
            ['Republic Day, 26 January', 'Independence Day, 15 August', '201 (202 in a leap year)'],
            ['Independence Day, 15 August', 'Gandhi Jayanti, 2 October', '48'],
            ['Gandhi Jayanti, 2 October', 'Christmas, 25 December', '84'],
            ['Christmas, 25 December', 'New Year, 1 January', '7'],
          ],
        },
      },
      {
        h: 'Plan an exam or a trip',
        p: [
          'Look at the weekday count rather than the days. An exam 60 days away leaves only 42 to 44 weekdays, and the rest are Saturdays and Sundays. For Diwali, Eid or Holi, type the date yourself, because they move every year.',
        ],
      },
    ],
  },
  'decimal-time-converter': {
    steps: [
      'Type a time such as 7:45 in "Time (hours:minutes)", or 7:45:30 with seconds.',
      'Or type 7.75 in "Decimal hours" to go the other way.',
      'Read the value in decimal hours, minutes, seconds and days.',
      'Download the minute chart with the CSV button if you need it often.',
    ],
    faq: [
      { q: 'Why is 7:30 not 7.3 hours?', a: 'An hour has 60 minutes, not 100. Thirty minutes is half an hour, so 7:30 is 7.5 hours.' },
      { q: 'How do I convert time to decimal in Excel?', a: 'Multiply the cell by 24, for example =A1*24, and format the result as Number. Excel stores a time as a part of a day, so 7:45 is 0.3229 inside.' },
    ],
    more: [
      {
        h: 'Hours and minutes to decimal hours',
        p: [
          'Only the minutes change. Divide them by 60 and put the result behind the full hours.',
        ],
        table: {
          head: ['Time', 'Working', 'Decimal hours'],
          rows: [
            ['4:06', '6 ÷ 60 = 0.1', '4.1'],
            ['5:25', '25 ÷ 60 = 0.4167', '5.4167'],
            ['7:50', '50 ÷ 60 = 0.8333', '7.8333'],
            ['8:07', '7 ÷ 60 = 0.1167', '8.1167'],
            ['8:20', '20 ÷ 60 = 0.3333', '8.3333'],
            ['9:15', '15 ÷ 60 = 0.25', '9.25'],
            ['37:30', '30 ÷ 60 = 0.5', '37.5'],
          ],
        },
      },
      {
        h: 'Rounding costs money',
        p: [
          '8:20 rounded to 8.33 hours is 12 seconds short, which nobody notices. Written as 8.2 it is eight minutes short. Keep at least two decimals and round the weekly total, not each day. At ₹300 an hour, those eight minutes are worth ₹40.',
        ],
      },
    ],
  },
  'leap-year-checker': {
    title: 'Leap Year Checker and List of Leap Years',
    steps: [
      'Enter a Year to see Yes or No with the reason.',
      'Look at the previous and next leap year and the weekday of 29 February.',
      'For a list, fill in "List leap years from" and "to".',
      'Copy the list of years from the box below.',
    ],
    faq: [
      { q: 'Why was 1900 not a leap year?', a: 'Century years are leap years only if they can be divided by 400. That is true for 2000, but not for 1900 or 2100.' },
      { q: 'When is the next leap year?', a: 'After 2024 it is 2028, then 2032. The year 2096 is followed by 2104, because 2100 is skipped, so there is a gap of eight years.' },
    ],
    more: [
      {
        h: 'Century years: leap or not',
        p: [
          'A cycle of 400 years has 97 leap years. The average year is then 365.2425 days long, very close to the 365.2422 days the sun needs.',
        ],
        table: {
          head: ['Year', 'Leap year?', 'Reason'],
          rows: [
            ['1600', 'Yes', '1600 ÷ 400 = 4'],
            ['1700, 1800, 1900', 'No', 'Not divisible by 400'],
            ['2000', 'Yes', '2000 ÷ 400 = 5'],
            ['2100, 2200, 2300', 'No', 'Not divisible by 400'],
            ['2400', 'Yes', '2400 ÷ 400 = 6'],
          ],
        },
      },
      {
        h: 'Leap year errors in software',
        p: [
          'Excel treats 1900 as a leap year and accepts 29 February 1900. It copied this from Lotus 1-2-3, so its dates before 1 March 1900 show the wrong weekday. In your own code, test for 400 first, then 100, then 4, and always try 1900 and 2000.',
        ],
      },
    ],
  },
  'military-time': {
    steps: [
      'Type any time, such as 1430, 14:30 or 2:30 pm, in the Time box.',
      'Or press Now for the present time.',
      'Read the military, 12-hour and 24-hour forms and the spoken line.',
      'Use the chart below for full hours, or save it as CSV.',
    ],
    faq: [
      { q: 'Is midnight 0000 or 2400?', a: 'Both are used. 0000 is the start of a day and 2400 the end of the day before. This converter shows midnight as 0000.' },
      { q: 'How do you say 1745 in military time?', a: '"Seventeen forty-five hours". Full hours use "hundred": 0800 is "zero eight hundred hours".' },
    ],
    more: [
      {
        h: 'Rule for changing 24-hour time to am and pm',
        p: [
          'The usual slip is 1200. It is noon, so the time is 12 pm.',
        ],
        table: {
          head: ['24-hour time', 'What to do', '12-hour time'],
          rows: [
            ['0000 to 0059', 'Hour becomes 12, add am', '0015 is 12:15 am'],
            ['0100 to 1159', 'Keep the hour, add am', '0940 is 9:40 am'],
            ['1200 to 1259', 'Keep the hour, add pm', '1230 is 12:30 pm'],
            ['1300 to 2359', 'Subtract 12, add pm', '1745 is 5:45 pm'],
          ],
        },
      },
      {
        h: 'Train tickets just after midnight',
        p: [
          'Indian Railways prints 24-hour times. A train at 00:10 on 15 March leaves ten minutes after midnight, so you go to the station late in the evening of the 14th. People who read only the date arrive a day late.',
        ],
      },
    ],
  },
  'moon-phase': {
    steps: [
      'Pick a Date and a Time. The page starts with today at 21:00.',
      'Set "Seen from" to Northern or Southern.',
      'Read the phase, the lit part in percent and the age in days.',
      'Scroll down for the month calendar and the upcoming phases.',
    ],
    faq: [
      { q: 'Why does the moon look flipped in the south?', a: 'Observers in the southern hemisphere stand the other way up compared with those in the north, so the lit side appears on the opposite side. Use the switch to change the view.' },
      { q: 'How many days are there from full moon to new moon?', a: 'About 14.8 days. A full cycle from new moon to new moon takes 29.53 days on average, which is why a month can hold two full moons.' },
    ],
    more: [
      {
        h: 'Full moon and new moon dates in 2027 (IST)',
        p: [
          'Dates are for Indian Standard Time. In Europe or America the same moment can fall on the day before.',
        ],
        table: {
          head: ['Full moon', 'New moon'],
          rows: [
            ['22 January', '8 January'],
            ['21 February', '6 February'],
            ['22 March', '8 March'],
            ['21 April', '7 April'],
            ['20 May', '6 May'],
            ['19 June', '5 June'],
            ['18 July', '4 July'],
            ['17 August', '2 and 31 August'],
            ['16 September', '30 September'],
            ['15 October', '29 October'],
            ['14 November', '28 November'],
            ['13 December', '28 December'],
          ],
        },
      },
      {
        h: 'Full moon and Purnima',
        p: [
          'Purnima is a lunar day that ends at the exact full moon, so it often begins on the day before. Festivals follow the panchang and the local sunrise rule. Check a panchang for fasting days instead of this table. Amavasya relates to the new moon in the same way.',
        ],
      },
    ],
  },
  'numerology-number': {
    steps: [
      'Type the "Full name" in Latin letters.',
      'Pick the "Date of birth".',
      'Choose Pythagorean or Chaldean, and decide about master numbers.',
      'Read the life path, birthday, personal year and name numbers.',
    ],
    faq: [
      { q: 'What are master numbers?', a: '11, 22 and 33 are not reduced to a single digit in many systems. Turn the option off to reduce them to 2, 4 and 6.' },
      { q: 'Which name should I enter?', a: 'Tradition uses the full name on the birth certificate for the destiny number. Some people also test the name they use every day. The date numbers do not change with the name.' },
    ],
    more: [
      {
        h: 'Pythagorean and Chaldean letter values',
        p: [
          'Chaldean has no letter for 9.',
        ],
        table: {
          head: ['Value', 'Pythagorean', 'Chaldean'],
          rows: [
            ['1', 'A J S', 'A I J Q Y'],
            ['2', 'B K T', 'B K R'],
            ['3', 'C L U', 'C G L S'],
            ['4', 'D M V', 'D M T'],
            ['5', 'E N W', 'E H N X'],
            ['6', 'F O X', 'U V W'],
            ['7', 'G P Y', 'O Z'],
            ['8', 'H Q Z', 'F P'],
            ['9', 'I R', 'none'],
          ],
        },
      },
      {
        h: 'Life path number, step by step',
        p: [
          'Take 14 July 1995. Day: 1 + 4 = 5. Month: 7. Year: 1 + 9 + 9 + 5 = 24, and 2 + 4 = 6. The sum 5 + 7 + 6 is 18, and 1 + 8 gives life path 9. In India this total is called bhagyank, and the number from the day alone, here 5, is the mulank.',
        ],
      },
    ],
  },
  'time-card-calculator': {
    title: 'Time Card Calculator: Work Hours, Breaks, Pay',
    steps: [
      'Enter Start, End and Break for each day. Times are on a 24-hour clock, such as 17:30.',
      'Press "Add day" for more rows.',
      'Set "Pay per hour", rounding and the overtime limits.',
      'Read total hours, overtime and pay, and save the card with the CSV button.',
    ],
    faq: [
      { q: 'Can I enter night shifts?', a: 'Yes. If the end time is earlier than the start time, the shift is counted past midnight.' },
      { q: 'Should rounding be on?', a: 'Only if your employer rounds. "Nearest 15 min" turns 8:07 into 8:00 and 8:08 into 8:15, which can go either way. Leave "No rounding" on to check your own payslip.' },
    ],
    more: [
      {
        h: 'Weekly time card example',
        p: [
          'Six days, 9:30 to 18:30 with a 30 minute break, and Saturday until 20:00. Weekly overtime starts after 48 hours at double pay, and the rate is ₹200.',
        ],
        table: {
          head: ['Item', 'Hours', 'How it is counted'],
          rows: [
            ['Monday to Friday', '42:30', '5 days of 8:30'],
            ['Saturday', '10:00', '9:30 to 20:00, less 30 min'],
            ['Regular part', '48:00', '48 × ₹200 = ₹9,600'],
            ['Overtime part', '4:30', '4.5 × ₹400 = ₹1,800'],
            ['Total', '52:30', '₹11,400'],
          ],
        },
      },
      {
        h: 'A night shift row',
        p: [
          'Start 22:00, end 06:00, break 45. The row shows 7:15, because the end is on the next morning. Write the day on which the shift starts. With "Weekly overtime after (h)" set to 48, six such nights give 43:30 and no overtime.',
        ],
      },
    ],
  },
  'what-day-was-it': {
    steps: [
      'Pick a Date, or type day, month and year in the field.',
      'Read the weekday and how many days ago it was.',
      'See the day of the year, the ISO week and the leap year line.',
      'Look at the table for the same date in the five years before and after.',
    ],
    faq: [
      { q: 'How far back does it work?', a: 'To the year 100. Dates before October 1582 use the modern calendar extended backwards, so they can differ from historical records.' },
      { q: 'How can I work out the weekday in my head?', a: 'Remember one date. 4 April, 6 June, 8 August, 10 October and 12 December always share one weekday within a year. Count from the nearest of them.' },
    ],
    more: [
      {
        h: 'Weekdays of famous dates',
        table: {
          head: ['Date', 'Weekday', 'Event'],
          rows: [
            ['2 October 1869', 'Saturday', 'Birth of Mahatma Gandhi'],
            ['15 August 1947', 'Friday', 'Independence of India'],
            ['26 January 1950', 'Thursday', 'First Republic Day'],
            ['20 July 1969', 'Sunday', 'First moon landing'],
            ['25 June 1983', 'Saturday', 'India wins the cricket World Cup'],
            ['1 January 2000', 'Saturday', 'Start of the year 2000'],
            ['2 April 2011', 'Saturday', 'India wins the World Cup again'],
          ],
        },
      },
      {
        h: 'Why weekdays move',
        p: [
          'A normal year has 52 weeks and one day, so a date moves one weekday forward each year. If a 29 February lies in between, it moves two. That is why 15 August was a Friday in 1947 and came back to Friday in 1952, 1958, 1969 and 1975, with gaps of 5, 6, 11 and 6 years.',
        ],
      },
    ],
  },
  'zodiac-sign': {
    steps: [
      'Pick your "Date of birth". The year only matters if you were born next to a sign change.',
      'Read "Your sun sign" with its dates and Hindi name.',
      'Compare it with the other eleven in the table of dates below.',
    ],
    faq: [
      { q: 'Is this the same as my Vedic rashi?', a: 'Usually not. A Vedic rashi is based on the position of the moon and a different zodiac, and needs your birth time and place.' },
      { q: 'I was born on the day a sign changes. Which one is mine?', a: 'The sun enters a sign at a certain hour, and that hour shifts from year to year. For the first or last day of a sign you need a chart with birth time and place.' },
    ],
    more: [
      {
        h: 'Zodiac signs in Hindi with planet and quality',
        p: [
          'Older astrology, and the Vedic system, gives Scorpio to Mars, Aquarius to Saturn and Pisces to Jupiter.',
        ],
        table: {
          head: ['Sign', 'Hindi name', 'Ruling planet', 'Quality'],
          rows: [
            ['Aries', 'Mesh (मेष)', 'Mars', 'Cardinal'],
            ['Taurus', 'Vrishabh (वृषभ)', 'Venus', 'Fixed'],
            ['Gemini', 'Mithun (मिथुन)', 'Mercury', 'Mutable'],
            ['Cancer', 'Kark (कर्क)', 'Moon', 'Cardinal'],
            ['Leo', 'Simha (सिंह)', 'Sun', 'Fixed'],
            ['Virgo', 'Kanya (कन्या)', 'Mercury', 'Mutable'],
            ['Libra', 'Tula (तुला)', 'Venus', 'Cardinal'],
            ['Scorpio', 'Vrishchik (वृश्चिक)', 'Pluto', 'Fixed'],
            ['Sagittarius', 'Dhanu (धनु)', 'Jupiter', 'Mutable'],
            ['Capricorn', 'Makar (मकर)', 'Saturn', 'Cardinal'],
            ['Aquarius', 'Kumbh (कुंभ)', 'Uranus', 'Fixed'],
            ['Pisces', 'Meen (मीन)', 'Neptune', 'Mutable'],
          ],
        },
      },
    ],
  },
  'chess-clock': {
    faq: [
      { q: 'What is the difference between increment and delay?', a: 'An increment adds seconds to your clock after each move, so unused time can build up. With a delay the clock waits that long before it runs, and nothing is added.' },
      { q: 'Who starts the clock?', a: 'The player with the black pieces taps their own side, and White\'s time begins to run. The tap by Black is not counted as a move.' },
    ],
    more: [
      {
        h: 'Chess time controls',
        p: [
          'The first number is minutes for each player, the second the seconds added per move. The estimate assumes a game of 60 moves.',
        ],
        table: {
          head: ['Time control', 'Type', 'Longest time per player'],
          rows: [
            ['1 + 0', 'Bullet', '1 minute'],
            ['3 + 2', 'Blitz', '5 minutes'],
            ['5 + 0', 'Blitz', '5 minutes'],
            ['10 + 0', 'Rapid online, blitz under FIDE rules', '10 minutes'],
            ['15 + 10', 'Rapid', '25 minutes'],
            ['90 + 30', 'Classical', '2 hours'],
          ],
        },
      },
      {
        h: 'Rules that people argue about',
        p: [
          'Press the clock with the same hand that moved the piece. If your time runs out you lose, unless the opponent has no way left to give mate, in which case it is a draw. In a club game, stop the clock before you ask the arbiter.',
        ],
      },
    ],
  },
  'click-speed-test': {
    title: 'CPS Test: Clicks per Second in 1 to 60 Seconds',
    faq: [
      { q: 'What is a good CPS score?', a: 'Most people reach 5 to 7 clicks per second over five seconds. Above 10 is very fast and usually needs special techniques.' },
      { q: 'Does holding the mouse button or a key count?', a: 'No. Each press counts once, and keys that repeat while held down are ignored. Clicks in the first 0.9 seconds after the end are ignored too, so late ones do not start a new test.' },
    ],
    more: [
      {
        h: 'CPS and number of clicks',
        p: [
          'Scores fall as the test gets longer, because the forearm tires. Compare your 5 second result only with other 5 second results.',
        ],
        table: {
          head: ['Clicks per second', 'In 5 seconds', 'In 10 seconds', 'In 60 seconds'],
          rows: [
            ['4', '20', '40', '240'],
            ['6', '30', '60', '360'],
            ['8', '40', '80', '480'],
            ['10', '50', '100', '600'],
            ['12', '60', '120', '720'],
          ],
        },
      },
      {
        h: 'Jitter, butterfly and drag clicking',
        p: [
          'Jitter clicking tenses the arm so the finger shakes. Butterfly clicking uses two fingers in turn on one button. Drag clicking slides a finger over a rough button. Many Minecraft servers ban the last two. Stop if your hand or wrist hurts.',
        ],
      },
    ],
  },
  'coin-flip': {
    faq: [
      { q: 'I got heads six times in a row. Is it broken?', a: 'No. In 100 flips a streak of six or more is more likely than not. Every flip is independent of the one before.' },
      { q: 'Is a real coin exactly fair?', a: 'Almost. A large study with over 350,000 hand flips found that a coin lands on the side it started on about 51% of the time. A digital flip has no starting side.' },
    ],
    more: [
      {
        h: 'Chance of heads several times in a row',
        table: {
          head: ['Flips', 'Chance that all are heads', 'In percent'],
          rows: [
            ['1', '1 in 2', '50%'],
            ['2', '1 in 4', '25%'],
            ['3', '1 in 8', '12.5%'],
            ['4', '1 in 16', '6.25%'],
            ['5', '1 in 32', '3.13%'],
            ['6', '1 in 64', '1.56%'],
            ['10', '1 in 1,024', '0.1%'],
          ],
        },
      },
      {
        h: 'How close to 50% you get',
        p: [
          'In 100 flips the share of heads is usually between 40% and 60%. In 10,000 flips it is usually between 49% and 51%. An exact 50 to 50 result in 100 flips happens only about 8% of the time. Set "Coins per flip" to 10,000 and watch the percentages settle.',
        ],
      },
    ],
  },
  'lottery-number-picker': {
    title: 'Lottery Number Generator with Jackpot Odds',
    steps: [
      'Choose the Lottery, or "Custom game" for your own format.',
      'Enter how many Lines you want, up to 100.',
      'Read the numbers and the odds below them.',
      'Press "Pick again" for new ones, or copy or download the list.',
    ],
    faq: [
      { q: 'Do these numbers have a better chance of winning?', a: 'No. Every combination has the same chance. Random picks only help you avoid popular patterns such as birthdays, which many winners would share.' },
      { q: 'Are five lines five times as likely to win?', a: 'Yes, if all five are different. The chance is still tiny: five lines of 6 from 49 give 1 in about 28 lakh.' },
    ],
    more: [
      {
        h: 'Jackpot odds by game',
        p: [
          'With one line of 6 from 49 every week, a jackpot comes once in about 2,69,000 years on average.',
        ],
        table: {
          head: ['Game', 'Pick', 'Chance per line'],
          rows: [
            ['6 from 49', '6 numbers', '1 in 13,983,816'],
            ['UK Lotto', '6 from 59', '1 in 45,057,474'],
            ['EuroMillions', '5 from 50 and 2 from 12', '1 in 139,838,160'],
            ['US Mega Millions', '5 from 70 and 1 from 24', '1 in 290,472,336'],
            ['US Powerball', '5 from 69 and 1 from 26', '1 in 292,201,338'],
          ],
        },
      },
      {
        h: 'Set up a custom game',
        p: [
          'Choose "Custom game" and enter how many numbers to pick, the highest number and any bonus numbers. An office draw with tickets 1 to 200 is "1 number, highest 200". Bonus numbers come from their own range. Set it to 0 if the game has none.',
        ],
      },
    ],
  },
  'random-date': {
    steps: [
      'Set the first and last day in From and To.',
      'Enter "How many" and choose a Format.',
      'Limit Days to weekdays or weekends if you need to.',
      'Press "Generate again" for a new set, then copy or download it.',
    ],
    faq: [
      { q: 'Are the start and end dates included?', a: 'Yes. Both can be picked, and every matching day in the range has the same chance.' },
      { q: 'Can I get random birthdays of adults?', a: 'Yes. Set To to the date 18 years ago and From to about 60 years ago. Every day in that range has the same chance.' },
    ],
    more: [
      {
        h: 'How many days are in your range',
        p: [
          'With "No repeats" on you cannot ask for more dates than there are days. Without it, 23 random days from one year already contain a repeat about half of the time.',
        ],
        table: {
          head: ['Range', 'All days', 'Weekdays', 'Weekend days'],
          rows: [
            ['One month', '28 to 31', '20 to 23', '8 to 10'],
            ['2026', '365', '261', '104'],
            ['1990 to 1999', '3,652', '2,610', '1,042'],
            ['2000 to 2026', '9,862', '7,044', '2,818'],
          ],
        },
      },
      {
        h: 'Test data that finds bugs',
        p: [
          'Random dates rarely hit the hard cases. Add 29 February, 31 December and 1 January by hand. Use the format 2026-01-05 in files, since 05/01/2026 is 5 January in India and 1 May in the United States. 28 February of a normal year is worth a test too.',
        ],
      },
    ],
  },
  'random-time': {
    steps: [
      'Set the earliest and latest time in From and To.',
      'Enter "How many" and pick the Steps.',
      'Choose 2:05 PM or 14:05 under Clock.',
      'Untick "Sort by time" for a random order, then copy the list.',
    ],
    faq: [
      { q: 'Can the range go past midnight?', a: 'Yes. If the end is earlier than the start, for example 22:00 to 06:00, the range continues into the next day.' },
      { q: 'How do I get a random time in Excel?', a: '=TIME(9,RANDBETWEEN(0,540),0) gives a random minute between 9:00 and 18:00. Format the cell as Time. It changes every time the sheet is calculated.' },
    ],
    more: [
      {
        h: 'How many times are possible',
        p: [
          'Both ends of the range can be picked. Few possible times mean that the same one comes up more often, since repeats are allowed.',
        ],
        table: {
          head: ['Steps', '09:00 to 18:00', '22:00 to 06:00'],
          rows: [
            ['Any minute', '541', '481'],
            ['Every 5 minutes', '109', '97'],
            ['Every 15 minutes', '37', '33'],
            ['Every half hour', '19', '17'],
            ['Full hours', '10', '9'],
          ],
        },
      },
      {
        h: 'Ideas for teachers and shift leads',
        p: [
          'For clock practice, choose steps of five minutes and the 12-hour form, and let the class draw the hands. For spot checks, make one list for the week on Monday and keep it to yourself. Set the range to the working hours so that no check falls in the lunch break.',
        ],
      },
    ],
  },
  'reaction-time-test': {
    faq: [
      { q: 'What is a normal reaction time?', a: 'Most adults react to a visual signal in 200 to 300 ms on a computer. Part of that is the delay of the screen and mouse.' },
      { q: 'Why does it say "Too soon"?', a: 'You clicked before the pad turned green. The wait is random, between 1.2 and 4.2 seconds, so that you cannot learn the rhythm. That round is not counted.' },
    ],
    more: [
      {
        h: 'What a quarter of a second means on the road',
        p: [
          'Distance covered before anything happens. Drivers need about one second or more in traffic, because they must also notice, decide and move the foot.',
        ],
        table: {
          head: ['Speed', 'In 250 ms', 'In 1 second'],
          rows: [
            ['30 km/h', '2.1 m', '8.3 m'],
            ['50 km/h', '3.5 m', '13.9 m'],
            ['60 km/h', '4.2 m', '16.7 m'],
            ['80 km/h', '5.6 m', '22.2 m'],
            ['100 km/h', '6.9 m', '27.8 m'],
          ],
        },
      },
      {
        h: 'Getting a fair result',
        p: [
          'Use a wired mouse and close other tabs. A 60 Hz screen draws a new picture every 16.7 ms, so times differ by that much for no fault of yours. Reactions are slower when you are tired and get slower with age. The median is a better guide than your best round.',
        ],
      },
    ],
  },
  'scoreboard': {
    title: 'Online Scoreboard for Games, Quiz and Sports',
    faq: [
      { q: 'What does “Win set” do?', a: 'It adds one set to that team and sets the points of all teams back to zero for the next set.' },
      { q: 'Can I correct a wrong point?', a: 'Press Undo to take back the last action, up to 100 steps. The −1 button removes a single point, and scores never go below zero.' },
    ],
    more: [
      {
        h: 'Point buttons and sets by sport',
        p: [
          'For two runs in cricket press +1 twice. Wides and no-balls are +1 as well.',
        ],
        table: {
          head: ['Game', 'Point buttons', 'A set or game ends at'],
          rows: [
            ['Volleyball', '+1', '25, lead of 2 (fifth set 15)'],
            ['Table tennis', '+1', '11, lead of 2'],
            ['Basketball', '+1 +2 +3', 'No sets, play to time'],
            ['Gully cricket', '+1 +4 +6', 'No sets, runs per innings'],
            ['Quiz', '+5 +10', 'Your own rule'],
          ],
        },
      },
      {
        h: 'Quiz night with several teams',
        p: [
          'Press "Add team" for up to eight teams and type over their names. The leader gets a coloured frame as long as there is no tie. Connect a laptop to the projector and press "Full screen" so that everyone sees the points.',
        ],
      },
    ],
  },
  'tally-counter': {
    title: 'Tally Counter Online: Click to Count',
    faq: [
      { q: 'Do I lose the count if I close the page?', a: 'No. Counts are stored in this browser and are there when you come back, unless you clear your browser data.' },
      { q: 'Can the counter go below zero?', a: 'Yes. The minus button subtracts one step each time, also from zero. Use the "Set to zero" button to start again.' },
    ],
    more: [
      {
        h: 'Ways to use the step',
        p: [
          'If you change the step later, the total so far stays as it is.',
        ],
        table: {
          head: ['Counting', 'Step', 'One press adds'],
          rows: [
            ['People at a gate', '1', '1 person'],
            ['Couples or pairs of shoes', '2', '2'],
            ['Eggs or cups by the dozen', '12', '12'],
            ['Japa mala rounds', '108', '108 beads'],
            ['Knitting rows, two at a time', '2', '2 rows'],
          ],
        },
      },
      {
        h: 'In and out at an event',
        p: [
          'Name one counter "In" and a second one "Out". People inside are In minus Out. The "Total" line adds all counters, so do not use it for this. On a computer the space bar and the plus key always work on the first counter, so put the busiest one at the top.',
        ],
      },
    ],
  },
  'yes-no-wheel': {
    faq: [
      { q: 'Does every slice have the same chance?', a: 'Yes. All slices have the same size and the same chance. Add a choice twice if you want it to win twice as often.' },
      { q: 'Can I use the wheel for a class or a giveaway?', a: 'Yes. Choose "My choices" and paste up to 60 names, one per line. For longer lists use the Random Line Picker, which also removes names that were drawn.' },
    ],
    more: [
      {
        h: 'Chances on each wheel',
        p: [
          'The wheel with 8 slices has the same chances as the one with two. It only looks more exciting while it turns.',
        ],
        table: {
          head: ['Wheel', 'Slices', 'Chance'],
          rows: [
            ['Yes / No', '2', '50% each'],
            ['With maybe', '3', '33.3% each'],
            ['8 slices', '4 yes, 4 no', '50% each'],
            ['My choices, 5 names', '5', '20% each'],
            ['My choices, 1 name twice among 5', '5', '40% for that name'],
          ],
        },
      },
      {
        h: 'When a wheel helps with a decision',
        p: [
          'Use it for choices that do not matter much, such as pizza or biryani. For bigger questions, watch your feeling when the result appears. If "Yes" disappoints you, you already know the answer. The last ten results stay below the wheel, so nobody can spin again in secret.',
        ],
      },
    ],
  },
  'bond-yield-calculator': {
    steps: [
      'Enter the "Face value" and the "Market price (clean)".',
      'Fill in the "Coupon rate (% per year)" and "Years to maturity".',
      'Choose how often the coupon is paid. Indian government bonds pay half-yearly.',
      'Read the yield to maturity, the duration and the table of prices at other yields.',
    ],
    faq: [
      { q: 'Why does the yield rise when the price falls?', a: 'The coupons and the final repayment stay the same, so paying less for them gives a higher return.' },
      { q: 'What is the difference between clean and dirty price?', a: 'The clean price leaves out the interest that has built up since the last coupon. The dirty price includes it, and that is the amount you pay. Enter the clean price here.' },
    ],
    more: [
      {
        h: 'Bond price and yield to maturity',
        p: [
          'For a bond with a face value of ₹1,000, a 7.5% coupon paid half-yearly and five years to go.',
        ],
        table: {
          head: ['Market price', 'Trades at', 'Current yield', 'Yield to maturity'],
          rows: [
            ['₹900', 'a discount', '8.333%', '10.096%'],
            ['₹960', 'a discount', '7.813%', '8.499%'],
            ['₹1,000', 'par', '7.5%', '7.5%'],
            ['₹1,040', 'a premium', '7.212%', '6.549%'],
          ],
        },
      },
      {
        h: 'Current yield or YTM?',
        p: [
          'Current yield is the yearly coupon divided by the price. It ignores that a bond bought at ₹960 pays back ₹1,000. YTM includes this gain, so it is the number to compare with a bank deposit. Zero-coupon bonds have a current yield of 0%: paying ₹500 today for ₹1,000 in ten years is a YTM of 7.177%.',
        ],
      },
    ],
  },
  'crypto-profit-calculator': {
    steps: [
      'Enter the "Amount invested" and the buy and sell price per coin.',
      'Copy the maker or taker fee of your exchange into "Buy fee (%)" and "Sell fee (%)".',
      'Add a tax rate if you want the result after tax.',
      'Compare other coin prices in the table below the result.',
    ],
    faq: [
      { q: 'Why is the break-even price above my buy price?', a: 'You pay a fee on both the purchase and the sale, so the price has to rise by about the total of both fees before you get your money back.' },
      { q: 'Can I calculate several purchases of the same coin?', a: 'First work out the average buy price: total money spent divided by total coins. The Stock Average Calculator does that, also with parts of a coin. Then enter the average here.' },
    ],
    more: [
      {
        h: 'Profit on ₹10,000 at different sell prices',
        p: [
          'Bought at ₹50,00,000 per coin, with a fee of 0.5% on each side and before tax. The coin has to reach about ₹50,50,378 before you make anything.',
        ],
        table: {
          head: ['Sell price', 'You receive', 'Profit or loss'],
          rows: [
            ['₹40,00,000', '₹7,920.20', '−₹2,079.80'],
            ['₹50,00,000', '₹9,900.25', '−₹99.75'],
            ['₹55,00,000', '₹10,890.28', '₹890.28'],
            ['₹60,00,000', '₹11,880.30', '₹1,880.30'],
            ['₹1,00,00,000', '₹19,800.50', '₹9,800.50'],
          ],
        },
      },
      {
        h: 'Tax on crypto gains in India',
        p: [
          'Gains are taxed at 30% plus 4% cess, which is 31.2%. A loss on one coin cannot be set off against the profit on another. Enter 31.2 in "Tax on profit (%)" and the ₹1,880.30 above shrinks to ₹1,293.65. A higher income adds a surcharge.',
        ],
      },
    ],
  },
  'dividend-calculator': {
    title: 'Dividend Calculator with Reinvestment (DRIP)',
    steps: [
      'Enter the "Amount invested", "Share price" and "Annual dividend per share".',
      'Choose how often it is Paid and set the growth rates.',
      'Add "Tax on dividends (%)" at your own rate.',
      'Switch "Reinvest dividends" on and off to compare the value after the chosen years.',
    ],
    faq: [
      { q: 'What is yield on cost?', a: 'It is the yearly dividend income divided by the amount you first invested. It rises over time when the dividend grows or when you reinvest.' },
      { q: 'How are dividends taxed in India?', a: 'They are added to your income and taxed at your slab rate. Enter that rate, for example 20 or 30 plus cess, in "Tax on dividends (%)".' },
    ],
    more: [
      {
        h: 'Reinvest or take the cash: 20-year example',
        p: [
          '₹1,00,000 in shares at ₹500 that pay ₹15 once a year. Dividend and share price both grow 6% a year, without tax.',
        ],
        table: {
          head: ['After', 'Dividends paid out', 'Dividends reinvested'],
          rows: [
            ['10 years', '₹2,18,627', '₹2,36,736'],
            ['20 years', '₹4,31,070', '₹5,60,441'],
            ['Yield on cost in year 20', '9.08%', '15.42%'],
          ],
        },
      },
      {
        h: 'Dividend yield formula',
        p: [
          'Dividend per share for a year ÷ share price × 100. ₹15 on ₹500 is 3%. If the price falls to ₹300 the yield reads 5%, although nobody gets more money. A yield far above that of similar companies is often a sign that the market expects a cut.',
        ],
      },
    ],
  },
  'margin-calculator': {
    steps: [
      'Choose Long or Short and enter the entry price and Quantity.',
      'Type the Leverage, for example 5 for a 20% margin.',
      'Fill in the "Maintenance margin (%)" from your broker and your account balance.',
      'Set an "Exit price" to see profit or loss, and check the estimated margin-call price.',
    ],
    faq: [
      { q: 'Is this the same as profit margin?', a: 'No. This is the deposit for a leveraged trade. For the profit share of a selling price, use the Profit Margin Calculator.' },
      { q: 'What happens in a margin call?', a: 'The broker asks for more money because your deposit no longer covers the maintenance margin. If you do not add it in time, the broker can close the position at the market price, which may be worse than the estimate here.' },
    ],
    more: [
      {
        h: 'Leverage, margin and margin call price',
        p: [
          'A position of ₹50,000 (500 units at ₹100) with a maintenance margin of 5%. Short positions are called a little earlier than long ones.',
        ],
        table: {
          head: ['Leverage', 'Margin needed', 'Call price, long', 'Call price, short'],
          rows: [
            ['2×', '₹25,000', '₹52.63', '₹142.86'],
            ['5×', '₹10,000', '₹84.21', '₹114.29'],
            ['10×', '₹5,000', '₹94.74', '₹104.76'],
            ['15×', '₹3,333', '₹98.25', '₹101.59'],
          ],
        },
      },
      {
        h: 'Leverage multiplies losses too',
        p: [
          'The price moves 6% against you. At 5× that is 30% of your margin, at 10× it is 60%, and at 15× it is 90%. The rupee loss is the same ₹3,000 each time. Only the money you put up changes, and with it the distance to a forced exit.',
        ],
      },
    ],
  },
  'pip-calculator': {
    title: 'Pip Calculator: Pip Value by Lot Size',
    steps: [
      'Choose the "Currency pair" and the number of Lots, such as 0.1 for a mini lot.',
      'Type the live "Exchange rate of the pair" from your platform.',
      'Pick your "Account currency". If it is not in the pair, fill in the conversion field that appears.',
      'Enter the "Number of pips" to see the profit or loss of a move.',
    ],
    faq: [
      { q: 'When do I need the exchange rate?', a: 'When your account currency is the first currency of the pair, or not in the pair at all. If it is the second currency, the pip value does not depend on the rate.' },
      { q: 'How much is 50 pips on a 0.1 lot of EUR/USD?', a: 'One pip of a mini lot is $1, so 50 pips are $50. On a standard lot it would be $500, and on a micro lot $5.' },
    ],
    more: [
      {
        h: 'Pip value per lot in US dollars',
        p: [
          'The pairs with USD in second place are exact. The other two use sample rates of 150 and 1.38.',
        ],
        table: {
          head: ['Pair', 'Standard lot', 'Mini lot', 'Micro lot'],
          rows: [
            ['EUR/USD', '$10', '$1', '$0.10'],
            ['GBP/USD', '$10', '$1', '$0.10'],
            ['USD/JPY at 150', '$6.67', '$0.67', '$0.07'],
            ['USD/CAD at 1.38', '$7.25', '$0.72', '$0.07'],
          ],
        },
      },
      {
        h: 'Pip and pipette',
        p: [
          'A pip is the fourth decimal: EUR/USD from 1.1000 to 1.1001. Many platforms show a fifth digit, the pipette, which is a tenth of a pip. A move from 1.10000 to 1.10025 is therefore 2.5 pips and not 25. For yen pairs the pip is the second decimal.',
        ],
      },
    ],
  },
  'position-size-calculator': {
    title: 'Position Size Calculator for Stocks and Forex',
    steps: [
      'Enter the "Account size" and the "Risk per trade (%)".',
      'Type the "Entry price" and the "Stop-loss price".',
      'Set the "Lot size", for example 50 or 75 for contracts sold in lots.',
      'Read the position size, its value and the loss if the stop is hit.',
    ],
    faq: [
      { q: 'Does it work for short trades?', a: 'Yes. Put the stop-loss above the entry price and the calculator treats it as a short position.' },
      { q: 'What if the result is 0 units?', a: 'One lot would lose more than your limit. With ₹1,000 at risk and a loss of ₹12 per share, a lot of 100 loses ₹1,200, so the trade is too large for the account.' },
    ],
    more: [
      {
        h: 'Shares to buy by stop-loss distance',
        p: [
          'Account of ₹1,00,000 and an entry at ₹500. The loss at the stop stays the same in each column.',
        ],
        table: {
          head: ['Stop-loss', 'Risk 0.5% (₹500)', 'Risk 1% (₹1,000)', 'Risk 2% (₹2,000)'],
          rows: [
            ['₹495', '100 shares', '200 shares', '400 shares'],
            ['₹490', '50 shares', '100 shares', '200 shares'],
            ['₹480', '25 shares', '50 shares', '100 shares'],
            ['₹460', '12 shares', '25 shares', '50 shares'],
          ],
        },
      },
      {
        h: 'A tight stop needs more money',
        p: [
          'With a stop at ₹495 and 2% risk you would buy 400 shares worth ₹2,00,000, twice the account. The tool then shows "Leverage needed 2×". A stop that is too close is also hit by normal price swings, so set the stop from the chart first and the quantity second.',
        ],
      },
    ],
  },
  'risk-reward-calculator': {
    title: 'Risk Reward Ratio Calculator with Win Rate',
    steps: [
      'Enter "Entry price", "Stop-loss price" and "Target price".',
      'Add the Quantity to see the amounts in your currency.',
      'Move "Your win rate" to the share of trades you have won so far.',
      'Check the break-even win rate and the average result per trade.',
    ],
    faq: [
      { q: 'Is 1:2 always better than 1:1?', a: 'Only if the target is reached often enough. At 1:2 you break even with 33.3% wins, at 1:1 you need 50%.' },
      { q: 'How do I set it up for a short trade?', a: 'Put the target below the entry and the stop-loss above it, for example entry 100, stop 105, target 85. The result card then says "Short trade".' },
    ],
    more: [
      {
        h: 'Average result by win rate at 1:3',
        p: [
          'Entry 100, stop 95, target 115 and 50 units: 250 at risk for a gain of 750.',
        ],
        table: {
          head: ['Win rate', 'Average per trade', 'After 100 trades'],
          rows: [
            ['20%', '−50', '−5,000'],
            ['25%', '0', '0'],
            ['30%', '50', '5,000'],
            ['40%', '150', '15,000'],
            ['50%', '250', '25,000'],
          ],
        },
      },
      {
        h: 'Break-even formula',
        p: [
          'Break-even win rate = 1 ÷ (1 + reward ÷ risk). For 1:3 this is 1 ÷ 4 = 25%. Brokerage and slippage push it up: if costs take 25 from every trade here, you need 27.5% wins just to stay level. Use your own past trades for the win rate and not a guess.',
        ],
      },
    ],
  },
  'stock-average-calculator': {
    steps: [
      'Enter each purchase with Quantity and "Price per share". Press "Add purchase" for more rows.',
      'Type the "Current price" to see profit or loss.',
      'Set a "Target average (optional)".',
      'Read "Buy to reach" for the number of shares and the money needed.',
    ],
    faq: [
      { q: 'Why can some target averages not be reached?', a: 'Buying at the current price can only pull your average towards that price. A target beyond the current price is impossible to reach by buying more.' },
      { q: 'Does selling some shares change my average price?', a: 'In this calculator no, because it adds up purchases only. For Indian tax, the shares bought first count as sold first (FIFO), so the average of the rest can differ from the one in your app.' },
    ],
    more: [
      {
        h: 'How many shares to average down',
        p: [
          'You hold 100 shares bought at ₹300. The table shows how many more you need for a lower average.',
        ],
        table: {
          head: ['Target average', 'Price now ₹250', 'Price now ₹200'],
          rows: [
            ['₹280', '67 shares, ₹16,750', '25 shares, ₹5,000'],
            ['₹270', '150 shares, ₹37,500', '43 shares, ₹8,600'],
            ['₹260', '400 shares, ₹1,00,000', '67 shares, ₹13,400'],
          ],
        },
      },
      {
        h: 'Averaging down does not cut the loss',
        p: [
          'At ₹250 you are ₹5,000 down before and after the new purchase. Only the price you need for break-even gets lower, while more money hangs on one company. The closer the target is to the market price, the faster the bill grows, as the last row shows.',
        ],
      },
    ],
  },
  'stock-profit-calculator': {
    steps: [
      'Enter "Number of shares", "Buy price" and "Sell price".',
      'Choose "% of trade" or "Fixed amount" under "Charges as" and fill in both charges.',
      'Add dividends, the tax rate on the gain and "Days held".',
      'Read the net profit, the break-even price and the table of other sell prices.',
    ],
    faq: [
      { q: 'What should I enter as charges?', a: 'Add up brokerage, exchange fees, STT, stamp duty and GST from your contract note. You can type them as a percentage of the trade or as a fixed amount.' },
      { q: 'Which charges apply only when I sell?', a: 'On delivery trades in India the depository (DP) charge is taken on the sale, usually ₹13 to ₹20 per company and day plus GST. Stamp duty is taken only on the purchase. STT applies on both sides for delivery.' },
    ],
    more: [
      {
        h: 'How charges eat into a trade',
        p: [
          '100 shares bought at ₹250 and sold at ₹310, a gain of ₹6,000 before costs.',
        ],
        table: {
          head: ['Charges on each side', 'Total charges', 'Net profit', 'Break-even price'],
          rows: [
            ['0.12%', '₹67.20', '₹5,932.80', '₹250.60'],
            ['0.25%', '₹140', '₹5,860', '₹251.25'],
            ['0.5%', '₹280', '₹5,720', '₹252.51'],
            ['1%', '₹560', '₹5,440', '₹255.05'],
          ],
        },
      },
      {
        h: 'Yearly return of a short trade',
        p: [
          'With charges of 0.12% the profit is 23.7% in 200 days. The annualised figure is 47.43%, because it assumes that you could repeat the same trade for the rest of the year. Trades under 30 days show a dash here, since the yearly number would mean nothing.',
        ],
      },
    ],
  },
  'party-planner-quantity': {
    steps: [
      'Enter Adults and Children and the "Party length".',
      'Choose the Menu and the share of "Vegetarian guests".',
      'Tick "Hot weather or dancing" for more drinks and ice.',
      'Use the shopping list, or save it with the CSV button.',
    ],
    faq: [
      { q: 'How are children counted?', a: 'As 0.6 of an adult portion for food, but as a full person for drinks, plates and cups.' },
      { q: 'How many pizzas do I need for 30 people?', a: 'For 20 adults and 10 children the tool counts 11 large pizzas of 8 slices: three slices per adult, two per child and 10% extra.' },
    ],
    more: [
      {
        h: 'Food quantity chart for an Indian meal',
        p: [
          'Adults only, half of them vegetarian, four hours, with 10% extra.',
        ],
        table: {
          head: ['Item', '25 guests', '50 guests', '100 guests'],
          rows: [
            ['Rice, uncooked', '2.2 kg', '4.4 kg', '8.8 kg'],
            ['Rotis or puris', '83', '165', '330'],
            ['Dal, dry', '1 kg', '2 kg', '3.9 kg'],
            ['Vegetable curry', '4.2 kg', '8.3 kg', '16.5 kg'],
            ['Paneer', '1.1 kg', '2.2 kg', '4.4 kg'],
            ['Chicken or mutton', '3.1 kg', '6.1 kg', '12.2 kg'],
            ['Sweets, pieces', '56', '111', '221'],
            ['Water', '18 L', '35 L', '69 L'],
          ],
        },
      },
      {
        h: 'Guests who do not come',
        p: [
          'At family functions some people cancel and others bring a cousin. Ask for a yes or no three days before, and give the caterer that number. Keep "Extra for safety" at 10% for the difference. Then enter the final count here and print the list again.',
        ],
      },
    ],
  },
  'subscription-cost-tracker': {
    steps: [
      'Enter each Service with its Price and how it is Billed.',
      'Fill in "A billing date" from any past or future bill.',
      'Press "Add subscription" for the next one.',
      'Read the cost per month and year, and the payments due in the next 30 days.',
    ],
    faq: [
      { q: 'Do I need to update the billing date?', a: 'No. Enter any past or future billing date once and the next payment is worked out from the billing cycle.' },
      { q: 'Can I use it for rent, insurance and school fees?', a: 'Yes. Any payment that repeats weekly, monthly, quarterly, half-yearly or yearly works. For fees paid three times a year, enter three yearly rows with their own dates.' },
    ],
    more: [
      {
        h: 'What a plan costs per month',
        p: [
          'A year has 52.18 weeks, so a weekly plan is charged more than four times a month. Small weekly prices hide the largest yearly bills.',
        ],
        table: {
          head: ['Price', 'Billed', 'Per month', 'Per year'],
          rows: [
            ['₹99', 'Weekly', '₹430.47', '₹5,165.68'],
            ['₹499', 'Monthly', '₹499', '₹5,988'],
            ['₹4,500', 'Quarterly', '₹1,500', '₹18,000'],
            ['₹999', 'Half-yearly', '₹166.50', '₹1,998'],
            ['₹1,499', 'Yearly', '₹124.92', '₹1,499'],
          ],
        },
      },
      {
        h: 'Where forgotten subscriptions hide',
        p: [
          'Look at the autopay or mandate section of your UPI app, the e-mandates in your card statement, and the subscription pages of Google Play and the Apple account. Free trials turn into paid plans there. Note the end date of every trial on the day you start it.',
        ],
      },
    ],
  },
  'trip-budget': {
    title: 'Trip Budget Calculator: Total and per Person',
    steps: [
      'Set Travellers, Days, the Buffer and your "Budget limit".',
      'Enter each Expense with its Amount.',
      'Choose under Charged how it adds up, for example "Per night" for a hotel.',
      'Read the trip total and the share per person, and download the breakdown.',
    ],
    faq: [
      { q: 'How are hotel nights counted?', a: 'A trip of five days has four nights. Choose “Per night” for the hotel and the calculator uses one night less than the number of days.' },
      { q: 'How do I enter a hotel price per room?', a: 'Multiply it by the number of rooms yourself and choose "Per night". Two rooms at ₹2,000 are entered as ₹4,000.' },
    ],
    more: [
      {
        h: 'Trip budget example: 4 friends, 4 days',
        p: [
          'The trip costs ₹44,000, or ₹11,000 for each person and ₹2,750 per person and day.',
        ],
        table: {
          head: ['Expense', 'Amount', 'Charged', 'Total'],
          rows: [
            ['Train, both ways', '₹1,200', 'Per person', '₹4,800'],
            ['Hotel, two rooms', '₹4,000', 'Per night', '₹12,000'],
            ['Food', '₹700', 'Per person per day', '₹11,200'],
            ['Taxi', '₹2,500', 'Per day', '₹10,000'],
            ['Tickets', '₹500', 'Per person', '₹2,000'],
            ['Buffer', '10%', 'On the sum above', '₹4,000'],
          ],
        },
      },
      {
        h: 'Costs that people forget',
        p: [
          'Food on the travel days, station or airport taxis, parking and tolls, luggage fees of low-cost airlines, camera tickets at monuments, and the day when a shop takes only cash. For trips abroad add the visa, travel insurance and the card fee on foreign payments.',
        ],
      },
    ],
  },
  'wedding-budget': {
    steps: [
      'Enter the "Total budget", Guests and the "Emergency buffer (%)".',
      'Change the Share of each category, or press "Add category" for your own.',
      'Type what you have paid or fixed in "Booked / paid".',
      'Watch "Left to spend" and the list of categories over budget.',
    ],
    faq: [
      { q: 'Do the shares have to add up to 100%?', a: 'No. If they do not, the planner scales them so the whole budget, minus the buffer, is used.' },
      { q: 'Should gold be part of the wedding budget?', a: 'Decide with both families first. Jewellery is often paid from separate savings. If so, lower the share of "Clothes and jewellery", or the rest of the plan looks smaller than it is.' },
    ],
    more: [
      {
        h: 'How a ₹10 lakh wedding budget splits up',
        p: [
          'With the suggested shares, 200 guests and a buffer of 5% (₹50,000) kept aside.',
        ],
        table: {
          head: ['Category', 'Share', 'Amount'],
          rows: [
            ['Catering', '28%', '₹2,66,000'],
            ['Venue and stay', '25%', '₹2,37,500'],
            ['Decor and lighting', '12%', '₹1,14,000'],
            ['Clothes and jewellery', '12%', '₹1,14,000'],
            ['Photos and video', '8%', '₹76,000'],
            ['Music and events', '5%', '₹47,500'],
            ['Invitations and gifts', '4%', '₹38,000'],
            ['Makeup and mehndi', '3%', '₹28,500'],
            ['Travel and rituals', '3%', '₹28,500'],
          ],
        },
      },
      {
        h: 'Guests decide most of the bill',
        p: [
          'Food, chairs, cards and return gifts all grow with the list. At ₹1,330 per plate, 50 guests fewer save ₹66,500 on catering alone. Settle the guest count before you pay an advance for a hall. Decor and photography cost nearly the same for 150 or 250 people.',
        ],
      },
    ],
  },
  'annuity-calculator': {
    steps: [
      'Under Find, choose what you want to know, for example "Payment I can take from a lump sum".',
      'Enter the lump sum, payment or goal.',
      'Set the interest rate, Years and the "Payment period".',
      'Choose if payments come at the End or Start, and read the yearly balance.',
    ],
    faq: [
      { q: 'What is the difference between start and end?', a: 'Payments at the end of the period are an ordinary annuity, like most loans. Payments at the start are an annuity due, like rent.' },
      { q: 'Is this the same as an annuity plan from an insurer?', a: 'No. An insurer pays for as long as you live and keeps the risk. This page works with a fixed number of years, after which the money is gone. Insurance plans also have their own rates and charges.' },
    ],
    more: [
      {
        h: 'Monthly income from ₹50 lakh',
        p: [
          'The money is used up at the end of the period. Payments come at the end of each month.',
        ],
        table: {
          head: ['Years', 'Interest', 'Income per month'],
          rows: [
            ['15', '7%', '₹44,941'],
            ['20', '6%', '₹35,822'],
            ['20', '7%', '₹38,765'],
            ['20', '8%', '₹41,822'],
            ['25', '7%', '₹35,339'],
            ['30', '7%', '₹33,265'],
          ],
        },
      },
      {
        h: 'Capital needed for ₹50,000 a month',
        p: [
          'At 7% you need ₹64.49 lakh for 20 years, ₹70.74 lakh for 25 and ₹75.15 lakh for 30. The last ten years cost little because interest does most of the work. The income is fixed, though: at 6% inflation ₹50,000 buys only about half as much after 12 years.',
        ],
      },
    ],
  },
  'balance-transfer': {
    steps: [
      'Enter the "Card balance" and the "Current card rate (% per year)". A rate of 3.5% a month is 42.',
      'Type what "You pay per month".',
      'Copy the fee, offer rate, offer length and later rate from the offer.',
      'Compare cost and time, and note the payment that clears the debt within the offer.',
    ],
    faq: [
      { q: 'What if I cannot finish during the offer?', a: 'The remaining balance is charged at the rate after the offer. The result also shows the monthly payment that clears everything in time.' },
      { q: 'Is a personal loan better than a balance transfer?', a: 'It can be if you need more than a year to pay. A loan at 14% has a fixed end date, while the rest of a transferred balance goes back to the card rate after the offer.' },
    ],
    more: [
      {
        h: '₹60,000 at 42% a year: stay or transfer',
        p: [
          'The new card offers 0% for six months with a fee of 2% and 42% afterwards.',
        ],
        table: {
          head: ['You pay per month', 'Cost if you stay', 'Cost with transfer', 'Saved'],
          rows: [
            ['₹4,000', '₹26,575', '₹9,804', '₹16,771'],
            ['₹5,000', '₹19,184', '₹5,826', '₹13,358'],
            ['₹6,000', '₹15,159', '₹3,755', '₹11,404'],
            ['₹10,200', '₹8,387', '₹1,200', '₹7,187'],
          ],
        },
      },
      {
        h: 'Traps in balance transfer offers',
        p: [
          'New purchases on the card are often charged at the full rate from the first day. One late payment can end the 0% period. Many Indian offers are EMI plans with a fixed monthly amount, so ask if you may pay more. Do not use the old card again once it is empty.',
        ],
      },
    ],
  },
  'car-affordability': {
    steps: [
      'Enter your "Take-home income per month" and the share for the car.',
      'Add fuel, insurance and service per month, and the down payment.',
      'Set the loan rate, "Loan term" and road tax for your state.',
      'Read the car price you can afford and compare the loan terms in the table.',
    ],
    faq: [
      { q: 'What is the 20/4/10 rule?', a: 'Pay 20% down, finance for no more than 4 years and keep all car costs near 10% of your income. It is a careful guide, not a law.' },
      { q: 'Should I look at the ex-showroom or the on-road price?', a: 'Your budget must cover the on-road price, which adds road tax, registration, insurance and extras. The tool gives the ex-showroom price after road tax and registration are taken off.' },
    ],
    more: [
      {
        h: 'Car budget by monthly salary',
        p: [
          '15% of take-home pay for the car, a third of it for running costs, two salaries as down payment, a loan of 4 years at 9.5% and 12% road tax.',
        ],
        table: {
          head: ['Take-home pay', 'Loan payment', 'Showroom price'],
          rows: [
            ['₹50,000', '₹5,000', '₹2.67 lakh'],
            ['₹75,000', '₹7,500', '₹4 lakh'],
            ['₹1,00,000', '₹10,000', '₹5.34 lakh'],
            ['₹1,50,000', '₹15,000', '₹8.01 lakh'],
            ['₹2,00,000', '₹20,000', '₹10.68 lakh'],
          ],
        },
      },
      {
        h: 'Longer loan, bigger car, more interest',
        p: [
          'With a payment of ₹9,000 a month, a 3-year loan costs ₹43,039 in interest, a 5-year loan ₹1,11,467 and a 7-year loan ₹2,05,339. The car loses value faster than a 7-year loan shrinks, so for some years you may owe more than it would sell for.',
        ],
      },
    ],
  },
  'debt-snowball': {
    title: 'Debt Snowball Calculator: Snowball vs Avalanche',
    steps: [
      'List each Debt with Balance, "Interest %" and "Min. payment".',
      'Enter the "Extra payment per month" you can manage every month.',
      'Press "Add debt" for more rows.',
      'Compare the months and the interest of both plans, and follow the payoff order.',
    ],
    faq: [
      { q: 'Snowball or avalanche?', a: 'Avalanche costs the least interest. Snowball clears small debts first, which keeps many people motivated. The result shows how much that motivation costs you.' },
      { q: 'Should I build savings before I pay extra?', a: 'Many advisers suggest a small reserve first, such as one month of basic costs. Without it, the next repair goes back on the credit card at the highest rate.' },
    ],
    more: [
      {
        h: 'Two debts, two methods',
        p: [
          'Credit card: ₹60,000 at 36%, minimum ₹3,000. Personal loan: ₹20,000 at 14%, minimum ₹2,000. You can pay ₹5,000 extra each month.',
        ],
        table: {
          head: ['Method', 'First debt cleared', 'Debt-free after', 'Interest'],
          rows: [
            ['Snowball', 'Personal loan, month 3', '10 months', '₹11,945'],
            ['Avalanche', 'Credit card, month 9', '10 months', '₹10,355'],
          ],
        },
      },
      {
        h: 'The extra payment matters more than the order',
        p: [
          'The four sample debts on the page add up to ₹5,74,000. With minimum payments only, they take 2 years 10 months and ₹1,20,930 in interest. An extra ₹5,000 a month cuts that to 2 years 2 months and about ₹82,000. The choice of method changes only ₹2,376.',
        ],
      },
    ],
  },
  'effective-annual-rate': {
    steps: [
      'Choose if you know the nominal rate (APR) or the effective rate.',
      'Enter the "Rate (% per year)" and the Compounding.',
      'Type an "Example amount" to see the interest for one year in money.',
      'Compare all compounding frequencies in the table.',
    ],
    faq: [
      { q: 'Is APY the same as the effective annual rate?', a: 'Yes. Banks usually say APY for savings and EAR for loans, but the calculation is the same.' },
      { q: 'Which rate do banks show for fixed deposits?', a: 'The card rate is nominal, and most Indian banks compound deposits quarterly. The "annualised yield" printed next to it is higher. At 7% the effective rate is 7.186%.' },
    ],
    more: [
      {
        h: 'APR to effective rate table',
        p: [
          'The gap grows with the rate: 0.17 points at 6%, but 6.58 points at 36%.',
        ],
        table: {
          head: ['Nominal rate', 'Quarterly', 'Monthly', 'Interest on ₹1,00,000, monthly'],
          rows: [
            ['6%', '6.1364%', '6.1678%', '₹6,168'],
            ['8%', '8.2432%', '8.3%', '₹8,300'],
            ['12%', '12.5509%', '12.6825%', '₹12,683'],
            ['18%', '19.2519%', '19.5618%', '₹19,562'],
            ['24%', '26.2477%', '26.8242%', '₹26,824'],
            ['36%', '41.1582%', '42.5761%', '₹42,576'],
          ],
        },
      },
      {
        h: 'Credit card rates in India',
        p: [
          'Cards often quote interest per month. 3.5% a month is a nominal 42% a year. If you pay nothing back, interest is charged on interest, and the effective rate is 51.11%. Cash taken from an ATM with a credit card has no interest-free days at all.',
        ],
      },
    ],
  },
  'emergency-fund-calculator': {
    steps: [
      'Enter your monthly costs from rent to school and transport.',
      'Set "Months to cover".',
      'Fill in "Already saved" and "You can save per month".',
      'Read the goal, how many months you can cover today and when you will finish.',
    ],
    faq: [
      { q: 'Three months or six?', a: 'Three months can be enough with two stable incomes. Choose six or more if you are the only earner, freelance or have dependants.' },
      { q: 'Does health insurance replace an emergency fund?', a: 'No. It pays hospital bills, often after you have paid first, and does not cover rent or a lost salary. The two protect against different things.' },
    ],
    more: [
      {
        h: 'Emergency fund by monthly expenses',
        p: [
          'Use your costs and not your salary. In a bad month you skip eating out and new clothes.',
        ],
        table: {
          head: ['Essential costs per month', '3 months', '6 months', '12 months'],
          rows: [
            ['₹20,000', '₹60,000', '₹1,20,000', '₹2,40,000'],
            ['₹30,000', '₹90,000', '₹1,80,000', '₹3,60,000'],
            ['₹40,000', '₹1,20,000', '₹2,40,000', '₹4,80,000'],
            ['₹55,000', '₹1,65,000', '₹3,30,000', '₹6,60,000'],
            ['₹75,000', '₹2,25,000', '₹4,50,000', '₹9,00,000'],
          ],
        },
      },
      {
        h: 'Where to keep the money',
        p: [
          'It should be safe and easy to reach within a day. A savings account with a linked sweep-in or fixed deposit does both. Shares and long lock-ins are the wrong place, because prices tend to be low when many people lose their jobs.',
        ],
      },
    ],
  },
  'fire-calculator': {
    steps: [
      'Enter your yearly expenses in retirement at today\'s prices.',
      'Choose the "Safe withdrawal rate (%)". 3 to 3.5 is common for long retirements.',
      'Fill in what is invested today and every month, the expected return and inflation.',
      'Read your FIRE number, the time to reach it and the coast FIRE amount.',
    ],
    faq: [
      { q: 'What is coast FIRE?', a: 'It is the amount that would grow to your full FIRE number by a chosen age without any new savings. After you reach it, you only need to earn your current expenses.' },
      { q: 'Should the house I live in count towards the FIRE number?', a: 'No. It lowers your expenses because you pay no rent, but you cannot live from it. Count money that is invested and property that brings in rent.' },
    ],
    more: [
      {
        h: 'FIRE number for Indian expenses',
        p: [
          'At a withdrawal rate of 3%, which is 33.3 times the yearly expenses, all in today\'s money. At 4% the multiple is 25, so ₹50,000 a month needs ₹1.5 crore.',
        ],
        table: {
          head: ['Monthly expenses', 'Yearly expenses', 'FIRE number'],
          rows: [
            ['₹40,000', '₹4,80,000', '₹1.6 crore'],
            ['₹50,000', '₹6,00,000', '₹2 crore'],
            ['₹75,000', '₹9,00,000', '₹3 crore'],
            ['₹1,00,000', '₹12,00,000', '₹4 crore'],
          ],
        },
      },
      {
        h: 'Spending less works twice',
        p: [
          'The sample plan needs 18 years 7 months. Saving ₹80,000 instead of ₹60,000 a month brings it to 15 years 6 months. Cutting expenses from ₹75,000 to ₹60,000 has almost the same effect with 15 years 8 months, even if none of that money is saved, because the target falls from ₹2.57 crore to ₹2.06 crore.',
        ],
      },
    ],
  },
  'future-value': {
    steps: [
      'Enter the "Amount today" and what is "Added every period".',
      'Set the "Interest rate (% per year)" and the Years.',
      'Choose the compounding and payment period.',
      'Pick End or Start for the payments and follow the yearly table.',
    ],
    faq: [
      { q: 'Is the regular payment monthly?', a: 'It follows the compounding period you choose. With monthly compounding it is added every month, with yearly compounding once a year.' },
      { q: 'Does it matter if I pay at the start of the month?', a: 'A little. ₹1,00,000 plus ₹5,000 a month at 8% gives ₹11,42,792 after ten years with payments at the start, about ₹6,100 more than at the end.' },
    ],
    more: [
      {
        h: 'Future value at 8% with monthly compounding',
        p: [
          'The two columns can be added: ₹1,00,000 now and ₹5,000 a month give ₹11,36,694 after ten years. After 20 years the interest is larger than everything you paid in.',
        ],
        table: {
          head: ['Years', '₹1,00,000 once', '₹5,000 every month'],
          rows: [
            ['5', '₹1,48,985', '₹3,67,384'],
            ['10', '₹2,21,964', '₹9,14,730'],
            ['15', '₹3,30,692', '₹17,30,191'],
            ['20', '₹4,92,680', '₹29,45,102'],
          ],
        },
      },
      {
        h: 'Formula and Excel function',
        p: [
          'FV = PV × (1 + i)^n + payment × ((1 + i)^n − 1) ÷ i, where i is the rate per period and n the number of periods. In Excel and Google Sheets: =FV(8%/12,120,-5000,-100000). Money you pay in is negative there. A fifth argument of 1 means payments at the start of each period.',
        ],
      },
    ],
  },
  'hourly-to-monthly': {
    steps: [
      'Choose the pay period you know under "I know my pay per" and enter the Amount.',
      'Set "Hours per day" and "Days per week".',
      'Add unpaid weeks and "Tax and deductions (%)" if they apply.',
      'Read all pay periods in the table, before and after tax.',
    ],
    faq: [
      { q: 'Why is a month not simply four weeks?', a: 'A year has 52 weeks, which is about 4.33 weeks per month. Multiplying weekly pay by four would leave out four weeks of pay each year.' },
      { q: 'What is the hourly rate for ₹30,000 a month?', a: 'With six days of eight hours it is ₹144.23. Indian wage slips often divide by 26 days and 8 hours, which also gives ₹144.23.' },
    ],
    more: [
      {
        h: 'Hourly to monthly salary in rupees',
        p: [
          'A six-day week has 208 hours a month and a five-day week 173.3. ₹200 an hour is therefore only ₹34,667 with five days.',
        ],
        table: {
          head: ['Per hour', 'Per month, 6 days of 8 hours', 'Per year'],
          rows: [
            ['₹100', '₹20,800', '₹2,49,600'],
            ['₹150', '₹31,200', '₹3,74,400'],
            ['₹200', '₹41,600', '₹4,99,200'],
            ['₹300', '₹62,400', '₹7,48,800'],
            ['₹500', '₹1,04,000', '₹12,48,000'],
            ['₹1,000', '₹2,08,000', '₹24,96,000'],
          ],
        },
      },
      {
        h: 'Freelancers should count differently',
        p: [
          'A freelancer is not paid for holidays, sick days or the time spent finding clients. Enter 4 to 6 in "Unpaid weeks per year" and fewer hours per day than you really work. To match a salary, the hourly rate has to be clearly higher.',
        ],
      },
    ],
  },
  'house-affordability': {
    steps: [
      'Enter the yearly household income and "Other debt payments per month".',
      'Add the "Down payment", the loan rate and the term.',
      'Fill in property tax, insurance and "Society / HOA fee per month".',
      'Change the two limits to those of your bank and read the price and what limits it.',
    ],
    faq: [
      { q: 'Can I change the 28/36 limits?', a: 'Yes. Both percentages are editable, and a table compares a careful, a standard and a stretched budget.' },
      { q: 'Are stamp duty and registration included?', a: 'No. In Indian states they often add 5% to 8% to the price and have to be paid from savings. Take that amount off your down payment before you enter it.' },
    ],
    more: [
      {
        h: 'House price by yearly income',
        p: [
          'The defaults of the page: 60,000 down, 500 of other debt a month, 6.5% over 30 years, tax of 1.1% and the 28/36 rule. The amounts are in dollars.',
        ],
        table: {
          head: ['Income per year', 'Monthly housing cost', 'Home price'],
          rows: [
            ['60,000', '1,300', '211,299'],
            ['80,000', '1,867', '289,596'],
            ['100,000', '2,333', '354,076'],
            ['120,000', '2,800', '418,557'],
            ['150,000', '3,500', '515,277'],
          ],
        },
      },
      {
        h: 'Example with Indian numbers',
        p: [
          'Income ₹18 lakh a year, ₹20 lakh down, 8.5% for 20 years, society fee ₹3,000 a month, insurance ₹6,000 a year and 0.1% property tax. Indian lenders often allow EMIs of 40% to 50% of income, so enter 40 and 50 as limits. The result is a home of about ₹84.3 lakh with a monthly cost of ₹60,000.',
        ],
      },
    ],
  },
  'irr-calculator': {
    steps: [
      'Choose the length of a period under "Each period is a".',
      'Enter the money you pay as a negative number in the first row.',
      'Type what you get back in the rows after it, one per period. Use 0 for a period without a payment.',
      'Read the IRR, and the effective annual IRR for months, quarters or half-years.',
    ],
    faq: [
      { q: 'IRR or XIRR?', a: 'Use IRR when the cash flows are evenly spaced, such as yearly or monthly. Use the XIRR Calculator when they happen on irregular dates.' },
      { q: 'What is the IRR formula in Excel?', a: '=IRR(A1:A6) with the cash flows in one column. For monthly flows it returns the monthly rate. Convert it with =(1+rate)^12-1 and do not multiply by 12.' },
    ],
    more: [
      {
        h: 'IRR examples',
        p: [
          'The last row changes sign twice, so two rates are valid and neither is the answer. This happens with projects that have closing costs at the end.',
        ],
        table: {
          head: ['Cash flows', 'IRR'],
          rows: [
            ['−1,00,000, then 1,61,051 after 5 years', '10% a year'],
            ['−1,00,000, then 20,000, 30,000, 35,000, 40,000, 25,000', '14.359% a year'],
            ['−50,000, then 12 monthly payments of 4,500', '1.204% a month, 15.449% a year'],
            ['−1,00,000, then 2,30,000, then −1,32,000', '10% and 20%'],
          ],
        },
      },
      {
        h: 'Why IRR can mislead',
        p: [
          'IRR is often read as if every payment you get back could be invested again at the same rate, which is rarely true for high values. A small project with 40% can also earn less money than a large one with 20%. Compare the net present value as well before you choose.',
        ],
      },
    ],
  },
  'lease-vs-buy': {
    steps: [
      'Enter the car price, down payment, loan rate and loan term.',
      'Set the "Value lost per year (%)". 15 is typical for a normal car.',
      'Fill in the lease payment, start fee, end fees and lease length.',
      'Move "You need a car for" and see which way is cheaper.',
    ],
    faq: [
      { q: 'Are mileage charges included?', a: 'No. If you drive more than the lease allows, add the expected charge to the fees at lease end.' },
      { q: 'Does leasing a car save tax in India?', a: 'For salaried people, some employers offer a car lease as part of the pay, which can lower taxable income. The rules depend on the employer, the engine size and the tax regime, so ask your payroll team for the figures.' },
    ],
    more: [
      {
        h: 'Cost by years of use',
        p: [
          'The sample car on the page: 35,000 to buy with a 6.5% loan, or 430 a month on 36-month leases.',
        ],
        table: {
          head: ['Years', 'Buying, after resale', 'Leasing', 'Cheaper'],
          rows: [
            ['3', '19,314', '18,380', 'Leasing by 934'],
            ['4', '23,707', '26,440', 'Buying by 2,733'],
            ['5', '27,189', '31,600', 'Buying by 4,411'],
            ['6', '30,019', '36,760', 'Buying by 6,741'],
            ['8', '34,682', '49,980', 'Buying by 15,298'],
          ],
        },
      },
      {
        h: 'Why year 4 is a jump for leasing',
        p: [
          'After three years a new contract begins, and its start and end fees are due again. If you lease, plan in whole contract lengths. Buying wins with time because the loan ends after five years, while lease payments go on.',
        ],
      },
    ],
  },
  'npv-calculator': {
    title: 'NPV Calculator with IRR and Payback',
    steps: [
      'Enter the "Initial investment" as a positive number.',
      'Set the "Discount rate (% per year)".',
      'Type the expected cash flow for each year and press "Add year" when needed.',
      'Read the NPV, the profitability index and the discounted payback time.',
    ],
    faq: [
      { q: 'Which discount rate should I use?', a: 'Use the return you could get elsewhere at a similar risk, or the cost of the money you borrow for the project.' },
      { q: 'Why does Excel give a different NPV?', a: 'Excel\'s NPV function discounts the first value by one year. Leave the investment out of the range and subtract it: =NPV(10%,B2:B6)-500000.' },
    ],
    more: [
      {
        h: 'NPV worked out year by year',
        p: [
          'A machine costs ₹5,00,000 and the discount rate is 10%. Each factor is the one before it divided by 1.1.',
        ],
        table: {
          head: ['Year', 'Cash flow', 'Factor', 'Present value'],
          rows: [
            ['1', '₹1,20,000', '0.9091', '₹1,09,091'],
            ['2', '₹1,50,000', '0.8264', '₹1,23,967'],
            ['3', '₹1,60,000', '0.7513', '₹1,20,210'],
            ['4', '₹1,60,000', '0.6830', '₹1,09,282'],
            ['5', '₹1,40,000', '0.6209', '₹86,929'],
            ['Total', '₹7,30,000', '–', '₹5,49,479'],
          ],
        },
      },
      {
        h: 'Reading the result',
        p: [
          '₹5,49,479 minus ₹5,00,000 is an NPV of ₹49,479, so the machine earns more than 10%. At 12% the NPV is ₹21,729, at 14% it is −₹3,877. It crosses zero at 13.69%, which is the IRR. The profitability index of 1.099 says the same: every rupee put in returns ₹1.099 in today\'s money.',
        ],
      },
    ],
  },
  'overtime-calculator': {
    title: 'Overtime Calculator: OT Pay at 1.5x and 2x',
    steps: [
      'Choose Hourly or "Monthly salary" as Pay type.',
      'Enter the hourly rate, or the monthly wage with working days and hours per day.',
      'Type the "Overtime hours" and pick the "Overtime rate".',
      'Add "Holiday hours" if you worked on a holiday, and read the total pay.',
    ],
    faq: [
      { q: 'What is the overtime rate in India?', a: 'Factory workers are generally paid twice the ordinary rate for overtime hours. Other jobs follow state shop laws or the contract.' },
      { q: 'Is overtime paid on basic pay or gross salary?', a: 'For factory workers in India it is usually basic pay plus dearness and similar allowances, without bonus. Your contract or wage slip shows the base. Enter that amount as the monthly wage.' },
    ],
    more: [
      {
        h: 'OT rate per hour by monthly wage',
        p: [
          'Monthly wage ÷ 26 days ÷ 8 hours, then doubled. If your company works with 30 paid days, change "Working days per month" and the hour gets cheaper.',
        ],
        table: {
          head: ['Monthly wage', 'Normal hour', 'Overtime hour at 2×'],
          rows: [
            ['₹12,000', '₹57.69', '₹115.38'],
            ['₹15,000', '₹72.12', '₹144.23'],
            ['₹18,000', '₹86.54', '₹173.08'],
            ['₹20,800', '₹100', '₹200'],
            ['₹26,000', '₹125', '₹250'],
          ],
        },
      },
      {
        h: 'Overtime for a month',
        p: [
          'With a wage of ₹20,800 and 12 hours of overtime at double rate you get 12 × ₹200 = ₹2,400, so ₹23,200 in total. A common mistake is to divide by 30 days: the hour is then worth ₹86.67, and you lose ₹320 of overtime.',
        ],
      },
    ],
  },
  'present-value': {
    steps: [
      'Enter the "Future amount", or 0 if you only get regular payments.',
      'Add the "Regular payment per period".',
      'Fill in the yearly rate, the number of years and how often it compounds.',
      'Read the present value and see how it changes at other rates.',
    ],
    faq: [
      { q: 'What does “payments at the start” change?', a: 'Payments at the start of each period arrive one period earlier, so their present value is a little higher.' },
      { q: 'What is the present value formula in Excel?', a: '=PV(8%,10,-100000) gives the value of ten yearly payments, and =PV(8%,10,0,-1000000) that of one sum after ten years. The minus sign makes the result positive.' },
    ],
    more: [
      {
        h: 'What ₹1,00,000 in the future is worth today',
        p: [
          'An insurance policy that promises ₹10 lakh in 25 years is worth about ₹1.46 lakh today at 8%. Compare that with all premiums you pay.',
        ],
        table: {
          head: ['Received after', 'At 6%', 'At 8%', 'At 10%'],
          rows: [
            ['5 years', '₹74,726', '₹68,058', '₹62,092'],
            ['10 years', '₹55,839', '₹46,319', '₹38,554'],
            ['15 years', '₹41,727', '₹31,524', '₹23,939'],
            ['20 years', '₹31,180', '₹21,455', '₹14,864'],
            ['25 years', '₹23,300', '₹14,602', '₹9,230'],
          ],
        },
      },
      {
        h: 'Lump sum now or yearly payments?',
        p: [
          '₹1,00,000 at the end of each year for ten years sounds like ₹10 lakh. At 8% it is worth ₹6,71,008 today. An offer of ₹7 lakh in one payment would be the better deal, if you can really earn 8% on it.',
        ],
      },
    ],
  },
  'rent-vs-buy': {
    steps: [
      'Enter the home price, down payment, loan rate and term.',
      'Add buying costs, selling costs, and maintenance with property tax.',
      'Type the rent for a similar home and its yearly increase.',
      'Set price growth, the return on savings and how long you plan to stay.',
    ],
    faq: [
      { q: 'Which inputs change the answer most?', a: 'How long you stay, the growth of home prices and the return on your investments. Try a careful and an optimistic value for each.' },
      { q: 'Is a renter really better off if they spend the difference?', a: 'No. The result assumes that the renter invests the down payment and every rupee saved each month. If you would spend it, a home loan works as forced saving.' },
    ],
    more: [
      {
        h: 'One change at a time',
        p: [
          'Home of ₹80 lakh with 20% down, a loan at 8.5% for 20 years and a stay of 10 years. The first row is the example on the page.',
        ],
        table: {
          head: ['Change', 'Better after 10 years', 'Buying overtakes in'],
          rows: [
            ['Rent ₹22,000', 'Renting by ₹36.2 lakh', 'Never in 40 years'],
            ['Rent ₹35,000', 'Renting by ₹5 lakh', 'Year 14'],
            ['Rent ₹40,000', 'Buying by ₹7 lakh', 'Year 8'],
            ['Rent ₹22,000, home price growth 8%', 'Buying by ₹3.4 lakh', 'Year 8'],
            ['Rent ₹22,000, investments earn 12%', 'Renting by ₹64.3 lakh', 'Never in 40 years'],
          ],
        },
      },
      {
        h: 'Price to rent ratio',
        p: [
          'Divide the price by the yearly rent. ₹80 lakh ÷ ₹2.64 lakh is about 30, which favours renting. At ₹40,000 a month it is about 17, and buying catches up. Large Indian cities are often above 30. The ratio is only a first look, because loan rates and price growth change the picture.',
        ],
      },
    ],
  },
  'xirr-calculator': {
    title: 'XIRR Calculator for SIP and Mutual Funds',
    steps: [
      'Enter each investment with its Date and a minus sign before the amount.',
      'Add withdrawals and dividends you received as positive amounts.',
      'Press "Add transaction" for more rows. The order does not matter.',
      'Finish with today\'s value of the holding and read the XIRR per year.',
    ],
    faq: [
      { q: 'How do I enter my current holding?', a: 'Add a last row with today’s date and the current value as a positive amount, as if you sold everything today.' },
      { q: 'What is the difference between CAGR and XIRR?', a: 'CAGR needs one start value and one end value. XIRR handles many payments on different dates, such as a SIP. With a single investment both give the same rate.' },
    ],
    more: [
      {
        h: 'XIRR example with four dates',
        p: [
          'The gain is ₹40,000 on ₹2,00,000, or 20%. The XIRR is 11.78% a year, because half of the money worked for only 12 to 18 months.',
        ],
        table: {
          head: ['Date', 'Amount', 'What it is'],
          rows: [
            ['1 January 2024', '−1,00,000', 'First investment'],
            ['1 July 2024', '−50,000', 'Added'],
            ['1 January 2025', '−50,000', 'Added'],
            ['1 January 2026', '2,40,000', 'Value of the holding'],
          ],
        },
      },
      {
        h: 'XIRR for short periods',
        p: [
          '₹1,00,000 that becomes ₹1,03,000 in one month has an XIRR of 41.63%. That is 3% repeated for a whole year, and it will not happen. For less than a year, look at the plain gain in percent. The page adds a note when the whole period is shorter than twelve months.',
        ],
      },
    ],
  },
  'unit-converter': {
    title: 'Unit Converter: Length, Weight, Area and More',
    steps: [
      'Type a query such as "5 ft to cm" in the quick box and press Enter, or pick a category tab.',
      'Choose the units on both sides and enter a value on either one.',
      'Press "Swap units" to turn the direction around.',
      'Look at "All units" for the value in every unit, and press "Copy result".',
    ],
    more: [
      {
        h: 'Conversions people look up most',
        p: [
          'Rows with a single unit work in the quick box too, written like "32 psi to bar".',
        ],
        table: {
          head: ['From', 'To'],
          rows: [
            ['5 ft 6 in', '167.64 cm'],
            ['6 ft', '182.88 cm'],
            ['1 mile', '1.609 km'],
            ['50 kg', '110.23 lb'],
            ['98.6 °F', '37 °C'],
            ['350 °F', '176.7 °C'],
            ['1 acre', '43,560 sq ft'],
            ['1 hectare', '2.471 acres'],
            ['1,000 sq ft', '92.9 m²'],
            ['32 psi', '2.21 bar'],
            ['1 mechanical horsepower', '0.746 kW'],
            ['1.5 ton AC', '5.28 kW'],
            ['30 mpg (US)', '12.75 km/l'],
          ],
        },
      },
      {
        h: 'Units that share a name',
        p: [
          'Bigha is not listed, because its size differs from state to state. A metric horsepower (PS) is 0.735 kW and a little smaller than the mechanical one. A ton of cooling is power, while a tonne is a weight of 1,000 kg.',
        ],
      },
    ],
  },
  'strikethrough-text': {
    steps: [
      'Type the words to cross out in "Your text".',
      'Look at the cards Strikethrough, Slashed, Underline, Double underline, Overline and Wavy underline.',
      'Click a card to copy that version.',
      'Paste it into WhatsApp, Instagram or a price list.',
    ],
  },
  'upside-down-text': {
    steps: [
      'Type a short message in "Your text".',
      'Compare the three cards: Upside down, Upside down (not reversed) and Mirror (reversed).',
      'Click the one you like to copy it.',
      'Paste it in a chat and ask your friend to turn the phone around.',
    ],
  },
  'lorem-ipsum': {
    steps: [
      'Choose Paragraphs, Sentences, Words or List items under Generate, and set "How many".',
      'Pick a Vocabulary: classic Latin, corporate, tech or Hindi.',
      'Set the "Sentence length" and tick "Wrap in HTML tags" for web pages.',
      'Copy the placeholder text into your layout.',
    ],
  },
  'word-cloud-generator': {
    steps: [
      'Paste your text, or a list such as "chai 25" with one word per line, and choose the matching "Read it as".',
      'Pick Shape, Canvas, Colors and Font.',
      'Hide filler words with "Hide common words" and "Also hide these words".',
      'Download the cloud with the PNG button, or take the SVG for printing.',
    ],
  },
  'speech-notes': {
    steps: [
      'Choose the "Language you will speak", for example Hindi or English (India).',
      'Press "Start dictation" and allow the microphone.',
      'Speak in short sentences and watch the words appear under Notes.',
      'Press Stop, correct the text, then copy or download it.',
    ],
  },
  'area-converter': {
    steps: [
      'Enter the area in the Value field.',
      'Choose the unit you have under From, such as square feet, and the unit you need under To, such as square metres.',
      'Read the large result, or find acres, hectares and square yards in the "All units" table.',
    ],
  },
  'bytes-converter': {
    steps: [
      'Type the file or disk size in Value.',
      'Set From to a decimal unit such as GB and To to a binary unit such as GiB.',
      'Read the result. 500 GB is 465.66 GiB, which is what Windows displays for a 500 GB disk.',
    ],
  },
  'speed-converter': {
    steps: [
      'Enter the speed in Value.',
      'Pick km/h, mph, metres per second, knots or Mach under From and To.',
      'Press the arrows button to swap both units.',
      'See the same speed in every unit in the table below.',
    ],
  },
  'temperature-converter': {
    steps: [
      'Type the temperature in Value. Use a minus sign for values below zero.',
      'Set From to Celsius, Fahrenheit, Kelvin or Rankine and choose the target under To.',
      'Read the converted temperature and the other scales under "All units".',
    ],
  },
  'volume-converter': {
    steps: [
      'Enter the amount in Value.',
      'Choose litres, millilitres, cups, fluid ounces or gallons under From. Check if a recipe means US or UK units.',
      'Choose the unit you want under To and read the result.',
    ],
  },
  'weight-converter': {
    steps: [
      'Type the weight in Value.',
      'Set From and To, for example kilograms and pounds.',
      'Read the large result, or look up grams, ounces, stones and tonnes in the table.',
      'Swap the units with the arrows button to check the way back.',
    ],
  },
  'add-days': {
    steps: [
      'Pick the "Start date".',
      'Choose Add or Subtract and type the Amount.',
      'Set the Unit: days, weeks, months, years or business days from Monday to Friday.',
      'Read the date with its weekday, and see common offsets such as 30 or 90 days in the table.',
    ],
  },
  'date-difference': {
    steps: [
      'Pick the "Start date" and the "End date".',
      'Tick "Include the end date (add 1 day)" for leave, hotel or rental periods where both days count.',
      'Read the span in years, months and days, and the totals in days, weeks and business days.',
    ],
  },
  'duration-calculator': {
    steps: [
      'Enter Start and End with date and time.',
      'Type "Unpaid breaks (minutes)" if you are timing a shift.',
      'Add an "Hourly rate" to see the pay.',
      'Read the duration in words, as h:mm:ss and in decimal hours.',
    ],
  },
  'relative-time': {
    steps: [
      'Pick the "Date & time" of the event.',
      'Compare it with Now, or choose "Another date" and set the reference.',
      'Select Long, Short or Narrow under Style.',
      'Copy the phrase in English, or take it from the table in another language.',
    ],
  },
  'cgpa-to-percentage': {
    steps: [
      'Choose "CGPA → %" or "% → CGPA".',
      'Pick the Formula of your board or university, such as CBSE × 9.5 or Mumbai University, or Custom.',
      'Enter the CGPA or the percentage.',
      'Read the result and compare it with the quick reference table.',
    ],
  },
  'cagr-calculator': {
    steps: [
      'Enter the "Beginning value" and the "Ending value".',
      'Type the "Number of years". Use 2.5 for two and a half years.',
      'Read the CAGR next to the total growth and the simple average return.',
    ],
  },
  'emi-calculator': {
    steps: [
      'Enter the "Loan amount" and the "Interest rate (% per year)".',
      'Type the "Loan tenure" and choose Years or Months.',
      'Add a processing fee and the "First EMI month" if you know them.',
      'Read the monthly EMI and total interest, and open the yearly or monthly schedule.',
    ],
  },
  'inflation-calculator': {
    steps: [
      'Type the "Amount today".',
      'Enter the "Inflation rate (% per year)" and the number of Years.',
      'Read what the same things will cost later, and how much buying power the money loses.',
    ],
  },
  'retirement-calculator': {
    steps: [
      'Enter "Current age", "Retirement age" and "Plan until age".',
      'Fill in "Current retirement savings" and "Monthly contribution".',
      'Set the "Desired monthly income in retirement", both returns and the inflation.',
      'Compare the projected savings with the amount you need, and note any monthly shortfall.',
    ],
  },
  'savings-goal': {
    steps: [
      'Enter the "Savings goal" and what you have "Already saved".',
      'Set the "Time to reach the goal (years)".',
      'Type an "Expected return (% per year)", or 0 for money kept at home.',
      'Read how much to save each month and each week.',
    ],
  },
  'simple-interest': {
    steps: [
      'Enter the Principal and the "Interest rate (% per year)".',
      'Type the Time and choose Years, Months or Days.',
      'Read the simple interest and the total amount, and compare it with yearly compounding.',
    ],
  },
  'sip-calculator': {
    steps: [
      'Enter the "Monthly investment" and the "Expected return (% per year)".',
      'Set the "Time period (years)".',
      'Add a "One-time initial investment" if you start with a lump sum.',
      'Read the estimated value, the amount invested and the table for each year.',
    ],
  },
  'length-converter': {
    steps: [
      'Enter the length in Value.',
      'Choose the unit under From, for example feet, and the unit under To, for example centimetres.',
      'Read the result, or find metres, miles, yards and micrometres in the "All units" table.',
    ],
  },
  'average-calculator': {
    steps: [
      'Paste your numbers, separated by commas, spaces or new lines.',
      'Read the mean at the top, then the median, mode, range and sum.',
      'Check Count to be sure that every number was read.',
    ],
  },
  'exponent-calculator': {
    steps: [
      'Choose xʸ for a power, ʸ√x for a root or "Solve for y".',
      'Enter "Base x" and "Exponent y". Fractions of a power such as 0.5 and negative values work.',
      'Read the exact result with its number of digits, or the scientific form for very large powers.',
    ],
  },
  'factorial-calculator': {
    steps: [
      'Type a whole number from 0 to 20,000 in the field n.',
      'Choose n! or the double factorial n!!.',
      'Read the value, the number of digits and the trailing zeros.',
    ],
  },
  'fraction-calculator': {
    steps: [
      'Enter the "First fraction", for example 3/4, 2 1/3 or 0.25.',
      'Choose +, −, × or ÷ under Operation.',
      'Enter the "Second fraction".',
      'Read the simplified answer and follow the step with the common denominator.',
    ],
  },
  'gcd-lcm': {
    steps: [
      'Type two or more whole numbers, separated by commas, such as 48, 180, 64.',
      'Read the GCD (HCF) and the LCM.',
      'Follow the steps of Euclid and compare the prime factors for your homework.',
    ],
  },
  'logarithm-calculator': {
    steps: [
      'Choose log_b(x) for a logarithm or "Antilog bʸ" for the reverse.',
      'Enter the "Number x" or the "Exponent y".',
      'Pick base 10, e or 2, or choose "Custom base" and type your own.',
      'Read the result along with ln, log₁₀ and log₂ of the same number.',
    ],
  },
  'modulo-calculator': {
    steps: [
      'Choose a mod n, a modular power or a modular inverse under Calculate.',
      'Enter a and the "Modulus n", and "Exponent b" for a power.',
      'Read the remainder and quotient.',
      'For negative numbers, compare the C or JavaScript remainder with the Python one.',
    ],
  },
  'percentage-change': {
    steps: [
      'Enter the "From (old value)".',
      'Enter the "To (new value)".',
      'Read the increase or decrease in percent, the difference and the multiplier.',
    ],
  },
  'prime-checker': {
    steps: [
      'Choose "Check a number" or "List primes in a range".',
      'Type the number, or the From and To values.',
      'Read whether it is prime, its factors, and the next and previous prime.',
    ],
  },
  'proportion-calculator': {
    steps: [
      'Fill in three of the four fields A, B, C and D.',
      'Leave the unknown one empty.',
      'Read the missing value and follow the cross-multiplication.',
    ],
  },
  'quadratic-solver': {
    steps: [
      'Bring the equation to the form ax² + bx + c = 0.',
      'Enter a, b and c with their signs, for example 1, −3 and −10.',
      'Read the roots, the discriminant and the factored form.',
      'Use the graph to see the vertex and where the curve meets the x-axis.',
    ],
  },
  'roman-numerals': {
    steps: [
      'Type numbers or Roman numerals, one per line. Both can be mixed.',
      'Tick "Allow large numbers" for values above 3,999, written with a line on top.',
      'Copy the converted lines from the Converted box.',
    ],
  },
  'weighted-average': {
    steps: [
      'Write one item per line as value, weight, or name, value, weight, such as "Midterm, 78, 25".',
      'Use percentages, credits or counts as weights. They do not have to add up to 100.',
      'Read the weighted average and see in the breakdown what each item contributes.',
    ],
  },
  'budget-planner': {
    steps: [
      'Enter your "Monthly income after tax".',
      'Keep 50, 30 and 20, or change the shares for needs, wants and savings.',
      'Type what you really spend in the three "Your actual" fields.',
      'Read what is left over or overspent in each group.',
    ],
  },
  'discount-calculator': {
    steps: [
      'Enter the "Original price".',
      'Choose "% off" or "Amount off" and type the Discount.',
      'Add an extra discount, the Quantity or sales tax if they apply.',
      'Read the final price and what you save.',
    ],
  },
  'net-worth-calculator': {
    steps: [
      'Choose your currency and fill in what you own: bank money, investments, home and vehicles.',
      'Enter what you owe, such as the home loan, car loan and credit cards.',
      'Read the net worth and the debt-to-asset ratio.',
      'Save the balance sheet with the CSV button and compare it next year.',
    ],
  },
  'roi-calculator': {
    steps: [
      'Enter the "Amount invested" and the "Amount returned (final value)".',
      'Add "Other costs", for example fees or repairs.',
      'Type the length in years to get the yearly ROI.',
      'Read the ROI in percent and the net profit.',
    ],
  },
  'salary-calculator': {
    steps: [
      'Enter the "Pay amount" and choose the period under Per.',
      'Set "Hours per week", "Days per week" and "Paid weeks per year".',
      'Read the same pay per hour, day, week, month and year.',
    ],
  },
  'tip-calculator': {
    steps: [
      'Enter the "Bill amount" and move the Tip slider.',
      'Type the "Number of people" who share the bill.',
      'Choose whether to tip on the bill total or the pre-tax amount.',
      'Round each share up if you pay in cash, and read what everyone owes.',
    ],
  },
  'vat-calculator': {
    steps: [
      'Enter the Amount.',
      'Choose "Excludes tax (add tax)" or "Includes tax (remove tax)".',
      'Pick a rate under Tax, such as India GST 18%, or "Custom rate".',
      'Read the tax and the price with or without it.',
    ],
  },
  'random-color': {
    steps: [
      'Set "How many" colours you need.',
      'Choose a Style: Any color, Pastel, Vivid, Dark or Light.',
      'Pick HEX, RGB or HSL under Format.',
      'Click a colour field to copy its code.',
    ],
  },
  'scientific-calculator-pro': {
    steps: [
      'Type an expression such as 2^10 + sin(30), or use the keys.',
      'Set DEG, RAD or GRAD before you work with angles.',
      'Press Enter for the result. The arrow keys up and down bring back earlier lines.',
      'Click an entry in the history to use it again, or press "Copy result".',
    ],
  },
  'pomodoro-timer': {
    steps: [
      'Type the task you want to work on and press Start.',
      'Work until the sound plays, then take the short break.',
      'Change "Focus (min)", the breaks and "Long break every" under Settings.',
      'Look under Today for the sessions and minutes you have finished.',
    ],
  },
  'number-to-words': {
    steps: [
      'Type the Number, for example 12,50,000 or 3.75.',
      'Choose International or "Indian (lakh/crore)".',
      'Under "Write as" pick cardinal or ordinal, and set the letter case.',
      'Copy the words into your document.',
    ],
  },
} satisfies SeoFile;
