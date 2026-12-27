export const names={rush:'Стоп 7',greedy:'Стоп 8',collect:'Стоп 9',risk:'Шанс 7',control:'Контроль',analyst:'Аналитик',random:'Случайный',evolved:'Эволюция'}
export const info={
  rush:'Останавливается при первых 7 ПО.',
  greedy:'Ждёт 8 ПО, затем объявляет стоп.',
  collect:'Копит до 9 ПО, затем останавливается.',
  risk:'При первых 7 ПО объявляет последний шанс.',
  control:'С 8 ПО оценивает риск. Предпочитает закрыть полезную карту от соперника.',
  analyst:'С 7 ПО учитывает размеры рук, выложенные пары, цвет и отрыв в счёте.',
  random:'Равновероятный выбор из допустимых действий.',
  evolved:'Параметры выбраны в турнире из восьми поколений.'
}
export const types={crab:'Краб',fish:'Рыба',boat:'Кораблик',shark:'Акула',swimmer:'Пловец',lobster:'Лобстер',jellyfish:'Медуза',starfish:'Звезда',seahorse:'Конёк',crabColony:'Колония крабов',lighthouse:'Маяк',schoolOfFish:'Стая рыб',penguinColony:'Колония пингвинов',captain:'Капитан',shell:'Ракушка',octopus:'Осьминог',penguin:'Пингвин',sailor:'Моряк',mermaid:'Русалка'}
export const colors={lightBlue:'голубой',darkBlue:'синий',lightOrange:'персиковый',lightGreen:'зелёный',yellow:'жёлтый',lightGrey:'серый',orange:'оранжевый',purple:'фиолетовый',white:'белый',lightPink:'розовый',black:'чёрный'}
export const num=n=>n.toLocaleString('ru-RU')
export const pct=(n,d=1)=>(n*100).toFixed(d).replace('.',',')+'%'
export const local=location.hostname==='127.0.0.1' && !!document.querySelector('meta[name=lab-local]')
export async function fetchJson(url,body){
  const res=await fetch(url,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
  if(!res.ok) throw Error((await res.json().catch(()=>({}))).error||'Не удалось загрузить данные')
  return res.json()
}
export const api=(method,body)=>fetchJson('/api/'+method,body)
export const sum=(arr,key)=>arr.reduce((v,r)=>v+r[key],0)
export function rowsFor(games,order='all',versus='all',bot='all'){
  const groups={}
  for(const g of games) for(const [first,row] of Object.entries(g.rows)) {
    g.line.forEach((name,i)=>{
      if(bot!=='all'&&name!==bot)return
      if(order!=='all'&&((i-Number(first)+g.line.length)%g.line.length)!==Number(order))return
      if(versus!=='all'&&!g.line.some((b,j)=>b===versus&&j!==i))return
      const x=groups[name]??={name,n:0,wins:0,points:0,solo:0,g}
      const seat=row.seats[i]
      x.n+=row.n
      x.wins+=seat.wins/12
      x.solo+=seat.solo
      x.points+=seat.score
    })
  }
  return Object.values(groups).map(x=>({...x,rate:x.wins/x.n})).sort((a,b)=>b.rate-a.rate)
}
export function cardStats(games){
  const total={}
  for(const game of games)for(const [type,raw] of Object.entries(game.cards)){
    const row=total[type]??={type,pairs:{}}
    for(const [k,v] of Object.entries(raw)){
      if(k==='pairs')for(const [t,n] of Object.entries(v))row.pairs[t]=(row.pairs[t]??0)+n
      else row[k]=(row[k]??0)+v
    }
  }
  return Object.values(total).map(r=>({...r,rate:r.win/r.n,delta:r.points/r.n})).sort((a,b)=>b.rate-a.rate)
}
