const test=require('node:test');
const assert=require('node:assert/strict');
const S=require('./engine.js');
const demo={text:S.example,capacity:[520,280,190]};
test('validate data and avoid CSV formulas',()=>{
  for(const text of ['', '=test,1,1,1,1,X,Y', 'Act,30,2,1,1,B,C',S.example+'\n'+S.example.split('\n')[0]])
    assert.throws(()=>S.parse(text));
  assert.throws(()=>S.solve({...demo,capacity:[0,2,3]}));
});
test('same crew or stage prevents overlap, adjacent slots allowed',()=>{
  const a={at:0,len:2,crew:'a',stage:0};
  assert.ok(S.clashes(a,{...a,stage:1,at:1}));
  assert.equal(S.clashes(a,{...a,at:2}),false);
});
test('solve, validate invariants, pin, export',()=>{
  const r=S.solve(demo);
  assert.equal(r.optimal,true);
  assert.equal(r.score,2750);
  assert.equal(r.score-r.baseline,230);
  for(const a of r.plan){
    assert.ok(a.at>=a.start && a.at+a.len<=a.end);
    for(const b of r.plan) if(a!==b)assert.ok(!S.clashes(a,b));
  }
  const p=S.solve({...demo,pins:{0:{stage:1,at:0}}});
  assert.equal(p.plan.find(a=>a.id===0).stage,1);
  assert.equal(S.csv(p.plan).split('\n').length,10);
});
test('infeasible crew and exhausted budget',()=>{
  assert.throws(()=>S.solve({...demo,text:'A,50,1,1,1,X,Y\nB,50,1,1,1,X,Z'}),/No feasible/);
  assert.equal(S.solve({...demo,limit:1}).optimal,false);
});
test('audience penalty applied once per overlapping pair',()=>{
  const r=S.solve({...demo,text:'A,50,1,1,1,X,Y\nB,50,1,1,1,Z,Y',penalty:20});
  assert.equal(r.score,80);
});
