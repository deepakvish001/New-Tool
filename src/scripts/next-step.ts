/** After a tool saves a file, offer to continue with that file in another tool. */
import { saveHandoff } from '../lib/storage';
import { kindOf } from '../lib/kinds';
import { loadIndex } from './search';

const NEXT: Record<string, string[]> = {
  pdf: ['pdf-compress', 'pdf-merge', 'pdf-sign', 'pdf-to-word', 'pdf-protect', 'pdf-page-numbers', 'pdf-watermark', 'pdf-to-images', 'pdf-organizer'],
  image: ['image-resizer-kb', 'image-compress', 'image-crop', 'images-to-pdf', 'ai-background-remover', 'image-watermark', 'photo-editor', 'image-convert'],
  csv: ['csv-studio', 'csv-to-excel', 'csv-to-json', 'csv-cleaner'],
  xlsx: ['excel-to-csv', 'excel-to-pdf', 'excel-viewer'],
  json: ['json-formatter', 'json-to-csv', 'json-to-excel'],
  audio: ['audio-trimmer', 'audio-to-mp3', 'normalize-audio', 'audio-joiner'],
  video: ['video-compress', 'video-to-gif', 'video-trim', 'extract-audio'],
  zip: ['zip-tool', 'zip-browser'],
  text: ['text-to-pdf', 'word-counter', 'find-replace'],
};

export function watchOutput(box: HTMLElement, slug: string, prefix = '/tools/') {
  let files: File[] = [];
  addEventListener('tn:output', async (e) => {
    files = (e as CustomEvent<File[]>).detail;
    const kind = kindOf(files[0]).find((k) => NEXT[k]);
    if (!kind) return;
    const idx = await loadIndex();
    const list = NEXT[kind].filter((s) => s !== slug && idx.bySlug[s]).slice(0, 6);
    const label = box.querySelector<HTMLElement>('[data-next-label]')!;
    label.textContent = (files.length === 1 ? box.dataset.one! : box.dataset.many!).replace('{f}', files.length === 1 ? files[0].name : String(files.length));
    const names: Record<string, string> = JSON.parse(box.dataset.names || '{}');
    box.querySelector('[data-next-list]')!.replaceChildren(
      ...list.map((s) => {
        const a = document.createElement('a');
        a.className = 'chip';
        a.href = (names[s] ? prefix : '/tools/') + s + '/';
        a.textContent = names[s] ?? idx.bySlug[s].name;
        a.addEventListener('click', async (ev) => {
          ev.preventDefault();
          await saveHandoff(files).catch(() => {}); // no storage: the tool still opens, without the file
          location.href = a.getAttribute('href') + '?handoff=1';
        });
        return a;
      }),
    );
    box.hidden = false;
  });
}
