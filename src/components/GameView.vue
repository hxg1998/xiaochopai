<template>
  <div class="game-wrapper" ref="wrapperRef">
    <div class="game-viewport">

      <!-- HUD -->
      <div class="hud">
        <div class="hud-item">
          <div class="hud-label">目标分</div>
          <div class="hud-value target">{{ state.target }}</div>
        </div>
        <div class="hud-item">
          <div class="hud-label">当前分</div>
          <div class="hud-value score">{{ state.score }}</div>
        </div>
        <div class="hud-item">
          <div class="hud-label">剩余出牌</div>
          <div class="hud-value plays">{{ state.handsLeft }}</div>
        </div>
        <div class="hud-item">
          <div class="hud-label">剩余弃牌</div>
          <div class="hud-value discards">{{ state.discardsLeft }}</div>
        </div>
      </div>

      <!-- Play Zone -->
      <div class="play-zone">
        <div class="hand-type-badge" :class="{ neutral: !badgeActive }">
          {{ badgeText }}
        </div>
        <div class="play-cards">
          <template v-for="i in 5" :key="i">
            <PokerCard
              v-if="selectedCards[i - 1]"
              :card="selectedCards[i - 1]"
            />
            <div v-else class="play-placeholder">+</div>
          </template>
        </div>
        <div class="zone-hint">{{ hintText }}</div>
      </div>

      <!-- Hand Zone -->
      <div class="hand-zone">
        <div class="hand-zone-label">手牌 · {{ state.hand.length }} 张</div>
        <div class="hand-cards">
          <PokerCard
            v-for="(card, i) in state.hand"
            :key="i"
            :card="card"
            :card-class="state.selected.has(i) ? 'card-selected' : ''"
            @click="toggleSelect(i)"
          />
        </div>
      </div>

      <!-- Action Bar -->
      <div class="action-bar">
        <button
          class="btn btn-play"
          :disabled="!canPlay"
          @click="playHand"
        >出牌</button>
        <button
          class="btn btn-discard"
          :disabled="!canDiscard"
          @click="discardCards"
        >弃牌</button>
        <button class="btn btn-restart" @click="restartGame">重新开始</button>
      </div>

      <!-- Modal -->
      <div class="modal-overlay" :class="{ show: state.status !== 'playing' }">
        <div class="modal-card" :class="state.status">
          <div class="modal-title">{{ state.status === 'win' ? '胜利' : '失败' }}</div>
          <div class="modal-score">{{ state.score }} 分</div>
          <div class="modal-body">
            {{ state.status === 'win'
              ? `超过目标 ${state.target} 分，挑战成功！`
              : `出牌次数耗尽，未能达到 ${state.target} 分` }}
          </div>
          <button class="btn btn-play" style="margin-top:8px" @click="restartGame">重新开始</button>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useGame } from '../composables/useGame.js'
import PokerCard from './PokerCard.vue'

const { state, selectedCards, currentHand, currentHandScore, currentHandPoints, playHand, discardCards, toggleSelect, restartGame } = useGame()

const canPlay    = computed(() => state.status === 'playing' && state.selected.size > 0 && state.handsLeft > 0)
const canDiscard = computed(() => state.status === 'playing' && state.selected.size > 0 && state.discardsLeft > 0)

const badgeActive = computed(() => currentHand.value || state.lastHandName)
const badgeText   = computed(() => {
  if (currentHand.value) return currentHand.value.name
  if (state.lastHandName) return `${state.lastHandName}  +${state.lastHandScore}`
  return '选 1–5 张牌'
})
const hintText = computed(() => {
  if (currentHand.value) {
    const h = currentHand.value
    return `(${h.base} + ${currentHandPoints.value}) × ${h.mult} = ${currentHandScore.value} 分`
  }
  if (state.lastHandName) return '选中 1–5 张牌继续出牌'
  return '选中牌后点击「出牌」或「弃牌」'
})

// Responsive scaling
const wrapperRef = ref(null)
function scaleGame() {
  if (!wrapperRef.value) return
  const s = Math.min(1, (window.innerWidth - 32) / 1080, (window.innerHeight - 32) / 640)
  wrapperRef.value.style.transform = s < 1 ? `scale(${s})` : ''
  wrapperRef.value.style.transformOrigin = 'top center'
  wrapperRef.value.style.marginBottom = s < 1 ? `${640 * s - 640}px` : ''
}
onMounted(() => { scaleGame(); window.addEventListener('resize', scaleGame) })
onUnmounted(() => window.removeEventListener('resize', scaleGame))
</script>
