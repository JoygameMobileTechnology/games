'use strict';
function makeView(canvas,overlay){
 const T=THREE,renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'}),
 scene=new T.Scene(),cam=new T.OrthographicCamera(0,360,0,-800,1,4000),lib=geometryLibrary(T),pool={},paints={},
 mat=new T.Matrix4(),root=new T.Matrix4(),rot=new T.Quaternion(),axis=new T.Vector3(0,1,0),vec=new T.Vector3(),size=new T.Vector3(),delta=new T.Vector3(),euler=new T.Euler();
 const floor=document.querySelector('#floor').getContext('2d');let liftY=0,ratio=3,H=800,off=0,fit=1,ctx=overlay.getContext('2d'),clock=0,fx=[],last;
 cam.position.z=2000;
 function resize(h){
  floor.canvas.width=1080;floor.canvas.height=h*3;floor.setTransform(3,0,0,3,0,0);ratio=innerWidth>=900||devicePixelRatio>2?3:2;H=h;off=h-800;fit=1+off/365;cam.bottom=-h;cam.updateProjectionMatrix();renderer.setSize(360*ratio,Math.round(h*ratio),false);overlay.width=1080;overlay.height=h*3;ctx.setTransform(3,0,0,3,0,0)
 }
 const shader=new T.ShaderMaterial({
 vertexShader:`varying vec3 N,C;varying float localY,fog;
 void main(){
  mat3 m=mat3(instanceMatrix);
  N=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
  fog=step(instanceMatrix[3].z,-800.);localY=position.y; C=instanceColor;
  gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
 }`,
 fragmentShader:`varying vec3 N,C;varying float localY,fog;
 void main(){
  vec3 n=normalize(N);float up=dot(n,vec3(0.,.906,.423));
  float l=dot(n,normalize(vec3(.6,.86,.46)));
  float ambient=.70+.035*up+.49*max(l,0.)+.15*localY;
  ambient-=.173*smoothstep(.8,.995,up);
  float gloss=pow(max(dot(n,normalize(vec3(.4,.64,.75))),0.),18.);
  float edge=smoothstep(.32,.58,up)*(1.-smoothstep(.85,.975,up));
  vec3 rim=vec3(.98,.98,1.)*(.23*gloss+.108*edge*max(n.z,0.)+.048*pow(1.-max(n.z,0.),3.));
  gl_FragColor=vec4(mix(C*ambient+.032*max(up,0.)+rim,vec3(.682,.78,.992),.77*fog),1.);
 }`});
 const shadow=new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:'varying vec2 v; void main(){v=uv-.5; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.035,.067,.21,.38*(1.-smoothstep(.15,.51,length(v))));}'});
 const outline=new T.MeshBasicMaterial({color:0x100f19,side:T.BackSide});
 function batch(k){
  let m=new T.InstancedMesh(lib[k==='edge'?'box':k],k==='edge'?outline:k==='shadow'?shadow:shader,({edge:1400,ball:6000,bar:3400,box:5500,soft:3500})[k]||1000);
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;m.frustumCulled=false;scene.add(m);pool[k]=m;return m
 }
 function set(x,y,z,pitch=0,yaw=0,roll=0,s=1){
  root.compose(vec.set(x,-y,z),rot.setFromEuler(euler.set(pitch,yaw,roll)),size.setScalar(s))
 }
 function draw(k,p,s,c,x=0,y=0,z=0,end){
  const m=pool[k]||batch(k),i=m.count++;vec.set(...p);size.set(...s);
  if(end){
   delta.set(...end).sub(vec);vec.addScaledVector(delta,.5);size.y=delta.length();rot.setFromUnitVectors(axis,delta.normalize())
  }else rot.setFromEuler(euler.set(x,y,+z));
  mat.compose(vec,rot,size).premultiply(root);m.setMatrixAt(i,mat);
  if(m.material===shader)m.setColorAt(i,paints[c]??=new T.Color(c).convertLinearToSRGB())
 }
 function shade(x,y,w,h,z){set(x,y,z);draw('shadow',[0,0,0],[w,h,1],ink)}
 const top=y=>70+(y-70)*fit+liftY, tx=x=>180+(x-180)*fit;
 function sculpt(r){const ctx=floor;ctx.clearRect(0,0,360,H);
  let u=r.u*fit;

  const grad=ctx.createLinearGradient(0,top(r.bottom)-134,0,top(r.bottom)+10);
  grad.addColorStop(0,'#22396c00');grad.addColorStop(1,'#24366747');ctx.fillStyle=grad;
  ctx.beginPath();
  for(let p of r.points){
   if(p.state>=2)continue;
   let x=tx(p.px),y=top(p.py),front=p.z===r.z;
   const elapsed=r.time-p.land,impact=clamp(elapsed/.14);
   const bounce=(elapsed<.06?1-(1-elapsed/.06)**2:1-clamp((elapsed-.06)/.08)**2)*u*.12;
   y-=bounce*Math.cos(r.b);
   if(front||p.z===r.z+1||p.occluders.some(b=>!b||b.state>=2||b.height!==b.y)){
    const d=u*(front?.85:.994),squish=.055*Math.sin(2*Math.PI*impact)*(1-impact);
    set(x,y,p.depth*fit+bounce*Math.sin(r.b),r.b,r.a);
    draw('box',[0,0,0],[d,d*(1-squish),d],r.colors[p.c]);
    if(front)draw('edge',[0,0,0],[u*1.018,u*(1.018-squish),u*1.018],ink);
   }
   const h=p.height*u+bounce,sy=y+h*Math.cos(r.b);
   // Swept diamond of a voxel projected along the key light to the floor.
   const lx=x-Math.min(h*.34,x*.59),ly=sy-h*.095+.43*u;
   ctx.moveTo(lx-1.02*u,ly-.11*u);ctx.lineTo(lx-.2*u,ly-.36*u);
   ctx.lineTo(lx+.44*u,ly-.24*u);ctx.lineTo(lx+.72*u,ly+.08*u);
   ctx.lineTo(lx+.12*u,ly+.33*u);ctx.lineTo(lx-.54*u,ly+.22*u);ctx.closePath();
   if(front&&r.accessible(p)){
    // Raised enamel foot strip on the exposed row, below the black keyline.
    set(x,sy+.61*u,p.depth*fit+u*.47,r.b,r.a);
    let pulse=1+.09*Math.cos(r.time*5-p.x*.32);
    draw('soft',[0,0,.03*u],[u*.97,2.7*pulse,u*.69],'#fafcff');
    draw('box',[0,-1,.30*u],[u*.91,1.9,u*.35],r.colors[p.c])
   }
   if(h<u)shade(x-1,sy+.38*u,1.85*u,(1-h/u)*.71*u+.1,p.depth*fit-u)
  }
  ctx.fill()
 }
