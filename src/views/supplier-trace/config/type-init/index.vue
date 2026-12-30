<template>
  <div class="st-page">
    <TraceBar />

    <div class="init-grid">
      <!-- 左：监管方式列表（与右侧预览等高对齐） -->
      <div class="mode-list">
        <div
          v-for="code in MODE_ORDER"
          :key="code"
          class="mode-card"
          :class="{ active: trace.preview === code, current: trace.mode === code }"
          @click="clickCard(code)"
        >
          <div class="mc-top">
            <span class="mc-code">{{ code }}</span>
            <span v-if="trace.mode === code" class="st-tag dark square">当前口径</span>
            <span v-if="trace.preview === code" class="st-tag square">预览中</span>
          </div>
          <div class="mc-name">{{ TRADE_MODES[code].name }}</div>
          <div class="mc-tax">{{ TRADE_MODES[code].taxMode }}</div>
          <div class="mc-foot">
            <span class="st-tag square" :class="trace.inited[code] ? 'green' : 'orange'">{{ trace.inited[code] ? '已初始化' : '待初始化' }}</span>
            <span class="st-small st-muted">台账 {{ trace.allLedgers(code).length }} 类 · 字段 {{ fieldCount(code) }} 个</span>
          </div>
        </div>
      </div>

      <!-- 右：预览口径与初始化选择 -->
      <div class="st-card preview-card">
        <div class="st-card-head">
          预览口径 · {{ preview.code }} {{ preview.name }}
          <span class="st-card-hint">仅预览，确认初始化后才写入全局口径</span>
        </div>
        <div class="st-card-body">
          <dl class="pv-kv">
            <dt>监管方式代码</dt>
            <dd><span class="st-mono">{{ preview.code }}</span></dd>
            <dt>初始化状态</dt>
            <dd>
              <span class="st-tag square" :class="trace.inited[preview.code] ? 'green' : 'orange'">{{ trace.inited[preview.code] ? '已初始化' : '待初始化' }}</span>
            </dd>
            <dt>监管方式名称</dt>
            <dd>{{ preview.name }}</dd>
            <dt>退税 / 免税模式</dt>
            <dd><span class="st-tag square" :class="themeTag(preview.theme)">{{ preview.taxMode }}</span></dd>
            <dt>退税方式说明</dt>
            <dd class="span3">{{ preview.refundMode }}</dd>
          </dl>

          <!-- 政策依据选择 -->
          <div class="pv-block">
            <div class="pv-block-head">
              <div class="st-section-title">
                政策依据
                <span class="pv-count">已选 {{ selPolicies.length }} / {{ preview.policyBasis.length }} 项</span>
              </div>
              <div class="pv-ops">
                <button class="st-link" :disabled="!canInit" @click="selectAllPolicies">全选</button>
                <button class="st-link" :disabled="!canInit" @click="clearPolicies">清空</button>
              </div>
            </div>
            <div class="pv-pick">
              <span
                v-for="p in preview.policyBasis"
                :key="p"
                class="pick-chip"
                :class="{ on: selPolicies.includes(p), disabled: !canInit }"
                @click="togglePolicy(p)"
              >
                <i class="pick-box">{{ selPolicies.includes(p) ? '✓' : '' }}</i>{{ p }}
              </span>
            </div>
          </div>

          <!-- 核心单证与备案要求选择 -->
          <div class="pv-block">
            <div class="pv-block-head">
              <div class="st-section-title">
                核心单证与备案要求
                <span class="pv-count">已选 {{ selDocs.length }} / {{ preview.requiredDocs.length }} 项</span>
              </div>
              <div class="pv-ops">
                <button class="st-link" :disabled="!canInit" @click="selectAllDocs">全选</button>
                <button class="st-link" :disabled="!canInit" @click="clearDocs">清空</button>
              </div>
            </div>
            <div class="pv-pick">
              <span
                v-for="d in preview.requiredDocs"
                :key="d"
                class="pick-chip"
                :class="{ on: selDocs.includes(d), disabled: !canInit }"
                @click="toggleDoc(d)"
              >
                <i class="pick-box">{{ selDocs.includes(d) ? '✓' : '' }}</i>{{ d }}
              </span>
            </div>
          </div>

          <!-- 备案台账表单选择 -->
          <div class="pv-block">
            <div class="pv-block-head">
              <div class="st-section-title">
                备案台账表单选择
                <span class="pv-count">已选 {{ selLedgers.length }} / {{ allPreviewLedgers.length }} 类 · {{ selFieldCount }} 个字段</span>
              </div>
              <div class="pv-ops">
                <button class="st-link" @click="goLedgerForm">台账表单配置 →</button>
              </div>
            </div>
            <el-select
              :model-value="selLedgerNames"
              multiple
              filterable
              collapse-tags
              collapse-tags-tooltip
              :max-collapse-tags="2"
              placeholder="请选择要初始化的台账表单"
              style="width: 100%"
              :disabled="!canInit"
              @update:model-value="onLedgerSelect"
            >
              <el-option v-for="l in allPreviewLedgers" :key="l.name" :label="l.name" :value="l.name">
                <span>{{ l.name }}</span>
                <span class="opt-meta">{{ l.kind === '自定义' ? '自定义' : '内置' }} · {{ enabledFieldCount(l) }} 字段</span>
              </el-option>
            </el-select>
            <div class="pv-select-foot">
              <div class="ledger-chips">
                <span v-for="l in selLedgers" :key="l.name" class="ledger-chip">
                  {{ l.name }}
                  <em :class="{ custom: l.kind === '自定义' }">{{ kindShort(l.kind) }}</em>
                  <b>{{ enabledFieldCount(l) }}</b>
                </span>
                <span v-if="!selLedgers.length" class="pv-empty">请至少选择 1 类台账表单后再初始化</span>
              </div>
            </div>
            <div class="pv-tip-line">
              内置台账 {{ builtinCount }} 类 + 自定义表单 {{ customCount }} 类；自定义表单在「配置 › 台账表单配置」新增表单与字段后可在此勾选，确认初始化后进入证据台账并按字段标准录入。
            </div>
          </div>

          <div class="pv-two">
            <div>
              <div class="st-section-title">免于建立 / 不适用</div>
              <ul class="pv-list">
                <li v-for="e in preview.exemptItems" :key="e">{{ e }}</li>
              </ul>
            </div>
            <div>
              <div class="st-section-title">关键管控点</div>
              <ol class="pv-list">
                <li v-for="c in preview.controlPoints" :key="c">{{ c }}</li>
              </ol>
            </div>
          </div>

          <div class="pv-action">
            <div class="st-small st-muted pv-summary">
              本次将初始化 <b>{{ selLedgers.length }}</b> 类台账（<b>{{ selFieldCount }}</b> 个字段），引用 <b>{{ selPolicies.length }}</b> 项政策依据、<b>{{ selDocs.length }}</b> 项核心单证；确认后写入全局口径并刷新全系统页面。
            </div>
            <el-button
              class="st-btn-gold"
              size="large"
              :disabled="!canInit || !selLedgers.length"
              @click="askInit"
            >
              {{ btnLabel }}
            </el-button>
          </div>
        </div>
      </div>
    </div>

    <TraceConfirmDialog v-model="confirmVisible" :title="confirmTitle" confirm-text="确认" @confirm="doInit">
      <div v-html="confirmText"></div>
    </TraceConfirmDialog>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus'
