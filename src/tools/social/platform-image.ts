import type { ToolMount } from '../types';
import { h, panel, input, field, setChildren } from '../../lib/ui';
import { codePanel } from '../design/_css';
import { mountEditor } from './_editor';

const make =
  (size: string, slug: string, template: string): ToolMount =>
  (root, ctx) => {
    mountEditor(root, { ctx, slug, size, template });
  };

/** Open Graph maker: same editor plus ready-to-paste meta tags. */
const og: ToolMount = (root, ctx) => {
  mountEditor(root, {
    ctx,
    slug: 'og-image',
    size: 'og',
    template: 'announce',
    extra: (api) => {
      const url = input({ value: 'https://example.com/og-image.png', mono: true });
      const page = input({ value: 'https://example.com/blog/my-post', mono: true });
      const desc = input({ value: 'A short summary of the page, about 150 characters.' });
      const code = codePanel('Meta tags');
      const box = h('div', { class: 'tk-col' });
      const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      const update = () => {
        const s = api.size();
        const title = esc(api.headline().replace(/\s+/g, ' ').trim() || 'Page title');
        code.update([
          {
            label: 'HTML',
            code: `<meta property="og:title" content="${title}">\n<meta property="og:description" content="${esc(desc.value)}">\n<meta property="og:url" content="${esc(page.value)}">\n<meta property="og:image" content="${esc(url.value)}">\n<meta property="og:image:width" content="${s.w}">\n<meta property="og:image:height" content="${s.h}">\n<meta property="og:type" content="website">\n<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:title" content="${title}">\n<meta name="twitter:description" content="${esc(desc.value)}">\n<meta name="twitter:image" content="${esc(url.value)}">`,
            filename: '',
            plain: true,
          },
        ]);
      };
      for (const i of [url, page, desc]) i.addEventListener('input', update);
      setChildren(box, panel('Where will the image live?', h('div', { class: 'tk-col' }, field('Image URL (after you upload it to your site)', url), field('Page URL', page), field('Description', desc), h('div', { class: 'tk-hint' }, 'The title comes from your headline layer. Click “Copy” to refresh it after editing.'))), code.el);
      update();
      code.el.addEventListener('pointerdown', update, true);
      return box;
    },
  });
};

export default {
  'instagram-post-image': make('ig-square', 'instagram-post', 'headline'),
  'instagram-story-image': make('ig-story', 'instagram-story', 'event'),
  'x-post-image': make('x-post', 'x-post', 'announce'),
  'x-header-image': make('x-header', 'x-header', 'minimal'),
  'linkedin-post-image': make('li-post', 'linkedin-post', 'announce'),
  'linkedin-banner-image': make('li-banner', 'linkedin-banner', 'minimal'),
  'youtube-thumbnail-image': make('yt-thumb', 'youtube-thumbnail', 'photo'),
  'youtube-banner-image': make('yt-banner', 'youtube-banner', 'headline'),
  'og-image-maker': og,
} satisfies Record<string, ToolMount>;
