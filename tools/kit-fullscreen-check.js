// Test du kit : plein écran par défaut (1re tape n'importe où), retour auto après une sortie,
// pas de retour auto après une sortie par le bouton. Usage : node tools/kit-fullscreen-check.js [DOSSIER]
const { chromium } = require('playwright-core');
const http = require('http'), fs = require('fs'), path = require('path');
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
const ROOT = process.argv[2] || path.resolve(__dirname, '..');
const srv = http.createServer((req, res) => {
  const f = path.join(ROOT, req.url.split('?')[0].replace(/\/$/, '/index.html'));
  if (fs.existsSync(f)) { res.writeHead(200, f.endsWith('.html') ? {'content-type': 'text/html'} : {}); return res.end(fs.readFileSync(f)); }
  res.writeHead(404); res.end();
}).listen(0, async () => {
  const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch({ executablePath: CHROME, headless: true });
  const pg = await b.newPage({ viewport: { width: 1000, height: 700 } });
  pg.on('pageerror', e => console.log('ERREUR page : ' + e.message));
  let ok = true; const t = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) ok = false; };
  const isFs = () => pg.evaluate(() => !!document.fullscreenElement);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // un coin vide de la page (loin des boutons du kit et du centre)
  const tapEmpty = async () => { await pg.mouse.click(500, 690); await wait(300); };
  await pg.goto(url); await wait(500);
  t(!(await isFs()), 'pas de plein écran avant la 1re tape');
  t(await pg.$('.tk-fs') !== null, 'bouton plein écran présent');
  await tapEmpty();
  t(await isFs(), 'plein écran à la 1re tape n\'importe où');
  await pg.evaluate(() => document.exitFullscreen()); await wait(300);
  t(!(await isFs()), 'sortie (geste retour simulé)');
  await tapEmpty();
  t(await isFs(), 'la tape suivante y remet');
  await pg.click('.tk-fs'); await wait(300);
  t(!(await isFs()), 'le bouton en sort');
  await tapEmpty();
  t(!(await isFs()), 'après sortie par le bouton : plus de retour automatique');
  await pg.click('.tk-fs'); await wait(300);
  t(await isFs(), 'le bouton y remet');
  await b.close(); srv.close();
  console.log('VERDICT: ' + (ok ? 'OK' : 'FAIL')); process.exit(ok ? 0 : 1);
});
