<template>
  <div class="st-page">
    <!-- 查询与操作 -->
    <div class="st-card st-query-card">
      <TraceBar>
        <el-button type="primary" plain :disabled="!inited || !trace.can('ledger:add')" @click="openAdd">＋ 新增录入</el-button>
        <el-button type="success" plain :disabled="!inited || !currentDef || !rows.length || !trace.can('ledger:export')" @click="exportLedger">导出当前台账</el-button>
        <el-button :disabled="!inited || !currentDef" @click="downloadTemplate">下载导入模板</el-button>
        <el-button :disabled="!inited" @click="askSwitchMode">⚙ 更换退税类型</el-button>
      </TraceBar>

      <!-- 台账标签 -->
      <div class="st-query-tabs" v-if="inited">
        <span
          v-for="l in trace.modeLedgers"
          :key="l.name"
          class="st-pill"
          :class="{ active: l.name === currentName }"
          @click="selectTab(l.name)"
        >
          {{ l.name }}
          <span v-if="kindTag(l.kind)" class="kind">{{ kindTag(l.kind) }}</span>
          <span class="count">{{ trace.ledgerRows(trace.mode, l.name).length }}</span>
        </span>
      </div>
    </div>

    <div class="st-alert warn" v-if="!inited">
      当前类型 {{ trace.mode }}（{{ trace.meta.name }}）尚未初始化台账，无法录入或查看数据。
      <button class="st-link" style="margin-left: 6px" @click="goTypeInit">前往类型初始化 →</button>
    </div>

    <template v-if="inited">
      <div class="st-card st-result-card" v-if="currentDef">
        <div class="st-card-head">
          <span class="ledger-title">{{ currentDef.name }}</span>
          <span class="st-tag" :class="kindColor(currentDef.kind)">{{ currentDef.kind }}</span>
          <span class="st-tag gray">{{ trace.mode }} 监管方式</span>
          <span class="st-card-hint">字段 {{ fields.length }} 个 · 共 {{ rows.length }} 条记录</span>
        </div>
        <div class="ledger-bar">
          <div class="ledger-meta">
            <span><i>采集频率</i>{{ currentDef.freq }}</span>
            <span><i>责任角色</i>{{ currentDef.owner }}</span>
            <span><i>台账属性</i>{{ currentDef.kind }}</span>
            <span><i>监管方式</i>{{ trace.mode }} {{ trace.meta.name }}</span>
          </div>
          <div class="ledger-req">
            <b>采集要求：</b>{{ currentDef.note }}。首字段「{{ fields[0]?.name }}」必填并作唯一性校验。
          </div>
        </div>
        <el-table :data="rows" stripe class="st-table" style="width: 100%" max-height="560">
            <el-table-column
              v-for="(f, fi) in fields"
              :key="f.name"
              :prop="'values.' + f.name"
              :label="f.name + (f.required ? ' *' : '')"
              :min-width="fi === 0 ? 150 : 118"
              show-overflow-tooltip
            >
              <template #default="{ row }">
                <span :class="fi === 0 ? 'st-strong' : ''">{{ displayVal(row.values[f.name]) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="数据来源" width="96" align="center">
              <template #default="{ row }">
                <span class="st-tag square" :class="sourceTag(row.sourceType)">{{ row.sourceType }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="collectedAt" label="采集时间" width="146" />
            <el-table-column prop="collector" label="采集人" width="120" show-overflow-tooltip />
            <el-table-column label="核验状态" width="92" align="center" fixed="right">
              <template #default="{ row }">
                <span class="st-tag" :class="auditTag(row.auditStatus)">{{ row.auditStatus }}</span>
              </template>
            </el-table-column>
            <template #empty>
              <div class="st-empty">当前台账暂无记录，点击「＋ 新增录入」按字段标准录入</div>
            </template>
          </el-table>
          <div class="table-foot">
            <span>共 {{ rows.length }} 条记录 · 字段来自当前台账字段标准（{{ fields.length }} 个字段）</span>
            <span class="st-small st-muted">数据来源：系统自动 / 手工录入 / OCR识别 / 外部导入；手工新增默认“手工录入”</span>
          </div>
        </div>
    </template>

    <!-- 新增录入弹窗 780px -->
    <el-dialog
      v-model="dialogVisible"
      :title="`新增录入 · ${currentDef?.name || ''}`"
      width="780px"
      align-center
      append-to-body
      class="st-dialog ledger-dialog"
      :close-on-click-modal="false"
      :before-close="beforeDialogClose"
    >
      <div v-if="currentDef">
        <div class="dlg-sub">
          {{ trace.mode }} {{ trace.meta.name }} · {{ currentDef.freq }} · {{ currentDef.owner }} ·
          <span class="st-tag square" :class="kindColor(currentDef.kind)">{{ currentDef.kind }}</span>
        </div>
        <div class="st-dialog-tip">以下字段按当前台账字段标准动态生成（共 {{ fields.length }} 个字段）；首字段「{{ fields[0]?.name }}」必填并自动聚焦，日期字段使用日期控件，数量/金额类字段使用数字控件。</div>

        <div class="ledger-form-wrap" @keydown.ctrl.enter.prevent="saveEntry(true)" @keyup.enter.exact="onEnterSave">
          <div class="st-form-grid">
            <div v-for="(f, i) in fields" :key="f.name" class="st-form-item">
              <label class="st-form-label">
                {{ f.name }}<span v-if="isRequired(f, i)" class="req">*</span>
              </label>
              <el-date-picker
                v-if="f.control === 'date'"
                v-model="entryForm[f.name]"
                type="date"
                value-format="YYYY-MM-DD"
                placeholder="选择日期"
                style="width: 100%"
                :disabled-date="disableFuture"
                @change="validateEntryField(f, i)"
              />
              <el-input-number
                v-else-if="f.control === 'number'"
                v-model="entryForm[f.name]"
                :min="0"
                :controls="false"
                :placeholder="'如 ' + f.example"
                style="width: 100%"
                @blur="validateEntryField(f, i)"
              />
              <el-input
                v-else
                v-model="entryForm[f.name]"
                :placeholder="'如 ' + f.example"
                :ref="(el: any) => setFieldRef(el, i)"
                @blur="validateEntryField(f, i)"
              />
              <div class="st-form-error" v-if="entryErrors[f.name]">{{ entryErrors[f.name] }}</div>
            </div>
          </div>
        </div>

        <div class="st-note-box" style="margin-top: 4px">
          <b>采集要求（只读）：</b>{{ currentDef.note }}。同日采集频率：{{ currentDef.freq }}；责任角色：{{ currentDef.owner }}。
        </div>
      </div>
      <template #footer>
        <el-button :disabled="submitting" @click="attemptClose">取消</el-button>
        <el-button class="st-btn-gold" :loading="submitting && saveContinue" :disabled="submitting" @click="saveEntry(true)">保存并继续录入</el-button>
        <el-button type="primary" :loading="submitting && !saveContinue" :disabled="submitting" @click="saveEntry(false)">保存录入</el-button>
      </template>
    </el-dialog>

    <!-- 放弃录入确认 -->
    <TraceConfirmDialog v-model="discardConfirmVisible" title="放弃当前录入内容？" confirm-text="放弃并关闭" @confirm="confirmDiscard">
      录入表单存在未保存内容，关闭后本次填写将丢失。
    </TraceConfirmDialog>

    <!-- 离开/更换类型确认 -->
    <TraceConfirmDialog v-model="leaveConfirmVisible" title="当前有未保存内容" confirm-text="继续前往" @confirm="doGoTypeInit">
      当前有未保存录入内容，切换后仍会按原类型保留。是否继续前往「类型初始化」？
    </TraceConfirmDialog>
  </div>
</template>

<script setup lang="ts">
import { ElMessage, type InputInstance } from 'element-plus'
import TraceBar from '../../shared/TraceBar.vue'
import TraceConfirmDialog from '../../shared/ConfirmDialog.vue'
import type { LedgerField } from '../../shared/ledgers'
import { useSupplierTraceStore } from '../../shared/store'
import { downloadCsv, stamp, todayText } from '../../shared/export'

defineOptions({ name: 'SupplierTraceLedger' })

const trace = useSupplierTraceStore()
const router = useRouter()

const inited = computed(() => trace.initedCurrent)
const currentName = computed(() => trace.currentLedgerName)
const currentDef = computed(() => trace.currentLedgerDef)
const rows = computed(() => (currentDef.value ? trace.ledgerRows(trace.mode, currentName.value) : []))
const fields = computed<LedgerField[]>(() => {
  const def = currentDef.value
  return def ? def.fields.filter((f) => f.enabled !== false) : []
})
const kindTag = (k: string) => (k === '该方式特有' ? '特有' : k === '路径分支' ? '分支' : k === '自定义' ? '自定义' : '')
const kindColor = (k: string) => (k === '该方式特有' ? 'gold' : k === '路径分支' ? 'red' : k === '自定义' ? 'green' : 'gray')
const sourceTag = (s: string) => (s === '系统自动' ? 'gray' : s === 'OCR识别' ? 'purple' : s === '外部导入' ? 'blue' : 'blue')
const auditTag = (s: string) => (s === '已核验' ? 'green' : s === '待核验' ? 'blue' : s === '异常' ? 'red' : 'orange')
const displayVal = (v: any) => (v === null || v === undefined || v === '' ? '—' : typeof v === 'number' ? v.toLocaleString('en-US') : String(v))

const selectTab = (name: string) => {
  trace.setCurrentLedger(name)
}

/* ---------- 新增录入 ---------- */
const dialogVisible = ref(false)
const entryForm = reactive<Record<string, any>>({})
const entryErrors = reactive<Record<string, string>>({})
const submitting = ref(false)
const saveContinue = ref(false)
const fieldRefs: Record<number, any> = {}
const setFieldRef = (el: any, i: number) => {
  if (el) fieldRefs[i] = el
}
const firstInput = ref<InputInstance | null>(null)

const isRequired = (f: LedgerField, i: number) => i === 0 || f.required
const entryDirty = computed(() => {
  if (!currentDef.value) return false
  return fields.value.some((f) => {
    const v = entryForm[f.name]
    return !(v === '' || v === null || v === undefined || v === 0)
  })
})
watch(entryDirty, (d) => {
  if (dialogVisible.value) trace.dirty = d
})

const resetForm = () => {
  Object.keys(entryForm).forEach((k) => delete entryForm[k])
  Object.keys(entryErrors).forEach((k) => delete entryErrors[k])
  fields.value.forEach((f) => {
    entryForm[f.name] = f.control === 'number' ? undefined : ''
  })
}

const openAdd = () => {
  if (!inited.value) {
    ElMessage.warning('当前类型尚未初始化台账，请先前往类型初始化')
    return
  }
  if (!trace.can('ledger:add')) {
    ElMessage.warning('当前角色无新增录入权限')
    return
  }
  if (!currentDef.value) {
    ElMessage.error('读取当前台账字段配置失败，已阻止打开录入弹窗')
    return
  }
  resetForm()
  dialogVisible.value = true
  saveContinue.value = false
  submitting.value = false
  trace.dirty = false
  nextTick(() => {
    // 聚焦首字段
    const first = fields.value[0]
    if (first) {
      const idx = 0
      const el = fieldRefs[idx]
      el?.focus?.()
      if (firstInput.value) firstInput.value.focus()
    }
  })
}

const disableFuture = (date: Date) => date.getTime() > new Date().setHours(23, 59, 59, 999)

const validateEntryField = (f: LedgerField, i: number): string => {
  const name = f.name
  const req = isRequired(f, i)
  const raw = entryForm[name]
  const empty = raw === '' || raw === null || raw === undefined
  let msg = ''
  if (req && empty) msg = '必填项，请填写'
  if (!msg && !empty) {
    if (f.control === 'date') {
      if (raw > todayText()) msg = '日期不得晚于当前日期'
    } else if (f.control === 'number') {
      const num = Number(raw)
      if (isNaN(num)) msg = '请输入有效数字'
      else if ((name.includes('数量')) && num <= 0) msg = '数量须大于 0'
      else if ((name.includes('金额') || name.includes('单价') || name.includes('货值')) && num < 0) msg = '金额不得为负'
      else if (name.includes('占比') && (num < 0 || num > 100)) msg = '占比须在 0–100 之间'
    } else if (String(raw).length > 60) {
      msg = '内容过长（不超过 60 字符）'
    }
  }
  if (msg) entryErrors[name] = msg
  else delete entryErrors[name]
  return msg
}

const allRequiredFilled = () => {
  if (!currentDef.value) return false
  let ok = true
  fields.value.forEach((f, i) => {
    if (validateEntryField(f, i)) ok = false
  })
  return ok
}

const onEnterSave = () => {
  if (!dialogVisible.value || submitting.value) return
  // 日期弹层打开时不触发
  const active = document.activeElement as HTMLElement | null
  if (active && active.closest('.el-picker__popper')) return
  saveEntry(false)
}

const saveEntry = (isContinue: boolean) => {
  if (submitting.value || !currentDef.value) return
  saveContinue.value = isContinue
  if (!allRequiredFilled()) {
    ElMessage.error('请修正表单中高亮的错误项后再保存')
    return
  }
  const first = fields.value[0]
  const docNo = String(entryForm[first.name] ?? '').trim()
  // 唯一性校验：同监管方式 + 台账下首字段不得重复
  const dup = rows.value.some((r) => String(r.values[first.name] ?? '').trim().toLowerCase() === docNo.toLowerCase())
  if (dup) {
    entryErrors[first.name] = '该编号在当前台账已存在，请核对后再保存'
    ElMessage.error('该编号在当前台账已存在，请核对后再保存')
    fieldRefs[0]?.focus?.()
    return
  }
  submitting.value = true
  try {
    const values: Record<string, any> = {}
    fields.value.forEach((f) => {
      const v = entryForm[f.name]
      values[f.name] = v === undefined || v === null ? '' : typeof v === 'string' ? v.trim() : v
    })
    trace.addLedgerRecord(currentDef.value.name, values)
    ElMessage.success(`已录入${currentDef.value.name}：${docNo}`)
    if (isContinue) {
      resetForm()
      submitting.value = false
      nextTick(() => fieldRefs[0]?.focus?.())
    } else {
      dialogVisible.value = false
      trace.dirty = false
      submitting.value = false
    }
  } catch (e: any) {
    submitting.value = false
    ElMessage.error(e?.message || '保存失败，请稍后重试')
  }
}

/* ---------- 关闭与丢弃确认 ---------- */
const discardConfirmVisible = ref(false)
let pendingClose: (() => void) | null = null
const attemptClose = () => {
  if (entryDirty.value) {
    pendingClose = () => {
      dialogVisible.value = false
    }
    discardConfirmVisible.value = true
  } else {
    dialogVisible.value = false
  }
}
const beforeDialogClose = (done: () => void) => {
  if (submitting.value) return
  if (entryDirty.value) {
    pendingClose = () => done()
    discardConfirmVisible.value = true
  } else {
    done()
  }
}
const confirmDiscard = () => {
  if (pendingClose) {
    pendingClose()
    pendingClose = null
  }
  trace.dirty = false
  resetForm()
}

/* ---------- 更换类型 / 离开 ---------- */
const leaveConfirmVisible = ref(false)
const askSwitchMode = () => {
  if (dialogVisible.value && entryDirty.value) {
    leaveConfirmVisible.value = true
  } else {
    doGoTypeInit()
  }
}
const doGoTypeInit = () => {
  dialogVisible.value = false
  trace.dirty = false
  router.push('/supplier-trace/config/type-init')
}
const goTypeInit = () => router.push('/supplier-trace/config/type-init')

watch(
  () => trace.mode,
  () => {
    dialogVisible.value = false
    trace.dirty = false
    resetForm()
  }
)

/* ---------- 导出 / 模板 ---------- */
const exportLedger = () => {
  if (!currentDef.value) return
  if (!rows.value.length) {
    ElMessage.warning('当前无记录可导出')
    return
  }
  const fieldNames = fields.value.map((f) => f.name)
  const headers = [...fieldNames, '数据来源', '采集时间', '采集人', '核验状态']
  const data = rows.value.map((r) => [...fieldNames.map((n) => displayVal(r.values[n])), r.sourceType, r.collectedAt, r.collector, r.auditStatus])
  downloadCsv(`${currentDef.value.name}_${trace.mode}_${stamp()}.csv`, headers, data)
  trace.log('导出台账', `${trace.mode} ${currentDef.value.name}`, `导出 ${rows.value.length} 条记录`)
  ElMessage.success(`已导出 ${currentDef.value.name} 共 ${rows.value.length} 条记录`)
}

const downloadTemplate = () => {
  if (!currentDef.value) return
  const fieldNames = fields.value.map((f) => f.name)
  const example = fields.value.map((f) => f.example)
  downloadCsv(`${currentDef.value.name}_导入模板.csv`, fieldNames, [example])
  ElMessage.success(`已下载 ${currentDef.value.name} 导入模板（表头 + 示例行）`)
}
</script>

<style scoped>
.ledger-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--el-text-color-primary);
}
.ledger-meta {
  display: flex;
  gap: 22px;
  flex-wrap: wrap;
  font-size: 12.5px;
  color: var(--el-text-color-regular);
}
.ledger-bar {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 16px;
}
.ledger-req {
  background: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--el-border-radius-base, 4px);
  padding: 7px 10px;
  font-size: 12.5px;
  color: var(--el-text-color-regular);
  line-height: 1.65;
}
.ledger-meta i {
  font-style: normal;
  color: var(--el-text-color-secondary);
  margin-right: 5px;
}
.table-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 9px 14px;
  border-top: 1px solid var(--el-border-color-lighter);
  font-size: 12px;
  color: var(--el-text-color-regular);
  background: var(--el-bg-color);
}
.dlg-sub {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}
</style>
