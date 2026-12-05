/* Goa 2027 trip mode (trip.html): today's agenda big and simple, tomorrow's preview, quick actions.
   Before the trip it shows a preview of a chosen day; after the trip, a short note.
   The only thing saved is the "big text" display preference, in this browser. No location, no network. */
(function () {
'use strict';
var G = window.GOA_TRIP, U = window.GOA_PLAN, S = window.GOA_STATUS, D = window.GOA_DAY;
if (!G || !U || !S || !D) return;
var el = U.el, link = U.link;
var st = S.status(S.today()), list = G.DAYS.map(function (x) { return x.d; });
var line = document.getElementById('tripLine'), prev = document.getElementById('previewBox');
var todayBox = document.getElementById('todayBox'), tomBox = document.getElementById('tomBox'), quick = document.getElementById('quick');
todayBox.parentNode.insertBefore(D.legend(), todayBox.nextSibling);   // what the status chips mean, after today's card

// big text toggle
var KEY = 'goa27_bigtext', big = document.getElementById('bigText');
function setBig(on) { document.documentElement.classList.toggle('bigtext', on); big.setAttribute('aria-pressed', on ? 'true' : 'false'); }
try { setBig(localStorage.getItem(KEY) === '1'); } catch (e) { setBig(false); }
big.addEventListener('click', function () { var on = big.getAttribute('aria-pressed') !== 'true'; setBig(on); try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} });

function fmt(iso) { var p = iso.split('-'); return +p[2] + '.' + +p[1] + '.' + p[0]; }

function draw(d) {
  var x = D.find(d), i = list.indexOf(d), t = list[i + 1] ? D.find(list[i + 1]) : null;
  todayBox.replaceChildren(D.render(x, { heading: 'h3' }));
  document.getElementById('todayH').textContent = st.phase === 'trip' ? 'היום · ' + d + '.4' : 'יום ' + d + '.4 (תצוגה מקדימה)';

  // tomorrow: what to get ready tonight
  var tomSec = document.getElementById('tomSec');
  tomSec.hidden = !t;
  if (t) {
    var c = el('div', 'tom'); c.style.setProperty('--c', G.STAGE[t.stage].c);
    c.appendChild(el('p', 'tom-t', t.d + '.4 · יום ' + D.wd(t.d) + ' · ' + t.t));
    var first = t.stops.filter(function (s) { return s[1]; })[0];
    if (first) c.appendChild(el('p', '', '⏰ מתחילים: ' + first[1] + ' · ' + G.P[first[0]].n));
    c.appendChild(el('p', '', '🛏️ לינה: ' + t.night));
    if (t.bring && t.bring.length) c.appendChild(el('p', '', '🎒 להכין בערב: ' + t.bring.map(function (b) { return G.BRING[b]; }).join(' · ')));
    D.flightsOn(t.d).forEach(function (f) {
      var tm = function (s) { return s.split(' · ')[1]; };
      if (+f.dep.split('.')[0] === t.d) c.appendChild(el('p', '', '✈️ ' + f.code + ' · המראה ' + tm(f.dep) + ' · ' + f.note));
      else c.appendChild(el('p', '', '🛬 ' + f.code + ' · נחיתה ב־' + tm(f.arr) + ', בטיסה שממריאה הערב'));
    });
    c.appendChild(link(D.keep('day.html?d=' + t.d), 'לכל היום של מחר ←', 'ag-btn'));
    tomBox.replaceChildren(c);
  }

  // quick actions for this day
  quick.replaceChildren();
  function q(href, icon, txt) { var a = link(href, ''); a.appendChild(el('span', '', icon)).setAttribute('aria-hidden', 'true'); a.appendChild(document.createTextNode(txt)); quick.appendChild(a); }
  var r = G.dayRoute(x)[0];
  if (r) q(r.url, '🧭', 'ניווט היום');
  if (x.stops.some(function (s) { return G.P[s[0]].ll; })) q(D.keep('map.html?d=' + d), '📌', 'המפה של היום');
  q(D.keep('day.html?d=' + d), '📅', 'סדר יום');
  q('pack.html', '🎒', 'ציוד');
  q('route.html#rain', '☔', 'תוכנית גשם');
  U.markExt(document);
}

if (st.phase === 'trip') {
  line.textContent = 'יום ' + st.tripDay + ' מתוך ' + st.tripDays + ' · ' + st.day.t;
  draw(st.day.d);
} else {
  // outside the trip: say so plainly, and let people preview any day
  line.textContent = st.phase === 'after' ? 'הטיול הסתיים ב־28.4.2027. אפשר עדיין לעיין בימים.'
    : 'הטיול עוד לא התחיל: ' + (st.daysToGo === 1 ? 'ההמראה מחר.' : 'עוד ' + st.daysToGo + ' ימים להמראה.') + ' בזמן הטיול הדף הזה יפתח ישר על היום הנוכחי. בינתיים אפשר לראות איך זה ייראה:';
  var lab = el('label', 'daysel', 'תצוגה מקדימה של יום: '), sel = el('select'); sel.id = 'previewDay';
  G.DAYS.forEach(function (x) { var o = el('option', '', x.d + '.4 · ' + x.t); o.value = x.d; sel.appendChild(o); });
  lab.appendChild(sel); prev.appendChild(lab);
  sel.addEventListener('change', function () { draw(+sel.value); });
  draw(list[0]);
}
if (/[?&]today=/.test(location.search)) prev.appendChild(el('p', 'sub', 'תאריך מדומה לבדיקה: ' + fmt(st.today)));
})();
