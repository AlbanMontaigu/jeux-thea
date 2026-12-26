# Workspace des jeux de Théa

Espace de travail dédié aux jeux de Théa, volontairement isolé de tout le reste (pas de consignes OpenClaw au-dessus).
**Démarrer une session dans le dossier du jeu concerné** (ex. `~/thea-jeux/jeu-thea-cuisine`) : seul son `CLAUDE.md` est chargé, c'est le plus économe. Démarrer ici seulement pour un travail transverse (kit commun, framework, nouveau jeu).

## Ce qu'il y a ici

| Dossier | Dépôt GitHub (public) | Site | Mise en ligne (app Coolify) |
|---|---|---|---|
| `jeux-thea/` | `AlbanMontaigu/jeux-thea` | https://thea.montaigu.org (accueil, liste des jeux, **la seule appli installable** : chaque jeu est sous `/<jeu>/` depuis le 14/12/2026) + **source du framework, des consignes communes et du kit** | `python3 deploy.py` (`thea`) |
| `jeu-thea-cherche/` | `AlbanMontaigu/jeu-thea-cherche` | https://thea.montaigu.org/cherche/ | `python3 deploy.py` (`cherche`) |
| `jeu-thea-cuisine/` | `AlbanMontaigu/jeu-thea-cuisine` | https://thea.montaigu.org/cuisine/ | `git push` + `coolify-deploy.py cuisine` |
| `jeu-thea-habille/` | `AlbanMontaigu/jeu-thea-habille` | https://thea.montaigu.org/habille/ | `git push` + `coolify-deploy.py habille` |
| `jeu-thea-veto/` | `AlbanMontaigu/jeu-thea-veto` | https://thea.montaigu.org/veto/ | `git push` + `coolify-deploy.py veto` |
| `jeu-thea-dessine/` | `AlbanMontaigu/jeu-thea-dessine` | https://thea.montaigu.org/dessine/ (trace et colorie) | `git push` + `coolify-deploy.py dessine` |
| `jeu-thea-potager/` | `AlbanMontaigu/jeu-thea-potager` | https://thea.montaigu.org/potager/ (le potager) | `git push` + `coolify-deploy.py potager` |
| `jeu-thea-chat/` | `AlbanMontaigu/jeu-thea-chat` | https://thea.montaigu.org/chat/ (trouve le chat) | `git push` + `coolify-deploy.py chat` |
| `jeu-thea-bulles/` | `AlbanMontaigu/jeu-thea-bulles` | https://thea.montaigu.org/bulles/ (tas de bulles de chats qui s'éboule, tri par 3) | `git push` + `coolify-deploy.py bulles` |
| `jeu-thea-salon/` | `AlbanMontaigu/jeu-thea-salon` | https://thea.montaigu.org/salon/ (le salon : dents, cheveux, visage, barbe, se faire beau) | `git push` + `coolify-deploy.py salon` |
| `jeu-thea-nettoie/` | `AlbanMontaigu/jeu-thea-nettoie` | https://thea.montaigu.org/nettoie/ (Tout propre ! : six objets à laver, chacun avec ses outils) | `git push` + `coolify-deploy.py nettoie` |
| `jeu-thea-magie/` | `AlbanMontaigu/jeu-thea-magie` | https://thea.montaigu.org/magie/ (La petite magicienne : soleil, nuage, vent et cristal transforment le paysage) | `git push` + `coolify-deploy.py magie` |
| `node_modules/` | — | `playwright-core` partagé pour les tests de tous les jeux (`npm install` ici) | — |

`coolify-deploy.py` = `python3 ~/.openclaw/scripts/coolify-deploy.py`. Procédure complète et vérification : section « Mise en ligne sur Coolify » du bloc commun ci-dessous, FRAMEWORK § 11.

Ce `CLAUDE.md`, `package.json` et `package-lock.json` sont des liens vers `jeux-thea/workspace/` (versionnés là) : les éditer ici modifie le dépôt `jeux-thea`, à commiter.

Nouveau jeu : dossier frère `jeu-thea-<nom>/` (dépôt git), servi sous `https://thea.montaigu.org/<nom>/` (app Coolify à ce domaine, sans ingress ni CNAME), check-list → `jeux-thea/docs/FRAMEWORK.md` § 15. Le script de synchronisation le prend en compte tout seul.

## Synchroniser les consignes

```sh
python3 jeux-thea/tools/sync.py          # recopie FRAMEWORK.md + bloc commun partout
python3 jeux-thea/tools/sync.py --check  # vérifie sans écrire
```

<!-- COMMUN:DEBUT (bloc synchronisé depuis jeux-thea/docs/CLAUDE-commun.md, ne pas éditer ici) -->
## Consignes communes aux jeux de Théa

