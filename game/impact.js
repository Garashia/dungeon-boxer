import * as T from 'three'

// The large radial marks sit in the corridor behind the opponent, depth-tested.
// The small contact flash, flying metal and ribbons are drawn over the gloves.
// Both layers work with WebGL and the CPU renderer.
const {PI,sin,cos,min,max,abs,pow}=Math,TAU=PI*2
const clamp=x=>min(1,max(0,x))
function random(i){const x=sin(i*127.1+41.2)*43758.5453;return x-Math.floor(x)}
const shards=Array.from({length:84},(_,i)=>[random(i*4),random(i*4+1),random(i*4+2),random(i*4+3)])
function splinter(g,x,y,a,len,w,color) {
 const dx=cos(a),dy=sin(a)
 g.beginPath()
 g.moveTo(x,y)
 g.lineTo(x+dx*len*.28-dy*w,y+dy*len*.28+dx*w)
 g.lineTo(x+dx*len,y+dy*len)
 g.lineTo(x+dx*len*.44+dy*w*.46,y+dy*len*.44-dx*w*.46)
 g.closePath();g.fillStyle=color;g.fill()
}
function flare(g,size,hot,edge) {
 const gradient=g.createRadialGradient(0,0,0,0,0,size)
 gradient.addColorStop(0,'#fff');gradient.addColorStop(.13,hot)
 gradient.addColorStop(.43,edge+'8a');gradient.addColorStop(1,edge+'00')
 g.fillStyle=gradient;g.fillRect(-size,-size,2*size,2*size)
}
function halo(){
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=640
 const g=sheet.getContext('2d')
 g.translate(320,320)
 flare(g,287,'#ffffff','#969696')
 for(let i=0;i<52;i++){
  const [a,s,w,d]=shards[i],ang=a*TAU
  const r=36+49*d
  splinter(g,cos(ang)*r,sin(ang)*r,ang,(310-r)*(.34+.66*s),1+14*w*w,'#ffffffb0')
 }
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace
 const mesh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 mesh.visible=false
 return mesh
}
// A brush-like curved stroke whose tip thins out towards one end.
function arc(g,r,start,length,width,paint){
 const count=26
 g.beginPath()
 for(const face of [1,-1])for(let n=0;n<=count;n++){
  const u=face===1?n/count:1-n/count, a=start+length*u
  const rad=r+face*width*(sin(PI*u)**.8)*(.19+.94*u)
  g.lineTo(cos(a)*rad,sin(a)*rad)
 }
 g.closePath();g.fillStyle=paint;g.fill()
}
// The punch keeps its own contact color. Rank paints the split trails that
// leave the armor, with a brighter, wider pair on the hit that earned it.
function rankTrails(g,hit,angle,arrive,color){
 const {rank,promoted,weight,age}=hit
 const t=clamp(age/(.19+.11*weight))
 if(t>=1)return
 const speed=1-(1-t)**3,scale=.59+.41*weight
 const count=rank>=5?3:rank>=3?2:1
 const opacity=(promoted?1:.45+.08*rank)*(.44+.56*arrive)*(1-t)**1.4
 g.save();g.rotate(angle);g.scale(scale,scale)
 for(let i=0;i<2*count;i++){
  const side=i%2?1:-1,lane=i>>1
  const a=side*(.15+.37*lane+.15*speed)
  const r=.032+.20*speed,y=side*(.022+.013*lane)
  const len=(.13+.052*arrive+.038*rank+.11*speed)*(1-.2*lane)*(i%2?.83:1)
  const width=(promoted?.018:.011)*(1-.5*t)
  const x0=cos(a)*r,y0=sin(a)*r+y
  g.globalAlpha=opacity*.28
  splinter(g,x0,y0,a,len,width*2.1,color)
  g.globalAlpha=opacity
  splinter(g,x0,y0,a,len,width,color)
  splinter(g,x0,y0,a,len*.84,width*.26,'#fff')
 }
 g.restore()
}
const colors={
 block:['#aeebff','#4f9cff'],straight:['#ffed81','#ff740c'],
 hook:['#ffd462','#ff3c18'],upper:['#90ffff','#02b9ff'],
 drive:['#ffee84','#ff6123'],burst:['#abffff','#996cff'],ko:['#ffed71','#ff2a0d']
}
export function makeFX(canvas,scene){
 const back=halo();scene.add(back)
 const layer=document.createElement('canvas')
 layer.id='impact';layer.setAttribute('aria-hidden','true');canvas.after(layer)
 const g=layer.getContext('2d',{alpha:true})
 let W,H,scale=1,dirty=false
 function resize(){
  W=innerWidth;H=innerHeight
  scale=min(1.7,devicePixelRatio,Math.sqrt(2250000/(W*H)))
  layer.width=Math.round(W*scale);layer.height=Math.round(H*scale)
  g.setTransform(scale,0,0,scale,0,0)
 }
 const beam=new T.Vector3()
 // A second hit on the deck: hot fragments skip out under the fallen shoulders.
 function landing(point,age,R){
  const f=clamp((age-.72)/.52)
  if(f===0||f===1)return
  g.save();g.translate((1+point.x)*W*.5,(1-point.y)*H*.5)
  g.scale(R,R)
  const wave=1-(1-f)**3
  g.globalAlpha=.86*(1-f)**2
  g.save();g.scale(1,.145)
  flare(g,.35+.33*wave,'#fff7bb','#ff641e')
  arc(g,.14+.49*wave,.12,5.86,.019,'#ffcf70')
  g.restore()
  for(let i=0;i<44;i++){
   const [a,s,c,h]=shards[i],side=i%2===0?-1:1
   const x=side*(.05+.102*c+wave*(.07+.47*a)),y=f*(.34*f-.09-.78*s)
   g.globalAlpha=(1-f**1.6)*(.49+.5*h)
   splinter(g,x,y,Math.atan2(.68*f-.09-.78*s,side*(.07+.47*a)),(.012+.047*h)*(1-f),.0038,i%3?'#ff982a':'#fffacd')
  }
  g.restore()
 }
 // Project the opening onto the moving plate so it is legible without color.
 function opening(p,R,reduce){
  const x=(1+p.x)*W/2,y=(1-p.y)*H/2,t=reduce?0:performance.now()*.003
  const r=R*.066
  g.save();g.translate(x,y);g.rotate(t)
  g.lineWidth=max(2,r*.08)
  g.shadowBlur=8;g.shadowColor='#28fff7'
  for(let i=0;i<4;i++){
   g.rotate(PI/2)
   g.strokeStyle='#79ffff';g.beginPath();g.arc(0,0,r,.14,1.42);g.stroke()
   g.beginPath();g.moveTo(1.25*r,0);g.lineTo(.82*r,.131*r);g.lineTo(.82*r,-.131*r)
   g.closePath();g.fillStyle='#e8ffff';g.fill()
  }
  g.beginPath();g.arc(0,0,.15*r,0,TAU);g.fillStyle='#fff';g.fill()
  g.restore()
 }
 function draw(cam,origin,point,hit,time,swing,q,tip,reduce,floor,weak,world=scene){
  if(back.parent!==world)world.add(back)
  const R=min(H,W*1.14)
  back.visible=false
  if(dirty){g.clearRect(0,0,W,H);dirty=false}
  const flight=!reduce&&tip&&q&&q.travel>.28&&!swing.done
  if(weak){opening(weak,R,reduce);dirty=true}
  if(!hit&&!flight)return
  dirty=true
  if(flight){
   const [hot,edge]=colors[swing.force?'burst':swing.variant]
   g.save();g.translate(tip.x*W,tip.y*H)
   g.scale(swing.hand*R,R)
   g.rotate(swing.variant==='hook'?.18:swing.variant==='upper'?1.42:swing.high?.98:.63)
   const s=(q.travel-.28)*1.4
   g.globalAlpha=s*.67
   const gradient=g.createLinearGradient(0,0,.34,0)
   gradient.addColorStop(0,hot);gradient.addColorStop(.33,edge+'cc');gradient.addColorStop(1,edge+'00')
   for(let i=-1;i<=1;i+=2){
    const y=i*(.066+.031*s)
    splinter(g,.008,y,i*.09,.33*s,.012,gradient)
    splinter(g,.057,y*1.1,i*.14,.26*s,.003,hot)
   }
   g.restore()
  }
  if(!hit)return
  const {hand,weight:w,variant,age,ko,kind,stop}=hit
  const guard=kind==='block'&&!ko,burst=kind==='burst'
  const trim=!ko&&!guard&&hit.rank>0&&Number.isInteger(hit.rankColor)
   ?'#'+hit.rankColor.toString(16).padStart(6,'0'):null
  const [hot,edge]=colors[ko?'ko':guard||burst?kind:variant]
  const hold=clamp(time/stop), tail=clamp(age/(ko?.48:burst?.35:guard?.135:.23))
  const fade=(1-tail)**1.8,arrive=1-(1-hold)**3
  const x=(1+point.x)*W*.5,y=(1-point.y)*H*.5
  if(!reduce&&w>.36&&fade>.01){
   back.visible=true
   // Put the plane farther along the view ray so its center stays at the point of impact.
   beam.subVectors(origin,cam.position)
   back.position.copy(origin).addScaledVector(beam,.58)
   back.quaternion.copy(cam.quaternion);back.rotateZ(hand*(.19+.38*tail))
   back.scale.setScalar((1.66+2.84*w)*(1+.17*arrive+.62*tail))
   back.material.color.set(trim&&hit.rank>=3?trim:edge);back.material.opacity=fade*(ko?.94:.57*w)
  }
  g.save()
  g.translate(x,y);g.scale(hand*R,R)
  if(reduce){
   if(!tail){
    g.globalAlpha=.74
    splinter(g,-.05,0,0,.1,.008,hot)
    splinter(g,0,.04,-PI/2,.08,.007,'#fff')
   }
   g.restore();return
  }
  if(ko&&age>=.72){
   g.restore()
   landing(floor,age,R)
   return
  }
  if(trim&&(hit.promoted||hit.rank>=3)){
   const upper=variant==='upper',hook=variant==='hook'
   const angle=world!==scene?(hand===1?0:PI)-(upper?1.07:.19)*hand:
    upper?1.5*PI:PI+(hook?.08:hit.high?.91:.48)
   rankTrails(g,hit,angle,arrive,trim)
  }
  if(fade>.008){
   const r=(.048+.091*w)*(.84+.25*arrive+.47*tail)
   const count=guard?6:Math.round(7+w*10)
   g.globalAlpha=fade
   // The contact shape holds while the simulation stops. Release unpins the shell.
   flare(g,r*(guard?1.25:1.72),hot,edge)
   g.globalAlpha=fade*(1-.25*hold)
   const axis=variant==='upper'?1.62:variant==='hook'?.08:hit.high?.91:.48
   for(let i=0;i<count;i++){
    const [a,s,c,d]=shards[i],angle=TAU*(i+s*.45)/count+.22
    const base=r*(.055+.86*tail)
    const length=r*(.46+a*.91+.66*abs(cos(angle-axis))**8)
    const x0=base*cos(angle),y0=base*sin(angle)
    splinter(g,x0,y0,angle,length,.13*r*(.4+c),edge)
    splinter(g,x0,y0,angle,length*.84,.075*r*(.33+d),i%3?hot:'#fff')
   }
   if(!guard){
    // A long razor of light follows the direction of force.
    const reach=r*(1.69+.64*w)
    splinter(g,0,0,axis+PI,reach,.1*r,'#ffffec')
    splinter(g,0,0,axis,reach*.58,.056*r,hot)
   }
   g.globalAlpha=fade
   const spin=tail*.71,rr=r*(.56+.48*arrive+.66*tail)
   if(guard){
    arc(g,rr,-.72,4.75,r*.089,hot)
   }else if(variant==='hook'||variant==='upper'){
    const hook=variant==='hook'
    g.save()
    g.rotate(hook?-.17:1.18)
    g.scale(1,hook?.53:.63)
    const a=hook?-.82:-1.2
    arc(g,rr*1.9,a+spin,3.87,r*.17,edge)
    arc(g,rr*1.91,a+spin,3.62,r*.067,'#fff')
    arc(g,rr*2.19,a+.49+spin,2.67,r*.028,hot)
    g.restore()
   }
   if(w>=.69||burst||ko){
    for(let j=0;j<4;j++){
     const a=j*PI/2-spin+.19
     arc(g,rr*1.16,a,1.39,r*.047,hot)
     if(ko||burst)arc(g,rr*1.27,a+.09,1.12,r*.019,'white')
    }
   }
   g.beginPath();g.arc(0,0,r*(.25-.09*hold),0,TAU);g.fillStyle='#fffde6';g.fill()
   if(ko||burst){
    // Speed lines enter from the borders, leaving a hole around the silhouette.
    g.globalAlpha=fade*(ko?.81:.47)
    for(let i=0;i<64;i++){
     const [a,s,c,d]=shards[i],angle=TAU*a,start=.42+s*.45+.25*tail
     splinter(g,start*cos(angle),start*sin(angle),angle,1.2,.003+c*.013,d>.7?'#fff':d>.4?edge:hot)
    }
   }
  }
  // Sparks keep moving slowly during stop, then escape under gravity. No frame RNG.
  const f=clamp((arrive*.035+age)/(ko?.73:guard?.22:.37))
  const count=guard?8:ko?78:Math.round(10+28*w)
  if(f<1)for(let i=0;i<count;i++){
   const [a,s,c,d]=shards[i]
   const direction=variant==='hook'?PI:variant==='upper'?PI*1.5:PI+.51
   const angle=direction+(a-.5)*(i%2?TAU:3.26)
   const v=f*(1.7-.7*f),r=(.035+c*.038+v*(.19+.66*s))*(.48+w*.56)
   const x0=cos(angle)*r,y0=sin(angle)*r+f*f*(ko?.73:.23)
   const length=(.011+.063*d)*(.41+w*.68)*(1-f)
   g.globalAlpha=1-f**1.7
   const a1=angle+.39*f*cos(angle)
   const tint=trim&&i%6<hit.rank
   splinter(g,x0,y0,a1,length,(tint?.004:.0027)*(1+c),tint?trim:i%3?edge:hot)
   splinter(g,x0,y0,a1,length*.8,.0015*(1+c),'#fff')
   if((ko||w>.7)&&i%4===0)splinter(g,x0+.004,y0-.013,a1+f*9,.018,.007,i%3?'#4a3344':hot)
  }
  g.restore()
 }
 return {resize,draw}
}
