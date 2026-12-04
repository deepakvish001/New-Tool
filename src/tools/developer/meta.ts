import { defineTools } from '../define';

export default defineTools('developer', [
  {
    slug: 'uuid-generator',
    name: 'UUID Generator',
    description: 'Generate random UUID v4 or time-ordered v7 identifiers in bulk.',
    icon: 'fingerprint-pattern',
    keywords: ['guid', 'uuid v4', 'uuid v7', 'unique id'],
    also: ['security'],
    popular: true,
  },
]);
