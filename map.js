/* Goa 2027 interactive map (map.html). A schematic SVG map, drawn offline from the coordinates already in
   trip-data.js (taken from the site's Google Maps links). No map tiles, no third-party scripts, no location access.
   Filters: area buttons and a day selector (?d=15). Tap or Enter on a point shows its details. */
(function () {
'use strict';
var G = window.GOA_TRIP, U = window.GOA_PLAN, S = window.GOA_STATUS;
if (!G || !U) return;
var el = U.el, link = U.link, P = G.P, NS = 'http://www.w3.org/2000/svg';
var mapKey = document.getElementById('mapKey'), hint = document.getElementById('labelHint');
var svg = document.getElementById('map'), info = document.getElementById('info'), cap = document.getElementById('mapCaption');
function s(tag, attrs) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); return n; }
function keep(href) { var m = /[?&]today=[\d-]+/.exec(location.search); if (!m) return href; var h = href.split('#'); return h[0] + (h[0].indexOf('?') < 0 ? '?' : '&') + m[0].slice(1) + (h[1] ? '#' + h[1] : ''); }

/* ---------- which days and which stage each place belongs to ---------- */
var days = {}, stage = {};
G.DAYS.forEach(function (x) { x.stops.forEach(function (st) { var k = st[0]; (days[k] = days[k] || []); if (days[k].indexOf(x.d) < 0) days[k].push(x.d); if (!stage[k]) stage[k] = x.stage; }); });
G.RAIN.forEach(function (a) { a.items.forEach(function (it) { if (it.p && !stage[it.p]) stage[it.p] = a.stage; }); });
var INLAND = { dudh: 1, spice: 1 };
// places recommended on the site but not on a planned day: area by position, colour of that stage
Object.keys(P).forEach(function (k) { var ll = P[k].ll; if (ll && !stage[k]) stage[k] = ll[0] > 15.45 ? 'north' : ll[0] < 15.07 ? 'palolem' : 'south'; });
function area(k) { return INLAND[k] ? 'inland' : stage[k]; }
var keys = Object.keys(P).filter(function (k) { return P[k].ll && stage[k]; });
var noLoc = Object.keys(P).filter(function (k) { return !P[k].ll && stage[k] && stage[k] !== 'home'; });

/* ---------- projection: equirectangular, 1 unit ≈ 111 m ---------- */
var lat0 = 15.3, kx = Math.cos(lat0 * Math.PI / 180);
var minLng = Math.min.apply(null, keys.map(function (k) { return P[k].ll[1]; }));
var maxLat = Math.max.apply(null, keys.map(function (k) { return P[k].ll[0]; }));
function xy(k) { var ll = P[k].ll; return [(ll[1] - minLng) * kx * 1000, (maxLat - ll[0]) * 1000]; }
function fit(list, pad) {
  var xs = list.map(function (k) { return xy(k)[0]; }), ys = list.map(function (k) { return xy(k)[1]; });
  var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
  var w = Math.max(x1 - x0, 12), h = Math.max(y1 - y0, 12), side = Math.max(w, h) * (1 + 2 * (pad || 0.08));
  // keep a margin of about 56 screen pixels on every side, so labels next to the edge still fit
  var W = svg.clientWidth || 340, m = Math.min(56, W / 5);
  side = side * W / (W - 2 * m);
  return [(x0 + x1) / 2 - side / 2, (y0 + y1) / 2 - side / 2, side, side];
}

var AREAS = [
  ['all', 'כל גואה', keys],
  ['north', 'צפון', keys.filter(function (k) { return area(k) === 'north'; })],
  ['palolem', 'פאלולם', keys.filter(function (k) { return area(k) === 'palolem'; })],
  ['south', 'דרום', keys.filter(function (k) { return area(k) === 'south'; })],
  ['inland', 'טיול יום: דודסאגר', keys.filter(function (k) { return area(k) === 'inland'; })]
];
var NAMES = { north: 'צפון גואה', palolem: 'פאלולם ואגונדה', south: 'סיום בדרום', inland: 'טיול יום: דודסאגר ותבלינים', delhi: 'דלהי', home: 'בית' };

/* ---------- drawing ---------- */
var view = fit(keys), dayNow = 0, sel = null, pts = {};
var gLine = s('g', { 'class': 'route' }), gPts = s('g', {});
svg.appendChild(gLine); svg.appendChild(gPts);
keys.forEach(function (k) {
  var p = xy(k), g = s('g', { 'class': 'pt', tabindex: '0', role: 'button', 'aria-label': P[k].n, 'data-k': k });
  g.style.setProperty('--c', G.STAGE[stage[k]].c);
  g.appendChild(s('circle', { 'class': 'hit', cx: p[0], cy: p[1] }));
  g.appendChild(s('circle', { 'class': 'dot', cx: p[0], cy: p[1] }));
  var t = s('text', { x: p[0], y: p[1] }); g.appendChild(t);
  var n = s('text', { 'class': 'num', x: p[0], y: p[1] }); g.appendChild(n);
  g.addEventListener('click', function () { select(k, true); });
  g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(k, true); } });
  gPts.appendChild(g); pts[k] = { g: g, t: t, n: n, p: p };
});

