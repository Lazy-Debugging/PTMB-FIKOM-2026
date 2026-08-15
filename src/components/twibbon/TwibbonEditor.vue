<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { Download, Film, Image, RotateCcw, Loader2, Move, Copy, CheckCircle2, Wand2, Pipette } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/authStore.js'

const props = defineProps({
  photoUrl: { type: String, required: true },
  frameVideoUrl: { type: String, required: true },
  activeFilter: { type: Object, default: () => ({ cssFilter: 'none' }) }
})

const emit = defineEmits(['retake'])
const authStore = useAuthStore()

const canvasRef = ref(null)
const videoRef = ref(null)
const containerRef = ref(null)
const isPlaying = ref(false)
const isRecording = ref(false)
const recordingProgress = ref(0)
const downloadingImage = ref(false)
const copiedCaption = ref(false)
const useChromaKey = ref(true)
const isPickingColor = ref(false)
const targetChromaColor = ref({ r: 0, g: 255, b: 0 }) // Bright green default
const chromaTolerance = ref(130)

const offCanvas = document.createElement('canvas')
const offCtx = offCanvas.getContext('2d', { willReadFrequently: true })

// Dynamic caption loaded from settings
const captionText = ref(`Halo! Saya siap mengikuti PTMB FIKOM SCU 2026! 🚀✨\n\n#PTMBFIKOM2026 #FIKOMSCU #MabaFIKOM2026`)

// Photo transform state (pinch-to-zoom + drag)
const photoTransform = ref({ x: 0, y: 0, scale: 1 })
const touchState = ref({ startX: 0, startY: 0, startScale: 1, startDist: 0, isDragging: false })

const SIZE = 1080
let animFrame = null
let photoImg = null

let audioCtx = null
let audioDestNode = null
let audioSourceNode = null

function getAudioStreamFromVideo(video) {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext) return null

    if (!audioCtx) {
      audioCtx = new AudioContext()
      audioSourceNode = audioCtx.createMediaElementSource(video)
      audioDestNode = audioCtx.createMediaStreamDestination()
      
      // Connect to destination (recording)
      audioSourceNode.connect(audioDestNode)
      // Connect to speakers so it's still audible
      audioSourceNode.connect(audioCtx.destination)
    }

    if (audioCtx.state === 'suspended') {
      audioCtx.resume()
    }
    
    return audioDestNode.stream
  } catch (e) {
    console.warn("Web Audio setup failed:", e)
    return null
  }
}

function loadPhoto() {
  return new Promise((resolve) => {
    const img = new window.Image()
    // Data URLs do not need crossOrigin, and setting it can cause errors in Safari
    img.onload = () => {
      photoImg = img
      resolve()
    }
    img.onerror = () => {
      console.error('Failed to load photoImg')
      resolve() // resolve anyway to avoid hanging the entire editor
    }
    img.src = props.photoUrl
  })
}

function applyChromaKey(ctx, width, height) {
  const frame = ctx.getImageData(0, 0, width, height)
  const data = frame.data
  const l = data.length / 4
  const target = targetChromaColor.value
  const tol = chromaTolerance.value

  const tolSq = tol * tol
  const threshold = tol * 0.4
  const thresholdSq = threshold * threshold
  const range = tol - threshold

  for (let i = 0; i < l; i++) {
    const idx = i * 4
    const r = data[idx]
    const g = data[idx + 1]
    const b = data[idx + 2]

    const dr = r - target.r
    const dg = g - target.g
    const db = b - target.b
    const distSq = dr * dr + dg * dg + db * db

    if (distSq < tolSq) {
      let alpha = 0
      if (distSq > thresholdSq) {
        const dist = Math.sqrt(distSq)
        alpha = ((dist - threshold) / range) * 255
      }
      
      // Spill suppression
      if (alpha > 0) {
        data[idx + 1] = Math.min(g, (r + b) / 2) // desaturate green
      }

      data[idx + 3] = alpha
    }
  }
  ctx.putImageData(frame, 0, 0)
}

let lastRenderedTime = -1

