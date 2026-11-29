# Workspace des jeux de Théa

Espace de travail dédié aux jeux de Théa, volontairement isolé de tout le reste (pas de consignes OpenClaw au-dessus).
**Démarrer une session dans le dossier du jeu concerné** (ex. `~/thea-jeux/jeu-thea-cuisine`) : seul son `CLAUDE.md` est chargé, c'est le plus économe. Démarrer ici seulement pour un travail transverse (kit commun, framework, nouveau jeu).

## Ce qu'il y a ici

| Dossier | Dépôt GitHub (public) | Site |
|---|---|---|
| `jeux-thea/` | `AlbanMontaigu/jeux-thea` | https://thea.montaigu.org (accueil, liste des jeux) + **source du framework, des consignes communes et du kit** |
| `jeu-thea-cherche/` | `AlbanMontaigu/jeu-thea-cherche` | https://cherche.montaigu.org |
| `jeu-thea-cuisine/` | `AlbanMontaigu/jeu-thea-cuisine` | https://cuisine.montaigu.org |
| `jeu-thea-habille/` | `AlbanMontaigu/jeu-thea-habille` | https://habille.montaigu.org |
| `jeu-thea-dessine/` | `AlbanMontaigu/jeu-thea-dessine` | https://dessine.montaigu.org (trace et colorie) |
| `node_modules/` | — | `playwright-core` partagé pour les tests de tous les jeux (`npm install` ici) |

Nouveau jeu : dossier frère `jeu-thea-<nom>/` (dépôt git), check-list → `jeux-thea/docs/FRAMEWORK.md` § 15. Le script de synchronisation le prend en compte tout seul.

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
- **Chaque geste a un résultat visible.** Déplacer un objet = le **glisser** à sa place ; une tape seule ne déplace qu'en **mode facile** (bouton pour les parents). Les gestes qui sont des tapes dans la vie (couper, casser l'œuf, appuyer sur un bouton) restent des tapes (Alban, 29/11/2026).
- Grandes cibles (≈ 12 vmin min.), retour immédiat à chaque tape, aide visuelle si rien ne se passe (≈ 10 s).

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
7. Le contenu est déclaratif : ajouter une recette ou un tableau ne touche pas au moteur.
8. Mettre à jour README + partie spécifique de ce `CLAUDE.md` quand la structure change.

### Tests et mise en ligne → FRAMEWORK § 10, 11
- **Aucune mise en ligne sans tests verts** (dernière ligne `VERDICT: OK`) : les tests *ciblés* sur ce qui a changé suffisent pour une petite modif (règle 6). `playwright-core` est installé dans `~/thea-jeux/node_modules` (Chrome : `/Applications/Google Chrome.app`).
- Les nouveaux dessins restent à valider par Alban sur la tablette.
- **Numéro de build** : après toute modification, avant le commit, `python3 ../jeux-thea/tools/build.py` (jamais de numéro ni de `VERSION` à la main) → FRAMEWORK § 11.
- **Un `git push` ne met pas en ligne** : voir la commande propre au jeu ci-dessous.
- Commits en français, messages courts et parlants. Dépôts publics : jamais de secret, jamais `deploy.py` (local, gitignoré).
<!-- COMMUN:FIN -->
