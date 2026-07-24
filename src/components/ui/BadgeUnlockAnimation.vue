<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import { Zap, Target, Crown, Trophy } from 'lucide-vue-next'

const authStore = useAuthStore()

const currentBadge = ref(null)
const isVisible = ref(false)
const badgeConfig = ref({})

let animationTimeout = null

const configs = {
  'speed_demon': {
    icon: Zap,
    label: 'Speed Demon',
    description: 'Masuk dalam 10 tercepat menyelesaikan challenge!',
    colorClass: 'text-brand',
    bgClass: 'bg-brand/10 border-brand/20'
  },
  'first_blood': {
    icon: Target,
    label: 'First Blood',
    description: 'Orang pertama yang memecahkan challenge!',
    colorClass: 'text-pink',
    bgClass: 'bg-pink/10 border-pink/20'
  },
  'king_of_the_hill': {
    icon: Crown,
    label: 'King of the Hill',
    description: 'Berhasil merebut rank #1 di leaderboard!',
    colorClass: 'text-royal',
    bgClass: 'bg-royal/10 border-royal/20'
  },
  'completionist': {
    icon: Trophy,
    label: 'Completionist',
    description: 'Berhasil menyelesaikan semua challenge!',
    colorClass: 'text-teal',
    bgClass: 'bg-teal/10 border-teal/20'
  }
}

watch(() => authStore.newBadgesQueue.length, (newLength) => {
  if (newLength > 0 && !isVisible.value) {
    playNextAnimation()
  }
})

function playNextAnimation() {
  const badgeId = authStore.shiftBadgeAnimation()
  if (!badgeId) return

  currentBadge.value = badgeId
  badgeConfig.value = configs[badgeId] || {
    icon: Trophy,
    label: 'Unknown',
    description: 'Kamu mendapatkan lencana baru!',
    colorClass: 'text-text-primary',
    bgClass: 'bg-white/10'
  }

  isVisible.value = true

  // Hide after 4 seconds
  animationTimeout = setTimeout(() => {
    isVisible.value = false
    
    // Check for next badge in queue after animation out
    setTimeout(() => {
      if (authStore.newBadgesQueue.length > 0) {
        playNextAnimation()
      }
    }, 500)
  }, 4000)
}

onUnmounted(() => {
  if (animationTimeout) clearTimeout(animationTimeout)
})
</script>

<template>
  <Teleport to="body">
    <div 
      class="fixed inset-0 z-[100] pointer-events-none flex items-center justify-center overflow-hidden transition-opacity duration-300"
      :class="isVisible ? 'opacity-100 bg-base-bg/60 backdrop-blur-sm' : 'opacity-0'"
    >
      <div 
        v-if="isVisible"
        class="bg-base-card border border-base-border/50 rounded-2xl p-6 shadow-2xl flex flex-col items-center max-w-sm w-full mx-4 relative overflow-visible slide-up-anim pointer-events-auto"
      >
        <!-- Confetti / glow background -->
        <div class="absolute inset-0 bg-gradient-to-t from-transparent to-brand/5 rounded-2xl"></div>

        <!-- Digi Mascot -->
        <div class="w-32 h-32 -mt-20 mb-4 animate-bounce">
          <img src="/Digi.png" alt="Digi Mascot" class="w-full h-full object-contain drop-shadow-xl" />
        </div>

        <h3 class="text-xl font-bold text-text-primary mb-1">Badge Baru!</h3>
        
        <div class="flex items-center gap-3 my-4 p-3 rounded-xl border w-full justify-center" :class="badgeConfig.bgClass">
          <component :is="badgeConfig.icon" class="w-8 h-8" :class="badgeConfig.colorClass" />
          <div class="flex flex-col">
            <span class="font-bold text-lg leading-tight" :class="badgeConfig.colorClass">{{ badgeConfig.label }}</span>
          </div>
        </div>
        
        <p class="text-sm text-text-secondary text-center px-4">
          {{ badgeConfig.description }}
        </p>

        <!-- Close button (optional to skip) -->
        <button 
          @click="isVisible = false"
          class="absolute top-2 right-2 p-2 text-text-muted hover:text-text-primary transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.slide-up-anim {
  animation: slideUpBounce 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}

@keyframes slideUpBounce {
  0% {
    transform: translateY(100vh) scale(0.8);
  }
  100% {
    transform: translateY(0) scale(1);
  }
}
</style>
