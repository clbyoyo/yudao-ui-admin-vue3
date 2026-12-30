<template>
  <div class="ver-page">
    <div class="toolbar">
      <el-select v-model="ontologyId" class="w-220" placeholder="选择本体" @change="loadList">
        <el-option v-for="o in ontologies" :key="o.id" :label="o.name" :value="o.id!" />
      </el-select>
      <el-button :disabled="!ontologyId" @click="loadList">
        <Icon icon="ep:refresh" class="mr-5px" />刷新
      </el-button>
      <div class="spacer"></div>
      <el-button
        type="primary"
        :disabled="!ontologyId"
        :loading="creating"
        v-hasPermi="['ai1:ontology:version:create']"
        @click="handleCreate"
      >
        <Icon icon="ep:camera" class="mr-5px" />创建版本快照
      </el-button>
    </div>

    <el-alert
      class="tip"
      type="info"
      :closable="false"
      show-icon
      title="版本 = 当前 Schema 的全量冻结，不参与运行时查询；对比与发布都基于快照，可随时回看历史结构。"
    />

    <el-table :data="list" v-loading="loading" size="default" row-key="id">
      <el-table-column prop="version" label="版本" width="100">
        <template #default="{ row }">
          <span class="ver-no">{{ row.version }}</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="140">
        <template #default="{ row }">
          <el-tag v-if="row.published" type="success" size="small" effect="light">已发布</el-tag>
          <el-tag v-else type="info" size="small" effect="plain">草稿</el-tag>
          <div class="publish-time" v-if="row.publishTime">
            {{ formatDate(row.publishTime, 'MM-DD HH:mm') }}
          </div>
        </template>
      </el-table-column>
      <el-table-column label="结构规模" min-width="200">
        <template #default="{ row }">
          <span class="stat">对象类型 {{ row.objectTypeCount || 0 }}</span>
          <span class="stat">属性 {{ row.propertyCount || 0 }}</span>
          <span class="stat">关系类型 {{ row.linkTypeCount || 0 }}</span>
          <span class="stat">实例 {{ row.objectCount || 0 }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="changeSummary" label="变更摘要" min-width="220" show-overflow-tooltip>
        <template #default="{ row }">
          <span :class="{ 'same': row.changeSummary === '与上一版本一致' }">{{ row.changeSummary || '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="创建时间" width="150">
        <template #default="{ row }">{{ formatDate(row.createTime, 'YYYY-MM-DD HH:mm') }}</template>
      </el-table-column>
      <el-table-column label="操作" width="220" fixed="right" class-name="op-col">
        <template #default="{ row, $index }">
          <el-button link type="primary" @click="openCompare(row)">对比</el-button>
          <el-button link type="primary" @click="openSnapshot(row)">快照</el-button>
          <el-button
            v-if="!row.published"
            link
            type="success"
            v-hasPermi="['ai1:ontology:version:publish']"
            @click="handlePublish(row)"
          >
            发布
          </el-button>
          <el-button
            link
            type="danger"
            v-hasPermi="['ai1:ontology:version:delete']"
            @click="handleDelete(row, $index)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
      <template #empty>
        <el-empty description="还没有版本快照，点击右上角「创建版本快照」冻结当前结构" :image-size="80" />
      </template>
    </el-table>

    <!-- 对比弹窗 -->
    <el-dialog v-model="diffVisible" title="版本对比" width="820px" append-to-body>
      <div v-if="diff" class="diff-head">
        <span class="diff-ver">{{ diff.baseVersion || '（无更早版本）' }}</span>
        <Icon icon="ep:right" class="diff-arrow" />
        <span class="diff-ver is-target">{{ diff.targetVersion }}</span>
        <el-tag v-if="!diff.changed" type="success" effect="light" size="small">与基线一致</el-tag>
        <el-tag v-else type="warning" effect="light" size="small">{{ diff.summary }}</el-tag>
      </div>
      <div v-if="diff" class="diff-body">
        <div class="diff-col">
          <div class="diff-title">对象类型</div>
          <div v-if="!hasObjectDiff" class="diff-empty">无变化</div>
          <template v-else>
            <div v-for="i in diff.objectTypes.added" :key="'oa' + i.code" class="diff-line add">
              + {{ i.name }} <span class="mono">{{ i.code }}</span>
            </div>
            <div v-for="i in diff.objectTypes.removed" :key="'or' + i.code" class="diff-line del">
              − {{ i.name }} <span class="mono">{{ i.code }}</span>
            </div>
            <div v-for="m in diff.objectTypes.changed" :key="'oc' + m.code" class="diff-block">
              <div class="diff-line mod">~ {{ m.name }} <span class="mono">{{ m.code }}</span></div>
              <div class="diff-sub">
                <div v-for="p in m.propertiesAdded" :key="'pa' + p.code" class="diff-line add small">
                  + 属性 {{ p.name }} <span class="mono">{{ p.code }}</span>
                </div>
                <div v-for="p in m.propertiesRemoved" :key="'pr' + p.code" class="diff-line del small">
                  − 属性 {{ p.name }} <span class="mono">{{ p.code }}</span>
                </div>
                <div v-for="p in m.propertiesChanged" :key="'pc' + p.code" class="diff-line mod small">
                  ~ 属性 {{ p.name }}：{{ p.detail }}
                </div>
              </div>
            </div>
          </template>
        </div>
        <div class="diff-col">
          <div class="diff-title">关系类型</div>
          <div v-if="!hasLinkDiff" class="diff-empty">无变化</div>
          <template v-else>
            <div v-for="i in diff.linkTypes.added" :key="'la' + i.code" class="diff-line add">
              + {{ i.name }} <span class="mono">{{ i.code }}</span>
            </div>
            <div v-for="i in diff.linkTypes.removed" :key="'lr' + i.code" class="diff-line del">
              − {{ i.name }} <span class="mono">{{ i.code }}</span>
            </div>
            <div v-for="i in diff.linkTypes.changed" :key="'lc' + i.code" class="diff-line mod">
              ~ {{ i.name }} <span class="mono">{{ i.code }}</span>
            </div>
          </template>
        </div>
      </div>
      <template #footer>
        <el-button @click="diffVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 快照弹窗 -->
    <el-dialog v-model="snapshotVisible" title="版本快照（JSON）" width="760px" append-to-body>
      <div class="snapshot-meta" v-if="snapshotRow">
        <el-tag size="small" effect="plain">{{ snapshotRow.version }}</el-tag>
        <span class="muted">冻结于 {{ formatDate(snapshotRow.createTime, 'YYYY-MM-DD HH:mm') }}</span>
      </div>
      <pre class="snapshot-pre">{{ prettySnapshot }}</pre>
      <template #footer>
        <el-button @click="snapshotVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { OntologyApi, type OntologyVO, type VersionVO, type VersionDiffVO } from '@/api/ai1/ontology'
import { formatDate } from '@/utils/formatTime'
import { ElMessage, ElMessageBox } from 'element-plus'

defineOptions({ name: 'OntologyVersion' })

const route = useRoute()

const ontologies = ref<OntologyVO[]>([])
const ontologyId = ref<number>()
const list = ref<VersionVO[]>([])
const loading = ref(false)
const creating = ref(false)

const diffVisible = ref(false)
const diff = ref<VersionDiffVO | null>(null)
const snapshotVisible = ref(false)
const snapshotRow = ref<VersionVO | null>(null)

const hasObjectDiff = computed(() => {
  const d = diff.value?.objectTypes
  return !!d && (d.added.length > 0 || d.removed.length > 0 || d.changed.length > 0)
})
const hasLinkDiff = computed(() => {
  const d = diff.value?.linkTypes
  return !!d && (d.added.length > 0 || d.removed.length > 0 || d.changed.length > 0)
})
const prettySnapshot = computed(() => {
  if (!snapshotRow.value?.snapshot) return '（快照为空）'
  try {
    return JSON.stringify(JSON.parse(snapshotRow.value.snapshot), null, 2)
  } catch {
    return snapshotRow.value.snapshot
  }
})

const loadOntologies = async () => {
  ontologies.value = (await OntologyApi.getList()) || []
  const fromQuery = Number(route.query.ontologyId)
  if (fromQuery) {
    ontologyId.value = fromQuery
  } else if (ontologies.value.length && !ontologyId.value) {
    ontologyId.value = ontologies.value[0].id
  }
}

const loadList = async () => {
  if (!ontologyId.value) {
    list.value = []
    return
  }
  loading.value = true
  try {
    list.value = (await OntologyApi.getVersionList(ontologyId.value)) || []
  } finally {
    loading.value = false
  }
}

const handleCreate = async () => {
  if (!ontologyId.value) return
  creating.value = true
  try {
    const res = await OntologyApi.createVersion(ontologyId.value)
    ElMessage.success(`已创建 ${res.version}：${res.changeSummary || ''}`)
    await loadList()
  } finally {
    creating.value = false
  }
}

const openCompare = async (row: VersionVO) => {
  const res = await OntologyApi.compareVersion(row.id!)
  diff.value = res
  diffVisible.value = true
}

const openSnapshot = async (row: VersionVO) => {
  const detail = await OntologyApi.getVersion(row.id!)
  snapshotRow.value = detail
  snapshotVisible.value = true
}

const handlePublish = async (row: VersionVO) => {
  await ElMessageBox.confirm(
    `确认发布 ${row.version}？发布后作为当前对外版本，结构可继续迭代但该版本快照保持不变。`,
    '发布版本',
    { type: 'warning', confirmButtonText: '发布', cancelButtonText: '取消' }
  )
  await OntologyApi.publishVersion(row.id!)
  ElMessage.success(`${row.version} 已发布`)
  await loadList()
}

const handleDelete = async (row: VersionVO, index: number) => {
  await ElMessageBox.confirm(`确认删除版本 ${row.version}？`, '删除版本', {
    type: 'warning',
    confirmButtonText: '删除',
    cancelButtonText: '取消'
  })
  await OntologyApi.deleteVersion(row.id!)
  ElMessage.success('已删除')
  list.value.splice(index, 1)
}

onMounted(async () => {
  await loadOntologies()
  await loadList()
})
</script>

<style scoped>
:deep(.op-col .cell) {
  display: flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}
:deep(.op-col .el-button + .el-button) {
  margin-left: 0;
}

.ver-page {
  padding: 16px;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.spacer {
  flex: 1;
}

.tip {
  margin-bottom: 12px;
}

.ver-no {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-weight: 600;
}

.stat {
  display: inline-block;
  margin-right: 12px;
  font-size: 12px;
  color: var(--el-text-color-regular);
}

.muted {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.publish-time {
  margin-top: 2px;
  font-size: 11px;
  color: var(--el-text-color-secondary);
}

.same {
  color: var(--el-text-color-secondary);
}

.diff-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  margin-bottom: 14px;
}

.diff-ver {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-weight: 600;
  font-size: 15px;
}

.diff-ver.is-target {
  color: var(--el-color-primary);
}

.diff-arrow {
  color: var(--el-text-color-placeholder);
}

.diff-body {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 18px;
  max-height: 460px;
  overflow: auto;
}

.diff-title {
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 8px;
  color: var(--el-text-color-primary);
}

.diff-empty {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.diff-line {
  font-size: 13px;
  padding: 3px 0;
  line-height: 1.5;
}

.diff-line.small {
  font-size: 12px;
}

.diff-line.add {
  color: var(--el-color-success);
}

.diff-line.del {
  color: var(--el-color-danger);
}

.diff-line.mod {
  color: var(--el-color-warning);
}

.diff-block {
  margin: 6px 0 10px;
}

.diff-sub {
  padding-left: 14px;
  border-left: 2px solid var(--el-border-color-lighter);
  margin-left: 4px;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  opacity: 0.65;
}

.snapshot-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.snapshot-pre {
  margin: 0;
  padding: 12px;
  background: var(--el-fill-color-lighter);
  border-radius: 8px;
  max-height: 460px;
  overflow: auto;
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-all;
}

@media (max-width: 1000px) {
  .diff-body {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
