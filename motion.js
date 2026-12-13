const escUI=escapeHtml
const menuUI=[[0,'LayoutDashboard','Dashboard'],[1,'CalendarDays','Planner'],[10,'BookOpen','Subjects'],[12,'Target','Skills & courses'],[11,'BrainCircuit','Practice'],[4,'NotebookPen','Notebook'],[3,'ChartNoAxesCombined','Progress'],[9,'Layers','Classroom'],[6,'Settings','Settings']]

const bUI=(txt,act,cls='quiet')=>button(txt,act,cls)
function navUI(){
return '<div class="brand">'+icon('Layers')+'Learnwise</div><nav aria-label="Main navigation">'+visibleMenu().map(([id,g,n],k)=>(k===0?'<small>Workspace</small>':k===4?'<small>Learning</small>':k===15?'<small>Account</small>':'')+bUI(icon(g)+n,'go('+id+')',page===id||id===11&&[2,7,8].includes(page)?'selected':'quiet')).join('')+bUI(icon('Menu')+'More','morePages()')+'</nav><div class="userInfo"><b>'+escUI((user.name||'Student').slice(0,1).toUpperCase())+'</b><div>'+escUI(user.name||'Student')+'<small>Student workspace</small></div></div>'
}
topNav=navUI
function workspaceHeader(){
 $('top').innerHTML='<div class="rowUI">'+(trail.length?bUI(icon('ChevronLeft')+'Back','backPage()'):'')+'<div><h1>'+escUI(titles[page])+'</h1><small id="status" role="status"></small></div></div><div class="rowUI">'+bUI(icon('Search')+'<span>Search</span><kbd>Ctrl K</kbd>','lookupUI()','finder')+bUI(icon('Plus')+'Plan a task','chooseGap()','mainUI')+'</div>'

 if(document.querySelector)document.querySelector('.finder').setAttribute('aria-label','Search Learnwise')
}
function lookupUI(){
 dialogBox('Search Learnwise','<input id="queryUI" type="search" aria-label="Search" placeholder="Find a subject, task, unit or page" oninput="resultsUI(this.value)"><div id="foundUI"></div>')
 resultsUI('');$('queryUI').focus()
}
function setFocusFromTask(i){
 const slot=user.plan.slots[i]
 if(!slot)return
 focusDay=slot.date
 weekStart=monday(focusDay)
 go(1)
}
function resultsUI(q){
 const list=[...targets().map((t,i)=>[t.name,'allFiles('+i+')']),...targets().flatMap((t,i)=>unitsFor(t).map((u,k)=>[u.name,'readUnit('+i+','+k+')'])),...user.plan.slots.map((s,i)=>[(s.note||s.name)+' · '+prettyDate(s.date),"setFocusFromTask("+i+")"]),...visibleMenu().map(([i,g,n])=>[n,'go('+i+')'])]
 $('foundUI').innerHTML=list.filter(([n])=>n.toLowerCase().includes(q.toLowerCase().trim())).map(([n,a])=>bUI(escUI(n)+icon('ChevronRight'),"$('modal').close();"+a)).join('')||'<p>No matches. Try a course name.</p>'
}
window.addEventListener('keydown',e=>{if(user&&!motionTour&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!$('modal').open){e.preventDefault();lookupUI()}})
function bookArt(){
return `<svg class="bookArt" viewBox="0 0 420 245" aria-hidden="true"><defs>
<linearGradient id="paperL" x2="1" y2=".4"><stop stop-color="#96ead7"/><stop offset=".6" stop-color="#f1fffb"/><stop offset="1" stop-color="#5aaf9f"/></linearGradient>
<linearGradient id="paperR" x2=".9" y2=".3"><stop stop-color="#66bba9"/><stop offset=".22" stop-color="#baf5df"/><stop offset="1" stop-color="#f6fff9"/></linearGradient>
<linearGradient id="board"><stop stop-color="#245b55"/><stop offset=".5" stop-color="#4eb097"/><stop offset="1" stop-color="#87e0bd"/></linearGradient>
<pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle r=".9" cx="1" cy="1" fill="#a8e9e0" opacity=".29"/></pattern>
<path id="leaf" d="M0 0 Q50 -39 127 -25 L117 80 Q44 66 0 105Z"/>
<g id="spreadUI"><use href="#leaf"/><use href="#leaf" transform="scale(-1 1)"/></g>
</defs><rect width="420" height="245" fill="url(#dots)"/>
<g fill="none" stroke="#8bdbc2" stroke-width=".7" opacity=".46" transform="rotate(-19 215 126)"><ellipse cx="215" cy="126" rx="199" ry="71"/><ellipse cx="215" cy="126" rx="184" ry="81"/><circle cx="25" cy="105" r="4" fill="white"/></g>
<g class="floatUI"><g transform="matrix(.97 .21 -.47 .91 237 80)">
<use href="#spreadUI" fill="#18473f" transform="translate(0 25) scale(1.08 1.05)" stroke="#479782" stroke-width="4"/>
<use href="#spreadUI" fill="url(#board)" transform="translate(0 21) scale(1.08 1.05)"/>
${Array.from({length:12},(_,i)=>'<use href="#spreadUI" fill="#c8efe4" stroke="#639d92" stroke-width=".7" transform="translate(0 '+(20-i*1.7)+') scale('+(1.04-i*.003)+' 1)"/>').join('')}
<use href="#leaf" fill="url(#paperL)" transform="scale(-1 1)"/><use href="#leaf" fill="url(#paperR)"/>
<path d="M26 -13 Q36 -19 47 -21 L41 59 L33 49 L20 63Z" fill="#167560"/>
${Array.from({length:6},(_,i)=>'<path d="M-103 '+(i*10-6)+' q45 -4 81 18" fill="none" stroke="#548d81" stroke-width="2" opacity=".46"/>').join('')}
<g fill="none" stroke="#64a792" stroke-width="1.6"><circle cx="80" cy="28" r="20"/><path d="M59 48L96 11 M56 54h43 M67 18l24 21"/></g></g></g>
<path fill="#adffe1" d="M91 30q1 14 13 16-12 1-13 16-2-15-14-16 12-2 14-16M364 130q1 11 11 12-10 1-11 12-1-11-11-12 10-1 11-12M313 26l3 7-3 7-3-7Z"/></svg>`
}
function highlightUI(){
 const now=clock(new Date().getHours()*60+new Date().getMinutes())
 let s=user.plan.slots.filter(x=>x.date===todayKey()&&!x.done).sort((a,b)=>Number(!!b.checkedIn)-Number(!!a.checkedIn)||Number(a.end<=now)-Number(b.end<=now)||a.start.localeCompare(b.start))[0],i=user.plan.slots.indexOf(s)
 return `<section class="focusUI"><div class="copyUI"><div class="stampUI"><i></i>${s?(s.checkedIn?'In progress':s.end<=now?'Unfinished task':'Next study task'):'Today'} · ${prettyDate(todayKey())}</div><h2>${s?escUI(s.note||s.name):'Plan your next session'}</h2><p>${s?escUI(findTarget(s.target)?.name||s.name)+' &nbsp;·&nbsp; '+times(s)+' &nbsp;·&nbsp; '+duration(s)+' min':'Pick a free period for a subject or skill.'}</p><div class="rowUI">${s?bUI(icon(s.checkedIn?'Check':'Play')+(s.checkedIn?'Mark complete':'Check in'),(s.checkedIn?'completeSlot':'checkIn')+'('+i+')','mainUI'):bUI('Find free time','chooseGap()','mainUI')}${s&&findTarget(s.target)?bUI(icon('BookOpen')+'Study material','allFiles('+targets().findIndex(t=>t.id===s.target)+')','ghostUI'):''}</div></div>${bookArt()}</section>`
}
function deskUI(){
 let d=focusDay,plan=user.plan,first=monday(d)
 const tabs=Array.from({length:7},(_,i)=>addDays(first,i)).map(date=>bUI(weekdays[weekDay(date)]+'<b>'+date.slice(8)+'</b>',"setFocus('"+date+"')",d===date?'activeUI':'quiet')).join('')
 let gaps=periodList(plan,d),slots=plan.slots.filter(x=>x.date===d)
 let main=gaps.filter(x=>!x.extra),extra=gaps.filter(x=>x.extra)
 function line(x){
 let slot=slots.includes(x),i=plan.slots.indexOf(x)
 return `<div class="eventUI ${slot?'bookedUI':''}"><div class="hourUI">${asTime(x.start)}<small>${asTime(x.end)}</small></div><div class="eventName"><strong>${slot?escUI(x.note||x.name):'Free period'}</strong><small>${slot?(x.done?'Completed · ':'')+escUI(findTarget(x.target)?.name||x.name):nextClass(plan,d,x.end)}</small></div>${slot?'<div class="opsUI">'+removeButton(i)+taskActions(i)+'</div>':bUI(icon('Plus')+'Add task',"gapPicker('"+d+"','"+x.start+"','"+x.end+"')",'addUI')}</div>`
 }
 return `<section class="paneUI"><div class="barUI"><h2>My week</h2>${link('Full planner '+icon('ArrowRight'),'openWeek()')}</div><div class="daysUI">${tabs}</div><div class="barUI subUI">${prettyDate(d)} · ${main.length} free ${main.length===1?'period':'periods'}${link('Timetable','timetable()')}</div>${[...main,...slots].sort((a,b)=>a.start.localeCompare(b.start)).map(line).join('')||'<p>No free periods in this window.</p>'}${extra.length?'<details><summary>Breaks & outside hours ('+extra.length+')</summary>'+extra.map(line).join('')+'</details>':''}</section>`
}
let skillUI=false
function shelfUI(){
 let list=targets().filter(t=>(t.kind==='Subject')!==skillUI)
 return `<section class="paneUI"><div class="barUI"><h2>My courses</h2>${link('Manage '+icon('ArrowRight'),skillUI?'go(12)':'go(10)')}</div><div class="switchUI">${bUI('Subjects','skillUI=false;render()',skillUI?'quiet':'onUI')}${bUI('Skills & courses','skillUI=true;render()',skillUI?'onUI':'quiet')}</div>${list.map((t,k)=>{let i=targets().indexOf(t);return '<div class="subjectUI"><div class="badgeUI tone'+k%4+'">'+icon(['Cpu','Waves','CircuitBoard','BrainCircuit'][k%4])+'</div><div><strong>'+escUI(t.name)+'</strong><small>'+escUI(t.kind)+' · '+unitsFor(t).length+' units</small></div>'+bUI('Files','allFiles('+i+')','filesUI')+'</div>'}).join('')||'<p>Choose subjects or add a skill to get started.</p>'}<div class="footUI">${bUI(icon('Plus')+(skillUI?'Add skill or course':'Add subject'),skillUI?'targetForm()':"targetForm(-1,'Subject')")}${bUI('Practice '+icon('ArrowRight'),'go(11)')}</div></section>`
}
function dashboard(){return highlightUI()+uniLinks()+(!targets().length?'<div class="tools onboarding">'+button('Choose Classroom subjects','go(9)','primary')+button('Add subject',"targetForm(-1,'Subject')")+button('Upload timetable','timetable()')+'</div>':'')+'<div class="deskGrid">'+deskUI()+shelfUI()+'</div>'+plannedWork(user.plan)}
const reduceMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)')||{matches:true}
let motionOn=!reduceMotion.matches, motionTour=null, lastScreen=-1, frameBook=0, pendingDir=1
const easeScene='cubic-bezier(.16,.85,.24,1)'
function moveUI(node,frames,duration=510,delay=0){
 if(!motionOn||!node?.animate)return
 return node.animate(frames,{duration,delay,easing:easeScene,fill:'backwards'})
}
function turnLeaves(){
 if(!motionOn)return
 cancelAnimationFrame(frameBook)
 const root=document.querySelector('.leaves')
 if(!root||!motionOn)return
 const started=performance.now()
 const pages=[...root.children]
 function step(t){
  if(!root.isConnected||!motionOn)return
  let elapsed=t-started
  pages.forEach((el,i)=>{
   const u=Math.min(1,Math.max(0,(elapsed-i*148)/1180))
   if(u===0||u===1){el.style.opacity=0;return}
   const a=Math.PI*(.5-.5*Math.cos(u*Math.PI))
   const x=125*Math.cos(a),rise=Math.sin(a),z=rise*(44+i*2)
   const mx=x*.57+rise*22,ex=x-rise*16
   el.style.opacity=Math.min(1,u*12,(1-u)*10)
   el.setAttribute('fill',x>0?'url(#paperR)':'url(#paperL)')
   el.setAttribute('d',`M0 0 Q${mx} ${-42-z*.42} ${ex} ${-25-z} L${ex*.92} ${80-z} Q${mx} ${64-z*.42} 0 105 Z`)
  })
  if(elapsed<1700)frameBook=requestAnimationFrame(step)
 }
 frameBook=requestAnimationFrame(step)
}
const oldArt=bookArt
bookArt=()=>oldArt().replace('<g class="floatUI">',`<g class="orbitUI" transform="rotate(-19 215 126)"><ellipse cx="215" cy="126" rx="199" ry="71" fill="none" stroke="#afffdd" stroke-width="1.7" stroke-dasharray="28 26 3 7 4 790"/><ellipse cx="215" cy="126" rx="184" ry="81" fill="none" stroke="#e7fff9" stroke-width="2.6" stroke-dasharray="4 11 2 880"/></g><g class="floatUI">`).replace('/></g></g></g>\n<path fill="#adffe1"', '/></g><g class="leaves" stroke="#d2ffee" stroke-width=".85"><path/><path/><path/></g></g></g>\n<path class="starsUI" fill="#adffe1"')
function animateWorkspace(){
 if(!document.querySelector)return
 document.body.classList.toggle('stillUI',!motionOn)
 const changed=lastScreen!==page
 const head=document.querySelector('#top .rowUI:last-child')
 head.insertAdjacentHTML('afterbegin','<button class="motionToggle" onclick="toggleMotion()" title="Toggle motion" aria-label="Motion effects" aria-pressed="'+motionOn+'">'+icon('Waves')+'</button>')
 if(page===0){
  const hero=document.querySelector('.focusUI')
  hero.insertAdjacentHTML('beforeend','<button class="tourGo" onclick="startTour()">'+icon('Play')+'Play tour</button>')
  let art=hero.querySelector('.bookArt')
  {
   art.addEventListener('pointerenter',turnLeaves)
   art.addEventListener('click',turnLeaves)
   hero.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||!motionOn)return
    const rect=hero.getBoundingClientRect()
    let x=(e.clientX-rect.x)/rect.width-.5,y=(e.clientY-rect.y)/rect.height-.5
    art.style.transform='perspective(820px) translate3d('+x*15+'px,'+y*9+'px,17px) rotateX('+(-y*23)+'deg) rotateY('+(x*28)+'deg)'
   })
   hero.addEventListener('pointerleave',()=>art.style.transform='')
   if(changed&&motionOn){
    moveUI(art,[{opacity:0,transform:'perspective(800px) translate3d(56px,25px,-280px) rotateY(-48deg) rotateZ(-13deg)'},{opacity:1,transform:'perspective(800px) translate3d(0,0,0) rotateY(0) rotateZ(0)'}],690)
    turnLeaves()
   }
  }
 }
 if(motionOn&&changed){
  const dir=innerWidth<720?0:pendingDir
  moveUI(document.querySelector('#top h1'),[{opacity:.1,transform:'translateY(9px)'},{opacity:1,transform:'none'}],340)
  const pieces=[...document.querySelectorAll('#view > :not(.deskGrid),.deskGrid>.paneUI')].filter(e=>e.getBoundingClientRect().height).slice(0,7)
  pieces.forEach((el,i)=>moveUI(el,[{opacity:.15,transform:'perspective(1200px) translate3d('+(dir*23)+'px,25px,-110px) rotateX(8deg) rotateY('+dir*-7+'deg)'},{opacity:1,transform:'perspective(1200px) translate3d(0,0,0) rotateX(0) rotateY(0)'}],370,i*32))
  document.querySelectorAll('.daysUI button,.subjectUI,.studyChoice,.weekStrip button').forEach((el,i)=>moveUI(el,[{opacity:0,transform:'perspective(600px) translateY(13px) rotateX(-38deg)'},{opacity:1,transform:'none'}],330,60+Math.min(i,8)*20))
 }
 lastScreen=page
}
function toggleMotion(){
 motionOn=!motionOn
 if(!motionOn){
  document.getAnimations().forEach(a=>a.cancel())
  cancelAnimationFrame(frameBook)
 }
 document.body.classList.toggle('stillUI',!motionOn)
 document.querySelector('.motionToggle')?.setAttribute('aria-pressed',String(motionOn))
 document.querySelectorAll('.bookArt,.subjectUI,.studyChoice,.badgeUI').forEach(el=>el.style.transform='')
 if(motionOn)turnLeaves()
}
reduceMotion.addEventListener?.('change',e=>{if(e.matches&&motionOn)toggleMotion()})
const oldGoUI=go
go=(n,back=false)=>{
 pendingDir=back?-1:1
 oldGoUI(n,back)
 pendingDir=1
 const active=document.querySelector?.('#rail .selected')
 if(active&&innerWidth<=970)$('rail').scrollLeft=active.offsetLeft-35
}
const originalSetFocus=setFocus
setFocus=d=>{
 const sign=window.innerWidth<720?0:focusDay<d?1:-1
 originalSetFocus(d)
 document.querySelectorAll('.eventUI,.dayTask,.periodTile').forEach((el,i)=>moveUI(el,[{opacity:.1,transform:'perspective(680px) translateX('+sign*23+'px) rotateY('+sign*18+'deg)'},{opacity:1,transform:'none'}],385,Math.min(i,6)*40))
 moveUI(document.querySelector('.daysUI .activeUI'),[{transform:'perspective(300px) rotateX(80deg)'},{transform:'rotateX(0)'}])
}
document.addEventListener('pointermove',e=>{
 if(!motionOn||e.pointerType!=='mouse')return
 const el=e.target.closest('.subjectUI,.studyChoice')
 if(!el)return
 const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5
 el.style.transform='perspective(780px) rotateX('+(-y*9)+'deg) rotateY('+x*7+'deg) translateZ(5px)'
 const badge=el.querySelector('.badgeUI')
 if(badge)badge.style.transform='perspective(230px) translateZ(18px) rotateY('+x*51+'deg) rotateX('+(-y*41)+'deg)'
})
document.addEventListener('pointerout',e=>{
 const el=e.target.closest('.subjectUI,.studyChoice')
 if(el&&!el.contains(e.relatedTarget)){el.style.transform='';const badge=el.querySelector('.badgeUI');if(badge)badge.style.transform=''}
})
function celebrateUI(label){
 if(!document.createElement||saveIssue)return
 document.querySelector('.winUI')?.remove()
 const box=document.createElement('div')
 box.className='winUI';box.role='status';box.innerHTML=icon('Check')+escUI(label)
 document.body.append(box)
 moveUI(box,[{opacity:.1,transform:'perspective(450px) translateY(28px) rotateX(60deg)'},{opacity:1,transform:'none'}])
 if(motionOn)for(let i=0;i<19;i++){
  const piece=document.createElement('i')
  const ang=Math.PI*(i+.5)/19,x=Math.cos(ang)*130,y=-Math.sin(ang)*102-30
  box.append(piece)
  piece.animate([{transform:'translate3d(0,0,0) scale(.25)'},{transform:'translate3d('+x+'px,'+y+'px,10px) rotateZ('+i*52+'deg)',opacity:1,offset:.62},{transform:'translate3d('+x*1.1+'px,'+(y+30)+'px,0) rotateX(165deg) rotateZ('+i*72+'deg)',opacity:0}],{duration:860+i*11,easing:'ease-out',fill:'forwards'})
 }
 setTimeout(()=>box.remove(),1900)
}
const oldDone=completeSlot,oldCheck=checkIn,oldBook=book
completeSlot=i=>{const s=user.plan.slots[i],was=s.done;oldDone(i);if(s.done&&!was){celebrateUI('Task complete');turnLeaves()}}
checkIn=i=>{oldCheck(i);if(user.plan.slots[i]?.checkedIn)celebrateUI('Checked in')}
book=(e,i)=>{oldBook(e,i);if(!$('modal').open)celebrateUI('Study plan saved')}
const previousDialog=dialogBox
dialogBox=(title,body)=>{
 previousDialog(title,body)
 moveUI($('modal'),[{opacity:.2,transform:'perspective(960px) translate3d(0,35px,-140px) rotateX(15deg)'},{opacity:1,transform:'none'}],450)
}

