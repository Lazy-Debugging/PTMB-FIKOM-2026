<script setup>
import { ref, computed } from 'vue'
import StickyNoteCard from '@/components/ui/StickyNote.vue'
import logoUrl from '@/assets/images/logo.png'

const props = defineProps({
  messages: {
    type: Array,
    required: true
  },
  watermark: {
    type: String,
    default: 'Digital Wall • PTMB FIKOM 2026'
  }
})

// Konfigurasi GIF
const W = 1080
const H = 1080
const MSGS_PER_SLIDE = 6

const renderEl = ref(null)
const currentSlide = ref(0)
const isRendering = ref(false)

const slides = computed(() => {
  const arr = []
  for (let i = 0; i < props.messages.length; i += MSGS_PER_SLIDE) {
    arr.push(props.messages.slice(i, i + MSGS_PER_SLIDE))
  }
  return arr
})

const activeMessages = computed(() => {
  if (slides.value.length === 0) return []
  return slides.value[currentSlide.value] || []
})

const noteColor = (colorIdx) => {
  const colors = ['#FF6B5C', '#35C4BE', '#FFC83D', '#FF9838', '#4FB6E8', '#FF7BA6']
  return colors[colorIdx % colors.length]
}

const getRotation = (i) => {
  const salt = i * 13.5
  return (salt % 10) - 5
}

// Fungsi ekspor GIF akan dipanggil dari luar (via ref)
defineExpose({
  renderEl,
  slidesCount: computed(() => slides.value.length),
  setSlide: (idx) => {
    currentSlide.value = idx
  },
  startRenderMode: () => {
    isRendering.value = true
    currentSlide.value = 0
  },
  endRenderMode: () => {
    isRendering.value = false
  }
})
</script>

<template>
  <!-- Render Container Off-screen -->
  <div
    v-if="isRendering"
    class="fixed top-0 left-0 -z-50 opacity-0 pointer-events-none"
    :style="{ width: `${W}px`, height: `${H}px` }"
  >
    <div
      ref="renderEl"
      class="w-full h-full relative overflow-hidden brick-wall wall-light wall-vignette flex flex-col p-12"
      :style="{ width: `${W}px`, height: `${H}px`, backgroundColor: '#211713' }"
    >
      <!-- Header -->
      <div class="flex items-center justify-between mb-16 px-6">
        <div class="flex items-center gap-6 glass-1 px-8 py-5 rounded-[2rem] border-white/15">
          <img :src="logoUrl" alt="Logo" class="w-20 h-20 drop-shadow-md" />
          <div>
            <h1 class="text-4xl font-black text-white drop-shadow-lg tracking-wide uppercase">
              Digital Wall
            </h1>
            <p class="text-2xl font-semibold text-brand tracking-widest uppercase">
              PTMB Fikom 2026
            </p>
          </div>
        </div>
        <div class="glass-1 px-6 py-4 rounded-3xl border-white/10 text-white/60 text-xl font-medium tracking-wider">
          {{ currentSlide + 1 }} / {{ slides.length }}
        </div>
      </div>

      <!-- Notes Grid -->
      <div class="flex-1 px-8 grid grid-cols-2 gap-x-20 gap-y-16 content-start">
        <div v-for="(msg, i) in activeMessages" :key="msg.id" class="transform origin-center scale-[1.35]">
          <StickyNoteCard
            :content="msg.content"
            :session="msg.session"
            :color="noteColor(msg.color)"
            :rotation="getRotation(i)"
          />
        </div>
      </div>
      
      <!-- Footer Watermark -->
      <div class="absolute bottom-10 inset-x-0 text-center">
        <p class="text-white/40 font-bold text-2xl tracking-[0.2em] uppercase">
          {{ watermark }}
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.brick-wall {
  background-color: #3b281f;
  background-image:
    linear-gradient(335deg, rgba(255,255,255,0.03) 0%, transparent 100%),
    linear-gradient(rgba(0,0,0,0.4) 2px, transparent 2px),
    linear-gradient(90deg, rgba(0,0,0,0.4) 2px, transparent 2px),
    linear-gradient(rgba(0,0,0,0.3) 1px, transparent 1px),
    linear-gradient(90deg, rgba(0,0,0,0.3) 1px, transparent 1px);
  background-size: 100% 100%, 80px 40px, 80px 40px, 40px 20px, 40px 20px;
  background-position: 0 0, -2px -2px, -2px -2px, -1px -1px, -1px -1px;
}
.wall-light {
  box-shadow: inset 0 0 120px rgba(0,0,0,0.5);
}
.wall-vignette::after {
  content: "";
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 50% 40%, transparent 40%, rgba(0,0,0,0.7) 100%);
  pointer-events: none;
}
</style>
