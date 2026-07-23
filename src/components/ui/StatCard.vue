<script setup>
import { computed } from 'vue'
import GlassSurface from './GlassSurface.vue'

const props = defineProps({
  value: { type: [String, Number], required: true },
  label: { type: String, required: true },
  icon: { type: Object, required: true },
  accent: {
    type: String,
    default: 'brand',
    validator: (v) => ['brand', 'royal', 'teal', 'pink'].includes(v)
  },
  trend: { type: String, default: '' }
})

const accentMap = {
  brand: 'bg-brand/10 text-brand',
  royal: 'bg-royal/10 text-royal',
  teal: 'bg-teal/10 text-teal',
  pink: 'bg-pink/10 text-pink'
}
</script>

<template>
  <GlassSurface level="1" class="p-4">
    <div class="flex items-start gap-3">
      <div
        class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
        :class="accentMap[accent]"
      >
        <component :is="icon" class="w-5 h-5" />
      </div>
      <div class="flex-1 min-w-0">
        <p class="text-[11px] text-text-muted uppercase tracking-wider font-medium">
          {{ label }}
        </p>
        <p class="text-xl font-bold text-text-primary mt-0.5">
          {{ value }}
        </p>
        <p
          v-if="trend"
          class="text-[10px] text-text-muted mt-1"
        >
          {{ trend }}
        </p>
      </div>
    </div>
  </GlassSurface>
</template>
