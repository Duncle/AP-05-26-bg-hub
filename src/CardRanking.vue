<script setup>
import {computed,ref,shallowRef,onMounted,watch} from 'vue'
import {types,num,pct,fetchJson} from './lab'
import {estimate,rankCards} from './cardRating'
import PaperCard from './PaperCard.vue'

const props=defineProps({cards:Array,extra:Boolean})
const source=shallowRef(null),error=ref(false)
const group=computed(()=>source.value.groups[Number(props.extra)])
const kind=ref('keep'),filter=ref('all'),sort=ref(0)
const phases=['Начало','Середина','Конец']
const turns=['1–2','3–4','5–7']
const picked=ref(''),phase=ref(0)
const rows=computed(()=>rankCards(group.value,kind.value,filter.value,sort.value))
const pp=n=>(n>=0.0005?'+':'')+(100*n).toFixed(1).replace('.',',').replace('-0,0','0,0')
const alt=computed(()=>kind.value==='open'?'Взять из колоды':'Оставить другую')
const action=computed(()=>kind.value==='open'?'Забрать со сброса':'Оставить себе')
const chosen=computed(()=>rows.value.find(r=>r.type===picked.value)?.values[phase.value])
const breakdown=computed(()=>{
  const raw=group.value.rows[[kind.value,phase.value,picked.value].join('/')]
  return raw?[estimate(raw.gain),estimate(raw.flat)]:[]
})
function pick(type,i){
  if(picked.value===type&&i===phase.value)picked.value=''
  else{picked.value=type;phase.value=i}
}
watch([kind,filter,sort,()=>props.extra],()=>picked.value='')
async function load(){
  error.value=false
  try{source.value=await fetchJson('./research/rating.json')}catch{error.value=true}
}
onMounted(load)
</script>
<template>
<section class="e03">
  <div v-if="error" role="alert">Рейтинг не загрузился. <button @click="load">Повторить</button></div>
  <p v-else-if="!source">Загружаем рейтинг карт…</p>
  <template v-else>
    <small>E03 · {{num(group.count)}} дуэлей · {{extra?'Больше соли':'База'}}</small>
    <h2>Какую карту взять?</h2>
    <div class="modes">
      <button :aria-pressed="kind==='keep'" @click="kind='keep'">Выбор из двух</button>
      <button :aria-pressed="kind==='open'" @click="kind='open'">Сброс или колода</button>
    </div>
    <p v-if="kind==='keep'">Ты открыл две карты. Насколько чаще ты выиграешь партию, если оставишь указанную карту вместо второй? Здесь вторая карта каждый раз разная.</p>
    <p v-else>На сбросе лежит эта карта. Насколько чаще ты выиграешь партию, если заберёшь её, вместо того чтобы взять две из колоды и выбрать одну?</p>
    <div class="takeaway" v-if="filter==='all'">
      <PaperCard :card="cards.find(c=>c.type===(kind==='open'?'swimmer':extra?'seahorse':'mermaid'))"/>
      <div v-if="kind==='open'"><b>Проверяй, что даст карта сейчас</b>
        <p>На ходах 5–7 пловец со сброса {{extra?'даёт +2,9 п. п. при немедленных очках и −2,8 п. п. без них.':'в среднем уступает колоде на 2,6 п. п.'}} Сравни оба случая с помощью фильтра.</p>
      </div>
      <div v-else-if="extra"><b>Конёк лидирует на всех трёх этапах</b>
        <p>На ходах 3–4 с ним выиграли 54,7% партий, а с другой картой — 44,7%. Разница составляет 10 процентных пунктов.</p>
      </div>
      <div v-else><b>Русалка полезна весь раунд</b>
        <p>На ходах 5–7 русалка прибавила 4,6 процентного пункта к доле побед. У пловца преимущество было в начале раунда.</p>
      </div>
    </div>
    <div class="strip">
      <select aria-label="Очки сразу" v-model="filter">
        <option value="all">Все ситуации</option>
        <option value="gain">Карта сразу даёт очки</option>
        <option value="flat">Сразу очков нет</option>
      </select>
      <small>Разница в процентных пунктах</small>
    </div>
    <p class="hint">Нажми на этап, чтобы отсортировать карты. Нажми на число, чтобы увидеть обе доли побед.</p>
    <div class="ratehead cardline">
      <b>Карта</b>
      <button v-for="(label,i) in phases" :key="label" :aria-pressed="i===sort" @click="sort=i">{{label}}<small>Ходы {{turns[i]}} {{i===sort?'↓':''}}</small></button>
    </div>
    <template v-for="row in rows" :key="row.type">
      <div class="cardline raterow">
        <b>{{types[row.type]}}</b>
        <button v-for="(v,i) in row.values" :key="i" :class="v?.sign"
          :aria-label="types[row.type]+' · '+phases[i]+' · '+(v&&!v.sparse?pp(v.delta):'Мало данных')"
          :disabled="!v" :data-current="picked===row.type&&phase===i" @click="pick(row.type,i)">
          {{v&&!v.sparse?pp(v.delta):'—'}}
        </button>
      </div>
      <div v-if="row.type===picked&&chosen" class="panel explain">
        <div class="strip">
          <div>
            <small>{{phases[phase]}} · {{num(chosen.n)}} сравнений</small>
            <h3>{{types[row.type]}}</h3>
          </div>
          <PaperCard :card="cards.find(c=>c.type===picked)"/>
        </div>
        <p v-if="chosen.sparse">Недостаточно данных для надёжной оценки.</p>
        <template v-else>
          <div class="strip"><b>{{action}}</b><b>{{pct(chosen.take)}}</b></div>
          <div class="strip"><b>{{alt}}</b><b>{{pct(chosen.other)}}</b></div>
          <p>{{chosen.sign==='plus'?'Чаще побеждали с этой картой.':chosen.sign==='minus'?'Чаще побеждали при другом выборе.':'Уверенного преимущества нет.'}}
            Разница {{pp(chosen.delta)}} п. п.</p>
          <small>95%-й интервал от {{pp(chosen.delta-chosen.margin)}} до {{pp(chosen.delta+chosen.margin)}} п. п.</small>
          <div class="situations" v-if="breakdown.every(x=>x&&!x.sparse)">
            <div class="strip" v-for="(v,j) in breakdown" :key="j">
              <small>{{j?'Без очков сразу':'С очками сразу'}} · {{num(v.n)}}</small>
              <b>{{pp(v.delta)}} п. п.</b>
            </div>
          </div>
        </template>
      </div>
    </template>
    <p class="hint">Зелёный цвет означает преимущество карты, оранжевый — преимущество альтернативы. Серый означает неопределённость. Прочерк — мало данных.</p>
    <details class="panel">
      <summary>Как устроен эксперимент</summary>
      <p>Из каждой партии взяли одно решение в одном из первых трёх раундов. Считаем твои ходы, включая дополнительные. Конец здесь условный. В коротких раундах до пятого хода можно не дойти.</p>
      <p>Играют два бота со случайно выбранными стилями из шести. Одинаковую позицию доигрываем трижды. В первом случае забираем карту с одной случайной непустой стопки. В двух других оставляем по очереди каждую из двух карт колоды, а другую сбрасываем.</p>
      <p>Для сравнения со сбросом бот сам выбирает лучшую из двух по своим правилам. Для выбора из двух исключаем совпадения типов. Считаем победы во всей партии, ничья даёт по половине победы.</p>
      <p>Фильтр очков сравнивает счёт на картах до и сразу после получения карты, до розыгрыша эффектов. Цвет и сочетания в руке могут менять решение. Боты редко сохраняют пары для звезды, поэтому в других стилях игры результат может отличаться.</p>
      <p>Приближённый 95%-й интервал рассчитан по парным разностям без поправки на число сравнений. Близкие места в рейтинге могут меняться. При числе наблюдений меньше 100 или нулевой оценке разброса значение скрыто.</p>
    </details>
  </template>
