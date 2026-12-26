// Bug du 14/12/2026 : en appli installée (Android), Chrome démarre avec des zones sûres provisoires (0) puis les
// corrige SANS émettre `resize` ; les mises en page calculées en JS restaient figées sous les barres.
// node jeux-thea/tools/relayout-check.js [--only bulles,chat] [--shots DIR] [--wide]
// Scénario : page chargée avec insets à 0 (sonde du kit et --sat/--sab), une partie lancée, puis les insets
// passent à 40 px en haut / 48 px en bas en changeant SEULEMENT la feuille de style (aucun resize côté test).
// Attendu : la sonde ResizeObserver du kit émet un recalcul (TheaKit.layouts() augmente), plus rien
// d'interactif ni d'image principale dans les bandes, et l'écran affiché n'a pas changé (partie conservée).
// Format : téléphone portrait ; --wide ajoute la tablette paysage. Dernière ligne : VERDICT: OK|FAIL.
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright-core');
const { MEASURE, serve, WS, START } = require('./safe-area-check.js');
const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const SHOTS = opt('--shots'), ONLY = (opt('--only') || '').split(',').filter(Boolean);
const TOP = 40, BOTTOM = 48;
const SITES = ['jeux-thea', ...fs.readdirSync(WS).filter(d => /^jeu-thea-[a-z]+$/.test(d)).sort()]
  .filter(d => !ONLY.length || ONLY.some(o => d.endsWith(o)));
const VIEWPORTS = [[390, 844, 'telephone-portrait'], ...(args.includes('--wide') ? [[1280, 800, 'tablette-paysage']] : [])];
const ZERO = ':root{--sat:0px!important;--sab:0px!important;--sal:0px!important;--sar:0px!important}.tk-probe{padding:0!important}';
const REAL = `:root{--sat:${TOP}px!important;--sab:${BOTTOM}px!important;--sal:0px!important;--sar:0px!important}.tk-probe{padding:${TOP}px 0 ${BOTTOM}px!important}`;
// ce qui est affiché (écrans/sections visibles + hash) : ne doit pas changer au recalcul
const SCREEN = () => location.hash + ' ' + [...document.querySelectorAll('body > *, main > *, section, [id]')]
  .filter(n => n.id && n.offsetParent && !/^tk-/.test(n.className)).map(n => n.id).slice(0, 30).join(',');

(async () => {
  const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  let fail = 0;
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const site of SITES) {
    const server = await serve(path.join(WS, site)), url = `http://localhost:${server.address().port}/`;
    for (const [w, h, vp] of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, serviceWorkers: 'block' });
      const pg = await ctx.newPage(), errs = [];
      pg.on('pageerror', e => errs.push(e.message));
      await pg.addInitScript(css => {
        try { sessionStorage.setItem('tk-auto-/', '29991231-2359-ffffff'); } catch (e) {}
        const put = () => { const s = document.createElement('style'); s.id = 'tk-test-sa'; s.textContent = css; document.documentElement.appendChild(s); };
        if (document.documentElement) put(); else document.addEventListener('DOMContentLoaded', put);
      }, ZERO);
      await pg.goto(url); await pg.waitForTimeout(1200);
      if (site !== 'jeux-thea') {
        const sel = await pg.evaluate(S => S.find(s => { const n = document.querySelector(s); return n && n.offsetParent; }), START);
        if (sel) { await pg.locator(sel).first().click({ timeout: 2000 }).catch(() => {}); await pg.waitForTimeout(3500); }
      }
      const before = await pg.evaluate(() => ({ n: TheaKit.layouts(), r: 0 }));
      const scr0 = await pg.evaluate(SCREEN);
      await pg.evaluate(() => { window.__rs = 0; addEventListener('resize', () => window.__rs++); });
      await pg.evaluate(css => { document.getElementById('tk-test-sa').textContent = css; }, REAL);   // insets seulement, pas de resize
      await pg.waitForTimeout(900);
      const after = await pg.evaluate(() => ({ n: TheaKit.layouts(), r: window.__rs }));
      const scr1 = await pg.evaluate(SCREEN);
      const issues = [...await pg.evaluate(MEASURE, [TOP, BOTTOM])];
      if (after.n !== before.n + 1 || after.r !== 1) issues.unshift(`recalculs émis ${after.n - before.n}, resize reçus ${after.r} (attendu 1 et 1)`);
      if (scr0 !== scr1) issues.push(`écran changé au recalcul : « ${scr0} » → « ${scr1} »`);
      errs.forEach(e => issues.push('erreur JS : ' + e));
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${site}-${vp}-relayout.png`) });
      if (issues.length) fail++;
      console.log(`${issues.length ? '❌' : '✅'} ${site} ${vp}${issues.length ? ' — ' + issues.slice(0, 6).join(' ; ') + (issues.length > 6 ? ` (+${issues.length - 6})` : '') : ''}`);
      await ctx.close();
    }
    server.close();
  }
  await browser.close();
  console.log(`VERDICT: ${fail ? 'FAIL' : 'OK'}`);
  process.exit(fail ? 1 : 0);
})();
