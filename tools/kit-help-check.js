// Test du kit : bouton d'aide 👆 (l'aide ne vient jamais seule). Rien ne s'affiche tout seul ; après
// `idle` s sans rien faire, seul le bouton bouge ; une tape dessus appelle onAsk et le calme ;
// une tape ailleurs calme et relance le compte ; stop() = plus rien. Usage : node tools/kit-help-check.js
const { chromium } = require('playwright-core');
const http = require('http'), fs = require('fs'), path = require('path');
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
const KIT = fs.readFileSync(path.resolve(__dirname, '..', 'thea-kit.js'));
const PAGE = `<!doctype html><html><head><meta name="viewport" content="width=device-width"></head>
<body style="margin:0"><header id="bar" style="display:flex;height:15vmin"></header>
<script src="thea-kit.js" data-fs="none" data-home="none"></script>
<script>window.asks = 0; window.aide = TheaKit.help({ into: document.getElementById('bar'), idle: 1, onAsk: () => window.asks++ });</script>
</body></html>`;
const srv = http.createServer((req, res) => {
  if (req.url.startsWith('/thea-kit.js')) { res.writeHead(200, {'content-type': 'text/javascript'}); return res.end(KIT); }
  res.writeHead(200, {'content-type': 'text/html'}); res.end(PAGE);
}).listen(0, async () => {
  const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch({ executablePath: CHROME, headless: true });
  const pg = await b.newPage({ viewport: { width: 1000, height: 700 } });
  pg.on('pageerror', e => { console.log('FAIL erreur page : ' + e.message); ok = false; });
  let ok = true; const t = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) ok = false; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const nudge = () => pg.evaluate(() => document.querySelector('.tk-help').classList.contains('tk-nudge'));
  await pg.goto(url); await wait(300);
  const box = await pg.evaluate(() => { const r = document.querySelector('#bar .tk-help').getBoundingClientRect(); return { w: r.width, h: r.height }; });
  t(box.w >= 0.12 * 700 - 1 && box.h >= 0.12 * 700 - 1, `bouton d'aide dans le conteneur, grande cible (${Math.round(box.w)} px ≥ 12 vmin)`);
  await wait(1400);
  t(!(await nudge()), 'pas armé (aucune consigne) : le bouton ne bouge pas');
  await pg.evaluate(() => aide.arm()); await wait(500);
  t(!(await nudge()), 'consigne armée : rien avant le délai');
  await wait(900);
  t(await nudge(), 'après le délai sans rien faire : le bouton bouge');
  t(await pg.evaluate(() => asks) === 0, "l'aide n'est pas venue seule (onAsk jamais appelé)");
  await pg.mouse.click(500, 600); await wait(50);
  t(!(await nudge()), 'une tape ailleurs le calme');
  await wait(1400);
  t(await nudge(), '… et relance le compte');
  await pg.click(".tk-help", { force: true }); await wait(50);
  t(await pg.evaluate(() => asks) === 1, 'tape sur le bouton : onAsk appelé');
  t(!(await nudge()), 'tape sur le bouton : il se calme');
  await wait(1400);
  t(!(await nudge()), "aide demandée : il ne rebouge pas tant que l'enfant n'a pas agi");
  await pg.evaluate(() => aide.arm()); await wait(1400);
  t(await nudge(), "l'enfant agit (arm) : le compte repart");
  await pg.evaluate(() => aide.stop()); await wait(50);
  t(!(await nudge()), 'stop() : il se calme');
  await wait(1400);
  t(!(await nudge()), 'stop() : plus de compte');
  await pg.evaluate(() => aide.nudge()); await wait(50);
  t(!(await nudge()), 'nudge() sans consigne armée : rien');
  await pg.evaluate(() => { aide.arm(); aide.nudge(); }); await wait(50);
  t(await nudge(), 'nudge() : le bouton bouge tout de suite');
  await b.close(); srv.close();
  console.log('VERDICT: ' + (ok ? 'OK' : 'FAIL')); process.exit(ok ? 0 : 1);
});
