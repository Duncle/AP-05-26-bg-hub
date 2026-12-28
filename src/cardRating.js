// Each sample is paired. Wins are in halves, the last accumulator is the
// sum of the squared paired differences in those same units.
export function estimate([n,a,b,q]=[0,0,0,0]){
  if(!n)return null
  const delta=(a-b)/(2*n)
  const se=n>1?Math.sqrt(Math.max(0,q/4-n*delta**2)/((n-1)*n)):Infinity
  const margin=1.96*se
  const sparse=n<100||se===0
  return {n,take:a/(2*n),other:b/(2*n),delta,margin,sparse,
    sign:sparse||Math.abs(delta)<=margin?'unclear':delta>0?'plus':'minus'}
}
export function rankCards(group,kind,filter,stage){
  const cards={}
  for(const [key,row] of Object.entries(group.rows)){
    const [mode,phase,type]=key.split('/')
    if(kind!==mode)continue
    const values=cards[type]??=[null,null,null]
    values[phase]=estimate(row[filter])
  }
  const score=row=>{
    const v=row.values[stage]
    return v&&!v.sparse?v.delta:-Infinity
  }
  return Object.entries(cards).map(([type,values])=>({type,values}))
    .sort((a,b)=>score(b)-score(a)||a.type.localeCompare(b.type))
}
