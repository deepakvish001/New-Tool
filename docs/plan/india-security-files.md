# india-security-files — India tools, security tools, file tools

Metadata: `src/tools/india/meta.ts`, `src/tools/security/meta.ts`, `src/tools/files/meta.ts` (files/meta.ts already has file-hash). Categories `india`, `security`, `files`.
Libraries: qrcode, jszip, exifr, @noble/hashes, Web Crypto (AES-GCM, PBKDF2, RSA, ECDSA, Ed25519 where supported).

## india (all NEW, set isNew: true)
Use INR formatting (`money(n, 'INR')`, Indian grouping 1,00,000) everywhere. Show the formula/assumptions in a `note`. For tax rules, show the slab table used and a clear "verify with the Income Tax Department / a CA" disclaimer.
- `income-tax-calculator` — Income Tax Calculator (India) — new vs old regime side by side for FY 2025-26 (AY 2026-27): new regime slabs 0–4L nil, 4–8L 5%, 8–12L 10%, 12–16L 15%, 16–20L 20%, 20–24L 25%, >24L 30%; std deduction ₹75,000 (salaried); 87A rebate up to ₹60,000 when taxable income ≤ ₹12L (with marginal relief). Old regime: 0–2.5L nil, 2.5–5L 5%, 5–10L 20%, >10L 30% (60+/80+ senior slabs), std deduction ₹50,000, 87A rebate ₹12,500 up to ₹5L, deductions 80C (1.5L), 80D, HRA, home-loan interest 24(b) (2L), NPS 80CCD(1B) 50k. Surcharge tiers (10/15/25/37%, new regime capped at 25%) and 4% cess. Recommend the cheaper regime. popular, featured
- `gst-calculator` — GST Calculator — add/remove GST, rates 0.25/3/5/12/18/28 and custom, CGST+SGST vs IGST split. popular, featured
- `gst-invoice-generator` — GST Invoice Generator — GSTIN, HSN/SAC, place of supply, CGST/SGST/IGST auto, amount in words (Indian), PDF (jspdf + jspdf-autotable). featured
- `upi-qr-generator` — UPI QR Code Generator — `upi://pay?pa=<vpa>&pn=<name>&am=<amount>&cu=INR&tn=<note>`; validate VPA format; PNG/SVG; printable "Scan to pay" card. popular, featured
- `pan-validator` — PAN Validator — format check (AAAAA9999A), 4th-letter holder type (P person, C company, H HUF, F firm…). Validate format only; never look up anything.
- `gstin-validator` — GSTIN Validator — format + check-digit (base-36 mod algorithm), state code → state name, embedded PAN
- `aadhaar-validator` — Aadhaar Number Format Check — 12 digits, first digit 2–9, Verhoeff checksum; strong privacy note (runs locally, nothing stored), masked display XXXX XXXX 1234
- `ifsc-validator` — IFSC Code Format Checker — 4 letters + 0 + 6 alphanumerics, bank code → bank name for major banks (embedded small map)
- `indian-number-words` — Number to Words (Indian) — lakh/crore system, English + Hindi words
- `rupees-in-words` — Rupees in Words — cheque format "Rupees … Only", paise support
- `lakh-crore-converter` — Lakh/Crore ⇄ Million/Billion converter
- `fd-calculator` — Fixed Deposit (compounding quarterly/monthly/yearly, senior citizen extra rate field)
- `rd-calculator` — Recurring Deposit (quarterly compounding, standard bank formula)
- `ppf-calculator` — PPF (15 years, yearly contributions, 7.1% default editable, year table)
- `sukanya-samriddhi-calculator` — SSY (deposits for 15 years, maturity at 21, 8.2% default editable)
- `nps-calculator` — NPS (corpus, annuity %, pension estimate)
- `epf-calculator` — EPF (employee 12% + employer 3.67% EPF share, salary growth, interest 8.25% default)
- `hra-calculator` — HRA Exemption (metro 50% / non-metro 40%, rent − 10% basic, actual HRA; least of three)
- `gratuity-calculator` — Gratuity (15/26 × last salary × years, ₹20L cap)
- `salary-in-hand-calculator` — CTC to In-hand Salary (basic %, HRA, PF, professional tax, income tax via new regime)
- `lumpsum-calculator` — Mutual fund lumpsum returns
- `swp-calculator` — Systematic Withdrawal Plan
- `step-up-sip-calculator` — SIP with yearly step-up
- `home-loan-eligibility` — eligibility by income, FOIR (50%), rate, tenure
- `hindi-typing` — Hindi Typing (Roman → Devanagari transliteration as you type, phonetic rules like "namaste" → "नमस्ते"; build your own rule table in `_translit.ts`) [also: text]
- `devanagari-numerals` — Devanagari ⇄ Western digits (०१२३४५६७८९) [also: text]
- `ist-converter` — IST time zone converter (IST ⇄ any zone, meeting overlap)
- `indian-currency-denomination` — cash denomination counter (₹2000…₹1 notes/coins → total in words)
- `vehicle-fuel-cost-india`? skip. `cibil-score-range`? skip.

