<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="audit-toolbar">
        <div class="audit-toolbar-l">
          <el-input v-model="keyword" placeholder="姓名 / 登录账号" clearable style="width: 210px" @keyup.enter="applySearch">
            <template #prefix><Icon icon="ep:search" /></template>
          </el-input>
        </div>
        <div class="audit-toolbar-r">
          <span class="audit-sub">审计人员 {{ total }} 人</span>
          <el-button @click="refresh"><Icon icon="ep:refresh" class="mr-4px" />刷新</el-button>
          <el-button :type="showFilter ? 'primary' : 'default'" plain @click="showFilter = !showFilter">
            <Icon icon="ep:filter" class="mr-4px" />筛选
          </el-button>
        </div>
      </div>

      <div v-if="showFilter" class="audit-filter-panel">
        <el-form :inline="true" size="small" label-width="76px" @submit.prevent>
          <el-form-item label="任职单位">
            <el-input v-model="filters.unit" placeholder="请输入任职单位" clearable style="width: 180px" />
          </el-form-item>
          <el-form-item label="擅长领域">
            <el-input v-model="filters.strength" placeholder="请输入领域关键词" clearable style="width: 180px" />
          </el-form-item>
          <el-form-item label="熟练度">
            <el-select v-model="filters.proficiency" style="width: 160px">
              <el-option v-for="p in PROFICIENCY_OPTIONS" :key="p" :label="p" :value="p" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="applySearch">查询</el-button>
            <el-button @click="resetFilters">重置</el-button>
          </el-form-item>
        </el-form>
      </div>

      <el-table v-if="pagedList.length" :data="pagedList" size="small" style="width: 100%">
        <el-table-column type="index" :index="rowIndex" label="序号" width="64" align="center" />
        <el-table-column label="姓名" width="130">
          <template #default="{ row }">
            <el-link type="primary" :underline="false" @click="goDetail(row.id)">{{ displayName(row.name) }}</el-link>
          </template>
        </el-table-column>
        <el-table-column prop="gender" label="性别" width="72" />
        <el-table-column prop="account" label="登录账号" width="110" />
        <el-table-column label="系统角色" width="116">
          <template #default="{ row }">
            <el-tag type="info" effect="plain" size="small" round>{{ row.sysRole || '普通角色' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="post" label="岗位" width="100" />
        <el-table-column prop="unit" label="任职单位" min-width="160" />
        <el-table-column prop="strengths" label="擅长领域" min-width="140" show-overflow-tooltip />
        <el-table-column prop="proficiency" label="熟练度" width="100" />
        <el-table-column label="工作状态" width="110" align="center">
          <template #default="{ row }">
            <el-tag type="success" effect="light" size="small">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-else description="暂无符合条件的审计人员" :image-size="70" />

      <div class="audit-table-foot">
        <span class="audit-sub">共 {{ total }} 条</span>
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50]"
          :total="total"
          layout="sizes, prev, pager, next"
          small
          background
        />
      </div>
    </el-card>
    <div class="audit-version">版本</div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { AUDIT_STAFF, PROFICIENCY_OPTIONS, displayStaffName } from '../seed'

defineOptions({ name: 'AuditStaffList' })

const route = useRoute()
const router = useRouter()

const keyword = ref('')
const appliedKeyword = ref('')
const showFilter = ref(false)
const filters = reactive({ unit: '', strength: '', proficiency: '全部熟练度' })
const applied = reactive({ unit: '', strength: '', proficiency: '全部熟练度' })
const page = ref(1)
const pageSize = ref(20)

const displayName = displayStaffName

watch(
  () => route.query.unit,
  (unit) => {
    if (typeof unit === 'string' && unit) {
      filters.unit = unit
      applied.unit = unit
      showFilter.value = true
    }
  },
  { immediate: true }
)

const filteredList = computed(() => {
  const kw = appliedKeyword.value.trim().toLowerCase()
  return AUDIT_STAFF.filter((s) => {
    if (kw && !s.name.toLowerCase().includes(kw) && !s.account.toLowerCase().includes(kw)) return false
    if (applied.unit && !s.unit.includes(applied.unit.trim())) return false
    if (applied.strength && !s.strengths.includes(applied.strength.trim())) return false
    if (applied.proficiency !== '全部熟练度' && s.proficiency !== applied.proficiency) return false
    return true
  })
})

const total = computed(() => filteredList.value.length)
const pagedList = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredList.value.slice(start, start + pageSize.value)
})
const rowIndex = (idx: number) => (page.value - 1) * pageSize.value + idx + 1

const applySearch = () => {
  appliedKeyword.value = keyword.value
  applied.unit = filters.unit
  applied.strength = filters.strength
  applied.proficiency = filters.proficiency
  page.value = 1
}

const resetFilters = () => {
  keyword.value = ''
  appliedKeyword.value = ''
  filters.unit = ''
  filters.strength = ''
  filters.proficiency = '全部熟练度'
  applied.unit = ''
  applied.strength = ''
  applied.proficiency = '全部熟练度'
  page.value = 1
}

const refresh = () => {
  ElMessage.success('已刷新审计人员')
}

const goDetail = (id: string) => {
  router.push({ path: '/audit/org/staff-detail', query: { id } })
}

watch([total], () => {
  if (page.value > 1 && pagedList.value.length === 0) page.value = 1
})
</script>
