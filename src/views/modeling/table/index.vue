<template>
  <div class="page-container modeling-wide-page">
    <div class="page-head">
      <div>
        <div class="page-title">宽表管理</div>
        <div class="page-sub">已发布模型沉淀为宽表：查看输出字段、预览数据与 SQL，供下游模型引用（在建模画布「已发布模型」中拖入）</div>
      </div>
      <el-button @click="loadList"><Icon icon="ep:refresh" class="mr-4px" />刷新</el-button>
    </div>

    <el-row :gutter="12" class="stat-row">
      <el-col :span="8">
        <div class="stat-card">
          <div class="stat-label">已发布宽表</div>
          <div class="stat-value">{{ list.length }}<span>个</span></div>
        </div>
      </el-col>
      <el-col :span="8">
        <div class="stat-card">
          <div class="stat-label">被下游引用</div>
          <div class="stat-value">{{ totalDownstream }}<span>次</span></div>
        </div>
      </el-col>
      <el-col :span="8">
        <div class="stat-card">
          <div class="stat-label">最近发布</div>
          <div class="stat-value date">{{ latestCode || '—' }}</div>
        </div>
      </el-col>
    </el-row>

    <el-card shadow="never" class="table-card">
      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column label="宽表名称 / 编码" min-width="220">
          <template #default="{ row }">
            <div class="name-cell">{{ row.name }}</div>
            <div class="mono sub-line">{{ row.code }}</div>
          </template>
        </el-table-column>
        <el-table-column label="版本" width="80" align="center">
          <template #default="{ row }">v{{ row.version }}</template>
        </el-table-column>
        <el-table-column label="数据库类型" width="110" align="center">
          <template #default="{ row }">{{ dialectLabel(row.dialect) }}</template>
        </el-table-column>
        <el-table-column label="输出字段" width="100" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="showColumns(row)">
              {{ columnCounts[row.id] ?? '查看' }}
            </el-button>
          </template>
        </el-table-column>
        <el-table-column label="下游引用" width="90" align="center">
          <template #default="{ row }">{{ row.downstreamCount || 0 }}</template>
        </el-table-column>
        <el-table-column label="发布时间" width="170">
          <template #default="{ row }">{{ row.publishedTime || '—' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="330" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openPreview(row)">数据预览</el-button>
            <el-button link type="primary" @click="openSql(row)">查看 SQL</el-button>
            <el-button link type="primary" @click="openCanvas(row)">打开画布</el-button>
            <el-button link type="primary" @click="openBuildReport(row)">构建报表</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无已发布模型，请先到「建模画布」发布模型" />
        </template>
      </el-table>
    </el-card>

    <!-- 数据预览 -->
    <el-dialog v-model="previewVisible" :title="`数据预览 - ${previewTitle}`" width="900px">
      <div v-if="previewResult">
        <div class="meta-line">
          <el-tag size="small" type="success" effect="plain">返回 {{ previewResult.rowCount }} 行{{ previewResult.truncated ? '（已截断）' : '' }}</el-tag>
          <span>耗时 {{ previewResult.durationMs }} ms</span>
          <span>数据库类型 {{ dialectLabel(previewResult.dialect) }}</span>
        </div>
        <el-table :data="previewTableRows" size="small" border stripe max-height="420" class="mt-8px">
          <el-table-column
            v-for="(c, idx) in previewResult.columns || []"
            :key="c.name + idx"
            :label="c.name"
            min-width="120"
            show-overflow-tooltip
          >
            <template #default="{ row }">{{ formatCell(row['c' + idx]) }}</template>
          </el-table-column>
        </el-table>
      </div>
      <div v-else-if="previewLoading" class="loading-line">正在执行查询…</div>
    </el-dialog>

    <!-- SQL -->
    <el-dialog v-model="sqlVisible" title="宽表 SQL" width="820px">
      <template v-if="sqlResult">
        <div class="meta-line">
          <el-tag size="small" effect="plain">{{ dialectLabel(sqlResult.dialect) }}</el-tag>
          <span>输出节点：<b class="mono">{{ sqlResult.outputNodeId }}</b></span>
          <el-button size="small" class="ml-auto" @click="copyText(sqlResult.sql)">复制</el-button>
        </div>
        <pre class="code-block">{{ sqlResult.sql }}</pre>
      </template>
    </el-dialog>

    <!-- 输出字段 -->
    <el-dialog v-model="colsVisible" :title="`输出字段 - ${colsTitle}`" width="620px">
      <el-table :data="colsResult?.columns || []" size="small" border stripe max-height="420">
        <el-table-column type="index" label="#" width="50" />
        <el-table-column prop="name" label="字段名" min-width="180" />
        <el-table-column prop="type" label="类型" width="130" />
        <el-table-column label="血缘来源" min-width="220">
          <template #default="{ row }">
            <span class="mono small">{{ (row.sources || []).join(', ') || '—' }}</span>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>

    <!-- 构建报表 -->
    <BuildReportDialog ref="buildReportRef" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ModelingApi } from '@/api/modeling'
