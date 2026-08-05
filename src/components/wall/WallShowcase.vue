<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { X, Play, Pause, SkipBack, SkipForward, RotateCcw } from 'lucide-vue-next'
import StickyNoteCard from '@/components/ui/StickyNote.vue'
import { useFullscreen } from '@/composables/useFullscreen.js'
import logoUrl from '@/assets/images/logo.png'

const props = defineProps({
  messages: { type: Array, required: true }
})
const emit = defineEmits(['close'])

const { request: requestFs, exit: exitFs } = useFullscreen()

const NOTE_W = 210
const NOTE_H = 195
const GAP = 22
const PAD = 48
const DWELL_NOTE = 3000
const DWELL_GROUP = 3800
const INTRO_MS = 3200
const FLY_MS = 1100
const SPEEDS = [1, 1.5, 2]

const rootEl = ref(null)
const phase = ref('intro') // intro | flyin | tour | finale
const introPhase = ref('run') // run | look | zoom
const current = ref(0)
const isPlaying = ref(true)
const speedIdx = ref(0)
const vw = ref(window.innerWidth)
const vh = ref(window.innerHeight)
let timer = null
let bgm = null

// Deterministic pseudo-random per note index (stable across re-renders)
const seeded = (i, salt = 0) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}

const noteColor = (colorIdx) => {
  const colors = ['#FF6B5C', '#35C4BE', '#FFC83D', '#FF9838', '#4FB6E8', '#FF7BA6']
  return colors[colorIdx % colors.length]
}

const layout = computed(() => {
  const n = props.messages.length
  const cols = Math.max(2, Math.ceil(Math.sqrt(n * 1.7)))
  const rows = Math.max(1, Math.ceil(n / cols))
  const notes = props.messages.map((msg, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    return {
      msg,
      x: PAD + col * (NOTE_W + GAP) + (seeded(i, 1) - 0.5) * 14,
      y: PAD + row * (NOTE_H + GAP) + (seeded(i, 2) - 0.5) * 16,
      rot: (seeded(i, 3) - 0.5) * 6,
      camRx: (seeded(i, 4) - 0.5) * 5,
      camRy: (seeded(i, 5) - 0.5) * 7,
      fx: (seeded(i, 6) - 0.5) * 1400,
      fy: (seeded(i, 7) - 0.5) * 900,
      fr: (seeded(i, 8) - 0.5) * 50
    }
  })
  return {
    notes,
    cols,
    rows,
    wallW: cols * (NOTE_W + GAP) - GAP + PAD * 2,
    wallH: rows * (NOTE_H + GAP) - GAP + PAD * 2
  }
})

const stagger = computed(() => {
  const n = Math.max(props.messages.length, 1)
  return Math.min(240, Math.max(45, Math.floor(3200 / n)))
})

const flyInTotal = computed(
  () => FLY_MS + stagger.value * Math.max(layout.value.notes.length - 1, 0) + 500
)

const overviewScale = computed(() => {
  const s = Math.min(
    (vw.value * 0.9) / layout.value.wallW,
    (vh.value * 0.78) / layout.value.wallH
  )
  return Math.min(s, 1.1)
})

const zoomScale = computed(() => {
  const s = Math.min(vw.value / (NOTE_W * 1.7), vh.value / (NOTE_H * 2.1))
  return Math.min(Math.max(s, 1.4), 2.8)
})

const speed = computed(() => SPEEDS[speedIdx.value])

const isPortrait = computed(() => vh.value > vw.value)

