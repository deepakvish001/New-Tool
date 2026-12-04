import { defineTools } from '../define';

export default defineTools('text', [
  {
    slug: 'word-counter',
    name: 'Word Counter',
    description: 'Count words, characters, sentences, paragraphs and reading time as you type.',
    icon: 'text-cursor-input',
    keywords: ['count words', 'character count', 'essay', 'reading time'],
    accepts: ['text'],
    popular: true,
    featured: true,
  },
  {
    slug: 'uppercase',
    name: 'UPPERCASE Converter',
    description: 'Convert any text to UPPERCASE letters instantly.',
    icon: 'case-upper',
    module: 'case',
    keywords: ['caps', 'capital letters', 'upper case'],
    also: ['developer'],
  },
  {
    slug: 'lowercase',
    name: 'lowercase Converter',
    description: 'Convert any text to lowercase letters instantly.',
    icon: 'case-lower',
    module: 'case',
    keywords: ['small letters', 'lower case'],
    also: ['developer'],
  },
]);
