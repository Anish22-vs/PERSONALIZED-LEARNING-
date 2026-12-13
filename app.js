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
let sampleCode=''
function newChallenge(){
 sampleCode=String(1000+crypto.getRandomValues(new Uint16Array(1))[0]%9000)
 $('captchaDigits').textContent=sampleCode
 $('captchaTry').value=''
 $('captchaNote').textContent=''
}
function tryGate(e){
 e.preventDefault()
 if(!reviewMode)return
 if($('captchaTry').value!==sampleCode){$('captchaNote').textContent='That code didn’t match. Try again or refresh the code.';$('captchaTry').select();return}
 startReview()
}
function welcome(){
 document.body.className='welcome'
 $('top').innerHTML='<div class="brand">'+icon('Layers')+'Learnwise</div><small class="gateBadge">'+(reviewMode?'Interactive preview':'Student workspace')+'</small>'
 $('view').innerHTML=`<div class="loginGrid"><section class="introGate">
 <div class="gateBadge">Campus edition</div><h1>Your semester,<br><em>in one place.</em></h1>
 <p>Plan around classes, track attendance and practise with your course PDFs.</p>
 ${bookArt()}</section>
 <section class="gateCard"><h2>Welcome back</h2>
 <p>Open your personal study dashboard.</p>
 <button id="googleLogin" ${reviewMode?'onclick="startReview()"':'disabled onclick="authClient.requestAccessToken({prompt: &quot;select_account&quot;})"'}><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M22 12.3c0-.8-.1-1.6-.2-2.3H12v4h5.6a5.8 5.8 0 0 1-5.6 4A6 6 0 1 1 16 7.5l3-3A10.2 10.2 0 1 0 12 22.2c6 0 10-4.2 10-9.9Z"/></svg>Continue with Google</button>
 ${reviewMode?'<small class="gateHint">Opens a sample dashboard without signing in.</small>':googleClientId?'':'<small>Google sign-in needs configuration.</small>'}
 <div class="gateRule">or</div>
 <div class="gateSchool">${icon('BookOpen')}<h3>SRM AP Student Portal</h3>${reviewMode?'<small>Demo</small>':''}</div>
 ${reviewMode?`<form onsubmit="tryGate(event)" autocomplete="off"><p>Sample details only. Your real password stays on SRM’s website.</p>
 <div class="gateFields"><div>Portal username<div class="dummy">student.demo</div></div><div>Password<div class="dummy">••••••••••</div></div></div>
 <label for="captchaTry">CAPTCHA</label>
 <div class="gateCode"><output id="captchaDigits" aria-live="polite"></output><button type="button" title="New code" aria-label="Refresh CAPTCHA" onclick="newChallenge()">${icon('RotateCcw')}</button><input id="captchaTry" placeholder="Enter code" inputmode="numeric" autocomplete="off" required pattern="[0-9]{4}" maxlength="4" oninput="this.value=this.value.replace(/[^0-9]/g,'')"></div>
 <div id="captchaNote" role="alert"></div><button class="gateGo">Preview portal access ${icon('ArrowRight')}</button></form>`:'<p>Use your university username, password and CAPTCHA on the SRM AP website. This opens separately from Learnwise.</p>'}
 <a rel="noopener noreferrer" target="_blank" class="officialGate" href="${schoolPortal}">Open official SRM AP portal ↗</a>
 </section></div>`
 if(reviewMode)newChallenge()
 else loadGoogle()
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
 window.scrollTo(0,0)
}
function render(){
 if(page!==15)stopBreak()
 prepareStudy()
 $('rail').innerHTML=topNav()
 workspaceHeader()
 message('')
 $('view').innerHTML=[dashboard,weekView,practice,progress,notebook,lab,settings,quiz,lesson,classroom,()=>listTargets(true),library,()=>listTargets(false),unifiedTerm,studioPage,restHub,smartChat,campusWindow,gradeWindow,careerWindow,teamWindow,supportWindow,managerWindow][page]()
 syncStatus()
 if(page===4)loadUploads()
 animateWorkspace()
 paintScroll();if(document.querySelector)mountLive()
}
function toggleRail(e){e.stopPropagation();$('rail').classList.toggle('open')}
document.addEventListener('click',e=>{if(!$('rail').contains(e.target))$('rail').classList.remove('open')})
function settings(){
 return `<div class="pair"><form class="card stack" onsubmit="updateSettings(event)"><h2>Preferences</h2>
 <label>Display name<input id="displayName" required maxlength="40" value="${escapeHtml(user.name)}"></label>
 <label>Daily practice goal<input id="goal" required type="number" min="1" max="150" value="${user.goal}"></label>
 <button class="primary">Save</button></form>
 <section class="card stack"><h2>Study records</h2>${button('Privacy and access','privacyInfo()')}${button('Exit account','exitAccount()')}<p>${syncAllowed?'Your private plan is stored in Google Drive. Reconnect when access expires.':'Session only. Export before refreshing or closing this page.'}</p>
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
