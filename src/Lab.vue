<script setup>
import {ref,computed,onMounted,onUnmounted,watch,shallowRef,nextTick} from 'vue'
import {names,info,types,local,api,num,pct,fetchJson,rowsFor,cardStats,sum} from './lab'
import PaperCard from './PaperCard.vue'
import LabPlayer from './LabPlayer.vue'
import CardRanking from './CardRanking.vue'
import './lab.css'
const direct=new URLSearchParams(location.search).get('study')==='cards'
const data=shallowRef(null), error=ref(''), tab=ref(direct?'Рейтинг карт':'Обзор')
const tabs=['Обзор','Рейтинг карт','Партии','Стратегии','Карты','Эксперименты','Эволюция','Выводы']
if(local)tabs.push('Конструктор')
const gen=ref(7),weights={stop:'Порог',risk:'Риск',future:'Ценность перспективы',draw:'Приоритет колоды',deny:'Блокировка'}
// Граница Хёффдинга для среднего вклада за партию от 0 до 1.
const margin95=count=>Math.sqrt(Math.log(40)/(2*count))
const n=ref(2),extra=ref(direct),order=ref('all'),versus=ref('all'),bot=ref('all')
const games=computed(()=>data.value.matrix.filter(g=>g.line.length===n.value&&g.extra===extra.value))
const rows=computed(()=>games.value.flatMap(g=>Object.values(g.rows)))
const ranked=computed(()=>rowsFor(games.value,order.value,versus.value,bot.value))
const total=computed(()=>sum(rows.value,'n'))
const stat=computed(()=>cardStats(games.value))
const selected=ref('mermaid')
const card=computed(()=>stat.value.find(r=>r.type===selected.value)??stat.value[0])
const drawList=computed(()=>data.value.cards.filter(c=>c.type===card.value.type))
const filter=ref('all'), show=ref(false)
const filtered=computed(()=>games.value.filter(g=>filter.value==='all'||g.line.includes(filter.value)))
const matrix=computed(()=>data.value.matrix.filter(g=>g.line.length===2&&g.extra===extra.value))
function pair(a,b){return matrix.value.find(g=>g.line.includes(a)&&g.line.includes(b)&&a!==b)}
function rate(a,b){return rowsFor([pair(a,b)],'all','all',a)[0].rate}
const game=shallowRef(null),g=ref(null),index=ref(0),idx=ref(1),initial=ref(0)
let request=0
async function open(row,i=0,at=0){
  if(!row)return
  const key=++request
  error.value=''
  tab.value='Партии'
  show.value=true
  game.value=null
  g.value=row
  index.value=i
  initial.value=at
  idx.value=i+1
  try{
    const result=local&&typeof row.id==='string' || i>0 ? await api('game',{id:row.id,index:i}) : await fetchJson('./research/game-'+row.id+'.json')
    if(request===key){game.value=result;await nextTick();document.querySelector('.player')?.scrollIntoView({block:'start'})}
  }catch(e){error.value=e.message}
}
function example(){
  const x=data.value.example
  n.value=2
  extra.value=true
  open(data.value.matrix.find(m=>m.id===x.id),0,x.at)
}
function change(){
  order.value='all';bot.value='all';versus.value='all';filter.value='all'
  show.value=false
}
const E=computed(()=>data.value.e01[Number(extra.value)])
function EStats(group){
  const r=Object.values(group), seats=r.map(x=>x.seats[0]), count=sum(r,'n')
  return {count,rate:sum(seats,'wins')/12/count,solo:sum(seats,'solo'),shared:sum(r,'shared'),avg:sum(seats,'score')/count,
    gap:r.reduce((v,x)=>v+x.seats[0].score-x.seats[1].score,0)/count,
    rounds:sum(r,'rounds')/count,empty:sum(r,'empty'),mermaids:sum(r,'mermaids'),border:sum(seats,'border')/sum(seats,'eligible')}
}
const experiment=computed(()=>[EStats(E.value.a),EStats(E.value.b)])
const pp=x=>(x*100).toFixed(2).replace('.',',')
const condition=ref('all')
const scenario=computed(()=>data.value.study.rows.find(r=>r.n===n.value&&r.extra===extra.value))
const bucket=computed(()=>scenario.value.groups[condition.value]??scenario.value.groups.all)
const delta=computed(()=>{
  const r=bucket.value
  const gap=(r.last-r.stop)/12/r.n
  const margin=1.96*Math.sqrt(Math.max(0,r.square/144-r.n*gap**2)/(r.n-1)/r.n)
  return [gap,gap-margin,gap+margin]
})
const winner=computed(()=>rowsFor(games.value)[0])
const run=ref({count:1000,seed:1234,first:0,extra:false,rotate:true,save:true,line:['rush','collect']})
const runs=ref([]),job=ref({}),pending=ref(false),detail=shallowRef(null)
let timer, signature='', lastKey=''
const running=computed(()=>job.value.state==='working')
async function sync(report){
  clearTimeout(timer)
  job.value={...report.status,signature}
  runs.value=report.runs
  if(running.value)timer=setTimeout(poll,750)
  if(job.value.state==='finished'&&!job.value.fork&&lastKey!==job.value.key){
    lastKey=job.value.key
    await viewRun(job.value)
  }
}
async function viewRun(r){try{detail.value=await api('result',{id:r.id??r.key})}catch(e){error.value=e.message}}
async function poll(){try{await sync(await api('status'))}catch(e){error.value=e.message}}
async function start(input,sig='',cb){
  error.value=''
  pending.value=true
  try{
    const response=await api('start',input)
    signature=sig
    cb?.(response.status.key)
    await sync(response)
  }catch(e){error.value=e.message}
  finally{pending.value=false}
}
async function cancel(){try{await sync(await api('cancel',{key:job.value.key}))}catch{poll()}}
const speed=computed(()=>job.value.done*1000/(job.value.elapsed||Math.max(1,Date.now()-job.value.started)))
function countPlayers(e){
  const size=+e.target.value
  run.value.line=Array.from({length:size},(_,i)=>run.value.line[i]??'risk')
  run.value.first=0
}
onMounted(async()=>{
  try{
    const [summary,study]=await Promise.all(['summary','positions'].map(k=>fetchJson('./research/'+k+'.json')))
    data.value={...summary,study}
    if(local)await poll()
  }catch(e){error.value=e.message}
})
onUnmounted(()=>clearTimeout(timer))
watch(tab,()=>{error.value=''})
</script>

