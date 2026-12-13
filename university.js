titles.push('Semester','Exam centre','Recharge','Study assistant')
const campusTools=[[13,'CalendarDays','Semester'],[14,'ListChecks','Exam centre'],[15,'Timer','Recharge'],[16,'Sparkles','Ask Learnwise']]
function visibleMenu(){return [...menuUI.slice(0,4),...campusTools,...menuUI.slice(4)]}
function uniLinks(){return '<section class="campusTools">'+campusTools.map(([i,g,n])=>button(icon(g)+n,'go('+i+')')).join('')+'</section>'}
const schoolPortal='https://student.srmap.edu.in/'
let selectedTerm=0
function termList(){return user.terms??=[]}
function term(){return termList()[selectedTerm]||termList()[0]}
function schoolRows(rows){
 if(!Array.isArray(rows)||!rows.length||rows.length>100)throw Error('Select a JSON array of 1–100 course records.')
 const seen=new Set()
 return rows.map(r=>{
  const code=String(r.subject_code||'').trim().toUpperCase(),name=String(r.subject_name||code).trim()
  const integer=n=>/^\d{1,5}$/.test(String(n))
  if(!code||code.length>50||seen.has(code)||!integer(r.present)||!integer(r.classes_conducted)||+r.present>+r.classes_conducted)throw Error('Each course needs a unique code and valid present and conducted counts.')
  seen.add(code)
  return {code,name:name.slice(0,120),attended:+r.present,held:+r.classes_conducted}
 })
}
function semesterPage(){
 const t=term()
 const portal=srmEligible?`<section class="card stack campusPanel"><div class="barUI"><h2>SRM AP student portal</h2><span class="pill">${reviewMode?'Demo account':'University email'}</span></div>
 <p>Open your official portal separately. Import an attendance copy or enter your counts here. No portal password is collected.</p>
 <div class="tools"><a class="portalLink" target="_blank" rel="noopener noreferrer" href="${schoolPortal}">Open portal ↗</a>${t?'<label class="portalLink">Import attendance<input type="file" accept=".json" onchange="importSchool(this)"></label>':''}</div>
 <details><summary>Attendance file format</summary><p>Use a JSON array. Only these fields are imported. Totals here use raw counts and exclude special adjustments.</p><code>[{"subject_code":"ECE303","subject_name":"Microprocessors","present":18,"classes_conducted":22}]</code></details></section>`:''
 const subjectList=targets().filter(x=>x.kind==='Subject')
 const records=t?.rows||[]
 const total=records.reduce((n,r)=>n+r.held,0),present=records.reduce((n,r)=>n+r.attended,0)
 return `<div class="stack"><div class="barUI"><div class="tools">${termList().map((x,i)=>button(escUI(x.name),'selectedTerm='+i+';render()',x===t?'primary':'outline')).join('')}</div>${button('+ New semester','editTerm(true)')}</div>
 ${t?`<section class="card stack"><div class="barUI"><div><div class="eyebrow">${escUI(t.start)} — ${escUI(t.end)}</div><h2>${escUI(t.name)}</h2></div>${link('Edit semester','editTerm(false)')}</div>
 <div class="metricsUni"><div><b>${total?(100*present/total).toFixed(1)+'%':'—'}</b>Overall attendance</div><div><b>${present} / ${total}</b>Classes attended</div><div><b>${t.goal}%</b>Personal target</div></div>
 <div class="barUI"><h2>Attendance by subject</h2>${button('+ Record','recordUI(-1)')}</div>
 ${records.map((r,i)=>{
 let score=r.held?r.attended*100/r.held:0,need=Math.max(0,Math.ceil((t.goal*r.held-100*r.attended)/(100-t.goal)))
 return `<div class="attRow"><div class="barUI"><strong>${escUI(r.name)}</strong>${link('Edit','recordUI('+i+')')}</div><small>${escUI(r.code)} · ${r.attended} of ${r.held} attended · ${r.held-r.attended} missed</small>${track(score/100)}<div class="barUI"><b>${r.held?score.toFixed(1)+'%':'No classes'}</b><small>${!r.held?'':need?'Attend the next '+need+' to reach '+t.goal+'%':'Target met'}</small></div></div>`
 }).join('')||'<p>Add attendance counts for this semester.</p>'}
 <small>Personal estimates only. Confirm attendance eligibility with your university.</small></section>`:'<section class="card"><h2>Set your semester dates</h2><p>Create your first semester to track attendance.</p></section>'}
 ${portal}
 <section class="card stack"><h2>Current coursework</h2><small>From your selected subjects across Learnwise</small>${subjectList.flatMap(t=>(t.work||[]).map((w,k)=>'<div class="barUI"><div>'+escUI(w.name)+'<br><small>'+escUI(t.name)+' · '+escUI(w.due||'No date')+'</small></div>'+button('Schedule','planAssignment('+targets().indexOf(t)+','+k+')')+'</div>')).join('')||'<p>No assignments loaded.</p>'}</section></div>`
}
function editTerm(add){
 const t=add?{}:term()
 dialogBox('Semester details',`<form class="stack" onsubmit="storeTerm(event,${add})"><label>Semester name<input id="termName" required maxlength="50" value="${escUI(t.name||'')}"></label><label>Starts<input id="termStart" type="date" required value="${escUI(t.start||todayKey())}"></label><label>Ends<input id="termEnd" required type="date" value="${escUI(t.end||addDays(todayKey(),120))}"></label><label>Personal attendance target (%)<input id="goalPct" type="number" min="1" max="99" required value="${Number(t.goal)||75}"></label><button class="primary">Save semester</button></form>`)
}
function storeTerm(e,add){
 e.preventDefault()
 const t={name:$('termName').value.trim(),start:$('termStart').value,end:$('termEnd').value,goal:+$('goalPct').value}
 if(!t.name||t.end<t.start)return alert('Check the semester name and dates.')
 if(add)selectedTerm=termList().push({...t,rows:[]})-1
 else Object.assign(term(),t)
 $('modal').close();save();render()
}
function recordUI(i){
 const r=term().rows[i]||{}
 dialogBox('Attendance record',`<form class="stack" onsubmit="recordSave(event,${i})"><label>Course code<input id="uniCode" maxlength="50" required value="${escUI(r.code||'')}"></label><label>Subject<input list="subjectsUni" id="uniName" required maxlength="120" value="${escUI(r.name||'')}"></label><datalist id="subjectsUni">${targets().map(t=>'<option value="'+escUI(t.name)+'"></option>').join('')}</datalist><label>Classes attended<input id="uniPresent" type="number" required min="0" max="99999" value="${Number(r.attended)||0}"></label><label>Classes conducted<input id="uniHeld" type="number" required min="0" max="99999" value="${Number(r.held)||0}"></label><button class="primary">Save counts</button></form>`)
}
function recordSave(e,i){
 e.preventDefault()
 try{
 const r=schoolRows([{subject_code:$('uniCode').value,subject_name:$('uniName').value,present:$('uniPresent').value,classes_conducted:$('uniHeld').value}])[0]
 if(term().rows.some((a,j)=>i!==j&&a.code===r.code))return alert('This course already exists. Edit its record instead.')
 if(i<0)term().rows.push(r);else term().rows[i]=r
 $('modal').close();save();render()
 }catch(err){alert(err.message)}
}
async function importSchool(input){
 if(!srmEligible||!input.files[0])return
 const t=term(),file=input.files[0];input.value=''
 try{
  if(file.size>300000)throw Error('Choose an attendance JSON file below 300 KB.')
  const raw=JSON.parse(await file.text()),rows=schoolRows(raw.attendance||raw)
  if(t!==term()||!confirm('Add or update '+rows.length+' attendance records in '+t.name+' by course code?'))return
  t.rows=[...new Map([...t.rows,...rows].map(x=>[x.code,x])).values()];save();render()
 }catch(e){message('Attendance import failed. Check codes and counts in the JSON file.')}
}
let studioId='',importRunning=false
function studioFor(i){studioId=targets()[i]?.id;go(14)}
function studioPage(){
 const list=targets()
 if(!list.length)return emptyStudy()
 const t=list.find(x=>x.id===studioId)||list[0]
 studioId=t.id;currentTopic=list.indexOf(t);exam=null
 const units=unitsFor(t),files=driveFiles(t)
 return `<div class="stack"><section class="card stack campusPanel"><div class="eyebrow">Practice studio</div><h2>Turn your notes into a test</h2><label>Subject or skill<select id="studioTarget" onchange="studioId=targets()[this.selectedIndex].id;render()">${list.map(x=>'<option '+(x===t?'selected':'')+'>'+escUI(x.name)+'</option>').join('')}</select></label></section>
 <div class="pair"><section class="card stack"><h2>1. Add your PDFs</h2>
 <label class="drop">Upload from this device<input id="unitFiles" type="file" accept="application/pdf,.pdf" multiple onchange="uploadUnits(this)"></label><small>Choose English PDFs with selectable text. Scanned pages need text recognition first.</small>
 <div role="status" id="unitStatus"></div><h3>Drive materials</h3>
 ${files.length?'<small>'+ (reviewMode?'Local sample PDFs simulate Drive selection.':'Use only material you have permission to study. Drive import requests read access to Drive. Only checked files are downloaded.')+'</small>'+files.map((f,i)=>'<label class="row"><input type="checkbox" class="pickPDF" value="'+i+'">'+escUI(f.name)+'</label>').join('')+button('Import selected PDFs','batchPDF(this)'):'<p>No linked files. Upload PDFs above or add notes below.</p>'}
 <details><summary>Paste a unit from your notes</summary><label>Title<input id="unitTitle" maxlength="100"></label><label>Notes<textarea id="unitText" maxlength="100000"></textarea></label>${button('Add notes','addNotes()')}</details></section>
 <section class="card stack"><h2>2. Choose units</h2>${units.map((u,i)=>'<label class="row"><input class="unitPick" type="checkbox" onchange="paperCount()" checked value="'+i+'">'+escUI(u.name)+' · '+u.facts.length+' passages</label>').join('')||'<p>Import a PDF or paste notes to start.</p>'}
 <small id="paperCount">${unitBank(units).length} usable passages</small>
 <h2>3. Generate practice</h2><div id="practiceFeedback" role="status"></div>
 <div class="tools"><label>Questions<select id="length"><option>5</option><option>10</option><option>15</option><option>20</option></select></label><label>Mode<select id="mode"><option value="-1">Adaptive</option><option value="0">Multiple choice</option><option value="1">Hinted recall</option><option value="2">Free recall</option></select></label></div>
 <label>Time limit<select id="timedMinutes"><option value="0">Untimed</option><option value="5">5 minutes</option><option value="15">15 minutes</option><option value="30">30 minutes</option></select></label>
 ${button('Start mock test',"buildSession('quiz')",'primary')}
 <div class="tools">${[10,25,50,100].map(n=>button(n+'-mark paper',"buildSession('paper',"+n+")")).join('')}</div>
 <small>10 and 25 marks need 5 passages. Choose 11 distinct passages for 50 marks or 21 for 100 marks. Include at least four concepts. Review generated questions against the original material.</small></section></div></div>`
}
async function batchPDF(btn){
 if(importRunning)return
 const t=targets()[currentTopic],all=driveFiles(t),chosen=Array.from(document.querySelectorAll('.pickPDF:checked'),b=>all[+b.value])
 const status=$('unitStatus')
 if(!chosen.length){status.textContent='Select a Drive file first.';return}
 importRunning=true;btn.disabled=true
 const results=[]
 try{
 for(const f of chosen){
 if(!status.isConnected)break
 status.textContent='Reading '+f.name
 try{results.push(f.name+' · '+await bringDrive(t,f))}catch(e){results.push(f.name+' · '+e.message)}
 }
 if(status.isConnected){render();message(results.join(' · '))}
 }finally{btn.disabled=false;importRunning=false}
}
let gameTimer,gameSeq=[],pressed=0,level=1
function stopBreak(){if(gameTimer)clearTimeout(gameTimer);gameTimer=0}
function breakPage(){return `<section class="card stack calm"><div class="eyebrow">Pattern garden · A short break</div><h2>Follow the lights</h2><p>Watch the numbered tiles, then tap them in the same order. Take as long as you like.</p>
 <strong id="gardenStatus" aria-live="polite">Three rounds · No timer</strong>
 <div class="garden">${['Waves','Layers','Sparkles','Radio'].map((g,i)=>'<button disabled onclick="tapGarden('+i+')">'+icon(g)+' '+(i+1)+'</button>').join('')}</div>
 <div class="tools">${button('Start game','level=1;showGarden(true)','primary')}${button('Replay','showGarden(false)')}${button('Back to study','go(0)')}</div></section>`}
