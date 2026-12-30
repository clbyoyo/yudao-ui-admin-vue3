<template>
  <el-dialog
    :model-value="modelValue"
    :title="`行级权限 · ${titleName}`"
    width="720px"
    append-to-body
    destroy-on-close
    @update:model-value="(v) => emit('update:modelValue', v)"
  >
    <div class="rf-tip">
      仅对当前角色在该{{ resourceLabel }}上的查询生效：配置后，该角色编译 SQL / 数据预览 / 血缘分析时，系统会自动追加
      <code>WHERE</code> 条件，只返回满足条件的行；不配置则不限行。多个角色各自配置时取并集（任一角色允许即可见）。
    </div>

    <el-form label-width="76px" class="rf-form">
      <el-form-item label="条件关系">
        <el-radio-group v-model="rule.logic">
          <el-radio-button value="AND">并且（AND）</el-radio-button>
          <el-radio-button value="OR">或者（OR）</el-radio-button>
        </el-radio-group>
        <span class="rf-hint">同一角色内多个条件之间的组合方式</span>
      </el-form-item>

      <el-form-item label="过滤条件">
        <div v-loading="loading" class="rf-conds">
          <div v-if="!rule.conditions.length" class="rf-empty">暂无条件，点击下方「添加条件」；不添加任何条件即表示不限行</div>
          <div v-for="(c, idx) in rule.conditions" :key="idx" class="rf-row">
            <el-select v-model="c.field" filterable placeholder="选择字段" class="rf-field" @change="onFieldChange(c)">
              <el-option v-for="col in columns" :key="col.name" :label="col.name" :value="col.name">
                <span class="opt-name">{{ col.name }}</span>
                <span class="opt-meta">{{ col.typeName }}</span>
                <span v-if="col.remark" class="opt-comment">{{ col.remark }}</span>
              </el-option>
            </el-select>
            <el-select v-model="c.op" class="rf-op" @change="onOpChange(c)">
              <el-option v-for="op in opOptions" :key="op.value" :label="op.label" :value="op.value" />
            </el-select>
            <el-input
              v-if="needValue(c.op)"
              v-model="c.value"
              class="rf-value"
              :placeholder="valuePlaceholder(c.op)"
              clearable
              @focus="activeIdx = idx"
            />
            <span v-else class="rf-novalue">无需取值</span>
            <el-button link type="danger" :disabled="roleReadonly" @click="removeCondition(idx)">
              <Icon icon="ep:delete" />
            </el-button>
          </div>
          <div class="rf-actions">
            <el-button type="primary" plain size="small" @click="addCondition">
              <Icon icon="ep:plus" class="mr-4px" />添加条件
            </el-button>
            <span class="rf-hint">值支持变量：</span>
            <el-button
              v-for="v in variableOptions"
              :key="v.key"
              size="small"
              class="rf-var-btn"
              @click="appendVar(v.key)"
            >
              {{ v.label }}
            </el-button>
          </div>
        </div>
      </el-form-item>

      <el-form-item label="条件预览">
        <div class="rf-preview">
          <code v-if="expressionText">{{ expressionText }}</code>
          <span v-else class="muted">未配置条件（该角色对该{{ resourceLabel }}不限行）</span>
        </div>
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="rf-footer">
        <el-button :disabled="roleReadonly || !rule.conditions.length" @click="clearRule">清空条件</el-button>
        <div>
          <el-button @click="emit('update:modelValue', false)">取 消</el-button>
          <el-button type="primary" :disabled="roleReadonly" @click="confirm">确 定</el-button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { ModelingApi } from '@/api/modeling'

defineOptions({ name: 'ModelingRowFilterDialog' })

interface Cond {
  field: string
  op: string
  value: string
}

