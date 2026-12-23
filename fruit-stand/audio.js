// Offset, pitch, end pitch, seconds, gain. Plucked soft sine and triangle voices.
const phrases={
 grab:[[0,290,535,.135,.32]],
 land:[[0,370,155,.105,.29],[.014,780,390,.07,.09]],
 ripe:[262,330,392,524,660,786].map((n,i)=>[i*.069,n*.94,n,.32,.21]),
 piece:[523,659,784,1047].map((n,i)=>[i*.075,n*.99,n,.3,.2]),
 win:[392,523,659,784,1047,784,523].map((n,i)=>[[0,.135,.26,.42,.61,.61,.61][i],n*.985,n,.44,i<4?.24:.16])
};
function makeSound(){
 const sfx=SonarAudio.createAudio({storageKey:'fruitStand.sound',volume:.48,maxVoices:18});
 function play(id){
   if(sfx.isMuted())return;
   const pitch=.98+Math.random()*.04;
   if(phrases[id])for(const [t,a,b,d,g] of phrases[id])sfx.tone(a*pitch,b*pitch,d,'sine',g,t);
   else if(id==='error'){sfx.tone(210,150,.13,'triangle',.14);sfx.tone(170,116,.16,'triangle',.12,.08)}
   else sfx.play(id);
 }
 return {play,toggle:()=>sfx.toggleMute(),muted:()=>sfx.isMuted()};
}
if(typeof module!=='undefined')module.exports=phrases;
