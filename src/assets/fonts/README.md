# Fonts

Both families are by Ek Type, Mumbai, and are drawn with Latin and Devanagari together.
Both are under the SIL Open Font License 1.1 (https://openfontlicense.org).

- Baloo 2: Copyright 2019 The Baloo 2 Project Authors (https://github.com/EkType/Baloo2)
- Mukta: Copyright (c) 2014 Girish Dalvi, Ek Type (https://github.com/EkType/Mukta)

Cut down with fonttools from the Fontsource packages. `src/styles/fonts.css` loads each file only for the letters it holds.

| File | Holds |
| --- | --- |
| baloo2-latin | English letters and figures, weight 500 to 700 |
| baloo2-rupee, mukta-rupee-400, mukta-rupee-600 | only the rupee sign |
| baloo2-devanagari | Hindi headings, weight 600 |
| baloo2-site-hindi | only the few Hindi words shown on English pages (list below) |
| mukta-latin-400, mukta-latin-600 | English text |
| mukta-devanagari-400, mukta-devanagari-600 | Hindi text |

Words in baloo2-site-hindi: हिन्दी हिंदी नमस्ते दुनिया खाता धन्यवाद बायोडाटा अ क म प ट फ़ोटो फोटो करो को.
A new Hindi word on an English page needs a new cut, or it falls back to the full file.
