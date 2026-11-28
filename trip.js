/* פיני טורס: "איפה אנחנו עומדים", מפה, לו"ז יומי, הצבעה אישית, "לפני שטסים" ו"אנחנו בהודו".
   הכל סטטי ומקומי: אין שירותים חדשים, אין מפתחות, אין שליחה לשום מקום.
   מה שנשמר נשמר רק ב-localStorage של המכשיר הזה (מפתחות goa27trip_*).
   הקובץ לא קורא ולא כותב את נתוני אזור החיסונים (vaccines.js); הוא רק מעביר את האזור למקום חדש בעמוד. */
(function(){
'use strict';

/* ---------- עובדות (מהאישורים ומהאתר בלבד) ---------- */
var FAMILIES=(window.GoaPersonalQuestions&&window.GoaPersonalQuestions.families)||[
 {id:'aminov',name:'אמינוב',people:[['pini','פיני',0],['shani','שני',0],['lian','ליאן',11],['agam','אגם',8],['mia','מיה',5]]},
 {id:'teper',name:'טפר',people:[['liran','לירן',0],['yafit','יפית',0],['asaf','אסף',11],['guy-teper','גיא',9],['roi','רועי',7]]},
 {id:'greenwald',name:'גרינולד',people:[['guy-greenwald','גיא',0],['renana','רננה',0],['emily','אמילי',11],['ella','אלה',7]]}];
var DEPART=Date.parse('2027-04-12T11:40:00+03:00');
var LAND_HOME=Date.parse('2027-04-28T08:15:00+03:00');
var TAG={b:'הוזמן',s:'הצעה',o:'פתוח'};
var TAG_ICON={b:'✓',s:'💡',o:'?'};
var WHO={all:'כולם יחד',split:'כל משפחה לפי בחירה'};
var FLIGHT_NOTE='הוזמן לאמינוב · טפר דיווחו על טיסות זהות · גרינולד: לאמת';

/* ימי השבוע נמסרו מראש (לא חושבו כאן מהזיכרון); השאר עוקבים ברצף */
var WD=['ב׳','ג׳','ד׳','ה׳','ו׳','שבת','א׳'];
var WDN={'ב׳':'שני','ג׳':'שלישי','ד׳':'רביעי','ה׳':'חמישי','ו׳':'שישי','שבת':'שבת','א׳':'ראשון'};

var LEGS={
 delhi:{name:'דלהי · ליד השדה',dates:'12-13.4 (לילה אחד)',tag:'o',stay:'מלון ליד השדה: עוד לא נבחר'},
 north:{name:'צפון גואה',dates:'13-17.4 (4 לילות)',tag:'o',stay:'מלון בצפון: עוד לא נבחר'},
 palolem:{name:'פאלולם',dates:'17-22.4 (5 לילות)',tag:'o',stay:'מלון בפאלולם: עוד לא נבחר'},
 south:{name:'סיום בדרום',dates:'22-27.4 (5 לילות)',tag:'o',stay:'מלון לסיום: עוד לא נבחר'}
};

/* לו"ז: [סטטוס, יחד/נפרד, טקסט] */
var EST='הערכת האתר, לא מאומת';
var DAYS=[
 {d:12,leg:'delhi',title:'יוצאים לדרך',items:[
  ['b','all','✈️ AI140 · ת״א 11:40 ← דלהי 20:20 (טרמינל 3 לפי האתר)',FLIGHT_NOTE],
  ['o','all','🏨 לילה ליד השדה בדלהי - המלון עוד לא נבחר'],
  ['s','all','😴 ישר למלון, ארוחה קלה ושינה מוקדמת']]},
 {d:13,leg:'north',title:'נוחתים בגואה',items:[
  ['s','all','🧳 להיות בשדה בדלהי עד כ־09:30 (לפי לוח הטיסות באתר)'],
  ['b','all','✈️ AI2495 · דלהי 11:50 ← גואה (דאבולים, GOI) 14:30',FLIGHT_NOTE],
  ['o','all','🚐 הסעה מדאבולים לצפון - לא הוזמנה','דאבולים-קנדולים כ־60 דקות ('+EST+')'],
  ['s','all','🏊 צ׳ק־אין, בריכה וערב מוקדם; ארוחה לא חריפה לילדים']]},
 {d:14,leg:'north',title:'בוקר ראשון בגואה',items:[
  ['o','all','📅 חג רשמי בגואה - לבדוק אם מקומות סגורים או עמוסים'],
  ['s','all','🏖️ חוף בבוקר (רק לפי דגלי המציל), צהריים בבריכה'],
  ['s','split','🛍️ רעיון: שוק אנג׳ונה של יום רביעי, אחה״צ מאוחר ולמי שרוצה - לבדוק אם פתוח בחג; הקטנים צמודים למבוגר']]},
 {d:15,leg:'north',title:'צפון גואה',items:[
  ['o','all','📅 חג רשמי בגואה - לבדוק אם פועלים'],
  ['s','all','🐬 רעיון: שייט דולפינים מסינקרים בבוקר (בלי הבטחה לדולפינים)'],
  ['s','split','🛋️ צהריים: מנוחה ובריכה. אחר כך לפי בחירה: Splashdown / Snow Park (לבדוק התאמה לגיל 5-7) או להישאר בבריכה']]},
 {d:16,leg:'north',title:'יום ההולדת של רננה 🎂',items:[
  ['s','all','🏊 בוקר רגוע בבריכה, מנוחה בצהריים'],
  ['s','all','🌅 רעיון: חגיגה לרננה בשקיעה מוקדמת ליד המלון, ידידותית לילדים, בלי נסיעה ארוכה - וסיום מוקדם (מחר מעבר)'],
  ['o','all','📍 איפה ואיך חוגגים - פתוח'],
  ]},
 {d:17,leg:'palolem',title:'עוברים לפאלולם',items:[
  ['s','all','🚐 מעבר מהצפון לפאלולם - לא הוזמן','קנדולים-פאלולם כ־2 שעות ('+EST+')'],
  ['o','all','🏨 מלון בפאלולם 17-22.4 - לא הוזמן'],
  ['s','all','🏊 אחרי הנסיעה: בריכה, בלי תוכנית נוספת, ערב מוקדם']]},
 {d:18,leg:'palolem',title:'פאלולם',items:[
  ['s','all','🏖️ חוף פאלולם בבוקר, רק לפי דגלי המציל'],
  ['s','split','🧘 יוגה למבוגרים שרוצים, הילדים בבריכה עם מבוגר משגיח']]},
 {d:19,leg:'palolem',title:'פאלולם',items:[
  ['s','all','⛵ רעיון: סירה לחוף הפרפרים מוקדם בבוקר וחזרה לפני הצהריים, רק למי שמתאים לו שייט (בלי הבטחה לדולפינים)'],
  ['s','split','🌿 אחה״צ חופשי - כל משפחה בקצב שלה']]},
 {d:20,leg:'palolem',title:'פאלולם',items:[
  ['s','all','🛋️ יום מנוחה: בריכה וחוף בקצב רגוע']]},
 {d:21,leg:'palolem',title:'פאלולם',items:[
  ['s','all','🌅 בוקר קליל ומנוחה בצהריים'],
  ['o','split','💡 אפשרות למי שרוצה: ערב סדר בבית חב״ד בפאלולם - לא הוחלט; מצב הרישום: פתוח, לבדוק מולם']]},
 {d:22,leg:'south',title:'יום מעבר',items:[
  ['s','all','🚐 מעבר אזור - הצעה, לא הוזמן','זמן נסיעה: לבדוק'],
  ['o','all','🏨 מלון לסיום 22-27.4 - לא הוזמן; גם האזור לא הוחלט (עדיף קרוב לשדה, או להישאר בפאלולם לפי המסלול הרגוע באתר)'],
  ['s','all','🏊 אחרי המעבר: בריכה ומנוחה, ערב מוקדם']]},
 {d:23,leg:'south',title:'סיום בדרום',items:[
  ['s','all','🏊 חוף ובריכה בבוקר, מנוחה בצהריים']]},
 {d:24,leg:'south',title:'סיום בדרום',items:[
  ['o','all','🎉 Spirit of Goa: ב־2026 נערך בקולבה ב־24-26.4; תאריכי 2027 עוד לא פורסמו'],
  ['s','split','🛋️ יום רגוע ליד המלון'],
  ['o','split','🍷 ערב למבוגרים / זמן זוגי - סידור השגחה לילדים פתוח']]},
 {d:25,leg:'south',title:'יום מנוחה',items:[
  ['s','split','🧘 בלי תוכנית - בריכה, חוף, שינה'],
  ['s','split','🚙 אופציה לילדים הגדולים ולמבוגרים בלבד: יום ג׳יפים למפלי דודסאגר - יום ארוך בחום, לא מתאים לקטנים; מי שנשאר - בריכה','זמן נסיעה: לבדוק']]},
 {d:26,leg:'south',title:'יום אחרון מלא',items:[
  ['s','all','🧳 בוקר חופשי ואריזה'],
  ['s','all','🍽️ ארוחת פרידה משותפת בשעת ערב מוקדמת, עם מנות לא חריפות לילדים']]},
 {d:27,leg:'south',title:'טסים הביתה',items:[
  ['o','all','🛎️ צ׳ק־אאוט מאוחר - לבקש מהמלון (הטיסה ב־23:10)'],
  ['o','all','🧳 איפה מחכים בין הצ׳ק־אאוט לטיסה (חדר עד הערב, לובי, שמירת מזוודות) - פתוח'],
  ['s','all','🛋️ צהריים בבריכה, ארוחת ערב מוקדמת, בגדים נוחים לטיסת לילה'],
  ['s','all','🧳 להיות בשדה דאבולים עד כ־20:00 (לפי לוח הטיסות באתר)','נסיעה לשדה: לבדוק'],
  ['b','all','✈️ AI2510 · גואה 23:10 ← דלהי 01:50',FLIGHT_NOTE]]},
 {d:28,leg:null,title:'בבית',items:[
  ['b','all','✈️ AI139 · דלהי 04:25 ← ת״א 08:15 (חיבור קצר, בלי מלון)',FLIGHT_NOTE],
  ['o','all','🔁 חיבור של 2:35 שעות בדלהי בלילה: לוודא שזו הזמנה אחת ושהמזוודות ממשיכות לת״א'],
  ['s','all','🏠 בבית']]}
];
DAYS.forEach(function(x,i){x.wd=WD[i%7];x.iso='2027-04-'+(x.d<10?'0':'')+x.d;});

/* הצבעה: נתונים מתוך רשימות הלינה באתר (index.html, שלבים 1-4) */
var DECISIONS=[
 {id:'delhi',q:'מלון בדלהי · 12-13.4',opts:[
  ['Airport Le Premier','8.1-8.4','חדר משפחתי: כ־₪245 ללא ארוחת בוקר','האפשרות הזולה שנמצאה; מתחת לסף 8.5'],
  ['Airport Premier Inn','9.2','לא זמין ב-Booking בבדיקה מ־20.10.2026','למעקב בלבד'],
  ['Radisson Blu Plaza Delhi Airport','8.9','כ־₪1,194 לשני חדרים יחד, ללילה','האפשרות היקרה'],
  ['Andaz Delhi','8.6','כ־₪573-604 לחדר ללילה','המרה משוערת, לא מחיר מאומת'],
  ['Holiday Inn Aerocity','8.7','כ־₪620 לחדר ללילה','המרה משוערת, לא מחיר מאומת'],
  ['JW Marriott Aerocity','8.8','כ־₪979-1,013 לחדר ללילה','היקר בקבוצה']]},
 {id:'north',q:'מלון בצפון גואה · 13-17.4',opts:[
  ['Ronil Goa - JdV by Hyatt, Calangute','8.6','~$66-75 ללילה','הזול בקבוצה; הציון על גבול הסף'],
  ['Storii by ITC - Shanti Morada','9.3','~$140-157 ללילה','בוטיק שקט'],
  ['The Astor - All Suites, Candolim','9.2','~$308 ללילה','כולו סוויטות'],
  ['Seashell Suites & Villas, Candolim','9.7','~$350 ללילה','הציון הגבוה ברשימה, והיקר בצפון']]},
 {id:'palolem',q:'מלון בפאלולם · 17-22.4',opts:[
  ['Art Resort Goa','9.3','~$68 ללילה','קרוב לחוף אבל לא עליו'],
  ['Sobit Sarovar Portico','8.9','~$76-85 ללילה','במרחק הליכה מבית חב״ד (לפי המחקר הקודם)'],
  ['Gateway Goa Palolem','9.3','~$81-107 ללילה','על גבעה, עם הסעה לחוף'],
  ['Coco Cabana, חוף פאלולם','8.9','~$165 לחדר','בקתות על החוף; עלול להיות רעש'],
  ['The Ark Comforts, Colomb','8.7','~$265 ללילה ל-2 חדרים, כולל ארוחת בוקר','בוטיק על החוף; יקר']]},
 {id:'south',q:'מלון לסיום בדרום · 22-27.4',opts:[
  ['Sea Queen Beach Resort','8.9','~$117-177 ללילה','מדגם ביקורות קטן יחסית'],
  ['Alila Diwa Goa','9.1','~$211 ללילה','יוקרה מאוזנת לשלב האחרון'],
  ['Taj Exotica','8.5','~$609 ללילה','על הסף, בפער מחיר גדול']]}
];

/* ---------- עזרים ---------- */
function h(tag,props,kids){var n=document.createElement(tag);if(props)for(var k in props){if(k==='text')n.textContent=props[k];else if(k==='cls')n.className=props[k];else if(k.slice(0,2)==='on')n.addEventListener(k.slice(2),props[k]);else if(k==='attrs'){for(var a in props.attrs)n.setAttribute(a,props.attrs[a]);}else n[k]=props[k];}
 (kids||[]).forEach(function(c){if(c==null)return;n.appendChild(typeof c==='string'?document.createTextNode(c):c);});return n;}
function load(key,def){try{var v=JSON.parse(localStorage.getItem(key));return v==null?def:v;}catch(e){return def;}}
function save(key,v){try{localStorage.setItem(key,JSON.stringify(v));}catch(e){}}
function tagEl(t){return h('span',{cls:'tp-tag tp-'+t},[h('span',{text:TAG_ICON[t]+' ',attrs:{'aria-hidden':'true'}}),TAG[t]]);}
/* שמירת פוקוס אחרי בנייה מחדש: כל כפתור עם data-fk מקבל את הפוקוס בחזרה */
function focusKey(){var a=document.activeElement;return a&&a.dataset?a.dataset.fk:null;}
function refocus(root,k){if(!k)return;var e=root.querySelector('[data-fk="'+k+'"]');if(e)e.focus({preventScroll:true});}
/* מבודד מספרים, טווחי שעות ומחירים בתוך טקסט עברי */
function bidi(str){var out=h('span'),re=/[~$₪*]*\d(?:[\d:.,\-–$₪]*\d)?/g,last=0,m;while((m=re.exec(str))){if(m.index>last)out.appendChild(document.createTextNode(str.slice(last,m.index)));out.appendChild(h('bdi',{text:m[0],dir:'ltr'}));last=m.index+m[0].length;}if(last<str.length)out.appendChild(document.createTextNode(str.slice(last)));return out;}
function whoEl(w){return h('span',{cls:'tp-who tp-who-'+w},[h('span',{text:w==='all'?'👨‍👩‍👧‍👦 ':'🧭 ',attrs:{'aria-hidden':'true'}}),WHO[w]]);}
function fam(id){for(var i=0;i<FAMILIES.length;i++)if(FAMILIES[i].id===id)return FAMILIES[i];return null;}
function counts(f){var a=0,k=0;f.people.forEach(function(p){if(p[2])k++;else a++;});return {a:a,k:k};}
function copyText(text,btn,done){
 function ok(){var old=btn.textContent;btn.textContent=done;setTimeout(function(){btn.textContent=old;},3000);}
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(ok,fallback);}else fallback();
 function fallback(){var t=h('textarea',{value:text});t.setAttribute('readonly','');t.style.cssText='position:fixed;opacity:0;top:0';document.body.appendChild(t);t.select();try{document.execCommand('copy');ok();}catch(e){}document.body.removeChild(t);}
}
function familyPicker(label,current,onPick){
 var box=h('div',{cls:'tp-fam',attrs:{role:'group','aria-label':label}});
 FAMILIES.forEach(function(f){var b=h('button',{type:'button',text:'משפחת '+f.name,onclick:function(){onPick(f.id);}});b.setAttribute('aria-pressed',String(current===f.id));b.dataset.fk=label+'|'+f.id;box.appendChild(b);});
 return box;
}
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function goTo(id){var t=document.getElementById(id);if(!t)return;if(t.tagName==='DETAILS')t.open=true;var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;t.scrollIntoView({behavior:rm?'instant':'smooth',block:'start'});var f=t.querySelector('h2');if(f){f.setAttribute('tabindex','-1');f.focus({preventScroll:true});}}

/* "היום" לפי שעון הודו; אפשר לבדוק עם ?today=2027-04-16 */
function indiaToday(){
 var m=/[?&]today=(\d{4}-\d{2}-\d{2})/.exec(location.search);if(m)return m[1];
 try{return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}catch(e){return new Date().toISOString().slice(0,10);}
}
function nowMs(){var m=/[?&]today=(\d{4}-\d{2}-\d{2})/.exec(location.search);return m?Date.parse(m[1]+'T12:00:00+05:30'):Date.now();}

/* ---------- אייקונים: SVG בתוך הדף, במקום אימוג'י שלא מוצגים בכל הטלפונים ---------- */
var ICON={
 plane:'M2 13l20-8-6 16-4-6-6 4 1-6z',bed:'M3 18V7M3 13h18v5M21 13v-1a3 3 0 0 0-3-3h-7v4M7 11h.01',van:'M2 16V8h12l4 4h4v4zM6 18.5a1.5 1.5 0 1 0 0-.01M17 18.5a1.5 1.5 0 1 0 0-.01',
 pin:'M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zM12 10h.01',cal:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',map:'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
 ballot:'M5 11h14v9H5zM8 11V4h8v7M10 7l1.5 1.5L14 6',case:'M4 8h16v11H4zM9 8V5h6v3M4 13h16',flag:'M5 21V4h12l-2 4 2 4H5',cross:'M4 4h16v16H4zM12 8v8M8 12h8',
 syringe:'M14 4l6 6M17 7l-9 9-3 1 1-3 9-9M11 10l3 3M4 20l2-2',sunset:'M3 18h18M7 18a5 5 0 0 1 10 0M12 7v4M5 12l1.5 1M19 12l-1.5 1M6 21h12',beach:'M12 4a8 8 0 0 1 8 8H4a8 8 0 0 1 8-8zM12 12v7M8 20h8',
 wave:'M2 15c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M2 19c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M8 12V5a2 2 0 0 1 4 0M16 12V5',
 sofa:'M4 12V9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3M2 12h20v5H2zM4 17v2M20 17v2',home:'M3 11l9-7 9 7M5 10v10h14V10M10 20v-5h4v5',
 idea:'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',doc:'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7',
 clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',card:'M3 6h18v12H3zM3 10h18M7 15h4',moon:'M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z',
 bag:'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2',fish:'M3 12c4-6 12-6 16-1l2-3v8l-2-3c-4 5-12 5-16-1zM15 11h.01',cake:'M4 13h16v7H4zM4 16c2 1 4 1 6 0s4-1 6 0 4 1 4 0M12 13V9M12 6v.5',
 boat:'M3 16l2 4h14l2-4zM12 3v13M12 3l6 9h-6',leaf:'M5 19C5 10 11 5 20 4c-1 9-6 15-15 15zM5 19l7-7',party:'M4 20l4-12 8 8zM14 4l1 2M19 5l-1 2M20 10h-2',
 glass:'M7 3h10l-1 7a4 4 0 0 1-8 0zM12 14v6M8 21h8',car:'M4 16v-4l2-5h12l2 5v4zM4 16v2M20 16v2M7 13h.01M17 13h.01',food:'M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-2 6 0 8v10',
 bell:'M4 17h16M6 17a6 6 0 0 1 12 0M12 8v3M10 21h4',repeat:'M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4',
 family:'M8 7h.01M16 7h.01M8 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM16 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM4 20v-5a4 4 0 0 1 8 0v5M12 20v-5a4 4 0 0 1 8 0v5',
 compass:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z',palm:'M12 21v-9M12 12c-3-4-7-4-9-2M12 12c3-4 7-4 9-2M12 12c-1-4-4-7-7-7M12 12c1-4 4-7 7-7',
 clip:'M8 4h8v3H8zM6 5H5v16h14V5h-1M9 12h6M9 16h6',printer:'M7 8V3h10v5M5 8h14v8H5zM7 14h10v7H7z',shield:'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
 ticket:'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10',plug:'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4',cap:'M3 15c0-5 4-8 9-8s9 3 9 8zM12 7V5M21 15h2',
 bottle:'M10 2h4v3h-4zM9 5h6l1 3v13H8V8z',drop:'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z',shirt:'M8 4L3 7l2 4 3-1v10h8V10l3 1 2-4-5-3a4 4 0 0 1-8 0z',
 sandal:'M8 3c3 0 5 2 5 6v9a3 3 0 0 1-6 0V6M7 10h6',pack:'M6 9a6 6 0 0 1 12 0v12H6zM9 4h6M9 14h6',cash:'M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
 phone:'M5 3h4l2 5-3 2a11 11 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z',check:'M5 12l5 5 9-10',
 question:'M9 9a3 3 0 1 1 4 2.8c-.8.4-1 1-1 2.2M12 18v.01',expand:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',person:'M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM5 20l4-6h6l4 6M7 11h10M12 7v7',
 dot:'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'
};
var EMOJI_ICON={'🧳':'case','🏊':'wave','📅':'cal','🗳':'ballot','✈':'plane','🏨':'bed','🚐':'van','🛋':'sofa','💡':'idea','💉':'syringe','⛶':'expand','🏖':'beach','🌅':'sunset',
 '📍':'pin','🧘':'person','🏠':'home','🗓':'cal','🗺':'map','🇮🇳':'flag','🛂':'doc','📄':'doc','🕗':'clock','💳':'card','🏥':'cross','😴':'moon','🛍':'bag','🐬':'fish','🎂':'cake',
 '⛵':'boat','🌿':'leaf','🎉':'party','🍷':'glass','🚙':'car','🍽':'food','🛎':'bell','🔁':'repeat','👨‍👩‍👧‍👦':'family','🧭':'compass','🌴':'palm','⏰':'clock','📋':'clip',
 '🖨':'printer','📘':'doc','🛡':'shield','🎫':'ticket','🔌':'plug','🧢':'cap','🧴':'bottle','💧':'drop','👕':'shirt','🩱':'wave','🩴':'sandal','🎒':'pack','💵':'cash',
 '☎':'phone','✅':'check','✓':'check','🚕':'car','❓':'question'};
var EMOJI_RE=/[\u{1F1E6}-\u{1F1FF}]{2}|(?:\p{Extended_Pictographic}|[✓⛶])(?:️|‍\p{Extended_Pictographic})*️?/gu;
function iconEl(name){var NS='http://www.w3.org/2000/svg';var sv=document.createElementNS(NS,'svg');sv.setAttribute('viewBox','0 0 24 24');sv.setAttribute('class','tp-ico');sv.setAttribute('aria-hidden','true');sv.setAttribute('focusable','false');var pa=document.createElementNS(NS,'path');pa.setAttribute('d',ICON[name]||ICON.dot);sv.appendChild(pa);return sv;}
/* מחליף אימוג'י בטקסט של האזורים החדשים באייקון SVG; לא נוגע באזור החיסונים הקיים, ב-SVG של המפה ובשדות טקסט */
function iconize(root){
 if(!root||!root.ownerDocument)return;
 var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:function(n){var p=n.parentNode;if(!p||!n.nodeValue||!EMOJI_RE.test(n.nodeValue)){EMOJI_RE.lastIndex=0;return NodeFilter.FILTER_REJECT;}EMOJI_RE.lastIndex=0;
  if(p.closest&&(p.closest('#vaccines')||p.closest('svg')||p.closest('option,select,textarea,script,style')))return NodeFilter.FILTER_REJECT;return NodeFilter.FILTER_ACCEPT;}});
 var list=[],n;while((n=w.nextNode()))list.push(n);
 list.forEach(function(t){var v=t.nodeValue,frag=document.createDocumentFragment(),last=0,m;EMOJI_RE.lastIndex=0;
  while((m=EMOJI_RE.exec(v))){if(m.index>last)frag.appendChild(document.createTextNode(v.slice(last,m.index)));var key=m[0].replace(/️/g,'');frag.appendChild(iconEl(EMOJI_ICON[key]||'dot'));last=m.index+m[0].length;}
  if(last<v.length)frag.appendChild(document.createTextNode(v.slice(last)));t.parentNode.replaceChild(frag,t);});
}
function watchIcons(){
 var sel='.tp,#tp-demo';
 document.querySelectorAll(sel).forEach(iconize);
 new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(function(x){var el=x.nodeType===1?x:x.parentNode;if(el&&el.closest&&el.closest(sel)&&!el.closest('#vaccines'))iconize(x.nodeType===1?x:el);});});}).observe(document.body,{childList:true,subtree:true});
}

