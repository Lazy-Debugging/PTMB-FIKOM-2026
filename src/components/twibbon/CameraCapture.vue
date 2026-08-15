<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { Camera, SwitchCamera, X, Image, Sparkles, Loader2, Check, ArrowLeft } from 'lucide-vue-next'
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'
import FilterCarousel from './FilterCarousel.vue'

const props = defineProps({
  activeFilter: { type: Object, default: () => ({ cssFilter: 'none' }) },
  filters: { type: Array, default: () => [] }
})

const emit = defineEmits(['capture', 'close', 'select-filter', 'toggle-filters'])

const showCarousel = ref(false)
const videoRef = ref(null)
const blurVideoRef = ref(null)
const canvasRef = ref(null)
const fileInputRef = ref(null)
const stream = ref(null)
const facingMode = ref('user') // 'user' = front, 'environment' = back
const isReady = ref(false)
const error = ref(null)

const arCanvasRef = ref(null)
const isArEnabled = ref(false)
const isArLoading = ref(false)

// Gallery preview mode
const galleryMode = ref(false)
const galleryImageRef = ref(null)
let galleryImgEl = null

let faceLandmarker = null
let arAnimFrame = null
let lastVideoTime = -1
let filterImage = null
let currentRunningMode = 'VIDEO'

