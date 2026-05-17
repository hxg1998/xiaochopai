<template>
  <div
    class="poker-card"
    :class="[isRed ? 'red-card' : 'black-card', cardClass]"
    @click="$emit('click')"
  >
    <div class="corner tl">
      <span class="rank">{{ card.rank }}</span>
      <span class="suit">{{ card.suit }}</span>
    </div>
    <div class="center-suit">{{ card.suit }}</div>
    <div class="corner br">
      <span class="rank">{{ card.rank }}</span>
      <span class="suit">{{ card.suit }}</span>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  card: { type: Object, required: true },
  cardClass: { type: String, default: '' },
})
defineEmits(['click'])

const isRed = ['♥', '♦'].includes(props.card.suit)
</script>
