<template>
  <el-dialog
    :model-value="modelValue"
    title="数据授权"
    width="1000px"
    top="4vh"
    append-to-body
    destroy-on-close
    class="data-auth-dialog"
    @update:model-value="onDialogVisible"
  >
    <div class="da-head">
      <div class="da-role">
        <span class="da-role-label">当前角色：</span>
        <b>{{ roleName || '—' }}</b>
        <span class="da-stats">
          表级授权 <b>{{ tableLevelCount }}</b> 项
          <span class="sep">·</span>
          行级授权 <b>{{ rowLevelCount }}</b> 项
        </span>
      </div>
      <el-input
        v-model="keyword"
        class="da-search"
        placeholder="筛选表名 / 备注 / 数据源 / Excel / 模型"
        clearable
      >
        <template #prefix>
          <Icon icon="ep:search" />
        </template>
      </el-input>
    </div>

    <el-tabs v-model="activeTab" class="da-tabs">
      <!-- 表级授权 -->
      <el-tab-pane name="table">
        <template #label>
          <span class="da-tab-label">
            <Icon icon="ep:grid" class="mr-4px" />表级授权
            <el-tag size="small" effect="plain" class="da-tab-tag">{{ tableLevelCount }}</el-tag>
          </span>
        </template>
        <div class="da-tip">
          勾选即授予该角色访问权限（不限制数据行）；勾选数据源会级联勾选其下全部数据表。「行级授权」中配置的统一条件会自动应用到此处已勾选的表 / Excel 注册表 / 已发布模型。
        </div>
        <div class="da-tree-wrap">
          <el-tree-v2
            ref="tableTreeRef"
            :data="tableTreeData"
            :props="treeProps"
            :height="330"
            :item-size="32"
            :indent="16"
            :default-expanded-keys="defaultExpanded"
            :filter-method="filterNode"
            :expand-on-click-node="false"
            :check-on-click-leaf="false"
            empty-text="暂无可授权资源"
            show-checkbox
            @check="onTableCheck"
          >
            <template #default="{ data }">
              <div class="da-node" :class="{ 'is-group': data.group }">
                <template v-if="data.group">
                  <Icon :icon="data.icon" class="node-icon" />
                  <span class="group-label">{{ data.label }}</span>
                  <span class="muted small">{{ data.meta }}</span>
                </template>
                <template v-else>
                  <span class="node-label" :class="{ mono: data.mono }" :title="data.label">{{ data.label }}</span>
                  <span v-if="data.badge" class="ds-badge">{{ data.badge }}</span>
                  <span v-if="data.meta" class="muted small node-meta">{{ data.meta }}</span>
                  <span
                    v-if="rowFilterable(data) && baseChecked.has(data.id) && (ruleEffective || rules[data.id])"
                    class="row-tag"
                  >行级 {{ ruleEffective ? effectiveCondCount : condCount(rules[data.id]) }} 条</span>
                </template>
              </div>
            </template>
          </el-tree-v2>
        </div>
      </el-tab-pane>

      <!-- 行级授权：统一配置一份条件，应用到所有已选表 -->
      <el-tab-pane name="row">
        <template #label>
          <span class="da-tab-label">
            <Icon icon="ep:filter" class="mr-4px" />行级授权
            <el-tag size="small" effect="plain" type="warning" class="da-tab-tag">{{ rowLevelCount }}</el-tag>
          </span>
        </template>
        <div class="da-tip">
          在下方统一配置<b>一份行级条件</b>，确定后对「表级授权」中已勾选的<b>全部表 / Excel 注册表 / 已发布模型</b>同时生效：该角色查询时自动追加
          <code>WHERE</code> 条件（模型在输出结果上过滤），只返回符合条件的行；不配置条件则保留表级授权（不限行）。
        </div>

        <div class="da-rule-box">
          <div class="da-rule-row">
            <span class="da-rule-label">条件关系</span>
            <div class="da-rule-ctrl">
              <el-radio-group v-model="sharedRule.logic" size="small">
                <el-radio-button value="AND">并且（AND）</el-radio-button>
                <el-radio-button value="OR">或者（OR）</el-radio-button>
              </el-radio-group>
              <span class="hint">同一角色内多个条件之间的组合方式</span>
            </div>
          </div>

          <div class="da-rule-row">
            <span class="da-rule-label">过滤条件</span>
            <div class="da-rule-ctrl">
              <div class="da-conds">
                <div v-if="!sharedRule.conditions.length" class="da-empty">
                  暂无条件：点击下方「添加条件」；不添加任何条件即表示不对所选表做行级限制
                </div>
                <div v-for="(c, idx) in sharedRule.conditions" :key="idx" class="da-cond-row">
                  <el-select
                    v-model="c.field"
                    filterable
                    allow-create
                    default-first-option
                    placeholder="选择/输入字段"
                    class="c-field"
                    @change="onFieldChange(c)"
                  >
                    <el-option v-for="col in rowFieldOptions" :key="col.name" :label="col.name" :value="col.name">
                      <span class="opt-name">{{ col.name }}</span>
                      <span class="opt-meta">{{ col.typeName }}</span>
                      <span v-if="col.remark" class="opt-comment">{{ col.remark }}</span>
                    </el-option>
                  </el-select>
                  <el-select v-model="c.op" class="c-op" @change="onOpChange(c)">
                    <el-option v-for="op in opOptions" :key="op.value" :label="op.label" :value="op.value" />
                  </el-select>
                  <el-input
                    v-if="needValue(c.op)"
                    v-model="c.value"
                    class="c-value"
                    :placeholder="valuePlaceholder(c.op)"
                    clearable
                    @focus="activeIdx = idx"
                  />
                  <span v-else class="c-novalue">无需取值</span>
                  <el-button link type="danger" class="c-del" @click="removeCond(idx)">
                    <Icon icon="ep:delete" />
                  </el-button>
                </div>
              </div>
              <div class="da-cond-actions">
                <el-button type="primary" plain size="small" @click="addCond">
                  <Icon icon="ep:plus" class="mr-4px" />添加条件
                </el-button>
                <span class="hint">值支持变量：</span>
                <el-button
                  v-for="v in variableOptions"
                  :key="v.key"
                  size="small"
                  class="da-var-btn"
                  @click="appendVar(v.key)"
                >{{ v.label }}</el-button>
              </div>
            </div>
          </div>

          <div class="da-rule-row">
            <span class="da-rule-label">条件预览</span>
            <div class="da-rule-ctrl">
              <div class="da-preview">
                <code v-if="ruleExpressionText">{{ ruleExpressionText }}</code>
                <span v-else class="muted">未配置条件（所选表按表级授权，不限行）</span>
              </div>
              <div v-if="ruleMixed" class="mix-warn">
                原有各表的行级条件不一致，确定后将统一为当前条件。
              </div>
            </div>
          </div>
        </div>

        <div class="da-scope">
          <div class="da-scope-head">
            <span class="scope-title">
              <Icon icon="ep:list" class="mr-4px" />统一生效范围 <b>{{ selectedRowNodes.length }}</b> 项
            </span>
            <span class="muted small scope-hint">{{ scopeHintText }}</span>
          </div>
          <div class="da-scope-list">
            <el-tree-v2
              ref="rowTreeRef"
              :data="selectedRowNodes"
              :props="treeProps"
              :height="170"
              :item-size="30"
              :indent="10"
              :filter-method="filterNode"
              :expand-on-click-node="false"
              empty-text="请先在「表级授权」中勾选需要授权的表 / Excel 注册表 / 已发布模型"
            >
              <template #default="{ data }">
                <div class="da-node">
                  <span class="node-label" :class="{ mono: data.mono }" :title="data.label">{{ data.label }}</span>
                  <span v-if="data.meta" class="muted small node-meta">{{ data.meta }}</span>
                  <span v-if="ruleEffective" class="row-tag">统一行级：{{ effectiveCondCount }} 条</span>
                  <span v-else class="scope-tag">表级（不限行）</span>
                </div>
              </template>
            </el-tree-v2>
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>

    <template #footer>
      <div class="da-footer">
        <span class="muted small">确定后回填到资源权限树，仍需点击页面「保存（覆盖式整批替换）」才会落库。</span>
        <div class="da-footer-btns">
          <el-button @click="close">取 消</el-button>
          <el-button type="primary" :disabled="readonly" @click="confirm">确 定</el-button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { ModelingApi } from '@/api/modeling'

