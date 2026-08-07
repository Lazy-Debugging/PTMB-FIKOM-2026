<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  filters: { type: Array, default: () => [] },
  photoUrl: { type: String, default: '' },
})

const emit = defineEmits(['select'])

const selectedId = ref(null)

// Always include "Original" (no filter) at the start
const allFilters = computed(() => [
  { id: '__none__', name: 'Original', cssFilter: 'none' },
  ...props.filters,
])

function select(filter) {
  selectedId.value = filter.id
  emit('select', filter)
}

// Default to "Original"
selectedId.value = '__none__'
</script>

<template>
  <div class="filter-carousel flex gap-3 overflow-x-auto scrollbar-hide px-4 py-2 snap-x snap-mandatory">
    <button
      v-for="f in allFilters"
      :key="f.id"
      @click="select(f)"
      class="flex flex-col items-center gap-1.5 shrink-0 snap-center transition-all active:scale-95"
    >
      <div class="relative">
        <!-- Preview circle -->
        <div
          class="w-14 h-14 rounded-full overflow-hidden border-2 transition-all relative"
          :class="selectedId === f.id ? 'border-brand scale-110 shadow-lg shadow-brand/30' : 'border-white/20'"
        >
        <div
          v-if="photoUrl"
          class="w-full h-full bg-cover bg-center"
          :style="{
            backgroundImage: `url(${photoUrl})`,
            filter: f.cssFilter || 'none',
          }"
        />
        <div
          v-else
          class="w-full h-full bg-gradient-to-br from-brand/40 to-royal/40"
          :style="{ filter: f.cssFilter || 'none' }"
        />
        </div>
        
        <!-- 3D Badge -->
        <div 
          v-if="f.modelUrl" 
          class="absolute -top-1 -right-1 bg-brand text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full border border-white"
        >
          3D
        </div>
      </div>
      <!-- Label -->
      <span
        class="text-[10px] font-medium max-w-[60px] truncate"
        :class="selectedId === f.id ? 'text-brand' : 'text-text-muted'"
      >
        {{ f.name }}
      </span>
    </button>
  </div>
</template>

<style scoped>
.filter-carousel {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
.filter-carousel::-webkit-scrollbar {
  display: none;
}
</style>
