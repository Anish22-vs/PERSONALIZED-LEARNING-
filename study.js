let activeEvents=[],topics=[],currentTopic=0,exam=null
function targetIndex(e){
 return targets().findIndex(x=>e.subjectId?x.id===e.subjectId:x.name.toLowerCase()===courses[e.t]?.[0].toLowerCase())
}
let studyCache
function prepareStudy(){
 user.study??=[]
 const list=targets(),signature=JSON.stringify(list.map(t=>[t.id,t.name]))
 if(studyCache?.events===user.events&&studyCache.count===user.events.length&&studyCache.signature===signature)return
 studyCache={events:user.events,count:user.events.length,signature}
 topics=list.map(t=>t.name)
 activeEvents=user.events.map(e=>({...e,t:targetIndex(e)})).filter(e=>e.t>=0)
 model=train(activeEvents,topics)
}
function tile(i){return '<span class="tile" style="background:#cef0e4">'+icon(targets()[i]?.kind==='Subject'?'BookOpen':'Target')+'</span>'}
function options(list){return list.map((v,i)=>'<option value="'+i+'">'+escapeHtml(v)+'</option>').join('')}
function unitsFor(t){return user.study.filter(u=>u.subjectId===t.id)}
function emptyStudy(){
 return '<section class="card stack"><h2>Choose what to study</h2><p>Add a subject, skill or course to start building your own practice library.</p><div class="tools">'+button('My subjects','go(10)','primary')+button('Skills & courses','go(12)')+'</div></section>'
}
function library(){
 if(!topics.length)return emptyStudy()
 return '<div class="tools">'+button('My results','go(3)')+button('Practice priorities','go(5)')+'<input aria-label="Find a subject or skill" type="search" placeholder="Find a subject or skill" oninput="findCourse(this.value)"></div><p id="emptySearch" hidden>No matching subjects or skills.</p><div class="catalog">'+targets().map((t,i)=>{
 const units=unitsFor(t),s=model.stats[i]
 return `<section class="card stack studyChoice" data-course="${escapeHtml(t.name)}"><div class="flex">${tile(i)}<div><small>${escapeHtml(t.kind)}</small><h2>${escapeHtml(t.name)}</h2></div></div>
 <p>${units.length} units · ${driveFiles(t).length} Drive links · ${s.count?accuracy(s)+' correct':'No attempts yet'}</p>
 <div class="tools">${button(units.length?'Study & quiz':'Add study material','openLesson('+i+')','primary')}${units.length?button('Flashcards','openLesson('+i+');beginCards()'):''}${button('50-mark paper','openLesson('+i+',50)')}${button('100-mark paper','openLesson('+i+',100)')}</div></section>`
 }).join('')+'</div>'
}
function practice(){return library()}
function progress(){
 if(!topics.length)return emptyStudy()
 return `<div class="pair">${activity()}<section class="card stack"><h2>Quiz results</h2><p>Today · ${activeEvents.filter(e=>e.date===day(new Date())).length} of ${user.goal} questions</p>
 ${topics.map((n,i)=>{const s=model.stats[i];return `<div>${link(escapeHtml(n),'openLesson('+i+')')} · ${s.hits}/${s.count} correct ${track(s.hits/(s.count||1))}</div>`}).join('')}</section></div>`
}
function lab(){
 if(!topics.length)return emptyStudy()
 return `<div class="pair"><section class="card stack"><h2>Practice priorities</h2><p>New topics come first, followed by areas that need more practice.</p>
 ${model.order.map(i=>`<div class="row">${tile(i)}<div class="grow">${link(escapeHtml(topics[i]),'openLesson('+i+')')}<small>${model.stats[i].count} answers · ${accuracy(model.stats[i])}</small></div><b>${model.stats[i].count>=3?pct(model.predict(i,1)):'Learning'}</b></div>`).join('')}
 <small>Estimates show your chance of answering a hinted recall question correctly after at least three attempts.</small></section>
 <section class="card stack"><h2>How practice adapts</h2><p>Online logistic regression learns from your quiz results, recent accuracy, experience and question difficulty. Adaptive quizzes aim for about 75% correct by adjusting hints.</p>
 <p>PDF text supplies the questions. Each prediction is scored before the model sees your answer.</p>
 ${activeEvents.length?`<h3>Prediction error · lower is better</h3><p>Brier score ${model.loss.toFixed(3)} · Running average baseline ${model.baseline.toFixed(3)} · ${activeEvents.length} answers</p>`:'<p>Finish a quiz to see your prediction error.</p>'}</section></div>`
}
function openLesson(i,paper=false){
 currentTopic=i;exam=null;go(8)
 if(paper) {
  if(unitsFor(targets()[i]).length)buildSession('paper',paper===100?100:50)
  else message('Add unit PDFs or notes below to create a model paper.')
 }
}
function driveFiles(t){
 const list=[]
 for(const f of [...(t.files||[]),{name:t.name,link:t.link}]){
  try{
   const url=new URL(f.link)
   if(url.protocol!=='https:'||!['drive.google.com','docs.google.com'].includes(url.hostname))continue
   const id=f.fileId||url.searchParams.get('id')||url.pathname.match(/\/d\/([\w-]+)/)?.[1]
   if(id&&/^[\w-]+$/.test(id)&&!list.some(x=>x.id===id))list.push({...f,id})
  }catch{}
 }
 return list
}
function lesson(){
 const t=targets()[currentTopic]
 if(!t)return library()
 if(exam)return paperView(t)
 const units=unitsFor(t),files=driveFiles(t)
 return `<div class="stack"><div class="spread"><h2>${escapeHtml(t.name)}</h2>${link('Practice library','go(11)')}</div>
 <div id="practiceFeedback" role="status"></div><div class="pair studyRoom"><section class="card stack"><h2>Choose units</h2>${units.length?'<small>Use the same selection for flashcards, quizzes and papers.</small>':''}
 ${units.length?units.map((u,i)=>`<div class="row"><label class="grow"><input class="unitPick" onchange="paperCount()" type="checkbox" checked value="${i}"> ${escapeHtml(u.name)} · ${u.facts.length} passages</label>${link('Remove','removeUnit('+i+')')}</div>`).join(''):'<p>Add one PDF per unit or paste course notes. Include all units for a full syllabus paper.</p>'}
 ${units.length?`<h3>Quick practice</h3><div class="tools"><label>Questions<select id="length">${[5,10,15,20].map(n=>'<option>'+n+'</option>').join('')}</select></label><label>Format<select id="mode" onchange="modeTip()"><option value="-1">Adaptive</option><option value="0">Multiple choice</option><option value="1">Hinted recall</option><option value="2">Free recall</option></select></label></div>
 <p id="modeTip">Adaptive starts with choices and adjusts hints using your results.</p>
 <div class="tools">${button('Flashcards','beginCards()')}${button('Start quiz',"buildSession('quiz')",'primary')}${button('Retry mistakes',"buildSession('retry')")}</div>`:''}
 <hr><h3>Model question paper</h3><p>Select at least four different concepts.</p>
 <small id="paperCount">${unitBank(units).length} usable passages</small><p>50 marks · 5 × 2, 4 × 5 and 2 × 10 · 11 passages</p>
 ${button('Create 50-mark paper',"buildSession('paper',50)")}
 <p>100 marks · 10 × 2, 6 × 5 and 5 × 10 · 21 passages</p>
 ${button('Create 100-mark paper',"buildSession('paper',100)",'primary')}</section>
 <section class="card stack sources"><h2>Add study material</h2>
 ${button("Select PDFs & build a mock test","studioFor("+currentTopic+")","primary")}
 <label class="drop">${icon('Plus')} Upload unit PDFs<input id="unitFiles" type="file" accept="application/pdf,.pdf" multiple onchange="uploadUnits(this)"></label>
 <p role="status" id="unitStatus"></p>
 <small>English text PDFs only. Extracted passages are saved ${syncAllowed?'in your private Drive planner':'only until you refresh or close this tab'}. Original PDFs stay out of the planner.</small>
 ${files.length?`<details open><summary>Drive materials · ${files.length}</summary><p>Use PDF requests read access to all Drive files. Learnwise downloads only the file you choose. You can upload a copy instead.</p>${files.map((f,i)=>`<div class="row"><span class="grow">${anchor(f.link,f.name)}</span>${syncAllowed?button('Use PDF','useDrive('+i+')'):''}</div>`).join('')}</details>`:''}
 
 <details><summary>Paste unit or course notes</summary><label>Unit title<input id="unitTitle" maxlength="100" placeholder="Unit 1"></label><label>Notes<textarea id="unitText" maxlength="100000" placeholder="Paste complete sentences from your notes or curriculum here."></textarea></label>${button('Add notes','addNotes()')}</details>
 </section></div></div>`
}
function removeUnit(i){
 const u=unitsFor(targets()[currentTopic])[i]
 if(confirm('Remove these passages from your planner? Your original file stays intact.')){
 user.study=user.study.filter(x=>x!==u);save();render()
 }
}
function storeUnit(t,name,pages){
 const facts=extractFacts(pages)
 if(!facts.length)throw Error('No usable passages. Paste complete sentences for scans, tables or slides.')
 if(!targets().includes(t))throw Error('Course removed.')
 if(unitsFor(t).some(u=>JSON.stringify(u.facts)===JSON.stringify(facts)))throw Error('Already added.')
 user.study.push({id:crypto.randomUUID(),subjectId:t.id,name,facts});save()
 return facts.length+' passages added'
}
function addNotes(){
 try{
 const result=storeUnit(targets()[currentTopic],$('unitTitle').value.trim()||'Study notes',[{text:$('unitText').value,number:1}])
 render();message(result)
 }catch(e){$('unitStatus').textContent=e.message}
}
async function readPDF(buffer){
 if(buffer.byteLength>32*1024*1024)throw Error('Split PDFs larger than 32 MB into units.')
 const pdf=await import(typeof window==='undefined'?'./public/pdf.min.mjs':'/pdf.min.mjs')
 pdf.GlobalWorkerOptions.workerSrc=typeof window==='undefined'?'./pdf.worker.min.mjs':'/pdf.worker.min.mjs'
 const job=pdf.getDocument({data:new Uint8Array(buffer),isEvalSupported:false,cMapUrl:'/cmaps/',cMapPacked:true,standardFontDataUrl:'/standard_fonts/',wasmUrl:'/wasm/'})
 try{
 const doc=await job.promise,pages=[]
 if(doc.numPages>350)throw Error('Split this PDF into files of up to 350 pages.')
 for(let number=1;number<=doc.numPages;number++){
  const page=await doc.getPage(number),content=await page.getTextContent()
  let text='',prev
  for(const item of content.items){
   if(!item.str)continue
   if(prev&&prev.transform[5]-item.transform[5]>1.6*Math.max(prev.height,1))text+='\n\n'
   text+=item.str+(item.hasEOL?'\n':' ')
   prev=item
  }
  pages.push({text,number});page.cleanup()
 }
 return pages
 }finally{await job.destroy()}
}
async function uploadUnits(input){
 const t=targets()[currentTopic],status=$('unitStatus'),results=[]
 for(const file of Array.from(input.files)){
  status.textContent='Reading '+file.name
  try{results.push(file.name+' · '+storeUnit(t,file.name,await readPDF(await file.arrayBuffer())))}
  catch(e){results.push(file.name+' · '+e.message)}
 }
 if((page===8||page===14)&&targets()[currentTopic]===t){render();message(results.join(' · '))}
}
let pdfAccess
function requestDrive(){
 if(pdfAccess?.until>Date.now())return Promise.resolve(pdfAccess.value)
 return new Promise((resolve,reject)=>{
 const fail=()=>reject(Error('Drive access unavailable. Upload a downloaded PDF instead.'))
 google.accounts.oauth2.initTokenClient({client_id:googleClientId,hint:googleUser,scope:'openid https://www.googleapis.com/auth/drive.readonly',error_callback:fail,callback:async r=>{
  try{
   if(!r.access_token)return fail()
   const value=r.access_token
   const identity=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+value}})
   if(!identity.ok||(await identity.json()).sub!==googleUser)return fail()
   pdfAccess={value,until:Date.now()+1000*(r.expires_in-60)}
   resolve(value)
  }catch{fail()}
 }}).requestAccessToken()
 })
}
async function bringDrive(t,f){

 const access=await requestDrive()
 const response=await fetch(drive+'/'+f.id+'?alt=media&supportsAllDrives=true',{headers:{Authorization:'Bearer '+access}})
 if(!response.ok){pdfAccess=null;throw Error('Cannot read this file. Check access or upload a local PDF.')}
 if(+response.headers.get('content-length')>33554432)throw Error('Split this PDF into smaller files.')
 return storeUnit(t,f.name,await readPDF(await response.arrayBuffer()))
}
async function useDrive(i){
 const t=targets()[currentTopic],f=driveFiles(t)[i],status=$('unitStatus')
 status.textContent='Opening '+f.name
 try{
 const result=await bringDrive(t,f)
 if((page===8||page===14)&&targets()[currentTopic]===t){render();message(result)}
 }catch(e){status.textContent='Could not import this file. '+e.message}
}
function buildSession(kind,total=50){
 const t=targets()[currentTopic],units=unitsFor(t)
 const selected=Array.from(document.querySelectorAll('.unitPick:checked'),box=>units[+box.value])
 if(!selected.length)return practiceError('Choose at least one unit first.')
 const bank=unitBank(selected)
 if(kind==='paper'){
  try{exam=paperFrom(bank,total);go(8)}catch(e){practiceError(e.message)}
  return
 }
 const last=new Map(activeEvents.filter(e=>e.t===currentTopic).map(e=>[e.key,e.ok]))
 const d=+$('mode').value
 const candidates=bank.filter(f=>(kind!=='retry'||last.get(f.uid+':'+f.text)===0)&&(d!==0||f.choices.length===4))
 if(!candidates.length)return practiceError(kind==='retry'?'No matching mistakes. Choose adaptive mode or another unit.':'Add more distinct terms or choose recall mode.')
 const byUnit=selected.map(u=>shuffle(candidates.filter(f=>f.uid===u.id)))
 const questions=interleave(shuffle(byUnit)).slice(0,+$('length').value)
 session={expires:+$('timedMinutes')?.value?Date.now()+60000*(+$('timedMinutes').value):0,questions,index:0,hits:0,d,graded:false,t:currentTopic}
 go(7)
}
function reference(f){
 return `<p>${escapeHtml(f.text)}</p><small>${escapeHtml(f.unit)} · p. ${escapeHtml(f.page)}</small>`
}
function quiz(){
 const s=session,f=s.questions[s.index],name=escapeHtml(topics[s.t])
 if(s.cards)return cardView(s,f,name)
 if(!f)return `<section class="card stack"><small>${name}</small><h2>${s.hits} / ${s.questions.length} correct</h2>${track(s.hits/s.questions.length)}<div class="tools">${button('Back to units','openLesson('+s.t+')','primary')}${button('View progress','go(3)')}</div></section>`
 if(!s.graded){
 s.level=s.d===-1?model.level(s.t):s.d
 if(!s.level&&f.choices.length<4)s.level=1
 }
 return `<section class="card stack"><div class="spread"><h2>${name}</h2><span class="pill">${s.index+1} / ${s.questions.length}</span></div>
 ${track((s.index+Number(s.graded))/s.questions.length)}
 <small>${escapeHtml(f.unit)} · ${['Multiple choice','Hinted recall','Free recall'][s.level]}</small>
 <h3>${escapeHtml(f.prompt)}</h3>
 ${s.graded?`<div class="example"><b>${s.ok?'Correct':'Review this answer'} · ${escapeHtml(f.term)}</b>${s.ok?'':'<p>Your answer · '+escapeHtml(s.input)+'</p>'}${reference(f)}</div>${button(s.index+1===s.questions.length?'See result':'Next question','nextQuiz()','primary')}`:
 s.level===0?f.choices.map((c,i)=>button(escapeHtml(c),'gradeQuiz('+i+')','choice')).join(''):
 `<form class="stack" onsubmit="event.preventDefault();gradeQuiz(-1)"><label>Missing term ${s.level===1?'· starts with '+escapeHtml(f.term[0]):''}<input id="recall" required autocomplete="off"></label><button class="primary">Check answer</button></form>`}
 ${link('End session','go(11)')}</section>`
}
function gradeQuiz(chosen){
 const s=session
 if(s.graded||timeExpired())return
 const f=s.questions[s.index]
 s.input=chosen<0?$('recall').value:f.choices[chosen]
 if(!s.input.trim())return
 s.ok=normalise(s.input).toLowerCase()===normalise(f.term).toLowerCase()
 s.graded=true;s.hits+=Number(s.ok)
 user.events.push({subjectId:targets()[s.t].id,key:f.uid+':'+f.text,d:s.level,chosen,ok:Number(s.ok),date:day(new Date())})
 save();render()
}
function nextQuiz(){if(timeExpired())return;session.index++;session.graded=false;go(7)}
function paperView(t){
 const total=exam.reduce((n,q)=>n+q.marks,0)
 const sections=total===10?{0:'Short answers · 10 marks'}:total===25?{0:'Applications · 25 marks'}:total===100?{0:'A · Short answers · 20 marks',10:'B · Applications · 30 marks',16:'C · Long answers · 50 marks'}:{0:'A · Short answers · 10 marks',5:'B · Applications · 20 marks',9:'C · Long answers · 20 marks'}
 return `<article id="paper" class="card stack"><div class="spread"><h2>${escapeHtml(t.name)}</h2><b>${total} marks</b></div>
 <p>Model paper · Answer all questions. Generated from selected materials for revision. Actual exam questions may differ.</p>
 <div class="tools">${button('Print / Save PDF','window.print()','primary')}${button('Choose units','openLesson('+currentTopic+')')}</div>
 ${exam.map((q,i)=>`${sections[i]?'<h3>'+sections[i]+'</h3>':''}<div class="examQ"><small>${escapeHtml(q.refs[0].unit)} · ${q.marks} marks</small><p><b>${i+1}.</b> ${escapeHtml(q.prompt)}</p></div>`).join('')}
 <details><summary>Check answers and source passages</summary><p>Use the passages to check key terms. Assess explanations and examples against your notes.</p>${exam.map((q,i)=>'<h3>'+(i+1)+'. '+escapeHtml(q.refs.map(x=>x.term).join(' · '))+'</h3>'+q.refs.map(reference).join('')).join('')}</details></article>`
}
