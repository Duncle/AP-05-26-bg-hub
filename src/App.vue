<script setup>
import { ref, computed, watchEffect } from 'vue'
import { games, sections } from './catalog'
import Score from './Score.vue'
import First from './First.vue'

const route = ref(location.hash.slice(1))
const game = computed(()=>{
  const [id] = route.value.split('/')
  return Object.hasOwn(games, id) ? id : ''
})
const current = computed(()=>games[game.value])
const section = computed(()=>current.value?.sections.find(id=>route.value===game.value+'/'+id))
const tool = computed(()=>route.value === 'first')
const home = computed(()=>!game.value && !tool.value)
const dark = ref(false)
try { dark.value = localStorage.getItem('bg-theme') === 'dark' } catch {}
watchEffect(()=>{
  document.documentElement.classList.toggle('dark',dark.value)
  try { localStorage.setItem('bg-theme',dark.value?'dark':'light') } catch {}
  document.title = [sections[section.value]?.title, tool.value ? 'Первый игрок' : current.value?.title, 'BG Hub'].filter(Boolean).join(' · ')
})
window.addEventListener('hashchange',()=>{
  route.value = location.hash.slice(1)
  if (route.value !== 'tools') window.scrollTo(0,0)
})
</script>
<template>
  <header>
    <div class="wrap bar">
      <a class="brand" href="#games"><img src="/logo.svg" alt="">BG Hub</a>
      <nav>
        <a href="#games" :class="{active:!tool && route!=='tools'}">Игры</a>
        <a href="#tools" :class="{active:tool || route==='tools'}">Инструменты</a>
      </nav>
      <button class="theme" @click="dark=!dark" :aria-label="dark?'Светлая тема':'Тёмная тема'">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <g v-if="dark"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/></g>
          <path v-else d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z"/>
        </svg>
      </button>
    </div>
  </header>
  <main class="wrap">
    <template v-if="home">
      <h1>Мои игры</h1>
      <div class="games">
        <a v-for="(entry,id) in games" :key="id" :href="'#'+id" class="card">
          <div class="art"><img :src="'./'+id+'.svg'" alt=""></div>
          <div class="caption"><h3>{{ entry.title }}</h3><i class="arrow"/></div>
        </a>
      </div>
      <h2 id="tools">Инструменты</h2>
      <a class="tool" href="#first"><img src="/first.svg" alt=""><div><h3>Первый игрок</h3><span>Случайный выбор по касанию</span></div><i class="arrow"/></a>
    </template>
    <template v-else>
      <a v-if="section" class="back" :href="'#'+game">← К игре</a>
      <a v-else class="back" href="#games">← На главную</a>
      <First v-if="tool"/>
      <template v-else>
        <div class="heading">
          <img :src="'./'+game+'.svg'" alt="">
          <div><h1>{{current.title}}</h1><span v-if="section">{{sections[section].title}}</span></div>
        </div>
        <Score v-if="section==='score'" :key="game" :game="game"/>
        <article v-else-if="section==='lab'" class="lab">
          <strong>В разработке</strong>
          <h2>Когда выгоднее закончить раунд?</h2>
          <p>Первый эксперимент сравнит две стратегии. Одна завершает раунд при первой возможности, другая продолжает собирать карты ради дополнительных очков.</p>
          <p>Сравним долю побед и среднее число очков при разном количестве игроков. Базовую игру и игру с дополнением рассмотрим отдельно.</p>
          <p>Симуляции ещё не запускались.</p>
        </article>
        <div v-else class="sections">
          <a v-for="id in current.sections" :key="id" :href="'#'+game+'/'+id" class="tool">
            <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
              <path v-if="id==='score'" fill="#ee623f" d="M5 6H43V42H5Z M10 15V37H21V15Z M26 15V23H38V15Z M26 28V37H38V28Z" fill-rule="evenodd"/>
              <path v-else fill="#ee623f" d="M16 4H32V9H29V20L44 40L42 44H6L4 40L19 20V9H16Z M23 9V21L18 28H30L25 21V9Z" fill-rule="evenodd"/>
            </svg>
            <div><h3>{{sections[id].title}}</h3><span>{{sections[id].description}}</span></div><i class="arrow"/>
          </a>
        </div>
      </template>
    </template>
  </main>
</template>