import BuildReportDialog from './BuildReportDialog.vue'

defineOptions({ name: 'ModelingWideTable' })

const router = useRouter()
const loading = ref(false)
const list = ref<any[]>([])
const columnCounts = reactive<Record<number, any>>({})

const totalDownstream = computed(() => list.value.reduce((s, r) => s + (r.downstreamCount || 0), 0))
const latestCode = computed(() => (list.value.length ? list.value[0].code : ''))

const dialectLabel = (d: string) => (d === 'postgresql' ? 'PostgreSQL' : d === 'duckdb' ? 'DuckDB' : d === 'oracle' ? 'Oracle' : d === 'dm' ? '达梦 DM' : 'MySQL')

const loadList = async () => {
  loading.value = true
  try {
    list.value = (await ModelingApi.listModels({ status: 'PUBLISHED' })) || []
  } finally {
    loading.value = false
  }
}

const previewVisible = ref(false)
const previewLoading = ref(false)
const previewResult = ref<any>(null)
const previewTitle = ref('')

const previewTableRows = computed(() => {
  const rows = previewResult.value?.rows || []
  return rows.map((row: any[]) => {
    const o: Record<string, any> = {}
    row.forEach((v, i) => (o['c' + i] = v))
    return o
  })
})

const formatCell = (v: any) => {
  if (v === null || v === undefined) return 'NULL'
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

const openPreview = async (row: any) => {
  previewTitle.value = row.name
  previewResult.value = null
  previewVisible.value = true
  previewLoading.value = true
  try {
    previewResult.value = await ModelingApi.preview({ modelId: row.id, limit: 50 })
  } catch (e) {
    previewVisible.value = false
  } finally {
    previewLoading.value = false
  }
}

const sqlVisible = ref(false)
const sqlResult = ref<any>(null)
const openSql = async (row: any) => {
  sqlResult.value = await ModelingApi.compile({ modelId: row.id })
  sqlVisible.value = true
}

const openCanvas = (row: any) => {
  router.push({ path: '/modeling/canvas', query: { id: row.id } })
}

const buildReportRef = ref()
const openBuildReport = (row: any) => {
  buildReportRef.value?.open(row)
}

const colsVisible = ref(false)
const colsResult = ref<any>(null)
const colsTitle = ref('')
const showColumns = async (row: any) => {
  colsTitle.value = row.name
  colsResult.value = await ModelingApi.modelColumns(row.id)
  columnCounts[row.id] = colsResult.value?.columns?.length ?? 0
  colsVisible.value = true
}

const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text || '')
    ElMessage.success('已复制')
  } catch (e) {
    ElMessage.warning('复制失败')
  }
}

onMounted(loadList)
</script>

<style scoped lang="scss">
.modeling-wide-page {
  padding: 14px 16px 24px;
}

.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 12px;
}

.page-title {
  font-size: 18px;
  font-weight: 700;
}

.page-sub {
  margin-top: 4px;
  font-size: 12.5px;
  color: var(--el-text-color-secondary);
}

.stat-row {
  margin-bottom: 12px;
}

.stat-card {
  padding: 12px 16px;
  border-radius: 8px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);

  .stat-label {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .stat-value {
    margin-top: 4px;
    font-size: 22px;
    font-weight: 700;
    color: #2563eb;

    span {
      margin-left: 3px;
      font-size: 12px;
      font-weight: 400;
      color: var(--el-text-color-secondary);
    }

    &.date {
      font-size: 15px;
      line-height: 33px;
      font-family: Consolas, Monaco, monospace;
    }
  }
}

.table-card :deep(.el-card__body) {
  padding: 8px 12px 12px;
}

.name-cell {
  font-weight: 600;
  font-size: 13px;
}

.sub-line {
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
  margin-top: 2px;
}

.mono {
  font-family: Consolas, Monaco, monospace;
}

.small {
  font-size: 11.5px;
}

.meta-line {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.ml-auto { margin-left: auto; }
.mt-8px { margin-top: 8px; }

.code-block {
  margin: 8px 0 0;
  padding: 14px;
  border-radius: 8px;
  background: #0f172a;
  color: #e2e8f0;
  font-family: Consolas, Monaco, monospace;
  font-size: 12.5px;
  line-height: 1.65;
  white-space: pre-wrap;
  word-break: break-all;
  max-height: 440px;
  overflow: auto;
}

.loading-line {
  padding: 30px 0;
  text-align: center;
  color: var(--el-text-color-secondary);
}
</style>