function paint() {
  svg.setAttribute('viewBox', view.join(' '));
  // sizes in screen pixels, whatever the zoom: px = map units per CSS pixel ("meet" keeps the larger ratio)
  var w = view[2], px = Math.max(view[2] / (svg.clientWidth || 340), view[3] / (svg.clientHeight || 340));
  var r = 6 * px, fs = 13 * px, labels = px < 0.75 || dayNow || keys.filter(function (k) { var p = pts[k].p; return p[0] >= view[0] && p[0] <= view[0] + view[2] && p[1] >= view[1] && p[1] <= view[1] + view[3]; }).length <= 14;
  var order = dayNow ? dayStops(dayNow) : [], hidden = 0;
  // every visible dot is occupied space, so a label never covers another point
  var placed = keys.filter(function (k) { return !dayNow || order.indexOf(k) >= 0; }).map(function (k) { var p = pts[k].p, d = (dayNow ? 10 : 7) * px; return [p[0] - d, p[1] - d, 2 * d, 2 * d]; });
  // the map's own controls are occupied too: zoom buttons (top left), "north" tag (top right), scale bar (bottom left)
  var V = view;
  placed.push([V[0], V[1], 64 * px, 116 * px], [V[0] + V[2] - 80 * px, V[1], 80 * px, 36 * px], [V[0], V[1] + V[3] - 34 * px, 150 * px, 34 * px]);
  // labels: try below, above, right and left of the point, inside the map; else no label
  // (the name is still in the details panel, the point's own name and the list under the map)
  function spot(x, y, wd) {
    var hd = fs * 1.15, g = r * 1.4 + 2 * px;
    var tries = [[x, y + g + fs * 0.85], [x, y - g - fs * 0.25], [x + g + wd / 2, y + fs * 0.35], [x - g - wd / 2, y + fs * 0.35]];
    for (var i = 0; i < tries.length; i++) {
      // a label above or below may slide sideways to stay inside the map
      if (i < 2) tries[i][0] = Math.min(Math.max(tries[i][0], V[0] + wd / 2 + 3 * px), V[0] + V[2] - wd / 2 - 3 * px);
      var b = [tries[i][0] - wd / 2 - 2 * px, tries[i][1] - fs * 0.9, wd + 4 * px, hd];
      if (b[0] < V[0] || b[1] < V[1] || b[0] + b[2] > V[0] + V[2] || b[1] + b[3] > V[1] + V[3]) continue;
      var hit = placed.some(function (q) { return b[0] < q[0] + q[2] && q[0] < b[0] + b[2] && b[1] < q[1] + q[3] && q[1] < b[1] + b[3]; });
      if (!hit) { placed.push(b); return tries[i]; }
    }
    return null;
  }
  // the selected point and the day's stops get their labels first
  var seq = keys.slice().sort(function (a, b) { function w(k) { return k === sel ? 0 : order.indexOf(k) >= 0 ? 1 + order.indexOf(k) : 99; } return w(a) - w(b); });
  seq.forEach(function (k) {
    var o = pts[k], idx = order.indexOf(k), inDay = !dayNow || idx >= 0;
    var dot = o.g.querySelector('.dot'), hit = o.g.querySelector('.hit');
    dot.setAttribute('r', (k === sel ? 1.5 : 1) * r * (dayNow && inDay ? 1.6 : 1));
    hit.setAttribute('r', 22 * px);
    o.g.classList.toggle('dim', !inDay); o.g.classList.toggle('sel', k === sel);
    var label = (labels && inDay) || k === sel ? (P[k].n.length > 26 ? P[k].n.slice(0, 24) + '…' : P[k].n) : '';
    // measure the real text width at this size, then find a free spot for it
    o.t.setAttribute('font-size', fs); o.t.setAttribute('stroke-width', 3 * px);
    o.t.textContent = label;
    var at = label ? spot(o.p[0], o.p[1], o.t.getComputedTextLength ? o.t.getComputedTextLength() : label.length * fs * 0.56) : null;
    if (!at) { o.t.textContent = ''; at = o.p; }
    o.t.setAttribute('x', at[0]); o.t.setAttribute('y', at[1]);
    var inView = o.p[0] >= view[0] && o.p[0] <= view[0] + view[2] && o.p[1] >= view[1] && o.p[1] <= view[1] + view[3];
    if (label && !o.t.textContent && inView) hidden++;
    o.n.textContent = idx >= 0 ? String(idx + 1) : ''; o.n.setAttribute('font-size', 11 * px); o.n.setAttribute('y', o.p[1] + 4 * px);
    // only points that can be seen and used are in the Tab order; in a day, the name says the stop number
    o.g.setAttribute('tabindex', inDay && inView ? '0' : '-1');
    o.g.setAttribute('aria-label', (idx >= 0 ? (idx + 1) + '. ' : '') + P[k].n);
  });
  hint.textContent = hidden && !dayNow ? 'חלק מהשמות לא מוצגים כי הנקודות צפופות: לוחצים על נקודה או על ＋ כדי לראות עוד.' : '';
  gLine.replaceChildren();
  if (order.length > 1) gLine.appendChild(s('polyline', { points: order.map(function (k) { return xy(k).join(','); }).join(' '), 'stroke-width': 2.5 * px, 'stroke-dasharray': (6 * px) + ' ' + (4 * px) }));
  // Tab order follows the route: the day's stops go last in the drawing, in stop order
  order.forEach(function (k) { gPts.appendChild(pts[k].g); });
  // scale bar: 1 or 5 or 10 km
  var km = w * 0.111 > 30 ? 10 : w * 0.111 > 8 ? 5 : 1, len = km / 0.111;
  var sb = s('g', { 'class': 'scale' });
  var y = view[1] + view[3] * 0.96, x = view[0] + view[2] * 0.04;
  sb.appendChild(s('line', { x1: x, y1: y, x2: x + len, y2: y, 'stroke-width': 2 * px }));
  var tx = s('text', { x: x, y: y - 5 * px, 'font-size': 12 * px }); tx.textContent = km + ' ק״מ (קו אווירי)'; sb.appendChild(tx);
  gLine.appendChild(sb);
}

