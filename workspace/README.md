# Racine du workspace `~/thea-jeux/`

Fichiers de la racine du workspace local (hors de tout dépôt), sauvegardés ici.
Sur la machine, `~/thea-jeux/CLAUDE.md`, `package.json` et `package-lock.json` sont des **liens symboliques** vers ce dossier.

- `CLAUDE.md` : consignes du workspace (bloc commun mis à jour par `tools/sync.py`).
- `package.json` / `package-lock.json` : `playwright-core` partagé pour les tests (`npm install` dans `~/thea-jeux/`).
- `prompts/` : prompts de lancement des agents de développement (archives).

Rien ici n'est mis en ligne : `deploy.py` n'embarque que sa liste `FILES`.
