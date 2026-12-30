<template>
  <div v-if="org" class="audit-page">
    <!-- 头部 -->
    <el-card shadow="never" class="audit-card">
      <div class="orgd-head">
        <el-button circle title="返回审计机构列表" @click="goBack"><Icon icon="ep:arrow-left" /></el-button>
        <div class="orgd-head-main">
          <span class="orgd-name">{{ org.name }}</span>
          <span class="audit-sub">{{ org.type }} · {{ org.code }}</span>
        </div>
        <el-button circle title="刷新详情" @click="refresh"><Icon icon="ep:refresh" /></el-button>
      </div>
    </el-card>

    <!-- 正在审计提示条 -->
    <div v-if="runningProjects.length" class="orgd-banner">
      <div class="orgd-banner-title">
        <Icon icon="ep:info-filled" class="orgd-banner-icon" />
        <span class="orgd-banner-strong">正在审计</span>
        <span>当前有 {{ runningProjects.length }} 个项目正在审计</span>
      </div>
      <div class="orgd-banner-sub">
        <template v-for="(p, i) in runningPreview" :key="p.id">
          <span>{{ p.name }}<template v-if="i < 4">（{{ p.stage }}）</template></span>
        </template>
        <span v-if="runningProjects.length > 4">等 {{ runningProjects.length }} 个项目</span>
      </div>
    </div>

    <!-- 三个统计卡 -->
    <div class="orgd-stats">
      <div class="orgd-stat orgd-stat--blue">
        <div class="orgd-stat-label">机构人员</div>
        <div class="orgd-stat-val">{{ staffList.length }}<span class="orgd-stat-unit">人</span></div>
      </div>
      <div class="orgd-stat orgd-stat--orange">
        <div class="orgd-stat-label">在审项目</div>
        <div class="orgd-stat-val">{{ runningProjects.length }}<span class="orgd-stat-unit">个</span></div>
      </div>
      <div class="orgd-stat orgd-stat--green">
        <div class="orgd-stat-label">2026 年度完成率</div>
        <div class="orgd-stat-val">
          {{ yearRate.pct }}<span class="orgd-stat-extra">{{ yearRate.done }} / {{ yearRate.total }} 个</span>
        </div>
      </div>
    </div>

    <!-- 基本信息 -->
    <el-card shadow="never" class="audit-card">
      <div class="audit-section-title">基本信息</div>
      <el-descriptions :column="2" border size="small" class="orgd-desc">
        <el-descriptions-item label="机构全称" :span="2">{{ org.name }}</el-descriptions-item>
        <el-descriptions-item label="机构名称">{{ org.name }}</el-descriptions-item>
        <el-descriptions-item label="组织编码">{{ org.code }}</el-descriptions-item>
        <el-descriptions-item label="所属单位">{{ org.belongUnit }}</el-descriptions-item>
        <el-descriptions-item label="上级机构">{{ org.parentOrg }}</el-descriptions-item>
        <el-descriptions-item label="曾用名">{{ org.formerName }}</el-descriptions-item>
        <el-descriptions-item label="别名">{{ org.alias }}</el-descriptions-item>
        <el-descriptions-item v-if="org.children && org.children.length" label="下级审计机构" :span="2">
          <div class="orgd-tags">
            <el-tag v-for="c in org.children" :key="c.id" round effect="plain" size="small">{{ c.name }}</el-tag>
          </div>
        </el-descriptions-item>
      </el-descriptions>
    </el-card>

    <!-- 审计项目 -->
    <el-card shadow="never" class="audit-card">
      <div class="orgd-card-head">
        <span class="audit-section-title">审计项目</span>
        <span class="audit-sub">当前用户可见 {{ visibleCount }} 个</span>
      </div>
      <div class="orgd-filter">
        <el-input v-model="keyword" placeholder="搜索项目名称" clearable style="width: 240px">
          <template #prefix><Icon icon="ep:search" /></template>
        </el-input>
        <el-select v-model="stageFilter" placeholder="全部阶段" style="width: 180px">
          <el-option label="全部阶段" value="全部阶段" />
          <el-option v-for="s in stageOptions" :key="s" :label="s" :value="s" />
        </el-select>
        <el-select v-model="unitFilter" placeholder="全部被审单位" style="width: 200px">
          <el-option label="全部被审单位" value="全部被审单位" />
          <el-option v-for="u in unitOptions" :key="u" :label="u" :value="u" />
        </el-select>
        <el-button link type="primary" @click="resetProjectFilter">重置</el-button>
      </div>

      <el-table :data="pagedProjects" size="small" style="width: 100%">
        <template #empty>
          <el-empty description="暂无审计项目" :image-size="64" />
        </template>
        <el-table-column type="index" :index="projectRowIndex" label="序号" width="64" align="center" />
        <el-table-column label="项目名称" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">
            <el-link type="primary" :underline="false" @click="goProject(row.id)">{{ row.name }}</el-link>
          </template>
        </el-table-column>
        <el-table-column prop="no" label="项目编号" width="140" />
        <el-table-column prop="auditedUnit" label="被审单位" width="130" show-overflow-tooltip />
        <el-table-column prop="year" label="审计年度" width="86" align="center" />
        <el-table-column prop="stage" label="当前阶段" width="96" />
        <el-table-column label="计划时间" width="190">
          <template #default="{ row }">{{ periodText(row.planStart, row.planEnd, false) }}</template>
        </el-table-column>
        <el-table-column label="实际时间" width="190">
          <template #default="{ row }">{{ periodText(row.actualStart, row.actualEnd, true) }}</template>
        </el-table-column>
      </el-table>

      <div class="audit-table-foot">
        <span class="audit-sub">共 {{ filteredProjects.length }} 条</span>
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50]"
          :total="filteredProjects.length"
          layout="sizes, prev, pager, next"
          small
          background
        />
      </div>
    </el-card>

    <!-- 机构人员 -->
    <el-card shadow="never" class="audit-card">
      <div class="orgd-card-head">
        <span class="audit-section-title">机构人员</span>
        <span class="audit-sub">共 {{ staffList.length }} 人</span>
      </div>
      <el-table v-if="staffList.length" :data="staffList" size="small" style="width: 100%">
        <el-table-column label="姓名" min-width="150">
          <template #default="{ row }">
            <span class="orgd-person">
              <span v-if="row.name.length <= 3" class="orgd-avatar" :style="staffAvatarStyle(row.name)">{{ staffInitial(row.name) }}</span>
              <span class="orgd-person-name">{{ displayName(row.name) }}</span>
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="account" label="登录账号" min-width="150" />
        <el-table-column prop="unit" label="任职机构" min-width="160" />
        <el-table-column prop="post" label="岗位" width="120" />
        <el-table-column prop="title" label="职称或职级" width="130" />
        <el-table-column prop="strengths" label="擅长领域" min-width="160" show-overflow-tooltip />
      </el-table>
      <el-empty v-else description="暂无机构人员" :image-size="70" />
    </el-card>

    <div class="audit-version">版本</div>
  </div>

  <div v-else class="audit-page">
    <el-card shadow="never" class="audit-card">
      <el-empty description="未找到该审计机构">
        <el-button type="primary" @click="goBack">返回审计机构列表</el-button>
      </el-empty>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  AUDIT_STAFF,
  displayStaffName,
  flattenOrgs,
  staffAvatarStyle,
  staffInitial
} from '../seed'
import { auditState } from '../../shared/auditStore'

