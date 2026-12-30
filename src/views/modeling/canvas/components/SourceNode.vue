<template>
  <div
    class="m-node source-node"
    :class="[`kind-${kind}`, { 'is-selected': selected, 'level-hl': isLevelHl, 'level-dim': isLevelDim, [`exec-${execStatus}`]: !!execStatus }]"
    :style="isLevelHl ? { '--hl-color': levelHlColor } : undefined"
  >
    <Handle type="source" :position="Position.Right" id="out" :connectable="!readonly" />
    <div class="m-node-icon" :class="`kind-${kind}`">
      <Icon :icon="meta.icon" />
    </div>
    <div class="m-node-body">
      <div class="m-node-title" :title="titleAttr">{{ title }}</div>
      <div class="m-node-sub">{{ meta.label }}<span v-if="sub"> · {{ sub }}</span></div>
    </div>
    <span class="m-node-tail" :title="tailTitle">{{ colCount }}<i>列</i></span>
    <span v-if="data.__output" class="m-node-out">输出</span>
    <span v-if="execStatus" class="m-node-exec" :class="`exec-${execStatus}`">
      <i v-if="execStatus === 'running'" class="exec-spin"></i>
      <Icon v-else :icon="execStatus === 'done' ? 'ep:check' : 'ep:close'" />
      {{ execStatus === 'running' ? '执行中' : execStatus === 'done' ? '完成' : '失败' }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, ref, type Ref } from 'vue'
import { Handle, Position } from '@vue-flow/core'

defineOptions({ name: 'ModelingSourceNode' })

const props = defineProps<{
  id: string
  type?: string
  data: Record<string, any>
  selected?: boolean
}>()

const readonly = inject<Ref<boolean>>('modelingReadonly', ref(false))

/** 连线层级高亮（由画布页面 provide）：点击底部图例某一层时高亮该层节点，其余淡化 */
const levelHl = inject<any>('modelingHighlight', null)
const isLevelHl = computed(() => {
  const lv = levelHl?.level?.value
  return lv != null && (levelHl.levelOf(props.id) ?? 0) === lv
})
const isLevelDim = computed(() => levelHl?.level?.value != null && !isLevelHl.value)
const levelHlColor = computed(() => levelHl?.color?.value || 'var(--el-color-primary)')

/** 执行流程动画状态（由画布页面 provide）：running / done / error / '' */
const execState = inject<any>('modelingExec', null)
const execStatus = computed(() => {
  const es = execState
  if (!es || !es.active) return ''
  if (es.failedId === props.id) return 'error'
  if (es.runningId === props.id) return 'running'
  if (es.done && es.done[props.id]) return 'done'
  return ''
})

const kind = computed(() => props.type || props.data?.kind || 'table')

const META: Record<string, { label: string; icon: string }> = {
  table: { label: '数据表', icon: 'ep:grid' },
  excel: { label: 'Excel 注册表', icon: 'ep:document' },
  rest: { label: 'RESTful 接口', icon: 'ep:link' },
  model: { label: '已发布模型', icon: 'ep:box' }
}

const meta = computed(() => META[kind.value] || META.table)
const title = computed(() => {
  if (kind.value === 'model' && !props.data?.modelId) return '已发布模型'
  return props.data?.label || props.data?.tableName || '未命名数据源'
})
const titleAttr = computed(() => (sub.value && sub.value !== title.value ? `${title.value}（${sub.value}）` : title.value))
const sub = computed(() => {
  if (kind.value === 'table') return props.data?.tableName || ''
  if (kind.value === 'model') return props.data?.modelId ? props.data?.tableName || '' : '待选择模型'
  return props.data?.tableName || ''
})
const totalColCount = computed(() => (props.data?.columns || []).length)
// 源节点勾选字段后仅统计已选字段；未配置 selectedFields 时默认全选
const colCount = computed(() => {
  const cols = props.data?.columns || []
  const sel = props.data?.selectedFields
  return Array.isArray(sel) ? cols.filter((c: any) => sel.includes(c.name)).length : cols.length
})
const tailTitle = computed(() => {
  const sel = props.data?.selectedFields
  return Array.isArray(sel) ? `已选 ${colCount.value} / 共 ${totalColCount.value} 列` : `共 ${totalColCount.value} 列`
})
</script>

