<template>
  <div class="st-page">
    <TraceBar />

    <div class="st-head">
      <div>
        <div class="st-title">台账表单配置 <span class="st-tag gray square">配置</span></div>
        <div class="st-sub">维护各监管方式下的台账表单与字段定义：支持字段名称编辑与启用 / 禁用；内置表单不支持增删字段，可按需新增自定义台账表单与字段，保存后自动进入「退税类型与台账初始化」的备案台账表单选择。</div>
      </div>
      <div class="st-actions">
        <el-button plain @click="goInit">前往初始化页</el-button>
        <el-button type="primary" :disabled="!canEdit" @click="openCreateForm">＋ 新建自定义表单</el-button>
      </div>
    </div>

    <div class="st-alert warn" v-if="!canEdit">
      当前演示角色为「{{ trace.role }}」，仅可查看台账表单配置；新增 / 修改 / 删除需切换为「出口企业退税专员」或「系统管理员」。
    </div>

    <div class="st-filter-bar">
      <span class="st-label">监管方式</span>
      <el-select v-model="targetMode" style="width: 250px">
        <el-option v-for="code in MODE_ORDER" :key="code" :label="`${code} ${TRADE_MODES[code].name}`" :value="code" />
      </el-select>
      <span class="st-label">表单检索</span>
      <el-input v-model="keyword" clearable placeholder="按表单名称 / 用途说明检索" style="width: 220px" />
      <span class="lf-stat">内置 <b>{{ builtinCount }}</b> 类 · 自定义 <b>{{ customCount }}</b> 类</span>
      <div class="lf-bar-right">
        <el-button plain :disabled="!forms.length" @click="exportForms">导出表单结构</el-button>
      </div>
    </div>

    <div class="lf-layout">
      <!-- 左：台账表单列表 -->
      <div class="st-card lf-list-card">
        <div class="st-card-head">
          台账表单
          <span class="st-card-hint">共 {{ filteredForms.length }} 类</span>
        </div>
        <div class="lf-list">
          <div
            v-for="f in filteredForms"
            :key="f.name"
            class="lf-item"
            :class="{ active: currentName === f.name }"
            @click="selectForm(f.name)"
          >
            <div class="lf-item-top">
              <span class="lf-item-name">{{ f.name }}</span>
              <span class="st-tag square" :class="kindTag(f.kind)">{{ f.kind === '自定义' ? '自定义' : '内置' }}</span>
            </div>
            <div class="lf-item-sub">{{ kindLabel(f.kind) }} · {{ f.fields.length }} 个字段（启用 {{ enabledCount(f) }}）· {{ f.freq }}</div>
          </div>
          <div v-if="!filteredForms.length" class="st-empty">
            未找到匹配的台账表单<br />可清除检索条件，或点击右上角「＋ 新建自定义表单」扩展
          </div>
        </div>
      </div>

      <!-- 右：表单详情与字段定义 -->
      <div v-if="currentForm" class="st-card lf-detail-card">
        <div class="st-card-head">
          <span>{{ currentForm.name }}</span>
          <span class="st-tag square" :class="kindTag(currentForm.kind)">{{ currentForm.kind === '自定义' ? '自定义表单' : '内置表单' }}</span>
          <span class="st-card-hint">{{ currentForm.fields.length }} 个字段（启用 {{ enabledCount(currentForm) }}）</span>
          <div class="lf-head-ops">
            <el-button v-if="isCustom" type="primary" size="small" :disabled="!canEdit" @click="openAddField">＋ 添加字段</el-button>
            <el-button v-if="isCustom" type="danger" plain size="small" :disabled="!canEdit" @click="askRemoveForm">删除表单</el-button>
          </div>
        </div>
        <div class="st-card-body">
          <dl class="lf-meta">
            <div><dt>所属监管方式</dt><dd>{{ targetMode }} {{ TRADE_MODES[targetMode].name }}</dd></div>
            <div><dt>采集频率</dt><dd>{{ currentForm.freq }}</dd></div>
            <div><dt>责任角色</dt><dd>{{ currentForm.owner }}</dd></div>
            <div><dt>表单属性</dt><dd>{{ kindLabel(currentForm.kind) }}</dd></div>
            <div v-if="currentMeta"><dt>创建时间</dt><dd>{{ currentMeta.createdAt }}</dd></div>
            <div class="wide"><dt>用途说明</dt><dd>{{ currentForm.note }}</dd></div>
          </dl>

          <div class="st-alert info lf-alert" v-if="isCustom">
            <span>自定义表单支持字段名称编辑、启用 / 禁用以及添加、删除字段；首字段为主键字段，固定必填、唯一性校验且不可禁用。</span>
            <button class="st-link" @click="goInit">前往初始化页勾选 →</button>
          </div>
          <div class="st-alert info lf-alert" v-else>
            <span>内置台账字段依据《详细设计说明书》定义，支持字段名称编辑与启用 / 禁用（禁用字段不再展示与录入）；如需增删业务字段，请点击右上角「＋ 新建自定义表单」。</span>
          </div>

          <el-table :data="currentForm.fields" stripe class="st-table" style="width: 100%">
            <el-table-column type="index" label="序号" width="56" align="center" />
            <el-table-column label="字段名称" min-width="140">
              <template #default="{ row, $index }">
                <span :class="[$index === 0 ? 'st-strong' : '', row.enabled === false ? 'lf-off-name' : '']">{{ row.name }}</span>
                <span v-if="$index === 0" class="lf-key-tag">主键</span>
              </template>
            </el-table-column>
            <el-table-column label="控件类型" width="84" align="center">
              <template #default="{ row }">
                <span class="st-tag square" :class="ctrlTag(row.control)">{{ ctrlLabel(row.control) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="是否必填" width="84" align="center">
              <template #default="{ row, $index }">
                <span class="st-tag square" :class="$index === 0 || row.required ? 'red' : 'gray'">{{ $index === 0 || row.required ? '必填' : '选填' }}</span>
              </template>
            </el-table-column>
            <el-table-column label="示例值" min-width="104" show-overflow-tooltip>
              <template #default="{ row }">{{ row.example || '—' }}</template>
            </el-table-column>
            <el-table-column label="启用状态" width="96" align="center">
              <template #default="{ row, $index }">
                <el-switch
                  :model-value="row.enabled !== false"
                  size="small"
                  inline-prompt
                  active-text="启用"
                  inactive-text="禁用"
                  :disabled="!canEdit || $index === 0"
                  :title="$index === 0 ? '首字段为主键，不可禁用' : row.enabled === false ? '点击启用该字段' : '点击禁用该字段'"
                  @update:model-value="(v: any) => toggleField(row, $index, !!v)"
                />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="116" align="center">
              <template #default="{ row, $index }">
                <button class="st-link" :disabled="!canEdit" @click="openEditField($index)">编辑</button>
                <button
                  v-if="isCustom"
                  class="st-link lf-del"
                  :disabled="!canEdit || currentForm.fields.length <= 1"
                  :title="currentForm.fields.length <= 1 ? '自定义表单至少保留 1 个字段' : ''"
                  @click="askRemoveField(row)"
                >
                  删除
                </button>
              </template>
            </el-table-column>
            <template #empty>
              <div class="st-empty">暂无字段，点击右上角「＋ 添加字段」按业务需要配置</div>
            </template>
          </el-table>
        </div>
      </div>
      <div v-else class="st-card lf-detail-card">
        <div class="st-empty" style="padding: 48px 12px">请选择左侧台账表单查看字段定义</div>
      </div>
    </div>

    <!-- 新建自定义表单 640px -->
    <el-dialog
      v-model="formDialog.visible"
      title="新建自定义台账表单"
      width="640px"
      align-center
      append-to-body
      class="st-dialog"
      :close-on-click-modal="false"
      @closed="onFormDialogClosed"
    >
      <div class="st-dialog-tip">
        表单归属当前选择监管方式 <b>{{ targetMode }} {{ TRADE_MODES[targetMode].name }}</b>；保存后自动出现在「退税类型与台账初始化」的备案台账表单选择中，并可在证据台账页直接录入。
      </div>
      <div class="st-form-grid">
        <div class="st-form-item">
          <label class="st-form-label">表单名称<span class="req">*</span></label>
          <el-input v-model="formModel.name" maxlength="30" show-word-limit placeholder="例如：质检报告台账" @input="formError.name = ''" />
          <div class="st-form-error" v-if="formError.name">{{ formError.name }}</div>
        </div>
        <div class="st-form-item">
          <label class="st-form-label">首字段（主键）名称<span class="req">*</span></label>
          <el-input v-model="formModel.firstFieldName" maxlength="30" placeholder="默认：单号；录入时必填且唯一" @input="formError.firstFieldName = ''" />
          <div class="st-form-error" v-if="formError.firstFieldName">{{ formError.firstFieldName }}</div>
        </div>
        <div class="st-form-item">
          <label class="st-form-label">采集频率<span class="req">*</span></label>
          <el-select v-model="formModel.freq" filterable allow-create default-first-option style="width: 100%" @change="formError.freq = ''">
            <el-option v-for="o in FREQ_OPTIONS" :key="o" :label="o" :value="o" />
          </el-select>
          <div class="st-form-error" v-if="formError.freq">{{ formError.freq }}</div>
        </div>
        <div class="st-form-item">
          <label class="st-form-label">责任角色<span class="req">*</span></label>
          <el-select v-model="formModel.owner" filterable allow-create default-first-option style="width: 100%" @change="formError.owner = ''">
            <el-option v-for="o in OWNER_OPTIONS" :key="o" :label="o" :value="o" />
          </el-select>
          <div class="st-form-error" v-if="formError.owner">{{ formError.owner }}</div>
        </div>
        <div class="st-form-item full">
          <label class="st-form-label">用途说明</label>
          <el-input
            v-model="formModel.note"
            type="textarea"
            :rows="2"
            maxlength="120"
            show-word-limit
            placeholder="说明该表单的采集用途与核验要点（选填）"
          />
        </div>
      </div>
      <div class="st-note-box">表单创建后默认包含 1 个文本类型的主键字段（必填）；其余业务字段可在右侧点击「＋ 添加字段」继续补充。</div>
      <template #footer>
        <el-button @click="formDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="submitForm">保存表单</el-button>
      </template>
    </el-dialog>

    <!-- 添加 / 编辑字段 480px -->
    <el-dialog
      v-model="fieldDialog.visible"
      :title="fieldDialog.editIndex >= 0 ? '编辑字段' : '添加字段'"
      width="480px"
      align-center
      append-to-body
      class="st-dialog"
      :close-on-click-modal="false"
      @closed="onFieldDialogClosed"
    >
      <div class="st-dialog-tip">所属表单：<b>{{ currentForm?.name }}</b>（{{ targetMode }} 口径）</div>
      <div class="st-form-item">
        <label class="st-form-label">字段名称<span class="req">*</span></label>
        <el-input v-model="fieldModel.name" maxlength="30" show-word-limit placeholder="例如：检验结论" @input="fieldError.name = ''" />
        <div class="st-form-error" v-if="fieldError.name">{{ fieldError.name }}</div>
      </div>
      <div class="st-form-item">
        <label class="st-form-label">控件类型<span class="req">*</span></label>
        <el-radio-group v-model="fieldModel.control">
          <el-radio-button value="text">文本</el-radio-button>
          <el-radio-button value="number">数值</el-radio-button>
          <el-radio-button value="date">日期</el-radio-button>
        </el-radio-group>
        <div class="st-small st-muted lf-field-hint">数值用于数量 / 金额 / 占比类字段；日期字段录入时启用日期控件并校验不晚于当日。</div>
      </div>
      <div class="st-form-item">
        <label class="st-form-label">是否必填</label>
        <el-switch v-model="fieldModel.required" :disabled="fieldLockedRequired" active-text="必填" inactive-text="选填" />
        <span class="st-small st-muted lf-field-hint" style="margin-left: 10px">{{ fieldLockedRequired ? '首字段为主键，固定必填并参与唯一性校验' : '选填字段在台账录入时可留空' }}</span>
      </div>
      <div class="st-form-item">
        <label class="st-form-label">示例值</label>
        <el-input v-model="fieldModel.example" maxlength="60" :placeholder="fieldExamplePlaceholder" @input="fieldError.example = ''" />
        <div class="st-form-error" v-if="fieldError.example">{{ fieldError.example }}</div>
      </div>
      <template #footer>
        <el-button @click="fieldDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="submitField">保存字段</el-button>
      </template>
    </el-dialog>

    <TraceConfirmDialog
      v-model="confirmVisible"
      :title="confirmTitle"
      :danger="confirmDanger"
      :confirm-text="confirmConfirmText"
      @confirm="runConfirm"
    >
      <div v-html="confirmText"></div>
    </TraceConfirmDialog>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus'
import TraceBar from '../../shared/TraceBar.vue'
import TraceConfirmDialog from '../../shared/ConfirmDialog.vue'
import { LEDGERS, type LedgerDef, type LedgerField } from '../../shared/ledgers'
import { MODE_ORDER, TRADE_MODES } from '../../shared/data'
import { useSupplierTraceStore } from '../../shared/store'
import { downloadCsv, stamp } from '../../shared/export'

defineOptions({ name: 'SupplierTraceLedgerForm' })

const trace = useSupplierTraceStore()
const route = useRoute()
const router = useRouter()

const canEdit = computed(() => trace.can('config:edit'))
const queryMode = Array.isArray(route.query.mode) ? route.query.mode[0] : route.query.mode
const targetMode = ref<string>(MODE_ORDER.includes(String(queryMode || '')) ? String(queryMode) : trace.mode)
const keyword = ref('')

const forms = computed<LedgerDef[]>(() => trace.allLedgers(targetMode.value))
const builtinCount = computed(() => (LEDGERS[targetMode.value] || []).length)
const customCount = computed(() => trace.customLedgers.filter((c) => c.mode === targetMode.value).length)
const filteredForms = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return forms.value
  return forms.value.filter((f) => f.name.toLowerCase().includes(kw) || (f.note || '').toLowerCase().includes(kw))
})

