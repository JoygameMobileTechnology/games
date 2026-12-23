// Fixed 1/60 s steps. Rounding up from a quarter step absorbs timestamp jitter, so a 60 Hz
// display gets exactly one step per frame instead of alternating between none and two.
// Frames without a step, and frames of a screen at rest, keep the last picture.
const clock=(()=>{
 const step=1/60;
 let last=0,debt=0,paused=false,settled=false;
 function tick(ts){
   requestAnimationFrame(tick);
   if(window.sonarQA)sonarQA.frames++;
   if(paused)return;
   debt+=last?Math.min((ts-last)/1000,.05):0;last=ts;
   const steps=Math.max(0,Math.floor(debt/step+.75));
   debt-=steps*step;
   for(let i=0;i<steps;i++)game.step(step);
   if(!steps||settled&&resting())return;
   settled=resting();paint()
 }
 return {
   start(){requestAnimationFrame(tick)},
   setPaused(v){paused=v;last=0;settled=false},
   wake(){settled=false}
 }
})();
function input(){
 let pointer;
 const position=e=>{
   const r=stage.getBoundingClientRect();
   return [(e.clientX-r.left)*1080/r.width,(e.clientY-r.top)*2400/r.height]
 };
 stage.onpointerdown=e=>{
   if(pointer!=null||e.button!==0)return;
   clock.wake();
   pointer=e.pointerId;stage.setPointerCapture(pointer);game.down(...position(e))
 };
 stage.onpointermove=e=>{
   if(pointer===e.pointerId)game.move(...position(e));
   else if(pointer==null)stage.style.cursor=game.target(...position(e))?'pointer':'default'
 };
 stage.onpointercancel=stage.onlostpointercapture=stage.onpointerup=e=>{
   if(pointer!==e.pointerId)return;
   clock.wake();pointer=null;game.up(...position(e),e.type!=='pointerup')
 };
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){game.up(0,0,true);pointer=null}
   clock.setPaused(document.hidden)
 });
 stage.addEventListener('contextrestored',()=>{baked.clear();clock.wake()})
}
function installChecks(){
 const g=game, advance=s=>{for(let i=0;i<Math.ceil(s*60);i++)g.step(1/60)};
 const fast=fn=>{
   g.fast=true;g.stress=false;
   try{return fn()}finally{g.fast=false;clock.wake();paint()}
 };
 function init(n=1){
   save.setMode('campaign');save.reset();g.start(n);advance(2.1)
 }
 function tap(x,y){g.down(x,y);g.up(x,y);advance(.55)}
 function drag([from,row,to],settle=true){
   const b=g.b,geo=geometry(b),x=geo.x(b.lanes.indexOf(lane(b,from))),dx=geo.x(b.lanes.indexOf(lane(b,to))),y=geo.y(row-1);
   g.down(x,y);for(let i=1;i<=21;i++){g.move(mix(x,dx,i/21),y);advance(1/60)}
   g.up(dx,y);if(settle)advance(g.animation?.kind==='harvest'?2.44:.3);
   if(g.b===b)throw new Error('Transfer rejected '+[from,row,to]);
   const total=[...g.b.lanes,...g.b.queue].reduce((n,l)=>n+l.s.length,0)+g.b.shelf.length*g.b.cap;
   if(total!==g.order.target*g.b.cap)throw new Error('Fruit count changed')
 }
 const finish=()=>{for(let m of g.order.solution)drag(m)};
 SonarCore.installQA({
   afk:()=>fast(()=>{init();advance(90);return {won:won(g.b),elapsedMs:Math.round(g.time*1000)}}),
   noFire:()=>fast(()=>{
     let overlaps=0,first='';
     function check(){
       let points=[],geom=geometry(g.b);
       // Pails must stay clear of their neighbours too, including seven and eight ribbons.
       if(geom.pail>geom.pitch){overlaps++;first||='Level '+g.n+' pails'}
       g.b.lanes.forEach((l,i)=>Array.from(l.s,(_,j)=>{
         const x=geom.x(i),y=geom.y(j);
         if(points.some(p=>Math.hypot(p.x-x,p.y-y)<geom.w)){
           overlaps++;first||='Level '+g.n+' lane '+l.id+' row '+(j+1)
         }
         points.push({x,y})
       }))
     }
     for(let n=1;n<=orders.length;n++){init(n);check();for(let m of g.order.solution){drag(m);check()}}
     return {levels:orders.length,overlaps,first}
   }),
   campaign:()=>fast(()=>{
     init();const startedClean=!g.state.coins&&g.state.unlock===1;
     for(let i=1;i<=orders.length;i++){
       finish();advance(3.6);
       if(g.ui!=='results')break;
       if(i<orders.length){tap(540,1960);advance(3);if(g.ui!=='home')break;tap(540,1950);advance(2.2)}
     }
     return {cleared:g.state.wins,startedClean}
   }),
   pause:()=>fast(()=>{
     init();finish();advance(.38);clock.setPaused(true);save.reload();g.restore();clock.setPaused(false);
     const bank=g.state.coins;g.victory();save.reload();g.restore();
     return {grants:g.state.coins/economy.coins,rewardPersisted:bank===economy.coins&&g.state.coins===bank}
   }),
   sandbox:()=>fast(()=>{
     save.setMode('campaign');g.home();const muted=sound.muted();const before=save.snapshot();
     // The two retired home controls must stay dead before the real switch is used.
     advance(1);tap(540,2150);tap(150,165);
     if(save.mode!=='campaign'||g.modal||sound.muted()!==muted)throw new Error('Retired home control still responds');
     const freePlay=()=>{tap(gearX(),164);tap(540,1250);tap(905,745)};
     freePlay();let allUnlocked=save.mode==='sandbox'&&g.state.unlock===orders.length&&g.state.pieces===economy.scene;
     tap(tileX(3),1610);tap(540,1950);advance(2.2);tap(toolX[2],2035);
     allUnlocked&&=g.b.lanes.some(l=>l.id>100)&&g.stock(1)===Infinity;
     tap(98,164);tap(540,1530);advance(1);freePlay();
     return {allUnlocked,campaignUnchanged:before===save.snapshot()&&save.mode==='campaign'}
   }),
   dense:()=>fast(()=>{
     init(4);for(let m of g.order.solution){drag(m,false);if(g.animation.kind==='harvest')break;advance(.3)}
   }),
   show:async(id,stress)=>{
     fast(()=>{
       init(id==='stalled'?4:1);
       if(id==='home'||id==='settings'){g.home();advance(1);if(id==='settings')tap(gearX(),164)}
       else if(id==='countdown'){g.start(2);advance(1.07)}
       else if(id==='results'){finish();advance(4)}
       else if(id==='stalled'){for(let m of g.order.deadEnd)drag(m);advance(.3)}
       else if(id==='hud'){drag(g.order.solution[0]);drag(g.order.solution[1]);advance(2.02)}
       else if(id==='pause'||id==='reset'){tap(98,164);if(id==='reset')tap(540,1280)}
       g.stress=stress
     });
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
   }
 })
}
loadArt().then(()=>{
 game.restore();input();
 if(new URLSearchParams(location.search).get('sonarQA')==='1')installChecks();
 clock.start()
})
