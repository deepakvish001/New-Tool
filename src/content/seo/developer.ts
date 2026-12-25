import type { SeoFile } from './types';

export default {
  // --- Encoders --------------------------------------------------------------
  'uuid-generator': {
    title: 'UUID and GUID Generator (v4 and v7)',
    about:
      'Makes up to 10,000 UUIDs at a time, the same 128-bit identifiers that Windows and .NET call GUIDs. Version 4 is random from end to end. Version 7 begins with the current time in milliseconds, so new rows land next to each other in a database index instead of all over it. You can write them in uppercase, drop the hyphens for a 32-character form, or wrap them in {braces} for registry files and older Microsoft tools.',
    steps: [
      'Choose v4 for random IDs or v7 for IDs that sort by creation time.',
      'Set how many you need, then the case, hyphens and braces.',
      'Copy the list or download it as uuids.txt. Regenerate gives a fresh set.',
    ],
    faq: [
      { q: 'Should I use UUID v4 or v7?', a: 'Use v7 for database keys, because the time at the start keeps inserts in order. Use v4 when the ID will be public and you do not want to reveal when a record was created.' },
      { q: 'Can two generated UUIDs be the same?', a: 'In theory yes, in practice no. A v4 UUID has 122 random bits, so a clash is not something a normal application has to plan for.' },
      { q: 'Is a UUID a safe password or access token?', a: 'It is meant to be unique, not secret. It ends up in URLs and logs, so use a separate random key for access.' },
    ],
  },
  'base64-decode': {
    about:
      'Paste a Base64 string or a complete data: URL and see what it holds. Text appears as text. For a picture, PDF, ZIP or audio file the decoder recognises the type from the first bytes and lets you download the file with the right ending. This is useful for the content field of an API response, an email attachment, an image inside CSS, or a value from a config file. If the result is unreadable symbols, the data is a file, is compressed or was encrypted before it was encoded.',
  },
  'url-encoder': {
    about:
      'Spaces, &, = and non-English letters break a link when they stand inside a value. This encoder turns them into percent codes: Tea & snacks becomes Tea%20%26%20snacks. The default mode is for one value or path part. Choose "Full URL" when the text is already a complete address, because the default would also encode its : and / signs. Form mode writes spaces as +, and "Encode each line separately" handles a list of values.',
    steps: [
      'Paste the value that goes into the link, not the whole link, unless you choose "Full URL".',
      'Pick the encoding. "Component" is right for query values and path parts.',
      'Copy the result and put it after the = in your address.',
    ],
    faq: [
      { q: 'Should a space be %20 or +?', a: '%20 is correct everywhere in a URL. The + form is used only in form data and query strings, and in a path it means a real plus sign.' },
      { q: 'What is the difference between encodeURI and encodeURIComponent?', a: 'encodeURI leaves : / ? # & and = alone, so a full address keeps working. encodeURIComponent encodes them too, which you need for a value inside an address.' },
      { q: 'Why do I see %25 in my link?', a: 'The text was encoded twice: %25 is an encoded percent sign. Decode it once and encode only the original value.' },
    ],
  },
  'url-decoder': {
    about:
      'Makes a long encoded link readable again. caf%C3%A9 becomes café, %2C becomes a comma, and every query parameter is also listed in a table with its decoded value. That is the quick way to see which redirect address or campaign tag a link carries before you open it. If a percent sign was encoded twice, tick "Decode repeatedly" and the tool peels off up to five layers. Broken codes such as %zz are left as they are.',
    faq: [
      { q: 'Why did a plus sign turn into a space?', a: 'In query strings + stands for a space, so the tool converts it by default. Untick "Treat + as space" if your text has real plus signs, for example a phone number like +91.' },
      { q: 'How do I read Hindi or other letters in a URL?', a: 'Paste the address and the percent codes turn back into letters, as long as they are UTF-8. Older sites with another encoding can give replacement symbols.' },
    ],
  },
  'html-entities': {
    title: 'HTML Entity Encoder: Escape HTML',
    about:
      'Shows code on a web page as text, not as markup. 5 < 6 & "ok" becomes 5 &lt; 6 &amp; &quot;ok&quot;, so the browser prints it instead of reading it as a tag. By default only the five special characters are changed. Two other modes also convert letters and symbols outside ASCII, either to names such as &eacute; or to numbers such as &#8377; for the rupee sign. Pages saved as UTF-8 do not need that; old email systems sometimes do.',
    faq: [
      { q: 'Which characters must be escaped in HTML?', a: 'Always & and <. Also > for clarity, and the quote mark you use around an attribute value. The default mode covers all of them.' },
      { q: 'Does escaping protect against script injection?', a: 'It makes text safe between tags and inside quoted attributes. It is not enough inside a script block, a style block or an address in href, where other rules apply.' },
      { q: 'Should I use named or numeric entities?', a: 'Both look the same in a browser. Numeric ones also work in plain XML, where most HTML names are unknown.' },
    ],
  },
  'html-decode': {
    title: 'HTML Entity Decoder: Unescape HTML',
    about:
      'Turns &amp;, &lt;, &rsquo;, &#8212; and &#x1F600; back into the characters they stand for. You need it when text copied from a database export, RSS feed or API shows codes where quotes and accents should be. The browser table of entity names is used, so rare names work too. Text that was escaped twice, such as &amp;lt;, needs a second pass: press the button that uses the output as input. Tags are not removed and nothing is run.',
    faq: [
      { q: 'Why is &nbsp; still there as a space?', a: 'It becomes a no-break space, which looks like a normal space but is a different character. Replace it with a normal space if your code compares or splits text.' },
      { q: 'Why was an entity not decoded?', a: 'It is probably missing the semicolon, as in &copy without ; at the end, or the name does not exist. Such text is left unchanged.' },
    ],
  },
  'hex-encoder': {
    about:
      'Writes each byte of your text as two hexadecimal digits. Hi becomes 48 69, and the rupee sign ₹ becomes e2 82 b9, because one character can take several bytes in UTF-8. Choose the separator (none, space, comma, colon, dash or new line), put 0x or \\x in front of every byte for source code, and wrap the output after a number of bytes. Developers use it to check the exact bytes in a payload, a serial command or a file header.',
    faq: [
      { q: 'Why does one emoji give four hex pairs?', a: 'Most emoji take four bytes in UTF-8. Plain English letters take one, accented letters two, and Hindi letters three.' },
      { q: 'How do I get a C or Python byte string?', a: 'Set the prefix to \\x and the separator to "None". Hi then becomes \\x48\\x69, ready to paste between quotes.' },
      { q: 'Is this the same as converting a number to hex?', a: 'No. Here 255 is read as three text characters and gives 32 35 35. For the number 255, which is FF, use the Number Base Converter.' },
    ],
  },
  'hex-decoder': {
    about:
      'Reads hexadecimal bytes and shows the text they spell: 48 65 6c 6c 6f is Hello. You can paste output from a debugger, a packet capture or a database blob as it is, since spaces, colons, commas, dashes and the 0x or \\x prefixes are ignored. The bytes are read as UTF-8. If you see replacement symbols, the data is probably not text, or was saved in another encoding.',
    faq: [
      { q: 'What does "odd number of digits" mean?', a: 'Each byte needs two hex digits, so one is missing or one is extra. Write single digits with a zero in front, for example 0a and not a.' },
      { q: 'Can I paste a hex dump with line numbers?', a: 'Remove the offset column on the left and the text column on the right first. Otherwise their characters are read as data or cause an error.' },
    ],
  },
  'binary-converter': {
    title: 'Binary Translator: Text to Binary',
    about:
      'Translates text into zeros and ones, and binary back into text. Each byte becomes eight digits, so Hi is 01001000 01101001. Letters outside English take two to four bytes in UTF-8, which is why a Hindi letter gives 24 digits. To go the other way switch the direction to "Binary → Text": groups may be separated by spaces, commas or dashes, or joined into one long run whose length is a multiple of eight.',
    faq: [
      { q: 'How do I write my name in binary?', a: 'Type it in the input box and copy the output. A is 01000001 and a is 01100001, so capital and small letters give different codes.' },
      { q: 'Why does my binary not decode?', a: 'Without spaces the number of digits must be a multiple of eight. Count for a missing digit, or put a space after every eighth one.' },
      { q: 'Can I convert the number 10 to binary here?', a: 'No, the tool would encode the characters 1 and 0. For numbers use the Number Base Converter, which gives 1010.' },
    ],
  },
  'ascii-converter': {
    title: 'Text to ASCII Code Converter',
    about:
      'Gives the character code of every letter, digit and sign: PIN becomes 80 73 78. Turn the direction round and 72 105 becomes Hi again. For characters beyond plain ASCII you get the Unicode code point, for example 8377 for ₹, or the single UTF-8 bytes if you change the code type. Decimal and hexadecimal are both possible. It helps with school exercises, char arrays in C, and finding out which odd character sits in a string.',
    faq: [
      { q: 'What are the ASCII codes of A, a and 0?', a: 'A is 65, a is 97 and the digit 0 is 48. The rest follow in order, so B is 66 and 9 is 57.' },
      { q: 'Why do I get numbers above 127?', a: 'ASCII ends at 127. Accents, Hindi letters, curly quotes and emoji are Unicode characters with higher numbers.' },
      { q: 'How do I turn a list of codes back into text?', a: 'Choose "Codes → Text" and paste the numbers with spaces or commas between them. Set the base to hexadecimal if they contain letters A to F.' },
    ],
  },
  'octal-converter': {
    about:
      'Converts text to base-8 byte values and back. Hi becomes 110 151, always three digits per byte. With "Escape style" the output is \\110\\151, the form that C strings, shell printf and some config files understand. When you decode, spaced groups and backslash escapes are both accepted. That helps with file names that git status prints as escapes, but paste only the escaped part, without the normal letters around it.',
    faq: [
      { q: 'How do I read \\342\\202\\271 in a file name?', a: 'Choose "Octal → Text" and paste it. Those three bytes are the rupee sign, shown in octal because the program prints only plain ASCII.' },
      { q: 'What is the largest octal value for one byte?', a: '377, which is 255 in decimal. The tool reports an error for anything larger, or for the digits 8 and 9.' },
    ],
  },
  'unicode-converter': {
    title: 'Unicode Escape and Unescape Converter',
    about:
      'Writes characters outside ASCII as escapes that survive any file encoding: ₹ becomes \\u20b9. Pick the style of your target, such as \\uXXXX for JavaScript, JSON, Java and C#, the \\U form for Python, &#x...; for HTML, or CSS escapes. Plain letters stay as they are unless you untick that option. In the other direction it reads these styles at once, so a log line full of \\u0939 becomes readable. CSS escapes have their own box.',
    faq: [
      { q: 'Why does an emoji become two \\u codes?', a: 'JSON and older JavaScript escapes hold only four hex digits, so characters above U+FFFF are written as a pair. The \\u{XXXXX} option gives one code, but JSON does not accept it.' },
      { q: 'Why are my CSS escapes not decoded?', a: 'A CSS escape such as \\2615 looks like part of a Windows path, so C:\\data would be damaged. Tick "Read CSS escapes" when your text comes from a stylesheet.' },
      { q: 'Do I need escapes in a JSON file?', a: 'No. JSON is UTF-8, so हिंदी can stand there directly. Escapes help only when some program on the way breaks non-English text.' },
    ],
  },
  'code-point-converter': {
    about:
      'Lists the U+ number of every character in a text, and turns such numbers back into characters. A€😀 gives U+0041 U+20AC U+1F600. This is what you need to look up a character in the Unicode charts, name a glyph in a font, or tell a developer exactly which dash or quote you mean. What looks like one letter can be several code points: नि is U+0928 followed by U+093F.',
    faq: [
      { q: 'What is the difference between a code point and a byte?', a: 'A code point is the number of a character in Unicode. UTF-8 then stores that number in one to four bytes, so U+20B9 is saved as e2 82 b9.' },
      { q: 'Which formats can I paste to get characters?', a: 'U+1F600, 1F600, 0x1F600 and similar, separated by spaces, commas or new lines. The numbers are always read as hexadecimal.' },
    ],
  },
  'base32-encoder': {
    about:
      'Base32 uses only 32 characters, with no difference between capital and small letters, so a value can be read aloud or typed from paper. Hi becomes JBUQ====. Two-factor login secrets use it, and the option "Input/output bytes as hex" shows the raw key behind such a secret. Besides the standard alphabet there are Base32hex and Crockford, which leaves out I, L, O and U. Pick the same alphabet for decoding that was used for encoding.',
    faq: [
      { q: 'What is the difference between Base32 and Base64?', a: 'Base32 needs eight characters for five bytes, Base64 four for three, so Base32 text is longer. In return it has no mixed case and no + or / signs.' },
      { q: 'Why does it say a 0 or 1 is not valid?', a: 'The standard alphabet has the letters A to Z and the digits 2 to 7 only. A 0 is usually a misread O and a 1 a misread I, or the text uses the Crockford alphabet.' },
      { q: 'Can I decode my authenticator secret here?', a: 'Yes, tick the hex option, because the key is random bytes and not text. To get login codes from it use the 2FA Code Generator.' },
    ],
  },
  rot13: {
    title: 'ROT13 Decoder and Caesar Cipher',
    about:
      'ROT13 moves every letter 13 places along the alphabet, so Hello becomes Uryyb, and doing it again brings the text back. It is made for hiding spoilers, puzzle answers and jokes, not for secrets. ROT-N lets you choose any shift from 1 to 25; a shift of 3 is the classic Caesar cipher. ROT47 also moves digits and punctuation, and ROT18 adds a shift of five for digits. Letters outside A to Z, such as Hindi, stay unchanged.',
    faq: [
      { q: 'How do I decode a Caesar cipher when I do not know the shift?', a: 'Choose ROT-N, tick "Decode" and drag the slider through the 25 shifts until the text makes sense.' },
      { q: 'Is ROT13 encryption?', a: 'No, because there is no key and anyone can undo it in a second. Use Encrypt Text for something that must stay private.' },
    ],
  },
  'morse-code': {
    about:
      'Writes text as dots and dashes and plays it as sound. SOS becomes ... --- ..., with a space between letters and a slash between words. Set the speed from 5 to 40 words per minute and the tone from 300 to 1200 Hz to practise by ear. It knows letters, digits, common punctuation and a few accented letters such as É and Ü. Characters without a Morse code, for example Hindi letters and emoji, are left out without a warning.',
    steps: [
      'Choose "Text → Morse" or "Morse → Text" and type or paste your message.',
      'Change the dot, dash and word separator symbols if you want another look.',
      'Press "Play sound" to hear it, and set the speed and tone with the sliders.',
    ],
    faq: [
      { q: 'How do I write Morse code so that it can be decoded?', a: 'Put one space between letters and a slash or three spaces between words. HI is .... .. with one space in the middle, and the tool also accepts • and longer dashes.' },
      { q: 'What does the replacement symbol in the result mean?', a: 'That group of dots and dashes is not a known letter. Usually a space between two letters is missing.' },
      { q: 'What speed is good for a beginner?', a: 'Start near 5 words per minute to hear the single dots and dashes, then raise it as you begin to recognise whole letters.' },
    ],
  },
  'jwt-generator': {
    about:
      'Builds a signed JSON Web Token for testing an API, a gateway rule or a login flow. Edit the header and payload as JSON, use the buttons to set iat, exp, nbf or a random jti, and the token is signed again after every change. HS256 to HS512 need a shared secret. RS, PS, ES and EdDSA algorithms sign with a private key, which you can paste or create on the page together with its public half. Do not sign real user tokens with keys pasted into a web page.',
    steps: [
      'Choose the signing algorithm that your API expects.',
      'Enter the secret, or press "Generate key pair" for RSA, ECDSA or Ed25519.',
      'Edit the payload and set exp with the quick claim buttons.',
      'Copy the token, or open it in the JWT Decoder to check it.',
    ],
  },
  'unix-timestamp': {
    title: 'Current Unix Timestamp (Epoch Time Now)',
    about:
      'Shows the current Unix time ticking in seconds and milliseconds, with buttons to copy either one. Below it you can turn a timestamp into a date, or a date in any time zone into a timestamp. The unit is guessed from the length: 10 digits are read as seconds, 13 as milliseconds. There is also a table of seconds per hour, day and year, and the line of code that returns the current timestamp in twelve languages and databases.',
    steps: [
      'Copy the current time in seconds or milliseconds from the clock at the top.',
      'Paste a timestamp to see it in UTC, in your local time and as ISO 8601.',
      'Or pick a date, time and time zone to get the matching timestamp.',
    ],
    faq: [
      { q: 'Why does my date show 1970 or a year far in the future?', a: 'Seconds and milliseconds were mixed up. JavaScript works in milliseconds and most databases and Unix tools in seconds, so multiply or divide by 1,000.' },
      { q: 'Does a Unix timestamp depend on the time zone?', a: 'No. It is the same number everywhere at the same moment. Only the date you read from it changes with the zone, for example by 5 hours 30 minutes between UTC and India.' },
      { q: 'What happens in 2038?', a: 'A signed 32-bit number can count only up to 2,147,483,647, which is reached on 19 January 2038. Systems that store the time in 64 bits are not affected.' },
    ],
  },
  // --- Regex -----------------------------------------------------------------
  'regex-library': {
    title: 'Common Regex Patterns: Email, Phone, PAN',
    steps: [
      'Search for what you want to match, or tap a category such as "India" or "Dates & times".',
      'Read the green examples that match and the struck-out ones that do not.',
      'Press "Test" to try the pattern on your own lines, then copy it.',
    ],
    faq: [
      { q: 'Do these patterns work in Python, PHP or Java?', a: 'They are written and tested as JavaScript regular expressions. Most use only common syntax and work elsewhere, but test them in your language and double the backslashes inside Java strings.' },
      { q: 'Does a matching PAN, GSTIN or Aadhaar number mean it is real?', a: 'No. The pattern checks only the shape, not the check digit, and never whether the number was issued.' },
      { q: 'Why does the pattern find nothing inside a longer text?', a: 'Patterns that start with ^ and end with $ must match the whole line. Remove both signs to search within a sentence.' },
    ],
  },
  'regex-escape': {
    about:
      'Characters such as . * + ? ( ) [ ] $ have a special meaning in a regular expression. If you want to find them literally, each needs a backslash: $19.99 becomes \\$19\\.99. Paste any text and get the safe version. The output can also be a /literal/, a string for new RegExp with doubled backslashes, or one pattern that matches any line of a list. Choose "A character class" when the text goes between square brackets, where other rules apply.',
    faq: [
      { q: 'Why do I need two backslashes in my code?', a: 'Inside a normal string the backslash is itself an escape character, so \\\\. in the source becomes \\. for the regex engine. The option "String for new RegExp" writes it that way.' },
      { q: 'How do I search for any word from a list?', a: 'Put one word per line and choose "One pattern matching any line". cat and c++ then become (?:cat|c\\+\\+).' },
      { q: 'Does unescape turn \\n into a new line?', a: 'No. It only removes the backslash in front of a character, so \\n becomes the letter n. Use the String Escaper for that.' },
    ],
  },
  'regex-splitter': {
    title: 'Split Text by Regex',
    about:
      'Cuts text wherever a pattern matches. A normal split needs one fixed separator; here \\s*[,;|]\\s* handles commas, semicolons and pipes mixed together, with any spaces around them. Empty parts are dropped and the rest trimmed unless you turn that off. The parts come out one per line, separated by commas or as a JSON array. For example, 2026-03-04T10:15 split on [-T:] gives 2026, 03, 04, 10 and 15.',
    faq: [
      { q: 'How do I split on a space but keep words together?', a: 'Use \\s+ as the pattern. It treats several spaces, tabs or line breaks in a row as one separator.' },
      { q: 'How can I keep the separator in the result?', a: 'Put it in brackets, as in ([,;]), and untick "Drop captured separators". Each separator then appears as a part of its own.' },
      { q: 'Can I split before every capital letter?', a: 'Yes, with (?=[A-Z]), which matches a position and removes nothing. firstNameField becomes first, Name and Field.' },
    ],
  },
  'regex-match-extractor': {
    title: 'Regex Extractor: Pull Matches from Text',
    about:
      'Pulls out only the parts of a text that match a pattern and drops the rest. The preset finds email addresses, but any JavaScript regex works. Set "Extract" to 1 to keep only what the first brackets caught: with #(\\d+) the text Order #1042 and #1043 gives 1042 and 1043. You can remove repeats, sort, put the most frequent first and show counts, which turns a log file into a small table of the values in it.',
    faq: [
      { q: 'How do I extract all numbers from a text?', a: 'Use \\d+ for whole numbers or \\d+(?:\\.\\d+)? to include decimals. Untick "Unique only" if repeated numbers should stay.' },
      { q: 'Why are some matches missing?', a: '"Unique only" is on by default and removes repeats. Capital letters matter too, unless the flag i is set.' },
      { q: 'Can I extract a named group?', a: 'Yes. Write the group name in the "Extract" box, for example year for (?<year>\\d{4}).' },
    ],
  },
  // --- HTTP ------------------------------------------------------------------
  'curl-generator': {
    title: 'cURL Command Builder and Generator',
    about:
      'Fill in a form and get a curl command with correct quoting. Set the method and URL, then query parameters, headers, a JSON, text, form or multipart body, and Bearer or Basic auth. Quoting is where hand-written commands usually fail, so there is a separate Windows CMD version with ^ line breaks. The same form can also write the request for Python, Go, PHP and other languages. The form starts with a sample POST request; replace its URL, body and YOUR_TOKEN.',
    steps: [
      'Choose the method and type the URL.',
      'Fill in the Params, Headers, Body and Auth tabs. Untick a row to leave it out.',
      'Choose "Bash / macOS" or "Windows CMD" and copy the command.',
    ],
    faq: [
      { q: 'Why does the command fail on Windows?', a: 'CMD does not understand single quotes or a backslash at the end of a line. Choose "Windows CMD" above the code, or run the Bash version in Git Bash or WSL.' },
      { q: 'Why is there no -X POST in the command?', a: 'Curl sends POST by itself as soon as a body is given with --data-raw or -F. Other methods, such as PUT or DELETE, are written with -X.' },
      { q: 'Does the page send my request?', a: 'No, it only writes the command. Run it in your terminal, or use the HTTP Client to send a request from the browser.' },
    ],
  },
  'fetch-generator': {
    about:
      'Writes the JavaScript for an HTTP request, with method, headers, body and response handling in place. A JSON body is wrapped in JSON.stringify, a form body in URLSearchParams (repeated fields included), and file uploads use FormData without a Content-Type header, because the browser has to add that itself. A timeout becomes AbortSignal.timeout. You can also paste a curl command with "Import cURL" and get the same request as fetch code, or switch the language to Node.js.',
    steps: [
      'Set the method and URL, or press "Import cURL" to fill the form from a command.',
      'Add headers, body and auth in their tabs, and a timeout under "Options".',
      'Copy the code. It uses await, so put it in an async function or a module.',
    ],
    faq: [
      { q: 'Why does the browser say "blocked by CORS policy"?', a: 'The other server does not allow requests from your site. That cannot be fixed in the fetch code: the server has to send the Access-Control-Allow-Origin header, or you call it from your own backend.' },
      { q: 'Why does fetch not fail on a 404 or 500?', a: 'It rejects only when there is no response at all, such as a network error. Check response.ok or response.status before you use the data.' },
      { q: 'Can a GET request have a body?', a: 'Not with fetch, which throws an error. Set the Body tab to "None" and put the values in the Params tab.' },
    ],
  },
  'axios-generator': {
    about:
      'Produces an Axios call as one config object with method, url, headers and data. Basic auth goes into the auth field, and the timeout is converted from the seconds you type to the milliseconds Axios expects. JSON is passed as a plain object, since Axios turns it into text itself. If you untick "Follow redirects", maxRedirects: 0 is added, which works in Node.js only. File fields refer to an input named fileInput, so change that to your own.',
    steps: [
      'Enter the method and URL, or import a curl command.',
      'Fill in headers, body, auth and options.',
      'Copy the code and install the package with npm install axios if your project does not have it.',
    ],
    faq: [
      { q: 'Why does Axios throw an error for a 400 response?', a: 'By default it rejects every status outside 200 to 299. Catch the error and read error.response.data to see the message from the API.' },
      { q: 'What is the difference between data and params in Axios?', a: 'data is the request body, and params is added to the URL as a query string. This generator writes query parameters directly into the url.' },
    ],
  },
  'httpie-generator': {
    about:
      'HTTPie is a command-line client with a shorter syntax than curl. This form writes the http command for you: text fields of a JSON body become name=value, numbers and booleans become name:=value, headers use a colon, and files use @. The sample request turns into a single line with items such as \'name=Jane Doe\' and admin:=false instead of a JSON string. A body with an array or plain text at the top level is passed with --raw.',
    steps: [
      'Set the method, URL and headers, or import an existing curl command.',
      'Enter the JSON or form body as usual. The generator splits it into items.',
      'Copy the command and run it in a terminal where HTTPie is installed.',
    ],
    faq: [
      { q: 'What is the difference between = and := in HTTPie?', a: 'age=30 sends the text "30", while age:=30 sends the number 30. Use := for numbers, true, false, null, lists and objects.' },
      { q: 'How do I upload a file with HTTPie?', a: 'Choose "Multipart" under Body and set the row to "File". The command then has --multipart and an item such as file@./photo.jpg, with the path as seen from your terminal.' },
      { q: 'Does it work in Windows CMD?', a: 'The quoting is for Bash-style shells. In CMD replace the single quotes with double quotes.' },
    ],
  },
  'http-headers-reference': {
    about:
      'About 90 HTTP headers, each with one plain sentence and a real example line you can copy. Filter by request or response, or by topic: caching, CORS, cookies, security, ranges, proxies and more. It is quicker than a specification when you only want to know what Vary does, how Cache-Control is written, or which header sets the file name of a download. Select a header name to copy it.',
    steps: [
      'Type part of a name or a topic such as cache, cors or cookie.',
      'Narrow the list to request or response headers, or to one category.',
      'Read the description and the example, and select the name to copy it.',
    ],
    faq: [
      { q: 'Are HTTP header names case-sensitive?', a: 'No, Content-Type and content-type are the same header. HTTP/2 and HTTP/3 always send names in lowercase.' },
      { q: 'What is the difference between Content-Type and Accept?', a: 'Content-Type describes the body you are sending. Accept tells the server which types you want back.' },
      { q: 'Which headers stop a browser from caching a page?', a: 'Send Cache-Control: no-store in the response. no-cache is different: it allows storing but makes the browser ask the server again before using the copy.' },
    ],
  },
  // --- URLs ------------------------------------------------------------------
  'url-parser': {
    about:
      'Takes a web address apart: protocol, user name, host, port, path, file name, query parameters and fragment, each with its own copy button. Path segments and parameters are decoded, so caf%C3%A9 reads as café, and xn-- domains also appear in their real letters. Add a base URL to resolve a relative link such as ../img/a.png. It helps to see the true host of a suspicious link, where a familiar name can stand before an @ sign.',
    faq: [
      { q: 'How can I see which site a link really goes to?', a: 'Look at the "Registered domain" row. In https://mybank.com@evil.example/login the part before @ is only a user name, and the real host is evil.example.' },
      { q: 'Is the registered domain always right?', a: 'It is a best guess from common endings such as co.in, co.uk and github.io. For a rare country ending it can be one part too short.' },
      { q: 'Why is the port shown when my URL has none?', a: 'Every scheme has a default port: 443 for https and 80 for http. The row says (default) when the address itself has no port.' },
    ],
  },
  'url-cleaner': {
    title: 'Remove Tracking from Links: URL Cleaner',
    about:
      'Shortens the links you copy from social apps, newsletters and shops. A YouTube link loses its si and feature parts but keeps the start time, an Amazon product link shrinks to /dp/ and the product number, and a Google or Facebook redirect is replaced by the page it points to. Paste a whole message if you like: every link in it is cleaned and the other text stays. The list of removed parameters lets you check that nothing useful was lost.',
    steps: [
      'Paste one link or a whole text with several links.',
      'Name parameters to keep under "Never remove", or extra ones to drop.',
      'Check the "Removed" list, open the clean link once, then copy it.',
    ],
  },
  'utm-cleaner': {
    title: 'Remove UTM Parameters from URL',
    about:
      'Takes utm_source, utm_medium, utm_campaign and the other UTM tags off a link and keeps every other parameter, so ?color=blue stays. If you want, ad click IDs such as gclid and fbclid go too. A table shows which campaign values each link carried, which is useful when you look at how a competitor or partner tags a mailing. Clean a link before you pass it on in a chat, or those visits are counted for the old newsletter.',
    faq: [
      { q: 'Does the page still open without the UTM tags?', a: 'Yes. They are read only by the analytics script and do not change what the page shows.' },
      { q: 'Should I remove UTM tags from my own campaign links?', a: 'Not from the links you send out, because then you lose the report. Remove them when you link to the same page from your own site.' },
      { q: 'Can I clean a list of links?', a: 'Yes, paste them all at once. Each web address starting with http:// or https:// is cleaned in place.' },
    ],
  },
  'query-string-builder': {
    title: 'URL Parameter and Query String Builder',
    about:
      'Build the part after the question mark from a simple list of names and values. Values are encoded for you, so a&b is written as a%26b and cannot be mistaken for a second parameter. Untick a row to leave it out for a test without deleting it, and use the same name twice for lists such as tags=a&tags=c. A URL that already has parameters gets the new ones added with &, and a #fragment stays at the end.',
    steps: [
      'Type the base URL, or paste an existing link under "Import" to load its parameters.',
      'Edit the names and values, and untick the rows you do not need.',
      'Choose how spaces are written and copy the URL or only the query string.',
    ],
    faq: [
      { q: 'How do I send a list in a query string?', a: 'There is no single standard. Many servers accept a repeated name (ids=1&ids=2), PHP wants ids[]=1&ids[]=2, and some APIs expect ids=1,2, so check the API documentation.' },
      { q: 'Does the order of parameters matter?', a: 'Usually not for the result. Tick "Sort keys" when a cache or a request signature needs the same order every time.' },
      { q: 'How long can a URL be?', a: 'Browsers accept very long ones, but servers and proxies set their own limits, often around 8 KB. Send large data in a request body instead.' },
    ],
  },
  'query-string-parser': {
    title: 'Query String Parser: URL Params to JSON',
    about:
      'Paste a URL or only its query string and get the parameters as JSON. Repeated names become arrays, and bracket names build nested objects: filter[price][max]=120 turns into {"filter":{"price":{"max":"120"}}}. Values stay text unless you ask for conversion, and even then a value with a leading zero, such as the PIN code 011001, is kept as text. A table lists every parameter in its original order.',
    faq: [
      { q: 'Why are my numbers in quotes?', a: 'Everything in a URL is text. Tick "Convert numbers and booleans" to get 5 and true without quotes.' },
      { q: 'What happens if a name appears twice?', a: 'You get an array with both values. If you untick "Repeated keys become arrays", the last value wins.' },
    ],
  },
  'utm-builder': {
    title: 'UTM Builder: Campaign URL Generator',
    about:
      'Adds campaign tags to a link so your analytics can tell the newsletter from the Instagram post. Fill in source, medium and campaign, or start from a preset such as WhatsApp share, QR code or email newsletter. Values are written in lowercase with spaces replaced, because reports count Email and email as two different things: Diwali Sale 2026 becomes diwali_sale_2026. Tags already in the link are replaced, and other parameters stay.',
    steps: [
      'Enter the full page address, starting with https://.',
      'Choose a preset or type the source, medium and campaign name.',
      'Use the content field to tell two links in the same message apart.',
      'Copy the campaign URL and open it once to check that the page loads.',
    ],
    faq: [
      { q: 'What is the difference between source and medium?', a: 'Source is the place, such as google, newsletter or instagram. Medium is the kind of channel, such as cpc, email or social.' },
      { q: 'Should I put UTM tags on links inside my own website?', a: 'No. They can overwrite the real source of the visit, so a buyer who came from a search is reported as coming from your own banner.' },
      { q: 'The link is ugly. Can I hide the tags?', a: 'Put the full link behind a button, a short link or a QR code. The tags have to stay in the final address, or nothing is counted.' },
    ],
  },
  // --- Git -------------------------------------------------------------------
  'git-commands': {
    title: 'Git Commands Cheat Sheet',
    about:
      'A list of 118 git commands you can search by what you want to do, not only by name. Type undo commit, delete branch or stash and copy the line you need. The groups run from setup and staging through branches, rebase, remotes and tags to bisect and submodules. Commands that can destroy work, such as reset --hard and clean -fd, carry a warning. Replace the parts in <angle brackets> with your own names.',
    steps: [
      'Type a few words for the task, for example undo, rename branch or conflict.',
      'Or tap a group such as "Undo" or "Remotes" to browse it.',
      'Copy the command and replace the parts in angle brackets.',
    ],
    faq: [
      { q: 'How do I undo the last commit but keep my changes?', a: 'git reset --soft HEAD~1 keeps them staged, and git reset HEAD~1 keeps them unstaged. If the commit is already pushed to a shared branch, use git revert.' },
      { q: 'I deleted a branch or lost a commit. Can I get it back?', a: 'Often yes. git reflog lists where HEAD has been; find the commit and create a branch there with git switch -c rescue <commit>.' },
      { q: 'What is the difference between git fetch and git pull?', a: 'Fetch only downloads new commits. Pull downloads them and then merges or rebases your current branch.' },
    ],
  },
  'gitignore-generator': {
    about:
      'Combines 49 templates for languages, frameworks, editors and operating systems into one .gitignore. Tap the chips that match your project, for example Python, VS Code and macOS, and add your own rules below. Repeated lines are removed and every block gets a heading. Read the result before you commit it: the Node template ignores dist and build, and "Secrets & env files" ignores every .pem and .key file, which may include a test certificate you want to keep.',
    steps: [
      'Tap the templates you need. Node.js, VS Code, macOS, Windows and secrets are selected at the start.',
      'Add project rules in the custom box, one per line.',
      'Download the file and place it in the top folder of the repository.',
    ],
    faq: [
      { q: 'Why does git still track a file listed in .gitignore?', a: 'The rules only affect files that are not tracked yet. Run git rm --cached on the file and commit, and git leaves it alone from then on.' },
      { q: 'I already committed my .env file. Is ignoring it enough?', a: 'No, it is still in the history. Replace every key in it first, then remove the file from the history if the repository is public.' },
      { q: 'How do I find out which rule ignores a file?', a: 'Run git check-ignore -v path/to/file. It prints the .gitignore file, the line number and the rule.' },
    ],
  },
  'conventional-commit': {
    title: 'Conventional Commit Message Generator',
    about:
      'Puts a commit message in the type(scope): description form that changelog and release tools can read, for example feat(auth): add password reset via email. Small badges check the message while you type: header within 72 characters, lowercase start, no period, and add rather than added. The body is wrapped at 72 characters, issues become footers such as Closes #142, and a breaking change gets both the ! and the footer. The full git commit command is there to copy too.',
    steps: [
      'Choose the type and, if useful, a scope such as api or ui.',
      'Write the short description as a command: add, fix, remove.',
      'Add the reason in the body, the issue numbers and any breaking change.',
      'Fix the badges that show a warning, then copy the message or the git command.',
    ],
    faq: [
      { q: 'Which type do I use for a small change?', a: 'feat is for something users can newly do and fix is for a bug. Use docs, test, refactor or chore when the behaviour of the product does not change.' },
      { q: 'How do these messages affect the version number?', a: 'By convention fix raises the patch number, feat the minor number and a breaking change the major number. A release tool has to be set up to do that.' },
      { q: 'Do I need a scope?', a: 'No, it is optional. Use one only if your team agrees on a short list of names.' },
    ],
  },
  'git-branch-name': {
    about:
      'Makes a tidy branch name from a ticket number and a sentence. PROJ-1234 with "Add password reset email & expiry" becomes feature/PROJ-1234-add-password-reset-email-expiry. Signs and spaces that git or a shell would trip over are replaced, accents are removed, and long names are cut at a word. You choose the type, the separator and the maximum length. The commands to create and push the branch are ready to copy below. Hindi and other non-Latin letters are dropped, so write the description in English letters.',
    steps: [
      'Choose the type, such as feature, bugfix or hotfix.',
      'Enter the ticket ID and paste the ticket title as the description.',
      'Copy the name, or copy the git switch command to create the branch.',
    ],
    faq: [
      { q: 'Which characters are not allowed in a git branch name?', a: 'Spaces, ~ ^ : ? * [ and backslash, two dots in a row, and a slash or dot at the end. The names made here use only letters, digits, hyphens, underscores and slashes.' },
      { q: 'How do I rename a branch I already created?', a: 'Run git branch -m new-name while you are on it. If it was pushed, push the new name and delete the old one on the remote.' },
    ],
  },
  'github-url-parser': {
    about:
      'Paste any GitHub address, whether a file, folder, pull request, commit, raw file, gist or SSH clone URL, and get its parts plus the links you would otherwise build by hand. A normal file link gives you the raw file address, a CDN link, the API path and an edit link; a repository gives clone commands and ZIP downloads. Line marks such as #L120-L140 are kept.',
    faq: [
      { q: 'How do I get the raw link of a GitHub file?', a: 'Paste the normal page address of the file and copy the "Raw file" row. It works only for public repositories unless you send a token.' },
      { q: 'Why is the branch shown wrongly?', a: 'If the branch name contains a slash, such as feature/login, the URL does not show where the branch ends and the path begins. The first part is taken as the branch, so correct the link by hand.' },
      { q: 'How can I download one branch as a ZIP?', a: 'Paste a link that contains the branch and copy the "Download ZIP" row. For a tag, change refs/heads to refs/tags in the link.' },
    ],
  },
  'semver-calculator': {
    title: 'npm Semver Range Checker and Calculator',
    steps: [
      'Open the tab you need: Compare, Bump, Range check or Sort.',
      'Type the versions. For a range check, enter the npm range and a list of versions, one per line.',
      'Read which version is newer, what the next one would be, or which ones satisfy the range.',
    ],
    faq: [
      { q: 'What is the difference between ^1.2.0 and ~1.2.0?', a: '^1.2.0 accepts everything from 1.2.0 up to, but not including, 2.0.0. ~1.2.0 stops before 1.3.0, so it only takes bug fixes.' },
      { q: 'Why does ^0.2.3 not accept 0.3.0?', a: 'Below 1.0.0 the minor number counts as the breaking one, so the range ends before 0.3.0.' },
      { q: 'Why is 1.3.0-beta.1 not matched by ^1.2.0?', a: 'npm skips pre-releases unless the range names one for the same version. Tick "Include pre-releases" to see the result with them.' },
    ],
  },
  'semver-parser': {
    title: 'Semver Validator and Parser',
    about:
      'Checks version strings against the Semantic Versioning 2.0.0 rules and splits them into major, minor, patch, pre-release and build. Paste a list, one per line, for example the tags of a repository. 2.4.1-rc.3+build.7 is valid and is a pre-release, 1.2 is not valid because the patch number is missing, and v1.0.0 is accepted but marked as loose. For some invalid entries the tool suggests the version you probably meant.',
    faq: [
      { q: 'Is v1.2.3 a valid semantic version?', a: 'Strictly no, the version is 1.2.3 and the v is only a common prefix for git tags. The tool reads it and marks it "Valid (loose)".' },
      { q: 'Why is 01.2.3 invalid?', a: 'Numbers in a semantic version must not have leading zeros. Write 1.2.3.' },
      { q: 'What does the part after the plus sign do?', a: 'It is build metadata, such as a date or commit. It is ignored when versions are compared, so 1.0.0+a and 1.0.0+b are equal.' },
    ],
  },
  // --- SQL -------------------------------------------------------------------
  'sql-formatter': {
    faq: [
      { q: 'Does formatting change what my query does?', a: 'No. Only spaces, line breaks and the case of keywords change. Choose "Keep as typed" if you do not want the keywords changed either.' },
      { q: 'Why does it say it could not format my SQL?', a: 'Usually the dialect is wrong. Square brackets need SQL Server, backticks need MySQL or BigQuery, and unfinished quotes or brackets also stop it.' },
      { q: 'Can it find mistakes in my query?', a: 'Only a few syntax problems. It does not know your tables, so a wrong column name is formatted like any other.' },
    ],
  },
  'sql-minifier': {
    about:
      'Puts a query on one line and strips the comments, so you can paste it into a config value, a log search or a command. Text inside quotes is left alone, which means a value containing -- is not mistaken for a comment. Optimizer hints written as /*+ ... */ and MySQL /*! ... */ comments are kept, because the database reads them. Tick the two MySQL options if your script uses # comments or backslashes inside strings.',
    faq: [
      { q: 'Does minified SQL run faster?', a: 'No. The database reads a query of either length in almost no time. Minify to save space in logs, code or URLs, not for speed.' },
      { q: 'How do I get a readable query back?', a: 'Paste the line into the SQL Formatter. Comments that were removed are gone, so keep the original file.' },
    ],
  },
  'sql-insert-generator': {
    title: 'SQL INSERT Generator from CSV or JSON',
    about:
      'Paste rows from a spreadsheet, a CSV file or a JSON array and get INSERT statements for PostgreSQL, MySQL, SQLite, SQL Server or Oracle. A CREATE TABLE with guessed column types can be added in front. Quotes inside names such as O\'Neil are doubled, empty cells become NULL, and values with a leading zero stay text, so the PIN code 011001 survives. Check the guessed types before you run it: a mobile number looks like a number and becomes BIGINT.',
    steps: [
      'Paste CSV, tab-separated or JSON data, or open a file. The first row should hold the column names.',
      'Enter the table name and choose the database.',
      'Set how many rows go into one INSERT and whether to add CREATE TABLE.',
      'Check the column types, then copy or download the .sql file.',
    ],
    faq: [
      { q: 'Can I paste directly from Excel or Google Sheets?', a: 'Yes. Copy the cells including the header row and paste them. The tabs between the cells are detected.' },
      { q: 'Why are my dates VARCHAR?', a: 'Only dates written as 2026-01-14 are recognised. A form like 14/01/2026 is kept as text, because it could mean two different days.' },
      { q: 'How do I keep a long ID or phone number as text?', a: 'Untick "Numbers & booleans unquoted". All values are then quoted and the numbers go into text columns.' },
    ],
  },
  'sql-in-clause': {
    title: 'List to SQL IN Clause Converter',
    about:
      'Someone sends you 300 order numbers in a spreadsheet column and you need them in a query. Paste the column and get WHERE order_id IN (1042, 1043, ...), with repeats removed. If every value is a number they stay without quotes; as soon as one is text, all are quoted, and O\'Brien becomes \'O\'\'Brien\'. For databases with a limit on list length, set the maximum per IN and the tool writes several groups joined with OR.',
    steps: [
      'Paste the values, one per line or separated by commas or tabs.',
      'Enter the column name, or leave it empty to get only the bracketed list.',
      'Choose NOT IN, sorting or a maximum per group if you need it, then copy the clause.',
    ],
    faq: [
      { q: 'How many values can an IN list hold?', a: 'Oracle has the well-known limit of 1,000, so set "Max values per IN" to 1000 there. Other databases allow more, but for many thousands a temporary table with a join is usually faster.' },
      { q: 'Why does NOT IN return no rows?', a: 'If the list contains NULL, the comparison is never true. This often happens with a subquery, so add WHERE column IS NOT NULL to it.' },
      { q: 'My values contain commas. What should I do?', a: 'Set "Split input on" to "New lines only". Each line is then one value, commas included.' },
    ],
  },
  // --- YAML / XML / HTML / CSS / JS -------------------------------------------
  'yaml-formatter': {
    title: 'YAML Validator and Formatter',
    about:
      'Finds the line and column where a YAML file breaks, then writes valid YAML again with even indentation. Typical catches are a tab used for indenting, the same key twice, or a colon inside an unquoted value, as in title: Notes: part 2. Numbers, dates, anchors and merge keys stay as you typed them. Comments disappear and some quotes change, so work on a copy if the comments matter, or use the page only as a checker and fix the original by hand.',
    steps: [
      'Paste the YAML or open a .yaml or .yml file. Several documents separated by --- are fine.',
      'If there is an error, go to the line it names and correct it.',
      'Set the indent, quotes and line width, then copy or download the result.',
    ],
    faq: [
      { q: 'What changes besides the spacing?', a: 'Comments are lost, because a YAML parser throws them away. Quotes that are not needed are removed, and the others follow your choice. Values, anchors (&name) and merge keys (<<) are kept.' },
      { q: 'Are leading zeros and long numbers safe?', a: 'Here, yes: 0123, 1.10 and a 20-digit ID come out as you typed them. The program that reads the file may still treat them as numbers and drop digits, so put quotes around IDs, PIN codes and version numbers.' },
      { q: 'Does it check Kubernetes or Docker Compose rules?', a: 'No, only the YAML syntax. A wrong field name passes, so also run the check of the program that reads the file.' },
    ],
  },
  'xml-formatter': {
    about:
      'Indents XML that arrived as one long line, such as a SOAP reply, an export from accounting software, a sitemap or an SVG. Invalid XML stops with the line and column of the mistake unless you turn that check off. Comments, CDATA and processing instructions are kept. Spaces around a single value are trimmed, which is fine for data files. Where text and tags are mixed, as in <p>Hello <b>big</b> world</p>, the element stays on one line and the spaces between the words are kept.',
    steps: [
      'Paste the XML or open an .xml, .svg, .rss, .xsd or .plist file.',
      'Choose "Beautify" or "Minify", and the indent.',
      'If an error appears, correct the line it names. Then copy or download the result.',
    ],
    faq: [
      { q: 'What does "char \'&\' is not expected" mean?', a: 'A bare & is not allowed in XML text. Write &amp; in its place, for example Fish &amp; chips.' },
      { q: 'Does formatting change the meaning of my XML?', a: 'Most programs ignore spaces between elements. Signed documents are the exception: any change, even a line break, breaks the digital signature.' },
      { q: 'What does "Self-close empty elements" do?', a: 'It writes <tags/> in place of <tags></tags>. Both mean the same to an XML parser.' },
    ],
  },
  'xml-validator': {
    about:
      'Answers the question "why does this program refuse my XML file?" It points to the line and column of the first mistake and shows the lines around it, with a marker under the exact spot. Typical causes are a tag that is never closed, a bare & sign, an attribute without quotes, or two root elements. When the file is fine you also see the root element, the number of elements and attributes, the depth and the namespaces. Press "Broken example" to see what an error looks like.',
    steps: [
      'Paste the XML or press "Open" to load a file.',
      'Read the message and the marked line.',
      'Correct it in the box. The check runs again as you type, until it says "Well-formed XML".',
    ],
    faq: [
      { q: 'Does it validate against an XSD or DTD?', a: 'No. It checks whether the XML is well-formed. A file can pass here and still miss a field that the schema of a portal demands.' },
      { q: 'The error is on a line that looks fine. Why?', a: 'The mistake is often earlier. An unclosed tag is noticed only when a different closing tag arrives, so look for the opening tag named in the message.' },
    ],
  },
  'html-formatter': {
    about:
      'Gives one-line or badly indented HTML a clear structure, so you can see which tag closes where. CSS in <style> and JavaScript in <script> are formatted too, and text inside <pre> is left alone. Choose 2 or 4 spaces or tabs, wrap long lines, and put each attribute on its own line for tags with many classes and data attributes. It is a formatter, not a repair tool: missing closing tags are not added.',
    faq: [
      { q: 'Can I format the source of any web page?', a: 'Yes, copy it from "View page source" and paste it. Pages built by JavaScript show little there; use "Copy outerHTML" in the browser developer tools for those.' },
      { q: 'Can new line breaks change how the page looks?', a: 'Rarely. A line break between inline elements, such as two links or images, shows as a small space, so look at the page again afterwards.' },
      { q: 'Does it handle PHP, Vue or Svelte files?', a: 'You can open them, and the HTML parts are indented. Template syntax is not understood, so check blocks with {{ }} or <?php ?> before you save.' },
    ],
  },
  'html-minifier': {
    about:
      'Makes an HTML file smaller by removing comments and extra spaces, shortening attributes such as checked="checked", and compressing the CSS and JavaScript inside the page. Text in <pre> and <textarea> stays as it is, and the size after gzip is shown, since that is what visitors download. Spaces between a label and an inline icon, dropdown or video stay, so nothing moves together. Open the result once before you publish it.',
    steps: [
      'Paste the HTML or open the file.',
      'Leave all boxes ticked, or untick one if a part of the page breaks.',
      'Compare the original, minified and gzipped sizes, then copy or download the result.',
    ],
    faq: [
      { q: 'How much does minifying HTML save?', a: 'It depends on how many comments and indents there are, and you see the number for your own file. If your server already uses gzip or Brotli, the real saving for visitors is smaller.' },
      { q: 'Is modern CSS in a <style> block safe?', a: 'Yes. Nested rules and media queries written like (width >= 600px) are kept. Untick "Minify <style> CSS" if you want the styles left exactly as they are.' },
      { q: 'Are conditional comments kept?', a: 'Yes. Comments that start with <!--[if, and those that start with <!--!, stay in the file.' },
    ],
  },
  'css-formatter': {
    about:
      'Opens up minified CSS so that every declaration has its own line and every rule its own block. Use it to read the stylesheet of a theme, find where a colour is set, or clean up code from several people. You can set 2 or 4 spaces or tabs, put each selector of a list on its own line, and add spaces around >, + and ~. Nested rules, SCSS and Less files can be formatted too.',
    faq: [
      { q: 'Can I get the original file back from a .min.css file?', a: 'The layout becomes readable again, but removed comments are lost, and rules that were merged stay merged.' },
      { q: 'Does it sort properties or find unused CSS?', a: 'No. The order stays exactly as it was, which matters in CSS because later rules win over earlier ones.' },
    ],
  },
  'css-minifier': {
    about:
      'Compresses a stylesheet by more than its spaces: #ffffff becomes #fff, margin:0px 0px 0px 0px becomes margin:0, and rules with the same content are merged. The original, minified and gzipped sizes appear below the output. Comments that start with /*! stay, which keeps licence notes in place. Modern CSS works too: nested rules and range media queries are kept, though in those rules only spaces and comments are removed.',
    steps: [
      'Paste the CSS or open a .css file.',
      'Untick "Restructure" if the order of overlapping rules is delicate.',
      'Check the savings, download styles.min.css and keep the original for editing.',
    ],
    faq: [
      { q: 'Is nested CSS supported?', a: 'Yes. A rule nested inside another, such as &:hover inside .card, stays as you wrote it. A rule with nesting only loses its spaces and comments, so it shrinks a little less than plain rules do.' },
      { q: 'Does it understand @media (width >= 600px)?', a: 'Yes. Media queries in the range form are kept. Colors and zeros inside such a block are not shortened, only the spaces and comments go.' },
      { q: 'What does "Restructure" do?', a: 'It joins rules that share declarations and removes values that are overwritten later. If something looks different on your page, switch it off and compare again.' },
    ],
  },
  'js-formatter': {
    about:
      'Makes minified or messy JavaScript readable: one statement per line, clear indentation and your choice of brace style. Use it to look into a script from a website, or to tidy a snippet from a forum before you read it. Long method chains can be broken into lines, and \\xNN codes inside strings can be decoded. Variable names stay as they are, so a shortened a or t keeps its name. JSX works; for TypeScript check the type annotations afterwards.',
    faq: [
      { q: 'Can it restore the original variable names?', a: 'No. A minifier throws the names away. Only a source map, if the site publishes one, brings them back.' },
      { q: 'Does formatting change how the code runs?', a: 'It changes only spaces and line breaks, unless you choose to decode escapes in strings. Test the code before you replace a working file.' },
      { q: 'Does it work for TypeScript?', a: 'You can open .ts files and most code comes out well, but the formatter was made for JavaScript. Optional fields such as b?: number are kept, but an interface written on one line is not split into lines.' },
    ],
  },
  'js-minifier': {
    about:
      'Shrinks JavaScript with Terser: it removes spaces and comments, shortens local names and works out what it can in advance, so add(2, 3) may end up as 5. A syntax error is reported with its line and column. Functions and variables at the top of a plain script keep their names, so onclick attributes and other files can still use them. In a file with import or export, or with "ES module" ticked, unused top-level code is removed.',
    steps: [
      'Paste the script or open a .js file. TypeScript and JSX must be compiled first.',
      'Tick "ES module" only if no other script or onclick attribute uses your functions.',
      'Tick "Remove console.* calls" for production if you like.',
      'Check the savings, download script.min.js and test the page with it.',
    ],
    faq: [
      { q: 'Why is the output empty, or why is my function gone?', a: 'In a module, code that is neither exported nor used counts as unused. A file is read as a module if it has import or export, or if "ES module" is ticked. Untick the box, or export the function.' },
      { q: 'Can someone still read my minified code?', a: 'Yes. A formatter makes the structure readable again. Minifying saves bytes and does not protect secrets or keys.' },
      { q: 'Will ES5 output make my code run in old browsers?', a: 'Not by itself. That option decides how Terser writes its own output, and modern syntax in your source is not converted.' },
    ],
  },
  // --- Playgrounds -----------------------------------------------------------
  'html-playground': { title: 'Online HTML, CSS and JavaScript Editor' },
  'css-playground': {
    title: 'Online CSS Editor with Live Preview',
    about:
      'Two editors, one for CSS and one for the HTML it styles, with a preview that follows as you type. It is made for trying one thing at a time: a hover effect, a grid, an animation, a gradient. Switch the preview to 768 or 375 pixels to see a tablet or phone width, and put a dark or checkered background behind it. Your last version stays in this browser, and Download saves it as one HTML file. JavaScript does not belong here; use the full playground for that.',
    steps: [
      'Replace the sample HTML with the element you want to style.',
      'Write the CSS and watch the preview change.',
      'Test the tablet and phone widths and another background, then download the page.',
    ],
    faq: [
      { q: 'Can I use web fonts or images from other sites?', a: 'Yes. Images work with their full https address, and a font works with a <link> tag in the HTML box or an @import line at the top of the CSS box.' },
      { q: 'Why does 100vh not fit my real screen?', a: 'In the preview 100vh is the height of the preview frame, not of your screen. Download the file and open it to see the real size.' },
      { q: 'Will my code be here tomorrow?', a: 'It is saved in this browser, so it is there unless you clear the site data or use a private window. Download the file to be sure.' },
    ],
  },
  'javascript-playground': {
    title: 'Run JavaScript Online with Console',
    about:
      'Write a few lines of JavaScript, press Run and read the output in a console next to the editor. Top-level await works, errors come with a line number, and ready examples show array methods, classes, async code, dates and maps. After a run you can type more expressions into the console, which sees your functions and variables. Only code with a top-level await keeps its variables to itself. The code runs in a closed sandbox without network access, so fetch calls fail, and there is no visible page.',
    steps: [
      'Type your code, or choose one from "Examples".',
      'Press "Run", or Ctrl+Enter on a keyboard.',
      'Read the console, and type an expression there to test more.',
    ],
    faq: [
      { q: 'Why does fetch or import from a URL not work?', a: 'The sandbox blocks all network access. Use the HTML / CSS / JS Playground, where "Allow network" can be switched on.' },
      { q: 'Can I read input with prompt()?', a: 'No, prompt returns null and confirm returns false here; both only write a line to the console. Put your test values in variables at the top.' },
      { q: 'Can I run Node.js code?', a: 'Only plain JavaScript. Node modules such as fs or http, and require, do not exist in a browser.' },
    ],
  },
  // --- Network ---------------------------------------------------------------
  'cidr-splitter': {
    title: 'CIDR Splitter: Divide a Subnet',
    about:
      'Divides a network into equal smaller ones and lists the first and last host, the broadcast address and the number of usable hosts for each. Say how you want to divide: by a new prefix, by the number of subnets, or by hosts per subnet. 10.0.0.0/22 in 8 parts gives eight /25 networks with 126 usable hosts each. The number of subnets is always a power of two, so asking for 5 gives you 8. IPv6 works as well.',
    steps: [
      'Enter the network, for example 10.0.0.0/16.',
      'Type a value and choose whether it means the new prefix, the number of subnets or the hosts per subnet.',
      'Copy the list of subnets, or download it as CSV for your plan.',
    ],
    faq: [
      { q: 'Which subnet size do I need for 50 devices?', a: 'A /26, with 62 usable addresses. Choose "Hosts per subnet" and type 50, and the tool picks it for you.' },
      { q: 'Can the subnets have different sizes?', a: 'Not in one step. Split the network once, then enter one of the results and split that further.' },
      { q: 'Why do I not see all subnets?', a: 'The table and the CSV stop at the first 4,096. The message above the table gives the full number.' },
    ],
  },
  'ip-range-to-cidr': {
    about:
      'Firewalls, cloud security groups and routers want CIDR blocks, while providers often send a range from first to last address. This tool finds the smallest set of blocks that covers exactly that range. 192.168.1.10 to 192.168.1.100 needs seven blocks, from 192.168.1.10/31 to 192.168.1.100/32. Two other modes turn blocks back into ranges and merge a list with overlaps and neighbours into fewer entries. IPv4 and IPv6 can be mixed in one list.',
    steps: [
      'Choose "Ranges → CIDR", "CIDR → ranges" or "Merge CIDR list".',
      'Paste one entry per line, with ranges written as start - end.',
      'Copy the result. The # lines that repeat your input are left out of the copy.',
    ],
    faq: [
      { q: 'Why does a small range give so many blocks?', a: 'A CIDR block has to start at a multiple of its own size. A range that starts or ends at an odd place needs several small blocks at its edges.' },
      { q: 'Can I shorten my firewall list?', a: 'Use "Merge CIDR list". Two neighbours such as 10.0.0.0/25 and 10.0.0.128/25 become 10.0.0.0/24, and blocks inside a bigger one disappear.' },
    ],
  },
  'ipv6-calculator': {
    about:
      'Enter an IPv6 address with or without a prefix and see it in short and full form, together with the network, the first and last address and how many addresses the prefix holds. It also names the type, such as link-local, unique local or global, and writes the ip6.arpa name for reverse DNS. For a /48 it shows that 65,536 networks of size /64 fit inside. Type an IPv4 address and you get its mapped, 6to4 and NAT64 forms.',
    faq: [
      { q: 'How do I shorten an IPv6 address?', a: 'Drop leading zeros in each group and replace one run of zero groups with two colons. 2001:0db8:0000:0000:0000:ff00:0042:8329 becomes 2001:db8::ff00:42:8329.' },
      { q: 'What prefix should a home or office network use?', a: 'Each LAN normally gets a /64, because automatic address setup depends on it. A site often receives a /56 or /48 to divide into such networks.' },
      { q: 'What does an address starting with fe80 mean?', a: 'It is a link-local address that works only on the same network segment. Every IPv6 interface has one, and it cannot be reached from the internet.' },
    ],
  },
  'ip-converter': {
    title: 'IP to Decimal, Binary and Hex Converter',
    about:
      'Shows one IP address in every common notation at once. 192.168.1.1 is 3232235777 as a number, 0xC0A80101 in hex and 11000000.10101000.00000001.00000001 in binary. You can start from any of these forms, so a number from a database column or a hex value from a packet turns back into a normal address. You also see the reverse DNS name and the type, for example private, loopback or public. IPv6 addresses work too.',
    faq: [
      { q: 'How is an IP address turned into a number?', a: 'Multiply the four parts by 16777216, 65536, 256 and 1 and add them up. For 192.168.1.1 this gives 3232235777.' },
      { q: 'Can it show where an IP address is or who owns it?', a: 'No. It only changes the notation and names the kind of address. Location and owner need a lookup in an outside database.' },
      { q: 'Why do some programs treat 010.0.0.1 differently?', a: 'A part with a leading zero is octal for some programs, so 010 means 8. Write addresses without leading zeros to avoid that.' },
    ],
  },
  'chmod-calculator': {
    about:
      'Tick read, write and execute for owner, group and others and read off the number for chmod. 644 lets the owner edit and everyone else read, the usual setting for web files, and 755 is the usual one for folders and scripts. It works backwards too: type 640 or rwxr-x--- and the boxes follow. Setuid, setgid and the sticky bit are included, and a warning appears when anyone on the system could change the file. The finished chmod command is ready to copy.',
    steps: [
      'Tick the permissions, tap a preset, or type an octal or symbolic value.',
      'Read the "Meaning" row to check who can do what.',
      'Copy the chmod command and replace file with your own path.',
    ],
    faq: [
      { q: 'Should I use chmod 777 to fix a permission error?', a: 'No. It lets every user and program on the server change the file. Give the file to the right user with chown and use 644, or 755 for folders.' },
      { q: 'What permissions does an SSH key need?', a: '600 for the private key and 700 for the .ssh folder. OpenSSH ignores a private key that others can read.' },
      { q: 'Why does a folder need the execute permission?', a: 'On a folder x means you may enter it and reach the files inside. That is why chmod -R 644 on a folder tree locks you out of it.' },
    ],
  },
  'number-base-converter': {
    title: 'Binary, Decimal, Hex and Octal Converter',
    about:
      'Type a number once and see it in binary, octal, decimal, hexadecimal and any other base up to 36. 255 is 1111 1111, 377 and FF. Numbers can be as long as you like, without rounding. For programmers the bit width setting shows the two\'s complement: -5 in 8 bits is 1111 1011 or FB. Whole numbers only, so 2.5 is not accepted. Set "From base" yourself when the number has no prefix and could be read in two ways.',
    faq: [
      { q: 'Why was 101 read as one hundred and one?', a: 'Auto-detect treats short numbers of 0 and 1 as decimal. Write 0b101 or set "From base" to Binary to get 5.' },
      { q: 'How do I convert binary to decimal by hand?', a: 'Add the place values 1, 2, 4, 8 and so on, from the right, wherever there is a 1. For 1011 that is 8 + 2 + 1 = 11.' },
      { q: 'What is the hex value of a negative number?', a: 'It depends on the width. -1 is FF in 8 bits and FFFFFFFF in 32 bits, so choose the bit width that your program uses.' },
    ],
  },
  'ascii-table': {
    about:
      'All 128 ASCII codes in decimal, hex, octal and binary, with the character, its HTML code and a description. Control characters are named, so you can look up that 10 is line feed, 13 is carriage return and 27 is escape. Search by character, number or name. Another 128 codes from Latin-1 can be added for older files. Select a printable character to copy it.',
    steps: [
      'Search for a character, a code such as 65 or 0x41, or a name such as tab.',
      'Tick the box for codes 128 to 255 if you need Latin-1 as well.',
      'Select a character in the table to copy it.',
    ],
    faq: [
      { q: 'What is the difference between code 10 and 13?', a: '10 is line feed (\\n) and 13 is carriage return (\\r). Linux and macOS end a line with 10, and Windows uses 13 followed by 10.' },
      { q: 'How are capital and small letters related?', a: 'They are 32 apart: A is 65 and a is 97. Adding 32 to a capital letter gives the small one.' },
      { q: 'Is there an ASCII code for ₹ or é?', a: 'No, ASCII ends at 127. é is 233 in Latin-1, and ₹ exists only in Unicode as U+20B9.' },
    ],
  },
  'mime-lookup': {
    title: 'File Extension to MIME Type Lookup',
    about:
      'Find the content type that belongs to a file ending, for example image/webp for .webp, or search the other way with application/json or image/*. You need it for a Content-Type header, a server config or the accept list of an upload field. You can also drop a file: its first bytes are compared with known signatures, so you notice when a .jpg is really a PNG or a program. Plain text files such as .csv have no signature and are judged by their ending only.',
    steps: [
      'Type an extension, a file name or a MIME type in the search box.',
      'Select the type to copy it.',
      'Or drop a file to compare its ending with its real contents.',
    ],
    faq: [
      { q: 'What MIME type should I use for an unknown file?', a: 'application/octet-stream. Browsers then offer the file as a download and do not try to show it.' },
      { q: 'Can I trust the type a browser sends with an upload?', a: 'No. It is usually taken from the file ending and can be faked. Check the first bytes on your server as well.' },
      { q: 'Is text/javascript or application/javascript correct?', a: 'text/javascript is the current standard. Browsers still accept the older application/javascript.' },
    ],
  },
  'user-agent': {
    title: 'What Is My User Agent? UA Parser',
    about:
      'The page opens with the User-Agent of your own browser and explains it: browser and version, engine, operating system, device and processor. Paste another string, for example from a server log or a bug report, to read that one. Search and AI crawlers are marked as bots. The string can mislead: Windows 11 still says 10, and macOS stays at an old version, so in browsers that support Client Hints those values are shown as well.',
    steps: [
      'Look at the cards for your own browser, or paste a string from a log.',
      'Choose a sample to see how phones, tablets, TVs and crawlers identify themselves.',
      'Copy single values from the details table, and press "My browser" to go back.',
    ],
    faq: [
      { q: 'Why does the string mention several browsers?', a: 'For historical reasons. Chrome, Edge and others all name Mozilla and Safari so that old websites treat them well, and the parser picks out the real one.' },
      { q: 'Does a bot always admit that it is one?', a: 'No. The string is only text that any program can change, so a scraper can pretend to be Chrome. To confirm a search crawler, check its IP address.' },
    ],
  },
  'browser-info': {
    title: 'What Browser Am I Using? Browser Info',
    about:
      'Shows what a website can learn about your browser and device without asking: screen and window size, pixel ratio, graphics chip, processor cores, languages, time zone and connection type. A second list tests about 45 web features, such as WebGPU, passkeys, notifications and WebP. When a support team asks for your browser details, press "Copy report" and send them everything at once. Some values say "Not reported", because browsers such as Safari and Firefox keep them private.',
    steps: [
      'Read the sections for browser, screen, hardware, network and locale.',
      'Filter the feature list to see whether your browser supports something.',
      'Press "Copy report" or "Download report" to send the details to someone.',
    ],
    faq: [
      { q: 'Why is the screen resolution smaller than my phone claims?', a: 'The page shows CSS pixels. Multiply by the device pixel ratio for the physical pixels, which are listed next to it.' },
      { q: 'Why does it not show my IP address?', a: 'A browser does not know its public IP. A server would have to report it, and this page asks no server.' },
      { q: 'Can websites recognise me from these values?', a: 'Many small details together can make a browser stand out, which is called fingerprinting. Common devices with default settings stand out less.' },
    ],
  },
  'keyboard-tester': {
    title: 'Keyboard Test: Check Every Key Online',
    about:
      'Press every key and watch it light up on the drawn keyboard. Keys you have pressed stay coloured, so a dead key on a laptop you repaired or want to buy used is easy to spot. Developers see the values their code receives: event.key, event.code, keyCode, location and modifiers, with a log of the last 50 events. The drawing is a US layout with a number pad. On other layouts the keys light up by their position.',
    steps: [
      'Click once on the page, then press the keys row by row.',
      'Look for keys that stay uncoloured, or that show a value you did not expect.',
      'Press "Reset" to start again. Tick "Log keyup events" to see when a key is released.',
    ],
    faq: [
      { q: 'Why does a key not light up?', a: 'The Fn key and some media keys are handled inside the keyboard and never reach the browser. If a letter key stays dark, clean under it and test again before you call it broken.' },
      { q: 'Can I test for ghosting?', a: 'Yes. Hold several keys together, such as W, A and Space, and see whether all of them are highlighted. Simple keyboards miss some combinations of three or more.' },
      { q: 'Can I test the on-screen keyboard of my phone?', a: 'No, the page has no text field that opens it. Connect a USB or Bluetooth keyboard to test that one.' },
    ],
  },
  'nanoid-generator': {
    about:
      'Nano IDs are short random IDs for URLs and database keys. The standard length of 21 characters from a 64-character alphabet holds 126 random bits, slightly more than a UUID, in 21 characters instead of 36. Shorten them, choose an alphabet without look-alike letters, or add a prefix such as usr_. The page works out how long you could make 1,000 IDs per hour before there is a 1% chance of one clash, so you can see when an ID is too short.',
    steps: [
      'Choose the alphabet and the length.',
      'Read the collision estimate below the list and make the ID longer if needed.',
      'Add a prefix, set how many you want, then copy or download them.',
    ],
    faq: [
      { q: 'Is Nano ID better than UUID?', a: 'It is shorter and just as unlikely to repeat at the standard length. A UUID has its own column type in many databases and works with more tools, so choose by what your system expects.' },
      { q: 'How short can a Nano ID be?', a: 'It depends on how many you create. Try 10 or 12 characters and read the estimate; for public links also remember that short IDs are easier to guess.' },
      { q: 'Do the IDs sort by time?', a: 'No, they are random from the first character. Use UUID v7 or ULID if the order of creation matters.' },
    ],
  },
  'unicode-inspector': {
    title: 'Identify a Unicode Character in Text',
    about:
      'Breaks text into single characters and lists the code point, category, script, and UTF-8 and UTF-16 bytes of each. Use it when two strings look equal but do not match, when code fails on an odd quote mark, or when text from a chat contains something you cannot see. Zero-width spaces, direction marks and similar are highlighted, and one button copies the text without them. That button also removes the joiners inside combined emoji and some Hindi spellings, so use it with care there.',
    faq: [
      { q: 'Why does one emoji show up as several rows?', a: 'Many emoji are built from parts, such as a person, a skin tone and an object, tied together with zero-width joiners. The first card counts what you see, and the second counts the parts.' },
      { q: 'How do I find a hidden character in my code?', a: 'Paste the line and tick "Show only invisible / unusual characters". The # column gives its position in the text.' },
      { q: 'What is U+00A0?', a: 'A no-break space, common in text copied from web pages and documents. It looks like a space, but compilers and searches treat it as a different character.' },
    ],
  },
  // --- JSON to code ----------------------------------------------------------
  'json-to-go': {
    about:
      'Paste a JSON response and get Go structs with json tags, field names in Go style (user_id becomes UserID) and a separate type for every nested object. If the sample is a list, all items are compared: a field that is missing in some gets omitempty, and one that is sometimes null becomes a pointer. Types come only from your sample. A price written as 10 becomes int64 and then fails on 10.5, so use a sample with realistic values.',
    steps: [
      'Paste a JSON sample, ideally a list with several different items.',
      'Set the root type name and the package.',
      'Choose pointers, omitempty, time.Time or inline structs, then copy the code.',
    ],
    faq: [
      { q: 'Why is a field typed as any?', a: 'The sample has only null, an empty list or mixed types there. Put a real value into the sample, or correct the type by hand.' },
      { q: 'Why are my dates strings?', a: 'Tick "time.Time for timestamps". It applies to full RFC 3339 values such as 2026-03-04T10:15:30Z, not to plain dates.' },
      { q: 'When do I need a pointer?', a: 'When you must tell "not sent" or null apart from zero, false or an empty string. A normal field cannot show that difference.' },
    ],
  },
  'json-to-python': {
    title: 'JSON to Python Dataclass or Pydantic',
    about:
      'Reads a JSON sample and writes Python classes with type hints as dataclasses, Pydantic models or TypedDicts. Keys such as userName become user_name; Pydantic fields get an alias so that parsing still works, and dataclasses get a comment with the original key. Fields that are missing in some items of a list become optional. Pick TypedDict if you only want hints for a dict you already have, and Pydantic if the data should be checked when it arrives.',
    steps: [
      'Paste the JSON sample and name the main class.',
      'Choose @dataclass, Pydantic BaseModel or TypedDict.',
      'Untick "Use X | None" for Python older than 3.10, then copy the code.',
    ],
    faq: [
      { q: 'How do I load JSON into the generated Pydantic model?', a: 'Call User.model_validate_json(text) with Pydantic 2. The aliases in the code match the original JSON keys.' },
      { q: 'Does User(**data) work with the dataclass version?', a: 'Only for flat data with matching names. Nested objects stay plain dicts and renamed keys cause an error, so use Pydantic for those.' },
      { q: 'Why is a value typed as Any?', a: 'It is null or an empty list in your sample, so its type is unknown. Add an example value and convert again.' },
    ],
  },
  'json-to-zod': {
    about:
      'Turns a JSON sample into a Zod schema that checks data while your program runs, plus the matching TypeScript type. Every nested object becomes its own schema. Text that looks like an email, URL, UUID or date gets the fitting check, for example z.string().email(). Whole numbers become z.number().int(), so loosen that by hand where decimals can occur. With a list as sample, fields missing in some items are marked optional.',
    steps: [
      'Paste a JSON sample from the API or form.',
      'Name the root type and decide on type export, format detection and strict objects.',
      'Copy the code and call UserSchema.parse(data), or safeParse to handle errors yourself.',
    ],
    faq: [
      { q: 'Why does a valid response fail the schema?', a: 'The sample was too narrow. A whole number, an email or a field that is always present in the sample may differ in other responses, so relax those lines.' },
      { q: 'What does "Strict objects" do?', a: 'It adds .strict(), so unknown keys cause an error. Without it Zod silently removes them from the result.' },
      { q: 'I get z.unknown() for a field. What now?', a: 'The sample holds only null, an empty list or mixed values there. Replace it with the type you know, such as z.string().' },
    ],
  },
  'json-to-rust': {
    about:
      'Writes Rust structs with serde derives from a JSON sample. Keys are changed to snake_case with a rename attribute, reserved words such as type become r#type, missing fields turn into Option with a default, and lists into Vec. Whole numbers are i64 and decimals f64. A field that is only null in the sample becomes serde_json::Value, which you will want to replace once you know the real type.',
    steps: [
      'Paste the JSON sample and set the root type name.',
      'Choose whether to derive Default and PartialEq.',
      'Copy the structs and parse with serde_json::from_str::<User>(&text).',
    ],
    faq: [
      { q: 'Which crates do I need?', a: 'serde with the derive feature, and serde_json. Add them with cargo add serde --features derive and cargo add serde_json.' },
      { q: 'How do I parse dates?', a: 'They come out as String. Change the type to one from a date crate such as chrono with its serde feature switched on.' },
      { q: 'What happens to extra fields in the real JSON?', a: 'Serde ignores unknown fields by default. Add #[serde(deny_unknown_fields)] to the struct if they should cause an error.' },
    ],
  },
  'docker-run-to-compose': {
    title: 'Docker Run to Docker Compose Converter',
    about:
      'Long docker run lines are hard to keep in a repository. Paste one or several and get a docker-compose.yml with a service for each container. Line breaks with a backslash, sudo and podman are understood. Named volumes and networks are declared at the bottom, and custom networks are marked as external because docker run expects them to exist already; untick that if Compose should create them. Options without a match, such as --rm, are listed in a note, so read it before you start.',
    steps: [
      'Paste the docker run command, or several of them.',
      'Read the notes about options that could not be converted.',
      'Move passwords from the environment block to an env file, then save as docker-compose.yml.',
    ],
  },
  'dotenv-to-json': {
    about:
      'Converts a .env file to JSON and back, for example to move settings into a cloud console that wants JSON. It understands comments, the word export, single and double quotes, and values over several lines. DB__HOST and DB__PORT can become one nested object with host and port. Values stay text unless you ask for numbers and booleans. If a name appears twice the last one wins, and lines that are not NAME=value are skipped and listed under the result.',
    steps: [
      'Choose ".env → JSON" or "JSON → .env" and paste the content or open the file.',
      'Decide on type conversion, nesting and ${VARIABLE} expansion.',
      'Copy or download the result, and do not commit it if it holds real passwords.',
    ],
    faq: [
      { q: 'Why did part of my password disappear?', a: 'In an unquoted value a space followed by # starts a comment. Put the value in quotes, as in PASS="abc #123".' },
      { q: 'What does "Expand ${VARIABLES}" do?', a: 'It replaces ${NAME} with a value set earlier in the same file. Names that are not in the file become empty, because the page cannot see your system variables. Values in single quotes are left alone, as in a shell.' },
      { q: 'How are nested objects written in .env?', a: 'The names are joined with the separator, so {"db":{"host":"x"}} becomes DB__HOST=x. Lists are written as JSON text in one value.' },
    ],
  },
  // --- SEO files -------------------------------------------------------------
  'meta-tag-generator': {
    about:
      'Fill in title, description, address and share image and get the tags for the head of your page: title, description, canonical, Open Graph and X card. Two previews show roughly how the page looks as a search result and as a shared link. The badges warn when the title is wider than about 600 pixels or the description longer than 160 characters. Write the text for one page only; the same title and description on every page help nobody.',
    steps: [
      'Enter the page title and a description that says what the visitor gets.',
      'Add the canonical URL and a share image of 1200 by 630 pixels.',
      'Check both previews and the badges.',
      'Copy the HTML and place it inside <head> on that page.',
    ],
    faq: [
      { q: 'Why does a search engine show a different description?', a: 'It often picks a sentence from the page that fits the search better. A clear description raises the chance that yours is used, but there is no guarantee.' },
      { q: 'Does the keywords meta tag still help?', a: 'Google ignores it, so you can leave the field empty. Use the words people search for in the title and in the text of the page.' },
      { q: 'I changed the image, but the old one still appears when I share.', a: 'Chat and social apps keep a copy of the preview. Use the refresh function of that platform, or give the image a new file name.' },
    ],
  },
  'robots-txt-generator': {
    about:
      'Writes a robots.txt with the folders crawlers should skip, exceptions, the sitemap address and a list of bots to block. AI crawlers, SEO crawlers and search engines each have a row of chips. Four AI crawlers are already selected at the start, so untick them if you want your pages used there. The tester then tells you whether a path is allowed for a bot and which rule decided it. The file is a request to polite crawlers, not a lock.',
    steps: [
      'Choose "Allow all", "Custom rules" or "Block all" and list the paths, one per line.',
      'Tap the crawlers you want to block and check the ones that are preselected.',
      'Enter your own sitemap address and test two or three real URLs.',
      'Upload the file to the root of the domain, so it opens at /robots.txt.',
    ],
    faq: [
      { q: 'Does Disallow remove a page from search results?', a: 'Not reliably. The address can still be listed if other sites link to it. Allow crawling and put a noindex tag on the page, or protect it with a login.' },
      { q: 'How do I stop AI companies from crawling my site?', a: 'Select their bots in the AI row, and each gets Disallow: /. Crawlers that ignore robots.txt have to be blocked on the server or firewall.' },
      { q: 'Should I block my CSS and JavaScript folders?', a: 'No. Search engines load them to see the page as a visitor does, and blocking them can hurt how your pages are understood.' },
    ],
  },
  'sitemap-generator': {
    about:
      'Paste a list of addresses or paths and get a sitemap.xml that you can upload. Paths such as /about are joined with your base URL, #fragments are cut off, repeats are removed, and links to other domains are left out. Up to 50,000 addresses fit in one file; with more you get a ZIP with several sitemaps and an index. The tool does not visit your site to find pages, so the list has to come from you, for example from your shop or blog export.',
    steps: [
      'Set the base URL to your own domain.',
      'Paste the page addresses or paths, one per line.',
      'Set "Last modified" to "None" if you do not know the real dates, then download the file.',
      'Upload it to your site and add its address to robots.txt or your search console.',
    ],
    faq: [
      { q: 'Can it crawl my website and find the pages?', a: 'No, it only turns your list into a sitemap. Many shop and blog systems can export their page addresses or already make a sitemap of their own.' },
      { q: 'Do priority and changefreq matter?', a: 'Google ignores both, so "None" is fine. An honest last-modified date is more useful.' },
      { q: 'Which pages should I leave out?', a: 'Pages with noindex, redirects, error pages, carts and search result pages. A sitemap should list only the addresses you want people to find.' },
    ],
  },
  'htaccess-redirect-generator': {
    title: 'htaccess Redirect Generator (301, 302)',
    about:
      'Write the old address and the new one on a line, separated by a space, and get working rules for Apache or Nginx. A star moves a whole folder: /blog/2019/* to /articles/* keeps the rest of the path. HTTPS, www, trailing slashes and a 404 page are options in the same file. HTTPS and "Remove www" are switched on at the start, so turn them off if you want only the page redirects. Test with 302 first, because browsers remember a 301.',
    steps: [
      'Choose Apache or Nginx and the redirect type.',
      'Enter one redirect per line: the old path, a space, then the new path or full URL.',
      'Check the HTTPS, www, slash and 404 options, since some are set already.',
      'Put the rules on a test site, open the old addresses, then go live.',
    ],
    faq: [
      { q: 'What is the difference between 301 and 302?', a: '301 says the page has moved for good, and search engines then switch to the new address. 302 is for a short time, such as a sale page or maintenance.' },
      { q: 'Why do I get "too many redirects"?', a: 'Two rules may send the visitor back and forth, or your site sits behind a CDN that talks to the server over plain HTTP. In that case turn off "Force HTTPS" here and set it in the CDN.' },
      { q: 'Where does the file go?', a: 'For Apache, save it as .htaccess in the web root and place it above existing rules. The Nginx lines belong in the site config, followed by nginx -t and a reload.' },
    ],
  },
  'html-table-generator': {
    about:
      'Type into a grid, or paste cells copied from Excel, Google Sheets or a CSV file, and get a clean HTML table with a live preview. Mark the first row or column as a header, add a caption, and choose stripes, borders, colours and spacing. For newsletters pick inline styles, because many email programs ignore a style block. On phones a wide table scrolls sideways inside its own box instead of pushing the page out of shape.',
    steps: [
      'Edit the cells, or open "Import from spreadsheet or CSV" and paste your rows.',
      'Set the headers, caption, style and colours, and watch the preview.',
      'Choose the output: with a style block, with inline styles for email, or plain HTML.',
      'Copy the code into your page.',
    ],
    faq: [
      { q: 'Can I merge cells?', a: 'Not in the grid. Add colspan or rowspan to the copied HTML by hand and delete the cells they cover.' },
      { q: 'Can I put links or bold text in a cell?', a: 'Tags you type are shown as text, not used as code. Make the table first and add the links to the finished HTML.' },
      { q: 'Why should I mark header cells?', a: 'Screen readers read the header together with each cell, so people who cannot see the table know what a number means. It also gives you a separate style for the first row.' },
    ],
  },
  'string-escape': {
    title: 'Escape and Unescape Strings for Code',
    about:
      'Puts any text safely into source code. Quotes, backslashes, tabs and line breaks are written the way the chosen language wants them, for 16 targets such as JavaScript, JSON, Java, C#, Python, Go, SQL, shell and CSV. The same text it\'s becomes \'it\'\'s\' in SQL and \'it\'\\\'\'s\' in Bash. Unescape goes the other way and makes a log line full of \\n and \\" readable. Pick the language first, since the rules really do differ.',
    steps: [
      'Choose "Escape" or "Unescape" and the language or format.',
      'Paste the text. Tick "Wrap in quotes" if you want the complete literal.',
      'Copy the result into your code.',
    ],
    faq: [
      { q: 'Is SQL escaping enough to stop SQL injection?', a: 'Do not rely on it in an application. It doubles single quotes, which is fine for a query you write by hand; in code use prepared statements with parameters.' },
      { q: 'How do I paste a multi-line text into JSON?', a: 'Choose "JSON string". Each line break becomes \\n, because JSON does not allow real line breaks inside a string.' },
      { q: 'Why is my regex or shell output different from the JavaScript one?', a: 'Each has its own special characters. A regex escapes signs like . and *, while the shell option wraps everything in single quotes.' },
    ],
  },

  // --- Titles only: tools that already have their own text ---------------------
  'hash-generator': { title: 'MD5, SHA-256 and SHA-512 Hash Generator' },
  'timestamp-converter': { title: 'Epoch and Unix Timestamp Converter' },
  'cron-helper': { title: 'Crontab Generator and Cron Explainer' },
  'diff-checker': { title: 'Text Compare: Online Diff Checker' },
  'http-client': { title: 'Online API Tester and HTTP Client' },
  'curl-converter': { title: 'Convert cURL to Python, fetch or Axios' },
  'openapi-viewer': { title: 'Swagger and OpenAPI File Viewer' },
  'license-generator': { title: 'MIT and Open Source License Generator' },
  'schema-markup-generator': { title: 'JSON-LD Schema Markup Generator' },
  'og-tag-preview': { title: 'Link Preview Checker for Open Graph Tags' },
  'serp-snippet-preview': { title: 'SERP Snippet Preview Tool' },
  'title-length-checker': { title: 'Meta Title Length Checker in Pixels' },
  'heading-structure-checker': { title: 'H1 Tag and Heading Structure Checker' },
  'alt-text-checker': { title: 'Image Alt Text Checker for HTML' },
  'html-link-extractor': { title: 'Extract Links from HTML' },
  'email-obfuscator': { title: 'Hide Email Address from Spam Bots' },
  'tel-link-generator': { title: 'Click to Call Link Generator (tel:)' },
  'app-manifest-generator': { title: 'PWA Manifest Generator (manifest.json)' },
  'picture-tag-generator': { title: 'Responsive Image srcset Generator' },
  'webhook-signature-tester': { title: 'Webhook HMAC Signature Verifier' },
  'pem-decoder': { title: 'SSL Certificate Decoder (PEM)' },
  'port-number-reference': { title: 'List of Common TCP and UDP Port Numbers' },
  'linux-command-reference': { title: 'Linux Commands Cheat Sheet' },
  'html-tag-reference': { title: 'HTML Tags List with Meanings' },
  'css-units-reference': { title: 'CSS Units: px, rem, em, vw Converter' },
  'ascii-banner': { title: 'Text to ASCII Art Generator' },
  'log-parser': { title: 'Nginx and Apache Access Log Viewer' },
  'diff-patch-viewer': { title: 'Git Diff Viewer for .patch Files' },
} satisfies SeoFile;