/* ---------- סגנון ---------- */
var css=[
'.tp-wrap{max-width:640px;margin:0 auto;padding:0 14px}',
'.tp{scroll-margin-top:16px}',
'.tp h2:focus{outline:none}',
'.tp h3{margin:18px 0 8px;font-size:17px;color:#fff}',
'.tp p{margin:6px 0}',
'.tp-sub{font-size:14px;color:#d7c8ff;margin:0 0 12px}',
'.tp button,.tp .tp-btn{font:inherit;min-height:44px;min-width:44px;cursor:pointer;border-radius:14px;border:1px solid #ffffff55;background:#ffffff0f;color:#fff;padding:10px 14px;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:6px}',
'.tp button:focus-visible,.tp a:focus-visible,.tp input:focus-visible,.tp select:focus-visible,.tp summary:focus-visible,.tp-node:focus-visible{outline:3px solid var(--cyan);outline-offset:2px}',
'.tp button[aria-pressed=true]{background:#582a91;border-color:var(--cyan);font-weight:700}',
'.tp .tp-primary{background:linear-gradient(90deg,var(--pink),var(--violet));border-color:transparent;font-weight:700}',
'.tp-tag{display:inline-block;font-size:12.5px;font-weight:700;padding:2px 9px;border-radius:99px;border:1px solid;white-space:nowrap;vertical-align:middle}',
'.tp-b{color:#d9ff9e;border-color:#b6ff3b99;background:#b6ff3b1a}',
'.tp-s{color:#a8f6ff;border-color:#19f0ff88;background:#19f0ff14}',
'.tp-o{color:#ffd29a;border-color:#ff9a1f99;background:#ff9a1f1a}',
'.tp-who{display:inline-block;font-size:12px;color:#e2d6ff;padding:2px 8px;border-radius:99px;background:#ffffff12;white-space:nowrap}',
'.tp-who-split{background:#ff2bd61f;color:#ffc4f1}',
/* רצועת הסטטוס */
'#trip-status{margin:4px 0 8px;padding:18px 16px;border-radius:22px;background:linear-gradient(160deg,#2a0d55ee,#0c0629f2);border:1px solid #b6ff3b66;box-shadow:0 0 24px rgba(182,255,59,.18)}',
'.tp-count{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:2px 0 12px}',
'.tp-count b{font-size:44px;line-height:1;font-weight:900;color:var(--lime);text-shadow:0 0 14px rgba(182,255,59,.55)}',
'.tp-count span{font-size:16px;color:#f1eaff}',
'.tp-cols{display:grid;grid-template-columns:1fr;gap:10px}',
'@media(min-width:600px){.tp-cols{grid-template-columns:1fr 1fr}}',
'.tp-box{border-radius:16px;padding:12px 14px;background:#ffffff0b;border:1px solid #ffffff26}',
'.tp-box h3{margin:0 0 6px;font-size:15px}',
'.tp-box ul{margin:0;padding-inline-start:18px}',
'.tp-box li{margin:5px 0;font-size:14.5px;line-height:1.55}',
'.tp-next{margin:12px 0 0;padding:12px 14px;border-radius:16px;background:#ff2bd61a;border:1px solid #ff2bd677;font-size:15.5px}',
'.tp-next b{color:#ffb3ef}',
'.tp-dl li{display:flex;justify-content:space-between;gap:10px}',
'.tp-dl time{color:var(--lime);font-weight:700;white-space:nowrap}',
'.tp-nav{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}',
'.tp-nav .tp-btn{flex:1 1 130px;font-size:15px}',
'#trip-status .tp-nav{margin:0 0 14px}',
/* לו"ז */
'.tp-days{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 10px;scroll-snap-type:x proximity}',
'.tp-days button{flex:0 0 auto;flex-direction:column;gap:0;min-width:58px;padding:6px 8px;scroll-snap-align:start;line-height:1.2}',
'.tp-days button small{font-size:11.5px;color:#cdb8ff}',
'.tp-days button.tp-has-b{border-color:#b6ff3b88}',
'.tp-day{border-radius:18px;padding:14px;background:#ffffff0a;border:1px solid #19f0ff44;margin:8px 0}',
'.tp-day header{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:6px}',
'.tp-day header b{font-size:18px}',
'.tp-day header span{font-size:13px;color:#cdb8ff}',
'.tp-items{list-style:none;margin:0;padding:0}',
'.tp-items li{padding:10px 0;border-top:1px dashed #ffffff22;font-size:15px;line-height:1.55}',
'.tp-items li:first-child{border-top:0}',
'.tp-meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:5px}',
'.tp-note{display:block;font-size:12.5px;color:#cdb8ff;margin-top:3px}',
'.tp-legend{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}',
/* מפה */
'.tp-map{width:100%;height:auto;display:block;border-radius:18px;background:#0a1f3a;border:1px solid #19f0ff44}',
'.tp-node{cursor:pointer}',
'.tp-node circle.hit{fill:transparent}',
'.tp-node.on circle.dot{stroke:#fff;stroke-width:3}',
'.tp-mapbtns{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}',
'.tp-mapbtns button{flex:1 1 120px}',
'.tp-panel{border-radius:16px;padding:12px 14px;background:#ffffff0b;border:1px solid #ffffff2a}',
'.tp-panel ul{margin:6px 0;padding-inline-start:18px}',
'.tp-panel li{margin:4px 0;font-size:14.5px}',
/* הצבעה */
'.tp-fam{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}',
'.tp-fam button{flex:1 1 100px}',
'.tp-local{display:inline-block;margin:4px 0 8px;padding:6px 12px;border-radius:12px;background:#ff9a1f22;border:1px solid #ff9a1f99;color:#ffe0b8;font-weight:700;font-size:14px}',
'.tp-dec{margin:14px 0;padding:12px;border-radius:16px;background:#ffffff08;border:1px solid #ffffff22}',
'.tp-dec h3{margin:0 0 8px;font-size:16px}',
'.tp-opts{display:grid;grid-template-columns:1fr;gap:8px}',
'@media(min-width:600px){.tp-opts{grid-template-columns:1fr 1fr}}',
'.tp-opts button{display:block;text-align:start;width:100%;padding:10px 12px;line-height:1.45}',
'.tp-opts button b{display:block;font-size:15px}',
'.tp-opts button span{display:block;font-size:13px;color:#d7c8ff}',
'.tp-opts button[aria-pressed=true]::before{content:"✓ הבחירה שלכם";display:block;font-size:12px;color:var(--lime);font-weight:700}',
'.tp-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}',
'.tp-row>*{flex:1 1 140px}',
/* לפני שטסים */
'.tp details.qa>summary{min-height:44px;display:flex;align-items:center}',
'.tp-check{list-style:none;margin:6px 0;padding:0}',
'.tp-check label{display:flex;align-items:center;gap:10px;min-height:44px;padding:4px 2px;cursor:pointer;font-size:15px}',
'.tp-check input{width:24px;height:24px;flex:0 0 auto;accent-color:var(--lime)}',
'.tp-prog{display:flex;align-items:center;gap:10px;margin:8px 0}',
'.tp-prog progress{flex:1;height:10px;accent-color:var(--lime)}',
'.tp-prog b{white-space:nowrap}',
'.tp-famcount{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}',
'.tp-famcount span{padding:6px 10px;border-radius:12px;background:#ffffff10;font-size:14px}',
'#tp-vax-fold>#vaccines{margin:8px 0 0;box-shadow:none}',
'.tp-links li{margin:8px 0}',
/* בהודו */
'#trip-india.tp-full{position:fixed;inset:0;z-index:9500;margin:0;border-radius:0;overflow:auto;max-width:none;padding:20px 16px 40px}',
'body.tp-fs #goa-chat-btn,body.tp-fs #goa-chat-panel,body.tp-fs #goa-music{display:none!important}',
'#trip-india:fullscreen{overflow:auto;padding:20px 16px 40px;background:#120638}',
'.tp-driver{margin:12px 0;padding:18px;border-radius:18px;background:#fffdf5;color:#141020;direction:ltr;text-align:left;font-size:20px;line-height:1.45}',
'.tp-driver b{display:block;font-size:26px;margin:6px 0}',
'.tp-driver small{display:block;font-size:15px;color:#4a4060;margin-top:8px}',
'.tp label.tp-lbl{display:block;font-size:14px;color:#d7c8ff;margin-top:10px}',
'.tp select{width:100%;font:inherit;color:#fff;background:#0008;border:1px solid #ffffff44;border-radius:14px;padding:10px 12px;margin-top:6px;min-height:44px}',
'.tp select option{color:#000}',
'.tp-hint{font-size:13.5px;color:#cdb8ff;margin-top:10px}',
'.tp a:not(.tp-btn){color:var(--cyan);text-decoration:underline;text-underline-offset:3px}',
'.tp-box .tp-dl{list-style:none;padding:0}',
'.tp-dl li{flex-direction:column;gap:1px;margin:0;padding:8px 0;border-top:1px dashed #ffffff1f}',
'.tp-dl li:first-child{border-top:0;padding-top:2px}',
'.tp-dl time{order:-1;font-size:13.5px}',
'@media(min-width:600px){.tp-dl li{flex-direction:row;justify-content:space-between;align-items:baseline;gap:16px}.tp-dl time{order:0;font-size:14.5px}}',
'.tp details.qa>summary{justify-content:space-between;gap:12px;padding-block:10px;line-height:1.4}',
'.tp details.qa>summary::after{flex:0 0 auto;font-size:12px}',
'.tp-map text{paint-order:stroke;stroke:#0a1f3a;stroke-width:3px;stroke-linejoin:round}',
'@media(min-width:600px){.tp-map{max-width:460px;margin-inline:auto}}',
'.tp h2{text-shadow:0 0 6px rgba(25,240,255,.35);line-height:1.3}',
'.tp-count b{text-shadow:0 0 8px rgba(182,255,59,.35)}',
'.tp-fam button,.tp-mapbtns button{line-height:1.25;padding-inline:10px}',
'.tp-days button[aria-pressed=true] small{color:#fff}',
'.tp button:disabled{opacity:.45;cursor:not-allowed}',
'.tp .tp-primary:disabled{background:#ffffff1a}',
'.tp .tp-primary{background:linear-gradient(90deg,#c4129f,var(--violet))}',
'.tp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
'.tp-legend .tp-tag,.tp-legend .tp-who{background:transparent;border-style:dashed}',
'.tp-links a,.tp-box li>a,.tp a.tp-tel{display:inline-flex;align-items:center;min-height:44px}',
'section.card.tp{padding-bottom:96px}',
'#tp-clinic>.a,#tp-vax>.a{padding-bottom:84px}',
'.tp bdi[dir=ltr]{white-space:nowrap}',
'#trip-status{padding-bottom:28px;margin-bottom:28px}',
'footer{padding-bottom:120px!important}',
'#trip-india.tp-full,#trip-india:fullscreen{padding-bottom:110px}',
'.tp-ico{width:1.15em;height:1.15em;vertical-align:-.2em;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:0 0 auto;margin-inline-end:.15em}',
'.tp-tag .tp-ico,.tp-who .tp-ico{width:1em;height:1em}',
'@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.tp *{transition:none!important;animation:none!important}}'
].join('\n');
document.head.appendChild(h('style',{text:css}));

