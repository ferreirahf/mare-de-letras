function puzzle(level,words,groups){
 let seed=1234567
 for(const c of level) seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function mix(a){for(let i=a.length-1;i;i--){let j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 const num=BigInt(level), n=Number(num>500n?500n:num)
 const size=n<=6?4:n<=20?5:n<=50?6:n<=100?7:n<=180?8:9
 const pool=groups[size], limit=Math.min(pool.length,Math.max(30,n*5))
 const pick=Number((num*313n+17n)%BigInt(limit))
 const goal=n<=3?4:n<=10?5:n<=20?6:n<=40?7:n<=70?8:n<=100?9:n<=150?10:n<=220?11:n<=300?12:13
 let source=pool[pick].map(i=>words[i])
 if(n===1)source=['AMOR','RAMO','MAR','ARO']
 let best
 for(let run=0;run<12;run++){
  let positions=[], cells=new Map(),l=0,r=0,t=0,b=0
  function place(w,x,y,d){
   let keys=[]
   for(let c of w){
    const k=x+','+y
    cells.set(k,{x,y,c,d:cells.has(k)?2:d})
    keys.push(k);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
    x+=1-d;y+=d
   }
   positions.push({w,keys})
  }
  place(source[0],0,0,run%2)
  for(const w of mix(source.slice(1)).sort((a,b)=>n>10?b.length-a.length:0)){
   let choice,score=Infinity
   for(const a of cells.values()){
    if(a.d===2)continue
    for(let i=0;i<w.length;i++){
     if(a.c!==w[i])continue
     const dx=a.d,dy=1-dx,x=a.x-i*dx,y=a.y-i*dy
     const has=(u,v)=>cells.has(u+','+v)
     if(has(x-dx,y-dy)||has(x+w.length*dx,y+w.length*dy))continue
     let crosses=0,ok=true
     for(let j=0;j<w.length;j++){
      const u=x+j*dx,v=y+j*dy,old=cells.get(u+','+v)
      if(old){if(old.c!==w[j]||old.d!==a.d){ok=false;break}crosses++}
      else if(has(u+dy,v+dx)||has(u-dy,v-dx)){ok=false;break}
     }
     if(!ok||crosses===w.length)continue
     const width=Math.max(r,x+(w.length-1)*dx)-Math.min(l,x)+1,height=Math.max(b,y+(w.length-1)*dy)-Math.min(t,y)+1
     const cost=Math.max(width,height)*3+width+height-crosses*4+rand()*3
     if(cost<score){choice=[w,x,y,dy];score=cost}
    }
   }
   if(choice)place(...choice)
   if(positions.length>=goal)break
  }
  const width=r-l+1,height=b-t+1
  const cost=Math.max(width,height*1.1)+.15*(width+height)-positions.length*10
  if(!best||cost<best.cost)best={cost,width,height,l,t,positions,cells}
  if(positions.length>=goal&&Math.max(width,height)<=size+2)break
 }
 best.letters=mix([...source[0]])
 return best
}
if(typeof module!=='undefined')module.exports=puzzle
