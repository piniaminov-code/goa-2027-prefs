/* מצב הדגמה בלבד (#demo-votes, #demo-health). נטען רק כשה-hash הזה בכתובת.
   - לא נוגע ב-vaccines.js, לא קורא את האחסון שלו, ולא שולח דבר ל-Supabase או לשום שרת.
   - ההצבעה המשותפת רצה מול mock מקומי של ה-RPC (בתוך הדף), לא מול הפרויקט האמיתי.
   - רשומות החיסונים כאן סינתטיות לגמרי ומסומנות "דוגמה". */
(function(){
'use strict';
var T=window.GoaTripData;if(!T)return;
var h=T.h;

/* ---------- שרת הצבעות מדומה, בתוך הדף בלבד ---------- */
function fmt(iso){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||'');return m?(+m[3])+'.'+(+m[2])+'.'+m[1]:iso;}
function sha256(s){return crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)).then(function(b){return Array.from(new Uint8Array(b)).map(function(x){return x.toString(16).padStart(2,'0');}).join('');});}
/* קודים לדוגמה בלבד. */
var DEMO_CODES={aminov:'DEMO-AMN-7Q4K-2XPV',teper:'DEMO-TPR-9JWM-5RTC',greenwald:'DEMO-GRN-3HDZ-8LNB'};
function makeMockRpc(){
 var families=[],votes={};
 var ready=Promise.all(Object.keys(DEMO_CODES).map(function(id){return sha256(DEMO_CODES[id]).then(function(hx){families.push({id:id,label:T.fam(id).name,hash:hx});});}));
 function json(status,obj){return Promise.resolve(new Response(JSON.stringify(obj),{status:status,headers:{'Content-Type':'application/json'}}));}
 return function(url,init){
  return ready.then(function(){
   var name=url.split('/').pop(),body=JSON.parse(init.body||'{}');
   if(!/^[a-z_]+$/.test(body.decision||''))return json(400,{message:'bad decision'});
   if(name==='cast'){
    return sha256(body.code||'').then(function(hx){
     var f=families.filter(function(x){return x.hash===hx;})[0];
     if(!f)return json(200,{ok:false,error:'invalid family code'});
     var k=f.id;
     votes[body.decision]=votes[body.decision]||{};
     if(body.option==null)delete votes[body.decision][k];else votes[body.decision][k]=String(body.option);
     return json(200,{ok:true,family:f.label});
    });
   }
   if(name==='tally'||name==='mine'){
    return sha256(body.code||'').then(function(hx){
     var f=families.filter(function(x){return x.hash===hx;})[0];
     if(!f)return json(200,{ok:false,error:'invalid family code'});
     var v=votes[body.decision]||{};
     if(name==='mine')return json(200,{ok:true,family:f.label,option:v[f.id]!=null?v[f.id]:null});
     var tot={};families.forEach(function(x){if(v[x.id]!=null)tot[v[x.id]]=(tot[v[x.id]]||0)+1;});
     return json(200,{ok:true,totals:tot});
    });
   }
   return json(404,{message:'no such rpc'});
  });
 };
}

/* ---------- כללי "נושאים לשיחה" (טהורים, בלי רשת) ---------- */
var Rules={
 /* record: {age:number, entries:{vaccineId:doses}}; trip: {days, areas}; guidance: health-guidance.json */
 topics:function(record,trip,guidance){
  var out=[];
  guidance.items.forEach(function(it){
   var src=guidance.sources[it.source];
   if(!it.verified||!src||!src.verified)return; /* לא נבדק = לא מוצג */
   var r=it.rule||{};
   if(r.min_age!=null&&record.age<r.min_age)return;
   var note=null;
   if(r.record_key){var d=record.entries[r.record_key];note=d?('בפנקס הדוגמה מופיע רישום ('+d+' '+(d===1?'מנה':'מנות')+'). כדאי לשאול אם הוא מספיק לנסיעה הזו.'):'בפנקס הדוגמה אין רישום לנושא הזה. כדאי לשאול עליו במרפאה.';}
   if(r.trip_context==='short_stay')note=(note?note+' ':'')+'הטיול: '+trip.days+' ימים, '+trip.areas+'.';
   if(r.kid_emphasis&&record.age<18)note=(note?note+' ':'')+'ילדים נוטים ללטף בעלי חיים - שווה לדבר על זה.';
   out.push({id:it.id,topic:it.topic_he,condition:it.condition_he||null,question:it.question_he,note:note,quote:it.quote,source:src.name,url:src.url,checked:src.checked});
  });
  return out;
 },
 BANNED:[/required/i,/not needed/i,/recommended vaccine/i,/חובה/,/לא צריך/,/מומלץ לך/,/החיסון המומלץ/]
};
window.GoaHealthRules=Rules;