/* ---------- 1. איפה אנחנו עומדים ---------- */
var DEADLINES=[
 ['אמצע מרץ 2027','להתחיל להגיש e-Visa (המלצת האתר)'],
 ['8.4.2027','הדד־ליין להגשת e-Visa לכל נוסע'],
 ['ביום ההגשה','דרכון בתוקף 6 חודשים לפחות ביום הגשת הוויזה (האתר ממליץ: בתוקף לפחות עד 12.10.2027)'],
 ['12.4.2027 · 11:40','המראה AI140']
];
function nextStep(){
 var t=nowMs();
 if(t>=LAND_HOME)return 'חזרנו הביתה. חג שמח!';
 if(t>=DEPART)return 'אנחנו בטיול - התוכנית של היום מחכה ב"אנחנו בהודו".';
 if(t>=Date.parse('2027-03-15T00:00:00+02:00'))return 'להגיש e-Visa לכל נוסע, עד 8.4 לכל המאוחר - ולוודא שהלינה סגורה.';
 return 'לוודא את טיסות משפחת גרינולד, ולבחור מלון לכל שלב (עם דלת מקשרת) - עדיין שום לינה לא הוזמנה.';
}
function buildStatus(){
 var s=h('section',{id:'trip-status',cls:'tp','aria-labelledby':'tp-st-h'});s.setAttribute('aria-labelledby','tp-st-h');
 s.appendChild(h('h2',{id:'tp-st-h',text:'📍 איפה אנחנו עומדים'}));
 var t=nowMs(),days=Math.ceil((DEPART-t)/864e5),cnt;
 if(t<DEPART)cnt=h('div',{cls:'tp-count',attrs:{role:'timer','aria-live':'off'}},[h('b',{text:String(days)}),h('span',{text:'ימים להמראה · שני 12.4.2027, 11:40'})]);
 else if(t<LAND_HOME)cnt=h('div',{cls:'tp-count'},[h('b',{text:'🌴'}),h('span',{text:'אנחנו בטיול!'})]);
 else cnt=h('div',{cls:'tp-count'},[h('b',{text:'🏠'}),h('span',{text:'הטיול הסתיים'})]);
 s.appendChild(cnt);
 var inTripNow=t>=DEPART&&t<LAND_HOME;
 var NAV=[['🗓️ הלו״ז','trip-days'],['🗺️ מפה','trip-map'],['🗳️ הצבעה','trip-vote'],['🧳 לפני שטסים','trip-fly'],['🇮🇳 אנחנו בהודו','trip-india']];
 if(inTripNow)NAV.unshift(NAV.pop());
 var nav=h('nav',{cls:'tp-nav',attrs:{'aria-label':'קיצורי דרך לטיול'}});
 NAV.forEach(function(x){var a=h('a',{cls:'tp-btn',href:'#'+x[1],text:x[0],onclick:function(e){e.preventDefault();history.replaceState(null,'','#'+x[1]);goTo(x[1]);}});nav.appendChild(a);});
 s.appendChild(nav);
 var dec=h('div',{cls:'tp-box'},[h('h3',null,[tagEl('b'),' מה כבר סגור']),h('ul',null,[
  h('li',{text:'טיסות Air India הלוך וחזור - הוזמנו לאמינוב'}),
  h('li',{text:'טפר: דיווחו על טיסות זהות'}),
  h('li',null,['גרינולד: ',tagEl('o'),' לאמת טיסות'])])]);
 var open=h('div',{cls:'tp-box'},[h('h3',null,[tagEl('o'),' מה עוד פתוח']),h('ul',null,[
  h('li',{text:'לילה בדלהי 12-13.4 - מלון ליד השדה'}),
  h('li',{text:'מלונות לשלושת השלבים בגואה (לא הוזמן כלום)'}),
  h('li',{text:'רעיון אופציונלי: ערב סדר בחב״ד פאלולם ב־21.4 - פתוח'}),
  h('li',{text:'יום ההולדת של רננה 16.4 - רעיון'}),
  h('li',{text:'מעבר אזור ב־22.4 - הצעה'}),
  h('li',{text:'4 מלונות = 3 החלפות, בדיוק המקסימום שביקשתם; באתר יש גם מסלול רגוע עם פחות החלפות'})])]);
 s.appendChild(h('div',{cls:'tp-cols'},[dec,open]));
 s.appendChild(h('p',{cls:'tp-next'},[h('b',{text:'הצעד הבא: '}),nextStep()]));
 var dl=h('ul',{cls:'tp-dl'});DEADLINES.forEach(function(x){dl.appendChild(h('li',null,[h('span',{text:x[1]}),h('time',{text:x[0]})]));});
 s.appendChild(h('div',{cls:'tp-box',style:'margin-top:10px'},[h('h3',{text:'⏰ תאריכים חשובים'}),dl]));
 return s;
}

