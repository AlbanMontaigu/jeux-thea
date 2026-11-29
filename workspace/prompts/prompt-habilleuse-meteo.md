# Nouveau jeu de Théa : « L'habilleuse de la météo »

Tu travailles dans `~/thea-jeux/`. Lis d'abord `CLAUDE.md` (racine), puis **seulement** les sections utiles de `jeux-thea/docs/FRAMEWORK.md` : § 2 (pile), § 3 (règles de conception), § 4 (structure), § 5 (chargement), § 9 (kit), § 10 (tests), § 15 (check-list nouveau jeu). Pour t'inspirer, prends `jeu-thea-cuisine` comme modèle (le plus récent, déjà sur GSAP), mais n'en lis que ce dont tu as besoin (`grep -n` puis lecture autour). Respecte à la lettre les règles d'économie de tokens (§ 12), en particulier : **tests ciblés sur ce que tu viens de faire, suite complète seulement à la fin**.

## Le jeu en une phrase

Un personnage (Théa en avatar dessiné) attend devant la fenêtre. Dehors il pleut, il neige, il fait soleil ou il fait froid. Théa (3 ans) doit l'habiller pour sortir. Si une tenue ne va pas, le personnage sort quand même et il lui arrive quelque chose de **drôle**. Il n'y a jamais de « faux ».

But pédagogique : reconnaître le temps et les saisons, la logique « s'il pleut alors parapluie », et l'autonomie pour s'habiller le matin.

## Règles non négociables (rappel du FRAMEWORK § 3)

- Aucune lecture nécessaire, **aucune voix de synthèse**. Bruitages permis (Howler), mais le jeu doit être compréhensible sans le son.
- **Pas d'échec** : une erreur produit une conséquence rigolote et réparable, jamais une croix, un « non », ni une perte de points.
- **Jamais un bouton posé sur un élément de jeu**, ni un élément sur un autre. Zones réservées pour les boutons du kit. Contrôle par le test de chevauchement.
- Une tape suffit partout, et le glisser marche aussi. Cibles d'au moins ≈ 12 vmin. Retour visuel en moins de 100 ms.
- Aide discrète après ≈ 10 s d'inactivité (le vêtement attendu brille doucement), plus appuyée ensuite.
- Tablette d'abord : paysage **et** portrait, plein écran, hors ligne.

## Écran de jeu

- **La fenêtre** : grande, à côté du personnage. On y voit le temps qu'il fait, animé : gouttes et flaques, flocons et sol blanc, soleil et ciel bleu, vent qui fait bouger l'arbre, nuages gris. **L'arbre dehors montre la saison** : bourgeons et fleurs (printemps), feuilles vertes et fruits (été), feuilles rousses qui tombent (automne), branches nues et neige (hiver).
- **Le personnage** : debout au centre, en sous-vêtements simples ou en pyjama au départ. Il réagit : il regarde la fenêtre, il sourit quand on lui met quelque chose d'adapté, il fait une petite moue s'il a froid.
- **L'armoire / le portemanteau** : une rangée de vêtements sur le côté (en bas en portrait). On tape un vêtement : il vole vers le personnage et se met à la bonne place. On peut aussi le glisser (GSAP Draggable). On tape un vêtement déjà porté : il retourne dans l'armoire.
- **La porte** 🚪 : quand Théa pense que c'est bon, elle tape la porte. Le personnage sort.

## Les vêtements (données dans `content.js`)

Chaque vêtement a : un id, une zone du corps (tête, yeux, cou, mains, haut, manteau, bas, pieds, main tenue), des étiquettes de temps (`pluie`, `neige`, `froid`, `soleil`, `chaud`), un ordre de superposition, un dessin dans `art.js`.

Liste de départ : bonnet, casquette ou chapeau de soleil, lunettes de soleil, écharpe, gants ou moufles, pull, tee-shirt, manteau d'hiver, ciré ou imperméable, pantalon, short, bottes de pluie, bottes de neige ou après-ski, sandales, baskets, parapluie, crème solaire (geste : on frotte sur les joues).

## Les temps (données dans `content.js`)

