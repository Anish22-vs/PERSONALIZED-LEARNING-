const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const nodes={},stored=new Map()
const blank=()=>({classList:{remove(){},toggle(){}},close(){},showModal(){}})
const ctx=vm.createContext({stored,assert,console,URL,crypto,URLSearchParams,window:{addEventListener(){},scrollTo(){}},
 document:{getElementById:id=>nodes[id]||=blank(),addEventListener(){},body:blank(),querySelectorAll:()=>[{value:1}]},
 localStorage:{setItem:(k,v)=>stored.set(k,v),getItem:k=>stored.get(k)}})
for(const [,script] of fs.readFileSync('index.html','utf8').matchAll(/src="\/([a-z]+)\.js"/g)){
 const code=fs.readFileSync(script+'.js','utf8').replace(/^welcome\(\)$/m,'')
 vm.runInContext(code,ctx,{filename:script})
}
vm.runInContext(`(async()=>{
const requests=[]
const original={...fresh('Private'),notes:[{body:'Only A can see this',subjectId:'a'}]}
let fail=false
globalThis.fetch=async(url,opts)=>{
 const who=opts.headers.Authorization.slice(7)
 requests.push({url,who})
 const json=async()=>{
  if(url.includes('userinfo'))return {sub:who,given_name:who}
  if(url.includes('classroom'))return {courses:[]}
  if(url.includes('?alt=media')){if(fail)throw Error('failed');return original}
  if(url.includes('appDataFolder'))return {files:who==='A'?[{id:'file-a',version:'3'}]:[]}
  throw Error('Unexpected request')
 }
 return {ok:true,status:200,json}
}
fail=true
await authorised({access_token:'A'})
assert.equal(user,null);assert.equal(token,'');assert.equal(driveId,'')
fail=false
await authorised({access_token:'B'})
assert.equal(user.name,'B');assert.equal(user.notes.length,0);assert.equal(driveId,'')
await authorised({access_token:'A'})
assert.equal(googleUser,'B');assert.equal(token,'B')
assert.equal(user.name,'B')
googleUser='';token='';user=null;syncAllowed=false
await authorised({access_token:'A'})
assert.equal(user.notes.length,1)
await authorised({access_token:'B'})
assert.equal(googleUser,'A');assert.equal(token,'A')
assert.equal(requests.filter(x=>x.who==='B'&&x.url.includes('file-a')).length,0)
googleUser='';token='';user=null;syncAllowed=false
requests.length=0
await authorised({access_token:'C'})
assert.equal(googleUser,'C');assert.equal(user.notes.length,0);assert.equal(user.plan.slots.length,0)
assert.equal(syncAllowed,true)
assert(requests.some(r=>r.url.includes('appDataFolder')))
assert(requests.some(r=>r.url.includes('classroom')))
assert(!welcome.toString().includes('sessionLogin'))
assert(welcome.toString().includes('Continue with Google'))
assert(!loadGoogle.toString().includes('limitedClient'))
assert.equal(localStorage.getItem('learnwise.student.local'),undefined)
assert(schoolAccount({email_verified:true,hd:"srmap.edu.in",email:"student@srmap.edu.in"}))
assert(!schoolAccount({email_verified:true,email:"student@srmap.edu.in"}))
assert(!schoolAccount({email_verified:false,hd:"srmap.edu.in",email:"student@srmap.edu.in"}))
googleUser="";user=null;syncAllowed=false;token=""
const previousFetch=fetch;let missing=0
globalThis.fetch=async(url,opts)=>{if(url.includes("?alt=media")&&++missing===1)return {ok:false,status:404};return previousFetch(url,opts)}
await authorised({access_token:"A"})
assert.equal(missing,2);assert.equal(user.notes.length,1)
googleUser='';token='';syncAllowed=false;user=null
globalThis.fetch=async(url,opts)=>url.includes('userinfo')?{ok:true,json:async()=>({sub:'B',email_verified:true,email:'demo@srmap.edu.in',hd:'srmap.edu.in'})}:url.includes('classroom')?{ok:true,json:async()=>({courses:[{id:4,name:'Lab'}]})}:previousFetch(url,opts)
await authorised({access_token:'B'})
assert(srmEligible);assert.equal(page,0);assert.equal(available.length,1)
assert.throws(()=>campusRecords({grades:[{title:'test',credit:2,point:11}]}))
assert.throws(()=>campusRecords({attendance:[{subject_code:'test',present:5,classes_conducted:3}]}))
console.log('Passed school checks and direct dashboard')
console.log('Passed simulated isolated Drive profiles, failed reads, wrong-account reconnect and synced sign-in only.')
})()`,ctx).catch(e=>{console.error(e);process.exitCode=1})
