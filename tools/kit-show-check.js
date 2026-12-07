// Test du kit : TheaKit.show (aide « montre-moi » bien visible, Alban 07/12/2026).
// Projecteur (voile troué sur la cible) + main qui tape ou glisse ; rien ne capte les tapes ; disparaît à la
// première tape de l'enfant (hors 👆), à arm()/stop(). Usage : node tools/kit-show-check.js
const { chromium } = require('playwright-core');
const http = require('http'), fs = require('fs'), path = require('path');
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
const KIT = fs.readFileSync(path.resolve(__dirname, '..', 'thea-kit.js'));
const PAGE = `<!doctype html><html><head><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;background:#9c6"><header id="bar" style="display:flex;height:15vmin"></header>
<button id="a" style="position:absolute;left:200px;top:300px;width:60px;height:60px">A</button>
<div id="b" style="position:absolute;left:700px;top:400px;width:80px;height:80px;background:#c63"></div>
<script src="thea-kit.js" data-fs="none" data-home="none"></script>
<script>window.hits = 0; document.getElementById('a').onclick = () => hits++;
window.aide = TheaKit.help({ into: document.getElementById('bar'), idle: 30, onAsk: () => TheaKit.show({ on: [a], tap: a }) });</script>
</body></html>`;
const srv = http.createServer((req, res) => {
  if (req.url.startsWith('/thea-kit.js')) { res.writeHead(200, {'content-type': 'text/javascript'}); return res.end(KIT); }
  res.writeHead(200, {'content-type': 'text/html'}); res.end(PAGE);
}).listen(0, async () => {
  const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch({ executablePath: CHROME, headless: true });
  const pg = await b.newPage({ viewport: { width: 1000, height: 700 } });
  let ok = true; const t = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) ok = false; };
  pg.on('pageerror', e => t(false, 'erreur page : ' + e.message));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const on = () => pg.evaluate(() => !!document.querySelector('.tk-spot') && !!document.querySelector('.tk-hand') && TheaKit.showing());
  await pg.goto(url); await wait(300);
  await pg.evaluate(() => aide.arm());
  t(!(await on()), 'rien ne s\'affiche tout seul');
  await pg.click('.tk-help', { force: true }); await wait(400);
  t(await on(), 'tape sur 👆 : voile + main');
  const hole = await pg.evaluate(() => { const r = document.querySelector('.tk-spot .tk-ring').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; });
  t(Math.abs(hole.x - 230) < 2 && Math.abs(hole.y - 330) < 2 && hole.w >= 84 - 1, `trou centré sur la cible, assez grand (${Math.round(hole.w)} px)`);
  let near = false;
  for (let i = 0; i < 20 && !near; i++) {
    near = await pg.evaluate(() => { const h = document.querySelector('.tk-hand').getBoundingClientRect();
      const tip = { x: h.x + h.width * .45, y: h.y + h.height * .06 }; return Math.hypot(tip.x - 230, tip.y - 330) < 15; });
    await wait(70);
  }
  t(near, 'le bout du doigt de la main touche la cible');
  t(await pg.evaluate(() => getComputedStyle(document.querySelector('.tk-spot')).pointerEvents === 'none' && getComputedStyle(document.querySelector('.tk-hand')).pointerEvents === 'none'), 'voile et main ne captent aucune tape');
  await pg.mouse.click(230, 330); await wait(100);
  t(await pg.evaluate(() => hits) === 1, 'la tape traverse jusqu\'au jeu');
  t(!(await on()), 'première tape de l\'enfant : tout disparaît');
  // glisser + cible qui bouge + arm() range
  await pg.evaluate(() => TheaKit.show({ on: [a, b], from: a, to: () => b })); await wait(200);
  t(await pg.evaluate(() => document.querySelectorAll('.tk-spot .tk-ring').length) === 2, 'glisser : deux trous (outil + destination)');
  await pg.evaluate(() => { b.style.left = '500px'; }); await wait(100);
  const hx = await pg.evaluate(() => { const r = document.querySelectorAll('.tk-spot .tk-ring')[1].getBoundingClientRect(); return r.x + r.width / 2; });
  t(Math.abs(hx - 540) < 2, 'le trou suit une cible qui bouge');
  await pg.evaluate(() => aide.arm()); await wait(50);
  t(!(await on()), 'aide.arm() (nouvelle consigne) : tout disparaît');
  await pg.evaluate(() => TheaKit.show({ on: [a], tap: a })); await pg.evaluate(() => aide.stop()); await wait(50);
  t(!(await on()), 'aide.stop() : tout disparaît');
  await pg.evaluate(() => TheaKit.show({ on: [a], tap: a })); await wait(1500);
  await pg.screenshot({ path: '/tmp/kit-show.png' });
  await b.close(); srv.close();
  console.log('VERDICT: ' + (ok ? 'OK' : 'FAIL')); process.exit(ok ? 0 : 1);
});
