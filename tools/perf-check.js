// Mesure la fluidité d'un jeu de Théa sur un profil de tablette (Redmi Pad 2 par défaut). FRAMEWORK § 17.
//
//   node ../jeux-thea/tools/perf-check.js [DOSSIER_JEU] [options] 2>&1 | tail -30      (depuis un jeu : DOSSIER_JEU = .)
//     --orient paysage|portrait|both   (défaut both : 1280×800 et 800×1280, DPR 2, tactile)
//     --cpu 6                          ralentissement du processeur (CDP Emulation.setCPUThrottlingRate)
//     --phases repos,jeu               ne mesurer que ces phases du scénario
//     --scenario f.js                  scénario (défaut : DOSSIER_JEU/tools/perf-scenario.js, sinon « repos 5 s » sur la page)
//     --json f.json                    écrit les mesures (pour comparer plus tard)
//     --compare avant.json             affiche avant → après pour chaque phase
//     --shots DOSSIER                  captures déterministes en fin de chaque phase (Math.random à graine, horloge figée,
//                                      animations CSS à t = 0) ; pas de mesure dans cette passe
//     --diff DOSSIER_A DOSSIER_B       compare deux séries de captures (même nom) : % de pixels qui changent ; écrit *-diff.png
//     --trace DOSSIER                  garde les traces Chrome brutes (ouvrables dans DevTools > Performance)
//   Dernière ligne : VERDICT: OK | WARN | FAIL (seuils SEUILS ci-dessous).
//
// Scénario (fichier du jeu, CommonJS) :
//   module.exports = { hash: '#n=2', setup: async (page, h) => {…},          // setup : avant les mesures (non mesuré)
//     phases: [ { name: 'repos', ms: 5000, rest: true },                    // rest : aucun geste, la peinture doit être ≈ 0
//               { name: 'jeu', run: async (page, h) => { await h.tapEl('.cat'); await h.wait(700); … } } ] };
//   h = { wait(ms), tap(x, y), tapEl(sel | () => el), drag(x1, y1, x2, y2), eval(fn, arg), page, shot (true en passe captures) }
//   tapEl accepte un sélecteur ou une fonction évaluée DANS la page qui rend l'élément (ou {x, y}).
//
// Ce qui est mesuré (par phase) :
//   img/s médianes et p5 (intervalle entre deux requestAnimationFrame), % d'images > 16,7 ms et > 33 ms, longues tâches (> 50 ms) ;
//   par la trace Chrome de tous les processus : peinture Blink (ms/s), tuiles rastérisées par seconde (= surface repeinte : c'est
//   ce que le GPU de la tablette refait), rastérisation, Layerize (ms/s), travail GPU + Viz (ms/s), calques mis à jour pendant la
//   phase, passes hors écran par image (masque, filtre, opacité de groupe) ; images chargées et images bien plus grandes qu'affichées.
//   --why : en plus, les éléments qui se peignent le plus (ms/s) et les raisons des passes hors écran.
// Limites : le GPU (Mali-G57 MC2) ne se bride pas en headless, et le ralentissement CPU ne touche que le fil principal. Sur les jeux
//   de Théa les img/s restent souvent à 60 même quand la tablette saccade : regarder d'abord tuiles/s et GPU/Viz (indicateurs
//   relatifs : comparer avant/après, toujours avec le même profil). Un `filter`/`drop-shadow` sur un calque qui bouge se voit dans
//   GPU/Viz ; une peinture répétée dans tuiles/s. La tablette affiche à 90 Hz : budget réel 11 ms par image.
// Essais rapides sans toucher au code : --css '…' (style ajouté après chargement), --eval '…' (exécuté avant chaque phase mesurée).
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright-core');

// Seuils (par phase, CPU ×6). Écrans/s = surface repeinte par seconde / surface de l'écran.
const SEUILS = {
  fpsOk: 55, fpsFail: 45,           // img/s médianes
  slowOk: 5, slowFail: 15,          // % d'images > 33 ms
  restTilesOk: 30, restTilesFail: 300,   // tuiles rastérisées par seconde au repos (≈ surface repeinte ; idéal 0)
  playTilesOk: 300, playTilesFail: 1500, // tuiles rastérisées par seconde en jeu
  gpuOk: 250, gpuFail: 500,         // ms/s de travail GPU + Viz (logiciel en headless : indicateur relatif)
  longOk: 150,                      // ms/s de longues tâches (> 50 ms) sur le fil principal (CPU ×6)
};
const PROFILS = { 'redmi-pad-2': { paysage: [1280, 800], portrait: [800, 1280], dpr: 2, cpu: 6 } };

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const has = n => argv.includes(n);
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
const wait = ms => new Promise(r => setTimeout(r, ms));

