// Controlled simulation. Every learner starts with a new model.
// The ground truth below is synthetic, not an estimate of real student ability.
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')
const context = vm.createContext({})
for (const file of ['course','model']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,file+'.js'),'utf8'),context)
}
let seed = 735
function random(){
  seed = (Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
}
for (const varied of [false,true]){
  let loss=0, baseline=0, wins=0
  for (let learner=0; learner<100; learner++){
    const ability = Array.from({length:6},()=>random()*3-1)
    const events = Array.from({length:150},()=>{
      const t = Math.floor(random()*6)
      const d = Math.floor(random()*3)
      const chance = varied ? 1/(1+Math.exp(-(ability[t]-(d-1)*1.4))) : .65
      return {t,d,ok:Number(random()<chance)}
    })
    const result=context.train(events)
    loss+=result.loss
    baseline+=result.baseline
    if(result.loss<result.baseline)wins++
  }
  console.log(varied?'Topic and difficulty effects':'Constant probability',
    'mean Brier:',(loss/100).toFixed(4),'baseline:',(baseline/100).toFixed(4),
    'learners with lower model error:',wins)
}
