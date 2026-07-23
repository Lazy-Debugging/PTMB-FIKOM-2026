import { ref, onMounted } from 'vue'

const deferredPrompt = ref(null)
const canInstall = ref(false)
const isInstalled = ref(false)
const isIos = ref(false)

function onBeforeInstallPrompt(e) {
  e.preventDefault()
  deferredPrompt.value = e
  canInstall.value = true
}

function onAppInstalled() {
  isInstalled.value = true
  canInstall.value = false
  deferredPrompt.value = null
}

function detectIos() {
  if (typeof window === 'undefined') return false
  return /iPad|iPhone|iPod/.test(window.navigator.userAgent)
    || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1)
}

let initialized = false

export function initPwaInstall() {
  if (initialized || typeof window === 'undefined') return
  initialized = true

  // Detect if already in standalone mode (installed)
  const standalone = window.matchMedia('(display-mode: standalone)').matches
    || window.navigator.standalone === true
  isIos.value = detectIos()
  isInstalled.value = standalone

  if (!standalone) {
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.addEventListener('appinstalled', onAppInstalled)
  }
}

export function usePwaInstall() {
  onMounted(initPwaInstall)

  async function promptInstall() {
    if (!deferredPrompt.value) return false
    deferredPrompt.value.prompt()
    const { outcome } = await deferredPrompt.value.userChoice
    deferredPrompt.value = null
    canInstall.value = false
    return outcome === 'accepted'
  }

  return { canInstall, isInstalled, isIos, promptInstall }
}
