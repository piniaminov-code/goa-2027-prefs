/* Local fake voting server for tests only. Never contacts any real backend.
   Run: node tests/fake-rpc-server.js 8766 */
const http=require('http'),crypto=require('crypto');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const CODES={aminov:'TEST-AMN-0001',teper:'TEST-TPR-0002',greenwald:'TEST-GRN-0003'};
const LABEL={aminov:'אמינוב',teper:'טפר',greenwald:'גרינולד'};
const HASH=Object.fromEntries(Object.entries(CODES).map(([k,v])=>[sha(v),k]));
const DEC={delhi:6,north:4,palolem:5,south:3};
const votes={};const log=[];
function send(res,status,obj){res.writeHead(status,{'Content-Type':'application/json','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'apikey,authorization,content-type'});res.end(JSON.stringify(obj));}
http.createServer((req,res)=>{
 if(req.method==='OPTIONS')return send(res,204,{});
 if(req.url==='/__log')return send(res,200,log);
 let b='';req.on('data',c=>b+=c);req.on('end',()=>{
  let body={};try{body=JSON.parse(b||'{}')}catch(e){return send(res,400,{message:'bad json'})}
  log.push({url:req.url,apikey:req.headers.apikey,body});
  const name=req.url.split('/').pop();
  const pick=(a,b)=>Object.prototype.hasOwnProperty.call(body,a)?body[a]:body[b];
  const d=pick('p_decision','decision');if(!(d in DEC))return send(res,400,{message:'unknown or closed decision'});
  if(name==='cast'){
   const fam=HASH[sha(String(pick('p_code','code')||''))];
   if(!fam)return send(res,200,{ok:false,error:'invalid family code'});
   votes[d]=votes[d]||{};
   const opt=pick('p_option','option');
   if(opt==null)delete votes[d][fam];
   else{if(!(+opt>=0&&+opt<DEC[d]))return send(res,400,{message:'invalid option'});votes[d][fam]=String(opt);}
   return send(res,200,{ok:true,family:LABEL[fam]});
  }
  if(name==='tally'||name==='mine'){
   const fam=HASH[sha(String(pick('p_code','code')||''))];
   if(!fam)return send(res,200,{ok:false,error:'invalid family code'});
   const v=votes[d]||{};
   if(name==='mine')return send(res,200,{ok:true,family:LABEL[fam],option:v[fam]!=null?v[fam]:null});
   const totals={};Object.keys(v).forEach(f=>{totals[v[f]]=(totals[v[f]]||0)+1;});
   return send(res,200,{ok:true,totals});
  }
  send(res,404,{message:'no such rpc'});
 });
}).listen(+process.argv[2]||8766,'127.0.0.1');
module.exports={CODES};