defineOptions({ name: 'ModelingDataAuthDialog' })

/** 支持配置行级条件的资源类型 */
const ROW_RULE_TYPES = ['table', 'excel', 'model']
const rowFilterable = (node: any) => ROW_RULE_TYPES.includes(node?.resourceType)

interface Cond {
  field: string
  op: string
  value: string
}

const props = defineProps<{
  modelValue: boolean
  /** 与资源权限页一致的树数据（节点 id 相同） */
  treeData: any[]
  /** 当前树已勾选的节点 id */
  checkedIds?: string[]
  /** 当前行级规则：节点 id -> 规则 JSON */
  rowRules?: Record<string, string>
  roleName?: string
  readonly?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'confirm', payload: { checkedIds: string[]; rowRules: Record<string, string> }): void
}>()

const activeTab = ref<'table' | 'row'>('table')
const keyword = ref('')
const tableTreeRef = ref<any>()
const rowTreeRef = ref<any>()

/** 已授权节点 id 集合（表级勾选结果） */
const baseChecked = ref<Set<string>>(new Set())
/** 打开弹窗时已有的行级规则：节点 id -> 规则 JSON（用于回显与判断原条件是否一致） */
const rules = ref<Record<string, string>>({})

const treeProps = { value: 'id', label: 'label', children: 'children', disabled: 'disabled' }
const defaultExpanded = ['group:datasource', 'group:excel', 'group:rest', 'group:model']

