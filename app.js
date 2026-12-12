const $=id=>document.getElementById(id)
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+glyphs[name]+'</svg>'
const escapeHtml=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const day=date=>[date.getFullYear(),date.getMonth()+1,date.getDate()].join('-')
const offset=n=>{const d=new Date();d.setDate(d.getDate()+n);return d}
const pct=x=>Math.round(100*x)+'%'
function button(text,action,kind='outline'){
 return '<button class="'+kind+'" onclick="'+action+'">'+text+'</button>'
}
const link=(text,action)=>button(text,action,'link')
function track(value){return '<div class="track"><i style="width:'+pct(value)+'"></i></div>'}
function accuracy(s){return s.count?pct(s.hits/s.count):'New'}
function noteCards(){
 return '<div class="stack"><div class="tools">'+button(icon('Plus')+'New note','noteForm(0)','primary')+'<input type="search" aria-label="Search notes" placeholder="Search notes" oninput="filterNotes(this.value)"></div><div id="notes" class="catalog">'+
 (user.notes.map((note,i)=>{const t=targetIndex(note),body=note.body;return '<section class="card stack"><div class="flex">'+tile(t)+'<h3>'+escapeHtml(topics[t]||'Archived topic')+'</h3></div><p class="copy">'+escapeHtml(body)+'</p>'+button('Edit','noteForm('+t+','+i+')')+link('Delete','deleteNote('+i+')')+'</section>'}).join('')||'<p>Save a worked example or explain a mistake in your own words.</p>')+'</div></div>'
}
function filterNotes(query){
 for(const note of $('notes').children)note.hidden=!note.innerText.toLowerCase().includes(query.toLowerCase()) && !note.textContent.toLowerCase().includes(query.toLowerCase())
}
function noteForm(t,i=-1){
 $('modal').innerHTML='<form onsubmit="saveNote(event,'+i+')"><h2>Study note</h2><label for="nt">Subject</label><select id="nt">'+options(topics)+'</select><label for="bodyText">Note</label><textarea id="bodyText" required maxlength="4000"></textarea><div class="tools"><button class="primary">Save note</button><button type="button" onclick="document.querySelector(\'dialog\').close()">Cancel</button></div></form>'
 $('nt').value=Math.max(0,t)
 $('bodyText').value=user.notes[i]?.body||''
 $('modal').showModal()
}
function saveNote(event,i=-1){
 event.preventDefault()
 const note={subjectId:targets()[+$('nt').value]?.id||user.notes[i]?.subjectId||'personal',body:$('bodyText').value.trim()}
 if(!note.body)return
 if(i<0)user.notes.unshift(note)
 else user.notes[i]=note
 $('modal').close()
 save()
 go(4)
}
function deleteNote(i){
 if(confirm('Delete this note?')){user.notes.splice(i,1);save();render()}
}
function activity(){
 const counts=new Map()
 for(const e of activeEvents)counts.set(e.date,(counts.get(e.date)||0)+1)
 const week=Array.from({length:7},(_,i)=>offset(i-6))
 const values=week.map(d=>counts.get(day(d))||0)
 const max=Math.max(1,...values)
 const recent=activeEvents.filter(e=>week.some(d=>day(d)===e.date))
 let streak=0
 while(counts.has(day(offset(-streak))))streak++
 return '<section class="card"><div class="spread"><h2>Learning activity</h2><span class="pill">Last 7 days</span></div>'+
 '<div class="stats">'+[['Questions',recent.length],['Accuracy',recent.length?pct(recent.filter(e=>e.ok).length/recent.length):'—'],['Current streak',streak+' day'+(streak===1?'':'s')]].map(([a,b])=>'<div><small>'+a+'</small><b>'+b+'</b></div>').join('')+'</div>'+
 '<div class="bars">'+values.map((v,i)=>'<div class="bar"><b>'+v+'</b><div style="height:'+v/max*82+'%"></div><small>'+week[i].toLocaleDateString('en',{weekday:'short'})+'</small></div>').join('')+'</div></section>'
}
let user=null,model,page=0,session=null
const titles=['Dashboard','Weekly planner','Practice','Quiz progress','Notebook','Model lab','Preferences','Practice session','Study room','Google Classroom','My subjects','Practice library','Skills & courses']
const navIcons=['LayoutDashboard','CalendarDays','ListChecks','ChartNoAxesCombined','NotebookPen','BrainCircuit','Settings','ListChecks','BookOpen','Layers','BookOpen','Cpu','Target']
function fresh(name){return {name,goal:10,events:[],notes:[],saved:[],plan:newPlan()}}
function message(text){$('notice').textContent=text}
function welcome(){

 document.body.className='welcome'
 $('top').innerHTML='<div class="brand">'+icon('Layers')+'Learnwise</div><span class="pill">Student workspace</span>'
 $('view').innerHTML=`<section class="hero splash"><div>
 <span class="eyebrow">Your personal study planner</span><h1>Learnwise<span>.</span></h1>
 <p>Plan your week around your classes. Make time for skills, revision and the work you want to finish.</p>
 <div class="access">
 ${googleClientId?`<button class="primary" id="googleLogin" onclick="authClient.requestAccessToken({prompt:'select_account'})" disabled>Continue with Google</button>
 <small>Sync your private planner with Drive and connect Classroom.</small>
 <button class="outline" id="sessionLogin" onclick="limitedClient.requestAccessToken({prompt:'select_account'})" disabled>Google sign-in without sync</button>
 <small>For students without Classroom access. Starts empty and clears on refresh.</small>`:'Google sign-in is unavailable.'}
 ${link('Privacy and access','privacyInfo()')}
 </div>
 </div></section>
 <div class="starter">${[['CalendarDays','Find free time','Upload a timetable and choose a gap.'],['BookOpen','Plan your semester','Choose which subjects belong on your dashboard.'],['Target','Track outside courses','Record study time, lessons and milestones.']].map(([symbol,title,desc])=>'<section class="card">'+icon(symbol)+'<h3>'+title+'</h3><p>'+desc+'</p></section>').join('')}</div>`
 loadGoogle()
}
function enter(profile){
 if(!googleUser)return
 user=profile
 document.body.className=''
 go(0)
}
function go(next,back=false){
 if(!back&&page!==next&&page!==7){
  trail.push({page,day:focusDay,y:window.scrollY||0,id:page===8?targets()[currentTopic]?.id:null,exam:page===8?exam:null})
  if(trail.length>32)trail.shift()
 }
 page=next
 if(next!==7)session=null
 $('rail').classList.remove('open')
 render()
 if(typeof window.matchMedia==='function'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  $('view').animate([{opacity:.3,transform:'perspective(1300px) translateZ(-45px) rotateX(-1.5deg)'},{opacity:1,transform:'none'}],{duration:300,easing:'cubic-bezier(.18,.72,.19,1)'})
 }
 window.scrollTo(0,0)
}
function render(){
 prepareStudy()
 $('rail').innerHTML=topNav()
 $('top').innerHTML=(trail.length?button(icon('ChevronLeft')+'Back','backPage()','outline backBtn'):'')+
 '<div class="grow"><h1>'+titles[page]+'</h1><small>'+escapeHtml(user.name)+' · <span id="status"></span></small></div><span class="date">'+icon('CalendarDays')+prettyDate(todayKey())+'</span>'
 message('')
 $('view').innerHTML=[dashboard,weekView,practice,progress,notebook,lab,settings,quiz,lesson,classroom,()=>listTargets(true),library,()=>listTargets(false)][page]()
 syncStatus()
 if(page===4)loadUploads()
 paintScroll()
}
function toggleRail(e){e.stopPropagation();$('rail').classList.toggle('open')}
document.addEventListener('click',e=>{if(!$('rail').contains(e.target))$('rail').classList.remove('open')})
function dashboard(){
 return `${quickLinks()}${weekPanel()}${plannedWork(user.plan)}
 <div class="pair">${[true,false].map(subject=>{
   const list=targets().filter(t=>(t.kind==='Subject')===subject)
   return '<section class="card stack"><div class="spread"><h2>'+(subject?'My subjects':'Skills & courses')+'</h2>'+link('Manage','go('+(subject?10:12)+')')+'</div>'+
    (list.map(dashboardItem).join('')||'<p>'+(subject?'Choose your own subjects to start this semester.':'Set an independent learning goal and track it here.')+'</p>')+
    '<div class="tools">'+(subject?button('Google Classroom','go(9)')+button('Add subject',"targetForm(-1,'Subject')"):button('Add skill or course','targetForm()'))+'</div></section>'
 }).join('')}</div>`
}
function settings(){
 return `<div class="pair"><form class="card stack" onsubmit="updateSettings(event)"><h2>Preferences</h2>
 <label>Display name<input id="displayName" required maxlength="40" value="${escapeHtml(user.name)}"></label>
 <label>Daily practice goal<input id="goal" required type="number" min="1" max="150" value="${user.goal}"></label>
 <button class="primary">Save</button></form>
 <section class="card stack"><h2>Study records</h2><p>${syncAllowed?'Your private plan is stored in Google Drive. Reconnect when access expires.':'Session only. Export before refreshing or closing this page.'}</p>
 ${syncAllowed?button('Reconnect Google','authClient.requestAccessToken()'):''}
 ${button('Export my data','exportData()')}
 <label>Recover missing sessions from an export<input type="file" accept=".json" onchange="recoverSlots(this)"></label>
 <label>Import previous Learnwise export<input type="file" accept=".json" onchange="restore(this)"></label></section></div>`
}
function updateSettings(e){
 e.preventDefault()
 user.name=$('displayName').value.trim()||'Student'
 user.goal=+$('goal').value
 save()
 go(0)
}
function exportData(){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({profile:'personal',...user})],{type:'application/json'}))
 a.download='Learnwise-study.json'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
