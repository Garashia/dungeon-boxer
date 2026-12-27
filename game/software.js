// CPU rasterizer for browsers without WebGL 2. Uses the same scene graph, poses,
// normals and projection matrices as the GPU renderer. No network assets.
import * as T from 'three'
const {min,max,floor,ceil,sqrt}=Math
const clip=v=>max(0,min(1,v))
const gamma=x=>min(255,255*sqrt(max(0,x)))
const rgb=(a,b,c)=>0xff000000|a|b<<8|c<<16
export function software(canvas){
 const ctx=canvas.getContext('2d',{alpha:false})
 let W,H,dpr=1,img,pixels,zbuf,focal,sceneFog=[0,0,0],current=null,staticZ,staticRGB,staticView=''
 const inst=new T.Matrix4(),mv=new T.Matrix4(),normal=new T.Matrix3(),combined=new T.Matrix4()
 const texels=new WeakMap()
 let geometryBuffer=new Float32Array(8192)
 function setSize(w,h){
  const k=min(dpr,Math.sqrt(690000/(w*h)),1.35)
  canvas.width=W=roundEven(w*k);canvas.height=H=roundEven(h*k)
  img=ctx.createImageData(W,H)
  pixels=new Uint32Array(img.data.buffer);zbuf=new Float32Array(W*H)
  staticZ=new Float32Array(W*H);staticRGB=new Uint32Array(W*H);staticView=''
 }
 function roundEven(x){return max(2,Math.round(x/2)*2)}
 function texture(m){
  if(!m.map||!m.map.image?.getContext)return null
  const ref=m.map
  if(!texels.has(ref)){
   let {width:w,height:h}=ref.image
   texels.set(ref,{w,h,rgba:ref.image.getContext('2d').getImageData(0,0,w,h).data})
  }
  return texels.get(ref)
 }
 // Eight floats per vertex: camera XYZ, lit RGB, UV. Intersect the near
 // plane in camera space before perspective division, even on the floor tile.
 const near=.055,edgeA=new Float32Array(8),edgeB=new Float32Array(8)
 function cut(arr,a,b,out){
  const f=(near-arr[a+2])/(arr[b+2]-arr[a+2])
  for(let i=0;i<8;i++)out[i]=arr[a+i]+(arr[b+i]-arr[a+i])*f
  out[2]=near
 }
 let mat,tex,orientation
 function triangle(A,a,B,b,C,c){
  const az=1/A[a+2],bz=1/B[b+2],cz=1/C[c+2]
  const ax=W*.5+focal*A[a]*az,ay=H*.5-focal*A[a+1]*az
  const bx=W*.5+focal*B[b]*bz,by=H*.5-focal*B[b+1]*bz
  const cx=W*.5+focal*C[c]*cz,cy=H*.5-focal*C[c+1]*cz
  const area=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay)
  if(area*orientation>=-.001)return
  let left=max(0,ceil(min(ax,bx,cx))),right=min(W-1,floor(max(ax,bx,cx)))
  let top=max(0,ceil(min(ay,by,cy))),bottom=min(H-1,floor(max(ay,by,cy)))
  if(left>right||top>bottom)return
  const ia=1/area,ua=(by-cy)*ia,va=(cx-bx)*ia,ub=(cy-ay)*ia,vb=(ax-cx)*ia
  const ar=A[a+3],ag=A[a+4],ab=A[a+5],br=B[b+3],bg=B[b+4],bb=B[b+5],cr=C[c+3],cg=C[c+4],cb=C[c+5]
  const su=A[a+6]*az,sv=A[a+7]*az,tu=B[b+6]*bz,tv=B[b+7]*bz,uu=C[c+6]*cz,uv=C[c+7]*cz
  const additive=mat.blending===T.AdditiveBlending
  const opaque=!mat.transparent,opacity=mat.opacity
  const fog=sceneFog
  for(let y=top;y<=bottom;y++){
   let u=(left-cx)*ua+(y-cy)*va,v=(left-cx)*ub+(y-cy)*vb
   let at=y*W+left
   for(let x=left;x<=right;x++,at++,u+=ua,v+=ub){
    if(u<-.000002||v<-.000002||u+v>1.000002)continue
    const w=1-u-v,depth=az*u+bz*v+cz*w
    if(depth<zbuf[at]||depth<.038)continue
    let r=u*ar+v*br+w*cr,g=u*ag+v*bg+w*cg,l=u*ab+v*bb+w*cb,alpha=opacity
    if(tex){
     let tx=min(tex.w-1,max(0,((su*u+tu*v+uu*w)/depth*tex.w)|0))
     let ty=min(tex.h-1,max(0,((1-(sv*u+tv*v+uv*w)/depth)*tex.h)|0))
     let index=4*(ty*tex.w+tx),data=tex.rgba
     r=r*data[index]/255;g=g*data[index+1]/255;l=l*data[index+2]/255
     alpha*=data[index+3]/255
    }
    if(depth<.25){
     const k=clip((1/depth-4)/18)
     r+=(fog[0]-r)*k;g+=(fog[1]-g)*k;l+=(fog[2]-l)*k
    }
    if(!opaque){
     if(alpha<.01)continue
     const old=pixels[at],factor=additive?1:1-alpha
     r=min(255,(old&255)*factor+r*alpha);g=min(255,((old>>8)&255)*factor+g*alpha);l=min(255,((old>>16)&255)*factor+l*alpha)
    }
    pixels[at]=rgb(r,g,l)
    if(opaque)zbuf[at]=depth
   }
  }
 }
 function clipped(a,b,c){
  const arr=geometryBuffer
  // Rotate so A alone is on one side, B and C on the other.
  const A=arr[a+2]<near,B=arr[b+2]<near,C=arr[c+2]<near
  if(A===B&&B===C){if(!A)triangle(arr,a,arr,b,arr,c);return}
  if(A===B){const tmp=c;c=b;b=a;a=tmp}
  else if(A===C){const tmp=a;a=b;b=c;c=tmp}
  cut(arr,a,b,edgeA);cut(arr,a,c,edgeB)
  if(arr[a+2]>=near)triangle(arr,a,edgeA,0,edgeB,0)
  else{
   triangle(edgeA,0,arr,b,arr,c)
   triangle(edgeA,0,arr,c,edgeB,0)
  }
 }
 function mesh(object,world){
  mv.multiplyMatrices(current.matrixWorldInverse,world)
  const m=mv.elements
  if(m[14]>3.7||m[14]<-25||Math.abs(m[12])>5-m[14]*W/(2*focal))return
  const geo=object.geometry,attrs=geo.attributes,n=attrs.position.count
  mat=object.material;tex=texture(mat)
  const source=attrs.position.array,normals=attrs.normal?.array,colors=attrs.color?.array,uvs=attrs.uv?.array
  const light=!mat.isMeshBasicMaterial&&normals,leather=mat.isMeshStandardMaterial&&colors
  const ns=normal.getNormalMatrix(mv).elements
  orientation=mv.determinant()<0?-1:1
  if(n*8>geometryBuffer.length)geometryBuffer=new Float32Array(n*8+4096)
  const a=geometryBuffer,seed=mat.color,E=mat.emissive
  let nearClip=false
  for(let i=0,j=0,h=0;i<n;i++,j+=3,h+=8){
   const x=source[j],y=source[j+1],z=source[j+2]
   a[h]=x*m[0]+y*m[4]+z*m[8]+m[12]
   a[h+1]=x*m[1]+y*m[5]+z*m[9]+m[13]
   a[h+2]=-(x*m[2]+y*m[6]+z*m[10]+m[14])
   if(a[h+2]<near)nearClip=true
   let r=colors?colors[j]:seed.r,g=colors?colors[j+1]:seed.g,b=colors?colors[j+2]:seed.b
   if(light){
    const nx=normals[j],ny=normals[j+1],nz=normals[j+2]
    let X=nx*ns[0]+ny*ns[3]+nz*ns[6],Y=nx*ns[1]+ny*ns[4]+nz*ns[7],Z=nx*ns[2]+ny*ns[5]+nz*ns[8]
    let inv=1/(sqrt(X*X+Y*Y+Z*Z)||1);X*=inv;Y*=inv;Z*=inv
    const key=max(0,.38*X+.77*Y+.51*Z),cyan=max(0,-.69*X+.38*Y-.61*Z),pink=max(0,.62*X+.24*Y-.75*Z)
    const gloss=colors?.23:.028
    let spec=max(0,.214*X+.45*Y+.867*Z)
    spec*=spec;spec*=spec;spec*=spec;spec*=spec;spec*=spec;spec*=gloss
    let rim=max(0,1-Z)*max(0,-X)*.048
    r=r*(.37+.87*key+.82*pink+.09*cyan)+E.r+spec
    g=g*(.42+.74*key+.09*pink+.68*cyan)+E.g+spec*.94+rim
    b=b*(.65+.53*key+.21*pink+cyan)+E.b+spec*.8+rim*1.6
    if(leather&&Z>.8){r+=.015*Y;g+=.003;b+=.004}
   }
   a[h+3]=gamma(r);a[h+4]=gamma(g);a[h+5]=gamma(b)
   if(uvs){a[h+6]=uvs[2*i];a[h+7]=uvs[2*i+1]}
  }
  const idx=geo.index?.array,total=idx?idx.length:n
  for(let i=0;i<total;i+=3){
   const ia=idx?idx[i]*8:i*8,ib=idx?idx[i+1]*8:ia+8,ic=idx?idx[i+2]*8:ia+16
   if(nearClip)clipped(ia,ib,ic)
   else triangle(a,ia,a,ib,a,ic)
  }
 }
 function render(scene,cam){
  scene.updateMatrixWorld();cam.updateMatrixWorld();current=cam;focal=H*.5*cam.projectionMatrix.elements[5]
  const still=[],dynamic=[],transparent=[]
  scene.traverseVisible(o=>{if(o.isMesh)(o.isInstancedMesh?still:o.material.transparent?transparent:dynamic).push(o)})
  if(scene.fog){
   const fog=scene.fog.color
   sceneFog=[gamma(fog.r),gamma(fog.g),gamma(fog.b)]
   const id=scene.id+'|'+cam.matrixWorld.elements.join(',')+'|'+focal+'|'+still[0]?.id
   if(staticView!==id){
    pixels.fill(rgb(...sceneFog));zbuf.fill(0)
    still.sort((a,b)=>+a.material.transparent- +b.material.transparent)
    for(const o of still)for(let i=0;i<o.count;i++){
     o.getMatrixAt(i,inst)
     mesh(o,combined.multiplyMatrices(o.matrixWorld,inst))
    }
    staticRGB.set(pixels);staticZ.set(zbuf);staticView=id
   }else{pixels.set(staticRGB);zbuf.set(staticZ)}
  }
  for(const o of dynamic)mesh(o,o.matrixWorld)
  for(const o of transparent)mesh(o,o.matrixWorld)
  if(!scene.fog)ctx.putImageData(img,0,0)
 }
 return {setSize,setPixelRatio(value){dpr=value},clear(){},clearDepth(){zbuf.fill(0)},render}
}