/* רשומות סינתטיות בלבד */
var SAMPLE=[
 {id:'sample-adult',label:'דוגמה: מבוגר/ת',age:40,child:false,entries:{mmr:2,dtap:1,hepB:3}},
 {id:'sample-child',label:'דוגמה: ילד/ה בגיל 7',age:7,child:true,entries:{mmr:2,hepA:2,hepB:3,dtap:4,ipv:4}}
];
var TRIP={days:17,areas:'דלהי (לילה ליד השדה) וגואה: צפון, פאלולם וסיום בדרום'};

/* ---------- מעטפת ---------- */
var css=[
'#tp-demo{position:fixed;inset:0;z-index:9600;overflow:auto;background:#120638;color:#fff;padding:0 0 120px}',
'#tp-demo .tp-demo-banner{position:sticky;top:0;z-index:2;background:repeating-linear-gradient(135deg,#ffd166,#ffd166 14px,#ffb84d 14px,#ffb84d 28px);color:#1a0530;font-weight:900;text-align:center;padding:12px 56px;font-size:16px}',
'#tp-demo .tp-demo-in{max-width:640px;margin:0 auto;padding:14px}',
'#tp-demo .tp-demo-close{position:fixed;top:6px;inset-inline-start:8px;z-index:3;min-width:44px;min-height:44px;border-radius:99px;background:#1a0530;color:#fff;border:2px solid #fff;font:inherit;font-weight:700;cursor:pointer}',
'#tp-demo .tp-sample{display:inline-block;background:#ffd166;color:#1a0530;font-weight:900;border-radius:8px;padding:1px 8px;font-size:13px}',
'#tp-demo .tp-quote{display:block;font-size:13px;color:#cdb8ff;margin-top:4px}',
'#tp-demo code{background:#0008;padding:2px 6px;border-radius:6px;direction:ltr;unicode-bidi:isolate}',
'#tp-demo .tp-err{color:#ffb3c4;font-weight:700}',
'#tp-demo .tp-cond{font-size:14px;color:#e8e2ff;margin:4px 0}',
'#tp-demo .tp-fam button{flex:1 1 100%;line-height:1.3}'
].join('\n');
document.head.appendChild(h('style',{text:css}));

var root=null,returnTo=null,inerted=[];
function shell(title){
 if(root)root.remove();
 root=h('div',{id:'tp-demo',cls:'tp',attrs:{role:'dialog','aria-modal':'true','aria-label':title}});
 root.appendChild(h('div',{cls:'tp-demo-banner',text:'מצב הדגמה · נתונים לדוגמה בלבד · לא מחובר לשום שרת'}));
 root.appendChild(h('button',{type:'button',cls:'tp-demo-close',text:'✕',attrs:{'aria-label':'סגירת ההדגמה'},onclick:close}));
 var inner=h('div',{cls:'tp-demo-in'});root.appendChild(inner);
 returnTo=document.activeElement;
 inerted=[].slice.call(document.body.children).filter(function(n){return n!==root&&n.tagName!=='SCRIPT'&&n.tagName!=='STYLE'&&!n.inert;});
 inerted.forEach(function(n){n.inert=true;});
 document.body.appendChild(root);document.body.style.overflow='hidden';
 setTimeout(function(){var c=root.querySelector('.tp-demo-close');if(c)c.focus();},0);
 return inner;
}
function close(){if(root){root.remove();root=null;}inerted.forEach(function(n){n.inert=false;});inerted=[];document.body.style.overflow='';var t=(returnTo&&document.contains(returnTo)&&returnTo!==document.body)?returnTo:document.getElementById('tp-st-h');if(t){if(!t.hasAttribute('tabindex')&&t.tagName==='H2')t.setAttribute('tabindex','-1');t.focus({preventScroll:true});}if(/^#demo-/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);}
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&root)close();});