// Tur adaptif: close-up per note untuk sedikit pesan,
// per-kelompok dengan jalur ular (serpentine) untuk banyak pesan.
const stops = computed(() => {
  const { notes, cols, rows } = layout.value
  const n = notes.length
  if (!n) return []
  let gC = 1
  let gR = 1
  if (n > 14) {
    gC = isPortrait.value ? 2 : 3
    gR = isPortrait.value ? 3 : 2
  }
  const groupCols = Math.ceil(cols / gC)
  const groupRows = Math.ceil(rows / gR)
  const out = []
  for (let r = 0; r < groupRows; r++) {
    const order = [...Array(groupCols).keys()]
    if (r % 2 === 1) order.reverse()
    for (const c of order) {
      const idxs = []
      for (let i = 0; i < n; i++) {
        const col = i % cols
        const row = Math.floor(i / cols)
        if (col >= c * gC && col < (c + 1) * gC && row >= r * gR && row < (r + 1) * gR) {
          idxs.push(i)
        }
      }
      if (!idxs.length) continue
      let minX = Infinity
      let minY = Infinity
      let maxX = -Infinity
      let maxY = -Infinity
      for (const i of idxs) {
        const nt = notes[i]
        minX = Math.min(minX, nt.x)
        minY = Math.min(minY, nt.y)
        maxX = Math.max(maxX, nt.x + NOTE_W)
        maxY = Math.max(maxY, nt.y + NOTE_H)
      }
      const k = out.length
      out.push({
        idxs,
        cx: (minX + maxX) / 2,
        cy: (minY + maxY) / 2,
        w: maxX - minX + 40,
        h: maxY - minY + 40,
        rx: (seeded(k, 21) - 0.5) * 4,
        ry: (seeded(k, 22) - 0.5) * 6
      })
    }
  }
  return out
})

const activeSet = computed(() => {
  if (phase.value !== 'tour') return new Set()
  return new Set(stops.value[current.value]?.idxs || [])
})

const isGroupTour = computed(() => (stops.value[0]?.idxs.length || 1) > 1)

const dwellMs = computed(
  () => Math.round((isGroupTour.value ? DWELL_GROUP : DWELL_NOTE) / speed.value)
)

const cameraStyle = computed(() => {
  const { wallW, wallH } = layout.value
  const stop = stops.value[current.value]
  let t
  if (phase.value === 'tour' && stop) {
    const single = stop.idxs.length === 1
    const fit = Math.min((vw.value * 0.88) / stop.w, (vh.value * 0.7) / stop.h)
    const Z = single ? zoomScale.value : Math.min(Math.max(fit, 0.45), 2.4)
    const cx = (wallW / 2 - stop.cx) * Z
    const cy = (wallH / 2 - stop.cy) * Z
    t = `translate(-50%, -50%) translate3d(${cx}px, ${cy}px, 0) rotateX(${stop.rx}deg) rotateY(${stop.ry}deg) scale(${Z})`
  } else if (phase.value === 'finale') {
    t = `translate(-50%, -50%) scale(${overviewScale.value})`
  } else {
    t = `translate(-50%, -50%) rotateX(7deg) rotateY(-9deg) scale(${overviewScale.value * 0.94})`
  }
  return {
    width: `${wallW}px`,
    height: `${wallH}px`,
    transform: t,
    transitionDuration: `${Math.max(1.5 / speed.value, 0.85)}s`
  }
})

const noteClass = (i) => {
  if (phase.value === 'intro') return 'opacity-0'
  if (phase.value === 'flyin') return 'sc-fly'
  if (phase.value === 'tour') {
    if (!activeSet.value.has(i)) return 'sc-dim'
    return isGroupTour.value ? 'sc-lit' : 'sc-active'
  }
  return ''
}

const noteStyle = (n, i) => ({
  left: `${n.x}px`,
  top: `${n.y}px`,
  width: `${NOTE_W}px`,
  '--fx': `${n.fx}px`,
  '--fy': `${n.fy}px`,
  '--fr': `${n.fr}deg`,
  animationDelay: phase.value === 'flyin' ? `${i * stagger.value}ms` : '0ms',
  zIndex: phase.value === 'tour' && activeSet.value.has(i) ? 5 : 1
})

const sparkStyle = (p) => ({
  left: `${8 + seeded(p, 11) * 84}%`,
  top: `${10 + seeded(p, 12) * 70}%`,
  fontSize: `${12 + seeded(p, 13) * 14}px`,
  animationDelay: `${seeded(p, 14) * 2.4}s`
})

// ===== Sequencing =====
const clearTimer = () => {
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
}

const scheduleAdvance = () => {
  clearTimer()
  if (!isPlaying.value) return
  timer = setTimeout(() => {
    if (current.value >= stops.value.length - 1) {
      phase.value = 'finale'
    } else {
      current.value++
      scheduleAdvance()
    }
  }, dwellMs.value)
}

