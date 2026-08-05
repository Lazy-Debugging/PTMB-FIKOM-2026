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
  1: { icon: '🥇', height: 'h-32', imgWidth: 'w-24', mb: '-mb-3', anim: 'animate-float-1' },
  2: { icon: '🥈', height: 'h-24', imgWidth: 'w-20', mb: '-mb-2', anim: 'animate-float-2' },
  3: { icon: '🥉', height: 'h-20', imgWidth: 'w-16', mb: '-mb-2', anim: 'animate-float-3' }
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
  <div class="flex items-end justify-center gap-2 mb-6 pt-6">
    <div
      v-for="(user, index) in ordered"
      :key="user?.id || index"
      class="flex flex-col items-center justify-end relative"
    >
      <!-- Name & Points (Floating above character) -->
      <div class="flex flex-col items-center mb-1 w-20">
        <p class="text-xs font-semibold text-text-primary text-center truncate w-full px-1">
          {{ user?.name || '---' }}
        </p>
        <p class="text-[10px] text-brand font-bold bg-brand/10 px-2 py-0.5 rounded-full mt-1">
          {{ user?.points?.toLocaleString() || 0 }} pts
        </p>
      </div>

      <!-- Character PNG sitting on the bar -->
      <div
        class="relative flex items-end justify-center z-10"
        :class="[rankConfig[positions[index]].imgWidth, rankConfig[positions[index]].mb, rankConfig[positions[index]].anim]"
      >
        <img
          :src="`/juara-${positions[index]}.png`"
          :alt="`Juara ${positions[index]}`"
          class="w-full h-auto object-contain drop-shadow-lg"
        />
        <!-- Medal Icon -->
        <span class="absolute -top-3 -right-2 text-xl drop-shadow-md">
          {{ rankConfig[positions[index]].icon }}
        </span>
      </div>

      <!-- Podium block -->
      <div
        class="w-20 rounded-t-lg bg-gradient-to-t from-white/5 to-white/10 border border-white/10 flex items-end justify-center pb-2 relative overflow-hidden"
        :class="rankConfig[positions[index]].height"
      >
        <!-- Podium Glass Reflection -->
        <div class="absolute inset-0 bg-gradient-to-tr from-white/5 via-transparent to-transparent"></div>
        <span class="text-2xl font-black text-white/20 z-10 relative bottom-1">
          {{ positions[index] }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes float1 {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}
@keyframes float2 {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}
@keyframes float3 {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-2px); }
}

.animate-float-1 {
  animation: float1 3s ease-in-out infinite;
}
.animate-float-2 {
  animation: float2 3.5s ease-in-out infinite 0.5s;
}
.animate-float-3 {
  animation: float3 4s ease-in-out infinite 1s;
}
</style>
