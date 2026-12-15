'use strict';
const crypto=require('node:crypto');
module.exports=function receive({keys,checks,measurements,query}){
const validate=require('./validate');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function open(item,who){
  if(typeof item?.container!=='string'||!Object.hasOwn(keys,who))return null;
  const c=Buffer.from(item.container,'base64'), m=c.subarray(64);
  if(c.length<=64||c.toString('base64')!==item.container)return null;
  if(hash(c)!==item.reference || !crypto.verify(null,m,keys[who],c.subarray(0,64)))return null;
  return m;
}
function appraisal(x){
  if(!validate.review(query))return 'invalid';
  const m=open(x,'reviewer');
  if(!m)return 'unknown';
  const i=m.indexOf(10);
  if(i<0)return 'unknown';
  const [act,person,time,...extra]=m.subarray(0,i).toString().split('/');
  if(extra.length||act!=='check'||person!==query.reviewer||!/^(0|[1-9][0-9]*)$/.test(time)||Number(time)>10)return 'unknown';
  let r;
  try {r=validate.parseBytes(m.subarray(i+1));} catch {return 'unknown';}
  if(!validate.review(r,true))return 'unknown';
  if(!Object.keys(query).every(k=>query[k]===r[k])||r.basis!=='ok')return 'unknown';
  return ['pass','fail','inconclusive'].includes(r.status)?r.status:'unknown';
}
const results=checks.map(appraisal);
function evaluate(x,proofs,policy){
  if(!validate.performance(x))return ['invalid',null];
  const claim=x.claim, ordered=(claim.kind==='result'?[claim.run]:[claim.run,claim.baseline]).map(id=>x.runs.find(r=>r.id===id));
  const definite=v=>v==='assisted'||v==='unaided';
  let missing=false;
  for(const run of ordered){
    const declared=[run.assistance,run.id===claim.run?claim.assistance:null].filter(definite);
    if(new Set(declared).size>1)return ['conflict',null];
    const p=Object.hasOwn(proofs,run.id)?proofs[run.id]:null;
    const b=p&&Object.hasOwn(keys,run.id)&&open(p,run.id);
    if(!b){missing=true;continue;}
    let source;
    try {source=validate.parseBytes(b);} catch {missing=true;continue;}
    // This local envelope contains one complete run. Other sources can use a separate verifier.
    if(!validate.run(source?.run) || source.run.id!==run.id){missing=true;continue;}
    if(source.boundary!=='64-source-queries' || source.uncertainty!=='enumerated-only' ||
       source.attempts!==1 || source.evaluator!=='reader-v1'){missing=true;continue;}
    // Only applicable records can contradict the run. Unknown makes no assertion.
    for(const k of Object.keys(run)){
      if(k==='assistance')continue;
      if(!Object.hasOwn(source.run,k))missing=true;
      else if(source.run[k]!==run[k])return ['conflict',null];
    }
    const observed=source.run.assistance;
    if(declared.length && !definite(observed))missing=true;
    if(definite(observed) && declared.some(v=>v!==observed))return ['conflict',null];
  }
  if(missing)return ['incomplete',null];
  const [a,b]=ordered;
  if(!b)return ['supported',a.value];
  if(['task','condition','rubric','metric','unit','basis'].some(k=>a[k]!==b[k]))return ['incomparable',null];
  if(!policy||claim.comparison!=='comparison-v1')return ['incomplete',null];
  if(a.subject!=='system-A'||a.resources!=='full-v1'||b.subject!=='system-B'||b.resources!=='pairs-v1')return ['incomparable',null];
  return ['supported',a.value-b.value];
}
const pairResults=measurements.map(({claim,proof,policy})=>evaluate(claim,proof,policy));
return {results,pairResults};
};