const startTour = () => {
  phase.value = 'tour'
  current.value = 0
  scheduleAdvance()
}

const begin = () => {
  clearTimer()
  current.value = 0
  isPlaying.value = true
  if (!props.messages.length) {
    phase.value = 'finale'
    return
  }

  if (!bgm) {
    bgm = new window.Audio('/showcase-bgm.mp3')
    bgm.loop = true
  }
  bgm.currentTime = 0
  bgm.play().catch(e => console.warn('BGM play blocked:', e))

  phase.value = 'intro'
  introPhase.value = 'run'
  
  timer = setTimeout(() => {
    introPhase.value = 'look'
    timer = setTimeout(() => {
      introPhase.value = 'zoom'
      timer = setTimeout(() => {
        phase.value = 'flyin'
        timer = setTimeout(startTour, flyInTotal.value)
      }, 1000)
    }, 2000)
  }, 2500)
}

const togglePlay = () => {
  isPlaying.value = !isPlaying.value
  if (phase.value === 'tour') {
    if (isPlaying.value) scheduleAdvance()
    else clearTimer()
  }
}

const next = () => {
  if (phase.value !== 'tour') return
  if (current.value >= stops.value.length - 1) {
    clearTimer()
    phase.value = 'finale'
  } else {
    current.value++
    scheduleAdvance()
  }
}

const prev = () => {
  if (phase.value !== 'tour' || current.value === 0) return
  current.value--
  scheduleAdvance()
}

const cycleSpeed = () => {
  speedIdx.value = (speedIdx.value + 1) % SPEEDS.length
  if (phase.value === 'tour' && isPlaying.value) scheduleAdvance()
}

const skipToFinale = () => {
  clearTimer()
  phase.value = 'finale'
}

watch(stops, (s) => {
  if (current.value > s.length - 1) current.value = Math.max(s.length - 1, 0)
})

let hiddenPaused = false
const onVisibility = () => {
  if (document.hidden) {
    if (bgm) bgm.pause()
    if (isPlaying.value && phase.value === 'tour') {
      hiddenPaused = true
      isPlaying.value = false
      clearTimer()
    }
  } else if (hiddenPaused) {
    hiddenPaused = false
    isPlaying.value = true
    if (bgm) bgm.play().catch(()=>{})
    if (phase.value === 'tour') scheduleAdvance()
  }
}

const close = async () => {
  if (bgm) {
    bgm.pause()
    bgm.currentTime = 0
  }
  clearTimer()
  await exitFs()
  emit('close')
}

const onKeydown = (e) => {
  if (e.key === 'Escape') {
    e.preventDefault()
    close()
  } else if (e.key === 'ArrowRight') {
    next()
  } else if (e.key === 'ArrowLeft') {
    prev()
  } else if (e.key === ' ') {
    e.preventDefault()
    togglePlay()
  }
}

const onResize = () => {
  vw.value = window.innerWidth
  vh.value = window.innerHeight
}

let touchX = 0
let touchY = 0
const onTouchStart = (e) => {
  touchX = e.changedTouches[0].clientX
  touchY = e.changedTouches[0].clientY
}
const onTouchEnd = (e) => {
  const dx = e.changedTouches[0].clientX - touchX
  const dy = e.changedTouches[0].clientY - touchY
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    if (dx < 0) next()
    else prev()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', onResize)
  document.addEventListener('visibilitychange', onVisibility)
  requestFs(rootEl.value)
  begin()
})

onBeforeUnmount(() => {
  if (bgm) {
    bgm.pause()
    bgm.src = ''
    bgm = null
  }
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', onResize)
  document.removeEventListener('visibilitychange', onVisibility)
  clearTimer()
  exitFs()
})
</script>

