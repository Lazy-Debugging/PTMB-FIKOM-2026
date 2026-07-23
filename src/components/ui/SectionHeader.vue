<script setup>
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  icon: { type: Object, default: null },
  accent: {
    type: String,
    default: 'brand',
    validator: (v) => ['brand', 'royal', 'teal', 'pink'].includes(v)
  },
  actionLabel: { type: String, default: '' },
  actionTo: { type: String, default: '' }
})

const accentMap = {
  brand: 'bg-brand',
  royal: 'bg-royal',
  teal: 'bg-teal',
  pink: 'bg-pink'
}
</script>

<template>
  <div class="flex items-center justify-between mb-3">
    <div class="flex items-center gap-2.5">
      <div
        v-if="icon"
        class="w-1 h-5 rounded-full"
        :class="accentMap[accent]"
      ></div>
      <div>
        <h2 class="text-base font-semibold text-text-primary">
          {{ title }}
        </h2>
        <p
          v-if="subtitle"
          class="text-xs text-text-muted mt-0.5"
        >
          {{ subtitle }}
        </p>
      </div>
    </div>
    <router-link
      v-if="actionLabel && actionTo"
      :to="actionTo"
      class="text-xs font-medium text-brand hover:text-brand-light transition-colors"
    >
      {{ actionLabel }}
    </router-link>
    <button
      v-else-if="actionLabel"
      class="text-xs font-medium text-brand hover:text-brand-light transition-colors"
      @click="$emit('action')"
    >
      {{ actionLabel }}
    </button>
  </div>
</template>
