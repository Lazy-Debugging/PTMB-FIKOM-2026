<script setup>
import { computed } from 'vue'
import { Lock, Unlock, CheckCircle2 } from 'lucide-vue-next'
import GlassSurface from './GlassSurface.vue'

const props = defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  points: { type: Number, required: true },
  status: {
    type: String,
    default: 'locked',
    validator: (v) => ['locked', 'active', 'completed'].includes(v)
  },
  icon: { type: Object, default: null },
  color: { type: String, default: '#FF6B5C' },
  location: { type: String, default: '' },
  compact: { type: Boolean, default: false }
})

const emit = defineEmits(['click'])

const statusConfig = computed(() => {
  switch (props.status) {
    case 'completed':
      return {
        icon: CheckCircle2,
        iconClass: 'text-royal',
        bgClass: 'bg-royal/10',
        borderClass: 'border-royal/30 hover:border-royal/50',
        titleClass: 'text-royal line-through',
        badgeClass: 'bg-royal text-white',
        statusLabel: 'Selesai',
        statusClass: 'bg-royal/15 text-royal'
      }
    case 'active':
      return {
        icon: Unlock,
        iconClass: 'text-brand',
        bgClass: 'bg-brand/10 animate-neon-pulse',
        borderClass: 'border-brand/30 hover:border-brand/50',
        titleClass: 'text-text-primary',
        badgeClass: 'bg-brand text-white',
        statusLabel: 'Berlangsung',
        statusClass: 'bg-brand/15 text-brand'
      }
    default:
      return {
        icon: Lock,
        iconClass: 'text-text-muted',
        bgClass: 'bg-white/5',
        borderClass: 'border-white/15 border-dashed hover:border-white/25',
        titleClass: 'text-text-secondary',
        badgeClass: 'bg-base-border/30 text-text-muted',
        statusLabel: 'Terkunci',
        statusClass: 'bg-base-border/30 text-text-muted'
      }
  }
})

const displayIcon = computed(() => props.icon || statusConfig.value.icon)
</script>

<template>
  <GlassSurface
    level="1"
    :accent="status === 'active' ? 'brand' : status === 'completed' ? 'royal' : 'none'"
    :interactive="status !== 'locked'"
    class="p-4 transition-all duration-200"
    :class="[
      statusConfig.borderClass,
      status === 'locked' ? 'opacity-80' : ''
    ]"
    @click="status !== 'locked' && emit('click')"
  >
    <div class="flex items-start gap-3">
      <!-- Icon -->
      <div
        class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-all"
        :class="statusConfig.bgClass"
      >
        <component
          :is="displayIcon"
          class="w-5 h-5"
          :class="statusConfig.iconClass"
          :style="icon ? { color: color } : {}"
        />
      </div>

      <!-- Content -->
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2 mb-1 flex-wrap">
          <h3
            class="text-sm font-semibold transition-all"
            :class="statusConfig.titleClass"
          >
            {{ title }}
          </h3>
          <span
            class="text-[10px] font-medium px-2 py-0.5 rounded-full"
            :class="statusConfig.statusClass"
          >
            {{ statusConfig.statusLabel }}
          </span>
        </div>

        <p
          v-if="description && !compact"
          class="text-xs text-text-secondary leading-relaxed"
        >
          {{ description }}
        </p>

        <div class="flex items-center gap-3 mt-2">
          <span
            v-if="location && !compact"
            class="text-[10px] text-text-muted flex items-center gap-1"
          >
            <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
            {{ location }}
          </span>
          <span
            class="text-[10px] font-bold px-2 py-1 rounded-lg tracking-wide"
            :class="statusConfig.badgeClass"
          >
            {{ points }} PTS
          </span>
        </div>
      </div>
    </div>
  </GlassSurface>
</template>
