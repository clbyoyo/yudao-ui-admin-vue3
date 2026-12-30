<template>
  <el-drawer
    v-model="visible"
    title="AI 提取监督规则（知识库 / 本体建模）"
    size="780px"
    append-to-body
    :close-on-click-modal="false"
    @closed="handleClosed"
  >
    <div v-loading="extracting" :element-loading-text="extracting ? 'AI 正在研读知识库与本体建模内容并提取规则，可能需要 30~90 秒，请稍候…' : ''">
      <!-- ① 配置区 -->
      <template v-if="!result">
        <div class="block-title">① 选择提取材料</div>
        <div class="source-card" :class="{ active: form.includeOntology, disabled: !ontoStats.typeCount }">
          <div class="source-row">
            <el-checkbox v-model="form.includeOntology" :disabled="!ontoStats.typeCount">
              结合已初始化的本体建模内容
            </el-checkbox>
            <el-select
              v-model="form.ontologyId"
              size="small"
              filterable
              class="onto-select"
              :disabled="!form.includeOntology || ontoLoading"
              :loading="ontoLoading"
              placeholder="选择本体"
              @change="handleOntologyChange"
            >
              <el-option
                v-for="o in ontologyList"
                :key="o.id"
                :label="`${o.name}（${o.objectTypeCount || 0} 个对象类型）`"
                :value="o.id"
                :disabled="!o.objectTypeCount"
              />
            </el-select>
          </div>
          <span v-if="ontoStats.typeCount" class="source-stat">
            本体「{{ ontoStats.name || selectedOntologyName }}」：{{ ontoStats.typeCount }} 个对象类型 ·
            {{ ontoStats.propertyCount }} 个属性 · {{ ontoStats.linkCount }} 个关系
          </span>
          <span v-else class="source-stat">所选本体尚未初始化对象类型，请先完成本体建模，或仅选择知识库提取</span>
          <div v-if="isOtherOntology" class="onto-warn">
            <Icon icon="ep:warning-filled" class="mr-4px" />
            所选本体与当前页面规则库不同：本次提取按所选本体的建模与规则编辑器校验，导入的规则将保存到本体「{{ selectedOntologyName }}」的规则库
          </div>
        </div>
        <div class="sub-label">知识库（可选，可多选）</div>
        <el-select
          v-model="form.knowledgeIds"
          multiple
          filterable
          clearable
          collapse-tags
          collapse-tags-tooltip
          placeholder="选择用于提取规则的知识库（可多选）"
          class="w-full"
        >
          <el-option v-for="k in knowledgeList" :key="k.id" :label="k.name" :value="k.id!">
            <div class="flex items-center justify-between gap-12px">
              <span class="truncate">{{ k.name }}</span>
              <el-tag v-if="k.sourceType === 'IMA'" size="small" type="success" effect="plain">IMA</el-tag>
            </div>
          </el-option>
        </el-select>
        <div class="tip">
          本体建模内容：读取所选本体已建模的对象类型、属性（含业务说明与来源字段）与关系，可下拉切换其他已初始化的本体；
          本地知识库：通读已处理完成的分段；IMA 知识库：通过云端检索接口取回相关片段。两类材料可同时使用，至少选择其一
        </div>

        <div class="block-title">② 提取方向（可选）</div>
        <el-input
          v-model="form.query"
          placeholder="例如：串通投标、化整为零规避招标、资格审查与回避；留空则由 AI 通读材料自主提取"
          maxlength="120"
          clearable
        />
        <div class="tip">
          填写后：本地知识库优先取命中关键词的分段，IMA 知识库按该方向检索（建议用简短关键词，如「管理」「会计」「招标」），AI 也会优先提取该方向的规则
        </div>

        <div class="grid grid-cols-1 gap-x-16px md:grid-cols-2">
          <div>
            <div class="block-title">③ 对话模型</div>
            <el-select v-model="form.modelId" clearable placeholder="默认对话模型" class="w-full">
              <el-option
                v-for="m in modelList"
                :key="m.id"
                :label="`${m.name}（${m.model}）`"
                :value="m.id!"
              />
            </el-select>
          </div>
          <div>
            <div class="block-title">④ 生成数量 / 参考片段数</div>
            <div class="flex gap-12px">
              <el-input-number
                v-model="form.maxCount"
                :min="1"
                :max="20"
                controls-position="right"
                class="flex-1"
              />
              <el-input-number
                v-model="form.topK"
                :min="3"
                :max="30"
                controls-position="right"
                class="flex-1"
              />
            </div>
            <div class="tip">左侧：最多生成条数（1~20）；右侧：每个知识库参考的分段数（3~30）</div>
          </div>
        </div>

        <div class="notice">
          <Icon icon="ep:info-filled" class="notice-icon" />
          <div>
            AI 会依据所选本体的规则编辑器（对象类型、属性编码与算子 schema），结合所选知识库文本及所选本体建模内容（对象类型、属性、关系），
            生成可直接执行的规则（含法规依据、风险等级、处置建议与形式化表达式）；导入前请逐条核对法规依据与表达式参数。
          </div>
        </div>
      </template>

      <!-- ② 提取结果 -->
      <template v-else>
        <el-alert type="info" :closable="false" class="mb-8px">
          <template #title>
            模型「{{ result.modelName }}」从{{ sourceSummary }}的 {{ result.chunkCount }} 段材料中提取出
            {{ result.totalCount }} 条规则草案，其中 {{ result.validCount }} 条通过校验
            <template v-if="result.invalidCount">，{{ result.invalidCount }} 条未通过（不可导入）</template>
          </template>
          <div v-if="result.ontologyIncluded" class="mt-4px text-12px">
            本体建模：{{ result.ontologyName }}（{{ result.ontologyObjectTypeCount }} 个对象类型 ·
            {{ result.ontologyPropertyCount }} 个属性 · {{ result.ontologyLinkCount }} 个关系）
          </div>
          <div v-if="extractTargetDiffers" class="mt-4px text-12px">
            导入目标：本体「{{ selectedOntologyName }}」的规则库
          </div>
          <div v-if="result.query" class="mt-4px text-12px">提取方向：{{ result.query }}</div>
        </el-alert>
        <el-alert
          v-for="(w, i) in result.warnings || []"
          :key="i"
          type="warning"
          :title="w"
          :closable="false"
          class="mb-8px"
        />

        <div class="result-bar">
          <span>已选 <b>{{ selectedKeys.length }}</b> / 可选 <b>{{ validItems.length }}</b> 条</span>
          <div class="flex gap-8px">
            <el-button size="small" :disabled="!validItems.length" @click="toggleAll(true)">全选有效</el-button>
            <el-button size="small" :disabled="!selectedKeys.length" @click="toggleAll(false)">清空</el-button>
          </div>
        </div>

        <div v-if="!(result.items || []).length" class="empty">
          <el-empty :image-size="70" description="AI 没有从所选材料中提取到新规则，可调整提取方向、更换知识库或结合本体建模内容后重新提取" />
        </div>

        <div
          v-for="item in result.items"
          :key="item.key"
          class="rule-card"
          :class="{ invalid: !item.valid, selected: selectedKeys.includes(item.key) }"
        >
          <div class="rule-head">
            <el-checkbox
              :model-value="selectedKeys.includes(item.key)"
              :disabled="!item.valid"
              @change="(v: any) => toggleItem(item.key, v)"
            />
            <div class="min-w-0 flex-1">
              <div class="rule-name">{{ item.name }}</div>
              <div class="mt-6px flex flex-wrap items-center gap-6px">
                <el-tag size="small" effect="plain">{{ item.category }}</el-tag>
                <el-tag size="small" :type="riskTagType(item.riskLevel)">{{ item.riskLevel }}风险</el-tag>
                <el-tag v-if="item.op" size="small" type="info" effect="plain">
                  {{ opLabel(item.op) }}（{{ item.op }}）
                </el-tag>
                <el-tag v-if="!item.valid" size="small" type="danger" effect="light">未通过校验</el-tag>
              </div>
            </div>
          </div>
          <div class="rule-body">
            <div v-if="item.legalBasis" class="kv">
              <span class="k">法规依据</span><span class="v">{{ item.legalBasis }}</span>
            </div>
            <div v-if="item.suggestion" class="kv">
              <span class="k">处置建议</span><span class="v">{{ item.suggestion }}</span>
            </div>
            <div v-if="(item.sources || []).length" class="kv">
              <span class="k">材料来源</span><span class="v">{{ item.sources.join('、') }}</span>
            </div>
            <div class="kv">
              <span class="k">形式化表达</span>
              <span class="v"><pre class="expr">{{ item.expressionText }}</pre></span>
            </div>
            <div v-if="(item.errors || []).length" class="err">
              <Icon icon="ep:warning-filled" class="mr-4px" />
              {{ item.errors.join('；') }}
            </div>
          </div>
        </div>
      </template>
    </div>

    <template #footer>
      <div class="flex justify-end gap-8px">
        <template v-if="!result">
          <el-button :disabled="extracting" @click="visible = false">取消</el-button>
          <el-button type="primary" :loading="extracting" @click="handleExtract">
            {{ extracting ? 'AI 提取中…' : '开始提取' }}
          </el-button>
        </template>
        <template v-else>
          <el-button :disabled="saving || extracting" @click="resetResult">重新配置</el-button>
          <el-button :loading="extracting" :disabled="saving" @click="handleExtract">重新提取</el-button>
          <el-button
            type="primary"
            :loading="saving"
            :disabled="extracting || !selectedKeys.length"
            @click="handleImport"
          >
            导入所选（{{ selectedKeys.length }}）
          </el-button>
        </template>
      </div>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { KnowledgeApi, KnowledgeVO } from '@/api/ai1/knowledge'
