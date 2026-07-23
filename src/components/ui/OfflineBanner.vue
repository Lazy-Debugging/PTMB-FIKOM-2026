<script setup>
import { WifiOff, CloudUpload } from 'lucide-vue-next'
import { useOfflineAware } from '@/composables/useOfflineAware.js'

const { isOnline, isReplaying, pendingWrites } = useOfflineAware()
</script>

<template>
  <Teleport to="body">
    <Transition name="offline-banner">
      <div
        v-if="!isOnline || isReplaying"
        class="fixed top-0 left-0 right-0 z-[90] flex items-center justify-center gap-2 py-2 px-4 text-xs font-medium"
        :class="isReplaying
          ? 'bg-royal/90 text-white'
          : 'bg-warning/90 text-base-dark'"
      >
        <template v-if="isReplaying">
          <CloudUpload class="w-4 h-4 animate-pulse" />
          <span>Menyinkronkan {{ pendingWrites }} data...</span>
        </template>
        <template v-else>
          <WifiOff class="w-4 h-4" />
          <span>Mode offline — data tersimpan lokal</span>
        </template>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.offline-banner-enter-active {
  transition: all 0.3s ease-out;
}
.offline-banner-leave-active {
  transition: all 0.3s ease-in;
}
.offline-banner-enter-from {
  transform: translateY(-100%);
  opacity: 0;
}
.offline-banner-leave-to {
  transform: translateY(-100%);
  opacity: 0;
}
</style>
