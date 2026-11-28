/* thea-kit.js — petit kit commun aux jeux de Théa (copié tel quel dans chaque jeu).
 *
 * 1. Bouton 🌈 « retour à la liste des jeux » (https://thea.montaigu.org).
 *    Anti-sortie accidentelle : 1re tape = le bouton grossit et clignote,
 *    2e tape dans les 2,5 s = on part. Une tape isolée ne fait rien.
 * 2. Détection de mise à jour : toutes les 60 s (et au retour sur l'onglet), le kit
 *    relit la page et ses scripts/styles sur le serveur. Si quelque chose a changé
 *    depuis l'ouverture, un gros bouton 🔄 vert apparaît ; une tape = rechargement
 *    propre (vide aussi le cache hors ligne du jeu s'il en a un).
 *
 * Réglages par attributs sur la balise <script> :
 *   data-home="none"            pas de bouton 🌈 (ex. sur la page d'accueil elle-même)
 *   data-home-pos="top-left"    top-left | top-right | bottom-left | bottom-right
 *   data-update-pos="top-center"  top-center | bottom-center | coins (top-left…)
 *   data-period="60000"        intervalle de vérification en ms
 */
(function () {
  'use strict';
  var me = document.currentScript || {};
  var ds = (me && me.dataset) || {};
  var HUB = 'https://thea.montaigu.org/';
  var PERIOD = +ds.period || 60000;   // data-period (ms) : utile pour tester

  var css = '' +
    '.tk-btn{position:fixed;z-index:2147483000;display:flex;align-items:center;justify-content:center;border:none;border-radius:50%;' +
    'cursor:pointer;line-height:1;font-family:system-ui,"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif;' +
    '-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;touch-action:manipulation;transition:transform .2s}' +
    '.tk-home{width:10vmin;height:10vmin;font-size:6vmin;background:rgba(255,255,255,.85);box-shadow:0 .6vmin 0 rgba(0,0,0,.15);opacity:.8}' +
    '.tk-home.armed{transform:scale(1.45);opacity:1;animation:tk-pulse .5s ease-in-out infinite alternate}' +
    '.tk-upd{width:15vmin;height:15vmin;font-size:9vmin;background:#5fcf4f;border:1vmin solid #c8f5bd;box-shadow:0 1vmin 0 rgba(0,0,0,.18);' +
    'animation:tk-pop .5s ease-out,tk-pulse 1s ease-in-out .5s infinite alternate}' +
    '.tk-top-left{top:2vmin;left:2vmin}.tk-top-right{top:2vmin;right:2vmin}' +
    '.tk-bottom-left{bottom:2vmin;left:2vmin}.tk-bottom-right{bottom:2vmin;right:2vmin}' +
    '.tk-top-center{top:2vmin;left:50%;margin-left:-7.5vmin}.tk-bottom-center{bottom:2vmin;left:50%;margin-left:-7.5vmin}' +
    '@keyframes tk-pulse{to{transform:scale(1.12)}}' +
    '@keyframes tk-pop{from{transform:scale(0)}to{transform:scale(1)}}';

  function ready(fn) { if (document.body) fn(); else document.addEventListener('DOMContentLoaded', fn); }

  ready(function () {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    /* ---------- 1. Retour à la liste des jeux ---------- */
    if (ds.home !== 'none') {
      var home = document.createElement('button');
      home.className = 'tk-btn tk-home tk-' + (ds.homePos || 'top-left');
      home.setAttribute('aria-label', 'Tous les jeux');
      home.textContent = '🌈';
      var armedT = null;
      home.addEventListener('click', function (e) {
        e.stopPropagation();
        if (home.classList.contains('armed')) { location.href = HUB; return; }
        home.classList.add('armed');
        clearTimeout(armedT);
        armedT = setTimeout(function () { home.classList.remove('armed'); }, 2500);
      });
      document.body.appendChild(home);
    }

    /* ---------- 2. Détection de mise à jour ---------- */
    function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
    function assets() {
      var urls = [location.pathname || '/'];
      var nodes = document.querySelectorAll('script[src],link[rel="stylesheet"][href]');
      for (var i = 0; i < nodes.length; i++) {
        var u = new URL(nodes[i].src || nodes[i].href, location.href);
        if (u.origin === location.origin && u.pathname.indexOf('thea-kit.js') < 0) urls.push(u.pathname);
      }
      return urls;
    }
    function signature() {
      // on ignore la query (?v=…) pour relire le fichier « vivant », et on demande au serveur, jamais au cache
      return Promise.all(assets().map(function (p) {
        return fetch(p + (p.indexOf('?') < 0 ? '?' : '&') + 'tk=' + Date.now(), {cache: 'no-store', credentials: 'same-origin'})
          .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); });
      })).then(function (texts) { return hash(texts.join('\u0001')); });
    }
    var base = null, shown = false;
    function check() {
      if (shown || document.hidden) return;
      signature().then(function (sig) {
        if (base === null) { base = sig; return; }
        if (sig !== base) showUpdate();
      }).catch(function () { /* hors ligne, session Access expirée… on réessaiera */ });
    }
    function showUpdate() {
      shown = true;
      var b = document.createElement('button');
      b.className = 'tk-btn tk-upd tk-' + (ds.updatePos || 'top-center');
      b.setAttribute('aria-label', 'Mettre à jour le jeu');
      b.textContent = '🔄';
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        b.disabled = true;
        var clear = (window.caches && caches.keys) ? caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }) : Promise.resolve();
        var sw = (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) ? navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.update().catch(function () {}); })); }) : Promise.resolve();
        Promise.all([clear, sw]).catch(function () {}).then(function () { location.reload(); });
      });
      document.body.appendChild(b);
    }
    check();
    setInterval(check, PERIOD);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
    window.addEventListener('online', check);
  });
})();
