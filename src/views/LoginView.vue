<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Download, Smartphone } from 'lucide-vue-next'
import logoUrl from '@/assets/images/logo.png'
import GlassSurface from '@/components/ui/GlassSurface.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useAuthStore } from '@/stores/authStore.js'
import { useToast } from '@/composables/useToast.js'
import { usePwaInstall } from '@/composables/usePwaInstall.js'

const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const nim = ref('')
const accessCode = ref('')

// Admin Secret Gesture
const secretClickCount = ref(0)
let secretClickTimer = null
const showAdminModal = ref(false)
const adminPin = ref('')
const isAdminLoading = ref(false)

const handleLogoClick = () => {
  secretClickCount.value++
  if (secretClickCount.value >= 5) {
    showAdminModal.value = true
    secretClickCount.value = 0
    clearTimeout(secretClickTimer)
  } else {
    clearTimeout(secretClickTimer)
    secretClickTimer = setTimeout(() => {
      secretClickCount.value = 0
    }, 2000)
  }
}

const handleAdminLogin = async () => {
  if (!adminPin.value) return
  isAdminLoading.value = true
  try {
    const result = await authStore.adminLogin(adminPin.value)
    if (result.success) {
      toast.success('Admin access granted')
      showAdminModal.value = false
      router.push('/admin/dashboard')
    } else {
      toast.error(result.error || 'Invalid PIN')
    }
  } catch (error) {
    toast.error('Terjadi kesalahan sistem')
  } finally {
    isAdminLoading.value = false
    adminPin.value = ''
  }
}

const { canInstall, isInstalled, isIos, promptInstall } = usePwaInstall()

const handleInstall = async () => {
  const accepted = await promptInstall()
  if (accepted) {
    toast.success('App berhasil dipasang! Cari di home screen kamu.')
  }
}

// iOS detection for install guide link
const showIosGuide = ref(false)
const checkIos = () => {
  if (typeof window === 'undefined') return
  const ua = navigator.userAgent.toLowerCase()
  const isiOS = /iphone|ipad|ipod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone
  showIosGuide.value = isiOS && !standalone
}
checkIos()

const handleLogin = async () => {
  if (!nim.value.trim() || !accessCode.value.trim()) return
  const result = await authStore.login(nim.value.trim(), accessCode.value.trim())
  if (result.success) {
    toast.success(`Selamat datang, ${authStore.user.name}!`)
    router.push(authStore.isPanitia ? '/panitia/dashboard' : '/home')
  } else {
    toast.error(result.error || 'Login gagal')
  }
}
</script>