if (has('--diff')) { const i = argv.indexOf('--diff'); diff(argv[i + 1], argv[i + 2]); }
else main();

/* ---------- serveur statique ---------- */
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/json',
  '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
function serve(root) {
  return new Promise(ok => {
    const srv = http.createServer((req, res) => {
      const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
      if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
    }).listen(0, '127.0.0.1', () => ok(srv));
  });
}

/* ---------- dans la page : compteur d'images (rAF) et longues tâches ---------- */
const PROBE = () => {
  window.__pf = { on: false, t: [], lt: [] };
  (function loop() { requestAnimationFrame(ts => { if (__pf.on) __pf.t.push(ts); loop(); }); })();
  try { new PerformanceObserver(l => { if (__pf.on) l.getEntries().forEach(e => __pf.lt.push(e.duration)); }).observe({ type: 'longtask' }); } catch (e) {}
};
const SEED = seed => {   // Math.random à graine (captures comparables)
  let a = seed >>> 0;
  Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
};

function helpers(page, shot) {
  const at = async t => {
    if (typeof t === 'object' && t && 'x' in t) return t;
    const r = await page.evaluate(t => { const el = t.sel ? document.querySelector(t.sel) : (0, eval)('(' + t.fn + ')')();
      if (!el) return null; if ('x' in el && !el.getBoundingClientRect) return el; const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; },
      typeof t === 'function' ? { fn: t.toString() } : { sel: t });
    return r;
  };
  const h = {
    page, shot,
    wait: ms => (shot ? page.clock.runFor(ms) : wait(ms)),
    tap: async (x, y) => { await page.touchscreen.tap(x, y); },
    tapEl: async t => { const p = await at(t); if (p) await page.touchscreen.tap(p.x, p.y); return !!p; },
    drag: async (x1, y1, x2, y2, steps = 12) => {
      await page.mouse.move(x1, y1); await page.mouse.down();
      for (let i = 1; i <= steps; i++) { await page.mouse.move(x1 + (x2 - x1) * i / steps, y1 + (y2 - y1) * i / steps); await h.wait(16); }
      await page.mouse.up();
    },
    eval: (fn, a) => page.evaluate(fn, a),
  };
  return h;
}