<template>
<section class="research">
  <div v-if="error" role="alert" class="panel">{{error}}</div>
  <p v-if="!data&&!error">Загружаем результаты…</p>
  <template v-if="data">
    <div class="labnav">
      <button v-for="name in tabs" :key="name" :aria-pressed="tab===name" @click="tab=name">{{name}}</button>
    </div>
    <div v-if="running||job.state==='error'" class="panel">
      <div v-if="job.error" role="alert">{{job.error}}</div>
      <template v-else>
        <div class="strip"><b>{{num(job.done)}} / {{num(job.count)}} {{job.fork?'на действие':'партий'}}</b>
        <small>{{Math.round(speed)}} / с · {{speed?Math.ceil((job.count-job.done)/speed)+' с осталось':'Подготовка'}}</small>
        <button @click="cancel">Остановить</button></div>
        <progress :value="job.done" :max="job.count"/>
        <small v-if="job.done">Промежуточные доли побед {{job.partial.map(x=>pct(x/12/job.done)).join(' · ')}}</small>
      </template>
    </div>
    <div class="strip filters" v-if="!['Эволюция','Конструктор'].includes(tab)&&!(tab==='Партии'&&show)">
      <b v-if="tab==='Стратегии'||tab==='Рейтинг карт'">Дуэли</b>
      <b v-else-if="tab==='Эксперименты'">Колода</b>
      <div class="strip" v-else><b>Игроки</b><button v-for="v in [2,3,4]" :key="v" :aria-pressed="n===v" @click="n=v;change()">{{v}}</button></div>
      <div class="strip"><button v-for="v in [false,true]" :key="String(v)" :aria-pressed="extra===v" @click="extra=v;change()">{{v?'Больше соли':'База'}}</button></div>
    </div>
    <CardRanking v-if="tab==='Рейтинг карт'" :cards="data.cards" :extra="extra"/>
    <template v-if="tab==='Обзор'">
      <div class="metrics">
        <div><small>Партии турнира</small><strong>{{num(total)}}</strong></div>
        <div><small>Сыграно раундов</small><strong>{{num(sum(rows,'rounds'))}}</strong></div>
        <div><small>Ходов за партию</small><strong>{{(sum(rows,'turns')/total).toFixed(1)}}</strong></div>
        <div><small>Последний шанс</small><strong>{{pct(sum(rows,'last')/sum(rows,'rounds'))}}</strong></div>
      </div>
      <div class="split">
        <div class="panel">
          <h3>Доля побед</h3>
          <div class="strip">
            <select v-model="bot" aria-label="Стратегия"><option value="all">Все стратегии</option><option v-for="(v,k) in names" :key="k" :value="k">{{v}}</option></select>
            <select v-model="versus" aria-label="Соперник"><option value="all">Все соперники</option><option v-for="(v,k) in names" :key="k" :value="k">Против · {{v}}</option></select>
            <select v-model="order" aria-label="Порядок хода"><option value="all">Любой ход</option><option v-for="i in n" :key="i" :value="i-1">Ходит {{i}}-м</option></select>
          </div>
          <p v-if="!ranked.length">Такого состава в турнире нет. Измените фильтры.</p>
          <button v-for="r in ranked" :key="r.name" class="barrow" @click="open(r.g)" :title="info[r.name]">
            <b>{{names[r.name]}}<small>{{num(r.n)}} партий</small></b><i><em :style="{width:r.rate*100+'%'}"/></i><b>{{pct(r.rate)}}<small>±{{pct(margin95(r.n))}}</small></b>
          </button>
          <small>Нажмите на стратегию для просмотра примера. Общие метрики сверху относятся ко всему выбранному турниру. При ничьей победа делится поровну.</small>
          <details><summary>Как читать погрешность</summary>
            <p>Под процентом указана консервативная погрешность в процентных пунктах. Это 95%-я граница Хёффдинга для одной строки при независимых партиях. Она не учитывает выбор лидера из нескольких стратегий. Для трёх и четырёх игроков составы соперников различаются.</p>
          </details>
        </div>
        <div class="stack">
          <div class="panel feature">
            <h4>1,5 млн дуэлей · E03</h4>
            <h3>Какую карту взять?</h3>
            <p>Сравните карты на первых ходах, в середине и ближе к концу раунда.</p>
            <button @click="tab='Рейтинг карт'">Открыть рейтинг ↗</button>
          </div>
          <div class="panel preview">
            <div class="fan"><PaperCard v-for="id in [6,12,56]" :key="id" :card="data.cards[id]"/></div>
            <h3>За столом</h3>
            <p>Перемотайте партию и сравните продолжения одного хода.</p>
            <button class="primary" @click="example">Смотреть решение →</button>
          </div>
        </div>
      </div>
    </template>
    <template v-if="tab==='Партии'">
      <template v-if="show">
        <div class="strip">
          <button @click="show=false">← К списку</button>
          <b>{{g.extra?'Больше соли':'База'}} · {{g.line.map(b=>names[b]).join(' / ')}}</b>
          <form v-if="local" @submit.prevent="open(g,idx-1)" class="strip">
            <input type="number" v-model.number="idx" min="1" :max="g.count" aria-label="Номер партии"/>
            <button>Открыть из {{num(g.count)}}</button>
          </form>
        </div>
        <LabPlayer v-if="game" :data="data" :game="game" :id="g.id" :initial="initial" :index="index" :job="job" @start="start"/>
        <p v-else-if="!error">Раскладываем карты…</p>
      </template>
      <template v-else>
        <div class="strip"><h3>Записи партий</h3>
          <select v-model="filter" aria-label="Фильтр записей"><option value="all">Любая стратегия</option><option v-for="(v,k) in names" :key="k" :value="k">{{v}}</option></select>
          <button @click="example">Пример с альтернативами</button>
        </div>
        <small>Показана первая партия каждого состава. Доступно {{filtered.length}} записей.</small>
        <div class="library">
          <button v-for="x in filtered" :key="x.id" @click="open(x)"><b>{{x.line.map(b=>names[b]).join(' / ')}}</b><small>Серия {{x.id+1}} · {{x.count}} партий</small></button>
        </div>
      </template>
    </template>
    <template v-if="tab==='Стратегии'">
      <h3>Кто кого обыгрывает</h3>
      <p>Стратегия в строке играет против соперника в столбце. Каждая пара сыграла 400 партий. Нажмите на процент, чтобы посмотреть пример.</p>
      <div class="scroll"><table class="heat"><thead><tr><th>Стратегия</th><th v-for="(v,k) in names" :key="k">{{v}}</th></tr></thead>
      <tbody><tr v-for="(v,a) in names" :key="a"><th>{{v}}</th><td v-for="(_,b) in names" :key="b">
        <button v-if="a!==b" @click="open(pair(a,b))" :style="{background:'color-mix(in srgb,'+(rate(a,b)>=.5?'#22be9d':'#fa7753')+' '+(12+Math.abs(rate(a,b)-.5)*103)+'%, var(--surface))'}">{{pct(rate(a,b))}}</button>
        <template v-else>—</template>
      </td></tr></tbody></table></div>
      <div class="library"><div class="panel" v-for="(v,k) in names" :key="k"><b>{{v}}</b><small>{{info[k]}}</small></div></div>
    </template>
    <template v-if="tab==='Карты'">
      <h3>Карты в руках лидеров</h3>
      <button @click="tab='Рейтинг карт'">Что выгоднее взять в дуэли? →</button>
      <p>В какой доле случаев владелец карты получил максимум очков за раунд, включая ничьи. Выложенные карты тоже учтены. Раунды без начислений и победы русалками исключены.</p>
      <div class="split">
        <div class="panel ranking">
          <button class="barrow" v-for="r in stat" :key="r.type" @click="selected=r.type" :class="{highlight:r.type===card.type}">
            <b>{{types[r.type]}}</b><i><em :style="{width:r.rate*100+'%'}"/></i><b>{{pct(r.rate)}}</b>
          </button>
        </div>
        <div class="panel">
          <h3>{{types[card.type]}}</h3>
          <div class="strip"><PaperCard v-for="c in drawList" :key="c.id" :card="c"/></div>
          <p>{{num(card.n)}} наблюдений · {{pct(card.rate)}} в лидерах</p>
          <p>Средний вклад одной карты <b>{{card.delta.toFixed(2)}} ПО</b></p>
          <small>Разница при удалении одной карты перед подсчётом. Остаток её комбинации возвращается в руку.</small>
          <h4>Когда получена карта</h4>
          <p>Первая половина колоды · {{card.early?pct(card.earlyWin/card.early):'—'}} ({{num(card.early)}})</p>
          <p>Вторая половина · {{card.late?pct(card.lateWin/card.late):'—'}} ({{num(card.late)}})</p>
          <h4>Часто встречались вместе</h4>
          <button v-for="[k,c] in Object.entries(card.pairs).sort((a,b)=>b[1]-a[1]).slice(0,4)" :key="k" @click="selected=k">{{types[k]}} · {{num(c)}}</button>
          <p>Повторения одного типа в руке и на столе объединены. Статистика описывает совпадения. Она не доказывает, что брать эту карту выгодно.</p>
        </div>
      </div>
    </template>
    <template v-if="tab==='Эксперименты'">
      <div class="panel feature">
        <h4>E01 · {{num(4*E.n)}} партий</h4>
        <h2>Преимущество «Стоп 7» · {{pp(E.diff)}} п. п.</h2>
        <p>95%-й интервал разницы долей побед от {{pp(E.ci[0])}} до {{pp(E.ci[1])}} п. п.</p>
      </div>
      <div class="library">
        <div class="panel" v-for="(r,i) in experiment" :key="i">
          <h3>Стоп {{i?9:7}} · {{pct(r.rate,2)}}</h3>
          <p>Единоличных побед {{num(r.solo)}} · ничьих {{num(r.shared)}} · поражений {{num(r.count-r.shared-r.solo)}}</p>
          <p>{{r.avg.toFixed(2)}} ПО в среднем · разница с соперником {{r.gap.toFixed(2)}} ПО</p>
          <p>{{r.rounds.toFixed(2)}} раунда за партию · {{num(r.empty)}} без очков · {{num(r.mermaids)}} партий завершены четырьмя русалками</p>
          <small>При 7–8 ПО принято {{pct(r.border)}} решений с правом завершить раунд.</small>
        </div>
      </div>
      <h3>Как сравнивали</h3>
      <p>У двух ботов одинаковые приоритеты карт. Отличается только порог остановки. Против каждого играет «Стоп 8». Последний шанс выключен. Ничья приносит половину победы.</p>
      <p>{{num(E.n)}} блоков по 4 игры. В каждом блоке две стратегии получают одинаковые исходные условия и меняются местами с соперником. Для интервала 2 000 раз пересобрали выборку из целых блоков. Объём определён отдельным пилотом из 1 000 блоков. Начальное число серии {{E.config.seed}}.</p>
      <div class="panel">
        <h4>E02 · {{num(scenario.count)}} исходных партий</h4>
        <h3>Стоит ли давать последний шанс?</h3>
        <div class="strip">
          <button v-for="i in [2,3,4]" :key="i" :aria-pressed="n===i" @click="n=i;change()">{{i}} игрока</button>
          <select v-model="condition" aria-label="Условие решения">
            <option v-for="(v,k) in {all:'Все позиции',ahead:'Впереди',tie:'Поровну с лидером',behind:'Позади',early:'Раунды 2–3',late:'Раунд 4 и позже',7:'Ровно 7 ПО',8:'Ровно 8 ПО','9+':'От 9 ПО'}" :key="k" :value="k">{{v}}</option>
          </select>
        </div>
        <div class="barrow" v-for="(v,k) in {stop:'Стоп',last:'Шанс',pass:'Продолжить'}" :key="k"><b>{{v}}</b><i><em :style="{width:bucket[k]/12/bucket.n*100+'%'}"/></i><b>{{pct(bucket[k]/12/bucket.n)}}</b></div>
        <p>{{num(bucket.n)}} позиций · разница «Шанс» минус «Стоп» {{pp(delta[0])}} п. п. Приближённый парный 95%-й интервал от {{pp(delta[1])}} до {{pp(delta[2])}} п. п.</p>
        <small>Начиная со второго раунда берём первое право «Стоп 7» завершить раунд против «Стоп 8». Из одной раздачи доигрываем три варианта, меняя лишь это решение. Сравниваем долю побед в партиях. Без подходящего хода закончились {{scenario.missed}} из {{num(scenario.count)}} партий. Разрезы по счёту и раунду разведочные.</small>
      </div>
      <button @click="example">Разобрать отдельную позицию турнира →</button>
    </template>
    <template v-if="tab==='Эволюция'">
      <div class="split">
        <div class="panel">
          <h3>8 поколений · Больше соли</h3>
          <p>12 вариантов в поколении. Три лидера переходят дальше, один вариант создаётся заново, остальные наследуют параметры с изменениями.</p>
          <div class="generations">
            <button v-for="r in data.evolution" :key="r.generation" @click="gen=r.generation-1" :aria-pressed="gen===r.generation-1"><small>{{pct(r.rate,0)}}</small><i :style="{height:r.rate*100+'%'}"/><b>{{r.generation}}</b></button>
          </div>
          <small>Лучший результат каждого поколения. Выберите столбец для просмотра параметров. Раздачи меняются между поколениями.</small>
          <p>Поколение {{gen+1}} · средняя доля побед {{pct(data.evolution[gen].mean)}}</p>
          <p v-for="(v,k) in data.evolution[gen].bot" :key="k">{{weights[k]}} · <b>{{+v.toFixed(3)}}</b></p>
        </div>
        <div class="panel">
          <h3>Проверка на новых соперниках</h3>
          <p>По 400 дуэлей против каждого. При отборе эти три стиля не использовались.</p>
          <div v-for="(r,i) in data.holdout" :key="i" class="feature">
            <h4>{{i?'Стоп 8':'Эволюция'}} · {{pct(r.rate)}}</h4>
            <p v-for="(v,j) in r.rates" :key="j">{{['Аналитик','Стоп 7','Случайный'][j]}} · {{pct(v)}}</p>
          </div>
          <small>В расчёт среднего входит слабый случайный соперник. Сравнивайте также результаты по каждому стилю.</small>
        </div>
      </div>
    </template>
    <template v-if="tab==='Выводы'">
      <div class="panel">
        <h3>Если соперник ждёт восьмого очка</h3>
        <p>В дуэли с «Стоп 8» выгоднее завершить раунд при первой возможности, чем обязательно ждать девятого очка. Разница в базе {{pp(data.e01[0].diff)}} п. п., с дополнением {{pp(data.e01[1].diff)}} п. п.</p>
        <p>Отдельные интервалы E01 не доказывают, что дополнение усиливает эту разницу. Для живых соперников и игры с «Последним шансом» нужна отдельная проверка.</p>
        <button @click="tab='Эксперименты'">Методика E01</button>
      </div>
      <div class="panel">
        <h3>Выбор при отставании</h3>
        <p>Если игрок уступал по общему счёту, доля побед при «Последнем шансе» составила {{pct(scenario.groups.behind.last/12/scenario.groups.behind.n)}} против {{pct(scenario.groups.behind.stop/12/scenario.groups.behind.n)}} при «Стоп». Это {{num(scenario.groups.behind.n)}} позиций в E02.</p>
        <button @click="condition='behind';tab='Эксперименты'">Сравнить по счёту</button>
      </div>
      <div class="panel">
        <h3>Лидер выбранного турнира · {{names[winner.name]}}</h3>
        <p>{{pct(winner.rate)}} на {{num(winner.n)}} партиях. {{info[winner.name]}}</p>
        <p>При трёх и четырёх игроках проверены только выбранные сочетания. Случайные боты входят в турнир. Лидерство среди этих вариантов не гарантирует оптимальной игры.</p>
        <button @click="open(winner.g)">Смотреть пример</button>
      </div>
      <details class="panel"><summary>Условия расчёта</summary>
        <p>Модель {{data.version}}. Звезда дополняет пару и в руке, конёк не усиливает множители. Последняя карта может обнулить раунд. При пустой стопке сброса заполняется она. Ничьи делятся поровну.</p>
        <p>Измерение на серии из 1 000 дуэлей «Стоп 7» против «Стоп 8» с учётом накладных расходов.</p>
        <p v-for="b in data.benchmark" :key="b.t">Потоков {{b.t}} · {{Math.round(b.perSec)}} партий/с · память процесса после серии {{Math.round(b.rss/1048576)}} МБ</p>
      </details>
    </template>
    <template v-if="local&&tab==='Конструктор'">
      <div class="split">
        <form class="panel builder" @submit.prevent="start({...run,mode:'series'})">
          <h3>Новый эксперимент</h3>
          <label>Игроков <select :value="run.line.length" @change="countPlayers"><option v-for="i in [2,3,4]" :key="i">{{i}}</option></select></label>
          <label><input type="checkbox" v-model="run.extra"/> Больше соли</label>
          <label v-for="(_,i) in run.line" :key="i">Игрок {{i+1}} <select v-model="run.line[i]"><option v-for="(v,k) in names" :key="k" :value="k">{{v}}</option></select></label>
          <label>Количество партий <input required type="number" min="1" max="1000000" v-model.number="run.count"/></label>
          <label>Начальное число <input required type="number" min="0" max="4294967295" v-model.number="run.seed"/></label>
          <label><input type="checkbox" v-model="run.rotate"/> Менять первого игрока</label>
          <label v-if="!run.rotate">Начинает <select v-model.number="run.first"><option v-for="(_,i) in run.line" :key="i" :value="i">Игрок {{i+1}}</option></select></label>
          <label><input type="checkbox" v-model="run.save"/> Включить просмотр партий по номеру</label>
          <button type="submit" class="primary" :disabled="running||pending">Запустить эксперимент</button>
          <small v-if="job.state==='cancelled'">Остановлено. Незавершённая серия исключена.</small>
        </form>
        <div class="panel">
          <h3>Мои серии</h3>
          <p v-if="!runs.length">Результаты появятся здесь после завершения расчёта.</p>
          <div class="strip" v-for="r in runs" :key="r.id">
            <button :aria-pressed="r.id===detail?.id" @click="viewRun(r)">{{r.line.map(b=>names[b]).join(' / ')}} · {{num(r.count)}} · {{new Date(r.time).toLocaleTimeString('ru-RU')}}</button>
          </div>
          <template v-if="detail">
            <h4>{{detail.extra?'Больше соли':'База'}} · {{num(detail.count)}} партий</h4>
            <small>Начальное число {{detail.seed}} · {{detail.rotate?'Смена первого игрока':'Начинает игрок '+(detail.first+1)}} · {{(detail.elapsed/1000).toFixed(1)}} с</small>
            <p>Раундов за партию {{(sum(Object.values(detail.rows),'rounds')/detail.count).toFixed(1)}} · ничьих {{num(sum(Object.values(detail.rows),'shared'))}}</p>
            <p v-for="(b,i) in detail.line" :key="i">{{i+1}} · {{names[b]}} · <b>{{pct(Object.values(detail.rows).reduce((a,r)=>a+r.seats[i].wins,0)/12/detail.count)}}</b></p>
            <button v-if="detail.save" @click="open(detail)">Смотреть партии</button>
            <details><summary>По первому игроку</summary>
              <div v-for="(row,first) in detail.rows" :key="first">
                <h4>Начинает игрок {{Number(first)+1}} · {{num(row.n)}} партий</h4>
                <p v-for="(seat,i) in row.seats" :key="i">{{Number(i)+1}} · {{names[detail.line[i]]}} · {{pct(seat.wins/12/row.n)}} побед · {{(seat.score/row.n).toFixed(1)}} ПО в среднем</p>
              </div>
            </details>
            <details><summary>Частоты по картам</summary><p v-for="r in cardStats([detail])" :key="r.type">{{types[r.type]}} · {{pct(r.rate)}} в лидерах ({{num(r.n)}})</p></details>
          </template>
        </div>
      </div>
    </template>
  </template>
</section>
</template>
