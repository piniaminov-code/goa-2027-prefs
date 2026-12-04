#!/usr/bin/env node
// Offline check with the service worker ENABLED (the other tests block it).
// 1. open the site once online, wait until sw.js has installed and every file in its PRECACHE list is cached;
// 2. go offline (no network at all) and open every plan page, deep links included: each must render its content
//    from the cache with no page errors, and the plan pages must show the "no connection" note.
// No dependencies beyond Playwright; serves the repo itself on 127.0.0.1 (a secure context, so service workers run).
// Run from the repo root:  node qa/tests/offline.test.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

let fails = 0, passes = 0;
function check(name, ok, detail) {
  if (ok) passes++; else fails++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail !== undefined ? '  ' + JSON.stringify(detail) : ''));
}
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const CACHE = /var CACHE = '([^']+)'/.exec(sw)[1];
const PRECACHE = JSON.parse('[' + /var PRECACHE = \[([\s\S]*?)\];/.exec(sw)[1].replace(/'/g, '"') + ']');

// every versioned script/stylesheet a plan page loads must be exactly the URL the service worker precaches,
// otherwise that page silently needs the network (versioned files are served cache-first by exact URL)
for (const page of PRECACHE.filter(u => /\.html$/.test(u))) {
  const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
  const refs = [...html.matchAll(/(?:src|href)="([\w./-]+\.(?:js|css)\?v=[\w.-]+)"/g)].map(m => m[1])
    .filter(u => !/^goa-(audio|assets|dolphins|lodging|palolem)-/.test(u));   // big media chunks are network-only by design
  // (a file precached without its ?v= also works offline: sw.js falls back to the cache ignoring the query)
  const missing = refs.filter(u => !PRECACHE.includes(u) && !PRECACHE.includes(u.split('?')[0]));
  check(`${page}: every versioned file it loads is precached (same URL, or unversioned for the offline fallback)`, missing.length === 0, missing);
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const U = 'http://127.0.0.1:' + server.address().port + '/';
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'allow' });
  await ctx.route(/supabase\.co|youtube|googleapis|gstatic/, r => r.abort());
  try {
    // ---------- online: install ----------
    const pg = await ctx.newPage();
    await pg.goto(U + 'route.html', { waitUntil: 'load', timeout: 90000 });
    const state = await pg.evaluate(async ({ CACHE, PRECACHE }) => {
      await navigator.serviceWorker.ready;
      for (let i = 0; i < 60; i++) {       // the install step caches in the background; wait up to ~15 s
        const c = await caches.open(CACHE);
        const missing = [];
        for (const u of PRECACHE) if (!(await c.match(u))) missing.push(u);
        if (!missing.length) return { ok: true, keys: await caches.keys(), controlled: !!navigator.serviceWorker.controller };
        await new Promise(r => setTimeout(r, 250));
        if (i === 59) return { ok: false, missing };
      }
    }, { CACHE, PRECACHE });
    check(`online: service worker installed and all ${PRECACHE.length} shell files cached in ${CACHE}`, state.ok, state.ok ? state.keys : state.missing);
    check('online: only the current shell cache exists', state.ok && state.keys.filter(k => /^goa-/.test(k)).join() === CACHE, state.keys);
    await pg.reload({ waitUntil: 'load' });
    check('online: page is controlled by the service worker after reload', await pg.evaluate(() => !!navigator.serviceWorker.controller));
    await pg.close();

    // ---------- offline: every plan page from the cache ----------
    await ctx.setOffline(true);
    const PAGES = [
      ['day.html?d=20', '#dayBox h2', 'דודסאגר'],
      ['trip.html?today=2027-04-19', '#todayBox h3', 'חוף הפרפרים'],
      ['map.html?d=19', '#mapKey', 'אגונדה'],
      ['pack.html', '#preflight', 'צ׳ק־ליסט'],
      ['vote.html', '#questions', 'דולפינים'],
      ['route.html#d15', '#d15', 'דולפינים'],
      ['index.html?today=2027-04-15', '#trip-status .ts-big', 'יום 4 מתוך 17']
    ];
    for (const [url, sel, want] of PAGES) {
      const p = await ctx.newPage(); const errs = [];
      p.on('pageerror', e => errs.push(e.message));
      let loaded = true;
      try { await p.goto(U + url, { waitUntil: 'load', timeout: 30000 }); } catch (e) { loaded = false; errs.push(e.message); }
      await p.waitForTimeout(400);
      const txt = loaded ? await p.evaluate(s => { const n = document.querySelector(s); return n ? n.textContent : ''; }, sel) : '';
      check(`offline ${url}: renders from the cache ("${want}")`, txt.includes(want), txt.slice(0, 60));
      check(`offline ${url}: no page errors`, errs.length === 0, errs);
      if (!/^index/.test(url)) check(`offline ${url}: shows the "no connection" note`, await p.evaluate(() => /אין חיבור/.test((document.getElementById('status') || {}).textContent || '')));
      await p.close();
    }
    // an outside link is still a plain link offline: nothing breaks, it just won't load until the connection is back
    const p2 = await ctx.newPage();
    await p2.goto(U + 'day.html?d=15', { waitUntil: 'load' });
    check('offline: Google Maps links are still present (they open when the connection is back)', (await p2.$$('a[href^="https://www.google.com/maps/"]')).length > 0);
    await p2.close();

    // ---------- offline: move between the six plan pages by tapping their own links (phone viewport) ----------
    const nav = await ctx.newPage(); const navErrs = [];
    nav.on('pageerror', e => navErrs.push(nav.url() + ' ' + e.message));
    async function tap(sel, want, label) {
      let ok = false, got = '';
      try {
        const a = nav.locator(sel).first();
        await Promise.all([nav.waitForNavigation({ waitUntil: 'load', timeout: 20000 }), a.click({ timeout: 10000 })]);
        await nav.waitForTimeout(300);
        got = await nav.evaluate(([s]) => { const n = document.querySelector(s); return n ? (n.value || n.textContent) : ''; }, [want[0]]);
        ok = got.includes(want[1]);
      } catch (e) { got = e.message.split('\n')[0]; }
      check(`offline tap: ${label}`, ok, ok ? undefined : got.slice(0, 80));
    }
    await nav.goto(U + 'index.html?today=2027-04-15', { waitUntil: 'load' });
    check('offline: the home page has no link to the vote demo', (await nav.$$('a[href*="vote.html"]')).length === 0);
    // the welcome screen is tapped through once per session, as a person would
    await nav.locator('#goa-enter').click();
    await nav.waitForSelector('#goa-splash', { state: 'detached', timeout: 5000 });
    await tap('#trip-status .ts-next a[href^="trip.html"]', ['#todayBox h3', 'דולפינים'], 'home status → trip mode (same preview date)');
    await tap('#quick a[href^="day.html"]', ['#dayBox h2', 'דולפינים'], 'trip mode → day view');
    await tap('#dayBox a[href^="map.html?d=15"]', ['#daySel', '15'], 'day view → that day on the map');
    await tap('a[href="day.html"]', ['#dayPos', 'מתוך 17'], 'map → day view');
    await tap('a[href="trip.html"]', ['#todayH', '.4'], 'day view → trip mode');
    await tap('a[href="index.html"]', ['#trip-status h2', 'איפה אנחנו עומדים'], 'trip mode → home');
    await tap('#secnav a[href="map.html"]', ['#mapCaption', 'כל גואה'], 'home menu → map');
    await tap('a[href="index.html"]', ['#trip-status h2', 'איפה אנחנו עומדים'], 'map → home');
    await tap('#secnav a[href="day.html"]', ['#dayPos', 'מתוך 17'], 'home menu → day view');
    await tap('a[href="index.html"]', ['#trip-status h2', 'איפה אנחנו עומדים'], 'day view → home');
    await tap('#secnav a[href="pack.html"]', ['#preflight', 'צ׳ק־ליסט'], 'home menu → preflight (pack)');
    await tap('a[href="index.html"]', ['#trip-status h2', 'איפה אנחנו עומדים'], 'pack → home');
    await tap('#secnav a[href="trip.html"]', ['#todayH', '.4'], 'home menu → trip mode');
    await nav.goto(U + 'vote.html', { waitUntil: 'load' });
    await tap('a[href="index.html"]', ['#trip-status h2', 'איפה אנחנו עומדים'], 'vote demo (opened directly) → home');
    check('offline tap tour: no page errors', navErrs.length === 0, navErrs);
    await nav.close();
  } finally {
    await ctx.setOffline(false).catch(() => {});
    await b.close(); server.close();
  }
  console.log(`\n${passes} passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); server.close(); process.exit(2); });
