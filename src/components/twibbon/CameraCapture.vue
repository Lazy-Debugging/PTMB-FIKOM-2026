<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { Camera, SwitchCamera, X, Image } from 'lucide-vue-next'

const props = defineProps({
  activeFilter: { type: String, default: 'none' },
})

const emit = defineEmits(['capture', 'close'])

const videoRef = ref(null)
const canvasRef = ref(null)
const stream = ref(null)
const facingMode = ref('user') // 'user' = front, 'environment' = back
const isReady = ref(false)
const error = ref(null)

async function startCamera() {
  error.value = null
  isReady.value = false

  // Stop existing stream
  if (stream.value) {
    stream.value.getTracks().forEach(t => t.stop())
  }

  try {
    const constraints = {
      video: {
        facingMode: facingMode.value,
        width: { ideal: 1080 },
        height: { ideal: 1080 },
      },
      audio: false,
    }

    stream.value = await navigator.mediaDevices.getUserMedia(constraints)
    if (videoRef.value) {
      videoRef.value.srcObject = stream.value
      await videoRef.value.play()
      isReady.value = true
    }
  } catch (e) {
    console.error('Camera error:', e)
    error.value = 'Tidak dapat mengakses kamera. Pastikan Anda mengizinkan akses kamera.'
  }
}

function toggleCamera() {
  facingMode.value = facingMode.value === 'user' ? 'environment' : 'user'
}

watch(facingMode, () => {
  startCamera()
})

function capture() {
  if (!videoRef.value || !canvasRef.value) return

  const video = videoRef.value
  const canvas = canvasRef.value
  const size = 1080

  canvas.width = size
  canvas.height = size

  const ctx = canvas.getContext('2d')

  // Apply CSS filter to canvas
  if (props.activeFilter && props.activeFilter !== 'none') {
    ctx.filter = props.activeFilter
  }

  // Calculate crop to square (center crop)
  const vw = video.videoWidth
  const vh = video.videoHeight
  const cropSize = Math.min(vw, vh)
  const sx = (vw - cropSize) / 2
  const sy = (vh - cropSize) / 2

  // Mirror if front camera
  if (facingMode.value === 'user') {
    ctx.translate(size, 0)
    ctx.scale(-1, 1)
  }

  ctx.drawImage(video, sx, sy, cropSize, cropSize, 0, 0, size, size)

  // Reset transforms
  ctx.setTransform(1, 0, 0, 1, 0, 0)

  const dataUrl = canvas.toDataURL('image/png')
  emit('capture', dataUrl)
}

function openGallery() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  input.onchange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (event) => {
      emit('capture', event.target.result)
    }
    reader.readAsDataURL(file)
  }
  input.click()
}

onMounted(() => {
  startCamera()
})

onBeforeUnmount(() => {
  if (stream.value) {
    stream.value.getTracks().forEach(t => t.stop())
  }
})
</script>

<template>
  <Teleport to="body">
    <div class="camera-wrapper fixed inset-0 z-[100] bg-black flex flex-col landscape:flex-row">
    <!-- Close button -->
    <button
      @click="$emit('close')"
      class="absolute top-4 left-4 z-20 w-10 h-10 rounded-full bg-black/50 flex items-center justify-center active:scale-90 transition-transform"
      style="top: calc(16px + env(safe-area-inset-top))"
    >
      <X class="w-5 h-5 text-white" />
    </button>

    <!-- Camera preview -->
    <div class="flex-1 relative flex flex-col items-center justify-center">
      <div class="relative w-[85vw] max-w-[400px] aspect-square rounded-2xl overflow-hidden bg-black border-2 border-white/30 shadow-2xl">
        <video
          ref="videoRef"
          playsinline
          muted
          autoplay
          class="absolute inset-0 w-full h-full object-cover"
          :class="facingMode === 'user' ? 'mirror' : ''"
          :style="{ filter: activeFilter && activeFilter !== 'none' ? activeFilter : 'none' }"
        />

        <!-- Error state -->
        <div v-if="error" class="absolute inset-0 flex items-center justify-center bg-black/80 z-20 px-8">
          <div class="text-center">
            <Camera class="w-12 h-12 text-text-muted mx-auto mb-4" />
            <p class="text-sm text-text-muted">{{ error }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom/Side controls -->
    <div 
      class="shrink-0 flex items-center justify-center gap-8 pb-[calc(32px+env(safe-area-inset-bottom))] pt-4 px-6 landscape:flex-col landscape:h-full landscape:w-32 landscape:pb-[env(safe-area-inset-bottom)] landscape:pr-[calc(32px+env(safe-area-inset-right))] landscape:pt-0"
    >
      <!-- Gallery Upload -->
      <button
        @click="openGallery"
        class="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center active:scale-90 transition-transform"
      >
        <Image class="w-5 h-5 text-white" />
      </button>

      <!-- Capture button -->
      <button
        @click="capture"
        :disabled="!isReady"
        class="w-[72px] h-[72px] rounded-full border-4 border-white flex items-center justify-center active:scale-90 transition-transform disabled:opacity-30"
      >
        <div class="w-[58px] h-[58px] rounded-full bg-white" />
      </button>

      <!-- Toggle camera -->
      <button
        @click="toggleCamera"
        class="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center active:scale-90 transition-transform"
      >
        <SwitchCamera class="w-5 h-5 text-white" />
      </button>
    </div>

    <!-- Hidden canvas for capture -->
    <canvas ref="canvasRef" class="hidden" />
    </div>
  </Teleport>
</template>

<style scoped>
.mirror {
  transform: scaleX(-1);
}
</style>
