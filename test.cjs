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
vm.runInContext(`
assert.equal(typeof localStart,'undefined')
enter(fresh('Guest'))
assert.equal(user,null)
googleUser='test';syncAllowed=true
flush=()=>{stored.set('mock-drive',JSON.stringify(user));dirty=false}
enter(fresh('Student'))
assert.equal(targets().length,0)
assert(!dashboard().includes('Digital Logic'))
for(const i of [0,1,2,3,4,5,6,9,10,11,12])go(i)
const p=planData()
p.classes=blocksFromText('Monday 10:00-15:00 Signals\\nMonday 17:00-18:00 Lab')
const date='2026-12-14'
const gaps=freePeriods(p,date)
assert.equal(gaps[1].start,'15:00')
assert.equal(gaps[1].end,'17:00')
p.goals.push({id:'v',name:'Verilog',kind:'Skill',quota:4})
slotForm('15:00','17:00')
const slot={id:'a',date,start:'15:00',end:'16:00',target:'v',done:true}
assert(sessionFits(p,slot))
p.slots.push(slot)
assert(!sessionFits(p,{...slot,id:'b',start:'15:30'}))
assert.equal(freePeriods(p,date)[1].start,'16:00')
assert.equal(weeklyMinutes(p,'v',date,true),60)
assert(!sessionFits(p,{...slot,id:'c',start:'14:45'}))
save()
enter(JSON.parse(stored.get('mock-drive')))
assert.equal(planData().slots.length,1)
available=[{name:'One',id:'1'},{name:'Two',id:'2'}]
refreshMaterials=async()=>{}
selectClasses()
assert.equal(planData().courses.length,1)
assert.equal(planData().courses[0].name,'Two')
const data=extractResources([{id:'1',title:'Task'}],[{materials:[{driveFile:{driveFile:{id:'abc',title:'Notes.pdf'}}}]}],[],[])
assert.equal(data.files[0].name,'Notes.pdf')
assert.equal(data.work[0].name,'Task')
console.log('Passed empty dashboard, course picker, mocked Classroom, Monday free periods, conflict checks, progress and persistence.')
`,ctx)
Object.assign(ctx,{Blob,confirm:()=>true})
vm.runInContext(`(async()=>{
user=fresh('Test')
user.plan.courses=[{name:'MPMC',id:'mp',kind:'Subject',quota:1,files:[{name:'Unit PDF',link:'https://example.com'}],work:[{name:'Lab report'}]}]
go(10)
assert(listTargets(true).includes('Lab report'))
scheduleFor(0)
assert.equal(page,10)
assert($('modal').innerHTML.includes('Back'))
$('studyDate').value=addDays(todayKey(),1)
$('slotStart').value='11:00';$('slotEnd').value='13:00';$('note').value='Unit 5'
$('pick').value='0';$('repeat').value='2'
book({preventDefault(){}},-1)
assert.equal(page,0)
assert.equal(dashboard().split('Unit 5').length,3)
const backup=JSON.stringify({profile:'personal',...user})
user.plan.slots.pop()
await recoverSlots({files:[{text:async()=>backup}]})
assert.equal(user.plan.slots.length,2)
backPage()
assert.equal(page,10)
go(4)
assert(notebook().includes('Upload notes or assignments'))
let sent=false
googleRequest=async (url,opts)=>{
 if(opts.method==='POST'){
 const raw=await opts.body.text()
 assert(raw.includes('appDataFolder')&&raw.includes('Assignment')&&raw.includes('hello'))
 sent=true;return {id:'test'}
 }
 return {files:[]}
}
$('fileTarget').value=0;$('fileCategory').value='Assignment'
const file=new Blob(['hello']);file.name='my.txt'
await uploadNotes({files:[file]})
assert(sent)
driveId='test';fileVersion='1';lastSnapshot='{}'
googleRequest=async url=>url.includes('alt=media')?{different:true}:{version:'2'}
let blocked=false
try{await writeDrive('{"local":true}')}catch(e){blocked=e.message.includes('different data')}
assert(blocked)
console.log('Passed MPMC repeat, dashboard, recovery, back navigation, mocked upload and Drive conflict guard.')
})()`,ctx).catch(e=>{console.error(e);process.exitCode=1})
