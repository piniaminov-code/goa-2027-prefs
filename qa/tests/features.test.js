#!/usr/bin/env node
// Checks for the trip-status home card, itinerary (day.html), trip mode (trip.html), map (map.html),
// preflight checklist and static vaccines list (pack.html#preflight) and the local vote demo (vote.html).
// Same setup as mobile-375.test.js: no dependencies beyond Playwright; serves the repo itself; dates are faked
// with ?today=YYYY-MM-DD. Run from the repo root:  node qa/tests/features.test.js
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

// ---------- 1. date logic (no browser) ----------
global.window = globalThis;
require(path.join(ROOT, 'trip-data.js'));
require(path.join(ROOT, 'trip-status.js'));
const S = globalThis.GOA_STATUS;
check('status: 2026-12-02 is planning, 131 days to go', S.status('2026-12-02').phase === 'plan' && S.status('2026-12-02').daysToGo === 131, S.status('2026-12-02').daysToGo);
check('status: 2027-03-13 (30 days before) is the last month', S.phase('2027-03-13') === 'soon' && S.phase('2027-03-12') === 'plan');
check('status: 12.4 and 28.4 are trip days 1 and 17', S.status('2027-04-12').tripDay === 1 && S.status('2027-04-28').tripDay === 17 && S.status('2027-04-28').day.d === 28);
check('status: 29.4 is after the trip', S.phase('2027-04-29') === 'after' && S.dayOf('2027-04-29') === null);
check('status: from 2027-04-01 the next dates are 6.4 (if chosen) then the official visa deadline 8.4', S.upcoming('2027-04-01', 2).map(d => d.date).join() === '2027-04-06,2027-04-08' && S.upcoming('2027-04-01', 1)[0].cond === true);
check('status: ?today= accepts only real dates', S.today('?today=2027-04-15') === '2027-04-15' && S.today('?today=2027-02-30') !== '2027-02-30' && S.today('?today=x') !== 'x');
check('status: daylight-saving change does not shift days', S.diffDays('2027-03-25', '2027-03-27') === 2);

