export function guidanceSignal(current,signal) {
  if(!current.adapt || current.dismissed)return current
  const next={...current}
  if(signal==='save'){
    next.completed=(next.completed||0)+1
    next.detours=0
  }
  if(signal==='help')next.help=(next.help||0)+1
  if(signal==='back')next.detours=(next.detours||0)+1
  return next
}
export function suggestion(g) {
  if(!g.adapt||g.dismissed)return null
  if(g.level!=='guided' && (g.help>=2 || g.detours>=3))
    return {level:'guided',title:'Want a little more help?',reason:g.help>=2?'You opened the help guide twice.':'You left several reviews without saving.',action:'Use guided help'}
  if(g.level==='guided' && g.completed>=3)
    return {level:'standard',title:'Prefer shorter instructions?',reason:'You’ve saved three decisions.',action:'Use standard guidance'}
  if(g.level==='standard' && g.completed>=8 && !g.help)
    return {level:'expert',title:'Ready for concise reviews?',reason:'You’ve saved eight decisions.',action:'Use expert guidance'}
  return null
}
export const chooseLevel=(g,level)=>({...g,level,onboarded:true,dismissed:false,help:0,detours:0,completed:0})
