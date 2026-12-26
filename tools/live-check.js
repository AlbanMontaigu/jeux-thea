// Contrôle EN LIGNE des jeux sous https://thea.montaigu.org/<jeu>/ (une seule appli, 14/12/2026).
// Pour chaque jeu : la page charge sans erreur console ni réponse ≥ 400, /<jeu> (sans « / ») mène à /<jeu>/,
// le service worker (s'il existe) a pour portée /<jeu>/, aucun manifeste propre au jeu.
// Accueil : manifeste unique (id/start_url/scope « / », standalone, icônes PNG 192 et 512), chaque lien de jeu répond 200.
// Passe par le tailnet (le Mac résout montaigu.org vers la Dedibox, pas de Cloudflare Access).
// Usage : node tools/live-check.js [--only cuisine,chat] [--base https://thea.montaigu.org]
const { chromium } = require(require('path').resolve(__dirname, '../../node_modules/playwright-core'));
const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const BASE = (opt('--base') || 'https://thea.montaigu.org').replace(/\/$/, '');
const ALL = ['cherche', 'cuisine', 'habille', 'veto', 'dessine', 'potager', 'chat', 'bulles', 'salon', 'nettoie', 'magie'];
const ONLY = opt('--only') ? opt('--only').split(',') : null;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails++; };

(async () => {
  const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true });

  if (!ONLY) {   // l'accueil
    const p = await ctx.newPage();
    const r = await p.goto(BASE + '/', { waitUntil: 'load' });
    ok(r.status() === 200, `accueil ${BASE}/ = ${r.status()}`);
    const href = await p.$eval('link[rel=manifest]', l => l.href).catch(() => null);
    const m = href ? await (await p.request.get(href)).json() : {};
    ok(m.id === '/' && m.start_url === '/' && m.scope === '/' && m.display === 'standalone', `manifeste : id ${m.id}, start_url ${m.start_url}, scope ${m.scope}, display ${m.display}`);
    for (const size of ['192x192', '512x512']) {
      const ic = (m.icons || []).find(i => i.sizes === size && i.type === 'image/png');
      const st = ic ? (await p.request.get(new URL(ic.src, href).href)).status() : 0;
      ok(st === 200, `icône PNG ${size} = ${st}`);
    }
    ok((m.icons || []).some(i => i.purpose === 'maskable'), 'icône maskable');
    const links = await p.$$eval('a[href]', as => [...new Set(as.map(a => a.href.split('#')[0]))]);
    const games = links.filter(h => h.startsWith(BASE + '/') && h !== BASE + '/');
    ok(games.length >= ALL.length, `liens de jeux sur l'accueil : ${games.length}`);
    for (const h of games) ok((await p.request.get(h)).status() === 200, `lien ${h.replace(BASE, '')} = 200`);
    ok(!links.some(h => /\/\/(?!thea\.)[a-z-]+\.montaigu\.org/.test(h)), 'aucun lien vers un ancien sous-domaine');
    await p.close();
  }

  for (const g of (ONLY || ALL)) {
    const p0 = await ctx.newPage();   // sans « / » final : le script en tête d'index.html redirige
    await p0.goto(`${BASE}/${g}`, { waitUntil: 'load' });
    await p0.waitForURL(`${BASE}/${g}/`, { timeout: 5000 }).catch(() => {});
    ok(new URL(p0.url()).pathname === `/${g}/`, `${g} : /${g} → ${new URL(p0.url()).pathname}`);
    await p0.close();
    const p = await ctx.newPage();
    const errs = [], bad = [];
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 120)); });
    p.on('pageerror', e => errs.push(String(e).slice(0, 120)));
    p.on('response', r => { if (r.status() >= 400 && !/[?&]tk=/.test(r.url())) bad.push(r.status() + ' ' + r.url().replace(BASE, '')); });
    await p.goto(`${BASE}/${g}/`, { waitUntil: 'load' });
    await p.waitForTimeout(2500);
    const info = await p.evaluate(async () => {
      const reg = navigator.serviceWorker ? await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 4000))]) : null;   // celle qui contrôle CETTE page
      return { sw: reg ? [new URL(reg.scope).pathname] : [], manifest: !!document.querySelector('link[rel=manifest]'), kit: !!window.TheaKit };
    });
    ok(errs.length === 0, `${g} : console sans erreur${errs.length ? ' — ' + errs.join(' | ') : ''}`);
    ok(bad.length === 0, `${g} : aucune ressource en erreur${bad.length ? ' — ' + bad.slice(0, 5).join(' | ') : ''}`);
    ok(!info.manifest, `${g} : pas de manifeste propre (une seule appli : l'accueil)`);
    ok(info.kit, `${g} : kit chargé`);
    const hasSw = (await p.request.get(`${BASE}/${g}/sw.js`)).status() === 200;
    ok(hasSw ? (info.sw.length === 1 && info.sw[0] === `/${g}/`) : info.sw.length === 0, `${g} : service worker ${hasSw ? 'enregistré, portée ' + JSON.stringify(info.sw) : 'absent (le jeu n\'en a pas)'}`);
    await p.close();
  }
  await b.close();
  console.log(fails ? `VERDICT: FAIL (${fails})` : 'VERDICT: OK');
  process.exit(fails ? 1 : 0);
})();
