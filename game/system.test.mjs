// Run with Node 22.7+ using: node --test system.test.mjs
// These tests drive the same state machines as the browser, without a renderer.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Fight} from './fight.js'
import {adjacent, canUnlock, cells, createSave, dirs, enemyLevel, floors, foes, level, maxhp, posKey, remaining, skills, SCOUT} from './data.js'

const tick=1/120
function until(b,predicate){
  for(let frame=0;frame<1200;frame++){
    if(predicate())return
    b.step(tick)
  }
  assert.fail('Timed out in '+b.state+' waiting for '+predicate)
}
function encounter(id=0,{assist=false,cycle=0,unlocked=[],floor=0}={}){
  const p=createSave(),events=[]
  p.floor=floor
  p.cycle=cycle
  p.skills.push(...unlocked)
  const b=new Fight(p,id,posKey(p),(name,value)=>events.push({name,value}),assist)
  b.events=events
  until(b,()=>b.state==='idle')
  return b
}
function strike(b,cmd){
  until(b,()=>!b.lock&&!b.stagger&&b.slip<=.12&&b.freeze<=0)
  const hp=b.hp
  b.act(cmd)
  assert.ok(b.punch,'punch '+cmd+' should start')
  until(b,()=>b.punch?.done)
  return hp-b.hp
}
function firstAttack(b){
  until(b,()=>b.state==='wind')
  return b
}
function resolve(b){
  until(b,()=>b.turn>0||b.over)
  return b
}
function slip(b,delay=.02,wrong=false){
  until(b,()=>b.state==='wind'&&!b.fake&&b.time<=delay)
  b.act((b.side===-1)!==wrong?'d':'a')
  return resolve(b)
}
function heldGuard(b){
  b.hold=true
  return resolve(b)
}
function near(a,b){
  assert.ok(Math.abs(a-b)<1e-8,a+' differs from '+b)
}

test('Targeting the defended zone chips HP. A clean hit moves the guard and charges burst',()=>{
  const b=encounter()
  const chip=strike(b,'j')
  assert.ok(chip>0)
  assert.equal(b.events.at(-1).name,'block')
  assert.equal(b.power,0)
  assert.equal(b.combo,0)
  const clean=strike(b,'u')
  assert.ok(clean>chip)
  assert.equal(b.events.at(-1).name,'hit')
  assert.equal(b.guard,0)
  assert.ok(b.power>0)
  const power=b.power
  assert.equal(strike(b,'i'),chip)
  assert.equal(b.power,power)
  assert.equal(b.combo,0)
})

test('Alternating hands to exposed zones builds a combo. Repeating the same hand resets it',()=>{
  const b=encounter()
  strike(b,'u')
  const second=strike(b,'k')
  assert.ok(second>strike(encounter(),'i'))
  assert.equal(b.combo,2)
  strike(b,'i')
  assert.equal(b.combo,1)
  assert.equal(b.longest,2)
  until(b,()=>b.comboTime===0)
  assert.equal(b.combo,0)
})

test('Input buffer accepts one late follow-up but drops an early command',()=>{
  const b=encounter()
  b.act('u')
  b.act('k')
  until(b,()=>!b.lock)
  assert.equal(b.punch,null)
  b.act('j')
  until(b,()=>b.lock<.08)
  b.act('i')
  until(b,()=>b.punch?.hand===1)
  assert.equal(b.high,false)
  assert.equal(b.events.filter(e=>e.name==='punch').length,3)
})

test('Guard drains stamina, heavy attacks drain more, and Brace halves both costs',()=>{
  const normal=heldGuard(encounter()),heavy=heldGuard(encounter(2))
  for(const b of [normal,heavy]){
    assert.equal(b.p.hp,maxhp(b.p))
    assert.equal(b.received,0)
    assert.equal(b.state,'open')
    assert.ok(b.events.some(e=>e.name==='guard'))
    const reduced=heldGuard(encounter(b.id,{unlocked:[7]}))
    near(100-reduced.sp,(100-b.sp)/2)
  }
  assert.ok(heavy.sp<normal.sp)
})

