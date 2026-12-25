import type { CategoryId, ToolMeta } from './types';

/** Sub-headings inside a category page. The first pattern that matches a slug wins. */
const RULES: Partial<Record<CategoryId, [string, RegExp][]>> = {
  images: [
    ['Edit and fix', /^(photo-editor|aadhaar-masker|image-(crop|resize|rotate|flip|transform|curves|levels|perspective|red-eye|noise-remover|color-replace-image|tilt|upscale|redact|pixelate)|white-balance|auto-enhance|document-scanner|whiteboard|sharpen|blur|gamma|hue|rounded|circle|.*-shape-crop|image-border|ai-(face|image-up))/],
    ['Compress and resize', /(compress|resiz|optimizer|size-increaser|dimensions|dpi|aspect)/],
    ['Convert', /(-to-|convert|base64|pdf-images)/],
    ['Remove and extract', /(remov|extract|metadata|exif|palette|color-picker|transparent|green-screen|ai-)/],
    ['Effects and filters', /(filter|effect|sepia|invert|duotone|posterize|threshold|emboss|edge|sketch|halftone|pixel-art|colorize|vignette|grain|solarize|grayscale|glitch|mosaic|kaleid|shadow|stamp)/],
    ['Batch jobs', /^batch-/],
    ['Combine and lay out', /(slideshow|id-card|collage|combine|stitch|split|contact-sheet|sprite|grid|puzzle|before-after|compare|viewer)/],
    ['Frames and mockups', /(mockup|frame|studio|polaroid|window)/],
    ['Icons, stickers and graphics', /(favicon|icon|sticker|logo|banner|meme|caption|text-to|quote|ascii|placeholder|gif|highlight|background|pattern|gradient|noise|thumbnail|passport|photo|coloring|cross|watermark|color-blind)/],
  ],
  pdf: [
    ['Edit and sign', /(editor|studio|sign|annotate|form|redact|watermark|page-numbers|header|add-date|bates|flatten)/],
    ['Organise pages', /(merge|split|organizer|extract$|extract-odd|delete|reorder|rotate|duplicate|reverse|interleave|n-up|booklet|crop|resize|margins)/],
    ['Convert to PDF', /(-to-pdf|latex|for-forms)/],
    ['Convert from PDF', /(^pdf-to-|pdf-images|pdf-ocr|screenshot)/],
    ['Compress', /(compress|grayscale)/],
    ['Protect and unlock', /(protect|unlock|password|restrict|metadata)/],
    ['Inspect', /./],
  ],
  developer: [
    ['Regex, diff and text', /(^regex|diff|bracket|line-numbers|text-wrap|comma-sep|split-text|character-detector|line-ending|markdown|ascii-(banner|box|tree)|case-converter)/],
    ['JSON and data', /^(json-(?!to)|csv|toml)/],
    ['Format and minify', /(formatter|minif|beautif|validator|playground|-viewer)/],
    ['Encode, decode and hash', /(base(32|45|58|62|64|85)|encod|decod|hash|crc|adler|rot13|morse|hex|binary|octal|ascii-conv|unicode|punycode|quoted|escape|entities|jwt|jwk|pem|csr|hmac|signature)/],
    ['Generate code and types', /(json-to|sql-|xml-|protobuf|ini-|properties|yaml|dotenv|html-to|css-to|svg-to|mock|insert|in-clause|jsx)/],
    ['IDs and keys', /(uuid|ulid|nanoid|objectid|snowflake|secret|key|random|bcrypt|totp|basic-auth)/],
    ['HTTP and APIs', /(http|curl|fetch|axios|cookie|cors|csp|header|cache-control|content-type|url|query|utm|user-agent|mime|permissions-policy|graphql|openapi|webhook)/],
    ['Config files', /(nginx|docker|kubernetes|systemd|github-actions|editorconfig|gitignore|package-json|tsconfig|license|readme|changelog|htaccess|manifest|service-worker|robots|sitemap|-txt)/],
    ['Web and SEO', /(schema|meta|serp|title-length|keyword|heading|alt-text|accessibility|hreflang|canonical|og-|link|email|iframe|embed|picture|html-|favicon|app-icon)/],
    ['Text cases', /(-case$|^(upper|lower)case|slug|whitespace)/],
    ['Network and numbers', /(subnet|cidr|ip-|ipv6|port|chmod|base-converter|timestamp|cron|semver|px-to|clamp|viewport|grid)/],
    ['Images and color', /(color|contrast|image|sprite|tailwind|code-to)/],
    ['References', /(browser-info|git-|commit|reference|cheatsheet|table|commands|-list|library|status)/],
  ],
  text: [
    ['Count and check', /(count|analy|reading-time|readab|frequency|statistic|checker|duplicate-word|repeated|syllable|compare|diff|headline)/],
    ['Change case', /(-case$|case-converter|^(upper|lower)case|slug)/],
    ['Clean up', /(remove|clean|trim|strip|smart-quotes|fixer|redact|detector|accents)/],
    ['Lines and lists', /(line|list|sort|shuffle|column|comma|prefix|split|merge|join|wrap|truncate|alphabet|bullet)/],
    ['Extract', /extract/],
    ['Markdown and HTML', /(markdown|html|latex)/],
    ['Styled text', /(fancy|bold|italic|cursive|strike|upside|caps|bubble|zalgo|mirror|gothic|wide|square|double|script|leet|emoji|kaomoji|symbol|invisible|braille|nato|pig)/],
    ['Languages', /(hindi|typing|devanagari|translat|ai-)/],
    ['Write and create', /./],
  ],
  india: [
    ['Exam and form photos', /(photo|signature|thumb|passport|visa|kb|forms|exam)/],
    ['Tax and GST', /(tax|gst(?!-dubai)|tds|hra|rent-receipt)/],
    ['Loans and EMI', /(emi|loan|eligib|byaj)/],
    ['Savings and investing', /(sip|fd-|rd-|ppf|nps|epf|sukanya|nsc|kisan|scss|post-office|atal|swp|lumpsum|gold|silver|gratuity|leave|salary(?!-slip)|cgpa)/],
    ['Land and measures', /(land|bigha|gunta|cent-|marla|tola|stamp-duty|lakh|electricity|acre|hectare|sqft|sqm)/],
    ['Hindi and Indian languages', /(hindi|typing|kruti|unicode|devanagari|script|roman|sanskrit|urdu|language|alphabet)/],
    ['ID and code checks', /(validator|ifsc|pan)/],
    ['Documents and payments', /(aadhaar-masker|id-card|application|agreement|salary-slip|biodata|upi|cheque|rupee|resume|invoice|indian|number|passport|document)/],
    ['Time in India and abroad', /(^ist-|-to-ist)/],
    ['Everyday', /./],
  ],
  utilities: [
    ['Loans and savings', /(loan|emi|mortgage|interest|byaj|cagr|sip|saving|retire|inflation|credit-card|debt|net-worth|budget|72|fire|annuity|value|rent-vs|lease|afford|balance|emergency|subscription)/],
    ['Investing', /(stock|dividend|crypto|position|risk|pip|margin|bond|irr|npv|roi|rate)/],
    ['Everyday money', /(daily-supply|tip|split|discount|vat|unit-price|salary|overtime|hourly|currency|wedding|trip|party|cost|amount)/],
    ['Units and numbers', /(converter|unit|number-to|roman|percentage|ratio|proportion|average|px-to|golden|grid|aspect|dpi|resolution)/],
    ['Math', /(scientific|prime|gcd|factorial|exponent|logarithm|modulo|quadratic|fraction|statistic|deviation|percentile)/],
    ['Date and time', /(date|days|day|time|clock|week|year|age|birthday|countdown|stopwatch|pomodoro|iso|duration|moon)/],
    ['Home and building', /(paint|tile|concrete|brick|floor|wallpaper|roof|stair|tank|ac-ton|solar|inverter|led|fuel|mileage|tyre|electric)/],
    ['QR and barcodes', /(qr|barcode)/],
    ['Health and study', /(bmi|calorie|gpa|grade|sleep|pace|screen-dist)/],
    ['Sound', /(metronome|tone|noise)/],
    ['Notes and planners', /(notes|calendar|to-do|snippets|speech)/],
    ['Random and games', /(group-maker|random|dice|coin|wheel|lottery|tally|score|chess|reaction|click|zodiac|numerology)/],
  ],
  media: [
    ['Record and test', /(record|webcam|mic|speaker|sound-meter|tuner|teleprompter)/],
    ['Edit video', /(^video-(?!to|insp)|mute|merger|music|watermark|burn|slideshow)/],
    ['GIF', /gif/],
    ['Subtitles', /(subtitle|srt|vtt)/],
    ['Convert', /(-to-|converter|extract)/],
    ['Edit audio', /(audio|silence|vocal|bass|voice|8d|ringtone|stereo|normal)/],
    ['Sound makers', /./],
  ],
  education: [
    ['Algebra and calculus', /(graphing|(?<!chemical-)equation|matrix|determinant|derivative|integral|limit|sequence|fibonacci|complex|vector|set-|venn|truth|log|surd|bodmas)/],
    ['Geometry', /(triangle|pythag|trig|circle|^area|volume|perimeter|slope|distance|(^|-)line-)/],
    ['Numbers', /(division|multiplic|times|factor|lcm|scientific-not|significant|rounding|percent-error|root|mental|roman)/],
    ['Statistics', /(permut|probab|binomial|normal|z-score|confidence|sample|regression|t-test)/],
    ['Chemistry and biology', /(periodic|molar|chemical|dilution|ph-|gas|composition|empirical|half|electron|dna|punnett)/],
    ['Physics', /(kinematic|force|energy|momentum|work|projectile|ohm|resist|capac|led|volt|wave|lens|fall|pendul|pressure|heat|coulomb|gravity|velocity|planet|light|density|constants)/],
    ['Marks and attendance', /(attendance|marks|gpa|percent|rank|grade)/],
    ['Printables', /(worksheet|timetable|cornell|word-search|crossword|bingo|maze|sudoku|chart|tracing|seating|quiz|paper|planner|printable|badge|certificate|calendar)/],
    ['Practice and games', /(practice|speed|visualizer|flashcard|typing|spelling)/],
    ['Study and classroom', /./],
  ],
  converters: [
    ['Time zones', /(^|-)(ist|est|pst|gmt|utc|cet)(-|$)/],
    ['Files and code', /(html|svg|tiff|webp|jwk)/],
    ['Cooking and volume', /(cup|(^|-)ml(-|$)|spoon|liter|gallon)/],
    ['Length and distance', /(^cm-|-cm$|inch|(^|-)(feet|meters|mm)(-|$)(?!.*(sq|square))|mile|yard|height|light-year)/],
    ['Weight', /(kg|lbs|gram|stone|ton)/],
    ['Temperature', /(celsius|fahren|kelvin)/],
    ['Area', /(sq|acre|hectare|land)/],
    ['Sizes', /(size)/],
    ['Data and time', /(kb-|mb-|gb-|mbps|minutes|hours|seconds|days|weeks|timestamp|calendar)/],
    ['Energy, power and pressure', /(psi|bar|pascal|atm|joule|calor|kwh|hp-|kw-|btu|ftlb)/],
    ['Speed, numbers and more', /./],
  ],
  health: [
    ['Body measurements', /(bmi|body|weight|waist|surface)/],
    ['Food and water', /(water|macro|protein|calorie-(calc|def)|food|caffeine|alcohol)/],
    ['Exercise', /(step|walking|running|cycling|burned|heart-rate|rep-max|vo2|interval|pace|workout)/],
    ['Pregnancy, cycle and baby', /(ovul|period|pregn|baby)/],
    ['Readings and lab values', /(blood|chol|hba1c)/],
    ['Sleep and habits', /./],
  ],
  documents: [
    ['Applications and agreements', /(application-writer|agreement|salary-slip)/],
    ['Career', /(resume|cover-letter|letterhead|business-card|email-signature|meeting|visiting)/],
    ['Invitations and cards', /(invitation|biodata|thank|greeting)/],
    ['Certificates, badges and labels', /(certificate|badge|label|price-tag|ticket|id-card)/],
    ['Posters and menus', /(poster|flyer|menu|notice)/],
    ['Planners and paper', /./],
  ],
  business: [
    ['Invoices and documents', /(salary-slip|agreement|invoice|receipt|bill|quote-gen|purchase|packing|credit-note|challan|expense|letter|card|menu|label|price-tag|badge|signature|payment-rem|amount|indian|rupee)/],
    ['Profit and pricing', /(profit|margin|markup|break|pricing|discount|revenue|commission|ebitda|roi|payback|estimate|vat|gst)/],
    ['Marketing numbers', /(roas|conversion|ctr|cpm|cpc|lifetime|email-mark|ab-test|nps-score|churn|saas|utm|keyword|serp|title|headline)/],
    ['Cash and operations', /(cash|working|burn|inventory|reorder|eoq|employee|salary|freelance|hourly|loan|mortgage|interest|irr|npv|stock|value)/],
    ['Planning boards', /(swot|okr|gantt|org-chart|kanban|decision|eisenhower|meeting|name-gen|planner)/],
    ['QR and barcodes', /(qr|barcode)/],
    ['Logos, flyers and invitations', /(logo|banner|flyer|invitation|ticket|notice)/],
    ['Shop, tax and finance', /(shop-kit|tax|tds|emi|cagr|cheque)/],
    ['Hiring, web and customers', /./],
  ],
  social: [
    ['Post and cover images', /(-image|image-|banner|cover|thumbnail|og-|quote|collage|studio|mockup|poster|invitation|card)/],
    ['Captions and hashtags', /(caption|hashtag|counter|line-break|thread|extract|headline)/],
    ['Styled text', /(text|emoji|kaomoji|symbol|invisible|script)/],
    ['Video and stickers', /(video|gif|sticker|subtitle|meme|audio)/],
    ['Links, chats and QR', /./],
  ],
  security: [
    ['Passwords and secrets', /(password|passphrase|pin-|random|secret|username|bcrypt|htpasswd|totp)/],
    ['Encrypt and sign', /(encrypt|decrypt|key-|jwt|hash|jwk|pem|csr|signature|stegan|hmac|basic-auth|base64|uuid|crc)/],
    ['Remove private data', /(aadhaar|exif|metadata|redact|blur|face|url-cleaner|obfus|watermark)/],
    ['PDF security', /pdf/],
    ['Web security', /./],
  ],
  data: [
    ['CSV and tables', /(csv|tsv|column)/],
    ['JSON', /json/],
    ['Excel, XML, YAML and TOML', /(excel|xml|yaml|toml)/],
    ['Statistics', /./],
  ],
  files: [
    ['ZIP archives', /^zip/],
    ['Rename, split and join', /(rename|splitter|joiner|batch|contact-sheet)/],
    ['Look inside and compare', /(compare|duplicate|inspector|analyzer|detector|hex|mime|hash|crc)/],
    ['Lock and convert', /./],
  ],
  ai: [
    ['Photos', /(background|face|image|depth|object)/],
    ['Speech, translation and summaries', /(speech|subtitle|translat|summar)/],
    ['Read and sort text', /./],
  ],
  design: [
    ['Color', /(color|palette|contrast|tailwind)/],
    ['Gradients and backgrounds', /(gradient|^background|pattern|noise|mesh)/],
    ['CSS generators', /(css|shadow|radius|glass|neumor|brutal|clamp|flexbox|bezier|loader)/],
    ['Type and spacing', /(type|font|spacing|px-to|viewport|grid-calc|golden|aspect|dpi|lorem|units|paper|ratio)/],
    ['SVG and icons', /(svg|icon|favicon|logo|sprite|emoji|symbol|kaomoji)/],
    ['Mockups and images', /./],
  ],
};

export function groupTools(cat: CategoryId, tools: ToolMeta[]): { name: string; id: string; tools: ToolMeta[] }[] {
  const rules = RULES[cat] ?? [];
  const out = new Map<string, ToolMeta[]>(rules.map(([n]) => [n, []]));
  const rest: ToolMeta[] = [];
  for (const t of tools) {
    const hit = rules.find(([, re]) => re.test(t.slug));
    if (hit) out.get(hit[0])!.push(t);
    else rest.push(t);
  }
  const list = [...out].map(([name, l]) => ({ name, tools: l }));
  if (rest.length) list.push({ name: rules.length ? 'More' : 'All tools', tools: rest });
  return list
    .filter((g) => g.tools.length)
    .map((g) => ({ ...g, id: g.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') }));
}
