import * as T from 'three'
import {createBoxer} from './boxer.js'
import {createArena} from './arena.js'

const {min,max,PI,sin}=Math
const clip=t=>max(0,min(1,t))
const smooth=x=>x*x*(3-2*x)
const V=()=>new T.Vector3()

// A second camera and an articulated player rig show the payoff of the same
// punch. There is one damage check and one combat clock shared by both shots.
export function createRingside(renderer,fx,lights,shadow){
 const stage=new T.Scene(),camera=new T.PerspectiveCamera(47,1,.08,42)
 const flush=new T.Scene(),arena=createArena()
 stage.background=new T.Color(0x080e1d)
 stage.fog=new T.Fog(0x0b1023,6.5,22)
 stage.add(arena.root)
 lights(stage)
 const key=new T.PointLight(0xffa347,0,4)
 stage.add(key)
 const player=createBoxer(7),opponents=new Map()
 const floor=new T.PlaneGeometry(2.14,1.39)
 const foot=()=>{
  const m=new T.Mesh(floor,shadow)
  m.rotation.x=-PI/2
  stage.add(m)
  return m
 }
 const left=foot(),right=foot()
 stage.add(player.root)
 player.root.rotation.y=PI/2
 let rival,previous
 const origin=V(),contact=V(),palm=V(),projected=V(),ground=V(),look=V()
 function prepare(id){
  if(!opponents.has(id))opponents.set(id,createBoxer(id))
  if(rival===opponents.get(id))return
  if(rival)stage.remove(rival.root)
  rival=opponents.get(id)
  stage.add(rival.root)
  rival.root.rotation.y=-PI/2
 }
 // The field notes reuse the arena, camera and opponent rigs.
 function inspect(id,yaw,close,aspect,t,floor,reduce){
  prepare(id)
  player.root.visible=left.visible=false
  key.intensity=0
  arena.update(t,floor,.12)
  rival.root.position.set(0,0,0)
  rival.root.rotation.y=yaw
  rival.pose(t,{guard:0,reduce})
  right.position.set(0,.006,0)
  const dist=close?2.45:3.6
  const height=close?max(1.98,1.39/aspect):max(3.93,2.48/aspect)
  camera.aspect=aspect
  camera.fov=2*Math.atan(height/(dist*2))*180/PI
  camera.updateProjectionMatrix()
  camera.position.set(0,close?1.98:1.48,dist)
  camera.lookAt(0,close?1.86:1.32,0)
  fx.draw(camera,null,null,null,0)
  renderer.clear();renderer.render(stage,camera);renderer.render(flush,camera)
 }
 function draw(b,q,aspect,t,floor){
  prepare(b.id)
  player.root.visible=left.visible=true
  rival.root.rotation.y=-PI/2
  const pre=b.punch&&!b.punch.done
  const move=pre?b.punch:b.impact
  const {hand,high,tech,ko,force}=move,rising=tech==='rising'||move.variant==='upper'
  const tick=pre?0:move.age+move.stop-b.freeze
  const age=pre?0:move.age
  const stop=pre?1:move.stop
  const load=pre?q.u:1
  const stagger=smooth(clip(age/.25))
  const extend=pre?q.travel**1.55:1-smooth(clip(age/(ko?.39:force?.32:.241)))
  const idling=ko&&age>.38,drama=clip(tick/stop)
  const floorHit=ko&&age>=.72?max(0,1-(age-.72)*5)**2:0
  const charge=pre?0:(1-clip(age/.24))*(1-.38*drama)
  const sweep=ko?clip(tick/1.04):clip(tick/.46)
  arena.update(t+tick,floor,charge)
  rival.root.position.set(.99+stagger*(ko?.42:.19),0,0)
  const shot=pre?null:move
  rival.pose(t,{cinematic:true,active:true,impact:shot,down:ko?clip(age/.8):0,stun:stagger*.28,
   breakPose:ko?0:stagger*.51,guard:0,side:-hand,high:!high})
  rival.target(high,hand,false,contact)
  rival.root.localToWorld(contact)
  if(!pre&&previous!==move){
   origin.copy(contact)
   previous=move
  }
  const anchor=pre?contact:origin
  player.pose(t,{aimY:anchor.y,active:true,high,side:-hand,line:rising?'upper':move.variant==='hook'?'hook':'rush',
   strike:extend,wind:pre?1-extend:0,guard:idling?-.5:0})
  player.root.position.set(-1.03-.29*(1-load)-stagger*.108,0,.012)
  player.knuckles(-hand,palm)
  player.root.localToWorld(palm)
  // Keep the lead foot planted as the wrist meets the actual armor.
  player.root.position.x+=extend*(anchor.x-palm.x)
  player.root.position.z+=extend*(anchor.z-palm.z)
  left.position.set(player.root.position.x,.006,player.root.position.z)
  right.position.set(rival.root.position.x+.44*stagger,.006,0)
  // Start low on the rising blow, then arc past the opponent as the rig recoils.
  const portrait=clip((1.48-aspect)/1.00)
  const plane=min(1,aspect/1.43)
  const range=(3.32+.44*(1-load)+.49*sweep+portrait*.21+(ko?.69:0)*stagger)
  const radius=range/max(.5,plane)**.42
  const yaw=(rising?-.33:force?.39:-.17)+(.33-sweep*.44)*(hand>0?1:-1)
  const lift=(rising?.49:force?1.68:1.14)+sweep*(rising?.96:.48)
  const jolt=charge*.025*sin(123*tick)+floorHit*.04*sin(age*168)
  camera.position.set(sin(yaw)*radius,lift+jolt,Math.cos(yaw)*radius)
  camera.aspect=aspect
  camera.fov=2*Math.atan(Math.tan((46+(ko?2:0)+4*stagger)*PI/360)/max(.34,plane)**.58)*180/PI
  camera.updateProjectionMatrix()
  look.set((ko?.51:.14)*stagger,1.42+(high?.12:-.08)-(ko?.55*stagger:0),0)
  camera.lookAt(look);camera.rotateZ((rising?.063:-.043)*(1-sweep)+jolt*.45)
  camera.updateMatrixWorld()
  key.position.copy(anchor);key.position.z+=.61
  key.color.set(rising?0x55eaff:force?0xbd8dff:0xff7830);key.intensity=2.64*charge
  projected.copy(anchor).project(camera)
  ground.set(rival.root.position.x+.69,.14,0).project(camera)
  fx.draw(camera,anchor,projected,shot,tick,null,null,null,false,ground,null,stage)
  renderer.clear();renderer.render(stage,camera)
  renderer.render(flush,camera)
 }
 return {draw,prepare,inspect}
}
