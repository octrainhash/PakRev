/* Feedback Inbox: a push only rings. The message is then read with the private key saved on this device. */
const SHELL = 'fbin-shell-1', CFG = 'fbin-cfg';
self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(['./', './icons/192.png'])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(SHELL).then(c => c.put('./', k)); } return r; }).catch(() => caches.open(SHELL).then(c => c.match('./')))); });
const get = async () => { const r = await (await caches.open(CFG)).match('cfg'); return r ? r.json() : null; };
const put = async o => (await caches.open(CFG)).put('cfg', new Response(JSON.stringify(o)));
const call = async (cfg, o) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 22000); try { return await (await fetch(cfg.url, {method: 'POST', body: JSON.stringify(Object.assign({key: cfg.key}, o)), headers: {'Content-Type': 'text/plain;charset=utf-8'}, signal: c.signal})).json(); } finally { clearTimeout(t); } };
const raw = b => Uint8Array.from(atob(b.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b.length + 3) % 4)), c => c.charCodeAt(0));
const show = (title, body, tag) => self.registration.showNotification(title, {body, tag, icon: './icons/192.png', badge: './icons/192.png', renotify: !!tag, vibrate: [120, 60, 120], data: {go: './'}});
async function ring() {
  const cfg = await get(); let j = null;
  if (cfg) for (let i = 0; i < 2 && !j; i++) try { j = await call(cfg, {act: 'list', n: 8}); } catch (x) {}
  if (!j || !j.ok) return show('💬 New feedback', 'Tap to read it.', 'new');
  const seen = new Set(cfg.seen || []), fresh = j.items.filter(x => !seen.has(x.id)).slice(0, 5).reverse(), test = j.test > (cfg.test || 0);
  cfg.seen = j.items.map(x => x.id).concat(cfg.seen || []).slice(0, 60); cfg.test = Math.max(j.test || 0, cfg.test || 0); await put(cfg);
  for (const x of fresh) await show(x.kind.split(' ')[0] + ' ' + x.app + ': ' + x.kind.split(' ').slice(1).join(' '), x.text.slice(0, 400) + (x.place ? '\n' + x.place : ''), x.id);
  if (!fresh.length) await show(test ? '✅ Notifications work' : '💬 Feedback Inbox', test ? 'You will see new feedback here like this.' : 'Tap to see your feedback.', 'test');
  (await self.clients.matchAll({type: 'window'})).forEach(c => c.postMessage('new'));
}
self.addEventListener('push', e => e.waitUntil(ring()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(cs => { const c = cs.find(x => x.url.includes('/inbox/')); return c ? c.focus() : self.clients.openWindow('./'); })); });
self.addEventListener('pushsubscriptionchange', e => e.waitUntil((async () => { const cfg = await get(); if (!cfg) return; const h = await call(cfg, {act: 'hello'}); const s = await self.registration.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: raw(h.pub)}); await call(cfg, {act: 'on', endpoint: s.endpoint}); })()));
