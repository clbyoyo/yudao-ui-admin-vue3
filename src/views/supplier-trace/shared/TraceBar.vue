<template>
  <div class="trace-bar">
    <div class="tb-left">
      <span class="tb-label">退税类型</span>
      <el-select
        :model-value="trace.mode"
        size="small"
        class="tb-mode-select"
        :disabled="!canSwitch"
        :title="canSwitch ? (allowAllModes ? '台账表单配置可选全部监管方式' : '仅可切换至已初始化的监管方式') : '当前角色无切换权限（需出口企业退税专员或系统管理员）'"
        @update:model-value="requestSwitch"
      >
        <el-option v-for="code in modeOptions" :key="code" :label="`${code} ${TRADE_MODES[code].name}`" :value="code">
          <span class="tb-opt-code">{{ code }}</span>
          <span>{{ TRADE_MODES[code].name }}</span>
          <span v-if="trace.inited[code]" class="tb-opt-inited">已初始化</span>
        </el-option>
      </el-select>
      <span class="tb-badge" :class="trace.initedCurrent ? 'ok' : 'warn'">{{ trace.initedCurrent ? '已初始化' : '未初始化' }}</span>
      <span v-if="!canSwitch" class="tb-hint">当前角色无切换权限</span>
      <span v-else class="tb-hint">{{ allowAllModes ? '配置模式：可选全部监管方式' : '仅可选择已初始化的监管方式' }}</span>
    </div>

    <div v-if="$slots.default" class="tb-right">
      <slot />
    </div>

    <TraceConfirmDialog v-model="confirmVisible" :title="confirmTitle" confirm-text="确认切换" @confirm="doSwitch">
      <div>{{ confirmText }}</div>
    </TraceConfirmDialog>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus'
import { TRADE_MODES, MODE_ORDER } from './data'
import { useSupplierTraceStore } from './store'
import TraceConfirmDialog from './ConfirmDialog.vue'

defineOptions({ name: 'TraceBar' })

const trace = useSupplierTraceStore()
const route = useRoute()
/** 仅「台账表单配置」页可选全部监管方式；其余页面仅可选已初始化类型（当前类型始终保留） */
const allowAllModes = computed(() => String(route.path || '').includes('/supplier-trace/config/ledger-form'))
const modeOptions = computed(() => {
  if (allowAllModes.value) return MODE_ORDER
  return MODE_ORDER.filter((code) => trace.inited[code] || code === trace.mode)
})
const canSwitch = computed(() => trace.can('trade:init'))
const confirmVisible = ref(false)
const pendingCode = ref('')
const confirmTitle = ref('切换退税类型')
const confirmText = ref('')

const requestSwitch = (code: string) => {
  if (!code || code === trace.mode) return
  if (!canSwitch.value) {
    ElMessage.warning('当前角色无切换权限，需出口企业退税专员或系统管理员')
    return
  }
  const fromMeta = TRADE_MODES[trace.mode]
  const toMeta = TRADE_MODES[code]
  pendingCode.value = code
  const isReinit = !!trace.inited[code]
  confirmTitle.value = isReinit ? '重新初始化并切换口径' : '切换退税类型'
  const dirtyTip = trace.dirty ? '<br/><b style="color:#d97a1a">当前有未保存内容，切换后仍会按原类型保留。是否继续？</b>' : ''
  const initTip = trace.inited[code]
    ? `<br/>目标类型已初始化，再次确认将按 <b>${code} ${toMeta.name}</b> 重新初始化并刷新系统口径。`
    : `<br/><span style="color:#606c7a">目标类型尚未初始化台账，切换后请前往「类型初始化」完成台账初始化。</span>`
  confirmText.value = `当前口径：${trace.mode} ${fromMeta.name}；目标口径：${code} ${toMeta.name}。切换后驾驶舱、证据台账、应答包、风控模型与法规将按目标类型联动；历史台账按原类型保留，不删除。${dirtyTip}${initTip}`
  confirmVisible.value = true
}

const doSwitch = () => {
  const code = pendingCode.value
  if (!code) return
  trace.activateMode(code, !!trace.inited[code])
  if (trace.inited[code]) {
    ElMessage.success(`已切换至 ${code}（${TRADE_MODES[code].name}），全系统口径已联动`)
  } else {
    ElMessage.warning(`已切换至 ${code}（${TRADE_MODES[code].name}），该类型尚未初始化台账`)
  }
}
</script>