- *Pluie* : il faut parapluie **ou** ciré, et bottes de pluie.
- *Neige / grand froid* : il faut bonnet, manteau, gants et bottes de neige (l'écharpe est un plus).
- *Soleil chaud* : il faut casquette ou chapeau et lunettes, et une tenue légère (short, tee-shirt, sandales). Crème solaire en bonus.
- *Frais et nuageux* : pull et baskets.
- Niveau 3 seulement : des temps mélangés, par exemple pluie froide (ciré + bonnet + bottes) ou soleil d'hiver (lunettes + manteau).

Une tenue est réussie quand tous les indispensables sont là et qu'il n'y a pas de contresens grave (manteau sous le grand soleil, sandales dans la neige).

## Les conséquences drôles (le cœur du jeu)

Le personnage sort, on voit la scène dehors quelques secondes, puis :
- **Pas de parapluie ni de ciré sous la pluie** : il se retrouve trempé, les cheveux collés, avec une goutte au bout du nez et une grimace rigolote. Il s'ébroue comme un chien en rentrant.
- **Sandales ou baskets dans les flaques** : ses pieds font « splotch », il sort de l'eau des chaussures en les vidant.
- **Pas de bonnet ou de gants dans la neige** : nez tout rouge, il grelotte, il souffle sur ses doigts et un petit glaçon pend à son nez.
- **Pas de lunettes ni de casquette au soleil** : il plisse les yeux et met la main en visière.
- **Manteau ou bonnet sous le grand soleil** : il devient tout rouge, des gouttes de sueur perlent, il s'évente.
- Ensuite, **il rentre tout seul**. Les vêtements adaptés restent sur lui et l'indispensable qui manquait clignote doucement dans l'armoire. On répare et on ressort.

**Tenue réussie** : une petite scène joyeuse dehors (il saute dans les flaques, fait un bonhomme de neige, mange une glace, ramasse des feuilles), un bruitage, des confettis (canvas-confetti), puis on passe au temps suivant.

## Progression et durée de vie

- **Niveau 1** : un seul indispensable (parapluie sous la pluie, bonnet dans la neige, lunettes au soleil). Peu de vêtements dans l'armoire.
- **Niveau 2** : tenue complète de 3 ou 4 pièces, avec quelques intrus dans l'armoire.
- **Niveau 3** : temps mélangés, plus d'intrus, et **ordre réaliste** : chaussettes avant les bottes, pull avant le manteau, l'écharpe par-dessus le manteau. Si on met le manteau avant le pull, le pull glisse et le personnage fait « hein ? » avec un haussement d'épaules, sans échec.
- Le temps est tiré au hasard à chaque manche, avec une saison cohérente et sans répéter deux fois de suite le même temps.
- Des étoiles s'accumulent comme dans les autres jeux. Un palier débloque un accessoire bonus pour personnaliser l'avatar (bottes à pois, bonnet à pompon, parapluie grenouille).

## Avatar de Théa

- Dessin SVG simple et mignon dans `art.js`, réglable par des données en tête de `content.js` : couleur et longueur des cheveux, coiffure, couleur de peau, couleur des yeux. **Valeurs à demander à Alban avant de dessiner**, avec une proposition par défaut.
- **Jamais de photo, jamais le prénom écrit** : le dépôt est public.
- Expressions dessinées : neutre, sourire, grimace trempée, grelottant, ébloui, en sueur, perplexe. On passe de l'une à l'autre avec GSAP (pas de MorphSVG, sauf vrai besoin).

## Bonus : le vrai temps de Saint-Avertin

- Fichier `weather.js`. API **Open-Meteo**, gratuite, sans clé et compatible CORS : `https://api.open-meteo.com/v1/forecast?latitude=47.37&longitude=0.73&current=temperature_2m,weather_code,precipitation,snowfall,wind_speed_10m,is_day&timezone=Europe/Paris`. Utilise les coordonnées **de la commune**, arrondies à 2 décimales, et jamais l'adresse.
- Transformation en temps du jeu dans une **fonction pure** `toGameWeather({code, temp, precip, snow, wind, isDay})`, qui renvoie `pluie`, `neige`, `froid`, `soleil`, `chaud` ou `frais`. Seuils de départ : moins de 5 °C = froid, plus de 22 °C au soleil = chaud. Codes WMO : 51 à 67 et 80 à 82 = pluie, 71 à 77 et 85 à 86 = neige, 95 et plus = orage traité comme pluie, 0 et 1 = soleil. La saison vient de la date du jour.
- **La première manche de la partie = le vrai temps dehors** (« comme par la fenêtre de la cuisine »), les manches suivantes sont au hasard. Un petit pictogramme 🏠 sur la fenêtre signale que c'est le temps réel. Il reste hors des zones de jeu.
- Si l'appel échoue (hors ligne, délai de plus de 3 s) : un temps au hasard, en silence. Le service worker **ne met jamais en cache** l'appel météo. Le résultat est gardé 30 minutes dans `localStorage`.
- Le jeu n'affiche pas de température en chiffres (elle ne sait pas lire), seulement l'image : thermomètre bleu ou rouge, buée sur la vitre quand il fait froid.

## Structure du dépôt (FRAMEWORK § 4)

`jeu-thea-habille/` : `CLAUDE.md`, `README.md`, `index.html`, `style.css`, `vendor/` (GSAP 3.15.1 + Draggable, Howler 2.2.4, canvas-confetti 1.9.4, copiés et figés comme dans la cuisine), `thea-kit.js` (copie de la source, jamais modifiée ici), `game.js` (moteur, états), `gestures.js` (habiller, retirer, frotter la crème, porte), `content.js` (vêtements, temps, niveaux, réglages avatar), `art.js` (dessins SVG), `weather.js`, `sw.js` + `manifest.json` + `icons/`, `tools/` (tests). Pas de fichier moteur au-delà de ~500 lignes, des `<script>` classiques, positions en `%` ou `vmin`.

## Déroulé de travail (à respecter, pour ne pas brûler de tokens)

1. **Plan court** (fichiers, état du jeu, liste des vêtements et des temps), puis demande à Alban les réglages de l'avatar. Attends sa réponse.
2. **Prototype vertical** : un seul temps (la pluie), 4 vêtements, une conséquence drôle et une réussite, avec la vraie mise en page et le kit. Test de chevauchement ciblé sur cet écran. Commit. **Stop : Alban valide sur la tablette.**
3. Ensuite, le contenu par petits lots (un temps et ses conséquences à la fois). Pour chaque lot, un test **ciblé** (`play-check.js --only <temps>`), sans rejouer tout.
4. Les niveaux 2 et 3 (intrus, ordre de superposition), puis la météo réelle (`weather.js` et son test unitaire de `toGameWeather` en Node, sans navigateur).
5. **Fin seulement** : suite complète (chevauchement sur toutes les tailles + partie complète de chaque temps et niveau), lecture de la fin uniquement (`| tail -20`).

## Tests (`tools/`, contrat FRAMEWORK § 10 : dernière ligne `VERDICT: OK|FAIL`)

- `overlap-check.js` : reprendre celui de la cuisine et l'adapter (6 tailles, paysage et portrait). Aucun bouton du kit, la porte ni l'armoire ne recouvrent le personnage ou la fenêtre.
- `play-check.js [--only pluie,neige]` : pour chaque temps et niveau, habiller correctement puis sortir donne la scène de réussite ; habiller avec un indispensable manquant donne la bonne conséquence drôle, **jamais** un élément « faux », puis le personnage rentre.
- `weather-check.js` (Node pur) : table de cas WMO et température → temps du jeu attendu, plus le cas hors ligne.
- Accélérer avec `gsap.globalTimeline.timeScale(20)`. `playwright-core` est déjà dans `~/thea-jeux/node_modules`.

## Intégration au portail, comme les autres

1. Dépôt GitHub **public** `AlbanMontaigu/jeu-thea-habille`, branche `main`, cloné dans `~/thea-jeux/jeu-thea-habille`.
2. `CLAUDE.md` du jeu : copier celui de la cuisine, n'adapter que la partie **au-dessus** des marqueurs `COMMUN`, puis lancer `python3 ../jeux-thea/tools/sync.py` (il détecte tout seul les dossiers `jeu-thea-*`, injecte le bloc commun et copie `docs/FRAMEWORK.md`). `python3 ../jeux-thea/tools/sync.py --check` doit dire `VERDICT: OK`.
3. Accueil `thea.montaigu.org` : ajouter dans le tableau `GAMES` de `jeux-thea/index.html` l'entrée `{name:'Habille-moi', icon:'🧥', url:'https://habille.montaigu.org/'}`, avec des `shortcuts` par temps si utile (`#w=pluie`, `#w=neige`, `#w=soleil`, gérés par le jeu).
4. Mise en ligne (FRAMEWORK § 11) : **ne touche pas toi-même à l'infra** (Coolify, cloudflared, DNS). Quand le jeu est prêt et commité, arrête-toi et dis à Alban de demander à Clawd : « mets en ligne habille.montaigu.org comme la cuisine (app Coolify `habille` dans le projet `thea`, build static depuis le dépôt public, ingress cloudflared + CNAME) ». Clawd déploie ensuite le jeu et l'accueil.
5. Mettre à jour la section « Mise en ligne » du `FRAMEWORK.md` source (tableau des sites), puis relancer `sync.py`. Mettre aussi à jour le `README.md` du jeu.
6. Incrémenter `VERSION` dans `sw.js` à chaque modification mise en ligne.
7. Commits en français, courts et parlants. Pousse chaque dépôt touché (`jeu-thea-habille`, `jeux-thea`). Ne commite jamais de secret. Laisse intactes les modifications déjà en cours dans les autres dépôts : ne commite que tes fichiers.

## À la fin, rends à Alban

Un résumé court : ce qui marche, les commits, le résultat des tests (dernières lignes), ce qui reste à valider sur la tablette (les dessins, que tu ne vois pas), et la phrase exacte à envoyer à Clawd pour la mise en ligne.
