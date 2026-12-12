const weekdays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
function localDate(d){
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
function minutes(time){
 const [h,m]=time.split(':').map(Number)
 return h*60+m
}
function clock(min){
 return String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0')
}
function newPlan(){
 return {from:'08:00',until:'21:00',classes:[],goals:[],courses:[],slots:[],finished:[],windowByDay:{}}
}
function blocksFromText(text){
 const blocks=[]
 for(const line of text.split(/\n/)){
   const weekday=weekdays.findIndex(d=>new RegExp('\\b'+d+'[a-z]*\\b','i').test(line))
   const times=[...line.matchAll(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\s*(am|pm)?\b/gi)]
   if(weekday<0||times.length!==2)continue
   const [start,end]=times.map(([,h,m,meridian])=>{
     let hour=Number(h)
     if(meridian)hour=hour%12+(meridian.toLowerCase()==='pm'?12:0)
     return clock(hour*60+Number(m))
   })
   if(end<=start)continue
   const name=line.replace(/\b(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\b/i,'')
    .replace(times[0][0],'').replace(times[1][0],'').replace(/^[\s|:–-]+|[\s|:–-]+$/g,'').trim()
   blocks.push({weekday,start,end,name:name.slice(0,80)||'Class'})
 }
 return blocks
}
function weekDay(date){return new Date(date+'T12:00:00').getDay()}
function overlap(a,b){return a.start<b.end&&a.end>b.start}
function windowFor(p,date){
 return p.windowByDay[weekDay(date)]||{start:p.from,end:p.until}
}
function occupied(p,date,ignore){
 return [...p.classes.filter(c=>c.weekday===weekDay(date)),...p.slots.filter(s=>s.date===date&&s.id!==ignore)]
   .sort((a,b)=>a.start.localeCompare(b.start))
}
function freePeriods(p,date,ignore){
 const hours=windowFor(p,date)
 let cursor=hours.start
 const free=[]
 for(const event of occupied(p,date,ignore)){
   if(event.end<=cursor||event.start>=hours.end)continue
   if(event.start>cursor)free.push({start:cursor,end:event.start})
   if(event.end>cursor)cursor=event.end
 }
 if(cursor<hours.end)free.push({start:cursor,end:hours.end})
 return free
}
function sessionFits(p,row){
 return row.start<row.end&&freePeriods(p,row.date,row.id).some(g=>row.start>=g.start&&row.end<=g.end)
}
function duration(r){return minutes(r.end)-minutes(r.start)}
function monday(date){
 const d=new Date(date+'T12:00:00')
 d.setDate(d.getDate()-(d.getDay()+6)%7)
 return localDate(d)
}
function addDays(date,n){
 const d=new Date(date+'T12:00:00')
 d.setDate(d.getDate()+n)
 return localDate(d)
}
function weeklyMinutes(p,id,date,onlyDone){
 const first=monday(date)
 const last=addDays(first,6)
 return p.slots.filter(s=>s.target===id&&s.date>=first&&s.date<=last&&(!onlyDone||s.done))
   .reduce((sum,s)=>sum+duration(s),0)
}