<template>
  <Teleport to="body">
    <div
      ref="rootEl"
      class="fixed inset-0 z-[70] overflow-hidden"
      style="background: radial-gradient(120% 100% at 50% 18%, #241610 0%, #120a06 62%, #0a0503 100%);"
      @touchstart.passive="onTouchStart"
      @touchend.passive="onTouchEnd"
    >
      <!-- Ambient bokeh backdrop -->
      <div class="sc-bokeh absolute inset-0 pointer-events-none" aria-hidden="true"></div>

      <!-- 3D viewport -->
      <div class="sc-viewport absolute inset-0">
        <!-- Wall panel = "stage"; camera moves by animating its transform -->
        <div
          class="sc-stage absolute left-1/2 top-1/2 brick-wall wall-light wall-vignette"
          :style="cameraStyle"
        >
          <div
            v-for="(n, i) in layout.notes"
            :key="n.msg.id"
            class="sc-note absolute"
            :class="noteClass(i)"
            :style="noteStyle(n, i)"
          >
            <StickyNoteCard
              :content="n.msg.content"
              :session="n.msg.session"
              :color="noteColor(n.msg.color)"
              :rotation="n.rot"
            />
          </div>
        </div>
      </div>

      <!-- New Story Intro -->
      <div
        v-if="phase === 'intro'"
        class="absolute inset-0 z-20 overflow-hidden pointer-events-none"
      >
        <!-- Digi Running Layer -->
        <div 
          class="absolute bottom-[20%] left-0 w-full h-48 flex items-end justify-center transition-transform duration-1000 ease-in-out"
          :class="introPhase === 'zoom' ? 'scale-[2.5] opacity-0 translate-y-20' : 'scale-100 opacity-100'"
        >
          <div class="relative flex justify-center items-end" :class="introPhase === 'run' ? 'animate-digi-move' : ''">
            <img
              src="/digi-run.png"
              class="h-32 sm:h-48 object-contain z-10"
              :class="introPhase === 'run' ? 'animate-digi-bob' : ''"
              alt="Digi"
            />
            <div v-if="introPhase === 'run'" class="absolute bottom-0 -left-6 w-12 h-4 bg-white/20 blur-sm rounded-full animate-digi-dust"></div>
            <div v-if="introPhase === 'run'" class="absolute bottom-2 -left-12 w-8 h-3 bg-white/10 blur-sm rounded-full animate-digi-dust" style="animation-delay: 150ms"></div>
          </div>
        </div>

        <!-- Wall Silhouette Layer -->
        <div 
          class="absolute inset-y-0 right-0 w-2/3 sm:w-1/2 bg-base-dark/95 border-l border-brand/30 brick-wall transition-all duration-1000 ease-out"
          :class="[
            introPhase === 'run' ? 'translate-x-full opacity-0' : 'translate-x-0 opacity-100',
            introPhase === 'zoom' ? 'scale-150 origin-right' : ''
          ]"
        >
          <div class="absolute inset-0 bg-brand/10 animate-pulse"></div>
        </div>

        <!-- Text Title Layer -->
        <div
          class="absolute inset-0 flex flex-col items-center justify-center text-center px-6 transition-all duration-700 ease-out z-30"
          :class="introPhase === 'run' ? 'opacity-0 scale-95 translate-x-10' : 'opacity-100 scale-100 translate-x-0'"
          style="transition-delay: 300ms;"
        >
          <img
            :src="logoUrl"
            alt="PTMB FIKOM 2026"
            class="w-20 h-20 sm:w-28 sm:h-28 object-contain mb-3 drop-shadow-lg"
          />
          <p class="text-[10px] sm:text-xs text-brand font-bold tracking-[0.35em] uppercase mb-2">
            PTMB 2026
          </p>
          <h2 class="text-3xl sm:text-5xl font-bold text-white drop-shadow-[0_4px_30px_rgba(255,107,92,0.8)]">
            Digital Wall
          </h2>
          <p class="mt-3 text-sm sm:text-base text-text-secondary drop-shadow-md">
            Kesan &amp; pesan dari kita semua ✨
          </p>
        </div>
      </div>

      <!-- Finale sparkles -->
      <div v-if="phase === 'finale'" class="absolute inset-0 z-10 pointer-events-none">
        <span v-for="p in 12" :key="p" class="sc-spark absolute" :style="sparkStyle(p)">✨</span>
      </div>

      <!-- Finale card -->
      <div
        v-if="phase === 'finale'"
        class="sc-finale absolute inset-x-0 bottom-0 z-20 flex flex-col items-center pb-10 px-6"
      >
        <h3 class="text-xl sm:text-2xl font-bold text-text-primary text-center drop-shadow-[0_4px_20px_rgba(0,0,0,0.7)]">
          Terima kasih atas semua kesan &amp; pesan! 💌
        </h3>
        <div class="flex items-center gap-3 mt-5">
          <button
            @click="begin"
            class="flex items-center gap-2 px-4 py-2.5 rounded-full bg-base-dark/60 border border-white/15 text-sm text-text-secondary backdrop-blur-md active:scale-95 transition-all hover:border-brand/40"
          >
            <RotateCcw class="w-4 h-4" />
            Putar Ulang
          </button>
          <button
            @click="close"
            class="flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold shadow-[0_0_20px_rgba(255,107,92,0.35)] active:scale-95 transition-all"
          >
            Selesai
          </button>
        </div>
      </div>

      <!-- Top bar -->
      <div 
        class="absolute top-0 inset-x-0 z-30 flex items-center justify-between px-4"
        style="padding-top: calc(1rem + env(safe-area-inset-top, 0px));"
      >
        <div class="flex items-center gap-2">
          <span
            v-if="phase === 'tour'"
            class="px-3 py-1.5 rounded-full bg-base-dark/60 border border-white/15 text-xs font-medium text-text-secondary backdrop-blur-md"
          >
            {{ current + 1 }} / {{ stops.length }}
          </span>
          <button
            v-if="phase === 'flyin' || phase === 'tour'"
            @click="skipToFinale"
            class="px-3 py-1.5 rounded-full bg-base-dark/60 border border-white/15 text-xs font-medium text-text-secondary backdrop-blur-md active:scale-95 transition-all hover:border-brand/40"
          >
            Lewati
          </button>
        </div>
        <button
          @click="close"
          class="w-10 h-10 rounded-full bg-base-dark/60 border border-white/15 flex items-center justify-center backdrop-blur-md active:scale-90 transition-all hover:bg-base-dark/80"
        >
          <X class="w-4 h-4 text-text-secondary" />
        </button>
      </div>

      <!-- Tour controls -->
      <div
        v-if="phase === 'tour'"
        class="absolute inset-x-0 bottom-0 z-30 flex flex-col items-center gap-3 pb-8"
      >
        <div class="sc-progress">
          <div
            :key="current"
            class="sc-progress-fill"
            :style="{
              animationDuration: `${dwellMs}ms`,
              animationPlayState: isPlaying ? 'running' : 'paused'
            }"
          ></div>
        </div>
        <div class="flex items-center gap-4">
          <button
            @click="prev"
            :disabled="current === 0"
            class="w-11 h-11 rounded-full bg-base-dark/60 border border-white/15 flex items-center justify-center backdrop-blur-md active:scale-90 transition-all disabled:opacity-35"
          >
            <SkipBack class="w-4 h-4 text-text-secondary" />
          </button>
          <button
            @click="togglePlay"
            class="w-14 h-14 rounded-full bg-brand text-white flex items-center justify-center shadow-[0_0_24px_rgba(255,107,92,0.4)] active:scale-90 transition-all"
          >
            <Pause v-if="isPlaying" class="w-5 h-5" />
            <Play v-else class="w-5 h-5 ml-0.5" />
          </button>
          <button
            @click="next"
            class="w-11 h-11 rounded-full bg-base-dark/60 border border-white/15 flex items-center justify-center backdrop-blur-md active:scale-90 transition-all"
          >
            <SkipForward class="w-4 h-4 text-text-secondary" />
          </button>
          <button
            @click="cycleSpeed"
            class="h-11 min-w-11 px-2.5 rounded-full bg-base-dark/60 border border-white/15 flex items-center justify-center backdrop-blur-md active:scale-90 transition-all text-xs font-bold text-text-secondary"
          >
            {{ speed }}&times;
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.sc-viewport {
  perspective: 1600px;
  perspective-origin: 50% 50%;
}