const tableTreeData = computed(() => props.treeData || [])

/** 行级生效范围：把「表级授权」已勾选的资源展开为扁平的 表 / Excel / 模型 列表（不显示数据源分组） */
const selectedRowNodes = computed(() => {
  const bc = baseChecked.value
  const out: any[] = []
  const seen = new Set<string>()
  for (const g of props.treeData || []) {
    if (g.id === 'group:datasource') {
      for (const ds of g.children || []) {
        const dsChecked = bc.has(ds.id)
        for (const t of ds.children || []) {
          if (!rowFilterable(t) || seen.has(t.id)) continue
          if (bc.has(t.id) || dsChecked) {
            out.push({ ...t })
            seen.add(t.id)
          }
        }
      }
    } else {
      for (const c of g.children || []) {
        if (!rowFilterable(c) || seen.has(c.id)) continue
        if (bc.has(c.id)) {
          out.push({ ...c })
          seen.add(c.id)
        }
      }
    }
  }
  return out
})

/** 节点索引：id -> 节点（用于统计表级授权项数） */
const nodeMap = computed(() => {
  const map = new Map<string, any>()
  const walk = (list: any[]) => {
    for (const n of list || []) {
      map.set(n.id, n)
      if (n.children?.length) walk(n.children)
    }
  }
  walk(props.treeData || [])
  return map
})

const dsKeyOfTable = (node: any) => {
  const key = String(node?.resourceKey || '')
  const idx = key.indexOf(':')
  return idx >= 0 ? key.slice(0, idx) : key
}

/* ------------------------------ 统一行级条件 ------------------------------ */
const sharedRule = reactive<{ logic: 'AND' | 'OR'; conditions: Cond[] }>({
  logic: 'AND',
  conditions: []
})
/** 已有多张表的行级条件不一致 */
const ruleMixed = ref(false)