/* ---------- 3. לו"ז יומי ---------- */
function dayCard(x){
 var c=h('article',{cls:'tp-day',attrs:{'aria-label':'יום '+WDN[x.wd]+' '+x.d+'.4'}});
 var place=x.leg?LEGS[x.leg].name:'בדרך הביתה';c.appendChild(h('header',null,[h('b',{text:x.d+'.4 · יום '+WDN[x.wd],attrs:{role:'heading','aria-level':'3'}}),h('span',{text:place===x.title||place.indexOf(x.title)>-1?place:place+' · '+x.title})]));
 var ul=h('ul',{cls:'tp-items'});
 x.items.forEach(function(it){var li=h('li',null,[h('span',{text:it[2]})]);if(it[3])li.appendChild(h('span',{cls:'tp-note',text:it[3]}));li.appendChild(h('div',{cls:'tp-meta'},[tagEl(it[0]),whoEl(it[1])]));ul.appendChild(li);});
 c.appendChild(ul);return c;
}
function buildDays(){
 var s=h('section',{id:'trip-days',cls:'card tp'});
 s.appendChild(h('h2',{text:'🗓️ הלו״ז יום־יום · 12.4-28.4'}));
 s.appendChild(h('p',{cls:'tp-sub',text:'כרטיס לכל יום. רק הטיסות הוזמנו; כל השאר הצעות או שאלות פתוחות. זמני נסיעה בגואה: לבדוק.'}));
 s.appendChild(h('div',{cls:'tp-legend'},[h('span',{cls:'tp-note',text:'מקרא:'}),tagEl('b'),tagEl('s'),tagEl('o'),whoEl('all'),whoEl('split')]));
 var strip=h('div',{cls:'tp-days',attrs:{role:'group','aria-label':'בחירת יום'}});
 var holder=h('div');var dstat=h('p',{cls:'tp-sr',attrs:{role:'status'}});
 var all=false,cur=load('goa27trip_day',null);
 var today=indiaToday();
 if(!cur){cur=DAYS[0].iso;DAYS.forEach(function(x){if(x.iso===today)cur=x.iso;});}
 var allBtn=h('button',{type:'button',text:'הצגת כל הימים',onclick:function(){all=!all;draw();dstat.textContent=all?'מוצגים כל הימים':'מוצג יום אחד';}});
 function draw(){
  holder.replaceChildren();
  strip.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',String(!all&&b.dataset.iso===cur));});
  allBtn.textContent=all?'יום אחד בכל פעם':'הצגת כל הימים';allBtn.setAttribute('aria-pressed',String(all));
  DAYS.forEach(function(x){if(all||x.iso===cur)holder.appendChild(dayCard(x));});
 }
 DAYS.forEach(function(x){var hasB=x.items.some(function(i){return i[0]==='b';});
  var b=h('button',{type:'button',cls:hasB?'tp-has-b':'',onclick:function(){cur=x.iso;all=false;save('goa27trip_day',cur);draw();dstat.textContent='מוצג '+x.d+'.4';}},[h('b',{text:x.d+'.4'}),h('small',{text:x.wd})]);
  b.dataset.iso=x.iso;b.setAttribute('aria-label',x.d+'.4 יום '+WDN[x.wd]+(hasB?', יש טיסה מוזמנת':''));strip.appendChild(b);});
 s.appendChild(strip);s.appendChild(dstat);s.appendChild(holder);s.appendChild(h('div',{cls:'tp-row'},[allBtn]));
 draw();
 function centerDay(){var on=strip.querySelector('[aria-pressed=true]');if(on&&strip.scrollWidth>strip.clientWidth){var sr=strip.getBoundingClientRect(),br=on.getBoundingClientRect();strip.scrollBy({left:(br.left+br.width/2)-(sr.left+sr.width/2),behavior:'instant'});}}
 setTimeout(centerDay,0);if('IntersectionObserver' in window){var io=new IntersectionObserver(function(e){if(e[0].isIntersecting){centerDay();io.disconnect();}});io.observe(strip);}
 return s;
}