const props = defineProps<{
  modelValue: boolean
  /** 资源类型：table（数据表）/ excel（Excel 注册表）/ model（已发布模型） */
  resourceType?: string
  /** Excel 注册表 / 已发布模型 的资源 key */
  resourceKey?: string
  datasourceId?: number
  tableName: string
  /** 展示名称（如数据表中文备注），缺省回退 tableName */
  displayName?: string
  tableKey: string
  initial?: string
  roleReadonly?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'confirm', rowFilter: string): void
}>()

const loading = ref(false)
const columns = ref<any[]>([])
const activeIdx = ref(0)

const resourceLabel = computed(() => {
  if (props.resourceType === 'excel') return ' Excel 注册表'
  if (props.resourceType === 'model') return '已发布模型'
  return '数据表'
})

/** 标题优先显示中文备注，同时保留原始表名便于核对 */
const titleName = computed(() => {
  const d = String(props.displayName || '').trim()
  const raw = String(props.tableName || '').trim()
  if (!d) return raw
  return d === raw ? d : `${d}（${raw}）`
})

const rule = reactive<{ logic: 'AND' | 'OR'; conditions: Cond[] }>({
  logic: 'AND',
  conditions: []
})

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

const expressionText = computed(() => {
  const list = rule.conditions
    .filter((c) => c.field && c.op)
    .map((c) => `${c.field} ${c.op}${needValue(c.op) ? ' ' + (c.value || "''") : ''}`)
  return list.join(` ${rule.logic} `)
})

const resetRule = () => {
  rule.logic = 'AND'
  rule.conditions = []
}

const parseInitial = () => {
  resetRule()
  if (!props.initial) return
  try {
    const obj = JSON.parse(props.initial)
    rule.logic = obj?.logic === 'OR' ? 'OR' : 'AND'
    const list = Array.isArray(obj?.conditions) ? obj.conditions : []
    rule.conditions = list.map((c: any) => ({
      field: String(c?.field || ''),
      op: String(c?.op || '='),
      value: String(c?.value ?? '')
    }))
  } catch (e) {
    // 历史数据格式异常时按空规则处理
  }
}

const loadColumns = async () => {
  const type = props.resourceType || 'table'
  loading.value = true
  try {
    if (type === 'excel' || type === 'model') {
      const res: any = await ModelingApi.permRowColumns(type, String(props.resourceKey || props.tableKey || ''))
      columns.value = Array.isArray(res?.columns) ? res.columns : Array.isArray(res?.data?.columns) ? res.data.columns : []
    } else {
      if (!props.datasourceId || !props.tableName) return
      const res: any = await ModelingApi.datasourceColumns(props.datasourceId, props.tableName)
      columns.value = Array.isArray(res) ? res : res?.data || []
    }
  } catch (e) {
    columns.value = []
    ElMessage.warning(
      (type === 'excel' || type === 'model' ? '资源字段加载失败' : '表字段加载失败') + '，仍可手工输入字段名'
    )
  } finally {
    loading.value = false
  }
}

watch(
  () => props.modelValue,
  async (v) => {
    if (!v) return
    activeIdx.value = 0
    parseInitial()
    await loadColumns()
    if (!rule.conditions.length && !props.roleReadonly) addCondition()
  }
)

const addCondition = () => {
  rule.conditions.push({ field: '', op: '=', value: '' })
  activeIdx.value = rule.conditions.length - 1
}

const removeCondition = (idx: number) => {
  rule.conditions.splice(idx, 1)
  activeIdx.value = Math.max(0, Math.min(activeIdx.value, rule.conditions.length - 1))
}

const onFieldChange = (c: Cond) => {
  if (c.op === 'LIKE' || c.op === 'NOT LIKE' || c.op === 'IN' || c.op === 'NOT IN' || c.op === 'BETWEEN') return
  const col = columns.value.find((x: any) => x.name === c.field)
  const type = String(col?.typeName || '').toLowerCase()
  if (type.includes('char') || type.includes('text') || type.includes('date') || type.includes('time')) {
    if (['>', '>=', '<', '<='].includes(c.op)) c.op = '='
  }
}

