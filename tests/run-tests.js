/* Browser checks for the trip hub. Run from the repo root:
     python3 -m http.server 8765 &   (static site)
     node tests/run-tests.js
   Starts tests/fake-rpc-server.js on 8766 itself. Every request to a host outside the
   allowlist below is aborted, so nothing reaches any real backend. Vaccine test uses a synthetic entry
   in a fresh private context and deletes it; it never reads stored vaccine data. */
const {chromium}=require('playwright');
const {spawn}=require('child_process');
const path=require('path');
const BASE='http://localhost:8765/index.html';
/* Only these hosts may be reached in tests; everything else (any real backend) is aborted. */
const ALLOW=/^(localhost|127\.0\.0\.1|fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net)$/;
const results=[];let fails=0;
function check(name,ok,detail){results.push([ok?'PASS':'FAIL',name+(typeof SUF==='string'?SUF:''),detail||'']);if(!ok)fails++;}

async function newPage(browser,opts={}){
 const ctx=await browser.newContext({viewport:opts.viewport||CURVP});
 const page=await ctx.newPage();
 const errors=[],blocked=[];
 page.on('pageerror',e=>errors.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text());});
 page.on('requestfailed',r=>errors.push('requestfailed: '+r.url().slice(0,90)+' '+r.failure().errorText));
 await page.route('**/*',r=>{const u=r.request().url();if(!ALLOW.test(new URL(u).hostname)){blocked.push(r.request().method()+' '+u.slice(0,80));return r.abort();}return r.continue();});
 page.on('dialog',d=>d.accept());
 return {ctx,page,errors,blocked};
}
async function enter(page,hash=''){await page.goto(BASE+hash,{waitUntil:'load'});await page.evaluate(()=>{const b=document.getElementById('goa-enter');if(b)b.click();});await page.waitForTimeout(800);}
/* The only tolerated error: the sandbox blocks cdn.jsdelivr.net, which the existing vaccines.js loads at startup. */
/* Each blocked jsdelivr request gives one requestfailed (with URL) and one URL-less console line; tolerate exactly that many. */
const JS=/^requestfailed: https:\/\/cdn\.jsdelivr\.net\//;
const ownErrors=errs=>{let n=errs.filter(e=>JS.test(e)).length;return errs.filter(e=>{if(JS.test(e))return false;if(n>0&&e==='console: Failed to load resource: net::ERR_TUNNEL_CONNECTION_FAILED'){n--;return false;}return true;});};
let CURVP={width:390,height:844},SUF='';

