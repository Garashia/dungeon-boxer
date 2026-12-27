import {cells,createSave,dirs,floors,maxhp,posKey,remaining} from './data.js'

export const PATROL_RATE=.6
const patrols=[0,1,2,3,4,6]
const fixed=/[0-9C+]/
export const tile=(p,x=p.x,y=p.y)=>floors[p.floor].map[y]?.[x]||'#'
export function aheadOf(p){
 const [dx,dy]=dirs[p.d],x=p.x+dx,y=p.y+dy
 return {x,y,key:posKey(p,x,y),v:tile(p,x,y)}
}
export function reachableTarget(p){
 const front=aheadOf(p)
 return fixed.test(front.v)&&!p.done[front.key]?front:null
}
export function stairs(p,v=tile(p)){
 if(v==='@'&&p.floor>0)return 'up'
 if(v==='>')return p.floor===floors.length-1?'exit':'down'
 return ''
}
export function chips(p,index){
 const all=cells(floors[index],/C/)
 return {got:all.filter(c=>p.done[index+'/'+c.x+'/'+c.y]).length,total:all.length}
}
// Walking is separate from using stairs. Only entering a fresh patrol tile
// rolls for an encounter, so looking around or reloading cannot trigger one.
export function advance(p,rng=Math.random){
 const next=aheadOf(p)
 if(next.v==='#')return {kind:'wall'}
 if(fixed.test(next.v)&&!p.done[next.key])return {kind:'target',next}
 p.x=next.x;p.y=next.y
 if(next.v==='?'&&!p.done[next.key]&&rng()<PATROL_RATE)
  return {kind:'patrol',id:patrols[Math.floor(rng()*patrols.length)],key:next.key}
 return {kind:'walk'}
}
export function travel(p){
 const action=stairs(p)
 if(!action)return ''
 if(action!=='up'&&remaining(p))return 'locked'
 if(action==='exit')return action
 const back=action==='up'
 p.floor+=back?-1:1
 const dest=cells(floors[p.floor],back?/>/:/@/)[0]
 p.x=dest.x;p.y=dest.y
 // Face a free passage, including the east-facing arrival on B2.
 p.d=back?(p.floor===0?3:1):(p.floor===1?1:0)
 if(p.floor>p.deepest){p.deepest=p.floor;p.hp=maxhp(p)}
 return action
}
export function nextCycle(p){
 p.cycle++;p.visited={};p.done={};p.deepest=p.floor=0
 const origin=cells(floors[0],/@/)[0]
 p.x=origin.x;p.y=origin.y;p.d=0;p.hp=maxhp(p)
}
export function rewards(id,perfect,received,patrol){
 return patrol?{xp:40,lp:1}:{xp:70+id*10,lp:2+ +(perfect>0||received===0)}
}
// The original B3 was 11 by 11. Preserve loot and kills by identity rather
// than reusing the same coordinate for an unrelated item on the new floor.
export function restoreSave(saved){
 const p={...createSave(),...saved}
 if(saved?.layout===2||!saved)return p
 p.deepest=p.floor
 if(p.floor!==2)return p
 const old=p.done,keep=o=>Object.fromEntries(Object.entries(o).filter(([k])=>!k.startsWith('2/')))
 p.done=keep(old);p.visited=keep(p.visited)
 const points={'2/2/7':'2','2/5/7':'4','2/8/7':'1','2/5/2':'5','2/1/3':'C','2/9/3':'C','2/3/9':'+'}
 const dest={'2/1/3':[1,1],'2/9/3':[19,1],'2/3/9':[1,9]}
 for(const [key,v] of Object.entries(points)){
  if(!old[key])continue
  const {x,y}=cells(floors[2],new RegExp('['+v+']'))[0]
  p.done[posKey(p,...(dest[key]||[x,y]))]=true
 }
 const entry=cells(floors[2],/@/)[0]
 p.x=entry.x;p.y=entry.y;p.d=0
 return p
}
