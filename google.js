// Google Identity Services grants an in-memory access token. All Google requests
// go directly from this browser to Google, including the private planner file.
const scopes=['openid','email','profile',...['classroom.courses.readonly','classroom.coursework.me.readonly',
 'classroom.courseworkmaterials.readonly','classroom.announcements.readonly','drive.appdata'].map(v=>'https://www.googleapis.com/auth/'+v)]
let limitedClient,authorising=false,sessionChanged=false
let authClient,token='',driveId='',fileVersion='',googleUser='',available=[],dirty=false,writing=false,saveIssue='',syncAllowed=false
function loadGoogle(){
 if(!googleClientId)return
 const script=document.createElement('script')
 script.src='https://accounts.google.com/gsi/client'
 script.onload=()=>{
  authClient=google.accounts.oauth2.initTokenClient({
   client_id:googleClientId,scope:scopes.join(' '),include_granted_scopes:false,callback:r=>authorised(r,false),
   error_callback:()=>message('Google sign-in closed. You can try again.')
  })
  limitedClient=google.accounts.oauth2.initTokenClient({
   client_id:googleClientId,scope:'openid email profile',include_granted_scopes:false,
   callback:r=>authorised(r,true),error_callback:()=>message('Google sign-in closed. Try again.')
  })
  if($('sessionLogin'))$('sessionLogin').disabled=false
  const b=$('googleLogin')
  if(b)b.disabled=false
 }
 script.onerror=()=>message('Google sign-in could not load. Reload when connected.')
 document.head.appendChild(script)
}
async function googleRequest(url,opts={}){
 const response=await fetch(url,{...opts,headers:{Authorization:'Bearer '+token,...opts.headers}})
 if(response.status===401)throw Error('Google session expired. Reconnect with the same Google account.')
 if(!response.ok)throw Error('Google returned '+response.status+'. Check the selected school account and granted permissions.')
 return response.json()
}
async function authorised(response,limited=false){
 if(authorising)return
 if(response.error||!response.access_token){message('Google access was not granted. Try Google session access without Classroom.');return}
 authorising=true
 try{
  const candidate=response.access_token
  const res=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{cache:'no-store',headers:{Authorization:'Bearer '+candidate}})
  if(!res.ok)throw Error('Could not verify your Google account. Sign in again.')
  const identity=await res.json()
  if(!identity.sub||typeof identity.sub!=='string')throw Error('Google could not confirm your account.')
  if(googleUser){
    if(identity.sub!==googleUser||!syncAllowed||limited)throw Error('Reconnect with the original account. To change accounts, exit first.')
    token=candidate
    if(dirty)await flush()
    await fetchCourses()
    return
  }
  message('Opening your semester…')
  driveId='';fileVersion='';lastSnapshot='';available=[];pdfAccess=null
  token=limited?'':candidate
  const profile=limited?fresh(identity.given_name||identity.name||'Student'):await readDrive(identity)
  if(!profile||!profile.plan||!Array.isArray(profile.plan.slots))throw Error('Unable to open planner. Your saved data was left unchanged.')
  googleUser=identity.sub
  syncAllowed=!limited
  enter(profile)
  if(syncAllowed)await fetchCourses()
 }catch(e){
  if(!googleUser){token='';driveId='';fileVersion='';lastSnapshot=''}
  message(e.message)
 }finally{authorising=false}
}
const drive='https://www.googleapis.com/drive/v3/files'
let lastSnapshot=''
async function readDrive(identity){
 const params=new URLSearchParams({spaces:'appDataFolder',q:"name='learnwise.json' and trashed=false",fields:'files(id,version)',orderBy:'modifiedTime desc'})
 const list=await googleRequest(drive+'?'+params)
 const file=list.files[0]
 if(file){
   driveId=file.id
   fileVersion=file.version
   const profile=await googleRequest(drive+'/'+driveId+'?alt=media',{cache:'no-store'})
   lastSnapshot=JSON.stringify(profile)
   return profile
 }
 return fresh(identity.given_name||identity.name||'Student')
}
async function writeDrive(snapshot){
 const upload='https://www.googleapis.com/upload/drive/v3/files'
 if(!driveId){
   const boundary=crypto.randomUUID()
   const metadata={name:'learnwise.json',parents:['appDataFolder']}
   const part=data=>'--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+data+'\r\n'
   const created=await googleRequest(upload+'?uploadType=multipart&fields=id,version',{
     method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},
     body:part(JSON.stringify(metadata))+part(snapshot)+'--'+boundary+'--'
   })
   driveId=created.id
   fileVersion=created.version
 }else{
   const latest=await googleRequest(drive+'/'+driveId+'?fields=version',{cache:'no-store'})
   if(latest.version!==fileVersion){
    const remote=JSON.stringify(await googleRequest(drive+'/'+driveId+'?alt=media',{cache:'no-store'}))
    if(remote===snapshot){fileVersion=latest.version;lastSnapshot=remote;return}
    if(remote!==lastSnapshot)throw Error('Drive has different data. Export my data in Preferences before refreshing, then use Recover missing sessions to restore unsynced plans.')
   }
   const result=await googleRequest(upload+'/'+driveId+'?uploadType=media&fields=version',{
    method:'PATCH',headers:{'Content-Type':'application/json'},body:snapshot
   })
   fileVersion=result.version
 }
 lastSnapshot=snapshot
}
async function flush(){
 if(writing||!syncAllowed)return
 writing=true
 saveIssue=''
 try{
   while(dirty){
    dirty=false
    await writeDrive(JSON.stringify(user))
   }
 }catch(e){dirty=true;saveIssue=e.message}
 finally{writing=false;syncStatus()}
}
function save(){
 if(syncAllowed){dirty=true;flush()}
 else{sessionChanged=true}
 syncStatus()
}
function syncStatus(){
 if($('status'))$('status').textContent=saveIssue?'Save paused':!syncAllowed?'Session only · Export before leaving':writing||dirty?'Saving…':'Google Drive'
 if(saveIssue)message(saveIssue)
}
window.addEventListener('beforeunload',e=>{if(writing||dirty||sessionChanged){e.preventDefault();e.returnValue=''}})
async function pages(path,field,params={}){
 const records=[]
 const query=new URLSearchParams(params)
 let tokenNext
 do{
  if(tokenNext)query.set('pageToken',tokenNext)
  const page=await googleRequest('https://classroom.googleapis.com/v1/courses'+path+'?'+query)
  records.push(...page[field]||[])
  tokenNext=page.nextPageToken
 }while(tokenNext)
 return records
}
async function fetchCourses(){
 if(!googleUser||!syncAllowed)return
 try{
  const classes=await pages('','courses',{studentId:'me',courseStates:'ACTIVE'})
  available=classes.map(c=>({id:String(c.id),name:c.name,section:c.section||'',link:c.alternateLink||''}))
  if(!user.plan.courses.length){go(9);return}
  await refreshMaterials()
 }catch(e){message('Classroom: '+e.message)}
}
function extractResources(work,materials,posts,submissions){
 const files=new Map()
 for(const item of [...work,...materials,...posts]){
  for(const resource of item.materials||[]){
    const f=resource.driveFile?.driveFile
    const url=f?.alternateLink||(f?.id?'https://drive.google.com/open?id='+encodeURIComponent(f.id):resource.link?.url)
    if(safeLink(url))files.set(url,{link:url,fileId:f?.id||"",name:f?.title||resource.link?.title||item.title||'Class resource'})
  }
 }
 const done=new Set(submissions.filter(s=>['TURNED_IN','RETURNED'].includes(s.state)).map(s=>s.courseWorkId))
 const tasks=work.filter(w=>!done.has(w.id)).map(w=>{
   const d=w.dueDate,t=w.dueTime||{}
   return {name:w.title,link:w.alternateLink||'',due:d?localDate(new Date(Date.UTC(d.year,d.month-1,d.day,t.hours||0,t.minutes||0))):''}
 })
 return {files:[...files.values()],work:tasks}
}
async function refreshMaterials(){
 const failed=[]
 const before=JSON.stringify(user.plan.courses)
 for(const c of user.plan.courses){
   try{
     const root='/'+encodeURIComponent(c.id)
     const results=await Promise.allSettled([pages(root+'/courseWork','courseWork'),pages(root+'/courseWorkMaterials','courseWorkMaterial'),
        pages(root+'/announcements','announcements'),pages(root+'/courseWork/-/studentSubmissions','studentSubmissions',{userId:'me'})])
     if(results.some(r=>r.status==='rejected'))failed.push(c.name)
     const data=extractResources(...results.map(r=>r.value||[]))
     if(results.every(r=>r.status==='fulfilled')||!c.synced){
       Object.assign(c,data)
       c.synced=results.every(r=>r.status==='fulfilled')
     }
   }catch{failed.push(c.name)}
 }
 if(before!==JSON.stringify(user.plan.courses))save()
 if([0,9,10].includes(page)&&!$('modal').open)render()
 if(failed.length)message('Some Classroom materials could not refresh for '+failed.join(', ')+'. Check access and reconnect.')
}

