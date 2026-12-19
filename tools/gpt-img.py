#!/usr/bin/env python3
"""Génère une image avec gpt-image-2 (abonnement ChatGPT d'Alban, connexion Codex OAuth, sans clé API).

Outil par défaut des images peintes (19/12/2026) ; tools/gemini-img.py = secours, seulement si Alban le décide.
Source : jeux-thea/tools/gpt-img.py, recopié dans chaque jeu par tools/sync.py (ne pas modifier dans un jeu).

Usage : python3 tools/gpt-img.py OUT.png --ratio 16:9 [--quality low|medium|high] [--size 2K|2048] [--ref IMG ...] < prompt.txt
  --ratio   n'importe quel ratio (16:9, 21:9, 2:3, 1:1…) : on génère au format natif le plus proche
            puis on recadre au centre au ratio exact. Le serveur choisit sa taille (demande 1536×1024 / 1024×1536 /
            1024×1024 ; rendu constaté le 19/12/2026 : paysage 1672×941 ≈ 16:9, portrait 1086×1448 = 3:4, carré 1:1).
  --quality medium par défaut (25–35 s) ; high pour les décors (~2 min) ; low pour les essais (~15 s).
  --size    optionnel : grand côté final en px (« 2K » = 2048) ; sans, on garde la taille native recadrée.
  --ref     images de référence (chemins locaux png/jpg/webp, jusqu'à 16) → endpoint images/edits.
  --model   accepté pour compatibilité avec gemini-img.py, ignoré.
Pas de fond transparent : peindre sur fond uni puis détourer avec tools/cutout.py, comme avant.

Tourne avec le Python du venv Hermes et HERMES_HOME=~/.openclaw/codex-img (connexion réservée aux jeux) ;
il s'y relance tout seul. Il refuse le profil par défaut ~/.hermes (le renouvellement du jeton y couperait Hermes).
"""
import argparse, os, shutil, sys, time

HERMES = os.path.expanduser('~/.hermes/hermes-agent')
VENV_PY = os.path.join(HERMES, 'venv/bin/python')
HOME_IMG = os.path.expanduser('~/.openclaw/codex-img')
LOGIN = 'HERMES_HOME=~/.openclaw/codex-img ~/.local/bin/hermes auth add openai-codex'
NATIVE = {'landscape': (16, 9), 'portrait': (3, 4), 'square': (1, 1)}  # ratios rendus par le serveur (19/12/2026)

ap = argparse.ArgumentParser(description='Image peinte via gpt-image-2 (abonnement ChatGPT)')
ap.add_argument('out'); ap.add_argument('--ratio', default='16:9')
ap.add_argument('--quality', choices=('low', 'medium', 'high'), default='medium')
ap.add_argument('--size', default=None); ap.add_argument('--ref', action='append', default=[])
ap.add_argument('--model', default=None)
a = ap.parse_args()

# 1) Se relancer dans le venv Hermes avec le HERMES_HOME isolé (jamais ~/.hermes).
home = os.environ.get('HERMES_HOME')
if home and os.path.realpath(os.path.expanduser(home)) != os.path.realpath(HOME_IMG):
    sys.exit(f'gpt-img : HERMES_HOME={home} refusé ; seul {HOME_IMG} est permis (connexion réservée aux jeux).')
if not home or os.path.realpath(sys.executable) != os.path.realpath(VENV_PY):
    if not os.path.exists(VENV_PY):
        sys.exit(f'gpt-img : Python du venv Hermes introuvable ({VENV_PY}).')
    if not os.path.isdir(HOME_IMG):
        sys.exit(f'gpt-img : {HOME_IMG} absent ; se connecter : {LOGIN}')
    env = dict(os.environ, HERMES_HOME=HOME_IMG)
    os.execve(VENV_PY, [VENV_PY, os.path.abspath(__file__)] + sys.argv[1:], env)

