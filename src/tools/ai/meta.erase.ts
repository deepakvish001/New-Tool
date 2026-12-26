import { defineTools } from '../define';

export default defineTools('ai', [
  {
    slug: 'object-remover',
    name: 'Object Remover',
    title: 'Remove object from photo free, on your device',
    description: 'Remove a person, text or any unwanted thing from a photo: paint over it and the hole is filled on your own phone or computer.',
    icon: 'eraser',
    accepts: ['image'],
    also: ['images'],
    isNew: true,
    downloads: true,
    keywords: [
      'remove object from photo', 'remove person from photo', 'erase object', 'magic eraser', 'photo eraser', 'cleanup picture', 'inpaint',
      'remove text from image', 'remove unwanted object', 'photo se object hatana', 'photo se aadmi hatana', 'photo se text hatana', 'photo se kuch bhi hataye',
      'फोटो से आदमी हटाना', 'फोटो से चीज़ हटाना', 'फोटो से टेक्स्ट हटाना',
    ],
    steps: [
      'Choose a photo. It is opened in the browser and not sent anywhere.',
      'Paint over the whole thing with the brush, or draw around it with the lasso or the box. Include its shadow.',
      'Press "Remove". The first run downloads the model, about 28 MB. Later runs start at once.',
      'If a trace is left, paint over it and press the button again. Then save the photo as PNG or JPG.',
    ],
    about:
      'The hole is filled by MI-GAN, a small image model made for phones and published under the MIT licence. It draws 512 × 512 pixels at a time, so the tool cuts out the hole with its surroundings, fills that part and puts it back. A photo of 12 megapixels keeps its size, and every pixel outside the paint and its margin stays exactly as it was. For a hole wider than about 230 pixels the model works on a reduced copy, and fine grain is then copied from similar places in the photo. The quick fill is a separate method without a download: it copies matching texture from around the hole. Photos up to 6000 pixels on the longest side are worked on in full size, larger ones are reduced first.',
    faq: [
      { q: 'How do I remove a person from a photo for free?', a: 'Open the photo, paint over the whole person with the shadow, and press "Remove". It costs nothing, needs no account and adds no mark to the photo. It works best when the person stands in front of grass, sand, sky, water, a road or a plain wall.' },
      { q: 'Why does the filled part look strange or blurred?', a: 'The tool can not know what was behind the thing, so it invents something. Large holes, faces, hands, text, tiles, railings and other regular patterns often look wrong. If you cut through a person or a car, the model tries to complete it: paint over all of it. For a big hole, remove one part at a time.' },
      { q: 'Is my photo uploaded?', a: 'No. Only the model is downloaded, once, from huggingface.co and cdn.jsdelivr.net. The photo is worked on by your own phone or computer, and the page sends it nowhere.' },
      { q: 'Does the photo lose quality?', a: 'Not outside the place you painted. The size stays the same, and a PNG keeps all other pixels unchanged. A JPG is saved at 95 percent quality, which changes pixels a little. The saved file no longer has the camera data, such as date and place.' },
      { q: 'Can I use it on any picture from the internet?', a: 'Only when you have the right to change it. A photo belongs to the person who made it, and a name or logo on it shows whose it is. Use this tool for your own photos, or ask the owner for a clean copy.' },
    ],
  },
]);