const onOpChange = (c: Cond) => {
  if (!needValue(c.op)) c.value = ''
}

const appendVar = (name: string) => {
  if (!rule.conditions.length) addCondition()
  const idx = Math.min(activeIdx.value, rule.conditions.length - 1)
  const target = rule.conditions[Math.max(0, idx)]
  if (!needValue(target.op)) {
    ElMessage.warning('当前运算符无需取值，无法插入变量')
    return
  }
  target.value = `${target.value || ''}\${${name}}`
}

const clearRule = () => {
  resetRule()
  emit('confirm', '')
  emit('update:modelValue', false)
}

const confirm = () => {
  if (props.roleReadonly) return
  if (!rule.conditions.length) {
    emit('confirm', '')
    emit('update:modelValue', false)
    return
  }
  const out: Cond[] = []
  for (const c of rule.conditions) {
    const field = (c.field || '').trim()
    const op = (c.op || '').trim()
    const value = (c.value || '').trim()
    if (!field) {
      ElMessage.warning('请选择行级条件的字段')
      return
    }
    if (!op) {
      ElMessage.warning(`请选择字段 ${field} 的运算符`)
      return
    }
    if (needValue(op) && !value) {
      ElMessage.warning(`请填写字段 ${field} 的取值（${op}）`)
      return
    }
    if (op === 'IN' || op === 'NOT IN') {
      if (!value.split(',').some((s) => s.trim())) {
        ElMessage.warning(`字段 ${field} 的 IN 条件至少需要一个取值`)
        return
      }
    }
    if (op === 'BETWEEN') {
      const parts = value.split(/,|\s+AND\s+/i)
      if (parts.length < 2 || !parts[0].trim() || !parts[1].trim()) {
        ElMessage.warning(`字段 ${field} 的 BETWEEN 需填写「起始值,结束值」`)
        return
      }
    }
    out.push({ field, op, value: needValue(op) ? value : '' })
  }
  emit('confirm', JSON.stringify({ logic: rule.logic, conditions: out }))
  emit('update:modelValue', false)
}
</script>

<style scoped lang="scss">
.rf-tip {
  margin-bottom: 14px;
  padding: 9px 12px;
  border-radius: 10px;
  background: var(--el-color-primary-light-9);
  border: 1px solid var(--el-color-primary-light-7);
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--el-text-color-regular);

  code {
    padding: 1px 5px;
    border-radius: 4px;
    background: var(--el-bg-color);
    font-family: Consolas, Monaco, monospace;
  }
}

.rf-form {
  :deep(.el-form-item__label) {
    font-weight: 600;
  }
}

.rf-hint {
  margin-left: 8px;
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
}

.rf-conds {
  width: 100%;
  padding: 10px 12px;
  border: 1px dashed var(--el-border-color);
  border-radius: 10px;
  background: var(--el-fill-color-lighter);
}

.rf-empty {
  padding: 8px 2px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.rf-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;

  .rf-field {
    width: 200px;
  }
  .rf-op {
    width: 150px;
  }
  .rf-value {
    flex: 1;
    min-width: 150px;
  }
  .rf-novalue {
    flex: 1;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    padding-left: 4px;
  }
}

.rf-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 4px;
}

.rf-var-btn {
  padding: 4px 8px;
  font-size: 11.5px;
  font-family: Consolas, Monaco, monospace;
  border-radius: 999px;
  margin-left: 0 !important;
}

.rf-preview {
  width: 100%;
  min-height: 38px;
  padding: 8px 12px;
  border-radius: 9px;
  background: #0f172a;
  color: #e2e8f0;
  font-size: 12.5px;
  line-height: 1.6;
  word-break: break-all;

  code {
    font-family: Consolas, Monaco, monospace;
    color: #bfdbfe;
  }
  .muted {
    color: #94a3b8;
  }
}

.rf-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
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

.muted {
  color: var(--el-text-color-secondary);
}
.mr-4px {
  margin-right: 4px;
}
</style>
