'use strict';
const $=s=>document.querySelector(s),A=DATA.assets,main=$('main'),world=$('#world'),ui=$('#ui'),hud=$('#hud');
A.adSlate='rip/icon_ads-90d839ce.png';
const tr=(en,turkish)=>user.lang==='tr'?turkish:en,esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),
 go=()=>tr('Continue','Devam'),levelName=n=>tr('Level ','Bölüm ')+n,at=(x,y,w,h)=>'left:'+(x-w/2)+'px;top:'+(y-h/2)+'px;width:'+w+'px;height:'+h+'px;',
 raw=(key,style='')=>'<img src="'+A[key]+'" alt="" style="'+style+'">',
 box=(x,y,w,h,cls='',inside='',css='',action='')=>{
 let tag=action?'button':'div';return '<'+tag+' class="at '+cls+'" style="'+at(x,y,w,h)+css+'" '+(action?'data-do="'+action+'" aria-label="'+action+'"':'')+'>'+inside+'</'+tag+'>'
 },
 img=(key,x,y,w,h=w,cls='',css='',action='')=>box(x,y,w,h,cls,raw(key,'width:100%;height:100%;object-fit:contain'),css,action),
 label=(s,x,y,w=320,h=34,size=22,css='',cls='text')=>box(x,y,w,h,cls,s,'font-size:'+size+'px;'+css),
 half=(key,cut=64,px=21)=>{
 let side='<i class="half" style="border-left-width:'+px+'px;border-image:url('+A[key]+') 0 0 0 '+cut+' fill stretch"></i>';return side+side
 },
 btn=(act,name,x,y,w=196,h=67,size=28,key='bt_claim',cls='')=>box(x,y,w,h,'face '+cls,half(key,({bt_play_normal:80,bt_play_hard:80,bt_play_superhard:80,BT_green_shop:42})[key]||64,Math.round(Math.min(26,h*.32)))+name,'font-size:'+size+'px;',act),
 closeAt=(x,y,act='back')=>img('bt_exit',x,y,54,50,'','',act),
 bg=(key,css='')=>'background:#8cd7ff url('+A[key]+') center/100% 100% no-repeat;'+css,
 timing=end=>{let t=Math.max(0,Math.ceil((end-Date.now())/1000));return [Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':')};
function capsule(x,y,w,key,content,action,css=''){
 // Keep the small pill artwork and give both floating icons a full touch target.
 return box(x-4,y,w+8,42,'',box(8+w/2,21,w,24,'cash',raw(key)+raw('ic_plus')+content,css),'',action)
}
function wallet(x=65,y=80,amount=user.gold,action='shopModal'){
 let big=stress||amount>999999;
 return capsule(x+(big?11:0),y,big?100:77,'icon_gold','<span class="balance">'+(stress?'9,999,999,999':amount)+'</span>',action,big?'font-size:11px;padding-left:23px':'')
}
const names=()=>[tr('Magnet','Mıknatıs'),tr('Shuffle','Karıştır'),tr('Hand','Eldiven'),tr('Vacuum','Süpürge')],
 advice=()=>[tr('Pick a visible truck to bring it forward.','Görünen bir kamyon seç.'),tr('Reorder the waiting trucks.','Bekleyen kamyonları karıştır.'),tr('Move a truck to a spare bay.','Bir kamyonu yedek yere taşı.'),tr('Boost pickups on the ground for one truck.','Bir kamyonun yerden toplama hızını artır.'),'',tr('Send a truck back to its queue.','Bir kamyonu sıranın sonuna gönder.')];
