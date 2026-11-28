/* Phone screenshots for review. Writes ONLY to the folder given as the first argument (keep it outside the repo):
     node tests/screenshots.js /path/outside/repo
   Synthetic data only; requests to any host outside the allowlist are aborted. Floating bot/music buttons are left visible. */
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const OUT=process.argv[2];if(!OUT){console.error('usage: node tests/screenshots.js <out-dir outside the repo>');process.exit(2);}
if(path.resolve(OUT).startsWith(path.resolve(__dirname,'..')+path.sep)){console.error('refusing to write inside the repo');process.exit(2);}
fs.mkdirSync(OUT,{recursive:true});const BASE='http://localhost:8765/index.html';
const ALLOW=/^(localhost|127\.0\.0\.1|fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net)$/;
(async()=>{
 const b=await chromium.launch();
 async function page(q,vp){const ctx=await b.newContext({viewport:vp,deviceScaleFactor:2,reducedMotion:'reduce'});const p=await ctx.newPage();await p.route('**/*',r=>ALLOW.test(new URL(r.request().url()).hostname)?r.continue():r.abort());p.on('dialog',d=>d.accept());await p.goto(BASE+q);await p.evaluate(()=>{const x=document.getElementById('goa-enter');if(x)x.click();});await p.waitForTimeout(900);return p;}
 async function bottomOf(p,sel){await p.evaluate(s=>{const e=document.querySelector(s);const r=e.getBoundingClientRect();window.scrollBy({top:r.bottom-innerHeight,behavior:'instant'});},sel);await p.waitForTimeout(250);}
 const save=async(p,name)=>{await p.screenshot({path:path.join(OUT,name)});console.log(name);};
 for(const vp of [{width:390,height:844},{width:360,height:740}]){
  const tag=vp.width+'x'+vp.height;
  let p=await page('',vp);
  await p.click('#trip-vote .tp-fam button:nth-child(1)');await bottomOf(p,'#trip-vote');await save(p,`C-${tag}-vote-bottom.png`);
  await p.evaluate(()=>{document.getElementById('tp-clinic').open=true;});await bottomOf(p,'#tp-clinic');await save(p,`C-${tag}-clinic-bottom.png`);
  p=await page('?today=2027-04-16',vp);await p.click('#trip-india .tp-fam button:nth-child(3)');await bottomOf(p,'#trip-india');await save(p,`C-${tag}-india-bottom.png`);
  await p.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));await p.waitForTimeout(250);await save(p,`C-${tag}-page-bottom.png`);
 }
 let p=await page('',{width:390,height:844});
 for(const id of ['trip-status','trip-days','trip-map','trip-vote','trip-fly','trip-india']){const el=await p.$('#'+id);await el.scrollIntoViewIfNeeded();await el.screenshot({path:path.join(OUT,`F-${id}.png`)});console.log(`F-${id}.png`);}
 await b.close();
})();