/* ---------- lecture de la trace ---------- */
// Paint = enregistrement Blink (fil principal) ; RasterTask = une tuile rastérisée (ce que le GPU de la tablette repeint) ;
// UpdateLayer = un calque composité ; RenderSurfaceReasonCount = passes hors écran (masque, filtre, opacité de groupe) par image.
function analyse(trace, secs) {
  const ev = JSON.parse(trace).traceEvents || [];
  const tname = {};
  for (const e of ev) if (e.ph === 'M' && e.name === 'thread_name') tname[e.pid + ':' + e.tid] = e.args.name;
  const r = { paintMs: 0, paints: 0, layerizeMs: 0, prePaintMs: 0, styleMs: 0, layoutMs: 0, rasterMs: 0, tiles: 0, gpuMs: 0, mainMs: 0 };
  const layers = new Set(), rasterLayers = {}, surf = {}, painted = {};
  for (const e of ev) {
    if (e.name === 'UpdateLayer' && e.args) layers.add(e.args.layerId);
    if (e.name === 'RenderSurfaceReasonCount' && e.args) { const f = surf[e.ts] || (surf[e.ts] = {}); Object.assign(f, e.args); }
    if (e.ph !== 'X') continue;
    const th = tname[e.pid + ':' + e.tid] || '', d = (e.dur || 0) / 1000;
    switch (e.name) {
      case 'Paint': r.paintMs += d; r.paints++; { const n = (e.args && e.args.data && e.args.data.nodeName) || '?'; painted[n] = (painted[n] || 0) + d; } break;
      case 'Layerize': r.layerizeMs += d; break;
      case 'PrePaint': r.prePaintMs += d; break;
      case 'UpdateLayoutTree': r.styleMs += d; break;
      case 'Layout': r.layoutMs += d; break;
      case 'RasterTask': r.rasterMs += d; r.tiles++; { const id = e.args && e.args.tileData && e.args.tileData.layerId; rasterLayers[id] = (rasterLayers[id] || 0) + 1; } break;
      case 'ThreadControllerImpl::RunTask': case 'ThreadPool_RunTask':
        if (th === 'CrRendererMain') r.mainMs += d;
        else if (th === 'CrGpuMain' || th === 'VizCompositorThread') r.gpuMs += d;
        break;
    }
  }
  const per = v => +(v / secs).toFixed(1);
  const sv = Object.values(surf).map(f => f.total || Object.values(f).reduce((a, b) => a + b, 0));
  const reasons = {}; for (const f of Object.values(surf)) for (const [k, v] of Object.entries(f)) if (k !== 'total') reasons[k] = Math.max(reasons[k] || 0, v);
  return { paintMsS: per(r.paintMs), paintsS: per(r.paints), tilesS: per(r.tiles), rasterMsS: per(r.rasterMs),
    layerizeMsS: per(r.layerizeMs), prePaintMsS: per(r.prePaintMs), styleMsS: per(r.styleMs), layoutMsS: per(r.layoutMs),
    gpuMsS: per(r.gpuMs), mainMsS: per(r.mainMs), layers: layers.size, surfaces: sv.length ? Math.max(...sv) : 0, surfaceReasons: reasons,
    rasterLayers: Object.keys(rasterLayers).length,
    topPaint: Object.entries(painted).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n, ms]) => `${n} ${(ms / secs).toFixed(1)}`) };
}
function frames(t, lt, secs) {
  const dt = []; for (let i = 1; i < t.length; i++) dt.push(t[i] - t[i - 1]);
  if (!dt.length) return { fps: 0, fpsP5: 0, over16: 100, over33: 100, longMsS: 0, n: 0 };
  const s = [...dt].sort((a, b) => a - b), q = p => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  return { n: dt.length, fps: +(1000 / q(.5)).toFixed(1), fpsP5: +(1000 / q(.95)).toFixed(1),
    over16: +(100 * dt.filter(d => d > 16.7 + 1.5).length / dt.length).toFixed(1),   // 1,5 ms de marge : gigue du vsync
    over33: +(100 * dt.filter(d => d > 33.4).length / dt.length).toFixed(1),
    longMsS: +(lt.reduce((a, b) => a + b, 0) / secs).toFixed(1), longN: lt.length };
}
function verdict(m, rest) {
  const w = [], f = [];
  const chk = (v, ok, bad, msg, hi) => { if (hi ? v > bad : v < bad) f.push(msg); else if (hi ? v > ok : v < ok) w.push(msg); };
  chk(m.fps, SEUILS.fpsOk, SEUILS.fpsFail, `img/s médianes ${m.fps}`);
  chk(m.over33, SEUILS.slowOk, SEUILS.slowFail, `${m.over33} % d'images > 33 ms`, true);
  chk(m.tilesS, rest ? SEUILS.restTilesOk : SEUILS.playTilesOk, rest ? SEUILS.restTilesFail : SEUILS.playTilesFail, `${m.tilesS} tuiles rastérisées/s`, true);
  chk(m.gpuMsS, SEUILS.gpuOk, SEUILS.gpuFail, `GPU/Viz ${m.gpuMsS} ms/s`, true);
  if (m.longMsS > SEUILS.longOk) w.push(`longues tâches ${m.longMsS} ms/s`);
  return { level: f.length ? 'FAIL' : w.length ? 'WARN' : 'OK', why: [...f, ...w] };
}

