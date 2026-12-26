/* thea-kit.js — petit kit commun aux jeux de Théa (copié tel quel dans chaque jeu).
 *
 * 1. Bouton 🌈 « retour à la liste des jeux » (/ : l'accueil, même origine que les jeux
 *    depuis le 14/12/2026, chaque jeu est sous https://thea.montaigu.org/<jeu>/).
 *    Une tape suffit (Alban, 29/11/2026 ; avant : 2 tapes anti-sortie accidentelle).
 * 2. Numéro de build et mise à jour. La page porte son numéro de build dans
 *    <meta name="thea-build" content="AAAAMMJJ-HHMM-empreinte"> (écrit par jeux-thea/tools/build.py,
 *    jamais à la main). Le kit en affiche la date et l'heure (« 28/11 23:41 ») en tout petit, tout en
 *    haut à droite de l'écran, dans TOUS les jeux (Alban, 13/12/2026). Toutes les 60 s (et au
 *    retour sur l'onglet), il relit le numéro du index.html du serveur : s'il diffère de celui de
 *    la page, un petit bouton 🔄 discret apparaît (par défaut en haut à droite, juste sous la date, blanc translucide
 *    avec une pastille verte, sans clignoter) ; une tape = rechargement propre (vide aussi le cache
 *    hors ligne du jeu s'il en a un). Toujours un seul 🔄, même après plusieurs mises à jour ; il charge
 *    la toute dernière. Page sans numéro : ni affichage ni 🔄 (avertissement console).
 *
 * 3. Bouton plein écran ⛶ : 4 coins qui s'écartent ; en plein écran ils se resserrent et une tape
 *    en sort. Jamais de plein écran automatique (Alban, 07/12/2026) : seul ce bouton y fait entrer
 *    et sortir. Rien de tout ça si le navigateur ne sait pas faire (iPhone).
 *
 * Réglages par attributs sur la balise <script> :
 *   data-home="none"            pas de bouton 🌈 (ex. sur la page d'accueil elle-même)
 *   data-home-pos="top-left"    top-left | top-right | bottom-left | bottom-right
 *   data-update-pos="top-right"   top-right (défaut) | top-center | bottom-center | autres coins
 *   data-update="auto"         nouvelle version = rechargement automatique, sans 🔄 (accueil : rien à
 *                               perdre ; jamais dans un jeu, ça couperait une partie). Une seule tentative
 *                               par numéro de build : si la page rechargée est encore l'ancienne, 🔄 apparaît
 *   data-fs="none"              pas de bouton plein écran
 *                               (plus de plein écran automatique à la 1re tape : retiré à la demande d'Alban
 *                               le 07/12/2026 ; seul le bouton ⛶ y fait passer. data-fs-auto est ignoré)
 *   data-fs-pos="top-left"      coin du bouton plein écran ; s'il est dans le même coin que 🌈,
 *                               il se met juste à côté
 *   data-fs-after="#home"       au lieu d'un coin : bouton posé dans la page, juste après cet élément
 *                               (ex. dans une barre d'outils, pour ne rien cacher du jeu)
 *   data-build-pos="none"       date du build cachée (sinon toujours tout en haut à droite)
 *   data-period="60000"        intervalle de vérification en ms
 * Chaque bouton a la classe tk-btn + tk-home / tk-upd / tk-fs : un jeu peut les replacer en CSS.
 * Le numéro de build a la classe tk-build (texte, jamais touchable).
 *
 * Rangement dans le jeu : TheaKit.dock(element) range les 3 boutons (🌈, plein écran, 🔄 quand il
 * apparaît) DANS cet élément (ex. la barre d'outils), en boutons normaux (classe tk-docked, taille
 * réglable par la variable CSS --tk-size) : plus rien ne flotte au-dessus du jeu.
 * TheaKit.dock(null) les remet à leur place d'origine. Sans appel à dock(), rien ne change.
 * La date du build, elle, reste toujours en haut à droite de l'écran (plus de TheaKit.buildIn) : un jeu
 * laisse ce coin libre (≈ 10 × 3 vmin), ou ≈ 10 × 11 vmin s'il ne range pas 🔄 avec dock().
 *
 * 4. Bouton d'aide 👆 (Alban, 06/12/2026 : « l'aide ne doit pas venir seule »). L'aide d'un jeu ne
 *    s'affiche QUE quand l'enfant tape ce bouton ; si rien ne se passe pendant `idle` secondes, seul le
 *    bouton bouge (classe tk-nudge : il se dandine, bordure orange), il ne montre rien du jeu.
 *      var aide = TheaKit.help({ into: el, onAsk: fn, idle: 10 });
 *    into  : conteneur du jeu où poser le bouton (zone réservée, jamais sur le jeu) ; sans lui : coin bas gauche
 *    onAsk : appelé à la tape sur le bouton → le jeu montre son aide la plus claire, jusqu'à ce que l'enfant agisse
 *    idle  : secondes sans rien faire avant que le bouton bouge (défaut 10)
 *    aide.arm()  : nouvelle consigne / l'enfant a agi → le compte repart, le bouton se calme
 *    aide.stop() : plus rien à aider (menu, fin de partie) → ni compte ni dandinement
 *    aide.nudge() : le bouton bouge tout de suite (ex. un coup refusé : on montre où demander de l'aide)
 *    Toute tape dans la page (hors bouton) calme le bouton et relance le compte, tant qu'une consigne est
 *    armée et que l'aide n'a pas déjà été demandée pour elle. Taille : variable CSS --tk-help-size (12vmin).
 *
 * 5. « Montre-moi » bien visible (Alban, 07/12/2026 : l'aide « ne met pas assez en valeur ce qu'il faut
 *    faire »). Appelé par le onAsk d'un jeu :
 *      TheaKit.show({ on: [el, …], tap: el })            projecteur + main qui tape sur el
 *      TheaKit.show({ on: [outil, doudou], from: outil, to: doudou })   main qui glisse de l'un à l'autre
 *    L'écran s'assombrit sauf des trous ronds autour des cibles `on` (cercle doré qui pulse), et la main 👆
 *    rejoue le geste en boucle. Une cible = élément, {x,y,w,h} (px, écran) ou fonction qui renvoie l'un
 *    des deux (suivie à chaque image : ça marche si la cible bouge). `pad` (vmin, défaut 2.5), `min` (taille
 *    mini du trou, vmin, défaut 12). Rien ne capte les tapes. Disparaît à la première tape de l'enfant
 *    (hors 👆), à aide.arm()/aide.stop(), ou par TheaKit.hide().
 *
 * 6. Zones sûres (14/12/2026 : en appli installée sur Android, Chrome dessine sous la barre d'état et la barre
 *    de navigation). Le kit définit sur :root --sat / --sar / --sab / --sal = env(safe-area-inset-top/right/
 *    bottom/left, 0px) et en écarte ses propres boutons et la date. Chaque page (meta viewport avec
 *    viewport-fit=cover) s'en sert pour son conteneur racine et ses éléments fixés (padding: var(--sat) …) ;
 *    le décor peut passer sous les barres. Le voile de TheaKit.show couvre tout l'écran, barres comprises.
 *    Test : tools/safe-area-check.js (force 40 px en haut, 48 px en bas).
 *
 * 7. Recalcul de la mise en page (14/12/2026 : en appli installée sur Android, Chrome démarre avec une taille
 *    et des zones sûres provisoires puis les corrige SANS émettre `resize` ; les mises en page calculées en JS
 *    restaient figées jusqu'à un aller-retour en plein écran). Une sonde invisible (position:fixed; inset:0;
 *    padding: env(safe-area-inset-*)) suivie par ResizeObserver, plus visualViewport, orientationchange,
 *    pageshow, visibilitychange, fullscreenchange, display-mode et un filet au démarrage (image suivante,
 *    150 ms, 0,5 s, 1,5 s, 3 s après load) : si la géométrie a VRAIMENT changé (taille ou insets), le kit émet
 *    un `resize` synthétique (une fois par image au plus) et appelle les fonctions TheaKit.onLayout(fn).
 *    Un jeu ne fige donc jamais sa mise en page à l'init : il la calcule dans son écouteur `resize` (ou
 *    onLayout), sans toucher à l'état de la partie. TheaKit.relayout() force une vérification,
 *    TheaKit.layouts() = nombre de recalculs émis (tests). En appli installée hors plein écran, si Chrome
 *    donne encore des insets à 0, le kit reprend les derniers insets connus pour cet écran et cette
 *    orientation (mémorisés en localStorage, partagés par tous les jeux) et relit la meta viewport une fois
 *    pour que Chrome renvoie les vrais. Test : tools/relayout-check.js.
 */
