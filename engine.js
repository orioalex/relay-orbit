/* Original game engine. All times are relative monotonic milliseconds. */
(function(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports=api;
  else root.RelayOrbit=api;
})(typeof globalThis!=="undefined"?globalThis:this, function(){
  "use strict";
  const ROUND_COUNT=12;
  function random(seed) {
    let s=(seed>>>0)||1;
    return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296;};
  }
  function sequence(seed, n=ROUND_COUNT) {
    const rng=random(seed);
    const rounds=[];
    for(let i=0;i<n;i++){
      let left=Math.floor(rng()*3),right=Math.floor(rng()*3);
      if(i && rounds[i-1].left===left && rounds[i-1].right===right) right=(right+1+Math.floor(rng()*2))%3;
      rounds.push({left,right,preview:Math.max(650,1100-i*38),window:Math.max(720,1400-i*60),rest:350});
    }
    return rounds;
  }
  function create(seed=1, now=0, mode="duo", n=ROUND_COUNT) {
    return {seed:seed>>>0,mode,rounds:sequence(seed,n),roundIndex:0,phase:"preview",phaseStart:now,score:0,streak:0,maxStreak:0,hits:0,paired:0,bestSync:null,reports:[],inputs:{left:null,right:null}};
  }
  function config(g){return g.rounds[g.roundIndex]||null;}
  function finish(g, now) {
    const current=config(g);
    const a=g.inputs.left,b=g.inputs.right;
    const okL=!!(a&&a.valid&&a.lane===current.left);
    const okR=!!(b&&b.valid&&b.lane===current.right);
    const both=okL&&okR;
    const delta=both?Math.abs(a.time-b.time):null;
    const sync=both?(delta<=120?150:delta<=300?80:25):0;
    const nextStreak=both?g.streak+1:0;
    const pace=both?Math.max(0,Math.floor((current.window-Math.max(a.time,b.time))/20)):0;
    const bonus=both?Math.min(nextStreak-1,5)*20:0;
    const gain=(okL?100:0)+(okR?100:0)+sync+pace+bonus;
    const report={okL,okR,delta,gain,streak:nextStreak,left:current.left,right:current.right,inputs:g.inputs};
    return {...g,score:g.score+gain,hits:g.hits+(okL?1:0)+(okR?1:0),
      paired:g.paired+(both?1:0),streak:nextStreak,maxStreak:Math.max(nextStreak,g.maxStreak),bestSync:delta===null?g.bestSync:g.bestSync===null?delta:Math.min(delta,g.bestSync),
      phase:"rest",phaseStart:now,reports:[...g.reports,report]};
  }
  function update(g,now){
    if(!Number.isFinite(now))throw new Error("Invalid timestamp");
    // Catch up skipped animation frames without giving extra time.
    let next=g;
    for(let i=0;i<g.rounds.length*3+2;i++){
      const r=config(next);
      if(next.phase==="done")return next;
      const duration=next.phase==="preview"?r.preview:next.phase==="go"?r.window:r.rest;
      const transition=next.phaseStart+duration;
      if(now<transition)return next;
      if(next.phase==="preview"){next={...next,phase:"go",phaseStart:transition};}
      else if(next.phase==="go"){next=finish(next,transition);}
      else if(next.roundIndex+1>=next.rounds.length){next={...next,phase:"done",phaseStart:transition};}
      else {next={...next,roundIndex:next.roundIndex+1,phase:"preview",phaseStart:transition,inputs:{left:null,right:null}};}
    }
    return next;
  }
  function press(g,side,lane,now){
    if(!["left","right"].includes(side)||!Number.isInteger(lane)||lane<0||lane>2)return g;
    const next=update(g,now);
    // During preview, wrong (early) input locks the player out for that round.
    if(!["preview","go"].includes(next.phase)||next.inputs[side])return next;
    const valid=next.phase==="go";
    let changed={...next,inputs:{...next.inputs,[side]:{lane,time:Math.max(0,now-next.phaseStart),valid}}};
    if(valid&&changed.inputs.left&&changed.inputs.right)changed=finish(changed,now);
    return changed;
  }
  function maxDuration(rounds){return rounds.reduce((s,r)=>s+r.preview+r.window+r.rest,0);}
  return {ROUND_COUNT,sequence,create,config,update,press,maxDuration};
});
