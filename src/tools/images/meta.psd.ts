import { defineTools } from '../define';

export default defineTools('images', [
  {
    slug: 'psd-viewer', isNew: true, featured: true, also: ['design'], accepts: ['psd'],
    name: 'PSD Viewer', icon: 'layers',
    title: 'PSD Viewer Online: Open PSD, Save as PNG or PDF',
    description: 'Open Photoshop PSD and PSB files without Photoshop, show and hide layers, copy texts, and save as PNG, JPG, PDF or single layers.',
    keywords: [
      'psd viewer', 'psd viewer online', 'open psd', 'psd file opener', 'psd to png', 'psd to jpg', 'psd to pdf', 'psd converter', 'psb viewer', 'psb file', 'photoshop file viewer', 'open psd without photoshop', 'psd reader', 'psd layers', 'extract layers from psd', 'psd layers to png', 'psd text copy', 'psd mobile',
      'psd file kaise khole', 'psd file mobile me kaise khole', 'psd ko jpg me kaise badle', 'photoshop file kaise khole', 'psd ko png me badle',
      'पीएसडी फ़ाइल कैसे खोलें', 'PSD को JPG में बदलें', 'फ़ोटोशॉप फ़ाइल खोलें', 'PSD व्यूअर',
    ],
    steps: [
      'Choose a PSD or PSB file.',
      'Look at the picture and tap the eyes to show or hide layers.',
      'Copy texts, or save one layer as PNG.',
      'Save the whole picture as PNG, JPG or PDF, or all layers in a ZIP.',
    ],
    about: 'A PSD holds the layers of a design and usually also a finished picture of all layers together. This tool shows that finished picture first, because it is exactly what Photoshop drew. When you show or hide layers, the tool puts them together itself: with groups, masks, clipping, opacity and all blend modes except Dissolve. It does not draw layer styles such as shadows and strokes, adjustment layers, fill layers with a pattern and smart filters, and it says so when a file uses them. RGB, CMYK, grayscale, indexed and bitmap files with 8, 16 or 32 bits open, and large PSB files as far as the memory allows. CMYK colours are converted by approximation, without the colour profile. The PDF has the size that the file has on paper, with the picture in it, so its text can not be selected.',
    faq: [
      { q: 'How can I open a PSD file without Photoshop?', a: 'Choose it on this page. You see the picture and the list of layers at once, on a phone too. The file is read in your browser and not uploaded.' },
      { q: 'How do I convert PSD to JPG or PNG?', a: 'Open the file, choose PNG or JPG and press "Save the picture". It has the full size of the design. Take PNG if there are transparent places, because JPG turns them white.' },
      { q: 'Can I get the layers out of a PSD?', a: 'Yes. "Every layer as PNG" gives you a ZIP with one transparent picture for every layer, in folders like the groups. For one layer, tap its name and choose "Save as PNG".' },
      { q: 'Can I edit the PSD here?', a: 'No. You can show and hide layers and take things out, but not change the file or save a new PSD. For editing you need Photoshop or a program such as GIMP or Krita, which are free.' },
      { q: 'Why does the picture change when I hide a layer?', a: 'Because the tool then draws the layers itself instead of showing the picture that Photoshop saved. Shadows, strokes and adjustment layers are missing in that drawing. "Back to the finished picture" brings the exact one back.' },
    ],
  },
]);
