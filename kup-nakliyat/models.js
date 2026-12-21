'use strict';
// Local Y is up. All components are authored in the same orthographic toy scale.
function geometryLibrary(T){
 function bevel(r,n){
  const g=new T.BoxGeometry(1,1,1,n,n,n),p=g.attributes.position,a=g.attributes.normal;
  for(let i=0;i<p.count;i++){
   let v=new T.Vector3().fromBufferAttribute(p,i);for(let k of ["x","y","z"])if(Math.abs(v[k])<.49)v[k]*=(.499-r)/(.5-1/n);let c=v.clone().clampScalar(-.5+r,.5-r),s=v.sub(c).normalize();
   a.setXYZ(i,s.x,s.y,s.z);c.addScaledVector(s,r);p.setXYZ(i,c.x,c.y,c.z)
  }
  return g
 }
 return {crystal:new T.OctahedronGeometry(.5),rock:new T.DodecahedronGeometry(.5),box:bevel(.085,3),soft:bevel(.215,5),ball:new T.SphereGeometry(.5,12,9),tire:new T.CylinderGeometry(.5,.5,1,20).rotateX(Math.PI/2),disc:new T.CylinderGeometry(.5,.5,1,80),bar:new T.CylinderGeometry(.5,.5,1,8),rim:new T.BoxGeometry(),loop:new T.TorusGeometry(.39,.11,6,16),shadow:new T.PlaneGeometry()}
}
const ink='#192038',rubber='#232339',chrome='#d6edfd',blue='#1268f4',sun='#ffbc19';
// The renderer and the delivery arc use one cargo grid in local truck space.
function cargoPoint(j){
 return [-16+8*(j%3),19.5+7.8*Math.floor(j/6),-4+8*(Math.floor(j/3)%2)]
}
// A three-axle short wheelbase quarry tipper. Wheels, cab and cradle move independently.
function tipper(draw,paint,bed=0,spin=0,load=0,rock=0){
 const b=(x,y,z,w,h,d,c,k='soft',rz=0)=>draw(k,[x,y,z],[w,h,d],c,0,0,rz);
 const cab=(x,y,z,w,h,d,c,k,rz)=>b(x,y+rock,z,w,h,d,c,k,rz);
 b(-.7,8,0,45,6,20,ink);
 b(0,10,0,43,4,22,paint);
 // Slanted blue panoramic glass, deep pillars, peaked roof and twin amber markers.
 cab(13.6,16.3,0,16.6,14,22.6,paint);
 cab(13.7,23.4,0,15.6,13,22.1,'#132c49','soft',.08);
 cab(20.95,23.6,0,1.35,9.2,18.7,'#1c8bbe','soft',.12);
 cab(20.77,25.7,0,1.44,4.2,18.3,'#60d4f6','soft',.12);
 cab(20.65,26.7,0,1.5,1.15,16.5,'#bbf6ff','soft',.12);
 cab(13,29.4,0,16.8,3.8,23.6,paint);
 cab(19,28.55,0,6.3,2.4,23.5,paint);
 cab(21.6,14.6,0,5.2,8.6,22.3,paint);
 cab(24,13.5,0,1.8,7.2,11.7,'#151f36');
 for(let i=0;i<3;i++)cab(25,11.45+2*i,0,.7,.81,9.6,'#97a9bc','box');
 cab(22,7.7,0,6,4,24.5,chrome);
 cab(25,7,0,1.5,2,14,'#48526b');
 for(let side of [-1,1]){
  cab(24.1,13.5,side*8.5,2,5.9,5,'#ff990d');
  cab(24.7,13.7,side*8.6,2.1,4,4.3,'#fffcd4');
  cab(14,23.5,side*11.05,10,8.4,.9,'#39aed9','soft',.07);
  cab(15.3,24.3,side*11.58,2.4,6.3,.4,'#b3f1ff','box',-.39);
  cab(8,22,side*10.6,2.9,14,2.2,paint);
  cab(19.8,22.9,side*10.85,1.9,11.6,1.75,paint,'soft',.12);
  cab(20,21.6,side*12.3,2.7,5,2.1,ink);
  cab(14,31.8,side*7.6,4,2.4,3.6,'#ffaa0e');
  cab(14,32.9,side*7.6,3,1,2.4,'#ffed88');
  cab(10,16.3,side*11.4,3.5,1.2,1,ink);
  b(14.7,12,side*11,15.7,4.8,4.5,paint);
  b(3.6,6.6,side*10.7,6.2,5.5,3.4,chrome);
  for(let x of [-17,-5,15]){
   const d=x===15?13.7:11.7,y=d/2;
   b(x,y,side*10,d,d,5.6,rubber,'tire',spin);
   b(x,y,side*12.65,.81*d,.81*d,1.15,'#101629','tire',spin);
   b(x,y,side*13,.54*d,.54*d,1.35,chrome,'tire',spin);
   b(x,y,side*13.6,.29*d,.29*d,1,'#5d7591','tire',spin);
   b(x+2.4*Math.cos(spin),y+2.4*Math.sin(spin),side*13.85,1.46,1.46,.5,'white','ball')
  }
 }
 const y=bed+rock;
 b(-8,13+y,0,27,4,23,paint);
 b(-8,15+y,0,25,1,19,'#343753');
 for(let i=-1;i<=1;i++)b(-8+i*7,15.6+y,0,1.5,1,18,'#606889');
 for(let j=0;j<Math.min(18,load);j++){
  const [cx,cy,cz]=cargoPoint(j);
  b(cx,cy+y,cz,7.75,7.78,7.75,paint,'box',Math.sin(j)*.04)
 }
 // Flared rear dropgate with a rolled lip. Recessed ribs cast a narrow dark return.
 for(let s of [-1,1]){
  b(-8,19+y,10.8*s,26.7,13.4,2.5,paint,'box');
  b(-9.7,25.7+y,10.9*s,31,3.2,3.5,paint);
  for(let i=-1;i<=1;i++)b(-9.5+i*8,19+y,12.2*s,2.8,12.3,2.3,paint,'box',.27);
  b(-22.4,11+y,8*s,2.5,3.5,4,'#ef424c')
 }
 b(-22.6,19+y,0,3.8,15,23.8,paint,'box',.29);
 b(-24.45,25.7+y,0,3,3.2,24.6,paint);
 b(4.7,20.5+y,0,2.4,16,24,paint,'box');
 b(4.2,28.3+y,0,4.4,2.6,25,paint)
}
function porter(draw,phase=0,lift=0,squat=0,bend=0,toss=0,team=sun,rest=0,sad=0){
 let wave=Math.sin(phase),bounce=Math.abs(wave)*1.65-squat*3,hip=10+bounce,
 lean=2.6-4.1*lift+2*toss+3*sad,sw=wave*(.38+lift*1.59)+bend,head=hip+10.5-3*sad;
 const ball=(p,size,c=blue)=>draw('ball',p,size,c);
 function bone(p,q,w,c=blue){
  draw('bar',p,[w,1,w],c,0,0,0,q);ball(q,[w,w,w],c)
 }
 const pelvis=[sw*.3,hip,0],neck=[sw,hip+6,lean];
 bone(pelvis,neck,5.7);ball(pelvis,[6.5,5.2,5.2]);
 draw('soft',[sw,hip+4,lean-3.2],[7.6,7.2,4],team);
 draw('soft',[sw,hip+4,lean-5.16],[5.6,1.15,.45],chrome);
 ball([sw*1.14,head,lean],[11.5,11.5,11],blue);
 ball([sw*1.14,head+2.35,lean],[12.15,2.8,11.8],'#143056');
 ball([sw*1.14,head+3.4,lean],[11.9,5,11.4],team);
 draw('soft',[sw*1.14,head+2.65,lean+4.4],[9,1.4,5.1],team);
 for(let side of [-1,1]){
  // The planted foot travels backwards relative to the hip. Recovery kicks up.
  const step=(phase/6.2831853+(side===1?0:.5))%1,
   stride=step<.5?1-4*step:-Math.cos((step-.5)*6.2831853),
   up=rest?0:step<.5?0:Math.sin((step-.5)*6.2831853),reach=rest?side*1.5:stride*(8-2*lift);
  let foot=[side*(2.8+lift*1.15),1.4+up*(5.2-lift),reach],knee=[side*2.8,(hip+foot[1])*.48,reach*.5+2+up*2+squat];
  bone([sw*.3+side*1.4,hip,0],knee,2.8);bone(knee,foot,2.5);
  draw('soft',[foot[0],foot[1],foot[2]+1],[4.2,3.2,6.5],blue,-.78*up);
  draw('soft',[foot[0],foot[1]-1.16,foot[2]+1],[4.1,1.25,6.45],chrome,-.78*up);
  const elbow=[sw+side*(4.8+lift*2),hip+3+lift*5+1.7*toss,lean-stride*4*(1-lift)+toss*3];
  const hand=[sw+side*(4.4+lift*2.3),hip+2+lift*15+1.6*toss,lean+2-stride*7*(1-lift)+toss*6];
  if(rest){
   elbow[2]=lean-1;hand[2]=lean+2;
   if(side===1){hand[1]+=rest*10;elbow[1]+=rest*5;hand[0]+=1.5*rest}
   hand[1]-=sad*4;elbow[1]-=sad*2
  }
  bone([sw+side*2,hip+6,lean],elbow,2.3);bone(elbow,hand,2.2);ball(hand,[3.4,3.6,3.5]);
  ball([sw*1.14+side*2.15,head+.25,lean+5],[1.5,2.6,1],ink);
  ball([sw*1.14+side*2.15+.12,head+.93,lean+5.45],[.65,.72,.45],'white')
 }
 return [sw,head+14.3,lean+1]
}
function lane(draw){
 const strip=(x,z,w,d,c,y=0)=>draw('rim',[x,y,z],[w,1,d],c);
 strip(0,0,370,112,'#536998');strip(0,0,370,99,'#788fb4',1);
 for(let s of [-1,1]){
  strip(0,s*48,370,6,'#dbe8ff',2);
  for(let x=-184;x<192;x+=15)draw('box',[x,2.4,s*49],[14.9,3.7,7.5],x%30===-4?'#a8bde0':'#e0edff')
 }
 for(let x=-168;x<188;x+=42)strip(x,0,22,5,'#f0f5ff',1.8)
}
function kit(draw,id){
 const b=(x,y,w,h,c,z=0,d=9,rz=0,geo='soft')=>draw(geo,[x,y,z],[w,h,d],c,0,0,rz);
 if(id==='rotorRig'){b(0,0,4,9,ink);b(0,4,43,2.4,ink,0,4);b(0,5,6,6,sun,0,6,'0','ball')}
 if(id==='shutter'){for(let i=0;i<5;i++)b(0,i*6-12,42,6,'#52729a');b(0,-13,42,5,sun,4,5)}
 if(id==='link'||id==='chain'){
  for(let i=-1;i<=1;i++){
   b(i*6,0,14,12,ink,i===0?1:-1,9,.32*i,'loop');
   b(i*6,.6,12,10,id==='link'?chrome:'#ffba14',i===0?4:2,8,.32*i,'loop')
  }
 }
 if(id==='key'){b(0,7,21,21,sun,0,16,0,'loop');b(0,-6,6,19,sun);b(4,-13,10,5,sun)}
 if(id==='lock'){b(0,6,28,29,chrome,0,21,0,'loop');b(0,-6,33,23,'#374d82',3,16);b(0,-6,6,11,ink,11,3)}
 if(id==='tunnel'){
  b(0,0,53,44,'#405179',0,12);b(0,-3,43,39,'#10162b',6,3);
  for(let i=-3;i<=3;i++)b(i*6.3,20-.016*(i*6.3)**2,6.3,7,i%2?'#ffb829':'#323863',7,7,-i*.19,'box');
  for(let s of [-1,1]){
   b(s*23.5,-4,6,31,'#667b9f',7,8);
   b(s*23.5,-15,8,9,'#ffb829',8,9);
   b(s*23.5,8,4,7,'#f7faff',11,4)
  }
 }
 if(id==='frost'){
  for(let i=-2;i<=2;i++){
   const h=[26,18,24,35,19][i+2];
   draw('crystal',[8*i,h*.5-9,10],[15,h,14],i%2?'#6de1ff':'#acefff',0,.28,-i*.19);
  }
  b(-3,-8,42,6,'#218bdc',11,13);b(8,17,18,4,'#ecffff',0,20)
 }
 if(id==='stone'){
  for(let i=-2;i<=2;i++){
   const d=[16,24,22,29,17][i+2];
   draw('rock',[8*i,4+(i%2)*4,i%2?5:12],[d*.88,d,d*.82],i%2?'#615777':'#92889c',.23*i,.45,.36*i)
  }
  b(10,15,7,4,'#b7b5cd',10,5,.15,'rock');
  b(-9,12,8,7,'#b7b5cd',10,6,-.18,'rock')
 }
 if(id==='ice'){
  b(0,-14,48,6,'#2682cb',0,17);
  for(let i=-2;i<=2;i++){
   b(i*9,1,8.8,i%2?35:29,i%2?'#50c7ff':'#83ebff',0,14,0,'box');
   b(i*9-1,6,2,i%2?19:13,'#ddffff',7,1)
  }
  b(0,12,46,4,'#eaffff',0,15)
 }
 if(id==='brick'){for(let i=0;i<3;i++)for(let j=0;j<3;j++)b((j-1)*14,(i-1)*11,13.6,10.7,(j+i)%2?'#cf6039':'#f49053',0,10)}
}
// Peripheral objects live on the same table. The camera fog keeps them behind the puzzle.
function nursery(set,draw,shade,off,clock){
 shade(-6,117,134,46,-1370);
 set(-8,90,-1100,.41);
 draw('ball',[0,0,0],[91,80,91],'#4f478d');
 draw('bar',[0,22,0],[86,11,86],'#694e98');
 draw('bar',[0,28,0],[77,3,77],'#503455');
 for(let i=0;i<16;i++){
  let a=i*2.4,x=Math.cos(a)*33,z=Math.sin(a)*32,h=47+(i%4)*12;
  draw('bar',[x*.39,h*.55,z*.39],[4,h,4],'#248262',0,0,-x*.012);
  for(let j=0;j<6;j++){
   let u=j*Math.PI/3+a+.045*Math.sin(clock*1.3+i);
   draw('ball',[x+10*Math.cos(u),h+4*Math.sin(u),z+10*Math.sin(u)],[30,8,14],
     ['#09ac60','#0c784a','#5dc552'][j%3],.32,-u,.34)
  }
  draw('ball',[x,h+3,z],[10,10,10],'#97c044')
 }
 shade(284,72,359,76,-1380);
 set(291,-3,-1100,.57,-.34);
 draw('disc',[0,0,0],[363,11,363],'#d38d3f');
 draw('disc',[0,6,0],[358,4,358],'#ffb144');
 draw('disc',[0,8,0],[276,2,276],'#ffedcf');
 for(let x of [-63,63])for(let z of [-40,40])draw('soft',[x,35,z],[24,54,24],'#276fc4');
 draw('soft',[0,66,0],[171,16,126],'#398df4');
 shade(-13,438+off*.55,128,41,-1320);
 set(-20,424+off*.55,-1100,.79,.57);
 draw('soft',[0,0,0],[111,8,95],'#6b75cc');
 for(let side of [-1,1]){
  draw('soft',[side*26,5,0],[53,7,91],'#fff2cc',0,0,side*.08);
  for(let j=0;j<5;j++)draw('box',[side*26,10,-34+9*j],[34,2,3],'#dfac87');
  draw('box',[side*26,10,22],[34,2,27],side>0?'#69cca8':'#ff7584');
  draw('ball',[side*26,11,22],[17,3,16],'#ffdc59')
 }
}
