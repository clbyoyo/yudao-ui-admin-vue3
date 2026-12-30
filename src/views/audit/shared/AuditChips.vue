<template>
  <div class="audit-chips">
    <span
      v-for="it in options"
      :key="it.value"
      class="audit-chip"
      :class="{ active: modelValue === it.value }"
      @click="emit('update:modelValue', it.value)"
    >
      {{ it.label }}
      <span v-if="it.count !== undefined" class="cnt">({{ it.count }})</span>
    </span>
    <slot />
  </div>
</template>

<script setup lang="ts">
export interface ChipOption {
  label: string
  value: string
  count?: number
}

defineProps<{
  options: ChipOption[]
  modelValue: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', v: string): void
}>()
</script>