const currentName = ref('')
const currentForm = computed<LedgerDef | null>(() => forms.value.find((f) => f.name === currentName.value) || null)
const currentMeta = computed(() => trace.customLedgers.find((c) => c.mode === targetMode.value && c.name === currentName.value) || null)
const isCustom = computed(() => currentForm.value?.kind === '自定义')

watch(
  forms,
  (list) => {
    if (!list.some((f) => f.name === currentName.value)) currentName.value = list[0]?.name || ''
  },
  { immediate: true }
)
watch(targetMode, () => {
  keyword.value = ''
})

const kindLabel = (k: string) =>
  k === '该方式特有' ? '该方式特有' : k === '路径分支' ? '路径分支' : k === '自定义' ? '自定义表单' : '常规台账'
const kindTag = (k: string) => (k === '该方式特有' ? 'gold' : k === '路径分支' ? 'purple' : k === '自定义' ? 'green' : 'gray')
const ctrlLabel = (c: string) => (c === 'number' ? '数值' : c === 'date' ? '日期' : '文本')
const ctrlTag = (c: string) => (c === 'number' ? 'blue' : c === 'date' ? 'purple' : 'gray')
const enabledCount = (f: LedgerDef) => (f?.fields || []).filter((x) => x.enabled !== false).length

/** 启用 / 禁用字段（禁用后该字段不参与台账展示、录入与字段统计） */
const toggleField = (row: LedgerField, idx: number, enabled: boolean) => {
  if (!canEdit.value) {
    ElMessage.warning('当前角色无配置权限，需出口企业退税专员或系统管理员')
    return
  }
  if (!currentForm.value) return
  if (idx === 0 && !enabled) {
    ElMessage.warning('首字段为主键，不可禁用')
    return
  }
  try {
    trace.setLedgerFieldEnabled(targetMode.value, currentForm.value.name, row.name, enabled)
    ElMessage.success(enabled ? `已启用字段「${row.name}」，台账展示与录入恢复该字段` : `已禁用字段「${row.name}」，台账展示与录入不再包含该字段`)
  } catch (e: any) {
    ElMessage.error(e?.message || '操作失败，请稍后重试')
  }
}

