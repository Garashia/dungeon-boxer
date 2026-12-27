import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {logo} from './icons.js'
import {floors} from './data.js'

const {cos,sin,PI}=Math, q=PI*.5
// Fixed texture data is shared by all five viewing galleries. No per-frame image uploads.
function paint(w,h,draw){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 const ctx=c.getContext('2d',{willReadFrequently:true})
 let seed=145
 const roll=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 function fill(col,...box){ctx.fillStyle=col;ctx.fillRect(...box)}
 function glow(x,y,width,height,color){
  ctx.save();ctx.translate(x,y);ctx.scale(width,height)
  const g=ctx.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
  fill(g,-1,-1,2,2);ctx.restore()
 }
 function emblem(x,y,sz,color){
  ctx.save();ctx.translate(x,y);ctx.scale(sz/58,sz/58);ctx.translate(-29,-22)
  let n=0
  for(const [,s] of logo.matchAll(/ d="([^"]+)"/g)){
   ctx.fillStyle=n++?'#101d31':color;ctx.fill(new Path2D(s))
  }
  ctx.restore()
 }
 draw(ctx,fill,glow,roll,emblem)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
function mat(g,fill,glow,roll,emblem){
 fill('#0b1726',0,0,1024,1024)
 glow(500,549,600,655,'#466484')
 for(const x of [128,896])glow(x,460,180,575,x===128?'#eb284633':'#7acfff44')
 // Inset tie-down rails and rubber floor sections.
 for(let i=128;i<1024;i+=128){
  fill('#0b172460',i,0,2,1024);fill('#16243b77',0,i,1024,2)
  fill('#8db1c238',0,i+2,1024,1)
 }
 g.translate(512,512)
 for(let n=0;n<4;n++){
  fill('#fcb63c',-467,455,934,5);fill('#090d1d',-464,464,928,30)
  for(let x=-443;x<453;x+=44){
   g.save();g.transform(1,0,-.6,1,x,467)
   fill('#eda324',0,0,23,24);g.restore()
  }
  for(let x=0;x<44;x++)fill('#99c1dc80',x*20-433,443,9,3)
  g.rotate(q)
 }
 for(let i=0;i<32;i++){
  g.rotate(PI/16)
  for(const [r,w,color,len] of [[220,8,'#96c9e692',.19],[239,4,'#151f35',.21],[257,11,i%8<4?'#e7af3e':'#96c9e68c',.165]]){
   g.lineWidth=w;g.strokeStyle=color
   g.beginPath();g.arc(0,0,r,0,len);g.stroke()
  }
  fill('#bcdfff9c',281,-2,i%4===0?34:12,4)
 }
 emblem(0,-3,350,'#7ea9ce')
 for(let i=0;i<13000;i++)fill(roll()<.5?'#0f142a21':'#f2ffff11',1024*roll()-512,1024*roll()-512,2+roll()*8,1+roll()*1.5)
}
function bleachers(g,fill,glow,roll){
 fill('#040b19',0,0,1024,256)
 for(let j=0;j<6;j++){
  const y=36+j*38
  fill('#18283c',0,y+18,1024,5)
  for(let i=0;i<28;i++){
   const x=i*37+15+roll()*8,dy=y-11*roll()
   if(i%14===6){
    fill('#23374c',x-16,y-18,36,34)
    for(let h=0;h<3;h++)fill('#628196',x-14,y+h*10-12,32,2)
    fill('#ed8549',x+11,y-11,5,4)
    continue
   }
   const light=roll()
   fill('#142338',x-15,dy,31,25)
   fill(roll()>.5?'#111a2b':'#080e1a',x-10,dy-15,20,22)
   fill('#020814',x-8,dy-11,17,10)
   if(light>.36){
    const col=light>.92?'#e6faff':light>.73?'#ff6656':light>.56?'#5cd7ff':'#3a7d9b'
    glow(x,dy-6,25,17,col+'6a')
    fill(col,x-6,dy-8,13,light>.9?6:4)
   }
   if(roll()<.08)fill('#ffbc39',x-2,dy+9,4,8)
  }
 }
}
function marquee(g,fill,glow,roll,emblem,side=false){
 fill('#040c17',0,0,1024,192)
 glow(230,96,340,210,'#194e6e')
 glow(794,96,340,210,'#661024')
 for(let s of [-1,1]){
  g.save();g.translate(512,0);g.scale(s,1)
  if(side){
   for(let i=0;i<6;i++){
    const x=120+i*70
    g.beginPath();g.moveTo(x+69,20);g.lineTo(x+23,97);g.lineTo(x+69,172)
    g.lineWidth=26;g.strokeStyle=i%3===0?'#e9b536':'#276887';g.stroke()
   }
  }else{
   g.transform(1,0,-.38,1,0,0)
   for(let i=0;i<4;i++)fill(i%3?'#25405c':'#ebae39',464+i*35,0,18,192)
  }
  g.restore()
 }
 if(side)emblem(512,96,187,'#f4c33f')
 else{
  emblem(198,96,160,'#ffda36')
  g.font='118px Race, sans-serif'
  g.fillStyle='#b7f5ff';g.fillText('DUNGEON',291,137,342)
  g.fillStyle='#ffdd32';g.fillText('BOXER',648,137,226)
 }
 for(let j=0;j<192;j+=5)fill('#06162680',0,j,1024,1.6)
}
function flood(g,fill,glow){
 fill('#122030',0,0,512,192)
 for(let i=0;i<7;i++)for(let j=0;j<3;j++){
  const x=45+i*70,y=36+60*j
  glow(x,y,45,42,'#2fe8ff')
  fill('#89f3ff',x-28,y-24,56,48)
  fill('#f8ffff',x-22,y-19,44,38)
 }
}
export function createArena(){
 const root=new T.Group(),parts=new Map()
 const basic=(map,opts={})=>new T.MeshBasicMaterial({map,...opts})
 const clear=()=>new T.MeshBasicMaterial()
 const stripe=clear(),red=clear(),rim=clear(),frame=new T.MeshStandardMaterial({roughness:.66,metalness:.38,vertexColors:true})
 const canvas=basic(paint(1024,1024,mat)), crowd=basic(paint(1024,256,bleachers))
 const sign=basic(paint(1024,192,marquee)),led=basic(paint(1024,192,(...a)=>marquee(...a,true))),lamp=basic(paint(512,192,flood))
 const flare=paint(256,128,(g,fill,glow)=>glow(128,64,128,64,'#ffffff'))
 const aura=basic(flare,{transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending})
 const gleam=basic(flare,{transparent:true,opacity:.43,depthWrite:false,blending:T.AdditiveBlending})
 const steel=0x304357,metal=0x152236,shade=0x090f18
 // Build in each octagonal gallery's local frame, then merge by finish.
 const local=new T.Matrix4(),model=new T.Object3D()
 function put(geo,m,x,y,z,pitch=0,roll=0){
  if(typeof m==='number'){
   const n=geo.getAttribute('position').count,c=new T.Color(m),data=new Float32Array(n*3)
   for(let i=0;i<n;i++)c.toArray(data,3*i)
   geo.setAttribute('color',new T.BufferAttribute(data,3));m=frame
  }
  model.position.set(x,y,z);model.rotation.set(pitch,0,roll);model.updateMatrix()
  geo.applyMatrix4(model.matrix).applyMatrix4(local)
  if(!parts.has(m))parts.set(m,[])
  parts.get(m).push(geo)
 }
 const slab=(m,x,y,z,w,h,d,p=0,r=0)=>put(new T.BoxGeometry(w,h,d),m,x,y,z,p,r)
 const panel=(m,x,y,z,w,h,p=0,r=0)=>put(new T.PlaneGeometry(w,h),m,x,y,z,p,r)
 panel(canvas,0,-.02,0,8.6,8.6,-q)
 // Three jacketed cables terminate at the corner pads. Leave the near apron open to the camera.
 for(let i=-1;i<=1;i++){
  local.makeRotationY(q*i)
  for(let j=0;j<3;j++){
   const y=.41+j*.48,m=j===0?red:j===1?rim:stripe
   const w=i===0?8:5.7,x=i*1.15
   put(new T.CylinderGeometry(.03,.03,w,8),m,x,y,-4,0,q)
   for(const side of [-1,1])put(new T.CylinderGeometry(.045,.045,.31,8),metal,side*3.8,y,-4,0,q)
  }
  slab(metal,i*1.15,.015,-4.12,i?5.7:8,.06,.22)
 }
 local.identity()
 for(let s of [-1,1]){
  slab(steel,s*4,1,-4,.23,2.1,.22)
  slab(metal,s*4,.73,1.7,.15,1.48,.15)
  slab(stripe,s*4,1.5,1.7,.15,.05,.15)
  slab(s<0?0x931c34:0x0e6c89,s*3.94,.92,-3.90,.39,1.54,.38)
  for(const y of [.37,1.45,2.01])slab(s<0?red:stripe,4*s,y,-3.96,.51,.06,.55)
  slab(shade,4*s,1.84,-3.99,.35,.25,.35)
 }
 const width=2*7.65*Math.tan(PI/8)
 for(let n=-2;n<=2;n++){
  local.makeRotationY(n*PI/4)
  // Recessed seating tiers with cantilevered catwalks and three-dimensional service columns.
  for(let j=0;j<3;j++){
   const y=j*2.43
   panel(crowd,0,y+.92,-7.67,width+.03,1.99)
   slab(metal,0,y+2.1,-7.48,width,.59,.93)
   slab(steel,0,y+2.37,-6.98,width,.07,.12)
   slab(j===1?red:stripe,0,y+1.86,-6.976,width,.05,.08)
   for(let i=-4;i<=4;i++)slab(shade,i*.67,y+2.14,-6.96,.18,.5,.1,0,-.48)
  }
  panel(n%2?led:sign,0,4.04,-6.4,5.26,1.04)
  // Radial steel roof girders frame the upper edge on taller screens.
  slab(metal,0,7.58,-5.2,width,.4,.23)
  slab(rim,0,7.47,-5.04,width,.05,.06)
  for(let i=-1;i<=1;i++){
   slab(steel,1.49*i,7.67,-4.5,.26,.43,5.88,-.18)
   slab(metal,1.49*i,7.5,-4.5,.49,.113,5.89,-.18)
   slab(stripe,1.49*i,7.43,-4.5,.067,.061,5.89,-.18)
  }
  for(const s of [-1,1]){
   const x=2.89*s
   slab(shade,x,3.37,-6.94,.39,8.1,.78)
   slab(steel,x+.15*s,3.48,-6.52,.09,8.2,.2)
   slab(stripe,x,4.19,-6.54,.065,4.87,.19)
   for(let j=0;j<6;j++)slab(metal,x,.75+j*1.24,-6.52,.55,.16,.43)
   slab(metal,.45*x,5.45,-6.5,.18,3.65,.17,0,-.79*s)
  }
  if(n===0)continue
  const s=Math.sign(n),x=s*.4
  slab(metal,x,3.75,-4.66,2.63,1.12,.24,.31,.08*s)
  panel(lamp,x,3.8,-4.5,2.4,.87,.31,.08*s)
  panel(aura,x,3.89,-4.27,5.4,3.31,0,.08*s)
  panel(gleam,x,3.85,-4.19,6.12,.64,0,.08*s)
 }
 for(const [material,geometries] of parts){
  const mesh=new T.Mesh(mergeGeometries(geometries),material)
  root.add(mesh)
  geometries.forEach(g=>g.dispose())
 }
 parts.clear()
 function update(t,floor,charge){
  const pulse=1+.025*sin(11*t)
  const {hue,alt}=floors[floor]||floors[0]
  stripe.color.set(hue).multiplyScalar(.59+.38*charge)
  red.color.set(alt).multiplyScalar(.63+.34*charge)
  rim.color.set(0xabc5d8)
  aura.color.set(hue);aura.opacity=(.28+charge*.20)*pulse
  gleam.color.set(0xd2ffff);gleam.opacity=.39+charge*.32
  sign.color.setScalar(.66+.34*charge)
  led.color.setScalar(.51+.32*charge)
  crowd.color.setScalar(.56+charge*.4)
 }
 update(0,0,0)
 return {root,update}
}
