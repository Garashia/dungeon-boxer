import {CONTACT,styleAt,contactInfo,strikePose} from './strike.js'
import {foes,level,maxhp,SCOUT} from './data.js'
const {round,min,max,sin,PI}=Math
const clip=v=>min(1,max(0,v))
export const SLIP_LIMIT=5
// The rank is a reward on top of normal damage. No action consumes it.
export const RANKS=[
 {name:'D',  at:0,  mul:1,   color:0xb1c9de},
 {name:'C',  at:10, mul:1.08,color:0x62efff},
 {name:'B',  at:24, mul:1.16,color:0x69ffba},
 {name:'A',  at:40, mul:1.24,color:0xffdc40},
 {name:'S',  at:60, mul:1.36,color:0xff8933},
 {name:'SS', at:80, mul:1.48,color:0xff527c},
 {name:'SSS',at:100,mul:1.6, color:0xff5de7}
]
// Read the opening from the actual move, including phase changes and later runs.
const intercepts=[['LH'],['RL'],['RL','LL'],['RH'],['LL'],['RH','LL'],['LH','LL']]
const styles=[['cross','rush'],['hook','upper'],['rush','rush'],['cross','hook'],['hook','upper'],null,['hook','rush']]

export class Fight{
 constructor(p,id,key,emit,assist=false){
  const foe=foes[id]
  this.p=p
  this.id=id
  this.key=key
  this.emit=emit
  this.assist=assist
  this.max=this.hp=round((foe.hp+p.floor*8)*(1+.18*p.cycle))
  this.style=this.styleHold=this.bestRank=0
  this.moves=[]
  this.guard=foe.guard
  this.state='intro'
  this.time=1.35
  this.over=''
  this.freeze=0
  this.impact=null
  this.string=0
  this.hold=false
  this.slipInput=null
  this.slipHold=0
  this.blocking=false
  this.timer=this.turn=this.slip=this.slipCD=this.dir=this.lock=this.stagger=0
  this.hit=this.left=this.right=this.burst=this.dizzy=this.power=this.combo=this.comboTime=0
  this.used=false;this.side=-1
  this.high=true
  this.anim={}
  this.clean=this.counters=this.avoids=this.perfect=this.received=this.longest=0
  this.last=0
  this.buffer=null
  this.punch=null
  this.report=0
  this.duck=this.duckCD=this.breakTime=this.intercepts=this.uppers=this.ducks=0
  this.rise=this.windowMove=this.trick=this.passed=false
 }
 get ringside(){
  if(this.punch&&!this.punch.done)return !!(this.punch.tech||this.punch.force)
  const h=this.impact
  return !!h&&(h.ko||((h.tech||h.force)&&h.age<.21))
 }
 get reveal(){return this.state==='wind'&&this.fake&&this.has(SCOUT)}
 get aperture(){
  // A new, deliberate strike is required. A punch already under way or queued
  // before the tell cannot turn into an intercept when the ring appears.
  return this.windowMove&&this.state==='wind'&&!this.fake&&this.time<=.56&&this.time>=.115&&
   !this.lock&&!this.freeze&&!this.stagger&&!this.duck&&!this.dodging
 }
 get canRise(){return this.rise&&(this.state==='open'||this.state==='strike'&&this.resolved)}
 duckLow(){
  if(this.state==='intro'||this.duckCD>0||this.stagger>0||this.slipCD>0||this.punch&&!this.punch.done)return
  this.releaseSlip()
  this.duck=.54;this.duckCD=.73
  this.blocking=false;this.buffer=null
  this.emit('duck')
 }
 has(i){return this.p.skills.includes(i)}
 change(state,time){this.state=state;this.time=time;this.full=time}
 // Keep the short tap timer independent of the hold. A long press can
 // extend evasion but cannot grant repeated perfect slips or delay a counter.
 get dodging(){return this.slip>0||this.slipHold>0}
 releaseSlip(source){
  if(source!==undefined&&this.slipInput?.source!==source)return
  this.slipInput=null
  this.slipHold=0
 }
 startSlip(cmd){
  if(this.state==='intro'||this.duck>0||this.slipCD>0||this.stagger>0||this.punch&&!this.punch.done)return
  this.dir=cmd==='a'?-1:1
  this.slip=this.has(10)?.56:.44
  if(this.slipInput){
   this.slipInput.waiting=false
   this.slipHold=SLIP_LIMIT
  }
  this.blocking=false
  this.slipCD=.57;this.emit('dodge')
 }
 // One pending input, with a short expiry, helps clean alternating punches.
 act(cmd,source,queued=false){
  if(this.over)return
  if(cmd==='s'){this.duckLow();return}
  if(cmd==='a'||cmd==='d'){
   if(this.slipInput&&this.slipInput.source===source)return
   if(source!==undefined){
    this.releaseSlip()
    this.slipInput={source,cmd,waiting:true}
   }else if(this.slipInput)return
   this.startSlip(cmd)
   return
  }
  if(this.state==='intro'||!['j','k','u','i','l'].includes(cmd))return
  if(this.lock>0||this.stagger>0||this.slip>.12||this.duck>0&&!this.canRise){
   // From contact through recovery, keep the next punch ready. Only the last command is kept.
   const reserve=this.punch?.done?max(.15,this.lock+.05):.15
   this.buffer={cmd,until:this.timer+reserve};return
  }
  const force=cmd==='l',hand='ju'.includes(cmd)?-1:1
  if(force&&this.power<100){this.emit('empty');return}
  const high=!'ui'.includes(cmd)
  const intercept=!queued&&!force&&this.aperture&&high!==this.aim
  const rising=!force&&this.canRise&&high
  if(this.state==='wind')this.windowMove=false
  this.rise=false
  if(this.duck)this.duck=0
  if(force)this.power=0
  this.releaseSlip()
  this.blocking=false
  this.high=high
  this.lock=force?.64:hand===1?.37:.275
  const count=this.comboTime>CONTACT*this.lock?this.string+1:1
  this.punch={hand,high:this.high,force,duration:this.lock,done:false,combo:this.combo,...styleAt(count,force)}
  if(intercept||rising){
   this.punch.tech=rising?'rising':'intercept'
   this.punch.variant=rising?'upper':'drive'
   this.punch.tier=3
  }
  this.buffer=null
  this.emit('punch')
 }
 get rank(){
  let tier=RANKS.length-1
  while(tier>0&&this.style<RANKS[tier].at)tier--
  return tier
 }
 get multiplier(){return RANKS[this.rank].mul}
 // Only actual hits enter the history. A blocked punch does not erase repeats.
 scoreMove(counter){
  const {tech,force,hand,high}=this.punch
  const key=tech||(force?'burst':(hand===1?'R':'L')+(high?'H':'L'))
  const [last,previous]=this.moves
  const changeHand=last&&hand!==last.hand,changeZone=last&&high!==last.high
  const gain=key===last?.key?0:key===previous?.key?2:tech||force?22:
   6+(changeHand?4:0)+(changeZone?4:0)+(counter?4:0)+(changeHand&&changeZone&&this.has(5)?3:0)
  this.moves=last?[{key,hand,high},last]:[{key,hand,high}]
  const before=this.style
  if(gain>0){
   this.style=min(100,this.style+gain)
   this.styleHold=this.has(4)?3:1.8
   this.bestRank=max(this.bestRank,this.rank)
  }
  return this.style-before
 }
 coolStyle(dt){
  // Reading a telegraph and waiting for an incoming fist must be free.
  if(this.state!=='idle'&&this.state!=='open')return
  const held=min(this.styleHold,dt)
  this.styleHold-=held
  if(this.style>0&&dt>held){
   this.style=max(0,this.style-(dt-held)*10)
   if(this.style<1e-8){this.style=0;this.moves=[]}
  }
 }
 loseStyle(){
  this.moves=[]
  if(!this.style)return
  if(this.p.protocol===1&&!this.used){
   this.used=true;this.emit('protocol')
   return
  }
  this.style=max(0,this.style-25)
  if(!this.style)this.styleHold=0
 }
 hitFoe(){
  let {hand,force}=this.punch
  this.punch.done=true
  const tech=this.punch.tech
  const counter=!!tech||this.state==='open'
  let closed=!force&&!counter&&this.guard===+this.high
  const alt=hand!==this.last&&this.comboTime>0&&this.combo>0
  this.combo=closed?0:alt?this.combo+1:1
  this.string=closed?0:this.string+1
  this.longest=max(this.longest,this.combo)
  this.comboTime=.81
  this.last=hand
  let base=hand<0?8:13+(this.has(1)?3:0)
  let dealt=closed?1+(this.has(2)?4:0):force?38+level(this.p):round((base+level(this.p)-1)*(alt?1.25+(this.has(3)?.25:0):1)*(counter?1.7+(this.has(11)?.4:0):1))
  if(tech){
   if(tech==='intercept'){
    this.intercepts++;this.turn++
    this.chain=false
    this.change('open',1.04)
    this.breakTime=.96
   }else this.uppers++
   dealt+=tech==='intercept'?9:13
   this.power=min(100,this.power+15)
  }
  const priorRank=this.rank,gain=closed?0:this.scoreMove(counter)
  if(!closed){
   dealt=round(dealt*this.multiplier)
   this.clean++;if(counter)this.counters++
   this.power=min(100,this.power+(force?0:9+(this.has(12)?5:0)))
   this.hit=1
   if(!counter)this.guard=+this.high
   if(force){this.change('open',.87);this.dizzy=.85}
  }
  this.hp=max(0,this.hp-dealt)
  this.impact=contactInfo(this.punch,closed?'block':force?'burst':counter?'counter':'hit',this.combo,!this.hp)
  Object.assign(this.impact,{rank:this.rank,promoted:this.rank>priorRank,gain,
   multiplier:closed?1:this.multiplier,rankColor:RANKS[this.rank].color})
  if(tech&&!this.impact.ko){
   this.impact.stop=tech==='intercept'?.23:.24
   this.impact.weight=tech==='intercept'?.86:.96
  }
  this.freeze=this.impact.stop
  this.emit(this.impact.kind,dealt)
  if(!this.hp)this.finish('win')
 }
 sequence(){
  let seq=foes[this.id].pattern
  if(this.id===5&&this.hp<this.max*.5)seq=['LH','RH+','RL*','LL','RH*','LH+']
  return seq
 }
 startWind(){
  const seq=this.sequence()
  const move=seq[(this.turn+this.p.cycle)%seq.length]
  const fake=move.includes('*')||(this.p.cycle>0&&this.turn%4===2)
  this.actual=move[0]==='L'?-1:1
  this.side=fake?-this.actual:this.actual
  this.aim=move[1]==='H'
  this.fake=this.trick=fake
  this.rise=this.passed=false
  const key=move.slice(0,2)
  this.windowMove=intercepts[this.id].includes(key)&&!move.includes('+')
  this.line=this.id===5?(this.aim?(this.turn%2?'hook':'cross'):(this.turn%2?'rush':'upper')):styles[this.id][this.aim?0:1]
  let duration=[1,.79,1.16,.78,.91,.81,.76][this.id]-(move.includes('+')?.24:0)
  duration+=fake?.46:0
  this.change('wind',max(.47,duration-min(.12,this.p.cycle*.04))+(this.has(6)?.18:0)+(this.assist?.31:0))
  this.emit(this.reveal?'feint':'warning')
 }
 incoming(){
  const heavy=!this.aim||this.id===2
  const dmg=round((12+this.id*2+(heavy?5:0)+this.p.cycle*3)*(this.assist?.65:1))
  if(this.duck>0&&this.aim){
   this.rise=this.passed=true
   this.ducks++;this.avoids++
   this.power=min(100,this.power+25)
   this.report=.98
   this.emit('ducked')
  }else if(this.dodging&&this.dir===-this.side){
   this.passed=true
   const perfect=this.slip>(this.has(10)?.56:.44)-.17
   this.perfect+=+perfect;this.avoids++
   this.power=min(100,this.power+(perfect?38:22));this.report=perfect?1.15:.82
   this.emit(perfect?'perfect':'slipped')
  }else if(this.blocking){
   const chip=heavy&&!this.has(7)?Math.ceil(dmg*.25):0
   this.p.hp=max(0,this.p.hp-chip)
   this.received+=chip
   this.report=.36;this.emit('guard',chip)
   if(!this.p.hp)this.finish('loss')
  }else{
   this.loseStyle()
   this.p.hp=max(0,this.p.hp-dmg)
   this.received+=dmg;this.stagger=.3;this.duck=0;this.combo=this.string=0
   this.punch=null;this.lock=0;this.left=this.right=0;this.report=0
   this.freeze=max(this.freeze,.058);this.emit('hurt',dmg)
   if(!this.p.hp)this.finish('loss')
  }
 }
 finish(result){this.over=result;this.change(result,1.32);this.slip=this.duck=0;this.rise=false;this.releaseSlip();this.blocking=false;this.emit(result==='win'?'ko':'loss')}
 step(dt){
  if(this.freeze>0){
   const paused=min(dt,this.freeze)
   this.freeze-=paused
   dt-=paused
   if(dt<1e-9)return
  }
  if(this.impact&&(this.impact.age+=dt)>(this.impact.ko?1.32:.6))this.impact=null
  this.coolStyle(dt)
  this.time-=dt
  for(let key of ['duck','duckCD','breakTime','slip','slipCD','stagger','lock','comboTime','dizzy'])this[key]=max(0,this[key]-dt)
  if(this.state!=='intro'&&!this.over)this.timer+=dt
  if(this.comboTime===0)this.combo=this.string=0
  if(this.slipHold>0){
   this.slipHold=max(0,this.slipHold-dt)
   if(this.slipHold<1e-8){this.slipHold=0;this.emit('slipEnd')}
  }
  if(this.slipInput?.waiting)this.startSlip(this.slipInput.cmd)
  this.blocking=!this.over&&this.hold&&!this.duck&&!this.dodging&&this.lock<=0&&this.stagger<=0
  this.hit=max(0,this.hit-dt*5)
  if(this.punch){
   const swing=this.punch
   const pose=strikePose(swing,this.lock)
   const progress=pose.p,value=pose.thrust
   this.left=swing.hand<0?value:0;this.right=swing.hand>0?value:0
   if(!this.over&&!swing.done&&progress>=CONTACT)this.hitFoe()
   if(!this.lock)this.punch=null
  }
  if(this.buffer){
   if(this.timer>this.buffer.until)this.buffer=null
   else if(!this.lock&&!this.stagger&&this.slip<=.12&&(!this.duck||this.canRise)){let cmd=this.buffer.cmd;this.buffer=null;this.act(cmd,undefined,true)}
  }
  if(!this.used&&!this.over&&this.state!=='intro'){
   const p=this.p
   if(p.protocol===0 && p.hp<=maxhp(p)*.35){p.hp=min(maxhp(p),p.hp+22);this.used=true}
   if(p.protocol===2 && this.perfect>0){this.power=min(100,this.power+42);this.used=true}
   if(this.used)this.emit('protocol')
  }
  if(this.state==='wind'&&this.fake&&this.time<=this.full*.53){
   this.side=this.actual;this.fake=false;this.emit('warning')
  }
  if(this.state==='strike'&&this.time<=.128&&!this.resolved){
   this.resolved=true;this.incoming()
  }
  if(this.time<=0){
   if(this.over){this.finished=true;return}
   switch(this.state){
    case 'intro':this.change('idle',1.16);this.emit('bell');break
    case 'idle':this.startWind();break
    case 'wind':this.change('strike',.21);this.resolved=false;break
    case 'strike':{
     this.turn++;const pattern=this.sequence()
     this.chain=pattern[(this.turn+this.p.cycle)%pattern.length].includes('+')
     this.guard=1-this.guard
     if(this.report>0){this.change('open',this.chain?.26:this.report)}
     else this.change('idle',this.chain?.19:.76)
     break
    }
    case 'open':this.rise=false;this.change('idle',this.chain?.09:.58);this.chain=false;break
   }
  }
  const fraction=1-clip(this.time/(this.full||1))
  this.anim={active:true,late:this.id===5&&this.hp<this.max*.5,line:this.line,passed:this.passed,
   fakeDip:this.state==='wind'&&this.trick?clip(1-Math.abs(fraction-.47)/.145):0,
   breakPose:sin(PI*clip((.96-this.breakTime)/.96))**.72,
   impact:this.impact,side:this.side,high:this.aim,wind:this.state==='wind'?fraction**.6:+(this.state==='strike'&&fraction<.5),
   strike:this.state==='strike'?sin(PI*fraction)**.7:0,hit:this.hit,stun:this.state==='open'?.62:0,down:this.over==='win'?clip(fraction*1.65):0}
 }
}