const selectForm = (name: string) => {
  currentName.value = name
}
const goInit = () => {
  router.push({ path: '/supplier-trace/config/type-init' })
}

/* ---------- 导出表单结构 ---------- */
const exportForms = () => {
  const rows: string[][] = []
  forms.value.forEach((f) => {
    f.fields.forEach((fd, i) => {
      rows.push([
        f.name,
        f.kind === '自定义' ? '自定义' : '内置',
        f.freq,
        f.owner,
        String(i + 1),
        fd.name,
        ctrlLabel(fd.control),
        i === 0 || fd.required ? '必填' : '选填',
        fd.example || ''
      ])
    })
  })
  downloadCsv(
    `台账表单结构_${targetMode.value}_${stamp()}.csv`,
    ['表单名称', '表单属性', '采集频率', '责任角色', '序号', '字段名称', '控件类型', '是否必填', '示例值'],
    rows
  )
  ElMessage.success(`已导出 ${targetMode.value} 口径 ${forms.value.length} 类台账表单（${rows.length} 个字段）`)
}

/* ---------- 新建自定义表单 ---------- */
const FREQ_OPTIONS = ['每批次', '每票', '每车', '每月', '每季', '每年', '销售后15日内']
const OWNER_OPTIONS = ['出口企业', '退税专员', '工厂填报', '采购或物流', '供应商（工厂）', '品控/验厂人员']