const opOptions = [
  { label: '等于 (=)', value: '=' },
  { label: '不等于 (!=)', value: '!=' },
  { label: '大于 (>)', value: '>' },
  { label: '大于等于 (>=)', value: '>=' },
  { label: '小于 (<)', value: '<' },
  { label: '小于等于 (<=)', value: '<=' },
  { label: '包含 (LIKE)', value: 'LIKE' },
  { label: '不包含 (NOT LIKE)', value: 'NOT LIKE' },
  { label: '在列表中 (IN)', value: 'IN' },
  { label: '不在列表中 (NOT IN)', value: 'NOT IN' },
  { label: '介于 (BETWEEN)', value: 'BETWEEN' },
  { label: '为空 (IS NULL)', value: 'IS NULL' },
  { label: '不为空 (IS NOT NULL)', value: 'IS NOT NULL' }
]

const variableOptions = [
  { key: 'userId', label: '${userId} 用户编号' },
  { key: 'deptId', label: '${deptId} 部门编号' },
  { key: 'username', label: '${username} 账号' },
  { key: 'nickname', label: '${nickname} 昵称' },
  { key: 'tenantId', label: '${tenantId} 租户编号' }
]

const needValue = (op: string) => op !== 'IS NULL' && op !== 'IS NOT NULL'

const valuePlaceholder = (op: string) => {
  if (op === 'IN' || op === 'NOT IN') return '多个值用英文逗号分隔，如：1001,1002'
  if (op === 'BETWEEN') return '起始值,结束值，如：2026-01-01,2026-12-31'
  if (op === 'LIKE' || op === 'NOT LIKE') return '如：%关键字%'
  return '输入取值，或点击下方变量插入'
}

const activeIdx = ref(0)

const resetSharedRule = () => {
  sharedRule.logic = 'AND'
  sharedRule.conditions.splice(0)
  ruleMixed.value = false
}

const addCond = () => {
  sharedRule.conditions.push({ field: '', op: '=', value: '' })
  activeIdx.value = sharedRule.conditions.length - 1
}

const removeCond = (idx: number) => {
  sharedRule.conditions.splice(idx, 1)
  activeIdx.value = Math.max(0, Math.min(activeIdx.value, sharedRule.conditions.length - 1))
}

const onFieldChange = (c: Cond) => {
  if (c.op === 'LIKE' || c.op === 'NOT LIKE' || c.op === 'IN' || c.op === 'NOT IN' || c.op === 'BETWEEN') return
  const col = rowFieldOptions.value.find((x: any) => x.name === c.field)
  const type = String(col?.typeName || '').toLowerCase()
  if (type.includes('char') || type.includes('text') || type.includes('date') || type.includes('time')) {
    if (['>', '>=', '<', '<='].includes(c.op)) c.op = '='
  }
}

const onOpChange = (c: Cond) => {
  if (!needValue(c.op)) c.value = ''
}

const appendVar = (name: string) => {
  if (!sharedRule.conditions.length) addCond()
  const idx = Math.min(activeIdx.value, sharedRule.conditions.length - 1)
  const target = sharedRule.conditions[Math.max(0, idx)]
  if (!needValue(target.op)) {
    ElMessage.warning('当前运算符无需取值，无法插入变量')
    return
  }
  target.value = `${target.value || ''}\${${name}}`
}

/** 完整有效的条件（用于计数、标签与预览高亮） */
const effectiveConditions = computed(() =>
  sharedRule.conditions.filter((c) => {
    const f = String(c.field || '').trim()
    const op = String(c.op || '').trim()
    const v = String(c.value || '').trim()
    return !!f && !!op && (!needValue(op) || !!v)
  })
)
const effectiveCondCount = computed(() => effectiveConditions.value.length)
const ruleEffective = computed(() => effectiveCondCount.value > 0)

const ruleExpressionText = computed(() => {
  const list = sharedRule.conditions
    .filter((c) => c.field && c.op)
    .map((c) => `${c.field} ${c.op}${needValue(c.op) ? ' ' + (c.value || "''") : ''}`)
  return list.join(` ${sharedRule.logic} `)
})

