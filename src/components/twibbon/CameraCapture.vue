<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { Camera, SwitchCamera, X, Image, Sparkles, Loader2 } from 'lucide-vue-next'
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'
import FilterCarousel from './FilterCarousel.vue'
import ArModel3D from './ArModel3D.vue'

const props = defineProps({
  activeFilter: { type: Object, default: () => ({ cssFilter: 'none' }) },
  filters: { type: Array, default: () => [] }
})

const emit = defineEmits(['capture', 'close', 'select-filter', 'toggle-filters'])

const showCarousel = ref(false)
const videoRef = ref(null)
const canvasRef = ref(null)
const stream = ref(null)
const facingMode = ref('user') // 'user' = front, 'environment' = back
const isReady = ref(false)
const error = ref(null)

const arCanvasRef = ref(null)
const isArEnabled = ref(false)
const isArLoading = ref(false)
const is3DModelActive = ref(false)
const active3DModelUrl = ref(null)

let faceLandmarker = null
let arAnimFrame = null
let lastVideoTime = -1
let filterImage = null
const arModel3DRef = ref(null)

async function initFaceTracking() {
  if (faceLandmarker) return
  isArLoading.value = true
  try {
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
    )
    faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: `https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`,
        delegate: "GPU"
      },
      outputFaceBlendshapes: false,
      runningMode: "VIDEO",
      numFaces: 4
    })
  } catch(e) {
    console.error("Failed to load AR:", e)
  } finally {
    isArLoading.value = false
  }
}

watch(() => props.activeFilter, async (newFilter) => {
  // Reset modes
  isArEnabled.value = false
  is3DModelActive.value = false
  active3DModelUrl.value = null

  if (arAnimFrame) {
    cancelAnimationFrame(arAnimFrame)
    arAnimFrame = null
  }
  if (arCanvasRef.value) {
    arCanvasRef.value.getContext('2d').clearRect(0,0, arCanvasRef.value.width, arCanvasRef.value.height)
  }

  if (newFilter?.modelUrl) {
    // 3D Mode
    is3DModelActive.value = true
    active3DModelUrl.value = newFilter.modelUrl
  } else if (newFilter?.overlayUrl) {
    // 2D Mode
    if (!faceLandmarker) {
      await initFaceTracking()
    }
    isArEnabled.value = true
    filterImage = new window.Image()
    filterImage.crossOrigin = 'anonymous'
    filterImage.onload = () => {
      if (!arAnimFrame) drawArOverlay()
    }
    filterImage.src = newFilter.overlayUrl
  }
}, { deep: true, immediate: true })

