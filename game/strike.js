// Contact is a gameplay event. The pose can change without moving the damage frame.
export const CONTACT=.36
const {min,max,sin,PI}=Math
const unit=v=>min(1,max(0,v))
const smooth=v=>v*v*(3-2*v)
export function styleAt(count,force){
 const tier=force?3:min(count,3)
 // A continued string has no fixed finisher. Roll through different lines of attack.
 const variant=force?'drive':count===1?'straight':['hook','upper','drive'][(count-2)%3]
 return {tier,variant}
}
export function contactInfo(swing,kind,combo,ko){
 const blocked=kind==='block',counter=kind==='counter'
 const weight=ko?1.28:blocked?.12:swing.force?1:min(1,(swing.hand<0?.28:.53)+.1*(swing.tier-1)+(counter?.2:0))
 const stop=ko?.26:blocked?.042:swing.force?.2:
  ((swing.hand<0?80:100)+16*(swing.tier-1)+(counter?42:0))/1000
 return {...swing,kind,ko,weight,stop,combo,age:0}
}
// Separate clocks for the driving shoulder, wrist rotation and knuckles.
// The fist gains speed into contact, holds, carries through, then rebounds.
export function strikePose(swing,lock){
 const p=unit(1-lock/swing.duration)
 const u=unit(p/CONTACT),v=unit((p-CONTACT)/(1-CONTACT))
 const bent=swing.variant==='hook'||swing.variant==='upper'
 const load=swing.force?.28:bent?.2:.13
 const travel=unit((u-load)/(1-load))
 const pull=sin(PI*unit(u/(load+.28)))**2
 const drive=travel*travel*(1+.68*travel*(1-travel))
 const returnPhase=smooth(unit((v-.055)/.80))
 const thrust=drive*(1-returnPhase)+.04*sin(PI*unit(v/.26))-.037*sin(PI*unit((v-.80)/.20))
 const torso=smooth(unit(u*1.23))*(1-smooth(unit(v/.93)))
 const roll=smooth(unit((u-.3)/.7))*(1-smooth(unit(v/.69)))
 const curve=sin(PI*drive)
 const follow=sin(PI*smooth(unit(v/.82)))
 return {p,u,v,travel,thrust,pull,torso,roll,curve,follow}
}
