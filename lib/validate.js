// Local profile validators. Check the original UTF-8 bytes before decoding into objects.
'use strict';
const fs = require('node:fs');
const decoder = new TextDecoder('utf-8', {fatal:true, ignoreBOM:true});
function requireValue(ok) { if (!ok) throw new Error('invalid profile input'); }
function parseBytes(bytes) {
  const text = decoder.decode(bytes);
  // JSON.parse checks grammar. This pass first checks properties lost on conversion:
  // a repeated name (including escaped aliases), integer spelling and precision.
  const scan = /"(?:\\.|[^"\\])*"|-?[0-9]+(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?|[{}\[\]]/gy;
  const stack = [];
  let i=0;
  while (i<text.length) {
    if (' \t\r\n,:'.includes(text[i])) {i++; continue;}
    scan.lastIndex=i;
    const match=scan.exec(text);
    if (!match) {
      // Only JSON literal tokens remain. Their types are checked against the profile.
      const literal=['true','false','null'].find(x=>text.startsWith(x,i));
      requireValue(literal);
      i+=literal.length;
      continue;
    }
    const token=match[0];
    i=scan.lastIndex;
    if (token==='{' || token==='[') {
      requireValue(stack.length<32); // Test adapter limit. Profile objects are shallow.
      stack.push(token==='{' ? new Set() : null);
    } else if (token==='}' || token===']') {
      stack.pop();
    } else if (token[0]==='"') {
      let j=i;
      while (j<text.length && ' \t\r\n'.includes(text[j])) j++;
      if (text[j]===':') {
        const key=JSON.parse(token), names=stack.at(-1);
        requireValue(names && !names.has(key));
        names.add(key);
      }
    } else {
      requireValue(/^-?(0|[1-9][0-9]*)$/.test(token) && Number.isSafeInteger(Number(token)));
    }
  }
  return JSON.parse(text);
}
const fields=(x,keys)=>x!==null && typeof x==='object' && !Array.isArray(x) &&
  Object.keys(x).length===keys.length && keys.every(k=>Object.hasOwn(x,k));
const id=s=>typeof s==='string' && s.length>0 && s.length<=128 && !/[^A-Za-z0-9._:/-]/.test(s);
const ids=(x,ks)=>ks.every(k=>id(x[k]));
const time=x=>Number.isSafeInteger(x)&&x>=0;
const reviewFields=['slot','reviewer','object','revision','property'];
function review(x,report=false) {
  return fields(x,['profile',...reviewFields,...(report?['status','recorded','basis']:[])]) &&
    x.profile==='hce-01' && ids(x,reviewFields) && (!report || (time(x.recorded) &&
    id(x.basis) && ['pass','fail','inconclusive','skipped'].includes(x.status)));
}
const keyFields=['issuer','scope','use','term'];
const validKey=x=>fields(x,keyFields) && ids(x,keyFields);
const termQuery=q=>fields(q,['key','at','candidate'])&&validKey(q.key)&&time(q.at)&&id(q.candidate);
function op(x,event) {
  const allowed=event?['set','withdraw']:['set','withdraw','unbound','conflict'];
  return allowed.includes(x?.op) && fields(x,['op',...(event?['id','effective']:[]),
    ...(x.op==='set'?['definition']:[])]) && (x.op!=='set'||id(x.definition));
}
function snapshot(s) {
  if (!fields(s,['profile','key','start','through','initial','events']) ||
      s.profile!=='vtb-02'||!validKey(s.key)||!time(s.start)||!time(s.through)||s.start>s.through||
      !op(s.initial,false)||(!s.start && s.initial.op!=='unbound')||!Array.isArray(s.events)) return false;
  const seen=new Set();
  for(const e of s.events){
    if(!op(e,true)||!id(e.id)||seen.has(e.id)||!time(e.effective)||
       e.effective<s.start||e.effective>s.through) return false;
    seen.add(e.id);
  }
  return true;
}
const runKeys='id subject condition task rubric metric unit basis resources assessment'.split(' ');
const help=x=>['assisted','unaided','unknown'].includes(x);
function run(r) {
  return fields(r,[...runKeys,'assistance','value']) && ids(r,runKeys) && help(r.assistance) &&
    Number.isInteger(r.value) && r.value>=-2147483648 && r.value<=2147483647;
}
function performance(x) {
  if(!fields(x,['profile','runs','claim'])||x.profile!=='hapi-02'||!Array.isArray(x.runs))return false;
  const c=x.claim, diff=c?.kind==='difference';
  if(!fields(c,['kind','run','assistance',...(diff?['baseline','comparison']:[])])||
     (!diff && c.kind!=='result')||!id(c.run)||!help(c.assistance)||
     (diff && (!id(c.baseline)||!id(c.comparison)||c.run===c.baseline)))return false;
  const refs=diff?[c.run,c.baseline]:[c.run];
  return x.runs.length===refs.length && x.runs.every(run) && refs.every(i=>x.runs.some(r=>r.id===i));
}
const validators={query:x=>review(x),report:x=>review(x,true),snapshot,termQuery,performance};
module.exports={parseBytes,review,termQuery,snapshot,performance,run,fields};