defineOptions({ name: 'AuditOrgDetail' })

const route = useRoute()
const router = useRouter()

const orgId = computed(() => String(route.query.id || 'org-01'))
const org = computed(() => flattenOrgs().find((o) => o.id === orgId.value))

const displayName = displayStaffName

/** 机构人员：按任职单位精确匹配 */
const staffList = computed(() => AUDIT_STAFF.filter((s) => s.unit === org.value?.name))

/** 机构审计项目：根机构（审计处）可见全部项目；下级科室按其人员参与的项目关联 */
const orgProjects = computed(() => {
  const o = org.value
  if (!o) return []
  if (o.children && o.children.length) return auditState.projects
  const names = new Set(staffList.value.map((s) => s.name))
  return auditState.projects.filter((p) => p.members.some((m) => names.has(m)))
})

const runningProjects = computed(() => orgProjects.value.filter((p) => p.status === '进行中'))

/** 前 4 个项目带阶段，第 5 个仅名称，其后显示「等 N 个项目」 */
const runningPreview = computed(() => runningProjects.value.slice(0, 5))

const yearRate = computed(() => {
  const yearList = orgProjects.value.filter((p) => p.year === 2026)
  const total = yearList.length
  const done = yearList.filter((p) => p.stage === '已审结' || p.status === '已归档').length
  return { total, done, pct: total ? ((done / total) * 100).toFixed(2) + '%' : '0.00%' }
})

