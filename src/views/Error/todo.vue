<template>
  <!--
    统一「待建设」占位页。
    用途：菜单已完成信息架构设计、但功能尚未开发时，避免路由组件缺失告警，
    同时把「建设中」的状态明确告知使用者。
  -->
  <div class="todo-page">
    <div class="todo-page__card">
      <div class="todo-page__icon">
        <el-icon :size="34"><Tools /></el-icon>
      </div>
      <h2 class="todo-page__title">{{ pageTitle }}</h2>
      <p class="todo-page__desc">
        该功能已完成菜单规划，页面正在建设中，后续版本将开放使用。
      </p>
      <div class="todo-page__meta">
        <span class="todo-page__badge">建设中</span>
        <span class="todo-page__path">{{ route.path }}</span>
      </div>
      <div class="todo-page__actions">
        <el-button type="primary" plain @click="goBack">返回上一页</el-button>
        <el-button @click="goHome">回到首页</el-button>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { Tools } from '@element-plus/icons-vue'

defineOptions({ name: 'ErrorTodo' })

const route = useRoute()
const { push, back } = useRouter()

/**
 * 标题优先取菜单名（meta.title），兜底取最后一级路由路径，
 * 保证占位页在任何菜单下都能自解释。
 */
const pageTitle = computed(() => {
  const title = (route.meta?.title as string) || ''
  if (title) {
    return title
  }
  const segments = route.path.split('/').filter(Boolean)
  return segments.length ? segments[segments.length - 1] : '功能建设中'
})

const goBack = () => back()
const goHome = () => push('/')
</script>

<style lang="scss" scoped>
.todo-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 200px);
  padding: 24px;

  &__card {
    width: 100%;
    max-width: 520px;
    padding: 40px 32px;
    text-align: center;
    background: var(--el-bg-color);
    border: 1px dashed var(--el-border-color);
    border-radius: 12px;
  }

  &__icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 72px;
    height: 72px;
    margin-bottom: 16px;
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    border-radius: 50%;
  }

  &__title {
    margin: 0 0 8px;
    font-size: 20px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  &__desc {
    margin: 0 0 20px;
    font-size: 14px;
    line-height: 1.7;
    color: var(--el-text-color-regular);
  }

  &__meta {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: center;
    margin-bottom: 24px;
  }

  &__badge {
    padding: 2px 8px;
    font-size: 12px;
    color: var(--el-color-warning);
    background: var(--el-color-warning-light-9);
    border-radius: 4px;
  }

  &__path {
    font-family: var(--el-font-family-mono, monospace);
    font-size: 12px;
    color: var(--el-text-color-placeholder);
  }

  &__actions {
    display: flex;
    gap: 12px;
    justify-content: center;
  }
}
</style>
