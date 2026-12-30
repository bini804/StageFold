'use strict';
const Stage = (() => {
  const venues=['Main hall','Garden','Studio'];
  const slots=['16:00','17:00','18:00','19:00','20:00','21:00'];
  const example = [
    'Solar Tide,540,2,1,4,Blue,Electronic',
    'Mango Club,340,1,2,4,Red,Indie',
    'Aster,190,1,1,2,Gold,Jazz',
    'Moon Radio,620,2,4,6,Blue,Indie',
    'Lumen,300,2,3,6,Gold,Electronic',
    'Orbit Duo,160,1,3,5,Red,Jazz',
    'Coral Reef,410,1,1,3,Mint,Indie',
    'Soft Echo,220,1,5,6,Mint,Jazz',
    'Daybreak,110,1,1,2,Red,Acoustic'
  ].join('\n');

  function parse(text) {
    const seen=new Set();
    if(!text.trim())throw Error('Enter an act or restore the sample.');
    const lines=text.trim().split(/\r?\n/);
    if(lines.length>16)throw Error('Use at most 16 acts per day.');
    return lines.map((line,id)=>{
      const cells=line.split(',').map(x=>x.trim());
      const [name,size,len,start,end,crew,genre]=cells;
      const valid=x=>/^[a-z0-9][a-z0-9 ._-]{0,24}$/i.test(x||'');
      if(cells.length!==7 || ![name,crew,genre].every(valid) ||
        ![size,len,start,end].every(x=>/^[1-9]\d{0,3}$/.test(x)) ||
        +end>6 || +start+(+len)-1>+end)
        throw Error('Row '+(id+1)+': check the seven fields and inclusive window 1–6.');
      if(seen.has(name.toLowerCase()))throw Error('Duplicate act: '+name);
      seen.add(name.toLowerCase());
      return {name,size:+size,len:+len,start:start-1,end:+end,crew:crew.toLowerCase(),genre:genre.toLowerCase(),id};
    });
  }
  function overlaps(a,b) {
    return a.at < b.at+b.len && b.at < a.at+a.len;
  }
  function clashes(a,b) {
    return overlaps(a,b) && (a.stage===b.stage || a.crew===b.crew);
  }
  function solve({text,capacity,pins={},penalty=80,limit=80000}) {
    const acts=parse(text);
    if(!Array.isArray(capacity)||capacity.length!==3||!capacity.every(n=>Number.isInteger(n)&&n>0&&n<=9999))
      throw Error('Each venue needs a capacity of 1–9999.');
    if(!Number.isInteger(penalty)||penalty<0||penalty>500)throw Error('Set a clash cost from 0 to 500.');
    if(!Number.isInteger(limit)||limit<1||limit>500000)throw Error('Invalid search budget.');
    const groups=acts.map(act=>{
      const options=[];
      const pin=pins[act.id];
      for(let at=act.start;at+act.len<=act.end;at++){
        capacity.forEach((seats,stage)=>{
          if(!pin || (pin.at===at&&pin.stage===stage))
            options.push({...act,at,stage,seated:Math.min(seats,act.size)});
        });
      }
      if(!options.length)throw Error('Unlock '+act.name+' or widen its time window.');
      return options.sort((a,b)=>b.seated-a.seated || capacity[a.stage]-capacity[b.stage]);
    });
    // Scarce windows first. The optimistic suffix ignores contention and penalties.
    groups.sort((a,b)=>a.length-b.length || b[0].size-a[0].size);
    const suffix=[...groups.map(g=>g[0].seated),0];
    for(let i=groups.length-1;i>=0;i--)suffix[i]+=suffix[i+1];
    let best=null, nodes=0, stopped=false;
    function placements(group,plan) {
      const out=[];
      for(const slot of group) {
        if(plan.some(a=>clashes(a,slot)))continue;
        const conflicts=plan.filter(a=>a.genre===slot.genre&&overlaps(a,slot)).length;
        out.push({...slot,conflicts,gain:slot.seated-conflicts*penalty});
      }
      return out.sort((a,b)=>b.gain-a.gain);
    }
    const greedy=[];
    for(const group of groups){
      const next=placements(group,greedy)[0];
      if(!next)break;
      greedy.push(next);
    }
    const baseline=greedy.length===acts.length?greedy.reduce((s,a)=>s+a.gain,0):null;
    if(baseline!==null)best={score:baseline,plan:greedy};
    const stack=[];
    function visit(i,score) {
      if(nodes>=limit){stopped=true;return;}
      nodes++;
      if(best && score+suffix[i]<=best.score)return;
      if(i===groups.length){best={score,plan:stack.slice()};return;}
      for(const p of placements(groups[i],stack)){
        stack.push(p);
        visit(i+1,score+p.gain);
        stack.pop();
        if(stopped || (best&&best.score>=score+suffix[i]))return;
      }
    }
    visit(0,0);
    if(!best)throw Error(stopped?'Search budget reached. Reduce the lineup or relax a lock.':
      'No feasible lineup. Check locked stages, shared crews and time windows.');
    const plan=best.plan.slice().sort((a,b)=>a.at-b.at||a.stage-b.stage);
    const issues=[];
    for(const [i,a] of plan.entries()){
      if(a.seated<a.size)issues.push(a.name+' needs '+(a.size-a.seated)+' more seats.');
      for(const b of plan.slice(i+1))
        if(a.genre===b.genre&&overlaps(a,b))issues.push(a.name+' and '+b.name+' split the '+a.genre+' audience.');
    }
    return {score:best.score,plan,nodes,optimal:!stopped,baseline,issues,
      seats:plan.reduce((s,a)=>s+a.seated,0),demand:acts.reduce((s,a)=>s+a.size,0)};
  }
  function csv(plan) {
    return ['Act,Stage,Start,End,Crew,Genre,Seats,Demand',...plan.map(a=>
      [a.name,venues[a.stage],slots[a.at],slots[a.at+a.len]||'22:00',a.crew,a.genre,a.seated,a.size].join(','))].join('\n');
  }
  return {example,parse,solve,clashes,venues,slots,csv};
})();
if(typeof module!=='undefined')module.exports=Stage;