function startTour(){
 if(!user||motionTour)return
 const snap={focusDay,weekStart,skillUI,currentTopic,exam,session,trail:[...trail],y:scrollY}
 const bar=document.createElement('div')
 bar.id='tourBar';bar.setAttribute('role','region');bar.setAttribute('aria-label','Guided preview')
 document.body.append(bar)
 const scenes=[
  ['Your next study task',()=>{lastScreen=-1;go(0,true)}],
  ['Review your available time',()=>{setFocus(addDays(todayKey(),1));document.querySelector('.daysUI').scrollIntoView({block:'center',behavior:motionOn?'smooth':'instant'})}],
  ['Track independent skills',()=>{skillUI=true;render();let shelf=document.querySelector('.deskGrid .paneUI:last-child');shelf.scrollIntoView({block:'center',behavior:motionOn?'smooth':'instant'});moveUI(shelf,[{transform:'perspective(860px) rotateY(55deg)',opacity:.3},{transform:'none',opacity:1}],640)}],
  ['Choose a course',()=>go(11,true)],
  ['Build a practice session',()=>openLesson(subject)],
  ['Test your recall',()=>{if(page!==8)openLesson(subject);beginCards()}],
  ['Reveal the answer',()=>{if(!session?.cards){openLesson(subject);beginCards()}if(session?.cards&&!session.revealed)turnCard()}],
  ['Return to your dashboard',()=>{skillUI=false;focusDay=todayKey();weekStart=monday(focusDay);go(0,true)}]
 ]
 const subject=targets().findIndex(t=>unitsFor(t).some(u=>u.facts.length))
 if(subject===-1)scenes.splice(4,3)
 let idx=0,paused=!motionOn,timer
 const main=document.querySelector('main')
 main.inert=true;$('rail').inert=true
 const end=()=>{
  clearTimeout(timer);bar.remove();motionTour=null;main.inert=false;$('rail').inert=false
  document.removeEventListener('keydown',keys,true)
  focusDay=snap.focusDay;weekStart=snap.weekStart;skillUI=snap.skillUI;currentTopic=snap.currentTopic;exam=snap.exam;session=snap.session
  trail.splice(0,trail.length,...snap.trail);go(0,true);window.scrollTo(0,snap.y)
  document.querySelector('.tourGo')?.focus({preventScroll:true})
 }
 function keys(e){
  if(e.key==='Escape'){e.preventDefault();end()}
  if(e.key==='ArrowRight')step(1)
  if(e.key==='ArrowLeft')step(-1)
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.stopImmediatePropagation();e.preventDefault()}
 }
 const schedule=()=>{clearTimeout(timer);if(!paused)timer=setTimeout(()=>step(1),3200)}
 const draw=()=>{
  bar.innerHTML='<div class="tourLabel" aria-live="polite"><small>'+String(idx+1).padStart(2,'0')+' / '+scenes.length+'</small>'+scenes[idx][0]+'</div><div class="tourButtons"><button aria-label="Previous scene">'+icon('ChevronLeft')+'</button><button>'+(paused?'Play':'Pause')+'</button><button aria-label="Next scene">'+icon('ChevronRight')+'</button><button aria-label="Exit tour">'+icon('X')+'</button></div><i style="width:'+((idx+1)/scenes.length*100)+'%"></i>'
  ;[...bar.querySelectorAll('button')].forEach((b,k)=>b.onclick=[()=>step(-1),()=>{paused=!paused;draw();schedule()},()=>step(1),end][k])
  bar.querySelectorAll('button')[1].focus({preventScroll:true})
 }
 function step(dir){
  idx=Math.max(0,idx+dir)
  if(idx>=scenes.length){end();return}
  if(idx===1&&page!==0)go(0,true)
  if(idx===2&&page!==0)go(0,true)
  if(idx===1)skillUI=false
  scenes[idx][1]();draw();schedule()
 }
 motionTour={end};document.addEventListener('keydown',keys,true);step(0)
}

function planAssignment(i,k){
 const work=targets()[i]?.work?.[k]
 if(!work)return
 const options=[]
 for(let n=0;n<7;n++){
  const d=addDays(todayKey(),n)
  const gaps=periodList(user.plan,d).filter(g=>n||minutes(g.start)>=new Date().getHours()*60+new Date().getMinutes())
  if(gaps.length)options.push('<h3>'+prettyDate(d)+'</h3><div class="tools">'+gaps.map(g=>button(times(g),"assignmentSlot("+i+","+k+",'"+d+"','"+g.start+"','"+g.end+"')")).join('')+'</div>')
 }
 dialogBox('Schedule assignment','<p>'+escapeHtml(work.name)+(work.due?' · Due '+escapeHtml(work.due):'')+'</p><div class="stack">'+(options.join('')||'<p>No free time in the next seven days. Review your study hours in Planner.</p>')+'</div>')
}
function assignmentSlot(i,k,date,start,end){
 const work=targets()[i]?.work?.[k]
 if(!work)return
 focusDay=date;weekStart=monday(date)
 slotForm(start,end,-1,i)
 $('note').value=work.name.slice(0,200)
}
