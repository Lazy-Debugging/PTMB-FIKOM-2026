<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft, Copy, LogOut, MapPin, QrCode, RefreshCw,
  ShieldCheck, Timer, Users, Lock, ChevronRight, ToggleRight
} from 'lucide-vue-next'
import GlassSurface from '@/components/ui/GlassSurface.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useAuthStore } from '@/stores/authStore.js'
import { panitiaService } from '@/services/panitiaService.js'
import { panitiaAccountService } from '@/services/panitiaAccountService.js'
import { groupService } from '@/services/groupService.js'
import { useToast } from '@/composables/useToast.js'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const games = ref([])
const myGroups = ref([])
const selectedId = ref('')
const qrPayload = ref('')
const manualCode = ref('')
const revealCode = ref('')
const qrExpiresAt = ref(0)
const now = ref(Date.now())
const isLoading = ref(true)
const qrLoading = ref(false)
const error = ref('')
let clockTimer

const isAdmin = computed(() => authStore.user?.role === 'admin')
const selectedGame = computed(() => games.value.find((game) => String(game.id) === String(selectedId.value)))
const secondsLeft = computed(() => Math.max(0, Math.ceil((qrExpiresAt.value - now.value) / 1000)))
const qrImageUrl = computed(() => {
  if (!qrPayload.value) return ''
  return `https://quickchart.io/qr?text=${encodeURIComponent(qrPayload.value)}&size=360&margin=2`
})

const openGames = computed(() => games.value.filter(g => g.status === 'open').length)
const closedGames = computed(() => games.value.filter(g => g.status !== 'open').length)

async function loadGames() {
  isLoading.value = true
  error.value = ''
  try {
    const [gamesRes, groupsRes] = await Promise.all([
      panitiaService.getAll(),
      !isAdmin.value ? groupService.getPanitiaGroups() : Promise.resolve([])
    ])
    games.value = gamesRes
    myGroups.value = groupsRes
    const requestedId = String(route.query.challengeId || '')
    const requestedGame = games.value.find((game) => String(game.id) === requestedId)
    const firstOpen = games.value.find((game) => game.status === 'open')
    selectedId.value = requestedGame?.id || firstOpen?.id || games.value[0]?.id || ''
    if (selectedId.value) await refreshQr()
  } catch (e) {
    error.value = e.message || 'Gagal memuat game'
  } finally {
    isLoading.value = false
  }
}

async function selectGame(game) {
  selectedId.value = game.id
  await refreshQr()
}

async function refreshQr() {
  if (!selectedId.value) return
  qrLoading.value = true
  error.value = ''
  try {
    const data = await panitiaAccountService.getQr(selectedId.value)
    qrPayload.value = data.payload
    manualCode.value = data.manualCode
    revealCode.value = data.revealCode
    qrExpiresAt.value = Date.now() + (data.expiresInSec || 60) * 1000
    now.value = Date.now()
  } catch (e) {
    qrPayload.value = ''
    error.value = e.message || 'Gagal membuat QR'
  } finally {
    qrLoading.value = false
  }
}

async function copyPayload() {
  if (!manualCode.value) return
  const textToCopy = manualCode.value
  
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(textToCopy)
  } else {
    const textArea = document.createElement('textarea')
    textArea.value = textToCopy
    textArea.style.position = 'fixed'
    textArea.style.left = '-999999px'
    textArea.style.top = '-999999px'
    document.body.appendChild(textArea)
    textArea.focus()
    textArea.select()
    try {
      document.execCommand('copy')
    } catch (err) {
      console.error('Fallback: Oops, unable to copy', err)
    }
    document.body.removeChild(textArea)
  }
  toast.success(`Kode: ${textToCopy} (Tersalin)`)
}

function leaveDashboard() {
  if (isAdmin.value) {
    router.push('/admin/dashboard')
    return
  }
  authStore.logout()
  router.push('/login')
}

onMounted(() => {
  clockTimer = window.setInterval(() => {
    now.value = Date.now()
  }, 1000)
  loadGames()
})

onBeforeUnmount(() => {
  window.clearInterval(clockTimer)
})
</script>