<style scoped>
.trace-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 8px 14px;
  margin-bottom: 12px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-light);
  border-radius: var(--el-border-radius-base, 4px);
  font-size: 13px;
  color: var(--el-text-color-regular);
}
.tb-left,
.tb-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.tb-right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
  margin-left: auto;
}
.tb-right :deep(.el-button + .el-button) {
  margin-left: 0;
}
.tb-label {
  color: var(--el-text-color-secondary);
  font-size: 12.5px;
  white-space: nowrap;
}
.tb-mode-select {
  width: 250px;
}
.tb-role-select {
  width: 156px;
}
.tb-opt-code {
  font-family: ui-monospace, Menlo, monospace;
  color: var(--el-color-primary);
  font-weight: 600;
  margin-right: 6px;
}
.tb-opt-inited {
  float: right;
  color: var(--el-color-success);
  font-size: 11px;
}
.tb-badge {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border-radius: var(--el-border-radius-base, 4px);
  font-size: 12px;
  border: 1px solid transparent;
}
.tb-badge.ok {
  background: var(--el-color-success-light-9);
  color: var(--el-color-success);
  border-color: var(--el-color-success-light-8);
}
.tb-badge.warn {
  background: var(--el-color-warning-light-9);
  color: var(--el-color-warning);
  border-color: var(--el-color-warning-light-8);
}
.tb-hint {
  color: var(--el-text-color-placeholder);
  font-size: 12px;
}
.tb-clock {
  color: var(--el-text-color-secondary);
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
  padding-left: 8px;
  border-left: 1px solid var(--el-border-color-lighter);
}
</style>

