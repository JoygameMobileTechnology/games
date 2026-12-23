const stage=document.getElementById('stage');
let ctx=stage.getContext('2d',{alpha:false});
const art={},colors={R:'#f32834',B:'#1461ff',Y:'#f2a500',G:'#1fae46',P:'#9b3cf0',K:'#ff4fa3',O:'#ff6d12',S:'#2fa6fb'},letters='-RBYGPKOS';
const ink='#101b29',cocoa='#75330d',cream='#fffbf5',sky='#1eaaf8',coral='#fa6b5e';
const ease=t=>1-(1-clamp(t))**3,smooth=t=>clamp(t)**2*(3-2*clamp(t)),spring=t=>1+2.6*(clamp(t)-1)**3+1.6*(clamp(t)-1)**2;
function layer(x,y,s,alpha,fn,angle=0){
 if(s<=0||alpha<=0)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(s,s);ctx.translate(-x,-y);ctx.globalAlpha*=clamp(alpha);fn();ctx.restore()
}
function shadow(fn,dy=6,blur=7,color='#63381242',dx=2){
 ctx.save();ctx.shadowOffsetX=dx;ctx.shadowOffsetY=dy;ctx.shadowBlur=blur;ctx.shadowColor=color;fn();ctx.restore()
}
// Live canvas shadows are the most expensive thing here, so artwork that carries one is
// drawn once into its own bitmap. Each name keeps only its latest variant, which bounds
// memory. fn draws in stage coordinates around (x,y); w and h must include the shadow.
const baked=new Map();
function bake(name,variant,x,y,w,h,fn){
 let hit=baked.get(name);
 if(hit?.variant!==variant){
   const c=hit?.c||document.createElement('canvas'),live=ctx;
   c.width=w;c.height=h;
   ctx=c.getContext('2d');ctx.translate(w/2-x,h/2-y);
   try{fn()}finally{ctx=live}
   baked.set(name,hit={variant,c})
 }
 return hit.c
}
function stamp(name,variant,x,y,w,h,fn){ctx.drawImage(bake(name,variant,x,y,w,h,fn),x-w/2,y-h/2)}
function box(x,y,w,h,r,fill,edge,stroke=3){
 ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,r);ctx.fillStyle=fill;ctx.fill();
 if(edge){ctx.strokeStyle=edge;ctx.lineWidth=stroke;ctx.stroke()}
}
function label(str,x,y,size,color=ink,max=1000,stroke,width=6){
 ctx.save();ctx.font='800 '+size+'px Round';ctx.textBaseline='alphabetic';ctx.textAlign='center';
 const m=ctx.measureText(str);let base=y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
 ctx.lineJoin='round';if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.strokeText(str,x,base,max)}
 ctx.fillStyle=color;ctx.fillText(str,x,base,max);ctx.restore()
}
function region(img,l,t,w,h){
 let c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,-l,-t);return c
}
function sprite(id,x,y,w,h=w){
 const source=art[id];ctx.drawImage(source,x-w/2,y-h/2,w,h)
}
function contour(f){
 let c=document.createElement('canvas');c.width=c.height=352;
 const q=c.getContext('2d'),mask=region(art[f],0,0,256,256),m=mask.getContext('2d');
 for(const [r,col,opacity] of [[35,colors[f],.42],[23,colors[f],1],[10,'#fff',1]]){
   m.globalCompositeOperation='source-in';m.fillStyle=col;m.fillRect(0,0,256,256);
   const ring=region(c,0,0,352,352),z=ring.getContext('2d');z.clearRect(0,0,352,352)
   for(let i=0;i<48;i++){
     let a=i*Math.PI/24;z.drawImage(mask,48+r*Math.cos(a),48+r*Math.sin(a))
   }
   q.globalAlpha=opacity;q.drawImage(ring,0,0);
 }
 return c
}
async function loadArt(){
 const files=['chrome','silk','pails','produce','tools','rail','daylight','cart','wheel','mound','gift','filled','logo','market','picture'];
 await Promise.all(files.map(async id=>{
   let a=new Image();a.src='art/'+id+'.webp';await a.decode();art[id]=a
 }));
 await document.fonts.load('800 56px Round');
 for(let [i,p] of Array.from(letters).entries()){
   art['pot'+p]=region(art.pails,256*i,0,256,208);
   if(i){
     art[p]=region(art.produce,256*(i-1),0,256,256);art['ring'+p]=contour(p);
     art['full'+p]=region(art.filled,320*(i-1),0,320,400)
   }
 }
 art.empty=region(art.pails,2304,0,256,208);
 const chrome={prompt:[0,0,660,302],back:[0,320,132,132],gear:[140,320,132,132]};
 const icons={coin:[327,21,257,251],undo:[627,31,245,222],hint:[904,0,293,276],extra:[1220,36,302,226],reset:[49,285,242,222],lock:[363,283,206,221],tick:[631,300,236,191],close:[916,282,235,228],hand:[1201,279,250,233]};
 for(let [id,r] of Object.entries(chrome))art[id]=region(art.chrome,...r);
 for(let [id,r] of Object.entries(icons))art[id]=region(art.tools,...r)
}
function fruit(f,x,y,w,selected=false,angle=0){
 layer(x,y,1,1,()=>{
   if(selected)sprite('ring'+f,x,y,w*1.375);
   if(selected)sprite(f,x,y,w);
   else{
     // Baked at the 256px source size. The shadow is sized to match a 150px fruit.
     const c=bake('fruit'+f,'',0,0,304,304,()=>shadow(()=>sprite(f,0,0,256),8.5,8.5,'#5033275e',1.7)),k=w*304/256;
     ctx.drawImage(c,x-k/2,y-k/2,k,k)
   }
 },angle)
}
function control(id,x,y,fn){layer(x,y,game.press===id?.95:1,1,fn)}
// Flat rounded rectangle, white border, thin darker lip along the bottom.
const tones={blue:['#1f97ff','#0a7be4','white'],red:['#fb6458','#e3463d','white'],blush:['#ffe4e1','#f7cdc8','#e8837b'],ivory:['#fff3df','#efdcbd',cocoa]};
function button(id,x,y,w,h,str,tone='blue',size=78){
 const [face,lip,text]=tones[tone];
 control(id,x,y,()=>{
   stamp('button-'+id,[str,tone,size,w,h].join('|'),x,y,w+40,h+40,()=>{
     shadow(()=>box(x,y,w,h,56,'#fff'),6,6,'#6d4a2840',0);
     box(x,y,w-20,h-20,47,lip);box(x,y-5,w-20,h-30,46,face);
     if(text==='white')shadow(()=>label(str,x,y-5,size,text,w*.84),4,1,'#12306355',0);
     else label(str,x,y-5,size,text,w*.84)
   })
 })
}
function head(){
 let g=game;
 if(g.ui==='home')control('settings',gearX(),164,()=>sprite('gear',gearX(),164,132));
 else if(g.ui!=='results'){
   control('pause',98,164,()=>sprite('back',98,164,132));
   label(g.stress?'Bölüm '+g.n:'Level '+g.n,540,162,64,ink,350)
 }
 let balance=g.state.coins;
 if(g.ui==='results')balance-=Math.round((g.a.credit||0)*(1-ease((g.age-3.05)/.6)));
 let num=g.stress?'9,999,999,999':String(balance),wide=num.length>6;
 let width=balanceWidth(),center=1031-width/2;
 stamp('balance',width,center,164,width+20,140,()=>shadow(()=>box(center,164,width,116,58,'#fffbf1'),5,3,'#6e583430',0));
 let size=wide?34:58;
 ctx.font='800 '+size+'px Round';
 let tw=Math.min(width-(wide?87:100),ctx.measureText(num).width),coin=wide?58:78;
 sprite('coin',center-tw/2-5,165,coin);
 label(num,center+coin/2+3,164,size,'#202e3f',tw+1)
}
function prompt(turn){stamp('prompt'+turn,game.stress,540,412,700,340,()=>promptCard(turn))}
function promptCard(turn){
 shadow(()=>sprite('prompt',540,409,660,302),6,5,'#9053252e',0);
 let lines=[
  [['Hold the ','red',' fruit.']],
  [['Connect ','yellow',' to'],['','yellow','!']],
  [['Fill the ','blue',' pail!']],
  [['Match ','red',' to the'],['','red',' pail!']],
  [['Now fill the rest!','','']],
  [['Take your time.','',''],['Look for your next move.','','']]
 ][turn];
 if(game.stress)lines=[['Mavi meyveleri','',''],['doğru kovaya taşı!','','']];
 ctx.font='800 49px Round';
 const fit=Math.min(1,560/Math.max(...lines.map(l=>ctx.measureText(l.join('')).width)));
 for(let [i,line] of lines.entries()){
   const y=435+(i-(lines.length-1)/2)*50;
   ctx.font='800 '+49*fit+'px Round';
   let widths=line.map(t=>ctx.measureText(t).width),x=540-widths.reduce((a,b)=>a+b)/2;
   line.forEach((s,j)=>{
     if(s.trim()){
       ctx.fillStyle=j===1?colors[s[0].toUpperCase()]:cocoa;
       ctx.textBaseline='alphabetic';ctx.textAlign='left';ctx.fillText(s,x,y+17)
     }
     x+=widths[j]
   })
 }
}
const railY=760;
function pail(p,x,bottom,w){ctx.drawImage(art['pot'+p],x-w/2,bottom-w*.8,w,w*.8)}
// Pail heaped with leaves and fruit. x is the middle, bottom the base, w the pail width.
function filled(p,x,bottom,w){const k=w/238;ctx.drawImage(art['full'+p],x-160*k,bottom-394*k,320*k,400*k)}
// Shelf spacing by order size. Ten or more pails also get the progress bar.
function slots(n){
 const pitch=n>10?1000/n-3:n===10?95:n===9?104:n===8?108:113;
 return {pitch,w:pitch*n+(n<8?60:n===8?34:n===9?40:51),pail:n>10?56:n===10?64:70,empty:n>10?56:64}
}
function slot(i,n){return 540+(i-(n-1)/2)*slots(n).pitch}
function track(x,y,w,h,t){
 box(x,y,w,h,h/2,'#c98d3f','#fff4dc',6);
 if(t>0)box(x-w/2+4+Math.max(h-8,(w-8)*t)/2,y,Math.max(h-8,(w-8)*t),h-8,(h-8)/2,'#ffcf1f');
 for(const u of [.25,.5,.75]){ctx.fillStyle='#9c6527';ctx.fillRect(x-w/2+w*u-1.5,y-h/2+4,3,h-8)}
}
function tab(x,top,bottom,w,fill,flare=26){
 ctx.beginPath();ctx.moveTo(x-w/2-flare,bottom);ctx.quadraticCurveTo(x-w/2,bottom,x-w/2+6,top+26);ctx.quadraticCurveTo(x-w/2+10,top,x-w/2+38,top);
 ctx.lineTo(x+w/2-38,top);ctx.quadraticCurveTo(x+w/2-10,top,x+w/2-6,top+26);ctx.quadraticCurveTo(x+w/2,bottom,x+w/2+flare,bottom);ctx.closePath();ctx.fillStyle=fill;ctx.fill()
}
// Two bitmaps, because the highlight pulse is drawn between the panel and its contents.
function progress(b){
 const n=game.order.target,{w,pail}=slots(n),k=b.shelf.length;
 const pulse=Math.sin(clamp((game.time-game.pulse)/.35)*Math.PI);
 stamp('shelf-panel',n,540,440,1080,360,()=>shelfPanel(n,w));
 if(pulse>0){
   ctx.beginPath();ctx.roundRect(540-w/2+9,397,w-18,124,[23,23,0,0]);
   ctx.strokeStyle='rgba(255,199,40,'+pulse+')';ctx.lineWidth=7;ctx.stroke()
 }
 stamp('shelf-items',n+b.shelf,540,440,1080,360,()=>shelfItems(b.shelf,n,w));
 if(k)filled(b.shelf[k-1],slot(k-1,n),520,pail*(1+.16*pulse))
}
function shelfPanel(n,w){
 const edge='#fbe4c2';
 shadow(()=>{
   tab(540,n>=10?326:317,394,n>=10?470:176,edge);
   ctx.beginPath();ctx.roundRect(540-w/2,388,w,136,[30,30,6,6]);ctx.fillStyle=edge;ctx.fill()
 },4,5,'#7a512422');
 ctx.beginPath();ctx.roundRect(540-w/2+9,397,w-18,124,[23,23,0,0]);ctx.fillStyle='#efe9d4';ctx.fill()
}
function shelfItems(shelf,n,w){
 const k=shelf.length,{pail,empty}=slots(n);
 if(n>=10){
   label('Harvest',540,300,39,cocoa);track(540,360,404,33,k/n);
   shadow(()=>{ctx.beginPath();ctx.roundRect(449,532,182,58,[0,0,20,20]);ctx.fillStyle='#fbe4c2';ctx.fill()},3,4,'#7a512426')
 }
 label(k+'/'+n,540,n>=10?564:356,n>=10?41:46,cocoa);
 // Thin wooden lip, slightly wider than the panel.
 shadow(()=>box(540,529,w+26,20,7,'#dca866'),5,5,'#67320030');box(540,525,w+26,13,6,'#ffe2b4');
 for(let i=0;i<n;i++){
   const x=slot(i,n);
   if(i<k-1)filled(shelf[i],x,520,pail);
   else if(i>=k)shadow(()=>ctx.drawImage(art.empty,x-empty/2,520-empty*.8125,empty,empty*.8125),2,3,'#6b52302e')
 }
}
function tools(){
 const g=game;
 toolX.forEach((x,i)=>{
   const y=2035;
   const face=[g.n===1,g.usable(i),g.isFree(i),g.stock(i)].join();
   control('tool'+i,x,y,()=>stamp('tool'+i,face,x,y+10,320,260,()=>{
     if(i===3){
       shadow(()=>sprite('reset',x,y,164,157),6);
       box(x+72,y+68,142,62,31,'#ff7a32','#fff8ec',4);label('Reset',x+72,y+67,38,'#fff');return
     }
     let lock=g.n===1,active=g.usable(i);
     shadow(()=>box(x,y,170,177,52,lock?'#ebe9e3':'#fffbf4','#fffcf5',5),6,6,'#57442e30');
     if(lock){sprite('lock',x,y-20,74,80);label('Lv. 2',x,y+47,32,'#6c8299');return}
     layer(x,y,1,active?1:.43,()=>sprite(['undo','hint','extra'][i],x,y-6,i===2?137:117,i===2?102:118));
     const free=g.isFree(i);
     const bx=x+(free?66:62),empty=!g.stock(i);
     box(bx,y+69,free?128:66,64,32,!active?'#9aafbf':free||empty?'#26c44d':sky,'#fff',4);
     if(empty){ctx.fillStyle='#fff';ctx.fillRect(bx-15,y+65,30,8);ctx.fillRect(bx-4,y+54,8,30)}
     else label(free?'FREE':String(g.stock(i)),bx,y+68,free?34:41,'white')
   }))
 })
}
function recovery(){
 const g=game,u=clamp((g.time-g.stallTime)/.21);
 const jolt=clamp((g.time-g.nudge)/.35);
 layer(540,1840,.93+.07*spring(u)+.05*Math.sin(jolt*Math.PI),g.stall?u:1-u,()=>{
   box(540,1835,790,146,36,'#fff4f1',coral,8);
   label(g.stress?'Uygun hamle kalmadı':'No Available Moves',540,1807,49,coral,718);
   label(g.stress?'Geri al, şerit ekle veya sıfırla':'Use a booster to continue or reset',540,1866,39,'#4a5568',730)
 })
}
function cue(x,g,hover){
 const w=g.pitch*.92,h=g.tip+66-792;
 const c=bake('cue'+!!hover,w+'|'+h,0,0,Math.ceil(w)+40,Math.ceil(h)+40,()=>
   shadow(()=>box(0,0,w,h,w/2,hover?'#ffeb82de':'#c3f6bde8','#f9fff7',4),0,9,'#acffa9',0));
 ctx.drawImage(c,x-c.width/2,792+h/2-c.height/2);
 sprite('tick',x,g.tip+117,56,45)
}
// The straight ribbon is baked with its shadow. A bend shears that bitmap in strips cut on
// whole pixels, so the strips meet without seams and no shadow is blurred per frame.
const ribbonTop=730,ribbonW=96;
function ribbon(p,x,g,bow){
 const h=g.tip+30-ribbonTop,mid=ribbonTop+h/2;
 const c=bake('ribbon'+p,g.tip,0,mid,ribbonW,h,()=>straightRibbon(p,g)),left=x-ribbonW/2;
 if(!bow){ctx.drawImage(c,left,ribbonTop);return}
 const from=798-ribbonTop,to=g.tip-13-ribbonTop,parts=35;
 ctx.drawImage(c,0,0,ribbonW,from,left,ribbonTop,ribbonW,from);
 for(let j=0;j<parts;j++){
   const t=j/parts,u=(j+1)/parts,a=Math.round(mix(from,to,t)),b=Math.round(mix(from,to,u));
   ctx.save();ctx.translate(left+bow*t*t,ribbonTop+a);ctx.transform(1,0,bow*(u*u-t*t)/(b-a),1,0,0);
   ctx.drawImage(c,0,a,ribbonW,b-a,0,0,ribbonW,b-a);ctx.restore()
 }
 ctx.drawImage(c,0,to,ribbonW,h-to,left+bow,ribbonTop+to,ribbonW,h-to)
}
function straightRibbon(p,g){
 const s=letters.indexOf(p)*128+65,height=g.tip-798;
 shadow(()=>{
   ctx.drawImage(art.rail,490,90,100,86,-22,749,44,40);
   ctx.drawImage(art.silk,s-31,6,62,216,-17,752,34,60);
   ctx.drawImage(art.silk,s-23,222,46,449,-7.5,798,15,height-12);
   ctx.drawImage(art.silk,s-23,671,46,87,-7.5,g.tip-14,15,18)
 },4,4,'#523b2454',4)
}
function preview(b,g,m){
 const [from,r,to]=m,a=lane(b,from),d=lane(b,to),x=g.x(b.lanes.indexOf(a)),y=g.y(r-1),end=g.x(b.lanes.indexOf(d));
 const t=game.demo%3.4,slide=smooth((t-.64)/1.04),fade=clamp((3.38-t)/.22),blue=game.n===1&&game.a.turn===2;
 fruit(a.s[r-1],x,y,g.w,true);
 if(d.s)fruit(d.s.at(-1),end,g.y(d.s.length-1),g.w,true);
 const fx=mix(x,end,slide),fy=mix(y,g.y(d.s.length),slide)-Math.sin(slide*Math.PI)*32;
 if(t>.64)layer(fx,fy,1,fade*(blue?1:.75)*clamp((t-.64)/.16),()=>{
   for(let j=a.s.length-r;j>=0;j--){
     const u=smooth((t-.64-j*.05)/1.04);
     fruit(a.s[r-1+j],mix(x,end,u),mix(y,g.y(d.s.length),u)+j*g.step-Math.sin(u*Math.PI)*32,g.w,j===0&&blue)
   }
 });
 const hand=clamp((1.97-t)/.36)*clamp(t/.21);
 layer(fx,fy,1-.08*Math.sin(clamp((t-.22)/.39)*Math.PI),hand,()=>{
   const c=bake('hand','',0,0,260,240,()=>shadow(()=>sprite('hand',0,0,215,197),7));
   ctx.drawImage(c,fx+(fx>820?-80:111)-130,fy+91-120)
 })
}
function carried(d,g,t=0,dest=0,row=0){
 const u=ease(t/.21),w=g.w*(1+.19*ease(d.t/.11)*(1-u));
 const pos=d.points.map(({x,y},i)=>({x:mix(x,dest,u),y:mix(y,g.y(row+i),u)}));
 if(pos.length>1){
   ctx.lineCap='round';ctx.beginPath();ctx.moveTo(pos[0].x,pos[0].y);
   for(let p of pos.slice(1))ctx.lineTo(p.x,p.y);
   ctx.lineWidth=14;ctx.strokeStyle=colors[d.suffix[0]];ctx.stroke()
 }
 for(let i=pos.length-1;i>=0;i--){
   const p=pos[i];fruit(d.suffix[i],p.x,p.y,w,u<.68,clamp(Math.abs(d.x-p.x)/500)*.22*Math.sign(d.x-p.x)*(1-u))
 }
}
function glints(x,y,r,t,count=16){
 for(let i=0;i<count;i++){
   const a=i*2.4,d=r*(.42+.58*(i%5)/4)*(1-(1-t)**3),w=(i%3+2)*4;
   let px=x+Math.cos(a)*d,py=y+Math.sin(a)*d+55*t*t;
   layer(px,py,Math.sin(Math.PI*t),1-t*t,()=>{
     ctx.fillStyle=['#fff','#ffcb2b','#fffaf3'][i%3];
     ctx.fillRect(px-w,py-3,w*2,6);ctx.fillRect(px-3,py-w,6,w*2)
   },a+t)
 }
}
function harvest(a,g,x){
 const t=a.t,p=lane(a.old,a.to).p;
 if(t<1.46){
   for(let j=0;j<a.old.cap;j++){
     let u=clamp((t-.64-j*.06)/.5),phase=clamp((t-.18-.26*j/(a.old.cap-1))/.4),bump=Math.sin(phase*Math.PI);
     let fx=x+Math.sin(u*Math.PI)*(j%2?1:-1)*Math.min(110,x*.8,864-x*.45);
     let fy=mix(g.y(j),643,u*u);
     if(u>0&&u<1){
       ctx.beginPath();ctx.moveTo(x,g.y(j));ctx.quadraticCurveTo(fx,fy+80,fx,fy);
       ctx.lineWidth=16*(1-u);ctx.strokeStyle='#fffbd698';ctx.stroke()
     }
     if(u<1)fruit(p,fx,fy,g.w*(1+.23*bump)*(1-u*.82),bump>.3)
   }
   if(t>.37)glints(x,1030,265,clamp((t-.37)/.75));
 }
 if(t>1.14){
   const n=game.order.target,u=smooth((t-1.7)/.68),grow=spring((t-1.14)/.35),px=mix(x,slot(a.old.shelf.length,n),u);
   let base=mix(railY-60*grow,520,u)-110*Math.sin(u*Math.PI),w=mix(g.pail*(1+.32*grow),slots(n).pail,u);
   layer(px,base,1,clamp((t-1.14)/.14),()=>shadow(()=>filled(p,px,base,w),6,8,'#4d32182e'),.08*Math.sin(6*u));
   if(t<2)glints(px,base-150,235,clamp((t-1.22)/.78),24)
 }
}
// Praise sits in the strip between the shelf and the pails so both stay readable.
function praise(a){
 const t=clamp((a.t-.26)/1.29);if(t<=0||t>=1)return;
 const c=colors[lane(a.old,a.to).p],y=606-26*t;
 layer(540,y,spring(t*4.2),1-smooth((t-.76)/.24),()=>{
   const w=bake('praise',a.praise+c,540,0,1080,240,()=>word(a.praise,540,0,104,['#ffffff','#fff3c8'],c,20,16));
   ctx.drawImage(w,0,y-120)
 },-.035)
}
function board(){
 const gm=game,a=gm.animation,drag=gm.drag,harvesting=a?.kind==='harvest';
 const moving=a?.drag&&a.t<.212,old=a?.old||gm.b;
 const b=(moving||harvesting)?old:gm.b, g=geometry(b),newG=geometry(gm.b);
 // Keep the old anchors for the flight, but read the trimmed source from
 // the committed board. The removed receiver alone needs its old lane.
 const contents=harvesting?a.next:b;
 const entry=gm.ui==='deal',t=gm.age;
 const slide=entry?ease((t-.52)/.63):1;
 let shift=harvesting?smooth((a.t-1.35)/.34):a?.kind==='extra'?smooth(a.t/.4):a?.kind==='undo'?smooth(a.t/.19):0;
 const m=!entry&&!drag&&!a&&(gm.guide||gm.hint);
 const showPrompt=(moving||harvesting)&&a.next&&gm.n===1?gm.a.turn<=4:gm.prompt;
 const fold=gm.exit&&gm.modal?.id==='reset'?smooth(gm.exit.t/gm.exit.d):0;
 const hintCard=gm.hint?clamp((gm.time-gm.hintAt)/.18)*clamp((2.9-gm.time+gm.hintAt)/.3):0;
 if(!showPrompt){
   // The last prompt leaves completely before the shelf arrives.
   const since=gm.n===1&&gm.a.turn>=4&&gm.a.free?gm.time-gm.promptOut:9;
   layer(540,450,1,clamp((since-.2)/.22)*ease((t-.24)/.3)*(1-hintCard),()=>progress(harvesting?old:b));
   if(since<.18)layer(540,430,1,1-since/.18,()=>prompt(4));
   if(hintCard)layer(540,410,.94+.06*spring(hintCard),hintCard,()=>prompt(5))
 }else if(!entry){
   const step=(a?.next?gm.a.turn-1:gm.a.turn);
   layer(540,435,.95+.05*spring(gm.demo/.27),a?.next?1-smooth(a.t/.21):1,()=>prompt(step))
 }
 if(!gm.guide&&!(moving&&gm.n===1&&gm.a.turn===4))
   layer(540,2035,.97+.03*spring((t-.4)/.32),ease((t-.4)/.36),tools);
 if(gm.stall||gm.time-gm.stallTime<.22)recovery();
 const lanes=[];
 for(const l of [...old.lanes,...gm.b.lanes.filter(l=>!lane(old,l.id))]){
   const oi=old.lanes.findIndex(v=>v.id===l.id),ni=gm.b.lanes.findIndex(v=>v.id===l.id);
   const gone=ni<0,arrive=oi<0;
   if(gone&&shift>=1||arrive&&shift===0)continue;
   const x=mix(arrive?1200:geometry(old).x(oi),gone?geometry(old).x(oi):newG.x(ni),shift)+1120*(1-slide);
   let bow=entry?g.pitch*(.7*Math.sin(slide*Math.PI)-1.05*Math.sin(Math.PI*clamp((t-.74)/.59))+.21*Math.sin(Math.PI*clamp((t-1.33)/.46))):arrive?-62*Math.sin(Math.PI*shift):0;
   const w=mix(geometry(old).w,newG.w,shift),pw=mix(geometry(old).pail,newG.pail,shift);
   lanes.push({l:lane(contents,l.id)||l,x,bow,w,pw,alpha:gone?1-shift:1})
 }
 for(const {l,x,pw,alpha} of lanes){
   if(harvesting&&l.id===a.to&&a.t>1.16)continue;
   layer(x,730,1,alpha,()=>pail(l.p,x,railY,pw))
 }
 layer(540,765,1,ease(t/.31),()=>ctx.drawImage(art.rail,0,0,1080,80,20,736,1040,59));
 ctx.save();ctx.translate(0,750*fold);ctx.scale(1,1-fold);
 for(const {l,x,bow,alpha} of lanes){
   if(drag?.legal.includes(l.id)||m&&m[2]===l.id)cue(x,g,drag?.hover===l.id);
   layer(x,760,1,alpha,()=>ribbon(l.p,x,g,bow))
 }
 for(const {l,x,bow,w,alpha} of lanes){
   if(harvesting&&l.id===a.to&&!moving)continue;
   const selected=drag||moving&&a.drag,hide=selected&&selected.from===l.id?selected.r:l.s.length;
   for(let j=0;j<hide;j++){
     const y=g.y(j),px=x+bow*((y-798)/(g.tip-798))**2;
     let hit=a?.kind==='settle'&&a.to===l.id&&j>=a.row&&!moving;
     layer(px,y,1,alpha,()=>fruit(l.s[j],px,y,w*(hit?1.035:1),false,-bow/1000))
   }
 }
 if(m)preview(b,g,m);
 if(drag)carried(drag,g);
 if(moving)carried(a.drag,g,a.t,g.x(b.lanes.indexOf(lane(b,a.to))),a.row);
 if(harvesting&&!moving){harvest(a,g,g.x(old.lanes.indexOf(lane(old,a.to))));praise(a)}
 if(a?.kind==='settle'&&!a.next)glints(a.drag.x,a.drag.y,96,clamp(a.t/.23),9);
 ctx.restore()
}
// Chunky lettering: outer white edge, coloured body outline, gradient face.
function word(str,x,y,size,face,edge,w1,w2){
 ctx.save();ctx.font='800 '+size+'px Round';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
 ctx.shadowColor='#5a3a1a38';ctx.shadowBlur=8;ctx.shadowOffsetY=8;
 ctx.lineWidth=w1+w2;ctx.strokeStyle='#fff';ctx.strokeText(str,x,y);ctx.shadowColor='transparent';
 ctx.lineWidth=w1;ctx.strokeStyle=edge;ctx.strokeText(str,x,y);
 const q=ctx.createLinearGradient(0,y-size*.4,0,y+size*.4);q.addColorStop(0,face[0]);q.addColorStop(1,face[1]);ctx.fillStyle=q;ctx.fillText(str,x,y);ctx.restore()
}
function archTitle(str,y,size){
 ctx.save();ctx.font='800 '+size+'px Round';ctx.lineJoin='round';ctx.textAlign='center';ctx.textBaseline='middle';
 let widths=Array.from(str,c=>ctx.measureText(c).width),total=widths.reduce((a,b)=>a+b),k=Math.min(1,850/total);
 let glyphs=[],x=-total/2;
 for(let [i,c] of Array.from(str).entries()){glyphs.push([c,(x+widths[i]/2)*k]);x+=widths[i]}
 for(const pass of ['base','white','blue','face'])for(const [c,gx] of glyphs){
   const u=gx/470;ctx.save();ctx.translate(540+gx,y+52*u*u);ctx.rotate(u*.2);ctx.scale(k,k);
   if(pass==='base'){ctx.lineWidth=46;ctx.strokeStyle='#0f59bb';ctx.strokeText(c,0,13)}
   else if(pass==='white'){ctx.lineWidth=52;ctx.strokeStyle='#fff';ctx.strokeText(c,0,0)}
   else if(pass==='blue'){ctx.lineWidth=30;ctx.strokeStyle='#1f7ef2';ctx.strokeText(c,0,3)}
   else{const q=ctx.createLinearGradient(0,-size*.4,0,size*.42);q.addColorStop(.35,'#ffffff');q.addColorStop(1,'#cfe6ff');ctx.fillStyle=q;ctx.fillText(c,0,0)}
   ctx.restore()
 }
 ctx.restore()
}
function toggle(id,y,name,note,on){
 control(id,540,y,()=>stamp('toggle-'+id,name+on,540,y,800,216,()=>{
   shadow(()=>box(540,y,760,note?176:150,46,'#fff','#f6dfcb',4),3,4,'#6d4a2822',0);
   ctx.save();ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle=cocoa;ctx.font='800 56px Round';ctx.fillText(name,206,note?y-24:y+2,430);
   if(note){ctx.fillStyle='#8c6a53';ctx.font='800 33px Round';ctx.fillText(note,206,y+36,470)}
   ctx.restore();
   box(790,y,152,82,41,on?'#2cc152':'#c5ced6');shadow(()=>box(790+(on?35:-35),y,68,68,34,'#fff'),2,3,'#0003',0)
 }))
}
// Booster purchase. The button turns pale and says what is missing when coins fall short.
function shop(i,tr){
 const {count,price}=economy.shop[i],coins=game.state.coins,short=price-coins;
 stamp('shop-item',i,540,1000,420,300,()=>{
   shadow(()=>sprite(['undo','hint','extra'][i],540,1000,i===2?270:226,i===2?202:226),8,8,'#6d4a2838');
   box(640,1086,122,84,42,'#26c44d','#fff',6);label('+'+count,640,1085,54,'white')
 });
 label([tr('Take back your last move.','Son hamleni geri al.'),tr('See a good next move.','İyi bir sonraki hamleyi gör.'),tr('Adds one empty ribbon.','Boş bir şerit ekler.')][i],540,1206,48,cocoa,760);
 button('buy',540,1380,754,184,short>0?tr('Need '+short+' more',short+' altın eksik'):'',short>0?'blush':'blue',66);
 if(short<=0)control('buy',540,1380,()=>{
   label(tr('Buy','Al'),410,tr(1383,1375),79,'white');sprite('coin',550,1375,92);label(price,674,1375,79,'white')
 });
 const str=tr('You have ','Altının: ')+(game.stress?'9,999,999,999':coins);
 label(str,574,1570,48,'#8c6a53',600);
 sprite('coin',574-Math.min(600,shopWidth(str))/2-46,1570,62)
}
function shopWidth(str){ctx.save();ctx.font='800 48px Round';const w=ctx.measureText(str).width;ctx.restore();return w}
function panel(){
 const g=game,m=g.modal,leave=g.exit?1-smooth(g.exit.t/g.exit.d):1,k=clamp(m.t/(m.closing?.18:.24))*leave,id=m.id;
 const tr=(en,t)=>g.stress?t:en,h=id==='settings'?860:1080,mid=640+h/2;
 layer(540,1160,1,k,()=>box(540,1200,1080,2400,0,'#efe3cdc2'));
 layer(540,mid,.83+.17*spring(k),k,()=>{
   stamp('panel',id+m.item+g.stress,540,mid,960,h+100,()=>{
     shadow(()=>box(540,mid,880,h,90,'#f47c63'),14,24,'#7a4a3040');
     ctx.beginPath();ctx.roundRect(116,846,848,h-226,[10,10,76,76]);ctx.fillStyle='#fffdfa';ctx.fill();
     shadow(()=>label({reset:tr('Level Reset','Bölümü sıfırla'),pause:tr('Paused','Duraklatıldı'),settings:tr('Settings','Ayarlar'),buy:[tr('Undo','Geri Al'),tr('Hint','İpucu'),tr('Extra Ribbon','Ekstra Şerit')][m.item]}[id],490,746,84,'white',640),5,1,'#b14e34');
   });
   control('close',905,745,()=>sprite('close',905,745,126));
   if(id==='settings'){
     toggle('mute',1010,tr('Sound','Ses ve titreşim'),'',!sound.muted());
     toggle('mode',1250,tr('Free Play','Serbest oyun'),tr('All levels and tools open','Tüm bölümler ve araçlar açık'),g.full);
     label(tr('Your own progress is kept safe','Kendi ilerlemen güvende kalır'),540,1406,36,'#8c6a53',740)
   }else if(id==='buy')shop(m.item,tr);
   else if(id==='reset'){
     label(tr('Level progress: ','İlerleme: ')+g.b.shelf.length+'/'+g.order.target,540,935,54,ink);
     label(tr('Restarting will reset it.','Yeniden başlatınca silinir.'),540,1012,51,ink,780);
     label(tr('Restart anyway?','Yine de başlansın mı?'),540,1089,51,ink,780);
     button('restart',540,1290,754,184,tr('Restart','Yeniden başlat'),'red',79);
     button('close',540,1510,754,180,tr('Cancel','Vazgeç'),'blush',73)
   }else{
     button('close',540,1030,740,184,tr('Resume','Oyuna devam et'));
     button('reset',540,1280,740,184,tr('Reset','Sıfırla'),'red');
     button('home',540,1530,740,184,tr('Home','Ana sayfa'),'ivory');
     control('mute',540,1850,()=>{stamp('sound-pill','',540,1850,410,150,()=>shadow(()=>box(540,1850,373,114,57,cream),4,5,'#6d4a2830',0));label(sound.muted()?tr('Sound off','Ses kapalı'):tr('Sound on','Ses açık'),540,1850,49,cocoa,330)})
   }
 })
}
// Picture board: 24 triangles around one centre medallion, 25 pieces.
const hex={x:540,y:1038,r:424},hy=hex.r*Math.sqrt(3)/2;
const cells=(()=>{
 const a=hex.r/2,rows=[-2,-1,0,1,2].map(j=>Array.from({length:5-Math.abs(j)},(_,i)=>[hex.x+(i-(4-Math.abs(j))/2)*a,hex.y+j*hy/2])),list=[];
 for(let j=0;j<4;j++){
   const p=rows[j],q=rows[j+1];
   for(let i=0;i<p.length-1;i++)for(const v of q)if(Math.abs(v[0]-(p[i][0]+p[i+1][0])/2)<1)list.push([p[i],p[i+1],v]);
   for(let i=0;i<q.length-1;i++)for(const v of p)if(Math.abs(v[0]-(q[i][0]+q[i+1][0])/2)<1)list.push([q[i],q[i+1],v]);
 }
 list.push(null);
 // Start at the top middle and hop around so every win opens a new corner.
 return Array.from({length:25},(_,i)=>list[(i*7+1)%25])
})();
function cellPath(c,grow=0){
 ctx.beginPath();
 if(!c){ctx.arc(hex.x,hex.y,74+grow,0,7);return}
 c.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](...p));ctx.closePath()
}
function hexPath(r,round){
 ctx.beginPath();const p=Array.from({length:6},(_,i)=>[hex.x+r*Math.cos(i*Math.PI/3),hex.y+r*Math.sin(i*Math.PI/3)]);
 ctx.moveTo((p[5][0]+p[0][0])/2,(p[5][1]+p[0][1])/2);for(let i=0;i<6;i++)ctx.arcTo(...p[i],...p[(i+1)%6],round);ctx.closePath()
}
function pictureBoard(shown,fresh,t){
 stamp('picture',shown+'|'+game.stress,540,1015,1020,1040,()=>pictureFrame(shown));
 if(fresh>=0){
   const c=cells[fresh],glow=clamp((t-.7)/.3)*(1-clamp((t-1.75)/.35)),flash=clamp((t-1.5)/.12)*(1-clamp((t-1.62)/.4));
   if(glow>0){ctx.save();ctx.globalAlpha=glow*(.75+.25*Math.sin(t*14));ctx.shadowColor='#ffb400';ctx.shadowBlur=26;cellPath(c);ctx.lineWidth=13;ctx.lineJoin='round';ctx.strokeStyle='#ffd12e';ctx.stroke();ctx.restore()}
   if(flash>0){ctx.save();ctx.globalAlpha=flash;cellPath(c);ctx.fillStyle='#fffbe0';ctx.fill();ctx.restore()}
   const m=c?c.reduce((q,p)=>[q[0]+p[0]/3,q[1]+p[1]/3],[0,0]):[hex.x,hex.y];
   if(t>1.5)glints(m[0],m[1],190,clamp((t-1.5)/.8),22)
 }
 const pop=fresh>=0?.18*Math.sin(clamp((t-1.5)/.35)*Math.PI):0;
 layer(540,1483,1+pop,1,()=>label(shown+'/'+economy.scene,540,1483,46,'white'))
}
function pictureFrame(shown){
 ctx.save();shadow(()=>{hexPath(hex.r+58,54);ctx.fillStyle='#ffb92e';ctx.fill()},10,16,'#2a4c1f40',0);
 // Header plate shares the frame.
 ctx.save();ctx.translate(0,-16);
 shadow(()=>{ctx.beginPath();ctx.moveTo(262,700);ctx.lineTo(236,590);ctx.quadraticCurveTo(232,560,264,556);ctx.quadraticCurveTo(540,530,816,556);ctx.quadraticCurveTo(848,560,844,590);ctx.lineTo(818,700);ctx.closePath();ctx.fillStyle='#ffb92e';ctx.fill()},5,6,'#2a4c1f30',0);
 ctx.beginPath();ctx.moveTo(280,668);ctx.lineTo(258,596);ctx.quadraticCurveTo(254,580,274,577);ctx.quadraticCurveTo(540,552,806,577);ctx.quadraticCurveTo(826,580,822,596);ctx.lineTo(800,668);ctx.closePath();ctx.fillStyle='#ff9334';ctx.fill();
 label(game.stress?'Sahne 1':'Scene 1',540,614,66,'white',480,'#1a55b8',15);ctx.restore();
 hexPath(hex.r+34,44);ctx.fillStyle='#fffdf2';ctx.fill();hexPath(hex.r+16,36);ctx.fillStyle='#fdf0dc';ctx.fill();ctx.clip();
 for(let i=0;i<25;i++){
   if(i>=shown)continue;
   const c=cells[i];ctx.save();cellPath(c,1);ctx.clip();
   if(c){ctx.beginPath();ctx.rect(0,0,1080,2400);ctx.moveTo(hex.x+73,hex.y);ctx.arc(hex.x,hex.y,73,0,7);ctx.clip('evenodd')}
   ctx.drawImage(art.picture,hex.x-452,hex.y-395,904,791);ctx.restore()
 }
 for(let pass=0;pass<2;pass++)for(let i=0;i<25;i++){
   const c=cells[i];ctx.save();ctx.translate(0,pass?0:2);
   if(c){ctx.beginPath();ctx.rect(0,0,1080,2400);ctx.moveTo(hex.x+74,hex.y);ctx.arc(hex.x,hex.y,74,0,7);ctx.clip('evenodd')}
   cellPath(c);ctx.globalAlpha=i<shown?.5:1;ctx.lineWidth=pass?(i<shown?3:4):5;ctx.strokeStyle=pass?'#fffaf0':'#e6cfae';ctx.stroke();ctx.restore()
 }
 ctx.restore();
 shadow(()=>{ctx.beginPath();ctx.roundRect(427,1448,226,72,[8,8,26,26]);ctx.fillStyle='#1c8468';ctx.fill()},4,5,'#2a4c1f38',0);
}
function levelTile(n,selected,locked,done){
 shadow(()=>box(0,0,144,144,44,'#fff'),5,6,'#2a4c1f38',0);
 box(0,0,126,126,36,selected?'#1f97ff':locked?'#e6ebee':'#fff1d9');
 if(locked)return sprite('lock',0,0,64,69);
 label(n,0,-2,n>9?68:80,selected?'white':cocoa);
 if(done)sprite('tick',54,47,54,44)
}
function arrow(id,x,alpha,angle){control(id,x,1610,()=>layer(x,1610,1,alpha,()=>sprite('back',x,1610,96),angle))}
function home(){
 const g=game,t=g.age,u=ease(t/.42),e=g.exit?smooth(g.exit.t/g.exit.d):0;
 layer(540,1200,1.05-.05*u,ease(t/.34)*(1-e),()=>ctx.drawImage(art.market,0,0,1080,2400));
 layer(540,1050,1,1-e,()=>{
   layer(540,365,spring((t-.05)/.42),clamp(t/.14),()=>sprite('logo',540,362,480,300));
   layer(540,1038,.9+.1*spring((t-.1)/.4),clamp((t-.08)/.16),()=>pictureBoard(g.state.pieces-(g.reveal&&t<1.5?1:0),g.reveal?g.state.pieces-1:-1,t));
   const turn=clamp((g.time-g.pageAt)/.22);
   layer(540,1610,1,turn,()=>{
     const dx=turn<1?g.pageDir*110*(1-ease(turn)):0;
     for(let i=0;i<perPage;i++){
       const n=g.page*perPage+i+1,x=tileX(i)+dx,selected=g.choice===n,locked=n>g.state.unlock,done=!!g.state.__claimed?.['order'+n];
       if(n>orders.length)break;
       layer(x,1610,spring((t-.18-i*.04)/.36),clamp((t-.18-i*.04)/.1),()=>control('pick'+n,x,1610,()=>{
         const c=bake('pick'+i,[n,selected,locked,done].join(),0,0,190,190,()=>levelTile(n,selected,locked,done));
         ctx.drawImage(c,x-95,1515)
       }))
     }
   });
   const show=clamp((t-.4)/.2);
   if(g.page>0)arrow('page-',arrowX[0],show,0);
   if(g.page<pages-1)arrow('page+',arrowX[1],show,Math.PI);
   let a=g.state.attempts[g.choice];
   const prefix=a&&!won(a.board)&&a.turn?'Resume ':g.state.__claimed?.['order'+g.choice]?'Replay ':'';
   layer(540,1950,spring((t-.3)/.4),clamp((t-.3)/.14),()=>button('start',540,1950,782,206,g.stress?'Bölüme devam et':prefix+'Level '+g.choice,'blue',prefix?78:90))
 })
}
// Cart sprite geometry, in its 1000 x 860 source pixels.
const cartArt={s:.86,left:540-465*.86,top:702,shelves:[[206,466],[392,532],[590,560]],wheels:[190,739],wheelY:696};
function berths(n){
 const rows={4:[1,2,1],5:[2,1,2],6:[2,2,2],7:[2,3,2],8:[2,3,3],9:[3,3,3],10:[3,4,3],12:[4,4,4]}[n],w={4:146,5:134,6:130,7:120,8:112,9:106,10:102,12:92}[n],list=[];
 rows.forEach((k,r)=>{for(let i=0;i<k;i++){const [y,room]=cartArt.shelves[r];list.push({x:540+(i-(k-1)/2)*Math.min(room*.86/k,w*1.62),y:cartArt.top+y*cartArt.s+5,w})}});
 return list
}
const party=['#ff5b52','#ffc21f','#2fb8ff','#35c65a','#ff6fb5','#a45cf5'];
function confetti(t){
 for(let i=0;i<96;i++){
   const r=i*.618%1,q=i*.377%1,wave=i%3,start=[.42,.95,1.7][wave],life=t-start;
   if(life<=0||life>3.4)continue;
   const side=i%2?1:-1,burst=wave<2;
   let x=burst?540+side*(560-(300+430*r)*(1-Math.exp(-life*2.6))):1080*r;
   let y=burst?760-(420+640*q)*(1-Math.exp(-life*3))+260*life*life*.62:-60-300*q+430*life;
   x+=Math.sin(life*4+i)*16;
   const w=13+9*q,h=i%4===0?w:w*1.7,flip=Math.cos(life*(5+4*r)+i);
   ctx.save();ctx.globalAlpha=clamp((3.4-life)*2);ctx.translate(x,y);ctx.rotate(life*(2+r*3)*side+i);ctx.scale(1,Math.max(.18,Math.abs(flip)));ctx.fillStyle=party[i%6];
   if(i%4===0){ctx.beginPath();ctx.arc(0,0,w/2,0,7);ctx.fill()}else ctx.fillRect(-w/2,-h/2,w,h);ctx.restore()
 }
 // Daytime bursts: coloured streaks that stay readable on the light veil.
 for(const [bx,by,at,c] of [[210,300,.5,0],[880,350,.85,2],[150,640,1.25,3],[930,700,1.6,4]]){
   const k=(t-at)/.8;if(k<=0||k>=1)continue;
   ctx.lineCap='round';ctx.lineWidth=9*(1-k);ctx.globalAlpha=1-k*k;
   for(let i=0;i<16;i++){const a=i*Math.PI/8,d=170*ease(k),l=d*.62+20*k;ctx.strokeStyle=party[(c+i%2)%6];ctx.beginPath();ctx.moveTo(bx+Math.cos(a)*l,by+Math.sin(a)*l+50*k*k);ctx.lineTo(bx+Math.cos(a)*d,by+Math.sin(a)*d+50*k*k);ctx.stroke()}
   ctx.globalAlpha=1
 }
}
function results(){
 const g=game,t=g.age,q=g.exit?g.exit.t:0,out=(a,d)=>g.exit?1-smooth((q-a)/d):1;
 const veil=ctx.createLinearGradient(0,0,0,2400);veil.addColorStop(0,'#fff9ea');veil.addColorStop(.55,'#fff1d6');veil.addColorStop(1,'#ffe8c6');
 layer(540,1200,1,smooth(t/.36),()=>{ctx.fillStyle=veil;ctx.fillRect(0,0,1080,2400)});
 const z=layerScale=>spring((t-layerScale)/.42);
 layer(540,460,1,clamp((t-.36)/.3)*out(0,.22),()=>{
   const glow=ctx.createRadialGradient(540,450,60,540,450,560);glow.addColorStop(0,'#ffdf6fd0');glow.addColorStop(.5,'#ffe9a870');glow.addColorStop(1,'#fff1d600');
   ctx.save();ctx.translate(540,450);ctx.scale(1,.55);ctx.translate(-540,-450);ctx.fillStyle=glow;ctx.fillRect(-20,-110,1120,1120);ctx.restore()
 });
 layer(540,1380,spring((t-.34)/.36),clamp((t-.34)/.1)*out(.5,.28),()=>ctx.drawImage(art.mound,20,1292,1040,300));
 const roll=clamp((t-cartAt)/.56),gone=g.exit?ease((q-.24)/.5)*clamp((q-.24)/.12):0;
 const x=1180*(1-ease(roll))-1300*(g.exit?smooth((q-.22)/.52):0),{s,left,top}=cartArt;
 // It stops, tips forward on the front wheel and drops back level.
 const rock=t-cartAt-.44,tilt=rock>0?-.15*Math.sin(clamp(rock/.36)*Math.PI)+.03*Math.sin(clamp((rock-.36)/.26)*Math.PI):0;
 if(roll>0){
   const pivot=left+cartArt.wheels[0]*s,ground=top+(cartArt.wheelY+117)*s;
   ctx.save();ctx.translate(x,0);
   ctx.fillStyle='#4f8a1f3d';ctx.beginPath();ctx.ellipse(540,ground-4,330,26,0,0,7);ctx.fill();
   ctx.translate(pivot,ground);ctx.rotate(tilt);ctx.translate(-pivot,-ground);
   ctx.drawImage(art.cart,left,top,1000*s,860*s);
   for(const w of cartArt.wheels){const cx=left+w*s,cy=top+cartArt.wheelY*s;layer(cx,cy,1,1,()=>sprite('wheel',cx,cy,208),x/100)}
   const n=g.b.shelf.length,gap=dropGap(n);
   berths(n).forEach((p,i)=>{
     // Bottom shelf fills first so nothing falls through a pail that already landed.
     const order=n-1-i,k=(t-dropAt-order*gap)/.34;if(k<=0)return;
     const y=k<1?mix(-260,p.y,k*k):p.y,land=k>=1?Math.sin(clamp((k-1)/.55)*Math.PI):0;
     ctx.save();ctx.translate(p.x,y);ctx.scale(1+.09*land,1-.11*land);ctx.translate(-p.x,-y);
     if(k>=1){ctx.fillStyle='#6b431a30';ctx.beginPath();ctx.ellipse(p.x+4,p.y-3,p.w*.43,8,0,0,7);ctx.fill()}
     filled(g.b.shelf[order],p.x,y,p.w);ctx.restore()
   });
   ctx.restore()
 }
 confetti(t);
 layer(540,460,z(.36),clamp((t-.36)/.1)*out(0,.22),()=>{
   const title=g.stress?'Harika iş çıkardın!':cheers[(g.n-1)%cheers.length];
   stamp('title',title,540,450,1080,340,()=>archTitle(title,430,164))
 });
 const gifted=g.a.credit&&g.a.gift,steps=gifted?economy.gift:g.state.wins%economy.gift,left2=economy.gift-steps,cell=750/economy.gift;
 const all=g.state.wins>=orders.length;
 layer(540,1700,z(2.7),clamp((t-2.7)/.12)*out(0,.18),()=>{
   if(g.a.credit){stamp('credit','',540,1606,330,130,()=>shadow(()=>box(540,1606,290,96,48,'#fffdf6'),4,5,'#6d4a2830',0));sprite('coin',468,1606,74);label('+'+g.a.credit,582,1605,60,cocoa,160)}
   stamp('gift-track','',500,1716,800,100,()=>shadow(()=>box(500,1716,760,64,20,'#f3dcb4','#fffaf0',5),3,4,'#6d4a2826',0));
   for(let i=0;i<economy.gift;i++){
     const lit=i<steps,just=lit&&i===steps-1?Math.sin(clamp((t-2.95)/.4)*Math.PI):0;
     layer(125+cell*(i+.5),1716,1+(cell>80?.12:.4)*just,1,()=>box(125+cell*(i+.5),1716,cell-10,42,10,lit&&(i<steps-1||t>2.95)?'#ffb51f':'#fff8ea',lit?'#f09a12':'#e8cfa4',2))
   }
   const open=gifted?Math.sin(clamp((t-3.05)/.5)*Math.PI):0;
   layer(930,1696,1+.28*open,1,()=>stamp('gift','',930,1696,170,180,()=>shadow(()=>sprite('gift',930,1696,130,138),5,6,'#6d4a2838')),.12*open);
   const [undo,hint,extra]=economy.refill;
   label(gifted?(g.stress?`Hediye: ${undo} geri al, ${hint} ipucu, ${extra} şerit`:`Gift: +${undo} undo, +${hint} hints, +${extra} ribbon`)
     :all?(g.stress?'Bütün bölümler tamam!':'All '+orders.length+' levels complete!')
     :g.stress?'Hediye için '+left2+' bölüm daha':'Complete '+left2+' more level'+(left2>1?'s':''),540,1794,42,cocoa,800)
 });
 if(g.a.credit)for(let i=0;i<8;i++){
   const k=clamp((t-2.95-i*.045)/.55);
   if(k>0&&k<1)sprite('coin',mix(468,872,k)+170*Math.sin(k*Math.PI),mix(1606,165,k),74)
 }
 layer(540,1960,z(3),clamp((t-3)/.12)*out(0,.2),()=>button('next',540,1960,782,206,g.stress?'Sonraki bölüm':g.n<orders.length?'Next':'Home','blue',90))
}
// True once the current screen has stopped moving. Each limit is the end of the longest
// tween that board(), home() or results() runs off the same timer.
function resting(){
 const g=game,since=t=>g.time-t;
 if(g.exit||g.toast||g.drag||g.animation)return false;
 if(g.modal)return !g.modal.closing&&g.modal.t>.3;
 if(g.ui==='home')return g.age>1&&!g.reveal&&since(g.pageAt)>.3;
 if(g.ui==='results')return g.age>5.3;
 return g.ui==='play'&&!g.guide&&!g.hint&&g.age>1&&g.demo>.3&&
   since(g.pulse)>.4&&since(g.promptOut)>.5&&since(g.stallTime)>.3&&since(g.nudge)>.4
}
function paint(){
 const g=game;
 ctx.drawImage(art.daylight,0,0);
 if(g.ui==='home'){if(g.age<.4&&!g.exit){ctx.fillStyle='#fff1d6';ctx.fillRect(0,0,1080,2400)}home()}
 else if(g.ui==='results'){if(g.age<.36){progress(g.b);boardBase()}results()}
 else board();
 head();
 if(g.toast)layer(540,1812,1,clamp(g.toast.t*6),()=>{
   box(540,1812,756,116,40,'#fdfaf6','#ffa566',8);label(g.toast.label,540,1812,46,cocoa,689)
 });
 if(g.modal)panel()
}
function boardBase(){
 let geom=geometry(game.b);
 game.b.lanes.forEach((l,i)=>pail(l.p,geom.x(i),railY,geom.pail));
 ctx.drawImage(art.rail,0,0,1080,80,20,736,1040,59);
 game.b.lanes.forEach((l,i)=>ribbon(l.p,geom.x(i),geom,0))
}