<style scoped lang="scss">
.m-node {
  position: relative;
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 196px;
  max-width: 240px;
  padding: 9px 11px;
  border-radius: 10px;
  border: 1.5px solid var(--el-border-color);
  background: var(--el-bg-color);
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
  transition: box-shadow 0.15s, border-color 0.15s, opacity 0.15s;
  font-size: 12px;
  color: var(--el-text-color-primary);
  cursor: grab;

  &:hover {
    border-color: var(--el-color-primary-light-5);
    box-shadow: 0 4px 14px rgba(37, 99, 235, 0.12);
  }

  &.is-selected {
    border-color: var(--el-color-primary);
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.14), 0 4px 14px rgba(37, 99, 235, 0.16);
  }

  /* 层级高亮：命中该层高亮描边，其余节点淡化 */
  &.level-hl {
    border-color: var(--hl-color, var(--el-color-primary)) !important;
    box-shadow: 0 0 0 3px var(--hl-color, var(--el-color-primary)), 0 8px 20px rgba(15, 23, 42, 0.16) !important;
    z-index: 6;
  }
  &.level-dim {
    opacity: 0.25;
    filter: grayscale(35%);
  }

  /* 执行流程动画：执行中脉冲高亮 / 已完成 / 失败 */
  &.exec-running {
    border-color: #f59e0b !important;
    box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.22), 0 6px 20px rgba(245, 158, 11, 0.28) !important;
    animation: sourceExecPulse 1s ease-in-out infinite;
  }
  &.exec-done {
    border-color: #10b981 !important;
    box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.18), 0 4px 12px rgba(16, 185, 129, 0.16) !important;
  }
  &.exec-error {
    border-color: #ef4444 !important;
    box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.25), 0 6px 18px rgba(239, 68, 68, 0.25) !important;
  }
}

.m-node-exec {
  position: absolute;
  top: -10px;
  left: 8px;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 17px;
  line-height: 17px;
  padding: 0 6px;
  border-radius: 9px;
  font-size: 10px;
  font-weight: 600;
  color: #fff;
  white-space: nowrap;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.18);
  pointer-events: none;

  &.exec-running {
    background: #f59e0b;
  }
  &.exec-done {
    background: #10b981;
  }
  &.exec-error {
    background: #ef4444;
  }

  .exec-spin {
    width: 8px;
    height: 8px;
    border: 1.5px solid rgba(255, 255, 255, 0.45);
    border-top-color: #fff;
    border-radius: 50%;
    animation: sourceExecSpin 0.7s linear infinite;
  }
}

@keyframes sourceExecSpin {
  to { transform: rotate(360deg); }
}

@keyframes sourceExecPulse {
  0%, 100% {
    box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.18), 0 6px 18px rgba(245, 158, 11, 0.22);
  }
  50% {
    box-shadow: 0 0 0 6px rgba(245, 158, 11, 0.28), 0 8px 24px rgba(245, 158, 11, 0.36);
  }
}

.source-node {
  border-left-width: 3px;
  border-left-color: #3b82f6;

  &.kind-excel {
    border-left-color: #10b981;
  }
  &.kind-rest {
    border-left-color: #8b5cf6;
  }
  &.kind-model {
    border-left-color: #f59e0b;
  }
}

.m-node-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: #eff6ff;
  color: #2563eb;
  font-size: 16px;
  flex-shrink: 0;

  &.kind-excel {
    background: #ecfdf5;
    color: #059669;
  }
  &.kind-rest {
    background: #f5f3ff;
    color: #7c3aed;
  }
  &.kind-model {
    background: #fffbeb;
    color: #d97706;
  }
}

.m-node-body {
  min-width: 0;
  flex: 1;
}

.m-node-title {
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.35;
}

.m-node-sub {
  margin-top: 2px;
  font-size: 10.5px;
  color: var(--el-text-color-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.m-node-tail {
  flex-shrink: 0;
  display: inline-flex;
  align-items: baseline;
  gap: 1px;
  font-size: 13px;
  font-weight: 700;
  color: #2563eb;

  i {
    font-style: normal;
    font-size: 10px;
    font-weight: 400;
    color: var(--el-text-color-secondary);
  }
}

.m-node-out {
  position: absolute;
  top: -9px;
  right: 8px;
  padding: 0 6px;
  height: 16px;
  line-height: 16px;
  border-radius: 8px;
  background: #10b981;
  color: #fff;
  font-size: 10px;
  font-weight: 600;
}

/* 连接点：12px 可见圆点，外加 28px 透明热区，避免必须精准点中小圆点才能拉出连线 */
:deep(.vue-flow__handle) {
  width: 12px;
  height: 12px;
  border: 2.5px solid #2563eb;
  background: #ffffff;
  box-shadow: 0 0 0 1px #ffffff, 0 2px 6px rgba(37, 99, 235, 0.28);
  transition: background-color 0.15s, box-shadow 0.15s, border-color 0.15s;

  &::before {
    content: '';
    position: absolute;
    left: 50%;
    top: 50%;
    width: 28px;
    height: 28px;
    transform: translate(-50%, -50%);
    border-radius: 50%;
  }

  &:hover {
    background: #2563eb;
    box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.22), 0 2px 6px rgba(37, 99, 235, 0.32);
  }
}
</style>