/** 解析规则 JSON 回填到统一编辑区 */
const parseRule = (raw: string) => {
  resetSharedRule()
  if (!raw) return
  try {
    const obj = JSON.parse(raw)
    sharedRule.logic = obj?.logic === 'OR' ? 'OR' : 'AND'
    const list = Array.isArray(obj?.conditions) ? obj.conditions : []
    sharedRule.conditions.push(
      ...list.map((c: any) => ({
        field: String(c?.field || ''),
        op: String(c?.op || '='),
        value: String(c?.value ?? '')
      }))
    )
  } catch (e) {
    // 历史数据格式异常时按空规则处理
  }
}

const condCount = (raw: string) => {
  try {
    const obj = JSON.parse(raw || '')
    return Array.isArray(obj?.conditions) ? obj.conditions.length : 0
  } catch (e) {
    return 0
  }
}

/* ------------------------------ 字段候选 ------------------------------ */
const rowFieldOptions = ref<any[]>([])
const rowFieldHint = ref('')
let colReqId = 0
let colTimer: ReturnType<typeof setTimeout> | null = null

const scopeHintText = computed(() => rowFieldHint.value || '配置条件后将对上方全部已选资源统一生效')

const loadRowFieldOptions = async () => {
  const reqId = ++colReqId
  rowFieldOptions.value = []
  rowFieldHint.value = ''
  const targets = selectedRowNodes.value
  if (!targets.length) return
  const tables = targets.filter((t: any) => t.resourceType === 'table')
  if (tables.length) {
    // 最多取前 8 张表求公共字段作为候选，避免大量请求；始终支持手工输入字段名
    const sample = tables.slice(0, 8)
    try {
      const resList: any[][] = await Promise.all(
        sample.map((t: any) =>
          ModelingApi.datasourceColumns(t.datasourceId, t.tableName)
            .then((r: any) => (Array.isArray(r) ? r : r?.data || []))
            .catch(() => [])
        )
      )
      if (reqId !== colReqId) return
      const base: any[] = resList.find((l) => l && l.length) || []
      if (sample.length > 1 && base.length) {
        const common = base.filter((col: any) => resList.every((l: any[]) => l.some((c: any) => c.name === col.name)))
        rowFieldOptions.value = common.length ? common : base
        rowFieldHint.value = common.length
          ? `字段候选取自所选表的公共字段（取样 ${sample.length} 张），可手工输入其他字段名`
          : '所选表无公共字段，候选取自首张表，可直接手工输入字段名'
      } else {
        rowFieldOptions.value = base
        rowFieldHint.value = '字段候选取自所选表，可手工输入其他字段名'
      }
      if (tables.length > sample.length) {
        rowFieldHint.value += `（共 ${tables.length} 张表，候选取前 ${sample.length} 张）`
      }
    } catch (e) {
      rowFieldOptions.value = []
    }
    return
  }
  // 仅 Excel 注册表 / 已发布模型
  const one = targets[0]
  try {
    const res: any = await ModelingApi.permRowColumns(one.resourceType, String(one.resourceKey || ''))
    if (reqId !== colReqId) return
    rowFieldOptions.value = Array.isArray(res?.columns)
      ? res.columns
      : Array.isArray(res?.data?.columns)
        ? res.data.columns
        : []
    rowFieldHint.value = '字段候选取自所选资源，可手工输入其他字段名'
  } catch (e) {
    rowFieldOptions.value = []
  }
}

const scheduleLoadColumns = () => {
  if (colTimer) clearTimeout(colTimer)
  colTimer = setTimeout(() => {
    colTimer = null
    if (activeTab.value === 'row') loadRowFieldOptions()
  }, 260)
}

/* ------------------------------ 数量统计 ------------------------------ */
const rowLevelCount = computed(() => (ruleEffective.value ? selectedRowNodes.value.length : 0))

/** 表级授权项数：已勾选资源中未被统一行级条件覆盖的项；已勾选数据源时其下普通表不重复计数 */
const tableLevelCount = computed(() => {
  let n = 0
  for (const id of baseChecked.value) {
    const node = nodeMap.value.get(id)
    if (!node || node.group || node.disabled) continue
    if (node.resourceType === 'table' && baseChecked.value.has(`datasource|${dsKeyOfTable(node)}`)) continue
    if (rowFilterable(node) && ruleEffective.value) continue
    n++
  }
  return n
})

