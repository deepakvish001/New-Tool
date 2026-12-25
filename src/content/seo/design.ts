import type { SeoFile } from './types';

export default {
  // ---------------------------------------------------------------- colors
  'color-shades-generator': {
    title: 'Tint & Shade Generator (50 to 950 Scale)',
    about:
      'You have one brand color and need the light background, the hover state and the dark text version of it. This page builds an 11-step scale from 50 to 950 around the color you give. The perceptual method works in OKLCH, so steps look evenly spaced and the hue does not drift. You can shift the hue toward the ends, change the saturation, or switch to plain mixing with white and black. Give the color a name and export it as CSS variables, Tailwind v3 or v4, SCSS or JSON.',
    steps: [
      'Pick or paste your base color.',
      'Choose "Perceptual (OKLCH)" or "Mix white/black" and adjust hue shift and saturation.',
      'Type a token name such as brand, and choose HEX, RGB, HSL or OKLCH for the export.',
      'Click a swatch to copy one color, or copy the whole scale from the Export panel.',
    ],
    faq: [
      { q: 'Will my exact brand color be in the scale?', a: 'Yes, if "Keep my exact color in the scale" is ticked, which is the default. It lands on the step closest to its own lightness, which is not always 500. Changing hue shift or saturation moves it off the exact value.' },
      { q: 'What is the difference between a tint and a shade?', a: 'A tint is a color made lighter, a shade is one made darker. In a 50 to 950 scale the low numbers are tints and the high numbers are shades.' },
      { q: 'Which steps should I use for text and backgrounds?', a: 'A common starting point is 50 or 100 for soft backgrounds, 500 or 600 for buttons and 800 or 900 for text. Swatches marked AA are dark enough for white text, or for use as text on white. Hover over any swatch to read its contrast ratio against white and black.' },
    ],
  },
  'color-name-finder': {
    title: 'What Color Is This? HEX to Color Name',
    about:
      'Paste a HEX, RGB or HSL value and read the nearest color name in plain words. The list holds the 148 names that CSS understands and about 950 common names collected in a public color survey, such as "dusty lavender" or "battleship grey". Next to the best match you see the closest dozen, each with a difference score, so you can choose the wording that fits. Helpful when you describe a product color, label a chart or fill in a paint or fabric order.',
    faq: [
      { q: 'What does the ΔE number mean?', a: 'It shows how far a named color is from yours. Near 0 it is practically the same color, and the higher it goes the easier the difference is to see. "Exact" means the two match.' },
      { q: 'Can I use these names in my CSS?', a: 'Only the ones marked "CSS color name". Switch to "CSS names only" to see just those. The survey names are for people, so in code use the HEX value.' },
      { q: 'How do I name a color from a photo?', a: 'First read its HEX code with an image color picker, then paste that code here.' },
    ],
  },
  'tailwind-colors': {
    title: 'Tailwind CSS Colors: HEX, RGB & OKLCH',
    about:
      'The default Tailwind palette on one screen, with a switch between version 4 and version 3. The two are not identical: v4 defines its colors in OKLCH, v3 in HEX. Set "Copy as" once, for example to bg-red-500, a CSS variable, HEX or OKLCH, and every click then copies in that form. Type "blue" or "gray" in the filter to hide the rest. Good for matching a design file to a class, or for borrowing a well-made palette in a project that does not use Tailwind.',
    steps: [
      'Choose Tailwind v4 or v3, whichever your project uses.',
      'Set "Copy as" to a class, a CSS variable, HEX, RGB, HSL or OKLCH.',
      'Filter by name if you like, then click a shade to copy it.',
    ],
    faq: [
      { q: 'Did Tailwind colors change between v3 and v4?', a: 'Yes. Version 4 redefined the default palette in OKLCH, so the same class can look slightly different after an upgrade. Compare both here before you move a brand color.' },
      { q: 'Why are the HEX values for v4 only approximate?', a: 'Some OKLCH colors are more vivid than HEX can describe. For those, the HEX shown is the closest color inside the sRGB range.' },
      { q: 'How do I use a Tailwind color in plain CSS?', a: 'In a v4 project use the variable, for example var(--color-blue-500). Outside Tailwind, copy the HEX or OKLCH value.' },
    ],
  },
  // ---------------------------------------------------------------- gradients & backgrounds
  'mesh-gradient-generator': {
    about:
      'A mesh gradient is several soft color spots melting into each other, the look you see behind app screens and landing page headers. Start from a preset or press Randomize, then drag the round handles on the picture to move each spot. Every spot has its own color and spread, and you can use two to six of them over a base color. Save it as PNG, JPG or WebP in a ready size or up to 8000 px a side, or copy the CSS and skip the image file.',
    steps: [
      'Pick a preset or press Randomize.',
      'Drag the handles on the preview and set color and spread for each point.',
      'Choose a size and format, then press Download, or copy the CSS.',
    ],
    faq: [
      { q: 'Should I use the CSS or the image?', a: 'For a website the CSS is lighter and stays sharp on every screen. Take the image for slides, social posts, wallpapers and design apps.' },
      { q: 'Why do I see bands in the gradient?', a: 'Large areas of nearly the same color can show steps, mostly in JPG files and on some screens. PNG helps, and so does a light grain on top.' },
    ],
  },
  'background-generator': {
    title: 'Wallpaper Maker & Background Generator',
    about:
      'Make an original wallpaper or banner background without a photo. Six styles are built in: soft blobs, gradient, layered waves, circles, low poly and diagonal bands. Choose two to four colors, then slide "Variation" to go through 500 versions of the same idea. Grain and vignette take away the flat computer look. Sizes for phones, iPad, laptops, 4K screens, an X header and a LinkedIn banner are listed, and you can type your own up to 8000 px. Downloads come as PNG, JPG or WebP.',
    faq: [
      { q: 'What size should my wallpaper be?', a: 'Match your screen in pixels. For phones, the list has 1179 × 2556 for an iPhone and 1080 × 2400 for many Android phones. If yours differs, look up its resolution and choose Custom size.' },
      { q: 'How do I get the same background again in another size?', a: 'Leave the settings and the Variation number as they are and change only the size. Shapes follow the new proportions, so check the preview.' },
      { q: 'PNG or JPG for a wallpaper?', a: 'PNG keeps smooth color changes clean but is larger, more so with grain. JPG is much smaller and usually fine for a phone.' },
    ],
  },
  'pattern-generator': {
    title: 'Seamless Pattern Generator: SVG & PNG',
    about:
      'Fourteen repeating patterns, from dots, stripes and checks to hexagons, scales and a blueprint grid. Set the colors, tile size, line thickness, rotation and opacity, or make the background transparent and lay the pattern over something else. The SVG stays sharp at any print size, the PNG goes up to 8000 px, and there is a single tile for design apps that repeat it themselves. Use it for packaging, slide backgrounds, scrapbook paper or a website.',
    faq: [
      { q: 'Is the pattern really seamless?', a: 'The single tile is, so its edges line up when repeated. A full-size PNG is cut at the size you choose, which can fall in the middle of a tile. To repeat a pattern, use the SVG tile.' },
      { q: 'Does rotation work in the CSS version?', a: 'Yes. A turned tile cannot be repeated by CSS, so the code then holds an SVG that fills the whole element and repeats the pattern inside. For slanted stripes without any SVG, use the CSS pattern generator.' },
      { q: 'Which file do I need for printing?', a: 'SVG if the print shop or your software accepts it, since it has no fixed resolution. Otherwise a PNG at 300 pixels per inch of the printed size.' },
    ],
  },
  'css-pattern-generator': {
    about:
      'Backgrounds made only of CSS gradients, so there is no image to load. Sixteen patterns are ready, among them polka dots, diagonal stripes, checkerboard, bricks, plus signs, graph paper and zigzag. Change the two colors, the size and the opacity, then paste the few lines into any selector. The code uses ordinary linear, radial and conic gradients. If you need an SVG or PNG file for print or a design app, use the pattern generator with downloads.',
    faq: [
      { q: 'Do CSS patterns slow down a page?', a: 'Hardly. The rule is a few hundred bytes and the browser draws it, so no request is needed. Very small sizes on a huge area take slightly more work to paint.' },
      { q: 'How do I put a pattern behind the whole page?', a: 'Move the declarations from .pattern to body. Lower "Pattern opacity" first so that text on top stays easy to read.' },
      { q: 'Can I animate it?', a: 'Yes, by animating background-position over a distance equal to the pattern size, which makes the loop seamless. The animation code is not included here.' },
    ],
  },
  'noise-texture-generator': {
    title: 'Grain Texture Generator: Noise PNG',
    about:
      'Flat colors and smooth gradients can look a little plastic. A fine grain fixes that. Put film grain, white noise, color noise or speckles on a solid color or a gradient, or choose the transparent base to get an overlay you can drop on photos and designs. Set intensity, grain size and density, and use "Variation" for a new random layout. The default size is a 2048 px square and custom sizes go to 8000 px.',
    faq: [
      { q: 'How do I add grain to my own photo?', a: 'Choose the transparent base, download a PNG and place it above the photo in your editor. Blend modes such as Overlay or Soft Light look natural. Lower the layer opacity until you only just notice it.' },
      { q: 'Why is the file so large?', a: 'Random dots cannot be compressed well. JPG or WebP is far smaller if you do not need transparency, or use a smaller size.' },
      { q: 'Does the texture tile without a visible edge?', a: 'Fine grain on a solid or transparent base usually repeats without a line you would notice. A gradient base will show where one copy ends and the next begins.' },
    ],
  },
  'css-noise-generator': {
    title: 'CSS Grain & Noise Background Generator',
    about:
      'Adds a grainy texture to a web background without an image file. The noise is a tiny SVG with a feTurbulence filter placed inside the CSS rule, blended over a solid color or a gradient. Raise the frequency for finer grain, lower the strength for a paper feel, and try overlay, soft-light or multiply to change how it mixes. The tile is stitched, so it repeats without seams. You can also copy just the SVG and use it elsewhere.',
    faq: [
      { q: 'Is CSS noise better than a PNG texture?', a: 'It is much smaller to download, around half a kilobyte, and easy to recolor. The browser has to draw it, though, so on very large or animated areas a small PNG can scroll more smoothly.' },
      { q: 'Why does the grain look different in another browser?', a: 'Each browser draws the filter itself, so the dots are not identical. Check the result on a phone too, since dense screens make fine grain almost invisible.' },
    ],
  },
  'gradient-text-generator': {
    title: 'CSS Gradient Text Generator',
    about:
      'Color a heading with a gradient that shows through the letters. Type your own text, choose two or three colors and an angle, and adjust size, weight and font until it reads well. The letters stay real text that can be selected and searched. "Animated shimmer" makes the colors slide across, and the code turns that off for visitors who ask their device for less motion. The Tailwind classes use the same colors and angle, and with the shimmer they come with a few lines for your CSS file.',
    faq: [
      { q: 'Why is my gradient text invisible on some pages?', a: 'The letters are transparent and only the background gives them color. If another rule removes that background, nothing is left to see. Keep the background and background-clip lines together on the same element.' },
      { q: 'Does it work in all browsers?', a: 'Current browsers support it, and the code includes the -webkit- line for older ones. Check the lightest color against your page background, because that end of the word is where text becomes hard to read.' },
    ],
  },
  // ---------------------------------------------------------------- CSS generators
  'css-shadow': {
    title: 'CSS Box Shadow Generator',
    about:
      'One shadow often looks heavy, while three or four faint ones look like real depth. Here you stack up to 16 layers and set offset, blur, spread, color and opacity for each, or tick inset for an inner shadow. Presets cover soft, floating, glow, ring and several elevation levels. Match the box and page color to your design, because a shadow that works on white can vanish on grey. Copy the CSS, a Tailwind class or the bare value.',
    faq: [
      { q: 'What do the numbers in box-shadow mean?', a: 'In order: horizontal offset, vertical offset, blur, spread, color. So 0 10px 30px -12px moves the shadow 10px down, softens it over 30px and shrinks it by 12px, which keeps it from showing at the sides.' },
      { q: 'How do I put a shadow on only one side?', a: 'Move it with an offset and use a negative spread of about the same size as the blur. For the bottom only, try 0 12px 12px -12px.' },
      { q: 'How do I shadow a PNG or an odd shape?', a: 'box-shadow always follows the box, not the picture inside it. Use the CSS filter drop-shadow() for transparent images and clipped shapes.' },
    ],
  },
  'text-shadow-generator': {
    about:
      'From a barely visible lift that helps white text on a photo, to full neon. Each effect is a stack of shadows, and you can open every layer to change its offset, blur, color and opacity. Presets include Neon, Retro 3D, Outline, Long shadow, Emboss, Glitch and Fire, and they set a fitting text and background color as well. Type your own word in the preview, because a short heavy headline takes much more shadow than a thin one.',
    faq: [
      { q: 'How do I outline text with text-shadow?', a: 'Use four hard shadows with no blur, one toward each corner. The Outline preset does this at 2px. For thick outlines the corners start to show gaps, and -webkit-text-stroke is the better choice.' },
      { q: 'Does text-shadow have spread or inset?', a: 'No, those belong to box-shadow only. To make a text shadow look larger, add another layer with more blur.' },
      { q: 'How do I make text readable over a photo?', a: 'Try white text with a dark shadow of 0 2px 8px at 40% to 60% opacity. If the photo is busy, a half-transparent dark layer behind the text works better than a stronger shadow.' },
    ],
  },
  'border-radius': {
    about:
      'Two modes. "Corners" gives one slider per corner in px or %, with a link option to keep them equal. "Blob (8 values)" opens the less known half of border-radius, where every corner has a separate horizontal and vertical radius. Drag the eight handles on the edges, or start from Leaf, Egg, Drop or Pebble, to get organic shapes from a plain div. The result is one CSS line or a Tailwind class.',
    faq: [
      { q: 'How do I make a circle or a pill?', a: 'A circle is a square box with border-radius: 50%. A pill is any box with a radius larger than half its height, for example 999px. Using 50% on a wide box gives an oval instead.' },
      { q: 'What does the slash in border-radius mean?', a: 'Values before the slash are the horizontal radii of the four corners, values after it the vertical ones. That is how one corner can be long and flat while another is steep.' },
      { q: 'Why do my rounded corners not cut off the image inside?', a: 'The radius applies to the box only. Add overflow: hidden to the box, or put the same radius on the image.' },
    ],
  },
  'glassmorphism-generator': {
    about:
      'Frosted glass on the web is a half-transparent fill plus backdrop-filter, which blurs whatever lies behind the card. Set the blur, fill opacity, tint, saturation, border and corner radius, and test them on five different backgrounds. That test matters, because over a plain color the effect cannot be seen at all. The CSS includes the -webkit- line that older Safari versions need, and a Tailwind version is ready too.',
    faq: [
      { q: 'Why does my glass effect not show?', a: 'Usually there is nothing behind the card to blur, or its fill is solid. Put it over a photo, gradient or colored shapes, and keep the fill opacity well below 100%.' },
      { q: 'Is text on glass easy to read?', a: 'Only if you check it. The background changes as the page scrolls, so test the text over the lightest and darkest parts. More blur and a stronger tint help.' },
      { q: 'Can backdrop blur make scrolling slow?', a: 'It can on phones when large areas or many cards use it, because the blur is redrawn as the page moves. Keep it to a few small elements such as a header or a dialog.' },
    ],
  },
  'neumorphism-generator': {
    about:
      'Soft UI elements look as if they were pushed out of the page itself. The trick is a pair of shadows, one lighter and one darker than the background, on opposite sides. Choose the color, the corner the light comes from, and Flat, Concave, Convex or Pressed. The element and the page must share the same color or the effect breaks, so the copied CSS includes a body rule as a reminder. Mid-light greys and pastels work best.',
    faq: [
      { q: 'Why does neumorphism look wrong on pure white?', a: 'White cannot get lighter, so the bright shadow disappears and only the dark one remains. Use a slightly grey or tinted background such as #e0e5ec.' },
      { q: 'How do I make a pressed button?', a: 'Use the Flat version for the normal state and the Pressed one, with its inset shadows, for :active. Copy both and keep color and radius the same.' },
      { q: 'Is soft UI a problem for accessibility?', a: 'It can be, since low-contrast edges are hard to see. Add a clear label or icon, and a visible focus outline, so a button does not depend on its shadow alone.' },
    ],
  },
  'neo-brutalism-generator': {
    about:
      'Thick black borders, flat loud colors and a hard shadow with no blur. That is the whole style, and this page lets you tune it on a button and a card at the same time. Set border width, shadow offset, radius and font weight, and choose the hover: Press moves the element onto its shadow, Lift raises it. The code includes the hover state and a dashed focus outline for keyboard users. Five color presets are there if you do not know where to begin.',
    faq: [
      { q: 'What makes a design neo-brutalist?', a: 'Visible structure: solid dark outlines, unblurred offset shadows, saturated flat fills and bold type, with little or no gradient or transparency.' },
      { q: 'How do I keep it from looking messy?', a: 'Use one border width and one shadow offset everywhere, for example 3px and 6px, and limit yourself to two or three fill colors. The repetition is what makes it look intended.' },
    ],
  },
  'css-button-generator': {
    about:
      'Shape a button and get the full set of states, not just the normal look. Pick solid, gradient or outline, then set padding, radius, font, border, shadow and a hover effect such as lift, grow or glow. Move the mouse over the preview and press it to feel the result. The CSS covers normal, hover, active and keyboard focus, and the HTML is a real button element with your label.',
    faq: [
      { q: 'Should I use a button or a link?', a: 'Use a button for an action on the page, such as sending a form. Use a link (an a tag) when it opens another page. The generated class works on both.' },
      { q: 'How big should a button be on a touch screen?', a: 'Aim for about 44px of height or more so that a thumb hits it easily. With 16px text, 12px of vertical padding gets you close to that.' },
      { q: 'Why is there a focus-visible rule?', a: 'It draws an outline when someone reaches the button with the keyboard. Without it, people who do not use a mouse cannot see where they are.' },
    ],
  },
  'css-blob-generator': {
    about:
      'Rounded, slightly irregular shapes to put behind a photo or a heading. Move the "Shape" slider or press Randomize until you like one. In CSS mode the blob is a normal element with an eight-value border-radius, and "Morph animation" makes it slowly change form. SVG mode draws a true path with 3 to 14 points, which allows wavier outlines and can be downloaded as a file. Both take one color or a two-color gradient.',
    faq: [
      { q: 'Should I choose CSS or SVG?', a: 'CSS is shorter and can be animated, but the shape always stays fairly round. Choose SVG for stronger bumps, for use in design software or when you need a file.' },
      { q: 'How do I put a photo inside a blob?', a: 'Copy the border-radius line onto the image and give it equal width and height with object-fit: cover.' },
      { q: 'Can I get the same shape again later?', a: 'Yes. Each shape has a number on the slider. The same number, randomness and points always give the same blob.' },
    ],
  },
  'css-triangle-generator': {
    title: 'CSS Triangle & Arrow Generator',
    about:
      'CSS has no triangle property, so people use one of two workarounds and this page writes either. The border trick gives an element no size and colors just one thick border, which works everywhere and is still the usual way to make tooltip arrows. clip-path cuts a real box into a triangle, so gradients and photos work inside it. Choose one of eight directions, the width, the height and the color. Presets include a tooltip arrow, a play icon and a corner ribbon.',
    faq: [
      { q: 'How do I attach the arrow to a tooltip?', a: 'Put the rules on a ::after pseudo-element with content: "" and position: absolute, then place it at the edge of the box, for example top: 100% and left: 50%. The tooltip itself needs position: relative.' },
      { q: 'How do I make an equilateral triangle?', a: 'The height must be 0.866 times the width. The preset uses 120 by 104 px.' },
      { q: 'Can the triangle have a border or a shadow?', a: 'Not directly. For a border, stack a slightly larger triangle in another color behind it. For a shadow, use filter: drop-shadow() on the triangle made with borders, or on a parent when you use clip-path.' },
    ],
  },
  'css-loader-generator': {
    title: 'CSS Spinner & Loading Animation Maker',
    about:
      'Eleven loading animations made from a few lines of CSS, with no GIF and no script: rings, bouncing and typing dots, equalizer bars, pulse, ripple, orbit, a flipping square and a progress bar. Click one, then set color, track color, size, thickness and duration. The HTML carries role="status" and a "Loading" label, so screen readers announce it. For visitors who prefer less motion the animation runs three times slower.',
    faq: [
      { q: 'How do I center the spinner on the page?', a: 'Put it in a wrapper with display: grid, place-items: center and min-height: 100vh. Inside a card, give the wrapper the height of the card.' },
      { q: 'When should I show a loader?', a: 'When something takes longer than about a second. For shorter waits it only flashes and makes the page feel slower. If you know how far along the work is, a real progress bar tells people more.' },
      { q: 'Does the progress bar show real progress?', a: 'No. It slides endlessly to say "still working". To show a percentage, set the width of the inner bar from your own code.' },
    ],
  },
  'cubic-bezier-generator': {
    title: 'CSS Easing & Cubic Bezier Generator',
    about:
      'Easing decides how a movement speeds up and slows down, and it is often what separates a stiff animation from a natural one. Drag the pink and blue handles or type the four numbers, and watch your curve run beside a plain linear one. Pull a handle above or below the square for a small overshoot, like a drawer that goes slightly too far and settles. Fourteen presets are included, and you can paste an existing cubic-bezier() to edit it.',
    faq: [
      { q: 'What do the four numbers mean?', a: 'They are the positions of two handles: x1, y1, x2, y2. x is time and must stay between 0 and 1. y is progress and may go outside that range, which creates a bounce or overshoot.' },
      { q: 'Which easing should I use for menus and dialogs?', a: 'Something that starts fast and ends slowly, such as ease-out or easeOutQuart, for things that appear. For things that leave the screen, use the opposite with a shorter duration.' },
      { q: 'How long should a transition last?', a: 'Small changes such as hover feel right at 100 to 200 ms, panels and dialogs at 200 to 350 ms. Set the Duration slider to your value, since the same curve feels different at another speed.' },
    ],
  },
  'flexbox-playground': {
    title: 'CSS Flexbox Generator & Playground',
    about:
      'Change justify-content, align-items, flex-wrap or gap and see at once what each one does to up to 12 numbered boxes. Click a box to set its own flex-grow, shrink, basis, align-self and order. The boxes differ a little in size on purpose, so that alignment is visible. When the layout is right, copy the CSS and HTML. Values left at their defaults are not written, which keeps the code short and shows you which lines matter.',
    faq: [
      { q: 'How do I center something with flexbox?', a: 'On the parent set display: flex, justify-content: center and align-items: center, and give it a height. Without a height there is no free space to center in vertically.' },
      { q: 'What is the difference between justify-content and align-items?', a: 'justify-content works along the direction the items flow, align-items works across it. If you change flex-direction to column, they swap: justify-content then moves things up and down.' },
      { q: 'Why do my items not wrap to a new line?', a: 'The default is nowrap, so items shrink instead. Set flex-wrap to wrap and give the items a flex-basis or width.' },
    ],
  },
  'css-grid-generator': {
    about:
      'Plan a page layout by drawing it. Set up to 12 columns and rows, then drag across the cells to make an area and give it a name such as header or sidebar. Track sizes accept anything CSS does: 1fr, 200px, auto, minmax(100px, 1fr). An invalid size turns red. You get grid-template-areas written as readable rows of text, plus matching HTML. A new area that overlaps an old one replaces it.',
    steps: [
      'Set the number of columns and rows and the gaps.',
      'Edit the track sizes, for example 240px for a sidebar and 1fr for the content.',
      'Drag across cells in the preview to create an area, then rename it.',
      'Copy the CSS and the HTML.',
    ],
    faq: [
      { q: 'When should I use grid and when flexbox?', a: 'Grid for layouts with rows and columns at once, such as a whole page or a gallery. Flexbox for a single line of things, such as a toolbar or a row of buttons. They work well inside each other.' },
      { q: 'How do I make the grid work on small screens?', a: 'The code has one layout. Add a media query for narrow screens with grid-template-columns: 1fr and a second grid-template-areas that puts each name on its own row. The HTML does not change.' },
      { q: 'What does the dot in grid-template-areas mean?', a: 'An empty cell. Any cell you did not include in a named area is written as a dot.' },
    ],
  },
  // ---------------------------------------------------------------- type & spacing
  'type-scale': {
    title: 'Typography Scale & Font Size Generator',
    about:
      'Instead of guessing heading sizes, multiply. Start with a base size, pick a ratio, and each step is the one before times that ratio. A 16px base with the major third (1.25) gives 20, 25, 31.25 and 39.06. Preview each step with your own sentence, choose how many go up and down, and export to CSS variables, Tailwind, SCSS or JSON. "Fluid sizes with clamp()" makes the text shrink on small screens as well.',
    faq: [
      { q: 'Which ratio should I choose?', a: '1.125 or 1.2 for apps and dashboards with lots of text, 1.25 to 1.333 for blogs and shops, 1.5 or more for posters and landing pages. On a phone a large ratio makes headings wrap quickly.' },
      { q: 'Should font sizes be in px or rem?', a: 'rem respects the text size people set in their browser, px ignores it. rem is the better default for text.' },
      { q: 'Do I have to use every step?', a: 'No. Most sites need five or six sizes. Take the steps you use and leave out the rest, but do not add sizes in between.' },
    ],
  },
  'font-pairing': {
    title: 'Font Combinations: Google Fonts Pairing',
    about:
      'Twenty-six heading and body combinations, sorted by mood: modern, classic, elegant, editorial, bold, friendly, tech and web-safe. Type your real headline and paragraph, since a pair that suits "Design" may not suit your shop name. Previews use similar fonts already on your device until you tick the box that loads the real ones from Google Fonts. You then get the link tag, the @import line and the CSS with fallback fonts.',
    steps: [
      'Type your own heading and body text and filter by style.',
      'Tick "Load the real fonts from Google Fonts" for an exact preview.',
      'Click a card to select the pair and adjust the two sizes.',
      'Copy the HTML link and the CSS.',
    ],
    faq: [
      { q: 'Do these fonts support Hindi?', a: 'Most are Latin designs. Poppins includes Devanagari. For a Hindi site, check the Devanagari support of both fonts before you decide, or the browser will put a system font in their place.' },
      { q: 'What makes two fonts go together?', a: 'Clear contrast with a similar feel. A decorative serif heading over a quiet sans body works because each has its own job. Two fonts that are almost alike look like a mistake.' },
      { q: 'Does this page contact Google?', a: 'Only if you tick the option to load the real fonts. Font files are then fetched from Google, and the text you typed is not sent.' },
    ],
  },
  'font-inspector': {
    title: 'Font Viewer: Open TTF, OTF, WOFF2 Files',
    about:
      'Look at a font file before you install it. Drop a TTF, OTF, WOFF or WOFF2 and type your own words to see it from 12 to 72 px. The Glyphs tab lists every character, so you can check for ₹, accents or Devanagari, and a click copies one. Details shows the names, weight, line metrics and embedding permission. Variable fonts get a slider for each axis, and OpenType features such as small caps or alternate letters can be switched on and off.',
    steps: [
      'Drop a font file or click to choose one.',
      'Type your text and set size, line height and letter spacing.',
      'Open Glyphs to see which characters the font contains.',
      'Open Details for names, metrics and embedding rights.',
    ],
    faq: [
      { q: 'How can I tell if a font supports Hindi or the rupee sign?', a: 'Open the Glyphs tab and look for a Devanagari block, or for ₹ under currency symbols. In the preview, a missing character is drawn with another font, so the glyph list is the safer check.' },
      { q: 'Why do WOFF2 files show fewer details?', a: 'WOFF2 is compressed in a way this page cannot read directly. The preview works, and characters are found by test drawing, but names and metrics are missing. Open the TTF or OTF version for the full report.' },
      { q: 'Am I allowed to use the font on my website?', a: 'The embedding flag in the file is only a hint. The license that came with the font decides, so read that.' },
    ],
  },
  'clamp-generator': {
    title: 'CSS clamp() Generator for Fluid Type',
    about:
      'Write one line of CSS that grows with the screen, in place of several media queries. Enter the smallest size, the largest size and the two screen widths between which it should scale. With 18px at 375px wide and 40px at 1440px, the size slides smoothly from one to the other and stays fixed outside that range. It works for padding, gap, margins, widths and radius too. Move the slider to see the value at any width, or read the table of common screens.',
    faq: [
      { q: 'What are the three values in clamp()?', a: 'The minimum, the preferred value and the maximum. The preferred part mixes rem and vw so that it changes with the screen, and the browser never goes below the first or above the last.' },
      { q: 'Is clamp() bad for zooming text?', a: 'It can be if the middle value is only vw, because zoom hardly affects it. The rem part and output in rem help. Zoom your page to 200% to check that the text really gets bigger.' },
      { q: 'Can the size get smaller on wide screens?', a: 'Yes. Enter a "minimum" larger than the "maximum" and the slope is reversed. That is sometimes useful for spacing.' },
    ],
  },
  'responsive-font-calculator': {
    about:
      'Decide on three sizes for one element, on phone, tablet and desktop, and get CSS in two forms: classic media queries, or a single fluid clamp() rule. Each size comes with a suggested line height, because large headings need tighter lines than body text. The page also estimates characters per line and says whether that is short, comfortable or too long. Enter p instead of h1 as the selector and your column width to check your paragraphs.',
    faq: [
      { q: 'What font size is right for body text on small screens?', a: '16px is a safe minimum. Anything smaller is tiring to read, and iPhones zoom into form fields whose text is below 16px.' },
      { q: 'How many characters per line are comfortable?', a: 'About 45 to 75 for running text. The estimate assumes a letter is half as wide as the font size, so narrow or wide fonts will differ a little.' },
      { q: 'Media queries or clamp()?', a: 'Media queries let you set each size exactly, including tablet. The clamp() version uses only your mobile and desktop sizes and fills in everything between them.' },
    ],
  },
  'spacing-calculator': {
    title: '8pt Grid Spacing Scale Generator',
    about:
      'A layout looks calmer when margins and padding come from one short list of sizes. Choose a base unit of 4, 5, 6, 8 or 10 px and a way of growing: even steps, T-shirt sizes, Tailwind-style, doubling or Fibonacci. With an 8px base, T-shirt sizes give 2, 4, 8, 12, 16, 24, 32 and up. Bars show how the steps compare. Set the token prefix, then export px or rem values as CSS variables, Tailwind, SCSS or JSON.',
    faq: [
      { q: 'Should I use a 4pt or an 8pt grid?', a: '8pt for page layout and larger components, 4pt when you need fine control inside buttons, forms and dense tables. Many teams use 8 and allow 4 as a half step.' },
      { q: 'Why multiples of 8?', a: '8 can be halved to 4 and 2 without fractions, and it stays on whole pixels at common screen scales such as 1.5x and 2x. It also leaves fewer choices to argue about.' },
      { q: 'How many spacing steps do I need?', a: 'Eight to ten are enough for most products. If two neighbouring steps are hard to tell apart in use, remove one.' },
    ],
  },
  // ---------------------------------------------------------------- unit calculators
  'px-to-rem': {
    about:
      'One rem equals the root font size, which is 16px unless the site or the visitor changes it. So 24px is 1.5rem. Type in either box and the other follows, or change the root size if your CSS uses something like 62.5%. The most useful part is at the bottom: paste a whole stylesheet and every px value is rewritten to rem, or back again. Values of 1px can be left alone so that thin borders stay thin.',
    steps: [
      'Check the root font size. Leave 16 if you are not sure.',
      'Type a value in px or rem and read the other box, or click a value in the quick table to copy it.',
      'For whole files, paste your CSS at the bottom, choose the direction and copy the converted code.',
    ],
    faq: [
      { q: 'How many px is 1rem?', a: '16px by default. If html has font-size: 62.5%, it is 10px, so enter 10 as the root font size.' },
      { q: 'What is the difference between rem and em?', a: 'rem always refers to the root element. em refers to the font size of the element itself or its parent, so nested em values multiply. At the root the two are equal.' },
      { q: 'Should media queries be converted too?', a: 'Be careful there. In a media query, rem uses the browser default and ignores the font size you set on html. If your root is not 16, convert those by hand with 16.' },
    ],
  },
  'viewport-calculator': {
    title: 'PX to VW Converter (VH, VMIN, VMAX)',
    about:
      'Designers hand over pixels, and sometimes you need them as a share of the screen. 1vw is 1% of the window width and 1vh is 1% of its height. Choose a screen, for example 1440 × 900, and 48px turns into 3.3333vw or 5.3333vh. Turn it around to see how large 5vw is on ten common phones, tablets and laptops. That second table is a quick test of whether text set in vw becomes unreadable on a phone.',
    faq: [
      { q: 'Which screen size should I enter?', a: 'The width of the design you were given, not your own monitor. If the mockup is 1920 wide, use 1920, or the proportions will be off.' },
      { q: 'What are vmin and vmax?', a: 'vmin follows the shorter side of the window and vmax the longer one. vmin is handy for something that must fit both in portrait and in landscape.' },
      { q: 'Why is 100vh sometimes taller than the screen?', a: 'On many phones 100vh counts the space behind the address bar as well. Use 100dvh or 100svh for full-screen sections.' },
    ],
  },
  'grid-calculator': {
    title: '12 Column Grid Calculator: Width & Gutter',
    about:
      'Enter the container width, number of columns, gutter and outer margin to get the exact column width. A 1200px container with 12 columns and 24px gutters has 78px columns, and a card across four of them is 384px wide. The table lists every span from one column to all, with percentages. If you work on a 4, 8, 10 or 12px grid, the page tells you whether the columns land on it and suggests a nearby container width that does, such as 1224px here.',
    faq: [
      { q: 'How is the column width calculated?', a: 'Take the container, subtract both margins and all gutters, and divide by the number of columns. There is one gutter fewer than there are columns: (1200 − 11 × 24) ÷ 12 = 78.' },
      { q: 'Why 12 columns?', a: '12 divides evenly by 2, 3, 4 and 6, so halves, thirds and quarters all fit the same grid. For phones, 4 columns are usually enough.' },
    ],
  },
  'golden-ratio': {
    about:
      'Two lengths are in the golden ratio when the longer one is about 1.618 times the shorter. Enter a number and say whether it is the total, the longer part or the shorter part. A total of 960 splits into 593.3 and 366.7, which could become a content column and a sidebar. Enter a font size and you also get a line height, a line width and a type scale built on the same number. Treat the results as a starting point and round them.',
    faq: [
      { q: 'How do I calculate the golden ratio by hand?', a: 'Divide the total by 1.618 to get the longer part, then subtract that from the total to get the shorter one. To go up from the shorter part, multiply by 1.618.' },
      { q: 'Does the golden ratio really make designs better?', a: 'It gives pleasant, clearly unequal proportions, but there is nothing magic about it. Thirds or a 3:2 split often look just as good. What helps is using one proportion consistently.' },
    ],
  },
  'aspect-ratio': {
    about:
      'Resize without stretching. Enter the original width and height, then a new width or height, and the other side is worked out: 1920 × 1080 at a width of 1280 becomes 1280 × 720. You also see the ratio in its simplest form, 16:9, or the closest well-known one if yours is unusual. Or start from a preset such as 4:5, 9:16 or 21:9 and read off matching sizes from 320 to 3840 px. The CSS aspect-ratio line is there to copy.',
    faq: [
      { q: 'How do I find the ratio of an image?', a: 'Divide width and height by their largest common factor. For 1920 and 1080 that is 120, which gives 16:9. This page does it for you and also shows the decimal value.' },
      { q: 'Which size should I use for Reels, Shorts or Stories?', a: 'The ratio is 9:16. At a width of 1080 the height is 1920.' },
      { q: 'What if my image has a different ratio from the space it must fill?', a: 'You have to crop it or leave bars at the sides. Changing only one side stretches the picture.' },
    ],
  },
  'dpi-calculator': {
    title: 'Pixels to Print Size Calculator (DPI)',
    about:
      'Will this photo look sharp on paper? Four questions are answered here: how large an image prints, how many pixels a print needs, what DPI you get at a given size, and how dense a screen is. A 3000 × 2000 px photo at 300 DPI prints 10 × 6.67 inches. A full A4 page at 300 DPI needs 2481 × 3508 px. Paper sizes from A6 to A2, Letter, common photo prints and posters are in the list, or enter your own in inches, cm or mm.',
    steps: [
      'Choose what you want to find under "I want to".',
      'Enter the image size in pixels, or pick a paper size.',
      'Set the DPI. 300 is usual for prints held in the hand.',
      'Read the result and the table for other resolutions.',
    ],
    faq: [
      { q: 'Is 300 DPI always necessary?', a: 'No. It is right for photos, cards and flyers seen up close. Posters viewed from a metre or more look fine at 150 DPI, and large banners go lower still.' },
      { q: 'Can I raise the DPI of my image?', a: 'Changing only the DPI number does not add detail. It just makes the print smaller. For a sharper print at the same size you need more pixels, so go back to the original photo.' },
      { q: 'What is the difference between DPI and PPI?', a: 'DPI describes printed dots per inch, PPI pixels per inch on a screen or in a file. People often use DPI for both, and the arithmetic is the same.' },
    ],
  },
  // ---------------------------------------------------------------- SVG
  'svg-tools': {
    title: 'SVG Viewer: Open & Preview SVG Files',
    about:
      'Phones and many computers have no good way to open an SVG. Drop the file here or paste its code to see it, zoom from 10% to 800% and check it on transparent, white, black or grid backgrounds. Scripts and other risky parts are removed first and listed, which matters with files from strangers. Then save a PNG up to 16 times the original size, or copy the cleaned code, a data URI, a CSS background or an img tag.',
    faq: [
      { q: 'Why is my SVG cut off or the wrong size?', a: 'Look at viewBox in the details. If it says "none", the drawing has no coordinate frame and cannot scale. Opening and re-exporting it in a drawing program normally adds one.' },
      { q: 'How do I turn an SVG into a large PNG?', a: 'Set the scale under "Export PNG". An icon of 24 × 24 at scale 16 becomes 384 × 384 px, and the edges stay sharp because it is drawn fresh at that size. For an exact pixel size use the SVG to PNG tool.' },
      { q: 'Can an SVG file be dangerous?', a: 'It can contain scripts, so do not open unknown ones directly in a browser tab. This viewer cleans the file and shows it as a picture, so its code cannot run.' },
    ],
  },
  'svg-optimizer': {
    title: 'SVG Compressor & Minifier (SVGO)',
    faq: [
      { q: 'Why did my icon stop working after optimizing?', a: 'Usually because IDs were shortened while your CSS or JavaScript still uses the old ones. Untick "Clean up and shorten IDs" and optimize the original again.' },
      { q: 'What number precision should I use?', a: 'The default of 3 decimals is safe for most artwork. Icons on a small grid often look the same with 1 or 2. At 0, curves can visibly shift, so compare the before and after pictures.' },
      { q: 'Can I optimize many SVG files at once?', a: 'Yes. Drop them together. The same options apply to all, each file shows its saving, and "Download all (ZIP)" gives you the set.' },
    ],
    steps: [
      'Drop one or more SVG files, or paste the code.',
      'Adjust the number precision, and untick Clean up and shorten IDs if your CSS or JavaScript uses those IDs.',
      'Compare the before and after pictures and the saving.',
      'Download the SVG or a ZIP, or copy the code.',
    ],
  },
  'svg-inspector': {
    title: 'SVG Analyzer: Colors, Size & Elements',
    about:
      'A quick report on what is inside an SVG before you put it on a site or send it to print. It lists width, height and viewBox, counts every element, shows each color with how often it is used, and names the fonts the text needs. Embedded photos, external links and leftover data from drawing programs are pointed out, and so are scripts or event handlers. Click a color to copy its HEX. The file itself is not changed.',
    faq: [
      { q: 'How do I find the colors used in a logo SVG?', a: 'Open the file and look at "Colors used". Each one is shown as a HEX code with a count. If the list is empty, the logo uses currentColor or default black.' },
      { q: 'Why does it warn me about fonts?', a: 'An SVG with real text only names the font, it does not contain it. On a device without that font the text looks different. Convert the text to paths before you share the logo.' },
      { q: 'What should I do about security warnings?', a: 'Do not paste that SVG straight into your page. Either remove the scripts with an optimizer or show the file through an img tag, where scripts do not run.' },
    ],
  },
  // ---------------------------------------------------------------- misc
  'code-to-image': {
    title: 'Code Screenshot Maker: Code to Image',
    faq: [
      { q: 'Which languages are highlighted?', a: 'Over 30, including JavaScript, TypeScript, Python, Java, C, C++, C#, Go, Rust, PHP, SQL, Bash, HTML, CSS and JSON. Auto-detect can guess wrong on very short snippets, so choose the language yourself if the colors look odd.' },
      { q: 'How do I keep long lines readable?', a: 'Turn on "Wrap lines longer than 80 characters", or shorten them yourself. The picture gets as wide as the longest line, and a very wide one becomes tiny on a phone.' },
      { q: 'Which size should I export for social media?', a: '2x is sharp on phones and laptops. Use 3x for slides or print. Around 10 to 15 lines with a larger font size are easier to read in a feed than a whole file.' },
    ],
    steps: [
      'Paste your code or open a file.',
      'Choose language, theme, window style and background. Add a file name as the title if you like.',
      'Set font size and padding while you watch the preview.',
      'Pick 1x, 2x or 3x, then press Download PNG or Copy image.',
    ],
  },
  'emoji-picker': {
    title: 'Emoji Copy and Paste with Search',
    about:
      'Type "party", "heart" or "tired" and the matching emoji appear. Click one and it is copied, ready to paste into a caption, an email subject or a document. This is useful on a computer, where emoji are harder to reach than on a phone. Choose a skin tone once and it is remembered. Tick "Add to text box" to line up several emoji and copy them together. The last 32 you used wait under the clock icon.',
    steps: [
      'Search by word or open a category.',
      'Pick a skin tone if you want one.',
      'Click an emoji to copy it, or collect several in the text box first.',
    ],
    faq: [
      { q: 'Why do some emoji show as an empty box?', a: 'Your device is older than that emoji. It copies correctly and appears properly for people whose phone or computer has newer emoji.' },
      { q: 'Why does an emoji look different after I paste it?', a: 'Every system draws its own version. The character is the same, but Apple, Google and Microsoft each use their own pictures.' },
      { q: 'What is the U+ code shown below?', a: 'The Unicode number of the emoji. Developers use it in HTML, for example U+1F600 as &#x1F600;. Some emoji are made of several codes joined together.' },
    ],
  },
  // ---------------------------------------------------------------- titles only
  'color-tools': { title: 'Color Picker: HEX to RGB, HSL & CMYK' },
  'contrast-checker': { title: 'WCAG Color Contrast Checker (AA, AAA)' },
  'palette-generator': { title: 'Color Scheme & Palette Generator' },
} satisfies SeoFile;
