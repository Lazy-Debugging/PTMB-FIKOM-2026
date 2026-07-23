<script setup>
const props = defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  type: { type: String, default: 'text' },
  disabled: { type: Boolean, default: false },
  error: { type: String, default: '' },
  helper: { type: String, default: '' },
  icon: { type: Object, default: null },
  inputmode: { type: String, default: '' },
  maxlength: { type: [String, Number], default: '' },
  autocomplete: { type: String, default: '' }
})

const emit = defineEmits(['update:modelValue', 'focus', 'blur', 'keyup'])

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
      <component
        :is="icon"
        v-if="icon"
        class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none"
      />
      <input
        :value="modelValue"
        :type="type"
        :placeholder="placeholder"
        :disabled="disabled"
        :inputmode="inputmode"
        :maxlength="maxlength"
        :autocomplete="autocomplete"
        class="w-full h-12 px-4 rounded-input bg-base-surface border border-white/15 text-sm text-text-primary placeholder-text-muted transition-all duration-200 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand/20 disabled:opacity-50"
        :class="[
          error ? 'border-warning focus:border-warning focus:ring-warning/20' : '',
          icon ? 'pl-10' : ''
        ]"
        @input="handleInput"
        @focus="emit('focus', $event)"
        @blur="emit('blur', $event)"
        @keyup="emit('keyup', $event)"
      />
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
