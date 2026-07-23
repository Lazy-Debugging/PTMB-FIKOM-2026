<script setup>
import { ref, computed, nextTick, onMounted, onBeforeUnmount, Teleport } from 'vue'
import { StickyNote, Send, X, Maximize2, Minimize2, Lock, Clapperboard } from 'lucide-vue-next'
import GlassSurface from '@/components/ui/GlassSurface.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import StickyNoteCard from '@/components/ui/StickyNote.vue'
import WallShowcase from '@/components/wall/WallShowcase.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import { useFullscreen } from '@/composables/useFullscreen.js'
import { useWall } from '@/composables/useWall.js'
import { useAuthStore } from '@/stores/authStore.js'

const {
  messages, isLoading, mode, error,
  loadMessages, loadSettings, postMessage,
} = useWall()

const { toggle: toggleFs, exit: exitFs } = useFullscreen()
const authStore = useAuthStore()
const canPostWall = computed(() => authStore.user?.role !== 'panitia')

const sessions = ['Semua', 'kesan', 'pesan']
const activeFilter = ref('Semua')
const newMessage = ref('')
const selectedSession = ref('kesan')
const showWriteOverlay = ref(false)
const isImmersive = ref(false)
const immersiveEl = ref(null)
const isSessionBarOpen = ref(false)
const showShowcase = ref(false)

const SETTINGS_POLL_MS = 10_000
let settingsPollTimer = null

onMounted(() => {
  loadSettings()
  loadMessages()
  window.addEventListener('keydown', onKeydown)

  // Poll wall settings so admin mode changes propagate to user side
  settingsPollTimer = setInterval(() => {
    loadSettings()
  }, SETTINGS_POLL_MS)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  if (settingsPollTimer) {
    clearInterval(settingsPollTimer)
    settingsPollTimer = null
  }
})

const filteredMessages = computed(() => {
  if (activeFilter.value === 'Semua') return messages.value
  return messages.value.filter(m => m.session === activeFilter.value)
})

const handleSubmit = async () => {
  if (!newMessage.value.trim()) return
  try {
    await postMessage(newMessage.value.trim(), selectedSession.value, true, null)
    newMessage.value = ''
    showWriteOverlay.value = false
    nextTick(() => {
      const grid = document.querySelector('.wall-notes-grid')
      if (grid) grid.scrollTop = 0
    })
  } catch {}
}

const getRotation = () => {
  const angles = [-2.5, -1.2, 0, 1.2, 2.5]
  return angles[Math.floor(Math.random() * angles.length)]
}

const noteColor = (colorIdx) => {
  const colors = ['#FF6B5C', '#35C4BE', '#FFC83D', '#FF9838', '#4FB6E8', '#FF7BA6']
  return colors[colorIdx % colors.length]
}

const enterImmersive = async () => {
  isImmersive.value = true
  await nextTick()
  await toggleFs(immersiveEl.value)
}

const exitImmersive = async () => {
  showWriteOverlay.value = false
  await exitFs()
  isImmersive.value = false
  isSessionBarOpen.value = false
}

const onKeydown = (e) => {
  if (showShowcase.value) return
  if (e.key === 'Escape' && isImmersive.value) {
    e.preventDefault()
    exitImmersive()
  }
}

const sessionChipClass = (s) =>
  activeFilter.value === s
    ? 'bg-brand text-white shadow-[0_0_12px_rgba(255,107,92,0.30)]'
    : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
</script>

