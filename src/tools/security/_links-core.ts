/**
 * Warning signs in links and messages. Works only on the text: nothing is opened, looked up or sent.
 * Every text that reaches the page is a plain English sentence; {x} parts are names and domains.
 */
export type Weight = 'bad' | 'warn' | 'note';
export interface Sign {
  id: string;
  weight: Weight;
  title: string;
  why: string;
  todo?: string;
}
export interface LinkReport {
  /** The link as it stood in the text. */
  raw: string;
  kind: 'web' | 'upi' | 'email' | 'other';
  /** Host in readable letters, split so the page can mark the real domain. */
  before: string;
  domain: string;
  after: string;
  owner: string;
  signs: Sign[];
  /** For payment links. */
  pay?: { to: string; id: string; amount: string; note: string };
}
export type Level = 'strong' | 'some' | 'none';
export interface Report {
  links: LinkReport[];
  message: Sign[];
  level: Level;
  /** Links in the text beyond the first 30, which were not looked at. */
  left: number;
}

// ---------------------------------------------------------------------------
// Domains
// ---------------------------------------------------------------------------
const list = (s: string) => new Set(s.trim().split(/\s+/));

/** Endings under which anybody registers a name, so the owner stands one step further left. */
const SUFFIXES = list(`
co.in gov.in nic.in bank.in fin.in ac.in edu.in res.in org.in net.in gen.in firm.in ind.in mil.in info.in biz.in shop.in web.in com.in ai.in io.in up.in uk.in
co.uk org.uk ac.uk gov.uk me.uk net.uk com.au net.au org.au gov.au edu.au co.nz co.za com.br com.sg com.my com.pk com.bd com.np com.lk gov.np gov.bd gov.pk gov.lk
co.jp ne.jp or.jp co.kr or.kr com.cn net.cn org.cn com.hk com.tw com.tr com.mx com.ar com.co com.pe com.ve co.id or.id web.id com.ph com.vn co.th in.th com.sa com.eg com.ng co.ke co.tz co.ug com.gh com.ua com.ru co.il com.kw com.qa com.bh com.om co.ae com.mm com.kh eu.org us.com uk.com in.net co.com za.com ru.com sa.com`);

/** Places where anyone gets a page for free: the name in front of it belongs to a stranger. */
const HOSTING = list(`
github.io gitlab.io web.app firebaseapp.com pages.dev workers.dev r2.dev vercel.app netlify.app onrender.com up.railway.app fly.dev blogspot.com blogspot.in weebly.com weeblysite.com
wixsite.com wixstudio.com herokuapp.com glitch.me repl.co replit.app replit.dev ngrok.io ngrok-free.app ngrok.app trycloudflare.com 000webhostapp.com surge.sh godaddysites.com square.site webflow.io framer.app framer.website
myshopify.com wordpress.com duckdns.org ddns.net hopto.org zapto.org sytes.net serveo.net loca.lt azurewebsites.net azurestaticapps.net blob.core.windows.net cloudfront.net amplifyapp.com s3.amazonaws.com on.fleek.co
infinityfreeapp.com rf.gd epizy.com 42web.io byethost.com altervista.org strikingly.com carrd.co jimdosite.com mystrikingly.com site123.me yolasite.com ucoz.net my.canva.site canva.site notion.site bubbleapps.io lovable.app b4a.run deno.dev`);

const SHORT = list(`
bit.ly bitly.com tinyurl.com t.co goo.gl is.gd v.gd ow.ly buff.ly rebrand.ly cutt.ly cutt.us shorturl.at shorturl.gg rb.gy t.ly tiny.cc tiny.one bl.ink s.id surl.li shorte.st adf.ly ouo.io short.io soo.gd clck.ru u.to
qr.ae qrco.de lnkd.in dub.sh t2m.io linktr.ee gg.gg urlz.fr tny.im x.gd n9.cl bitly.ws bityl.co shrtco.de 1drv.ms rotf.lol waa.ai snip.ly hyperurl.co kutt.it me-qr.com l.ead.me linkin.bio 2no.co grabify.link iplogger.org`);

const CHEAP = list('top icu cyou buzz click vip sbs cfd bond monster quest loan win xyz tk ml ga cf gq rest cam bid zip mov lol pw work party men date trade racing review stream download cc country kim science gdn');

/** Endings that make a word without http:// count as a link. */
const KNOWN_TLDS = list(`
com in org net info biz co io ai app dev me tv us uk eu gov edu int mil sbi bank asia mobi name pro tel travel shop store online site website space tech live life world today news blog club fun host press link page digital
finance money cash credit loans insure fund capital services support help center care email cloud network systems solutions agency company group team work jobs careers academy school education health doctor clinic delivery express
games game bet casino poker win promo sale deals discount gift gifts exchange market markets trading ltd inc llc one plus zone run wiki so to ly gl gd gg cc ws am at be bg br ca ch cl cn cz de dk ee es fi fm fr gr hk hr hu id ie il ir is it jp ke kr la li lk lt lu lv ma md mk mm mu mx my ng nl no np nz pe ph pk pl pt qa ro rs ru sa se sg si sk st su th tr tw ua ug vn za ae af bd
top icu cyou buzz click vip sbs cfd bond monster quest loan xyz tk ml ga cf gq rest cam bid zip mov lol pw party men date trade racing review stream download country kim science gdn sh gs vc ist bio art ink wtf`);

