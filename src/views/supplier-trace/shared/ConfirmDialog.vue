<template>
  <el-dialog
    :model-value="modelValue"
    :title="title"
    :width="width"
    align-center
    append-to-body
    :close-on-click-modal="false"
    class="st-confirm-dialog"
    @update:model-value="onVisible"
  >
    <div class="st-cf-body">
      <div class="st-cf-icon" :class="{ danger }">!</div>
      <div class="st-cf-text"><slot /></div>
    </div>
    <template #footer>
      <el-button @click="onVisible(false)">{{ cancelText }}</el-button>
      <el-button :type="danger ? 'danger' : 'primary'" @click="onConfirm">{{ confirmText }}</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
defineOptions({ name: 'TraceConfirmDialog' })

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    title?: string
    confirmText?: string
    cancelText?: string
    danger?: boolean
    width?: string
  }>(),
  { title: '操作确认', confirmText: '确认', cancelText: '取消', danger: false, width: '480px' }
)
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'confirm'): void }>()

const onVisible = (v: boolean) => emit('update:modelValue', v)
const onConfirm = () => {
  emit('update:modelValue', false)
  emit('confirm')
}
</script>

<style scoped>
.st-cf-body {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 4px 2px;
}
.st-cf-icon {
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  border-radius: 50%;
  background: #fdf3e3;
  color: var(--el-color-warning);
  font-weight: 700;
  font-size: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.st-cf-icon.danger {
  background: #fbe9e7;
  color: var(--el-color-danger);
}
.st-cf-text {
  font-size: 13px;
  line-height: 1.75;
  color: var(--el-text-color-primary);
  padding-top: 2px;
  word-break: break-word;
}
</style>
