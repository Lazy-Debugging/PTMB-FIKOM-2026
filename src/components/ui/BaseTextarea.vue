<script setup>
const props = defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  rows: { type: Number, default: 3 },
  maxlength: { type: [String, Number], default: '' },
  disabled: { type: Boolean, default: false },
  error: { type: String, default: '' },
  helper: { type: String, default: '' },
  showCounter: { type: Boolean, default: false }
})

const emit = defineEmits(['update:modelValue'])

const handleInput = (e) => emit('update:modelValue', e.target.value)
</script>

<template>
  <div class="w-full">
    <label
      v-if="label"
      class="block text-xs font-medium text-text-secondary mb-1.5"
    >
      {{ label }}
    </label>
    <div class="relative">
      <textarea
        :value="modelValue"
        :placeholder="placeholder"
        :rows="rows"
        :maxlength="maxlength"
        :disabled="disabled"
        class="w-full px-4 py-3 rounded-input bg-base-surface border border-white/15 text-sm text-text-primary placeholder-text-muted transition-all duration-200 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand/20 resize-none disabled:opacity-50"
        :class="error ? 'border-warning focus:border-warning focus:ring-warning/20' : ''"
        @input="handleInput"
      ></textarea>
      <span
        v-if="showCounter && maxlength"
        class="absolute bottom-2 right-3 text-[10px] font-mono text-text-muted tabular-nums"
      >
        {{ modelValue.length }}/{{ maxlength }}
      </span>
    </div>
    <p
      v-if="error"
      class="mt-1.5 text-[11px] text-warning"
    >
      {{ error }}
    </p>
    <p
      v-else-if="helper"
      class="mt-1.5 text-[11px] text-text-muted"
    >
      {{ helper }}
    </p>
  </div>
</template>