export interface Brand {
  name: string;
  /** Words that point to this name. Short ones count only as a whole word between dots and hyphens. */
  words: string[];
  domains: string[];
}
const B = (name: string, words: string, domains: string): Brand => ({ name, words: words.split(' '), domains: domains.split(' ') });
export const BRANDS: Brand[] = [
  B('SBI', 'sbi onlinesbi sbicard sbiyono yonosbi yono statebankofindia sbibank sbikyc', 'sbi.bank.in sbi.co.in onlinesbi.sbi onlinesbi.com sbicard.com sbilife.co.in sbimf.com sbigeneral.in sbisecurities.in'),
  B('HDFC', 'hdfc hdfcbank', 'hdfc.bank.in hdfcbank.com hdfclife.com hdfcergo.com hdfcfund.com hdfcsec.com hdfcsky.com hdfcbank.net hdfc.com hdfccredila.com hdfcpension.com'),
  B('ICICI', 'icici icicibank', 'icici.bank.in icicibank.com icicidirect.com iciciprulife.com icicilombard.com icicipruamc.com icicisecurities.com icicihfc.com'),
  B('Axis Bank', 'axisbank', 'axis.bank.in axisbank.com axismf.com axisdirect.in axisbank.co.in'),
  B('Kotak', 'kotak kotakbank', 'kotak.bank.in kotak.com kotaksecurities.com kotaklife.com kotakmf.com kotakgeneral.com'),
  B('Punjab National Bank', 'pnb pnbindia pnbone', 'pnb.bank.in pnbindia.in netpnb.com pnbhousing.com pnbmetlife.com'),
  B('Bank of Baroda', 'bankofbaroda bobworld bobcard', 'bankofbaroda.bank.in bankofbaroda.in bankofbaroda.com bobibanking.com bobcard.co.in'),
  B('Canara Bank', 'canarabank', 'canarabank.bank.in canarabank.com canarabank.in'),
  B('Union Bank', 'unionbankofindia', 'unionbankofindia.bank.in unionbankofindia.co.in'),
  B('IDFC FIRST Bank', 'idfcfirst idfcfirstbank', 'idfcfirst.bank.in idfcfirstbank.com'),
  B('Yes Bank', 'yesbank', 'yes.bank.in yesbank.in'),
  B('IndusInd Bank', 'indusind indusindbank', 'indusind.bank.in indusind.com'),
  B('RBI', 'rbi reservebankofindia', 'rbi.org.in rbidocs.rbi.org.in rbiretaildirect.org.in'),
  B('UIDAI (Aadhaar)', 'uidai aadhaar aadhar myaadhaar eaadhaar', 'uidai.gov.in'),
  B('Income Tax Department', 'incometax incometaxindia incometaxefiling itrefund', 'incometax.gov.in incometaxindia.gov.in'),
  B('IRCTC', 'irctc', 'irctc.co.in irctc.com irctctourism.com'),
  B('EPFO', 'epfo epfindia', 'epfindia.gov.in'),
  B('India Post', 'indiapost ippb ippbonline', 'indiapost.gov.in ippbonline.bank.in ippbonline.com'),
  B('Parivahan', 'parivahan echallan mparivahan', 'parivahan.gov.in'),
  B('DigiLocker', 'digilocker', 'digilocker.gov.in'),
  B('LIC', 'licindia', 'licindia.in'),
  B('NPCI (UPI)', 'npci bhimupi', 'npci.org.in bhimupi.org.in'),
  B('Amazon', 'amazon amazonpay', 'amazon.in amazon.com amazon.co.uk amazon.ca amazon.de amazon.fr amazon.it amazon.es amazon.ae amazon.sg amazon.com.au amazon.co.jp amazonpay.in amazon.jobs amazonaws.com aboutamazon.in aboutamazon.com amzn.in amzn.to media-amazon.com ssl-images-amazon.com primevideo.com amazonses.com amazonvideo.com amazonalexa.com amazoncognito.com'),
  B('Flipkart', 'flipkart', 'flipkart.com flipkart.net fkrt.it fkrt.cc flipkartcareers.com flipkartstories.com'),
  B('Paytm', 'paytm', 'paytm.com paytm.me paytm.in paytmbank.com paytmmoney.com paytmmall.com'),
  B('PhonePe', 'phonepe phonepay', 'phonepe.com phon.pe'),
  B('Google', 'google gpay googlepay', 'google.com google.co.in google.in g.co goo.gl googleapis.com googleusercontent.com withgoogle.com google.co.uk googleblog.com googlesource.com googlevideo.com googletagmanager.com googlesyndication.com googleadservices.com google-analytics.com googledomains.com googlemail.com thinkwithgoogle.com google.org google.dev google.net'),
  B('WhatsApp', 'whatsapp', 'whatsapp.com whatsapp.net wa.me'),
  B('Facebook', 'facebook', 'facebook.com fb.com fb.me fb.watch facebookmail.com messenger.com meta.com facebook.net fbcdn.net'),
  B('Instagram', 'instagram', 'instagram.com ig.me instagr.am cdninstagram.com'),
  B('Netflix', 'netflix', 'netflix.com netflix.net'),
  B('Jio', 'jio reliancejio myjio', 'jio.com jiomart.com jiocinema.com jiosaavn.com jiofinance.com'),
  B('Airtel', 'airtel', 'airtel.in airtel.com airtel.bank.in airtelxstream.in'),
  B('Vi', 'myvi vodafoneidea', 'myvi.in vodafoneidea.com'),
  B('BSNL', 'bsnl', 'bsnl.co.in bsnl.in'),
  B('Meesho', 'meesho', 'meesho.com meesho.io'),
  B('Myntra', 'myntra', 'myntra.com'),
  B('Swiggy', 'swiggy', 'swiggy.com swiggy.in'),
  B('Zomato', 'zomato', 'zomato.com'),
  B('OLX', 'olx', 'olx.in olx.com'),
  B('Zerodha', 'zerodha', 'zerodha.com zerodha.tech'),
  B('Blue Dart', 'bluedart', 'bluedart.com'),
  B('DTDC', 'dtdc', 'dtdc.com dtdc.in'),
  B('Delhivery', 'delhivery', 'delhivery.com'),
  B('FedEx', 'fedex', 'fedex.com'),
  B('DHL', 'dhl', 'dhl.com dhl.de'),
  B('Bajaj Finserv', 'bajajfinserv bajajfinance', 'bajajfinserv.in bajajfinservlending.com bajajfinservhealth.in bajajfinservmarkets.in bajajallianz.com'),
  B('PM-KISAN', 'pmkisan', 'pmkisan.gov.in'),
  B('Microsoft', 'microsoft outlook365 office365', 'microsoft.com live.com office.com microsoftonline.com outlook.com office365.com microsoft365.com microsoft.net windows.com'),
  B('Apple', 'icloud appleid', 'apple.com icloud.com'),
  B('PayPal', 'paypal', 'paypal.com paypal.me paypalobjects.com'),
  B('Telegram', 'telegram', 'telegram.org telegram.me t.me telegram.dog telegram.com telegra.ph'),
  B('YouTube', 'youtube', 'youtube.com youtubekids.com youtu.be youtube-nocookie.com'),
];
/** Endings that belong to one company as a whole. */
const OWN_ENDING: Record<string, string> = { sbi: 'SBI', google: 'Google', youtube: 'YouTube', microsoft: 'Microsoft', apple: 'Apple', amazon: 'Amazon' };
/** These have a site for many countries, such as google.com.np or olx.pl. */
const WORLDWIDE = list('google amazon youtube facebook olx dhl fedex');
const ownerOf = (d: { domain: string; suffix: string }): Brand | undefined => OWNERS.get(d.domain) ?? BRANDS.find((b) => b.name === OWN_ENDING[d.suffix]);
const countrySite = (d: { domain: string; suffix: string }) => WORLDWIDE.has(d.domain.slice(0, -d.suffix.length - 1)) && /^((com|co)\.)?[a-z]{2}$/.test(d.suffix) && !CHEAP.has(d.suffix);
const OWNERS = new Map(BRANDS.flatMap((b) => b.domains.map((d) => [d, b] as const)));

/** Split a host into what stands before the real domain, and the domain itself. */
export function realDomain(host: string): { sub: string; domain: string; suffix: string; hosted: boolean } {
  const p = host.split('.');
  for (let n = Math.min(4, p.length - 1); n >= 1; n--) {
    const suffix = p.slice(-n).join('.');
    if (n === 1 || SUFFIXES.has(suffix) || HOSTING.has(suffix) || (n === 2 && /^(com|co|net|org|gov|edu|ac)\.[a-z]{2}$/.test(suffix)))
      return { sub: p.slice(0, -n - 1).join('.'), domain: p.slice(-n - 1).join('.'), suffix, hosted: HOSTING.has(suffix) };
  }
  return { sub: '', domain: host, suffix: '', hosted: false };
}

/** Readable letters of an "xn--" label (RFC 3492). */
export function fromPunycode(label: string): string {
  if (!/^xn--/i.test(label)) return label;
  const s = label.slice(4).toLowerCase();
  const cut = s.lastIndexOf('-');
  const out = cut > 0 ? [...s.slice(0, cut)].map((c) => c.charCodeAt(0)) : [];
  let n = 128;
  let i = 0;
  let bias = 72;
  for (let at = cut > 0 ? cut + 1 : 0; at < s.length; ) {
    const old = i;
    for (let w = 1, k = 36; ; k += 36) {
      if (at >= s.length) return label;
      const c = s.charCodeAt(at++);
      const d = c >= 97 && c <= 122 ? c - 97 : c >= 48 && c <= 57 ? c - 22 : 99;
      if (d > 35) return label;
      i += d * w;
      const t = k <= bias ? 1 : k >= bias + 26 ? 26 : k - bias;
      if (d < t) break;
      w *= 36 - t;
    }
    let delta = old === 0 ? Math.floor(i / 700) : Math.floor((i - old) / 2);
    const len = out.length + 1;
    delta += Math.floor(delta / len);
    let k = 0;
    for (; delta > 455; k += 36) delta = Math.floor(delta / 35);
    bias = k + Math.floor((36 * delta) / (delta + 38));
    n += Math.floor(i / len);
    i %= len;
    if (n > 0x10ffff) return label;
    out.splice(i++, 0, n);
  }
  try {
    return String.fromCodePoint(...out);
  } catch {
    return label;
  }
}