function drawArOverlay() {
  if (!isArEnabled.value || !faceLandmarker || !videoRef.value || !arCanvasRef.value) return
  
  const video = videoRef.value
  const canvas = arCanvasRef.value
  
  if (video.readyState < 2 || video.videoWidth === 0) {
    arAnimFrame = requestAnimationFrame(drawArOverlay)
    return
  }

  const ctx = canvas.getContext('2d')
  
  if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
  }
  
  let startTimeMs = performance.now()
  if (lastVideoTime !== video.currentTime) {
    lastVideoTime = video.currentTime
    try {
      const results = faceLandmarker.detectForVideo(video, startTimeMs)
      
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      
        if (results.faceLandmarks && results.faceLandmarks.length > 0 && filterImage) {
          for (const landmarks of results.faceLandmarks) {
            const leftEar = landmarks[234]
            const rightEar = landmarks[454]
            const leftEye = landmarks[33]
            const rightEye = landmarks[263]
            
            const faceWidth = Math.sqrt(Math.pow(rightEar.x - leftEar.x, 2) + Math.pow(rightEar.y - leftEar.y, 2)) * canvas.width
            let angle = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x)
            
            const scale = props.activeFilter?.arScale || 1.0
            const placement = props.activeFilter?.arPlacement || 'forehead'
            
            const assetWidth = faceWidth * scale
            const aspect = filterImage.height / filterImage.width
            const assetHeight = assetWidth * aspect
            
            let x = 0, y = 0
            if (placement === 'forehead') {
              const forehead = landmarks[10]
              x = forehead.x * canvas.width
              y = forehead.y * canvas.height - (assetHeight * 0.5)
            } else if (placement === 'eyes') {
              const noseBridge = landmarks[168]
              x = noseBridge.x * canvas.width
              y = noseBridge.y * canvas.height
            } else if (placement === 'nose') {
              const noseTip = landmarks[4]
              x = noseTip.x * canvas.width
              y = noseTip.y * canvas.height
            } else if (placement === 'mouth') {
              const upperLip = landmarks[13]
              x = upperLip.x * canvas.width
              y = upperLip.y * canvas.height
            } else if (placement === 'full_face') {
              const noseTip = landmarks[1]
              x = noseTip.x * canvas.width
              y = noseTip.y * canvas.height
            }
            
            ctx.save()
            ctx.translate(x, y)
            ctx.rotate(angle)
            ctx.drawImage(filterImage, -assetWidth/2, -assetHeight/2, assetWidth, assetHeight)
            ctx.restore()
          }
        }
    } catch (e) {
      console.warn("AR detect error (probably camera switching):", e)
    }
  }
  
  arAnimFrame = requestAnimationFrame(drawArOverlay)
}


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
  
  if (isArEnabled.value && arCanvasRef.value) {
    ctx.drawImage(arCanvasRef.value, sx, sy, cropSize, cropSize, 0, 0, size, size)
  }

  // Draw 3D model if active
  if (is3DModelActive.value && arModel3DRef.value) {
    const glCanvas = arModel3DRef.value.getCanvas()
    if (glCanvas) {
      // glCanvas is full video size, crop it just like the video
      ctx.drawImage(glCanvas, sx, sy, cropSize, cropSize, 0, 0, size, size)
    }
  }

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
  if (arAnimFrame) cancelAnimationFrame(arAnimFrame)
  if (faceLandmarker) {
    faceLandmarker.close()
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
        
        <!-- AR Overlay Canvas (2D) -->
        <canvas
          v-show="isArEnabled"
          ref="arCanvasRef"
          class="absolute inset-0 w-full h-full object-cover pointer-events-none z-10"
          :class="facingMode === 'user' ? 'mirror' : ''"
        />

        <!-- 3D Model Renderer -->
        <ArModel3D
          v-if="is3DModelActive"
          ref="arModel3DRef"
          :model-url="active3DModelUrl"
          :model-scale="activeFilter?.modelScale || 1.0"
          :model-offset-y="activeFilter?.modelOffsetY || 0"
          :facing-mode="facingMode"
          :container-width="videoRef?.videoWidth || 1080"
          :container-height="videoRef?.videoHeight || 1080"
          @loaded="isArLoading = false"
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

    <!-- Filter Carousel Layer -->
    <div v-if="showCarousel" class="absolute bottom-[112px] landscape:bottom-4 left-0 right-0 landscape:right-32 z-[60] pb-[env(safe-area-inset-bottom)]">
      <FilterCarousel
        :filters="filters"
        :photo-url="null"
        @select="emit('select-filter', $event)"
      />
    </div>

    <!-- Bottom/Side controls -->
    <div 
      class="shrink-0 flex items-center justify-center gap-6 pb-[calc(32px+env(safe-area-inset-bottom))] pt-4 px-6 landscape:flex-col landscape:h-full landscape:w-32 landscape:pb-[env(safe-area-inset-bottom)] landscape:pr-[calc(32px+env(safe-area-inset-right))] landscape:pt-0"
    >
      <!-- Gallery Upload -->
      <button
        @click="openGallery"
        class="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center active:scale-90 transition-transform"
      >
        <Image class="w-5 h-5 text-white" />
      </button>

      <!-- Toggle Filters (AR & Color) -->
      <button
        @click="showCarousel = !showCarousel"
        class="w-12 h-12 rounded-full flex items-center justify-center active:scale-90 transition-all relative overflow-hidden z-50"
        :class="showCarousel ? 'bg-brand' : 'bg-white/15'"
      >
        <Sparkles class="w-5 h-5 text-white" />
        <div v-if="isArLoading" class="absolute inset-0 flex items-center justify-center bg-black/50">
          <Loader2 class="w-4 h-4 text-white animate-spin" />
        </div>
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
