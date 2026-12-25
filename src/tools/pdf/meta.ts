import { defineTools } from '../define';

// PDF tools (group pdf). Generated from the group's master list; edit with care and keep valid TypeScript.
export default defineTools('pdf', [
  {
    "slug": "pdf-merge",
    "name": "Merge PDF",
    "icon": "combine",
    "accepts": [
      "pdf"
    ],
    "popular": true,
    "featured": true,
    "description": "Combine several PDFs into one file. Drag to set the order and pick page ranges from each file.",
    "keywords": [
      "combine pdf",
      "join pdf",
      "merge pdf files",
      "append pdf",
      "pdf joiner",
      "unite"
    ],
    "about": "Merge PDF joins any number of PDF files into a single document right in your browser. Reorder the files by dragging, choose which pages to take from each one (for example 1-3, 7) and optionally add a blank page between files for double-sided printing. Password-protected files are supported when you know the password.",
    "faq": [
      {
        "q": "Is there a limit on the number or size of files?",
        "a": "There is no fixed limit. Everything runs on your device, so very large files are only limited by your browser memory. Dozens of typical PDFs merge in seconds."
      },
      {
        "q": "Can I merge only some pages of a file?",
        "a": "Yes. Type a page range next to any file, such as 1-3, 8, 10-last, and only those pages are included."
      },
      {
        "q": "Are my files uploaded anywhere?",
        "a": "No. The PDF is processed entirely inside your browser on your own device. Nothing is uploaded to a server, so confidential documents stay private."
      }
    ]
  },
  {
    "slug": "pdf-split",
    "name": "Split PDF",
    "icon": "scissors",
    "accepts": [
      "pdf"
    ],
    "popular": true,
    "featured": true,
    "description": "Split a PDF into several files by page ranges, every page, every N pages or into equal parts.",
    "keywords": [
      "divide pdf",
      "separate pdf",
      "cut pdf",
      "burst pdf",
      "split pages",
      "pdf splitter"
    ],
    "about": "Split PDF breaks one document into smaller PDFs. Choose custom ranges (1-3, 4-10), split after every page or every N pages, or cut it into a fixed number of equal parts. A visual preview shows where each new file starts, and all results download together as a ZIP.",
    "faq": [
      {
        "q": "Will the split files lose quality?",
        "a": "No. Pages are copied as they are, without re-rendering, so text, images and vector graphics keep their original quality."
      },
      {
        "q": "Are my files uploaded anywhere?",
        "a": "No. The PDF is processed entirely inside your browser on your own device. Nothing is uploaded to a server, so confidential documents stay private."
      }
    ]
  },
  {
    "slug": "pdf-compress",
    "name": "Compress PDF",
    "icon": "minimize",
    "accepts": [
      "pdf"
    ],
    "popular": true,
    "featured": true,
    "description": "Make PDFs smaller: optimise structure losslessly, shrink embedded photos, or rasterise pages for maximum compression.",
    "keywords": [
      "reduce pdf size",
      "shrink pdf",
      "pdf optimizer",
      "smaller pdf",
      "compress pdf to 100kb",
      "email pdf"
    ],
    "about": "Compress PDF offers three levels. Lossless re-saves the file with compressed object streams and removes unused objects. Balanced recompresses large embedded photos to JPEG at a chosen resolution while keeping text sharp and selectable. Strong renders every page as a JPEG image, which gives the smallest files for scans and image-heavy documents. The before and after size is shown so you can pick the best result.",
    "faq": [
      {
        "q": "Which level should I choose?",
        "a": "Start with Balanced: it keeps text as text and usually gives the best size reduction for documents with photos. Use Strong for scanned documents, and Lossless when you need the file to stay exactly the same visually."
      },
      {
        "q": "Why did my file not get smaller?",
        "a": "Some PDFs are already well optimised or contain mostly text and fonts. Try the Strong level, or a lower resolution in Balanced mode."
      },
      {
        "q": "Are my files uploaded anywhere?",
        "a": "No. The PDF is processed entirely inside your browser on your own device. Nothing is uploaded to a server, so confidential documents stay private."
      }
    ]
  },
  {
    "slug": "pdf-sign",
    "module": "editors",
    "name": "Sign PDF",
    "icon": "signature",
    "accepts": [
      "pdf"
    ],
    "popular": true,
    "featured": true,
    "description": "Draw, type or upload your signature and place it anywhere on a PDF. Add initials, dates and text too.",
    "keywords": [
      "esign",
      "e-signature",
      "electronic signature",
      "sign document",
      "add signature to pdf",
      "fill and sign",
      "initials"
    ],
    "about": "Sign PDF lets you create a signature by drawing with a mouse, finger or pen, typing your name in a handwriting style, or uploading a photo of your signature (the white background is removed automatically). Place it on any page, drag and resize it, and add initials, the date or extra text. Your signature is saved in your browser for next time if you want.",
    "faq": [
      {
        "q": "Is this a legally binding digital signature?",
        "a": "It adds a visual electronic signature, which is accepted for many everyday documents. It is not a certificate-based digital signature (PAdES). Check the requirements for your document if in doubt."
      },
      {
        "q": "Are my files uploaded anywhere?",
        "a": "No. The PDF is processed entirely inside your browser on your own device. Nothing is uploaded to a server, so confidential documents stay private."
      }
    ]
  },
  {
    "slug": "pdf-editor",
    "module": "editors",
    "name": "PDF Editor",
    "icon": "file-pen-line",
    "accepts": [
      "pdf"
    ],
    "featured": true,
    "description": "Edit PDFs in your browser: add text, images, shapes, signatures, whiteout and highlights, and manage pages.",
    "keywords": [
      "edit pdf",
      "pdf editor online",
      "write on pdf",
      "add text to pdf",
      "whiteout",
      "annotate",
      "fill pdf"
    ],
    "about": "The PDF Editor is a full page editor that runs locally. Add text in any colour and size, insert images and signatures, draw rectangles, ellipses, lines, arrows and freehand ink, cover content with white-out or highlight it. Pages can be added, deleted and rotated from the sidebar. Everything is saved into a standard PDF that opens in any reader.",
    "faq": [
      {
        "q": "Can I edit the existing text of a PDF?",
        "a": "You can cover existing text with a white-out box and type new text on top, which is the most reliable way to change wording in any PDF. Direct editing of original text is not supported because PDFs store text as positioned glyphs, not paragraphs."
      },
      {
        "q": "Are my files uploaded anywhere?",
        "a": "No. The PDF is processed entirely inside your browser on your own device. Nothing is uploaded to a server, so confidential documents stay private."
      }
    ]
  },
  {
    "slug": "pdf-to-images",
    "name": "PDF to Images",
    "icon": "images",
    "accepts": [
      "pdf"
    ],
    "also": [
      "images"
    ],
    "popular": true,
    "description": "Convert PDF pages to PNG, JPG or WebP images at the resolution you choose. Download one page or all as a ZIP.",
    "keywords": [
      "pdf to image",
      "pdf to picture",
      "convert pdf to png",
      "pdf to jpeg",
      "export pdf pages",
      "pdf to photo"
    ],
    "about": "PDF to Images renders each page with the same engine used by Firefox, at 72 to 600 DPI. Choose PNG for sharp text and graphics, JPG for small files, or WebP for both. Select only the pages you need, preview them, and download single images or everything as a ZIP.",
    "faq": [
      {
        "q": "What DPI should I use?",
        "a": "150 DPI is good for screens and sharing, 300 DPI for printing. Higher values make much larger images."
      },
      {
        "q": "Are my files uploaded anywhere?",
        "a": "No. The PDF is processed entirely inside your browser on your own device. Nothing is uploaded to a server, so confidential documents stay private."
      }
    ]
  },
  {
    "slug": "images-to-pdf",
    "name": "Images to PDF",
    "icon": "image-plus",
    "accepts": [
      "image"
    ],
    "also": [
      "images"
    ],
    "popular": true,
    "description": "Turn JPG, PNG, WebP and other images into one PDF. Choose page size, orientation, margins and order.",
    "keywords": [
      "jpg to pdf",
      "png to pdf",
      "photo to pdf",
      "picture to pdf",
      "convert images to pdf",
      "scan to pdf",
      "combine images"
    ],
    "module": "images-to-pdf",
    "about": "Images to PDF puts your photos, scans or screenshots into a single PDF. Drag to reorder, rotate images, and choose a page size such as A4 or Letter (or match each image), portrait or landscape orientation, margins and how images fit the page. JPEG photos are embedded without recompression to keep their quality.",
    "faq": [
      {
        "q": "Are my files uploaded anywhere?",
        "a": "No. The PDF is processed entirely inside your browser on your own device. Nothing is uploaded to a server, so confidential documents stay private."
      }
    ]
  },
  {
    "slug": "pdf-organizer",
    "name": "Page Organizer",
    "icon": "layout-grid",
    "accepts": [
      "pdf"
    ],
    "featured": true,
    "description": "Rearrange PDF pages visually: drag to reorder, rotate, delete, duplicate, insert blank pages and combine files.",
    "keywords": [
      "organize pdf",
      "arrange pages",
      "sort pdf pages",
      "pdf page manager",
      "move pages",
      "rearrange pdf"
    ],
    "about": "Page Organizer shows every page as a thumbnail. Drag pages (or a whole selection) to a new place, rotate, duplicate or delete them, insert blank pages and add pages from other PDFs. Undo and redo keep you safe, and the result is saved as a new PDF in your browser.",
    "faq": [
      {
        "q": "Are my files uploaded anywhere?",
        "a": "No. The PDF is processed entirely inside your browser on your own device. Nothing is uploaded to a server, so confidential documents stay private."
      }
    ]
  },
  {
    "slug": "pdf-studio",
    "module": "editors",
    "name": "PDF Studio",
    "icon": "layers",
    "accepts": [
      "pdf"
    ],
    "description": "All-in-one PDF workspace: organise pages, annotate, sign, add watermarks and page numbers, then export.",
    "keywords": [
      "pdf workspace",
      "pdf suite",
      "all in one pdf",
      "pdf toolkit",
      "edit and organize pdf"
    ]
  },
  {
    "slug": "pdf-extract",
    "name": "Extract Pages",
    "icon": "file-output",
    "accepts": [
      "pdf"
    ],
    "module": "pages",
    "description": "Pick pages from a PDF and save them as a new PDF, or as one PDF per page.",
    "keywords": [
      "extract pdf pages",
      "save pages",
      "select pages",
      "pull pages",
      "get page from pdf"
    ]
  },
  {
    "slug": "pdf-delete-pages",
    "name": "Delete Pages",
    "icon": "file-minus",
    "accepts": [
      "pdf"
    ],
    "module": "pages",
    "description": "Remove unwanted pages from a PDF by clicking their thumbnails or typing page numbers.",
    "keywords": [
      "remove pages",
      "delete pdf page",
      "drop pages",
      "cut pages"
    ]
  },
  {
    "slug": "pdf-reorder",
    "name": "Reorder Pages",
    "icon": "arrow-up-down",
    "accepts": [
      "pdf"
    ],
    "module": "pages",
    "description": "Change the order of PDF pages by dragging thumbnails. Move selections to the start or end in one click.",
    "keywords": [
      "rearrange pdf",
      "sort pages",
      "move pages",
      "change page order"
    ]
  },
  {
    "slug": "pdf-rotate",
    "name": "Rotate PDF Pages",
    "icon": "rotate-cw",
    "accepts": [
      "pdf"
    ],
    "module": "pages",
    "description": "Rotate all pages or just some of them by 90 or 180 degrees, without losing quality.",
    "keywords": [
      "rotate pdf",
      "turn pages",
      "fix orientation",
      "landscape",
      "upside down"
    ]
  },
  {
    "slug": "pdf-duplicate",
    "name": "Duplicate Pages",
    "icon": "copy",
    "accepts": [
      "pdf"
    ],
    "module": "pages",
    "description": "Copy pages inside a PDF: duplicate selected pages once or many times, after each page or at the end.",
    "keywords": [
      "copy pages",
      "repeat page",
      "clone page",
      "duplicate pdf page"
    ]
  },
  {
    "slug": "pdf-reverse",
    "name": "Reverse Pages",
    "icon": "arrow-left-right",
    "accepts": [
      "pdf"
    ],
    "module": "pages",
    "description": "Reverse the page order of a whole PDF or of a range of pages, for example after scanning in the wrong order.",
    "keywords": [
      "reverse order",
      "flip page order",
      "backwards",
      "invert pages"
    ]
  },
  {
    "slug": "pdf-extract-odd-even",
    "name": "Extract Odd or Even Pages",
    "icon": "list-ordered",
    "accepts": [
      "pdf"
    ],
    "module": "pages",
    "description": "Save only the odd or only the even pages of a PDF, or split it into odd and even files.",
    "keywords": [
      "odd pages",
      "even pages",
      "duplex",
      "alternate pages"
    ]
  },
  {
    "slug": "pdf-delete-blank",
    "name": "Remove Pages by Range",
    "icon": "eraser",
    "accepts": [
      "pdf"
    ],
    "module": "pages",
    "description": "Delete page ranges such as 2-4, 9 from a PDF, or automatically find and remove blank pages.",
    "keywords": [
      "remove blank pages",
      "delete empty pages",
      "remove range",
      "clean scan"
    ]
  },
  {
    "slug": "pdf-annotate",
    "module": "editors",
    "name": "PDF Annotator",
    "icon": "highlighter",
    "accepts": [
      "pdf"
    ],
    "description": "Highlight, underline and strike out text, draw freehand and add sticky-note comments to a PDF.",
    "keywords": [
      "annotate pdf",
      "highlight pdf",
      "comment pdf",
      "mark up",
      "draw on pdf",
      "sticky notes"
    ]
  },
  {
    "slug": "pdf-redact",
    "module": "editors",
    "name": "Redact PDF",
    "icon": "eye-off",
    "accepts": [
      "pdf"
    ],
    "also": [
      "security"
    ],
    "description": "Black out sensitive areas for real: redacted pages are rebuilt as images so hidden text cannot be recovered.",
    "keywords": [
      "redaction",
      "black out",
      "hide text",
      "censor pdf",
      "remove sensitive information"
    ],
    "faq": [
      {
        "q": "Is the redaction permanent?",
        "a": "Yes. Pages with redaction boxes are re-rendered as images with the boxes burned in, so the original text and graphics under the boxes are removed from the file, not just covered. Other pages stay untouched."
      },
      {
        "q": "Are my files uploaded anywhere?",
        "a": "No. The PDF is processed entirely inside your browser on your own device. Nothing is uploaded to a server, so confidential documents stay private."
      }
    ]
  },
  {
    "slug": "pdf-watermark",
    "module": "stamps",
    "name": "Add Watermark",
    "icon": "droplet",
    "accepts": [
      "pdf"
    ],
    "description": "Stamp text or an image on PDF pages: diagonal or tiled, with opacity, colour, size and page selection.",
    "keywords": [
      "watermark pdf",
      "confidential stamp",
      "draft",
      "logo on pdf",
      "stamp pdf"
    ]
  },
  {
    "slug": "pdf-page-numbers",
    "module": "stamps",
    "name": "Add Page Numbers",
    "icon": "hash",
    "accepts": [
      "pdf"
    ],
    "description": "Number PDF pages in formats like 1, Page 1 of N or roman numerals, at any position, size and starting number.",
    "keywords": [
      "number pages",
      "paginate",
      "page numbering",
      "add numbers to pdf",
      "footer numbers"
    ]
  },
  {
    "slug": "pdf-header-footer",
    "module": "stamps",
    "name": "PDF Header & Footer",
    "icon": "panel-top-bottom-dashed",
    "accepts": [
      "pdf"
    ],
    "description": "Add headers and footers with your text, the file name, date and page numbers to every page of a PDF.",
    "keywords": [
      "header",
      "footer",
      "running head",
      "add text to every page"
    ]
  },
  {
    "slug": "pdf-add-date",
    "module": "stamps",
    "name": "Add Date to PDF",
    "icon": "calendar",
    "accepts": [
      "pdf"
    ],
    "description": "Stamp today's date or any date, in the format you like, onto PDF pages at the position you choose.",
    "keywords": [
      "date stamp",
      "stamp date",
      "timestamp pdf",
      "dated"
    ]
  },
  {
    "slug": "pdf-bates",
    "module": "stamps",
    "name": "Bates Numbering",
    "icon": "stamp",
    "accepts": [
      "pdf"
    ],
    "description": "Apply Bates numbers (prefix, zero-padded number, suffix) across one or many PDFs for legal document production.",
    "keywords": [
      "bates stamp",
      "legal numbering",
      "discovery",
      "document control number"
    ]
  },
  {
    "slug": "pdf-flatten",
    "module": "forms",
    "name": "Flatten PDF",
    "icon": "layers",
    "accepts": [
      "pdf"
    ],
    "description": "Turn form fields and annotations into fixed page content so they can no longer be edited.",
    "keywords": [
      "flatten form",
      "flatten annotations",
      "lock form",
      "non editable pdf"
    ],
    "faq": [
      {
        "q": "What does flattening do?",
        "a": "Form fields, comments and stamps are merged into the page so the document looks the same everywhere and can no longer be edited."
      }
    ]
  },
  {
    "slug": "pdf-form-filler",
    "module": "forms",
    "name": "Fill PDF Form",
    "icon": "text-cursor-input",
    "accepts": [
      "pdf"
    ],
    "isNew": true,
    "description": "Fill in PDF form fields (text boxes, checkboxes, dropdowns, radio buttons) and save, optionally flattened.",
    "keywords": [
      "fill form",
      "pdf form",
      "acroform",
      "fillable pdf",
      "complete form"
    ]
  },
  {
    "slug": "pdf-screenshot",
    "module": "viewers",
    "name": "PDF Screenshot",
    "icon": "crop",
    "accepts": [
      "pdf"
    ],
    "also": [
      "images"
    ],
    "description": "Select an area of any PDF page and save it as a high-resolution PNG or JPG image, or copy it to the clipboard.",
    "keywords": [
      "snip pdf",
      "capture pdf region",
      "crop page to image",
      "pdf snapshot"
    ]
  },
  {
    "slug": "pdf-to-jpg",
    "name": "PDF to JPG",
    "icon": "file-image",
    "accepts": [
      "pdf"
    ],
    "also": [
      "images"
    ],
    "module": "pdf-to-images",
    "description": "Convert each page of a PDF into a JPG image at the quality and resolution you choose.",
    "keywords": [
      "pdf to jpeg",
      "pdf to jpg converter",
      "save pdf as jpg"
    ]
  },
  {
    "slug": "pdf-to-png",
    "name": "PDF to PNG",
    "icon": "file-image",
    "accepts": [
      "pdf"
    ],
    "also": [
      "images"
    ],
    "module": "pdf-to-images",
    "description": "Convert PDF pages into crisp PNG images, with an optional transparent background.",
    "keywords": [
      "pdf to png converter",
      "save pdf as png",
      "transparent"
    ]
  },
  {
    "slug": "pdf-to-webp",
    "name": "PDF to WebP",
    "icon": "file-image",
    "accepts": [
      "pdf"
    ],
    "also": [
      "images"
    ],
    "module": "pdf-to-images",
    "description": "Convert PDF pages into compact WebP images for the web.",
    "keywords": [
      "pdf to webp converter",
      "web images"
    ]
  },
  {
    "slug": "pdf-to-text",
    "module": "text",
    "name": "PDF to Text",
    "icon": "file-text",
    "accepts": [
      "pdf"
    ],
    "also": [
      "text"
    ],
    "description": "Extract all text from a PDF with page separators. Copy it or download a .txt file.",
    "keywords": [
      "extract text",
      "pdf to txt",
      "copy text from pdf",
      "text extractor"
    ],
    "faq": [
      {
        "q": "Why is the output empty?",
        "a": "Scanned PDFs contain pictures of text, not real text. Open them in Scanned PDF to Text first, it reads the letters on your device."
      }
    ]
  },
  {
    "slug": "pdf-to-html",
    "module": "text",
    "name": "PDF to HTML",
    "icon": "code-xml",
    "accepts": [
      "pdf"
    ],
    "description": "Convert the text of a PDF into clean, simple HTML with headings and paragraphs.",
    "keywords": [
      "pdf to web page",
      "pdf to html converter",
      "semantic html"
    ]
  },
  {
    "slug": "pdf-word-counter",
    "module": "text",
    "name": "PDF Word Counter",
    "icon": "whole-word",
    "accepts": [
      "pdf"
    ],
    "also": [
      "text"
    ],
    "description": "Count words, characters, sentences and reading time in a PDF, per page and in total.",
    "keywords": [
      "word count pdf",
      "character count",
      "reading time"
    ]
  },
  {
    "slug": "pdf-images",
    "module": "viewers",
    "name": "Extract PDF Images",
    "icon": "image-down",
    "accepts": [
      "pdf"
    ],
    "also": [
      "images"
    ],
    "description": "Pull out the photos and graphics embedded in a PDF at their original resolution.",
    "keywords": [
      "extract images from pdf",
      "save pictures",
      "get images",
      "pdf image extractor"
    ]
  },
  {
    "slug": "pdf-presentation",
    "module": "viewers",
    "name": "PDF Presentation Mode",
    "icon": "presentation",
    "accepts": [
      "pdf"
    ],
    "description": "Present a PDF full screen like slides, with keyboard and swipe navigation, a timer and a laser pointer.",
    "keywords": [
      "slideshow",
      "present pdf",
      "fullscreen pdf",
      "pdf slides"
    ]
  },
  {
    "slug": "pdf-compare",
    "module": "viewers",
    "name": "Compare PDFs",
    "icon": "git-compare",
    "accepts": [
      "pdf"
    ],
    "description": "Find differences between two PDFs: side by side, overlay, blink, pixel difference and a text diff.",
    "keywords": [
      "diff pdf",
      "compare documents",
      "pdf difference",
      "changes between versions"
    ]
  },
  {
    "slug": "pdf-inspector",
    "module": "inspect",
    "name": "PDF Metadata Editor",
    "icon": "file-search",
    "accepts": [
      "pdf"
    ],
    "description": "View and edit PDF metadata: title, author, subject, keywords, creator, producer and dates.",
    "keywords": [
      "pdf properties",
      "edit metadata",
      "document info",
      "change pdf title",
      "author"
    ]
  },
  {
    "slug": "pdf-remove-metadata",
    "module": "inspect",
    "name": "Remove PDF Metadata",
    "icon": "shield-check",
    "accepts": [
      "pdf"
    ],
    "also": [
      "security"
    ],
    "description": "Strip hidden information from PDFs: document info, XMP metadata, and optionally attachments and scripts.",
    "keywords": [
      "clean metadata",
      "anonymize pdf",
      "privacy",
      "strip info"
    ]
  },
  {
    "slug": "pdf-size-analyzer",
    "module": "inspect",
    "name": "PDF Size Analyzer",
    "icon": "gauge",
    "accepts": [
      "pdf"
    ],
    "description": "See what makes a PDF large: images, fonts, page content and other data, per type and per page.",
    "keywords": [
      "why is my pdf so big",
      "pdf size breakdown",
      "analyze pdf"
    ]
  },
  {
    "slug": "pdf-structure",
    "module": "inspect",
    "name": "PDF Structure Inspector",
    "icon": "list-tree",
    "accepts": [
      "pdf"
    ],
    "description": "Inspect a PDF's internals: version, pages, fonts, images, forms, attachments, encryption, tags and bookmarks.",
    "keywords": [
      "pdf analyzer",
      "pdf internals",
      "pdf info",
      "tagged pdf",
      "object tree"
    ]
  },
  {
    "slug": "pdf-page-counter",
    "module": "inspect",
    "name": "PDF Page Counter",
    "icon": "tally-5",
    "accepts": [
      "pdf"
    ],
    "description": "Count pages in one or many PDFs at once, with paper sizes and orientation. Export the totals as CSV.",
    "keywords": [
      "count pages",
      "number of pages",
      "batch page count"
    ]
  },
  {
    "slug": "pdf-page-dimensions",
    "module": "inspect",
    "name": "PDF Page Size & Orientation",
    "icon": "ruler",
    "accepts": [
      "pdf"
    ],
    "description": "Show the size of every page in mm, inches and points, the paper format, orientation and all page boxes.",
    "keywords": [
      "page size",
      "paper size",
      "pdf dimensions",
      "a4 or letter",
      "mediabox"
    ]
  },
  {
    "slug": "pdf-version",
    "module": "inspect",
    "name": "PDF Version Checker",
    "icon": "badge-info",
    "accepts": [
      "pdf"
    ],
    "description": "Check which PDF version a file declares and which features it uses, for several files at once.",
    "keywords": [
      "pdf version",
      "pdf 1.4",
      "pdf 1.7",
      "pdf 2.0",
      "pdf/a"
    ]
  },
  {
    "slug": "pdf-fonts",
    "module": "inspect",
    "name": "PDF Font Inspector",
    "icon": "type",
    "accepts": [
      "pdf"
    ],
    "description": "List every font in a PDF and see whether it is embedded, subset or missing, with its type and encoding.",
    "keywords": [
      "fonts in pdf",
      "embedded fonts",
      "missing fonts",
      "font check"
    ]
  },
  {
    "slug": "pdf-attachments",
    "module": "inspect",
    "name": "PDF Attachment Extractor",
    "icon": "paperclip",
    "accepts": [
      "pdf"
    ],
    "description": "Find and download files attached inside a PDF (embedded files and file attachment annotations).",
    "keywords": [
      "embedded files",
      "pdf attachments",
      "portfolio",
      "extract attachment"
    ]
  },
  {
    "slug": "pdf-color-space",
    "module": "inspect",
    "name": "PDF Color Space Inspector",
    "icon": "palette",
    "accepts": [
      "pdf"
    ],
    "description": "Check whether a PDF uses RGB, CMYK, grayscale, spot or ICC colours, per page and per image.",
    "keywords": [
      "cmyk check",
      "print ready",
      "color space",
      "rgb or cmyk",
      "preflight"
    ]
  },
  {
    "slug": "jpg-to-pdf",
    "name": "JPG to PDF",
    "icon": "file-image",
    "accepts": [
      "image"
    ],
    "also": [
      "images"
    ],
    "module": "images-to-pdf",
    "isNew": true,
    "description": "Convert JPG photos into a PDF without recompressing them. Set page size, margins and order.",
    "keywords": [
      "jpeg to pdf",
      "photo to pdf",
      "jpg converter"
    ]
  },
  {
    "slug": "png-to-pdf",
    "name": "PNG to PDF",
    "icon": "file-image",
    "accepts": [
      "image"
    ],
    "also": [
      "images"
    ],
    "module": "images-to-pdf",
    "isNew": true,
    "description": "Convert PNG images and screenshots into a PDF, keeping transparency and sharp edges.",
    "keywords": [
      "png converter",
      "screenshot to pdf"
    ]
  },
  {
    "slug": "text-to-pdf",
    "module": "convert",
    "name": "Text to PDF",
    "icon": "file-type",
    "accepts": [
      "text"
    ],
    "also": [
      "text"
    ],
    "description": "Turn plain text into a neat PDF. Choose the font, size, margins, page size and line spacing.",
    "keywords": [
      "txt to pdf",
      "convert text file",
      "notes to pdf"
    ]
  },
  {
    "slug": "markdown-to-pdf",
    "module": "convert",
    "name": "Markdown to PDF",
    "icon": "file-code",
    "accepts": [
      "text"
    ],
    "also": [
      "text"
    ],
    "description": "Write or paste Markdown and export a nicely styled PDF with headings, lists, tables and code.",
    "keywords": [
      "md to pdf",
      "readme to pdf",
      "markdown converter"
    ]
  },
  {
    "slug": "docx-to-pdf",
    "module": "convert",
    "name": "Word to PDF",
    "icon": "file-text",
    "accepts": [
      "docx"
    ],
    "description": "Convert Word (.docx) documents to PDF in your browser. Text, headings, lists, tables and images are kept.",
    "keywords": [
      "doc to pdf",
      "word converter",
      "docx converter",
      "microsoft word"
    ]
  },
  {
    "slug": "pptx-to-pdf",
    "name": "PowerPoint to PDF",
    "icon": "presentation",
    "description": "Convert PowerPoint (.pptx) slides to PDF: text boxes, images and basic shapes are laid out on each slide.",
    "keywords": [
      "ppt to pdf",
      "slides to pdf",
      "presentation converter",
      "pptx"
    ]
  },
  {
    "slug": "html-to-pdf",
    "module": "convert",
    "name": "HTML to PDF",
    "icon": "code-xml",
    "accepts": [
      "text"
    ],
    "also": [
      "developer"
    ],
    "description": "Paste HTML (or open a file), preview it safely and export it as a PDF.",
    "keywords": [
      "web page to pdf",
      "html converter",
      "html2pdf"
    ]
  },
  {
    "slug": "excel-to-pdf",
    "name": "Excel to PDF",
    "icon": "file-spreadsheet",
    "accepts": [
      "xlsx",
      "csv"
    ],
    "also": [
      "data"
    ],
    "isNew": true,
    "description": "Convert Excel or CSV sheets into clean, paginated PDF tables with repeating headers.",
    "keywords": [
      "xlsx to pdf",
      "spreadsheet to pdf",
      "csv to pdf",
      "table to pdf"
    ]
  },
  {
    "slug": "latex-editor",
    "name": "LaTeX Editor",
    "icon": "sigma",
    "accepts": [
      "text"
    ],
    "also": [
      "text"
    ],
    "description": "Write LaTeX maths with a live preview and export it as PDF, PNG or HTML. Includes templates for common formulas.",
    "keywords": [
      "latex",
      "katex",
      "math editor",
      "equation editor",
      "formula to pdf"
    ]
  },
  {
    "slug": "pdf-unlock",
    "name": "Unlock PDF",
    "icon": "lock-open",
    "accepts": [
      "pdf"
    ],
    "also": [
      "security"
    ],
    "module": "security",
    "description": "Remove the password and restrictions from a PDF you have the password for, and save an unprotected copy.",
    "keywords": [
      "remove password",
      "decrypt pdf",
      "pdf password remover",
      "unprotect"
    ],
    "faq": [
      {
        "q": "Can this crack a PDF without the password?",
        "a": "No. If the file needs a password to open, you must know it. Files that only restrict printing or copying (no open password) can be unlocked directly."
      }
    ]
  },
  {
    "slug": "pdf-protect",
    "name": "Protect PDF",
    "icon": "lock",
    "accepts": [
      "pdf"
    ],
    "also": [
      "security"
    ],
    "module": "security",
    "description": "Encrypt a PDF with a password using AES-256, and optionally restrict printing, copying and editing.",
    "keywords": [
      "password protect pdf",
      "encrypt pdf",
      "secure pdf",
      "lock pdf",
      "aes"
    ],
    "faq": [
      {
        "q": "How strong is the protection?",
        "a": "Files are encrypted with AES-256, the strongest standard PDF encryption, supported by Adobe Reader, browsers and all modern PDF apps. Use a long password: it is the only key."
      },
      {
        "q": "Can I recover a forgotten password?",
        "a": "No. Neither we nor this tool keep a copy of your password or file, so keep the password somewhere safe."
      }
    ]
  },
  {
    "slug": "pdf-change-password",
    "name": "Change PDF Password",
    "icon": "key-round",
    "accepts": [
      "pdf"
    ],
    "also": [
      "security"
    ],
    "module": "security",
    "description": "Open a protected PDF with its current password and save it with a new password.",
    "keywords": [
      "change password",
      "new password",
      "reset pdf password"
    ]
  },
  {
    "slug": "pdf-restrict",
    "name": "Restrict PDF Permissions",
    "icon": "shield",
    "accepts": [
      "pdf"
    ],
    "also": [
      "security"
    ],
    "module": "security",
    "description": "Stop a PDF from being printed, copied or edited without a password, while still letting anyone open it.",
    "keywords": [
      "permissions",
      "prevent copy",
      "disable printing",
      "owner password",
      "no edit"
    ]
  },
  {
    "slug": "pdf-n-up",
    "name": "N-up PDF",
    "icon": "grid-2x2",
    "accepts": [
      "pdf"
    ],
    "module": "layout",
    "description": "Print several pages per sheet: 2, 4, 6, 9 or 16 PDF pages arranged on each page, with margins and borders.",
    "keywords": [
      "pages per sheet",
      "2 up",
      "4 up",
      "handout",
      "multiple pages per page"
    ]
  },
  {
    "slug": "pdf-booklet",
    "name": "PDF Booklet Maker",
    "icon": "book-open",
    "accepts": [
      "pdf"
    ],
    "module": "layout",
    "description": "Rearrange pages two per sheet in booklet order so they can be printed double-sided, folded and stapled.",
    "keywords": [
      "booklet",
      "saddle stitch",
      "imposition",
      "zine",
      "brochure"
    ]
  },
  {
    "slug": "pdf-crop",
    "name": "Crop PDF",
    "icon": "crop",
    "accepts": [
      "pdf"
    ],
    "module": "layout",
    "description": "Trim the margins of PDF pages by a set amount, or detect and remove white space automatically.",
    "keywords": [
      "trim pdf",
      "remove margins",
      "crop margins",
      "white space"
    ]
  },
  {
    "slug": "pdf-resize",
    "name": "Resize PDF Pages",
    "icon": "scaling",
    "accepts": [
      "pdf"
    ],
    "module": "layout",
    "description": "Change the page size of a PDF to A4, Letter, A3, A5, Legal or a custom size, scaling the content to fit.",
    "keywords": [
      "change page size",
      "a4 to letter",
      "scale pdf",
      "resize pdf"
    ]
  },
  {
    "slug": "pdf-margins",
    "name": "Add Margins to PDF",
    "icon": "frame",
    "accepts": [
      "pdf"
    ],
    "module": "layout",
    "description": "Add white space around PDF pages, for binding, notes or printing, on all sides or only some.",
    "keywords": [
      "add margin",
      "binding margin",
      "padding",
      "gutter"
    ]
  },
  {
    "slug": "pdf-interleave",
    "name": "Merge Front & Back Scans",
    "icon": "between-horizontal-start",
    "accepts": [
      "pdf"
    ],
    "module": "layout",
    "description": "Combine a PDF of front sides with a PDF of back sides into one correctly ordered double-sided document.",
    "keywords": [
      "interleave",
      "duplex scan",
      "alternate merge",
      "odd even merge"
    ]
  },
  {
    "slug": "pdf-grayscale",
    "module": "viewers",
    "name": "Grayscale PDF",
    "icon": "contrast",
    "accepts": [
      "pdf"
    ],
    "isNew": true,
    "description": "Convert a colour PDF to black and white for cheaper, print-friendly copies.",
    "keywords": [
      "black and white pdf",
      "remove color",
      "monochrome",
      "greyscale"
    ]
  },
  {
    "slug": "pdf-split-by-size",
    "name": "Split PDF by File Size",
    "icon": "file-archive",
    "accepts": [
      "pdf"
    ],
    "isNew": true,
    "description": "Split a large PDF into parts that each stay under a size limit, for email attachments or upload forms.",
    "keywords": [
      "split by size",
      "email limit",
      "under 10mb",
      "chunk pdf"
    ]
  }
]);
