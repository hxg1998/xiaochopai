import { reactive, computed, ref } from 'vue'

const SUITS = ['♥', '♦', '♣', '♠']
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']

function rankOrder(r) {
  return { A: 14, K: 13, Q: 12, J: 11, '10': 10, 9: 9, 8: 8, 7: 7, 6: 6, 5: 5, 4: 4, 3: 3, 2: 2 }[r]
}
function pointVal(r) {
  if (r === 'A') return 11
  if ('KQJ'.includes(r)) return 10
  return +r
}
function createDeck() {
  const d = []
  for (const s of SUITS) for (const r of RANKS) d.push({ suit: s, rank: r, value: pointVal(r) })
  return d
}
function shuffle(a) {
  a = [...a]
  for (let i = a.length - 1; i > 0; i--) {
    const j = 0 | (Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function detectHand(cards) {
  const n = cards.length
  if (!n) return null
  const ranks = cards.map(c => c.rank)
  const suits = cards.map(c => c.suit)
  const freq = {}
  ranks.forEach(r => { freq[r] = (freq[r] || 0) + 1 })
  const counts = Object.values(freq).sort((a, b) => b - a)
  const sameSuit = suits.every(s => s === suits[0])
  const orders = [...new Set(ranks.map(rankOrder))].sort((a, b) => a - b)
  let isStraight = false
  if (n === 5 && orders.length === 5) {
    if (orders[4] - orders[0] === 4) isStraight = true
    if (!isStraight && orders[0] === 2 && orders[1] === 3 && orders[2] === 4 && orders[3] === 5 && orders[4] === 14) isStraight = true
  }
  const isRoyal = n === 5 && sameSuit && ['A', 'K', 'Q', 'J', '10'].every(r => ranks.includes(r))
  if (isRoyal)                        return { name: '皇家同花顺', base: 100, mult: 8 }
  if (isStraight && sameSuit)         return { name: '同花顺',     base: 100, mult: 8 }
  if (counts[0] === 4)                return { name: '四条',       base: 60,  mult: 7 }
  if (counts[0] === 3 && counts[1] === 2) return { name: '葫芦',  base: 40,  mult: 4 }
  if (n === 5 && sameSuit)            return { name: '同花',       base: 35,  mult: 4 }
  if (isStraight)                     return { name: '顺子',       base: 30,  mult: 4 }
  if (counts[0] === 3)                return { name: '三条',       base: 30,  mult: 3 }
  if (counts[0] === 2 && counts[1] === 2) return { name: '两对',  base: 20,  mult: 2 }
  if (counts[0] === 2)                return { name: '对子',       base: 10,  mult: 2 }
  return                                     { name: '高牌',       base: 5,   mult: 1 }
}

export function calcScore(cards, hand) {
  return (hand.base + cards.reduce((s, c) => s + c.value, 0)) * hand.mult
}

const dealVersion = ref(0)

const state = reactive({
  deck: [],
  hand: [],
  selected: new Set(),
  score: 0,
  target: 300,
  handsLeft: 4,
  discardsLeft: 3,
  status: 'playing',
  lastHandName: '',
  lastHandScore: 0,
})

function initState() {
  const deck = shuffle(createDeck())
  state.deck = deck.slice(8)
  state.hand = deck.slice(0, 8)
  state.selected = new Set()
  state.score = 0
  state.target = 300
  state.handsLeft = 4
  state.discardsLeft = 3
  state.status = 'playing'
  state.lastHandName = ''
  state.lastHandScore = 0
  dealVersion.value++
}

function selCards() {
  return [...state.selected].map(i => state.hand[i])
}

function replenish(toRemove) {
  state.hand = state.hand.filter(c => !toRemove.includes(c))
  const fill = state.deck.splice(0, 8 - state.hand.length)
  state.hand = [...state.hand, ...fill]
  state.selected = new Set()
  dealVersion.value++
}

function playHand() {
  if (state.status !== 'playing') return
  const sel = selCards()
  if (!sel.length || sel.length > 5 || !state.handsLeft) return
  const hand = detectHand(sel)
  const gained = calcScore(sel, hand)
  state.score += gained
  state.handsLeft--
  state.lastHandName = hand.name
  state.lastHandScore = gained
  replenish(sel)
  if (state.score >= state.target) { state.status = 'win'; return }
  if (!state.handsLeft) { state.status = 'lose' }
}

function discardCards() {
  if (state.status !== 'playing') return
  const sel = selCards()
  if (!sel.length || !state.discardsLeft) return
  state.discardsLeft--
  state.lastHandName = ''
  state.lastHandScore = 0
  replenish(sel)
}

function toggleSelect(i) {
  if (state.status !== 'playing') return
  const next = new Set(state.selected)
  if (next.has(i)) next.delete(i)
  else { if (next.size >= 5) return; next.add(i) }
  state.selected = next
}

function restartGame() {
  initState()
}

const selectedCards = computed(() => selCards())

const currentHand = computed(() => {
  const sel = selectedCards.value
  return sel.length ? detectHand(sel) : null
})

const currentHandScore = computed(() => {
  const sel = selectedCards.value
  const hand = currentHand.value
  return hand ? calcScore(sel, hand) : 0
})

const currentHandPoints = computed(() => {
  return selectedCards.value.reduce((s, c) => s + c.value, 0)
})

initState()

export function useGame() {
  return {
    state,
    dealVersion,
    selectedCards,
    currentHand,
    currentHandScore,
    currentHandPoints,
    playHand,
    discardCards,
    toggleSelect,
    restartGame,
  }
}
