'use strict';
const $=id=>document.getElementById(id);
let worker, result, pins={}, previous=null;
$('caps').innerHTML=Stage.venues.map((name,i)=>'<label>'+name+'<input type="number" id="v'+i+'"></label>').join('');
const inputs=()=>({text:$('acts').value,capacity:Stage.venues.map((_,i)=>+$('v'+i).value),penalty:+$('penalty').value,pins});
function clear(message){
  if(worker)worker.terminate();
  result=null;
  $('save').disabled=true;
  $('info').textContent=message;
  $('info').className='';
  for(const id of ['grid','stats','issues'])$(id).textContent='';
  $('cost').textContent=$('penalty').value;
  $('unlock').disabled=!Object.keys(pins).length;
}
function render(){
  const {plan,issues,baseline,score,nodes,optimal,seats,demand}=result;
  $('info').textContent=(optimal?'Optimal for these constraints':'Search limit • best found')+'  /  '+nodes.toLocaleString()+' states  /  '+Object.keys(pins).length+' locked';
  const diff=baseline===null?'—':(score>=baseline?'+':'')+(score-baseline);
  $('stats').innerHTML=Object.entries({'Acts':plan.length,'Seats filled':seats+' / '+demand,'Score':score,'vs greedy':diff}).map(([k,v])=>'<div><b>'+v+'</b>'+k+'</div>').join('');
  const grid=$('grid');
  grid.textContent='';
  function place(tag,row,col,text,len=1){
    const n=document.createElement(tag);
    n.style.gridArea=row+' / '+col+' / span '+len+' / span 1';
    n.textContent=text;
    grid.append(n);
    return n;
  }
  Stage.venues.forEach((s,i)=>place('strong',1,i+2,s));
  Stage.slots.forEach((s,i)=>{
    place('div',i+2,1,s);
    Stage.venues.forEach((v,j)=>place('div',i+2,j+2,''));
  });
  for(const a of plan){
    const locked=!!pins[a.id];
    const b=place('button',a.at+2,a.stage+2,(locked?'◆ ':'')+a.name,a.len);
    b.className='s'+a.stage;
    b.setAttribute('aria-pressed',locked);
    b.setAttribute('aria-label',a.name+' '+Stage.venues[a.stage]+' '+Stage.slots[a.at]+' toggle lock');
    const detail=document.createElement('span');
    detail.textContent=a.len+'h · '+a.seated+' seats';
    b.append(detail);
    b.onclick=()=>{
      pins={...pins};
      if(locked)delete pins[a.id];else pins[a.id]={at:a.at,stage:a.stage};
      run();
    };
  }
  $('issues').textContent=issues.join(' ')||'All demand fits. No genre clashes.';
  $('save').disabled=false;
}
function run(){
  clear('Searching feasible placements…');
  const params=inputs();
  function fail(message){clear(message);$('info').className='error';}
  try{
    worker=new Worker('worker.js');
    worker.onerror=()=>fail('Start the local HTTP server in the README to run the worker.');
    worker.onmessage=({data})=>{
      if(data.error)return fail(data.error);
      previous=params;
      $('undo').disabled=false;
      result=data;
      render();
    };
    worker.postMessage(params);
  }catch(e){fail('Use the local server in the README.');}
}
function restore({text,capacity,penalty,pins:locks}){
  $('acts').value=text;
  capacity.forEach((v,i)=>$('v'+i).value=v);
  $('penalty').value=penalty;
  pins=locks;
  run();
}
$('reset').onclick=()=>restore({text:Stage.example,capacity:[520,280,190],penalty:80,pins:{}});
$('undo').onclick=()=>restore(previous);
$('unlock').onclick=()=>{pins={};run();};
$('solve').onclick=run;
document.querySelectorAll('input,textarea').forEach(n=>n.oninput=()=>{
  if(n.id==='acts')pins={};
  clear(n.id==='acts'?'Lineup changed. Locks cleared. Optimize to update.':'Settings edited. Optimize to update.');
});
$('save').onclick=()=>{
  if(!result)return;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([Stage.csv(result.plan)],{type:'text/csv'}));
  a.download='running-order.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('reset').click();
