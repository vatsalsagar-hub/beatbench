export const voices = ['Kick','Snare','Hat','Clap'];
export const make = (bars = 1) => ({v:1,bpm:104,swing:0,bars,tracks:voices.map(()=>Array(bars*16).fill(false))});
export function demo(){
  const p=make();
  [[0,6,8,11],[4,12],[0,2,4,6,8,10,12,14],[12]].forEach((steps,row)=>steps.forEach(i=>p.tracks[row][i]=true));
  return p;
}
export function parse(text){
  if(typeof text!=='string'||text.length>12000) throw Error('Pattern file is too large.');
  const p=JSON.parse(text);
  if(p?.v!==1 || ![1,2].includes(p.bars) || !Number.isInteger(p.bpm) || p.bpm<50 || p.bpm>190 ||
     !Number.isInteger(p.swing) || p.swing<0 || p.swing>65 || !Array.isArray(p.tracks) || p.tracks.length!==4 ||
     !p.tracks.every(r=>Array.isArray(r)&&r.length===16*p.bars&&r.every(x=>typeof x==='boolean'))) throw Error('Not a valid BeatBench v1 pattern.');
  return {v:1,bars:p.bars,bpm:p.bpm,swing:p.swing,tracks:p.tracks};
}
export function span(step,bpm,swing){
  return 15/bpm*(1+(step%2===0?1:-1)*swing/100);
}
// The timer only queues notes; currentTime holds transport phase.
export function schedule(cursor,now,pattern,emit,horizon=.1){
  if(cursor.time < now-.02){
    // Treat a suspended tab as a transport discontinuity rather than firing overdue notes.
    cursor.time=now+.025;
  }
  while(cursor.time<now+horizon){
    const step=cursor.step%(16*pattern.bars);
    if(cursor.time>=now) emit(step,cursor.time);
    cursor.time+=span(step,pattern.bpm,pattern.swing);
    cursor.step=step+1;
  }
}