// Remove fixed output constants as we now use raw resolution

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

  if (arAnimFrame) {
    cancelAnimationFrame(arAnimFrame)
    arAnimFrame = null
  }
  if (arCanvasRef.value) {
    arCanvasRef.value.getContext('2d').clearRect(0,0, arCanvasRef.value.width, arCanvasRef.value.height)
  }

  if (newFilter?.overlayUrl) {
    if (!faceLandmarker) {
      await initFaceTracking()
    }
  }

  if (newFilter?.overlayUrl) {
    // 2D Mode
    isArEnabled.value = true
    filterImage = new window.Image()
    filterImage.crossOrigin = 'anonymous'
    filterImage.onload = () => {
      if (galleryMode.value) {
        // For gallery mode, run static detection
        drawGalleryOverlay()
      } else {
        if (!arAnimFrame) drawArOverlay()
      }
    }
    filterImage.src = newFilter.overlayUrl
  } else if (galleryMode.value) {
    // No overlay but in gallery mode — clear overlay canvas
    if (arCanvasRef.value) {
      const ctx = arCanvasRef.value.getContext('2d')
      ctx.clearRect(0, 0, arCanvasRef.value.width, arCanvasRef.value.height)
    }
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
      
      if (filterImage && isArEnabled.value) {
        const placement = props.activeFilter?.arPlacement || 'forehead'
        const isScreenPlacement = placement === 'screen_bottom_left' || placement === 'screen_bottom_right'

        if (isScreenPlacement) {
          const scale = props.activeFilter?.arScale || 1.0
          // For screen placement, scale relative to canvas height
          const assetHeight = canvas.height * 0.6 * scale
          const aspect = filterImage.naturalWidth / filterImage.naturalHeight
          const assetWidth = assetHeight * aspect
          const y = canvas.height - assetHeight

          const x = placement === 'screen_bottom_left' ? 0 : canvas.width - assetWidth
          ctx.drawImage(filterImage, x, y, assetWidth, assetHeight)
        } else if (results.faceLandmarks && results.faceLandmarks.length > 0) {
          const isMirrored = facingMode.value === 'user'
          
          if (isMirrored) {
            ctx.save()
            ctx.translate(canvas.width, 0)
            ctx.scale(-1, 1)
          }
          const landmarks = results.faceLandmarks[0] // Primary face
          const leftEar = landmarks[234]
          const rightEar = landmarks[454]
          const leftEye = landmarks[33]
          const rightEye = landmarks[263]
          const noseBridge = landmarks[168]
          
          const faceWidthNorm = Math.sqrt(Math.pow(rightEar.x - leftEar.x, 2) + Math.pow(rightEar.y - leftEar.y, 2))
          let angle = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x)

          // 2D Overlay Tracking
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
            const aspect = filterImage.naturalHeight / filterImage.naturalWidth
            const assetHeight = assetWidth * aspect
            
            let x = 0, y = 0
            let isCheeks = false
            
            if (placement === 'cheeks') {
              isCheeks = true
              // Left cheek (205) and Right cheek (425)
              const leftCheek = landmarks[205]
              const rightCheek = landmarks[425]
              
              if (leftCheek && rightCheek) {
                // Draw left cheek
                ctx.save()
                ctx.translate(leftCheek.x * canvas.width, leftCheek.y * canvas.height)
                ctx.rotate(angle)
                ctx.drawImage(filterImage, -assetWidth/2, -assetHeight/2, assetWidth, assetHeight)
                ctx.restore()

                // Draw right cheek (without mirroring so text is readable)
                ctx.save()
                ctx.translate(rightCheek.x * canvas.width, rightCheek.y * canvas.height)
                ctx.rotate(angle)
                ctx.drawImage(filterImage, -assetWidth/2, -assetHeight/2, assetWidth, assetHeight)
                ctx.restore()
              }
            } else if (placement === 'left_cheek') {
              const leftCheek = landmarks[205]
              if (leftCheek) {
                x = leftCheek.x * canvas.width
                y = leftCheek.y * canvas.height
              }
            } else if (placement === 'right_cheek') {
              const rightCheek = landmarks[425]
              if (rightCheek) {
                x = rightCheek.x * canvas.width
                y = rightCheek.y * canvas.height
              }
            } else if (placement === 'forehead') {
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
            
            if (!isCheeks) {
              ctx.save()
              ctx.translate(x, y)
              ctx.rotate(angle)
              ctx.drawImage(filterImage, -assetWidth/2, -assetHeight/2, assetWidth, assetHeight)
              ctx.restore()
            }
          }
          
          if (isMirrored) {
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

// ===== Gallery Mode: Static Image Face Detection =====
async function drawGalleryOverlay() {
  if (!galleryImgEl || !arCanvasRef.value || !filterImage) return
  if (!isArEnabled.value) return

  const canvas = arCanvasRef.value
  const ctx = canvas.getContext('2d')
  const imgW = galleryImgEl.naturalWidth
  const imgH = galleryImgEl.naturalHeight

  if (imgW === 0 || imgH === 0) return

  // Match canvas size to image
  canvas.width = imgW
  canvas.height = imgH
  ctx.clearRect(0, 0, imgW, imgH)

  const placement = props.activeFilter?.arPlacement || 'forehead'
  const isScreenPlacement = placement === 'screen_bottom_left' || placement === 'screen_bottom_right'

  if (isScreenPlacement) {
    // Screen placements don't need face detection
    const scale = props.activeFilter?.arScale || 1.0
    const assetHeight = canvas.height * 0.6 * scale
    const aspect = filterImage.naturalWidth / filterImage.naturalHeight
    const assetWidth = assetHeight * aspect
    const y = canvas.height - assetHeight
    const x = placement === 'screen_bottom_left' ? 0 : canvas.width - assetWidth
    ctx.drawImage(filterImage, x, y, assetWidth, assetHeight)
    return
  }

  // Need face detection for face-tracked placements
  if (!faceLandmarker) {
    await initFaceTracking()
    if (!faceLandmarker) return
  }

  // Switch to IMAGE mode if needed
  if (currentRunningMode !== 'IMAGE') {
    await faceLandmarker.setOptions({ runningMode: 'IMAGE' })
    currentRunningMode = 'IMAGE'
  }

  try {
    const results = faceLandmarker.detect(galleryImgEl)

    if (results.faceLandmarks && results.faceLandmarks.length > 0) {
      for (const landmarks of results.faceLandmarks) {
        const leftEar = landmarks[234]
        const rightEar = landmarks[454]
        const leftEye = landmarks[33]
        const rightEye = landmarks[263]

        const faceWidth = Math.sqrt(Math.pow(rightEar.x - leftEar.x, 2) + Math.pow(rightEar.y - leftEar.y, 2)) * canvas.width
        let angle = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x)

        const scale = props.activeFilter?.arScale || 1.0
        const assetWidth = faceWidth * scale
        const aspect = filterImage.naturalHeight / filterImage.naturalWidth
        const assetHeight = assetWidth * aspect

        let x = 0, y = 0
        let isCheeks = false

        if (placement === 'cheeks') {
          isCheeks = true
          const leftCheek = landmarks[205]
          const rightCheek = landmarks[425]
          if (leftCheek && rightCheek) {
            ctx.save()
            ctx.translate(leftCheek.x * canvas.width, leftCheek.y * canvas.height)
            ctx.rotate(angle)
            ctx.drawImage(filterImage, -assetWidth/2, -assetHeight/2, assetWidth, assetHeight)
            ctx.restore()

            ctx.save()
            ctx.translate(rightCheek.x * canvas.width, rightCheek.y * canvas.height)
            ctx.rotate(angle)
            ctx.drawImage(filterImage, -assetWidth/2, -assetHeight/2, assetWidth, assetHeight)
            ctx.restore()
          }
        } else if (placement === 'left_cheek') {
          const leftCheek = landmarks[205]
          if (leftCheek) { x = leftCheek.x * canvas.width; y = leftCheek.y * canvas.height }
        } else if (placement === 'right_cheek') {
          const rightCheek = landmarks[425]
          if (rightCheek) { x = rightCheek.x * canvas.width; y = rightCheek.y * canvas.height }
        } else if (placement === 'forehead') {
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

        if (!isCheeks) {
          ctx.save()
          ctx.translate(x, y)
          ctx.rotate(angle)
          ctx.drawImage(filterImage, -assetWidth/2, -assetHeight/2, assetWidth, assetHeight)
          ctx.restore()
        }
      }
    }
  } catch (e) {
    console.warn('Gallery face detection error:', e)
  }
}


async function startCamera() {
  error.value = null
  isReady.value = false

  // Stop existing stream
  if (stream.value) {
    stream.value.getTracks().forEach(t => t.stop())
  }

  try {
    // We request maximum resolution, browser will maintain aspect ratio
    const idealRes = isLowEnd.value ? 1920 : 4096
    const constraints = {
      video: {
        facingMode: facingMode.value,
        width: { ideal: idealRes },
        height: { ideal: idealRes }
      },
      audio: false,
    }

    stream.value = await navigator.mediaDevices.getUserMedia(constraints)
    if (videoRef.value) {
      videoRef.value.srcObject = stream.value
      await videoRef.value.play()
      if (blurVideoRef.value && !isLowEnd.value) {
        blurVideoRef.value.srcObject = stream.value
        await blurVideoRef.value.play().catch(e => console.warn('Blur video play failed:', e))
      }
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

const isLowEnd = ref(false)

// Responsive output dimensions
const isLandscape = ref(window.innerWidth > window.innerHeight)

function updateOrientation() {
  isLandscape.value = window.innerWidth > window.innerHeight
}

onMounted(() => {
  // Detect low-end devices (<= 4GB RAM or <= 4 cores)
  isLowEnd.value = (navigator.deviceMemory && navigator.deviceMemory <= 4) 
    || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)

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
  if (galleryMode.value) {
    captureGallery()
    return
  }
  if (!videoRef.value || !canvasRef.value) return
  const video = videoRef.value
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  
  const vw = video.videoWidth
  const vh = video.videoHeight
  if (vw === 0 || vh === 0) return

  // Use raw video resolution
  canvas.width = vw
  canvas.height = vh

  // Draw video (fullscreen raw)
  // If front camera, mirror the video to match preview
  ctx.save()
  if (facingMode.value === 'user') {
    ctx.translate(vw, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(video, 0, 0, vw, vh)
  ctx.restore()
  
  // Draw AR Canvas (2D) without flipping, as it's already visually correct
  if (isArEnabled.value && arCanvasRef.value) {
    ctx.drawImage(arCanvasRef.value, 0, 0, vw, vh)
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0)

  const dataUrl = canvas.toDataURL('image/jpeg', 0.9)
  emit('capture', dataUrl)
}

function captureGallery() {
  if (!galleryImgEl) return
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const w = galleryImgEl.naturalWidth
  const h = galleryImgEl.naturalHeight
  if (w === 0 || h === 0) return

  canvas.width = w
  canvas.height = h

  // Apply CSS filter if active
  if (props.activeFilter?.cssFilter && props.activeFilter.cssFilter !== 'none') {
    ctx.filter = props.activeFilter.cssFilter
  }
  ctx.drawImage(galleryImgEl, 0, 0, w, h)
  ctx.filter = 'none'

  // Draw AR overlay
  if (isArEnabled.value && arCanvasRef.value) {
    ctx.drawImage(arCanvasRef.value, 0, 0, w, h)
  }

  const dataUrl = canvas.toDataURL('image/jpeg', 0.9)
  exitGalleryMode()
  emit('capture', dataUrl)
}

function openGallery() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  input.onchange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    enterGalleryMode(file)
  }
  input.click()
}

function enterGalleryMode(file) {
  const reader = new FileReader()
  reader.onload = (event) => {
    const dataUrl = event.target.result
    galleryImgEl = new window.Image()
    // Data URLs do not need crossOrigin
    galleryImgEl.onload = () => {
      galleryMode.value = true
      isReady.value = true
      showCarousel.value = true

      // If a filter with overlay is already selected, run detection
      if (filterImage && isArEnabled.value) {
        drawGalleryOverlay()
      }
    }
    galleryImgEl.src = dataUrl
  }
  reader.readAsDataURL(file)
}

async function exitGalleryMode() {
  galleryMode.value = false
  galleryImgEl = null
  showCarousel.value = false

  // Clear AR overlay
  if (arCanvasRef.value) {
    arCanvasRef.value.getContext('2d').clearRect(0, 0, arCanvasRef.value.width, arCanvasRef.value.height)
  }

  // Switch FaceLandmarker back to VIDEO mode
  if (faceLandmarker && currentRunningMode !== 'VIDEO') {
    await faceLandmarker.setOptions({ runningMode: 'VIDEO' })
    currentRunningMode = 'VIDEO'
  }

  // Restart live AR if filter is active
  if (filterImage && isArEnabled.value) {
    lastVideoTime = -1
    if (!arAnimFrame) drawArOverlay()
  }
}

function onFileSelected(event) {
  const file = event.target.files[0]
  if (file) {
    enterGalleryMode(file)
  }
}

</script>

<template>
  <Teleport to="body">
    <div class="camera-wrapper fixed inset-0 z-[100] bg-black flex flex-col" @contextmenu.prevent>

    <!-- Top bar -->
    <div class="camera-topbar shrink-0 flex items-center justify-between px-4 bg-black/90 backdrop-blur-sm" style="padding-top: calc(8px + env(safe-area-inset-top)); padding-bottom: 8px;">
      <button
        @click="galleryMode ? exitGalleryMode() : $emit('close')"
        class="w-10 h-10 rounded-full flex items-center justify-center active:scale-90 transition-transform"
      >
        <ArrowLeft v-if="galleryMode" class="w-5 h-5 text-white" />
        <X v-else class="w-5 h-5 text-white" />
      </button>
      <div class="text-white/60 text-xs font-medium tracking-wider">{{ galleryMode ? 'GALERI' : 'FOTO' }}</div>
      <div class="w-10" /> <!-- Spacer -->
    </div>

    <!-- Main camera area (takes remaining space) -->
    <div class="flex-1 relative w-full flex flex-col justify-center items-center overflow-hidden bg-black">
      <div 
        class="camera-viewport relative w-full h-full flex-1 overflow-hidden shadow-2xl"
      >
        <!-- Blurred Background Video (fills black bars) -->
        <video
          v-if="!isLowEnd"
          v-show="!galleryMode"
          ref="blurVideoRef"
          playsinline
          muted
          autoplay
          class="absolute inset-0 w-full h-full object-cover blur-3xl opacity-60 scale-110"
          :class="facingMode === 'user' ? 'mirror' : ''"
        />

        <!-- Live video (hidden in gallery mode) -->
        <video
          v-show="!galleryMode"
          ref="videoRef"
          playsinline
          muted
          autoplay
          class="absolute inset-0 w-full h-full object-contain"
          :class="facingMode === 'user' ? 'mirror' : ''"
          :style="{ filter: activeFilter && activeFilter !== 'none' ? activeFilter : 'none' }"
        />

        <!-- Gallery image (shown in gallery mode) -->
        <img
          v-if="galleryMode && galleryImgEl"
          ref="galleryImageRef"
          :src="galleryImgEl.src"
          class="absolute inset-0 w-full h-full object-contain"
          :style="{ filter: activeFilter?.cssFilter && activeFilter.cssFilter !== 'none' ? activeFilter.cssFilter : 'none' }"
        />
        
        <!-- AR overlay canvas -->
        <canvas
          v-show="isArEnabled"
          ref="arCanvasRef"
          class="absolute inset-0 w-full h-full object-contain pointer-events-none z-10"
        />

        <!-- Error state -->
        <div v-if="error && !galleryMode" class="absolute inset-0 flex items-center justify-center bg-black/80 z-20 px-8">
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
            :photo-url="galleryMode && galleryImgEl ? galleryImgEl.src : null"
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
      <!-- Left Side: Gallery / Change Photo -->
      <div class="flex items-center gap-3">
        <button
          @click="openGallery"
          class="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center active:scale-90 transition-transform border border-white/20"
        >
          <Image class="w-5 h-5 text-white" />
        </button>
      </div>

      <!-- Capture / Confirm button (center) -->
      <button
        v-if="galleryMode"
        @click="capture"
        class="w-[72px] h-[72px] rounded-full border-[3px] border-emerald-400 bg-emerald-500 flex items-center justify-center active:scale-90 transition-transform shadow-lg shadow-emerald-500/30"
      >
        <Check class="w-8 h-8 text-white" />
      </button>
      <button
        v-else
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

        <!-- Toggle camera (hidden in gallery mode) -->
        <button
          v-if="!galleryMode"
          @click="toggleCamera"
          class="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center active:scale-90 transition-transform"
        >
          <SwitchCamera class="w-4 h-4 text-white" />
        </button>
        <div v-else class="w-10" /> <!-- Spacer to keep layout balanced -->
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
    </div>
  </Teleport>
</template>

<style scoped>
.mirror {
  transform: scaleX(-1);
}
</style>
