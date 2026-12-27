import * as T from 'three'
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
 let sparring=-1,floor=-1,station,x,y,d,tween=0,move=0,sx,sy,sd,aspect=1,t=0,combat=0,flash=0,shake=0,kick=0,slip=0,guard=0
 function resize(){
  aspect=innerWidth/innerHeight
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
 function load(p,practice) {
  sparring=practice
  if(station){scene.remove(station.root);station.dispose()}
  station=createStation(p.floor);scene.add(station.root);floor=p.floor
  const fog=['#083445','#261b49','#461524'][floor]
  scene.background=new T.Color(fog);scene.fog=new T.Fog(fog,4,22)
  pool.forEach(o=>scene.remove(o.body));pool.length=0
  const f=floors[floor]
  for(const e of (practice>=0?[{x:5,y:7,v:practice}]:cells(f,/\d/))){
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
   pool.push({...e,body,bot,id,key:practice>=0?'simulation':posKey(p,e.x,e.y),g:0})
  }
  x=p.x;y=p.y;d=p.d;tween=0;combat=0
 }
 function draw(p,b,dt,reduce){
  const practice=b?.spar?b.id:-1
  if(practice>=0)p={...p,x:5,y:8,d:0,floor:0}
  if(floor!==p.floor||practice!==sparring)load(p,practice)
  const now=performance.now()
  if(prev>0&&now-prev>39&&now-prev<9000)slow++
  else slow=max(0,slow-1)
  if(slow>13&&quality>.63){quality-=.13;slow=0;resize()}
  prev=now
  t+=dt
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
  slip=tran(slip,target,dt*9)
  guard=tran(guard,+(b?.blocking||false),dt*11)
  shake=max(0,shake-dt*6.5);kick=max(0,kick-dt*5);flash=max(0,flash-dt*7)
  const vibe=reduce?0:1,amp=vibe*shake
  cam.position.set(ax*step+dx*dis-dy*slip*.36+amp*sin(t*90)*.045,
   1.66+.07*close+vibe*((gl?.01:0)*sin(t*1.9)+walk*.036-abs(slip)*.073+amp*.069*cos(t*120)),
   ay*step+dy*dis+dx*slip*.36+amp*cos(t*82)*.064)
  cam.rotation.set(-.068-.045*close+amp*.031*cos(t*73),yaw+slip*.077,-slip*.08*vibe+amp*sin(t*45)*.035,'YXZ')
  cam.fov=61+wide*10+kick*3*vibe;cam.updateProjectionMatrix();turnLight(yaw)
  embers.position.copy(cam.position);embers.position.y=sin(t*.4)*.41;embers.rotation.y=t*.018
  station.update(p,t)
  for(const e of pool){
   const active=b&&b.key===e.key
   e.body.visible=active||(!p.done[e.key]&&abs(e.x-ax)+abs(e.y-ay)<5)
   if(!e.body.visible) continue
   e.body.rotation.y=Math.atan2(ax-e.x,ay-e.y)
   e.g=tran(e.g,active&&!b.over&&b.state==='idle'?(b.guard?1:-1):0,dt*6)
   e.bot.pose(t,active?{...anim,guard:e.g}:{guard:0})
  }
  sparkLight.position.set(x*step+dx*3.45,1.92,y*step+dy*3.45);sparkLight.intensity=flash*11
  gloves.pose(reduce?0:t,{aspect,combat:close,punchL:b?.left??0,punchR:b?.right??0,high:b?.high??true,guard,walk:walk*vibe,dodge:slip,hit:kick})
  renderer.clear();renderer.render(scene,cam);renderer.clearDepth();renderer.render(front,fistCam)
 }
 function tran(a,b,v){return a<b?min(a+v,b):max(a-v,b)}
 return {draw,impact(type){if(type==='hurt'){kick=1;shake=1}else if(type==='burst'||type==='counter'){shake=.61;flash=1}else if(type==='hit'){shake=.24;flash=.48}}}
}
