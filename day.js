/* Goa 2027 itinerary (day.html): one day at a time. ?d=15 or #d15 picks a day; otherwise today during the trip,
   or the first day before it. Prev/next buttons and the day strip move between days. */
(function () {
'use strict';
var G = window.GOA_TRIP, U = window.GOA_PLAN, S = window.GOA_STATUS, D = window.GOA_DAY;
if (!G || !U || !S || !D) return;
var el = U.el;
var strip = document.getElementById('dayStrip'), box = document.getElementById('dayBox'), pos = document.getElementById('dayPos');
box.parentNode.insertBefore(D.legend(), box);   // what idea / fixed / flight / open mean
var prevB = document.getElementById('prevDay'), nextB = document.getElementById('nextDay');
document.getElementById('pager').hidden = false;
var st = S.status(S.today()), list = G.DAYS.map(function (x) { return x.d; });

function pick() {
  var m = /[?&]d=(\d{1,2})/.exec(location.search) || /^#d(\d{1,2})$/.exec(location.hash);
  if (m && list.indexOf(+m[1]) >= 0) return +m[1];
  return st.day ? st.day.d : list[0];
}
var links = {};
G.DAYS.forEach(function (x) {
  var a = el('a'); a.href = '#d' + x.d; a.style.setProperty('--c', G.STAGE[x.stage].c);
  a.appendChild(document.createTextNode(x.d + '.4')); a.appendChild(el('small', '', D.wd(x.d)));
  a.setAttribute('aria-label', x.d + '.4, יום ' + D.wd(x.d) + ': ' + x.t + (st.day && st.day.d === x.d ? ' (היום)' : ''));
  if (st.day && st.day.d === x.d) a.appendChild(el('small', 'today', 'היום'));
  a.addEventListener('click', function (e) { e.preventDefault(); show(x.d, 'heading'); });
  strip.appendChild(a); links[x.d] = a;
});

function show(d, focus) {
  var x = D.find(d), i = list.indexOf(d);
  box.replaceChildren(D.render(x, { heading: 'h2' }));
  Object.keys(links).forEach(function (k) { var on = +k === d; links[k].classList.toggle('on', on); if (on) links[k].setAttribute('aria-current', 'date'); else links[k].removeAttribute('aria-current'); });
  strip.scrollLeft += links[d].getBoundingClientRect().left - strip.getBoundingClientRect().left - strip.clientWidth / 2 + links[d].offsetWidth / 2;
  pos.textContent = 'יום ' + (i + 1) + ' מתוך ' + list.length + (st.day && st.day.d === d ? ' · היום' : '');
  prevB.disabled = i === 0; nextB.disabled = i === list.length - 1;
  try { history.replaceState(null, '', location.pathname + location.search.replace(/([?&])d=\d{1,2}&?/, '$1').replace(/[?&]$/, '') + '#d' + d); } catch (e) {}
  if (focus) {
    box.firstChild.scrollIntoView({ block: 'start' });
    if (focus === 'heading') { var h = box.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
    else if (document.activeElement && document.activeElement.disabled) (prevB.disabled ? nextB : prevB).focus();
  }
  U.markExt(box);
  cur = d;
}
var cur = pick();
prevB.addEventListener('click', function () { var i = list.indexOf(cur); if (i > 0) show(list[i - 1], true); });
nextB.addEventListener('click', function () { var i = list.indexOf(cur); if (i < list.length - 1) show(list[i + 1], true); });
window.addEventListener('hashchange', function () { var m = /^#d(\d{1,2})$/.exec(location.hash); if (m && list.indexOf(+m[1]) >= 0 && +m[1] !== cur) show(+m[1], false); });
show(cur, false);
})();
