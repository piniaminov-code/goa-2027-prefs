/* פיני טורס: אזור אישי לרישום פנקס חיסונים לקראת הטיול להודו.
   פרטיות מובנית: תמונות הפנקס והרישום נשארים במכשיר בלבד. הרישום נשמר בזיכרון
   המקומי של הדפדפן (localStorage) במכשיר הזה; התמונות חיות רק עד רענון הדף.
   שום דבר לא נשלח לשרת או לאתר. סיכום יוצא רק בפעולה מפורשת של המשתמש
   (הורדה או שיתוף). האזור מסדר את מה שמתועד בפנקס ולא קובע חיסונים -
   ההחלטה הרפואית שייכת לרופא מרפאת המטיילים. */
(function(){
'use strict';
var FALLBACK_FAMILIES=[
{id:'aminov',name:'אמינוב',people:[['pini','פיני',0],['shani','שני',0],['lian','ליאן',11],['agam','אגם',8],['mia','מיה',5]]},
{id:'teper',name:'טפר',people:[['liran','לירן',0],['yafit','יפית',0],['asaf','אסף',11],['guy-teper','גיא',9],['roi','רועי',7]]},
{id:'greenwald',name:'גרינולד',people:[['guy-greenwald','גיא',0],['renana','רננה',0],['emily','אמילי',11],['ella','אלה',7]]}];
var FAMILIES=(window.GoaPersonalQuestions&&window.GoaPersonalQuestions.families)||FALLBACK_FAMILIES;

var VACCINES=[
{id:'hepA',label:'צהבת A',india:true},
{id:'typhoid',label:'טיפוס הבטן',india:true},
{id:'hepB',label:'צהבת B',india:true},
{id:'mmr',label:'מרובע / MMR (חצבת, חזרת, אדמת)',india:true},
{id:'varicella',label:'אבעבועות רוח',india:true},
{id:'dtap',label:'טטנוס-דיפתריה-שעלת (מחומש / מנת דחף)',india:true},
{id:'ipv',label:'פוליו',india:true},
{id:'covid',label:'קורונה',india:true},
{id:'rabies',label:'כלבת',india:true},
{id:'hib',label:'המופילוס אינפלואנזה B (Hib)'},
{id:'pcv',label:'פנאומוקוק'},
{id:'rota',label:'רוטה'},
{id:'flu',label:'שפעת'},
{id:'hpv',label:'פפילומה (HPV)'},
{id:'je',label:'דלקת מוח יפנית'},
{id:'cholera',label:'קולרה'},
{id:'other',label:'אחר (כתיבה חופשית)'}];
var INDIA_IDS=VACCINES.filter(function(v){return v.india;}).map(function(v){return v.id;});
var CLARITY=['קריא','קריא חלקית','לא קריא'];
var LS_KEY='goa27vax1';

function el(t,txt,props){var n=document.createElement(t);if(txt!=null)n.textContent=txt;if(props)Object.keys(props).forEach(function(k){n[k]=props[k]});return n}
function vlabel(id){var f=VACCINES.filter(function(v){return v.id===id;})[0];return f?f.label:id}
function save(){try{localStorage.setItem(LS_KEY,JSON.stringify(store));}catch(e){}}
function rec(pid){if(!store[pid])store[pid]={entries:[],note:''};return store[pid]}
function today(){var d=new Date();return d.getDate()+'.'+(d.getMonth()+1)+'.'+d.getFullYear()}

var store={};
try{store=JSON.parse(localStorage.getItem(LS_KEY)||'{}');}catch(e){store={};}
var family=null,person=null;
var photosByPerson={}; /* תמונות: זיכרון בלבד, לא נשמרות ולא נשלחות */
function curPhotos(){return person?(photosByPerson[person[0]]||[]):[]}

var root=el('section',null,{className:'card vx'});root.id='vaccines';
var style=document.createElement('style');style.textContent=
'body.vx-in-view #goa-chat-btn,body.vx-in-view #goa-music{display:none!important}'+
'.vx{scroll-margin-top:20px}'+
'.vx-intro{color:#e3d9fa;line-height:1.7}'+
'.vx-notice{padding:14px;background:#ffffff0b;border:1px solid #ffffff33;border-radius:14px;font-size:14px;line-height:1.7;margin:12px 0}'+
'.vx-privacy{border-color:#7af0ff88;background:#0a2a3344}'+
'.vx-tabs,.vx-people{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}'+
'.vx-tabs button,.vx-people button,.vx-actions button,.vx-add,.vx-photobtn{font:inherit;min-height:44px;cursor:pointer;border-radius:14px;border:1px solid #ffffff55;background:#ffffff0d;color:#fff;padding:10px 14px;overflow-wrap:anywhere}'+
'.vx-tabs button[aria-selected=true],.vx-people button[aria-pressed=true]{background:#582a91;border-color:#19f0ff;font-weight:700}'+
'.vx-people button{flex:1 1 80px}'+
'.vx-hint{font-size:13.5px;color:#d2c2ef;line-height:1.7;background:#ffffff08;border-radius:12px;padding:10px 12px;margin:10px 0}'+
'.vx-photos{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0}'+
'.vx-photo{position:relative;width:92px;text-align:center;font-size:12px;color:#d2c2ef}'+
'.vx-photo img{width:92px;height:92px;object-fit:cover;border-radius:10px;border:1px solid #19f0ff44;cursor:pointer}'+
'.vx-photo button{position:absolute;top:-7px;left:-7px;width:24px;height:24px;min-height:0;border-radius:50%;border:none;background:#ff2bd6;color:#fff;font-weight:900;cursor:pointer;padding:0;line-height:1}'+
'.vx-entry{border:1px solid #ffffff2a;border-radius:14px;padding:12px;margin:12px 0;background:#ffffff06}'+
'.vx-entry select,.vx-entry input,.vx-note textarea{font:inherit;font-size:16px;width:100%;box-sizing:border-box;border-radius:10px;border:1px solid #ffffff44;background:#15082b;color:#fff;padding:9px 10px;margin:4px 0}'+
'.vx-row{display:flex;gap:8px}.vx-row>*{flex:1}'+
'.vx-del{border:1px solid #ff2bd677;background:#2b0818;color:#ffb3e6;border-radius:10px;padding:8px 12px;cursor:pointer;font:inherit;margin-top:6px}'+
'.vx-add{background:#123a2a;border-color:#19f0ff88;margin:8px 0}'+
'.vx-review{border:1px solid #b487ed;border-radius:14px;padding:14px;background:#271244;margin:16px 0;font-size:14.5px;line-height:1.8}'+
'.vx-chip{display:inline-block;background:#ffffff12;border:1px solid #19f0ff55;border-radius:999px;padding:4px 12px;margin:3px;font-size:13.5px}'+
'.vx-chip.miss{border-color:#ffd16666;color:#ffe6b0}'+
'.vx-chip.got{border-color:#3ddc8455;color:#b8f5d4}'+
'.vx-actions{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0}.vx-actions button{flex:1 1 140px}'+
'.vx-actions .vx-primary{background:#622aa5;border-color:#b487ed;font-weight:700}'+
'.vx-status{line-height:1.8;font-size:14px}'+
'.vx-bigimg{position:fixed;inset:0;background:#000000d9;display:flex;align-items:center;justify-content:center;z-index:2147483001;cursor:pointer}'+
'.vx-bigimg img{max-width:94vw;max-height:88vh;border-radius:10px}'+
'.vx button:focus-visible,.vx select:focus-visible,.vx input:focus-visible,.vx textarea:focus-visible,.vx a:focus-visible{outline:3px solid #19f0ff;outline-offset:2px}';
document.head.appendChild(style);

new IntersectionObserver(function(en){document.body.classList.toggle('vx-in-view',en[0].isIntersecting);},{threshold:0}).observe(root);

function infoBlock(){
  var box=el('div');
  box.appendChild(el('p','כדי שהרופא במרפאת המטיילים יוכל להחליט מה כל אחד צריך, הוא קודם צריך לדעת מה כל אחד כבר קיבל. כאן מרכזים את זה: מצלמים את פנקס החיסונים, רושמים מה מופיע בו, ומפיקים סיכום מסודר לרופא, עם סימון ברור של מה שלא קריא או חסר.',{className:'vx-intro'}));
  var priv=el('p','הפרטיות שלכם קודמת: התמונות והרישום נשארים רק במכשיר הזה. שום דבר לא עולה לאתר או לשרת, ושום דבר לא נשלח לפיני או לאף אחד אחר בלי לחיצה מפורשת שלכם. הרישום נשמר בדפדפן של המכשיר הזה כדי שתוכלו לחזור ולהמשיך; התמונות עצמן יצטרכו להיבחר שוב אחרי רענון.',{className:'vx-notice vx-privacy'});
  box.appendChild(priv);
  var d1=el('details',null,{className:'qa'});
  d1.appendChild(el('summary','מה בדרך כלל בודקים לפני נסיעה להודו (מקורות רשמיים)'));
  var a1=el('div',null,{className:'a'});
  a1.innerHTML='מידע כללי בלבד, לא ייעוץ רפואי אישי. ההמלצות של משרד הבריאות וה-CDC לנוסעים להודו: '+
   '<b>חיסוני שגרה מעודכנים</b> (מרובע, טטנוס-דיפתריה-שעלת, פוליו, אבעבועות רוח) — בימים אלה משרד הבריאות גם ממליץ להקדים את מנת החצבת השנייה לפני נסיעה לחו"ל, שאלה שכדאי לשאול במרפאה. '+
   '<b>צהבת A</b> מומלץ לכל נוסע שלא חוסן — בישראל הוא ניתן בשגרה מ-1999 בגיל שנה וחצי ושנתיים, אז הילדים שלנו כנראה קיבלו ורוב המבוגרים לא. '+
   '<b>טיפוס הבטן</b> מומלץ לרוב הנוסעים להודו ולא ניתן בשגרה בישראל — כמעט תמיד צריך להוסיף. '+
   '<b>צהבת B</b> מומלץ למי שלא חוסן (בשגרה מ-1992). '+
   '<b>כלבת</b> — בשיקול, כלבים נפוצים בהודו. <b>מלריה</b> — לא חיסון אלא כדורים מונעים שה-CDC ממליץ לשקול גם לאזורינו (דלהי וגואה) — החלטה של המרפאה. '+
   '<b>קדחת צהובה</b> לא נדרשת לבאים מישראל. '+
   'מקורות: <a href="https://www.gov.il/he/service/vaccination_abroad" target="_blank" rel="noopener">משרד הבריאות — חיסונים לנוסעים לחו"ל</a> · <a href="https://wwwnc.cdc.gov/travel/destinations/traveler/none/india" target="_blank" rel="noopener">CDC — India</a> · <a href="https://me.health.gov.il/parenting/raising-children/immunization-schedule/babies-immunization-schedule/" target="_blank" rel="noopener">תוכנית חיסוני השגרה</a>';
  d1.appendChild(a1);box.appendChild(d1);
  var d2=el('details',null,{className:'qa'});
  d2.appendChild(el('summary','מתי ואיפה מתחסנים'));
  var a2=el('div',null,{className:'a'});
  a2.innerHTML='משרד הבריאות מבקש להגיע למרפאת מטיילים <b>לפחות 6 שבועות לפני הנסיעה</b> (יש חיסונים שניתנים כסדרה) — לטיסה שלנו ב-12.4.2027 זה אומר <b>עד תחילת מרץ 2027</b>. מביאים את פנקס החיסונים — כך כותב משרד הבריאות עצמו, ולכן הסיכום מכאן חוסך זמן בתור. מתחסנים במרפאות המטיילים של לשכות הבריאות (מוקד *5400) או במרפאות פרטיות; בקופת החולים כדאי לבדוק החזר. ההחלטה על כל חיסון ניתנת אישית במרפאה.';
  d2.appendChild(a2);box.appendChild(d2);
  var d3=el('details',null,{className:'qa'});
  d3.appendChild(el('summary','איך בודקים מה כבר יש בלי הפנקס'));
  var a3=el('div',null,{className:'a'});
  a3.innerHTML='אם הפנקס אבד: אפשר לבדוק בטיפת חלב או בבית הספר (שם מתועדים חיסוני השגרה), וב<b>מאגר החיסונים הלאומי</b> — שירות מקוון של משרד הבריאות שמציג חיסונים שנרשמו (החל ממרץ 2025, וגם חיסונים קודמים אם דווחו). גם האפליקציה או האתר של קופת החולים מציגים לפעמים חיסונים שניתנו דרכה.';
  d3.appendChild(a3);box.appendChild(d3);
  return box;
}

function personHint(p){
  if(p[2]) return 'לילדים ילידי '+(2027-p[2]-1)+'-'+(2027-p[2])+': בדרך כלל מופיע בפנקס מחומש (4 מנות + מנת דחף בכיתה ב׳), מרובע (2 מנות), צהבת A (2 מנות בגיל שנה וחצי-שנתיים), צהבת B (3 מנות בינקות), פנאומוקוק ורוטה. חפשו אותם בפנקס וסמנו מה שמצאתם.';
  return 'למבוגרים: צהבת A נכנס לשגרה רק ב-1999 וצהבת B ב-1992, אז תלוי בשנת הלידה אם קיבלתם אותם בילדות. מנת דחף לטטנוס-דיפתריה מומלצת כל 10 שנים. טיפוס הבטן כמעט אף פעם לא ניתן בשגרה.';
}

function entryCard(entry,idx){
  var card=el('div',null,{className:'vx-entry'});
  card.appendChild(el('strong','רשומה '+(idx+1)));
  var sel=el('select');
  sel.appendChild(el('option','— איזה חיסון? —',{value:''}));
  VACCINES.forEach(function(v){sel.appendChild(el('option',v.label,{value:v.id}));});
  sel.value=entry.vaccine||'';
  sel.onchange=function(){entry.vaccine=sel.value;save();renderReview();};
  card.appendChild(sel);
  if(entry.vaccine==='other'){
    var other=el('input',null,{value:entry.otherLabel||'',placeholder:'מה כתוב בפנקס?'});
    other.oninput=function(){entry.otherLabel=other.value;save();renderReview();};
    card.appendChild(other);
  }
  var row=el('div',null,{className:'vx-row'});
  var date=el('input',null,{value:entry.date||'',placeholder:'מתי ניתן (כפי שכתוב)'});
  date.oninput=function(){entry.date=date.value;save();renderReview();};
  var dose=el('input',null,{value:entry.dose||'',placeholder:'מנה (1/2/דחף)'});
  dose.oninput=function(){entry.dose=dose.value;save();renderReview();};
  row.appendChild(date);row.appendChild(dose);card.appendChild(row);
  var row2=el('div',null,{className:'vx-row'});
  var src=el('select');
  src.appendChild(el('option','מקור: ללא תמונה',{value:''}));
  curPhotos().forEach(function(ph,i){src.appendChild(el('option','מקור: תמונה '+(i+1),{value:String(i+1)}));});
  src.value=entry.src||'';
  src.onchange=function(){entry.src=src.value;save();};
  var clar=el('select');
  CLARITY.forEach(function(c){clar.appendChild(el('option','קריאות: '+c,{value:c}));});
  clar.value=entry.clarity||CLARITY[0];
  clar.onchange=function(){entry.clarity=clar.value;save();renderReview();};
  row2.appendChild(src);row2.appendChild(clar);card.appendChild(row2);
  var del=el('button','מחיקת הרשומה',{className:'vx-del',type:'button'});
  del.onclick=function(){rec(person[0]).entries.splice(idx,1);save();render();};
  card.appendChild(del);
  return card;
}

function recordedIds(){
  var ids={};
  if(!person)return ids;
  rec(person[0]).entries.forEach(function(e){if(e.vaccine)ids[e.vaccine]=true;});
  return ids;
}

function renderReview(){
  var box=root.querySelector('.vx-review');
  if(!box||!person)return;
  box.replaceChildren();
  var r=rec(person[0]);
  box.appendChild(el('h3','מה מתועד בפנקס של '+person[1]));
  if(!r.entries.length){box.appendChild(el('p','עוד לא נרשם כלום. אחרי שרושמים רשומות, כאן רואים את התמונה המלאה.'));}
  else{
    r.entries.forEach(function(e,i){
      var line=(e.vaccine==='other'?(e.otherLabel||'אחר'):vlabel(e.vaccine))+
        (e.date?' — '+e.date:'')+(e.dose?' — מנה '+e.dose:'')+
        (e.src?' — מקור: תמונה '+e.src:'')+(e.clarity&&e.clarity!==CLARITY[0]?' — '+e.clarity:'');
      box.appendChild(el('div',(i+1)+'. '+line));
    });
  }
  var ids=recordedIds();
  var missing=INDIA_IDS.filter(function(id){return !ids[id];});
  var p1=el('p');p1.appendChild(el('strong','רלוונטי להודו ומתועד: '));
  INDIA_IDS.filter(function(id){return ids[id];}).forEach(function(id){p1.appendChild(el('span',vlabel(id),{className:'vx-chip got'}));});
  if(!INDIA_IDS.some(function(id){return ids[id];}))p1.appendChild(el('span','עדיין כלום'));
  box.appendChild(p1);
  var p2=el('p');p2.appendChild(el('strong','לא נמצא ברישום, לשאול את הרופא: '));
  missing.forEach(function(id){p2.appendChild(el('span',vlabel(id),{className:'vx-chip miss'}));});
  box.appendChild(p2);
  box.appendChild(el('p','הסימון משווה לרשימת הבירור המומלצת להודו בלבד. גם מה שמתועד וגם מה שחסר — ההחלטה במרפאת המטיילים.'));
}

function summaryText(){
  var r=rec(person[0]);
  var lines=['פיני טורס — ריכוז פנקס חיסונים למרפאת מטיילים',
    'טיול משפחתי להודו (גואה), 12–28.4.2027',
    'מטייל/ת: '+person[1]+' | משפחת '+family.name+' | '+(person[2]?('גיל בטיול: '+person[2]):'מבוגר/ת'),
    'הופק ב-'+today()+' מהרישום העצמי של המשפחה. המקור לכל רשומה מסומן; זה אינו מסמך רפואי ולא המלצה.',''];
  if(!r.entries.length)lines.push('לא נרשמו חיסונים.');
  r.entries.forEach(function(e,i){
    lines.push((i+1)+'. '+(e.vaccine==='other'?(e.otherLabel||'אחר'):vlabel(e.vaccine))+
      (e.date?' | תאריך: '+e.date:'')+(e.dose?' | מנה: '+e.dose:'')+
      (e.src?' | מקור: תמונה '+e.src+' מהפנקס':' | מקור: ללא תמונה')+
      ' | קריאות: '+(e.clarity||CLARITY[0]));
  });
  lines.push('');
  var ids=recordedIds();
  var missing=INDIA_IDS.filter(function(id){return !ids[id];});
  lines.push('לא נמצא ברישום (לבירור מול הרופא): '+(missing.length?missing.map(vlabel).join(', '):'אין — הכל מתועד'));
  var unclear=r.entries.filter(function(e){return e.clarity&&e.clarity!==CLARITY[0];});
  lines.push('רשומות לא קריאות או חלקיות: '+(unclear.length?unclear.length+' רשומות סומנו (ראו לעיל)':'אין'));
  if(r.note)lines.push('הערות: '+r.note);
  lines.push('','שאלות מומלצות למרפאה: צהבת A (למבוגרים שלא חוסנו), טיפוס הבטן, מנת דחף טטנוס, שיקול כלבת, וטיפול מונע למלריה.');
  return lines.join('\n');
}

function download(){
  var a=el('a');
  var u=URL.createObjectURL(new Blob(['﻿'+summaryText()],{type:'text/plain;charset=utf-8'}));
  a.href=u;a.download='חיסונים-'+person[1]+'-מרפאת-מטיילים.txt';
  a.click();setTimeout(function(){URL.revokeObjectURL(u);},1000);
}

function share(){
  var text=summaryText(),status=root.querySelector('.vx-status');
  if(navigator.share){
    navigator.share({title:'ריכוז חיסונים — '+person[1],text:text}).catch(function(){});
    return;
  }
  var url='https://wa.me/?text='+encodeURIComponent(text);
  if(url.length>4000){
    if(status)status.textContent='הסיכום ארוך מדי לשיתוף בוואטסאפ ישירות — הורידו את הקובץ ושלחו אותו.';
    return;
  }
  window.open(url,'_blank','noopener');
}

function render(){
  root.replaceChildren();
  root.appendChild(el('h2','💉 חיסונים להודו — האזור האישי'));
  root.appendChild(infoBlock());
  root.appendChild(el('h3','שלב 1: בוחרים מי אתם'));
  var tabs=el('div',null,{className:'vx-tabs'});
  tabs.setAttribute('role','tablist');
  FAMILIES.forEach(function(f){
    var b=el('button','משפחת '+f.name,{type:'button'});
    b.setAttribute('role','tab');b.setAttribute('aria-selected',String(family===f));
    b.onclick=function(){family=f;person=null;render();};
    tabs.appendChild(b);
  });
  root.appendChild(tabs);
  if(!family){root.appendChild(el('p','בוחרים משפחה, ואז כל אחד בוחר את השם שלו. אפשר למלא עבור הילדים.'));return;}
  var people=el('div',null,{className:'vx-people'});
  family.people.forEach(function(p){
    var b=el('button',p[1],{type:'button'});
    b.setAttribute('aria-pressed',String(person===p));
    b.onclick=function(){person=p;render();};
    people.appendChild(b);
  });
  root.appendChild(people);
  if(!person)return;
  root.appendChild(el('h3','הפנקס של '+person[1]));
  root.appendChild(el('p',personHint(person),{className:'vx-hint'}));

  root.appendChild(el('h3','שלב 2: מצלמים את דפי הפנקס'));
  root.appendChild(el('p','התמונות משמשות רק אתכם, להסתכלות בזמן הרישום, ונשארות במכשיר. אחרי רענון הדף צריך לבחור אותן שוב — הרישום עצמו נשמר.',{className:'vx-hint'}));
  var label=el('label','📷 הוספת תמונות מהפנקס',{className:'vx-photobtn'});
  var file=el('input',null,{type:'file',accept:'image/*',multiple:true});
  file.style.display='none';
  file.onchange=function(){
    var arr=photosByPerson[person[0]]=photosByPerson[person[0]]||[];
    Array.prototype.slice.call(file.files).forEach(function(f){arr.push({url:URL.createObjectURL(f),name:f.name});});
    render();
  };
  label.appendChild(file);
  root.appendChild(label);
  var pwrap=el('div',null,{className:'vx-photos'});
  curPhotos().forEach(function(ph,i){
    var cell=el('div',null,{className:'vx-photo'});
    var img=el('img',null,{src:ph.url,alt:'תמונה '+(i+1)+' מהפנקס'});
    img.onclick=function(){
      var big=el('div',null,{className:'vx-bigimg'});
      big.appendChild(el('img',null,{src:ph.url,alt:'תמונה '+(i+1)+' מהפנקס בגודל מלא'}));
      big.onclick=function(){big.remove();};
      document.body.appendChild(big);
    };
    var rm=el('button','×',{type:'button'});
    rm.setAttribute('aria-label','הסרת תמונה '+(i+1));
    rm.onclick=function(){photosByPerson[person[0]].splice(i,1);render();};
    cell.appendChild(img);cell.appendChild(rm);cell.appendChild(el('div','תמונה '+(i+1)));
    pwrap.appendChild(cell);
  });
  root.appendChild(pwrap);

  root.appendChild(el('h3','שלב 3: רושמים מה מופיע בפנקס'));
  var r=rec(person[0]);
  r.entries.forEach(function(e,i){root.appendChild(entryCard(e,i));});
  var add=el('button','+ הוספת רשומה',{className:'vx-add',type:'button'});
  add.onclick=function(){r.entries.push({vaccine:'',date:'',dose:'',src:'',clarity:CLARITY[0]});save();render();};
  root.appendChild(add);
  var note=el('div',null,{className:'vx-note'});
  note.appendChild(el('label','הערות לרופא (לא חובה)'));
  var ta=el('textarea',null,{maxLength:600,placeholder:'למשל: אין לנו את הפנקס של הגן, או: הרשומה האחרונה לא קריאה'});
  ta.value=r.note||'';
  ta.oninput=function(){r.note=ta.value;save();};
  note.appendChild(ta);
  root.appendChild(note);

  root.appendChild(el('div',null,{className:'vx-review'}));
  renderReview();

  var actions=el('div',null,{className:'vx-actions'});
  var dl=el('button','הורדת סיכום לרופא',{type:'button',className:'vx-primary'});
  dl.onclick=download;
  var sh=el('button','שיתוף הסיכום',{type:'button'});
  sh.onclick=share;
  var wipe=el('button','מחיקת הרישום מהמכשיר',{type:'button'});
  wipe.onclick=function(){
    if(confirm('למחוק את הרישום של '+person[1]+' מהמכשיר הזה?')){
      delete store[person[0]];delete photosByPerson[person[0]];save();render();
    }
  };
  actions.appendChild(dl);actions.appendChild(sh);actions.appendChild(wipe);
  root.appendChild(actions);
  root.appendChild(el('p','ההורדה והשיתוף קורים רק בלחיצה שלכם, ישירות מהמכשיר. פיני ושאר המשפחות לא רואים את הרישום אלא אם תשלחו להם אותו.',{className:'vx-status vx-notice vx-privacy'}));
}

var main=document.querySelector('main');
if(main){
  var pq=document.getElementById('personal-questionnaires');
  if(pq&&pq.parentNode===main){main.insertBefore(root,pq.nextSibling);}
  else{main.insertBefore(root,main.firstChild);}
  render();
  if(location.hash==='#vaccines'){requestAnimationFrame(function(){root.scrollIntoView({block:'start'});});}
}
})();
