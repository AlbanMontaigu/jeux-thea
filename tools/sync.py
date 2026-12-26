#!/usr/bin/env python3
"""Synchronise les consignes communes des jeux de Théa.

Source unique : ce dépôt (jeux-thea).
  - docs/FRAMEWORK.md     -> copié tel quel dans <jeu>/docs/FRAMEWORK.md
  - docs/CLAUDE-commun.md -> injecté entre les marqueurs COMMUN dans :
                             jeux-thea/CLAUDE.md, chaque <jeu>/CLAUDE.md, et ../CLAUDE.md (workspace)
  - tools/gpt-img.py      -> copié tel quel dans <jeu>/tools/gpt-img.py (images peintes, gpt-image-2)
  - thea-sw.js            -> copié tel quel dans chaque jeu qui a un sw.js (mode hors ligne commun)
  - thea-kit.js           -> CONTRÔLÉ seulement (une différence peut être une correction à remonter)

Les jeux = dossiers frères ../jeu-thea-* qui sont des dépôts git.

Usage :
  python3 tools/sync.py            # écrit, puis affiche le bilan
  python3 tools/sync.py --check    # n'écrit rien ; exit 1 si une copie a dérivé
  python3 tools/sync.py --kit      # recopie aussi thea-kit.js dans chaque jeu (après vérification humaine)
  python3 tools/sync.py --skip salon  # laisse de côté jeu-thea-salon (une autre session y travaille) ; répétable
Dernière ligne : VERDICT: OK | WARN | FAIL
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent          # jeux-thea
WS = ROOT.parent                                        # ~/thea-jeux
BEGIN = "<!-- COMMUN:DEBUT (bloc synchronisé depuis jeux-thea/docs/CLAUDE-commun.md, ne pas éditer ici) -->"
END = "<!-- COMMUN:FIN -->"


SKIP = {f"jeu-thea-{a}" if not a.startswith("jeu-thea-") else a
        for i, a in enumerate(sys.argv) if i > 0 and sys.argv[i - 1] == "--skip"}


def games():
    return sorted(p for p in WS.glob("jeu-thea-*") if (p / ".git").is_dir() and p.name not in SKIP)   # .git fichier = copie de travail d'un jeu, pas un jeu


def inject(text, block):
    if BEGIN not in text or END not in text:
        return None
    head, rest = text.split(BEGIN, 1)
    _, tail = rest.split(END, 1)
    return f"{head}{BEGIN}\n{block.rstrip()}\n{END}{tail}"


def main():
    check = "--check" in sys.argv
    copy_kit = "--kit" in sys.argv
    framework = (ROOT / "docs/FRAMEWORK.md").read_text()
    block = (ROOT / "docs/CLAUDE-commun.md").read_text()
    kit = (ROOT / "thea-kit.js").read_bytes()
    gptimg = (ROOT / "tools/gpt-img.py").read_bytes()
    sw = (ROOT / "thea-sw.js").read_bytes()
    fails, warns, done = [], [], []

    claude_targets = [ROOT / "CLAUDE.md", WS / "CLAUDE.md"] + [g / "CLAUDE.md" for g in games()]
    for f in claude_targets:
        if not f.exists():
            fails.append(f"{f} : absent")
            continue
        cur = f.read_text()
        new = inject(cur, block)
        if new is None:
            fails.append(f"{f} : marqueurs COMMUN absents")
        elif new != cur:
            if check:
                fails.append(f"{f} : bloc commun pas à jour")
            else:
                f.write_text(new)
                done.append(f"{f} : bloc commun mis à jour")

    for g in games():
        dst = g / "docs/FRAMEWORK.md"
        if not dst.exists() or dst.read_text() != framework:
            if check:
                fails.append(f"{dst} : copie absente ou dérivée")
            else:
                dst.parent.mkdir(exist_ok=True)
                dst.write_text(framework)
                done.append(f"{dst} : copié")
        t = g / "tools/gpt-img.py"
        if not t.exists() or t.read_bytes() != gptimg:
            if check:
                fails.append(f"{t} : copie absente ou dérivée")
            else:
                t.parent.mkdir(exist_ok=True)
                t.write_bytes(gptimg)
                t.chmod(0o755)
                done.append(f"{t} : copié")
        s = g / "thea-sw.js"
        if (g / "sw.js").exists() and (not s.exists() or s.read_bytes() != sw):
            if check:
                fails.append(f"{s} : copie absente ou dérivée")
            else:
                s.write_bytes(sw)
                done.append(f"{s} : copié")
        k = g / "thea-kit.js"
        if k.exists() and k.read_bytes() != kit:
            if copy_kit and not check:
                k.write_bytes(kit)
                done.append(f"{k} : kit recopié")
            else:
                warns.append(f"{k} : diffère de la source (vérifier : correction à remonter ou copie à refaire avec --kit)")

    for line in done:
        print("✏️ ", line)
    for line in warns:
        print("🟡", line)
    for line in fails:
        print("❌", line)
    print(f"Jeux : {', '.join(g.name for g in games()) or 'aucun'}" + (f" (laissés de côté : {', '.join(sorted(SKIP))})" if SKIP else ""))
    verdict = "FAIL" if fails else ("WARN" if warns else "OK")
    print(f"VERDICT: {verdict}")
    return 1 if (check and fails) else 0


if __name__ == "__main__":
    sys.exit(main())
