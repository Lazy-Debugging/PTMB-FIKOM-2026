<script setup>
import { CheckCircle2, XCircle, Info, AlertTriangle, X } from 'lucide-vue-next'
import { useToastStore } from '@/stores/toastStore.js'

const toastStore = useToastStore()

const variantConfig = {
  success: {
    icon: CheckCircle2,
    iconClass: 'text-teal',
    bgClass: 'bg-teal/10',
    borderClass: 'border-teal/30',
  },
  error: {
    icon: XCircle,
    iconClass: 'text-pink',
    bgClass: 'bg-pink/10',
    borderClass: 'border-pink/30',
  },
  info: {
    icon: Info,
    iconClass: 'text-royal',
    bgClass: 'bg-royal/10',
    borderClass: 'border-royal/30',
  },
  warning: {
    icon: AlertTriangle,
    iconClass: 'text-brand',
    bgClass: 'bg-brand/10',
    borderClass: 'border-brand/30',
  },
}
</script>

<template>
  <Teleport to="body">
    <TransitionGroup
      tag="div"
      name="toast"
      class="fixed bottom-20 left-1/2 -translate-x-1/2 z-[100] flex flex-col items-center gap-2 px-4 w-full max-w-sm pointer-events-none"
    >
      <div
        v-for="toast in toastStore.toasts"
        :key="toast.id"
        class="pointer-events-auto w-full"
      >
        <div
          class="flex items-start gap-3 px-4 py-3 rounded-2xl border backdrop-blur-xl shadow-lg"
          :class="[
            variantConfig[toast.variant]?.bgClass || variantConfig.info.bgClass,
            variantConfig[toast.variant]?.borderClass || variantConfig.info.borderClass,
          ]"
          style="background: rgba(23, 41, 58, 0.92);"
        >
          <component
            :is="variantConfig[toast.variant]?.icon || variantConfig.info.icon"
            class="w-5 h-5 shrink-0 mt-0.5"
            :class="variantConfig[toast.variant]?.iconClass || variantConfig.info.iconClass"
          />
          <p class="flex-1 text-sm text-text-primary leading-snug">{{ toast.message }}</p>
          <button
            @click="toastStore.dismiss(toast.id)"
            class="shrink-0 w-6 h-6 rounded-full flex items-center justify-center hover:bg-white/10 active:scale-90 transition-all"
          >
            <X class="w-3.5 h-3.5 text-text-muted" />
          </button>
        </div>
      </div>
    </TransitionGroup>
  </Teleport>
</template>

<style scoped>
.toast-enter-active {
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.toast-leave-active {
  transition: all 0.25s ease-in;
}
.toast-enter-from {
  opacity: 0;
  transform: translateY(20px) scale(0.9);
}
.toast-leave-to {
  opacity: 0;
  transform: translateY(-10px) scale(0.95);
}
</style>
