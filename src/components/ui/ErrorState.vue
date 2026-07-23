<script setup>
import { AlertCircle, RefreshCw } from 'lucide-vue-next'

defineProps({
  title: { type: String, default: 'Terjadi kesalahan' },
  message: { type: String, default: 'Coba lagi dalam beberapa saat' },
  showRetry: { type: Boolean, default: true },
})

const emit = defineEmits(['retry'])
</script>

<template>
  <div class="flex flex-col items-center justify-center py-12 px-5 text-center">
    <div class="w-16 h-16 rounded-full bg-pink/10 border border-pink/20 flex items-center justify-center mb-4">
      <AlertCircle class="w-8 h-8 text-pink" />
    </div>
    <h3 class="text-sm font-semibold text-text-primary mb-1">{{ title }}</h3>
    <p class="text-xs text-text-muted max-w-[240px]">{{ message }}</p>
    <button
      v-if="showRetry"
      @click="emit('retry')"
      class="mt-4 flex items-center gap-2 px-4 py-2 rounded-full glass-1 text-xs text-text-secondary hover:text-brand hover:border-brand/40 transition-all active:scale-95"
    >
      <RefreshCw class="w-3.5 h-3.5" />
      Coba lagi
    </button>
  </div>
</template>
