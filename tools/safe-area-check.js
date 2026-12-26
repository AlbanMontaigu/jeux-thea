// Zones sûres Android (barre d'état en haut, barre de navigation en bas) en appli installée (14/12/2026).
// node jeux-thea/tools/safe-area-check.js [--only cuisine,chat] [--shots DIR] [--top 40] [--bottom 48]
// Le kit expose --sat/--sar/--sab/--sal = env(safe-area-inset-*) ; chaque page s'en sert pour se tenir hors
// des barres système. Chrome de bureau n'a pas d'insets : on FORCE ces variables (haut 40 px, bas 48 px) et on
// vérifie, sur l'accueil et chaque jeu (tablette paysage + téléphone portrait, écran d'accueil puis après une
// tape sur la première carte), qu'aucun élément interactif ni image principale n'entre dans ces bandes
// (le décor aria-hidden / sans tapes, lui, peut passer dessous), et que le voile de TheaKit.show couvre tout
// l'écran avec son trou centré sur la vraie cible. Dernière ligne : VERDICT: OK|FAIL.
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright-core');
const WS = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const SHOTS = opt('--shots'), ONLY = (opt('--only') || '').split(',').filter(Boolean);
const TOP = +(opt('--top') || 40), BOTTOM = +(opt('--bottom') || 48);
const SITES = ['jeux-thea', ...fs.readdirSync(WS).filter(d => /^jeu-thea-[a-z]+$/.test(d)).sort()]
  .filter(d => !ONLY.length || ONLY.some(o => d.endsWith(o)));
const VIEWPORTS = [[1280, 800, 'tablette-paysage'], [390, 844, 'telephone-portrait']];
const START = ['#recipe-list > *', '.cards > .card', '#menu .card:not(.dice)', '#menu button', '.card'];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };

function serve(root) {
  const s = http.createServer((req, res) => {
    const p = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!p.startsWith(root) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(fs.readFileSync(p));
  });
  return new Promise(r => s.listen(0, () => r(s)));
}

const MEASURE = ([TOP, BOTTOM]) => {
  const W = innerWidth, H = innerHeight, issues = [];
  const vp = document.querySelector('meta[name="viewport"]');
  if (!vp || !/viewport-fit\s*=\s*cover/.test(vp.content)) issues.push('meta viewport sans viewport-fit=cover');
  const sat = getComputedStyle(document.documentElement).getPropertyValue('--sat').trim();
  if (sat !== TOP + 'px') issues.push(`--sat non défini par le kit (${sat || 'absent'})`);
  const vis = n => { for (let e = n; e && e.nodeType === 1; e = e.parentElement) { const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < .05) return false; } return true; };
  const name = n => n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (n.classList.length ? '.' + [...n.classList].slice(0, 3).join('.') : '');
  // rectangle réellement visible : coupé par les ancêtres qui rognent (overflow) et par l'écran
  const clip = n => {
    const r = n.getBoundingClientRect(); let a = { l: r.left, t: r.top, r: r.right, b: r.bottom };
    for (let e = n.parentElement; e && e !== document.documentElement; e = e.parentElement) {
      const c = getComputedStyle(e);
      if (c.overflow !== 'visible' && e !== document.body) { const q = e.getBoundingClientRect(); a = { l: Math.max(a.l, q.left), t: Math.max(a.t, q.top), r: Math.min(a.r, q.right), b: Math.min(a.b, q.bottom) }; }
      if (c.position === 'fixed') break;
    }
    return { l: Math.max(a.l, 0), t: Math.max(a.t, 0), r: Math.min(a.r, W), b: Math.min(a.b, H) };
  };
  const INTER = 'button,a[href],[role=button],input,.card,.tk-btn,[draggable],img,canvas';
  const seen = new Set();
  for (const n of document.querySelectorAll('body *')) {
    if (n.closest('svg') && n.tagName.toLowerCase() !== 'svg') continue;          // dessins : on juge le <svg> entier
    if (n.closest('svg') && n.parentElement.closest('svg')) continue;
    if (n.closest('[aria-hidden="true"]') || n.closest('.tk-spot,.tk-glow,.tk-ring2,.tk-hand,.tk-tapfx,.tk-build')) continue;
    const cs = getComputedStyle(n);
    const interactive = n.matches(INTER) || cs.cursor === 'pointer';
    const image = /^(img|canvas|svg)$/i.test(n.tagName) || cs.backgroundImage !== 'none';
    if (!interactive && !image) continue;
    if (cs.pointerEvents === 'none' && !n.matches(INTER)) continue;
    // fond de barre ou de panneau (dégradé CSS) qui contient des boutons / dessins : conteneur, ses enfants sont jugés un à un
    if (!interactive && !/^(img|canvas|svg)$/i.test(n.tagName) && n.querySelector(INTER + ',svg')) continue;          // décor qui ne capte rien : il peut passer sous les barres
    if (!vis(n)) continue;
    const a = clip(n);
    if (a.r - a.l < 2 || a.b - a.t < 2) continue;
    // fonds d'écran (dégradé, écran entier) non touchables : décor, il peut passer sous les barres
    if (!interactive && !/^(img|canvas)$/i.test(n.tagName) && (a.r - a.l) * (a.b - a.t) > .5 * W * H) continue;
    const inTop = a.t < TOP - 1, inBot = a.b > H - BOTTOM + 1;
    if (!inTop && !inBot) continue;
    const k = name(n) + (inTop ? ' (haut ' + Math.round(a.t) + ')' : '') + (inBot ? ' (bas ' + Math.round(H - a.b) + ' px du bord)' : '');
    if (!seen.has(k)) { seen.add(k); issues.push('dans la bande : ' + k); }
  }
  const tag = document.querySelector('.tk-build');
  if (tag && vis(tag)) { const t = tag.getBoundingClientRect(); if (t.top < TOP - 1 && t.bottom > 0) issues.push('date du build sous la barre d\'état (haut ' + Math.round(t.top) + ')'); }
  return issues;
};

