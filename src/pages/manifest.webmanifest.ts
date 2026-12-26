import type { APIRoute } from 'astro';
import { SITE } from '../site.config';
const icon = (name: string) => [{ src: `/shortcut-${name}.png`, sizes: '192x192', type: 'image/png' }];
export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      name: `${SITE.name} – Free Online Tools`,
      short_name: SITE.name,
      description: SITE.description,
      id: '/',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      background_color: '#f0f5f8',
      theme_color: SITE.themeColor,
      icons: [
        { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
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
          files: [{ name: 'files', accept: ['image/*', 'application/pdf', 'audio/*', 'video/*', 'text/*', 'application/json', 'application/zip', 'application/vnd.rar', 'application/x-rar-compressed', 'application/x-7z-compressed', 'application/epub+zip', 'application/vnd.ms-excel', '.rar', '.7z', '.epub', '.vcf', '.psd', '.xls', '.csv', '.docx', '.xlsx', '.pptx', '.heic'] }],
        },
      },
      // Desktop: "Open with Tuloza".
      file_handlers: [
        { action: '/', accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp', '.heic'], 'application/pdf': ['.pdf'], 'text/csv': ['.csv'], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'], 'application/vnd.rar': ['.rar'], 'application/x-7z-compressed': ['.7z'], 'application/epub+zip': ['.epub'], 'text/vcard': ['.vcf'], 'application/json': ['.json'] } },
      ],
      // Long press on the app icon. The Android app (android/) has the same four.
      shortcuts: [
        { name: 'Photo to 50 KB', url: '/tools/image-resizer-kb/50kb/', icons: icon('photo') },
        { name: 'Merge PDF', url: '/tools/pdf-merge/', icons: icon('pdf') },
        { name: 'GST calculator', url: '/tools/gst-calculator/', icons: icon('gst') },
        { name: 'Exam form kit', url: '/tools/exam-form-kit/', icons: icon('exam') },
      ],
    }),
    { headers: { 'Content-Type': 'application/manifest+json' } },
  );
