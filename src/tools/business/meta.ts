import { defineTools } from '../define';

const docFaq = [
  { q: 'Is the PDF a real, editable document?', a: 'It is a real PDF with selectable text, created in your browser. To change it, edit the form and download again; your details are kept in this browser.' },
  { q: 'Where are my business details stored?', a: 'Only in your browser’s local storage on this device, so the next document is quicker to fill in. Nothing is uploaded. Untick "Remember my details" and the page stops saving and deletes the details and unfinished documents it had saved.' },
];

export default defineTools('business', [
  // ---------------------------------------------------------------- documents
  {
    slug: 'invoice-generator',
    name: 'Invoice Generator',
    description: 'Create professional invoices with your logo, line items, tax, discounts and payment details, and download them as PDF.',
    icon: 'file-text',
    module: 'documents',
    keywords: ['invoice', 'invoice maker', 'invoice template', 'bill', 'pdf invoice', 'freelance invoice', 'tax invoice'],
    steps: ['Enter your business details and logo once; they are remembered on this device.', 'Add the client, line items, tax, discount and any amount already paid.', 'Check the live preview, then download the PDF or print it.'],
    popular: true,
    featured: true,
    about:
      'Fill in your business and client details, add line items with quantities and prices, choose a tax mode (one rate or per line), add discounts, shipping and amounts already paid, then download a clean, print-ready PDF. Any currency is supported, the total can be written out in words, and your company details and logo are remembered on this device for next time.',
    faq: [
      ...docFaq,
      { q: 'Can I charge different tax rates on different items?', a: 'Yes. Set Tax to "Different rate per line" and a tax % column appears for every item. Discounts are spread across lines before tax.' },
    ],
  },
  { slug: 'receipt-generator', name: 'Receipt Generator', description: 'Make payment receipts with a PAID stamp, payment method and itemised amounts, as a PDF.', icon: 'receipt', module: 'documents', keywords: ['receipt', 'payment receipt', 'cash receipt', 'rent receipt', 'receipt maker'], faq: docFaq },
  { slug: 'quote-generator', name: 'Quote Generator', description: 'Create price quotes and estimates with a validity date and acceptance signature line, as a PDF.', icon: 'file-pen-line', module: 'documents', keywords: ['quotation', 'estimate', 'price quote', 'quote template', 'proposal'], faq: docFaq },
  { slug: 'bill-generator', name: 'Bill Generator', description: 'Make simple bills and cash memos with items, tax and the total in words, then download a PDF.', icon: 'receipt-text', module: 'documents', keywords: ['bill maker', 'cash memo', 'shop bill', 'bill format', 'estimate bill'], also: ['india'], faq: docFaq },
  { slug: 'expense-report', name: 'Expense Report', description: 'List business expenses by date and category, subtract advances and export a reimbursement report as PDF.', icon: 'clipboard-list', module: 'documents', keywords: ['expense claim', 'reimbursement', 'travel expenses', 'expense sheet'], faq: docFaq },
  { slug: 'packing-slip', name: 'Packing Slip Generator', description: 'Create packing slips with items, SKUs and quantities ordered and shipped (no prices) for your parcels.', icon: 'package-check', module: 'documents', keywords: ['packing list', 'delivery note', 'shipping slip', 'dispatch note'], faq: docFaq },
  { slug: 'purchase-order', name: 'Purchase Order Generator', description: 'Create purchase orders for suppliers with delivery address, dates, payment terms and totals, as PDF.', icon: 'clipboard-check', module: 'documents', keywords: ['po', 'purchase order template', 'supplier order', 'procurement'], faq: docFaq },
  { slug: 'proforma-invoice', name: 'Proforma Invoice Generator', description: 'Create proforma invoices for advance payments and customs, clearly marked as not a tax invoice.', icon: 'file-badge', module: 'documents', keywords: ['proforma', 'pro forma invoice', 'advance invoice', 'export invoice'], faq: docFaq },
  { slug: 'credit-note', name: 'Credit Note Generator', description: 'Issue credit notes for refunds and returns that reference the original invoice, as PDF.', icon: 'file-minus', module: 'documents', keywords: ['credit memo', 'refund note', 'return', 'credit invoice'], faq: docFaq },
  { slug: 'invoice-hours', name: 'Timesheet to Invoice', description: 'Log hours per day and task at your hourly rate and turn them into an invoice PDF.', icon: 'file-clock', module: 'documents', keywords: ['hourly invoice', 'timesheet', 'billable hours', 'freelancer invoice', 'time tracking invoice'], faq: docFaq },

  // ---------------------------------------------------------------- calculators
  { slug: 'profit-margin', name: 'Profit Margin Calculator', description: 'Calculate gross margin, profit and markup from cost and price, or the price you need for a target margin.', icon: 'badge-percent', module: 'calculators', keywords: ['margin', 'gross margin', 'profit percentage', 'margin vs markup'], popular: true },
  { slug: 'markup-calculator', name: 'Markup Calculator', description: 'Find the selling price from cost and markup, or the markup from cost and price, with the matching margin.', icon: 'tag', module: 'calculators', keywords: ['markup', 'price from cost', 'retail price', 'markup percentage'] },
  { slug: 'break-even-calculator', name: 'Break-Even Calculator', description: 'Find how many units you must sell to cover fixed and variable costs, with a profit chart.', icon: 'scale', module: 'calculators', keywords: ['break even point', 'contribution margin', 'cvp', 'units to sell'] },
  { slug: 'revenue-calculator', name: 'Revenue Projection Calculator', description: 'Project monthly revenue from growth, or from customers, churn and price, with a month-by-month table.', icon: 'chart-column-increasing', module: 'calculators', keywords: ['revenue forecast', 'mrr', 'arr', 'growth projection', 'saas revenue'] },
  { slug: 'commission-calculator', name: 'Commission Calculator', description: 'Calculate sales commission with flat or tiered rates, plus total pay with a base salary.', icon: 'hand-coins', module: 'calculators', keywords: ['sales commission', 'tiered commission', 'commission rate', 'bonus'] },
  { slug: 'payback-period-calculator', name: 'Payback Period Calculator', description: 'Find how long an investment takes to pay back, with discounted payback, NPV and IRR.', icon: 'hourglass', module: 'calculators', isNew: true, keywords: ['payback', 'npv', 'irr', 'investment appraisal', 'capital budgeting'] },
  { slug: 'cash-flow-forecast', name: 'Cash Flow Forecast', description: 'Build a simple 12-month cash-flow forecast from sales, payment delays, costs and one-off items.', icon: 'chart-line', module: 'calculators', isNew: true, keywords: ['cash flow', 'forecast', 'runway', '12 month projection', 'small business'] },
  { slug: 'customer-lifetime-value', name: 'Customer Lifetime Value Calculator', description: 'Calculate customer lifetime value (CLV), the CLV:CAC ratio and how fast you recover acquisition costs.', icon: 'users-round', module: 'calculators', isNew: true, keywords: ['clv', 'ltv', 'cac', 'ltv cac ratio', 'customer value'] },
  { slug: 'pricing-calculator', name: 'Pricing Calculator', description: 'Set a price from your costs with a target margin or markup that still holds after payment fees and tax.', icon: 'tag', module: 'calculators', isNew: true, keywords: ['product pricing', 'cost plus pricing', 'how to price', 'etsy fees', 'stripe fees'] },
  { slug: 'discount-margin-impact', name: 'Discount Impact Calculator', description: 'See how many more sales you need to keep the same profit when you offer a discount.', icon: 'ticket-percent', module: 'calculators', isNew: true, keywords: ['discount impact', 'sales needed', 'promotion', 'margin erosion'] },

  // ---------------------------------------------------------------- marketing
  { slug: 'roas-calculator', name: 'ROAS Calculator', description: 'Calculate return on ad spend, break-even ROAS and profit after ads from spend, revenue and margin.', icon: 'megaphone', module: 'marketing', keywords: ['roas', 'return on ad spend', 'acos', 'ad profit'] },
  { slug: 'conversion-rate', name: 'Conversion Rate Calculator', description: 'Calculate conversion rate, revenue per visitor and the conversions you would get at a target rate.', icon: 'target', module: 'marketing', keywords: ['cvr', 'conversion rate', 'ecommerce conversion', 'landing page'] },
  { slug: 'ctr-calculator', name: 'CTR Calculator', description: 'Calculate click-through rate, or the clicks or impressions you need, from the other two values.', icon: 'mouse-pointer-click', module: 'marketing', keywords: ['click through rate', 'ctr', 'ad clicks', 'email ctr'] },
  { slug: 'cpm-calculator', name: 'CPM Calculator', description: 'Calculate cost per thousand impressions, campaign cost or impressions from the other two values.', icon: 'eye', module: 'marketing', keywords: ['cpm', 'cost per mille', 'ad cost', 'impressions'] },
  { slug: 'cpc-calculator', name: 'CPC Calculator', description: 'Calculate cost per click, ad spend or clicks, plus CTR, CPM and cost per acquisition.', icon: 'mouse-pointer-click', module: 'marketing', keywords: ['cpc', 'cost per click', 'ppc', 'google ads', 'cpa'] },

  // ---------------------------------------------------------------- generators
  { slug: 'business-name-generator', name: 'Business Name Generator', description: 'Get business name ideas from your keywords, industry and style. Click any name to copy it.', icon: 'lightbulb', isNew: true, keywords: ['company name ideas', 'brand name', 'startup name', 'shop name'] },
]);
