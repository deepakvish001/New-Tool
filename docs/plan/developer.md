# developer — developer tools

Metadata: `src/tools/developer/meta.ts` (already has uuid-generator). Category `developer`.
Libraries: sql-formatter, js-beautify (html/css/js), terser (JS minify), csso (CSS minify), js-yaml, fast-xml-parser, cronstrue + cron-parser, ua-parser-js, @noble/hashes (md5/ripemd160 in `@noble/hashes/legacy.js`, sha3 in `@noble/hashes/sha3.js`), diff, marked, dompurify, highlight.js. Web Crypto for SHA/HMAC/keys.

## Reference tools (must build all)
- `regex-tester` — live matching, groups table, replace, flags, explanation of tokens. popular, featured
- `regex-library` — Regex Patterns — ready-made patterns (email, URL, IP, dates, Indian PIN/phone…) with test box
- `diff-checker` — Diff Checker — side by side & unified, ignore whitespace/case, line/word level. popular, featured
- `jwt-decoder` — decode header/payload, exp/iat as dates, verify HMAC (HS256/384/512) with secret [also: security]. popular
- `base64` — Base64 Encoder — text (UTF-8) or file → base64 / data URL [also: security]. popular
- `base64-decode` — Base64 Decoder — to text or downloadable file (detect type)
- `url-encoder`, `url-decoder` — encodeURIComponent/encodeURI, parse query
- `html-entities` (HTML Encoder), `html-decode`
- `hash-generator` — MD5, SHA-1/256/384/512, SHA3, RIPEMD-160, HMAC; text or file [also: security]. popular
- `nanoid-generator` — custom alphabet & size
- `timestamp-converter` — Unix ⇄ ISO 8601/human, time zones, ms/s detection [also: utilities]. popular
- `unix-timestamp` — Unix Timestamp — live current epoch, convert [also: utilities]
- `sql-formatter` (dialects), `sql-minifier`
- `yaml-formatter` — validate/format YAML
- `xml-formatter` (pretty/minify/validate), `xml-validator`
- `cron-helper` — explain cron (cronstrue), next N runs (cron-parser), builder UI
- `http-status` — HTTP status code reference with search
- `mime-lookup` — extension ⇄ MIME [also: files]
- `user-agent` — User-Agent Inspector (ua-parser-js)
- `browser-info` — Browser Info — capabilities, screen, features
- `keyboard-tester` — Keyboard Inspector — key, code, keyCode, modifiers, event log
- `hex-encoder`, `hex-decoder`, `binary-converter` (text⇄binary), `ascii-converter`, `octal-converter`, `unicode-converter` (\u escapes), `code-point-converter` (U+), `base32-encoder` (RFC 4648), `rot13`, `morse-code` (with audio playback)
- `unicode-inspector` — code point, category, UTF-8/16 bytes per character [also: text]
- `url-parser`, `url-cleaner` (strip tracking params) [also: social, security], `utm-cleaner`, `query-string-builder`, `query-string-parser`, `utm-builder` [also: social, business]
- `http-client` — HTTP Client — send GET/POST/PUT/PATCH/DELETE from the browser with headers/body; show status, headers, timing; explain CORS errors clearly. Requests go only where the user points them.
- `curl-converter` — cURL → fetch, Axios, Python requests, Go, PHP, Node
- `curl-generator`, `fetch-generator`, `axios-generator`, `httpie-generator` — request form → command/code
- `http-headers-reference`, `git-commands` (Git Command Reference with search), `ascii-table`
- `gitignore-generator` — templates (Node, Python, Java, Go, Rust, macOS, Windows, JetBrains, VS Code…) combinable
- `conventional-commit` — Conventional Commit Builder
- `git-branch-name` — Git Branch Name Generator
- `semver-calculator` (compare, bump, npm range check), `semver-parser`
- `github-url-parser` — owner/repo/branch/path, raw & ZIP links
- `sql-insert-generator` — rows → INSERT for PostgreSQL/MySQL/SQLite/SQL Server
- `sql-in-clause` — list → IN (...) with quoting
- `html-formatter`, `html-minifier`, `css-formatter` [also: design], `css-minifier`
- `html-playground` — HTML/CSS/JS Playground in a sandboxed iframe, live preview, console capture
- `css-playground` [also: design], `javascript-playground` (sandboxed iframe, console output; no network)
- `regex-escape`, `regex-splitter`, `regex-match-extractor`
- `jwt-generator` — JWT Generator / Signer — HS256/384/512 (WebCrypto HMAC), RS256/PS256/ES256 (WebCrypto with PEM import), EdDSA if supported [also: security]
- `subnet-calculator` — Subnet / CIDR Calculator (IPv4) — network, broadcast, range, hosts, mask, wildcard, binary
- `cidr-splitter` — Subnet Splitter
- `ip-range-to-cidr`
- `ipv6-calculator` — expand/compress, prefix ranges
- `ip-converter` — dotted ⇄ decimal ⇄ hex ⇄ binary
- `chmod-calculator` — symbolic ⇄ octal with checkboxes
- `number-base-converter` — base 2–36, big integers (BigInt) [also: utilities]
- `hex-viewer` is owned by the files group (don't build here)

## NEW tools (isNew: true)
- `js-formatter` — JavaScript Beautifier (js-beautify)
- `js-minifier` — JavaScript Minifier (terser), shows savings
- `json-to-go`, `json-to-python`, `json-to-zod`, `json-to-rust` — types from a JSON sample (one module, map by slug)
- `docker-run-to-compose` — docker run → docker-compose.yml converter
- `dotenv-to-json` — dotenv file ⇄ JSON converter (KEY=value lines)
- `meta-tag-generator` — SEO Meta Tag Generator — title, description, Open Graph, Twitter card, live search/social preview (neutral styling)
- `robots-txt-generator` — robots.txt Generator
- `sitemap-generator` — XML Sitemap Generator from a list of URLs
- `htaccess-redirect-generator` — Apache / Nginx redirect rule generator
- `html-table-generator` — HTML Table Generator — editable grid → HTML (+ CSS)
- `string-escape` — String Escaper — escape/unescape for JS, JSON, Java, C#, Python, SQL, CSV, regex, shell
