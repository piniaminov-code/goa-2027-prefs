#!/usr/bin/env node
// Cross-page consistency for the six plan features: the home status card, the map, the day view, the preflight
// checklist (with the static vaccines list), trip mode and the vote demo must agree on dates, day numbers,
// flights and deadlines. Every date is faked with ?today=YYYY-MM-DD; nothing real is stored or sent.
// No dependencies beyond Playwright; serves the repo itself. Run from the repo root:  node qa/tests/consistency.test.js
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
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail !== undefined && !ok ? '  ' + JSON.stringify(detail) : ''));
}

global.window = globalThis;
require(path.join(ROOT, 'trip-data.js'));
require(path.join(ROOT, 'trip-status.js'));
const G = globalThis.GOA_TRIP, S = globalThis.GOA_STATUS;
const WD = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
const dayNum = s => +s.split('.')[0];
const mapped = x => x.stops.some(s => G.P[s[0]].ll);

// ---------- data: one source of truth ----------
check('data: the trip days run 12-28.4 with no gap, the same span as the status dates', G.DAYS.map(x => x.d).join() === Array.from({ length: 17 }, (_, i) => i + 12).join() && S.START === '2027-04-12' && S.END === '2027-04-28');
check('data: every flight departs and lands on a trip day', G.FLIGHTS.every(f => G.DAYS.some(x => x.d === dayNum(f.dep)) && G.DAYS.some(x => x.d === dayNum(f.arr))));
check('data: the first flight is the 11:40 AI140 the deadlines and preflight name', G.FLIGHTS[0].code === 'AI140' && /11:40/.test(G.FLIGHTS[0].dep) && G.DEADLINES.some(d => d.date === S.START && /11:40/.test(d.t) && /AI140/.test(d.t)));
check('data: the last-day airport time (20:00, 23:10) matches the last Goa flight', G.DEADLINES.some(d => d.date === '2027-04-27' && /20:00/.test(d.t) && /23:10/.test(d.t)) && G.FLIGHTS[2].dep === '27.4 · 23:10' && /20:00/.test(G.FLIGHTS[2].note));

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const U = 'http://127.0.0.1:' + server.address().port + '/';
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.route(/supabase\.co|youtube|googleapis|gstatic/, r => r.abort());
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(pg.url() + ' ' + e.message));
  const open = async (u, f, a) => { await pg.goto(U + u, { waitUntil: 'load' }); return pg.evaluate(f, a); };
  try {
    // ---------- 1. every trip day: home, trip mode, day view and map agree ----------
    const bad = { home: [], trip: [], day: [], wd: [], map: [], homeMap: [], dayMap: [], tripMap: [], fl: [], tom: [] };
    for (const x of G.DAYS) {
      const iso = '2027-04-' + x.d, n = x.d - 11, want = 'יום ' + n + ' מתוך 17 · ' + x.t;
      const home = await open('index.html?today=' + iso, () => ({ big: document.querySelector('#trip-status .ts-big').textContent, map: [...document.querySelectorAll('#trip-status .ts-next a[href^="map.html"]')].map(a => a.getAttribute('href')) }));
      if (home.big !== want) bad.home.push([x.d, home.big]);
      const trip = await open('trip.html?today=' + iso, () => ({ line: tripLine.textContent, h: todayBox.querySelector('h3').firstChild.textContent, map: !!quick.querySelector('a[href^="map.html"]'),
        fl: [...todayBox.querySelectorAll('.ag-flights *')].map(e => e.textContent).join(' '), tom: (document.getElementById('tomBox') || {}).textContent || '' }));
      if (trip.line !== want || trip.h !== x.t) bad.trip.push([x.d, trip.line, trip.h]);
      const day = await open('day.html?d=' + x.d, () => ({ pos: dayPos.textContent, h: dayBox.querySelector('h2').firstChild.textContent, date: dayBox.querySelector('.ag-date').textContent, map: !!dayBox.querySelector('a[href^="map.html"]') }));
      if (day.pos !== 'יום ' + n + ' מתוך 17' || day.h !== x.t) bad.day.push([x.d, day.pos, day.h]);
      const wd = WD[new Date(2027, 3, x.d).getDay()];
      if (day.date !== x.d + 'אפריל' + 'יום ' + wd) bad.wd.push([x.d, day.date]);
      // a "map of the day" link anywhere must open that day's map, and exists only when the day has a place on it
      if (mapped(x)) {
        const sel = await open('map.html?d=' + x.d, () => daySel.value);
        if (sel !== String(x.d)) bad.map.push([x.d, sel]);
        if (!home.map.some(h => h.startsWith('map.html?d=' + x.d))) bad.homeMap.push([x.d, 'missing']);
      } else {
        if (home.map.length) bad.homeMap.push([x.d, home.map]);
        if (day.map) bad.dayMap.push(x.d);
        if (trip.map) bad.tripMap.push(x.d);
      }
      // flights: the agenda shows every flight that departs or lands that day
      for (const f of G.FLIGHTS) if ((dayNum(f.dep) === x.d || dayNum(f.arr) === x.d) && !trip.fl.includes(f.code)) bad.fl.push([x.d, f.code]);
      // tomorrow (what to get ready tonight): a flight that departs tomorrow shows with its take-off time and note;
      // one that only lands tomorrow (it leaves tonight) shows its landing time, without tonight's airport note
      const t = G.DAYS.find(y => y.d === x.d + 1), hm = s => s.split(' · ')[1];
      if (t) for (const f of G.FLIGHTS) {
        const shown = trip.tom.includes(f.code);
        if (dayNum(f.dep) === t.d) { if (!shown || !trip.tom.includes(hm(f.dep)) || !trip.tom.includes(f.note)) bad.tom.push([x.d, f.code, 'departure without time or note']); }
        else if (dayNum(f.arr) === t.d) { if (!shown || !trip.tom.includes(hm(f.arr)) || trip.tom.includes(f.note)) bad.tom.push([x.d, f.code, 'landing not explained, or tonight\'s note repeated']); }
        else if (shown) bad.tom.push([x.d, f.code, 'not tomorrow']);
      }
    }
    check('every trip day: home card says "day N of 17 · title"', !bad.home.length, bad.home);
    check('every trip day: trip mode shows the same day number and title', !bad.trip.length, bad.trip);
    check('every trip day: the day view shows the same day number and title', !bad.day.length, bad.day);
    check('every trip day: the weekday on the day card is the real 2027 weekday', !bad.wd.length, bad.wd);
    check('every mapped day: map.html?d= opens on that day', !bad.map.length, bad.map);
    check('home "map of the day" link: present on mapped days, absent on days with no place on the map (12, 25, 28.4)', !bad.homeMap.length, bad.homeMap);
    check('day view and trip mode: no map link on days with no place on the map', !bad.dayMap.length && !bad.tripMap.length, [bad.dayMap, bad.tripMap]);
    check('every flight appears on the agenda of the day it departs and the day it lands', !bad.fl.length, bad.fl);
    check('trip mode "tomorrow": departures with take-off time; on 27.4 the 01:50 landing is explained and "at the airport by 20:00" is not repeated', !bad.tom.length, bad.tom);

    // ---------- 2. before the trip: home card, deadlines list and preflight checklist agree ----------
    const PF = await open('pack.html', () => window.GOA_PREFLIGHT.PHASES.map(p => ({ id: p.id, t: p.t, from: p.from, to: p.to, items: p.items.map(i => i[0] + ' ' + i[1]) })));
    const contiguous = PF.every((p, i) => !i || S.diffDays(PF[i - 1].to, p.from) === 1) && PF[PF.length - 1].to === S.START;
    check('preflight: the four phases are back to back and end on the flight day 12.4', contiguous, PF.map(p => [p.from, p.to]));
    const all = PF.flatMap(p => p.items).join('\n');
    const condDates = G.DEADLINES.filter(d => d.cond).map(d => +d.date.slice(8) + '.' + +d.date.slice(5, 7));
    check('preflight: the hotel item names every free-cancellation date from the deadlines', condDates.every(d => all.includes(d)), condDates);
    check('preflight: the visa deadline (8.4), landing time (20:20) and take-off (11:40, AI140) match the flights and deadlines',
      all.includes('הדד־ליין הרשמי: 8.4') && G.DEADLINES.some(d => d.date === '2027-04-08') && all.includes('20:20') && G.FLIGHTS[0].arr.endsWith('20:20') && /11:40, Air India AI140/.test(all));
    for (const t of ['2026-12-04', '2027-03-12', '2027-04-05', '2027-04-11']) {
      const home = await open('index.html?today=' + t, () => ({ sub: [...document.querySelectorAll('#trip-status a[href*="#preflight"] small')].map(s => s.textContent).join(),
        next: [...document.querySelectorAll('#trip-status a[href*="#deadlines"]')].map(a => [a.querySelector('b').textContent, a.querySelector('small').textContent]) }));
      const pack = await open('pack.html?today=' + t + '#deadlines', () => ({ dl: [...document.querySelectorAll('#deadlines li')].map(l => [l.querySelector('.tx').firstChild.textContent, l.querySelector('.dt small').textContent]),
        now: [...document.querySelectorAll('.pf-phase.now h3')].map(h => h.id), note: document.querySelector('#deadlines').parentNode.textContent }));
      const [yy, mm, dd] = t.split('-').map(Number);
      check(`${t}: pack.html says a preview date is active (as the home card and trip mode do)`, pack.note.includes('תצוגה מקדימה לתאריך ' + dd + '.' + mm + '.' + yy));
      // the countdown on the deadlines list is the one the home card shows, for the same (preview) date
      const wrong = G.DEADLINES.map((d, i) => { const n = S.diffDays(t, d.date), want = n < 0 ? 'עבר' : n === 0 ? 'היום' : n === 1 ? 'מחר' : 'בעוד ' + n + ' ימים'; return pack.dl[i] && pack.dl[i][1].includes(want) ? null : [d.date, pack.dl[i] && pack.dl[i][1], want]; }).filter(Boolean);
      check(`${t}: the deadlines list on pack.html counts down from the same date as the home card`, !wrong.length, wrong);
      // (startsWith: an outside link also carries the screen-reader "new window" hint)
      const mism = home.next.filter(([txt, sub]) => { const row = pack.dl.find(r => r[0].startsWith(txt)); const m = /בעוד \d+ ימים|היום|מחר/.exec(sub); return !row || !m || !row[1].includes(m[0]); });
      check(`${t}: every deadline on the home card shows the same countdown on pack.html`, home.next.length > 0 && !mism.length, mism);
      const nowPhase = PF.find(p => t >= p.from && t <= p.to);
      check(`${t}: preflight marks the phase that contains the date as "now"`, nowPhase && pack.now.join() === 'pf-' + nowPhase.id, pack.now);
      check(`${t}: the home checklist link names the preflight phases exactly`, PF.every(p => home.sub.includes(p.t)), home.sub);
    }

    // ---------- 2b. "what is still open" names every lodging stage whose hotel is not chosen (base:1 in trip-data.js) ----------
    const openList = await open('index.html?today=2027-03-01', () => document.querySelector('#trip-status .ts-open').textContent);
    // each base place (no hotel chosen or booked yet) and the word the list uses for its area
    const AREA = { candolim: 'בצפון', palolem: 'בפאלולם', south: 'בדרום', delhiHotel: 'בדלהי' };
    const bases = Object.keys(G.P).filter(k => G.P[k].base);
    const unnamed = bases.filter(k => !AREA[k] || !openList.includes(AREA[k]));
    check('home "what is still open": names every base whose hotel is not chosen or booked (north, Palolem, south, Delhi)', bases.length > 0 && !unnamed.length, unnamed);

    // ---------- 3. vaccines: a fixed generic list, no personal health data, clinic is plain text ----------
    const vax = await open('pack.html?today=2027-03-01', () => {
      const v = document.getElementById('vaxBody');
      [...document.querySelectorAll('#preflightBody input[type=checkbox]')].forEach(c => c.click());
      return { inputs: v.querySelectorAll('input,select,textarea,button,[contenteditable]').length, items: [...v.querySelectorAll('li')].map(l => l.textContent),
        pfIds: [...document.querySelectorAll('#preflightBody input')].map(i => i.id), stored: Object.keys(localStorage).sort(), pf: localStorage.getItem('goa27_preflight') };
    });
    check('vaccines: no inputs or buttons in the vaccines list', vax.inputs === 0, vax.inputs);
    check('vaccines: the same four generic lines (routine, hepatitis A, typhoid, travel clinic)', vax.items.length === 4 && /שגרה/.test(vax.items[0]) && /צהבת A/.test(vax.items[1]) && /טיפוס/.test(vax.items[2]) && /מרפאת מטיילים/.test(vax.items[3]), vax.items);
    check('vaccines: the clinic appointment is plain text, not a checklist item', !vax.pfIds.some(i => /clinic|vax|vacc|health/i.test(i)) && !/clinic|vax|health/i.test(vax.pf || ''), vax.pfIds);
    check('vaccines: ticking the whole preflight list stores only arrangement ids', vax.stored.includes('goa27_preflight') && Object.keys(JSON.parse(vax.pf)).every(k => vax.pfIds.includes(k)), vax.stored);

    // ---------- 4. the vote demo is not linked from the home page ----------
    const homeVote = await open('index.html', () => document.querySelectorAll('a[href*="vote.html"]').length);
    check('home page: no link to the vote demo', homeVote === 0, homeVote);
    check('no page errors on any page opened above', !errs.length, errs);
  } finally {
    await b.close(); server.close();
  }
  console.log(`\n${passes} passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); server.close(); process.exit(2); });
