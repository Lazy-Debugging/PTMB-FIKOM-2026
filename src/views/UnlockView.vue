<script setup>
import { ref, watch, computed, nextTick, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ScanLine, Lock, Unlock, Scan, X, Camera, CameraOff, AlertCircle } from 'lucide-vue-next'
import GlassSurface from '@/components/ui/GlassSurface.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { usePanitia } from '@/composables/usePanitia.js'
import { useToast } from '@/composables/useToast.js'

const router = useRouter()
const route = useRoute()
const toast = useToast()
const { panitiaList, isScanning, loadPanitia, verifyScan, verifyManualUnlock, getPanitiaStatus } = usePanitia()
const manualChallengeId = ref('')
const manualCode = ref('')
const hasError = ref(false)
const showSuccess = ref(false)
const showScanner = ref(false)
const cameraPermission = ref('prompt')
const showPermissionDialog = ref(false)
const cameraError = ref(null)
let html5QrCode = null

const availableChallenges = computed(() =>
  panitiaList.value.filter((panitia) => getPanitiaStatus(panitia) === 'active')
)

const finishUnlock = () => {
  hasError.value = false
  showSuccess.value = true
  setTimeout(() => router.push('/challenges'), 1500)
}

/**
 * Extract the raw QR token from a scanned value.
 * If the value is a URL with ?qr= param, extract the token.
 * Otherwise return the raw value as-is (backward compat).
 */
function extractQrToken(scannedValue) {
  try {
    const url = new URL(scannedValue)
    const qrParam = url.searchParams.get('qr')
    if (qrParam) return qrParam
  } catch {
    // Not a URL — use raw value
  }
  return scannedValue
}

const handleComplete = async (enteredCode) => {
  const token = extractQrToken(enteredCode)
  try {
    const result = await verifyScan(token)
    if (result.success) finishUnlock()
  } catch {
    hasError.value = true
    setTimeout(() => {
      hasError.value = false
    }, 600)
  }
}

const handleManualUnlock = async () => {
  if (!manualChallengeId.value || manualCode.value.trim().length !== 6 || showSuccess.value) return
  try {
    const result = await verifyManualUnlock(manualChallengeId.value, manualCode.value.trim().toUpperCase())
    if (result.success) finishUnlock()
  } catch {
    hasError.value = true
    setTimeout(() => {
      hasError.value = false
      manualCode.value = ''
    }, 600)
  }
}

