// Artificial input policies, no direct changes to damage, timings or state during play.
import {createSave,floors,foes} from './data.js'
import {Fight,RANKS} from './fight.js'
// Read the opening, duck a high punch or slip a low one. Counter in a
// four-button cycle (I, J, K, U) to change hands without looping two moves.
function vary(b){
 if(b.freeze||b.stagger||b.lock)return
 if(b.aperture&&b.time<.32)b.act(b.aim?'i':'k')
 else if(b.canRise)b.act('k')
 else if(b.state==='wind'&&b.time<(b.aim?.22:.06)&&!b.duck&&!b.dodging)b.act(b.aim?'s':b.side===-1?'d':'a')
 else if(b.state==='open'&&b.slip<=.12&&b.time>.14){
  if(b.power===100&&b.time>.24)b.act('l')
  else if(b.last===1)b.act(b.high?'u':'j')
  else b.act(b.high?'k':'i')
 }
}
export function simulate(id,policy){
 const p=createSave()
 p.floor=floors.findIndex(f=>f.map.some(row=>row.includes(String(id))))
 const b=new Fight(p,id,'trial',()=>{})
 for(let frame=0;!b.over&&frame<60*120;frame++){
  if(policy==='mash'&&frame%21===0)b.act(frame%42?'j':'k')
  if(policy==='target'&&frame%24===0)b.act(b.guard?b.last===1?'u':'i':b.last===1?'j':'k')
  if(policy==='block'){
   b.hold=b.state==='wind'||b.state==='strike'
   if(b.state==='open'&&b.stagger<=0&&!b.lock)b.act(b.power===100?'l':'k')
  }
  if(policy==='slip'){
   if(b.state==='wind'&&!b.fake&&b.time<.06)b.act(b.side===-1?'d':'a')
   if(b.state==='open'&&b.stagger<=0&&!b.lock&&b.slip<=.12)b.act(b.power>=100?'l':b.last===1?'j':'k')
  }
  if(policy==='rank')vary(b)
  b.step(1/60)
 }
 return {result:b.over||'timeout',hp:p.hp,t:+b.timer.toFixed(1),damage:b.received,avoids:b.avoids,perfect:b.perfect,combo:b.longest,peak:RANKS[b.bestRank].name}
}
const strategies=['mash','target','block','slip']
if(process.argv.includes('--rank'))strategies.push('rank')
for(const [id,f] of foes.entries()){
 console.log(f.name[0])
 for(const strat of strategies)console.log(strat,JSON.stringify(simulate(id,strat)))
}
