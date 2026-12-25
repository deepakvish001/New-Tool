import type { SeoFile } from './types';

export default {
  'passphrase-generator': {
    about:
      'A passphrase swaps random characters for random words, so you can type it on a phone and still remember it. Each word comes from a list of 2,323 common English words and adds about 11 bits of entropy. The default of five words, title case, hyphens and one number gives about 64 bits. Choose 3 to 12 words, the separator and the capitals, and watch the strength card change. Do not swap in words you like better: the strength comes from the random choice.',
    steps: [
      'Set the number of words. The strength and crack time update as you move the slider.',
      'Pick a separator and capitalization, and tick "Add a number" or "Add a symbol" if the account demands one.',
      'Press regenerate until you see one you can picture in your head, then copy it.',
    ],
    faq: [
      { q: 'How many words should a passphrase have?', a: 'Five random words are a fair choice for an ordinary account. Use six or seven for a password manager, disk encryption or anything that can be attacked offline.' },
      { q: 'Is a passphrase weaker because it uses dictionary words?', a: 'The estimate shown already assumes the attacker has the exact word list. What matters is how many random words there are, not whether they are real words.' },
      { q: 'A site rejects my passphrase. What can I do?', a: 'Some sites want a symbol or limit the length. Tick "Add a symbol", choose "None" as the separator to save characters, or use fewer words with a random symbol between them.' },
    ],
  },
  'random-string': {
    about:
      'Makes up to 10,000 random strings at a time, each up to 4,096 characters long. Pick a ready alphabet such as letters and numbers, digits only, hex, Base58 without look-alike characters, or type your own set. A prefix and suffix are added to every line, which suits coupon codes like DIWALI-7K2M9Q or test IDs. With "No duplicates in the list" ticked, every line is different. The card shows the entropy per string, so you can see whether a code is too short to be safe.',
    steps: [
      'Set the length and choose the characters, or pick "Custom" and type the ones you want.',
      'Add a prefix or suffix if every string should start or end the same way.',
      'Set how many you need, then copy the list or download it as a text file.',
    ],
    faq: [
      { q: 'How long should a random coupon code be?', a: 'Long enough that nobody can guess a working one. Eight characters from uppercase letters and numbers give about 2.8 trillion combinations, so a list of a few thousand codes is hard to hit by chance.' },
      { q: 'Can I avoid characters people mix up, like 0 and O?', a: 'Yes. The Base58 option leaves out 0, O, I and l. You can also type your own list under "Custom".' },
      { q: 'Why does it say there are too few possible strings?', a: 'You asked for more unique strings than the length and alphabet can comfortably supply. Increase the length, use more characters, or allow duplicates.' },
    ],
  },
  'secret-generator': {
    title: 'JWT Secret and API Key Generator',
    about:
      'Creates the random keys an application needs: a JWT signing secret, a session secret, an API key or a webhook secret. Choose 128 to 512 bits and a format of hex, Base64, Base64url or Base32. The output also has a ready config line such as JWT_SECRET=..., using the variable name you type. The default is 256 bits as Base64url, which is 43 characters with no signs that need escaping in a .env file or a URL. Use a different key for each environment.',
    steps: [
      'Choose the strength. 256-bit suits HS256 tokens and most app secrets.',
      'Pick the format your framework expects and type the variable name for the config line.',
      'Copy the key into your secret store or .env file, and keep that file out of git.',
    ],
    faq: [
      { q: 'How long should a JWT secret be?', a: 'At least as long as the hash: 256 bits for HS256, 384 for HS384 and 512 for HS512. A short word or phrase can be guessed offline from a single token.' },
      { q: 'Should I choose hex or Base64?', a: 'The strength is the same, because both describe the same random bytes. Hex is longer but has only 0-9 and a-f; Base64url is shorter and safe in URLs and config files.' },
      { q: 'What happens to old tokens when I change the secret?', a: 'Tokens signed with the old secret stop verifying, so users have to sign in again. To avoid that, let your app accept both secrets until the old tokens have expired.' },
    ],
  },
  'random-hex': {
    about:
      'Produces random bytes written as hexadecimal, for salts, nonces, initialisation vectors, test data and device keys. You set the length in bytes, not digits: 16 bytes give 32 hex digits, which is the size of an AES-128 key. Add a 0x prefix for source code, or put a space, colon or hyphen between the bytes, for example 9f:04:c1. Up to 4,096 bytes per line and 10,000 lines are possible.',
    steps: [
      'Enter the length in bytes. One byte becomes two hex digits.',
      'Choose uppercase, a 0x prefix or a separator between bytes if your target needs it.',
      'Set how many values you want and copy or download the list.',
    ],
    faq: [
      { q: 'How many bytes do I need for an AES key?', a: '16 bytes for AES-128, 24 for AES-192 and 32 for AES-256. The initialisation vector for AES-CBC is 16 bytes, and AES-GCM normally uses 12.' },
      { q: 'I need a 32-character hex string. What do I enter?', a: 'Enter 16, because every byte is shown as two characters. For 64 characters enter 32.' },
    ],
  },
  'random-base64': {
    about:
      'Generates random bytes and encodes them as Base64, the form many servers and frameworks ask for in a key setting. The default 32 bytes hold 256 random bits and come out as 44 characters, the last one an = sign. Switch the alphabet to "URL-safe" to get - and _ in place of + and /, and untick "Padding" to drop the = signs. That version can go into a link, a cookie or a file name without escaping.',
    steps: [
      'Enter how many random bytes you need. This counts bytes before encoding, not output characters.',
      'Choose the standard or URL-safe alphabet and decide whether to keep the = padding.',
      'Set how many values you want, then copy or download them.',
    ],
    faq: [
      { q: 'Why is the output longer than the number I entered?', a: 'You enter bytes, and Base64 needs four characters for every three bytes. So 32 bytes become 44 characters with padding, or 43 without.' },
      { q: 'Can I remove the = at the end?', a: 'Yes, if the program that reads the value accepts unpadded Base64. The = signs carry no random data, so removing them does not weaken the key.' },
      { q: 'Does it do the same as openssl rand -base64 32?', a: 'It gives the same kind of result: 32 random bytes in standard Base64. The bytes come from the secure random generator in your browser.' },
    ],
  },
  'pin-generator': {
    about:
      'People tend to pick birth years, 1234 or a repeated digit, and thieves try those first. This tool draws PINs of 4, 5, 6, 8, 10 or 12 digits at random and, with "Avoid weak PINs" ticked, skips well-known ones, straight sequences, repeated patterns and 4-digit years from 1900 to 2099. You can also ask for no repeated digits, or make up to 5,000 PINs at once for lockers, doors or member cards.',
    steps: [
      'Choose the PIN length your card, phone or lock accepts.',
      'Leave "Avoid weak PINs" ticked, and tick "No repeated digits" only if the system demands it.',
      'Pick one from the list, or download the whole list if you are issuing many.',
    ],
    faq: [
      { q: 'Is a 6-digit PIN much safer than a 4-digit one?', a: 'There are 1,000,000 possible 6-digit PINs against 10,000 with 4 digits. Both depend on the device or bank locking you out after a few wrong tries.' },
      { q: 'Does "No repeated digits" make a PIN stronger?', a: 'No. It leaves fewer possible PINs, for example 5,040 instead of 10,000 with four digits. Use it only when a lock or system asks for it.' },
      { q: 'Can I use one of these for my ATM card?', a: 'Yes, but set it yourself at the ATM or in your bank app and do not save it next to the card details. Do not use the same PIN for your phone.' },
    ],
  },
  'username-generator': {
    about:
      'Joins a random adjective and a random animal, weather or adventure word into a name such as MellowDragon75 or swift_falcon. Choose the style (joined, underscore, dot, hyphen or noun only), add up to four digits, and set a maximum length so the list fits the limit of your game or app. A username that has nothing to do with your real name, birth year or email also makes it harder to connect your accounts to each other.',
    steps: [
      'Choose a style that the site allows. Some do not accept dots or hyphens.',
      'Set how many digits to add and the maximum length.',
      'Regenerate until you like one, then check on the site itself whether it is free.',
    ],
    faq: [
      { q: 'Does it check whether a username is taken?', a: 'No. It only makes the names, so try them on the site where you want to sign up. Adding three or four digits makes a free one more likely.' },
      { q: 'Should I use the same username everywhere?', a: 'For a public brand, yes, so people can find you. For private accounts use different names, because one shared name lets anyone find all of them with a search.' },
    ],
  },
  'password-strength-checker': {
    about:
      'Counting characters is not enough: P@ssw0rd2024 looks complex and is still guessed quickly. This checker looks for what attackers try first, including about 1,000 common passwords, dictionary words with letter swaps, keyboard runs like qwerty, sequences, repeats, dates and years. It then estimates the entropy and shows the average time to crack at four speeds, from a login page with limits to graphics cards working on a stolen database. The result is an estimate, and it cannot know whether a password has already leaked.',
    steps: [
      'Type a password. Use one with the same pattern if you prefer not to enter the real one.',
      'Read the strength, then the table with the time to crack for each kind of attack.',
      'Look at the warnings to see which part is weak, and change that part.',
    ],
  },
  'decrypt-file': {
    about:
      'Opens .enc files that were made with the Encrypt File tool here. Add one or more files, enter the password and download the originals; the .enc ending is removed, so report.pdf.enc becomes report.pdf again. Every 1 MiB block carries an integrity check, so a wrong password, a cut-off download or a changed byte gives a clear error instead of a broken file. If you decrypt several files together, they must all share the same password.',
    steps: [
      'Drop the .enc file, or several files that use the same password.',
      'Type the password that was used to encrypt them. Capitals and spaces count.',
      'Press "Decrypt" and download each file, or all of them as a ZIP.',
    ],
    faq: [
      { q: 'Can it open any .enc file?', a: 'No. Many programs use the .enc ending for different formats. Only files from the Encrypt File tool here, which start with the letters TNENC, can be opened.' },
      { q: 'I forgot the password. Can the file be recovered?', a: 'No. There is no recovery key. Try the variants you are likely to have used, such as different capitals or a missing last character.' },
      { q: 'It says wrong password, but I am sure it is right. Why?', a: 'The start of the file may be damaged or changed. Ask for the file again, compare its size with the original, and watch for capitals or spaces that crept in when the password was copied.' },
    ],
  },
  'encrypt-text': {
    title: 'Encrypt Text with a Password (AES)',
    about:
      'Turns a message into a block of Base64 text that only someone with the password can read. Paste the block into an email, chat, note or ticket, and the other person opens it with Decrypt Text. The password is stretched with PBKDF2 (600,000 rounds) and the text is locked with AES-256-GCM, which also detects changes. A short message grows a lot: ten letters become 88 characters, because the salt and the integrity check travel with it.',
    steps: [
      'Type or paste the text to encrypt, or open a .txt file.',
      'Enter a long password, or press "Generate" for a random one, which is also copied to your clipboard.',
      'Press "Encrypt text" and copy the Base64 result.',
      'Send the result one way and the password another way, for example the text by email and the password by phone.',
    ],
    faq: [
      { q: 'How does the other person read the message?', a: 'They open the Decrypt Text tool, paste the whole block and type the password. Leaving out even one character makes it fail.' },
      { q: 'Why is the result different each time?', a: 'A new random salt is used every time, so the same text and password never give the same output. All versions decrypt to the same message.' },
      { q: 'Is this the same as Base64 encoding?', a: 'No. Base64 only changes how data is written, and anyone can undo it. Here the text is encrypted first, and Base64 is used only so the result can be pasted as plain text.' },
    ],
  },
  'decrypt-text': {
    about:
      'Paste a block that was made with Encrypt Text, enter the password and read the original message. The block is Base64 and always starts with VE5FTk, so you can tell at a glance whether you copied it from the beginning. Line breaks added by an email program do no harm, but every other character has to be there. If a single one is changed or missing, the integrity check fails and you get an error, never a half-right message.',
    steps: [
      'Paste the whole encrypted block, starting with VE5FTk.',
      'Enter the password you were given. It is case-sensitive.',
      'Press "Decrypt text", then copy or download the message.',
    ],
    faq: [
      { q: 'Can it decrypt AES text from another program?', a: 'No. Programs store the salt, nonce and key settings in different ways. This tool reads only text made with Encrypt Text here.' },
      { q: 'What does "not valid Base64 text" mean?', a: 'Something other than the encrypted block was copied too, such as a greeting or quote marks. Copy only the block and try again.' },
      { q: 'Can I decrypt a message without the password?', a: 'No. Guessing is the only way, and each guess has to repeat 600,000 rounds of key stretching.' },
    ],
  },
  'totp-generator': {
    title: 'TOTP Generator: 2FA Code from Secret Key',
    about:
      'Shows the same six-digit code your authenticator app would show, calculated from the secret key. Paste the Base32 key or a full otpauth:// link and the code appears with a countdown and the next code. Developers can check a login flow with other digit counts, periods and SHA variants, calculate the code for a past moment, or create a new secret with a QR code to scan. Treat the secret like a password: whoever has it can make your codes at any time.',
    steps: [
      'Paste the secret key or the otpauth:// link. A link fills in the algorithm, digits and period for you.',
      'Read the current code and copy it before the bar runs out.',
      'To set up a new account, fill in the issuer and account under "Create a new 2FA secret" and press "Generate secret & QR".',
    ],
  },
  'key-pair-generator': {
    title: 'Public and Private Key Generator',
    about:
      'Generates a matching public and private key and shows both as PEM and JWK. Choose Ed25519 or ECDSA for signatures, X25519 for agreeing on a shared key, or RSA from 2048 to 4096 bits when an older system needs it. After each pair the page runs a self-test, so you know the two halves belong together: signing keys sign and verify a random message, and X25519 keys agree on a shared secret. The SHA-256 fingerprint of the public key helps you recognise the key later. The keys disappear when you reload, so save them first.',
    steps: [
      'Choose the key type. Ed25519 is the default for new signing keys.',
      'Press "Generate key pair" for a fresh pair and check that the self-test passed.',
      'Download the private key, store it safely, and share only the public key.',
    ],
    faq: [
      { q: 'Which key type should I choose?', a: 'Use Ed25519 if your software supports it, ECDSA P-256 for ES256 tokens and most TLS or mobile APIs, and RSA for older systems. X25519 is only for key exchange and cannot sign.' },
      { q: 'What is the difference between PEM and JWK?', a: 'They hold the same key in different wrappers. PEM is the BEGIN/END text used by OpenSSL and web servers, and JWK is JSON used by OAuth and JWT libraries.' },
      { q: 'Is the private key protected by a password?', a: 'No, it is written as plain PKCS#8. Encrypt it with your own tool, for example openssl pkcs8 -topk8, or keep it in a secret store.' },
    ],
  },
  'ssh-key-generator': {
    about:
      'Makes the two files that ssh-keygen would make: a private key in OpenSSH format and a one-line public key. Paste the .pub line into the SSH keys page of your Git host or into ~/.ssh/authorized_keys on a server. This helps on a computer without a terminal, such as a locked-down office laptop. The private key has no passphrase yet, and the page shows the ssh-keygen -p command that adds one. Never send the private file to anyone.',
    steps: [
      'Choose the key type. Ed25519 is recommended; pick RSA only if the server is old.',
      'Write a comment such as you@laptop, so you can recognise the key in a list later.',
      'Press "Generate SSH key" and download both files into the .ssh folder.',
      'Run chmod 600 on the private file, then add the public line to the server or Git host.',
    ],
    faq: [
      { q: 'Which file do I upload to GitHub or a server?', a: 'Only the public key, the single line that starts with ssh-ed25519, ecdsa-sha2 or ssh-rsa. The private key stays on your own computer.' },
      { q: 'Why do I get "Permissions are too open"?', a: 'OpenSSH refuses a private key that other users can read. Run chmod 600 on the file, for example chmod 600 ~/.ssh/id_ed25519.' },
      { q: 'Should I use Ed25519 or RSA?', a: 'Ed25519 keys are short, fast and supported by current OpenSSH and Git hosts. Use RSA 3072 or 4096 only for old servers or devices that do not know Ed25519.' },
    ],
  },
  'rsa-key-generator': {
    about:
      'Creates an RSA key pair of 2048, 3072 or 4096 bits with the usual public exponent 65537. The Format menu decides the header: PKCS#8 gives BEGIN PRIVATE KEY, which most current libraries expect, and PKCS#1 gives BEGIN RSA PRIVATE KEY, which some older software still asks for. The JWK version is below the PEM boxes. A 4096-bit pair can take a few seconds, longer on a slow phone, because the browser has to search for two large primes.',
    steps: [
      'Choose the key size and the PEM format.',
      'Press "Generate RSA keys" and wait for the self-test badge.',
      'Download the private and public PEM files before you leave the page.',
    ],
    faq: [
      { q: 'Is 2048-bit RSA still enough?', a: 'It is still the common minimum. For keys that should stay in use beyond about 2030 choose 3072 or 4096 bits.' },
      { q: 'How do I convert PKCS#8 to PKCS#1?', a: 'Choose the format before you generate. For an existing key, openssl rsa -in key.pem -traditional -out pkcs1.pem writes PKCS#1 with OpenSSL 3.' },
      { q: 'Can I use these keys for SSH?', a: 'The PEM private key works with many SSH programs, but the public key needs the ssh-rsa line format. The SSH Key Generator here writes both files in the right form.' },
    ],
  },
  'bcrypt-generator': {
    title: 'Bcrypt Hash Generator and Checker',
    about:
      'Hash a password with bcrypt, or check whether a password matches a hash you already have. This is useful when you seed a test user, reset an admin password directly in the database, or debug a login that fails. Choose a cost from 4 to 15 and the prefix your framework writes: $2b$, $2a$ or $2y$ for PHP. The page also shows how long the hash took here, which helps you choose a cost.',
    steps: [
      'On "Generate hash", type the password and set the cost factor and version prefix.',
      'Press "Generate hash" and copy the 60-character result.',
      'To test a login, open "Verify hash", enter the password and the stored hash, and press "Check password".',
    ],
    faq: [
      { q: 'Why is the hash different every time for the same password?', a: 'A new random salt goes into each hash and is stored inside it. That is why you verify with the "Verify hash" tab and never by comparing two hashes as text.' },
      { q: 'What cost factor should I use?', a: '10 to 12 is typical. Each step doubles the work, so choose the highest value your server can handle at busy login times.' },
      { q: 'Is there a maximum password length?', a: 'Yes. Bcrypt reads only the first 72 bytes and ignores the rest. Letters outside plain English, such as Hindi, take several bytes each, and the page warns you when a text is too long.' },
    ],
  },
  'htpasswd-generator': {
    about:
      'Writes the user:hash lines that Apache and Nginx read to put a password box in front of a folder, a staging site or an admin page. Enter one user, or paste many as user:password, one per line. Bcrypt is the default. APR1-MD5 is there for setups that cannot read bcrypt, and SHA-1 only for very old ones. The matching Apache and Nginx settings are shown next to the result; change the file path to your own.',
    steps: [
      'Enter the username and password, or paste several user:password lines under "More users".',
      'Choose the hash algorithm. Keep bcrypt unless your server cannot read it.',
      'Press "Create htpasswd line" and save the output as .htpasswd, outside the public web folder.',
      'Add the Apache or Nginx lines shown on the page and reload the server.',
    ],
    faq: [
      { q: 'Nginx rejects the correct password. What is wrong?', a: 'Nginx passes bcrypt hashes to the crypt function of the operating system, and not every system supports them. Create the line again with APR1-MD5, which Nginx handles itself.' },
      { q: 'Where should I put the .htpasswd file?', a: 'Outside the folder your site is served from, for example /etc/nginx/.htpasswd or /etc/apache2/.htpasswd. The AuthUserFile path in Apache should be the full path on the server.' },
      { q: 'How do I add another user later?', a: 'Create a line for the new user and add it to the end of the file. To change a password, replace the line of that user.' },
    ],
  },
  'exif-viewer': {
    title: 'Photo Metadata Viewer: EXIF and GPS',
    about:
      'Shows what a photo file says about itself: camera and lens, exposure, ISO, the date it was taken, the software used and the GPS position if the phone saved one. A notice at the top lists the private parts, such as location, serial numbers, owner name and a hidden thumbnail that may still show the uncropped picture. It reads JPEG, HEIC, PNG, WebP, TIFF, AVIF and many RAW files, and you can download all tags as JSON.',
    steps: [
      'Drop one photo, using the original file and not a copy from a chat.',
      'Read the privacy notice first, then the summary with camera, date and exposure.',
      'Open the sections below for every tag, or download the metadata as JSON.',
    ],
    faq: [
      { q: 'Why does my photo have no metadata?', a: 'Many chat and social apps remove it when they compress a picture, and screenshots never had camera data. Ask for the original file, sent as a document, or take it straight from the phone.' },
      { q: 'Can I see where a photo was taken?', a: 'Only if the camera saved GPS data. The page then shows the coordinates and links to two map sites, which receive the coordinates only when you open a link.' },
      { q: 'Does the date prove when a photo was taken?', a: 'No. It comes from the clock of the camera, which can be wrong, and any EXIF field can be edited.' },
    ],
  },
  'exif-remover': {
    title: 'Remove EXIF and GPS Data from Photos',
    about:
      'Run photos through this before you post them on a marketplace, a forum or a dating profile. It cuts out EXIF, GPS, XMP, IPTC, comments and data hidden after the end of the picture, and leaves the image itself untouched. JPEG, PNG and WebP work, many at a time, and a table lists what was found in each file. The colour profile and the rotation flag stay by default, because without them a photo can look dull or lie on its side.',
    steps: [
      'Drop one or more JPEG, PNG or WebP photos.',
      'Leave the colour profile and rotation boxes ticked unless you want to remove those as well.',
      'Press "Remove metadata", check the table and download the -clean copies.',
    ],
  },
  'text-redactor': {
    title: 'Redact Personal Data from Text',
    about:
      'Paste an email, chat log or support ticket and hide the private parts before you share it. The tool finds email addresses, phone numbers, card numbers, Aadhaar, PAN and IP addresses by itself. Names are not detected, so type them in the box for extra words. Choose black bars, labels such as [EMAIL], the word [REDACTED], or a mask that keeps the last four characters (for an email, the first letter and the domain). The original characters are really replaced, not covered. Always read the result once, since no pattern finds everything.',
    steps: [
      'Paste the text and tick the kinds of data to hide.',
      'Type names, addresses or project words in the custom box, separated by commas.',
      'Choose how hidden parts should look, read the output through, then copy it.',
    ],
    faq: [
      { q: 'Why did it hide an order number?', a: 'A run of 8 to 15 digits looks like a phone number. Untick "Phone numbers" if your text has many order or invoice numbers, and add the real phone numbers to the custom words.' },
      { q: 'Can someone recover the text under the black bars?', a: 'No, the letters are replaced with block characters. The bars do keep the length of the original, so choose labels or [REDACTED] if the length itself could give something away.' },
      { q: 'Does it work on a PDF or a photo?', a: 'No, only on text you paste or open as a text file. For documents and pictures use a tool made for PDFs or images.' },
    ],
  },
  'jwt-inspect': {
    title: 'Check JWT Expiry, Claims and Risks',
    about:
      'Paste an access token to answer the usual question behind a 401 error: has it expired, and what does it contain? The claims are listed with plain names, times are shown in your local time, and a badge counts down to the expiry. Warnings point out risky settings such as alg "none", a missing expiry, a lifetime of more than seven days, or fields that look like passwords. The signature is not checked here, so a clean result does not mean the token is genuine.',
    steps: [
      'Paste the token. A leading "Bearer" and quote marks are ignored.',
      'Look at the badge for the time left until it expires.',
      'Read the warnings, then the claims table for user, audience, scopes and role.',
    ],
    faq: [
      { q: 'Why is my token rejected although it has not expired?', a: 'Check aud, iss and nbf in the claims table: the server may expect another audience or issuer, or its clock may be behind. A wrong signing key also causes this, and you can test that in the JWT Decoder.' },
      { q: 'Can other people read what is inside my JWT?', a: 'Yes. The payload is only encoded, so anyone who holds the token can read it. Never put passwords or card numbers into it.' },
      { q: 'Why can it not open my five-part token?', a: 'A token with five parts is encrypted (JWE). Its content can be read only with the decryption key.' },
    ],
  },
  steganography: {
    title: 'Hide Text in Image (Steganography)',
    about:
      'Hides a message in the lowest bit of the red, green and blue values of a picture, a change the eye cannot see. A photo of 1000 by 1000 pixels has room for about 366 KB of text. Add a password and the message is encrypted before it is hidden. The result is always a PNG and has to stay exactly as it is: a chat app that compresses pictures, a crop or a screenshot destroys the message.',
    steps: [
      'On "Hide a message", drop a cover image. PNG, JPEG and WebP work.',
      'Type the message and watch the capacity card. Add a password if the content matters.',
      'Press "Hide message & create PNG", download it and send it as a file, not as a photo.',
      'To read one, open "Reveal a message", drop the PNG and enter the password if there is one.',
    ],
    faq: [
      { q: 'Can I send the picture on WhatsApp?', a: 'Only as a document. When you send it as a photo it is compressed again, and the hidden text is lost.' },
      { q: 'Can someone tell that a picture contains a message?', a: 'Not by looking at it. Software that analyses the lowest bits can find signs of it, and without a password anyone who uses this tool can read the text.' },
      { q: 'Can it reveal a message hidden with another program?', a: 'No. Programs arrange the bits in different ways, and this tool reads only pictures it made itself.' },
    ],
  },
  'credit-card-validator': {
    about:
      'Checks whether a card number is written correctly: only digits, a known network prefix, the right length and a passing Luhn check digit. It recognises RuPay, Visa, Mastercard, American Express, Discover, Diners Club, JCB, UnionPay, Maestro and Mir. This helps when you build a checkout form and want to know why a test number fails, or when you suspect a typing mistake. It cannot tell whether a card exists, is active or has money. The "Check many" tab takes a list of test numbers.',
    steps: [
      'Type the number under "Check one". Spaces and dashes are ignored.',
      'Read the four checks to see which one fails.',
      'For a list of test numbers open "Check many" and paste one per line.',
    ],
    faq: [
      { q: 'What does the Luhn check do?', a: 'It is a simple sum over the digits that catches one wrong digit and most swapped neighbours. 4111 1111 1111 1111 passes, and changing the last digit to 2 makes it fail.' },
      { q: 'Does "Valid number format" mean the card works?', a: 'No. Any number can be made to pass this sum. Only the bank can say whether a card is real and active.' },
      { q: 'Why is my RuPay card shown as another network?', a: 'The network is guessed from the first digits, and some ranges are shared between networks. The logo printed on the card is what counts.' },
    ],
  },
  'encrypt-file': { title: 'Password Protect a File (AES-256)' },
} satisfies SeoFile;