const normalizeManualCode = (value) => {
  manualCode.value = value.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

watch(manualCode, () => {
  hasError.value = false
})

const confettiItems = Array.from({ length: 10 }, (_, i) => ({
  id: i,
  color: [ '#FF6B5C', '#35C4BE', '#FFC83D', '#FF9838' ][i % 4],
  tx: `${Math.cos(i * 0.63) * 90}px`,
  ty: `${Math.sin(i * 0.63) * 90 - 40}px`
}))

async function checkCameraPermission() {
  try {
    const result = await navigator.permissions.query({ name: 'camera' })
    cameraPermission.value = result.state
    result.onchange = () => {
      cameraPermission.value = result.state
    }
    return result.state
  } catch {
    return 'prompt'
  }
}

async function startScanner() {
  cameraError.value = null
  const permission = await checkCameraPermission()

  if (permission === 'denied') {
    cameraPermission.value = 'denied'
    showPermissionDialog.value = true
    return
  }

  if (permission === 'prompt') {
    showPermissionDialog.value = true
    return
  }

  await launchCamera()
}

function getQrBox(viewfinderWidth, viewfinderHeight) {
  const size = Math.floor(Math.min(viewfinderWidth, viewfinderHeight) * 0.78)
  return { width: size, height: size }
}

async function launchCamera() {
  showPermissionDialog.value = false
  showScanner.value = true
  cameraError.value = null

  await nextTick()

  try {
    const { Html5Qrcode } = await import('html5-qrcode')
    html5QrCode = new Html5Qrcode('qr-reader')
    await html5QrCode.start(
      { facingMode: 'environment' },
      { 
        fps: 10, 
        qrbox: getQrBox,
        videoConstraints: {
          facingMode: 'environment',
          width: { min: 640, ideal: 1280 },
          height: { min: 480, ideal: 720 }
        }
      },
      async (decodedText) => {
        await stopScanner()
        await handleComplete(decodedText)
      },
      () => {}
    )
    cameraPermission.value = 'granted'
  } catch (e) {
    console.error('QR scanner error:', e)
    cameraError.value = e.message || 'Tidak dapat mengakses kamera'

    if (e.name === 'NotAllowedError' || e.message?.includes('Permission')) {
      cameraPermission.value = 'denied'
      showScanner.value = false
      showPermissionDialog.value = true
    } else {
      toast.error('Gagal membuka kamera. Pastikan browser mendukung akses kamera.')
      showScanner.value = false
    }
  }
}

async function stopScanner() {
  if (html5QrCode) {
    try {
      await html5QrCode.stop()
      html5QrCode.clear()
    } catch {}
    html5QrCode = null
  }
  showScanner.value = false
  showPermissionDialog.value = false
}

onMounted(async () => {
  checkCameraPermission()
  await loadPanitia()
  if (availableChallenges.value.length === 1) {
    manualChallengeId.value = availableChallenges.value[0].id
  }

  // Auto-process deep-link QR: /unlock?qr=TOKEN
  const qrFromUrl = route.query.qr
  if (qrFromUrl) {
    // Clean the query param from URL so refresh won't re-trigger
    router.replace({ path: '/unlock', query: {} })
    await handleComplete(qrFromUrl)
  }
})

onUnmounted(() => {
  stopScanner()
})
</script>

<template>
  <div class="min-h-dvh flex flex-col items-center justify-center px-5 relative animate-slide-up">
    <!-- Success confetti burst -->
    <div
      v-if="showSuccess"
      class="absolute inset-0 pointer-events-none z-20 overflow-hidden"
    >
      <div
        v-for="item in confettiItems"
        :key="item.id"
        class="absolute left-1/2 top-1/3 w-2.5 h-2.5 rounded-full"
        :style="{
          backgroundColor: item.color,
          animation: `confettiBurst 1.2s ease-out forwards`,
          animationDelay: `${item.id * 0.05}s`,
          '--tx': item.tx,
          '--ty': item.ty,
        }"
      ></div>
    </div>

    <GlassSurface level="2" class="w-full max-w-sm p-8 flex flex-col items-center">
      <!-- Lock icon -->
      <div class="mb-6">
        <div
          class="w-20 h-20 rounded-2xl flex items-center justify-center transition-all duration-500"
          :class="showSuccess
            ? 'bg-teal/10 border border-teal/30 text-teal'
            : 'bg-brand/10 border border-brand/20 text-brand'"
          :style="showSuccess
            ? 'box-shadow: 0 0 40px rgba(53,196,190,0.30);'
            : 'box-shadow: 0 0 24px rgba(255,107,92,0.20);'"
        >
          <component
            :is="showSuccess ? Unlock : Lock"
            class="w-10 h-10 transition-transform duration-500"
            :class="showSuccess ? 'scale-110' : ''"
          />
        </div>
      </div>

      <!-- Title -->
      <div class="text-center mb-8">
        <h1 class="text-xl font-semibold text-text-primary">Buka Challenge</h1>
        <p class="text-sm text-text-secondary mt-1">Dapatkan kode dari panitia ya!</p>
      </div>

      <div class="w-full space-y-3 mb-4">
        <div>
          <label class="block text-xs font-medium text-text-secondary mb-1.5">Challenge</label>
          <select
            v-model="manualChallengeId"
            :disabled="showSuccess || isScanning || !availableChallenges.length"
            class="w-full h-12 px-4 rounded-input bg-base-surface border border-white/15 text-sm text-text-primary focus:border-brand focus:outline-none disabled:opacity-50"
          >
            <option value="">Pilih challenge yang sedang dibuka</option>
            <option v-for="challenge in availableChallenges" :key="challenge.id" :value="challenge.id">
              {{ challenge.name }} · {{ challenge.points }} poin
            </option>
          </select>
        </div>
        <BaseInput
          :model-value="manualCode"
          label="Kode Manual"
          placeholder="Contoh: ABC123"
          maxlength="6"
          autocomplete="one-time-code"
          :disabled="showSuccess || isScanning"
          :error="hasError ? 'Kode manual salah. Coba lagi.' : ''"
          @update:model-value="normalizeManualCode"
          @keyup.enter="handleManualUnlock"
        />
        <p v-if="!availableChallenges.length" class="text-[11px] text-warning">
          Belum ada challenge yang sedang dibuka.
        </p>
      </div>

      <BaseButton
        variant="primary"
        size="lg"
        full-width
        :loading="isScanning"
        :disabled="!manualChallengeId || manualCode.length !== 6 || showSuccess || isScanning"
        class="mb-4"
        @click="handleManualUnlock"
      >
        {{ showSuccess ? 'Berhasil!' : 'Buka dengan Kode' }}
      </BaseButton>

      <!-- Divider -->
      <div class="flex items-center gap-3 w-full my-4">
        <div class="flex-1 h-px bg-base-border"></div>
        <span class="text-xs text-text-muted">atau</span>
        <div class="flex-1 h-px bg-base-border"></div>
      </div>

      <!-- QR button -->
      <BaseButton
        variant="secondary"
        size="lg"
        full-width
        :disabled="showSuccess || isScanning"
        @click="startScanner"
      >
        <ScanLine class="w-4 h-4" />
        Scan QR Code
      </BaseButton>
    </GlassSurface>

    <!-- QR Scanner overlay -->
    <div
      v-if="showScanner"
      class="fixed inset-0 z-[60] bg-base-dark flex flex-col items-center justify-center animate-fade-in"
    >
      <div class="qr-scanner__viewport">
        <div id="qr-reader" class="qr-scanner__camera"></div>
      </div>
      
      <div class="absolute inset-0 pointer-events-none z-10 flex flex-col items-center justify-center bg-base-dark/50" style="backdrop-filter: blur(2px);">
        <h2 class="text-xl font-semibold text-white drop-shadow-md mb-2">Scan QR Code</h2>
        <p class="text-sm text-white/80 drop-shadow-md text-center px-8 mb-8">
          Arahkan kamera ke QR Code panitia.
        </p>
        
        <div class="relative w-64 h-64 border border-white/20 rounded-xl" style="box-shadow: 0 0 0 4000px rgba(15, 30, 44, 0.5);">
          <div class="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-brand rounded-tl-xl"></div>
          <div class="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-brand rounded-tr-xl"></div>
          <div class="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-brand rounded-bl-xl"></div>
          <div class="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-brand rounded-br-xl"></div>
          <div class="qr-scanner__scanline absolute left-0 right-0 h-[2px] bg-brand/80 shadow-[0_0_8px_rgba(255,107,92,0.8)]"></div>
        </div>
      </div>

      <button
        @click="stopScanner"
        class="absolute top-10 right-6 w-12 h-12 rounded-full glass-1 flex items-center justify-center active:scale-90 z-20 hover:bg-white/10"
      >
        <X class="w-6 h-6 text-white" />
      </button>
    </div>

    <!-- Camera Permission Dialog -->
    <div
      v-if="showPermissionDialog"
      class="fixed inset-0 z-50 flex flex-col items-center justify-center bg-base-dark/95 backdrop-blur-lg p-6"
    >
      <button
        @click="showPermissionDialog = false"
        class="absolute top-6 right-6 w-10 h-10 rounded-full glass-1 flex items-center justify-center active:scale-90"
      >
        <X class="w-5 h-5 text-text-secondary" />
      </button>

      <!-- Permission prompt state -->
      <div v-if="cameraPermission !== 'denied'" class="flex flex-col items-center text-center max-w-xs">
        <div class="w-20 h-20 rounded-2xl bg-brand/10 border border-brand/20 flex items-center justify-center mb-5">
          <Camera class="w-10 h-10 text-brand" />
        </div>
        <h2 class="text-lg font-semibold text-text-primary mb-2">Izinkan Akses Kamera</h2>
        <p class="text-sm text-text-secondary mb-6">
          Aplikasi memerlukan akses kamera untuk memindai QR Code dari panitia. Kamera hanya aktif saat halaman scan terbuka.
        </p>
        <BaseButton
          variant="primary"
          size="lg"
          full-width
          class="mb-3"
          @click="launchCamera"
        >
          <Camera class="w-4 h-4" />
          Izinkan & Mulai Scan
        </BaseButton>
        <button
          @click="showPermissionDialog = false"
          class="text-xs text-text-muted hover:text-text-secondary transition-colors"
        >
          Nanti saja
        </button>
      </div>

      <!-- Permission denied state -->
      <div v-else class="flex flex-col items-center text-center max-w-xs">
        <div class="w-20 h-20 rounded-2xl bg-warning/10 border border-warning/20 flex items-center justify-center mb-5">
          <CameraOff class="w-10 h-10 text-warning" />
        </div>
        <h2 class="text-lg font-semibold text-text-primary mb-2">Akses Kamera Ditolak</h2>
        <p class="text-sm text-text-secondary mb-4">
          Untuk menggunakan QR Scanner, kamu perlu mengizinkan akses kamera di pengaturan browser.
        </p>
        <div class="glass-1 rounded-xl p-3 mb-5 w-full text-left">
          <p class="text-[11px] text-text-muted mb-1 font-medium">Cara mengaktifkan:</p>
          <p class="text-[11px] text-text-secondary leading-relaxed">
            1. Klik ikon kamera/lock di address bar<br>
            2. Pilih "Izinkan" untuk kamera<br>
            3. Refresh halaman dan coba lagi
          </p>
        </div>
        <BaseButton
          variant="secondary"
          size="lg"
          full-width
          class="mb-3"
          @click="checkCameraPermission().then(p => { if (p !== 'denied') launchCamera() })"
        >
          <AlertCircle class="w-4 h-4" />
          Coba Lagi
        </BaseButton>
        <button
          @click="showPermissionDialog = false"
          class="text-xs text-text-muted hover:text-text-secondary transition-colors"
        >
          Tutup
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.qr-scanner__viewport {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #0f1e2c;
}

.qr-scanner__camera {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.qr-scanner__camera :deep(video) {
  display: block !important;
  width: 100% !important;
  height: 100% !important;
  object-fit: cover !important;
}

.qr-scanner__camera :deep(canvas),
.qr-scanner__camera :deep(#qr-shaded-region),
.qr-scanner__camera :deep(div[id^="qr-reader__dashboard"]),
.qr-scanner__camera :deep(a),
.qr-scanner__camera :deep(span) {
  display: none !important;
}

.qr-scanner__camera :deep(#qr-reader) {
  color: transparent !important;
}

.qr-scanner__scanline {
  top: 0;
  animation: scan 2s linear infinite;
}

@keyframes scan {
  0% { top: 0; opacity: 0; }
  10% { opacity: 1; }
  90% { opacity: 1; }
  100% { top: 100%; opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .qr-scanner__scanline {
    animation: none;
    top: 50%;
    opacity: 0.5;
  }
}
</style>