function dayStops(d) {
  var x = G.DAYS.filter(function (y) { return y.d === d; })[0], out = [];
  x.stops.forEach(function (st) { if (P[st[0]].ll && out[out.length - 1] !== st[0]) out.push(st[0]); });
  return out;
}

/* ---------- details panel ---------- */
function isRain(k) { return G.RAIN.some(function (a) { return a.items.some(function (it) { return it.p === k; }); }); }
function select(k, focusInfo) {
  sel = k; paint();
  var p = P[k];
  info.replaceChildren();
  var h = el('h2', '', ''); if (p.u) h.appendChild(link(p.u, p.n)); else h.textContent = p.n; info.appendChild(h);
  info.appendChild(el('p', 'sub', NAMES[area(k)] || ''));
  var ds = days[k] || [];
  if (ds.length) {
    var pd = el('p', 'info-days', 'בימים: ');
    ds.forEach(function (d, i) { if (i) pd.appendChild(document.createTextNode(' · ')); pd.appendChild(link(keep('day.html?d=' + d), d + '.4')); });
    info.appendChild(pd);
  } else info.appendChild(el('p', 'info-days', isRain(k) ? 'חלופה ליום גשם או חום (לא בתוכנית של יום מסוים)' : 'מההמלצות באתר, לא בתוכנית של יום מסוים'));
  var b = el('div', 'btnrow');
  b.appendChild(link(G.mapUrl(k), '🗺️ פתיחה בגוגל מפות', 'b'));
  info.appendChild(b);
  info.hidden = false;
  if (focusInfo) info.focus({ preventScroll: false });
  try { history.replaceState(null, '', location.pathname + query()); } catch (e) {}
}
function query() { var q = []; if (dayNow) q.push('d=' + dayNow); if (sel) q.push('p=' + sel); var m = /[?&](today=[\d-]+)/.exec(location.search); if (m) q.push(m[1]); return q.length ? '?' + q.join('&') : ''; }