<template>
  <div class="px-5 pt-6 pb-4 animate-slide-up">
    <!-- Header -->
    <div class="flex items-center justify-between mb-5">
      <div class="flex items-center gap-3">
        <div class="w-11 h-11 rounded-2xl bg-brand/10 border border-brand/25 flex items-center justify-center">
          <ShieldCheck class="w-5 h-5 text-brand" />
        </div>
        <div>
          <p class="text-[10px] uppercase tracking-widest text-brand font-semibold">
            {{ isAdmin ? 'Backup Admin' : (authStore.user?.divisi ? `Panitia • ${authStore.user.divisi}` : 'Akun Panitia') }}
          </p>
          <h1 class="text-lg font-semibold text-text-primary">Dasbor Tugas</h1>
        </div>
      </div>
      <button
        type="button"
        class="flex items-center gap-1.5 px-3 py-2 rounded-full glass-1 text-xs text-text-secondary hover:text-warning transition-all"
        @click="leaveDashboard"
      >
        <ArrowLeft v-if="isAdmin" class="w-3.5 h-3.5" />
        <LogOut v-else class="w-3.5 h-3.5" />
        {{ isAdmin ? 'Kembali' : 'Keluar' }}
      </button>
    </div>

    <!-- Stats bar -->
    <div class="flex gap-2 mb-5">
      <GlassSurface level="1" class="flex-1 px-3 py-2.5 flex items-center gap-2">
        <div class="w-7 h-7 rounded-lg bg-teal/10 flex items-center justify-center">
          <ToggleRight class="w-3.5 h-3.5 text-teal" />
        </div>
        <div>
          <p class="text-[10px] text-text-muted uppercase tracking-wider">Terbuka</p>
          <p class="text-sm font-bold text-teal">{{ openGames }}</p>
        </div>
      </GlassSurface>
      <GlassSurface level="1" class="flex-1 px-3 py-2.5 flex items-center gap-2">
        <div class="w-7 h-7 rounded-lg bg-warning/10 flex items-center justify-center">
          <Lock class="w-3.5 h-3.5 text-warning" />
        </div>
        <div>
          <p class="text-[10px] text-text-muted uppercase tracking-wider">Tertutup</p>
          <p class="text-sm font-bold text-warning">{{ closedGames }}</p>
        </div>
      </GlassSurface>
      <GlassSurface level="1" class="flex-1 px-3 py-2.5 flex items-center gap-2">
        <div class="w-7 h-7 rounded-lg bg-brand/10 flex items-center justify-center">
          <QrCode class="w-3.5 h-3.5 text-brand" />
        </div>
        <div>
          <p class="text-[10px] text-text-muted uppercase tracking-wider">Total</p>
          <p class="text-sm font-bold text-text-primary">{{ games.length }}</p>
        </div>
      </GlassSurface>
    </div>

      <GlassSurface level="1" class="p-4 mb-5">
      <div class="flex items-center gap-2 mb-1">
        <QrCode class="w-4 h-4 text-brand" />
        <h2 class="text-sm font-semibold text-text-primary">QR Game</h2>
      </div>
      <p class="text-xs text-text-muted">Kamu bisa menampilkan QR untuk peserta scan. Buka/tutup game diatur oleh Admin.</p>
    </GlassSurface>

    <!-- Loading skeleton -->
    <div v-if="isLoading" class="space-y-3">
      <div v-for="index in 2" :key="index" class="h-24 rounded-2xl bg-white/5 animate-pulse"></div>
    </div>

    <!-- Error state -->
    <div v-else-if="error && !games.length" class="text-center py-10">
      <p class="text-sm text-warning">{{ error }}</p>
      <BaseButton variant="secondary" size="sm" class="mt-4" @click="loadGames">Coba lagi</BaseButton>
    </div>

    <template v-else>
      <!-- Empty state -->
      <div v-if="!games.length" class="text-center py-6">
        <QrCode class="w-10 h-10 text-text-muted mx-auto mb-3" />
        <p class="text-sm text-text-secondary">Belum ada game yang ditugaskan.</p>
      </div>

      <!-- Game list with toggle -->
      <div v-else class="space-y-3 mb-5">
        <GlassSurface
          v-for="game in games"
          :key="game.id"
          level="1"
          class="p-4 transition-all cursor-pointer"
          :class="String(game.id) === String(selectedId) ? 'border-brand/50 shadow-[0_0_20px_rgba(255,107,92,0.08)]' : ''"
          @click="selectGame(game)"
        >
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" :class="game.status === 'open' ? 'bg-teal/10' : 'bg-white/5'">
              <QrCode class="w-5 h-5" :class="game.status === 'open' ? 'text-teal' : 'text-text-muted'" />
            </div>
            <div class="flex-1 min-w-0">
              <h3 class="text-sm font-semibold text-text-primary truncate">{{ game.name }}</h3>
              <div class="flex items-center gap-3 mt-1">
                <p v-if="game.location" class="text-[11px] text-text-muted flex items-center gap-1">
                  <MapPin class="w-3 h-3" />
                  {{ game.location }}
                </p>
                <p v-if="game.scannedCount !== undefined" class="text-[11px] text-text-muted flex items-center gap-1">
                  <Users class="w-3 h-3" />
                  {{ game.scannedCount ?? 0 }} peserta
                </p>
              </div>
            </div>

            <!-- Static badge instead of toggle button -->
            <div
              class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[10px] font-semibold uppercase shrink-0"
              :class="game.status === 'open'
                ? 'bg-teal/15 text-teal border border-teal/25'
                : 'bg-white/8 text-text-muted border border-white/10'"
            >
              {{ game.status === 'open' ? 'Terbuka' : 'Tertutup' }}
            </div>
          </div>
        </GlassSurface>
      </div>

      <div v-if="myGroups.length" class="mb-5">
        <h3 class="text-sm font-semibold text-text-primary mb-3 px-1">Kelompok Bimbingan Saya</h3>
        <div class="space-y-2.5">
          <GlassSurface 
            v-for="group in myGroups" 
            :key="group.id" 
            level="1" 
            class="p-3.5 flex items-center justify-between cursor-pointer hover:border-brand/30 transition-colors"
            @click="router.push(`/panitia/group/${group.id}`)"
          >
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-xl bg-pink/10 flex items-center justify-center shrink-0">
                <Users class="w-4 h-4 text-pink" />
              </div>
              <div>
                <h4 class="text-sm font-semibold text-text-primary">{{ group.name }}</h4>
                <p class="text-[11px] text-text-muted">{{ group.memberCount }} Anggota</p>
              </div>
            </div>
            <ChevronRight class="w-4 h-4 text-text-muted" />
          </GlassSurface>
        </div>
      </div>

      <!-- QR display for selected game -->
      <GlassSurface v-if="selectedGame" level="2" class="p-5 text-center">
        <div class="flex items-center justify-between mb-4 text-left">
          <div>
            <p class="text-[10px] uppercase tracking-widest text-brand font-semibold">QR Game</p>
            <h2 class="text-base font-semibold text-text-primary">{{ selectedGame.name }}</h2>
          </div>
          <button type="button" class="w-9 h-9 rounded-full glass-1 flex items-center justify-center" :disabled="qrLoading" @click="refreshQr">
            <RefreshCw class="w-4 h-4 text-brand" :class="qrLoading ? 'animate-spin' : ''" />
          </button>
        </div>

        <!-- Warning if game is closed -->
        <div v-if="selectedGame.status !== 'open'" class="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-warning/8 border border-warning/20 mb-4 text-left">
          <Lock class="w-4 h-4 text-warning shrink-0" />
          <p class="text-[11px] text-warning">Game masih tertutup. Buka status dari Admin terlebih dahulu agar peserta bisa scan.</p>
        </div>

        <div class="mx-auto w-56 h-56 rounded-2xl bg-white p-3 flex items-center justify-center">
          <div v-if="qrLoading" class="text-xs text-slate-500">Membuat QR...</div>
          <img v-else-if="qrImageUrl" :src="qrImageUrl" alt="QR game" class="w-full h-full object-contain" />
          <div v-else class="text-xs text-slate-500">QR belum tersedia</div>
        </div>

        <div class="flex items-center justify-center gap-1.5 mt-4 text-xs" :class="secondsLeft > 0 ? 'text-teal' : 'text-warning'">
          <Timer class="w-3.5 h-3.5" />
          {{ secondsLeft > 0 ? `Berlaku ${secondsLeft} detik` : 'QR kedaluwarsa' }}
        </div>
        <p v-if="error" class="text-xs text-warning mt-2">{{ error }}</p>

        <div class="flex gap-2 mt-4">
          <BaseButton variant="secondary" size="sm" full-width @click="copyPayload">
            <Copy class="w-3.5 h-3.5" />
            Salin Kode
          </BaseButton>
          <BaseButton variant="primary" size="sm" full-width @click="refreshQr">
            <RefreshCw class="w-3.5 h-3.5" />
            Perbarui QR
          </BaseButton>
        </div>
        
        <div v-if="manualCode || revealCode" class="mt-4 p-4 rounded-xl bg-base-dark border border-base-border text-center space-y-4">
          <div v-if="revealCode">
            <p class="text-sm text-text-secondary mb-1">Kode Pembuka Rahasia:</p>
            <p class="text-3xl font-mono font-bold tracking-widest text-brand">{{ revealCode }}</p>
          </div>
          <div v-if="manualCode" class="pt-4 border-t border-white/5">
            <p class="text-sm text-text-secondary mb-1">Kode Selesai Manual (Darurat):</p>
            <p class="text-3xl font-mono font-bold tracking-widest text-teal">{{ manualCode }}</p>
          </div>
          <BaseButton 
            variant="secondary" 
            class="w-full justify-center gap-2"
            @click="copyCode"
          >
            <Copy class="w-4 h-4" />
            Salin Kode
          </BaseButton>

          <button
            @click="useAuthStore().triggerBadgeAnimation(['king_of_the_hill', 'speed_demon'])"
            class="mt-4 w-full py-2 px-4 bg-purple-500/20 text-purple-400 text-sm font-bold rounded-xl hover:bg-purple-500/30 transition-colors"
          >
            Test Animasi Badge
          </button>
        </div>
      </GlassSurface>
    </template>
  </div>
</template>
