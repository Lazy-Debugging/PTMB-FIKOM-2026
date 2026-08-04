<script setup>
import { ref, onMounted, computed } from 'vue'
import { Camera, Loader2 } from 'lucide-vue-next'
import CameraCapture from '@/components/twibbon/CameraCapture.vue'
import TwibbonEditor from '@/components/twibbon/TwibbonEditor.vue'
import FilterCarousel from '@/components/twibbon/FilterCarousel.vue'
import GlassSurface from '@/components/ui/GlassSurface.vue'
import { useAuthStore } from '@/stores/authStore.js'
import { twibbonService } from '@/services/twibbonService.js'

const authStore = useAuthStore()

// State machine: 'idle' → 'camera' → 'editor'
const state = ref('idle')
const photoUrl = ref(null)
const activeFilter = ref({ id: '__none__', name: 'Original', cssFilter: 'none' })
const showCarousel = ref(false)
const frames = ref([])
const filters = ref([])
const selectedFrame = ref(null)
const isLoading = ref(true)
const loadError = ref(null)

const hasFrames = computed(() => frames.value.length > 0)

async function loadData() {
  isLoading.value = true
  loadError.value = null
  try {
    const [framesData, filtersData] = await Promise.all([
      twibbonService.getFrames(),
      twibbonService.getFilters(),
    ])
    frames.value = framesData
    filters.value = filtersData

    // Auto-select first frame
    if (framesData.length > 0) {
      selectedFrame.value = framesData[0]
    }
  } catch (e) {
    loadError.value = e.message || 'Gagal memuat data twibbon'
  } finally {
    isLoading.value = false
  }
}

function openCamera() {
  state.value = 'camera'
}

function onCapture(dataUrl) {
  photoUrl.value = dataUrl
  state.value = 'editor'
}

function onRetake() {
  photoUrl.value = null
  activeFilter.value = { id: '__none__', name: 'Original', cssFilter: 'none' }
  state.value = 'camera'
}

function onFilterSelect(filter) {
  activeFilter.value = filter
}

function onCloseCamera() {
  state.value = 'idle'
}

onMounted(() => {
  loadData()
})
</script>

<template>
  <div class="animate-slide-up">
    <!-- IDLE STATE: show frame selection + start button -->
    <template v-if="state === 'idle'">
      <div class="px-5 pt-6 pb-4">
        <h1 class="text-xl font-bold text-text-primary mb-1">Twibbon</h1>
        <p class="text-sm text-text-muted mb-6">Ambil foto & gabungkan dengan frame PTMB FIKOM SCU 2026!</p>

        <!-- Loading -->
        <div v-if="isLoading" class="flex items-center justify-center py-20">
          <Loader2 class="w-8 h-8 text-brand animate-spin" />
        </div>

        <!-- Error -->
        <GlassSurface v-else-if="loadError" level="1" class="p-6 text-center">
          <p class="text-sm text-warning mb-3">{{ loadError }}</p>
          <button @click="loadData" class="text-sm text-brand font-medium">Coba Lagi</button>
        </GlassSurface>

        <!-- No frames -->
        <GlassSurface v-else-if="!hasFrames" level="1" class="p-8 text-center">
          <Camera class="w-12 h-12 text-text-muted mx-auto mb-3" />
          <p class="text-sm text-text-muted">Belum ada frame twibbon yang tersedia untuk Anda.</p>
        </GlassSurface>

        <!-- Frame selection -->
        <template v-else>
          <h2 class="text-sm font-semibold text-text-secondary mb-3">Pilih Frame</h2>
          <div class="grid grid-cols-2 gap-3 mb-6">
            <GlassSurface
              v-for="frame in frames"
              :key="frame.id"
              level="1"
              class="p-3 cursor-pointer transition-all active:scale-95"
              :class="selectedFrame?.id === frame.id ? 'border-brand/60' : ''"
              @click="selectedFrame = frame"
            >
              <!-- Video thumbnail preview -->
              <div class="aspect-square rounded-xl overflow-hidden bg-base-dark mb-2 relative">
                <video
                  :src="frame.videoUrl"
                  muted
                  playsinline
                  autoplay
                  loop
                  class="w-full h-full object-cover"
                />
                <div
                  v-if="selectedFrame?.id === frame.id"
                  class="absolute inset-0 border-2 border-brand rounded-xl"
                />
              </div>
              <p class="text-xs font-medium text-text-primary text-center truncate">{{ frame.name }}</p>
            </GlassSurface>
          </div>

          <!-- Start button -->
          <button
            @click="openCamera"
            :disabled="!selectedFrame"
            class="w-full h-14 rounded-2xl bg-gradient-to-r from-brand to-pink flex items-center justify-center gap-3 text-white font-bold text-base active:scale-95 transition-transform disabled:opacity-40 shadow-lg shadow-brand/30"
          >
            <Camera class="w-5 h-5" />
            Buka Kamera
          </button>
        </template>
      </div>
    </template>

    <!-- CAMERA STATE -->
    <template v-if="state === 'camera'">
      <CameraCapture
        :active-filter="activeFilter"
        @capture="onCapture"
        @close="onCloseCamera"
        @toggle-filters="showCarousel = !showCarousel"
      />
      <!-- Filter carousel overlaid on camera bottom -->
      <Teleport to="body">
        <div v-if="filters.length && showCarousel" class="fixed bottom-28 left-0 right-0 z-[110]" style="bottom: calc(112px + env(safe-area-inset-bottom))">
          <FilterCarousel
            :filters="filters"
            :photo-url="null"
            @select="onFilterSelect"
          />
        </div>
      </Teleport>
    </template>

    <!-- EDITOR STATE -->
    <template v-if="state === 'editor'">
      <TwibbonEditor
        :photo-url="photoUrl"
        :frame-video-url="selectedFrame?.videoUrl"
        :active-filter="activeFilter"
        @retake="onRetake"
      />
    </template>
  </div>
</template>
