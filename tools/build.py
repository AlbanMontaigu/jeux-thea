#!/usr/bin/env python3
"""Numéro de build d'un jeu de Théa (ou de l'accueil).

Le numéro vit dans index.html : <meta name="thea-build" content="AAAAMMJJ-HHMM-empreinte">.
Le kit (thea-kit.js) l'affiche en bas de l'écran et le compare à celui du index.html du serveur :
le bouton 🔄 n'apparaît que si les deux diffèrent.

L'empreinte = sha1 des fichiers servis (suivis ou nouveaux, hors docs/, tools/, *.md, *.py, fichiers
cachés), le numéro lui-même mis de côté. Le numéro ne change donc QUE si le contenu change ; la date
est celle du premier `build.py` après le changement. S'il y a un sw.js avec `const VERSION = '…'`,
son nom de cache suit le build (plus de VERSION à incrémenter à la main).

Usage (à lancer avant chaque commit d'un changement du jeu, et avant toute mise en ligne) :
  python3 tools/build.py [DOSSIER]           # DOSSIER = le jeu (défaut : dossier courant) ; écrit si besoin
  python3 tools/build.py [DOSSIER] --check   # n'écrit rien ; exit 1 si le numéro n'est plus à jour
Dernière ligne : VERDICT: OK | FAIL
"""
import hashlib
import re
import subprocess
import sys
import time
from pathlib import Path

META_RE = re.compile(r'(<meta name="thea-build" content=")([^"]*)(">)')
SW_RE = re.compile(r"(const VERSION = ')([^']*)(';)")
SKIP_DIRS = ("docs/", "tools/", "node_modules/")
SKIP_EXT = (".md", ".py", ".pyc")


def served_files(root: Path):
    out = subprocess.run(["git", "-C", str(root), "ls-files", "-co", "--exclude-standard"],
                         capture_output=True, text=True, check=True).stdout.split("\n")
    return sorted(f for f in out if f and not f.startswith(SKIP_DIRS) and not f.endswith(SKIP_EXT)
                  and not any(part.startswith(".") for part in f.split("/")) and (root / f).is_file())


def fingerprint(root: Path) -> str:
    h = hashlib.sha1()
    for f in served_files(root):
        data = (root / f).read_bytes()
        if f == "index.html":
            data = META_RE.sub(r"\1\3", data.decode()).encode()
        elif f == "sw.js":
            data = SW_RE.sub(r"\1\3", data.decode()).encode()
        h.update(f.encode() + b"\0" + data + b"\0")
    return h.hexdigest()[:6]


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    check = "--check" in sys.argv
    root = Path(args[0] if args else ".").resolve()
    index = root / "index.html"
    html = index.read_text()
    m = META_RE.search(html)
    if not m and not check:  # première fois : on pose la ligne (vide) juste après <meta charset>, avant l'empreinte
        html, n = re.subn(r'(<meta charset="utf-8">)', r'\1\n<meta name="thea-build" content="">', html, count=1)
        if not n:
            print("index.html sans <meta charset=\"utf-8\"> : où poser le numéro ?")
            print("VERDICT: FAIL")
            return 1
        index.write_text(html)
        m = META_RE.search(html)
    current = (m.group(2) or None) if m else None
    fp = fingerprint(root)
    up_to_date = current is not None and current.endswith("-" + fp)
    sw = root / "sw.js"
    swm = SW_RE.search(sw.read_text()) if sw.exists() else None

    if up_to_date and (not swm or swm.group(2).endswith(current)):
        print(f"build {current} : à jour")
        print("VERDICT: OK")
        return 0
    if check:
        print(f"build {current or '(absent)'} : plus à jour (empreinte {fp}) — lancer : python3 {Path(__file__).resolve()} {root}")
        print("VERDICT: FAIL")
        return 1

    build = current if up_to_date else time.strftime("%Y%m%d-%H%M-") + fp
    index.write_text(META_RE.sub(lambda x: x.group(1) + build + x.group(3), html, count=1))
    if swm:
        prefix = swm.group(2).split("-")[0]
        sw.write_text(SW_RE.sub(lambda x: x.group(1) + f"{prefix}-{build}" + x.group(3), sw.read_text(), count=1))
    print(f"build {build}" + (" (sw.js suit)" if swm else ""))
    print("VERDICT: OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
