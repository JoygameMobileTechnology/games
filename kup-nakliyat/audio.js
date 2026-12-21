'use strict';
const Sound=(()=>{
 let context,gain,voices=0,last={},tune=new Audio(DATA.assets.gamemusic);
 tune.loop=true;tune.volume=.11;
 const banks={},notes={tap:[540],confirm:[530,786],error:[175,132],slide:[310],spawn:[460],grab:[770],load:[220],land:[164],upgrade:[517,644,774],claim:[350,566,703,844,1124],win:[523,659,784,1046,988,1175,1568],failed:[440,349,294,196],coin:[1150],depart:[148],blocked:[255,200],layer:[700,880]};
 function sync(){
  if(!context)return;
  gain.gain.setTargetAtTime(user.sound&&!document.hidden?.18:0,context.currentTime,.008);
  if(user.music&&!document.hidden)tune.play().catch(()=>{});else tune.pause();
  if(!user.sound||document.hidden)for(let a of Object.values(banks))a.pause()
 }
 function init(){
  if(!context){context=new AudioContext();gain=context.createGain();gain.connect(context.destination);sync()}
  if(context.state==='suspended')context.resume()
 }
 function play(k){
  if(!context||!user.sound||document.hidden)return;
  let t=context.currentTime;if(t-(last[k]??-1)<.066)return;last[k]=t;
  const small=['load','land','spawn','grab','coin'].includes(k);
  let file=({grab:['pop1','pop2','pop3','pop4','pop5'][Math.random()<.6?2:[0,1,3,4][Math.random()*4|0]],load:'loadSound',depart:'departSound',break:'chainbreak',empty:'box-done',confirm:'Select'})[k]||k;
  if(DATA.assets[file]&&/wav$/.test(DATA.assets[file])){
   const audio=banks[file]??=new Audio(DATA.assets[file]);audio.volume=small?.065:.16;audio.playbackRate=.97+Math.random()*.06;audio.currentTime=0;audio.play().catch(()=>{})
  }
  (notes[k]||[]).forEach((hz,i)=>{
   if(voices>=18)return;voices++;
   let a=context.createOscillator(),v=context.createGain(),start=t+i*(k==='win'?.12:.078),len=small?.075:k==='win'||k==='failed'?.32:.14;
   a.type=k==='error'||(k==='land'||k==='load')?'triangle':'sine';a.frequency.setValueAtTime(hz*(.97+Math.random()*.06),start);
   a.frequency.exponentialRampToValueAtTime(hz*(k==='slide'?2.8:(k==='land'||k==='load')?.36:small?1.35:1.02),start+len);
   v.gain.setValueAtTime(0,start);v.gain.linearRampToValueAtTime(small?.115:.38,start+.008);v.gain.exponentialRampToValueAtTime(.0001,start+len);
   a.connect(v).connect(gain);a.start(start);a.stop(start+len+.01);a.onended=()=>voices--
  });
  if(k==='slide'){
   const b=context.createBuffer(1,context.sampleRate*.22,context.sampleRate),a=b.getChannelData(0);
   for(let i=0;i<a.length;i++)a[i]=(.5-Math.random())*Math.sin(Math.PI*i/a.length)*.56;
   let source=context.createBufferSource(),filter=context.createBiquadFilter();source.buffer=b;filter.frequency.value=1100;source.connect(filter).connect(gain);source.start()
  }
 }
 return {init,sync,play}
})();
