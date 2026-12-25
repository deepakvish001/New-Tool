# Chrome extension

One purpose: bring a picture to the KB size, pixels and format that is needed. Right-click a picture on any page, or open the side panel and choose, drop or paste pictures. Plain JavaScript, no build step, no remote code, English and Hindi.

- `background.js`: the right-click menu.
- `panel.html`, `panel.css`, `panel.js`: the side panel.
- `worker.js`, `engine.js`: the conversion, in a worker because a page encodes pictures only in idle time.
- **Permissions:** nothing that shows a warning at install. A picture is read in this order: inside the page it is shown on, from an address that is open to everyone, and only then after asking for that one site (`optional_host_permissions`).
- **Try it:** `chrome://extensions`, Developer mode, Load unpacked, choose this folder.
- **Upload:** raise `version` in `manifest.json` and zip the contents of this folder without this file.
