(() => {
  "use strict";
  const E=window.RelayOrbit;
  const $=id=>document.getElementById(id);
  const pads=[...document.querySelectorAll(".pad")];
  const keyMap={a:["left",0],s:["left",1],d:["left",2],j:["right",0],k:["right",1],l:["right",2]};
  let game=null, mode="duo", raf=0, lastStatus="", seed=0;
  const time=()=>performance.now();
  function show(view){for(const id of ["landing","arena","results"])$(id).hidden=id!==view;}
  function pickMode(next){
    mode=next;
    for(const m of ["duo","solo"]){$(m).classList.toggle("selected",mode===m);$(m).setAttribute("aria-pressed",String(mode===m));}
  }
  function newSession(){
    seed=((Date.now()^Math.floor(Math.random()*0xffffffff))>>>0)||1;
    game=E.create(seed,time(),mode);lastStatus="";
    const progress=$("progress");progress.replaceChildren(...Array.from({length:game.rounds.length},()=>{const node=document.createElement("div");node.className="progress-pip";return node;}));
    show("arena");cancelAnimationFrame(raf);render(time());raf=requestAnimationFrame(loop);
  }
  const fmt=n=>n.toLocaleString("en-US");
  function render(now){
    if(!game)return;
    const phase=game.phase,r=E.config(game),rep=game.reports[game.roundIndex];
    $("score").textContent=fmt(game.score);$("round").textContent=game.roundIndex+1;$("streak").textContent=game.streak;
    const statuses={preview:"MEMORIZE",go:"GO!",rest:"LINK REPORT",done:"FINISHED"};
    if(lastStatus!==statuses[phase]){$("phase").textContent=statuses[phase];lastStatus=statuses[phase];}
    $("phase").classList.toggle("go",phase==="go");$("orb").classList.toggle("go",phase==="go");
    const d=phase==="preview"?r.preview:phase==="go"?r.window:r.rest;
    $("timefill").style.transform="scaleX("+Math.max(0,Math.min(1,1-(now-game.phaseStart)/d))+")";
    for(const pad of pads){
      const side=pad.dataset.side,lane=Number(pad.dataset.lane),input=game.inputs[side],correct=rep&&(side==="left"?rep.okL:rep.okR);
      pad.classList.toggle("target",phase==="preview"&&lane===r[side]);
      pad.classList.toggle("chosen",!!(input&&input.lane===lane));
      pad.classList.toggle("correct",phase==="rest"&&lane===r[side]);
      pad.classList.toggle("wrong",!!(phase==="rest"&&input&&input.lane===lane&&!correct));
    }
    for(const side of ["left","right"]){
      const inp=game.inputs[side],correct=rep&&(side==="left"?rep.okL:rep.okR);
      $(side+"-result").textContent=phase==="rest"?(correct?"✓ Correct signal":inp&&!inp.valid?"False start":"✕ Signal missed"):inp?(inp.valid?"Input locked":"False start"):phase==="preview"?"Watch the highlighted pad":"Choose your signal";
    }
    $("stage-message").textContent=phase==="preview"?"Remember the highlighted pad. Do not press yet.":phase==="go"?"Hit your memorized pad now. Synchronize with your partner!":rep?("+"+rep.gain+" points"+ (rep.delta===null?" • Broken chain":rep.delta<=120?" • Perfect link ("+Math.round(rep.delta)+" ms)":" • Link ("+Math.round(rep.delta)+" ms)")):"";
    Array.from($("progress").children).forEach((el,i)=>{el.className="progress-pip "+(game.reports[i]?(game.reports[i].okL&&game.reports[i].okR?"hit":"miss"):i===game.roundIndex?"current":"");});
  }
  function loop(now){
    if(!game)return;
    game=E.update(game,now);
    if(game.phase==="done"){complete();return;}
    render(now);raf=requestAnimationFrame(loop);
  }
  function input(side,lane){
    if(!game || $("arena").hidden)return;
    const now=time();game=E.press(game,side,lane,now);render(now);
  }
  async function showBoothBoard(g){
    $("booth-board").hidden=true;
    if(location.protocol!=="http:"||!["127.0.0.1","localhost"].includes(location.hostname))return;
    try{
      const response=await fetch("/api/leaderboard",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode:g.mode,score:g.score,hits:g.hits,paired:g.paired})});
      if(!response.ok)return;
      const scores=await response.json();
      $("booth-scores").replaceChildren(...scores.slice(0,5).map(item=>{const row=document.createElement("li");row.textContent=fmt(item.score)+" points — "+item.mode.toUpperCase();return row;}));
      $("booth-board").hidden=false;
    }catch{/* Local file or basic static server still works. */}
  }
  function complete(){
    const g=game;game=null;
    $("rank").textContent=g.paired>=10?"Orbit linked.":g.paired>=6?"Synchronization found.":"Ready for another orbit?";
    $("final-score").textContent=fmt(g.score);
    $("accuracy").textContent=Math.round(g.hits/(g.rounds.length*2)*100)+"%";
    $("sync").textContent=g.bestSync===null?"—":Math.round(g.bestSync)+" ms";
    $("paired").textContent=g.paired+"/"+g.rounds.length;
    let record="";try{const key="relayOrbit.best."+mode;const best=Number(localStorage.getItem(key)||0);const high=Math.max(best,g.score);localStorage.setItem(key,String(high));record=g.score>best?"New local best!":"Local best: "+fmt(high);}catch{record="Local record unavailable."}
    $("record").textContent=record;showBoothBoard(g);show("results");$("again").focus();
  }
  for(const pad of pads)pad.addEventListener("pointerdown",e=>{e.preventDefault();input(pad.dataset.side,Number(pad.dataset.lane));});
  for(const pad of pads)pad.addEventListener("click",e=>{if(e.detail===0)input(pad.dataset.side,Number(pad.dataset.lane));});
  window.addEventListener("keydown",e=>{if(game&&keyMap[e.key.toLowerCase()]&&!e.repeat){e.preventDefault();input(...keyMap[e.key.toLowerCase()]);}});
  $("duo").addEventListener("click",()=>pickMode("duo"));$("solo").addEventListener("click",()=>pickMode("solo"));
  $("start").addEventListener("click",newSession);$("again").addEventListener("click",newSession);
  $("abort").addEventListener("click",()=>{game=null;cancelAnimationFrame(raf);show("landing");$("start").focus();});
  $("home").addEventListener("click",()=>{show("landing");$("start").focus();});
})();