<style>
/* ===== 供应商溯源 · 共享样式（对齐系统 Element Plus 视觉规范，适配明暗主题） ===== */
.st-page {
  position: relative;
  padding: 0;
  color: var(--el-text-color-primary);
  font-size: 13px;
  line-height: 1.6;
  background: transparent;
  min-height: auto;
}
.st-page *,
.st-page *::before,
.st-page *::after {
  box-sizing: border-box;
}
.st-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.st-head > :first-child {
  flex: 1 1 320px;
  min-width: 0;
}
.st-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  line-height: 1.4;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.st-sub {
  margin-top: 4px;
  color: var(--el-text-color-secondary);
  font-size: 12.5px;
  max-width: 100%;
}
.st-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  flex-shrink: 0;
  max-width: 100%;
}
.st-card {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-light);
  border-radius: var(--el-border-radius-base, 4px);
}
.st-card + .st-card {
  margin-top: 12px;
}
.st-card-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  border-bottom: 1px solid var(--el-border-color-lighter);
}
.st-card-hint {
  margin-left: auto;
  font-weight: 400;
  font-size: 12.5px;
  color: var(--el-text-color-secondary);
}
.st-card-body {
  padding: 14px 16px;
}
.st-card-pad {
  padding: 14px 16px;
}
.st-muted {
  color: var(--el-text-color-secondary);
}
.st-small {
  font-size: 12px;
}
.st-mono {
  font-family: ui-monospace, Menlo, Consolas, monospace;
  font-size: 12px;
  letter-spacing: 0.2px;
}
.st-strong {
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.st-btn-gold.el-button {
  --el-button-bg-color: var(--el-color-primary);
  --el-button-border-color: var(--el-color-primary);
  --el-button-text-color: #ffffff;
  --el-button-hover-bg-color: var(--el-color-primary-light-3);
  --el-button-hover-border-color: var(--el-color-primary-light-3);
  --el-button-hover-text-color: #ffffff;
  --el-button-active-bg-color: var(--el-color-primary-dark-2);
  --el-button-active-border-color: var(--el-color-primary-dark-2);
  --el-button-disabled-bg-color: var(--el-color-primary-light-5);
  --el-button-disabled-border-color: var(--el-color-primary-light-5);
  --el-button-disabled-text-color: #ffffff;
  font-weight: 500;
}
.st-link {
  color: var(--el-color-primary);
  cursor: pointer;
  font-size: 12.5px;
  background: none;
  border: none;
  padding: 0;
  font-family: inherit;
}
.st-link:hover {
  color: var(--el-color-primary-light-3);
  text-decoration: underline;
}
.st-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 8px;
  border-radius: var(--el-border-radius-base, 4px);
  font-size: 12px;
  line-height: 20px;
  border: 1px solid transparent;
  white-space: nowrap;
}
.st-tag.blue {
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  border-color: var(--el-color-primary-light-8);
}
.st-tag.green {
  background: var(--el-color-success-light-9);
  color: var(--el-color-success);
  border-color: var(--el-color-success-light-8);
}
.st-tag.orange {
  background: var(--el-color-warning-light-9);
  color: var(--el-color-warning);
  border-color: var(--el-color-warning-light-8);
}
.st-tag.red {
  background: var(--el-color-danger-light-9);
  color: var(--el-color-danger);
  border-color: var(--el-color-danger-light-8);
}
.st-tag.gray {
  background: var(--el-color-info-light-9);
  color: var(--el-color-info);
  border-color: var(--el-color-info-light-8);
}
.st-tag.purple {
  background: color-mix(in srgb, #722ed1 10%, var(--el-bg-color));
  color: #722ed1;
  border-color: color-mix(in srgb, #722ed1 25%, var(--el-bg-color));
}
.st-tag.gold {
  background: var(--el-color-warning-light-9);
  color: var(--el-color-warning-dark-2, var(--el-color-warning));
  border-color: var(--el-color-warning-light-8);
}
.st-tag.dark {
  background: var(--el-text-color-primary);
  color: var(--el-bg-color);
  border-color: var(--el-text-color-primary);
}
.st-tag.square {
  border-radius: var(--el-border-radius-base, 4px);
}
/* ===== 标准列表页布局：查询卡（顶栏 + 筛选 + 操作） + 结果卡（统计 + 表格 + 分页） ===== */
.st-query-card {
  padding: 0;
  overflow: hidden;
  margin-bottom: 12px;
}
.st-query-card > .trace-bar {
  margin: 0;
  padding: 10px 16px;
  background: transparent;
  border: 0;
  border-bottom: 1px dashed var(--el-border-color-lighter);
  border-radius: 0;
}
.st-query-tabs {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding: 12px 16px 0;
}
.st-query-card > .trace-bar:last-child {
  border-bottom: 0;
}
.st-query-tabs:last-child {
  padding-bottom: 12px;
}
.st-query-form.el-form--inline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  column-gap: 18px;
  row-gap: 10px;
  padding: 12px 16px;
}
.st-query-form.el-form--inline .el-form-item {
  margin: 0;
}
.st-query-form.el-form--inline .el-form-item__label {
  color: var(--el-text-color-regular);
  font-size: 13px;
  font-weight: 400;
  padding-right: 6px;
}
.st-query-btns {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.st-query-form .st-query-btns.el-form-item {
  margin-right: 0;
}
.st-query-btns .el-button + .el-button {
  margin-left: 0;
}
.st-query-tip {
  margin-left: auto;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  white-space: nowrap;
}
.st-result-card {
  overflow: hidden;
}
.st-result-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 14px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  font-size: 12.5px;
  color: var(--el-text-color-secondary);
}
.st-result-tip {
  margin-left: auto;
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}
.st-stats {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 10px;
  font-size: 12.5px;
  color: var(--el-text-color-secondary);
}
.st-stat {
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
  white-space: nowrap;
}
.st-stat b {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  font-variant-numeric: tabular-nums;
}
.st-stat.green b { color: var(--el-color-success); }
.st-stat.red b { color: var(--el-color-danger); }
.st-stat.orange b { color: var(--el-color-warning-dark-2, var(--el-color-warning)); }
.st-stat.blue b { color: var(--el-color-primary); }
.st-stats .sep {
  display: inline-block;
  width: 1px;
  height: 10px;
  background: var(--el-border-color);
}
.st-result-card > .el-table.st-table {
  border-top: 1px solid var(--el-border-color-lighter);
}
.st-result-card > .st-card-head + .el-table.st-table,
.st-result-card > .st-result-toolbar + .el-table.st-table {
  border-top: 0;
}
.st-result-card .st-alert {
  margin: 10px 16px 0;
  margin-bottom: 0;
}
.st-card-note {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  padding: 8px 16px 10px;
  border-top: 1px dashed var(--el-border-color-lighter);
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 1.7;
  background: var(--el-fill-color-lighter);
}
.st-card-note b {
  color: var(--el-text-color-regular);
  font-weight: 600;
}
.st-filter-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 12px 16px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-light);
  border-radius: var(--el-border-radius-base, 4px);
  margin-bottom: 12px;
}
.st-filter-bar .st-label,
.st-label {
  color: var(--el-text-color-regular);
  font-size: 13px;
  white-space: nowrap;
}
.st-alert {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 12px;
  border-radius: var(--el-border-radius-base, 4px);
  font-size: 12.5px;
  line-height: 1.6;
  margin-bottom: 12px;
  border: 1px solid transparent;
}
.st-alert.info {
  background: var(--el-color-primary-light-9);
  border-color: var(--el-color-primary-light-8);
  color: var(--el-color-primary);
}
.st-alert.warn {
  background: var(--el-color-warning-light-9);
  border-color: var(--el-color-warning-light-8);
  color: var(--el-color-warning-dark-2, var(--el-color-warning));
}
.st-alert.red {
  background: var(--el-color-danger-light-9);
  border-color: var(--el-color-danger-light-8);
  color: var(--el-color-danger);
}
.st-alert.green {
  background: var(--el-color-success-light-9);
  border-color: var(--el-color-success-light-8);
  color: var(--el-color-success);
}
.st-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 12px;
}
.st-metric {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-light);
  border-radius: var(--el-border-radius-base, 4px);
  padding: 14px 16px;
  position: relative;
  overflow: hidden;
}
.st-metric::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background: var(--el-color-primary);
}
.st-metric.gold::before {
  background: var(--el-color-primary);
}
.st-metric.green::before {
  background: var(--el-color-success);
}
.st-metric.red::before {
  background: var(--el-color-danger);
}
.st-metric .m-label {
  font-size: 12.5px;
  color: var(--el-text-color-secondary);
  display: flex;
  align-items: center;
  gap: 6px;
}
.st-metric .m-value {
  margin-top: 4px;
  font-size: 26px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
}
.st-metric .m-value small {
  font-size: 13px;
  font-weight: 400;
  color: var(--el-text-color-secondary);
  margin-left: 3px;
}
.st-metric .m-foot {
  margin-top: 3px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.st-grid {
  display: grid;
  gap: 12px;
  align-items: start;
}
.st-grid.c2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.st-grid.c3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.st-grid.c2-13 {
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
}
.st-grid.c2-31 {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr);
}
.st-kv {
  display: grid;
  grid-template-columns: 122px minmax(0, 1fr);
  gap: 7px 10px;
  font-size: 12.5px;
}
.st-kv dt {
  color: var(--el-text-color-secondary);
  margin: 0;
  white-space: nowrap;
}
.st-kv dd {
  margin: 0;
  color: var(--el-text-color-primary);
  word-break: break-word;
}
.st-section-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  margin: 0 0 8px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.st-section-title::before {
  content: '';
  display: inline-block;
  width: 3px;
  height: 13px;
  background: var(--el-color-primary);
  border-radius: 2px;
}
.st-pill-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.st-pill {
  cursor: pointer;
  padding: 4px 12px;
  border-radius: var(--el-border-radius-base, 4px);
  border: 1px solid var(--el-border-color);
  background: var(--el-bg-color);
  font-size: 12.5px;
  color: var(--el-text-color-regular);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: all 0.15s;
  user-select: none;
  line-height: 1.6;
}
.st-pill:hover {
  border-color: var(--el-color-primary);
  color: var(--el-color-primary);
}
.st-pill.active {
  background: var(--el-color-primary);
  border-color: var(--el-color-primary);
  color: #ffffff;
  font-weight: 500;
}
.st-pill .count {
  font-size: 11px;
  opacity: 0.8;
  font-variant-numeric: tabular-nums;
}
.st-pill .kind {
  font-size: 10.5px;
  padding: 0 5px;
  border-radius: 3px;
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  line-height: 17px;
}
.st-pill.active .kind {
  background: rgba(255, 255, 255, 0.22);
  color: #ffffff;
}
.st-progress {
  height: 6px;
  border-radius: 3px;
  background: var(--el-fill-color);
  overflow: hidden;
  min-width: 60px;
}
.st-progress > i {
  display: block;
  height: 100%;
  border-radius: 3px;
  background: var(--el-color-primary);
  transition: width 0.25s;
}
.st-progress.green > i {
  background: var(--el-color-success);
}
.st-progress.orange > i {
  background: var(--el-color-warning);
}
.st-progress.red > i {
  background: var(--el-color-danger);
}
.st-empty {
  text-align: center;
  color: var(--el-text-color-placeholder);
  padding: 26px 10px;
  font-size: 13px;
}
.st-drawer-head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding-right: 20px;
}
.st-drawer-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  line-height: 1.4;
}
.st-divider {
  height: 1px;
  background: var(--el-border-color-lighter);
  margin: 12px 0;
}
.st-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px 16px;
}
.st-form-item {
  margin-bottom: 12px;
}
.st-form-item.full {
  grid-column: 1 / -1;
}
.st-form-label {
  display: block;
  font-size: 13px;
  color: var(--el-text-color-regular);
  margin-bottom: 4px;
  line-height: 1.5;
}
.st-form-label .req {
  color: var(--el-color-danger);
  margin-left: 2px;
}
.st-form-error {
  color: var(--el-color-danger);
  font-size: 12px;
  margin-top: 3px;
  line-height: 1.4;
}
.st-table.el-table {
  --el-table-border-color: var(--el-border-color-lighter);
  --el-table-row-hover-bg-color: var(--el-fill-color-light);
  border-radius: 0;
  overflow: hidden;
  font-size: 13px;
}
.st-table.el-table .el-table__header-wrapper th.el-table__cell {
  background: var(--el-table-header-bg-color, var(--el-fill-color-light)) !important;
  color: var(--el-table-header-text-color, var(--el-text-color-secondary)) !important;
  font-weight: 600;
  font-size: 12.5px;
  height: 40px;
  border-bottom: 1px solid var(--el-table-border-color, var(--el-border-color-lighter));
}
.st-table.el-table .el-table__body td.el-table__cell {
  padding: 7px 0;
  vertical-align: middle;
}
.st-table.el-table .el-table__body tr.el-table__row--striped td.el-table__cell {
  background: var(--el-fill-color-lighter, var(--el-fill-color-light));
}
.st-table.el-table .el-table__body tr:hover > td.el-table__cell {
  background: var(--el-table-row-hover-bg-color, var(--el-fill-color-light)) !important;
}
.st-table.el-table .el-table__empty-block {
  min-height: 120px;
}
.st-table-wrap {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-light);
  border-radius: var(--el-border-radius-base, 4px);
  padding: 0;
  overflow: hidden;
}
.st-table-wrap .st-table.el-table {
  border-radius: 0;
}
.st-drawer .el-drawer__body {
  padding: 18px 20px;
}
.st-dialog .el-dialog__body {
  padding-top: 10px;
}
.st-dialog-tip {
  background: var(--el-color-primary-light-9);
  border: 1px solid var(--el-color-primary-light-8);
  color: var(--el-color-primary);
  padding: 8px 10px;
  border-radius: var(--el-border-radius-base, 4px);
  font-size: 12.5px;
  margin-bottom: 12px;
  line-height: 1.6;
}
.st-note-box {
  background: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--el-border-radius-base, 4px);
  padding: 8px 10px;
  font-size: 12.5px;
  color: var(--el-text-color-regular);
  line-height: 1.65;
}
.st-score-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.st-score-row .el-input-number {
  width: 96px;
}
.st-score-row .el-slider {
  flex: 1;
}
.st-code-box {
  background: var(--el-fill-color-light);
  border: 1px dashed var(--el-border-color);
  border-radius: var(--el-border-radius-base, 4px);
  padding: 8px 10px;
  font-family: ui-monospace, Menlo, Consolas, monospace;
  font-size: 12px;
  color: var(--el-text-color-regular);
  word-break: break-all;
  line-height: 1.7;
}
@media (max-width: 1200px) {
  .st-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .st-grid.c2-13,
  .st-grid.c2-31,
  .st-grid.c2,
  .st-grid.c3 { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 760px) {
  .st-form-grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
