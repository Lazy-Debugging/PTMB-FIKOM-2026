<script setup>
import { computed } from 'vue'

import BadgeIcon from '@/components/ui/BadgeIcon.vue'

const props = defineProps({
  rank: { type: Number, required: true },
  name: { type: String, required: true },
  points: { type: Number, required: true },
  isCurrentUser: { type: Boolean, default: false },
  initials: { type: String, default: '' },
  color: { type: String, default: '' },
  badges: { type: Array, default: () => [] }
})

const rankIcon = computed(() => {
  if (props.rank === 1) return '🥇'
  if (props.rank === 2) return '🥈'
  if (props.rank === 3) return '🥉'
  return props.rank.toString()
})

const avatarColor = computed(() => {
  if (props.color) return props.color
  const colors = ['bg-brand', 'bg-royal', 'bg-teal', 'bg-pink']
  return colors[(props.rank - 1) % colors.length]
})

const displayInitials = computed(() => {
  return props.initials || props.name.substring(0, 2).toUpperCase()
})
</script>

<template>
  <div
    class="flex items-center gap-3 p-3 rounded-card transition-all duration-200"
    :class="isCurrentUser
      ? 'bg-base-surface-plus/80 border-l-[3px] border-brand border border-white/15'
      : 'glass-1 border border-white/10 hover:border-base-border-plus'"
  >
    <!-- Rank -->
    <div class="w-8 text-center shrink-0">
      <span
        v-if="rank <= 3"
        class="text-lg"
      >
        {{ rankIcon }}
      </span>
      <span
        v-else
        class="text-sm text-text-muted font-semibold"
      >
        {{ rankIcon }}
      </span>
    </div>

    <!-- Avatar -->
    <div
      class="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
      :class="avatarColor"
    >
      {{ displayInitials }}
    </div>

    <!-- Name & Badges -->
    <div class="flex-1 min-w-0 flex flex-col justify-center">
      <div class="flex items-center gap-1.5 flex-wrap">
        <span
          class="text-sm font-semibold truncate"
          :class="isCurrentUser ? 'text-brand' : 'text-text-primary'"
        >
          {{ isCurrentUser ? '⭐ ' : '' }}{{ name }}
        </span>
        <div v-if="badges && badges.length" class="flex gap-1">
          <BadgeIcon
            v-for="badgeId in badges"
            :key="badgeId"
            :badge-id="badgeId"
            size="sm"
          />
        </div>
      </div>
    </div>

    <!-- Points -->
    <span class="text-sm font-bold text-text-primary">
      {{ points.toLocaleString() }}
    </span>
  </div>
</template>
