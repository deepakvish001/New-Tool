# Tool ownership plan

Each group owns a set of slugs. A slug is implemented exactly once, by its owner; other categories list it through the owner's `also: [...]`. Only create or edit files you own.

| Group | Writes metadata to | Implementation files | Plan |
|---|---|---|---|
| images-a | `src/tools/images/meta.ts` | `src/tools/images/*.ts` for its slugs | images-a.md |
| images-b | `src/tools/images/meta.fx.ts` | `src/tools/images/*.ts` for its slugs (shared helpers: `_fx*.ts`) | images-b.md |
| pdf | `src/tools/pdf/meta.ts` | `src/tools/pdf/` | pdf.md |
| data-text | `src/tools/data/meta.ts`, `src/tools/text/meta.ts` | `src/tools/data/`, `src/tools/text/` | data-text.md |
| developer | `src/tools/developer/meta.ts` | `src/tools/developer/` | developer.md |
| design-social | `src/tools/design/meta.ts`, `src/tools/social/meta.ts` | `src/tools/design/`, `src/tools/social/` | design-social.md |
| utilities-business | `src/tools/utilities/meta.ts`, `src/tools/business/meta.ts` | `src/tools/utilities/`, `src/tools/business/` | utilities-business.md |
| india-security-files | `src/tools/india/meta.ts`, `src/tools/security/meta.ts`, `src/tools/files/meta.ts` | those folders | india-security-files.md |
| media | `src/tools/media/meta.ts` | `src/tools/media/` | media.md |

images-a and images-b share the `images` folder: helper files must be prefixed `_a-` (images-a) or `_fx-` (images-b) so they never collide. Module file names are the slugs, which are unique.

Existing example tools (keep them, improve if you like): text/word-counter, text/case (uppercase, lowercase), utilities/percentage-calculator, utilities/length-converter, images/grayscale-image (in images/meta.fx.ts, owned by images-b), developer/uuid-generator, files/file-hash.

Each plan lists: `slug` — Name — what it does [also: other categories]. Names and descriptions are hints: write your own clear descriptions. Plans marked **NEW** are extra tools beyond the reference site (set `isNew: true`). You may add more good NEW tools that fit your category if time allows, but finish the listed ones first, and never duplicate a slug owned by another group (search `docs/plan/*.md` first).
