import { voices, make, demo, parse, schedule } from './model.mjs';
import { drumSamples, gain, wav } from './render.mjs';
const $=id=>document.getElementById(id);
const key='beatbench.v1';
let pattern=demo();
try {const saved=localStorage.getItem(key); if(saved) pattern=parse(saved);} catch {}
let audio, master, drums, timer, playing=false, startToken=0, renderFrame, visuals=[];
let buttons=[];
function store(){try{localStorage.setItem(key,JSON.stringify(pattern));}catch{$('status').textContent='Browser storage unavailable. Export JSON to keep edits.';}}
function draw(){
  $('bpm').value=pattern.bpm; $('bpmValue').value=pattern.bpm+' BPM';
  $('swing').value=pattern.swing; $('swingValue').value=pattern.swing+'%';
  $('bars').value=pattern.bars;
  const grid=$('grid');grid.replaceChildren();buttons=voices.map(()=>[]);
  for(let bar=0;bar<pattern.bars;bar++){
    const el=document.createElement('section');el.className='bar';
    const label=document.createElement('h3');label.textContent='BAR '+(bar+1);el.append(label);
    const row=document.createElement('div');row.className='steps';el.append(row);grid.append(el);
    voices.forEach((name,r)=>{
      const caption=document.createElement('span');caption.className='voice';caption.textContent=name;row.append(caption);
      for(let i=0;i<16;i++){
        const step=bar*16+i,b=document.createElement('button');
        b.className='pad'+(Math.floor(i/4)%2===0?' group':'');b.type='button';
        b.setAttribute('aria-label',name+', bar '+(bar+1)+', step '+(i+1));
        buttons[r][step]=b;
        const paint=()=>{const on=pattern.tracks[r][step];b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);};
        paint();
        b.onclick=()=>{pattern.tracks[r][step]=!pattern.tracks[r][step];paint();store();};
        b.onkeydown=e=>{let dest;
          if(e.key==='ArrowLeft')dest=buttons[r][step-1];
          if(e.key==='ArrowRight')dest=buttons[r][step+1];
          if(e.key==='ArrowUp')dest=buttons[r-1]?.[step];
          if(e.key==='ArrowDown')dest=buttons[r+1]?.[step];
          if(dest){e.preventDefault();dest.focus();}
        };
        row.append(b);
      }
    });
  }
}
function voice(row,time){
  const source=audio.createBufferSource();
  source.buffer=drums[row];
  source.connect(master);
  source.onended=()=>source.disconnect();
  source.start(time);
}
function stop(){
  ++startToken;
  playing=false;clearInterval(timer);cancelAnimationFrame(renderFrame);
  if(master){master.disconnect();master=null;}
  visuals=[];buttons.flat().forEach(b=>b.classList.remove('position'));
  $('play').textContent='▶ Play';$('play').setAttribute('aria-pressed','false');
}
async function play(){
  if(playing){stop();return;}
  const attempt=++startToken;
  try{
    if(!audio){
      audio=new AudioContext();
      drums=voices.map((_,i)=>{
        const samples=drumSamples(i,audio.sampleRate);
        const buffer=audio.createBuffer(1,samples.length,audio.sampleRate);
        buffer.copyToChannel(samples,0);
        return buffer;
      });
    }
    await audio.resume();
    if(attempt!==startToken)return;
    master=audio.createGain();master.gain.value=gain;master.connect(audio.destination);
    playing=true;$('play').textContent='■ Stop';$('play').setAttribute('aria-pressed','true');
    const cursor={step:0,time:audio.currentTime+.035};
    const pump=()=>schedule(cursor,audio.currentTime,pattern,(s,t)=>{
      pattern.tracks.forEach((steps,r)=>{if(steps[s])voice(r,t);});visuals.push({s,t});
    });
    let last=-1;
    const frame=()=>{
      let next;
      while(visuals.length&&visuals[0].t<=audio.currentTime)next=visuals.shift();
      if(next){buttons.forEach(row=>{row[last]?.classList.remove('position');row[next.s]?.classList.add('position');});last=next.s;}
      renderFrame=requestAnimationFrame(frame);
    };
    pump();timer=setInterval(pump,25);frame();
  }catch(e){stop();$('status').textContent='Audio could not start: '+e.message;}
}
$('play').onclick=play;
for(const id of ['bpm','swing'])$(''+id).oninput=e=>{pattern[id]=Number(e.target.value);$(id+'Value').value=pattern[id]+(id==='bpm'?' BPM':'%');store();};
function replace(p,message){stop();pattern=p;draw();$('status').textContent=message;store();}
$('bars').onchange=e=>{
  const p=make(Number(e.target.value));p.bpm=pattern.bpm;p.swing=pattern.swing;
  p.tracks.forEach((row,r)=>pattern.tracks[r].slice(0,row.length).forEach((x,i)=>row[i]=x));
  if(p.bars<pattern.bars && pattern.tracks.some(r=>r.slice(16).includes(true))&&!confirm('Remove bar 2 and its steps?')){e.target.value=pattern.bars;return;}
  replace(p,p.bars+' bar'+(p.bars===2?'s':'')+'.');
};
$('demo').onclick=()=>replace(demo(),'Starter beat loaded.');
$('clear').onclick=()=>replace({...pattern,tracks:make(pattern.bars).tracks},'All steps cleared.');
$('save').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(pattern,null,2)+'\n'],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='beatbench-pattern.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{if(f.size>12000)throw Error('Pattern file is too large.');replace(parse(await f.text()),'Pattern imported.');}
  catch(err){$('status').textContent='Import failed: '+err.message;}
};
draw();

$('wav').onclick=()=>{
  try{
    const audio=wav(pattern,Number($('repeats').value));
    const url=URL.createObjectURL(new Blob([audio],{type:'audio/wav'}));
    const link=document.createElement('a');link.href=url;link.download='beatbench.wav';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    $('status').textContent='WAV exported.';
  }catch(err){$('status').textContent='WAV export failed: '+err.message;}
};