/* ------------------------------ 树筛选 ------------------------------ */
const filterNode = (value: string, data: any, node: any) => {
  const kw = (value || '').trim().toLowerCase()
  if (!kw) return true
  if (data?.group) return false
  let parent = node?.parent
  while (parent && parent.data) {
    if (parent.data.searchText && parent.data.searchText.includes(kw)) return true
    parent = parent.parent
  }
  return String(data?.searchText || '').includes(kw)
}

const applyTreeFilter = (tree: any, kw: string) => {
  if (!tree) return
  if (!kw) {
    tree.filter('')
    tree.setExpandedKeys(defaultExpanded)
  } else {
    tree.filter(kw)
  }
}

const applyFilter = () => {
  const kw = (keyword.value || '').trim().toLowerCase()
  applyTreeFilter(tableTreeRef.value, kw)
  applyTreeFilter(rowTreeRef.value, kw)
}

let filterTimer: ReturnType<typeof setTimeout> | null = null
watch(keyword, () => {
  if (filterTimer) clearTimeout(filterTimer)
  filterTimer = setTimeout(() => {
    filterTimer = null
    applyFilter()
  }, 180)
})

/* ------------------------------ 表级勾选 ------------------------------ */
const syncTableTree = async () => {
  await nextTick()
  tableTreeRef.value?.setCheckedKeys([...baseChecked.value])
}

const onTableCheck = (data: any, info: any) => {
  if (props.readonly) {
    syncTableTree()
    return
  }
  const keys: string[] = Array.isArray(info?.checkedKeys) ? info.checkedKeys : []
  baseChecked.value = new Set(keys)
}

/** 已选资源变化：行级生效范围随之变化，刷新范围列表筛选并重载字段候选 */
watch(
  () => selectedRowNodes.value.map((n: any) => n.id).join('|'),
  async () => {
    await nextTick()
    applyTreeFilter(rowTreeRef.value, (keyword.value || '').trim().toLowerCase())
    scheduleLoadColumns()
  }
)

/* ------------------------------ 打开 / 关闭 ------------------------------ */
const onDialogVisible = (v: boolean) => emit('update:modelValue', v)
const close = () => emit('update:modelValue', false)

/** 打开时回显：从已选资源中取已有行级条件；多表不一致时提示将统一 */
const initSharedRule = () => {
  resetSharedRule()
  let first = ''
  let mixed = false
  for (const n of selectedRowNodes.value) {
    const r = rules.value[n.id]
    if (!r) continue
    if (!first) first = r
    else if (r !== first) mixed = true
  }
  if (first) parseRule(first)
  ruleMixed.value = mixed
  if (!sharedRule.conditions.length) {
    sharedRule.conditions.push({ field: '', op: '=', value: '' })
  }
}

watch(
  () => props.modelValue,
  async (v) => {
    if (!v) return
    activeTab.value = 'table'
    keyword.value = ''
    const bc = new Set(props.checkedIds || [])
    const r = { ...(props.rowRules || {}) }
    for (const id of Object.keys(r)) bc.add(id)
    baseChecked.value = bc
    rules.value = r
    await nextTick()
    initSharedRule()
    await nextTick()
    // 弹窗内容按需挂载，稍等一帧确保两棵树已初始化
    await new Promise((resolve) => setTimeout(resolve, 30))
    syncTableTree()
    applyFilter()
  }
)

watch(activeTab, async (tab) => {
  await nextTick()
  if (tab === 'table') {
    syncTableTree()
  } else {
    loadRowFieldOptions()
  }
  applyFilter()
})

