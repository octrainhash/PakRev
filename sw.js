const CACHE = 'pakrev-v202612251922';
const CORE = ['./', './manifest.webmanifest', './favicon.png', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, {cache: 'no-cache'})))).then(() => self.skipWaiting())); });
const APP = CACHE.split('-')[0] + '-'; // old copies of this app only
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => { const old = ks.filter(k => k !== CACHE && k.startsWith(APP)); return Promise.all(old.map(k => caches.delete(k))).then(() => self.clients.claim()).then(() => old.length ? self.clients.matchAll({type: 'window'}).then(cs => cs.forEach(c => { try { c.navigate(c.url); } catch (x) {} })) : 0); })); });
const PAGE = (req, url) => url.origin === self.location.origin && url.pathname === new URL('./index.html', self.location).pathname ? new Request(new URL('./', self.location).href) : req; // ./ and ./index.html are one page: one stored copy
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return; if (req.url.includes('SWITCH.txt') || req.url.includes('/download/')) return; // the on/off switch is always read fresh
  const url = new URL(req.url);
  if (url.hostname.includes('openrouter.ai') || url.hostname.includes('anthropic.com') || url.hostname.includes('huggingface.co') || url.hostname.includes('hf.co') || url.hostname.includes('elevenlabs.io') || url.hostname.includes('googleapis.com')) return;
  if (req.mode === 'navigate' && url.origin === self.location.origin) { e.respondWith(fetch(req).then(res => { if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(PAGE(req, url), copy)); } return res; }).catch(() => caches.open(CACHE).then(c => c.match(req, {ignoreSearch: true})).then(h => h || caches.open(CACHE).then(c => c.match('./'))))); return; }
  e.respondWith(caches.open(CACHE).then(c => c.match(req, {ignoreSearch: true})).then(hit => {
    const net = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; }).catch(() => hit || caches.open(CACHE).then(c => c.match('./')));
    return hit || net;
  }));
});
