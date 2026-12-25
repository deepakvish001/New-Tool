import type { SeoFile } from './types';

export default {
  // ------------------------------------------------------------- image makers
  'social-image-maker': {
    faq: [
      { q: 'Can I design once and use it for several platforms?', a: 'Yes. Change the Size after you finish. The template text is arranged again for the new shape and your wording stays, but check photos and extra layers, because their position may need a nudge.' },
      { q: 'What do the red and blue frames in the preview mean?', a: 'Red marks places the app covers, such as a profile photo or a caption. The dashed blue frame shows where text is safe. Neither is part of the downloaded file.' },
      { q: 'Can I save a design and edit it later?', a: 'No, the design lives only in this open page. Download the picture before you close it, and keep the text somewhere if you plan a series.' },
    ],
  },
  'instagram-post-image': {
    about:
      'Makes a 1080 × 1080 px picture for a square post. Pick one of eight templates, such as a bold headline, a quote, an event or a big number, then replace the text and set a colour, gradient or your own photo behind it. If you use a photo, raise the darken overlay until the words stand out. The profile grid shows a taller 3:4 cut from the middle, so keep text out of the left and right strips marked by the guide.',
  },
  'instagram-story-image': {
    about:
      'Builds an upright 1080 × 1920 px picture for stories and Reels covers. It opens with an event layout: date, title and a line of details. Red bands show where the profile name and reply bar cover the picture, so text placed between them stays visible. Leave room there for stickers you add in the app, such as a poll or a link. Large, short text works best, since viewers tap on after a few seconds.',
  },
  'x-post-image': {
    title: 'Twitter Post Image Maker (1600 × 900)',
    about:
      'Creates a 1600 × 900 px picture, a 16:9 shape that suits a single image in the timeline. It starts with an announcement layout: a short label, a headline and a button-style line. Swap the texts, add your logo with Image / logo, and choose a gradient or a photo. Most people see the post small on a phone, so aim for a headline of six to eight words and check that you can read it when the preview is only a few centimetres wide.',
    faq: [
      { q: 'What size should an image for X (Twitter) be?', a: '1600 × 900 px works well for one landscape picture. Square and portrait images are possible too, but a post with several pictures shows each one cropped.' },
      { q: 'PNG or JPG for a post?', a: 'PNG for text and flat colours, JPG when a photo fills the picture. If the PNG is several MB, take the JPG, because the app compresses large files anyway.' },
    ],
  },
  'x-header-image': {
    title: 'Twitter Header Maker (1500 × 500)',
    about:
      'Designs the wide 1500 × 500 px picture at the top of a profile on X. The guide marks the lower left corner, where your round profile photo sits on top, and a middle band that stays visible on all screens. Put your name, job or link in the centre or to the right. The page opens with a light, minimal layout with a short line of text and a web address. A calm photo with one line reads better here than a list of services.',
    faq: [
      { q: 'Why is my header cut off at the top and bottom?', a: 'The app crops the picture differently on phones and desktops. Keep text and logos about 60 px away from the upper and lower edges, inside the dashed frame.' },
      { q: 'My header looks blurry after uploading. What helps?', a: 'Upload the file at 1500 × 500 px without resizing it first. Use PNG for flat colours and text, and start from a large photo if you use one as background.' },
    ],
  },
  'linkedin-post-image': {
    about:
      'Makes a 1200 × 627 px picture, the landscape shape used for LinkedIn posts and for the preview of a shared link. Use it for a job opening, an event, a new article or a key number from a report. The Announcement layout is loaded first; Big number and Quote fit this network well too. Work readers often scroll on a phone, so keep the Size of the small line at 36 or more and let the post text carry the details.',
    faq: [
      { q: 'Can I make a square or portrait picture for LinkedIn?', a: 'This page is fixed to 1200 × 627. Open the social media image maker and choose the LinkedIn square size, 1080 × 1080, which fills more of a phone screen.' },
      { q: 'How do I use the picture as a link preview?', a: 'Upload it to your website and name it in the og:image tag of the page. The Open Graph image maker writes that tag for you.' },
    ],
  },
  'linkedin-banner-image': {
    about:
      'The banner behind your LinkedIn profile is very wide, 1584 × 396 px, and your photo hides a large part of its lower left side. The guide shows that area and a frame to the right where text is safe; template text is placed there for you. Say what you do in one line, for example Chartered accountant for small businesses in Pune, and add a logo or an address. On phones the photo covers even more, so check your profile there too.',
    faq: [
      { q: 'What size is a LinkedIn profile banner?', a: 'A personal profile uses 1584 × 396 px, a 4:1 shape. Company pages use a different, flatter cover, so do not reuse this file there without checking.' },
      { q: 'What should I write on it?', a: 'What you offer, for whom, and one way to reach you. Job seekers can name the role they want and two or three main skills.' },
    ],
  },
  'youtube-thumbnail-image': {
    about:
      'Makes a 1280 × 720 px cover for a video. Load a still from the video as background, add three to five large words and, if you like, a cut-out PNG of your face as a layer. The red box in the lower right marks where the video length covers the picture. Viewers mostly see it at the size of a matchbox, so use the Heavy font, strong contrast and one clear subject. The title already sits below, so do not repeat it.',
  },
  'youtube-banner-image': {
    title: 'YouTube Channel Banner Maker',
    about:
      'Channel art has to work on a TV, a laptop and a phone from one 2560 × 1440 px file. The guides show the strip for desktops, the narrower one for tablets and the 1546 × 423 px centre that every device displays. Your channel name, topic and upload days belong in that centre, while the rest should be plain background or texture. If the PNG is too heavy for the upload, save as JPG, which is far smaller for photos and gradients.',
  },
  'og-image-maker': {
    title: 'OG Image Generator (1200 × 630)',
    about:
      'When someone shares your page in a chat or on a social network, this is the picture that appears above the link. Design it at 1200 × 630 px, download it, upload it to your site and enter its address below the editor. The tool then writes the Open Graph and Twitter card tags to paste into the head of the page, with your headline as the title. If an old picture still shows, the network has cached it.',
  },
  'profile-picture-maker': {
    title: 'Profile Picture Maker (Round, with Ring)',
    about:
      'Cuts your photo to a circle, squircle, rounded square or square and can add a ring in one colour or a gradient, like the frame around a story. Drag the photo to centre your face and use Zoom until it fills most of the shape. Small previews at 128, 64 and 40 px show how you will look in a comment list, where a full-body shot turns into a dot. Apps that round photos themselves can shave off a thin ring, so make it 4% or wider.',
    steps: [
      'Drop a photo in which your face is clear and well lit.',
      'Drag it into place, then set Zoom and Rotate.',
      'Choose the shape, ring, ring colors and background.',
      'Pick a size from 256 to 2048 px and a format, then download.',
    ],
    faq: [
      { q: 'Which size should I download?', a: '800 × 800 px, the preset, is enough for the usual apps. Take 1024 or more if the photo will also be printed or used on a website.' },
      { q: 'How do I get transparent corners?', a: 'Save as PNG or WebP. JPG has no transparency, so the corners are filled with your background color.' },
      { q: 'Can it change the background behind me?', a: 'Not by itself. Load a PNG in which the background is already removed, then set any color with Background.' },
    ],
  },
  'social-image-resizer': {
    title: 'Resize Photo for Instagram and Social Media',
    about:
      'Load one photo and get it in up to 17 sizes for Instagram, X, LinkedIn, YouTube, Facebook, Pinterest, TikTok and link previews. Click the most important spot, usually a face, and each crop keeps it in view as far as the shape allows. For a group photo that must not be cut, choose Fit + color, which adds bars, or Fit + blur, which fills the space with a copy of the photo. Untick the sizes you do not need and take the rest as a ZIP.',
    steps: [
      'Drop one photo.',
      'Click or drag on it to set the focal point that must stay in the frame.',
      'Choose Crop to fill, Fit + blur or Fit + color, and tick the sizes you need.',
      'Check each result with the safe-area guides, then download one or all as a ZIP.',
    ],
    faq: [
      { q: 'How do I post a landscape photo in a story without cropping?', a: 'Choose Fit + blur or Fit + color. The whole photo sits in the middle of the 1080 × 1920 px picture, with the space above and below filled.' },
      { q: 'Are the coloured guide lines in the downloaded files?', a: 'No, they are only drawn on the small previews. You can also hide them with Show safe-area guides.' },
      { q: 'Why does the YouTube banner look soft?', a: 'It is 2560 px wide, so a smaller photo has to be enlarged. Use the original from your camera and not a copy from a chat.' },
    ],
  },

  // ------------------------------------------------------------- text tools
  'caption-formatter': {
    title: 'Instagram Line Break and Caption Formatter',
    about:
      'Blank lines in a caption can vanish when you post, often because of a stray space at the end of a line. This tool strips those spaces and puts an invisible character on each empty line, so your paragraphs stay apart. It can also gather all hashtags in a block at the end or in a separate first comment, and remove repeats. A hashtag used as a word in a sentence is moved too, which leaves a hole, so choose Leave where they are in that case.',
    steps: [
      'Paste your caption in place of the sample.',
      'Choose how blank lines are kept. The invisible character is the usual choice.',
      'Decide what happens to hashtags: leave, move to the end, first comment or remove.',
      'Check the character count, copy the result and paste it into the app.',
    ],
    faq: [
      { q: 'Does the 2,200 character limit include hashtags?', a: 'Yes, everything in the caption counts, including spaces and the invisible characters. The counter under the text shows how many are left.' },
      { q: 'How many hashtags should I keep?', a: 'Instagram limits posts and reels to five. With the switch on, the first five are kept and the rest are left out, so put the tags that describe the post best at the front, or untick it to keep all of them.' },
      { q: 'I see a strange box on the empty lines. Why?', a: 'A few older phones cannot draw the invisible character. Switch to the Hangul filler, or to a single dot, which shows up the same everywhere.' },
    ],
  },
  'line-break-formatter': {
    title: 'Line Breaks for Instagram and LinkedIn',
    about:
      'Repairs the spacing of a text before you post it. You can keep your own line breaks, force one blank line between paragraphs, add a blank line after every line, or join text copied from a PDF into one paragraph. Blank lines get an invisible character so that apps do not swallow them. Each line can also start with a bullet, arrow, check mark or number.',
    faq: [
      { q: 'How do I fix text from a PDF that breaks in the middle of sentences?', a: 'Choose Remove line breaks. All lines are joined into one paragraph, so handle each paragraph separately if you want to keep them apart.' },
      { q: 'Can the invisible character cause trouble?', a: 'It counts as one character per blank line, and it stays if you later copy the post into a document. For normal documents set the option to Nothing.' },
      { q: 'What is the difference from the caption formatter?', a: 'That one also sorts hashtags and counts against the Instagram limit. This one is only about lines, lists and spacing, for any app.' },
    ],
  },
  'hashtag-formatter': {
    title: 'Text to Hashtags Converter',
    about:
      'Write phrases separated by commas or on new lines, and each one becomes a hashtag: street food, mumbai rains turns into #StreetFood #MumbaiRains. Spaces and punctuation are dropped, since a hashtag ends at the first one. Capital letters at each word start make long tags easier to read and help screen readers. Short forms typed in capitals stay that way: UPSC exam gives #UPSCExam, while upsc exam gives #UpscExam. Hindi and other scripts work too.',
    steps: [
      'Type or paste phrases, one per line or with commas between them.',
      'Choose a style such as #CamelCase or #lowercase.',
      'Pick Each phrase or Each word, and how the tags are separated.',
      'Copy the hashtags into your post.',
    ],
    faq: [
      { q: 'Does it suggest popular hashtags?', a: 'No. It only formats the words you give it. To see how much a tag is used, search for it inside the app.' },
      { q: 'Do capital letters change where a hashtag leads?', a: 'No, #StreetFood and #streetfood open the same page. That is why the tool treats them as duplicates and keeps only the first.' },
      { q: 'Why was one of my entries left out?', a: 'It was a repeat, had no letters (a tag cannot be numbers only), or came after the maximum of 30. You can change that maximum.' },
    ],
  },
  'thread-splitter': {
    title: 'Tweet Thread Maker: Split Long Text',
    about:
      'Paste an article or a long note and it is cut into posts that fit the limit: 280 for X, 500 for Threads and Mastodon, 300 for Bluesky, or your own number. Cuts fall between sentences where possible, and a single long sentence is split between words. Numbers like 2/7 are counted within the limit. On X a link counts as 23 characters and most emoji as two. Your text is remembered in this browser, so clear it on a shared computer.',
    steps: [
      'Paste your long text in place of the sample.',
      'Choose the platform or a custom limit.',
      'Set the numbering style and its position.',
      'Copy the posts one by one, and publish each as a reply to the one before.',
    ],
    faq: [
      { q: 'How can I force a break at a certain point?', a: 'There is no manual break. Paragraphs are filled up to the limit, so shorten or lengthen the text before that point, or split the text and run the parts separately with numbering off.' },
      { q: 'Can it post the thread for me?', a: 'No. It has no access to your account. Copy each post into the app yourself.' },
      { q: 'Should I use 1/ or 1/7?', a: '1/7 tells readers how long it will be. Use 1/ if you may add more posts later, since the total would then be wrong.' },
    ],
  },
  'hashtag-counter': {
    about:
      'Paste a caption or a list of tags to see how many hashtags it holds, which ones repeat and how many characters they use. Upper and lower case count as the same tag. Below, two boxes give you the unique tags and your caption without the repeats. The platform check compares your number with each platform’s limit or common advice: Instagram takes five tags per post, and YouTube ignores all of them when there are more than 60. Limits change, so look in the app when it matters.',
    steps: [
      'Paste your caption or hashtag list into the box.',
      'Look at the totals and at the highlighted tags, which appear more than once.',
      'Compare the count with the advice for the platform you post on.',
      'Copy the unique hashtags or the cleaned caption.',
    ],
    faq: [
      { q: 'Why is #2026 not counted?', a: 'A hashtag needs at least one letter to work, so tags made only of digits are ignored. #Diwali2026 is counted.' },
      { q: 'Do hashtags in the first comment count too?', a: 'Not here unless you paste them as well. Add the comment text below the caption to check both together.' },
    ],
  },

  // ------------------------------------------------------------- links
  'whatsapp-link-generator': {
    title: 'WhatsApp Link Generator with QR Code',
    about:
      'Makes a wa.me link that opens a chat with your number, so customers do not have to save it first. Choose the country code, type the number without the leading zero, and add a first message such as I want to order from the menu. You also get a QR code for a counter, bill or poster, as PNG or SVG. Example: 98765 43210 in India gives wa.me/919876543210. Your last entry is kept in this browser.',
    steps: [
      'Pick the country code and enter the phone number.',
      'Write the message people will find ready in their chat box, or leave it empty.',
      'Press Open link to test it on your own phone.',
      'Copy the link or the HTML code, or download the QR code.',
    ],
    faq: [
      { q: 'Can people see my phone number?', a: 'Yes. It is part of the link and appears in the chat. Use a business number if you do not want to share your private one.' },
      { q: 'The link says the number is not on WhatsApp. What is wrong?', a: 'Usually the country code is missing or doubled, or a zero was left in front. Enter the local number only, or paste it in full starting with +.' },
      { q: 'Does the QR code expire?', a: 'No. It holds the plain link, so it works as long as the number is active on WhatsApp. If you change the number or message, print a new code.' },
    ],
  },
  'youtube-timestamp-link': {
    title: 'YouTube Link at a Specific Time',
    about:
      'Skip the long intro and send people straight to the right moment. Paste a video link, set hours, minutes and seconds or type a time like 1:30, 90 or 1m30s, and copy a short link, a full link or embed code that starts there. 1:30 becomes ?t=90. The second part turns a chapter list into clickable links, useful for lecture notes: one line per chapter, such as 4:10 Building the layout, copied as text or Markdown.',
    steps: [
      'Paste the YouTube link.',
      'Set the start time with the number boxes, or type it.',
      'Copy the short, full, embed or iframe version.',
      'For chapters, paste lines like 1:25 Topic and copy the list of links.',
    ],
    faq: [
      { q: 'Can I also set an end time?', a: 'No, only a start. Normal YouTube links have no way to stop at a given moment.' },
      { q: 'Does this work for Shorts and live streams?', a: 'Links to Shorts and live videos are accepted. For a stream that is still running, the start time may be ignored.' },
      { q: 'How do I add chapters to my own video?', a: 'Write the times and titles in the video description, starting with 0:00, with at least three chapters. This tool makes links to share and does not change the video.' },
    ],
  },
  'youtube-thumbnail-downloader': {
    about:
      'Paste a video or Shorts link and see its cover picture in five sizes, from 120 × 90 up to 1280 × 720 px. Older or low-resolution videos often lack the largest one, and it is then marked as not available. The medium size and the largest are true 16:9; the 480 × 360 and 640 × 480 versions have black bars. If a download is blocked, the picture opens in a new tab, where you can save it with a long press or right click.',
    steps: [
      'Paste the link of a video, Short or live stream.',
      'Wait for the five sizes to load. Missing ones are grayed out.',
      'Press Download under the size you want, or Open to see it alone.',
    ],
  },
} satisfies SeoFile;
