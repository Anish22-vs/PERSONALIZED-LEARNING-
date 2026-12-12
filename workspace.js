const trail=[]
function backPage(){
 const last=trail.pop()
 if(!last)return go(0,true)
 focusDay=last.day
 if(last.page===8){
  currentTopic=targets().findIndex(t=>t.id===last.id)
  if(currentTopic<0)return go(11,true)
  exam=last.exam
 }
 go(last.page,true)
 window.scrollTo(0,last.y)
}
function paintScroll(){
 const el=$('scrollMeter')
 if(!el?.style)return
 const h=document.documentElement.scrollHeight-window.innerHeight
 el.style.transform='scaleX('+(h>0?Math.min(1,Math.max(0,window.scrollY/h)):0)+')'
}
window.addEventListener('scroll',paintScroll,{passive:true})
window.addEventListener('resize',paintScroll)
function slideWork(step){
 const strip=document.querySelector('.carousel')
 strip.scrollBy({left:step*(strip.firstElementChild.offsetWidth+14)})
}
function plannedWork(p){
 const today=todayKey()
 const first=weekStart||monday(today),last=addDays(first,6)
 const sorted=p.slots.filter(s=>s.date>=first&&s.date<=last).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start))
 const pending=sorted.filter(s=>!s.done),done=sorted.filter(s=>s.done).reverse()
 const row=s=>{
  const i=p.slots.indexOf(s)
  const date=s.date===today?'Today':s.date===addDays(today,1)?'Tomorrow':prettyDate(s.date)+' '+s.date.slice(0,4)
  return `<div class="taskRow ${s.done?'finished':''}">${removeButton(i)}<div class="when"><b>${date}</b><small>${times(s)}</small></div>
  <div class="grow"><h3>${escapeHtml(s.note||s.name||'Study session')}</h3><small>${escapeHtml(findTarget(s.target)?.name||s.name)} · ${duration(s)} min</small></div>
  ${taskActions(i)}</div>`
 }
 const active=pending.filter(s=>s.date>=today),late=pending.filter(s=>s.date<today).reverse()
 return `<section class="card agenda"><div class="spread"><h2>Planned work <span class="pill">${pending.length} pending</span></h2><div class="turn">${active.length>1?'<button aria-label="Previous plan" class="outline" onclick="slideWork(-1)">‹</button><button aria-label="Next plan" class="outline" onclick="slideWork(1)">›</button>':''}${button(icon('Plus')+'Plan time','focusDay=(weekStart===monday(todayKey())||!weekStart)?todayKey():weekStart;go(1)','primary')}</div></div>
 ${active.length?`<div class="carousel" tabindex="0" aria-label="Upcoming study sessions">${active.map(row).join('')}</div>`:'<p>No upcoming sessions. Choose a free period to plan your next task.</p>'}
 ${late.length?'<details open><summary>Earlier unfinished work · '+late.length+'</summary><div class="past">'+late.map(row).join('')+'</div></details>':''}
 ${done.length?'<details><summary>Completed · '+done.length+'</summary><div class="past">'+done.map(row).join('')+'</div></details>':''}</section>`
}
async function recoverSlots(input){
 try{
 const data=JSON.parse(await input.files[0].text())
 if(data.profile!=='personal'||!Array.isArray(data.plan?.slots))throw Error('Choose a Learnwise export.')
 const p=user.plan,next={...p,slots:p.slots.slice()}
 const time=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)
 for(const s of data.plan.slots){
  if(!s||typeof s.id!=='string'||(!findTarget(s.target)&&s.target!==personal.id)||next.slots.some(x=>x.id===s.id)||!time(s.start)||!time(s.end)||typeof s.date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(s.date)||!sessionFits(next,s))continue
  next.slots.push({id:s.id,target:s.target,date:s.date,start:s.start,end:s.end,note:String(s.note||''),name:(findTarget(s.target)||personal).name,done:s.done===true})
 }
 const count=next.slots.length-p.slots.length
 if(!count)return message('No missing sessions fit. Check subject selections, study hours and conflicts.')
 if(confirm('Add '+count+' missing sessions? Existing entries, overlaps and unselected subjects are skipped.')){
  p.slots=next.slots;save();go(0)
 }
 }catch(e){message(e.message)}
 finally{input.value=''}
}
let uploads=[],listing=0
function notebook(){
 if(!syncAllowed)return '<div class="stack"><p>Write notes for this session. Notebook uploads require Drive sync.</p>'+noteCards()+'</div>'
 return `<div class="desk"><section class="card stack"><h2>${icon('NotebookPen')} Uploads</h2>
 <small>Private to this Google account in Learnwise. Download originals here. Planner exports exclude files.</small>
 <label>Subject<select id="fileTarget"><option value="-1">Personal</option>${options(topics)}</select></label>
 <label>Type<select id="fileCategory"><option>Notes</option><option>Assignment</option></select></label>
 <label class="drop">${icon('Plus')} Upload notes or assignments<input id="notebookFile" type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.docx,.pptx,.txt" onchange="uploadNotes(this)"></label>
 <small>PDF, JPG, PNG, DOCX, PPTX or TXT · 20 MB each</small>
 <p id="fileState" role="status"></p><div id="myFiles">Loading uploads…</div></section>
 <section><h2>Written notes</h2>${noteCards()}</section></div>`
}
async function loadUploads(course=null){
 const seq=++listing
 const dest=$('myFiles')
 if(!syncAllowed){if(dest)dest.textContent='Sign in with sync to access Notebook files.';return}
 if(typeof fetch==='undefined')return
 try{
 const query=new URLSearchParams({spaces:'appDataFolder',q:"trashed=false and appProperties has { key='learnwise' and value='notebook' }",fields:'nextPageToken,files(id,name,appProperties,size,createdTime)',orderBy:'createdTime desc'})
 const rows=[]
 do{
 const result=await googleRequest(drive+'?'+query,{cache:'no-store'})
 rows.push(...result.files)
 if(!result.nextPageToken)break
 query.set('pageToken',result.nextPageToken)
 }while(true)
 if(seq!==listing)return
 uploads=course?rows.filter(f=>f.appProperties.course===course):rows
 dest.innerHTML=uploads.map((file,i)=>`<div class="uploadRow"><b>${escapeHtml(file.name)}</b><small>${escapeHtml(file.appProperties.category)} · ${escapeHtml(findTarget(file.appProperties.course)?.name||file.appProperties.label||'Personal')} · ${escapeHtml(file.createdTime.slice(0,10))}</small><div class="tools">${link('Download','downloadNote('+i+')')}${course?'':link('Delete','deleteUpload('+i+')')}</div></div>`).join('')||'<p>No files uploaded yet.</p>'
 }catch(e){dest.textContent=e.message}
}
async function uploadNotes(input){
 const t=targets()[+$('fileTarget').value],category=$('fileCategory').value,state=$('fileState')
 const report=[]
 input.disabled=true
 for(const file of Array.from(input.files)){
  try{
   if(!/\.(pdf|jpe?g|png|docx|pptx|txt)$/i.test(file.name)||file.size>20971520||!file.size)throw Error('Choose a supported file up to 20 MB.')
   state.textContent='Uploading '+file.name
   const boundary=crypto.randomUUID()
   const metadata={name:file.name,parents:['appDataFolder'],appProperties:{learnwise:'notebook',course:t?.id||'personal',category,label:Array.from(t?.name||'Personal').slice(0,25).join('')}}
   const body=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(metadata)+'\r\n--'+boundary+'\r\nContent-Type: application/octet-stream\r\n\r\n',file,'\r\n--'+boundary+'--\r\n'])
   await googleRequest('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body})
   report.push(file.name+' saved.')
  }catch(e){report.push(file.name+' · '+e.message)}
 }
 input.value='';input.disabled=false;state.textContent=report.join(' ')
 if(page===4)loadUploads()
}
async function fileAction(i,remove){
 const file=uploads[i],state=$('fileState')
 if(remove&&!confirm('Permanently delete '+file.name+' from Notebook?'))return
 try{
 const res=await fetch(drive+'/'+encodeURIComponent(file.id)+(remove?'':'?alt=media'),{headers:{Authorization:'Bearer '+token},method:remove?'DELETE':'GET'})
 if(!res.ok)throw Error('File request failed. Check your connection or reconnect Google in Preferences.')
 if(remove){state.textContent='File deleted.';if(page===4)loadUploads();return}
 const a=document.createElement('a')
 a.href=URL.createObjectURL(await res.blob());a.download=file.name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch(e){state.textContent=e.message}
}
function downloadNote(i){return fileAction(i,false)}
function deleteUpload(i){return fileAction(i,true)}
