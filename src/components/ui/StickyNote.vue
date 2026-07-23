<script setup>
import { computed } from 'vue'

const props = defineProps({
  content: { type: String, required: true },
  session: { type: String, default: '' },
  color: { type: String, default: '#FF6B5C' },
  rotation: { type: Number, default: 0 }
})

const tapeColor = computed(() => {
  const palette = ['#FF6B5C', '#35C4BE', '#FFC83D', '#FF9838', '#4FB6E8', '#FF7BA6']
  return palette[props.content.length % palette.length]
})

const tapeStyle = computed(() => ({
  backgroundColor: `${tapeColor.value}A6`,
  boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.35), 0 1px 2px rgba(0,0,0,0.15)',
  transform: `rotate(${props.rotation > 0 ? -10 : 10}deg)`
}))
</script>

<template>
  <div
    class="relative p-4 pt-7 mb-3 break-inside-avoid animate-pin-drop"
    :style="{
      '--rot': `${rotation}deg`,
      transform: `rotate(${rotation}deg)`,
      color: '#2a1a12',
      filter: 'drop-shadow(4px 6px 10px rgba(0,0,0,0.28))'
    }"
  >
    <!-- Paper body -->
    <div
      class="relative rounded-sm overflow-hidden"
      :style="{
        backgroundColor: '#fffdf5',
        backgroundImage: `linear-gradient(135deg, ${color}40 0%, ${color}18 35%, ${color}08 100%),
                          radial-gradient(circle at 20% 25%, rgba(0,0,0,0.04) 0%, transparent 8%),
                          radial-gradient(circle at 80% 80%, rgba(0,0,0,0.03) 0%, transparent 7%)`,
        minHeight: '90px',
        boxShadow: 'inset 0 0 22px rgba(0,0,0,0.06), 1px 1px 0 rgba(0,0,0,0.04)'
      }"
    >
      <!-- Paper curl bottom-right -->
      <div
        class="absolute bottom-0 right-0 w-6 h-6 pointer-events-none"
        style="background: linear-gradient(135deg, transparent 50%, rgba(0,0,0,0.12) 50%, rgba(255,255,255,0.45) 70%); box-shadow: -2px -2px 4px rgba(0,0,0,0.08);"
      ></div>

      <!-- Content -->
      <div class="p-4">
        <p class="text-[13px] font-bold leading-relaxed text-[#2a1a12]">
          {{ content }}
        </p>

        <div class="flex items-center justify-between mt-3">
          <span
            v-if="session"
            class="text-[10px] font-bold px-2 py-0.5 rounded-full"
            :style="{ backgroundColor: color, color: '#fff' }"
          >
            {{ session }}
          </span>
          <span class="text-[10px] text-[#5a4a3a] italic opacity-80">👻 Anonim</span>
        </div>
      </div>
    </div>

    <!-- Washi tape piece -->
    <div
      class="absolute -top-2 left-1/2 -translate-x-1/2 w-12 h-5 rounded-[2px] opacity-90"
      :style="tapeStyle"
    ></div>
  </div>
</template>
