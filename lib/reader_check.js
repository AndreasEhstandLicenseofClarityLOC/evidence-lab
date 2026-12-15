// Reader for the finite family. Node.js, no dependencies.
// The domains and constraint are given in section 3. Source labels are absent.
"use strict";
const {parseBytes,fields}=require('./validate');
const fs=require('node:fs');
const four=xs=>Array.isArray(xs)&&xs.length===4;
const domains={reviewer:['A','B'],claim:['count','scope'],version:['v1','v2']};
const names=['reviewer_claim','reviewer_version','claim_version'];
function valid(req){
  if(!['full','pairs','anchored'].includes(req?.mode))return false;
  const q=req.question;
  if(!Array.isArray(q)||q.length!==2||!domains.claim.includes(q[0])||!domains.version.includes(q[1]))return false;
  const anchored=req.mode==='anchored';
  if(req.mode==='full'){
    return fields(req,['mode','question','records']) && four(req.records) &&
      req.records.every((t,i)=>Array.isArray(t)&&t.length===3&&domains.reviewer.includes(t[0])&&
        domains.claim.includes(t[1])&&domains.version.includes(t[2])&&
        (!i||req.records[i-1].join('/')<t.join('/')));
  }
  if(!fields(req,['mode','question','tables',...(anchored?['anchor']:[])])||!fields(req.tables,names))return false;
  if(anchored && !(Array.isArray(req.anchor)&&req.anchor.length===3&&domains.reviewer.includes(req.anchor[0])
      && req.anchor[1]==='count'&&req.anchor[2]==='v1'))return false;
  return names.every(name=>{
    const [x,y]=name.split('_').map(k=>domains[k]);
    return four(req.tables[name])&&req.tables[name].every((r,i)=>Array.isArray(r)&&r.length===3&&
      r[0]===x[Math.floor(i/2)]&&r[1]===y[i%2]&&Number.isInteger(r[2])&&r[2]>=0&&r[2]<=4);
  });
}
function answer(req){
  if(!valid(req))throw Error('invalid reader request');
  const cells=[["count","v1"],["count","v2"],["scope","v1"],["scope","v2"]];
  const col={reviewer:0,claim:1,version:2};
  let values=new Set();
  for(let n=0;n<16;n++){
    const rows=cells.map(([c,v],i)=>["AB"[(n>>i)&1],c,v]);
    function has(r){return rows.some(t=>t.every((f,k)=>f===r[k]))}
    if(req.mode==="full"){
      if(!req.records.every(has))continue;
    }else{
      const matches=Object.entries(req.tables).every(([key,tuples])=>{
        const [i,j]=key.split("_").map(k=>col[k]);
        return tuples.every(([a,b,m])=>rows.filter(r=>r[i]===a&&r[j]===b).length===m)
      });
      if(!matches||(req.mode==="anchored"&&!has(req.anchor)))continue;
    }
    const match=rows.find(([r,c,v])=>c===req.question[0]&&v===req.question[1]);
    values.add(match[0]);
  }
  if(!values.size)throw Error("inconsistent evidence");
  return values.size===1?[...values]:["unresolved"];
}

module.exports={answer};
