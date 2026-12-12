// Online logistic regression. Replay each learner's records in arrival order.
// Calculate every prediction before observing its label (test-then-train).
function train(events,items=courses) {
 const weights=[0,0,0,0,0,0]
 const stats=items.map(()=>({count:0,hits:0,recent:[],levels:[0,0,0]}))
 let loss=0, baseline=0, hits=0
 function features(t,d){
   const s=stats[t]
   const recent=s.recent.reduce((a,b)=>a+b,0)
   return [1,d-1,2*(s.hits+1)/(s.count+2)-1,2*(recent+1)/(s.recent.length+2)-1,
     Math.min(s.count/12,1),2*(hits+2)/(stats.reduce((n,r)=>n+r.count,0)+4)-1]
 }
 const probability=x=>1/(1+Math.exp(-x.reduce((a,v,i)=>a+v*weights[i],0)))
 events.forEach(({t,d,ok},i)=>{
   const x=features(t,d), p=probability(x)
   loss+=(ok-p)**2
   baseline+=(ok-(hits+1)/(i+2))**2
   const rate=.45/Math.sqrt(1+i/35)
   x.forEach((v,j)=>weights[j]+=rate*((ok-p)*v-.005*weights[j]))
   const s=stats[t]
   s.count++
   s.levels[d]++
   s.hits+=ok
   hits+=ok
   s.recent.push(ok)
   if(s.recent.length>5)s.recent.shift()
 })
 const predict=(t,d)=>probability(features(t,d))
 function level(t){
   const s=stats[t]
   if(s.count<3)return 0
   const options=[0,1,2].filter(d=>!d||s.levels[d-1]>=2)
   return options.sort((a,b)=>Math.abs(predict(t,a)-.75)-Math.abs(predict(t,b)-.75))[0]
 }
 // Policy: sample new topics, then blend estimated difficulty and observed evidence.
 const score=t=>stats[t].count? .55*predict(t,1)+.45*(stats[t].hits+1)/(stats[t].count+2):0
 const order=stats.map((_,i)=>i).sort((a,b)=>score(a)-score(b))
 return {weights,order,predict,stats,level,hits,loss:loss/events.length,baseline:baseline/events.length}
}