function showGarden(fresh){
 stopBreak()
 const tiles=[...document.querySelectorAll('.garden button')]
 if(fresh||!gameSeq.length)gameSeq=Array.from({length:level+1},()=>Math.floor(Math.random()*4))
 tiles.forEach(t=>{t.disabled=true;t.classList.remove('lit')})
 let j=0;pressed=0
 const label=$('gardenStatus')
 function next(){
 if(!label.isConnected)return
 if(j===gameSeq.length){tiles.forEach(t=>t.disabled=false);label.textContent='Your turn · 0 / '+j;return}
 const i=gameSeq[j++];tiles[i].classList.add('lit');label.textContent='Round '+level+' · Watch '+(i+1)
 gameTimer=setTimeout(()=>{tiles[i].classList.remove('lit');gameTimer=setTimeout(next,230)},680)
 }
 next()
}
function tapGarden(i){
 const label=$('gardenStatus')
 if(i!==gameSeq[pressed]){pressed=0;label.textContent='Try again from the first tile, or replay.';return}
 pressed++;label.textContent='Your turn · '+pressed+' / '+gameSeq.length
 if(pressed===gameSeq.length){
 document.querySelectorAll('.garden button').forEach(t=>t.disabled=true)
 if(level===3){label.textContent='All three rounds complete. Take a moment before returning.';return}
 label.textContent='Nice work. Next round…';gameTimer=setTimeout(()=>{level++;showGarden(true)},1100)
 }
}
const historyUni=[]
function chatPage(){
 return `<section class="card stack assistantUni"><div class="eyebrow">Ask Learnwise · Local assistant</div><h2>What do you want to study?</h2><p>I can check your schedule, assignments and attendance, or find a passage in your notes. I use keyword matching. Your questions stay in this tab.</p>
 <div class="tools">${['Free periods','Assignments','Attendance','Study plan','Mock test'].map(q=>button(q,"askUni('"+q+"')")).join('')}</div>
 <div id="chatLog" aria-live="polite">${chatLog()}</div>
 <form class="chatForm" onsubmit="event.preventDefault();askUni(this.elements.question.value);this.reset()"><input aria-label="Ask Learnwise" name="question" placeholder="Try: What is a timer?" maxlength="240" required><button class="primary">Send</button></form>${link('Clear conversation','historyUni.length=0;render()')}</section>`
}
function chatLog(){return historyUni.map(([q,a])=>'<div class="msgQ">'+escUI(q)+'</div><div class="msgA">'+escUI(a)+'</div>').join('')}
function answerUni(query){
 const q=query.toLowerCase(),p=user.plan,dayIndex=weekdays.findIndex(w=>new RegExp('\\b'+w.toLowerCase()+'[a-z]*\\b').test(q))
 let day=q.includes('tomorrow')?addDays(todayKey(),1):dayIndex>=0?addDays(todayKey(),(dayIndex-weekDay(todayKey())+7)%7):todayKey()
 if(/free|gap|leisure/.test(q))return prettyDate(day)+' · '+(periodList(p,day).filter(g=>!g.extra).map(times).join(' · ')||'No free periods in your study window.')
 if(/assign|due|deadline/.test(q))return targets().flatMap(t=>(t.work||[]).map(w=>t.name+' — '+w.name+' · '+(w.due||'No due date'))).join('\n')||'No assignments in your selected subjects.'
 if(/attend|absen/.test(q))return term()?.rows.map(r=>r.name+' · '+r.attended+'/'+r.held+' '+(r.held?(100*r.attended/r.held).toFixed(1)+'%':'')).join('\n')||'Add course counts in Semester first.'
 if(/plan|schedule|task/.test(q))return p.slots.filter(s=>s.date===day&&!s.done).sort((a,b)=>a.start.localeCompare(b.start)).map(s=>times(s)+' · '+(s.note||s.name)).join('\n')||'No pending tasks for '+prettyDate(day)+'.'
 if(/paper|mock test|quiz/.test(q))return 'Open Exam centre, choose your course and import PDFs. Select the units, then choose a mock test or a 50- or 100-mark paper.'
 const words=q.match(/[a-z0-9]+/g)?.filter(w=>!['what','is','a','the','an','me','tell','about','explain','how','can','you','are','of','do','does'].includes(w))||[]
 let best=0,answer=''
 for(const u of user.study)if(findTarget(u.subjectId))for(const f of u.facts){
  const score=words.reduce((n,w)=>n+(f.term.toLowerCase()===w?4:f.text.toLowerCase().split(/\W+/).includes(w)?1:0),0)
  if(score>best){best=score;answer=f.text+'\nSource · '+u.name+' · page '+f.page}
 }
 return answer||'I could not find that in your notes. Try a course term, free periods, attendance or assignments.'
}
function askUni(q){
 if(!q.trim())return
 historyUni.push([q,answerUni(q)])
 if(historyUni.length>20)historyUni.shift()
 const log=$('chatLog');log.innerHTML=chatLog();log.scrollTop=log.scrollHeight
}
const reviewMode=false
