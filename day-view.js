/* Goa 2027: one day of the trip as a readable agenda. Shared by day.html (itinerary) and trip.html (trip mode).
   Renders trip-data.js only: stops in order, known travel times (✅) or "not checked" (❓), flights, what to bring,
   the rain plan and notes. No storage, no network (map links open Google Maps only when tapped). */
(function () {
'use strict';
var G = window.GOA_TRIP, U = window.GOA_PLAN;
if (!G || !U) return;
var el = U.el, link = U.link, P = G.P;
var MONTH = 'אפריל';

function keep(href) { var m = /[?&]today=[\d-]+/.exec(location.search); if (!m) return href; var h = href.split('#'); return h[0] + (h[0].indexOf('?') < 0 ? '?' : '&') + m[0].slice(1) + (h[1] ? '#' + h[1] : ''); }
function wd(d) { return G.WD[new Date(2027, 3, d).getDay()]; }
function flightsOn(d) { return G.FLIGHTS.filter(function (f) { return +f.dep.split('.')[0] === d || +f.arr.split('.')[0] === d; }); }
function find(d) { for (var i = 0; i < G.DAYS.length; i++) if (G.DAYS[i].d === d) return G.DAYS[i]; return null; }

function legText(a, b) {
  if (G.isFlight(a, b)) return '✈️ טיסה';
  if ((a === 'palolem' && b === 'palbeach') || (a === 'palbeach' && b === 'palolem')) return '🚶 בתוך פאלולם';
  if (G.boatLeg(a, b)) return '⛵ בסירה · משך השייט לא נבדק';
  var k = G.known(a, b);
  if (k) return '🚐 ' + k.t + ' ✅';
  return '🚐 ❓ זמן נסיעה לא נבדק' + (P[a].base || P[b].base ? ' (המלון טרם נבחר)' : '');
}

// opts: {heading:'h2'|'h3', compact:bool}
function render(x, opts) {
  opts = opts || {};
  var st = G.STAGE[x.stage], card = el('article', 'agenda');
  card.style.setProperty('--c', st.c);
  card.setAttribute('aria-labelledby', 'ag' + x.d);

  var head = el('div', 'ag-head');
  var date = el('div', 'ag-date'); date.appendChild(el('b', '', String(x.d))); date.appendChild(el('span', '', MONTH)); date.appendChild(el('span', '', 'יום ' + wd(x.d)));
  head.appendChild(date);
  var ht = el('div', 'ag-ht');
  var h = el(opts.heading || 'h2', '', x.t); h.id = 'ag' + x.d;
  if (x.fixed) h.appendChild(el('span', 'fixed', 'קבוע'));
  ht.appendChild(h);
  ht.appendChild(el('p', 'ag-sub', st.n + ' · לינה: ' + x.night));
  head.appendChild(ht);
  card.appendChild(head);

  var fl = flightsOn(x.d);
  if (fl.length) {
    var fb = el('ul', 'ag-flights'); fb.setAttribute('aria-label', 'טיסות היום');
    fl.forEach(function (f) {
      // each time stands on its own, so it never runs into a terminal number or a code in brackets
      var li = el('li', '', '✈️ ' + f.code + ' · המראה ');
      li.appendChild(el('b', '', f.dep.split('·')[1].trim())); li.appendChild(document.createTextNode(' מ' + P[f.from].n + ' ← נחיתה '));
      li.appendChild(el('b', '', f.arr.split('·')[1].trim())); li.appendChild(document.createTextNode(' ב' + P[f.to].n + (f.note ? ' · ' + f.note : '')));
      fb.appendChild(li);
    });
    card.appendChild(fb);
  }
  if (x.bring && x.bring.length) {
    var br = el('p', 'ag-bring'); br.appendChild(el('b', '', '🎒 לא לשכוח היום: '));
    br.appendChild(document.createTextNode(x.bring.map(function (b) { return G.BRING[b]; }).join(' · ')));
    card.appendChild(br);
  }

  var ol = el('ol', 'ag-stops'), prev = null, seen = {};
  x.stops.forEach(function (s, i) {
    var k = s[0], p = P[k];
    var li = el('li', 'ag-stop' + (s[3] ? ' opt' : ''));
    if (prev && prev !== k) li.appendChild(el('p', 'ag-leg', legText(prev, k)));
    li.appendChild(el('span', 'ag-tm', s[1] || ''));
    var main = el('div', 'ag-main'), line = el('div', 'ag-name');
    var nm = (seen[k] && p.sn) ? p.sn : p.n; seen[k] = 1;
    if (p.u) line.appendChild(link(p.u, nm)); else line.appendChild(el('span', '', nm));
    var stc = G.stopStatus(x, s), chip = el('span', 'st-chip st-' + stc, G.STATUS[stc].i + ' ' + G.STATUS[stc].t);
    line.appendChild(chip);
    if (s[3]) line.appendChild(el('span', 'opt-tag', 'רשות'));
    main.appendChild(line);
    if (s[2]) main.appendChild(el('p', 'ag-note', s[2]));
    var m = link(G.mapUrl(k), '🗺️', 'ag-map'); m.setAttribute('aria-label', 'פתיחה בגוגל מפות: ' + p.n);
    li.appendChild(main); li.appendChild(m);
    ol.appendChild(li); prev = k;
  });
  card.appendChild(ol);

  var acts = el('div', 'ag-acts');
  G.dayRoute(x).forEach(function (r, i, all) {
    var a = link(r.url, '🧭 ניווט ביום הזה בגוגל מפות' + (all.length > 1 ? ' (' + (i + 1) + ')' : ''), 'ag-btn');
    acts.appendChild(a);
  });
  var hasPlace = x.stops.some(function (s) { return P[s[0]].ll; });
  if (hasPlace) acts.appendChild(link(keep('map.html?d=' + x.d), '📌 במפה של האתר', 'ag-btn'));
  acts.appendChild(link(keep('route.html#d' + x.d), '🧾 בכרטיס המסלול', 'ag-btn'));
  card.appendChild(acts);

  if (x.rain && x.rain.length) {
    var rd = el('details', 'rain');
    rd.appendChild(el('summary', '', '☔ אם יורד גשם או חם מדי'));
    var ru = el('ul'); x.rain.forEach(function (r) { ru.appendChild(el('li', '', r)); }); rd.appendChild(ru);
    card.appendChild(rd);
  }
  if (x.notes && x.notes.length) {
    var nu = el('ul', 'ag-notes'); x.notes.forEach(function (n) { nu.appendChild(el('li', '', '💡 ' + n)); }); card.appendChild(nu);
  }
  return card;
}

// the key for the status chips, shown above the day cards
function legend() {
  var d = el('details', 'st-legend'), ul = el('ul');
  d.appendChild(el('summary', '', 'מה הסימונים אומרים'));
  [['idea', 'הצעה מהאתר. לא הוזמן, אפשר לשנות.'], ['fixed', 'התאריך קבוע בתוכנית (למשל ליל הסדר). זה לא אומר שהוזמן.'],
   ['flight', 'שעה מלוח הטיסות שבאתר. האתר לא מציין אם הכרטיסים כבר נקנו.'], ['open', 'מלון שעוד לא נבחר או לא הוזמן.']]
    .forEach(function (r) { var li = el('li'); li.appendChild(el('span', 'st-chip st-' + r[0], G.STATUS[r[0]].i + ' ' + G.STATUS[r[0]].t)); li.appendChild(document.createTextNode(' ' + r[1])); ul.appendChild(li); });
  ul.appendChild(el('li', 'st-none', 'מוזמן: אף פריט עוד לא מסומן באתר כמוזמן או משולם.'));
  d.appendChild(ul);
  return d;
}

window.GOA_DAY = { legend: legend, render: render, find: find, wd: wd, flightsOn: flightsOn, keep: keep };
})();
