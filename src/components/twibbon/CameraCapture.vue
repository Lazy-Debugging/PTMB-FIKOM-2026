<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { Camera, SwitchCamera, X, Image, Sparkles, Loader2, Smartphone } from 'lucide-vue-next'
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
const fileInputRef = ref(null)
const nativeCameraRef = ref(null)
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

// Fixed output dimensions (4:3 portrait)
const OUTPUT_W = 1080
const OUTPUT_H = 1440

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

  if (newFilter?.modelUrl || newFilter?.overlayUrl) {
    if (!faceLandmarker) {
      await initFaceTracking()
    }
  }

  if (newFilter?.modelUrl) {
    // 3D Mode
    is3DModelActive.value = true
    active3DModelUrl.value = newFilter.modelUrl
    if (!arAnimFrame) drawArOverlay()
  } else if (newFilter?.overlayUrl) {
    // 2D Mode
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
      
        if (results.faceLandmarks && results.faceLandmarks.length > 0) {
          const landmarks = results.faceLandmarks[0] // Primary face
          const leftEar = landmarks[234]
          const rightEar = landmarks[454]
          const leftEye = landmarks[33]
          const rightEye = landmarks[263]
          const noseBridge = landmarks[168]
          
          const faceWidthNorm = Math.sqrt(Math.pow(rightEar.x - leftEar.x, 2) + Math.pow(rightEar.y - leftEar.y, 2))
          let angle = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x)

          // 3D Model Tracking
          if (is3DModelActive.value && arModel3DRef.value) {
            if (typeof arModel3DRef.value.updateFaceTracking === 'function') {
              arModel3DRef.value.updateFaceTracking({
                x: noseBridge.x,
                y: noseBridge.y,
                width: faceWidthNorm,
                angle: angle
              })
            }
          }
          
          // 2D Overlay Tracking
          if (filterImage && isArEnabled.value) {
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
    // Request very high resolution to force iOS Safari to use the raw 12MP photo sensor 
    // instead of the cropped 1080p video sensor. This gives the widest field of view.
    const idealW = isLandscape.value ? 4096 : 3072
    const idealH = isLandscape.value ? 3072 : 4096
    const aspect = isLandscape.value ? 4/3 : 3/4
    const constraints = {
      video: {
        facingMode: facingMode.value,
        width: { ideal: idealW },
        height: { ideal: idealH },
        aspectRatio: { ideal: aspect }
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

// Responsive output dimensions
const isLandscape = ref(window.innerWidth > window.innerHeight)

function updateOrientation() {
  isLandscape.value = window.innerWidth > window.innerHeight
}

onMounted(() => {
  window.addEventListener('resize', updateOrientation)
  startCamera()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateOrientation)
  if (stream.value) {
    stream.value.getTracks().forEach(t => t.stop())
  }
  if (arAnimFrame) cancelAnimationFrame(arAnimFrame)
  if (faceLandmarker) {
    faceLandmarker.close()
  }
})

function capture() {
  if (!videoRef.value || !canvasRef.value) return

  const video = videoRef.value
  const canvas = canvasRef.value
  const vw = video.videoWidth
  const vh = video.videoHeight

  const OUT_W = isLandscape.value ? 1440 : 1080
  const OUT_H = isLandscape.value ? 1080 : 1440

  canvas.width = OUT_W
  canvas.height = OUT_H

  const ctx = canvas.getContext('2d')

  if (props.activeFilter && props.activeFilter !== 'none') {
    ctx.filter = props.activeFilter
  }

  const targetAspect = OUT_W / OUT_H
  const videoAspect = vw / vh

  let sx, sy, sw, sh
  if (videoAspect > targetAspect) {
    sh = vh
    sw = vh * targetAspect
    sx = (vw - sw) / 2
    sy = 0
  } else {
    sw = vw
    sh = vw / targetAspect
    sx = (vw - sw) / 2
    sy = (vh - sh) / 2
  }

  if (facingMode.value === 'user') {
    ctx.translate(OUT_W, 0)
    ctx.scale(-1, 1)
  }

  // Draw video
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, OUT_W, OUT_H)
  
  // Draw AR Canvas (2D)
  if (isArEnabled.value && arCanvasRef.value) {
    ctx.drawImage(arCanvasRef.value, sx, sy, sw, sh, 0, 0, OUT_W, OUT_H)
  }

  // Draw 3D Canvas
  if (is3DModelActive.value && arModel3DRef.value) {
    const glCanvas = arModel3DRef.value.getCanvas()
    if (glCanvas) {
      // Crop 3D canvas exactly like the video
      ctx.drawImage(glCanvas, sx, sy, sw, sh, 0, 0, OUT_W, OUT_H)
    }
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0)

  const dataUrl = canvas.toDataURL('image/jpeg', 0.9)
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

function openNativeCamera() {
  if (nativeCameraRef.value) {
    nativeCameraRef.value.click()
  }
}

function onFileSelected(event) {
  const file = event.target.files[0]
  if (file) {
    const reader = new FileReader()
    reader.onload = (e) => {
      emit('capture', e.target.result)
    }
    reader.readAsDataURL(file)
  }
}

</script>

<template>
  <Teleport to="body">
    <div class="camera-wrapper fixed inset-0 z-[100] bg-black flex flex-col" @contextmenu.prevent>

    <!-- Top bar -->
    <div class="camera-topbar shrink-0 flex items-center justify-between px-4 bg-black/90 backdrop-blur-sm" style="padding-top: calc(8px + env(safe-area-inset-top)); padding-bottom: 8px;">
      <button
        @click="$emit('close')"
        class="w-10 h-10 rounded-full flex items-center justify-center active:scale-90 transition-transform"
      >
        <X class="w-5 h-5 text-white" />
      </button>
      <div class="text-white/60 text-xs font-medium tracking-wider">FOTO</div>
      <div class="w-10" /> <!-- Spacer -->
    </div>

    <!-- Main camera area (takes remaining space) -->
    <div class="flex-1 w-full flex flex-col justify-center items-center overflow-hidden bg-black">
      <div 
        class="camera-viewport relative w-full overflow-hidden mx-auto shadow-2xl"
        :style="{
          maxWidth: isLandscape ? 'calc(100vh * 4 / 3)' : 'calc(100vh * 3 / 4)',
          aspectRatio: isLandscape ? '4/3' : '3/4'
        }"
      >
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
          :container-width="videoRef?.videoWidth || (isLandscape ? 1440 : 1080)"
          :container-height="videoRef?.videoHeight || (isLandscape ? 1080 : 1440)"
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

      <!-- Overlays that should float at the bottom of the screen (not the video) -->
      <div id="camera-overlay" class="absolute bottom-4 left-0 right-0 z-[60] flex flex-col justify-end pointer-events-none">
        <!-- Filter Carousel Layer -->
        <div v-if="showCarousel" class="pointer-events-auto w-full">
          <FilterCarousel
            :filters="filters"
            :photo-url="null"
            @select="emit('select-filter', $event)"
          />
        </div>
      </div>
    </div>

    <!-- Bottom controls (iOS-style) -->
    <div 
      class="camera-controls shrink-0 bg-black/90 backdrop-blur-sm flex items-center justify-between px-8"
      style="padding-bottom: calc(20px + env(safe-area-inset-bottom)); padding-top: 16px;"
    >
      <!-- Left Side: Native Camera + Gallery -->
      <div class="flex items-center gap-3">
        <!-- Native Camera -->
        <button
          @click="openNativeCamera"
          class="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center active:scale-90 transition-transform relative"
        >
          <Smartphone class="w-4 h-4 text-white" />
        </button>

        <!-- Gallery Upload -->
        <button
          @click="openGallery"
          class="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center active:scale-90 transition-transform border border-white/20"
        >
          <Image class="w-4 h-4 text-white" />
        </button>
      </div>

      <!-- Capture button (center) -->
      <button
        @click="capture"
        :disabled="!isReady"
        class="w-[72px] h-[72px] rounded-full border-[3px] border-white flex items-center justify-center active:scale-90 transition-transform disabled:opacity-30"
      >
        <div class="w-[60px] h-[60px] rounded-full bg-white" />
      </button>

      <!-- Right side: Toggle Filter + Flip Camera -->
      <div class="flex items-center gap-3">
        <!-- Toggle Filters -->
        <button
          @click="showCarousel = !showCarousel"
          class="w-10 h-10 rounded-full flex items-center justify-center active:scale-90 transition-all relative overflow-hidden"
          :class="showCarousel ? 'bg-brand' : 'bg-white/10'"
        >
          <Sparkles class="w-4 h-4 text-white" />
          <div v-if="isArLoading" class="absolute inset-0 flex items-center justify-center bg-black/50">
            <Loader2 class="w-3 h-3 text-white animate-spin" />
          </div>
        </button>

        <!-- Toggle camera -->
        <button
          @click="toggleCamera"
          class="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center active:scale-90 transition-transform"
        >
          <SwitchCamera class="w-4 h-4 text-white" />
        </button>
      </div>
    </div>

    <!-- Hidden canvas for capture -->
    <canvas ref="canvasRef" class="hidden" />
    
    <!-- Hidden file inputs -->
    <input 
      type="file" 
      ref="fileInputRef" 
      class="hidden" 
      accept="image/*" 
      @change="onFileSelected" 
    />
    <input 
      type="file" 
      ref="nativeCameraRef" 
      class="hidden" 
      accept="image/*" 
      capture="environment"
      @change="onFileSelected" 
    />
    </div>
  </Teleport>
</template>

<style scoped>
.mirror {
  transform: scaleX(-1);
}
</style>