/* ---------- une orientation ---------- */
async function runOne(browser, url, sc, [W, H], P, o) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: P.dpr, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); const errors = [], imgs = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', async r => { if (/\.(webp|png|jpe?g|svg)(\?|$)/.test(r.url())) { try { imgs.push({ url: r.url(), bytes: (await r.body()).length }); } catch (e) {} } });
  await page.addInitScript(SEED, 12345);   // même tirage à chaque mesure (comparable avant/après)
  if (o.shots) { await page.clock.install({ time: new Date('2026-12-11T10:00:00') }); }
  await page.addInitScript(PROBE);
  const cdp = await ctx.newCDPSession(page);
  await page.goto(url + (sc.hash || ''));
  const h = helpers(page, !!o.shots);
  await h.wait(800);
  if (sc.setup) await sc.setup(page, h);
  if (o.css) await page.addStyleTag({ content: o.css });            // essai : « et sans ce style ? »
  if (!o.shots) await cdp.send('Emulation.setCPUThrottlingRate', { rate: o.cpu });
  const out = { size: `${W}x${H}`, phases: {} };
  for (const ph of sc.phases) {
    if (o.only && !o.only.includes(ph.name)) { if (ph.run) await ph.run(page, h); continue; }
    if (o.shots) {
      if (ph.run) await ph.run(page, h); if (ph.ms) await h.wait(ph.ms);
      // boucles infinies à t = 0 (CSS, Web Animations, GSAP repeat: -1) : deux versions se comparent au même instant
      await page.evaluate(() => { document.getAnimations().forEach(a => { try { if (a.effect.getTiming().iterations === Infinity) { a.pause(); a.currentTime = 0; } else a.finish(); } catch (e) {} });
        if (window.gsap) gsap.globalTimeline.getChildren(true, true, false).forEach(t => { if (t.repeat() === -1) t.progress(0).pause(); }); });
      const f = path.join(o.shots, `${W}x${H}-${ph.name}.png`); fs.mkdirSync(o.shots, { recursive: true });
      await page.screenshot({ path: f }); console.log('capture ' + f); continue;
    }
    if (o.eval) await page.evaluate(o.eval);                          // essai : exécuté juste avant chaque phase mesurée
    await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'toplevel', 'cc'] });
    await page.evaluate(() => { __pf.t = []; __pf.lt = []; __pf.on = true; });
    const t0 = Date.now();
    if (ph.run) await ph.run(page, h);
    if (ph.ms) { const left = ph.ms - (Date.now() - t0); if (left > 0 || !ph.run) await wait(Math.max(left, ph.run ? 0 : ph.ms)); }
    const pf = await page.evaluate(() => { __pf.on = false; return { t: __pf.t, lt: __pf.lt }; });
    const secs = (Date.now() - t0) / 1000;
    const buf = await browser.stopTracing();
    if (o.trace) { fs.mkdirSync(o.trace, { recursive: true }); fs.writeFileSync(path.join(o.trace, `${W}x${H}-${ph.name}.json`), buf); }
    const m = { secs: +secs.toFixed(1), ...frames(pf.t, pf.lt, secs), ...analyse(buf.toString(), secs) };
    m.verdict = verdict(m, ph.rest);
    out.phases[ph.name] = m;
  }
  if (!o.shots) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  // images bien plus grandes que leur affichage (×1,5 au-delà de la taille affichée × DPR)
  out.bigImgs = await page.evaluate(dpr => [...document.images].filter(i => i.naturalWidth && i.getBoundingClientRect().width > 0)
    .map(i => ({ src: i.currentSrc.split('/').slice(-2).join('/'), nat: i.naturalWidth, need: Math.round(i.getBoundingClientRect().width * dpr) }))
    .filter(i => i.nat > 1.5 * i.need && i.nat > 256), P.dpr).catch(() => []);
  out.imgBytes = imgs.reduce((a, i) => a + i.bytes, 0); out.imgCount = imgs.length;
  out.errors = errors;
  await ctx.close();
  return out;
}

async function main() {
  const dir = path.resolve(argv[0] && !argv[0].startsWith('--') ? argv[0] : '.');
  if (!fs.existsSync(path.join(dir, 'index.html'))) { console.log('pas de index.html dans ' + dir + '\nVERDICT: FAIL'); process.exit(1); }
  const P = PROFILS[opt('--profil', 'redmi-pad-2')];
  const scFile = opt('--scenario', path.join(dir, 'tools', 'perf-scenario.js'));
  const sc = fs.existsSync(scFile) ? require(path.resolve(scFile)) : { phases: [{ name: 'repos', ms: 5000, rest: true }] };
  const orient = opt('--orient', 'both'), sizes = orient === 'both' ? [P.paysage, P.portrait] : [P[orient]];
  const o = { cpu: +opt('--cpu', P.cpu), only: opt('--phases') && opt('--phases').split(','), shots: opt('--shots'), trace: opt('--trace'), css: opt('--css'), eval: opt('--eval') };
  const srv = await serve(dir), url = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const res = { game: path.basename(dir), cpu: o.cpu, date: new Date().toISOString(), runs: [] };
  for (const s of sizes) res.runs.push(await runOne(browser, url, sc, s, P, o));
  await browser.close(); srv.close();
  if (o.shots) { const e = res.runs.flatMap(r => r.errors); e.forEach(x => console.log('ERREUR JS ' + x)); console.log(e.length ? 'VERDICT: FAIL' : 'VERDICT: OK'); return; }
  if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(res, null, 1));
  report(res, opt('--compare') && JSON.parse(fs.readFileSync(opt('--compare'), 'utf8')));
}

