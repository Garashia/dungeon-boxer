import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const {sin,cos,PI,pow,abs,sign,exp,max,min} = Math;
const V = (x,y,z) => new T.Vector3(x,y,z);
const power = (x,n) => sign(x) * pow(abs(x),n);
const bell = x => exp(-x*x);

// A continuous rounded cross-section, sampled along the fist, thumb and wrist.
// Sections specify height, width and depth radii, horizontal and depth offsets.
function surface(rows, exponent=.8, deform=null) {
  const last = rows.length - 1;
  function sample(theta, v) {
    const q = min(last-.000001,max(0,v*last)), i = Math.floor(q), u=q-i;
    const lo=rows[max(0,i-1)], a=rows[i], b=rows[i+1], hi=rows[min(last,i+2)];
    function at(j) {
      const r=lo[j]||0,s=a[j]||0,t=b[j]||0,w=hi[j]||0;
      return s + .5*u*(t-r + u*(2*r-5*s+4*t-w + u*(3*s-r-3*t+w)));
    }
    const p = V(at(3) + max(.0002,at(1)) * power(sin(theta),exponent),
      at(0), at(4) + max(.0002,at(2)) * power(cos(theta),exponent));
    if(deform) deform(p,theta,v);
    return p;
  }
  return sample;
}

function pebbles() {
  const size=256, pixels=new Uint8Array(size*size*4);
  let seed=1761;
  function rand() { seed=(1664525*seed+1013904223)>>>0; return seed/4294967296; }
  for (let i=0;i<pixels.length;i+=4) {
    const r = rand(), v=pow(r,.25);
    pixels[i]=v*210; pixels[i+1]=v*166+74; pixels[i+2]=v*225; pixels[i+3]=255;
  }
  const t=new T.DataTexture(pixels,size,size);
  t.generateMipmaps=true;
  t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(2,1);
  t.magFilter=T.LinearFilter; t.minFilter=T.LinearMipmapLinearFilter;
  t.needsUpdate=true;
  return t;
}