import { ModelApi } from '@/api/ai1/model'
import { OntologyApi } from '@/api/ai1/ontology'
import { AiModelTypeEnum } from '@/views/ai1/utils/constants'
import { ElMessage, ElMessageBox } from 'element-plus'

defineOptions({ name: 'RuleAiExtractDrawer' })

const props = defineProps<{ ontologyId: number }>()
const emit = defineEmits<{ (e: 'imported', res: any): void }>()

const visible = ref(false)
const extracting = ref(false)
const saving = ref(false)
const ontoLoading = ref(false)
const knowledgeList = ref<KnowledgeVO[]>([])
const modelList = ref<any[]>([])
const ontologyList = ref<any[]>([])
const opLabels = ref<Record<string, string>>({})
const result = ref<any>(null)
const selectedKeys = ref<string[]>([])
const extractOntologyId = ref<number>(props.ontologyId)

const ontoStats = reactive({
  name: '',
  typeCount: 0,
  propertyCount: 0,
  linkCount: 0
})

const form = reactive({
  ontologyId: props.ontologyId,
  includeOntology: true,
  knowledgeIds: [] as number[],
  query: '',
  modelId: undefined as number | undefined,
  maxCount: 8,
  topK: 8
})

const selectedOntology = computed(() => ontologyList.value.find((o) => o.id === form.ontologyId))
const selectedOntologyName = computed(
  () => selectedOntology.value?.name || ontoStats.name || '所选本体'
)
// 所选本体与当前页面规则库所属本体不同
const isOtherOntology = computed(() => form.ontologyId !== props.ontologyId)
// 结果区提示：提取所用本体与当前页面规则库不同
const extractTargetDiffers = computed(
  () => extractOntologyId.value !== props.ontologyId
)