const formDialog = reactive({ visible: false })
const formModel = reactive({ name: '', firstFieldName: '单号', freq: '每批次', owner: '出口企业', note: '' })
const formError = reactive<Record<string, string>>({ name: '', firstFieldName: '', freq: '', owner: '' })

const resetFormModel = () => {
  formModel.name = ''
  formModel.firstFieldName = '单号'
  formModel.freq = '每批次'
  formModel.owner = '出口企业'
  formModel.note = ''
  Object.keys(formError).forEach((k) => (formError[k] = ''))
}
const openCreateForm = () => {
  if (!canEdit.value) {
    ElMessage.warning('当前角色无配置权限，需出口企业退税专员或系统管理员')
    return
  }
  resetFormModel()
  formDialog.visible = true
}
const onFormDialogClosed = () => {
  resetFormModel()
}
const submitForm = () => {
  let ok = true
  const nm = formModel.name.trim()
  const ff = formModel.firstFieldName.trim()
  if (nm.length < 2 || nm.length > 30) {
    formError.name = '表单名称须为 2–30 个字符'
    ok = false
  } else if (forms.value.some((f) => f.name === nm)) {
    formError.name = `当前方式已存在同名台账表单「${nm}」，请更换名称`
    ok = false
  }
  if (ff.length < 1 || ff.length > 30) {
    formError.firstFieldName = '首字段名称须为 1–30 个字符'
    ok = false
  }
  if (!formModel.freq) {
    formError.freq = '请选择采集频率'
    ok = false
  }
  if (!formModel.owner) {
    formError.owner = '请选择责任角色'
    ok = false
  }
  if (!ok) {
    ElMessage.error('请修正表单中标注的错误项')
    return
  }
  try {
    const created = trace.addCustomLedger({
      mode: targetMode.value,
      name: nm,
      freq: formModel.freq,
      owner: formModel.owner,
      note: formModel.note,
      firstFieldName: ff
    })
    formDialog.visible = false
    currentName.value = created.name
    ElMessage.success(`已新建自定义表单「${created.name}」，可在右侧继续添加字段`)
  } catch (e: any) {
    ElMessage.error(e?.message || '保存失败，请稍后重试')
  }
}

