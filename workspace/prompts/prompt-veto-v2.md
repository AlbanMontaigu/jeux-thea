# Le vétérinaire des doudous : version 2 (plus de soins, plus de bobos, de l'investigation)

Tu travailles dans `~/thea-jeux/jeu-thea-veto/` (jeu déjà en ligne sur https://veto.montaigu.org, version de base écrite le 29/11/2026). Lis d'abord `CLAUDE.md` de ce dépôt (fichiers, règles du moteur, tests, mise en ligne, bloc commun), puis **seulement** les sections utiles de `docs/FRAMEWORK.md` (§ 3 règles de conception, § 6 GSAP, § 10 tests, § 12 économie de tokens). Le code actuel est petit (`content.js`, `art.js`, `game.js`, `style.css`) : lis-le, c'est ta base. Pour un sélecteur de niveau déjà fait, regarde `../jeu-thea-habille/game.js` (`drawLevels`) et son CSS `.niveaux` (grep, pas lecture entière).

## La demande d'Alban (mot pour mot)

« plus de soins différents, plus de bobos, plus d'investigation à faire »

Aujourd'hui : 4 doudous (chien, chat, lapin, ours), 4 bobos visibles (tache rouge → pansement, fièvre → thermomètre, triste → câlin, faim → biberon), 1 seul geste par bobo. C'est trop simple et trop vite fini.

## Ce qu'il faut faire

### 1. De l'investigation (le cœur de la demande)
Certains bobos **ne se voient pas d'emblée** : le doudou montre seulement un indice (il se tient la patte, se frotte l'oreille, se tient le ventre, tousse, se gratte, boite, a l'air fatigué). Théa doit **examiner** avec un outil d'examen, qui **révèle** le vrai bobo par une image, puis choisir le soin. Outils d'examen (toujours présents, rangés à part du plateau de soins, par ex. une rangée « mallette » distincte) :
- **la loupe** : glissée/tapée sur le doudou, elle grossit la zone qui fait mal et montre ce qu'il y a (une écharde/épine dans la patte, une petite bête/puce dans le poil, des boutons) ;
- **le stéthoscope** : sur le ventre ou la poitrine, on voit des ondes (cœur qui bat vite, ventre qui gargouille, toux) — bruitage possible, jamais indispensable ;
- **la lampe** : dans la bouche ou l'oreille, on voit la gorge rouge, une dent qui fait mal, quelque chose dans l'oreille ;
- **le thermomètre** devient un outil d'examen : il montre la fièvre (mercure rouge haut) ou rien.
Examiner au mauvais endroit / avec le mauvais outil : rien de grave, l'outil montre « tout va bien » (ex. stéthoscope calme), il revient. Jamais de « faux ».

### 2. Plus de bobos et plus de soins (gestes réalistes, chacun avec un résultat visible)
Vise une douzaine de bobos au total, par exemple :
- coupure / égratignure : d'abord **désinfecter** (spray ou coton : petites bulles, le doudou fait la grimace puis va mieux), puis **pansement** posé pile sur la tache ;
- écharde dans la patte (révélée par la loupe) → **pince à épiler** (on tire, elle sort, petit « pop ») ;
- bosse sur la tête → **poche de glace** (la bosse dégonfle) ;
- patte cassée/foulée (il boite) → **bandage** qui s'enroule autour de la patte ;
- fièvre (révélée au thermomètre) → **linge mouillé / gant frais** sur le front, puis il dort un peu ;
- gorge rouge / toux (lampe ou stéthoscope) → **sirop** à la cuillère ;
- oreille sale / qui gratte (lampe) → **coton-tige** ou gouttes ;
- puces / ça gratte (loupe) → **bain moussant** ou peigne, les petites bêtes s'en vont ;
- dent qui fait mal (lampe) → **brosse à dents** (frotter) ;
- boutons → **crème** à étaler en frottant (comme la crème solaire d'habille-moi) ;
- triste → câlin ; faim → biberon (déjà là) ; fatigué → **doudou + couverture**, il fait dodo (Zzz dessinés, pas de texte).
Certains bobos demandent **deux soins dans l'ordre** (désinfecter puis pansement). Le deuxième outil ne marche qu'après le premier ; sinon le doudou secoue gentiment la tête.

### 3. Niveaux (sélecteur comme habille-moi, pastilles sans texte)
- niveau 1 : bobos visibles, un seul soin (comme aujourd'hui, avec les nouveaux soins visibles : bosse, boiterie, boutons…) ;
- niveau 2 : il faut examiner d'abord (un indice → un outil d'examen → révélation → un soin) ;
- niveau 3 : examen + parfois deux soins dans l'ordre, et le plateau a plus d'outils « leurres ».
Le niveau est gardé dans localStorage ; `#n=2` le force.

### 4. Le plateau
Avec ~15 outils, on ne peut pas tout afficher à ≥ 12 vmin. Montre **à chaque doudou** une sélection : les bons outils + quelques leurres (2 au niveau 1, 3 au niveau 2, 4-5 au niveau 3), toujours ≥ 12 vmin, en paysage et en portrait. Les outils d'examen dans leur propre rangée (niveaux 2 et 3).

### 5. Plus de doudous (optionnel si le temps manque, mais apprécié)
Cochon, canard, éléphant ou souris : nouvelles formes `EARS` / `TAILS` / museau, chacun son cri synthétisé dans `tools/make-sounds.py` (aucune voix).

### 6. Carnet
Le tampon montre le doudou + l'outil principal du soin. Rien d'autre à changer, sauf si nécessaire.

## Règles (non négociables, rappel du bloc commun)
- Aucun texte à lire, aucune voix de synthèse. Pas d'échec. Une tape suffit partout, le glisser marche aussi. Cibles ≥ 12 vmin. Aide visuelle après 10 s (l'outil attendu — examen ou soin — brille), plus appuyée à 18 s.
- Jamais un bouton posé sur un élément de jeu, ni un élément sur un autre (le test le vérifie).
- Gestes réalistes (le pansement après avoir désinfecté, la glace sur la bosse, le bandage qui s'enroule autour de la patte, la cuillère de sirop à la bouche).
- Le moteur reste générique : un bobo = des données dans `content.js` (indice, examen qui révèle, soins dans l'ordre, zone) + des dessins dans `art.js` + au besoin un soin dans `CURES`. Documente ce contrat dans `CLAUDE.md`.
- GSAP pour tout ce qui bouge ; `Scope` / `later`, jamais `setTimeout`.
- Nouveaux fichiers (sons) → `sw.js` `FILES`.

## Tests (obligatoires, ciblés pendant le dev)
- Étends `tools/play-check.js` : pour chaque bobo × niveau pertinent, un mauvais examen (rien de faux, l'outil revient), le bon examen (le bobo est révélé), un soin dans le mauvais ordre (refusé gentiment), les bons soins (guéri, tampon +1). Le pansement toujours sur la bonne zone. Chevauchements + taille des outils sur 1280x800, 768x1024, 1024x768, 800x1280, 1920x1080, 412x915 (téléphone) : avec le plateau le plus chargé (niveau 3).
- Pendant le dev, `--only` sur ce que tu viens de toucher ; la suite complète **une seule fois à la fin**. `page.evaluate(() => { gsap.globalTimeline.timeScale(20); })` avec accolades.
- Test de mutation rapide sur une garde importante (casser par `sed`, vérifier que le test échoue, restaurer par le `sed` inverse ; jamais `git checkout <fichier>`).

## Fin de travail
1. `python3 ../jeux-thea/tools/build.py .` puis commits clairs en français (plusieurs commits par étape, c'est bien), `git push`.
2. Mise en ligne : `python3 ~/.openclaw/scripts/coolify-deploy.py veto` (doit finir par « Déploiement terminé »).
3. Mets à jour `README.md` (le jeu, les bobos, les niveaux, l'état) et `CLAUDE.md` (fichiers, contrat d'un bobo, tests).
4. Dernier message : un résumé court en français pour Alban (quoi de neuf, nombre de bobos/soins/doudous, résultats des tests, ce qui reste à regarder à l'œil sur la tablette), puis la ligne `VERDICT: OK` ou `VERDICT: FAIL <raison>`.

Ne touche pas à l'infra (Coolify, cloudflared, DNS), ni aux autres jeux, ni à `thea-kit.js`.
