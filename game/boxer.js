import * as T from 'three'
import {buildViper} from './viper.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// Paint, midtone, shadow, trim, optical sensors, glove shell, build.
const liveries = [
  [0xffb310,0xee6506,0x933015,0xffeead,0x27faff,0xff8507,1],
  [0xf83277,0xb41454,0x641439,0xffebd7,0x51fcff,0xe52562,.87],
  [0xebf2fb,0x7893b4,0x2a4159,0x2382ff,0xff5523,0x3687cc,1.13],
  [0x12c9a5,0x098f87,0x133b40,0xc3fe56,0xbbff33,0x0c9e98,.91],
  [0xf12d23,0xb71418,0x66131d,0xffe0a4,0xffb917,0xef2f21,1.06],
  [0xf5ad40,0xb46724,0x733228,0xfff0a6,0xfd3891,0x2b2941,1.1],
  [0xde1764,0x93134e,0x380e35,0xffca60,0xff44bd,0xcb135b,.89],
  [0xf2ede4,0x344057,0x17243e,0xffc025,0x21edff,0xd70930,.98]
]
// Idle rhythms and stances. The lead foot, guard and shoulders share a
// weight transfer so the upper body never drifts off its supporting leg.
const stances=[
  // cadence (rad/s), hip sway, bounce, half-width, crouch, pitch, guard width
  [4.35,.053,.021,.351,   0,   0,    0], // Junk Knuckle
  [7.35,.081,.045,.325,.025,.025,-.025], // Neon Mantis
  [2.64,.021,.012,.411,.077,.038,-.043], // Frost Wall
  [4.92,.146,.029,.367,.038,.026, .021], // Veil Ghost
  [3.78,.075,.029,.391,.097,.096, .043], // Red Ox
  [3.24,.046,.018,.368,.012,  0, -.008], // Crown Zero
  [3.78,.101,.016,.322,.016,-.025,.03], // Velvet Viper
  [5.15,.059,.031,.35, .046,.03,  .007]  // Player
]
const voidBlack=0x080c19, black=0x131b2b, graphite=0x222c40,
      steel=0x415470, chrome=0x90abc1, white=0xfff6e4
const {PI, sin, cos} = Math, half=PI/2, V=(...a)=>new T.Vector3(...a)
const xyz=(...a)=>new T.Euler(...a)
const unitDown=V(0,-1,0)
const both=[-1,1]

// age is zero throughout hitstop. Release each section of the rig in turn,
// then take the strain off the joint smoothly before the next punch.
function impulse(age,peak,end,contact) {
  if(age>=end)return 0
  if(age<peak)return 1-(1-contact)*(1-age/peak)**2
  const u=(age-peak)/(end-peak)
  return 1-u*u*(3-2*u)
}

