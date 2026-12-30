import { defineStore } from 'pinia'
import {
  CLAIMS, DICT_ENTITIES, LAWS, MATERIALS, MODE_ORDER, RANK_CONCLUSION, RISK_DEFS,
  SAMPLE_CUSTOMS, TRADE_MODES, gradeOf, makeRawRecords, makeSuppliers, quotaOfGrade,
  weightedScore, type RawRecord, type Supplier, type RiskHit
} from './data'
import { LEDGERS, type LedgerDef, type LedgerField } from './ledgers'
import { nowText as currentNow } from './export'
import { buildReplyMaterials } from './trace'

export interface LedgerRecord {
  id: string
  values: Record<string, any>
  sourceType: string
  auditStatus: string
  collectedAt: string
  collector: string
}

/** 自定义台账表单（配置 › 台账表单配置 新增，可被初始化页台账选择勾选） */
export interface CustomLedgerForm {
  id: string
  mode: string
  name: string
  kind: string
  freq: string
  owner: string
  note: string
  fields: LedgerField[]
  createdAt: string
}

export interface AuditTask {
  supplierId: number
  stage: string
  scores: number[]
  evidence: boolean[]
  notes: string
  savedAt: string
  submitted: boolean
  weightedScore?: number
  grade?: string
  quota?: number
  conclusion?: string
}

export interface PackageState {
  customsNo: string
  mode: string
  packageNo: string
  version: string
  status: string
  generatedAt: string
  explanation: string
}

export interface LogEntry {
  id: string
  time: string
  actor: string
  action: string
  object: string
  detail: string
}

export interface CompanyState {
  version: number
  mode: string
  preview: string
  inited: Record<string, boolean>
  role: string
  currentLedger: Record<string, string>
  /** 自定义台账表单（按监管方式归属） */
  customLedgers: CustomLedgerForm[]
  /** 内置台账字段配置覆盖：`mode::台账名` → 字段列表（支持改名、启用/禁用、编辑） */
  fieldOverrides: Record<string, LedgerField[]>
  /** 初始化选择：mode → 已勾选的政策依据（未设置=全选） */
  policySelected: Record<string, string[]>
  /** 初始化选择：mode → 已勾选的核心单证与备案要求（未设置=全选） */
  docSelected: Record<string, string[]>
  /** 初始化选择：mode → 已勾选的台账表单名称（未设置=全部；内置+自定义） */
  ledgerSelected: Record<string, string[]>
  suppliers: Supplier[]
  ledgerRecords: Record<string, LedgerRecord[]>
  rawExtra: RawRecord[]
  auditTasks: Record<string, AuditTask>
  riskOverrides: Record<string, Record<string, '启用' | '停用'>>
  packages: Record<string, PackageState>
  logs: LogEntry[]
  lastReplyNo: string
  lastTraceNo: string
  dirty: boolean
}

const STORAGE_KEY = 'supplier-trace-state-v5'
const LEGACY_KEY = 'supplier-trace-state-v4'
const STATE_VERSION = 5
const DEFAULT_ROLE = '出口企业退税专员'

function ledgerKey(mode: string, ledger: string) {
  return `${mode}::${ledger}`
}

function customToDef(c: CustomLedgerForm): LedgerDef {
  return { name: c.name, kind: c.kind || '自定义', freq: c.freq, owner: c.owner, note: c.note, fields: c.fields }
}

/** 某监管方式下全部台账表单：内置（含字段配置覆盖）+ 自定义（不按初始化选择过滤） */
function allLedgersOf(state: CompanyState, mode: string): LedgerDef[] {
  const builtin = (LEDGERS[mode] || []).map((def) => {
    const ov = state.fieldOverrides?.[ledgerKey(mode, def.name)]
    return Array.isArray(ov) ? { ...def, fields: ov.map((f) => ({ ...f })) } : def
  })
  const custom = (state.customLedgers || []).filter((c) => c.mode === mode).map(customToDef)
  return [...builtin, ...custom]
}

/** 启用字段（enabled !== false） */
function activeFields(fields: LedgerField[]): LedgerField[] {
  return (fields || []).filter((f) => f.enabled !== false)
}

/** 读取某台账表单当前字段定义（自定义取自身字段；内置取覆盖或原始定义） */
function currentFieldsOf(state: CompanyState, mode: string, ledgerName: string): LedgerField[] {
  const custom = (state.customLedgers || []).find((c) => c.mode === mode && c.name === ledgerName)
  if (custom) return custom.fields.map((f) => ({ ...f }))
  const ov = state.fieldOverrides?.[ledgerKey(mode, ledgerName)]
  if (Array.isArray(ov)) return ov.map((f) => ({ ...f }))
  return ((LEDGERS[mode] || []).find((l) => l.name === ledgerName)?.fields || []).map((f) => ({ ...f }))
}