test('Low stamina prevents attacks and cannot fully absorb an incoming blow',()=>{
  const b=firstAttack(encounter())
  b.sp=0
  b.regen=2
  b.act('k')
  assert.equal(b.events.at(-1).name,'tired')
  heldGuard(b)
  assert.ok(b.received>0)
  assert.equal(b.state,'idle')
  assert.equal(b.sp,0)
})

test('Correct late slip gives more burst and a longer opening than a regular slip',()=>{
  const late=slip(encounter()),early=slip(encounter(),.21)
  for(const b of [late,early]){
    assert.equal(b.received,0)
    assert.equal(b.avoids,1)
    assert.equal(b.state,'open')
  }
  assert.equal(late.perfect,1)
  assert.equal(early.perfect,0)
  assert.ok(late.power>early.power)
  assert.ok(late.time>early.time)
  assert.ok(early.time>heldGuard(encounter()).time)
})

test('Slipping toward the fist or slipping too early fails. Afterimage extends the window',()=>{
  const wrong=slip(encounter(),.02,true)
  const early=slip(encounter(),.405)
  for(const b of [wrong,early]){
    assert.ok(b.received>0)
    assert.equal(b.avoids,0)
    assert.equal(b.combo,0)
  }
  const extended=slip(encounter(0,{unlocked:[10]}),.405)
  assert.equal(extended.received,0)
  assert.equal(extended.avoids,1)
})

test('During a counter opening either target connects. Reversal increases the counter damage',()=>{
  const b=slip(encounter())
  const counter=strike(b,b.guard?'j':'u')
  assert.ok(counter>strike(encounter(),'u'))
  assert.equal(b.counters,1)
  assert.equal(b.events.at(-1).name,'counter')
  const upgraded=slip(encounter(0,{unlocked:[10,11]}))
  assert.ok(strike(upgraded,'j')>counter)
})

test('Burst requires a full meter, ignores guard, spends the meter once and opens a follow-up',()=>{
  const b=encounter()
  b.power=99
  b.act('l')
  assert.equal(b.events.at(-1).name,'empty')
  assert.equal(b.punch,null)
  assert.equal(b.power,99)
  b.power=100
  const damage=strike(b,'l')
  assert.ok(damage>strike(encounter(),'i'))
  assert.equal(b.events.at(-1).name,'burst')
  assert.equal(b.power,0)
  assert.equal(b.sp,100)
  assert.equal(b.state,'open')
  strike(b,'u')
  assert.equal(b.counters,1)
})

test('Impact, Rupture, Chain, Charge and Lightweight change the advertised attack properties',()=>{
  const base=encounter(),built=encounter(0,{unlocked:[1,2,3,4,5,12]})
  assert.equal(strike(built,'i')-strike(base,'i'),3)
  assert.equal(built.power-base.power,5)
  assert.equal(built.sp-base.sp,3)
  assert.ok(strike(built,'j')>strike(base,'j'))
  assert.equal(strike(built,'k')-strike(base,'k'),4)
  const cap=encounter(0,{unlocked:[10,12]})
  cap.power=99
  strike(cap,'u')
  assert.equal(cap.power,100)
})

test('Breath increases stamina recovery, Read lengthens wind-up, assist also reduces damage',()=>{
  function recovery(unlocked){
    const b=encounter(0,{unlocked})
    b.sp=25
    for(let i=0;i<30;i++)b.step(tick)
    return b.sp-25
  }
  near(recovery([4])/recovery([]),1.45)
  const base=firstAttack(encounter()),read=firstAttack(encounter(0,{unlocked:[4,6]}))
  const assisted=firstAttack(encounter(0,{assist:true}))
  near(read.time-base.time,.18)
  assert.ok(assisted.time>base.time)
  assert.ok(resolve(assisted).received<resolve(base).received)
})