(function () {
  'use strict';
  var me = document.currentScript || {};
  var ds = (me && me.dataset) || {};
  var HUB = '/';   // accueil : même origine que les jeux (thea.montaigu.org/<jeu>/, 14/12/2026)
  var PERIOD = +ds.period || 60000;   // data-period (ms) : utile pour tester

  var css = '' +
    /* zones sûres (barres système Android en appli installée, edge-to-edge, 14/12/2026) : chaque page s'écarte de
       --sat/--sar/--sab/--sal ; les tests les forcent (tools/safe-area-check.js) */
    ':root{--sat:env(safe-area-inset-top,0px);--sar:env(safe-area-inset-right,0px);--sab:env(safe-area-inset-bottom,0px);--sal:env(safe-area-inset-left,0px)}' +
    '.tk-btn{position:fixed;z-index:2147483000;display:flex;align-items:center;justify-content:center;border:none;border-radius:50%;' +
    'cursor:pointer;line-height:1;font-family:system-ui,"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif;' +
    '-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;touch-action:manipulation;transition:transform .2s}' +
    '.tk-home{width:10vmin;height:10vmin;font-size:6vmin;background:rgba(255,255,255,.85);box-shadow:0 .6vmin 0 rgba(0,0,0,.15);opacity:.8}' +
    '.tk-upd{width:7vmin;height:7vmin;font-size:3.8vmin;background:rgba(255,255,255,.7);box-shadow:0 .4vmin 0 rgba(0,0,0,.12);opacity:.75;' +
    'animation:tk-fade .6s ease-out}' +
    '.tk-upd::after{content:"";position:absolute;top:.3vmin;right:.3vmin;width:1.8vmin;height:1.8vmin;border-radius:50%;background:#5fcf4f;border:.3vmin solid #fff}' +
    '.tk-upd:active{transform:scale(.9)}' +
    '.tk-top-left{top:calc(2vmin + var(--sat));left:calc(2vmin + var(--sal))}.tk-top-right{top:calc(2vmin + var(--sat));right:calc(2vmin + var(--sar))}' +
    '.tk-bottom-left{bottom:calc(2vmin + var(--sab));left:calc(2vmin + var(--sal))}.tk-bottom-right{bottom:calc(2vmin + var(--sab));right:calc(2vmin + var(--sar))}' +
    '.tk-top-center{top:calc(2vmin + var(--sat));left:50%;margin-left:-5vmin}.tk-bottom-center{bottom:calc(2vmin + var(--sab));left:50%;margin-left:-5vmin}' +
    '.tk-upd.tk-top-right{top:calc(2.8vmin + max(9px,1.4vmin) + var(--sat));right:calc(2.5vmin + var(--sar))}.tk-upd.tk-top-center,.tk-upd.tk-bottom-center{margin-left:-3.5vmin}' +
    '.tk-fs{width:10vmin;height:10vmin;padding:2.2vmin;background:rgba(255,255,255,.85);box-shadow:0 .6vmin 0 rgba(0,0,0,.15);opacity:.8}' +
    '.tk-fs svg{width:100%;height:100%;display:block}.tk-fs:active{transform:scale(.9)}' +
    '.tk-fs.tk-next.tk-top-left,.tk-fs.tk-next.tk-bottom-left{left:calc(14vmin + var(--sal))}.tk-fs.tk-next.tk-top-right,.tk-fs.tk-next.tk-bottom-right{right:calc(14vmin + var(--sar))}' +
    '.tk-fs.tk-inline{position:relative;flex:none;width:9vh;height:9vh;padding:2vh;z-index:auto}' +
    /* rangés dans un conteneur du jeu : plus de position fixe, taille donnée par --tk-size */
    '.tk-btn.tk-docked{position:relative;top:auto;right:auto;bottom:auto;left:auto;margin:0;flex:none;z-index:auto;' +
    'width:var(--tk-size,8vmin);height:var(--tk-size,8vmin);font-size:calc(var(--tk-size,8vmin) * .6)}' +
    '.tk-btn.tk-docked.tk-fs{padding:calc(var(--tk-size,8vmin) * .22)}' +
    /* numéro de build : minuscule, translucide, ne capte aucune tape */
    '.tk-probe{position:fixed;left:0;top:0;right:0;bottom:0;box-sizing:border-box;visibility:hidden;pointer-events:none;z-index:-2147483000;' +
    'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)}' +
    '.tk-probe>div{width:100%;height:100%}' +
    '.tk-build{position:fixed;z-index:2147483000;font:max(9px,1.4vmin)/1 system-ui,sans-serif;color:rgba(60,40,30,.4);' +
    'pointer-events:none;user-select:none;-webkit-user-select:none;white-space:nowrap}' +
    '.tk-build{top:calc(2vmin + var(--sat));right:calc(2.5vmin + var(--sar))}' +
    /* bouton d'aide 👆 (main du doigt tendu, même dessin que la cuisine) et son dandinement */
    '.tk-help{position:relative;flex:none;width:var(--tk-help-size,12vmin);height:var(--tk-help-size,12vmin);padding:0;background:#fff;' +
    'border:.6vmin solid #ff8fb1;box-shadow:0 .8vmin 0 #ffb3cd}' +
    '.tk-help.tk-free{position:fixed;z-index:2147483000;left:calc(2vmin + var(--sal));bottom:calc(2vmin + var(--sab))}' +
    '.tk-help svg{width:65%;height:65%;display:block}.tk-help:active{transform:translateY(.6vmin);box-shadow:none}' +
    '.tk-help.tk-nudge{animation:tk-nudge 1.4s ease-in-out infinite;border-color:#ff9f1c;box-shadow:0 0 0 1vmin #ffd23f,0 .8vmin 0 #ffb3cd}' +
    '@keyframes tk-nudge{0%,60%,100%{transform:none}10%{transform:rotate(-14deg) scale(1.15)}20%{transform:rotate(14deg) scale(1.15)}' +
    '30%{transform:rotate(-10deg) scale(1.1)}40%{transform:rotate(8deg)}}' +
    '@keyframes tk-pop{from{transform:scale(0)}to{transform:scale(1)}}' +
    /* « montre-moi » : voile sombre troué + anneaux dorés + main */
    '.tk-spot{position:fixed;left:0;top:0;width:100vw;height:100vh;height:100lvh;z-index:2147482990;pointer-events:none;animation:tk-in .35s ease-out}' +
    /* perf. tablette : le voile et l'anneau fin sont peints une fois (redessinés seulement si une cible bouge) ; la pulsation
       est un anneau épais à part dont seule l'opacité s'anime (sur le GPU, sans repeindre l'écran) */
    '.tk-spot .tk-ring{fill:none;stroke:#ffd23f;stroke-width:.7vmin;opacity:.75}' +
    '.tk-glow,.tk-ring2{position:fixed;left:0;top:0;box-sizing:border-box;border-radius:50%;pointer-events:none;z-index:2147482991}' +
    '.tk-glow{border:1.6vmin solid #ffd23f;opacity:0;will-change:opacity;animation:tk-ring 1s ease-in-out infinite alternate}' +
    '.tk-ring2{border:.45vmin solid rgba(255,255,255,.9);z-index:2147482992}' +
    '@keyframes tk-ring{from{opacity:0}to{opacity:1}}' +
    '@keyframes tk-in{from{opacity:0}to{opacity:1}}' +
    '.tk-hand{position:fixed;left:0;top:0;width:15vmin;height:15vmin;z-index:2147483001;pointer-events:none;' +
    'will-change:transform,opacity}.tk-hand svg{width:100%;height:100%;display:block;overflow:visible}' +
    '.tk-tapfx{position:fixed;z-index:2147483000;pointer-events:none;border-radius:50%;border:.9vmin solid #fff;' +
    'width:12vmin;height:12vmin;margin:-6vmin 0 0 -6vmin;animation:tk-tapfx .6s ease-out forwards}' +
    '@keyframes tk-tapfx{from{transform:scale(.3);opacity:1}to{transform:scale(1.6);opacity:0}}' +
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
  var tag = null;                        // date du build, toujours en haut à droite de l'écran
  var HAND = '<svg viewBox="0 0 100 100"><path d="M40 8 Q48 2 54 8 L56 46 Q62 40 70 44 Q78 42 82 50 Q90 50 90 60 L88 80 Q84 96 64 96 L50 96 ' +
    'Q36 96 30 84 L18 62 Q14 54 22 52 Q28 52 34 60 L36 64 L36 14 Q36 10 40 8Z" fill="#ffe0c2" stroke="#5b3a29" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M56 46 L57 62 M70 44 L71 62" stroke="#5b3a29" stroke-width="3" stroke-linecap="round"/></svg>';
  // main de « montre-moi » : son ombre est dessinée dans le SVG (peinte une fois avec la main), pas un filter CSS
  // drop-shadow que le GPU recalculerait à chaque image pendant que la main bouge
  var HAND_SHADOW = HAND.replace('<svg viewBox="0 0 100 100">', '<svg viewBox="0 0 100 100"><defs><filter id="tk-hand-sh" x="-30%" y="-30%" width="160%" height="160%">' +
    '<feGaussianBlur stdDeviation="2"/></filter></defs><path filter="url(#tk-hand-sh)" transform="translate(0 5.3)" fill="rgba(0,0,0,.45)" d="' +
    HAND.match(/d="([^"]+)"/)[1] + '"/>');
  /* 5. « montre-moi » : projecteur sur les cibles + main qui rejoue le geste */
  var SVGNS = 'http://www.w3.org/2000/svg', shown = null;
  function vmin() { return Math.min(innerWidth, innerHeight) / 100; }
  function rectOf(t) {
    if (typeof t === 'function') t = t();
    if (!t) return null;
    if (t.getBoundingClientRect) {
      if (!t.isConnected) return null;
      var r = t.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height };
    }
    return { x: t.x, y: t.y, w: t.w || 0, h: t.h || 0 };
  }
  function center(t) { var r = rectOf(t); return r && { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }
  function hideShow() {
    if (!shown) return;
    cancelAnimationFrame(shown.raf); shown.svg.remove(); shown.hand.remove(); shown.extra.forEach(function (e) { e.remove(); }); shown = null;
  }
  function show(o) {
    hideShow(); o = o || {};
    var on = [].concat(o.on || o.tap || o.from || []).filter(Boolean);
    if (!on.length) return;
    var from = o.from || o.tap || on[0], to = o.to || null;
    var svg = document.createElementNS(SVGNS, 'svg'); svg.setAttribute('class', 'tk-spot');
    var id = 'tk-mask-' + Date.now();
    svg.innerHTML = '<defs><mask id="' + id + '"><rect x="0" y="0" width="100%" height="100%" fill="#fff"/></mask></defs>' +
      '<rect x="0" y="0" width="100%" height="100%" fill="rgba(20,10,40,.6)" mask="url(#' + id + ')"/>';
    var mask = svg.querySelector('mask'), holes = on.map(function () {
      var h = document.createElementNS(SVGNS, 'rect'); h.setAttribute('fill', '#000'); mask.appendChild(h);
      var r1 = document.createElementNS(SVGNS, 'rect'); r1.setAttribute('class', 'tk-ring'); svg.appendChild(r1);
      var g = document.createElement('div'); g.className = 'tk-glow';
      var r2 = document.createElement('div'); r2.className = 'tk-ring2';
      return [h, r1, g, r2];
    });
    var hand = document.createElement('div'); hand.className = 'tk-hand'; hand.innerHTML = HAND_SHADOW; hand.style.transformOrigin = '45% 6%';
    document.body.appendChild(svg);
    holes.forEach(function (e) { document.body.appendChild(e[2]); document.body.appendChild(e[3]); });
    document.body.appendChild(hand);
    var t0 = performance.now(), lastPress = -1, lastKey = '';
    var s = shown = { svg: svg, hand: hand, raf: 0, extra: [].concat.apply([], holes.map(function (e) { return [e[2], e[3]]; })) };
    function ring(el, x, y, w, h, rx, sw) {         // anneau HTML centré sur le bord du trou (comme un trait SVG)
      if (!w) { el.style.display = 'none'; return; }
      el.style.display = ''; el.style.width = (w + sw) + 'px'; el.style.height = (h + sw) + 'px'; el.style.borderRadius = (rx + sw / 2) + 'px';
      el.style.transform = 'translate(' + (x - sw / 2) + 'px,' + (y - sw / 2) + 'px)';
    }
    function place(p, sc, op) {   // le bout du doigt (≈ 45 %, 6 % du dessin) sur le point p
      var w = 15 * vmin();
      hand.style.opacity = op;
      hand.style.transform = 'translate(' + (p.x - .45 * w) + 'px,' + (p.y - .06 * w) + 'px) scale(' + sc + ')';
    }
    function tapFx(p) {
      var f = document.createElement('div'); f.className = 'tk-tapfx'; f.style.left = p.x + 'px'; f.style.top = p.y + 'px';
      document.body.appendChild(f); setTimeout(function () { f.remove(); }, 700);
    }
    function frame(now) {
      if (shown !== s) return;
      var vm = vmin(), pad = (o.pad != null ? o.pad : 2.5) * vm, mn = (o.min != null ? o.min : 12) * vm;
      // trous : recalculés à chaque image (une cible peut bouger), mais le DOM n'est touché que s'ils ont changé
      var boxes = on.map(function (t) {
        var r = rectOf(t); if (!r) return null;
        var w = Math.max(r.w + 2 * pad, mn), h = Math.max(r.h + 2 * pad, mn);
        return [Math.round(r.x + r.w / 2 - w / 2), Math.round(r.y + r.h / 2 - h / 2), Math.round(w), Math.round(h)];
      }), key = JSON.stringify(boxes) + vm;
      if (key !== lastKey) {
        lastKey = key;
        boxes.forEach(function (b, i) {
          var els = holes[i], x = b ? b[0] : 0, y = b ? b[1] : 0, w = b ? b[2] : 0, h = b ? b[3] : 0, rx = Math.min(w, h) / 2;
          [els[0], els[1]].forEach(function (e) { e.setAttribute('x', x); e.setAttribute('y', y); e.setAttribute('width', w); e.setAttribute('height', h);
            e.setAttribute('rx', rx); e.setAttribute('ry', rx); });
          ring(els[2], x, y, w, h, rx, 1.6 * vm); ring(els[3], x, y, w, h, rx, .45 * vm);
        });
      }
      var a = center(from), b = to && center(to), k = (now - t0) / 1000;
      if (a && b) {                                   // glisser : apparaît, appuie, emmène, lâche, s'efface (2,6 s)
        var c = k % 2.6, cyc = Math.floor(k / 2.6);
        if (c < .35) place(a, 1, c / .35);
        else if (c < .6) { place(a, .85, 1); if (lastPress !== cyc) { lastPress = cyc; tapFx(a); } }
        else if (c < 1.8) { var e = (c - .6) / 1.2; e = e < .5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2;
          place({ x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e - Math.sin(e * Math.PI) * 6 * vmin() }, .85, 1); }
        else if (c < 2.05) place(b, 1, 1);
        else place(b, 1, Math.max(0, 1 - (c - 2.05) / .35));
      } else if (a) {                                 // taper : la main descend, appuie (onde blanche), remonte (1,3 s)
        var c2 = k % 1.3, cy2 = Math.floor(k / 1.3), up = 4 * vmin();
        if (c2 < .45) place({ x: a.x, y: a.y + up * (1 - c2 / .45) }, 1, Math.min(1, k / .3));
        else if (c2 < .7) { place(a, .82, 1); if (lastPress !== cy2) { lastPress = cy2; tapFx(a); } }
        else place({ x: a.x, y: a.y + up * ((c2 - .7) / .6) }, 1, 1);
      } else hand.style.opacity = 0;
      s.raf = requestAnimationFrame(frame);
    }
    s.raf = requestAnimationFrame(frame);
  }
  // la première tape de l'enfant (hors bouton 👆) range le projecteur : il a compris, il agit
  document.addEventListener('pointerdown', function (e) {
    if (shown && !(e.target.closest && e.target.closest('.tk-help'))) hideShow();
  }, true);

  /* 4. bouton d'aide : l'aide ne vient jamais seule */
  function help(o) {
    o = o || {};
    var idle = o.idle > 0 ? o.idle : 10, timer = null, armed = false, asked = false;
    var b = document.createElement('button');
    b.className = 'tk-btn tk-help' + (o.into ? '' : ' tk-free');
    b.setAttribute('aria-label', 'Montre-moi');
    b.innerHTML = HAND;
    (o.into || document.body).appendChild(b);
    // attente = gsap.delayedCall si le jeu a GSAP (les tests accélèrent le temps du jeu), sinon setTimeout
    function calm() { if (timer) { if (timer.kill) timer.kill(); else clearTimeout(timer); } timer = null; b.classList.remove('tk-nudge'); }
    function fire() { timer = null; b.classList.add('tk-nudge'); }
    function count() { calm(); if (armed && !asked) timer = window.gsap ? gsap.delayedCall(idle, fire) : setTimeout(fire, idle * 1000); }
    b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    b.addEventListener('click', function (e) {
      e.stopPropagation(); calm(); asked = true;
      if (o.onAsk) o.onAsk();
    });
    document.addEventListener('pointerdown', function () { if (armed && !asked) count(); else calm(); }, true);
    return {
      button: b,
      arm: function () { hideShow(); armed = true; asked = false; count(); },
      stop: function () { hideShow(); armed = false; asked = false; calm(); },
      nudge: function () { if (armed && !asked) { calm(); fire(); } },   // tout de suite (ex. coup refusé qui bloquerait)
      nudging: function () { return b.classList.contains('tk-nudge'); }
    };
  }
  /* ---------- 7. Recalcul de la mise en page (voir en-tête) ---------- */
  var lay = { n: 0, key: null, hooks: [], raf: 0, probe: null, nudged: false };
  var SA = ['top', 'right', 'bottom', 'left'], SV = ['--sat', '--sar', '--sab', '--sal'];
  function standalone() {
    return !!((window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: minimal-ui)').matches)) || navigator.standalone);
  }
  function isFull() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function insets() {
    if (!lay.probe) return [0, 0, 0, 0];
    var c = getComputedStyle(lay.probe);
    return SA.map(function (k) { return Math.round(parseFloat(c['padding' + k[0].toUpperCase() + k.slice(1)]) || 0); });
  }
  function memKey() {
    var a = screen.width, b = screen.height;
    return 'tk-sa-' + Math.min(a, b) + 'x' + Math.max(a, b) + '-' + (innerWidth > innerHeight ? 'l' : 'p');
  }
  // appli installée, hors plein écran : insets réels mémorisés, ou derniers insets connus si Chrome dit encore 0
  function memo(ins) {
    var root = document.documentElement.style, used = false;
    if (standalone() && !isFull()) {
      if (ins[0] + ins[1] + ins[2] + ins[3] > 0) { try { localStorage.setItem(memKey(), ins.join(',')); } catch (e) {} }
      else {
        var m = null; try { m = localStorage.getItem(memKey()); } catch (e) {}
        if (m) {
          m = m.split(',');
          SV.forEach(function (v, i) { root.setProperty(v, 'max(env(safe-area-inset-' + SA[i] + ',0px),' + (+m[i] || 0) + 'px)'); });
          used = true;
        }
        if (!lay.nudged && document.readyState === 'complete') nudge();
      }
    }
    if (!used && root.getPropertyValue('--sat')) SV.forEach(function (v) { root.removeProperty(v); });
    return used;
  }
  // relit la meta viewport (une seule fois) : Chrome réévalue le bord à bord et renvoie ses insets
  function nudge() {
    lay.nudged = true;
    var vp = document.querySelector('meta[name="viewport"]');
    if (!vp || !/viewport-fit\s*=\s*cover/.test(vp.content)) return;
    var c = vp.content;
    vp.content = c.replace(/,?\s*viewport-fit\s*=\s*cover/, '');
    requestAnimationFrame(function () { requestAnimationFrame(function () { vp.content = c; schedule(); }); });
  }
  function geomKey(used) {
    var v = window.visualViewport, ins = insets(), p = lay.probe && lay.probe.firstChild;
    return [innerWidth, innerHeight, v ? Math.round(v.width) + 'x' + Math.round(v.height) : '',
      p ? p.clientWidth + 'x' + p.clientHeight : '', ins.join(','), used ? 'm' : ''].join('|');
  }
  function measure(emit) {
    lay.raf = 0;
    var used = memo(insets()), k = geomKey(used);
    if (k === lay.key) return;
    var first = lay.key === null;
    lay.key = k;
    if (first || !emit) return;
    lay.n++;
    try { window.dispatchEvent(new Event('resize')); } catch (e) {}
    lay.hooks.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
  }
  function schedule() { if (!lay.raf) lay.raf = requestAnimationFrame(function () { measure(true); }); }
  function startLayout() {
    var p = lay.probe = document.createElement('div');
    p.className = 'tk-probe'; p.setAttribute('aria-hidden', 'true');
    p.appendChild(document.createElement('div'));
    document.body.appendChild(p);
    measure(false);
    if (window.ResizeObserver) { var ro = new ResizeObserver(schedule); ro.observe(p); ro.observe(p.firstChild); }
    // un vrai resize : les jeux l'ont déjà reçu, on note seulement la nouvelle géométrie (pas de doublon)
    window.addEventListener('resize', function (e) { if (e.isTrusted) requestAnimationFrame(function () { measure(false); }); });
    if (window.visualViewport) visualViewport.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', function () { schedule(); setTimeout(schedule, 300); });
    window.addEventListener('pageshow', schedule);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) schedule(); });
    document.addEventListener('fullscreenchange', schedule);
    document.addEventListener('webkitfullscreenchange', schedule);
    if (window.matchMedia) {
      var mq = matchMedia('(display-mode: standalone)');
      if (mq.addEventListener) mq.addEventListener('change', schedule); else if (mq.addListener) mq.addListener(schedule);
    }
    var net = function () { schedule(); [150, 500, 1500, 3000].forEach(function (t) { setTimeout(schedule, t); }); };
    if (document.readyState === 'complete') net(); else window.addEventListener('load', net);
  }

  window.TheaKit = {
    onLayout: function (fn) { if (typeof fn === 'function') lay.hooks.push(fn); },
    relayout: function () { schedule(); },
    layouts: function () { return lay.n; },
    dock: function (el) { dockEl = el || null; btns.forEach(put); },
    show: function (o) { ready(function () { show(o); }); },
    hide: hideShow,
    showing: function () { return !!shown; },
    // appelé depuis le script du jeu (fin de page) : le bouton existe tout de suite ; sinon il arrive au chargement
    help: function (o) {
      var h = {button: null, arm: function () { h.pending = 'arm'; }, stop: function () { h.pending = null; }, nudge: function () {}, nudging: function () { return false; }};
      ready(function () { var p = h.pending, r = help(o); for (var k in r) h[k] = r[k]; if (p) h.arm(); });
      return h;
    }
  };

  function ready(fn) { if (document.body) fn(); else document.addEventListener('DOMContentLoaded', fn); }

  ready(function () {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    startLayout();

    /* ---------- 1. Retour à la liste des jeux ---------- */
    if (ds.home !== 'none') {
      var home = document.createElement('button');
      home.className = 'tk-btn tk-home tk-' + (ds.homePos || 'top-left');
      home.setAttribute('aria-label', 'Tous les jeux');
      home.textContent = '🌈';
      home.addEventListener('click', function (e) {
        e.stopPropagation();
        location.href = HUB;   // une tape suffit (Alban, 29/11/2026)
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
      fs.addEventListener('click', function (e) {
        e.stopPropagation();
        if (isFs()) {
          try {
            var p = (document.exitFullscreen || document.webkitExitFullscreen).call(document);
            if (p && p.catch) p.catch(function () {});
          } catch (err) { /* tant pis */ }
        } else enterFs();
      });
      // Pas de plein écran automatique (Alban, 07/12/2026) : seul ce bouton y fait passer.
      document.addEventListener('fullscreenchange', paint);
      document.addEventListener('webkitfullscreenchange', paint);
      track(fs, function () { if (after) after.parentNode.insertBefore(fs, after.nextSibling); else document.body.appendChild(fs); });
    }

    /* ---------- 2. Numéro de build et mise à jour ---------- */
    var META = /<meta\s+name="thea-build"\s+content="([^"]*)"/;
    var metaEl = document.querySelector('meta[name="thea-build"]');
    var BUILD = metaEl && metaEl.content;
    // 20261128-2341-a1b2c3 → « 28/11 23:41 » (affichage seul : l'empreinte reste dans la meta, Alban 13/12/2026)
    function label(b) {
      var m = /^(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)-(\w+)$/.exec(b);
      return m ? m[3] + '/' + m[2] + ' ' + m[4] + ':' + m[5] : b;
    }
    if (!BUILD) console.warn('thea-kit : pas de <meta name="thea-build"> — lancer jeux-thea/tools/build.py ; pas de détection de mise à jour');
    else if (ds.buildPos !== 'none') {
      tag = document.createElement('div');
      tag.className = 'tk-build';
      tag.setAttribute('aria-hidden', 'true');
      tag.textContent = label(BUILD);
      document.body.appendChild(tag);
    }
    // le numéro de build du index.html sur le serveur (jamais celui d'un cache)
    function serverBuild() {
      var p = location.pathname || '/';
      return fetch(p + '?tk=' + Date.now(), {cache: 'no-store', credentials: 'same-origin'})
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(function (t) { var m = META.exec(t); return m && m[1]; });
    }
    // un seul 🔄, toujours (Alban, 13/12/2026) : focus, visibilitychange, online et la minuterie arrivent
    // souvent ensemble ; sans « busy », chaque vérification en vol créait son propre bouton
    var shown = false, busy = false, updBtn = null;
    function check() {
      if (!BUILD || shown || busy || document.hidden) return;
      busy = true;
      serverBuild().then(function (b) {
        busy = false;
        if (!b || b === BUILD || shown) return;
        // auto : une seule tentative par numéro de build (si la page rechargée est encore l'ancienne, on
        // ne boucle pas : le bouton 🔄 prend le relais)
        var key = 'tk-auto-' + location.pathname, tried = null;
        try { tried = sessionStorage.getItem(key); } catch (err) {}
        if (ds.update === 'auto' && tried !== b) {
          try { sessionStorage.setItem(key, b); } catch (err) {}
          doUpdate();
        } else showUpdate();
      }).catch(function () { busy = false; /* hors ligne, session Access expirée… on réessaiera */ });
    }
    // vide les caches, réveille le service worker, recharge (bouton 🔄 ou data-update="auto")
    function doUpdate() {
      shown = true;
      // tous les jeux partagent l'origine (14/12/2026) : on ne vide que les caches de CE jeu,
      // nommés « <jeu>-<build> » par son sw.js, <jeu> = 1er segment du chemin (/cuisine/ → cuisine-…)
      var seg = (location.pathname.split('/')[1] || '');
      // sur l'accueil (pas de segment) : aucun, sinon sa mise à jour effaçait la copie hors ligne de tous les jeux (26/12/2026)
      var mine = function (k) { return !!seg && k.indexOf(seg + '-') === 0; };
      var clear = (window.caches && caches.keys) ? caches.keys().then(function (ks) { return Promise.all(ks.filter(mine).map(function (k) { return caches.delete(k); })); }) : Promise.resolve();
      var sw = (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) ? navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.update().catch(function () {}); })); }) : Promise.resolve();
      var late = new Promise(function (ok) { setTimeout(ok, 5000); });   // réseau qui traîne : on recharge quand même
      Promise.race([Promise.all([clear, sw]).catch(function () {}), late]).then(function () { location.reload(); });
    }
    // idempotent : le bouton recharge toujours la toute dernière version (index.html sans cache, caches vidés)
    function showUpdate() {
      shown = true;
      if (updBtn || document.querySelector('.tk-upd')) return;
      var b = updBtn = document.createElement('button');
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
    setInterval(function () { if (!document.hidden) check(); }, PERIOD);   // onglet caché : rien (visibilitychange revérifie au retour)
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
    // page restaurée depuis le cache arrière/avant (bfcache) : pas de rechargement, donc on revérifie
    window.addEventListener('pageshow', function (e) { if (e.persisted) check(); });
    window.addEventListener('focus', check);
    window.addEventListener('online', check);
  });
})();
