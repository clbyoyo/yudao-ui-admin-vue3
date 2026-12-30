<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="audit-toolbar">
        <AuditChips v-model="statusFilter" :options="statusOptions" />
        <div class="audit-toolbar-r">
          <el-button type="primary" @click="goCreate"><Icon icon="ep:plus" class="mr-4px" />新建计划</el-button>
          <el-button :type="showFilter ? 'primary' : 'default'" plain @click="showFilter = !showFilter">
            <Icon icon="ep:filter" class="mr-4px" />筛选
          </el-button>
          <el-input v-model="keyword" placeholder="搜索计划名称" clearable style="width: 220px">
            <template #prefix><Icon icon="ep:search" /></template>
          </el-input>
        </div>
      </div>

      <div v-if="showFilter" class="audit-filter-panel">
        <el-form inline @submit.prevent>
          <el-form-item label="所属年度">
            <el-select v-model="filterYear" placeholder="全部年度" clearable style="width: 130px">
              <el-option v-for="y in [2025, 2026, 2027]" :key="y" :label="`${y}年`" :value="y" />
            </el-select>
          </el-form-item>
          <el-form-item label="创建人">
            <el-select v-model="filterCreator" placeholder="全部" clearable style="width: 140px">
              <el-option v-for="u in USERS" :key="u" :label="u" :value="u" />
            </el-select>
          </el-form-item>
        </el-form>
        <el-button link type="primary" @click="clearFilter">清空筛选</el-button>
        <el-button link @click="showFilter = false">收起</el-button>
      </div>

      <el-table :data="pagedList" stripe size="small" style="width: 100%">
        <el-table-column type="index" label="序号" width="58" align="center" />
        <el-table-column label="计划名称" min-width="230" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="audit-link" @click="goDetail(row.id)">{{ row.name }}</span>
          </template>
        </el-table-column>
        <el-table-column label="年度" width="76" align="center">
          <template #default="{ row }">{{ row.year }}</template>
        </el-table-column>
        <el-table-column label="状态" width="104" align="center">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" effect="light" size="small">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="deadline" label="截止时间" width="110" align="center" />
        <el-table-column label="项目数" width="76" align="center">
          <template #default="{ row }"><span class="audit-mono">{{ row.projects.length }}</span></template>
        </el-table-column>
        <el-table-column prop="creator" label="创建人" width="96" />
        <el-table-column prop="creatorOrg" label="创建单位" width="96" />
        <el-table-column prop="createdAt" label="创建时间" width="140" />
        <el-table-column label="操作" width="170" fixed="right">
          <template #default="{ row }">
            <div class="audit-row-acts">
              <el-button link type="primary" size="small" @click="goDetail(row.id)">查看</el-button>
              <el-button v-if="row.status === '已退回'" link type="warning" size="small" @click="goDetail(row.id)">填报</el-button>
              <el-button v-if="canDelete(row.status)" link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
        <template #empty>
          <div class="audit-sub" style="padding: 18px 0">暂无匹配的年度计划</div>
        </template>
      </el-table>
      <div class="audit-table-foot">
        <span>共 {{ filteredList.length }} 个年度计划 · 点击计划名称进入计划详情</span>
        <el-pagination v-model:current-page="page" :page-size="pageSize" :total="filteredList.length" layout="total, prev, pager, next" small background />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import AuditChips, { type ChipOption } from '../shared/AuditChips.vue'
import { auditState, deletePlan, statusTagType, syncPlanApprovalResults } from '../shared/auditStore'
import { PLAN_STATUSES, USERS, type AuditPlan } from '../shared/auditSeed'

const router = useRouter()
syncPlanApprovalResults()

const statusFilter = ref('全部')
const keyword = ref('')
const showFilter = ref(false)
const filterYear = ref<number | ''>('')
const filterCreator = ref('')
const page = ref(1)
const pageSize = 8

const statusOptions = computed<ChipOption[]>(() => {
  const all = auditState.plans
  return [
    { label: '全部', value: '全部', count: all.length },
    ...PLAN_STATUSES.map((s) => ({ label: s, value: s, count: all.filter((p) => p.status === s).length }))
  ]
})

const filteredList = computed(() => {
  return auditState.plans.filter((p) => {
    if (statusFilter.value !== '全部' && p.status !== statusFilter.value) return false
    if (filterYear.value && p.year !== filterYear.value) return false
    if (filterCreator.value && p.creator !== filterCreator.value) return false
    if (keyword.value.trim() && !p.name.includes(keyword.value.trim())) return false
    return true
  })
})
const pagedList = computed(() => {
  const list = filteredList.value
  const max = Math.max(1, Math.ceil(list.length / pageSize))
  if (page.value > max) page.value = max
  return list.slice((page.value - 1) * pageSize, page.value * pageSize)
})

const clearFilter = () => {
  filterYear.value = ''
  filterCreator.value = ''
}

const canDelete = (status: string) => ['草稿', '已退回', '已提交统筹', '已撤回'].includes(status)

const goCreate = () => router.push('/audit/demand/plan/create')
const goDetail = (id: string) => router.push({ path: '/audit/demand/plan/detail', query: { id } })

const handleDelete = async (row: AuditPlan) => {
  try {
    await ElMessageBox.confirm(`确认删除年度计划「${row.name}」？删除后不可恢复。`, '删除计划', { type: 'warning' })
    deletePlan(row.id)
    ElMessage.success('计划已删除')
  } catch (e) {
    /* 取消 */
  }
}
</script>

<style scoped>
.mr-4px {
  margin-right: 4px;
}
</style>