<template>
  <div class="relative h-dvh flex flex-col overflow-hidden">
    <!-- Brick wall background -->
    <div class="absolute inset-0 brick-wall wall-light wall-vignette"></div>

    <!-- Normal-mode header -->
    <div class="relative z-20 px-4 pt-4 pb-3 shrink-0">
      <div class="glass-1 rounded-card px-4 py-3 flex items-center gap-3">
        <StickyNote class="w-5 h-5 text-brand" />
        <h1 class="text-lg font-semibold text-text-primary">Digital Wall</h1>
        <span class="text-xs text-text-muted ml-auto">{{ filteredMessages.length }} pesan</span>
        <button
          @click="showShowcase = true"
          :disabled="!filteredMessages.length"
          class="w-9 h-9 rounded-full bg-base-dark/40 border border-white/15 flex items-center justify-center active:scale-90 transition-all hover:border-gold/50 hover:bg-base-dark/60 disabled:opacity-35"
          title="Putar showcase 3D"
        >
          <Clapperboard class="w-4 h-4 text-gold" />
        </button>
        <button
          @click="enterImmersive"
          class="w-9 h-9 rounded-full bg-base-dark/40 border border-white/15 flex items-center justify-center active:scale-90 transition-all hover:border-brand/40 hover:bg-base-dark/60"
        >
          <Maximize2 class="w-4 h-4 text-text-secondary" />
        </button>
      </div>

      <div class="mt-2 flex gap-1 overflow-x-auto scrollbar-hide py-1">
        <button
          v-for="s in sessions"
          :key="s"
          @click="activeFilter = s"
          class="px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all"
          :class="sessionChipClass(s)"
        >
          {{ s }}
        </button>
      </div>
    </div>

    <!-- Error state -->
    <ErrorState
      v-if="error && !isLoading"
      title="Gagal memuat pesan"
      :message="error"
      @retry="loadMessages"
      class="z-20 mx-4"
    />

    <!-- Hidden mode: Coming Soon -->
    <div v-if="mode === 'hidden'" class="relative z-10 flex-1 flex flex-col items-center justify-center px-6">
      <div class="glass-1 rounded-card p-8 text-center max-w-sm">
        <StickyNote class="w-12 h-12 text-brand mx-auto mb-4" />
        <h2 class="text-lg font-semibold text-text-primary mb-2">Coming Soon</h2>
        <p class="text-sm text-text-muted">Digital Wall akan dibuka segera oleh panitia. Nantikan ya!</p>
      </div>
    </div>

    <!-- Wood frame board -->
    <div v-if="mode !== 'hidden'" class="relative z-10 flex-1 min-h-0 px-4 pb-4">
      <div class="wood-frame h-full p-2 sm:p-3">
        <div class="wood-frame-inner brick-wall wall-light wall-vignette h-full flex flex-col">
          <div class="wall-notes-grid overflow-y-auto flex-1 px-3 py-4 sm:px-5 sm:py-6">
            <div class="columns-2 sm:columns-3 gap-3">
              <StickyNoteCard
                v-for="msg in filteredMessages"
                :key="msg.id"
                :content="msg.content"
                :session="msg.session"
                :color="noteColor(msg.color)"
                :rotation="getRotation()"
              />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Floating Write Button -->
    <BaseButton
      v-if="mode === 'open' && canPostWall"
      variant="fab"
      class="fixed bottom-32 right-5 z-20"
      @click="showWriteOverlay = true"
    >
      <Send class="w-5 h-5" />
    </BaseButton>

    <!-- Locked indicator -->
    <div
      v-if="mode === 'locked'"
      class="fixed bottom-32 right-5 flex items-center gap-2 px-4 py-2.5 rounded-full glass-1 z-20"
    >
      <Lock class="w-4 h-4 text-warning" />
      <span class="text-xs text-text-secondary">Wall ditutup</span>
    </div>

    <!-- Write Overlay (normal mode) -->
    <Teleport to="body">
      <div
        v-if="showWriteOverlay && mode === 'open' && canPostWall && !isImmersive"
        class="fixed inset-0 z-[60] flex flex-col justify-end bg-base-dark/80 backdrop-blur-md animate-fade-in"
        @click.self="showWriteOverlay = false"
      >
        <GlassSurface level="3" class="rounded-t-[28px] p-6 pb-10">
          <div class="w-10 h-1 rounded-full bg-base-border mx-auto mb-5"></div>
          <div class="flex items-center justify-between mb-5">
            <h3 class="text-base font-semibold text-text-primary">Tulis Pesan</h3>
            <button
              @click="showWriteOverlay = false"
              class="w-9 h-9 rounded-full bg-base-dark flex items-center justify-center active:scale-90 transition-all"
            >
              <X class="w-4 h-4 text-text-muted" />
            </button>
          </div>
          <p class="text-xs text-text-muted mb-2">Pilih Sesi</p>
          <GlassSurface level="1" class="p-2 flex gap-1 overflow-x-auto scrollbar-hide mb-4">
            <button
              v-for="s in sessions.slice(1)"
              :key="s"
              @click="selectedSession = s"
              class="px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all border"
              :class="selectedSession === s
                ? 'border-brand text-brand bg-brand/10'
                : 'border-white/15 text-text-secondary bg-base-dark hover:border-royal/40'"
            >
              {{ s }}
            </button>
          </GlassSurface>
          <BaseTextarea
            v-model="newMessage"
            rows="3"
            maxlength="120"
            placeholder="Tulis pesan anonim untuk sesi ini..."
            show-counter
          />
          <BaseButton
            variant="primary"
            size="lg"
            full-width
            class="mt-4"
            :disabled="!newMessage.trim()"
            @click="handleSubmit"
          >
            Kirim Pesan
          </BaseButton>
        </GlassSurface>
      </div>
    </Teleport>

  <!-- Immersive / Fullscreen overlay -->
  <Teleport to="body">
    <div
      v-if="isImmersive"
      ref="immersiveEl"
      class="fixed inset-0 z-[60] flex flex-col overflow-hidden animate-slide-up"
    >
      <!-- Brick wall background -->
      <div class="absolute inset-0 brick-wall wall-light wall-vignette"></div>

      <!-- Top bar -->
      <div class="relative z-20 px-4 pt-4 pb-3 shrink-0 flex items-center gap-3">
        <button
          @click="isSessionBarOpen = !isSessionBarOpen"
          class="px-3 py-1.5 rounded-full text-xs font-medium bg-base-dark/50 border border-white/15 text-text-secondary hover:text-brand transition-all backdrop-blur-md"
        >
          {{ activeFilter === 'Semua' ? 'Semua Sesi' : activeFilter }} ▾
        </button>

        <div
          v-if="isSessionBarOpen"
          class="flex-1 flex gap-1 overflow-x-auto scrollbar-hide animate-slide-up"
        >
          <button
            v-for="s in sessions"
            :key="s"
            @click="activeFilter = s; isSessionBarOpen = false"
            class="px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all"
            :class="sessionChipClass(s)"
          >
            {{ s }}
          </button>
        </div>
        <div v-else class="flex-1"></div>

        <span class="text-xs text-text-muted/90">{{ filteredMessages.length }} pesan</span>
        <button
          @click="showShowcase = true"
          :disabled="!filteredMessages.length"
          class="w-9 h-9 rounded-full bg-base-dark/50 border border-white/15 flex items-center justify-center active:scale-90 transition-all hover:border-gold/50 disabled:opacity-35"
          title="Putar showcase 3D"
        >
          <Clapperboard class="w-4 h-4 text-gold" />
        </button>
        <button
          @click="exitImmersive"
          class="w-9 h-9 rounded-full bg-base-dark/50 border border-white/15 flex items-center justify-center active:scale-90 transition-all hover:bg-base-dark/70"
        >
          <Minimize2 class="w-4 h-4 text-text-secondary" />
        </button>
      </div>

      <!-- Wood frame board -->
      <div class="relative z-10 flex-1 min-h-0 px-4 pb-4">
        <div class="wood-frame h-full p-2 sm:p-3">
          <div class="wood-frame-inner brick-wall wall-light wall-vignette h-full flex flex-col">
            <div class="wall-notes-grid overflow-y-auto flex-1 px-3 py-4 sm:px-6 sm:py-7">
              <div class="columns-2 sm:columns-3 md:columns-4 gap-3 sm:gap-4">
                <StickyNoteCard
                  v-for="msg in filteredMessages"
                  :key="msg.id"
                  :content="msg.content"
                  :session="msg.session"
                  :color="noteColor(msg.color)"
                  :rotation="getRotation()"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Floating Write Button -->
      <BaseButton
        v-if="mode === 'open' && canPostWall"
        variant="fab"
        class="fixed bottom-6 right-6 z-20"
        @click="showWriteOverlay = true"
      >
        <Send class="w-5 h-5" />
      </BaseButton>

      <!-- Locked indicator -->
      <div
        v-if="mode === 'locked'"
        class="fixed bottom-6 right-6 flex items-center gap-2 px-4 py-2.5 rounded-full glass-1 z-20"
      >
        <Lock class="w-4 h-4 text-warning" />
        <span class="text-xs text-text-secondary">Wall ditutup</span>
      </div>

      <!-- Write Overlay (immersive mode) -->
      <div
        v-if="showWriteOverlay && mode === 'open' && canPostWall"
        class="fixed inset-0 z-[60] flex flex-col justify-end bg-base-dark/80 backdrop-blur-md"
        @click.self="showWriteOverlay = false"
      >
        <GlassSurface level="3" class="rounded-t-[28px] p-6 pb-10 max-w-md mx-auto w-full">
          <div class="w-10 h-1 rounded-full bg-base-border mx-auto mb-5"></div>
          <div class="flex items-center justify-between mb-5">
            <h3 class="text-base font-semibold text-text-primary">Tulis Pesan</h3>
            <button
              @click="showWriteOverlay = false"
              class="w-9 h-9 rounded-full bg-base-dark flex items-center justify-center active:scale-90 transition-all"
            >
              <X class="w-4 h-4 text-text-muted" />
            </button>
          </div>
          <p class="text-xs text-text-muted mb-2">Pilih Sesi</p>
          <GlassSurface level="1" class="p-2 flex gap-1 overflow-x-auto scrollbar-hide mb-4">
            <button
              v-for="s in sessions.slice(1)"
              :key="s"
              @click="selectedSession = s"
              class="px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all border"
              :class="selectedSession === s
                ? 'border-brand text-brand bg-brand/10'
                : 'border-white/15 text-text-secondary bg-base-dark hover:border-royal/40'"
            >
              {{ s }}
            </button>
          </GlassSurface>
          <BaseTextarea
            v-model="newMessage"
            rows="3"
            maxlength="120"
            placeholder="Tulis pesan anonim untuk sesi ini..."
            show-counter
          />
          <BaseButton
            variant="primary"
            size="lg"
            full-width
            class="mt-4"
            :disabled="!newMessage.trim()"
            @click="handleSubmit"
          >
            Kirim Pesan
          </BaseButton>
        </GlassSurface>
      </div>
    </div>
  </Teleport>

  <!-- 3D Showcase -->
  <WallShowcase
    v-if="showShowcase"
    :messages="filteredMessages"
    @close="showShowcase = false"
  />
  </div>
</template>

<style scoped>
.scrollbar-hide::-webkit-scrollbar {
  display: none;
}
.scrollbar-hide {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
