<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="audit-toolbar">
        <div class="audit-toolbar-l">
          <span class="audit-title">项目列表</span>
        </div>
        <div class="audit-toolbar-r">
          <el-button type="primary" @click="goCreate"><Icon icon="ep:plus" class="mr-4px" />新增</el-button>
          <el-button @click="exportList"><Icon icon="ep:download" class="mr-4px" />导出</el-button>
          <el-button :type="showFilter ? 'primary' : 'default'" plain @click="showFilter = !showFilter">
            <Icon icon="ep:filter" class="mr-4px" />筛选
          </el-button>
          <el-dropdown trigger="click" @command="onMoreCommand">
            <el-button>更多<Icon icon="ep:arrow-down" class="ml-4px" /></el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="exportAll">导出全部项目</el-dropdown-item>
                <el-dropdown-item command="favOnly">仅看收藏项目</el-dropdown-item>
                <el-dropdown-item command="reset" divided>恢复演示数据</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-input v-model="keyword" placeholder="搜索项目名称" clearable style="width: 200px">
            <template #prefix><Icon icon="ep:search" /></template>
          </el-input>
        </div>
      </div>

      <div class="audit-toolbar">
        <AuditChips v-model="statusFilter" :options="statusOptions" />
      </div>
      <!-- 项目类型标签（左）与三种视图切换（右，位于表格操作列正上方）同一行左右对齐 -->
      <div class="audit-toolbar audit-type-bar">
        <AuditChips v-model="typeFilter" :options="typeOptions" />
        <AuditChips v-model="viewMode" :options="viewOptions" class="audit-view-chips" />
      </div>

      <div v-if="showFilter" class="audit-filter-panel">
        <el-form inline @submit.prevent>
          <el-form-item label="项目阶段">
            <el-select v-model="filters.stage" placeholder="全部" clearable style="width: 120px">
              <el-option v-for="s in PROJECT_STAGES" :key="s" :label="s" :value="s" />
            </el-select>
          </el-form-item>
          <el-form-item label="被审计单位">
            <el-select v-model="filters.unit" placeholder="全部" clearable style="width: 150px">
              <el-option v-for="u in unitOptions" :key="u" :label="u" :value="u" />
            </el-select>
          </el-form-item>
          <el-form-item label="年度">
            <el-select v-model="filters.year" placeholder="全部" clearable style="width: 100px">
              <el-option v-for="y in [2025, 2026, 2027]" :key="y" :label="`${y}年`" :value="y" />
            </el-select>
          </el-form-item>
          <el-form-item label="组织形式">
            <el-select v-model="filters.orgForm" placeholder="全部" clearable style="width: 140px">
              <el-option label="自主审计" value="自主审计" />
              <el-option label="委托第三方审计" value="委托第三方审计" />
            </el-select>
          </el-form-item>
          <el-form-item label="我的角色">
            <el-select v-model="filters.role" placeholder="全部" clearable style="width: 100px">
              <el-option v-for="r in ['组长', '主审', '组员']" :key="r" :label="r" :value="r" />
            </el-select>
          </el-form-item>
        </el-form>
        <el-button link type="primary" @click="clearFilter">清空筛选</el-button>
        <el-button link @click="showFilter = false">收起</el-button>
      </div>

      <!-- 列表视图 -->
      <template v-if="viewMode === 'list'">
        <el-table :data="pagedList" stripe size="small" style="width: 100%">
          <el-table-column type="index" label="序号" width="54" align="center" fixed="left" />
          <el-table-column label="项目名称" min-width="250" fixed="left" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="name-cell">
                <Icon
                  :icon="row.favored ? 'ep:star-filled' : 'ep:star'"
                  class="star"
                  :class="{ on: row.favored }"
                  @click.stop="handleFav(row)"
                />
                <span class="audit-link" @click="goDetail(row.id)">{{ row.name }}</span>
              </span>
            </template>
          </el-table-column>
          <el-table-column label="项目阶段" width="90">
            <template #default="{ row }">
              <span class="stage-cell"><i class="audit-dot" :class="statusDotClass(row.status)" />{{ row.stage }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="typeName" label="项目类型" width="140" show-overflow-tooltip />
          <el-table-column prop="auditedUnit" label="被审计单位" width="110" show-overflow-tooltip />
          <el-table-column prop="orgForm" label="组织形式" width="120" />
          <el-table-column label="中介机构" width="160" show-overflow-tooltip>
            <template #default="{ row }">{{ row.agency || '—' }}</template>
          </el-table-column>
          <el-table-column prop="reason" label="审计原因/依据" min-width="220" show-overflow-tooltip />
          <el-table-column prop="implUnit" label="审计实施单位" width="100" />
          <el-table-column prop="myRole" label="我的角色" width="76" align="center" />
          <el-table-column label="项目成员" min-width="160" show-overflow-tooltip>
            <template #default="{ row }">{{ row.members[0] }}<span v-if="row.members.length > 1"> +{{ row.members.length - 1 }}</span></template>
          </el-table-column>
          <el-table-column prop="actualStart" label="实际启动时间" width="100" align="center" />
          <el-table-column prop="actualEnd" label="实际审结时间" width="100" align="center" />
          <el-table-column prop="no" label="项目编号" width="106" />
          <el-table-column label="工程名称" min-width="170" show-overflow-tooltip>
            <template #default="{ row }">{{ row.envName || '—' }}</template>
          </el-table-column>
          <el-table-column label="工程类型" width="104">
            <template #default="{ row }">{{ row.envType || '—' }}</template>
          </el-table-column>
          <el-table-column label="合同金额" width="108" align="right">
            <template #default="{ row }">{{ row.contractAmount ? fmtMoney(row.contractAmount) : '—' }}</template>
          </el-table-column>
          <el-table-column label="送审金额" width="108" align="right">
            <template #default="{ row }">{{ row.submitAmount ? fmtMoney(row.submitAmount) : '—' }}</template>
          </el-table-column>
          <el-table-column label="超合同报审比例" width="108" align="center">
            <template #default="{ row }">{{ row.overRatio ? row.overRatio + '%' : '—' }}</template>
          </el-table-column>
          <el-table-column prop="createdAt" label="创建时间" width="150" />
          <el-table-column prop="createDept" label="创建部门" width="86" />
          <el-table-column label="年度" width="64" align="center">
            <template #default="{ row }">{{ row.year }}</template>
          </el-table-column>
          <el-table-column label="操作" width="150" fixed="right">
            <template #default="{ row }">
              <div class="audit-row-acts">
                <el-button link type="primary" size="small" @click="goDetail(row.id)">查看</el-button>
                <el-button v-if="row.status === '未启动'" link type="success" size="small" @click="handleStart(row)">启动项目</el-button>
                <el-button v-if="row.status !== '已归档'" link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
              </div>
            </template>
          </el-table-column>
          <template #empty>
            <div class="audit-sub" style="padding: 18px 0">暂无匹配的审计项目</div>
          </template>
        </el-table>
        <div class="audit-table-foot">
          <span>共 {{ filteredList.length }} 个项目 · 横向滚动查看全部字段（项目名称与操作列固定）</span>
          <el-pagination v-model:current-page="page" :page-size="pageSize" :total="filteredList.length" layout="total, prev, pager, next" small background />
        </div>
      </template>

      <!-- 看板视图 -->
      <div v-else-if="viewMode === 'board'" class="audit-board">
        <div v-for="col in boardCols" :key="col.status" class="audit-board-col">
          <div class="audit-board-col-h">
            <span><i class="audit-dot" :class="statusDotClass(col.status)" />{{ col.status }}</span>
            <span class="audit-sub">{{ col.list.length }}</span>
          </div>
          <div v-for="p in col.list" :key="p.id" class="audit-board-card" @click="goDetail(p.id)">
            <div class="nm">{{ p.name }}</div>
            <div class="audit-sub" style="margin-bottom: 6px">{{ p.typeName }} · {{ p.auditedUnit }}</div>
            <div class="board-progress"><i :style="{ width: Math.min(100, p.progressPct) + '%' }" /></div>
            <div class="board-meta">
              <span>{{ p.year }} 年</span>
              <span>{{ p.progressPct }}%</span>
            </div>
          </div>
          <div v-if="!col.list.length" class="audit-sub" style="padding: 14px 0; text-align: center">暂无项目</div>
        </div>
      </div>

      <!-- 甘特图视图 -->
      <div v-else class="audit-gantt">
        <div class="audit-gantt-row gantt-head">
          <div class="audit-gantt-name">项目名称</div>
          <div class="gantt-axis">
            <span v-for="m in axisMonths" :key="m">{{ m }}</span>
          </div>
        </div>
        <div v-for="p in filteredList" :key="p.id" class="audit-gantt-row">
          <div class="audit-gantt-name">
            <span class="audit-link" @click="goDetail(p.id)">{{ p.name }}</span>
          </div>
          <div class="audit-gantt-track">
            <div
              class="audit-gantt-bar"
              :class="p.status === '进行中' ? '' : p.status === '已归档' ? 'success' : 'warn'"
              :style="ganttStyle(p)"
              :title="`${p.planStart} ~ ${p.planEnd}`"
            >
              {{ p.planStart }} ~ {{ p.planEnd }}
            </div>
          </div>
        </div>
      </div>
    </el-card>

    <ProjectStartDialog v-model="startVisible" :project-id="startId" />
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import AuditChips, { type ChipOption } from '../shared/AuditChips.vue'
import ProjectStartDialog from '../shared/ProjectStartDialog.vue'
import {
  auditState,
  deleteProject,
  exportCsv,
  fmtMoney,
  resetAuditState,
  statusDotClass,
  toggleFav
} from '../shared/auditStore'
import { PROJECT_CATEGORIES, PROJECT_STAGES, type AuditProject } from '../shared/auditSeed'

const router = useRouter()

const viewMode = ref<'list' | 'board' | 'gantt'>('list')
const viewOptions: ChipOption[] = [
  { label: '列表', value: 'list' },
  { label: '看板', value: 'board' },
  { label: '甘特图', value: 'gantt' }
]

const statusFilter = ref('全部')
const typeFilter = ref('全部')
const keyword = ref('')
const showFilter = ref(false)
const favOnly = ref(false)
const page = ref(1)
const pageSize = 8
const filters = reactive({ stage: '', unit: '', year: '' as number | '', orgForm: '', role: '' })

const statusOptions = computed<ChipOption[]>(() => {
  const all = auditState.projects
  return [
    { label: '全部', value: '全部', count: all.length },
    ...['未启动', '进行中', '已归档'].map((s) => ({ label: s, value: s, count: all.filter((p) => p.status === s).length }))
  ]
})
const typeOptions = computed<ChipOption[]>(() => {
  const all = auditState.projects
  return [
    { label: '全部类型', value: '全部', count: all.length },
    ...PROJECT_CATEGORIES.map((c) => ({ label: c, value: c, count: all.filter((p) => p.category === c).length }))
  ]
})
const unitOptions = computed(() => Array.from(new Set(auditState.projects.map((p) => p.auditedUnit))))

const filteredList = computed(() => {
  return auditState.projects.filter((p) => {
    if (favOnly.value && !p.favored) return false
    if (statusFilter.value !== '全部' && p.status !== statusFilter.value) return false
    if (typeFilter.value !== '全部' && p.category !== typeFilter.value) return false
    if (filters.stage && p.stage !== filters.stage) return false
    if (filters.unit && p.auditedUnit !== filters.unit) return false
    if (filters.year && p.year !== filters.year) return false
    if (filters.orgForm && p.orgForm !== filters.orgForm) return false
    if (filters.role && p.myRole !== filters.role) return false
    if (keyword.value.trim() && !`${p.name}${p.no}`.includes(keyword.value.trim())) return false
    return true
  })
})
const pagedList = computed(() => {
  const list = filteredList.value
  const max = Math.max(1, Math.ceil(list.length / pageSize))
  if (page.value > max) page.value = max
  return list.slice((page.value - 1) * pageSize, page.value * pageSize)
})

const boardCols = computed(() =>
  ['未启动', '进行中', '已归档'].map((s) => ({ status: s, list: filteredList.value.filter((p) => p.status === s) }))
)

/* 甘特图：2026-01 ~ 2028-06 共 30 个月 */
const AXIS_START = new Date(2026, 0, 1).getTime()
const AXIS_END = new Date(2028, 6, 1).getTime()
const axisMonths = ['2026-01', '2026-07', '2027-01', '2027-07', '2028-01', '2028-06']
const ganttStyle = (p: AuditProject) => {
  const s = new Date(p.planStart.replace(/-/g, '/')).getTime()
  const e = new Date(p.planEnd.replace(/-/g, '/')).getTime()
  if (Number.isNaN(s) || Number.isNaN(e)) return { left: '0%', width: '0%' }
  const left = Math.max(0, Math.min(100, ((s - AXIS_START) / (AXIS_END - AXIS_START)) * 100))
  const right = Math.max(0, Math.min(100, ((e - AXIS_START) / (AXIS_END - AXIS_START)) * 100))
  return { left: left + '%', width: Math.max(2, right - left) + '%' }
}

const clearFilter = () => {
  filters.stage = ''
  filters.unit = ''
  filters.year = ''
  filters.orgForm = ''
  filters.role = ''
}

const goCreate = () => router.push('/audit/project/create')
const goDetail = (id: string) => router.push({ path: '/audit/project/detail', query: { id } })

const handleFav = (row: AuditProject) => {
  toggleFav(row.id)
  ElMessage.success(row.favored ? '已收藏' : '已取消收藏')
}

const startVisible = ref(false)
const startId = ref('')

const handleStart = (row: AuditProject) => {
  startId.value = row.id
  startVisible.value = true
}

const handleDelete = async (row: AuditProject) => {
  try {
    await ElMessageBox.confirm(`确认删除项目「${row.name}」？删除后不可恢复。`, '删除项目', { type: 'warning' })
    deleteProject(row.id)
    ElMessage.success('项目已删除')
  } catch (e) {
    /* 取消 */
  }
}

const exportList = () => {
  exportCsv(
    '审计项目列表.csv',
    ['序号', '项目名称', '项目阶段', '项目类型', '被审计单位', '组织形式', '中介机构', '审计原因/依据', '审计实施单位', '我的角色', '项目成员', '实际启动时间', '实际审结时间', '项目编号', '工程名称', '工程类型', '合同金额', '送审金额', '超合同报审比例', '创建时间', '创建部门', '年度'],
    filteredList.value.map((p, i) => [i + 1, p.name, p.stage, p.typeName, p.auditedUnit, p.orgForm, p.agency, p.reason, p.implUnit, p.myRole, p.members.join('、'), p.actualStart, p.actualEnd, p.no, p.envName, p.envType, p.contractAmount, p.submitAmount, p.overRatio, p.createdAt, p.createDept, p.year])
  )
  ElMessage.success(`已导出 ${filteredList.value.length} 个项目`)
}

const onMoreCommand = (cmd: string) => {
  if (cmd === 'exportAll') {
    exportCsv(
      '全部审计项目.csv',
      ['序号', '项目名称', '项目阶段', '项目类型', '被审计单位', '项目编号', '年度'],
      auditState.projects.map((p, i) => [i + 1, p.name, p.stage, p.typeName, p.auditedUnit, p.no, p.year])
    )
    ElMessage.success('已导出全部项目')
  } else if (cmd === 'favOnly') {
    favOnly.value = !favOnly.value
    ElMessage.info(favOnly.value ? '已切换为仅看收藏项目' : '已显示全部项目')
  } else if (cmd === 'reset') {
    resetAuditState()
    ElMessage.success('已恢复演示数据')
  }
}
</script>

<style scoped>
.audit-type-bar {
  align-items: flex-start;
}
.audit-view-chips {
  margin-left: auto;
  flex-shrink: 0;
}
.name-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
}
.star {
  cursor: pointer;
  color: var(--el-text-color-placeholder);
  flex-shrink: 0;
  font-size: 15px;
}
.star.on {
  color: #f7ba2a;
}
.stage-cell {
  display: inline-flex;
  align-items: center;
  white-space: nowrap;
}
.board-progress {
  height: 5px;
  border-radius: 3px;
  background: var(--el-fill-color);
  overflow: hidden;
  margin-bottom: 6px;
}
.board-progress i {
  display: block;
  height: 100%;
  background: var(--el-color-primary);
  border-radius: 3px;
}
.board-meta {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.gantt-head .gantt-axis {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 10px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.mr-4px {
  margin-right: 4px;
}
.ml-4px {
  margin-left: 4px;
}
</style>
