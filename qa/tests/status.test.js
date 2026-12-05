#!/usr/bin/env node
// Planning status ("idea vs booked") across the plan pages, built only from trip-data.js:
// - every stop on every day card carries exactly one visible status chip (idea / fixed in plan / flight schedule / open);
// - nothing is ever marked booked, because the site never says anything was booked (that is the owner's call);
// - day view and trip mode explain the chips; the home card lists what is fixed (closed), what is open, and what is next;
// - all of it fits a 360 px wide phone.
// Dates are faked with ?today=. No dependencies beyond Playwright; serves the repo itself.
// Run from the repo root:  node qa/tests/status.test.js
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
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail !== undefined && !ok ? '  ' + JSON.stringify(detail).slice(0, 400) : ''));
}

global.window = globalThis;
require(path.join(ROOT, 'trip-data.js'));
const G = globalThis.GOA_TRIP;
const BOOKED = /מוזמן(?!:)|הוזמן(?! )|שולם|booked|confirmed/i;   // a positive booking claim (the legend's "מוזמן:" line says nothing is)

// ---------- 1. the rule, from the data alone ----------
check('data: trip-data.js exposes a stop status rule and its labels', typeof G.stopStatus === 'function' && !!G.STATUS);
if (typeof G.stopStatus === 'function') {
  const all = G.DAYS.flatMap(x => x.stops.map(s => [x, s, G.stopStatus(x, s)]));
  check('data: every stop gets one of idea / fixed / flight / open, never booked', all.every(([, , st]) => ['idea', 'fixed', 'flight', 'open'].includes(st)), [...new Set(all.map(a => a[2]))]);
  const fl = all.filter(a => a[2] === 'flight').map(([x, s]) => x.d + ':' + s[0] + ':' + s[1]).sort();
  const want = G.FLIGHTS.flatMap(f => [+f.dep.split('.')[0] + ':' + f.from + ':' + f.dep.split(' · ')[1], +f.arr.split('.')[0] + ':' + f.to + ':' + f.arr.split(' · ')[1]]).sort();
  // (28.4 has one Delhi stop for the 01:50 landing; the 04:25 connection leaves from the same stop, so it has no stop of its own)
  check('data: every flight-schedule stop is a flight\'s take-off or landing, and every flight shows at least one', fl.every(k => want.includes(k)) && G.FLIGHTS.every(f => fl.some(k => k.endsWith(':' + f.dep.split(' · ')[1]) || k.endsWith(':' + f.arr.split(' · ')[1]))), { fl, want });
  check('data: every lodging base (hotel not chosen or booked) is "open"', all.filter(([, s]) => G.P[s[0]].base).every(a => a[2] === 'open'));
  check('data: optional stops are always ideas', all.filter(([, s]) => s[3]).every(a => a[2] === 'idea'));
  check('data: "fixed in plan" only on days the plan marks fixed (the Seder at Chabad, 21.4)', all.filter(a => a[2] === 'fixed').map(([x, s]) => x.d + ':' + s[0]).join() === '21:chabad', all.filter(a => a[2] === 'fixed').map(([x, s]) => x.d + ':' + s[0]));
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const U = 'http://127.0.0.1:' + server.address().port + '/';
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.route(/supabase\.co|youtube|googleapis|gstatic/, r => r.abort());
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(pg.url() + ' ' + e.message));
  const open = async (u, f, a) => { await pg.goto(U + u, { waitUntil: 'load' }); return pg.evaluate(f, a); };
  try {
    // ---------- 2. day cards: one chip per stop, matching the rule, at 360 px ----------
    const bad = [], booked = [], wide = [];
    for (const x of G.DAYS) {
      const r = await open('day.html?d=' + x.d, () => ({
        chips: [...document.querySelectorAll('#dayBox li.ag-stop')].map(li => [...li.querySelectorAll('.st-chip')].map(c => c.className.replace('st-chip ', '') + '|' + c.textContent)),
        text: document.getElementById('dayBox').textContent,
        sw: document.documentElement.scrollWidth,
        out: [...document.querySelectorAll('#dayBox .st-chip')].filter(c => { const q = c.getBoundingClientRect(); return q.left < 0 || q.right > innerWidth; }).length
      }));
      x.stops.forEach((s, i) => {
        const want = typeof G.stopStatus === 'function' ? 'st-' + G.stopStatus(x, s) : 'st-?';
        const got = r.chips[i] || [];
        if (got.length !== 1 || !got[0].startsWith(want + '|')) bad.push([x.d, s[0], got]);
      });
      if (BOOKED.test(r.text.replace(/טרם הוזמן/g, ''))) booked.push(x.d);
      if (r.sw > 360 || r.out) wide.push([x.d, r.sw, r.out]);
    }
    check('day view: every stop on all 17 days has exactly one status chip, the one the rule gives', !bad.length, bad);
    check('day view: no day card claims anything is booked or paid', !booked.length, booked);
    check('day view at 360 px: no sideways scroll and no chip outside the screen, on all 17 days', !wide.length, wide);

    const lg = async u => open(u, () => { const d = document.querySelector('.st-legend'); return d ? { txt: d.textContent, chips: [...d.querySelectorAll('.st-chip')].map(c => c.className), sum: d.querySelector('summary').getBoundingClientRect().height } : null; });
    for (const u of ['day.html?d=19', 'trip.html?today=2027-04-21']) {
      const l = await lg(u);
      check(`${u}: a legend explains the four chips`, !!l && ['st-idea', 'st-fixed', 'st-flight', 'st-open'].every(c => l.chips.some(k => k.includes(c))), l && l.chips);
      check(`${u}: the legend says plainly that nothing is marked booked yet`, !!l && /אף פריט עוד לא מסומן באתר כמוזמן/.test(l.txt));
      check(`${u}: the legend toggle is a 44 px tap target`, !!l && l.sum >= 44, l && l.sum);
    }
    const tr = await open('trip.html?today=2027-04-21', () => [...document.querySelectorAll('#todayBox li.ag-stop .st-chip')].map(c => c.className));
    check('trip mode (21.4): the Seder at Chabad shows "fixed in plan", the base shows "open"', tr.some(c => c.includes('st-fixed')) && tr.some(c => c.includes('st-open')), tr);

    // ---------- 3. home: closed (fixed), open, next ----------
    const home = await open('index.html?today=2026-12-05', () => {
      const t = s => { const n = document.querySelector(s); return n ? n.textContent : ''; };
      return { closed: t('#trip-status .ts-closed'), open: t('#trip-status .ts-open:not(.ts-closed)'), next: document.querySelectorAll('#trip-status .ts-next li').length,
        order: [...document.querySelectorAll('#trip-status .ts-next, #trip-status details')].map(n => n.className), sw: document.documentElement.scrollWidth };
    });
    check('home: a "what is already fixed" list exists next to "still open" and "next"', /מה כבר קבוע/.test(home.closed) && /מה עוד פתוח/.test(home.open) && home.next > 0, home.order);
    check('home fixed list: the trip dates and all four flights from the schedule', home.closed.includes('12.4.2027') && home.closed.includes('28.4.2027') && G.FLIGHTS.every(f => home.closed.includes(f.code) && home.closed.includes(f.dep.split(' · ')[1])));
    check('home fixed list: the Seder (21.4), the only fixed non-flight stop', home.closed.includes('21.4') && home.closed.includes('ליל הסדר'));
    check('home fixed list: says fixed is not booked', /לא בהכרח הוזמן/.test(home.closed) && !BOOKED.test(home.closed.replace(/לא בהכרח הוזמן|כמוזמנים או משולמים/g, '')));
    if (typeof G.stopStatus === 'function') {
      const ideas = G.DAYS.flatMap(x => x.stops.filter(s => G.stopStatus(x, s) === 'idea'));
      check('home open list: counts the route stops that are still ideas, by the same rule as the day cards', home.open.includes(ideas.length + ' עצירות הן רעיון בלבד') && home.open.includes('מתוכן ' + ideas.filter(s => s[3]).length + ' רשות'), home.open.slice(-120));
    }
    check('home at 360 px: no sideways scroll', home.sw <= 360, home.sw);
    const after = await open('index.html?today=2027-05-01', () => !!document.querySelector('#trip-status .ts-closed'));
    check('home after the trip: no fixed/open lists (nothing left to plan)', !after);

    // ---------- 4. review fixes (UX review of the first version) ----------
    const chips = await open('day.html?d=12', () => [...document.querySelectorAll('#dayBox li.ag-stop .st-chip')].map(c => ({
      cls: c.className, txt: c.textContent, sr: (c.querySelector('.sr-only') || {}).textContent || '', hid: [...c.querySelectorAll('[aria-hidden=true]')].map(h => h.textContent).join('') })));
    check('chips: the Delhi hotel chip does not contradict its name ("not booked"): it says "hotel not settled"', chips.some(c => c.cls.includes('st-open') && c.txt.includes('מלון טרם נסגר')) && !chips.some(c => /טרם נבחר/.test(c.txt)), chips.map(c => c.txt));
    const allChipText = G.STATUS ? Object.values(G.STATUS).map(v => v.t).join('|') : '';
    check('chip labels: none uses "פתוח" (days 25-26 are titled "יום פתוח") and "fixed" says only the date is fixed', !/פתוח/.test(allChipText) && G.STATUS && G.STATUS.fixed.t === 'תאריך קבוע', allChipText);
    check('chips: a screen reader hears "מצב:" before the status, and the emoji is hidden from it', chips.length > 0 && chips.every(c => /מצב:/.test(c.sr) && c.hid.trim().length > 0 && !c.txt.replace(c.sr, '').replace(c.hid, '').includes(c.hid)), chips);
    const icons = G.STATUS ? Object.values(G.STATUS).map(v => v.i) : [];
    check('chip icons are not the note bullet (💡) or the map button (📌)', icons.length === 4 && !icons.includes('💡') && !icons.includes('📌'), icons);
    const lgd = await open('day.html?d=13', () => (document.querySelector('.st-legend') || {}).textContent || '');
    check('legend also explains the "קבוע" day tag and "רשות"', /קבוע ליד שם היום/.test(lgd) && /רשות אפשר לדלג/.test(lgd), lgd.slice(0, 200));
    const tl = await open('trip.html?today=2027-04-21', () => { const l = document.querySelector('.st-legend'), b = document.getElementById('todayBox'); return !!l && !!(b.compareDocumentPosition(l) & Node.DOCUMENT_POSITION_FOLLOWING); });
    check('trip mode: the legend comes after today\'s card, not between the heading and the card', tl);
    const big = await open('trip.html?today=2027-04-19', () => { document.getElementById('bigText').click(); const c = document.querySelector('#todayBox .st-chip'), o = document.querySelector('#todayBox .opt-tag'); return [c ? parseFloat(getComputedStyle(c).fontSize) : 0, o ? parseFloat(getComputedStyle(o).fontSize) : 99]; });
    check('big-text mode: status chips and "רשות" grow to at least 14 px', big[0] >= 14 && big[1] >= 14, big);
    try { localStorage.clear(); } catch (e) {}
    const h2 = await open('index.html?today=2026-12-05', () => {
      const ds = [...document.querySelectorAll('#trip-status details')].map(d => d.className), cl = document.querySelector('#trip-status .ts-closed');
      return { ds, first: cl && cl.children[1] ? cl.children[1].textContent : '', lis: cl ? [...cl.querySelectorAll('li')].map(l => l.textContent) : [] };
    });
    check('home: "still open" comes before "already fixed"', h2.ds.indexOf('ts-open') > -1 && h2.ds.indexOf('ts-open') < h2.ds.indexOf('ts-closed'), h2.ds);
    check('home fixed list: the not-booked note comes first and covers flights, hotels and registration', /לא בהכרח הוזמן/.test(h2.first) && /טיסות/.test(h2.first) && /רישום/.test(h2.first), h2.first);
    check('home fixed list: a Hebrew word sits between each flight code and its date (no bidi reordering)', G.FLIGHTS.every(f => h2.lis.some(l => l.includes(f.code + ' · לפי לוח הטיסות: המראה ' + f.dep.split(' · ')[0]))), h2.lis);
    check('home fixed list: the Seder says only the date is fixed and registration has not opened', h2.lis.some(l => /ליל הסדר/.test(l) && /רק התאריך קבוע/.test(l) && /טרם נפתח/.test(l)), h2.lis);

    // a phone with an old cached trip-data.js (no status rule) still gets its day card and home card
    const ctx2 = await b.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block' });
    await ctx2.route(/supabase\.co|youtube|googleapis|gstatic/, r => r.abort());
    await ctx2.route(/trip-data\.js/, async r => { const body = fs.readFileSync(path.join(ROOT, 'trip-data.js'), 'utf8').replace('window.GOA_TRIP = {STATUS:STATUS,stopStatus:stopStatus,', 'window.GOA_TRIP = {'); await r.fulfill({ body, contentType: 'text/javascript' }); });
    const p2 = await ctx2.newPage(), e2 = [];
    p2.on('pageerror', e => e2.push(e.message));
    await p2.goto(U + 'day.html?d=21', { waitUntil: 'load' });
    const d2 = await p2.evaluate(() => document.querySelectorAll('#dayBox li.ag-stop').length);
    await p2.goto(U + 'index.html?today=2026-12-05', { waitUntil: 'load' });
    const o2 = await p2.evaluate(() => !!document.querySelector('#trip-status .ts-open li'));
    check('old cached trip-data.js without the status rule: day card and home "still open" still render, no errors', d2 > 0 && o2 && !e2.length, { d2, o2, e2 });
    await ctx2.close();
    check('no page errors', !errs.length, errs);
  } finally {
    await b.close(); server.close();
  }
  console.log(`\n${passes} passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); server.close(); process.exit(2); });
