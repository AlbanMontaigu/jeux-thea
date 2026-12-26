/* thea-sw.js — mode hors ligne commun aux jeux de Théa. Source : jeux-thea, recopié par tools/sync.py, jamais modifié dans un jeu.
 * Le sw.js d'un jeu ne contient que ses données :
 *   const VERSION = '<jeu>-<build>';            // écrit par tools/build.py
 *   const FILES = ['./', './index.html', …, './thea-sw.js'];
 *   importScripts('./thea-sw.js');
 * D'abord le réseau (dernière version), sinon la copie gardée. Test : tools/kit-sw-check.js. */
/* global VERSION, FILES */
'use strict';

// no-cache : revalidé auprès du serveur (304 si inchangé), jamais un vieux fichier du cache HTTP mêlé aux nouveaux (16/12/2026)
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});

// seulement les caches de CE jeu (« <jeu>-<build> ») : tous les jeux partagent l'origine thea.montaigu.org (14/12/2026)
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION && k.split('-')[0] === VERSION.split('-')[0]).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;   // météo, accueil, autres jeux
  if (url.searchParams.has('tk')) return;                       // contrôle de mise à jour du kit (chaque minute) : jamais gardé
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(res => {
      // ni erreur, ni page de connexion, ni morceau de fichier (206) dans la copie hors ligne
      if (res.status === 200 && !res.redirected) {
        const copy = res.clone();
        e.waitUntil(caches.open(VERSION).then(c => c.put(e.request, copy)).catch(() => {}));
      }
      return res;
    }).catch(() => caches.open(VERSION)
      .then(c => c.match(e.request, { ignoreSearch: true }))
      .then(hit => hit || Response.error()))
  );
});
