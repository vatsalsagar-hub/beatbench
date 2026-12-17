import { span, parse } from './model.mjs';

const gain = .24;
const tail = .26;
const sampleRate = 44100;

export function drumSamples(voice, rate){
  const length=[.23,.13,.059,.17][voice], result=new Float32Array(Math.ceil(rate*length));
  let rng=0xc0ffee+voice, slow=0, fast=0, phase=0;
  for(let i=0;i<result.length;i++){
    const t=i/rate;
    rng=(Math.imul(1664525,rng)+1013904223)>>>0;
    const n=rng/2147483648-1;
    fast+=(n-fast)*.53; slow+=(n-slow)*.12;
    phase+=2*Math.PI*(44+108*Math.exp(-22*t))/rate;
    const env=Math.min(1,t/.003)*Math.exp(-6*t/length);
    if(voice===0) result[i]=Math.sin(phase)*env;
    if(voice===1) result[i]=(fast-slow+Math.sin(2*Math.PI*181*t)*.28)*env;
    if(voice===2) result[i]=(n-fast)*env*.48;
    if(voice===3) {
      const bursts=[0,.019,.038].reduce((sum,offset)=>t<offset?sum:sum+Math.exp(-51*(t-offset)),0);
      result[i]=(fast-slow)*bursts*Math.min(1,t/.003)*.60;
    }
  }
  return result;
}

export function sequence(pattern, repeats, emit){
  let time=0;
  for(let r=0;r<repeats;r++) for(let step=0;step<pattern.bars*16;step++){
    pattern.tracks.forEach((track,voice)=>{if(track[step]) emit(voice,time);});
    time+=span(step,pattern.bpm,pattern.swing);
  }
}

export function wav(pattern, repeats=1){
  // A validated snapshot and bounded repeats keep memory independent of UI changes.
  const p=parse(JSON.stringify(pattern));
  if(!Number.isInteger(repeats)||repeats<1||repeats>4) throw Error('Choose one to four repetitions.');
  const frames=Math.ceil((p.bars*4*60/p.bpm*repeats+tail)*sampleRate);
  const mix=new Float32Array(frames);
  const voices=p.tracks.map((_,i)=>drumSamples(i,sampleRate));
  sequence(p,repeats,(voice,t)=>{
    const start=Math.round(t*sampleRate);
    voices[voice].forEach((sample,i)=>{mix[start+i]+=sample*gain;});
  });
  const out=new DataView(new ArrayBuffer(44+frames*2));
  const str=(offset,value)=>[...value].forEach((c,i)=>out.setUint8(offset+i,c.charCodeAt(0)));
  const u32=(offset,n)=>out.setUint32(offset,n,true);
  const u16=(offset,n)=>out.setUint16(offset,n,true);
  str(0,'RIFF');u32(4,36+frames*2);str(8,'WAVE');str(12,'fmt ');
  u32(16,16);u16(20,1);u16(22,1);u32(24,sampleRate);u32(28,2*sampleRate);u16(32,2);u16(34,16);
  str(36,'data');u32(40,frames*2);
  mix.forEach((sample,i)=>out.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,sample))*32767),true));
  return out.buffer;
}

export { gain };