import TraceBar from '../../shared/TraceBar.vue'
import TraceConfirmDialog from '../../shared/ConfirmDialog.vue'
import { LEDGERS, type LedgerDef } from '../../shared/ledgers'
import { MODE_ORDER, TRADE_MODES } from '../../shared/data'
import { useSupplierTraceStore } from '../../shared/store'

defineOptions({ name: 'SupplierTraceTypeInit' })

const trace = useSupplierTraceStore()
const router = useRouter()

const preview = computed(() => TRADE_MODES[trace.preview] || TRADE_MODES['9810'])
const canInit = computed(() => trace.can('trade:init'))
const confirmVisible = ref(false)
const confirmTitle = ref('切换退税类型')
const confirmText = ref('')

const allPreviewLedgers = computed(() => trace.allLedgers(trace.preview))
const selPolicies = computed(() => trace.selectedPolicies(trace.preview))
const selDocs = computed(() => trace.selectedDocs(trace.preview))
const selLedgers = computed(() => trace.selectedLedgers(trace.preview))
const selLedgerNames = computed(() => selLedgers.value.map((l) => l.name))
const enabledFieldCount = (l: LedgerDef) => l.fields.filter((f) => f.enabled !== false).length
const selFieldCount = computed(() => selLedgers.value.reduce((sum, l) => sum + enabledFieldCount(l), 0))
const builtinCount = computed(() => (LEDGERS[preview.value.code] || []).length)
const customCount = computed(() => trace.customLedgers.filter((c) => c.mode === preview.value.code).length)

const fieldCount = (code: string) => trace.allLedgers(code).reduce((sum, l) => sum + enabledFieldCount(l), 0)
const kindShort = (kind: string) =>
  kind === '该方式特有' ? '特有' : kind === '路径分支' ? '分支' : kind === '自定义' ? '自定义' : '常规'
