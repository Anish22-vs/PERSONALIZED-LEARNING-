let draft=[],imageURL='',scanVersion=0
function dialogBox(title,body){
 $('modal').innerHTML='<div class="spread"><h2>'+title+'</h2>'+button(icon('ChevronLeft')+'Back',"$('modal').close()",'link')+'</div>'+body
 if(!$('modal').open)$('modal').showModal()
}
function timetable(){
 draft=planData().classes.map(b=>({...b}))
 scanVersion++
 dialogBox('Weekly timetable',`<p>Upload a timetable screenshot. Review the detected classes before saving. The image stays on your device.</p>
 <input id="photo" aria-label="Timetable screenshot" type="file" accept="image/png,image/jpeg,image/webp" onchange="loadPhoto(this)">
 <img id="previewPhoto" hidden alt="Timetable screenshot">
 <div id="scanTools" hidden>${button('Read screenshot','scanPhoto()')}<small>English text recognition for other layouts runs here using Tesseract.js downloaded from a CDN.</small></div>
 <p id="scanStatus" role="status"></p>
 <details id="textPanel"><summary>Paste or correct timetable text</summary><textarea id="scanText" placeholder="Mon 09:00-10:00 Digital Logic"></textarea>
 ${button('Add recognised rows','addParsed()')}</details>
 <div id="blocks"></div><div class="tools">${button('+ Add class','addClass()')}<button id="confirmTable" class="primary" onclick="confirmTable()">Confirm timetable</button></div>
 <label><input type="checkbox" id="createSubjects"> Also add these class names as subjects</label>`)
 $('modal').classList.add('large')
 $('modal').onclose=()=>{
   scanVersion++
   if(imageURL)URL.revokeObjectURL(imageURL)
   imageURL=''
   $('modal').classList.remove('large')
   $('modal').onclose=null
 }
 showDraft()
}
function loadPhoto(input){
 if(!input.files.length)return
 $('confirmTable').disabled=false
 scanVersion++
 if(imageURL)URL.revokeObjectURL(imageURL)
 imageURL=URL.createObjectURL(input.files[0])
 const img=$('previewPhoto')
 img.onload=()=>{if(imageURL&&!useGrid())scanPhoto()}
 img.src=imageURL
 $('previewPhoto').hidden=false
 $('scanTools').hidden=false
 $('scanStatus').textContent='Review the image and add any classes the reader misses.'
}
async function scanPhoto(grid=null){
 const version=++scanVersion
 let worker
 $('scanStatus').textContent=grid?'Reading course codes…':'Reading your image…'
 $('confirmTable').disabled=true
 const timeout=setTimeout(()=>{
   if(version===scanVersion){
    scanVersion++
    $('confirmTable').disabled=false
    $('scanStatus').textContent='Reading timed out. Edit the rows below or try again.'
   }
 },45000)
 try{
   if(!window.Tesseract)await new Promise((resolve,reject)=>{
     const script=document.createElement('script')
     script.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'
     script.onload=resolve
     script.onerror=reject
     document.head.appendChild(script)
   })
   worker=await Tesseract.createWorker('eng')
   if(version!==scanVersion)return
   const {data}=await worker.recognize($('previewPhoto'),{}, {text:true,blocks:true,tsv:true})
   if(version!==scanVersion)return
   if(grid){
     const img=$('previewPhoto')
     const count=readGridNames(grid,data.words?.length?data.words:tsvWords(data.tsv),img.naturalWidth,img.naturalHeight)
     showDraft()
     $('scanStatus').textContent=count+' of '+grid.length+' course codes read. Check the times and correct any missing names before confirming.'
     return
   }
   $('scanText').value=data.text
   $('textPanel').open=true
   if(blocksFromText(data.text).length){addParsed();return}
   $('scanStatus').textContent='Check the text. Use one line per class, for example Mon 09:00-10:00 Digital Logic. Grid layouts may need manual entry.'
 }catch{
   if(version===scanVersion)$('scanStatus').textContent='Reader unavailable. Verify occupied cells and type any missing course codes before confirming.'
 }finally{clearTimeout(timeout);if(version===scanVersion)$('confirmTable').disabled=false;if(worker)await worker.terminate()}
}
function addParsed(){
 const before=draft.length
 for(const block of blocksFromText($('scanText').value)){
   if(!draft.some(b=>b.weekday===block.weekday&&b.start===block.start&&b.end===block.end))draft.push(block)
 }
 $('scanStatus').textContent=(draft.length-before)+' new rows. Check names, days and times before confirming.'
 showDraft()
}
function addClass(){
 draft.push({weekday:1,start:'09:00',end:'10:00',name:''})
 showDraft()
}
function showDraft(){
 $('blocks').innerHTML=draft.map((b,i)=>`<div class="tools">
 <select aria-label="Day" onchange="draft[${i}].weekday=+this.value">${weekdays.map((d,j)=>'<option value="'+j+'" '+(b.weekday===j?'selected':'')+'>'+d+'</option>').join('')}</select>
 ${['start','end'].map(k=>'<input type="time" aria-label="'+k+'" value="'+b[k]+'" oninput="draft['+i+'].'+k+'=this.value">').join('')}
 <input class="grow" placeholder="Subject" aria-label="Subject" maxlength="80" value="${escapeHtml(b.name)}" oninput="draft[${i}].name=this.value">
 ${link('Remove','draft.splice('+i+',1);showDraft()')}</div>`).join('')
}
function confirmTable(){
 if(draft.some(b=>/^Class [1-8]$/.test(b.name))&&!confirm('Some course names are missing. Keep the times and use placeholder labels?'))return
 if(draft.some(b=>!b.name.trim()||!b.start||!b.end||b.start>=b.end)){alert('Check each class name and time.');return}
 const p=planData()
 const conflicts=p.slots.filter(slot=>!slot.done&&draft.some(b=>b.weekday===weekDay(slot.date)&&overlap(b,slot)))
 if(conflicts.length){
   alert('A class overlaps '+conflicts[0].date+' at '+conflicts[0].start+'. Move that study session first.')
   return
 }
 if(draft.some((b,i)=>draft.slice(i+1).some(c=>b.weekday===c.weekday&&overlap(b,c)))){alert('Check overlapping classes before saving.');return}
 p.classes=draft
 if($('createSubjects').checked){
   for(const b of draft){
     if(!targets().some(g=>g.name.toLowerCase()===b.name.trim().toLowerCase())){
       p.goals.push({id:crypto.randomUUID(),kind:'Subject',name:b.name.trim(),quota:2})
     }
   }
 }
 $('modal').close()
 save()
 weekStart=monday(todayKey())
 go(0)
}
const todayKey=()=>localDate(new Date())
let focusDay=todayKey()
const prettyDate=date=>new Date(date+'T12:00:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'short'})
const planData=()=>user.plan
const targets=()=>[...user.plan.courses,...user.plan.goals]
const asTime=t=>((Number(t.slice(0,2))%12)||12)+t.slice(2)+(t<'12:00'?' am':' pm')
const times=s=>asTime(s.start)+' – '+asTime(s.end)
function safeLink(value){
 try{const url=new URL(value);return url.protocol==='https:'?url.href:''}catch{return ''}
}
function anchor(url,text){
 return safeLink(url)?'<a class="resourceLink" title="Opens in a new tab" href="'+escapeHtml(safeLink(url))+'" rel="noopener noreferrer" target="_blank">'+escapeHtml(text)+' ↗</a>':escapeHtml(text)
}
function findTarget(id){return targets().find(t=>t.id===id)}
function timeMetric(t){
 const done=weeklyMinutes(user.plan,t.id,page===0&&weekStart?weekStart:todayKey(),true)
 const goal=t.quota*30
 return '<small>'+done+' / '+goal+' planned minutes completed</small>'+track(Math.min(1,done/goal))
}
function summaryCard(t,i){
 const logged=user.plan.slots.filter(s=>s.target===t.id&&s.done).reduce((sum,s)=>sum+duration(s),0)
 return `<section class="card stack">
 <div class="spread"><span class="pill">${escapeHtml(t.kind)}</span>${link('Edit','targetForm('+i+')')}</div>
 <h2>${escapeHtml(t.name)}</h2>
 <div>${timeMetric(t)}</div>
 <p>${logged} min completed overall${t.due?' · Due '+t.due:''}</p>
 ${t.detail?'<p>'+escapeHtml(t.detail)+'</p>':''}
 ${t.total?'<div><b>'+t.units+' of '+t.total+' lessons</b>'+track(t.units/t.total)+'</div>':''}
 <div class="tools">${button('Schedule','scheduleFor('+i+')','primary')}
 ${button("Practise","openLesson("+i+")")}${button("Upload PDF","openLesson("+i+");$('unitFiles').click()")}
 ${t.total?button(t.units===t.total?'Completed':'Finish lesson','finishUnit('+i+')'):''}
 ${t.link?anchor(t.link,'Open course'):''}</div>
 ${resources(t)}</section>`
}
function resources(t){
 const files=t.files||[],work=t.work||[]
 if(!t.files&&!t.work)return ''
 return `<div class="courseDocs">
 <details open><summary>${icon('BookOpen')} Materials <b>${files.length}</b></summary>
 <div class="docList">${files.map(f=>'<div>'+anchor(f.link,f.name)+'</div>').join('')||'<small>No materials posted.</small>'}</div></details>
 <details open><summary>${icon('ListChecks')} Assignments <b>${work.length}</b></summary>
 <div class="docList">${work.map((w,k)=>'<div>'+anchor(w.link,w.name)+'<small>'+(w.due?'Due '+escapeHtml(w.due):'No deadline')+'</small>'+button('Schedule assignment','planAssignment('+targets().findIndex(x=>x.id===t.id)+','+k+')')+'</div>').join('')||'<small>No open assignments.</small>'}</div></details>
 ${t.synced?'':'<small>Some resources may still need to sync.</small>'}</div>`
}
function finishUnit(i){
 const t=targets()[i]
 if(t.units<t.total)t.units++
 save()
 render()
}
function targetForm(i=-1,kind='Skill'){
 const t=targets()[i]||{name:'',kind,quota:3}
 dialogBox(i<0?'Add '+(kind==='Subject'?'a subject':'a skill or course'):'Edit progress',`<form onsubmit="storeTarget(event,${i})">
 <label>Name<input id="titleInput" value="${escapeHtml(t.name)}" required maxlength="100" placeholder="${kind==='Subject'?'Subject name':'Course or skill name'}"></label>
 <label>Type<select id="category">${(t.kind==='Subject'?['Subject']:['Skill','Course','Project','Research']).map(k=>'<option '+(t.kind===k?'selected':'')+'>'+k+'</option>').join('')}</select></label>
 <label>Weekly target in minutes<input id="weekGoal" type="number" min="15" max="3000" step="15" required value="${t.quota*30}"></label>
 <label>Next milestone<input id="milestone" value="${escapeHtml(t.detail||'')}" maxlength="180"></label>
 <label>Target date<input id="deadline" type="date" value="${t.due||''}"></label>
 <div class="pair"><label>Total lessons<input id="total" type="number" min="0" max="100000" value="${t.total||0}"></label>
 <label>Completed<input id="units" type="number" min="0" max="100000" value="${t.units||0}"></label></div>
 <label>Resource URL<input id="urlInput" type="url" pattern="https://.+" value="${escapeHtml(t.link||'')}"></label>
 <div class="tools"><button class="primary">Save</button>${i>=0?'<button type="button" onclick="removeTarget('+i+')">Remove</button>':''}</div></form>`)
}
function storeTarget(e,i){
 e.preventDefault()
 const title=$('titleInput').value.trim()
 if(!title||+$('units').value>+$('total').value){alert('Check the name and lesson counts.');return}
 const item=targets()[i]||{id:crypto.randomUUID()}
 Object.assign(item,{name:title,kind:$('category').value,quota:+$('weekGoal').value/30,detail:$('milestone').value,
   due:$('deadline').value,total:+$('total').value,units:+$('units').value,link:safeLink($('urlInput').value)})
 if(i<0)user.plan.goals.push(item)
 $('modal').close()
 save()
 render()
}
function removeTarget(i){
 if(!confirm('Remove this target and its pending sessions? Completed study logs will stay.'))return
 const t=targets()[i],p=user.plan
 p.goals=p.goals.filter(g=>g!==t)
 p.courses=p.courses.filter(g=>g!==t)
 p.slots=p.slots.filter(s=>s.done||s.target!==t.id)
 $('modal').close()
 save()
 render()
}
function listTargets(subjects){
 const cards=targets().map((t,i)=>(t.kind==='Subject')===subjects?summaryCard(t,i):'').join('')
 return `<div class="tools">${subjects?button('Choose from Classroom','go(9)','primary'):''}
 ${button(icon('Plus')+(subjects?'Add subject':'Add skill or course'),subjects?"targetForm(-1,'Subject')":"targetForm()",subjects?'outline':'primary')}</div>
 ${cards?'<div class="catalog">'+cards+'</div>':'<section class="card"><h2>'+(subjects?'Your semester is empty':'Your learning goals')+'</h2><p>'+(subjects?'Only subjects you choose will appear here.':'Track a course, practical skill or research project with its own milestones and study hours.')+'</p></section>'}`
}
function classroom(){
 if(!syncAllowed)return '<section class="card stack"><h2>Connect Google Classroom</h2><p>Classroom needs sync access. Export your session from Preferences before leaving, then choose Continue with Google.</p>'+button('Preferences','go(6)')+'</section>'
 return `<section class="card stack"><div class="spread"><h2>Choose your semester subjects</h2>${button('Refresh','fetchCourses()')}</div>
 <p>We fetch materials only for the courses you select. Open PDFs with your school account.</p>
 ${available.length?available.map((c,i)=>`<label class="row"><input class="selectedCourse" type="checkbox" value="${i}" ${user.plan.courses.some(t=>t.id===c.id)?'checked':''}> ${escapeHtml(c.name)} <small>${escapeHtml(c.section)}</small></label>`).join('')+button('Save selection','selectClasses()','primary'):'<p>No active student courses loaded. Check your school account and permissions.</p>'}</section>`
}
async function selectClasses(){
 const choices=[...document.querySelectorAll('.selectedCourse:checked')].map(box=>available[box.value])
 const p=user.plan
 const removed=p.courses.filter(t=>available.some(a=>a.id===t.id)&&!choices.some(c=>c.id===t.id))
 if(removed.length&&!confirm('Remove deselected subjects and their pending sessions?'))return
 p.slots=p.slots.filter(s=>s.done||!removed.some(t=>t.id===s.target))
 p.courses=[...p.courses.filter(t=>!available.some(a=>a.id===t.id)),
  ...choices.map(c=>p.courses.find(t=>t.id===c.id)||{...c,kind:'Subject',quota:3,work:[],files:[]})]
 save()
 go(10)
 await refreshMaterials()
 if(page===10)render()
}
function setFocus(date){focusDay=date;weekStart=monday(date);render()}
function weekView(){
 const first=monday(focusDay)
 const gaps=periodList(user.plan,focusDay)
 const rows=[...occupied(user.plan,focusDay),...gaps].sort((a,b)=>a.start.localeCompare(b.start))
 return `<div class="spread"><div class="tools">
 ${button('Previous week',"setFocus('"+addDays(focusDay,-7)+"')")}
 ${button('Today','setFocus(todayKey())')}${button('Next week',"setFocus('"+addDays(focusDay,7)+"')")}</div>
 <div class="tools">${button('Study hours','hoursForm()')}${button('Upload timetable','timetable()','primary')}</div></div>
 <div class="weekStrip">${Array.from({length:7},(_,i)=>{
   const date=addDays(first,i)
   const mins=freePeriods(user.plan,date).reduce((sum,g)=>sum+duration(g),0)
   return button('<span>'+weekdays[weekDay(date)]+'</span><b>'+date.slice(-2)+'</b><small>'+minsLabel(mins)+'</small>',"setFocus('"+date+"')",date===focusDay?'primary':'outline')
 }).join('')}</div>
 <section class="card"><div class="spread"><h2>${prettyDate(focusDay)}</h2><small>Free time includes breaks and outside hours</small></div>
 <p>Study window · ${times(windowFor(user.plan,focusDay))}</p>
 ${rows.map(r=>gaps.includes(r)?`<div class="row free"><div class="grow"><b>${times(r)}</b><p>Free · ${duration(r)} min · ${nextClass(user.plan,focusDay,r.end)}</p></div>${button('Plan time',"slotForm('"+r.start+"','"+r.end+"')")}</div>`:r.target?sessionLine(r):'<div class="row"><div><b>'+times(r)+'</b><p>Class · '+escapeHtml(r.name)+'</p></div></div>').join('')}</section>`
}
function sessionLine(s){
 const i=user.plan.slots.indexOf(s)
 return `<div class="periodTask dayTask ${s.done?'checked':''}">${removeButton(i)}<small>${times(s)}</small><strong>${escapeHtml(s.note||s.name)}</strong>${escapeHtml(findTarget(s.target)?.name||s.name)}${taskActions(i)}</div>`
}
function hoursForm(){
 const h=windowFor(user.plan,focusDay)
 dialogBox('Available study hours',`<form onsubmit="saveHours(event)">
 <label>Apply to<select id="dayFilter"><option value="one">Every ${prettyDate(focusDay).split(',')[0].split(' ')[0]}</option><option value="all">All days</option></select></label>
 <label>Start<input id="windowStart" type="time" required value="${h.start}"></label>
 <label>End<input id="windowEnd" type="time" required value="${h.end}"></label>
 <button class="primary">Save hours</button></form>`)
}
function saveHours(e){
 e.preventDefault()
 const p=user.plan
 const start=$('windowStart').value,end=$('windowEnd').value
 if(start>=end){alert('End time must be later.');return}
 const all=$('dayFilter').value==='all'
 if(all){p.from=start;p.until=end;p.windowByDay={}}
 else p.windowByDay[weekDay(focusDay)]={start,end}
 $('modal').close()
 save()
 render()
}
function preferred(date){
 const options=targets()
 const rank=t=>{
   const due=[t.due,...(t.work||[]).map(w=>w.due)].filter(Boolean).sort()[0]
   const index=targets().findIndex(x=>x.id===t.id)
   const review=index>=0&&model.stats[index].count?1-model.predict(index,1):0
   return (due&&due<=addDays(date,3)?3:0)+review+1-weeklyMinutes(user.plan,t.id,date,false)/(30*t.quota)
 }
 return options.sort((a,b)=>rank(b)-rank(a))[0]
}
function scheduleFor(i){
 const now=new Date(),minute=now.getHours()*60+now.getMinutes()
 for(let n=0;n<60;n++){
  const date=addDays(todayKey(),n)
  for(const gap of periodList(user.plan,date).sort((a,b)=>Number(!!a.extra)-Number(!!b.extra))){
   const start=Math.max(minutes(gap.start),n?0:Math.ceil(minute/5)*5)
   if(start>=minutes(gap.end))continue
   focusDay=date
   slotForm(clock(start),clock(Math.min(start+60,minutes(gap.end))),-1,i)
   return
  }
 }
 message('No free period found. Check study hours in Weekly planner.')
}
function editSlot(i){
 const slot=user.plan.slots[i]
 focusDay=slot.date
 slotForm(slot.start,slot.end,i,targets().findIndex(t=>t.id===slot.target))
}
function slotForm(start,end,i=-1,selected=-1){
 const options=[...targets(),personal]
 const best=preferred(focusDay)||personal
 const row=user.plan.slots[i]
 const chosen=row?.target===personal.id?options.length-1:selected<0?options.indexOf(best):selected
 dialogBox('Plan a task',`<form onsubmit="book(event,${i})">
 <label>Date<input type="date" id="studyDate" required value="${focusDay}"></label>
 <label>Subject, skill or personal task<select id="pick">${options.map((t,j)=>'<option value="'+j+'" '+(j===chosen?'selected':'')+'>'+escapeHtml(t.name)+' · '+escapeHtml(t.kind)+'</option>').join('')}</select></label>
 <small>${targets().length?'Suggested for '+prettyDate(focusDay)+' · '+escapeHtml(best.name):'You can add a personal task without choosing a subject.'}</small>
 <div class="pair"><label>Start<input id="slotStart" data-id="${escapeHtml(row?.id||'')}" type="time" value="${start}" required></label><label>End<input id="slotEnd" type="time" value="${end}" required></label></div>
 <div class="durations">${[15,25,45,60].map(n=>'<button type="button" class="link" onclick="setDuration(event,'+n+')">'+n+' min</button>').join('')}</div>
 <label>Task or unit<input placeholder="e.g. MPMC Unit 5" id="note" maxlength="200" value="${escapeHtml(row?.note||'')}"></label>
 ${row?'':'<label>Repeat weekly for this many weeks (1 = once)<input type="number" min="1" max="24" value="1" required id="repeat"></label>'}
 <div class="tools"><button class="primary">Save session</button>${row?'<button type="button" onclick="cancelSlot('+i+')">Remove</button>':''}</div>
 <p id="slotError" role="alert"></p></form>`)
}
function book(e,i){
 e.preventDefault()
 const p=user.plan,t=[...targets(),personal][+$('pick').value]
 if(t===personal&&!$('note').value.trim()){$('slotError').textContent='Enter a name for your task.';return}
 const rows=[]
 for(let n=0;n<Number($('repeat')?.value||1);n++){
   const row={id:p.slots[i]?.id||crypto.randomUUID(),date:addDays($('studyDate').value,n*7),target:t.id,
     name:t.name,start:$('slotStart').value,end:$('slotEnd').value,note:$('note').value,done:false}
   if(!sessionFits(p,row)){
     $('slotError').textContent='Choose a free period inside your study hours on '+row.date+'.'
     return
   }
   rows.push(row)
 }
 if(i<0)p.slots.push(...rows)
 else p.slots[i]=rows[0]
 focusDay=rows[0].date
 weekStart=monday(focusDay)
 $('modal').close()
 save()
 if(page===0||page===1)render()
 else go(0)
 if(!saveIssue)message(rows.length===1?'Session saved in Planned work.':rows.length+' sessions added to Planned work.')
}
function cancelSlot(i){
 user.plan.slots.splice(i,1)
 $('modal').close()
 save()
 render()
}
function completeSlot(i){
 const s=user.plan.slots[i]
 if(!s.done&&s.date>todayKey()){message('This session is scheduled for a future date.');return}
 if(!s.done&&!s.checkedIn){message("Check in before marking this task complete.");return}
 s.done=!s.done
 save()
 render()
}