function renderSingleFrame() {
  if (!canvasRef.value || !videoRef.value || !photoImg) return

  const canvas = canvasRef.value
  const ctx = canvas.getContext('2d')
  const video = videoRef.value

  ctx.clearRect(0, 0, SIZE, SIZE)

  // Draw photo with transform + filter
  ctx.save()
  if (props.activeFilter?.cssFilter && props.activeFilter.cssFilter !== 'none') {
    ctx.filter = props.activeFilter.cssFilter
  }

  const t = photoTransform.value
  const imgW = photoImg.naturalWidth || photoImg.width
  const imgH = photoImg.naturalHeight || photoImg.height
  
  if (!imgW || !imgH) return // Prevent division by zero or NaN

  const coverScale = Math.max(SIZE / imgW, SIZE / imgH) * t.scale
  const drawW = imgW * coverScale
  const drawH = imgH * coverScale
  const drawX = (SIZE - drawW) / 2 + t.x
  const drawY = (SIZE - drawH) / 2 + t.y

  ctx.drawImage(photoImg, drawX, drawY, drawW, drawH)
  ctx.restore()

  // Draw video frame (twibbon overlay with alpha)
  if (video.readyState >= 2) {
    const vw = video.videoWidth
    const vh = video.videoHeight
    const vScale = Math.max(SIZE / vw, SIZE / vh)
    const dw = vw * vScale
    const dh = vh * vScale
    
    if (useChromaKey.value && !isPickingColor.value) {
      // Revert optimization: Process chroma key at full resolution 
      // because scaling a canvas with an alpha channel causes a bug in Safari/iOS 
      // where transparent pixels turn black during hardware-accelerated scaling.
      const CHROMA_SCALE = 1.0
      const iw = Math.floor(dw * CHROMA_SCALE)
      const ih = Math.floor(dh * CHROMA_SCALE)
      if (offCanvas.width !== iw || offCanvas.height !== ih) {
        offCanvas.width = iw
        offCanvas.height = ih
      }
      
      if (lastRenderedTime !== video.currentTime) {
        lastRenderedTime = video.currentTime
        offCtx.clearRect(0, 0, iw, ih)
        offCtx.drawImage(video, 0, 0, iw, ih)
        applyChromaKey(offCtx, iw, ih)
      }
      
      // Draw scaled-down chroma canvas back at full size
      ctx.drawImage(offCanvas, (SIZE - dw) / 2, (SIZE - dh) / 2, dw, dh)
    } else {
      ctx.drawImage(video, (SIZE - dw) / 2, (SIZE - dh) / 2, dw, dh)
    }
  }
}

let lastFrameTime = 0
function drawFrame(timestamp) {
  // Throttle to ~30fps to reduce CPU load on low-end devices
  if (timestamp - lastFrameTime >= 33) {
    lastFrameTime = timestamp
    renderSingleFrame()
  }
  animFrame = requestAnimationFrame(drawFrame)
}

function startRenderLoop() {
  if (animFrame) cancelAnimationFrame(animFrame)
  drawFrame()
}

function stopRenderLoop() {
  if (animFrame) {
    cancelAnimationFrame(animFrame)
    animFrame = null
  }
}

// ===== Touch handlers for pinch-to-zoom & drag =====
function updatePickedColor(e) {
  if (!isPickingColor.value || !videoRef.value || !canvasRef.value) return

  const rect = canvasRef.value.getBoundingClientRect()
  const clientX = e.touches ? e.touches[0].clientX : e.clientX
  const clientY = e.touches ? e.touches[0].clientY : e.clientY
  
  const x = clientX - rect.left
  const y = clientY - rect.top
  
  const scaleX = SIZE / rect.width
  const scaleY = SIZE / rect.height
  const px = Math.floor(x * scaleX)
  const py = Math.floor(y * scaleY)
  
  if (offCanvas.width > 0 && offCanvas.height > 0) {
    const vw = videoRef.value.videoWidth
    const vh = videoRef.value.videoHeight
    const vScale = Math.max(SIZE / vw, SIZE / vh)
    const dw = Math.floor(vw * vScale)
    const dh = Math.floor(vh * vScale)
    const offsetX = (SIZE - dw) / 2
    const offsetY = (SIZE - dh) / 2
    
    const vx = px - offsetX
    const vy = py - offsetY
    
    if (vx >= 0 && vx < dw && vy >= 0 && vy < dh) {
      const pixel = offCtx.getImageData(vx, vy, 1, 1).data
      targetChromaColor.value = { r: pixel[0], g: pixel[1], b: pixel[2] }
    }
  }
}

