<script setup>
import { useRegisterSW } from 'virtual:pwa-register/vue'
import { RefreshCw, X } from 'lucide-vue-next'
import GlassSurface from './GlassSurface.vue'
import BaseButton from './BaseButton.vue'

const {
  needRefresh,
  updateServiceWorker,
} = useRegisterSW()

const close = async () => {
  needRefresh.value = false
}
</script>

<template>
  <div v-if="needRefresh" class="fixed bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-40px)] max-w-sm animate-slide-up z-[60]" role="alert">
    <GlassSurface level="1" class="p-4 shadow-xl border-brand/30">
      <div class="flex items-start gap-3">
        <div class="w-10 h-10 rounded-full glass-2 flex items-center justify-center shrink-0 bg-brand/10 text-brand">
          <RefreshCw class="w-5 h-5 animate-spin-slow" />
        </div>
        <div class="flex-1 min-w-0">
          <h3 class="text-sm font-semibold text-text-primary mb-1">Update Tersedia!</h3>
          <p class="text-xs text-text-secondary leading-tight mb-3">
            Versi baru aplikasi sudah siap. Muat ulang untuk melihat perubahan terbaru.
          </p>
          <div class="flex items-center gap-2">
            <BaseButton variant="primary" size="sm" @click="updateServiceWorker()" class="flex-1">
              Muat Ulang
            </BaseButton>
            <BaseButton variant="secondary" size="sm" @click="close">
              Nanti
            </BaseButton>
          </div>
        </div>
        <button @click="close" class="shrink-0 p-1 rounded-full text-text-muted hover:text-text-primary hover:bg-white/10 transition-colors">
          <X class="w-4 h-4" />
        </button>
      </div>
    </GlassSurface>
  </div>
</template>