test('A feint reverses exactly once and the final telegraph gives the correct slip direction',()=>{
  const b=firstAttack(encounter(3))
  assert.equal(b.fake,true)
  assert.equal(b.reveal,false)
  const announced=b.side
  until(b,()=>b.anim.fakeDip>.72)
  assert.equal(b.side,announced)
  until(b,()=>!b.fake)
  assert.equal(b.state,'wind')
  assert.equal(b.side,-announced)
  assert.equal(b.side,b.actual)
  assert.deepEqual(b.events.map(e=>e.name),['bell','warning','warning'])
  slip(b)
  assert.equal(b.perfect,1)
})

test('Only Scout reveals a feint. It changes neither timing nor genuine attacks',()=>{
  const p=createSave()
  p.lp=2
  assert.equal(canUnlock(p,SCOUT),false)
  for(const path of [[4,5],[7,6]]){
    p.skills=[0,...path]
    assert.equal(canUnlock(p,SCOUT),true)
  }
  p.lp--
  assert.equal(canUnlock(p,SCOUT),false)
  for(const assist of [false,true]){
    const plain=firstAttack(encounter(3,{unlocked:[6],assist}))
    const scout=firstAttack(encounter(3,{unlocked:[6,SCOUT],assist}))
    near(plain.time,scout.time)
    assert.equal(plain.reveal,false)
    assert.equal(scout.reveal,true)
    until(scout,()=>!scout.fake)
    assert.equal(scout.reveal,false)
    assert.deepEqual(scout.events.map(e=>e.name),['bell','feint','warning'])
    const real=firstAttack(encounter(0,{unlocked:[SCOUT],assist}))
    assert.equal(real.reveal,false)
    assert.equal(real.events.at(-1).name,'warning')
  }
})

test('An intercept hits the opposite zone, cancels the attack and gives a timed opening',()=>{
  for(const [id,cmd] of [[0,'i'],[2,'k']]){
    const b=firstAttack(encounter(id))
    assert.equal(b.aperture,false)
    until(b,()=>b.aperture&&b.time<.13)
    assert.equal(strike(b,cmd),31)
    assert.equal(b.intercepts,1)
    assert.equal(b.turn,1)
    assert.equal(b.state,'open')
    assert.equal(b.impact.tech,'intercept')
    assert.equal(b.ringside,true)
    near(b.time,1.04)
    near(b.freeze,.23)
    assert.equal(b.power,24)
    until(b,()=>b.breakTime<.53)
    assert.ok(b.anim.breakPose>.9)
    assert.equal(b.ringside,false)
    until(b,()=>b.state==='idle')
    assert.equal(b.received,0)
    assert.equal(b.turn,1)
  }
})

test('Early, late, wrong-zone and buffered punches never receive an intercept bonus',()=>{
  for(const [when,cmd,queued] of [[.7,'u',false],[.107,'u',false],[.4,'k',false],[.4,'i',true]]){
    const b=firstAttack(encounter())
    until(b,()=>b.time<=when)
    b.act(cmd,undefined,queued)
    assert.equal(b.punch.tech,undefined)
    assert.equal(b.windowMove,false)
    resolve(b)
    assert.equal(b.intercepts,0)
    assert.ok(b.received>0)
  }
})

test('Every opponent has a readable opening, never on the false side or a quick second punch',()=>{
  for(const [id,foe] of foes.entries()){
    let found=false
    for(const [index,move] of foe.pattern.entries()){
      const b=encounter(id)
      b.turn=index
      firstAttack(b)
      while(b.state==='wind'){
        if(b.aperture){
          assert.equal(b.side,b.actual)
          assert.equal(b.fake,false)
          assert.ok(!move.endsWith('+'))
          found=true
        }
        b.step(tick)
      }
    }
    assert.ok(found,foe.code)
  }
})

