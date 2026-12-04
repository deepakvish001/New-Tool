/** Ready-made regular expressions used by the Regex Library and the Regex Tester. */
export interface RegexPattern {
  id: string;
  name: string;
  cat: string;
  pattern: string;
  flags: string;
  desc: string;
  /** Strings that should match (for anchored patterns: whole string; otherwise: contains a match). */
  match: string[];
  nomatch: string[];
  note?: string;
}

const IP4 = '(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)';
const H = '[0-9A-Fa-f]{1,4}';

export const REGEX_CATEGORIES = ['Web & network', 'Numbers & money', 'Dates & times', 'Identifiers & codes', 'Contact & addresses', 'India', 'Text & code'];

export const PATTERNS: RegexPattern[] = [
  // Web & network
  { id: 'email', name: 'Email address', cat: 'Web & network', pattern: '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$', flags: '', desc: 'Practical email check: local part, @, domain with a TLD of 2+ letters.', match: ['john.doe@example.com', 'a+tag@mail.example.co.uk'], nomatch: ['john@', '@example.com', 'john@example'], note: 'No regex fully implements RFC 5322; confirm addresses by sending an email.' },
  { id: 'url', name: 'URL (http/https)', cat: 'Web & network', pattern: '^https?:\\/\\/(?:[\\w-]+\\.)+[a-z]{2,}(?::\\d{2,5})?(?:[\\/?#][^\\s]*)?$', flags: 'i', desc: 'Web address with http or https, a domain, optional port, path, query and fragment.', match: ['https://example.com', 'http://sub.example.co.in:8080/path?q=1#top'], nomatch: ['ftp://example.com', 'example.com', 'https://exa mple.com'] },
  { id: 'domain', name: 'Domain name', cat: 'Web & network', pattern: '^(?=.{1,253}$)(?:(?!-)[A-Za-z0-9-]{1,63}(?<!-)\\.)+[A-Za-z]{2,63}$', flags: '', desc: 'Hostname with labels of up to 63 characters that do not start or end with a hyphen.', match: ['example.com', 'sub.my-site.co.uk'], nomatch: ['-bad.com', 'example', 'exa_mple.com'] },
  { id: 'ipv4', name: 'IPv4 address', cat: 'Web & network', pattern: `^(?:${IP4}\\.){3}${IP4}$`, flags: '', desc: 'Four numbers from 0 to 255 separated by dots, without leading zeros.', match: ['192.168.1.1', '0.0.0.0', '255.255.255.255'], nomatch: ['256.1.1.1', '192.168.1', '01.2.3.4'] },
  { id: 'ipv4cidr', name: 'IPv4 CIDR block', cat: 'Web & network', pattern: `^(?:${IP4}\\.){3}${IP4}\\/(?:3[0-2]|[12]?\\d)$`, flags: '', desc: 'IPv4 address followed by a prefix length from /0 to /32.', match: ['10.0.0.0/8', '192.168.1.0/24'], nomatch: ['10.0.0.0/33', '10.0.0.0'] },
  { id: 'ipv6', name: 'IPv6 address', cat: 'Web & network', pattern: `^(?:(?:${H}:){7}${H}|(?:${H}:){1,7}:|(?:${H}:){1,6}:${H}|(?:${H}:){1,5}(?::${H}){1,2}|(?:${H}:){1,4}(?::${H}){1,3}|(?:${H}:){1,3}(?::${H}){1,4}|(?:${H}:){1,2}(?::${H}){1,5}|${H}:(?::${H}){1,6}|:(?:(?::${H}){1,7}|:))$`, flags: '', desc: 'Full or compressed (::) IPv6 address.', match: ['2001:db8::1', '::1', 'fe80::a:b:c:d', '2001:0db8:85a3:0000:0000:8a2e:0370:7334'], nomatch: ['2001:db8:::1', '12345::1', 'gggg::1'] },
  { id: 'mac', name: 'MAC address', cat: 'Web & network', pattern: '^(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}$', flags: '', desc: 'Six pairs of hex digits separated by colons or hyphens.', match: ['00:1A:2B:3C:4D:5E', '00-1a-2b-3c-4d-5e'], nomatch: ['00:1A:2B:3C:4D', '00:1G:2B:3C:4D:5E'] },
  { id: 'port', name: 'Port number', cat: 'Web & network', pattern: '^(?:6553[0-5]|655[0-2]\\d|65[0-4]\\d{2}|6[0-4]\\d{3}|[1-5]\\d{4}|[1-9]\\d{0,3}|0)$', flags: '', desc: 'TCP/UDP port from 0 to 65535.', match: ['80', '8080', '65535', '0'], nomatch: ['65536', '080', '-1'] },
  { id: 'slug', name: 'URL slug', cat: 'Web & network', pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$', flags: '', desc: 'Lowercase words joined by single hyphens.', match: ['my-blog-post', 'post1'], nomatch: ['My-Post', '-post', 'post--two'] },
  { id: 'hexcolor', name: 'Hex color', cat: 'Web & network', pattern: '^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$', flags: '', desc: 'CSS hex color: #rgb, #rgba, #rrggbb or #rrggbbaa.', match: ['#fff', '#1a2b3c', '#1a2b3c80'], nomatch: ['#ggg', '123456', '#12345'] },
  { id: 'htmltag', name: 'HTML tag', cat: 'Web & network', pattern: '<\\/?([a-zA-Z][a-zA-Z0-9-]*)\\b[^>]*>', flags: 'g', desc: 'Finds opening and closing HTML tags; group 1 is the tag name.', match: ['<div class="x">hi</div>', '<br/>'], nomatch: ['a < b > c', 'plain text'], note: 'Use a real HTML parser for anything beyond quick searches.' },
  { id: 'queryparam', name: 'Query string parameter', cat: 'Web & network', pattern: '[?&]([^=&#]+)=([^&#]*)', flags: 'g', desc: 'Finds key=value pairs in a URL; group 1 is the key, group 2 the value.', match: ['https://x.com/?a=1&b=two'], nomatch: ['https://x.com/path'] },
  { id: 'youtube', name: 'YouTube video ID', cat: 'Web & network', pattern: '(?:youtube\\.com\\/(?:watch\\?v=|embed\\/|shorts\\/)|youtu\\.be\\/)([\\w-]{11})', flags: '', desc: 'Extracts the 11-character video ID from watch, embed, shorts and youtu.be links.', match: ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://youtu.be/dQw4w9WgXcQ'], nomatch: ['https://vimeo.com/123456'] },

  // Numbers & money
  { id: 'int', name: 'Integer', cat: 'Numbers & money', pattern: '^-?\\d+$', flags: '', desc: 'Whole number, optionally negative.', match: ['42', '-7', '0'], nomatch: ['3.14', '1e5', '+-1'] },
  { id: 'decimal', name: 'Decimal number', cat: 'Numbers & money', pattern: '^-?\\d+(?:\\.\\d+)?$', flags: '', desc: 'Number with an optional fractional part.', match: ['3.14', '-0.5', '10'], nomatch: ['.5', '1.', '1,5'] },
  { id: 'thousands', name: 'Number with thousands separators', cat: 'Numbers & money', pattern: '^-?\\d{1,3}(?:,\\d{3})*(?:\\.\\d+)?$', flags: '', desc: 'Western digit grouping with commas every three digits.', match: ['1,234,567.89', '999', '-12,000'], nomatch: ['1234,567', '12,34'] },
  { id: 'lakh', name: 'Indian number format (lakh/crore)', cat: 'Numbers & money', pattern: '^(?:\\d{1,2},(?:\\d{2},)*\\d{3}|\\d{1,3})(?:\\.\\d+)?$', flags: '', desc: 'Indian grouping: last three digits, then groups of two (1,00,000).', match: ['1,00,000', '12,34,567.50', '999'], nomatch: ['1,000,000', '12,3456'] },
  { id: 'percent', name: 'Percentage', cat: 'Numbers & money', pattern: '^-?\\d+(?:\\.\\d+)?%$', flags: '', desc: 'Number followed by a percent sign.', match: ['50%', '12.5%', '-3%'], nomatch: ['50', '%50'] },
  { id: 'sci', name: 'Scientific notation', cat: 'Numbers & money', pattern: '^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)[eE][+-]?\\d+$', flags: '', desc: 'Number with an exponent, e.g. 6.022E23.', match: ['1e10', '6.022E23', '-1.5e-3'], nomatch: ['1e', 'e10', '12'] },
  { id: 'hexnum', name: 'Hexadecimal number', cat: 'Numbers & money', pattern: '^(?:0[xX])?[0-9a-fA-F]+$', flags: '', desc: 'Hex digits with an optional 0x prefix.', match: ['0xFF', 'deadBEEF'], nomatch: ['0xG1', '0x'] },
  { id: 'usd', name: 'US dollar amount', cat: 'Numbers & money', pattern: '^\\$\\d{1,3}(?:,\\d{3})*(?:\\.\\d{2})?$', flags: '', desc: 'Dollar sign, comma-grouped digits and optional cents.', match: ['$1,000.00', '$5'], nomatch: ['$1,00', '1000$', '$5.5'] },
  { id: 'inr', name: 'Rupee amount (₹)', cat: 'Numbers & money', pattern: '^₹\\s?(?:\\d{1,2},(?:\\d{2},)*\\d{3}|\\d{1,3})(?:\\.\\d{1,2})?$', flags: '', desc: 'Rupee sign with Indian digit grouping and optional paise.', match: ['₹1,00,000.00', '₹ 500', '₹12,34,567'], nomatch: ['Rs 500', '₹1,000,000'] },

  // Dates & times
  { id: 'isodate', name: 'Date (YYYY-MM-DD)', cat: 'Dates & times', pattern: '^\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])$', flags: '', desc: 'ISO 8601 calendar date. Does not check days per month.', match: ['2026-12-04', '1999-01-31'], nomatch: ['2026-13-01', '2026-1-5', '2026/12/04'] },
  { id: 'dmy', name: 'Date (DD/MM/YYYY)', cat: 'Dates & times', pattern: '^(?:0[1-9]|[12]\\d|3[01])\\/(?:0[1-9]|1[0-2])\\/\\d{4}$', flags: '', desc: 'Day/month/year, as used in India, the UK and most of the world.', match: ['04/12/2026', '31/01/2026'], nomatch: ['32/01/2026', '4/12/2026', '12-04-2026'] },
  { id: 'mdy', name: 'Date (MM/DD/YYYY)', cat: 'Dates & times', pattern: '^(?:0[1-9]|1[0-2])\\/(?:0[1-9]|[12]\\d|3[01])\\/\\d{4}$', flags: '', desc: 'Month/day/year, as used in the United States.', match: ['12/04/2026', '01/31/2026'], nomatch: ['13/04/2026', '1/4/2026'] },
  { id: 'time24', name: 'Time (24-hour)', cat: 'Dates & times', pattern: '^(?:[01]\\d|2[0-3]):[0-5]\\d(?::[0-5]\\d)?$', flags: '', desc: 'HH:MM or HH:MM:SS from 00:00 to 23:59:59.', match: ['23:59', '09:05:30', '00:00'], nomatch: ['24:00', '9:5', '12:60'] },
  { id: 'time12', name: 'Time (12-hour, AM/PM)', cat: 'Dates & times', pattern: '^(?:0?[1-9]|1[0-2]):[0-5]\\d\\s?[AaPp][Mm]$', flags: '', desc: 'Hours 1-12 with AM or PM.', match: ['9:30 AM', '12:00pm', '07:15 PM'], nomatch: ['13:00 PM', '9:30', '0:30 AM'] },
  { id: 'iso8601', name: 'ISO 8601 date-time', cat: 'Dates & times', pattern: '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}(?::\\d{2}(?:\\.\\d+)?)?(?:Z|[+-]\\d{2}:?\\d{2})?$', flags: '', desc: 'Date and time joined by T, optional seconds, fraction and zone.', match: ['2026-12-04T10:15:30Z', '2026-12-04T10:15:30.123+05:30', '2026-12-04T10:15'], nomatch: ['2026-12-04 10:15:30', '2026-12-04'] },
  { id: 'duration', name: 'ISO 8601 duration', cat: 'Dates & times', pattern: '^P(?!$)(?:\\d+Y)?(?:\\d+M)?(?:\\d+W)?(?:\\d+D)?(?:T(?=\\d)(?:\\d+H)?(?:\\d+M)?(?:\\d+(?:\\.\\d+)?S)?)?$', flags: '', desc: 'Durations such as P3Y6M4DT12H30M5S or PT15M.', match: ['P3Y6M4DT12H30M5S', 'PT15M', 'P1W'], nomatch: ['P', 'PT', '3Y'] },

  // Identifiers & codes
  { id: 'uuid', name: 'UUID', cat: 'Identifiers & codes', pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$', flags: 'i', desc: 'RFC 9562 UUID versions 1-8 with the standard variant.', match: ['123e4567-e89b-12d3-a456-426614174000', '01938a5c-7b3e-7cc1-9f3e-2b5d8a1c0e4f'], nomatch: ['123e4567-e89b-12d3-c456-426614174000', '123e4567e89b12d3a456426614174000'] },
  { id: 'semver', name: 'Semantic version', cat: 'Identifiers & codes', pattern: '^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-((?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\\.(?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\\+([0-9a-zA-Z-]+(?:\\.[0-9a-zA-Z-]+)*))?$', flags: '', desc: 'Official SemVer 2.0.0 pattern with pre-release and build metadata groups.', match: ['1.0.0', '2.1.3-beta.1+build.5'], nomatch: ['1.0', '01.0.0', 'v1.0.0'] },
  { id: 'jwt', name: 'JSON Web Token', cat: 'Identifiers & codes', pattern: '^[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]*$', flags: '', desc: 'Three Base64url segments separated by dots.', match: ['eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.abc-_'], nomatch: ['eyJ.abc', 'a.b.c.d'] },
  { id: 'base64', name: 'Base64 string', cat: 'Identifiers & codes', pattern: '^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$', flags: '', desc: 'Standard padded Base64.', match: ['SGVsbG8=', 'SGk=', 'QUJD'], nomatch: ['SGVsbG8', 'SGV$bG8='] },
  { id: 'md5', name: 'MD5 hash', cat: 'Identifiers & codes', pattern: '^[a-f0-9]{32}$', flags: 'i', desc: '32 hex characters.', match: ['900150983cd24fb0d6963f7d28e17f72'], nomatch: ['900150983cd24fb0d6963f7d28e17f7', 'z00150983cd24fb0d6963f7d28e17f72'] },
  { id: 'sha256', name: 'SHA-256 hash', cat: 'Identifiers & codes', pattern: '^[a-f0-9]{64}$', flags: 'i', desc: '64 hex characters.', match: ['ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'], nomatch: ['ba7816bf'] },
  { id: 'gitsha', name: 'Git commit hash', cat: 'Identifiers & codes', pattern: '^[0-9a-f]{7,40}$', flags: '', desc: 'Short (7+) or full (40) lowercase hex commit ID.', match: ['a1b2c3d', 'adcf286f0f4bd2c8b3c4f4d2b0b1a7e2c9e1f3a4'], nomatch: ['a1b2c3', 'G1b2c3d'] },
  { id: 'card', name: 'Credit card number', cat: 'Identifiers & codes', pattern: '^(?:4\\d{12}(?:\\d{3})?|(?:5[1-5]\\d{2}|222[1-9]|22[3-9]\\d|2[3-6]\\d{2}|27[01]\\d|2720)\\d{12}|3[47]\\d{13}|6(?:011|5\\d{2})\\d{12}|3(?:0[0-5]|[68]\\d)\\d{11}|(?:2131|1800|35\\d{3})\\d{11})$', flags: '', desc: 'Visa, Mastercard, Amex, Discover, Diners and JCB numbers without spaces.', match: ['4111111111111111', '5555555555554444', '378282246310005'], nomatch: ['1234567890123456', '41111111111'], note: 'Checks the format only, not the Luhn checksum.' },
  { id: 'password', name: 'Strong password', cat: 'Identifiers & codes', pattern: '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}$', flags: '', desc: 'At least 8 characters with lowercase, uppercase, a digit and a symbol.', match: ['Passw0rd!', 'S3cure#Key'], nomatch: ['password', 'Passw0rd', 'Sh0rt!'] },
  { id: 'username', name: 'Username', cat: 'Identifiers & codes', pattern: '^[a-zA-Z][a-zA-Z0-9_]{2,15}$', flags: '', desc: '3-16 characters: letters, digits and underscores, starting with a letter.', match: ['john_doe', 'User123'], nomatch: ['1user', 'ab', 'user-name'] },
  { id: 'jsident', name: 'JavaScript identifier', cat: 'Identifiers & codes', pattern: '^[A-Za-z_$][A-Za-z0-9_$]*$', flags: '', desc: 'ASCII variable name valid in JavaScript.', match: ['myVar', '_private', '$el'], nomatch: ['1abc', 'my-var'] },
  { id: 'handle', name: 'Social media handle', cat: 'Identifiers & codes', pattern: '^@?[A-Za-z0-9_]{1,15}$', flags: '', desc: 'X (Twitter) style handle: up to 15 letters, digits or underscores.', match: ['@toolnest', 'jane_doe'], nomatch: ['@this_handle_is_too_long', 'jane.doe'] },

  // Contact & addresses
  { id: 'e164', name: 'International phone (E.164)', cat: 'Contact & addresses', pattern: '^\\+[1-9]\\d{6,14}$', flags: '', desc: 'Plus sign, country code and number, up to 15 digits, no spaces.', match: ['+14155552671', '+919876543210'], nomatch: ['14155552671', '+0123456'] },
  { id: 'usphone', name: 'US phone number', cat: 'Contact & addresses', pattern: '^(?:\\+1[\\s.-]?)?\\(?[2-9]\\d{2}\\)?[\\s.-]?\\d{3}[\\s.-]?\\d{4}$', flags: '', desc: 'NANP numbers with optional +1, brackets, spaces, dots or dashes.', match: ['(415) 555-2671', '415-555-2671', '+1 415.555.2671'], nomatch: ['555-2671', '(123) 555-2671'] },
  { id: 'zip', name: 'US ZIP code', cat: 'Contact & addresses', pattern: '^\\d{5}(?:-\\d{4})?$', flags: '', desc: 'Five digits with optional ZIP+4.', match: ['94105', '94105-1234'], nomatch: ['9410', '94105-12'] },
  { id: 'ukpost', name: 'UK postcode', cat: 'Contact & addresses', pattern: '^(?:[A-Z]{1,2}\\d[A-Z\\d]?|GIR) ?\\d[A-Z]{2}$', flags: 'i', desc: 'UK postcode with optional space.', match: ['SW1A 1AA', 'M1 1AE', 'B33 8TH', 'DN55 1PT'], nomatch: ['12345', 'SW1A1A'] },
  { id: 'capost', name: 'Canadian postal code', cat: 'Contact & addresses', pattern: '^[ABCEGHJ-NPRSTVXY]\\d[ABCEGHJ-NPRSTV-Z] ?\\d[ABCEGHJ-NPRSTV-Z]\\d$', flags: 'i', desc: 'Letter-digit-letter digit-letter-digit, excluding letters Canada Post does not use.', match: ['K1A 0B1', 'M5V3L9'], nomatch: ['D1A 0B1', 'K1A 0B'] },
  { id: 'latlng', name: 'Latitude, longitude', cat: 'Contact & addresses', pattern: '^[-+]?(?:[1-8]?\\d(?:\\.\\d+)?|90(?:\\.0+)?),\\s*[-+]?(?:180(?:\\.0+)?|(?:1[0-7]\\d|[1-9]?\\d)(?:\\.\\d+)?)$', flags: '', desc: 'Decimal coordinates within ±90 and ±180.', match: ['28.6139, 77.2090', '-33.8688,151.2093'], nomatch: ['91.0, 10.0', '45.0, 181.0'] },

  // India
  { id: 'pin', name: 'Indian PIN code', cat: 'India', pattern: '^[1-9]\\d{2}\\s?\\d{3}$', flags: '', desc: 'Six-digit postal index number; the first digit is never 0.', match: ['110001', '560 034'], nomatch: ['011001', '11001'] },
  { id: 'inmobile', name: 'Indian mobile number', cat: 'India', pattern: '^(?:\\+91[\\s-]?|0)?[6-9]\\d{9}$', flags: '', desc: '10 digits starting with 6-9, optional +91 or 0 prefix.', match: ['9876543210', '+91 9876543210', '09876543210'], nomatch: ['5876543210', '987654321'] },
  { id: 'pan', name: 'PAN card number', cat: 'India', pattern: '^[A-Z]{3}[ABCFGHLJPT][A-Z]\\d{4}[A-Z]$', flags: '', desc: 'Five letters (4th = holder type), four digits, one letter.', match: ['ABCPE1234F', 'AAACB1234C'], nomatch: ['ABCDE1234F', 'ABCP1234F', 'abcpe1234f'] },
  { id: 'gstin', name: 'GSTIN', cat: 'India', pattern: '^\\d{2}[A-Z]{5}\\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$', flags: '', desc: 'State code, PAN, entity number, the letter Z and a check character.', match: ['27AAPFU0939F1ZV', '29ABCDE1234F1Z5'], nomatch: ['27AAPFU0939F1AV', '27AAPFU0939F1Z'] },
  { id: 'aadhaar', name: 'Aadhaar number', cat: 'India', pattern: '^[2-9]\\d{3}\\s?\\d{4}\\s?\\d{4}$', flags: '', desc: '12 digits, not starting with 0 or 1, optionally grouped in fours.', match: ['2345 6789 0123', '987654321098'], nomatch: ['1234 5678 9012', '2345 6789 012'], note: 'Format only; the Verhoeff check digit is not validated.' },
  { id: 'ifsc', name: 'IFSC code', cat: 'India', pattern: '^[A-Z]{4}0[A-Z0-9]{6}$', flags: '', desc: 'Bank code, a zero, then a six-character branch code.', match: ['SBIN0001234', 'HDFC0ABC123'], nomatch: ['SBIN1001234', 'SBI00012345'] },
  { id: 'vehicle', name: 'Indian vehicle registration', cat: 'India', pattern: '^[A-Z]{2}[ -]?\\d{1,2}[ -]?[A-Z]{1,3}[ -]?\\d{4}$', flags: '', desc: 'State code, district number, series letters and a 4-digit number.', match: ['MH 12 AB 1234', 'DL3CAB1234', 'KA01M1234'], nomatch: ['MH12AB12345', '12MHAB1234'], note: 'Bharat (BH) series plates use a different format.' },
  { id: 'upi', name: 'UPI ID', cat: 'India', pattern: '^[a-zA-Z0-9.\\-_]{2,256}@[a-zA-Z]{2,64}$', flags: '', desc: 'Payment address such as name@okaxis.', match: ['jane.doe@okaxis', '9876543210@paytm'], nomatch: ['name@', '@upi', 'name@bank1'] },

  // Text & code
  { id: 'trim', name: 'Leading/trailing whitespace', cat: 'Text & code', pattern: '^\\s+|\\s+$', flags: 'gm', desc: 'Whitespace at the start or end of each line; replace with nothing to trim.', match: ['  hello', 'hello  '], nomatch: ['hello'] },
  { id: 'dupwords', name: 'Repeated words', cat: 'Text & code', pattern: '\\b(\\w+)\\s+\\1\\b', flags: 'gi', desc: 'The same word twice in a row (typos like "the the").', match: ['Paris in the the spring', 'the The cat'], nomatch: ['the cat sat'] },
  { id: 'multispace', name: 'Multiple spaces', cat: 'Text & code', pattern: ' {2,}', flags: 'g', desc: 'Two or more spaces; replace with one space.', match: ['a  b'], nomatch: ['a b'] },
  { id: 'nonascii', name: 'Non-ASCII characters', cat: 'Text & code', pattern: '[^\\x00-\\x7F]', flags: 'g', desc: 'Any character outside 7-bit ASCII (accents, emoji, smart quotes).', match: ['café', '“quoted”'], nomatch: ['cafe'] },
  { id: 'emoji', name: 'Emoji', cat: 'Text & code', pattern: '\\p{Extended_Pictographic}', flags: 'gu', desc: 'Pictographic emoji characters (needs the u flag).', match: ['Hi 😀', 'Ship it 🚀'], nomatch: ['Hi :)'] },
  { id: 'hashtag', name: 'Hashtag', cat: 'Text & code', pattern: '#[\\p{L}\\p{N}_]+', flags: 'gu', desc: 'Hashtags in any language.', match: ['Love #coding', '#भारत'], nomatch: ['no tags here'] },
  { id: 'mdlink', name: 'Markdown link', cat: 'Text & code', pattern: '\\[([^\\]]+)\\]\\(([^)\\s]+)(?:\\s+"([^"]*)")?\\)', flags: 'g', desc: 'Markdown [text](url "title") links; groups: text, URL, title.', match: ['[ToolNest](https://example.com)', 'See [docs](/docs "Docs")'], nomatch: ['[text]', '(url)'] },
  { id: 'htmlcomment', name: 'HTML comment', cat: 'Text & code', pattern: '<!--[\\s\\S]*?-->', flags: 'g', desc: 'HTML/XML comments, including multi-line ones.', match: ['<!-- note -->', 'a<!--\nb\n-->c'], nomatch: ['<!- not ->'] },
  { id: 'fileext', name: 'File extension', cat: 'Text & code', pattern: '\\.([A-Za-z0-9]+)$', flags: '', desc: 'Extension at the end of a file name; group 1 holds it.', match: ['photo.jpg', 'archive.tar.gz'], nomatch: ['README'] },
  { id: 'winpath', name: 'Windows file path', cat: 'Text & code', pattern: '^[A-Za-z]:\\\\(?:[^\\\\/:*?"<>|\\r\\n]+\\\\)*[^\\\\/:*?"<>|\\r\\n]*$', flags: '', desc: 'Absolute path with a drive letter and backslashes.', match: ['C:\\Users\\Jane\\file.txt', 'D:\\'], nomatch: ['/usr/bin', 'C:/Users'] },
  { id: 'unixpath', name: 'Unix file path', cat: 'Text & code', pattern: '^\\/(?:[^\\/\\0]+\\/?)*$', flags: '', desc: 'Absolute POSIX path.', match: ['/usr/local/bin', '/'], nomatch: ['usr/bin', 'C:\\x'] },
];