/* 审计项目筛选 */
const keyword = ref('')
const stageFilter = ref('全部阶段')
const unitFilter = ref('全部被审单位')
const page = ref(1)
const pageSize = ref(10)

const stageOptions = computed(() => Array.from(new Set(orgProjects.value.map((p) => p.stage).filter(Boolean))))
const unitOptions = computed(() => Array.from(new Set(orgProjects.value.map((p) => p.auditedUnit).filter(Boolean))))

const visibleCount = computed(() => orgProjects.value.length)

const filteredProjects = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return orgProjects.value.filter((p) => {
    if (kw && !p.name.toLowerCase().includes(kw)) return false
    if (stageFilter.value !== '全部阶段' && p.stage !== stageFilter.value) return false
    if (unitFilter.value !== '全部被审单位' && p.auditedUnit !== unitFilter.value) return false
    return true
  })
})

const pagedProjects = computed(() => {
  const list = filteredProjects.value
  const max = Math.max(1, Math.ceil(list.length / pageSize.value))
  const cur = Math.min(page.value, max)
  return list.slice((cur - 1) * pageSize.value, cur * pageSize.value)
})

const projectRowIndex = (idx: number) => (Math.min(page.value, Math.max(1, Math.ceil(filteredProjects.value.length / pageSize.value))) - 1) * pageSize.value + idx + 1

watch([keyword, stageFilter, unitFilter, pageSize], () => {
  page.value = 1
})
watch(
  () => filteredProjects.value.length,
  (len) => {
    const max = Math.max(1, Math.ceil(len / pageSize.value))
    if (page.value > max) page.value = max
  }
)

const isEmptyVal = (v: string) => {
  const s = (v || '').trim()
  return !s || s === '-' || s === '—'
}

const periodText = (start: string, end: string, actual: boolean) => {
  if (isEmptyVal(start)) return '-'
  const s = start.trim()
  if (isEmptyVal(end)) return actual ? `${s} ~ 进行中` : s
  return `${s} ~ ${end.trim()}`
}

const resetProjectFilter = () => {
  keyword.value = ''
  stageFilter.value = '全部阶段'
  unitFilter.value = '全部被审单位'
  page.value = 1
}

const refresh = () => {
  resetProjectFilter()
  ElMessage.success('已刷新审计机构详情')
}

const goBack = () => router.push('/audit/org/audit-org')
const goProject = (id: string) => router.push({ path: '/audit/project/detail', query: { id } })
</script>

<style scoped>
.orgd-head {
  display: flex;
  align-items: center;
  gap: 10px;
}
.orgd-head-main {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.orgd-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.orgd-banner {
  background: #ecf3ff;
  border: 1px solid #c9dcff;
  border-radius: 8px;
  padding: 10px 14px;
  font-size: 13px;
  color: #1f4fa8;
  line-height: 1.9;
}
.orgd-banner-title {
  display: flex;
  align-items: center;
  gap: 6px;
}
.orgd-banner-icon {
  font-size: 15px;
}
.orgd-banner-strong {
  font-weight: 600;
}
.orgd-banner-sub {
  padding-left: 21px;
  display: flex;
  flex-wrap: wrap;
  column-gap: 16px;
  color: #2f5fbf;
}
.orgd-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.orgd-stat {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-left-width: 3px;
  border-radius: 6px;
  padding: 12px 16px;
}
.orgd-stat--blue {
  border-left-color: #3b82f6;
}
.orgd-stat--orange {
  border-left-color: #f59e0b;
}
.orgd-stat--green {
  border-left-color: #22c55e;
}
.orgd-stat-label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 6px;
}
.orgd-stat-val {
  font-size: 22px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  line-height: 1.2;
  display: flex;
  align-items: baseline;
  gap: 4px;
}
.orgd-stat-unit {
  font-size: 12px;
  font-weight: 400;
  color: var(--el-text-color-secondary);
  margin-left: 2px;
}
.orgd-stat-extra {
  font-size: 12px;
  font-weight: 400;
  color: var(--el-text-color-secondary);
  margin-left: 8px;
}
.orgd-desc :deep(.el-descriptions__label) {
  width: 112px;
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color-light);
  font-weight: 400;
}
.orgd-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.orgd-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.orgd-filter {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 10px;
}
.orgd-person {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.orgd-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 600;
  flex-shrink: 0;
}
.orgd-person-name {
  color: var(--el-text-color-primary);
}
@media (max-width: 900px) {
  .orgd-stats {
    grid-template-columns: 1fr;
  }
}
</style>
