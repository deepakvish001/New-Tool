/**
 * Visit counts without cookies (Vercel Web Analytics). What leaves the device: the page address without
 * its query, and two events: the words of a search that found nothing, and a tool request.
 * Files, text typed into tools and tool settings are never part of it.
 */
import { inject, track } from '@vercel/analytics';

const OFF_KEY = 'tn:no-count';
export const countingOff = (): boolean => {
  try {
    if (localStorage.getItem(OFF_KEY) === '1') return true;
  } catch {
    /* storage blocked: fall through */
  }
  return navigator.doNotTrack === '1' || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
};
export function setCounting(on: boolean) {
  if (on) localStorage.removeItem(OFF_KEY);
  else localStorage.setItem(OFF_KEY, '1');
}
const live = () => import.meta.env.PROD && location.protocol === 'https:' && !/^(localhost|127\.)/.test(location.hostname);

let started = false;
function start() {
  if (started) return;
  started = true;
  inject(
    {
      framework: 'astro',
      basePath: import.meta.env.PUBLIC_VERCEL_OBSERVABILITY_BASEPATH,
      // Settings in the address (?set=amount:2500) belong to the visitor.
      beforeSend: (e) => (e.type === 'pageview' && countingOff() ? null : { ...e, url: e.url.split(/[?#]/)[0] }),
    },
    import.meta.env.PUBLIC_VERCEL_OBSERVABILITY_CLIENT_CONFIG,
  );
}
if (live() && !countingOff()) {
  const go = () => ('requestIdleCallback' in window ? requestIdleCallback(start) : setTimeout(start, 1));
  const whenShown = () => (document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true }));
  if ((document as { prerendering?: boolean }).prerendering) document.addEventListener('prerenderingchange', whenShown, { once: true });
  else whenShown();
}

/** Things that could identify someone are not counted: mail addresses, links, long numbers. */
const personal = (s: string) => /@|https?:|www\.|\d[\d\s-]{5,}\d/.test(s);

const sent = new Set<string>();
let timer = 0;
/** A search without a result, reported once the visitor stops typing. */
export function missedSearch(q: string, where: string) {
  clearTimeout(timer);
  const text = q.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 60);
  if (!live() || countingOff() || text.length < 3 || personal(text) || sent.has(text)) return;
  timer = window.setTimeout(() => {
    sent.add(text);
    track('Search without result', { words: text, where });
  }, 1800);
}
export const cancelMissed = () => clearTimeout(timer);

/** Sends a tool request. False when it cannot leave this browser (blocked, or not the live site). */
export async function sendRequest(text: string, lang: string): Promise<boolean> {
  if (!live()) return false;
  start();
  // The visitor pressed Send, so this one goes out even when counting is off.
  const loaded = () => (window as { vai?: boolean }).vai === true;
  for (let i = 0; i < 30 && !loaded(); i++) await new Promise((r) => setTimeout(r, 100));
  if (!loaded()) return false;
  track('Tool request', { text: text.slice(0, 250), lang });
  return true;
}