test('Ducking a high punch costs no stamina and primes exactly one rising counter',()=>{
  const b=firstAttack(encounter())
  until(b,()=>b.time<.22)
  b.act('s')
  near(b.duck,.54)
  until(b,()=>b.canRise)
  assert.equal(b.received,0)
  assert.equal(b.ducks,1)
  assert.equal(b.sp,100)
  assert.equal(b.power,25)
  assert.equal(strike(b,'k'),35)
  assert.equal(b.impact.tech,'rising')
  assert.equal(b.power,49)
  near(b.freeze,.24)
  assert.equal(b.canRise,false)
  strike(b,'j')
  assert.equal(b.uppers,1)
  assert.equal(b.impact.tech,undefined)
})

test('An early duck expires. A low punch still lands. Duck is usable even at zero stamina',()=>{
  for(const [id,when,success] of [[0,.88,false],[2,.24,false],[0,.24,true]]){
    const b=firstAttack(encounter(id))
    until(b,()=>b.time<when)
    b.sp=0;b.regen=2
    b.p.protocol=2
    b.act('s')
    assert.ok(b.duck>0)
    resolve(b)
    assert.equal(b.sp,0)
    assert.equal(b.canRise,success)
    assert.equal(b.received===0,success)
    assert.equal(b.avoids,+success)
  }
})

test('KO and defeat stop input, emit one result each, and reach the finished state',()=>{
  const win=encounter(),loss=encounter()
  win.hp=1
  strike(win,'u')
  loss.p.protocol=2
  loss.p.hp=1
  resolve(loss)
  assert.equal(win.hp,0)
  assert.equal(loss.p.hp,0)
  for(const [b,result,event] of [[win,'win','ko'],[loss,'loss','loss']]){
    assert.equal(b.over,result)
    const count=b.events.length
    b.act('j')
    b.act('a')
    until(b,()=>b.finished)
    assert.equal(b.events.length,count)
    assert.equal(b.events.filter(e=>e.name===event).length,1)
  }
})

test('All enemy patterns are playable; the boss changes its first move below half HP',()=>{
  for(const [id,foe] of foes.entries()){
    const b=encounter(id)
    for(const [turn,move] of foe.pattern.entries()){
      b.turn=turn
      b.startWind()
      assert.match(move,/^[LR][HL][*+]?$/)
      assert.equal(b.actual,move[0]==='L'?-1:1)
      assert.equal(b.aim,move[1]==='H')
      assert.equal(b.fake,move.includes('*'))
      assert.ok(b.time>0)
    }
  }
  const boss=firstAttack(encounter(5))
  const first=boss.actual
  boss.hp=Math.floor(boss.max*.49)
  boss.startWind()
  assert.notEqual(boss.actual,first)
  assert.ok(encounter(5,{cycle:1}).max>boss.max)
})

test('Level thresholds, Plating and later cycles update character and enemy stats',()=>{
  const p=createSave()
  const initial=maxhp(p)
  p.xp=99
  assert.equal(level(p),1)
  p.xp++
  assert.equal(level(p),2)
  assert.ok(maxhp(p)>initial)
  const upgraded=maxhp(p)
  p.skills.push(7,8)
  assert.equal(maxhp(p),upgraded+30)
  const rank=enemyLevel(p,0)
  p.cycle++
  assert.ok(enemyLevel(p,0)>rank)
  assert.deepEqual(createSave().skills,[0])
})

