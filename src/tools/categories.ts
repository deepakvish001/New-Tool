import type { CategoryMeta, CategoryId } from './types';

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'images',
    name: 'Images',
    tagline: 'Edit, convert, compress and create images.',
    description:
      'Compress, resize, crop, convert, watermark, redact and add effects to images. Make favicons, mockups, memes and backgrounds.',
    icon: 'image',
    color: '#ea580c',
  },
  {
    id: 'pdf',
    name: 'PDF',
    tagline: 'Merge, split, sign, compress and convert PDFs.',
    description:
      'Every everyday PDF job: merge, split, reorder, rotate, compress, sign, watermark, number, protect, unlock and convert to or from images and text.',
    icon: 'file-text',
    color: '#dc2626',
  },
  {
    id: 'data',
    name: 'Data',
    tagline: 'Explore, clean and convert CSV, JSON and spreadsheets.',
    description:
      'View and clean CSV files, format and validate JSON, convert between CSV, JSON, YAML, SQL and Excel, and calculate statistics.',
    icon: 'table',
    color: '#16a34a',
  },
  {
    id: 'developer',
    name: 'Developer',
    tagline: 'Encoders, formatters, generators and references for coders.',
    description:
      'Regex tester, diff checker, JWT, Base64, hashes, UUIDs, formatters and minifiers, cURL converters, network calculators and more.',
    icon: 'code-xml',
    color: '#4338ca',
  },
  {
    id: 'text',
    name: 'Text',
    tagline: 'Count, clean, convert and style text.',
    description:
      'Word and character counters, case converters, find and replace, line tools, Markdown tools, fancy text and text extractors.',
    icon: 'type',
    color: '#0284c7',
  },
  {
    id: 'design',
    name: 'Design',
    tagline: 'Colors, gradients, CSS generators and type tools.',
    description:
      'Color pickers, palettes, gradients, shadows, glassmorphism, type scales, contrast checks, SVG tools and CSS unit calculators.',
    icon: 'palette',
    color: '#db2777',
  },
  {
    id: 'files',
    name: 'Files',
    tagline: 'Inspect, zip, rename and compare files.',
    description:
      'Create and extract ZIP files, detect file types, batch rename, find duplicate files, compare files and calculate checksums.',
    icon: 'folder-open',
    color: '#475569',
  },
  {
    id: 'utilities',
    name: 'Utilities',
    tagline: 'Calculators, converters, timers and generators.',
    description:
      'Unit converters, finance and math calculators, QR codes and barcodes, date and time tools, timers, random generators and more.',
    icon: 'calculator',
    color: '#2563eb',
  },
  {
    id: 'business',
    name: 'Business',
    tagline: 'Invoices, receipts and business calculators.',
    description:
      'Create invoices, quotes, receipts and purchase orders as PDFs, and calculate margins, markups, break-even, ROI and ad metrics.',
    icon: 'briefcase',
    color: '#047857',
  },
  {
    id: 'social',
    name: 'Social',
    tagline: 'Post images, captions and threads for every platform.',
    description:
      'Make perfectly sized images for Instagram, X, LinkedIn and YouTube, count characters, format captions and split threads.',
    icon: 'share-2',
    color: '#c026d3',
  },
  {
    id: 'security',
    name: 'Security',
    tagline: 'Passwords, encryption, keys and privacy tools.',
    description:
      'Generate passwords and keys, encrypt files and text, compute checksums, create 2FA codes and strip private metadata.',
    icon: 'shield-check',
    color: '#15803d',
  },
  {
    id: 'media',
    name: 'Media',
    tagline: 'Trim, convert and record audio and video.',
    description:
      'Trim and convert audio, extract audio from video, make GIFs, record your screen, webcam or voice, and generate tones.',
    icon: 'clapperboard',
    color: '#9333ea',
  },
  {
    id: 'india',
    name: 'India',
    tagline: 'GST, income tax, UPI and everyday Indian tools.',
    description:
      'Income tax, GST, EMI, PPF, FD and SIP calculators, UPI QR codes, PAN and GSTIN validators, Indian number formats and Hindi text tools.',
    icon: 'indian-rupee',
    color: '#d97706',
  },
  {
    id: 'ai',
    name: 'AI',
    tagline: 'AI that runs on your own device.',
    description:
      'Remove photo backgrounds, upscale images, transcribe speech, translate and summarize text with models that run inside your browser.',
    icon: 'sparkles',
    color: '#6d28d9',
  },
  {
    id: 'documents',
    name: 'Documents',
    tagline: 'Resumes, invitations, certificates and print-ready pages.',
    description:
      'Design a resume, biodata, wedding invitation, certificate, business card, menu or poster from a template and download it as PDF or image.',
    icon: 'scroll-text',
    color: '#0e7490',
  },
  {
    id: 'education',
    name: 'Education',
    tagline: 'Math, science and study helpers for students.',
    description:
      'Graphing, matrix and equation calculators, periodic table, physics and chemistry tools, citations, flashcards, attendance and marks calculators.',
    icon: 'graduation-cap',
    color: '#7c3aed',
  },
  {
    id: 'health',
    name: 'Health',
    tagline: 'Fitness, nutrition and body calculators.',
    description:
      'BMR, body fat, ideal weight, water intake, macros, heart rate zones, calories burned and more. General information, not medical advice.',
    icon: 'heart-pulse',
    color: '#e11d48',
  },
  {
    id: 'converters',
    name: 'Converters',
    tagline: 'One-step conversions with formulas and tables.',
    description:
      'Quick answers for the conversions people look up most: kg to lbs, cm to inches, Celsius to Fahrenheit, IST to EST and many more.',
    icon: 'arrow-left-right',
    color: '#0d9488',
  },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<
  CategoryId,
  CategoryMeta
>;