function exitAccount(){
 if(writing||dirty){message('Wait for Drive to finish saving or export a backup in Preferences before leaving.');$('modal').close();return}
 if(sessionChanged&&!confirm('End this session and clear unsaved work? Cancel to export a copy from Preferences first.'))return
 sessionChanged=false
 token='';pdfAccess=null;googleUser='';user=null;syncAllowed=false
 document.body.replaceChildren()
 location.reload()
}
window.addEventListener('pageshow',e=>{if(e.persisted&&googleUser)location.reload()})
function privacyInfo(){
 dialogBox('Privacy and access',`<div class="stack">
 <p>Sign in with your own Google account. Learnwise uses your Google identifier and display name to open your workspace.</p>
 <p>With sync, Learnwise reads your Classroom courses and fetches work and materials for selected subjects. Your plans, practice passages, quiz history, notes and Notebook files are saved in Learnwise’s private app folder in your Google Drive. They are not included in the public website.</p>
 <p>Session access uses basic profile permissions only. Changes disappear on reload. Export a copy from More → Preferences if you wish to keep your plan.</p>
 <p>Optional Drive PDF import requests broader read access. Only selected files are fetched. You can upload a PDF instead. Timetable and PDF processing runs in your browser. Text recognition downloads software from a third-party CDN.</p>
 <p>Vercel hosts the site and may process connection logs. This app has no shared student database. Files you download or export remain on your device.</p>
 <p>Use More → Exit account on shared devices. Sign out of Google separately. Manage permissions in <a href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer">Google connections</a>. Manage stored app data in Google Drive settings under Manage apps.</p></div>`)
}
