import {createView} from './view.js'
import {Sound} from './sound.js'
import {Fight,SLIP_LIMIT,RANKS} from './fight.js'
import {pad,floors,dirs,foes,skills,createSave,maxhp,level,posKey,cells,remaining,enemyLevel,canUnlock,adjacent} from './data.js'
import {icon,logo} from './icons.js'

const $=id=>document.getElementById(id),storage='dungeon-boxer.v1',audio=new Sound()
const {min,max,round,abs}=Math
let p=createSave(),opt={en:false,mute:false,assist:false,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches}
let b=null,panel='',target=null,selected=1,record=0,win={},busy=0,messageTimer,view,canSave=true,held=''
try{const last=JSON.parse(localStorage.getItem(storage));if(last){p={...p,...last.p};opt={...opt,...last.opt}}}catch{canSave=false}
const tr=(a,b)=>opt.en?b:a,local=a=>a[+opt.en],floor=()=>floors[p.floor],key=(x,y)=>posKey(p,x,y)
const tag=(s,cls='')=>'<kbd class="'+cls+'">'+s+'</kbd>'
const btn=(a,label,cls='',alt='')=>'<button data-act="'+a+'" class="'+cls+'" '+(alt?'aria-label="'+alt+'" title="'+alt+'"':'')+'>'+label+'</button>'
const iconBtn=(a,ic,title,cls='')=>btn(a,icon(ic),'square '+cls,title)
const primary=(a,title,sub='')=>btn(a,sub+title+icon('right'),'primary')
const read=(x,y)=>floor().map[y]?.[x]||'#'
const ahead=()=>{const [dx,dy]=dirs[p.d];let x=p.x+dx,y=p.y+dy;return{x,y,v:read(x,y),key:key(x,y)}}
const marked=(x,y)=>p.visited[key(x,y)]
const hint=(a,c)=>toast(tr(a,c))
function toast(s){$('toast').innerHTML=s;$('toast').className='visible';clearTimeout(messageTimer);messageTimer=setTimeout(()=>$('toast').className='',2100)}
function save(){
 try{localStorage.setItem(storage,JSON.stringify({p,opt}));canSave=true}catch{canSave=false}
}
const records=id=>p.log[id]??={seen:0,wins:0,tries:0,best:0}
function observe(){
 for(const [dx,dy] of dirs)for(let a=0;a<=4;a++){
  let x=p.x+a*dx,y=p.y+a*dy
  if(read(x,y)==='#')break
  p.visited[key(x,y)]=true
  if(a<=3)for(let s of [-1,1])if(read(x+dy*s,y+dx*s)!=='#')p.visited[key(x+dy*s,y+dx*s)]=true
 }
 // A short range scan complements the long sight lines on the minimap.
 for(let a=-3;a<=3;a++)for(let c=-3;c<=3;c++){
  const x=p.x+a,y=p.y+c
  if(abs(a)+abs(c)<=4&&read(x,y)!=='#')p.visited[key(x,y)]=true
 }
 if(!remaining(p)){const lift=cells(floor(),/>/)[0];p.visited[key(lift.x,lift.y)]=true}
 target=ahead()
 if(p.done[target.key]||!/[0-5C+>]/.test(target.v))target=null
 if(target&&/\d/.test(target.v)){let entry=records(+target.v);entry.seen=1}
 save()
}
function map(full){
 let n=11,size=220
 let result='<svg viewBox="0 0 '+size+' '+size+'" class="mapgrid" aria-hidden="true">'
 for(let i=0;i<n;i++)result+='<path d="M0 '+i*20+'h220M'+i*20+' 0v220" stroke="#809fb02e"/>'
 for(let {x,y,v} of cells(floor(),/[^#]/)){
  if(!marked(x,y))continue
  const left=x*20,top=y*20
  result+='<rect x="'+left+'" y="'+top+'" width="20" height="20" fill="#426079bb" stroke="#20374e" stroke-width=".9"/>'
  for(let [dx,dy] of dirs)if(read(x+dx,y+dy)==='#'){
   result+='<path d="M'+(left+10+10*dx-10*dy)+' '+(top+10+10*dy-10*dx)+'l'+20*dy+' '+20*dx+'" stroke="#a4c9de" stroke-width="1.8"/>'
  }
  if(p.done[key(x,y)])continue
  let path=/\d/.test(v)?'<path d="m0-8 8 8-8 8-8-8z" fill="#ff425a" stroke="#ffa0a0"/>':v==='C'?'<path d="m0-7 7 7-7 7-7-7z" fill="#ffda49"/>':v==='+'?'<path d="m0-7v14m-7-7h14" stroke="#51ffc4" stroke-width="5"/>':v==='>'?'<path d="m-7-6 7 5 7-5m-14 7 7 5 7-5" fill="none" stroke="#7efffa" stroke-width="3"/>':''
  if(path)result+='<g transform="translate('+(left+10)+' '+(top+10)+')">'+path+'</g>'
 }
 result+='<g transform="translate('+(p.x*20+10)+' '+(p.y*20+10)+') rotate('+p.d*90+')"><path d="M0-48 28-14 0 0-28-14z" fill="#ffdc391f"/><path d="M0-14 11 10 0 6-11 10z" fill="#ffdf24" stroke="#1b1b16" stroke-width="2"/></g>'
 return result+'</svg>'
}
const protocol=()=>[
 tr('HP 35% 以下で 22 回復','HP ≤ 35%  /  Heal 22 HP'),
 tr('被弾時のランク低下を一度防ぐ','Prevent rank loss on one hit'),
 tr('ジャスト回避でバースト +42','Perfect slip  /  Burst +42')
]
const loc=()=>'<b>B'+(p.floor+1)+'F</b> '+local(floor().name)
function objective(){
 if(remaining(p))return tr('敵を全機倒せ','Defeat all units')+' <strong>'+ (cells(floor(),/\d/).length-remaining(p))+' / '+cells(floor(),/\d/).length+'</strong>'
 return p.floor<2?tr('リフトで次の階へ','Find the lift'):tr('炉心のリフトへ','Find the core lift')
}
function compass(){
 let a=['N','E','S','W'],t=''
 for(let i=-2;i<=2;i++)t+='<span class="'+(!i?'north':'')+'">'+a[(p.d+i+4)%4]+'</span>'
 return '<div id="compass"><div>'+t+'</div><i></i></div>'
}
function label(){
 if(!target)return ''
 const v=target.v
 if(/\d/.test(v))return '<div class="nameplate"><div>'+icon('skull')+'<span>LV.'+pad(enemyLevel(p,+v))+'</span>'+local(foes[+v].name)+'</div>'+icon('down','pointer')+'</div>'
 return '<div class="nameplate item"><div>'+icon(v==='C'?'lp':v==='+'?'plus':'down')+(v==='C'?tr('強化チップ','Skill chip'):v==='+'?tr('修復装置','Repair station'):tr('移送リフト','Transit lift'))+'</div>'+icon('down','pointer')+'</div>'
}
function engage(){
 if(!target)return ''
 let v=target.v
 return primary('f',/\d/.test(v)?tr('戦闘開始','FIGHT'):v==='C'?tr('回収する','COLLECT'):v==='+'?tr('全回復','RESTORE'):remaining(p)?tr('ロック中','LOCKED'):p.floor===2?tr('脱出する','ESCAPE'):tr('次の階へ','DESCEND'),tag('F'))
}
function stats(){
 return '<div id="stats"><div class="player"><b>LV.<em>'+pad(level(p))+'</em></b><span class="playerName">PLAYER</span><span class="lp">'+icon('lp')+' '+pad(p.lp)+' LP</span></div>'+
 '<div class="meter hp">'+icon('heart')+'<div class="track"><i id="hpbar"></i></div><b id="hpval"></b></div>'+
 (b?'<div id="rank"><b id="grade"></b><div class="rankInfo"><div>RANK <span id="gain"></span><strong id="damage"></strong></div><div class="rail"><i id="rankbar"></i></div></div></div>':
 '<div class="meter xp"><em>XP</em><div class="track"><i style="width:'+p.xp%100+'%"></i></div><b>'+p.xp%100+'<small> / 100</small></b></div>')+'</div>'
}
function topMenu(){
 const up=skills.some((s,i)=>canUnlock(p,i))
 return '<div id="tools">'+(!b?iconBtn('g','board',tr('スキルボード','Skill board')+' [G]',up?'notice':'')+iconBtn('r','book',tr('敵図鑑','Field notes')+' [R]'):'')+iconBtn('mute',opt.mute?'mute':'audio',tr('サウンド','Sound')+' [V]')+iconBtn('menu','menu',tr('メニュー','Menu')+' [Esc]')+'</div>'
}
function nav(){
 const act=(a,i,c,txt)=>btn(a,icon(i,c)+tag(a.toUpperCase()),'navkey',txt)
 return '<nav id="nav">'+act('a','rotate','',tr('左旋回','Turn left'))+act('w','up','',tr('前進','Forward'))+act('d','rotate','flip',tr('右旋回','Turn right'))+'</nav>'
}
function controls(){
 const keyBtn=(key,label,cls='')=>btn(key,tag(key.toUpperCase())+label,cls)
 return '<div id="fightpad"><div class="slips">'+keyBtn('a','◀ '+tr('左回避','SLIP L'))+keyBtn('d',tr('右回避','SLIP R')+' ▶')+keyBtn('s',tr('↓ 潜る','↓ DUCK'),'duck')+keyBtn('space',tr('ガード','GUARD'),'guard')+'</div><div class="punches">'+keyBtn('j',tr('左 顔','L HIGH'))+keyBtn('k',tr('右 顔','R HIGH'))+keyBtn('u',tr('左 胴','L BODY'))+keyBtn('i',tr('右 胴','R BODY'))+'</div>'+btn('l',tag('L')+' BURST <span id="power">0</span>','force')+'</div>'
}
function show(){
 document.documentElement.lang=opt.en?'en':'ja'
 $('game').className=(b?'fighting':'exploring')+(opt.reduce?' reduced':'')
 let html='<div class="shade"></div><div id="hurt"></div><div class="brand">'+logo+'<span>DUNGEON <b>BOXER</b></span></div>'+stats()+topMenu()
 if(!b){
  html+=compass()+btn('m','<div class="floor">'+loc()+icon('expand')+'</div>'+map(false)+'<div class="coords">X '+pad(p.x)+'　 Y '+pad(p.y)+'<span> M </span></div>','minimap',tr('マップを開く','Open map'))+
   '<div class="objective">'+icon('target')+objective()+'</div>'+label()+'<div id="action">'+engage()+'</div>'+nav()
 }else{
  const f=foes[b.id]
  html+='<div id="opponent"><div>'+icon('skull')+'<small>LV.'+pad(enemyLevel(p,b.id))+'</small>'+local(f.name)+'<span id="foehp"></span></div><div class="track"><i id="foebar"></i></div></div><div id="cue"></div><div id="opportunity"></div><div id="technique"></div><div id="combo"></div><div id="signals"></div>'+controls()
 }
 $('game').innerHTML=html+ '<div id="toast" role="status"></div><div id="modal"></div>'
 hud()
 if(panel)dialog(panel)
}
function setText(id,s){if($(id).innerHTML!==String(s))$(id).innerHTML=s}
const tint=rank=>'#'+RANKS[rank].color.toString(16).padStart(6,'0')
function rankHud(){
 const tier=b.rank,grade=RANKS[tier],next=RANKS[tier+1],el=$('rank')
 const value=next?(b.style-grade.at)/(next.at-grade.at):1
 if(el.dataset.tier!==String(tier)){
  const up=tier>Number(el.dataset.tier)
  el.dataset.tier=tier
  el.style.setProperty('--tint',tint(tier))
  setText('grade',grade.name)
  setText('damage','×'+grade.mul.toFixed(2))
  if(up&&!opt.reduce){
   $('grade').animate([{scale:'1.14 1.3',rotate:'-4deg',color:'white'},{scale:'.9',offset:.6},{scale:'1'}],{duration:295})
   el.animate([{filter:'brightness(1.55)'},{filter:'brightness(1)'}],{duration:370})
  }
 }
 const hit=b.impact
 const gain=hit&&hit.kind!=='block'&&hit.age<.48?hit.gain:0
 setText('gain',!next?'MAX':gain>0?'+'+Math.round(gain):Math.floor(b.style)+' / '+next.at)
 $('rankbar').style.transform='scaleX('+value+')'
}
function hud(){
 const hp=maxhp(p)
 $('hpbar').style.width=p.hp/hp*100+'%'
 setText('hpval',p.hp+'<small> / '+hp+'</small>')
 if(!b)return
 rankHud()
 const {state,side,time,full,guard,combo,hp:foehp,power}=b
 setText('foehp',foehp);$('foebar').style.width=foehp/b.max*100+'%'
 const film=b.ringside&&!opt.reduce,op=b.aperture,rise=b.canRise
 $('game').classList.toggle('ring',film)
 $('game').classList.toggle('decided',!!b.over)
 const technique=b.punch&&!b.punch.done?b.punch:b.impact
 const inShot=b.ringside&&!b.over
 const suffix=technique?.tech==='rising'?'RISING UPPER':technique?.tech==='intercept'?'INTERCEPT':'BURST'
 setText('technique',inShot?suffix:'')
 const call=op?tr('迎撃　','STOP　')+(b.aim?tr('胴 U / I','BODY U / I'):tr('顔 J / K','HEAD J / K')):rise?tr('打ち上げ　顔 J / K','UPPER　J / K'):''
 setText('opportunity',call)
 const choice=op?(b.aim?'ui':'jk'):rise?'jk':''
 $('fightpad').querySelectorAll('.punches button').forEach(el=>el.classList.toggle('mark',choice.includes(el.dataset.act)))
 const low=$('fightpad').querySelector('.duck')
 low.classList.toggle('go',b.duck>0)
 low.classList.toggle('under',!b.duck&&!b.duckCD&&b.aim&&state==='wind'&&time<.41)
 let s='',c=''
 if(b.over){s=b.over==='win'?(b.freeze>0?'':'K.O.'):'DOWN';c=b.over==='win'?'finish victory':'finish'}
 else if(state==='intro'){s='FIGHT!';c='finish'}
 else if(state==='strike'&&b.resolved){s=b.report>0?'OK!':'HIT';c=b.report>0?'opening':'warn'}
 else if(state==='wind'||state==='strike'){
  const now=time<=(b.has(10)?.46:.34)||state==='strike'
  if(b.reveal){s=tr('看破　フェイント','SCOUT　FEINT');c='feint'}
  else {c=now?'warn now':'warn';s=(side===1?'◀ A　':'')+(now?tr('今だ！','NOW!'):tr('回避','SLIP'))+(side===-1?'　D ▶':'')}
  if(!b.reveal)s='<small>'+ (b.aim?tr('顔','HIGH'):tr('胴','LOW'))+'</small>'+s
  s+='<i style="width:'+round(100*(state==='strike'?1:1-time/full))+'%"></i>'
 }else if(state==='open'){s=b.breakTime?tr('体勢崩し！','STAGGER!'):b.chain?tr('追撃に注意','DOUBLE!'):tr('反撃！','COUNTER!');c=b.chain?'chain':'opening'}
 else{s=guard?tr('胴を狙え　U / I','BODY　U / I'):tr('顔を狙え　J / K','HEAD　J / K');c='idle'}
 if(rise||inShot){s='';c=''}
 setText('cue',s);$('cue').className=c;
 $('fightpad').querySelectorAll('.slips [data-act=a],.slips [data-act=d]').forEach(el=>{
  const pressed=b.slipHold>0&&el.dataset.act===(b.dir<0?'a':'d')
  el.classList.toggle('go',!pressed&&c==='warn now'&&el.dataset.act===(side===1?'a':'d'))
  el.classList.toggle('evading',pressed)
  if(pressed){
   el.style.setProperty('--remaining',b.slipHold/SLIP_LIMIT)
   el.dataset.remaining=(Math.ceil(b.slipHold*10)/10).toFixed(1)+'s'
  }else if(el.dataset.remaining){
   delete el.dataset.remaining
   el.style.removeProperty('--remaining')
  }
 })
 setText('combo',combo>=2?'<b>'+combo+'</b> HIT':'')
 setText('power',power===100?'READY':power+'%');$('power').parentNode.classList.toggle('ready',power===100)
}
function event(type,n){
 if(type==='slipEnd'){hint('もう一度押すと回避','Release and press again to slip');return}
 if(type==='hurt')view.impact(type)
 if(!['slipped','protocol','empty'].includes(type))audio.play(type,type==='punch'?b.punch:b?.impact)
 if(type==='protocol'){audio.play('loot');toast(icon('bolt')+protocol()[p.protocol]);return}
 if(type==='empty'){hint('バースト未充填','Burst not ready');return}
 if(!b||!$('signals'))return
 const title={hit:'',hurt:'−',burst:'BURST ',counter:'COUNTER ',block:'BLOCK ',perfect:'PERFECT',slipped:'SLIP',guard:n?'GUARD −':'GUARD'}[type]
 if(title===undefined)return
 if(type==='hurt'){$('hurt').animate([{opacity:.88},{opacity:0}],{duration:520})}
 const tag=document.createElement('strong')
 tag.className=type;tag.textContent=title+(n||'')
 tag.style.left=(type==='hurt'?46:b.last===1?68:30)+'%'
 if(['hit','counter','burst','block'].includes(type)){
  const hit=b.impact
  if(b.ringside&&!opt.reduce)tag.style.left='73%'
  tag.classList.add('contact')
  tag.style.setProperty('--mass',Math.min(1.15,hit.weight))
  tag.style.top=(hit.high?35:49)+'%'
  if(hit.ko)return
  if(hit.promoted)audio.play('rank',hit)
  if(hit.tech)tag.textContent=n
 }
 $('signals').append(tag);setTimeout(()=>tag.remove(),740)

}
function dialog(name){
 panel=name
 if(b){b.hold=false;b.releaseSlip()}
 pointerGuard=null;held=''
 if(!name){$('modal').innerHTML='';return}
 let title='',txt='',eyebrow='',close=true
 const row=(action,ic,s,end='')=>btn(action,icon(ic)+s+'<span>'+end+'</span>','row')
 const stat=(title,v)=>'<div>'+title+'<b>'+v+'</b></div>'
 const note=s=>'<p>'+s+'</p>'
 if(name==='menu'){
  title=tr('メニュー','Menu');eyebrow='PAUSE'
  txt=primary('close',tr('ゲームに戻る','Resume'))+
   row('help','eye',tr('操作とルール','How to play'),'?')+
   (!b?row('g','board',tr('スキルボード','Skill board'),p.lp+' LP')+row('r','book',tr('敵図鑑・模擬戦','Field notes & sparring'),Object.keys(p.log).length+' / 6')+row('m','compass',tr('フロアマップ','Floor map'),'B'+(p.floor+1)+'F'):'')+
   row('lang','core','言語 / Language',opt.en?'EN':'日本語')+
   row('mute',opt.mute?'mute':'audio',tr('サウンド','Sound'),opt.mute?'OFF':'ON')+
   row('reduce','wind',tr('画面揺れを抑える','Reduce motion'),opt.reduce?'ON':'OFF')+
   (!b?row('assist','shield',tr('アシスト　予兆延長・被害軽減','Assist · slower tells, less damage'),opt.assist?'ON':'OFF')+row('reset','rotate',tr('最初から','Start over')):row('retreat','rotate',tr('戦闘をやめる','Leave fight')))+
   note(canSave?tr('探索の進行はこのブラウザに自動保存されます。','Exploration saves automatically on this browser.'):tr('ブラウザ保存を利用できません。','Storage unavailable in this browser.'))
 }else if(name==='help'){
  title=tr('操作とルール','How to play');eyebrow='FIELD MANUAL'
  txt=[
   ['01　'+tr('迷宮を進む','Explore'),tr('W または ↑ で前進。A / D または ← / → で旋回。戻るときは同じ方向に2回旋回して前進。F で正面の敵と戦うか、装置を使う。M で地図を開く。全機を倒してリフトへ進もう。','W or ↑ to move forward. A/D or ←/→ to turn. Turn twice to go back. F to fight or use a device. M opens the map. Defeat every unit, then take the lift.')],
   ['02　'+tr('ガードの隙を突く','Punch through'),tr('顔には J / K、胴には U / I。構えが変わったら上下を打ち分ける。続けて当てると拳の軌道が変化。左右交互なら威力も上がる。命中時に次の一打を入力できる。防がれてもそのまま次の一打を出せる。','J/K to the head, U/I to the body. Switch targets when the guard shifts. Chain hits for different punches. Alternate hands for extra damage. Queue the next punch on contact. Even a blocked hit can lead straight into a follow-up.')],
   ['03　'+tr('かわして反撃','Slip and counter'),tr('矢印の方向に A / D または ← / → で回避。長押しで最長5秒。続けるには離して再入力。直前に押すとジャスト回避。肩の引き直しに注意。看破を取るとフェイントを事前に表示。回避中もパンチで反撃できる。Space 長押しでガード。重い拳はダメージが約 1/4 残る。バースト満タンで L を押すとガードを貫く。','Follow the arrow with A/D or ←/→. Hold for up to 5s. Release and press again to repeat. Time a perfect slip just before impact. Watch for a shoulder hitch. Scout reveals feints early. Punch to counter, hold Space to block (heavy blows still deal about 25% damage) or use L at full power to break guard.')],
   ['04　'+tr('先手を取る','Interrupt'),tr('青い輪が出たら、顔なら J / K、胴なら U / I をその瞬間に押す。拳を引いて待ち、攻撃を迎撃すると相手が崩れる。連打の予約では迎撃できない。','Watch for a blue ring. Strike the marked head (J/K) or body (U/I) to interrupt and stagger. Wait for the opening. Queued punches cannot intercept.')],
   ['05　'+tr('潜って打ち上げる','Duck and rise'),tr('顔へのパンチに合わせて S / ↓ または「潜る」を1回。くぐった直後の一発を J / K で顔に返すとライジングアッパー。胴打ちは潜れない。大技も一人称で見るには「画面揺れを抑える」をオン。','Tap S, ↓ or Duck just before a high strike. Answer immediately with J/K for a rising uppercut. Body blows still connect. Enable Reduce motion to stay in first person.')],
   ['06　'+tr('ランクで威力を上げる','Raise your rank'),tr('D から SSS までの7段階。左右と上下の打ち分けで加点。迎撃・アッパー・バーストは各 +22。同じ技を続けると +0、2打前と同じなら +2。昇格した拳から最大 1.60 倍。防がれた拳は加点も減点もなし。被弾で −25。最後の加点から 1.8 秒後に減り始める。敵の予備動作・攻撃中とヒットストップ中は減らない。','Climb D to SSS by changing hands and targets. Intercepts, rising uppers and bursts earn 22 points. Repeating the last move earns 0, repeating two hits back earns 2. Damage scales up to ×1.60 on the very hit that ranks up. Blocked punches score nothing. Take a hit and lose 25. Decay starts after 1.8s. Enemy wind-ups, strikes and hitstop pause decay.')],
   ['07　'+tr('機体を育てる','Build your boxer'),tr('G でスキルボードを開き、LP で隣接マスを解放。自動支援は1試合1回。R で敵の癖を読み返して再戦できる。画面上の各ボタンでも操作可能。','G opens the board. Spend LP on adjacent nodes. One automatic support per match. R to review notes or spar. On-screen buttons work too.')]]
   .map(([h,s])=>'<h3>'+h+'</h3>'+note(s)).join('')+primary('close',tr('ゲームに戻る','Resume'))
 }else if(name==='m'){
  title=loc();eyebrow='SECTOR MAP'
  txt='<div class="bigmap">'+map(true)+'</div><div class="legend">'+['#ffdf24','#ff425a','#51ffc4','#ffda49','#7efffa'].map((c,i)=>'<span style="color:'+c+'">'+['▲','◆','✚','◇','▼'][i]+' '+tr(['現在地','敵','回復','チップ','リフト'][i],['You','Foe','Repair','Chip','Lift'][i])+'</span>').join('')+'</div>'+note(objective())+note(tr('周辺と直線上の通路を記録。上が北。','Nearby and visible passages are recorded. North is up.'))
 }else if(name==='g'){
  title=tr('スキルボード','Skill board');eyebrow='LV.'+pad(level(p))+'  /  '+(p.xp%100)+' EXP  /  '+pad(p.lp)+' LP'
  const s=skills[selected],has=p.skills.includes(selected),avail=canUnlock(p,selected)
  txt='<div class="skillgrid">'+skills.map(([x,y,c,ic,j,en],i)=>'<button data-act="node'+i+'" style="grid-column:'+(x+3)+';grid-row:'+(y+3)+'" class="node '+(p.skills.includes(i)?'owned':adjacent(p,i)?'near':'far')+(i===selected?' active':'')+'">'+icon(ic)+'<small>'+tr(j,en)+'</small></button>').join('')+'</div>'+
  '<div class="details"><strong>'+s[4+(+opt.en)]+'　'+s[2]+' LP</strong>'+note(s[6+(+opt.en)])+'</div>'+
  (avail?primary('buy',tr('解放する','Unlock')):note(has?tr('取得済み','Acquired'):!adjacent(p,selected)?tr('上下左右の隣接マスから解放','Unlock a neighboring node first'):tr('LP が不足しています','More LP needed')))+
  row('protocol','bolt',tr('自動支援','Auto support'),protocol()[p.protocol]+'　›')+
  note(tr('タップで支援を切替。条件成立時に1戦1回発動。','Tap to cycle. Triggers once per fight.'))+
  (p.skills.length>1?row('refund','rotate',tr('振り直す','Refund board'),p.skills.reduce((a,i)=>a+skills[i][2],0)+' LP'):'')
 }else if(name==='r'){
  title=tr('敵図鑑','Field notes');eyebrow='DATABASE / '+Object.keys(p.log).length+' OF 6'
  txt='<div class="roster">'+foes.map((f,i)=>'<button style="--tint:'+(p.log[i]?f.color:'#636c79')+'" data-act="log'+i+'" class="'+(record===i?'chosen':'')+'">'+icon(p.log[i]?'skull':'lock')+pad(i+1)+'</button>').join('')+'</div>'
  const e=p.log[record],f=foes[record]
  txt+=e?'<h3 style="color:'+f.color+'">'+local(f.name)+'</h3>'+note(e.tries?local(f.tip):tr('交戦すると攻略情報を記録する。','Engage to record its fighting style.'))+
   '<div class="results">'+stat(tr('交戦','FIGHTS'),e.tries)+stat(tr('勝利','WINS'),e.wins)+stat(tr('最速','BEST'),e.best?e.best.toFixed(1)+'s':'—')+'</div>'+
   (e.wins?primary('spar',tr('模擬戦','Spar'))+note(tr('HP 全快で挑戦。終了時に元の HP に戻る。LP・経験値・戦績は変化しない。','Spar at full HP. Your HP is restored afterward. No rewards or record changes.')):''):note(tr('未確認の機体。正面から接近すると登録される。','Unknown unit. Face it from one tile away to log it.'))
 }else if(name==='win'||name==='loss'){
  close=false
  const victory=name==='win',f=foes[win.id]
  title=victory?'KNOCKOUT':'DOWN';eyebrow=(win.spar?'SPARRING / ':'')+f.code
  txt='<div class="results bout"><div>BEST RANK<b style="color:'+tint(win.bestRank)+'">'+RANKS[win.bestRank].name+'</b></div>'+stat('TIME',win.time.toFixed(1)+'s')+stat('COMBO',win.longest)+stat('COUNTER',win.counters)+stat('PERFECT',win.perfect)+'</div>'
  if(win.intercepts||win.uppers)txt+=note(tr('迎撃 ','Intercepts ')+win.intercepts+'　／　'+tr('ライジングアッパー ','Rising uppers ')+win.uppers)
  if(victory&&!win.spar){
   txt+='<h3>+'+win.lp+' LP　+'+win.xp+' EXP　+'+win.heal+' HP</h3>'+(win.lp===3?note(tr('ジャスト回避または無傷で +1 LP 加算済み','Includes +1 LP for a perfect slip or no damage')):'')+note((win.level?'LEVEL UP　LV.'+pad(level(p))+'　':'')+objective())+primary('close',tr('探索を続ける','Continue'))+row('g','board',tr('スキルボード','Skill board'),p.lp+' LP')
  }else{
   txt+=note(local(f.tip))+primary('retry',tr('再挑戦','Retry'))+row('close','rotate',tr('探索に戻る','Return to maze'))+(!win.spar?note(tr('HP は全回復。マップと敵の記録を保持。','Full HP restored. Map and notes retained.')):'')
  }
 }else if(name==='clear'){
  title='ALL CLEAR';eyebrow='DUNGEON BOXER / RUN '+pad(p.cycle+1)
  txt=note(tr('全3層を制覇。スキルと図鑑を引き継いで、攻撃パターンが変化する次の周回へ進めます。','All three sectors cleared. Keep your skills and notes for the next run with altered patterns.'))+
  '<div class="results">'+stat('WINS',p.wins)+stat('LEVEL',level(p))+stat('SKILL',p.skills.length+'/'+skills.length)+'</div>'+primary('cycle',tr('次の周回へ','New cycle'))+row('close','rotate',tr('探索に戻る','Return to maze'))
 }else{
  title=tr('確認','Confirm');eyebrow='SYSTEM'
  txt=note(name==='reset'?tr('進行状況、育成、図鑑を消去して最初から遊びますか？','Erase this save, all progress and records?'):name==='refund'?tr('全スキルを解除し、使った LP を回収しますか？','Reset all skills and return spent LP?'):tr('試合前の HP に戻して探索を再開しますか？','Return to the maze with pre-fight HP?'))+primary('yes',tr('実行する','Confirm'))+row('close','rotate',tr('キャンセル','Cancel'))
 }
 $('modal').innerHTML='<div class="dim"><section role="dialog" aria-modal="true" class="window '+name+'"><header><small>'+eyebrow+'</small><h2>'+title+'</h2>'+(close?iconBtn('close','close',tr('閉じる','Close')):'')+'</header><div class="content">'+txt+'</div></section></div>'
}
function move(act){
 let turn=act==='a'?-1:act==='d'?1:0
 if(turn){p.d=(p.d+turn+4)%4;audio.play('turn')}
 else{
  const [dx,dy]=dirs[p.d]
  let x=p.x+dx,y=p.y+dy,v=read(x,y)
  if(v==='#'){audio.play('wall');return}
  if(/[0-5C+>]/.test(v)&&!p.done[key(x,y)]){
   use()
   return
  }
  p.x=x;p.y=y;audio.play('walk')
 }
 busy=.216;observe();show()
}
function use(){
 if(!target)return
 const {v,key:k}=target
 if(/\d/.test(v)){
  if(v==='5'&&remaining(p)>1){hint('他の敵を全機倒すと挑戦可能','Defeat all other units first');return}
  fight(+v,k);return
 }
 if(v==='>'){
  if(remaining(p)){hint('この階の敵を全機倒せ','Defeat all units on this floor');return}
  if(p.floor===2){audio.play('clear');dialog('clear');return}
  changeFloor(p.floor+1);return
 }
 p.done[k]=true
 if(v==='C')p.lp+=2
 else p.hp=maxhp(p)
 observe();show();audio.play('loot');toast(v==='C'?icon('lp')+' +2 LP':'HP MAX')
}
function changeFloor(index){
 p.floor=index;let origin=cells(floor(),/@/)[0]
 p.x=origin.x;p.y=origin.y;p.d=0;p.hp=maxhp(p);panel='';busy=.45
 observe();show();audio.play('lift');toast(loc())
}
function fight(id,k,spar=false){
 if(!spar){records(id).tries++;save()}
 panel='';held=''
 b=new Fight(p,id,k,event,opt.assist);b.spar=spar;b.startHP=p.hp
 if(spar)p.hp=maxhp(p)
 audio.play('engage');show()
}
function result(){
 const {id,key:k,over,timer,perfect,longest,counters,intercepts,uppers,bestRank,received,spar,startHP}=b
 win={id,k,time:timer,perfect,longest,counters,intercepts,uppers,bestRank,spar}
 if(spar)p.hp=startHP
 else if(over==='win'){
  const e=records(id),lv=level(p)
  win.xp=70+id*10;win.lp=2+ +(perfect>0||received===0)
  p.xp+=win.xp;p.lp+=win.lp;p.wins++;e.wins++
  e.best=e.best?min(timer,e.best):timer
  win.heal=min(maxhp(p)-p.hp,22+(p.skills.includes(9)?25:0))
  p.hp+=win.heal;win.level=lv!==level(p);p.done[k]=true
 }else p.hp=maxhp(p)
 b=null;panel=over;observe();show()
 if(over==='win')audio.play(win.level?'level':'win')
}
function action(a,source){
 if(!a||b?.over)return
 if(a==='mute'){opt.mute=!opt.mute;audio.setMute(opt.mute);audio.unlock();if(!b)save();show();return}
 if(a==='close'||a==='menu'){
  if(panel==='loss'||panel==='win'){dialog('');return}
  if(panel)dialog('');else dialog('menu')
  audio.play('select');return
 }
 if(a==='yes'){
  if(panel==='retreat'&&b){p.hp=b.startHP;b=null;panel='';observe();show()}
  if(panel==='refund'){p.lp+=p.skills.reduce((n,i)=>n+skills[i][2],0);p.skills=[0];p.hp=min(p.hp,maxhp(p));panel='g';save();show()}
  if(panel==='reset'){p=createSave();record=0;selected=1;changeFloor(0)}
  return
 }
 if(['help','retreat','reset','refund'].includes(a)){dialog(a);return}
 if(['lang','reduce','assist'].includes(a)){
  let s=a==='lang'?'en':a
  opt[s]=!opt[s];if(!b)save();show();return
 }
 if(b){if(!panel){if(a==='space')b.hold=true;else b.act(a,source)}return}
 if(['m','g','r'].includes(a)){
  if(a==='r'&&!p.log[record])record=Number(Object.keys(p.log)[0]||0)
  dialog(panel===a?'':a);audio.play('select');return
 }
 if(panel){
  if(a==='cycle'){p.cycle++;p.visited={};p.done={};changeFloor(0);return}
  if(a==='spar'){fight(record,'simulation',true);return}
  if(a==='retry'){fight(win.id,win.k,win.spar);return}
  if(a.startsWith('node')){selected=+a.slice(4);dialog('g')}
  if(a.startsWith('log')){record=+a.slice(3);dialog('r')}
  if(a==='protocol'){p.protocol=(p.protocol+1)%3;save();dialog('g')}
  if(a==='buy'&&canUnlock(p,selected)){
   p.skills.push(selected);p.lp-=skills[selected][2];if(selected===8)p.hp+=30
   audio.play('unlock');save();show();return
  }
  audio.play('select');return
 }
 if(busy>0)return
 if(a==='w'||a==='a'||a==='d')move(a)
 if(a==='f')use()
}
function press(a,source){audio.unlock();action(a,source)}
let pointerGuard
document.addEventListener('pointerdown',e=>{
 const el=e.target.closest('button')
 if(!el||e.button!==0)return
 const a=el.dataset.act
 if(!panel&&b&&!['mute','menu'].includes(a)){
  e.preventDefault()
  if(a==='space')pointerGuard=e.pointerId
  if(el.hasPointerCapture(e.pointerId)===false&&e.isTrusted)el.setPointerCapture(e.pointerId)
  press(a,e.pointerId)
 }
})
document.addEventListener('click',e=>{
 const el=e.target.closest('button')
 if(!el||(!panel&&b&&!['mute','menu'].includes(el.dataset.act)&&e.detail))return
 press(el.dataset.act)
})
function liftFinger(e){
 b?.releaseSlip(e.pointerId)
 if(b&&pointerGuard===e.pointerId){b.hold=false;pointerGuard=null}
}
document.addEventListener('lostpointercapture',liftFinger)
document.addEventListener('contextmenu',e=>{if(e.target.closest('#fightpad'))e.preventDefault()})
document.addEventListener('pointerup',liftFinger);document.addEventListener('pointercancel',liftFinger)
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||!view)return
 if(panel&&e.target.closest?.('#modal button')&&['Enter','Space'].includes(e.code))return
 const a=({ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d',Space:'space',KeyV:'mute',Escape:'menu',Enter:'f',Slash:'help'})[e.code]||e.code.replace('Key','').toLowerCase()
 if(a==='s'&&!b)return
 if(!['space','menu','mute','help',...'wasdfjkuilgmr'].includes(a))return
 e.preventDefault();if(e.repeat)return
 if(panel&&a==='f'&&['win','loss','menu','clear'].includes(panel)){press(panel==='loss'?'retry':'close');return}
 if(!panel&&!b&&a==='w'){held=a;heldDelay=.2}
 press(a,e.code)
})
document.addEventListener('keyup',e=>{
 b?.releaseSlip(e.code)
 if(e.code==='Space'&&b)b.hold=false
 const key=({ArrowUp:'w'})[e.code]||e.code.replace('Key','').toLowerCase()
 if(key===held)held=''
})
function pause(){held='';if(b&&!b.over&&!panel)dialog('menu')}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('blur',pause)
let last=performance.now(),heldDelay=.22
function frame(t){
 const dt=min(.075,max(0,(t-last)/1000));last=t
 if(!panel){
  busy-=dt
  if(held&&busy<=0&&!b){heldDelay-=dt;if(heldDelay<0){if(held==='w'&&target)held='';else action(held);heldDelay=.055}}
  if(b){
   for(let rest=dt;rest>0;rest-=1/120)b.step(min(rest,1/120))
   hud()
   if(b.finished)result()
  }
  view.draw(p,b,dt,opt.reduce)
 }
 requestAnimationFrame(frame)
}
async function boot(){
 try{
  await Promise.all(['Display','Stencil','Tech','Race'].map(s=>document.fonts.load('16px '+s)))
  view=createView($('view'));audio.setMute(opt.mute)
  observe();show();view.draw(p,b,0,opt.reduce);last=performance.now();requestAnimationFrame(frame)
 }catch(e){
  $('game').innerHTML='<section class="error">DUNGEON BOXER<br>描画を開始できません。ブラウザを更新して再読み込みしてください。<br>Could not start the renderer. Update your browser and reload.</section>';console.error(e)
 }
}
boot()
