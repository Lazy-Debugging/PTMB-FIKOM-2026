<script setup>
import { computed } from 'vue'
import { Zap, Target, Crown, Trophy } from 'lucide-vue-next'

const props = defineProps({
  badgeId: {
    type: String,
    required: true
  },
  size: {
    type: String,
    default: 'sm', // sm, md, lg
  }
})

const badgeConfig = computed(() => {
  const configs = {
    'speed_demon': {
      icon: Zap,
      label: 'Speed Demon',
      description: 'Masuk dalam 10 tercepat menyelesaikan challenge',
      colorClass: 'text-brand bg-brand/10 border-brand/20'
    },
    'first_blood': {
      icon: Target,
      label: 'First Blood',
      description: 'Orang pertama yang memecahkan challenge',
      colorClass: 'text-pink bg-pink/10 border-pink/20'
    },
    'king_of_the_hill': {
      icon: Crown,
      label: 'King of the Hill',
      description: 'Sempat menduduki rank #1 di leaderboard',
      colorClass: 'text-royal bg-royal/10 border-royal/20'
    },
    'completionist': {
      icon: Trophy,
      label: 'Completionist',
      description: 'Berhasil menyelesaikan semua challenge dalam satu hari',
      colorClass: 'text-teal bg-teal/10 border-teal/20'
    }
  }
  return configs[props.badgeId] || { icon: Trophy, label: 'Unknown', description: '', colorClass: 'text-text-muted bg-white/5 border-white/10' }
})

const sizeClasses = computed(() => {
  if (props.size === 'sm') return 'w-5 h-5 min-w-[20px] rounded-md border p-0.5'
  if (props.size === 'md') return 'w-8 h-8 min-w-[32px] rounded-lg border p-1.5'
  if (props.size === 'lg') return 'w-12 h-12 min-w-[48px] rounded-xl border p-2'
  return ''
})

const iconSizes = computed(() => {
  if (props.size === 'sm') return 'w-3 h-3'
  if (props.size === 'md') return 'w-4 h-4'
  if (props.size === 'lg') return 'w-6 h-6'
  return ''
})
</script>

<template>
  <div
    class="flex items-center justify-center shrink-0 transition-transform hover:scale-110"
    :class="[sizeClasses, badgeConfig.colorClass]"
    :title="`${badgeConfig.label} - ${badgeConfig.description}`"
  >
    <component :is="badgeConfig.icon" :class="iconSizes" />
  </div>
</template>
