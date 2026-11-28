# Les jeux de Théa — page d'accueil

https://thea.montaigu.org (derrière Cloudflare Access `*.montaigu.org`)

- Ajouter un jeu : une entrée dans le tableau `GAMES` de `index.html` (nom, icône, url, raccourcis), puis `python3 deploy.py`
- Raccourcis : ronds sous chaque jeu = accès direct à un tableau (`https://cherche.montaigu.org/#s=N`) ; le manifeste déclare aussi des raccourcis d'icône (appui long sur l'icône une fois la page ajoutée à l'écran d'accueil Android)
- Cuisine : https://cuisine.montaigu.org — app Coolify `cuisine` (uuid `rdgnkystp9rkas0qbxybhn7f`), construite depuis le dépôt public `AlbanMontaigu/jeu-thea-cuisine` (branche main, build pack static, nginx avec Cache-Control no-cache). Pas de webhook : après un push, `python3 ~/.openclaw/scripts/coolify-deploy.py cuisine`
- Kit commun `thea-kit.js` (source ici, copié dans chaque jeu : copie dans `cherche` (dépôt public `AlbanMontaigu/jeu-thea-cherche` depuis le 28/11/2026), copie commitée dans le dépôt `jeu-thea-cuisine`) : bouton 🌈 retour à la liste (2 tapes) + petit bouton 🔄 discret en haut à droite (pastille verte, sans clignoter, depuis le 28/11 au soir) quand le serveur a une nouvelle version (vérif 60 s). Réglages par `data-*` sur la balise script. `TheaKit.dock(el)` range les 3 boutons dans un élément du jeu (barre d'outils) au lieu de les laisser flotter, `TheaKit.dock(null)` les rend ; sans appel, rien ne change (utilisé par cherche depuis le 29/11/2026). Après une modif du kit : redeployer cherche/thea et recopier dans le dépôt cuisine
- Infra (28/11/2026) : app Coolify `thea` (uuid `1rrqqnbubsgacfga0hvprvut`, projet `thea`), même mécanique que `projects/cherche` ; ingress `thea.montaigu.org` dans `/etc/cloudflared/config.yml` (backup `config.yml.bak-20261128-thea`) + CNAME