welcome()
async function restore(input){
 const file=input.files[0]
 if(!file)return
 try{
   const data=JSON.parse(await file.text())
   if(data.profile!=='personal')throw Error('Choose a personal Learnwise export.')
   const profile=fresh(String(data.name||'Student'))
   const validItem=e=>[e.t,e.d,e.n].every((x,i)=>Number.isInteger(x)&&x>=0&&x<[6,3,10][i])
   profile.study=(data.study||[]).filter(u=>typeof u.subjectId==='string'&&typeof u.name==='string'&&typeof u.id==='string'&&Array.isArray(u.facts)&&u.facts.every(f=>typeof f.text==='string'&&typeof f.term==='string'&&f.term.length<200))
   profile.events=data.events.filter(e=>(validItem(e)||(typeof e.subjectId==='string'&&[0,1,2].includes(e.d)))&&[0,1].includes(e.ok)&&Number.isInteger(e.chosen)&&/^\d{4}-\d{1,2}-\d{1,2}$/.test(e.date))
   profile.saved=data.saved.filter(validItem)
   profile.notes=data.notes.filter(n=>(typeof n.subjectId==='string'||Number.isInteger(n.t)&&n.t>=0&&n.t<6)&&typeof n.body==='string')
   profile.goal=Number(data.goal)||10
   if(data.plan){
     const p=data.plan
     const time=s=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s)
     const period=s=>time(s.start)&&time(s.end)&&s.start<s.end
     const date=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)
     if(!time(p.from)||!time(p.until)||p.from>=p.until)throw Error('Check the study window.')
     const windows=p.windowByDay||{}
     const slots=p.slots||p.log.map(s=>({...s,id:crypto.randomUUID(),target:s.id,done:true}))
     if(!Object.values(windows).every(period)||!p.classes.every(c=>period(c)&&typeof c.name==='string'&&Number.isInteger(c.weekday))||
       !slots.every(s=>period(s)&&date(s.date)&&typeof s.target==='string'))throw Error('Check your dates and times.')
     const check=t=>typeof t.name==='string'&&typeof t.id==='string'&&(!t.due||date(t.due))&&
       ['quota','units','total'].every(k=>t[k]===undefined||Number.isFinite(t[k]))
     if(!p.goals.every(check))throw Error('Check your goals.')
     profile.plan={...newPlan(),from:p.from,until:p.until,goals:p.goals,classes:p.classes,windowByDay:windows,slots}
   }
   if(!confirm('Replace your current study data? Re-select Classroom subjects afterwards.'))return
   user=profile
   save()
   go(0)
 }catch(e){alert('Cannot import this file. '+e.message)}
 input.value=''
}