const VIEWPORTS = [{ width: 390, height: 844 }, { width: 1366, height: 768 }, { width: 375, height: 667 }];
const PAGES = ['index.html', 'day.html', 'trip.html', 'trip.html?today=2027-04-19', 'map.html', 'map.html?d=19', 'pack.html', 'vote.html'];
const ctxOpts = vp => ({ viewport: vp, isMobile: vp.width < 500, hasTouch: vp.width < 500, reducedMotion: 'reduce', serviceWorkers: 'block' });

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const U = 'http://127.0.0.1:' + server.address().port + '/';
  const b = await chromium.launch();
  async function open(url, vp = VIEWPORTS[0], ctxIn) {
    const ctx = ctxIn || await b.newContext(ctxOpts(vp));
    await ctx.route(/supabase\.co|youtube|googleapis|gstatic/, r => r.abort());
    const pg = await ctx.newPage(); const errs = [], ext = [];
    pg.on('pageerror', e => errs.push(e.message));
    pg.on('request', r => { const u = r.url(); if (!u.startsWith(U) && !u.startsWith('data:') && !/googleapis|gstatic/.test(u)) ext.push(u); });
    await pg.goto(U + url, { waitUntil: 'load', timeout: 90000 }); await pg.waitForTimeout(300);
    return { ctx, pg, errs, ext };
  }
  try {
    // ---------- 2. every new or changed page: no sideways scroll, no errors, no unexpected outside requests ----------
    for (const vp of VIEWPORTS) for (const p of PAGES) {
      const { ctx, pg, errs, ext } = await open(p, vp);
      const sw = await pg.evaluate(() => document.documentElement.scrollWidth);
      check(`${p} ${vp.width}x${vp.height}: no horizontal scroll`, sw <= vp.width, sw);
      check(`${p} ${vp.width}x${vp.height}: no page errors`, errs.length === 0, errs);
      if (p !== 'index.html') check(`${p} ${vp.width}x${vp.height}: no requests outside the site (fonts aside)`, ext.length === 0, ext);
      check(`${p} ${vp.width}x${vp.height}: Hebrew RTL`, await pg.evaluate(() => document.documentElement.lang === 'he' && document.documentElement.dir === 'rtl'));
      await ctx.close();
    }

    // ---------- 3. home status card ----------
    for (const [t, want] of [['2026-12-02', 'עוד 131 ימים'], ['2027-04-15', 'יום 4 מתוך 17'], ['2027-05-01', 'חזרנו הביתה']]) {
      const { ctx, pg } = await open('index.html?today=' + t);
      const txt = await pg.textContent('#trip-status .ts-big');
      check(`home ${t}: headline "${want}"`, txt.includes(want), txt);
      const cur = await pg.$$eval('#trip-status .ts-track li[aria-current=step]', l => l.length);
      check(`home ${t}: exactly one current phase`, cur === 1, cur);
      await ctx.close();
    }
    {
      const { ctx, pg } = await open('index.html?today=2027-04-15');
      const href = await pg.getAttribute('#trip-status .ts-next a', 'href');
      check('home in trip: first next step opens trip mode (date kept for preview)', href === 'trip.html?today=2027-04-15', href);
      await ctx.close();
    }

    // ---------- 4. itinerary ----------
    {
      const { ctx, pg } = await open('day.html?d=20');
      check('day.html?d=20 shows 20.4', (await pg.textContent('#dayBox h2')).includes('דודסאגר'));
      await pg.click('#nextDay'); await pg.waitForTimeout(150);
      check('day: next goes to 21.4 (Seder)', (await pg.textContent('#dayBox h2')).includes('ליל הסדר'));
      check('day: URL hash follows the day', await pg.evaluate(() => location.hash === '#d21'));
      await pg.click('#dayStrip a[href="#d12"]'); await pg.waitForTimeout(150);
      check('day: first day disables "previous"', await pg.isDisabled('#prevDay'));
      check('day 12: shows the flight AI140', (await pg.textContent('#dayBox .ag-flights')).includes('AI140'));
      await ctx.close();
      const t = await open('day.html?today=2027-04-23');
      check('day: during the trip opens on today and marks it', (await t.pg.textContent('#dayBox h2')).includes('מובור') && (await t.pg.$$('#dayStrip small.today')).length === 1);
      await t.ctx.close();
    }

    // ---------- 5. trip mode ----------
    {
      const { ctx, pg } = await open('trip.html?today=2027-04-19');
      check('trip 19.4: today card is 19.4', (await pg.textContent('#todayBox h3')).includes('חוף הפרפרים'));
      check('trip 19.4: tomorrow is 20.4 and says what to prepare', (await pg.textContent('#tomBox')).includes('20.4') && (await pg.textContent('#tomBox')).includes('להכין בערב'));
      check('trip 19.4: has a Google Maps route for today', (await pg.$$eval('#quick a', l => l.some(a => a.href.startsWith('https://www.google.com/maps/dir/')))));
      await pg.click('#bigText'); await pg.waitForTimeout(100);
      check('trip: big text toggles and is remembered', await pg.evaluate(() => document.documentElement.classList.contains('bigtext') && localStorage.getItem('goa27_bigtext') === '1'));
      await pg.reload({ waitUntil: 'load' }); await pg.waitForTimeout(200);
      check('trip: big text still on after reload', await pg.evaluate(() => document.documentElement.classList.contains('bigtext')));
      await ctx.close();
      const p = await open('trip.html?today=2026-12-02');
      check('trip before the trip: says so and offers a day preview', (await p.pg.textContent('#tripLine')).includes('עוד 131 ימים') && !!(await p.pg.$('#previewDay')));
      await p.pg.selectOption('#previewDay', '27'); await p.pg.waitForTimeout(100);
      check('trip preview of 27.4: tomorrow is 28.4', (await p.pg.textContent('#tomBox')).includes('28.4'));
      await p.pg.selectOption('#previewDay', '28'); await p.pg.waitForTimeout(100);
      check('trip preview: 28.4 has no tomorrow', await p.pg.isHidden('#tomSec'));
      await p.ctx.close();
      const a = await open('trip.html?today=2027-05-02');
      check('trip after the trip: says it is over', (await a.pg.textContent('#tripLine')).includes('הסתיים'));
      await a.ctx.close();
    }

    // ---------- 6. map ----------
    {
      const { ctx, pg } = await open('map.html');
      const n = await pg.$$eval('#map .pt', l => l.length);
      const expect = await pg.evaluate(() => Object.keys(GOA_TRIP.P).filter(k => GOA_TRIP.P[k].ll).length);
      check('map: one point per place with site coordinates', n === expect && n > 20, [n, expect]);
      await pg.selectOption('#daySel', '19'); await pg.waitForTimeout(150);
      const nums = await pg.$$eval('#map .pt text.num', l => l.map(t => t.textContent).filter(Boolean));
      check('map day 19: stops numbered in order', nums.sort().join() === '1,2,3', nums);
      check('map day 19: route line drawn', !!(await pg.$('#map .route polyline')));
      check('map day 19: URL keeps the day', await pg.evaluate(() => /[?&]d=19/.test(location.search)));
      await pg.focus('#map .pt[data-k="palbeach"]'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(100);
      const info = await pg.textContent('#info');
      check('map: Enter on a point opens its details with days and a maps link', info.includes('חוף פאלולם') && (await pg.$('#info a[href^="https://www.google.com/maps/search/"]')) !== null, info.slice(0, 80));
      await pg.click('#areaBtns button:nth-child(2)'); await pg.waitForTimeout(100);
      check('map: area button resets the day filter', (await pg.inputValue('#daySel')) === '0');
      await pg.click('.pl button'); await pg.waitForTimeout(100);
      check('map: list button selects a place', (await pg.$$('#map .pt.sel')).length === 1);
      await ctx.close();
    }

    // ---------- 7. preflight + vaccines ----------
    {
      const { ctx, pg } = await open('pack.html?today=2027-03-01');
      check('preflight 1.3.2027: current phase is "two months to a week before"', (await pg.textContent('.pf-phase.now h3')).includes('חודשיים עד שבוע'));
      check('preflight: vaccines list has no inputs (static)', (await pg.$$('.vax input, .vax select, .vax textarea')).length === 0);
      check('preflight: vaccines list names hepatitis A and typhoid, says not medical advice', await pg.evaluate(() => { const t = document.querySelector('.vax').textContent; return t.includes('צהבת A') && t.includes('טיפוס הבטן') && t.includes('לא ייעוץ רפואי'); }));
      await pg.check('#pf_visa'); await pg.reload({ waitUntil: 'load' }); await pg.waitForTimeout(200);
      check('preflight: a tick is remembered in this browser', await pg.isChecked('#pf_visa'));
      const keys = await pg.evaluate(() => Object.keys(localStorage));
      check('preflight: storage holds only the known local keys', keys.every(k => k === 'goa27_preflight'), keys);
      check('preflight: the travel-clinic item is not a checkbox', !(await pg.$('#pf_clinic')));
      check('preflight: no health words in stored data', await pg.evaluate(() => !/חיסון|צהבת|טיפוס|vacc/i.test(JSON.stringify(localStorage))));
      check('pack: packing checklist still renders', (await pg.$$('#checklist input[type=checkbox]')).length > 10);
      await ctx.close();
    }

    // ---------- 8. vote demo ----------
    {
      const { ctx, pg, ext } = await open('vote.html');
      check('vote: demo banner visible', (await pg.textContent('body')).includes('הדגמה בלבד'));
      check('vote: only placeholder families', await pg.$$eval('input[name=family]', l => l.length === 3) && await pg.evaluate(() => [...document.querySelectorAll('input[name=family]')].every(i => i.parentNode.textContent.includes('(דוגמה)'))));
      check('vote: no free-text inputs', (await pg.$$('input[type=text], textarea, input:not([type])')).length === 0);
      await pg.check('input[name=q_dolphins] >> nth=0');
      await pg.check('input[name=family] >> nth=1'); await pg.check('input[name=q_dolphins] >> nth=0');
      const tally = await pg.evaluate(() => GOA_VOTE.tally(JSON.parse(localStorage.getItem('goa27_vote_mock'))));
      const first = await pg.evaluate(() => GOA_VOTE.QUESTIONS[0].opts[0].id);
      check('vote: two demo families counted locally', tally.dolphins && tally.dolphins[first] === 2, tally);
      check('vote: nothing sent outside the page', ext.length === 0, ext);
      await ctx.close();
    }

    // ---------- 8b. accessibility fixes from the UX review ----------
    {
      const { ctx, pg } = await open('map.html');
      check('map: svg exposes its point buttons (not role=img)', (await pg.getAttribute('#map', 'role')) === 'group');
      await pg.click('#areaBtns button:nth-child(4)'); await pg.waitForTimeout(150);
      const bad = await pg.evaluate(() => { const vb = document.getElementById('map').getAttribute('viewBox').split(' ').map(Number); return [...document.querySelectorAll('#map .pt[tabindex="0"]')].filter(g => { const c = g.querySelector('.dot'); const x = +c.getAttribute('cx'), y = +c.getAttribute('cy'); return x < vb[0] || x > vb[0] + vb[2] || y < vb[1] || y > vb[1] + vb[3]; }).length; });
      check('map: points outside the view are out of the Tab order', bad === 0, bad);
      const hitPx = await pg.evaluate(() => Math.round(document.querySelector('#map .pt .hit').getBoundingClientRect().width));
      check('map: point tap area >= 44px', hitPx >= 44, hitPx);
      await pg.selectOption('#daySel', '15'); await pg.waitForTimeout(150);
      const labels = await pg.$$eval('#map .pt[tabindex="0"]', l => l.map(g => g.getAttribute('aria-label')));
      check('map day 15: Tab order and names follow the stop numbers', labels.length > 1 && labels.every((s, i) => s.startsWith((i + 1) + '. ')), labels);
      const fpx = await pg.evaluate(() => Math.round([...document.querySelectorAll('#map .pt text:not(.num)')].find(t => t.textContent).getBoundingClientRect().height));
      check('map: labels render at a readable size (>= 12px)', fpx >= 12, fpx);
      await ctx.close();
    }
    {
      const { ctx, pg } = await open('day.html?d=14');
      await pg.focus('#nextDay'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(150);
      check('day: "next" keeps focus on the button', await pg.evaluate(() => document.activeElement.id === 'nextDay'));
      await pg.emulateMedia({ media: 'print' });
      const col = await pg.evaluate(() => [getComputedStyle(document.querySelector('.ag-name a, .ag-name span')).color, getComputedStyle(document.querySelector('.ag-note')).color]);
      check('day print: agenda text is black', col.every(c => c === 'rgb(0, 0, 0)'), col);
      await ctx.close();
    }
    {
      const { ctx, pg } = await open('vote.html');
      check('vote: one status region announces changes', (await pg.$$('.tally[aria-live], #voters[aria-live]')).length === 0 && !!(await pg.$('#voteStatus[role=status]')));
      await ctx.close();
    }

    // ---------- 8c. round 2: no vote link at home, new-tab hints, vote headings, map labels ----------
    check('home: index.html has no link to the vote demo (owner decision)', !/href="vote\.html/.test(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')));
    for (const p of ['day.html?d=19', 'trip.html?today=2027-04-19', 'map.html?d=19&p=agonda', 'pack.html', 'route.html']) {
      const { ctx, pg } = await open(p);
      const miss = await pg.$$eval('a[target=_blank]', l => l.filter(a => { const lab = a.getAttribute('aria-label'); return !(lab ? lab.includes('נפתח בחלון חדש') : (a.querySelector('.sr-only') || { textContent: '' }).textContent.includes('נפתח בחלון חדש')); }).map(a => a.href.slice(0, 50)));
      const n = await pg.$$eval('a[target=_blank]', l => l.length);
      check(`${p}: every outside link says it opens a new tab (${n} links)`, n > 0 && miss.length === 0, miss.slice(0, 3));
      await ctx.close();
    }
    {
      const { ctx, pg } = await open('vote.html');
      const hs = await pg.$$eval('fieldset legend h3.vote-h', l => l.map(h => h.textContent));
      check('vote: each question title is a heading inside its legend', hs.length === 4 && hs.every((h, i) => h.startsWith((i + 1) + '. ')), hs);
      await ctx.close();
    }
    for (const vp of [VIEWPORTS[0], VIEWPORTS[1]]) {
      const { ctx, pg } = await open('map.html', vp);
      for (const [name, act] of [['all', null], ['north', 2], ['palolem', 3], ['south', 4], ['inland', 5], ['15.4', '15'], ['19.4', '19'], ['20.4', '20'], ['24.4', '24']]) {
        if (typeof act === 'number') await pg.click(`#areaBtns button:nth-child(${act})`); else if (act) await pg.selectOption('#daySel', act);
        await pg.waitForTimeout(120);
        const r = await pg.evaluate(() => {
          const vb = document.getElementById('map').getAttribute('viewBox').split(' ').map(Number);
          const T = [...document.querySelectorAll('#map .pt text:not(.num)')].filter(t => t.textContent).map(t => t.getBBox());
          const D = [...document.querySelectorAll('#map .pt:not(.dim) .dot')].map(c => { const r = +c.getAttribute('r'), x = +c.getAttribute('cx'), y = +c.getAttribute('cy'); return { x: x - r, y: y - r, width: 2 * r, height: 2 * r }; });
          const ov = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
          let ll = 0, ld = 0, out = 0;
          T.forEach((a, i) => { T.forEach((b, j) => { if (j > i && ov(a, b)) ll++; }); D.forEach(d => { if (ov(a, d)) ld++; }); if (a.x < vb[0] || a.y < vb[1] || a.x + a.width > vb[0] + vb[2] || a.y + a.height > vb[1] + vb[3]) out++; });
          const key = [...document.querySelectorAll('#mapKey li')].map(li => li.textContent);
          return { labels: T.length, ll, ld, out, key, stops: document.getElementById('daySel').value !== '0' ? GOA_MAP.dayStops(+document.getElementById('daySel').value).map(k => GOA_TRIP.P[k].n) : [] };
        });
        check(`map ${vp.width} ${name}: labels never overlap each other or other points, and stay inside the map`, r.ll === 0 && r.ld === 0 && r.out === 0, { labels: r.labels, ll: r.ll, ld: r.ld, out: r.out });
        if (r.stops.length) check(`map ${vp.width} ${name}: numbered key lists every stop in order`, r.key.join('|') === r.stops.join('|'), r.key);
        if (typeof act === 'number' && act > 1) check(`map ${vp.width} ${name}: area view shows some names`, r.labels >= 3, r.labels);
      }
      await ctx.close();
    }

    // ---------- 9. tap targets on the new controls (390x844) ----------
    for (const [p, sel] of [['day.html', '#prevDay, #nextDay, .ag-btn, .ag-map, #dayStrip a'], ['trip.html?today=2027-04-19', '#quick a, #bigText, .ag-btn, .ag-map'], ['map.html', '#areaBtns button, #zoomIn, #zoomOut, #daySel, .pl button'], ['map.html?d=19', '.mapkey button'], ['pack.html', '.pf-list label, #pfReset'], ['vote.html', 'label.opt, .btnrow button'], ['index.html', '#trip-status .ts-go, #trip-status .ts-tiles a']]) {
      const { ctx, pg } = await open(p);
      const small = await pg.$$eval(sel, l => l.filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return [e.textContent.trim().slice(0, 20), Math.round(r.width), Math.round(r.height)]; }).filter(x => x[1] < 44 || x[2] < 44));
      check(`${p}: tap targets >= 44x44`, small.length === 0, small.slice(0, 5));
      await ctx.close();
    }
  } finally {
    await b.close(); server.close();
  }
  console.log(`\n${passes} passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); server.close(); process.exit(2); });