// Check actual reachability from each spawn, with undefeated bots and locked
// lifts as obstacles. A bot can be challenged only from a reachable neighbour.
test('Each floor can be cleared in order, including all caches, repairs and the final lift',()=>{
  const p=createSave(),seen=new Set()
  for(const [i,floor] of floors.entries()){
    p.floor=i
    const label=floor.name[1]
    const starts=cells(floor,/@/),exits=cells(floor,/>/),bots=cells(floor,/\d/)
    assert.equal(starts.length,1,label)
    assert.equal(exits.length,1,label)
    if(!i)assert.equal(posKey(p),posKey(p,starts[0].x,starts[0].y))
    assert.equal(remaining(p),bots.length)
    assert.ok(floor.map.every(row=>row.length===floor.map[0].length))
    assert.equal(bots.filter(b=>b.v==='5').length,i===2?1:0)
    function explore(){
      const queue=[starts[0]],visited=new Set([posKey(p,starts[0].x,starts[0].y)])
      const targets=new Set()
      for(const {x,y} of queue){
        for(const [dx,dy] of dirs){
          const nx=x+dx,ny=y+dy,v=floor.map[ny]?.[nx],key=posKey(p,nx,ny)
          if(!v||v==='#'||visited.has(key))continue
          if(v==='>'&&remaining(p))continue
          if(/\d/.test(v)&&!p.done[key]){
            if(v!=='5'||remaining(p)===1)targets.add(key)
            continue
          }
          visited.add(key)
          queue.push({x:nx,y:ny})
        }
      }
      return {visited,targets}
    }
    for(let left=bots.length;left;left--){
      const {targets}=explore()
      assert.ok(targets.size>0,label+' has '+left+' unreachable opponents')
      p.done[targets.values().next().value]=true
      assert.equal(remaining(p),left-1)
    }
    const {visited}=explore()
    for(const {x,y} of cells(floor,/[C+>]/))assert.ok(visited.has(posKey(p,x,y)),label+' at '+x+','+y)
    bots.forEach(({v})=>seen.add(+v))
  }
  assert.deepEqual([...seen].sort(),foes.map((_,id)=>id))
})

test('Skill board starts at Core, uses orthogonal edges and spends exactly the listed LP',()=>{
  const p=createSave()
  assert.deepEqual(p.skills,[0])
  assert.equal(skills[0][2],0)
  assert.equal(new Set(skills.map(([x,y])=>x+','+y)).size,skills.length)
  // Exhaust all single-node connections, including both directions and diagonals.
  for(const [from,[x,y]] of skills.entries()){
    for(const [to,[u,v,cost]] of skills.entries()){
      const neighbour=Math.abs(x-u)+Math.abs(y-v)===1
      const state={skills:[from],lp:cost}
      assert.equal(adjacent(state,to),neighbour)
      assert.equal(canUnlock(state,to),neighbour)
      state.lp=cost-1
      assert.equal(canUnlock(state,to),false)
    }
  }
  p.lp=skills.reduce((sum,s)=>sum+s[2],0)
  while(p.skills.length<skills.length){
    const next=skills.findIndex((_,i)=>canUnlock(p,i))
    assert.ok(next>0,'Every license should be accessible from Core')
    const cost=skills[next][2]
    assert.ok(Number.isInteger(cost)&&cost>0)
    p.lp-=cost
    p.skills.push(next)
    assert.equal(canUnlock(p,next),false,'Cannot repurchase an acquired node')
  }
  assert.equal(p.lp,0)
})

test('Upcoming chain timing follows the cycle offset and the active boss phase',()=>{
  const first=heldGuard(encounter(1))
  const second=heldGuard(encounter(1,{cycle:1}))
  assert.equal(first.chain,true)
  assert.equal(second.chain,false)
  assert.ok(first.time<second.time)
  const boss=encounter(5)
  boss.hp=Math.floor(boss.max*.49)
  heldGuard(boss)
  assert.equal(boss.chain,true)
  assert.equal(heldGuard(encounter(5)).chain,false)
})

test('Each automatic protocol activates only once in a fight and only on its own condition',()=>{
  const heal=encounter()
  heal.p.protocol=0
  const threshold=Math.floor(maxhp(heal.p)*.35)
  heal.p.hp=threshold+1
  heal.step(tick)
  assert.equal(heal.used,false)
  heal.p.hp=threshold
  heal.step(tick)
  assert.equal(heal.p.hp,threshold+22)
  heal.p.hp=threshold
  heal.step(tick)
  assert.equal(heal.p.hp,threshold)
  const stamina=encounter()
  stamina.p.protocol=1
  stamina.regen=.5
  stamina.sp=14
  stamina.step(tick)
  assert.equal(stamina.sp,64)
  stamina.sp=12
  stamina.step(tick)
  assert.equal(stamina.sp,12)
  const meter=encounter()
  meter.p.protocol=2
  slip(meter)
  assert.equal(meter.power,slip(encounter()).power+42)
  for(const b of [heal,stamina,meter]){
    assert.ok(b.used)
    assert.equal(b.events.filter(e=>e.name==='protocol').length,1)
  }
})

