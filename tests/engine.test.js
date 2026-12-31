const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../engine.js');
const previewEnd=g=>E.config(g).preview+g.phaseStart;
test('same seed generates identical sequence',()=>assert.deepEqual(E.sequence(789),E.sequence(789)));
test('different seed changes sequence',()=>assert.notDeepEqual(E.sequence(789),E.sequence(987)));
test('10k generated rounds remain in range, non-repeating pairs, durations valid',()=>{
  for(let s=1;s<=1000;s++){const rs=E.sequence(s,12);
    rs.forEach((r,i)=>{assert(r.left>=0&&r.left<=2);assert(r.right>=0&&r.right<=2);assert(r.preview>=650&&r.window>=720);
      if(i)assert(r.left!==rs[i-1].left||r.right!==rs[i-1].right);});
  }
});
test('preview ends exactly on deadline',()=>{const g=E.create(1,10);assert.equal(E.update(g,previewEnd(g)-1).phase,'preview');assert.equal(E.update(g,previewEnd(g)).phase,'go');});
test('perfect paired hit earns bonus and streak',()=>{let g=E.create(12,0);const r=E.config(g),t=previewEnd(g);g=E.press(g,'left',r.left,t+100);g=E.press(g,'right',r.right,t+150);assert.equal(g.paired,1);assert.equal(g.streak,1);assert.equal(g.hits,2);assert.equal(g.bestSync,50);assert(g.score>=350);});
test('wrong input never earns paired points',()=>{let g=E.create(1,0),r=E.config(g),t=previewEnd(g);g=E.press(g,'left',(r.left+1)%3,t+30);g=E.press(g,'right',r.right,t+40);assert.equal(g.hits,1);assert.equal(g.score,100);assert.equal(g.streak,0);});
test('early input locks player out for round',()=>{let g=E.create(3,0),r=E.config(g),t=previewEnd(g);g=E.press(g,'left',r.left,t-10);g=E.press(g,'left',r.left,t+100);g=E.press(g,'right',r.right,t+100);assert.equal(g.hits,1);assert.equal(g.paired,0);assert.equal(g.reports[0].inputs.left.valid,false);});
test('expired rounds score zero and cannot be retaken',()=>{let g=E.create(1,0);const t=previewEnd(g)+E.config(g).window;g=E.press(g,'left',0,t);assert.equal(g.phase,'rest');assert.equal(g.score,0);assert.equal(g.reports.length,1);});
test('invalid input rejected without mutation',()=>{let g=E.create(1,0);assert.equal(E.press(g,'other',1,0),g);assert.equal(E.press(g,'left',3,0),g);});
test('fast-forward finishes all rounds',()=>{let g=E.create(3,0);g=E.update(g,E.maxDuration(g.rounds)+10);assert.equal(g.phase,'done');assert.equal(g.reports.length,12);assert.equal(g.score,0);});
test('full expert run has 24 hits, 12 pairs, score tracked',()=>{let g=E.create(100,0);for(let i=0;i<12;i++){const r=E.config(g),t=previewEnd(g);g=E.press(g,'left',r.left,t+100);g=E.press(g,'right',r.right,t+120);g=E.update(g,g.phaseStart+r.rest);}assert.equal(g.phase,'done');assert.equal(g.hits,24);assert.equal(g.paired,12);assert.equal(g.maxStreak,12);assert.equal(g.bestSync,20);assert.equal(g.score,g.reports.reduce((s,r)=>s+r.gain,0));});
test('early input does not mutate original immutable state',()=>{const g=E.create(12,0);const h=E.press(g,'left',0,0);assert.equal(g.inputs.left,null);assert.equal(h.inputs.left.valid,false);});
test('perfect sync yields higher score than late sync',()=>{let g=E.create(23,0),r=E.config(g),t=previewEnd(g);const early=E.press(E.press(g,'left',r.left,t+100),'right',r.right,t+150);const late=E.press(E.press(g,'left',r.left,t+100),'right',r.right,t+500);assert(early.score>late.score);});
