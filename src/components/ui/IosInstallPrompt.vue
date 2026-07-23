<script setup>
import { ref, onMounted } from 'vue'
import { Share, PlusSquare, X } from 'lucide-vue-next'
import GlassSurface from './GlassSurface.vue'

const showPrompt = ref(false)
const debugInfo = ref('')

onMounted(() => {
  // Check if it's iOS
  const userAgent = window.navigator.userAgent.toLowerCase()
  const isIos = /iphone|ipad|ipod/.test(userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  
  // Check if it's already installed
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone
  
  // Check if they previously dismissed the prompt
  const hasDismissed = localStorage.getItem('ptmb_dismissed_ios_prompt')

  const urlParams = new URLSearchParams(window.location.search)
  const forceShow = urlParams.get('debug') === 'pwa'

  debugInfo.value = `iOS:${isIos} Std:${isStandalone} Dis:${hasDismissed}`

  if (forceShow || (isIos && !isStandalone && !hasDismissed)) {
    // Adding a slight delay so it doesn't pop up instantly
    setTimeout(() => {
      showPrompt.value = true
    }, 500)
  }
})

const dismiss = () => {
  showPrompt.value = false
  localStorage.setItem('ptmb_dismissed_ios_prompt', 'true')
}
</script>

<template>
  <transition
    enter-active-class="transition duration-300 ease-out"
    enter-from-class="transform translate-y-full opacity-0"
    enter-to-class="transform translate-y-0 opacity-100"
    leave-active-class="transition duration-200 ease-in"
    leave-from-class="transform translate-y-0 opacity-100"
    leave-to-class="transform translate-y-full opacity-0"
  >
    <div v-if="showPrompt" class="fixed bottom-0 left-0 right-0 z-[200] p-4 pointer-events-none pb-safe">
      <GlassSurface level="1" class="p-4 pointer-events-auto relative border-brand/30 shadow-[0_0_20px_rgba(255,107,92,0.2)]">
        <button 
          @click="dismiss" 
          class="absolute top-2 right-2 p-1.5 text-text-muted hover:text-text-primary bg-white/5 rounded-full transition-colors"
          aria-label="Tutup"
        >
          <X class="w-4 h-4" />
        </button>
        
        <div class="flex gap-4">
          <div class="w-12 h-12 shrink-0 rounded-xl bg-brand/20 flex items-center justify-center border border-brand/40">
            <img src="/icons/icon-192x192.png" alt="PTMB" class="w-8 h-8 rounded-lg" />
          </div>
          
          <div class="flex-1 space-y-1.5 pt-0.5 pr-4">
            <h3 class="text-sm font-semibold text-text-primary">Install Aplikasi PTMB</h3>
            <p class="text-xs text-text-secondary leading-relaxed">
              Install aplikasi ini di iPhone kamu untuk pengalaman lebih baik dan akses tanpa internet.
            </p>
            
            <div class="mt-3 flex flex-col gap-2 bg-black/20 p-2.5 rounded-lg border border-white/5 text-xs text-text-secondary">
              <div class="flex items-center gap-2">
                <span class="w-5 h-5 flex items-center justify-center bg-white/10 rounded-full font-bold text-[10px]">1</span>
                <span>Tekan ikon <Share class="w-3.5 h-3.5 inline text-royal mx-0.5 mb-0.5" /> di menu bawah browser.</span>
              </div>
              <div class="flex items-center gap-2">
                <span class="w-5 h-5 flex items-center justify-center bg-white/10 rounded-full font-bold text-[10px]">2</span>
                <span>Pilih <span class="text-text-primary font-medium bg-white/5 px-1.5 py-0.5 rounded ml-0.5 border border-white/10"><PlusSquare class="w-3 h-3 inline mr-1 mb-0.5 text-text-muted"/>Add to Home Screen</span>.</span>
              </div>
            </div>
            
            <p v-if="debugInfo" class="text-[8px] text-white/30 mt-1">{{ debugInfo }}</p>
          </div>
        </div>
      </GlassSurface>
    </div>
  </transition>
</template>

<style scoped>
/* Safe area for newer iPhones with home indicator */
.pb-safe {
  padding-bottom: env(safe-area-inset-bottom, 16px);
  padding-bottom: max(16px, env(safe-area-inset-bottom));
}
</style>
