// Date du build en haut à droite, dans tous les sites (Alban, 13/12/2026).
// node jeux-thea/tools/kit-build-corner-check.js [--shots DIR] [--only cuisine,chat]
// Ouvre l'accueil et chaque jeu (dossiers frères jeu-thea-*) en tablette paysage et téléphone portrait,
// fait apparaître le 🔄 (serveur qui répond un numéro de build plus récent), sur l'écran d'accueil du jeu
// puis, si possible, après une tape sur la première carte. Vérifie : date présente, dans le coin haut droit,
// sans tapes, et qu'elle ne touche ni le 🔄 ni aucun élément visible (bouton, carte, image, texte…).
// Dernière ligne : VERDICT: OK|FAIL.
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright-core');
const WS = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const SHOTS = opt('--shots'), ONLY = (opt('--only') || '').split(',').filter(Boolean);
const SITES = ['jeux-thea', ...fs.readdirSync(WS).filter(d => /^jeu-thea-[a-z]+$/.test(d)).sort()]
  .filter(d => !ONLY.length || ONLY.some(o => d.endsWith(o)));
const VIEWPORTS = [[1280, 800, 'tablette-paysage'], [390, 844, 'telephone-portrait']];
// exception (expliquée) : cherche, en partie le tableau prend tout le haut → coin haut droit de la barre du bas
const CORNER = { 'jeu-thea-cherche': '#game:not(.hidden) #bar' };
const START = ['#recipe-list > *', '.cards > .card', '#menu .card:not(.dice)', '#menu button', '.card'];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };

function serve(root) {
  const s = http.createServer((req, res) => {
    const [u, q] = req.url.split('?');
    const p = path.join(root, decodeURIComponent(u).replace(/\/$/, '/index.html'));
    if (!p.startsWith(root) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
    let body = fs.readFileSync(p);
    // vérification du kit (?tk=…) : un numéro de build plus récent → le 🔄 apparaît
    if (q && /(^|&)tk=/.test(q)) body = body.toString().replace(/(name="thea-build"\s+content=")[^"]*/, '$129991231-2359-ffffff');
    res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  });
  return new Promise(r => s.listen(0, () => r(s)));
}

const MEASURE = (corner) => {
  const W = innerWidth, H = innerHeight, vmin = Math.min(W, H) / 100;
  const c = (corner && document.querySelector(corner) || document.documentElement).getBoundingClientRect();
  const tag = document.querySelector('.tk-build');
  if (!tag) return { err: 'date absente' };
  const t = tag.getBoundingClientRect();
  const out = { tag: [t.left, t.top, t.right, t.bottom].map(Math.round), issues: [] };
  if (getComputedStyle(tag).pointerEvents !== 'none') out.issues.push('la date capte les tapes');
  if (c.right - t.right > 3.5 * vmin || t.top - Math.max(0, c.top) > 3.5 * vmin || t.top < Math.max(0, c.top)) out.issues.push('date hors du coin haut droit');
  const vis = n => { for (let e = n; e && e.nodeType === 1; e = e.parentElement) { const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return false; } return true; };
  const hit = (a, b) => a.left + 2 < b.right && b.left + 2 < a.right && a.top + 2 < b.bottom && b.top + 2 < a.bottom;   // 2 px : marge vide d'une image
  const name = n => n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (n.classList.length ? '.' + [...n.classList].join('.') : '');
  for (const n of document.body.querySelectorAll('*')) {
    if (n === tag || n.contains(tag) || tag.contains(n) || n.closest('svg') !== n && n.closest('svg')) continue;
    const r = n.getBoundingClientRect();
    if (!r.width || !r.height || !hit(t, r) || !vis(n)) continue;
    // conteneurs (écrans, fonds, barres sur toute la largeur) et décor (aria-hidden) : pas des éléments de jeu
    if ((r.width * r.height > .3 * W * H || r.width > .6 * W) && !/^(BUTTON|IMG|CANVAS)$/.test(n.tagName)) continue;
    if (n.closest('[aria-hidden="true"]')) continue;
    const leaf = /^(BUTTON|IMG|CANVAS|svg)$/.test(n.tagName) || [...n.childNodes].some(c => c.nodeType === 3 && c.textContent.trim())
      || getComputedStyle(n).backgroundImage !== 'none' || getComputedStyle(n).backgroundColor !== 'rgba(0, 0, 0, 0)';
    if (leaf) out.issues.push('date sur ' + name(n) + ` (haut ${Math.round(r.top)}, gauche ${Math.round(r.left)} / date bas ${Math.round(t.bottom)})`);
  }
  const upd = document.querySelector('.tk-upd');
  out.upd = upd ? (upd.classList.contains('tk-docked') ? 'rangé dans le jeu' : 'flottant') : 'absent';
  return out;
};

(async () => {
  const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  let fail = 0;
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const site of SITES) {
    const server = await serve(path.join(WS, site)), url = `http://localhost:${server.address().port}/`;
    for (const [w, h, vp] of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, serviceWorkers: 'block' });
      const pg = await ctx.newPage();
      await pg.addInitScript(() => { try { sessionStorage.setItem('tk-auto-/', '29991231-2359-ffffff'); } catch (e) {} });
      await pg.goto(url); await pg.waitForTimeout(1500);
      for (const step of ['accueil', 'partie']) {
        if (step === 'partie') {
          const sel = await pg.evaluate(S => S.find(s => { const n = document.querySelector(s); return n && n.offsetParent; }), START);
          if (!sel || site === 'jeux-thea') break;
          await pg.locator(sel).first().click({ timeout: 2000 }).catch(() => {});
          await pg.waitForTimeout(1800);
        }
        const m = await pg.evaluate(MEASURE, CORNER[site] || null);
        const issues = m.err ? [m.err] : m.issues;
        if (issues.length) fail++;
        console.log(`${issues.length ? '❌' : '✅'} ${site} ${vp} ${step} : date ${JSON.stringify(m.tag)} 🔄 ${m.upd}${issues.length ? ' — ' + [...new Set(issues)].join(' ; ') : ''}`);
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${site}-${vp}-${step}.png`) });
      }
      await ctx.close();
    }
    server.close();
  }
  await browser.close();
  console.log(`VERDICT: ${fail ? 'FAIL' : 'OK'}`);
  process.exit(fail ? 1 : 0);
})();