// A deterministic playback using public controls. No HP edits, unlocked skills,
// event injection or direct calls to damage resolution in this test.
test('All six opponents can be defeated by reading tells and countering at 30, 60 and 144 fps',()=>{
  for(const fps of [30,60,144]){
    for(const [id,foe] of foes.entries()){
      const p=createSave()
      p.floor=floors.findIndex(f=>f.map.some(row=>row.includes(String(id))))
      const b=new Fight(p,id,'practice',()=>{})
      for(let frame=0;!b.over&&frame<fps*120;frame++){
        if(b.state==='wind'&&!b.fake&&b.time<.06)b.act(b.side===-1?'d':'a')
        if(b.state==='open'&&b.stagger<=0&&!b.lock&&b.sp>=19&&b.slip<=.12){
          b.act(b.power>=100?'l':b.last===1?'j':'k')
        }
        b.step(1/fps)
      }
      const context=foe.name[1]+' at '+fps+' fps'
      assert.equal(b.over,'win',context)
      assert.ok(b.counters>0,context)
      assert.ok(b.avoids>0,context)
      assert.ok(p.hp>0,context)
    }
  }
})

test('Taps and holds evade at zero stamina and never spend stamina or delay regeneration',()=>{
 for(const source of [undefined,'ArrowRight',47]){
  const b=firstAttack(encounter())
  until(b,()=>b.time<.15)
  b.sp=0
  b.regen=.5
  b.act('d',source)
  assert.equal(b.dodging,true)
  assert.equal(b.sp,0)
  assert.equal(b.regen,.5)
  resolve(b)
  assert.equal(b.avoids,1)
  assert.equal(b.received,0)
  assert.equal(b.sp,0)
  until(b,()=>b.sp>0&&!b.slipCD)
  b.releaseSlip()
  const before=b.sp
  b.act('a',source)
  assert.equal(b.dodging,true)
  assert.equal(b.sp,before)
  b.step(tick)
  near(b.sp,before+tick*32)
 }
})

test('A held slip covers five continuous seconds at different tick rates for zero stamina',()=>{
 for(const fps of [30,60,120,144]){
  const b=encounter(2)
  b.act('a','KeyA')
  assert.equal(b.sp,100)
  for(let n=0;n<5*fps;n++){
   assert.equal(b.dodging,true)
   b.step(1/fps)
  }
  assert.equal(b.avoids,1)
  assert.equal(b.perfect,0)
  assert.equal(b.received,0)
  assert.equal(b.dodging,false)
  assert.equal(b.events.filter(e=>e.name==='dodge').length,1)
  b.act('a','KeyA')
  assert.equal(b.dodging,false,'holding beyond timeout must not renew')
  b.releaseSlip('KeyA')
  b.act('a','KeyA')
  assert.equal(b.dodging,true)
  assert.equal(b.events.filter(e=>e.name==='dodge').length,2)
 }
})

test('Releasing a held dodge returns to center. Taps keep their original timing with Afterimage',()=>{
 for(const unlocked of [[],[10]]){
  const b=encounter(0,{unlocked})
  b.act('d',17)
  b.releaseSlip(17)
  near(b.slip,unlocked.length?.56:.44)
  assert.equal(b.slipHold,0)
  until(b,()=>b.timer>.7)
  assert.equal(b.dodging,false)
  b.act('d',18)
  until(b,()=>b.timer>1.5)
  b.releaseSlip(17)
  assert.equal(b.dodging,true)
  b.releaseSlip(18)
  assert.equal(b.dodging,false)
 }
})