/* ---------- 添加 / 编辑字段 ---------- */
const fieldDialog = reactive({ visible: false, editIndex: -1 })
const fieldModel = reactive<{ name: string; control: LedgerField['control']; required: boolean; example: string }>({
  name: '',
  control: 'text',
  required: false,
  example: ''
})
const fieldError = reactive<Record<string, string>>({ name: '', example: '' })
const fieldLockedRequired = computed(() => fieldDialog.editIndex === 0 || (currentForm.value?.fields.length ?? 0) === 0)
const fieldExamplePlaceholder = computed(() =>
  fieldModel.control === 'date' ? '例如：2026-03-15' : fieldModel.control === 'number' ? '例如：1200' : '例如：检验合格'
)

const openAddField = () => {
  if (!canEdit.value) {
    ElMessage.warning('当前角色无配置权限，需出口企业退税专员或系统管理员')
    return
  }
  if (!currentForm.value) return
  if (!isCustom.value || !currentMeta.value) {
    ElMessage.warning('内置台账表单字段只读，请先新建自定义表单后再添加字段')
    return
  }
  fieldDialog.editIndex = -1
  fieldModel.name = ''
  fieldModel.control = 'text'
  fieldModel.required = currentForm.value.fields.length === 0
  fieldModel.example = ''
  fieldError.name = ''
  fieldError.example = ''
  fieldDialog.visible = true
}
const openEditField = (idx: number) => {
  if (!canEdit.value) {
    ElMessage.warning('当前角色无配置权限，需出口企业退税专员或系统管理员')
    return
  }
  if (!currentForm.value) return
  const f = currentForm.value.fields[idx]
  if (!f) return
  fieldDialog.editIndex = idx
  fieldModel.name = f.name
  fieldModel.control = f.control
  fieldModel.required = !!f.required
  fieldModel.example = f.example || ''
  fieldError.name = ''
  fieldError.example = ''
  fieldDialog.visible = true
}
const onFieldDialogClosed = () => {
  fieldDialog.editIndex = -1
}
const submitField = () => {
  if (!currentForm.value) return
  const nm = fieldModel.name.trim()
  const ex = fieldModel.example.trim()
  let ok = true
  if (nm.length < 1 || nm.length > 30) {
    fieldError.name = '字段名称须为 1–30 个字符'
    ok = false
  } else if (currentForm.value.fields.some((f, i) => i !== fieldDialog.editIndex && f.name === nm)) {
    fieldError.name = `字段「${nm}」已存在，请更换名称`
    ok = false
  }
  if (ex) {
    if (fieldModel.control === 'number' && !/^-?\d+(\.\d+)?%?$/.test(ex.replace(/,/g, ''))) {
      fieldError.example = '数值字段的示例值应为数字（可带 % 或千分位）'
      ok = false
    } else if (fieldModel.control === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(ex)) {
      fieldError.example = '日期字段的示例值格式应为 YYYY-MM-DD'
      ok = false
    }
  }
  if (!ok) {
    ElMessage.error('请修正表单中标注的错误项')
    return
  }
  const editing = fieldDialog.editIndex >= 0
  if (!editing && (!isCustom.value || !currentMeta.value)) {
    ElMessage.warning('内置台账表单不支持新增字段，请先新建自定义表单')
    return
  }
  try {
    const oldName = editing ? currentForm.value.fields[fieldDialog.editIndex]?.name : ''
    if (editing) {
      trace.updateLedgerField(targetMode.value, currentForm.value.name, fieldDialog.editIndex, {
        name: nm,
        control: fieldModel.control,
        required: fieldLockedRequired.value ? true : fieldModel.required,
        example: ex
      })
    } else {
      trace.addCustomField(
        currentMeta.value!.id,
        {
          name: nm,
          control: fieldModel.control,
          required: fieldLockedRequired.value ? true : fieldModel.required,
          example: ex
        },
        -1
      )
    }
    fieldDialog.visible = false
    ElMessage.success(
      editing
        ? oldName && oldName !== nm
          ? `已修改字段「${oldName}」→「${nm}」，历史录入记录已同步字段名`
          : `已保存字段「${nm}」修改`
        : `已为「${currentForm.value.name}」添加字段「${nm}」，初始化页可直接勾选该表单`
    )
  } catch (e: any) {
    ElMessage.error(e?.message || '保存失败，请稍后重试')
  }
}