const themeTag = (theme: string) => (theme === 'green' ? 'green' : theme === 'orange' ? 'orange' : theme === 'red' ? 'red' : 'blue')

const btnLabel = computed(() => {
  const code = trace.preview
  if (code !== trace.mode) return '确认并按此类型初始化台账'
  return trace.inited[code] ? '重新按此类型初始化台账' : '确认并按此类型初始化台账'
})

const clickCard = (code: string) => {
  trace.setPreview(code)
}

/* ---------- 政策依据 / 核心单证 / 台账表单选择 ---------- */
const guardEdit = () => {
  if (!canInit.value) {
    ElMessage.warning('当前角色无配置权限，需出口企业退税专员或系统管理员')
    return false
  }
  return true
}
const togglePolicy = (name: string) => {
  if (!guardEdit()) return
  trace.togglePolicy(trace.preview, name)
}
const selectAllPolicies = () => {
  if (!guardEdit()) return
  trace.setPolicySelection(trace.preview, preview.value.policyBasis)
}
const clearPolicies = () => {
  if (!guardEdit()) return
  trace.setPolicySelection(trace.preview, [])
}
const toggleDoc = (name: string) => {
  if (!guardEdit()) return
  trace.toggleDoc(trace.preview, name)
}
const selectAllDocs = () => {
  if (!guardEdit()) return
  trace.setDocSelection(trace.preview, preview.value.requiredDocs)
}
const clearDocs = () => {
  if (!guardEdit()) return
  trace.setDocSelection(trace.preview, [])
}
const onLedgerSelect = (names: string[]) => {
  if (!guardEdit()) return
  trace.setLedgerSelection(trace.preview, names)
}
const goLedgerForm = () => {
  router.push({ path: '/supplier-trace/config/ledger-form', query: { mode: trace.preview } })
}

const askInit = () => {
  if (!canInit.value) {
    ElMessage.warning('当前角色无初始化权限，需出口企业退税专员或系统管理员')
    return
  }
  const code = trace.preview
  const meta = TRADE_MODES[code]
  const count = selLedgers.value.length
  const fields = selFieldCount.value
  if (!count) {
    ElMessage.warning('请至少选择 1 类台账表单后再初始化')
    return
  }
  const scope = `引用政策依据 ${selPolicies.value.length} 项、核心单证与备案要求 ${selDocs.value.length} 项（含自定义表单 ${customCount.value} 类）`
  if (code === trace.mode && trace.inited[code]) {
    confirmTitle.value = `重新初始化 ${code}`
    confirmText.value = `将按 <b>${code} ${meta.name}</b> 重新初始化 <b>${count}</b> 类台账（${fields} 个字段），${scope}；原类型历史录入按原类型保留。是否继续？`
  } else {
    confirmTitle.value = trace.inited[code] ? '重新初始化并切换口径' : '切换退税类型'
    const dirty = trace.dirty ? '<br/><b style="color: var(--el-color-warning)">当前有未保存内容，切换后仍会按原类型保留。是否继续？</b>' : ''
    const reinitTip = trace.inited[code]
      ? `<br/>目标类型已初始化，再次确认将按 <b>${code} ${meta.name}</b> 重新初始化并刷新系统口径。`
      : ''
    confirmText.value = `将全局口径由 <b>${trace.mode} ${TRADE_MODES[trace.mode].name}</b> 切换为 <b>${code} ${meta.name}</b>，并初始化 <b>${count}</b> 类台账（${fields} 个字段），${scope}。原类型历史台账按原类型保留，不删除、不混用。${dirty}${reinitTip}`
  }
  confirmVisible.value = true
}

const doInit = () => {
  const code = trace.preview
  const meta = TRADE_MODES[code]
  const count = selLedgers.value.length
  const fields = selFieldCount.value
  trace.activateMode(code, true)
  ElMessage.success(`已按 ${code}（${meta.name}）初始化 ${count} 类台账（${fields} 个字段），全系统口径已联动`)
}
</script>

