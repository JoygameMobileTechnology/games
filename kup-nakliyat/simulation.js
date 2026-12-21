'use strict';
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x)),lerp=(a,b,t)=>a+(b-a)*t,
  smooth=t=>t*t*(3-2*t),TAU=2*Math.PI,dt=1/60,
  qx=(c,n)=>180+(c-(n-1)/2)*52, bx=i=>72+i*54, bay=556, road=465;
function project(level){
 const a=35*Math.PI/180,b=25*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
 const points=level.voxelData.voxels.map(([x,y,z,c],id)=>({x,y,z,c,id,px:x*ca-z*sa,py:(-x*sa-z*ca)*sb-y*cb,depth:(-x*sa-z*ca)*cb+y*sb,state:0}));
 const bound=key=>{let arr=points.map(p=>p[key]);return [Math.min(...arr),Math.max(...arr)]};
 let [l,r]=bound('px'),[t,f]=bound('py'),u=Math.min(22*level.mulScale,274/(r-l+ca+sa),303/(f-t+cb+(sa+ca)*sb));
 let bottom=Math.min(385,385-0.33*Math.max(0,(f-t+cb+(sa+ca)*sb)*u-202));
 for(let p of points){
  p.px=180+u*(p.px-(l+r)/2);p.py=bottom+u*(p.py-f-(cb+(sa+ca)*sb)/2);p.depth*=u
 }
 return {points,u,a,b,bottom}
}
class Round{
 constructor(n,emit=()=>{}){
  this.n=n;this.data=DATA.levels[n-1];this.emit=emit;
  Object.assign(this,project(this.data),{time:0,active:[],spare:[],dock:[],traffic:[],jobs:[],exits:[],keys:new Set(),
   speed:false,limit:5,revives:0,state:'play',stuck:0,serial:0,nextRoad:0,nextAuto:0,turn:0,delivered:0,layerAt:-10,busy:0});
  this.policy=3;this.auto=false;this.faceReady=0;this.reveals=[];this.colors=this.data.voxelData.palette.map(c=>c[0]);
  this.layers=[];this.rem=[];this.left=this.points.length;
  for(let p of this.points){((this.layers[p.z]??=[])[p.c]??=[]).push(p);this.rem[p.z]=(this.rem[p.z]||0)+1}
  for(let layer of this.layers)if(layer)for(let arr of layer)if(arr)arr.sort((a,b)=>b.y-a.y||b.x-a.x);
  this.z=this.rem.findIndex(Boolean);
  const index=new Map(this.points.map(p=>[p.x+128*p.y+16384*p.z,p]));
  for(let p of this.points){
   let k=p.x+128*p.y+16384*p.z;
   p.occluders=[index.get(k-1),index.get(k+128),index.get(k-16384)];
  }
  // Fixed source coordinates keep targeting order independent from animated world Y.
  this.moving=new Set();
  this.stacks=[];
  for(let p of this.points){
   const row=this.stacks[p.z]??=[];
   p.column=row[p.x]??=[];p.column.push(p);
   p.height=p.rest=p.y;p.py0=p.py;p.depth0=p.depth;p.velocity=0;p.land=-10;p.ready=0
  }
  for(let row of this.stacks)if(row)for(let col of row)if(col)col.sort((a,b)=>a.y-b.y);
  let g=this.data.gridData;this.cols=Array.from({length:g.columnCount},()=>[]);
  g.slots.forEach(([key,kind,s,t,ice,brick],i)=>{
   let col=i%g.columnCount;
   (kind===4?t:[s]).forEach(([type,hex,,count,freeze,open,link,chain,,fly],j)=>{
    const truck=kind===1||kind===4;
    this.cols[col].push({key,kind,col,portal:kind===4?i:null,colID:i,uid:i+'.'+j,type,c:this.colors.indexOf(hex[0]),count:truck?count:0,initial:truck?count:0,truck,
      hp:kind===5?ice:kind===6?brick:[2,3].includes(type)?freeze:0,open,link,chain,fly,pending:0,loaded:0,next:0,hit:-10,fire:-10,shift:-10,show:-10})
   })
  });
  this.settle();this.layout(true)
 }
 get spareFree(){return 5-this.spare.length-this.dock.filter(a=>a.y===419).length}
 get fast(){return this.speed||this.auto}
 visible(q){
  const out=[];
  for(let a of q){
   if(a.kind===4&&out.at(-1)?.portal===a.portal)continue;
   out.push(a);if(out.length===3)break
  }
  return out
 }
 get all(){return this.cols.flat()}
 get fleet(){return [...this.active,...this.spare,...this.dock]}
 get heads(){return this.cols.map(q=>q[0]).filter(Boolean)}
 settle(){
  let changed=true;
  while(changed){
   changed=false;
   for(let q of this.cols){
    let a=q[0];if(!a)continue;
    if(a.kind===2)this.keys.add(a.key);
    if(a.kind===2||a.kind===3&&this.keys.delete(a.key)||a.kind>=5&&!a.hp){
     q.shift();changed=true;if(a.kind<5)this.emit('break',a);continue
    }
    if(a.type===1&&!this.reveals.includes(a)){a.reveal=this.time+.2;this.reveals.push(a)}
   }
  }
  for(let a of this.heads)if(a.chain){
   let group=this.all.filter(b=>b.chain===a.chain);
   if(group.every(b=>this.cols[b.col][0]===b)){group.forEach(b=>b.chain=0);this.emit('break',a)}
  }
 }
 pos(a){
  let t=clamp((this.time-a.shift)/(a.hop?.245:.20)),s=1-(1-t)**2,h=a.hop?Math.sin(Math.PI*t):0;
  // On a busy rack steer across the queue lip, then rise in the vacant lane.
  if(a.crowded&&t<1){
   const cross=smooth(clamp(t/.62)),enter=smooth(clamp((t-.50)/.5));
   const lip=lerp(a.y0,587,smooth(clamp(t/.22)));
   return [lerp(a.x0,a.x,cross),lerp(lip,bay,enter),1-.28*h]
  }
  return [lerp(a.x0,a.x,s),lerp(a.y0,a.y,s)-48*h,1+.12*h]
 }
 move(a,x,y,instant=false,hop=false){
  if(x===a.x&&y===a.y)return;
  if(instant||a.x==null){a.x0=x;a.y0=y;a.shift=-10}
  else{[a.x0,a.y0]=this.pos(a);a.shift=this.time}
  a.crowded=hop&&y===bay&&(this.active.length>1||this.dock.length>0||this.traffic.length>0);
  a.hop=hop;a.x=x;a.y=y
 }
 layout(instant=false){
  for(let a of this.dock)if(a.y===511)this.move(a,(this.limit===6?45:72)+54*a.slotIndex,511,instant);
  this.cols.forEach((q,c)=>this.visible(q).forEach((a,i)=>this.move(a,qx(c,this.cols.length),617+44*i,instant)));
  for(let row of [this.active,this.spare])row.forEach(a=>{
    let y=row===this.active?bay:419;
    // Park in a physical bay. Other drivers stay put when a glove opens a gap.
    if(a.rowY!==y||a.slotIndex==null){
     const used=new Set(row.filter(b=>b!==a&&b.rowY===y).map(b=>b.slotIndex));
     if(row===this.spare)for(const b of this.dock)if(b.y===419)used.add(b.slotIndex);
     a.slotIndex=0;while(used.has(a.slotIndex))a.slotIndex++;
     a.rowY=y
    }
    const slot=a.slotIndex;
    this.move(a,row===this.active&&this.limit===6?45+slot*54:bx(slot),y,instant,a.y>600||a.y===bay&&y===419)
  })
 }
 // Reserve a straight ramp. Move a contiguous line together towards its nearest
 // vacancy before the incoming truck rolls up. No truck passes through another.
 clearRamp(a){
  const row=this.dock.filter(b=>b.y===511);
  const at=i=>row.find(b=>b.slotIndex===i);
  const i=a.slotIndex;
  if(!at(i))return true;
  if(this.traffic.some(b=>b.ry>470)||row.length>=this.limit||row.some(b=>this.time-b.shift<.20))return false;
  for(let d=1;d<this.limit;d++)for(let dir of [1,-1]){
   const gap=i+d*dir;
   if(gap<0||gap>=this.limit||at(gap))continue;
   for(let k=gap;k!==i;k-=dir){
    const b=at(k-dir);b.slotIndex=k;
    this.move(b,(this.limit===6?45:72)+54*k,511)
   }
   return false
  }
  return false
 }
 stage(a,row){
  if(a.count||this.dock.length>=5||this.time-a.shift<.245)return;
  if(row===this.active){
   if(this.time-a.fire<.075||!this.clearRamp(a))return;
   if(this.dock.some(b=>b.y===511&&Math.abs(this.pos(b)[0]-a.x)<48)||
      this.traffic.some(b=>Math.abs(b.rx-a.x)<51&&b.ry>475))return
  }
  if(this.time-a.fire<=.30)return;
  row.splice(row.indexOf(a),1);this.dock.push(a);
  // Trucks at the far curb join the road from their own side.
  if(row===this.active){a.rowY=511;this.move(a,a.x,511)}
 }
 canVacuum(a){
  return !this.fast&&!!a?.count&&!a.vac&&(this.active.includes(a)||this.spare.includes(a))
 }
 can(a,magnet=false,ignoreSpace=false){
  if(!a?.truck||!this.cols[a.col].includes(a)||a.hp||a.chain||a.type===4&&!a.open||a.type===1)return false;
  if(this.cols[a.col][0]!==a&&(!magnet||a.link||a.kind===4||!this.visible(this.cols[a.col]).includes(a)))return false;
  let group=a.link?this.all.filter(b=>b.link===a.link):[a];
  if(group.length>1&&group.some(b=>this.cols[b.col].slice(0,this.cols[b.col].indexOf(b)).some(d=>d.link!==a.link)||b.hp||b.chain))return false;
  if(ignoreSpace)return group;
  let flying=group.filter(b=>b.fly).length;
  return this.active.length+group.length-flying<=this.limit&&flying<=this.spareFree?group:false
 }
 dispatch(a,magnet=false){
  const group=this.can(a,magnet);if(!group||this.state!=='play')return false;
  for(let b of group){
   let q=this.cols[b.col];q.splice(q.indexOf(b),1);
   b.parked=false;let row=b.fly?this.spare:this.active;
   row.push(b);b.next=this.time+.23;
  }
  this.turn++;this.stuck=0;this.busy=Math.max(this.busy,this.time+.26);
  // Keep the authored sculpture intact until play starts, then free its leading face.
  if(this.turn===1&&this.stacks[this.z].some(col=>col[0].y>0))this.dropFace();
  for(let b of this.all){
   if(b.type===2||b.kind===5&&group.some(d=>Math.abs(d.col-b.col)===1))this.damage(b)
   if(b.type===4)b.open=1-b.open;
  }
  this.settle();this.layout();this.emit('put-box',a);return true
 }
 damage(b){
  if(b.hp>0&&!--b.hp){b.show=this.time;this.emit('break',b)}
 }
 complete(){
  for(let b of this.all)if(b.type===3||b.kind===6)this.damage(b);
  this.settle();this.layout()
 }
 tool(k,a){
  if(this.state!=='play')return false;
  if(k===5){
   let row=this.parkingRow();
   if(!row.includes(a)||a.link||a.pending||!a.count)return false;
   row.splice(row.indexOf(a),1);this.cols[a.col].push(a);a.rowY=null;a.portal=null;a.kind=1;a.vac=false;a.x=undefined;a.parked=true;
   this.layout();this.emit('upgrade',a);return true
  }
  if(k===0)return this.dispatch(a,true);
  if(k===1){
   const free=this.all.filter(b=>b.kind===1&&!b.link&&!b.chain&&!b.fly&&!b.hp&&!b.type);
   if(free.length<2)return false;
   const slots=free.map(b=>[b.col,this.cols[b.col].indexOf(b)]);
   const lead=free.findIndex(b=>this.target(b));
   let offset=lead>0?lead:1;
   slots.forEach(([c,i],j)=>{let b=free[(j+offset)%free.length];b.col=c;this.cols[c][i]=b;b.show=this.time});
   this.layout()
  }else if(k===2&&this.active.includes(a)&&this.spareFree>0){
   this.vacancy={x:a.x,time:this.time};this.active.splice(this.active.indexOf(a),1);this.spare.push(a);this.layout()
  }else if(k===3&&this.canVacuum(a)){a.vac=true}
  else return false;
  this.stuck=0;this.busy=this.time+.32;this.emit('upgrade',a);return true
 }
 // End-of-queue parking is a last resort after both rows fill.
 parkingRow(){return this.heads.some(b=>b.fly)&&this.spare.length===5?this.spare:this.active}
 assistance(){
  const heads=this.heads;
  // Don't sell a glove if even an empty rack would leave every front sealed.
  if(!heads.some(b=>this.can(b,false,true)))return -1;
  if(this.active.some(b=>b.count)&&this.spareFree>0)return 2;
  // Extra bay is a separate player purchase, never part of ordinary continuation.
  if(this.spare.length===5&&heads.some(b=>b.fly)||this.active.length===this.limit){
   if(this.parkingRow().some(b=>!b.link&&b.count))return 5
  }
  return -1
 }
 lesson(){return this.n===2&&!this.revives&&this.assistance()===2}
 sameJam(){return this.lastRescue?.[1]===this.delivered}
 recover(extra=false){
  const k=extra?4:this.assistance();
  if(!this.sameJam())this.revives++;
  this.lastRescue=[this.turn,this.delivered];this.state='play';this.stuck=0;
  if(k===4){this.limit=6;this.layout();return -1}
  if(k>0)return k;
  // A sealed front cannot be solved by making more space.
  const a=this.heads.find(b=>b.type===4&&!b.open)||this.heads.findLast(b=>b.hp||b.chain||b.link)||this.heads[0];
  if(a){
   a.hp=0;a.open=1;
   if(a.link)for(let b of this.all.filter(b=>b.link===a.link))b.link=0;
   a.chain=0;if(!a.truck)this.cols[a.col].shift();
   this.emit('break',a);this.settle();this.layout()
  }
  return -1
 }
 // Save only settled jams. Source voxel identities reconstruct columns without cyclic JSON.
 checkpoint(k){
  return {n:this.n,k,lastRescue:this.lastRescue,time:this.time,z:this.z,turn:this.turn,serial:this.serial,revives:this.revives,
   limit:this.limit,keys:[...this.keys],cols:this.cols,active:this.active,spare:this.spare,dock:this.dock,
   gone:this.points.filter(p=>p.state===3).map(p=>p.id)}
 }
 resume(s){
  for(let k of ['time','lastRescue','z','turn','serial','revives','limit','cols','active','spare','dock'])this[k]=s[k];
  this.keys=new Set(s.keys);this.reveals=[];
  for(let id of s.gone){let p=this.points[id];p.state=3;this.rem[p.z]--;this.left--;this.delivered++}
  for(let col of this.stacks[this.z]||[]){
   let h=0;for(let p of col||[])if(!p.state){
    p.rest=p.height=h++;p.py=p.py0+(p.y-p.height)*this.u*Math.cos(this.b);
    p.depth=p.depth0-(p.y-p.height)*this.u*Math.sin(this.b)
   }
  }
  this.layout(true)
 }
 collapse(col,face=false){
  // A face reveal uses the recorded stagger. Local support loss propagates faster.
  let row=0,first=Infinity;
  for(let p of col){
   if(p.state>=2)continue;
   if(p.rest>row){
    first=Math.min(first,row);
    const distance=p.height-row;
    if(p.rest===p.height){
     p.release=this.time+(face?row*.05:Math.min(.08,(row-first)*.012));
     p.velocity=0
    }
    p.rest=row;
    const duration=face?clamp(distance/18,.08,.35):.18*Math.sqrt(distance);
    p.accel=2*distance/(duration*duration);
    p.ready=Math.max(this.time,p.release)+duration;
    this.busy=Math.max(this.busy,p.ready);
    this.moving.add(col)
   }
   row++
  }
 }
 gravity(){
  const u=this.u,s=Math.sin(this.b)*u,c=Math.cos(this.b)*u;
  for(let col of this.moving){
   let base=-1,active=false;
   for(let p of col){
    if(p.state>=2)continue;
    if(p.height>p.rest){
     active=true;
     if(this.time>=p.release){
      const elapsed=Math.min(dt,this.time-p.release);
      const next=p.height-p.velocity*elapsed-.5*p.accel*elapsed*elapsed;
      p.height=Math.max(p.rest,base+1,next);
      p.velocity+=elapsed*p.accel;
      p.py=p.py0+(p.y-p.height)*c;
      p.depth=p.depth0-(p.y-p.height)*s;
      if(p.height===p.rest){
       p.land=this.time;p.velocity=0;
       if(!p.rest)this.emit('land',p)
      }
     }
    }
    base=p.height
   }
   if(!active)this.moving.delete(col)
  }
 }
 dropFace(){
  this.layerAt=this.time;
  for(let col of this.stacks[this.z])if(col)this.collapse(col,true);
  this.faceReady=Math.max(this.time+.18,...this.stacks[this.z].flat().map(p=>p.ready));this.emit('layer')
 }
 accessible(p,state=0){
  return p&&p.z===this.z&&p.state===state&&p.height===0&&p.rest===0&&
   (this.policy>=1||this.time>=this.faceReady)&&this.time>=p.ready&&this.time-p.land>=.14
 }
 // A bottleneck is a single exposed material supporting several different runs.
 // Pick the supports with the largest usable return per lift, and keep enough
 // capacity in reserve to finish each chosen run even while it is settling.
 supports(a){
  const waiting=this.fleet.filter(b=>b.count);
  let budget=0,open=0;
  for(let b of waiting)if(b.c===a.c)budget+=b.count;
  let group=[];
  for(let col of this.stacks[this.z]||[]){
   if(!col)continue;
   let run=0,value=0,following=-1,first;
   for(let p of col)if(p.state<2){
    if(following===-1&&p.c===a.c){
     if(!first)first=p;
     if(!p.state)run++;
    }else{
     if(following===-1)following=p.c;
     if(p.c!==following)break;
     value++
    }
   }
   if(!run)continue;
   open+=run;
   if(!waiting.some(b=>b.c===following))value=0;
   group.push({first,run,value})
  }
  if(!group.length)return null;
  if(open<budget){
   let lead=waiting.filter(b=>b.c===a.c).sort((a,b)=>a.count-b.count)[0];
   if(lead!==a)return null
  }
  let useful=null;
  if(budget<open&&group.some(q=>q.value)){
   for(let q of group.sort((a,b)=>b.value/a.run-a.value/b.run)){
    if(!q.value||budget<q.run)continue;
    useful??=new Set();useful.add(q.first);budget-=q.run
   }
  }
  let best,distance=Infinity;
  for(let q of group){
   if(useful&&!useful.has(q.first)||!this.accessible(q.first))continue;
   let d=Math.abs(q.first.px-a.x);
   if(distance>d){best=q.first;distance=d}
  }
  return best
 }
 target(a){
  // On compact palettes reserve a whole support run for a waiting colour.
  // Broader palettes use parallel crews: serializing scarce loads there stalls the apron.
  if(this.policy>=3&&this.colors.length<=3&&this.fleet.includes(a))return this.supports(a);
  let best,dist=Infinity;
  for(const p of this.layers[this.z]?.[a.c]||[]){
   if(!this.accessible(p))continue;
   let d=Math.abs(p.px-a.x);
   // Look at the next supported run, never grant it until it physically lands.
   if(this.policy>=2){
    let run=0,following;
    for(let b of p.column)if(b.state<2){
     if(b.c!==p.c){following=b;break}
     run++
    }
    if(following&&this.fleet.some(t=>t.count&&t.c===following.c))d-=1600/run;
    if(!following)d+=90;
    d+=run*12
   }
   if(d<dist){best=p;dist=d}
  }
  return best
 }
 schedule(a){
  let next=a.hit+.16,slot=a.loaded;
  for(let j of this.jobs.filter(j=>j.a===a).sort((l,r)=>l.end-r.end||l.id-r.id)){
   j.end=Math.max(j.end,next);next=j.end+.16;j.slot=++slot
  }
 }
 reserve(a){
  if(!a.count||a.next>this.time||this.noFire)return;
  let p=this.target(a);if(!p)return;
  p.state=1;
  let dist=Math.hypot(a.x-p.px,a.y-p.py-36),id=++this.serial;
  const variation=k=>Math.sin(id*k+this.n*19);
  const fast=this.fast||a.vac;
  let grab=this.time+Math.max(.32,dist/((fast?9:5.5)*48*(1+.1*variation(71))))+.05+.05*variation(17);
  let end=grab+.16+Math.max(.39,dist/((fast?4.5:3)*36*(1+.1*variation(31))));
  a.count--;a.pending++;a.fire=this.time;a.next=this.time+1/(fast?9:7)+.05*variation(5);
  this.jobs.push({a,p,id,grab,end,start:this.time,sx:a.x,sy:a.y});this.schedule(a);
  this.emit('spawn',a);if(!a.count)this.emit('empty',a)
 }
 advance(){
  if(this.state!=='play'||this.paused)return;
  this.time+=dt;let now=this.time;this.gravity();
  for(let i=this.reveals.length-1;i>=0;i--){
   let a=this.reveals[i];
   if(now<a.reveal)continue;
   this.reveals.splice(i,1);a.type=0;a.show=now;this.emit('hiddenbox',a)
  }
  for(let i=this.jobs.length-1;i>=0;i--){
   const j=this.jobs[i],{a,p}=j;
   if(p.state===1&&now>=j.grab){
    // The porter follows the moving target and grips only once supported.
    if(!this.accessible(p,1)){j.grab+=dt;j.end+=dt;continue}
    p.state=2;this.collapse(p.column);this.rem[p.z]--;this.left--;this.emit('grab',p);
    if(!this.rem[this.z]&&this.left){while(!this.rem[this.z])this.z++;this.dropFace()}
   }
   if(now>=j.end){
    this.exits.push({x:a.x-15+(j.id%3)*6,y:a.y-8,id:j.id,time:now});p.state=3;a.pending--;a.loaded++;
    a.spring=Math.max(-62,(a.spring||0)-49);a.hit=now;this.delivered++;this.jobs.splice(i,1);this.emit('load',a);if(!a.pending&&!a.count)this.complete()
   }
  }
  while(this.exits.length&&now-this.exits[0].time>.29)this.exits.shift();
  for(let a of this.fleet)if(a.spring!==undefined){
   a.spring-=((a.bed||0)*690+19*a.spring)*dt;
   a.bed=(a.bed||0)+dt*a.spring
  }
  for(let row of [this.active,this.spare]){
   const workers=this.policy>=3?row.slice().sort((a,b)=>a.count-b.count):row;
   for(let a of workers)this.reserve(a);
   for(let i=row.length-1;i>=0;i--){
    let a=row[i];
    this.stage(a,row)
   }
  }
  for(let i=this.dock.length-1;i>=0;i--){
   let a=this.dock[i];if(a.pending||now-a.hit<.24||now-a.shift<.2||now<this.nextRoad)continue;
   if(a.link&&this.fleet.some(b=>b.link===a.link&&(b.count||b.pending)))continue;
   if(this.traffic.some(b=>b.rx<a.x+54))continue;
   this.dock.splice(i,1);a.start=now;a.rx=a.x;this.traffic.push(a);this.nextRoad=now+.21;this.emit('depart',a);this.layout()
  }
  for(let i=this.traffic.length-1;i>=0;i--){
   let a=this.traffic[i],s=now-a.start;
   a.ry=lerp(a.y,road,smooth(clamp(s/.18)));a.rx=a.x+Math.max(0,s-.15)**1.45*860;
   if(a.rx>402)this.traffic.splice(i,1)
  }
  if(this.delivered===this.points.length&&!this.traffic.length&&!this.dock.length&&!this.active.length&&!this.spare.length){this.auto=false;this.state='won';this.emit('win');return}
  if(this.noFire)return;
  if(this.turn&&now>=this.nextAuto&&this.cols.reduce((n,q)=>n+q.length,0)<=10){
   let q=this.all;
   if(q.every(a=>a.truck&&!a.chain&&!a.hp&&a.type!==4)&&q.filter(b=>b.fly).length<=this.spareFree&&q.filter(b=>!b.fly).length<=this.limit-this.active.length){
    if(!this.auto){this.auto=true;this.emit('auto')}
    if(q.length&&this.dispatch(this.heads.find(a=>this.can(a))))this.nextAuto=now+.18
   }
  }
  if(this.fleet.some(b=>!b.count&&now-b.shift<.32)||this.jobs.length||this.moving.size||this.traffic.length||this.reveals.length||now<this.busy||now<this.nextRoad+.25||
     this.dock.some(a=>!a.link||!this.fleet.some(b=>b.link===a.link&&b.count))||
     this.heads.some(a=>this.can(a))||this.fleet.some(a=>a.count&&this.target(a)))this.stuck=0;
  else if((this.stuck+=dt)>=2.5){this.state='blocked';this.emit('blocked')}
 }
}
