<template>
  <div class="page-container modeling-wp-page">
    <div class="page-head">
      <div>
        <div class="page-title">白皮书管理</div>
        <div class="page-sub">基于模型画布 IR、血缘与最终 SQL 一键生成模型白皮书，可在线预览、下载 HTML 或复制 Markdown</div>
      </div>
      <el-button @click="loadList"><Icon icon="ep:refresh" class="mr-4px" />刷新</el-button>
    </div>

    <el-card shadow="never" class="table-card">
      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column label="模型名称 / 编码" min-width="220">
          <template #default="{ row }">
            <div class="name-cell">{{ row.name }}</div>
            <div class="mono sub-line">{{ row.code }}</div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'PUBLISHED' ? 'success' : 'info'" effect="plain" size="small">
              {{ row.status === 'PUBLISHED' ? '已发布' : '草稿' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="版本" width="80" align="center">
          <template #default="{ row }">v{{ row.version }}</template>
        </el-table-column>
        <el-table-column label="数据库类型" width="110" align="center">
          <template #default="{ row }">{{ dialectLabel(row.dialect) }}</template>
        </el-table-column>
        <el-table-column label="节点数" width="90" align="center" prop="nodeCount" />
        <el-table-column label="最近更新" width="170" prop="updateTime" />
        <el-table-column label="操作" width="230" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" :loading="generatingId === row.id" @click="generate(row)">生成白皮书</el-button>
            <el-button link type="primary" @click="openCanvas(row)">打开画布</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无模型，请先到「建模画布」创建并保存模型" />
        </template>
      </el-table>
    </el-card>

    <el-dialog v-model="wpVisible" :title="`模型白皮书 - ${wp?.name || ''}`" width="980px" top="5vh">
      <template v-if="wp">
        <div class="wp-toolbar">
          <el-tag size="small" effect="plain" type="success">v{{ wp.version }}</el-tag>
          <el-tag size="small" effect="plain">{{ dialectLabel(wp.dialect) }}</el-tag>
          <span class="meta">生成时间 {{ wp.generatedAt }}</span>
          <div class="ml-auto">
            <el-button size="small" @click="copyMarkdown"><Icon icon="ep:copy-document" class="mr-4px" />复制 Markdown</el-button>
            <el-button size="small" type="primary" @click="downloadHtml"><Icon icon="ep:download" class="mr-4px" />下载 HTML</el-button>
          </div>
        </div>
        <div class="wp-frame" v-html="wp.html"></div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ModelingApi } from '@/api/modeling'

defineOptions({ name: 'ModelingWhitepaper' })

const router = useRouter()
const loading = ref(false)
const list = ref<any[]>([])
const generatingId = ref<number | null>(null)
const wpVisible = ref(false)
const wp = ref<any>(null)

const dialectLabel = (d: string) => (d === 'postgresql' ? 'PostgreSQL' : d === 'duckdb' ? 'DuckDB' : d === 'oracle' ? 'Oracle' : d === 'dm' ? '达梦 DM' : 'MySQL')

const loadList = async () => {
  loading.value = true
  try {
    list.value = (await ModelingApi.listModels({})) || []
  } finally {
    loading.value = false
  }
}

const generate = async (row: any) => {
  generatingId.value = row.id
  try {
    wp.value = await ModelingApi.whitepaper(row.id)
    wpVisible.value = true
  } finally {
    generatingId.value = null
  }
}

const openCanvas = (row: any) => {
  router.push({ path: '/modeling/canvas', query: { id: row.id } })
}

const copyMarkdown = async () => {
  if (!wp.value?.markdown) return
  try {
    await navigator.clipboard.writeText(wp.value.markdown)
    ElMessage.success('Markdown 已复制到剪贴板')
  } catch (e) {
    ElMessage.warning('复制失败')
  }
}

const downloadHtml = () => {
  if (!wp.value?.html) return
  const blob = new Blob([wp.value.html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${wp.value.code}_whitepaper_v${wp.value.version}.html`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

onMounted(loadList)
</script>

<style scoped lang="scss">
.modeling-wp-page {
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

.wp-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;

  .meta {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}

.ml-auto { margin-left: auto; }

.wp-frame {
  max-height: 66vh;
  overflow: auto;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: #fff;

  :deep(h1) {
    font-size: 22px;
    margin: 18px 20px 8px;
    padding-bottom: 8px;
    border-bottom: 2px solid #2563eb;
  }

  :deep(h2) {
    font-size: 16px;
    margin: 20px 20px 8px;
    color: #1e40af;
  }

  :deep(p),
  :deep(ol) {
    margin: 8px 20px;
    font-size: 13px;
    line-height: 1.75;
    color: #334155;
  }

  :deep(table) {
    width: calc(100% - 40px);
    margin: 8px 20px;
    border-collapse: collapse;
    font-size: 12.5px;
  }

  :deep(th),
  :deep(td) {
    border: 1px solid #d1d5db;
    padding: 6px 10px;
    text-align: left;
    vertical-align: top;
  }

  :deep(th) {
    background: #eff6ff;
    color: #1e3a8a;
  }

  :deep(pre) {
    margin: 8px 20px 18px;
    padding: 14px;
    border-radius: 8px;
    background: #0f172a;
    color: #e2e8f0;
    font-family: Consolas, Monaco, monospace;
    font-size: 12.5px;
    line-height: 1.65;
    overflow: auto;
  }

  :deep(.meta) {
    margin: 4px 20px 12px;
    font-size: 12px;
    color: #64748b;
  }
}
</style>