# 2) Préparer la demande.
prompt = sys.stdin.read().strip()
if not prompt:
    sys.exit('gpt-img : consigne vide (la passer sur l\'entrée standard : < prompt.txt).')
try:
    rw, rh = (float(x) for x in a.ratio.split(':'))
    target = rw / rh
except ValueError:
    sys.exit(f'gpt-img : ratio illisible « {a.ratio} » (ex. 16:9, 2:3, 1:1).')
aspect = min(NATIVE, key=lambda k: abs(NATIVE[k][0] / NATIVE[k][1] - target) / target)
nw, nh = NATIVE[aspect]
if abs(nw / nh - target) / target > 0.03:  # recadrage sensible → prévenir le modèle
    prompt += (f'\n\nComposition: the image will be center-cropped to a {a.ratio} aspect ratio; '
               'keep every important element well inside that central area, nothing essential near the cropped edges.')
refs = []
for r in a.ref:
    p = os.path.abspath(os.path.expanduser(r))
    if not os.path.isfile(p):
        sys.exit(f'gpt-img : référence introuvable : {r}')
    refs.append(p)
os.environ['OPENAI_IMAGE_MODEL'] = f'gpt-image-2-{a.quality}'

# 3) Générer (module image_gen/openai-codex de Hermes).
sys.path.insert(0, HERMES)
import importlib.util
spec = importlib.util.spec_from_file_location('codeximg', os.path.join(HERMES, 'plugins/image_gen/openai-codex/__init__.py'))
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
prov = m.OpenAICodexImageGenProvider()
if not prov.is_available():
    sys.exit(f'gpt-img : pas de jeton Codex valide dans {HOME_IMG}. Relancer le login : {LOGIN}')
t0 = time.time()
for attempt in range(3):
    r = prov.generate(prompt, aspect, reference_image_urls=refs or None)
    if r.get('success'):
        break
    err = str(r.get('error') or r)
    if r.get('error_type') == 'auth_required':
        sys.exit(f'gpt-img : connexion refusée ({err[:200]}). Relancer le login : {LOGIN}')
    transient = r.get('error_type') == 'api_error' and any(c in err for c in ('429', '500', '502', '503', '504', 'imeout', 'onnect'))
    if not transient or attempt == 2:
        if '401' in err or '403' in err:
            sys.exit(f'gpt-img : accès refusé ({err[:300]}). Relancer le login : {LOGIN}')
        sys.exit(f'gpt-img : échec ({r.get("error_type")}) : {err[:500]}')
    print(f'gpt-img : erreur passagère, nouvel essai dans 30 s ({err[:120]})', file=sys.stderr)
    time.sleep(30)
dt = time.time() - t0
md = r.get('metadata') or r.get('details') or {}

# 4) Recadrer au ratio exact, redimensionner si --size, écrire OUT.
from PIL import Image
im = Image.open(r['image']); im.load()
w, h = im.size
if abs(w / h - target) > 1e-3:
    if w / h > target:
        cw = round(h * target); im = im.crop(((w - cw) // 2, 0, (w - cw) // 2 + cw, h))
    else:
        ch = round(w / target); im = im.crop((0, (h - ch) // 2, w, (h - ch) // 2 + ch))
if a.size:
    s = a.size.strip().upper()
    longest = int(float(s[:-1]) * 1024) if s.endswith('K') else int(s)
    k = longest / max(im.size)
    if abs(k - 1) > 1e-3:
        im = im.resize((round(im.size[0] * k), round(im.size[1] * k)), Image.LANCZOS)
os.makedirs(os.path.dirname(os.path.abspath(a.out)) or '.', exist_ok=True)
if a.out.lower().endswith('.png') and im.size == (w, h):
    shutil.copyfile(r['image'], a.out)
else:
    im.save(a.out)
print(f'OK {a.out} — {r.get("model")} ({aspect}, rendu {w}x{h}) → {im.size[0]}x{im.size[1]}'
      f'{f", {len(refs)} réf." if refs else ""}, {dt:.0f} s')
