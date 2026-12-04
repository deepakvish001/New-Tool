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
      background_color: '#0c0c11',
      theme_color: SITE.themeColor,
      icons: [
        { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
      shortcuts: [
        { name: 'Search tools', url: '/all-tools/' },
        { name: 'Favorites', url: '/favorites/' },
      ],
    }),
    { headers: { 'Content-Type': 'application/manifest+json' } },
  );
