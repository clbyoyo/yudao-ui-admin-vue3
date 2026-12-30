<template>
  <div class="qa-page">
    <!-- 左：问答 -->
    <div class="qa-main">
      <div class="ask-card">
        <div class="ask-head">
          <div class="ask-title">
            <Icon icon="ep:chat-dot-round" class="ask-icon" />
            用自然语言查本体
          </div>
          <el-select v-model="ontologyId" class="w-200" placeholder="选择本体" @change="handleOntologyChange">
            <el-option v-for="o in ontologies" :key="o.id" :label="o.name" :value="o.id!" />
          </el-select>
        </div>

        <el-input
          v-model="question"
          type="textarea"
          :rows="3"
          maxlength="300"
          show-word-limit
          resize="none"
          placeholder="例如：信用等级为 AAA 的客户有哪些？他们的合同分别是什么？"
          @keydown.enter.exact.prevent="handleAsk"
        />
        <div class="ask-bar">
          <div class="samples">
            <span class="samples-label">试试：</span>
            <el-tag
              v-for="s in samples"
              :key="s"
              size="small"
              effect="plain"
              class="sample-tag"
              @click="question = s"
            >
              {{ s }}
            </el-tag>
          </div>
          <el-button type="primary" :loading="asking" :disabled="!question.trim() || !ontologyId" @click="handleAsk">
            <Icon icon="ep:promotion" class="mr-5px" />提问
          </el-button>
        </div>
      </div>

      <!-- 回答 -->
      <div v-if="result" class="answer-card">
        <div class="answer-head">
          <Icon icon="ep:magic-stick" class="answer-icon" />
          <span class="answer-text">{{ result.answer }}</span>
        </div>
        <div class="answer-meta">
          <el-tag size="small" effect="plain">{{ result.objectTypeName || '未命中类型' }}</el-tag>
          <el-tag size="small" type="info" effect="plain">{{ result.total || 0 }} 条</el-tag>
          <el-tag v-if="result.fallback" size="small" type="warning" effect="light">关键词兜底</el-tag>
          <el-tag v-else size="small" type="success" effect="light">DSL 已校验</el-tag>
          <span class="meta-item" v-if="result.model">{{ result.model }}</span>
          <span class="meta-item">{{ result.elapsedMs || 0 }} ms</span>
          <span v-if="result.message" class="meta-item warn">{{ result.message }}</span>
        </div>

        <!-- 命中对象 -->
        <el-table :data="result.objects" size="small" class="obj-table" v-if="result.objects?.length">
          <el-table-column label="对象" min-width="180">
            <template #default="{ row }">
              <span class="obj-name" @click="open360(row.id)">{{ row.name || '（未命名）' }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="code" label="业务主键" width="130" />
          <el-table-column label="属性" min-width="260">
            <template #default="{ row }">
              <span v-for="(v, k) in previewProps(row)" :key="k" class="prop-chip">
                <span class="prop-k">{{ k }}</span>{{ v }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="120" align="center">
            <template #default="{ row }">
              <el-button link type="primary" @click="open360(row.id)">360 视图</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-empty v-else-if="result.total === 0" description="没有命中的实例" :image-size="60" />

        <!-- 关联对象 -->
        <div v-if="result.related?.length" class="related-block">
          <div class="related-title">关联对象（{{ result.related.length }}）</div>
          <div class="related-list">
            <div v-for="r in result.related" :key="r.id" class="related-chip" @click="open360(r.id)">
              <span class="r-name">{{ r.name || r.code }}</span>
              <span class="r-type">{{ r.typeName }}</span>
              <span class="r-via">经「{{ r.viaLinkTypeName }}」</span>
            </div>
          </div>
        </div>

        <!-- 执行轨迹 -->
        <el-collapse class="trace-collapse">
          <el-collapse-item name="trace">
            <template #title>
              <span class="collapse-title"><Icon icon="ep:guide" class="mr-4px" />执行轨迹（{{ result.trace?.length || 0 }} 步）</span>
            </template>
            <div class="trace-list">
              <div v-for="(t, i) in result.trace" :key="i" class="trace-item">
                <span class="trace-index">{{ i + 1 }}</span>
                <span class="trace-step">{{ t.step }}</span>
                <el-tag size="small" :type="t.status === 'OK' ? 'success' : t.status === 'FAIL' ? 'danger' : 'info'" effect="plain">
                  {{ t.status }}
                </el-tag>
                <span class="trace-detail">{{ t.detail }}</span>
                <span class="trace-ms">{{ t.elapsedMs }} ms</span>
              </div>
            </div>
          </el-collapse-item>
          <el-collapse-item name="dsl" v-if="result.dsl">
            <template #title>
              <span class="collapse-title"><Icon icon="ep:document" class="mr-4px" />模型生成的查询 DSL</span>
            </template>
            <pre class="dsl-pre">{{ formattedDsl }}</pre>
          </el-collapse-item>
        </el-collapse>
      </div>

      <el-empty v-else description="还没有提问。输入问题后，系统会先召回本体元素，再由模型生成受限查询并校验执行。" :image-size="80" />
    </div>

    <!-- 右：历史 -->
    <div class="qa-side">
      <div class="side-head">
        <span>最近提问</span>
        <Icon icon="ep:refresh" class="side-refresh" @click="loadHistory" />
      </div>
      <div v-if="history.length" class="history-list">
        <div v-for="h in history" :key="h.id" class="history-item" @click="question = h.question">
          <div class="h-question">{{ h.question }}</div>
          <div class="h-meta">
            <span>{{ formatDate(h.createTime, 'MM-DD HH:mm') }}</span>
            <span>{{ h.latencyMs }} ms</span>
          </div>
        </div>
      </div>
      <el-empty v-else description="暂无记录" :image-size="60" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { OntologyApi, type OntologyVO } from '@/api/ai1/ontology'
import { formatDate } from '@/utils/formatTime'
import { ElMessage } from 'element-plus'

defineOptions({ name: 'OntologyQa' })

const route = useRoute()
const router = useRouter()

const ontologies = ref<OntologyVO[]>([])
const ontologyId = ref<number>()
const question = ref('')
const asking = ref(false)
const result = ref<any>(null)
const history = ref<any[]>([])

const samples = [
  '列出所有客户',
  '信用等级为 AAA 的客户有哪些',
  '合同金额大于 100 万的合同',
  '找出关联合同最多的客户'
]

const formattedDsl = computed(() => {
  if (!result.value?.dsl) return ''
  try {
    return JSON.stringify(JSON.parse(result.value.dsl), null, 2)
  } catch {
    return result.value.dsl
  }
})

const loadOntologies = async () => {
  ontologies.value = (await OntologyApi.getList()) || []
  const fromQuery = Number(route.query.ontologyId)
  ontologyId.value = fromQuery || (ontologies.value.length ? ontologies.value[0].id : undefined)
}

const loadHistory = async () => {
  if (!ontologyId.value) return
  history.value = (await OntologyApi.getQaHistory(ontologyId.value, 12)) || []
}

const handleOntologyChange = () => {
  result.value = null
  loadHistory()
}

/** 结果表格只展示非冗余属性，避免与「对象 / 业务主键」两列重复 */
const previewProps = (row: any) => {
  const props = row?.properties || {}
  return Object.fromEntries(
    Object.entries(props)
      .filter(([k, v]) => !['name', 'code', 'id'].includes(String(k).toLowerCase())
        && String(v) !== String(row?.name || ''))
      .slice(0, 3)
  )
}

const handleAsk = async () => {
  if (!ontologyId.value || !question.value.trim() || asking.value) return
  asking.value = true
  try {
    result.value = await OntologyApi.askOntology({
      ontologyId: ontologyId.value,
      question: question.value.trim(),
      limit: 10
    })
    if (result.value?.fallback) {
      ElMessage.warning('本轮为关键词兜底，模型未能给出合法查询')
    }
    await loadHistory()
  } finally {
    asking.value = false
  }
}

const open360 = (id?: number) => {
  if (!id) return
  router.push({ path: '/ai1/ontology/object', query: { id } })
}

onMounted(async () => {
  await loadOntologies()
  await loadHistory()
})
</script>

<style scoped>
.qa-page {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 14px;
  padding: 16px;
  align-items: start;
}

.qa-main {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.ask-card,
.answer-card,
.qa-side {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
  padding: 16px 18px;
}

.ask-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.ask-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.ask-icon {
  color: var(--el-color-primary);
}

.ask-bar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  margin-top: 12px;
}

.samples {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  flex: 1;
  min-width: 0;
}

.samples-label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.sample-tag {
  cursor: pointer;
}

.sample-tag:hover {
  color: var(--el-color-primary);
  border-color: var(--el-color-primary);
}

.answer-head {
  display: flex;
  gap: 10px;
  align-items: flex-start;
}

.answer-icon {
  color: var(--el-color-success);
  margin-top: 2px;
  flex-shrink: 0;
}

.answer-text {
  font-size: 14px;
  line-height: 1.7;
  color: var(--el-text-color-primary);
}

.answer-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin: 10px 0 4px;
}

.meta-item {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.meta-item.warn {
  color: var(--el-color-warning);
}

.obj-table {
  margin-top: 10px;
}

.obj-name {
  color: var(--el-color-primary);
  cursor: pointer;
}

.obj-name:hover {
  text-decoration: underline;
}

.prop-chip {
  display: inline-block;
  margin: 2px 8px 2px 0;
  padding: 1px 8px;
  border-radius: 10px;
  background: var(--el-fill-color-light);
  font-size: 12px;
  color: var(--el-text-color-regular);
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.prop-k {
  color: var(--el-text-color-secondary);
  margin-right: 4px;
}

.related-block {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed var(--el-border-color-lighter);
}

.related-title {
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 8px;
}

.related-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.related-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 999px;
  border: 1px solid var(--el-border-color-lighter);
  cursor: pointer;
  max-width: 100%;
}

.related-chip:hover {
  border-color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
}

.r-name {
  font-size: 13px;
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.r-type,
.r-via {
  font-size: 11px;
  color: var(--el-text-color-secondary);
}

.trace-collapse {
  margin-top: 14px;
  border-top: 1px solid var(--el-border-color-lighter);
  border-bottom: none;
}

.collapse-title {
  display: flex;
  align-items: center;
  font-size: 13px;
  color: var(--el-text-color-regular);
}

.trace-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.trace-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--el-text-color-regular);
  flex-wrap: wrap;
}

.trace-index {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--el-fill-color-light);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  flex-shrink: 0;
}

