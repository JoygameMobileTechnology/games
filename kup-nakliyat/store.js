'use strict';
const E=DATA.economy,tools=['Magnet','Switch','Hand','Vacuum_PlaceHolder'],ids=[5,6,7,10],
 prices=[400,500,600,600],gates=[17,14,8,22],places=['garden','livingRoom','feast','kitchen'];
let sandbox=false,prefix='nakliyat.1.',user;
function fresh(full=false){
 return {gold:full?999999:1000,stock:Array(4).fill(full?99:2),lives:5,free:Date.now()+900000,regen:0,speed:0,fast:false,n:1,max:full?100:1,
  wins:{},prizes:{},seen:{},accepted:full,name:'Player',avatar:'av_1',frame:1,place:0,sound:true,music:true,haptic:true,lang:'en'}
}
function key(){return prefix+(sandbox?'power':'campaign')}
function load(){
 try{user=JSON.parse(localStorage.getItem(key()))||fresh(sandbox)}catch{user=fresh(sandbox)}
 restore()
}
function save(){try{localStorage.setItem(key(),JSON.stringify(user))}catch{toast('Local storage unavailable')}}
function restore(){
 if(user.lives>=5||!user.regen)return;
 while(user.lives<5&&Date.now()>=user.regen){user.lives++;user.regen+=1200000}
 if(user.lives===5)user.regen=0
}
function loseLife(){
 restore();if(user.free>Date.now()||sandbox||!user.lives)return;
 user.lives--;user.regen||=Date.now()+1200000;save()
}
function victory(n){
 if(user.pending)return user.pending;
 let reward=user.wins[n]?0:[40,40,120,200][DATA.levels[n-1].mark];
 user.max=Math.max(user.max,Math.min(100,n+1));user.wins[n]=true;user.gold+=reward;
 user.pending={n,reward};save();return user.pending
}
function collect(){
 if(!user.pending)return;
 let n=user.pending.n;delete user.pending;user.n=Math.min(n+1,100);save();return n
}
function timePlus(seconds){user.free=Math.max(user.free,Date.now())+seconds*1000}
function pack(id){
 if(id===733)return E['shop-bundleComboVipData'];
 if(id===706)return {benefit:1500,healthTime:7200,boosterDatas:ids.map(id=>({id,amount:3}))};
 return E['shop-'+id]
}
function buyPack(id,persist=true){
 let p=pack(id);user.gold+=p.benefit;timePlus(p.healthTime||p.infLive||0);
 if(id===733||id===706)user.adFree=true;
 if(id===733)user.stock=user.stock.map(n=>n+2);
 for(let d of p.boosterDatas||[])if(ids.includes(d.id))user.stock[ids.indexOf(d.id)]+=d.amount;
 if(persist)save()
}
function prize(row){
 let {levelIndex:n,prizeData:{itemID,number}}=row;
 if(user.prizes[n]||user.max<n)return false;
 user.prizes[n]=true;
 if(itemID===0)user.gold+=number;
 else if([9,10].includes(itemID))timePlus(number);
 else user.stock[[3,2,7,30].indexOf(itemID)]+=number;
 save();return true
}
load()
