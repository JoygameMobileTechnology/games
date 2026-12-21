'use strict';
const view=makeView($('#scene'),$('#labels')),wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let H=800,D=0,mode='hud',page='',stack=[],r,stress=false,aim=2,offer=700,chosen=null,expanded=false,infoText='',draft={},frameTab=false,lang=0,
 lock=false,promptTool=-1,forced=false,queue=[],toastTimer,revision=0,dirty=true,fastTest=false,adCaller='',qaMode=location.search.includes('sonarQA=1');
function toast(value,x,y){
 let node=$('#toast');node.textContent=value;node.style.opacity=1;
 node.classList.toggle('pointed',x!=null);
 node.style.bottom=x==null?'':(800-y+8)+'px';
 node.style.left='';node.style.maxWidth=x==null?'':'292px';
 if(x!=null){
  const half=node.offsetWidth/2,c=clamp(x,half+6,354-half);
  node.style.left=c+'px';node.style.setProperty('--tip',(half+x-c)+'px')
 }
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.style.opacity=0,1650)
}
function resize(){
 H=clamp(Math.round(innerHeight*360/innerWidth),700,800);D=H-800;
 main.style.height=H+'px';main.style.transform='translate(-50%,-50%) scale('+Math.min(innerWidth/360,innerHeight/H)+')';view.resize(H);dirty=true
}
function current(){return stack.at(-1)||page||mode}
function reset(){
 revision++;stack=[];ui.replaceChildren();page='';mode='hud';lock=false;promptTool=-1;forced=false;queue=[];infoText='';$('#toast').style.opacity=0;world.hidden=false;dirty=true
}
function openModal(id){
 if(id==='shopModal')expanded=false;
 stack.push(id);let div=document.createElement('div');div.className='modal';div.dataset.id=id;div.innerHTML=modalHTML(id);ui.append(div);dirty=true;
 if(id==='hard'){let stamp=revision;setTimeout(()=>{if(current()===id&&stamp===revision)action('nextIntro')},1600)}
 if(!fastTest)Sound.play('PopupShow')
}
function repaint(){
 if(stack.length){let host=[...ui.querySelectorAll('.modal:not(.closing)')].at(-1);host.innerHTML=modalHTML(current());host.querySelector('.panel').style.animation='none'}
 else if(page){ui.querySelector('.page:not([inert])').innerHTML=pageHTML(page);refreshChrome()}
 else drawHud();dirty=true
}
function pop(anim=true){
 if(!stack.length)return;
 let last=ui.querySelector('.modal:not(.closing):last-of-type')||[...ui.querySelectorAll('.modal:not(.closing)')].at(-1);
 if(!last)return;
 let id=stack.pop();if(id==='info')infoText='';
 if(anim){last.classList.add('closing');last.inert=true;setTimeout(()=>last.remove(),id==='shopModal'?250:190)}else last.remove();
 dirty=true
}
function dismiss(){while(stack.length)pop(!fastTest)}
const slide={duration:320,easing:'cubic-bezier(.42,0,.34,1)',fill:'both'};
function refreshChrome(animate=false){
 ui.querySelectorAll('.chrome[inert]').forEach(node=>node.remove());
 let old=ui.querySelector('.chrome:not([inert])'),next=document.createElement('div');
 next.className='chrome';next.innerHTML=chromeHTML(page);ui.append(next);
 if(!old||!animate){old?.remove();return}
 old.inert=true;
 let fade={duration:144,delay:88,fill:'both',easing:'ease-in-out'};
 let opacity=getComputedStyle(old).opacity;
 for(let effect of old.getAnimations())effect.cancel();
 old.animate([{opacity},{opacity:0}],fade).onfinish=()=>old.remove();
 next.animate([{opacity:0},{opacity:1}],fade)
}
function selectTab(animate){
 let dock=$('#nav'),index=tabIndex(page);
 if(!dock||!animate){
  dock?.remove();ui.insertAdjacentHTML('beforeend','<div id="nav">'+nav()+'</div>');dock=$('#nav')
 }else dock.classList.add('moving');
 dock.dataset.tab=index;
 dock.querySelectorAll('button').forEach((el,i)=>{
  if(index===i)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')
 })
}
function pageTo(id,instant=false){
 let old=page,dir=Math.sign(tabIndex(id)-tabIndex(old));
 if(!page){reset();world.hidden=true}
 else dismiss();
 page=id;
 let prev=ui.querySelector('.page:not([inert])'),leaving=ui.querySelector('.page[inert]');
 let moving=prev&&dir&&!instant,reverse=moving&&leaving?.dataset.page===id;
 // Reuse the departing document on a fast reversal, including its scroll offset.
 let next=reverse?leaving:document.createElement('div');
 let position=el=>parseFloat(getComputedStyle(el).translate)||0;
 let from=moving?position(prev):0;
 if(!reverse){
  leaving?.remove();next.className='page';next.dataset.page=id;next.innerHTML=pageHTML(id);ui.append(next);
  let rail=next.querySelector('[data-focus]');if(rail)rail.scrollTop=+rail.dataset.focus;
  if(id==='more')next.querySelector('.scroll').scrollTop=789
 }
 next.inert=false;
 if(moving){
  let start=reverse?position(next):from+360*dir;
  prev.inert=true;
  for(let node of [prev,next])for(let animation of node.getAnimations())animation.cancel();
  prev.animate([{translate:from+'px'},{translate:-360*dir+'px'}],slide).onfinish=()=>{if(prev.inert)prev.remove()};
  let incoming=next.animate([{translate:start+'px'},{translate:'0px'}],slide);
  incoming.onfinish=()=>incoming.cancel();Sound.play('slide')
 }else{
  prev?.remove();next.animate([{opacity:0},{opacity:1}],{duration:old==='more'?270:285})
 }
 refreshChrome(moving);selectTab(moving)
}
function event(k,a){
 if(fastTest)return;
 Sound.play(k);view.emit(k,a,r);
 if(user.haptic&&['put-box','win'].includes(k))navigator.vibrate?.(k==='win'?32:9);
 if(k==='auto'||k==='win'||r.n===2&&['put-box','empty','blocked'].includes(k))drawHud();
 if(k==='blocked')openModal('revive');
 if(k==='win')win();
}
function create(n){
 reset();r=new Round(n,event);r.speed=user.fast&&user.speed>Date.now();world.classList.remove('show');void world.offsetWidth;world.classList.add('show');drawHud(true)
}
async function cover(go){
 const stamp=revision;lock=true;openModal('splash');
 await wait(page?580:920);if(stamp!==revision)return;
 lock=false;pop(false);go()
}
function start(n=user.n){
 restore();if(user.lives===0&&user.free<Date.now()&&!sandbox){openModal('lives');return}
 user.n=n;save();create(n);
 if(!user.accepted)queue.push('privacy');
 if(n===1&&!user.wins[1])queue.push('tutorial');
 if(!user.seen[n]){
  if(features[n])queue.push('unlock');
  if(gates.includes(n)){aim=gates.indexOf(n);queue.push('toolUnlock')}
 }
 if(r.data.mark>=2)queue.push('hard');
 if(queue[0]==='unlock'){
  lock=true;let stamp=revision;
  setTimeout(()=>{if(revision===stamp){lock=false;intro()}},270)
 }else intro()
}
function intro(){
 let id=queue.shift();
 if(id==='tutorial'){mode=id;drawHud(true)}
 else if(id)openModal(id);
 else{user.seen[r.n]=1;save();mode='hud';drawHud(true)}
}
async function win(){
 victory(r.n);mode='celebrate';lock=true;let stamp=revision;
 let node=document.createElement('div');node.className='modal';node.innerHTML='<div class="veil"></div>'+confetti()+brand(H*.41,'animation:badge 2.94s both');
 ui.append(node);
 const words=node.querySelectorAll('.brand b,.brand strong');
 words.forEach((word,i)=>word.animate([{opacity:0,scale:2.3},{opacity:1,scale:.86,offset:.68},{opacity:1,scale:1}],{duration:367,delay:335+i*309,fill:'both'}));
 for(let i=0;i<5;i++){
  await wait(i?275:1300);if(stamp!==revision)return;
  Sound.play(i?'coin':'fireworks');let x=[70,260,160,285,95][i],y=[168,375,234,136,398][i];
  let rocket=document.createElement('img');rocket.src=A.sparkle;rocket.style='position:absolute;'+at(x,y,21,26);node.append(rocket);
  rocket.animate([{translate:'0 460px',opacity:0},{opacity:1,offset:.36},{translate:'0 0',opacity:1}],{duration:245,easing:'ease-out'}).onfinish=()=>rocket.remove();
  const burst=document.createElement('div');
  burst.className='burst';burst.style.cssText=at(x,y,0,0);
  const tones=['#ffbe24','#f85fa8','#51edff','#9eff4a','#bf87ff'];
  for(let j=0;j<58;j++){
   const spark=document.createElement('i'),outer=j%3!==0,arc=j*2.4+i,rad=(outer?107:59)*(1+.18*Math.sin(j*49));
   spark.style.color=tones[(i+(j%4===0?1:0))%5];burst.append(spark);
   const path=f=>'translate('+Math.sin(arc)*rad*f+'px,'+(-Math.cos(arc)*rad*f+38*f*f*f)+'px) rotate('+arc+'rad)';
   spark.animate([{opacity:0,transform:path(0)},{opacity:1,transform:path(.22)+' scaleY(1.6)',offset:.14},
     {opacity:.94,transform:path(.8),offset:.55},{opacity:0,transform:path(1)+' scale(.28)'}],
     {duration:650+j%7*47,delay:245+j%6*5,fill:'both',easing:'ease-out'})
  }
  node.insertBefore(burst,node.querySelector('.brand')||null);
 }
 await wait(240);if(stamp!==revision)return;
 node.insertAdjacentHTML('beforeend','<div class="veil" style="background:white;animation:flash .52s both"></div>');
 await wait(435);if(stamp!==revision)return;
 node.remove();lock=false;mode='hud';openModal('results')
}
async function payout(){
 if(lock||current()!=='results')return;
 lock=true;let stamp=revision,node=ui.lastElementChild,amount=user.pending?.reward||0;
 let bal=node.querySelector('.balance'),button=node.querySelector('[data-do=collect]');
 button.disabled=true;button.animate([{scale:.93},{scale:1.04},{scale:1}],220);
 node.querySelector('.winnings').animate([{scale:1},{scale:1.08},{scale:.42,opacity:0}],{duration:352,fill:'forwards'});
 node.querySelector('.amount').animate([{translate:'0 0'},{translate:'0 -11px',opacity:1,offset:.57},{translate:'0 -48px',opacity:0}],{duration:1510,fill:'forwards'});
 for(let i=0;i<16;i++){
  let coin=document.createElement('img');coin.src=A.coin_1;coin.style='position:absolute;'+at(180,512+D/2,31,31);node.append(coin);
  let animation=coin.animate([{translate:'0 0',opacity:0},{opacity:1,offset:.07},{translate:(Math.sin(i)*93-30)+'px '+(-47+Math.cos(i)*55)+'px',offset:.27},{translate:'-145px -170px',rotate:'310deg',offset:.62},{translate:'-145px '+(-432-D/2)+'px',scale:.65,rotate:'540deg'}],{duration:870,delay:100+i*38,fill:'both',easing:'ease-in-out'});
  animation.onfinish=()=>{if(stamp!==revision)return;coin.remove();Sound.play('coin');bal.textContent=user.gold-amount+Math.round(amount*(i+1)/16)}
 }
 await wait(1750);if(stamp!==revision)return;pop();await wait(190);if(stamp!==revision)return;
 let n=collect();if(n===100){reset();openModal('finish')}else start()
}
function vacuumReason(){
 if(r.auto)return tr('Final sprint is already at full speed','Finalde tüm kamyonlar zaten son hızda');
 if(r.speed)return tr('Speed is on. Vacuum gives the same boost.','Hız açık. Süpürge de aynı hızı verir.');
 if(!r.fleet.some(a=>r.canVacuum(a)))return r.fleet.some(a=>a.count)?
  tr('Already boosted','Kamyon zaten hızlandırıldı'):tr('Send a truck first','Önce kamyon gönder')
}
function beginAim(k,revive=false){
 if(k===3){const reason=vacuumReason();if(reason){error();toast(reason,318,726);return}}
 aim=k;forced=revive;
 if(!forced&&!user.stock[k]){openModal('buy');return}
 if(k===1){if(r.tool(k)){user.stock[k]--;save();drawHud()}else error();return}
 if(k===2&&!r.active.length||k===3&&!r.active.length&&!r.spare.length){
  toast(tr('Send a truck first','Önce kamyon gönder'));return
 }
 mode='aim';drawHud();dirty=true
}
function error(a){
 Sound.play('error');if(a)a.bad=r.time+.18;dirty=true
}
function useAim(a){
 if(!r.tool(aim,a)){
  if(aim===3)toast(a.vac?tr('Already boosted','Bu kamyon zaten hızlı'):tr('All loads assigned','Tüm yükler yolda'),a.x,a.y-26);
  error(a);return
 }
 if(forced){
  if(aim===2)user.stock[2]--;
  delete user.continueAim
 }else user.stock[aim]--;
 save();forced=false;mode='hud';drawHud();dirty=true
}
function resumeAim(){
 const s=user.continueAim;
 if(!s)return;
 dismiss();beginAim(s.k,true)
}
function recovery(extra=false){
 if(user.continueAim){resumeAim();return}
 const expand=extra,k=r.recover(extra);dismiss();mode='hud';
 if(k>=0){
  if(k===2)user.stock[2]++;
  user.continueAim=r.checkpoint(k);
  save();resumeAim()
 }else{
  save();if(!fastTest)toast(expand?tr('Extra bay opened','Ek yer açıldı'):tr('Road cleared','Yol açıldı'));drawHud()
 }
}
function redeem(id,free){
 if(id==='buy'&&aim===3&&vacuumReason()){pop();toast(vacuumReason(),318,726);return}
 if(id==='revive'&&user.continueAim){resumeAim();return}
 let cost=({buy:prices[aim],lives:900,revive:900*(r.revives+1),speed:1800,slot:900})[id];
 if(!cost)return;
 if(!free&&user.gold<cost){expanded=false;openModal('shopModal');return}
 if(!free)user.gold-=cost;
 pop();Sound.play('confirm');
 if(id==='lives'){user.lives=5;user.regen=0;if(page)repaint()}
 if(id==='revive')recovery();
 if(id==='speed'){user.fast=true;user.speed=Date.now()+(free?360:1080)*1000;r.speed=true;drawHud()}
 if(id==='buy'){user.stock[aim]++;beginAim(aim)}
 if(id==='slot'){if(r.state==='blocked')recovery(true);else{r.limit=6;forced=false;mode='hud';r.layout();drawHud()}}
 save()
}
function lockedAvatar(i){return !sandbox&&i>1&&user.max<(i-1)*5}
function action(act){
 if(lock)return;
 $('#toast').style.opacity=0;
 if(!fastTest)Sound.play('tap');
 let id=current();
 if(['shop','home','more','journey'].includes(act)){
  if(id==='shopModal'&&act==='more'){expanded=true;repaint();ui.lastElementChild.querySelector('.scroll').scrollTop=789;return}
  pageTo(act);return
 }
 if(act.startsWith('tool')){
  let i=+act.slice(4);
  if(!sandbox&&r.n<gates[i]){error();toast(tr('Unlocks at ','Açılış • ')+levelName(gates[i]),42+i*92,726)}
  else beginAim(i);return
 }
 if(act.startsWith('pack')){offer=+act.slice(4);openModal('purchase');return}
 if(act.startsWith('level')){user.n=+act.slice(5);save();start();return}
 if(act.startsWith('change')){
  let v=act.slice(6),i=frameTab?[1,2,4,7].indexOf(+v):v==='driver'?1:v==='av_1'?0:+v.slice(3);
  if(lockedAvatar(i)){toast(levelName((i-1)*5));return}
  if(frameTab)draft.frame=+v;else draft.avatar=v;repaint();return
 }
 if(act.startsWith('milestone')){
  let n=+act.slice(9),row=DATA.journey.find(a=>a.levelIndex===n);
  if(user.max<n||user.prizes[n]){infoText=user.prizes[n]?tr('Already collected','Ödül alındı'):tr('Reach ','Ulaşman gereken seviye • ')+levelName(n);openModal('info');return}
  if(row.milestoneType){user.place=row.milestoneSpriteIndex;save();pageTo('home')}
  else{chosen=row;openModal('claim')}return
 }
 switch(act){
 case 'accept':user.accepted=true;save();ui.querySelector('.firstCover')?.remove();pop();intro();break;
 case 'nextIntro':pop();intro();break;
 case 'tryTool':pop();intro();if(aim===2||aim===3){promptTool=aim;toast(tr('Send a truck first','Önce kamyon gönder'))}else if(!stack.length)beginAim(aim);break;
 case 'reveal':{
  const node=ui.lastElementChild.querySelector('[data-do=reveal]');
  Sound.play('claim');
  if(r.n===6){
   node.disabled=true;dirty=true;
   let picture=node.previousElementSibling;
   picture.animate([{rotate:'0deg'},{rotate:'-12deg'},{rotate:'14deg'},{scale:1.18},{opacity:0,scale:.45}],{duration:310,fill:'forwards'});
   node.innerHTML=preview('tipper',92,93,156,'#F3F3F3');
   node.animate([{scale:.01,opacity:0},{scale:1.22,opacity:1},{scale:1}],{delay:245,duration:390,fill:'both'});
   node.nextElementSibling.hidden=true;node.nextElementSibling.style.display='none'
  }else node.previousElementSibling.animate([{scale:.94},{scale:1.18},{scale:1}],380);
  break}
 case 'lesson':if(r.lesson())recovery();break;
 case 'carryover':if(r.sameJam())recovery();break;
 case 'resumeAim':resumeAim();break;
 case 'back':pop();break;
 case 'copy':navigator.clipboard?.writeText('KN-2048').catch(()=>{});toast('KN-2048');break;
 case 'play':if(page)cover(()=>start());else start();break;
 case 'leave':if(r.turn)openModal('quit');else cover(()=>pageTo('home'));break;
 case 'quitNow':loseLife();cover(()=>pageTo('home'));break;
 case 'collect':payout();break;
 case 'decline':if(user.continueAim){
   if(user.continueAim.k===2)user.stock[2]--;
   delete user.continueAim;save()
  }
  pop();loseLife();Sound.play('failed');openModal('failed');break;
 case 'power':sandbox=!sandbox;load();Sound.sync();pageTo('home');break;
 case 'language':lang=+(user.lang==='tr');openModal('language');break;
 case 'lang0':case 'lang1':lang=+act.at(-1);repaint();break;
 case 'saveLang':user.lang=lang?'tr':'en';save();pageTo('home',true);openModal('settings');break;
 case 'avatar':draft={avatar:user.avatar,frame:user.frame};frameTab=false;openModal(act);break;
 case 'saveAvatar':Object.assign(user,draft);save();pop(false);refreshChrome();repaint();break;
 case 'avatarTab':case 'frameTab':frameTab=act==='frameTab';repaint();break;
 case 'saveName':user.name=$('#nameInput').value.trim()||user.name;save();pop(false);for(let p of ui.querySelectorAll('[data-id=profile]'))p.innerHTML=modalHTML('profile');break;
 case 'music':case 'sound':case 'haptic':user[act]=!user[act];save();Sound.sync();repaint();break;
 case 'speed':if(r.auto){toast(tr('Final sprint','Son hız'));break}if(user.speed>Date.now()){user.fast=!user.fast;r.speed=user.fast;save();drawHud()}else openModal('speed');break;
 case 'cancelAim':mode='hud';drawHud();if(forced){forced=false;openModal('retarget')}dirty=true;break;
 case 'free':adCaller=id;openModal('ad');break;
 case 'complete':pop();redeem(adCaller,true);break;
 case 'pay':redeem(id,false);break;
 case 'confirm':{
  buyPack(offer,offer!==740);pop(false);chosen=null;Sound.play('claim');
  if(offer===740)recovery();
  else{if(offer===739){user.lives=5;user.regen=0;save()}openModal('claim')}
  break}
 case 'take':{
  if(chosen)prize(chosen);pop(false);chosen=null;
  if(['starter','noAds'].includes(current()))pop(false);
  if(current()==='journey'){let scroll=ui.querySelector('.scroll').scrollTop;repaint();ui.querySelector('.scroll').scrollTop=scroll}
  if(current()==='lives')repaint();
  for(let el of ui.querySelectorAll('.balance'))el.textContent=user.gold;
  Sound.play('coin');break}
 default:if(act==='shopModal')expanded=false;openModal(act)
 }
}
function explainTruck(a){
 const team=r.all.filter(b=>a.link&&b.link===a.link||a.chain&&b.chain===a.chain);
 for(const b of team)b.highlight=r.time+1.7;
 const free=r.limit-r.active.length,need=team.filter(b=>!b.fly).length;
 let message;
 if(a.hp||a.kind===3||a.type===4&&!a.open||a.chain||a.kind===2){
  const id=a.hp?(a.kind===6?100:a.kind===5?80:a.type===2?20:70):a.chain?60:a.type===4?90:30;
  message=tr(features[id][3],features[id][4])+(a.hp?' ×'+a.hp:'')
 }else if(a.link){
  message=r.can(a,false,true)?tr('Group needs '+need+' bays • '+free+' free','Gruba '+need+' yer gerek • '+free+' boş'):
   tr('Bring the linked trucks forward together','Bağlı kamyonların önünü aç')
 }else if(a.fly&&!r.spareFree)message=tr('Spare bays full','Yedek yerler dolu');
 else if(a!==r.cols[a.col][0])message=tr('Send the truck in front first','Önce öndeki kamyonu gönder');
 else if(!free)r.fullAt=r.time;
 if(message)toast(message,a.x,a.y-24)
}
function hit(x,y){
 if(lock||stack.length||page||r.state!=='play')return;
 y-=D;let target=r.cols.flatMap(q=>r.visible(q)).find(a=>Math.abs(a.x-x)<25&&Math.abs(a.y-y)<22);
 if(mode==='tutorial'&&target!==r.cols[0][0])return;
 if(mode==='aim'){
  let a=aim===0?target:r.fleet.find(a=>Math.abs(x-a.x)<26&&Math.abs(y-a.y)<23);
  if(a)useAim(a);return
 }
 if(!target)return;
 if(r.dispatch(target)){
  $('#toast').style.opacity=0;
  if(promptTool>=0){let k=promptTool;promptTool=-1;let stamp=revision;setTimeout(()=>{if(stamp===revision&&current()==='hud')beginAim(k)},277)}
  if(mode==='tutorial'){mode='hud';user.seen[1]=1;save();drawHud()}
 }else{error(target);explainTruck(target)}
}
document.addEventListener('pointerdown',e=>{
 Sound.init();if(e.target.closest('button,input,.modal,.page')||e.button!==0)return;
 const b=main.getBoundingClientRect();hit((e.clientX-b.left)*360/b.width,(e.clientY-b.top)*H/b.height)
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.closest('.closing')||!b.isConnected)return;
 if(stack.length&&b.closest('.modal')?.dataset.id!==current())return;
 if(!page&&mode==='tutorial'&& !stack.length&&!['pause','speed'].includes(b.dataset.do))return;
 action(b.dataset.do)
});
let lastTime=performance.now(),acc=0,lastTick=0;
function loop(now){
 const elapsed=Math.min(.13,(now-lastTime)/1000);lastTime=now;
 let running=!document.hidden&&!stack.length&&!page&&mode==='hud'&&r.state==='play';
 if(running){
  acc+=elapsed;while(acc>=dt&&r.state==='play'){r.advance();acc-=dt}
 }
 if(!page&&!document.hidden&&(running||dirty||mode==='celebrate'||mode==='tutorial')){view.render(r,mode,aim);dirty=false;if(window.sonarQA)sonarQA.frames++}
 if(now-lastTick>500){
  lastTick=now;restore();
  if($('#hearts'))$('#hearts').textContent=lifeText();
  if($('#timer')){
   if(user.speed<=Date.now()){r.speed=false;user.fast=false;drawHud()}else $('#timer').textContent=timing(user.speed)
  }
 }
 requestAnimationFrame(loop)
}
window.addEventListener('resize',()=>{resize();if(page&&!stack.length)pageTo(page,true);else if(!page)drawHud()});
document.addEventListener('visibilitychange',()=>{lastTime=performance.now();Sound.sync()});
resize();create(user.pending?.n||user.n);openModal('splash');
Promise.all([document.fonts.load('18px Anton'),document.fonts.load('18px Toy'),wait(790)]).then(()=>{
 if(current()!=='splash'||revision!==1)return;
 if(!user.accepted&&!user.pending&&!user.continueAim){
  const cover=ui.lastElementChild;
  stack.pop();start();cover.inert=true;cover.classList.remove('modal');cover.classList.add('firstCover');
  ui.insertBefore(cover,ui.firstChild);
  cover.animate([{opacity:1},{opacity:0}],{delay:520,duration:350,fill:'both'}).onfinish=()=>cover.remove()
 }else if(user.continueAim){create(user.continueAim.n);r.resume(user.continueAim);resumeAim()}else if(user.pending){pop(false);openModal('results')}else if(user.accepted&&user.max>1)pageTo('home');else start()
});
requestAnimationFrame(loop)
if(qaMode){
 function testSave(){
  reset();prefix='nakliyat.qa.';sandbox=false;localStorage.removeItem(key());load();user.accepted=true;save()
 }
 function exercise(n){
  let round=new Round(n),trace=[];
  user.n=n;r=round;
  let won=runRound(round,trace,(k,a)=>{
   if(aim!==k||!a||!forced)throw Error('Recovery target '+n);
   hit(a.x,a.y+D);return !forced
  },undefined,true,()=>{
   if(r.sameJam()||r.lesson())recovery();else redeem('revive',true);
   return forced?aim:-1
  },(k,target)=>{
   if(n<gates[k])throw Error('Locked booster');
   action('tool'+k);
   if(current()==='buy')redeem('buy',user.gold<prices[k]);
   if(k===1)return mode==='hud';
   if(aim!==k||mode!=='aim')throw Error('Missing booster target');
   hit(target.x,target.y+D);
   return mode==='hud'
  });
  if(won){
   if(round.delivered!==round.points.length||round.jobs.length||round.points.some(p=>p.state!==3))throw Error('Cargo '+n);
   victory(n)
  }
  sonarQA.trace.push({level:n,won,inputs:trace,elapsedMs:Math.round(round.time*1000),revives:round.revives});
  return round
 }
 window.sonarQA={
  frames:0,trace:[],
  async play(kind){
   fastTest=true;stress=false;this.trace=[];testSave();
   try{
    if(kind==='afk'){
     r=new Round(1,event);
     for(let i=0;i<60*120&&r.state==='play';i++)r.advance();
     return {won:r.state==='won',elapsedMs:Math.round(r.time*1000)}
    }
    if(kind==='campaign'){
     let startedClean=user.gold===1000&&user.max===1&&!Object.keys(user.wins).length;
     while(user.n<=100){
      let n=user.n;r=exercise(n);if(r.state!=='won')break;
      collect();if(n===100)break
     }
     return {cleared:Object.keys(user.wins).length,startedClean}
    }
    if(kind==='pause'){
     let before=user.gold;r=exercise(1);r.paused=true;r.advance();save();r.paused=false;
     load();if(user.pending)victory(1);collect();load();
     return {grants:(user.gold-before)/E['reward-normal'],rewardPersisted:!!user.wins[1]&&user.gold===before+40&&user.n===2}
    }
    if(kind==='sandbox'){
     let before=JSON.stringify(user);sandbox=true;load();user.n=100;user.avatar='driver';user.frame=7;buyPack(700);save();load();
     let allUnlocked=user.max===DATA.levels.length&&user.stock.every(n=>n>0)&&user.frame===7&&user.avatar==='driver';
     sandbox=false;load();return {allUnlocked,campaignUnchanged:before===JSON.stringify(user)}
    }
    if(kind==='noFire'){
     let overlaps=0,first='',levels=0;
     for(let n=1;n<=100;n++){
      let game=new Round(n);game.noFire=true;
      while(game.heads.length){
       let visible=game.cols.flatMap(q=>game.visible(q));
       for(let i=0;i<visible.length;i++)for(let j=0;j<i;j++){
        let a=visible[i],b=visible[j];if(Math.abs(a.x-b.x)<48&&Math.abs(a.y-b.y)<42){overlaps++;first||=n+' / '+a.uid+' '+b.uid}
       }
       game.advance();for(let q of game.cols)q.shift();game.layout(true)
      }
      levels++
     }
     return {levels,overlaps,first}
    }
    throw Error('Unknown replay')
   }finally{fastTest=false;prefix='nakliyat.1.';sandbox=false;load();create(user.n);if(!user.accepted)openModal('privacy')}
  },
  async dense(){
   stress=false;create(99);fastTest=true;
   let next=0;
   for(let i=0;i<20000;i++){
    if(i>=next){let a=chooseTruck(r,5);if(a)r.dispatch(a);next+=18}
    r.advance();if(r.jobs.length>=55&&r.traffic.length||r.state!=='play')break
   }
   fastTest=false;drawHud();view.render(r);return r.jobs.length
  },
  async show(id,heavy=false){
   reset();stress=!!heavy;
   const locale=heavy?'tr':user.lang;
   prefix='nakliyat.preview.';sandbox=false;user=fresh();user.accepted=true;user.lang=locale;
   draft={avatar:user.avatar,frame:user.frame};aim=2;offer=700;chosen=null;expanded=false;
   let meta=['home','shop','more','journey','avatar','profile','name','settings','language','lives','starter','noAds','purchase','claim','finish'];
   let n=({unlock:6,toolUnlock:8,revive:7,hard:25,aim:7,slot:7,failed:7,ad:7,buy:8,locked:3,merge:4,hud:7,pause:5,quit:5,info:5,shopModal:5,finish:100})[id]||(meta.includes(id)?5:1);
   user.n=user.max=n;user.free=Date.now()+({5:510,7:120}[n]||900)*1000;
   for(let i=1;i<n;i++){user.wins[i]=true;user.gold+=[40,40,120,200][DATA.levels[i-1].mark]}
   if(meta.includes(id)){
    pageTo(['home','shop','more','journey'].includes(id)?id:'home',true);
    if(page!==id)openModal(id)
   }else{
    create(n);
    if(['aim','revive','failed','slot','ad'].includes(id)){
     fastTest=true;
     let seq=[...'303030321211212122212112'];
     for(let i=0;i<6000&&r.state==='play';i++){
      if(i%22===0&&seq.length&&r.dispatch(r.cols[seq[0]][0]))seq.shift();
      r.advance()
     }
     fastTest=false;
    }
    if(id==='tutorial'){mode=id;drawHud(true)}
    else if(id==='aim')recovery();
    else if(id==='locked')action('tool2');
    // The retired prompt's comparison key is only a D4 absence check on L4.
    else if(id==='merge')drawHud();
    else if(id==='results'||id==='payout'){
     fastTest=true;runRound(r);fastTest=false;victory(n);drawHud();openModal('results');if(id==='payout')payout()
    }else if(!['hud','countdown'].includes(id))openModal(id)
   }
   await document.fonts.ready;await wait(id==='results'?1100:id==='payout'?670:490)
  }
 }
}