function onCanvasClick(e) {
  if (isPickingColor.value) {
    updatePickedColor(e)
    isPickingColor.value = false
  }
}

function onTouchStart(e) {
  if (isPickingColor.value) {
    updatePickedColor(e)
    return
  }
  if (e.touches.length === 1) {
    touchState.value.startX = e.touches[0].clientX - photoTransform.value.x
    touchState.value.startY = e.touches[0].clientY - photoTransform.value.y
    touchState.value.isDragging = true
  } else if (e.touches.length === 2) {
    const dx = e.touches[0].clientX - e.touches[1].clientX
    const dy = e.touches[0].clientY - e.touches[1].clientY
    touchState.value.startDist = Math.sqrt(dx * dx + dy * dy)
    touchState.value.startScale = photoTransform.value.scale
  }
}

function onTouchMove(e) {
  e.preventDefault()
  if (isPickingColor.value) {
    updatePickedColor(e)
    return
  }
  if (e.touches.length === 1 && touchState.value.isDragging) {
    photoTransform.value.x = e.touches[0].clientX - touchState.value.startX
    photoTransform.value.y = e.touches[0].clientY - touchState.value.startY
  } else if (e.touches.length === 2) {
    const dx = e.touches[0].clientX - e.touches[1].clientX
    const dy = e.touches[0].clientY - e.touches[1].clientY
    const dist = Math.sqrt(dx * dx + dy * dy)
    const scale = touchState.value.startScale * (dist / touchState.value.startDist)
    photoTransform.value.scale = Math.max(0.5, Math.min(3, scale))
  }
}

function onTouchEnd() {
  if (isPickingColor.value) {
    isPickingColor.value = false
    return
  }
  touchState.value.isDragging = false
}

// ===== Reliable download helper =====
async function triggerDownload(blob, filename) {
  // Try navigator.share first (most reliable on mobile Chrome)
  if (navigator.canShare) {
    try {
      const file = new File([blob], filename, { type: blob.type })
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Twibbon PTMB' })
        return
      }
    } catch (e) {
      // User cancelled share or share failed — fall through to <a> download
      if (e.name === 'AbortError') return // user cancelled, that's fine
      console.warn('Share failed, falling back to download:', e)
    }
  }

  // Fallback: <a> download (append to DOM + delayed revoke)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  // Delay revoke so Chrome has time to start the download
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

// ===== Download as image =====
async function downloadImage() {
  if (!canvasRef.value) return
  downloadingImage.value = true

  await new Promise(r => setTimeout(r, 50)) // wait for frame to render

  canvasRef.value.toBlob(async (blob) => {
    if (!blob) {
      downloadingImage.value = false
      return
    }
    await triggerDownload(blob, `twibbon_ptmb_${Date.now()}.png`)
    downloadingImage.value = false
  }, 'image/png')
}

async function downloadRawImage() {
  try {
    // Convert data URL to Blob for reliable mobile download
    const byteString = atob(props.photoUrl.split(',')[1])
    const mimeString = props.photoUrl.split(',')[0].split(':')[1].split(';')[0]
    const ab = new ArrayBuffer(byteString.length)
    const ia = new Uint8Array(ab)
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i)
    }
    const blob = new Blob([ab], { type: mimeString })
    await triggerDownload(blob, `mentahan_ptmb_${Date.now()}.png`)
  } catch (e) {
    console.error('Download mentahan gagal:', e)
  }
}