// Stacked mould sections. The fourth power profile rounds over the knuckles.
function mould(rows,n=20,p=.68) {
  const verts=[],inds=[],power=x=>Math.sign(x)*Math.pow(Math.abs(x),p)
  rows.forEach(([y,rx,rz,cz=0,cx=0],j)=>{
    for(let i=0;i<n;i++){
      const a=i*PI*2/n,k=i+j*n,l=(i+1)%n+j*n
      verts.push(cx+rx*power(sin(a)),y,cz+rz*power(cos(a)))
      if(j) inds.push(k-n,l-n,k,k,l-n,l)
    }
  })
  const end=(rows.length-1)*n
  for(let i=1;i<n-1;i++) inds.push(0,i+1,i,end,end+i,end+i+1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setIndex(inds)
  g.computeVertexNormals()
  return g
}

// Batch the coloured shells and the running lights per joint. The resulting
// rig uses no skinned mesh, imported textures or per-frame geometry updates.
export function createBoxer(id=0) {
  const [paint,mid,shade,trim,eye,glove,build]=liveries[id]||liveries[0]
  const hero=id===5, tank=id===2, swift=id===1||id===3
  const mantis=id===1, ghost=id===3, ox=id===4, viper=id===6, player=id===7
  const [tempo,weave,bounce,stance,squat,pitch,spread]=stances[id]||stances[0]
  const root=new T.Group()
  const finish=new T.MeshPhongMaterial({vertexColors:true,shininess:31,specular:0x384456})
  const glow=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  const buckets=new Map(), matrix=new T.Matrix4(), normMatrix=new T.Matrix3()
  const quat=new T.Quaternion(), unit=V(1,1,1), col=new T.Color(), n=V(),v=V()
  let current
  function joint(name) {
    current=new T.Group()
    current.name=name
    root.add(current)
    buckets.set(current,Array.from({length:2},()=>({pos:[],norm:[],rgb:[],index:[]})))
    return current
  }
  function put(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0) {
    const b=buckets.get(current)[+(c===eye||c===-1)]
    const {position,normal}=g.attributes,offset=b.pos.length/3
    matrix.compose(v.set(x,y,z),quat.setFromEuler(xyz(rx,ry,rz)),unit)
    normMatrix.getNormalMatrix(matrix)
    col.set(c===-1?0xf6ffff:c)
    for(let i=0;i<position.count;i++) {
      v.fromBufferAttribute(position,i).applyMatrix4(matrix)
      n.fromBufferAttribute(normal,i).applyMatrix3(normMatrix).normalize()
      const ao=c===eye||c===-1?1:1+Math.min(0,n.y)*.46+Math.max(0,n.y)*.13
      b.pos.push(v.x,v.y,v.z)
      b.norm.push(n.x,n.y,n.z)
      b.rgb.push(col.r*ao,col.g*ao,col.b*ao)
    }
    if(g.index) for(const i of g.index.array)b.index.push(i+offset)
    else for(let i=0;i<position.count;i++)b.index.push(i+offset)
  }
  function box(c,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0) {
    put(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz)
  }
  function ell(c,x,y,z,w,h,d,rz=0,rx=0,ry=0,n=10) {
    put(new T.SphereGeometry(1,n,Math.ceil(n*.7)).scale(w,h,d),c,x,y,z,rx,ry,rz)
  }
  function cyl(c,x,y,z,r,h,r2=r,rx=0,rz=0,n=10) {
    put(new T.CylinderGeometry(r,r2,h,n),c,x,y,z,rx,0,rz)
  }
  function plate(c,z,depth,a,bevel=0,side=1,rx=0,ry=0) {
    const shape=new T.Shape()
    for(let i=0;i<a.length;i+=2)shape[i?'lineTo':'moveTo'](a[i]*side,a[i+1])
    shape.closePath()
    const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelSegments:1,bevelSize:bevel,bevelThickness:bevel})
    put(g,c,0,0,z,rx,ry,0)
  }
  function vent(x,y,z,w,h,count,angle=0) {
    box(voidBlack,x,y,z,w,h,.016,.006,0,0,angle)
    for(let i=1;i<=count;i++){
      const d=h*(i/(count+1)-.5)
      box(steel,x-d*sin(angle),y+d*cos(angle),z+.009,w*.84,.009,.01,0,-.35,0,angle)
    }
  }
  function bolt(x,y,z,r=.014,c=chrome){
    cyl(black,x,y,z,r*1.32,.008,r*1.32,half,0,8)
    cyl(c,x,y,z+.004,r,.009,r,half,0,6)
  }
  function serial(x,y,z,size,c,num=id+1) {
    for(let k=0;k<2;k++){
      const d=k===0?0:num
      const code=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','abcfg'][d]
      for(const letter of code){
        const i='abcdefg'.indexOf(letter),a=i===0||i===3||i===6
        const dy=[1,.5,-.5,-1,-.5,.5,0][i],dx=[0,.46,.46,0,-.46,-.46,0][i]
        box(c,x+size*(dx+1.51*(k-.5)+dy*.12),y+dy*size,z,
          size*(a?1.14:.32),size*(a?.31:1),.003,0,0,0,a?0:-.12)
      }
    }
  }
  const kit={paint,mid,shade,trim,eye,glove,id,joint,put,box,ell,cyl,plate,vent,bolt,serial}
  const {waist,trunk,head,limbs,crest,optic}=viper?buildViper({...kit,mould}):
    buildClassic({...kit,hero,tank,swift,ghost,player})
  for (const [node,parts] of buckets) {
    parts.forEach(({pos,norm,rgb,index},i)=>{
      if(!pos.length)return
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
      g.setIndex(index)
      const mesh=new T.Mesh(g,i?glow:node.name.startsWith('Glove')?finish.clone():finish)
      mesh.castShadow=!i
      node.add(mesh)
    })
  }
  if(crest)head.add(crest)
  if(optic)head.add(optic)
  buckets.clear()
  const visor=head.children[0].material=finish.clone()
  const armor=trunk.children[0].material=finish.clone()

  // Rig in root coordinates. Paired segments meet exactly at their anchors.
  const d=V(),p=V(),knee=V(),ankle=V(),elbow=V(),wrist=V(),hip=V()
  function bone(node,a,b) {
    node.position.copy(a)
    d.subVectors(b,a)
    node.scale.set(build,2*d.length(),build)
    node.quaternion.setFromUnitVectors(unitDown,d.normalize())
  }
  // The forward points on the visor, rib plate and glove move with the
  // joints. Keep coordinates local to root, including for a rotated boxer.
  let busyHand=0
  const guardHand=hand=>hand===busyHand?-hand:hand
  function knuckles(hand,out=V()){
    const fist=limbs[hand===1?1:0].fist
    return out.set(0,.256,-.021).multiply(fist.scale).applyQuaternion(fist.quaternion).add(fist.position)
  }
  function target(high,hand,blocked,out=V()){
    let joint
    if(blocked){
      joint=limbs[guardHand(hand)===1?1:0].fist
      out.set(0,.064,viper?.221:.232)
    }else if(high){
      joint=head
      out.set(hand*.075,-.076,viper?.252:tank||swift?.308:.277)
    }else{
      joint=trunk
      out.set(hand*.071,.248,viper?.166:.248)
    }
    return out.multiply(joint.scale).applyQuaternion(joint.quaternion).add(joint.position)
  }
  function pose(t=0,{side=1,wind=0,strike=0,hit=0,down=0,guard=0,high=true,stun=0,impact,reduce=false,
      active=false,late=false,fakeDip=0,breakPose=0,line='cross',passed=false,aimY,cinematic=false}={}){
    // The back hits the floor 90% through the 800 ms fall, then settles.
    // Keep that timing with reduced motion, but omit the rebound.
    if(down>0&&!reduce){
      const fall=Math.max(0,(down-.05)/.85)
      down=fall<1 ? fall*fall : 1-.038*sin(PI*Math.min(1,(fall-1)/.115))**2
    }else if(reduce)down=Math.min(1,down/.9)
    const rush=line==='rush', sweep=line==='hook', rise=line==='upper'
    const phase=hero&&late
    const live=active||player||viper
    const stagger=breakPose*(1-down)
    stun*=(1-stagger)*(1-down)
    const step=t*(live?tempo:4.35)+.8*(player?6:id)
    const posture=live?(1-down)*(1-stun)*(1-stagger):0
    const idle=(1-down)*(1-stun)*(1-strike)*(1-stagger)*(reduce?.2:1)
    // Both arms uncoil toward centre just before a feint changes side.
    // The pause is in the knees and shoulder line, not a colour change.
    const hitch=fakeDip*(1-strike)
    const pull=wind*(1-strike)*(1-hitch)
    const float=posture*(1-strike)*(1-pull)
    // In profile an elbow can mask contact entirely. The defender covers
    // the other level while the near-side arm falls away from the blow.
    const exposed=cinematic?(1-down)*(1-stagger):0
    const headShot=impact?.high??!high
    const miss=passed?strike*(reduce?.36:1):0
    const turn=sweep?.82:rise?.46:rush?.36:.66
    const coil=sweep?.67:rise?.43:rush?.32:ghost?.67:.48
    const bend=rise?.19:rush?.156:sweep?.076:.052
    const lunge=rush?.363:rise?.263:sweep?.19:.256
    const wide=sweep?.346:rise?.213:rush?.128:.23
    const guardTilt=viper?-.092:mantis?.22:tank?-.1:ghost?.14:ox?.195:phase?.23:0
    const switchStep=phase?sin(step*2.13):ghost?sin(step*.82):0
    busyHand=pull>.18||strike>.05?side:0
    const blocked=impact?.kind==='block'&&!impact.ko
    const face=impact?.high??true, hand=impact?.hand??-side
    const hook=impact?.variant==='hook', upper=impact?.variant==='upper'
    const age=(impact?.age??0)*(swift?1.1:tank?.9:1)*(impact?.ko?.58:1)
    const strength=impact?.ko?1.28:(impact?.weight??1)
    const weight=(reduce?.46:1)*(tank?.81:swift?1.05:1)*(1-down)*(1-.55*strike)
    const push=blocked?0:weight*strength
    const deflect=blocked?.58*weight*impulse(age,.036,.16,.44):0
    // A head shot snaps the head before the shoulders follow. A body
    // shot drives the pelvis back and folds the torso over the ribs.
    const snap=push*(impact?impulse(age,face?.048:.102,.242,face?.24:.04):hit)
    // A light jab mostly turns the helmet. The body and hanging arms start
    // moving appreciably as punch weight rises.
    const core=push*Math.min(1.1,.18+.95*strength)*(impact?impulse(age,face?.089:.058,.274,face?.07:.19):hit)
    const arms=push*Math.min(1.1,strength)*(impact?impulse(age,.115,.286,.025):hit)
    const twist=-hand*(hook?1.55:upper?.62:1)
    const flare=(reduce?.22:1)*(impact?Math.max(0,1-age/.105):hit)
    const heatHit=blocked?0:flare*Math.min(1.12,.18+.82*strength)
    const sway=(live?weave:.053)*sin(step)*idle+.067*switchStep*float*(reduce?0:1)
    const bob=(live?bounce:.021)*cos(step*2+.2)*idle
    // Allow for the depth of each model's backpack when lying on its back.
    const drop=(viper?.674:.69-.39*(build-1))*down
    const shift=side*((ghost?.287:ox?.196:.136)*pull-(sweep?.231:.137)*strike-.19*stagger-.135*miss)+twist*core*(face?.113:.067)
    const viperLift=viper?.133*(1-down):0
    const poise=viper?float*idle:0
    const h=1+viperLift+bob-(squat+(phase?.062:0))*posture-bend*pull-.079*hitch-(high?(rise?-.041:.029):.111)*strike
      +core*(face?(upper?.059:.013):-.112)-.14*stun-.191*stagger-.076*miss-drop
    const stepZ=(lunge+(phase?.061:0))*strike+.103*miss-(tank?.168:.105)*pull-.128*hitch-.136*stagger
      -core*(face?.152:.228)-.035*deflect-.39*down
    waist.position.set(sway+shift*.41,h,stepZ*.61)
    waist.rotation.set(-down*.35,-.21-.16*poise+side*(.43*coil*pull-.51*turn*strike)+.085*twist*core,-.085*shift-.098*side*stagger+poise*(.092*sin(step-.32)-.059))
    waist.scale.set(build,1,build)
    trunk.position.copy(waist.position)
    trunk.position.y+=.15-viperLift*.54
    trunk.rotation.set(.097+pitch*posture+stun*.18+core*(face?-.302:.25)-1.78*down
      +strike*(high?(rush?.122:rise?-.054:.022):.17)+.138*miss+.074*hitch-.186*stagger,
      -.146*(1-strike)*(1-down)+.087*sin(step)*idle+side*(coil*pull-turn*strike-.18*stagger-.19*miss)+twist*core*.17,
      -.45*sway-.085*poise*sin(step-.32)-shift*.71+stun*.075+side*(.085*stagger+.051*miss))
    trunk.scale.set(build,1,build)
    function anchor(dst,x,y,z) {
      return dst.set(x*build,y,z*build).applyQuaternion(trunk.quaternion).add(trunk.position)
    }
    anchor(head.position,0,viper?.975:player?1.047:1.021,viper?.045:.094)
    head.rotation.set(.042+snap*(face?(upper?-.59:-.42):.365)-1.52*down+.375*stun+.023*cos(step*2)*idle
      +.094*hitch+.118*miss-.143*stagger+pitch*posture,
      -.068-.065*sin(step)*idle+side*(.11*pull-.169*strike-.24*stagger)+twist*snap*(face?.43:.15),
      -.1*sway+poise*(.089+.056*sin(step+.86))+.23*stun-.196*twist*snap+.295*side*stagger)
    // The scanner moves on its own clock so it cannot give away a feint.
    if(optic)optic.position.x=reduce?0:.038*idle*(1-wind)*Math.tanh(3*sin(t*2.6))
    if(crest){
      // The counterweighted fan trails the head and folds sideways on a fall.
      crest.rotation.set(.09*sin(step-.93)*poise+.19*pull-.16*strike-.24*snap,
        .087*sin(step-.6)*poise+.19*side*pull-.35*side*strike+.34*twist*snap-.56*down,
        -.123*cos(step-.57)*poise-.095*side*pull+.2*side*strike+.19*twist*snap)
    }
    finish.emissive.setRGB(.122*heatHit+.035*pull,.038*heatHit,.014*heatHit)
    const local=face?visor:armor, remote=face?armor:visor
    local.emissive.setRGB(.76*heatHit+.035*pull,.31*heatHit,.076*heatHit)
    remote.emissive.copy(finish.emissive)
    glow.color.setScalar((1-.86*down)*(1+(phase?.62:0)))
    for(const {s,shoulder,upper,fore,fist,thigh,shin,boot} of limbs) {
      const jab=side===s?strike:0,load=side===s?pull:0
      const block=Math.max(0,guard)*(1-jab)*(1-stagger)
      const low=Math.max(0,-guard)*(1-jab)*(1-stagger)
      const heat=(.75+(reduce?0:.14*sin(t*11)))*load
      const catches=blocked&&s===guardHand(hand)
      const brace=catches?deflect:0, spark=catches?flare:0
      fist.children[0].material.emissive.setRGB(.108*heatHit+.69*heat+.081*spark,.03*heatHit+.068*heat+.41*spark,.012*heatHit+.008*heat+.63*spark)
      const right=swift||viper?s===-1:s===1
      const lift=high?(sweep?.126:.149):-.089
      const shoulderPos=anchor(shoulder.position,s*(viper?.457:swift?.526:.563),
        (viper?.647:.651)+(player?-.066:rise?.04:.101)*jab+lift*load-.062*hitch-.036*stagger+(headShot?-.064:.045)*exposed,.02+.1*jab)
      shoulder.quaternion.copy(trunk.quaternion)
      shoulder.rotateZ(s*(.065+(sweep?.59:rise?-.12:.35)*load+.15*jab+.241*stagger))
      shoulder.scale.setScalar(build)
      const speed=step+(right?0:PI+.32)
      // The rear fist protects the opposite cheek during a swing. Open
      // both arms on a break so the core and face stay available to hit.
      const cover=side===s?0:(pull*.67+strike)*(1-stagger)
      const stanceHeight=viper?(right?-.041:-.154):mantis?(right?.011:-.059):tank?-.005:ghost?s*.063*switchStep:ox?-.039:phase?-.06:player?-.046:0
      // Keep Viper's gloves clear of the deeper chest during the initial
      // wind-up and the torso twist. The punch endpoints remain shared.
      const clearance=viper?.116+.045*load+.075*(core+exposed):0
      const reach=viper?(right?.646:.637)+.09*core+.12*brace:right?.636:.509
      const x=(right?.394:.42)*build-.113*block-.109*low+wide*load+arms*(face?.159:.057)+.231*stun
        +.041*sin(speed)*idle-.042*brace+(spread+(phase?.049:0))*float-.077*cover+.319*stagger
        +(mantis||tank?.074:.029)*block+.174*exposed+clearance
      const y=(right?.819:.751)-viperLift*.82+.128*block-.313*low+load*(high?(rise?-.15:.342):-.239)-arms*(face?.172:.116)
        -.413*stun+.049*sin(speed+.82)*idle+.041*brace+stanceHeight*float+(player?(high?-.161:.042):.105)*cover
        -.077*hitch-(side===s?.436:.22)*stagger+(headShot?-.276:.154)*exposed
      const z=reach+.071*block-.042*low-(rush?.174:.319)*load-.145*stun+.042*sin(speed)*idle
        -.1*brace+(player?-.104:.081)*cover-(side===s?.03:.197)*stagger+float*(mantis&&right?.1:ghost?.105*switchStep*s:0)
        -(headShot?.491:.261)*exposed
      fist.rotation.set(-.24+(rise?1.144:1.69)*jab+.16*block+(rise?-.52:.54)*load+.64*down-.18*brace-.39*stagger,
        s*(.18-.32*block-.23*jab+.27*load+guardTilt*float),
        s*(.272+.37*low-.51*load+(sweep?.54:-.36)*jab-.615*stun-.81*down-.91*stagger+guardTilt*float))
      fist.scale.setScalar(build*(.95+.06*jab)*(player?1.09:1))
      fist.position.set(waist.position.x+s*x,h+y,stepZ+z)
      const arc=4*jab*(1-jab)
      if(jab>0){
        // Aim the striking surface, rather than the centre of the glove.
        // A hook sweeps laterally, an uppercut comes from below, and a
        // rush gains reach from foot and shoulder extension.
        d.set(0,.256,-.021).multiply(fist.scale).applyQuaternion(fist.quaternion)
        const goal=player?(aimY??(high?2.09:1.39)):(high?1.846:1.374)
        p.set(s*(.054+.162*miss),goal,player?1.64:1.897+.183*miss)
        fist.position.lerp(p.sub(d),jab)
        fist.position.x+=s*(sweep?.369:rise?.062:rush?.029:.076)*arc
        fist.position.y+=(rise?-.31:sweep?.12:rush?-.082:.036)*arc
        fist.position.z+=(rise?.114:sweep?.157:.053)*arc
      }
      fist.position.lerp(p.set(s*1.15,(player?.38:.35)*build,-.74),down)
      wrist.set(0,-.25*build,0).applyQuaternion(fist.quaternion).add(fist.position)
      elbow.set(waist.position.x+s*((viper?.587:.642)*build+(sweep?.257:.141)*load+.17*stun-(viper?0:.11)*block-.156*low+.21*stagger),
        h+.27-viperLift*.72+load*(sweep?.385:high?.214:-.054)+.076*block-.182*stun-.17*low-.162*stagger+(headShot?-.061:.286)*exposed,
        stepZ+(right?.237:.103)-.227*load-.301*exposed)
        .lerp(p.lerpVectors(shoulderPos,wrist,.51).add(d.set((sweep?.328:.142)*s,rise?-.259:.003,-.058)),jab)
        .lerp(p.set(s*.818,.223,-.88),down)
      bone(upper,shoulderPos,elbow)
      bone(fore,wrist,elbow)
      hip.set(s*(viper?.169:.173)*build,-.044,.018).applyQuaternion(waist.quaternion).add(waist.position)
      const toe=posture*(reduce?0:1)*Math.max(0,sin(speed+.7))**3
      const drive=side===s?strike:0
      boot.position.set(s*(live?stance:.351)*build+s*.054*toe,(mantis?.046:.018)*toe,
        (right?.282:-.317)+(rush?.236:.107)*drive+.066*toe+(side===s?.109:-.069)*stagger)
      boot.rotation.set(0,(right?.079:-.58)-s*.19*drive,0)
      ankle.copy(boot.position)
      ankle.y+=viper?.184:.16
      knee.lerpVectors(ankle,hip,.51)
      knee.x+=s*((viper?.009:.074)+.053*pull+.039*stun)
      knee.z+=(viper?(right?.152:.106):(right?.214:.161))+.053*pull+.033*stun-.055*down+.168*stagger+.055*hitch+.071*posture*squat
      knee.y+=.35*down-(side===s?.194:.036)*stagger
      bone(thigh,hip,knee)
      bone(shin,knee,ankle)
    }
  }
  pose(0)
  return {root,pose,target,knuckles}
}

