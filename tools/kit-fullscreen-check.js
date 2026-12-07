// Test du kit : PAS de plein écran automatique (Alban, 07/12/2026 : retiré, il se déclenchait en tapant
// un bouton du jeu) ; seul le bouton ⛶ entre et sort. Usage : node tools/kit-fullscreen-check.js [DOSSIER]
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
  const tapEmpty = async () => { await pg.mouse.click(500, 690); await wait(300); };
  await pg.goto(url); await wait(500);
  t(!(await isFs()), 'pas de plein écran au chargement');
  t(await pg.$('.tk-fs') !== null, 'bouton plein écran présent');
  await tapEmpty();
  t(!(await isFs()), 'une tape dans la page ne passe PAS en plein écran');
  const other = await pg.$('button:not(.tk-btn)');
  if (other) { await other.click({ force: true }).catch(() => {}); await wait(300); t(!(await isFs()), 'une tape sur un autre bouton ne passe PAS en plein écran'); }
  if (pg.url() !== url) { await pg.goto(url); await wait(400); }
  await pg.click('.tk-fs'); await wait(300);
  t(await isFs(), 'le bouton ⛶ y passe');
  await pg.click('.tk-fs'); await wait(300);
  t(!(await isFs()), 'le bouton ⛶ en sort');
  await tapEmpty();
  t(!(await isFs()), 'et rien ne l\'y remet tout seul');
  await b.close(); srv.close();
  console.log('VERDICT: ' + (ok ? 'OK' : 'FAIL')); process.exit(ok ? 0 : 1);
});
