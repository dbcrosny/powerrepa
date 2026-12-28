/* Atélio · fiche de suivi installée chez le client · créé par Anas (v123)
   Seul rôle : recevoir les notifications. Pas de cache des pages (la page du personnel n'est jamais touchée).
   Le serveur envoie une notification vide ; ici on relit l'état de chaque fiche suivie (suiviInfo) et on l'affiche. */
const CACHE = 'atelio-suivi';
async function load() { try { const c = await caches.open(CACHE); const r = await c.match('fiches'); return r ? await r.json() : []; } catch (e) { return []; } }
async function store(l) { const c = await caches.open(CACHE); await c.put('fiches', new Response(JSON.stringify(l))); }
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
/* v176 : appareil de l’équipe (réservations Atélio Résa) */
async function eq(v) { const c = await caches.open(CACHE); if (v === undefined) { const r = await c.match('equipe'); return r ? r.json() : null; } if (v) await c.put('equipe', new Response(JSON.stringify(v))); else await c.delete('equipe'); }
async function equipe() {
  try {
    const q = await eq(); if (!q) return false;
    const r = await fetch(q.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: 'equipeInfo', args: [{ b: q.b, k: q.k }], v: 49 }) });
    const s = (await r.json()).ok; if (!s) return false; if (!s.ok) { await eq(null); return false; }
    if (self.navigator.setAppBadge) self.navigator.setAppBadge(s.n).catch(() => {});
    const vu = q.vu || [], neuf = s.items.filter(x => !vu.includes(x.id));
    for (const x of neuf) await self.registration.showNotification('Nouvelle réservation', { body: x.model + ' · ' + x.panne + '\n' + x.quand, tag: 'resa-' + x.id, icon: 'icone-192.png', badge: 'icone-192.png', data: { url: './?app=resa' } });
    q.vu = s.items.map(x => x.id).concat(vu).slice(0, 40); await eq(q); return neuf.length > 0;
  } catch (e) { return false; }
}
self.addEventListener('message', e => {
  const f = e.data && e.data.fiche; if (!f || !f.api || !f.suivi) return;
  e.waitUntil((async () => { const l = (await load()).filter(x => !(x.b === f.b && x.suivi === f.suivi)); l.push(f); await store(l.slice(-10)); })());
});
self.addEventListener('push', e => e.waitUntil((async () => {
  const l = await load(); let shown = await equipe();
  for (const f of l) {
    try {
      const r = await fetch(f.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: 'suiviInfo', args: [{ b: f.b, suivi: f.suivi, t: f.t }], v: 49 }) });
      const s = (await r.json()).ok; if (!s || !s.ok) continue;
      if (s.etat !== f.etat) {
        f.etat = s.etat; shown = true;
        await self.registration.showNotification((s.shop && s.shop.nom) || 'Votre réparation', { body: s.titre + (s.model ? ' · ' + s.model : ''), tag: 'fiche-' + f.b + '-' + f.suivi, icon: 'icone-192.png', badge: 'icone-192.png', data: { url: f.url } });
      }
    } catch (err) {}
  }
  await store(l);
  if (!shown && !l.length && await eq()) await self.registration.showNotification('Atélio Résa', { body: 'Une réservation attend votre réponse.', tag: 'resa', icon: 'icone-192.png', data: { url: './?app=resa' } });
  else if (!shown) await self.registration.showNotification('Votre réparation', { body: 'Votre fiche a été mise à jour. Touchez pour la voir.', tag: 'maj', icon: 'icone-192.png', data: { url: (l[l.length - 1] || {}).url || './' } });
})()));
self.addEventListener('notificationclick', e => {
  e.notification.close(); const u = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => { for (const w of ws) if (w.url === u && 'focus' in w) return w.focus(); return self.clients.openWindow(u); }));
});
