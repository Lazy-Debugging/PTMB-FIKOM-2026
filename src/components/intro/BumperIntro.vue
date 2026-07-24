<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import logoUrl from '@/assets/images/logo.png'

const router = useRouter()
const showLogo = ref(false)
const showTitle = ref(false)
const showSubtitle = ref(false)
const showGlow = ref(false)
const isFadingOut = ref(false)
const titleText = 'RISE OF THE CYBERIAN'

const titleLetters = computed(() => titleText.split(''))

// Playful floating particles in logo colors (stars & candy dots)
const palette = ['#FF6B5C', '#35C4BE', '#FFC83D', '#FF9838', '#4FB6E8', '#FF7BA6']
const sparkles = computed(() => Array.from({ length: 18 }, (_, i) => ({
  id: i,
  size: 4 + Math.random() * 8,
  left: 8 + Math.random() * 84,
  top: 10 + Math.random() * 80,
  color: palette[i % palette.length],
  delay: Math.random() * 1.5,
  duration: 2.5 + Math.random() * 2.5,
  isStar: i % 3 === 0,
})))

const getLetterDelay = (index) => {
  let delay = index * 0.035
  if (index >= 4) delay += 0.08
  if (index >= 7) delay += 0.08
  if (index >= 11) delay += 0.08
  return `${delay}s`
}

onMounted(() => {
  setTimeout(() => { showGlow.value = true }, 150)
  setTimeout(() => { showLogo.value = true }, 350)
  setTimeout(() => { showTitle.value = true }, 1050)
  setTimeout(() => { showSubtitle.value = true }, 1700)

  setTimeout(() => {
    isFadingOut.value = true
    setTimeout(() => {
      localStorage.setItem('ptmb_has_seen_bumper', 'true')
      router.replace('/login')
    }, 700)
  }, 3400)
})
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex flex-col items-center justify-center bg-base-dark overflow-hidden"
    :class="{ 'animate-fade-out': isFadingOut }"
  >
    <!-- Warm ambient drifting blobs -->
    <div class="absolute inset-0 pointer-events-none">
      <div class="ambient-blob w-[520px] h-[520px] top-1/4 left-1/2 -translate-x-1/2"
        style="background: radial-gradient(circle, #FF6B5C 0%, #FF9838 40%, transparent 70%); opacity: 0.16; filter: blur(90px);">
      </div>
      <div class="ambient-blob w-[340px] h-[340px] bottom-1/4 left-1/5"
        style="background: radial-gradient(circle, #35C4BE, transparent 60%); opacity: 0.14; filter: blur(75px);">
      </div>
      <div class="ambient-blob w-[280px] h-[280px] top-1/3 right-1/5"
        style="background: radial-gradient(circle, #FFC83D, transparent 60%); opacity: 0.12; filter: blur(70px);">
      </div>
    </div>

    <!-- Soft grid overlay -->
    <div class="absolute inset-0 cyber-grid opacity-25"></div>

    <!-- Floating star / candy particles in logo colors -->
    <div class="absolute inset-0 pointer-events-none overflow-hidden">
      <div
        v-for="s in sparkles"
        :key="s.id"
        class="absolute"
        :style="{
          left: `${s.left}%`,
          top: `${s.top}%`,
          opacity: 0,
          animation: `drift ${s.duration}s ease-in-out ${s.delay}s infinite, pulseSoft ${s.duration}s ease-in-out ${s.delay}s infinite`,
        }"
      >
        <svg v-if="s.isStar" :width="s.size + 4" :height="s.size + 4" viewBox="0 0 24 24" :fill="s.color"
          :style="{ filter: `drop-shadow(0 0 5px ${s.color})` }">
          <path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.8 5.9 21.4l1.4-6.8L2.2 9.9l6.9-.8z" />
        </svg>
        <div v-else class="rounded-full"
          :style="{ width: `${s.size}px`, height: `${s.size}px`, backgroundColor: s.color, boxShadow: `0 0 8px ${s.color}` }">
        </div>
      </div>
    </div>

    <!-- Glow ring behind logo -->
    <div
      class="absolute top-[38%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full blur-3xl transition-opacity duration-1000"
      :class="showGlow ? 'opacity-30' : 'opacity-0'"
      style="background: radial-gradient(circle, rgba(255,107,92,0.5), rgba(53,196,190,0.25), transparent 70%);"
    ></div>

    <!-- Hero logo with bounce-in + rotating glow ring -->
    <div class="mb-7 relative">
      <!-- rotating conic halo -->
      <div
        class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full transition-opacity duration-700"
        :class="showLogo ? 'opacity-60' : 'opacity-0'"
        style="background: conic-gradient(from 0deg, #FF6B5C, #FF9838, #FFC83D, #35C4BE, #4FB6E8, #FF7BA6, #FF6B5C); filter: blur(26px); animation: spin 12s linear infinite;"
      ></div>
      <div
        class="relative w-48 h-48 flex items-center justify-center"
        :style="showLogo ? 'animation: bounceIn 0.8s cubic-bezier(0.34,1.56,0.64,1) forwards;' : 'opacity:0;'"
      >
        <img
          :src="logoUrl"
          alt="PTMB Fikom 2026"
          class="w-44 h-44 object-contain drop-shadow-[0_8px_28px_rgba(255,107,92,0.35)]"
          :style="showLogo ? 'animation: float 5s ease-in-out 0.8s infinite;' : ''"
        />
      </div>
    </div>

    <!-- Tagline with letter reveal -->
    <div class="text-center mb-3 px-4 sm:px-6">
      <h1
        class="text-[19px] sm:text-[24px] font-bold tracking-[0.08em] sm:tracking-[0.14em] flex items-center justify-center flex-wrap bg-clip-text text-transparent max-w-[320px] sm:max-w-none mx-auto"
        style="background-image: linear-gradient(100deg, #FF6B5C, #FF9838 55%, #FFC83D); filter: drop-shadow(0 2px 12px rgba(255,107,92,0.3));"
      >
        <span
          v-for="(letter, i) in titleLetters"
          :key="i"
          class="inline-block transition-all duration-300"
          :class="showTitle ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'"
          :style="{ transitionDelay: getLetterDelay(i) }"
        >
          {{ letter === ' ' ? '\u00A0' : letter }}
        </span>
      </h1>
    </div>

    <!-- Subtitle -->
    <div
      class="text-center transition-all duration-500"
      :class="showSubtitle ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'"
    >
      <div class="flex items-center justify-center gap-2">
        <span class="h-px w-6 bg-gradient-to-r from-transparent to-teal/60"></span>
        <p class="text-text-secondary text-xs tracking-[0.25em] uppercase font-medium">
          PTMB Fikom SCU 2026
        </p>
        <span class="h-px w-6 bg-gradient-to-l from-transparent to-teal/60"></span>
      </div>
    </div>
  </div>
</template>
