import type { SeoFile } from '../types';

export default {
  'delivery-challan-maker': {
    faq: [
      { q: 'How many copies do I need under GST?', a: 'Usually three: original for the consignee, duplicate for the transporter and triplicate for the consignor. Print the PDF three times and mark each copy.' },
      { q: 'Is an e-way bill needed with a delivery challan?', a: 'Usually yes when the goods are worth more than ₹50,000. Goods sent to a job worker in another state need one at any value. Some states set a different limit for movement inside the state.' },
    ],
    more: [
      {
        h: 'Delivery challan format under GST',
        p: [
          'Rule 55 of the CGST Rules lists what a challan must carry. This is where each item goes in the form.',
        ],
        table: {
          head: ['Rule 55 asks for', 'Type it in'],
          rows: [
            ['Date and serial number, up to 16 characters', 'Challan date and Number'],
            ['Consignor name, address, GSTIN', 'Consignor'],
            ['Consignee name, address, GSTIN or UIN', 'Consignee'],
            ['HSN code and description', 'Description of each item'],
            ['Quantity, provisional if not yet known', 'Qty'],
            ['Taxable value', 'Unit price'],
            ['Tax rate and amount, only when the goods are a supply to the consignee', 'Tax'],
            ['Place of supply, when the goods leave the state', 'Reason for transport'],
            ['Signature', 'Signature name, or sign the print'],
          ],
        },
      },
    ],
  },
  'payment-reminder-writer': {
    faq: [
      { q: 'Is the message sent from this website?', a: 'No. It is written in your browser. The button only opens your own email app or WhatsApp with the text filled in.' },
      { q: 'How long may a buyer take to pay a small business in India?', a: 'Under the MSMED Act, a buyer must pay a registered micro or small enterprise by the agreed date, and that date cannot be more than 45 days after the goods or service were accepted. With no written agreement the limit is 15 days.' },
    ],
    more: [
      {
        h: 'When to send a payment reminder',
        p: [
          'With "Choose by due date" the tool counts the days since the due date and picks the message. A late fee is worked out per day: ₹24,500 at 2% a month, 40 days late, adds ₹653.33.',
        ],
        table: {
          head: ['Days after due date', 'Message chosen', 'What it asks for'],
          rows: [
            ['Not yet due', 'Before the due date', 'Nothing, it only reminds'],
            ['0', 'Due today', 'Payment today or a date'],
            ['1 to 14', 'Friendly overdue', 'A check whether it was missed'],
            ['15 to 30', 'Firm overdue', 'Full payment within 7 days'],
            ['31 or more', 'Final notice', 'Payment in 7 days, or work stops'],
          ],
        },
      },
    ],
  },
  'ab-test-significance': {
    steps: [
      'Enter "A: visitors" and "A: conversions" for the old version, then the same two numbers for B.',
      'Pick the confidence you decided on before the test: 90%, 95% or 99%.',
      'Look at Result first, then at True difference. A range that includes 0 means B may be no better.',
      'Check the note below for the visitors per version that a gap of this size needs.',
    ],
    faq: [
      { q: 'Can I stop the test when it becomes significant?', a: 'Better not. Checking often and stopping at the first good result makes false winners much more likely. Decide the sample size first.' },
      { q: 'What does a p-value of 0.05 mean?', a: 'If both versions were really equal, a gap at least this large would still turn up in about 5 of 100 tests. It is not the chance that B is better.' },
    ],
    more: [
      {
        h: 'A/B test sample size table',
        p: [
          'Visitors needed for each version, at 95% confidence and 80% power. Small lifts on low rates need far more traffic than most shops have.',
        ],
        table: {
          head: ['Current rate', '10% lift', '20% lift', '50% lift'],
          rows: [
            ['1%', '163,100', '42,700', '7,700'],
            ['2%', '80,700', '21,100', '3,800'],
            ['3%', '53,200', '13,900', '2,500'],
            ['5%', '31,200', '8,200', '1,500'],
            ['10%', '14,700', '3,800', '700'],
          ],
        },
      },
      {
        h: 'How to read the default example',
        p: [
          'A converts 200 of 5,000 visitors (4%) and B converts 250 of 5,000 (5%). The p-value is 0.0159, so B wins at 95%. The true difference lies between 0.19 and 1.81 points, though, and the note asks for about 6,743 visitors per version to confirm a gap this wide.',
        ],
      },
    ],
  },
  'burn-rate-runway': {
    steps: [
      'Pick the currency and enter "Cash in the bank", leaving out money you have only been promised.',
      'Fill in revenue and expenses for a typical month.',
      'Set both growth fields to what the last few months really showed. Put 0 for no growth.',
      'Compare Runway with "Runway without growth" and download the monthly forecast as CSV.',
    ],
    faq: [
      { q: 'What is the difference between gross and net burn?', a: 'Gross burn is everything you spend in a month. Net burn is spending minus revenue, which is what actually leaves your bank balance.' },
      { q: 'How do I find net burn from my bank statement?', a: 'Take the balance three months ago, subtract the balance today and divide by three. Leave out investment and loans received in that time, or the burn will look smaller than it is.' },
    ],
    more: [
      {
        h: 'Startup runway example in rupees',
        p: [
          'A company has ₹60,00,000 in the bank, earns ₹2,50,000 and spends ₹7,00,000 a month. Net burn is ₹4,50,000, so the simple answer is 13.3 months. With expenses rising 1% a month, revenue growth decides the rest.',
        ],
        table: {
          head: ['Revenue growth per month', 'Runway'],
          rows: [
            ['0%', '12.2 months'],
            ['2%', '13.0 months'],
            ['4%', '14.3 months'],
            ['6%', '18.0 months'],
            ['8%', 'Cash never runs out; the lowest point is about ₹15,00,000'],
          ],
        },
      },
      {
        h: 'What the example shows',
        p: [
          'Between 6% and 8% growth the result flips from 18 months to no end at all. Small changes in the growth field therefore matter more than an exact cash figure. Run it three times: with your plan, with half the growth, and with zero. If the zero case leaves less than nine months, cut costs now rather than later.',
        ],
      },
    ],
  },
  'churn-rate': {
    title: 'Churn Rate Calculator: Monthly & Yearly',
    steps: [
      'Enter "Customers at the start" and "Customers lost in the period".',
      'Choose Month, Quarter or Year under Period so the rate is converted from the right base.',
      'Add revenue per customer and gross margin if you want the lifetime value.',
      'Compare the two lines in the chart to see how many customers half the churn would save.',
    ],
    faq: [
      { q: 'Do new customers count in the churn rate?', a: 'No. Lost customers are divided by the number at the start of the period, so growth does not hide the losses.' },
      { q: 'What is the difference between customer churn and revenue churn?', a: 'Customer churn counts people, revenue churn counts money. If only your smallest accounts leave, customer churn can be 5% while revenue churn stays near 1%.' },
    ],
    more: [
      {
        h: 'Monthly churn to yearly churn table',
        p: [
          'Losses compound, because each month takes its share from the customers who are still there. The average lifetime in months is 1 divided by the monthly rate.',
        ],
        table: {
          head: ['Monthly churn', 'Yearly churn', 'Average customer stays'],
          rows: [
            ['1%', '11.4%', '100 months'],
            ['2%', '21.5%', '50 months'],
            ['3%', '30.6%', '33.3 months'],
            ['5%', '46.0%', '20 months'],
            ['7%', '58.1%', '14.3 months'],
            ['10%', '71.8%', '10 months'],
          ],
        },
      },
      {
        h: 'What two points of churn are worth',
        p: [
          'Of 1,200 customers, a churn of 4% a month leaves 450 after two years. At 2% a month 739 are still there. To make up for the difference you would have to win 289 new customers and pay for each of them.',
        ],
      },
    ],
  },
  'ebitda-calculator': {
    title: 'EBITDA Calculator: Formula, Margin & Valuation',
    steps: [
      'Under "Start from", choose Net profit or Revenue, depending on the figures you have.',
      'Enter interest, taxes, depreciation and amortisation from the profit and loss account.',
      'Add revenue as well, so that the margins can be shown.',
      'For a rough value, set the valuation multiple and net debt, then read "Business value".',
    ],
    faq: [
      { q: 'Does EBITDA equal cash flow?', a: 'No. It leaves out equipment purchases, loan repayments, tax payments and changes in stock and receivables.' },
      { q: 'What is adjusted EBITDA?', a: 'EBITDA with one-time items removed, such as a legal settlement, a flood loss or an owner salary far from the market rate. Buyers expect a list that explains every adjustment.' },
    ],
    more: [
      {
        h: 'EBITDA formula with an example',
        p: [
          'Both routes must give the same figure. If they do not, depreciation is usually sitting inside the cost of goods or operating expenses.',
        ],
        table: {
          head: ['From net profit', 'From revenue'],
          rows: [
            ['Net profit ₹11,00,000', 'Revenue ₹1,00,00,000'],
            ['+ Taxes ₹3,70,000', '− Cost of goods ₹55,00,000'],
            ['+ Interest ₹2,50,000', '− Operating expenses ₹23,00,000'],
            ['+ Depreciation and amortisation ₹4,80,000', '(both without depreciation)'],
            ['= EBITDA ₹22,00,000', '= EBITDA ₹22,00,000'],
          ],
        },
      },
      {
        h: 'What the ratios tell you',
        p: [
          'Here EBIT is ₹17,20,000, which covers the interest 6.9 times. At a multiple of 6 the business is worth ₹1,32,00,000, and after net debt of ₹20,00,000 the owners are left with ₹1,12,00,000. The multiple is the weak point: it comes from recent sales of similar companies, not from your accounts.',
        ],
      },
    ],
  },
  'email-marketing-roi': {
    steps: [
      'Enter "Emails sent" and the bounce, open and click rates from your campaign report.',
      'Set "Buyers (% of clicks)" and the average order value.',
      'Add gross margin, the software cost for this campaign and what the writing and design cost.',
      'Read the return, then use the Funnel table to find the step where most people drop out.',
    ],
    faq: [
      { q: 'Is the click rate based on opens or delivered emails?', a: 'On delivered emails. If your software shows clicks per open, multiply it by the open rate first.' },
      { q: 'How many orders pay for one campaign?', a: 'Divide the costs by the gross profit of one order. With ₹7,000 of costs and ₹600 profit per order, the twelfth order puts the campaign in profit. The tool shows this as "Orders to break even".' },
    ],
    more: [
      {
        h: 'Email campaign ROI example',
        p: [
          '20,000 emails, an average order of ₹1,200, 50% gross margin and ₹7,000 of costs. Orders bring ₹28,224, half of that is gross profit, and after costs ₹7,112 remains: a return of 102%.',
        ],
        table: {
          head: ['Step', 'Rate', 'People'],
          rows: [
            ['Sent', '100%', '20,000'],
            ['Delivered', '2% bounce', '19,600'],
            ['Opened', '25%', '4,900'],
            ['Clicked', '3% of delivered', '588'],
            ['Bought', '4% of clicks', '23.5'],
          ],
        },
      },
      {
        h: 'Which number to improve first',
        p: [
          'A cleaner list or a better subject line raises opens, but the profit here only moves with clicks and buyers. Lifting clicks from 3% to 4% brings 31.4 orders and raises profit to ₹11,816, because the costs stay the same.',
        ],
      },
    ],
  },
  'employee-cost-calculator': {
    title: 'Employee Cost Calculator India: PF, ESI, Gratuity',
    steps: [
      'Choose India, United States or Other under "Country rules".',
      'For India, enter the gross monthly salary and what percentage of it is Basic + DA.',
      'Add insurance, bonus, equipment and one-time hiring costs.',
      'Set paid days off and hours per day to get the cost per working hour, then check the Breakdown table.',
    ],
    faq: [
      { q: 'Which employer costs are used for India?', a: 'Employer PF of 12% on basic pay up to the wage ceiling (25,000 a month since September 2026), EDLI and PF administration of about 1%, gratuity of 4.81% of basic pay, and ESI of 3.25% when gross pay is 21,000 a month or less. Check the EPFO and ESIC websites for the current limits.' },
      { q: 'Is this the same as CTC?', a: 'Not quite. The CTC in an offer letter normally includes the employer PF, gratuity and insurance. It leaves out the laptop, the desk, the recruiter fee and the paid days without work, which this page adds.' },
    ],
    more: [
      {
        h: 'Employer cost of a monthly salary in India',
        p: [
          'With basic pay at half of gross, the default PF ceiling and rates of this page, before any insurance, bonus or equipment.',
        ],
        table: {
          head: ['Gross salary', 'PF, EDLI, admin', 'Gratuity', 'ESI', 'Cost per month'],
          rows: [
            ['₹20,000', '₹1,300', '₹481', '₹650', '₹22,431'],
            ['₹40,000', '₹2,600', '₹962', 'None', '₹43,562'],
            ['₹80,000', '₹3,250', '₹1,924', 'None', '₹85,174'],
            ['₹1,50,000', '₹3,250', '₹3,608', 'None', '₹1,56,858'],
          ],
        },
      },
      {
        h: 'Why the percentage falls as pay rises',
        p: [
          'PF stops growing once basic pay passes the ceiling, and ESI ends above the wage limit. That is why the first row costs 12% on top of salary and the last under 5%. Untick "Limit PF wage to the legal ceiling" if your company pays PF on full basic.',
        ],
      },
    ],
  },
  'eoq-calculator': {
    title: 'EOQ Calculator: Economic Order Quantity',
    steps: [
      'Enter "Units sold per year" and "Cost to place one order", with freight, paperwork and unloading.',
      'Add the purchase price and the holding cost as a percentage of that price.',
      'Type your present order size under "You order now" to see what a change would save.',
      'Check nearby sizes in the "Compare order sizes" table before you round to a full carton.',
    ],
    faq: [
      { q: 'Do I have to order exactly the EOQ?', a: 'No. The cost curve is flat near the minimum, so rounding to a full box or pallet within about 20% changes the cost very little.' },
      { q: 'What belongs in the holding cost?', a: 'Interest on the money tied up, storage rent, insurance, damage and stock that expires or goes out of fashion. Loan interest alone is often half of it.' },
    ],
    more: [
      {
        h: 'EOQ formula explained',
        p: [
          'EOQ = √(2 × D × S ÷ H). D is units sold in a year, S the cost of placing one order and H the cost of keeping one unit for a year. With D = 12,000, S = ₹800 and a ₹150 item that costs 20% a year to hold, H is ₹30 and the EOQ is 800 units.',
          'At that size the year needs 15 orders. Ordering costs ₹12,000 and holding also costs ₹12,000. The two are always equal at the best quantity. Buying 3,000 at a time instead would cost ₹48,200 a year, not ₹24,000.',
        ],
      },
      {
        h: 'How the EOQ reacts to changes',
        p: [
          'Because of the square root, the order size moves less than the thing that caused it. A guess that is wrong by 20% shifts the EOQ by about 10%.',
        ],
        table: {
          head: ['Change', 'New EOQ'],
          rows: [
            ['Sales double', '1,131 units'],
            ['Order cost doubles', '1,131 units'],
            ['Holding cost doubles', '566 units'],
            ['Sales grow four times', '1,600 units'],
          ],
        },
      },
    ],
  },
  'gross-profit': {
    steps: [
      'Enter sales without GST and take off returns and discounts in the next field.',
      'Fill in opening stock, purchases, direct costs and closing stock, all at cost.',
      'Add overheads to get operating profit as well.',
      'Check the trading account table line by line against your books.',
    ],
    faq: [
      { q: 'Is margin the same as markup?', a: 'No. Margin is profit divided by sales, markup is profit divided by cost. A 50% markup is a 33.3% margin.' },
      { q: 'Why does a higher closing stock raise gross profit?', a: 'Goods still on the shelf were bought but not sold, so their cost is moved to the next year. Overvalued stock therefore shows a profit that disappears later.' },
    ],
    more: [
      {
        h: 'Gross profit formula with stock',
        p: [
          'Cost of goods sold = opening stock + purchases + direct costs − closing stock. In the example that is ₹1,50,000 + ₹5,20,000 + ₹80,000 − ₹1,30,000 = ₹6,20,000. Net sales of ₹9,80,000 less this cost leave ₹3,60,000, a gross margin of 36.7%. The margin is the figure to compare from month to month, since the profit itself rises and falls with sales.',
        ],
      },
      {
        h: 'Direct cost or overhead?',
        p: [
          'A cost is direct if it arrives with the goods themselves. If you would pay it even with nothing sold that month, it is an overhead.',
        ],
        table: {
          head: ['Expense', 'Field'],
          rows: [
            ['Freight on purchases', 'Direct costs'],
            ['Factory wages', 'Direct costs'],
            ['Shop rent', 'Overheads'],
            ['Salesperson salary', 'Overheads'],
            ['Advertising', 'Overheads'],
            ['GST you can claim back', 'Leave out'],
          ],
        },
      },
    ],
  },
  'inventory-turnover': {
    steps: [
      'Enter the cost of goods sold for the period, not the sales figure.',
      'Fill in the opening and closing stock value at purchase cost.',
      'Change "Days in the period" to 90 or 30 when you check a quarter or a month.',
      'Set a target turnover to see how much stock you would need and how much cash that frees.',
    ],
    faq: [
      { q: 'Should I use sales or cost of goods sold?', a: 'Use the cost of goods sold. Stock is valued at cost, so using sales would make the turnover look too high.' },
      { q: 'What is a good stock turnover ratio?', a: 'It depends on the goods. Milk and vegetables must turn many times a month, while a furniture shop may turn its stock only a few times a year. Compare with your own last year first.' },
    ],
    more: [
      {
        h: 'Stock turnover ratio formula',
        p: [
          'Turnover = cost of goods sold ÷ average stock. A shop that sold goods costing ₹48,00,000 and held ₹6,50,000 at the start and ₹5,50,000 at the end has an average of ₹6,00,000. It turned its stock 8 times, or once every 45.6 days. At 10 turns it would manage with ₹4,80,000.',
        ],
      },
      {
        h: 'When the ratio misleads',
        p: [
          'Two readings a year hide the seasons. A cloth shop that counts in January, after the wedding rush, looks lean, although its shelves were full in October. Average the twelve month-end values and type the result in both stock fields. Then run the slow items on their own, since a few fast sellers can cover for dead stock.',
        ],
      },
    ],
  },
  'nps-score-calculator': {
    steps: [
      'Choose "Every score" to paste raw answers, or Counts if you already know the group sizes.',
      'Paste a spreadsheet column under "Scores from 0 to 10". Commas, spaces and lines all work.',
      'Read the score with its margin of error, and check the note for skipped values.',
    ],
    faq: [
      { q: 'Why does the margin of error matter?', a: 'With few answers the score jumps around by chance. If two results differ by less than the margin, the change may not be real.' },
      { q: 'What do the passives do to the score?', a: 'They count in the total but not in the sum. Ten extra answers of 7 or 8 pull a positive score towards zero, although nobody was unhappy.' },
      { q: 'Can the score be negative?', a: 'Yes. It is below zero as soon as detractors outnumber promoters, and it reaches -100 when everyone answers 6 or less.' },
    ],
    more: [
      {
        h: 'NPS calculation example',
        p: [
          '25 answers: 15 people gave 9 or 10, six gave 7 or 8, and four gave 6 or less. That is 60% promoters minus 16% detractors, so the score is +44. The margin of error is about 30 points, which means the real figure could be anywhere from the teens to the seventies.',
        ],
      },
      {
        h: 'How many responses you need',
        p: [
          'Margin of error for a group with 60% promoters and 15% detractors, at 95% confidence. To halve the margin you need four times as many answers.',
        ],
        table: {
          head: ['Responses', 'Margin'],
          rows: [
            ['25', '± 29.0 points'],
            ['50', '± 20.5 points'],
            ['100', '± 14.5 points'],
            ['200', '± 10.3 points'],
            ['400', '± 7.3 points'],
            ['1,000', '± 4.6 points'],
          ],
        },
      },
    ],
  },
  'reorder-point': {
    steps: [
      'Enter average sales per day and the usual delivery time in days.',
      'Under "Safety stock from", pick "Worst case" or "Service level".',
      'Fill in the highest sales and longest delivery, or the standard deviations.',
      'Add "Stock today" to learn if you must order now or in how many days.',
    ],
    faq: [
      { q: 'Which safety stock method should I choose?', a: 'Worst case is simple and works with little data, but keeps more stock. The service level method is more exact if you have daily sales figures.' },
      { q: 'When does delivery time start?', a: 'On the day you notice that stock is low, not the day the supplier ships. Add the days for approval, payment, transport and putting the goods on the shelf.' },
    ],
    more: [
      {
        h: 'Reorder level formula',
        p: [
          'A shop sells 40 units a day and waits 7 days, so 280 units go while the lorry is on its way. On its worst days it sold 60, and the slowest delivery took 10 days: 60 × 10 = 600. The gap of 320 is the safety stock, and 280 + 320 makes a reorder level of 600.',
        ],
      },
      {
        h: 'Safety stock by service level',
        p: [
          'Same shop with the second method: daily sales vary by 9 units, delivery by 1 day. Service level is the chance of not running out before the delivery.',
        ],
        table: {
          head: ['Service level', 'Safety stock', 'Reorder at'],
          rows: [
            ['90%', '60', '340'],
            ['95%', '77', '357'],
            ['97.5%', '92', '372'],
            ['99%', '109', '389'],
            ['99.9%', '144', '424'],
          ],
        },
      },
    ],
  },
  'saas-mrr-calculator': {
    title: 'SaaS MRR Calculator: ARR, NRR & Quick Ratio',
    steps: [
      'Set the currency and enter "MRR at the start of the month" with the number of customers.',
      'Add New MRR and Expansion MRR, then what you lost through downgrades and cancellations.',
      'Read Net new MRR and "Net revenue retention", which leaves new customers out.',
      'Copy the "MRR movement" table into your monthly report.',
    ],
    faq: [
      { q: 'How do I count annual plans?', a: 'Divide the yearly price by 12 and count that amount every month. Leave out setup fees and other one-time payments.' },
      { q: 'Do free trials and discounts count in MRR?', a: 'A trial counts as zero until the first payment. For a discounted plan, use the price the customer really pays each month, not the list price.' },
    ],
    more: [
      {
        h: 'Which MRR type is it?',
        p: [
          'Start with ₹5,00,000. With the movements below the month closes at ₹5,40,000, an ARR of ₹64,80,000. Quick ratio: (42,000 + 18,000) ÷ (6,000 + 14,000) = 3.',
        ],
        table: {
          head: ['Movement', 'Example', 'Amount'],
          rows: [
            ['New', 'A school signs its first plan', '+ ₹42,000'],
            ['Expansion', 'A client adds 10 seats', '+ ₹18,000'],
            ['Contraction', 'A shop moves to a smaller plan', '− ₹6,000'],
            ['Churn', 'A customer cancels', '− ₹14,000'],
          ],
        },
      },
      {
        h: 'Retention below 100%',
        p: [
          'In this month the old customers brought ₹4,98,000 of the ₹5,00,000 they paid before, a net revenue retention of 99.6%. Growth came only from new sales. A year at that rate would leave 95.3% of today’s revenue without any new customer.',
        ],
      },
    ],
  },
  'working-capital': {
    steps: [
      'Enter cash, receivables, stock and other current assets.',
      'Add payables, short-term loans and other bills due within a year.',
      'Fill in yearly credit sales and cost of goods sold for the cash conversion cycle.',
      'Look at the Quick ratio beside the Current ratio. A wide gap means you depend on selling stock.',
    ],
    faq: [
      { q: 'Can negative working capital be fine?', a: 'Yes, for firms such as supermarkets that are paid at once and pay suppliers later. For most small firms it is a warning sign.' },
      { q: 'Where do I enter a cash credit or overdraft?', a: 'Under "Short-term loans", with the amount used today. The unused limit is not an asset, so do not add it to cash.' },
    ],
    more: [
      {
        h: 'Cash conversion cycle example',
        p: [
          'Stock of ₹7,00,000 against yearly costs of ₹50,00,000 waits 51 days. Customers owe ₹9,00,000 on sales of ₹75,00,000, which is 44 days. You pay suppliers after 44 days. The cycle is 51 + 44 − 44 = 51 days, the time your own money is out.',
        ],
      },
      {
        h: 'How to free cash from working capital',
        p: [
          'What a change of 10 days brings in the same business. Pick the first one that does not hurt a relationship: a reminder on the due date costs nothing.',
        ],
        table: {
          head: ['Change', 'Cash freed'],
          rows: [
            ['Customers pay 10 days sooner', 'about ₹2,05,500'],
            ['Stock is sold 10 days faster', 'about ₹1,37,000'],
            ['Suppliers wait 10 days longer', 'about ₹1,37,000'],
          ],
        },
      },
    ],
  },
  'decision-matrix': {
    faq: [
      { q: 'How do I score a price?', a: 'A higher score always means better, so give the cheapest option a high score and the most expensive one a low score.' },
      { q: 'How many criteria should I use?', a: 'Four to seven is a workable range. With more, two criteria often measure the same thing, for example price and running cost, and that point then counts twice.' },
    ],
    more: [
      {
        h: 'Weighted decision matrix example',
        p: [
          'Multiply each score by its weight and add up the column. The top result is 74.7% of the 150 points that were possible.',
        ],
        table: {
          head: ['Criterion (weight)', 'Vendor A', 'Vendor B', 'Vendor C'],
          rows: [
            ['Price (5)', '8 → 40', '6 → 30', '9 → 45'],
            ['Quality (4)', '6 → 24', '9 → 36', '5 → 20'],
            ['Support (3)', '7 → 21', '8 → 24', '5 → 15'],
            ['Ease of use (3)', '9 → 27', '7 → 21', '6 → 18'],
            ['Total', '112', '111', '98'],
          ],
        },
      },
      {
        h: 'What a one point lead means',
        p: [
          'Vendor A is ahead by a single point, so the choice is open. Raise the weight of quality from 4 to 5 and B wins by 120 to 118. The cheapest vendor comes last, because price is only a third of the weight. Close results like this are a reason to test both options, not to trust the winner.',
        ],
      },
    ],
  },
  'eisenhower-matrix': {
    faq: [
      { q: 'What is the difference between urgent and important?', a: 'Urgent tasks need attention now. Important tasks help your long-term goals. Good planning gives most time to what is important but not yet urgent.' },
      { q: 'What if I have nobody to delegate to?', a: 'Look for a tool, a standing order or a fixed slot instead. Answering all routine messages at 5 PM treats them as one task and keeps the morning free.' },
    ],
    more: [
      {
        h: 'Eisenhower matrix examples',
        p: [
          'The same rule works for a student and for a shop owner. These are typical tasks for each box.',
        ],
        table: {
          head: ['Box', 'Student', 'Shop owner'],
          rows: [
            ['Do first', 'Form closing tonight', 'Card machine is down'],
            ['Schedule', 'Revision for an exam in March', 'GST papers, new supplier'],
            ['Delegate', 'Collecting group signatures', 'Packing routine orders'],
            ['Drop', 'Sorting old notes by colour', 'Sales calls from strangers'],
          ],
        },
      },
      {
        h: 'Mistakes that spoil the matrix',
        p: [
          'A ringing phone feels urgent, but it only is if waiting an hour costs something. Give tasks in Schedule a date in your calendar, or they come back as emergencies. When "Do first" holds more than you can finish today, one of the deadlines is a wish and can move.',
        ],
      },
    ],
  },
  'estimate-vs-actual': {
    steps: [
      'Choose Money or Hours, then say if the lines are Costs or Income.',
      'Press "Add line" and enter Item, Estimate and Actual for each.',
      'Move "Alert above" to the percentage you can accept before a line turns to "Off plan".',
      'Open the report table for the difference per line and save it as CSV.',
    ],
    faq: [
      { q: 'Why is a positive difference sometimes good?', a: 'For costs, spending more than planned is bad. For income, earning more than planned is good. Choose what your lines are and the status follows.' },
      { q: 'How is the variance percentage worked out?', a: 'Actual minus estimate, divided by the estimate. A plan of ₹30,000 that ends at ₹30,500 is 1.7% over. A line without an estimate has no percentage and shows as New.' },
    ],
    more: [
      {
        h: 'Budget vs actual example',
        p: [
          'A website project with the alert at 10%. In total it cost ₹2,68,500 against a plan of ₹2,45,000, which is 9.6% over.',
        ],
        table: {
          head: ['Item', 'Estimate', 'Actual', 'Difference', 'Status'],
          rows: [
            ['Design', '₹40,000', '₹46,000', '+15.0%', 'Off plan'],
            ['Development', '₹1,50,000', '₹1,71,000', '+14.0%', 'Off plan'],
            ['Content', '₹25,000', '₹21,000', '−16.0%', 'On track'],
            ['Testing', '₹30,000', '₹30,500', '+1.7%', 'Watch'],
          ],
        },
      },
      {
        h: 'Why the total hides problems',
        p: [
          'The total stays under the 10% alert, yet two of four lines are off plan. The saving on content covered part of the overrun. Development also matters more than design: 14% over on the biggest line costs ₹21,000, while 15% on design costs ₹6,000.',
        ],
      },
    ],
  },
  'gantt-chart-maker': {
    faq: [
      { q: 'How do I add a milestone?', a: 'Give a task the same start and end date. It is drawn as a diamond instead of a bar.' },
      { q: 'Can it draw links between tasks?', a: 'No, there are no dependency arrows. Set the start of the later task to the day after the earlier one ends, and use the same Phase for tasks that belong together.' },
    ],
    more: [
      {
        h: 'Gantt chart example: opening a shop',
        p: [
          'Type tasks like these into the editor. Two bars that overlap run in parallel, and the longest chain of tasks that wait for each other sets the opening day.',
        ],
        table: {
          head: ['Task', 'Phase', 'Start', 'End'],
          rows: [
            ['Sign rent agreement', 'Place', '1 Feb', '1 Feb'],
            ['Paint and wiring', 'Place', '2 Feb', '14 Feb'],
            ['Shelves', 'Place', '15 Feb', '19 Feb'],
            ['Licences', 'Papers', '2 Feb', '26 Feb'],
            ['First stock order', 'Goods', '8 Feb', '22 Feb'],
            ['Opening day', 'Launch', '1 Mar', '1 Mar'],
          ],
        },
      },
      {
        h: 'Reading the plan',
        p: [
          'Shelves cannot go up before the paint dries, so a week lost on wiring moves them too. Licences take the longest but run beside the other work. Update "Done %" once a week: a bar that is half over and only a tenth filled is the first warning.',
        ],
      },
    ],
  },
  'kanban-board': {
    faq: [
      { q: 'Can my team see the board?', a: 'No. It is stored only in your browser. Send a backup file to someone else and they can restore it on their own device.' },
      { q: 'What happens if I clear my browser data?', a: 'The board is deleted with it. Press Backup from time to time to save kanban-board.json, and use Restore to load it again.' },
    ],
    more: [
      {
        h: 'Kanban board columns for common jobs',
        p: [
          'The board opens with To do, Doing and Done. Rename them, or press "Add column", so that each column is a real stage of your work.',
        ],
        table: {
          head: ['Work', 'Columns'],
          rows: [
            ['Online orders', 'New, Packing, Shipped, Paid'],
            ['Exam study', 'Topics, Reading, Practised, Revised'],
            ['Freelance jobs', 'Enquiry, Quoted, Working, Sent, Paid'],
            ['Wedding planning', 'Ideas, Booked, Advance paid, Done'],
            ['Bug fixing', 'Reported, Confirmed, Fixing, Testing, Released'],
          ],
        },
      },
      {
        h: 'A limit for the middle columns',
        p: [
          'Unfinished cards are the reason things take long. Agree on a small limit for Doing, such as three cards for one person, and finish one before you pull the next. The board shows the number of cards per column but does not stop you, so the limit is yours to keep.',
        ],
      },
    ],
  },
  'okr-planner': {
    faq: [
      { q: 'What score should an OKR reach?', a: 'Many teams set ambitious goals and treat 70% as a success. If you always reach 100%, the goals may be too easy.' },
      { q: 'What is the difference between an OKR and a KPI?', a: 'A KPI is a number you watch all the time, such as monthly sales. A key result is a change you want by a set date, and it is dropped or renewed when the period ends.' },
    ],
    more: [
      {
        h: 'OKR examples with progress',
        p: [
          'Progress = (now − start) ÷ (goal − start). The formula also works when the number has to fall.',
        ],
        table: {
          head: ['Key result', 'Start', 'Now', 'Goal', 'Done'],
          rows: [
            ['First reply time in hours', '12', '5', '2', '70%'],
            ['Customers who reorder, %', '20', '26', '35', '40%'],
            ['Google reviews', '40', '85', '100', '75%'],
            ['Returned parcels, %', '9', '8', '4', '20%'],
          ],
        },
      },
      {
        h: 'Turn a task into a key result',
        p: [
          '"Launch the new website" is a task: it is done or not, and it can be done without any effect. Ask what should change because of it. "Orders from the website go from 30 to 80 a month" gives you a start, a goal and something to check every week.',
        ],
      },
    ],
  },
  'org-chart-maker': {
    faq: [
      { q: 'How do I move someone under another manager?', a: 'Move the line below the new manager and indent it by two spaces, or press Tab in that line.' },
      { q: 'Can one person report to two managers?', a: 'Not in this chart, since every line has exactly one line above it. Put the person under the main manager and add the second one to the title, such as "Designer, also for Marketing".' },
    ],
    more: [
      {
        h: 'Org chart text format',
        p: [
          'The spaces at the start of a line decide who reports to whom. Two spaces, or one press of Tab, move a person one level down.',
        ],
        table: {
          head: ['Line you type', 'Place in the chart'],
          rows: [
            ['Asha Rao | Director', 'Top box'],
            ['2 spaces, then Vikram Shah | Sales head', 'Under Asha'],
            ['4 spaces, then Neha Iyer | Sales executive', 'Under Vikram'],
            ['2 spaces, then Imran Ali | Accounts', 'Under Asha, beside Vikram'],
          ],
        },
      },
      {
        h: 'Names, titles and open positions',
        p: [
          'Everything before the first | is the name and the rest is the job title. For a post that is not filled, write "Vacant | Store manager" so the gap is visible. Two lines without indent give two separate trees, which is useful for sister companies. The limit is 600 lines.',
        ],
      },
    ],
  },
  'swot-maker': {
    faq: [
      { q: 'What belongs in which box?', a: 'Strengths and weaknesses are inside your control, such as skills or costs. Opportunities and threats come from outside, such as the market, rivals or laws.' },
      { q: 'How many points should each box have?', a: 'Three to five. If you have ten, sort them by how much money or time they would cost you and keep the top ones.' },
    ],
    more: [
      {
        h: 'SWOT analysis example: a tiffin service',
        p: [
          'Short points with a fact in them are more useful than words such as "good quality".',
        ],
        table: {
          head: ['Box', 'Points'],
          rows: [
            ['Strengths', '120 regular customers; food cost under 40% of price'],
            ['Weaknesses', 'One cook, no substitute; no online payment'],
            ['Opportunities', 'New hostel opens in June; offices ask for monthly plans'],
            ['Threats', 'Two apps deliver in the area; vegetable prices jump in the rains'],
          ],
        },
      },
      {
        h: 'From SWOT to a plan',
        p: [
          'Read the boxes in pairs. A strength plus an opportunity gives an offer: a monthly office plan for customers like the 120 you have. A weakness plus a threat gives a repair job: train a second cook before the apps win the first day you are ill. Write down one action for each pair.',
        ],
      },
    ],
  },
  'decimal-to-fraction': {
    steps: [
      'Type the decimal, for example 2.375, or 0.(6) for a repeating one.',
      'Leave "Kind of fraction" on "Exact fraction", or choose the nearest 1/8 to 1/64 for a tape measure.',
      'For long decimals such as 3.14159, pick "Closest with denominator up to" 10, 100 or 1,000.',
      'Read the Steps panel to see how the result was reduced.',
    ],
    more: [
      {
        h: 'Decimal inches to the nearest 1/16',
        p: [
          'For cutting wood, cloth or metal with a tape marked in sixteenths.',
        ],
        table: {
          head: ['Decimal', 'Nearest 1/16', 'Off by'],
          rows: [
            ['0.2', '3/16', '0.0125'],
            ['0.3', '5/16', '0.0125'],
            ['0.35', '3/8', '0.0250'],
            ['0.45', '7/16', '0.0125'],
            ['0.6', '5/8', '0.0250'],
            ['0.7', '11/16', '0.0125'],
            ['0.85', '7/8', '0.0250'],
            ['0.95', '15/16', '0.0125'],
          ],
        },
      },
      {
        h: 'Simple fractions for famous decimals',
        p: [
          'What "Closest with denominator up to" gives. This is where 22/7 for π comes from.',
        ],
        table: {
          head: ['Decimal', 'Up to 10', 'Up to 100', 'Up to 1,000'],
          rows: [
            ['3.14159265 (π)', '22/7', '311/99', '355/113'],
            ['1.41421356 (√2)', '7/5', '140/99', '1393/985'],
            ['0.61803399 (golden ratio)', '5/8', '55/89', '610/987'],
          ],
        },
      },
    ],
  },
  'fraction-to-decimal': {
    steps: [
      'Enter a fraction such as 5/6, 7/2 or 1 3/4 in the Fraction box.',
      'Choose a number of decimals under Rounding, or keep all digits with the repeating part in brackets.',
      'Follow the Long division panel line by line to check homework.',
      'Type a decimal in the other box to go back to the fraction.',
    ],
    more: [
      {
        h: 'Repeating decimals and their length',
        p: [
          'The repeating block is never longer than the bottom number minus 1, because long division has only that many different remainders. 7 and 17 reach this limit, 13 does not.',
        ],
        table: {
          head: ['Fraction', 'Decimal', 'Digits that repeat'],
          rows: [
            ['1/3', '0.(3)', '1'],
            ['1/6', '0.1(6)', '1'],
            ['1/7', '0.(142857)', '6'],
            ['1/11', '0.(09)', '2'],
            ['1/12', '0.08(3)', '1'],
            ['1/13', '0.(076923)', '6'],
            ['1/17', '0.(0588235294117647)', '16'],
            ['1/37', '0.(027)', '3'],
            ['1/81', '0.(012345679)', '9'],
          ],
        },
      },
      {
        h: 'Quick ways without a calculator',
        p: [
          'Make the bottom a power of ten where you can: 7/20 = 35/100 = 0.35, and 3/8 = 375/1000 = 0.375. For ninths, write the top number for ever: 4/9 = 0.444. For sevenths, remember 142857. All six fractions from 1/7 to 6/7 use the same digits in the same order and only start at a different place: 3/7 = 0.(428571).',
        ],
      },
    ],
  },
  'height-converter-feet-inches': {
    title: 'Height Converter: Feet and Inches to CM, CM to Feet',
    steps: [
      'Enter Feet and Inches, or type the height under Centimetres. The other side fills itself.',
      'Add half inches as 7.5 or 7 1/2.',
      'Use "Nearest half inch" when a form has no space for decimals, then press "Copy result".',
    ],
    more: [
      {
        h: 'Height in cm to feet and inches',
        table: {
          head: ['Centimetres', 'Feet and inches', 'Metres'],
          rows: [
            ['145 cm', '4 ft 9.1 in', '1.45'],
            ['150 cm', '4 ft 11.1 in', '1.50'],
            ['155 cm', '5 ft 1 in', '1.55'],
            ['160 cm', '5 ft 3 in', '1.60'],
            ['165 cm', '5 ft 5 in', '1.65'],
            ['168 cm', '5 ft 6.1 in', '1.68'],
            ['170 cm', '5 ft 6.9 in', '1.70'],
            ['172 cm', '5 ft 7.7 in', '1.72'],
            ['175 cm', '5 ft 8.9 in', '1.75'],
            ['178 cm', '5 ft 10.1 in', '1.78'],
            ['180 cm', '5 ft 10.9 in', '1.80'],
            ['183 cm', '6 ft 0 in', '1.83'],
            ['185 cm', '6 ft 0.8 in', '1.85'],
            ['190 cm', '6 ft 2.8 in', '1.90'],
          ],
        },
      },
      {
        h: 'How to measure your height at home',
        p: [
          'Stand without shoes against a wall, heels together and eyes level. Hold a hardback book flat on your head and against the wall, mark its lower edge and measure from the floor. Do it in the morning, since most people lose about 1 cm during the day.',
        ],
      },
    ],
  },
  'ring-size-converter': {
    title: 'Ring Size Converter: Indian, US, UK, EU Chart',
    steps: [
      'Under "What do you know?", pick a size system, the inside diameter or the finger circumference.',
      'Choose the size, or type the millimetres you measured.',
      'Read all systems at once and press "Copy sizes" to send them to the jeweller.',
    ],
    more: [
      {
        h: 'Indian ring size chart in mm',
        p: [
          'Worked out with the formula of this page: Indian size = inside circumference in mm minus 40, rounded.',
        ],
        table: {
          head: ['Indian size', 'US size', 'Diameter', 'Circumference'],
          rows: [
            ['7', '4', '14.9 mm', '46.8 mm'],
            ['9', '5', '15.7 mm', '49.3 mm'],
            ['11', '5.5', '16.1 mm', '50.6 mm'],
            ['12', '6', '16.5 mm', '51.9 mm'],
            ['13', '6.5', '16.9 mm', '53.1 mm'],
            ['14', '7', '17.3 mm', '54.4 mm'],
            ['16', '7.5', '17.7 mm', '55.7 mm'],
            ['17', '8', '18.1 mm', '57.0 mm'],
            ['20', '9', '18.9 mm', '59.5 mm'],
            ['22', '10', '19.8 mm', '62.1 mm'],
          ],
        },
      },
      {
        h: 'One millimetre matters',
        p: [
          'A step of one Indian size is 1 mm around the finger, but only 0.32 mm across the ring. Reading the ruler half a millimetre wrong on the diameter therefore shifts the answer by one or two sizes. Measure three times, and compare the ring size with that of a ring that fits.',
        ],
      },
    ],
  },
  'acre-to-hectare': {
    steps: [
      'Type the land area in the Acres box, or start from hectares on the right.',
      'Set Rounding to 4 decimals when the figure goes on a land form.',
      'Check the square metres and square feet below the result against your papers.',
    ],
    more: [
      {
        h: 'Acres to hectares table',
        p: [
          'Exact factor 0.40468564224, rounded to three decimals. That is one tenth of an are, or 10 sq m.',
        ],
        table: {
          head: ['Acres', 'Hectares', 'Square metres'],
          rows: [
            ['1', '0.405', '4,047'],
            ['2', '0.809', '8,094'],
            ['3', '1.214', '12,141'],
            ['5', '2.023', '20,234'],
            ['7.5', '3.035', '30,351'],
            ['10', '4.047', '40,469'],
            ['15', '6.070', '60,703'],
            ['25', '10.117', '101,171'],
            ['50', '20.234', '202,343'],
            ['100', '40.469', '404,686'],
          ],
        },
      },
      {
        h: 'Farm size classes in acres',
        p: [
          'The Agriculture Census of India sorts holdings by hectares.',
        ],
        table: {
          head: ['Class', 'Hectares', 'Acres'],
          rows: [
            ['Marginal', 'below 1', 'below 2.47'],
            ['Small', '1 to 2', '2.47 to 4.94'],
            ['Semi-medium', '2 to 4', '4.94 to 9.88'],
            ['Medium', '4 to 10', '9.88 to 24.71'],
            ['Large', '10 and above', '24.71 and above'],
          ],
        },
      },
    ],
  },
  'atm-to-bar': {
    steps: [
      'Enter the pressure in the Atmospheres box. Decimals such as 0.25 are fine.',
      'Read kPa, psi and mmHg under the bar value for the unit your formula needs.',
      'Type into the Bar box instead to turn a gauge or lab reading into atmospheres.',
    ],
    more: [
      {
        h: '1 atm in other pressure units',
        p: [
          'Standard air pressure at sea level, as it appears in different fields.',
        ],
        table: {
          head: ['Unit', '1 atm equals', 'Where you meet it'],
          rows: [
            ['bar', '1.01325', 'Diving, industry'],
            ['kPa', '101.325', 'School physics'],
            ['hPa or mbar', '1,013.25', 'Weather maps'],
            ['psi', '14.696', 'Tyres, US manuals'],
            ['mmHg or torr', '760', 'Blood pressure, vacuum'],
            ['kgf/cm²', '1.0332', 'Older Indian gauges'],
            ['metres of water', '10.33', 'Pumps, tanks'],
          ],
        },
      },
      {
        h: 'Why it matters in PV = nRT',
        p: [
          'One mole of gas at 0 °C fills 22.41 L at 1 atm and 22.71 L at 1 bar. The value of R must match the unit: 0.08206 with atm and 0.08314 with bar. Mixing the two gives an answer 1.3% off, small enough to look right.',
        ],
      },
    ],
  },
  'bar-to-psi': {
    steps: [
      'Type the label pressure in the Bar box.',
      'Set Rounding to "Whole number" for a tyre pump, which has no decimals anyway.',
      'Use the kgf/cm² figure if the gauge at the petrol pump shows "kg".',
    ],
    more: [
      {
        h: 'Bar to PSI chart',
        table: {
          head: ['Bar', 'PSI', 'Typical use'],
          rows: [
            ['1', '14.5', 'Low-pressure boiler'],
            ['1.5', '21.8', 'Cold heating system'],
            ['2', '29.0', 'Small car tyre'],
            ['2.4', '34.8', 'Car tyre with full load'],
            ['3', '43.5', 'Tap water, city bike tyre'],
            ['4', '58.0', 'Trekking bike tyre'],
            ['6', '87.0', 'Air tools'],
            ['7', '101.5', 'Road bike tyre'],
            ['8', '116.0', 'Truck tyre'],
            ['9', '130.5', 'Espresso pump'],
            ['10', '145.0', 'Large workshop compressor'],
            ['150', '2,175.6', 'Home pressure washer'],
          ],
        },
      },
      {
        h: 'Set the pump to the nearest mark',
        p: [
          'Rounding to a whole psi changes the pressure by at most 0.034 bar, which no tyre notices. The comma is the real risk: 2,2 on a German label means 2.2 bar, and reading it as 22 psi leaves the tyre almost a third too soft.',
        ],
      },
    ],
  },
  'btu-to-kwh': {
    steps: [
      'Enter BTU from the heater or AC label. For an hourly rating the result is the power in kW.',
      'Look at "Tons of cooling" if the number is BTU per hour, and at Therms for a gas bill.',
      'Type kWh in the second box to go from an electricity bill to BTU.',
    ],
    more: [
      {
        h: 'AC tonnage, BTU and electricity use',
        p: [
          'Units used in 8 hours at full load, for an AC that moves 3.5 kWh of heat per kWh of electricity, and the cost at ₹8 per unit.',
        ],
        table: {
          head: ['AC size', 'BTU per hour', 'Cooling', '8 hours', 'Cost'],
          rows: [
            ['0.8 ton', '9,600', '2.81 kW', '6.4 units', '₹51'],
            ['1 ton', '12,000', '3.52 kW', '8.0 units', '₹64'],
            ['1.5 ton', '18,000', '5.28 kW', '12.1 units', '₹96'],
            ['2 ton', '24,000', '7.03 kW', '16.1 units', '₹129'],
            ['2.5 ton', '30,000', '8.79 kW', '20.1 units', '₹161'],
          ],
        },
      },
      {
        h: 'Full load is the upper limit',
        p: [
          'An inverter AC slows down once the room is cool, so a real night costs less than the table shows. A room that is too large for the unit does the opposite: the compressor never rests. The star label prints a yearly unit figure, which is the fairer number for comparing two models.',
        ],
      },
    ],
  },
  'calories-to-joules': {
    title: 'Calories to Joules Converter (kcal to kJ)',
    steps: [
      'Pick the "Calorie type" first: "Food Calorie, kcal" for a packet, "Small calorie, cal" for chemistry.',
      'Enter the number of calories.',
      'Take the kilojoule figure for a food label, or watt hours to compare with electricity.',
    ],
    more: [
      {
        h: 'Calories per gram in kcal and kJ',
        p: [
          'Food labels are not measured in a flame. They are added up from these rounded factors, once in kcal and once in kJ, so the two figures on a packet can differ slightly from an exact conversion.',
        ],
        table: {
          head: ['1 gram of', 'kcal', 'kJ'],
          rows: [
            ['Fat', '9', '37'],
            ['Alcohol', '7', '29'],
            ['Protein', '4', '17'],
            ['Carbohydrate', '4', '17'],
            ['Fibre', '2', '8'],
          ],
        },
      },
      {
        h: 'Check a snack packet yourself',
        p: [
          'A 30 g pack of chips lists 10 g fat, 15 g carbohydrate and 2 g protein. That gives 10 × 9 + 15 × 4 + 2 × 4 = 158 kcal, or 661 kJ. If the front of the packet shows a much smaller number, it is probably for a serving of 15 g and not for the whole pack.',
        ],
      },
    ],
  },
  'celsius-to-fahrenheit': {
    title: 'Celsius to Fahrenheit Converter: °C to °F Chart',
    steps: [
      'Type the temperature in °C. For frost, put a minus sign in front.',
      'Read °F and the three calculation steps shown with your own number.',
      'Type into the Fahrenheit box to go back, for example from a US recipe.',
    ],
    more: [
      {
        h: 'Body temperature in °C and °F',
        p: [
          'For reading a thermometer that is set to the other scale. One Celsius degree is nearly two Fahrenheit degrees, so a rise from 38 to 39 shows as almost two on the other scale.',
        ],
        table: {
          head: ['°C', '°F'],
          rows: [
            ['36.0', '96.8'],
            ['36.5', '97.7'],
            ['37.0', '98.6'],
            ['37.5', '99.5'],
            ['38.0', '100.4'],
            ['38.5', '101.3'],
            ['39.0', '102.2'],
            ['39.5', '103.1'],
            ['40.0', '104.0'],
            ['41.0', '105.8'],
          ],
        },
      },
      {
        h: 'Weather in India in °F',
        p: [
          'Fahrenheit puts most weather between 0 and 100. Every 5 °C adds 9 °F, which lets you extend the list in your head.',
        ],
        table: {
          head: ['Place and day', '°C', '°F'],
          rows: [
            ['Frost in Kashmir', '-5', '23'],
            ['Cool Delhi morning in January', '7', '44.6'],
            ['Bengaluru evening', '22', '71.6'],
            ['Humid Mumbai afternoon', '33', '91.4'],
            ['Hot day in Nagpur', '45', '113'],
          ],
        },
      },
    ],
  },
  'celsius-to-kelvin': {
    steps: [
      'Enter °C with its sign, for example -196 for liquid nitrogen.',
      'Copy the kelvin value into your formula with all its decimals and round only the final answer.',
      'Type a kelvin figure on the right to get Celsius back.',
    ],
    more: [
      {
        h: 'Celsius and kelvin reference points',
        table: {
          head: ['Point', '°C', 'K'],
          rows: [
            ['Absolute zero', '-273.15', '0'],
            ['Nitrogen boils', '-195.8', '77.35'],
            ['Dry ice turns to gas', '-78.5', '194.65'],
            ['Water freezes', '0', '273.15'],
            ['Room in textbooks', '25', '298.15'],
            ['Human body', '37', '310.15'],
            ['Water boils at 1 atm', '100', '373.15'],
            ['Iron melts', '1,538', '1,811.15'],
            ['Surface of the Sun', '5,499', 'about 5,772'],
          ],
        },
      },
      {
        h: 'Twice the Celsius is not twice as hot',
        p: [
          'Going from 27 °C to 54 °C doubles the number, but the absolute temperature only rises from 300.15 K to 327.15 K, or 9%. A sealed cylinder therefore gains 9% in pressure, not 100%. This is the classic trap in gas law questions.',
        ],
      },
    ],
  },
  'cm-to-feet': {
    steps: [
      'Enter centimetres in the first box.',
      'Choose which form you need: decimal feet for calculating an area, feet and inches for telling a carpenter.',
      'Take "Total inches" for furniture sites that list everything in inches.',
    ],
    more: [
      {
        h: 'CM to feet and inches for furniture',
        table: {
          head: ['Centimetres', 'Decimal feet', 'Feet and inches', 'Example'],
          rows: [
            ['45', '1.48', '1 ft 5.7 in', 'Chair seat height'],
            ['60', '1.97', '1 ft 11.6 in', 'Wardrobe depth'],
            ['75', '2.46', '2 ft 5.5 in', 'Dining table height'],
            ['90', '2.95', '2 ft 11.4 in', 'Kitchen counter'],
            ['120', '3.94', '3 ft 11.2 in', 'Study desk width'],
            ['150', '4.92', '4 ft 11.1 in', 'Double bed width'],
            ['180', '5.91', '5 ft 10.9 in', 'Three-seat sofa'],
            ['200', '6.56', '6 ft 6.7 in', 'Long mattress'],
            ['210', '6.89', '6 ft 10.7 in', 'Door height'],
            ['300', '9.84', '9 ft 10.1 in', 'Room wall'],
          ],
        },
      },
      {
        h: 'Decimal feet and inches side by side',
        p: [
          '0.1 ft is 1.2 inches, so 6.9 ft is 6 ft 10.8 in and not 6 ft 9 in. If a shop tells you a length "in feet with a point", ask which of the two it means before you order a made-to-measure item.',
        ],
      },
    ],
  },
  'cups-to-ml': {
    steps: [
      'Select "Cup size". Indian and Australian cup sets hold 250 ml, American ones 236.6 ml.',
      'Enter the cups. Fractions such as 1/3 or 1 1/2 work.',
      'Use the spoon figures when the amount is below a quarter cup.',
    ],
    more: [
      {
        h: 'Cup measurements in ml',
        table: {
          head: ['Cups', 'US cup', 'Metric cup (India)', 'Japanese cup'],
          rows: [
            ['1/8', '30 ml', '31 ml', '25 ml'],
            ['1/4', '59 ml', '63 ml', '50 ml'],
            ['1/3', '79 ml', '83 ml', '67 ml'],
            ['1/2', '118 ml', '125 ml', '100 ml'],
            ['2/3', '158 ml', '167 ml', '133 ml'],
            ['3/4', '177 ml', '188 ml', '150 ml'],
            ['1', '237 ml', '250 ml', '200 ml'],
            ['1 1/2', '355 ml', '375 ml', '300 ml'],
            ['2', '473 ml', '500 ml', '400 ml'],
            ['4', '946 ml', '1,000 ml', '800 ml'],
          ],
        },
      },
      {
        h: 'When the wrong cup spoils a recipe',
        p: [
          'A metric cup holds 5.7% more than a US cup. If you measure everything with the same set, the proportions stay right and only the cake grows a little. Trouble starts when cups are mixed with fixed items such as eggs, a sachet of yeast or a 400 g tin.',
        ],
      },
    ],
  },
  'days-to-weeks': {
    steps: [
      'Type the number of days.',
      'Read "Weeks and days" for speaking and the decimal for planning tools.',
      'Check "Working days", which counts five per week and does not know about holidays.',
    ],
    more: [
      {
        h: 'Days to weeks and working days',
        p: [
          'Many Indian offices and shops work six days, so both weeks are listed. Before public holidays.',
        ],
        table: {
          head: ['Days', 'Weeks and days', '5-day week', '6-day week'],
          rows: [
            ['15', '2 wk 1 d', '11', '13'],
            ['21', '3 wk', '15', '18'],
            ['30', '4 wk 2 d', '21', '26'],
            ['45', '6 wk 3 d', '32', '39'],
            ['60', '8 wk 4 d', '43', '51'],
            ['75', '10 wk 5 d', '54', '64'],
            ['90', '12 wk 6 d', '64', '77'],
            ['100', '14 wk 2 d', '71', '86'],
            ['120', '17 wk 1 d', '86', '103'],
            ['180', '25 wk 5 d', '129', '154'],
            ['365', '52 wk 1 d', '261', '313'],
          ],
        },
      },
      {
        h: 'Does the first day count?',
        p: [
          'A 30 day notice given on 1 June ends on 30 June if the day of the letter counts, and on 1 July if it does not. Contracts differ. Hotel nights work the other way: arriving on the 1st and leaving on the 15th is 14 nights, exactly two weeks.',
        ],
      },
    ],
  },
  'degrees-to-radians': {
    steps: [
      'Enter the angle in degrees. Negative angles and values above 360 are allowed.',
      'Take the π form for exam answers and the decimal for code.',
      'Look at sin / cos to check the quadrant.',
    ],
    more: [
      {
        h: 'Degrees to radians table with sine and cosine',
        p: [
          'The standard angles of the unit circle.',
        ],
        table: {
          head: ['Degrees', 'Radians', 'Decimal', 'sin', 'cos'],
          rows: [
            ['0°', '0', '0.0000', '0', '1'],
            ['30°', 'π/6', '0.5236', '1/2', '√3/2'],
            ['45°', 'π/4', '0.7854', '1/√2', '1/√2'],
            ['60°', 'π/3', '1.0472', '√3/2', '1/2'],
            ['90°', 'π/2', '1.5708', '1', '0'],
            ['120°', '2π/3', '2.0944', '√3/2', '-1/2'],
            ['135°', '3π/4', '2.3562', '1/√2', '-1/√2'],
            ['180°', 'π', '3.1416', '0', '-1'],
            ['270°', '3π/2', '4.7124', '-1', '0'],
            ['360°', '2π', '6.2832', '0', '1'],
          ],
        },
      },
      {
        h: 'Where radians save work',
        p: [
          'Arc length is radius times angle, but only in radians. A 60° curve on a road with a radius of 50 m is 50 × π/3 = 52.36 m long. With 60 in the formula you would get 3,000 m. Angular speed and the small angle rule sin x ≈ x need radians too.',
        ],
      },
    ],
  },
  'fahrenheit-to-celsius': {
    title: 'Fahrenheit to Celsius Converter & Oven Chart',
    steps: [
      'Enter °F from the recipe, forecast or thermometer.',
      'Set Rounding to "Whole number" for an oven, or 1 decimal for body temperature.',
      'Compare with the common values table, which includes baking heat from 325 to 450 °F.',
    ],
    more: [
      {
        h: 'Oven temperature conversion chart',
        p: [
          'For recipes from the US and older British books. The dial column is the setting most cookbooks print.',
        ],
        table: {
          head: ['°F', 'Exact °C', 'Oven dial', 'Gas mark'],
          rows: [
            ['275', '135.0', '140 °C', '1'],
            ['300', '148.9', '150 °C', '2'],
            ['325', '162.8', '160 °C', '3'],
            ['350', '176.7', '180 °C', '4'],
            ['375', '190.6', '190 °C', '5'],
            ['400', '204.4', '200 °C', '6'],
            ['425', '218.3', '220 °C', '7'],
            ['450', '232.2', '230 °C', '8'],
            ['475', '246.1', '240 °C', '9'],
          ],
        },
      },
      {
        h: 'Baking in an OTG or microwave oven',
        p: [
          'Small ovens often run 10 to 20 degrees off the dial, more than any rounding in this chart. An oven thermometer on the middle rack shows the real heat. If your cakes brown outside and stay wet inside, lower the dial by 10 °C and bake a few minutes longer.',
        ],
      },
    ],
  },
  'feet-to-cm': {
    title: 'Feet to CM Converter: Feet and Inches to CM',
    steps: [
      'Type decimal feet, or a height such as 5\'6" with the inch mark.',
      'Check "Feet and inches" under the result to be sure your entry was understood.',
      'Round to a whole centimetre for passports, gyms and school forms.',
    ],
    more: [
      {
        h: 'Feet and inches to cm chart for heights',
        table: {
          head: ['Height', 'cm', 'Height', 'cm'],
          rows: [
            ['4 ft 9 in', '144.8', '5 ft 6 in', '167.6'],
            ['4 ft 10 in', '147.3', '5 ft 7 in', '170.2'],
            ['4 ft 11 in', '149.9', '5 ft 8 in', '172.7'],
            ['5 ft 0 in', '152.4', '5 ft 9 in', '175.3'],
            ['5 ft 1 in', '154.9', '5 ft 10 in', '177.8'],
            ['5 ft 2 in', '157.5', '5 ft 11 in', '180.3'],
            ['5 ft 3 in', '160.0', '6 ft 0 in', '182.9'],
            ['5 ft 4 in', '162.6', '6 ft 1 in', '185.4'],
            ['5 ft 5 in', '165.1', '6 ft 2 in', '188.0'],
          ],
        },
      },
      {
        h: 'Adding inches by hand',
        p: [
          'Each inch is 2.54 cm, so four inches are a little over 10 cm. Starting from 5 ft = 152.4 cm you can count up: 5 ft 4 in is 162.6 cm and 5 ft 8 in is 172.7 cm. A foot is slightly longer than a 30 cm ruler.',
        ],
      },
    ],
  },
  'feet-to-meters': {
    steps: [
      'Enter feet as a decimal or in the 12\'6" style.',
      'Read metres for the plan and centimetres for tiles or furniture.',
      'For a floor area, convert length and width one after the other and multiply the metre values.',
    ],
    more: [
      {
        h: 'Room size in feet to metres',
        table: {
          head: ['Room in feet', 'In metres', 'Floor area'],
          rows: [
            ['8 × 10', '2.44 × 3.05', '7.4 sq m'],
            ['10 × 10', '3.05 × 3.05', '9.3 sq m'],
            ['10 × 12', '3.05 × 3.66', '11.1 sq m'],
            ['11 × 12', '3.35 × 3.66', '12.3 sq m'],
            ['12 × 14', '3.66 × 4.27', '15.6 sq m'],
            ['12 × 16', '3.66 × 4.88', '17.8 sq m'],
            ['15 × 20', '4.57 × 6.10', '27.9 sq m'],
            ['20 × 30', '6.10 × 9.14', '55.7 sq m'],
            ['30 × 40', '9.14 × 12.19', '111.5 sq m'],
          ],
        },
      },
      {
        h: 'A common slip with areas',
        p: [
          'A 10 × 12 ft room is 120 sq ft. Multiplying 120 by 0.3048 gives 36.6, which is not the area in square metres. The factor has to be used twice, once for each side: 120 × 0.3048 × 0.3048 = 11.15 sq m.',
        ],
      },
    ],
  },
  'gallons-to-liters': {
    steps: [
      'Choose the "US gallon" or the "UK imperial gallon" in the Gallon list.',
      'Enter the number of gallons. 1/2 or 2.5 is fine.',
      'Use "Weight as water" to check whether a shelf, stand or roof can carry it.',
    ],
    more: [
      {
        h: 'Gallons to litres, US and UK',
        table: {
          head: ['Gallons', 'US gallon', 'UK gallon'],
          rows: [
            ['1', '3.79 L', '4.55 L'],
            ['2', '7.57 L', '9.09 L'],
            ['3', '11.36 L', '13.64 L'],
            ['5', '18.93 L', '22.73 L'],
            ['10', '37.85 L', '45.46 L'],
            ['15', '56.78 L', '68.19 L'],
            ['20', '75.71 L', '90.92 L'],
            ['50', '189.27 L', '227.30 L'],
            ['55', '208.20 L', '250.03 L'],
            ['100', '378.54 L', '454.61 L'],
          ],
        },
      },
      {
        h: 'Water cans, aquariums and pumps',
        p: [
          'The big water can on an office dispenser holds 20 L in India, which is 5.28 US gallons. The American bottle of 5 gallons is a little smaller at 18.93 L. Pump data sheets often use gpm: 10 US gallons per minute is 37.9 L per minute, so a 500 L roof tank fills in about 13 minutes.',
        ],
      },
    ],
  },
  'gb-to-tb': {
    steps: [
      'Set "Counting system" to Decimal for the size on the box, or to Binary for what Windows reports.',
      'Enter gigabytes, for example 512 or 2000.',
      'Compare "Decimal result" and "Binary result" to see how much of the gap is only counting.',
    ],
    more: [
      {
        h: 'Hard drive and SSD size: label and Windows',
        p: [
          'The size of an empty disk. Formatting and system files take a little more.',
        ],
        table: {
          head: ['On the box', 'In TB', 'Windows shows'],
          rows: [
            ['128 GB', '0.128', '119 GB'],
            ['256 GB', '0.256', '238 GB'],
            ['512 GB', '0.512', '477 GB'],
            ['1 TB', '1', '931 GB'],
            ['2 TB', '2', '1.82 TB'],
            ['4 TB', '4', '3.64 TB'],
            ['8 TB', '8', '7.28 TB'],
            ['16 TB', '16', '14.55 TB'],
          ],
        },
      },
      {
        h: 'Planning a backup drive',
        p: [
          'Add up the used space, not the size, of the disks you want to save. A 512 GB laptop with 300 GB in use needs about 300 GB per full copy. Three full copies come to 900 GB, so a 1 TB drive would be full, while 2 TB leaves room for new photos.',
        ],
      },
    ],
  },
  'grams-to-ounces': {
    title: 'Grams to Ounces Converter: g to oz & Troy oz',
    steps: [
      'Enter the weight in grams.',
      'Take the main result for food and parcels, and "Troy ounces" for gold, silver or platinum.',
      'Read "Pounds and ounces" for anything above about 450 g.',
    ],
    more: [
      {
        h: 'Grams to ounces and troy ounces',
        p: [
          'One tola is 11.664 g, which makes it exactly three eighths of a troy ounce.',
        ],
        table: {
          head: ['Grams', 'Ounces (food)', 'Troy ounces (gold)'],
          rows: [
            ['1', '0.035', '0.032'],
            ['8', '0.282', '0.257'],
            ['10', '0.353', '0.322'],
            ['11.664 (1 tola)', '0.411', '0.375'],
            ['20', '0.705', '0.643'],
            ['50', '1.764', '1.608'],
            ['100', '3.527', '3.215'],
            ['250', '8.818', '8.038'],
            ['500', '17.637', '16.075'],
            ['1,000', '35.274', '32.151'],
          ],
        },
      },
      {
        h: 'From the world gold price to 10 grams',
        p: [
          'World prices are quoted per troy ounce and Indian jewellers quote 10 g. Divide by 31.1035 and multiply by 10. If an ounce cost ₹3,11,035, 10 g would be ₹1,00,000. The shop price is higher, since import duty, GST and making charges come on top.',
        ],
      },
    ],
  },
  'hectare-to-acre': {
    steps: [
      'Type hectares, with ares as decimals: 1 ha 25 ares is 1.25.',
      'Read acres in the big result, and square feet below for comparing with plot prices.',
      'Press CSV on the table if you want the list in a spreadsheet.',
    ],
    more: [
      {
        h: 'Hectares to acres table',
        p: [
          'Up to three decimals, enough for a sale deed; a thousandth of an acre is about 4 sq m.',
        ],
        table: {
          head: ['Hectares', 'Acres', 'Square feet'],
          rows: [
            ['0.1', '0.247', '10,764'],
            ['0.25', '0.618', '26,910'],
            ['0.5', '1.236', '53,820'],
            ['1', '2.471', '107,639'],
            ['1.5', '3.707', '161,459'],
            ['2', '4.942', '215,278'],
            ['3', '7.413', '322,917'],
            ['5', '12.355', '538,196'],
            ['10', '24.711', '1,076,391'],
            ['20', '49.421', '2,152,782'],
            ['50', '123.553', '5,381,955'],
          ],
        },
      },
      {
        h: 'Reading hectare, are and square metre on a 7/12 extract',
        p: [
          'Maharashtra land records write an area in three parts, such as 0.81.50. The parts are hectares, ares and square metres: 0 ha, 81 ares and 50 sq m. One are is 100 sq m, so the plot measures 8,100 + 50 = 8,150 sq m. That is 0.815 ha, or 2.014 acres. Reading it as 0.8150 ha gives the same result, but 1.5.0 means 1.05 ha and not 1.5.',
        ],
      },
    ],
  },
  'hours-to-minutes': {
    steps: [
      'Enter the hours as a decimal, such as 7.75, exactly as your time tracker shows them.',
      'Read "Hours and minutes" for people and Seconds for timers.',
      'Type minutes in the second box to get the decimal back.',
    ],
    more: [
      {
        h: 'Decimal hours to minutes chart',
        p: [
          'One hundredth of an hour is 36 seconds, so two decimals are fine for wages.',
        ],
        table: {
          head: ['Decimal hours', 'Minutes', 'Decimal hours', 'Minutes'],
          rows: [
            ['0.05', '3', '0.5', '30'],
            ['0.1', '6', '0.6', '36'],
            ['0.15', '9', '0.67', '40.2'],
            ['0.2', '12', '0.7', '42'],
            ['0.25', '15', '0.75', '45'],
            ['0.3', '18', '0.8', '48'],
            ['0.33', '19.8', '0.9', '54'],
            ['0.4', '24', '1.25', '75'],
          ],
        },
      },
      {
        h: 'Pay for part of an hour',
        p: [
          'Multiply the hourly rate by the decimal, never by the clock time. At ₹150 an hour, 7 h 45 min is 7.75 × 150 = ₹1,162.50. Writing 7.45 instead would pay ₹1,117.50, a loss of ₹45 for that single day. Set the time clock or sheet to decimal output if it offers the choice.',
        ],
      },
    ],
  },
  'inches-to-cm': {
    title: 'Inches to CM Converter: TV, Waist & Ruler Sizes',
    steps: [
      'Type inches as 5.5 or 5 1/2.',
      'Read centimetres in the large result and millimetres below it.',
      'Enter a TV size to get its diagonal, then use the width column of the chart on this page for the wall space.',
    ],
    more: [
      {
        h: 'TV size in inches to cm, with width and height',
        p: [
          'Screen area of a 16:9 set. The frame adds a few millimetres to a few centimetres.',
        ],
        table: {
          head: ['TV size', 'Diagonal', 'Width', 'Height'],
          rows: [
            ['24 in', '61.0 cm', '53.1 cm', '29.9 cm'],
            ['32 in', '81.3 cm', '70.8 cm', '39.8 cm'],
            ['40 in', '101.6 cm', '88.6 cm', '49.8 cm'],
            ['43 in', '109.2 cm', '95.2 cm', '53.5 cm'],
            ['50 in', '127.0 cm', '110.7 cm', '62.3 cm'],
            ['55 in', '139.7 cm', '121.8 cm', '68.5 cm'],
            ['65 in', '165.1 cm', '143.9 cm', '80.9 cm'],
            ['75 in', '190.5 cm', '166.0 cm', '93.4 cm'],
          ],
        },
      },
      {
        h: 'Will it fit on the table?',
        p: [
          'The feet of a large TV often stand near the outer edges, so the table has to be nearly as wide as the screen. For a 43 inch set plan at least 100 cm. Laptop bags use the same diagonal: a 15.6 inch laptop is 39.6 cm from corner to corner and about 36 cm wide with its frame.',
        ],
      },
    ],
  },
  'inches-to-mm': {
    title: 'Inches to MM Converter with Fraction Chart',
    steps: [
      'Enter a decimal or a fraction such as 3/8 or 1 1/4.',
      'Check "As a fraction", which shows your number to the nearest 1/64.',
      'Pick the closest metric tool from the table, going up for a hole and down for a bolt.',
    ],
    more: [
      {
        h: 'Inch fractions to mm',
        p: [
          'A sixteenth is 1.5875 mm. The values go to a thousandth of a millimetre, finer than any tape measure can show.',
        ],
        table: {
          head: ['Inch', 'mm', 'Inch', 'mm'],
          rows: [
            ['1/16', '1.588', '1/2', '12.7'],
            ['1/8', '3.175', '9/16', '14.288'],
            ['3/16', '4.763', '5/8', '15.875'],
            ['1/4', '6.35', '3/4', '19.05'],
            ['5/16', '7.938', '7/8', '22.225'],
            ['3/8', '9.525', '1', '25.4'],
          ],
        },
      },
      {
        h: 'Pipe sizes in inches and mm',
        p: [
          'Plumbers name steel pipe by its old bore, so the measured outside is larger.',
        ],
        table: {
          head: ['Name', 'DN', 'Outside diameter'],
          rows: [
            ['1/2 in', '15', '21.3 mm'],
            ['3/4 in', '20', '26.9 mm'],
            ['1 in', '25', '33.7 mm'],
            ['1 1/4 in', '32', '42.4 mm'],
            ['1 1/2 in', '40', '48.3 mm'],
            ['2 in', '50', '60.3 mm'],
          ],
        },
      },
    ],
  },
  'joules-to-calories': {
    title: 'Joules to Calories Converter (kJ to kcal)',
    steps: [
      'Choose "Food Calorie, kcal" or "Small calorie, cal" under "Calorie type".',
      'Enter joules. For kilojoules add three zeros, so 840 kJ becomes 840000.',
      'Use the kilojoule line to check that you added the right number of zeros.',
    ],
    more: [
      {
        h: 'kJ to kcal table for food labels',
        p: [
          'European and Indian packets print both units. In Australia the kJ figure comes first, and dividing by 4 gives a quick idea.',
        ],
        table: {
          head: ['kJ', 'kcal', 'kJ', 'kcal'],
          rows: [
            ['100', '24', '1,000', '239'],
            ['200', '48', '1,500', '359'],
            ['300', '72', '2,000', '478'],
            ['420', '100', '4,184', '1,000'],
            ['500', '120', '6,000', '1,434'],
            ['750', '179', '8,400', '2,008'],
          ],
        },
      },
      {
        h: 'Heating a bucket of water',
        p: [
          'Warming 1 kg of water by 1 °C takes 4,184 J, which is exactly 1 kcal. A 15 L bucket heated from 20 to 40 °C therefore needs 15 × 20 = 300 kcal, or 1.26 MJ. In electricity that is 0.35 units for an immersion rod that loses nothing.',
        ],
      },
    ],
  },
  'kb-to-mb': {
    steps: [
      'Enter the file size in KB as your phone or computer shows it.',
      'Choose Decimal, or Binary if the size comes from Windows.',
      'Compare both results with the limit of the form before you upload.',
    ],
    more: [
      {
        h: 'KB to MB table',
        p: [
          'The columns drift apart by 2.4%. Windows shows the last one, phones and Macs the middle one.',
        ],
        table: {
          head: ['KB', 'Decimal MB', 'Binary MB'],
          rows: [
            ['50', '0.05', '0.049'],
            ['100', '0.1', '0.098'],
            ['200', '0.2', '0.195'],
            ['500', '0.5', '0.488'],
            ['1,000', '1', '0.977'],
            ['1,024', '1.024', '1'],
            ['2,000', '2', '1.953'],
            ['5,000', '5', '4.883'],
            ['10,000', '10', '9.766'],
            ['25,600', '25.6', '25'],
          ],
        },
      },
      {
        h: 'Why a small file can fail as an email attachment',
        p: [
          'Email turns attachments into text, three bytes becoming four characters plus line breaks. The message grows by about 37%. With a limit of 25 MB for the whole mail, a file of roughly 18 MB is the largest that passes. Upload forms on websites do not have this problem, so there the size in the table is the size that counts.',
        ],
      },
    ],
  },
  'km-to-miles': {
    steps: [
      'Type the distance in kilometres. 21.0975 is a half marathon.',
      'Read miles in the large result and nautical miles below for a sea or flight route.',
      'Enter miles on the right to go back.',
    ],
    more: [
      {
        h: 'KM to miles table',
        p: [
          'Rounded to two decimals. Two of the most used road distances, 80 km and 160 km, are almost exactly 50 and 100 miles.',
        ],
        table: {
          head: ['km', 'miles', 'km', 'miles'],
          rows: [
            ['1', '0.62', '20', '12.43'],
            ['2', '1.24', '25', '15.53'],
            ['3', '1.86', '30', '18.64'],
            ['5', '3.11', '50', '31.07'],
            ['8', '4.97', '75', '46.60'],
            ['10', '6.21', '100', '62.14'],
            ['15', '9.32', '500', '310.69'],
          ],
        },
      },
      {
        h: 'Running pace: min per km to min per mile',
        p: [
          'For a treadmill or app that is set to miles. Add about 60% to the time per kilometre.',
        ],
        table: {
          head: ['Per km', 'Per mile', '5K time'],
          rows: [
            ['4:30', '7:15', '22:30'],
            ['5:00', '8:03', '25:00'],
            ['5:30', '8:51', '27:30'],
            ['6:00', '9:39', '30:00'],
            ['6:30', '10:28', '32:30'],
            ['7:00', '11:16', '35:00'],
            ['8:00', '12:52', '40:00'],
          ],
        },
      },
    ],
  },
  'kmh-to-mph': {
    steps: [
      'Enter the speed in km/h.',
      'Check "Running pace" for a treadmill, or metres per second for a physics task.',
      'Type mph into the right box to turn an American limit into km/h.',
    ],
    more: [
      {
        h: 'KM/H to MPH table with travel time',
        table: {
          head: ['km/h', 'mph', 'Time for 100 km'],
          rows: [
            ['30', '18.6', '3 h 20 min'],
            ['40', '24.9', '2 h 30 min'],
            ['50', '31.1', '2 h'],
            ['60', '37.3', '1 h 40 min'],
            ['70', '43.5', '1 h 26 min'],
            ['80', '49.7', '1 h 15 min'],
            ['90', '55.9', '1 h 7 min'],
            ['100', '62.1', '1 h'],
            ['110', '68.4', '55 min'],
            ['120', '74.6', '50 min'],
            ['130', '80.8', '46 min'],
          ],
        },
      },
      {
        h: 'Fast bowling in mph',
        p: [
          'Speed guns in England and Australia often show mph. A ball at 130 km/h is 80.8 mph, 140 is 87.0 and 145 is 90.1. The mark of 100 mph that Shoaib Akhtar passed at the 2003 World Cup was a delivery of 161.3 km/h, or 100.2 mph.',
        ],
      },
    ],
  },
  'kml-to-mpg': {
    title: 'KMPL to MPG Converter: km/L to US & UK mpg',
    steps: [
      'Choose the US or UK gallon under "Gallon used for mpg".',
      'Enter the mileage in km per litre, as printed in the brochure or measured by you.',
      'Compare "Fuel for 500 km" when you decide between two cars.',
    ],
    more: [
      {
        h: 'KMPL to MPG table with fuel cost',
        p: [
          'Cost per kilometre at ₹100 per litre. Multiply by your local price and divide by 100.',
        ],
        table: {
          head: ['km/L', 'US mpg', 'UK mpg', 'Cost per km'],
          rows: [
            ['8', '18.8', '22.6', '₹12.50'],
            ['10', '23.5', '28.2', '₹10.00'],
            ['12', '28.2', '33.9', '₹8.33'],
            ['15', '35.3', '42.4', '₹6.67'],
            ['18', '42.3', '50.8', '₹5.56'],
            ['20', '47.0', '56.5', '₹5.00'],
            ['22', '51.7', '62.1', '₹4.55'],
            ['25', '58.8', '70.6', '₹4.00'],
            ['45', '105.8', '127.1', '₹2.22'],
            ['60', '141.1', '169.5', '₹1.67'],
          ],
        },
      },
      {
        h: 'Measure your real mileage',
        p: [
          'Fill the tank to the first click and note the odometer. Drive normally until it is nearly empty, fill up at the same pump and divide the kilometres by the litres. 540 km on 36 L is 15 km/L. One tank can mislead, so take the average of three.',
        ],
      },
    ],
  },
  'knots-to-kmh': {
    title: 'Knots to KM/H Converter: Wind & Cyclone Speeds',
    steps: [
      'Enter the speed in knots from the marine or aviation report.',
      'Read km/h, and "As a wind speed" for the Beaufort force.',
      'Type km/h on the right to turn a news figure into knots.',
    ],
    more: [
      {
        h: 'Cyclone categories in knots and km/h',
        p: [
          'The India Meteorological Department names a storm by its sustained wind in knots. The km/h column is the exact conversion, so official tables may differ by 1 or 2.',
        ],
        table: {
          head: ['IMD category', 'Knots', 'km/h'],
          rows: [
            ['Depression', '17 to 27', '31 to 50'],
            ['Deep depression', '28 to 33', '52 to 61'],
            ['Cyclonic storm', '34 to 47', '63 to 87'],
            ['Severe cyclonic storm', '48 to 63', '89 to 117'],
            ['Very severe', '64 to 89', '119 to 165'],
            ['Extremely severe', '90 to 119', '167 to 220'],
            ['Super cyclonic storm', '120 and above', '222 and above'],
          ],
        },
      },
      {
        h: 'Why ships and planes keep the knot',
        p: [
          'A nautical mile is one minute of latitude, so 60 of them make one degree on the chart. A ship at 15 knots moves a quarter of a degree north in an hour, and the navigator reads that straight off the map edge.',
        ],
      },
    ],
  },
  'kw-to-hp': {
    title: 'KW to HP Converter: Motor, Pump & Car Power',
    steps: [
      'Choose "Electric motor hp" for pumps, "Metric hp" for cars or "Mechanical hp" for US and UK data.',
      'Type the kW value from the rating plate.',
      'Check the PS figure if you compare European car brochures.',
    ],
    more: [
      {
        h: 'Motor and pump sizes: kW to HP',
        p: [
          'Makers round the kW value on the plate, so the calculated hp is close to the name but rarely equal.',
        ],
        table: {
          head: ['Plate in kW', 'Calculated hp', 'Sold as'],
          rows: [
            ['0.37', '0.50', '0.5 hp'],
            ['0.75', '1.01', '1 hp'],
            ['1.1', '1.48', '1.5 hp'],
            ['1.5', '2.01', '2 hp'],
            ['2.2', '2.95', '3 hp'],
            ['3.7', '4.96', '5 hp'],
            ['5.5', '7.38', '7.5 hp'],
            ['7.5', '10.06', '10 hp'],
            ['11', '14.75', '15 hp'],
            ['15', '20.12', '20 hp'],
          ],
        },
      },
      {
        h: 'Output is not the same as the bill',
        p: [
          'The plate gives the power at the shaft. A 3.7 kW motor with an efficiency of 85% draws 4.35 kW from the line at full load. Running a farm pump of this size for 6 hours uses about 26 units.',
        ],
      },
    ],
  },
  'kwh-to-joules': {
    title: 'kWh to Joules Converter: Units to MJ',
    steps: [
      'Enter the units from your electricity bill or meter in the Kilowatt hours box.',
      'Read joules, or Megajoules when the number has too many zeros.',
      'Enter joules in scientific notation, such as 3.6e6, to go back to units.',
    ],
    more: [
      {
        h: 'Energy in fuels compared with units of electricity',
        p: [
          'Typical heat values. The quality of fuel and wood varies by several percent.',
        ],
        table: {
          head: ['Fuel', 'Megajoules', 'Same as'],
          rows: [
            ['1 kg LPG', '46', '12.8 kWh'],
            ['14.2 kg LPG cylinder', '653', '181 kWh'],
            ['1 L diesel', '36', '10.0 kWh'],
            ['1 L petrol', '32', '8.9 kWh'],
            ['1 kg dry firewood', '15', '4.2 kWh'],
          ],
        },
      },
      {
        h: 'A physics problem solved',
        p: [
          'A 1,500 W geyser runs for 20 minutes. Power times seconds gives 1,500 × 1,200 = 1,800,000 J, or 1.8 MJ. Divide by 3.6 million and you get 0.5 kWh, half a unit. At ₹8 per unit the hot water costs ₹4. The step students miss is turning minutes into seconds.',
        ],
      },
    ],
  },
  'liters-to-gallons': {
    steps: [
      'Pick US or UK in the Gallon list before anything else.',
      'Enter the litres of the tank, bucket or drum.',
      'Use quarts and pints for amounts below one gallon, such as engine oil.',
    ],
    more: [
      {
        h: 'Litres to gallons table',
        p: [
          'A UK gallon is larger, so the same tank always has fewer of them.',
        ],
        table: {
          head: ['Litres', 'US gallons', 'UK gallons'],
          rows: [
            ['1', '0.26', '0.22'],
            ['4', '1.06', '0.88'],
            ['10', '2.64', '2.20'],
            ['20', '5.28', '4.40'],
            ['35', '9.25', '7.70'],
            ['50', '13.21', '11.00'],
            ['100', '26.42', '22.00'],
            ['200', '52.83', '43.99'],
            ['500', '132.09', '109.98'],
            ['1,000', '264.17', '219.97'],
          ],
        },
      },
      {
        h: 'Aquarium size in litres and gallons',
        p: [
          'Multiply length, width and height in centimetres and divide by 1,000. A tank of 60 × 30 × 36 cm holds 64.8 L, or 17.1 US gallons. Stones, gravel and the gap at the top take 10 to 15%, so use the lower figure when you dose medicine or count fish. Water alone in this tank weighs about 65 kg.',
        ],
      },
    ],
  },
  'mb-to-gb': {
    steps: [
      'Enter the megabytes from your data plan, app or file list.',
      'Set "Counting system" to match: Decimal for mobile data, Binary for RAM and Windows.',
      'Read the other system in the two boxes below the result.',
    ],
    more: [
      {
        h: 'MB to GB table',
        p: [
          'Neat numbers such as 4,096 and 8,192 come from memory chips, which are built in powers of two.',
        ],
        table: {
          head: ['MB', 'GB (1,000)', 'GiB (1,024)'],
          rows: [
            ['100', '0.1', '0.098'],
            ['250', '0.25', '0.244'],
            ['500', '0.5', '0.488'],
            ['1,000', '1', '0.977'],
            ['1,024', '1.024', '1'],
            ['2,000', '2', '1.953'],
            ['4,096', '4.096', '4'],
            ['8,192', '8.192', '8'],
            ['10,000', '10', '9.766'],
          ],
        },
      },
      {
        h: 'How much fits in 1 GB',
        p: [
          'Rough counts for common file sizes.',
        ],
        table: {
          head: ['File', 'Size of one', 'In 1 GB'],
          rows: [
            ['Phone photo', '4 MB', '250'],
            ['Song, MP3', '8 MB', '125'],
            ['Scanned PDF page', '0.5 MB', '2,000'],
            ['WhatsApp voice minute', '0.12 MB', '8,300'],
            ['Full HD video minute', '100 MB', '10'],
          ],
        },
      },
    ],
  },
  'mbps-to-mbs': {
    title: 'Mbps to MB/s Converter with Download Times',
    steps: [
      'Enter the plan speed in Mbps, or MB/s from your download window on the right.',
      'Look at "1 GB download" and "50 GB game" for the shortest possible time.',
      'Compare the MB/s value with what your browser shows during a large download.',
    ],
    more: [
      {
        h: 'Broadband plans in MB/s and download time',
        p: [
          'A film of 5 GB at full speed, without losses.',
        ],
        table: {
          head: ['Plan', 'MB/s', '5 GB film'],
          rows: [
            ['30 Mbps', '3.75', '22 min 13 s'],
            ['50 Mbps', '6.25', '13 min 20 s'],
            ['100 Mbps', '12.5', '6 min 40 s'],
            ['150 Mbps', '18.75', '4 min 27 s'],
            ['200 Mbps', '25', '3 min 20 s'],
            ['300 Mbps', '37.5', '2 min 13 s'],
            ['500 Mbps', '62.5', '1 min 20 s'],
            ['1,000 Mbps', '125', '40 s'],
          ],
        },
      },
      {
        h: 'Slow although the plan is fast',
        p: [
          'A speed test in Mbps can look perfect while a download crawls, because the other server sends no faster. Wi-Fi is the next suspect: the 2.4 GHz band through two walls rarely passes 50 Mbps. Test once with a LAN cable. A cable or router port limited to 100 Mbps stops every plan at 12.5 MB/s.',
        ],
      },
    ],
  },
  'meters-to-feet': {
    steps: [
      'Enter the height, depth or length in metres.',
      'Read decimal feet above and "Feet and inches" below.',
      'Type feet on the right to check a figure from an American source.',
    ],
    more: [
      {
        h: 'Metres to feet table with known heights',
        table: {
          head: ['What', 'Metres', 'Feet'],
          rows: [
            ['Average step', '0.75', '2.5'],
            ['Badminton net at the centre', '1.52', '5'],
            ['Room ceiling', '3', '9.8'],
            ['Diving platform', '10', '32.8'],
            ['Olympic pool length', '50', '164'],
            ['Qutub Minar', '72.5', '237.9'],
            ['Statue of Unity', '182', '597'],
            ['Burj Khalifa', '828', '2,717'],
            ['Mount Everest', '8,848.86', '29,032'],
          ],
        },
      },
      {
        h: 'From metres to feet and inches by hand',
        p: [
          'Divide by 0.3048 and keep the whole feet. Multiply what is left after the decimal point by 12. For 2.75 m: 2.75 ÷ 0.3048 = 9.022, so 9 feet, and 0.022 × 12 = 0.3 inch. A ceiling of 2.75 m is therefore just over 9 ft.',
        ],
      },
    ],
  },
  'meters-to-yards': {
    title: 'Meters to Yards Converter: Fabric & Saree Length',
    steps: [
      'Enter the metres from the pattern or shop bill.',
      'Read yards, then round up to the next eighth when you order cloth.',
      'Compare in Feet or Inches if the pattern mixes units.',
    ],
    more: [
      {
        h: 'Fabric metres to yards',
        p: [
          '"Order" is the next eighth of a yard, the way American shops cut.',
        ],
        table: {
          head: ['Metres', 'Yards', 'Order'],
          rows: [
            ['1', '1.09', '1 1/8 yd'],
            ['1.5', '1.64', '1 3/4 yd'],
            ['2', '2.19', '2 1/4 yd'],
            ['2.5', '2.73', '2 3/4 yd'],
            ['3', '3.28', '3 3/8 yd'],
            ['4', '4.37', '4 3/8 yd'],
            ['5', '5.47', '5 1/2 yd'],
          ],
        },
      },
      {
        h: 'Saree and running length',
        p: [
          'A classic saree is called a six yard drape. Six yards are 5.49 m, which is why shops write 5.5 m, and a blouse piece of 0.8 m is often added. A nine yard Nauvari saree is 8.23 m. When you buy abroad, check the width too, because 44 inch cloth needs more length than 58 inch cloth.',
        ],
      },
    ],
  },
  'miles-to-km': {
    steps: [
      'Enter miles as a decimal or a fraction such as 1/4.',
      'Read kilometres, or Metres and Feet for short distances on road signs.',
      'Type kilometres on the right to plan a route in miles.',
    ],
    more: [
      {
        h: 'Miles to KM table',
        p: [
          'Two decimals are more than an odometer shows. For 100 miles or more, round to whole kilometres.',
        ],
        table: {
          head: ['Miles', 'km', 'Miles', 'km'],
          rows: [
            ['1', '1.61', '15', '24.14'],
            ['2', '3.22', '20', '32.19'],
            ['3', '4.83', '26.2', '42.16'],
            ['4', '6.44', '50', '80.47'],
            ['5', '8.05', '75', '120.70'],
            ['10', '16.09', '100', '160.93'],
          ],
        },
      },
      {
        h: 'Distances on US and UK road signs',
        p: [
          'Signs in both countries use fractions of a mile before an exit. At 60 mph you cover a mile in one minute, so half a mile leaves 30 seconds.',
        ],
        table: {
          head: ['Sign', 'Metres'],
          rows: [
            ['1/4 mile', 'about 400'],
            ['1/3 mile', 'about 540'],
            ['1/2 mile', 'about 800'],
            ['2/3 mile', 'about 1,070'],
            ['1 mile', 'about 1,610'],
            ['800 yards', 'about 730'],
          ],
        },
      },
    ],
  },
  'minutes-to-hours': {
    steps: [
      'Type the total minutes.',
      'Take the decimal for payroll or an invoice, and "Hours and minutes" for a schedule.',
      'Set Rounding to 2 decimals, the usual precision on a timesheet.',
    ],
    more: [
      {
        h: 'Minutes to decimal hours for timesheets',
        p: [
          'Payroll programs expect these decimals, with a point and never a colon.',
        ],
        table: {
          head: ['Minutes', 'Hours', 'Minutes', 'Hours'],
          rows: [
            ['5', '0.08', '40', '0.67'],
            ['10', '0.17', '45', '0.75'],
            ['15', '0.25', '50', '0.83'],
            ['20', '0.33', '55', '0.92'],
            ['25', '0.42', '75', '1.25'],
            ['30', '0.50', '90', '1.50'],
            ['35', '0.58', '100', '1.67'],
          ],
        },
      },
      {
        h: 'Add first, convert last',
        p: [
          'Four tasks took 50, 35, 80 and 45 minutes. Together that is 210 minutes, exactly 3.5 hours. Rounding each task to two decimals first gives 0.83 + 0.58 + 1.33 + 0.75 = 3.49. The gap of one hundredth looks harmless, but over a month of entries it adds up on the invoice. For a bill at ₹600 an hour, 210 minutes make ₹2,100.',
        ],
      },
    ],
  },
  'ml-to-cups': {
    steps: [
      'Choose your "Cup size" from the five in the list.',
      'Enter the millilitres from the recipe or packet.',
      'Follow "Nearest 1/8 cup" and top up with the spoons shown.',
    ],
    more: [
      {
        h: 'ML to cups with an Indian measuring set',
        p: [
          'For a 250 ml cup, a 15 ml tablespoon and a 5 ml teaspoon. All rows are exact to within 2 ml.',
        ],
        table: {
          head: ['Amount', 'Measure'],
          rows: [
            ['100 ml', '1/3 cup + 1 tbsp'],
            ['150 ml', '1/2 cup + 5 tsp'],
            ['200 ml', '3/4 cup + 2 1/2 tsp'],
            ['300 ml', '1 cup + 3 tbsp + 1 tsp'],
            ['350 ml', '1 1/3 cups + 1 tbsp'],
            ['400 ml', '1 1/2 cups + 5 tsp'],
            ['500 ml', '2 cups'],
            ['750 ml', '3 cups'],
          ],
        },
      },
      {
        h: 'No cup in the kitchen?',
        p: [
          'A 500 ml milk pouch fills two metric cups, so half a pouch is one cup. A clean 200 ml juice carton with the top cut off works as well. Weighing is easiest of all for water and milk: 100 ml of water weighs 100 g, and 100 ml of milk about 103 g.',
        ],
      },
    ],
  },
  'ml-to-ounces': {
    title: 'ML to Ounces Converter (ml to fl oz)',
    steps: [
      'Pick the "Fluid ounce": US for American bottles and shakers, UK for older British ones.',
      'Enter the millilitres.',
      'Set Rounding to 1 decimal, which is how bottles are labelled.',
    ],
    more: [
      {
        h: 'ML to oz chart for bottles and glasses',
        table: {
          head: ['ml', 'US fl oz', 'UK fl oz', 'Example'],
          rows: [
            ['30', '1.0', '1.1', 'Small peg'],
            ['60', '2.0', '2.1', 'Large peg'],
            ['100', '3.4', '3.5', 'Largest liquid in cabin baggage'],
            ['180', '6.1', '6.3', 'Small coffee cup'],
            ['250', '8.5', '8.8', 'Tall can'],
            ['330', '11.2', '11.6', 'Beer or cola can'],
            ['500', '16.9', '17.6', 'Small water bottle'],
            ['650', '22.0', '22.9', 'Large beer bottle'],
            ['750', '25.4', '26.4', 'Wine bottle'],
            ['1,000', '33.8', '35.2', 'Water bottle'],
          ],
        },
      },
      {
        h: 'Feeding bottles marked in both units',
        p: [
          'Scales on baby bottles treat 1 oz as 30 ml, so 4 oz stands beside 120 ml although it is 118.3 ml. Mix formula by the ml marks and the scoop that came with the tin. Do not switch between the two scales within one feed.',
        ],
      },
    ],
  },
  'mm-to-inches': {
    title: 'MM to Inches Converter: Fractions & Plywood Size',
    steps: [
      'Enter the thickness, diameter or length in millimetres.',
      'Use "Nearest 1/32 in" for wood and "Nearest 1/64 in" for drill bits.',
      'Read "Thou (mils)" when a machinist or film supplier asks for it.',
    ],
    more: [
      {
        h: 'Plywood and board thickness in inches',
        p: [
          'Sizes sold in India and the inch name a carpenter uses for them.',
        ],
        table: {
          head: ['mm', 'Exact inches', 'Called'],
          rows: [
            ['4', '0.157', '1/6 (thin ply)'],
            ['6', '0.236', '1/4'],
            ['9', '0.354', '3/8'],
            ['12', '0.472', '1/2'],
            ['16', '0.630', '5/8'],
            ['19', '0.748', '3/4'],
            ['25', '0.984', '1'],
          ],
        },
      },
      {
        h: 'A named inch is not an exact inch',
        p: [
          '19 mm ply is called 3/4 inch, and that is nearly right: 3/4 in is 19.05 mm. A 12 mm board sold as half an inch is 0.7 mm thinner, so a groove cut with a 1/2 in router bit will be loose. Measure the sheet with a calliper and set the tool to millimetres.',
        ],
      },
    ],
  },
  'mpg-to-kml': {
    title: 'MPG to KMPL Converter: US & UK mpg to km/L',
    steps: [
      'Find out where the review comes from and set "Gallon used for mpg" to US or UK.',
      'Enter the mpg figure.',
      'Look at "Fuel for 500 km" to imagine a weekend trip.',
    ],
    more: [
      {
        h: 'MPG to KMPL table',
        table: {
          head: ['mpg', 'US: km/L', 'UK: km/L', 'US: L/100 km'],
          rows: [
            ['15', '6.4', '5.3', '15.7'],
            ['20', '8.5', '7.1', '11.8'],
            ['25', '10.6', '8.9', '9.4'],
            ['30', '12.8', '10.6', '7.8'],
            ['35', '14.9', '12.4', '6.7'],
            ['40', '17.0', '14.2', '5.9'],
            ['45', '19.1', '15.9', '5.2'],
            ['50', '21.3', '17.7', '4.7'],
            ['60', '25.5', '21.2', '3.9'],
          ],
        },
      },
      {
        h: 'What MPGe means for an electric car',
        p: [
          'American stickers give electric cars an MPGe value. It treats 33.7 kWh as one US gallon of petrol. A car with 120 MPGe drives 120 miles, or 193 km, on 33.7 kWh. That is 17.5 kWh per 100 km, the number to multiply by your price per unit. Do not enter MPGe here to get km per litre.',
        ],
      },
    ],
  },
  'mph-to-kmh': {
    steps: [
      'Enter mph from the sign, car review or weather report.',
      'Read km/h and round down to stay within a limit.',
      'Use the pace figure if the speed comes from a treadmill in miles.',
    ],
    more: [
      {
        h: 'Speed limits in mph and km/h',
        p: [
          'Usual limits. Signs on the road always decide.',
        ],
        table: {
          head: ['mph', 'km/h', 'Where'],
          rows: [
            ['20', '32.2', 'UK streets near schools'],
            ['25', '40.2', 'US residential streets'],
            ['30', '48.3', 'UK built-up areas'],
            ['45', '72.4', 'US main roads in towns'],
            ['55', '88.5', 'US two-lane highways'],
            ['60', '96.6', 'UK single carriageways'],
            ['65', '104.6', 'US freeways in many states'],
            ['70', '112.7', 'UK motorways'],
            ['75', '120.7', 'US freeways in the west'],
            ['85', '136.8', 'A toll road in Texas, the US maximum'],
          ],
        },
      },
      {
        h: 'Driving a car with the other scale',
        p: [
          'Many British cars show km/h in small print inside the mph ring. If yours does not, remember three pairs: 30 is 48, 50 is 80 and 70 is 113. The steps between them are even, 16 km/h for every 10 mph.',
        ],
      },
    ],
  },
  'mps-to-kmh': {
    title: 'M/S to KM/H Converter (Metres per Second to KMPH)',
    steps: [
      'Enter metres per second from the sum or the weather app.',
      'Read km/h in the large result, and mph or Knots below.',
      'Type km/h on the right to get m/s for a physics formula.',
    ],
    more: [
      {
        h: 'M/S to KM/H table for exam sums',
        p: [
          'Every 5 m/s is 18 km/h. Learning these pairs saves the 18/5 step. For values in between, add 3.6 km/h for each extra m/s.',
        ],
        table: {
          head: ['m/s', 'km/h', 'm/s', 'km/h'],
          rows: [
            ['5', '18', '30', '108'],
            ['10', '36', '35', '126'],
            ['15', '54', '40', '144'],
            ['20', '72', '50', '180'],
            ['25', '90', '60', '216'],
          ],
        },
      },
      {
        h: 'Train problem worked out',
        p: [
          'A train 180 m long runs at 54 km/h. How long does it take to pass a pole? First 54 × 5/18 = 15 m/s. Then 180 ÷ 15 = 12 seconds. For a platform of 120 m, add both lengths: 300 ÷ 15 = 20 seconds. Working with 54 instead of 15 is the most frequent mistake in this type of question.',
        ],
      },
    ],
  },
  'nm-to-ftlb': {
    title: 'Nm to Ft-Lb Converter: Torque Chart',
    steps: [
      'Enter the torque from the service manual in the Newton metres box.',
      'Set the wrench to the foot-pound value, or to inch-pounds for small bolts.',
      'Use the kgf figure if you own an older Indian or Japanese wrench.',
    ],
    more: [
      {
        h: 'Nm to ft-lb and kgf-m torque chart',
        p: [
          'Check the unit on the wrench first, as many show two scales in different colours.',
        ],
        table: {
          head: ['Nm', 'ft-lb', 'kgf-m'],
          rows: [
            ['5', '3.7', '0.51'],
            ['10', '7.4', '1.02'],
            ['12', '8.9', '1.22'],
            ['20', '14.8', '2.04'],
            ['25', '18.4', '2.55'],
            ['40', '29.5', '4.08'],
            ['60', '44.3', '6.12'],
            ['80', '59.0', '8.16'],
            ['100', '73.8', '10.20'],
            ['120', '88.5', '12.24'],
            ['140', '103.3', '14.28'],
          ],
        },
      },
      {
        h: 'Engine torque in brochures',
        p: [
          'Older bike and car brochures in India list torque in kgm, newer ones in Nm. An engine with 11.5 kgm makes 113 Nm, or 83 ft-lb. For bolts, set a click wrench back to its lowest mark after use, since a spring left under load slowly loses its accuracy.',
        ],
      },
    ],
  },
  'pascal-to-psi': {
    title: 'Pascal to PSI Converter: kPa and MPa to psi',
    steps: [
      'Write the pressure in pascals. Turn kPa into Pa with three zeros, MPa with six.',
      'Read psi, and check the kPa or MPa line to confirm the zeros.',
      'Type psi on the right for the reverse.',
    ],
    more: [
      {
        h: 'kPa and MPa to psi table',
        table: {
          head: ['Pressure', 'psi', 'Example'],
          rows: [
            ['1 kPa', '0.15', '10 cm deep in a glass of water'],
            ['100 kPa', '14.5', 'Air around us, nearly'],
            ['220 kPa', '31.9', 'Car tyre'],
            ['700 kPa', '101.5', 'Workshop air line'],
            ['1 MPa', '145', 'About ten times a pressure cooker'],
            ['20 MPa', '2,901', 'M20 concrete'],
            ['25 MPa', '3,626', 'M25 concrete'],
            ['415 MPa', '60,191', 'Fe 415 steel bar'],
          ],
        },
      },
      {
        h: 'Concrete and steel grades',
        p: [
          'In India the number in M25 is the strength of a test cube in MPa after 28 days, and MPa is the same as N/mm². American books call a similar mix by its psi value and test cylinders, which break at a lower load than cubes. Compare grades only after checking the test shape.',
        ],
      },
    ],
  },
  'psi-to-bar': {
    steps: [
      'Enter the psi from the door sticker, with cold tyres in mind.',
      'Read bar for a European gauge, or "kgf/cm²" for the petrol pump display.',
      'Type bar on the right if your inflator shows only psi.',
    ],
    more: [
      {
        h: 'Tyre pressure chart: PSI, bar and kg/cm²',
        p: [
          'From scooter to racing bicycle, rounded to two decimals.',
        ],
        table: {
          head: ['PSI', 'bar', 'kg/cm²'],
          rows: [
            ['25', '1.72', '1.76'],
            ['28', '1.93', '1.97'],
            ['30', '2.07', '2.11'],
            ['32', '2.21', '2.25'],
            ['33', '2.28', '2.32'],
            ['35', '2.41', '2.46'],
            ['36', '2.48', '2.53'],
            ['40', '2.76', '2.81'],
            ['50', '3.45', '3.52'],
            ['80', '5.52', '5.62'],
            ['100', '6.89', '7.03'],
          ],
        },
      },
      {
        h: 'Why a hot tyre reads higher',
        p: [
          'Air expands with heat. A tyre set to 32 psi at 25 °C shows about 33.6 psi once it has warmed to 35 °C, and more after an hour on the highway. Letting that air out leaves the tyre soft the next morning. Check before the first drive, and look at the sticker, since the number on the tyre wall is its upper limit.',
        ],
      },
    ],
  },
  'radians-to-degrees': {
    steps: [
      'Enter radians as a decimal or as pi/3, 2pi/3 or -pi/4.',
      'Read "Within one turn" if the angle is negative or larger than a full circle.',
      'Use "Degrees, minutes, seconds" for maps and surveying.',
    ],
    more: [
      {
        h: 'Convert radians to degrees in code',
        p: [
          'All of them multiply by 180 and divide by π. Trigonometric functions in these languages take and return radians, so convert only for display.',
        ],
        table: {
          head: ['Where', 'Write'],
          rows: [
            ['Python', 'math.degrees(x)'],
            ['JavaScript', 'x * 180 / Math.PI'],
            ['Excel, Google Sheets', '=DEGREES(A1)'],
            ['C, C++', 'x * 180.0 / M_PI'],
            ['SQL', 'DEGREES(x)'],
            ['Java', 'Math.toDegrees(x)'],
          ],
        },
      },
      {
        h: 'A negative angle from atan2',
        p: [
          'atan2(-1, 1) returns -0.7854. In degrees that is -45°, pointing right and down. A compass or a CSS rotation often wants 0 to 360, so add 360 and use 315°. The page shows this value under "Within one turn". Rounding is the other trap: 3.14 rad is 179.91° and not 180°, so type pi when you mean half a circle.',
        ],
      },
    ],
  },
  'rpm-to-rads': {
    steps: [
      'Type the speed in rpm from the motor plate.',
      'Copy rad/s into your power or torque formula.',
      'Read "Time for one turn" in milliseconds when you set up a sensor.',
    ],
    more: [
      {
        h: 'RPM to rad/s table',
        table: {
          head: ['Machine', 'rpm', 'rad/s'],
          rows: [
            ['Record player', '33.3', '3.5'],
            ['Ceiling fan', '380', '39.8'],
            ['Car engine idling', '800', '83.8'],
            ['Washing machine spin', '1,200', '125.7'],
            ['4-pole motor, 50 Hz', '1,440', '150.8'],
            ['2-pole motor, 50 Hz', '2,880', '301.6'],
            ['Hard disk', '7,200', '754'],
            ['Angle grinder', '11,000', '1,151.9'],
          ],
        },
      },
      {
        h: 'How fast is the tip of a fan blade?',
        p: [
          'Speed at the edge = angular speed × radius. A ceiling fan with a sweep of 1,200 mm has a radius of 0.6 m. At 380 rpm that is 39.8 × 0.6 = 23.9 m/s, or 86 km/h. The same sum tells you if a grinding disc stays below the maximum speed printed on it.',
        ],
      },
    ],
  },
  'seconds-to-hours': {
    steps: [
      'Paste the number of seconds from the log or video file.',
      'Read decimal hours for a sum, or "h:mm:ss" for a person.',
      'Type hours on the right to get the seconds for a timeout setting.',
    ],
    more: [
      {
        h: 'Seconds in a minute, hour, day and year',
        p: [
          'The numbers behind cache times, cookie lifetimes and token expiry. A leap year has 86,400 seconds more than the last row.',
        ],
        table: {
          head: ['Time', 'Seconds'],
          rows: [
            ['1 minute', '60'],
            ['1 hour', '3,600'],
            ['1 day', '86,400'],
            ['1 week', '604,800'],
            ['30 days', '2,592,000'],
            ['90 days', '7,776,000'],
            ['365 days', '31,536,000'],
          ],
        },
      },
      {
        h: 'Is it seconds or milliseconds?',
        p: [
          'JavaScript timers and many logs count milliseconds. A duration of 5,400,000 that turns into 1,500 hours on this page is a sign that you should divide by 1,000 first: 5,400 s is 1.5 hours. Unix timestamps have the same double life. Ten digits mean seconds since 1970, thirteen digits mean milliseconds.',
        ],
      },
    ],
  },
  'sqft-to-acre': {
    title: 'Square Feet to Acre Converter: Cent, Gaj, Guntha',
    steps: [
      'Enter the plot area in square feet. For a 40 × 60 ft plot type 2400.',
      'Read acres, then Cents or gaj below for the unit your area uses.',
      'Type acres on the right to see how many square feet a farm has.',
    ],
    more: [
      {
        h: 'Plot size in square feet, cents, gaj and acres',
        table: {
          head: ['Square feet', 'Acres', 'Cents', 'Gaj (sq yd)'],
          rows: [
            ['600', '0.0138', '1.38', '66.7'],
            ['1,200', '0.0275', '2.75', '133.3'],
            ['1,500', '0.0344', '3.44', '166.7'],
            ['2,400', '0.0551', '5.51', '266.7'],
            ['4,000', '0.0918', '9.18', '444.4'],
            ['5,000', '0.1148', '11.48', '555.6'],
            ['10,000', '0.2296', '22.96', '1,111.1'],
            ['21,780', '0.5', '50.00', '2,420'],
            ['43,560', '1', '100.00', '4,840'],
          ],
        },
      },
      {
        h: 'Guntha, ground and other local units',
        p: [
          'In Maharashtra and Karnataka a guntha is 1,089 sq ft, and 40 of them make an acre. Chennai counts in grounds of 2,400 sq ft, about 18 to an acre. The bigha changes from state to state, sometimes from district to district, so ask for the square feet in writing before you compare two offers.',
        ],
      },
    ],
  },
  'sqm-to-sqft': {
    title: 'Square Meter to Square Feet (Sq M to Sq Ft)',
    steps: [
      'Enter the area in square metres from the sale agreement or plan.',
      'Read square feet, or gaj for plots in north India.',
      'Use "Square room, each side" to picture the size.',
    ],
    more: [
      {
        h: 'Square metres to square feet table',
        p: [
          'One decimal is enough, as the walls of a flat are never exact to 0.01 sq m.',
        ],
        table: {
          head: ['Sq m', 'Sq ft', 'Sq m', 'Sq ft'],
          rows: [
            ['10', '107.6', '75', '807.3'],
            ['20', '215.3', '90', '968.8'],
            ['30', '322.9', '110', '1,184'],
            ['40', '430.6', '120', '1,291.7'],
            ['50', '538.2', '150', '1,614.6'],
            ['60', '645.8', '200', '2,152.8'],
          ],
        },
      },
      {
        h: 'Converting a price per square metre',
        p: [
          'Prices go the other way. A rate of ₹60,000 per sq m is ₹5,574 per sq ft, because each square foot is the smaller piece: divide the price by 10.764. Also ask which area the price refers to. Carpet area is the floor you can walk on inside the flat, while super built-up area adds a share of stairs, lift and lobby.',
        ],
      },
    ],
  },
  'tablespoons-to-ml': {
    steps: [
      'Set "Tablespoon size" to the country of the recipe.',
      'Enter the spoons, with fractions such as 1 1/2 if needed.',
      'Check "US cups" when the amount is large enough to pour.',
    ],
    more: [
      {
        h: 'How many grams is a tablespoon?',
        p: [
          'One level US tablespoon. The weights come from the cup values of this site divided by 16.',
        ],
        table: {
          head: ['Ingredient', 'Grams'],
          rows: [
            ['Flour, maida', '7.5 g'],
            ['Besan', '5.8 g'],
            ['Sugar', '12.5 g'],
            ['Butter', '14.2 g'],
            ['Oil', '13.6 g'],
            ['Honey', '21.0 g'],
            ['Table salt', '18.3 g'],
            ['Cocoa powder', '5.3 g'],
          ],
        },
      },
      {
        h: 'Level, rounded or heaped',
        p: [
          'Recipes mean a level spoon: fill it and draw a knife across the top. A heaped spoon of flour can hold nearly twice as much. Liquids cannot be heaped, so oil and vinegar are safe. For 60 ml or more, pour to a mark on a jug instead of counting four spoons, as each spoon adds its own small error.',
        ],
      },
    ],
  },
  'teaspoons-to-ml': {
    steps: [
      'Choose the metric 5 ml spoon or the US one under "Teaspoon size".',
      'Enter teaspoons. 1/4 and 3/4 are accepted.',
      'Read tablespoons if you have more than three spoons to measure.',
    ],
    more: [
      {
        h: 'Teaspoon to ml chart',
        table: {
          head: ['Teaspoons', 'Metric', 'US'],
          rows: [
            ['1/8', '0.63 ml', '0.62 ml'],
            ['1/4', '1.25 ml', '1.23 ml'],
            ['1/2', '2.5 ml', '2.46 ml'],
            ['3/4', '3.75 ml', '3.70 ml'],
            ['1', '5 ml', '4.93 ml'],
            ['1 1/2', '7.5 ml', '7.39 ml'],
            ['2', '10 ml', '9.86 ml'],
            ['3 (1 tablespoon)', '15 ml', '14.79 ml'],
            ['6', '30 ml', '29.57 ml'],
          ],
        },
      },
      {
        h: 'Teaspoons of yeast, salt and sugar',
        p: [
          'A 7 g sachet of dry yeast is about 2 1/4 teaspoons. A level teaspoon of table salt weighs roughly 6 g and one of sugar about 4 g. A 330 ml cola with 35 g of sugar therefore holds more than eight teaspoons. Flaky or crystal salt is lighter per spoon, so weigh it when a recipe is strict.',
        ],
      },
    ],
  },
  'tons-to-kg': {
    title: 'Tons to KG Converter: Tonne, Quintal, US & UK Ton',
    steps: [
      'Select the "Type of ton". Metric is right for Indian bills.',
      'Enter the tons, for example 0.75 for a small load.',
      'Read "Quintals (100 kg)" for grain and Pounds for US shipping papers.',
    ],
    more: [
      {
        h: 'Tonnes to kg, quintals and bags',
        p: [
          'For metric tonnes, with the bag count for cement or grain in 50 kg bags.',
        ],
        table: {
          head: ['Tonnes', 'kg', 'Quintals', '50 kg bags'],
          rows: [
            ['0.1', '100', '1', '2'],
            ['0.25', '250', '2.5', '5'],
            ['0.5', '500', '5', '10'],
            ['1', '1,000', '10', '20'],
            ['1.5', '1,500', '15', '30'],
            ['2', '2,000', '20', '40'],
            ['5', '5,000', '50', '100'],
            ['10', '10,000', '100', '200'],
            ['25', '25,000', '250', '500'],
          ],
        },
      },
      {
        h: 'The three tons side by side',
        p: [
          'A quote for 10 tons means 10,000 kg in India, 9,072 kg in the United States and 10,160 kg on an old British paper. The difference between the first two is almost a full tonne. On international contracts look for "MT" or "tonne", which leave no doubt.',
        ],
      },
    ],
  },
  'weeks-to-months': {
    title: 'Weeks to Months Converter: Pregnancy & Contracts',
    steps: [
      'Enter the weeks, for example from a scan report or contract.',
      'Leave "Month length" on "Average calendar month" unless your contract says 30 days or 4 weeks.',
      'Use Days when you need an exact end date.',
    ],
    more: [
      {
        h: 'Weeks to months chart',
        p: [
          'Dividing by four runs ahead of the calendar: 40 weeks would give 10 months, not 9.2.',
        ],
        table: {
          head: ['Weeks', 'Average months', 'You are in month'],
          rows: [
            ['4', '0.9', '1'],
            ['8', '1.8', '2'],
            ['12', '2.8', '3'],
            ['16', '3.7', '4'],
            ['20', '4.6', '5'],
            ['24', '5.5', '6'],
            ['28', '6.4', '7'],
            ['32', '7.4', '8'],
            ['36', '8.3', '9'],
            ['40', '9.2', '10'],
          ],
        },
      },
      {
        h: 'Why weekly pay beats four times a month',
        p: [
          'A salary paid every week arrives 52 times a year. Four payments make only 48 weeks, so a monthly budget built on 4 weeks misses four pay days. For rent or a loan, multiply the weekly amount by 52 and divide by 12: ₹5,000 a week is ₹21,667 a month and not ₹20,000.',
        ],
      },
    ],
  },
  'yards-to-meters': {
    steps: [
      'Enter yards, with fractions such as 2 3/4 for cloth.',
      'Read metres, and Centimetres for the last cut.',
      'Type metres on the right to check what a metric shop will give you.',
    ],
    more: [
      {
        h: 'Yards to metres in cricket and football',
        table: {
          head: ['Distance', 'Yards', 'Metres'],
          rows: [
            ['Football goal width', '8', '7.32'],
            ['Free kick wall', '10', '9.14'],
            ['Penalty spot', '12', '10.97'],
            ['Penalty area depth', '18', '16.46'],
            ['Cricket pitch', '22', '20.12'],
            ['Inner fielding circle', '30', '27.43'],
            ['Shortest boundary, men', '65', '59.44'],
            ['Longest boundary', '90', '82.30'],
            ['American football field', '100', '91.44'],
            ['Quarter mile', '440', '402.34'],
          ],
        },
      },
      {
        h: 'Golf holes in metres',
        p: [
          'A par 3 of 160 yards is 146 m, and a par 5 of 520 yards is 475 m. Courses in India usually print yards, courses in Europe metres. If you know your clubs in one unit, take off a tenth of the yards to get close to the metres: 150 becomes 135, and the exact value is 137.',
        ],
      },
    ],
  },
  'cet-to-est': {
    steps: [
      'Pick the date first, so the right summer or winter time is used.',
      'Enter the time in Berlin; New York appears on the right with its day.',
      'Open "Best meeting hours" and set the working day of each side.',
    ],
    more: [
      {
        h: 'CET to EST table',
        p: [
          'Valid when both sides are on winter time or both on summer time.',
        ],
        table: {
          head: ['Berlin, Paris, Madrid', 'New York'],
          rows: [
            ['5 AM', '11 PM, previous day'],
            ['6 AM', 'Midnight'],
            ['9 AM', '3 AM'],
            ['12 noon', '6 AM'],
            ['2 PM', '8 AM'],
            ['3 PM', '9 AM'],
            ['4 PM', '10 AM'],
            ['6 PM', '12 noon'],
            ['8 PM', '2 PM'],
            ['10 PM', '4 PM'],
          ],
        },
      },
      {
        h: 'The weeks with a five hour gap',
        p: [
          'In 2027 New York changes its clocks on 14 March and Berlin on 28 March. Between these dates a 3 PM call in Berlin is 10 AM in New York. It happens again from 31 October to 7 November. If the invitation was made by the New York side, it is the European calendar that moves.',
        ],
      },
    ],
  },
  'est-to-ist': {
    steps: [
      'Set the date and the New York time on the left.',
      'Choose "Always EST" only if the notice says EST during summer and really means UTC-5.',
      'Read the Indian time with "next day" where it applies, then use "Copy both times" for the invitation.',
    ],
    more: [
      {
        h: 'EST to IST table',
        p: [
          'The next day in India is marked with +1.',
        ],
        table: {
          head: ['New York', 'India in winter (EST)', 'India in summer (EDT)'],
          rows: [
            ['8 AM', '6:30 PM', '5:30 PM'],
            ['9 AM', '7:30 PM', '6:30 PM'],
            ['10 AM', '8:30 PM', '7:30 PM'],
            ['11 AM', '9:30 PM', '8:30 PM'],
            ['12 noon', '10:30 PM', '9:30 PM'],
            ['2 PM', '12:30 AM +1', '11:30 PM'],
            ['4 PM', '2:30 AM +1', '1:30 AM +1'],
            ['8 PM', '6:30 AM +1', '5:30 AM +1'],
          ],
        },
      },
      {
        h: 'Working a US shift from India',
        p: [
          'A full 9 to 5 day in New York runs from 7:30 PM to 3:30 AM in India in winter and from 6:30 PM to 2:30 AM in summer. The shift moves on 14 March and 7 November 2027. Cabs, dinner breaks and handovers have to move on the same dates.',
        ],
      },
    ],
  },
  'gmt-to-ist': {
    title: 'GMT to IST Converter: London to India Time',
    steps: [
      'Choose "GMT, UTC+0 all year" or "London clock" for the left side.',
      'Enter the date and time of the match, exam or flight.',
      'Read the Indian time, and "next day" if it falls after midnight.',
    ],
    more: [
      {
        h: 'Premier League kick-off times in India',
        p: [
          'London times as printed on the fixture list.',
        ],
        table: {
          head: ['Kick-off in London', 'IST, late October to late March', 'IST in the other months'],
          rows: [
            ['12:30 PM', '6:00 PM', '5:00 PM'],
            ['3:00 PM', '8:30 PM', '7:30 PM'],
            ['5:30 PM', '11:00 PM', '10:00 PM'],
            ['8:00 PM', '1:30 AM, next day', '12:30 AM, next day'],
          ],
        },
      },
      {
        h: 'Why India is on a half hour',
        p: [
          'Indian time is set by the longitude 82.5° E, which passes near Mirzapur in Uttar Pradesh. The Earth turns 15 degrees an hour, so 82.5 ÷ 15 gives 5.5 hours ahead of Greenwich. When it is midnight GMT, the Indian day is already five and a half hours old.',
        ],
      },
    ],
  },
  'ist-to-aest': {
    title: 'IST to AEST Converter: India to Sydney Time',
    steps: [
      'Enter the Indian date and time on the left.',
      'Pick the Sydney / Melbourne clock or the Brisbane clock on the right.',
      'Look for "next day" in the evening: midnight in Sydney is 7:30 PM IST in its winter and 6:30 PM IST in its summer.',
    ],
    more: [
      {
        h: 'India to Sydney and Brisbane time',
        p: [
          '+1 marks the next day in Australia.',
        ],
        table: {
          head: ['India', 'Sydney, winter there', 'Sydney, summer there', 'Brisbane'],
          rows: [
            ['5:30 AM', '10:00 AM', '11:00 AM', '10:00 AM'],
            ['7 AM', '11:30 AM', '12:30 PM', '11:30 AM'],
            ['9 AM', '1:30 PM', '2:30 PM', '1:30 PM'],
            ['11 AM', '3:30 PM', '4:30 PM', '3:30 PM'],
            ['3 PM', '7:30 PM', '8:30 PM', '7:30 PM'],
            ['6 PM', '10:30 PM', '11:30 PM', '10:30 PM'],
            ['8 PM', '12:30 AM +1', '1:30 AM +1', '12:30 AM +1'],
          ],
        },
      },
      {
        h: 'Cricket mornings',
        p: [
          'A Test in Sydney that starts at 10:30 AM local time in January begins at 5:00 AM in India. The same start in Brisbane is 6:00 AM IST, because Queensland does not move its clocks. In Perth, 2 hours 30 minutes ahead of India, it would be 8:00 AM.',
        ],
      },
    ],
  },
  'ist-to-gmt': {
    title: 'IST to GMT Converter: India to UK Time',
    steps: [
      'Type the date and time in India.',
      'Keep "GMT, UTC+0 all year" for forms and flight data, or switch to "London clock" for a call.',
      'Use the "24 hour table for this date" to pick another hour without typing.',
    ],
    more: [
      {
        h: 'IST to GMT and London table',
        table: {
          head: ['India', 'GMT', 'London in summer (BST)'],
          rows: [
            ['12 midnight', '6:30 PM, previous day', '7:30 PM, previous day'],
            ['5:30 AM', '12 midnight', '1:00 AM'],
            ['9 AM', '3:30 AM', '4:30 AM'],
            ['12 noon', '6:30 AM', '7:30 AM'],
            ['3 PM', '9:30 AM', '10:30 AM'],
            ['6 PM', '12:30 PM', '1:30 PM'],
            ['9 PM', '3:30 PM', '4:30 PM'],
            ['11 PM', '5:30 PM', '6:30 PM'],
          ],
        },
      },
      {
        h: 'Good hours for a call to the UK',
        p: [
          'Offices in London open at 9 AM, which is 2:30 PM in India in winter and 1:30 PM in summer. With an Indian day that ends at 6 PM, this leaves 3.5 or 4.5 shared hours. Late October is the time to check your calendar, as British clocks go back on 31 October 2027.',
        ],
      },
    ],
  },
  'ist-to-gst-dubai': {
    title: 'India Time to Dubai Time Converter (IST to GST)',
    steps: [
      'Enter the Indian time, or press "Use current time".',
      'Read the Dubai time on the right. Both sides have only one rule, so there is nothing to choose.',
      'Change the work start and end under "Best meeting hours" for a shorter Friday.',
    ],
    more: [
      {
        h: 'India to Dubai and Riyadh time',
        p: [
          'Riyadh also stands for Doha, Kuwait and Bahrain.',
        ],
        table: {
          head: ['India', 'Dubai, Muscat', 'Riyadh'],
          rows: [
            ['12:30 AM', '11 PM, day before', '10 PM, day before'],
            ['8 AM', '6:30 AM', '5:30 AM'],
            ['9 AM', '7:30 AM', '6:30 AM'],
            ['10:30 AM', '9 AM', '8 AM'],
            ['12 noon', '10:30 AM', '9:30 AM'],
            ['3 PM', '1:30 PM', '12:30 PM'],
            ['6 PM', '4:30 PM', '3:30 PM'],
            ['8 PM', '6:30 PM', '5:30 PM'],
            ['10 PM', '8:30 PM', '7:30 PM'],
          ],
        },
      },
      {
        h: 'Flight times on the ticket',
        p: [
          'Tickets show local time at both ends. A flight that leaves Mumbai at 10 AM and lands in Dubai at 11:45 AM looks like less than two hours. Add the 1 hour 30 minutes and you get 3 hours 15 minutes in the air. On the way back the clock takes those minutes away again.',
        ],
      },
    ],
  },
  'ist-to-sgt': {
    title: 'IST to SGT Converter: India to Singapore Time',
    steps: [
      'Enter the date and time in India.',
      'Read Singapore time beside it. After 9:30 PM IST the date changes there.',
      'Adjust the office hours of both sides and use "Copy meeting window" for the invitation.',
    ],
    more: [
      {
        h: 'India to Singapore and Tokyo time',
        p: [
          'Tokyo and Seoul are one more hour ahead of India.',
        ],
        table: {
          head: ['India', 'Singapore, Hong Kong', 'Tokyo, Seoul'],
          rows: [
            ['6:30 AM', '9 AM', '10 AM'],
            ['8 AM', '10:30 AM', '11:30 AM'],
            ['9 AM', '11:30 AM', '12:30 PM'],
            ['11:30 AM', '2 PM', '3 PM'],
            ['1 PM', '3:30 PM', '4:30 PM'],
            ['3:30 PM', '6 PM', '7 PM'],
            ['6 PM', '8:30 PM', '9:30 PM'],
            ['8 PM', '10:30 PM', '11:30 PM'],
            ['9:30 PM', 'Midnight', '1 AM, next day'],
          ],
        },
      },
      {
        h: 'Real length of a night flight',
        p: [
          'A flight leaves Chennai at 11 PM and lands in Singapore at 5:45 AM. That looks like 6 hours 45 minutes, but 2 hours 30 minutes of it is only the time zone. You are in the air for 4 hours 15 minutes, so plan your sleep for that.',
        ],
      },
    ],
  },
  'pst-to-est': {
    steps: [
      'Type the Los Angeles time and date.',
      'Read New York on the right. The three hour gap needs no choice of season.',
      'See the "24 hour table for this date" for a whole programme or shift plan.',
    ],
    more: [
      {
        h: 'Pacific, Mountain, Central and Eastern time',
        p: [
          'The four main zones of the United States at the same moment.',
        ],
        table: {
          head: ['Los Angeles', 'Denver', 'Chicago', 'New York'],
          rows: [
            ['6 AM', '7 AM', '8 AM', '9 AM'],
            ['9 AM', '10 AM', '11 AM', '12 noon'],
            ['12 noon', '1 PM', '2 PM', '3 PM'],
            ['2 PM', '3 PM', '4 PM', '5 PM'],
            ['5 PM', '6 PM', '7 PM', '8 PM'],
            ['7 PM', '8 PM', '9 PM', '10 PM'],
            ['9 PM', '10 PM', '11 PM', 'Midnight'],
          ],
        },
      },
      {
        h: 'PST, PDT and PT',
        p: [
          'S stands for standard time in winter, D for daylight time in summer. From 14 March to 7 November 2027 the correct names are PDT and EDT. Many people write PST all year, so a July event "at 5 PM PST" nearly always means 5 PM on the clock in California. Writing PT avoids the question.',
        ],
      },
    ],
  },
  'pst-to-ist': {
    steps: [
      'Enter the Pacific date and time from the announcement.',
      'Read the Indian time with its date. From 10:30 AM PST onwards it is after midnight in India.',
      'Use "Copy both times" to post the event without confusion.',
    ],
    more: [
      {
        h: 'PST to IST table',
        p: [
          '+1 is the following day in India.',
        ],
        table: {
          head: ['Los Angeles', 'India in winter (PST)', 'India in summer (PDT)'],
          rows: [
            ['8 AM', '9:30 PM', '8:30 PM'],
            ['9 AM', '10:30 PM', '9:30 PM'],
            ['10 AM', '11:30 PM', '10:30 PM'],
            ['12 noon', '1:30 AM +1', '12:30 AM +1'],
            ['3 PM', '4:30 AM +1', '3:30 AM +1'],
            ['5 PM', '6:30 AM +1', '5:30 AM +1'],
            ['6 PM', '7:30 AM +1', '6:30 AM +1'],
            ['8 PM', '9:30 AM +1', '8:30 AM +1'],
          ],
        },
      },
      {
        h: 'A call that suits both sides',
        p: [
          'Normal office days in California and India never meet. The gentler slots are 6 to 8 PM Pacific, early morning in India, or 7 to 9 AM Pacific, evening in India. Remember the date when you fix an evening slot in California: Thursday 6 PM there is Friday morning in Pune.',
        ],
      },
    ],
  },
  'utc-to-est': {
    steps: [
      'Copy the date and time from the log line into the UTC side.',
      'Check the label on the right: EST or EDT, chosen by that date.',
      'Switch to "Always EST" if another system stores a fixed UTC-5.',
    ],
    more: [
      {
        h: 'UTC to Eastern Time for log entries',
        p: [
          'The same UTC hour on a January and a July day.',
        ],
        table: {
          head: ['UTC', 'New York in January', 'New York in July'],
          rows: [
            ['00:00', '7:00 PM, day before', '8:00 PM, day before'],
            ['02:30', '9:30 PM, day before', '10:30 PM, day before'],
            ['04:30', '11:30 PM, day before', '12:30 AM'],
            ['12:00', '7:00 AM', '8:00 AM'],
            ['13:30', '8:30 AM', '9:30 AM'],
            ['14:00', '9:00 AM', '10:00 AM'],
            ['18:00', '1:00 PM', '2:00 PM'],
            ['20:00', '3:00 PM', '4:00 PM'],
          ],
        },
      },
      {
        h: 'Let the database do it',
        p: [
          'Store UTC and convert when you display. In PostgreSQL, ts AT TIME ZONE \'America/New_York\' picks EST or EDT for each row. Python uses ZoneInfo("America/New_York") for the same job. Subtracting a fixed five hours is wrong for almost eight months of the year.',
        ],
      },
    ],
  },
  'utc-to-ist': {
    steps: [
      'Enter the UTC date and time from the server, or press "Use current time".',
      'Read the Indian time. "next day" appears from 18:30 UTC.',
      'Type an Indian time on the right to find the UTC hour for a cron job.',
    ],
    more: [
      {
        h: 'Cron schedule on a UTC server for Indian time',
        p: [
          'Hours before 5:30 AM IST belong to the day before in UTC, so the weekday field shifts as well.',
        ],
        table: {
          head: ['Run in India at', 'Cron line in UTC'],
          rows: [
            ['Every day, 12 midnight', '30 18 * * *'],
            ['Every day, 6 AM', '30 0 * * *'],
            ['Every day, 10 PM', '30 16 * * *'],
            ['Monday, 12 midnight', '30 18 * * 0'],
            ['Monday to Friday, 10 AM', '30 4 * * 1-5'],
            ['Every hour, on the hour in India', '30 * * * *'],
          ],
        },
      },
      {
        h: 'Finding events in a log',
        p: [
          'A customer reports a failed payment at 11:40 PM on 5 March. In UTC that is 18:10 on 5 March. A failure at 2:15 AM on 6 March is 20:45 on 5 March, so search the file of the previous day.',
        ],
      },
    ],
  },
  'gradient-generator': {
    steps: [
      'Choose Linear, Radial or Conic, or start from one of the Presets.',
      'Click the bar under "Color stops" to add a color, and drag the stops to place them.',
      'Turn the Angle dial, or drag the white dot on the preview for radial and conic types.',
      'Copy the CSS or Tailwind tab, or set Width and Height and press "Download PNG".',
    ],
    faq: [
      { q: 'What does "interpolate in OKLCH" do?', a: 'Browsers normally blend gradient colors in sRGB, which can create grey, muddy midpoints. Interpolating in OKLCH or OKLab blends through perceptually even colors. It is supported in all current browsers; older browsers fall back to the normal gradient.' },
      { q: 'Why do I see stripes in my gradient?', a: 'Screens show 256 steps per channel. Two similar colors over a wide area give each step a visible band. Use colors that differ more, shorten the area or add a little noise over the PNG.' },
    ],
    more: [
      {
        h: 'CSS gradient angles',
        p: [
          'CSS counts clockwise from the top. In a box that is not square, "to bottom right" aims at the corner and differs from 135deg.',
        ],
        table: {
          head: ['Angle', 'Color runs', 'Keyword'],
          rows: [
            ['0deg', 'Upwards', 'to top'],
            ['90deg', 'Left to right', 'to right'],
            ['135deg', 'Down to the right', 'to bottom right, in a square'],
            ['180deg', 'Downwards', 'to bottom, the default'],
            ['270deg', 'Right to left', 'to left'],
          ],
        },
      },
      {
        h: 'Why blue to yellow turns grey',
        p: [
          'Halfway between #0000ff and #ffff00 in sRGB is #808080, a plain grey, since every channel meets in the middle. Two cures work: set Interpolation to "OKLCH (vivid)", which walks through other hues, or add a stop in the middle with the color you want to see there, such as a green.',
        ],
      },
    ],
  },
  'base64': {
    title: 'Base64 Encoder: Text, Image & File to Base64',
    steps: [
      'Choose Text to type or paste, or File to drop a picture, PDF or font.',
      'Tick "URL-safe" for tokens and links, or "Output as data URL" for an image inside HTML or CSS.',
      'Copy the result or download it as a .txt file.',
      'Switch to "Decode Base64" and paste it back if you want to check the round trip.',
    ],
    more: [
      {
        h: 'How Base64 encoding works',
        p: [
          'Three bytes are 24 bits. They are cut into four groups of 6 bits, and each group picks one of 64 characters. When the last bytes do not fill a group of three, = signs show how many are missing.',
        ],
        table: {
          head: ['Input', 'Bytes', 'Base64'],
          rows: [
            ['Man', '3', 'TWFu'],
            ['Ma', '2', 'TWE='],
            ['M', '1', 'TQ=='],
            ['Hi!', '3', 'SGkh'],
            ['₹', '3', '4oK5'],
            ['नमस्ते', '18', '4KSo4KSu4KS44KWN4KSk4KWH'],
          ],
        },
      },
      {
        h: 'When not to embed an image',
        p: [
          'A 3 KB icon becomes 4,096 characters, which is fine inside a style sheet. A 300 KB photo becomes 400 KB of text that the browser cannot cache on its own and must read before it draws the page. Keep photos as files.',
        ],
      },
    ],
  },
  'cron-helper': {
    steps: [
      'Type an expression, or pick one from "Common schedules…".',
      'Change single fields under "Build it field by field" with the quick picks.',
      'Set the time zone of your server under "Next runs".',
      'Read at least five dates in the list before you save the line to the crontab.',
    ],
    faq: [
      { q: 'Does it support seconds?', a: 'Yes. Six-field expressions (seconds first), as used by Spring, Quartz and node-cron, are detected automatically.' },
      { q: 'Which time zone does cron use?', a: 'The one of the server, which is UTC on most cloud machines. A job for 9:30 AM in India then needs 0 4 * * *. Set the server zone here to check the next runs.' },
    ],
    more: [
      {
        h: 'Cron expressions that do not do what they seem to',
        table: {
          head: ['Expression', 'Looks like', 'Really runs'],
          rows: [
            ['* 9 * * *', 'Once at 9', '60 times, every minute from 9:00 to 9:59'],
            ['*/7 * * * *', 'Every 7 minutes', 'At :56 and then again at :00, after 4 minutes'],
            ['*/90 * * * *', 'Every 90 minutes', 'Every hour, at minute 0'],
            ['0 9 1 * 1', 'The 1st, if it is a Monday', 'Every 1st and also every Monday'],
            ['0 0 31 * *', 'End of each month', 'Only in the 7 months with 31 days'],
            ['0 0 * * 7', 'An error', 'Sunday, the same as 0'],
          ],
        },
      },
      {
        h: 'Two more traps in a real crontab',
        p: [
          'A job that works in your terminal may fail in cron, because cron starts with a short PATH and in your home folder. Write full paths such as /usr/bin/python3. A percent sign in the command means a new line, so write \\% in date formats.',
        ],
      },
    ],
  },
  'curl-converter': {
    steps: [
      'Paste the command under "cURL command", including all lines that end with a backslash.',
      'Pick one of the buttons beside "Convert to:" or choose from the Language list.',
      'Read "What this request does" to confirm the address, headers and body.',
      'Copy the code or download it as a file with the right ending.',
    ],
    faq: [
      { q: 'Which curl options are supported?', a: 'Method (-X), headers (-H), all -d/--data variants, --json, -F forms, -u auth, -A, -e, -b cookies, -G, -I, -L, -k, --compressed, --max-time and more. Unknown options are reported.' },
      { q: 'Why does my converted code get a 403 when curl works?', a: 'The server may check the User-Agent, or the cookie has expired since you copied it. Copy a fresh command and compare the headers. Browser code can also be stopped by CORS, which curl does not know.' },
    ],
    more: [
      {
        h: 'curl options in Python requests',
        p: [
          'What each option turns into when you choose Python. Redirects need no argument, because requests follows them by default.',
        ],
        table: {
          head: ['curl', 'Python requests'],
          rows: [
            ['-H "Accept: text/html"', 'headers={...}'],
            ['-d \'{"id": 5}\' with a JSON header', 'json={...}'],
            ['-d "a=1&b=2"', 'data={...}'],
            ['-F "file=@photo.jpg"', 'files=[...]'],
            ['-u user:pass', 'auth=(...)'],
            ['-k', 'verify=False'],
            ['--max-time 10', 'timeout=10'],
          ],
        },
      },
      {
        h: 'Before you run a copied request',
        p: [
          'A command from browser DevTools carries your session cookie and dozens of headers the server ignores. Delete them one by one until the call breaks, and you know what is needed. Never paste the result into a ticket or repository with the Cookie or Authorization line still in it.',
        ],
      },
    ],
  },
  'docker-compose-generator': {
    steps: [
      'Tick the services you need, for example PostgreSQL, Redis and Mailpit.',
      'Under "App image" choose "Build from Dockerfile" or "Use an image", and set the app port.',
      'Decide if "Publish database ports on localhost" is needed for a desktop database client.',
      'Save compose.yaml and .env in one folder, change the passwords and run docker compose up -d.',
    ],
    faq: [
      { q: 'Why does my app connect to "postgres" and not localhost?', a: 'Inside the Compose network each service is reached by its service name. localhost would point to the app’s own container.' },
      { q: 'Do I lose the database when I run docker compose down?', a: 'No, the named volumes stay and are used again next time. Only docker compose down -v deletes them, so treat the -v with care.' },
    ],
    more: [
      {
        h: 'Connection addresses inside Compose',
        p: [
          'The variables this page sets for your app, and the ports you can open in your own browser.',
        ],
        table: {
          head: ['Service', 'Variable', 'Address in the network'],
          rows: [
            ['PostgreSQL', 'DATABASE_URL', 'postgres:5432'],
            ['MySQL', 'DATABASE_URL, or MYSQL_URL beside Postgres', 'mysql:3306'],
            ['MongoDB', 'MONGO_URL', 'mongo:27017'],
            ['Redis', 'REDIS_URL', 'redis:6379'],
            ['RabbitMQ', 'AMQP_URL', 'rabbitmq:5672, admin page localhost:15672'],
            ['Mailpit', 'SMTP_URL', 'mailpit:1025, inbox localhost:8025'],
            ['Adminer', 'none', 'localhost:8081'],
          ],
        },
      },
      {
        h: 'Why start order alone is not enough',
        p: [
          'Without a condition, depends_on only waits until the database container has started, not until it accepts connections. That is why apps crash on the first run and work on the second. With "Health checks and start order" ticked, the file uses service_healthy and your app waits for a real answer.',
        ],
      },
    ],
  },
  'dockerfile-generator': {
    steps: [
      'Choose your Stack and leave the version empty for the suggested one.',
      'Set the package manager, the build output folder and the port your app listens on.',
      'Check the start command. A wrong file name here is the usual reason a container exits at once.',
      'Save Dockerfile and .dockerignore next to your source, then run the build line shown below them.',
    ],
    faq: [
      { q: 'Which files does the build expect?', a: 'A lock file for your package manager, or requirements.txt, go.mod, Cargo.lock, pom.xml or composer.lock. Next.js also needs output: "standalone" in next.config.' },
      { q: 'Why can I not reach the app although the container runs?', a: 'The program probably listens on 127.0.0.1, which is the container itself. Make it listen on 0.0.0.0 and publish the port with -p 3000:3000.' },
    ],
    more: [
      {
        h: 'Base images used for each stack',
        p: [
          'Build tools stay in the first image. Only the second one is shipped.',
        ],
        table: {
          head: ['Stack', 'Build image', 'Final image'],
          rows: [
            ['Node.js', 'node:24-alpine', 'node:24-alpine'],
            ['Front-end build', 'node:24-alpine', 'nginx:stable-alpine'],
            ['Python', 'none', 'python:3.14-slim'],
            ['Go', 'golang:1-alpine', 'distroless static'],
            ['Rust', 'rust:1-bookworm', 'distroless cc'],
            ['Java', 'maven with Temurin 21', 'eclipse-temurin:21-jre'],
            ['.NET', 'dotnet sdk 10.0', 'dotnet aspnet 10.0'],
            ['PHP', 'composer:2', 'php:8.4-apache'],
          ],
        },
      },
      {
        h: 'No shell in a distroless image',
        p: [
          'The Go and Rust images contain your program and almost nothing else. docker exec with sh fails there, because sh does not exist. Read docker logs instead, or build a debug version on alpine when you have to look inside.',
        ],
      },
    ],
  },
  'editorconfig-generator': {
    steps: [
      'Choose Spaces or Tabs and the indent size.',
      'Set "Line endings". LF is the safe choice when Windows and Linux users share a repository.',
      'Tick the special cases your project has, such as "Python: 4 spaces".',
      'Save the text as .editorconfig in the top folder of the repository.',
    ],
    faq: [
      { q: 'Do I need a plugin?', a: 'JetBrains IDEs, Visual Studio, Neovim and GitHub read the file on their own. VS Code needs the EditorConfig extension.' },
      { q: 'Will it change my existing files?', a: 'Not by itself. The rules apply to what you type and to files you save. To change old code in one go, run a formatter such as Prettier or Black, and commit that separately.' },
    ],
    more: [
      {
        h: 'EditorConfig settings and what they do',
        table: {
          head: ['Line in the file', 'Effect'],
          rows: [
            ['root = true', 'Stops the search in parent folders'],
            ['[*]', 'Applies to every file'],
            ['[*.py]', 'Applies to Python files only'],
            ['indent_size = 2', 'Two spaces per level'],
            ['end_of_line = lf', 'No Windows line breaks'],
            ['insert_final_newline = true', 'Adds the last line break on save'],
            ['trim_trailing_whitespace = false', 'Keeps the two spaces that mean a line break in Markdown'],
          ],
        },
      },
      {
        h: 'Which rule wins',
        p: [
          'The file is read from top to bottom, and a later section overrides an earlier one. That is why [*] stands first and [*.py] below it. A second .editorconfig in a subfolder wins over the one at the top, which helps when a repository contains a folder of code from someone else.',
        ],
      },
    ],
  },
  'github-actions-generator': {
    steps: [
      'Choose the Workflow: tests for one of five languages, a Docker image or GitHub Pages.',
      'Enter the branches, and leave "Versions to test" empty for the suggested ones.',
      'Tick pull requests, manual runs and the lint or build steps you have.',
      'Save the file under .github/workflows in the repository and push it.',
    ],
    faq: [
      { q: 'Are the action versions up to date?', a: 'The file uses major version tags that work together. Check the action’s page for a newer major, or let Dependabot open pull requests for updates.' },
      { q: 'Why does my scheduled workflow not start?', a: 'GitHub reads the schedule only from the default branch, and the time is in UTC. At busy hours a run can start late. In public repositories, schedules are switched off after 60 days without activity.' },
    ],
    more: [
      {
        h: 'What each workflow runs',
        p: [
          'These commands have to work on your own machine first.',
        ],
        table: {
          head: ['Workflow', 'Lint', 'Test'],
          rows: [
            ['Node.js', 'npm run lint', 'npm test'],
            ['Python', 'ruff check .', 'pytest'],
            ['Go', 'go vet ./...', 'go test -race ./...'],
            ['Java', 'mvn validate', 'mvn verify'],
            ['Rust', 'cargo clippy, cargo fmt', 'cargo test --all'],
          ],
        },
      },
      {
        h: 'Limits of a pull request run',
        p: [
          'Pull requests from a fork do not receive your secrets, so a job that needs an API key fails there and works on your own branch. The Docker workflow of this page avoids the problem: on a pull request it builds the image but skips the login and the push.',
        ],
      },
    ],
  },
  'kubernetes-yaml-generator': {
    steps: [
      'Enter the app name, the container image with a fixed tag and the container port.',
      'Set CPU and memory, and the health check path your app answers on.',
      'List secret names without values, then choose the Service type and Ingress host.',
      'Save k8s.yaml and run the commands from apply.sh in order.',
    ],
    faq: [
      { q: 'Why does my pod fail with "container has runAsNonRoot"?', a: 'The image runs as root. Add a numeric USER line to the Dockerfile, for example USER 1000, or turn off the restricted security context.' },
      { q: 'What is the difference between port and targetPort?', a: 'port is where the Service listens inside the cluster, 80 in this file. targetPort is the port of your container. Here it is written as the name http, so it follows the container port you enter.' },
    ],
    more: [
      {
        h: 'CPU and memory units in Kubernetes',
        table: {
          head: ['Value', 'Meaning'],
          rows: [
            ['100m', 'A tenth of one CPU core'],
            ['0.5 or 500m', 'Half a core'],
            ['128Mi', '134,217,728 bytes'],
            ['128M', '128,000,000 bytes, about 5% less'],
            ['Request', 'Reserved, used to choose a node'],
            ['Memory limit', 'The container is killed above it'],
            ['CPU limit', 'The container is slowed down, not killed'],
          ],
        },
      },
      {
        h: 'Two probes, two jobs',
        p: [
          'The readiness probe decides if a pod gets traffic. The liveness probe decides if it is restarted. This page points both at the same path, which suits small apps. If your health page also checks the database, give liveness a simpler path. Otherwise a short database outage restarts every pod at once and makes things worse.',
        ],
      },
    ],
  },
  'nginx-config-generator': {
    steps: [
      'Choose the "Site type" and type the bare domain without https.',
      'Fill in "App address" for a proxy, or "Web root" for files.',
      'Set HTTPS, the www rule, "Max upload size" and an optional rate limit.',
      'Follow install-steps.sh: certificate first, then the site file, then nginx -t.',
    ],
    faq: [
      { q: 'nginx says "unknown directive http2". What now?', a: 'The separate "http2 on" directive was added in nginx 1.25.1. On older versions, turn off HTTP/2 here and write listen 443 ssl http2 instead.' },
      { q: 'Should I turn on the HSTS header?', a: 'Only when HTTPS works on the site for good. Browsers then refuse plain HTTP for one year, so an expired certificate locks visitors out until you renew it.' },
    ],
    more: [
      {
        h: 'try_files for static sites, React and WordPress',
        p: [
          'This one line decides what happens when a visitor opens an address that is not a file.',
        ],
        table: {
          head: ['Site type', 'Last part of try_files', 'Unknown address'],
          rows: [
            ['Static files', '=404', 'Shows a 404 page'],
            ['Single-page app', '/index.html', 'The app router handles it'],
            ['PHP-FPM', '/index.php?$query_string', 'WordPress or Laravel handles it'],
          ],
        },
      },
      {
        h: 'Nginx errors and the usual cause',
        table: {
          head: ['Error', 'Look at'],
          rows: [
            ['502 Bad Gateway', 'App not running, or wrong port or PHP socket'],
            ['504 Gateway Timeout', 'App slower than proxy_read_timeout, 60 seconds here'],
            ['413 Request Entity Too Large', 'Raise "Max upload size (MB)"'],
            ['403 Forbidden', 'No index file, or nginx may not read the folder'],
          ],
        },
      },
    ],
  },
  'systemd-service-generator': {
    steps: [
      'Enter the service name and the command with its full path, such as /usr/bin/node.',
      'Set the working directory, the user and the environment variables.',
      'Choose "As a long-running service" or "On a schedule" and fill in the restart or calendar field.',
      'Copy the files to the server and run the lines of install.sh.',
    ],
    faq: [
      { q: 'My service cannot write files. Why?', a: 'The sandbox makes the file system read-only. List the folders your program writes to under "Writable folders", or turn the sandbox off to confirm the cause.' },
      { q: 'How do I see the output of my service?', a: 'Run journalctl -u with the service name, and add -f to follow new lines or --since today for this day only. Everything the program prints ends up there.' },
    ],
    more: [
      {
        h: 'systemd OnCalendar compared with cron',
        p: [
          'For the "Custom OnCalendar" field. Test a line with systemd-analyze calendar before you use it.',
        ],
        table: {
          head: ['When', 'OnCalendar', 'cron'],
          rows: [
            ['Every 15 minutes', '*:0/15', '*/15 * * * *'],
            ['Daily at 02:30', '*-*-* 02:30:00', '30 2 * * *'],
            ['Weekdays at 09:00', 'Mon..Fri *-*-* 09:00:00', '0 9 * * 1-5'],
            ['First of the month', '*-*-01 00:00:00', '0 0 1 * *'],
            ['Sundays at 18:00', 'Sun *-*-* 18:00:00', '0 18 * * 0'],
          ],
        },
      },
      {
        h: 'What a failed start usually means',
        p: [
          'status=203/EXEC says that systemd cannot run the file: the path is wrong or it is not executable. status=217/USER means the user does not exist. "Start request repeated too quickly" means the program crashed several times in a row, so read its own error a few lines higher in the log.',
        ],
      },
    ],
  },
  'adler32-calculator': {
    steps: [
      'Type text, or choose a file of any size.',
      'Read the Adler-32 value in the table as hex and as a decimal number.',
      'Paste a known value under "Expected checksum" and look for the match badge.',
    ],
    faq: [
      { q: 'When should I use Adler-32 instead of CRC-32?', a: 'Mostly when a format such as zlib requires it. For short messages CRC-32 catches more errors, since the Adler-32 sums stay small when there is little data.' },
      { q: 'Why is the checksum of an empty file 1 and not 0?', a: 'Because sum A starts at 1. This way even a run of zero bytes changes the result with its length, which a sum starting at 0 would miss.' },
    ],
    more: [
      {
        h: 'Adler-32 worked out by hand',
        p: [
          'Take the text abc, with the byte values 97, 98 and 99. Sum A starts at 1 and adds each byte: 98, 196, 295. Sum B starts at 0 and adds A after every step: 98, 294, 589. In hex, A is 0127 and B is 024D. Put B in front of A and you get 024D0127. For longer data both sums are taken modulo 65521, the largest prime below 65536.',
        ],
      },
      {
        h: 'Test values for your own code',
        p: [
          'Compare these four before you test larger files. If only long input fails, look at the modulo step. If the first row is wrong, sum A does not start at 1. Swapped halves point to a byte order mistake.',
        ],
        table: {
          head: ['Input', 'Adler-32'],
          rows: [
            ['empty', '00000001'],
            ['a', '00620062'],
            ['abc', '024D0127'],
            ['Wikipedia', '11E60398'],
          ],
        },
      },
    ],
  },
  'base58-encoder': {
    steps: [
      'Choose Encode or Decode.',
      'Set the "Bytes format" to Hex for keys and hashes, or Text for words.',
      'Pick the alphabet: Bitcoin, Flickr or Ripple.',
      'Tick Base58Check when a checksum has to be added or tested.',
    ],
    faq: [
      { q: 'How do I decode a Bitcoin address?', a: 'Choose Decode, set the bytes format to Hex and turn on Base58Check. The first byte of the result is the version and the other 20 bytes are the hash.' },
      { q: 'Why do Bitcoin addresses start with 1 or 3?', a: 'The first byte is a version number. Version 0 always turns into a leading 1, and version 5, used for script addresses, gives a 3. Addresses that start with bc1 use another encoding called Bech32.' },
    ],
    more: [
      {
        h: 'Base58 examples',
        p: [
          'Try these to see how the length changes. Twelve bytes need 17 characters here, while Base64 takes 16. The last two rows show zero bytes turning into the character 1.',
        ],
        table: {
          head: ['Input', 'Format', 'Base58, Bitcoin alphabet'],
          rows: [
            ['a', 'Text', '2g'],
            ['India', 'Text', '9HWTxbJ'],
            ['Hello World!', 'Text', '2NEpo7TZRRrLZSi2U'],
            ['00', 'Hex', '1'],
            ['000001', 'Hex', '112'],
          ],
        },
      },
      {
        h: 'How the conversion works',
        p: [
          'The bytes are read as one big number and divided by 58 again and again. Each remainder picks a character. Zero bytes at the front would vanish in a number, so each one is written as the character 1. Unlike Base64, the text has no fixed group size, and long input gets slow. That is why it is used for short keys and not for files.',
        ],
      },
    ],
  },
  'base62-encoder': {
    steps: [
      'Choose "Numbers (one per line)" for database IDs, or "Text or bytes" for other data.',
      'Paste the values and pick Encode or Decode.',
      'Set the Alphabet to the order your program uses.',
      'Convert one known pair first to be sure the order is right.',
    ],
    faq: [
      { q: 'Why do I get a different code than my library?', a: 'Libraries disagree on whether uppercase or lowercase letters come first. Switch the alphabet option to match yours.' },
      { q: 'Does Base62 hide my database IDs?', a: 'No. Anyone can decode the code and try the next number. Use random codes, or check the permission on every request, if the order of the records should stay private.' },
    ],
    more: [
      {
        h: 'How many short links fit in N characters',
        p: [
          '62 to the power of the length. A counter needs one more character only when a row is full. A shop with ten thousand products is fine with three characters.',
        ],
        table: {
          head: ['Length', 'Possible codes'],
          rows: [
            ['3', '238,328'],
            ['4', '14,776,336'],
            ['5', '916,132,832'],
            ['6', '56,800,235,584'],
            ['7', '3,521,614,606,208'],
          ],
        },
      },
      {
        h: 'Base62 examples',
        p: [
          'With the alphabet 0-9 A-Z a-z. Short codes for small numbers look like a mistake but are correct. Fill them up with zeros on the left if all your codes should have the same length, since 000z still decodes to 61.',
        ],
        table: {
          head: ['Number', 'Code'],
          rows: [
            ['61', 'z'],
            ['62', '10'],
            ['125', '21'],
            ['1,000', 'G8'],
            ['1,000,000', '4C92'],
            ['1,234,567,890', '1LY7VK'],
          ],
        },
      },
    ],
  },
  'base85-encoder': {
    steps: [
      'Pick Encode or Decode and the Variant your file format or program expects.',
      'Set the "Bytes format" to Hex if your data is not text.',
      'For PDF and PostScript, tick "Add <~ ~> markers".',
      'Compare "Input length" and "Output length" to see the overhead.',
    ],
    faq: [
      { q: 'Why does Z85 refuse my text?', a: 'Z85 has no padding, so its input must be a multiple of 4 bytes long. Pad the data yourself or choose Ascii85, which handles any length.' },
      { q: 'What does a single z mean in Ascii85?', a: 'Four zero bytes. Ascii85 writes them as z instead of !!!!!, which shortens empty areas in a PDF. Z85 and the Git version do not have this shortcut.' },
    ],
    more: [
      {
        h: 'The same text in Base64 and three kinds of Base85',
        p: [
          'Hello World! is 12 bytes. The variants give the same length but different characters, so a decoder set to the wrong one returns nonsense or an error.',
        ],
        table: {
          head: ['Encoding', 'Result', 'Length'],
          rows: [
            ['Base64', 'SGVsbG8gV29ybGQh', '16'],
            ['Ascii85', '87cURD]i,"Ebo80', '15'],
            ['Z85', 'nm=QNzY&b1A+]nf', '15'],
            ['Base85, Git and Python', 'NM&qnZy;B1a%^NF', '15'],
          ],
        },
      },
      {
        h: 'Characters to watch',
        p: [
          'Ascii85 contains quotes and the backslash, so it breaks inside a program string or JSON. Z85 was designed without them and can be pasted into source code. Neither belongs in a URL, because both use characters such as # and ?. For links take URL-safe Base64.',
        ],
      },
    ],
  },
  'crc32-calculator': {
    steps: [
      'Paste text, or drop the file you downloaded.',
      'Enter the published value under "Expected checksum". Upper case, 0x and decimal all work.',
      'Read which of the six variants matches, or that none does.',
    ],
    faq: [
      { q: 'Is CRC-32 safe for passwords or signatures?', a: 'No. It only detects accidental errors. Anyone can create data with a chosen CRC, so use SHA-256 when tampering matters.' },
      { q: 'How likely are two files with the same CRC-32?', a: 'There are about 4.3 billion values. Two random files match by chance once in that many pairs, but in a collection of roughly 77,000 files the chance of some match is already one half. Do not use it to find duplicates.' },
    ],
    more: [
      {
        h: 'CRC-32 check values for 123456789',
        p: [
          'Programmers test an implementation with this input. If your code gives one of the other rows, you have the right idea and the wrong variant. Upper and lower case hex mean the same.',
        ],
        table: {
          head: ['Variant', 'Result'],
          rows: [
            ['CRC-32', 'cbf43926'],
            ['CRC-32C', 'e3069283'],
            ['CRC-32/BZIP2', 'fc891918'],
            ['CRC-32/MPEG-2', '0376e6e7'],
            ['CRC-32/CKSUM', '377a6011'],
            ['CRC-32/JAMCRC', '340bc6d9'],
          ],
        },
      },
      {
        h: 'A hidden line break changes everything',
        p: [
          'The word hello gives 3610a686. In a terminal, echo hello adds a line break, and the CRC-32 becomes 363a3020. Use printf or echo -n for the same bytes as in the box above. Windows line endings, a BOM at the start of a file or another text encoding cause the same surprise.',
        ],
      },
    ],
  },
  'punycode-converter': {
    steps: [
      'Paste domains, email addresses or URLs, one per line.',
      'Choose "Unicode to Punycode" for DNS and hosting panels, or "Punycode to Unicode" to read an xn-- name.',
      'Copy the list. Lines that needed no change come back as they were.',
    ],
    faq: [
      { q: 'How does this help me spot phishing links?', a: 'Attackers register names with letters that look like Latin ones. Convert a suspicious address to Punycode: if a familiar name turns into xn--something, it is not the site it pretends to be.' },
      { q: 'Which form do I enter when I buy a Hindi domain?', a: 'Most registrars accept the Hindi spelling and convert it themselves. For DNS records, certificates and server files use the xn-- form, because many of these tools only accept ASCII.' },
    ],
    more: [
      {
        h: 'Punycode examples',
        p: [
          'The last row shows a real trick. Its first letter is Cyrillic and looks like a Latin a, so only the DNS form gives it away.',
        ],
        table: {
          head: ['Domain', 'In DNS'],
          rows: [
            ['münchen.de', 'xn--mnchen-3ya.de'],
            ['café.example', 'xn--caf-dma.example'],
            ['भारत.भारत', 'xn--h2brj9c.xn--h2brj9c'],
            ['例え.jp', 'xn--r8jz45g.jp'],
            ['аpple.com with a Cyrillic а', 'xn--pple-43d.com'],
          ],
        },
      },
      {
        h: 'How to read an xn-- name',
        p: [
          'The part after xn-- begins with the plain letters of the name. Behind the last hyphen comes a code that says which special letters are missing and where they go. In mnchen-3ya the code 3ya puts ü after the m. Names without any Latin letter, like those in Devanagari, consist of the code alone. A label may have 63 characters in this form, so long Hindi names reach the limit early.',
        ],
      },
    ],
  },
  'ai-image-upscaler': {
    steps: [
      'Drop a photo and check "Starting size" and "Result size".',
      'Under Enlarge choose 2×, or "4× and clean up" for a blurry or heavily compressed picture.',
      'Lower "Longest side before upscaling" if the rough time is too long for your device.',
      'Press "Upscale photo", move the compare slider and download PNG or JPG.',
    ],
  },
  'ai-keyword-extractor': {
    steps: [
      'Paste the article, script or notes. The first list appears without any download.',
      'Set "Longest phrase" and how many keywords you want.',
      'Press "Improve ranking with AI" to sort them by the meaning of the whole text.',
      'Use "Copy list" for tags, "Copy hashtags" for social posts or CSV for a sheet.',
    ],
  },
  'ai-semantic-search': {
    steps: [
      'Paste your text or press "Open a text or CSV file".',
      'Set "Search in" to Lines for a list, or to "Passages of a document" for a long text.',
      'Choose the larger model if the text is in Hindi or mixed languages.',
      'Describe what you look for in your own words and press Search.',
    ],
  },
  'ai-text-similarity': {
    steps: [
      'Paste the two versions under "First text" and "Second text".',
      'Choose the English model, or the larger one to compare a text with its translation.',
      'Press Compare and read "Similarity in meaning" next to "Shared words".',
      'Check the closest sentences and the lists of what appears on one side only.',
    ],
  },
  'ai-subtitle-generator': {
    steps: [
      'Drop the video or audio file and choose the "Spoken language".',
      'Set Output to "Same language" or "Translate to English", and pick the Quality.',
      'Adjust "Letters per line" and "Lines per subtitle", then press "Generate subtitles".',
      'Correct names while the video plays and save SRT or VTT.',
    ],
  },
  'ai-name-extractor': {
    steps: [
      'Paste an English text and press "Find names".',
      'Check the highlighted text for names that were missed or marked wrongly.',
      'Copy the people, places or organisations from their own lists, or save all as CSV.',
      'Take the version from "Text with names replaced" before you share the text.',
    ],
  },
  'ai-question-answer': {
    steps: [
      'Paste the document in English under "Document (English)".',
      'Ask for one fact: who, when, where or how many.',
      'Press "Find the answer" and read the passage around it.',
      'Look at "Other possible answer" when the first one does not fit.',
    ],
  },
  'ai-sentiment-analyzer': {
    steps: [
      'Paste the reviews, one per line.',
      'Pick the language model, and set "Rate each" to Line, Sentence or "Whole text".',
      'Press Analyse and look at the overall mood and the counts.',
      'Download the CSV and sort it by the negative column to answer the worst reviews first.',
    ],
  },
  'ai-text-classifier': {
    steps: [
      'Write your own labels, separated by commas, such as billing, delivery, praise.',
      'Paste the texts and keep "Treat every line as a separate text" ticked for a list.',
      'Tick "A text can have several labels" if one message may cover two subjects.',
      'Press "Sort into labels" and check the uncertain rows before you use the CSV.',
    ],
  },
  'ai-text-summarizer': {
    steps: [
      'Paste the article or report. "Key sentences" gives a summary straight away.',
      'Set Length to Short, Medium or Long, and tick "Bullet points" for a list.',
      'For new wording choose an "AI rewrite" model and press "Summarise with AI".',
      'Compare names and numbers with the original before you copy the summary.',
    ],
  },
  'ai-translator': {
    steps: [
      'Choose the languages under From and To, or press Swap to turn them round.',
      'Paste the text with its line breaks.',
      'Press Translate. The first run for a language pair downloads its model.',
      'Edit the translation and copy it or save it as translation.txt.',
    ],
  },
  'ai-depth-map': {
    steps: [
      'Drop a photo with a clear front and back, such as a street or a table.',
      'Press "Create depth map".',
      'Switch Result between Greyscale, "Heat map" and "Blur background".',
      'Tick "Invert (near is dark)" if your 3D program expects it, then press "Download PNG".',
    ],
  },
  'ai-image-captioner': {
    steps: [
      'Drop one or more photos.',
      'Choose "Plain sentence" or "Alt text (short, no full stop)" under Style and start.',
      'Correct each caption, above all names, places and text in the picture.',
      'Use "Copy HTML" for a ready img tag, or "Download all as CSV" for a whole folder.',
    ],
  },
  'ai-image-classifier': {
    steps: [
      'Drop a set of photos, best with one main subject in each.',
      'Pick ResNet-50 for speed or "ViT Base" for a second opinion.',
      'Set how many suggestions you want per photo and press Classify.',
      'Save the labels with "Download all as CSV".',
    ],
  },
  'ai-object-detector': {
    steps: [
      'Drop a photo and choose the Accurate or the Fast model.',
      'Press "Find objects".',
      'Move "Minimum confidence" until only the boxes you trust are left.',
      'Download the marked image, or the list with pixel positions.',
    ],
  },
  'break-even-calculator': {
    steps: [
      'Enter "Fixed costs (per period)" for one month: rent, salaries, software.',
      'Add the "Price per unit" and the "Variable cost per unit".',
      'Type a target profit to see the units needed for that as well.',
      'Compare the break-even point with what you sell in a normal month.',
    ],
  },
  'customer-lifetime-value': {
    steps: [
      'Enter the average order value and the purchases per customer per year.',
      'Add the gross margin, not the net margin.',
      'Under "Life by" choose years, or the share of customers lost per year.',
      'Fill in the acquisition cost and check "CLV : CAC" and "CAC payback".',
    ],
  },
  'discount-margin-impact': {
    steps: [
      'Enter the current price and the cost per unit.',
      'Add the units you sell now in a week or month.',
      'Type the planned discount in percent.',
      'Look at "Units needed" and ask yourself if the offer can really bring that many.',
    ],
  },
  'markup-calculator': {
    steps: [
      'Set Calculate to "Selling price" or "Markup %".',
      'Enter the cost, then the markup or the price.',
      'Read the gross margin beside it before you talk to a buyer who thinks in margins.',
    ],
  },
  'payback-period-calculator': {
    steps: [
      'Enter the initial investment.',
      'Choose "Same each year" with a growth rate, or "Year by year" and one amount per line.',
      'Set the discount rate to what your money would earn elsewhere.',
      'Compare the payback period with the life of the machine and check the NPV.',
    ],
  },
  'pricing-calculator': {
    steps: [
      'Enter materials, labour and overhead for one unit.',
      'Choose "Target margin" or Markup and type the percentage.',
      'Add the marketplace fee, the fixed fee per sale and tax.',
      'Read the recommended price and compare it with the competitor price.',
    ],
  },
  'profit-margin': {
    steps: [
      'Under "I know", choose the two figures you have.',
      'Enter the cost, price or margin that the form then asks for.',
      'Add "Units sold" to see the profit of the whole batch.',
    ],
  },
  'revenue-calculator': {
    steps: [
      'Choose "Revenue growth", or "Customers × price" for a subscription.',
      'Enter the starting month and the growth, or the new customers and the churn.',
      'Set the "Months to project".',
      'Read the final month and, for subscriptions, "Steady-state customers", where growth stops.',
    ],
  },
  'conversion-rate': {
    steps: [
      'Enter visitors and conversions for the same period and the same page.',
      'Add the average order value to see the revenue per visitor.',
      'Type a target rate to learn how many more conversions it would mean.',
    ],
  },
  'roas-calculator': {
    steps: [
      'Enter the ad spend and the revenue that the ads brought.',
      'Fill in the gross margin, or the result says nothing about profit.',
      'Compare ROAS with "Break-even ROAS" and read "Profit after ad spend".',
    ],
  },
  'clothing-size-converter': {
    steps: [
      'Choose the Garment, for example "Women: jeans and trousers".',
      'Pick the size system you know and then your size.',
      'Or type your bust, waist, chest or neck in cm or inches to get the smallest size that fits.',
      'Compare the marked row with the size guide of the shop.',
    ],
  },
  'paper-size-reference': {
    steps: [
      'Set the Unit, and the DPI if you need pixels.',
      'Pick two sheets under "Compare two sizes" to see them on top of each other.',
      'Read "Print scale to fit" for the percentage to enter in the print window.',
      'Search the full list by name or use, such as passport or legal.',
    ],
  },
  'shoe-size-converter': {
    steps: [
      'Choose Men, Women or Kids.',
      'Select the "Size system you know" and your size.',
      'For a new pair, measure your foot from heel to longest toe and type the length.',
      'Check the foot length in cm with the chart of the brand.',
    ],
  },
  'acre-to-sqft': {
    steps: [
      'Enter the acres, for example 0.25 for a quarter.',
      'Read square feet, or "Square yards (gaj)" for north Indian plots.',
      'Divide the result by the size of one plot, after taking off the land for roads.',
    ],
  },
  'cm-to-inches': {
    steps: [
      'Type the length in centimetres.',
      'Take the decimal for a form and "Nearest 1/16 in" for a tape measure.',
      'Read "Feet and inches" for anything longer than a metre.',
    ],
  },
  'cups-to-grams': {
    steps: [
      'Select the Ingredient first, since flour and sugar weigh very different amounts.',
      'Choose the US or the metric cup.',
      'Enter the cups, for example 1 1/2, and weigh the grams shown.',
    ],
  },
  'grams-to-cups': {
    steps: [
      'Pick the Ingredient and the "Cup size".',
      'Enter the grams from the recipe.',
      'Fill the "Nearest 1/8 cup", or count tablespoons for small amounts.',
    ],
  },
  'hp-to-kw': {
    steps: [
      'Choose the "Horsepower type" that fits: mechanical, metric PS or electric motor.',
      'Enter the hp from the brochure or plate.',
      'Read kW above and Watts below for cable and inverter sizing.',
    ],
  },
  'kg-to-lbs': {
    steps: [
      'Enter kilograms, such as 23 for a checked bag.',
      'Read pounds, or "Pounds and ounces" for a baby.',
      'Type pounds on the right to check the weights in a gym abroad.',
    ],
  },
  'kg-to-stone': {
    steps: [
      'Type your weight in kilograms.',
      'Read "Stone and pounds", which is what a British form or friend expects.',
      'Enter stone with a decimal on the right to go back.',
    ],
  },
  'lbs-to-kg': {
    steps: [
      'Enter pounds from the dumbbell, parcel or label.',
      'Read kilograms, or Grams for light items.',
      'Set Rounding to 1 decimal for body weight.',
    ],
  },
  'ounces-to-grams': {
    steps: [
      'Enter ounces as a decimal or fraction, such as 3 1/2.',
      'Set Rounding to "Whole number", because a kitchen scale needs no decimals.',
      'Use "Pounds and ounces" when the packet mixes both.',
    ],
  },
  'ounces-to-ml': {
    steps: [
      'Choose the US, the UK or the nutrition label ounce under "Fluid ounce".',
      'Type the fluid ounces from the bottle or recipe.',
      'Read millilitres, or "US cups" for baking.',
    ],
  },
  'sqft-to-sqm': {
    steps: [
      'Enter the square feet from the listing.',
      'Read square metres for the agreement and "Square yards (gaj)" for a plot.',
      'Type square metres on the right to check a figure from the builder.',
    ],
  },
  'stone-to-kg': {
    steps: [
      'Enter the stone. For 11 st 7 lb type 11.5, or 11 1/2.',
      'Check "Stone and pounds" to see that the entry is what you meant.',
      'Read the kilograms.',
    ],
  },
  'est-to-gmt': {
    steps: [
      'Enter the New York date and time.',
      'Choose "GMT, UTC+0 all year" or the London clock on the right.',
      'Read the note about the next clock change if the meeting repeats every week.',
    ],
  },
  'ist-to-cet': {
    steps: [
      'Enter the Indian date and time.',
      'Read Berlin time, marked CET or CEST for that date.',
      'Set both working days under "Best meeting hours" to find the shared part of the afternoon.',
    ],
  },
  'ist-to-cst': {
    steps: [
      'Enter the time in India.',
      'Choose the Chicago clock, or "China Standard Time, UTC+8" if CST means Beijing.',
      'Check if the American result says "previous day".',
    ],
  },
  'ist-to-est': {
    steps: [
      'Type the Indian date and time.',
      'Read New York time and the note that says EST or EDT.',
      'Look for a slot in the "24 hour table for this date" that is before midnight here.',
    ],
  },
  'ist-to-pst': {
    steps: [
      'Enter the Indian time, for example 9 PM.',
      'Read the Los Angeles time and mind the "previous day" mark.',
      'Copy both times into the invitation, so nobody has to calculate.',
    ],
  },
  'json-formatter': {
    steps: [
      'Paste JSON into Input or open a .json file.',
      'Choose the Indentation and, if you like, "Sort keys A → Z".',
      'If there is an error, press "Go to error" or "Repair automatically".',
      'Look through the Tree tab, then copy or download the output.',
    ],
  },
  'aspect-ratio': {
    steps: [
      'Enter the original width and height, or choose a preset ratio.',
      'Under "Resize by" pick "New width" or "New height" and type the size.',
      'Read the other side and the CSS line, or save the table of sizes as CSV.',
    ],
  },
  'background-generator': {
    steps: [
      'Pick a Style and set two to four colors.',
      'Drag Variation until you like the shape, then adjust Amount and Softness.',
      'Add a little Grain or Vignette.',
      'Choose the size of your screen or banner and press Download.',
    ],
  },
  'border-radius': {
    steps: [
      'Choose Corners for normal cards or "Blob (8 values)" for organic shapes.',
      'Move the sliders, or drag the eight handles on the preview.',
      'Set the preview width and height close to your real element, since % depends on it.',
      'Copy the CSS or the Tailwind class.',
    ],
  },
  'clamp-generator': {
    steps: [
      'Pick the CSS property, such as font-size or padding.',
      'Enter the minimum and maximum size in px.',
      'Set the two screen widths between which it should grow.',
      'Move "Simulated viewport width" to test it, then copy the line.',
    ],
  },
  'color-name-finder': {
    steps: [
      'Pick a color, or paste a HEX, RGB or HSL value.',
      'Read the closest name and the difference score of the next ones.',
      'Switch to "CSS names only" when the name has to work in a style sheet.',
      'Search the list by word, such as teal, to go from a name to its code.',
    ],
  },
  'color-tools': {
    steps: [
      'Paste a color code, use the picker or press Eyedropper to take a color from the screen.',
      'Copy the format you need under "Color codes".',
      'Click through "Tints & shades" and Harmonies to build a small palette.',
    ],
  },
  'contrast-checker': {
    steps: [
      'Enter the text color and the background color.',
      'Check the pass or fail marks for normal text, large text and interface parts.',
      'Press Use on one of the Suggestions if the pair fails.',
      'Type your own heading in the preview to judge it by eye.',
    ],
  },
} satisfies SeoFile;
