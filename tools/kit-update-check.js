// Test du kit : data-update="auto" recharge seul, une seule fois par build (pas de boucle) ; sans auto => bouton 🔄 ; 3 mises à jour d'affilée => un seul 🔄 ; étiquette « JJ/MM HH:MM ». Usage : node tools/kit-update-check.js [DOSSIER]
const { chromium } = require('playwright-core');
const http = require('http'), fs = require('fs'), path = require('path');
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
const ROOT = process.argv[2] || path.resolve(__dirname, '..');  // dossier servi (défaut : l'accueil)
let build = 'OLD-BUILD', auto = true, served = 0;
const srv = http.createServer((req, res) => {
  const p = req.url.split('?')[0];
  if (p === '/' || p === '/index.html') {
    served++;
    let h = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
      .replace(/(<meta name="thea-build" content=")[^"]*/, '$1' + build)
      .replace('data-home="none"', 'data-home="none" data-period="500"');
    if (!auto) h = h.replace(' data-update="auto"', '');
    res.writeHead(200, {'content-type': 'text/html', 'cache-control': 'no-cache'}); return res.end(h);
  }
  const f = path.join(ROOT, p);
  if (fs.existsSync(f)) { res.writeHead(200); return res.end(fs.readFileSync(f)); }
  res.writeHead(404); res.end();
}).listen(0, async () => {
  const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch({ executablePath: CHROME, headless: true }); const pg = await b.newPage();
  let ok = true; const t = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) ok = false; };
  const meta = () => pg.evaluate(() => document.querySelector('meta[name="thea-build"]').content);
  await pg.goto(url); t(await meta() === 'OLD-BUILD', 'page chargée en OLD');
  build = 'NEW-BUILD';
  await pg.waitForFunction(() => document.querySelector('meta[name="thea-build"]').content === 'NEW-BUILD', null, {timeout: 5000}).catch(() => {});
  t(await meta() === 'NEW-BUILD', 'rechargée seule sur NEW (sans tape)');
  t(await pg.$('.tk-upd') === null, 'pas de bouton 🔄 après recharge');
  // anti-boucle : le serveur annonce NEW2 mais renvoie encore l'ancienne page
  const before = served; build = 'NEW2';
  const realBuild = () => build;
  // simuler : la 1re requête du check voit NEW2, puis le rechargement renvoie encore NEW-BUILD
  let flip = true;
  srv.removeAllListeners('request');
  srv.on('request', (req, res) => {
    const p = req.url.split('?')[0];
    if (p === '/') {
      served++;
      const isCheck = req.url.includes('tk=');
      const bb = isCheck ? 'NEW2' : 'NEW-BUILD';
      let h = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
        .replace(/(<meta name="thea-build" content=")[^"]*/, '$1' + bb)
        .replace('data-home="none"', 'data-home="none" data-period="500"');
      res.writeHead(200, {'content-type': 'text/html'}); return res.end(h);
    }
    const f = path.join(ROOT, p);
    if (fs.existsSync(f)) { res.writeHead(200); return res.end(fs.readFileSync(f)); }
    res.writeHead(404); res.end();
  });
  await pg.waitForTimeout(4000);
  const loads = served - before;
  t(loads < 10, 'pas de boucle de rechargement (' + loads + ' requêtes en 4 s)');
  t(await pg.$('.tk-upd') !== null, 'secours : bouton 🔄 affiché');
  // sans auto : bouton, pas de rechargement
  const pg2 = await b.newPage();
  srv.removeAllListeners('request');
  auto = false; build = 'A';
  srv.on('request', (req, res) => {
    const p = req.url.split('?')[0];
    if (p === '/') {
      let h = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
        .replace(/(<meta name="thea-build" content=")[^"]*/, '$1' + build)
        .replace(' data-update="auto"', '').replace('data-home="none"', 'data-home="none" data-period="500"');
      res.writeHead(200, {'content-type': 'text/html'}); return res.end(h);
    }
    const f = path.join(ROOT, p);
    if (fs.existsSync(f)) { res.writeHead(200); return res.end(fs.readFileSync(f)); }
    res.writeHead(404); res.end();
  });
  await pg2.goto(url); build = 'B';
  await pg2.waitForSelector('.tk-upd', {timeout: 5000}).catch(() => {});
  t(await pg2.$('.tk-upd') !== null, 'sans auto : bouton 🔄');
  t(await pg2.evaluate(() => document.querySelector('meta[name="thea-build"]').content) === 'A', 'sans auto : pas de rechargement');
  // 3 mises à jour d'affilée, vérifications simultanées (focus + online + visibilitychange) : un seul 🔄,
  // qui charge la toute dernière version ; étiquette = « JJ/MM HH:MM » sans l'empreinte
  build = '20261213-2135-aaaaaa';
  const pg3 = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await pg3.goto(url);
  t(await pg3.evaluate(() => document.querySelector('.tk-build').textContent) === '13/12 21:35', 'étiquette « 13/12 21:35 » (sans empreinte)');
  for (const nb of ['20261213-2140-bbbbbb', '20261213-2145-cccccc', '20261213-2150-dddddd']) {
    build = nb;
    await pg3.evaluate(() => { for (let i = 0; i < 3; i++) { dispatchEvent(new Event('focus')); dispatchEvent(new Event('online')); document.dispatchEvent(new Event('visibilitychange')); } });
    await pg3.waitForTimeout(700);
  }
  const n = await pg3.$$eval('.tk-upd', x => x.length);
  t(n === 1, '3 mises à jour d\'affilée : un seul 🔄 (' + n + ')');
  if (process.env.SHOT) await pg3.screenshot({ path: process.env.SHOT });
  await pg3.click('.tk-upd');
  await pg3.waitForFunction(() => document.querySelector('meta[name="thea-build"]').content.endsWith('dddddd'), null, {timeout: 5000}).catch(() => {});
  t(await pg3.evaluate(() => document.querySelector('meta[name="thea-build"]').content) === '20261213-2150-dddddd', '🔄 charge la toute dernière version');
  await b.close(); srv.close();
  console.log('VERDICT: ' + (ok ? 'OK' : 'FAIL'));
});