function model() {
  const group = new T.Group();
  const grain=pebbles();
  const leather=(color,roughness=.51) => new T.MeshStandardMaterial({
    color, roughness, roughnessMap:grain, bumpMap:grain,bumpScale:.007
  });
  const red=leather(0xd4171e), trim=leather(0x700c1a), berry=leather(0x970d17),
    night=leather(0x141422,.68), black=leather(0x080810,.8), gray=leather(0x39394a,.54),
    gold=leather(0xffb51a,.48), milk=leather(0xfff3d1,.59);
  const cotton = new T.MeshStandardMaterial({color:0xffb790,roughness:.84});
  const stitch = new T.MeshStandardMaterial({color:0xee5643,roughness:.89});

  // Batch the trim and decals by finish and share geometries with the other hand.
  const batches=new Map();
  function add(geometry,material) {
    const finish=material===cotton||material===stitch?cotton:material.roughness>=.65?night:red;
    const c=material.color, colors=new Float32Array(geometry.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3) c.toArray(colors,i);
    geometry.setAttribute('color',new T.BufferAttribute(colors,3));
    if(!batches.has(finish)) batches.set(finish,[]);
    batches.get(finish).push(geometry);
  }
  function wrap(s,mat,n=40,m=26,left=-PI,right=PI,bottom=0,top=1,offset=0) {
    const p=[],uv=[],indices=[];
    for(let j=0;j<=m;j++) for(let i=0;i<=n;i++) {
      const u=i/n,v=j/m;
      const pt=s(left+u*(right-left),bottom+v*(top-bottom));
      p.push(pt.x,pt.y,pt.z+offset); uv.push(u,v);
      if(i && j) {
        const a=p.length/3-1, b=a-1, c=a-n-1,d=c-1;
        indices.push(d,c,b,c,a,b);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);g.computeVertexNormals();
    return add(g,mat);
  }
  // Leather piping and twin rows of topstitch.
  function line(path,mat,r=.012,n=44,dashed=false) {
    if(!dashed) {
      const curve = new T.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>path(i/n)));
      return add(new T.TubeGeometry(curve,n,r,6,false),mat);
    }
    const pts=[],idx=[],uv=[];
    for(let i=0;i<n;i++) {
      const p=path(i/n), q=path((i+.62)/n);
      const d=q.clone().sub(p).normalize(), t=d.clone().cross(V(0,0,1)).normalize(), u=d.clone().cross(t);
      const a=pts.length/3;
      for(const point of [p,q]) for(let k=0;k<4;k++){
        const ang=k*PI/2, b=point.clone().addScaledVector(t,r*cos(ang)).addScaledVector(u,r*sin(ang));
        pts.push(b.x,b.y,b.z);uv.push(0,0);
      }
      for(let k=0;k<4;k++){
        const b=a+k,c=a+(k+1)%4;
        idx.push(b,c,b+4,b+4,c,c+4);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();return add(g,mat);
  }

  const fist=surface([
    [-.05,.10,.08],[-.04,.41,.32],[-.01,.493,.40],
    [.09,.536,.426],[.19,.569,.46],[.31,.60,.496],
    [.47,.65,.531,-.013], [.67,.698,.56,-.022,-.011],
    [.88,.728,.603,-.031,-.028], [1.08,.739,.617,-.025,-.051],
    [1.27,.692,.588,-.015,-.06], [1.412,.586,.481,.001,-.057],
    [1.50,.407,.309,.011,-.057],[1.547,.212,.165,.025,-.052],[1.566,.001,.001,.028,-.05]
  ],.80,(p,a)=>{
    const {x,y}=p;
    // Compressed leather creases at the heel and around the thumb.
    const fold = .024 * bell((y-.19+.08*x+.19*x*x)/.027) * bell((x+.23)/.29)
     + .021 * bell((y-.248+.132*x+.26*x*x)/.027) * bell((x+.39)/.25)
     + .019 * bell((y-.15-.24*x+.04*x*x)/.03) * bell((x-.425)/.18)
     + .037 * bell((y-.39-.4*x)/.056) * bell((x-.58)/.21)
     + .016 * bell((y-.80-.36*x)/.035) * bell((x+.65)/.18)
     + .025 * bell((y-.88-.2*x)/.049) * bell((x+.69)/.13);
    p.z-=fold*cos(a);
    p.x-=fold*sin(a);
    p.y+=.053*x+.012*cos(12*x)*bell((y-1.46)/.23);
  });
  wrap(fist,red,72,68);
  // Joined knuckle cap.
  for(const side of [-1,1]){
    const edge=(u,d=0)=>fist(side*(1.15-.22*sin(u*PI)+.17*u)+d,.115+.83*u);
    line(u=>edge(u),trim,.019,44);
    line(u=>edge(u,-side*.078),stitch,.0055,48,true);
  }
  line(u=>fist(-1.32+2.64*u,.188+.047*u),trim,.018);
  line(u=>fist(-1.29+2.58*u,.214+.047*u),stitch,.005,42,true);

  const thumb=surface([
    [.046,.01,.01,.38,0], [.07,.117,.127,.456,-.012],
    [.18,.195,.178,.548,-.015], [.36,.228,.24,.653,-.022],
    [.53,.214,.259,.748,-.055], [.68,.202,.244,.776,-.128],
    [.82,.18,.214,.747,-.216], [.95,.14,.172,.686,-.275],
    [1.029,.088,.104,.611,-.301],[1.057,.003,.002,.557,-.325]
  ],.86,(p,a)=>{
    const d=bell((p.y-.30-.46*p.x)/.044)*.016;
    p.z-=d*cos(a);p.x-=d*sin(a);
  });
  wrap(thumb,red,32,32);
  line(u=>thumb(.71+.31*u,.12+.774*u),trim,.014);
  line(u=>thumb(.54+.31*u,.12+.774*u),stitch,.005,27,true);

  // Gauntlet and inset compression sleeve.
  const cuff=surface([
    [-.681,.382,.292],[-.672,.478,.366],[-.63,.517,.426],[-.57,.528,.449],
    [-.45,.525,.447],[-.246,.507,.434],[-.141,.515,.431],[-.068,.542,.447],
    [.011,.537,.441],[.082,.503,.412],[.098,.439,.35]
  ],.76);
  wrap(cuff,night);
  wrap(cuff,berry,40,6,-PI,PI,.682,.939,.005);
  for(const v of [.245,.701,.858]) line(u=>cuff(-PI+2*PI*u,v),v>.62?trim:gray,.017);
  line(u=>cuff(-1.47+2.94*u,.645),cotton,.006,39,true);

  // Layered wrist strap and reflective tabs.
  wrap(cuff,black,24,6,-1.22,.73,.291,.616,.013);
  line(u=>cuff(-1.22+u*1.94,.302).add(V(0,0,.013)),gray,.008,24);
  line(u=>cuff(.719,.302+.30*u).add(V(0,0,.013)),gray,.01,12);
  for(let i=0;i<4;i++) {
    wrap((a,v)=>cuff(.43-.145*i+a+.12*(v-.5),.39+.157*v),
      i===0?gold:gray,5,3,-.043,.043,0,1,.021);
  }

  // Printed chevrons, bent with the padding.
  function chevron(z,color,width,thick,depth,s=fist,lift=.006) {
    for(const sign of [-1,1]) {
      wrap((a,v)=>s(a,z+v*thick-abs(a)*depth/width),color,14,4,sign<0?-width:0,sign>0?width:0,0,1,lift);
    }
  }
  chevron(.471,milk,.27,.052,.078);
  chevron(.399,gold,.193,.039,.057);
  wrap(surface([[-10,.645,.58],[-7,.645,.582],[-5,.632,.563],[-3.86,.611,.541],[-2.85,.584,.52],[-1.7,.535,.452],[-1.03,.46,.369],[-.72,.443,.367],[-.53,.392,.352]],.84),black,32,24);
  for(let i=0;i<3;i++) {
    const y=-.746-i*.115;
    wrap(surface([[y-.08,.425,.361],[y-.056,.467,.384],[y,.469,.39],[y+.03,.439,.36]],.86),i===1?gold:gray,28,8);
  }
  for(const [finish, parts] of batches) {
    finish.color.set(0xffffff);
    finish.vertexColors=true;
    group.add(new T.Mesh(mergeGeometries(parts),finish));
  }
  return group;
}

export function createGloves() {
  const root=new T.Group(), left=model(),right=left.clone();
  root.add(left,right);

  // Work in camera space. The target is measured in normalized screen coordinates
  // by the opponent camera. Translate the padded knuckles onto it even on phones.
  const FOV=1.15470054, tip=V(),base=new T.Quaternion(), toward=V(),angles=new T.Euler()
  const aim=V(0,0,1), projected={x:0,y:0}
  function pose(t,s={}) {
    const {aspect=16/9,guard=0,duck=0,walk=0,dodge=0,hit=0,combat=0,swing,pose:q,target,press=0}=s
    const size=min(1.09,pow(aspect*.5625,.64))
    const narrow=max(0,min(1,1.5-aspect))
    for(let i=0;i<2;i++) {
      const side=i*2-1,obj=i?right:left
      const active=swing?.hand===side, other=swing&&!active?q.torso:0
      const push=active?q.thrust:0,wind=active?q.pull:0
      const hook=active&&swing.variant==='hook', upper=active&&swing.variant==='upper'
      const drive=active&&swing.variant==='drive', twist=active?q.roll:0
      const bob=.007*sin(2.3*t+side*.64)+walk*.019*sin(t*10+side*1.57)
      const rest=side*(.322-.049*combat-.140*guard-.057*duck+.008*cos(t*1.9+side)+narrow*(.036+.052*guard))
      const depth=.93+push*(drive?.59:hook?.40:.5)-wind*.095-other*.07
      const x=rest*(1-push)+side*(.056*push+other*.018)
      const y=.538+bob-combat*.11-guard*.133+duck*.072+hit*.038-(swing?.high?.483:.249)*push-other*.049
      obj.position.set(x*aspect*FOV*depth,-y*depth,-depth)
      base.setFromUnitVectors(aim,toward.copy(obj.position).negate().normalize())
      const pitch=-.59+wind*.18-twist*(upper?.035:hook?.21:.32)
      const yaw=side*(.155-.03*dodge+twist*(upper?.42:hook?-.19:drive?-.25:-.06))
      const roll=side*(.416-.30*guard+twist*(hook?.81:upper?-.33:drive?.44:.15)+.022*sin(t*1.8)+other*.14+wind*.11)
      obj.quaternion.setFromEuler(angles.set(pitch,yaw,roll,'ZYX')).premultiply(base)
      const scale=.244*size*(1+.16*combat+.17*push+.07*wind)
      const squeeze=active?press:0
      obj.scale.set(-side*scale*(1+squeeze*.055),scale*(1-squeeze*.087),scale*(1+squeeze*.04))
      if(!active||!target)continue
      tip.set(0,1.28,.195).multiply(obj.scale).applyQuaternion(obj.quaternion).add(obj.position)
      const z=-tip.z,F=FOV*z,blend=min(1,max(0,push))
      const arc=q.curve,exit=q.follow
      // A hook travels across the visor, an uppercut rises from below.
      // The back hand loads to the outside before the shoulder rolls through.
      const across=side*(wind*(hook?.085:.036)+arc*(hook?.19:upper?-.028:.012)-exit*(hook?.104:drive?.062:.019))
      const lift=-wind*(upper?.15:drive?.081:.034)+arc*(hook?.112:upper?-.184:.017)+exit*(upper?.125:drive?.069:.033)
      const dx=(target.x*.5*aspect*F-tip.x)*blend+across*F*min(1,aspect*1.11)
      const dy=(target.y*.5*F-tip.y)*blend+lift*F
      obj.position.x+=dx;obj.position.y+=dy
      projected.x=.5+(tip.x+dx)/(F*aspect)
      projected.y=.5-(tip.y+dy)/F
    }
    return swing?projected:null
  }
  pose(0)
  return {root,pose}
}
