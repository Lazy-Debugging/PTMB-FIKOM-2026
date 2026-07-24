<script setup>
defineProps({
  level: {
    type: Number,
    default: 1,
    validator: (v) => [1, 2, 3].includes(v)
  },
  accent: {
    type: String,
    default: 'none',
    validator: (v) => ['none', 'brand', 'royal', 'teal', 'pink'].includes(v)
  },
  hover: { type: Boolean, default: false },
  interactive: { type: Boolean, default: false },
  as: { type: String, default: 'div' },
  overflowVisible: { type: Boolean, default: false }
})

const accentMap = {
  brand: 'before:bg-brand',
  royal: 'before:bg-royal',
  teal: 'before:bg-teal',
  pink: 'before:bg-pink',
  none: 'before:bg-transparent'
}
</script>

<template>
  <component
    :is="as"
    class="relative rounded-card transition-all duration-300"
    :class="[
      overflowVisible ? 'overflow-visible' : 'overflow-hidden',
      level === 1 ? 'glass-1' : level === 2 ? 'glass-2' : 'glass-3',
      accent !== 'none' ? 'before:content-[\'\'] before:absolute before:top-0 before:left-4 before:right-4 before:h-[2px] before:rounded-full before:opacity-60 ' + accentMap[accent] : '',
      hover ? 'hover:border-base-border-plus' : '',
      interactive ? 'active:scale-[0.98] cursor-pointer' : ''
    ]"
  >
    <slot />
  </component>
</template>
