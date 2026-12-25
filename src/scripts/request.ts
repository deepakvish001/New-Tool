/** The "Request a tool" window. */
import { sendRequest } from './metrics';
import { toast } from '../lib/ui';

const WORDS = {
  en: {
    title: 'Request a tool', label: 'What should it do?', hint: 'For example: "split a bill between friends by item". Please leave out names, phone numbers and passwords.',
    send: 'Send', sending: 'Sending…', close: 'Close', done: 'Thank you. Your request has been sent.', short: 'Write a few words about the job.',
    fail: 'It could not be sent. An ad blocker or a lost connection may be in the way. Your text is still here.',
  },
  hi: {
    title: 'नया टूल माँगें', label: 'टूल क्या काम करे?', hint: 'जैसे: “दोस्तों में बिल का हिसाब आइटम के हिसाब से बाँटे”। नाम, फ़ोन नंबर या पासवर्ड न लिखें।',
    send: 'भेजें', sending: 'भेजा जा रहा है…', close: 'बंद करें', done: 'धन्यवाद। आपकी माँग भेज दी गई है।', short: 'काम के बारे में कुछ शब्द लिखें।',
    fail: 'यह भेजी नहीं जा सकी। हो सकता है ऐड ब्लॉकर ने रोका हो या इंटरनेट न हो। आपका लिखा हुआ यहीं है।',
  },
};

export function openRequest(start = '') {
  if (document.querySelector('dialog.request')) return;
  const lang = document.documentElement.lang === 'hi' ? 'hi' : 'en';
  const w = WORDS[lang];
  const box = document.createElement('dialog');
  box.className = 'request';
  box.dataset.noTranslate = '1';
  box.setAttribute('aria-labelledby', 'request-title');
  box.innerHTML = `<form method="dialog" novalidate>
    <h2 id="request-title">${w.title}</h2>
    <label for="request-text">${w.label}</label>
    <textarea class="tk-input" id="request-text" rows="4" maxlength="250" aria-describedby="request-hint"></textarea>
    <p class="tk-hint" id="request-hint">${w.hint}</p>
    <p class="request-msg" role="alert" hidden></p>
    <div class="request-row"><button type="button" class="tk-btn" data-close>${w.close}</button><button type="submit" class="tk-btn primary">${w.send}</button></div>
  </form>`;
  document.body.append(box);
  const text = box.querySelector('textarea')!;
  const msg = box.querySelector<HTMLElement>('.request-msg')!;
  const send = box.querySelector<HTMLButtonElement>('[type=submit]')!;
  const say = (t: string) => ((msg.textContent = t), (msg.hidden = !t));
  text.value = start;
  box.querySelector('[data-close]')!.addEventListener('click', () => box.close());
  box.addEventListener('click', (e) => e.target === box && box.close());
  box.addEventListener('close', () => box.remove());
  // Keys typed here are not shortcuts of the page or of the search window behind.
  box.addEventListener('keydown', (e) => e.stopPropagation());
  box.querySelector('form')!.addEventListener('submit', async (e) => {
    e.preventDefault();
    const t = text.value.trim();
    if (t.length < 4) return say(w.short), text.focus();
    say('');
    send.disabled = true;
    send.textContent = w.sending;
    const ok = navigator.onLine && (await sendRequest(t, lang));
    send.disabled = false;
    send.textContent = w.send;
    if (!ok) return say(w.fail);
    box.close();
    toast(w.done);
  });
  box.showModal();
  text.focus();
}