/** 字段改名时同步迁移台账已录入记录中的字段键 */
function migrateRecordFieldKey(records: Record<string, LedgerRecord[]>, key: string, oldName: string, newName: string) {
  const recs = records[key]
  if (!oldName || oldName === newName || !recs || !recs.length) return records
  return {
    ...records,
    [key]: recs.map((r) => {
      const values = { ...r.values }
      if (oldName in values) {
        values[newName] = values[oldName]
        delete values[oldName]
      }
      return { ...r, values }
    })
  }
}

/** 某监管方式下已勾选初始化、且仍存在的台账表单 */
function selectedLedgersOf(state: CompanyState, mode: string): LedgerDef[] {
  const all = allLedgersOf(state, mode)
  const sel = state.ledgerSelected?.[mode]
  return Array.isArray(sel) ? all.filter((l) => sel.includes(l.name)) : all
}

function seedLedgerRecords(): Record<string, LedgerRecord[]> {
  const result: Record<string, LedgerRecord[]> = {}
  let seq = 1
  MODE_ORDER.forEach((mode) => {
    const defs = LEDGERS[mode] || []
    defs.forEach((def, di) => {
      const rows: LedgerRecord[] = []
      for (let n = 0; n < 2; n++) {
        const values: Record<string, any> = {}
        def.fields.forEach((f, fi) => {
          let v: any = f.example
          if (n > 0) {
            if (fi === 0) v = `${f.example}-B${n + 1}`
            else if (f.control === 'number') {
              const num = parseFloat(String(f.example).replace(/[^\d.-]/g, ''))
              if (!isNaN(num)) v = Math.round(num * (1 + n * 0.08))
            }
          }
          values[f.name] = v
        })
        rows.push({
          id: `LK-${mode}-${di}-${n}-${seq++}`,
          values,
          sourceType: n === 0 ? '系统自动' : 'OCR识别',
          auditStatus: n === 0 ? '已核验' : di % 4 === 1 ? '待核验' : '已核验',
          collectedAt: `2026-03-${String(6 + (di % 8) + n).padStart(2, '0')} ${n === 0 ? '10:12' : '15:48'}`,
          collector: n === 0 ? '系统自动' : '陈静（退税专员）'
        })
      }
      result[ledgerKey(mode, def.name)] = rows
    })
  })
  return result
}

function defaultState(): CompanyState {
  return {
    version: STATE_VERSION,
    mode: '9810',
    preview: '9810',
    inited: { '9810': true, '0110': false, '9610': false, '9710': false, '1039': false, '1210': false },
    role: DEFAULT_ROLE,
    currentLedger: {},
    customLedgers: [],
    fieldOverrides: {},
    policySelected: {},
    docSelected: {},
    ledgerSelected: {},
    suppliers: makeSuppliers(),
    ledgerRecords: seedLedgerRecords(),
    rawExtra: [],
    auditTasks: {
      '3': {
        supplierId: 3,
        stage: '留痕核验',
        scores: [86, 82, 78, 84, 80, 76, 88],
        evidence: [true, true, false, true, false, true, false],
        notes: '现场核验待补充人员社保、原料发票与合规证明。',
        savedAt: '2026-10-15 16:20',
        submitted: false
      }
    },
    riskOverrides: {},
    packages: {},
    logs: [
      { id: 'LOG-init-1', time: '2026-12-15 09:10', actor: '系统', action: '初始化演示口径', object: '9810 跨境电商出口海外仓', detail: '已按 9810 初始化 7 类台账，共 40 个字段实例' }
    ],
    lastReplyNo: '',
    lastTraceNo: '',
    dirty: false
  }
}

function loadState(): CompanyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && (parsed.version === STATE_VERSION || parsed.version === 4)) {
        const base = defaultState()
        const merged = {
          ...base,
          ...parsed,
          inited: { ...base.inited, ...(parsed.inited || {}) },
          customLedgers: Array.isArray(parsed.customLedgers) ? parsed.customLedgers : [],
          fieldOverrides: parsed.fieldOverrides && typeof parsed.fieldOverrides === 'object' ? parsed.fieldOverrides : {},
          policySelected: parsed.policySelected || {},
          docSelected: parsed.docSelected || {},
          ledgerSelected: parsed.ledgerSelected || {}
        } as CompanyState
        // 已移除演示角色切换，固定为默认角色，避免历史选择导致页面只读
        merged.role = DEFAULT_ROLE
        merged.version = STATE_VERSION
        return merged
      }
    }
  } catch (e) {
    // ignore corrupt storage
  }
  return defaultState()
}

