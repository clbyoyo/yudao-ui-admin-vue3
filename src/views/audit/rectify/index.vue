<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="audit-toolbar">
        <div class="audit-toolbar-l">
          <span class="audit-title">整改管理</span>
        </div>
        <div class="audit-toolbar-r">
          <el-button type="primary" @click="goCreate"><Icon icon="ep:plus" class="mr-4px" />新建</el-button>
          <el-button @click="exportList"><Icon icon="ep:download" class="mr-4px" />导出</el-button>
          <el-button :type="showFilter ? 'primary' : 'default'" plain @click="showFilter = !showFilter">
            <Icon icon="ep:filter" class="mr-4px" />筛选
          </el-button>
          <el-input v-model="keyword" placeholder="搜索项目名称、ID 或单位" clearable style="width: 230px">
            <template #prefix><Icon icon="ep:search" /></template>
          </el-input>
        </div>
      </div>

      <div class="audit-toolbar">
        <AuditChips v-model="statusFilter" :options="statusOptions" />
      </div>
      <div class="audit-toolbar">
        <AuditChips v-model="typeFilter" :options="typeOptions" />
      </div>

      <div v-if="showFilter" class="audit-filter-panel">
        <el-form inline @submit.prevent>
          <el-form-item label="项目名称">
            <el-input v-model="filters.name" placeholder="请输入项目名称" clearable style="width: 170px" />
          </el-form-item>
          <el-form-item label="审计实施单位">
            <el-select v-model="filters.implUnit" placeholder="全部" clearable style="width: 150px">
              <el-option v-for="u in implUnitOptions" :key="u" :label="u" :value="u" />
            </el-select>
          </el-form-item>
          <el-form-item label="被审单位">
            <el-select v-model="filters.auditedUnit" placeholder="全部" clearable style="width: 150px">
              <el-option v-for="u in auditedUnitOptions" :key="u" :label="u" :value="u" />
            </el-select>
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="filters.status" placeholder="全部" clearable style="width: 110px">
              <el-option v-for="s in ['未启动', '整改中', '整改完成']" :key="s" :label="s" :value="s" />
            </el-select>
          </el-form-item>
          <el-form-item label="项目类型">
            <el-select v-model="filters.typeName" placeholder="全部" clearable style="width: 120px">
              <el-option v-for="t in RECTIFY_PROJECT_TYPES" :key="t" :label="t" :value="t" />
            </el-select>
          </el-form-item>
          <el-form-item label="审计年度">
            <el-select v-model="filters.year" placeholder="全部" clearable style="width: 100px">
              <el-option v-for="y in yearOptions" :key="y" :label="`${y}年`" :value="y" />
            </el-select>
          </el-form-item>
          <el-form-item label="整改进度">
            <el-select v-model="filters.progress" placeholder="全部" clearable style="width: 120px">
              <el-option label="0%" value="0" />
              <el-option label="1% - 50%" value="1-50" />
              <el-option label="51% - 99%" value="51-99" />
              <el-option label="100%" value="100" />
            </el-select>
          </el-form-item>
          <el-form-item label="创建时间">
            <el-date-picker
              v-model="filters.createdRange"
              type="daterange"
              value-format="YYYY-MM-DD"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              style="width: 250px"
            />
          </el-form-item>
        </el-form>
        <div>
          <el-button link type="primary" @click="clearFilter">清空筛选</el-button>
          <el-button link @click="showFilter = false">收起</el-button>
        </div>
      </div>

      <el-table :data="pagedList" stripe size="small" style="width: 100%">
        <el-table-column type="index" :index="rowIndex" label="序号" width="58" align="center" />
        <el-table-column label="项目名称" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="audit-link" @click="goDetail(row.id)">{{ row.name }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="issueTotal" label="问题总数" width="76" align="center" />
        <el-table-column prop="doneCount" label="已完成数" width="76" align="center" />
        <el-table-column label="整改进度" width="132">
          <template #default="{ row }">
            <div class="progress-cell">
              <el-progress :percentage="pct(row.doneCount, row.issueTotal)" :stroke-width="6" :show-text="false" style="flex: 1" />
              <span class="pct-txt">{{ pct(row.doneCount, row.issueTotal) }}%</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="86" align="center">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" effect="light" size="small">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="implUnit" label="审计实施单位" width="128" show-overflow-tooltip />
        <el-table-column prop="year" label="审计年度" width="74" align="center" />
        <el-table-column prop="auditedUnit" label="被审单位" width="128" show-overflow-tooltip />
        <el-table-column prop="no" label="项目ID" width="102" />
        <el-table-column prop="createdAt" label="创建时间" width="140" align="center" />
        <el-table-column label="操作" width="108" fixed="right">
          <template #default="{ row }">
            <div class="audit-row-acts">
              <el-button link type="primary" size="small" @click="goDetail(row.id)">查看</el-button>
              <el-button link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
        <template #empty>
          <div class="audit-sub" style="padding: 18px 0">暂无匹配的整改项目</div>
        </template>
      </el-table>

      <div class="audit-table-foot">
        <span>共 {{ filteredList.length }} 个整改项目</span>
        <el-pagination
          v-model:current-page="page"
          :page-size="pageSize"
          :total="filteredList.length"
          layout="total, prev, pager, next"
          small
          background
        />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import AuditChips, { type ChipOption } from '../shared/AuditChips.vue'
import {
  auditState,
  deleteRectify,
  exportCsv,
  pct,
  statusTagType
} from '../shared/auditStore'
import { RECTIFY_PROJECT_TYPES, type RectifyProject } from '../shared/auditSeed'

const router = useRouter()

const statusFilter = ref('全部')
const typeFilter = ref('全部')
const keyword = ref('')
const showFilter = ref(false)
const page = ref(1)
const pageSize = 10

const filters = reactive({
  name: '',
  implUnit: '',
  auditedUnit: '',
  status: '',
  typeName: '',
  year: '' as number | '',
  progress: '',
  createdRange: [] as string[]
})

const statusOptions = computed<ChipOption[]>(() => {
  const all = auditState.rectifyProjects
  return [
    { label: '全部', value: '全部', count: all.length },
    ...['未启动', '整改中', '整改完成'].map((s) => ({
      label: s,
      value: s,
      count: all.filter((r) => r.status === s).length
    }))
  ]
})
const typeOptions = computed<ChipOption[]>(() => {
  const all = auditState.rectifyProjects
  return RECTIFY_PROJECT_TYPES.map((t) => ({
    label: t,
    value: t,
    count: all.filter((r) => r.typeName === t).length
  }))
})
const implUnitOptions = computed(() => Array.from(new Set(auditState.rectifyProjects.map((r) => r.implUnit))))
const auditedUnitOptions = computed(() => Array.from(new Set(auditState.rectifyProjects.map((r) => r.auditedUnit))))
const yearOptions = computed(() => Array.from(new Set(auditState.rectifyProjects.map((r) => r.year))).sort((a, b) => b - a))

const matchProgress = (r: RectifyProject) => {
  const p = pct(r.doneCount, r.issueTotal)
  if (!filters.progress) return true
  if (filters.progress === '0') return p === 0
  if (filters.progress === '100') return p === 100
  const [min, max] = filters.progress.split('-').map(Number)
  return p >= min && p <= max
}

const filteredList = computed(() => {
  const kw = keyword.value.trim()
  return auditState.rectifyProjects.filter((r) => {
    if (statusFilter.value !== '全部' && r.status !== statusFilter.value) return false
    if (typeFilter.value !== '全部' && r.typeName !== typeFilter.value) return false
    if (kw && !`${r.name}${r.no}${r.auditedUnit}${r.implUnit}`.includes(kw)) return false
    if (filters.name && !r.name.includes(filters.name.trim())) return false
    if (filters.implUnit && r.implUnit !== filters.implUnit) return false
    if (filters.auditedUnit && r.auditedUnit !== filters.auditedUnit) return false
    if (filters.status && r.status !== filters.status) return false
    if (filters.typeName && r.typeName !== filters.typeName) return false
    if (filters.year && r.year !== filters.year) return false
    if (!matchProgress(r)) return false
    if (filters.createdRange?.length === 2) {
      const day = r.createdAt.slice(0, 10)
      if (day < filters.createdRange[0] || day > filters.createdRange[1]) return false
    }
    return true
  })
})

const pagedList = computed(() => {
  const list = filteredList.value
  const max = Math.max(1, Math.ceil(list.length / pageSize))
  if (page.value > max) page.value = max
  return list.slice((page.value - 1) * pageSize, page.value * pageSize)
})

const rowIndex = (i: number) => (page.value - 1) * pageSize + i + 1

const clearFilter = () => {
  filters.name = ''
  filters.implUnit = ''
  filters.auditedUnit = ''
  filters.status = ''
  filters.typeName = ''
  filters.year = ''
  filters.progress = ''
  filters.createdRange = []
}

const goCreate = () => router.push('/audit/rectify/create')
const goDetail = (id: string) => router.push({ path: '/audit/rectify/detail', query: { id } })

const handleDelete = async (row: RectifyProject) => {
  try {
    await ElMessageBox.confirm(`确认删除整改项目「${row.name}」？其下 ${row.issueTotal} 条问题及调整申请将一并删除。`, '删除整改项目', {
      type: 'warning'
    })
    deleteRectify(row.id)
    ElMessage.success('整改项目已删除')
  } catch (e) {
    /* 取消 */
  }
}

const exportList = () => {
  exportCsv(
    '整改项目列表.csv',
    ['序号', '项目名称', '问题总数', '已完成数', '整改进度', '状态', '审计实施单位', '审计年度', '被审单位', '项目ID', '创建时间'],
    filteredList.value.map((r, i) => [
      i + 1,
      r.name,
      r.issueTotal,
      r.doneCount,
      `${pct(r.doneCount, r.issueTotal)}%`,
      r.status,
      r.implUnit,
      r.year,
      r.auditedUnit,
      r.no,
      r.createdAt
    ])
  )
  ElMessage.success(`已导出 ${filteredList.value.length} 个整改项目`)
}
</script>

<style scoped>
.progress-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}
.pct-txt {
  width: 38px;
  text-align: right;
  font-size: 12px;
  color: var(--el-text-color-regular);
  flex-shrink: 0;
}
</style>
