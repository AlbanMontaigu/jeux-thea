/* thea-kit.js — petit kit commun aux jeux de Théa (copié tel quel dans chaque jeu).
 *
 * 1. Bouton 🌈 « retour à la liste des jeux » (https://thea.montaigu.org).
 *    Anti-sortie accidentelle : 1re tape = le bouton grossit et clignote,
 *    2e tape dans les 2,5 s = on part. Une tape isolée ne fait rien.
 * 2. Détection de mise à jour : toutes les 60 s (et au retour sur l'onglet), le kit
 *    relit la page et ses scripts/styles sur le serveur. Si quelque chose a changé
 *    depuis l'ouverture, un petit bouton 🔄 discret apparaît (par défaut en haut à droite,
 *    blanc translucide avec une pastille verte, sans clignoter) ; une tape = rechargement
 *    propre (vide aussi le cache hors ligne du jeu s'il en a un).
 *
 * 3. Bouton plein écran (4 coins qui s'écartent ; une fois en plein écran, ils se resserrent
 *    et une tape en sort). Caché si le navigateur ne sait pas faire (iPhone).
 *
 * Réglages par attributs sur la balise <script> :
 *   data-home="none"            pas de bouton 🌈 (ex. sur la page d'accueil elle-même)
 *   data-home-pos="top-left"    top-left | top-right | bottom-left | bottom-right
 *   data-update-pos="top-right"   top-right (défaut) | top-center | bottom-center | autres coins
 *   data-fs="none"              pas de bouton plein écran
 *   data-fs-pos="top-left"      coin du bouton plein écran ; s'il est dans le même coin que 🌈,
 *                               il se met juste à côté
 *   data-fs-after="#home"       au lieu d'un coin : bouton posé dans la page, juste après cet élément
 *                               (ex. dans une barre d'outils, pour ne rien cacher du jeu)
 *   data-period="60000"        intervalle de vérification en ms
 * Chaque bouton a la classe tk-btn + tk-home / tk-upd / tk-fs : un jeu peut les replacer en CSS.
 *
 * Rangement dans le jeu : TheaKit.dock(element) range les 3 boutons (🌈, plein écran, 🔄 quand il
 * apparaît) DANS cet élément (ex. la barre d'outils), en boutons normaux (classe tk-docked, taille
 * réglable par la variable CSS --tk-size) : plus rien ne flotte au-dessus du jeu.
 * TheaKit.dock(null) les remet à leur place d'origine. Sans appel à dock(), rien ne change.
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
    '.tk-upd{width:7vmin;height:7vmin;font-size:3.8vmin;background:rgba(255,255,255,.7);box-shadow:0 .4vmin 0 rgba(0,0,0,.12);opacity:.75;' +
    'animation:tk-fade .6s ease-out}' +
    '.tk-upd::after{content:"";position:absolute;top:.3vmin;right:.3vmin;width:1.8vmin;height:1.8vmin;border-radius:50%;background:#5fcf4f;border:.3vmin solid #fff}' +
    '.tk-upd:active{transform:scale(.9)}' +
    '.tk-top-left{top:2vmin;left:2vmin}.tk-top-right{top:2vmin;right:2vmin}' +
    '.tk-bottom-left{bottom:2vmin;left:2vmin}.tk-bottom-right{bottom:2vmin;right:2vmin}' +
    '.tk-top-center{top:2vmin;left:50%;margin-left:-5vmin}.tk-bottom-center{bottom:2vmin;left:50%;margin-left:-5vmin}' +
    '.tk-upd.tk-top-right{top:1.5vmin;right:1.5vmin}.tk-upd.tk-top-center,.tk-upd.tk-bottom-center{margin-left:-3.5vmin}' +
    '.tk-fs{width:10vmin;height:10vmin;padding:2.2vmin;background:rgba(255,255,255,.85);box-shadow:0 .6vmin 0 rgba(0,0,0,.15);opacity:.8}' +
    '.tk-fs svg{width:100%;height:100%;display:block}.tk-fs:active{transform:scale(.9)}' +
    '.tk-fs.tk-next.tk-top-left,.tk-fs.tk-next.tk-bottom-left{left:14vmin}.tk-fs.tk-next.tk-top-right,.tk-fs.tk-next.tk-bottom-right{right:14vmin}' +
    '.tk-fs.tk-inline{position:relative;flex:none;width:9vh;height:9vh;padding:2vh;z-index:auto}' +
    /* rangés dans un conteneur du jeu : plus de position fixe, taille donnée par --tk-size */
    '.tk-btn.tk-docked{position:relative;top:auto;right:auto;bottom:auto;left:auto;margin:0;flex:none;z-index:auto;' +
    'width:var(--tk-size,8vmin);height:var(--tk-size,8vmin);font-size:calc(var(--tk-size,8vmin) * .6)}' +
    '.tk-btn.tk-docked.tk-fs{padding:calc(var(--tk-size,8vmin) * .22)}' +
    '.tk-btn.tk-docked.armed{transform:scale(1.2)}' +
    '@keyframes tk-pulse{to{transform:scale(1.12)}}' +
    '@keyframes tk-pop{from{transform:scale(0)}to{transform:scale(1)}}' +
    '@keyframes tk-fade{from{opacity:0}to{opacity:.75}}';

  /* ---------- rangement (dock) ---------- */
  var dockEl = null, btns = [];          // btns : {b, home(), pos} dans l'ordre 🌈, plein écran, 🔄
  // rangé, un bouton perd ses classes de coin (tk-top-left, tk-next, tk-inline…), rendues au retour
  function put(x) {
    if (dockEl) { x.b.classList.remove.apply(x.b.classList, x.pos); x.b.classList.add('tk-docked'); dockEl.appendChild(x.b); }
    else { x.b.classList.remove('tk-docked'); x.b.classList.add.apply(x.b.classList, x.pos); x.home(); }
  }
  function track(b, home) {
    var pos = b.className.split(/\s+/).filter(function (c) { return /^tk-(top|bottom)-|^tk-(next|inline)$/.test(c); });
    var x = {b: b, home: home, pos: pos}; btns.push(x); put(x);
  }
  window.TheaKit = {
    dock: function (el) { dockEl = el || null; btns.forEach(put); }
  };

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
      track(home, function () { document.body.appendChild(home); });
    }

    /* ---------- 3. Plein écran ---------- */
    var de = document.documentElement;
    var canFs = !!(de.requestFullscreen || de.webkitRequestFullscreen);
    if (ds.fs !== 'none' && canFs) {
      var FS_IN = '<svg viewBox="0 0 100 100" fill="none" stroke="#5b3a29" stroke-width="11" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M10 36 V10 H36 M64 10 H90 V36 M90 64 V90 H64 M36 90 H10 V64"/></svg>';
      var FS_OUT = '<svg viewBox="0 0 100 100" fill="none" stroke="#5b3a29" stroke-width="11" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M36 10 V36 H10 M90 36 H64 V10 M64 90 V64 H90 M10 64 H36 V90"/></svg>';
      var isFs = function () { return !!(document.fullscreenElement || document.webkitFullscreenElement); };
      var fs = document.createElement('button');
      var fsPos = ds.fsPos || 'top-left';
      var after = ds.fsAfter && document.querySelector(ds.fsAfter);
      fs.className = 'tk-btn tk-fs ' + (after ? 'tk-inline' : 'tk-' + fsPos + (ds.home !== 'none' && fsPos === (ds.homePos || 'top-left') ? ' tk-next' : ''));
      fs.setAttribute('aria-label', 'Plein écran');
      var paint = function () { fs.innerHTML = isFs() ? FS_OUT : FS_IN; };
      paint();
      fs.addEventListener('click', function (e) {
        e.stopPropagation();
        try {
          var p = isFs() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document)
                         : (de.requestFullscreen || de.webkitRequestFullscreen).call(de);
          if (p && p.catch) p.catch(function () {});
        } catch (err) { /* refusé : tant pis */ }
      });
      document.addEventListener('fullscreenchange', paint);
      document.addEventListener('webkitfullscreenchange', paint);
      track(fs, function () { if (after) after.parentNode.insertBefore(fs, after.nextSibling); else document.body.appendChild(fs); });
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
      b.className = 'tk-btn tk-upd tk-' + (ds.updatePos || 'top-right');
      b.setAttribute('aria-label', 'Mettre à jour le jeu');
      b.textContent = '🔄';
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        b.disabled = true;
        var clear = (window.caches && caches.keys) ? caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }) : Promise.resolve();
        var sw = (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) ? navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.update().catch(function () {}); })); }) : Promise.resolve();
        Promise.all([clear, sw]).catch(function () {}).then(function () { location.reload(); });
      });
      track(b, function () { document.body.appendChild(b); });
    }
    check();
    setInterval(check, PERIOD);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
    window.addEventListener('online', check);
  });
})();