<template>
  <div class="min-h-dvh flex flex-col items-center justify-center px-5 relative">
    <!-- Hazy background glow -->
    <div class="absolute top-1/4 left-1/2 -translate-x-1/2 w-[420px] h-[420px] rounded-full opacity-16 pointer-events-none"
      style="background: radial-gradient(circle, #FF6B5C 0%, #FF9838 45%, transparent 70%); filter: blur(85px);">
    </div>
    <div class="absolute bottom-1/4 right-1/4 w-[280px] h-[280px] rounded-full opacity-12 pointer-events-none"
      style="background: radial-gradient(circle, #35C4BE, transparent 65%); filter: blur(70px);">
    </div>

    <!-- Logo -->
    <div class="mb-8 text-center relative z-10 animate-slide-up">
      <div class="absolute inset-0 -z-10 scale-[1.8] rounded-full opacity-25"
        style="background: radial-gradient(circle, rgba(255,107,92,0.5), rgba(255,200,61,0.25), transparent 70%); filter: blur(18px);">
      </div>
      <div class="w-44 h-44 mx-auto flex items-center justify-center mb-4 cursor-pointer" @click="handleLogoClick" style="WebkitTapHighlightColor: 'transparent'">
        <img :src="logoUrl" alt="PTMB Logo" class="w-40 h-40 object-contain drop-shadow-[0_8px_28px_rgba(255,107,92,0.3)]" style="animation: float 5s ease-in-out infinite;" />
      </div>
      <h1 class="text-xl font-bold bg-clip-text text-transparent" style="background-image: linear-gradient(100deg, #FF6B5C, #FF9838 60%, #FFC83D);">PTMB Fikom SCU 2026</h1>
      <p class="text-text-secondary text-sm mt-1 tracking-wide">Rise of the Cyberian</p>
    </div>

    <!-- Form card -->
    <GlassSurface level="2" class="w-full max-w-sm p-7 space-y-5">
      <div class="space-y-4">
        <BaseInput
          v-model="nim"
          label="NIM"
          placeholder="Masukkan NIM kamu"
          autocomplete="username"
          @keyup.enter="handleLogin"
        />
        <BaseInput
          v-model="accessCode"
          label="Kode Akses"
          placeholder="Kode dari panitia"
          type="text"
          autocomplete="current-password"
          @keyup.enter="handleLogin"
        />
      </div>

      <BaseButton
        variant="primary"
        size="lg"
        full-width
        :loading="authStore.isLoading"
        :disabled="!nim.trim() || !accessCode.trim()"
        @click="handleLogin"
      >
        {{ authStore.isLoading ? 'Memuat...' : 'Masuk' }}
      </BaseButton>

      <!-- Decorative cyber line -->
      <div class="flex items-center gap-3">
        <div class="flex-1 h-px bg-gradient-to-r from-transparent via-base-border to-transparent"></div>
        <span class="text-[10px] text-text-muted uppercase tracking-wider">powered by digital</span>
        <div class="flex-1 h-px bg-gradient-to-r from-transparent via-base-border to-transparent"></div>
      </div>
    </GlassSurface>

    <!-- PWA Install Prompt -->
    <div v-if="canInstall && !isInstalled" class="fixed bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-40px)] max-w-sm animate-slide-up z-50">
      <GlassSurface level="1" class="p-3">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-full glass-2 flex items-center justify-center shrink-0">
            <Download class="w-4 h-4 text-brand" />
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium text-text-primary truncate">Install Aplikasi</p>
            <p class="text-[10px] text-text-secondary leading-tight mt-0.5">
              {{ isIos ? 'Tap Share ➔ Add to Home Screen' : 'Pasang PWA agar lebih cepat' }}
            </p>
          </div>
          <BaseButton v-if="!isIos" variant="primary" size="sm" class="shrink-0" @click="handleInstall">Install</BaseButton>
        </div>
      </GlassSurface>
    </div>

    <!-- iOS Install Guide Link -->
    <a
      v-if="showIosGuide"
      href="/install.html"
      class="fixed bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-40px)] max-w-sm animate-slide-up z-50"
    >
      <GlassSurface level="1" class="p-3">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-full glass-2 flex items-center justify-center shrink-0">
            <Smartphone class="w-4 h-4 text-brand" />
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium text-text-primary truncate">Install di iPhone</p>
            <p class="text-[10px] text-text-secondary leading-tight mt-0.5">
              Tap untuk panduan install ke Home Screen
            </p>
          </div>
          <span class="text-xs text-brand font-semibold shrink-0">Lihat →</span>
        </div>
      </GlassSurface>
    </a>

    <!-- Admin Login Modal -->
    <div v-if="showAdminModal" class="fixed inset-0 z-50 flex items-center justify-center px-5 backdrop-blur-sm bg-base-dark/80 animate-fade-in" @click.self="showAdminModal = false">
      <GlassSurface level="1" class="w-full max-w-sm p-6 animate-scale-up relative">
        <button class="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-text-muted hover:text-text-primary" @click="showAdminModal = false">
          ✕
        </button>
        <div class="text-center mb-6">
          <div class="w-12 h-12 rounded-full glass-2 flex items-center justify-center mx-auto mb-3">
            <span class="text-xl">🛡️</span>
          </div>
          <h2 class="text-lg font-bold text-text-primary">Sistem Kontrol</h2>
          <p class="text-xs text-text-muted mt-1">Otorisasi dibutuhkan</p>
        </div>
        
        <form @submit.prevent="handleAdminLogin" class="space-y-4">
          <BaseInput
            v-model="adminPin"
            type="password"
            label="PIN Akses"
            placeholder="••••••"
            class="text-center"
            autofocus
          />
          <BaseButton 
            type="submit" 
            variant="primary" 
            full-width 
            :loading="isAdminLoading"
          >
            Akses Sistem
          </BaseButton>
        </form>
      </GlassSurface>
    </div>

    <div v-if="isInstalled" class="mt-4 relative z-10 text-center">
      <p class="text-[11px] text-text-muted flex items-center justify-center gap-1">
        <span class="w-1.5 h-1.5 rounded-full bg-teal"></span>
        App terpasang
      </p>
    </div>
  </div>
</template>