const labels=[],rearPaint={};
 const cabYaw=-.684,cabPitch=.438;
 function finish(c,level){
  const k=c+':'+level;
  return rearPaint[k]??=new T.Color(c).lerp(new T.Color('#96afe6'),level===2?.19:.08).getStyle()
 }
 function truck(r,a,x,y,s=1,rear=false,spin=0){
  const t=r.time,h=t-a.hit,f=t-a.fire,rev=t-a.show;
  let dy=y+off,paint=r.colors[a.c]||blue;
  if(a.y>600&&a.shift>0&&a.y!==a.y0&&a.x===a.x0)dy+=Math.sin(clamp((t-a.shift)/.2)*Math.PI)*-2;
  if(a.bad>t)x+=Math.sin((a.bad-t)*55)*3;
  if(rev<.23)s*=.72+.28*Math.sin(clamp(rev/.23)*Math.PI*.65);
  if(!a.count&&a.truck&&f<.3)s*=1+.3*Math.sin(f*10.47);
  let z=(a.start!==undefined?1150:900)+dy*.5+(a.hop&&t-a.shift<.245?150:0);
  if(rear){paint=finish(paint,rear);s*=rear===2?.87:.93}else if(a.y>600)s*=.96
  const onRoad=a.start!=null,roll=clamp((t-a.shift)/.2);
  const turning=onRoad?clamp((t-a.start)/.28):0;
  const inRamp=!onRoad&&a.y===511&&a.y0!==a.y;
  const drive=inRamp||(!onRoad&&a.y===511&&a.x0!==a.x);
  if(a.crowded&&t-a.shift<.245)spin=-Math.hypot(x-a.x0,y-a.y0)/6;
  if(drive)spin=-Math.hypot(x-a.x0,y-a.y0)/6*(a.x<a.x0?-1:1);
  const steer=onRoad?(a.y===419?-.65:.94)*Math.sin(Math.PI*clamp((t-a.start)/.24)):
   drive?(inRamp?.89:.33)*Math.sin(roll*Math.PI):0;
  const angle=lerp(cabYaw,-.23,smooth(turning))+steer-.51*Math.sin(Math.PI*clamp((t-a.shift)/.245))*(a.hop?1:0);
  const slump=smooth(clamp((r.stuck-1.96)/.46))*(a.y===bay?1:0);
  const tilt=lerp(cabPitch,.32,turning),bend=drive||onRoad?.031-.06*steer:.013*Math.sin(4*t+x)-slump*.075;
  shade(x-4*s,dy+14*s,64*s,26*s,z-26);
  shade(x-2*s,dy+14*s,49*s,17*s,z-25);
  for(let side of [-1,1]){
   const wx=side*13.7*Math.cos(angle)+10*Math.sin(angle),
    wy=(10*Math.cos(angle)-side*13.7*Math.sin(angle))*Math.sin(tilt);
   shade(x+wx*s,dy+(14+wy)*s,18*s,7*s,z-16)
  }
  set(x,dy+14*s,z,tilt,angle,bend,s);
  let label=a.count,mask='';
  if(a.truck&&!a.hp&&a.type!==1){
   if(a.kind===4&&a.y>600){
    set(x,dy,z-34,.16,0,0,s);kit(draw,'tunnel');
    s*=.74;set(x,dy+17*s,z,tilt,angle,bend,s)
   }
   tipper(draw,paint,(a.bed||0)-1.9*slump,spin,Math.ceil(a.loaded*18/Math.max(1,a.initial)),.52*Math.sin(t*4+x)+.75*Math.exp(-f*14)-1.6*slump);
   if(a.fly){set(x,dy-19*s,z+15,.41,clock*13,0,s);kit(draw,'rotorRig')}

   if(a.chain){set(x+11,dy+2,z+34,.23,-.18,0,s*.51);kit(draw,'lock')}
   if(a.type===4&&!a.open){set(x,dy,z+24,.16,0,0,s);kit(draw,'shutter');label='';mask='icon_lock'}
   if(a.link&&a.y<600&&a.start===undefined){set(x+10,dy-11,z+23,.28,-.24,0,s*.58);kit(draw,'link')}
   if(a.vac&&a.count)mask='Vacuum_PlaceHolder'
  }else{
   set(x,dy,z,.36,-.19,0,s);
   let key=a.kind===2?'key':a.kind===3?'lock':a.kind===6?'brick':a.kind===5?'ice':a.type===3?'stone':'frost';
   if(a.truck&&a.hp){
    set(x,dy+15*s,z,tilt,angle,0,s*.9);
    tipper(draw,key==='frost'?'#8bdeff':'#807285');
    set(x-2,dy+2,z+17,.25,-.21,0,s*.88)
   }
   if(a.type===1){
    set(x,dy,z,.36,-.31,0,s);
    draw('soft',[0,0,0],[39,33,24],'#e28418');
    draw('box',[0,0,11.5],[31,25,3],'#ffb43c');
    for(let side of [-1,1])draw('soft',[0,side*13,0],[40,5,25],'#ffc566');
    label='?'
   }
   else{kit(draw,key);label=a.hp||'';}
  }
  const transit=!a.count&&a.truck&&f>=.3&&!onRoad;
  if(transit)label=a.pending||'✓';
  if(a.kind===4&&a.y>600)s*=1.21;
  labels.push({x,y:dy,s,rear,mask,label:onRoad?'':label,f,transit,truck:a.truck&&!a.hp&&a.type!==1})
 }
 const fleetScale=a=>a.y===511?.86:a.y===419?.84:1;
 const socketPos=new T.Vector3();
 // Loaded porters take the right-hand curve. Empty crews leave from the left step.
 // Solve on the projected floor, before building joints. Pinned hands keep their grip.
 function lanes(r){
  let walkers=[];
  for(let j of r.jobs){
   const {p,a,start,grab,end,id}=j,t=r.time,carry=p.state===2;
   const [bx,by]=r.pos(a),u=carry?clamp((t-grab-.14)/(end-grab-.14)):clamp((t-start)/(grab-start));
   const origin=j.sx-22,dest=bx+3+(j.slot%3-1)*13,px=tx(p.px),py=top(p.py)+12;
   const sign=carry?1:-1,amp=sign*Math.min(carry?346-Math.max(px,dest):Math.min(px,origin)-10,38+(a.slotIndex%3)*16+id%3*6);
   const x=lerp(carry?px:origin,carry?dest:px,u)+amp*Math.sin(Math.PI*u);
   const sy=j.sy+off-21,ey=by+off-31;
   let y=lerp(carry?py:sy,carry?ey:py,u);
   const dx=(carry?dest-px:px-origin)+amp*Math.PI*Math.cos(Math.PI*u),dy=carry?ey-py:py-sy;
   const angle=Math.atan2(dx,dy),approach=Math.atan2(px-origin+Math.min(Math.min(origin,px)-10,38+(a.slotIndex%3)*16+id%3*6)*Math.PI,py-sy);
   const up=smooth(clamp((t-grab)/.145)),toss=clamp(1-(end-t)/.15);
   let mobility=smooth(clamp((carry?u:1-u)*7))*smooth(clamp((carry?1-u:u)*8));
   // Hop over a departing cab. Keep shoes above its roof and the shadow on the road.
   let jump=0;
   for(let car of r.traffic){
    const gap=x-car.rx,across=car.ry+off-y;
    let crossing=smooth(clamp((142-Math.abs(gap))/98))*smooth(clamp((88-Math.abs(across+8))/48));
    jump=Math.max(jump,crossing*clamp(47-across,0,84))
   }
   walkers.push({j,x,y:y-jump,jump,up,toss,carry,px,py,angle:angle+(1-up)*(carry?Math.atan2(Math.sin(approach-angle),Math.cos(approach-angle)):0),mobility})
  }
  for(let pass=0;pass<7;pass++)for(let i=0;i<walkers.length;i++){
   const a=walkers[i];
   for(let k=0;k<i;k++){
    let b=walkers[k],m=a.mobility+b.mobility;
    if(!m||Math.abs(a.y-b.y)>41||Math.abs(a.x-b.x)>23)continue;
    const d=a.carry&&b.carry?21:a.carry||b.carry?18:15;
    let dx=(a.x-b.x)||.01,dy=(a.y-b.y)*.52,len=Math.hypot(dx,dy);
    if(len>=d)continue;
    let shift=(d-len)*.87/(m*len);
    dx*=shift;dy*=shift*.53;
    a.x+=dx*a.mobility;b.x-=dx*b.mobility;a.y+=dy*a.mobility;b.y-=dy*b.mobility
   }
   a.x=clamp(a.x,10,350)
  }
  for(let w of walkers)runner(r,w)
 }
 function runner(r,w){
  const {j,carry,up,toss,px:x2,py:y2,angle:yaw,jump}=w,{a,p,grab,start,end,id}=j,t=r.time;
  const [bayX,bayY,hop]=r.pos(a);
  const x=w.x,y=w.y;
  const strideScale=.96-.19*clamp((r.jobs.length-15)/31),
   scale=strideScale*(.87+.21*clamp((y-top(280))/200))*smooth(clamp((t-start)/.105,.02,1)),
   dip=clamp(1-Math.abs(t-grab)/.11)+clamp(1-Math.abs(t-end+.155)/.085),
   depth=jump>2?1700+y*.3:335+y*.94;
  // Integrate the foot path in screen space, including bends and bay shifts.
  if(j.lastX!==undefined&&t>j.lastT){
   const pixels=Math.hypot(x-j.lastX,y-j.lastY);
   j.phase+=TAU*pixels/((carry?24:32)*Math.max(.68,scale))
  }else if(j.phase==null)j.phase=id*2.4;
  j.lastT=t;j.lastX=x;j.lastY=y;
  const phase=j.phase;
  shade(x-1,y-1+jump,22*scale,7*scale,Math.min(depth-22,840));
  set(x,y,depth,.28,yaw,0,scale);
  const socket=porter(draw,phase,clamp((t-grab+.1)/.22),dip,.55*Math.sin(phase*.5),Math.sin(Math.PI*toss),r.colors[a.c]);
  if(!carry)return;
  socketPos.set(...socket).applyMatrix4(root);
  const s=fleetScale(a)*hop,sz=lerp(lerp(r.u*.85*fit,12.6*scale,up),7.8*s,toss);
  let cx=lerp(x2,socketPos.x+Math.sin(phase-.6)*1.27,up),
      cy=lerp(y2-12,-socketPos.y,up)-Math.sin(up*Math.PI)*5;
  // Land directly on the socket that becomes occupied this tick, including suspension.
  let index=clamp(Math.ceil(j.slot*18/a.initial)-1,0,17);
  let [cxLocal,cyLocal,czLocal]=cargoPoint(index);
  set(bayX,bayY+off+14*s,900+(bayY+off)*.5,cabPitch,cabYaw,0,s);
  socketPos.set(cxLocal,cyLocal+(a.bed||0),czLocal).applyMatrix4(root);
  set(lerp(cx,socketPos.x,toss),lerp(cy,-socketPos.y,toss)-4*toss*(1-toss)*15,
   lerp(depth+15,socketPos.z,smooth(toss)),lerp(r.b,.39,up),
   lerp(lerp(r.a,.48+.18*Math.sin(phase*.5),up),cabYaw,toss),up*.14*Math.sin(phase-.7)*(1-toss));
  draw('box',[0,0,0],[sz,sz,sz],r.colors[p.c]);
  if(up>.6&&toss<.72)draw('edge',[0,0,0],[sz+1,sz+1,sz+1],ink)
 }
 function paintLabel({x,y,s,rear,mask,label,f,truck,transit}){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  if(mask){let big=['img_box_quest','StoneBox'].includes(mask),size=big?42:mask==='icon_lock'?21:16;ctx.drawImage(images[mask],big?-21:mask==='icon_lock'?-10:7,big?-21:mask==='icon_lock'?-12:-22,size,size)}
  if(label!==''){
   if(transit){
    ctx.translate(-10,6);ctx.fillStyle='#20294b';ctx.beginPath();ctx.arc(0,0,10.6,0,TAU);ctx.fill();
    ctx.strokeStyle=label==='✓'?'#a6fc5a':'#ffdf4d';ctx.lineWidth=1.9;ctx.stroke()
   }
   let n=(transit?13:String(label).length>2?14:18)*(1+.13*Math.exp(-17*f));
   ctx.font=n+(label==='✓'?'px Toy':'px Anton');ctx.lineJoin='round';ctx.lineWidth=2.7;ctx.textAlign='center';ctx.textBaseline='middle';
   let left=transit?0:truck?-9:0;
   ctx.strokeStyle='#201b2c';ctx.fillStyle=transit?'#ffed8b':'#fff';if(rear)ctx.globalAlpha*=rear===2?.89:.98;
   ctx.strokeText(label,left,0);ctx.fillText(label,left,0)
  }
  ctx.restore()
 }
 function emit(k,a,r){
  if(!a)return;
  if(['land','grab','load','depart','empty','break','hiddenbox','spawn'].includes(k)){
   let voxel=k==='grab'||k==='land',x=voxel?tx(a.px):a.x,y=voxel?top(a.py)+(k==='land'?r.u*.37*fit:0):a.y+off-(['load','spawn'].includes(k)?13:0);
   if(x==null)return;
   if(k==='load'){x-=8;y-=Math.floor(a.loaded*3/a.initial)*4}
   fx.push({x,y,k,time:r.time,color:k==='grab'?r.colors[a.c]:'white'})
  }
 }
 function effects(r){
  fx=fx.filter(e=>r.time-e.time<.58);
  for(let {x,y,k,time,color} of fx){
   let u=(r.time-time)/.58;ctx.save();
   if(k==='grab'&&u<.28){
    ctx.lineWidth=2.4;ctx.globalAlpha=1-u/.28;ctx.strokeStyle='white';
    ctx.beginPath();ctx.ellipse(x,y,r.u*(.52+u),r.u*(.5+u),0,0,TAU);ctx.stroke()
   }
   if(k==='land'){
    const f=clamp(u*2.7);
    ctx.globalAlpha=(1-f)**2*.6;ctx.fillStyle='white';
    for(let side of [-1,1]){
     ctx.beginPath();ctx.ellipse(x+side*r.u*fit*(.38+f*.66),y-4*f,4*(1-f),2*(1-f),0,0,TAU);ctx.fill()
    }
    ctx.restore();continue
   }
   if(k==='empty'&&u>.39){ctx.globalAlpha=1-u;ctx.beginPath();ctx.arc(x,y,u*33,0,TAU);ctx.lineWidth=4;ctx.strokeStyle='white';ctx.stroke()}
   let puff=['load','spawn','depart','hiddenbox'].includes(k);ctx.globalAlpha=(1-u)**2;
   for(let i=0;i<(puff?3:7);i++){
    let d=4+u*(22+12*(i%3)),px=x+Math.sin(i*2.6)*d,py=y-Math.cos(i*2.6)*d*.7;
    if(puff){ctx.fillStyle='white';ctx.beginPath();ctx.arc(px-10,py,5*(1-u),0,TAU);ctx.fill()}
    else if(k==='grab'){ctx.fillStyle=color;ctx.fillRect(px,py+30*u*u,3,3)}
    else ctx.drawImage(images.sparkle,px-6,py-6,12,12)
   }ctx.restore()
  }
 }
 function paintScene(){
  for(let m of Object.values(pool)){
   m.visible=!!m.count;
   if(!m.visible)continue;
   for(let attr of [m.instanceMatrix,m.instanceColor])if(attr){
    attr.clearUpdateRanges();attr.addUpdateRange(0,m.count*attr.itemSize);
    attr.needsUpdate=true
   }
  }
  renderer.render(scene,cam)
 }
 function render(r,mode,aim){
  if(last!==r){last=r;fx=[]}
  liftY=clamp((365-r.bottom)*2.55,0,34)*fit;clock=r.time;labels.length=0;ctx.clearRect(0,0,360,H);
  for(let m of Object.values(pool))m.count=0;
  nursery(set,draw,shade,off,r.time);sculpt(r);set(180,road+off,-500,r.b);lane(draw);
  for(let i=0;i<r.limit;i++){
   const x=r.limit===5?bx(i):45+i*54;
   const pulse=r.vacancy?.x===x&&!r.active.some(b=>b.x===x)?clamp(1-(r.time-r.vacancy.time)/2.2):0;
   shade(x,bay+off+6,63,60,30);
   set(x,bay+off+2,90,.26);
   draw('soft',[0,0,0],[49,45,13],'#435d99');
   draw('soft',[0,2,4],[47,43,10],pulse?'#b6fa79':'#89a3d9');
   if(pulse){
    ctx.save();ctx.globalAlpha=pulse;ctx.lineWidth=3;ctx.strokeStyle='#f6ffbd';ctx.beginPath();
    ctx.roundRect(x-23,bay+off-23,46,45,9);ctx.stroke();ctx.restore()
   }
  }
  if(r.time-r.fullAt<.48){
   ctx.save();ctx.strokeStyle='#ffb039';ctx.lineWidth=2.5;ctx.globalAlpha=1-(r.time-r.fullAt)/.48;
   for(let a of r.active){ctx.beginPath();ctx.roundRect(a.x-25,a.y+off-23,50,46,9);ctx.stroke()}
   ctx.restore()
  }
  lanes(r);
  for(let e of r.exits){
   const t=clamp((r.time-e.time)/.29),sign=e.id%2?1:-1,x=e.x+sign*12*t,y=e.y+off-17-6*t-8*Math.sin(t*3.14);
   set(x,y,1220,.28,sign*1.7*smooth(clamp(t*3)),sign*t*.24,1.09*(1-t*t));porter(draw,t*8,1-clamp(t*5),1-clamp(t*4))
  }
  const links={};
  for(let q of r.cols)r.visible(q).forEach((a,row)=>{
   let [x,y,s]=r.pos(a);
   if(!row&&r.can(a)){
    set(x,y+16+off,105,.55);
    draw('soft',[0,0,0],[48,3.5,20],'#5c87cb');
    draw('soft',[0,1.7,0],[48,3,19],r.target(a)?'#edffa9':'#e4f3ff')
   }
   truck(r,a,x,y,s,row);
   if(a.link||a.chain){
    const key=a.chain?'chain':'link',id=key+(a.chain||a.link),other=links[id];
    const glow=a.highlight>clock;
    if(other){
     const dx=other.x-x,dy=other.y-y,dist=Math.hypot(dx,dy);
     set(x+dx*.5,y+dy*.5+off,1370,0,0,-Math.atan2(dy,dx),glow?1.18:1);
     if(dist>58)draw('soft',[0,0,-6],[dist-22,4,5],a.chain?sun:chrome);
     kit(draw,key)
    }
    if(glow||a.link&&!row){
     ctx.save();ctx.lineWidth=glow?3:1.8;ctx.strokeStyle=glow?'white':'#fff5a6';
     ctx.beginPath();ctx.roundRect(x-24,y+off-21,48,42,8);ctx.stroke();ctx.restore()
    }
    if(a.link&&!row&&(!other||other.y>630)){
     let need=r.all.filter(b=>b.link===a.link&&!b.fly).length;
     ctx.save();ctx.font='13px Toy';ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=3;
     ctx.strokeStyle='#272354';ctx.fillStyle=r.limit-r.active.length<need?'#ff897d':'#fff98f';
     const msg=need+tr(' bays',' yer');
     ctx.strokeText(msg,x,y+off-24);ctx.fillText(msg,x,y+off-24);ctx.restore()
    }
    links[id]={x,y}
   }
  });
  for(let a of r.fleet){
   let [x,y,s]=r.pos(a);truck(r,a,x,y,s*fleetScale(a));
   if(a.count&&!a.pending&&!r.target(a)&&r.time-a.shift>.28){
    let pause=r.time-a.shift-.28;
    const phase=pause*3+a.colID*2.3+x*.06,sad=smooth(clamp((r.stuck-1.89)/.52));
    const sx=x-7+Math.sin(phase)*1.3,sy=y+off-22+sad*2;
    shade(sx,sy-3,25,8,856);
    set(sx,sy-3,920,.28+sad*.45,(.56+.35*Math.sin(phase*.73))*(a.colID%2?1:-1),.085*Math.sin(phase),.86*smooth(clamp(pause/.16)));
    porter(draw,phase*.55,0,.18+.21*Math.sin(phase)+sad*1.5,1.4*Math.sin(phase*.8),0,r.colors[a.c],.12+(1-sad)*(.44+.44*Math.sin(phase)),sad)
   }
  }
  for(let a of r.traffic){
   let travel=a.rx-a.x;
   if(travel>2&&travel<275)shade(a.rx-28,a.ry+off+7,32,9,880);
   truck(r,a,a.rx,a.ry,.89+.11*clamp((r.time-a.start)/.18),false,-(travel+Math.abs(a.ry-a.y))/6);
  }
  effects(r);
  for(let l of labels)paintLabel(l);
  // Show the actual deadlock, never warn merely because the bays are full.
  if(r.stuck>.18&&mode!=='aim'){
   let u=clamp((r.stuck-.18)/.19),pulse=.5-.5*Math.cos(7*r.stuck);
   ctx.save();
   ctx.globalAlpha=u*(.55+.45*pulse);
   ctx.strokeStyle='#ff4149';ctx.lineWidth=2.5;
   for(let a of r.active){
    ctx.beginPath();ctx.roundRect(a.x-25,a.y+off-24,50,48,9);ctx.stroke()
   }
   ctx.globalAlpha=u;ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeStyle='#7b122b';ctx.fillStyle='#fff';
   ctx.font='21px Toy';
   const msg=tr('No moves left!', 'Hamle kalmadı!');
   const y=road+off+7*(1-u);
   ctx.strokeText(msg,180,y);ctx.fillText(msg,180,y);ctx.restore()
  }
  if(mode==='aim'){
   ctx.fillStyle='#060a2c82';let topY=(aim===0?601:aim===3||aim===5?389:529)+off;
   ctx.fillRect(0,0,360,topY);let end=(aim===0?754:583)+off;ctx.fillRect(0,end,360,H-end);
   for(let a of aim===0?r.cols.flatMap(q=>r.visible(q)).filter(b=>r.can(b,true)):aim===3?r.fleet.filter(a=>r.canVacuum(a)):aim===5?r.parkingRow().filter(a=>!a.link&&a.count):r.active){
    ctx.strokeStyle='#feff96';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(a.x-25,a.y+off-23,50,46,10);ctx.stroke()
   }
  }
  paintScene()
 }
 const images={};for(let key of ['Stand','img_connect','sparkle','Tunel','Demo_lock','img_box_quest','icon_lock','StoneBox','Vacuum_PlaceHolder']){images[key]=new Image();images[key].src=DATA.assets[key]}
 const thumbs={};
 function thumb(id,paint='#ef5133'){
  let key=id+paint;if(thumbs[key])return thumbs[key];
  for(let m of Object.values(pool))m.count=0;
  set(180,203,0,cabPitch,cabYaw,0,3.45);tipper(draw,paint,0,0,id==='tipper'?0:7);
  if(id==='rotorRig'){set(180,64,160,.3,.18,0,4);kit(draw,id)}
  if(id==='shutter'){set(180,147,140,.3,-.16,0,4);kit(draw,id)}
  paintScene();
  let temp=document.createElement('canvas');temp.width=630;temp.height=590;
  temp.getContext('2d').drawImage(canvas,75*ratio,30*ratio,210*ratio,590*ratio/3,0,0,630,590);
  return thumbs[key]=temp.toDataURL()
 }
 return {resize,render,emit,thumb}
}
