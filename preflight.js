/* Goa 2027 preflight checklist (pack.html #preflight): what to arrange, by time before the flight, plus a STATIC
   vaccines list. Every item comes from what the site already says (visa, health, Seder, lodging, transfer, Q&A).
   Ticks for the arrangement items are saved only in this browser (localStorage 'goa27_preflight').
   The vaccines list has no checkboxes and nothing about health is ever stored. */
(function () {
'use strict';
var U = window.GOA_PLAN, S = window.GOA_STATUS, box = document.getElementById('preflightBody');
if (!U || !S || !box) return;
var el = U.el, link = U.link;

// [id, text, source on the site]
var PHASES = [
 {id:'early', t:'עד חודשיים לפני', when:'עד 12.2.2027', from:'0000-01-01', to:'2027-02-12', items:[
  ['pf_passport','לבדוק שהדרכון של כל נוסע בתוקף לפחות עד 12.10.2027, עם שני עמודים ריקים','כרטיס הוויזה'],
  ['pf_insurance','לבחור ביטוח נסיעות מקיף לכל המשפחה: רפואי, ביטולים וכבודה','כרטיס ביטוח'],
  ['pf_seder','לשלוח הודעה מוקדם לחב״ד פאלולם על ליל הסדר (הרישום לתשפ״ז טרם נפתח)','כרטיס ליל הסדר'],
  ['pf_survey','למלא את השאלון האישי, גם לילדים','דף הבית']]},
 {id:'month', t:'חודשיים עד שבוע לפני', when:'13.2-4.4.2027', from:'2027-02-13', to:'2027-04-04', items:[
  ['pf_visa','להגיש e-Visa לכל נוסע, כולל ילדים ותינוקות. מומלץ באמצע מרץ','כרטיס הוויזה'],
  ['pf_clinic','לקבוע תור במרפאת מטיילים, כחודש לפני הנסיעה','כרטיס בריאות וחיסונים'],
  ['pf_jeeps','להזמין מראש ג׳יפים לדודסאגר אצל איגוד המפעילים','המסלול, 20.4'],
  ['pf_drive','לבדוק את זמני הנסיעה פאלולם-קולם-פונדה לפני שמתחייבים ליום דודסאגר','המסלול, 20.4'],
  ['pf_hotels','להחליט על המלונות לפני תאריכי הביטול החינם (20.3, 6.4, 11.4, 12.4)','תאריכים חשובים']]},
 {id:'week', t:'השבוע האחרון', when:'5-11.4.2027', from:'2027-04-05', to:'2027-04-11', items:[
  ['pf_visadl','לוודא שכל הוויזות אושרו. הדד־ליין הרשמי: 8.4','כרטיס הוויזה'],
  ['pf_print','להדפיס את אישורי ה־ETA לכל נוסע','כרטיס הוויזה'],
  ['pf_latecheckin','לאשר מול המלון בדלהי צ׳ק־אין מאוחר (נחיתה ב־20:20)','כרטיס שלב 1'],
  ['pf_transfer','לוודא שההסעה בגואה יוצאת מדבולים (GOI), לא ממופה (GOX)','כרטיס הסעה מהשדה'],
  ['pf_sim','לסדר eSIM מהארץ, או לתכנן סים מקומי (צריך דרכון לרישום)','כרטיס סים'],
  ['pf_copies','לשמור צילום של הדרכונים בטלפון, בנפרד מהמקור',''],
  ['pf_offline','לפתוח את האתר פעם אחת עם אינטרנט, כדי שהמסלול ומצב הטיול יישמרו בטלפון','']]},
 {id:'day', t:'יום הטיסה', when:'12.4.2027', from:'2027-04-12', to:'2027-04-12', items:[
  ['pf_docs','דרכונים, אישורי ETA מודפסים וכרטיסי טיסה הלוך וחזור','כרטיס הוויזה'],
  ['pf_bag','תיק קטן אחד ללילה בדלהי, כדי לא לפתוח מזוודות','המסלול, 12.4'],
  ['pf_flight','המראה מנתב״ג ב־11:40, Air India AI140','לוח הטיסות']]}
];
var KEY = 'goa27_preflight', state = {}, canStore = true;
try { state = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { canStore = false; state = {}; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { canStore = false; note.hidden = false; } }

var t = S.today(), count = document.getElementById('pfCount'), note = document.getElementById('pfStoreNote');
if (!canStore) note.hidden = false;
function upd() {
  var all = 0, done = 0;
  PHASES.forEach(function (p) { p.items.forEach(function (i) { all++; if (state[i[0]]) done++; }); });
  count.textContent = done + ' מתוך ' + all + ' סודרו';
}
PHASES.forEach(function (p) {
  var now = t >= p.from && t <= p.to, sec = el('section', 'pf-phase' + (now ? ' now' : ''));
  sec.setAttribute('aria-labelledby', 'pf-' + p.id);
  var h = el('h3'); h.id = 'pf-' + p.id; h.appendChild(document.createTextNode(p.t + ' ')); h.appendChild(el('span', 'when', p.when));
  if (now) h.appendChild(el('span', 'pf-now', 'עכשיו'));
  sec.appendChild(h);
  var ul = el('ul', 'pf-list');
  p.items.forEach(function (it) {
    var li = el('li'), lab = el('label'), cb = el('input'); cb.type = 'checkbox'; cb.id = it[0]; cb.checked = !!state[it[0]];
    cb.addEventListener('change', function () { if (cb.checked) state[it[0]] = 1; else delete state[it[0]]; save(); upd(); });
    var sp = el('span', '', it[1]); if (it[2]) sp.appendChild(el('small', '', 'מקור: ' + it[2]));
    lab.appendChild(cb); lab.appendChild(sp); li.appendChild(lab); ul.appendChild(li);
  });
  sec.appendChild(ul); box.appendChild(sec);
});
document.getElementById('pfReset').addEventListener('click', function () {
  if (!confirm('לאפס את כל הסימונים בצ׳ק־ליסט לפני הטיסה?')) return;
  state = {}; save(); box.querySelectorAll('input[type=checkbox]').forEach(function (c) { c.checked = false; }); upd();
});
upd();

// vaccines: static, no checkboxes, nothing stored
var vax = document.getElementById('vaxBody');
if (vax) {
  var ul = el('ul');
  [['חיסוני שגרה: לוודא שהם מעודכנים', 'CDC, מצוטט באתר'],
   ['צהבת A (הפטיטיס A)', 'ה־CDC ממליץ לנוסעים להודו'],
   ['טיפוס הבטן', 'ה־CDC ממליץ לנוסעים להודו'],
   ['תור במרפאת מטיילים כחודש לפני הנסיעה (בערך באמצע מרץ 2027)', 'CDC ומשרד הבריאות']]
    .forEach(function (v) { var li = el('li', '', v[0] + ' '); li.appendChild(el('small', '', '(' + v[1] + ')')); ul.appendChild(li); });
  vax.appendChild(ul);
  var links = el('p'); links.appendChild(link('https://www.gov.il/he/service/vaccination_abroad', 'משרד הבריאות: חיסונים לנוסעים לחו״ל')); links.appendChild(document.createTextNode(' · ')); links.appendChild(link('https://wwwnc.cdc.gov/travel/destinations/traveler/none/india', 'CDC: India'));
  vax.appendChild(links);
}
window.GOA_PREFLIGHT = { PHASES: PHASES };
})();