const validItems = computed(() => (result.value?.items || []).filter((x: any) => x.valid))

const sourceSummary = computed(() => {
  const res = result.value || {}
  const parts: string[] = []
  if (res.knowledgeCount) parts.push(`${res.knowledgeCount} 个知识库`)
  if (res.ontologyIncluded) parts.push(`本体建模「${res.ontologyName || ''}」`)
  return parts.length ? parts.join('与') : '所选'
})

const open = async () => {
  visible.value = true
  result.value = null
  selectedKeys.value = []
  form.ontologyId = props.ontologyId
  extractOntologyId.value = props.ontologyId
  try {
    const [ks, ms, os, meta] = await Promise.all([
      KnowledgeApi.getKnowledgeSimpleList(),
      ModelApi.getModelSimpleList(AiModelTypeEnum.CHAT),
      OntologyApi.getList(),
      OntologyApi.getSceneRuleMeta(props.ontologyId)
    ])
    knowledgeList.value = (ks as any) || []
    modelList.value = (ms as any) || []
    ontologyList.value = ((os as any[]) || []).slice().sort((a, b) => {
      // 当前本体置顶，其次按已建模对象类型数降序
      if (a.id === props.ontologyId) return -1
      if (b.id === props.ontologyId) return 1
      return (b.objectTypeCount || 0) - (a.objectTypeCount || 0)
    })
    applyMeta(meta)
    // 当前页面本体可能已不在可选列表中（如被删除），补一个当前项保证默认选中可回显
    if (!ontologyList.value.some((o) => o.id === props.ontologyId)) {
      ontologyList.value.unshift({
        id: props.ontologyId,
        name: meta?.ontologyName || '当前本体',
        objectTypeCount: (meta?.objectTypes || []).length
      })
    }
    form.includeOntology = ontoStats.typeCount > 0
  } catch {
    // 请求错误已由全局拦截器提示
  }
}
defineExpose({ open })