/* ---------- #demo-votes ---------- */
function openVotes(){
 var box=shell('הדגמה: הצבעה משותפת');
 var store=T.remoteStore=window.GoaVotesStore.remote({base:'mock://demo',castPath:'cast',tallyPath:'tally',minePath:'mine',apiKey:'demo-not-a-key',fetchImpl:makeMockRpc()});
 box.appendChild(h('h2',{text:'🗳️ הצבעה משותפת למשפחות - הדגמה'}));
 box.appendChild(h('p',{cls:'tp-sub',text:'כך תיראה הצבעה משותפת אחרי אישור. כאן היא רצה מול שרת מדומה בתוך הדף - שום דבר לא נשמר ושום דבר לא נשלח. באתר החי ההצבעה עדיין אישית במכשיר.'}));
 var code=null;
 var codeBox=h('div',{cls:'tp-box'});
 var inp=h('input',{type:'text',id:'tp-demo-code',autocomplete:'off',dir:'ltr',placeholder:'DEMO-...',attrs:{'aria-describedby':'tp-demo-err'}});
 var err=h('p',{cls:'tp-err',id:'tp-demo-err',attrs:{role:'alert'}});
 function fail(msg){err.textContent=msg;inp.setAttribute('aria-invalid','true');inp.focus();}
 codeBox.appendChild(h('label',{cls:'tp-lbl',htmlFor:'tp-demo-code',text:'קוד המשפחה (המארגן מחלק לכל משפחה קוד סודי)'}));
 codeBox.appendChild(inp);
 var quick=h('div',{cls:'tp-fam'});
 Object.keys(DEMO_CODES).forEach(function(id){quick.appendChild(h('button',{type:'button',text:'קוד לדוגמה: '+T.fam(id).name,onclick:function(){inp.value=DEMO_CODES[id];}}));});
 codeBox.appendChild(quick);codeBox.appendChild(err);
 box.appendChild(codeBox);
 var area=h('div');box.appendChild(area);
 function draw(){
  area.replaceChildren();
  var ds=T.DECISIONS.slice(0,2);
  ds.forEach(function(d){
   var dec=h('div',{cls:'tp-dec'});dec.appendChild(h('h3',{text:d.q}));
   T.voteOptions(dec,d,null,function(i){
    code=inp.value.trim();err.textContent='';inp.removeAttribute('aria-invalid');
    if(!code){fail('צריך להזין קוד משפחה קודם.');return;}
    var k='opt|'+d.id+'|'+i;store.cast(code,d.id,i).then(function(){draw();setTimeout(function(){var b=area.querySelector('[data-fk="'+k+'"]');if(b)b.focus({preventScroll:true});},50);},function(e){fail(e.message==='remote-403'?'הקוד לא מוכר. בודקים שוב מול המארגן.':(e.message==='remote-429'?'יותר מדי ניסיונות. מחכים דקה.':'משהו השתבש. נסו שוב בעוד רגע.'));});
   });
   var res=h('div',{cls:'tp-panel'});dec.appendChild(res);
   var cc=inp.value.trim();
   res.appendChild(h('b',{text:'תוצאות משותפות (הדגמה): '}));
   if(!cc){res.appendChild(document.createTextNode('הזינו קוד משפחה כדי לראות את הבחירה שלכם ואת הסיכום.'));}
   else Promise.all([store.mine(cc,d.id),store.tally(cc,d.id)]).then(function(arr){
    var m=arr[0],t=arr[1];
    res.appendChild(h('p',{text:m.option!=null?'הבחירה שלכם: '+d.opts[+m.option][0]:'עוד לא בחרתם.'}));
    var keys=Object.keys(t.totals);
    if(!keys.length){res.appendChild(document.createTextNode('עוד אין קולות.'));return;}
    var tl=h('ul');keys.forEach(function(o){tl.appendChild(h('li',{text:d.opts[+o][0]+' - '+t.totals[o]+' '+(t.totals[o]===1?'משפחה':'משפחות')}));});res.appendChild(h('p',{text:'סיכום:'}));res.appendChild(tl);
   },function(){res.appendChild(document.createTextNode('הקוד לא מוכר.'));});
   area.appendChild(dec);
  });
 }
 draw();
}