const features={
 6:['img_box_quest','Hidden Truck','Gizli Kamyon','Move it to the front to reveal its color.','Öne geldiğinde rengi görünür.'],
 12:['img_connect','Linked Trucks','Bağlı Kamyonlar','Leave room for the whole group.','Grubun tamamına yer aç.'],
 20:['img_ice','Frozen Truck','Donmuş Kamyon','Send trucks to thaw the ice.','Buzu çözmek için kamyon gönder.'],
 30:['FT_Key','Key & Lock','Anahtar ve Kilit','Bring the key forward to open its lock.','Kilidi açmak için anahtarı öne getir.'],
 40:['Tunel','Tunnel','Tünel','Trucks emerge one at a time.','Kamyonlar sırayla çıkar.'],
 50:['speedPose','Flying Truck','Uçan Kamyon','Rotors take trucks to spare bays.','Pervaneli araç yedek yere gider.'],
 60:['Demo_lock','Chains','Zincir','Bring all linked trucks forward.','Tüm zincirli araçları öne getir.'],
 70:['StoneBox','Stone','Taş','Fill trucks to crack the stone.','Taşı kırmak için kamyonları doldur.'],
 80:['IceWall','Ice Wall','Buz Duvarı','Send neighboring trucks to melt the wall.','Buzu eritmek için yan sütunlardan kamyon gönder.'],
 90:['Switch','Shutters','Kepenk','Every move flips the shutters.','Her hamlede kepenk değişir.'],
 100:['StoneWall','Brick Wall','Tuğla Duvar','Fill trucks to break the wall.','Duvarı kırmak için kamyonları doldur.']
};
function portrait(x,y,w,act='',avatar=user.avatar,frame=user.frame){
 return box(x,y,w,w,'',half('frame_'+frame,80,w*.46)+raw(avatar,'width:87%;border-radius:23%'),'border-radius:24%;background:white',act)
}
function drawHud(enter=false){
 let fast=r.fast,n=r.n;
 let top=label((stress?'BÖLÜM ğ ş ı İ ö ü ç':levelName(n).toUpperCase()),180,66,180,29,stress?15:17,'-webkit-text-stroke:2px #00063c;text-shadow:none')+
 img('BT_setting',333,74,36,36,'','','pause')+
 box(49,79,90,38,'',box(45,19,88,27,'',half('bg_bt_x2',30,10)+box(fast?64:24,13,47,31,'face',half(fast?'bt_x2_on':'bt_x2_off',32,9)+'×2<br>'+tr('Speed','Hız'),'font-size:12px;line-height:.9;padding:0;-webkit-text-stroke:0;text-shadow:0 1px 1px #6112')+
 label(fast?tr('On','Açık'):tr('Off','Kapalı'),fast?19:67,14,42,22,user.lang==='tr'?12:16)),'','speed')+
 (user.speed>Date.now()?label('<span id="timer">'+timing(user.speed)+'</span>',49,106,80,21,14):'');
 let bottom=n>=3||sandbox?box(180,797+D,362,64,'header','','border-radius:20px 20px 0 0')+tools.map((key,i)=>{
 let lock=!sandbox&&n<gates[i];
 return box(42+i*92,761+D,68,68,'',raw('bg_item','position:absolute;width:63px;height:63px')+raw(lock?'icon_lock':key,'width:35px;position:relative')+(lock?'':box(56,54,23,23,'text',user.stock[i]||'+','background:#4cb91a;border-radius:50%;font-size:14px;border:2px solid white')),'','tool'+i)
 }).join(''):'';
 hud.innerHTML='<div class="panel '+(enter?'drop':'')+'">'+top+'</div><div class="panel '+(enter?'rise':'')+'">'+bottom+'</div>';
 if(n===2&&mode==='hud'&&!r.revives&&r.state==='play'&&r.turn<5){
  const remaining=r.limit-r.active.length;
  const msg=!r.turn?tr('Match the bottom row','Tabandaki renkle eşleştir'):remaining>1?tr(remaining+' bays left • Find brown',remaining+' boş yer • Kahverengiyi bul'):remaining?tr('Last bay! Choose carefully','Son yer! Dikkatli seç'):tr('Full • Wait for a delivery','Yerler dolu • Yükü bekle');
  hud.innerHTML+=box(180,415+D,259,43,'plain hint',half('Box_tutorial',90,19)+msg,'font-size:15px;color:'+(remaining>1?'#164677':'#ab3925'))
 }
 if(mode==='tutorial')hud.innerHTML+=box(180,432+D,271,72,'plain breathe',half('Box_tutorial',90,30)+tr('Tap to select truck','Kamyon seçmek için dokun'),'font-size:17px;color:#114f87')+img('hand_2',177,627+D,77,102,'hand');
 if(mode==='aim')hud.innerHTML=label(advice()[aim],180,aim===0?558+D:320+D,305,50,19)+closeAt(318,600+D,'cancelAim')
}
const tabs=['shop','home','journey'],tabIndex=id=>tabs.indexOf(id==='more'?'shop':id);
function nav(){
 return box(180,H-36,362,74,'header',half('BG_bot',60,21),'border-radius:16px 16px 0 0')+
 box(73,H-41,146,100,'selector',half('forcus_home',100,35))+
 tabs.map((k,i)=>box(60+120*i,H-48,120,96,'tab',
  img(['ic_shop','ic_home','ic_jorney'][i],[52,60,67][i],57,50,46,'tabIcon')+
  label([tr('Shop','Mağaza'),tr('Home','Ana Sayfa'),tr('Journey','Yolculuk')][i],[73,60,47][i],78,94,28,19,'','text tabName'),
  '',k)).join('')
}
function chromeHTML(id){
 if(id==='home')return portrait(41,97,60,'profile')+wallet(126,96,user.gold,'shop')+
  capsule(stress||user.gold>999999?248:234,96,76,'Iocn_heard','<span id="hearts">'+lifeText()+'</span>','lives')+
  img('ic_setting',330,97,40,40,'','','settings');
 let map=id==='journey';
 return box(180,37,360,76,'header text',map?tr('Journey','Yolculuk'):tr('Shop','Mağaza'),'font-size:32px;padding-top:9px;'+(!map&&(stress||user.gold>999999)?'padding-left:28px':''))+(map?'':wallet(63,27,user.gold,'shop'))
}
function home(){
 let n=user.n,mark=DATA.levels[n-1].mark;
 return box(180,H/2,360,H,'','',bg(places[user.place]))+
 box(180,H-143,195,78,'','','border:3px solid #fff;border-radius:24px;box-shadow:0 3px 6px #322512a8')+btn('play',levelName(n),180,H-143,192,76,27,mark===3?'bt_play_superhard':mark===2?'bt_play_hard':'bt_play_normal','breathe')+
 (sandbox?btn('chooser',tr('Full Power','Tam Güç')+' • '+n,180,H-215,170,48,18,'bt_home'):'')
}
function lifeText(){return user.free>Date.now()?timing(user.free):user.lives+'/5'}
const priceList={700:'114.99',733:'569.99',706:'454.99',707:'114.99',701:'284.99',703:'1139.99',704:'2839.99',705:'5679.99',740:'234.99'};
function price(id){return priceList[id]?'TRY '+priceList[id]:tr('Preview','Önizleme')}
function offerName(id){
 return ({700:'Starter Bundle',733:'Combo VIP',701:'Small Pack',702:'Medium Pack',703:'Large Pack',704:'Super Bundle',705:'Mega Bundle',706:tr('No Ads','Reklamsız'),740:tr('Revive Offer!','Devam Paketi'),739:tr('More Lives','Can Paketi')})[id]||'+'+pack(id).benefit
}
function offerArt(id){return ({700:'ic_starter_bundle',701:'ic_super_bundler',702:'ic_royal_bundle',703:'ic_giant_bundle',704:'ic_king_bundle',705:'ic_luxury_bundle',706:'icon_ads',733:'COMBO',739:'Iocn_heard',740:'gold_win'})[id]||'gold'}
function timedHeart(x,y,w){
 return img('Iocn_heard',x,y,w)+img('icon_number_Infinity',x,y,w*.45,w*.24)
}
function durationText(seconds){
 return seconds>=3600?seconds/3600+tr('h',' sa'):seconds/60+tr('m',' dk')
}
function toolGift(p,i,x,y,size=33){
 let n=p.boosterDatas?.find(b=>b.id===ids[i])?.amount??p[['magnet','hammer','drill','broom'][i]];
 return img(tools[i],x,y,size)+label('×'+n,x+size*.32,y+size*.31,34,17,13,'','text quantity')
}
function bundle(p,h){
 let vip=p.packID===733,compact=h<155,base=vip?h-85:11,
     step=vip?35:Math.min(43,(h-72)/2),left=vip?48:192,tx=vip?105:249;
 let gifts=box(left,base+step,55,step*2,'gift')+box(tx+21,base+step,88,step*2,'gift')+
  img(vip?'gold_win':'icon_gold',left,base+step*.38,31,25)+label((vip?'':'+')+p.benefit,left,base+step*.78,68,17,13)+
  timedHeart(left-4,base+step*1.39,28)+label(durationText(p.healthTime||p.infLive),left+11,base+step*1.74,46,17,14)+
  tools.map((_,i)=>toolGift(p,i,tx+i%2*42,base+step*(.45+Math.floor(i/2)),Math.min(33,step-4))).join('');
 let art=vip?
  img('box_combo_2',254,h/2,164,h)+img('COMBO',91,compact?21:24,143,25)+
  label(tr('Removes full-screen ads','Tam ekran reklamları kaldırır'),94,compact?41:51,172,16,12)+
  img('icon_ads',258,(h-65)/2,104,h-73):
  img(offerArt(p.packID),83,(h-52)/2+3,144,h-62)+label(offerName(p.packID),92,h-33,174,35,21);
 let sale=p.discount?box(vip?224:128,vip?h-65:29,62,21,'text','−'+p.discount+'%','background:#fb35aa;border-radius:12px;font-size:14px;-webkit-text-stroke:1px;box-shadow:0 2px 1px #a10f61'):'';
 return art+gifts+sale
}
function offers(more,modal=false){
 let rows=more?[700,733,701,702,703,704,705,706,707,708,709,710,711,712]:[700,733,706,707];
 // Reserve the dock first. Compact the gaps before reducing the card artwork.
 let top=modal?120:75,bottom=modal?42:90,available=H-top-bottom;
 let tight=!more&&available<621,gap=tight?8:12,split=tight?14:30,small=tight?68:72,tail=tight?68:73;
 let height=tight?Math.min(162,Math.floor((available-14-3*gap-split-small*2-tail-4)/2)):162;
 if(modal&&!more){height=Math.min(height,150);gap=Math.min(gap,10);split=Math.min(split,18)}
 let y=14;
 let content=rows.map(id=>{
  let big=id<=705||id===733,p=pack(id),h=big?height:small;
  let key=({700:'box_starter_Bundle',733:'box_combo',701:'box_Royal_Bundle',702:'box_Luxury_Bundle',703:'box_giant_bundle',704:'box_King_Bundle',705:'box_super_Bundle',706:'box_ads'})[id]||'box_gold';
  let inside=(big||id===706?half(key,big?93:56,big?31:19):'')+
   (big?bundle(p,h):img(offerArt(id),40,h/2,62,h-12)+label(offerName(id),121,h/2,108,37,19))+
   box(big?251:264,big?h-35:h/2,132,46,'face',half('BT_green_shop',42,15)+price(id),'font-size:14px');
  let line=box(180,y+h/2,339,h,'offer',inside,'background-color:'+(big?'#4536b6':'#ffe7b6'),'pack'+id);
  y+=h+(id===733||id===705?split:gap);return line
 }).join('');
 if(!more)content+=box(180,y+tail/2,211,tail,'face',half('box_more',55,18)+tr('More offers!','Tüm teklifler')+raw('BT_more','height:43px;margin-left:4px'),'font-size:21px','more');
 return '<div class="scroll" style="left:0;width:360px;top:'+top+'px;bottom:'+(modal?42:76)+'px"><div style="height:'+(y+(more?10:tail+4))+'px;position:relative">'+content+'</div></div>'
}
function reviveOffer(id){
 let p=pack(id),time=p.healthTime,center=time?73:88;
 return box(180,592,340,184,'reviveOffer',
  box(106,23,201,46,'',offerName(id),'background:#ffbf17;color:#84370a;border-radius:0 0 16px 0;font-size:22px')+
  (id===740?box(12,8,56,56,'text',img('baner_offer',28,28,56,56,'','z-index:-1')+'60%<br>off','font-size:14px;rotate:-19deg'):'')+
  box(50,103,75,104,'gift')+box(138,103,85,104,'gift')+
  img('gold_win',49,center,48,39)+label('+'+p.benefit,50,center+19,68,22,17)+
  (time?timedHeart(49,127,36)+label(durationText(time),61,142,54,19,16):'')+
  [0,2,1,3].map((i,j)=>toolGift(p,i,114+j%2*42,76+Math.floor(j/2)*48,34)).join('')+
  label(time?tr('Revive to get more rewards!','Devam et, daha çok ödül kazan!'):tr('Refill your lives!','Canlarını doldur!'),252,73,134,79,18)+
  btn('pack'+id,price(id),252,129,129,51,16,'BT_green_shop'),
  'background-image:url('+A.flower_patten+');background-size:48px')
}
function journey(){
 let y=64,focus=0,card='',marker=0,postFocus=false;
 for(let row of DATA.journey.slice().reverse()){
  let {levelIndex:n,milestoneType:post,milestoneSpriteIndex:i,prizeData:p}=row,open=user.max>=n,c=y+(post?146:75);
  card+=img('img_jorney_island_'+(1+n%10),n%3?32:318,c,223,181,'','opacity:.64');
  if(post)card+=box(180,c,228,216,'postcard',
   box(114,86,214,158,'','','border-radius:15px;background:url('+A[places[i]]+') center 48%/cover;'+(open?'':'filter:brightness(.42)'))+
   label(['Sunny Garden','Cozy Living Room','Sweet Feast','Cozy Kitchen'][i],114,182,224,24,20,'','plain')+
   label(levelName(n),114,202,212,20,13,'','plain')+
   box(-17,37,41,33,'',half(open?'pnl_jorney_progress_used_bg':'pnl_jorney_progress_use_bg',43,14)+img(open?'icon_tick':'lock',18,16,26)),'','milestone'+n);
  else card+=box(180,c,240,68,'',
   half(open?'pnl_jorney_progress_award_lock_claimed':'pnl_jorney_progress_award_lock',62,22)+
   label(tr('Level','Bölüm'),51,23,80,20,15,'color:#596796','plain')+label(n,51,43,74,23,20,'','plain')+
   box(120,34,46,68,open?'rail active':'rail')+
   (user.prizes[n]?img('icon_tick',191,32,39):[9,10].includes(p.itemID)?timedHeart(188,32,41):img(rewardIcon(p),188,31,38))+
   label(rewardText(p),205,47,60,24,15),'','milestone'+n);
  if(open&&!focus){focus=c;postFocus=post;marker=c-(post?162:67)}
  y+=post?283:149
 }
 let end=y-28;
 card=box(180,end/2,46,end,'rail')+box(180,(marker+end)/2,36,end-marker,'earned')+card+
  img('driver',180,marker,54)+box(229,marker,42,27,'plain',raw('pnl_jorney_progress_level','position:absolute;inset:0;width:100%;height:100%;z-index:-1')+user.max,'font-size:14px;padding-left:7px');
 let target=postFocus?H-218:H*.56;
 return '<div class="scroll" data-focus="'+(focus+75-target)+'" style="top:75px;bottom:75px;width:100%"><div style="height:'+(end+35)+'px;position:relative">'+card+'</div></div>'
}
function rewardIcon(p){return ({0:'icon_gold',9:'Iocn_heard',10:'Iocn_heard',7:'Hand',3:'Magnet',2:'Switch',30:'Vacuum_PlaceHolder'})[p.itemID]}
function rewardText(p){return [9,10].includes(p.itemID)?durationText(p.number):'+'+p.number}
function pageHTML(id){
 if(id==='home')return home();
 let map=id==='journey';
 return box(180,H/2,360,H,'','',map?'background:#046da0':'background:#303278')+(map?journey():offers(id==='more'))
}
function confetti(){
 return Array.from({length:27},(_,i)=>img('confetti',(i*103)%365,-5,22+i%4*6,22+i%4*6,'','animation:fall '+(2.4+i%5*.32)+'s '+(-i*.217)+'s linear infinite;rotate:'+(i*97)+'deg')).join('')
}
function preview(id,x,y,w,color){
 return box(x,y,w,w,'', '<img style="width:100%" src="'+view.thumb(id,color)+'">')
}
function awardTitle(y){
 const cuts=[0,18.7,32.3,41.5,51.2,64.1,76,85,100];
 return box(180,y,255,68,'award',cuts.slice(1).map((end,i)=>raw('perfectTitle',
  'position:absolute;width:100%;height:100%;clip-path:inset(0 '+(100-end)+'% 0 '+cuts[i]+'%);transform-origin:'+((end+cuts[i])/2)+'% 50%;animation:letter .31s '+(.07+i*.068)+'s both')).join(''))
}
function brand(y,css=''){
 return box(180,y,322,145,'brand','<b>KÜP</b><strong>NAKLİYAT</strong>',css)
}
function medal(next,percent,y){
 if(!next)return img('driver',180,y+21,166,166,'pop')+img('icon_tick',242,y+85,53);
 const key=features[next][0],edge=Math.sqrt(2*Math.min(percent,100-percent)/100)*100;
 const cut=percent<=50?'polygon(0 0,'+edge+'% 0,'+edge+'% 0,0 '+edge+'%,0 '+edge+'%)':'polygon(0 0,100% 0,100% '+(100-edge)+'%,'+(100-edge)+'% 100%,0 100%)';
 return img(key,180,y,119,125,'','filter:brightness(.045)')+
  img(key,180,y,119,125,'diagonal','clip-path:'+cut)+
  label(tr('Unlocked','Açıldı'),180,y+95,232,30,20)+box(180,y+121,244,25,'bar text','<em style="width:'+percent+'%"></em>'+percent+'%','font-size:14px')
}
function modalHTML(id){
 const d=D/2,card=(title,top=235,h=362,close='back')=>box(180,top+h/2,326,h,'tray')+label(title,180,top+31,280,48,27)+
 box(180,top+62+(h-79)/2,305,h-79,'paper')+(close?closeAt(322,top+8,close):''),
 green=(act,name,y)=>btn(act,name,180,y,203,64,25),
 help=tr('Match the bottom cubes. Each truck needs its own bay. If all bays fill and no truck can load, you’re stuck!','En alttaki küpleri eşleştir. Her kamyon bir yer kaplar. Tüm yerler dolup yükleme durursa sıkışırsın!'),
 choices=(cost,y)=>btn('pay',raw('icon_gold')+cost,104,y,141,66,23)+btn('free',raw('adSlate')+tr('Free','Ücretsiz'),255,y,141,66,20,'bt_ads'),
 text=(s,y,w=268,size=17)=>label(s,180,y,w,60,size,'','plain'),
 light=y=>img('light_startlevel',180,y,400,400,'ray')+img('winGlow',180,y,270,270),
 detail=tr('Your progress is stored on this device. All offers and rewards are offline previews. No payment or external advertising.','İlerlemen bu cihazda saklanır. Teklifler ve ödüller çevrimdışı önizlemedir. Ödeme alınmaz ve dış reklam açılmaz.');
 let s='',veil=true;
 switch(id){
 case 'splash':s=box(180,H/2,360,H,'cover',brand(134)+label(tr('Loading…','Yükleniyor…'),180,H-76,235,36,21)+box(180,H-44,245,18,'bar','<em style="width:100%;animation-duration:.57s"></em>'),bg('garden','background-size:cover'));break;
 case 'retarget':s=card(tr('Continue?','Devam?'),211,384,'decline')+img('Hand',180,344,81,81,'breathe')+text(tr('Your move is saved. Pick a truck to use it.','Hakkın saklı. Kullanmak için bir kamyon seç.'),438,255,19)+green('resumeAim',tr('Pick truck','Kamyon seç'),533);break;
 case 'privacy':
  s=box(180,423+d,314,177,'',label(tr('Küp Nakliyat saves progress locally. Review our privacy notice to learn what stays on this device.','Küp Nakliyat ilerlemeni bu cihazda saklar. Ayrıntılar için gizlilik bildirimini incele.'),156,53,268,82,15,'text-align:left;color:#1c1c26','')+
  box(199,97,180,35,'',tr('Privacy Policy','Gizlilik Bildirimi'),'font-size:15px;text-decoration:underline;color:#334880','info')+box(252,149,113,52,'',go(),'font-size:15px;color:#2a417b','accept'),'background:#f1f0f9;border-radius:27px');break;
 case 'pause':case 'settings':{
  let game=id==='pause';
  s=box(180,60,360,120,'header')+label(game?tr('Pause','Duraklatıldı'):tr('Settings','Ayarlar'),180,86,286,53,34)+closeAt(323,85)+
  box(180,179,302,86,'box')+['music','sound','haptic'].map((key,i)=>btn(key,raw(['ic_music','ic_sound','ic_phone'][i]),88+92*i,177,65,65,19,user[key]?'bt_setting':'bt_quit',user[key]?'':'dim')).join('')+
  box(180,349,302,230,'box')+btn(game?'info':'language',raw(game?'ic_chat':'Layer_702')+(game?tr('Help & Support','Yardım ve Destek'):tr('Language','Dil')),180,282,262,68,22,'bt_setting')+
  btn(game?'leave':'info',raw(game?'icon_home':'ic_chat')+(game?tr('Home','Ana Sayfa'):tr('Help & Support','Yardım ve Destek')),180,362,262,68,22,game?'bt_home':'bt_setting')+
  box(180,431,234,49,'text','Ver. 1.0<br>ID: KN-2048  ▣','font-size:15px;-webkit-text-stroke:1px','copy')+
  (!game?btn('power',sandbox?tr('Campaign','Kampanya'):tr('Full Power','Tam Güç'),180,521,245,58,23,'bt_home'):'');break}
 case 'info':s=card(tr('Information','Bilgi'),233,396)+text(infoText|| (stack.includes('privacy')?detail:help),409,258,18)+green('back',go(),567);break;
 case 'toolUnlock':case 'unlock':{
  let b=id==='toolUnlock',f=features[r.n]||features[6];
  s=img(b?'image_text':'Item-Unlocked',180,150+d,242,109,'pop')+light(356+d)+
  (b?img(tools[aim],180,360+d,135):[50,90].includes(r.n)?preview(r.n===50?'rotorRig':'shutter',180,360+d,154):img(f[0],180,360+d,128))+
  box(180,360+d,185,180,'','','','reveal')+(!b&&r.n===6?img('hand_2',239,416+d,62,85,'hand'):'')+
  label(b?names()[aim]:tr(f[1],f[2]),180,511+d,345,60,30,'color:#54caff')+label(b?advice()[aim]:tr(f[3],f[4]),180,582+d,305,64,21)+green(b?'tryTool':'nextIntro',go(),665+d);break}
 case 'hard':s=box(180,382+d,360,112,'header text',raw('icon_skull','height:64px')+tr(r.data.mark===3?'Super Hard':'Hard Level',r.data.mark===3?'Çok Zor':'Zor Bölüm'),'font-size:31px;background:#c33456','nextIntro');break;
 case 'results':case 'payout':{
  let pending=user.pending||{n:r.n,reward:40},n=pending.n,keys=Object.keys(features).map(Number),before=keys.filter(k=>k<=n).pop()||1,next=keys.find(k=>k>n),percent=next?Math.round(100*(n-before+1)/(next-before)):100;
  s=confetti()+wallet(67,80,user.gold-pending.reward)+awardTitle(142+d*.37)+light(282+d)+
  medal(next,percent,282+d)+
  label(tr('Rewards','Ödüller'),180,448+d,255,36,27)+img('gold_win',180,510+d,118,98,'breathe winnings')+label('+'+pending.reward,216,539+d,123,42,26,'','text amount')+green('collect',go(),645+d);break}
 case 'finish':s=confetti()+label(tr('Journey Complete!','Yolculuk Tamam!'),180,121+d,330,56,31)+box(180,324+d,228,339,'paper','',bg('kitchen','background-size:cover'))+img('icon_tick',284,472+d,62)+green('play',tr('Replay','Tekrar'),545+d)+btn('home',tr('Home','Ana Sayfa'),180,628+d,203,65,26,'bt_home');break;
 case 'speed':case 'buy':case 'slot':{
  let speed=id==='speed',slot=id==='slot';
  s=wallet()+card(speed?tr('×2 Speed','×2 Hız'):slot?tr('Extra Bay','Ek Yer'):names()[aim],233,375)+
  img(speed?'speedPose':slot?'ic_plusslot':tools[aim],180,382,speed?232:105,speed?138:105)+
  text(speed?tr('18 min with coins • 6 min free','Altınla 18 dk • Ücretsiz 6 dk'):slot?tr('Add one loading bay.','Bir yükleme yeri ekle.'):tr('Stock','Stok')+'  '+user.stock[aim]+'  +1',470,278,16)+choices(speed?1800:slot?900:prices[aim],543);break}
 case 'revive':case 'lives':{
  let stuck=id==='revive',idPack=stuck?740:739,kind=stuck?r.assistance():0;
  s=wallet()+box(180,338,360,275,'header')+label(stuck?tr('Continue?','Devam?'):tr('More Lives','Daha Fazla Can'),180,228,288,45,32)+
  box(180,321,360,139,'paper','','border-radius:0;border:none')+img(stuck?(kind===4?'ic_plusslot':kind===-1?'icon_lock':'Hand'):'Iocn_heard',180,302,90,82,'breathe')+
  text(stuck?(kind===4?tr('Open an extra bay','Ek yer aç'):kind===5?tr('Return a truck to the queue','Bir kamyonu sıraya geri gönder'):kind===-1?tr('Clear the blocked lane','Kapalı sırayı aç'):tr('Move a truck to a spare bay','Bir kamyonu yedeğe al')):lifeText()+(user.regen?'   +1  '+timing(user.regen):''),364)+closeAt(326,211,stuck?'decline':'back')+
  (stuck&&r.lesson()?green('lesson',tr('Free glove','Ücretsiz eldiven'),441)+label(tr('Choose a waiting truck to free its bay.','Boş yer açmak için bekleyen bir kamyon seç.'),180,534,286,58,18):
   stuck&&r.sameJam()?green('carryover',tr('Keep going','Devam et'),441)+(kind===5&&r.limit===5?btn('slot',tr('Extra Bay','Ek Yer'),180,540,178,57,20,'bt_home'):''):
    choices(stuck?900*(1+r.revives):900,stuck?441:457)+
    (kind===5&&r.limit===5?btn('slot',tr('Extra Bay','Ek Yer'),180,540,178,57,20,'bt_home'):reviveOffer(idPack)));break}
 case 'quit':case 'failed':{
  let fail=id==='failed';s=(fail?wallet():'')+card(fail?tr('Level Failed','Bölüm Başarısız'):tr('Quit Level?','Çıkılsın mı?'),241,362,fail?'home':'back')+
  img('icon_Quit_head',180,373,99,92)+img('icon_info',270,371,36,36,'','','info')+text(user.free>Date.now()?tr('Unlimited lives','Sınırsız can'):fail?lifeText():tr('You will lose a life.','Bir can kaybedersin.'),460)+
  btn(fail?'play':'quitNow',fail?tr('Retry','Tekrar Dene'):tr('Leave','Çık'),180,535,210,69,26,fail?'bt_claim':'bt_quit');break}
 case 'ad':s=box(180,H/2,360,H,'','','background:black')+img('ic_sound',26,74,33,33,user.sound?'':'dim','','sound')+closeAt(324,74)+
  label(tr('Offline reward preview','Yerel ödül önizlemesi'),180,134,323,33,18)+box(180,405+d,360,208,'',img('speedPose',180,102,257,183,'breathe'),'background:linear-gradient(120deg,#13d3cf,#9dffff)')+
  btn('complete',tr('Collect reward','Ödülü al'),180,H-48,263,64,23);break;
 case 'shopModal':s=box(180,H/2,360,H-79,'tray','','background:#303278')+offers(expanded,true)+box(180,87,360,72,'header text',tr('Shop','Mağaza'),'font-size:30px;'+(stress||user.gold>999999?'padding-left:24px':''))+wallet(61,88,user.gold,'')+closeAt(327,99);break;
 case 'purchase':case 'starter':case 'noAds':{
  let idp=id==='noAds'?706:id==='starter'?700:offer,p=pack(idp),extra=p.healthTime||p.infLive||0;
  s=card(offerName(idp),id==='purchase'?232:180,id==='purchase'?343:492,id==='purchase'?'':'back')+img(offerArt(idp),180,342,146,86)+
  text('+'+p.benefit+'  '+tr('coins','altın')+(extra?' • '+extra/60+' min':'')+(p.boosterDatas||p.infLive?' • 4 × '+(p.boosterDatas?.[0].amount||2):''),400)+
  text(tr('Local preview only • No charge','Yerel önizleme • Ücret alınmaz'),440,296,15)+
  (id==='purchase'?btn('back',tr('Cancel','İptal'),98,502,124,58,20,'bt_quit')+btn('confirm',price(idp),249,502,144,58,18):green('pack'+idp,price(idp),613));break}
 case 'claim':s=label(tr('Rewards','Ödüller'),180,182,300,62,36)+light(370)+img(chosen?rewardIcon(chosen.prizeData):offerArt(offer),180,365,172,143,'breathe')+
  label(chosen?rewardText(chosen.prizeData):'+'+pack(offer).benefit,180,477,210,48,32)+green('take',go(),605);break;
 case 'profile':s=card(tr('Profile','Profil'),161,443)+portrait(180,304,109,'avatar')+box(180,387,246,46,'plain',esc(stress?'Çağrı ŞİMŞEK Özüç':user.name)+raw('icon_edit','height:28px;margin-left:10px'),'font-size:18px','name')+text(levelName(user.max),461)+text(tr('Wins','Zaferler')+'   '+Object.keys(user.wins).length,512);break;
 case 'avatar':{
  let list=frameTab?[1,2,4,7]:['av_1','driver',...Array.from({length:11},(_,i)=>'av_'+(i+2))];
  s=card(tr('Edit Profile','Profili Düzenle'),150,546)+portrait(180,227,60,'name',draft.avatar,draft.frame)+img('icon_edit',254,226,31,31,'','','name')+
  ['avatarTab','frameTab'].map((a,i)=>btn(a,i?tr('Frame','Çerçeve'):tr('Avatar','Portre'),115+130*i,281,127,42,17,!!i===frameTab?'bt_home':'bt_claim')).join('')+
  '<div class="scroll" style="top:307px;height:286px;width:100%"><div style="height:'+Math.ceil(list.length/3)*91+'px">'+list.map((v,i)=>{
   let x=85+95*(i%3),y=44+91*Math.floor(i/3),lock=lockedAvatar(i);
   return portrait(x,y,75,'change'+v,frameTab?draft.avatar:v,frameTab?v:draft.frame)+(lock?img('lock',x,y,31):v===(frameTab?draft.frame:draft.avatar)?img('icon_tick',x+31,y+26,26):'')
  }).join('')+'</div></div>'+green('saveAvatar',tr('Save','Kaydet'),642);break}
 case 'name':s=card(tr('Name','İsim'),264,281)+'<input id="nameInput" style="top:337px" maxlength="16" value="'+esc(user.name)+'">'+green('saveName',tr('Save','Kaydet'),489);break;
 case 'language':s=card(tr('Language','Dil'),156,534)+['English','Türkçe'].map((l,i)=>btn('lang'+i,l+(lang===i?'  ✓':''),180,278+i*84,233,65,23,i===lang?'bt_claim':'bt_home')).join('')+green('saveLang',go(),631);break;
 case 'chooser':s=card(tr('Full Power','Tam Güç'),115,561)+'<div class="scroll" style="top:198px;height:430px;width:100%"><div style="height:1140px">'+Array.from({length:100},(_,i)=>btn('level'+(i+1),i+1,65+i%5*57,33+Math.floor(i/5)*56,52,48,17,user.n===i+1?'bt_home':'bt_claim')).join('')+'</div></div>';break;
 }
 return (veil?'<div class="veil"></div>':'')+'<div class="panel">'+s+'</div>'
}