// 应用某个本体的规则编辑器元数据（算子标签、对象类型 / 属性 / 关系统计）
const applyMeta = (meta: any) => {
  const labels: Record<string, string> = {}
  for (const o of meta?.operators || []) {
    labels[o.code] = o.label
  }
  opLabels.value = labels
  // 注意：局部变量不要命名为 props，避免与 defineProps 重名触发 TDZ
  const propMap: Record<string, any[]> = meta?.properties || {}
  ontoStats.name = meta?.ontologyName || ''
  ontoStats.typeCount = (meta?.objectTypes || []).length
  ontoStats.propertyCount = Object.values(propMap).reduce((sum, arr) => sum + (arr?.length || 0), 0)
  ontoStats.linkCount = (meta?.linkTypes || []).length
}

// 下拉切换本体：重新获取所选本体的建模统计与算子元数据
const handleOntologyChange = async (id: number) => {
  if (!id) return
  ontoLoading.value = true
  try {
    const meta = await OntologyApi.getSceneRuleMeta(id)
    applyMeta(meta)
    if (!ontoStats.typeCount) {
      form.includeOntology = false
      ElMessage.warning('所选本体尚未初始化对象类型，已取消勾选「结合本体建模内容」')
    }
  } catch {
    // 请求错误已由全局拦截器提示
  } finally {
    ontoLoading.value = false
  }
}

const opLabel = (code: string) => opLabels.value[code] || code

const riskTagType = (level: string) => (level === '高' ? 'danger' : level === '中' ? 'warning' : 'info')

const resetResult = () => {
  result.value = null
  selectedKeys.value = []
}

const handleExtract = async () => {
  if (!form.knowledgeIds.length && !(form.includeOntology && ontoStats.typeCount)) {
    ElMessage.warning('请选择至少一个知识库，或勾选「结合已初始化的本体建模内容」')
    return
  }
  selectedKeys.value = []
  extractOntologyId.value = form.ontologyId
  extracting.value = true
  try {
    const res: any = await OntologyApi.extractSceneRulesByAi({
      ontologyId: form.ontologyId,
      knowledgeIds: form.knowledgeIds,
      includeOntology: form.includeOntology,
      query: form.query || undefined,
      modelId: form.modelId || undefined,
      maxCount: form.maxCount,
      topK: form.topK
    })
    result.value = res
    selectedKeys.value = (res.items || []).filter((x: any) => x.valid).map((x: any) => x.key)
    if (!(res.items || []).length) {
      ElMessage.warning('AI 未提取到新规则，可调整提取方向或更换知识库后重试')
    }
  } finally {
    extracting.value = false
  }
}

const toggleItem = (key: string, checked: any) => {
  if (checked) {
    if (!selectedKeys.value.includes(key)) selectedKeys.value = [...selectedKeys.value, key]
  } else {
    selectedKeys.value = selectedKeys.value.filter((k) => k !== key)
  }
}

const toggleAll = (checked: boolean) => {
  selectedKeys.value = checked ? validItems.value.map((x: any) => x.key) : []
}

const toSavePayload = (item: any) => ({
  name: item.name,
  category: item.category,
  riskLevel: item.riskLevel,
  legalBasis: item.legalBasis,
  suggestion: item.suggestion,
  expression: item.expression,
  enabled: true
})