/* ---------- 删除确认 ---------- */
const confirmVisible = ref(false)
const confirmTitle = ref('')
const confirmText = ref('')
const confirmConfirmText = ref('确认')
const confirmDanger = ref(false)
let pendingAction: (() => void) | null = null

const askRemoveField = (row: LedgerField) => {
  if (!canEdit.value) {
    ElMessage.warning('当前角色无配置权限，需出口企业退税专员或系统管理员')
    return
  }
  if (!currentForm.value || !currentMeta.value) return
  if (currentForm.value.fields.length <= 1) {
    ElMessage.warning('自定义表单至少保留 1 个字段')
    return
  }
  const id = currentMeta.value.id
  const formName = currentForm.value.name
  confirmTitle.value = '删除字段'
  confirmText.value = `确认从「<b>${formName}</b>」删除字段 <b>「${row.name}」</b>？<br/>删除后已录入该字段的数据将不再展示，且不可恢复。`
  confirmConfirmText.value = '确认删除'
  confirmDanger.value = true
  pendingAction = () => {
    trace.removeCustomField(id, row.name)
    ElMessage.success(`已删除字段「${row.name}」`)
  }
  confirmVisible.value = true
}

const askRemoveForm = () => {
  if (!canEdit.value) {
    ElMessage.warning('当前角色无配置权限，需出口企业退税专员或系统管理员')
    return
  }
  if (!currentForm.value || !currentMeta.value) return
  const id = currentMeta.value.id
  const formName = currentForm.value.name
  const fieldCount = currentForm.value.fields.length
  confirmTitle.value = '删除自定义表单'
  confirmText.value = `确认删除自定义台账表单 <b>「${formName}」</b>（${fieldCount} 个字段）？<br/>删除后该表单及其已录入记录将不可恢复，并从「退税类型与台账初始化」的台账选择中同步移除。`
  confirmConfirmText.value = '确认删除'
  confirmDanger.value = true
  pendingAction = () => {
    trace.removeCustomLedger(id)
    ElMessage.success(`已删除自定义表单「${formName}」`)
  }
  confirmVisible.value = true
}

