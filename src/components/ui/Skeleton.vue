<script setup>
defineProps({
  count: { type: Number, default: 3 },
  height: { type: String, default: 'h-16' },
  rounded: { type: String, default: 'rounded-2xl' },
})
</script>

<template>
  <div class="space-y-3">
    <div
      v-for="i in count"
      :key="i"
      class="bg-white/5 animate-pulse"
      :class="[height, rounded]"
    ></div>
  </div>
</template>
