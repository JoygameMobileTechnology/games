// All rows use stable lane IDs, including during recentering and replacement.
// Moves are [source ID, one-based row, destination ID]. Fruits read top down.
const Puzzle=(()=>{
 function start(order){
   let lane=(p,i)=>({id:i+1,p,s:order.fruit[i]});
   const all=Array.from(order.pails,lane);
   return {lanes:all.slice(0,order.visible),queue:all.slice(order.visible),shelf:'',cap:order.cap};
 }
 function legal(b,a,i,d){
   return a!==d&&i>=0&&i<a.s.length&&d.s.length+a.s.length-i<=b.cap&&(!d.s||d.s.endsWith(a.s[i]));
 }
 function moves(b){
   const list=[];
   for(const a of b.lanes)for(const d of b.lanes)
     for(let i=Math.max(0,a.s.length+d.s.length-b.cap);i<a.s.length;i++)
       if(legal(b,a,i,d))list.push([a.id,i+1,d.id]);
   return list;
 }
 const lane=(b,id)=>b.lanes.find(l=>l.id===id);
 function transfer(b,[from,row,to]){
   let a=lane(b,from),d=lane(b,to),i=row-1;
   if(!a||!d||!legal(b,a,i,d))return null;
   const s=d.s+a.s.slice(i),harvest=s===d.p.repeat(b.cap);
   let lanes=b.lanes.map(l=>l===a?{...a,s:a.s.slice(0,i)}:l===d?{...d,s}:l);
   if(!harvest)return {...b,lanes};
   lanes=lanes.filter(l=>l.id!==to);
   if(b.queue.length)lanes.push(b.queue[0]);
   return {...b,lanes,queue:b.queue.slice(1),shelf:b.shelf+d.p};
 }
 const key=b=>b.lanes.map(l=>l.id+':'+l.s).join(',')+'|'+b.queue.map(l=>l.id+':'+l.s).join(',');
 const won=b=>!b.queue.length&&b.lanes.every(l=>l.p==='-');
 function cost(b){
   let c=18*b.queue.length;
   for(let {p,s} of b.lanes){
     if(p!=='-')c+=10;
     if(!s)continue;
     c+=4;
     let ok=true;
     for(let i=0;i<s.length;i++){
       if(i&&s[i]!==s[i-1])c+=5;
       if(p!==s[i])ok=false;
       if(ok)c-=1.4;
     }
   }
   return c;
 }
 // Best-first search. Keep less attractive splits in the frontier for tight boards.
 function solve(board,limit=6000){
   const queue=[],seen=new Set([key(board)]);
   function push(node){
     let i=queue.length;
     while(i>0&&queue[(i-1)>>1].score>node.score){queue[i]=queue[(i-1)>>1];i=(i-1)>>1}
     queue[i]=node;
   }
   function pop(){
     const first=queue[0],v=queue.pop();let i=0;
     if(queue.length){
       while(i*2+1<queue.length){
         let j=i*2+1;if(j+1<queue.length&&queue[j+1].score<queue[j].score)j++;
         if(queue[j].score>=v.score)break;
         queue[i]=queue[j];i=j;
       }
       queue[i]=v;
     }
     return first;
   }
   push({b:board,path:[],score:0});
   while(queue.length&&limit-->0){
     const {b,path}=pop();
     for(const m of moves(b)){
       let next=transfer(b,m),k=key(next);
       if(seen.has(k))continue;
       seen.add(k);
       if(won(next))return [...path,m];
       push({b:next,path:[...path,m],score:cost(next)+path.length*1.3});
     }
   }
   return null;
 }
 return {start,legal,lane,moves,transfer,won,key,solve};
})();
if(typeof module!=='undefined')module.exports=Puzzle;
