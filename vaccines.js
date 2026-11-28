/* פיני טורס: אזור אישי לרישום פנקס חיסונים לקראת הטיול להודו.
   התמונות והרישום נשמרים מקומית בדפדפן של המכשיר (IndexedDB + localStorage); שליחה מרוכזת לפיני היא אופציונלית בלבד
   ולא נשלחים לשום מקום בלי פעולה מפורשת. אין סיסמה על הרישום המקומי: כל מי שפותח את האתר
   בדפדפן הזה יכול לבחור כל שם ולראות את הרישום שלו. ייצוא (הורדה/שיתוף)
   מתרחש רק בפעולה מפורשת של המשתמש. האזור מסדר את מה שמתועד בפנקס
   ולא קובע חיסונים - ההחלטה הרפואית שייכת למרפאת המטיילים. */
(function(){
'use strict';
var FALLBACK_FAMILIES=[
{id:'aminov',name:'אמינוב',people:[['pini','פיני',0],['shani','שני',0],['lian','ליאן',11],['agam','אגם',8],['mia','מיה',5]]},
{id:'teper',name:'טפר',people:[['liran','לירן',0],['yafit','יפית',0],['asaf','אסף',11],['guy-teper','גיא',9],['roi','רועי',7]]},
{id:'greenwald',name:'גרינולד',people:[['guy-greenwald','גיא',0],['renana','רננה',0],['emily','אמילי',11],['ella','אלה',7]]}];
var FAMILIES=(window.GoaPersonalQuestions&&window.GoaPersonalQuestions.families)||FALLBACK_FAMILIES;
var VACCINES=[
{id:'hepA',label:'צהבת A',cdc:true},
{id:'typhoid',label:'טיפוס הבטן',cdc:true},
{id:'hepB',label:'צהבת B',cdc:true},
{id:'mmr',label:'מרובע / MMR (חצבת, חזרת, אדמת)',cdc:true},
{id:'varicella',label:'אבעבועות רוח',cdc:true},
{id:'dtap',label:'טטנוס-דיפתריה-שעלת (מחומש / מנת דחף)',cdc:true},
{id:'ipv',label:'פוליו',cdc:true},
{id:'covid',label:'קורונה',cdc:true},
{id:'rabies',label:'כלבת',cdc:true},
{id:'hib',label:'המופילוס אינפלואנזה B (Hib)'},
{id:'pcv',label:'פנאומוקוק'},
{id:'rota',label:'רוטה'},
{id:'flu',label:'שפעת'},
{id:'hpv',label:'פפילומה (HPV)'},
{id:'je',label:'דלקת מוח יפנית'},
{id:'cholera',label:'קולרה'},
{id:'other',label:'אחר (כתיבה חופשית)'}];
var CDC_IDS=VACCINES.filter(function(v){return v.cdc;}).map(function(v){return v.id;});
var CLARITY=['קריא','קריא חלקית','לא קריא'];
var LS_KEY='goa27vax2';
function el(t,txt,props){var n=document.createElement(t);if(txt!=null)n.textContent=txt;if(props)Object.keys(props).forEach(function(k){n[k]=props[k]});return n}
function vlabel(id){var f=VACCINES.filter(function(v){return v.id===id;})[0];return f?f.label:id}
function save(){try{localStorage.setItem(LS_KEY,JSON.stringify(store));}catch(e){}}
function rec(pid){if(!store[pid])store[pid]={entries:[],note:''};return store[pid]}
function today(){var d=new Date();return d.getDate()+'.'+(d.getMonth()+1)+'.'+d.getFullYear()}
var store={};
try{store=JSON.parse(localStorage.getItem(LS_KEY)||'{}');}catch(e){store={};}
var family=null,person=null;
var photosByPerson={};
function curPhotos(){return person?(photosByPerson[person[0]]||[]):[]}
function photoNum(pid,photoId){var arr=photosByPerson[pid]||[];for(var i=0;i<arr.length;i++)if(arr[i].id===photoId)return i+1;return 0}
var idb=null;
function idbOpen(){return new Promise(function(res){
  try{
    var rq=indexedDB.open('goa27vaxdb',1);
    rq.onupgradeneeded=function(){rq.result.createObjectStore('photos',{keyPath:'id'});};
    rq.onsuccess=function(){idb=rq.result;res(true);};
    rq.onerror=function(){res(false);};
  }catch(e){res(false);}
});}
function idbPut(o){return new Promise(function(res){
  if(!idb)return res(false);
  try{var tx=idb.transaction('photos','readwrite');tx.objectStore('photos').put(o);tx.oncomplete=function(){res(true);};tx.onerror=function(){res(false);};}
  catch(e){res(false);}
});}
function idbAll(){return new Promise(function(res){
  if(!idb)return res([]);
  try{var tx=idb.transaction('photos','readonly');var rq=tx.objectStore('photos').getAll();rq.onsuccess=function(){res(rq.result||[]);};rq.onerror=function(){res([]);};}
  catch(e){res([]);}
});}
function idbDel(id){return new Promise(function(res){
  if(!idb)return res(false);
  try{var tx=idb.transaction('photos','readwrite');tx.objectStore('photos').delete(id);tx.oncomplete=function(){res(true);};tx.onerror=function(){res(false);};}
  catch(e){res(false);}
});}
function idbClearPerson(pid){return idbAll().then(function(all){
  return Promise.all(all.filter(function(o){return o.person===pid;}).map(function(o){return idbDel(o.id);}));
});}
var root=el('section',null,{className:'card vx'});root.id='vaccines';
var style=document.createElement('style');style.textContent=
'body.vx-in-view #goa-chat-btn,body.vx-in-view #goa-music{display:none!important}'+
'.vx{scroll-margin-top:20px}'+
'.vx-intro{color:#e3d9fa;line-height:1.7}'+
'.vx-notice{padding:14px;background:#ffffff0b;border:1px solid #ffffff33;border-radius:14px;font-size:14px;line-height:1.7;margin:12px 0}'+
'.vx-privacy{border-color:#7af0ff88;background:#0a2a3344}'+
'.vx-tabs,.vx-people{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}'+
'.vx-tabs button,.vx-people button,.vx-actions button,.vx-add,.vx-photobtn,.vx-phdown{font:inherit;min-height:44px;cursor:pointer;border-radius:14px;border:1px solid #ffffff55;background:#ffffff0d;color:#fff;padding:10px 14px;overflow-wrap:anywhere}'+
'.vx-tabs button[aria-selected=true],.vx-people button[aria-pressed=true]{background:#582a91;border-color:#19f0ff;font-weight:700}'+
'.vx-people button{flex:1 1 80px}'+
'.vx-hint{font-size:13.5px;color:#d2c2ef;line-height:1.7;background:#ffffff08;border-radius:12px;padding:10px 12px;margin:10px 0}'+
'.vx-photos{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0}'+
'.vx-photo{position:relative;width:92px;text-align:center;font-size:12px;color:#d2c2ef}'+
'.vx-photo img{width:92px;height:92px;object-fit:cover;border-radius:10px;border:1px solid #19f0ff44;cursor:pointer}'+
'.vx-photo .vx-delph{position:absolute;top:-7px;left:-7px;width:24px;height:24px;min-height:0;border-radius:50%;border:none;background:#ff2bd6;color:#fff;font-weight:900;cursor:pointer;padding:0;line-height:1}'+
'.vx-photo .vx-phdown{min-height:0;padding:3px 8px;font-size:12px;margin-top:4px}'+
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
'.vx-transcribe{display:flex;gap:10px;align-items:flex-start;margin:8px 0}'+
'.vx-transcribe img{width:110px;height:110px;object-fit:cover;border-radius:10px;border:1px solid #19f0ff66;cursor:pointer;flex:none}'+
'.vx-transcribe .vx-tcap{font-size:12.5px;color:#d2c2ef;line-height:1.6}'+
'.vx-nophoto{border:1px dashed #ffd16688;color:#ffe6b0;border-radius:10px;padding:8px 10px;font-size:13px;margin:8px 0}'+

'.vx-cloud{border:1px solid #19f0ff44;border-radius:14px;padding:14px;margin:18px 0;background:#07182a66}'+
'.vx-cloud input{font:inherit;font-size:16px;width:100%;box-sizing:border-box;border-radius:10px;border:1px solid #ffffff44;background:#15082b;color:#fff;padding:9px 10px;margin:4px 0}'+
'.vx-sub{border:1px solid #ffffff22;border-radius:12px;padding:10px;margin:10px 0}'+
'.vx-subimgs{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}'+
'.vx-subimgs img{width:72px;height:72px;object-fit:cover;border-radius:8px;border:1px solid #19f0ff44;cursor:pointer}'+
'.vx-bigimg{position:fixed;inset:0;background:#000000d9;display:flex;align-items:center;justify-content:center;z-index:2147483001;cursor:pointer}'+
'.vx-bigimg img{max-width:94vw;max-height:88vh;border-radius:10px}'+
'.vx button:focus-visible,.vx select:focus-visible,.vx input:focus-visible,.vx textarea:focus-visible,.vx a:focus-visible{outline:3px solid #19f0ff;outline-offset:2px}';
document.head.appendChild(style);
new IntersectionObserver(function(en){document.body.classList.toggle('vx-in-view',en[0].isIntersecting);},{threshold:0}).observe(root);
function bigImg(url,alt){
  var big=el('div',null,{className:'vx-bigimg'});
  big.appendChild(el('img',null,{src:url,alt:alt}));
  big.onclick=function(){big.remove();};
  document.body.appendChild(big);
}
function infoBlock(){
  var box=el('div');
  box.appendChild(el('p','כדי שהרופא במרפאת המטיילים יוכל להחליט מה כל אחד צריך, הוא קודם צריך לדעת מה כל אחד כבר קיבל. כאן מרכזים את זה: מעלים תמונות של פנקס החיסונים, מתעדים מול התמונה מה כתוב בו, ומפיקים סיכום מסודר לרופא עם מקור לכל רשומה וסימון ברור של מה שלא קריא או חסר.',{className:'vx-intro'}));
  var priv=el('p','חשוב לדעת איך הרישום נשמר: כל מה שמזינים כאן נשמר בדפדפן של המכשיר הזה בלבד, ולא נשלח לשום מקום בלי פעולה מפורשת שלכם. שימו לב: אין סיסמה על הרישום המקומי. כל מי שפותח את האתר בדפדפן הזה יכול לבחור כל שם ולראות את הרישום שלו, ולכן אם המכשיר משותף מחקו את הרישום בסוף העבודה (כפתור המחיקה למטה) או נקו את נתוני הגלישה של האתר. למטה יש אפשרות (לא חובה) לשלוח עותק לריכוז המשפחתי המאובטח של פיני עם הקוד המשפחתי. את הסיכום לרופא מורידים למכשיר ומראים לו בעצמכם. שום דבר לא נשלח לרופא או לאף אחד אחר בלי לחיצה מפורשת שלכם.',{className:'vx-notice vx-privacy'});
  box.appendChild(priv);
  var d1=el('details',null,{className:'qa'});
  d1.appendChild(el('summary','מקורות מידע רשמיים (מידע כללי, לא ייעוץ אישי)'));
  var a1=el('div',null,{className:'a'});
  a1.innerHTML='הרישום כאן מתעד מה שמופיע בפנקס בלבד. ההמלצות לנוסעים להודו נקבעות אישית במרפאת מטיילים. מקורות כלליים: '+
   '<a href="https://wwwnc.cdc.gov/travel/destinations/traveler/none/india" target="_blank" rel="noopener">CDC - India (Travelers\' Health)</a> · '+
   '<a href="https://www.gov.il/he/service/vaccination_abroad" target="_blank" rel="noopener">משרד הבריאות - חיסונים לנוסעים לחו"ל</a> · '+
   '<a href="https://me.health.gov.il/parenting/raising-children/immunization-schedule/babies-immunization-schedule/" target="_blank" rel="noopener">משרד הבריאות - תוכנית חיסוני השגרה</a>. '+
   'אם הפנקס אבד, אפשר לבדוק גם במאגר החיסונים האישי של משרד הבריאות ובטיפת חלב.';
  d1.appendChild(a1);box.appendChild(d1);
  return box;
}
function srcDesc(pid,entry){
  if(!entry.src)return 'ללא תמונת מקור';
  var n=photoNum(pid,entry.src);
  return n?('תמונה '+n):'תמונת המקור הוסרה';
}
function entryCard(entry,idx){
  var card=el('div',null,{className:'vx-entry'});
  card.appendChild(el('strong','רשומה '+(idx+1)));
  var photos=curPhotos();
  var tw=el('div',null,{className:'vx-transcribe'});
  function paintTranscribe(){
    tw.replaceChildren();
    var ph=null;
    photos.forEach(function(p){if(p.id===entry.src)ph=p;});
    if(ph){
      var im=el('img',null,{src:ph.url,alt:'תמונת המקור של הרשומה'});
      im.onclick=function(){bigImg(ph.url,'תמונת המקור בגודל מלא');};
      tw.appendChild(im);
      tw.appendChild(el('div','הסתכלו בתמונה ורשמו מה שכתוב בפנקס. אפשר ללחוץ להגדלה.',{className:'vx-tcap'}));
    }else if(entry.src){
      tw.appendChild(el('div','תמונת המקור של רשומה זו הוסרה.',{className:'vx-nophoto'}));
    }
  }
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
  src.appendChild(el('option','מקור: ללא תמונה (יוצג כך לרופא)',{value:''}));
  photos.forEach(function(ph,i){src.appendChild(el('option','מקור: תמונה '+(i+1),{value:ph.id}));});
  src.value=entry.src||'';
  src.onchange=function(){entry.src=src.value;save();paintTranscribe();renderReview();};
  var clar=el('select');
  CLARITY.forEach(function(c){clar.appendChild(el('option','קריאות: '+c,{value:c}));});
  clar.value=entry.clarity||CLARITY[0];
  clar.onchange=function(){entry.clarity=clar.value;save();renderReview();};
  row2.appendChild(src);row2.appendChild(clar);card.appendChild(row2);
  if(!entry.src&&photos.length){
    card.appendChild(el('div','לא נבחרה תמונת מקור לרשומה הזו — כדאי לבחור את התמונה שממנה מתעדים.',{className:'vx-nophoto'}));
  }
  card.appendChild(tw);paintTranscribe();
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
  if(!r.entries.length){box.appendChild(el('p','עוד לא נרשם כלום. אחרי שמתעדים רשומות, כאן רואים את התמונה המלאה.'));}
  else{
    r.entries.forEach(function(e,i){
      var line=(e.vaccine==='other'?(e.otherLabel||'אחר'):vlabel(e.vaccine))+
        (e.date?' — '+e.date:'')+(e.dose?' — מנה '+e.dose:'')+
        ' — מקור: '+srcDesc(person[0],e)+
        (e.clarity&&e.clarity!==CLARITY[0]?' — '+e.clarity:'');
      box.appendChild(el('div',(i+1)+'. '+line));
    });
  }
  var ids=recordedIds();
  var notRec=CDC_IDS.filter(function(id){return !ids[id];});
  var p1=el('p');p1.appendChild(el('strong','מתועד אצלך מתוך הרשימה הכללית של ה-CDC להודו: '));
  CDC_IDS.filter(function(id){return ids[id];}).forEach(function(id){p1.appendChild(el('span',vlabel(id),{className:'vx-chip got'}));});
  if(!CDC_IDS.some(function(id){return ids[id];}))p1.appendChild(el('span','עדיין כלום'));
  box.appendChild(p1);
  var p2=el('p');p2.appendChild(el('strong','לא מתועד אצלך מתוך אותה רשימה כללית: '));
  notRec.forEach(function(id){p2.appendChild(el('span',vlabel(id),{className:'vx-chip miss'}));});
  box.appendChild(p2);
  box.appendChild(el('p','זו השוואה לרשימה כללית בלבד, לא דרישות אישיות. "לא מתועד" לא בהכרח אומר שהחיסון לא ניתן. מה נדרש בפועל לכל מטייל — ההחלטה של מרפאת המטיילים.'));
}
function summaryText(){
  var r=rec(person[0]);
  var lines=['פיני טורס — ריכוז פנקס חיסונים למרפאת מטיילים',
    'טיול משפחתי להודו (גואה), 12–28.4.2027',
    'מטייל/ת: '+person[1]+' | משפחת '+family.name+' | '+(person[2]?('גיל בטיול: '+person[2]):'מבוגר/ת'),
    'הופק ב-'+today()+' מתיעוד עצמי של המשפחה מול פנקס החיסונים. זה אינו מסמך רפואי ולא המלצה; המקור של כל רשומה מצוין.',''];
  if(!r.entries.length)lines.push('לא תועדו חיסונים.');
  r.entries.forEach(function(e,i){
    lines.push((i+1)+'. '+(e.vaccine==='other'?(e.otherLabel||'אחר'):vlabel(e.vaccine))+
      (e.date?' | תאריך: '+e.date:'')+(e.dose?' | מנה: '+e.dose:'')+
      ' | מקור: '+srcDesc(person[0],e)+
      ' | קריאות: '+(e.clarity||CLARITY[0]));
  });
  lines.push('');
  var ids=recordedIds();
  var notRec=CDC_IDS.filter(function(id){return !ids[id];});
  lines.push('לא תועד מתוך הרשימה הכללית של ה-CDC להודו (לבירור מול הרופא): '+(notRec.length?notRec.map(vlabel).join(', '):'אין'));
  var unclear=r.entries.filter(function(e){return e.clarity&&e.clarity!==CLARITY[0];});
  lines.push('רשומות לא קריאות או חלקיות: '+(unclear.length?unclear.length+' רשומות סומנו (ראו לעיל)':'אין'));
  var noSrc=r.entries.filter(function(e){return !e.src;});
  if(noSrc.length)lines.push('שים לב: '+noSrc.length+' רשומות ללא תמונת מקור.');
  if(r.note)lines.push('הערות: '+r.note);
  lines.push('','מספרי התמונות מתייחסים לתמונות הפנקס שהועלו באזור האישי; אפשר להוריד אותן משם ולצרף לרופא.');
  return lines.join('\n');
}
function download(){
  var a=el('a');
  var u=URL.createObjectURL(new Blob(['﻿'+summaryText()],{type:'text/plain;charset=utf-8'}));
  a.href=u;a.download='חיסונים-'+person[1]+'-מרפאת-מטיילים.txt';
  a.click();setTimeout(function(){URL.revokeObjectURL(u);},1000);
}
function downloadPhoto(ph,idx){
  var a=el('a');
  a.href=ph.url;a.download='פנקס-'+person[1]+'-תמונה-'+(idx+1)+'.jpg';
  a.click();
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
  if(!family){root.appendChild(el('p','בוחרים משפחה, ואז כל אחד בוחר את השם שלו. אפשר למלא עבור הילדים.'));addCloud();return;}
  var people=el('div',null,{className:'vx-people'});
  family.people.forEach(function(p){
    var b=el('button',p[1],{type:'button'});
    b.setAttribute('aria-pressed',String(person===p));
    b.onclick=function(){person=p;render();};
    people.appendChild(b);
  });
  root.appendChild(people);
  if(!person){addCloud();return;}
  root.appendChild(el('h3','הפנקס של '+person[1]));
  root.appendChild(el('p','מתעדים מה שכתוב בפנקס, כפי שכתוב, עם תאריך ומספר מנה. מה שלא קריא — מסמנים שלא קריא.',{className:'vx-hint'}));
  root.appendChild(el('h3','שלב 2: מעלים תמונות של דפי הפנקס'));
  root.appendChild(el('p','התמונות נשמרות בדפדפן של המכשיר הזה (גם אחרי רענון) ומשמשות כמקור לרשומות. אפשר להוריד אותן ולצרף לרופא, או לשלוח עותק לריכוז של פיני באזור השליחה למטה.',{className:'vx-hint'}));
  var label=el('label','📷 הוספת תמונות מהפנקס',{className:'vx-photobtn'});
  var file=el('input',null,{type:'file',accept:'image/*',multiple:true});
  file.style.display='none';
  file.onchange=function(){
    var pid=person[0];
    var arr=photosByPerson[pid]=photosByPerson[pid]||[];
    var files=Array.prototype.slice.call(file.files);
    Promise.all(files.map(function(f,i){
      var id='p'+Date.now()+'-'+i+'-'+Math.floor(Math.random()*1e6);
      return idbPut({id:id,person:pid,blob:f}).then(function(ok){
        arr.push({id:id,url:URL.createObjectURL(f)});
        return ok;
      });
    })).then(function(){render();});
  };
  label.appendChild(file);
  root.appendChild(label);
  var pwrap=el('div',null,{className:'vx-photos'});
  curPhotos().forEach(function(ph,i){
    var cell=el('div',null,{className:'vx-photo'});
    var img=el('img',null,{src:ph.url,alt:'תמונה '+(i+1)+' מהפנקס'});
    img.onclick=function(){bigImg(ph.url,'תמונה '+(i+1)+' מהפנקס בגודל מלא');};
    var rm=el('button','×',{type:'button',className:'vx-delph'});
    rm.setAttribute('aria-label','הסרת תמונה '+(i+1));
    rm.onclick=function(){idbDel(ph.id).then(function(){photosByPerson[person[0]].splice(i,1);render();});};
    var dph=el('button','הורדה',{type:'button',className:'vx-phdown'});
    dph.onclick=function(){downloadPhoto(ph,i);};
    cell.appendChild(img);cell.appendChild(rm);cell.appendChild(el('div','תמונה '+(i+1)));cell.appendChild(dph);
    pwrap.appendChild(cell);
  });
  root.appendChild(pwrap);
  root.appendChild(el('h3','שלב 3: מתעדים מה מופיע בפנקס'));
  var r=rec(person[0]);
  r.entries.forEach(function(e,i){root.appendChild(entryCard(e,i));});
  var add=el('button','+ הוספת רשומה',{className:'vx-add',type:'button'});
  add.onclick=function(){
    var photos=curPhotos();
    r.entries.push({vaccine:'',date:'',dose:'',src:(photos.length?photos[photos.length-1].id:''),clarity:CLARITY[0]});
    save();render();
  };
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
    if(confirm('למחוק את הרישום והתמונות של '+person[1]+' מהמכשיר הזה?')){
      var pid=person[0];
      idbClearPerson(pid).then(function(){delete store[pid];delete photosByPerson[pid];save();render();});
    }
  };
  actions.appendChild(dl);actions.appendChild(sh);actions.appendChild(wipe);
  root.appendChild(actions);
  root.appendChild(el('p','ההורדה והשיתוף קורים רק בלחיצה שלכם, ישירות מהמכשיר. הרישום המקומי לא נחשף לאף אחד אחר: פיני רואה רק מה שנשלח אליו באזור השליחה המרוכזת, ואת הסיכום לרופא מעבירים רק אתם (הורדה או הצגה מהמכשיר). המחיקה מסירה את התמונות והרשומות מהמכשיר; היא לא מוחקת מה שכבר נשלח לריכוז.',{className:'vx-status vx-notice vx-privacy'}));addCloud();
}

/* ===== שליחה מרוכזת מאובטחת (אופציונלי) ===== */
var SB_URL='https://ufiggucmbbjmlhjpcerz.supabase.co';
var SB_KEY='sb_publishable_bxXkuwmJ84zh3OhdGnEwyQ_Mbpo5mFf';
var UPLOADER_EMAIL='piniaminov+goa27vax@gmail.com';
var REVIEWER_UIDS={'2754b256-0d1a-4d19-85c5-b57913b88c70':1,'3045f4b0-4dcb-491c-ba79-49c3de2fdd11':1};
var sbClient=null,sbLoading=null;
function ensureSb(){
  if(sbClient)return Promise.resolve(sbClient);
  if(sbLoading)return sbLoading;
  sbLoading=new Promise(function(res,rej){
    var s=document.createElement('script');
    s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
    s.onload=function(){
      sbClient=window.supabase.createClient(SB_URL,SB_KEY);
      res(sbClient);
    };
    s.onerror=function(){rej(new Error('load'));};
    document.head.appendChild(s);
  });
  return sbLoading;
}
function compressPhoto(file){return new Promise(function(res){
  var img=new Image();
  img.onload=function(){
    var max=1600,w=img.width,h=img.height;
    if(w>max||h>max){var k=max/Math.max(w,h);w=Math.round(w*k);h=Math.round(h*k);}
    var c=document.createElement('canvas');c.width=w;c.height=h;
    c.getContext('2d').drawImage(img,0,0,w,h);
    URL.revokeObjectURL(img.src);
    c.toBlob(function(b){res(b||file);},'image/jpeg',0.8);
  };
  img.onerror=function(){res(file);};
  img.src=URL.createObjectURL(file);
});}
function addCloud(){
  var box=el('div',null,{className:'vx-cloud',id:'vx-cloud'});
  root.appendChild(box);
  renderCloud(box);
}
function renderCloud(box){
  box=box||document.getElementById('vx-cloud');
  if(!box)return;
  box.replaceChildren();
  box.appendChild(el('h3','שליחה מרוכזת לפיני (לא חובה)'));
  box.appendChild(el('p','מה שתשלחו — תמונות פנקס ו/או פרטים מוקלדים — נשלח לאחסון מרוכז שמיועד לעיון של פיני והעוזר האישי שלו בלבד. שם בלבד, בלי תעודת זהות. אפשר גם להקליד בלי להעלות קובץ. למחיקה בהמשך: פונים לפיני.',{className:'vx-hint'}));
  ensureSb().then(function(sb){
    return sb.auth.getSession();
  }).then(function(r){
    var session=r&&r.data&&r.data.session;
    if(!session){paintSignIn(box);return;}
    paintAuthed(box,session);
  }).catch(function(){
    box.appendChild(el('p','לא ניתן להתחבר כרגע לשירות. אפשר להמשיך לרשום במכשיר ולשתף ידנית.',{className:'vx-nophoto'}));
  });
}
function paintSignIn(box){
  var em=el('input',null,{value:UPLOADER_EMAIL,placeholder:'מייל'});
  var pw=el('input',null,{type:'password',placeholder:'קוד / סיסמה'});
  pw.setAttribute('aria-label','קוד משפחתי או סיסמה');
  var btn=el('button','כניסה',{type:'button',className:'vx-add'});
  var msg=el('div',null,{className:'vx-status'});
  btn.onclick=function(){
    msg.textContent='מתחבר...';
    ensureSb().then(function(sb){
      return sb.auth.signInWithPassword({email:em.value.trim(),password:pw.value});
    }).then(function(r){
      if(r.error){msg.textContent='כניסה נכשלה — בדקו את הקוד/סיסמה.';return;}
      renderCloud(box);
    }).catch(function(){msg.textContent='שגיאת חיבור.';});
  };
  box.appendChild(el('p','משפחות: משאירים את המייל כמו שהוא ומזינים את הקוד שפיני שיתף בקבוצה. פיני: מתחבר עם המייל והסיסמה שלו.',{className:'vx-hint'}));
  box.appendChild(em);box.appendChild(pw);box.appendChild(btn);box.appendChild(msg);
}
function paintAuthed(box,session){
  var sb=sbClient;
  var head=el('div',null,{className:'vx-row'});
  head.appendChild(el('p','מחובר/ת: '+session.user.email,{className:'vx-status'}));
  var out=el('button','יציאה',{type:'button'});
  out.onclick=function(){sb.auth.signOut().then(function(){renderCloud(box);});};
  head.appendChild(out);
  box.appendChild(head);
  if(REVIEWER_UIDS[session.user.id]){paintReview(box,sb);}else{paintSubmit(box,sb,session);}
}
function paintSubmit(box,sb,session){
  if(!person){box.appendChild(el('p','כדי לשלוח, בוחרים קודם משפחה ושם למעלה.',{className:'vx-hint'}));return;}
  var r=rec(person[0]);
  var st=el('div',null,{className:'vx-status'});
  var btn=el('button','שליחת הרישום של '+person[1]+' לפיני',{type:'button',className:'vx-primary vx-add'});
  if(!r.entries.length&&!curPhotos().length){
    box.appendChild(el('p','עוד לא הוזן כלום — מתעדים חיסונים או מעלים תמונות, ואז שולחים.',{className:'vx-hint'}));
    return;
  }
  btn.onclick=function(){
    btn.disabled=true;st.textContent='שולח...';
    var photos=curPhotos();
    var paths=[];
    Promise.all(photos.map(function(ph,i){
      return fetch(ph.url).then(function(x){return x.blob();}).then(compressPhoto).then(function(blob){
        var path=person[0]+'/'+Date.now()+'-'+i+'.jpg';
        return sb.storage.from('goa27-vax-photos').upload(path,blob,{contentType:'image/jpeg'}).then(function(up){
          if(up.error)throw up.error;
          paths.push(path);
        });
      });
    })).then(function(){
      return sb.from('goa27_vax_records').insert({
        family:family.name,person:person[1],
        entries:r.entries.map(function(e){return{vaccine:e.vaccine,label:(e.vaccine==='other'?(e.otherLabel||'אחר'):vlabel(e.vaccine)),date:e.date,dose:e.dose,clarity:e.clarity,src:e.src?photoNum(person[0],e.src):null};}),
        note:r.note||null,photo_paths:paths
      });
    }).then(function(ins){
      if(ins.error){st.textContent='השליחה נכשלה: '+(ins.error.message||'');btn.disabled=false;return;}
      st.textContent='נשלח לפיני. הרישום המקומי נשאר במכשיר — אפשר למחוק אותו עם הכפתור למטה.';
    }).catch(function(e){st.textContent='השליחה נכשלה.';btn.disabled=false;});
  };
  box.appendChild(btn);box.appendChild(st);
}
function paintReview(box,sb){
  box.appendChild(el('p','צפיית סוקר: הרישומים שנשלחו, לפי מטייל.',{className:'vx-hint'}));
  var wrap=el('div');
  box.appendChild(wrap);
  wrap.appendChild(el('p','טוען...',{className:'vx-status'}));
  sb.from('goa27_vax_records').select('*').order('submitted_at',{ascending:true}).then(function(r){
    wrap.replaceChildren();
    if(r.error){wrap.appendChild(el('p','שגיאה בטעינת הרישומים.',{className:'vx-nophoto'}));return;}
    if(!r.data||!r.data.length){wrap.appendChild(el('p','עוד לא נשלחו רישומים.'));return;}
    r.data.forEach(function(row){
      var card=el('div',null,{className:'vx-sub'});
      card.appendChild(el('strong',row.person+' (משפחת '+row.family+') — '+new Date(row.submitted_at).toLocaleString('he-IL')));
      (row.entries||[]).forEach(function(e,i){
        card.appendChild(el('div',(i+1)+'. '+(e.label||'')+(e.date?' — '+e.date:'')+(e.dose?' — מנה '+e.dose:'')+(e.clarity&&e.clarity!=='קריא'?' — '+e.clarity:'')+(e.src?' — מקור: תמונה '+e.src:'')));
      });
      if(row.note)card.appendChild(el('div','הערות: '+row.note));
      var imw=el('div',null,{className:'vx-subimgs'});
      card.appendChild(imw);
      (row.photo_paths||[]).forEach(function(p,i){
        sb.storage.from('goa27-vax-photos').download(p).then(function(d){
          if(d.error)return;
          var u=URL.createObjectURL(d.data);
          var im=el('img',null,{src:u,alt:'תמונה '+(i+1)+' של '+row.person});
          im.onclick=function(){bigImg(u,'תמונה מהפנקס');};
          imw.appendChild(im);
        });
      });
      wrap.appendChild(card);
    });
  });
}

var main=document.querySelector('main');
if(main){
  var pq=document.getElementById('personal-questionnaires');
  if(pq&&pq.parentNode===main){main.insertBefore(root,pq.nextSibling);}
  else{main.insertBefore(root,main.firstChild);}
  idbOpen().then(function(){
    return idbAll();
  }).then(function(all){
    (all||[]).forEach(function(o){
      var arr=photosByPerson[o.person]=photosByPerson[o.person]||[];
      arr.push({id:o.id,url:URL.createObjectURL(o.blob)});
    });
    render();
  });
  if(location.hash==='#vaccines'){requestAnimationFrame(function(){root.scrollIntoView({block:'start'});});}
}
})();
