import * as T from 'three'
import {createRingside} from './ringside.js'
import {makeFX} from './impact.js'
import {strikePose,CONTACT} from './strike.js'
import {software} from './software.js'
import {createBoxer} from './boxer.js'
import {createGloves} from './gloves.js'
import {createStation,step,shadowMap} from './station.js'
import {floors,dirs,posKey,cells} from './data.js'
const {PI,sin,cos,abs,max,min}=Math,Q=PI/2, sat=x=>max(0,min(1,x)),lerp=(a,b,t)=>a+(b-a)*t,ease=x=>x*x*(3-2*x)
export function createView(canvas){
 const options={antialias:true,alpha:false,powerPreference:'high-performance'}
 const gl=new URLSearchParams(location.search).get('renderer')==='cpu'?null:canvas.getContext('webgl2',options)
 const renderer=gl?new T.WebGLRenderer({canvas,context:gl,...options}):software(canvas)
 let quality=1,slow=0,prev=0
 renderer.autoClear=false
 const scene=new T.Scene(),front=new T.Scene(),cam=new T.PerspectiveCamera(61,1,.04,34),fistCam=new T.PerspectiveCamera(60,1,.01,8)
 const fx=makeFX(canvas,scene)
 const origin=new T.Vector3(),aim=new T.Vector3(),point=new T.Vector3(),deck=new T.Vector3()
 let previousImpact,ring,duck=0
 const weakPoint=new T.Vector3()
 const gloves=createGloves();front.add(gloves.root)
 function lights(s){
  let sky=new T.HemisphereLight(0xd6edff,0x8aa3ff,1.56);s.add(sky)
  function dir(c,x,y,z,v){let l=new T.DirectionalLight(c,v);l.position.set(x,y,z);s.add(l);return l}
  let key=dir(0xffebd4,3,6,4,2.04),fill=dir(0x48dbff,-4,2,-3,2.95),rim=dir(0xff4879,3,1,-4,2.14)
  return yaw=>{key.position.set(3,6,4).applyAxisAngle(up,yaw);fill.position.set(-4,2,-3).applyAxisAngle(up,yaw);rim.position.set(3,1,-4).applyAxisAngle(up,yaw)}
 }
 const up=new T.Vector3(0,1,0),turnLight=lights(scene);lights(front)
 const groundShadow=new T.MeshBasicMaterial({map:shadowMap(),transparent:true,depthWrite:false})
 const pool=[],bots=new Map()
 let formation=null,floor=-1,station,x,y,d,tween=0,move=0,sx,sy,sd,aspect=1,t=0,combat=0,shake=0,kick=0,slip=0,guard=0
 function resize(){
  fx.resize();aspect=innerWidth/innerHeight
  renderer.setPixelRatio(quality*min(window.devicePixelRatio,1.6,Math.sqrt(2300000/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight,false);fistCam.aspect=cam.aspect=aspect;fistCam.updateProjectionMatrix()
 }
 resize();window.addEventListener('resize',resize)
 let motes=new T.BufferGeometry(),dots=[]
 for(let i=0;i<420;i++)dots.push(Math.random()*24-12,Math.random()*4.5,Math.random()*24-12)
 motes.setAttribute('position',new T.Float32BufferAttribute(dots,3))
 let embers=new T.Points(motes,new T.PointsMaterial({color:0xa1f5ff,transparent:true,opacity:.64,depthWrite:false,size:.014,blending:T.AdditiveBlending}))
 scene.add(embers)
 const sparkLight=new T.PointLight(0xff9a27,0,5);scene.add(sparkLight)
 function load(p) {
  if(station){scene.remove(station.root);station.dispose()}
  station=createStation(p.floor);scene.add(station.root);floor=p.floor
  const fog=['#083445','#261b49','#461524'][floor]
  scene.background=new T.Color(fog);scene.fog=new T.Fog(fog,4,22)
  formation=null
  x=p.x;y=p.y;d=p.d;tween=0;combat=0
 }
 // Patrols can have the same model as a fixed enemy. Use one formation at a
 // time, keeping the station and its textures resident when the fight ends.
 function deploy(p,units){
  pool.forEach(o=>scene.remove(o.body));pool.length=0
  for(const e of units){
   const id=+e.v
   if(!bots.has(id)){
    const bot=createBoxer(id)
    for(let [a,b,w,h] of [[0,0,2.8,1.8],[0,0,2,1.2],[-.37,-.27,.82,1.02],[.37,.27,.89,1]]){
     let m=new T.Mesh(new T.PlaneGeometry(w,h),groundShadow)
     m.rotation.x=-Q;m.position.set(a,.022,b);bot.root.add(m)
    }
    bots.set(id,bot)
   }
   let bot=bots.get(id);let body=bot.root
   scene.add(body);body.position.set(e.x*step,0,e.y*step)
   pool.push({...e,body,bot,id,key:e.key??posKey(p,e.x,e.y),g:0})
  }
 }
 function draw(p,b,dt,reduce){
  let guest=null
  if(b?.spar){
   p={...p,x:5,y:8,d:0,floor:0}
   guest={x:5,y:7,v:b.id,key:b.key}
  }else if(b?.patrol){
   // The boxer appears on the triggered tile. Frame it from the previous
   // tile so a wall directly ahead cannot hide a fighter or the impact.
   guest={x:p.x,y:p.y,v:b.id,key:b.key}
   const [dx,dy]=dirs[p.d]
   p={...p,x:p.x-dx,y:p.y-dy}
  }
  if(floor!==p.floor)load(p)
  const lineup=guest?guest.key+'/'+guest.v:'fixed'
  if(formation!==lineup){
   deploy(p,guest?[guest]:cells(floors[floor],/\d/))
   if(b?.spar||formation?.startsWith('simulation/')){
    x=p.x;y=p.y;d=p.d;tween=0;combat=0
   }
   formation=lineup
   previousImpact=null
  }
  const now=performance.now()
  if(prev>0&&now-prev>39&&now-prev<9000)slow++
  else slow=max(0,slow-1)
  if(slow>13&&quality>.63){quality-=.13;slow=0;resize()}
  prev=now
  const hit=b?.impact,swing=b?.punch
  const paused=b?.freeze>0
  const q=swing?strikePose(swing,paused&&swing.done?swing.duration*(1-CONTACT):b.lock):null
  const clock=paused?0:dt
  const time=hit?hit.age+hit.stop-max(0,b.freeze):0
  t+=clock
  if(b&&!reduce){
   if(!ring)ring=createRingside(renderer,fx,lights,groundShadow)
   ring.prepare(b.id)
  }
  if(b?.ringside&&!reduce){
   ring.draw(b,q,aspect,t,p.floor)
   previousImpact=null
   return
  }
  if(x!==p.x||y!==p.y||d!==p.d){
   sx=x;sy=y;sd=d;x=p.x;y=p.y;d=p.d;move=sd===d?1:0
   if(sd-d>2)sd-=4;if(sd-d< -2)sd+=4
   tween=reduce?0:1
  }
  tween=max(0,tween-dt/.245)
  const k=ease(tween),yaw=-lerp(d,sd??d,k)*Q,walk=move*sin(tween*PI)
  const ax=lerp(x,sx??x,k),ay=lerp(y,sy??y,k)
  combat=tran(combat,b?1:0,dt*(reduce?10:2.25))
  const close=ease(combat),wide=sat((1-aspect)*1.67),dis=close*(2.56-wide*.68)
  const [dx,dy]=dirs[d]
  const anim=b?.anim||{}
  const target=b?.dodging?b.dir:0
  slip=tran(slip,target,clock*9)
  duck=tran(duck,b?.duck>0?1:0,clock*9)
  guard=tran(guard,+(b?.blocking||false),clock*11)
  shake=max(0,shake-dt*6.5);kick=max(0,kick-dt*5)
  // The view moves with the shoulder, then kicks briefly in the opposite direction.
  // Keep the HUD stable and the impact point registered during the intentional stop.
  const vibe=reduce?0:1,amp=vibe*shake
  const weight=hit?.weight??0, side=hit?.hand??1, age=hit?.age??0
  const floorKick=hit?.ko&&age>=.72?max(0,1-(age-.72)*6)**2:0
  const push=vibe*(q?.torso||0)*(swing?.force?1:swing?.hand===1?.66:.41)
  const wave=weight*weight*vibe*max(0,1-time/.16)**2
  const bump=weight*vibe*max(0,1-age/.23)**2
  const kickX=side*wave*sin(142*time)*.016
  const kickY=wave*cos(159*time)*.021+vibe*floorKick*.048*sin((age-.72)*112)
  cam.position.set(ax*step+dx*dis-dy*(slip*.36+kickX)+amp*sin(t*90)*.045,
   1.66+.07*close+kickY-duck*(reduce?.16:.63)+vibe*((gl?.01:0)*sin(t*1.9)+walk*.036-abs(slip)*.073+amp*.069*cos(t*120)),
   ay*step+dy*dis+dx*(slip*.36+kickX)+amp*cos(t*82)*.064)
  cam.rotation.set(-.068-.045*close+duck*(reduce?.036:.172)+amp*.031*cos(t*73),yaw+slip*.077,-slip*.08*vibe+push*(swing?.hand||0)*.024+side*wave*.021+amp*sin(t*45)*.035,'YXZ')
  cam.fov=61+wide*10+kick*3*vibe-push*2.3-bump*(hit?.ko?4.6:2.1)+floorKick*vibe*2;cam.updateProjectionMatrix();cam.updateMatrixWorld();turnLight(yaw)
  embers.position.copy(cam.position);embers.position.y=sin(t*.4)*.41;embers.rotation.y=t*.018
  station.update(p,t)
  for(const e of pool){
   const active=b&&b.key===e.key
   e.body.visible=active||(!p.done[e.key]&&abs(e.x-ax)+abs(e.y-ay)<5)
   if(!e.body.visible) continue
   e.body.rotation.y=Math.atan2(ax-e.x,ay-e.y)
   e.g=tran(e.g,active&&!b.over&&b.state==='idle'?(b.guard?1:-1):0,clock*6)
   e.bot.pose(t,active?{...anim,guard:e.g,reduce}:{guard:0,reduce})
   if(active){
    if(b.aperture){
     e.bot.target(!b.aim,0,false,weakPoint)
     e.body.localToWorld(weakPoint).project(cam)
    }
    if(hit&&hit!==previousImpact){
     e.bot.target(hit.high,hit.hand,hit.kind==='block',origin)
     e.body.localToWorld(origin)
    }
    if(hit)point.copy(origin).project(cam)
    if(hit?.ko){
     deck.set(0,.19,-1.04)
     e.body.localToWorld(deck).project(cam)
    }
    if(swing?.done)aim.copy(point)
    else if(swing){
     const defended=!swing.force&&b.state!=='open'&&b.guard===+swing.high
     e.bot.target(swing.high,swing.hand,defended,aim)
     e.body.localToWorld(aim).project(cam)
    }
   }
  }
  previousImpact=hit
  sparkLight.position.copy(origin).lerp(cam.position,.24)
  sparkLight.color.set(hit?.kind==='block'?0x36cfff:hit?.variant==='upper'?0x6affff:0xff9a27)
  sparkLight.intensity=vibe*weight*max(0,1-time/.19)*3.7
  const tip=gloves.pose(reduce?0:t,{aspect,combat:close,swing,pose:q,target:aim,
   guard,duck,walk:walk*vibe,dodge:slip,hit:kick,press:swing?.done?bump:0})
  fx.draw(cam,origin,point,hit,time,swing,q,tip,reduce,deck,b?.aperture?weakPoint:null)
  renderer.clear();renderer.render(scene,cam);renderer.clearDepth();renderer.render(front,fistCam)
 }
 function tran(a,b,v){return a<b?min(a+v,b):max(a-v,b)}
 function inspect(id,yaw,close,dt,reduce){
  if(!ring)ring=createRingside(renderer,fx,lights,groundShadow)
  if(!reduce)t+=dt
  ring.inspect(id,yaw,close,aspect,t,floor,reduce)
 }
 return {draw,inspect,impact(type){if(type==='hurt'){kick=1;shake=1}}}
}
