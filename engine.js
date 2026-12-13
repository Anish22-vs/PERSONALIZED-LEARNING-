// Retain source locations so a learner can check every generated question.
const stopWords=new Set(('about above after along also always among an and another any are around assume based because been before below between both but by called can chapter class common concept consider contains could course defined demonstrate describe different discuss does each either example explain following for from fundamental general given has have hence here how important into its lecture many may more most must name notes often only other our output page part possible problem provided question same section should show shown since some such than that the their them then there these they this those through thus two unit under used uses using very what when where which while why will with would write your').split(' '))
function normalise(text){
 return text.normalize('NFKC').replace(/\s+/g,' ').trim()
}
function useful(word){
 return (word.length>=4||/^[A-Z]{2,}$/.test(word))&&!stopWords.has(word.toLowerCase())
}
function terms(text){
 return (text.match(/[A-Za-z][A-Za-z0-9-]*/g)||[]).filter(useful)
}
function extractFacts(pages){
 const seen=new Set(),facts=[],frequency=new Map()
 for(const page of pages){
   const lines=page.text.replace(/-\n(?=[a-z])/g,'').split(/(?<=[.!?])\s+|\n{2,}|\n(?=[•▪])/)
   for(const raw of lines){
     const text=normalise(raw).replace(/^(?:[•▪*-]|\d+[.)])\s*/,'')
     if(text.length<35||text.length>420||seen.has(text)||/https?:|www\.|\?$/i.test(text))continue
     const words=terms(text)
     if(words.length<3||text.split(' ').length<6)continue
     seen.add(text)
     for(const w of new Set(words.map(w=>w.toLowerCase())))frequency.set(w,(frequency.get(w)||0)+1)
     facts.push({text,page:page.number})
   }
 }
 const ranked=facts.map(f=>{
   const words=terms(f.text)
   const definition=f.text.match(/^((?:[A-Za-z][A-Za-z0-9-]*\s+){1,5})(?:is|are|refers to|means|describes|defines|stores|converts|measures|determines|represents|provides|allows|uses)\b/i)
   const score=w=>Math.log(1+frequency.get(w.toLowerCase()))+(/^[A-Z]{2,}$/.test(w)?1:0)+Math.min(1,w.length/12)
   const best=words.sort((a,b)=>score(b)-score(a))[0]
   const subject=definition?.[1].trim().replace(/^(The|A|An) /i,'')
   const term=subject&&terms(subject).length?subject:best
   return {...f,term,weight:score(best)+(subject?3:0)}
 }).sort((a,b)=>b.weight-a.weight)
 // Keep several different themes even in a document with repeated definitions.
 const byTopic=new Map()
 for(const item of ranked){
   const key=item.term.toLowerCase()
   if(!byTopic.has(key))byTopic.set(key,[])
   byTopic.get(key).push(item)
 }
 return interleave([...byTopic.values()]).slice(0,120).map(({term,text,page})=>({term,text,page}))
}
function interleave(groups){
 const result=[]
 for(let i=0;groups.some(g=>i<g.length);i++){
  for(const group of groups)if(group[i])result.push(group[i])
 }
 return result
}
function shuffle(values){
 const items=values.slice()
 for(let i=items.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[items[i],items[j]]=[items[j],items[i]]
 }
 return items
}
function unitBank(units){
 const all=units.map(u=>u.facts.map(f=>({...f,unit:u.name,uid:u.id})))
 const pool=[...new Set(all.flat().map(f=>f.term))]
 const seen=new Set()
 return interleave(all).filter(f=>{
   if(seen.has(f.text.toLowerCase()))return false
   seen.add(f.text.toLowerCase())
   return true
 }).map(f=>{
   const pattern=new RegExp('\\b'+f.term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','gi')
   const prompt=f.text.replace(pattern,'________')
   const candidates=shuffle(pool).filter(t=>!f.text.toLowerCase().includes(t.toLowerCase()))
   const unique=[...new Map(candidates.map(t=>[t.toLowerCase(),t])).values()]
   return {...f,prompt,choices:shuffle([f.term,...unique.slice(0,3)])}
 }).filter(f=>f.prompt!==f.text)
}
function paperFrom(bank,total=50){
 const [short,medium,count]=total===10?[5,5,5]:total===25?[0,5,5]:total===100?[10,16,21]:[5,9,11]
 const groups=new Map()
 const seen=new Set()
 for(const fact of bank){
   if(!groups.has(fact.uid))groups.set(fact.uid,[])
   groups.get(fact.uid).push(fact)
 }
 const ordered=interleave([...groups.values()].map(group=>{
   const entries=shuffle(group)
   // Promote distinct concepts before repeats.
   return entries.sort((a,b)=>Number(b.term.includes(' '))-Number(a.term.includes(' ')))
 }))
 const unique=[],extra=[]
 for(const f of ordered){
   const key=f.term.toLowerCase()
   if(seen.has(key))extra.push(f)
   else unique.push(f)
   seen.add(key)
 }
 if(ordered.length<count||unique.length<4)throw Error('Add more unit notes. A paper needs at least '+count+' distinct passages covering four or more concepts.')
 const items=unique.concat(extra)
 const questions=[]
 for(const [i,f] of items.slice(0,count).entries()){
   const marks=i<short?2:i<medium?5:10
   const other=items.find((x,j)=>j>=count&&x.uid===f.uid&&x.term.toLowerCase()!==f.term.toLowerCase())||
     items.find(x=>x.uid===f.uid&&x.term.toLowerCase()!==f.term.toLowerCase())
   const key=f.term
   let prompt
   if(marks===2){
     prompt='Fill the gap and explain the missing term in one sentence. “'+f.prompt+'”'
   }else if(marks===5){
     prompt='Complete the statement (1 mark). “'+f.prompt+'” Explain the concept in your own words (2 marks) and give a worked or practical example (2 marks).'
   }else if(other){
     prompt='Explain “'+key+'” and “'+other.term+'” in the context of this unit (3 marks each). Discuss how their roles differ or relate (2 marks). Illustrate your answer with an example or diagram (2 marks).'
   }else{
     prompt='Explain “'+key+'” in the context of this unit (3 marks). Develop the statement “'+f.prompt+'” with a labelled diagram or step-by-step example (4 marks). Justify your reasoning and discuss one limitation (3 marks).'
   }
   questions.push({marks,prompt,refs:marks===10&&other?[f,other]:[f]})
 }
 return questions
}
