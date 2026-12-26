# Framework des jeux de Théa

Référence unique pour développer, faire évoluer et tester les jeux de Théa (accueil https://thea.montaigu.org, chaque jeu sous `/<jeu>/`).
Décidé le 28/11/2026 avec Alban. **Lire ce fichier par section, pas en entier** : le sommaire suffit pour savoir où aller.

> Source unique : dépôt `jeux-thea`, `docs/FRAMEWORK.md`. Les copies dans les jeux sont écrites par `jeux-thea/tools/sync.py` : **ne jamais modifier une copie**, modifier la source puis synchroniser.

## Sommaire

1. [Pourquoi ce framework](#1-pourquoi-ce-framework)
2. [La pile retenue](#2-la-pile-retenue)
3. [Règles de conception (niveau 3 ans)](#3-règles-de-conception-niveau-3-ans)
4. [Structure d'un jeu](#4-structure-dun-jeu)
5. [Chargement des bibliothèques](#5-chargement-des-bibliothèques)
6. [GSAP : aide-mémoire](#6-gsap--aide-mémoire)
7. [Sons : Howler.js](#7-sons--howlerjs)
8. [Fête de fin : canvas-confetti](#8-fête-de-fin--canvas-confetti)
9. [Le kit commun `thea-kit.js`](#9-le-kit-commun-thea-kitjs)
10. [Tests avant mise en ligne](#10-tests-avant-mise-en-ligne)
11. [Mise en ligne](#11-mise-en-ligne)
12. [Économie de tokens : règles pour Claude](#12-économie-de-tokens--règles-pour-claude)
13. [Migrer un jeu existant](#13-migrer-un-jeu-existant)
14. [Ce qu'on n'utilise pas, et pourquoi](#14-ce-quon-nutilise-pas-et-pourquoi)
15. [Créer un nouveau jeu : check-list](#15-créer-un-nouveau-jeu--check-list)
16. [Workspace de développement](#16-workspace-de-développement)
17. [Performance sur tablette](#17-performance-sur-tablette)
18. [Images peintes : `gpt-img.py`](#18-images-peintes--gpt-imgpy)

---

## 1. Pourquoi ce framework

Les premiers jeux ont été écrits en vibe coding pur : Claude a tout réinventé (glisser-déposer, enchaînements d'animations à coups de `setTimeout`, minuteries d'indices). Résultat : beaucoup de code moteur fait main, à relire à chaque session et à déboguer.

Objectifs :
- **Moins de code inventé** : s'appuyer sur des bibliothèques éprouvées que Claude connaît bien, donc moins de bugs.
- **Moins de tokens** : moins de lignes à relire, moins d'allers-retours de correction.
- **Aller plus loin** : animations plus riches (courbes, rebonds, transitions) sans exploser la taille du code.

Principe : on garde **HTML + CSS + SVG + JavaScript pur** (le DOM), parce que les dessins vectoriels et les emoji restent nets à toutes les tailles, et on remplace seulement le moteur bricolé par des bibliothèques.

## 2. La pile retenue

| Rôle | Outil | Version figée | Licence | Maîtrise par Claude |
|---|---|---|---|---|
| Animations, enchaînements, glisser-déposer | **GSAP** (cœur + Draggable + MotionPathPlugin + Flip + InertiaPlugin) | 3.15.1 | Standard « no charge » (gratuit, tous les modules depuis 2025) | Très bonne |
| Effets avancés (optionnels) | GSAP **Physics2DPlugin**, **MorphSVGPlugin** | 3.15.1 | idem | Correcte : prévoir un aller-retour |
| Sons (bruitages, jamais de voix) | **Howler.js** | 2.2.4 | MIT | Très bonne |
| Fête de fin (confettis, étoiles) | **canvas-confetti** | 1.9.4 | ISC | Parfaite |
| Boutons communs (🌈, 🔄, plein écran) | `thea-kit.js` (maison) | — | — | Documenté § 9 |

C'est tout. **Toute autre bibliothèque doit être justifiée par un vrai manque**, et ajoutée à ce tableau.

Exception, pour un futur **jeu d'action** uniquement (objets qui tombent, rebondissent, personnage qui se déplace, beaucoup d'objets en mouvement) : **KAPLAY** (moteur canvas). Pas pour les jeux de manipulation. Avant de partir dessus, vérifier dans sa doc ce qu'il fournit pour le glisser-déposer.

```mermaid
flowchart TD
    A[Nouveau jeu] --> B{On manipule des objets,<br/>dessins nets, peu d'objets en mouvement ?}
    B -- oui --> C[DOM + SVG + GSAP<br/>= ce framework]
    B -- non, jeu d'action --> D[KAPLAY seul]
    C --> E{Besoin de sons ?}
    E -- oui --> F[+ Howler]
    C --> G{Fête de fin ?}
    G -- oui --> H[+ canvas-confetti]
```

## 3. Règles de conception (niveau 3 ans)

Règles d'Alban, toutes validées. **Non négociables.**

- **Aucune lecture nécessaire** : tout passe par l'image, l'animation et le geste.
- **Pas de voix de synthèse** (« voix robot non merci ») : jamais `speechSynthesis`, jamais de voix générée. Les bruitages sont permis, mais **le jeu doit rester compréhensible sans le son**.
- **Jamais un bouton posé sur un élément de jeu**, ni un élément sur un autre. Zones réservées pour le guide (l'ours) et pour les boutons ; c'est contrôlé par un test automatique (§ 10).
- **Pas d'échec** : une mauvaise tape fait gigoter l'objet ou l'ours dit « non » de la tête, sans punition ni perte.
- **Réalisme des gestes** : en versant, le récipient d'arrivée est **en dessous** et le bol passe devant ; le four **s'allume avant** d'enfourner ; la poêle se pose puis on allume le feu.
- **Chaque geste a un résultat visible** : œuf cassé, pâte qui devient lisse, objet qui s'envole vers la liste…
- **Déplacer un objet = le glisser à sa place** (décision d'Alban du 29/11/2026 : « c'est terminé les clics qui font tout »). Une tape seule ne le déplace pas : elle le fait sauter vers sa cible pour montrer où aller. Les gestes se font vraiment (tourner, frotter…) ; ceux qui sont des tapes dans la vie (couper, casser l'œuf, appuyer sur un bouton) restent des tapes.
- **Pas de mode facile** (Alban, 13/12/2026) : l'ancien bouton 🐣 pour les parents (une tape suffisait pour déplacer) est retiré de tous les jeux ; les jeux effacent son ancienne clé `localStorage` au démarrage. Un geste trop dur se rend tolérant, il ne s'escamote pas.
- **L'aide ne vient jamais seule** (Alban, 06/12/2026) : elle s'affiche seulement quand l'enfant tape le bouton d'aide 👆 (une main au doigt tendu, ≥ 12 vmin, dans une zone réservée, jamais sur le jeu), et reste jusqu'à son prochain geste. Si rien ne se passe (≈ 10 s), **seul le bouton d'aide bouge** (il se dandine, bordure orange) : il ne montre rien du jeu. Une erreur peut faire bouger le bouton tout de suite, jamais afficher l'aide. Bouton et attente : `TheaKit.help` (§ 9). Exemple d'origine : la cuisine (`Cue`).
- **Sortie simple** : une tape sur 🌈 ramène à la liste des jeux (géré par le kit ; Alban, 29/11/2026).
- **Grandes cibles** : au moins ≈ 12 vmin pour tout ce qui se touche.
- **Durée de vie** : variantes à chaque partie, niveaux de difficulté, contenu tiré au hasard.
- **Tablette d'abord** : paysage et portrait, plein écran, fonctionne hors ligne si possible.
- **Retour immédiat** (< 100 ms) à chaque tape : une petite animation, toujours.

CSS de base pour tout jeu :

```css
html, body { margin: 0; height: 100%; overflow: hidden; touch-action: none;
  user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
* { -webkit-tap-highlight-color: transparent; }
```

## 4. Structure d'un jeu

On sépare strictement **le contenu** (données, dessins) **du moteur**. Claude ne doit avoir à lire que le moteur pour modifier un comportement, et que le contenu pour ajouter une recette ou un tableau.

```
mon-jeu/
├── CLAUDE.md          ← court : ce qui est propre au jeu + renvoi vers ce fichier
├── README.md          ← pour humains : règles du jeu, contenu, fichiers
├── index.html         ← la page, charge les scripts dans l'ordre (§ 5)
├── style.css
├── vendor/            ← bibliothèques copiées, versions figées (§ 5)
├── thea-kit.js        ← copie du kit commun, jamais modifiée ici (§ 9)
├── game.js            ← moteur : écrans, états, enchaînement
├── gestures.js        ← gestes / interactions (un geste = une fonction)
├── content.js         ← DONNÉES : recettes, tableaux, niveaux (pas de logique)
├── art.js             ← DESSINS : fonctions qui renvoient du SVG (pas de logique)
├── sounds/            ← bruitages (optionnel)
├── thea-sw.js         ← hors ligne, code commun (source : jeux-thea, copié par sync.py, jamais modifié dans un jeu ; test : `jeux-thea/tools/kit-sw-check.js`)
├── sw.js              ← VERSION + FILES + `importScripts('./thea-sw.js')`, rien d'autre (26/12/2026) ; caches nommés « <jeu>-<build> », n'efface que les siens (origine partagée) ; PAS de manifeste : seul l'accueil en a un (une seule appli, 14/12/2026)
└── tools/             ← tests automatiques (§ 10)
```

Règles :
- **Pas de fichier de plus de ~500 lignes de moteur.** Au-delà, découper par thème. Les fichiers de contenu (`art.js`, `content.js`) peuvent être plus gros : Claude les parcourt avec `grep`, il ne les lit pas en entier.
- **Le contenu est déclaratif** : une recette ou un tableau est un objet de données, jamais du code. Ajouter du contenu ne doit pas toucher au moteur.
- **Un état de jeu explicite** (`state = { screen, step, found, … }`) plutôt que des variables éparpillées.
- **Pas de modules ES ni d'outil de construction** : des `<script>` classiques, dans l'ordre. Ça marche en double-cliquant sur `index.html`.
- **Coordonnées relatives** : positions en `%` ou `vmin` de la scène, jamais en pixels fixes.

Correspondance avec les jeux existants (nommage historique, à garder) :
- cuisine : `recipes.js` = contenu, `art.js` = dessins, `steps.js` + `gestes.js` = gestes, `game.js` = moteur.
- cherche : `scenes.js` = contenu, `decor.js` + `decor2.js` = dessins, `index.html` = moteur.

## 5. Chargement des bibliothèques

**Toujours copiées dans `vendor/`, jamais chargées depuis un CDN à l'exécution**, parce que :
- les jeux fonctionnent hors ligne (service worker) ;
- les sites sont derrière Cloudflare Access ;
- une version figée ne change pas sous nos pieds.

Récupération (une fois, depuis le dossier du jeu) :

```sh
mkdir -p vendor
V=3.15.1
for f in gsap Draggable InertiaPlugin MotionPathPlugin Flip; do
  curl -fsSL "https://cdn.jsdelivr.net/npm/gsap@$V/dist/$f.min.js" -o "vendor/$f.min.js"
done
# optionnels, seulement si utilisés :
# curl -fsSL https://cdn.jsdelivr.net/npm/gsap@$V/dist/Physics2DPlugin.min.js -o vendor/Physics2DPlugin.min.js
# curl -fsSL https://cdn.jsdelivr.net/npm/gsap@$V/dist/MorphSVGPlugin.min.js  -o vendor/MorphSVGPlugin.min.js
curl -fsSL https://cdn.jsdelivr.net/npm/howler@2.2.4/dist/howler.core.min.js -o vendor/howler.core.min.js
curl -fsSL https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.4/dist/confetti.browser.js -o vendor/confetti.browser.js
```

Ordre dans `index.html` (en bas du `<body>`) :

```html
<script src="vendor/gsap.min.js"></script>
<script src="vendor/Draggable.min.js"></script>
<script src="vendor/InertiaPlugin.min.js"></script>
<script src="vendor/MotionPathPlugin.min.js"></script>
<script src="vendor/Flip.min.js"></script>
<script src="vendor/howler.core.min.js"></script>     <!-- si sons -->
<script src="vendor/confetti.browser.js"></script>    <!-- si fête -->
<script src="thea-kit.js" data-home-pos="bottom-left"></script>
<script src="content.js"></script>
<script src="art.js"></script>
<script src="gestures.js"></script>
<script src="game.js"></script>
```

Et au début de `game.js` :

```js
gsap.registerPlugin(Draggable, InertiaPlugin, MotionPathPlugin, Flip);
```

Penser à ajouter les fichiers `vendor/*` (et `sounds/*`) dans la liste `FILES` de `sw.js`, puis lancer `tools/build.py` (§ 11) : il met à jour le numéro de build et la `VERSION` du cache.

**Claude ne lit jamais `vendor/`** : ce sont des fichiers minifiés, ils ne coûtent rien tant qu'on ne les ouvre pas.

## 6. GSAP : aide-mémoire

Doc officielle : https://gsap.com/docs/v3/ . Ci-dessous, les motifs utiles pour nos jeux. **Utiliser ces motifs au lieu de réécrire du code moteur.**

### 6.1 Animation simple

```js
gsap.to(el, { x: 100, y: -50, scale: 1.2, rotation: 15, duration: 0.5, ease: 'back.out(2)' });
gsap.from(el, { scale: 0, opacity: 0, duration: 0.4, ease: 'back.out(3)' });   // apparition « pop »
gsap.fromTo(el, { y: -200 }, { y: 0, duration: 0.8, ease: 'bounce.out' });      // tombe et rebondit
gsap.set(el, { xPercent: -50, yPercent: -50 });                                 // centrer sur son point
```

Easings utiles pour des tout-petits : `back.out(2)` (pop joyeux), `bounce.out` (chute), `elastic.out(1, 0.4)` (ressort), `power2.inOut` (déplacement doux), `sine.inOut` (balancement).

### 6.2 Enchaîner : timelines (remplace les `setTimeout` en cascade)

```js
const tl = gsap.timeline({ onComplete: nextStep });
tl.to(egg, { rotation: -20, duration: 0.15 })              // l'œuf tape le bord
  .to(egg, { rotation: 0, duration: 0.15 })
  .set(crack, { opacity: 1 })                              // fêlure
  .addLabel('open', '+=0.2')
  .to(shellL, { x: -30, rotation: -40, duration: 0.3 }, 'open')
  .to(shellR, { x: 30, rotation: 40, duration: 0.3 }, 'open')   // en même temps
  .fromTo(yolk, { y: 0, opacity: 1 }, { y: 120, duration: 0.5, ease: 'power2.in' }, 'open+=0.1')
  .call(() => sfx.play('splash'));
```

Positions : `'<'` = en même temps que la précédente, `'+=0.2'` = 0,2 s après la fin, un label = à ce repère.
Contrôle : `tl.pause()`, `tl.play()`, `tl.reverse()`, `tl.progress(1)` (aller à la fin, utile dans les tests), `tl.kill()`.

### 6.3 Minuteries (remplace `setTimeout` / `setInterval`)

```js
let wait = gsap.delayedCall(3, nextStep);    // enchaîner après un délai
wait.restart(true);                           // l'enfant a agi : on repart à zéro
wait.kill();                                  // étape finie
gsap.to(btn, { scale: 1.15, repeat: -1, yoyo: true, duration: 0.6, ease: 'sine.inOut' });  // bouton qui « respire »
```

Avantage : tout s'arrête et se nettoie avec GSAP (§ 6.8), plus de minuterie fantôme qui se déclenche sur l'écran suivant.

### 6.4 Glisser-déposer et tape : Draggable

```js
function makeDraggable(el, { targets, onDrop, onTap, accept = () => true }) {
  return Draggable.create(el, {
    type: 'x,y',
    bounds: stage,
    minimumMovement: 6,               // en dessous = c'est une tape, pas un glissé
    zIndexBoost: true,                // l'objet saisi passe devant
    onPress()  { gsap.to(el, { scale: 1.15, duration: 0.15 }); },
    onClick()  { gsap.to(el, { scale: 1, duration: 0.15 }); onTap && onTap(el); },   // tape simple
    onDrag()   { targets.forEach(t => t.classList.toggle('hover', this.hitTest(t, '40%'))); },
    onRelease() {
      const hit = targets.find(t => this.hitTest(t, '40%'));
      targets.forEach(t => t.classList.remove('hover'));
      if (hit && accept(el, hit)) {
        onDrop(el, hit);
      } else {
        // pas au bon endroit : retour doux à la place de départ, sans punition
        gsap.to(el, { x: 0, y: 0, scale: 1, duration: 0.4, ease: 'back.out(2)' });
      }
    },
  })[0];
}
```

- `this.hitTest(cible, '40%')` : vrai si au moins 40 % de l'objet recouvre la cible. Garder un seuil généreux pour des petits doigts.
- Retour au départ : Draggable déplace l'élément avec `x`/`y` (transform), donc `x: 0, y: 0` = position d'origine.
- Couper / réactiver : `drag.disable()`, `drag.enable()`, `drag.kill()` ; retrouver l'instance : `Draggable.get(el)`.
- Glisser un objet SVG : ça marche sur un `<g>` ou un élément SVG, Draggable gère les coordonnées SVG.
- Rotation au doigt (presse-agrumes, manivelle) : `type: 'rotation'`, et `this.rotation` dans `onDrag`.
- Glisser obligatoire (règle § 3) : `onRelease` + `hitTest` pour le glissé ; `onClick` pour la tape → un petit saut vers la cible et retour (montre où aller, ne déplace pas).

### 6.5 Suivre une courbe : MotionPath

```js
// le lait qui coule du bocal au bol, l'objet trouvé qui s'envole vers la liste
gsap.to(drop, {
  duration: 0.9, ease: 'power1.in',
  motionPath: { path: [{ x: 0, y: 0 }, { x: 60, y: -40 }, { x: 140, y: 80 }], curviness: 1.2 },
});
// suivre un tracé SVG existant :
gsap.to(bird, { duration: 2, motionPath: { path: '#chemin', align: '#chemin', alignOrigin: [0.5, 0.5], autoRotate: true } });
```

### 6.6 Changer un élément de place en douceur : Flip

Idéal pour « l'objet trouvé file dans la liste » ou « l'ingrédient va dans le bol » quand on change le DOM.

```js
const state = Flip.getState(item);
list.appendChild(item);                         // on le range vraiment dans le DOM
Flip.from(state, { duration: 0.6, ease: 'power2.inOut', scale: true });
```

### 6.7 Optionnel : physique et morphing

```js
// confettis maison, miettes, copeaux qui tombent (Physics2DPlugin)
gsap.to(crumb, { duration: 1.2, physics2D: { velocity: 250, angle: -70, gravity: 900 } });
// une forme qui se transforme (MorphSVGPlugin) : pâte en boule → pâte étalée
gsap.to('#pate', { morphSVG: '#pate-etalee', duration: 0.8 });
```

Claude connaît moins bien ces deux modules : vérifier le rendu, et préférer un simple `scale`/`scaleY` si ça suffit.

### 6.8 Nettoyer en changeant d'écran ou d'étape

```js
let ctx;
function enterStep(step) {
  ctx && ctx.revert();                   // annule TOUT ce qui a été créé dans l'étape précédente
  ctx = gsap.context(() => {
    // toutes les animations, timelines, delayedCall de l'étape sont créées ici
  }, stage);
}
```

Les instances Draggable : les `kill()` explicitement en sortie d'étape (garder la liste dans l'état de l'étape).

### 6.9 Pièges connus

- Ne pas mélanger une animation CSS (`transition`/`@keyframes` sur `transform`) et GSAP sur le même élément et la même propriété : ils se battent. CSS pour le décor qui bouge tout seul (nuages, herbes), GSAP pour tout ce qui réagit à l'enfant.
- `transform` CSS d'origine (ex. `translate(-50%,-50%)`) : le déclarer à GSAP avec `gsap.set(el, { xPercent: -50, yPercent: -50 })` au lieu de le laisser dans le CSS, sinon GSAP l'écrase.
- Éléments SVG : animer avec `x`, `y`, `rotation`, `scale` (GSAP gère `transformOrigin`), pas en changeant `cx`/`cy` à la main.

## 7. Sons : Howler.js

Doc : https://github.com/goldfire/howler.js . **Bruitages uniquement, jamais de voix.** Le jeu doit rester jouable son coupé.

```js
const sfx = new Howl({
  src: ['sounds/sfx.webm', 'sounds/sfx.mp3'],
  sprite: { pop: [0, 300], crack: [400, 500], splash: [1000, 700], ding: [1800, 1200] },  // [début ms, durée ms]
  volume: 0.7,
});
sfx.play('crack');
Howler.mute(true);    // tout couper
```

- Howler débloque l'audio tout seul au premier toucher (contrainte des navigateurs mobiles).
- Un seul fichier « sprite » regroupant tous les bruitages = un seul téléchargement, et un seul fichier à mettre dans `sw.js`.
- Sources de bruitages libres : packs Kenney (CC0) https://kenney.nl/assets?q=audio , freesound.org (vérifier la licence CC0 de chaque son).
- Petits sons synthétisés existants (`AudioContext`, cherche et trouve) : on peut les garder. Pas d'obligation de migrer ce qui marche.

## 8. Fête de fin : canvas-confetti

Doc : https://github.com/catdad/canvas-confetti

```js
confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 }, disableForReducedMotion: true });
// avec des emoji :
const star = confetti.shapeFromText({ text: '⭐', scalar: 2 });
confetti({ shapes: [star], scalar: 2, particleCount: 40, spread: 100 });
```

## 9. Le kit commun `thea-kit.js`

Ce qu'il fait : bouton 🌈 retour à la liste (1 tape), bouton plein écran ⛶ (**jamais de plein écran automatique** : retiré le 07/12/2026 à la demande d'Alban, il se déclenchait en tapant un bouton du jeu ; seul ⛶ y fait entrer et sortir, `data-fs-auto` est ignoré ; test `tools/kit-fullscreen-check.js`), date et heure du build affichées en tout petit **tout en haut à droite de l'écran, dans tous les jeux** (« 13/12 21:35 » ; l'empreinte reste dans la meta ; coin haut droit demandé par Alban le 13/12/2026 ; texte translucide qui ne capte aucune tape), et bouton 🔄 discret (flottant : juste sous la date ; rangé par `dock()` : dans la barre du jeu), **toujours un seul** même après plusieurs mises à jour d'affilée (vérifications simultanées au retour du focus/onglet : une seule à la fois ; test `tools/kit-update-check.js`), qui n'apparaît que si le numéro de build du `index.html` du serveur diffère de celui de la page (vérifié toutes les 60 s, au retour sur l'onglet, au retour du focus et quand le navigateur ressort la page de son cache arrière/avant). L'accueil a `data-update="auto"` : pas de 🔄, il se recharge tout seul dès qu'une nouvelle version est en ligne (une seule tentative par numéro, puis 🔄 en secours) ; jamais dans un jeu, ça couperait la partie. Réglages par attributs `data-*` sur la balise script (détail dans l'en-tête du fichier), `TheaKit.dock(el)` pour ranger les boutons dans une barre du jeu. **La date n'a plus de position propre à un jeu** (`TheaKit.buildIn` et `data-build-pos` en bas retirés le 13/12/2026 ; `data-build-pos="none"` la cache) : c'est au jeu de laisser libre ce coin (≈ 10 × 3 vmin, police `max(9px, 1.4vmin)`), par ex. une barre du haut dont le contenu commence sous `calc(.9vmin + max(9px, 1.4vmin))`. Seule exception : *cherche*, où pendant une partie le tableau occupe tout le haut de l'écran ; sa feuille de style descend la date au coin haut droit de la barre du bas (rien sur la peinture). Test commun : `node jeux-thea/tools/kit-build-corner-check.js [--only cuisine] [--shots DIR]` (accueil + tous les jeux, tablette paysage et téléphone portrait, 🔄 forcé, < 1 min).

**Bouton d'aide 👆** (§ 3, « l'aide ne vient jamais seule ») : `const aide = TheaKit.help({ into: el, idle: 10, onAsk: montreAide })` pose le bouton dans `el` (zone réservée du jeu, jamais sur un élément de jeu ; taille `--tk-help-size`, 12 vmin par défaut). Le jeu appelle `aide.arm()` à chaque nouvelle consigne et à chaque geste réussi (le compte d'inactivité repart, le bouton se calme), `aide.stop()` quand il n'y a rien à aider (menu, animation, fête), `aide.nudge()` pour faire bouger le bouton tout de suite (coup refusé). Toute tape dans la page relance le compte ; après `idle` s sans rien, le bouton se dandine (classe `tk-nudge`) ; une tape dessus appelle `onAsk` (le jeu montre son aide la plus claire, jusqu'au prochain geste) et le calme jusqu'au prochain `arm()`. L'attente passe par `gsap.delayedCall` quand GSAP est là : les tests l'accélèrent avec `gsap.globalTimeline.timeScale`. Pour mesurer une mise en page, couper le dandinement (`el.style.animation = 'none'`). Test : `node tools/kit-help-check.js`. La cuisine garde son propre `Cue` (modèle d'origine).

**Montre-moi bien visible** (Alban, 07/12/2026 : l'aide « ne met pas assez en valeur ce qu'il faut faire ») : le `onAsk` d'un jeu appelle `TheaKit.show({ on: [cibles], tap: cible })` ou `TheaKit.show({ on: [outil, destination], from: outil, to: destination })`. L'écran s'assombrit sauf des trous ronds autour des cibles (cercle doré qui pulse) et une grande main 👆 rejoue le geste en boucle (taper, ou glisser de l'outil à la destination). Cible = élément, `{x,y,w,h}` en px écran, ou fonction (suivie à chaque image). Rien ne capte les tapes ; tout disparaît à la première tape de l'enfant, à `aide.arm()`/`aide.stop()` ou par `TheaKit.hide()`. Une lueur ou un léger rebond seuls ne suffisent pas : toute aide passe par `TheaKit.show`. Test : `tools/kit-show-check.js`.

**Zones sûres** (14/12/2026 : en appli installée, Chrome Android dessine sous la barre d'état et la barre de navigation, qui coupaient les écrans) : le kit définit sur `:root` `--sat` / `--sar` / `--sab` / `--sal` = `env(safe-area-inset-top/right/bottom/left, 0px)` et en écarte ses boutons flottants (🌈, ⛶, 🔄, 👆 libre) et la date. Chaque page a `viewport-fit=cover` dans sa meta viewport et s'en sert elle-même : conteneur racine en `padding: var(--sat,0px) var(--sar,0px) var(--sab,0px) var(--sal,0px)` (ou barre du haut `padding-top: calc(… + var(--sat,0px))`), écrans `position:fixed` en `inset: var(--sat,0px) var(--sar,0px) var(--sab,0px) var(--sal,0px)`, hauteurs en `100dvh` moins les insets. Le décor sans tapes (ciel, fond, fonds de barre) peut passer sous les barres, ce qui évite un bandeau incongru ; `theme-color` = couleur du haut de l'écran. Le voile de `TheaKit.show` couvre tout l'écran, barres comprises, et ses trous suivent les vraies cibles (coordonnées écran). Sans insets (bureau, iPad), tout vaut 0 : rien ne change. Test : `node jeux-thea/tools/safe-area-check.js [--only chat] [--shots DIR]` force 40 px en haut et 48 px en bas, puis vérifie sur l'accueil et chaque jeu (tablette paysage, téléphone portrait, accueil du jeu puis partie) qu'aucun élément touchable ni image principale n'entre dans ces bandes, et que le voile d'aide couvre l'écran avec le trou centré sur sa cible (< 1 min par site).

**Recalcul de la mise en page** (14/12/2026 : au lancement de l'appli installée, les barres Android recouvraient encore les écrans ; un aller-retour ⛶ réparait) : Chrome démarre avec une taille et des `env(safe-area-inset-*)` provisoires puis les corrige sans émettre `resize`. Le kit pose une sonde invisible `.tk-probe` (fixe, `inset:0`, `padding: env(safe-area-inset-*)`) suivie par ResizeObserver, écoute visualViewport, `orientationchange`, `pageshow`, `visibilitychange`, `fullscreenchange`, `display-mode`, et revérifie 150 ms, 0,5 s, 1,5 s et 3 s après `load`. Si la géométrie (taille ou insets) a vraiment changé, il émet **un** `resize` synthétique par image et appelle `TheaKit.onLayout(fn)` ; un vrai `resize` n'est pas doublé. `TheaKit.relayout()` force une vérification, `TheaKit.layouts()` compte les recalculs émis. Règle : un jeu calcule sa mise en page dans son écouteur `resize` (un cache de mesures prend `TheaKit.layouts()` dans sa clé, cf. veto `still()`), sans réinitialiser la partie. En appli installée hors plein écran, si Chrome donne encore des insets à 0, le kit reprend les derniers insets réels connus pour cet écran et cette orientation (`localStorage` `tk-sa-…`, partagé par l'accueil et les jeux) et relit une fois la meta viewport pour pousser Chrome à renvoyer les vrais. Test : `tools/relayout-check.js [--only jeu] [--wide]` (insets 0 → 40/48 px en ne changeant que la feuille de style, aucun resize côté test : 1 recalcul émis, rien dans les bandes, même écran).

**Coût du kit sur tablette** (11/12/2026, § 17) : le voile de `TheaKit.show` et son anneau fin ne sont redessinés que si une cible bouge ; la pulsation dorée est un anneau HTML à part dont seule l'opacité s'anime ; l'ombre de la main est dessinée dans son SVG (pas de `filter` CSS sur un calque qui bouge) ; `tk-nudge` n'anime que `transform` ; le contrôle de mise à jour ne tourne pas onglet caché. Ne pas réintroduire d'animation de `stroke-width`, de `box-shadow` ou de `filter` dans le kit.

Le numéro de build vit dans `index.html` : `<meta name="thea-build" content="AAAAMMJJ-HHMM-empreinte">`, écrit par `jeux-thea/tools/build.py` (§ 11), **jamais à la main**. Sans lui, ni affichage ni 🔄.

**Source unique : `thea-kit.js` à la racine du dépôt `jeux-thea`.** Chaque jeu en contient une **copie**, nécessaire parce que les jeux tournent hors ligne et derrière Cloudflare Access (un script chargé depuis un autre sous-domaine n'est pas fiable dans ces conditions).

Règles :
- **Ne jamais modifier la copie dans un jeu.** Modifier la source dans `jeux-thea`, puis recopier partout.
- Contrôle : `python3 jeux-thea/tools/sync.py --check` signale toute copie qui diffère (🟡). Recopie : `python3 jeux-thea/tools/sync.py --kit`, **après** avoir vérifié que la différence n'est pas une correction à remonter dans la source.

## 10. Tests avant mise en ligne

**Aucune mise en ligne sans tests verts.** Mais **verts sur ce qui a changé** : une fonction ajoutée se teste spécifiquement (`--only`, l'écran ou le geste concerné) ; on ne rejoue tout de bout en bout que pour un gros changement (moteur, kit commun, mise en page, migration). Règle d'or d'Alban (28/11/2026) : les parties complètes à chaque petite modif brûlent des tokens pour rien.

Les tests jouent le jeu dans un vrai navigateur sans écran (Playwright) et mesurent, parce que Claude ne peut pas toujours regarder les captures.

Tests existants :
- cuisine : `node tools/overlap-check.js` (rien ne se chevauche, 6 tailles d'écran) et `node tools/play-check.js [--only id1,id2]` (joue chaque recette jusqu'au bout). Prérequis : `npm i playwright-core`.
- cherche : `node check.js` (contenu), `node layout-check.js` (7 tailles, tous les tableaux).

Contrat de tout test (à respecter pour les nouveaux) :
- dernière ligne `VERDICT: OK` ou `VERDICT: FAIL` ;
- en cas d'échec, une ligne courte par problème (écran, élément, mesure) ;
- **Claude ne lit que la fin** : `node tools/play-check.js 2>&1 | tail -20`.

Ce qu'un nouveau jeu doit tester au minimum :
1. **Chevauchements** : aucun bouton du kit ni guide sur un élément de jeu, à plusieurs tailles (paysage et portrait, tablette et téléphone).
2. **Partie complète** : chaque niveau/contenu peut être terminé du début à la fin en simulant les tapes et les glissés.
3. **Règles de réalisme** propres au jeu (ex. four froid refusé).

Astuce GSAP pour les tests : `gsap.globalTimeline.timeScale(20)` accélère toutes les animations, et `tl.progress(1)` saute à la fin d'un enchaînement.

Les **nouveaux dessins** restent à valider par Alban sur la tablette : un test ne dit pas si c'est joli.

## 11. Mise en ligne

Tous les sites sont derrière Cloudflare Access `*.montaigu.org`, hébergés sur Coolify (Dedibox), projet `thea`.

| Site | Dépôt | Mise en ligne |
|---|---|---|
| thea.montaigu.org/ (accueil) | `AlbanMontaigu/jeux-thea` | `python3 deploy.py` (script local, hors dépôt) |
| thea.montaigu.org/cherche/ | `AlbanMontaigu/jeu-thea-cherche` | `python3 deploy.py` (script local, hors dépôt) |
| thea.montaigu.org/<jeu>/ : cuisine, habille, veto, dessine, potager, chat, bulles | `AlbanMontaigu/jeu-thea-<jeu>` | `git push` puis `python3 ~/.openclaw/scripts/coolify-deploy.py <jeu>` |

- **Une seule appli** (14/12/2026) : chaque jeu est une app Coolify dont le domaine est `https://thea.montaigu.org/<jeu>` ; Coolify en fait une route Traefik `Host(thea.montaigu.org) && PathPrefix(/<jeu>)` avec retrait du préfixe, plus prioritaire que l'accueil (`/`). Conséquences pour un jeu : chemins **relatifs** partout (jamais `/fichier`), pas de `<link rel="manifest">` (le seul manifeste est celui de l'accueil, `id`/`scope` `/`, icônes PNG 192/512), `sw.js` enregistré en relatif (portée `/<jeu>/`) qui ne supprime que ses caches `<jeu>-…`, clés `localStorage` préfixées par le jeu (origine partagée), et en tête d'`index.html` le petit script qui ajoute le `/` final (`/cuisine` → `/cuisine/`). Contrôle en ligne : `node ../jeux-thea/tools/live-check.js [--only <jeu>]`.

- **Où et comment** : depuis le Mac mini uniquement. `coolify-deploy.py` passe par SSH root sur la Dedibox (`php artisan tinker`, l'équivalent du bouton « Deploy ») car l'API HTTP de Coolify répond 403 : ne pas l'essayer. Il déploie le dernier commit **poussé** et attend la fin (`--no-wait` pour rendre la main, `--force` pour reconstruire le même commit, `--list` pour les noms, uuid et statuts).
- **Vérifier le commit en ligne** (mode GitHub) : `python3 ~/.openclaw/scripts/dedibox.py exec "docker ps --format '{{.Image}} {{.Status}}' | grep <uuid>"` → `<uuid>:<sha>` doit égaler `git rev-parse HEAD`. Mode `deploy.py` (image `latest`) : `docker exec` + `grep` d'un fichier dans `/usr/share/nginx/html`.

- **Un `git push` ne met pas en ligne** : pas de webhook.
- **Numéro de build** : après toute modification du jeu, avant le commit, `python3 ../jeux-thea/tools/build.py` (depuis le jeu). L'empreinte porte sur les fichiers servis (pas `docs/`, `tools/`, `*.md`, `*.py`) : le numéro ne change que si le contenu change. Il met aussi la `VERSION` de `sw.js` au même numéro (plus rien à incrémenter à la main). Garde-fous : `--check` (exit 1 si pas à jour), appelé par les `deploy.py` (refus de mettre en ligne) et par `play-check.js` de la cuisine.
- Sans numéro à jour, la tablette ne voit pas le 🔄 : le kit compare le numéro de la page ouverte à celui du serveur.
- Vérifier une mise en ligne : un `curl` public tombe sur la page Access (302) ; regarder les fichiers dans le conteneur.
- Ajouter un jeu à l'accueil : une entrée dans le tableau `GAMES` de `index.html` du dépôt `jeux-thea`.
- Infra d'un nouveau jeu : une app Coolify (projet `thea`) de domaine `https://thea.montaigu.org/<jeu>`, rien d'autre (plus d'ingress cloudflared ni de CNAME depuis le 14/12/2026) ; voir le README de `jeux-thea`.

## 12. Économie de tokens : règles pour Claude

Ce qui coûte, c'est relire du code et refaire des allers-retours. Donc :

1. **Lire le `CLAUDE.md` du jeu, puis seulement la section utile de ce fichier.** Pas tout le dépôt.
2. **Ne jamais lire en entier un fichier de contenu** (`art.js`, `decor*.js`, `recipes.js`, `scenes.js`) : `grep -n` sur le nom cherché, puis lire les lignes autour.
3. **Ne jamais ouvrir `vendor/`** ni `node_modules/`.
4. **Ne jamais réécrire ce que la pile fait déjà** : glisser-déposer → Draggable ; enchaînement → timeline ; attente → `delayedCall` ; déplacement d'un élément dans le DOM → Flip ; son → Howler. Si on se surprend à écrire un `pointermove` ou une cascade de `setTimeout`, c'est le signal.
5. **Modifier par petites éditions ciblées**, jamais réécrire un fichier entier.
6. **Tests ciblés** : une fonction ajoutée = un test spécifique (`--only`, écran/geste touché). Suite complète de bout en bout **seulement pour un gros changement** (moteur, kit, mise en page, migration), pas « par sécurité » à chaque modif. Toujours lire seulement la fin (`| tail -20`).
7. **Une modification = un sujet.** Migrer un geste à la fois, tests verts entre chaque.
8. **Ajouter du contenu sans toucher au moteur** : si une nouvelle recette ou un nouveau tableau oblige à modifier le moteur, c'est que le moteur manque d'une option générique ; l'ajouter une fois.
9. **Mettre à jour le README et le `CLAUDE.md` du jeu** quand la structure change, pour que la session suivante n'ait pas à redécouvrir.

## 13. Migrer un jeu existant

Pas de réécriture complète : migration progressive, le jeu reste jouable à chaque étape.

1. Ajouter `vendor/` + les balises script (§ 5), sans rien changer d'autre. Tests verts, mise en ligne.
2. Choisir **un** geste (ex. cuisine : « verser » ou « casser l'œuf »). Compter ses lignes avant.
3. Le réécrire avec les motifs du § 6. Tests verts. Compter les lignes après. Validation par Alban sur la tablette.
4. Si c'est convaincant : migrer le glisser-déposer commun (`draggable()` de `game.js`) vers Draggable, puis les autres gestes un par un.
5. Remplacer les `setTimeout` d'indices et d'enchaînement par `delayedCall` / timelines.
6. Supprimer le code mort au fur et à mesure.

Ne pas migrer ce qui marche bien et ne coûte rien (animations CSS de décor, petits sons synthétisés).

### Exemple : la cuisine (migrée le 28/11/2026)

Migrée d'un bloc plutôt que geste par geste (Alban l'a demandé), mais avec les deux suites de tests vertes et une validation sur la tablette avant de conclure. Commit `ece51b6` du dépôt `jeu-thea-cuisine` : le lire avant de migrer un autre jeu.

Où regarder (dépôt `jeu-thea-cuisine`) :
- `game.js`, haut du fichier : `Scope` (une portée `gsap.context` par étape), `later(s, fn)`, `pop` / `popIn` / `bump`, `fly()` (MotionPath), `drag()` (Draggable : tape OU glisser, `onDrop` renvoie `false` pour refuser).
- `steps.js`, haut du fichier : `rub()` (frotter : l'outil suit le doigt), `turn()` (tourner autour d'un objet), `shelfOf()`, `toolAt()`.
- Bilan : plus aucun `setTimeout`, `setInterval`, `pointermove` ni `.animate()` dans le moteur ; CSS 664 → 464 lignes (couches mortes retirées, il n'anime plus que le décor). Le moteur n'a presque pas rétréci en lignes (1389 → 1355) : le gain est le code inventé remplacé par la pile, pas le volume.

Pièges rencontrés (à éviter d'emblée) :
- **Rappels hors portée.** Ce que `gsap.context` enregistre, c'est ce qui est créé *pendant* `ctx.add()`. Les tweens créés dans un rappel (tape, `onDragEnd`, fin d'un vol) n'y sont pas : les envelopper (`Scope.bind(fn)` dans la cuisine, qui refuse aussi de s'exécuter si l'étape a changé). Une promesse (`.then`) sort de la portée : préférer un `.then` maison qui enveloppe (voir `fly()`).
- **`revert()` rend les styles d'avant.** Sans danger pour ce qui est retiré de la page, et pour un élément qui reste (le plat, la carte de l'ours) tant que GSAP n'anime que des écarts temporaires (rebond, survol). La mise en place durable (`left`/`top`) reste au CSS / à `putAt`, jamais à GSAP.
- **Draggable et le reste du CSS.** Un `transition` ou une `animation` CSS sur `transform` d'un élément déplaçable le fait traîner derrière le doigt : à retirer. Un élément centré par `translate(-50%, -50%)` qu'on anime : `gsap.set(el, { xPercent: -50, yPercent: -50 })`. `zIndexBoost` ne sort pas un objet d'un parent qui a un `transform` (contexte d'empilement) : l'ordre du DOM doit déjà le mettre devant.
- **« Peut-on prendre cet objet ? »** Draggable ne sait pas refuser un appui : on vérifie au lâcher (`onClick` / `onDragEnd`), et l'objet revient à sa place sinon.
- **Tourner, frotter sans `pointermove`.** Tourner : `type: 'rotation'` sur un pivot invisible de taille 0 posé au centre, `trigger` = la scène (l'angle cumulé ne boucle pas à ±180°). Frotter : `type: 'left,top'` sur l'outil, `trigger` = la scène, et `onPressInit` pour que l'outil saute sous le doigt (appelé avant que Draggable mémorise la position de départ).
- **Tests.** Le test de chevauchement coupait les animations CSS ; il doit maintenant finir les petites animations GSAP avant de mesurer (`data: 'pop'` + `progress(1)`), sinon il mesure un rebond en cours. Le test de partie doit taper un objet *arrivé à sa place* : attendre la fin de ses transitions CSS (`getAnimations()`), pas deux mesures identiques (sans écran, le navigateur peut ne dessiner aucune image pendant ~200 ms). Avec un service worker, `page.route()` ne voit pas les requêtes qu'il fait : tester la détection de mise à jour avec un vrai serveur qui change.

## 14. Ce qu'on n'utilise pas, et pourquoi

| Outil | Pourquoi non |
|---|---|
| Phaser, KAPLAY, PixiJS (canvas) | Dessins rendus en image : SVG et emoji flous au zoom, tout à réécrire. KAPLAY seulement pour un jeu d'action (§ 2). |
| React, Vue, Svelte | Inutile pour un jeu : ajoute un outil de construction et du code sans bénéfice. |
| Vite / outil de construction | Les jeux doivent marcher en ouvrant `index.html`, et Coolify sert des fichiers statiques. |
| Rive, Lottie | Les animations se fabriquent dans un éditeur externe, Claude ne sait pas les produire ; API changeante. |
| CDN à l'exécution | Casse le hors-ligne et Cloudflare Access : copier dans `vendor/`. |
| `speechSynthesis`, voix générées | Règle d'Alban : pas de voix robot. |
| Texte d'instructions à l'écran | Théa ne lit pas. |

## 15. Créer un nouveau jeu : check-list

1. Type de jeu → § 2 (manipulation = ce framework, action = KAPLAY).
2. Créer le dépôt `AlbanMontaigu/jeu-thea-<nom>` (public, comme les autres) avec la structure du § 4.
3. `vendor/` (§ 5), copie de `thea-kit.js` (§ 9), CSS de base (§ 3), numéro de build (`tools/build.py`, § 11) et place de l'étiquette (vérifiée par le test de chevauchement).
4. `CLAUDE.md` du jeu : copier celui d'un jeu existant et adapter la partie au-dessus des marqueurs `COMMUN` (court : fichiers, tests, mise en ligne, état de la migration). Puis `python3 ../jeux-thea/tools/sync.py` : il remplit le bloc commun et copie `docs/FRAMEWORK.md`.
5. Contenu en données (`content.js`), dessins en fonctions SVG (`art.js`).
6. Tests : chevauchements + partie complète (§ 10).
7. Mise en ligne (§ 11) : app Coolify de domaine `https://thea.montaigu.org/<nom>` (Clawd), entrée `/<nom>/` dans `GAMES` de l'accueil + icône, `live-check.js --only <nom>` vert. Pas de manifeste dans le jeu.
8. Note vault `2. Areas/Famille/Thea/Jeux de Théa.md` mise à jour.

## 16. Workspace de développement

Sur le Mac mini, `~/thea-jeux/` : un dossier par dépôt, isolé de tout le reste (aucun `CLAUDE.md` parent : pas de consignes étrangères chargées).

```
~/thea-jeux/
├── CLAUDE.md            ← lien → jeux-thea/workspace/CLAUDE.md (carte du workspace + bloc commun)
├── package.json         ← lien → jeux-thea/workspace/ (playwright-core partagé)
├── node_modules/
├── jeux-thea/           ← accueil + source du framework, des consignes et du kit
│   └── workspace/       ← fichiers de la racine versionnés (+ prompts/)
├── jeu-thea-cherche/
├── jeu-thea-cuisine/
├── jeu-thea-habille/
├── jeu-thea-veto/
└── jeu-thea-dessine/
```

- **Sessions Claude Code / Happy** : démarrer dans le dossier du jeu (`~/thea-jeux/jeu-thea-cuisine`) pour ne charger que son `CLAUDE.md`. Démarrer à la racine seulement pour un travail transverse.
- Tests : Chrome est dans `/Applications/Google Chrome.app` ; `playwright-core` dans `~/thea-jeux/node_modules` (`npm install` à la racine s'il manque).
- Cloner sur une autre machine : cloner les dépôts côte à côte dans un même dossier, `npm i playwright-core` à côté, puis `python3 jeux-thea/tools/sync.py --check`. Les scripts `deploy.py` (accueil, cherche) ne sont pas dans les dépôts publics : la mise en ligne de ces deux-là se fait depuis le Mac mini.

## 17. Performance sur tablette

Tablette de Théa (11/12/2026) : **Xiaomi Redmi Pad 2** — 4 Go de RAM, Helio G100-Ultra, GPU **Mali-G57 MC2** (entrée de gamme), écran 2560×1600 à **90 Hz**, Chrome Android ; viewport CSS ≈ 1280×800 (paysage), DPR 2. Le processeur suffit à nos jeux ; **c'est le GPU qui saccade** : chaque pixel repeint ou chaque flou recalculé à chaque image se paie sur 4 millions de pixels.

Règle d'or (Alban) : **on enlève le coût, pas la beauté.** Les graphismes validés restent identiques à la capture près (mesuré, voir plus bas).

### Budget
- Au repos (rien ne se passe, seules les décorations bougent) : **0 tuile repeinte**, GPU/Viz ≈ 15 ms/s dans l'outil.
- En jeu : ≤ 300 tuiles/s, img/s médianes ≥ 55 et < 5 % d'images > 33 ms avec le CPU ×6.
- Budget réel par image sur la tablette : 11 ms (90 Hz).

### Ce qui coûte sur un Mali (et la recette)
| Coûteux | Pourquoi | Recette |
|---|---|---|
| Boucle GSAP sans fin (`repeat: -1`) sur un élément qui contient des ombres, dégradés, masques, images à `drop-shadow` | GSAP écrit `transform` à chaque image depuis le JS : Chrome repeint et re-rastérise l'élément et tout son contenu (bulles : 500–800 tuiles/s au repos) | Décoration sans fin = **animation du navigateur sur `translate`/`scale`/`opacity`** (`el.animate({ translate: [...] }, { iterations: Infinity, direction: 'alternate', easing: 'cubic-bezier(.37,0,.63,1)' })` = sine.inOut, ou `@keyframes` CSS) : jouée sur le GPU, contenu rastérisé une fois. `translate` est indépendant du `transform` de GSAP : on garde GSAP pour les gestes, chutes, écrasements. GSAP reste la règle pour ce qui réagit à l'enfant (§ 6). |
| Particules créées à la volée (traînée, gouttes, étincelles) animées par GSAP | chaque particule est repeinte à chaque image | `#fly > * { will-change: transform, opacity }` : un petit calque chacune, rastérisé une fois (vérifié : pas de flou une fois l'animation finie). Seulement sur des éléments éphémères : `will-change` partout = mémoire (4 Go). |
| `filter: blur/drop-shadow` ou `box-shadow` flou **animé** (ou sur un calque qui bouge) | flou recalculé à chaque image | ombre dessinée dans le SVG ou l'image (webp), ou pseudo-élément statique ; animer seulement l'`opacity` d'une couche à part (ex. anneau `tk-glow` du kit) |
| Animation de `stroke-width`, `box-shadow`, `width/height`, `left/top`, couleurs | repeint (et souvent mise en page) à chaque image | `transform`/`opacity` d'une couche à part, ou deux états superposés dont on fond l'opacité |
| SVG plein écran retouché à chaque image (`setAttribute` dans un rAF) | tout l'écran repeint | ne toucher au DOM que si la valeur change (comparer avant d'écrire) |
| `getBoundingClientRect` dans une boucle d'animation après une écriture | mise en page forcée | lire d'abord, écrire ensuite ; une lecture par image au plus |
| `feGaussianBlur` / `mask-image` sur un grand décor | flou ou passe hors écran à chaque image **si le contenu bouge dedans** | décor figé : il n'est rastérisé qu'une fois, ça va ; s'il bouge, le rastériser en webp. Un `mask-image` sur la zone de jeu coûte une passe hors écran par image (bulles : fondu du haut du tas, gardé, à surveiller) |
| Images bien plus grandes qu'affichées | décodage et mémoire GPU | ≤ 1,5 × taille affichée × DPR 2 (sauf zoom voulu) ; l'outil les liste |
| canvas plein écran (confetti, dessin) | taille × DPR² | plafonner le DPR du canvas à 2 |
| Boucles sur des éléments cachés (`display: none`, autre écran) | JS pour rien | animations du navigateur : rien à faire (arrêtées d'office) ; GSAP : `own()`/`clearScope` ou `pause()` hors écran |

### Mesurer : `tools/perf-check.js`
Dans le dépôt `jeux-thea` (pas copié dans les jeux) ; lancé depuis un jeu :
```sh
node ../jeux-thea/tools/perf-check.js . --json /tmp/thea-perf/<jeu>/avant.json 2>&1 | tail -30     # avant
node ../jeux-thea/tools/perf-check.js . --compare /tmp/thea-perf/<jeu>/avant.json 2>&1 | tail -30 # après, avant → après
node ../jeux-thea/tools/perf-check.js . --orient paysage --phases repos --why                      # où ça peint ?
node ../jeux-thea/tools/perf-check.js . --orient paysage --phases jeu --css '#fly>*{will-change:transform}'   # essai sans toucher au code
node ../jeux-thea/tools/perf-check.js . --shots /tmp/thea-perf/<jeu>/shots-apres                  # captures déterministes
node ../jeux-thea/tools/perf-check.js --diff /tmp/thea-perf/<jeu>/shots-avant /tmp/thea-perf/<jeu>/shots-apres
```
- Profil `redmi-pad-2` : 1280×800 et 800×1280, DPR 2, tactile, **CPU ×6** (`Emulation.setCPUThrottlingRate`). Math.random à graine : même tirage à chaque mesure.
- **Scénario** : `tools/perf-scenario.js` du jeu (modèle : `jeu-thea-bulles/tools/perf-scenario.js`) = `hash` + `phases` (`{ name, ms, rest, run(page, h) }`, `rest: true` = au repos, seuils plus durs). Aides `h` : `wait`, `tap(x, y)`, `tapEl(sélecteur | () => élément évalué dans la page)`, `drag`, `eval`. Sans scénario : 5 s de repos sur la page d'accueil du jeu. Viser : accueil, départ d'une partie, repos en jeu, une dizaine de gestes, aide 👆.
- **Lire** : `img/s`, `p5`, `%>16`, `%>33` (fil principal) ; `tuiles` = tuiles rastérisées/s (**surface repeinte**, l'indicateur n° 1 pour le GPU de la tablette) ; `gpu` = GPU + Viz ms/s (SwiftShader : relatif, comparer avant/après) ; `layer` = Layerize ms/s ; `calq` = calques mis à jour ; `surf` = passes hors écran par image. Le GPU ne se bride pas en headless : **les img/s restent souvent à 60 alors que la tablette saccade** ; ce sont tuiles/s et GPU qui parlent.
- Seuils (`SEUILS` en tête du script, par phase) : OK si img/s ≥ 55, < 5 % > 33 ms, tuiles/s ≤ 30 au repos et ≤ 300 en jeu, GPU ≤ 250 ms/s ; FAIL si img/s < 45, ≥ 15 % > 33 ms, tuiles/s > 300 au repos ou > 1 500 en jeu, GPU > 500 ms/s ; WARN entre les deux (et longues tâches > 150 ms/s). Dernière ligne `VERDICT: OK|WARN|FAIL`.
- **Captures** (`--shots`) : horloge figée (`page.clock`), Math.random à graine, boucles infinies (CSS, Web Animations, GSAP `repeat: -1`) remises à t = 0 : deux versions se comparent pixel à pixel. `--diff` : % de pixels qui changent (> 10 %) et image des différences en rouge ; OK ≤ 3 %. Garder les captures dans `/tmp/thea-perf/<jeu>/`.
- Méthode : mesurer avant, `--why` et essais `--css`/`--eval` pour trouver la cause **avant** de toucher au code, corriger une cause à la fois, re-mesurer, captures avant/après, puis tests ciblés du jeu.

### Résultat de référence : bulles (11/12/2026)
Flottement des bulles passé de GSAP à `translate` animé par le navigateur, particules en `will-change`, kit allégé : au repos 481–779 → **0** tuile/s et GPU 228–269 → 15 ms/s ; en jeu 1 777–1 923 → 222–238 tuiles/s et GPU 533–908 → 75–132 ms/s ; aide 1 154–1 273 → 231–237 tuiles/s ; captures identiques à 0,4 % près.

## 18. Images peintes : `gpt-img.py`

Depuis le 19/12/2026 (Alban : Gemini payé à l'usage coûtait trop), les images peintes se génèrent avec **gpt-image-2 via l'abonnement ChatGPT d'Alban** (connexion Codex OAuth, sans clé API) : `tools/gpt-img.py`. **`tools/gemini-img.py` ne sert plus qu'en secours, seulement si Alban le décide.**

```sh
python3 tools/gpt-img.py art-src/bg-l.png --ratio 16:9 --quality high < art-src/bg.txt     # décor
python3 tools/gpt-img.py art-src/planche-a.png --ratio 1:1 < art-src/planche-a.txt         # planche d'autocollants (medium)
python3 tools/gpt-img.py art-src/perso-2.png --ratio 2:3 --ref art/perso.webp < p.txt      # même personnage, autre pose
```

- **Même interface que `gemini-img.py`** (`OUT --ratio … [--size …] [--ref IMG …] < consigne`) : les scripts existants (`peint.py`, `sprites.py`…) n'ont qu'à changer le nom de l'outil. `--model` est accepté et ignoré.
- **3 formats natifs**, dont le serveur choisit la taille : paysage ≈ 16:9 (1672×941 constaté le 19/12/2026), portrait 3:4 (1086×1448), carré 1:1. Il suit parfois le ratio que la consigne demande (vu : 1913×822 pour un 21:9). Tout autre ratio (21:9, 2:3…) est généré au format natif le plus proche puis **recadré au centre** ; la consigne reçoit alors une phrase qui demande de garder l'essentiel dans la zone gardée. `--size 2K` (ou `2048`) agrandit le grand côté final ; sans `--size`, on garde la taille native (≈ 1670 px de large en paysage ; pour un fond de 2560 px, `--size 2560` ou laisser `peint.py` agrandir).
- **Qualité** : `medium` par défaut (25–35 s constatés), `high` pour les décors (~2 min), `low` pour un essai de composition (~15 s). Le compteur de l'abonnement ChatGPT reste borné : la discipline des 3 générations par image tient toujours.
- **Pas de fond transparent** : peindre sur fond uni (« plain light cream background ») puis détourer avec `tools/cutout.py`, comme avant.
- **Références** (`--ref`, jusqu'à 16, png/jpg/webp locaux) : passent par l'endpoint `images/edits`, bien pour garder un personnage ou un style d'un jeu à l'autre. La règle de la photo réelle d'un enfant vaut ici aussi (lue à son emplacement, jamais dans un dépôt ni une capture publiée).
- **Coulisses** : l'outil se relance avec le Python du venv Hermes (`~/.hermes/hermes-agent/venv`) et `HERMES_HOME=~/.openclaw/codex-img`, connexion Codex réservée aux jeux ; il **refuse** tout autre `HERMES_HOME` (renouveler le jeton du profil `~/.hermes` couperait Hermes). Ne jamais lancer la CLI `hermes` sans ce `HERMES_HOME`. Jeton absent ou expiré → message clair, puis `HERMES_HOME=~/.openclaw/codex-img ~/.local/bin/hermes auth add openai-codex`. Erreurs passagères (429, 5xx) : 2 nouveaux essais à 30 s.
- **Source** : `jeux-thea/tools/gpt-img.py`, recopié dans `<jeu>/tools/` par `tools/sync.py` (comme FRAMEWORK) ; ne pas le modifier dans un jeu. `sync.py --skip <jeu>` laisse un jeu de côté pendant qu'une autre session y travaille.
