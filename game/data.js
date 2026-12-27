// Rows are north to south. A lettered lift opens when the sector is clear.
export const floors = [
 {name:['地下搬送路','Transit Works'],hue:'#25edff',alt:'#ff622e',map:[
 '###########',
 '#..+##...>#',
 '#.#.##.##.#',
 '#.#....1..#',
 '#.###.###.#',
 '#...#.#...#',
 '###.#.###.#',
 '#...#0#...#',
 '#.#.#@#.#.#',
 '#C#.....#C#',
 '###########']},
 {name:['冷却プラント','Cryo Plant'],hue:'#73a4ff',alt:'#ff50cd',map:[
 '###########',
 '#>..#C#...#',
 '###.#.#.#.#',
 '#...3...#+#',
 '#.#####.#.#',
 '#.#C....#.#',
 '#.#.###.#.#',
 '#...2.#.0.#',
 '#.###.###.#',
 '#...#@....#',
 '###########']},
 {name:['炉心闘技場','Core Arena'],hue:'#ff6644',alt:'#ffcd36',map:[
 '###########',
 '#...#>#...#',
 '#.#.#5#.#.#',
 '#C#.....#C#',
 '###.###.###',
 '#...#.#...#',
 '#.###.###.#',
 '#.2..4..1.#',
 '#.###.###.#',
 '#..+#@#...#',
 '###########']}]
export const dirs=[[0,-1],[1,0],[0,1],[-1,0]]
// Each attack denotes arm on screen (L or R), target (H/L), timing and damage.
// A trailing * telegraphs a change of side. The next punch comes faster with '+'.
export const foes=[
 {name:['ジャンク・ナックル','Junk Knuckle'],code:'JUNK KNUCKLE',hp:154,guard:1,color:'#ffad15',pattern:['LH','RH','LH','RL'],tip:['左の肩が上がったら右へ。顔を守っている間はボディを打て。','Slip right when its left shoulder rises. Work the body under a high guard.']},
 {name:['ネオン・マンティス','Neon Mantis'],code:'NEON MANTIS',hp:190,guard:0,color:'#fc509f',pattern:['RH','LH+','RL','LH'],tip:['右、左の速い二連打。初撃をガードし、次をかわしてから反撃。','A fast right-left pair. Block the first, slip the second and counter.']},
 {name:['フロスト・ウォール','Frost Wall'],code:'FROST WALL',hp:235,guard:1,color:'#ccf5ff',pattern:['RL','LL','RH','RL'],tip:['重いボディでガードを崩す。遅い踏み込みに合わせて回避。','Its body blows drain guard. Time your slip to the late lunge.']},
 {name:['ヴェイル・ゴースト','Veil Ghost'],code:'VEIL GHOST',hp:218,guard:0,color:'#1bffcc',pattern:['LH*','RH','RL*','LH+'],tip:['フェイント中は黄色。赤い矢印で確定するまで左右を決めない。','Yellow signals a feint. Wait for the red arrow before you slip.']},
 {name:['レッド・オックス','Red Ox'],code:'RED OX',hp:285,guard:1,color:'#ff4141',pattern:['LL','RH+','LH','RL*'],tip:['重い左の直後に速い右。最初の回避でゲージを貯め、二撃目の後に放て。','A fast right follows a heavy left. Bank power on the first slip and spend it after the second.']},
 {name:['クラウン・ゼロ','Crown Zero'],code:'CROWN ZERO',hp:390,guard:1,color:'#ffe269',pattern:['RH*','LL','RH+','LH*','RL','LH+'],tip:['半壊すると連撃の順が変わる。フェイントの後の確定表示を見て動け。','Below half HP its attack order changes. Read the final direction after the feint.']}
]
export const skills=[
 [0,0,0,'core','起動核','Core','左右の打撃と回避を使用可能。','Punch and slip in either direction.'],
 [-1,0,2,'fist','強打','Impact','右の打撃に基礎威力 +3。','Base power +3 for right punches.'],
 [-2,0,4,'burst','破砕','Rupture','敵がガードした時のダメージ +4。','Deal 4 extra damage through guard.'],
 [-1,-1,3,'chain','連携','Chain','左右交互の連打ボーナス +25%。','Add 25% to alternating combos.'],
 [0,-1,2,'bolt','呼吸','Breath','スタミナの回復速度 +45%。','Stamina regenerates 45% faster.'],
 [0,-2,4,'wind','軽量化','Lightweight','通常打撃の消費スタミナ −3。','Normal punch stamina cost −3.'],
 [1,-1,3,'eye','見切り','Read','敵の予備動作を 0.18 秒延長。','Enemy wind-up lasts 0.18 s longer.'],
 [1,0,2,'shield','堅守','Brace','ガードの消費スタミナを半減。','Halve guard stamina cost.'],
 [2,0,4,'heart','増設','Plating','最大 HP +30。','Maximum HP +30.'],
 [1,1,3,'plus','自己修復','Repair','勝利時の HP 回復量 +25。','Recover 25 extra HP on a win.'],
 [0,1,2,'slip','残像','Afterimage','回避の有効時間 +0.12 秒。','Slip window lasts 0.12 s longer.'],
 [0,2,4,'target','反攻','Reversal','反撃倍率に +0.4。','Add 0.4 to the counter multiplier.'],
 [-1,1,3,'star','蓄電','Charge','有効打でバーストゲージ +5。','Gain 5 extra burst per clean hit.']
]
export const pad=n=>String(n).padStart(2,'0')
export function createSave(){
 return {floor:0,x:5,y:8,d:0,hp:100,lp:0,xp:0,skills:[0],protocol:0,cycle:0,visited:{},done:{},log:{},wins:0}
}
export const maxhp=p=>100+Math.floor(p.xp/100)*5+(p.skills.includes(8)?30:0)
export const level=p=>1+Math.floor(p.xp/100)
export const posKey=(p,x=p.x,y=p.y)=>p.floor+'/'+x+'/'+y
export const cells=(f,c)=>f.map.flatMap((row,y)=>Array.from(row,(v,x)=>({x,y,v})).filter(o=>c.test(o.v)))
export const remaining=p=>cells(floors[p.floor],/\d/).filter(o=>!p.done[posKey(p,o.x,o.y)]).length
export const enemyLevel=(p,id)=>1+id+p.floor+p.cycle*3
export const adjacent=(p,i)=>p.skills.some(j=>Math.abs(skills[j][0]-skills[i][0])+Math.abs(skills[j][1]-skills[i][1])===1)
export const canUnlock=(p,i)=>!p.skills.includes(i)&&adjacent(p,i)&&p.lp>=skills[i][2]
