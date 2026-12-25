import type { APIRoute } from 'astro';
import { SITE } from '../site.config';
export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      name: `${SITE.name} – Free Online Tools`,
      short_name: SITE.name,
      description: SITE.description,
      start_url: '/',
      scope: '/',
      display: 'standalone',
      background_color: '#fafbfa',
      theme_color: SITE.themeColor,
      icons: [
        { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
      // Android: "Share to Tuloza" from the gallery, WhatsApp, a file manager... Handled in public/sw.js.
      share_target: {
        action: '/share/',
        method: 'POST',
        enctype: 'multipart/form-data',
        params: {
          title: 'title',
          text: 'text',
          url: 'url',
          files: [{ name: 'files', accept: ['image/*', 'application/pdf', 'audio/*', 'video/*', 'text/*', 'application/json', 'application/zip', '.csv', '.docx', '.xlsx', '.pptx', '.heic'] }],
        },
      },
      // Desktop: "Open with Tuloza".
      file_handlers: [
        { action: '/', accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp', '.heic'], 'application/pdf': ['.pdf'], 'text/csv': ['.csv'], 'application/json': ['.json'] } },
      ],
      shortcuts: [
        { name: 'Search tools', url: '/all-tools/' },
        { name: 'Favorites', url: '/favorites/' },
      ],
    }),
    { headers: { 'Content-Type': 'application/manifest+json' } },
  );