.sc-stage {
  transform-style: preserve-3d;
  will-change: transform;
  transition: transform 1.5s cubic-bezier(0.25, 0.9, 0.3, 1);
  box-shadow:
    0 0 0 10px #5a3720,
    0 0 0 15px #3a2312,
    0 40px 90px rgba(0, 0, 0, 0.65);
}

.sc-note {
  transition: opacity 0.7s ease, transform 0.7s ease;
  backface-visibility: hidden;
}
.sc-note.sc-fly {
  animation: scNoteFly 1.1s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.sc-note.sc-dim {
  opacity: 0.3;
}
.sc-note.sc-lit {
  opacity: 1;
}
.sc-note.sc-active {
  transform: scale(1.05);
}

@keyframes scNoteFly {
  0% {
    opacity: 0;
    transform: translate3d(var(--fx), var(--fy), 620px) rotateX(24deg) rotateZ(var(--fr));
  }
  55% {
    opacity: 1;
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0) rotateX(0deg) rotateZ(0deg);
  }
}

.sc-intro {
  animation: scIntro 3.2s ease both;
}

.sc-intro-logo {
  animation: scLogoPop 1s cubic-bezier(0.34, 1.56, 0.64, 1) both;
  filter: drop-shadow(0 0 28px rgba(255, 200, 61, 0.4)) drop-shadow(0 8px 18px rgba(0, 0, 0, 0.55));
}
@keyframes scLogoPop {
  0% {
    opacity: 0;
    transform: scale(0.5) translateY(14px);
  }
  100% {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}
@keyframes scIntro {
  0% {
    opacity: 0;
    transform: scale(0.94);
  }
  18% {
    opacity: 1;
    transform: scale(1);
  }
  78% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: scale(1.05);
  }
}

