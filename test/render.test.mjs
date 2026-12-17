import test from 'node:test';
import assert from 'node:assert/strict';
import { make, demo } from '../src/model.mjs';
import { sequence, wav } from '../src/render.mjs';

test('swing moves offbeats without shifting the next bar',()=>{
  const p=make();p.bpm=120;p.swing=50;p.tracks[0][1]=true;
  const times=[];sequence(p,2,(_,time)=>times.push(time));
  assert.equal(times.length,2);
  assert.ok(Math.abs(times[0]-.1875)<1e-9);
  assert.ok(Math.abs(times[1]-2.1875)<1e-9);
});
test('exports stable PCM with valid RIFF lengths',()=>{
  const a=Buffer.from(wav(demo(),2)), b=Buffer.from(wav(demo(),2));
  assert.deepEqual(a,b);
  assert.equal(a.toString('ascii',0,4),'RIFF');
  assert.equal(a.toString('ascii',8,12),'WAVE');
  assert.equal(a.readUInt32LE(4),a.length-8);
  assert.equal(a.readUInt32LE(24),44100);
  assert.equal(a.readUInt16LE(34),16);
  assert.equal(a.readUInt32LE(40),a.length-44);
  assert.ok(a.subarray(44).some(n=>n!==0));
});
test('blank pattern is silent and invalid repeats are rejected',()=>{
  assert.equal(Buffer.from(wav(make())).subarray(44).some(n=>n!==0),false);
  assert.throws(()=>wav(make(),5),/one to four/);
});
test('render is sample-aligned and silent before a swung hit',()=>{
  const p=make();p.bpm=120;p.swing=50;p.tracks[0][1]=true;
  const bytes=Buffer.from(wav(p));
  const offset=44+2*Math.round(.1875*44100);
  assert.ok(bytes.subarray(44,offset).every(x=>x===0));
  assert.ok(bytes.subarray(offset,offset+100).some(x=>x!==0));
});
