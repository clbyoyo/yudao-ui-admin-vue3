<template>
  <div class="rule-page">
    <div class="hero">
      <div>
        <div class="hero-title">监督规则库 · 可视化规则编辑器</div>
        <div class="hero-sub">
          规则全部附法规依据，按「规则编号 / 业务含义 / 形式化表达 / 数据依赖 / 法规依据 / 风险等级 / 处置建议」七要素组织；
          选择算子后以表单配置参数，无需手写 JSON，可先试跑预览命中结果再保存；支持手动新增，也可选择知识库由 AI 提取生成后导入
        </div>
      </div>
      <div class="hero-ops">
        <el-button type="primary" plain @click="openAiExtract">
          <Icon icon="ep:magic-stick" class="mr-5px" />AI 提取规则
        </el-button>
        <el-button type="primary" @click="openEditor()">
          <Icon icon="ep:plus" class="mr-5px" />新增规则
        </el-button>
        <el-button
          type="danger"
          plain
          :disabled="!selectedRows.length"
          :loading="deletingBatch"
          @click="handleBatchDelete"
        >
          <Icon icon="ep:delete" class="mr-5px" />批量删除{{ selectedRows.length ? `（${selectedRows.length}）` : '' }}
        </el-button>
        <el-button :loading="runningAll" @click="handleRunAll">
          <Icon icon="ep:aim" class="mr-5px" />执行全量规则
        </el-button>
        <el-button plain :loading="runningAsync" @click="handleRunAsync">
          <Icon icon="ep:video-play" class="mr-5px" />异步执行
        </el-button>
        <el-button plain @click="openOps">
          <Icon icon="ep:clock" class="mr-5px" />规则运营
        </el-button>
      </div>
    </div>

    <div class="kpi">
      <span>当前本体 <b>{{ meta.ontologyName || '-' }}</b></span>
      <span>规则总数 <b>{{ list.length }}</b></span>
      <span>已启用 <b>{{ list.filter((x) => x.enabled).length }}</b></span>
      <span>累计命中 <b>{{ list.reduce((s, x) => s + (x.hitCount || 0), 0) }}</b></span>
      <span>高危规则 <b class="hi">{{ list.filter((x) => x.riskLevel === '高').length }}</b></span>
      <span>算子类型 <b>{{ (meta.operators || []).length }}</b></span>
    </div>

    <el-table ref="tableRef" :data="list" size="small" stripe v-loading="loading" class="rule-table" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="46" fixed="left" />
      <el-table-column prop="ruleCode" label="编号" width="76" />
      <el-table-column prop="name" label="规则名称" min-width="230" show-overflow-tooltip />
      <el-table-column prop="category" label="分类" width="150" />
      <el-table-column label="算子" width="180">
        <template #default="{ row }">
          <el-tag size="small" effect="plain">{{ opCodeOf(row.expression) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="风险" width="70" align="center">
        <template #default="{ row }">
          <el-tag :type="row.riskLevel === '高' ? 'danger' : row.riskLevel === '中' ? 'warning' : 'info'" size="small" effect="light">
            {{ row.riskLevel }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="legalBasis" label="法规依据" min-width="210" show-overflow-tooltip />
      <el-table-column label="启用" width="70" align="center">
        <template #default="{ row }">
          <el-switch :model-value="row.enabled" size="small" @change="(v) => handleToggle(row, v)" />
        </template>
      </el-table-column>
      <el-table-column label="命中" width="70" align="center">
        <template #default="{ row }">
          <el-tag :type="row.hitCount ? 'danger' : 'info'" size="small" effect="plain">{{ row.hitCount || 0 }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right" class-name="op-col">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEditor(row)">编辑</el-button>
          <el-button link type="warning" :loading="runningCode === row.ruleCode" @click="handleRunOne(row)">执行</el-button>
          <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 可视化规则编辑器 -->
    <el-drawer v-model="drawer" :title="editing.id ? `编辑规则 · ${editing.ruleCode}` : '新增规则'" size="780px" append-to-body>
      <div class="editor">
        <div class="block-title">① 规则七要素</div>
        <el-form label-width="96px" size="small" class="base-form">
          <el-form-item label="规则编号">
            <el-input v-model="editing.ruleCode" placeholder="留空自动生成，如 R21" style="width: 220px" />
            <span class="hint ml-10px">同本体下唯一</span>
          </el-form-item>
          <el-form-item label="业务含义">
            <el-input v-model="editing.name" placeholder="规则名称 / 违规情形" />
          </el-form-item>
          <el-form-item label="规则分类">
            <el-select v-model="editing.category" filterable allow-create clearable placeholder="选择或输入分类" style="width: 240px">
              <el-option v-for="c in meta.categories || []" :key="c" :label="c" :value="c" />
            </el-select>
            <el-select v-model="editing.riskLevel" placeholder="风险等级" style="width: 120px; margin-left: 10px">
              <el-option v-for="r in meta.riskLevels || []" :key="r" :label="r" :value="r" />
            </el-select>
            <el-switch v-model="editing.enabled" active-text="启用" inline-prompt style="margin-left: 16px" />
          </el-form-item>
          <el-form-item label="法规依据">
            <el-input v-model="editing.legalBasis" placeholder="如《招标投标法实施条例》第四十条" />
          </el-form-item>
          <el-form-item label="处置建议">
            <el-input v-model="editing.suggestion" type="textarea" :rows="2" />
          </el-form-item>
        </el-form>

        <div class="block-title">② 形式化表达：选择算子</div>
        <el-select v-model="opCode" placeholder="选择算子" style="width: 320px" @change="onOpChange">
          <el-option v-for="o in meta.operators || []" :key="o.code" :label="`${o.label}（${o.code}）`" :value="o.code" />
        </el-select>
        <div class="op-desc">{{ currentOp?.description || '选择算子后自动展示可配置参数' }}</div>

        <div class="block-title">③ 数据依赖：算子参数</div>
        <div class="param-grid">
          <div v-for="f in currentFields" :key="f.key" class="param-item" :class="{ wide: ['fields', 'values', 'json'].includes(f.kind) }">
            <div class="param-label">
              {{ f.label }}
              <span v-if="f.required" class="req">*</span>
              <span v-if="f.target" class="path">{{ f.target }}</span>
            </div>
            <el-select
              v-if="f.kind === 'type'"
              v-model="form[f.key]"
              filterable
              clearable
              placeholder="对象类型"
              @change="onTypeChange(f)"
            >
              <el-option v-for="t in meta.objectTypes || []" :key="t.code" :label="`${t.name}（${t.code}）`" :value="t.code" />
            </el-select>
            <el-select v-else-if="f.kind === 'link'" v-model="form[f.key]" filterable clearable placeholder="关系类型">
              <el-option v-for="t in meta.linkTypes || []" :key="t.code" :label="`${t.name}（${t.code}）`" :value="t.code" />
            </el-select>
            <el-select v-else-if="f.kind === 'field'" v-model="form[f.key]" filterable clearable allow-create placeholder="属性字段">
              <el-option v-for="p in fieldOptions(f)" :key="p.code" :label="`${p.name}（${p.code}）`" :value="p.code" />
            </el-select>
            <el-select v-else-if="f.kind === 'fields'" v-model="form[f.key]" multiple filterable collapse-tags collapse-tags-tooltip placeholder="可多选">
              <el-option v-for="p in fieldOptions(f)" :key="p.code" :label="`${p.name}（${p.code}）`" :value="p.code" />
            </el-select>
            <el-select v-else-if="f.kind === 'select'" v-model="form[f.key]" placeholder="请选择">
              <el-option v-for="o in f.options || []" :key="o" :label="o" :value="o" />
            </el-select>
            <el-input-number v-else-if="f.kind === 'number'" v-model="form[f.key]" :controls="false" placeholder="数值" style="width: 100%" />
            <el-switch v-else-if="f.kind === 'bool'" v-model="form[f.key]" />
            <el-input v-else v-model="form[f.key]" :placeholder="f.kind === 'json' ? '{&quot;status&quot;: &quot;有效&quot;}' : '逗号分隔多个值'" />
            <div v-if="f.tip" class="param-tip">{{ f.tip }}</div>
          </div>
        </div>

        <div class="block-title">④ 表达式预览（由表单自动生成）</div>
        <pre class="expr-json">{{ expressionPreview }}</pre>

        <div class="block-title">⑤ 试跑预览（不落库）</div>
        <div class="preview-ops">
          <el-button size="small" type="primary" plain :loading="previewing" @click="handlePreview">在当前实例上试跑</el-button>
          <span v-if="preview" class="preview-stat">命中 <b>{{ preview.total }}</b> 条，展示前 {{ (preview.rows || []).length }} 条</span>
        </div>
        <div v-if="preview && (preview.rows || []).length" class="preview-list">
          <div v-for="(r, i) in preview.rows" :key="i" class="preview-row">
            <span class="idx">{{ Number(i) + 1 }}</span>
            <span>{{ r.summary }}</span>
          </div>
        </div>
        <div v-else-if="preview" class="empty">当前实例数据下无命中，可调整算子参数后重试</div>
      </div>
      <template #footer>
        <div class="drawer-foot">
          <el-button @click="drawer = false">取消</el-button>
          <el-button type="primary" :loading="saving" @click="handleSave">保存规则</el-button>
        </div>
      </template>
    </el-drawer>

    <!-- AI 从知识库提取规则 -->
    <RuleAiExtractDrawer ref="aiDrawerRef" :ontology-id="ontologyId" @imported="handleAiImported" />

    <!-- 规则运营：版本 / 运行记录 / 健康度 -->
    <el-drawer v-model="opsVisible" title="规则运营 · 版本快照 / 运行记录 / 规则健康度" size="880px" append-to-body>
      <el-tabs v-model="opsTab" @tab-change="onOpsTabChange">
        <el-tab-pane label="版本快照" name="version">
          <div class="ops-bar">
            <el-input v-model="publishForm.name" placeholder="版本名称（可选，如 V1 初版）" size="small" style="width: 200px" />
            <el-input v-model="publishForm.description" placeholder="版本说明（可选）" size="small" style="width: 260px" />
            <el-button type="primary" size="small" :loading="publishing" @click="handlePublishVersion">发布当前版本</el-button>
            <el-button size="small" :loading="opsLoading" @click="loadOps">刷新</el-button>
          </div>
          <el-table :data="versions" size="small" stripe v-loading="opsLoading">
            <el-table-column label="版本" width="78" align="center">
              <template #default="{ row }">
                <span class="ver-no">V{{ row.versionNo }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="name" label="版本名称" min-width="140" show-overflow-tooltip />
            <el-table-column prop="ruleCount" label="规则数" width="72" align="center" />
            <el-table-column prop="publisher" label="发布人" width="100" />
            <el-table-column prop="publishTime" label="发布时间" width="156" />
            <el-table-column label="状态" width="140" align="center">
              <template #default="{ row }">
                <el-tag v-if="row.latest" type="success" size="small" effect="plain">当前版本</el-tag>
                <el-tag v-if="row.changed" type="warning" size="small" effect="plain" class="ml-4px">较当前有变更</el-tag>
                <el-tag v-if="row.latest && !row.changed" type="info" size="small" effect="plain" class="ml-4px">一致</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="90" align="center">
              <template #default="{ row }">
                <el-button link type="warning" :disabled="row.latest && !row.changed" @click="handleRollback(row)">回滚到此版本</el-button>
              </template>
            </el-table-column>
            <template #empty>
              <span class="muted">暂无版本快照，可点击「发布当前版本」保存当前规则集</span>
            </template>
          </el-table>
          <div class="ops-tip">版本快照保存完整规则集 JSON；回滚会按快照恢复规则（新增缺失规则、更新既有规则、删除快照外规则及其线索），并生成一条新的版本记录留痕。</div>
        </el-tab-pane>
        <el-tab-pane label="运行记录" name="run">
          <div class="ops-bar">
            <el-button size="small" :loading="opsLoading" @click="loadOps">刷新</el-button>
            <span class="hint">最近 50 条运行记录：批次号、触发方式（手工 / 单条 / 定时 / 异步）、命中与耗时</span>
          </div>
          <el-table :data="runRecords" size="small" stripe v-loading="opsLoading">
            <el-table-column prop="batchNo" label="批次号" width="160" show-overflow-tooltip />
            <el-table-column prop="ruleCode" label="规则" width="68" />
            <el-table-column prop="ruleName" label="规则名称" min-width="160" show-overflow-tooltip />
            <el-table-column label="触发" width="78" align="center">
              <template #default="{ row }">
                <el-tag size="small" effect="plain" :type="triggerType(row.triggerType)">{{ triggerLabel(row.triggerType) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="结果" width="82" align="center">
              <template #default="{ row }">
                <el-tag size="small" :type="row.status === 'SUCCESS' ? 'success' : row.status === 'PARTIAL' ? 'warning' : 'danger'">{{ row.status }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="hitCount" label="命中" width="60" align="center" />
            <el-table-column prop="createdCount" label="新增" width="60" align="center" />
            <el-table-column label="耗时" width="80" align="right">
              <template #default="{ row }">{{ row.durationMs != null ? row.durationMs + ' ms' : '—' }}</template>
            </el-table-column>
            <el-table-column prop="startTime" label="开始时间" width="156" />
            <el-table-column prop="errorMsg" label="错误信息" min-width="150" show-overflow-tooltip />
            <template #empty>
              <span class="muted">暂无运行记录</span>
            </template>
          </el-table>
        </el-tab-pane>
        <el-tab-pane label="规则健康度" name="health">
          <div class="ops-bar">
            <el-button size="small" :loading="opsLoading" @click="loadOps">刷新</el-button>
            <span class="hint">属实率 = 属实 ÷ (属实 + 排除)；误报率 = 排除 ÷ (属实 + 排除)，已处置 / 已销号 / 已归档计入属实</span>
          </div>
          <el-table :data="healthList" size="small" stripe v-loading="opsLoading">
            <el-table-column prop="ruleCode" label="规则" width="68" />
            <el-table-column prop="ruleName" label="规则名称" min-width="180" show-overflow-tooltip />
            <el-table-column prop="total" label="命中" width="62" align="center" />
            <el-table-column prop="confirmed" label="属实" width="62" align="center" />
            <el-table-column prop="dismissed" label="排除" width="62" align="center" />
            <el-table-column prop="pending" label="待核查" width="72" align="center" />
            <el-table-column label="属实率" width="82" align="center">
              <template #default="{ row }">{{ row.evaluated ? row.trueRate + '%' : '—' }}</template>
            </el-table-column>
            <el-table-column label="误报率" width="82" align="center">
              <template #default="{ row }">{{ row.evaluated ? row.falseRate + '%' : '—' }}</template>
            </el-table-column>
            <el-table-column label="评估建议" min-width="150">
              <template #default="{ row }">
                <el-tag size="small" effect="plain" :type="adviceType(row.advice)">{{ row.advice }}</el-tag>
              </template>
            </el-table-column>
            <template #empty>
              <span class="muted">暂无规则</span>
            </template>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { OntologyApi } from '@/api/ai1/ontology'
import { useSceneContext } from '../useSceneContext'
import RuleAiExtractDrawer from './components/RuleAiExtractDrawer.vue'
import { ElMessage, ElMessageBox } from 'element-plus'

defineOptions({ name: 'BidRule' })

const { ontologyId, resolve: resolveScene } = useSceneContext()
const loading = ref(false)
const runningAll = ref(false)
const runningCode = ref('')
const saving = ref(false)
const previewing = ref(false)
const list = ref<any[]>([])
const meta = ref<any>({})
const drawer = ref(false)
const opCode = ref('FLAG')
const form = ref<any>({})
const editing = ref<any>({})
const preview = ref<any>(null)
const aiDrawerRef = ref()
const tableRef = ref()
const selectedRows = ref<any[]>([])
const deletingBatch = ref(false)
const runningAsync = ref(false)
const opsVisible = ref(false)
const opsTab = ref('version')
const opsLoading = ref(false)
const publishing = ref(false)
const versions = ref<any[]>([])
const runRecords = ref<any[]>([])
const healthList = ref<any[]>([])
const publishForm = ref({ name: '', description: '' })

const handleSelectionChange = (rows: any[]) => {
  selectedRows.value = rows
}

const openAiExtract = () => {
  aiDrawerRef.value?.open()
}

const handleAiImported = async (res: any) => {
  // 提取/导入的目标本体可能与页面当前展示的规则库不同：切换到目标本体的规则库，确保导入的规则立即可见
  const targetId = res?.ontologyId ? Number(res.ontologyId) : null
  if (targetId && targetId !== ontologyId.value) {
    ontologyId.value = targetId
    ElMessage.info(`已切换到本体「${res.ontologyName || targetId}」的规则库查看导入结果`)
  }
  await Promise.all([load(), loadMeta()])
}

const currentOp = computed(() => (meta.value.operators || []).find((o: any) => o.code === opCode.value))
const currentFields = computed(() => currentOp.value?.fields || [])

const expressionPreview = computed(() => {
  try {
    return JSON.stringify(buildExpression(), null, 2)
  } catch (e: any) {
    return '参数有误：' + e.message
  }
})

const load = async () => {
  loading.value = true
  try {
    list.value = await OntologyApi.getSceneRules(ontologyId.value)
  } finally {
    loading.value = false
  }
}

const loadMeta = async () => {
  meta.value = await OntologyApi.getSceneRuleMeta(ontologyId.value)
}

const opCodeOf = (expression: string) => {
  try {
    return JSON.parse(expression || '{}').op || '-'
  } catch {
    return '-'
  }
}

const fieldOptions = (f: any) => {
  const target = String(f.target || '')
  const typeCode = target.startsWith('join.') ? form.value.joinType || 'credential' : form.value.type
  const base = (meta.value.properties || {})[typeCode] || []
  // 无类型上下文时（如 RELATION_EXISTS）给出全部属性，便于配置证据字段
  return base.length ? base : (Object.values(meta.value.properties || {}).flat() as any[])
}

const getPath = (obj: any, path: string) => {
  return String(path).split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj)
}

const setPath = (obj: any, path: string, value: any) => {
  const keys = String(path).split('.')
  let cur = obj
  for (let i = 0; i < keys.length - 1; i++) {
    if (cur[keys[i]] == null || typeof cur[keys[i]] !== 'object') cur[keys[i]] = {}
    cur = cur[keys[i]]
  }
  cur[keys[keys.length - 1]] = value
}

const buildExpression = () => {
  const expr: any = { op: opCode.value }
  for (const f of currentFields.value) {
    const v = form.value[f.key]
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) continue
    let val: any = v
    if (f.kind === 'number') val = Number(v)
    else if (f.kind === 'values') val = String(v).split(/[,，]/).map((s) => s.trim()).filter(Boolean)
    else if (f.kind === 'json') {
      try {
        val = JSON.parse(String(v))
      } catch {
        throw new Error(`${f.label} 不是合法 JSON`)
      }
    }
    setPath(expr, f.target || f.key, val)
  }
  return expr
}

const resetForm = (expr: any) => {
  const next: any = {}
  for (const f of currentFields.value) {
    const v = getPath(expr, f.target || f.key)
    if (f.kind === 'values') next[f.key] = Array.isArray(v) ? v.join(',') : ''
    else if (f.kind === 'json') next[f.key] = v && typeof v === 'object' ? JSON.stringify(v) : ''
    else if (v !== undefined && v !== null) next[f.key] = v
    else next[f.key] = f.kind === 'bool' ? Boolean(f.default) : f.kind === 'fields' ? [] : f.default
  }
  form.value = next
}

const openEditor = (row?: any) => {
  preview.value = null
  if (row) {
    editing.value = {
      id: row.id,
      ruleCode: row.ruleCode,
      name: row.name,
      category: row.category,
      riskLevel: row.riskLevel,
      legalBasis: row.legalBasis,
      suggestion: row.suggestion,
      enabled: row.enabled
    }
    let expr: any = {}
    try {
      expr = JSON.parse(row.expression || '{}')
    } catch {
      expr = {}
    }
    opCode.value = expr.op || 'FLAG'
    nextTick(() => resetForm(expr))
  } else {
    editing.value = {
      id: null,
      ruleCode: '',
      name: '',
      category: '',
      riskLevel: '中',
      legalBasis: '',
      suggestion: '',
      enabled: true
    }
    opCode.value = 'FLAG'
    nextTick(() => resetForm({ op: 'FLAG' }))
  }
  drawer.value = true
}

const onOpChange = () => {
  preview.value = null
  resetForm({ op: opCode.value })
}

const onTypeChange = (f: any) => {
  if (f.key !== 'type') return
  const opts = fieldOptions({ key: 'scope', target: '' }).map((p: any) => p.code)
  for (const key of ['scope', 'groupBy', 'groupByAny', 'distinctBy', 'valueField', 'left', 'right', 'field', 'evidence']) {
    const v = form.value[key]
    if (v === undefined) continue
    if (Array.isArray(v)) form.value[key] = v.filter((x: string) => opts.includes(x))
    else if (v && !opts.includes(v)) form.value[key] = ''
  }
}

const handleSave = async () => {
  let expr: any
  try {
    expr = buildExpression()
  } catch (e: any) {
    ElMessage.error(e.message)
    return
  }
  if (!editing.value.name) {
    ElMessage.warning('请填写规则名称')
    return
  }
  saving.value = true
  try {
    await OntologyApi.saveSceneRule({
      id: editing.value.id,
      ontologyId: ontologyId.value,
      ruleCode: editing.value.ruleCode,
      name: editing.value.name,
      category: editing.value.category,
      riskLevel: editing.value.riskLevel,
      legalBasis: editing.value.legalBasis,
      suggestion: editing.value.suggestion,
      enabled: editing.value.enabled,
      expression: expr
    })
    ElMessage.success(editing.value.id ? '规则已更新' : '规则已创建')
    drawer.value = false
    await Promise.all([load(), loadMeta()])
  } finally {
    saving.value = false
  }
}

const handlePreview = async () => {
  let expr: any
  try {
    expr = buildExpression()
  } catch (e: any) {
    ElMessage.error(e.message)
    return
  }
  previewing.value = true
  try {
    preview.value = await OntologyApi.previewSceneRule(ontologyId.value, expr)
  } finally {
    previewing.value = false
  }
}

const handleToggle = async (row: any, v: any) => {
  await OntologyApi.toggleSceneRule(row.id, Boolean(v))
  row.enabled = Boolean(v)
  ElMessage.success(`${row.ruleCode} 已${v ? '启用' : '停用'}`)
}

const handleDelete = async (row: any) => {
  try {
    await ElMessageBox.confirm(`删除规则 ${row.ruleCode} 将同时删除它生成的全部线索，是否继续？`, '删除规则', { type: 'warning' })
  } catch {
    return
  }
  await OntologyApi.deleteSceneRule(row.id)
  ElMessage.success('已删除')
  await load()
  await nextTick()
  tableRef.value?.clearSelection()
  selectedRows.value = []
}

const handleBatchDelete = async () => {
  const rows = selectedRows.value
  if (!rows.length) return
  const codes = rows.map((r) => r.ruleCode).join('、')
  const brief = codes.length > 90 ? `${codes.slice(0, 90)}…` : codes
  try {
    await ElMessageBox.confirm(
      `已选择 ${rows.length} 条规则（${brief}），批量删除将同时删除它们生成的全部线索且不可恢复，是否继续？`,
      '批量删除规则',
      { type: 'warning', confirmButtonText: '确认删除' }
    )
  } catch {
    return
  }
  deletingBatch.value = true
  try {
    const res: any = await OntologyApi.deleteSceneRulesBatch(rows.map((r) => r.id))
    if (res?.failed?.length) {
      ElMessage.warning(`已删除 ${res.deleted} 条，${res.failed.length} 条删除失败`)
    } else {
      ElMessage.success(`已批量删除 ${res?.deleted ?? rows.length} 条规则`)
    }
    await load()
    await nextTick()
    tableRef.value?.clearSelection()
    selectedRows.value = []
  } finally {
    deletingBatch.value = false
  }
}

const handleRunAll = async () => {
  runningAll.value = true
  try {
    const res: any = await OntologyApi.runSceneRules(ontologyId.value)
    ElMessage.success(`已执行 ${res.ruleCount} 条规则，命中 ${res.hitCount} 条线索`)
    await load()
  } finally {
    runningAll.value = false
  }
}

const handleRunOne = async (row: any) => {
  runningCode.value = row.ruleCode
  try {
    const res: any = await OntologyApi.runSceneRules(ontologyId.value, row.ruleCode, 'SINGLE')
    ElMessage.success(`${row.ruleCode} 命中 ${res.hitCount} 条线索`)
    await load()
  } finally {
    runningCode.value = ''
  }
}

const handleRunAsync = async () => {
  runningAsync.value = true
  try {
    const res: any = await OntologyApi.runSceneRulesAsync(ontologyId.value)
    ElMessage.success(res.message || '规则已在后台执行，请稍后到「规则运营 → 运行记录」查看结果')
  } finally {
    runningAsync.value = false
  }
}

const triggerLabel = (v: string) =>
  ({ MANUAL: '手工', SINGLE: '单条', SCHEDULE: '定时', ASYNC: '异步' } as Record<string, string>)[v] || v || '—'
const triggerType = (v: string) => (v === 'SCHEDULE' ? 'success' : v === 'ASYNC' ? 'warning' : v === 'SINGLE' ? 'info' : 'primary')
const adviceType = (v: string) => {
  if (!v) return 'info'
  if (v.includes('误报')) return 'danger'
  if (v.includes('准确')) return 'success'
  if (v.includes('待核查')) return 'warning'
  return 'info'
}

const loadOps = async () => {
  opsLoading.value = true
  try {
    const [v, r, h] = await Promise.all([
      OntologyApi.getSceneRuleVersions(ontologyId.value),
      OntologyApi.getSceneRuleRunRecords({ ontologyId: ontologyId.value, limit: 50 }),
      OntologyApi.getSceneRuleHealth(ontologyId.value)
    ])
    versions.value = (v || []) as any[]
    runRecords.value = (r || []) as any[]
    healthList.value = (h || []) as any[]
  } finally {
    opsLoading.value = false
  }
}

const openOps = async () => {
  opsVisible.value = true
  await loadOps()
}

const onOpsTabChange = () => {
  loadOps()
}

const handlePublishVersion = async () => {
  publishing.value = true
  try {
    const res: any = await OntologyApi.publishSceneRuleVersion({
      ontologyId: ontologyId.value,
      name: publishForm.value.name || undefined,
      description: publishForm.value.description || undefined
    })
    ElMessage.success(`已发布版本 V${res.versionNo}（${res.ruleCount} 条规则）`)
    publishForm.value = { name: '', description: '' }
    await loadOps()
  } finally {
    publishing.value = false
  }
}

const handleRollback = async (row: any) => {
  try {
    await ElMessageBox.confirm(
      `将按版本 V${row.versionNo}（${row.ruleCount} 条规则）回滚当前规则集：缺失规则会补回、既有规则按快照覆盖、快照外规则及其线索会被删除，并生成新的版本记录。是否继续？`,
      '回滚规则版本',
      { type: 'warning', confirmButtonText: '确认回滚' }
    )
  } catch {
    return
  }
  const res: any = await OntologyApi.rollbackSceneRuleVersion(row.id)
  ElMessage.success(`已回滚至 V${res.rolledBackTo}：新增 ${res.created}、更新 ${res.updated}、移除 ${res.removed}，生成新版本 V${res.versionNo}`)
  await Promise.all([load(), loadMeta(), loadOps()])
}

onMounted(async () => {
  await resolveScene()
  await Promise.all([load(), loadMeta()])
})
</script>

<style scoped>
.rule-page { padding: 16px; }
.hero { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 18px 22px; background: var(--el-bg-color); border: 1px solid var(--el-border-color-lighter); border-radius: 10px; }
.hero-title { font-size: 18px; font-weight: 700; }
.hero-sub { margin-top: 6px; font-size: 12px; line-height: 1.7; color: var(--el-text-color-secondary); max-width: 900px; }
.hero-ops { display: flex; gap: 8px; flex-shrink: 0; }
.kpi { display: flex; gap: 24px; margin: 12px 0; font-size: 12px; color: var(--el-text-color-secondary); }
.kpi b { font-size: 15px; color: var(--el-text-color-primary); margin-left: 4px; }
.kpi .hi { color: #f56c6c; }
.rule-table { border: 1px solid var(--el-border-color-lighter); border-radius: 10px; overflow: hidden; }
.rule-table :deep(.op-col .cell) { white-space: nowrap; }
.editor { padding: 0 4px 12px; }
.block-title { font-size: 13px; font-weight: 600; margin: 16px 0 10px; padding-left: 9px; border-left: 3px solid var(--el-color-primary); }
.base-form :deep(.el-form-item) { margin-bottom: 10px; }
.hint { font-size: 11px; color: var(--el-text-color-placeholder); }
.op-desc { margin-top: 8px; font-size: 12px; line-height: 1.7; color: var(--el-text-color-secondary); }
.param-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 16px; }
.param-item.wide { grid-column: span 2; }
.param-label { font-size: 12px; color: var(--el-text-color-regular); margin-bottom: 4px; }
.param-label .req { color: #f56c6c; margin-left: 3px; }
.param-label .path { font-size: 11px; color: var(--el-text-color-placeholder); margin-left: 6px; }
.param-item :deep(.el-select), .param-item :deep(.el-input), .param-item :deep(.el-input-number) { width: 100%; }
.param-tip { font-size: 11px; color: var(--el-text-color-placeholder); margin-top: 3px; }
.expr-json { max-height: 200px; overflow: auto; padding: 12px; border-radius: 8px; background: var(--el-fill-color-lighter); color: var(--el-text-color-regular); font-size: 12px; line-height: 1.6; }
.preview-ops { display: flex; align-items: center; gap: 14px; }
.preview-stat { font-size: 12px; color: var(--el-text-color-secondary); }
.preview-stat b { color: #f56c6c; font-size: 15px; }
.preview-list { margin-top: 10px; max-height: 220px; overflow: auto; border: 1px solid var(--el-border-color-lighter); border-radius: 8px; }
.preview-row { display: flex; gap: 8px; padding: 8px 12px; font-size: 12px; line-height: 1.6; border-bottom: 1px solid var(--el-border-color-lighter); }
.preview-row:last-child { border-bottom: none; }
.preview-row .idx { flex-shrink: 0; color: var(--el-text-color-placeholder); }
.empty { padding: 18px 0; text-align: center; font-size: 12px; color: var(--el-text-color-placeholder); }
.drawer-foot { display: flex; justify-content: flex-end; gap: 8px; }
.ops-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
.ops-tip { margin-top: 10px; font-size: 12px; line-height: 1.7; color: var(--el-text-color-secondary); }
.ver-no { font-weight: 600; color: var(--el-color-primary); }
.muted { color: var(--el-text-color-placeholder); font-size: 12px; }
.ml-4px { margin-left: 4px; }
</style>