/* ---------- 2. מפה ---------- */
var AREAS=[
 {id:'delhi',x:290,y:62,label:'1 · דלהי',leg:'delhi',hotels:DECISIONS[0].opts.map(function(o){return o[0];}),
  drive:'לפי בדיקת Booking באתר: כ־10 דקות מהמלונות שנבדקו לטרמינל 3, תלוי בתנועה (משוער, לא מאומת)',
  extra:'בדרך חזרה (28.4) אין מלון בדלהי - רק חיבור בשדה.'},
 {id:'north',x:118,y:150,label:'2 · צפון גואה',leg:'north',hotels:DECISIONS[1].opts.map(function(o){return o[0];}),
  drive:'דאבולים-קנדולים כ־60 דקות ('+EST+')',extra:'Calangute / Baga / Candolim / Vagator - אזור הבילויים, לפי ההמלצות באתר.'},
 {id:'goi',x:150,y:262,label:'שדה דאבולים GOI',leg:null,hotels:[],
  drive:'',extra:'לכאן טסים (AI2495 נוחת 14:30 ב־13.4; AI2510 ממריא 23:10 ב־27.4). יש בגואה גם שדה מופה (GOX) בצפון - לא שלנו.'},
 {id:'south',x:172,y:320,label:'4 · סיום (אזור לא הוחלט)',leg:'south',hotels:DECISIONS[3].opts.map(function(o){return o[0];}),
  drive:'מפאלולם ומהשדה: לבדוק',extra:'האתר לא מציין איפה המלונות של השלב הזה. הסימון כאן משוער בלבד: אם זה אזור בין פאלולם לשדה, המעבר מחזיר צפונה וחוסך נסיעה ביום הטיסה. האלטרנטיבה באתר: להישאר בפאלולם עד הסוף (מסלול רגוע).'},
 {id:'palolem',x:210,y:410,label:'3 · פאלולם',leg:'palolem',hotels:DECISIONS[2].opts.map(function(o){return o[0];}),
  drive:'קנדולים-פאלולם כ־2 שעות; דאבולים-פאלולם כ־1:40 ('+EST+')',extra:'כאן גם בית חב״ד (רעיון אופציונלי לערב ב־21.4, פתוח).'}
];
function buildMap(){
 var s=h('section',{id:'trip-map',cls:'card tp'});
 s.appendChild(h('h2',{text:'🗺️ הטיול על המפה'}));
 s.appendChild(h('p',{cls:'tp-sub',text:'מפה סכמטית, לא בקנה מידה, ברמת אזור בלבד. המלונות הם הצעות מהאתר - שום דבר לא הוזמן. זמני הנסיעה שמוצגים הם הערכות של האתר, לא מאומתות; את השאר עוד צריך לבדוק.'}));
 var NS='http://www.w3.org/2000/svg';
 function sv(tag,attrs,text){var n=document.createElementNS(NS,tag);for(var a in attrs)n.setAttribute(a,attrs[a]);if(text)n.textContent=text;return n;}
 var svg=sv('svg',{viewBox:'0 0 360 460',cls:'tp-map',role:'group','aria-label':'מפה סכמטית של אזורי הטיול'});svg.setAttribute('class','tp-map');
 svg.appendChild(sv('title',{},'מפה סכמטית: דלהי, צפון גואה, שדה דאבולים, סיום בדרום, פאלולם'));
 svg.appendChild(sv('text',{x:24,y:250,fill:'#5fb6d9','font-size':'14','font-family':'Rubik,Arial',transform:'rotate(-90 24 250)','text-anchor':'middle'},'הים הערבי'));
 svg.appendChild(sv('path',{d:'M150 96 C112 120 96 150 104 178 C112 210 128 236 138 266 C150 300 160 330 176 360 C188 384 196 410 214 440 L360 440 L360 96 Z',fill:'#1d3b2a',stroke:'#b6ff3b55','stroke-width':'2'}));
 svg.appendChild(sv('text',{x:280,y:300,fill:'#9fd8a0','font-size':'15','font-family':'Rubik,Arial','text-anchor':'middle'},'גואה'));
 svg.appendChild(sv('rect',{x:230,y:16,width:120,height:84,rx:14,fill:'#2a0d55',stroke:'#ff2bd688'}));
 svg.appendChild(sv('text',{x:290,y:36,fill:'#e8dcff','font-size':'11','font-family':'Rubik,Arial','text-anchor':'middle'},'צפון הודו'));
 svg.appendChild(sv('path',{d:'M282 82 C250 150 200 200 156 252',fill:'none',stroke:'#ff9a1f','stroke-width':'2.5','stroke-dasharray':'6 6'}));
 svg.appendChild(sv('text',{x:238,y:176,fill:'#ffd29a','font-size':'12','font-family':'Rubik,Arial','text-anchor':'middle'},'טיסה AI2495 · 13.4 · הוזמן'));
 svg.appendChild(sv('circle',{cx:132,cy:110,r:7,fill:'#777',stroke:'#bbb'}));
 svg.appendChild(sv('text',{x:144,y:114,fill:'#bbb','font-size':'11','font-family':'Rubik,Arial','text-anchor':'end'},'מופה GOX - לא שלנו'));
 svg.appendChild(sv('path',{d:'M118 150 C150 230 190 330 210 410',fill:'none',stroke:'#19f0ff88','stroke-width':'2','stroke-dasharray':'2 6'}));
 svg.appendChild(sv('path',{d:'M210 410 C200 370 180 340 172 320 C164 300 156 282 150 262',fill:'none',stroke:'#19f0ff55','stroke-width':'2','stroke-dasharray':'2 6'}));
 svg.appendChild(sv('text',{x:140,y:292,fill:'#ffd29a','font-size':'11','font-family':'Rubik,Arial','text-anchor':'start'},'טיסה AI2510 · 27.4 · הוזמן'));
 var panel=h('div',{cls:'tp-panel'});var mstat=h('p',{cls:'tp-sr',attrs:{role:'status'}});
 var btns=h('div',{cls:'tp-mapbtns',attrs:{role:'group','aria-label':'בחירת אזור'}});
 var nodes={};
 function pick(id){
  var a=AREAS.filter(function(x){return x.id===id;})[0];if(!a)return;
  Object.keys(nodes).forEach(function(k){nodes[k].classList.toggle('on',k===id);});
  btns.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.id===id));});
  panel.replaceChildren();mstat.textContent='נבחר: '+a.label;
  var head=h('h3',{style:'margin:0 0 6px'},[a.label+' ']);if(a.leg)head.appendChild(tagEl(LEGS[a.leg].tag));else head.appendChild(tagEl('b'));panel.appendChild(head);
  if(!a.leg)panel.appendChild(h('p',{cls:'tp-note',text:FLIGHT_NOTE}));
  if(a.leg)panel.appendChild(h('p',{text:'📅 '+LEGS[a.leg].dates+' · '+LEGS[a.leg].stay}));
  panel.appendChild(h('p',{text:a.extra}));
  if(a.hotels.length){panel.appendChild(h('p',null,[h('b',{text:'מלונות מהרשימה באתר '}),tagEl('s')]));var ul=h('ul');a.hotels.forEach(function(n){ul.appendChild(h('li',null,[n+' ',tagEl('s')]));});panel.appendChild(ul);}
  if(a.drive)panel.appendChild(h('p',{cls:'tp-note',text:'🚐 זמן נסיעה: '+a.drive}));
  if(a.leg)panel.appendChild(h('button',{type:'button',text:'🗳️ להצבעה על המלון',onclick:function(){goTo('trip-vote');}}));
 }
 AREAS.forEach(function(a){
  var g=sv('g',{class:'tp-node','aria-hidden':'true'}); /* למקלדת ולקורא מסך יש את שורת הכפתורים מתחת */
  var col=a.id==='goi'?'#ff9a1f':(a.id==='delhi'?'#ff2bd6':'#19f0ff');
  g.appendChild(sv('circle',{class:'hit',cx:a.x,cy:a.y,r:24}));
  g.appendChild(a.id==='south'?sv('circle',{class:'dot',cx:a.x,cy:a.y,r:11,fill:'#0a1f3a',stroke:col,'stroke-width':'2.5','stroke-dasharray':'4 3'}):sv('circle',{class:'dot',cx:a.x,cy:a.y,r:a.id==='goi'?8:11,fill:col}));
  var tx=a.id==='delhi'?a.x:a.x+18,anchor=a.id==='delhi'?'middle':'end' /* RTL: end = grows to the right of the dot */,ty=a.id==='delhi'?a.y+28:a.y+5;
  g.appendChild(sv('text',{x:tx,y:ty,fill:'#fff','font-size':'14','font-weight':'700','font-family':'Rubik,Arial','text-anchor':anchor,'paint-order':'stroke',stroke:'#0b0420','stroke-width':'3'},a.label));
  g.addEventListener('click',function(){pick(a.id);});
  nodes[a.id]=g;svg.appendChild(g);
  var b=h('button',{type:'button',text:a.label,onclick:function(){pick(a.id);}});b.dataset.id=a.id;btns.appendChild(b);
 });
 s.appendChild(svg);s.appendChild(btns);s.appendChild(mstat);s.appendChild(panel);
 pick('north');
 return s;
}

/* ---------- 4. הצבעה ---------- */
/* VotesStore: שני מימושים מאחורי דגל אחד.
   REMOTE_VOTES=false (ברירת מחדל, וכך באתר החי): הצבעה אישית במכשיר בלבד, localStorage.
   המימוש המשותף הוא הכנה בלבד: אין לו כתובת שרת באתר, והוא נבדק רק מול mock מקומי (#demo-votes). */
