// Artificial input policies, no direct changes to damage, timings or state during play.
import {createSave,floors,foes} from './data.js'
import {Fight} from './fight.js'
export function simulate(id,policy){
 const p=createSave()
 p.floor=floors.findIndex(f=>f.map.some(row=>row.includes(String(id))))
 const b=new Fight(p,id,'trial',()=>{})
 for(let frame=0;!b.over&&frame<60*120;frame++){
  if(policy==='mash'&&frame%21===0)b.act(frame%42?'j':'k')
  if(policy==='target'&&frame%24===0)b.act(b.guard?b.last===1?'u':'i':b.last===1?'j':'k')
  if(policy==='block'){
   b.hold=b.state==='wind'||b.state==='strike'
   if(b.state==='open'&&b.stagger<=0&&!b.lock&&b.sp>=19)b.act(b.power===100?'l':'k')
  }
  if(policy==='slip'){
   if(b.state==='wind'&&!b.fake&&b.time<.06)b.act(b.side===-1?'d':'a')
   if(b.state==='open'&&b.stagger<=0&&!b.lock&&b.sp>=19&&b.slip<=.12)b.act(b.power>=100?'l':b.last===1?'j':'k')
  }
  b.step(1/60)
 }
 return {result:b.over||'timeout',hp:p.hp,t:+b.timer.toFixed(1),damage:b.received,avoids:b.avoids,perfect:b.perfect,combo:b.longest}
}
for(const [id,f] of foes.entries()){
 console.log(f.name[0])
 for(const strat of ['mash','target','block','slip'])console.log(strat,JSON.stringify(simulate(id,strat)))
}