/** 校验并生成统一规则 JSON（空行忽略；返回空字符串表示不限行） */
const buildRuleJson = (): { ok: boolean; json: string } => {
  const out: Cond[] = []
  for (const c of sharedRule.conditions) {
    const field = String(c.field || '').trim()
    const op = String(c.op || '').trim()
    const value = String(c.value || '').trim()
    if (!field && !value) continue
    if (!field) {
      ElMessage.warning('请选择行级条件的字段')
      return { ok: false, json: '' }
    }
    if (!op) {
      ElMessage.warning(`请选择字段 ${field} 的运算符`)
      return { ok: false, json: '' }
    }
    if (needValue(op) && !value) {
      ElMessage.warning(`请填写字段 ${field} 的取值（${op}）`)
      return { ok: false, json: '' }
    }
    if (op === 'IN' || op === 'NOT IN') {
      if (!value.split(',').some((s) => s.trim())) {
        ElMessage.warning(`字段 ${field} 的 IN 条件至少需要一个取值`)
        return { ok: false, json: '' }
      }
    }
    if (op === 'BETWEEN') {
      const parts = value.split(/,|\s+AND\s+/i)
      if (parts.length < 2 || !parts[0].trim() || !parts[1].trim()) {
        ElMessage.warning(`字段 ${field} 的 BETWEEN 需填写「起始值,结束值」`)
        return { ok: false, json: '' }
      }
    }
    out.push({ field, op, value: needValue(op) ? value : '' })
  }
  if (!out.length) return { ok: true, json: '' }
  return { ok: true, json: JSON.stringify({ logic: sharedRule.logic, conditions: out }) }
}

const confirm = () => {
  if (props.readonly) {
    close()
    return
  }
  const built = buildRuleJson()
  if (!built.ok) return
  const checked = new Set(baseChecked.value)
  const finalRules: Record<string, string> = {}
  if (built.json) {
    // 统一配置：对全部已选表 / Excel 注册表 / 已发布模型应用同一份行级条件
    for (const n of selectedRowNodes.value) {
      finalRules[n.id] = built.json
      checked.add(n.id)
    }
  }
  emit('confirm', { checkedIds: [...checked], rowRules: finalRules })
  close()
}
</script>

<style scoped lang="scss">
.da-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 6px;
}

.da-role {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  font-size: 13px;
  color: var(--el-text-color-regular);

  .da-role-label {
    color: var(--el-text-color-secondary);
  }

  b {
    color: var(--el-text-color-primary);
  }

  .da-stats {
    margin-left: 10px;
    font-size: 12.5px;
    color: var(--el-text-color-secondary);

    b {
      color: var(--el-color-primary);
    }

    .sep {
      margin: 0 4px;
    }
  }
}

.da-search {
  width: 300px;
}

.da-tabs {
  :deep(.el-tabs__header) {
    margin-bottom: 8px;
  }
}

.da-tab-label {
  display: inline-flex;
  align-items: center;

  .mr-4px {
    margin-right: 4px;
  }
}

.da-tab-tag {
  margin-left: 6px;
  height: 18px;
  padding: 0 5px;
  font-size: 11px;
  line-height: 16px;
}

.da-tip {
  margin-bottom: 8px;
  padding: 7px 10px;
  border-radius: 8px;
  background: var(--el-color-primary-light-9);
  border: 1px solid var(--el-color-primary-light-7);
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-regular);

  code {
    padding: 1px 5px;
    border-radius: 4px;
    background: var(--el-bg-color);
    font-family: Consolas, Monaco, monospace;
  }
}

.da-tree-wrap {
  height: 346px;
  box-sizing: border-box;
  overflow: hidden;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
  padding: 6px 8px;
  background: var(--el-bg-color);

  :deep(.el-tree-node__content) {
    height: 32px;
    border-radius: 7px;
  }

  :deep(.el-tree-node__content:hover) {
    background: var(--el-color-primary-light-9);
  }
}

/* 统一行级条件编辑区 */
.da-rule-box {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
  padding: 10px 12px;
  background: var(--el-fill-color-lighter);
  margin-bottom: 8px;
}

.da-rule-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 8px;

  &:last-child {
    margin-bottom: 0;
  }
}

.da-rule-label {
  flex: 0 0 62px;
  text-align: right;
  font-size: 12.5px;
  font-weight: 600;
  line-height: 28px;
  color: var(--el-text-color-regular);
  white-space: nowrap;
}

.da-rule-ctrl {
  flex: 1 1 auto;
  min-width: 0;
}