const runConfirm = () => {
  const act = pendingAction
  pendingAction = null
  act?.()
}

watch(
  () => trace.role,
  () => {
    confirmVisible.value = false
    fieldDialog.visible = false
    formDialog.visible = false
  }
)
</script>

<style scoped>
.lf-stat {
  margin-left: auto;
  font-size: 12.5px;
  color: var(--el-text-color-secondary);
  white-space: nowrap;
}
.lf-stat b {
  color: var(--el-color-primary);
  font-weight: 600;
  margin: 0 2px;
}
.lf-bar-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
.lf-layout {
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}
.lf-layout > .st-card {
  margin-top: 0 !important;
  min-width: 0;
}
.lf-list {
  max-height: 640px;
  overflow: auto;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.lf-item {
  padding: 9px 10px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--el-border-radius-base, 4px);
  cursor: pointer;
  transition: all 0.15s;
  background: var(--el-bg-color);
}
.lf-item:hover {
  border-color: var(--el-color-primary);
}
.lf-item.active {
  border-color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
}
.lf-item-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.lf-item-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.lf-item-sub {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-top: 3px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.lf-head-ops {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.lf-meta {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 18px;
  margin: 0 0 12px;
  padding: 10px 12px;
  background: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--el-border-radius-base, 4px);
  font-size: 12.5px;
  line-height: 1.65;
}
.lf-meta > div {
  display: flex;
  gap: 8px;
  min-width: 0;
}
.lf-meta > div.wide {
  grid-column: 1 / -1;
}
.lf-meta dt {
  color: var(--el-text-color-secondary);
  flex: 0 0 84px;
  margin: 0;
  white-space: nowrap;
}
.lf-meta dd {
  margin: 0;
  color: var(--el-text-color-primary);
  word-break: break-word;
  min-width: 0;
}
.lf-alert {
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.lf-alert .st-link {
  margin-left: auto;
  white-space: nowrap;
}
.lf-key-tag {
  margin-left: 6px;
  font-size: 10.5px;
  padding: 0 4px;
  border-radius: 3px;
  background: var(--el-color-danger-light-9);
  color: var(--el-color-danger);
  line-height: 17px;
  display: inline-block;
}
.lf-del {
  margin-left: 10px;
  color: var(--el-color-danger);
}
.lf-off-name {
  color: var(--el-text-color-placeholder);
  text-decoration: line-through;
}
.lf-del:disabled {
  color: var(--el-text-color-placeholder);
  cursor: not-allowed;
  text-decoration: none;
}
.lf-field-hint {
  margin-top: 4px;
  line-height: 1.55;
}
@media (max-width: 1024px) {
  .lf-layout {
    grid-template-columns: minmax(0, 1fr);
  }
  .lf-list {
    max-height: 280px;
  }
  .lf-stat {
    margin-left: 0;
  }
}
@media (max-width: 760px) {
  .lf-meta {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