/* כבוי כברירת מחדל. נדלק רק אם הדף מגדיר במפורש window.GoaTripConfig = {remoteVotes:{enabled:true, base, castPath, tallyPath, minePath, params, apiKey}}.
   באתר אין הגדרה כזו, ולכן ההצבעה באתר החי נשארת אישית במכשיר. */
var REMOTE_CFG=(window.GoaTripConfig&&window.GoaTripConfig.remoteVotes)||null;
var REMOTE_VOTES=!!(REMOTE_CFG&&REMOTE_CFG.enabled===true&&REMOTE_CFG.base&&REMOTE_CFG.castPath&&REMOTE_CFG.tallyPath&&REMOTE_CFG.minePath);
var VotesStore={
 local:function(){
  var KEY='goa27trip_votes';
  function all(){return load(KEY,{});}
  return {
   kind:'local',shared:false,
   mine:function(fid){return Promise.resolve(all()[fid]||{});},
   cast:function(fid,decision,opt){var v=all();v[fid]=v[fid]||{};if(opt==null)delete v[fid][decision];else v[fid][decision]=opt;save(KEY,v);return Promise.resolve(true);},
   clear:function(fid){var v=all();delete v[fid];save(KEY,v);return Promise.resolve(true);},
   tally:function(){return Promise.resolve(null);} /* אין סיכום משותף במכשיר אחד */
  };
 },
 /* cfg: {base, castPath, tallyPath, apiKey, fetchImpl} - כולם חובה, אין ברירות מחדל. קוד משפחה = סוד שהמארגן מחלק. */
 remote:function(cfg){
  var f=cfg.fetchImpl||window.fetch.bind(window);
  var P=cfg.params||{code:'code',decision:'decision',option:'option'}; /* שמות הפרמטרים בצד השרת */
  function gated(path,code,decision){var b={};b[P.code]=String(code);b[P.decision]=decision;return rpc(path,b).then(function(res){if(!res||res.ok===false){var e=new Error('remote-403');e.detail=res&&res.error;throw e;}return res;});}
  function rpc(name,body){
   return f(cfg.base+'/'+name,{method:'POST',headers:{'apikey':cfg.apiKey,'Authorization':'Bearer '+cfg.apiKey,'Content-Type':'application/json'},body:JSON.stringify(body)})
    .then(function(r){if(!r.ok)return r.text().then(function(t){var e=new Error('remote-'+r.status);e.detail=t;throw e;});return r.json();});
  }
  return {
   kind:'remote',shared:true,
   cast:function(code,decision,opt){var b={};b[P.code]=String(code);b[P.decision]=decision;b[P.option]=opt==null?null:String(opt);return rpc(cfg.castPath,b).then(function(res){if(res&&res.ok===false){var e=new Error('remote-403');e.detail=res.error;throw e;}return res;});},
   /* שתי הקריאות דורשות קוד משפחה תקף. tally מחזיר {ok, totals:{option:count}} בלבד; mine מחזיר את הבחירה של המשפחה עצמה */
   tally:function(code,decision){return gated(cfg.tallyPath,code,decision);},
   mine:function(code,decision){return gated(cfg.minePath,code,decision);}
  };
 }
};
window.GoaVotesStore=VotesStore;

function voteOptions(container,d,selected,onPick){
 var grid=h('div',{cls:'tp-opts'});
 d.opts.forEach(function(o,i){
  var lines=[h('b',null,[h('bdi',{text:o[0],lang:/[A-Za-z]/.test(o[0])?'en':'he'})])];
  if(o[1])lines.push(h('span',null,['ציון ב-Booking: ',h('bdi',{text:o[1],dir:'ltr'})]));
  if(o[2]){var pr=h('span',null,['מחיר באתר: ']);pr.appendChild(bidi(o[2]));lines.push(pr);lines.push(h('span',{text:'לפי Booking ב־20.10.2026, לפני מסים, אינדיקטיבי בלבד'}));}
  if(o[3])lines.push(h('span',{text:o[3]}));
  lines.push(h('span',{text:'דלת מקשרת: לא ידוע - לבדוק'}));
  var b=h('button',{type:'button',onclick:function(){onPick(i);}},lines);b.dataset.fk='opt|'+d.id+'|'+i;
  b.setAttribute('aria-pressed',String(selected===i));grid.appendChild(b);
 });
 container.appendChild(grid);
}
window.GoaTripData={phoneLine:phoneLine,DECISIONS:DECISIONS,FAMILIES:FAMILIES,voteOptions:voteOptions,h:h,tagEl:tagEl,familyPicker:familyPicker,copyText:copyText,fam:fam};

function buildVote(){
 if(REMOTE_VOTES)return buildSharedVote(REMOTE_CFG);
 var store=VotesStore.local(); /* REMOTE_VOTES כבוי: באתר החי תמיד מקומי */
 var s=h('section',{id:'trip-vote',cls:'card tp'});
 s.appendChild(h('h2',{text:'🗳️ מצביעים על ההחלטות הפתוחות'}));
 s.appendChild(h('p',{cls:'tp-local',text:'הצבעה אישית במכשיר, לא משותפת'}));
 s.appendChild(h('p',{cls:'tp-sub',text:'הבחירות נשמרות רק בטלפון הזה, ואף אחד אחר לא רואה אותן. כדי לשתף - מעתיקים את ההצבעה ושולחים לקבוצה.'}));
 var famId=load('goa27trip_family',null);
 var body=h('div');
 function draw(){
  var fk=focusKey();
  body.replaceChildren();
  body.appendChild(familyPicker('בחירת משפחה להצבעה',famId,function(id){famId=id;save('goa27trip_family',id);draw();}));
  if(!famId){body.appendChild(h('p',{text:'בוחרים משפחה, ואז לוחצים על האפשרות המועדפת בכל החלטה.'}));return;}
  store.mine(famId).then(function(mine){
   DECISIONS.forEach(function(d){
    var box=h('div',{cls:'tp-dec',attrs:{role:'group','aria-label':d.q}});
    box.appendChild(h('h3',null,[d.q+' ',tagEl('o')]));
    voteOptions(box,d,mine[d.id],function(i){store.cast(famId,d.id,mine[d.id]===i?null:i).then(draw);});
    body.appendChild(box);
   });
   var f=fam(famId);
   function msg(){var L=['🗳️ ההצבעה של משפחת '+f.name+' (הצבעה אישית מהמכשיר)'];DECISIONS.forEach(function(d){L.push('• '+d.q+': '+(mine[d.id]!=null?d.opts[mine[d.id]][0]:'עוד לא בחרנו'));});L.push('שום דבר לא הוזמן - זו רק הצבעה.');return L.join('\n');}
   var copy=h('button',{type:'button',cls:'tp-primary',text:'📋 העתקת ההצבעה שלנו',onclick:function(){copyText(msg(),copy,'הועתק ✓ להדביק בקבוצה');}});
   var wa=h('a',{cls:'tp-btn',text:'שליחה לקבוצה בוואטסאפ',href:'https://wa.me/?text='+encodeURIComponent(msg()),target:'_blank',rel:'noopener'});
   var clr=h('button',{type:'button',text:'ניקוי ההצבעה שלנו',onclick:function(){if(window.confirm('למחוק את ההצבעה של משפחת '+f.name+' מהטלפון הזה?'))store.clear(famId).then(draw);}});
   clr.dataset.fk='vote-clear';copy.dataset.fk='vote-copy';
   body.appendChild(h('div',{cls:'tp-row'},[copy,wa,clr]));
   refocus(body,fk);
  });
  refocus(body,fk);
 }
 draw();s.appendChild(body);
 return s;
}

/* הצבעה משותפת: רק כש-REMOTE_VOTES דלוק. קוד המשפחה נשמר ב-sessionStorage בלבד. */
function buildSharedVote(cfg){
 var store=VotesStore.remote(cfg);
 var s=h('section',{id:'trip-vote',cls:'card tp'});
 s.appendChild(h('h2',{text:'🗳️ מצביעים על ההחלטות הפתוחות'}));
 s.appendChild(h('p',{cls:'tp-local',text:'הצבעה משותפת למשפחות'}));
 s.appendChild(h('p',{cls:'tp-sub',text:'כל משפחה מצביעה עם הקוד שקיבלה מהמארגן, ורואה את הבחירה שלה ואת מספר הקולות לכל אפשרות. שום דבר לא מוזמן.'}));
 var code='';try{code=sessionStorage.getItem('goa27trip_code')||'';}catch(e){}
 var inp=h('input',{type:'text',id:'tp-vote-code',autocomplete:'off',dir:'ltr',value:code,attrs:{'aria-describedby':'tp-vote-msg'}});
 var msg=h('p',{cls:'tp-err',id:'tp-vote-msg',attrs:{role:'alert'}});
 var who=h('p',{cls:'tp-note',attrs:{role:'status'}});
 function fail(t){msg.textContent=t;inp.setAttribute('aria-invalid','true');inp.focus();}
 function errText(e){return e.message==='remote-403'?'הקוד לא מוכר. בודקים שוב מול המארגן.':(/^remote-4/.test(e.message)?'הבקשה לא התקבלה. נסו שוב.':'אין חיבור כרגע - ההצבעה לא נשמרה. נסו שוב בעוד רגע.');}
 var save=h('button',{type:'button',text:'שמירת הקוד בטלפון לביקור הזה',onclick:function(){code=inp.value.trim();try{sessionStorage.setItem('goa27trip_code',code);}catch(e){}msg.textContent='';inp.removeAttribute('aria-invalid');who.textContent=code?'הקוד נשמר עד סגירת הדפדפן.':'';draw();}});
 s.appendChild(h('div',{cls:'tp-box'},[h('label',{cls:'tp-lbl',htmlFor:'tp-vote-code',text:'קוד המשפחה'}),inp,h('div',{cls:'tp-row'},[save]),msg,who]));
 var body=h('div');s.appendChild(body);
 function optName(d,o){return d.opts[+o]?d.opts[+o][0]:'?';}
 function draw(){
  var fk=focusKey();
  body.replaceChildren();
  var c=inp.value.trim();
  DECISIONS.forEach(function(d){
   var box=h('div',{cls:'tp-dec',attrs:{role:'group','aria-label':d.q}});
   box.appendChild(h('h3',null,[d.q+' ',tagEl('o')]));
   var res=h('div',{cls:'tp-panel'});
   function pick(mineOpt){return function(i){
    var cc=inp.value.trim();msg.textContent='';inp.removeAttribute('aria-invalid');
    if(!cc){fail('צריך להזין את קוד המשפחה קודם.');return;}
    store.cast(cc,d.id,mineOpt===i?null:i).then(function(r){if(r&&r.family)who.textContent='מצביעים בתור משפחת '+r.family;draw();},function(e){fail(errText(e));});
   };}
   body.appendChild(box);
   if(!c){
    voteOptions(box,d,null,pick(null));box.appendChild(res);
    res.appendChild(h('p',{text:'הזינו את קוד המשפחה כדי לראות את הבחירה שלכם ואת הסיכום.'}));
    return;
   }
   Promise.all([store.mine(c,d.id),store.tally(c,d.id)]).then(function(arr){
    var m=arr[0],t=arr[1],mineOpt=(m&&m.option!=null)?+m.option:null;
    if(m&&m.family)who.textContent='מצביעים בתור משפחת '+m.family;
    voteOptions(box,d,mineOpt,pick(mineOpt));box.appendChild(res);
    res.appendChild(h('p',{text:mineOpt!=null?'הבחירה שלכם: '+optName(d,mineOpt):'עוד לא בחרתם.'}));
    var keys=Object.keys((t&&t.totals)||{});
    if(!keys.length){res.appendChild(h('p',{text:'עוד אין קולות בהחלטה הזו.'}));}
    else{res.appendChild(h('p',{cls:'tp-note',text:'סיכום:'}));var tl=h('ul');keys.forEach(function(o){tl.appendChild(h('li',{text:optName(d,o)+' - '+t.totals[o]}));});res.appendChild(tl);}
    refocus(body,fk);
   },function(e){voteOptions(box,d,null,pick(null));box.appendChild(h('p',{cls:'tp-err',text:errText(e)}));});
  });
 }
 draw();
 return s;
}