test('Holding the wrong direction cannot evade. A fresh opposite input switches sides',()=>{
 const wrong=encounter()
 wrong.act('a','ArrowLeft')
 resolve(wrong)
 assert.ok(wrong.received>0)
 assert.equal(wrong.avoids,0)
 const b=encounter()
 b.act('a',101)
 until(b,()=>b.timer>.9)
 b.act('d',102)
 b.releaseSlip(101)
 resolve(b)
 assert.equal(b.received,0)
 assert.equal(b.avoids,1)
 assert.equal(b.perfect,0)
 assert.equal(b.dir,1)
})

test('Punching from an extended slip releases the dodge and lands a counter',()=>{
 const b=encounter()
 b.act('d','ArrowRight')
 resolve(b)
 assert.equal(b.state,'open')
 assert.ok(b.slipHold>2)
 b.act('k')
 assert.equal(b.dodging,false)
 until(b,()=>b.punch?.done)
 assert.equal(b.counters,1)
 assert.equal(b.slipInput,null)
})

test('A held slip can start on the bell or after recovery, but a canceled input cannot start later',()=>{
 const b=new Fight(createSave(),0,'trial',()=>{})
 b.act('d','KeyD')
 until(b,()=>b.dodging)
 assert.equal(b.sp,100)
 b.releaseSlip('KeyD')
 b.act('a','KeyA')
 assert.ok(b.slipInput.waiting)
 b.releaseSlip('KeyA')
 until(b,()=>b.timer>.8)
 assert.equal(b.dodging,false)
 b.act('j')
 b.act('d',44)
 assert.ok(b.slipInput.waiting)
 until(b,()=>b.dodging)
 assert.equal(b.slipInput.waiting,false)
 b.releaseSlip()
 assert.equal(b.slipInput,null)
})

test('Holding a late input preserves the perfect window without refreshing it',()=>{
 const b=firstAttack(encounter())
 until(b,()=>b.time<.05)
 b.act('d',123)
 resolve(b)
 assert.equal(b.perfect,1)
 assert.equal(b.power,38)
 assert.ok(b.slipHold>4)
})

import {strikePose,CONTACT} from './strike.js'
import {createBoxer} from './boxer.js'
import {createGloves} from './gloves.js'

test('Straight accelerates into contact, carries through and returns to rest',()=>{
 const b=encounter()
 for(const cmd of ['j','k']){
  b.act(cmd)
  const swing=b.punch
  const at=t=>strikePose(swing,swing.duration*(1-t))
  near(at(0).thrust,0)
  assert.ok(at(.04).pull>0)
  assert.ok(at(CONTACT*.5).thrust<.25)
  assert.ok(at(CONTACT).thrust-at(CONTACT*.8).thrust>.29)
  near(at(CONTACT).thrust,1)
  assert.ok(at(.42).thrust>1)
  near(at(1).thrust,0)
  until(b,()=>!b.punch)
 }
})

test('Rapid hits change arcs beyond three punches, but same-hand hits do not extend bonus damage',()=>{
 const b=encounter()
 const sequence=[]
 for(const cmd of ['u','j','i','j','i']){
  strike(b,cmd)
  const hit=b.impact
  sequence.push([hit.variant,hit.tier,hit.stop,b.combo])
 }
 assert.deepEqual(sequence,[['straight',1,.08,1],['hook',2,.096,1],['upper',3,.132,2],['drive',3,.112,3],['hook',3,.132,4]])
 const guarded=encounter()
 strike(guarded,'u')
 strike(guarded,'i')
 assert.equal(guarded.impact.kind,'block')
 strike(guarded,'j')
 assert.equal(guarded.impact.variant,'straight')
 const rested=encounter()
 strike(rested,'i')
 until(rested,()=>!rested.comboTime)
 strike(rested,'j')
 assert.equal(rested.impact.variant,'straight')
})

