import type { SeoFile } from './types';

export default {
  // ------------------------------------------------------------- titles only
  'photo-editor': { title: 'Photo Editor Online' },
  'image-compress': { title: 'Compress Image Online (JPG, PNG, WebP)' },
  'image-resize': { title: 'Resize Image Online (Pixels or Percent)' },
  'remove-metadata': { title: 'Remove EXIF Data and GPS from Photos' },
  'image-filters': { title: 'Photo Filters Online' },
  'image-effects': { title: 'Photo Effects Online' },
  'screenshot-studio': { title: 'Screenshot Beautifier with Background' },
  'before-after-image': { title: 'Before and After Photo Maker' },
  'image-tilt-shift': { title: 'Tilt-Shift Photo Effect (Miniature Look)' },
  'image-glitch': { title: 'Glitch Photo Effect' },
  'image-frame-stamp': { title: 'Postage Stamp Photo Frame' },
  'heart-shape-crop': { title: 'Crop Photo into a Heart Shape' },
  'star-shape-crop': { title: 'Crop Photo into a Star Shape' },
  'hexagon-shape-crop': { title: 'Crop Image into a Hexagon' },
  'custom-shape-crop': { title: 'Crop Image into Any Shape' },
  'image-perspective-correct': { title: 'Fix Perspective in a Photo' },
  'document-scanner': { title: 'Document Scanner: Photo to Scanned PDF' },
  'whiteboard-cleaner': { title: 'Clean Up a Whiteboard Photo' },
  'white-balance-fixer': { title: 'Fix Yellow Photos (White Balance)' },
  'color-replace-image': { title: 'Change One Color in an Image' },
  'transparent-background-checker': { title: 'Check if a PNG Is Transparent' },
  'image-to-pixel-grid': { title: 'Photo to Cross-Stitch or Bead Pattern' },
  'image-color-picker': { title: 'Pick a Color from an Image (HEX, RGB)' },
  'image-noise-remover': { title: 'Remove Noise from a Photo' },
  'image-red-eye-remover': { title: 'Remove Red Eye from a Photo' },
  'exif-date-stamper': { title: 'Add Date Stamp to Photo' },

  // ------------------------------------------------------------- effects
  'grayscale-image': {
    title: 'Photo to Black and White Converter',
    about:
      'Colour carries a lot of a photo, so how you drop it matters. The Luminance method weighs red, green and blue the way the eye does and suits most portraits. The Red channel makes blue skies go dark and lightens skin; Blue does the opposite and can look harsh. Lower Intensity to keep a trace of colour. Load a whole set of photos and they all get the same treatment, then come back as one ZIP.',
    faq: [
      { q: 'Is grayscale the same as pure black and white?', a: 'No. Grayscale keeps every shade of gray between black and white. If you need only two tones, for a stamp or a stencil, use the threshold tool instead.' },
      { q: 'Which method should I pick for a document?', a: 'Start with Luminance. If the paper has a coloured stain or coloured ink, try the single channels: the one closest to the stain colour makes the stain fade.' },
      { q: 'Does the file get smaller?', a: 'Usually a little, because there is no colour detail left to store. If size is your goal, a lower Quality setting does far more.' },
    ],
  },
  'sepia-filter': {
    about:
      'Sepia replaces the colours of a photo with browns, like an old print in a family album. Intensity at 100% removes the original colours fully; around 50% you get a faded colour photo with a warm cast. Tone warmth sets the brown itself: 0 is nearly neutral gray, 50 is the classic tone and 100 is deep brown. The effect does not add scratches or fading, so combine it with film grain or a vignette if you want a worn look.',
    faq: [
      { q: 'How do I make a new photo look like an old one?', a: 'Use sepia at full intensity, download the photo, then add film grain and a soft vignette in their own tools. Photos with plain backgrounds and few modern objects look the most convincing.' },
      { q: 'Can I turn a sepia photo back to colour?', a: 'No. At 100% the original colours are gone from the saved file. Keep your original photo, which this tool never changes.' },
    ],
  },
  'invert-image': {
    about:
      'Every colour becomes its opposite: black turns white, blue turns orange, green turns magenta. That makes a photographic negative, and it also turns a scan of a film negative into a first positive. For a dark version of a white chart or screenshot, choose Brightness only: light and dark swap but red stays red. You can also flip just the red, green or blue channel for an odd colour shift.',
    faq: [
      { q: 'Can I turn a scanned film negative into a photo?', a: 'Black and white negatives come out well. Colour negatives have an orange base, so after inverting they look blue or cyan and need a colour correction afterwards.' },
      { q: 'How do I invert a chart without changing its line colours?', a: 'Set Invert to Brightness only. The background goes dark while each line keeps its own hue, so the legend still makes sense.' },
    ],
  },
  'duotone-generator': {
    about:
      'A duotone keeps the light and dark of a photo but paints it with two colours only: one for shadows, one for highlights, and a blend for everything between. Pick one of ten pairs, such as Navy & Pink or Cyanotype, or choose Custom colours and enter your brand colours. Use a clearly dark shadow colour and a clearly light highlight colour. If both are of similar brightness, faces turn to mush. Raise Contrast when the photo itself is flat.',
    faq: [
      { q: 'Which photos work best as a duotone?', a: 'Photos with strong light and shadow and a simple background, such as a portrait against a plain wall. Busy, evenly lit scenes lose their shape once the colours are gone.' },
      { q: 'How do I keep text readable on a duotone image?', a: 'Put white text over areas where the shadow colour dominates, or dark text over the highlight colour. Lowering Contrast makes the photo calmer behind text.' },
    ],
  },
  'posterize-image': {
    about:
      'Posterizing cuts the number of steps in each colour channel, so smooth shading breaks into flat patches like a screen print. With Levels at 4 there are 4 steps each of red, green and blue, which allows up to 64 colours. At 2 only 8 remain. Dithering scatters dots to fake the missing shades, useful for a retro computer look. Tick Grayscale first if you want to print the result with a few shades of one ink.',
    faq: [
      { q: 'How many levels should I use?', a: 'Try 3 to 5 for a poster look. Above about 8 the change is hard to see in a photo except in skies and other smooth areas.' },
      { q: 'Why do skies show ugly bands?', a: 'A smooth gradient has too few steps left, so you see where one flat colour ends and the next begins. Turn on Floyd–Steinberg dithering to break up the bands.' },
    ],
  },
  'threshold-image': {
    title: 'Image to Pure Black and White (Threshold)',
    about:
      'Each pixel is compared with one brightness value: lighter ones become white, darker ones black, and nothing in between is left. That is what you want for stamps, stencils, laser engraving, line art and clean text scans. Drag Threshold until thin lines are complete but paper marks are gone, or tick Automatic level to let the tool find the split. The two output colours can be anything, for example dark blue on cream.',
    faq: [
      { q: 'My scan has a gray shadow that turns black. What can I do?', a: 'One value is used for the whole picture, so a strong shadow can fall on the dark side. Lower the Threshold as far as the text allows, or photograph the page again in even light.' },
      { q: 'What does dithering do here?', a: 'It uses patterns of black dots to suggest gray, like a newspaper photo. Use it for photos and leave it on None for text and line drawings.' },
    ],
  },
  'emboss-image': {
    about:
      'Embossing looks at how brightness changes across the picture and shows those changes as raised or sunken edges lit from one side. Flat areas turn mid gray, outlines stand up. It suits logos, coins, leaves, fabric and lettering. Light angle decides whether shapes seem raised or pressed in: turn it by 180° and the relief flips. Pick the Colour style to keep the photo and only add the lit edges on top.',
    faq: [
      { q: 'Why is most of my result plain gray?', a: 'Areas without edges have nothing to raise. Increase Strength or Depth, or use a picture with more texture and contrast.' },
      { q: 'Is this a real 3D or height file?', a: 'No, it is a normal flat picture that only looks raised. It cannot be used as a mould or a 3D model.' },
    ],
  },
  'edge-detection': {
    about:
      'This tool uses the Sobel operator, which measures how fast brightness changes at each pixel, and draws a line where the change is strong. Use it to study shapes for a drawing, to make outline art, or to show students how computer vision starts. If the background fills with specks, raise Noise threshold or Pre-smoothing. Tick Thin lines for single-pixel outlines. The Outline over photo style draws the lines on top of your picture in a colour you choose.',
    faq: [
      { q: 'How do I get black outlines on white paper for tracing?', a: 'Choose the style Black lines on white, tick Thin lines, then raise Noise threshold until only the shapes you need are left.' },
      { q: 'Is the thin line option full Canny edge detection?', a: 'No. It thins the Sobel edges the way Canny does, but skips the later step that links weak and strong edges. Expect small gaps in faint outlines.' },
    ],
  },
  'photo-to-sketch': {
    title: 'Photo to Pencil Sketch Converter',
    about:
      'The photo is turned into strokes by lightening flat areas to paper white and keeping only edges and shading. Pencil gives gray lines, Charcoal is darker and rougher, Colour tints the strokes with the original colours. For a face, start with Stroke width near 8 px and Darkness near 2, then adjust Outline emphasis until eyes and hair are clear. A larger photo needs a wider stroke, since the width is measured in pixels of the original.',
    faq: [
      { q: 'Which photo gives the best sketch?', a: 'A sharp portrait with side light and a plain background. Dark, blurry or heavily filtered photos give gray smudges in place of lines.' },
      { q: 'Can I print the sketch and colour it in?', a: 'Yes, but turn Paper texture off and lower Darkness so the page stays white. For clean closed outlines, the coloring page tool is a better fit.' },
      { q: 'Why does the preview differ slightly from the download?', a: 'Large photos are shown at a reduced size for speed. The download is worked out again at full size, so its fine lines are more detailed.' },
    ],
  },
  'halftone-generator': {
    about:
      'Printers make grays from dots of one ink: big dots look dark, small ones light. This tool redraws your photo that way. Single ink copies newsprint, CMYK lays four colour screens at different angles, and Colour dots paints each dot in the local colour. Dot spacing matters most. With Screen angle at 0, 10 px gives 120 dots across a 1200 px wide image; go larger for a comic or poster look. Round dots, squares, diamonds and lines are available.',
    faq: [
      { q: 'Can I use this for screen printing?', a: 'The Single ink mode gives one black screen that you can print on film. CMYK mode shows a mixed preview in one picture and does not export the four plates separately.' },
      { q: 'Why does the pattern shimmer when I zoom out?', a: 'Fine dots clash with the pixels of the screen. View the image at 100%, or use a larger Dot spacing if people will see it small.' },
    ],
  },
  'pixel-art-maker': {
    title: 'Image to Pixel Art Converter',
    about:
      'Your photo is averaged into blocks and, if you like, limited to a small set of colours. With Pixel size 8, a 1200 px wide photo becomes 150 blocks wide. Choose a palette such as Game Boy, PICO-8 or Commodore 64, or let the tool pick 2 to 64 colours from the photo. For sprites, set Output size to Tiny, which saves one real pixel per block, or Tiny × 4 for a crisp enlargement.',
    faq: [
      { q: 'How do I get art that looks drawn and not just blurry blocks?', a: 'Crop close to the subject, use a large Pixel size and only 8 to 16 colours, and leave dithering off. Then touch up single pixels by hand in the Tiny version.' },
      { q: 'Which format should I save?', a: 'PNG, which is the default here. JPG softens the hard block edges and adds stray colours around them.' },
    ],
  },
  'colorize-image': {
    title: 'Add a Color Tint to a Photo',
    about:
      'This puts one colour over a picture. Colorize drops the original colours and rebuilds the photo in shades of a single hue. Replace hue changes every colour to your hue but leaves grays gray, so white walls stay white. Soft tint only washes the photo with colour. Use it to match stock photos to a brand colour or to make a calm background. Intensity blends the result with the original.',
    faq: [
      { q: 'Can it add natural colours to an old black and white photo?', a: 'No. It applies one colour to the whole picture. It cannot guess that grass is green or that a sari was red.' },
      { q: 'Why does my gray logo not change in Replace hue mode?', a: 'Gray, black and white have no hue to replace. Use the Colorize mode for them.' },
    ],
  },
  'vignette-effect': {
    title: 'Add Vignette to a Photo',
    about:
      'A vignette darkens the corners so the eye goes to the middle. Darkness sets how strong it is, Clear centre size how far the untouched area reaches, and Softness how gently it fades. It works well on portraits and food photos with distracting corners. A white colour instead of black gives a bright, dreamy border for wedding pictures. The centre of the effect is always the centre of the image, so crop first if your subject sits to one side.',
    faq: [
      { q: 'How do I keep a vignette from looking fake?', a: 'Keep Darkness under about 40% and Softness high. If you notice the corners before you notice the subject, it is too strong.' },
      { q: 'What is the difference between Fit image and Circle?', a: 'Fit image stretches the shape to match a wide or tall photo. Circle keeps it round, so on a wide photo the left and right sides darken more than the top and bottom.' },
    ],
  },
  'film-grain': {
    title: 'Add Film Grain to a Photo',
    about:
      'Digital photos can look too clean. This tool adds random specks like the grain of analog film, strongest in the mid tones and weaker in deep shadows and bright skies. Start with Amount near 25% and Grain size near 1.4 px. For a high-speed film look, raise both. Grain also hides banding in smooth skies. Move the Pattern slider to get a different arrangement of specks, for example when several frames should not look identical.',
    faq: [
      { q: 'Why did my file get much bigger?', a: 'Random noise is hard to compress. Add grain as the last step and lower the Quality slider a little if the size matters.' },
      { q: 'Why can I hardly see the grain after posting the photo online?', a: 'Social apps shrink and compress photos, which smooths fine grain. Resize the photo to its final size first, then add grain of 2 px or more.' },
    ],
  },
  'blur-image': {
    about:
      'The whole picture is blurred evenly. Gaussian is the normal soft blur, Motion smears it in one direction as if the camera moved, and Zoom streaks it outward from the centre. A common use is a soft background for a slide or phone wallpaper: on a 1920 px photo, a Gaussian radius of 20 to 40 px hides detail and keeps the colours. To hide only a face or a number plate, use the blur and redact tool instead.',
    faq: [
      { q: 'Can I blur only the background and keep the person sharp?', a: 'Not with this tool, because it treats every pixel the same. It needs a separate cut-out of the person that you place on top of the blurred copy.' },
      { q: 'Is blur safe for hiding private details?', a: 'Not always. Light blur can sometimes be partly reversed, and large text may still be readable. Cover passwords, ID numbers and card numbers with a solid box.' },
    ],
  },
  'sharpen-image': {
    title: 'Sharpen Photo Online',
    about:
      'Sharpening raises the contrast along edges, which makes slightly soft photos, scans and shrunken images look crisper. The method is an unsharp mask with three controls. Amount is the strength. Radius is how wide the edge effect spreads: about 1 px for web images, 2 px or more for big camera files. Threshold leaves smooth areas such as skin and sky alone. Look at the preview closely: bright halos around dark lines mean the Amount is too high.',
    faq: [
      { q: 'Can it fix a photo that is out of focus?', a: 'It helps with mild softness only. When a face or text is truly blurred, the detail was never recorded, and sharpening just makes the blur harsher.' },
      { q: 'Should I sharpen before or after resizing?', a: 'After. Shrinking softens an image, so make it the final size first and sharpen that version.' },
      { q: 'Why did sharpening bring out grain?', a: 'Noise has edges too. Raise the Threshold to about 5 to 10, or remove the noise before you sharpen.' },
    ],
  },
  'gamma-correction': {
    about:
      'Gamma changes the mid tones while pure black and pure white stay where they are. A value above 1 brightens, below 1 darkens. That makes it a good fix for an indoor photo that is too dark: 1.4 opens the shadows without burning out the window, which a plain brightness slider would do. Tick Adjust channels separately to correct a colour cast, for example by lowering Blue slightly in a photo that looks cold.',
    faq: [
      { q: 'What gamma value should I use?', a: 'Try 1.2 to 1.6 for dark photos and 0.7 to 0.9 for washed out ones. The slider opens at 1.4, and 1.00 means no change.' },
      { q: 'How is gamma different from brightness?', a: 'Brightness shifts every tone by the same amount, so highlights can clip to white. Gamma bends the middle and keeps both ends fixed.' },
    ],
  },
  'hue-shift': {
    title: 'Change Image Color (Hue Shift)',
    about:
      'All colours move round the colour wheel by the same angle. A turn of 120° sends red to green, green to blue and blue to red; 180° gives the opposite colour. Use it to try colour versions of a product, icon or pattern. Whites, grays and blacks stay as they are. The Saturation slider makes colours stronger or paler, and Lightness mixes in white or black.',
    faq: [
      { q: 'Can I change only the shirt and not the whole photo?', a: 'No, the shift covers every pixel, including skin. To change one colour, use the tool that replaces a colour in an image.' },
      { q: 'Why does my black or white product not change?', a: 'Black, white and gray have no hue, so there is nothing to rotate. The colorize tool can tint them.' },
    ],
  },
  'solarize-image': {
    about:
      'Solarizing flips part of the tones: in Classic mode everything brighter than the Threshold is inverted, so a bright sky turns dark while the shadows look normal. It imitates a darkroom accident in which a half-developed print was exposed to light. Smooth gives a soft curve without a hard border, Reverse inverts the shadows instead. Metal, glass, flowers and portraits with strong light respond best. Moving the Threshold by 20 or 30 can change the picture completely.',
    faq: [
      { q: 'Is solarizing the same as inverting?', a: 'No. Inverting reverses all tones. Solarizing reverses only those on one side of the threshold, so positive and negative areas sit next to each other.' },
      { q: 'What does Stretch to full brightness do?', a: 'Classic solarizing leaves a dull result, because the brightest tones were folded down. This option spreads what is left from black to white again.' },
    ],
  },

  // ------------------------------------------------------------- mockups
  'browser-mockup': {
    about:
      'Your website screenshot is drawn inside a plain browser window with an address bar, which tells viewers at once that they are looking at a web page. Type the address and tab title you want to show, choose light or dark, and switch between a window with tabs and a Minimal one. The window takes the shape of your screenshot, so capture the visible part of the page, not its full scroll length, or the frame becomes a tall strip.',
    faq: [
      { q: 'What screenshot size should I use?', a: 'A normal desktop capture such as 1440 × 900 px works well. Smaller captures are fine, but text will look soft if you export at 2×.' },
      { q: 'Can I get the window without a coloured background?', a: 'Yes. Set Background to Transparent and save as PNG. JPG cannot store transparency, so the area around the window would be filled.' },
    ],
  },
  'macos-window-frame': {
    title: 'Mac Window Frame for Screenshots',
    about:
      'Adds a macOS-style title bar with red, yellow and green buttons around any picture. It is useful when you captured only part of a window, or when you work on Windows or a phone but want tutorial images to look alike. Set the title text, light or dark theme, corner radius and shadow. Choose Transparent as the background if the picture will sit on a coloured slide or a web page. Files are saved as PNG unless you change it.',
    faq: [
      { q: 'My screenshot already has a title bar. Will I get two?', a: 'Yes. Crop the original bar off first, then add the frame here.' },
      { q: 'How do I avoid the big margin around the window?', a: 'Lower the Padding slider, down to 0% if you like. Keep a little if you use a soft shadow, otherwise the shadow is cut at the edge.' },
    ],
  },
  'windows-window-frame': {
    title: 'Windows Frame for Screenshots',
    about:
      'Puts a Windows-style app window around your screenshot: title bar with icon and text on the left, minimize, maximize and close on the right. Writers of help pages and software manuals use it to give cropped captures a finished edge. Pick light or dark to match the content inside. For a manual, a Solid colour or Transparent background with low Padding prints better than a gradient. You can add a heading above or below the window.',
    faq: [
      { q: 'How do I take a screenshot of only one window in Windows?', a: 'Press Alt + Print Screen to copy the active window, then paste it here with Ctrl+V. That capture already has its own title bar, so crop it if you want the frame from this tool.' },
      { q: 'Can I use the picture in a Word document?', a: 'Yes. Download the PNG, or press Copy image and paste it straight into the document.' },
    ],
  },
  'phone-mockup': {
    title: 'Phone Mockup for App Screenshots',
    about:
      'Shows an app or mobile site screenshot inside a phone. The phone is built around your picture, so any screen shape fits without cropping, and a landscape screenshot gives a phone on its side. You can choose the body colour and the camera cut-out: pill, notch, punch hole or none. Because the cut-out covers the top centre of the screen, make sure nothing important sits there. Canvas sizes for posts and stories are built in.',
    faq: [
      { q: 'Which screenshot should I start from?', a: 'A plain full-screen capture from your phone. Do not add rounded corners yourself, since the tool rounds them to fit the frame.' },
      { q: 'Can I use these pictures in an app store listing?', a: 'Stores ask for exact image sizes that may not be in the Canvas size list. Export the mockup at 2× and resize or pad it to the size your store requires.' },
      { q: 'Can I show two phones side by side?', a: 'One phone per picture here. Export each with a Transparent background as PNG and join them with the tool for placing images side by side.' },
    ],
  },
  'laptop-mockup': {
    title: 'Laptop Mockup for Screenshots',
    about:
      'Places a desktop screenshot on the screen of an open laptop, seen straight from the front, with lid, camera, base and shadow. The screen copies the proportions of your picture. A wide capture such as 1440 × 900 px looks natural, while a tall one gives an odd, tall lid, so crop long page captures first. Choose Silver, Midnight or another body colour and a gradient, solid, blurred or transparent background.',
    faq: [
      { q: 'Can I tilt or rotate the laptop?', a: 'No. The laptop is always drawn from the front, which keeps the screenshot straight and readable.' },
      { q: 'How do I make a wide banner with the laptop in the middle?', a: 'Pick a Canvas size such as Full HD 16:9 or Link preview. The laptop is scaled to fit inside, and Padding controls how much room is left around it.' },
    ],
  },

  // ------------------------------------------------------------- icons
  'text-favicon': {
    title: 'Text Favicon Generator (Letter or Emoji)',
    about:
      'No logo yet? Type one or two letters or an emoji, choose colours and a shape, and you have a site icon. Browser tabs show it at about 16 px, so one bold letter reads better than three thin ones, and a dark background with light text survives both light and dark tab bars. The package holds favicon.ico with 16, 32 and 48 px, PNG icons for phones, an SVG, a web manifest and the HTML to paste into your page.',
    steps: [
      'Type your letters or an emoji and start from a color preset such as Violet, Ink or Mint.',
      'Change font, weight, text size, background and shape, and watch the browser-tab preview.',
      'Fill in the site name, theme colour and the path where the icons will be stored.',
      'Download the ZIP package, or only favicon.ico or favicon.svg.',
    ],
    faq: [
      { q: 'Will an emoji look the same for all visitors?', a: 'The PNG and ICO files are pictures of the emoji as your device draws it, so they look the same everywhere. The SVG contains the emoji as text, so each visitor sees the version of their own system.' },
      { q: 'My new favicon does not show up. Why?', a: 'Browsers keep old favicons for a long time. Open the icon address directly to check that the file is there, then reload the page without cache or try a private window.' },
    ],
  },
  'image-to-ico': {
    title: 'PNG to ICO Converter (Windows Icon)',
    about:
      'An .ico file is a container with the same icon in several sizes. Windows picks the one it needs: 16 px in lists, 32 or 48 px on the desktop, 256 px in large views. This tool builds up to ten sizes from 16 to 256 px out of one PNG, JPG or SVG. A square image fits best. For other shapes choose Fit inside to keep it whole or Fill to crop it. Every size is previewed, so you can see if small ones turn to mud.',
    faq: [
      { q: 'Which sizes should I tick for a desktop shortcut or folder icon?', a: 'The preset choice of 16, 24, 32, 48, 64, 128 and 256 px covers the usual Windows views. Leave it as it is unless a program asks for something else.' },
      { q: 'Why does my logo look unreadable at 16 px?', a: 'Fine lines and text vanish in so few pixels. Use a simpler version, such as only the symbol or first letter, and remove empty margin around it.' },
      { q: 'Does the icon keep a transparent background?', a: 'Yes, if your PNG or SVG has one and Background is set to Transparent. A JPG has no transparency, so its background stays.' },
    ],
  },
  'app-icon-generator': {
    about:
      'One square picture becomes the icon files that app projects ask for: an AppIcon set for iPhone and iPad, Android mipmap icons with adaptive foreground and background, a 512 px store icon, web app icons and, if you tick it, a macOS set. Everything lands in a ZIP in the folder layout that Xcode and Android Studio use, with a note on where to put each folder. Start from 1024 × 1024 px or an SVG, since smaller art has to be enlarged.',
    steps: [
      'Drop your icon artwork, ideally a 1024 × 1024 px PNG or an SVG.',
      'Tick the platforms you need: iOS, Android, macOS, Web / PWA.',
      'Set the background colour and padding, and check the round and adaptive previews.',
      'Download the ZIP and copy each folder into your project.',
    ],
    faq: [
      { q: 'Should I round the corners of my artwork?', a: 'No. Supply a full square. iOS rounds the icon itself, and Android launchers cut the adaptive icon to their own shape.' },
      { q: 'Why is part of my logo cut off on some Android phones?', a: 'Launchers may crop adaptive icons to a circle. Lower the Android adaptive foreground size until the logo sits well inside the round preview.' },
      { q: 'What happens to a transparent logo?', a: 'iPhone and store icons must be opaque, so the empty area is filled with the background colour you pick.' },
    ],
  },

  // ------------------------------------------------------------- text on images
  'meme-generator': {
    about:
      'Bring your own picture, type a top and a bottom line, and the text appears in white capitals with a black outline. Long lines shrink by themselves until they fit in two rows. Add more boxes to label people or objects, drag them anywhere, tilt them up to 45° and change font, colour and outline. Without a picture you can start on a blank canvas, for example 1080 × 1080 px. The file keeps the full size of your image.',
  },
  'add-text-to-image': {
    about:
      'Put a name, date, price or greeting on a photo. Each piece of text is its own box that you drag into place, resize by the corner dot and style with font, colour, outline, shadow or a background box. If words get lost in a busy photo, turn on Background box or raise Outline width before you try a new colour. Text size is a share of the image width, and the download is drawn at the full resolution of your photo.',
    steps: [
      'Drop a photo or paste one. A sample picture is shown until you do.',
      'Edit the first text box and drag it into place. Press Add text for more boxes.',
      'Choose font, size, colour, outline, rotation and, if needed, a background box.',
      'Pick JPG, PNG or WebP and press Download, or use Copy.',
    ],
    faq: [
      { q: 'Can I write in Hindi or another Indian language?', a: 'Yes. Type or paste the text as usual. If the chosen font has no Devanagari, Tamil or Bengali letters, your device uses its own font for them, so the look may differ from the font name.' },
      { q: 'Can I move the text later?', a: 'Only while this page is open. The saved picture has the text merged into it, so keep the original photo if you might change the wording.' },
      { q: 'Can I remove or edit text that is already in the picture?', a: 'No. Existing words are part of the image. You can cover them with a background box and write over it.' },
    ],
  },
  'add-caption': {
    about:
      'The caption sits in its own bar above or below the picture, so it never covers the photo. Use it for quotes under a portrait, plot numbers on site photos, or a question above a reaction picture. Long text wraps on its own and the bar grows to fit, which makes the final image taller than the original. Choose Both for one line above and another below. Text size follows the image width, so a batch of mixed photos stays consistent.',
    faq: [
      { q: 'Can I give each photo in a batch a different caption?', a: 'Not in one go. All loaded photos get the same text. For different captions, change the text and download the photos one at a time.' },
      { q: 'How do I put the text on the photo itself?', a: 'Use the tool for adding text to an image, which lets you drag text anywhere on the picture. This one always adds a separate bar.' },
    ],
  },

  // ------------------------------------------------------------- animation, vision
  'gif-maker': {
    title: 'GIF Maker: Make a GIF from Images',
    about:
      'Give it two or more still pictures and it plays them in order as an animated GIF. Files are sorted by name, so number them 01, 02, 03 or drag the frames afterwards. A delay of 500 ms suits a slideshow; try 80 to 120 ms for a hand-drawn or stop-motion clip. One frame can stay longer if you type its own delay under it. Boomerang plays forward and back, Crossfade blends the pictures but adds frames and file size.',
  },
  'image-color-blindness': {
    title: 'Color Blindness Filter for Images',
    about:
      'Load a chart, map, app screen or poster and see it through eight types of colour vision, from protanopia and deuteranopia to complete colour blindness. The thumbnails show all types at once; click one to see it large and move Severity to simulate milder forms. Red and green status dots, heat maps and line charts are the usual problems. If two items look alike here, add a label, a pattern or a clear difference in brightness.',
    faq: [
      { q: 'Which type should I check first?', a: 'Deuteranomaly and deuteranopia, then protanopia. Red-green weakness is by far the most common form, so most problems appear there.' },
      { q: 'Can this tell me if I am colour blind?', a: 'No. It shows pictures as other people may see them and is not a vision test. An eye specialist can test you properly.' },
      { q: 'Can I save the simulated picture?', a: 'Yes. Download it for a report, or load several designs and export them all as a ZIP with the same vision type.' },
    ],
  },
  'color-blindness-simulator': {
    about:
      'Paste up to 24 colours as HEX or rgb() and see the palette as people with eight kinds of colour vision see it. Below the swatches the tool lists every pair that is clearly different to normal eyes but hard to tell apart for someone else, with the measured difference. It is a quick test for chart colours, tags and status badges before you build them. The Image tab does the same for a screenshot or photo.',
  },

  // ------------------------------------------------------------- generators
  'image-to-ascii': {
    about:
      'The picture is shrunk to a grid and each cell becomes a character: dense ones like @ for dark parts, dots and spaces for light parts. At 100 characters wide, a face is recognisable; for chat or a code comment try 40 to 60. Braille mode packs eight dots into every character and shows far more detail. Faces and logos on a plain background work best. Raise Contrast if the result looks gray and flat.',
    faq: [
      { q: 'Why does the art look broken when I paste it?', a: 'It only lines up in a font where all characters have the same width. Paste it into a code block, a terminal or a plain text editor, or share the PNG version instead.' },
      { q: 'How do I keep the colours?', a: 'Tick Colour and download the HTML or PNG file. Plain text cannot hold colour, so the copied text is always without it.' },
      { q: 'My picture looks like a negative. What now?', a: 'Set Output style to Light on dark if you will paste it on a black background, or tick Invert brightness.' },
    ],
  },
  'sprite-sheet-generator': {
    about:
      'Loading 40 small icons or animation frames as one picture is easier to handle than 40 files. This tool places them on a single PNG and writes the coordinates for you: CSS classes named after your files and a JSON atlas with position and size of each sprite. Grid keeps equal cells, which suits animations. Packed fits mixed sizes into less space. Name frames walk_01, walk_02 and so on, since grids and rows follow the file names.',
    steps: [
      'Drop your PNG files. They are sorted by file name.',
      'Choose a layout (grid, packed, row or column) and the spacing between sprites.',
      'Set the class prefix and sheet name, then check the CSS, JSON and HTML tabs.',
      'Download everything as a ZIP, or the PNG, CSS and JSON one by one.',
    ],
    faq: [
      { q: 'Why do lines from the next sprite show up in my game?', a: 'The engine samples a little beyond the edge when scaling. Raise Spacing between sprites to 2 px or more, which leaves an empty gap.' },
      { q: 'Should I trim transparent edges?', a: 'For icons, yes, it saves space. For animation frames in CSS or a simple grid, leave it off, or the figure will jump because every frame gets a different size.' },
    ],
  },
  'placeholder-image': {
    about:
      'Makes a plain image in any size up to 8000 × 8000 px, with the size written in the middle, to fill gaps in a layout until real photos arrive. Presets cover common ad banners, a story, a link preview and Full HD. Change the text to something like Product photo so clients know what goes there. SVG is the lightest format and stays sharp. A data URI can be pasted straight into HTML, which saves you a file.',
    steps: [
      'Choose a size preset or type the width and height in pixels.',
      'Set the text, colours and pattern. Empty text shows the size.',
      'Download PNG, JPG, WebP or SVG, or copy the SVG code, a data URI or the ready HTML tag.',
    ],
    faq: [
      { q: 'Can I link to a placeholder by URL?', a: 'No, there is no image server behind this page. Download the file, or copy the HTML tag, which carries the whole SVG inside it.' },
      { q: 'SVG or PNG for mockups?', a: 'Use SVG in web pages. Use PNG for design programs, emails and anything that must behave like a real photo.' },
    ],
  },
  'collage-maker': {
    title: 'Photo Collage Maker Online',
    about:
      'Choose 2 to 9 photos and the tool offers up to 12 arrangements for that number, from even grids to one large photo with small ones beside it. Drag inside a cell to choose which part of a photo shows. Sizes cover a square post, a story, a 6 × 4 inch print and an A4 page at 300 dpi. For print, load the original photos and not copies from a chat app, which have often been shrunk.',
    faq: [
      { q: 'How do I make a certain photo the big one?', a: 'Photos fill the layout in list order. Pick a layout with one large cell, then move your photo forward or back with the arrows until it lands there.' },
      { q: 'Why are heads cut off?', a: 'Every cell is filled completely, so photos of a different shape are cropped. Drag the photo inside its cell, or choose a layout whose cells are closer to the shape of the photo.' },
    ],
  },
  'instagram-grid-splitter': {
    title: 'Instagram Grid Maker: Split a Photo',
    about:
      'One wide or tall picture is cut into tiles three across and one to five down, so your profile shows it as a single large image. Tiles are square, 4:5 or 3:4, each 1080 px wide. A 3×3 square grid covers 3240 × 3240 px, so start with a large photo; a warning appears if yours is far too small. Position and Zoom let you keep faces away from the cuts. Later posts shift the tiles, so publish the whole set together.',
    steps: [
      'Drop a photo and pick a grid from 3×1 to 3×5.',
      'Choose the tile shape, then use Zoom and the position sliders to place the picture.',
      'Check that no face or word falls on a cut in the profile preview.',
      'Download the ZIP and post the tiles in number order, starting with 1.',
    ],
  },
  'polaroid-frame': {
    title: 'Polaroid Photo Maker with Caption',
    about:
      'Your photo gets the look of an instant print: square crop, thick lower border, slightly faded warm colours, a small tilt and a shadow. Write a name, place or date in the border with a handwriting, marker or typewriter font. Turn the colour look off if you want the photo as it is, or untick the square crop to keep its full shape. The background is transparent, so several prints can overlap on a scrapbook page or slide.',
    faq: [
      { q: 'How do I print them for a photo wall?', a: 'Set Tilt to 0, turn Shadow off and choose a white background, then arrange several on one page with the tool that prints multiple photos on a page.' },
      { q: 'Why does the handwriting look different on my phone?', a: 'The handwriting fonts come from your device. If one is missing, the next similar font is used. The saved picture always looks like the preview you see.' },
    ],
  },
  'image-shadow': {
    title: 'Add Drop Shadow to a PNG or Photo',
    about:
      'With a transparent PNG the shadow follows the outline of the object, as if a cut-out product or logo floated over the page. A normal photo gets a rectangular shadow, with rounded corners if you wish. Glow surrounds the shape evenly in any colour, and Hard shadow is the flat, offset kind seen in retro design. The canvas grows to make room, so the result is larger than your input. Save as PNG to keep the shadow see-through.',
    faq: [
      { q: 'Why is my shadow a rectangle around the product?', a: 'The picture still has a background, even if it is white. Remove the background first and load the transparent PNG here.' },
      { q: 'Which settings look natural?', a: 'Black at 30 to 45% opacity, a softness of 30 px or more and a small downward offset. Large photos need larger values, since all sizes are in pixels of the image.' },
    ],
  },
  'image-upscale': {
    title: 'Enlarge Image 2× to 4× (Upscaler)',
    about:
      'Enlarges a picture by 1.5, 2, 3 or 4 times, so an 800 × 600 px photo becomes 1600 × 1200 px at 2×. Smooth is for photos and adds sharpening you can adjust. Crisp pixels copies each pixel into a block, the right choice for pixel art, QR codes and small icons. Use it when a printer or a form insists on more pixels. The preview shows a piece from the centre at real size, so judge sharpness there.',
  },
  'image-to-svg': {
    title: 'PNG to SVG Converter (Image Trace)',
    about:
      'The picture is reduced to a few flat colours, and the outline of each area is traced into vector shapes that stay sharp at any size, on a visiting card or a shop sign. Start with the Logo preset and set Colours to the number in your logo, background included. If curves look jagged, raise Detail; if the file is heavy, raise Path simplification. Text becomes shapes, so it cannot be retyped. A large, clean original traces much better than a small JPG.',
    steps: [
      'Drop a logo, icon or drawing. It is traced once right away.',
      'Choose a preset: logo, illustration, photo, black and white or pixel art.',
      'Adjust Colours, Detail and Remove speckles, then press Trace to SVG again.',
      'Download the SVG or copy its code.',
    ],
  },

  // ------------------------------------------------------------- geometry
  'image-crop': {
    title: 'Crop Image Online',
    about:
      'Drag a box over the part you want to keep and everything outside is cut away. Lock the shape to 1:1 for a profile photo, 16:9 for a video cover or your own ratio, or leave it free. The pixel size of the crop is shown while you drag. Cropping does not blow up the image: a small box gives a small picture. If a form asks for a fixed width, tick Resize the result and enter it.',
    steps: [
      'Drop, choose or paste one image.',
      'Pick an aspect ratio, then drag the box or its handles. You can also type X, Y, width and height.',
      'Rotate or flip with the small buttons if the picture is not upright.',
      'Choose the format and press Download cropped image.',
    ],
  },
  'image-rotate': {
    title: 'Rotate Image Online',
    about:
      'Turn a sideways photo upright with one tap on 90° left, 90° right or 180°, or set any angle in half-degree steps. For a crooked horizon, enter a small angle such as 1.5° and choose Straighten, which crops the empty corners away. Otherwise the canvas grows and the corners are filled with a colour or left transparent. Several photos can be turned together by the same angle and saved as a ZIP.',
    faq: [
      { q: 'Why is my photo upright on the phone but sideways elsewhere?', a: 'Phones often store the photo as taken plus a note saying how to turn it, and some programs ignore that note. Saving the photo here writes the pixels the right way up, so it looks the same everywhere.' },
      { q: 'Does rotating reduce quality?', a: 'The picture is saved again, so a JPG loses a tiny amount at the default 90% quality. Save as PNG if you want no loss. Odd angles also soften fine detail slightly.' },
    ],
  },
  'image-flip': {
    title: 'Flip Image Online (Mirror a Photo)',
    about:
      'Horizontal flip swaps left and right, like a mirror. Vertical flip turns the picture upside down. The usual reason is a selfie in which the words on a T-shirt read backwards: a horizontal flip makes them readable. Designers also flip a person so that they look toward the text. Watch for things that give it away, such as signs, watches, number plates or a parting on the wrong side. Several images can be flipped at once.',
    faq: [
      { q: 'Is flipping vertically the same as rotating by 180°?', a: 'No. A vertical flip also mirrors the picture, so text stays unreadable even upside down. Choosing Both gives the same result as a 180° turn.' },
      { q: 'How do I print a design for a T-shirt transfer?', a: 'Most iron-on papers need a mirrored print, so flip the design horizontally and print the flipped file. Check the instructions of your paper first, since some types are printed normally.' },
    ],
  },
  'image-transform': {
    title: 'Rotate, Flip and Crop Many Images',
    about:
      'Use this when a whole folder needs the same three or four changes. The steps run in a fixed order: flip, rotate, crop to a ratio, then add a frame. So 30 sideways product shots can become upright 4:5 pictures with a white border in one pass. Smart crop keeps the area with the most detail, which is often, but not always, the subject. Click through the file list before you download, and handle odd ones separately.',
    faq: [
      { q: 'Can I set a different crop for each photo?', a: 'No, one setting applies to all files. For photos that need their own framing, use the single image cropper.' },
      { q: 'How do the output names work?', a: 'The File names field takes {name}, {n}, {w} and {h}. With 30 files, shop-{n} gives shop-01 to shop-30. The number gets as many digits as the file count needs, so nine files give shop-1 to shop-9.' },
    ],
  },

  // ------------------------------------------------------------- metadata & info
  'image-metadata': {
    title: 'EXIF Viewer: See Photo Metadata and GPS',
    about:
      'Shows what a photo file says about itself: camera or phone model, lens, shutter speed, ISO, date taken, editing software and, if it was recorded, the GPS position with links to open it on a map. Below the summary is every tag found, and you can save it all as JSON. Check photos before you sell something online or post from home. A missing location proves nothing, though, and dates can be edited, so do not treat this as evidence.',
  },
  'image-dimensions': {
    title: 'Image Size Checker (Pixels, DPI, cm)',
    about:
      'Drop images to read width and height in pixels, aspect ratio, megapixels, file size and the DPI stored in the file. It also works out how large each one prints: a 3000 × 2000 px photo at 300 DPI gives about 25.4 × 16.9 cm. Change Print resolution to 150 for a poster seen from a distance. With many files you get a table that you can save as CSV, helpful for checking a folder against an upload rule.',
    faq: [
      { q: 'What does it mean if Stored DPI is not set?', a: 'The file has no print size written in it, which is normal for screenshots and web images. It does not affect quality: only the number of pixels and the print size do.' },
      { q: 'How many pixels do I need for an A4 print?', a: 'About 2480 × 3508 px at 300 DPI. Half of that, at 150 DPI, still looks fine on a wall.' },
    ],
  },
  'image-compare': {
    title: 'Compare Two Images (Find Differences)',
    about:
      'Load an old and a new version and see what changed. Slider and Side by side suit photo edits, Overlay and Blink show small shifts, and Difference marks every changed pixel in a bright colour, draws a box around the area and gives the share of pixels changed. Use it for design reviews, screenshots of a web page before and after an update, or two scans of a form. Image B is stretched to the size of image A, so use captures of equal size.',
    steps: [
      'Add image A (before) and image B (after). You can drop both at once.',
      'Switch between Slider, Side by side, Difference, Overlay and Blink.',
      'In Difference, raise Ignore differences below to hide JPG noise.',
      'Press Download difference to save the marked picture.',
    ],
    faq: [
      { q: 'Two images look the same but it reports changes. Why?', a: 'JPG compression alters pixels slightly every time a file is saved. Raise Ignore differences below until those specks vanish and only real changes stay marked.' },
      { q: 'What does the PSNR number mean?', a: 'It measures how close two images are, in decibels. Above roughly 40 dB most people see no difference, and Identical means every pixel matches.' },
    ],
  },
  'image-viewer': {
    title: 'Image Viewer Online (HEIC, WebP, AVIF)',
    about:
      'Opens pictures your computer may not preview by itself, such as iPhone HEIC photos, WebP or AVIF files from websites, and ICO icons. Load several and move through them with the arrow keys or thumbnails. Scroll or pinch to zoom up to 4000%, where single pixels become visible, and switch the background to dark or checker to check transparent edges. It only displays files: rotating here changes the view and is not saved.',
    steps: [
      'Drop one or more images, or click to choose them.',
      'Scroll, pinch or use + and − to zoom, and drag to move around.',
      'Use the arrow keys or thumbnails for the next picture, 0 to fit, 1 for actual size, F for full screen.',
    ],
    faq: [
      { q: 'Why does an iPhone photo take a moment to open?', a: 'Most browsers cannot read HEIC, so the page loads a decoder first and converts the photo in memory. The next ones open faster.' },
      { q: 'Can I save the opened HEIC as a JPG?', a: 'Not from the viewer. Use the HEIC to JPG converter, which takes many photos at once.' },
    ],
  },
  'color-extractor': {
    title: 'Extract Colors from an Image',
    about:
      'Groups the pixels of a picture into 2 to 16 main colours and shows how much of the image each one covers, with HEX, RGB and HSL values you can click to copy. For one exact spot, such as a logo or a wall, click the picture itself. A product photo on white will list white first; tick Ignore near-white and near-black to get to the real colours. The main colours are averages, so they may not match any single pixel.',
    faq: [
      { q: 'How do I get the exact brand colour from a logo?', a: 'Click a flat area of the logo and use the picked value. Work from a PNG or SVG if possible, because JPG shifts colours slightly near edges.' },
      { q: 'A small but important colour is missing. What can I do?', a: 'Raise Number of colors, since small areas are merged into larger groups. Or crop the image to that part and load it again.' },
    ],
  },
  'image-palette': {
    title: 'Color Palette from Image (CSS, HEX)',
    about:
      'Turns a photo into 2 to 16 colours and writes them as code: CSS variables, SCSS, Tailwind v3 or v4 settings, JSON, a HEX list or a GIMP palette. Sort by use, hue or brightness and name the variables brand-1, brand-2 or after the colour itself. The PNG swatch can go straight into a mood board. Check text contrast yourself, since the palette does not test it.',
    faq: [
      { q: 'How many colours should a website palette have?', a: 'Five or six is enough for most sites: a dark and a light tone for text and background, one or two brand colours and an accent. The tool starts with six.' },
      { q: 'Why do I get several similar shades?', a: 'The photo is mostly one colour, so its shades fill the list. Use fewer colours, or a photo with more variety.' },
    ],
  },

  // ------------------------------------------------------------- batch
  'image-optimizer': {
    title: 'Optimize Images for the Web (WebP)',
    about:
      'One quality number does not suit all pictures. This tool tests several settings for each image, compares the result with the original and keeps the lowest quality that stays close to it. A plain product shot usually ends at a lower quality than a landscape full of leaves. Output is WebP by default, or AVIF or JPG. Images wider or taller than 2560 px are also scaled down unless you set Maximum size to Keep dimensions, so check that for print files.',
    faq: [
      { q: 'What is the difference to the image compressor?', a: 'The compressor uses the quality you set for all files. This one measures each file and picks its own value, which saves you from testing by hand.' },
      { q: 'Can a file come out larger?', a: 'Not at the same dimensions: if the new file is not smaller, you get the original back unchanged, in its old format and with hidden data such as the place where a photo was taken. Untick Keep the original when it is already smaller if you need every file as WebP.' },
      { q: 'Why did I get PNG files instead of WebP?', a: 'Your browser cannot write WebP, so the tool saved PNG instead. Choose JPG as the format, or use another browser.' },
    ],
  },
  'batch-resize': {
    title: 'Bulk Image Resizer',
    about:
      'Give a folder of photos one size rule and download them as a ZIP. The starting rule limits the longest side to 1600 px, so a 4000 × 3000 px photo becomes 1600 × 1200 and a portrait shot 1200 × 1600. Small images are left alone unless you untick that option. If a shop needs all pictures at exactly 1000 × 1000 px, switch to Size, turn off Keep aspect ratio and choose whether to crop or add borders.',
    faq: [
      { q: 'How do I make all images the same size without stretching them?', a: 'Turn off Keep aspect ratio, enter the size and choose Fill and crop, or Fit inside and pad to keep the whole picture with a coloured border.' },
      { q: 'How many images can I load?', a: 'There is no fixed limit, but every photo takes memory. On a phone, work in groups of 20 or so; a computer can handle far more.' },
      { q: 'Which format do my iPhone HEIC photos get?', a: 'JPG, because browsers cannot write HEIC. Set Output format to PNG if you want to edit the photos further.' },
    ],
  },
  'batch-convert': {
    title: 'Bulk Image Converter',
    about:
      'Mixed files in, one format out. Drop JPG, PNG, HEIC, WebP, AVIF, BMP, SVG or ICO files together and save them all as JPG, PNG, WebP, GIF or BMP, or as AVIF if your browser can write it. Width and height stay the same. For a website choose WebP, for sharing choose JPG, for logos with transparency choose PNG. The table lists the size before and after for every file, so you notice when a photo turned into PNG grows several times.',
    faq: [
      { q: 'What happens to animated GIFs?', a: 'Only a single still frame is converted. To keep the movement, use a tool made for animations, or extract the frames of the GIF first.' },
      { q: 'Can I rename the files while converting?', a: 'Yes. In File names, {name} is the old name and {n} a running number. With 40 files, Trip-{n} gives Trip-01 to Trip-40.' },
    ],
  },
  'batch-compress': {
    title: 'Bulk Image Compressor',
    about:
      'Shrinks many photos with one setting, starting at 70% quality, and lists what each file saved. PNG files are reduced to 256 colours, which works for screenshots and graphics but can roughen photos stored as PNG. If a file would grow, the original is kept. For camera photos the biggest gain is often size in pixels, so try Longest side 1920 px as well. The ZIP is a good way to get a holiday folder small enough to email.',
    faq: [
      { q: 'Can I give every photo the same size in KB?', a: 'Not here, since one quality gives different sizes for different photos. Use the tool that resizes an image to a KB target; it takes several files too.' },
      { q: 'Is 70% quality good enough to print?', a: 'For small prints it is fine. For large prints or later editing, keep the originals and use the compressed copies only for sharing.' },
    ],
  },
  'batch-rotate': {
    title: 'Bulk Rotate Images',
    about:
      'Scans that all came out sideways, or a set of phone shots taken the wrong way up, can be turned together. Choose 90° left, 90° right, 180° or a custom angle, add a mirror flip if needed, and every file gets the same turn. The page starts with 90° clockwise. If only some photos are sideways, load just those, because the turn applies to the full list. Custom angles make the picture larger and fill the corners with a colour or leave them transparent.',
    faq: [
      { q: 'Does rotating change the file size?', a: 'It can, because each image is saved again. For JPG the Quality slider under Export decides how large the new file is.' },
      { q: 'How do I straighten several slightly crooked scans?', a: 'Each one usually needs its own angle, so use the single image rotator with its Straighten option. This tool fits when all files are off by the same amount.' },
    ],
  },
  'batch-crop': {
    title: 'Bulk Crop Images to One Ratio',
    about:
      'Crops a pile of photos to one shape, for example all to 1:1 for a shop grid or 16:9 for a slideshow. Keep decides which part survives: the centre, one side, or Smart, which looks for the area with the most detail. For portraits, Top is often the safest choice because heads sit there. Add an output width to get equal pixel sizes too: 4:5 with width 1080 gives 1080 × 1350 px for every file.',
    faq: [
      { q: 'How does Smart cropping choose?', a: 'It looks for edges and texture and keeps the busiest part, with a slight preference for the middle. It does not recognise faces, so check portraits before downloading.' },
      { q: 'Can I crop by pixels instead of by ratio?', a: 'Set the ratio to match your size and enter the width. For 800 × 600 px use 4:3 with an output width of 800.' },
    ],
  },
  'batch-images': {
    title: 'Bulk Image Resize, Convert and Compress',
    about:
      'Runs three jobs in one pass: resize, change format, compress. As it opens, every photo is limited to 1920 px on the longest side and saved as WebP at 80% quality, a sensible setting for a blog or shop. Untick Resize to keep the dimensions, or choose Keep format to only compress. Name files with a pattern such as product-{n}. The photos are saved without location and camera data.',
    steps: [
      'Drop your images. Each one appears in the file list.',
      'Set step 1 (Resize), step 2 (Convert to) and step 3 (Compress).',
      'Enter a File names pattern with {name}, {n}, {w} or {h}.',
      'Compare the sizes in the list and press Download all (ZIP).',
    ],
    faq: [
      { q: 'What settings suit photos for a website?', a: 'Longest side 1600 to 1920 px, WebP, quality 75 to 80. For small product thumbnails, 800 px is enough.' },
      { q: 'What if my browser cannot make AVIF?', a: 'The tool then uses WebP for those files. You can see the format of the current file under the preview.' },
    ],
  },

  // ------------------------------------------------------------- regions, layout
  'image-redact': {
    title: 'Blur Part of an Image (Face or Text)',
    about:
      'Draw a box or ellipse over a face, address, account number or number plate and blur, pixelate or fill it. You can place as many areas as you need, each with its own effect. The hidden parts are changed in the saved picture itself and are not a layer that someone could remove. Look at the whole image before sharing: names also appear in browser tabs, notifications and reflections. The new file carries no location data.',
    steps: [
      'Drop, choose or paste a photo or screenshot.',
      'Pick Blur, Pixelate, Black box or Color box, then drag over the part to hide.',
      'Move or resize the areas, change the Strength, or remove one with ×.',
      'Look closely at the preview to check that nothing is readable, then download.',
    ],
  },
  'image-pixelate': {
    title: 'Pixelate Image or Part of It',
    about:
      'Replaces an area with coarse blocks, the look known from TV news. Drag over a face, logo or screen, use Ellipse for heads, and set the block size with Strength. Blocks scale with the image, up to about 4% of its longest side. Tick Apply to the whole image to pixelate everything. For game-style art with a limited palette, the pixel art tool gives better results.',
    steps: [
      'Drop or paste an image.',
      'Drag over each area to pixelate, or tick Apply to the whole image.',
      'Choose Rectangle or Ellipse and set the block size with Strength.',
      'Pick a format and press Download.',
    ],
    faq: [
      { q: 'Is pixelating safe for hiding text?', a: 'Not with small blocks. Short numbers and names in a known font can sometimes be worked out from the pattern. Use a solid box for anything secret.' },
      { q: 'How do I pixelate a face so nobody recognises it?', a: 'Use a high Strength and cover the hair and ears too. If you can still tell who it is with half-closed eyes, others can as well.' },
    ],
  },
  'image-split': {
    title: 'Split Image into Parts (Grid Tiles)',
    about:
      'Cuts one picture into equal tiles, up to 20 rows by 20 columns, or into tiles of a fixed pixel size such as 512 × 512 for maps and games. A 4000 × 3000 px photo in a 3 × 3 grid gives nine tiles of about 1333 × 1000 px. With a fixed tile size, the last row and column may be smaller. Files are named by row and column, for example photo_r1_c2, so they are easy to put back together.',
    steps: [
      'Drop one image.',
      'Choose Rows × columns or Tile size (px) and set the numbers.',
      'Check the dashed cut lines in the preview.',
      'Download all tiles as a ZIP, or click a single tile to save only that one.',
    ],
    faq: [
      { q: 'How do I cut a long screenshot into pages?', a: 'Set Columns to 1 and raise Rows until each piece has the height you want. Text can be cut in the middle of a line, so check the preview.' },
      { q: 'Can I use this to print a poster on several A4 sheets?', a: 'Yes for simple cases: split into 2 × 2 or 3 × 3 and print each tile on one page. There is no overlap for gluing, and the tiles keep the shape of your picture, not of A4 paper.' },
    ],
  },
  'image-combine': {
    title: 'Merge Images: Join Photos into One',
    about:
      'Joins two or more pictures into one file, side by side, stacked or in a grid. Typical uses are the front and back of a card on one page, a set of receipts, or product shots from several angles. Images of different size are scaled to match, and you can set the gap, border and background. The number of pixels adds up fast: if the result is too large for the browser, choose to scale to the smallest image.',
    steps: [
      'Drop all images and drag them into the right order.',
      'Choose Side by side, Stacked or Grid.',
      'Set spacing, padding, corner radius and background color.',
      'Pick JPG, PNG or WebP and press Download.',
    ],
    faq: [
      { q: 'How do I put the front and back of an ID card in one image?', a: 'Load both photos, choose Stacked and leave a small Spacing. Crop each photo to the card first, so that the table around it does not show.' },
      { q: 'Will joining lower the quality?', a: 'Scaling to the smallest image throws pixels away, scaling to the largest keeps them. JPG is saved at 92% quality; choose PNG for screenshots with text.' },
    ],
  },
  'contact-sheet': {
    about:
      'Lays out many photos as small captioned pictures on one sheet, like the proof prints of a photo lab. Clients can then choose by number or file name. Each thumbnail can show name, pixel size and file size, only a number, or nothing. Set Rows per sheet to split 200 photos over several images, which download as a ZIP. Pictures are shown whole and never cropped, so portrait and landscape shots can be mixed.',
    steps: [
      'Drop the photos you want on the sheet.',
      'Set the title, columns, thumbnail size and captions.',
      'Sort by name if the order matters, and set Rows per sheet for large sets.',
      'Download the sheet as JPG, PNG or WebP. Several sheets come as a ZIP.',
    ],
    faq: [
      { q: 'What settings fit an A4 print?', a: 'Use 4 columns with Rows per sheet at 5, or 5 columns with 6 rows. Both come out close to the shape of an upright page. Print it with fit to page.' },
      { q: 'Can I get a PDF?', a: 'This tool saves pictures only. Convert the finished sheets with an image to PDF tool if you need one document.' },
    ],
  },
  'screenshot-stitch-vertical': {
    title: 'Combine Screenshots into One Long Image',
    about:
      'Joins several phone or desktop captures into one tall picture, for example a chat, a recipe or a payment history. If you scrolled a little less than a full screen each time, the tool finds the repeated part and removes it. That works when the captures share the same width and really overlap. A menu bar that stays fixed at the top or bottom can still leave a trace, so check the joins before you send it.',
    steps: [
      'Take screenshots while scrolling, each one repeating a bit of the last.',
      'Drop them all and put them in order from top to bottom.',
      'Keep Remove overlapping parts ticked, or untick it to stack them as they are.',
      'Check the joins in the result and download the long image.',
    ],
    faq: [
      { q: 'The overlap was not removed. What went wrong?', a: 'The shared part was too small or too plain, or something moved, such as a video or a clock. Retake the captures with more overlap, or crop them yourself and stack them.' },
      { q: 'How long can the image be?', a: 'Up to 16,384 px high, which is about six or seven full phone screens at full resolution. For longer chats, make two images or shrink the screenshots first.' },
    ],
  },
  'screenshot-stitch-horizontal': {
    title: 'Put Two Photos Side by Side',
    about:
      'Sets pictures next to each other in one row: old and new, left and right shoe, two chart versions. All images are scaled to the same height so the row looks tidy, with a 16 px gap that you can widen or remove. Choose No, keep original sizes to leave them as they are and align them at the top, centre or bottom. For two photos in a feed, crop both to the same ratio first, so neither one dominates.',
    steps: [
      'Drop two or more images and drag them into left-to-right order.',
      'Choose whether to match heights to the largest or the smallest image.',
      'Set spacing, outer padding and background color.',
      'Download as JPG, PNG or WebP.',
    ],
    faq: [
      { q: 'How do I remove the white line between the photos?', a: 'Set Spacing to 0. Set Outer padding to 0 as well if you do not want a border around the row.' },
      { q: 'Can I add labels such as Before and After?', a: 'Not here. The before and after maker adds labels, or you can write on the finished picture with the tool for adding text to an image.' },
    ],
  },

  // ------------------------------------------------------------- decoration
  'image-watermark': {
    title: 'Add Watermark to Photos (Text or Logo)',
    about:
      'Writes your name or places your logo on one photo or a whole shoot. Sizes are a share of the image width, so the mark looks the same on big and small pictures. A corner mark is discreet but easy to crop off. Tiled repeats it across the picture, better for previews you send before payment. Opacity between 30 and 60% stays visible without hiding the photo. Keep unmarked originals, because the mark cannot be taken out again.',
    steps: [
      'Drop one or more photos.',
      'Choose Text and type it, or choose Logo image and load a PNG.',
      'Set size, opacity, position and rotation, or use Tiled.',
      'Download one photo, or all of them as a ZIP.',
    ],
    faq: [
      { q: 'What kind of logo file should I use?', a: 'A PNG with a transparent background. A JPG logo brings its white box along.' },
      { q: 'My white text vanishes on bright photos. What helps?', a: 'Keep Shadow on, or tick Outline with a dark colour. That stays readable on light and dark pictures in the same batch.' },
      { q: 'Does a watermark stop people from copying my photos?', a: 'It discourages casual copying and shows whose work it is, but a determined person can crop or edit it. Share smaller versions if that worries you.' },
    ],
  },
  'image-border': {
    title: 'Add Border to a Photo',
    about:
      'Adds a frame around the picture without covering any of it, so the file gets larger by the width of the border on each side. A 24 px white border is set at the start; on a 4000 px camera photo use 100 px or more to see it. Inner line draws a thin edge over the photo rim, like a picture mount. You can also round the corners and add a shadow. Whole sets of photos get the same frame.',
    faq: [
      { q: 'Can I make the photo square with borders and no cropping?', a: 'Not here, because the border is equally wide on all sides. Use the image resizer with Fit inside and pad and a square size such as 1080 × 1080.' },
      { q: 'Why are my rounded corners white after saving?', a: 'You saved as JPG, which has no transparency. Choose PNG or WebP to keep the area outside the corners empty.' },
    ],
  },
  'rounded-corners': {
    title: 'Round the Corners of an Image',
    about:
      'Cuts the corners of a picture to a curve and makes them transparent, ready for a web page, a slide or an app listing. The radius is a percentage of the shorter side or a pixel value. At 10% it looks like a card, and at 50% a square photo becomes a circle. Untick single corners to make a tab shape, for example with only the top two rounded. Many images can share the same setting.',
    faq: [
      { q: 'Why do I see white corners in my document?', a: 'The file was saved as JPG, or the program placed a white box behind it. Save as PNG here and insert that file.' },
      { q: 'Should I use percent or pixels?', a: 'Percent keeps the look the same for images of different sizes. Pixels are right when a design asks for a fixed value, such as 48 px.' },
    ],
  },
  'circle-crop': {
    title: 'Crop Image into a Circle',
    about:
      'Cuts out a round piece of a photo and leaves the corners transparent. Useful for team pages, signatures, stickers and slides, where a square photo would look clumsy. Drag the circle over the face and size it by the corner handles; the small preview shows the final look. Output is 512 × 512 px unless you choose another size. A coloured ring is optional. If an app rounds photos by itself, upload a normal square photo there instead.',
    steps: [
      'Drop a photo with some space around the face or object.',
      'Drag the circle into place and resize it with the corner handles.',
      'Choose the output size, and a ring or outside color if you want one.',
      'Download as PNG to keep the corners transparent.',
    ],
    faq: [
      { q: 'Why is my circle on a white square after uploading?', a: 'The site turned the picture into a JPG, which fills the empty corners. Set Fill outside the circle to the background color of that site, or upload a square photo.' },
      { q: 'Can I make an oval?', a: 'No, the shape is always a true circle. For other shapes there is a custom shape crop tool.' },
    ],
  },

  // ------------------------------------------------------------- converters
  'jpg-to-png': {
    about:
      'Converts photos to PNG, which some print shops, design programs and forms insist on. Nothing is lost from here on: you can edit and save a PNG many times without new damage. It will not repair blur or blocks that the JPG already has, and it does not make the background transparent. Expect a much larger file, often several times the size, because PNG stores every pixel exactly. For sending photos, JPG remains the better choice.',
    faq: [
      { q: 'Will the picture look better as PNG?', a: 'No, it looks the same as the JPG. The benefit is that later edits do not lower the quality any further.' },
      { q: 'How do I make the background transparent?', a: 'Converting alone does not do that. Use a background remover, which saves a transparent PNG directly.' },
    ],
  },
  'png-to-jpg': {
    about:
      'Makes PNG photos much smaller and gives you the JPG that many upload forms ask for. JPG has no transparency, so see-through areas are filled with white or a colour you pick. Quality starts at 90%, fine for photos. Screenshots with small text can show faint smudges around the letters; raise the quality to 95% or keep them as PNG. Drop a whole folder and take the results as a ZIP.',
    faq: [
      { q: 'Why did my logo get a white box?', a: 'The transparent area had to be filled with something. Pick the colour of the page where the logo will sit, or keep the PNG.' },
      { q: 'Is JPG different from JPEG?', a: 'No, they are two spellings of the same format. If a form asks for .jpeg, you can rename the ending.' },
    ],
  },
  'jpg-to-webp': {
    about:
      'WebP stores the same photo in fewer bytes, which helps pages load faster on slow mobile data. The converter starts at 82% quality and shows the saving for every file. Convert from the best original you have: a JPG that was already compressed hard gains little and loses a bit more detail. All current browsers show WebP, but some older programs, printers and government upload forms still refuse it, so keep the JPGs.',
    faq: [
      { q: 'Which quality should I use for a website?', a: '75 to 85% suits most photos. Compare a face or a leafy area with the original before you convert a whole gallery.' },
      { q: 'Why do my files end in .png?', a: 'Your browser cannot write WebP, so the tool saved a lossless PNG and says so under the preview. Try another browser on a computer or Android phone.' },
    ],
  },
  'png-to-webp': {
    about:
      'Shrinks logos, screenshots and cut-out product photos for the web while the transparent parts stay transparent. The saving is largest for photos that were stored as PNG. Quality starts at 90%, which is lossy, so look closely at thin lines and small text. At 100% you will not see a difference, but the file grows. Simple flat icons can already be tiny as PNG, so compare the sizes in the list before you replace them.',
    faq: [
      { q: 'Does WebP keep the transparent background?', a: 'Yes, including soft edges and shadows. You can check it on the checkerboard in the preview.' },
      { q: 'Can I use WebP in Word, email or on a visiting card?', a: 'PNG is safer there. Mail programs, older office versions and print shops do not always accept WebP.' },
    ],
  },
  'webp-to-jpg': {
    about:
      'Images saved from websites often arrive as .webp, and then a photo app, printer or upload form refuses them. This turns them into ordinary JPG files at 92% quality. Parts that were transparent are filled with white unless you choose another colour. From an animated WebP you get one still picture. Load many files together if you saved a whole set, and the ZIP keeps their names.',
    faq: [
      { q: 'Why do my saved pictures have the ending .webp?', a: 'Websites use the format because it loads faster, and the browser saves exactly the file the site sent.' },
      { q: 'Can I just rename .webp to .jpg?', a: 'Some programs will open it, but the data inside is still WebP and strict upload forms will reject it. Convert the file to be safe.' },
    ],
  },
  'webp-to-png': {
    about:
      'Choose PNG over JPG when the WebP has a transparent background, for example a sticker or a logo, or when you want to edit it further. Every pixel is copied exactly, so no quality is lost in this step, but the file will often be several times larger. Stickers from chat apps are usually 512 × 512 px and convert at that size. An animated sticker gives one still frame.',
    faq: [
      { q: 'Does the background stay transparent?', a: 'Yes. If you see a checkerboard behind the image in the preview, that area is transparent in the PNG as well.' },
      { q: 'How can I keep the animation?', a: 'PNG holds a single picture. Convert an animated WebP to GIF instead, using the tool made for that.' },
    ],
  },
  'avif-to-jpg': {
    about:
      'AVIF files are small but still unknown to many photo apps, printers and forms. This page lets your browser open them and saves plain JPG copies at 92% quality. If a file will not load, your browser is too old to read AVIF, so update it or try another one. Transparent parts become white or a colour you choose. The JPG will be larger than the AVIF, which is normal for the older format.',
    faq: [
      { q: 'Where do AVIF files come from?', a: 'Mostly from websites that serve images in this format to save data, and from some newer cameras and phones. Saving such a picture gives you the .avif file.' },
      { q: 'Is quality lost when I convert?', a: 'A little, as with every JPG. At 92% it is hard to see. Use AVIF to PNG if you plan to edit the picture.' },
    ],
  },
  'avif-to-png': {
    about:
      'Opens AVIF pictures and stores them as PNG with transparency and every pixel kept as your browser decoded it. Pick this route for logos, illustrations and images you want to edit, and AVIF to JPG for photos you only want to share. File size jumps: an AVIF of 100 KB can turn into a PNG of 1 MB or more, since PNG does not discard anything. Animated AVIF files give a single frame.',
    faq: [
      { q: 'Are HDR or 10-bit colours kept?', a: 'No. The picture is saved with standard 8-bit colour, so very bright HDR highlights are reduced to a normal range.' },
      { q: 'The AVIF does not open here. What can I do?', a: 'The browser does the decoding, so an old version may fail. Update the browser or try a different one, then load the file again.' },
    ],
  },
  'bmp-to-png': {
    about:
      'BMP files come from old Windows programs, scanners and lab or factory devices, and they are huge because nothing is compressed. PNG keeps the identical pixels in far less space: screenshots and drawings shrink the most, noisy photos the least. After converting, the picture opens on phones and websites, which often refuse BMP. You can drop a whole archive folder and compare the sizes in the list.',
    faq: [
      { q: 'Is anything lost in the conversion?', a: 'No pixels change, since PNG is lossless. Only extra details in the file header, such as a print resolution, are not carried over.' },
      { q: 'Should I choose PNG or JPG for scanned pages?', a: 'PNG for text and line drawings, because the letters stay sharp. For scanned photos, JPG gives a much smaller file.' },
    ],
  },
  'gif-to-png': {
    about:
      'Takes the first picture of a GIF and saves it as PNG with its transparency. Good for old web graphics, buttons and logos that only exist as GIF, or for a still preview of an animation. GIF is limited to 256 colours, and those missing colours do not come back, so the PNG looks just like the GIF. The gain is a format that editors handle better and that can be edited further in full colour.',
    faq: [
      { q: 'How do I get another frame, not the first?', a: 'Use the GIF frame extractor. It lists every frame and lets you download only the ones you tick.' },
      { q: 'Why are the edges of my logo jagged?', a: 'In a GIF, a pixel is either fully visible or fully transparent, so soft edges were lost when it was made. The PNG copies them as they are.' },
    ],
  },
  'heic-to-jpg': {
    about:
      'iPhones save photos as HEIC, which many Windows programs, websites and online forms cannot open. Drop the .heic files here and get JPGs at full size and 92% quality, one at a time or as a ZIP. The first photo takes a moment, because a decoder of about 1 MB is loaded. Location and camera data are not copied into the JPG. For a Live Photo you get the still picture, not the short video.',
    steps: [
      'Drop the .heic files, or tap to choose them from your phone.',
      'Wait for the preview. The first photo takes longest.',
      'Lower Quality if you need smaller files.',
      'Download one JPG, or all of them as a ZIP.',
    ],
    faq: [
      { q: 'How do I make my iPhone take JPG photos?', a: 'Open Settings, then Camera, then Formats, and choose Most Compatible. New photos are then saved as JPG, while old ones stay HEIC.' },
      { q: 'Why is the JPG bigger than the HEIC?', a: 'HEIC compresses better, so the same photo needs more space as JPG. Set Quality to 75 or 80% to bring the size down.' },
      { q: 'Will I lose the date and place of the photo?', a: 'Yes, the new file has no EXIF data, so photo apps may sort it by the day you converted it. Keep the originals if dates matter to you.' },
    ],
  },
  'heic-to-png': {
    about:
      'Stores iPhone photos as PNG without further loss, which makes sense if you will retouch, print or cut out the subject. For sharing or uploading, HEIC to JPG is the better page: a 12-megapixel photo can easily pass 15 MB as PNG. The decoder loads with the first file, and big photos take a few seconds each on a phone. Camera data and location are left out of the new file.',
    faq: [
      { q: 'Is PNG better quality than JPG for iPhone photos?', a: 'Only slightly. HEIC itself is lossy, and PNG just avoids a second loss. You will not see the difference unless you edit the photo heavily.' },
      { q: 'The conversion stops or the page reloads on my phone. Why?', a: 'Large PNG files need a lot of memory. Convert a few photos at a time, or choose JPG.' },
    ],
  },
  'ico-to-png': {
    about:
      'An icon file usually holds the same icon at several sizes. This tool unpacks .ico and .cur files and lists each picture with its size, colour depth and how it was stored, so you can save the 256 px version for a slide or all of them for editing. Download largest of each gives one file per icon. Nothing is enlarged: if the biggest picture inside is 48 px, that is all there is.',
    steps: [
      'Drop one or more .ico or .cur files.',
      'Look at the table to see every size found inside.',
      'Press PNG next to a picture, Download largest of each, or Download all as ZIP.',
    ],
    faq: [
      { q: 'How do I get the icon out of an .exe file or a website?', a: 'This page reads .ico and .cur files only. For a website, try its address followed by /favicon.ico and save that file.' },
      { q: 'Why does the icon look tiny?', a: 'Older icons contain only 16 and 32 px pictures. Enlarge the PNG with the Crisp pixels method of the upscaler if you need it bigger.' },
    ],
  },
  'image-to-base64': {
    about:
      'Writes an image as text so that it can live inside HTML, CSS, JSON or an email template without a separate file. Copy it as a data URI, bare Base64, a CSS rule, an img tag, Markdown or JSON. The text is about a third longer than the file: a 30 KB icon turns into roughly 40 KB. That is fine for small icons but slow for photos, and a warning appears above 100 KB. Converting to WebP first helps.',
    steps: [
      'Drop one image. The original file is encoded byte for byte.',
      'If it is large, change Encode to WebP or JPG and set a maximum width.',
      'Pick the output you need: Data URI, Base64 only, CSS, HTML, Markdown or JSON.',
      'Press Copy, or download it as a text file.',
    ],
    faq: [
      { q: 'What is the difference between Data URI and Base64 only?', a: 'The data URI starts with data:image/png;base64, and works directly in a browser. APIs often want only the part after the comma, which is the Base64 only tab.' },
      { q: 'Why is my SVG not in Base64?', a: 'SVG is text already, so it is URL-encoded by default, which is shorter. Switch SVG encoding to Base64 if a program needs that.' },
      { q: 'Does Base64 hide or protect the image?', a: 'No. Anyone can turn it back into the picture in a second. It is a way of writing data, not encryption.' },
    ],
  },
  'svg-to-png': {
    about:
      'SVG drawings have no fixed pixel size, so you decide how large the PNG should be: a scale from 0.5× to 8×, or an exact width or height such as 1024 px. The picture is drawn fresh at that size and stays sharp, unlike a small PNG that you enlarge later. The background is transparent unless you choose a colour. You can also paste SVG code. Fonts and images that the file only links to are not loaded.',
    faq: [
      { q: 'Why does the text look different in the PNG?', a: 'The SVG names a font that your device does not have, so another is used. Convert text to paths in your drawing program and export the SVG again.' },
      { q: 'What size should I export a logo at?', a: 'For web pages, twice the size it is shown at. For print, multiply the width in inches by 300: a 3 inch logo needs 900 px.' },
      { q: 'Part of my picture is missing. Why?', a: 'The SVG probably points to an external image or style sheet. Embed those in the file and try again.' },
    ],
  },
  'gif-frames': {
    title: 'GIF to Frames: Split GIF into Images',
    about:
      'Opens an animated GIF, plays it and lists every frame with its delay, plus the total length and speed. Tick the frames you want, or use Every 2nd to thin them out, and save them as PNG, WebP or JPG. Full frames look exactly like the animation; Raw frame patches are the changed pieces that the file really stores. The same frames can go onto one sprite sheet for a game or a CSS animation.',
    steps: [
      'Drop an animated GIF.',
      'Step through it with the player and tick the frames to keep.',
      'Choose Full frames or Raw frame patches and the image format.',
      'Press Download selected frames, or Download sprite sheet.',
    ],
    faq: [
      { q: 'How do I save just one good frame?', a: 'Press None, tick that frame and download. A single frame is saved as a picture, without a ZIP.' },
      { q: 'Can I put the frames back into a GIF?', a: 'Yes, with the GIF maker. The frame numbers in the file names keep them in order, and you set the delay again there.' },
      { q: 'Does it work with animated WebP or video?', a: 'No, only with GIF files.' },
    ],
  },

  // ------------------------------------------------------------- backgrounds
  'remove-background': {
    title: 'Remove Plain Background from an Image',
    about:
      'Finds the main colour along the image border and makes it transparent, working inward from the edges. That suits product shots on a sheet, logos and screenshots. Background only leaves matching colours inside the subject alone, so a white shirt button survives; Every matching pixel also clears holes, such as the inside of a cup handle. Raise Tolerance if a shadow remains and lower it if the subject gets eaten. Room or street backgrounds need a different kind of tool.',
    steps: [
      'Drop a photo with a plain, even background.',
      'If the wrong colour was detected, click the background in the preview.',
      'Move Tolerance until the background is gone, then set Edge softness.',
      'Download as PNG, or tick Replace with a solid color first.',
    ],
  },
  'remove-white-background': {
    title: 'Remove White Background from Image',
    about:
      'Made for logos, line drawings, stamps and scans on white. Smart turns white into transparency and keeps soft edges soft, so there is no pale fringe when you place the logo on a dark page. It also makes light grays partly see-through. For photos of real objects use Cut out, which clears only white connected to the border and leaves a white label or shirt inside intact. Raise Whiteness threshold if the paper is slightly gray or yellow.',
    faq: [
      { q: 'My logo has white letters and they vanished. What now?', a: 'Switch the Method to Cut out. White that is enclosed by another colour is then kept.' },
      { q: 'Why is there still a faint gray haze?', a: 'The paper was not pure white, or the JPG has noise. Raise the Whiteness threshold a few percent at a time until the checkerboard is clean.' },
    ],
  },
  'signature-extractor': {
    title: 'Signature to Transparent PNG',
    about:
      'Photograph your signature on white paper and get only the ink, on a transparent background, cropped close. You can place it on a letter, PDF or email footer without a white box around it. Uneven light and soft shadows from your hand are evened out. The ink comes out in solid black unless you pick blue, a custom colour or the original. Ruled paper is a problem, because the lines count as ink. Handle the file with care, as anyone who has it can paste it.',
    steps: [
      'Sign on plain white paper with a dark pen and take a sharp photo from above.',
      'Drop the photo and choose the ink color.',
      'Move Sensitivity until thin strokes are complete and paper specks are gone.',
      'Download the transparent PNG.',
    ],
    faq: [
      { q: 'Exam forms want a JPG signature under a certain KB. Can I use this?', a: 'Most of those forms want dark ink on white paper as a JPG, not a transparent PNG. Crop the photo and use the tool that resizes an image to a KB target.' },
      { q: 'Is a pasted signature picture legally valid?', a: 'That depends on the document and the country. It is an image and not a certified digital signature, so ask the receiver what they accept.' },
      { q: 'Specks appear around my signature. How do I remove them?', a: 'Lower Sensitivity, or crop the photo closer to the signature before loading it.' },
    ],
  },
  'green-screen-remover': {
    about:
      'Keys out a green or blue screen from still photos. The screen colour is read from the border; click it in the preview if the guess is wrong. Raise Similarity until the screen is gone, then add Edge smoothness for hair. Spill suppression takes the green shine off skin and clothes. Save a transparent PNG, or put a colour or your own picture behind the person. Wrinkles and shadows on the cloth are the main cause of leftover patches.',
    steps: [
      'Drop a photo taken in front of a green or blue screen.',
      'Click the screen in the preview if it was not detected, and raise Similarity until it disappears.',
      'Adjust Edge smoothness and Spill suppression around hair and shoulders.',
      'Leave the background transparent, or choose a color or an image, and download.',
    ],
    faq: [
      { q: 'Does it work with video?', a: 'No, only with pictures. You can load several still frames and give them all the same settings.' },
      { q: 'Parts of a green shirt disappear too. How do I stop that?', a: 'Every pixel close to the screen colour is removed, wherever it is. Lower Similarity, or wear a colour that is far from the screen next time.' },
    ],
  },

  // ------------------------------------------------------------- OCR & forms
  'image-to-text': {
    title: 'Image to Text Converter (OCR)',
    about:
      'Reads printed text in a photo or screenshot and gives you words you can copy and edit. Set the language first, and add a second one for mixed pages such as English with Hindi. Coloured boxes on the image show how sure it is: check the yellow and red words, and always check numbers. Printed pages and screenshots work well; handwriting mostly does not. Tables lose their columns and come out as plain lines. The first run downloads the language data.',
    steps: [
      'Drop, choose or paste a picture that contains text. Reading starts at once.',
      'Pick the language, and a second one if the text is mixed.',
      'If words are missing, change Layout or tick Clean up image, then press Extract text.',
      'Compare the marked words with the picture, then copy or save the text.',
    ],
  },
  'passport-photo-maker': {
    title: 'Passport Size Photo Maker (35 × 45 mm)',
    about:
      'Cuts a portrait to an official size, with an oval guide for the head, and prepares a sheet for printing. An Indian 35 × 45 mm photo becomes 413 × 531 px at 300 DPI, and six copies fit on 4 × 6 inch paper with the default gap. A plain wall can be recoloured to white or another colour. Sizes for the US, UK, Schengen, Canada and others are included. Rules on expression, glasses and photo age differ, so check the official page before you submit.',
    steps: [
      'Drop a portrait taken in even light against a plain wall.',
      'Choose the photo standard and place the face inside the dashed oval.',
      'If needed, replace the background and adjust brightness.',
      'Download the single photo, or a print sheet to print at 100% size.',
    ],
  },
  'image-resizer-kb': {
    title: 'Compress Image to 20 KB, 50 KB or 100 KB',
    about:
      'Exam, job and government portals often reject a photo that is a few KB too large. Enter the limit, or tap one of the common targets, and the photo is saved at or just below it. If the notice also gives a pixel size, choose Exact width × height and type it, for example 200 × 230. Crop the photo well first, since a head that fills the frame survives heavy compression better. Very small targets such as 10 KB always look a little soft.',
    steps: [
      'Drop your photo or signature.',
      'Tap a common target such as 20 KB, 50 KB or 100 KB, or type your own.',
      'If the form names a pixel size, set Dimensions to Exact width × height.',
      'Check the final KB and pixels under the preview, then download the JPG.',
    ],
  },
} satisfies SeoFile;
