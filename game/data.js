// Rows are north to south. Step onto a stair tile before choosing to travel. Only forward exits need clearance.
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
 '#####################',
 '#C....#..#>##...#..C#',
 '#.###.#.##.##.#.#.#.#',
 '#........#5##.#...#.#',
 '###.#?####.##.#.#.#.#',
 '#?..#...#...#...#..?#',
 '#.#.###.#.#.#.#.###.#',
 '#...#...?.4.?.#...+.#',
 '#.#.#.###.#.###.#.#.#',
 '#+#...#...#...#.#...#',
 '#.#####.#.#.#.#.###.#',
 '#...2...#?..?....1..#',
 '###.###.#####.###.###',
 '#C..#...#...#...#..C#',
 '#.###.###.#.###.###.#',
 '#...?.#...6...#.?...#',
 '###.#.#.##.##.#.#.###',
 '#...#.......#...#...#',
 '#.#####.##.########.#',
 '#?...+..?.@....C...?#',
 '#####################']}]
export const dirs=[[0,-1],[1,0],[0,1],[-1,0]]
// Each attack denotes arm on screen (L or R), target (H/L), timing and damage.
// A trailing * telegraphs a change of side. The next punch comes faster with '+'.
export const foes=[
 {name:['ジャンク・ナックル','Junk Knuckle'],code:'JUNK KNUCKLE',hp:154,guard:1,color:'#ffad15',pattern:['LH','RH','LH','RL'],tip:['左肩が上がったら右へ。踏み込みに合わせて胴の青い輪を打てば、出がかりを潰せる。','Slip right when its left shoulder rises. Hit the blue body ring as it steps in to intercept.']},
 {name:['ネオン・マンティス','Neon Mantis'],code:'NEON MANTIS',hp:190,guard:0,color:'#fc509f',pattern:['RH','LH+','RL','LH'],tip:['左右のフックは2発目をくぐり、顔に返す。胴へ踏み込む時は顔を狙え。','Block the first hook, duck the second and hit high. Intercept its body rush with a head shot.']},
 {name:['フロスト・ウォール','Frost Wall'],code:'FROST WALL',hp:235,guard:1,color:'#ccf5ff',pattern:['RL','LL','RH','RL'],tip:['重いボディは潜れない。横にかわすか、沈み込んだ顔を先に打て。','Don’t duck body shots. Slip sideways or hit its lowered head on the way in.']},
 {name:['ヴェイル・ゴースト','Veil Ghost'],code:'VEIL GHOST',hp:218,guard:0,color:'#1bffcc',pattern:['LH*','RH','RL*','LH+'],tip:['肩が一度沈んだら逆の拳を見ろ。画面右からの顔打ちに胴で割り込める。','If a shoulder dips, watch the other hand. Intercept the right-side high punch with a body shot.']},
 {name:['レッド・オックス','Red Ox'],code:'RED OX',hp:285,guard:1,color:'#ff4141',pattern:['LL','RH+','LH','RL*'],tip:['重い左の直後に速い右。左の踏み込みに顔打ちを合わせれば連撃を遅らせられる。','A quick right follows the heavy left. Stop the left with a head shot to delay the combo.']},
 {name:['クラウン・ゼロ','Crown Zero'],code:'CROWN ZERO',hp:390,guard:1,color:'#ffe269',pattern:['RH*','LL','RH+','LH*','RL','LH+'],tip:['半壊すると順番が変わる。右肩が引き直す瞬間と、低い左の踏み込みを見逃すな。','Its rhythm changes below half HP. Watch the right shoulder reset and the low left lunge.']},
 {name:['ベルベット・ヴァイパー','Velvet Viper'],code:'VELVET VIPER',hp:308,guard:0,color:'#ff57ba',pattern:['RH*','LL+','LH','RL*','RH+','LL'],tip:['右のフェイントから低い左へ。初手は潜って深追いせず、左の顔打ちには胴、最後の左胴には顔を合わせる。','She feints into a right, then cuts low. Duck the first and watch for the follow-up. Intercept the left high with a body shot and the last left low with a head shot.']}
]
// Stable indices keep existing saves and refunds intact.
export const SCOUT=13
export const skills=[
 [0,0,0,'core','起動核','Core','左右の打撃と回避を使用可能。','Punch and slip in either direction.'],
 [-1,0,2,'fist','強打','Impact','右の打撃に基礎威力 +3。','Base power +3 for right punches.'],
 [-2,0,4,'burst','破砕','Rupture','敵がガードした時のダメージ +4。','Deal 4 extra damage through guard.'],
 [-1,-1,3,'chain','連携','Chain','左右交互の連打ボーナス +25%。','Add 25% to alternating combos.'],
 [0,-1,2,'bolt','呼吸','Breath','ランク維持時間を 1.8 秒から 3 秒に延長。','Hold rank for 3s instead of 1.8s.'],
 [0,-2,4,'wind','軽量化','Lightweight','左右と上下を同時に変えた通常打でランク +3。直近2打の繰り返しは対象外。','+3 rank points when switching both hand and target on a normal punch. Excludes repeats of either of the last two hits.'],
 [1,-1,3,'eye','見切り','Read','敵の予備動作を 0.18 秒延長。','Enemy wind-up lasts 0.18 s longer.'],
 [1,0,2,'shield','堅守','Brace','重い攻撃もガードで完全に防ぐ。','Block heavy punches without taking chip damage.'],
 [2,0,4,'heart','増設','Plating','最大 HP +30。','Maximum HP +30.'],
 [1,1,3,'plus','自己修復','Repair','勝利時の HP 回復量 +25。','Recover 25 extra HP on a win.'],
 [0,1,2,'slip','残像','Afterimage','短押し回避 +0.12 秒。','Tap slip lasts 0.12 s longer.'],
 [0,2,4,'target','反攻','Reversal','反撃倍率に +0.4。','Add 0.4 to the counter multiplier.'],
 [-1,1,3,'star','蓄電','Charge','有効打でバーストゲージ +5。','Gain 5 extra burst per clean hit.'],
 [1,-2,2,'eye','看破','Scout','フェイントの出始めに文字と専用音で予告。','Reveal feints early with a label and a distinct sound.']
]
export const pad=n=>String(n).padStart(2,'0')
export function createSave(){
 return {layout:2,deepest:0,floor:0,x:5,y:8,d:0,hp:100,lp:0,xp:0,skills:[0],protocol:0,cycle:0,visited:{},done:{},log:{},wins:0}
}
export const maxhp=p=>100+Math.floor(p.xp/100)*5+(p.skills.includes(8)?30:0)
export const level=p=>1+Math.floor(p.xp/100)
export const posKey=(p,x=p.x,y=p.y)=>p.floor+'/'+x+'/'+y
export const cells=(f,c)=>f.map.flatMap((row,y)=>Array.from(row,(v,x)=>({x,y,v})).filter(o=>c.test(o.v)))
export const remaining=p=>cells(floors[p.floor],/\d/).filter(o=>!p.done[posKey(p,o.x,o.y)]).length
export const enemyLevel=(p,id)=>1+id+p.floor+p.cycle*3
export const adjacent=(p,i)=>p.skills.some(j=>Math.abs(skills[j][0]-skills[i][0])+Math.abs(skills[j][1]-skills[i][1])===1)
export const canUnlock=(p,i)=>!p.skills.includes(i)&&adjacent(p,i)&&p.lp>=skills[i][2]