> Bloc synchronisé : source `jeux-thea/docs/CLAUDE-commun.md`. **Ne pas le modifier dans un jeu** : modifier la source, puis `python3 ../jeux-thea/tools/sync.py` (depuis un jeu) ou `python3 tools/sync.py` (depuis `jeux-thea`).
> Référence complète : `docs/FRAMEWORK.md` (copie synchronisée dans chaque dépôt). **La lire par section** (sommaire en tête), jamais en entière sans raison.

### Pour qui
Théa, **3 ans**, sur tablette. Elle ne lit pas.

### Règles de conception (Alban, non négociables) → FRAMEWORK § 3
- **Aucun texte à lire**, tout passe par l'image, l'animation et le geste.
- **Pas de voix de synthèse** (ni `speechSynthesis`, ni voix générée). Bruitages permis, mais le jeu reste compréhensible son coupé.
- **Jamais un bouton posé sur un élément de jeu**, ni un élément sur un autre (contrôlé par test).
- **Pas d'échec** : une erreur fait gigoter l'objet ou dire « non » au guide, rien de plus.
- **Gestes réalistes** : en versant, le récipient d'arrivée est en dessous ; le four s'allume avant d'enfourner ; etc.
- **Chaque geste a un résultat visible.** Déplacer un objet = le **glisser** à sa place ; une tape seule ne le déplace pas (pas de mode facile : retiré de tous les jeux le 13/12/2026). Les gestes qui sont des tapes dans la vie (couper, casser l'œuf, appuyer sur un bouton) restent des tapes (Alban, 29/11/2026).
- Grandes cibles (≈ 12 vmin min.), retour immédiat à chaque tape.
- **Toute page respecte les zones sûres via le kit** (14/12/2026 : en appli installée sur Android, la barre d'état et la barre de navigation recouvraient les écrans) : meta viewport avec `viewport-fit=cover` ; le conteneur racine et tout élément fixé au bord s'écartent de `var(--sat)` / `--sar` / `--sab` / `--sal` (définies par le kit = `env(safe-area-inset-*)`) ; hauteurs en `100dvh`, jamais `100vh` seul ; seul le décor (sans tapes) passe sous les barres. Test : `node ../jeux-thea/tools/safe-area-check.js --only <jeu>` (FRAMEWORK § 9).
- **La mise en page se recalcule via le relayout du kit, jamais figée à l'init** (14/12/2026 : en appli installée, Chrome démarre avec taille et zones sûres provisoires puis les corrige sans `resize`). Le kit surveille la géométrie (sonde `env(safe-area-inset-*)` + ResizeObserver, visualViewport, rotation, retour d'onglet…) et émet un `resize` (+ `TheaKit.onLayout(fn)`) quand elle change vraiment : tout calcul de taille en JS (colonnes, `vmin()` mis en cache, canvas, positions) se refait dans cet écouteur, **sans toucher à l'état de la partie**. Test : `node ../jeux-thea/tools/relayout-check.js --only <jeu>` (FRAMEWORK § 9).
- **Objets posés sur un tableau peint (cherche-et-trouve, trouve le chat…) : ils appartiennent à la peinture** (Alban, 06/12/2026). Taille selon la profondeur (petit au fond, à une fenêtre, sur un toit ; plus grand devant, à l'échelle des gens et objets voisins), pas de grossissement global ni de gros plancher ; teinte du tableau (filtre CSS déclaratif par tableau : soleil, crépuscule, neige, nuit…) et ombre douce au sol, jamais de halo ni de couleurs plus vives que le décor. Seule l'image rapetisse : la zone de tape reste ≥ 12 vmin. L'objet trouvé reprend ses vraies couleurs. Vérifier chaque tableau sur captures.
- **Images peintes → `tools/gpt-img.py`** (gpt-image-2, abonnement ChatGPT d'Alban, 19/12/2026 ; même interface que l'ancien outil, 3 formats natifs recadrés au ratio demandé, pas de fond transparent → détourage `cutout.py` ; FRAMEWORK § 18). **`gemini-img.py` = secours, seulement si Alban le décide** (payé à l'usage). Puis `cutout.py`, `peint.py` comme avant (15/12/2026, refonte d'habille) : un personnage ou un objet peint garde des **proportions vraies** (les bottes couvrent le bas des jambes, aucun trou ; des doigts de gant ronds d'enfant, jamais des griffes ; à défaut, des moufles). Une fenêtre qui sert à lire la météo est **grande et va jusqu'au sol** ; aucun élément peint du fond ne coupe un autre (contrôle dans `overlap-check`). **Discipline** : 3 générations au plus par image, un détourage propre *à la taille d'affichage* (pas au pixel ; s'il résiste après 2 essais → repeindre sur fond uni, recouvrir ou couper plus large), une passe bornée (~40 min) puis on livre et on liste ce qui reste. Un agent a été arrêté le 15/12 après 1 h passée à tourner en rond sur des masques. **Photo réelle d'un enfant** (modèle pour Théa, envoyée au générateur d'images avec l'accord d'Alban) : on la lit à son emplacement, elle ne va **jamais** dans le dépôt, `art-src`, un commit ou une capture publiée ; le résultat reste un dessin animé, pas un portrait.
- **L'aide ne vient jamais seule** : elle s'affiche seulement quand on tape le bouton d'aide 👆 ; si rien ne se passe (≈ 10 s), seul le bouton d'aide bouge (Alban, 06/12/2026). Bouton commun : `TheaKit.help` ; l'aide elle-même = `TheaKit.show` (voile troué + main qui rejoue le geste, 07/12/2026), jamais une simple lueur (FRAMEWORK § 9). **Pas de plein écran automatique** (07/12/2026) : seul le bouton ⛶. Manifeste PWA en `"display": "standalone"`, jamais `fullscreen` ni `display_override` (sinon l'appli installée démarre en plein écran, 13/12/2026).

