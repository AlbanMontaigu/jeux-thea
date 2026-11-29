/* thea-kit.js — petit kit commun aux jeux de Théa (copié tel quel dans chaque jeu).
 *
 * 1. Bouton 🌈 « retour à la liste des jeux » (https://thea.montaigu.org).
 *    Anti-sortie accidentelle : 1re tape = le bouton grossit et clignote,
 *    2e tape dans les 2,5 s = on part. Une tape isolée ne fait rien.
 * 2. Numéro de build et mise à jour. La page porte son numéro de build dans
 *    <meta name="thea-build" content="AAAAMMJJ-HHMM-empreinte"> (écrit par jeux-thea/tools/build.py,
 *    jamais à la main). Le kit l'affiche en tout petit en bas de l'écran. Toutes les 60 s (et au
 *    retour sur l'onglet), il relit le numéro du index.html du serveur : s'il diffère de celui de
 *    la page, un petit bouton 🔄 discret apparaît (par défaut en haut à droite, blanc translucide
 *    avec une pastille verte, sans clignoter) ; une tape = rechargement propre (vide aussi le cache
 *    hors ligne du jeu s'il en a un). Page sans numéro : ni affichage ni 🔄 (avertissement console).
 *
 * 3. Plein écran PAR DÉFAUT (Alban, 29/11/2026) : le navigateur exige un geste, donc la 1re tape
 *    n'importe où dans la page passe en plein écran (au lever du doigt, le geste du jeu n'est pas
 *    coupé). S'il en sort (geste retour de la tablette…), la tape suivante l'y remet. Seule une
 *    sortie par le bouton plein écran coupe ce retour automatique (jusqu'à ce qu'on y rentre par
 *    le bouton). Bouton plein écran : 4 coins qui s'écartent ; en plein écran ils se resserrent et
 *    une tape en sort. Rien de tout ça si le navigateur ne sait pas faire (iPhone).
 *
 * Réglages par attributs sur la balise <script> :
 *   data-home="none"            pas de bouton 🌈 (ex. sur la page d'accueil elle-même)
 *   data-home-pos="top-left"    top-left | top-right | bottom-left | bottom-right
 *   data-update-pos="top-right"   top-right (défaut) | top-center | bottom-center | autres coins
 *   data-update="auto"         nouvelle version = rechargement automatique, sans 🔄 (accueil : rien à
 *                               perdre ; jamais dans un jeu, ça couperait une partie). Une seule tentative
 *                               par numéro de build : si la page rechargée est encore l'ancienne, 🔄 apparaît
 *   data-fs="none"              pas de bouton plein écran (ni plein écran automatique)
 *   data-fs-auto="off"          bouton seul, pas de plein écran automatique à la 1re tape
 *   data-fs-pos="top-left"      coin du bouton plein écran ; s'il est dans le même coin que 🌈,
 *                               il se met juste à côté
 *   data-fs-after="#home"       au lieu d'un coin : bouton posé dans la page, juste après cet élément
 *                               (ex. dans une barre d'outils, pour ne rien cacher du jeu)
 *   data-build-pos="bottom-right"  bottom-right (défaut) | bottom-left | bottom-center ; "none" = caché
 *   data-period="60000"        intervalle de vérification en ms
 * Chaque bouton a la classe tk-btn + tk-home / tk-upd / tk-fs : un jeu peut les replacer en CSS.
 * Le numéro de build a la classe tk-build (texte, jamais touchable).
 *
 * Rangement dans le jeu : TheaKit.dock(element) range les 3 boutons (🌈, plein écran, 🔄 quand il
 * apparaît) DANS cet élément (ex. la barre d'outils), en boutons normaux (classe tk-docked, taille
 * réglable par la variable CSS --tk-size) : plus rien ne flotte au-dessus du jeu.
 * TheaKit.dock(null) les remet à leur place d'origine. Sans appel à dock(), rien ne change.
 * TheaKit.buildIn(element) range de même le numéro de build dans un élément du jeu (ex. un coin libre
 * d'un en-tête, quand le bas de l'écran est occupé par le jeu) ; TheaKit.buildIn(null) le remet en bas.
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
    /* numéro de build : minuscule, translucide, ne capte aucune tape */
    '.tk-build{position:fixed;z-index:2147483000;font:max(9px,1.4vmin)/1 system-ui,sans-serif;color:rgba(60,40,30,.4);' +
    'pointer-events:none;user-select:none;-webkit-user-select:none;white-space:nowrap}' +
    '.tk-build.tk-bottom-right{bottom:.5vmin;right:1vmin}.tk-build.tk-bottom-left{bottom:.5vmin;left:1vmin}' +
    '.tk-build.tk-bottom-center{bottom:.5vmin;left:50%;transform:translateX(-50%)}' +
    '.tk-build.tk-build-in{position:static;transform:none;margin:1vmin}' +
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
  var tag = null, tagHost = null, tagPos = '';  // numéro de build, l'élément qui l'accueille (null = en bas de l'écran), sa classe de coin
  function putTag() {
    if (!tag) return;
    tag.classList.toggle('tk-build-in', !!tagHost);
    tag.classList.toggle(tagPos, !tagHost);        // rangé, il perd son coin (sinon top/left du jeu + bottom/right du coin l'étirent)
    (tagHost || document.body).appendChild(tag);
  }
  window.TheaKit = {
    dock: function (el) { dockEl = el || null; btns.forEach(put); },
    buildIn: function (el) { tagHost = el || null; putTag(); }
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
      var enterFs = function () {
        try {
          var p = (de.requestFullscreen || de.webkitRequestFullscreen).call(de);
          if (p && p.catch) p.catch(function () {});
        } catch (err) { /* refusé : tant pis */ }
      };
      var autoFs = ds.fsAuto !== 'off';
      fs.addEventListener('click', function (e) {
        e.stopPropagation();
        if (isFs()) {
          autoFs = false;   // sortie voulue par un parent : on ne l'y remet plus tout seul
          try {
            var p = (document.exitFullscreen || document.webkitExitFullscreen).call(document);
            if (p && p.catch) p.catch(function () {});
          } catch (err) { /* tant pis */ }
        } else { autoFs = ds.fsAuto !== 'off'; enterFs(); }
      });
      // Plein écran par défaut : 1re tape n'importe où (sauf sur le bouton lui-même, qui gère seul).
      var autoTap = function (e) {
        if (!autoFs || isFs() || fs.contains(e.target)) return;
        enterFs();
      };
      document.addEventListener('pointerup', autoTap, true);
      document.addEventListener('touchend', autoTap, true);
      document.addEventListener('fullscreenchange', paint);
      document.addEventListener('webkitfullscreenchange', paint);
      track(fs, function () { if (after) after.parentNode.insertBefore(fs, after.nextSibling); else document.body.appendChild(fs); });
    }

    /* ---------- 2. Numéro de build et mise à jour ---------- */
    var META = /<meta\s+name="thea-build"\s+content="([^"]*)"/;
    var metaEl = document.querySelector('meta[name="thea-build"]');
    var BUILD = metaEl && metaEl.content;
    // 20261128-2341-a1b2c3 → « 28/11 23:41 · a1b2c3 »
    function label(b) {
      var m = /^(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)-(\w+)$/.exec(b);
      return m ? m[3] + '/' + m[2] + ' ' + m[4] + ':' + m[5] + ' · ' + m[6] : b;
    }
    if (!BUILD) console.warn('thea-kit : pas de <meta name="thea-build"> — lancer jeux-thea/tools/build.py ; pas de détection de mise à jour');
    else if (ds.buildPos !== 'none') {
      tag = document.createElement('div');
      tagPos = 'tk-' + (ds.buildPos || 'bottom-right');
      tag.className = 'tk-build';
      tag.setAttribute('aria-hidden', 'true');
      tag.textContent = label(BUILD);
      putTag();
    }
    // le numéro de build du index.html sur le serveur (jamais celui d'un cache)
    function serverBuild() {
      var p = location.pathname || '/';
      return fetch(p + '?tk=' + Date.now(), {cache: 'no-store', credentials: 'same-origin'})
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(function (t) { var m = META.exec(t); return m && m[1]; });
    }
    var shown = false;
    function check() {
      if (!BUILD || shown || document.hidden) return;
      serverBuild().then(function (b) {
        if (!b || b === BUILD) return;
        // auto : une seule tentative par numéro de build (si la page rechargée est encore l'ancienne, on
        // ne boucle pas : le bouton 🔄 prend le relais)
        var key = 'tk-auto-' + location.pathname, tried = null;
        try { tried = sessionStorage.getItem(key); } catch (err) {}
        if (ds.update === 'auto' && tried !== b) {
          try { sessionStorage.setItem(key, b); } catch (err) {}
          doUpdate();
        } else showUpdate();
      }).catch(function () { /* hors ligne, session Access expirée… on réessaiera */ });
    }
    // vide les caches, réveille le service worker, recharge (bouton 🔄 ou data-update="auto")
    function doUpdate() {
      shown = true;
      var clear = (window.caches && caches.keys) ? caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }) : Promise.resolve();
      var sw = (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) ? navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.update().catch(function () {}); })); }) : Promise.resolve();
      Promise.all([clear, sw]).catch(function () {}).then(function () { location.reload(); });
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
        doUpdate();
      });
      track(b, function () { document.body.appendChild(b); });
    }
    check();
    setInterval(check, PERIOD);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
    // page restaurée depuis le cache arrière/avant (bfcache) : pas de rechargement, donc on revérifie
    window.addEventListener('pageshow', function (e) { if (e.persisted) check(); });
    window.addEventListener('focus', check);
    window.addEventListener('online', check);
  });
})();
