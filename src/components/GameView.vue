<template>
  <div class="game-wrapper" ref="wrapperRef">
    <div class="game-viewport">

      <!-- Left Sidebar -->
      <div class="sidebar">
        <div class="sidebar-title">小丑牌</div>

        <div class="sidebar-target-box">
          <div class="sidebar-label">目标分</div>
          <div class="sidebar-target-val">{{ state.target }}</div>
        </div>

        <div class="sidebar-score-box">
          <div class="sidebar-label">当前分</div>
          <div class="sidebar-score-val" ref="scoreRef">{{ state.score }}</div>
        </div>

        <div class="sidebar-hand-box" :class="{ active: currentHand || state.lastHandName }">
          <div class="sidebar-hand-name">{{ badgeText }}</div>
          <div class="sidebar-hand-calc">{{ hintText }}</div>
        </div>

        <div class="sidebar-counters">
          <div class="counter-item">
            <div class="counter-label">出牌</div>
            <div class="counter-val plays">{{ state.handsLeft }}</div>
          </div>
          <div class="counter-item">
            <div class="counter-label">弃牌</div>
            <div class="counter-val discards">{{ state.discardsLeft }}</div>
          </div>
        </div>

        <div class="sidebar-actions">
          <button class="btn btn-play"    :disabled="!canPlay"    @click="handlePlay">出牌</button>
          <button class="btn btn-discard" :disabled="!canDiscard" @click="handleDiscard">弃牌</button>
          <button class="btn btn-restart"                         @click="handleRestart">重新开始</button>
        </div>
      </div>

      <!-- Main Area -->
      <div class="main-area">

        <!-- Play Zone -->
        <div class="play-zone" ref="playZoneRef">
          <div class="play-cards">
            <template v-for="i in 5" :key="i">
              <PokerCard v-if="selectedCards[i - 1]" :card="selectedCards[i - 1]" />
              <div v-else class="play-placeholder">+</div>
            </template>
          </div>
        </div>

        <!-- Hand Zone -->
        <div class="hand-zone">
          <div class="hand-count-label">手牌 {{ state.hand.length }}/8</div>
          <div class="hand-cards">
            <PokerCard
              v-for="(card, i) in state.hand"
              :key="card.suit + card.rank + i"
              :ref="el => setCardRef(el, i)"
              :card="card"
              :card-class="state.selected.has(i) ? 'card-selected' : ''"
              @click="toggleSelect(i)"
            />
            <!-- 牌库 -->
            <div class="deck-pile">
              <div class="deck-count">{{ state.deck.length }}/52</div>
            </div>
          </div>
        </div>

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
          <button class="btn btn-play" style="margin-top:8px" @click="handleRestart">重新开始</button>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import gsap from 'gsap'
import confetti from 'canvas-confetti'
import { useGame } from '../composables/useGame.js'
import PokerCard from './PokerCard.vue'

const {
  state, dealVersion,
  selectedCards, currentHand, currentHandScore, currentHandPoints,
  playHand, discardCards, toggleSelect, restartGame,
} = useGame()

const canPlay    = computed(() => state.status === 'playing' && state.selected.size > 0 && state.handsLeft > 0)
const canDiscard = computed(() => state.status === 'playing' && state.selected.size > 0 && state.discardsLeft > 0)

const badgeText = computed(() => {
  if (currentHand.value) return currentHand.value.name
  if (state.lastHandName) return `${state.lastHandName} +${state.lastHandScore}`
  return '选 1–5 张牌'
})
const hintText = computed(() => {
  if (currentHand.value) {
    const h = currentHand.value
    return `(${h.base} + ${currentHandPoints.value}) × ${h.mult} = ${currentHandScore.value}`
  }
  if (state.lastHandName) return '选中牌继续出牌'
  return '点击手牌选择'
})

// ── Refs ──
const wrapperRef   = ref(null)
const scoreRef     = ref(null)
const badgeRef     = ref(null)
const playZoneRef  = ref(null)
const handCardRefs = ref([])

function setCardRef(el, i) {
  handCardRefs.value[i] = el ? (el.$el ?? el) : null
}

// ── 发牌动效 ──
function animateDeal() {
  nextTick(() => {
    const cards = handCardRefs.value.filter(Boolean)
    if (!cards.length) return
    gsap.fromTo(
      cards,
      { x: 350, y: -260, rotation: 20, scale: 0.55, opacity: 0 },
      { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1, duration: 0.42, stagger: 0.07, ease: 'back.out(2)', clearProps: 'all' }
    )
  })
}
watch(dealVersion, () => animateDeal())

// ── 出牌动效 ──
async function handlePlay() {
  if (!canPlay.value) return
  const selectedIndices = [...state.selected]
  const selectedEls = selectedIndices.map(i => handCardRefs.value[i]).filter(Boolean)
  if (selectedEls.length) {
    await gsap.to(selectedEls, { y: -170, scale: 1.2, rotation: () => (Math.random() - 0.5) * 12, duration: 0.26, stagger: 0.05, ease: 'power3.out' })
  }
  playHand()
  await nextTick()
  if (playZoneRef.value) {
    gsap.to(playZoneRef.value, { x: 6, duration: 0.05, repeat: 5, yoyo: true, ease: 'none', onComplete: () => gsap.set(playZoneRef.value, { x: 0 }) })
  }
}

// ── 弃牌动效 ──
async function handleDiscard() {
  if (!canDiscard.value) return
  const selectedIndices = [...state.selected]
  const selectedEls = selectedIndices.map(i => handCardRefs.value[i]).filter(Boolean)
  if (selectedEls.length) {
    await gsap.to(selectedEls, { y: 90, scale: 0.65, opacity: 0, rotation: () => (Math.random() - 0.5) * 22, duration: 0.22, stagger: 0.04, ease: 'power2.in' })
  }
  discardCards()
}

function handleRestart() { restartGame() }

// ── 得分动效 ──
let prevScore = 0
watch(() => state.score, (newVal) => {
  if (newVal > prevScore && scoreRef.value) {
    gsap.fromTo(scoreRef.value, { scale: 1.7 }, { scale: 1, duration: 0.55, ease: 'back.out(1.7)' })
    const rect = scoreRef.value.getBoundingClientRect()
    confetti({
      particleCount: 90, spread: 85,
      origin: { x: (rect.left + rect.width / 2) / window.innerWidth, y: (rect.top + rect.height / 2) / window.innerHeight },
      colors: ['#FFD700', '#FFA500', '#FF8C00', '#FFFFFF', '#FFE066'],
      startVelocity: 38, gravity: 0.85, scalar: 0.95, ticks: 180,
    })
  }
  prevScore = newVal
})

// ── 响应式缩放 ──
function scaleGame() {
  if (!wrapperRef.value) return
  const s = Math.min(1, (window.innerWidth - 32) / 1080, (window.innerHeight - 32) / 640)
  wrapperRef.value.style.transform = s < 1 ? `scale(${s})` : ''
  wrapperRef.value.style.transformOrigin = 'top center'
  wrapperRef.value.style.marginBottom = s < 1 ? `${640 * s - 640}px` : ''
}
onMounted(() => { animateDeal(); scaleGame(); window.addEventListener('resize', scaleGame) })
onUnmounted(() => window.removeEventListener('resize', scaleGame))
</script>