/* ---------- #demo-health ---------- */
function openHealth(){
 var box=shell('הדגמה: נושאים לשיחה במרפאת מטיילים');
 box.appendChild(h('h2',{text:'💉 הדגמה: מהפנקס לשיחה במרפאה'}));
 box.appendChild(h('p',{cls:'tp-sub',text:'רשומות לדוגמה בלבד - לא של אף אחד מהמשפחות. אזור החיסונים האמיתי לא משתנה, והקוד הזה לא קורא אותו.'}));
 box.appendChild(h('p',{cls:'tp-local',text:'לא נבדק על ידי רופא'}));
 var area=h('div');box.appendChild(area);
 var guidance=null,consent={};
 area.appendChild(h('p',{text:'טוען…',attrs:{role:'status'}}));
 fetch('health-guidance.json?v=1').then(function(r){return r.json();}).then(function(g){guidance=g;pick();},function(){area.appendChild(h('p',{cls:'tp-err',text:'קובץ ההנחיות לא נטען.'}));});
 function pick(){
  area.replaceChildren();
  area.appendChild(h('h3',{text:'בוחרים רשומה לדוגמה'}));
  SAMPLE.forEach(function(r){area.appendChild(h('button',{type:'button',style:'width:100%;margin:6px 0',onclick:function(){consent[r.id]?result(r):consentScreen(r);}},[h('span',{cls:'tp-sample',text:'דוגמה'}),' '+r.label]));});
 }
 function consentScreen(r){
  area.replaceChildren();
  area.appendChild(h('h3',null,[h('span',{cls:'tp-sample',text:'דוגמה'}),' אישור לפני שמסדרים - '+r.label]));
  var who=r.child?'הורה של הילד/ה מאשר/ת':'בעל/ת הרשומה מאשר/ת';
  area.appendChild(h('ul',null,[
   h('li',{text:'מה משתמשים בו: רק רשימת החיסונים שבפנקס הדוגמה וגיל, יחד עם תאריכי הטיול והאזורים.'}),
   h('li',{text:'עם מי משתפים: עם אף אחד. הכל מחושב בטלפון הזה.'}),
   h('li',{text:'זו לא המלצה של רופא ולא החלטה רפואית. התוצאה היא רשימת שאלות למרפאת מטיילים.'}),
   h('li',{text:'שום דבר לא יוצא מהמכשיר בלי אישור מפורש שלכם. בהדגמה הזו אין בכלל אפשרות שליחה.'}),
   h('li',{text:who+'.'})]));
  var cb=h('input',{type:'checkbox',id:'tp-consent'});
  var go=h('button',{type:'button',cls:'tp-primary',text:'מאשר/ת, להמשך',disabled:true,onclick:function(){consent[r.id]=true;result(r);}});
  cb.onchange=function(){go.disabled=!cb.checked;};
  area.appendChild(h('ul',{cls:'tp-check'},[h('li',null,[h('label',null,[cb,h('span',{text:'קראתי ואני מאשר/ת ('+who+')'})])])]));
  area.appendChild(h('div',{cls:'tp-row'},[go,h('button',{type:'button',text:'ביטול',onclick:pick})]));
 }
 function result(r){
  area.replaceChildren();
  area.appendChild(h('h3',null,[h('span',{cls:'tp-sample',text:'דוגמה'}),' נושאים לשיחה במרפאת מטיילים']));
  area.appendChild(h('p',{cls:'tp-note',text:r.label+' · מידע כללי בלבד, לא נבדק על ידי רופא. ההחלטות - במרפאה.'}));
  var list=Rules.topics({age:r.age,entries:r.entries},TRIP,guidance);
  var ol=h('ol',{cls:'tp-items'});
  list.forEach(function(t){
   var li=h('li',null,[h('b',{text:t.topic})]);if(t.condition)li.appendChild(h('div',{cls:'tp-cond',text:'📄 '+t.condition}));li.appendChild(h('div',{text:'❓ '+t.question}));
   if(t.note)li.appendChild(h('span',{cls:'tp-note',text:t.note}));
   li.appendChild(h('span',{cls:'tp-quote'},['סיכום של עמוד המקור: ',h('bdi',{text:t.quote,lang:/^[A-Za-z]/.test(t.quote)?'en':'he',dir:/^[A-Za-z]/.test(t.quote)?'ltr':'rtl'})]));
   li.appendChild(h('span',{cls:'tp-note'},[h('a',{href:t.url,target:'_blank',rel:'noopener',text:t.source}),' · נבדק '+fmt(t.checked)]));
   ol.appendChild(li);
  });
  area.appendChild(list.length?ol:h('p',{text:'אין כרגע נושאים מאומתים להצגה. בכל מקרה - לפנות למרפאת מטיילים.'}));
  var skipped=guidance.items.filter(function(i){return !i.verified;}).map(function(i){return i.topic_he;});
  if(skipped.length)area.appendChild(h('p',{cls:'tp-note',text:'לא מוצג כי לא נבדק: '+skipped.join(', ')+'.'}));
  area.appendChild(h('h3',{text:'🏥 קובעים תור במרפאת מטיילים'}));
  var ul=h('ul',{cls:'tp-links'});
  guidance.clinic_routes.forEach(function(c){var li=h('li',null,[c.url?h('a',{href:c.url,target:'_blank',rel:'noopener',text:c.name_he}):h('b',{text:c.name_he}),' ',h('span',{cls:'tp-tag tp-o',text:c.type})]);li.appendChild(T.phoneLine(c.phone));li.appendChild(h('span',{cls:'tp-note',text:'🕗 שעות: '+c.hours}));li.appendChild(h('span',{cls:'tp-note',text:'💳 עלות: '+c.fee}));li.appendChild(h('span',{cls:'tp-note',text:c.note_he+' · נבדק '+fmt(c.checked)}));ul.appendChild(li);});
  area.appendChild(ul);
  area.appendChild(h('div',{cls:'tp-row'},[h('button',{type:'button',text:'חזרה לרשומות לדוגמה',onclick:pick})]));
 }
}

window.GoaDemo={open:function(hash){if(hash==='#demo-votes')openVotes();else if(hash==='#demo-health')openHealth();},rules:Rules,makeMockRpc:makeMockRpc,DEMO_CODES:DEMO_CODES};
})();
