import * as T from 'three'
import {floors,dirs,pad,posKey} from './data.js'
const {PI,sin,cos}=Math, q=PI/2
export const step=4.8
const geometry=new T.BoxGeometry(1,1,1), plane=new T.PlaneGeometry(1,1), pipe=new T.CylinderGeometry(1,1,1,12)
function paint(n,fn) {
 const canvas=document.createElement('canvas');canvas.width=canvas.height=n
 const c=canvas.getContext('2d',{willReadFrequently:true})
 let seed=61
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const rect=(s,...p)=>{c.fillStyle=s;c.fillRect(...p)}
 const glow=(x,y,w,h,color,amp=1)=>{c.save();c.translate(x,y);c.scale(w,h);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(1,color+'00');c.globalAlpha=amp;rect(g,-1,-1,2,2);c.restore()}
 const print=(s,x,y,sz,col,font='Display')=>{c.fillStyle=col;c.font=sz+'px '+font+',sans-serif';c.fillText(s,x,y)}
 fn({c,rect,glow,print,rand})
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function panels({c,rect,glow,print,rand},wall,floor,n,type){
 let tint=floor.hue, accent=floor.alt
 const metal=(x,y,w,h,bright=false)=>{
  rect('#060c17',x,y,w,h);let g=c.createLinearGradient(0,y,0,y+h)
  g.addColorStop(0,bright?'#536780':'#33435b');g.addColorStop(.6,bright?'#354763':'#172537');g.addColorStop(1,'#10182b')
  rect(g,x+4,y+4,w-8,h-8);rect('#738b9d77',x+5,y+5,w-10,3)
  rect('#02091999',x+5,y+6,3,h-11)
  for(let i of [x+16,x+w-24])for(let j of [y+16,y+h-24]){
   rect('#030917',i,j,8,9);rect('#60708c',i+1,j+7,6,2)
  }
 }
 rect('#080e1e',0,0,1024,1024)
 if(wall){
  metal(0,0,1024,205)
  metal(0,205,1024,512,true)
  metal(0,718,1024,100);metal(0,818,1024,206)
  for(const x of [84,856]){
   rect('#0a1726',x,224,90,465)
   for(let i=0;i<12;i++)metal(x+3,240+i*35,84,25,true)
  }
  rect('#0c172abb',200,254,620,385)
  if(type===0){
   rect('#e19719',220,279,40,320)
   print('SECTOR',286,338,68,'#ffc33d');print(pad(n+1),275,589,280,'#dce5eb','Stencil')
   for(let i=0;i<8;i++){rect(i<4?'#d8951c':'#9cb3be',723,288+i*37,55,22)}
   rect('#ffc33d',286,349,394,5)
   print('C  /  HIGH VOLTAGE',286,672,29,'#bed7e1')
  }else if(type===1){
   for(let y=0;y<3;y++)for(let x=0;x<12;x++)metal(207+x*51,260+y*125,46,120)
   print('///  EXHAUST  SYSTEM',211,675,32,'#b7cfda')
  }else{
   for(let i=0;i<3;i++){
    metal(210+i*200,260,197,368)
    rect('#101727',258+i*200,350,100,135)
    for(let j=0;j<6;j++)rect('#33475b',260+i*200,355+j*22,95,8)
    rect(i==1?tint:accent,240+i*200,303,35,8)
   }
   print('D B   //   MAINTENANCE',216,671,32,'#b7cfda')
  }
  for(let x=0;x<1024;x+=54) rect('#060b13',x,741,32,51)
  glow(520,80,566,348,tint,.33)
  for(let x of [55,993])glow(x,490,260,490,tint,.26)
  glow(500,877,648,165,accent,.35)
  for(let i=0;i<3500;i++){let x=rand()*1024,y=rand()*1024;rect(rand()<.5?'#0306162f':'#b7c4d212',x,y,1+rand()*5,rand()*84)}
 }else{
  for(let x of [0,866])for(let y=0;y<4;y++)metal(x,y*256,158,256)
  for(let y=0;y<4;y++){
   metal(166,y*256,692,256)
   for(let x of [217,755])for(let j=0;j<8;j++)rect('#050b16',x,y*256+j*28+24,52,13)
   for(let x of [309,704])rect('#0b101c',x,y*256+24,3,208)
  }
  for(let x of [116,890]){
   rect('#dda936',x,0,14,1024)
   for(let y=0;y<1024;y+=85)rect('#f8b330',x+19,y,5,63)
   glow(x,516,103,1730,accent,.56)
  }
  for(let x of [34,985,200,825])glow(x,500,104,1020,tint,.29)
  glow(512,526,165,986,tint,.17)
  for(let i=0;i<4600;i++)rect(rand()>.5?'#0409184c':'#abc5dd16',rand()*1024,rand()*1024,rand()*89,rand()*4)
  for(let y of [428,495]){
   c.beginPath();c.moveTo(438,y+48);c.lineTo(512,y);c.lineTo(586,y+48);c.lineTo(586,y+82);c.lineTo(512,y+34);c.lineTo(438,y+82);c.fillStyle='#d8ece799';c.fill()
  }
 }
 let data=c.getImageData(0,0,1024,1024),a=data.data
 for(let i=0;i<a.length;i+=4){let k=(rand()-.5)*14;a[i]+=k;a[i+1]+=k;a[i+2]+=k}
 c.putImageData(data,0,0)
}
export function createStation(index){
 const floor=floors[index], root=new T.Group(),items=[],all=[],mats=new Map()
 const basic=(c,lit=false)=>{
  if(typeof c==='object') return c
  let key=c+':'+lit
  if(!mats.has(key)) mats.set(key,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.56,metalness:.28}))
  return mats.get(key)
 }
 const skin=(map,extra={})=>{let m=new T.MeshBasicMaterial({map,...extra});all.push(m);return m}
 const sides=[0,1,2].map(k=>skin(paint(1024,o=>panels(o,true,floor,index,k))))
 const ground=skin(paint(1024,o=>panels(o,false,floor,index,0)))
 const glow=paint(128,({glow})=>glow(64,64,64,64,'#ffffff'))
 const shine=(color,opacity)=>skin(glow,{color,opacity,blending:T.AdditiveBlending,transparent:true,depthWrite:false})
 const hue=floor.hue, alt=floor.alt, blue=shine(hue,.55), flame=shine(alt,.65),white=shine('#dcfaff',.26)
 const belt=skin(paint(256,({c,rect})=>{
  rect('#101626',0,0,256,256);c.transform(1,0,-.45,1,0,0)
  for(let i=-2;i<10;i++)rect('#f5ae1f',i*64,0,32,256)
 }))
 const banks=new Map(), dummy=new T.Object3D(),base=new T.Object3D()
 const mesh=(geo,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,lit=false)=>{
  const mat=basic(c,lit);let key=geo.id+','+mat.id
  if(!banks.has(key))banks.set(key,{geo,mat,list:[]})
  dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);dummy.updateMatrix()
  banks.get(key).list.push({key:Math.round(base.position.x/step)+11*Math.round(base.position.z/step),matrix:new T.Matrix4().multiplyMatrices(base.matrix,dummy.matrix)})
 }
 const box=(...args)=>mesh(geometry,...args), sticker=(c,x,y,z,w,h,a=0,b=0,r=0)=>mesh(plane,c,x,y,z,w,h,1,a,b,r,true)
 const lit=(c,x,y,z,w,h,d,r=0)=>mesh(geometry,c,x,y,z,w,h,d,0,0,r,true)
 const tube=(c,x,y,z,r,len,a=0,b=0)=>mesh(pipe,c,x,y,z,r,len,r,a,0,b)
 const tile=(x,y,d=0)=>{base.position.set(x*step,0,y*step);base.rotation.y=-d*q;base.updateMatrix()}
 let dark='#101628',mid='#29364c',trim='#53667a',edge='#3a5064',iron='#172337'
 function wall(which){
  sticker(sides[which],0,2.2,-2.401,4.81,4.42)
  box(dark,0,3.89,-2.22,4.8,.82,.42)
  box(mid,0,3.53,-2.1,4.8,.16,.33)
  box(iron,0,.28,-2.17,4.8,.55,.47)
  box(edge,0,.55,-2.12,4.8,.09,.46)
  for(let j=0;j<3;j++)tube(j===0?'#81503c':trim,0,3.76+.185*j,-1.94,.08,4.8,0,q)
  for(let s of [-1,1]){
   let a=s*1.94
   box(dark,a,2.1,-2.03,.6,4.1,.68)
   for(let y of [.42,3.63])box(edge,a,y,-1.89,.73,.83,.72)
   box(mid,a,1.95,-1.72,.46,2.43,.22)
   box(iron,a,1.95,-1.54,.38,2.19,.18)
   lit(hue,a,1.98,-1.435,.088,1.97,.04)
   lit('#edffff',a,1.98,-1.413,.048,1.9,.015)
   sticker(blue,a,1.98,-1.4,1.14,3.2)
   sticker(blue,a,1.98,-1.393,.52,2.41)
   for(let y of [1.26,2.72])box(dark,a,y,-1.4,.26,.057,.06)
   for(let y of [.74,3.28])sticker(belt,a,y,-1.51,.66,.15)
   tube(trim,s*2.3,1.98,-1.92,.082,3.82)
   for(let k=0;k<3;k++)box(trim,a,3.71+k*.145,-1.48,.52,.063,.13)
   box(edge,s*1.53,3.42,-1.7,.48,1.85,.5,0,0,s*.74)
   box(dark,s*1.43,3.46,-1.409,.23,1.26,.084,0,0,s*.74)
   lit(hue,s*1.43,3.46,-1.36,.059,1,.03,s*.74)
   sticker(blue,s*1.43,3.46,-1.33,.64,1.68,0,0,s*.74)
   box(mid,s*.96,.4,-1.91,1.1,.55,.15)
   for(let j=0;j<2;j++)lit(alt,s*(.74+j*.35),.5,-1.816,.29,.05,.028)
   sticker(flame,s*.91,.5,-1.795,1.94,.69)
   sticker(flame,s*.91,.014,-1.46,1.4,1.95,-q)
   sticker(blue,a,.012,-1.39,.71,2.3,-q)
   for(let y of [3.7,4.03])box(iron,s*.79,y,-1.94,.13,.35,.35)
  }
  box(dark,0,3.285,-2.21,2.15,.24,.45);lit('#dffaff',0,3.28,-1.975,1.88,.075,.04)
  sticker(blue,0,3.28,-1.937,3.5,.67)
  box(mid,0,.27,-1.86,3.31,.48,.33)
  sticker(belt,0,.31,-1.68,2.86,.13)
  box(dark,0,.07,-1.78,3.6,.12,.42)
 }
 function deck(side){
  sticker(ground,0,0,0,4.808,4.808,-q,0,side*q)
  box(dark,0,4.49,0,4.82,.16,4.82)
  box(iron,0,4.34,0,2.22,.19,4.72)
  for(let s of [-1,1]){
   let z=s*1.12
   box(mid,0,4.19,z,1.95,.23,.55)
   box(dark,0,4.06,z,1.88,.1,.48)
   lit('#dfffff',0,3.99,z,1.71,.06,.26)
   sticker(blue,0,3.94,z,3.9,1.72,q)
   sticker(white,0,3.95,z,2.5,1,q)
   for(let i=0;i<3;i++)tube(i===1?'#955434':edge,s*(1.17+i*.215),4.12,0,.087,4.81,q)
   box(mid,s*.91,4.17,0,.076,.17,4.8)
   for(let y of [-1.99,-.39,.39,1.99])box(mid,s*1.43,4.08,y,.86,.29,.105)
   for(let j=0;j<5;j++)box(mid,0,4.19,.16*j-.32,1.48,.102,.052)
  }
  for(let z of [-2.23,2.23])box(mid,0,4.04,z,3.65,.19,.25)
 }
 const walkable=(x,y)=>floor.map[y]?.[x]&&floor.map[y][x]!=='#'
 function item(x,y,v){
  let group=new T.Group();let cyan=v==='C'?'#ffbe19':v==='+'?'#33ffc7':hue
  const b=(col,x,y,z,w,h,d,lit=false)=>{let m=new T.Mesh(geometry,basic(col,lit));group.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);return m}
  b(iron,0,.33,0,1.3,.66,1.3);b(mid,0,.65,0,1.5,.15,1.5);b(cyan,0,.53,0,1.34,.047,1.34,true)
  let floating=new T.Group();group.add(floating)
  for(let d=0;d<4;d++){
   const shape=new T.Group()
   if(v==='+'){shape.add(b(cyan,0,0,0,.2,.85,.14,true),b(cyan,0,0,0,.85,.2,.14,true))}
   if(v==='C'){shape.add(b(cyan,0,0,0,.57,.57,.16,true),b(dark,0,0,.11,.33,.33,.1),b(cyan,0,0,.18,.14,.14,.05,true));shape.rotation.z=q/2}
   if(v==='>')for(let j of [-1,1])for(let l of [-1,1]){let arrow=b(cyan,j*.21,l*.21,0,.56,.15,.12,true);arrow.rotation.z=j*.62;shape.add(arrow)}
   shape.rotation.y=d*q;shape.translateZ(.42);floating.add(shape)
  }
  const aura=new T.Sprite(shine(cyan,.45));aura.scale.set(2.64,2.64,1);group.add(aura);aura.position.y=1.6
  group.position.set(x*step,0,y*step);root.add(group)
  items.push({x,y,group,floating})
 }
 for(let [y,row] of floor.map.entries())for(let [x,v] of Array.from(row).entries()){
  if(v==='#')continue
  let sideways=!walkable(x,y-1)&&!walkable(x,y+1)
  tile(x,y);deck(+sideways)
  for(let [d,[dx,dy]] of dirs.entries())if(!walkable(x+dx,y+dy)){
   tile(x,y,d);wall(x===5&&y===7?(d===3?0:1):(x+y+d)%3)
  }
  if('C+>'.includes(v))item(x,y,v)
 }
 for(const batch of banks.values()){
  let m=new T.InstancedMesh(batch.geo,batch.mat,batch.list.length)
  batch.mesh=m;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(m)
 }
 let previous=-1
 // Only change instance buffers on a grid step. Include all angles through junctions.
 function updateVisibility(x,y){
  const current=x+11*y
  if(current===previous)return
  const visible=new Set()
  for(let origin of [current,previous]){
   if(origin<0)continue
   const cx=origin%11,cy=Math.floor(origin/11)
   for(let i=0;i<180;i++){
    let a=i*PI/90,dx=cos(a),dy=sin(a)
    for(let n=0;n<=24;n++){
     let tx=Math.round(cx+n*dx*.21),ty=Math.round(cy+n*dy*.21)
     if(!walkable(tx,ty))break
     visible.add(tx+11*ty)
    }
   }
  }
  for(let {mesh,list} of banks.values()){
   let count=0
   for(let part of list)if(visible.has(part.key))mesh.setMatrixAt(count++,part.matrix)
   mesh.count=count;mesh.instanceMatrix.needsUpdate=true
  }
  previous=current
 }
 return {root,update(p,t){updateVisibility(p.x,p.y);items.forEach(({x,y,group,floating})=>{
  group.visible=!p.done[posKey(p,x,y)]
  floating.position.y=1.6+sin(t*2)*.08;floating.rotation.y=t*.63
 })},dispose(){root.traverse(m=>{if(m.isInstancedMesh)m.dispose()});[...all,...mats.values()].forEach(m=>{m.map?.dispose();m.dispose()})}}
}
export const shadowMap=()=>paint(128,({glow})=>glow(64,64,64,64,'#000000'))