<style scoped>
.init-grid {
  display: grid;
  grid-template-columns: 340px minmax(0, 1fr);
  gap: 12px;
  align-items: stretch;
}
.mode-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  height: 100%;
}
.mode-card {
  flex: 1 1 0;
  min-height: 92px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-light);
  border-radius: var(--el-border-radius-base, 4px);
  padding: 10px 14px;
  cursor: pointer;
  transition: all 0.18s;
  position: relative;
}
.mode-card:hover {
  border-color: var(--el-color-primary);
}
.mode-card.current:not(.active) {
  background: var(--el-fill-color-light);
}
.mode-card.active {
  border-color: var(--el-color-primary);
  box-shadow: 0 0 0 2px var(--el-color-primary-light-8);
  background: var(--el-color-primary-light-9);
}
.mc-top {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 1px;
}
.mc-code {
  font-size: 19px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  font-family: ui-monospace, Menlo, Consolas, monospace;
  margin-right: auto;
  letter-spacing: 0.5px;
  line-height: 1.3;
}
.mc-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  line-height: 1.4;
}
.mc-tax {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-top: 1px;
  line-height: 1.5;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mc-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 6px;
}
.preview-card {
  min-width: 0;
}
.pv-kv {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr) 96px minmax(0, 1fr);
  gap: 6px 10px;
  margin: 0;
  padding: 10px 12px;
  background: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--el-border-radius-base, 4px);
  font-size: 12.5px;
  line-height: 1.65;
}
.pv-kv dt {
  margin: 0;
  color: var(--el-text-color-secondary);
  white-space: nowrap;
}
.pv-kv dd {
  margin: 0;
  color: var(--el-text-color-primary);
  min-width: 0;
  word-break: break-word;
}
.pv-kv dd.span3 {
  grid-column: 2 / -1;
}
.pv-block {
  margin-top: 14px;
}
.pv-block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}
.pv-block-head .st-section-title {
  margin: 0;
}
.pv-count {
  font-size: 12px;
  font-weight: 400;
  color: var(--el-text-color-secondary);
}
.pv-ops {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}
.pv-ops .st-link:disabled {
  color: var(--el-text-color-placeholder);
  cursor: not-allowed;
  text-decoration: none;
}
.pv-pick {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.pick-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px 4px 7px;
  border: 1px solid var(--el-border-color);
  border-radius: var(--el-border-radius-base, 4px);
  background: var(--el-bg-color);
  color: var(--el-text-color-regular);
  font-size: 12.5px;
  line-height: 1.5;
  cursor: pointer;
  user-select: none;
  transition: all 0.15s;
}
.pick-chip:hover {
  border-color: var(--el-color-primary);
  color: var(--el-color-primary);
}
.pick-chip .pick-box {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  border: 1px solid var(--el-border-color-darker, var(--el-border-color));
  border-radius: 3px;
  font-size: 10px;
  font-style: normal;
  color: var(--el-color-white, #fff);
  background: var(--el-bg-color);
  line-height: 1;
}
.pick-chip.on {
  border-color: var(--el-color-primary-light-5);
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-weight: 500;
}
.pick-chip.on .pick-box {
  background: var(--el-color-primary);
  border-color: var(--el-color-primary);
}
.pick-chip.disabled {
  cursor: not-allowed;
  opacity: 0.75;
}
.pick-chip.disabled:hover {
  border-color: var(--el-border-color);
  color: var(--el-text-color-regular);
}
.pick-chip.on.disabled:hover {
  border-color: var(--el-color-primary-light-5);
  color: var(--el-color-primary);
}
.opt-meta {
  float: right;
  margin-left: 16px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.pv-select-foot {
  margin-top: 8px;
}
.ledger-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}
.ledger-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 4px;
  background: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-light);
  font-size: 12px;
  color: var(--el-text-color-primary);
}
.ledger-chip em {
  font-style: normal;
  font-size: 10.5px;
  padding: 0 4px;
  border-radius: 3px;
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
}
.ledger-chip em.custom {
  background: var(--el-color-success-light-9);
  color: var(--el-color-success);
}
.ledger-chip b {
  font-weight: 600;
  color: var(--el-text-color-secondary);
  font-size: 11px;
}
.pv-empty {
  font-size: 12.5px;
  color: var(--el-color-danger);
}
.pv-tip-line {
  margin-top: 8px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 1.6;
}
.pv-two {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 14px;
}
.pv-list {
  margin: 0;
  padding-left: 18px;
  font-size: 12.5px;
  color: var(--el-text-color-regular);
  line-height: 1.8;
}
.pv-action {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px dashed var(--el-border-color-lighter);
  flex-wrap: wrap;
}
.pv-summary {
  flex: 1 1 280px;
  line-height: 1.7;
}
.pv-summary b {
  color: var(--el-color-primary);
  font-weight: 600;
}
@media (max-width: 1024px) {
  .init-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .mode-list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    height: auto;
  }
  .mode-card {
    flex: initial;
  }
}
@media (max-width: 760px) {
  .mode-list {
    grid-template-columns: minmax(0, 1fr);
  }
  .pv-kv {
    grid-template-columns: 92px minmax(0, 1fr);
  }
  .pv-kv dd.span3 {
    grid-column: 2;
  }
  .pv-two {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