export const useSupplierTraceStore = defineStore('supplierTrace', {
  state: (): CompanyState => loadState(),
  getters: {
    meta(state): typeof TRADE_MODES[string] {
      return TRADE_MODES[state.mode] || TRADE_MODES['9810']
    },
    modeLedgers(state) {
      return selectedLedgersOf(state, state.mode)
    },
    modeCustomLedgers(state): CustomLedgerForm[] {
      return (state.customLedgers || []).filter((c) => c.mode === state.mode)
    },
    modeMaterials(state) {
      return MATERIALS[state.mode] || []
    },
    initedCurrent(state): boolean {
      return !!state.inited[state.mode]
    },
    currentLedgerName(state): string {
      const all = selectedLedgersOf(state, state.mode)
      const cur = state.currentLedger[state.mode]
      return cur && all.some((l) => l.name === cur) ? cur : (all[0]?.name ?? '')
    },
    currentLedgerDef(state) {
      const all = selectedLedgersOf(state, state.mode)
      const name = state.currentLedger[state.mode] || (all[0]?.name ?? '')
      return all.find((l) => l.name === name) || null
    },
    modeRisks(state) {
      const overrides = state.riskOverrides[state.mode] || {}
      return (RISK_DEFS[state.mode] || []).map((d) => ({
        ...d,
        status: (overrides[d.code] || '启用') as '启用' | '停用',
        hits: d.defaultHits.map((h) => ({ ...h }))
      }))
    },
    modeLaws(state) {
      return LAWS.filter((law) => law.applicable.includes('ALL') || law.applicable.includes(state.mode))
    }
  },
  actions: {
    persist() {
      try {
        const snapshot = JSON.stringify(this.$state)
        localStorage.setItem(STORAGE_KEY, snapshot)
      } catch (e) {
        // storage may be full/unavailable
      }
    },
    resetDemo() {
      const fresh = defaultState()
      this.$patch((s: CompanyState) => {
        Object.assign(s, fresh)
      })
      this.persist()
    },
    log(action: string, object: string, detail: string) {
      this.logs.unshift({
        id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        time: currentNow(),
        actor: this.role,
        action,
        object,
        detail
      })
      if (this.logs.length > 80) this.logs = this.logs.slice(0, 80)
    },
    can(action: string): boolean {
      const r = this.role
      const map: Record<string, string[]> = {
        'dashboard:view': ['税务稽查人员', '出口企业退税专员', '采购/验厂人员', '系统管理员'],
        'trade:init': ['出口企业退税专员', '系统管理员'],
        'config:edit': ['出口企业退税专员', '系统管理员'],
        'supplier:view': ['税务稽查人员', '出口企业退税专员', '采购/验厂人员', '系统管理员'],
        'supplier:edit': ['出口企业退税专员', '系统管理员'],
        'supplier:export': ['税务稽查人员', '出口企业退税专员', '系统管理员'],
        'supplier:audit': ['出口企业退税专员', '采购/验厂人员', '系统管理员'],
        'ledger:add': ['出口企业退税专员', '采购/验厂人员', '供应商（工厂）', '系统管理员'],
        'ledger:export': ['税务稽查人员', '出口企业退税专员', '采购/验厂人员', '系统管理员'],
        'trace:view': ['税务稽查人员', '出口企业退税专员', '系统管理员'],
        'reply:generate': ['税务稽查人员', '出口企业退税专员', '系统管理员'],
        'raw:view': ['税务稽查人员', '出口企业退税专员', '采购/验厂人员', '供应商（工厂）', '系统管理员'],
        'raw:export': ['税务稽查人员', '出口企业退税专员', '系统管理员'],
        'risk:view': ['税务稽查人员', '出口企业退税专员', '系统管理员'],
        'risk:toggle': ['系统管理员'],
        'dict:view': ['税务稽查人员', '出口企业退税专员', '系统管理员'],
        'law:view': ['税务稽查人员', '出口企业退税专员', '系统管理员'],
        'audit:edit': ['出口企业退税专员', '采购/验厂人员', '系统管理员'],
        'audit:export': ['税务稽查人员', '出口企业退税专员', '系统管理员']
      }
      return (map[action] || []).includes(r)
    },
    setRole(role: string) {
      this.role = role
      this.log('切换演示角色', role, `按角色重算页面与按钮权限`)
      this.persist()
    },
    setPreview(code: string) {
      this.preview = code
    },
    setCurrentLedger(name: string) {
      this.currentLedger = { ...this.currentLedger, [this.mode]: name }
      this.persist()
    },
    /* ---------- 台账表单（内置 + 自定义）与初始化选择 ---------- */
    allLedgers(mode: string): LedgerDef[] {
      return allLedgersOf(this, mode)
    },
    selectedLedgers(mode: string): LedgerDef[] {
      const sel = this.ledgerSelected[mode]
      const all = this.allLedgers(mode)
      return Array.isArray(sel) ? all.filter((l) => sel.includes(l.name)) : all
    },
    selectedPolicies(mode: string): string[] {
      const all = TRADE_MODES[mode]?.policyBasis || []
      const sel = this.policySelected[mode]
      return Array.isArray(sel) ? all.filter((p) => sel.includes(p)) : [...all]
    },
    selectedDocs(mode: string): string[] {
      const all = TRADE_MODES[mode]?.requiredDocs || []
      const sel = this.docSelected[mode]
      return Array.isArray(sel) ? all.filter((d) => sel.includes(d)) : [...all]
    },
    selectionSummary(mode: string) {
      const meta = TRADE_MODES[mode]
      const ledgers = this.selectedLedgers(mode)
      return {
        policies: this.selectedPolicies(mode).length,
        policiesTotal: (meta?.policyBasis || []).length,
        docs: this.selectedDocs(mode).length,
        docsTotal: (meta?.requiredDocs || []).length,
        ledgers: ledgers.length,
        ledgersTotal: this.allLedgers(mode).length,
        fields: ledgers.reduce((s, l) => s + activeFields(l.fields).length, 0)
      }
    },
    setPolicySelection(mode: string, names: string[]) {
      const all = TRADE_MODES[mode]?.policyBasis || []
      this.policySelected = { ...this.policySelected, [mode]: all.filter((p) => names.includes(p)) }
      this.persist()
    },
    togglePolicy(mode: string, name: string) {
      const cur = this.selectedPolicies(mode)
      const next = cur.includes(name) ? cur.filter((p) => p !== name) : [...cur, name]
      this.setPolicySelection(mode, next)
    },
    setDocSelection(mode: string, names: string[]) {
      const all = TRADE_MODES[mode]?.requiredDocs || []
      this.docSelected = { ...this.docSelected, [mode]: all.filter((d) => names.includes(d)) }
      this.persist()
    },
    toggleDoc(mode: string, name: string) {
      const cur = this.selectedDocs(mode)
      const next = cur.includes(name) ? cur.filter((d) => d !== name) : [...cur, name]
      this.setDocSelection(mode, next)
    },
    setLedgerSelection(mode: string, names: string[]) {
      const all = this.allLedgers(mode).map((l) => l.name)
      this.ledgerSelected = { ...this.ledgerSelected, [mode]: all.filter((n) => names.includes(n)) }
      this.persist()
    },
    /** 新增自定义台账表单（默认含 1 个必填主键字段），并自动进入初始化台账选择 */
    addCustomLedger(payload: {
      mode: string
      name: string
      freq: string
      owner: string
      note?: string
      firstFieldName?: string
    }): CustomLedgerForm {
      const mode = payload.mode
      if (!TRADE_MODES[mode]) throw new Error('所属监管方式无效')
      const name = (payload.name || '').trim()
      if (name.length < 2 || name.length > 30) throw new Error('表单名称须为 2–30 个字符')
      if (this.allLedgers(mode).some((l) => l.name === name)) {
        throw new Error(`当前方式已存在同名台账表单「${name}」，请更换名称`)
      }
      const freq = (payload.freq || '').trim()
      if (!freq) throw new Error('请选择采集频率')
      const owner = (payload.owner || '').trim()
      if (!owner) throw new Error('请选择责任角色')
      const first = (payload.firstFieldName || '单号').trim()
      if (first.length < 1 || first.length > 30) throw new Error('首字段（主键）名称须为 1–30 个字符')
      const form: CustomLedgerForm = {
        id: `CLF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        mode,
        name,
        kind: '自定义',
        freq,
        owner,
        note: (payload.note || '').trim() || '自定义台账表单，按业务需要在初始化页勾选后生效',
        fields: [{ name: first, control: 'text', required: true, example: '', enabled: true }],
        createdAt: currentNow()
      }
      this.customLedgers = [...this.customLedgers, form]
      const sel = this.ledgerSelected[mode]
      if (Array.isArray(sel)) {
        this.ledgerSelected = { ...this.ledgerSelected, [mode]: [...sel, name] }
      }
      this.log('新增自定义台账表单', `${mode} ${name}`, `首字段「${first}」，可在「退税类型与台账初始化」中勾选`)
      this.persist()
      return form
    },
    /** 为自定义台账表单添加或修改字段（editIndex=-1 为新增）；首字段固定必填 */
    addCustomField(ledgerId: string, field: LedgerField, editIndex = -1) {
      const form = this.customLedgers.find((c) => c.id === ledgerId)
      if (!form) throw new Error('未找到该自定义台账表单')
      const name = (field.name || '').trim()
      if (name.length < 1 || name.length > 30) throw new Error('字段名称须为 1–30 个字符')
      if (!['text', 'number', 'date'].includes(field.control)) throw new Error('控件类型无效')
      const dup = form.fields.some((f, i) => i !== editIndex && f.name === name)
      if (dup) throw new Error(`字段「${name}」已存在，请更换名称`)
      const oldName = editIndex >= 0 ? form.fields[editIndex]?.name : ''
      const isFirst = editIndex === 0 || form.fields.length === 0
      const nextField: LedgerField = {
        name,
        control: field.control,
        required: isFirst ? true : !!field.required,
        example: String(field.example ?? '').trim(),
        enabled: editIndex >= 0 && form.fields[editIndex] ? form.fields[editIndex].enabled !== false : true
      }
      const fields = [...form.fields]
      if (editIndex >= 0 && editIndex < fields.length) fields[editIndex] = nextField
      else fields.push(nextField)
      if (fields.length && !fields[0].required) fields[0] = { ...fields[0], required: true }
      this.customLedgers = this.customLedgers.map((c) => (c.id === ledgerId ? { ...c, fields } : c))
      // 字段改名时同步迁移该台账已录入记录中的字段键
      if (oldName && oldName !== name) {
        const key = ledgerKey(form.mode, form.name)
        const recs = this.ledgerRecords[key]
        if (recs && recs.length) {
          this.ledgerRecords = {
            ...this.ledgerRecords,
            [key]: recs.map((r) => {
              const values = { ...r.values }
              if (oldName in values) {
                values[name] = values[oldName]
                delete values[oldName]
              }
              return { ...r, values }
            })
          }
        }
      }
      this.log(
        editIndex >= 0 ? '修改台账表单字段' : '添加台账表单字段',
        `${form.mode} ${form.name} › ${name}`,
        `控件：${field.control === 'number' ? '数值' : field.control === 'date' ? '日期' : '文本'}，${nextField.required ? '必填' : '选填'}`
      )
      this.persist()
    },
    removeCustomField(ledgerId: string, fieldName: string) {
      const form = this.customLedgers.find((c) => c.id === ledgerId)
      if (!form) throw new Error('未找到该自定义台账表单')
      if (form.fields.length <= 1) throw new Error('自定义表单至少保留 1 个字段')
      const fields = form.fields.filter((f) => f.name !== fieldName).map((f, i) => (i === 0 ? { ...f, required: true } : f))
      this.customLedgers = this.customLedgers.map((c) => (c.id === ledgerId ? { ...c, fields } : c))
      this.log('删除台账表单字段', `${form.mode} ${form.name} › ${fieldName}`, `剩余 ${fields.length} 个字段`)
      this.persist()
    },
    /** 编辑台账表单字段（内置 / 自定义均支持）：字段名称、控件类型、是否必填、示例值；改名同步迁移历史录入 */
    updateLedgerField(mode: string, ledgerName: string, index: number, field: LedgerField) {
      const fields = currentFieldsOf(this, mode, ledgerName)
      if (index < 0 || index >= fields.length) throw new Error('未找到该台账字段')
      const prev = fields[index]
      const name = (field.name || '').trim()
      if (name.length < 1 || name.length > 30) throw new Error('字段名称须为 1–30 个字符')
      if (!['text', 'number', 'date'].includes(field.control)) throw new Error('控件类型无效')
      if (fields.some((f, i) => i !== index && f.name === name)) throw new Error(`字段「${name}」已存在，请更换名称`)
      const isFirst = index === 0
      if (isFirst && prev.enabled === false) throw new Error('首字段为主键，不可禁用')
      fields[index] = {
        name,
        control: field.control,
        required: isFirst ? true : !!field.required,
        example: String(field.example ?? '').trim(),
        enabled: isFirst ? true : prev.enabled !== false
      }
      if (isFirst) fields[0] = { ...fields[0], required: true, enabled: true }
      const custom = this.customLedgers.find((c) => c.mode === mode && c.name === ledgerName)
      if (custom) {
        this.customLedgers = this.customLedgers.map((c) => (c.id === custom.id ? { ...c, fields: fields.map((f) => ({ ...f })) } : c))
      } else {
        const key = ledgerKey(mode, ledgerName)
        this.fieldOverrides = { ...this.fieldOverrides, [key]: fields.map((f) => ({ ...f })) }
      }
      if (prev.name !== name) {
        this.ledgerRecords = migrateRecordFieldKey(this.ledgerRecords, ledgerKey(mode, ledgerName), prev.name, name)
      }
      this.log(
        '编辑台账字段',
        `${mode} ${ledgerName} › ${name}`,
        prev.name !== name
          ? `字段名称 ${prev.name} → ${name}，历史录入记录已同步字段名`
          : `控件：${field.control === 'number' ? '数值' : field.control === 'date' ? '日期' : '文本'}，${isFirst || field.required ? '必填' : '选填'}`
      )
      this.persist()
    },
    /** 启用 / 禁用台账表单字段（禁用后该字段不再展示与录入，首字段为主键不可禁用） */
    setLedgerFieldEnabled(mode: string, ledgerName: string, fieldName: string, enabled: boolean) {
      const fields = currentFieldsOf(this, mode, ledgerName)
      const idx = fields.findIndex((f) => f.name === fieldName)
      if (idx < 0) throw new Error('未找到该台账字段')
      if (idx === 0 && !enabled) throw new Error('首字段为主键，不可禁用')
      fields[idx] = { ...fields[idx], enabled: !!enabled }
      const custom = this.customLedgers.find((c) => c.mode === mode && c.name === ledgerName)
      if (custom) {
        this.customLedgers = this.customLedgers.map((c) => (c.id === custom.id ? { ...c, fields: fields.map((f) => ({ ...f })) } : c))
      } else {
        const key = ledgerKey(mode, ledgerName)
        this.fieldOverrides = { ...this.fieldOverrides, [key]: fields.map((f) => ({ ...f })) }
      }
      this.log(
        enabled ? '启用台账字段' : '禁用台账字段',
        `${mode} ${ledgerName} › ${fieldName}`,
        enabled ? '字段恢复展示与录入' : '字段已禁用，台账列表、录入表单与字段统计不再包含该字段'
      )
      this.persist()
    },
    removeCustomLedger(ledgerId: string) {
      const form = this.customLedgers.find((c) => c.id === ledgerId)
      if (!form) return
      this.customLedgers = this.customLedgers.filter((c) => c.id !== ledgerId)
      const sel = this.ledgerSelected[form.mode]
      if (Array.isArray(sel)) {
        this.ledgerSelected = { ...this.ledgerSelected, [form.mode]: sel.filter((n) => n !== form.name) }
      }
      const key = ledgerKey(form.mode, form.name)
      if (this.ledgerRecords[key]) {
        const next = { ...this.ledgerRecords }
        delete next[key]
        this.ledgerRecords = next
      }
      if (this.currentLedger[form.mode] === form.name) {
        const first = this.selectedLedgers(form.mode)[0]?.name || ''
        this.currentLedger = { ...this.currentLedger, [form.mode]: first }
      }
      this.log('删除自定义台账表单', `${form.mode} ${form.name}`, `字段 ${form.fields.length} 个，已从初始化台账选择中移除`)
      this.persist()
    },
    /** 写入全局监管方式口径；markInit=true 表示“类型初始化确认”写入初始化状态 */
    activateMode(code: string, markInit = false) {
      const from = this.mode
      this.mode = code
      this.preview = code
      if (markInit) {
        this.inited = { ...this.inited, [code]: true }
      }
      const enabled = this.selectedLedgers(code)
      const cur = this.currentLedger[code]
      if (!cur || !enabled.some((l) => l.name === cur)) {
        this.currentLedger = { ...this.currentLedger, [code]: enabled[0]?.name || '' }
      }
      const sum = this.selectionSummary(code)
      this.log(
        markInit ? '初始化台账口径' : '切换退税类型',
        `${code} ${TRADE_MODES[code]?.name || ''}`,
        `政策依据 ${sum.policies}/${sum.policiesTotal} 项、核心单证 ${sum.docs}/${sum.docsTotal} 项、台账 ${sum.ledgers}/${sum.ledgersTotal} 类（${sum.fields} 字段）；原类型 ${from} 历史录入按原类型保留`
      )
      this.persist()
    },
    ledgerRows(mode: string, ledgerName: string): LedgerRecord[] {
      return this.ledgerRecords[ledgerKey(mode, ledgerName)] || []
    },
    addLedgerRecord(ledgerName: string, values: Record<string, any>): LedgerRecord {
      const mode = this.mode
      const key = ledgerKey(mode, ledgerName)
      const now = currentNow()
      const record: LedgerRecord = {
        id: `LK-USER-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        values: { ...values },
        sourceType: '手工录入',
        auditStatus: '待核验',
        collectedAt: now,
        collector: this.role
      }
      this.ledgerRecords = { ...this.ledgerRecords, [key]: [record, ...(this.ledgerRecords[key] || [])] }
      // 联动原始数据明细：台账映射到当前口径应答材料时同步写入原始单据
      const mat = (MATERIALS[mode] || []).find((m) => m.ledgerNames.includes(ledgerName))
      if (mat) {
        const firstVal = Object.values(values)[0]
        const fields = Object.entries(values).map(([label, value]) => ({ label, value: value === null || value === undefined || value === '' ? '—' : String(value) }))
        fields.push({ label: '来源系统', value: mat.source }, { label: '采集时间', value: now }, { label: '归集方式', value: '手工录入' })
        const infoVals = Object.values(values).slice(1, 4).map((v) => String(v)).join(' · ')
        const raw: RawRecord = {
          id: `RAW-USER-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          mode,
          materialKey: mat.key,
          docNo: String(firstVal || '—'),
          source: mat.source,
          ledger: ledgerName,
          keyInfo: infoVals || `${ledgerName} 手工录入`,
          collectedAt: now,
          status: '已归集',
          check: '通过',
          settle: '手工录入',
          fields
        }
        this.rawExtra = [raw, ...this.rawExtra]
      }
      this.log('新增台账录入', `${ledgerName}：${Object.values(values)[0] ?? ''}`, `按 ${mode} 台账字段标准手工录入`)
      this.persist()
      return record
    },
    rawAll(mode: string): RawRecord[] {
      return [...this.rawExtra.filter((r) => r.mode === mode), ...makeRawRecords(mode)]
    },
    rawByMaterial(mode: string, materialKey: string): RawRecord[] {
      return this.rawAll(mode).filter((r) => r.materialKey === materialKey)
    },
    addSupplier(payload: Partial<Supplier>): Supplier {
      const maxId = this.suppliers.reduce((m, s) => Math.max(m, s.id), 0)
      const id = maxId + 1
      const supplier: Supplier = {
        id,
        name: payload.name || '',
        creditCode: payload.creditCode || '',
        category: payload.category || '',
        rank: 'C',
        capacity: Number(payload.capacity) || 0,
        evidenceRate: 0,
        quotaUsage: 0,
        status: '仅试单',
        lastAuditDate: '待背调',
        legalRep: payload.legalRep || '',
        regAddress: payload.regAddress || '',
        prodAddress: payload.prodAddress || '',
        contact: payload.contact || '',
        phone: payload.phone || '',
        taxStatus: payload.taxStatus || '待核实',
        bankName: payload.bankName || '',
        bankAccount: payload.bankAccount || '',
        mainProducts: payload.mainProducts || '',
        scores: [0, 0, 0, 0, 0, 0, 0]
      }
      this.suppliers = [supplier, ...this.suppliers]
      this.log('新增供应商', supplier.name, '保存后进入待背调状态，默认 C 级、仅试单')
      this.persist()
      return supplier
    },
    getAuditTask(supplierId: number): AuditTask | undefined {
      return this.auditTasks[String(supplierId)]
    },
    ensureAuditTask(supplierId: number): AuditTask {
      const key = String(supplierId)
      if (this.auditTasks[key]) return this.auditTasks[key]
      const sup = this.suppliers.find((s) => s.id === supplierId)
      const task: AuditTask = {
        supplierId,
        stage: '资料预审',
        scores: sup ? [...sup.scores] : [0, 0, 0, 0, 0, 0, 0],
        evidence: [false, false, false, false, false, false, false],
        notes: '',
        savedAt: currentNow(),
        submitted: false
      }
      this.auditTasks = { ...this.auditTasks, [key]: task }
      return task
    },
    saveAuditTask(task: AuditTask) {
      const payload: AuditTask = { ...task, scores: [...task.scores], evidence: [...task.evidence], savedAt: currentNow() }
      this.auditTasks = { ...this.auditTasks, [String(task.supplierId)]: payload }
      this.persist()
    },
    submitAuditTask(supplierId: number, task: AuditTask) {
      const total = weightedScore(task.scores)
      const grade = gradeOf(total)
      const quota = quotaOfGrade(grade)
      const conclusion = RANK_CONCLUSION[grade]
      const submitted: AuditTask = {
        ...task,
        scores: [...task.scores],
        evidence: [...task.evidence],
        weightedScore: total,
        grade,
        quota,
        conclusion,
        stage: '已完成',
        submitted: true,
        savedAt: currentNow()
      }
      this.auditTasks = { ...this.auditTasks, [String(supplierId)]: submitted }
      const statusMap: Record<string, string> = { A: '正常合作', B: '限量供货', C: '仅试单', D: '不予准入' }
      const sup = this.suppliers.find((s) => s.id === supplierId)
      if (sup) {
        sup.rank = grade
        sup.scores = [...task.scores]
        sup.status = statusMap[grade] || sup.status
        sup.lastAuditDate = currentNow().slice(0, 10)
        sup.quotaUsage = Math.min(sup.quotaUsage, quota)
        if (grade === 'D') sup.capacity = 0
      }
      this.log('提交背调评分', sup?.name || `供应商#${supplierId}`, `加权 ${total} 分，等级 ${grade}，建议配额 ${quota}%`)
      this.persist()
    },
    hitsOf(mode: string, code: string): RiskHit[] {
      const def = (RISK_DEFS[mode] || []).find((d) => d.code === code)
      return def ? def.defaultHits.map((h) => ({ ...h })) : []
    },
    toggleRisk(code: string) {
      const mode = this.mode
      const cur = this.riskOverrides[mode]?.[code] || '启用'
      const next: '启用' | '停用' = cur === '启用' ? '停用' : '启用'
      this.riskOverrides = {
        ...this.riskOverrides,
        [mode]: { ...(this.riskOverrides[mode] || {}), [code]: next }
      }
      const def = (RISK_DEFS[mode] || []).find((d) => d.code === code)
      this.log(`${next}风险规则`, `${code} ${def?.name || ''}`, `规则状态：${cur} → ${next}`)
      this.persist()
    },
    generatePackage(customsNo: string): PackageState {
      const mode = this.mode
      const prev = this.packages[customsNo]
      let version = 'V1.0'
      if (prev) {
        const minor = Number(prev.version.replace('V', '').split('.')[1] || '0') + 1
        version = `V1.${minor}`
      }
      const seq = String(Object.keys(this.packages).length + 1).padStart(3, '0')
      const d = currentNow().slice(0, 10).replace(/-/g, '')
      const raws = this.rawAll(mode)
      const mats = buildReplyMaterials(mode, customsNo, raws)
      const abnormal = mats.filter((m) => m.abnormal).length
      const pkg: PackageState = {
        customsNo,
        mode,
        packageNo: `RP${d}${seq}`,
        version,
        status: abnormal > 0 ? '有异常' : '已生成',
        generatedAt: currentNow(),
        explanation: prev?.explanation || ''
      }
      this.packages = { ...this.packages, [customsNo]: pkg }
      this.lastReplyNo = customsNo
      this.log('生成函调应答包', customsNo, `版本 ${version}，材料 ${mats.length} 项，异常 ${abnormal} 项`)
      this.persist()
      return pkg
    },
    saveExplanation(customsNo: string, text: string) {
      const pkg = this.packages[customsNo]
      if (pkg) {
        this.packages = { ...this.packages, [customsNo]: { ...pkg, explanation: text } }
        this.persist()
      }
    },
    archivePackage(customsNo: string) {
      const pkg = this.packages[customsNo]
      if (pkg) {
        this.packages = { ...this.packages, [customsNo]: { ...pkg, status: '已归档' } }
        this.log('归档函调应答包', customsNo, `版本 ${pkg.version} 置为只读归档`)
        this.persist()
      }
    },
    setLastTraceNo(customsNo: string) {
      this.lastTraceNo = customsNo
    },
    dictEntities() {
      return DICT_ENTITIES
    }
  }
})

export { CLAIMS, DICT_ENTITIES, LAWS, LEDGERS, MATERIALS, MODE_ORDER, RANK_CONCLUSION, RISK_DEFS, TRADE_MODES, SAMPLE_CUSTOMS, makeRawRecords, weightedScore, gradeOf, quotaOfGrade, currentNow }
