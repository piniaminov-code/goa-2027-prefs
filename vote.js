/* Goa 2027 family vote: LOCAL MOCK ONLY. Choices live only in this browser (localStorage);
   nothing is sent anywhere. Families are obvious placeholders, not real people. */
(function () {
'use strict';
var T = window.GOA_TRIP || {};
var P = T.P || {};
function pn(key, fallback) { return (P[key] && P[key].n) || fallback; }

var FAMILIES = [
  { id: 'a', n: 'משפחה א׳ (דוגמה)' },
  { id: 'b', n: 'משפחה ב׳ (דוגמה)' },
  { id: 'c', n: 'משפחה ג׳ (דוגמה)' }
];

var QUESTIONS = [
  { id: 'dolphins', days: [15, 23], t: 'שייט דולפינים: מתי?',
    src: 'מהמסלול, 23.4: "אם השייט כבר נעשה בצפון ב־15.4, היום הזה פנוי לחוף."',
    opts: [
      { id: 'north', t: 'בצפון ב־15.4 (מ' + pn('sinq', 'חוף סינקרים') + ')' },
      { id: 'south', t: 'בדרום ב־23.4 (' + pn('mobordol', 'שייט דולפינים ממובור') + ')' },
      { id: 'both', t: 'בשניהם' }
    ] },
  { id: 'arpora', days: [17], t: 'שוק הלילה בארפורה (מוצאי שבת 17.4)',
    src: 'מהמסלול, 17.4: שוק הלילה מתנגש עם המעבר לפאלולם. מי שרוצה אותו צריך להזיז את המעבר, וזה משנה את לילות הלינה.',
    opts: [
      { id: 'move', t: 'להזיז את המעבר לפאלולם כדי להגיע לשוק' },
      { id: 'skip', t: 'לוותר על השוק' }
    ] },
  { id: 'agonda', days: [19], t: 'ערב 19.4: לאן?',
    src: 'מהמסלול, 19.4: השקיעה באגונדה מסומנת כתחנת רשות.',
    opts: [
      { id: 'sunset', t: 'שקיעה ב' + pn('agonda', 'חוף אגונדה') + ' (רשות)' },
      { id: 'stay', t: 'נשארים בפאלולם' }
    ] },
  { id: 'open', days: [25, 26], t: 'הימים הפתוחים 25-26.4',
    src: 'מהמסלול, 25.4: יום פתוח, בלי תוכנית קבועה.',
    opts: [
      { id: 'rest', t: 'מנוחה, בריכה וחוף' },
      { id: 'cavatina', t: 'ארוחת ערב ב־' + pn('cavatina', 'Cavatina') },
      { id: 'alt', t: 'לשמור לחלופות מהשאלונים האישיים' }
    ] }
];

function findQ(qid) { for (var i = 0; i < QUESTIONS.length; i++) if (QUESTIONS[i].id === qid) return QUESTIONS[i]; return null; }
function validOpt(q, oid) { return q.opts.some(function (o) { return o.id === oid; }); }

// tally(data) -> {qid: {optionId: count}}; unknown questions/options are ignored
function tally(data) {
  var out = {};
  QUESTIONS.forEach(function (q) { out[q.id] = {}; q.opts.forEach(function (o) { out[q.id][o.id] = 0; }); });
  if (!data || typeof data !== 'object') return out;
  Object.keys(data).forEach(function (fam) {
    var v = data[fam];
    if (!v || typeof v !== 'object') return;
    Object.keys(v).forEach(function (qid) {
      var q = findQ(qid);
      if (q && validOpt(q, v[qid])) out[qid][v[qid]] += 1;
    });
  });
  return out;
}

window.GOA_VOTE = { QUESTIONS: QUESTIONS, tally: tally };

var KEY = 'goa27_vote_mock';

function clean(raw) {
  var d = {};
  if (!raw || typeof raw !== 'object') return d;
  FAMILIES.forEach(function (f) {
    var v = raw[f.id];
    if (!v || typeof v !== 'object') return;
    QUESTIONS.forEach(function (q) {
      if (validOpt(q, v[q.id])) { d[f.id] = d[f.id] || {}; d[f.id][q.id] = v[q.id]; }
    });
  });
  return d;
}

function ready(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }
ready(function () {
  var G = window.GOA_PLAN;
  if (!G) return;
  var el = G.el, link = G.link;

  var state = {}, canStore = true;
  try { state = clean(JSON.parse(localStorage.getItem(KEY) || '{}')); localStorage.setItem(KEY + '_t', '1'); localStorage.removeItem(KEY + '_t'); }
  catch (e) { canStore = false; }
  var note = document.getElementById('storeNote');
  if (!canStore && note) note.hidden = false;
  function save() {
    if (!canStore) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { canStore = false; if (note) note.hidden = false; }
  }

  var current = FAMILIES[0].id;

  /* family selector */
  var famBox = document.getElementById('famBox');
  var ffs = el('fieldset', 'vote-fs');
  ffs.appendChild(el('legend', null, 'מי מצביע/ה עכשיו?'));
  var famRow = el('div', 'fam');
  FAMILIES.forEach(function (f) {
    var lab = el('label', 'opt');
    var inp = el('input');
    inp.type = 'radio'; inp.name = 'family'; inp.value = f.id; inp.checked = f.id === current;
    inp.addEventListener('change', function () { if (inp.checked) { current = f.id; syncChoices(); } });
    lab.appendChild(inp); lab.appendChild(el('span', null, f.n));
    famRow.appendChild(lab);
  });
  ffs.appendChild(famRow);
  famBox.appendChild(ffs);

  /* questions */
  var qBox = document.getElementById('questions');
  var tallyBoxes = {};
  QUESTIONS.forEach(function (q, qi) {
    var card = el('article', 'vote-q');
    var fs = el('fieldset', 'vote-fs');
    var lg = el('legend'); lg.appendChild(el('h3', 'vote-h', (qi + 1) + '. ' + q.t)); fs.appendChild(lg);
    fs.appendChild(el('p', 'vote-src', q.src));
    var links = el('p', 'vote-links');
    q.days.forEach(function (d) { links.appendChild(link('route.html#d' + d, 'לפרטי היום במסלול (' + d + '.4) ←')); });
    fs.appendChild(links);
    q.opts.forEach(function (o) {
      var lab = el('label', 'opt');
      var inp = el('input');
      inp.type = 'radio'; inp.name = 'q_' + q.id; inp.value = o.id;
      inp.addEventListener('change', function () {
        if (!inp.checked) return;
        state[current] = state[current] || {};
        state[current][q.id] = o.id;
        save(); paintTally(); say('נשמר בדפדפן הזה (הדגמה): ' + o.t);
      });
      lab.appendChild(inp); lab.appendChild(el('span', null, o.t));
      fs.appendChild(lab);
    });
    card.appendChild(fs);
    var tb = el('div', 'tally');
    card.appendChild(tb);
    tallyBoxes[q.id] = tb;
    qBox.appendChild(card);
  });

  function syncChoices() {
    var mine = state[current] || {};
    QUESTIONS.forEach(function (q) {
      document.querySelectorAll('input[name="q_' + q.id + '"]').forEach(function (inp) { inp.checked = mine[q.id] === inp.value; });
    });
  }

  function votersCount() { return FAMILIES.filter(function (f) { return state[f.id] && Object.keys(state[f.id]).length; }).length; }

  var votersEl = document.getElementById('voters'), sr = document.getElementById('voteStatus');
  function say(msg) { if (sr) { sr.textContent = ''; setTimeout(function () { sr.textContent = msg; }, 50); } }
  function paintTally() {
    var t = tally(state);
    votersEl.textContent = votersCount() + ' מתוך ' + FAMILIES.length + ' משפחות לדוגמה הצביעו (בדפדפן הזה בלבד).';
    QUESTIONS.forEach(function (q) {
      var box = tallyBoxes[q.id];
      box.replaceChildren();
      box.appendChild(el('p', 'thead', 'ספירה מקומית (הדגמה)'));
      var total = 0;
      q.opts.forEach(function (o) { total += t[q.id][o.id]; });
      box.appendChild(el('p', 'tcount', total + ' מתוך ' + FAMILIES.length + ' משפחות לדוגמה הצביעו על השאלה הזו'));
      q.opts.forEach(function (o) {
        var c = t[q.id][o.id];
        var row = el('div', 'trow');
        row.appendChild(el('p', null, o.t + ': ' + c + (c === 1 ? ' קול' : ' קולות')));
        var bar = el('div', 'tbar');
        bar.setAttribute('aria-hidden', 'true');
        var fill = el('i');
        fill.style.width = (total ? Math.round(c / total * 100) : 0) + '%';
        bar.appendChild(fill);
        row.appendChild(bar);
        box.appendChild(row);
      });
    });
  }

  document.getElementById('resetVote').addEventListener('click', function () {
    if (!confirm('לנקות את כל בחירות ההדגמה בדפדפן הזה?')) return;
    state = {};
    if (canStore) { try { localStorage.removeItem(KEY); } catch (e) {} }
    syncChoices(); paintTally(); say('ההדגמה אופסה');
  });

  var cp = document.getElementById('copyVote');
  cp.addEventListener('click', function () {
    var t = tally(state);
    var lines = ['הדגמה בלבד, לא הצבעה אמיתית', '🗳️ גואה 2027 - סיכום הצבעה לדוגמה',
      votersCount() + ' מתוך ' + FAMILIES.length + ' משפחות לדוגמה הצביעו'];
    QUESTIONS.forEach(function (q) {
      lines.push('', q.t + ':');
      q.opts.forEach(function (o) { lines.push('• ' + o.t + ': ' + t[q.id][o.id]); });
    });
    var txt = lines.join('\n');
    function done(ok) { cp.textContent = ok ? '✓ הסיכום הועתק' : 'ההעתקה לא הצליחה'; say(cp.textContent); setTimeout(function () { cp.textContent = '📋 העתקת הסיכום'; }, 3000); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(false); });
    else done(false);
  });

  syncChoices();
  paintTally();
});
})();
