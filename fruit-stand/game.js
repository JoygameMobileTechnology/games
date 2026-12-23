const {lane,moves,transfer,won,key,solve}=Puzzle;
const geometry=(b)=>{
 const count=b.lanes.length, pitch=b.cap===4?212:Math.min(212,1020/count),short=b.cap===4;
 return {pitch,x:i=>540+(i-(count-1)/2)*pitch,y:i=>short?923+i*180:921+i*140,
   step:short?180:140,tip:short?1585:1730,w:Math.min(short?163:134,pitch*.77),pail:short?152:Math.min(158,pitch*.93)};
};
const clamp=t=>Math.max(0,Math.min(1,t)),mix=(a,b,t)=>a+(b-a)*t;
const toolX=[201,427,653,879],near=(x,y,cx,cy,w,h)=>Math.abs(x-cx)<w/2&&Math.abs(y-cy)<h/2;
const paths=new Map();
function remember(board,path){
 for(let i=0;i<path.length;i++){
   paths.set(key(board),path[i]);board=transfer(board,path[i]);
 }
}
for(let o of orders)remember(Puzzle.start(o),o.solution);
// Booster stock lives beside the coins, so neither a reset nor a new level refills it.
function campaign(unlock=1,pieces=0){return {unlock,coins:0,level:1,attempts:{},page:'play',wins:0,pieces,reveal:false,stock:[...economy.stock],free:[...economy.free]}}
const save=SonarCore.createSave('fruit-stand-v2',()=>campaign(),()=>campaign(orders.length,economy.scene));
// Saves from the four-level version stop at level 4, so open what they have earned since.
function catchUp(s){
 if(save.mode==='sandbox')s.unlock=orders.length;
 else while(s.unlock<orders.length&&s.__claimed?.['order'+s.unlock])s.unlock++
}
// Home shows the levels in pages of five.
const perPage=5,pages=Math.ceil(orders.length/perPage),tileX=i=>200+170*i,arrowX=[62,1018];
const praises=['Nice!','Juicy!','Amazing!','Fresh!','Superb!'],cheers=['Well Done!','Superb!','Fantastic!','Brilliant!'];
const cartAt=.78,dropAt=1.62;
const dropGap=n=>Math.min(.15,1.05/n);
// Settings sits just left of the balance pill, which widens for long numbers.
const balanceWidth=()=>String(game.stress?'9,999,999,999':game.state.coins).length>6?342:268;
const gearX=()=>1031-balanceWidth()-76;
const sound=makeSound();
const game={
 ui:'',stress:false,fast:false,time:0,age:0,animation:null,modal:null,drag:null,
 get state(){return save.state},get n(){return this.state.level},get order(){return orders[this.n-1]},
 get a(){return this.state.attempts[this.n]},get b(){return this.a.board},
 get guide(){return this.n===1&&this.a.turn<4?this.order.solution[this.a.turn]:null},
 get prompt(){return this.n===1&&(this.a.turn<4||this.a.turn===4&&!this.a.free)},
 get full(){return save.mode==='sandbox'},
 get busy(){return this.animation||this.exit||this.modal?.closing||this.ui==='deal'},
 play(id){if(!this.fast)sound.play(id)},
 buzz(ms){if(!this.fast&&!sound.muted())navigator.vibrate?.(ms)},
 clear(){
   this.animation=this.modal=this.drag=this.hint=this.press=this.exit=this.toast=null;
   this.time=this.age=this.demo=0;this.promptOut=-10;this.stallTime=-10;this.stall=false;this.pulse=-10;this.hintAt=-10;this.nudge=-10;this.pageAt=-10;
 },
 restore(){
   this.clear();catchUp(this.state);
   if(this.state.page==='home')this.home();
   else if(this.state.page==='results'&&this.a&&won(this.b)){this.ui='results';this.age=5}
   else this.start(this.n);
 },
 home(){
   this.clear();catchUp(this.state);this.ui=this.state.page='home';
   // After a win the button offers the next open order. Otherwise it resumes this one.
   this.choice=this.a&&won(this.b)?Math.min(this.n+1,this.state.unlock):this.n;
   this.showChoice();
   this.reveal=this.state.reveal;save.save()
 },
 showChoice(){this.page=Math.floor((this.choice-1)/perPage);this.pageAt=-10},
 turn(by){
   this.page+=by;this.pageDir=by;this.pageAt=this.time;this.play('tab')
 },
 start(n,reset=false){
   this.clear();this.state.level=n;this.state.page='play';this.ui='deal';
   if(!this.a||reset||won(this.b)){
     this.state.attempts[n]={board:Puzzle.start(this.order),turn:0,history:[],extras:0,free:false};
   }
   this.check();save.save()
 },
 check(){
   const prev=this.stall;
   this.stall=!won(this.b)&&moves(this.b).length===0;
   if(prev!==this.stall)this.stallTime=this.time;
   if(this.stall&&!prev)this.play('error')
 },
 victory(){
   this.ui=this.state.page='results';this.age=0;this.a.credit=0;this.a.gift=false;
   save.claimOnce('order'+this.n,state=>{
     this.a.credit=economy.coins;state.coins+=this.a.credit;state.wins++;
     if(state.pieces<economy.scene){state.pieces++;state.reveal=true}
     state.unlock=Math.max(state.unlock,Math.min(this.n+1,orders.length));
     // Every full gift bar pays out boosters.
     if(state.wins%economy.gift===0){this.a.gift=true;economy.refill.forEach((k,i)=>state.stock[i]+=k)}
   });
   save.save();this.play('win')
 },
 message(label){this.toast={label,t:1.65}},
 route(action,d=.32){
   this.exit={action,t:0,d};this.play('tab')
 },
 popup(id,item){
   this.modal={id,item,t:0,caller:this.modal?.id};this.play('pop')
 },
 buy(){
   const i=this.modal.item,{count,price}=economy.shop[i],s=this.state;
   if(s.coins<price)return this.play('error');
   s.coins-=price;s.stock[i]+=count;save.save();
   this.close();this.play('piece')
 },
 close(){
   this.modal.closing=true;this.modal.t=.18;this.play('tap')
 },
 isFree(i){return this.full||this.n===2&&this.state.free[i]>0},
 stock(i){return this.full?Infinity:this.state.stock[i]+(this.isFree(i)?1:0)},
 spend(i){if(!this.full)(this.isFree(i)?this.state.free:this.state.stock)[i]--},
 // usable: the board allows it. available: it is also in stock.
 usable(i){return i===3||this.n>1&&(i===0?this.a.history.length>0:i===1?!this.stall:this.b.lanes.length<8)},
 available(i){return this.usable(i)&&(i===3||this.stock(i)>0)},
 tool(i){
   if(!this.usable(i)){
     this.play('error');
     if(this.stall){this.nudge=this.time;return}
     return this.message(this.n===1?'Unlocks at Level 2':i===0&&!this.a.history.length?'Nothing to undo':'No more room')
   }
   if(!this.available(i))return this.popup('buy',i);
   if(i===3)return this.popup('reset');
   this.hint=null;const a=this.a,old=this.b;
   if(i===0){
     let prev=a.history.pop();
     a.turn--;a.board=prev;
     for(let j=1;j<=a.extras;j++)if(!lane(this.b,100+j))a.board={...this.b,lanes:[...this.b.lanes,{id:100+j,p:'-',s:''}]};
     this.animation={kind:'undo',old,t:0,d:.19};this.play('tab')
   }else if(i===1){
     const k=key(old);
     if(!paths.has(k)){
       const path=solve(old,5500);
       if(!path){this.play('error');return this.message('Try Undo or Reset')}
       remember(old,path)
     }
     this.hint=paths.get(k);this.demo=0;this.hintAt=this.time;this.play('confirm')
   }else{
     a.board={...old,lanes:[...old.lanes,{id:101+a.extras++,p:'-',s:''}]};
     this.animation={kind:'extra',old,t:0,d:.42};this.play('spawn')
   }
   this.spend(i);this.check();save.save()
 },
 target(x,y){
   const hit=(cx,cy,w,h=w)=>near(x,y,cx,cy,w,h);
   if(this.busy)return '';
   if(this.modal){
     if(hit(906,744,150))return 'close';
     if(this.modal.id==='settings')return hit(540,1010,760,170)?'mute':hit(540,1250,760,200)?'mode':'';
     if(this.modal.id==='buy')return hit(540,1380,754,185)?'buy':'';
     if(this.modal.id==='reset')return hit(540,1290,754,185)?'restart':hit(540,1510,754,180)?'close':'';
     if(hit(540,1030,730,180))return 'close';
     if(hit(540,1280,730,180))return 'reset';
     if(hit(540,1530,730,180))return 'home';
     if(hit(540,1850,400,126))return 'mute';
     return ''
   }
   if(this.ui==='results')return this.age<3.15?'':hit(540,1960,790,210)?'next':'';
   if(this.ui==='home'){
     for(let i=0;i<perPage;i++){
       const n=this.page*perPage+i+1;
       if(n<=orders.length&&hit(tileX(i),1610,162,192))return 'pick'+n
     }
     if(this.page>0&&hit(arrowX[0],1610,122,192))return 'page-';
     if(this.page<pages-1&&hit(arrowX[1],1610,122,192))return 'page+';
     if(hit(540,1950,770,210))return 'start';
     return hit(gearX(),164,134)?'settings':''
   }
   if(hit(98,164,156))return 'pause';
   if(!this.guide)for(let i=0;i<4;i++)if(hit(toolX[i],2035,220,240))return 'tool'+i;
   return ''
 },
 click(id){
   if(id==='pause'||id==='reset'||id==='settings')return this.popup(id);
   if(id==='close')return this.close();
   if(id==='buy')return this.buy();
   if(id==='home')return this.route(()=>this.home());
   if(id==='restart')return this.route(()=>this.start(this.n,true),.28);
   if(id==='mute'){sound.toggle();this.play('tap');return}
   if(id==='next')return this.route(()=>this.home(),.82);
   if(id==='start'){this.reveal=this.state.reveal=false;return this.route(()=>this.start(this.choice))}
   if(id==='mode'){
     save.setMode(this.full?'campaign':'sandbox');catchUp(this.state);this.choice=this.n;this.showChoice();this.reveal=false;this.play('tab');return
   }
   if(id==='page-'||id==='page+')return this.turn(id==='page-'?-1:1);
   if(id.startsWith('pick')){
     const n=Number(id.slice(4));
     if(n>this.state.unlock){this.play('error');this.message('Finish Level '+(n-1)+' first')}
     else {this.choice=n;this.play('tap')}
   }
   if(id.startsWith('tool'))this.tool(+id.at(-1))
 },
 down(x,y){
   if(this.press||this.busy||this.drag)return;
   const id=this.target(x,y);
   if(id){this.press=id;return}
   if(this.ui!=='play'||this.modal||this.stall)return;
   let b=this.b,g=geometry(b),index=b.lanes.findIndex((_,i)=>Math.abs(x-g.x(i))<=g.pitch/2);
   let a=b.lanes[index],r=Math.round((y-g.y(0))/g.step);
   if(!a||r<0||r>=a.s.length)return;
   const guide=this.guide;
   if(guide&&(a.id!==guide[0]||r+1!==guide[1])){this.play('error');this.demo=0;return}
   if(this.n===1&&this.a.turn===4&&!this.a.free){this.a.free=true;this.promptOut=this.time}
   this.hint=null;this.toast=null;
   const suffix=a.s.slice(r),px=g.x(index),py=g.y(r);
   this.drag={from:a.id,r,suffix,x:px,y:py,dx:px-x,dy:py-y,t:0,hover:-1,
     legal:b.lanes.filter(d=>Puzzle.legal(b,a,r,d)&&(!guide||d.id===guide[2])).map(d=>d.id),
     points:Array.from(suffix,(_,i)=>({x:px,y:py+i*g.step}))};
   this.play('grab');this.buzz(12)
 },
 move(x,y){
   let d=this.drag;if(!d)return;
   let g=geometry(this.b);
   d.x=x+d.dx;d.y=y+d.dy;
   d.hover=y>=795&&y<=g.tip+65&&x>=0&&x<=1080?
     this.b.lanes.find((l,i)=>Math.abs(x-g.x(i))<=g.pitch/2&&d.legal.includes(l.id))?.id:-1
 },
 up(x,y,cancel=false){
   if(this.press){
     let id=this.press;this.press=null;
     if(!cancel&&this.target(x,y)===id)this.click(id);return
   }
   let d=this.drag;if(!d)return;
   this.move(x,y);this.drag=null;this.demo=0;
   let old=this.b,to=!cancel&&d.legal.includes(d.hover)?d.hover:0;
   const next=to?transfer(old,[d.from,d.r+1,to]):null;
   const harvest=next&&next.shelf.length>old.shelf.length;
   const dest=lane(old,to||d.from);
   this.animation={kind:harvest?'harvest':'settle',t:0,d:harvest?2.38:.23,old,next,drag:d,praise:next&&(won(next)?'Full Harvest!':praises[(next.shelf.length-1)%praises.length]),
     to:dest.id,row:next?dest.s.length:d.r};
   if(!next)this.play('error');
   else {
     this.a.history.push(old);if(this.a.history.length>6)this.a.history.shift();
     this.a.turn++;this.a.board=next;
     if(!won(next))save.save();
   }
 },
 step(dt){
   this.time+=dt;
   if(this.exit){
     const e=this.exit;e.t+=dt;if(e.t>=e.d)e.action();return
   }
   if(this.modal){
     const m=this.modal;
     if(m.closing){
       m.t-=dt;if(m.t<=0)this.modal=m.caller?{id:m.caller,t:1}:null
     }else m.t+=dt;
     return
   }
   const before=this.age;this.age+=dt;
   if(this.toast&&(this.toast.t-=dt)<0)this.toast=null;
   if(this.ui==='deal'){
     if(before<.51&&this.age>=.51)this.play('spawn');
     if(this.age>=1.92){this.ui='play';this.demo=0}
   }else if(this.ui==='results'){
     const past=t=>before<t&&this.age>=t,n=this.b.shelf.length,gap=dropGap(n);
     if(past(.4))this.play('pop');
     if(past(cartAt))this.play('whoosh');
     for(let i=0;i<n;i++)if(past(dropAt+i*gap+.34)){this.play('land');if(i===n-1)this.buzz(18)}
     if(past(2.9))this.play(this.a.gift?'piece':'confirm')
   }else if(this.ui==='home'){
     const past=t=>before<t&&this.age>=t;
     if(this.reveal){
       if(past(.75))this.play('pop');
       if(past(1.5)){this.play('piece');this.buzz(20)}
       if(past(2.1)){this.reveal=this.state.reveal=false;save.save()}
     }
   }else if(this.drag){
     let d=this.drag;d.t+=dt;
     for(let [i,p] of d.points.entries()){
       let prev=d.points[i-1],k=i?.31:.8;
       p.x=mix(p.x,i?prev.x:d.x,k);p.y=mix(p.y,i?prev.y+geometry(this.b).step:d.y,k);
     }
   }else if(this.animation){
     const a=this.animation,t=a.t;a.t+=dt;
     if(t<.16&&a.t>=.16&&a.next){this.play('land');this.buzz(16)}
     if(a.kind==='harvest'){
       if(t<.25&&a.t>=.25){this.play('ripe');this.buzz([14,40,14,40,24])}
       if(t<1.36&&a.t>=1.36)this.play('whoosh')
     }
     if(a.t>=a.d){
       this.animation=null;this.demo=0;
       if(a.kind==='harvest'){this.pulse=this.time;this.play('confirm')}
       if(won(this.b))this.victory();
       else this.check()
     }
   }else this.demo+=dt
 }
};