function report(res, before) {
  console.log(`${res.game} — profil Redmi Pad 2 (DPR 2, tactile), CPU ×${res.cpu}`);
  const cols = ['fps', 'fpsP5', 'over16', 'over33', 'longMsS', 'paintMsS', 'tilesS', 'rasterMsS', 'layerizeMsS', 'gpuMsS', 'layers', 'surfaces'];
  const head = ['img/s', 'p5', '%>16', '%>33', 'long', 'peint', 'tuiles', 'raster', 'layer', 'gpu', 'calq', 'surf'];
  const row = (l, m) => l.padEnd(20) + cols.map(c => ' ' + String(m[c]).padStart(7)).join('');
  console.log(row('phase', Object.fromEntries(cols.map((c, i) => [c, head[i]]))));
  let worst = 'OK';
  for (const r of res.runs) {
    const b = before && before.runs.find(x => x.size === r.size);
    for (const [name, m] of Object.entries(r.phases)) {
      console.log(row(`${r.size} ${name}`, m) + '  ' + m.verdict.level + (m.verdict.why.length ? ' (' + m.verdict.why.join(', ') + ')' : ''));
      const p = b && b.phases[name];
      if (has('--why')) console.log(`   peint le plus (ms/s) : ${m.topPaint.join(' | ')} ; ${m.rasterLayers} calques rastérisés ; passes hors écran : ${JSON.stringify(m.surfaceReasons)}`);
      if (p) console.log(row('   avant', p) + '  ' + p.verdict.level);
      if (m.verdict.level === 'FAIL' || (m.verdict.level === 'WARN' && worst === 'OK')) worst = m.verdict.level;
    }
    for (const i of r.bigImgs.slice(0, 5)) console.log(`   image trop grande : ${i.src} ${i.nat} px pour ${i.need} px affichés`);
    console.log(`   images chargées : ${r.imgCount}, ${(r.imgBytes / 1048576).toFixed(1)} Mo`);
    if (r.errors.length) { worst = 'FAIL'; r.errors.slice(0, 3).forEach(e => console.log('   ERREUR JS ' + e)); }
  }
  console.log('colonnes : img/s médianes et p5 ; % d\'images > 16,7 ms et > 33 ms ; longues tâches (ms/s) ; peinture Blink (ms/s) ; tuiles rastérisées/s (surface repeinte) ;');
  console.log('  rastérisation (ms/s) ; Layerize (ms/s) ; GPU+Viz (ms/s) ; calques composités ; passes hors écran par image (masques, filtres)');
  console.log('VERDICT: ' + worst);
}

/* ---------- comparaison de captures (dans Chrome : pas de dépendance PNG) ---------- */
async function diff(A, B) {
  const files = fs.readdirSync(A).filter(f => f.endsWith('.png') && !f.endsWith('-diff.png') && fs.existsSync(path.join(B, f)));
  const browser = await chromium.launch({ executablePath: CHROME, headless: true }); const page = await browser.newPage();
  let worst = 0;
  for (const f of files) {
    const [a, b] = [A, B].map(d => 'data:image/png;base64,' + fs.readFileSync(path.join(d, f)).toString('base64'));
    const r = await page.evaluate(async ([a, b]) => {
      const load = s => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = s; });
      const [ia, ib] = await Promise.all([load(a), load(b)]); const w = ia.width, h = ia.height;
      const get = i => { const c = new OffscreenCanvas(w, h), x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, w, h).data; };
      const da = get(ia), db = get(ib), c = new OffscreenCanvas(w, h), x = c.getContext('2d'), out = x.createImageData(w, h);
      let n = 0, sum = 0;
      for (let k = 0; k < da.length; k += 4) {
        const d = Math.max(Math.abs(da[k] - db[k]), Math.abs(da[k + 1] - db[k + 1]), Math.abs(da[k + 2] - db[k + 2]));
        sum += d; if (d > 24) n++;
        out.data[k] = d > 24 ? 255 : da[k] * .3; out.data[k + 1] = da[k + 1] * .3; out.data[k + 2] = da[k + 2] * .3; out.data[k + 3] = 255;
      }
      x.putImageData(out, 0, 0); const blob = await c.convertToBlob();
      const buf = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (const v of buf) s += String.fromCharCode(v);
      return { pct: 100 * n / (w * h), mean: sum / (w * h), png: btoa(s), same: ia.width === ib.width && ia.height === ib.height };
    }, [a, b]);
    fs.writeFileSync(path.join(B, f.replace('.png', '-diff.png')), Buffer.from(r.png, 'base64'));
    worst = Math.max(worst, r.pct);
    console.log(`${f.padEnd(34)} ${r.pct.toFixed(2).padStart(6)} % de pixels changés (> 10 %), écart moyen ${r.mean.toFixed(2)}`);
  }
  await browser.close();
  console.log('différences en rouge dans ' + B + '/*-diff.png');
  console.log('VERDICT: ' + (!files.length ? 'FAIL' : worst > 3 ? 'WARN' : 'OK'));
}
