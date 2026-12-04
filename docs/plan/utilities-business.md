# utilities-business — calculators, converters, timers, business documents

Metadata: `src/tools/utilities/meta.ts` (already has percentage-calculator, length-converter), `src/tools/business/meta.ts`. Categories `utilities`, `business`.
Use `calcTool` and `unitTool` heavily (one module can implement several converters via a map). Libraries: qrcode (QR), jsqr (scan), jsbarcode (barcodes), jspdf + jspdf-autotable (invoices as real PDFs), chart.js (optional charts).
Money: let the user pick a currency where relevant (`money(n, code)`); default USD for generic tools, but include INR in the currency list near the top.

## utilities (reference)
- `scientific-calculator-pro` — Scientific Calculator Pro — expression input, history, memory, deg/rad, functions; safe expression parser (no eval). featured
- `scientific-calculator` — simpler button calculator
- `unit-converter` — Unit Converter hub — length, mass, temperature, data, speed, area, volume, time, pressure, energy (tabs). popular, featured
- `length-converter` (exists), `weight-converter`, `temperature-converter`, `speed-converter`, `area-converter`, `volume-converter`, `bytes-converter` (decimal & binary)
- `compound-interest`, `simple-interest` [also: business], `cagr-calculator`, `loan-calculator`, `emi-calculator` [also: india] (amortization table + chart). popular, `sip-calculator` [also: india], `inflation-calculator`, `savings-goal`, `rule-of-72`, `mortgage-calculator` [also: business]
- `percentage-calculator` (exists), `percentage-change`, `ratio-calculator`, `proportion-calculator`, `average-calculator`, `weighted-average`
- `discount-calculator`, `tip-calculator`, `split-bill`, `unit-price`, `vat-calculator` (VAT / GST / Sales Tax: add/remove) [also: business]
- `time-calculator` (add/subtract h:m:s), `date-difference`, `timezone-converter` (Intl time zones, meeting planner row), `world-clock` (live, add cities), `week-number`, `iso-8601-formatter`, `relative-time`, `countdown-timer` (to a date), `duration-calculator`, `working-days` (exclude weekends + custom holidays), `add-days`
- `resolution-calculator` — screen resolution / PPI / scaling
- `prime-checker` (+ factorization), `gcd-lcm`, `factorial-calculator` (BigInt), `exponent-calculator`, `logarithm-calculator`, `modulo-calculator`, `quadratic-solver` (complex roots), `fraction-calculator`
- `qr-generator` — QR Code Generator — URL/text/Wi-Fi/email/phone/SMS/vCard, colors, error correction, size, logo overlay, PNG/SVG [also: business, social]. popular, featured
- `wifi-qr` — Wi-Fi QR Code, `vcard-qr` — Contact QR Code [also: business]
- `qr-scanner` — QR Code Scanner — from image/screenshot/paste or camera (jsqr + getUserMedia) [accepts: image]
- `barcode-generator` — Code 128, EAN-13, UPC-A, EAN-8, Code 39, ITF (jsbarcode), PNG/SVG [also: business]
- `ean-barcode`, `upc-barcode` — fixed-format variants (check digit calc)
- `random-number`, `random-color`, `random-name` (embedded first/last name lists, multiple cultures incl. Indian names), `random-picker` (spin-the-wheel animation), `dice-roller` (dice & coin flip)
- `roman-numerals`, `number-to-words` (international: million/billion), `amount-in-words` (cheque writer: currency words, both international and Indian lakh/crore styles) [also: business, india]
- `stopwatch` (laps), `timer` (countdown timer with alarm sound via Web Audio), `pomodoro-timer` (cycles, notifications)
- `bmi-calculator`, `calorie-calculator` (TDEE, Mifflin-St Jeor), `age-calculator` (years/months/days, next birthday), `fuel-cost-calculator`, `electricity-cost-calculator`, `pace-calculator`
- `salary-calculator` (hourly ⇄ annual) [also: business], `roi-calculator` [also: business], `freelance-rate-calculator` [also: business]
- (owned elsewhere, don't build: statistics-calculator, timestamp-converter, unix-timestamp, number-base-converter, px-to-rem, viewport-calculator, grid-calculator, golden-ratio, aspect-ratio, dpi-calculator, tone-generator, noise-generator, metronome)

## utilities NEW (isNew: true)
- `gpa-calculator` — GPA / CGPA calculator (credits & grades), `cgpa-to-percentage` (CBSE ×9.5 and custom) [also: india]
- `grade-calculator` — weighted grade / final exam needed
- `sleep-calculator` — best bed/wake times by 90-minute cycles
- `pregnancy-due-date` — due date & week-by-week from LMP (general info, not medical advice)
- `loan-comparison` — compare 2–3 loans side by side
- `credit-card-payoff` — months to pay off & total interest
- `retirement-calculator` — corpus needed & monthly saving
- `budget-planner` — 50/30/20 budget split
- `net-worth-calculator`
- `currency-converter` — manual-rate converter (user enters rate; no live rates, explain why) — optional, low priority
- `meeting-cost-calculator`
- `binary-calculator`? (developer owns number base) — skip

## business (reference)
- `invoice-generator` — Invoice Generator — company & client details, logo, line items, tax, discount, notes, currency, save as real PDF (jsPDF + autotable), remember details (localStorage). popular, featured
- `receipt-generator`, `quote-generator` (validity date), `bill-generator`, `expense-report`, `packing-slip` (no prices), `purchase-order`, `proforma-invoice`, `credit-note` — share one document engine module (`_doc.ts`) with variants
- `invoice-hours` — Timesheet to Invoice — hours × rate per day/task → invoice PDF
- `profit-margin`, `markup-calculator`, `break-even-calculator`, `revenue-calculator` (monthly growth table), `commission-calculator`
- `roas-calculator`, `conversion-rate`, `ctr-calculator`, `cpm-calculator`, `cpc-calculator`
- (owned elsewhere: signature-extractor, utm-builder; listed in business via their owners' `also`)

## business NEW (isNew: true)
- `business-name-generator` — keyword-based name ideas (prefix/suffix combos, no availability claims)
- `payback-period-calculator`
- `cash-flow-forecast` — simple 12-month cash-flow table
- `customer-lifetime-value` — CLV / CAC ratio
- `pricing-calculator` — cost-plus & target margin pricing
- `discount-margin-impact` — sales needed to keep profit after a discount
