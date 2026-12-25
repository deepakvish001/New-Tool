import type { SeoFile } from '../types';

/** Second batch: developer tools, invitations, letters and printable planners. */
export default {
  'quoted-printable': {
    more: [
      {
        h: 'Quoted-printable codes and what they mean',
        p: [
          'These are the codes you meet most often in the source of a UTF-8 email. A character outside ASCII takes two to four codes in a row, one for each of its bytes.',
        ],
        table: {
          head: ['Code', 'Character'],
          rows: [
            ['=20', 'Space at the end of a line'],
            ['=3D', 'Equals sign'],
            ['=C2=A0', 'Non-breaking space'],
            ['=E2=80=99', 'Curly apostrophe ’'],
            ['=E2=80=9C and =E2=80=9D', 'Curly quotes “ and ”'],
            ['=E2=80=93', 'En dash –'],
            ['=E2=82=B9', 'Rupee sign ₹'],
            ['=C3=A9', 'é'],
            ['=E0=A4=A8', 'Hindi letter न'],
            ['= at the end of a line', 'Soft break: the line continues'],
          ],
        },
      },
    ],
    steps: [
      'Choose Decode to read a raw message, or Encode to prepare your own text.',
      'Paste the text into Input. For an email, take only the body below the blank line, without the headers.',
      'When decoding shows wrong letters, switch Charset from UTF-8 to Windows-1252 / Latin-1.',
      'Take the readable text from Output with Copy, or save it as quoted-printable.txt.',
    ],
    faq: [
      { q: 'What does =3D mean in an email?', a: 'It is an encoded equals sign. In quoted-printable every special byte is written as = followed by two hex digits, and 3D is the code for =.' },
      { q: 'Why does my decoded email show â€™ instead of an apostrophe?', a: 'The bytes are UTF-8 but were read as Windows-1252. Set Charset to UTF-8. The charset is named in the Content-Type header of the message.' },
    ],
  },
  'graphql-formatter': {
    more: [
      {
        h: 'Common GraphQL syntax errors',
        p: [
          'Each of these short documents fails, and the message on the right is what appears under the output box. A missing brace is reported at the end of the document, so look for it further up.',
        ],
        table: {
          head: ['What you wrote', 'Message'],
          rows: [
            ['query { user(id: 1) { name }', 'Expected "}" but found the end of the document (line 1, column 29)'],
            ["user(id: '1')", 'Unexpected character "\'" (strings need double quotes)'],
            ['user(id 1)', 'Expected ":" but found "1"'],
            ['user { }', 'A { } block is empty'],
            ['type A { name String }', 'Expected ":" but found "String"'],
          ],
        },
      },
      {
        h: 'How much minifying saves',
        p: [
          'The built-in sample has 514 characters. Formatted it grows to 648, and minified it shrinks to 436. Comments and line breaks go first. Commas disappear as well, because GraphQL treats a comma as white space. A server reads both versions in exactly the same way.',
        ],
      },
    ],
    steps: [
      'Paste a query, mutation or schema into "GraphQL query or schema".',
      'Leave Mode on Format for reading, or pick Minify for a request body.',
      'Set Indent, and lower "Wrap arguments after" if long argument lists run off your screen.',
      'Fix the line and column named in any error, then copy the output.',
    ],
    faq: [
      { q: 'Does it check my query against a schema?', a: 'It checks the GraphQL syntax only. Whether a field exists depends on the schema of your server, which this tool does not contact.' },
      { q: 'Can I format a query that is inside a JSON request?', a: 'Take out the value of the "query" field first and turn \\n and \\" back into real line breaks and quotes. The formatter reads GraphQL, not JSON.' },
    ],
  },
  'ini-to-json': {
    more: [
      {
        h: 'How INI values become JSON',
        p: [
          'With "Detect numbers and booleans" on, only values that lose nothing are converted. That is why 01234 and the version 1.10 stay text.',
        ],
        table: {
          head: ['INI line', 'JSON result'],
          rows: [
            ['port = 5432', '"port": 5432'],
            ['pin = "5432"', '"pin": "5432"'],
            ['zip = 01234', '"zip": "01234"'],
            ['debug = yes', '"debug": true'],
            ['cache = off', '"cache": false'],
            ['empty =', '"empty": ""'],
            ['verbose', '"verbose": true'],
            ['max: 20', '"max": 20'],
            ['key[] = a, then key[] = b', '"key": ["a", "b"]'],
            ['retry = 3 ; note', '"retry": 3'],
          ],
        },
      },
    ],
    steps: [
      'Paste the INI or .cfg text, or load a file with Open.',
      'Keep Direction on "INI to JSON", or switch it to write an INI file from an object.',
      'Untick "Nest dotted names" if [database.pool] should stay one key with a dot in it.',
      'Save the JSON as config.json with Download.',
    ],
    faq: [
      { q: 'How do I keep a number as text?', a: 'Put quotes around it, for example zip = "01234", or turn off number detection. Numbers with leading zeros always stay text.' },
      { q: 'Can I convert php.ini or my.cnf?', a: 'Yes. Both use sections and key = value lines. A line with only a name, such as skip-networking in my.cnf, becomes true. Lines such as !include are read as plain keys and other files are not loaded.' },
    ],
  },
  'properties-to-json': {
    more: [
      {
        h: 'Escapes in .properties files',
        p: [
          'Java reads a backslash as an escape, so a Windows path written with single backslashes comes out broken: C:\\temp turns into C: followed by a tab and "emp". The converter follows the same rule, which makes such mistakes visible.',
        ],
        table: {
          head: ['In the file', 'Value or key'],
          rows: [
            ['path=C:\\\\temp', 'C:\\temp'],
            ['msg=one\\ntwo', 'Two lines: one, two'],
            ['currency=\\u20B9', '₹'],
            ['key\\ one=1', 'Key with a space: key one'],
            ['a\\:b=2', 'Key with a colon: a:b'],
            ['city:Pune', 'city is Pune'],
            ['name Asha', 'name is Asha'],
            ['! note', 'Comment, left out'],
          ],
        },
      },
    ],
    steps: [
      'Load application.properties with Open or paste its lines.',
      'Untick "Nest dotted names" to keep server.port as one flat key.',
      'Read the JSON on the right and check values that contain backslashes.',
      'For the way back choose "JSON to properties", and tick "Escape non-ASCII as \\uXXXX" for older Java versions.',
    ],
    faq: [
      { q: 'Why do I get an error that a key clashes?', a: 'A file may define both app=1 and app.name=x. JSON cannot store a value and an object under one key, so turn off nesting to keep the flat names.' },
      { q: 'How are JSON lists written in a .properties file?', a: 'With an index in the key: hosts[0]=a and hosts[1]=b. Spring Boot reads that form as a list.' },
      { q: 'Why do Hindi letters break in my .properties file?', a: 'Before Java 9, resource bundles were read as ISO-8859-1. Write the letters as \\u codes with the escape option and they load correctly in every version.' },
    ],
  },
  'yaml-to-toml': {
    more: [
      {
        h: 'YAML values that change in TOML',
        p: [
          'Look over unquoted values before you use the file. YAML guesses their type, and two of these guesses lose information: 1.10 turns into 1.1 and a port written 0808 turns into 808. Put quotes around them in the YAML to keep them.',
        ],
        table: {
          head: ['YAML', 'TOML written here'],
          rows: [
            ['version: 1.10', 'version = 1.1'],
            ['version: "1.10"', 'version = "1.10"'],
            ['port: 0808', 'port = 808'],
            ['country: NO', 'country = "NO"'],
            ['enabled: yes', 'enabled = "yes"'],
            ['enabled: true', 'enabled = true'],
            ['time: 12:30', 'time = "12:30"'],
            ['ports: [80, 443]', 'ports = [ 80, 443 ]'],
            ['day: 2026-01-26', 'day = "2026-01-26"'],
          ],
        },
      },
    ],
    steps: [
      'Paste YAML into Input, or choose "TOML to YAML" for the other direction.',
      'Decide under "Empty (null) values" whether blanks are left out or written as "".',
      'Compare the [table] headers with the nesting of your source.',
      'Download the file as config.toml or config.yaml.',
    ],
  },
  'css-to-js-object': {
    more: [
      {
        h: 'CSS property names in JavaScript',
        p: [
          'React adds px to plain numbers except for unitless properties, so zIndex: 10 stays 10 while width: 100 means 100px. Only -ms- starts with a small letter; the other vendor prefixes start with a capital.',
        ],
        table: {
          head: ['CSS', 'JavaScript'],
          rows: [
            ['z-index: 10', 'zIndex: 10'],
            ['opacity: .5', 'opacity: 0.5'],
            ['font-weight: 700', 'fontWeight: 700'],
            ['width: 100px', "width: '100px'"],
            ['margin: 0 auto', "margin: '0 auto'"],
            ['content: "x"', 'content: \'"x"\''],
            ['-moz-appearance: none', "MozAppearance: 'none'"],
            ['-ms-transform: none', "msTransform: 'none'"],
            ['--accent: #4f46e5', "'--accent': '#4f46e5'"],
          ],
        },
      },
    ],
    steps: [
      'Paste declarations such as color: red, or whole rules, into the CSS box.',
      'Pick single quotes, double quotes or JSON under Output.',
      'Tick "px values as numbers" when the object goes into a React style prop.',
      'Copy the object. Untick "Add const styles =" if you only want the braces.',
    ],
    faq: [
      { q: 'Can I use hover rules with the React style prop?', a: 'No. The style prop only supports plain declarations. Keys such as ".card:hover" are meant for CSS-in-JS libraries that accept nested selectors.' },
      { q: 'Does !important work in a React style object?', a: 'No. React ignores a style value that contains !important. The converter keeps the word so you can see it, but the rule belongs in a stylesheet or a CSS-in-JS library.' },
    ],
  },
  'css-to-tailwind': {
    title: 'CSS to Tailwind Converter: v3 and v4 Classes',
    more: [
      {
        h: 'Pixels to Tailwind spacing classes',
        p: [
          'One step of the scale is 4px (0.25rem) at the normal root size, so divide the pixels by four. The same number works for padding, margin, gap, width and height.',
        ],
        table: {
          head: ['Pixels', 'Padding class', 'Text size', 'Class'],
          rows: [
            ['4px', 'p-1', '12px', 'text-xs'],
            ['8px', 'p-2', '14px', 'text-sm'],
            ['12px', 'p-3', '16px', 'text-base'],
            ['16px', 'p-4', '18px', 'text-lg'],
            ['20px', 'p-5', '20px', 'text-xl'],
            ['24px', 'p-6', '24px', 'text-2xl'],
            ['32px', 'p-8', '30px', 'text-3xl'],
            ['48px', 'p-12', '36px', 'text-4xl'],
            ['64px', 'p-16', '48px', 'text-5xl'],
          ],
        },
      },
      {
        h: 'Names that moved between v3 and v4',
        p: [
          'Pick the right version first, because some words now mean another size. A 4px corner is rounded in v3 and rounded-sm in v4. A 2px corner is rounded-sm in v3 and rounded-xs in v4. The smallest standard shadow is shadow-sm in v3 and shadow-xs in v4.',
        ],
      },
    ],
    steps: [
      'Paste one or more CSS rules, media queries included.',
      'Set "Tailwind version" to v4 or v3 to match your project.',
      'Untick the [arbitrary] option if you want only classes from the standard scale.',
      'Copy the class list, or tick "Output as @apply rules" to keep your selectors.',
    ],
    faq: [
      { q: 'Will the result look identical?', a: 'Usually close, but check it. The most common difference: named text sizes such as text-sm also set a line height. Add a leading- class if you need the old one. Font families become font-sans, font-serif or font-mono, and the v4 palette differs very slightly from the v3 hex colours.' },
      { q: 'Which screen widths become sm:, md: and lg:?', a: 'A min-width of 640px becomes sm:, 768px md:, 1024px lg:, 1280px xl: and 1536px 2xl:. The same widths written in rem are recognised too.' },
    ],
  },
  'html-to-jsx': {
    more: [
      {
        h: 'HTML attributes and their JSX names',
        p: [
          'These are the changes React asks for most often. Attributes that start with data- or aria- keep their hyphens.',
        ],
        table: {
          head: ['HTML', 'JSX'],
          rows: [
            ['class="card"', 'className="card"'],
            ['for="email"', 'htmlFor="email"'],
            ['tabindex="1"', 'tabIndex={1}'],
            ['maxlength="80"', 'maxLength={80}'],
            ['colspan="2"', 'colSpan={2}'],
            ['autoplay', 'autoPlay'],
            ['stroke-width="2"', 'strokeWidth="2"'],
            ['onclick="save()"', 'onClick={(event) => { save() }}'],
            ['style="margin-top:0"', 'style={{ marginTop: 0 }}'],
            ['<br>', '<br />'],
          ],
        },
      },
      {
        h: 'What still needs your hand',
        p: [
          'An option with selected keeps that word, while React wants defaultValue on the select itself. A handler such as submitForm() is copied as it stands, so import or define that function. Links stay a tags: swap them for the Link of your router where the page should not reload.',
        ],
      },
    ],
    steps: [
      'Paste a fragment or a full page into the HTML box. From a full page only the body is used.',
      'Name the component, or untick "Wrap in a component" to get bare markup.',
      'Decide with "Keep comments" whether HTML comments turn into {/* */}.',
      'Copy the JSX into a .jsx or .tsx file of your project.',
    ],
    faq: [
      { q: 'What happens to value and checked on inputs?', a: 'They become defaultValue and defaultChecked, so the fields stay editable. Change them back when you add state and an onChange handler.' },
      { q: 'Why is there an empty tag <> around my code?', a: 'A component can return only one element. When your HTML has several at the top level, they are wrapped in a fragment, which adds nothing to the page.' },
    ],
  },
  'svg-path-viewer': {
    more: [
      {
        h: 'SVG path commands',
        p: [
          'Capital letters use positions on the canvas, small letters count from the current point. So M10 10 H90 V90 H10 Z and m10 10 h80 v80 h-80 z draw the same 80 by 80 square with a length of 320.',
        ],
        table: {
          head: ['Letter', 'Draws', 'Numbers'],
          rows: [
            ['M', 'Move without drawing', 'x y'],
            ['L', 'Straight line', 'x y'],
            ['H and V', 'Horizontal or vertical line', 'x, or y'],
            ['C', 'Cubic curve with two handles', 'x1 y1 x2 y2 x y'],
            ['S', 'Cubic curve that mirrors the last handle', 'x2 y2 x y'],
            ['Q', 'Quadratic curve with one handle', 'x1 y1 x y'],
            ['T', 'Quadratic curve that mirrors the last handle', 'x y'],
            ['A', 'Part of an ellipse', 'rx ry rotation large-arc sweep x y'],
            ['Z', 'Line back to the start', 'none'],
          ],
        },
      },
    ],
    steps: [
      'Paste the d value into "Path data", or load a file with "Open SVG".',
      'Follow the dots and thin handle lines in the Preview; tick Fill to see the closed shape.',
      'Read each row under Commands to find the segment that goes wrong.',
      'Choose Absolute or Relative and the number of Decimals, then copy the converted path.',
    ],
    faq: [
      { q: 'Are transforms in the SVG applied?', a: 'No. Only the path data is read, so transform attributes on the path or its groups are ignored. Several paths in one file are drawn together.' },
      { q: 'What is the path length good for?', a: 'Use it for a line that draws itself. Set stroke-dasharray to the length and animate stroke-dashoffset from the length to 0.' },
    ],
  },
  'svg-to-data-uri': {
    more: [
      {
        h: 'Characters that must be escaped in an SVG data URI',
        p: [
          'A # is the one people forget. It starts a fragment in every URL, so a colour like #111827 cuts the image off unless it is written as %23111827.',
        ],
        table: {
          head: ['Character', 'Compact form'],
          rows: [
            ['#', '%23'],
            ['<', '%3C'],
            ['>', '%3E'],
            ['%', '%25'],
            ['{ and }', '%7B and %7D'],
            ['"', 'single quote, so the URL can sit in double quotes'],
          ],
        },
      },
      {
        h: 'Compact, percent or Base64: sizes compared',
        p: [
          'The heart icon of the sample is 300 bytes as a file. As a data URI it takes 329 characters in the Compact encoding, 422 in Base64 and 465 with full percent encoding. Because Base64 turns every 3 bytes into 4 characters, it only pays for images that are already binary, such as PNG.',
        ],
      },
    ],
    steps: [
      'Paste the SVG code or load an icon with Open.',
      'Keep Encoding on Compact unless a strict tool rejects it.',
      'Choose where the image goes under Output: CSS background, CSS mask, img tag or the bare URI.',
      'Check the preview below the result, then copy the line into your stylesheet.',
    ],
    faq: [
      { q: 'Why does currentColor not work in my background?', a: 'An SVG used as a background image is a separate document and cannot see the colour of your page. Use the CSS mask output with a background-color instead.' },
      { q: 'When should I not embed an SVG?', a: 'When the drawing is several kilobytes or appears in many places. An embedded image is repeated in the CSS and cannot be cached on its own, so a normal file is better there.' },
    ],
  },
  'svg-to-jsx': {
    title: 'SVG to JSX: React Icon Component',
    more: [
      {
        h: 'SVG before and after the conversion',
        p: [
          'The path data stays the same, only names and the outer element change. Shown here with "Remove width and height" and "Replace colours with currentColor" ticked.',
        ],
        table: {
          head: ['In the SVG file', 'In the component'],
          rows: [
            ['width="24" height="24"', 'removed'],
            ['stroke="#111827"', 'stroke="currentColor"'],
            ['stroke-width="2"', 'strokeWidth="2"'],
            ['stroke-linecap="round"', 'strokeLinecap="round"'],
            ['xlink:href="#a"', 'xlinkHref="#a"'],
            ['fill="none"', 'fill="none", kept on purpose'],
            ['end of the svg tag', '{...props}'],
          ],
        },
      },
      {
        h: 'Using the finished icon',
        p: [
          'Import the file and write <HeartIcon width={20} color="crimson" />. With currentColor in place, the stroke takes the colour you give or the text colour around it. Add aria-label and role="img" when the icon stands alone in a button, and tick the decorative option when there is text beside it.',
        ],
      },
    ],
    steps: [
      'Paste the code of your icon or open the .svg file.',
      'Pick TypeScript or JavaScript and type a Component name.',
      'Tick currentColor replacement for one-colour icons, and leave it off for logos.',
      'Download the .tsx or .jsx file into your icons folder.',
    ],
    faq: [
      { q: 'How do I resize the icon?', a: 'Pass width and height or a className to the component, since props are applied last. The SVG needs a viewBox to scale, and one is added from the width and height when it is missing.' },
      { q: 'Why do two icons on my page show the wrong gradient?', a: 'Gradients and masks are found by their id, and two inline SVGs with the same id clash. Give each id a unique name before you convert the second file.' },
    ],
  },
  'objectid-generator': {
    more: [
      {
        h: 'First ObjectId of each year',
        p: [
          'The first eight hex digits are the Unix time in seconds. For a range query fill the other sixteen with zeros: _id greater than or equal to the 2026 value and less than the 2027 value finds everything inserted in 2026 (UTC).',
        ],
        table: {
          head: ['1 January, 00:00 UTC', 'ObjectId'],
          rows: [
            ['2020', '5e0be1000000000000000000'],
            ['2022', '61cf99800000000000000000'],
            ['2024', '659200800000000000000000'],
            ['2025', '677485800000000000000000'],
            ['2026', '6955b9000000000000000000'],
            ['2027', '6b36ec800000000000000000'],
          ],
        },
      },
      {
        h: 'What the 24 digits hold',
        p: [
          'In 6955b900 89395dc733 c88a12 the first part is the time, the second is a random value that stays the same for one process, and the third is a counter that goes up by one per ID. Two IDs from one server in the same second therefore differ only in the last digits.',
        ],
      },
    ],
    steps: [
      'Stay on Generate for new IDs, or choose "Decode ObjectIds" and paste your own.',
      'Set "How many", and a Timestamp if the IDs should look older or newer.',
      'Pick the Format: plain hex, ObjectId("…") for the shell, or Extended JSON for import files.',
      'Copy the list, or press Regenerate for another batch.',
    ],
    faq: [
      { q: 'How do I query documents by date using _id?', a: 'Choose a timestamp, turn on "Zero the random part" and use the result with $gte or $lt on _id. The query then uses the built-in _id index.' },
      { q: 'Can an ObjectId be guessed?', a: 'Partly. Time and counter are predictable, so do not use the ID as the only protection for a private page. Check permissions on the server.' },
    ],
  },
  'snowflake-id-decoder': {
    more: [
      {
        h: 'Snowflake epochs by platform',
        p: [
          'The time is not counted from 1970 but from a start date of the platform. To decode by hand, shift the ID right by the number of low bits and add that start date.',
        ],
        table: {
          head: ['Platform', 'Counts from (UTC)', 'Low bits'],
          rows: [
            ['Discord', '2015-01-01 00:00:00.000', '22'],
            ['X (Twitter)', '2010-11-04 01:42:54.657', '22'],
            ['Instagram', '2011-08-24 21:07:01.721', '23'],
            ['Mastodon', '1970-01-01 00:00:00.000', '16'],
            ['Sonyflake', '2014-09-01, in steps of 10 ms', '24'],
          ],
        },
      },
      {
        h: 'Discord IDs by year',
        p: [
          'Handy for judging the age of an account at a glance: IDs from 1 January 2020 start at 661720242585600000, from 2022 at 926625772339200000, from 2024 at 1191168914227200000 and from 2026 at 1456074443980800000. The first IDs with 19 digits appeared in July 2022.',
        ],
      },
    ],
    steps: [
      'Choose the Platform the ID comes from. The wrong one gives a wrong date without any warning.',
      'Paste the number into "Snowflake ID".',
      'Read "Created (UTC)" and "Your time", which uses the time zone of your device.',
      'Switch to "Date to ID" to get the smallest ID for a moment.',
    ],
    faq: [
      { q: 'Can I find out when a Discord account was created?', a: 'Yes. Turn on Developer Mode in Discord, right-click the user, copy the user ID and paste it here. The date in the ID is the creation date of the account.' },
      { q: 'Why does my ID change when I paste it into Excel or JavaScript?', a: 'These numbers have up to 19 digits, and both keep only about 15 to 16 exactly. Store and send the ID as text.' },
    ],
  },
  'ulid-generator': {
    more: [
      {
        h: 'ULID, UUID v4 and UUID v7 compared',
        p: [
          'All three hold 128 bits, so one database column fits them all. "Output as UUID" shows a ULID in the hyphenated form.',
        ],
        table: {
          head: ['', 'ULID', 'UUID v4', 'UUID v7'],
          rows: [
            ['Length as text', '26', '36', '36'],
            ['Time inside', '48 bits, in ms', 'none', '48 bits, in ms'],
            ['Random bits', '80', '122', '74'],
            ['Sorts by creation', 'yes', 'no', 'yes'],
            ['Alphabet', '0-9, A-Z without I, L, O, U', 'hex', 'hex'],
          ],
        },
      },
      {
        h: 'Reading a ULID',
        p: [
          'The first 10 characters are the time and the last 16 are random. The letters I, L, O and U are never used, because the first three look like 1 and 0. A valid ULID starts with a digit from 0 to 7, since 48 bits of time fill only part of the first character.',
        ],
      },
    ],
    steps: [
      'Enter how many IDs you need, 5,000 at most.',
      'Keep Monotonic ticked when the batch must stay in order.',
      'Tick Lowercase or "Output as UUID" to match your database.',
      'Use the "Decode ULIDs" mode to see the date inside IDs you already have.',
    ],
    faq: [
      { q: 'What does monotonic mean here?', a: 'IDs made in the same millisecond have the same time part. Monotonic mode adds one to the random part for each new ID, so the batch still sorts in the order it was created.' },
      { q: 'Does a ULID reveal when a record was created?', a: 'Yes. Anyone can decode the first ten characters. Use UUID v4 for public IDs if the time should stay private.' },
    ],
  },
  'uuid-decoder': {
    more: [
      {
        h: 'UUID versions and how to spot them',
        p: [
          'The version is the first digit of the third group. In 0190b6b4-7b1c-7c3e-9d2a-5f1e8c7a4b30 that digit is 7, so the ID holds a time: 15 July 2024, 14:03:19 UTC. The first digit of the fourth group is 8, 9, a or b in every standard UUID.',
        ],
        table: {
          head: ['Version', 'Made from'],
          rows: [
            ['1', 'Time and network address'],
            ['2', 'DCE security, hardly used'],
            ['3', 'MD5 hash of a name'],
            ['4', 'Random numbers'],
            ['5', 'SHA-1 hash of a name'],
            ['6', 'Version 1 with sortable time'],
            ['7', 'Unix time and random numbers'],
            ['8', 'Own layout of an application'],
          ],
        },
      },
    ],
    steps: [
      'Paste an ID into "UUID or GUID". Braces and missing hyphens are accepted.',
      'Look at Version and Variant first, they tell you what else can be read.',
      'For versions with a time, find the date under "Created (UTC)" and the Age below it.',
      'Copy the Integer, Hex, Base64 or URN form your other program expects.',
    ],
    faq: [
      { q: 'Why does my UUID show no date?', a: 'Only versions 1, 6 and 7 store a time. Version 4 is random, and versions 3 and 5 are hashes of a name, so there is no date to recover.' },
      { q: 'Is a GUID the same as a UUID?', a: 'Yes, GUID is the Microsoft name. When .NET writes a GUID as bytes it reverses the order in the first three groups, which is why the same ID can look different in a binary column.' },
      { q: 'What is 00000000-0000-0000-0000-000000000000?', a: 'The nil UUID. Programs use it for "no value", and seeing it often means that an ID was never set.' },
    ],
  },
  'uuid-v5-generator': {
    more: [
      {
        h: 'Standard namespaces and test values',
        p: [
          'The four namespaces are fixed in the UUID standard and differ in one digit only. If your own code gives another result for these names, check that it hashes the 16 bytes of the namespace and not its text.',
        ],
        table: {
          head: ['Namespace', 'UUID', 'Name', 'Version 5 result'],
          rows: [
            ['DNS', '6ba7b810-9dad-11d1-80b4-00c04fd430c8', 'example.com', 'cfbff0d1-9375-5685-968c-48ce8b15ae17'],
            ['DNS', '6ba7b810-9dad-11d1-80b4-00c04fd430c8', 'www.example.com', '2ed6657d-e927-568b-95e1-2665a8aea6a2'],
            ['URL', '6ba7b811-9dad-11d1-80b4-00c04fd430c8', 'https://example.com/', 'dd2c1780-811a-5296-81c5-178a0ef488bc'],
            ['URL', '6ba7b811-9dad-11d1-80b4-00c04fd430c8', 'https://example.com', '4fd35a71-71ef-5a55-a9d9-aa75c889a6d0'],
          ],
        },
      },
      {
        h: 'Small differences give a new ID',
        p: [
          'The two URL rows differ by a single slash and share nothing. Capital letters and spaces at the end count as well. Decide on one spelling, for example lowercase without a final slash, and clean every name before you turn it into an ID.',
        ],
      },
    ],
    steps: [
      'Pick v5, or v3 if an older system already uses MD5 IDs.',
      'Choose the Namespace that fits: DNS for host names, URL for addresses, or your own UUID.',
      'Write one name per line. A space at the end of a line changes the result.',
      'Tick "Show the name next to each UUID" when you need a lookup list.',
    ],
    faq: [
      { q: 'Should I use v5 or v3?', a: 'Use v5 for new work. Version 3 uses MD5 and mainly exists for compatibility with older systems. Neither should be used to hide secret names, because common names can be guessed.' },
      { q: 'Where do I get my own namespace UUID?', a: 'Generate one random v4 UUID, choose "Custom UUID" and keep that value in your code. Every project with the same namespace and names then arrives at the same IDs.' },
    ],
  },
  'json-to-csharp': {
    title: 'JSON to C# Class Converter',
    more: [
      {
        h: 'JSON types in C#',
        p: [
          'Property names follow C# style and the original key goes into an attribute. A key that starts with a digit gets an N, so "2fa" becomes N2fa.',
        ],
        table: {
          head: ['JSON value', 'C# type'],
          rows: [
            ['5', 'int'],
            ['3000000000', 'long'],
            ['19.99', 'double, or decimal if ticked'],
            ['true', 'bool'],
            ['"text"', 'string'],
            ['"2026-01-26"', 'DateOnly'],
            ['"2026-01-26T10:00:00Z"', 'DateTimeOffset'],
            ['[1, 2]', 'List<int>'],
            ['null', 'object?'],
            ['missing in some items', 'nullable, such as string?'],
          ],
        },
      },
      {
        h: 'Reading the file with the new class',
        p: [
          'For System.Text.Json write var order = JsonSerializer.Deserialize<Order>(json); and for Newtonsoft.Json use JsonConvert.DeserializeObject<Order>(json);. If the JSON begins with a square bracket, ask for List<Order> in both. Keys that the class does not know are skipped by either library. Choose decimal for prices, because double cannot hold 19.99 exactly.',
        ],
      },
    ],
    steps: [
      'Paste a complete response into the JSON box, best with several list items.',
      'Set "Root name" and choose Classes, Records or Positional records.',
      'Match "JSON library" to the package in your project.',
      'Add a Namespace such as MyApp.Models, then download the .cs file.',
    ],
    faq: [
      { q: 'Which date type is used?', a: 'ISO timestamps become DateTimeOffset, which keeps the time zone. Plain dates become DateOnly, which needs .NET 6 or newer.' },
      { q: 'Can Visual Studio do this without a tool?', a: 'Yes, on Windows: copy the JSON, then Edit, Paste Special, "Paste JSON As Classes". Its classes keep the JSON names; here you get PascalCase names, attributes, records and nullable types.' },
    ],
  },
  'json-to-dart': {
    title: 'JSON to Dart Model Class Converter',
    more: [
      {
        h: 'Loading the model in Flutter',
        p: [
          'With the helper ticked, a call through the http package needs one line: final order = orderFromJson(response.body);. When the JSON is a list, the helper is called orderListFromJson and returns List<Order>. Reserved words are renamed, so a key "class" becomes the field classValue and still reads and writes "class".',
        ],
      },
      {
        h: 'Fixing "type \'Null\' is not a subtype of type \'String\'"',
        p: [
          'This crash means that the server sent null where the sample had text. The class marked the field as required because every sample had a value. Add one more item to your sample list in which the key is null or missing and convert again. The field becomes String? and the constructor no longer asks for it. The same trick turns int into double: put 5 and 5.5 in two items.',
        ],
      },
    ],
    steps: [
      'Paste the JSON that your API returns.',
      'Type the class name in "Root name", for example Order.',
      'Tick copyWith if you update state objects, and keep "DateTime for ISO dates" for real dates.',
      'Download the .dart file into your lib folder.',
    ],
    faq: [
      { q: 'Why are numbers read with "as num"?', a: 'JSON does not separate 5 from 5.0. Reading a decimal field as num and calling toDouble() avoids a crash when the server sends a whole number.' },
      { q: 'Do I need json_serializable or build_runner?', a: 'No. fromJson and toJson are written out in full. Those packages pay off when you have many models that change often, because they rewrite the code for you.' },
    ],
  },
  'json-to-graphql': {
    more: [
      {
        h: 'From JSON fields to GraphQL types',
        p: [
          'An exclamation mark means that the value is never null. It is set when every object of the sample has the field.',
        ],
        table: {
          head: ['JSON', 'Schema line'],
          rows: [
            ['"id": 7', 'id: ID!'],
            ['"count": 5', 'count: Int!'],
            ['"price": 19.99', 'price: Float!'],
            ['"paid": true', 'paid: Boolean!'],
            ['"created_at": "2026-01-26T10:00:00Z"', 'created_at: DateTime!'],
            ['"tags": ["web"]', 'tags: [String!]!'],
            ['"coupon": null', 'coupon: JSON'],
            ['"first-name": "A"', 'first_name: String!'],
          ],
        },
      },
      {
        h: 'Before you publish the schema',
        p: [
          'DateTime, Date and JSON are not part of GraphQL. Your server needs code for them, for example from the graphql-scalars package. Loosen the ! on fields that may be empty one day: removing it later is a breaking change for clients, adding it is not.',
        ],
      },
    ],
    steps: [
      'Put one REST response, or a list of several, into the JSON box.',
      'Choose object types for reading, input types for mutations, or Both.',
      'Untick "Add Query type" if your schema already has one.',
      'Copy the result into schema.graphql and rename fields that read badly.',
    ],
    faq: [
      { q: 'Why did a whole number become Float?', a: 'GraphQL Int is limited to 32 bits. Numbers above 2,147,483,647 do not fit, so Float is used. You may prefer String or a BigInt scalar.' },
      { q: 'What is the difference between type and input?', a: 'A type describes what the server returns. An input describes an argument that a client sends, for example in a mutation. GraphQL does not let you use a type as an argument, so both are needed.' },
    ],
  },
  'json-to-java': {
    title: 'JSON to Java Class (POJO) Converter',
    more: [
      {
        h: 'Record, class or Lombok',
        table: {
          head: ['Style', 'What you get', 'Good to know'],
          rows: [
            ['Records (Java 16+)', 'One line per field, read-only', 'Read with order.id(), not getId()'],
            ['Classes with getters and setters', 'Private fields plus methods', 'Works with every Java version and with JPA'],
            ['Lombok @Data', 'Short class, methods added at compile time', 'Needs the Lombok dependency and IDE plugin'],
          ],
        },
      },
      {
        h: 'Dates and unknown fields in Jackson',
        p: [
          'With Jackson 2, OffsetDateTime and LocalDate need the jackson-datatype-jsr310 module: call mapper.registerModule(new JavaTimeModule()) or untick "java.time dates" to get String. Jackson 2 also stops with UnrecognizedPropertyException when the API adds a field. Set FAIL_ON_UNKNOWN_PROPERTIES to false if you do not control the server. Gson skips unknown fields without a setting. A JSON key such as "class" is a Java keyword, so the field is called class_ and keeps its name in the annotation.',
        ],
      },
    ],
    steps: [
      'Paste a JSON object or a list of objects.',
      'Choose Records, plain classes or Lombok under Style.',
      'Set "JSON names" to Jackson or Gson, whichever your project uses.',
      'Enter the Package and download the .java file. Extra types sit below the first one.',
    ],
    faq: [
      { q: 'Why are some numbers Integer instead of int?', a: 'A field that is null or missing in part of the sample can be null in Java too. A primitive int cannot hold null, so the boxed type is used.' },
      { q: 'Can I put all generated types in one file?', a: 'Yes. Java allows one public type per file, so only the first is public. Move the others to files of their own if code in another package needs them.' },
    ],
  },
  'json-to-kotlin': {
    title: 'JSON to Kotlin Data Class Converter',
    more: [
      {
        h: 'Which Kotlin JSON library writes what',
        p: [
          'The annotation appears only where the Kotlin name differs from the key, for example orderNumber for order_number.',
        ],
        table: {
          head: ['Library', 'Annotation', 'Unknown JSON keys'],
          rows: [
            ['kotlinx.serialization', '@SerialName', 'Error, unless ignoreUnknownKeys = true'],
            ['Moshi', '@Json(name = …)', 'Skipped'],
            ['Gson', '@SerializedName', 'Skipped'],
            ['Jackson 2', '@JsonProperty', 'Error, unless switched off'],
          ],
        },
      },
      {
        h: 'Null safety is not equal everywhere',
        p: [
          'Gson does not know about Kotlin types. It can put null into a String that is declared without a question mark, and your app fails later when it uses the value. kotlinx.serialization and Moshi with generated adapters stop right at the parsing step and name the missing field, which is easier to track down.',
        ],
      },
    ],
    steps: [
      'Paste the JSON and set the name of the outer class in "Root name".',
      'Pick the library in your build file under Serialization.',
      'Leave "Default null for optional fields" on so that missing keys do not fail.',
      'Add the Package line, then save the .kt file.',
    ],
    faq: [
      { q: 'Do I need a Gradle plugin?', a: 'kotlinx.serialization needs the Kotlin serialization plugin, and Moshi with generated adapters needs KSP. Gson and Jackson only need the library.' },
      { q: 'Why are dates String and not Instant?', a: 'Each library handles dates in its own way, and several need an adapter. The text is safe everywhere; convert it with Instant.parse(order.createdAt) where you need a date.' },
    ],
  },
  'json-to-mongoose': {
    more: [
      {
        h: 'Sample document and the schema line it gives',
        table: {
          head: ['In the document', 'In the schema'],
          rows: [
            ['"name": "Asha"', 'name: { type: String, required: true }'],
            ['"total": 149.5', 'total: { type: Number, required: true }'],
            ['"tags": ["web"]', 'tags: [String]'],
            ['"address": { … }', 'address: { type: addressSchema, required: true }'],
            ['"coupon": null', 'coupon: Schema.Types.Mixed'],
          ],
        },
      },
      {
        h: 'What to add by hand',
        p: [
          'A sample cannot show rules, so think about these: unique: true on an email, enum for a status with fixed words, min: 0 on a quantity, trim: true on names, and ref plus Schema.Types.ObjectId for an ID that points to another collection. Tick timestamps to let Mongoose fill createdAt and updatedAt; the two fields are then left out of the schema. Changes inside a Mixed field are only saved after doc.markModified().',
        ],
      },
    ],
    steps: [
      'Paste one typical document from your collection or API.',
      'Name the model in "Root name"; Mongoose makes the plural collection name itself.',
      'Choose ES module, CommonJS or TypeScript.',
      'Untick "No _id on nested objects" if you update list items by their own ID.',
    ],
    faq: [
      { q: 'Are arrays marked as required?', a: 'No. Mongoose gives every array field an empty array by default, so required has little effect on them.' },
      { q: 'Should an address be a nested schema or its own collection?', a: 'Nest it when it is only read together with its parent. Use a separate collection with a reference when many documents share it or the list grows without limit: one MongoDB document can hold at most 16 MB.' },
    ],
  },
  'json-to-php': {
    title: 'JSON to PHP Class Converter',
    more: [
      {
        h: 'JSON values and their PHP types',
        table: {
          head: ['JSON', 'Constructor property'],
          rows: [
            ['5', 'int'],
            ['19.99', 'float, cast in fromArray'],
            ['true', 'bool'],
            ['"text"', 'string'],
            ['"2026-01-26T10:00:00Z"', 'string, or \\DateTimeImmutable if ticked'],
            ['{ … }', 'own final class'],
            ['[1, 2]', 'array, with @param list<int>'],
            ['null', 'mixed, null by default'],
            ['missing in some items', '?string and = null'],
          ],
        },
      },
      {
        h: 'Two errors you may meet',
        p: [
          '"Cannot modify readonly property" appears when code assigns to a finished object. Create a new one, or untick the readonly option. A TypeError in the constructor means that the API sent another type than the sample had, often a number in quotes. The file starts with declare(strict_types=1), so PHP does not convert "5" to 5 for you.',
        ],
      },
    ],
    steps: [
      'Paste the JSON, with a second list item if some keys are optional.',
      'Set "Root name" and, for Composer projects, a Namespace such as App\\Data.',
      'Keep "readonly properties" for PHP 8.1 and newer, or untick it for 8.0.',
      'Copy the classes and move each into its own file for PSR-4 autoloading.',
    ],
    faq: [
      { q: 'How do I use the class?', a: 'Decode the JSON to an array with json_decode($json, true) and pass it to Order::fromArray(). Constructor promotion needs PHP 8.0, and readonly needs PHP 8.1.' },
      { q: 'Does the class work with Laravel?', a: 'Yes, it is plain PHP. For example Order::fromArray($response->json()) turns an answer of the HTTP client into an object. It is not an Eloquent model and does not touch the database.' },
    ],
  },
  'json-to-swift': {
    title: 'JSON to Swift Codable Struct Converter',
    more: [
      {
        h: 'Decoding errors and what to change',
        p: [
          'Print the error itself, not localizedDescription, to see the path of the field.',
        ],
        table: {
          head: ['DecodingError', 'Meaning', 'Fix'],
          rows: [
            ['keyNotFound', 'A key is missing in this answer', 'Make the property optional'],
            ['valueNotFound', 'The server sent null', 'Make the property optional'],
            ['typeMismatch', 'For example "5" in place of 5', 'Change the type to String'],
            ['dataCorrupted', 'Not valid JSON, or a date in another format', 'Check the text and the date strategy'],
          ],
        },
      },
      {
        h: 'Getting optionals right the first time',
        p: [
          'Paste an array with several real items. A key that one item lacks becomes optional, here giftNote: String?. Whole numbers turn into Int, a mix of 5 and 5.5 into Double. Plain dates such as 2026-01-26 stay String even with the Date option, because the iso8601 strategy expects a time as well.',
        ],
      },
    ],
    steps: [
      'Paste the API answer into the JSON box.',
      'Pick struct for plain values or class for shared objects.',
      'Tick public only when the model lives in a framework or package of its own.',
      'Copy the code; the last two comment lines show the JSONDecoder call.',
    ],
    faq: [
      { q: 'How do I decode the dates?', a: 'Turn on the Date option and set decoder.dateDecodingStrategy = .iso8601. That strategy does not accept fractions of a second, so keep String if your API sends them.' },
      { q: 'Can I use convertFromSnakeCase and drop the CodingKeys?', a: 'Yes, if every key is simple snake_case. Set decoder.keyDecodingStrategy = .convertFromSnakeCase and delete the CodingKeys, since the two do not work together.' },
    ],
  },
  'protobuf-from-json': {
    more: [
      {
        h: 'Protobuf field numbers',
        p: [
          'Numbers are given in the order of your JSON keys. Before the first release, move the fields that are sent most often to the small numbers.',
        ],
        table: {
          head: ['Range', 'Meaning'],
          rows: [
            ['1 to 15', 'Tag takes 1 byte'],
            ['16 to 2,047', 'Tag takes 2 bytes'],
            ['19,000 to 19,999', 'Reserved by protobuf, skipped here'],
            ['536,870,911', 'Largest number allowed'],
          ],
        },
      },
      {
        h: 'Choosing the number type',
        p: [
          'The sample 5 becomes int32 and 3000000000 becomes int64. int32 is compact for small positive values, but every negative one takes 10 bytes; use sint32 where values below zero are common. In the JSON form of protobuf an int64 is written as a string, because JavaScript cannot hold all of its digits. Write money as an integer in paise, not as a double.',
        ],
      },
    ],
    steps: [
      'Paste sample JSON with every field you plan to send.',
      'Fill in "Root name" and a versioned Package such as shop.v1.',
      'Tick "int64 for all integers" if IDs may pass 2,147,483,647.',
      'Save the .proto file and run protoc or buf on it.',
    ],
    faq: [
      { q: 'Can I reorder the fields later?', a: 'You can move lines around, but never change a field number once data has been stored or sent. The number identifies the field, not its position.' },
      { q: 'Why does my zero or empty text disappear in the message?', a: 'proto3 does not send default values, so 0, false and "" look the same as "not set". Fields marked optional keep the difference, which is why nullable JSON fields get that word.' },
    ],
  },
  'changelog-generator': {
    more: [
      {
        h: 'Which commit goes under which heading',
        p: [
          'The word before the colon decides. A scope in brackets is printed in bold in front of the text.',
        ],
        table: {
          head: ['Commit starts with', 'Keep a Changelog', 'Conventional'],
          rows: [
            ['feat:', 'Added', 'Features'],
            ['fix:', 'Fixed', 'Bug Fixes'],
            ['perf:', 'Changed', 'Performance'],
            ['refactor:', 'Changed', 'Refactoring'],
            ['revert:', 'Removed', 'Reverts'],
            ['deprecate:', 'Deprecated', 'Deprecations'],
            ['fix(security):', 'Security', 'Security'],
            ['feat!:', 'Breaking', 'Breaking Changes'],
            ['docs: chore: test: ci:', 'left out by default', 'left out by default'],
          ],
        },
      },
      {
        h: 'Getting the right commits',
        p: [
          'Take only what is new since the last tag: git log v1.1.0..HEAD --oneline. With the repository and the previous version filled in, #139 becomes a link to the issue and the version number links to a comparison of both tags on GitHub. The tags must be named v1.1.0 and v1.2.0 for that link to work.',
        ],
      },
    ],
    steps: [
      'Paste the lines of your git log into "Commit messages".',
      'Enter Version and Date, and the GitHub repository as owner/name for links.',
      'Choose the "Keep a Changelog" or the Conventional style.',
      'Reword lines that users would not understand, then put the text at the top of CHANGELOG.md.',
    ],
    faq: [
      { q: 'Do my commits have to follow a format?', a: 'Commits such as "feat: add search" are sorted automatically. Anything else goes under Other, where you can move it by hand.' },
      { q: 'Where should the changelog file live?', a: 'In the root folder of the repository as CHANGELOG.md, with the newest version first. Untick "Add file header" when you add a new version to a file that already has one.' },
    ],
  },
  'license-generator': {
    more: [
      {
        h: 'Permissive licenses compared',
        table: {
          head: ['License', 'Keep the notice', 'Extra condition'],
          rows: [
            ['MIT', 'yes', 'none'],
            ['ISC', 'yes', 'none, shorter wording than MIT'],
            ['BSD 2-Clause', 'yes, also with binaries', 'none'],
            ['BSD 3-Clause', 'yes, also with binaries', 'No use of your name to advertise'],
            ['0BSD', 'no', 'none'],
            ['Unlicense', 'no', 'Gives up copyright'],
          ],
        },
      },
      {
        h: 'When none of these fits',
        p: [
          'Choose GPL-3.0 if people who distribute a changed version must publish their source too. Choose Apache-2.0 if you want a written patent grant. Both texts are long and must be copied word for word, so take them from gnu.org and apache.org. For photos, text or music use a Creative Commons license, because software licenses speak about source code.',
        ],
      },
    ],
    steps: [
      'Select a License and read the plain summary under the text.',
      'Fill in the year and the "Copyright holder", a person or a company.',
      'Save the file as LICENSE in the root folder of your project.',
      'Write the same identifier, for example MIT, in the license field of package.json.',
    ],
    faq: [
      { q: 'What if I publish code without a license?', a: 'Then normal copyright applies and others have no permission to copy or change it, even if the repository is public. A LICENSE file gives that permission.' },
      { q: 'Do I have to change the year every January?', a: 'No. The year of first publication is enough. Some projects write a range such as 2022-2026, which the "Year or range" field accepts.' },
    ],
  },
  'package-json-generator': {
    more: [
      {
        h: 'Fields that change with the project type',
        table: {
          head: ['Field', 'App', 'Library', 'Command-line tool'],
          rows: [
            ['private', 'true', 'not set', 'not set'],
            ['exports, main, types', 'not set', 'dist/index.js', 'not set'],
            ['bin', 'not set', 'not set', 'your command'],
            ['files', 'not set', 'dist', 'dist'],
            ['prepublishOnly', 'not set', 'npm run build', 'npm run build'],
            ['start script', 'node dist/index.js', 'not set', 'not set'],
          ],
        },
      },
      {
        h: 'Name rules of npm',
        p: [
          'At most 214 characters, lowercase, no spaces, and no dot or underscore at the start. "My Lib" is refused, my-lib is fine. A scoped name such as @asha/rename-photos belongs to your account and is private by default, so publishConfig with access: public is added. The command then has the short name rename-photos.',
        ],
      },
    ],
    steps: [
      'Type a Package name and a Version such as 0.1.0.',
      'Choose the "Project type": app, library or command-line tool.',
      'List dependencies as name@range, one per line, or leave them for npm install.',
      'Download package.json, put it in an empty folder and run the command shown below it.',
    ],
    faq: [
      { q: 'Is the package name still free?', a: 'This page works offline and cannot check that. Run npm view your-name in a terminal: a 404 error means that nobody has published it.' },
      { q: 'What does the ^ in ^4.0.0 mean?', a: 'Any later version with the same first number: 4.1.0 is allowed, 5.0.0 is not. A tilde, ~4.0.0, only allows 4.0.x.' },
      { q: 'Should package-lock.json be committed?', a: 'Yes. It records the exact versions, so everyone who runs npm ci gets the same packages.' },
    ],
  },
  'readme-generator': {
    more: [
      {
        h: 'Sections of the README and where they come from',
        table: {
          head: ['Section', 'Field that fills it'],
          rows: [
            ['Title and first line', 'Project name, One-line description'],
            ['Badges', 'GitHub repository, with Badges ticked'],
            ['Features', 'Features, one per line'],
            ['Installation', 'Install commands, in a code block'],
            ['Usage', 'Usage example and Usage language'],
            ['Configuration', 'Environment variables, as a table'],
            ['License', 'License, linked to the LICENSE file'],
          ],
        },
      },
      {
        h: 'Two parts that readers miss most',
        p: [
          'Write the usage example so that it can be pasted and run, with a real file name and the output it should print. Then list the environment variables: a line such as API_KEY: Key for the photo service turns into a table row, and nobody has to search the source for it. Never paste a real key there. Add a picture by hand with ![Screenshot](docs/screen.png).',
        ],
      },
    ],
    steps: [
      'Fill in the name, one sentence about the project and the repository as owner/name.',
      'Add features, requirements and install commands, one per line.',
      'Tick "Table of contents" once the page is longer than a screen.',
      'Save README.md in the root of the repository, where GitHub shows it on the front page.',
    ],
    faq: [
      { q: 'Do the badges need setup?', a: 'No. They are images from shields.io that read public data of your GitHub repository, so they only work once the repository is public.' },
      { q: 'Which GitHub README is shown when there are several?', a: 'GitHub looks in the .github folder first, then the root, then docs. A file in a normal subfolder appears when someone opens that folder.' },
    ],
  },
  'tsconfig-generator': {
    more: [
      {
        h: 'tsconfig settings for each kind of project',
        table: {
          head: ['Project', 'module', 'moduleResolution', 'jsx', 'Writes files'],
          rows: [
            ['Node.js app', 'NodeNext', 'NodeNext', 'not set', 'yes, to dist'],
            ['npm library', 'NodeNext', 'NodeNext', 'not set', 'yes, with .d.ts'],
            ['Vite or other bundler', 'ESNext', 'Bundler', 'not set', 'no'],
            ['React with a bundler', 'ESNext', 'Bundler', 'react-jsx', 'no'],
            ['Next.js', 'ESNext', 'Bundler', 'preserve', 'no'],
          ],
        },
      },
      {
        h: 'Errors after turning on strict options',
        p: [
          '"Object is possibly undefined" on list[0] comes from noUncheckedIndexedAccess: test the value before you use it. "Relative import paths need explicit file extensions" comes from NodeNext: write ./user.js even though the source is user.ts. Old code that shows hundreds of messages is easier to fix with strict on and the other checks added later, one at a time.',
        ],
      },
    ],
    steps: [
      'Pick the Project that matches how your code runs.',
      'Set Target to the oldest JavaScript version your users have.',
      'Change the source and output folders if they are not src and dist.',
      'Tick "Add explanations as comments" while you learn, then download tsconfig.json.',
    ],
    faq: [
      { q: 'NodeNext or Bundler?', a: 'Use NodeNext when Node.js runs the compiled files directly, or when you publish a library. Use Bundler when Vite, webpack or Next.js builds the project.' },
      { q: 'Are comments allowed in tsconfig.json?', a: 'Yes. TypeScript reads the file as JSON with comments. Other programs that expect strict JSON may refuse it, so leave them out if a tool complains.' },
    ],
  },
  'json-schema-validator': {
    more: [
      {
        h: 'JSON Schema keywords with a failing value',
        p: [
          'Each row shows what the Rule column names and the message you get for wrong data.',
        ],
        table: {
          head: ['Rule', 'Data', 'Message'],
          rows: [
            ['"type": "integer"', '"5"', 'Expected integer, got string ("5")'],
            ['"minimum": 18', '17', '17 is less than the minimum 18'],
            ['"maxLength": 3', '"long"', 'Has 4 characters, at most 3 allowed'],
            ['"maxItems": 2', '[1, 2, 3]', 'Has 3 items, at most 2 allowed'],
            ['"multipleOf": 5', '7', '7 is not a multiple of 5'],
            ['"required": ["z"]', '{ }', 'Missing required property "z"'],
            ['"pattern": "^[A-Z]{5}[0-9]{4}[A-Z]$"', '"abc"', '"abc" does not match the pattern (here a PAN)'],
          ],
        },
      },
      {
        h: 'Two traps in a schema',
        p: [
          'A property listed under properties is still optional until its name is also in required. And a misspelt keyword such as "minlength" is no error for JSON Schema, so bad data passes. Look for the line "Not checked by this tool: minlength" under the result, it lists such words.',
        ],
      },
    ],
    steps: [
      'Paste the schema on the left and the data on the right, or load both with Open.',
      'Press Format on either side to make long lines readable.',
      'Work down the list: "Where" gives the path, such as /tags or /age.',
      'Untick "Check formats" if email and date values should not be tested.',
    ],
    faq: [
      { q: 'Which drafts are supported?', a: 'Draft-07 is the main target. Common additions from 2019-09 and 2020-12 such as $defs, prefixItems and dependentRequired also work. Remote $ref links and unevaluatedProperties are not supported.' },
      { q: 'How do I forbid extra properties?', a: 'Set "additionalProperties": false next to properties. Together with allOf it also rejects fields that come from the other schemas, so list all of them in one place.' },
    ],
  },
  'openapi-viewer': {
    more: [
      {
        h: 'OpenAPI 3 and Swagger 2 side by side',
        p: [
          'The first line of the file tells you which one you have.',
        ],
        table: {
          head: ['Part', 'Swagger 2', 'OpenAPI 3'],
          rows: [
            ['First line', 'swagger: "2.0"', 'openapi: 3.0.3'],
            ['Server address', 'host, basePath, schemes', 'servers'],
            ['Request body', 'parameter with in: body', 'requestBody'],
            ['Shared models', 'definitions', 'components/schemas'],
            ['Login methods', 'securityDefinitions', 'components/securitySchemes'],
            ['File formats', 'consumes, produces', 'content, per response'],
          ],
        },
      },
      {
        h: 'Where to find the file of an API',
        p: [
          'Many servers publish it at /openapi.json, /swagger.json, /v3/api-docs (Spring Boot) or /swagger/v1/swagger.json (.NET). FastAPI uses the first of these. Open that address, save the page and load it here. A Swagger UI page shows the link to its file under the title.',
        ],
      },
    ],
    steps: [
      'Paste the document or load a .json or .yaml file.',
      'Type part of a path or summary into Search, or filter by Method.',
      'Click an endpoint to see its parameters, body, responses and the curl command.',
      'Press CSV to save the list of endpoints as a table.',
    ],
    faq: [
      { q: 'Are references to other files loaded?', a: 'No. References inside the document are resolved, but links to external files are not fetched. Bundle the specification into one file first.' },
      { q: 'Can I send requests from this page?', a: 'No, it only reads the file. Copy the curl command into a terminal and put your own token and values in place of the examples.' },
    ],
  },
  'sql-create-to-typescript': {
    more: [
      {
        h: 'SQL types in TypeScript',
        p: [
          'A column without NOT NULL also gets | null in the row type.',
        ],
        table: {
          head: ['SQL column', 'TypeScript'],
          rows: [
            ['INT, SMALLINT, SERIAL', 'number'],
            ['BIGINT', 'string (or number, bigint)'],
            ['DECIMAL, NUMERIC', 'string (or number)'],
            ['FLOAT, DOUBLE, REAL', 'number'],
            ['BOOLEAN, TINYINT(1), BIT', 'boolean'],
            ['VARCHAR, TEXT, UUID, TIME', 'string'],
            ['DATE, TIMESTAMP', 'Date (or string)'],
            ['JSON, JSONB', 'unknown'],
            ['BLOB, BYTEA', 'Uint8Array'],
            ["ENUM('a','b')", "'a' | 'b'"],
            ['INT[]', 'number[]'],
          ],
        },
      },
      {
        h: 'Which types your driver really returns',
        p: [
          'node-postgres and mysql2 return NUMERIC as text, and node-postgres does the same with BIGINT. Date columns arrive as Date objects unless you set dateStrings in mysql2. After JSON.stringify every Date is a string, so choose "string" for types used in a browser.',
        ],
      },
    ],
    steps: [
      'Paste the CREATE TABLE statements, with CREATE TYPE lines for PostgreSQL enums.',
      'Choose interface or type, and camelCase if your query layer renames columns.',
      'Match "Dates as", "BIGINT as" and "DECIMAL as" to your driver.',
      'Download tables.ts and import Customer or NewCustomer where you need them.',
    ],
    faq: [
      { q: 'Why is BIGINT typed as string?', a: 'Most database drivers return BIGINT and DECIMAL as strings, because a JavaScript number cannot hold them exactly. Change the option if your driver is set up differently.' },
      { q: 'How do I get the CREATE TABLE text from my database?', a: 'In MySQL run SHOW CREATE TABLE orders. For PostgreSQL use pg_dump --schema-only, and in SQLite type .schema orders. Paste the output here.' },
    ],
  },
  'sql-to-json-schema': {
    more: [
      {
        h: 'SQL column to JSON Schema',
        table: {
          head: ['Column', 'Schema'],
          rows: [
            ['INT, BIGINT', '"type": "integer"'],
            ['INT UNSIGNED', 'integer with "minimum": 0'],
            ['DECIMAL(10,2), DOUBLE', '"type": "number"'],
            ['TINYINT(1), BOOLEAN', '"type": "boolean"'],
            ['VARCHAR(50)', 'string with "maxLength": 50'],
            ['DATE', 'string, "format": "date"'],
            ['TIMESTAMP', 'string, "format": "date-time"'],
            ['UUID', 'string, "format": "uuid"'],
            ['BLOB', 'string, "contentEncoding": "base64"'],
            ['TEXT without NOT NULL', '"type": ["string", "null"]'],
          ],
        },
      },
      {
        h: 'Rules a table does not carry over',
        p: [
          'The two decimals of DECIMAL(10,2) are not checked, because many validators reject 19.99 against a step of 0.01. Foreign keys and UNIQUE need the database and have no counterpart in a schema. Only CHECK rules of the form status IN (…) are read, so add limits such as price > 0 yourself with exclusiveMinimum.',
        ],
      },
    ],
    steps: [
      'Paste one or more CREATE TABLE statements.',
      'Pick Draft-07 for older validators or 2020-12 for OpenAPI 3.1.',
      'Untick "additionalProperties: false" if clients may send extra fields.',
      'Copy the schema. Several tables end up under definitions or $defs.',
    ],
    faq: [
      { q: 'Which columns become required?', a: 'Columns that are NOT NULL and have no default or auto-generated value, because those are the ones an insert has to provide.' },
      { q: 'Can I use the schema in OpenAPI?', a: 'Yes. OpenAPI 3.1 follows the 2020-12 draft. OpenAPI 3.0 does not know ["string", "null"]; write type: string with nullable: true there.' },
    ],
  },
  'diff-checker': {
    more: [
      {
        h: 'Differences that are easy to miss',
        p: [
          'Every line below counts as changed unless you tick the option beside it. With all of them off, a text that was only indented again looks completely different.',
        ],
        table: {
          head: ['Original', 'Changed', 'Option that hides it'],
          rows: [
            ['rate:5', 'rate: 5', 'Ignore whitespace'],
            ['Total: 100', 'total: 100', 'Ignore case'],
            ['an empty line', 'no empty line', 'Ignore blank lines'],
            ['“quoted”', '"quoted"', 'None: curly and straight quotes are different characters'],
          ],
        },
      },
      {
        h: 'Using the .patch file',
        p: [
          'Place the download in your project folder and run git apply changes.patch, or patch -p1 < changes.patch without Git. If the file has moved on since then, git apply refuses; git apply --3way tries to merge the parts that still fit.',
        ],
      },
    ],
    steps: [
      'Paste the old text into Original and the new one into Changed, or use the two Open buttons.',
      'Choose "Side by side" on a wide screen, Unified on a phone.',
      'Highlight by Words for prose or by Characters for codes and numbers.',
      'Press "Copy patch" or "Download .patch" to hand the result to someone else.',
    ],
    faq: [
      { q: 'Are my texts uploaded?', a: 'No. The comparison runs entirely in your browser, so it is safe for private code and documents.' },
      { q: 'How do I compare two Word or PDF files?', a: 'Copy the text out of both documents and paste it into the two boxes. Formatting, pictures and page numbers are not compared.' },
    ],
  },
  'hash-generator': {
    more: [
      {
        h: 'Hash lengths and the start of each hash for "abc"',
        p: [
          'The length tells you which algorithm made an unknown hash, apart from pairs of equal length such as SHA-256 and SHA3-256.',
        ],
        table: {
          head: ['Algorithm', 'Hex digits', 'Starts with'],
          rows: [
            ['CRC32', '8', '352441c2'],
            ['MD5', '32', '90015098'],
            ['SHA-1', '40', 'a9993e36'],
            ['RIPEMD-160', '40', '8eb208f7'],
            ['SHA-256', '64', 'ba7816bf'],
            ['SHA3-256', '64', '3a985da7'],
            ['SHA-384', '96', 'cb00753f'],
            ['SHA-512', '128', 'ddaf35a1'],
          ],
        },
      },
      {
        h: 'Same file, other hash?',
        p: [
          'Commands such as echo add a line break: SHA-256 of hello starts with 2cf24dba, of hello plus line break with 5891b5b5. To check a download on your own computer, run certutil -hashfile setup.exe SHA256 on Windows, shasum -a 256 setup.dmg on a Mac or sha256sum setup.iso on Linux.',
        ],
      },
    ],
    steps: [
      'Type or paste into Text, or switch to File and drop a download there.',
      'Tick "HMAC (keyed hash)" and enter the key if you need a signature.',
      'Pick lowercase, uppercase or Base64 under Output.',
      'Paste the hash from the download page into "Verify a checksum" to compare it.',
    ],
  },
  'http-status': {
    title: 'HTTP Status Codes List: 404, 500, 503',
    more: [
      {
        h: '301, 302, 303, 307 and 308: which redirect?',
        table: {
          head: ['Code', 'Lasts', 'Method after the redirect'],
          rows: [
            ['301', 'permanent', 'POST may turn into GET'],
            ['302', 'temporary', 'POST may turn into GET'],
            ['303', 'one time', 'always GET, for example after a form'],
            ['307', 'temporary', 'stays the same'],
            ['308', 'permanent', 'stays the same'],
          ],
        },
      },
      {
        h: '502, 503 and 504 at a glance',
        p: [
          'All three come from the server side, and the difference tells you where to look. 502 Bad Gateway: the proxy reached your application but got no proper answer, often because the process crashed. 503 Service Unavailable: overload or maintenance, best sent with a Retry-After header. 504 Gateway Timeout: the application is running but took longer than the proxy waits.',
        ],
      },
    ],
    steps: [
      'Type a number such as 404, or a word such as redirect, into the search box.',
      'Narrow the list with the class buttons from 1xx to 5xx.',
      'Open "Unofficial codes" for numbers like 499, 520 or 419.',
      'Read the RFC named beside the code if you need the exact rule.',
    ],
    faq: [
      { q: 'What is the difference between 401 and 403?', a: '401 means you are not authenticated (missing or invalid credentials). 403 means you are authenticated but not allowed to access the resource.' },
      { q: 'Should an API answer 400 or 422 for wrong input?', a: 'Use 400 when the request cannot be read, for example broken JSON. Use 422 when the JSON is fine but a value breaks a rule, such as an end date before the start date.' },
      { q: 'Is 404 or 410 better for a deleted page?', a: '410 says that the page is gone for good, 404 leaves it open. Search engines drop both from the index after a while.' },
    ],
  },
  'subnet-calculator': {
    title: 'Subnet Calculator: CIDR, Mask and Host Range',
    more: [
      {
        h: 'Subnet mask table',
        p: [
          'Each step to a smaller prefix number doubles the network.',
        ],
        table: {
          head: ['Prefix', 'Mask', 'Usable hosts', 'Networks in a /24'],
          rows: [
            ['/30', '255.255.255.252', '2', '64'],
            ['/29', '255.255.255.248', '6', '32'],
            ['/28', '255.255.255.240', '14', '16'],
            ['/27', '255.255.255.224', '30', '8'],
            ['/26', '255.255.255.192', '62', '4'],
            ['/25', '255.255.255.128', '126', '2'],
            ['/24', '255.255.255.0', '254', '1'],
            ['/23', '255.255.254.0', '510', '–'],
            ['/22', '255.255.252.0', '1,022', '–'],
            ['/16', '255.255.0.0', '65,534', '–'],
            ['/8', '255.0.0.0', '1,67,77,214', '–'],
          ],
        },
      },
      {
        h: 'The formula behind it',
        p: [
          'A prefix of n leaves 32 − n host bits. Two to that power is the number of addresses, and two of them are not for devices. For /26 that is 2 to the power 6 = 64, less 2 = 62. The networks then start every 64 addresses: .0, .64, .128 and .192, so 192.168.1.100 belongs to the one that begins at .64.',
        ],
      },
    ],
    steps: [
      'Enter an address such as 192.168.1.100/26 into "IP address / CIDR".',
      'Change the "Prefix / subnet mask" list to see the effect of a larger or smaller network.',
      'Read network, broadcast and host range under "Subnet details".',
      'Step through "Neighbouring subnets" to plan the next range.',
    ],
  },
  'html-playground': {
    more: [
      {
        h: 'Three things to try in the HTML editor',
        p: [
          'Add each line below the code that is already there.',
        ],
        table: {
          head: ['Paste into', 'Code', 'What happens'],
          rows: [
            ['CSS', '.card { rotate: 3deg; }', 'The card tilts'],
            ['JavaScript', 'console.log([3, 1, 2].sort())', 'The console shows the sorted list'],
            ['Console line', 'document.title', 'You read a value of the running page'],
          ],
        },
      },
      {
        h: 'Why the preview stays empty',
        p: [
          'A script that runs before its element exists finds null, so keep the code in the JavaScript tab instead of a script tag at the top. "Cannot read properties of null" in the console means that the id in getElementById does not match the HTML. If a loop never ends, press Stop, fix it, and run again with Ctrl+Enter. Pages from other sites often refuse to load in an iframe; that is a rule of those sites.',
        ],
      },
    ],
    steps: [
      'Write markup, styles and code in the HTML, CSS and JavaScript tabs.',
      'Switch Preview between Full, Tablet and Phone to test the layout.',
      'Check errors under Console, or type an expression there and press Enter.',
      'Press "Download .html" to keep the page as one file. Reset brings the example back.',
    ],
    faq: [
      { q: 'Can I use libraries from a CDN?', a: 'Yes. With "Allow network" on, you can add <script src> and <link> tags for CDN libraries such as jsDelivr or unpkg.' },
      { q: 'Can I share the page I built?', a: 'There is no link to share, since your code is stored only in your browser. Send the downloaded .html file; it opens in every browser.' },
    ],
  },
  'regex-tester': {
    title: 'Regex Tester and Debugger Online',
    more: [
      {
        h: 'Regex replace examples',
        p: [
          'In "Replace with" a dollar sign brings back a part of the match. Turn on g, otherwise only the first hit changes.',
        ],
        table: {
          head: ['Pattern', 'Replace with', 'Before', 'After'],
          rows: [
            ['(\\d{2})\\/(\\d{2})\\/(\\d{4})', '$3-$2-$1', '26/01/2026', '2026-01-26'],
            ['(\\w+), (\\w+)', '$2 $1', 'Verma, Asha', 'Asha Verma'],
            [' {2,}', 'one space', 'two or more spaces', 'a single space'],
            ['\\d(?=\\d{4})', 'X', '123456789012', 'XXXXXXXX9012'],
            ['^\\s*\\n', 'nothing, with m', 'blank lines', 'removed'],
          ],
        },
      },
      {
        h: 'Pattern works here but not in Python or Java',
        p: [
          'Python writes a named group as (?P<year>\\d{4}) and refers to it with \\g<year>. In a Java string every backslash is doubled, so \\d becomes \\\\d. MySQL and Google Sheets use other engines again: Sheets has no lookahead or lookbehind, and neither has Go.',
        ],
      },
    ],
    steps: [
      'Type the pattern between the slashes, or load one from the list of common patterns.',
      'Click flags such as g, i or m on and off.',
      'Paste real data into "Test string" and compare the groups in "Match details".',
      'Open Code to get the finished expression as a snippet.',
    ],
  },
  'timestamp-converter': {
    more: [
      {
        h: 'Unix timestamps in UTC and Indian time',
        p: [
          'India is 5 hours 30 minutes ahead of UTC, which is 19,800 seconds.',
        ],
        table: {
          head: ['Timestamp', 'UTC', 'IST'],
          rows: [
            ['0', '1 Jan 1970, 00:00:00', '05:30:00'],
            ['1000000000', '9 Sep 2001, 01:46:40', '07:16:40'],
            ['1700000000', '14 Nov 2023, 22:13:20', '15 Nov, 03:43:20'],
            ['1767225600', '1 Jan 2026, 00:00:00', '05:30:00'],
            ['1800000000', '15 Jan 2027, 08:00:00', '13:30:00'],
            ['2000000000', '18 May 2033, 03:33:20', '09:03:20'],
            ['2147483647', '19 Jan 2038, 03:14:07', '08:44:07'],
          ],
        },
      },
      {
        h: 'Getting the current time in code',
        p: [
          'JavaScript: Math.floor(Date.now() / 1000). Python: int(time.time()). PHP: time(). MySQL: UNIX_TIMESTAMP(). PostgreSQL: extract(epoch from now()). Linux shell: date +%s. In Excel or Sheets =A1/86400+DATE(1970,1,1) turns seconds into a date in UTC; add 5.5/24 for India and format the cell as date and time.',
        ],
      },
    ],
    steps: [
      'Paste a number or a date into "Timestamp or date".',
      'Choose the Time zone, for example Asia/Kolkata.',
      'Force Seconds or Milliseconds under Unit if Auto guesses wrong.',
      'For the other direction, set the date in the second panel and copy "Unix seconds".',
    ],
    faq: [
      { q: 'How do I know if a timestamp is in seconds or milliseconds?', a: 'Current Unix times have 10 digits in seconds and 13 in milliseconds. The converter detects this automatically, and you can force a unit if needed.' },
      { q: 'Why does my timestamp show a date in 1970?', a: 'The value is in seconds but was read as milliseconds. Multiply it by 1,000 before you pass it to new Date() in JavaScript.' },
      { q: 'What happens in 2038?', a: 'Programs that keep the time as a signed 32-bit number overflow after 2147483647. 64-bit systems are not affected, but old devices and INT columns in databases can be.' },
    ],
  },
  'ascii-banner': {
    title: 'ASCII Art Text Generator: Big Letters',
    more: [
      {
        h: 'How wide a banner gets',
        p: [
          'A terminal window is usually 80 characters wide, and long lines break the picture. For the word HELLO with letter spacing 1 the styles need this much room:',
        ],
        table: {
          head: ['Style', 'Characters wide', 'Lines'],
          rows: [
            ['Compact (3 lines)', '24', '3'],
            ['Your character', '24', '5'],
            ['Solid blocks', '48', '5'],
            ['Blocks with shadow', '49', '6'],
            ['Outline', '49', '6'],
            ['Slanted', '51', '5'],
          ],
        },
      },
      {
        h: 'Showing the banner when a program starts',
        p: [
          'Paste it between three backticks in a README so that GitHub keeps the spacing. In Python put it between triple quotes, print("""…"""), so that the line breaks stay. On a Linux server, text placed in /etc/motd greets everybody who logs in.',
        ],
      },
    ],
    steps: [
      'Enter one or two short words into Text; a new line starts a second row.',
      'Choose a Style, and a Character if you picked "Your character".',
      'Set "Comment style" when the banner goes into source code.',
      'Copy it, or save TXT for a terminal and PNG for a slide.',
    ],
    faq: [
      { q: 'Why does my banner look broken?', a: 'It needs a font in which all characters have the same width. Put it in a code block or use a monospace font such as Consolas or Menlo.' },
      { q: 'Can I make a banner in Hindi?', a: 'The letters are drawn for the Latin alphabet, digits and common signs. Devanagari is not included.' },
    ],
  },
  'ascii-box-generator': {
    more: [
      {
        h: 'Box drawing characters to copy',
        table: {
          head: ['Style', 'Lines', 'Corners', 'Joins'],
          rows: [
            ['Single', '─ │', '┌ ┐ └ ┘', '├ ┤ ┬ ┴ ┼'],
            ['Rounded', '─ │', '╭ ╮ ╰ ╯', '├ ┤ ┬ ┴ ┼'],
            ['Double', '═ ║', '╔ ╗ ╚ ╝', '╠ ╣ ╦ ╩ ╬'],
            ['Bold', '━ ┃', '┏ ┓ ┗ ┛', '┣ ┫ ┳ ┻ ╋'],
            ['Dashed', '╌ ╎', '┌ ┐ └ ┘', '├ ┤ ┬ ┴ ┼'],
            ['ASCII', '- |', '+ + + +', '+'],
          ],
        },
      },
      {
        h: 'Which border is safe',
        p: [
          'Plain ASCII with + - and | survives everywhere: old Windows consoles, printers, SMS gateways and log systems. The line characters need UTF-8 and a font that has them, which every current terminal and code editor offers. In proportional fonts such as Arial the right edge will not line up, whichever border you take.',
        ],
      },
    ],
    steps: [
      'Write your note into the Text box; three dashes on a line draw a divider.',
      'Pick a Border and add a Title if the box needs a name.',
      'Set "Wrap text at (characters)" to about 70 for source files.',
      'Choose the comment style of your language and copy the box.',
    ],
    faq: [
      { q: 'The right border is not straight. Why?', a: 'Emoji are drawn with slightly different widths in some fonts and editors. Text without emoji lines up in every monospace font.' },
      { q: 'How do I put a box into a Python or shell comment?', a: 'Choose "# Shell, Python, YAML" under Comment style. Every line then starts with # and the box can sit above your code.' },
    ],
  },
  'ascii-tree-generator': {
    more: [
      {
        h: 'How each line of your list is read',
        table: {
          head: ['You type', 'It becomes'],
          rows: [
            ['src/', 'A folder'],
            ['notes.txt', 'A file'],
            ['two spaces, then app.ts', 'A file inside the folder above'],
            ['src/lib/a.ts', 'A file inside lib, which is inside src'],
            ['index.ts  # entry point', 'A file with a note beside it'],
            ['src/a.ts and src/b.ts', 'One folder with two files, not two folders'],
          ],
        },
      },
      {
        h: 'Commands that print a folder structure',
        p: [
          'Windows has tree /F in the command prompt, and tree /F /A draws it with plain characters. On Linux and macOS install tree and run tree -L 2 -I node_modules to show two levels without the packages. Those commands print everything that exists. Paste a shortened list here when a README should show only the folders a reader needs, each with a short # note.',
        ],
      },
    ],
    steps: [
      'Type folder names with two spaces per level, or paste paths with slashes.',
      'Leave Input on Detect, or set it by hand if a list is read the wrong way.',
      'Pick the kind of Lines: |-- works where special characters fail.',
      'Add a Root name, then place the tree in a code block of your README.',
    ],
    faq: [
      { q: 'How do I get the list of files from my project?', a: 'Run git ls-files in the project folder and paste the output. Paths are recognized automatically.' },
      { q: 'How do I show an empty folder?', a: 'End its name with a slash, for example logs/. Without the slash a name with nothing below it is drawn as a file.' },
    ],
  },
  'csr-decoder': {
    more: [
      {
        h: 'What to enter in a CSR',
        p: [
          'The values are those of the sample request.',
        ],
        table: {
          head: ['Field', 'Example', 'Common mistake'],
          rows: [
            ['Country (C)', 'IN', 'Writing India or a small letter code'],
            ['State (ST)', 'Karnataka', 'Abbreviations such as KA'],
            ['City (L)', 'Bengaluru', 'Left empty'],
            ['Organization (O)', 'Example Pvt Ltd', 'A name that differs from the registration papers'],
            ['Common name (CN)', 'www.example.com', 'Adding https:// or a slash'],
            ['Alternative names', 'www.example.com, example.com', 'Forgetting the name without www'],
          ],
        },
      },
      {
        h: 'Creating a new request with OpenSSL',
        p: [
          'One line makes the key and the request: openssl req -new -newkey rsa:2048 -nodes -keyout example.key -out example.csr -addext "subjectAltName=DNS:www.example.com,DNS:example.com". The questions that follow fill the fields above. Leave the challenge password empty. The command openssl req -in example.csr -noout -text prints the same details as this page.',
        ],
      },
    ],
    steps: [
      'Open the .csr file or paste it with its BEGIN and END lines.',
      'Compare every entry under "Requested names" with the sites you will serve.',
      'Check that Key shows at least 2048 bits for RSA, or a curve such as P-256.',
      'Correct mistakes in a new request; an existing one cannot be edited.',
    ],
    faq: [
      { q: 'Does a CSR contain my private key?', a: 'No, only the public key and the names you entered. The private key stays in the file created next to it and must never be sent to anyone.' },
      { q: 'Can I reuse the old CSR to renew a certificate?', a: 'Most authorities accept it, but the new certificate then has the same key. A fresh key and request at each renewal is the safer habit.' },
    ],
  },
  'jwk-to-pem': {
    more: [
      {
        h: 'What the letters in a JWK mean',
        table: {
          head: ['Member', 'Meaning'],
          rows: [
            ['kty', 'Key type: RSA, EC or OKP (Ed25519)'],
            ['kid', 'Name of the key, matches kid in the token header'],
            ['use', 'sig for signatures, enc for encryption'],
            ['alg', 'Algorithm, such as RS256 or ES256'],
            ['n, e', 'Modulus and exponent of an RSA key'],
            ['crv, x, y', 'Curve and point of an elliptic key'],
            ['d', 'Private part. Never publish it'],
          ],
        },
      },
      {
        h: 'PEM header by format',
        p: [
          'A public key starts with BEGIN PUBLIC KEY and a private one with BEGIN PRIVATE KEY. With "Traditional format" ticked you get BEGIN RSA PUBLIC KEY, BEGIN RSA PRIVATE KEY or BEGIN EC PRIVATE KEY. Older libraries ask for those, while Java, Web Crypto and most JWT packages expect the modern form.',
        ],
      },
    ],
    steps: [
      'Paste a JWK, or the whole JSON from a /.well-known/jwks.json address.',
      'Find the panel whose kid equals the kid in your token.',
      'Tick "Traditional format (PKCS #1 / SEC 1)" only if your library demands it.',
      'Press Copy or Download on the key you need.',
    ],
    faq: [
      { q: 'Can I convert a key with kty "oct"?', a: 'No, that is a shared secret and not a key pair, so PEM does not apply. Decode its k value from Base64URL to get the bytes.' },
      { q: 'Which key of a JWKS signed my token?', a: 'Decode the header of the JWT and read its kid. The key with the same kid is the right one. Providers keep two or more keys in the set while they change to a new one.' },
    ],
  },
  'pem-decoder': {
    more: [
      {
        h: 'PEM headers and the files they belong to',
        table: {
          head: ['First line', 'Content', 'Usual file'],
          rows: [
            ['BEGIN CERTIFICATE', 'Certificate, public', '.crt, .cer, .pem'],
            ['BEGIN CERTIFICATE REQUEST', 'Request to an authority', '.csr'],
            ['BEGIN PRIVATE KEY', 'Private key, PKCS #8', '.key'],
            ['BEGIN RSA PRIVATE KEY', 'Private key, PKCS #1', '.key'],
            ['BEGIN ENCRYPTED PRIVATE KEY', 'Key with a password', '.key'],
            ['BEGIN PUBLIC KEY', 'Public key only', '.pub, .pem'],
          ],
        },
      },
      {
        h: 'How long an SSL certificate may last',
        p: [
          'Browsers accept public website certificates only up to a maximum lifetime, and it is shrinking: 398 days until 14 March 2026, 200 days from 15 March 2026, 100 days from 15 March 2027 and 47 days from 15 March 2029. Compare the Lifetime figure with this. Certificates of a private company authority are not bound to these limits.',
        ],
      },
    ],
    steps: [
      'Paste the PEM text, or open a .crt, .cer or .pem file.',
      'Look at Status and "Days left" first.',
      'Check that every address of your site stands behind "Valid for".',
      'With a full chain, read the notice about the order: your own certificate comes first.',
    ],
    faq: [
      { q: 'Does this check whether a certificate is trusted?', a: 'No. It reads the content and dates but does not verify signatures, revocation or whether your browser trusts the issuer.' },
      { q: 'How do I get the certificate of a live website?', a: 'Run openssl s_client -connect example.com:443 -showcerts and copy the blocks from BEGIN to END. In a browser, the padlock or settings icon in the address bar leads to the certificate and an export button.' },
    ],
  },
  'webhook-signature-tester': {
    more: [
      {
        h: 'How each service signs its webhooks',
        p: [
          'All of them use HMAC-SHA256. They differ in the text that is signed and in how the result is written.',
        ],
        table: {
          head: ['Service', 'Header', 'Signed text', 'Written as'],
          rows: [
            ['GitHub', 'X-Hub-Signature-256', 'body', 'sha256= and hex'],
            ['Stripe', 'Stripe-Signature', 'timestamp.body', 't=…,v1= and hex'],
            ['Shopify', 'X-Shopify-Hmac-Sha256', 'body', 'Base64'],
            ['Slack', 'X-Slack-Signature', 'v0:timestamp:body', 'v0= and hex'],
            ['Standard Webhooks, Svix', 'webhook-signature', 'id.timestamp.body', 'v1, and Base64'],
          ],
        },
      },
      {
        h: 'Three rules for your own endpoint',
        p: [
          'Read the raw body first, in Express with express.raw(). Compare with crypto.timingSafeEqual and not with ===. Refuse old timestamps, for instance more than five minutes, so that a recorded request cannot be sent again. Reply with status 200 before slow work, because most senders repeat a call that times out.',
        ],
      },
    ],
    steps: [
      'Choose the Service, or "Custom HMAC" for others.',
      'Enter the signing secret from the dashboard, not your API key.',
      'Paste the raw body, and the timestamp or message ID where asked.',
      'Put the header you got into "Signature you received" and read the verdict below.',
    ],
    faq: [
      { q: 'Why does my signature never match?', a: 'In most cases the framework parsed the JSON and wrote it again with different spacing. Compute the signature from the raw body, byte for byte.' },
      { q: 'How do I check a Razorpay webhook?', a: 'Choose "Custom HMAC" with SHA-256 and hex. The secret is the one you typed when you created the webhook, and the value to compare is in the X-Razorpay-Signature header.' },
    ],
  },
  'basic-auth-generator': {
    more: [
      {
        h: 'Basic auth examples',
        p: [
          'The part after Basic is the user name, a colon and the password in Base64. The second password contains a colon of its own, the third entry is an API key without a password.',
        ],
        table: {
          head: ['User name', 'Password', 'Header value'],
          rows: [
            ['aladdin', 'opensesame', 'Basic YWxhZGRpbjpvcGVuc2VzYW1l'],
            ['asha', 'pass:word', 'Basic YXNoYTpwYXNzOndvcmQ='],
            ['sk_test_123', 'empty', 'Basic c2tfdGVzdF8xMjM6'],
          ],
        },
      },
      {
        h: 'Details that cause a 401',
        p: [
          'The user name must not contain a colon, because the first colon ends it; in the password it is allowed, as the second row shows. Some payment and mail services take the API key as user name with no password, and then the colon at the end still has to be there. Encoding with echo in a shell adds a line break and spoils the value, so use printf or echo -n. A server that wants this login replies 401 with WWW-Authenticate: Basic.',
        ],
      },
    ],
    steps: [
      'Enter "User name" and Password.',
      'Put your own endpoint into "URL for the examples".',
      'Copy the header line, the curl command or the fetch call.',
      'To read a header from a log, switch to "Decode header" and paste it.',
    ],
    faq: [
      { q: 'Is Basic authentication encrypted?', a: 'No, Base64 can be decoded by anyone. It is only acceptable over HTTPS, which encrypts the whole request.' },
      { q: 'Can I put the login into the URL, as in https://user:pass@site?', a: 'curl and many tools still accept it. Browsers hide or drop it, and it ends up in histories and logs. A header is the better place.' },
    ],
  },
  'cache-control-generator': {
    more: [
      {
        h: 'Cache-Control values for common files',
        table: {
          head: ['Content', 'Header value', 'Effect'],
          rows: [
            ['app.3f2a.js', 'public, max-age=31536000, immutable', '1 year, never asked again'],
            ['HTML pages', 'no-cache', 'Stored, checked at every visit'],
            ['Images', 'public, max-age=86400, stale-while-revalidate=604800', '1 day, then renewed in the background'],
            ['Pages on a CDN', 'public, max-age=0, s-maxage=3600', 'CDN keeps it 1 hour, browsers check'],
            ['Bank or account page', 'private, no-store', 'Kept nowhere'],
          ],
        },
      },
      {
        h: 'Seconds for max-age',
        p: [
          'One minute is 60, an hour 3,600, a day 86,400, a week 604,800, 30 days 2,592,000 and a year 31,536,000. A long time is only safe if the file name changes with its content. Once a browser has a logo.png for a year, you cannot call it back, except by using a new name.',
        ],
      },
    ],
    steps: [
      'Pick a "Content type" preset that fits the file.',
      'Choose Custom to set max-age, s-maxage and the other values yourself.',
      'Select the Output format of your server or host.',
      'Test with curl -I and look for the header in the answer.',
    ],
    faq: [
      { q: 'Does no-cache mean the file is not cached?', a: 'No. no-cache allows storing but asks the server before each use. To prevent storing altogether, use no-store.' },
      { q: 'Why does my change not appear after an upload?', a: 'The browser or CDN still has a fresh copy. Reload with Ctrl+Shift+R, purge the CDN, and give files with a long max-age a new name at every release.' },
    ],
  },
  'content-type-parser': {
    more: [
      {
        h: 'Content types for APIs and downloads',
        table: {
          head: ['Content-Type', 'Used for'],
          rows: [
            ['application/json', 'JSON in APIs, always UTF-8'],
            ['application/x-www-form-urlencoded', 'Normal HTML forms'],
            ['multipart/form-data', 'Forms with file uploads'],
            ['text/csv; charset=utf-8', 'CSV downloads'],
            ['application/pdf', 'PDF files'],
            ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Excel .xlsx'],
            ['image/svg+xml', 'SVG images'],
            ['font/woff2', 'Web fonts'],
            ['application/octet-stream', 'Unknown binary data, the browser saves it'],
          ],
        },
      },
      {
        h: 'Typical errors around this header',
        p: [
          '415 Unsupported Media Type means that the server expected another type, mostly application/json. When you upload with fetch and FormData, do not set the header yourself: the browser must add the boundary that separates the parts. Hindi text that looks like à¤¨ was sent as UTF-8 without the charset.',
        ],
      },
    ],
    steps: [
      'Paste one value per line, with or without the header name.',
      'Read Type, Subtype and Registration tree for each line.',
      'Compare the charset and the boundary with what your code sends.',
      'A red message shows a value that breaks the grammar, such as a missing slash.',
    ],
    faq: [
      { q: 'What does +json at the end of a type mean?', a: 'It is a structured suffix: the format has its own meaning but any JSON parser can read it, as in application/ld+json.' },
      { q: 'Is it text/javascript or application/javascript?', a: 'text/javascript. It has been the only recommended type since RFC 9239 of 2022. Browsers accept the older one too.' },
    ],
  },
  'cookie-parser': {
    more: [
      {
        h: 'Cookie size limits',
        p: [
          'The answer "400 Bad Request: Request Header Or Cookie Too Large" comes from the server. Compare the "Header size" figure with these defaults.',
        ],
        table: {
          head: ['Where', 'Limit'],
          rows: [
            ['One cookie in a browser', 'about 4,096 bytes with name and attributes'],
            ['Nginx', '8 KB per header line'],
            ['Apache', '8,190 bytes per header line'],
            ['Node.js', '16 KB for all headers together'],
          ],
        },
      },
      {
        h: 'Cookie and Set-Cookie are not the same',
        p: [
          'Set-Cookie travels from the server to the browser and carries the rules: lifetime, path, Secure. Cookie goes back with names and values only. So you cannot see here when a cookie expires. If one name appears twice, two cookies with different paths or domains exist; servers usually take the first, which belongs to the longer path.',
        ],
      },
    ],
    steps: [
      'Open the Network tab of your browser tools, click a request and copy its Cookie header.',
      'Paste the line, with or without the word Cookie in front.',
      'Look at "Looks like" to find tokens, JSON and times at once.',
      'Export with CSV, or copy the JSON for a test.',
    ],
    faq: [
      { q: 'Is it safe to paste a session cookie here?', a: 'The text is processed in your browser and is not sent anywhere. Still treat session cookies like passwords and do not share the exported file.' },
      { q: 'How do I fix "Request Header Or Cookie Too Large" as a visitor?', a: 'Delete the cookies of that one site: click the icon left of the address, open the cookie settings and remove them. You will have to log in again.' },
    ],
  },
  'cors-header-generator': {
    more: [
      {
        h: 'CORS errors in the console and their fix',
        table: {
          head: ['Message contains', 'Fix'],
          rows: [
            ["No 'Access-Control-Allow-Origin' header is present", 'The server sends no CORS header, often on error pages too'],
            ['value … is not equal to the supplied origin', 'Origin differs in http/https, port or www'],
            ["must not be the wildcard '*' when the credentials mode is 'include'", 'List the exact origins'],
            ['Request header field authorization is not allowed', 'Add it to "Allowed request headers"'],
            ['Method PUT is not allowed', 'Tick the method'],
            ['Response to preflight request does not have HTTP ok status', 'Answer OPTIONS with 204 before the login check'],
          ],
        },
      },
      {
        h: 'When a preflight is sent',
        p: [
          'GET, HEAD and POST with form or plain text data go out directly. JSON bodies, an Authorization header, PUT, PATCH and DELETE make the browser ask first with OPTIONS. The answer may be reused for 7,200 seconds in Chrome at most, which is the default here.',
        ],
      },
    ],
    steps: [
      'Write the websites that may call your API under "Allowed origins", one per line with https://.',
      'Tick the methods and list headers such as Authorization.',
      'Allow cookies only if the front end sends credentials.',
      'Choose Nginx, Apache or Express, paste the block and reload the server.',
    ],
    faq: [
      { q: 'Can I list two origins in Access-Control-Allow-Origin?', a: 'No, the header takes one origin or *. For several, the server must compare the request Origin with a list and send back the match, which the Nginx, Apache and Express outputs do.' },
      { q: 'Why does the request work in Postman but not in the browser?', a: 'CORS is a rule of browsers only. Postman and curl never check it, so a working call there says nothing about the headers.' },
      { q: 'Does CORS protect my API?', a: 'No. It only decides which websites may read an answer in the browser. Anyone can call the address directly, so you still need a login or key.' },
    ],
  },
  'csp-header-generator': {
    more: [
      {
        h: 'CSP source values explained',
        table: {
          head: ['Value', 'Allows'],
          rows: [
            ["'self'", 'Files from the same origin, without subdomains'],
            ["'none'", 'Nothing'],
            ['https://cdn.example.com', 'This host only'],
            ['data:', 'Images and fonts written into the page'],
            ["'nonce-R4nd0m'", 'Inline scripts with the same nonce attribute'],
            ["'sha256-…'", 'One inline script with exactly this content'],
            ["'unsafe-inline'", 'All inline code, also injected code'],
            ["'strict-dynamic'", 'Scripts loaded by an already trusted script'],
          ],
        },
      },
      {
        h: 'From console message to rule',
        p: [
          "Refused to load the image 'https://img.example.net/a.jpg' because it violates … img-src: the message names both the address and the directive. Add https://img.example.net to that field and nothing more. The meta tag version cannot carry frame-ancestors, sandbox or a report address, so use a real header where your host allows it.",
        ],
      },
    ],
    steps: [
      'Tick "Report-Only mode" for the first days.',
      'Tick the services your pages load, such as Google Fonts or Stripe.js.',
      'Add your own hosts to script-src, img-src and connect-src.',
      'Copy the block for your server, open every page type and read the console.',
    ],
    faq: [
      { q: 'How do I try a policy without breaking my site?', a: 'Turn on Report-Only mode. The browser then logs what it would block in the console and sends reports to your endpoint, but blocks nothing.' },
      { q: 'Does a CSP slow the page down?', a: 'No measurable delay comes from it. The header adds some hundred bytes, and blocked third-party scripts can even make a page quicker.' },
    ],
  },
  'htaccess-generator': {
    more: [
      {
        h: 'Useful .htaccess lines to add by hand',
        table: {
          head: ['Task', 'Line'],
          rows: [
            ['Move one page', 'Redirect 301 /old-page /new-page'],
            ['Move a whole folder', 'RedirectMatch 301 ^/blog/(.*)$ /news/$1'],
            ['Allow a second site to load fonts', 'Header set Access-Control-Allow-Origin "https://shop.example.com"'],
            ['Start with another file', 'DirectoryIndex start.html index.html'],
            ['Larger uploads, mod_php only', 'php_value upload_max_filesize 64M'],
            ['Hide one file', 'RedirectMatch 404 ^/notes\\.txt$'],
          ],
        },
      },
      {
        h: 'If a rule has no effect',
        p: [
          'Nginx ignores the file completely, and many cloud hosts use Nginx. On your own Apache server, AllowOverride All must be set for the folder. Browsers remember a 301, so test in a private window. For "too many redirects" behind Cloudflare, set the SSL mode there to Full: with Flexible it calls your server over HTTP and the HTTPS rule starts a loop.',
        ],
      },
    ],
    steps: [
      'Leave "Redirect HTTP to HTTPS" on if your certificate works.',
      'Choose "Remove www" or "Add www" under "Preferred host", whichever your links use.',
      'For WordPress or Laravel pick the PHP fallback, for React or Vue the single-page one.',
      'Save the text as .htaccess in the web root next to your index file.',
    ],
    faq: [
      { q: 'My site shows a 500 error after uploading the file. What now?', a: 'Restore the old file and add the blocks one by one. The usual cause is a directive your host does not allow, most often Options.' },
      { q: 'I cannot see the .htaccess file. Where is it?', a: 'Names that start with a dot are hidden. In the cPanel file manager open Settings and tick "Show Hidden Files"; in FileZilla use Server, "Force showing hidden files".' },
    ],
  },
  'http-header-parser': {
    more: [
      {
        h: 'Response headers and what they tell you',
        table: {
          head: ['Header', 'Reads as'],
          rows: [
            ['cache-control: public, max-age=600', 'May be reused for 10 minutes'],
            ['etag: "5f3a-18c2"', 'Version mark, answered with 304 if unchanged'],
            ['location', 'New address of a redirect'],
            ['content-encoding: br', 'Compressed with Brotli'],
            ['vary: Accept-Encoding', 'Caches keep one copy per compression'],
            ['x-cache: HIT', 'Came from a CDN'],
            ['retry-after: 120', 'Try again in two minutes'],
            ['set-cookie', 'One line per cookie'],
          ],
        },
      },
      {
        h: 'Three ways to get raw headers',
        p: [
          'curl -sI https://example.com asks for headers only. Some servers treat such HEAD requests differently, so curl -sD - -o /dev/null https://example.com reads them from a normal request. In Chrome open Network, click the first entry, tick Raw beside "Response Headers" and copy.',
        ],
      },
    ],
    steps: [
      'Paste the complete block with its first line, for example HTTP/2 200.',
      'Look up unfamiliar names in the Meaning column.',
      'Go through Suggestions and decide which headers your site needs.',
      'Use CSV for a report or the JSON for a test case.',
    ],
    faq: [
      { q: 'Are header names case-sensitive?', a: 'No. HTTP/2 and HTTP/3 even require lower case, so the JSON export uses lower-case names.' },
      { q: 'Why do I see different headers each time?', a: 'CDN servers add an age, a cache state and a request ID that change with every call. Compare the others, such as cache-control and content-type.' },
    ],
  },
  'permissions-policy-generator': {
    more: [
      {
        h: 'Permissions-Policy syntax',
        table: {
          head: ['Choice in the form', 'Header text', 'Who may use it'],
          rows: [
            ['Block everywhere', 'camera=()', 'Nobody, not even your page'],
            ['This site only', 'microphone=(self)', 'Your origin'],
            ['Site + origins', 'camera=(self "https://widgets.example.com")', 'You and the listed site'],
            ['Allow all', 'autoplay=*', 'Every frame'],
            ['Browser default', 'not written', 'Mostly your origin only'],
          ],
        },
      },
      {
        h: 'The header alone is not enough for a frame',
        p: [
          'An embedded video call needs two permissions. The header must include the origin of the call service, and the iframe itself needs allow="camera; microphone". Choose the output "iframe allow attribute" for the second part. The visitor is still asked before the camera starts; the policy only decides whether the question may appear.',
        ],
      },
    ],
    steps: [
      'List foreign sites you embed under "Trusted origins".',
      'Set Camera, Microphone, Location and the rest to block, own site, origins or all.',
      'Leave features you do not know on "Browser default".',
      'Copy the line for your server and check maps, players and payment forms once.',
    ],
    faq: [
      { q: 'What is the difference to Feature-Policy?', a: 'Feature-Policy is the old name with another syntax. Permissions-Policy uses lists in brackets, for example camera=(), and is what current Chromium browsers read.' },
      { q: 'Is geolocation=() a problem for my store finder?', a: 'Yes, it stops the "near me" button without any question to the visitor. Set Location to "This site only" if your pages use it.' },
    ],
  },
  'security-headers-generator': {
    more: [
      {
        h: 'Which header stops what',
        table: {
          head: ['Header', 'Protects against', 'Usual value'],
          rows: [
            ['Strict-Transport-Security', 'Fallback to HTTP', 'max-age=31536000; includeSubDomains'],
            ['Content-Security-Policy', 'Injected scripts', 'own policy per site'],
            ['X-Content-Type-Options', 'Files read as another type', 'nosniff'],
            ['X-Frame-Options', 'Your page in a foreign frame', 'SAMEORIGIN'],
            ['Referrer-Policy', 'Full addresses sent to other sites', 'strict-origin-when-cross-origin'],
            ['Permissions-Policy', 'Unwanted camera or location access', 'camera=(), microphone=(), geolocation=()'],
          ],
        },
      },
      {
        h: 'Settings that often break something',
        p: [
          'Cross-Origin-Opener-Policy: same-origin cuts the link to login and payment pop-ups; take same-origin-allow-popups for those. The preload option of HSTS puts your domain on a list inside browsers, and removal takes months. X-XSS-Protection is missing on purpose, since browsers have dropped it.',
        ],
      },
    ],
    steps: [
      'Select your server or host under "Output format".',
      'Begin with HSTS at "5 minutes (first test)".',
      'Keep nosniff and Referrer-Policy as they are; they suit nearly every site.',
      'Add the block, then confirm the result with curl -I on your address.',
    ],
    faq: [
      { q: 'Is HSTS safe to turn on right away?', a: 'Start with 5 minutes, check that every page and subdomain works over HTTPS, then raise it to a year. Browsers remember the value, so a long one cannot be withdrawn quickly.' },
      { q: 'Do security headers help with Google ranking?', a: 'Not directly. HTTPS is a small signal, the other headers are not. They protect visitors and are asked for in many security audits.' },
    ],
  },
  'set-cookie-parser': {
    more: [
      {
        h: 'SameSite Strict, Lax and None',
        table: {
          head: ['Situation', 'Strict', 'Lax', 'None'],
          rows: [
            ['Click inside your site', 'sent', 'sent', 'sent'],
            ['Link from an email or another site', 'not sent', 'sent', 'sent'],
            ['Form POST from another site', 'not sent', 'not sent', 'sent'],
            ['Your page in an iframe elsewhere', 'not sent', 'not sent', 'sent, if the browser allows it'],
            ['Needs Secure', 'no', 'no', 'yes'],
          ],
        },
      },
      {
        h: 'A safe line for a session cookie',
        p: [
          'Set-Cookie: __Host-session=…; Path=/; Secure; HttpOnly; SameSite=Lax. The prefix __Host- makes the browser refuse the cookie if somebody drops Secure, changes the path or adds a Domain. Leave out Max-Age to end the session with the browser. To delete a cookie, send it again with the same name, path and domain and Max-Age=0.',
        ],
      },
    ],
    steps: [
      'Copy the Set-Cookie lines from the response headers, one per line.',
      'Check "Sent to" and Path to see which pages receive the cookie.',
      'Work through the warnings below each cookie.',
      'Change the server code and paste the new header to test it again.',
    ],
    faq: [
      { q: 'Why does my SameSite=None cookie disappear?', a: 'Browsers reject SameSite=None unless the cookie also has Secure and is set over HTTPS.' },
      { q: 'What wins, Expires or Max-Age?', a: 'Max-Age, if both are present. Expires depends on the clock of the visitor, while Max-Age counts seconds from the moment the cookie arrives.' },
    ],
  },
  'diff-patch-viewer': {
    more: [
      {
        h: 'How to read a unified diff',
        table: {
          head: ['Line in the patch', 'Meaning'],
          rows: [
            ['--- a/src/price.ts', 'Old version of the file'],
            ['+++ b/src/price.ts', 'New version of the file'],
            ['@@ -1,8 +1,9 @@', '8 lines from line 1 before, 9 lines from line 1 after'],
            ['- return amount', 'Line removed'],
            ['+ return total', 'Line added'],
            ['line with a space in front', 'Unchanged, shown for orientation'],
            ['new file mode 100644', 'File did not exist before'],
            ['\\ No newline at end of file', 'The last line has no line break'],
          ],
        },
      },
      {
        h: 'Where patches come from',
        p: [
          'git diff > change.patch saves your uncommitted work, git diff main...feature a whole branch. On GitHub add .diff or .patch to the address of a pull request to get the raw text. Apply a patch with git apply, and test it first with git apply --check.',
        ],
      },
    ],
    steps: [
      'Paste the patch or load it with Open.',
      'Switch View between "Side by side" and "Single column".',
      'Use the added and removed counts beside each file to find the big changes.',
      'Read hunks from top to bottom; line numbers on the left are old, on the right new.',
    ],
    faq: [
      { q: 'I have two files, not a patch. Can I use this?', a: 'Use the Diff Checker for that. This viewer displays a finished patch, for example from a pull request or an email.' },
      { q: 'Why do all lines show as changed?', a: 'Usually the line endings differ, CRLF from Windows against LF. Create the patch again with git diff --ignore-space-at-eol.' },
    ],
  },
  'log-parser': {
    more: [
      {
        h: 'Fields of an access log line',
        p: [
          'The Combined format of Nginx and Apache writes nine values in a fixed order.',
        ],
        table: {
          head: ['Part', 'Example'],
          rows: [
            ['Address of the visitor', '203.0.113.7'],
            ['Identity and login', '- -'],
            ['Time with zone', '[24/Dec/2026:10:12:01 +0530]'],
            ['Request', '"GET /old-page HTTP/1.1"'],
            ['Status', '404'],
            ['Bytes sent', '312'],
            ['Referrer', '"https://blog.example.org/links"'],
            ['User agent', '"Mozilla/5.0 (iPhone; …)"'],
          ],
        },
      },
      {
        h: 'What to look for first',
        p: [
          '404 lines with a referrer are broken links you can redirect. Many hits on /wp-login.php or /.env come from scanners and are normal noise, even if you do not run WordPress. A block of 499 or 504 on one path points to a slow page. On most servers the file is /var/log/nginx/access.log or /var/log/apache2/access.log.',
        ],
      },
    ],
    steps: [
      'Open the .log or .gz file, or paste some lines.',
      'Tick "Hide bots" to see human visits only.',
      'Choose "4xx client errors" or "5xx server errors" and sort out the top paths.',
      'Filter by an address or path, then save those rows with CSV.',
    ],
    faq: [
      { q: 'Are my logs uploaded?', a: 'No. They contain IP addresses of your visitors, so the file is read and analyzed only in your browser.' },
      { q: 'Can a visitor fake the Googlebot name?', a: 'Yes, the user agent is free text. Look up the address with host 66.249.66.1: a real one ends in googlebot.com or google.com, and that name leads back to the same address.' },
    ],
  },
  'css-units-reference': {
    more: [
      {
        h: 'PX to REM table (16px root)',
        p: [
          'Divide the pixels by the root size: 24 / 16 = 1.5rem. One point is 1.333 pixels, which gives the last column.',
        ],
        table: {
          head: ['px', 'rem', 'pt'],
          rows: [
            ['8', '0.5', '6'],
            ['10', '0.625', '7.5'],
            ['12', '0.75', '9'],
            ['14', '0.875', '10.5'],
            ['16', '1', '12'],
            ['18', '1.125', '13.5'],
            ['20', '1.25', '15'],
            ['24', '1.5', '18'],
            ['32', '2', '24'],
            ['48', '3', '36'],
            ['64', '4', '48'],
          ],
        },
      },
      {
        h: 'Which unit for what',
        p: [
          'Use rem for text and spacing, so that a visitor who sets larger letters in the browser gets them. Use px for borders and shadows. Take % or fr for columns, ch for the length of a text line and dvh for a full-height screen on phones, where 100vh reaches below the address bar.',
        ],
      },
    ],
    steps: [
      'Enter a Value and its Unit in the Convert panel.',
      'Set "Root font size (px)" if your site changes it, for example to 10.',
      'Adjust the viewport fields before you convert vw or vh.',
      'Copy a row, or search the list below for units such as cqi or lh.',
    ],
    faq: [
      { q: 'What is the difference between em and rem?', a: 'rem always refers to the font size of the html element, em to that of the element itself, so em values add up when elements are nested.' },
      { q: 'Why do some sites set html to 62.5%?', a: '62.5% of 16px is 10px, so 1.6rem means 16px and the sums get easy. The drawback: every text without its own size becomes tiny, so body needs font-size: 1.6rem.' },
    ],
  },
  'docker-cheatsheet': {
    title: 'Docker Commands Cheat Sheet',
    more: [
      {
        h: 'Docker errors and the command that helps',
        table: {
          head: ['Message', 'What to do'],
          rows: [
            ['port is already allocated', 'docker ps, stop the other container, or publish on -p 8081:80'],
            ['Cannot connect to the Docker daemon', 'Start Docker Desktop, or sudo systemctl start docker'],
            ['permission denied … docker.sock', 'sudo usermod -aG docker $USER, then log in again'],
            ['no space left on device', 'docker system df, then docker system prune'],
            ['exec format error', 'Image for another processor: build with --platform linux/amd64'],
            ['container name is already in use', 'docker rm web, or choose another --name'],
          ],
        },
      },
      {
        h: 'Why a container stops at once',
        p: [
          'A container lives as long as its main process. If that ends, the container shows Exited in docker ps -a. Read docker logs web first. Exit code 137 means it was killed, often for lack of memory, 127 that the command was not found, and 0 that it had nothing left to do.',
        ],
      },
    ],
    steps: [
      'Search for the job, for example logs, volume or prune.',
      'Limit the list with a group such as "Clean up" or Compose.',
      'Click a line to copy it, and put your container name in place of web.',
      'Export the visible entries with CSV for your own notes.',
    ],
    faq: [
      { q: 'Does docker compose down delete my data?', a: 'No, named volumes stay. Only docker compose down -v removes them, and that cannot be undone.' },
      { q: 'What is the difference between an image and a container?', a: 'An image is the finished package on disk. A container is a running copy of it with its own changes. You can start many containers from one image, and removing one does not touch the image.' },
    ],
  },
  'html-tag-reference': {
    more: [
      {
        h: 'HTML tags that are often mixed up',
        table: {
          head: ['Tags', 'Difference'],
          rows: [
            ['strong / b', 'strong marks importance, b only looks bold'],
            ['em / i', 'em stresses a word, i is for names or foreign terms'],
            ['a / button', 'a goes to an address, button does something here'],
            ['ul / ol / dl', 'Bullets, numbers, terms with explanations'],
            ['th / td', 'Heading cell and data cell'],
            ['figure / img', 'figure holds the picture with its caption'],
            ['del / s', 'Removed text and text no longer valid, such as an old price'],
            ['input / textarea', 'One line and several lines'],
          ],
        },
      },
      {
        h: 'Elements that have no closing tag',
        p: [
          'br, hr, img, input, link, meta, source, track, area, base, col, embed and wbr stand alone. Writing <br /> is allowed but the slash does nothing. A div or script always needs its end: with <script src="a.js" /> the browser treats the rest of the page as script text and shows nothing.',
        ],
      },
    ],
    steps: [
      'Search by purpose, for example caption, form or list.',
      'Choose a group such as Tables or Media to see related elements together.',
      'Check Outdated for tags like center or font and their replacement.',
      'Click a tag to copy it into your editor.',
    ],
    faq: [
      { q: 'When should I use section, article or div?', a: 'Use article for content that makes sense by itself, section for a part with its own heading and div when no element with a meaning fits.' },
      { q: 'Which HTML tags matter for search engines?', a: 'title, h1 to h3, a with clear link text, and img with alt carry the most information. main, nav and article help machines to tell content from menus.' },
    ],
  },
  'linux-command-reference': {
    more: [
      {
        h: 'Windows commands and their Linux names',
        table: {
          head: ['Task', 'Windows (cmd)', 'Linux'],
          rows: [
            ['List files', 'dir', 'ls -l'],
            ['Copy', 'copy a.txt b.txt', 'cp a.txt b.txt'],
            ['Move or rename', 'move, ren', 'mv'],
            ['Delete a file', 'del a.txt', 'rm a.txt'],
            ['Show a text file', 'type a.txt', 'cat a.txt'],
            ['Search in text', 'findstr word a.txt', 'grep word a.txt'],
            ['Clear the screen', 'cls', 'clear'],
            ['Network address', 'ipconfig', 'ip addr'],
            ['Running programs', 'tasklist', 'ps aux'],
            ['End a program', 'taskkill /PID 123', 'kill 123'],
          ],
        },
      },
      {
        h: 'Three habits that prevent damage',
        p: [
          'Test a pattern with ls before you give it to rm, because there is no recycle bin. Put quotes around names with spaces: rm "old file.txt". File names are case-sensitive, so Report.pdf and report.pdf can lie side by side. When you see "Permission denied", check ls -l before you reach for sudo.',
        ],
      },
    ],
    steps: [
      'Type what you want to do, such as disk, port or replace.',
      'Pick a group, for example Archives or Permissions.',
      'Click the command to copy it and change the names in it.',
      'Read its manual with man or --help before you run it as root.',
    ],
    faq: [
      { q: 'Does sed -i work on macOS?', a: "With a small change: macOS expects a backup suffix after -i, so write sed -i '' 's/old/new/g' file.txt." },
      { q: 'How do I stop a command that hangs?', a: 'Press Ctrl+C. If it ignores that, press Ctrl+Z and run kill -9 %1. To leave man or less, press q.' },
    ],
  },
  'port-number-reference': {
    more: [
      {
        h: 'Find and free a port that is in use',
        p: [
          '"Address already in use" or EADDRINUSE means that another program holds the port. Here for port 3000:',
        ],
        table: {
          head: ['System', 'Find the process', 'End it'],
          rows: [
            ['Windows', 'netstat -ano | findstr :3000', 'taskkill /PID 1234 /F'],
            ['macOS', 'lsof -i :3000', 'kill 1234'],
            ['Linux', 'ss -tulpn | grep :3000', 'kill 1234'],
          ],
        },
      },
      {
        h: 'Port ranges',
        p: [
          '0 to 1023 belong to well-known services, and on Linux only root may open them by default. 1024 to 49151 are registered for applications such as MySQL on 3306. 49152 to 65535 are temporary ports that your computer uses for outgoing connections. For a test server take a free number between 3000 and 9000, and keep database ports closed to the internet.',
        ],
      },
    ],
    steps: [
      'Search for a number such as 5432 or a service such as redis.',
      'Choose a group, for example Email or VPN, for an overview.',
      'Look at the ending: /tcp and /udp need separate firewall rules.',
      'Click the entry to copy the port, or save the table as CSV.',
    ],
    faq: [
      { q: 'Does an open port always mean this service is running?', a: 'No, any program can use any free port. The list shows the usual assignment; check with ss -tulpn on the machine itself.' },
      { q: 'Which port do I use for sending email?', a: '587 with STARTTLS or 465 with TLS from the start. Port 25 is for servers among themselves, and many providers block it for customers.' },
    ],
  },
  'regex-cheatsheet': {
    more: [
      {
        h: 'Regex for Indian numbers and codes',
        p: [
          'Each pattern checks the form only, not whether the number was really issued.',
        ],
        table: {
          head: ['What', 'Pattern', 'Example'],
          rows: [
            ['Mobile number', '^[6-9]\\d{9}$', '9876543210'],
            ['PIN code', '^[1-9]\\d{5}$', '560001'],
            ['PAN', '^[A-Z]{5}\\d{4}[A-Z]$', 'ABCDE1234F'],
            ['IFSC', '^[A-Z]{4}0[A-Z0-9]{6}$', 'SBIN0001234'],
            ['Aadhaar', '^[2-9]\\d{3}\\s?\\d{4}\\s?\\d{4}$', '2345 6789 0123'],
            ['Amount', '^\\d{1,3}(,\\d{2})*,\\d{3}$', '12,34,567'],
            ['Hindi text', '^[\\u0900-\\u097F\\s]+$', 'नमस्ते दुनिया'],
          ],
        },
      },
      {
        h: 'Signs that need a backslash',
        p: [
          'Outside square brackets these twelve have a meaning of their own: . * + ? ^ $ ( ) [ { | and the backslash. Write \\. for a real dot, otherwise ^192.168 also accepts 192x168. Inside [ ] only the closing bracket, the backslash, ^ at the start and - in the middle are special.',
        ],
      },
    ],
    steps: [
      'Search for the thing you want to match, such as digit or email.',
      'Open "Ready to use" for complete patterns.',
      'Click an entry to copy it.',
      'Try it on your own text in the Regex Tester before you put it into code.',
    ],
    faq: [
      { q: 'Why does .* match too much?', a: 'Quantifiers are greedy and take as much as they can. Add a question mark, .*?, to stop at the first possible end.' },
      { q: 'What is the difference between * and +?', a: 'a* also matches when there is no a at all, a+ needs at least one. That is why ^\\d*$ accepts an empty field and ^\\d+$ does not.' },
    ],
  },
  'sql-cheatsheet': {
    more: [
      {
        h: 'SQL order of execution',
        p: [
          'You write SELECT first, but the database runs it late. This explains why an alias from SELECT is unknown in WHERE in most databases but works in ORDER BY.',
        ],
        table: {
          head: ['Step', 'Clause', 'Does'],
          rows: [
            ['1', 'FROM, JOIN', 'Collects the rows'],
            ['2', 'WHERE', 'Drops single rows'],
            ['3', 'GROUP BY', 'Forms groups'],
            ['4', 'HAVING', 'Drops groups'],
            ['5', 'SELECT', 'Works out the columns'],
            ['6', 'DISTINCT', 'Removes duplicates'],
            ['7', 'ORDER BY', 'Sorts'],
            ['8', 'LIMIT', 'Cuts the list'],
          ],
        },
      },
      {
        h: 'Three results that surprise people',
        p: [
          'A condition on the right table in WHERE turns a LEFT JOIN into an inner one; move it into ON. COUNT(column) skips NULL, COUNT(*) does not. And NOT IN with a list that contains a single NULL returns no rows at all, so use NOT EXISTS there.',
        ],
      },
    ],
    steps: [
      'Look for a keyword or a task, for example join or running total.',
      'Use the groups to browse, such as "Window functions".',
      'Copy a line with a click and change table and column names.',
      'Run UPDATE and DELETE as a SELECT first to see which rows they hit.',
    ],
    faq: [
      { q: 'What is the difference between WHERE and HAVING?', a: 'WHERE filters rows before they are grouped, HAVING filters the groups afterwards and can use COUNT or SUM.' },
      { q: 'What is the difference between DELETE, TRUNCATE and DROP?', a: 'DELETE removes chosen rows, TRUNCATE empties the whole table quickly, and DROP removes the table itself with its structure.' },
    ],
  },
  'user-agent-list': {
    more: [
      {
        h: 'Parts of a user agent string',
        table: {
          head: ['Part', 'Meaning'],
          rows: [
            ['Mozilla/5.0', 'Kept for history, every browser sends it'],
            ['Windows NT 10.0; Win64; x64', 'System, fixed for Windows 10 and 11'],
            ['AppleWebKit/537.36 (KHTML, like Gecko)', 'Engine name, frozen in Chrome'],
            ['Chrome/159.0.0.0', 'Main version, the rest is always zero'],
            ['Mobile', 'Phone; tablets with Android leave it out'],
            ['Safari/537.36', 'Also sent by Chrome and Edge'],
            ['Edg/159.0.0.0', 'Marks Edge'],
          ],
        },
      },
      {
        h: 'Blocking AI crawlers in robots.txt',
        p: [
          'Use the short name, not the whole string: User-agent: GPTBot and below it Disallow: /. GPTBot, ClaudeBot and CCBot collect pages for training. OAI-SearchBot finds pages for answers with links, so blocking it can cost visitors. Google-Extended is only a name for robots.txt and never appears in a log, because Googlebot does the fetching.',
        ],
      },
    ],
    steps: [
      'Set the current "Chrome and Edge version" and the Firefox version.',
      'Search for iphone, googlebot or curl.',
      'Click a string and paste it into the device settings of your browser tools.',
      'For a test in the terminal use curl -A "…" with the copied text.',
    ],
    faq: [
      { q: 'Why does Windows 11 show as Windows NT 10.0?', a: 'Browsers froze that part of the string. It cannot tell Windows 10 and 11 apart; only client hints can.' },
      { q: 'Should my website detect browsers by user agent?', a: 'Better not. Strings are frozen or faked. Test for the feature you need, for example with @supports in CSS, and keep the user agent for statistics.' },
    ],
  },
  'vim-cheatsheet': {
    more: [
      {
        h: 'How Vim commands combine',
        p: [
          'Most edits are an action plus a target. A number in front repeats: 3dd deletes three lines.',
        ],
        table: {
          head: ['Keys', 'Action + target', 'Result'],
          rows: [
            ['dw', 'delete + word', 'Removes up to the next word'],
            ['d$', 'delete + end of line', 'Clears the rest of the line'],
            ['ciw', 'change + inner word', 'Replaces the word under the cursor'],
            ['ci"', 'change + inside quotes', 'New text between the quotes'],
            ['dt,', 'delete + up to comma', 'Stops before the comma'],
            ['yap', 'copy + a paragraph', 'Copies the paragraph'],
            ['>ip', 'indent + inner paragraph', 'Moves the block right'],
            ['gUiw', 'capitals + inner word', 'WORD in capitals'],
          ],
        },
      },
      {
        h: 'Getting out of trouble',
        p: [
          'If letters do odd things, press Esc: you were in another mode. u undoes, Ctrl+r repeats what was undone. After Ctrl+s the terminal looks frozen; Ctrl+q releases it. Before you paste code with the mouse, type :set paste, and :set nopaste afterwards.',
        ],
      },
    ],
    steps: [
      'Search for the task, such as replace, copy or split.',
      'Pick a group like "Visual mode" or Settings to learn one topic at a time.',
      'Click a row to copy a longer command such as :%s/old/new/g.',
      'Save the list with CSV and print it for your desk.',
    ],
    faq: [
      { q: 'How do I quit Vim?', a: 'Press Esc, type :q! and press Enter to leave without saving, or :wq to save and quit.' },
      { q: 'How do I replace a word in the whole file?', a: 'Type :%s/old/new/g and press Enter. Add c at the end, :%s/old/new/gc, to confirm each place.' },
    ],
  },
  'breadcrumb-schema-generator': {
    more: [
      {
        h: 'Breadcrumb rules for each field',
        p: [
          'The markup is a numbered list with one entry per level.',
        ],
        table: {
          head: ['Field', 'Rule', 'Example'],
          rows: [
            ['position', 'Counts up from 1 without gaps', '1, 2, 3'],
            ['name', 'Short, as visitors see it', 'Shoes'],
            ['item', 'Full address with https://', 'https://www.example.com/shoes/'],
            ['last level', 'Name only is enough', 'Running shoes'],
          ],
        },
      },
      {
        h: 'Messages in Search Console',
        p: [
          '"Missing field item" points to a middle level without an address. "Either name or item.name should be specified" means an empty label, often a category without a title in the shop system. Describe the usual path through your site, not the folders of the address: a product at /p/1234 can still sit under Home, Shoes, Running shoes. Google shows the trail in desktop results; on phones only the domain has been shown since January 2025.',
        ],
      },
    ],
    steps: [
      'Enter Name and URL for each level, starting with Home.',
      'Press "Add level" for deeper pages and leave the last URL empty if you like.',
      'Untick "Also create visible HTML navigation" if your theme already shows a trail.',
      'Paste the code into the page and test one address with the Rich Results Test.',
    ],
    faq: [
      { q: 'Does the last breadcrumb need a URL?', a: 'No. The last level is the page itself, so Google lets you leave out its address.' },
      { q: 'Does the home page need breadcrumb markup?', a: 'No. It has no level above it, and Google needs at least two. Add it to categories, products and articles.' },
    ],
  },
  'canonical-tag-generator': {
    more: [
      {
        h: 'Addresses before and after cleaning',
        p: [
          'Made with "Always www", "Remove tracking parameters" and trailing slash set to Remove. The part after # is always cut, because servers never receive it, while the colour stays, since it changes what the page shows.',
        ],
        table: {
          head: ['Address found', 'Canonical'],
          rows: [
            ['http://example.com/shoes/?utm_source=mail&gclid=1&color=red', 'https://www.example.com/shoes?color=red'],
            ['https://www.example.com/Shoes#top', 'https://www.example.com/Shoes'],
            ['https://example.com/?fbclid=2', 'https://www.example.com/'],
          ],
        },
      },
      {
        h: 'Look twice at these',
        p: [
          'Shoes and shoes remain two addresses, since many servers treat capitals as different. Page 2 of a list should name itself, not page 1, or its products may drop out of the index. Do not combine a canonical to another page with noindex. For Google the tag is a strong hint, not an order: if internal links and the sitemap use another version, it may choose that one.',
        ],
      },
    ],
    steps: [
      'Paste one full address per line, https:// included.',
      'Decide on one form for www and "Trailing slash" and use it everywhere.',
      'Keep parameters that change the content, such as a colour or page number.',
      'Place the tag in the head of each page, or send the "HTTP header" version for PDFs.',
    ],
    faq: [
      { q: 'Should a page point to itself?', a: 'Yes, a self-referencing canonical is recommended. It protects the page when someone links to it with extra parameters.' },
      { q: 'Canonical or 301 redirect?', a: 'Redirect when nobody needs the old address. Use a canonical when both must stay reachable, such as a print view or a link with a filter.' },
    ],
  },
  'faq-schema-generator': {
    more: [
      {
        h: 'What belongs in FAQPage markup',
        table: {
          head: ['Good', 'Not suitable'],
          rows: [
            ['Questions your team answers', 'Questions from users with many answers (use QAPage)'],
            ['The full answer', 'A teaser that ends with "read more"'],
            ['Text that is visible on this page', 'Answers that stand on another page'],
            ['One set per page', 'The same set copied to every page'],
            ['Plain information', 'Advertising lines'],
          ],
        },
      },
      {
        h: 'Writing answers that work on their own',
        p: [
          'Put the answer into the first sentence and the details after it. "Yes, within 30 days, if the tag is still on" is better than a paragraph about your values. Use the words of your customers, which you find in emails, chats and the search box of your shop. Voice assistants and chat systems often quote only one or two sentences, so keep each answer under about 50 words.',
        ],
      },
    ],
    steps: [
      'Write a Question and its Answer in each row.',
      'Press "Add question" for more, or remove a row you do not need.',
      'Tick "Also create visible HTML (details / summary)" if the page has no list yet.',
      'Paste the code and compare the answers with the visible text after every change.',
    ],
    faq: [
      { q: 'Do FAQ results still appear in Google?', a: 'No. Google limited them to government and health websites in August 2023 and stopped showing them in May 2026. The markup is still valid schema.org data that other systems may read.' },
      { q: 'How many questions should I add?', a: 'As many as people really ask, usually three to eight. There is no minimum for valid markup, one question is enough.' },
    ],
  },
  'hreflang-generator': {
    more: [
      {
        h: 'Hreflang codes: right and wrong',
        table: {
          head: ['For', 'Right', 'Wrong'],
          rows: [
            ['English, all countries', 'en', 'eng'],
            ['English in India', 'en-IN', 'in-EN'],
            ['Hindi in India', 'hi-IN', 'hi_IND'],
            ['Tamil', 'ta', 'tm'],
            ['English in Britain', 'en-GB', 'en-UK'],
            ['Portuguese in Brazil', 'pt-BR', 'br'],
            ['Chinese, simplified', 'zh-Hans', 'zh-CH, which is Switzerland'],
            ['Everyone else', 'x-default', 'default'],
          ],
        },
      },
      {
        h: 'When you need it',
        p: [
          'Hreflang helps when the same page exists in two languages, or in one language for two countries with other prices. A country without a language, such as IN alone, is not possible. Every version keeps a canonical that points to itself; if the Hindi page names the English one as canonical, Google drops the Hindi page and ignores the pair. Changes show only after all pages of the set have been crawled again.',
        ],
      },
    ],
    steps: [
      'Add one row per version with its code and full address.',
      'Add a row x-default for a language chooser or your main version.',
      'Choose HTML for a few pages and Sitemap for many.',
      'Put the identical set on every page of the group.',
    ],
    faq: [
      { q: 'Why does Google ignore my hreflang tags?', a: 'The most common reason is a missing return link. Every version must list all versions, including itself.' },
      { q: 'Do I need hreflang for a site only in Hindi?', a: 'No. One language needs lang="hi" on the html element and nothing else. The tags are for sites with several versions of a page.' },
    ],
  },
  'local-business-schema': {
    more: [
      {
        h: 'Business types for Indian shops',
        p: [
          'The type is the word search engines read. If nothing fits, LocalBusiness is always correct.',
        ],
        table: {
          head: ['Your business', 'Choose'],
          rows: [
            ['Kirana or supermarket', 'GroceryStore'],
            ['Saree or garment shop', 'ClothingStore'],
            ['Mobile shop', 'ElectronicsStore'],
            ['Medical store', 'Pharmacy'],
            ['Clinic', 'MedicalClinic'],
            ['Dhaba, mess, tiffin with seating', 'Restaurant'],
            ['Sweet shop with bakery', 'Bakery'],
            ['Beauty parlour', 'BeautySalon'],
            ['Gym', 'HealthClub'],
            ['Property dealer', 'RealEstateAgent'],
            ['CA office', 'AccountingService'],
          ],
        },
      },
      {
        h: 'Lunch break and position',
        p: [
          'For a shop that closes at midday write two lines: Mon-Sat 10:00-13:30 and Mon-Sat 16:30-21:00. A day that is not listed counts as closed. Get latitude and longitude from Google Maps with a right click on your door, and keep at least five decimals.',
        ],
      },
    ],
    steps: [
      'Select the "Business type" and type the name as it stands on your sign.',
      'Fill in the address with PIN code and IN as country code.',
      'Write "Opening hours" line by line, for example Sat-Sun 10:00-14:00.',
      'Paste the code into the contact page and use the same details on Google Maps.',
    ],
    faq: [
      { q: 'I have several branches. What should I do?', a: 'Give each branch its own page with its own markup, including the address, phone number and hours of that branch.' },
      { q: 'Does this replace a Google Business Profile?', a: 'No. The profile puts you on the map, and the markup confirms the facts on your website. Name, address and phone should be the same in both.' },
    ],
  },
  'schema-markup-generator': {
    more: [
      {
        h: 'Which schema type for which page',
        table: {
          head: ['Page', 'Type', 'Needed for a rich result'],
          rows: [
            ['Blog post, news', 'Article', 'Nothing is mandatory; headline, image, author and date are advised'],
            ['Product page', 'Product', 'name, and a price or ratings'],
            ['Concert, workshop', 'Event', 'name, start date, location'],
            ['Cooking recipe', 'Recipe', 'name, image'],
            ['Shop or clinic', 'Local business', 'name, address'],
            ['Home page of a company', 'Organization', 'No fixed list; logo and url help'],
            ['Category path', 'Breadcrumb', 'At least two levels'],
          ],
        },
      },
      {
        h: 'Values that are often wrong',
        p: [
          'A price is written 1499.00 with INR as currency code, without the rupee sign and without commas. Event times need +05:30, otherwise the hour is unclear. Ratings must come from visitors and be visible on the page; invented stars can lead to a manual penalty. Dates must agree with the visible ones.',
        ],
      },
    ],
    steps: [
      'Pick a "Schema type"; the form changes with it.',
      'Replace every sample value, or clear the field to leave it out.',
      'Read the yellow notes, which name fields that Google asks for.',
      'Copy the script into the page and check it at validator.schema.org.',
    ],
    faq: [
      { q: 'Does schema markup guarantee a rich result?', a: 'No. It makes the page eligible. The search engine decides, and the marked-up content must be visible on the page.' },
      { q: 'Can one page have several schema blocks?', a: 'Yes. A product page often has Product and Breadcrumb side by side. Create them one after the other and paste both scripts.' },
    ],
  },
  'alt-text-checker': {
    more: [
      {
        h: 'Alt text examples',
        table: {
          head: ['Image', 'Weak', 'Better'],
          rows: [
            ['Shop photo', 'IMG_2041', 'Red silk saree with gold border'],
            ['Portrait', 'image of a woman', 'Dr. Asha Rao in her clinic'],
            ['Logo that links home', 'logo', 'Example Shop, home page'],
            ['Search icon in a button', 'magnifying glass', 'Search'],
            ['Chart', 'chart', 'Sales rose from 40 to 65 units between May and July'],
            ['Line under a heading', 'line', 'empty: alt=""'],
          ],
        },
      },
      {
        h: 'Finding the right words',
        p: [
          'Imagine you read the page to somebody on the phone: what would you say at this place? The same photo can need different texts. In a shop the colour and material count, in a news story the people and the event. Names of places and products belong in the text; a list of search words does not. For a diagram with many figures, put the numbers into a table and only the main point into alt.',
        ],
      },
    ],
    steps: [
      'Copy the page source, or the Elements panel for pages built by JavaScript.',
      'Paste it and look at the numbers for Problems and "Could be better".',
      'Tick "Show only images with a problem" for a work list.',
      'Save the CSV and hand it to whoever edits the pages.',
    ],
    faq: [
      { q: 'When should alt text be empty?', a: 'Use alt="" for purely decorative images, or when the text next to the image already says the same. Do not leave the attribute out.' },
      { q: 'Does alt text help images rank in Google?', a: 'It is one of the things Google uses to understand a picture, together with the text around it and the file name. Describe the image, and the right words come by themselves.' },
    ],
  },
  'heading-structure-checker': {
    more: [
      {
        h: 'A good heading outline',
        p: [
          'Each level belongs to the one above it. You may go back up any number of steps, but down only one at a time.',
        ],
        table: {
          head: ['Level', 'Example'],
          rows: [
            ['h1', 'Masala chai recipe'],
            ['h2', 'Ingredients'],
            ['h3', 'For the spice mix'],
            ['h2', 'Method'],
            ['h3', 'Boiling the milk'],
            ['h2', 'Questions about chai'],
          ],
        },
      },
      {
        h: 'Common causes of a broken outline',
        p: [
          'Page builders offer H3 or H4 as "small title", and people pick the level by its size. Choose the level for the meaning and set the size with CSS. Themes sometimes put the logo or a slider into a second h1. Labels such as "Share this" or "Menu" in the footer do not need to be headings. An empty h2 usually remains after someone deletes the text but not the block.',
        ],
      },
    ],
    steps: [
      'Open your page, press Ctrl+U and copy the source.',
      'Paste it and read the Outline like a table of contents.',
      'Fix the points under Checks, starting with a missing h1.',
      'Press Copy to keep the outline as text for a brief.',
    ],
    faq: [
      { q: 'Is more than one h1 an error?', a: 'It is allowed in HTML, but one h1 that names the page is clearer for everyone, so the checker reports it as a warning.' },
      { q: 'Should the h1 be the same as the title tag?', a: 'It may be, but it does not have to. The title can carry the brand and must fit into a search result, while the h1 can be longer. Both should name the same subject.' },
    ],
  },
  'html-accessibility-checker': {
    more: [
      {
        h: 'Frequent accessibility errors and the fix',
        table: {
          head: ['Problem', 'WCAG', 'Fix'],
          rows: [
            ['No language on html', '3.1.1', 'lang="en" or lang="hi"'],
            ['Image without alt', '1.1.1', 'alt text, or alt="" for decoration'],
            ['Zoom blocked', '1.4.4', 'Remove user-scalable=no'],
            ['Icon button without a name', '4.1.2', 'aria-label="Menu"'],
            ['Field without label', '1.3.1', '<label for="email">'],
            ['iframe without title', '4.1.2', 'title="Map of our shop"'],
            ['onclick on a div', '2.1.1', 'Use a button'],
            ['Link called "Read more"', '2.4.4', 'Read more about delivery'],
          ],
        },
      },
      {
        h: 'Five minutes of testing by hand',
        p: [
          'Put the mouse away and press Tab through the page: you must always see where you are and reach every button. Zoom to 200 percent and look for text that is cut off. Check grey text for a contrast of at least 4.5 to 1. Then turn on VoiceOver or TalkBack and listen to your order form once.',
        ],
      },
    ],
    steps: [
      'Paste the whole document from <!doctype html> on, so that page rules run too.',
      'Work through Errors first, then Warnings.',
      'Search your template for the code shown below each message.',
      'Save the "Report (CSV)" and run the check again after the changes.',
    ],
    faq: [
      { q: 'Is my page accessible when no problems are found?', a: 'Not necessarily. Automatic checks find only part of the barriers. Also test with the keyboard and a screen reader, and check color contrast.' },
      { q: 'What do the levels A, AA and AAA mean?', a: 'They are steps of the WCAG guidelines. A removes the worst barriers, AA is the level that most laws and contracts name, AAA is meant for special cases.' },
    ],
  },
  'html-link-extractor': {
    more: [
      {
        h: 'What the rel values mean',
        table: {
          head: ['rel', 'Meaning'],
          rows: [
            ['nofollow', 'No recommendation for search engines'],
            ['sponsored', 'Paid or affiliate link'],
            ['ugc', 'Written by users, such as comments'],
            ['noopener', 'New tab cannot control your page'],
            ['noreferrer', 'Target does not see where the click came from'],
            ['me', 'Another profile of the same person'],
          ],
        },
      },
      {
        h: 'Uses for a link list',
        p: [
          'Before a redesign, save the internal links and test afterwards that each still answers. In a guest article, look for links that were added later. Check that affiliate links carry sponsored. Rows with "(no text)" are images or icons without a name, which screen readers cannot announce. Links like https://www.example.com/bags/#top are jumps inside the page and need no test.',
        ],
      },
    ],
    steps: [
      'Paste the page source or open the saved .html file.',
      'Enter the "Page address" so that /contact becomes a complete link.',
      'Choose Internal or External under Show.',
      'Copy "Addresses only" for another program, or take the CSV with text and rel.',
    ],
    faq: [
      { q: 'Why are some links from the page missing?', a: 'Links added later by JavaScript are not in the page source. Copy the rendered HTML from the Elements panel of your browser tools instead.' },
      { q: 'Does the tool test for broken links?', a: 'No, it reads the code and calls no address. Paste the list into a link checker, or test single ones with curl -I and look for 404.' },
    ],
  },
  'html-table-to-csv': {
    title: 'HTML Table to CSV and Excel Converter',
    more: [
      {
        h: 'Merged cells, before and after',
        p: [
          'A cell with rowspan or colspan covers several fields. With "Repeat merged cells" on, its text appears in each of them, so you can sort and filter. With it off, the extra fields stay empty.',
        ],
        table: {
          head: ['HTML cell', 'Option on', 'Option off'],
          rows: [
            ['<th colspan="2">Name</th><th>Marks</th>', 'Name,Name,Marks', 'Name,,Marks'],
            ['<td>1,05,000</td>', '"1,05,000"', '"1,05,000"'],
            ['<td>He said "ok"</td>', '"He said ""ok"""', 'the same'],
          ],
        },
      },
      {
        h: 'Copying a table from a website',
        p: [
          'Right-click the table, choose Inspect, find the table element, and use Copy, "Copy outerHTML". That also works for tables which a script fills in. In Excel open the file through Data, "From Text/CSV" and set the column of phone or account numbers to Text. A double click on the file would cut a leading zero and round numbers longer than 15 digits.',
        ],
      },
    ],
    steps: [
      'Paste the HTML; a whole page is fine.',
      'Set "Table number" if the page has more than one.',
      'Pick the Separator your program expects.',
      'Check the preview under the text and download the file.',
    ],
    faq: [
      { q: 'Excel puts everything in one column. What can I do?', a: 'Many European versions of Excel expect semicolons. Choose the semicolon or tab separator and open the file again.' },
      { q: 'Can I paste the table straight into Google Sheets?', a: 'Yes. Choose Tab (TSV), copy the output and paste it into cell A1. Each value lands in its own cell.' },
    ],
  },
  'html-to-text': {
    title: 'HTML to Plain Text Converter',
    more: [
      {
        h: 'What each HTML element becomes',
        table: {
          head: ['HTML', 'Plain text'],
          rows: [
            ['<br>', 'New line'],
            ['<p>', 'Paragraph with a blank line'],
            ['<li> in a ul', '- Tomato soup'],
            ['<li> in an ol', '1. Dosa, 2. Biryani'],
            ['<a href="https://…/book">online</a>', 'online (https://…/book)'],
            ['<td>', 'Values with a tab between them'],
            ['<hr>', '----------'],
            ['&nbsp; and &#8377;', 'A space and ₹'],
            ['<img alt="Cat">', 'Left out, or its text with "Keep image alt text"'],
          ],
        },
      },
      {
        h: 'Plain-text part of an email',
        p: [
          'Mail programs without HTML, some watches and spam filters read this part. Keep the link addresses in it, tick "Headings in capitals" so that sections stand out, and delete lines that make sense only with pictures, such as "click the button". A line of about 70 characters is comfortable to read.',
        ],
      },
    ],
    steps: [
      'Paste the HTML of a page or newsletter.',
      'Untick "Keep link addresses" if you only want the words.',
      'Use "No blank lines" for text that goes into a table cell.',
      'Copy the text, or look at Words if you have a limit.',
    ],
    faq: [
      { q: 'Are scripts and styles removed too?', a: 'Yes. Scripts, styles, templates and the head of the page are dropped, and the pasted code is never run.' },
      { q: 'How do I get the text without copying the source?', a: 'For a normal page, mark it in the browser and paste with Ctrl+Shift+V. The converter helps when you only have the code, for example from a database or an email template.' },
    ],
  },
  'keyword-density-checker': {
    more: [
      {
        h: 'Keyword density formula with an example',
        p: [
          'Take "Chai recipe: this chai recipe needs ginger. A good chai recipe takes ten minutes, and the chai tastes best hot." It has 20 words.',
        ],
        table: {
          head: ['Term', 'Uses', 'Sum', 'Density'],
          rows: [
            ['chai', '4', '4 × 1 / 20', '20%'],
            ['recipe', '3', '3 × 1 / 20', '15%'],
            ['chai recipe', '3', '3 × 2 / 20', '30%'],
          ],
        },
      },
      {
        h: 'Why other tools show a different value',
        p: [
          'A phrase of two words fills two places in the text, so this checker multiplies by the length. Some tools only divide the uses by the total and would show 15% for "chai recipe". They may also count menus and footers when they load a page, or treat "recipes" as the same word. Here singular and plural are counted apart, which you see as bag and bags in the sample.',
        ],
      },
    ],
    steps: [
      'Paste your draft, or the HTML of a finished page.',
      'Type the main term into "Check a keyword or phrase".',
      'Switch "Phrase length" to 2 or 3 words to find repeated expressions.',
      'Replace terms at the top of the list where a synonym reads better.',
    ],
    faq: [
      { q: 'What is a good keyword density?', a: 'There is no target value. If a phrase is above about 3 to 5 percent, read the text aloud; it probably sounds repetitive.' },
      { q: 'Can too many keywords harm my page?', a: 'Yes. Google names keyword stuffing in its spam policies. A text that repeats a phrase in every sentence can rank lower, and readers leave it sooner.' },
    ],
  },
  'og-tag-preview': {
    more: [
      {
        h: 'Open Graph tags every page needs',
        table: {
          head: ['Tag', 'Content', 'Length or size'],
          rows: [
            ['og:title', 'Headline without the brand', 'up to about 70 characters'],
            ['og:description', 'One or two sentences', 'below 200 characters'],
            ['og:image', 'Full address with https://', '1200 × 630 pixels'],
            ['og:url', 'Clean address of the page', 'without utm parameters'],
            ['og:type', 'website or article', 'one word'],
            ['twitter:card', 'summary_large_image', 'one word'],
          ],
        },
      },
      {
        h: 'No picture in WhatsApp',
        p: [
          'WhatsApp needs the tags in the first part of the page source and an image that loads quickly; keep it below 600 KB as JPG or PNG. The address must open without a login and must not be blocked in robots.txt. An SVG does not work. Tags that JavaScript adds later are not seen, because the app reads only what the server sends.',
        ],
      },
    ],
    steps: [
      'Paste the source of the live page, not of your editor.',
      'Tick "Load the preview image from its web address" to see the picture.',
      'Go through Checks and add what is missing in the head.',
      'Test the public address once in a chat with yourself.',
    ],
    faq: [
      { q: 'I changed the tags but the old preview still shows. Why?', a: 'Apps keep previews for days. Use the sharing debugger of the platform to refresh it, or change the image file name.' },
      { q: 'Where can I refresh the preview on Facebook and LinkedIn?', a: 'Facebook has the Sharing Debugger with the button "Scrape Again", LinkedIn has the Post Inspector. For WhatsApp add ?v=2 to the link, which counts as a new address.' },
    ],
  },
  'serp-snippet-preview': {
    more: [
      {
        h: 'Pixel limits used in the preview',
        p: [
          'The character counts are averages for normal text. A date in front of the description uses up part of its space, which you can see with "Show a date before the description".',
        ],
        table: {
          head: ['Part', 'Desktop', 'Mobile', 'Roughly'],
          rows: [
            ['Title', '580 px', '580 px', '50 to 60 characters'],
            ['Description', '920 px', '680 px', '145 or 105 characters'],
          ],
        },
      },
      {
        h: 'A title that is too long, shortened',
        p: [
          '"PM Kisan Beneficiary List 2026: Check Your Name, Status and Payment Date" measures 689 pixels and ends after "Status". The payment date, perhaps the reason for the click, is lost. "PM Kisan Status 2026: Name List and Payment Date" says the same in fewer words. Put the subject first, the detail second and the brand last. In the description, place the answer or the offer in the first 100 characters, because that part survives on a phone.',
        ],
      },
    ],
    steps: [
      'Enter Title, "Meta description" and the page address.',
      'Switch between Desktop and Mobile.',
      'Shorten the text until both widths say Good.',
      'Type a "Keyword to highlight" to see it in bold as in a real result.',
    ],
    faq: [
      { q: 'Why does the real result show another title?', a: 'Search engines may rewrite titles and descriptions when they think other text from the page fits the search better.' },
      { q: 'Does the meta description influence the ranking?', a: 'Not directly. It influences how many people click. If you leave it out, the search engine takes a passage from the page, which is often less clear.' },
    ],
  },
  'title-length-checker': {
    more: [
      {
        h: 'Width of letters in a page title',
        p: [
          'In 20px Arial, the size of desktop results, the letters differ by a factor of four.',
        ],
        table: {
          head: ['Character', 'Width each', '30 of them'],
          rows: [
            ['i, l', '4.4 px', '133 px'],
            ['t', '5.6 px', '167 px'],
            ['a, e, n, digits', '11.1 px', '334 px'],
            ['A', '13.3 px', '400 px'],
            ['M', '16.7 px', '500 px'],
            ['W', '18.9 px', '566 px'],
          ],
        },
      },
      {
        h: 'Same words, other width',
        p: [
          '"Running Shoes for Men and Women" needs 323 pixels. In capitals it needs 399, about a quarter more, without saying anything new. A brand at the end such as " | Example Shop" takes about 145 pixels, so test it with "Add to every title" and drop it where the space is short. Hindi titles are wider per sign as well, and vowel marks count as characters although they add little width.',
        ],
      },
    ],
    steps: [
      'Paste your titles, one per line, for example from a sitemap export.',
      'Leave the "Pixel limit" at 580 px or lower it to be safe.',
      'Write your brand into "Add to every title".',
      'Sort the rows marked "Too long" or Short out of the CSV and rewrite them.',
    ],
    faq: [
      { q: 'How long should a title be?', a: 'Around 580 pixels fit on desktop, which is usually 50 to 60 characters. Wide letters such as W or capitals use up the space faster.' },
      { q: 'Is it bad when Google cuts my title?', a: 'Not for the ranking, the full title is still read. But the visitor misses the end, so keep the important words in the first 40 characters.' },
    ],
  },
  'ads-txt-generator': {
    more: [
      {
        h: 'The four fields of an ads.txt line',
        p: [
          'google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0 is a complete AdSense line. Only the second value is yours.',
        ],
        table: {
          head: ['Field', 'Meaning', 'For AdSense'],
          rows: [
            ['1', 'Domain of the ad system', 'google.com'],
            ['2', 'Your account there', 'pub- and 16 digits'],
            ['3', 'DIRECT for your own account, RESELLER for a partner', 'DIRECT'],
            ['4', 'Certification ID, optional', 'f08c47fec0942fa0'],
          ],
        },
      },
      {
        h: '"Earnings at risk" in AdSense',
        p: [
          'This warning means that Google found no file, or no line with your number. Open yourdomain.in/ads.txt in a private window: you must see plain text, not a 404 page or your home page. Copy the ID from Account, then "Account information". With www and without www must lead to the same file.',
        ],
      },
    ],
    steps: [
      'Choose ads.txt for a website or app-ads.txt for an app.',
      'Enter your "Owner domain" without https://.',
      'Add a row for every network and copy its values from the network, not from a blog.',
      'Upload the file to the root folder and open its address once.',
    ],
    faq: [
      { q: 'Where do I upload the file?', a: 'To the root of your main domain, so that it opens at https://example.com/ads.txt. Changes can take a few days to be noticed.' },
      { q: 'Does Blogger need an ads.txt upload?', a: 'No upload. In Blogger open Settings, "Monetization", turn on the custom ads.txt and paste the lines there.' },
    ],
  },
  'app-manifest-generator': {
    more: [
      {
        h: 'Display modes of a web app',
        p: [
          'The value takes effect once the app is installed and opened from its icon.',
        ],
        table: {
          head: ['display', 'What the user sees'],
          rows: [
            ['standalone', 'Own window without address bar, like an app'],
            ['minimal-ui', 'As above with small buttons for back and reload'],
            ['fullscreen', 'No status bar either, for games'],
            ['browser', 'Normal tab; no install offer'],
          ],
        },
      },
      {
        h: 'Checklist when no install button appears',
        p: [
          'The site must run over HTTPS. The manifest has to be linked in the head and load without an error. Chrome wants a name, a start address, an icon of 192 pixels and one of 512, and a display mode other than browser. In Chrome open the developer tools, Application, Manifest: missing points are listed there. On an iPhone there is no offer at all; people use Share and "Add to Home Screen", and the apple-touch-icon is used as picture.',
        ],
      },
    ],
    steps: [
      'Enter "App name" and a "Short name" of up to about 12 characters.',
      'Set "Start URL" and the colours of your site.',
      'Give the paths of your PNG icons, the maskable one included.',
      'Upload the file and paste the lines under "Add to <head>" into every page.',
    ],
    faq: [
      { q: 'What is a maskable icon?', a: 'An icon with extra space around the logo. Android cuts it into a circle, square or other shape, so keep the important part inside the middle 80 percent.' },
      { q: 'Do I need a service worker as well?', a: 'Not for installing in current Chrome versions. You need one if the app should open without a connection.' },
    ],
  },
  'email-obfuscator': {
    more: [
      {
        h: 'The four methods side by side',
        table: {
          head: ['Method', 'Clickable', 'Copy works', 'Without JavaScript', 'Screen reader'],
          rows: [
            ['JavaScript', 'yes', 'yes', 'shows your notice', 'yes'],
            ['HTML entities', 'yes', 'yes', 'yes', 'yes'],
            ['Reversed with CSS', 'no', 'gives reversed text', 'yes', 'reads it backwards'],
            ['Plain words', 'no', 'has to be retyped', 'yes', 'yes'],
          ],
        },
      },
      {
        h: 'If spam already arrives',
        p: [
          'Hiding the address now does not remove it from lists that were sold before. Create a new one such as contact2027@ for the website, hide it, and let the old one run out. On WordPress check the author pages, the feed and old PDF files too, since an address in plain text there undoes the work. A form with a hidden trap field stops most simple robots.',
        ],
      },
    ],
    steps: [
      'Type the address, and a Subject if the mail should have one.',
      'Choose a Method; the note below the code names its limits.',
      'Fill in "Text when JavaScript is off", for example with a phone number.',
      'Paste the HTML and click the link once to test it.',
    ],
    faq: [
      { q: 'Which method is best?', a: 'The JavaScript method: the address is not in the source and the link still works. A bot that runs a full browser can still read it, so no method is perfect.' },
      { q: 'Is an address in a picture safe?', a: 'Robots that read text miss it, but people cannot copy or click it, and blind visitors get nothing unless the alt text repeats the address. The script method is kinder to users.' },
    ],
  },
  'humans-txt-generator': {
    more: [
      {
        h: 'humans.txt example and sections',
        p: [
          'The file has headings between /* and */ and simple "name: value" lines below. There is no strict standard, so extra sections are fine.',
        ],
        table: {
          head: ['Section', 'What people write', 'Example line'],
          rows: [
            ['TEAM', 'Role, name, website, town', 'Developer: Asha Rao'],
            ['THANKS', 'Testers, translators, open source projects', 'Everyone who tested the beta'],
            ['SITE', 'Date, languages, tools', 'Last update: 2026/12/25'],
          ],
        },
      },
      {
        h: 'Where you can see one',
        p: [
          'Open google.com/humans.txt in a browser: a few lines about the company and its jobs page. Agencies use the file as a signature when the client does not want a credit in the footer. Ask each person before you publish a name, and leave out version numbers of server software.',
        ],
      },
    ],
    steps: [
      'Add a row for each person with role, name, website and location.',
      'Write names or groups into "Thanks to", one per line.',
      'Fill in Languages, Standards, Components and Software as far as you want to share them.',
      'Save humans.txt in the web root and open it at yoursite.com/humans.txt.',
    ],
    faq: [
      { q: 'Does humans.txt help with search ranking?', a: 'No. It is only a nice way to give credit. Do not put private contact details in it, as anyone can read it.' },
      { q: 'Do browsers or robots read humans.txt?', a: 'No program depends on it. It is found by curious people and by a few browser extensions that show an icon when the file exists.' },
    ],
  },
  'iframe-generator': {
    more: [
      {
        h: 'Sandbox values and what they allow',
        p: [
          'An empty sandbox forbids everything. Add only what the embedded page needs, and test it after each step.',
        ],
        table: {
          head: ['Value', 'Allows'],
          rows: [
            ['allow-scripts', 'JavaScript'],
            ['allow-forms', 'Sending forms'],
            ['allow-same-origin', 'Its own cookies and storage'],
            ['allow-popups', 'Opening new windows'],
            ['allow-modals', 'alert and print'],
            ['allow-downloads', 'Saving files'],
          ],
        },
      },
      {
        h: 'Typical embeds',
        p: [
          'Video players and maps need allow-scripts and allow-same-origin together, or they stay black. That pair is safe for a foreign site but worthless for pages of your own domain. In Google Maps use Share, "Embed a map" and take the address from its src; the normal link from the address bar is refused. Lazy loading is good further down the page, but switch it off for a frame at the very top.',
        ],
      },
    ],
    steps: [
      'Enter the "Page to embed" and a Title that says what it shows.',
      'Set Width to 100% and a Height in pixels.',
      'Tick the sandbox rights one by one until the page works.',
      'Press "Load preview", then copy the HTML.',
    ],
    faq: [
      { q: 'Why does the frame stay empty?', a: 'Many sites forbid embedding with X-Frame-Options or the frame-ancestors rule. Only the owner of that site can change it.' },
      { q: 'Can an iframe adjust its height by itself?', a: 'Not on its own. The embedded page has to send its height with postMessage and your page has to set it. For videos use a fixed shape such as aspect-ratio: 16 / 9.' },
    ],
  },
  'mailto-link-generator': {
    more: [
      {
        h: 'Mailto parameters',
        p: [
          'The first one follows a question mark, all others an ampersand. In HTML the ampersand is written &amp;.',
        ],
        table: {
          head: ['Part', 'Example', 'Note'],
          rows: [
            ['Address', 'mailto:hello@example.com', 'Several with a comma'],
            ['subject', '?subject=Order%20123', '%20 is a space'],
            ['cc', '&cc=c@example.com', 'Visible to all'],
            ['bcc', '&bcc=b@example.com', 'Hidden from the others'],
            ['body', '&body=Hi%2C%0D%0AAsha', '%0D%0A is a new line'],
          ],
        },
      },
      {
        h: 'Limits you should know',
        p: [
          'A link cannot attach a file and cannot set bold text. Keep the complete address below about 2,000 characters, as some programs cut longer ones. The plus sign stays a plus in mail apps, so spaces must be %20. The text can be changed by the visitor before sending, so do not rely on an order number in it.',
        ],
      },
    ],
    steps: [
      'Enter one or more addresses under To, and Cc or Bcc if needed.',
      'Write Subject and Message as they should appear.',
      'Set the "Link text", best with the address itself or "Email us".',
      'Click "Try the link" before you copy the HTML.',
    ],
    faq: [
      { q: 'Why does nothing happen when I click a mailto link?', a: 'The device has no default email app. The Gmail link from the output works in the browser instead.' },
      { q: 'Which is better, a mailto link or a contact form?', a: 'The link is quick and leaves the visitor a copy in "Sent". A form works without an email app, can ask for fixed details and hides your address. Many sites offer both.' },
    ],
  },
  'picture-tag-generator': {
    more: [
      {
        h: 'Which file does the browser choose?',
        p: [
          'It multiplies the shown width by the pixel density of the screen and takes the next larger file. Example for widths 480, 800, 1200, 1600 and "Half on desktop, full on phones":',
        ],
        table: {
          head: ['Device', 'Shown width', 'Density', 'Needed', 'File'],
          rows: [
            ['Phone, 360 px', '360 px', '3', '1080 px', '1200'],
            ['Tablet, 768 px', '384 px', '2', '768 px', '800'],
            ['Laptop, 1440 px', '720 px', '1', '720 px', '800'],
            ['Laptop, 1440 px', '720 px', '2', '1440 px', '1600'],
          ],
        },
      },
      {
        h: 'Which widths to export',
        p: [
          'Four sizes with steps of about 1.5 are enough; more files save hardly any data. Never enlarge a photo beyond its original width. For the main picture at the top tick the "load first" option, which sets fetchpriority="high" and leaves out lazy loading, because that image decides your LCP value.',
        ],
      },
    ],
    steps: [
      'Set the "File name pattern" with {w} and {ext}.',
      'List the widths and tick AVIF or WebP.',
      'Enter the original size and choose the "Displayed size".',
      'Export every file from the list under the code, then paste the HTML.',
    ],
    faq: [
      { q: 'What does the sizes attribute do?', a: 'It tells the browser how wide the image will be shown before the CSS is loaded. Without it, the browser assumes the full screen width and often loads too large a file.' },
      { q: 'Do I still need a JPG when I have AVIF and WebP?', a: 'As a fallback for old browsers, email and image downloads it is still useful. The browser loads only one of the files, so the extra format costs visitors nothing.' },
    ],
  },
  'responsive-embed-generator': {
    more: [
      {
        h: 'Video height by aspect ratio',
        p: [
          'The padding value is height divided by width; older themes use it to hold the space.',
        ],
        table: {
          head: ['Shape', 'Padding', 'Height at 800 px', 'Height at 360 px'],
          rows: [
            ['16:9', '56.25%', '450 px', '203 px'],
            ['4:3', '75%', '600 px', '270 px'],
            ['1:1', '100%', '800 px', '360 px'],
            ['21:9', '42.86%', '343 px', '154 px'],
            ['9:16', '177.78%', '1,422 px', '640 px'],
          ],
        },
      },
      {
        h: 'Shorts and vertical videos',
        p: [
          'At full width a 9:16 video becomes taller than most screens. Set "Maximum width" to about 360 for them, which gives 640 pixels in height. A start time in the link is taken over: youtu.be/…?t=1m30s becomes start=90. "Video unavailable" inside the frame usually means that the owner has switched off embedding or that the video is private.',
        ],
      },
    ],
    steps: [
      'Paste a YouTube, Vimeo or other page address.',
      'Write a Title for screen readers.',
      'Choose the Shape and a "Maximum width".',
      'Use "Load preview" to test, then paste the code into an HTML block.',
    ],
    faq: [
      { q: 'Is privacy mode completely free of tracking?', a: 'No. It sets fewer cookies before playback, but the video company still receives the visitor’s IP address. You may still need consent.' },
      { q: 'Does an embedded video slow my page down?', a: 'Yes, a player loads several hundred kilobytes. Lazy loading, which the code includes, delays that until the visitor scrolls near it.' },
    ],
  },
  'security-txt-generator': {
    more: [
      {
        h: 'Fields of security.txt',
        table: {
          head: ['Field', 'Required', 'Example'],
          rows: [
            ['Contact', 'yes', 'mailto:security@example.com'],
            ['Expires', 'yes', '2027-11-20T23:59:59Z'],
            ['Encryption', 'no', 'Link to your PGP key'],
            ['Preferred-Languages', 'no', 'en, hi'],
            ['Canonical', 'no', 'https://www.example.com/.well-known/security.txt'],
            ['Policy', 'no', 'What testers may do'],
            ['Acknowledgments', 'no', 'Page that thanks finders'],
            ['Hiring', 'no', 'Open security jobs'],
          ],
        },
      },
      {
        h: 'Before you publish the file',
        p: [
          'Make sure that somebody reads the mailbox, and answer the first report within a few days. State in the policy which systems may be tested and what is off limits, such as customer data or load tests. Expect some mails that ask for money for trifles like a missing header; a friendly standard reply saves time. The file is no permission to attack and promises no reward unless you write one.',
        ],
      },
    ],
    steps: [
      'List your contacts, best one first; a form link works as well.',
      'Set Expires to a date within the next twelve months.',
      'Add the policy page and the languages your team reads.',
      'Save the file in the folder .well-known and open its address over HTTPS.',
    ],
    faq: [
      { q: 'Why must the file expire?', a: 'So nobody relies on outdated contacts. The standard recommends a date less than a year away; set a reminder to renew it.' },
      { q: 'Why does my server not show the .well-known folder?', a: 'Many servers block names that begin with a dot. Allow this one folder, which is also used for SSL certificates, in the Nginx or Apache rules.' },
    ],
  },
  'service-worker-generator': {
    more: [
      {
        h: 'Caching strategies compared',
        table: {
          head: ['Strategy', 'Order', 'Good for', 'Drawback'],
          rows: [
            ['Network first', 'Server, then cache', 'Pages, prices', 'Slow on a weak connection'],
            ['Cache first', 'Cache, then server', 'Images, fonts', 'Changes appear late'],
            ['Stale while revalidate', 'Cache now, update behind', 'CSS, JavaScript', 'First view after a change is old'],
            ['Do not cache', 'Server only', 'Cart, account', 'Nothing offline'],
          ],
        },
      },
      {
        h: 'Testing and removing a service worker',
        p: [
          'In Chrome open the developer tools, Application, "Service workers". Tick Offline and reload: your offline page must appear. "Update on reload" saves you from old files while you work. To get rid of a worker, deleting sw.js is not enough. Publish an sw.js that calls self.registration.unregister(), and leave it there for some weeks. Requests to other domains and POST requests pass through untouched in this script.',
        ],
      },
    ],
    steps: [
      'List the files that must be there offline, each with its exact path.',
      'Name your "Offline page" and create it.',
      'Choose a strategy for pages, for code and for images.',
      'Upload sw.js to the root, add the registration script, and raise the version with each release.',
    ],
    faq: [
      { q: 'Visitors still get the old version. Why?', a: 'Change the cache version with every release, and use network first for pages. Browsers check sw.js for changes when a page is opened.' },
      { q: 'Where must sw.js be placed?', a: 'In the root folder. A worker only controls pages in its own folder and below, so /js/sw.js would not see the home page.' },
    ],
  },
  'tel-link-generator': {
    more: [
      {
        h: 'Indian phone numbers as tel links',
        p: [
          'Leave out the 0 in front of an area code or mobile number once +91 is there.',
        ],
        table: {
          head: ['Number as printed', 'Link'],
          rows: [
            ['098765 43210', 'tel:+919876543210'],
            ['011-23456789 (Delhi)', 'tel:+911123456789'],
            ['98765 43210, extension 22', 'tel:+919876543210;ext=22'],
            ['1800 123 4567 (toll-free)', 'tel:18001234567, written by hand'],
            ['Emergency 112', 'tel:112, written by hand'],
          ],
        },
      },
      {
        h: 'Call, SMS and WhatsApp',
        p: [
          'Toll-free and emergency numbers work only inside India, so they get no country code. The generator always adds one; shorten the link yourself for these. A WhatsApp link looks different: https://wa.me/919876543210 without plus, spaces or zeros. On a computer a tel link opens an app such as FaceTime or Phone Link, or does nothing, so always show the number as text too.',
        ],
      },
    ],
    steps: [
      'Keep +91 or enter another "Country code".',
      'Type the number with or without spaces.',
      'Fill in "Link text" and, for an SMS link, the message.',
      'Press "Try the link" on a phone, then copy the HTML.',
    ],
    faq: [
      { q: 'Do I have to write the country code?', a: 'It is strongly recommended. Without it the call fails for visitors from other countries and for travellers.' },
      { q: 'How can I count clicks on the phone number?', a: 'Google Analytics does not record tel links by default. Set up a click trigger in Tag Manager for links that begin with tel: and send it as an event.' },
    ],
  },
  'birthday-invitation-maker': {
    title: 'Birthday Invitation Card Maker',
    more: [
      {
        h: 'Birthday invitation messages',
        table: {
          head: ['Occasion', 'Text you can use'],
          rows: [
            ['First birthday', 'Our little star turns one. Join us for cake and blessings.'],
            ['Child, 5 to 10', 'Games, cake and a treasure hunt. Bring your best dance move.'],
            ['18th', 'Eighteen at last. Dinner, music and old photos.'],
            ['50th', 'Fifty years, one big table. Your company is the best gift.'],
            ['Hindi', 'नन्हे कबीर के जन्मदिन पर आप सपरिवार सादर आमंत्रित हैं।'],
          ],
        },
      },
      {
        h: 'Which size to choose',
        p: [
          'For WhatsApp take "Phone screen (9:16)" and save the PNG, which fills the whole phone. For handing out at school, A6 with "Fill an A4 sheet" gives four cards from one page; 5 × 7 inch, A5 and 4 × 6 inch cards fit twice. Use paper of 200 gsm or more if your printer takes it. Name an end time for a children’s party, so that parents know when to come back.',
        ],
      },
    ],
    steps: [
      'Pick one of the four templates, or load a text under Wording.',
      'Enter the name, Age, date, time and Venue.',
      'Add an RSVP name with phone number, and a photo if you like.',
      'Choose the Size, then press PNG for the phone or "Download PDF" for print.',
    ],
    faq: [
      { q: 'Can I hide the age?', a: 'Yes. Clear the age field and the card shows the event title instead.' },
      { q: 'When should I send a birthday invitation?', a: 'About two weeks before a children’s party and three to four weeks before a big round birthday. A short reminder two days earlier helps with the food.' },
    ],
  },
  'event-invitation-maker': {
    title: 'Invitation Card Maker: Puja, Housewarming',
    more: [
      {
        h: 'Invitation wording for different events',
        table: {
          head: ['Event', 'Line for the card'],
          rows: [
            ['Griha pravesh', 'We are moving in. Please join the puja at 9 am and stay for lunch.'],
            ['Satyanarayan katha', 'आप सपरिवार पधारकर कथा श्रवण करें और प्रसाद ग्रहण करें।'],
            ['Naming ceremony', 'Come and hear the name we have chosen for our daughter.'],
            ['Shop opening', 'Doors open at 11 am. Tea, sweets and a first look inside.'],
            ['School function', 'Our students have prepared songs, a play and one surprise.'],
            ['Office event', 'Short talks, a demo and dinner. Please register by Friday.'],
          ],
        },
      },
      {
        h: 'Points people forget',
        p: [
          'Say whether food is served and whether children are welcome. Give a landmark besides the address, for example "behind the post office". For a QR code open the place in Google Maps, tap Share, copy the link and paste it into the field. Scan it once from the screen before you send the card to everybody.',
        ],
      },
    ],
    steps: [
      'Choose from the list "Start from an occasion" to load a text.',
      'Change "Event name", Description, Date, Time and Venue.',
      'Paste a map or registration link to get the QR code.',
      'Check the preview in all four templates and download your favourite.',
    ],
    faq: [
      { q: 'What should the QR code link to?', a: 'A map location or a registration form works best. The code holds the link itself, so it keeps working as long as that page exists.' },
      { q: 'How do I get a card in Hindi?', a: 'Choose "पूजा / कथा" in the occasion list, or type Hindi into any field. The Hindi text looks the same on every phone and printer, because it is stored as shapes in the PDF.' },
    ],
  },
  'thank-you-card-maker': {
    more: [
      {
        h: 'Thank you messages to copy',
        table: {
          head: ['For', 'Message'],
          rows: [
            ['Wedding gift', 'The dinner set was on our table on the very first Sunday. We thought of you with every bite.'],
            ['Teacher', 'You explained it a third time without a sigh. That is why I passed.'],
            ['Customer', 'Your order helps a family business. Write to us if anything is not right.'],
            ['Host', 'Your home, your food and your patience with our children: thank you for a lovely weekend.'],
            ['Doctor or nurse', 'You took time for our questions when we were worried.'],
          ],
        },
      },
      {
        h: 'What makes a card personal',
        p: [
          'Name the gift or the moment, say what it changed for you, and look ahead with one sentence, such as the next visit. Three lines are enough. For parcels, print A6 cards four to a sheet and leave the To field empty, so that you can write the name of the customer by hand.',
        ],
      },
    ],
    steps: [
      'Load a text under "Message ideas" or write your own.',
      'Fill in To and From, or clear them for a blank card.',
      'Choose Portrait or Landscape and a colour set.',
      'Pick "Fill an A4 sheet" to print several and cut along the lines.',
    ],
    faq: [
      { q: 'How many cards fit on one sheet?', a: 'Four A6 cards fit on A4. The count for your chosen size is shown under the preview.' },
      { q: 'How long after a wedding should thank-you cards go out?', a: 'Within two to three months is usual. If you send a phone image first, a printed card later is still welcome.' },
    ],
  },
  'wedding-invitation-maker': {
    title: 'Wedding Card Maker: Shaadi Invitation',
    more: [
      {
        h: 'Wedding invitation text in English and Hindi',
        table: {
          head: ['Part', 'English', 'Hindi'],
          rows: [
            ['Top line', 'With the blessings of our families', '॥ श्री गणेशाय नमः ॥'],
            ['Invitation', 'We request the pleasure of your company at the wedding of', 'के शुभ विवाह के अवसर पर आप सपरिवार सादर आमंत्रित हैं'],
            ['Parents', 'Son of Mrs Sunita and Mr Rajesh Kapoor', 'सुपुत्र श्रीमती सुनीता एवं श्री राजेश कपूर'],
            ['Functions', 'Haldi, Mehndi, Sangeet', 'हल्दी, मेहंदी, संगीत'],
            ['Hosts', 'Kapoor family', 'दर्शनाभिलाषी: कपूर परिवार'],
          ],
        },
      },
      {
        h: 'Check before you print',
        p: [
          'Let both families read the names aloud from the card, since spelling of grandparents and titles causes most reprints. Compare weekday and date. Order ten cards more than the list says. For a printing shop take the PDF, which has sharp text at every size, and ask whether they need extra margin for cutting. For WhatsApp the 9:16 image is easier to read than a photo of the printed card.',
        ],
      },
    ],
    steps: [
      'Type both first names and the parents.',
      'Load English or Hindi under Wording, and set "Labels and date" to the same language.',
      'Write haldi, sangeet and reception under "Other functions".',
      'Compare the four templates, then save the PDF for print or the PNG for phones.',
    ],
    faq: [
      { q: 'How do I add haldi, mehndi and sangeet?', a: 'Write one function per line in "Other functions", with a bar before the time: "Mehndi | 16 February, 4 pm".' },
      { q: 'When should wedding cards be sent?', a: 'Six to eight weeks before the date for guests who travel, three to four weeks for guests nearby. Send the phone image early so that people can book trains.' },
    ],
  },
  'cover-letter-builder': {
    title: 'Cover Letter Maker for Freshers and Jobs',
    more: [
      {
        h: 'What to write in each paragraph',
        table: {
          head: ['Paragraph', 'Task', 'Example'],
          rows: [
            ['First', 'Name the job and your strongest fact', 'I recently completed my BBA and would like to apply for the trainee position.'],
            ['Second', 'One result with a number', 'I led a four-person project that raised 60% more donations.'],
            ['Third', 'Why this company', 'You train new staff in all departments, which is how I learn best.'],
            ['Last', 'Attachment and next step', 'My resume is attached. I am free for an interview on any weekday.'],
          ],
        },
      },
      {
        h: 'Sentences to cut',
        p: [
          '"I am a hard-working and dedicated person" fits everybody, so replace it with something you did. Do not retell the resume line by line. Leave out your father’s name, religion and salary history unless the advertisement asks for them. Copy the job title and the reference number exactly from the advertisement, and save the file as Ananya-Sharma-Cover-Letter.pdf.',
        ],
      },
    ],
    steps: [
      'Choose the example closest to you under "Start from an example".',
      'Fill in your details, the Subject and the Recipient.',
      'Rewrite the Letter; an empty line starts a new paragraph.',
      'Pick a template and colours that match your resume, then press "Download PDF".',
    ],
    faq: [
      { q: 'How long should a cover letter be?', a: 'Three or four short paragraphs on one page. If the preview shows two pages, cut the text before you reduce the text size.' },
      { q: 'Should I paste the letter into the email or attach it?', a: 'If the advertisement asks for a cover letter, attach the PDF and write three lines in the email. For a small company that gives only an email address, the text of the email can be the letter.' },
      { q: 'What if I do not know the name of the person?', a: '"Dear Hiring Manager" is fine. A look at the company page or a phone call to reception often gives you the name.' },
    ],
  },
  'letterhead-maker': {
    title: 'Letterhead Maker with Logo: PDF and PNG',
    more: [
      {
        h: 'What belongs on a letterhead in India',
        p: [
          'Section 12 of the Companies Act, 2013 lists what a company prints on its letters and bills. Other businesses are freer, but customers look for the same facts.',
        ],
        table: {
          head: ['Detail', 'Company (Pvt Ltd, Ltd)', 'Proprietor, shop, trust'],
          rows: [
            ['Name', 'required', 'yes'],
            ['Registered office address', 'required', 'business address'],
            ['CIN (21 characters)', 'required', 'has none'],
            ['Phone, email, website', 'required if you have them', 'useful'],
            ['GSTIN', 'needed on tax invoices', 'needed on tax invoices if registered'],
            ['Logo', 'your choice', 'your choice'],
          ],
        },
      },
      {
        h: 'Getting a clean print',
        p: [
          'There is no field for the CIN, so write it as a last line under Address. A logo as PNG with transparent background looks better than a JPG with a white box. Home printers leave a white edge of about 5 mm; the Clean and "Centred serif" templates suffer less from that than coloured edges.',
        ],
      },
    ],
    steps: [
      'Enter Name, Tagline, contact details and Address.',
      'Upload your logo, or keep the initials.',
      'Tick "Print a letter on the letterhead" to write the text here as well.',
      'Save the PDF for printing, or the PNG as background in Word or Google Docs.',
    ],
    faq: [
      { q: 'Can I use the letterhead in my word processor?', a: 'Yes. Download the PNG and place it behind the text as a full-page picture, then set the page margins so text stays below the header.' },
      { q: 'Is a letterhead valid without a stamp and signature?', a: 'The paper itself proves nothing, the signature does. Banks and government offices in India often ask for a round stamp as well, so keep free space at the bottom right.' },
    ],
  },
  'meeting-minutes-maker': {
    title: 'Meeting Minutes (MoM) Format Maker',
    more: [
      {
        h: 'Minutes of meeting format with an example',
        table: {
          head: ['Part', 'Example'],
          rows: [
            ['Heading', 'Quarterly Planning Meeting, 11:00 am to 12:15 pm, Board room'],
            ['Present and apologies', 'Meera Joshi, Rohan Das; apologies: Leena Paul'],
            ['Point discussed', 'Returns are still high in the footwear range'],
            ['Decision', 'Update the size guide before the next stock arrives'],
            ['Action', 'Publish the new size guide, Ananya, 15 Jan'],
            ['Next meeting', 'First Monday of next month, 11:00 am'],
          ],
        },
      },
      {
        h: 'Good habits for the note taker',
        p: [
          'Write the agenda into the form before the meeting, then you only fill in results. Every action needs one name and one date; "the team" does not feel responsible. Send the minutes within a day or two and ask for corrections by a fixed date. For companies, board minutes must be entered in the minute book within 30 days of the meeting. Housing societies follow their own bye-laws.',
        ],
      },
    ],
    steps: [
      'Fill in title, date, place and the people under Present and Apologies.',
      'Add each topic with its points and the Decision.',
      'List every task under "Action items" with Owner and Due.',
      'Keep "Add signature lines" ticked for a society or board, then download the PDF.',
    ],
    faq: [
      { q: 'How detailed should minutes be?', a: 'Record decisions, reasons and actions, not every sentence. A reader who missed the meeting should know what was decided and who is responsible.' },
      { q: 'What does MoM mean?', a: 'Minutes of meeting. In office emails "please share the MoM" asks for the written record with decisions and tasks.' },
    ],
  },
  'calendar-maker': {
    title: 'Printable Calendar Maker: Monthly and Yearly',
    more: [
      {
        h: 'Fixed holidays in 2027 and 2028',
        p: [
          'These dates stay the same every year, only the weekday changes. Copy the first column into "Holidays and events" with the name behind it.',
        ],
        table: {
          head: ['Date', 'Holiday', '2027', '2028'],
          rows: [
            ['01-01', 'New Year', 'Friday', 'Saturday'],
            ['01-26', 'Republic Day', 'Tuesday', 'Wednesday'],
            ['04-14', 'Ambedkar Jayanti', 'Wednesday', 'Friday'],
            ['05-01', 'May Day', 'Saturday', 'Monday'],
            ['08-15', 'Independence Day', 'Sunday', 'Tuesday'],
            ['10-02', 'Gandhi Jayanti', 'Saturday', 'Monday'],
            ['12-25', 'Christmas', 'Saturday', 'Monday'],
          ],
        },
      },
      {
        h: 'Calendars for shops and families',
        p: [
          'A shop can print its name in the "Small text" field and a photo of the front on top of each month, twelve pages in A4. For a kitchen wall choose A3 in landscape, so that the boxes have room for notes. Birthdays go into the same list, for example 03-08 Birthday of Dadi, and appear in every year you print.',
        ],
      },
    ],
    steps: [
      'Select "One month", "12 months" or "Year on a page".',
      'Set the Year, "Week starts on" and Language.',
      'Write holidays and birthdays, one per line.',
      'Add a photo or your name, pick the Paper and press "Download PDF".',
    ],
  },
  'daily-planner-maker': {
    more: [
      {
        h: 'Example of a filled day plan',
        table: {
          head: ['Hours', 'Block', 'Why there'],
          rows: [
            ['6 to 8', 'Walk, tea, breakfast', 'Fixed start'],
            ['9 to 11', 'Hardest task of the day', 'Most people think best before lunch'],
            ['11 to 1', 'Calls and emails', 'Together instead of all day long'],
            ['2 to 4', 'Second task', 'After the break'],
            ['4 to 5', 'Free buffer', 'For what went wrong'],
            ['5 to 6', 'Tidy up, plan tomorrow', 'Three priorities for the next page'],
          ],
        },
      },
      {
        h: 'Which layout fits you',
        p: [
          'Take Schedule if your day has appointments: with 6 to 21 it shows 15 hours with a half line in each. Fewer hours give taller rows, so set 9 to 18 for an office day. "Time blocks" suits students who move between subjects. Wellness is meant for evenings with meals and mood. Print one week first and see which boxes stay empty before you print a month.',
        ],
      },
    ],
    steps: [
      'Choose Schedule, "Time blocks" or Wellness.',
      'Set "First hour" and "Last hour" to your waking or working day.',
      'Tick "Print dates" for dated pages, or leave the date line blank.',
      'Print the PDF at 100%, on A5 if you want it in a ring binder.',
    ],
    faq: [
      { q: 'Can I rename the boxes?', a: 'Yes. Open "Box titles" and type your own headings, including in Hindi or another language.' },
      { q: 'How many tasks should I plan for a day?', a: 'Three important ones and a few small ones. If you move the same task for the third time, split it or drop it.' },
    ],
  },
  'graph-paper-generator': {
    title: 'Graph Paper Generator: Printable 1 cm, 5 mm',
    more: [
      {
        h: 'Squares on an A4 sheet',
        p: [
          'Portrait with a margin of 10 mm. A bold line after every fifth or tenth square makes counting easier.',
        ],
        table: {
          head: ['Grid size', 'Squares across × down', 'Use'],
          rows: [
            ['1 mm', '190 × 277', 'School graph paper, bold every 10'],
            ['2 mm', '95 × 138', 'Engineering drawings'],
            ['5 mm', '38 × 55', 'Maths notebooks'],
            ['10 mm (1 cm)', '19 × 27', 'Primary school, area tasks'],
          ],
        },
      },
      {
        h: 'Which paper type for which task',
        p: [
          'X-Y axes come with numbers, ready for plotting y = 2x + 1. Isometric paper shows cubes and pipes in three dimensions. Dots guide the hand but vanish in a photo of your notes. Hexagons serve organic chemistry and game maps, and polar paper has rings with a spoke every 10 degrees for functions such as r = 2 cos θ.',
        ],
      },
    ],
    steps: [
      'Pick a "Paper type", for example "X-Y axes".',
      'Enter "Grid size (mm)" and how often a bold line comes.',
      'Choose paper, Orientation and the number of Pages.',
      'Open the PDF and print with "Actual size", not "Fit to page".',
    ],
    faq: [
      { q: 'My squares are not exactly 5 mm. Why?', a: 'The print dialog probably has "Fit to page" on. Choose "Actual size" or 100% and measure ten squares with a ruler.' },
      { q: 'How do I get the 1 mm graph paper used in school?', a: 'Set the grid size to 1, "Bold line every" to 10, thickness to 0.05 or 0.1 mm and the colour to Orange or Green. Every bold square is then 1 cm.' },
    ],
  },
  'habit-tracker-printable': {
    more: [
      {
        h: 'Habit ideas you can really tick off',
        p: [
          'A habit needs a clear yes or no in the evening. "Eat better" has none, "fruit at breakfast" has.',
        ],
        table: {
          head: ['Area', 'Vague', 'Better for the list'],
          rows: [
            ['Health', 'Drink more', 'Drink 8 glasses of water'],
            ['Movement', 'Do sport', 'Walk 30 minutes'],
            ['Study', 'Learn more', 'Solve 10 maths problems'],
            ['Home', 'Be tidy', 'Clear the kitchen before bed'],
            ['Money', 'Save', 'Write down every expense'],
            ['Phone', 'Less Instagram', 'No phone after 10 pm'],
          ],
        },
      },
      {
        h: 'Reading your month',
        p: [
          'Count the marks for each line. In a month of 30 days, 24 marks are 80 percent, a good result for something new. If one weekday is always empty, the habit is in the wrong place on that day. Do not punish gaps: one missed day matters little, two in a row are the signal to make the habit smaller.',
        ],
      },
    ],
    steps: [
      'Write one habit per line under "Habits".',
      'Pick the Month, or untick "Print the month" for a sheet without dates.',
      'Choose "Month grid", Circle or "Habit cards".',
      'Print it and hang it where the habit happens, such as the bathroom mirror.',
    ],
    faq: [
      { q: 'How many habits should I track?', a: 'The grid fits 18 on a page, but five to eight is easier to keep up. Extra habits continue on a new page.' },
      { q: 'How long does it take to form a habit?', a: 'It differs a lot. In a well-known London study from 2009 people needed 18 to 254 days, with a middle value of 66. Simple habits settle faster than exercise.' },
    ],
  },
  'lined-paper-generator': {
    title: 'Lined Paper to Print: Ruled, 4 Line, Cornell',
    more: [
      {
        h: 'Line spacing and lines per A4 page',
        p: [
          'For the ruled notebook page in portrait, without the name line.',
        ],
        table: {
          head: ['Ruling', 'Spacing', 'Rows to write in'],
          rows: [
            ['Narrow', '6.4 mm', '41'],
            ['College', '7.1 mm', '37'],
            ['Preset of this page', '8 mm', '33'],
            ['Wide', '8.7 mm', '30'],
            ['Young children', '15 mm', '17'],
          ],
        },
      },
      {
        h: 'Four-line and Cornell pages',
        p: [
          'On four-line paper the small letters a, c, e sit between the two middle lines, tall ones such as b and h reach the top, and g or y go down to the bottom. The band in the middle is tinted so that children find it. On a Cornell page write notes on the right during class, add questions on the left the same evening, and sum up the page in two sentences at the bottom.',
        ],
      },
    ],
    steps: [
      'Choose "Ruled notebook", Four-line, Handwriting, "Cornell notes" or "Music staves".',
      'Load a preset or type the "Line spacing (mm)".',
      'For writing practice enter letters such as Aa Bb Cc under "Letters to trace".',
      'Set the number of Pages, then print both sides of the PDF.',
    ],
    faq: [
      { q: 'What is the difference between college and wide ruled?', a: 'College ruled lines are about 7.1 mm apart and wide ruled about 8.7 mm. Wide ruled is easier for younger children.' },
      { q: 'Can I print Hindi letters to trace?', a: 'Yes. Choose Handwriting and type अ आ इ ई into the field for letters to trace. They appear pale on every row. Matras above and below the letter go a little past the guide lines, as they do in normal writing.' },
    ],
  },
  'to-do-list-printable': {
    more: [
      {
        h: 'Priority matrix with examples',
        table: {
          head: ['Box', 'What goes in', 'Example'],
          rows: [
            ['Urgent and important', 'Do it today', 'Pay the electricity bill due tomorrow'],
            ['Important, not urgent', 'Give it a date', 'Book the dentist, study for the exam'],
            ['Urgent, not important', 'Hand it on or keep it short', 'Answer a message that wants a reply now'],
            ['Later or never', 'Leave it', 'Sort old photos'],
          ],
        },
      },
      {
        h: 'Lists that work on paper',
        p: [
          'Begin each line with a verb: "Call the plumber" is a task, "kitchen tap" is a worry. Put shopping, office and home into separate # groups, so that you see at one glance what fits the place where you are. A6 pages fit into a shirt pocket. For chores that return every week, print the list once, slide it into a plastic cover and tick with a whiteboard marker.',
        ],
      },
    ],
    steps: [
      'Type one task per line; a line such as # Home starts a group.',
      'Choose "Simple list", "By category" or "Priority matrix".',
      'Adjust "Line spacing" and tick "Round tick boxes" if you prefer them.',
      'Clear the box completely for an empty form, then print the PDF.',
    ],
    faq: [
      { q: 'How do I choose what goes in each matrix box?', a: 'Use four "#" categories. The first goes in the top-left box, the second in the top-right, then bottom-left and bottom-right.' },
      { q: 'Can I use the sheet as a packing or cleaning checklist?', a: 'Yes. Change the Title, write groups such as # Clothes and # Documents, and save the PDF for the next trip. Your last list also stays in this browser.' },
    ],
  },
  'css-blob-generator': {
    steps: [
      'Choose "CSS (border-radius)" for a live element or "SVG path" for a file.',
      'Drag Shape and Randomness, or press Randomize.',
      'Set the Size and two colours, and tick "Morph animation" if the blob should move.',
      'Copy the .blob rule and give an empty div that class behind your photo.',
    ],
  },
  'css-button-generator': {
    steps: [
      'Start from a preset such as Primary, "Pill gradient" or Neon.',
      'Type the "Button text" and adjust colours, padding and "Corner radius".',
      'Pick a "Hover effect" and press the preview button to test it.',
      'Copy the CSS tab into your stylesheet and the HTML tab into your page.',
    ],
  },
  'css-loader-generator': {
    steps: [
      'Click a loader, for example Ring or "Typing dots".',
      'Match Color and "Track color" to your page.',
      'Set Size, Thickness and Duration.',
      'Take both tabs, CSS and HTML, and remove the element once your content has loaded.',
    ],
  },
  'css-noise-generator': {
    steps: [
      'Select a Base: Gradient, Radial or Solid.',
      'Tune "Grain strength" and "Grain size (frequency)" while you watch the preview.',
      'Try overlay and soft-light under "Blend mode".',
      'Copy the CSS, or "SVG only" to use the grain in another file.',
    ],
  },
  'css-pattern-generator': {
    steps: [
      'Click a preset such as Checkerboard or "Diagonal stripes".',
      'Choose "Pattern color" and "Background color".',
      'Change the Size until the pattern stays quiet behind your text.',
      'Paste the four background lines into your own selector.',
    ],
  },
  'css-shadow': {
    steps: [
      'Load a preset, for example "Smooth layered", or keep the single layer.',
      'Click a layer and move offset, blur and spread; "Add shadow" puts another one on top.',
      'Set "Box color" and "Page color" to the colours of your site.',
      'Copy from the CSS, Tailwind or "Value only" tab.',
    ],
  },
  'css-triangle-generator': {
    steps: [
      'Pick one of the eight arrows under Direction.',
      'Enter Width, Height and Color.',
      'Choose "Border trick" for a tooltip arrow, or clip-path for a photo or gradient.',
      'Copy the rule and place it on an empty element or on ::after.',
    ],
  },
  'cubic-bezier-generator': {
    steps: [
      'Drag the two handles, or paste an existing cubic-bezier() value.',
      'Press Replay and compare "Your curve" with the linear bar.',
      'Set Duration and Property to the values of your real animation.',
      'Copy the Transition, Animation or "JS (WAAPI)" version.',
    ],
  },
  'flexbox-playground': {
    steps: [
      'Add or remove items until the number fits your layout.',
      'Set flex-direction, justify-content and align-items for the container.',
      'Click a box and change its flex-grow, flex-basis or order.',
      'Copy the CSS, and the HTML if you start from an empty page.',
    ],
  },
  'glassmorphism-generator': {
    steps: [
      'Choose a preset such as Frosted or "Dark glass".',
      'Set Blur, Transparency and "Glass tint".',
      'Switch "Preview background" to one that resembles your page.',
      'Copy the CSS or Tailwind code and check that text on the card stays readable.',
    ],
  },
  'golden-ratio': {
    steps: [
      'Enter a length into "Your number".',
      'Say whether it is the total, the longer part or the shorter part.',
      'Fill in "Font size for typography (px)" for a line height and a type scale.',
      'Round the results to whole pixels before you use them.',
    ],
  },
  'gradient-text-generator': {
    steps: [
      'Type your heading into Text.',
      'Pick "Color 1" and "Color 2", and a third if you like, then turn the Angle.',
      'Set "Font size" and Weight; thick letters show the gradient better.',
      'Copy the CSS and give your h1 the class gradient-text.',
    ],
  },
  'grid-calculator': {
    steps: [
      'Enter "Container width", Columns and Gutter from your design file.',
      'Add an "Outer margin" for phones, for example 16 px.',
      'Move the slider for an element that spans N columns.',
      'Read the table "Column spans", or copy the grid CSS.',
    ],
  },
  'neo-brutalism-generator': {
    steps: [
      'Choose one of the presets Lemon, Pink, Mint, Sky or Inverted.',
      'Set "Border width" and the shadow with "Shadow X" and "Shadow Y".',
      'Pick the "Hover effect" and test it on the sample button.',
      'Take the CSS and HTML and reuse the .brutal class for cards.',
    ],
  },
  'neumorphism-generator': {
    steps: [
      'Set the Color to the exact background of your page.',
      'Choose Flat, Concave, Convex or Pressed.',
      'Turn the "Light source" and adjust Distance, Intensity and Blur.',
      'Copy the CSS, and use the same light source for every element.',
    ],
  },
  'noise-texture-generator': {
    steps: [
      'Choose Solid, Gradient or Transparent as Base.',
      'Select a kind of Noise and set Intensity and "Grain size".',
      'Click through Variation until the grain looks even.',
      'Pick a Size and Format, then press Download.',
    ],
  },
  'palette-generator': {
    steps: [
      'Enter a "Base color", for example from your logo.',
      'Choose a Harmony such as Analogous or Triadic.',
      'Lock the colours you like and press the space bar to change the rest.',
      'Export as CSS, Tailwind, SCSS or JSON, or save the PNG image.',
    ],
  },
  'pattern-generator': {
    steps: [
      'Pick a Pattern, such as Hexagons or Waves, and two colours.',
      'Set "Tile size", "Shape size" and Rotation.',
      'Tick "Transparent background" to lay it over a photo.',
      'Choose the "Image size" and press "Download PNG" or "Download SVG".',
    ],
  },
  'responsive-font-calculator': {
    steps: [
      'Write the CSS selector, for example h1 or .lead.',
      'Enter the size for mobile, tablet and desktop.',
      'Check the characters per line against your text column.',
      'Copy "Media queries" for full control or "Fluid clamp()" for a single rule.',
    ],
  },
  'spacing-calculator': {
    steps: [
      'Choose the "Base unit (px)", 8 if you are unsure.',
      'Pick a Scale and the number of Steps.',
      'Set the "Token prefix" to the naming in your project.',
      'Export the list as CSS variables, Tailwind, SCSS or JSON.',
    ],
  },
  'svg-inspector': {
    steps: [
      'Drop an SVG file, or open the "Paste code" tab.',
      'Look for the note about scripts and event handlers at the top.',
      'Compare width, height and viewBox, and check the Fonts panel for missing fonts.',
      'Click a colour to copy its HEX value.',
    ],
  },
  'svg-tools': {
    steps: [
      'Drop the .svg file or paste its code.',
      'Zoom in and switch between Transparent, White, Black and Grid.',
      'Set the Scale and press "Download PNG" for a picture other programs can open.',
      'Under Code copy the "Sanitized SVG", a data URI or the img tag.',
    ],
  },
  'text-shadow-generator': {
    steps: [
      'Type your headline into "Preview text".',
      'Click a preset such as Neon, "Retro 3D" or "Long shadow".',
      'Open single layers to change offset, blur, colour and opacity.',
      'Copy the value from the CSS or Tailwind tab.',
    ],
  },
  'type-scale': {
    steps: [
      'Enter the "Base font size", usually 16.',
      'Choose a "Scale ratio", small for apps and larger for landing pages.',
      'Set "Steps up" and "Steps down" and read your own sentence in each size.',
      'Export the sizes, with clamp() if they should shrink on phones.',
    ],
  },
  'viewport-calculator': {
    steps: [
      'Select a Screen, or "Custom size" for your own width and height.',
      'Choose the direction, px to vw/vh or back.',
      'Type the Value from your design.',
      'Look at the table "Common sizes" for neighbours of that value.',
    ],
  },
  'base64-decode': {
    steps: [
      'Paste the string, or a complete data: URL, into "Base64 input".',
      'Leave "Show result as" on Auto to detect text and files.',
      'Check "Detected type" and "Decoded size".',
      'Copy the text, or download the file with its proper ending.',
    ],
  },
  'css-formatter': {
    steps: [
      'Paste minified CSS or open a .css file.',
      'Choose the Indent and whether rules are separated by a blank line.',
      'Tick "Each selector on its own line" for long selector lists.',
      'Search the output for the class you need, or download it.',
    ],
  },
  'html-formatter': {
    steps: [
      'Paste the HTML of a page or template.',
      'Set Indent and "Wrap lines at".',
      'Choose "One per line" under Attributes for tags with many classes.',
      'Compare opening and closing tags in the output, then copy it.',
    ],
  },
  'js-formatter': {
    steps: [
      'Paste the script into Input or load the .js file.',
      'Pick the style of Braces and the Indent.',
      'Tick "Break chained methods" for long .then() or jQuery lines.',
      'Copy the readable code; test it before you put it back on a site.',
    ],
  },
  'json-to-prisma': {
    steps: [
      'Paste one record of your API or export.',
      'Choose the Database and "Related models" or "Json fields" for nested objects.',
      'Set "Prisma version" to the one in your package.json.',
      'Copy the schema into prisma/schema.prisma and run npx prisma format.',
    ],
  },
  'html-decode': {
    steps: [
      'Paste text that contains codes such as &amp; or &#8377;.',
      'Read the Output, which changes as you type.',
      'If codes are left, press "Use output as input" for a second pass.',
      'Copy the clean text.',
    ],
  },
  'html-entities': {
    steps: [
      'Paste the code or text you want to show on a page.',
      'Choose under "What to encode" if letters outside ASCII should change too.',
      'Keep the quotes encoded when the text goes into an attribute.',
      'Copy the result between your <pre> or <code> tags.',
    ],
  },
  'url-decoder': {
    steps: [
      'Paste the encoded link into Input.',
      'Untick "Treat + as space" if the link holds a phone number with +.',
      'Tick "Decode repeatedly" when you still see %25.',
      'Read the parameters in the table below the output.',
    ],
  },
  'github-url-parser': {
    steps: [
      'Paste the address of a repository, file, pull request or commit.',
      'Check owner, branch and path under Parts.',
      'Copy the raw, CDN or clone link you need from "Useful links".',
    ],
  },
  'http-client': {
    steps: [
      'Choose the method and enter the address of the API.',
      'Fill the Params, Headers, Body and Auth tabs as far as needed.',
      'Press Send and read status, time and body.',
      'If the server blocks browsers with CORS, use "Copy as cURL" and run it in a terminal.',
    ],
  },
  'jwt-decoder': {
    steps: [
      'Paste the token into "Encoded token", without the word Bearer.',
      'Look at the coloured status: it says whether the token has expired.',
      'Go through Claims to see user, issuer and times.',
      'Enter the secret or public key under "Verify signature" to test the token.',
    ],
  },
  'ip-converter': {
    steps: [
      'Enter the address as 192.168.1.1, as a number or as hex.',
      'Find the notation you need, such as "Decimal (integer)".',
      'Copy it with the button beside the row.',
    ],
  },
  'ipv6-calculator': {
    steps: [
      'Type the address with its prefix, for example 2001:db8::1/64.',
      'Read Network, "First address" and "Last address".',
      'Look at "/64 subnets" to see how many networks fit.',
      'Copy the "Reverse DNS" name for your zone file.',
    ],
  },
  'number-base-converter': {
    steps: [
      'Type the number under Value.',
      'Set "From base", or keep Auto-detect for numbers with 0x, 0b or 0o.',
      'Enter a "Custom base" from 2 to 36 if you need a rare one.',
      'Choose a "Bit width" to see negative numbers in two’s complement.',
    ],
  },
  'regex-escape': {
    steps: [
      'Paste the text that should be matched literally.',
      'Say under "Use inside" whether it stands in a pattern or in [ ].',
      'Select the output, for example "String for new RegExp".',
      'Use Unescape to turn an escaped pattern back into text.',
    ],
  },
  'regex-match-extractor': {
    steps: [
      'Enter the Pattern and Flags such as i.',
      'Set Extract to 0 for the whole match or to a group number.',
      'Tick "Unique only" or "Show counts", and choose the order.',
      'Pick the Separator and copy the list.',
    ],
  },
  'regex-splitter': {
    steps: [
      'Write the separator as a pattern into "Split on (regex)".',
      'Paste the text to cut.',
      'Keep "Trim parts" and "Remove empty parts" on for clean pieces.',
      'Choose under "Join parts with" how the result is written.',
    ],
  },
  'semver-parser': {
    steps: [
      'Paste one version per line, for example the output of git tag.',
      'Read the parts of the first version under Details.',
      'Check the Status column for entries marked Invalid.',
      'Correct them with the suggestion in the last column.',
    ],
  },
  'sql-formatter': {
    steps: [
      'Select the Dialect of your database first.',
      'Paste the query, comments included.',
      'Set Keywords, Indent and the Style, standard or tabular.',
      'Copy the formatted SQL back into your editor.',
    ],
  },
  'sql-minifier': {
    steps: [
      'Paste a query or open a .sql file.',
      'Tick "Keep comments" if notes must survive.',
      'For MySQL scripts, turn on the options for # comments and backslashes.',
      'Look at Saved, then copy the single line.',
    ],
  },
  'ascii-converter': {
    steps: [
      'Choose "Text → Codes" or "Codes → Text".',
      'Pick the "Number base", Decimal or Hexadecimal.',
      'Set the Separator, for example Comma for an array in C.',
      'Type into Input and copy the codes.',
    ],
  },
  'base32-encoder': {
    steps: [
      'Pick Encode or Decode.',
      'Choose the Alphabet; login secrets use RFC 4648.',
      'Tick "Input/output bytes as hex" when the data is a key and not text.',
      'Untick "Padding (=)" if the other program rejects equals signs.',
    ],
  },
  'binary-converter': {
    steps: [
      'Set the Direction to "Text → Binary" or back.',
      'Enter your text, or paste groups of eight digits.',
      'Choose a Separator and "Bytes per line" for a tidy printout.',
      'Copy the digits or the translated text.',
    ],
  },
  'code-point-converter': {
    steps: [
      'Paste the characters you want to identify.',
      'Choose the Prefix U+ or 0x.',
      'Set the Separator to "New line" to get one code per row.',
      'Switch to "U+ → Text" to turn a list of codes into characters.',
    ],
  },
  'hex-decoder': {
    steps: [
      'Check that the Direction is "Hex → Text".',
      'Paste the bytes with or without spaces and 0x.',
      'Read the text; replacement signs mean that the bytes are no UTF-8 text.',
      'Copy it, or reuse it as input to turn it back.',
    ],
  },
  'hex-encoder': {
    steps: [
      'Type or paste the text to convert.',
      'Choose Separator and Prefix, for example \\x for a string in C or Python.',
      'Set "Bytes per line (0 = no wrap)" to 16 for a dump-like view.',
      'Copy the bytes or download them.',
    ],
  },
  'octal-converter': {
    steps: [
      'Choose the direction "Text → Octal" or "Octal → Text".',
      'Tick "Escape style (\\NNN)" for shell and C strings.',
      'Paste the input; digits must come in groups of three.',
      'Copy the finished values.',
    ],
  },
  'rot13': {
    steps: [
      'Paste the message or the scrambled text.',
      'Leave Cipher on ROT13, or take ROT-N and test shifts from 1 to 25.',
      'Use ROT47 if digits and signs are scrambled as well.',
      'Copy the text; the same setting of ROT13 turns it back.',
    ],
  },
} satisfies SeoFile;