// ===== Download as video =====
async function downloadVideo() {
  if (!canvasRef.value || !videoRef.value) return
  isRecording.value = true
  recordingProgress.value = 0

  const canvas = canvasRef.value
  const video = videoRef.value

  // Stop the rAF render loop — we'll use our own fixed-interval loop
  stopRenderLoop()

  // Reset video to the start and play it in real-time
  video.currentTime = 0
  await new Promise(r => {
    const onSeeked = () => { video.removeEventListener('seeked', onSeeked); r() }
    video.addEventListener('seeked', onSeeked)
    setTimeout(r, 300) // safety timeout
  })
  await video.play()

  // Collect tracks: video from canvas, audio from source video
  const canvasStream = canvas.captureStream(0) // manual frame requests
  const tracks = [...canvasStream.getVideoTracks()]

  try {
    let audioTrack = null
    const webAudioStream = getAudioStreamFromVideo(video)
    if (webAudioStream && webAudioStream.getAudioTracks().length > 0) {
      audioTrack = webAudioStream.getAudioTracks()[0]
    }
    if (!audioTrack) {
      const videoStream = video.captureStream ? video.captureStream() : video.mozCaptureStream ? video.mozCaptureStream() : null;
      if (videoStream && videoStream.getAudioTracks().length > 0) {
        audioTrack = videoStream.getAudioTracks()[0]
      }
    }
    if (audioTrack) tracks.push(audioTrack)
  } catch (e) {
    console.warn("Could not capture audio:", e)
  }

  // Choose mime type
  let mimeType = 'video/mp4'
  if (!MediaRecorder.isTypeSupported(mimeType)) {
    mimeType = 'video/webm;codecs=vp9'
    if (!MediaRecorder.isTypeSupported(mimeType)) {
      mimeType = 'video/webm'
    }
  }

  const combinedStream = new MediaStream(tracks)
  const chunks = []
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 8000000,
  })
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data)
  }

  // Set up the "recording done" promise BEFORE we start,
  // so the onstop handler is registered and can't be missed.
  const recordingDone = new Promise(resolve => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }))
    }
  })

  // Duration with fallback
  let duration = video.duration
  if (!duration || duration === Infinity || isNaN(duration)) {
    duration = 20
  }
  const recordDuration = Math.min(duration, 30) * 1000

  // Start recording — pass timeslice (100ms) so data is flushed periodically
  recorder.start(100)

  // Fixed-interval render loop at ~30fps using setInterval
  // (unlike rAF, setInterval is NOT throttled when the tab loses focus)
  const INTERVAL_MS = 33 // ~30fps
  const startTime = Date.now()
  const canvasVideoTrack = canvasStream.getVideoTracks()[0]

  const renderInterval = setInterval(() => {
    // Draw the current video frame onto the canvas
    renderSingleFrame()

    // Tell captureStream to grab this frame
    if (canvasVideoTrack && canvasVideoTrack.requestFrame) {
      canvasVideoTrack.requestFrame()
    }

    // Update progress
    const elapsed = Date.now() - startTime
    recordingProgress.value = Math.min(100, Math.round((elapsed / recordDuration) * 100))
  }, INTERVAL_MS)

  // Wait for video to finish playing, then stop recorder
  await new Promise(resolve => {
    const cleanup = () => {
      clearInterval(renderInterval)
      resolve()
    }

    // Primary: stop when video ends naturally
    const onEnded = () => {
      video.removeEventListener('ended', onEnded)
      cleanup()
    }
    video.addEventListener('ended', onEnded)

    // Safety: stop after recordDuration + small buffer
    setTimeout(() => {
      video.removeEventListener('ended', onEnded)
      cleanup()
    }, recordDuration + 500)
  })

  // Now stop the recorder — this triggers final ondataavailable + onstop
  recorder.stop()

  // Wait for onstop to fire (guarantees all chunks have been flushed)
  const blob = await recordingDone

  await triggerDownload(blob, `twibbon_ptmb_${Date.now()}.mp4`)

  isRecording.value = false
  recordingProgress.value = 0

  // Restore the normal rAF render loop
  video.currentTime = 0
  await video.play().catch(() => {})
  startRenderLoop()
}

// ===== Copy Caption =====
async function copyCaption() {
  try {
    await navigator.clipboard.writeText(captionText.value)
    copiedCaption.value = true
    setTimeout(() => { copiedCaption.value = false }, 2000)
  } catch (e) {
    console.error('Failed to copy', e)
  }
}

