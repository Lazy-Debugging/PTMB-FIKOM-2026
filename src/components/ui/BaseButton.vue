<script setup>
import { computed } from 'vue'

const props = defineProps({
  variant: {
    type: String,
    default: 'primary',
    validator: (v) => ['primary', 'secondary', 'ghost', 'danger', 'fab'].includes(v)
  },
  size: {
    type: String,
    default: 'md',
    validator: (v) => ['sm', 'md', 'lg', 'fab'].includes(v)
  },
  disabled: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  fullWidth: { type: Boolean, default: false },
  type: { type: String, default: 'button' }
})

const emit = defineEmits(['click'])

const variantClasses = computed(() => {
  switch (props.variant) {
    case 'primary':
      return 'bg-brand text-white font-semibold shadow-[0_4px_16px_rgba(255,107,92,0.30)] hover:shadow-[0_6px_24px_rgba(255,107,92,0.45)] hover:bg-brand-light active:scale-95'
    case 'secondary':
      return 'bg-base-surface text-text-primary border border-white/15 hover:border-base-border-plus hover:bg-base-surface-plus active:scale-95'
    case 'ghost':
      return 'bg-transparent text-text-secondary hover:text-text-primary hover:bg-white/5 active:scale-95'
    case 'danger':
      return 'bg-warning/15 text-warning border border-warning/30 hover:bg-warning/25 active:scale-95'
    case 'fab':
      return 'bg-brand text-white rounded-full shadow-[0_6px_24px_rgba(255,107,92,0.40)] hover:shadow-[0_8px_32px_rgba(255,107,92,0.55)] hover:bg-brand-light active:scale-90 active:rotate-12'
    default:
      return ''
  }
})

const sizeClasses = computed(() => {
  if (props.variant === 'fab') return 'w-14 h-14 flex items-center justify-center'
  switch (props.size) {
    case 'sm': return 'h-9 px-4 text-xs'
    case 'md': return 'h-12 px-6 text-sm'
    case 'lg': return 'h-14 px-8 text-base'
    default: return 'h-12 px-6 text-sm'
  }
})

const isDisabled = computed(() => props.disabled || props.loading)
</script>

<template>
  <button
    :type="type"
    class="inline-flex items-center justify-center gap-2 rounded-button transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100"
    :class="[variantClasses, sizeClasses, fullWidth ? 'w-full' : '']"
    :disabled="isDisabled"
    @click="emit('click', $event)"
  >
    <span
      v-if="loading"
      class="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"
    ></span>
    <slot />
  </button>
</template>
