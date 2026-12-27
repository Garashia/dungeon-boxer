import * as T from 'three'

// Velvet Viper. Lacquered bodywork, a sealed optical pod and an articulated
// crest. Build in the same joint frames as the heavy industrial fighters.
export function buildViper({paint,mid,shade,trim,eye,glove,joint,mould,put,box,ell,cyl,plate,serial}){
 const ink=0x0d0a20,obsidian=0x21152f,iris=0x45255b,rouge=0x810d3a,
  pearl=0xf7eaf8,gilt=0xffde92,orchid=0xf342a5,steel=0x615774
 const sides=[-1,1],half=Math.PI/2
 function shell(c,rows,n=20,p=.94){put(mould(rows,n,p),c)}
 function line(c,r,path,s=1,taper=false){
  const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(s*x,y,z)))
  const count=(path.length-1)*3
  const g=new T.TubeGeometry(curve,count,r,6,false)
  if(taper){
   const {position,normal}=g.attributes
   for(let i=0;i<position.count;i++){
    const t=Math.floor(i/7)/count
    const dr=r*Math.max(0,1-((1-t)/.41)**.68)
    if(dr)position.setXYZ(i,position.getX(i)-dr*normal.getX(i),position.getY(i)-dr*normal.getY(i),position.getZ(i)-dr*normal.getZ(i))
   }
   g.computeVertexNormals()
  }
  put(g,c)
 }
 function gem(x,y,z,w,h){
  put(new T.OctahedronGeometry(1).scale(w,h,w*.62),trim,x,y,z)
  put(new T.OctahedronGeometry(1).scale(w*.67,h*.69,w*.52),eye,x,y,z+w*.32)
 }
 const waist=joint('Hip')
 shell(ink,[[-.14,.11,.114,.02],[-.074,.243,.178],[-.021,.302,.188],[.068,.303,.192],[.161,.244,.172],[.19,.188,.149]])
 for(const s of sides){
  ell(mid,s*.249,-.002,-.017,.116,.15,.168,s*-.19)
  shell(paint,[[-.12,.008,.021,.065,.309*s],[-.039,.071,.138,.027,.302*s],[.059,.098,.161,.021,.277*s],[.136,.063,.113,.01,.247*s],[.173,.008,.013,.015,.239*s]],14)
  line(trim,.009,[[.286,-.087,.137],[.32,-.012,.169],[.317,.06,.167],[.241,.144,.139]],s)
  line(gilt,.012,[[.01,.01,.195],[.101,.042,.184],[.212,.114,.126],[.246,.148,.104]],s)
  line(orchid,.008,[[.058,-.017,.193],[.14,.017,.172],[.22,.067,.15]],s)
 }
 plate(iris,.19,.012,[-.124,.11,.124,.11,.069,.009,0,-.072,-.069,.009],.008)
 gem(0,.022,.22,.047,.076)

 const trunk=joint('Thorax')
 // The plates on the abdomen overlap like scales. The narrowest point lies
 // between the pelvic pivot and the floating rib, below the punch target.
 shell(ink,[[-.12,.243,.173],[.032,.209,.154],[.105,.158,.137],[.164,.157,.134],[.235,.193,.156],[.417,.276,.194],[.554,.339,.206],[.618,.341,.193],[.68,.286,.165],[.737,.136,.11]])
 for(let i=0;i<3;i++){
  const y=.016+i*.094,w=[.186,.16,.193][i],z=[.172,.153,.168][i]
  shell(i===1?obsidian:shade,[[y-.047,w,.133],[y,w+.007,z],[y+.056,w+.027,z*.96]])
  for(const s of sides){
   line(i===1?trim:iris,.007,[[.009,y-.018,z],[.086,y+.013,z*.94],[w*.85,y+.059,z*.59]],s)
  }
 }
 for(const s of sides){
  line(mid,.025,[[.2,.059,.006],[.164,.174,.024],[.203,.294,.086],[.26,.443,.12]],s)
  line(gilt,.009,[[.184,.001,.087],[.134,.144,.106],[.167,.269,.13],[.289,.449,.178]],s)
  // A deep backplate carries each of the two swept, domed shells.
  shell(rouge,[[.311,.08,.088,.082,s*.168],[.367,.153,.152,.11,s*.184],[.47,.186,.185,.126,s*.195],[.571,.185,.165,.106,s*.192],[.648,.168,.137,.068,s*.183],[.721,.108,.11,.038,s*.189]],22)
  // The bands share a meridian: every rim follows the same compound
  // curvature from the gold collar down to the recessed lower edge.
  const shape=new T.Matrix4().set(
   .219,.022*s,0,s*.225,
   0,.219,0,.51,
   0,-.057,.231,.247,
   0,0,0,1)
  function band(c,lo,hi,n,r=1,from=0,to=2*Math.PI){
   const g=new T.SphereGeometry(r,from?12:36,n,from,to-from,lo,hi-lo)
   // The collar sweeps up to the shoulders while the lower trim follows
   // the rib cage. Rotate each latitude about the same optical axis.
   const {normal,position}=g.attributes
   for(let i=0;i<position.count;i++){
    const a=Math.acos(T.MathUtils.clamp(normal.getY(i),-1,1))
    const tilt=s*(.61-.69*T.MathUtils.clamp((a-1.2)/1.05,0,1))
    const x=normal.getX(i),y=normal.getY(i)
    normal.setXY(i,x*Math.cos(tilt)-y*Math.sin(tilt),x*Math.sin(tilt)+y*Math.cos(tilt))
    position.setXY(i,r*normal.getX(i),r*normal.getY(i))
   }
   put(g.applyMatrix4(shape),c)
  }
  band(mid,0,.88,7)
  band(shade,.88,.919,2)
  band(trim,.919,.982,2)
  band(paint,.982,2.287,19)
  band(rouge,2.287,2.35,2)
  band(gilt,2.35,2.39,2)
  band(mid,2.39,Math.PI,7)
  // Narrow enamel inlays follow the upper flanks of the lacquer.
  const flank=s===1?1.98:.49
  band(orchid,1.071,1.119,2,1.008,flank,flank+.67)
  band(pearl,1.151,1.177,2,1.009,flank+.14,flank+.53)
  for(let i=0;i<3;i++){
   const start=s===1?2.712+i*.098:.365-i*.098
   band(ink,1.242+i*.05,1.59+i*.014,6,1.007,start,start+.061)
  }
  line(mid,.042,[[.086,.682,-.033],[.294,.662,-.059],[.384,.638,.013]],s)
  line(steel,.013,[[.072,.693,.091],[.18,.684,.099],[.276,.683,.102]],s)
  plate(iris,.146,.038,[.23,.671,.155,.726,.108,.794,.123,.691,.08,.621],.005,s)
 }
 plate(ink,.192,.076,[0,.575,.052,.391,0,.3,-.052,.391],.006)
 gem(0,.398,.289,.044,.083)
 cyl(obsidian,0,.756,.007,.104,.21,.118)
 cyl(trim,0,.754,.01,.115,.018,.118)
 cyl(ink,0,.787,.01,.113,.045,.113)
 gem(0,.771,.124,.021,.033)

 const head=joint('Pilot')
 // The helmet is a single sealed scanner pod. The dark glass, ceramic
 // fairings and armoured keel continue all the way around to the neck.
 shell(ink,[[-.188,.109,.114],[-.159,.173,.163],[-.106,.207,.194],[-.034,.222,.213],[.084,.224,.209],[.168,.196,.176],[.235,.14,.128],[.254,.046,.069]],20,.72)
 shell(mid,[[-.16,.156,.151,-.019],[-.109,.21,.179,-.029],[.079,.237,.209,-.02],[.165,.221,.192,-.022],[.236,.17,.151,-.023],[.273,.071,.099,-.025]],20,.79)
 shell(paint,[[.082,.238,.217],[.153,.229,.215,-.004],[.204,.204,.199,-.01],[.251,.142,.164,-.017],[.281,.076,.098,-.027],[.288,.022,.043,-.025]],24,.86)
 // Chamfered wraparound glass with a recessed, horizontal sensor track.
 shell(0x090820,[[-.136,.137,.117,.087],[-.111,.18,.143,.075],[-.058,.211,.17,.062],[.042,.224,.179,.054],[.102,.213,.183,.045],[.135,.162,.147,.054]],24,.58)
 plate(ink,.21,.021,[-.205,.097,-.112,.127,0,.094,.112,.127,.205,.097,.206,.012,.164,-.069,.09,-.109,-.09,-.109,-.164,-.069,-.206,.012],.006)
 plate(0x020413,.237,.003,[-.193,.059,.193,.059,.182,-.029,.132,-.064,-.132,-.064,-.182,-.029],.003)
 box(iris,0,0,.244,.326,.049,.004)
 box(eye,0,0,.247,.277,.019,.003)
 for(const s of sides){
  // Instrument ticks sit on the track, clear of the optic at maximum travel.
  for(let i=0;i<3;i++)box(i===0?eye:orchid,s*(.146+i*.014),.003+i*.006,.247,.007,.027-i*.004,.005,0,0,0,-s*.22)
  plate(mid,.195,.037,[.004,.099,.088,.173,.199,.14,.233,.056,.163,.084,.081,.083],.005,s)
  plate(paint,.23,.015,[.002,.099,.11,.163,.183,.139,.224,.071,.148,.089,.08,.086],.003,s)
  plate(trim,.245,.005,[.021,.087,.15,.085,.2,.074,.147,.097,.049,.103],0,s)
  // Ceramic crash guards and ribbed side intakes on either side of the lens.
  plate(shade,.101,.068,[.216,.071,.222,-.083,.169,-.159,.07,-.17,.146,-.07],.008,s)
  plate(pearl,.17,.037,[.22,.024,.213,-.09,.158,-.157,.085,-.157,.12,-.116,.173,-.069],.004,s)
  plate(steel,.21,.002,[.204,-.04,.195,-.101,.151,-.142,.122,-.136,.168,-.097],0,s)
  for(let i=0;i<3;i++)box(ink,s*(.188-.014*i),-.089-.015*i,.215,.023,.007,.006,0,0,0,s*-.14)
  plate(iris,.17,.042,[.01,-.102,.136,-.083,.092,-.16,.044,-.184,.008,-.181],.003,s)
  plate(mid,.214,.007,[.049,-.137,.138,-.087,.103,-.137,.045,-.175],.002,s)
  // The compact stabilisers sweep back from the rotary mounts.
  cyl(ink,s*.217,-.001,-.022,.117,.059,.117,0,half,12)
  cyl(trim,s*.251,-.001,-.022,.091,.016,.096,0,half,12)
  cyl(shade,s*.265,-.001,-.022,.081,.019,.084,0,half,12)
  cyl(paint,s*.279,-.001,-.022,.061,.015,.071,0,half,12)
  cyl(ink,s*.29,-.001,-.022,.042,.008,.045,0,half,12)
  cyl(eye,s*.295,-.001,-.022,.027,.007,.027,0,half,12)
  plate(shade,.002,.064,[.192,.045,.237,.18,.371,.324,.328,.099,.263,-.018],.008,s,0,s*.48)
  plate(paint,.071,.012,[.191,.036,.233,.159,.366,.313,.311,.106,.252,.019],.003,s,0,s*.48)
  plate(trim,.085,.005,[.211,.06,.237,.137,.366,.317,.285,.134],0,s,0,s*.48)
  plate(eye,.084,.006,[.252,.04,.307,.115,.281,.05],0,s,0,s*.48)
  // Ridges and the split crown conceal the rear cable hinge.
  line(rouge,.012,[[.12,.127,.183],[.104,.198,.179],[.073,.258,.11],[.06,.278,-.012],[.088,.231,-.139]],s)
  line(gilt,.006,[[.137,.125,.185],[.112,.201,.18],[.084,.25,.119],[.078,.271,.01]],s,true)
 }
 plate(ink,.176,.044,[-.087,-.112,.087,-.112,.038,-.199,-.038,-.199],.005)
 plate(paint,.219,.018,[-.066,-.112,.066,-.112,.026,-.189,-.026,-.189],.004)
 plate(rouge,.24,.003,[0,-.117,.063,-.114,.024,-.185,0,-.187])
 plate(trim,.243,.004,[-.031,-.137,.031,-.137,0,-.163])
 plate(shade,.171,.06,[-.074,.214,0,.283,.074,.214,.048,.128,0,.073,-.048,.128],.005)
 plate(mid,.231,.017,[-.061,.211,0,.269,.061,.211,.04,.132,0,.084,-.04,.132],.003)
 gem(0,.168,.252,.041,.069)

 const optic=joint('Optic')
 optic.position.set(0,0,.251)
 // A large single optical unit dominates the mask, even at corridor scale.
 cyl(obsidian,0,0,0,.087,.018,.09,half,0,16)
 cyl(steel,0,0,.012,.08,.011,.084,half,0,16)
 cyl(ink,0,0,.02,.073,.009,.075,half,0,16)
 for(let i=0;i<4;i++){
  put(new T.TorusGeometry(.06,.0055,6,10,half-.19),eye,0,0,.025,0,0,half*i+.095)
 }
 cyl(rouge,0,0,.025,.05,.01,.053,half,0,24)
 ell(eye,0,0,.03,.043,.043,.015,0,0,0,20)
 cyl(-1,0,0,.045,.024,.004,.025,half,0,16)

 // Five interlocking blades form a high sweeping ponytail. A separate hinge
 // lets the fan lag behind the head, including during rapid changes of side.
 const crest=joint('Crest')
 crest.position.set(.032,.172,-.128)
 cyl(trim,0,.052,-.031,.069,.133,.081,-.67)
 const sweep=[[.022,.028,0],[.084,.138,-.095],[.226,.135,-.171],[.354,.041,-.228],[.418,-.14,-.263],[.478,-.327,-.299],[.565,-.429,-.336],[.674,-.438,-.326]]
 for(let i=-2;i<=2;i++){
  const w=i*.063
  const track=sweep.map(([x,y,z],j)=>[x+w*j/7-(j===7?.07*Math.abs(i):0),y-w*j/5,z+w*j/6])
  line(i===0?mid:i<0?shade:iris,i===0?.067:.043,track,1,true)
  line(i===0?orchid:i===2?trim:mid,.009,track.map(([x,y,z],j)=>[x,y+.013,z+(i===0?.067:.043)*Math.min(1,(7-j)/3)]),1,true)
 }
 const limbs=sides.map(s=>{
  const shoulder=joint('Pauldron'+s)
  ell(ink,0,0,0,.131,.13,.136)
  ell(paint,s*.025,.046,0,.158,.12,.147,-s*.31)
  plate(shade,.003,.048,[.032,.092,.079,.169,.172,.123,.201,.035,.177,-.022,.123,.04],.006,s)
  plate(pearl,.054,.014,[.059,.111,.085,.156,.167,.113,.195,.028,.145,.075],.003,s)
  plate(trim,.07,.003,[.12,.094,.176,.058,.163,.094,.08,.139],0,s)
  line(trim,.009,[[-.078,.025,.113],[.043,.038,.139],[.151,-.014,.093],[.179,-.039,.015]],s)
  line(gilt,.008,[[-.103,.078,.083],[.006,.158,.038],[.122,.12,.024]],s)
  gem(s*.058,.084,.141,.025,.04)
  const upper=joint('Biceps'+s)
  shell(ink,[[-.515,.082,.078],[-.4,.069,.08],[-.227,.106,.112],[-.145,.108,.117],[0,.089,.101]],14)
  cyl(trim,0,-.144,0,.12,.018,.123,0,0,20)
  cyl(rouge,0,-.185,0,.123,.065,.12,0,0,20)
  cyl(gilt,0,-.221,0,.122,.012,.12,0,0,20)
  cyl(iris,0,-.469,0,.087,.043,.091)
  cyl(ink,0,-.5,0,.09,.179,.09,0,half)
  cyl(trim,s*.096,-.5,0,.054,.025,.054,0,half)
  cyl(eye,s*.111,-.5,0,.027,.011,.027,0,half)
  const fore=joint('Forearm'+s)
  shell(ink,[[-.508,.083,.082],[-.355,.089,.09],[-.102,.098,.1],[0,.084,.079]],14)
  shell(mid,[[-.43,.086,.1],[-.354,.109,.12],[-.236,.121,.125],[-.084,.115,.112],[-.06,.112,.111]],16)
  cyl(trim,0,-.09,0,.125,.036,.13,0,0,16)
  line(gilt,.008,[[.071,-.088,.099],[.082,-.226,.096],[.04,-.401,.104]],s)
  const fist=joint('Glove'+s)
  ell(ink,0,0,-.031,.168,.201,.138)
  shell(glove,[[-.156,.148,.119,.019],[-.095,.182,.168,.023],[.023,.198,.185,.034],[.103,.19,.19,.032],[.167,.172,.169,.015],[.215,.135,.121],[.247,.076,.059,-.014],[.256,.014,.018,-.021]],20,.81)
  ell(rouge,-s*.158,-.024,.009,.085,.164,.115,-s*.45,.17)
  ell(paint,-s*.19,-.006,.033,.079,.137,.094,-s*.45,.17)
  cyl(ink,0,-.206,0,.174,.166,.16,0,0,18)
  cyl(trim,0,-.136,0,.184,.028,.181,0,0,18)
  cyl(mid,0,-.247,0,.17,.036,.166,0,0,18)
  cyl(trim,0,-.275,0,.169,.014,.166,0,0,18)
  serial(0,-.19,.179,.024,gilt,7)
  for(const a of sides){
   line(trim,.007,[[.115,.082,.186],[.053,.035,.217],[.022,-.058,.199]],a)
   line(ink,.012,[[.126,.08,.162],[.081,.04,.202],[.042,-.056,.195]],a,true)
   box(eye,a*.071,-.193,.161,.018,.043,.018)
  }
  gem(0,.051,.227,.019,.041)

  const thigh=joint('Thigh'+s)
  shell(obsidian,[[-.482,.086,.09],[-.42,.092,.097],[-.344,.098,.107],[-.26,.119,.128],[-.17,.141,.156],[-.079,.158,.165],[.001,.149,.136],[.046,.108,.118]],18)
  shell(trim,[[-.206,.141,.154],[-.188,.145,.158]],18)
  shell(mid,[[-.251,.132,.142],[-.206,.14,.154]],18)
  shell(ink,[[-.302,.119,.129],[-.25,.13,.14]],18)
  line(trim,.009,[[.136,-.186,.039],[.12,-.254,.059],[.058,-.414,.08]],s)
  line(orchid,.006,[[.124,-.085,.115],[.133,-.137,.089],[.144,-.168,.044]],s)
  const shin=joint('Shin'+s)
  cyl(ink,0,0,0,.097,.197,.096,0,half)
  cyl(trim,s*.101,0,0,.061,.026,.061,0,half)
  cyl(eye,s*.117,0,0,.021,.011,.021,0,half)
  shell(ink,[[-.506,.078,.072],[-.373,.071,.08],[-.304,.079,.091,-.012],[-.167,.114,.15,-.035],[-.094,.108,.127,-.021],[-.015,.085,.082]],16)
  line(paint,.022,[[.063,-.011,.046],[.103,-.134,.039],[.078,-.23,.04],[.034,-.421,.067]],s)
  line(trim,.006,[[.041,-.018,.067],[.075,-.124,.078],[.057,-.224,.073],[.019,-.413,.074]],s)
  plate(mid,.071,.027,[-.089,.027,0,.068,.089,.027,.069,-.031,0,-.122,-.069,-.031],.01)
  plate(paint,.101,.01,[-.063,.012,0,.044,.063,.012,0,-.091],.005)
  gem(0,-.011,.121,.017,.047)
  cyl(trim,0,-.446,0,.08,.018,.083)
  const boot=joint('Boot'+s)
  box(ink,0,.047,.166,.215,.087,.283,.023)
  box(trim,0,.035,.175,.219,.019,.272,.007)
  box(iris,0,.094,-.068,.109,.176,.086,.012,-.12)
  box(trim,0,.018,-.075,.114,.032,.09,.011)
  ell(ink,0,.147,.077,.113,.094,.205,0,.384)
  ell(rouge,0,.105,.193,.116,.073,.131)
  line(gilt,.008,[[-.118,.1,.217],[-.092,.104,.282],[0,.109,.327],[.092,.104,.282],[.118,.1,.217]])
  return {s,shoulder,upper,fore,fist,thigh,shin,boot}
 })
 return {waist,trunk,head,crest,optic,limbs}
}
