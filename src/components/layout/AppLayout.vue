<script setup>
import { onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import BottomNav from './BottomNav.vue'
import OfflineBanner from '@/components/ui/OfflineBanner.vue'
import { useSettingsStore } from '@/stores/settingsStore.js'
import { useAuthStore } from '@/stores/authStore.js'
import { Wrench } from 'lucide-vue-next'

defineProps({
  hideNav: { type: Boolean, default: false }
})

const route = useRoute()
const settingsStore = useSettingsStore()
const authStore = useAuthStore()

const isAdminRoute = computed(() => route.path.startsWith('/admin'))
const showMaintenance = computed(() => settingsStore.maintenance && !isAdminRoute.value)

onMounted(() => {
  if (!settingsStore.isLoaded) settingsStore.fetch()
})
</script>

<template>
  <div class="relative min-h-dvh bg-base-dark text-text-primary cyber-grid scanline overflow-hidden">
    <!-- Soft ambient floating blobs -->
    <div class="ambient-blob w-[480px] h-[480px] -top-40 -left-40"
      style="background: radial-gradient(circle, #FF6B5C, transparent 70%);">
    </div>
    <div class="ambient-blob w-[560px] h-[560px] -bottom-48 -right-48"
      style="background: radial-gradient(circle, #35C4BE, transparent 70%);">
    </div>
    <div class="ambient-blob w-[320px] h-[320px] top-1/3 -right-32"
      style="background: radial-gradient(circle, #FFC83D, transparent 70%);">
    </div>

    <!-- Maintenance overlay -->
    <div v-if="showMaintenance" class="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-base-dark px-6">
      <div class="glass-1 rounded-card p-8 text-center max-w-sm">
        <Wrench class="w-12 h-12 text-brand mx-auto mb-4 animate-pulse" />
        <h2 class="text-lg font-semibold text-text-primary mb-2">Maintenance</h2>
        <p class="text-sm text-text-muted">Aplikasi sedang dalam pemeliharaan. Silakan kembali lagi nanti.</p>
      </div>
    </div>

    <!-- Main content area -->
    <main v-if="!showMaintenance" class="relative z-10 pb-[6.5rem] pt-[env(safe-area-inset-top,0px)]">
      <slot />
    </main>

    <!-- Bottom navigation (conditional) -->
    <BottomNav v-if="!hideNav && !showMaintenance && authStore.isLoggedIn" />

    <!-- Offline indicator -->
    <OfflineBanner v-if="!showMaintenance" />
  </div>
</template>