test('Stop is ordered by force. A finishing jab or one point of chip uses the full KO',()=>{
 const a=encounter(),weights=[]
 for(const [cmd,stop] of [['j',.042],['u',.08],['i',.1],['l',.2]]){
  const b=encounter()
  if(cmd==='l')b.power=100
  strike(b,cmd)
  assert.equal(b.freeze,stop)
  weights.push(b.impact.weight)
 }
 const reversal=slip(a)
 strike(reversal,'k')
 assert.equal(reversal.freeze,.142)
 assert.ok(reversal.impact.weight>weights[2])
 assert.ok(weights.every((v,i)=>!i||v>weights[i-1]))
 for(const cmd of ['u','j']){
  const b=encounter()
  b.hp=1;strike(b,cmd)
  assert.equal(b.over,'win')
  assert.equal(b.impact.ko,true)
  assert.equal(b.freeze,.26)
  for(let i=0;i<30;i++)b.step(tick)
  assert.equal(b.anim.down,0)
  b.act('k')
  until(b,()=>b.anim.down>.9)
  assert.ok(b.impact.age>=.72)
  assert.equal(b.events.filter(x=>x.name==='ko').length,1)
 }
})

test('Hitstop freezes both fighters, stamina and combo clocks without repeating the damage',()=>{
 for(const fps of [30,60,120,144]){
  const b=encounter()
  strike(b,'i')
  const state=()=>[b.time,b.timer,b.lock,b.comboTime,b.power,b.hp,b.regen,b.sp,b.impact.age]
  const frozen=state()
  for(let f=1;f<=Math.floor(.1*fps);f++){
   b.step(1/fps)
   assert.deepEqual(state(),frozen)
  }
  b.step(1/fps)
  assert.ok(b.timer>frozen[1])
  assert.equal(b.events.filter(e=>e.name==='hit').length,1)
 }
})

test('One follow-up survives any input time from contact to recovery, latest command wins',()=>{
 for(const delay of [0,.05,.099,.101,.167,.25,.30]){
  const b=encounter()
  strike(b,'i')
  for(let i=0;i<Math.round(delay/tick);i++)b.step(tick)
  b.act('i')
  b.act('j')
  until(b,()=>b.punch?.hand===-1)
  assert.ok(b.high)
  until(b,()=>!b.punch)
  assert.equal(b.clean,2)
  assert.equal(b.combo,2)
  assert.equal(b.events.filter(e=>e.name==='punch').length,2)
 }
})

test('Projection of the striking pad meets the selected target on phone and desktop',()=>{
 const gloves=createGloves()
 for(const aspect of [390/844,16/9,2.1])for(const hand of [-1,1])for(const variant of ['straight','hook','upper','drive']){
  const swing={duration:.37,hand,high:hand===1,variant}
  const pose=strikePose(swing,swing.duration*(1-CONTACT))
  const target={x:.215*hand,y:swing.high?.49:-.16}
  const tip=gloves.pose(0,{aspect,combat:1,swing,pose,target,press:.8})
  near(tip.x,.5+target.x*.5)
  near(tip.y,.5-target.y*.5)
 }
})

test('Local recoil distinguishes head, body and block. A jab never throws the torso as far as a heavy drive',()=>{
 const bot=createBoxer(0)
 bot.pose(0)
 const head=bot.target(true,1,false),body=bot.target(false,1,false)
 assert.ok(head.y>body.y+.4)
 assert.ok(bot.target(true,1,true).x>bot.target(true,-1,true).x)
 const delta=(high,weight,kind='hit')=>{
  bot.pose(0,{impact:{high,hand:1,weight,age:.075,kind,variant:'straight'}})
  return [head.distanceTo(bot.target(true,1,false)),body.distanceTo(bot.target(false,1,false))]
 }
 const jab=delta(true,.28),hard=delta(true,.94)
 assert.ok(jab[0]>jab[1])
 assert.ok(hard[0]>2*jab[0] && hard[1]>2*jab[1])
 assert.ok(delta(false,.78)[1]>delta(false,.12,'block')[1])
})