/** Letters of other scripts, and digits, that look like a Latin letter. */
const TWINS: Record<string, string> = {};
for (const pair of 'аa еe оo рp сc хx уy іi јj ѕs һh ԁd ԛq ԝw ѵv вb мm нh кk тt гr ɡg пn лn αa βb εe ηn ιi κk νv οo ρp τt υu χx ωw ıi ӏl ℓl оo ɑa ʏy ʀr ᴏo ԍg ǃl әe'.split(' ')) if (pair.length === 2) TWINS[pair[0]] = pair[1];
export function plainLetters(s: string, digits = false): string {
  let t = [...s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')].map((c) => TWINS[c] ?? c).join('').toLowerCase();
  if (digits) t = t.replace(/0/g, 'o').replace(/[1|]/g, 'l').replace(/3/g, 'e').replace(/5/g, 's').replace(/rn/g, 'm').replace(/vv/g, 'w');
  return t;
}
/** The same with i and l counted as one letter, because 1, l and i look alike. */
const loose = (s: string) => plainLetters(s, true).replace(/i/g, 'l');

/** One letter wrong, missing, doubled, or two swapped. */
function oneSlip(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  if (x.length === y.length) return x.slice(1) === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
  return x.length > y.length ? x.slice(1) === y : x === y.slice(1);
}

const pieces = (s: string) => s.toLowerCase().split(/[.\-_]+/).filter(Boolean);

function brandIn(host: string): Brand | null {
  const parts = pieces(host);
  const joined = parts.join('');
  for (const b of BRANDS)
    for (const w of b.words) {
      if (parts.includes(w)) return b;
      // Longer names also count inside a word, such as "flipkartsale".
      if (w.length >= 6 && !/^(icloud|aadhar|aadhaar|amazon)$/.test(w) && (parts.some((p) => p.includes(w)) || (parts.length > 1 && w.length >= 8 && joined.includes(w)))) return b;
      // Short names glued to a typical word: "sbikyc", "hdfcreward".
      const glued = w.length < 6 ? w.length > 2 : /^(aadhar|aadhaar|amazon)$/.test(w);
      if (glued && parts.some((p) => p.startsWith(w) && LURE_END.test(p.slice(w.length)))) return b;
      if (glued && parts.some((p) => p.endsWith(w) && LURE_END.test(p.slice(0, -w.length)))) return b;
    }
  return null;
}
const LURE_END = /^(kyc|bank|reward|rewards|card|cards|login|secure|update|help|support|care|refund|offer|gift|pay|online|net|netbanking|verify|india|pan|point|points|customer|service|new|my|loan|recharge|job|jobs|track|delivery|lottery|link|status|download|seva|sewa|correction|pvc|sale|deal|deals|prize|shop|shopping|store|order|orders|prime|gov|in|kbc|quiz|free|winner|seller)+\d*$/;

/** Real words and names that are one letter away from a known name. */
const HONEST_WORDS = list('delivery tomato aircel telegra telegraf paypay');

function twinOf(label: string): Brand | null {
  // The name itself is handled by brandIn; here only words that look or read nearly the same.
  if (HONEST_WORDS.has(label)) return null;
  const a = loose(label);
  for (const b of BRANDS)
    for (const w of b.words) {
      if (label === w) return null;
      if (w.length >= 5 ? a === loose(w) : w.length >= 3 && plainLetters(label, true) === w) return b;
    }
  for (const b of BRANDS) for (const w of b.words) if (w.length >= 6 && label.length >= 5 && !/^(aadhar|aadhaar|google|icloud|office365|outlook365)$/.test(w) && oneSlip(plainLetters(label), w)) return b;
  return null;
}

// ---------------------------------------------------------------------------
// Finding links in a text
// ---------------------------------------------------------------------------
const INVISIBLE = /[\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff\u00ad]/;
const TAIL = /[.,;:!?'"”’)\]}>।*_~]+$/;

/** "It is over.in the evening": a missing space after the full stop, not a link. */
const RUN_ON = /^(it|to|so|is|be|at|am|no|my) \p{Ll}|^in (the|this|a|an|my|our|your|case|order|future|that|which)\b/u;

export function findLinks(text: string): string[] {
  const t = text.replace(/\bhxxp/gi, 'http').replace(/\[\.\]|\(dot\)|\[dot\]/gi, '.').replace(/(https?):\s+\/\//gi, '$1://');
  // QR codes often hold a payment link with plain spaces in the name.
  if (/^\s*(upi|tez|gpay|phonepe|paytmmp|bhim):\/\/[^\n]*&?p[an]=[^\n]*$/i.test(t)) return [t.trim()];
  const out: string[] = [];
  const taken: [number, number][] = [];
  const add = (s: string, at: number) => {
    let v = s.replace(TAIL, '');
    if (/\($/.test(v)) v = v.slice(0, -1);
    if (!v || taken.some(([a, b]) => at < b && at + v.length > a)) return;
    taken.push([at, at + v.length]);
    if (!out.includes(v)) out.push(v);
  };
  for (const m of t.matchAll(/\b(?:https?|ftp|upi|tez|gpay|phonepe|paytmmp|paytm|bhim|intent|market|file|whatsapp|tg):[\\/]{1,}[^\s<>"“”]+/gi)) add(m[0], m.index);
  for (const m of t.matchAll(/\b(?:javascript|data|vbscript):[^\s<>"“”]{4,}/gi)) add(m[0], m.index);
  for (const m of t.matchAll(/(?<![A-Z0-9._%+-])[A-Z0-9._%+-]{1,64}@[A-Z0-9-]{1,63}(?:\.[A-Z0-9-]{1,63})+/gi)) add(m[0], m.index);
  // Words with a dot and a known ending: "sbi-kyc.top/update".
  for (const m of t.matchAll(/(?<![@\p{L}\p{N}_.\-/])((?:[\p{L}\p{N}](?:[\p{L}\p{N}\p{M}-]*[\p{L}\p{N}\p{M}])?\.)+)([\p{L}]{2,18}|xn--[a-z0-9-]+)(?::\d{2,5})?(?:[/?#][^\s<>"“”]*)?/giu)) {
    const tld = m[2].toLowerCase();
    // "end.Next sentence" is not a link; "sbi.co.in" is.
    const ok = KNOWN_TLDS.has(tld) || tld.startsWith('xn--') || /[^\x00-\x7f]/.test(tld);
    const bare = !/[/?#:]/.test(m[0]) && !/^www\./i.test(m[0]);
    const sentence = bare && (/^[A-Z][a-z]+$/.test(m[2]) || (/^\p{L}+\.$/u.test(m[1]) && !OWNERS.has(m[0].toLowerCase()) && !SHORT.has(m[0].toLowerCase()) && RUN_ON.test(m[2] + t.slice(m.index + m[0].length, m.index + m[0].length + 12))));
    // "invoice.zip" and "notes.md" are names of files.
    if (bare && /^(zip|mov|md|sh|rs|pl|ps)$/.test(tld) && !/\..*\./.test(m[0])) continue;
    if (ok && !sentence && !/^\d+(\.\d+)*\.?$/.test(m[1])) add(m[0], m.index);
  }
  for (const m of t.matchAll(/(?<![\d.@/])(?:\d{1,3}\.){3}\d{1,3}(?::\d{2,5})?\/[^\s<>"“”]*/g)) add(m[0], m.index);
  return out;
}

// ---------------------------------------------------------------------------
// One link
// ---------------------------------------------------------------------------
const s = (id: string, weight: Weight, title: string, why: string, todo?: string): Sign => ({ id, weight, title, why, todo });
const LOGIN = /log-?in|sign-?in|netbank|password|passwd|\botp\b|kyc|verif|payment|account|credential|\bpin\b|update-?pan|refund/i;
const LURE = /^(kyc|ekyc|verify|verification|secure|security|login|signin|update|updates|reward|rewards|refund|gift|gifts|lucky|lottery|claim|bonus|helpline|customercare|support|unblock|suspend|suspended|alert|redeem|cashback|winner|prize|yojana|subsidy|challan|recharge|free)$/;
const PRIZE = /refund|cash ?back|prize|reward|lotter|winner|kyc|receive|credit|bonus|gift|subsid|verif|lucky|claim/i;
const FREEMAIL = /^(gmail\.com|yahoo\.(com|in|co\.in)|outlook\.com|hotmail\.com|rediffmail\.com|proton\.me|protonmail\.com|aol\.com|mail\.com|zohomail\.in|yandex\.com|icloud\.com)$/;

function decode(v: string): string {
  try {
    return decodeURIComponent(v.replace(/\+/g, ' '));
  } catch {
    return v;
  }
}
const blank = (raw: string, kind: LinkReport['kind']): LinkReport => ({ raw, kind, before: '', domain: '', after: '', owner: '', signs: [] });

function upi(raw: string): LinkReport {
  const r = blank(raw, 'upi');
  const q = new URLSearchParams(raw.split('?')[1] ?? '');
  const id = q.get('pa') ?? '';
  const to = q.get('pn') ?? '';
  const note = q.get('tn') ?? '';
  const amount = q.get('am') ?? '';
  r.pay = { to, id, amount, note };
  const action = /^[a-z]+:\/\/?(?:upi\/)?([a-z]*)/i.exec(raw)?.[1]?.toLowerCase() ?? '';
  if (action === 'collect') r.signs.push(s('upi-collect', 'bad', 'This is a request to take money from you', 'A collect request asks you to approve a payment. If you enter your UPI PIN, the money leaves your account.', 'Decline it unless you are buying something from this shop right now.'));
  else if (action === 'mandate')
    r.signs.push(s('upi-mandate', 'warn', 'This sets up automatic payments', 'A mandate lets someone take money again later, up to a limit, without asking each time.', 'Approve it only for a service you chose yourself, and check the limit and the end date.'));
  else
    r.signs.push(s('upi-pay', 'warn', 'This link pays money, it does not bring money', 'It opens your UPI app with the receiver already filled in. A shop uses it for a bill. You never need to scan, approve or enter a UPI PIN to receive money.', 'Pay only if you want to buy something from this receiver. Check the name that your UPI app shows.'));
  if (PRIZE.test(note) || PRIZE.test(to)) r.signs.push(s('upi-bait', 'bad', 'The payment note promises money', 'The note or the name speaks of a refund, reward or similar. The sender writes this text. The link still takes money from you.', 'Do not enter your UPI PIN.'));
  const b = brandIn(to.replace(/\s+/g, '-'));
  if (b && /^\d{10}@|^[a-z.]+\d*@(ybl|ibl|axl|ok\w+)$/i.test(id))
    r.signs.push(s('upi-name', 'bad', `The name says ${b.name}, the UPI ID looks like a private person`, 'The name in a payment link is typed by the sender and proves nothing.', 'Compare it with the name your UPI app shows after it has looked up the ID.'));
  if (!id && action !== 'mandate') r.signs.push(s('upi-noid', 'warn', 'No receiver in the payment link', 'A payment link normally names a UPI ID. This one does not.'));
  return r;
}

function emailAddress(raw: string): LinkReport {
  const r = blank(raw, 'email');
  const at = raw.lastIndexOf('@');
  const host = raw.slice(at + 1).toLowerCase();
  const d = realDomain(host);
  r.before = raw.slice(0, at + 1) + (d.sub ? d.sub + '.' : '');
  r.domain = d.domain;
  const owner = ownerOf(d);
  r.owner = owner?.name ?? '';
  const local = brandIn(raw.slice(0, at));
  if (!owner && FREEMAIL.test(host)) {
    if (local) r.signs.push(s('mail-free', 'bad', `The address uses the name ${local.name}, but it is a free mail account`, `Anyone can open an account at ${host} with any name. Banks, shops and offices write from their own domain.`, 'Do not answer and do not open its links or files.'));
  } else if (!owner && !/\.(gov|nic|bank|ac)\.in$/.test(d.domain)) r.signs.push(...nameSigns(host, d, true));
  return r;
}

/** Signs in the host name alone. */
function nameSigns(host: string, d: ReturnType<typeof realDomain>, mail = false): Sign[] {
  const out: Sign[] = [];
  const mainLabel = d.domain.slice(0, d.domain.length - d.suffix.length - 1) || d.domain;
  const strange = /[^\x00-\x7f]/.test(host);
  const plain = plainLetters(host);
  const official = 'Do not use this link. Type the official address yourself or open the official app.';
  const used = brandIn(strange ? plain : host);
  const twin = used && !strange ? null : (used ?? twinOf(mainLabel) ?? pieces(mainLabel).map(twinOf).find(Boolean) ?? null);
  if (strange && twin) out.push(s('twin', 'bad', `Some letters only look like ${twin.name}`, 'The name is written with letters from another alphabet, or with accents, that look like normal ones. It is a different address.', official));
  else if (twin) out.push(s('twin', 'bad', `The name looks like ${twin.name}, but is spelled differently`, `The real domain here is ${d.domain}. Known addresses of ${twin.name}: ${twin.domains.slice(0, 2).join(', ')}.`, official));
  else if (used) out.push(s('brand', 'bad', `It uses the name ${used.name}, but is not a known address of ${used.name}`, `The real domain here is ${d.domain}. Known addresses of ${used.name}: ${used.domains.slice(0, 2).join(', ')}.`, official));
  if (strange && !twin) {
    const latin = /[a-z]/i.test(mainLabel);
    const other = /[\u0370-\u052f]/.test(mainLabel);
    if (other && /^[a-z0-9-]+$/.test(plainLetters(mainLabel)) && !latin) out.push(s('mixed', 'bad', 'Every letter only looks like a normal letter', `The name is written in another alphabet so that it reads like ${plainLetters(mainLabel)}. It is a different address.`, 'Do not open it.'));
    else if (latin && other) out.push(s('mixed', 'bad', 'Letters of two alphabets are mixed in one name', 'Real names use one alphabet. Mixing them is a way to copy a known name.', 'Do not open it.'));
    else out.push(s('script', 'note', 'The name is written in letters other than A to Z', 'That is allowed, also for real Indian sites. Look twice: some letters look the same but are not.'));
  }
  // "sbi.co.in.secure-login.xyz": the start pretends to be the whole address.
  const fake = /(?:^|\.)([a-z0-9-]+\.(?:co\.in|gov\.in|nic\.in|bank\.in|org\.in|com|net|org|in))$/i.exec(d.sub);
  const start = fake ?? /(?:^|\.)((?:(?!www\.)[a-z0-9-]+\.)?(?:co\.in|gov\.in|nic\.in|bank\.in|org\.in)|[a-z0-9-]+\.com)(?=\.)/i.exec(d.sub);
  if (start && !mail && !d.hosted) out.push(s('front', 'bad', `It starts like ${start[1]}, but that is not the site`, `A link is read from the right. The part just before the first single slash counts: ${d.domain}.`, official));
  const lures = [...new Set(pieces(mainLabel).filter((p) => LURE.test(p)))];
  if (lures.length && !/\.(gov|nic|bank)\.in$/.test(d.domain)) out.push(s('lure', 'warn', `The name contains a bait word: ${lures.join(', ')}`, 'Words such as kyc, verify, reward or refund in the name are meant to look official. Real offices rarely use such an address.'));
  if (CHEAP.has(d.suffix.split('.').pop()!)) out.push(s('ending', 'warn', `Unusual ending: .${d.suffix.split('.').pop()}`, 'Names with this ending are cheap or were free, and are often used for a few days and then dropped. Honest sites use it too, but Indian banks and offices do not.'));
  if (d.hosted) out.push(s('hosted', 'warn', `A page on a free service: ${d.suffix}`, 'Anyone can put up a page there in minutes and choose the name in front. The service does not check who it is.', 'Do not type passwords, card numbers or an OTP there.'));
  if (mainLabel.split('-').length > 3) out.push(s('hyphens', 'warn', 'Many hyphens in the name', 'Several words joined with hyphens are common in throwaway addresses.'));
  return out;
}

export function checkLink(input: string, inside = false): LinkReport {
  const raw = input.trim().replace(/^mailto:/i, '').replace(/^(https?:)\\+/i, '$1//');
  const add = (x: Sign) => r.signs.push(x);
  let r = blank(raw, 'web');
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(raw)?.[1]?.toLowerCase() ?? '';
  if (/^(upi|tez|gpay|phonepe|paytmmp|paytm|bhim)$/.test(scheme)) return upi(raw);
  if (/^[^\s/@:]+@[a-z0-9.-]+$/i.test(raw)) return emailAddress(raw);
  if (/^(javascript|vbscript|data|file)$/.test(scheme)) {
    r.kind = 'other';
    add(s('code', 'bad', 'This is not a web address, it carries code or a file', 'Links that start this way can run something or show a false page. Real senders do not send them.', 'Do not open it.'));
    return r;
  }
  if (/^(intent|market|whatsapp|tg)$/.test(scheme)) {
    r.kind = 'other';
    add(
      scheme === 'market'
        ? s('store', 'note', 'Opens an app in the app store', 'Look at the name of the developer, the number of downloads and the reviews before you install it.')
        : s('app', 'warn', 'Opens an app on your phone', 'The link starts an app directly, and you can not see beforehand what happens in it.', 'Open it only if you know the sender and expected it.'),
    );
    return r;
  }
  if (INVISIBLE.test(raw)) add(s('hidden', 'bad', 'Hidden characters in the link', 'It contains characters that you can not see or that turn the reading direction. They hide the real address.', 'Do not open it.'));
  const clean = raw.replace(new RegExp(INVISIBLE.source, 'g'), '');
  let u: URL;
  try {
    u = new URL(scheme && /^[a-z][a-z0-9+.-]*:\//i.test(clean) ? clean : 'http://' + clean);
  } catch {
    r.kind = 'other';
    add(s('broken', 'warn', 'The address is broken', 'It is not a complete web address, so nothing more can be read from it. Check whether you copied all of it.'));
    return r;
  }
  const authority = clean.replace(/^[a-z][a-z0-9+.-]*:[\\/]*/i, '').split(/[/?#\\]/)[0];
  const host = u.hostname.replace(/\.$/, '').split('.').map(fromPunycode).join('.');
  const d = realDomain(host);
  const isIp = /^\d+\.\d+\.\d+\.\d+$/.test(u.hostname) || u.hostname.startsWith('[');
  if (isIp) {
    d.sub = '';
    d.domain = u.hostname;
    d.suffix = '';
    d.hosted = false;
  }
  r.before = (scheme ? u.protocol + '//' : '') + (u.username || u.password ? decode(u.username) + (u.password ? ':' + decode(u.password) : '') + '@' : '') + (d.sub ? d.sub + '.' : '');
  r.domain = d.domain;
  r.after = (u.port ? ':' + u.port : '') + (u.pathname === '/' && !/\/$/.test(clean) ? '' : u.pathname) + u.search + u.hash;
  const owner = ownerOf(d);
  r.owner = owner?.name ?? '';
  const official = /(^|\.)(gov|nic|bank)\.in$|^gov\.[a-z]{2}$/.test(d.suffix) || d.domain === 'gov.in';

  if (u.username || u.password) add(s('at', 'bad', `The part before the @ is only decoration`, `Your browser ignores it and goes to ${d.domain}.`, 'Do not open it. Honest links do not look like this.'));
  if (isIp) {
    const own = /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1)/.test(u.hostname);
    if (own) add(s('ip-home', 'note', 'An address in your own network', 'Numbers like these belong to a router or a device in the same network, for example your Wi-Fi router.'));
    else add(s('ip', 'bad', 'Only numbers instead of a name', 'The link goes to a bare IP address. Banks, shops and offices always use their name.', 'Do not open it.'));
    if (!own && authority.replace(/:\d+$/, '').replace(/^.*@/, '') !== u.hostname) add(s('ip-coded', 'bad', 'The number is written in a disguised form', `Your browser reads it as ${u.hostname}.`));
  } else {
    if (!owner && !official && !countrySite(d)) r.signs.push(...nameSigns(host, d));
    if (d.sub.split('.').filter((x) => x && x !== 'www').length >= 4 && !owner && !official) add(s('subs', 'warn', 'Very many parts before the real domain', `Long chains of names push the real domain, ${d.domain}, out of sight on a small screen.`));
    if (!owner && !d.domain.includes('.')) add(s('nodomain', 'warn', 'No complete domain', 'The address has no ending such as .com or .in. It may work only inside one network, or it was copied wrongly.'));
  }
  if (u.port && !/^(80|443)$/.test(u.port) && !/^(10\.|127\.|192\.168\.)/.test(u.hostname)) add(s('port', 'warn', `Unusual port: ${u.port}`, 'Public sites work without a number after the name. A port is common for test servers and for pages that were set up in a hurry.'));
  if (/%[2-7][0-9a-f]/i.test(authority)) add(s('coded-host', 'bad', 'The name is written in code', 'Parts of the address are replaced by percent signs and numbers to hide it from you.', 'Do not open it.'));
  else if ((clean.match(/%(3[0-9]|[46][1-9a-f]|[57][0-9a])/gi) ?? []).length >= 3) add(s('coded', 'warn', 'Normal letters are written in code', 'Letters that need no coding are written as percent signs and numbers. That is a way to hide words from filters and from you.'));
  if (/^[a-z]+:\/*[^/]*\\/i.test(clean)) add(s('slash', 'warn', 'Backslashes in the link', 'Web addresses use the normal slash. Browsers and people may read this one differently.'));

  const path = decode(u.pathname + u.search);
  if (/\.(apk|apks|xapk|aab)(?=$|[?#&/])/i.test(path)) add(s('apk', 'bad', 'It downloads an Android app from outside the Play Store', 'An APK file from a message can read your SMS and OTPs and control your phone. Banks, RTO, courier and electricity offices do not send APK files.', 'Do not install it. If you did, switch on flight mode, remove the app and call your bank from another phone.'));
  else if (/\.(scr|bat|cmd|vbs|ps1|hta|jar|lnk|iso|img)$/i.test(u.pathname)) add(s('exe', 'bad', 'It downloads a program', 'Files of this kind run on your computer when you open them.', 'Do not open the file.'));
  else if (/\.(exe|msi|dmg|pkg|ipa)$/i.test(u.pathname) && !owner) add(s('exe', 'warn', 'It downloads a program', 'Files of this kind run on your computer when you open them.', 'Install it only when you looked for it yourself on the site of the maker.'));

  const short = (SHORT.has(d.domain) && !/^(maps|photos)\.app\.goo\.gl$/.test(host)) || SHORT.has(host);
  if (short) add(s('short', 'warn', `Short link: ${d.domain}`, 'The real target can not be seen from the link, and this tool does not open it to look. Shops use short links, and so do cheats.', 'Ask the sender for the full address, or go to the site yourself.'));
  if (d.domain === 'wa.me' || host === 'api.whatsapp.com' || host === 'chat.whatsapp.com') add(s('chat', 'note', 'Opens a WhatsApp chat or group', 'The link shows a number or a group, not who is behind it.'));
  if (d.domain === 't.me' || d.domain === 'telegram.me') add(s('chat', 'note', 'Opens a Telegram chat or channel', 'Anyone can open a channel with any name and picture. Task jobs and share tips on Telegram are a common trap.'));
  if (/^(docs|forms|drive|sites)\.google\.com$|^forms\.gle$|^(www\.)?(jotform|typeform)\.com$/.test(host)) add(s('form', 'warn', 'A form or page that anyone can make', 'The address belongs to a known service, but the content was written by a stranger.', 'Never type a password, card number, UPI PIN or OTP into such a form.'));

  if (u.protocol === 'http:' && scheme === 'http' && !/^(10\.|127\.|192\.168\.)/.test(u.hostname)) {
    if (LOGIN.test(host + path)) add(s('http-login', 'bad', 'Not encrypted, and it speaks of login, payment or KYC', 'The address starts with http, without the s. Others on the way can read what you type. No bank does that.', 'Do not type anything there.'));
    else add(s('http', 'note', 'Not encrypted (http)', 'What you type on such a page can be read on the way. Some old sites still work like this.'));
  }

  // Another address inside this one: passed on by a parameter, or written into the path to look familiar.
  if (!inside)
    for (const [key, v] of [...u.searchParams, ...[...new URLSearchParams(u.hash.split('?')[1] ?? '')]]) {
      const target = /^(?:https?:)?\/\/[^/\s]/i.test(v)
        ? (v.startsWith('//') ? 'https:' + v : v)
        : /^(u|url|link|goto|go|to|next|redirect\w*|dest\w*|target|continue|return\w*)$/i.test(key) && /^(?:[a-z0-9-]+\.)+([a-z]{2,18})(?:[/?#]|$)/i.test(v) && KNOWN_TLDS.has(realDomain(v.split(/[/?#]/)[0].toLowerCase()).domain.split('.').pop()!)
          ? 'https://' + v
          : '';
      if (!target) continue;
      const t = checkLink(target, true);
      if (!t.domain || t.domain === d.domain) continue;
      add(s('redirect', 'warn', `The link can pass you on to ${t.domain}`, `A second address is packed inside, in the part "${key.slice(0, 20)}". You may end up there although the link starts with ${d.domain}.`));
      for (const x of t.signs) if (x.weight === 'bad' && !r.signs.some((y) => y.id === x.id)) add(x);
      break;
    }
  const amp = /^\/amp\/(?:s\/)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)/i.exec(u.pathname);
  if (!inside && amp && owner?.name === 'Google') {
    const t = checkLink('https://' + amp[1], true);
    add(s('redirect', 'warn', `The link can pass you on to ${t.domain}`, 'Google shows a page of another site here. Who wrote it is that other site, not Google.'));
    for (const x of t.signs) if (x.weight === 'bad' && !r.signs.some((y) => y.id === x.id)) add(x);
  }
  const inPath = /^\/+(?:https?:\/*)?((?:[a-z0-9-]+\.)+(?:co\.in|gov\.in|bank\.in|com|in|org))(?:\/|$)/i.exec(u.pathname);
  if (inPath && !owner && !short && realDomain(inPath[1].toLowerCase()).domain !== d.domain && host !== 'web.archive.org')
    add(s('path', brandIn(inPath[1]) ? 'bad' : 'warn', `${inPath[1]} is only a folder name here`, `It stands after the slash, so it says nothing about the owner. The site is ${d.domain}.`));
  if (owner && !inside) add(s('owner', 'note', `${d.domain} is a known domain of ${owner.name}`, 'This is about the address only. A fraud message can also contain a real link next to a false phone number.'));
  else if (/(^|\.)(gov|nic)\.in$/.test(d.suffix) || d.domain === 'gov.in') add(s('gov', 'note', 'The ending .gov.in or .nic.in is given only to government offices', 'Check that it stands right before the first single slash, as it does here.'));
  else if (d.suffix === 'bank.in') add(s('bankin', 'note', 'The ending .bank.in is given only to banks regulated by the RBI', 'Check that it stands right before the first single slash, as it does here.'));
  return r;
}

// ---------------------------------------------------------------------------
// The words around it
// ---------------------------------------------------------------------------
interface Trick {
  id: string;
  weight: Weight;
  re: RegExp;
  /** Not a trick when this also matches. */
  not?: RegExp;
  title: string;
  why: string;
  todo: string;
}
const URGE = '(today|tonight|within|immediately|urgent|24 ?h|12 ?h|last (day|date|warning)|block|blocked|suspend|suspended|expire|expired|deactivat|disconnect|click|link|call|update now|aaj|turant|abhi|band ho|बंद|ब्लॉक|आज|तुरंत|अभी|लिंक|क्लिक)';
const both = (a: string, b: string) => new RegExp(`(?:${a})[\\s\\S]{0,140}?(?:${b})|(?:${b})[\\s\\S]{0,140}?(?:${a})`, 'iu');
const TRICKS: Trick[] = [
  {
    id: 'power', weight: 'bad',
    re: new RegExp(`(electric(ity)?|power|bijli|light|meter|बिजली|लाइट)[\\s\\S]{0,120}?(disconnect(ed|ion)?|cut\\b|cut off|band kar|kat (jay|di)|kaat|काट|कट जा|बंद)`, 'iu'),
    not: /(planned|scheduled|maintenance|shutdown for|repair|restored)/i,
    title: 'The "electricity will be cut" trick',
    why: 'The message threatens to cut the power soon and gives a private number or link. Power companies show dues in their app and on the bill, and do not send an officer\'s mobile number at night.',
    todo: 'Do not call that number. Check the bill in the app or on the site of your power company.',
  },
  {
    id: 'kyc', weight: 'bad',
    re: both('\\be?-?kyc\\b|\\bpan ?(card)?\\b|aadh?aar|net ?banking|debit card|atm card|bank account|(your|ur|aapka|apka) a/?c|yono|khata|केवाईसी|खाता|पैन कार्ड|आधार', URGE),
    not: /(never ask|do not share|don'?t share|visit (your|the) (nearest|home) branch|e-?statement|credited|debited|available balance|avl bal)/i,
    title: 'The "account blocked, update KYC" trick',
    why: 'It says that an account, card or KYC will be blocked and pushes you to a link or a number. Banks do not ask for KYC, PAN or card data through a link in a message.',
    todo: 'Open your bank app yourself, or call the number on the back of your card.',
  },
  {
    id: 'parcel', weight: 'bad',
    re: both('parcel|package|courier|consignment|shipment|delivery|पार्सल|कूरियर|डिलीवरी', '(incomplete|incorrect|wrong|invalid|missing) (address|house|pin)|address (is )?(incomplete|incorrect|wrong|missing|not found)|(update|confirm) (your )?(delivery )?address|unable to deliver|on hold|held at|customs|re-?delivery (fee|charge)|(pay|rs\\.? ?\\d+)[^.\\n]{0,30}(fee|charge|re-?deliver)|returned to (the )?sender|पता (अधूरा|गलत)|रुका'),
    title: 'The "parcel is stuck" trick',
    why: 'A parcel you may not have ordered is said to be waiting for an address or a small fee. The page behind it collects card data.',
    todo: 'Look up the parcel number on the site of the courier, which you open yourself.',
  },
  {
    id: 'job', weight: 'bad',
    re: both('part[- ]?time|work from home|online job|data entry|like (youtube )?videos?|google (map )?reviews?|simple tasks?|daily tasks?|ghar baithe|घर बैठे|पार्ट टाइम|hiring|job offer|earn|(you are|you have been|aap) (selected|shortlisted)|packing (job|work)|\\bhr (from|of|manager|team)', '((rs\\.?|₹|inr) ?[\\d,]+ ?(-|to|–)? ?(rs\\.?|₹)?[\\d,k]* ?(/-)? ?(per|a|/|daily|every|har|rozana|in a) ?(day|din|hour)?|\\d[\\d,]* ?(k )?(per day|a day|daily|/day|rozana|roz\\b)|daily (rs\\.? ?|₹ ?)?\\d[\\d,]{2,}|daily (income|payment|salary|pay|payout)|no (experience|interview)|registration fee|telegram|रोज़?|प्रतिदिन)'),
    title: 'The easy job with daily pay',
    why: 'Small tasks, high daily pay and no interview are the start of a known fraud. First they pay a little, then you must pay in to get more. Real employers never ask you to pay.',
    todo: 'Do not pay a fee and do not share your bank account. Look for the job on the site of the company.',
  },
  {
    id: 'lottery', weight: 'bad',
    re: /(congrat\w*|badhai|lucky|you (have|'ve)|aapne|aapka|आपने|बधाई)[\s\S]{0,120}?(won\b(?! (?:the |this |that |a |our |your |yesterday'?s? |today'?s? )*(?:\w+ )?(?:match|game|toss|series|medal|trophy|tournament|election|race|debate|quiz|case|heart|battle))|winner|jeet|lotter|lucky draw|prize|जीत|लॉटरी|इनाम)|(kbc|kaun banega crorepati)[\s\S]{0,80}(lotter|winner|prize|lucky|lakh)|lottery[\s\S]{0,60}(won|claim|winner)/iu,
    title: 'The lottery or prize trick',
    why: 'You can not win a draw that you did not enter. The fraud begins when they ask for a tax, a fee or your bank data to release the prize.',
    todo: 'Do not answer and do not pay anything.',
  },
  {
    id: 'otp', weight: 'bad',
    re: /(?<!not |never |don'?t |dont |mat |na |no one |anyone |kabhi )\b(share|send|tell|forward|give|provide|submit|bata\w*|bhej\w*|batao|de do)\b[^.\n]{0,40}\b(otp|o\.t\.p|pin|cvv|password|card (ka )?(number|details)|verification code|(\d|four|six)[- ]?digits? (code|number)|code (that )?(you|u) (have )?(received|got|get))\b|\b(otp|cvv|upi pin|atm pin|card (ka )?number|16 (ank|digit))\b[^.\n]{0,25}\b(bata\w*|bhej\w*|send kar|share kar|de do|dijiye)\b(?! ?(na|mat|nahi))|(ओटीपी|पिन|OTP)[^।\n]{0,25}(बताएं|बताएँ|बताइए|बताओ|भेजें|भेजो|भेज दें|दीजिए)/iu,
    not: /(do not|don'?t|never|not|mat|na) (share|tell|disclose|give|forward|reveal|bata\w*)[^.\n]{0,40}(otp|pin|cvv|password|it|this|anyone)|(न बताएं|न बताएँ|मत बताएं|साझा न करें|शेयर न करें)/iu,
    title: 'It asks for an OTP, PIN or password',
    why: 'Whoever has your OTP or PIN can take money or your account. No bank, office, buyer or friend needs it.',
    todo: 'Do not tell it to anyone, also not on the phone.',
  },
  {
    id: 'receive', weight: 'bad',
    re: /(enter|put|daal\w*|type)[^.\n]{0,30}(upi )?pin[^.\n]{0,40}(receive|get|credit|paane|lene)|(scan|approve|accept)[^.\n]{0,60}(to|and) (receive|get|collect|claim)[^.\n]{0,30}(money|payment|amount|refund|cashback|rs|₹)|(receive|refund|cashback)[^.\n]{0,60}(enter|scan)[^.\n]{0,20}(pin|qr)|पैसे (पाने|लेने)[^।\n]{0,40}(पिन|स्कैन|QR)/iu,
    title: 'It asks for a PIN or a scan to receive money',
    why: 'You enter a UPI PIN only to pay. To receive money you do nothing at all.',
    todo: 'Decline the request in your UPI app.',
  },
  {
    id: 'arrest', weight: 'bad',
    re: /digital arrest|डिजिटल अरेस्ट|(illegal|drugs|money laundering|warrant)[\s\S]{0,140}?(cbi|police|customs|narcotics|ncb|crime branch)|(cbi|police|customs|narcotics|ncb|crime branch|court|enforcement directorate|\bed\b|trai|पुलिस|सीबीआई)[\s\S]{0,140}?(arrest|warrant|illegal|drugs|money laundering|fir\b|case (has been )?(filed|registered)|video call|गिरफ्तार|वारंट)/iu,
    not: /(news|reported that|according to)/i,
    title: 'Threat with police, customs or court',
    why: 'There is no "digital arrest" in Indian law. Police and courts do not question you on a video call and never ask for money to close a case.',
    todo: 'Hang up. Tell someone you trust, and call 1930.',
  },
  {
    id: 'sim', weight: 'bad',
    re: /(sim|mobile number|phone number|number|connection|सिम|मोबाइल नंबर)[^.\n]{0,60}(will be |shall be |has been |ho jay\w* |kar diya )?(block|disconnect|deactivat|suspend|band ho|बंद|ब्लॉक)[\s\S]{0,120}(press|call|click|link|verify|kyc|trai|dot\b|दबाएं|दबाएँ|कॉल)/iu,
    title: 'The "your SIM will be blocked" trick',
    why: 'Neither TRAI nor the telecom department calls or writes to people to block their number.',
    todo: 'Do not press a key and do not call back. Ask your operator in its app.',
  },
  {
    id: 'challan', weight: 'bad',
    re: /(challan|traffic (fine|violation)|rto|चालान)[\s\S]{0,160}?(\.apk|apk\b|download|install)/iu,
    title: 'The false traffic fine',
    why: 'A fine comes with a file or an app to install. Real fines are shown on echallan.parivahan.gov.in, with no app needed.',
    todo: 'Do not install the file. Type the address yourself and look with your vehicle number.',
  },
  {
    id: 'apkfile', weight: 'bad',
    re: /[\w\- )]\.apk\b|(install|download)[^.\n]{0,40}\b(apk|this app|the app from|attached app)\b/iu,
    title: 'It wants you to install an app from the message',
    why: 'Such an app can read your SMS and OTPs and control your phone. Files named wedding card, challan or bank reward are often used.',
    todo: 'Do not open it. Install apps only from the Play Store or the App Store.',
  },
  {
    id: 'remote', weight: 'bad',
    re: /\b(any ?desk|team ?viewer|quick ?support|rust ?desk|air ?droid|screen ?shar(e|ing))\b/i,
    title: 'It speaks of an app that shares your screen',
    why: 'With it the other person sees everything on your phone, also OTPs and passwords.',
    todo: 'Do not install it at the request of a caller. Remove it if you did.',
  },
  {
    id: 'tax', weight: 'bad',
    re: both('(income )?tax refund|itr refund|refund of (rs|₹|inr)|refund (is |has been )?(approved|pending|processed)|gst refund|टैक्स रिफंड', '(click|link|verify|update|submit|confirm|claim|account (number|details)|क्लिक|लिंक)'),
    title: 'The refund that needs your data',
    why: 'Tax refunds go to the account that you named in your return. The department does not ask for card data, an OTP or a click in an SMS.',
    todo: 'Log in on incometax.gov.in, typed by yourself, and look there.',
  },
  {
    id: 'loan', weight: 'warn',
    re: /(instant|pre-?approved|quick|easy|turant|तुरंत)[^.\n]{0,40}(loan|लोन)[\s\S]{0,120}(no (documents?|cibil|income proof)|without (documents?|cibil)|only aadh?aar|5 ?min|click|apply now|link|whatsapp|bina)/iu,
    title: 'A quick loan without checks',
    why: 'Some loan apps take a fee first, or copy your contacts and photos and threaten you with them. Banks also advertise loans, so look at who sent it.',
    todo: 'Check whether the lender is on the RBI list of lending apps. Pay no fee in advance.',
  },
  {
    id: 'loanfee', weight: 'bad',
    re: /(loan|लोन)[\s\S]{0,140}(only|pay|deposit|send|just|advance)\b(?:rs\.|[^.\n]){0,40}\b(fees?|charges?|insurance|gst|फीस)/iu,
    title: 'A loan that costs a fee first',
    why: 'Real lenders take their fee out of the loan. Who asks for a payment before the loan usually disappears with it.',
    todo: 'Do not pay anything in advance.',
  },
  {
    id: 'invest', weight: 'bad',
    re: /(guaranteed|assured|fixed|100%|sure ?shot|double|dugna|दोगुना)[^.\n]{0,50}(return|profit|money|income|paisa|पैसा)|(stock|share|trading|crypto|ipo|forex)[^.\n]{0,60}(tips?|group|vip|signals?)[\s\S]{0,100}(join|whatsapp|telegram|profit|link)|\b\d{2,3} ?% (daily|weekly|monthly) (return|profit)/iu,
    title: 'Promise of high or certain profit',
    why: 'Nobody can guarantee profit on shares or crypto. Groups with tips show false screenshots and a false app with your "profit".',
    todo: 'Do not transfer money. Check the adviser on the SEBI site.',
  },
  {
    id: 'points', weight: 'bad',
    re: both('(reward|credit card|card|net ?banking|sbi|hdfc|icici|axis)[^.\\n]{0,30}points?|reward points?|रिवॉर्ड', '(expir\\w*|redeem|claim|today|last day|click|link|apk)'),
    title: 'The "reward points expire" trick',
    why: 'It names an amount that you lose today if you do not click. The page asks for your card and OTP, or for an app.',
    todo: 'Look at your points in the app of your bank.',
  },
  {
    id: 'mistake', weight: 'bad',
    re: /(by mistake|wrongly|galti se|गलती से)[\s\S]{0,100}(sent|transfer|credit|bhej|paid|भेज)[\s\S]{0,120}(return|refund|send (it )?back|wapas|वापस|लौटा)|(sent|transferred|credited)[^.\n]{0,60}(by mistake|wrongly|galti se)/iu,
    title: 'The "I sent you money by mistake" trick',
    why: 'Often no money came: the SMS about it is false. If money did come, a direct refund can pull you into a fraud case.',
    todo: 'Look at your balance in the bank app. Let the bank settle it, and send nothing yourself.',
  },
  {
    id: 'charge', weight: 'bad',
    re: /(charged|debited|deducted|spent|purchase|transaction|payment|order|kat gaye|kata gaya|डेबिट|कट गए|कटे)[\s\S]{0,140}?(not (done |made |authori[sz]ed )?(by )?(you|u)\b|did ?n[o'’]?t|to (cancel|stop|block)|agar aapne nahi|नहीं किया)[\s\S]{0,60}?(?<![\d-])(?:\+?91[ -]?|0)?[6-9]\d{4}[ -]?\d{5}(?!\d)/iu,
    title: 'A payment you do not know, with a mobile number to call',
    why: 'The message names a payment so that you call in a fright. Banks give a number that starts with 1800 or 1860, not a mobile number.',
    todo: 'Do not call that number. Look at your account in the bank app, or call the number on the back of your card.',
  },
  {
    id: 'family', weight: 'warn',
    re: /(hi|hello|hey)[ ,]*(mum|mom|dad|papa|mummy|maa)[\s\S]{0,80}(new number|phone (is )?(broke|broken|lost|damaged))|(this is|it'?s) my new number[\s\S]{0,120}(money|pay|urgent|transfer)|(accident|hospital|emergency)[\s\S]{0,100}(send|transfer|need)[^.\n]{0,30}(money|rs|₹|paise)|(accident|hospital|emergency|musibat|अस्पताल|एक्सीडेंट)[\s\S]{0,100}(bhej\w*|transfer kar\w*|chahiye|भेज\S*|चाहिए)/iu,
    title: 'Someone close in trouble, from a new number',
    why: 'Cheats write as a son, daughter or friend who needs money fast.',
    todo: 'Call the person on the old number before you pay.',
  },
  {
    id: 'free', weight: 'warn',
    re: /(free|muft|फ्री|मुफ्त|मुफ़्त)[^.\n]{0,40}(recharge|laptop|mobile|smartphone|\d+ ?gb|gift|scooty|ration|रिचार्ज|लैपटॉप|मोबाइल)|(forward|share|send)[^.\n]{0,30}(\d+|all) (groups?|friends|people|contacts)|\d+ (groups?|logo|लोगों|ग्रुप)[^.\n]{0,20}(share|forward|bhej|शेयर|भेज)/iu,
    not: /(buy \d|free delivery|terms apply|\bT&C)/i,
    title: 'Something for free, or "forward this to all"',
    why: 'Messages about a free recharge or laptop spread because each reader must send them on. They collect data or show ads.',
    todo: 'Do not forward it. Look for the scheme on a .gov.in site.',
  },
];
const HURRY = /(within|in) (the )?(next )?\d+ ?(minutes?|mins?|hours?|hrs?)|immediately|urgent(ly)?|last warning|final notice|act now|right now|turant|jaldi|तुरंत|जल्दी/iu;

export function checkMessage(text: string, links: LinkReport[]): Sign[] {
  // Links are judged on their own; their words would only repeat the same sign.
  let t = ' ' + text.replace(/\s+/g, ' ') + ' ';
  const hasLink = links.some((l) => l.kind !== 'email');
  for (const l of links) t = t.split(l.raw).join(l.kind === 'email' ? ' ' : ' link ');
  if (t.trim().split(/\s+/).length < 3) return [];
  const phone = /(?<!\d)(?:\+?91[ -]?|0)?[6-9]\d{4}[ -]?\d{5}(?!\d)/.test(text);
  const out: Sign[] = [];
  const onlyKnown = hasLink && !phone && links.filter((l) => l.kind === 'web').every((l) => (l.owner || /\.(gov|bank|nic)\.in$/.test('.' + l.domain)) && !l.signs.some((x) => x.weight !== 'note' || x.id === 'chat'));
  for (const k of TRICKS) {
    if (!k.re.test(t) || k.not?.test(t)) continue;
    if (k.id === 'apkfile' && out.some((x) => x.id === 'challan')) continue;
    // "Share OTP 4321 with the driver after you got the parcel": shops and taxis really work this way.
    if (k.id === 'otp' && !phone && (!hasLink || onlyKnown) && /(deliver|parcel|package|courier|driver|captain|rider|ride|trip)/i.test(t) && /\b(otp|code|pin)\b\D{0,12}\d{4,6}\b|\b\d{4,6}\b[^.]{0,20}\b(otp|code|pin)\b/i.test(t)) {
      out.push(s('otp-door', 'warn', 'A code for a delivery or a ride', 'Some shops and taxi apps give you a code for the person at your door or in the car. Cheats ask for the same code on the phone, for a parcel that you did not order.', 'Say it only face to face, when the parcel is in your hand or you sit in the car. Never read out a code from your bank.'));
      continue;
    }
    let weight = k.weight;
    // The same words from a real site, with a real link, are less of a warning.
    if (weight === 'bad' && onlyKnown && ['power', 'kyc', 'parcel', 'points', 'tax', 'invest'].includes(k.id)) weight = k.id === 'power' || k.id === 'invest' ? 'warn' : 'note';
    if (k.id === 'free' && hasLink && !onlyKnown && /\b(share|forward|groups?)\b|शेयर|ग्रुप/i.test(t)) weight = 'bad';
    if (weight === 'bad' && !hasLink && !phone && ['power', 'kyc', 'parcel', 'points', 'tax'].includes(k.id)) weight = 'warn';
    out.push({ id: k.id, weight, title: k.title, why: k.why, todo: k.todo });
  }
  if ((hasLink || phone) && HURRY.test(t) && !onlyKnown) out.push(s('hurry', 'warn', 'It puts you under time pressure', 'Cheats want you to act before you think or ask someone.', 'Take your time. Nothing real is lost by checking for ten minutes.'));
  return out;
}

const RANK: Record<Weight, number> = { bad: 0, warn: 1, note: 2 };
export function analyse(text: string): Report {
  const found = findLinks(text);
  const links = found.slice(0, 30).map((x) => checkLink(x));
  if (INVISIBLE.test(text.replace(/[\u200c\u200d\ufe0f]/g, '')) && !links.some((l) => l.signs.some((x) => x.id === 'hidden')) && links.length)
    links[0].signs.push(s('hidden', 'warn', 'Hidden characters in the text', 'The text contains characters that you can not see. They are used to get past spam filters.'));
  const message = checkMessage(text, links);
  for (const l of links) l.signs.sort((a, b) => RANK[a.weight] - RANK[b.weight]);
  message.sort((a, b) => RANK[a.weight] - RANK[b.weight]);
  const all = [...message, ...links.flatMap((l) => l.signs)];
  const warns = all.filter((x) => x.weight === 'warn').length;
  const level: Level = all.some((x) => x.weight === 'bad') || warns >= 3 ? 'strong' : warns ? 'some' : 'none';
  return { links, message, level, left: found.length - links.length };
}