/* ---------- 5. לפני שטסים ---------- */
var PACK=[
 ['docs','🛂 e-Visa הוגשה לכל אחד מבני המשפחה'],
 ['eta','🖨️ אישור ה-e-Visa מודפס לכל נוסע'],
 ['pass','📘 דרכונים בתוקף 6 חודשים לפחות בעת ההגשה'],
 ['passcopy','📄 צילום של כל הדרכונים, בנפרד מהמקור'],
 ['ins','🛡️ ביטוח נסיעות לכל המשפחה'],
 ['tickets','🎫 אישורי הטיסות בטלפון ומודפסים'],
 ['adapter','🔌 מתאם שקע אוניברסלי (שקעים C/D/M)'],
 ['hats','🧢 כובע לכל אחד'],
 ['sun','🧴 קרם הגנה'],
 ['bottles','💧 בקבוקי מים רב־פעמיים'],
 ['light','👕 בגדים קלים ונושמים'],
 ['swim','🩱 בגדי ים'],
 ['sandals','🩴 סנדלים או כפכפים'],
 ['kidsbag','🎒 תיק יד לילדים: משחק, ספר, אוזניות'],
 ['cash','💵 קצת מזומן לשווקים ומוניות']
];
/* מסלולים למרפאת מטיילים - רק מעמודים רשמיים שנפתחו ונקראו ב־28.11.2026. ספקים שלא נבדקו לא מוצגים. */
var CHECKED='נבדק 28.11.2026';
function phoneLine(list){var sp=h('span',{cls:'tp-note'},['☎ טלפון: ']);list.forEach(function(p,i){if(i)sp.appendChild(document.createTextNode(' או '));var a=h('a',{cls:'tp-tel',href:'tel:'+p[0].replace(/[^\d*+]/g,'').replace('*','%2A'),attrs:{'aria-label':'חיוג '+p[0]}},[h('bdi',{text:p[0],dir:'ltr'})]);sp.appendChild(a);if(p[1])sp.appendChild(document.createTextNode(' ('+p[1]+')'));});return sp;}
var CLINIC=[
 {name:'משרד הבריאות: מידע בריאותי למטיילים',url:'https://www.gov.il/he/departments/topics/travelers-health',type:'מידע',note:'עמוד מרכזי עם קישורים: חיסונים לנוסעים, מרפאת מטיילים, נשיאת תרופות, חצבת למטיילים, ובדיקה במאגר החיסונים הדיגיטלי. פרטי ההמלצות בעמודים המקושרים - לא נבדק, בדקו באתר משרד הבריאות.'},
 {name:'מרפאת מטיילים דיגיטלית, מרכז רפואי וולפסון',url:'https://www.gov.il/he/service/wolfson-travelers-clinic',type:'טלפון',phone:[['050-4029955','']],hours:'א׳-ה׳ 08:00-15:00',fee:'בתשלום, הסכום לא נבדק',note:'ייעוץ דיגיטלי: קובעים תור, ממלאים שאלון רפואי מקוון, מקבלים בקשת תשלום; אחרי הייעוץ קובעים תור לחיסונים לפי הפניית הרופא. קישור הזמנה מקוון ישיר - לא נבדק.'},
 {name:'משרד הבריאות, מחוז תל אביב: חיסונים לנוסעים',url:'https://www.gov.il/he/government-service-branches/moh-tel-aviv-vaccination-abroad',type:'טלפון',phone:[['*5400','קול הבריאות'],['08-6241010','']],hours:'ימי שני 08:00-14:00 (רופא 08:00-12:30, אחות 08:00-14:00)',fee:'לא נבדק',note:'תור רק דרך קול הבריאות. רחוב הארבעה 12, תל אביב, קומה 1, חדר 103. משרת יישובים לפי רשימה בעמוד (בהם תל אביב-יפו, רמת גן, גבעתיים, חולון, בת ים, הרצליה, בני ברק).'},
 {name:'מרפאת מטיילים, מרכז רפואי בני ציון, חיפה',url:'https://www.gov.il/he/departments/units/travelers_clinicbz',type:'טלפון',phone:[['04-8359055','']],hours:'קביעת תורים בטלפון, כל יום 08:00-15:00',fee:'לא נבדק',note:'קביעת תור בטלפון.'}
];
function buildFly(){
 var s=h('section',{id:'trip-fly',cls:'card tp'});
 s.appendChild(h('h2',{text:'🧳 לפני שטסים'}));
 s.appendChild(h('p',{cls:'tp-sub',text:'ויזה, דרכונים, ביטוח, אזור החיסונים ורשימת אריזה לכל משפחה. הסימונים נשמרים רק בטלפון הזה.'}));
 /* ויזה, דרכון, ביטוח */
 var docs=h('div',{cls:'tp-box'},[h('h3',{text:'🛂 ויזה, דרכון וביטוח'}),h('ul',null,[
  h('li',null,['e-Visa מגישים באתר הרשמי של ממשלת הודו, לכל נוסע בנפרד. ',h('b',{text:'לכל המאוחר עד 8.4.2027'}),' (האתר ממליץ כבר באמצע מרץ). ',h('a',{href:'https://indianvisaonline.gov.in/evisa/',target:'_blank',rel:'noopener',text:'לאתר הרשמי'})]),
  h('li',{text:'דרכון בתוקף 6 חודשים לפחות ביום ההגשה, עם שני עמודים ריקים. ליתר ביטחון: בתוקף לפחות עד 12.10.2027.'}),
  h('li',{text:'ביטוח נסיעות מקיף לכל המשפחה - רפואי, ביטולים וכבודה.'})])]);
 s.appendChild(docs);
 /* רשימת אריזה */
 var packState=load('goa27trip_pack',{}),famId=load('goa27trip_family',null);
 var packBox=h('div');
 function drawPack(){
  var fk=focusKey();
  packBox.replaceChildren();
  packBox.appendChild(h('h3',{text:'✅ רשימת הכנות ואריזה'}));
  packBox.appendChild(familyPicker('בחירת משפחה לרשימה',famId,function(id){famId=id;save('goa27trip_family',id);drawPack();}));
  var fc=h('div',{cls:'tp-famcount',attrs:{'aria-label':'התקדמות לפי משפחה'}});
  FAMILIES.forEach(function(f){var st=packState[f.id]||{},n=PACK.filter(function(p){return st[p[0]];}).length;fc.appendChild(h('span',{text:f.name+': '+n+'/'+PACK.length}));});
  packBox.appendChild(fc);
  if(!famId){packBox.appendChild(h('p',{text:'בוחרים משפחה כדי לסמן.'}));return;}
  var st=packState[famId]=packState[famId]||{};
  var done=PACK.filter(function(p){return st[p[0]];}).length;
  var pr=h('progress',{max:PACK.length,value:done});pr.setAttribute('aria-label','התקדמות משפחת '+fam(famId).name);
  packBox.appendChild(h('div',{cls:'tp-prog'},[pr,h('b',{text:done+' מתוך '+PACK.length})]));
  var ul=h('ul',{cls:'tp-check'});
  PACK.forEach(function(p){var cb=h('input',{type:'checkbox',checked:!!st[p[0]],onchange:function(){if(this.checked)st[p[0]]=1;else delete st[p[0]];save('goa27trip_pack',packState);drawPack();var again=packBox.querySelector('input[data-k="'+p[0]+'"]');if(again)again.focus();}});cb.dataset.k=p[0];
   ul.appendChild(h('li',null,[h('label',null,[cb,h('span',{text:p[1]})])]));});
  packBox.appendChild(ul);
  refocus(packBox,fk);
 }
 drawPack();
 s.appendChild(h('details',{cls:'qa',open:true},[h('summary',{text:'🧳 רשימת אריזה והכנות לפי משפחה'}),h('div',{cls:'a'},[packBox])]));
 /* מרפאת מטיילים - מידע וקישורים רשמיים */
 var clinic=h('div',{cls:'a'});
 clinic.appendChild(h('p',{text:'מידע כללי בלבד, לא ייעוץ רפואי ולא נבדק על ידי רופא. ההחלטות האישיות - מול מרפאת מטיילים או רופא. האתר לא קובע תור ולא שולח שום פרטים.'}));
 var cl=h('ul',{cls:'tp-links'});
 CLINIC.forEach(function(c){var li=h('li',null,[c.url?h('a',{href:c.url,target:'_blank',rel:'noopener',text:c.name}):h('b',{text:c.name}),' ',h('span',{cls:'tp-tag tp-o',text:c.type})]);if(c.phone){li.appendChild(phoneLine(c.phone));var hs=h('span',{cls:'tp-note'},['🕗 שעות: ']);hs.appendChild(bidi(c.hours));li.appendChild(hs);li.appendChild(h('span',{cls:'tp-note',text:'💳 עלות: '+c.fee}));}if(c.note)li.appendChild(h('span',{cls:'tp-note',text:c.note}));li.appendChild(h('span',{cls:'tp-note',text:CHECKED}));cl.appendChild(li);});
 clinic.appendChild(cl);
 clinic.appendChild(h('p',{cls:'tp-note',text:'כל קישור כאן נפתח ונקרא בעמוד הרשמי ב־28.11.2026. שום תור לא נקבע ושום טופס לא נשלח.'}));
 cl=null;
 s.appendChild(h('details',{cls:'qa',id:'tp-clinic'},[h('summary',{text:'🏥 מרפאת מטיילים: מידע רשמי ואיך קובעים תור'}),clinic]));
 /* אזור החיסונים - מועבר לכאן כמו שהוא */
 var clinicDone=load('goa27trip_clinic',{});
 var vaxSum=h('div',{cls:'a'});
 vaxSum.appendChild(h('p',{text:'האזור האישי לרישום מה שמופיע בפנקס החיסונים - אותו אזור שהיה באתר, בלי שום שינוי בהתנהגות או בכללי הפרטיות. מידע בלבד; ההחלטות במרפאת המטיילים.'}));
 var famc=h('div');
 function drawClinic(){
  famc.replaceChildren();
  famc.appendChild(h('p',{cls:'tp-note',text:'סימון בלי שום מידע רפואי: מי כבר סגר בירור או תור מול מרפאת מטיילים.'}));
  var row=h('div',{cls:'tp-famcount'});
  FAMILIES.forEach(function(f){var st=clinicDone[f.id]||{},n=f.people.filter(function(p){return st[p[0]];}).length;row.appendChild(h('span',{text:f.name+': '+n+'/'+f.people.length}));});
  famc.appendChild(row);
  FAMILIES.forEach(function(f){var st=clinicDone[f.id]=clinicDone[f.id]||{};var ul=h('ul',{cls:'tp-check',attrs:{'aria-label':'משפחת '+f.name}});
   f.people.forEach(function(p){var cb=h('input',{type:'checkbox',checked:!!st[p[0]],onchange:function(){if(this.checked)st[p[0]]=1;else delete st[p[0]];save('goa27trip_clinic',clinicDone);drawClinic();var a=famc.querySelector('input[data-k="'+f.id+'-'+p[0]+'"]');if(a)a.focus();}});cb.dataset.k=f.id+'-'+p[0];
    ul.appendChild(h('li',null,[h('label',null,[cb,h('span',{text:p[1]+' ('+f.name+') - סגרנו מול המרפאה'})])]));});
   famc.appendChild(h('details',{cls:'qa'},[h('summary',{text:'משפחת '+f.name}),h('div',{cls:'a'},[ul])]));});
 }
 drawClinic();vaxSum.appendChild(famc);
 var fold=h('details',{cls:'qa',id:'tp-vax-fold'},[h('summary',{text:'💉 פתיחת אזור החיסונים האישי'})]);
 vaxSum.appendChild(fold);
 s.appendChild(h('details',{cls:'qa',id:'tp-vax'},[h('summary',{text:'💉 אזור החיסונים'}),vaxSum]));
 return s;
}
function moveVaccines(){
 var vx=document.getElementById('vaccines'),fold=document.getElementById('tp-vax-fold');
 if(!vx||!fold)return false;
 fold.appendChild(vx);return true;
}
function openVaxFromHash(){
 if(location.hash!=='#vaccines')return;
 var a=document.getElementById('tp-vax'),b=document.getElementById('tp-vax-fold');if(a)a.open=true;if(b)b.open=true;
 var vx=document.getElementById('vaccines');if(vx)requestAnimationFrame(function(){vx.scrollIntoView({block:'start'});});
}

