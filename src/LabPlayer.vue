<script setup>
import {ref,computed,watch,onUnmounted} from 'vue'
import {names,types,colors,pct,num,info,local} from './lab'
import PaperCard from './PaperCard.vue'
const props=defineProps({game:Object,data:Object,id:[String,Number],initial:Number,job:Object,index:Number})
const emit=defineEmits(['start'])
const pos=ref(props.initial||0), pov=ref(-1), speed=ref(1), running=ref(false)
const frames=props.game.frames, cards=props.data.cards, end=frames.length-1
const f=computed(()=>frames[pos.value])
const current=computed(()=>pov.value<0||pov.value===f.value.seat)
const visible=i=>pov.value<0||pov.value===i||f.value.revealed[i]
const actor=computed(()=>names[props.game.line[f.value.seat]])
const cardLabel=id=>id==null?'—':types[cards[id].type]+' · '+colors[cards[id].color]
const rounds=frames.flatMap((x,i)=>!i||x.r!==frames[i-1].r?[i]:[])
const turns=frames.flatMap((x,i)=>x.phase==='draw'?[i]:[])
const forks=frames.flatMap((x,i)=>x.options?.some(a=>a.kind==='last')?[i]:[])
const resultNames={stop:'Стоп',last:'Последний шанс',mermaids:'Четыре русалки',empty:'Колода опустела'}
let timer
function jump(n){running.value=false;pos.value=Math.min(end,Math.max(0,n))}
function move(list,dir){jump(dir>0?list.find(i=>i>pos.value)??end:list.findLast(i=>i<pos.value)??0)}
watch([running,speed],()=>{
  clearInterval(timer)
  if(running.value){
    if(pos.value===end)pos.value=0
    timer=setInterval(()=>{if(++pos.value>=end)running.value=false},1200/speed.value)
  }
})
onUnmounted(()=>clearInterval(timer))
function label(a) {
  const x=f.value
  switch(a.kind){
    case 'draw':return 'Взять из колоды'
    case 'take':return 'Взять со сброса '+(a.pile+1)+' · '+cardLabel(x.piles[a.pile])
    case 'keep':return (current.value?'Оставить · '+cardLabel(x.selection[a.index]):'Выбрать карту')+(a.pile!=null?' / сброс '+(a.pile+1):'')
    case 'retrieve':return current.value?'Забрать · '+cardLabel(x.selection[a.index]):'Взять карту из стопки'
    case 'play':return a.cards.map(i=>types[cards[x.hands[x.seat][i]].type]).join(' + ')+(a.target!=null?' → игрок '+(a.target+1):a.pile!=null?' → сброс '+(a.pile+1):'')
    case 'last':return 'Последний шанс'
    case 'stop':return 'Стоп'
    case 'pass':return 'Передать ход'
    case 'next':return 'Следующий раунд'
    case 'forced':return 'Одна карта под медузой'
  }
}
const mode=ref('hidden'), count=ref(100)
const key=ref(null)
const comparison=computed(()=>{
  const ex=props.data.example
  if(key.value===props.job?.key && props.job?.state==='finished'&&props.job?.fork&&props.job?.signature===sig())return props.job.partial.map(v=>v/12/props.job.count)
  if(props.id===ex.id&&props.index===0&&pos.value===ex.at)return ex[mode.value]
})
const sig=()=>[props.id,props.index,pos.value,mode.value].join('-')
function fork(){
  running.value=false
  emit('start',{mode:mode.value,at:pos.value,count:count.value,seed:90123,id:props.id,index:props.index},sig(),k=>key.value=k)
}
const left=computed(()=>{

  return (f.value.remaining??[]).reduce((a,id)=>{
    const name=types[cards[id].type];a[name]=(a[name]||0)+1;return a
  },{})
})
</script>
<template>
<div class="player">
  <div class="strip">
    <strong>Раунд {{f.r}} / {{rounds.length}}</strong>
    <select aria-label="Режим просмотра" v-model="pov"><option :value="-1">Все карты</option><option v-for="(b,i) in game.line" :key="i" :value="i">Игрок {{i+1}} · {{names[b]}}</option></select>
    <b>Шаг {{pos}} / {{end}}</b>
  </div>
  <div class="transport">
    <input type="range" min="0" :max="end" :value="pos" @input="jump(+$event.target.value)" aria-label="Шаг партии"/>
    <div class="strip">
      <button @click="move(rounds,-1)" aria-label="Раунд назад">− раунд</button>
      <button @click="move(turns,-1)">− ход</button>
      <button @click="jump(pos-1)" aria-label="Шаг назад">◀</button>
      <button class="primary" @click="running=!running">{{running?'Пауза':'Смотреть'}}</button>
      <button @click="jump(pos+1)" aria-label="Шаг вперёд">▶</button>
      <button @click="move(turns,1)">+ ход</button>
      <button @click="move(rounds,1)">+ раунд</button>
      <select v-model="speed" aria-label="Скорость"><option v-for="v in [1,2,5,10]" :key="v" :value="v">{{v}}×</option></select>
      <button v-if="forks.length" @click="jump(forks.find(i=>i>pos)??forks[0])">К выбору конца раунда</button>
    </div>
  </div>
  <div class="replay-grid">
    <div class="felt">
      <template v-for="(row,i) in f.hands" :key="i">
        <div v-if="i===Math.ceil(game.line.length/2)" class="middle">
          <div><PaperCard/><small>Колода · {{f.deck}}</small></div>
          <div v-for="(id,k) in f.piles" :key="k"><PaperCard v-if="id!=null" :card="cards[id]"/><div v-else class="void"/><small>Сброс {{k+1}}</small></div>
          <div v-if="f.selection.length&&current" class="selection"><PaperCard v-for="id in f.selection" :key="id" :card="cards[id]"/></div>
        </div>
        <div class="seat" :class="{acting:i===f.seat&&!f.result}">
          <div class="strip"><b>{{i+1}} · {{names[game.line[i]]}} {{f.blocked.includes(i)?' 🔒':''}}</b>
            <b>{{f.totals[i]}} ПО <template v-if="visible(i)&&!f.result"> · на картах {{f.scores[i]}}</template></b>
          </div>
          <div class="deckrow">
            <TransitionGroup name="arrive">
              <PaperCard v-for="(id,j) in row" :key="visible(i)?id:'back'+j" :card="visible(i)?cards[id]:null"/>
            </TransitionGroup>
            <small v-if="!row.length">Пустая рука</small>
            <div class="meld" v-for="(group,k) in f.tables[i]" :key="'p'+k">
              <PaperCard v-for="id in group" :key="id" :card="cards[id]"/>
            </div>
          </div>
        </div>
      </template>
      <details v-if="pov===-1&&f.remaining"><summary>Остаток колоды · {{f.deck}}</summary><small v-for="(n,k) in left" :key="k">{{k}} × {{n}}</small></details>
    </div>
    <div class="panel decision">
      <template v-if="f.result">
        <small>{{resultNames[f.result.reason]}}</small>
        <h3>{{pos===end?'Итог партии':'Конец раунда'}}</h3>
        <p v-for="(p,i) in f.result.awarded" :key="i">{{i+1}} · {{names[game.line[i]]}} +{{p}} ПО {{pos===end&&game.outcome.winners.includes(i)?'🏆':''}}</p>
      </template>
      <template v-else>
        <small>Игрок {{f.seat+1}} · {{actor}}</small>
        <h3>{{label(f.options[f.index])}}</h3>
        <template v-if="current">
          <p>{{f.reason==='forced'?'Единственное доступное действие.':info[game.line[f.seat]]}}</p>
          <small v-if="f.options.length>1">Варианты · оценка бота</small>
          <div class="options">
            <div v-for="(a,i) in f.options" :key="i" class="option" :class="{picked:f.index===i}">
              <div>{{label(a)}}</div><b>{{f.values?+f.values[i].toFixed(2):'—'}}</b>
              <strong v-if="comparison">{{pct(comparison[i])}}</strong>
            </div>
          </div>
          <div v-if="f.options.length>1&&(local||comparison)">
            <h4>Альтернативы</h4>
            <select v-model="mode" aria-label="Знание карт"><option value="hidden">Скрытые карты неизвестны</option><option value="known">Фактическая раздача</option></select>
            <form v-if="local" @submit.prevent="fork">
              <label>Повторов на вариант <input type="number" required min="1" :max="Math.floor(1000000/f.options.length)" v-model.number="count"></label>
              <button class="primary" :disabled="job?.state==='working'">Исследовать решение</button>
            </form>
            <small v-if="comparison">Справа доля побед по {{job?.key===key&&job?.state==='finished'&&job?.signature===sig()?num(job.count):data.example.n}} продолжениям на вариант. Неизвестные карты распределяются приближённо. В фактической раздаче порядок колоды фиксирован до перемешивания.</small>
          </div>
        </template>
        <p v-else>В этом режиме скрыты личные варианты и оценки соперника.</p>
      </template>
    </div>
  </div>
</div>
</template>