.hint {
  margin-left: 8px;
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
}

.da-conds {
  padding: 8px 10px;
  border: 1px dashed var(--el-border-color);
  border-radius: 8px;
  background: var(--el-bg-color);
}

.da-empty {
  padding: 4px 2px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.da-cond-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;

  .c-field {
    width: 210px;
  }
  .c-op {
    width: 148px;
  }
  .c-value {
    flex: 1;
    min-width: 150px;
  }
  .c-novalue {
    flex: 1;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    padding-left: 4px;
  }
  .c-del {
    flex: 0 0 auto;
  }
}

.da-cond-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 2px;

  .mr-4px {
    margin-right: 4px;
  }
}

.da-var-btn {
  padding: 4px 8px;
  font-size: 11.5px;
  font-family: Consolas, Monaco, monospace;
  border-radius: 999px;
  margin-left: 0 !important;
}

.da-preview {
  min-height: 34px;
  padding: 6px 10px;
  border-radius: 8px;
  background: #0f172a;
  color: #e2e8f0;
  font-size: 12.5px;
  line-height: 1.6;
  word-break: break-all;
  box-sizing: border-box;

  code {
    font-family: Consolas, Monaco, monospace;
    color: #bfdbfe;
  }
  .muted {
    color: #94a3b8;
  }
}

.mix-warn {
  margin-top: 5px;
  font-size: 11.5px;
  color: var(--el-color-warning-dark-2);
}

/* 统一生效范围 */
.da-scope {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
  padding: 8px 10px 6px;
  background: var(--el-bg-color);
}

.da-scope-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 4px;

  .scope-title {
    display: inline-flex;
    align-items: center;
    font-size: 12.5px;
    font-weight: 600;
    color: var(--el-text-color-primary);

    .mr-4px {
      margin-right: 4px;
      color: var(--el-color-primary);
    }

    b {
      color: var(--el-color-primary);
      margin: 0 2px;
    }
  }

  .scope-hint {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.da-scope-list {
  :deep(.el-tree-node__content) {
    height: 30px;
    border-radius: 6px;
  }

  :deep(.el-tree-node__content:hover) {
    background: var(--el-color-primary-light-9);
  }
}

.da-node {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 12.5px;
  padding-right: 8px;

  .node-icon {
    color: var(--el-color-primary);
  }

  .group-label {
    font-weight: 700;
    color: var(--el-text-color-primary);
  }

  .node-label {
    color: var(--el-text-color-primary);
    font-weight: 500;

    &.mono {
      font-family: Consolas, Monaco, monospace;
    }
  }

  .node-meta {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .ds-badge {
    font-size: 10px;
    padding: 0 5px;
    border-radius: 4px;
    background: var(--el-fill-color);
    color: var(--el-text-color-secondary);
    font-family: Consolas, Monaco, monospace;
    text-transform: uppercase;
  }

  .row-tag {
    flex: 0 0 auto;
    font-size: 11px;
    line-height: 18px;
    padding: 0 6px;
    border-radius: 4px;
    white-space: nowrap;
    color: var(--el-color-warning);
    background: var(--el-color-warning-light-9);
    border: 1px solid var(--el-color-warning-light-7);
  }

  .scope-tag {
    flex: 0 0 auto;
    font-size: 11px;
    line-height: 18px;
    padding: 0 6px;
    border-radius: 4px;
    white-space: nowrap;
    color: var(--el-text-color-secondary);
    background: var(--el-fill-color);
    border: 1px solid var(--el-border-color-lighter);
  }
}

.opt-name {
  font-weight: 600;
  font-family: Consolas, Monaco, monospace;
  margin-right: 8px;
}
.opt-meta {
  font-size: 11px;
  color: var(--el-text-color-secondary);
  margin-right: 8px;
}
.opt-comment {
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
}

.da-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  .da-footer-btns {
    flex: 0 0 auto;
    display: inline-flex;
    gap: 8px;
  }
}

.muted {
  color: var(--el-text-color-secondary);
}
.small {
  font-size: 11.5px;
}
</style>
