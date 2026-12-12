let weekStart=null
const personal={name:'Personal task',id:'personal-task',kind:'Work'}
function shiftWeek(n){
 weekStart=n?addDays(weekStart||monday(todayKey()),n*7):monday(todayKey())
 focusDay=n?weekStart:todayKey()
 render()
}
function gapPicker(date,start,end){
 focusDay=date
 slotForm(start,end)
}
function dashboardItem(t){
 const i=targets().indexOf(t)
 return `<div class="courseRow"><div class="grow"><h3>${escapeHtml(t.name)}</h3>${timeMetric(t)}</div>${button(icon('BookOpen')+'View files','allFiles('+i+')')}${button('Practise','openLesson('+i+')')}</div>`
}
function allFiles(i){
 const t=targets()[i]
 dialogBox('Subject files',`<h3>${escapeHtml(t.name)}</h3>${resources(t)||'<small>No Classroom files linked.</small>'}
 ${t.link?anchor(t.link,'Open course'):''}<h3>Practice units</h3>${unitsFor(t).map((u,k)=>button(escapeHtml(u.name)+' · '+u.facts.length+' passages','readUnit('+i+','+k+')')).join('')||'<small>No units added yet.</small>'}
 <div class="tools">${button('Open practice',"$('modal').close();openLesson("+i+')')}</div>
 <h3>Notebook uploads</h3><div id="myFiles">Loading…</div><p id="fileState" role="status"></p>${button('Open notebook',"$('modal').close();go(4)") }`)
 loadUploads(t.id)
}
function topNav(){
 const entries=[[0,'Dashboard'],[1,'Planner'],[10,'Subjects'],[12,'Skills'],[11,'Practice'],[4,'Notebook']]
 return `<nav aria-label="Main navigation">${entries.map(([i,name])=>button(name,i===1?'openWeek()':'go('+i+')',page===i||i===11&&[2,7,8].includes(page)?'on':'')).join('')}
 ${button(icon('Menu')+'More','morePages()','primary')}</nav>`
}
function morePages(){
 dialogBox('More',`<div class="menuList">${[9,3,5,6].map(i=>button(icon(navIcons[i])+titles[i],"$('modal').close();go("+i+")")).join('')}${button('Privacy and access','privacyInfo()')}${button('Exit account','exitAccount()')}</div>`)
}
// Recognise the eight-column campus grid by its geometry and colour bands.
// Read occupancy separately from OCR so a missed course code never creates a false gap.
function campusGrid({width:w,height:h,data}){
 if(w<600||Math.abs(w/h-4.5)>.16)return null
 function density(x,y,dx,dy){
  let dark=0,n=0
  for(let j=Math.round(y*h);j<Math.round((y+dy)*h);j++)
   for(let i=Math.round(x*w);i<Math.round((x+dx)*w);i++){
    const k=4*(j*w+i)
    if(data[k]+data[k+1]+data[k+2]<420)dark++
    n++
   }
  return dark/n
 }
 if(density(.01,.11,.98,.075)<.62||density(.005,.22,.05,.76)<.6||density(.08,.005,.9,.065)>.25)return null
 const blocks=[]
 for(let r=0;r<6;r++)for(let c=0;c<8;c++){
  const x=.06+c*.1175,y=.202+r*.133
  if(density(x+.01,y+.024,.0975,.083)<.012)continue
  const start=(9+c)*60
  blocks.push({grid:'campus8',weekday:r+1,start:clock(start),end:clock(start+(c===7?90:50)),name:'Class '+(c+1)})
 }
 return blocks.length?blocks:null
}
function useGrid(){
 const img=$('previewPhoto'),canvas=document.createElement('canvas')
 canvas.width=img.naturalWidth;canvas.height=img.naturalHeight
 const ctx=canvas.getContext('2d')
 ctx.drawImage(img,0,0)
 const grid=campusGrid(ctx.getImageData(0,0,canvas.width,canvas.height))
 if(!grid)return false
 if(draft.length&&!confirm('Replace the class rows in this preview with the detected timetable? Your saved timetable stays unchanged until confirmation.'))return true
 draft=grid;showDraft()
 $('scanStatus').textContent=grid.length+' occupied cells found. Check Mon–Sat, 9 am–5:30 pm and edit the class labels if needed. Confirm to display all free periods.'
 scanPhoto(grid)
 return true
}
// Keep occupied cells even where the course label cannot be recognised.
function readGridNames(grid,words,w,h){
 let count=0
 for(const b of grid){
  const c=minutes(b.start)/60-9,r=b.weekday-1
  const text=words.filter(({bbox:a})=>{
   const x=((a.x0+a.x1)/2/w-.06)/.1175,y=((a.y0+a.y1)/2/h-.2)/.133
   return Math.floor(x)===c&&Math.floor(y)===r
  }).sort((a,b)=>a.bbox.x0-b.bbox.x0).map(word=>word.text).join(' ').toUpperCase()
  const match=text.match(/\b([A-Z]{2,6})\s*[-.]?\s*(\d{3,4})/)
  if(match&&/^Class \d+$/.test(b.name)){b.name=match[1]+match[2];count++}
 }
 return count
}
function hasCampusPeriods(p){
 return p.classes.some(c=>c.grid==='campus8'||/^Class [1-8]$/.test(c.name)&&c.start===clock((8+Number(c.name.slice(-1)))*60))
}
function periodList(p,date){
 const free=freePeriods(p,date)
 if(!hasCampusPeriods(p)||weekDay(date)===0)return free
 const bells=Array.from({length:8},(_,i)=>({start:clock(540+i*60),end:clock(590+i*60+(i===7?40:0))}))
 return free.flatMap(g=>{
  const times=[g.start,...bells.flatMap(b=>[b.start,b.end]).filter(t=>t>g.start&&t<g.end),g.end]
  return times.slice(1).map((end,i)=>{
   const start=times[i]
   return {start,end,extra:!bells.some(b=>start>=b.start&&end<=b.end)}
  })
 })
}
function nextClass(p,date,end){
 const next=p.classes.filter(c=>c.weekday===weekDay(date)&&c.start>=end).sort((a,b)=>a.start.localeCompare(b.start))[0]
 return next?'Next · '+escapeHtml(next.name)+' at '+asTime(next.start):'No later class'
}
function dayTiles(date,gaps){
 const p=user.plan
 const tasks=p.slots.filter(s=>s.date===date)
 const tile=g=>{
  if(g.target){
   const i=p.slots.indexOf(g)
   return `<div class="periodTask ${g.done?'checked':''}">${removeButton(i)}<small>${times(g)}</small><strong>${escapeHtml(g.note||g.name)}</strong>${taskActions(i)}</div>`
  }
  return button('<strong>＋ '+times(g)+'</strong><small>'+nextClass(p,date,g.end)+'</small>',"gapPicker('"+date+"','"+g.start+"','"+g.end+"')",'periodTile')
 }
 const main=[...gaps.filter(g=>!g.extra),...tasks].sort((a,b)=>a.start.localeCompare(b.start))
 const other=gaps.filter(g=>g.extra)
 return `<div class="periodDay"><div class="gapSet">${main.map(tile).join('')||'<small>No open class periods</small>'}</div>
 ${other.length?'<details><summary>Breaks and outside class hours · '+other.length+'</summary><div class="gapSet">'+other.map(tile).join('')+'</div></details>':''}</div>`
}
function removeButton(i){
 return button('× <span>Remove</span>','removeTask('+i+')','removeTask')
}
function removeTask(i){
 const s=user.plan.slots[i]
 if(s&&confirm('Remove “'+(s.note||s.name)+'” on '+prettyDate(s.date)+' only?'))cancelSlot(i)
}
function checkIn(i){
 const s=user.plan.slots[i]
 if(!s||s.done||s.date>todayKey())return
 s.checkedIn=new Date().toISOString()
 save();render()
}
function taskActions(i){
 const s=user.plan.slots[i]
 const action=s.done?button('Undo completion','completeSlot('+i+')'):s.date>todayKey()?'<small>Planned</small>':s.checkedIn?button('Mark complete','completeSlot('+i+')','primary'):button('Check in','checkIn('+i+')','primary')
 return '<div class="taskButtons">'+action+(!s.done&&!s.checkedIn?link('Edit','editSlot('+i+')'):'')+'</div>'
}
let lastDay=localDate(new Date())
function refreshCalendar(){
 const now=todayKey()
 if(now===lastDay||!user||$('modal').open)return
 const newWeek=monday(now)!==monday(lastDay)
 if(newWeek){weekStart=null;focusDay=now}
 else if(focusDay===lastDay)focusDay=now
 lastDay=now
 if(page===0||page===1)render()
}
window.addEventListener('focus',refreshCalendar)
document.addEventListener('visibilitychange',refreshCalendar)
if(window.setInterval)window.setInterval(refreshCalendar,30000)
function tsvWords(text=''){
 return text.split(/\r?\n/).map(l=>l.split('\t')).filter(r=>r[0]==='5'&&r[11]).map(r=>({
  text:r[11],bbox:{x0:+r[6],x1:+r[6]+Number(r[8]),y0:+r[7],y1:+r[7]+Number(r[9])}
 }))
}