## security (reference)
- `password-generator` — length, character sets, exclude similar, entropy estimate, bulk; crypto.getRandomValues. popular, featured
- `passphrase-generator` — embed a word list (~2,000+ common English words in `_words.ts`), separator, capitalization, numbers, entropy
- `random-string` — Random String Generator [also: developer]
- `secret-generator` — Secret Key Generator — hex/base64/base64url, 128–512 bits, for JWT secrets/API keys [also: developer]
- `exif-viewer` — EXIF Viewer (exifr) — camera, GPS (map link), all tags
- `exif-remover` — EXIF Remover — strip metadata from JPEG/PNG/WebP (JPEG: remove APP1/APP13 segments losslessly), batch, ZIP
- `text-redactor` — Text Redactor — auto-detect & black out emails, phones, card numbers, Aadhaar/PAN, IPs, custom words [also: text]
- `jwt-inspect` — Token Inspector — JWT claims, expiry countdown, warnings (alg none, long expiry)
- `random-hex`, `random-base64`, `pin-generator`
- `encrypt-file` — Encrypt File — AES-256-GCM with PBKDF2 (≥ 310k iterations, random salt & IV), self-describing header, `.enc` download [also: files]
- `decrypt-file` — Decrypt File — matching format; clear error on wrong password [also: files]
- `encrypt-text`, `decrypt-text` — same scheme, base64 output [also: text]
- `totp-generator` — 2FA Code Generator (TOTP, RFC 6238) — base32 secret or otpauth:// URI, live code + countdown, SHA1/256/512, digits, period; also generate a new secret + QR [also: developer]
- `key-pair-generator` — Ed25519 / ECDSA P-256 / RSA via WebCrypto, PEM/JWK export [also: developer]
- `ssh-key-generator` — OpenSSH public key format (ssh-ed25519 / ssh-rsa) + PKCS8 private PEM (explain how to convert if OpenSSH private format isn't produced) [also: developer]
- `rsa-key-generator` — RSA 2048/3072/4096 PEM [also: developer]

## security NEW (isNew: true)
- `password-strength-checker` — entropy, crack-time estimate, common-password check (embed top ~1,000 list), pattern warnings; runs locally
- `bcrypt-generator` — bcrypt hash & verify (install `bcryptjs` with the flock rule) [also: developer]
- `htpasswd-generator` — Apache htpasswd lines (bcrypt via bcryptjs or SHA1 {SHA})
- `steganography` — hide/reveal a text message inside a PNG (LSB), optional password (AES-GCM)
- `username-generator` — random usernames (adjective+noun+number)
- `credit-card-validator` — Luhn check + card network detection (format only; note never to enter real card details on untrusted sites)

## files (reference)
- `file-inspector` — type (magic bytes), signature, size, dates, hashes, first bytes hex. featured
- `zip-tool` — ZIP Extractor — browse, preview text/images, extract selected or all. popular, featured [accepts: zip]
- `zip-create` — ZIP Creator — add files & folders (webkitdirectory), compression level, ZIP download. popular
- `file-type-detector` — by magic bytes, not name (embed a signature table: 60+ formats)
- `file-size-analyzer` — sizes per file/type for a folder, chart
- `batch-rename` — Batch Rename — patterns ({name}, {n}, {ext}, {date}), find/replace, case, preview, download as ZIP
- `duplicate-files` — Duplicate File Finder — content hash (SHA-256), group duplicates
- `file-compare` — File Compare — byte-for-byte, first difference offset, hashes
- `folder-inspector` — Folder Overview — count files by type, largest files
- `zip-browser` — Archive Browser — tree view, sizes, compression ratio without extracting
- `hex-viewer` — Hex Viewer — virtualized hex/ASCII view of large files, search hex/text, go to offset [also: developer]
- `file-hash` (exists)

## files NEW (isNew: true)
- `file-splitter` — split a large file into N parts (by size), ZIP or separate downloads
- `file-joiner` — join parts back in order (verify with hash)
- `text-encoding-converter` — convert text files between UTF-8, UTF-16, Windows-1252, ISO-8859-x, Shift_JIS (TextDecoder; encode UTF-8/16 out), detect BOM
- `line-ending-converter` — CRLF ⇄ LF ⇄ CR for many files, ZIP
- `file-to-data-uri` — any file → data URI (size warning)