function buildClassic({paint,mid,shade,trim,eye,glove,id,joint,put,box,ell,cyl,plate,vent,bolt,serial,
    hero,tank,swift,ghost,player}){
  const waist=joint('Hip')
  cyl(graphite,0,.055,0,.221,.205,.245)
  box(black,0,-.015,0,.515,.204,.35,.054)
  box(steel,0,.072,0,.552,.098,.355,.034)
  for(const s of both) {
    plate(mid,.13,.066,[.126,.002,.255,.02,.276,-.061,.2,-.133,.119,-.081],.012,s)
    box(black,s*.194,.071,.18,.12,.068,.028,.008)
    box(eye,s*.194,.071,.2,.069,.014,.006)
  }
  plate(graphite,.16,.05,[-.125,.032,.125,.032,.08,-.132,0,-.159,-.08,-.132],.01)
  box(paint,0,.064,.196,.22,.119,.063,.018)
  box(black,0,.064,.225,.184,.084,.016,.007)
  serial(0,.064,.235,.026,trim,player?0:id+1)
  // Rib stack and chest. Y measured from the lumbar pivot, 1.15 m.
  const trunk=joint('Thorax')
  cyl(voidBlack,0,.279,0,.3,.685,.19)
  for(let i=0;i<3;i++){
    const y=i*.108+.018,x=.139+.02*i,z=.201+i*.009
    cyl(i===1?steel:graphite,0,y,-.022,.205+i*.029,.078,.205+i*.019)
    plate(i===2?steel:graphite,z-.062,.083,[-x,y+.052,x,y+.052,x*.77,y-.008,0,y-.038,-x*.77,y-.008],.008)
    plate(black,z+.03,.003,[-x*.71,y+.033,x*.71,y+.033,0,y+.002])
    for(const s of both) {
      cyl(chrome,s*(.208+i*.022),y,.071,.034,.15,.034,.06,-s*.2)
      box(i===2?mid:shade,s*(x+.045),y+.01,.15,.107,.096,.104,.015,.2,s*.33,s*.27)
      box(paint,s*(x+.048),y+.032,.208,.09,.015,.012,0,0,s*.33,s*.27)
    }
  }
  box(black,0,.503,-.035,.791,.475,.42,.112)
  box(graphite,0,.612,.041,.87,.295,.422,.079)
  cyl(black,0,.777,.007,.174,.203,.19)
  cyl(steel,0,.775,.007,.201,.046,.22)
  for(const s of both) {
    box(steel,s*.25,.595,-.246,.213,.482,.15,.037,-.25,0,-s*.18)
    const shape=[.068,.675,.257,.74,.404,.698,.42,.556,.323,.403,.173,.393,.056,.474]
    plate(shade,.126,.106,shape,.033,s,0,s*.22)
    plate(hero?graphite:paint,.19,.099,shape,.023,s,0,s*.22)
    plate(hero?paint:mid,.283,.028,[.133,.445,.319,.465,.397,.553,.323,.403,.173,.393],.009,s,0,s*.22)
    plate(hero?mid:trim,.316,.002,[.104,.63,.27,.694,.339,.669,.255,.669,.116,.605],0,s,0,s*.22)
    box(black,s*.256,.709,.138,.352,.077,.229,.02,.12,s*.23,s*.18)
    box(steel,s*.248,.756,.114,.279,.024,.199,.01,.12,s*.23,s*.18)
    box(black,s*.324,.537,.251,.163,.051,.036,.006,0,s*.22,s*.27)
    box(eye,s*.327,.538,.27,.119,.012,.01,0,0,s*.22,s*.27)
    for(let j=0;j<3;j++){
      box(graphite,s*(.22+.043*j),.352+.019*j,.197,.015,.092,.041,0,.07,s*.12,-s*.41)
    }
    bolt(s*.17,.514,.294,.011)
    if(id===4||hero) {
      plate(hero?paint:black,-.211,.104,[.243,.61,.338,.598,.474,.89,.37,.836],.008,s)
    }
    if(player){
      plate(trim,.32,.012,[.116,.564,.354,.704,.34,.638,.116,.52],.004,s,0,s*.22)
      plate(glove,.313,.007,[.135,.458,.3,.474,.323,.498,.135,.492],.002,s,0,s*.22)
    }
  }
  plate(black,.23,.074,[-.102,.684,.102,.684,.129,.465,0,.304,-.129,.465],.014)
  cyl(steel,0,.503,.319,.116,.057,.12,half,0,8)
  cyl(chrome,0,.503,.351,.107,.016,.111,half,0,8)
  cyl(voidBlack,0,.503,.363,.092,.016,.096,half,0,8)
  cyl(eye,0,.503,.373,.069,.009,.071,half,0,8)
  cyl(black,0,.503,.38,.048,.008,.048,half,0,8)
  plate(eye,.387,.002,[-.032,.52,.035,.52,0,.478])
  for(const s of both)bolt(s*.075,.648,.32,.011)
  box(eye,0,.644,.32,.061,.018,.006)
  // Visor and mask
  const head=joint('Pilot')
  const shell=hero||player?black:paint
  box(black,0,0,0,.419,.418,.374,.099)
  box(shade,0,.065,.011,.421,.284,.367,.091)
  put(mould([[-.022,.23,.209],[.086,.226,.207],[.168,.206,.178],[.209,.154,.14],[.229,.074,.09]],12,.62),shell)
  plate(voidBlack,.175,.056,[-.21,.069,-.16,.102,.16,.102,.21,.069,.186,-.051,.123,-.122,-.123,-.122,-.186,-.051],.018)
  for(const s of both){
    cyl(black,s*.209,-.016,0,.137,.085,.127,0,half)
    cyl(mid,s*.246,-.016,0,.118,.053,.118,0,half)
    cyl(steel,s*.275,-.016,0,.069,.016,.069,0,half)
    cyl(eye,s*.283,-.016,0,.044,.016,.044,0,half)
    plate(mid,.218,.03,[.112,-.072,.21,-.019,.21,-.092,.136,-.185,.083,-.17],.01,s)
    plate(shell,.228,.031,[.014,.017,.2,.089,.17,.135,.043,.14],.009,s)
    plate(trim,.267,.003,[.036,.03,.193,.094,.156,.096,.042,.058],0,s)
    if(!tank&&!ghost&&!player){
      plate(eye,.252,.002,[.007,-.003,.184,.061,.15,.002,.034,-.044,.007,-.041],0,s)
      plate(-1,.255,.001,[.024,-.011,.14,.035,.102,.006,.023,-.028],0,s)
    }
    bolt(s*.172,-.082,.27,.012)
    if(player){
      // Low racing helmet, one cyan visor, and a gold stripe over each ear.
      plate(paint,.08,.134,[.031,.137,.192,.083,.221,.149,.141,.226,.032,.25],.01,s)
      plate(trim,.192,.045,[.044,.154,.204,.106,.191,.151,.045,.209],.005,s)
      plate(paint,.213,.075,[.088,-.105,.195,-.049,.222,-.088,.157,-.196,.05,-.22],.008,s)
      cyl(paint,s*.291,-.003,-.011,.103,.034,.096,0,half,12)
      cyl(trim,s*.312,-.003,-.011,.081,.015,.081,0,half,12)
      cyl(black,s*.322,-.003,-.011,.057,.01,.057,0,half,12)
      cyl(eye,s*.331,-.003,-.011,.032,.008,.032,0,half,12)
    } else if(id===0) {
      plate(paint,.17,.025,[.041,.14,.16,.14,.151,.191,.041,.204],.006,s)
      for(let i=0;i<3;i++)box(black,s*(.071+i*.029),.172,.204,.017,.029,.004,0,0,0,-s*.4)
    } else if(id===1) {
      plate(mid,.025,.073,[.153,.03,.217,-.044,.379,.227,.297,.205],.012,s)
      plate(paint,.108,.016,[.198,.006,.352,.21,.27,.165],.005,s)
      plate(eye,.126,.012,[.221,.052,.313,.169,.286,.157],0,s)
      plate(shade,.166,.061,[.082,-.036,.215,.015,.119,-.22],.007,s)
      plate(paint,.278,.022,[.089,-.062,.208,-.002,.112,-.193],.006,s)
      box(eye,s*.155,-.068,.308,.032,.015,.004,0,0,0,s*.56)
      plate(paint,-.122,.107,[.027,.169,.062,.244,.132,.226,.171,.174],.009,s)
    } else if(tank) {
      box(steel,s*.24,.019,0,.097,.268,.248,.031)
      box(paint,s*.24,.019,.09,.085,.24,.092,.014)
      box(mid,s*.24,.054,.14,.071,.035,.01)
      box(steel,s*.142,-.123,.242,.129,.162,.074,.017,0,0,s*.128)
      box(paint,s*.142,-.139,.283,.115,.149,.049,.014,0,0,s*.128)
      box(shade,s*.148,-.138,.312,.089,.023,.008)
    } else if(id===3){
      box(graphite,s*.236,.129,.01,.06,.271,.051,.015,0,0,-s*.2)
      box(eye,s*.256,.247,.014,.024,.057,.055,0,0,0,-s*.2)
      plate(black,.131,.062,[.119,-.141,.285,-.212,.242,.18,.108,.215],.016,s)
      plate(mid,.205,.019,[.213,-.157,.25,-.192,.231,.16],.004,s)
      box(eye,s*.147,-.006,.262,.073,.015,.017,0,0,0,s*.41)
    } else if(id===4){
      plate(trim,.036,.093,[.17,.026,.34,.079,.463,.239,.437,.033,.224,-.08],.009,s)
      plate(mid,.134,.007,[.17,.021,.244,.044,.272,-.065,.224,-.08],.005,s)
      plate(trim,.288,.027,[.101,-.148,.157,-.044,.157,-.152,.081,-.21],.005,s)
    } else if(hero) {
      plate(paint,.218,.052,[.053,.082,.196,.135,.314,.279,.115,.186,.071,.23],.007,s)
      plate(mid,.168,.043,[.144,-.048,.2,.014,.308,-.167,.17,-.192],.008,s)
      for(let i=0;i<2;i++)box(paint,(.214+.017*i)*s,-.126+.036*i,.219,.095,.017,.008,0,0,0,s*.28)
      plate(trim,.279,.003,[.114,.127,.173,.135,.273,.24],0,s)
    }
  }
  box(mid,0,.159,.133,.077,.128,.177,.022,-.48)
  plate(hero?paint:graphite,.229,.037,[-.035,.171,.035,.171,.031,.068,0,.017,-.031,.068],.005)
  box(eye,0,.111,.272,.012,.052,.005)
  plate(graphite,.212,.059,[-.068,-.063,0,-.036,.068,-.063,.114,-.15,.059,-.213,-.059,-.213,-.114,-.15],.014)
  plate(steel,.278,.011,[-.082,-.14,0,-.096,.082,-.14,.046,-.196,-.046,-.196],.004)
  if(!swift&&!hero)vent(0,-.146,.294,.1,.076,3)
  if(swift){
    plate(black,.292,.018,[-.113,-.044,0,-.053,.113,-.044,.094,-.149,0,-.219,-.094,-.149],.009)
    for(const s of both){
      plate(mid,.319,.002,[.008,-.086,.092,-.062,.095,-.079,.008,-.119],0,s)
      box(eye,.04*s,-.146,.324,.062,.009,.003,0,0,0,s*.54)
    }
  }
  if(id===3){
    cyl(steel,0,.012,.267,.093,.029,.093,half,0,12)
    cyl(black,0,.012,.291,.078,.028,.078,half,0,12)
    cyl(eye,0,.012,.309,.065,.017,.065,half,0,12)
    cyl(voidBlack,0,.012,.322,.047,.011,.047,half,0,12)
    cyl(eye,0,.012,.333,.021,.011,.021,half,0,12)
  }
  if(tank) {
    box(black,0,.016,.261,.427,.112,.049,.014)
    box(eye,0,.016,.29,.36,.019,.011)
    box(-1,0,.016,.295,.118,.029,.007)
    box(paint,0,.147,.214,.464,.144,.151,.027)
    for(const s of both)bolt(s*.188,.15,.292)
    box(mid,0,.142,.292,.112,.116,.021)
    box(black,0,.142,.306,.066,.092,.012)
    box(eye,0,.142,.316,.037,.069,.011)
    box(graphite,0,-.129,.307,.211,.167,.049,.023)
    for(let i=-2;i<3;i++)box(black,i*.036,-.142,.331,.017,.095,.012)
  }
  if(id===4){
    box(mid,0,-.144,.268,.277,.126,.083,.021)
    box(black,0,-.114,.297,.26,.069,.087,.022)
    for(const s of both)cyl(eye,.071*s,-.114,.343,.028,.011,.028,half)
    box(steel,0,-.154,.34,.089,.097,.031,.011)
    box(black,0,-.163,.361,.048,.062,.013)
  }
  if(hero) {
    plate(paint,.272,.024,[-.061,-.06,.061,-.06,.12,-.134,0,-.23,-.12,-.134],.008)
    plate(black,.305,.003,[-.073,-.139,0,-.079,.073,-.139,0,-.202])
    plate(eye,.31,.003,[-.043,-.138,0,-.113,.043,-.138,0,-.156])
  }
  if(tank)box(mid,0,.167,.108,.159,.126,.159,.039)
  if(hero)plate(paint,.27,.023,[-.064,.133,0,.284,.064,.133,0,.047],.008)
  if(player){
    box(black,0,.005,.257,.419,.119,.048,.021)
    box(eye,0,.01,.278,.388,.067,.016,.007)
    box(-1,0,.022,.286,.363,.011,.005)
    box(trim,0,.199,.149,.049,.09,.144,.009)
    plate(glove,.28,.026,[-.065,-.191,0,-.222,.065,-.191,.041,-.169,-.041,-.169],.005)
  }
  const limbs=both.map(s=>{
    const shoulder=joint('Pauldron'+s)
    ell(black,0,0,0,.218,.186,.191)
    const cap=[-.136,.062,-.055,.182,.116,.174,.221,.041,.214,-.061,.064,-.103,-.11,-.076]
    plate(shade,-.164,.322,cap,.037,s)
    plate(hero?graphite:paint,-.158,.338,cap,.024,s)
    if(!swift){
      plate(hero?paint:mid,.209,.004,[.115,.179,.226,.042,.222,-.046,.179,-.059,.18,.036,.073,.178],0,s)
      serial(s*.055,.042,.21,.049,black,player?0:id+1)
      bolt(s*.18,.02,.214,.011)
      bolt(-s*.06,.094,.21,.01)
    }
    if(tank||hero||id===4){
      plate(hero?paint:steel,-.08,.215,[.164,.119,.224,.121,.284,-.079,.192,-.094],.014,s)
      box(eye,s*.236,.035,.143,.024,.105,.011,0,0,0,s*.25)
    }
    if(swift) {
      plate(trim,.209,.006,[-.092,.098,.14,.098,.078,.032,-.062,.014],0,s)
    }
    if(tank){
      box(steel,s*.099,.066,0,.41,.406,.483,.066)
      box(paint,s*.109,.076,.151,.397,.408,.242,.056)
      box(shade,s*.123,.105,.271,.227,.134,.041,.018)
      for(let i=-1;i<=1;i++)box(eye,s*(.12+.058*i),.105,.29,.029,.086,.011)
    }
    if(swift){
      plate(id===3?black:paint,-.126,.225,[-.148,.063,-.083,.241,.222,.327,.131,.052],.021,s)
      plate(eye,.127,.003,[-.069,.164,.186,.293,.109,.198],0,s)
    }
    if(hero){
      plate(paint,-.129,.226,[-.184,.152,.361,.302,.139,.041],.017,s)
      plate(trim,.119,.003,[-.027,.147,.302,.269,.113,.139],0,s)
    }
    if(hero||id===4){
      for(let i=0;i<2;i++)cyl(trim,s*(.089+i*.085),.177-.055*i,.036,.003,.198,.056,0,-s*.54)
    }
    if(player){
      // Outboard racing stripe remains visible from the side camera.
      box(paint,s*.168,.044,.02,.155,.267,.372,.046,0,0,-s*.21)
      box(glove,s*.179,.046,.013,.159,.102,.382,.021,0,0,-s*.21)
      box(trim,s*.192,.118,.012,.151,.025,.369,.009,0,0,-s*.21)
    }
    const upper=joint('Biceps'+s)
    cyl(voidBlack,0,-.25,0,.128,.505,.084)
    cyl(steel,0,-.255,0,.157,.195,.14)
    cyl(graphite,0,-.218,0,.172,.218,.146)
    cyl(mid,0,-.277,0,.156,.044,.157)
    cyl(steel,0,-.395,0,.11,.044,.11)
    box(hero||player?paint:glove,s*.114,-.245,.055,.109,.192,.175,.028)
    cyl(graphite,0,-.5,0,.127,.241,.127,0,half)
    cyl(chrome,s*.12,-.5,0,.086,.035,.086,0,half)
    cyl(black,s*.139,-.5,0,.065,.024,.065,0,half)
    const fore=joint('Forearm'+s)
    cyl(graphite,0,-.235,0,.106,.494,.139)
    for(const a of both)cyl(chrome,a*.093,-.23,0,.031,.394)
    cyl(black,0,-.275,0,.119,.27,.164)
    cyl(mid,0,-.235,0,.137,.045,.147)
    cyl(steel,0,-.313,0,.157,.019,.156)
    for(const a of both)box(steel,a*.079,-.271,.108,.029,.136,.047,.008,-.12)
    const fist=joint('Glove'+s)
    // Palm and curved striking surface
    ell(black,0,.012,-.032,.205,.215,.192,0,0,0,16)
    for(let i=0;i<4;i++)
      box(graphite,s*(i-1.5)*.083,.069,-.143,.078,.153,.171,.03,-.23)
    put(mould([
      [-.158,.139,.131,.021],[-.143,.172,.154,.022],[-.108,.191,.177,.026],
      [.001,.225,.21,.029],[.117,.225,.209,.018],[.172,.209,.19,.009],
      [.217,.174,.169,-.004],[.247,.113,.118,-.018],[.256,.057,.069,-.021],
      [.257,.017,.019,-.022]
    ],24,.76),glove)
    // Reinforced thumb pocket, inset seam and inner pad
    ell(shade,-s*.19,-.024,-.014,.095,.174,.113,-s*.45,.17,0,14)
    ell(player?glove:hero?paint:mid,-s*.21,-.023,-.018,.093,.163,.117,-s*.45,.17,0,14)
    ell(player?glove:hero?mid:paint,-s*.223,.005,.033,.092,.141,.101,-s*.45,.17,0,14)
    put(mould([[-.177,.147,.155,.015],[-.154,.176,.167,.014],[-.126,.186,.175,.02]],18),shade)
    cyl(black,0,-.221,0,.206,.147,.18,0,0,16)
    cyl(steel,0,-.296,0,.183,.028,.179,0,0,16)
    cyl(player?black:paint,0,-.164,0,.212,.044,.208,0,0,16)
    cyl(hero?paint:trim,0,-.267,0,.193,.023,.195,0,0,16)
    box(black,0,-.215,.192,.231,.099,.042,.015)
    serial(0,-.215,.216,.032,white,player?0:id+1)
    for(const a of both)box(eye,a*.087,-.215,.217,.018,.049,.009)
    // Raised V logo, highlights and armour accents follow the mould curvature.
    for(const a of both) {
      plate(tank||player?white:hero?paint:trim,.247,.001,[.002,-.021,.104,.062,.056,.062,.002,.019],0,a,0,a*.19)
      plate(player?trim:shade,.246,.001,[.002,-.052,.119,.039,.094,.01,.002,-.064],0,a,0,a*.26)
    }
    for(let i=0;i<3;i++) {
      const x=.154+.015*i,y=-.012+.038*i,z=.207-.011*i
      box(i===2?trim:shade,s*x,y,z,.067,.016,.019,.003,0,s*.72,s*.01)
    }
    const thigh=joint('Thigh'+s)
    cyl(black,0,-.249,0,.143,.487,.111)
    cyl(steel,0,-.261,0,.167,.177,.152)
    cyl(graphite,0,-.238,0,.185,.221,.152)
    plate(hero?mid:paint,.117,.073,[-.115,-.153,.083,-.101,.144,-.163,.092,-.346,-.076,-.34],.019,s)
    box(black,s*.148,-.261,.044,.084,.217,.115,.016)
    box(mid,s*.185,-.261,.044,.034,.167,.097,.011)
    for(let i=0;i<2;i++)box(black,-.015*s,-.292+.039*i,.211,.161,.018,.009,0,0,0,-s*.25)
    cyl(steel,0,-.401,0,.112,.042,.109)
    const shin=joint('Shin'+s)
    cyl(black,0,0,0,.131,.255,.131,0,half)
    cyl(steel,s*.142,0,0,.084,.055,.089,0,half)
    cyl(eye,s*.169,0,0,.036,.008,.036,0,half)
    cyl(graphite,0,-.249,0,.14,.488,.086)
    cyl(black,0,-.178,0,.158,.193,.147)
    plate(steel,.102,.044,[-.113,-.083,.113,-.083,.085,-.331,.02,-.394,-.075,-.356],.012,s)
    plate(mid,.129,.025,[-.083,-.104,.115,-.138,.069,-.331,.028,-.376,-.043,-.351],.009,s)
    plate(black,.151,.012,[-.088,.061,.082,.066,.112,-.024,.053,-.132,-.068,-.13,-.111,-.058],.018,s)
    plate(hero?graphite:paint,.169,.011,[-.088,.031,.061,.049,.101,-.024,.041,-.102,-.052,-.093,-.092,-.041],.012,s)
    box(eye,0,-.026,.195,.079,.018,.005)
    cyl(black,0,-.424,0,.12,.077,.128)
    const boot=joint('Boot'+s)
    box(voidBlack,0,.049,.077,.311,.092,.48,.028)
    box(steel,0,.087,.079,.298,.069,.466,.024)
    box(graphite,0,.149,.029,.296,.178,.361,.055)
    box(paint,0,.152,.206,.288,.12,.216,.043,.14)
    box(black,0,.105,.291,.249,.062,.042,.011)
    box(eye,0,.109,.314,.111,.011,.008)
    return {s,shoulder,upper,fore,fist,thigh,shin,boot}
  })
  return {waist,trunk,head,limbs}
}
