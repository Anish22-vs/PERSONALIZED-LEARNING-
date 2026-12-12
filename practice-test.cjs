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
assert(!lab().includes('Digital Logic'))
user.plan.courses.push({id:'abc',kind:'Subject',name:'My circuits',files:[{link:'https://drive.google.com/file/d/abc/view',name:'Unit.pdf'}]})
user.plan.goals.push({id:'def',kind:'Skill',name:'Skill 1'})
go(11)
assert(library().includes('My circuits')&&lab().includes('Skill 1'))
assert.equal(driveFiles(targets()[0])[0].id,'abc')
const words='Registers Counters Multiplexers Latches Encoders Decoders Adders Transistors Memories Capacitors Diodes Sensors'.split(' ')
for(const n of [1,2]){
storeUnit(targets()[0],'Unit '+n,[{number:n,text:words.slice(6*n-6,6*n).map(w=>w+' are important electronic components in circuits.').join(' ')}])
}
document.querySelectorAll=()=>[{value:0},{value:1}]
$('mode').value='-1';$('length').value='5'
openLesson(0,true)
assert.equal(exam.length,11)
assert.equal(exam.reduce((sum,q)=>sum+q.marks,0),50)
assert.equal(new Set(exam.map(q=>q.refs[0].unit)).size,2)
openLesson(0)
buildSession('quiz')
assert.equal(session.questions.length,5)
for(let i=0;i<5;i++){
 const f=session.questions[i]
 $('recall').value=f.term
 gradeQuiz(session.level?-1:f.choices.findIndex(c=>i?c===f.term:c!==f.term))
 assert(quiz().includes('p. '))
 nextQuiz()
}
assert.equal(session.hits,4)
openLesson(0)
buildSession('retry')
assert.equal(session.questions.length,1)
user.plan.courses.unshift({id:'ghi',name:'New',kind:'Subject'})
go(5)
assert.equal(model.stats[1].count,5)
user.plan.courses.pop()
go(11)
assert(!library().includes('My circuits')&&!lab().includes('My circuits'))
assert.equal(activeEvents.length,0)
console.log('Passed personal library, unit sources, marks, scoring, retry, reordering and removal.')
`,ctx)
Object.assign(ctx,{confirm:()=>true})
vm.runInContext(`
const bank100=Array.from({length:24},(_,i)=>({term:'Concept '+i,prompt:'Passage '+i,unit:'Lesson',uid:'u',text:'Source '+i,page:i+1}))
exam=paperFrom(bank100,100)
assert.equal(exam.length,21)
assert.equal(exam.reduce((n,q)=>n+q.marks,0),100)
assert(paperView({name:'Test'}).includes('100 marks'))
assert.throws(()=>paperFrom(bank100.slice(0,20),100),/21 distinct/)
user=fresh('Demo')
const dateNow=todayKey()
const sample={id:'a',date:dateNow,start:'09:00',end:'09:50',note:'Lab write-up',target:personal.id,name:personal.name}
user.plan.slots=[sample,{...sample,id:'b',date:addDays(dateNow,7),note:'Second week'}]
weekStart=monday(dateNow)
go(0)
assert(dashboard().includes('Lab write-up')&&!dashboard().includes('Second week'))
completeSlot(0)
assert(!sample.done)
checkIn(0)
assert(sample.checkedIn&&dashboard().includes('Mark complete'))
completeSlot(0)
assert(sample.done)
shiftWeek(1)
assert(!dashboard().includes('Lab write-up')&&dashboard().includes('Second week'))
lastDay=addDays(dateNow,-7)
refreshCalendar()
assert(dashboard().includes('Lab write-up')&&user.plan.slots.length===2)
removeTask(0)
assert.equal(user.plan.slots.length,1)
assert(sessionFits(user.plan,sample))
console.log('Passed 100 marks, minimum source count, check-in, completion, weekly rollover and removal.')
`,ctx)
