<template>
  <div
    class="m-node operator-node"
    :class="[`op-${nodeType}`, { 'is-selected': selected, 'is-binary': isBinary, 'level-hl': isLevelHl, 'level-dim': isLevelDim, [`exec-${execStatus}`]: !!execStatus }]"
    :style="isLevelHl ? { '--hl-color': levelHlColor } : undefined"
  >
    <Handle
      v-if="isBinary"
      id="in1"
      type="target"
      :position="Position.Left"
      :connectable="!readonly"
      :style="{ top: '26%' }"
    />
    <Handle
      v-if="isBinary"
      id="in2"
      type="target"
      :position="Position.Left"
      :connectable="!readonly"
      :style="{ top: '74%' }"
    />
    <Handle
      v-if="!isBinary"
      id="in"
      type="target"
      :position="Position.Left"
      :connectable="!readonly"
    />
    <div class="m-node-icon" :class="`op-${nodeType}`">
      <Icon :icon="meta.icon" />
    </div>
    <div class="m-node-body">
      <div class="m-node-title">{{ title }}</div>
      <div class="m-node-sub" :title="summary">{{ summary }}</div>
    </div>
    <span v-if="data.__output" class="m-node-out">输出</span>
    <span v-if="execStatus" class="m-node-exec" :class="`exec-${execStatus}`">
      <i v-if="execStatus === 'running'" class="exec-spin"></i>
      <Icon v-else :icon="execStatus === 'done' ? 'ep:check' : 'ep:close'" />
      {{ execStatus === 'running' ? '执行中' : execStatus === 'done' ? '完成' : '失败' }}
    </span>
    <Handle type="source" :position="Position.Right" id="out" :connectable="!readonly" />
  </div>
</template>

<script setup lang="ts">
import { computed, inject, ref, type Ref } from 'vue'
import { Handle, Position } from '@vue-flow/core'

defineOptions({ name: 'ModelingOperatorNode' })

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

export type OperatorType =
  | 'join'
  | 'filter'
  | 'project'
  | 'aggregate'
  | 'sort'
  | 'distinct'
  | 'intersect'
  | 'except'
  | 'union'
  | 'arithmetic'
  | 'date'
  | 'limit'
  | 'sql'

const META: Record<string, { label: string; icon: string; color: string; bg: string }> = {
  join: { label: '关联', icon: 'ep:connection', color: '#2563eb', bg: '#eff6ff' },
  filter: { label: '过滤', icon: 'ep:filter', color: '#dc2626', bg: '#fef2f2' },
  project: { label: '输出', icon: 'ep:view', color: '#0891b2', bg: '#ecfeff' },
  aggregate: { label: '聚合', icon: 'ep:pie-chart', color: '#d97706', bg: '#fffbeb' },
  sort: { label: '排序', icon: 'ep:sort', color: '#16a34a', bg: '#f0fdf4' },
  distinct: { label: '去重', icon: 'ep:copy-document', color: '#0d9488', bg: '#f0fdfa' },
  intersect: { label: '交集', icon: 'ep:select', color: '#7c3aed', bg: '#f5f3ff' },
  except: { label: '差集', icon: 'ep:minus', color: '#db2777', bg: '#fdf2f8' },
  union: { label: '合并', icon: 'ep:plus', color: '#4f46e5', bg: '#eef2ff' },
  arithmetic: { label: '算术', icon: 'ep:operation', color: '#ea580c', bg: '#fff7ed' },
  date: { label: '日期', icon: 'ep:calendar', color: '#0284c7', bg: '#f0f9ff' },
  limit: { label: '限制', icon: 'ep:clock', color: '#475569', bg: '#f1f5f9' },
  sql: { label: 'SQL', icon: 'ep:edit', color: '#334155', bg: '#f1f5f9' }
}

const BINARY = ['join', 'union', 'intersect', 'except']

