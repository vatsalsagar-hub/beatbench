import {test} from 'node:test';
import assert from 'node:assert/strict';
import {make,demo,parse,span,schedule} from '../src/model.mjs';
test('starter beat round trips exactly',()=>assert.deepEqual(parse(JSON.stringify(demo())),demo()));
test('rejects malformed or oversized imports',()=>{
  for(const p of [null,{...make(),bpm:0},{...make(),swing:66},{...make(),bars:2},{...make(),tracks:[[0]]}]) assert.throws(()=>parse(JSON.stringify(p)));
  assert.throws(()=>parse(' '.repeat(12001)));
});
test('swing changes spacing but preserves the bar length',()=>{
  assert.equal(span(0,120,60),.2);assert.equal(span(1,120,60),.05);
  let result=Array.from({length:16},(_,i)=>span(i,120,60)).reduce((a,b)=>a+b,0);
  assert.ok(Math.abs(result-2)<1e-12);
});
test('lookahead wraps at the end of a two-bar pattern',()=>{
  const c={step:31,time:3}, hits=[];
  schedule(c,3,{...make(2),bpm:120},(s,t)=>hits.push([s,t]),.3);
  assert.deepEqual(hits,[[31,3],[0,3.125],[1,3.25]]);
  assert.equal(c.step,2);
});
test('a delayed timer does not queue a backlog',()=>{
  const c={step:8,time:0},hits=[];
  schedule(c,2,make(),(s,t)=>hits.push([s,t]));
  assert.deepEqual(hits,[[8,2.025]]);
});
test('short gaps skip missed events without duplicate playback',()=>{
  const c={step:0,time:1};
  const hits=[];
  schedule(c,1.01,{...make(),bpm:150},(s,t)=>hits.push([s,t]));
  schedule(c,1.02,{...make(),bpm:150},(s,t)=>hits.push([s,t]));
  assert.deepEqual(hits,[[1,1.1]]);
});
