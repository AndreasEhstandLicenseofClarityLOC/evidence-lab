'use strict';
const kit=require('./index');
const assert=require('node:assert/strict');
const cp=require('node:child_process');
const path=require('node:path');
assert(kit.verify()>0);
for (const name of kit.suites) {
  const {inputs,context,answers}=kit.getSuite(name);
  assert.deepEqual(kit.evaluate(name,inputs,context),answers);
  const bytes=kit.encode(answers);
  const score=input=>kit.score(name,input);
  assert.equal(score(bytes.replace(/\n/g,'\r\n')).matched,answers.length);
  assert.equal(score(bytes.trimEnd()).matched,answers.length);
  const bad=kit.encode([null,...answers.slice(1)]);
  assert.deepEqual(score(bad).mismatch,[1]);
  const short=kit.encode(answers.slice(1));
  assert.throws(()=>score(short));
  assert.throws(()=>score(bytes+'\n'));
  assert.throws(()=>score('\ufeff'+bytes));
  assert.throws(()=>score(Buffer.concat([Buffer.of(255),Buffer.from(bytes)])));
  assert.throws(()=>score('{"test":1,"t\\u0065st":2}\n'+short));
  for (const [input,status] of [[bytes,0],[bad,1],[short,2]]) {
    const proc=cp.spawnSync(process.execPath,[path.join(__dirname,'index.js'),'score',name,'-'],{input});
    assert.equal(proc.status,status);
  }
  console.log('PASS', name, 'API, input handling and exit codes');
}
const {inputs,context}=kit.getSuite('review');
const signed=structuredClone(inputs[5]);
signed.reference='0'.repeat(64);
assert.deepEqual(kit.evaluate('review',[inputs[5],signed],context),['pass','unknown']);
assert.throws(()=>kit.run('../memory'));
assert.throws(()=>kit.score('human',kit.encode(kit.run('human')).replace(',8]',',8.0]')));
console.log('PASS digest control, suite names and integer spelling');
