// Mode hors ligne d'un jeu (thea-sw.js) : la page et les fichiers de sw.js s'ouvrent sans réseau ; ni le contrôle de mise à jour (?tk=),
// ni une réponse en erreur ne sont gardés ; mettre à jour l'accueil n'efface pas la copie hors ligne des jeux.
// node tools/kit-sw-check.js [DOSSIER_DU_JEU …]   (défaut : tous)   Dernière ligne : VERDICT: OK | FAIL
const { chromium } = require('playwright-core'), http = require('http'), fs = require('fs'), path = require('path');
const HUB = path.resolve(__dirname, '..'), WS = path.dirname(HUB);
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };
const args = process.argv.slice(2);
const dirs = args.length ? args.map(a => path.resolve(a)) : fs.readdirSync(WS).filter(d => /^jeu-thea-[a-z]+$/.test(d) && fs.existsSync(path.join(WS, d, 'sw.js'))).map(d => path.join(WS, d));
let hubBuild = null;
(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  let bad = 0;
  for (const dir of dirs) {
    const src = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8'), game = /VERSION = '([a-z]+)-/.exec(src)[1], fails = [];
    const ok = (c, m) => { if (!c) fails.push(m); };
    ok(src.includes("importScripts('./thea-sw.js')"), 'sw.js n\'utilise pas thea-sw.js');
    let down = false;
    const srv = http.createServer((q, r) => {
      if (down) return q.socket.destroy();
      const u = decodeURIComponent(q.url.split('?')[0]), inGame = u.startsWith(`/${game}/`);
      if (u.endsWith('/boom')) { r.writeHead(500); return r.end('non'); }
      let f = path.join(inGame ? dir : HUB, inGame ? u.slice(game.length + 1) : u); if (f.endsWith('/')) f += 'index.html';
      if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
      let body = fs.readFileSync(f);
      if (!inGame && hubBuild && f.endsWith('index.html')) body = String(body).replace(/(thea-build" content=")[^"]*/, '$1' + hubBuild);
      r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(body);
    });
    await new Promise(f => srv.listen(0, f));
    const base = `http://localhost:${srv.address().port}`, ctx = await browser.newContext(), page = await ctx.newPage();
    try {
      await page.goto(`${base}/${game}/`);
      await page.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; });
      await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 });
      const keys = () => page.evaluate(async () => { const out = []; for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) out.push(r.url); return out; });
      await page.evaluate(async () => { await fetch('./?tk=1'); await fetch('./?tk=2'); await fetch('./boom'); await fetch('./absent.js'); });
      await page.waitForTimeout(300);
      const k1 = await keys();
      ok(!k1.some(u => u.includes('tk=')), 'contrôle de mise à jour gardé en cache (grossit chaque minute)');
      ok(!k1.some(u => /boom|absent/.test(u)), 'réponse en erreur gardée en cache');
      // l'accueil se met à jour tout seul : la copie du jeu reste
      hubBuild = null; const hub = await ctx.newPage(); await hub.goto(`${base}/`);
      hubBuild = '20990101-0000-ffffff'; const nav = hub.waitForNavigation({ timeout: 8000 }).catch(() => null);
      await hub.evaluate(() => window.dispatchEvent(new Event('focus'))); await nav; await hub.waitForTimeout(300); await hub.close(); hubBuild = null;
      ok((await keys()).length >= k1.length, 'la mise à jour de l\'accueil efface la copie hors ligne du jeu');
      down = true; const errs = []; page.on('pageerror', e => errs.push(e.message));
      const res = await page.reload().catch(() => null);
      ok(res && res.ok(), 'la page ne s\'ouvre pas hors ligne');
      const miss = await page.evaluate(async () => { const out = []; for (const e of performance.getEntriesByType('resource')) if (e.name.startsWith(location.origin + location.pathname) && !e.name.includes('tk=') && !e.name.endsWith('/sw.js')) { const r = await fetch(e.name).catch(() => null); if (!r || !r.ok) out.push(e.name.split('/').slice(4).join('/')); } return out; });
      ok(!miss.length, 'absents hors ligne : ' + miss.slice(0, 6).join(', '));
      ok(!errs.length, 'erreur hors ligne : ' + errs[0]);
    } catch (e) { fails.push(e.message.split('\n')[0]); }
    await ctx.close(); srv.closeAllConnections(); srv.close();
    console.log(`${fails.length ? 'FAIL' : 'OK  '} ${game}${fails.map(f => '\n  - ' + f).join('')}`); bad += fails.length;
  }
  await browser.close();
  console.log('VERDICT:', bad ? 'FAIL' : 'OK'); process.exit(bad ? 1 : 0);
})();
