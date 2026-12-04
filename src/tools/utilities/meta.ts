import { defineTools } from '../define';

export default defineTools('utilities', [
  {
    slug: 'percentage-calculator',
    name: 'Percentage Calculator',
    description: 'Work out X% of a number, what percent one number is of another, and percentage increase or decrease.',
    icon: 'percent',
    keywords: ['percent', 'percentage of', 'increase', 'decrease'],
    popular: true,
  },
  {
    slug: 'length-converter',
    name: 'Length Converter',
    description: 'Convert between metres, kilometres, miles, feet, inches, yards and more.',
    icon: 'ruler',
    keywords: ['cm to inch', 'feet to meter', 'km to miles', 'unit converter'],
  },
]);