.trace-step {
  font-weight: 600;
}

.trace-detail {
  color: var(--el-text-color-secondary);
}

.trace-ms {
  margin-left: auto;
  color: var(--el-text-color-placeholder);
}

.dsl-pre {
  margin: 0;
  padding: 12px;
  background: var(--el-fill-color-lighter);
  border-radius: 8px;
  font-size: 12px;
  line-height: 1.6;
  max-height: 320px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-all;
}

.qa-side {
  position: sticky;
  top: 90px;
}

.side-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 10px;
}

.side-refresh {
  cursor: pointer;
  color: var(--el-text-color-secondary);
}

.side-refresh:hover {
  color: var(--el-color-primary);
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: calc(100vh - 200px);
  overflow: auto;
}

.history-item {
  padding: 8px 10px;
  border-radius: 8px;
  cursor: pointer;
  background: var(--el-fill-color-lighter);
}

.history-item:hover {
  background: var(--el-color-primary-light-9);
}

.h-question {
  font-size: 13px;
  color: var(--el-text-color-primary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.h-meta {
  margin-top: 4px;
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--el-text-color-secondary);
}

@media (max-width: 1200px) {
  .qa-page {
    grid-template-columns: minmax(0, 1fr);
  }
  .qa-side {
    position: static;
  }
}
</style>