const nodeType = computed<OperatorType>(() => (props.type || props.data?.opType || 'filter') as OperatorType)
const meta = computed(() => META[nodeType.value] || META.filter)
const title = computed(() => {
  const raw = props.data?.label || meta.value.label
  // 兼容旧画布中算子名称：投影 → 输出、JOIN → 关联
  if (nodeType.value === 'project' && raw.startsWith('投影')) return '输出' + raw.slice(2)
  if (nodeType.value === 'join' && raw.startsWith('JOIN')) return '关联' + raw.slice(4)
  return raw
})
const isBinary = computed(() => BINARY.includes(nodeType.value))

const summary = computed(() => {
  const d = props.data || {}
  switch (nodeType.value) {
    case 'join':
      return `关联 [${(d.joinType || 'INNER').toUpperCase()}]${d.conditions?.length ? ` · ${d.conditions.length} 条件` : ''}`
    case 'filter':
      return `${d.conditions?.length || 0} 个条件 · ${d.logic || 'AND'}`
    case 'project':
      return `输出(${d.fields?.length || 0} 字段)`
    case 'aggregate':
      return `聚合(${d.measures?.length || 0} 度量)`
    case 'sort':
      return `排序(${d.orders?.length || 0})`
    case 'limit':
      return `LIMIT ${d.limit ?? '—'}${d.offset ? ` OFFSET ${d.offset}` : ''}`
    case 'union':
      return d.unionAll ? 'UNION ALL（保留重复）' : 'UNION（去重）'
    case 'arithmetic':
      return d.alias ? `${d.alias} = ${d.expression || '…'}` : '新增计算列'
    case 'date':
      return d.alias ? `${d.func || 'YEAR'}(${d.field || '…'}) AS ${d.alias}` : '日期处理'
    case 'sql':
      return d.sql ? String(d.sql).replace(/\s+/g, ' ').slice(0, 20) + '…' : '自定义 SQL'
    case 'distinct':
      return '去除重复行'
    case 'intersect':
      return 'INTERSECT（按字段位置）'
    case 'except':
      return 'EXCEPT（左表减右表）'
    default:
      return ''
  }
})
</script>

<style scoped lang="scss">
.m-node {
  position: relative;
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 164px;
  max-width: 220px;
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
    animation: operatorExecPulse 1s ease-in-out infinite;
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
    animation: operatorExecSpin 0.7s linear infinite;
  }
}

@keyframes operatorExecSpin {
  to { transform: rotate(360deg); }
}

@keyframes operatorExecPulse {
  0%, 100% {
    box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.18), 0 6px 18px rgba(245, 158, 11, 0.22);
  }
  50% {
    box-shadow: 0 0 0 6px rgba(245, 158, 11, 0.28), 0 8px 24px rgba(245, 158, 11, 0.36);
  }
}

.operator-node {
  border-top: 2px solid var(--op-color, #64748b);
}

.m-node-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  font-size: 15px;
  flex-shrink: 0;
  background: var(--op-bg, #f1f5f9);
  color: var(--op-color, #475569);
}

.op-join { --op-color: #2563eb; --op-bg: #eff6ff; }
.op-filter { --op-color: #dc2626; --op-bg: #fef2f2; }
.op-project { --op-color: #0891b2; --op-bg: #ecfeff; }
.op-aggregate { --op-color: #d97706; --op-bg: #fffbeb; }
.op-sort { --op-color: #16a34a; --op-bg: #f0fdf4; }
.op-distinct { --op-color: #0d9488; --op-bg: #f0fdfa; }
.op-intersect { --op-color: #7c3aed; --op-bg: #f5f3ff; }
.op-except { --op-color: #db2777; --op-bg: #fdf2f8; }
.op-union { --op-color: #4f46e5; --op-bg: #eef2ff; }
.op-arithmetic { --op-color: #ea580c; --op-bg: #fff7ed; }
.op-date { --op-color: #0284c7; --op-bg: #f0f9ff; }
.op-limit { --op-color: #475569; --op-bg: #f1f5f9; }
.op-sql { --op-color: #334155; --op-bg: #f1f5f9; }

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

/* 连接点：12px 可见圆点，外加 28px 透明热区（二元算子两路输入热区收窄到 24px 且上下错开） */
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

.m-node.is-binary :deep(.vue-flow__handle::before) {
  width: 24px;
  height: 24px;
}
</style>