// voile de TheaKit.show : couvre tout l'écran (barres comprises), trou centré sur la cible réelle
const SPOT = async pg => pg.evaluate(async () => {
  if (!window.TheaKit || !TheaKit.show) return [];
  const t = [...document.querySelectorAll('button,.card,.tk-btn')].find(n => { const r = n.getBoundingClientRect(); return r.width > 10 && r.height > 10 && n.offsetParent; });
  if (!t) return [];
  TheaKit.show({ on: [t], tap: t });
  await new Promise(r => setTimeout(r, 200));
  const out = [], s = document.querySelector('.tk-spot'), g = document.querySelector('.tk-ring2');
  if (!s) return ['voile absent'];
  const r = s.getBoundingClientRect();
  if (Math.round(r.left) > 0 || Math.round(r.top) > 0 || r.right < innerWidth - 1 || r.bottom < innerHeight - 1) out.push(`voile incomplet ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`);
  const a = t.getBoundingClientRect(), b = g.getBoundingClientRect();
  const dx = (a.left + a.right - b.left - b.right) / 2, dy = (a.top + a.bottom - b.top - b.bottom) / 2;
  if (Math.abs(dx) > 2 || Math.abs(dy) > 2) out.push(`trou décalé de ${Math.round(dx)},${Math.round(dy)} px`);
  TheaKit.hide();
  return out;
});

module.exports = { MEASURE, serve, WS, START };
if (require.main === module) (async () => {
  const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  let fail = 0;
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const FORCE = `:root{--sat:${TOP}px!important;--sab:${BOTTOM}px!important;--sal:0px!important;--sar:0px!important}`;
  for (const site of SITES) {
    const server = await serve(path.join(WS, site)), url = `http://localhost:${server.address().port}/`;
    for (const [w, h, vp] of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, serviceWorkers: 'block' });
      const pg = await ctx.newPage();
      await pg.addInitScript(css => {
        try { sessionStorage.setItem('tk-auto-/', '29991231-2359-ffffff'); } catch (e) {}
        const put = () => { const s = document.createElement('style'); s.textContent = css; document.documentElement.appendChild(s); };
        if (document.documentElement) put(); else document.addEventListener('DOMContentLoaded', put);
      }, FORCE);
      await pg.goto(url); await pg.waitForTimeout(1500);
      for (const step of ['accueil', 'partie']) {
        if (step === 'partie') {
          const sel = await pg.evaluate(S => S.find(s => { const n = document.querySelector(s); return n && n.offsetParent; }), START);
          if (!sel || site === 'jeux-thea') break;
          await pg.locator(sel).first().click({ timeout: 2000 }).catch(() => {});
          await pg.waitForTimeout(1800);
        }
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${site}-${vp}-${step}.png`) });
        const issues = [...await pg.evaluate(MEASURE, [TOP, BOTTOM]), ...(step === 'accueil' ? await SPOT(pg) : [])];
        if (issues.length) fail++;
        console.log(`${issues.length ? '❌' : '✅'} ${site} ${vp} ${step}${issues.length ? ' — ' + issues.slice(0, 8).join(' ; ') + (issues.length > 8 ? ` (+${issues.length - 8})` : '') : ''}`);
      }
      await ctx.close();
    }
    server.close();
  }
  await browser.close();
  console.log(`VERDICT: ${fail ? 'FAIL' : 'OK'}`);
  process.exit(fail ? 1 : 0);
})();
