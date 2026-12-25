import type { SeoFile } from './types';

export default {
  // ---------------------------------------------------------------- calculators
  'scientific-calculator': {
    about:
      'Type a whole expression such as 2(3+4)^2 or √(144)+5! and see the answer forming as you type; Enter or = confirms it. Brackets and the usual order of operations are respected, and a missing multiplication sign is understood. Keys cover sin, cos, tan, ln, log, powers, roots, factorial and percent. Angles are in degrees until you switch to RAD, which is the usual reason for a wrong sine. Leave commas out of big numbers: write 1000, not 1,000.',
    steps: [
      'Choose DEG or RAD at the top if you use sin, cos or tan.',
      'Type the expression, or tap the keys. A preview of the result appears below it.',
      'Press Enter or = to finish. Ans brings the last result into the next calculation.',
      'Press "Copy result" to take the number with you.',
    ],
    faq: [
      { q: 'Why is sin(30) not 0.5 on my calculator?', a: 'The calculator is set to radians. Switch to DEG and sin(30) gives 0.5; in RAD the same input means 30 radians and gives about −0.988.' },
      { q: 'What is the difference between log and ln?', a: 'log is base 10, so log(1000) = 3. ln is the natural logarithm with base e, so ln(e) = 1.' },
      { q: 'How does the % key work here?', a: 'After plus or minus it is a percentage of the first number: 200 + 10% = 220. After a multiplication it is a plain hundredth: 200 × 10% = 20.' },
    ],
  },
  'percentage-calculator': {
    about:
      'Three everyday questions, one form. "What is X% of Y?" gives 15% of 200 = 30. "X is what % of Y?" turns 432 marks out of 500 into 86.4%. "% change from X to Y" shows that a rent going from 12,000 to 13,200 rose by 10%, along with the difference. The answer updates as you type. For the change, order matters: X is the old value and Y the new one, so swapping them gives a different percentage.',
    steps: [
      'Pick the question under "Calculate".',
      'Enter X and Y as they stand in the question you picked.',
      'Read the answer. For a change you also see the difference.',
    ],
    faq: [
      { q: 'How do I calculate the percentage of my marks?', a: 'Choose "X is what % of Y?", put the marks you scored in X and the total marks in Y. For 432 out of 500 the answer is 86.4%.' },
      { q: 'A price fell 20% and then rose 20%. Why is it not back where it started?', a: 'The rise is counted on the smaller price. 100 falls to 80, and 20% of 80 is only 16, so it ends at 96.' },
      { q: 'How do I find the original price before a discount?', a: 'Divide the sale price by (1 − discount ÷ 100). An item at 750 after 25% off was 750 ÷ 0.75 = 1,000 before.' },
    ],
  },
  'length-converter': {
    title: 'CM to Inches, Feet to Metres Converter',
    about:
      'Convert a height, a screen size, a road distance or a machine part between ten units, from micrometres to nautical miles. Enter one value and the result appears in large type, with the same length in every other unit in the table below. It opens on centimetres to inches. Feet and inches are separate units here, so a height such as 5 ft 7 in has to be entered as 67 inches, which gives 170.18 cm.',
    faq: [
      { q: 'How many centimetres are in 5 feet 7 inches?', a: '170.18 cm. Multiply the feet by 12, add the inches (5 × 12 + 7 = 67), then multiply by 2.54.' },
      { q: 'Is 1 inch exactly 2.54 cm?', a: 'Yes, it is defined that way, so inch, foot, yard and mile conversions here are exact rather than rounded factors.' },
      { q: 'What is the difference between a mile and a nautical mile?', a: 'A road mile is 1.609344 km. A nautical mile, used at sea and in the air, is 1.852 km.' },
    ],
  },
  'weight-converter': {
    title: 'KG to LBS Converter: Grams, Ounces, Stone',
    about:
      'Gym plates in pounds, a recipe in ounces, a parcel limit in kilograms. Type the weight once and read it in 13 units, from micrograms to US and UK tons, including carats for gemstones and troy ounces for gold and silver. For example, 70 kg is 154.32 lb. Watch the names that look alike: a kitchen ounce is 28.35 g but a troy ounce is 31.10 g, and a ton can be 1,000 kg, 907.18 kg or 1,016.05 kg depending on the country.',
    faq: [
      { q: 'How do I convert kg to pounds in my head?', a: 'Double the kilograms and add 10%. 70 kg becomes 140 + 14 = 154 lb, very close to the exact 154.32.' },
      { q: 'Which ounce is used for gold?', a: 'The troy ounce, 31.1034768 g. Choose "Troy ounces" for precious metals; the ordinary ounce is about 9% lighter.' },
      { q: 'Can I convert tola to grams?', a: 'Tola is not in the list. One tola is about 11.66 g, so multiply the tola by 11.6638 and enter the result as grams.' },
    ],
  },
  'temperature-converter': {
    title: 'Celsius to Fahrenheit Converter',
    about:
      'Enter a temperature and see it in Celsius, Fahrenheit, Kelvin and Rankine together. Common reasons to look this up: an oven recipe that says 350 °F (176.7 °C), a thermometer that reads 100.4 °F (38 °C), or a weather report from abroad. Unlike length or weight, these scales do not start at the same zero, so multiplying alone is not enough. The rule is °F = °C × 9/5 + 32, and backwards °C = (°F − 32) × 5/9.',
    faq: [
      { q: 'What is 100.4 °F in Celsius?', a: 'Exactly 38 °C. A normal body temperature of about 98.6 °F is 37 °C.' },
      { q: 'What is 180 °C in Fahrenheit for an oven?', a: '180 °C is 356 °F, usually rounded to 350 °F in recipes. For a fan oven follow the lower temperature your recipe gives.' },
      { q: 'At what temperature are Celsius and Fahrenheit equal?', a: 'At −40. Enter −40 and both scales show the same number.' },
    ],
  },
  'speed-converter': {
    title: 'KM/H to MPH Converter: Knots, M/S, Mach',
    about:
      'Set to km/h and mph when it opens, with 100 km/h shown as 62.14 mph. Metres per second (physics problems and wind speed), knots (ships, aircraft and cyclone warnings), feet per second, Mach and the speed of light are there too. Every unit is listed at once, so one entry answers all of them. Mach here means the speed of sound at 20 °C, 343 m/s. Aircraft fly in much colder air where sound is slower, so their real Mach number is higher than this figure.',
    faq: [
      { q: 'How do I convert m/s to km/h?', a: 'Multiply by 3.6. A runner at 10 m/s is moving at 36 km/h. To go the other way, divide by 3.6.' },
      { q: 'What is 60 mph in km/h?', a: '96.56 km/h. For a quick estimate multiply miles by 1.6.' },
      { q: 'How fast is one knot?', a: 'One nautical mile per hour, which is 1.852 km/h. A wind of 50 knots is therefore 92.6 km/h.' },
    ],
  },
  'area-converter': {
    title: 'Square Feet to Square Metre, Acre, Hectare',
    about:
      'Compare a flat advertised in square feet with a plan drawn in square metres, or a field in acres with one in hectares. Ten units are covered, from square millimetres to square miles. As a check, 1,200 sq ft is 111.48 m², one acre is 43,560 sq ft and one hectare is 2.47 acres. Areas do not convert like lengths: a foot is 0.3048 m, but a square foot is only 0.0929 m², because the factor is applied twice.',
    faq: [
      { q: 'How many square feet are in one gaj?', a: 'Gaj is the square yard used for plots in north India, and it equals 9 square feet. A 100 gaj plot is 900 sq ft; enter it as square yards here.' },
      { q: 'Can I convert bigha, katha or guntha?', a: 'Not on this page, because their size changes from state to state. The Indian Land Area Converter handles bigha, katha, biswa, gunta, cent, kanal and marla.' },
      { q: 'How do I find the area of a room first?', a: 'Multiply length by width in the same unit. A room of 12 ft by 10 ft is 120 sq ft, or 11.15 m².' },
    ],
  },
  'volume-converter': {
    title: 'Litres to Gallons, ML to Cups Converter',
    about:
      'Sixteen units for kitchens, tanks and engines: millilitres, litres, cubic metres, cubic feet, spoons, cups, pints, quarts, gallons, fluid ounces and oil barrels. US and UK versions are separate, because they are different sizes: a US gallon is 3.785 L and a UK gallon 4.546 L. Cups, spoons and quarts are the US ones, so a cup here is 236.6 mL. Many Indian and Australian recipes mean a 250 mL cup; enter those in millilitres.',
    faq: [
      { q: 'How many litres are in a gallon?', a: '3.785 litres in a US gallon and 4.546 litres in a UK gallon. American car and recipe figures use the smaller one.' },
      { q: 'How many litres is one cubic foot?', a: '28.32 litres. This helps with fridge sizes and water tanks measured in feet.' },
      { q: 'Can I convert grams to millilitres here?', a: 'No, grams measure weight and millilitres measure space. Only for water is 1 g about 1 mL; flour, oil and honey all differ.' },
    ],
  },
  'bytes-converter': {
    title: 'MB to GB Converter: KB, TB, MiB, GiB, Bits',
    about:
      'Why does a new 500 GB drive show up as 465 GB? The maker counts 1 GB as 1,000,000,000 bytes, while the computer divides by 1,073,741,824 and still writes "GB". Both systems are listed here under their proper names, GB and GiB, from bits up to petabytes. Bits are included too, for internet speeds: a 100 megabit connection moves at most 12.5 megabytes per second, since eight bits make a byte.',
    faq: [
      { q: 'Is 1 GB 1000 MB or 1024 MB?', a: 'In the official decimal system 1 GB is 1,000 MB. The 1,024 version is properly called GiB and equals 1,024 MiB, though many programs label it GB.' },
      { q: 'How long will a 2 GB file take on a 100 Mbps connection?', a: 'Convert 100 megabits to megabytes: 12.5 MB per second. 2,000 MB ÷ 12.5 is 160 seconds at full speed, and real downloads are slower.' },
    ],
  },

  // ---------------------------------------------------------------- finance
  'loan-calculator': {
    about:
      'Shows what a loan costs with monthly, weekly, fortnightly, twice-monthly, quarterly or yearly payments, and what happens when you pay a little extra each time. Borrow ₹5,00,000 at 10.5% for 5 years and the payment is ₹10,746.95 a month, with ₹1,44,817 of interest. Add ₹2,000 to every payment and it ends 11 payments sooner, saving ₹29,687. The rate is treated as fixed on a reducing balance. Processing fees, insurance and prepayment charges are not part of the result.',
    steps: [
      'Choose the currency, then enter the amount, the yearly rate and the term in years.',
      'Pick the payment frequency, and an extra payment per period if you plan one.',
      'Compare "Total interest" and, with an extra payment, "Interest saved" and "Paid off early by".',
      'Open "Every payment" for the full schedule and save it as CSV.',
    ],
    faq: [
      { q: 'Does an extra payment reduce my instalment or the loan length?', a: 'In this calculator the normal payment stays the same and the loan ends earlier. That is what saves the interest. Your lender may offer a choice, and may charge for prepayment.' },
      { q: 'My lender quotes a flat rate. Can I enter it?', a: 'Not directly. A flat rate charges interest on the full amount for the whole term, so the equivalent reducing-balance rate is much higher. Ask the lender for the reducing-balance rate or the APR.' },
      { q: 'How do I enter a term in months?', a: 'Use part of a year: 18 months is 1.5 and 30 months is 2.5.' },
    ],
  },
  'mortgage-calculator': {
    about:
      'The payment a bank quotes is often only principal and interest. This page adds property tax, home insurance, PMI and HOA fees to show what leaves your account each month. For a 400,000 home with 20% down at 6.75% over 30 years, the loan part is 2,075.51 and the full payment 2,600.51 with the default tax and insurance. Try an extra monthly amount to see the payoff date move. The tax and insurance figures are only examples, so replace them with your own.',
  },
  'compound-interest': {
    about:
      'Follow a deposit year by year as interest is added to interest. ₹1,00,000 at 7% compounded quarterly, the way many bank deposits work, becomes ₹2,00,160 in ten years, and the effective yearly rate is 7.186%. Add a monthly contribution to model regular saving, choose whether it goes in at the start or end of the month, and compare compounding from yearly to daily. The rate is assumed to stay the same throughout, and tax on the interest is not deducted.',
  },
  'simple-interest': {
    about:
      'Simple interest is charged on the original amount only: I = P × R × T ÷ 100. Lending ₹50,000 at 8% a year for 9 months earns ₹3,000, because 9 months is 0.75 of a year. Enter the time in years, months or days; days are divided by 365. The result also shows what yearly compounding would give for the same terms, and a table for each year. Use it for hand loans, short deposits and school problems, not for bank EMIs, which use a reducing balance.',
    faq: [
      { q: 'The lender says 2% per month. What rate do I enter?', a: 'The box expects a yearly rate, so multiply by 12 and enter 24. In India "2 rupees interest" usually means 2 rupees per 100 per month, which is the same 24% a year.' },
      { q: 'How do I find the interest for a number of days?', a: 'Set the time unit to Days and enter the count. ₹1,00,000 at 6% for 90 days is 1,00,000 × 6 × 90 ÷ 36,500 = ₹1,479.45.' },
      { q: 'Is simple interest always less than compound interest?', a: 'For periods longer than one year, yes. For one year with yearly compounding they are equal.' },
    ],
  },
  'cagr-calculator': {
    about:
      'CAGR is the steady yearly rate that would take you from the first value to the last. If ₹1,00,000 grew to ₹1,80,000 in five years, the total gain is 80% and the simple average 16% a year, but the CAGR is 12.47%, which is the figure to compare with a fixed deposit or an index. Part years such as 2.5 are accepted. Remember that it smooths everything: an investment that crashed and recovered can have the same CAGR as one that rose calmly.',
    faq: [
      { q: 'Can I use CAGR for a SIP or money added at different times?', a: 'No. CAGR assumes one amount at the start and nothing added after. For several dates and amounts use the XIRR Calculator.' },
      { q: 'What is the difference between CAGR and average return?', a: 'The average return divides the total gain by the years and ignores compounding, so it looks higher. In the example above it is 16% against a CAGR of 12.47%.' },
      { q: 'Can CAGR be negative?', a: 'Yes. If the ending value is lower than the beginning value, the result is the yearly rate of loss.' },
    ],
  },
  'sip-calculator': {
    about:
      'Put in ₹10,000 every month for 10 years at an expected 12% and the projection is ₹23,23,391, of which ₹12,00,000 is your own money. The tool assumes each instalment goes in at the start of the month and uses one twelfth of the yearly return per month, which is how most SIP projections are done. You can add a one-time amount at the start. Real funds go up and down, and the result does not deduct exit load or tax, so try a lower return as well.',
    faq: [
      { q: 'What return should I enter?', a: 'Nobody can know it in advance. Try a cautious, a middle and an optimistic figure, such as 8%, 10% and 12%, and plan with the cautious one.' },
      { q: 'How much will ₹5,000 a month become in 15 years?', a: 'At an assumed 12% a year about ₹25,22,880, from ₹9,00,000 invested. At a lower return it will be clearly less.' },
      { q: 'Can I raise the SIP amount every year?', a: 'Not here: the monthly amount stays the same for the whole period, and there is no yearly step-up field.' },
    ],
  },
  'inflation-calculator': {
    about:
      'A household that spends ₹50,000 a month today would need about ₹1,19,828 in 15 years for the same things if prices rise 6% a year. That is the first figure you get. The second looks the other way: ₹50,000 kept as cash for those 15 years would buy only what ₹20,863 buys now. You enter the inflation rate yourself, since this tool holds no historical price data, and the table shows every year in between.',
    faq: [
      { q: 'Which inflation rate should I use?', a: 'Use the recent consumer price inflation of your country as a base. School fees, rent and medical costs can rise faster, so test a higher rate for those.' },
      { q: 'Can it tell me what ₹100 from 1990 is worth today?', a: 'Only if you supply the average inflation for that period, because official price indexes are not included. Enter 100, that average rate and the number of years.' },
      { q: 'What does this mean for my savings?', a: 'If your savings earn less after tax than the inflation rate, they lose buying power even though the balance grows.' },
    ],
  },
  'savings-goal': {
    about:
      'Start from the target and work backwards. For ₹10,00,000 in 5 years, with ₹1,00,000 already saved and a 7% yearly return, you need to put aside ₹12,075.77 a month; growth adds about ₹1,75,454 on top of what you pay in. The table shows the balance and progress at the end of each year. Set the return to 0 for cash kept at home. If your present savings would reach the goal alone, the tool says that no monthly saving is needed.',
    faq: [
      { q: 'Should I allow for rising prices?', a: 'Yes, for goals several years away. Work out the future cost first with the Inflation Calculator and enter that as the goal.' },
      { q: 'What if I cannot save that much each month?', a: 'Lengthen the time first, since it helps twice: more instalments and more growth. Raising the expected return only makes the plan riskier.' },
    ],
  },
  'rule-of-72': {
    about:
      'Divide 72 by the yearly return and you have roughly the years needed to double your money: 72 ÷ 8 = 9 years, while the exact answer is 9.01. Switch to "Years" to turn it around, for instance doubling in 10 years needs about 7.2%. The exact figure is printed next to the shortcut, and "Interest rate" also shows the time to triple. The shortcut is best between about 6% and 10%. At 20% it says 3.6 years, but the true time is 3.8.',
    steps: [
      'Choose what you know: "Interest rate" or "Years".',
      'Enter the yearly return, or the years in which you want to double.',
      'Compare the Rule of 72 answer with the exact one, and look up other rates in the table.',
    ],
    faq: [
      { q: 'Why 72 and not another number?', a: 'The mathematically exact constant for continuous growth is about 69.3, but 72 fits yearly compounding at common rates better and divides easily by 2, 3, 4, 6, 8, 9 and 12.' },
      { q: 'Can the rule be used for inflation or debt?', a: 'Yes, for anything that grows by a steady percentage. At 6% inflation prices double in about 12 years, and an unpaid balance at 36% a year doubles in about two.' },
    ],
  },
  'loan-comparison': {
    about:
      'A lower rate is not always the cheaper loan. In the example that loads first, Loan B has a lower rate (6.9% against 7.5%) but a 600 fee, and ends up costing 259.32 more than Loan A over five years. Enter up to three offers with amount, rate, term and upfront fees, and see monthly payment, total interest, total cost and an effective APR that includes the fees. Use the same loan amount for all of them, or the totals cannot be compared fairly.',
    steps: [
      'Name each loan and enter its amount, rate, term in years and upfront fees.',
      'For only two offers, clear the amount of the third loan.',
      'Check "Cheapest overall" and "Lowest monthly payment". They are often different loans.',
      'Compare the "Effective APR incl. fees" row in the table.',
    ],
    faq: [
      { q: 'Why is the loan with the smallest payment not the cheapest?', a: 'Because it usually runs longer. You pay less each month but pay interest for more months, so the total is higher.' },
      { q: 'What should I enter as upfront fees?', a: 'Everything you must pay to get the loan: processing fee, documentation charges, compulsory insurance and the tax on them.' },
      { q: 'Does it work if I repay the loan early?', a: 'The comparison assumes that every loan runs to the end. If you close one early, its upfront fee is spread over fewer months and weighs more, so a loan with low fees usually gains.' },
    ],
  },
  'credit-card-payoff': {
    about:
      'Card interest at 42% a year (3.5% a month) on ₹50,000 is ₹1,750 in the first month alone. Pay ₹3,000 a month and it takes 2 years 2 months to clear, with ₹26,359 in interest. Pay ₹1,700 and it never ends, which the tool tells you plainly. You can also fix the number of months and get the payment you need. Interest is worked out monthly here; cards often charge it daily and add late fees and taxes, so your statement can be a bit higher.',
    steps: [
      'Enter the card balance and the yearly interest rate. If your card quotes a monthly rate, multiply it by 12.',
      'Choose "Pay a fixed amount" or "Pay off by a date".',
      'Add new charges per month if you will keep using the card.',
      'Raise the payment a little and watch the time and total interest fall.',
    ],
    faq: [
      { q: 'What happens if I pay only the minimum due?', a: 'Most of a minimum payment goes to interest, so the balance shrinks very slowly. It avoids a late fee, not the interest.' },
      { q: 'How do I clear the card in 12 months?', a: 'Choose "Pay off by a date" and enter 12. For ₹50,000 at 42% the payment comes to ₹5,174.20 a month, with no new spending on the card.' },
    ],
  },
  'retirement-calculator': {
    about:
      'Answers three things: how much your savings may be at retirement, how much your chosen income needs, and the monthly amount that closes the gap. You type the income in today\'s money and the tool raises it with inflation, which is why the required sum looks large. Separate returns are used before and after retirement. The table shows the balance at every age, also in today\'s money, and "Money lasts until" gives the age at which it would run out. Pensions, rental income and tax are not included.',
    faq: [
      { q: 'How do I include a pension or rent I will receive?', a: 'Subtract it from the income you want. If you need 60,000 a month and expect 20,000 from a pension, enter 40,000. This assumes the pension also rises with prices.' },
      { q: 'What should "Plan until age" be?', a: 'Choose an age you have a fair chance of living beyond, such as 85 or 90. A low figure makes the plan look better than it is.' },
      { q: 'Why is the return during retirement usually set lower?', a: 'Money you live on is commonly kept in safer investments, which tend to earn less. The gap between that return and inflation has the biggest effect on the result.' },
    ],
  },

  // ---------------------------------------------------------------- money
  'discount-calculator': {
    title: 'Percent Off Calculator: Sale Price & Savings',
    about:
      '"40% off, plus an extra 10%" is not 50% off. On a ₹2,000 jacket the first discount brings it to ₹1,200 and the second takes 10% of that, so you pay ₹1,080: a real discount of 46%. This tool works out such stacked offers, fixed amounts off, quantity and sales tax added after the discount. A small table lists what the same item costs at 5% to 70% off, which helps when a shop sign only says "up to".',
    faq: [
      { q: 'How do I calculate 25% off in my head?', a: 'Take a quarter of the price away, or multiply by 0.75. For ₹80 that is ₹60.' },
      { q: 'Should I enter tax for prices in India?', a: 'Usually not. The printed MRP already includes GST, so leave the tax at 0. Use it where tax is added at the till.' },
      { q: 'Is "buy 2 get 1" better than 30% off?', a: 'Three items for the price of two is 33.3% off each, so it is slightly better, but only if you need all three.' },
    ],
  },
  'tip-calculator': {
    about:
      'Set the bill, slide the tip between 0% and 35% and enter the number of people to get what each one pays. You can tip on the full bill or on the amount before tax, and round every share up to the next 1 or 5 so nobody needs coins; the tool then shows the true tip percentage after rounding. For example, ₹1,840 with 10% for three people, rounded to 5, is ₹675 each. If a service charge is already on the bill, you may not want to add more.',
    faq: [
      { q: 'Should the tip be on the amount before or after tax?', a: 'Either is accepted. Before tax is slightly less. Choose "Pre-tax amount" and enter the tax printed on the bill.' },
      { q: 'How much tip is normal?', a: 'It depends on the country. In the United States 15% to 20% is common in restaurants, in India around 5% to 10% if no service charge was added, and in Japan tipping is not customary.' },
    ],
  },
  'split-bill': {
    title: 'Bill Splitter: Equal or by What Each Had',
    about:
      'An equal split is quick: ₹2,400 of food with 5% tax and 10% tip for four people is ₹690 each. When one person had only a coffee, switch to "By what each person had" and write one line per person, like "Asha: 180, 90". A line named "Shared" is divided between everyone. Tax and tip then follow what each person ate, and delivery or service fees are shared equally. A comma separates two items, except in an amount such as 1,500.',
    steps: [
      'Choose "Equally" or "By what each person had".',
      'Enter the subtotal and people, or one line per person: name, colon, amounts.',
      'Set tax and tip in percent, and any service or delivery charge as an amount.',
      'Read each share in the table ("Breakdown" or "Who pays what"), or save it as CSV to send round.',
    ],
    faq: [
      { q: 'How do I split a starter that only two people shared?', a: 'Divide its price and add half to each of those two lines. The "Shared" line is always split between everyone.' },
      { q: 'What if the bill already includes tax?', a: 'Set Tax to 0 and enter the amounts as printed. Otherwise tax is added a second time.' },
    ],
  },
  'unit-price': {
    title: 'Price per KG or Litre: Best Value Calculator',
    about:
      'Is the big pack really cheaper? A 200 g pack for ₹55 costs ₹275 per kg, while 1 kg for ₹240 saves 12.7%. Enter price, size and unit for up to four packs and the best value is marked, with how much more the others cost. Grams, kilograms, ounces, pounds, millilitres, litres, gallons, pieces and metres can be mixed; only packs of the same kind are compared. It is worth checking the large size, because now and then the small one wins.',
    steps: [
      'Enter price, size and unit for each pack. Leave unused items at 0.',
      'Look at "Best value" and the column that shows how much more each other pack costs.',
      'For multipacks, enter the total: 6 × 200 mL is 1200 mL.',
    ],
    faq: [
      { q: 'How do I compare toilet rolls or tablets?', a: 'Use "pieces" as the unit and enter the number of sheets, rolls or tablets in the pack.' },
      { q: 'Can I compare a bottle in mL with a pack in grams?', a: 'No, weight and volume are ranked separately because the answer depends on how dense the product is.' },
    ],
  },
  'vat-calculator': {
    title: 'VAT Calculator: Add or Remove VAT, Sales Tax',
    about:
      'Works in both directions. Choose "Excludes tax" to add tax to a net price, or "Includes tax" to pull it out of a total: ₹1,180 including 18% is ₹1,000 plus ₹180. The list holds common VAT and GST rates for several countries, and for the Indian rates of 5, 18 and 40% the tax is also shown as two equal CGST and SGST halves. Governments change their rates and many goods have special ones, so check yours and use "Custom rate" when it is not in the list.',
  },
  'salary-calculator': {
    title: 'Salary Converter: Hourly, Monthly, Yearly',
    about:
      'Compare a job paid by the hour with one paid by the year. 35 an hour at 40 hours a week and 52 paid weeks is 72,800 a year, or 6,066.67 a month. Going the other way, ₹6,00,000 a year for a 48-hour week is about ₹240 an hour. Change the weekly hours, working days and paid weeks to match the offer, and every period from hourly to yearly is listed. All figures are gross: income tax, provident fund and other deductions are not taken off.',
    faq: [
      { q: 'How many paid weeks should I enter?', a: 'Enter 52 if holidays and leave are paid. For contract or daily work where time off is unpaid, enter only the weeks you will really work, for example 46.' },
      { q: 'Why is monthly pay not weekly pay times four?', a: 'A month is longer than four weeks. 52 weeks spread over 12 months is 4.33 weeks per month.' },
      { q: 'Does this show my in-hand salary in India?', a: 'No, it shows pay before deductions. Use the CTC to In-hand Salary Calculator for that.' },
    ],
  },
  'roi-calculator': {
    about:
      'Put in what you spent and what you got back. 10,000 that returned 14,500 is an ROI of 45%, and spread over three years that is 13.19% a year. Include repairs, brokerage, stamp duty or advertising in "Other costs": 500 of fees in the same example lowers the ROI to 38.1%. The yearly figure matters when you compare deals of different length, since 45% in one year and 45% in ten years are not the same thing.',
    faq: [
      { q: 'What is a good ROI?', a: 'Compare the annualized figure with what a safe deposit would have paid over the same time, then ask whether the extra was worth the risk and work.' },
      { q: 'Do I enter the profit or the total amount returned?', a: 'The total, including your original money. If you invested 10,000 and made 4,500 profit, enter 14,500.' },
      { q: 'How do I include rent or dividends received on the way?', a: 'Add them to the amount returned. The simple ROI is then right; the annualized figure becomes an approximation, because it treats all the money as arriving at the end.' },
    ],
  },
  'freelance-rate-calculator': {
    title: 'Freelance Hourly Rate Calculator',
    about:
      'Dividing your old salary by 2,080 hours gives a rate that is far too low. Freelancers are not paid for sales calls, invoices, holidays or sick days. Here you enter the income you want to keep, business costs, tax rate, weeks off and the share of hours you can bill. To take home ₹9,00,000 with ₹1,00,000 of costs, 20% tax, 40 hours a week, 6 weeks off, 70% billable time and a 10% buffer you need about ₹1,046 an hour. Treat it as the floor, not the price you quote.',
    steps: [
      'Enter the yearly income you want after tax, and your yearly business expenses.',
      'Set your tax rate, weekly hours, weeks off and an honest billable share.',
      'Read "Minimum hourly rate" and the 8-hour day rate.',
      'Lower the billable share to see how strongly it drives the rate.',
    ],
    faq: [
      { q: 'What is a realistic billable share?', a: 'Track two or three normal weeks and see how many hours a client actually paid for. If you are new, start lower than you expect, because finding work takes time.' },
      { q: 'How do I turn this into a fixed project price?', a: 'Estimate the hours including meetings and revisions, multiply by the hourly rate, and add a margin for the parts you cannot foresee.' },
      { q: 'Is GST included in the rate?', a: 'No. If you have to charge GST or VAT, add it on top on the invoice, since you pass it on.' },
    ],
  },
  'budget-planner': {
    title: '50/30/20 Rule Budget Calculator',
    about:
      'The 50/30/20 rule gives half of your take-home pay to needs, 30% to wants and 20% to savings and debt. On ₹60,000 a month that is ₹30,000, ₹18,000 and ₹12,000. Enter your actual spending as well and a chart shows where you are over. The three shares can be changed as long as they add up to 100, which is useful in cities where rent alone takes most of the first half.',
    faq: [
      { q: 'Is an EMI a need or savings?', a: 'The compulsory instalment is a need. Anything you pay beyond it to finish the loan sooner counts in the savings and debt part.' },
      { q: 'My rent makes needs more than 50%. What should I do?', a: 'Set shares you can really keep, for example 60/20/20, and cut from wants before savings. Review it when your income or rent changes.' },
      { q: 'Do I use income before or after tax?', a: 'After tax and after deductions such as provident fund, so the amount that reaches your bank account.' },
    ],
  },
  'net-worth-calculator': {
    about:
      'Everything you own minus everything you owe. Fill in six kinds of assets, from bank balance to property and vehicles, and six kinds of debt, from home loan to credit cards. You get your net worth, the debt-to-asset ratio and how much is liquid, meaning cash and investments you could use soon. The boxes start with example numbers, so overwrite all of them and enter 0 where something does not apply. Use what things would sell for today, not what you paid.',
    faq: [
      { q: 'Can net worth be negative?', a: 'Yes, and it is common after a study loan or in the first years of a car loan. What matters is whether the figure improves from year to year.' },
      { q: 'Where do I put gold, land or money I have lent?', a: 'Land goes under real estate. Gold and money you expect back go under "Other assets" at a cautious value.' },
      { q: 'How often should I work it out?', a: 'Once or twice a year is enough. Save the CSV each time so you can compare.' },
    ],
  },
  'currency-converter': {
    title: 'Currency Converter with Your Own Rate',
    about:
      'You type the exchange rate, and the tool converts with exactly that rate. It is not a live rate, and the number shown at the start is only a placeholder. This is useful when you already know the rate, such as the one your bank, card statement or exchange counter gave you. Add their fee to see what really arrives: 500 USD at 90 with a 3.5% fee gives ₹43,425 instead of ₹45,000. Tables for round amounts in both directions help while travelling.',
    steps: [
      'Look up the rate you will actually get, from your bank or exchange counter.',
      'Enter the amount, both currencies and that rate (1 unit of "From" in "To").',
      'Add the bank or card fee in percent, if there is one.',
      'Use the tables below as a quick price list for your trip.',
    ],
    faq: [
      { q: 'Why does this converter not show live rates?', a: 'It works without contacting any rate service. The rate you see on the news is also not what a bank pays you, so entering your own quote gives a truer result.' },
      { q: 'How do I compare two money changers?', a: 'Enter the rate and fee of the first and note the result, then do the same for the second. The one that hands over more is better, even if it advertises "zero fee".' },
      { q: 'I have the rate the other way round. What do I enter?', a: 'Swap the two currencies, or enter 1 divided by your rate. The "Inverse rate" line helps you check it.' },
    ],
  },
  'meeting-cost-calculator': {
    about:
      'Six people who earn 85,000 a year on average, in a one-hour weekly meeting, cost about 319 each time and over 15,000 a year. The estimate uses 2,080 working hours per year and an overhead multiplier for benefits and office costs, which you can set to 1 to count salary only. Below it is a meter you can start when the meeting begins, showing the cost climb second by second. Yearly figures assume 48 weeks.',
    steps: [
      'Enter the number of attendees and their average pay, hourly or yearly.',
      'Set the length in minutes and how often it happens per week.',
      'Read the cost per meeting and per year.',
      'Press "Start meeting" to run the live meter, and "Pause" or "Reset" when needed.',
    ],
    faq: [
      { q: 'What is the overhead multiplier?', a: 'An employee costs more than the salary: insurance, provident fund, equipment and office space. A multiplier of 1.3 adds 30% for that.' },
      { q: 'How do I handle people with very different pay?', a: 'Add up everyone\'s pay and divide by the number of people, then enter that average.' },
    ],
  },

  // ---------------------------------------------------------------- math
  'percentage-change': {
    title: 'Percentage Increase & Decrease Calculator',
    about:
      'Enter the old and the new value. A salary that goes from 45,000 to 54,000 has increased by 20%, a factor of 1.2. The way back is not 20%: from 54,000 down to 45,000 is a decrease of 16.67%, because the starting point is different. A second figure, the percentage difference, compares the two numbers with their average and gives the same answer in either order. Use that one when neither value is clearly the "before".',
    faq: [
      { q: 'What is the formula for percentage increase?', a: '(New − old) ÷ old × 100. For 80 to 100 that is 20 ÷ 80 × 100 = 25%.' },
      { q: 'What is the difference between percent and percentage points?', a: 'If an interest rate goes from 8% to 10%, it rose by 2 percentage points but by 25 percent. Entering 8 and 10 here gives the 25.' },
      { q: 'Why is there no result when the old value is 0?', a: 'Any growth from zero would mean dividing by zero, so the change is undefined. Report the plain difference instead.' },
    ],
  },
  'ratio-calculator': {
    about:
      'Three jobs in one place. Simplify: 1920:1080 becomes 16:9. Find a missing value: if 16:9 should be 1920 wide, the height is 1080. Divide an amount: 45,000 shared 2:3:5 gives 9,000, 13,500 and 22,500, with each share in percent. Ratios can have more than two parts and may contain decimals, so 1.5:2 simplifies to 3:4. For mixes such as cement and sand or paint and thinner, make sure both parts are measured in the same unit.',
    steps: [
      'Choose simplify, find the missing value, or divide an amount.',
      'Type the ratio with colons, like 12:18 or 3:2:1, or fill in A, B and C.',
      'Read the result and the share of each part in the table.',
    ],
    faq: [
      { q: 'How do I split profit in the ratio 2:3?', a: 'Choose "Divide an amount in a ratio", enter 2:3 and the profit. The first partner gets 2 of 5 parts, which is 40%, the second gets 60%.' },
      { q: 'How do I turn a ratio into a percentage?', a: 'Divide each part by the sum of all parts. In 1:4 the first part is 1 ÷ 5 = 20%, not 25%.' },
    ],
  },
  'proportion-calculator': {
    title: 'Cross Multiplication Calculator: Solve for X',
    about:
      'Leave one of the four boxes empty in A / B = C / D and it is solved by cross multiplication, with the working written out. If 3 kg of rice cost 240, what do 5 kg cost? Enter A = 3, B = 240, C = 5 and leave D empty: 3 / 240 = 5 / 400. Keep the same kind of quantity in the same position on both sides. It fits things that rise together, such as weight and price or distance and fuel.',
    faq: [
      { q: 'Can I use it for "6 workers take 10 days, how long do 4 take"?', a: 'Not in this form. Fewer workers need more days, which is an inverse proportion. Multiply first and then divide: 6 × 10 ÷ 4 = 15 days.' },
      { q: 'What is the rule of three?', a: 'It is this same method: three known values give the fourth, by multiplying the two that stand diagonally and dividing by the third.' },
    ],
  },
  'average-calculator': {
    title: 'Mean, Median and Mode Calculator',
    about:
      'Paste a list and get the mean, median, mode, range, sum, count, geometric and harmonic mean and the population standard deviation. Looking at more than one matters. For 20, 22, 25, 25 and 200 the mean is 58.4, though nobody in the list is near it, while the median is 25. Separate numbers with commas, spaces or new lines. Amounts such as 1,500 or 1,50,000 are read as one number when a space or a new line stands between the entries.',
    faq: [
      { q: 'When should I use the median instead of the mean?', a: 'When a few values are far from the rest, as with incomes or house prices. The median is the middle value and does not move much because of them.' },
      { q: 'What does it mean when there is no mode?', a: 'Every number appears only once. If several numbers are tied for the most appearances, all of them are listed.' },
      { q: 'Is the standard deviation for a sample or a population?', a: 'For a population, dividing by n. If your numbers are a sample, multiply the result by √(n ÷ (n − 1)).' },
    ],
  },
  'weighted-average': {
    about:
      'Use this when some values should count more than others, such as an exam against homework, or shares bought in different quantities. Write one item per line: an optional name, the value, then the weight. The example gives 85.85 with weights against 85.75 without. Weights can be percentages, credits or quantities and do not have to add up to 100; they are divided by their sum. The table shows how much each line adds to the result, so you can see what drives it.',
    faq: [
      { q: 'How do I find my average purchase price of shares?', a: 'Enter the price as the value and the number of shares as the weight. 10 shares at 200 and 30 at 160 give 170.' },
      { q: 'What if my weights add up to less than 100%?', a: 'The result is the average of what you have entered so far. That is right for a course in progress, where the final exam is still missing.' },
    ],
  },
  'prime-checker': {
    title: 'Prime Number Checker and Factorization',
    about:
      'Enter a whole number of up to 80 digits. If it is prime you are told so; if not, you get its smallest factor and the full factorization, for example 91 = 7 × 13. The number of divisors and the nearest primes on both sides are shown too. A second mode lists all primes in a range: there are 25 between 1 and 100. For numbers above about 3.3 × 10²⁴ a prime is marked "Prime (probable)", and factors of very large numbers may stay incomplete.',
    faq: [
      { q: 'Is 1 a prime number?', a: 'No. A prime has exactly two divisors, 1 and itself, and 1 has only one. The smallest prime is 2, which is also the only even one.' },
      { q: 'How can I test a number by hand?', a: 'Try dividing by the primes up to its square root. For 97 that means only 2, 3, 5 and 7, and since none fits, 97 is prime.' },
    ],
  },
  'gcd-lcm': {
    title: 'HCF and LCM Calculator with Steps',
    about:
      'Enter two or more whole numbers, separated by commas or spaces. For 12, 18 and 30 the HCF (also called GCD) is 6 and the LCM is 180. Prime factors of every number are listed, which is the method most schools teach, and Euclid\'s division steps are written out for the first two numbers. Use the HCF to cut things into the largest equal pieces, and the LCM to find when repeating events meet again.',
    faq: [
      { q: 'Are HCF, GCD and GCF the same thing?', a: 'Yes. Highest common factor, greatest common divisor and greatest common factor are three names for the largest number that divides all the given numbers.' },
      { q: 'Two bells ring every 12 and 18 minutes. When do they ring together?', a: 'After the LCM of 12 and 18, which is 36 minutes.' },
      { q: 'What does it mean when the HCF is 1?', a: 'The numbers are coprime: they share no factor except 1. When there are two of them, their LCM is their product.' },
    ],
  },
  'factorial-calculator': {
    about:
      'n! is the product of all whole numbers from 1 to n. 10! is 3,628,800, and 100! already has 158 digits. The tool gives the exact value up to 20,000!, not a rounded one, plus the number of digits, the zeros at the end and Stirling\'s approximation for comparison. Switch to n!! for the double factorial, which multiplies every second number, so 7!! = 7 × 5 × 3 × 1 = 105. Long results are shown in a box from which you can copy them.',
    faq: [
      { q: 'Why is 0! equal to 1?', a: 'There is exactly one way to arrange nothing. The value 1 also keeps the rule n! = n × (n − 1)! true for n = 1.' },
      { q: 'How many ways can 5 people sit in a row?', a: '5! = 120. Each seat filled leaves one choice fewer for the next: 5 × 4 × 3 × 2 × 1.' },
      { q: 'How do I find the trailing zeros of 100! by hand?', a: 'Count the factors of 5: 100 ÷ 5 = 20 and 100 ÷ 25 = 4, so there are 24 zeros.' },
    ],
  },
  'exponent-calculator': {
    title: 'Exponent Calculator: Powers and Nth Roots',
    about:
      'Raise a number to a power, take any root, or find the missing exponent. Whole-number powers are exact, even with thousands of digits: 2^64 is 18,446,744,073,709,551,616. Exponents can be negative, so 2^−3 = 0.125, or written as a fraction, so 9^(1/2) = 3; just type 1/2 in the box. In "Solve for y" you give the base and the result, for example 2 and 1024, and get 10. A negative base is taken with its sign, so −3 squared is 9.',
    faq: [
      { q: 'What does a negative exponent mean?', a: 'One divided by the positive power. 2^−3 is 1 ÷ 2³, which is 1 ÷ 8 or 0.125. It does not make the result negative.' },
      { q: 'How do I calculate a cube root?', a: 'Choose the root mode, enter the number as x and 3 as y. Using the power mode with the exponent 1/3 gives the same for positive numbers.' },
    ],
  },
  'logarithm-calculator': {
    title: 'Log Calculator: Log Base 10, 2, Ln, Antilog',
    about:
      'A logarithm answers "which power gives this number?". Log base 2 of 1024 is 10, because 2 multiplied by itself ten times is 1024. Choose base 10, e, 2 or your own, and the common, natural and binary logs of the number are shown together with the change-of-base working. Antilog mode goes the other way: the base-10 antilog of 2.5 is 316.23. The number must be greater than zero, since no real power of a positive base gives zero or less.',
    faq: [
      { q: 'How do I find a log with an unusual base by hand?', a: 'Divide two natural logs: log₅(125) = ln 125 ÷ ln 5 = 3. Base-10 logs work the same way as long as you use the same kind for both.' },
      { q: 'Is ln the same as log?', a: 'ln always means base e, about 2.71828. "log" alone means base 10 in school and engineering, but some maths books and programming languages use it for base e.' },
    ],
  },
  'modulo-calculator': {
    title: 'Modulo Calculator: Remainder and Inverse',
    about:
      'a mod n is the remainder after dividing a by n. The tricky case is a negative number: −17 mod 5 is 3 in mathematics and in Python, but the % operator in C, Java and JavaScript gives −2. The tool shows each version side by side. It also computes modular powers, such as 7^222 mod 10 = 9, and modular inverses, which come up in cryptography and competitive programming. Numbers can be very long, because they are handled as exact whole numbers.',
    faq: [
      { q: 'How do I use modulo with clock times or weekdays?', a: 'Hours repeat every 24 and weekdays every 7. 100 days from a Monday is 100 mod 7 = 2 days later in the week, so a Wednesday.' },
      { q: 'Why does the modular inverse sometimes not exist?', a: 'a has an inverse mod n only if they share no factor. 3 has one mod 11 (it is 4), while 4 has none mod 6 because both are divisible by 2.' },
    ],
  },
  'quadratic-solver': {
    title: 'Quadratic Formula Calculator with Graph',
    about:
      'Write your equation as ax² + bx + c = 0 and enter the three numbers with their signs. For x² − 3x − 10 = 0 that is 1, −3 and −10, and the roots are −2 and 5. You also get the discriminant, vertex, factored form and a graph of the parabola. When the discriminant is negative, the two complex roots are shown, as in x² + 2x + 5 = 0 with −1 ± 2i. If a is 0, the linear equation is solved.',
    faq: [
      { q: 'What does the discriminant tell me?', a: 'The value b² − 4ac shows how many real roots there are: two if it is positive, one repeated root if it is zero, none if it is negative.' },
      { q: 'My equation is 2x² = 8x. What are a, b and c?', a: 'Move everything to one side first: 2x² − 8x + 0 = 0, so a = 2, b = −8 and c = 0. The roots are 0 and 4.' },
    ],
  },
  'fraction-calculator': {
    about:
      'Type fractions the way you write them: 3/4, a mixed number with a space like 2 1/3, a whole number, or a decimal such as 0.25. The answer is reduced to lowest terms and also given as a mixed number, a decimal and a percentage. For 2 1/3 ÷ 3/4 the result is 28/9, or 3 1/9. The line under the result shows the common denominator or reciprocal that was used. Repeating decimals appear in brackets, so 0.58(3) means 0.58333 and so on.',
    faq: [
      { q: 'How do I simplify a single fraction?', a: 'Enter it as the first fraction, choose plus and enter 0 as the second. The result is the fraction in lowest terms.' },
      { q: 'How do I add fractions with different denominators?', a: 'Bring them to a common denominator first. 1/3 + 1/4 becomes 4/12 + 3/12 = 7/12.' },
      { q: 'Can I add more than two fractions?', a: 'One pair at a time. Put the result of the first sum in the first box and the next fraction in the second.' },
    ],
  },
  'roman-numerals': {
    about:
      'Paste numbers and Roman numerals together, one per line, and each is converted the right way round: 2026 becomes MMXXVI and MCMXC becomes 1,990. Forms that people write but the usual rules do not allow are still read, with a note: IIII is 4, normally written IV, and IC is 99, normally XCIX. Standard numerals stop at 3,999. Tick the large-number option to go up to 3,999,999, where a line above a letter multiplies it by 1,000.',
    faq: [
      { q: 'How do I write my birth date in Roman numerals for a tattoo?', a: 'Put day, month and year on separate lines and join the results with dots. 15, 8 and 1995 give XV.VIII.MCMXCV.' },
      { q: 'Why is there no zero?', a: 'The Roman system has no symbol for it. Numbers start at I, so entering 0 gives an error message.' },
      { q: 'Why do some clocks show IIII instead of IV?', a: 'It is an old habit of clock makers. The usual rule in writing is IV.' },
    ],
  },

  // ---------------------------------------------------------------- date & time
  'time-calculator': {
    title: 'Add Hours and Minutes: Time Calculator',
    about:
      'Add up a week of work, the tracks of an album or the stages of a trip. Write one duration per line in whatever form you have, 8:30, 2h 15m, 45m or 1.5h, and put a minus in front of a line to subtract a break. 8:30, 7:45 and 9:15 total 25:30, or 25.5 decimal hours, which is the figure payroll wants. Tell the tool whether 1:30 means hours and minutes or minutes and seconds. An optional clock time adds the total to it.',
    steps: [
      'Enter one duration per line. Start a line with a minus to subtract it.',
      'Set what two-part times and plain numbers mean.',
      'Optionally enter a clock time to see when the total would end.',
      'Check the running total in the table, and any note about lines that were skipped.',
    ],
    faq: [
      { q: 'How do I convert 7 hours 45 minutes to decimal hours?', a: 'Divide the minutes by 60: 45 ÷ 60 = 0.75, so it is 7.75. Enter 7:45 and read "Decimal hours".' },
      { q: 'Can I calculate hours from a start and an end time?', a: 'This page adds durations. For two clock times use the Duration Calculator, or the Time Card Calculator for a full week.' },
    ],
  },
  'date-difference': {
    title: 'Days Between Two Dates Calculator',
    about:
      'From 26 January 2026 to 15 August 2026 is 201 days, or 6 months and 20 days, with 145 weekdays from Monday to Friday. Pick two dates and get the gap in every form: years, months and days, total days, weeks, hours and seconds. By default the end date is not counted, as for hotel nights. Tick the box to include it, as for a leave application where both the first and last day are off. Public holidays are not removed from the weekday count.',
    faq: [
      { q: 'Should I count the end date?', a: 'For nights, ages and waiting time, no. For leave, rentals or events where the last day is used in full, yes. The checkbox adds that one day.' },
      { q: 'Why do two periods of "1 month" have different numbers of days?', a: 'Months have 28 to 31 days. If a contract or notice period says days, use the total days figure instead.' },
      { q: 'How do I leave out holidays?', a: 'Use the Working Days Calculator, where you can list your own holidays and choose which weekdays count.' },
    ],
  },
  'week-number': {
    title: 'What Week Is It? Week Number Calculator',
    about:
      'Opens on today and shows the ISO week, the one used in most of Europe and in many company calendars and production plans. Weeks run Monday to Sunday, and week 1 is the one with the first Thursday of the year. That leads to surprises at New Year: 1 January 2027 still belongs to week 53 of 2026. The US number, where weeks start on Sunday, is shown separately because it can differ. A table lists every week of the year with its dates.',
    steps: [
      'Pick a date. It starts with today.',
      'Read the ISO week number, or the US one if your calendar starts on Sunday.',
      'Scroll down for the start and end date of every week, and save the list as CSV.',
    ],
    faq: [
      { q: 'How can a year have 53 weeks?', a: 'A year is 52 weeks plus one or two days. When it starts on a Thursday, or on a Wednesday in a leap year, those extra days form a 53rd ISO week. 2026 is such a year.' },
      { q: 'Why does Excel show a different week number?', a: 'WEEKNUM counts from 1 January with weeks starting on Sunday, like the US number here. Use ISOWEEKNUM in Excel for the ISO week.' },
    ],
  },
  'iso-8601-formatter': {
    about:
      'APIs, databases and log files are strict about dates, and 03/04/2026 means two different days depending on the country. Give this tool the current time, a picked date or a pasted string, choose a time zone, and copy the version you need: ISO 8601 with offset or in UTC, RFC 3339, the RFC 2822 form used in emails, an HTTP date, a Unix timestamp, or a week and ordinal date. For example, 1767225600 is 2026-01-01T05:30:00+05:30 in India.',
    steps: [
      'Choose "Now", "Pick" or "Parse text". Text can be a date string or a Unix timestamp.',
      'Choose the time zone to show it in.',
      'Press the copy button next to the format you need.',
    ],
    faq: [
      { q: 'What does the Z at the end mean?', a: 'It marks UTC, the same as an offset of +00:00. Indian time would end in +05:30 instead.' },
      { q: 'Are ISO 8601 and RFC 3339 the same?', a: 'Nearly. RFC 3339 is a stricter version for internet use: it always needs the full date, time and offset, and it allows a space in place of the T.' },
      { q: 'Why was my pasted date read wrongly?', a: 'Free text such as 05/06/2026 is interpreted by your browser, normally with the month first. Paste the year first, like 2026-06-05, to be certain.' },
    ],
  },
  'relative-time': {
    title: 'Time Ago Calculator: How Long Ago Was It',
    about:
      'Turns a date into the phrase apps show under a post: "3 days ago", "in 2 weeks", "yesterday". Compare it with now or with another date, and choose a long, short or narrow style. The phrase is rounded, so the exact gap is listed too: 10 March 9:00 seen from 13 March 11:05 is "3 days ago" but really 3 days, 2 hours and 5 minutes. The same phrase appears in 13 languages, including Hindi, Bengali and Tamil, which helps when you check translations for an app.',
    faq: [
      { q: 'When does "days ago" change to "weeks ago"?', a: 'Here days are used for gaps under 6 days, then weeks up to 26 days, months up to 320 days, and years after that. Other apps draw these lines elsewhere.' },
      { q: 'How do I get "1 day ago" instead of "yesterday"?', a: 'Untick the option for words like "yesterday" and "next week". Every phrase then uses a number.' },
    ],
  },
  'duration-calculator': {
    title: 'Hours Between Two Times Calculator',
    about:
      'Pick a start and an end with date and time, and get the time between them in words, as h:mm:ss and in decimal hours. Because dates are included, night shifts work: 10 March 22:00 to 11 March 6:30 is 8 hours 30 minutes, or 8 hours after a 30-minute break. Enter an hourly rate to see the pay. The break box starts at 30 minutes, so set it to 0 if you only want the plain duration. Clock changes in your own time zone are taken into account.',
    faq: [
      { q: 'How many hours is 9:00 to 17:30?', a: '8 hours 30 minutes, or 8.5 decimal hours. With an unpaid half-hour lunch it is 8 hours of work.' },
      { q: 'How do I work out a flight time between two countries?', a: 'Both times here are read in your own time zone. Convert the arrival time to the zone of departure first, then enter the two times.' },
    ],
  },
  'working-days': {
    title: 'Business Days Calculator with Holidays',
    about:
      'Count the days you actually work, or find the date that lies a number of working days ahead. Tick the weekdays that count, so a six-day week or a Sunday to Thursday week is no problem, and list your holidays one per line. August 2026 has 21 working days from Monday to Friday, and Independence Day does not reduce it because it falls on a Saturday. No public holidays are built in, except an example for New Year, so add the ones for your state or company.',
    steps: [
      'Choose "Count working days" or "Add working days".',
      'Set the dates, or a start date and a number of days. A negative number goes back.',
      'Tick the weekdays that are working days.',
      'List holidays as YYYY-MM-DD, one per line, and read the result.',
    ],
    faq: [
      { q: 'How do I handle second and fourth Saturdays off?', a: 'Tick Saturday as a working day and add the off Saturdays to the holiday list with their dates.' },
      { q: 'What does "within 10 working days" mean?', a: 'Usually the start date is not counted, and that is how "Add working days" works. From Thursday 13 August 2026 it ends on Thursday 27 August. Check the wording of your contract.' },
    ],
  },
  'add-days': {
    title: 'Days From Date Calculator: Add or Subtract',
    about:
      'What date is 90 days from 1 January 2026? 1 April. Add or subtract days, weeks, months, years or business days from any date, for a warranty end, a visa limit or a notice period. A table shows 7, 14, 30, 60, 90, 180 and 365 days from the same start at a glance. Adding a month to 31 January gives the last day of February, since there is no 31st. Business days skip Saturday and Sunday only, not public holidays.',
    faq: [
      { q: 'Is 3 months the same as 90 days?', a: 'No. Three months from 1 January 2026 is also 1 April, but from 1 July it is 1 October, which is 92 days. Use the unit written in your contract.' },
      { q: 'Does the start date count as day 1?', a: 'No. Adding 1 day gives the next date. If your rule counts the start date as day 1, add one day fewer.' },
    ],
  },
  'age-calculator': {
    title: 'Age Calculator by Date of Birth',
    about:
      'Someone born on 15 August 1995 is 30 years, 9 months and 17 days old on 1 June 2026. Enter a date of birth to get the age in that form, plus total months, weeks and days, the weekday of birth and the days left until the next birthday. Change "Age on this date" to find the age on a past or future day, such as a school admission or exam cut-off date. Star sign, Chinese zodiac and the dates you reach 10,000 or 20,000 days are listed for fun.',
    steps: [
      'Enter the date of birth.',
      'Leave the second date on today, or set the cut-off date from the form you are filling in.',
      'Read the age in years, months and days, and the other figures below it.',
    ],
    faq: [
      { q: 'How do I find my age on the cut-off date for an exam?', a: 'Put the cut-off date from the notification into "Age on this date". Some exams count the day itself differently, so check the rule if you are within a day of the limit.' },
      { q: 'I was born on 29 February. When does the calculator count my birthday?', a: 'On 28 February in years without a leap day. Some countries and forms use 1 March instead.' },
      { q: 'Is the Chinese zodiac sign exact?', a: 'It goes by calendar year only. If you were born in January or February, before the lunar new year, your sign may be the one before.' },
    ],
  },
  'timezone-converter': {
    title: 'Time Zone Converter and Meeting Planner',
    about:
      'Set a date, a time and the zone it belongs to, and read it in all the zones on your list. 6:30 PM in India is 1:00 PM UTC on any day of the year. Each city has a 24-hour strip with office hours in green, so you see where working days overlap and can click an hour to try it. The date matters, because places such as New York and London move their clocks and India does not. A note like "+1 day" shows when it is tomorrow there.',
    steps: [
      'Enter the date and time and choose "In time zone".',
      'Add cities with "Add a time zone". Your list is remembered for next time.',
      'Click an hour in a strip and look for a column that is green or amber in every row.',
      'Press "Copy summary" to paste all the times into a message.',
    ],
    faq: [
      { q: 'Why does the difference between India and the US change during the year?', a: 'Most of the US moves its clocks forward in March and back in November, while India stays the same. New York is 9.5 hours behind India in summer and 10.5 in winter.' },
      { q: 'What is the difference between GMT and UTC?', a: 'For everyday use they show the same time. London is on GMT only in winter; in summer it is one hour ahead.' },
      { q: 'What does ½ in the hour strip mean?', a: 'That zone is half an hour off, like India at UTC+5:30, so the hour shown is, for example, 9:30.' },
    ],
  },
  'world-clock': {
    title: 'World Clock: Current Time in Any City',
    about:
      'A wall of clocks for the places you deal with: family abroad, a client, a stock exchange. Each card has a dial, the time to the second, the date, the UTC offset and the difference from your own time. Your local clock always comes first, and cards for places where it is night are shaded so you do not ring someone at 3 AM. The time comes from your device, so if its clock is wrong, every clock here is wrong by the same amount.',
    steps: [
      'Choose a city or time zone in the list and press "Add city".',
      'Remove a card with the x in its corner. The list is saved in this browser.',
      'Switch between 24-hour and 12-hour time at the top.',
    ],
    faq: [
      { q: 'My city is not in the list. What should I choose?', a: 'Pick a larger city in the same time zone. All of India uses the Mumbai / Delhi entry, for example.' },
      { q: 'Does it follow daylight saving time?', a: 'Yes. The offsets come from the time zone data in your browser and change on the right day by themselves.' },
      { q: 'How do I see what time it will be there next week?', a: 'These clocks show only the present. For another date or hour use the Time Zone Converter.' },
    ],
  },
  'countdown-timer': {
    title: 'Countdown to a Date: Event Countdown Timer',
    about:
      'Name an event, set its date and time, and watch the days, hours, minutes and seconds run down. It suits an exam, a wedding, a launch or a festival. "Copy share link" puts the name and date into the link itself, so friends who open it see the same countdown. The target is read in the local time of whoever opens it: midnight means midnight where they are. If the page is open at the end, a message and a short sound mark the moment.',
    steps: [
      'Type the event name and choose the date and time, or press a quick button such as "New Year".',
      'Keep the page open to watch it, or come back later. Your last countdown is remembered.',
      'Press "Copy share link" to send it to others.',
    ],
    faq: [
      { q: 'Will people in other countries see the same countdown?', a: 'They see it counted to the same clock time in their own zone. For one fixed moment, such as a live stream, tell each group their local time.' },
      { q: 'Can I count up from a date in the past?', a: 'Yes. With a past date the tiles show how much time has gone by since then.' },
      { q: 'I need a 10-minute timer, not a date. Where is it?', a: 'Use the Timer tool. It counts down hours, minutes and seconds and rings an alarm.' },
    ],
  },

  // ---------------------------------------------------------------- timers
  stopwatch: {
    title: 'Online Stopwatch with Lap Times',
    about:
      'Shows hundredths of a second and records laps with both the lap time and the running total, marking the fastest and the slowest. Press Space to start and stop and L for a lap, so you can keep your eyes on the runner. It goes on counting if you reload or close the page by mistake. Laps can be copied or saved as CSV for a spreadsheet. With a finger or key press, your own reaction adds a tenth of a second or more, so treat hundredths with care.',
    steps: [
      'Press "Start", or the Space key.',
      'Press "Lap" or L at each round.',
      'Press "Stop", then copy the laps or download the CSV.',
      'Press "Reset" or R to clear everything. This also deletes the laps.',
    ],
    faq: [
      { q: 'Does it keep running when I switch tabs or lock the phone?', a: 'Yes. The start moment is stored, so the time is right again as soon as you return, even though the display was not updating.' },
      { q: 'What is the difference between lap time and total?', a: 'Lap time is the time since the previous lap was pressed. Total is the time since the start.' },
    ],
  },
  timer: {
    title: 'Online Timer: Countdown Timer with Alarm',
    about:
      'Tap "5 min", "10 min" or another preset and it starts at once, or type your own hours, minutes and seconds up to 99 hours. A ring empties as time passes and the remaining time also appears in the browser tab. Choose a beep, chime or digital alarm, give the timer a name such as "Rice", and add a minute while it runs. Keep the page open, because the sound comes from it: a phone may pause the page when the screen is locked, and then the alarm is late.',
    steps: [
      'Tap a preset, or enter hours, minutes and seconds and press "Start".',
      'Choose the alarm sound. Picking one plays it, so you can check the volume.',
      'Press "+1 min" if you need longer, or "Pause" to hold.',
      'When it rings, press "Stop alarm".',
    ],
    faq: [
      { q: 'How long does the alarm ring?', a: 'With "Keep ringing until I stop it" switched on it repeats until you press Stop alarm or start the timer again. With it off, the sound plays once.' },
      { q: 'Why did I hear no sound?', a: 'Check the volume, the silent switch on an iPhone and whether the tab is muted. Browsers also allow sound only after you have pressed something on the page, so start the timer with a click.' },
      { q: 'What happens if I reload the page?', a: 'A running timer continues with the right time left, because the end time is stored in your browser.' },
    ],
  },
  'pomodoro-timer': {
    faq: [
      { q: 'Can I use longer sessions than 25 minutes?', a: 'Yes. Focus can be set from 1 to 180 minutes, the short break up to 60 and the long break up to 120. Many people like 50 minutes of work with a 10-minute break.' },
      { q: 'Does a skipped session count?', a: 'No. "Skip" moves to the next phase, but only sessions that run to the end are added to today\'s count and list.' },
      { q: 'What should I do when someone interrupts me?', a: 'Press "Pause" for a short question. If it takes longer, "Reset" the session and start again later, so that a counted session stands for real focus.' },
    ],
  },

  // ---------------------------------------------------------------- codes
  'wifi-qr': {
    about:
      'Guests point their phone camera at the code and are offered to join your network, without typing a long password. Enter the network name exactly as it appears, including capital letters, then the password and security type. A card with the code can be printed or saved for a guest room, shop or office. Note that the card also prints the password in plain text, and that anyone who scans the code can read it. For a public place, use a separate guest network.',
    steps: [
      'Enter the network name (SSID) and password exactly as on your router.',
      'Leave security on "WPA / WPA2 / WPA3" unless your network is open or very old. Tick "Hidden network" if its name is not broadcast.',
      'Scan the preview with your own phone to test it.',
      'Print the Wi-Fi card, or download the code alone as PNG or SVG.',
    ],
    faq: [
      { q: 'Will the code work on both iPhone and Android?', a: 'Yes, the camera app on current iPhones and most Android phones understands Wi-Fi codes. On an older phone, a QR scanner app will at least show the password.' },
      { q: 'What happens when I change the Wi-Fi password?', a: 'The old code stops working, because the password is stored inside the pattern. Make a new one and replace the printed card.' },
      { q: 'The phone scans the code but cannot connect. Why?', a: 'Almost always a small difference in the name or password, such as a capital letter or a space at the end. Compare both with the router settings.' },
    ],
  },
  'vcard-qr': {
    title: 'Business Card QR Code Generator (vCard)',
    about:
      'Put a code on your business card, badge or shop counter, and a scan offers to save your name, phone numbers, email, company, website and address as a new contact. The details are inside the code itself, so it works without a website and never expires. The other side of that: a change of number means a new code. Fill in only what people need. Every extra field makes the pattern denser and harder to scan at the small size of a card.',
    steps: [
      'Replace the example details with your own and clear the fields you do not want to share.',
      'Write phone numbers with the country code, like +91 98765 43210.',
      'Pick colours or add a logo if you like, keeping dark on light.',
      'Test with a phone, then download SVG for print or PNG for screens.',
    ],
    faq: [
      { q: 'How large should I print it on a card?', a: 'Aim for at least 2 cm wide, and more if you filled in many fields. Print one card first and scan it from a normal distance.' },
      { q: 'Can I add my photo?', a: 'Not to the contact, because a picture would be too much data for a QR code. A logo can be placed in the middle of the code, which is only decoration.' },
    ],
  },
  'qr-scanner': {
    title: 'QR Code Scanner: Scan From Image or Camera',
    faq: [
      { q: 'How do I scan a QR code that is on my own phone screen?', a: 'Take a screenshot and choose it here as an image. The code is found even if it fills only part of the picture.' },
      { q: 'Can I check a UPI payment code before paying?', a: 'Yes. For UPI codes the payee name, UPI ID, amount and note are shown as text, and nothing is paid. The name is only what the code says, so confirm it in your payment app.' },
      { q: 'Why is no code found in my photo?', a: 'The usual reasons are blur, glare or a code that is very small in the picture. Crop close to the code, or take a sharper photo from straight in front. Only QR codes are read, not striped product barcodes.' },
    ],
  },
  'barcode-generator': {
    faq: [
      { q: 'Which barcode type should I choose?', a: 'For products sold in shops use EAN-13, or UPC-A in the US and Canada. For your own stock, assets or shipping labels use Code 128, which holds letters and digits in little space. ITF-14 is for outer cartons.' },
      { q: 'Should I download PNG or SVG?', a: 'SVG for print, because the bars stay sharp at any size. PNG for documents and label programs that do not accept SVG; choose the 2× or 4× size.' },
      { q: 'Why does the scanner not read my barcode?', a: 'Often the bars are too narrow, the white margin at the sides was cut off, or the colours are wrong. Use dark bars on a light background and do not shrink the code when printing.' },
    ],
  },
  'ean-barcode': {
    title: 'EAN Barcode Generator: EAN-13 and EAN-8',
    about:
      'Type the first 12 digits of an EAN-13, or 7 of an EAN-8, and the last digit is worked out for you. Paste a complete code instead and the check digit is tested, with the right one shown if it is wrong. You can set the bar width, height, margin and text, then save as PNG or SVG, or paste up to 500 codes and get them all in a ZIP. The tool draws the barcode; it does not give you a number that belongs to your company.',
    steps: [
      'Choose EAN-13 or EAN-8.',
      'Enter 12 or 7 digits to have the check digit added, or the full code to verify it.',
      'Adjust bar width and height, and keep the white margin on both sides.',
      'Download PNG or SVG, or use the batch box for many codes.',
    ],
    faq: [
      { q: 'Where do I get an official EAN number for my product?', a: 'From GS1, the organisation that assigns them, through its office in your country. Shops and marketplaces may reject numbers that are not registered to you.' },
      { q: 'Does 890 at the start mean the product is made in India?', a: 'No. It means the number was issued by GS1 India. The goods can be made anywhere.' },
      { q: 'How is the check digit calculated?', a: 'From the right, the 12 digits are multiplied by 3 and 1 in turn and added. The check digit is what brings the sum to the next multiple of 10. For 590123412345 it is 7.' },
    ],
  },
  'upc-barcode': {
    about:
      'UPC-A is the 12-digit code on goods sold in the United States and Canada. Enter 11 digits and the twelfth, the check digit, is added; enter all 12 and it is verified. UPC-E is the short form for small packs such as chewing gum or cans: give it 6 digits, or the full 8 starting with 0 or 1. Seven digits are not accepted for UPC-E, because it would be unclear which digit is missing. Save one code as PNG or SVG, or a whole list as a ZIP.',
    steps: [
      'Choose UPC-A or UPC-E.',
      'Enter 11 digits for UPC-A, or 6 digits for UPC-E.',
      'For a full UPC-A code, check the notice under the box. It names the correct check digit if you typed a wrong one.',
      'Download PNG or SVG and scan a test print before ordering labels.',
    ],
    faq: [
      { q: 'What is the difference between UPC and EAN?', a: 'A UPC-A has 12 digits, an EAN-13 has 13. A UPC-A with a 0 in front is a valid EAN-13 with the same bars, so scanners in most countries read both.' },
      { q: 'Can I make up a number for my own product?', a: 'For use inside your own shop, yes. For sale through other shops or marketplaces you need a number from GS1, or it may clash with somebody else\'s product.' },
      { q: 'Can every UPC-A be shortened to UPC-E?', a: 'No. Only codes with zeros in certain positions can, because UPC-E works by leaving those zeros out.' },
    ],
  },

  // ---------------------------------------------------------------- random
  'random-number': {
    about:
      'Set a minimum and a maximum, and both ends can come up. Draw one number shown in large type, or up to 10,000 at a time, sorted or in the order drawn. "No repeats" gives every value at most once, which is what you need for raffle tickets, seat numbers or picking 5 roll numbers out of 60. Decimals up to ten places are possible too. The numbers come from your browser\'s cryptographic generator, not from a simple formula that could be predicted.',
    steps: [
      'Enter minimum and maximum, and how many numbers you want.',
      'Tick "No repeats" for a draw, and choose an order.',
      'Press "Regenerate" for a new set, then copy or download it.',
    ],
    faq: [
      { q: 'How do I pick 3 random students from a class of 40?', a: 'Set 1 to 40, how many to 3, and tick "No repeats". The numbers are the roll numbers.' },
      { q: 'Why did the same number come up twice?', a: 'Because "No repeats" was off. Independent draws repeat more often than people expect; that is normal and not a fault.' },
    ],
  },
  'random-color': {
    about:
      'Get up to 60 colours at a time as swatches with their codes in HEX, RGB or HSL. Leave the style open for a wild mix, or limit it to pastel, vivid, dark, light, warm, cool or grey. "Harmonious palette" spaces the hues evenly around the colour wheel at similar strength, so the colours look like a set. Click a swatch to copy its code. The tool does not check readability, so test text on a background with a contrast checker before you use a pair.',
    faq: [
      { q: 'How do I get colours that match each other?', a: 'Choose "Harmonious palette" and ask for 3 to 6 colours. Generate again until you like the mood, then copy the codes.' },
      { q: 'Which format should I copy for a website?', a: 'HEX is understood everywhere. HSL is easier to adjust by hand, because the last value makes the colour lighter or darker.' },
    ],
  },
  'random-name': {
    about:
      'Fills a story, a game or a test database with believable people. Pick one of 13 origins, among them North Indian, South Indian, English, Spanish, Japanese, Arabic and Nigerian, or mix them all. First and last name always come from the same set, so you will not get a Japanese first name with a German surname. Choose female, male or any, full names or only one part, and up to 1,000 at once. The combinations are random, so a result can by chance be the name of a real person.',
    steps: [
      'Choose the origin, gender and which name parts you want.',
      'Set how many names to create.',
      'Press "Regenerate" until you like the list, then copy or download it as text.',
    ],
    faq: [
      { q: 'Why did I get fewer names than I asked for?', a: 'With "No duplicates" on, a small set can run out, above all when you ask for first or last names only. Untick it or choose "Mixed (all)".' },
      { q: 'Can I use it to find a baby name?', a: 'It is good for ideas, with "First only" and one origin. It shows no meanings, so look those up before you decide.' },
    ],
  },
  'random-picker': {
    title: 'Spin the Wheel: Random Name Picker',
    about:
      'Paste names, tasks or dinner ideas, one per line, and spin. The winner is drawn at random with an equal chance for every line, and the wheel then turns to that slice. To give someone two chances, list them twice. Tick "Remove the winner after each spin" for a giveaway with several prizes, or use "Draw several at once" to get an ordered list without spinning. Your entries stay in this browser for next time. Labels longer than 26 characters are shortened on the wheel only.',
    steps: [
      'Replace the sample names with your own, one per line.',
      'Tick the option to remove winners if nobody should win twice.',
      'Press "Spin the wheel" or click the wheel.',
      'For several winners at once, set the number and press "Draw".',
    ],
    faq: [
      { q: 'Is the wheel fair, or can the result be influenced?', a: 'Each line has the same chance. The result is chosen by your browser\'s cryptographic random generator before the wheel starts to turn, so size, colour and position do not matter.' },
      { q: 'How many names can I add?', a: 'There is no fixed limit, but beyond a few dozen the slices become too thin to read. For long lists use "Draw several at once".' },
    ],
  },
  'dice-roller': {
    about:
      'Lost the dice, or need a d20 for tonight\'s game? Roll up to 30 dice with 4, 6, 8, 10, 12, 20 or 100 sides and add a modifier such as +3. You see each die, the total and the highest and lowest roll, which helps with "roll 4, drop the lowest" rules. Coin mode flips up to 100 coins and counts heads and tails. The last 15 results stay on screen until you leave the page.',
    steps: [
      'Choose "Dice" or "Coin flip".',
      'Set the number of dice, sides and modifier, or tap a quick button such as 2d6.',
      'Press "Roll". The history shows earlier results.',
    ],
    faq: [
      { q: 'What does 3d6+2 mean?', a: 'Roll three six-sided dice, add them together and add 2. Enter 3 dice, d6 and modifier 2.' },
      { q: 'I got heads five times in a row. Is that possible with a fair coin?', a: 'Yes. Any five flips have a 1 in 32 chance of being all heads, and the next flip is still 50:50.' },
      { q: 'How do I roll with advantage?', a: 'Roll 2 dice with d20 and read the "highest" figure in the line under the total. For disadvantage read the lowest.' },
    ],
  },

  // ---------------------------------------------------------------- words
  'number-to-words': {
    title: 'Number to Words Converter: Lakh or Million',
    about:
      '1250000 reads "Twelve lakh fifty thousand" in the Indian system and "One million two hundred fifty thousand" in the international one, and the table shows both. Decimals can be read digit by digit or as a fraction such as "fifty-six hundredths". You can also get ordinals like "twenty-first", British wording with "and", and four kinds of capital letters. Commas in the number are ignored wherever they stand, so 12,50,000 and 1,250,000 are the same.',
    faq: [
      { q: 'How many zeros are in a lakh, a crore and a million?', a: 'A lakh has 5 zeros, a million 6 and a crore 7. So 10 lakh is one million and 1 crore is ten million.' },
      { q: 'Should I write "and" in a number?', a: 'British and Indian English usually do: "one hundred and five". American English leaves it out. Tick the option for "and" to add it.' },
      { q: 'I need this for a cheque. Is this the right tool?', a: 'Use Amount in Words instead. It adds rupees and paise, or dollars and cents, and the word "Only".' },
    ],
  },
  'amount-in-words': {
    title: 'Amount in Words Converter for Cheques',
    about:
      'Writes the line you need on a cheque, invoice or receipt. 125450.75 becomes "One Lakh Twenty-Five Thousand Four Hundred Fifty Rupees And Seventy-Five Paise Only", or in Indian cheque order "Rupees One Lakh ...". Rupees use lakh and crore by default, dollars and euros use millions. A US style with cents as 75/100 is there too. Type digits only: commas are fine, but a ₹ or $ sign is not accepted. Amounts with more than two decimals are rounded.',
    steps: [
      'Type the amount in digits and choose the currency.',
      'Pick the format: words, Indian cheque or US check.',
      'Keep "Only" ticked for cheques, so nothing can be added after the amount.',
      'Copy the text, or take another version from "Other formats".',
    ],
    faq: [
      { q: 'Why do people write "Only" at the end of a cheque amount?', a: 'It closes the line, so that nobody can add more words after it. Drawing a line through the empty space does the same.' },
      { q: 'How do I write ₹1,00,000 on a cheque?', a: 'Write "One Lakh Only" after the printed word Rupees, and 1,00,000 in the box. Words and figures must agree, or the bank can return the cheque.' },
      { q: 'What if there are no paise?', a: 'They are left out: 5000 gives "Five Thousand Rupees Only". The US check format still shows 00/100.' },
    ],
  },

  // ---------------------------------------------------------------- health & everyday
  'bmi-calculator': {
    about:
      'Enter height and weight in cm and kg, or in feet, inches and pounds. At 175 cm and 72 kg the BMI is 23.5, which is in the healthy range by the general limits (18.5 to 25). Tick the box for Asian and South Asian cut-offs and the same 23.5 counts as overweight, because there the line is 23. You also see the healthy weight range for your height. BMI knows nothing about muscle, waist size or age, so it is a first check for adults and not a diagnosis.',
    steps: [
      'Choose metric or US units.',
      'Enter your height and weight.',
      'Tick the Asian / South Asian option if it applies to you.',
      'Read your category and the healthy weight for your height.',
    ],
    faq: [
      { q: 'Why is there a separate limit for Indians and other Asians?', a: 'On average, people of Asian origin develop diabetes and heart disease at a lower BMI. A WHO expert group therefore suggested 23 and 27.5 as points for action.' },
      { q: 'Can I use this for my child?', a: 'No. For children and teenagers the BMI has to be compared with growth charts for their age and sex. A paediatrician can do that.' },
      { q: 'I exercise a lot and my BMI says overweight. Is that wrong?', a: 'It can be misleading. Muscle weighs more than fat for the same size, so a trained person can have a high BMI without excess fat. Waist measurement says more in that case.' },
    ],
  },
  'calorie-calculator': {
    about:
      'BMR is what your body burns at complete rest; TDEE adds your daily activity. A man of 30, 175 cm and 72 kg has a BMR of about 1,669 kcal and, with exercise 3 to 5 days a week, needs about 2,587 kcal a day to keep his weight. From there the table lists targets for losing or gaining. If you know your body fat percentage, enter it and another formula based on lean mass is used. These are averages: real needs can differ by a few hundred calories.',
    steps: [
      'Enter sex, age, height and weight.',
      'Choose the activity level that fits a normal week, not your best one.',
      'Read the maintenance calories, then the row for your goal.',
      'After two or three weeks, compare with the scale and adjust.',
    ],
    faq: [
      { q: 'How many calories should I eat to lose weight?', a: 'The usual starting point is about 500 kcal below your maintenance figure, which is roughly half a kilogram a week. Targets under 1,200 kcal for women or 1,500 for men are flagged and should not be followed without medical advice.' },
      { q: 'Which activity level is right for an office job with gym visits?', a: 'If you sit most of the day and train three times a week, take "Light" or "Moderate". Most people choose too high, so start with the lower one.' },
      { q: 'Is this suitable during pregnancy or illness?', a: 'No. The formulas describe healthy people, and the form takes ages from 15 to 100. Ask your doctor or a dietitian.' },
    ],
  },
  'sleep-calculator': {
    title: 'Bedtime Calculator: When to Sleep or Wake Up',
    about:
      'To get up at 6:30, go to bed at 9:15 PM for six sleep cycles or at 10:45 PM for five. The tool counts back in 90-minute cycles and adds 15 minutes for falling asleep, and you can change both numbers. The idea is to wake near the end of a cycle, when sleep is lighter, instead of in the middle of deep sleep. Cycles vary from person to person and through the night, so take the times as a guide. Getting enough hours matters more than the exact minute.',
    steps: [
      'Choose "Wake up at…" and set the alarm time, or "Go to bed at…" to plan forwards.',
      'Leave the bedtime empty to count from now.',
      'Adjust the minutes you need to fall asleep.',
      'Pick a time from the table, preferably one marked "Recommended".',
    ],
    faq: [
      { q: 'How many sleep cycles do I need?', a: 'Five or six for most adults, which is 7.5 to 9 hours. Four cycles are 6 hours, too little for most people as a habit.' },
      { q: 'Is it better to sleep 6 hours or 7 if 6 fits the cycles?', a: 'Seven, in general. Waking at a good moment makes the morning easier, but it does not replace the missing sleep.' },
    ],
  },
  'pregnancy-due-date': {
    about:
      'Start from the first day of the last period, a conception date, or an IVF transfer with a day-3 or day-5 embryo. For a period that began on 1 October 2026 the due date is 8 July 2027 with a 28-day cycle, and 12 July with a 32-day one. You also see how many weeks along you are, the trimester and a list of dated milestones such as the anatomy scan window. This is an estimate; an early ultrasound is more exact, and your doctor\'s date comes first.',
    steps: [
      'Choose what you calculate from: last period, conception or IVF transfer.',
      'Enter the date, and your average cycle length if you use the last period.',
      'Read the due date and current week, then check the milestone table.',
    ],
    faq: [
      { q: 'Why am I counted as 4 weeks pregnant when conception was 2 weeks ago?', a: 'Pregnancy is counted from the first day of the last period, about two weeks before conception. This is the standard way doctors count.' },
      { q: 'How likely is birth on the due date?', a: 'Only a few babies in a hundred arrive on that exact day. Anything from 37 to 42 weeks is within the usual span.' },
      { q: 'What if I do not remember my last period or it is irregular?', a: 'Then the estimate is weak. An ultrasound in the first trimester measures the baby and gives a better date.' },
    ],
  },
  'pace-calculator': {
    about:
      'Give any two of distance, time and pace and get the third. 10 km in 52:30 is 5:15 per km, which is 11.43 km/h. A half marathon at 6:00 per km takes 2:06:35. Below the result is a list of even splits for every km or mile that you can save as CSV, and predicted times for other race distances from your result. The predictions assume you have trained for the longer distance, so a marathon time worked out from a 5K is usually optimistic.',
    steps: [
      'Choose what to calculate: pace, finish time or distance.',
      'Pick a race distance, or "Custom distance", and km or miles.',
      'Type times as 52:30 or 1:45:00, and pace as 5:15.',
      'Use the split table to check your watch on the way.',
    ],
    faq: [
      { q: 'What pace do I need for a 10K under one hour?', a: 'Faster than 6:00 per km, or 9:39 per mile. Aim for about 5:55 per km to leave a margin for crowds and corners.' },
      { q: 'How do I convert treadmill speed to pace?', a: 'Divide 60 by the speed in km/h. 10 km/h is 6:00 per km and 12 km/h is 5:00 per km.' },
      { q: 'What happens if I type only 52 as the time?', a: 'A single number is read as minutes, so 52 means 52:00.' },
    ],
  },
  'fuel-cost-calculator': {
    title: 'Fuel Cost Calculator: Petrol for a Trip',
    about:
      'Plan the petrol or diesel for a road trip and share it fairly. 280 km each way in a car that does 16 km/L, with petrol at ₹105 a litre, needs 35 litres and costs ₹3,675 for the round trip, or ₹918.75 each for four people. The form starts in miles and US gallons, so in India switch to rupees, km, km/L and price per litre first. Use the mileage you really get: city traffic, a full car and the AC all lower it. Tolls and parking are not included.',
    steps: [
      'Enter the distance and choose km or miles. Tick "Round trip" to double it.',
      'Enter the fuel economy and its unit: km/L, L/100 km or mpg.',
      'Enter the fuel price and whether it is per litre or gallon.',
      'Set the number of people to get the share of each.',
    ],
    faq: [
      { q: 'How do I find the real mileage of my car?', a: 'Fill the tank, drive, fill it again, and divide the kilometres driven by the litres added. The Bike Mileage Calculator does this for bikes and cars.' },
      { q: 'What is the fuel cost per kilometre?', a: 'Price per litre divided by km per litre. At ₹105 and 16 km/L it is about ₹6.56 per km, shown as its own line in the result.' },
      { q: 'Does it work for CNG or electric cars?', a: 'If your CNG mileage is in km per kg and the price per kg, enter them as km/L and price per litre; the cost is right although the label says litres. The same trick works with km per kWh and price per unit.' },
    ],
  },
  'electricity-cost-calculator': {
    title: 'Appliance Electricity Cost Calculator (kWh)',
    about:
      'List your appliances with watts and hours a day to see which one drives the bill. A 1,500 W air conditioner running 6 hours a day uses 9 units daily; at ₹8 a unit that is ₹2,160 a month. Three 75 W fans for 12 hours come to ₹648. One unit is one kWh. The tool uses one price for all units, so with slab rates enter the rate of the highest slab you reach to see what an extra hour costs. Fixed charges and duty are not included.',
    steps: [
      'Enter your price per unit (kWh) from the last bill.',
      'Write one appliance per line: name, watts, hours per day and, if needed, quantity.',
      'For a fridge or an AC, use the hours the compressor really runs.',
      'Compare the monthly cost per appliance in the table, or save it as CSV.',
    ],
    faq: [
      { q: 'Where do I find the watts of an appliance?', a: 'On the rating label at the back or bottom. If only volts and amperes are given, multiply them: 230 V × 2 A is about 460 W.' },
      { q: 'How many units does a 1.5 ton AC use in a day?', a: 'It depends on the model, the weather and the set temperature. Take the watts from its label and the hours the compressor runs: 1,500 W for 6 hours is 9 units.' },
      { q: 'How do I calculate a bill with slabs?', a: 'Use the Electricity Bill Calculator (India). It handles slabs, fixed charge, duty and subsidy.' },
    ],
  },
  'resolution-calculator': {
    title: 'PPI Calculator: Pixel Density of a Screen',
    about:
      'Will text look sharp on a 27-inch monitor? With 2560 × 1440 pixels it has 108.8 pixels per inch, while a 24-inch Full HD screen has 91.8 and a 6.5-inch phone about 405. Choose a preset or enter your own width, height and diagonal. You also get the aspect ratio, the real width and height of the panel, the dot pitch, how much room is left at 125% or 150% scaling, and the distance from which single pixels are no longer visible to an average eye.',
    steps: [
      'Pick a screen from the presets, or "Custom" to enter pixels and diagonal in inches.',
      'Choose the scaling you use in your system settings.',
      'Read the PPI, then compare the "Retina" distance with how far you sit.',
    ],
    faq: [
      { q: 'What is a good PPI for a monitor?', a: 'At a normal desk distance about 90 to 110 PPI is comfortable without scaling. Higher values look sharper but usually need 125% to 200% scaling, or text becomes tiny.' },
      { q: 'Are PPI and DPI the same?', a: 'PPI counts pixels on a screen, DPI counts ink dots of a printer. People often say DPI when they mean PPI.' },
      { q: 'Is the diagonal measured with the frame?', a: 'No, only the visible picture from corner to corner. Makers round it, so the PPI can differ slightly from the data sheet.' },
    ],
  },

  // ---------------------------------------------------------------- education
  'gpa-calculator': {
    about:
      'Add your courses with credits and grades and the GPA is worked out as you type: each grade point is multiplied by its credits, and the sum is divided by all credits. A− and B+ in two 4-credit courses plus A and B in two 3-credit ones give 3.50. Choose the 4.0, the 4.3 or the Indian 10-point scale, or enter grade points directly. To get your cumulative result, add your present CGPA and the credits behind it. Your list is kept in this browser for the next semester.',
    steps: [
      'Choose the grading scale your college uses.',
      'Enter each course with its credits and grade. "Add course" makes a new row.',
      'For the overall figure, fill in "Current CGPA" and "Credits completed".',
      'Read the semester GPA, and the cumulative one next to it.',
    ],
    faq: [
      { q: 'Does a failed course count?', a: 'Yes. F is 0 points, but its credits are still in the total, so it pulls the average down. If your college replaces the grade after a retake, enter only the new one.' },
      { q: 'My college uses other points for the same letters. What can I do?', a: 'Choose "Enter grade points directly" and type the points from your marksheet.' },
      { q: 'Is averaging my semester GPAs correct?', a: 'Only if every semester had the same number of credits. Otherwise use the previous CGPA and credits fields, which weigh them properly.' },
    ],
  },
  'cgpa-to-percentage': {
    title: 'CGPA to Percentage Calculator (× 9.5)',
    about:
      'With the CBSE formula a CGPA of 8.6 is 8.6 × 9.5 = 81.7%. Universities use different rules, though, and the gap is large: a CGPA of 8 is 76% by CBSE, 80% with × 10, 72.5% with the VTU rule and 67.8% with the Mumbai University one. Choose the formula that applies to you, or enter your own multiplier and offset. It also converts backwards, from percentage to CGPA. Rules change, so use the one printed on your marksheet or conversion certificate.',
    faq: [
      { q: 'Why is the CGPA multiplied by 9.5?', a: 'CBSE took 95 as the average of the marks scored by its top students, so grade point 10 stands for 95%. The factor is meant for CBSE results, not for every university.' },
      { q: 'Which percentage should I write in a job or exam form?', a: 'The one from your university\'s official formula. Many forms say so, and you may have to show the conversion certificate later.' },
      { q: 'What CGPA is 75%?', a: '7.89 with the CBSE formula and 7.5 with × 10.' },
    ],
  },
  'grade-calculator': {
    title: 'Final Grade Calculator: Score You Need',
    about:
      'Find out what you need in the final exam. Say homework (92, weight 20), quizzes (85, weight 15) and midterm (78, weight 25) are done: your grade so far is 84.42%. If the final counts 40% and you want 85% overall, you need 85.88% on it. A small table shows the course grade for several final scores. When the answer is above 100%, the target cannot be reached without extra credit. Letters follow a common US scale, which your school may not use.',
    steps: [
      'Enter each graded item with its score and weight in percent.',
      'Set the weight of the final exam and the grade you want in the course.',
      'Read the score needed on the final, and the what-if table below.',
    ],
    faq: [
      { q: 'My marks are out of 40, not 100. What do I enter?', a: 'Turn them into a percentage first: 34 out of 40 is 34 ÷ 40 × 100 = 85.' },
      { q: 'What if I have not received all marks yet?', a: 'Enter what you have. The tool says that the weights do not add up and scales your present average to the missing part, as if you go on scoring the same.' },
    ],
  },

  // ---------------------------------------------------------------- titles only
  'stock-average-calculator': { title: 'Share Average Price Calculator (Stocks)' },
  'stock-profit-calculator': { title: 'Share Profit Calculator with Brokerage' },
  'margin-calculator': { title: 'Margin Calculator for Leveraged Trading' },
  'bond-yield-calculator': { title: 'Yield to Maturity (YTM) Calculator for Bonds' },
  'effective-annual-rate': { title: 'APR to APY Calculator: Effective Annual Rate' },
  'fire-calculator': { title: 'FIRE Calculator: When Can I Retire Early' },
  'car-affordability': { title: 'How Much Car Can I Afford Calculator' },
  'house-affordability': { title: 'How Much House Can I Afford Calculator' },
  'debt-snowball': { title: 'Debt Snowball vs Avalanche Calculator' },
  'balance-transfer': { title: 'Credit Card Balance Transfer Calculator' },
  'hourly-to-monthly': { title: 'Hourly to Salary Calculator: Monthly, Yearly' },
  'trip-budget': { title: 'Travel Budget Calculator per Person' },
  'party-planner-quantity': { title: 'How Much Food for a Party Calculator' },
  'paint-calculator': { title: 'Wall Paint Calculator: Litres for a Room' },
  'concrete-calculator': { title: 'Concrete Calculator: Cement, Sand, Aggregate' },
  'brick-calculator': { title: 'Brick Calculator: Bricks, Cement and Sand' },
  'water-tank-volume': { title: 'Water Tank Capacity Calculator in Litres' },
  'ac-tonnage-calculator': { title: 'AC Ton Calculator for Room Size' },
  'inverter-battery-calculator': { title: 'Battery Backup Calculator for Home Inverter' },
  'bike-mileage-calculator': { title: 'Mileage Calculator: KM per Litre, Bike & Car' },
  'birthday-countdown': { title: 'How Many Days Until My Birthday' },
  'business-days-until': { title: 'Working Days Left Until a Date' },
  'time-card-calculator': { title: 'Timesheet Calculator: Work Hours and Pay' },
  'decimal-time-converter': { title: 'Time to Decimal Converter: Hours, Minutes' },
  'military-time': { title: '24 Hour Clock Converter (Military Time)' },
  'moon-phase': { title: 'Moon Phase Today, Next Full and New Moon' },
  'what-day-was-it': { title: 'Day of the Week Calculator for Any Date' },
  'zodiac-sign': { title: 'Zodiac Sign by Date of Birth' },
  'numerology-number': { title: 'Life Path Number Calculator (Numerology)' },
  'coin-flip': { title: 'Flip a Coin: Heads or Tails' },
  'lottery-number-picker': { title: 'Lottery Number Generator (Quick Pick)' },
  'tally-counter': { title: 'Click Counter: Online Tally Counter' },
  'click-speed-test': { title: 'CPS Test: Click Speed Test' },
} satisfies SeoFile;