const handleImport = async () => {
  const rules = (result.value?.items || []).filter((x: any) => selectedKeys.value.includes(x.key))
  if (!rules.length) {
    ElMessage.warning('请勾选要导入的规则')
    return
  }
  const targetLabel = extractTargetDiffers.value
    ? `本体「${selectedOntologyName.value}」的规则库`
    : '当前规则库'
  try {
    await ElMessageBox.confirm(
      `将向${targetLabel}导入 ${rules.length} 条规则（默认启用，编号自动生成），导入后可在规则列表中编辑、试跑与执行。是否继续？`,
      '导入 AI 提取的规则',
      { type: 'info', confirmButtonText: '确认导入', cancelButtonText: '取消' }
    )
  } catch {
    return
  }
  saving.value = true
  try {
    const res: any = await OntologyApi.saveSceneRulesByAi({
      ontologyId: extractOntologyId.value,
      rules: rules.map(toSavePayload)
    })
    const targetPrefix = extractTargetDiffers.value ? `已导入到本体「${selectedOntologyName.value}」的规则库：` : '已导入 '
    if (res.failedCount) {
      ElMessage.warning(
        `成功导入 ${res.createdCount} 条，失败 ${res.failedCount} 条：${(res.failed || [])
          .slice(0, 3)
          .map((f: any) => `${f.name}（${f.error}）`)
          .join('；')}`
      )
    } else {
      ElMessage.success(`${targetPrefix}${res.createdCount} 条规则：${(res.created || []).map((c: any) => c.ruleCode).join('、')}`)
    }
    emit('imported', {
      ...res,
      ontologyId: extractOntologyId.value,
      ontologyName: selectedOntologyName.value
    })
    visible.value = false
  } finally {
    saving.value = false
  }
}

const handleClosed = () => {
  result.value = null
  selectedKeys.value = []
}
</script>

<style scoped>
.block-title {
  margin: 18px 0 8px;
  padding-left: 9px;
  border-left: 3px solid var(--el-color-primary);
  font-size: 13px;
  font-weight: 600;
}
.tip {
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-placeholder);
}
.source-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 10px 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: var(--el-fill-color-lighter);
  transition: border-color 0.2s, background-color 0.2s;
}
.source-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
}
.onto-select {
  width: 300px;
  flex-shrink: 0;
}
.onto-warn {
  display: flex;
  align-items: flex-start;
  width: 100%;
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-color-warning);
}
.source-card.active {
  border-color: var(--el-color-primary-light-5);
  background: var(--el-color-primary-light-9);
}
.source-card.disabled {
  opacity: 0.8;
}
.source-stat {
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
}
.sub-label {
  margin: 10px 0 6px;
  font-size: 12px;
  color: var(--el-text-color-regular);
}
.notice {
  display: flex;
  gap: 8px;
  margin-top: 22px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--el-fill-color-lighter);
  font-size: 12px;
  line-height: 1.7;
  color: var(--el-text-color-secondary);
}
.notice-icon {
  flex-shrink: 0;
  margin-top: 3px;
  color: var(--el-color-primary);
}
.result-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 4px 0 10px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.result-bar b {
  color: var(--el-color-primary);
  font-size: 14px;
}
.empty {
  padding: 8px 0 20px;
}
.rule-card {
  margin-bottom: 10px;
  padding: 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
  background: var(--el-bg-color);
  transition: border-color 0.2s, background-color 0.2s;
}
.rule-card.selected {
  border-color: var(--el-color-primary-light-5);
  background: var(--el-color-primary-light-9);
}
.rule-card.invalid {
  border-color: var(--el-color-danger-light-7);
  background: var(--el-color-danger-light-9);
}
.rule-head {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.rule-name {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--el-text-color-primary);
}
.rule-body {
  margin-top: 8px;
  padding-left: 24px;
}
.kv {
  display: flex;
  gap: 8px;
  margin-bottom: 4px;
  font-size: 12px;
  line-height: 1.6;
}
.kv .k {
  flex-shrink: 0;
  width: 60px;
  color: var(--el-text-color-placeholder);
}
.kv .v {
  min-width: 0;
  flex: 1;
  color: var(--el-text-color-regular);
  word-break: break-all;
}
.expr {
  margin: 0;
  max-height: 180px;
  overflow: auto;
  padding: 8px 10px;
  border-radius: 6px;
  background: var(--el-fill-color-lighter);
  font-size: 12px;
  line-height: 1.5;
  color: var(--el-text-color-regular);
  white-space: pre-wrap;
  word-break: break-all;
}
.err {
  display: flex;
  align-items: flex-start;
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-color-danger);
}
</style>
