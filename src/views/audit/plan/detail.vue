<template>
  <div v-if="plan" class="audit-page">
    <AuditDetailHeader :title="plan.name" :status="plan.status" back-to="/audit/demand/plan">
      <template #meta>
        <span class="audit-sub">{{ plan.year }} 年度 · {{ plan.org }} · 计划编号：{{ plan.planNo || '—' }}</span>
      </template>
      <el-button v-if="plan.status === '草稿'" @click="goEdit">编辑</el-button>
      <el-button v-if="showReturn" type="warning" plain @click="handleReturn">整份退回填报</el-button>
      <el-button v-if="showSubmit" type="primary" @click="handleSubmitReview">提交计划审核人</el-button>
      <el-button v-if="hasApproval" plain @click="approvalVisible = true">
        <Icon icon="ep:tickets" class="mr-4px" />审批进度
      </el-button>
      <el-button v-if="plan.status === '已统筹'" type="success" @click="handlePublish">发布计划</el-button>
    </AuditDetailHeader>

    <!-- 任务概况 -->
    <el-card shadow="never" class="audit-card">
      <div class="audit-toolbar">
        <span class="audit-title">任务概况</span>
        <AuditChips v-model="overviewTab" :options="[{ label: '任务进度', value: 'progress' }, { label: '基础信息', value: 'basic' }]" />
      </div>

      <div v-if="overviewTab === 'progress'" class="steps-wrap">
        <el-steps :active="stepActive" finish-status="success" align-center>
          <el-step v-for="s in PLAN_STEPS" :key="s" :title="s" />
        </el-steps>
        <div v-if="plan.status === '已退回' && plan.returnOpinion" class="audit-note warn" style="margin: 14px 0 0">
          <b>整份退回意见：</b>{{ plan.returnOpinion }}
        </div>
        <div v-else class="audit-note" style="margin: 14px 0 0">
          当前节点：<b>{{ PLAN_STEPS[Math.min(Math.max(0, plan.step - 1), PLAN_STEPS.length - 1)] }}</b>；填报进度 {{ plan.fillProgress.submitted }}/{{ plan.fillProgress.total }} 已提交；
          计划项目 {{ plan.projects.length }} 个（已完成填报 {{ filledCount }} 个）。
        </div>
      </div>

      <div v-else class="audit-kv">
        <div class="audit-kv-item"><span class="audit-kv-label">计划名称</span><span class="audit-kv-val">{{ plan.name }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">年度</span><span class="audit-kv-val">{{ plan.year }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">创建单位</span><span class="audit-kv-val">{{ plan.creatorOrg }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">截止时间</span><span class="audit-kv-val">{{ plan.deadline }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">填报人</span><span class="audit-kv-val">{{ plan.fillers.join('、') }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">填报进度</span><span class="audit-kv-val">{{ plan.fillProgress.submitted }}/{{ plan.fillProgress.total }} 已提交</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">统筹人</span><span class="audit-kv-val">{{ plan.coordinator }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">审核人</span><span class="audit-kv-val">{{ plan.reviewer }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">批准编号</span><span class="audit-kv-val">{{ plan.planNo || '—' }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">创建时间</span><span class="audit-kv-val">{{ plan.createdAt }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">带入已采纳项目</span><span class="audit-kv-val">{{ plan.bringAdopted ? '是' : '否' }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">附件</span><span class="audit-kv-val">{{ plan.attachments.length ? plan.attachments.join('；') : '暂无附件' }}</span></div>
        <div class="audit-kv-item" style="grid-column: 1 / -1"><span class="audit-kv-label">说明</span><span class="audit-kv-val">{{ plan.description || '—' }}</span></div>
        <div class="audit-kv-item" style="grid-column: 1 / -1"><span class="audit-kv-label">统筹意见</span><span class="audit-kv-val">{{ plan.coordinatorOpinion || '—' }}</span></div>
        <div class="audit-kv-item" style="grid-column: 1 / -1"><span class="audit-kv-label">审核意见</span><span class="audit-kv-val">{{ plan.reviewOpinion || '—' }}</span></div>
        <div class="audit-kv-item" style="grid-column: 1 / -1"><span class="audit-kv-label">整份退回意见</span><span class="audit-kv-val">{{ plan.returnOpinion || '—' }}</span></div>
      </div>
    </el-card>

    <!-- 计划项目 -->
    <el-card shadow="never" class="audit-card">
      <div class="audit-toolbar">
        <span class="audit-title">计划项目<span class="audit-sub" style="margin-left: 6px; font-weight: 400">共 {{ plan.projects.length }} 个</span></span>
        <div class="audit-toolbar-r">
          <el-button @click="exportProjects"><Icon icon="ep:download" class="mr-4px" />导出</el-button>
          <el-button :type="showFilter ? 'primary' : 'default'" plain @click="showFilter = !showFilter">
            <Icon icon="ep:filter" class="mr-4px" />筛选
          </el-button>
          <el-button @click="fullscreen = !fullscreen">{{ fullscreen ? '退出全屏' : '全屏' }}</el-button>
          <el-button @click="openMerge"><Icon icon="ep:connection" class="mr-4px" />合并项目</el-button>
          <el-input v-model="keyword" placeholder="搜索项目名称" clearable style="width: 200px">
            <template #prefix><Icon icon="ep:search" /></template>
          </el-input>
        </div>
      </div>

      <div class="audit-toolbar">
        <AuditChips v-model="catFilter" :options="catOptions" />
      </div>
      <div class="audit-toolbar">
        <AuditChips v-model="fillFilter" :options="fillOptions" />
      </div>

      <div v-if="showFilter" class="audit-filter-panel">
        <el-form inline @submit.prevent>
          <el-form-item label="项目名称"><el-input v-model="filters.name" placeholder="请输入" clearable style="width: 150px" /></el-form-item>
          <el-form-item label="填报状态">
            <el-select v-model="filters.fillStatus" placeholder="全部" clearable style="width: 110px">
              <el-option label="已填报" value="已填报" />
              <el-option label="待填报" value="待填报" />
            </el-select>
          </el-form-item>
          <el-form-item label="组织形式">
            <el-select v-model="filters.orgForm" placeholder="全部" clearable style="width: 130px">
              <el-option label="自主审计" value="自主审计" />
              <el-option label="委托第三方审计" value="委托第三方审计" />
            </el-select>
          </el-form-item>
          <el-form-item label="填报人">
            <el-select v-model="filters.member" placeholder="全部" clearable style="width: 110px">
              <el-option v-for="u in USERS" :key="u" :label="u" :value="u" />
            </el-select>
          </el-form-item>
          <el-form-item label="审计对象"><el-input v-model="filters.object" placeholder="被审计单位" clearable style="width: 130px" /></el-form-item>
        </el-form>
        <el-button link type="primary" @click="clearFilter">清空筛选</el-button>
        <el-button link @click="showFilter = false">收起</el-button>
      </div>

      <div :class="{ 'fullscreen-wrap': fullscreen }">
        <el-table :data="filteredProjects" stripe size="small" style="width: 100%" :max-height="fullscreen ? 'calc(100vh - 160px)' : undefined">
          <el-table-column type="index" label="序号" width="56" align="center" fixed="left" />
          <el-table-column label="项目名称" min-width="230" fixed="left" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="audit-link" @click="viewProject(row)">{{ row.name }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="stage" label="项目阶段" width="90" />
          <el-table-column prop="typeName" label="项目类型" width="140" show-overflow-tooltip />
          <el-table-column prop="auditedUnit" label="被审计单位" width="120" show-overflow-tooltip />
          <el-table-column prop="orgForm" label="组织形式" width="120" />
          <el-table-column prop="agency" label="中介机构" width="170" show-overflow-tooltip />
          <el-table-column prop="reason" label="审计原因/依据" min-width="220" show-overflow-tooltip />
          <el-table-column prop="implUnit" label="审计实施单位" width="100" />
          <el-table-column prop="myRole" label="我的角色" width="80" align="center" />
          <el-table-column label="项目成员" min-width="170" show-overflow-tooltip>
            <template #default="{ row }">{{ row.members.join('、') }}</template>
          </el-table-column>
          <el-table-column prop="actualStart" label="实际启动时间" width="104" align="center" />
          <el-table-column prop="actualEnd" label="实际审结时间" width="104" align="center" />
          <el-table-column prop="projectNo" label="项目编号" width="110">
            <template #default="{ row }">{{ row.projectNo || '—' }}</template>
          </el-table-column>
          <el-table-column label="工程名称" min-width="170" show-overflow-tooltip>
            <template #default="{ row }">{{ row.envName || '—' }}</template>
          </el-table-column>
          <el-table-column label="工程类型" width="110">
            <template #default="{ row }">{{ row.envType || '—' }}</template>
          </el-table-column>
          <el-table-column label="合同金额" width="110" align="right">
            <template #default="{ row }">{{ row.contractAmount ? fmtMoney(row.contractAmount) : '—' }}</template>
          </el-table-column>
          <el-table-column label="送审金额" width="110" align="right">
            <template #default="{ row }">{{ row.submitAmount ? fmtMoney(row.submitAmount) : '—' }}</template>
          </el-table-column>
          <el-table-column label="超合同报审比例" width="110" align="center">
            <template #default="{ row }">{{ row.overRatio ? row.overRatio + '%' : '—' }}</template>
          </el-table-column>
          <el-table-column prop="createdAt" label="创建时间" width="140" />
          <el-table-column prop="createDept" label="创建部门" width="90" />
          <el-table-column label="年度" width="70" align="center">
            <template #default="{ row }">{{ row.year }}</template>
          </el-table-column>
          <el-table-column label="填报状态" width="96" align="center">
            <template #default="{ row }">
              <el-tag :type="row.fillStatus === '已填报' ? 'success' : 'warning'" effect="light" size="small">{{ row.fillStatus }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="90" fixed="right" align="center">
            <template #default="{ row }">
              <el-button link type="primary" size="small" @click="viewProject(row)">查看</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="audit-sub" style="padding: 18px 0">暂无匹配的计划项目</div>
          </template>
        </el-table>
      </div>
      <div class="audit-table-foot">
        <span>共 {{ filteredProjects.length }} 个项目 · 横向滚动查看全部 24 列（序号/名称固定）</span>
      </div>
    </el-card>

    <!-- 合并项目弹窗 -->
    <el-dialog v-model="mergeVisible" title="合并项目" width="520px" append-to-body>
      <el-form label-width="100px">
        <el-form-item label="主项目">
          <el-select v-model="mergeForm.mainId" placeholder="请选择主项目" style="width: 100%">
            <el-option v-for="p in plan.projects" :key="p.id" :label="p.name" :value="p.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="被合并项目">
          <el-select v-model="mergeForm.mergeId" placeholder="请选择被合并项目" style="width: 100%">
            <el-option v-for="p in mergeCandidates" :key="p.id" :label="p.name" :value="p.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="合并说明">
          <el-input v-model="mergeForm.note" placeholder="请输入合并说明" maxlength="200" show-word-limit />
        </el-form-item>
      </el-form>
      <div class="audit-note">合并后，被合并项目的金额与成员将并入主项目，原项目从计划中移除。</div>
      <template #footer>
        <el-button @click="mergeVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmMerge">确认合并</el-button>
      </template>
    </el-dialog>
  </div>

  <div v-else class="audit-page">
    <el-card shadow="never" class="audit-card">
      <el-empty description="未找到对应的年度计划">
        <el-button type="primary" @click="router.push('/audit/demand/plan')">返回年度计划</el-button>
      </el-empty>
    </el-card>
  </div>
  <ApprovalDrawer v-model="approvalVisible" biz-type="audit_year_plan" :biz-id="planId" @done="onApprovalDone" />
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import AuditChips, { type ChipOption } from '../shared/AuditChips.vue'
import AuditDetailHeader from '../shared/AuditDetailHeader.vue'
import ApprovalDrawer from '../shared/approval/ApprovalDrawer.vue'
import { approvalRuntime } from '../shared/approval/store'
import { getActiveInstance, getLatestInstance, startApproval } from '../shared/approval/engine'
import {
  auditState,
  exportCsv,
  findPlan,
  fmtMoney,
  mergePlanProjects,
  publishPlan,
  returnPlan,
  submitPlanToReviewer,
  syncPlanApprovalResults
} from '../shared/auditStore'
import { PLAN_STEPS, PROJECT_CATEGORIES, USERS, type PlanProject } from '../shared/auditSeed'

const route = useRoute()
const router = useRouter()
const planId = computed(() => String(route.query.id || ''))
const plan = computed(() => findPlan(planId.value))

const overviewTab = ref<'progress' | 'basic'>('progress')
const stepActive = computed(() => {
  const s = plan.value?.step || 1
  return s >= PLAN_STEPS.length ? PLAN_STEPS.length : Math.max(0, s - 1)
})
const filledCount = computed(() => (plan.value?.projects || []).filter((p) => p.fillStatus === '已填报').length)

const showReturn = computed(() => ['已提交统筹', '已统筹', '进行中'].includes(plan.value?.status || ''))
const showSubmit = computed(() => ['进行中', '已退回'].includes(plan.value?.status || ''))
const hasApproval = computed(() => {
  const id = planId.value
  return !!(id && (getActiveInstance('audit_year_plan', id) || getLatestInstance('audit_year_plan', id)))
})

syncPlanApprovalResults()
watch(
  () => approvalRuntime.results,
  () => syncPlanApprovalResults(),
  { deep: true }
)
watch(
  () => plan.value?.id,
  () => syncPlanApprovalResults()
)

/* 审批流程 */
const approvalVisible = ref(false)
const onApprovalDone = () => {
  syncPlanApprovalResults()
}

/* 计划项目筛选 */
const catFilter = ref('全部')
const fillFilter = ref('全部项目')
const keyword = ref('')
const showFilter = ref(false)
const fullscreen = ref(false)
const filters = reactive({ name: '', fillStatus: '', orgForm: '', member: '', object: '' })

const catOptions = computed<ChipOption[]>(() => {
  const list = plan.value?.projects || []
  return [
    { label: '全部', value: '全部', count: list.length },
    ...PROJECT_CATEGORIES.map((c) => ({ label: c, value: c, count: list.filter((p) => p.category === c).length }))
  ]
})
const fillOptions = computed<ChipOption[]>(() => {
  const list = plan.value?.projects || []
  return [
    { label: '全部项目', value: '全部项目', count: list.length },
    { label: '已完成填报', value: '已填报', count: list.filter((p) => p.fillStatus === '已填报').length },
    { label: '待填报', value: '待填报', count: list.filter((p) => p.fillStatus === '待填报').length }
  ]
})

const filteredProjects = computed(() => {
  const list = plan.value?.projects || []
  return list.filter((p) => {
    if (catFilter.value !== '全部' && p.category !== catFilter.value) return false
    if (fillFilter.value !== '全部项目' && p.fillStatus !== fillFilter.value) return false
    if (keyword.value.trim() && !p.name.includes(keyword.value.trim())) return false
    if (filters.name && !p.name.includes(filters.name)) return false
    if (filters.fillStatus && p.fillStatus !== filters.fillStatus) return false
    if (filters.orgForm && p.orgForm !== filters.orgForm) return false
    if (filters.member && !p.members.includes(filters.member)) return false
    if (filters.object && !`${p.auditedUnit}${p.envName}`.includes(filters.object)) return false
    return true
  })
})

const clearFilter = () => {
  filters.name = ''
  filters.fillStatus = ''
  filters.orgForm = ''
  filters.member = ''
  filters.object = ''
}

const exportProjects = () => {
  if (!plan.value) return
  exportCsv(
    `${plan.value.name}-计划项目.csv`,
    ['序号', '项目名称', '项目阶段', '项目类型', '被审计单位', '组织形式', '中介机构', '审计原因/依据', '审计实施单位', '我的角色', '项目成员', '项目编号', '工程名称', '合同金额', '送审金额', '填报状态'],
    filteredProjects.value.map((p, i) => [
      i + 1, p.name, p.stage, p.typeName, p.auditedUnit, p.orgForm, p.agency, p.reason, p.implUnit, p.myRole,
      p.members.join('、'), p.projectNo, p.envName, p.contractAmount, p.submitAmount, p.fillStatus
    ])
  )
  ElMessage.success(`已导出 ${filteredProjects.value.length} 个计划项目`)
}

const viewProject = (row: PlanProject) => {
  const target = auditState.projects.find((p) => p.no === row.projectNo || p.name === row.name)
  if (target) router.push({ path: '/audit/project/detail', query: { id: target.id } })
  else ElMessage.info('该项目为“采纳待维护”项目，尚未生成审计项目')
}

/* 合并项目 */
const mergeVisible = ref(false)
const mergeForm = reactive({ mainId: '', mergeId: '', note: '' })
const mergeCandidates = computed(() => (plan.value?.projects || []).filter((p) => p.id !== mergeForm.mainId))
const openMerge = () => {
  const list = plan.value?.projects || []
  if (list.length < 2) {
    ElMessage.warning('计划项目不少于 2 个时才可执行合并')
    return
  }
  mergeForm.mainId = list[0].id
  mergeForm.mergeId = list[1].id
  mergeForm.note = ''
  mergeVisible.value = true
}
const confirmMerge = () => {
  if (!mergeForm.mainId || !mergeForm.mergeId) return ElMessage.warning('请选择主项目与被合并项目')
  if (mergeForm.mainId === mergeForm.mergeId) return ElMessage.warning('主项目与被合并项目不能相同')
  mergePlanProjects(planId.value, mergeForm.mainId, mergeForm.mergeId, mergeForm.note.trim())
  mergeVisible.value = false
  ElMessage.success('项目已合并')
}

/* 页头操作 */
const goEdit = () => router.push({ path: '/audit/demand/plan/create', query: { id: planId.value } })

const handleReturn = async () => {
  try {
    const { value } = await ElMessageBox.prompt('请输入整份退回意见', '整份退回填报', {
      inputType: 'textarea',
      inputPlaceholder: '请输入退回原因与修改要求',
      inputValidator: (v) => (v && v.trim() ? true : '请输入退回意见')
    })
    returnPlan(planId.value, value.trim())
    ElMessage.success('已整份退回填报')
  } catch (e) {
    /* 取消 */
  }
}
const handleSubmitReview = async () => {
  const p = plan.value
  if (!p) return
  if (getActiveInstance('audit_year_plan', p.id)) {
    ElMessage.info('该年度计划正在审批中，请等待审批完成')
    return
  }
  try {
    const { value } = await ElMessageBox.prompt('请输入统筹意见（提交后进入年度计划审批流，由审计处负责人审批）', '提交计划审核人', {
      inputType: 'textarea',
      inputPlaceholder: '请输入统筹意见（选填）'
    })
    const opinion = (value || '').trim()
    const res = startApproval('audit_year_plan', {
      bizId: p.id,
      bizTitle: p.name,
      formData: {
        title: p.name,
        year: p.year,
        amount: p.projects.reduce((s, x) => s + (Number(x.contractAmount) || 0), 0),
        projectName: `${p.year} 年度审计计划`,
        remark: p.description || '',
        projectManager: p.coordinator,
        deptLeader: p.reviewer
      },
      note: opinion || '提交年度计划审批'
    })
    if (!res.ok) {
      ElMessage.warning(res.message || '发起审批失败')
      return
    }
    submitPlanToReviewer(p.id, opinion)
    ElMessage.success('已提交年度计划审批，等待审批人处理')
  } catch (e) {
    /* 取消 */
  }
}
const handlePublish = async () => {
  try {
    await ElMessageBox.confirm('确认发布该年度计划？发布后将生成批准编号并计入年度计划。', '发布计划', { type: 'warning' })
    publishPlan(planId.value)
    ElMessage.success('年度计划已发布')
  } catch (e) {
    /* 取消 */
  }
}
</script>

<style scoped>
.steps-wrap {
  padding: 8px 0 2px;
}
.fullscreen-wrap {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: var(--el-bg-color);
  padding: 16px;
  overflow: auto;
}
.mr-4px {
  margin-right: 4px;
}
</style>
