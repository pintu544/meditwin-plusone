import test from 'node:test';
import assert from 'node:assert/strict';
import { CANDIDATES, generateSynthetic, aucScore, auprcScore, brierScore, assertExactlyOne, crossValidate, runAblation, buildVariableCard, prCurve } from '../src/model.js';

test('synthetic generation is deterministic and has the required shape',()=>{
  const a=generateSynthetic({seed:12345,n:240}),b=generateSynthetic({seed:12345,n:240});
  assert.deepEqual(a,b);
  assert.equal(a.rows[0].baseline.length,24);
  assert.equal(a.rows[0].label===0||a.rows[0].label===1,true);
  assert.ok(a.prevalence>=0.08&&a.prevalence<=0.2,`prevalence ${a.prevalence}`);
});

test('binary ranking and probability metrics match small known cases',()=>{
  assert.equal(aucScore([0,1,0,1],[.1,.8,.4,.9]),1);
  assert.ok(Math.abs(auprcScore([1,0,1],[.9,.8,.1])-5/6)<1e-12);
  assert.ok(Math.abs(brierScore([0,1],[.2,.8])-0.04)<1e-12);
});

test('exactly-one guard rejects zero, multiple, and unknown candidates',()=>{
  assert.throws(()=>assertExactlyOne([]),/exactly one/);
  assert.throws(()=>assertExactlyOne(['vpd','lightning_density']),/exactly one/);
  assert.throws(()=>assertExactlyOne(['unknown']),/exactly one/);
  assert.equal(assertExactlyOne(['vpd']),true);
});

test('VPD adds synthetic signal over the baseline',()=>{
  const generated=generateSynthetic({seed:12345,n:1800});
  const base=crossValidate(generated.rows,null),plus=crossValidate(generated.rows,'vpd');
  assert.ok(plus.auprc>base.auprc,`plus ${plus.auprc} must exceed baseline ${base.auprc}`);
});

test('ablation evaluates every candidate alone and sorts by AUPRC',()=>{
  const ablation=runAblation(generateSynthetic({seed:12345,n:300}).rows);
  assert.equal(ablation.length,6);
  assert.deepEqual(ablation.map(row=>row.id).sort(),CANDIDATES.map(c=>c.id).sort());
  for(let i=1;i<ablation.length;i++)assert.ok(ablation[i-1].auprc>=ablation[i].auprc);
});

test('variable card identifies the synthetic candidate and disclaimer',()=>{
  const card=buildVariableCard(CANDIDATES[0],{source:'template'},[{checked:true}]);
  assert.equal(card.synthetic,true);
  assert.match(card.disclaimer,/SYNTHETIC/);
  assert.equal(card.candidate.id,'vpd');
});

test('precision recall curve has monotonic recall',()=>{
  const points=prCurve([0,1,0,1],[.2,.8,.3,.7]);
  assert.equal(points.length,5);
  for(let i=1;i<points.length;i++)assert.ok(points[i].recall>=points[i-1].recall);
});
