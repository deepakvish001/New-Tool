import type { SeoFile } from './types';

export default {
  // ---------------------------------------------------------------- documents
  'receipt-generator': {
    about:
      'Use this after money has changed hands: a deposit, a tuition fee, a repair job, a month of rent. The page carries a green PAID stamp, and "Received from", the payment date and the payment method (cash, card, bank transfer, UPI, cheque) sit at the top. List what was paid for, apply tax or a discount if there was one, and the amount received is totalled for you. For money that is still owed, make an invoice or a bill instead, because the stamp cannot be switched off.',
    steps: [
      'Fill in your name or shop under "From" and the payer under "Received from".',
      'Set the payment date and pick the payment method.',
      'List what the money was for with quantity and unit price. Set Tax to "No tax" if none applies.',
      'Check the preview, then press Download PDF or Print.',
    ],
  },
  'quote-generator': {
    title: 'Quotation Maker: Price Quotes & Estimates',
    about:
      'A quote tells a customer what a job will cost before they say yes. This one adds a "Valid until" date, set 30 days ahead by default, so an old price cannot come back months later, and a line where the customer signs to accept. The sample terms ask for a 50% deposit. Change them to match how you really work before you send anything. If the client accepts, make an invoice with the same items.',
    steps: [
      'Enter your details and the client under "Quote for".',
      'Add each part of the job with quantity and unit price, then set tax and any discount.',
      'Check the "Valid until" date and rewrite the sample terms in your own words.',
      'Download the PDF and send it. The customer signs on the "Accepted by" line.',
    ],
  },
  'bill-generator': {
    title: 'Bill Maker: Cash Memo & Shop Bill PDF',
    about:
      'Made for a counter sale or a small job where a full invoice would be too much. Type the customer name, the items and the prices, and the bill shows the subtotal, tax, amount paid and balance left, with room for a signature. The amount in words is the total, or the balance if part has been paid. Set Currency to INR for rupees with lakh commas. Two things to know: rupee amounts print as "Rs." in the PDF, and Hindi or other Indian scripts may come out blank there, so write names in English letters.',
    steps: [
      'Choose INR or another currency, then fill in your shop under "From" and the customer.',
      'Add items with quantity and unit price. Pick one tax rate, a rate per line or no tax.',
      'If the customer paid only part, enter it in "Amount paid" and the balance appears.',
      'Press Print for a paper copy or Download PDF to send it.',
    ],
  },
  'expense-report': {
    title: 'Expense Claim & Reimbursement Form PDF',
    about:
      'Back from a work trip? Enter each bill with its date, a category such as Travel, Meals or Lodging, a short description and the amount. If your employer gave you cash in advance, type it in "Less advance received" and the report shows what is still to be reimbursed. The PDF has a signature line and a box for the purpose of the spending. Attach the original receipts separately. Your name here shares its saved details with the invoice pages, so check the sender on your next invoice.',
    steps: [
      'Put your name under "Employee" and the person or department it goes to under "Submitted to".',
      'Press "Add expense" for each bill and fill in date, category, description and amount.',
      'Enter any cash advance so that only the remaining amount is claimed.',
      'Write the purpose of the expenses, then download or print the report.',
    ],
  },
  'packing-slip': {
    about:
      'The paper that goes inside the box. It lists each item with its SKU, the quantity ordered and the quantity shipped, and shows no prices, so it is safe to include with a gift or a drop-shipped order. When only part of an order goes out, the two columns make it plain: 10 ordered, 8 shipped tells the buyer that two are still to come. The total at the bottom counts the pieces actually in the parcel.',
    steps: [
      'Enter the sender under "Shipped from" and the delivery address under "Ship to".',
      'Add the ship date and the order number so the buyer can match it.',
      'For each item fill in name, SKU, Ordered and Shipped.',
      'Print it and put it in the parcel.',
    ],
  },
  'purchase-order': {
    about:
      'Send a purchase order before a supplier ships, so both sides agree in writing on what is coming, at what price and by when. You are the Buyer and they are the Vendor. There is a "Delivery by" date, payment terms (Net 30 to start with) and an optional "Deliver to" address for goods that should go to a warehouse or site instead of your office. Ask the vendor to quote the PO number on their bill, which makes checking it later much quicker.',
    steps: [
      'Fill in your business as Buyer and the supplier as Vendor.',
      'Set the order date, "Delivery by" date and payment terms.',
      'List the goods with quantity and agreed unit price, plus tax and shipping charges.',
      'Tick the different address box if goods go elsewhere, then download the PDF.',
    ],
  },
  'proforma-invoice': {
    about:
      'A proforma shows the buyer the exact final figure before the sale is complete. Exporters send one so the customer can arrange payment, customs papers or an import permit, and service firms use it to ask for an advance. This page prints "This is not a tax invoice" at the foot, adds a "Valid until" date and keeps its own PRO- numbering, so it does not get mixed up with real invoices. Once you ship or start the work, issue a normal invoice for the same items.',
    steps: [
      'Enter seller and buyer details, and a separate shipping address if needed.',
      'Add the goods or services with prices, tax and freight.',
      'Put your bank details in "Payment details" so the advance can be sent.',
      'Check the "Valid until" date and download the PDF.',
    ],
  },
  'credit-note': {
    about:
      'Once an invoice has been sent, do not quietly edit it. Issue a credit note that cancels all or part of it. Enter the original invoice number, list only the items being returned or the amount overcharged, and write the reason. If the invoice had tax, use the same rate here so the tax is reversed too. For example, two shirts returned at 500 each with 5% tax make a credit of 1,050. The customer can take it as a refund or use it against the next bill.',
    steps: [
      'Type the number of the invoice you are correcting in "Original invoice #".',
      'Add only the returned items or the overcharged amount, at the original price and tax rate.',
      'Write the reason for the credit.',
      'Download the PDF and send it to the customer. Keep a copy with the invoice.',
    ],
  },
  'invoice-hours': {
    title: 'Hourly Invoice Generator with Timesheet',
    about:
      'For freelancers, tutors and consultants who charge by the hour. Each row is one piece of work: date, task, hours and rate. Hours go up in steps of 0.25, so 1 hour 45 minutes is 1.75. Set one hourly rate for all rows, or give rush work its own. The client sees exactly which day each hour was spent on, which heads off most questions. A sample note mentions 15-minute billing, so edit it if that is not your rule.',
    steps: [
      'Enter your details, the client and the project name.',
      'Set the default hourly rate, then add a row for each day or task with its hours.',
      'Choose how tax is applied and enter any amount already paid.',
      'Download the PDF. Press New later and the next invoice number is filled in.',
    ],
  },
  // ---------------------------------------------------------------- calculators
  'profit-margin': {
    about:
      'Margin is the share of the selling price that you keep after paying for the goods. Buy at 60 and sell at 100, and the margin is 40%. Under "I know", choose what you have: cost and price, cost and the margin you want, or price and margin. Enter the units sold to see profit for the whole batch. A table then lists the price that the same cost needs for margins from 10% to 70%, which is handy when you are deciding on a price tag.',
    faq: [
      { q: 'What is the difference between margin and markup?', a: 'Margin compares profit with the selling price, markup compares it with the cost. An item bought for 60 and sold for 100 has a 40% margin but a 66.67% markup. Mixing them up is a common reason for pricing too low.' },
      { q: 'How do I find the selling price for a 40% margin?', a: 'Divide the cost by 0.6, which is 1 minus the margin. A cost of 60 gives a price of 100. Adding 40% to the cost gives only 84, and that is a margin of about 28.6%.' },
      { q: 'Is this gross or net profit?', a: 'Gross. It counts only the cost you type in. To get closer to net profit, add your share of rent, wages, delivery and payment fees to the cost first.' },
    ],
  },
  'markup-calculator': {
    about:
      'Shops often price by adding a fixed percentage to what they paid, and that percentage is the markup. Something bought for 40 with a 50% markup sells for 60. Switch "Calculate" to "Markup %" to go the other way and see what markup a price already contains. The matching gross margin is always shown beside it, so you can answer a supplier who talks in markup and an accountant who talks in margin. The table runs from 10% to 200%.',
    faq: [
      { q: 'What margin do I get from a 50% markup?', a: 'A 33.3% margin. The formula is markup divided by (1 + markup), so 0.5 ÷ 1.5. A 100% markup, which doubles the cost, is a 50% margin.' },
      { q: 'How do I find the markup in a price I already have?', a: 'Subtract the cost from the price and divide by the cost. Bought at 40 and sold at 65 is 25 ÷ 40, a markup of 62.5%.' },
    ],
  },
  'break-even-calculator': {
    about:
      'Every sale has to help pay the rent before it earns you anything. Enter the costs that stay the same each month, the price of one unit and what one unit costs you to make or buy. With fixed costs of 12,000, a price of 45 and a variable cost of 18, each sale leaves 27, so the 445th unit covers everything. Add a target profit to see the sales needed for that too. The chart shows revenue and total cost crossing at the break-even point.',
    faq: [
      { q: 'What counts as fixed and what as variable?', a: 'Fixed costs stay the same however much you sell: rent, salaries, insurance, software. Variable costs come with each sale: materials, packaging, delivery and payment fees.' },
      { q: 'Can I use this for a service business?', a: 'Yes. Treat one hour, one appointment or one project as the unit. The variable cost is whatever you spend only when that job happens, such as travel or a helper.' },
      { q: 'Why does it say I never break even?', a: 'If a unit costs as much as it sells for, nothing is left over to pay the fixed costs, so more sales never bring you to break-even. Raise the price or cut the cost per unit.' },
    ],
  },
  'revenue-calculator': {
    title: 'Revenue Forecast Calculator: Growth or Churn',
    about:
      'There are two ways to look ahead here. "Revenue growth" takes this month\'s sales and grows them by a steady percentage: 20,000 growing 6% a month adds up to about 337,400 over 12 months. "Customers × price" suits subscriptions. It starts with your current customers, adds new ones, removes the share who leave and multiplies by what each pays. You can project up to 120 months, see the annual run rate and save the monthly table as CSV.',
    faq: [
      { q: 'What does "steady-state customers" mean?', a: 'It is the size at which as many people leave each month as join, so growth stops. With 60 new customers a month and 3% churn that is 2,000 customers. To grow past it you need more sign-ups or less churn.' },
      { q: 'What growth rate should I enter?', a: 'Use your own average over the last 6 to 12 months, not your best month. Steady growth compounds quickly: 6% a month nearly doubles monthly sales in a year, so try a lower figure as well.' },
      { q: 'How is the annual run rate worked out?', a: 'It is the last month\'s revenue multiplied by 12. It shows the current pace, not what you actually earned in the year.' },
    ],
  },
  'commission-calculator': {
    title: 'Sales Commission Calculator: Flat & Tiered',
    about:
      'Work out what a salesperson earns on a flat rate or on tiers. For tiers, write one line each, such as "up to 25000: 4", and end with "above: 9". The setting "Tier rates apply to" matters a great deal. On sales of 85,000 with tiers of 4%, 6% and 9%, paying each slice at its own rate gives 4,900, while paying the whole amount at the top rate gives 7,650. Read the agreement, then pick the matching option. A base salary can be added for total pay.',
    steps: [
      'Enter the sales amount and choose Flat rate or Tiered.',
      'For tiers, type one line per level, for example "up to 25000: 4", with "above: 9" as the last line.',
      'Choose whether rates apply to each slice or to the whole amount.',
      'Read the commission, the effective rate and the breakdown by tier.',
    ],
    faq: [
      { q: 'How does tiered commission work?', a: 'Sales are split into bands and each band has its own rate. In the usual "each slice" version, reaching a higher band raises the rate only for the sales inside it, not for everything sold before.' },
      { q: 'What is the effective commission rate?', a: 'Total commission divided by total sales. In the 85,000 example, 4,900 is an effective rate of 5.76%, even though the top tier pays 9%.' },
    ],
  },
  'payback-period-calculator': {
    about:
      'Thinking about a machine, a vehicle or solar panels? Enter what it costs and the cash it should bring in or save each year, either as one yearly amount that grows or as your own list, one year per line. A cost of 50,000 returning 14,000 in the first year and 3% more each year pays for itself in about 3.4 years. The tool also shows discounted payback, NPV and IRR, which take into account that money received later is worth less.',
    faq: [
      { q: 'What is a good payback period?', a: 'It should be clearly shorter than the time the item will last. Equipment that lasts eight years and pays back in three leaves five years of gain. If payback comes close to the end of its life, the risk is high.' },
      { q: 'Why is the discounted payback longer?', a: 'Each future year is reduced by the discount rate before it is counted. At 8%, a payment due in three years counts for about 79% of its face value, so it takes more years to recover the cost.' },
      { q: 'What does a negative NPV tell me?', a: 'That the investment earns less than the discount rate you entered. If that rate is your loan interest or what the money could earn elsewhere, you would be better off not going ahead on these numbers.' },
    ],
  },
  'cash-flow-forecast': {
    about:
      'A business can be profitable on paper and still run out of money when customers pay late. This forecast follows the actual cash for 12 months: opening balance, sales with growth, payment after 0, 30 or 60 days, variable and fixed costs. One-off items go on their own lines, such as "3, -12000, New equipment" for an expense in month 3. Look first at "Lowest balance" and "Months below zero", because they tell you when you would need extra funds. Costs are treated as paid in the month they arise.',
    steps: [
      'Enter your opening balance, first month\'s sales and expected growth.',
      'Choose how long customers take to pay.',
      'Add variable costs as a percentage of sales, and monthly fixed costs.',
      'List one-off items as month, amount, label. Use a minus sign for expenses. Then check the lowest balance.',
    ],
    faq: [
      { q: 'Why is the first month\'s cash in zero?', a: 'If customers pay after 30 days, sales made in month 1 arrive in month 2. Money already owed to you from earlier sales is not assumed, so add it as a one-off item in the month you expect it.' },
      { q: 'What is the difference between profit and cash flow?', a: 'Profit counts a sale when you make it. Cash flow counts it when the money reaches your account. Loan receipts, equipment purchases and late payers change your cash without changing profit in the same month.' },
      { q: 'Can I use it for a loan application?', a: 'It gives you a clear month-by-month table to start from, and you can download it as CSV. A lender may want its own format and proof behind the figures.' },
    ],
  },
  'customer-lifetime-value': {
    title: 'CLV / LTV Calculator with CAC Ratio',
    about:
      'How much is one customer worth to you before they stop buying? Enter the average order, how often people buy in a year, your gross margin and either how long they stay or what share you lose each year. An order of 65, bought 4 times a year at a 55% margin, earns 143 a year. Losing 30% of customers a year makes that about 477 over a lifetime. Compare it with the cost of winning a customer to see how much you can afford to spend on ads.',
    faq: [
      { q: 'What is a good CLV to CAC ratio?', a: '3 to 1 or higher is the common rule of thumb, and it is the mark this page uses for "healthy". Below 1 you spend more to win a customer than they ever return.' },
      { q: 'Is the lifetime value based on revenue or profit?', a: 'On gross profit. Lifetime revenue is shown separately. Comparing plain revenue with acquisition cost makes marketing look better than it is.' },
      { q: 'What if I do not know my churn rate?', a: 'Take the customers you had a year ago and count how many bought nothing since. If 300 of 1,000 are gone, annual churn is 30%. You can also switch to "Lifespan (years)" and enter an estimate.' },
    ],
  },
  'pricing-calculator': {
    title: 'Product Pricing Calculator with Fees',
    about:
      'Set a price from the bottom up. Enter materials, labour and overhead for one unit, the margin or markup you want, and the fees that a marketplace or card processor takes. The fees are worked into the price, so the margin you asked for is what remains after they are paid. Costs of 21 with a 45% target margin, a 2.9% fee and 0.30 per sale come to 40.88. Sales tax can be added on top, and a competitor price shows how you compare.',
    faq: [
      { q: 'Should I choose target margin or markup?', a: 'Use target margin if you want to keep a set share of the selling price, for example 45 out of every 100. Use markup if you think in terms of adding a percentage to cost. The same number gives a lower price as a markup.' },
      { q: 'How do I price my own time?', a: 'Decide on an hourly wage and multiply it by the time one unit takes. A bag that needs 40 minutes at 300 an hour has a labour cost of 200. Leaving this out is the usual mistake with handmade products.' },
      { q: 'What is a charm price?', a: 'The recommended price moved to an ending of .99, such as 40.99 in place of 40.88. It is only a suggestion based on how prices are often displayed.' },
    ],
  },
  'discount-margin-impact': {
    title: 'Discount vs Profit Margin Calculator',
    about:
      'A discount comes straight out of your profit, not out of the full price. Sell something for 50 that costs 30, take 10% off, and the profit per piece drops from 20 to 15. You then need 33.3% more sales just to earn the same as before. Enter your price, cost, current sales and planned discount to see the figure for your product. The table goes up to 50% off and marks the point where you would be selling below cost.',
    faq: [
      { q: 'How many more sales do I need for a 20% discount?', a: 'It depends on your margin. With a 40% margin you need twice as many sales, because the profit per piece is halved. With a 60% margin you need 50% more.' },
      { q: 'Does it include ads and staff for the offer?', a: 'No. It compares gross profit only. Extra advertising, packing or staff for the sale has to be earned back on top of the increase shown.' },
    ],
  },
  // ---------------------------------------------------------------- marketing
  'roas-calculator': {
    about:
      'ROAS tells you how much revenue came back for each unit of money spent on ads. Spend 2,500, sell 9,800 worth, and the ROAS is 3.92x. That sounds good, but whether it made money depends on your margin. With a 40% margin you need 2.5x just to cover the ads, so in this example about 1,420 is left as profit. Fill in the margin field to see your own break-even ROAS and the profit after ad spend.',
    faq: [
      { q: 'What is a good ROAS?', a: 'Any figure above your break-even ROAS, which is 1 divided by your gross margin. A shop with a 25% margin needs more than 4x, while a course seller with an 80% margin already gains above 1.25x.' },
      { q: 'What is the difference between ROAS and ACoS?', a: 'They are the same fact turned around. ACoS is ad spend as a percentage of ad revenue, so a ROAS of 4x is an ACoS of 25%. A lower ACoS is better.' },
      { q: 'Which revenue should I enter?', a: 'Only the sales that came from the ads in the same period as the spend. Total shop sales would include people who would have bought anyway and make the ads look stronger.' },
    ],
  },
  'conversion-rate': {
    about:
      'Out of everyone who visited, how many did what you wanted? 486 orders from 18,000 visitors is 2.7%, or about 1 in 37. Add the average order value to see revenue per visitor, which is a good ceiling for what a click may cost you. Then type a target rate: at 3.5% the same traffic would bring 630 orders. That makes it easier to decide between improving the page and buying more visitors.',
    faq: [
      { q: 'Should I count visitors or sessions?', a: 'Either works if you always use the same one. One person can make several sessions, so a rate based on sessions is lower. Do not compare a visitor rate from one month with a session rate from the next.' },
      { q: 'How many visitors do I need before I can trust the rate?', a: 'More than most people expect. With 3 sales from 100 visitors, a single extra sale moves the rate from 3% to 4%. Wait for at least a few dozen conversions before you draw conclusions.' },
    ],
  },
  'ctr-calculator': {
    about:
      'Click-through rate is clicks divided by the number of times something was shown. It works the same for ads, search results, emails and video thumbnails. Fill in any two of the three boxes and leave the third empty: 2,350 clicks from 125,000 impressions is a CTR of 1.88%. Leave Clicks empty to estimate how many you would get at a certain rate, or Impressions to see how much reach a click target needs.',
    steps: [
      'Decide which value you want: CTR, clicks or impressions.',
      'Clear that box and fill in the other two.',
      'Read the answer. For a CTR you also see how many impressions one click takes.',
    ],
    faq: [
      { q: 'Why does it ask me to fill in exactly two values?', a: 'The third one is calculated from the other two. If all three boxes are filled there is nothing to work out, so clear the one you want to find.' },
      { q: 'How do I calculate CTR for an email?', a: 'Use delivered emails as impressions and clicks on links as clicks. If you divide by opened emails instead, the result is the click-to-open rate, which is always higher.' },
      { q: 'Is a high CTR always good?', a: 'Not by itself. A catchy ad can win many clicks from people who never buy. Look at the conversion rate and the cost per sale alongside it.' },
    ],
  },
  'cpm-calculator': {
    about:
      'CPM is the price of showing an ad one thousand times. It is how reach campaigns, banners, video ads and many influencer deals are priced. Enter two values and leave the third empty: 1,500 spent on 250,000 impressions is a CPM of 6. You can also turn it around to see what a campaign will cost at a quoted CPM, or how many impressions your budget buys. Useful when one seller quotes a flat fee and another quotes per thousand.',
    steps: [
      'Pick your currency.',
      'Enter two of these: campaign cost, impressions, CPM.',
      'Leave the third box empty and read the result.',
    ],
    faq: [
      { q: 'What does CPM stand for?', a: 'Cost per mille. Mille is Latin for thousand, so it means the cost per 1,000 impressions, not per million.' },
      { q: 'How do I compare a fixed-price ad with a CPM offer?', a: 'Enter the fixed price and the impressions the seller expects. If a newsletter slot costs 2,000 and reaches 40,000 readers, its CPM is 50, and you can set that against other offers.' },
      { q: 'Does CPM count people or views?', a: 'Views. The same person seeing the ad five times counts as five impressions. For the number of different people, ask for the reach.' },
    ],
  },
  'cpc-calculator': {
    about:
      'Divide what you spent by the clicks you got and you have the cost per click. 1,200 spent on 1,650 clicks is about 0.727 each. Leave a different box empty to plan ahead: enter a budget and an expected CPC to see how many clicks it buys. Add impressions and conversions if you have them, and the page also gives CTR, CPM, the cost of each sale or lead and the share of clicks that convert.',
    steps: [
      'Enter two of ad spend, clicks and CPC, and leave the one you want empty.',
      'Add impressions to see CTR and CPM.',
      'Add conversions to see the cost per acquisition.',
    ],
    faq: [
      { q: 'How much can I afford to pay per click?', a: 'Multiply your profit per sale by your conversion rate. If a sale earns 500 and 2 out of 100 clicks buy, you break even at 10 per click.' },
      { q: 'What is the difference between CPC and CPA?', a: 'CPC is the cost of a visit, CPA is the cost of a result such as a sale or lead. Cheap clicks that never convert still give an expensive CPA.' },
    ],
  },
  // ---------------------------------------------------------------- generators
  'business-name-generator': {
    about:
      'Type one or more words that describe your business, separated by commas, then choose an industry and a tone: modern, classic, playful or bold. The tool joins your words with prefixes, endings and industry terms, and a small label says how each name was formed. "coffee, bloom" for a food business can give a blend of the two words or a name ending in Kitchen or Bakery. Ask for up to 120 at a time, tap one to copy it, or save the whole list as a text file.',
    steps: [
      'Enter two or three keywords separated by commas.',
      'Pick the industry, the style and how many ideas you want.',
      'Tap a name to copy it, or generate again for a fresh set.',
      'Check your favourites against trademarks, company registers and domain names.',
    ],
    faq: [
      { q: 'Can I use any of these names for my business?', a: 'The tool does not know. It only combines words and looks nothing up. Before you print a signboard, search the trademark and company registers in your country and check that the domain is open.' },
      { q: 'How do I get better suggestions?', a: 'Use short, concrete words and mix types: what you sell, how it feels, a place or your own name. Two or three keywords give more variety than one, because the tool also blends them with each other.' },
      { q: 'Can I use Hindi or other Indian words?', a: 'Yes. Words in English letters such as "chai, ghar" work best, since the prefixes and endings are English.' },
    ],
  },
  // ---------------------------------------------------------------- titles only
  'nps-score-calculator': { title: 'Net Promoter Score (NPS) Calculator' },
  'payment-reminder-writer': { title: 'Payment Reminder Message Writer' },
  'estimate-vs-actual': { title: 'Budget vs Actual Calculator' },
  'eisenhower-matrix': { title: 'Urgent Important Matrix (Eisenhower)' },
  'employee-cost-calculator': { title: 'Employee Cost to Company Calculator' },
  'inventory-turnover': { title: 'Stock Turnover Ratio & Inventory Days' },
  'reorder-point': { title: 'Reorder Level & Safety Stock Calculator' },
  'decision-matrix': { title: 'Weighted Decision Matrix Calculator' },
  'org-chart-maker': { title: 'Organisation Chart Maker (Org Chart)' },
  'shop-kit': { title: 'Shop Billing, Udhaar Khata & Price Tags' },
} satisfies SeoFile;