/* ---------- 6. אנחנו בהודו ---------- */
function buildIndia(){
 var s=h('section',{id:'trip-india',cls:'card tp'});
 var addr=load('goa27trip_addr',{});
 var famId=load('goa27trip_family',null);
 var dest=load('goa27trip_dest','hotel');
 var body=h('div');
 function legFor(iso){var d=DAYS.filter(function(x){return x.iso===iso;})[0];return d;}
 function draw(){
  var fk=focusKey();
  body.replaceChildren();
  var top=h('div',{cls:'tp-row',style:'margin-top:0'});
  var isFull=!!document.fullscreenElement||s.classList.contains('tp-full');
  var fsBtn=h('button',{type:'button',text:isFull?'✕ יציאה ממסך מלא':'⛶ מסך מלא',onclick:toggleFull});fsBtn.dataset.fk='fs';
  top.appendChild(fsBtn);
  body.appendChild(top);
  var today=indiaToday(),d=legFor(today),inTrip=!!d;
  if(!d)d=legFor(load('goa27trip_iday',DAYS[0].iso))||DAYS[0];
  body.appendChild(h('h3',{text:inTrip?'📅 התוכנית של היום':'📅 תצוגה מקדימה (הטיול עוד לא התחיל)'}));
  var nav=h('div',{cls:'tp-row',style:'margin-top:0'});
  var idx=DAYS.indexOf(d);
  if(!inTrip){
   nav.appendChild(h('button',{type:'button',attrs:{'data-fk':'iprev'},text:'→ יום קודם',disabled:idx===0,onclick:function(){save('goa27trip_iday',DAYS[idx-1].iso);draw();}}));
   nav.appendChild(h('button',{type:'button',attrs:{'data-fk':'inext'},text:'יום הבא ←',disabled:idx===DAYS.length-1,onclick:function(){save('goa27trip_iday',DAYS[idx+1].iso);draw();}}));
   body.appendChild(nav);
  }
  body.appendChild(dayCard(d));
  /* מלון הלילה */
  if(d.leg){
   var L=LEGS[d.leg];
   var inp=h('input',{type:'text',id:'tp-addr',value:addr[d.leg]||'',placeholder:'למלא כשהמלון ייסגר',autocomplete:'off',dir:'auto',oninput:function(){addr[d.leg]=this.value;save('goa27trip_addr',addr);var dc=body.querySelector('.tp-driver');if(dc)fillDriver(dc,d);}});
   body.appendChild(h('div',{cls:'tp-box'},[h('h3',null,['🏨 '+L.name+' · '+L.dates+' ',tagEl('o')]),h('p',{text:L.stay+'. כתובת: '+(addr[d.leg]?'נשמרה במכשיר':'למלא')}),
    h('label',{cls:'tp-lbl',htmlFor:'tp-addr',text:'כתובת המלון (נשמרת רק בטלפון הזה)'}),inp]));
  }
  /* כרטיס לנהג */
  body.appendChild(h('h3',{text:'🚕 כרטיס לנהג (באנגלית)'}));
  body.appendChild(h('p',{cls:'tp-lbl',text:'כמה אנחנו ברכב? בוחרים משפחה:'}));
  body.appendChild(familyPicker('כמה אנחנו ברכב',famId,function(id){famId=id;save('goa27trip_family',id);draw();}));
  var sel=h('select',{id:'tp-dest',onchange:function(){dest=this.value;save('goa27trip_dest',dest);fillDriver(card,d);}});
  [['hotel','המלון שלנו'],['goi','שדה התעופה דאבולים (GOI)'],['chabad','בית חב״ד פאלולם'],['del','שדה התעופה בדלהי, טרמינל 3']].forEach(function(o){var op=h('option',{value:o[0],text:o[1]});if(o[0]===dest)op.selected=true;sel.appendChild(op);});
  body.appendChild(h('label',{cls:'tp-lbl',htmlFor:'tp-dest',text:'לאן נוסעים?'}));body.appendChild(sel);
  var card=h('div',{cls:'tp-driver',attrs:{lang:'en',dir:'ltr'}});fillDriver(card,d);body.appendChild(card);
  body.appendChild(h('p',{cls:'tp-hint',text:'בכרטיס אין טלפון וכתובת, חוץ ממה שהמשפחה הקלידה בעצמה.'}));
  body.appendChild(h('p',{cls:'tp-hint',text:'💡 להוספה למסך הבית: באייפון - כפתור השיתוף ואז "הוספה למסך הבית"; באנדרואיד - תפריט ⋮ ואז "הוספה למסך הבית".'}));
  function toggleFull(){
   var el=s;
   if(document.fullscreenElement){document.exitFullscreen();return;}
   if(s.classList.contains('tp-full')){s.classList.remove('tp-full');document.body.classList.remove('tp-fs');fsBtn.textContent='⛶ מסך מלא';return;}
   function fallback(){s.classList.add('tp-full');document.body.classList.add('tp-fs');fsBtn.textContent='✕ יציאה ממסך מלא';}
   if(el.requestFullscreen){el.requestFullscreen().catch(fallback);}else fallback();
  }
  document.onfullscreenchange=function(){fsBtn.textContent=document.fullscreenElement?'✕ יציאה ממסך מלא':'⛶ מסך מלא';};
  refocus(body,fk);
 }
 document.addEventListener('keydown',function(e){if(e.key==='Escape'&&s.classList.contains('tp-full')){s.classList.remove('tp-full');document.body.classList.remove('tp-fs');draw();}});
 function fillDriver(card,d){
  card.replaceChildren();
  var f=famId?fam(famId):null,c=f?counts(f):null;
  var where;
  if(dest==='hotel'){var a=d.leg&&addr[d.leg];where=a?a:'Our hotel (address: to be filled in)';}
  else if(dest==='goi')where='Goa Dabolim Airport (GOI) - not Mopa (GOX)';
  else if(dest==='chabad')where='Chabad House Palolem, Main Street, near Old Syndicate Bank, Palolem, Canacona';
  else where='Delhi Airport, Terminal 3';
  card.appendChild(document.createTextNode('Hello! Please take us to:'));
  card.appendChild(h('b',{text:where}));
  if(c)card.appendChild(h('div',{text:'We are '+c.a+' adults and '+c.k+' children.'}));
  card.appendChild(h('div',{text:'Please drive slowly and carefully. Thank you!'}));
 }
 s.appendChild(h('h2',{text:'🇮🇳 אנחנו בהודו'}));
 s.appendChild(h('p',{cls:'tp-sub',text:'התוכנית של היום, מלון הלילה וכרטיס באנגלית להראות לנהג. בלי כתובות שלא הוכנסו בידיים.'}));
 draw();s.appendChild(body);
 return s;
}

/* ---------- הרכבה ---------- */
function mount(){
 var hero=document.querySelector('header.hero'),main=document.querySelector('main');
 if(!hero||!main)return;
 var wrap=h('div',{cls:'tp-wrap'},[buildStatus()]);
 hero.parentNode.insertBefore(wrap,hero.nextSibling);
 var galBtn=document.getElementById('gal-link');
 var anchor=galBtn&&galBtn.closest('section');
 var frag=document.createDocumentFragment();
 [buildIndia(),buildDays(),buildMap(),buildVote(),buildFly()].forEach(function(x){frag.appendChild(x);});
 if(anchor&&anchor.parentNode===main)main.insertBefore(frag,anchor.nextSibling);else main.appendChild(frag);
 if(!moveVaccines()){var tries=0,iv=setInterval(function(){if(moveVaccines()||++tries>40){clearInterval(iv);openVaxFromHash();}},100);}else openVaxFromHash();
 document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href="#vaccines"]');if(!a)return;var x=document.getElementById('tp-vax'),y=document.getElementById('tp-vax-fold');if(x)x.open=true;if(y)y.open=true;});
 if(['#trip-status','#trip-days','#trip-map','#trip-vote','#trip-fly','#trip-india'].indexOf(location.hash)>-1)requestAnimationFrame(function(){goTo(location.hash.slice(1));});
}
/* מצב הדגמה בלבד: #demo-votes / #demo-health טוענים את demo.js. בלי ה-hash הזה הקובץ לא נטען בכלל. */
function maybeDemo(){
 if(location.hash!=='#demo-votes'&&location.hash!=='#demo-health')return;
 if(window.GoaDemo){window.GoaDemo.open(location.hash);return;}
 if(document.getElementById('tp-demo-js'))return;
 var sc=document.createElement('script');sc.id='tp-demo-js';sc.src='demo.js?v=1';sc.onload=function(){if(window.GoaDemo)window.GoaDemo.open(location.hash);};document.body.appendChild(sc);
}
window.addEventListener('hashchange',maybeDemo);
function start(){mount();watchIcons();maybeDemo();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
