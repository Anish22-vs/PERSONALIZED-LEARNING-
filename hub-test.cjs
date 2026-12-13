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
googleUser='one';enter(fresh('Student'))
for(const i of [0,13,14,15,16,17,18,19,20,21,22]) go(i)
assert(!visibleMenu().some(x=>x[0]===22))
assert.equal(recordsHub().teams.length,0)
assert.deepEqual(gradeStats({grades:[{point:8,credit:4},{point:6,credit:1}]}).avg,'7.60')
assert.equal(gradeStats({}).avg,'—')
assert.throws(()=>schoolRows([{subject_code:'ECE',present:9,classes_conducted:8}]))
user.terms=[{goal:75,rows:[{attended:18,held:22}]}]
$('simId').selectedIndex=0
$('simP').value=1;$('simA').value=5
$('simP').checkValidity=$('simA').checkValidity=()=>true
forecastHub();assert.match($('simResult').textContent,/67.86%.*8 more/)
assert.equal(term().rows[0].held,22)
const bank=unitBank([{id:'unit',name:'unit',facts:Array.from({length:25},(_,i)=>({text:'Topic'+i+' is used to prepare an example.',term:'Topic'+i,page:i+1}))}])
for(const total of [10,25,50,100])assert.equal(paperFrom(bank,total).reduce((n,x)=>n+x.marks,0),total)
assert.throws(()=>paperFrom(bank.slice(0,4),10))
recordsHub().teams.push({title:'Private'})
googleUser='two';enter(fresh('Other'));assert.equal(recordsHub().teams.length,0)
console.log('Passed empty pages, private group separation, grade weighting, attendance simulator and four paper sizes.')
`,ctx)
