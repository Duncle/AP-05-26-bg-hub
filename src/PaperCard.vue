<script setup>
import {types,colors} from './lab'
defineProps({card:Object})
const bg={lightBlue:'#84d9e3',darkBlue:'#304977',orange:'#ec803c',lightOrange:'#ffbf88',lightGreen:'#9cc985',yellow:'#ffd064',white:'#f7f0e2',black:'#292837',purple:'#ac94d1',lightGrey:'#b7bcc7',lightPink:'#ef9eb4'}
const paths={
  crab:'M15 42 5 36 4 15 13 27 23 14 24 33 33 40 48 32 64 39 73 32 74 13 84 26 95 14 93 37 78 43 70 42 75 54 93 62 77 61 85 77 64 60 50 68 31 60 12 78 23 60 6 62 22 51 24 42Z',
  boat:'M4 48 31 39 52 13 68 41 96 48 72 76 25 76Z',
  fish:'M4 31 27 43 53 24 78 28 96 47 78 65 50 70 26 52 5 66 13 48Z',
  shark:'M4 15 26 41 44 31 50 11 64 32 81 36 97 52 70 56 53 78 42 59 23 53 5 75 14 46Z',
  swimmer:'M8 51 31 32 52 33 44 23 50 14 62 14 68 23 61 34 86 48 96 43 91 61 69 67 34 62 20 69Z',
  mermaid:'M30 27 29 9 44 3 58 16 58 33 70 45 52 42 48 54 62 72 79 56 82 82 67 87 49 81 29 58 33 38 14 47 21 29Z',
  shell:'M36 81 9 45 11 25 30 18 42 6 62 9 75 21 92 33 88 51 63 81Z',
  octopus:'M26 40 23 19 39 6 61 6 77 24 71 43 86 35 97 47 89 62 77 53 69 56 84 78 60 68 55 58 50 84 41 63 24 78 32 54 20 65 4 51 16 37Z',
  penguin:'M35 83 32 57 16 70 23 41 35 28 35 13 46 5 60 9 64 19 79 25 63 30 69 60 63 78 78 85Z',
  sailor:'M30 20 20 7 61 8 68 18 55 24 57 37 77 51 66 58 61 84 28 84 30 53 20 56 12 44 36 35Z',
  lighthouse:'M17 81 36 32 28 29 28 17 51 4 74 17 74 29 65 32 83 81Z',
  captain:'M38 20 22 9 43 12 55 4 78 16 61 23 60 37 77 44 86 81 14 81 25 44 39 38Z',
  lobster:'M24 37 6 26 5 6 17 17 25 5 31 26 45 36 50 19 56 36 71 27 77 4 84 17 94 6 93 26 73 39 62 44 57 69 74 84 49 79 26 84 43 69 37 42Z',
  jellyfish:'M13 44 23 18 45 7 68 12 83 26 88 45 73 41 80 59 70 81 65 53 52 44 57 66 43 85 39 61 31 45 26 72 14 82 22 47Z',
  starfish:'M50 4 63 33 97 33 70 53 80 87 50 67 17 87 29 54 3 31 39 32Z',
  seahorse:'M28 8 52 12 74 32 59 57 50 72 65 72 70 62 75 78 50 89 32 72 43 43 22 36 11 38 16 26 33 19Z'
}
const groups={crabColony:'crab',schoolOfFish:'fish',penguinColony:'penguin'}
</script>
<template>
<div class="paper" :style="{'--paper':card?bg[card.color]:'#147985'}" :title="card?types[card.type]+' · '+colors[card.color]:'Закрытая карта'">
  <template v-if="card">
    <svg viewBox="0 0 100 90" aria-hidden="true">
      <path :d="paths[groups[card.type]||card.type]" transform="translate(0 5)" fill="#161c3044"/>
      <path :d="paths[groups[card.type]||card.type]" :fill="['darkBlue','black','purple'].includes(card.color)?'#ffab64':'#153f56'"/>
      <path d="M37 39 56 43 44 55Z" fill="#ffffff85"/>
      <path d="M44 55 56 43 61 54Z" fill="#ee6041"/>
    </svg>
    <b>{{types[card.type]}}</b>
  </template>
  <svg v-else viewBox="0 0 100 90"><path fill="#fbe8c5" d="M3 43 50 56 97 43 74 72H23ZM46 5 48 49 18 41ZM53 11 80 41 53 49Z"/></svg>
</div>
</template>
<style scoped>
.paper{width:var(--cw,64px);flex:none;aspect-ratio:0.73;border:3px solid #fff9e9;border-radius:8px;display:grid;place-items:center;position:relative;background:linear-gradient(135deg,#fff3 50%,transparent 51%),var(--paper);box-shadow:0 3px 4px #07192833;overflow:hidden}
.paper svg{width:90%;margin-bottom:20%}
.paper b{font:800 clamp(7px,1vw,10px)/1.07 'Manrope Variable',sans-serif;position:absolute;bottom:0;left:0;right:0;color:#282637;background:#fff9e9;padding:2px 0 1px;text-align:center;overflow-wrap:anywhere}
</style>
