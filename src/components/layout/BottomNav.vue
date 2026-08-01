<script setup>
import { useRoute, useRouter } from 'vue-router'
import { computed, ref, nextTick, onMounted } from 'vue'
import { Home, LockOpen, Trophy, StickyNote, Target, MessageCircleQuestion, Camera } from 'lucide-vue-next'
import { useSettingsStore } from '@/stores/settingsStore.js'
import { useAuthStore } from '@/stores/authStore.js'

const route = useRoute()
const router = useRouter()
const settingsStore = useSettingsStore()
const authStore = useAuthStore()

const participantNavItems = [
  { path: '/home', label: 'Home', icon: Home },
  { path: '/challenges', label: 'Quest', icon: Target },
  { path: '/unlock', label: 'Unlock', icon: LockOpen },
  { path: '/twibbon', label: 'Twibbon', icon: Camera },
  { path: '/qna', label: 'QnA', icon: MessageCircleQuestion },
  { path: '/leaderboard', label: 'Rank', icon: Trophy },
  { path: '/wall', label: 'Wall', icon: StickyNote },
]

const panitiaNavItems = [
  { path: '/panitia/dashboard', label: 'Game', icon: Target },
  { path: '/twibbon', label: 'Twibbon', icon: Camera },
  { path: '/leaderboard', label: 'Rank', icon: Trophy },
  { path: '/wall', label: 'Wall', icon: StickyNote },
]

const navItems = computed(() => {
  const items = authStore.isPanitia ? panitiaNavItems : participantNavItems
  return items.filter((item) => {
    if (item.path === '/wall' && settingsStore.wallMode === 'hidden') return false
    return !item.minEventDay || settingsStore.eventDay >= item.minEventDay
  })
})

const ready = ref(false)

const touchStartX = ref(0)
const touchStartY = ref(0)
const swiping = ref(false)
const dragOffset = ref(0)

const activeIndex = computed(() => {
  const idx = navItems.value.findIndex((item) => route.path === item.path || route.path.startsWith(item.path + '/'))
  return idx >= 0 ? idx : 0
})

function goTo(index) {
  const target = navItems.value[index]
  if (!target || route.path === target.path) return
  router.push(target.path)
}

function onTouchStart(e) {
  touchStartX.value = e.touches[0].clientX
  touchStartY.value = e.touches[0].clientY
  swiping.value = false
}

function onTouchMove(e) {
  const dx = e.touches[0].clientX - touchStartX.value
  const dy = e.touches[0].clientY - touchStartY.value
  if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) {
    swiping.value = true
    // Smooth resistance for iOS-like drag
    dragOffset.value = dx * 0.35
  }
}

function onTouchEnd(e) {
  if (!swiping.value) return
  const dx = e.changedTouches[0].clientX - touchStartX.value
  const threshold = 40
  
  // Snap back immediately
  dragOffset.value = 0
  
  if (dx <= -threshold) goTo(Math.min(navItems.value.length - 1, activeIndex.value + 1))
  else if (dx >= threshold) goTo(Math.max(0, activeIndex.value - 1))
  
  swiping.value = false
}

onMounted(async () => {
  if (!settingsStore.isLoaded) settingsStore.fetch()
  await nextTick()
  ready.value = true
})
</script>

<template>
  <nav
    class="bottom-nav fixed bottom-0 left-0 right-0 z-50 px-4"
    style="padding-bottom: calc(10px + env(safe-area-inset-bottom));"
  >
    <div class="mx-auto max-w-md">
      <div
        class="bottom-nav__track relative h-16 rounded-full px-1.5 transition-transform"
        :class="swiping ? 'duration-0' : 'duration-300 ease-out'"
        :style="{ 
          '--nav-count': navItems.length,
          transform: `translate3d(${dragOffset}px, 0, 0)`
        }"
        @touchstart.passive="onTouchStart"
        @touchmove.passive="onTouchMove"
        @touchend.passive="onTouchEnd"
      >
        <div
          class="bottom-nav__pill absolute z-0 rounded-full"
          :class="{ 'bottom-nav__pill--ready': ready }"
          :style="{ transform: `translate3d(${activeIndex * 100}%, 0, 0)` }"
        />

        <button
          v-for="(item, index) in navItems"
          :key="item.path"
          type="button"
          class="bottom-nav__item relative z-10 flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full"
          :class="{ 'is-active': index === activeIndex }"
          :aria-current="index === activeIndex ? 'page' : undefined"
          @click="goTo(index)"
        >
          <component
            :is="item.icon"
            class="bottom-nav__icon h-[20px] w-[20px]"
            :stroke-width="index === activeIndex ? 2.25 : 1.85"
          />
          <span class="bottom-nav__label truncate px-0.5 text-[10px] leading-none tracking-wide">
            {{ item.label }}
          </span>
        </button>
      </div>
    </div>
  </nav>
</template>

<style scoped>
.bottom-nav__track {
  display: grid;
  grid-template-columns: repeat(var(--nav-count), minmax(0, 1fr));
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.08), transparent 42%),
    rgba(15, 30, 44, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow:
    0 10px 28px rgba(0, 0, 0, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.10);
  backdrop-filter: blur(14px) saturate(130%);
  -webkit-backdrop-filter: blur(14px) saturate(130%);
  isolation: isolate;
  contain: layout paint style;
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  /* Remove static transform as it's handled by inline style now */
}

.bottom-nav__pill {
  top: 6px;
  bottom: 6px;
  left: 6px;
  width: calc((100% - 12px) / var(--nav-count));
  background: rgba(255 107 92 / 0.16);
  border: 1px solid rgba(255, 107, 92, 0.28);
  box-shadow:
    0 0 14px rgba(255, 107, 92, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
  opacity: 0;
  will-change: transform, width;
  transform: translate3d(0, 0, 0);
  transition: none;
}

.bottom-nav__pill--ready {
  opacity: 1;
  transition:
    transform 0.34s cubic-bezier(0.22, 1, 0.36, 1),
    width 0.34s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.2s ease;
}

.bottom-nav__item {
  width: 100%;
  min-width: 0;
  color: rgb(148 163 184);
  transition: color 0.22s ease;
  -webkit-tap-highlight-color: transparent;
}

.bottom-nav__item:active {
  transform: scale(0.96);
}

.bottom-nav__item.is-active {
  color: #ff6b5c;
}

.bottom-nav__icon {
  transition:
    transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    filter 0.28s ease,
    color 0.22s ease;
}

.bottom-nav__item.is-active .bottom-nav__icon {
  transform: scale(1.08);
  filter: drop-shadow(0 0 8px rgba(255, 107, 92, 0.45));
}

.bottom-nav__label {
  font-weight: 500;
  transition:
    color 0.22s ease,
    font-weight 0.22s ease,
    opacity 0.22s ease;
  opacity: 0.85;
}

.bottom-nav__item.is-active .bottom-nav__label {
  font-weight: 600;
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  .bottom-nav__pill--ready,
  .bottom-nav__icon,
  .bottom-nav__label,
  .bottom-nav__item {
    transition: none !important;
  }
}
</style>