### Pile technique → FRAMEWORK § 2, 5, 6
- **HTML + CSS + SVG + JS pur**, `<script>` classiques, pas de modules, pas d'outil de construction, pas de React/Vue.
- **GSAP 3.15.1** (cœur + Draggable + InertiaPlugin + MotionPathPlugin + Flip) pour toute animation qui réagit à l'enfant, tout enchaînement et tout glisser-déposer. Optionnels : Physics2DPlugin, MorphSVGPlugin.
- **Howler.js 2.2.4** pour les bruitages, **canvas-confetti 1.9.4** pour la fête de fin.
- Bibliothèques **copiées dans `vendor/`**, jamais chargées depuis un CDN (hors ligne + Cloudflare Access). Ajouter les nouveaux fichiers à `sw.js`.
- Phaser / KAPLAY / PixiJS : non (KAPLAY seulement pour un futur jeu d'action). Rive / Lottie : non.
- Kit commun `thea-kit.js` : **source dans `jeux-thea`**, copie dans chaque jeu, **jamais modifiée dans un jeu** (FRAMEWORK § 9).

### Économie de tokens (obligatoire) → FRAMEWORK § 12
1. Lire ce fichier, puis seulement la section utile de `docs/FRAMEWORK.md`.
2. **Ne jamais lire en entier** un fichier de contenu (dessins, recettes, tableaux) : `grep -n` puis lire autour.
3. **Ne jamais ouvrir `vendor/`, `node_modules/`.**
4. **Ne jamais réécrire ce que la pile fait** : glisser → Draggable ; enchaînement → `gsap.timeline()` ; attente → `gsap.delayedCall()` ; déplacement dans le DOM → Flip ; son → Howler. Un `pointermove` fait main ou des `setTimeout` en cascade = signal d'alerte.
5. Éditions ciblées, jamais réécrire un fichier entier. Un sujet par modification.
6. **Tests ciblés, pas de bout en bout par réflexe** (règle d'or d'Alban, 28/11/2026) : une fonction ajoutée ou corrigée se teste *spécifiquement* (`--only <id>`, l'écran ou le geste touché). La suite complète (`play-check.js` sans filtre, `overlap-check.js` toutes tailles) **seulement pour un gros changement** (moteur, kit commun, mise en page, migration). Toujours ne lire que la fin (`… 2>&1 | tail -20`).
   - **Pas d'emballement dans les tests** (Alban, 13/12/2026 : des correctifs qui passaient 20 à 40 min dans des suites de tests) : budget indicatif **~5 min de tests par correctif**. On lance le test qui couvre ce qui a changé, **une fois** ; on ne relance pas plusieurs suites « pour être sûr », ni en double en arrière-plan.
   - **Pas de doublon entre Hermes et Clawd** (Alban, 25/12/2026, tous les jeux) : on teste la modification et ses effets directs ; ce que l'un a testé sur un commit, l'autre ne le refait pas, et on ne relance rien systématiquement.
   - **Un nouveau test de régression reste petit** : le cas qui reproduit le bug (le format et le scénario signalés par Alban) + 1 format opposé (paysage/portrait). Pas de matrice « 10 formats × 3 parties × toutes les étapes » ; si un balayage large a un intérêt, il va derrière une option (`--full`) et le mode par défaut reste rapide (< 1 min).
   - **Captures** : 3 à 4 suffisent (tablette paysage, tablette portrait, téléphone portrait, + le cas signalé) ; pas de série par légume × étape × format.
   - **Perf-check** seulement si on touche aux animations, aux images ou à la mise en page, et en mode court.
7. Le contenu est déclaratif : ajouter une recette ou un tableau ne touche pas au moteur.
8. Mettre à jour README + partie spécifique de ce `CLAUDE.md` quand la structure change.

### Tests et mise en ligne → FRAMEWORK § 10, 11
- **Aucune mise en ligne sans tests verts** (dernière ligne `VERDICT: OK`) : les tests *ciblés* sur ce qui a changé suffisent pour une petite modif (règle 6). `playwright-core` est installé dans `~/thea-jeux/node_modules` (Chrome : `/Applications/Google Chrome.app`).
- Les nouveaux dessins restent à valider par Alban sur la tablette.
- **Fluide sur la tablette** (Redmi Pad 2, GPU Mali faible) : seuls `transform`/`opacity` s'animent en continu, décoration sans fin = animation du navigateur (pas une boucle GSAP), jamais de `filter`/`box-shadow` flou animé ; on enlève le coût, pas la beauté. Mesure : `node ../jeux-thea/tools/perf-check.js . 2>&1 | tail -30` (scénario `tools/perf-scenario.js`, captures avant/après `--shots`/`--diff`) → FRAMEWORK § 17.
- **Numéro de build** : après toute modification, avant le commit, `python3 ../jeux-thea/tools/build.py` (jamais de numéro ni de `VERSION` à la main) → FRAMEWORK § 11.
- Commits en français, messages courts et parlants. Dépôts publics : jamais de secret, jamais `deploy.py` (local, gitignoré).

### Mise en ligne sur Coolify → FRAMEWORK § 11
**Une seule appli installable** (14/12/2026) : l'accueil https://thea.montaigu.org et chaque jeu en sous-chemin **https://thea.montaigu.org/<jeu>/** (plus de sous-domaine par jeu). Seul l'accueil a un manifeste ; un jeu n'en a pas, son `sw.js` ne touche qu'à ses caches (`<jeu>-<build>`), ses chemins sont relatifs. Tous les sites tournent sur **Coolify (Dedibox), projet `thea`**, derrière Cloudflare Access `*.montaigu.org`. **Un `git push` ne met jamais en ligne** (pas de webhook). Se lance **depuis le Mac mini** (les scripts passent par l'accès SSH root à la Dedibox ; l'API HTTP de Coolify répond 403, ne pas l'essayer).

Deux modes, selon le site (la commande exacte est dans la partie propre au jeu, plus haut) :
- **Coolify construit depuis GitHub** (cuisine, habille, veto, dessine, potager, chat, bulles) : tests verts → `python3 ../jeux-thea/tools/build.py .` → commit → `git push` → `python3 ~/.openclaw/scripts/coolify-deploy.py <app>`. Le script attend la fin et affiche `✅ Déploiement terminé` ; il déploie **le dernier commit poussé**, donc un oubli de push = ancienne version en ligne.
- **Script local `deploy.py`** (accueil `jeux-thea`, `cherche`) : tests verts → `build.py` → commit → `git push` (sauvegarde) → `python3 deploy.py`. Il empaquette les fichiers de sa liste `FILES` (un nouveau fichier servi doit y entrer) et refuse si le numéro de build n'est pas à jour.

Vérifier (un `curl` public tombe sur la page Access, 302, ça ne prouve rien) :
- `node ../jeux-thea/tools/live-check.js --only <jeu>` : le jeu en ligne sous `/<jeu>/` (sans erreur console ni 404, SW de portée `/<jeu>/`, pas de manifeste propre) ; sans `--only` : l'accueil (manifeste, icônes, liens) + tous les jeux.
- `python3 ~/.openclaw/scripts/coolify-deploy.py --list` : nom, uuid et statut de chaque app.
- `python3 ~/.openclaw/scripts/dedibox.py exec "docker ps --format '{{.Image}} {{.Status}}' | grep <uuid>"` : en mode GitHub, l'image porte le **SHA du commit** déployé (`<uuid>:<sha>`), à comparer à `git rev-parse HEAD`. En mode `deploy.py` (tag `latest`), regarder un fichier dans le conteneur (`docker exec <conteneur> grep … /usr/share/nginx/html/index.html`).
- Côté tablette, le kit affiche 🔄 si le numéro de build du serveur a changé. La date du build est **tout en haut à droite** dans tous les jeux (Alban, 13/12/2026) : un jeu laisse ce coin libre (test `node ../jeux-thea/tools/kit-build-corner-check.js --only <jeu>`).

Hors de portée d'une session de jeu (c'est le travail de Clawd) : créer l'app Coolify d'un nouveau jeu (domaine `https://thea.montaigu.org/<jeu>`, routage par chemin ; plus d'ingress cloudflared ni de CNAME par jeu). Un nouveau jeu sans app Coolify → le demander, ne pas improviser.
<!-- COMMUN:FIN -->