onMounted(async () => {
  // Load dynamic caption from settings
  try {
    const { twibbonService } = await import('@/services/twibbonService.js')
    const settings = await twibbonService.getSettings()
    if (settings) {
      if (authStore.role === 'panitia' && settings.twibbonCaptionPanitia) {
        captionText.value = settings.twibbonCaptionPanitia
      } else if (settings.twibbonCaptionPeserta) {
        captionText.value = settings.twibbonCaptionPeserta
      }
    }
  } catch (e) {
    console.error('Gagal memuat setting twibbon', e)
  }

  await loadPhoto()

  // Setup canvas
  if (canvasRef.value) {
    canvasRef.value.width = SIZE
    canvasRef.value.height = SIZE
  }

  // Setup video
  if (videoRef.value) {
    videoRef.value.addEventListener('canplaythrough', () => {
      isPlaying.value = true
      videoRef.value.play()
      startRenderLoop()
    })
    videoRef.value.src = props.frameVideoUrl
    videoRef.value.load()
  }
})

onBeforeUnmount(() => {
  stopRenderLoop()
})
</script>

<template>
  <div class="twibbon-editor flex flex-col bg-base-dark">
    <!-- Preview area -->
    <div class="flex-1 flex items-center justify-center px-4 pt-4">
      <div
        ref="containerRef"
        class="relative w-[min(100%,55vh)] max-w-[400px] aspect-square rounded-2xl overflow-hidden shadow-2xl shadow-brand/20 cursor-pointer"
        @click="onCanvasClick"
        @touchstart.passive="onTouchStart"
        @touchmove="onTouchMove"
        @touchend.passive="onTouchEnd"
      >
        <!-- Canvas (composited output) -->
        <canvas
          ref="canvasRef"
          class="w-full h-full"
        />

        <!-- Top Right Actions -->
        <div class="absolute top-4 right-4 z-10 flex flex-col gap-2">
          <!-- Chroma Key toggle -->
          <button
            v-if="isPlaying && !isRecording"
            @click="useChromaKey = !useChromaKey"
            class="w-10 h-10 rounded-full flex items-center justify-center transition-all"
            :class="useChromaKey ? 'bg-brand text-white shadow-lg shadow-brand/30' : 'bg-black/50 text-white/70'"
            title="Toggle Green Screen Removal"
          >
            <Wand2 class="w-5 h-5" />
          </button>
          
          <!-- Pipette (Color Picker) -->
          <button
            v-if="isPlaying && !isRecording && useChromaKey"
            @click="isPickingColor = !isPickingColor"
            class="w-10 h-10 rounded-full flex items-center justify-center transition-all"
            :class="isPickingColor ? 'bg-royal text-white shadow-lg shadow-royal/30' : 'bg-black/50 text-white/70'"
            title="Pick Chroma Key Color"
          >
            <Pipette class="w-5 h-5" />
          </button>
        </div>



        <!-- Picking color hint -->
        <div
          v-if="isPickingColor"
          class="absolute inset-x-0 bottom-8 flex justify-center pointer-events-none z-20 animate-slide-up"
        >
          <div class="bg-royal/90 rounded-full px-4 py-2 text-white text-xs font-medium shadow-lg backdrop-blur-sm text-center leading-tight">
            Sentuh & geser pada warna background <br/> yang ingin dihapus
          </div>
        </div>

        <!-- Drag hint overlay -->
        <div
          v-if="isPlaying && !isRecording && !isPickingColor"
          class="absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 animate-fade-hint"
        >
          <div class="bg-black/50 rounded-full px-4 py-2 flex items-center gap-2">
            <Move class="w-4 h-4 text-white" />
            <span class="text-xs text-white font-medium">Geser & zoom foto</span>
          </div>
        </div>

        <!-- Loading -->
        <div v-if="!isPlaying" class="absolute inset-0 flex items-center justify-center bg-base-dark">
          <Loader2 class="w-8 h-8 text-brand animate-spin" />
        </div>
      </div>
    </div>

    <!-- Hidden video element for twibbon -->
    <video
      ref="videoRef"
      loop
      playsinline
      class="hidden"
      crossorigin="anonymous"
    />

    <!-- Bottom controls -->
    <div class="shrink-0 p-4 space-y-3 relative z-10 bg-base-dark shadow-[0_-10px_30px_rgba(0,0,0,0.5)]" style="padding-bottom: calc(100px + env(safe-area-inset-bottom))">
      <!-- Download buttons -->
      <div class="flex gap-2 mb-2">
        <button
          @click="downloadRawImage"
          :disabled="!isPlaying || isRecording || downloadingImage"
          class="flex-1 h-10 rounded-xl bg-white/10 flex items-center justify-center gap-2 text-white font-medium text-xs active:scale-95 transition-transform disabled:opacity-40 border border-white/20"
        >
          <Image class="w-3.5 h-3.5" />
          Simpan Mentahan Foto
        </button>
      </div>

      <div class="flex gap-3">
        <button
          @click="downloadImage"
          :disabled="!isPlaying || isRecording || downloadingImage"
          class="flex-1 h-12 rounded-xl bg-gradient-to-r from-brand to-pink flex items-center justify-center gap-2 text-white font-semibold text-sm active:scale-95 transition-transform disabled:opacity-40"
        >
          <Image class="w-4 h-4" />
          {{ downloadingImage ? 'Menyimpan...' : 'Simpan Twibbon (Foto)' }}
        </button>

        <button
          @click="downloadVideo"
          :disabled="!isPlaying || isRecording || downloadingImage"
          class="flex-1 h-12 rounded-xl bg-gradient-to-r from-royal to-teal flex items-center justify-center gap-2 text-white font-semibold text-sm active:scale-95 transition-transform disabled:opacity-40 relative overflow-hidden"
        >
          <!-- Recording progress bar -->
          <div
            v-if="isRecording"
            class="absolute inset-y-0 left-0 bg-white/20 transition-all duration-200"
            :style="{ width: `${recordingProgress}%` }"
          />
          <span class="relative z-10 flex items-center gap-2">
            <Film class="w-4 h-4" />
            {{ isRecording ? `Merekam ${recordingProgress}%` : 'Simpan Video' }}
          </span>
        </button>
      </div>

      <!-- Retake and Copy Caption -->
      <div class="flex gap-3">
        <button
          @click="$emit('retake')"
          :disabled="isRecording"
          class="flex-1 h-10 rounded-xl glass-1 flex items-center justify-center gap-2 text-text-secondary text-sm font-medium active:scale-95 transition-transform disabled:opacity-40"
        >
          <RotateCcw class="w-4 h-4" />
          Foto Ulang
        </button>

        <!-- Copy Caption button -->
        <button
          @click="copyCaption"
          :disabled="isRecording"
          class="flex-1 h-10 rounded-xl border border-brand/50 bg-brand/10 flex items-center justify-center gap-2 text-brand text-sm font-medium active:scale-95 transition-all disabled:opacity-40"
        >
          <component :is="copiedCaption ? CheckCircle2 : Copy" class="w-4 h-4" />
          {{ copiedCaption ? 'Tersalin!' : 'Copy Caption IG' }}
        </button>
      </div>

      <!-- Zoom Slider -->
      <div v-if="isPlaying && !isRecording" class="w-full bg-white/5 border border-white/10 p-3 rounded-xl backdrop-blur-sm animate-fade-in mt-2">
        <label class="text-xs text-white/80 font-medium mb-2 flex justify-between">
          <span>Zoom Foto Anda</span>
          <span>{{ Math.round(photoTransform.scale * 100) }}%</span>
        </label>
        <input type="range" v-model.number="photoTransform.scale" min="0.5" max="3" step="0.05" class="w-full accent-brand" />
      </div>

      <!-- Chroma Tolerance Slider (Moved to bottom) -->
      <div v-if="isPlaying && !isRecording && useChromaKey && !isPickingColor" class="w-full bg-white/5 border border-white/10 p-4 rounded-xl backdrop-blur-sm animate-fade-in mt-2">
        <label class="text-xs text-white/80 font-medium mb-3 flex justify-between">
          <span>Toleransi Penghapus Greenscreen</span>
          <span>{{ chromaTolerance }}</span>
        </label>
        <input type="range" v-model.number="chromaTolerance" min="20" max="250" class="w-full accent-brand" />
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes fadeHint {
  0%, 70% { opacity: 0.8; }
  100% { opacity: 0; }
}
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
.animate-fade-in {
  animation: fadeIn 0.3s ease-out forwards;
}
</style>