</section>
</template>
<style scoped>
.e03{max-width:810px;margin:auto}
.e03 h2{margin-bottom:20px}
.e03 .hint{font-size:14px}
.takeaway{background:var(--foam);border-radius:18px;padding:17px;display:flex;align-items:center;gap:18px;margin:16px 0}
.takeaway p{font-size:14px;margin:5px 0 0;color:var(--ink)}
.situations{border-top:1px solid var(--line);margin-top:12px;padding-top:12px;font-size:14px}
.modes{display:flex;gap:6px;flex-wrap:wrap}
.cardline{display:grid;grid-template-columns:1.75fr repeat(3,minmax(0,1fr));align-items:center;gap:6px;margin:5px 0}
.cardline>b{padding-left:10px}
.ratehead{position:sticky;top:0;background:var(--bg);z-index:2;padding:6px 0}
.cardline button{padding:7px 0;border-radius:10px}
.ratehead small{display:block;color:inherit}
.raterow button{font-size:16px;border:1px solid transparent;background:var(--surface)}
.raterow .plus{background:var(--foam);color:var(--sea)}
.raterow .minus{background:var(--tool);color:var(--ink)}
.raterow .unclear{color:var(--muted)}
.raterow [data-current=true]{outline:2px solid var(--ink)}
.explain{margin:8px 0 16px}
.explain h3{margin:4px 0}
.explain .strip{margin-bottom:6px}
@media(max-width:600px){
.cardline{gap:3px;grid-template-columns:1.55fr repeat(3,minmax(0,1fr));font-size:13px}
.cardline>b{padding-left:0;overflow-wrap:anywhere}
.e03 .ratehead button,.e03 .ratehead small{font-size:11px}
.e03 .raterow button{font-size:14px}
.e03 .modes button{font-size:12px;padding:8px;flex:1}
}
</style>
