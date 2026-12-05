/* Goa 2027 home page: "where are we and what's next" card (#trip-status in index.html).
   Built from trip-data.js and trip-status.js only. No storage, no network. Preview a date with ?today=2027-04-15. */
(function () {
'use strict';
function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
function a(href, cls, txt) { var n = el('a', cls, txt); n.href = href; return n; }
function fmt(iso) { var p = iso.split('-'); return +p[2] + '.' + +p[1] + '.' + p[0]; }
// keep ?today= on internal links so a preview stays consistent across pages
function keep(href) { var m = /[?&]today=[\d-]+/.exec(location.search); if (!m) return href; var h = href.split('#'); return h[0] + (h[0].indexOf('?') < 0 ? '?' : '&') + m[0].slice(1) + (h[1] ? '#' + h[1] : ''); }

function render() {
  var G = window.GOA_TRIP, S = window.GOA_STATUS, box = document.getElementById('trip-status');
  if (!G || !S || !box) return;
  var st = S.status(S.today()), body = box.querySelector('.ts-body');
  body.replaceChildren();

  // 1. the headline: countdown, trip day, or home again
  var big = el('p', 'ts-big');
  if (st.phase === 'plan' || st.phase === 'soon') {
    big.appendChild(el('b', '', st.daysToGo === 1 ? 'מחר' : 'עוד ' + st.daysToGo + ' ימים'));
    big.appendChild(document.createTextNode((st.daysToGo === 1 ? ' ההמראה' : ' להמראה') + ' מנתב״ג (12.4.2027)'));
  } else if (st.phase === 'trip') {
    big.appendChild(el('b', '', 'יום ' + st.tripDay + ' מתוך ' + st.tripDays));
    big.appendChild(document.createTextNode(' · ' + (st.day ? st.day.t : '')));
  } else {
    big.appendChild(el('b', '', 'חזרנו הביתה'));
    big.appendChild(document.createTextNode(' · הטיול הסתיים ב־28.4.2027'));
  }
  body.appendChild(big);

  // 2. phase track
  var steps = [['plan', 'תכנון'], ['soon', 'החודש האחרון'], ['trip', 'בטיול'], ['after', 'אחרי']];
  var track = el('ol', 'ts-track'); track.setAttribute('aria-label', 'שלב הטיול');
  var reached = true;
  steps.forEach(function (s) {
    var li = el('li', '', s[1]);
    if (s[0] === st.phase) { li.className = 'on'; li.setAttribute('aria-current', 'step'); reached = false; }
    else if (reached) { li.className = 'done'; li.textContent = '✓ ' + s[1]; }
    track.appendChild(li);
  });
  body.appendChild(track);

  // 3. the next step(s)
  body.appendChild(el('h3', 'ts-h', st.phase === 'trip' ? 'היום' : 'הצעד הבא'));
  var ul = el('ul', 'ts-next');
  function item(icon, txt, href, sub) {
    var li = el('li'), link = a(keep(href), 'ts-go');
    link.appendChild(el('span', 'ts-i', icon)).setAttribute('aria-hidden', 'true');
    var t = el('span', 'ts-t'); t.appendChild(el('b', '', txt)); if (sub) t.appendChild(el('small', '', sub));
    link.appendChild(t); li.appendChild(link); ul.appendChild(li);
  }
  if (st.phase === 'trip' && st.day) {
    var first = st.day.stops.filter(function (s) { return s[1]; })[0];
    item('📱', 'מצב טיול: מה עושים היום', 'trip.html', first ? 'מתחילים: ' + first[1] + ' · ' + G.P[first[0]].n : 'לינה: ' + st.day.night);
    if (st.day.stops.some(function (s) { return G.P[s[0]].ll; })) item('🗺️', 'המפה של היום', 'map.html?d=' + st.day.d);
  } else if (st.phase === 'after') {
    item('📸', 'לגלריה', 'gallery.html');
  } else {
    st.next.forEach(function (d) {
      var n = S.diffDays(st.today, d.date);
      item('⏳', d.t, 'pack.html#deadlines',
        fmt(d.date) + (d.approx ? ' (בערך)' : '') + ' · ' + (n === 0 ? 'היום' : n === 1 ? 'מחר' : 'בעוד ' + n + ' ימים') + (d.cond ? ' · רק אם האפשרות תיבחר' : ''));
    });
    if (st.phase === 'plan') item('📝', 'למלא את השאלון האישי', '#personal-questionnaires', 'כל משפחה, וגם הילדים');
    item('✅', 'צ׳ק־ליסט לפני הטיסה', 'pack.html#preflight', 'לפי זמנים: עד חודשיים לפני, חודשיים עד שבוע לפני, השבוע האחרון, יום הטיסה');
  }
  body.appendChild(ul);

  // 4. what is still open (only what the site itself marks as not decided yet)
  if (st.phase !== 'after') {
    var open = el('details', 'ts-open');
    open.appendChild(el('summary', '', 'מה עוד פתוח'));
    var ol = el('ul');
    ['המלונות בצפון, בפאלולם ובסיום בדרום טרם נבחרו', 'המלון בדלהי טרם הוזמן', 'הרישום לליל הסדר בחב״ד פאלולם טרם נפתח', 'תאריכי Spirit of Goa Festival 2027 טרם פורסמו', 'זמני נסיעה שמסומנים ❓ במסלול לא נבדקו']
      .forEach(function (t) { ol.appendChild(el('li', '', t)); });
    // everything else on the route is still an idea (same rule as the day cards)
    var ideas = 0, opt = 0, hasRule = !!G.stopStatus;   // guard: an old cached trip-data.js has no status rule
    if (hasRule) G.DAYS.forEach(function (x) { x.stops.forEach(function (s) { if (G.stopStatus(x, s) === 'idea') { ideas++; if (s[3]) opt++; } }); });
    if (hasRule) ol.appendChild(el('li', '', 'במסלול היומי ' + ideas + ' עצירות הן רעיון בלבד (מתוכן ' + opt + ' רשות), עד שיוחלט עליהן'));
    open.appendChild(ol);
    body.appendChild(open);
    // closed: what the plan already fixes, built from trip-data.js. Fixed is not booked: the site says nothing was booked.
    if (hasRule) {
    var cl = el('details', 'ts-closed');
    cl.appendChild(el('summary', '', 'מה כבר קבוע בתוכנית'));
    cl.appendChild(el('p', 'ts-note', 'קבוע בתוכנית זה לא בהכרח הוזמן: האתר לא מסמן טיסות, מלונות או רישום כמוזמנים או משולמים.'));
    var cu = el('ul');
    cu.appendChild(el('li', '', '📅 תאריכי הטיול: ' + fmt(S.START) + ' עד ' + fmt(S.END)));
    G.FLIGHTS.forEach(function (f) { cu.appendChild(el('li', '', '✈️ ' + f.code + ' · לפי לוח הטיסות: המראה ' + f.dep.replace(' · ', ' ב־') + ' · ' + G.P[f.from].n + ' ← ' + G.P[f.to].n)); });
    G.DAYS.forEach(function (x) {
      x.stops.forEach(function (s) { if (G.stopStatus(x, s) === 'fixed') cu.appendChild(el('li', '', '📅 ' + x.d + '.4 · ' + x.t + ': ' + G.P[s[0]].n + ' (רק התאריך קבוע' + (s[2] ? '. ' + s[2] : '') + ')')); });
    });
    cl.appendChild(cu);
    body.appendChild(cl);
    }
  }
  if (/[?&]today=/.test(location.search)) body.appendChild(el('p', 'ts-preview', 'תצוגה מקדימה לתאריך ' + fmt(st.today)));
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
})();