.sc-finale {
  animation: scFinale 0.9s ease 0.6s both;
}
@keyframes scFinale {
  from {
    opacity: 0;
    transform: translateY(24px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.sc-progress {
  width: 160px;
  height: 3px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.15);
  overflow: hidden;
}
.sc-progress-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #ff6b5c, #ffc83d);
  transform-origin: left;
  animation: scProgress linear both;
}
@keyframes scProgress {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

.sc-spark {
  animation: scSpark 2.6s ease-in-out infinite;
  opacity: 0;
}

.sc-bokeh {
  background:
    radial-gradient(140px 140px at 12% 16%, rgba(255, 200, 61, 0.13), transparent 70%),
    radial-gradient(90px 90px at 88% 12%, rgba(255, 152, 56, 0.11), transparent 70%),
    radial-gradient(60px 60px at 76% 26%, rgba(255, 200, 61, 0.09), transparent 70%),
    radial-gradient(120px 120px at 6% 78%, rgba(255, 123, 92, 0.09), transparent 70%),
    radial-gradient(70px 70px at 94% 70%, rgba(255, 200, 61, 0.11), transparent 70%),
    radial-gradient(46px 46px at 30% 88%, rgba(255, 216, 102, 0.07), transparent 70%),
    radial-gradient(90px 90px at 55% 6%, rgba(255, 152, 56, 0.07), transparent 70%);
  animation: scBokehDrift 14s ease-in-out infinite alternate;
}
@keyframes scBokehDrift {
  from {
    transform: translate3d(-6px, 4px, 0) scale(1);
  }
  to {
    transform: translate3d(6px, -6px, 0) scale(1.04);
  }
}

/* New Story Intro Keyframes */
@keyframes digiMove {
  0% { transform: translateX(-150vw); }
  100% { transform: translateX(-15vw); }
}

@keyframes digiBob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-12px); }
}

@keyframes digiDust {
  0% { opacity: 0; transform: translateX(10px) scale(0.5); }
  50% { opacity: 1; transform: translateX(-20px) scale(1.5); }
  100% { opacity: 0; transform: translateX(-40px) scale(2); }
}

.animate-digi-move {
  animation: digiMove 2.5s ease-out forwards;
}

.animate-digi-bob {
  animation: digiBob 0.35s ease-in-out infinite;
}

.animate-digi-dust {
  animation: digiDust 0.5s ease-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  .sc-bokeh {
    animation: none;
  }
  .sc-stage {
    transition: none !important;
  }
  .sc-note.sc-fly {
    animation-duration: 0.4s;
  }
}

@keyframes scSpark {
  0%,
  100% {
    opacity: 0;
    transform: translateY(6px) scale(0.8);
  }
  50% {
    opacity: 1;
    transform: translateY(-8px) scale(1.1);
  }
}
</style>