/* ---------- controls ---------- */
var areaBox = document.getElementById('areaBtns'), areaBtns = {};
AREAS.forEach(function (a) {
  var bt = el('button', '', a[1]); bt.type = 'button'; bt.setAttribute('aria-pressed', 'false');
  bt.addEventListener('click', function () { setArea(a[0]); });
  areaBox.appendChild(bt); areaBtns[a[0]] = bt;
});
function setArea(id) {
  var a = AREAS.filter(function (x) { return x[0] === id; })[0];
  view = fit(a[2]); setDay(0, true);
  Object.keys(areaBtns).forEach(function (k) { areaBtns[k].setAttribute('aria-pressed', k === id ? 'true' : 'false'); });
  cap.textContent = a[1] + ': ' + a[2].length + ' מקומות';
  paint();
}
var daySel = document.getElementById('daySel');
daySel.appendChild(el('option', '', 'כל הימים')).value = '0';
G.DAYS.forEach(function (x) { if (dayStops(x.d).length) { var o = el('option', '', x.d + '.4 · ' + x.t); o.value = x.d; daySel.appendChild(o); } });
daySel.addEventListener('change', function () { setDay(+daySel.value); });
function setDay(d, quiet) {
  dayNow = d; daySel.value = String(d);
  if (quiet) return;
  Object.keys(areaBtns).forEach(function (k) { areaBtns[k].setAttribute('aria-pressed', 'false'); });
  if (d) {
    var st = dayStops(d), x = G.DAYS.filter(function (y) { return y.d === d; })[0];
    view = fit(st, st.length > 1 ? 0.08 : 2);
    var skipped = x.stops.filter(function (t) { return !P[t[0]].ll; }).map(function (t) { return P[t[0]].n; }).filter(function (n, i, all) { return all.indexOf(n) === i; });
    cap.textContent = d + '.4: ' + st.length + ' עצירות על המפה, לפי הסדר' + (skipped.length ? '. בלי מיקום באתר: ' + skipped.join(', ') : '');
    // numbered key: every stop's name, even where the map is too crowded for a label
    mapKey.replaceChildren();
    st.forEach(function (k) { var li = el('li'), bt = el('button', '', P[k].n); bt.type = 'button'; bt.addEventListener('click', function () { select(k, true); }); li.appendChild(bt); mapKey.appendChild(li); });
    mapKey.hidden = false;
  } else { view = fit(keys); cap.textContent = 'כל המקומות בטיול: ' + keys.length; }
  if (!d) { mapKey.hidden = true; mapKey.replaceChildren(); }
  paint();
  try { history.replaceState(null, '', location.pathname + query()); } catch (e) {}
}
function zoom(f) {
  // zoom around the selected point, else around the points that are in view now
  var c = sel ? xy(sel) : null;
  if (!c) {
    var vis = keys.filter(function (k) { var p = xy(k); return !pts[k].g.classList.contains('dim') && p[0] >= view[0] && p[0] <= view[0] + view[2] && p[1] >= view[1] && p[1] <= view[1] + view[3]; });
    c = vis.length ? [vis.reduce(function (s, k) { return s + xy(k)[0]; }, 0) / vis.length, vis.reduce(function (s, k) { return s + xy(k)[1]; }, 0) / vis.length] : [view[0] + view[2] / 2, view[1] + view[3] / 2];
  }
  var w = Math.min(Math.max(view[2] * f, 8), 900);
  view = [c[0] - w / 2, c[1] - w / 2, w, w]; paint();
}
document.getElementById('zoomIn').addEventListener('click', function () { zoom(0.6); });
document.getElementById('zoomOut').addEventListener('click', function () { zoom(1.6); });

/* ---------- list of all places (an accessible alternative to the map) ---------- */
var listBox = document.getElementById('placeList'); listBox.replaceChildren();
document.querySelector('.zoom').hidden = false;
['north', 'palolem', 'inland', 'south'].forEach(function (a) {
  var ks = keys.filter(function (k) { return area(k) === a; });
  if (!ks.length) return;
  listBox.appendChild(el('h3', 'pl-h', NAMES[a]));
  var ul = el('ul', 'pl');
  ks.forEach(function (k) {
    var li = el('li'), bt = el('button', '', P[k].n); bt.type = 'button'; bt.style.setProperty('--c', G.STAGE[stage[k]].c);
    bt.addEventListener('click', function () { if (dayNow && dayStops(dayNow).indexOf(k) < 0) setDay(0); select(k, false); svg.scrollIntoView({ block: 'nearest' }); info.focus({ preventScroll: true }); });
    li.appendChild(bt); ul.appendChild(li);
  });
  listBox.appendChild(ul);
});
if (noLoc.length) {
  listBox.appendChild(el('h3', 'pl-h', 'בלי מיקום מדויק באתר'));
  var ul2 = el('ul', 'pl nol');
  noLoc.forEach(function (k) { var li = el('li'); li.appendChild(link(G.mapUrl(k), P[k].n + ' ↗')); ul2.appendChild(li); });
  listBox.appendChild(ul2);
}

/* ---------- start ---------- */
info.hidden = true;
var qd = /[?&]d=(\d{1,2})/.exec(location.search), qp = /[?&]p=(\w+)/.exec(location.search);
var startDay = qd && G.DAYS.some(function (x) { return x.d === +qd[1] && dayStops(x.d).length; }) ? +qd[1] : 0;
if (startDay) setDay(startDay); else setArea('all');
if (qp && pts[qp[1]]) select(qp[1], false);
var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(paint, 120); });
window.GOA_MAP = { keys: keys, xy: xy, dayStops: dayStops };
})();
