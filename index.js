'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {isDeepStrictEqual: same} = require('node:util');
const {parseBytes} = require('./lib/validate');
const {answer} = require('./lib/reader_check');
const {term} = require('./lib/term');
const receive = require('./lib/receive');
const suites = Object.freeze(['memory','review','semantic','human']);
const read = file => fs.readFileSync(path.join(__dirname, file));
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
function checkName(s) {
  if (!suites.includes(s)) throw Error('Choose memory, review, semantic or human.');
}
function lines(bytes) {
  const b = Buffer.from(bytes);
  const out = [];
  let i = 0;
  while (i < b.length) {
    const lf = b.indexOf(10,i);
    try { out.push(parseBytes(b.subarray(i,lf < 0 ? b.length : lf))); }
    catch { throw Error('Invalid JSON or integer at line '+(out.length+1)); }
    if (lf < 0) break;
    i = lf+1;
  }
  return out;
}
function getSuite(s) {
  checkName(s);
  const base='cases/'+s+'/';
  const b=read(base+'inputs.jsonl');
  const context=read(base+'context.json');
  const ref=parseBytes(read('answers/'+s+'.json'));
  if (sha(b)!==ref.inputSha256 || sha(context)!==ref.contextSha256)
    throw Error('Input or context hash mismatch for '+s);
  const inputs=lines(b);
  if (inputs.length!==ref.answers.length) throw Error('Case count mismatch');
  return {inputs,context:parseBytes(context),inputSha256:ref.inputSha256,
          contextSha256:ref.contextSha256,answers:ref.answers};
}
// Pass only the trusted controls described in the selected suite's README.
function evaluate(s,inputs,context={}) {
  checkName(s);
  if(!Array.isArray(inputs)) throw Error('Expected an array of decoded fixture rows');
  if(s==='memory') return inputs.map(answer);
  if(s==='semantic') return inputs.map(row=>{
    if(row.kind!=='term') throw Error('Unexpected fixture type');
    return term(row);
  });
  if(s==='review') return receive({keys:{reviewer:context.reviewer},query:context.query,
                                   checks:inputs,measurements:[]}).results;
  return receive({keys:context,checks:[],measurements:inputs}).pairResults;
}
function score(s,bytes) {
  const {answers,inputSha256,contextSha256}=getSuite(s);
  const supplied=lines(bytes);
  if (supplied.length!==answers.length)
    throw Error('Expected '+answers.length+' lines, received '+supplied.length);
  const mismatch=[];
  answers.forEach((v,i)=>{if(!same(v,supplied[i])) mismatch.push(i+1);});
  return {suite:s,inputSha256,contextSha256,total:answers.length,
          matched:answers.length-mismatch.length,mismatch};
}
function run(s) {
  const {inputs,context}=getSuite(s);
  return evaluate(s,inputs,context);
}
const encode=rows=>rows.map(row=>JSON.stringify(row)).join('\n')+'\n';
function verify() {
  const manifest=read('SHA256SUMS').toString('utf8').trimEnd().split(/\r?\n/);
  for(const row of manifest) {
    const parts=/^([a-f0-9]{64})  ([a-zA-Z0-9_./-]+)$/.exec(row);
    if (!parts || parts[2].startsWith('/') || parts[2].includes('..') ||
        sha(read(parts[2]))!==parts[1]) throw Error('Package integrity check failed');
  }
  return manifest.length;
}
module.exports={suites,getSuite,evaluate,run,score,encode,verify};
if (require.main===module) {
  try {
    const args=process.argv.slice(2);
    const [mode,s,file]=args;
    verify();
    if(mode==='run' && args.length===2) process.stdout.write(encode(run(s)));
    else if(mode==='score' && args.length===3) {
      const result=score(s,fs.readFileSync(file==='-'?0:file));
      console.log(JSON.stringify(result));
      if(result.mismatch.length) process.exitCode=1;
    } else if(!args.length || (mode==='test'&&args.length===1)) {
      let count=0;
      for(const name of suites) {
        const result=score(name,encode(run(name)));
        if(result.mismatch.length) throw Error(name+' failed lines '+result.mismatch);
        count+=result.matched;
        console.log(name.padEnd(10),result.matched+'/'+result.total);
      }
      console.log('PASS',count,'fixture answers. Local data only.');
    } else throw Error('Use node index.js [test | run SUITE | score SUITE FILE]');
  } catch(e) { console.error(e.message); process.exitCode=2; }
}
