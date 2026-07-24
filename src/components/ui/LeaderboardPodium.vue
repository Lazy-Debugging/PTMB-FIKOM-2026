<script setup>
const props = defineProps({
  topThree: {
    type: Array,
    required: true,
    validator: (arr) => arr.length <= 3
  },
  currentUserId: { type: [String, Number], default: null }
})

const getInitials = (name) => name?.substring(0, 2).toUpperCase() || '??'

const rankConfig = {
  1: { icon: '🥇', color: 'from-yellow-400 to-amber-500', shadow: 'shadow-[0_0_24px_rgba(255,200,61,0.30)]', height: 'h-32' },
  2: { icon: '🥈', color: 'from-slate-300 to-slate-400', shadow: 'shadow-[0_0_20px_rgba(148,163,184,0.20)]', height: 'h-24' },
  3: { icon: '🥉', color: 'from-orange-400 to-amber-600', shadow: 'shadow-[0_0_20px_rgba(251,146,60,0.20)]', height: 'h-20' }
}

const ordered = []
const positions = []

if (props.topThree[1]) {
  ordered.push(props.topThree[1])
  positions.push(2)
}
if (props.topThree[0]) {
  ordered.push(props.topThree[0])
  positions.push(1)
}
if (props.topThree[2]) {
  ordered.push(props.topThree[2])
  positions.push(3)
}
</script>

<template>
  <div class="flex items-end justify-center gap-3 mb-6 pt-4">
    <div
      v-for="(user, index) in ordered"
      :key="user?.id || index"
      class="flex flex-col items-center"
    >
      <div
        class="relative w-[88px] flex flex-col items-center"
      >
        <!-- Avatar -->
        <div
          class="relative w-14 h-14 rounded-full bg-gradient-to-br flex items-center justify-center text-base-dark font-bold text-sm mb-2 z-10"
          :class="rankConfig[positions[index]].color + ' ' + rankConfig[positions[index]].shadow"
        >
          {{ getInitials(user?.name) }}
          <span class="absolute -top-1 -right-1 text-lg">
            {{ rankConfig[positions[index]].icon }}
          </span>
        </div>

        <!-- Name & Points -->
        <p class="text-xs font-semibold text-text-primary text-center truncate w-full px-1">
          {{ user?.name }}
        </p>
        <p class="text-[11px] text-brand font-bold">
          {{ user?.points?.toLocaleString() }} pts
        </p>
      </div>

      <!-- Podium block -->
      <div
        class="w-20 mt-3 rounded-t-lg bg-gradient-to-t from-white/5 to-white/10 border border-white/10 flex items-end justify-center pb-2"
        :class="rankConfig[positions[index]].height"
      >
        <span class="text-lg font-bold text-white/30">
          {{ positions[index] }}
        </span>
      </div>
    </div>
  </div>
</template>
