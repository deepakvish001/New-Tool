# Chrome extension

One purpose: get a file ready to upload. Choose, drop or paste a file in the side panel and it shows what fits that file. Plain JavaScript, no remote code, English and Hindi.

| File | What the panel offers |
|---|---|
| Photo | KB limit, width and height, JPG, PNG, WebP or one PDF |
| PDF | Under a KB limit, join (also with photos), take out pages, pages to JPG |
| Anything else | Links to the right tools on the website |

- `background.js`: the right-click menu on pictures and on links to a PDF.
- `panel.html`, `panel.css`, `panel.js`: the side panel.
- `worker.js`, `engine.js`: pictures, in a worker because a page encodes pictures only in idle time.
- `pdf.js`: opens and draws PDFs (pdf.js) and decides how to get under a limit. `pdf-worker.js`: writes PDFs (pdf-lib).
- `others.js`: which website tools belong to which file type. `rpc.js`: questions and answers between page and worker. `zip.js`: several results in one ZIP.
- `vendor/`: the two PDF libraries. Not in Git: `node scripts/extension.mjs` copies them from `node_modules`.
- **Permissions:** nothing that shows a warning at install. A file on a web page is read in this order: inside the page it was clicked on, from an address that is open to everyone, and only then after asking for that one site (`optional_host_permissions`).
- **Try it:** `npm install`, `node scripts/extension.mjs`, then `chrome://extensions`, Developer mode, Load unpacked, choose this folder.
- **Upload:** raise `version` in `manifest.json` and run `node scripts/extension.mjs`. It writes `dist-extension/Tuloza-extension-<version>.zip`.
