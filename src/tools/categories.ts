import type { CategoryMeta, CategoryId } from './types';

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'images',
    name: 'Images',
    tagline: 'Edit, convert, compress and create images.',
    description:
      'Compress, resize, crop, convert, watermark, redact and add effects to images. Make favicons, mockups, memes and backgrounds.',
    icon: 'image',
    color: '#f97316',
  },
  {
    id: 'pdf',
    name: 'PDF',
    tagline: 'Merge, split, sign, compress and convert PDFs.',
    description:
      'Every everyday PDF job: merge, split, reorder, rotate, compress, sign, watermark, number, protect, unlock and convert to or from images and text.',
    icon: 'file-text',
    color: '#ef4444',
  },
  {
    id: 'data',
    name: 'Data',
    tagline: 'Explore, clean and convert CSV, JSON and spreadsheets.',
    description:
      'View and clean CSV files, format and validate JSON, convert between CSV, JSON, YAML, SQL and Excel, and calculate statistics.',
    icon: 'table',
    color: '#10b981',
  },
  {
    id: 'developer',
    name: 'Developer',
    tagline: 'Encoders, formatters, generators and references for coders.',
    description:
      'Regex tester, diff checker, JWT, Base64, hashes, UUIDs, formatters and minifiers, cURL converters, network calculators and more.',
    icon: 'code-xml',
    color: '#6366f1',
  },
  {
    id: 'text',
    name: 'Text',
    tagline: 'Count, clean, convert and style text.',
    description:
      'Word and character counters, case converters, find and replace, line tools, Markdown tools, fancy text and text extractors.',
    icon: 'type',
    color: '#0ea5e9',
  },
  {
    id: 'design',
    name: 'Design',
    tagline: 'Colors, gradients, CSS generators and type tools.',
    description:
      'Color pickers, palettes, gradients, shadows, glassmorphism, type scales, contrast checks, SVG tools and CSS unit calculators.',
    icon: 'palette',
    color: '#ec4899',
  },
  {
    id: 'files',
    name: 'Files',
    tagline: 'Inspect, zip, rename and compare files.',
    description:
      'Create and extract ZIP files, detect file types, batch rename, find duplicate files, compare files and calculate checksums.',
    icon: 'folder-open',
    color: '#64748b',
  },
  {
    id: 'utilities',
    name: 'Utilities',
    tagline: 'Calculators, converters, timers and generators.',
    description:
      'Unit converters, finance and math calculators, QR codes and barcodes, date and time tools, timers, random generators and more.',
    icon: 'calculator',
    color: '#8b5cf6',
  },
  {
    id: 'business',
    name: 'Business',
    tagline: 'Invoices, receipts and business calculators.',
    description:
      'Create invoices, quotes, receipts and purchase orders as PDFs, and calculate margins, markups, break-even, ROI and ad metrics.',
    icon: 'briefcase',
    color: '#14b8a6',
  },
  {
    id: 'social',
    name: 'Social',
    tagline: 'Post images, captions and threads for every platform.',
    description:
      'Make perfectly sized images for Instagram, X, LinkedIn and YouTube, count characters, format captions and split threads.',
    icon: 'share-2',
    color: '#3b82f6',
  },
  {
    id: 'security',
    name: 'Security',
    tagline: 'Passwords, encryption, keys and privacy tools.',
    description:
      'Generate passwords and keys, encrypt files and text, compute checksums, create 2FA codes and strip private metadata.',
    icon: 'shield-check',
    color: '#22c55e',
  },
  {
    id: 'media',
    name: 'Media',
    tagline: 'Trim, convert and record audio and video.',
    description:
      'Trim and convert audio, extract audio from video, make GIFs, record your screen, webcam or voice, and generate tones.',
    icon: 'clapperboard',
    color: '#a855f7',
  },
  {
    id: 'india',
    name: 'India',
    tagline: 'GST, income tax, UPI and everyday Indian tools.',
    description:
      'Income tax, GST, EMI, PPF, FD and SIP calculators, UPI QR codes, PAN and GSTIN validators, Indian number formats and Hindi text tools.',
    icon: 'indian-rupee',
    color: '#f59e0b',
  },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<
  CategoryId,
  CategoryMeta
>;