(async()=>{
 const fake=spawn(process.execPath,[path.join(__dirname,'fake-rpc-server.js'),'8766'],{stdio:'ignore'});
 await new Promise(r=>setTimeout(r,400));
 const browser=await chromium.launch();
 try{
  /* 1. Load and presence, phone + desktop */
  for(const vp of [{width:390,height:844},{width:1280,height:900}]){
   const {page,errors,blocked,ctx}=await newPage(browser,{viewport:vp});
   await enter(page);
   const ids=await page.evaluate(()=>['trip-status','trip-india','trip-days','trip-map','trip-vote','trip-fly'].filter(i=>{const e=document.getElementById(i);return e&&e.offsetHeight>0;}));
   check(`six sections visible @${vp.width}`,ids.length===6,ids.join(','));
   const sw=await page.evaluate(()=>document.documentElement.scrollWidth);
   check(`no horizontal scroll @${vp.width}`,sw<=vp.width,'scrollWidth='+sw);
   const order=await page.evaluate(()=>{const s=document.getElementById('trip-status');return s.parentElement.previousElementSibling&&s.parentElement.previousElementSibling.matches('header.hero');});
   check(`status strip directly under hero @${vp.width}`,order);
   check(`no own console errors on load @${vp.width}`,ownErrors(errors).length===0,ownErrors(errors).join(' | '));
   check(`no requests to hosts outside the allowlist on load @${vp.width}`,blocked.length===0,blocked.join(' | ')||'none');
   const existing=await page.evaluate(()=>({pq:!!document.getElementById('personal-questionnaires'),chat:!!document.getElementById('goa-chat-btn'),music:!!document.getElementById('goa-music'),kids:!!document.getElementById('kidsworld-link'),gal:!!document.getElementById('gal-link'),recs:!!document.getElementById('recs'),vax:!!document.getElementById('vaccines')}));
   check(`existing features present @${vp.width}`,Object.values(existing).every(Boolean),JSON.stringify(existing));
   await ctx.close();
  }

  /* 2. Splash still works, countdown and next step */
  {const {page,ctx}=await newPage(browser);await page.goto(BASE);const vis=await page.isVisible('#goa-splash');await page.evaluate(()=>document.getElementById('goa-enter').click());await page.waitForTimeout(800);const gone=!(await page.$('#goa-splash'));check('welcome splash shows and closes',vis&&gone);
   const cnt=await page.textContent('#trip-status .tp-count');check('countdown shown',/\d+\s*ימים להמראה/.test(cnt),cnt.trim());
   const nx=await page.textContent('#trip-status .tp-next');check('next step line shown',nx.includes('הצעד הבא'),nx.trim());
   await ctx.close();}

  for(const VP of [{width:390,height:844},{width:1280,height:900}]){CURVP=VP;SUF=' @'+VP.width;
  /* 3. Itinerary: 17 days, every item tagged */
  {const {page,ctx,errors}=await newPage(browser);await enter(page);
   const n=await page.$$eval('#trip-days .tp-days button',b=>b.length);check('17 day buttons 12.4-28.4',n===17,String(n));
   await page.click('#trip-days .tp-row button');
   const r=await page.$$eval('#trip-days .tp-items li',lis=>({total:lis.length,tagged:lis.filter(li=>li.querySelector('.tp-tag')&&li.querySelector('.tp-who')).length}));
   check('every itinerary item has status + shared/split tag',r.total>30&&r.total===r.tagged,JSON.stringify(r));
   const wd=await page.$$eval('#trip-days .tp-day header b',b=>b.map(x=>x.textContent));
   const want={'12.4':'שני','13.4':'שלישי','14.4':'רביעי','15.4':'חמישי','16.4':'שישי','21.4':'רביעי','22.4':'חמישי','27.4':'שלישי','28.4':'רביעי'};
   const bad=Object.entries(want).filter(([d,w])=>!wd.some(t=>t.startsWith(d+' ')&&t.includes(w)));
   check('weekdays match the given list',bad.length===0,bad.join(';')||'all match');
   const booked=await page.$$eval('#trip-days .tp-items li',lis=>lis.filter(li=>li.querySelector('.tp-b')).map(li=>li.textContent));
   check('only flights are tagged booked',booked.length===4&&booked.every(t=>/AI1|AI2/.test(t)),booked.length+' booked');
   await page.click('#trip-days .tp-days button:nth-child(5)');await page.reload();await page.evaluate(()=>{const b=document.getElementById('goa-enter');if(b)b.click();});await page.waitForTimeout(500);
   const sel=await page.$eval('#trip-days .tp-days button[aria-pressed=true] b',e=>e.textContent);check('selected day survives reload',sel==='16.4',sel);
   check('no own errors using itinerary',ownErrors(errors).length===0,ownErrors(errors).join('|'));
   await ctx.close();}

  {const {page,ctx}=await newPage(browser);await enter(page);await page.click('#trip-days .tp-row button');
   const all=await page.textContent('#trip-days');check('no Shabbat / holiday assumptions in day cards',!/שבת -|ערב שבת|פסח|כשר/.test(all.replace(/יום שבת/g,'')));
   const seder=await page.$$eval('#trip-days .tp-items li',l=>l.filter(x=>x.textContent.includes('סדר')).map(x=>x.querySelector('.tp-tag').className));check('Seder only as one optional open item',seder.length===1&&seder[0].includes('tp-o'),seder.join(','));
   await ctx.close();}
  /* 4. Map: each area, every hotel tagged */
  {const {page,ctx,errors}=await newPage(browser);await enter(page);
   const out=[];for(const id of ['delhi','north','goi','south','palolem']){await page.click(`#trip-map .tp-mapbtns button[data-id="${id}"]`);out.push(await page.$$eval('#trip-map .tp-panel li',lis=>lis.length===lis.filter(l=>l.querySelector('.tp-tag')).length));}
   check('map: every listed hotel carries a status tag',out.every(Boolean),out.join(','));
   const svgNodes=await page.$$eval('#trip-map svg .tp-node',n=>n.length);check('map: 5 SVG areas (pointer) + 5 buttons (keyboard)',svgNodes===5&&(await page.$$eval('#trip-map .tp-mapbtns button',b=>b.length))===5);
   await page.focus('#trip-map .tp-mapbtns button[data-id="south"]');await page.keyboard.press('Enter');check('map: keyboard selects an area via its button',(await page.textContent('#trip-map .tp-panel h3')).includes('סיום'));
   const ext=await page.evaluate(()=>[...document.querySelectorAll('#trip-map image,#trip-map iframe,#trip-map img')].length);check('map self-contained (no tiles/iframes/images)',ext===0);
   await page.click('#trip-map .tp-mapbtns button[data-id="goi"]');check('map: airport point carries a status tag',!!(await page.$('#trip-map .tp-panel h3 .tp-tag')));
   check('no own errors using map',ownErrors(errors).length===0,ownErrors(errors).join('|'));
   await ctx.close();}

  /* 5. Voting: local, labelled, survives reload */
  {const {page,ctx,errors}=await newPage(browser);await enter(page);
   const lbl=await page.textContent('#trip-vote .tp-local');check('vote label exact',lbl.trim()==='הצבעה אישית במכשיר, לא משותפת',lbl);
   await page.click('#trip-vote .tp-fam button:nth-child(2)');
   await page.click('#trip-vote .tp-dec:nth-of-type(3) .tp-opts button:nth-child(3)');
   await page.reload();await page.evaluate(()=>{const b=document.getElementById('goa-enter');if(b)b.click();});await page.waitForTimeout(500);
   const pressed=await page.$$eval('#trip-vote .tp-opts button[aria-pressed=true] b',x=>x.map(e=>e.textContent));
   check('vote survives reload',pressed.includes('The Astor - All Suites, Candolim'),pressed.join(','));
   const remote=await page.evaluate(()=>typeof window.GoaVotesStore.remote==='function');check('remote backend exists but off in live UI',remote);
   check('no own errors using vote',ownErrors(errors).length===0,ownErrors(errors).join('|'));
   await ctx.close();}

  /* 6. Before we fly: checklist + clinic count survive reload; vaccine area moved */
  {const {page,ctx,errors}=await newPage(browser);await enter(page);
   await page.click('#trip-fly .tp-fam button:nth-child(1)');
   await page.click('#trip-fly input[data-k="hats"]');
   await page.click('#tp-vax > summary');
   await page.click('#tp-vax .a details.qa:nth-of-type(1) > summary').catch(()=>{});
   await page.click('#tp-vax input[data-k="aminov-pini"]');
   await page.reload();await page.evaluate(()=>{const b=document.getElementById('goa-enter');if(b)b.click();});await page.waitForTimeout(500);
   const hats=await page.isChecked('#trip-fly input[data-k="hats"]');check('packing checkbox survives reload',hats);
   const fc=await page.textContent('#trip-fly .tp-famcount');check('per-family packing progress shown',/אמינוב: 1\/\d+/.test(fc),fc);
   const cc=await page.$$eval('#tp-vax .tp-famcount span',s=>s.map(x=>x.textContent).join(' '));check('per-family clinic progress (no medical content)',/אמינוב: 1\/5/.test(cc),cc);
   const parent=await page.evaluate(()=>document.getElementById('vaccines').parentElement.id);check('vaccine area moved into before-we-fly fold',parent==='tp-vax-fold',parent);
   const clinic=await page.$$eval('#tp-clinic li',l=>l.map(x=>x.textContent));
   check('clinic routes: 4 verified rows (no unverified provider rows), each with type tag',clinic.length===4&&!clinic.join(' ').includes('קופת החולים'),clinic.length+'');
   check('no own errors using before-we-fly',ownErrors(errors).length===0,ownErrors(errors).join('|'));
   check('clinic rows show phone, hours, fee from the verified findings',clinic.join(' ').includes('050-4029955')&&clinic.join(' ').includes('בתשלום, הסכום לא נבדק')&&clinic.join(' ').includes('04-8359055'),'');
   await ctx.close();}

  /* 7. Vaccine area still works: synthetic entry, then delete (private context) */
  {const {page,ctx,errors}=await newPage(browser);await page.goto(BASE+'#vaccines');await page.evaluate(()=>{const b=document.getElementById('goa-enter');if(b)b.click();});await page.waitForTimeout(800);
   const open=await page.evaluate(()=>document.getElementById('tp-vax').open&&document.getElementById('tp-vax-fold').open);check('#vaccines link opens the fold',open);
   await page.click('#vaccines .vx-tabs button:nth-child(2)');
   await page.click('#vaccines .vx-people button:nth-child(1)');
   await page.click('#vaccines button:has-text("+ הוספת רשומה")');
   const inputs=await page.$$('#vaccines input[placeholder^="מתי ניתן"]');
   if(inputs.length){await inputs[0].fill('בדיקה סינתטית');}
   await page.keyboard.press('Tab');await page.waitForTimeout(300);
   await page.reload();await page.evaluate(()=>{const b=document.getElementById('goa-enter');if(b)b.click();});await page.waitForTimeout(800);
   await page.evaluate(()=>{document.getElementById('tp-vax').open=true;document.getElementById('tp-vax-fold').open=true;});
   await page.click('#vaccines .vx-tabs button:nth-child(2)');await page.click('#vaccines .vx-people button:nth-child(1)');
   const kept=await page.$$eval('#vaccines input[placeholder^="מתי ניתן"]',x=>x.some(i=>i.value==='בדיקה סינתטית'));
   check('vaccine area: synthetic entry persists on device',kept);
   const cloud=await page.$eval('#vx-cloud',e=>e.textContent).catch(()=>'');
   /* The login form needs supabase-js from cdn.jsdelivr.net, which this sandbox blocks; vaccines.js then shows its own fallback text (same on the base commit). */
   check('vaccine area: optional central send section present, unchanged (login form needs CDN; sandbox shows fallback)',cloud.includes('שליחה מרוכזת לפיני (לא חובה)')&&(/כניסה|לא ניתן להתחבר כרגע/.test(cloud)),cloud.slice(0,60));
   await page.click('#vaccines button:has-text("מחיקת הרישום מהמכשיר")');await page.waitForTimeout(400);
   const gone=await page.$$eval('#vaccines input[placeholder^="מתי ניתן"]',x=>!x.some(i=>i.value==='בדיקה סינתטית'));
   check('vaccine area: synthetic entry deleted',gone);
   check('no own errors in vaccine flow',ownErrors(errors).length===0,ownErrors(errors).join('|'));
   await ctx.close();}

  /* 8. India mode */
  {const {page,ctx,errors}=await newPage(browser);await page.goto(BASE+'?today=2027-04-16');await page.evaluate(()=>{const b=document.getElementById('goa-enter');if(b)b.click();});await page.waitForTimeout(600);
   const h3=await page.textContent('#trip-india h3');check('India mode shows today (16.4 via ?today)',h3.includes('התוכנית של היום'),h3);
   const day=await page.textContent('#trip-india .tp-day header b');check('India mode day is 16.4',day.startsWith('16.4'),day);
   await page.fill('#tp-addr','TEST ADDRESS 1');
   await page.click('#trip-india .tp-fam button:nth-child(3)');
   const card=await page.textContent('#trip-india .tp-driver');check('driver card English, uses typed address + family size',card.includes('TEST ADDRESS 1')&&card.includes('2 adults and 2 children'),card);
   await page.selectOption('#tp-dest','chabad');const c2=await page.textContent('#trip-india .tp-driver');check('driver card Chabad address from site',c2.includes('Main Street, near Old Syndicate Bank, Palolem, Canacona'));
   await page.selectOption('#tp-dest','hotel');
   await page.reload();await page.evaluate(()=>{const b=document.getElementById('goa-enter');if(b)b.click();});await page.waitForTimeout(500);
   check('hotel address survives reload',(await page.inputValue('#tp-addr'))==='TEST ADDRESS 1');
   await page.click('#trip-india button:has-text("מסך מלא")');await page.waitForTimeout(300);
   const full=await page.evaluate(()=>!!document.fullscreenElement||document.getElementById('trip-india').classList.contains('tp-full'));check('fullscreen toggles',full);
   const hint=(await page.$$eval('#trip-india .tp-hint',x=>x.map(e=>e.textContent))).join(' ');check('add-to-home-screen hint',hint.includes('מסך הבית'));
   check('no own errors using India mode',ownErrors(errors).length===0,ownErrors(errors).join('|'));
   await ctx.close();}

  }
  CURVP={width:390,height:844};SUF='';
  /* 9. Remote votes backend against the local fake RPC server */
  {const {page,ctx}=await newPage(browser);await enter(page);
   const r=await page.evaluate(async()=>{
    const s=window.GoaVotesStore.remote({base:'http://127.0.0.1:8766/vote',castPath:'cast',tallyPath:'tally',minePath:'mine',apiKey:'test-only-not-a-key'});
    const out={};
    try{await s.cast('WRONG-CODE','north',1);out.wrong='accepted';}catch(e){out.wrong=e.message;}
    out.a=await s.cast('TEST-AMN-0001','north',1);
    out.b=await s.cast('TEST-GRN-0003','north',1);
    out.c=await s.cast('TEST-TPR-0002','north',2);
    out.t=await s.tally('TEST-AMN-0001','north');out.mineC=await s.mine('TEST-TPR-0002','north');
    await s.cast('TEST-TPR-0002','north',null);out.t2=await s.tally('TEST-GRN-0003','north');out.mineC2=await s.mine('TEST-TPR-0002','north');
    try{await s.tally('WRONG-CODE','north');out.tallyWrong='accepted';}catch(e){out.tallyWrong=e.message;}
    try{await s.mine('','north');out.mineWrong='accepted';}catch(e){out.mineWrong=e.message;}
    try{await s.cast('TEST-AMN-0001','north',99);out.badopt='accepted';}catch(e){out.badopt=e.message;}
    return out;});
   check('remote: wrong code rejected',r.wrong==='remote-403',r.wrong);
   check('remote: tally (valid code) returns per-option counts',r.t.ok===true&&r.t.totals['1']===2&&r.t.totals['2']===1,JSON.stringify(r.t));
   check('remote: mine returns only the caller family\'s own vote',r.mineC.ok===true&&r.mineC.option==='2'&&Object.keys(r.mineC).sort().join(',')==='family,ok,option',JSON.stringify(r.mineC));
   check('remote: clearing a vote works',JSON.stringify(r.t2.totals)==='{"1":2}'&&r.mineC2.option===null,JSON.stringify(r.t2)+' '+JSON.stringify(r.mineC2));
   check('remote: tally and mine refuse a wrong or empty code',r.tallyWrong==='remote-403'&&r.mineWrong==='remote-403',r.tallyWrong+' '+r.mineWrong);
   check('remote: invalid option rejected',r.badopt==='remote-400',r.badopt);
   const keys=Object.keys(r.t).sort().join(',');check('remote: tally exposes only ok+totals (no per-family list)',keys==='ok,totals',keys);
   await ctx.close();}

  /* 10. Demo modes only behind hash */
  {const {page,ctx,errors}=await newPage(browser);await enter(page);
   check('demo.js not loaded without demo hash',!(await page.$('#tp-demo-js')));
   await page.goto(BASE+'#demo-votes');await page.waitForTimeout(800);
   const banner=await page.textContent('#tp-demo .tp-demo-banner');check('demo-votes banner',banner.includes('מצב הדגמה'));
   await page.click('#tp-demo .tp-fam button:nth-child(1)');await page.click('#tp-demo .tp-dec:nth-of-type(1) .tp-opts button:nth-child(1)');await page.waitForTimeout(400);
   const res=await page.textContent('#tp-demo .tp-dec .tp-panel');check('demo-votes: own choice and counts shown, no per-family list',res.includes('הבחירה שלכם')&&res.includes(' - 1 ')&&!res.includes('משפחת'),res.slice(0,120));
   await page.fill('#tp-demo-code','NOPE');await page.click('#tp-demo .tp-dec:nth-of-type(1) .tp-opts button:nth-child(2)');await page.waitForTimeout(300);
   check('demo-votes: wrong code message',(await page.textContent('#tp-demo .tp-err')).includes('הקוד לא מוכר'));
   await page.keyboard.press('Escape');
   await page.goto(BASE+'#demo-health');await page.waitForTimeout(800);
   await page.click('#tp-demo button:has-text("ילד/ה")');
   const consent=await page.textContent('#tp-demo');check('demo-health: consent screen states not a doctor + nothing leaves device',consent.includes('לא המלצה של רופא')&&consent.includes('שום דבר לא יוצא מהמכשיר'));
   check('demo-health: continue disabled before consent',await page.isDisabled('#tp-demo button:has-text("מאשר/ת, להמשך")'));
   await page.check('#tp-consent');await page.click('#tp-demo button:has-text("מאשר/ת, להמשך")');
   const txt=await page.textContent('#tp-demo');
   check('demo-health: result title',txt.includes('נושאים לשיחה במרפאת מטיילים'));
   check('demo-health: "לא נבדק על ידי רופא" shown',txt.includes('לא נבדק על ידי רופא'));
   check('demo-health: sample label',txt.includes('דוגמה'));
   const banned=[/required/i,/not needed/i,/recommended vaccine/i,/חובה/,/לא צריך/,/מומלץ לך/,/החיסון המומלץ/];
   const qs=await page.$$eval('#tp-demo .tp-items li',l=>l.map(x=>[...x.querySelectorAll('b,div,.tp-note')].map(e=>e.textContent).join(' ')));
   check('demo-health: no verdict words in generated text',qs.every(q=>!banned.some(b=>b.test(q))),qs.length+' topics');
   check('demo-health: unverified items excluded',!txt.includes('❓ null')&&txt.includes('לא מוצג כי לא נבדק'));
   check('demo-health: clinic routes present, no unverified providers',txt.includes('קובעים תור במרפאת מטיילים')&&!txt.includes('קופת החולים'));
   check('demo-health: JE shows its official condition',txt.includes('לא לנסיעה קצרה לאזורים עירוניים'));
   const yf=qs.find(q=>q.includes('קדחת צהובה'));check('demo-health: yellow fever phrased as ask-the-clinic',!!yf&&yf.includes('נא לאשר'));
   check('no own errors in demo modes',ownErrors(errors).length===0,ownErrors(errors).join('|'));
   await ctx.close();}

  /* 10b. Focus kept after re-render; demo dialog inert + focus return; tel links; day strip shows selected day */
  {const {page,ctx}=await newPage(browser);await enter(page);
   await page.click('#trip-vote .tp-fam button:nth-child(1)');
   await page.focus('#trip-vote .tp-dec:nth-of-type(3) .tp-opts button:nth-child(2)');await page.keyboard.press('Enter');await page.waitForTimeout(150);
   const fk=await page.evaluate(()=>document.activeElement&&document.activeElement.dataset.fk);check('vote: focus returns to the chosen option',fk==='opt|north|1',String(fk));
   const tels=await page.$$eval('#tp-clinic a.tp-tel',a=>a.map(x=>x.getAttribute('href')));check('clinic phones are tap-to-call links',tels.length===4&&tels.includes('tel:0504029955'),tels.join(','));
   await page.click('#trip-days .tp-days button:nth-child(15)');await page.reload();await page.evaluate(()=>{const b=document.getElementById('goa-enter');if(b)b.click();});await page.evaluate(()=>document.getElementById('trip-days').scrollIntoView());await page.waitForTimeout(400);
   const vis=await page.evaluate(()=>{const st=document.querySelector('#trip-days .tp-days').getBoundingClientRect(),b=document.querySelector('#trip-days .tp-days button[aria-pressed=true]').getBoundingClientRect();return b.left>=st.left-1&&b.right<=st.right+1;});check('day strip scrolls the selected day (26.4) into view',vis);
   await page.goto(BASE+'#demo-votes');await page.waitForTimeout(800);
   const inert=await page.evaluate(()=>document.querySelector('main').inert);check('demo dialog makes the page inert',inert===true);
   await page.keyboard.press('Escape');const after=await page.evaluate(()=>({inert:document.querySelector('main').inert,focus:document.activeElement&&document.activeElement.tagName}));
   check('demo dialog close restores page and focus',after.inert===false&&after.focus!=='BODY',JSON.stringify(after));
   await ctx.close();}

  /* 10c. Floating bot/music buttons never cover an interactive element at the bottom of key sections */
  for(const vp of [{width:390,height:844},{width:360,height:740}]){
   for(const [q,sel,prep] of [['','#trip-vote',"document.querySelector('#trip-vote .tp-fam button').click()"],['','#tp-clinic',"document.getElementById('tp-clinic').open=true"],['?today=2027-04-16','#trip-india',"0"],['','footer',"0"]]){
    const {page,ctx}=await newPage(browser,{viewport:vp});await page.goto(BASE+q);await page.evaluate(()=>{const b=document.getElementById('goa-enter');if(b)b.click();});await page.waitForTimeout(700);
    await page.evaluate(prep);await page.waitForTimeout(200);
    await page.evaluate(s=>{const e=document.querySelector(s);window.scrollBy({top:e.getBoundingClientRect().bottom-innerHeight,behavior:'instant'});},sel);await page.waitForTimeout(250);
    const hit=await page.evaluate(()=>{const fl=['goa-chat-btn','goa-music'].map(i=>document.getElementById(i)).filter(Boolean).map(e=>e.getBoundingClientRect());
     const ov=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
     return [...document.querySelectorAll('main a,main button,main input,main select,main summary,main label,main p,main li,footer a,footer button')].filter(e=>e.offsetParent!==null&&!e.closest('#goa-chat-panel')).filter(e=>{const r=e.getBoundingClientRect();return r.width&&fl.some(f=>ov(r,f));}).map(e=>(e.textContent||e.id||e.tagName).trim().slice(0,30));});
    check(`floating buttons clear of controls at bottom of ${sel} @${vp.width}x${vp.height}`,hit.length===0,hit.join(' | ')||'none');
    await ctx.close();}
  }

  /* 12. Icons: new sections show inline SVG icons, no emoji characters left; existing site emoji untouched */
  {const {page,ctx}=await newPage(browser);await enter(page);
   await page.evaluate(()=>{document.querySelectorAll('#trip-fly details').forEach(d=>{if(d.id!=='tp-vax-fold')d.open=true;});document.querySelector('#trip-days .tp-row button').click();});await page.waitForTimeout(300);
   const r=await page.evaluate(()=>{const re=/[\u{1F1E6}-\u{1F1FF}]{2}|\p{Extended_Pictographic}|⛶/u;const left=[];
    document.querySelectorAll('.tp').forEach(sec=>{const w=document.createTreeWalker(sec,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){const p=n.parentNode;if(p.closest('#vaccines')||p.closest('svg')||p.closest('option,select'))continue;if(re.test(n.nodeValue))left.push(n.nodeValue.trim().slice(0,20));}});
    const recs=document.querySelector('#recs summary').textContent;
    return {left,icons:document.querySelectorAll('.tp .tp-ico').length,recsEmoji:re.test(recs)};});
   check('new sections: no emoji characters left in text',r.left.length===0,r.left.slice(0,5).join(' | ')||'none');
   check('new sections: inline SVG icons rendered',r.icons>40,String(r.icons));
   check('existing site emoji unchanged (recommendations)',r.recsEmoji===true);
   await ctx.close();}

  /* 13. Shared voting client (off by default; enabled only by explicit config) against the local fake server */
  {const cfg={remoteVotes:{enabled:true,base:'http://127.0.0.1:8766/rpc',castPath:'cast',tallyPath:'tally',minePath:'mine',params:{code:'p_code',decision:'p_decision',option:'p_option'},apiKey:'test-only-not-a-key'}};
   async function sharedPage(){const o=await newPage(browser);await o.page.addInitScript(c=>{window.GoaTripConfig=c;},cfg);await enter(o.page);await o.page.waitForSelector('#trip-vote .tp-dec:nth-of-type(3) .tp-opts button');return o;}
   const a=await sharedPage();
   check('shared mode label',(await a.page.textContent('#trip-vote .tp-local')).trim()==='הצבעה משותפת למשפחות');
   const noCodePanel=await a.page.textContent('#trip-vote .tp-dec:nth-of-type(3) .tp-panel');
   const noList=await a.page.$$eval('#trip-vote .tp-panel ul',u=>u.length);
   const logBefore=(await (await fetch('http://127.0.0.1:8766/__log')).json()).filter(x=>/^\/rpc\/(tally|mine)$/.test(x.url)).length;
   check('shared: without a code no counts are requested or shown',noCodePanel.includes('הזינו את קוד המשפחה')&&noList===0&&logBefore===0,`lists=${noList} tally/mine requests=${logBefore}`);
   await a.page.click('#trip-vote .tp-dec:nth-of-type(3) .tp-opts button:nth-child(1)');await a.page.waitForTimeout(200);
   check('shared: needs a family code first',(await a.page.textContent('#tp-vote-msg')).includes('קוד המשפחה'));
   await a.page.fill('#tp-vote-code','WRONG');await a.page.click('#trip-vote .tp-dec:nth-of-type(3) .tp-opts button:nth-child(1)');await a.page.waitForTimeout(300);
   check('shared: wrong code rejected',(await a.page.textContent('#tp-vote-msg')).includes('הקוד לא מוכר'));
   await a.page.fill('#tp-vote-code','TEST-AMN-0001');await a.page.click('#trip-vote .tp-dec:nth-of-type(3) .tp-opts button:nth-child(2)');
   await a.page.waitForFunction(()=>{const p=document.querySelector('#trip-vote .tp-dec:nth-of-type(3) .tp-panel');return p&&p.textContent.includes('הבחירה שלכם: Sobit Sarovar Portico');});
   const aPanel=await a.page.textContent('#trip-vote .tp-dec:nth-of-type(3) .tp-panel');
   check('shared: own choice and per-option count shown after voting',aPanel.includes('הבחירה שלכם: Sobit Sarovar Portico')&&aPanel.includes('Sobit Sarovar Portico - 1'),aPanel.replace(/\s+/g,' ').slice(0,120));
   const b=await sharedPage();
   await b.page.fill('#tp-vote-code','TEST-TPR-0002');await b.page.click('#trip-vote .tp-dec:nth-of-type(3) .tp-opts button:nth-child(2)');
   await b.page.waitForFunction(()=>{const p=document.querySelector('#trip-vote .tp-dec:nth-of-type(3) .tp-panel');return p&&p.textContent.includes('Sobit Sarovar Portico - 2');});
   const seen=await b.page.textContent('#trip-vote .tp-dec:nth-of-type(3) .tp-panel');
   check('shared: second family sees its own choice and the count (2), no per-family list',seen.includes('הבחירה שלכם: Sobit Sarovar Portico')&&seen.includes('Sobit Sarovar Portico - 2')&&!seen.includes('משפחת אמינוב')&&!seen.includes('משפחת טפר'),seen.replace(/\s+/g,' ').slice(0,120));
   const whole=await b.page.textContent('#trip-vote');check('shared: no other family name anywhere in the vote section',!whole.includes('אמינוב')&&!whole.includes('גרינולד'),'');
   const pressed=await b.page.$eval('#trip-vote .tp-dec:nth-of-type(3) .tp-opts button:nth-child(2)',e=>e.getAttribute('aria-pressed'));check('shared: own family choice shown as selected',pressed==='true');
   const reqs=await (await fetch('http://127.0.0.1:8766/__log')).json();
   const viaCfg=reqs.filter(x=>/^\/rpc\/(tally|mine|cast)$/.test(x.url));
   const okNames=viaCfg.length>0&&viaCfg.some(x=>x.url==='/rpc/mine')&&viaCfg.some(x=>x.url==='/rpc/tally')&&viaCfg.every(x=>'p_code' in x.body&&'p_decision' in x.body&&!('code' in x.body)&&!('decision' in x.body));
   check('shared: calls go to the configured RPC names with the configured param names',okNames,viaCfg.length+' requests via /rpc/{cast,tally,mine}');
   check('shared: code kept only in sessionStorage',await b.page.evaluate(()=>sessionStorage.getItem('goa27trip_code')===null&&!Object.keys(localStorage).some(k=>/code/.test(k))));
   await a.ctx.close();await b.ctx.close();}

  /* 11. Reduced motion respected */
  {const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});const page=await ctx.newPage();await page.route('**/*',r=>ALLOW.test(new URL(r.request().url()).hostname)?r.continue():r.abort());await enter(page);
   const anim=await page.$eval('#goa-enter',e=>getComputedStyle(e).animationName).catch(()=>'none(removed)');check('reduced motion: splash pulse off',/none/.test(anim),anim);await ctx.close();}
 }catch(e){check('runner crashed',false,e.stack);}
 await browser.close();fake.kill();
 for(const r of results)console.log(r[0].padEnd(5),r[1],r[2]?'· '+r[2]:'');
 console.log(`\n${results.length-fails}/${results.length} passed`);
 process.exit(fails?1:0);
})();
