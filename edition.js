const minsLabel=n=>[Math.floor(n/60)?Math.floor(n/60)+'h':'',n%60?n%60+'m':''].filter(Boolean).join(' ')||'0m'
function weekPanel(){
 const p=user.plan,start=weekStart||monday(todayKey())
 const days=Array.from({length:7},(_,i)=>addDays(start,i))
 const rows=days.map(d=>periodList(p,d))
 const schedule=hasCampusPeriods(p)
 const sum=list=>list.reduce((n,g)=>n+duration(g),0)
 const other=(g,i)=>g.extra||(schedule&&weekDay(days[i])===0)
 const onCampus=rows.reduce((n,list,i)=>n+sum(list.filter(g=>!other(g,i))),0)
 const extra=sum(rows.flat())-onCampus
 const slots=p.slots.filter(s=>days.includes(s.date))
 const label=d=>new Date(d+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
 return `<section class="weekPanel card freeWeek"><div class="eyebrow">${label(start)} — ${label(days[6])}</div>
 <div class="spread"><h2>Free periods</h2><div class="turn">${button('← Previous','shiftWeek(-1)')}${button('This week','shiftWeek(0)')}${button('Next →','shiftWeek(1)')}</div></div>
 <div class="measures"><div><b>${minsLabel(onCampus)}</b><small>${schedule?'Free timetable periods':'Available in study hours'}</small></div>
 ${schedule?'<div><b>'+minsLabel(extra)+'</b><small>Breaks and outside hours</small></div>':''}
 <div><b>${minsLabel(sum(slots))}</b><small>Time booked</small></div>
 <div><b>${slots.filter(s=>s.done).length} / ${slots.length}</b><small>Tasks completed</small></div></div>
 <div class="spread weekTools"><p>${p.classes.length?'Open a day to plan a task. Use the planner for your full timetable.':'Confirm your timetable to exclude class hours.'}</p><div class="tools">${button('Study hours','hoursForm()')}${button('Upload timetable ↗','timetable()','primary')}</div></div>
 ${days.map((date,i)=>{
 const tasks=slots.filter(s=>s.date===date)
 const free=sum(rows[i].filter(g=>!other(g,i)))
 const dayName=new Date(date+'T12:00:00').toLocaleDateString('en',{weekday:'long'})
 return `<details class="chapter dayRow" ontoggle="if(this.open)focusDay=this.dataset.date" data-date="${date}" ${date===focusDay||(!days.includes(focusDay)&&i===0)?'open':''}><summary><small>${date.slice(-2)}</small><strong>${dayName}${date===todayKey()?' •':''}</strong><em>${tasks.length?tasks.length+' planned · ':''}${schedule&&weekDay(date)===0?minsLabel(sum(rows[i]))+' outside hours':minsLabel(free)+' free'}</em></summary><div class="dayTools">${button('See day schedule →',"setFocus('"+date+"');go(1)",'link')}</div>${dayTiles(date,rows[i])}</details>`
 }).join('')}</section>`
}
function openWeek(){
 const first=weekStart||monday(todayKey())
 if(monday(focusDay)!==first)focusDay=first===monday(todayKey())?todayKey():first
 go(1)
}
function quickLinks(){
 return `<div class="tools shortcuts">${button(icon('CalendarDays')+'Today',"focusDay=todayKey();weekStart=monday(focusDay);go(1)",'primary')}${button(icon('Plus')+'Plan a task','chooseGap()')}${button(icon('BookOpen')+'Find files','pickResource()')}${button(icon('ListChecks')+'Start practice','go(11)')}${button('My progress','go(3)')}</div>`
}
function chooseGap(){
 const start=weekStart||monday(todayKey())
 const date=monday(focusDay)===start?focusDay:start
 dialogBox('Plan a task',`<label>Day<input id="gapDate" type="date" value="${date}" onchange="showGaps()"></label><div id="gapList"></div>`)
 showGaps()
}
function showGaps(){
 const d=$('gapDate').value
 if(!d){$('gapList').textContent='Choose a date.';return}
 const periods=periodList(user.plan,d)
 const list=extra=>periods.filter(g=>!!g.extra===extra).map(g=>button(times(g),"gapPicker('"+d+"','"+g.start+"','"+g.end+"')")).join('')
 const secondary=list(true)
 $('gapList').innerHTML=`<small>${prettyDate(d)} · Available times</small><div class="tools">${list(false)||'No free periods'}</div>${secondary?'<details><summary>Breaks and outside hours</summary><div class="tools">'+secondary+'</div></details>':''}`
}
function setDuration(event,n){
 event.preventDefault()
 const start=$('slotStart').value,date=$('studyDate').value
 if(!start||!date)return
 const end=minutes(start)+n
 if(end>=1440||!freePeriods(user.plan,date,$('slotStart').dataset.id).some(g=>g.start<=start&&clock(end)<=g.end)){
  $('slotError').textContent='That duration would overlap another booking or exceed study hours.'
  return
 }
 $('slotEnd').value=clock(end);$('slotError').textContent=''
}
function pickResource(){
 dialogBox('Find files',`<input type="search" aria-label="Find a subject" placeholder="Search subjects or skills" oninput="filterResources(this.value)"><div class="resourcePicker">${targets().map((t,i)=>button(escapeHtml(t.name)+' ↗','allFiles('+i+')')).join('')||'<p>Add a subject or skill first.</p>'}</div>`)
}
function filterResources(value){
 for(const el of document.querySelectorAll('.resourcePicker button'))el.hidden=!el.textContent.toLowerCase().includes(value.toLowerCase())
}
function readUnit(i,k){
 const u=unitsFor(targets()[i])[k]
 dialogBox(escapeHtml(u.name),button('← All files','allFiles('+i+')')+u.facts.map(f=>`<div class="passage"><small>Page ${escapeHtml(f.page)}</small><p>${escapeHtml(f.text)}</p></div>`).join(''))
}
function findCourse(value){
 let count=0
 for(const el of document.querySelectorAll('.studyChoice')){
  el.hidden=!el.dataset.course.toLowerCase().includes(value.toLowerCase().trim())
  if(!el.hidden)count++
 }
 $('emptySearch').hidden=count!==0
}
function modeTip(){
 $('modeTip').textContent=['Adaptive adjusts hints using your results.','Choose one of four terms. Only questions with four options are included.','Type the missing term with its first letter as a clue.','Type the missing term without hints. Capitalisation is ignored.'][Number($('mode').value)+1]
}
function practiceError(text){
 const el=$('practiceFeedback')
 if(!el)return message(text)
 el.textContent=text
 el.scrollIntoView?.({block:'nearest'})
}
function studySelection(){
 return Array.from(document.querySelectorAll('.unitPick:checked'),box=>unitsFor(targets()[currentTopic])[+box.value]).filter(Boolean)
}
function paperCount(){
 const bank=unitBank(studySelection())
 $('paperCount').textContent=bank.length+' usable passages · '+new Set(bank.map(f=>f.term.toLowerCase())).size+' concepts'
 $('practiceFeedback').textContent=''
}
function beginCards(){
 const questions=shuffle(unitBank(studySelection())).slice(0,Number($('length').value))
 if(!questions.length)return practiceError('Choose one or more units with readable notes.')
 session={cards:true,t:currentTopic,index:0,questions,again:[],revealed:false}
 go(7)
}
function cardView(s,f,name){
 if(!f)return `<section class="card stack"><small>${name} · Self-review</small><h2>${s.questions.length-s.again.length} remembered · ${s.again.length} to revisit</h2><p>These self-ratings do not affect quiz accuracy.</p><div class="tools">${s.again.length?button('Review missed cards','repeatCards()','primary'):''}${button('Back to practice','openLesson('+s.t+')')}</div></section>`
 return `<section class="card stack deck"><div class="spread"><h2>${name}</h2><small>Flashcard ${s.index+1} of ${s.questions.length}</small></div>${track(s.index/s.questions.length)}
 <div class="stage"><button class="flipCard" onclick="turnCard()" aria-label="Reveal answer" id="flip"><span class="face front"><small>Fill the gap</small><strong>${escapeHtml(f.prompt)}</strong><small>Tap to flip ↻</small></span>
 <span class="face reverse"><strong>${escapeHtml(f.term)}</strong><span>${escapeHtml(f.text)}</span><small>${escapeHtml(f.unit)} · p. ${escapeHtml(f.page)}</small></span></button></div>
 <div class="tools" id="ratings" hidden>${button('Study again','rateCard(false)')}${button('I knew it','rateCard(true)','primary')}</div>${link('End review','openLesson('+s.t+')')}</section>`
}
function turnCard(){
 session.revealed=!session.revealed
 $('flip').classList.toggle('turned',session.revealed)
 $('flip').setAttribute('aria-label',session.revealed?'Show question':'Reveal answer')
 $('ratings').hidden=!session.revealed
}
function rateCard(knew){
 if(!session.revealed)return
 if(!knew)session.again.push(session.questions[session.index])
 session.index++;session.revealed=false;render()
}
function repeatCards(){
 session.questions=session.again;session.again=[];session.index=0;render()
}
document.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const card=e.target.closest('.starter .card,.studyChoice,.periodTile,.agenda .taskRow')
 if(!card)return
 const r=card.getBoundingClientRect()
 card.style.setProperty('--rx',((.5-(e.clientY-r.top)/r.height)*5)+'deg')
 card.style.setProperty('--ry',(((e.clientX-r.left)/r.width-.5)*6)+'deg')
})
